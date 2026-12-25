/// <reference types="vite/client" />
// Presentation: draws the engine's state with Three.js and feeds it input.
// Nothing here decides gameplay; the engine in src/engine does.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DT } from '../engine/court';
import { Controller, SKILLS, STYLES, makeBrain, makeCpu } from '../engine/cpu';
import { Input, MatchEvent, MatchState, PlayerDef, createMatch, maxSpeed, stepMatch } from '../engine/match';
import { Character } from './characters';
import { LOOKS } from './looks';
import { Sound } from './sound';
import { Venue, buildVenue } from './venue';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
const demo = params.has('demo'); // CPU versus CPU, the seed of a future attract mode
const MODELS = `${import.meta.env.BASE_URL}models/`;

// ---------- Scene ----------
// Engine (x, y, z-up) maps to Three (x, z, -y).
const canvas = $<HTMLCanvasElement>('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a1466);
// A long lens from high behind the baseline: it keeps the far player a readable size.
const FOV = 20;
const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 1, 900);
camera.position.set(0, 41, 92);
camera.lookAt(0, 2, 3);
scene.add(camera);

// The venue draws text with the game font, so wait for it to load first.
let venue: Venue | null = null;
const fontReady = document.fonts?.load('40px "Jersey 15"') ?? Promise.resolve([]);
fontReady.catch(() => []).then(() => { venue = buildVenue(scene); });

// Players: the near side is the player, the far side the opponent.
const chars = [new Character(LOOKS.hero, 1), new Character(LOOKS.banger, -1)];
const rings = chars.map((c) => {
  scene.add(c.group);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.4, 24), new THREE.MeshBasicMaterial({ color: 0xffd21e, transparent: true, opacity: 0, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
  c.group.add(ring);
  return ring;
});

const ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff23a }));
scene.add(ball);
const TRAIL = 7;
const trail = Array.from({ length: TRAIL }, (_, i) => {
  const m = new THREE.Mesh(ball.geometry, new THREE.MeshBasicMaterial({ color: 0xfff7a0, transparent: true, opacity: 0.4 * (1 - i / TRAIL), depthWrite: false }));
  m.scale.setScalar(0.9 - i * 0.09);
  scene.add(m);
  return m;
});
const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
ballShadow.rotation.x = -Math.PI / 2;
scene.add(ballShadow);
const mark = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.5, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
mark.rotation.x = -Math.PI / 2; mark.position.y = 0.05;
scene.add(mark);

// The winner's medal, held in front of the camera when the game ends.
const medal = new THREE.Group();
medal.position.set(-8.5, -0.6, -17); medal.visible = false;
camera.add(medal);
new GLTFLoader().load(`${MODELS}medal.glb`, (g) => {
  g.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.material = new THREE.MeshBasicMaterial({ map: (m.material as THREE.MeshStandardMaterial).map }); // unlit, so the gold stays bright
  });
  g.scene.scale.setScalar(2.6);
  medal.add(g.scene);
});

// Render at a low internal resolution and scale up sharply for the arcade look.
function resize(): void {
  const w = window.innerWidth, h = window.innerHeight;
  const scale = Math.max(1, Math.round(h / 480));
  renderer.setPixelRatio(1);
  renderer.setSize(Math.ceil(w / scale), Math.ceil(h / scale), false);
  camera.aspect = w / h;
  // Keep the whole court in view on narrow windows.
  camera.fov = w / h < 1.5 ? FOV * (1.5 / (w / h)) : FOV;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
// Debug: ?closeup=front|back|side puts the camera next to the near player at the serve position.
const closeup = params.get('closeup');
if (closeup) {
  const at = { front: [11, 7, 3], back: [1, 8, 43], side: [-14, 5, 23] }[closeup] ?? [11, 7, 3];
  camera.position.set(at[0], at[1], at[2]); camera.lookAt(5, 3.6, 23.2);
}

// ---------- Input ----------
const keys = new Set<string>();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM') sound.toggle();
  if (e.code === 'Escape') showMenu(true);
  if (e.code === 'Enter' && (!$('menu').hidden || state?.phase === 'over')) start();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
const any = (...codes: string[]): boolean => codes.some((c) => keys.has(c));

function readHuman(): Input {
  let mx = (any('KeyD', 'ArrowRight') ? 1 : 0) - (any('KeyA', 'ArrowLeft') ? 1 : 0);
  let my = (any('KeyW', 'ArrowUp') ? 1 : 0) - (any('KeyS', 'ArrowDown') ? 1 : 0);
  let drive = any('KeyJ', 'KeyZ'), soft = any('KeyK', 'KeyX'), lob = any('KeyL', 'KeyC'), mod = any('ShiftLeft', 'ShiftRight');
  const pad = navigator.getGamepads?.().find((p) => p && p.connected);
  if (pad) {
    const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0, b = (i: number): boolean => !!pad.buttons[i]?.pressed;
    if (ax > 0.4 || b(15)) mx = 1; else if (ax < -0.4 || b(14)) mx = -1;
    if (ay < -0.4 || b(12)) my = 1; else if (ay > 0.4 || b(13)) my = -1;
    drive ||= b(0); soft ||= b(1); lob ||= b(3) || b(2); mod ||= b(4) || b(5) || b(6) || b(7);
  }
  return { mx, my, drive, soft, lob, mod };
}

// ---------- Match ----------
const sound = new Sound();
const human: PlayerDef = { name: 'You', attrs: { power: 5, speed: 5, accuracy: 5, control: 5, reflexes: 5, stamina: 5, defense: 5 } };
const NAMES: Record<string, string> = { banger: 'The Banger', dinker: 'Dink Master', wall: 'The Wall' };
let choice = { style: params.get('style') ?? 'banger', skill: params.get('skill') ?? 'rookie', target: Number(params.get('to') ?? 11) };
let state: MatchState | null = null;
let ctl: [Controller | null, Controller] = [null, makeCpu(makeBrain('banger', 'rookie'), 1)];
const events: MatchEvent[] = [];
let calloutTimer = 0, markTimer = 0;

function start(): void {
  const seed = Number(params.get('seed')) || (Date.now() & 0x7fffffff);
  const opp: PlayerDef = { name: NAMES[choice.style], attrs: STYLES[choice.style].attrs };
  const me: PlayerDef = demo ? { name: NAMES.dinker, attrs: STYLES.dinker.attrs } : human;
  state = createMatch({ seed, players: [me, opp], target: choice.target });
  ctl = [demo ? makeCpu(makeBrain('dinker', choice.skill), seed + 7) : null, makeCpu(makeBrain(choice.style, choice.skill), seed + 13)];
  chars[0].setLook(demo ? LOOKS.dinker : LOOKS.hero);
  chars[1].setLook(LOOKS[choice.style] ?? LOOKS.banger);
  showMenu(false);
  sound.unlock();
  callout('Game on', `First to ${choice.target}, win by 2`);
  // Debug: ?skip=seconds fast-forwards a demo match before the first frame.
  const skip = Number(params.get('skip')) || 0;
  for (let n = 0; demo && n < skip * 120 && state.phase !== 'over'; n++) {
    events.length = 0;
    stepMatch(state, [ctl[0]!(state, 0), ctl[1](state, 1)], events);
  }
  if (skip > 0) calloutTimer = 0.01;
  drawBoard();
}

function callout(big: string, small = '', secs = 1.4): void {
  $('callout').innerHTML = '';
  $('callout').append(big);
  if (small) { const s = document.createElement('small'); s.textContent = small; $('callout').append(s); }
  $('callout').classList.add('show');
  calloutTimer = secs;
}

function drawBoard(): void {
  if (!state) return;
  const s = state, rows = [0, 1].map((i) => {
    const r = document.createElement('div');
    r.className = 'r' + (s.server === i ? ' srv' : '');
    const dot = document.createElement('span'); dot.className = 'dot';
    const n = document.createElement('span'); n.className = 'n'; n.textContent = s.defs[i].name;
    const sc = document.createElement('span'); sc.className = 's'; sc.textContent = String(s.score[i]);
    r.append(dot, n, sc);
    return r;
  });
  const meta = document.createElement('div'); meta.className = 'meta';
  meta.textContent = `Side-out scoring · to ${s.target} · ${SKILLS[choice.skill].label} ${NAMES[choice.style]}`;
  $('board').replaceChildren(rows[1], rows[0], meta);
  const st = s.streak[0] >= 5 ? 'On fire!' : s.streak[0] >= 3 ? 'Heating up' : '';
  $('streak').textContent = st ? `${st} · ${s.streak[0]} rallies` : '';
}

const REASON: Record<string, string> = { out: 'Out', net: 'Net', 'serve fault': 'Serve fault', kitchen: 'Kitchen!', 'two-bounce rule': 'Let it bounce', winner: 'Winner' };

function handle(e: MatchEvent): void {
  const s = state!;
  if (e.type === 'hit') { sound.hit(e.shot === 'smash' ? 1.5 : e.shot === 'dink' || e.shot.includes('drop') ? 0.6 : 1); chars[1 - e.player].splitStep(); }
  else if (e.type === 'serve') { sound.hit(0.9); chars[1 - e.player].splitStep(); }
  else if (e.type === 'bounce') { sound.bounce(); mark.position.set(e.x, 0.05, -e.y); markTimer = 0.5; }
  else if (e.type === 'net') sound.net();
  else if (e.type === 'rally') {
    const mine = e.winner === 0;
    const who = e.reason === 'winner' ? '' : ` on ${s.defs[e.faultBy].name}`;
    callout(e.point ? (mine ? 'Point!' : 'Point') : 'Side out', `${REASON[e.reason]}${who} · ${s.defs[e.winner].name} ${e.point ? 'scores' : 'takes the serve'}`, 1.5);
    if (e.point) sound.point(mine); else sound.sideOut();
    chars[e.winner].react(true); chars[1 - e.winner].react(false);
    drawBoard();
  } else if (e.type === 'over') {
    callout(e.winner === 0 ? 'You win!' : `${s.defs[e.winner].name} wins`, `${s.score[0]} – ${s.score[1]} · Enter to play again · Esc for menu`, 9999);
    sound.point(e.winner === 0);
  }
}

// ---------- Menu ----------
function showMenu(on: boolean): void { $('menu').hidden = !on; }
function buttons(host: string, items: [string, string][], get: () => string, set: (v: string) => void): void {
  const el = $(host);
  const paint = (): void => { for (const b of Array.from(el.children) as HTMLButtonElement[]) b.classList.toggle('on', b.dataset.v === get()); $('blurb').textContent = STYLES[choice.style].blurb; };
  el.replaceChildren(...items.map(([v, label]) => { const b = document.createElement('button'); b.textContent = label; b.dataset.v = v; b.onclick = () => { set(v); paint(); }; return b; }));
  paint();
}
buttons('styles', Object.keys(STYLES).map((k) => [k, NAMES[k]]), () => choice.style, (v) => (choice.style = v));
buttons('skills', Object.entries(SKILLS).map(([k, v]) => [k, v.label]), () => choice.skill, (v) => (choice.skill = v));
buttons('targets', [['7', 'Quick · 7'], ['11', 'Standard · 11'], ['15', 'Championship · 15']], () => String(choice.target), (v) => (choice.target = Number(v)));
$('start').onclick = start;
if (demo || params.has('autostart')) start();

// ---------- Loop: fixed 120 Hz simulation, render every frame ----------
let last = performance.now(), acc = 0, time = 0, trailTick = 0;
const frozen = Number(params.get('freeze')) || 0; // debug: stop the match clock after this many seconds
function frame(now: number): void {
  const dtReal = Math.min(0.1, (now - last) / 1000);
  last = now; time += dtReal;
  if (state && $('menu').hidden && !(frozen && time > frozen)) {
    acc += dtReal;
    while (acc >= DT) {
      acc -= DT;
      const inputs: [Input, Input] = [ctl[0] ? ctl[0](state, 0) : readHuman(), ctl[1](state, 1)];
      events.length = 0;
      stepMatch(state, inputs, events);
      for (const e of events) handle(e);
    }
    if (calloutTimer > 0 && (calloutTimer -= dtReal) <= 0) $('callout').classList.remove('show');
    if (state.phase === 'serve' && state.server === 0 && !ctl[0] && state.serveClock > 0.4 && calloutTimer <= 0) callout('Your serve', 'Press Drive, Soft or Lob', 0.2);
  }
  draw(dtReal);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

function draw(dt: number): void {
  const excited = !!state && (state.phase === 'dead' || state.phase === 'over');
  venue?.update(time, excited);
  if (!state) return;
  const s = state, b = s.ball;
  for (let i = 0; i < 2; i++) {
    const p = s.players[i];
    chars[i].update({
      x: p.x, y: p.y, vx: p.vx, vy: p.vy, side: i === 0 ? -1 : 1,
      armed: !!p.swing, charge: p.swing ? Math.min(1, p.swing.held / 0.8) : 0, hitTimer: Math.max(0, p.swingAnim),
      kind: p.swing?.kind ?? lastKind[i], ballX: b.x, ballY: b.y, ballZ: b.z,
      serving: (s.phase === 'serve' || s.hits <= 1) && s.server === i && s.lastHitter !== 1 - i, topSpeed: maxSpeed(s.defs[i], p),
    }, dt);
    if (p.swing) lastKind[i] = p.swing.kind;
    (rings[i].material as THREE.MeshBasicMaterial).opacity = p.swing ? 0.3 + 0.55 * Math.min(1, p.swing.held / 0.8) : 0;
  }
  ball.position.set(b.x, b.z + 0.2, -b.y);
  if ((trailTick += dt) > 1 / 90) {
    trailTick = 0;
    for (let i = TRAIL - 1; i > 0; i--) trail[i].position.copy(trail[i - 1].position);
    trail[0].position.copy(ball.position);
  }
  const fast = Math.hypot(b.vx, b.vy, b.vz) > 22 && s.phase === 'live';
  for (const t of trail) t.visible = fast;
  ballShadow.position.set(b.x, 0.045, -b.y);
  ballShadow.scale.setScalar(Math.max(0.5, 1.6 - b.z * 0.09));
  if (markTimer > 0) { markTimer -= dt; (mark.material as THREE.MeshBasicMaterial).opacity = Math.max(0, markTimer * 2); mark.scale.setScalar(1 + (0.5 - markTimer) * 2); }
  medal.visible = s.phase === 'over' && (s.winner === 0 || demo);
  if (medal.visible) medal.rotation.y = Math.sin(time * 1.6) * 0.9;
}
// Debug: ?force=fa|fh|ba|bh|oa|oh|run|shuffle|win|lose holds a pose on the near player.
const FORCE: Record<string, Partial<import('./characters').CharFrame>> = {
  fa: { armed: true, charge: 1, serving: false, ballX: 9, ballZ: 3, hitTimer: 0 }, fh: { hitTimer: 0.1, serving: false, ballX: 9, ballZ: 3 },
  ba: { armed: true, charge: 1, serving: false, ballX: 1, ballZ: 3, hitTimer: 0 }, bh: { hitTimer: 0.1, serving: false, ballX: 1, ballZ: 3 },
  oa: { armed: true, charge: 1, serving: false, ballX: 6, ballZ: 9, kind: 'drive', hitTimer: 0 }, oh: { hitTimer: 0.12, serving: false, ballZ: 9, kind: 'drive' },
  run: { vy: 14, serving: false }, shuffle: { vx: 14, serving: false }, idle: { serving: false },
};
const forced = params.get('force');
if (forced && FORCE[forced]) chars[0].force = FORCE[forced];
if (forced === 'win') chars[0].react(true);
if (forced === 'lose') chars[0].react(false);
const lastKind: ['drive' | 'soft' | 'lob', 'drive' | 'soft' | 'lob'] = ['drive', 'drive'];

// Debug handle for automated checks.
(window as unknown as { dod: unknown }).dod = { get state() { return state; } };
requestAnimationFrame(frame);
