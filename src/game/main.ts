// Phase 1 presentation: draws the engine's state with Three.js and feeds it input.
// Nothing here decides gameplay; the engine in src/engine does.
import * as THREE from 'three';
import { COURT_HALF_L, COURT_HALF_W, DT, KITCHEN, NET_HALF_W, NET_H_CENTER, NET_H_POST } from '../engine/court';
import { Controller, SKILLS, STYLES, makeBrain, makeCpu } from '../engine/cpu';
import { Input, MatchEvent, MatchState, PlayerDef, createMatch, sideOf, stepMatch } from '../engine/match';
import { Sound } from './sound';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
const demo = params.has('demo'); // CPU versus CPU, the seed of a future attract mode

// ---------- Scene ----------
// Engine (x, y, z-up) maps to Three (x, z, -y).
const canvas = $<HTMLCanvasElement>('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a1466);
scene.fog = new THREE.Fog(0x3a1466, 90, 220);
const camera = new THREE.PerspectiveCamera(28, 16 / 9, 1, 400);
camera.position.set(0, 33, 66);
camera.lookAt(0, 1, -1);

scene.add(new THREE.HemisphereLight(0xffd6f5, 0x2a1050, 1.5));
const sun = new THREE.DirectionalLight(0xfff0d0, 1.6);
sun.position.set(-20, 40, 30);
scene.add(sun);

const mat = (color: number, opts: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...opts });
function box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, parent: THREE.Object3D = scene): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function flat(w: number, d: number, color: number, x: number, z: number, y: number): void {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  scene.add(m);
}

// Ground, court, kitchens and lines.
flat(400, 400, 0x2f7d3c, 0, 0, -0.02);
flat(34, 64, 0x1f5fae, 0, 0, 0); // surround
flat(20, 44, 0x2b78d6, 0, 0, 0.01); // court
flat(20, KITCHEN, 0x8a4fd6, 0, -KITCHEN / 2, 0.02); // far kitchen
flat(20, KITCHEN, 0x8a4fd6, 0, KITCHEN / 2, 0.02); // near kitchen
const LW = 0.17;
for (const z of [-COURT_HALF_L, -KITCHEN, KITCHEN, COURT_HALF_L]) flat(20 + LW, LW, 0xffffff, 0, z, 0.03);
for (const x of [-COURT_HALF_W, COURT_HALF_W]) flat(LW, 44, 0xffffff, x, 0, 0.03);
for (const s of [-1, 1]) flat(LW, COURT_HALF_L - KITCHEN, 0xffffff, 0, s * (KITCHEN + (COURT_HALF_L - KITCHEN) / 2), 0.03);

// Net and posts.
const net = new THREE.Mesh(new THREE.PlaneGeometry(NET_HALF_W * 2, NET_H_CENTER), new THREE.MeshBasicMaterial({ color: 0x0b0b16, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
net.position.set(0, NET_H_CENTER / 2, 0);
scene.add(net);
box(NET_HALF_W * 2, 0.16, 0.08, 0xffffff, 0, NET_H_CENTER + 0.05, 0);
for (const s of [-1, 1]) box(0.25, NET_H_POST, 0.25, 0xd9d9e6, s * NET_HALF_W, NET_H_POST / 2, 0);

// Backdrop: fence, stands with a crowd of coloured blocks, floodlights.
box(70, 5, 0.4, 0x241046, 0, 2.5, -40);
for (let row = 0; row < 5; row++) box(64, 2.2, 3, 0x3b1f6e, 0, 6 + row * 2.2, -43 - row * 3);
const crowdColors = [0xff3d9a, 0xffd21e, 0x9be7ff, 0xffffff, 0xff8a1e, 0x8af28a];
let cs = 12345;
const crowdRand = (): number => { cs = (cs * 1103515245 + 12345) & 0x7fffffff; return cs / 0x7fffffff; };
const crowd: THREE.Mesh[] = [];
for (let row = 0; row < 5; row++) for (let i = 0; i < 40; i++) {
  if (crowdRand() < 0.2) continue;
  crowd.push(box(1, 1.5, 1, crowdColors[Math.floor(crowdRand() * crowdColors.length)], -31 + i * 1.6, 7.9 + row * 2.2, -42.5 - row * 3));
}
for (const s of [-1, 1]) { box(0.6, 34, 0.6, 0x5a5a78, s * 30, 17, -38); box(7, 4, 1, 0xfff6c8, s * 30, 35, -38).material = new THREE.MeshBasicMaterial({ color: 0xfff6c8 }); }

// Block-figure players: big head, big paddle, so they read from the high camera.
interface Figure { g: THREE.Group; arm: THREE.Group; glow: THREE.Mesh }
function makeFigure(shirt: number, shorts: number, skin: number, hair: number, facing: number): Figure {
  const g = new THREE.Group();
  for (const s of [-1, 1]) box(0.55, 2.4, 0.6, skin, s * 0.42, 1.2, 0, g);
  box(1.5, 0.9, 0.9, shorts, 0, 2.5, 0, g);
  box(1.7, 2, 1, shirt, 0, 3.8, 0, g);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), mat(skin));
  head.position.set(0, 5.75, 0); g.add(head);
  box(1.9, 0.7, 1.9, hair, 0, 6.55, 0, g);
  box(1.9, 0.35, 0.3, 0xffffff, 0, 6.05, -0.95, g); // headband
  box(0.45, 1.7, 0.5, skin, -1.1, 3.7, 0, g);
  const arm = new THREE.Group(); arm.position.set(1.1, 4.4, 0); g.add(arm);
  box(0.45, 1.6, 0.5, skin, 0, -0.7, 0, arm);
  box(1.5, 1.9, 0.2, 0x1b1030, 0, -2.3, 0, arm);
  box(1.2, 1.5, 0.24, 0xffd21e, 0, -2.3, 0, arm);
  const glow = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 20), new THREE.MeshBasicMaterial({ color: 0xffd21e, transparent: true, opacity: 0 }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.05; g.add(glow);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04; g.add(shadow);
  g.rotation.y = facing > 0 ? 0 : Math.PI;
  scene.add(g);
  return { g, arm, glow };
}
const figs = [makeFigure(0xf4f4ff, 0x5b21b6, 0xd99a5b, 0xd8a531, 1), makeFigure(0xff3d9a, 0x12061f, 0xc98850, 0x4a2a14, -1)];

const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff23a }));
scene.add(ball);
const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }));
ballShadow.rotation.x = -Math.PI / 2;
scene.add(ballShadow);
const mark = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.5, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
mark.rotation.x = -Math.PI / 2; mark.position.y = 0.05;
scene.add(mark);

// Render at a low internal resolution and scale up sharply for the arcade look.
function resize(): void {
  const w = window.innerWidth, h = window.innerHeight;
  const scale = Math.max(1, Math.round(h / 360));
  renderer.setPixelRatio(1);
  renderer.setSize(Math.ceil(w / scale), Math.ceil(h / scale), false);
  camera.aspect = w / h;
  // Keep the whole court in view on narrow windows.
  camera.fov = w / h < 1.5 ? 28 * (1.5 / (w / h)) : 28;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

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
  if (e.type === 'hit') sound.hit(e.shot === 'smash' ? 1.5 : e.shot === 'dink' || e.shot.includes('drop') ? 0.6 : 1);
  else if (e.type === 'serve') sound.hit(0.9);
  else if (e.type === 'bounce') { sound.bounce(); mark.position.set(e.x, 0.05, -e.y); markTimer = 0.5; }
  else if (e.type === 'net') sound.net();
  else if (e.type === 'rally') {
    const mine = e.winner === 0;
    const who = e.reason === 'winner' ? '' : ` on ${s.defs[e.faultBy].name}`;
    callout(e.point ? (mine ? 'Point!' : 'Point') : 'Side out', `${REASON[e.reason]}${who} · ${s.defs[e.winner].name} ${e.point ? 'scores' : 'takes the serve'}`, 1.5);
    if (e.point) sound.point(mine); else sound.sideOut();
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
let last = performance.now(), acc = 0, time = 0;
function frame(now: number): void {
  const dtReal = Math.min(0.1, (now - last) / 1000);
  last = now; time += dtReal;
  if (state && $('menu').hidden) {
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
  if (!state) return;
  const s = state;
  for (let i = 0; i < 2; i++) {
    const p = s.players[i], f = figs[i];
    f.g.position.set(p.x, 0, -p.y);
    const moving = Math.hypot(p.vx, p.vy) > 1;
    f.g.position.y = moving ? Math.abs(Math.sin(time * 16 + i)) * 0.25 : 0;
    // Paddle arm: cocked while a swing is armed, whips through on contact.
    const target = p.swingAnim > 0 ? -2.4 * (p.swingAnim / 0.25) + 0.6 : p.swing ? 1.1 : 0.15;
    f.arm.rotation.x += (target - f.arm.rotation.x) * Math.min(1, dt * 25);
    (f.glow.material as THREE.MeshBasicMaterial).opacity = p.swing ? 0.35 + 0.5 * Math.min(1, p.swing.held / 0.8) : 0;
    f.g.rotation.z = -sideOf(i) * p.vx * 0.008;
  }
  const b = s.ball;
  ball.position.set(b.x, b.z + 0.2, -b.y);
  ballShadow.position.set(b.x, 0.045, -b.y);
  const sh = Math.max(0.5, 1.6 - b.z * 0.09);
  ballShadow.scale.set(sh, sh, sh);
  if (markTimer > 0) { markTimer -= dt; (mark.material as THREE.MeshBasicMaterial).opacity = Math.max(0, markTimer * 2); mark.scale.setScalar(1 + (0.5 - markTimer) * 2); }
  const excited = s.phase === 'dead' || s.phase === 'over';
  for (let i = 0; i < crowd.length; i += excited ? 1 : 7) crowd[i].position.y += Math.sin(time * (excited ? 18 : 3) + i) * (excited ? 0.03 : 0.004);
}

// Debug handle for automated checks.
(window as unknown as { dod: unknown }).dod = { get state() { return state; } };
requestAnimationFrame(frame);
