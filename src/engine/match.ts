// The match engine: players, shots, pickleball rules and side-out scoring.
// Pure simulation. No rendering, no clocks, no unseeded randomness.
import { Ball, BallEvent, stepBall } from './ball';
import { COURT_HALF_W, DT, KITCHEN, inCourt } from './court';
import { RngState, rngGauss } from './rng';
import { planFlightTime, solveShot } from './shots';

export interface Attrs { power: number; speed: number; accuracy: number; control: number; reflexes: number; stamina: number; defense: number }
export interface PlayerDef { name: string; attrs: Attrs }
export type ShotKind = 'drive' | 'soft' | 'lob';
// mx / my are -1, 0 or 1 in court axes (my = +1 is toward the far baseline).
export interface Input { mx: number; my: number; drive: boolean; soft: boolean; lob: boolean; mod: boolean }
export const NO_INPUT: Input = { mx: 0, my: 0, drive: false, soft: false, lob: false, mod: false };

export interface Swing { kind: ShotKind; mod: boolean; t: number; held: number; holding: boolean; sinceRelease: number }
export interface PlayerState {
  x: number; y: number; vx: number; vy: number; stam: number;
  swing: Swing | null; cooldown: number; prev: [boolean, boolean, boolean];
  prevDist: number; volleyTimer: number; swingAnim: number;
}
export type Phase = 'serve' | 'live' | 'dead' | 'over';
export type RallyReason = 'winner' | 'out' | 'net' | 'serve fault' | 'kitchen' | 'two-bounce rule';
export type MatchEvent =
  | { type: 'serve'; player: number }
  | { type: 'hit'; player: number; shot: string; quality: number; volley: boolean }
  | { type: 'bounce'; x: number; y: number }
  | { type: 'net' }
  | { type: 'rally'; winner: number; reason: RallyReason; point: boolean; sideOut: boolean; faultBy: number }
  | { type: 'over'; winner: number };

export interface MatchConfig { seed: number; players: [PlayerDef, PlayerDef]; target?: number; firstServer?: 0 | 1; assistTwoBounce?: boolean }
export interface MatchState {
  step: number; rng: RngState; target: number; assistTwoBounce: boolean;
  defs: [PlayerDef, PlayerDef]; players: [PlayerState, PlayerState]; ball: Ball;
  score: [number, number]; server: number; boxSign: number; phase: Phase; winner: number;
  serveClock: number; deadTimer: number;
  hits: number; lastHitter: number; bounces: number; netTouched: boolean;
  streak: [number, number]; rallies: number; longestRally: number;
}

// Tuning values, kept together so feel can change without touching logic.
export const TUNE = {
  moveSpeed: 15, accel: 75, swingSlow: 0.5,
  reach: 3.3, sweet: 2.3, reachHigh: 8.8,
  driveSpeed: 46, smashSpeed: 66, smashHeight: 5.5, serveSpeed: 42,
  chargeTime: 0.8, chargeBonus: 0.15,
  deadTime: 1.6,
};

// Attributes run 0 to 10. Five is baseline; each point shifts a margin by 5%.
export const attrFactor = (a: number): number => 0.75 + 0.05 * a;
export const sideOf = (i: number): number => (i === 0 ? -1 : 1);
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export function maxSpeed(def: PlayerDef, p: PlayerState): number {
  return TUNE.moveSpeed * attrFactor(def.attrs.speed) * (0.85 + 0.15 * p.stam);
}

export function inKitchen(p: PlayerState): boolean {
  const ay = p.y < 0 ? -p.y : p.y;
  return ay <= KITCHEN && p.x >= -COURT_HALF_W && p.x <= COURT_HALF_W;
}

function newPlayer(): PlayerState {
  return { x: 0, y: 0, vx: 0, vy: 0, stam: 1, swing: null, cooldown: 0, prev: [false, false, false], prevDist: 99, volleyTimer: 0, swingAnim: 0 };
}

export function createMatch(cfg: MatchConfig): MatchState {
  const s: MatchState = {
    step: 0, rng: { s: cfg.seed >>> 0 }, target: cfg.target ?? 11, assistTwoBounce: cfg.assistTwoBounce ?? true,
    defs: cfg.players, players: [newPlayer(), newPlayer()],
    ball: { x: 0, y: 0, z: 2.6, vx: 0, vy: 0, vz: 0, spin: 0 },
    score: [0, 0], server: cfg.firstServer ?? 0, boxSign: 1, phase: 'serve', winner: -1,
    serveClock: 0, deadTimer: 0, hits: 0, lastHitter: -1, bounces: 0, netTouched: false,
    streak: [0, 0], rallies: 0, longestRally: 0,
  };
  setupServe(s);
  return s;
}

// Server stands on the right when their score is even, left when odd,
// and serves to the diagonally opposite service court.
export function setupServe(s: MatchState): void {
  const sv = s.server, rc = 1 - sv;
  const sideSign = (s.score[sv] % 2 === 0 ? 1 : -1) * (sv === 0 ? 1 : -1);
  s.boxSign = -sideSign;
  const a = s.players[sv], b = s.players[rc];
  a.x = sideSign * 5; a.y = sideOf(sv) * 23.2;
  b.x = -sideSign * 5; b.y = sideOf(rc) * 21;
  for (const p of s.players) {
    p.vx = 0; p.vy = 0; p.swing = null; p.cooldown = 0; p.prevDist = 99; p.volleyTimer = 0;
    p.stam = clamp(p.stam + 0.3, 0, 1);
  }
  s.ball = { x: a.x, y: a.y, z: 2.6, vx: 0, vy: 0, vz: 0, spin: 0 };
  s.phase = 'serve'; s.serveClock = 0; s.hits = 0; s.lastHitter = -1; s.bounces = 0; s.netTouched = false;
}

function endRally(s: MatchState, winner: number, reason: RallyReason, faultBy: number, out: MatchEvent[]): void {
  if (s.phase !== 'live') return;
  const loser = 1 - winner;
  const point = winner === s.server;
  if (point) s.score[winner]++; else s.server = winner;
  s.streak[winner]++; s.streak[loser] = 0;
  s.rallies++;
  if (s.hits > s.longestRally) s.longestRally = s.hits;
  out.push({ type: 'rally', winner, reason, point, sideOut: !point, faultBy });
  if (point && s.score[winner] >= s.target && s.score[winner] - s.score[loser] >= 2) {
    s.phase = 'over'; s.winner = winner;
    out.push({ type: 'over', winner });
  } else {
    s.phase = 'dead'; s.deadTimer = TUNE.deadTime;
  }
}

function launch(s: MatchState, tx: number, ty: number, T0: number, spin: number, errR: number, q: number, margin: number, touch = 1): void {
  const b = s.ball;
  const T = planFlightTime(b, tx, ty, T0, spin, margin);
  const nx = tx + rngGauss(s.rng) * errR * 0.7;
  const ny = ty + rngGauss(s.rng) * errR;
  // Height error: a little always (worse touch = more), more on a poor contact.
  const jit = rngGauss(s.rng) * (0.028 * touch + 0.05 * (1 - q));
  const v = solveShot(b, nx, ny, T, spin, jit);
  b.vx = v.vx; b.vy = v.vy; b.vz = v.vz; b.spin = spin;
}

function doServe(s: MatchState, i: number, sw: Swing, inp: Input, out: MatchEvent[]): void {
  const p = s.players[i], def = s.defs[i], opp = -sideOf(i);
  s.ball.x = p.x; s.ball.y = p.y; s.ball.z = 2.6;
  const tx = s.boxSign * clamp(5 + inp.mx * s.boxSign * 3, 1.5, 8.5);
  let depth = 17, T: number, spin = 0.1;
  const d0 = Math.abs(p.y) + depth;
  if (sw.kind === 'drive') { T = d0 / (TUNE.serveSpeed * Math.sqrt(attrFactor(def.attrs.power))); if (sw.mod) spin = 0.6; }
  else if (sw.kind === 'soft') { depth = 13; T = 1.45; spin = -0.2; }
  else { depth = 18; T = 2.0; }
  const errR = 1.1 * (2 - attrFactor(def.attrs.accuracy));
  s.phase = 'live'; s.hits = 1; s.lastHitter = i; s.bounces = 0; s.netTouched = false;
  launch(s, tx, opp * depth, T, spin, errR, 0.8, 0.5);
  p.swing = null; p.cooldown = 0.25; p.swingAnim = 0.25;
  out.push({ type: 'serve', player: i });
}

function doHit(s: MatchState, i: number, dist: number, inp: Input, out: MatchEvent[]): void {
  const p = s.players[i], def = s.defs[i], a = def.attrs, b = s.ball, sw = p.swing!;
  const volley = s.bounces === 0;
  if (volley && s.hits <= 2) { endRally(s, 1 - i, 'two-bounce rule', i, out); return; }
  if (volley && inKitchen(p)) { endRally(s, 1 - i, 'kitchen', i, out); return; }

  const reach = TUNE.reach * (0.9 + 0.02 * a.reflexes);
  const stretch = clamp((dist - 1.2) / (reach - 1.2), 0, 1);
  const moveFrac = clamp(Math.sqrt(p.vx * p.vx + p.vy * p.vy) / TUNE.moveSpeed, 0, 1);
  const rushed = sw.t < 0.05 ? 1 : 0;
  const q = clamp(1 - 0.4 * stretch * (2 - attrFactor(a.defense)) - 0.25 * moveFrac - 0.15 * rushed, 0.05, 1);
  const charge = clamp(sw.held / TUNE.chargeTime, 0, 1);
  const opp = -sideOf(i);
  const fwd = inp.my * opp; // +1 = pushing toward the opponent: aim deeper
  const mod = sw.mod || inp.mod;

  let depth: number, T: number, spin: number, errR: number, shot: string, aimW: number, margin = 0.25;
  const distTo = (dep: number): number => { const dx = inp.mx * 6 - b.x, dy = opp * dep - b.y; return Math.sqrt(dx * dx + dy * dy); };
  if (sw.kind === 'drive') {
    const smash = b.z > TUNE.smashHeight;
    depth = smash ? 13 + 3 * fwd : 15.5 + 3 * fwd;
    const speed = (smash ? TUNE.smashSpeed : TUNE.driveSpeed) * attrFactor(a.power) * (1 + TUNE.chargeBonus * charge) * (0.75 + 0.25 * q) * (mod ? 0.93 : 1);
    T = distTo(depth) / speed;
    spin = mod ? 0.7 : 0.15;
    errR = (0.5 + 4.5 * (1 - q)) * (2 - attrFactor(a.accuracy)) * (smash ? 1.2 : 1);
    shot = smash ? 'smash' : volley ? 'volley' : 'drive';
    aimW = 6.5;
  } else if (sw.kind === 'soft') {
    const near = Math.abs(p.y) < 11;
    depth = (near ? 3.6 : 5) + 1.6 * fwd;
    T = (0.5 + 0.036 * distTo(depth)) * (mod ? 0.94 : 1);
    spin = mod ? -0.7 : -0.25;
    errR = (0.35 + 3.2 * (1 - q)) * (2 - attrFactor(a.control));
    shot = near ? 'dink' : s.hits === 2 ? 'third-shot drop' : 'drop';
    aimW = 6; margin = 0.2;
  } else {
    depth = 18.5 + 2 * fwd;
    T = 1.75 + 0.012 * distTo(depth);
    spin = mod ? 0.6 : 0;
    errR = (0.6 + 4 * (1 - q)) * (2 - attrFactor(a.accuracy));
    shot = 'lob'; aimW = 5; margin = 1;
  }
  if (volley) errR *= 2 - attrFactor(a.reflexes);

  s.hits++; s.lastHitter = i; s.bounces = 0; s.netTouched = false;
  launch(s, clamp(inp.mx * aimW, -8.8, 8.8), opp * clamp(depth, 1.5, 20.5), T, spin, errR, q, margin, 2 - attrFactor(sw.kind === 'soft' ? a.control : a.accuracy));
  p.swing = null; p.cooldown = 0.2; p.swingAnim = 0.25;
  if (volley) p.volleyTimer = 0.5;
  out.push({ type: 'hit', player: i, shot, quality: q, volley });
}

function onBounce(s: MatchState, x: number, y: number, out: MatchEvent[]): void {
  out.push({ type: 'bounce', x, y });
  if (s.phase !== 'live') return;
  const h = s.lastHitter, side = y < 0 ? 0 : 1;
  if (s.bounces >= 1) { endRally(s, h, 'winner', 1 - h, out); return; }
  if (side === h) { endRally(s, 1 - h, s.netTouched ? 'net' : 'out', h, out); return; }
  if (!inCourt(x, y)) { endRally(s, 1 - h, 'out', h, out); return; }
  if (s.hits === 1) {
    // Serve must land in the diagonal service court, beyond the kitchen line.
    const ay = y < 0 ? -y : y;
    if (x * s.boxSign < 0 || ay <= KITCHEN) { endRally(s, 1 - h, 'serve fault', h, out); return; }
  }
  s.bounces = 1;
}

function movePlayer(s: MatchState, i: number, inp: Input, locked: boolean): void {
  const p = s.players[i], def = s.defs[i];
  let mx = locked ? 0 : inp.mx, my = locked ? 0 : inp.my;
  if (mx !== 0 && my !== 0) { mx *= 0.70710678; my *= 0.70710678; }
  const full = maxSpeed(def, p);
  let top = full;
  if (p.swing && p.swing.held > 0.15) top *= TUNE.swingSlow;
  const tvx = mx * top, tvy = my * top, da = TUNE.accel * DT;
  p.vx += clamp(tvx - p.vx, -da, da);
  p.vy += clamp(tvy - p.vy, -da, da);
  const mag = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
  if (mag > full) { p.vx *= full / mag; p.vy *= full / mag; }
  p.x = clamp(p.x + p.vx * DT, -18, 18);
  const sg = sideOf(i);
  const ny = p.y + p.vy * DT;
  p.y = sg < 0 ? clamp(ny, -34, -0.6) : clamp(ny, 0.6, 34);
  const moving = mx !== 0 || my !== 0;
  p.stam = clamp(p.stam + (moving ? -0.018 / attrFactor(def.attrs.stamina) : 0.03) * DT, 0, 1);
  if (p.cooldown > 0) p.cooldown -= DT;
  if (p.swingAnim > 0) p.swingAnim -= DT;
}

const KINDS: ShotKind[] = ['drive', 'soft', 'lob'];

// Returns the kind pressed this step (a fresh press), and keeps swing state.
function updateSwing(p: PlayerState, inp: Input): boolean {
  const now: [boolean, boolean, boolean] = [inp.drive, inp.soft, inp.lob];
  let pressed = false;
  for (let k = 0; k < 3; k++) {
    if (now[k] && !p.prev[k] && p.cooldown <= 0 && !pressed) {
      p.swing = { kind: KINDS[k], mod: inp.mod, t: 0, held: 0, holding: true, sinceRelease: 0 };
      pressed = true;
    }
  }
  p.prev = now;
  const sw = p.swing;
  if (sw && !pressed) {
    sw.t += DT;
    if (sw.holding && now[KINDS.indexOf(sw.kind)]) { sw.held += DT; if (inp.mod) sw.mod = true; }
    else { sw.holding = false; sw.sinceRelease += DT; }
    if ((!sw.holding && sw.sinceRelease > 0.3) || sw.t > 1.5) { p.swing = null; p.cooldown = 0.2; }
  }
  return pressed;
}

const ballEv: BallEvent[] = [];

export function stepMatch(s: MatchState, inputs: [Input, Input], out: MatchEvent[]): void {
  if (s.phase === 'over') return;
  s.step++;
  const serving = s.phase === 'serve';
  for (let i = 0; i < 2; i++) {
    movePlayer(s, i, inputs[i], serving && i === s.server);
    const pressed = updateSwing(s.players[i], inputs[i]);
    if (serving && i === s.server && pressed && s.serveClock > 0.3) doServe(s, i, s.players[i].swing!, inputs[i], out);
  }

  if (s.phase === 'serve') {
    s.serveClock += DT;
    const p = s.players[s.server];
    s.ball.x = p.x; s.ball.y = p.y; s.ball.z = 2.6;
    return;
  }

  if (s.phase === 'live') {
    const b = s.ball;
    for (let i = 0; i < 2 && s.phase === 'live'; i++) {
      const p = s.players[i];
      const dx = b.x - p.x, dy = b.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const mine = s.lastHitter !== i && b.y * sideOf(i) > 0 && s.bounces <= 1 && b.z <= TUNE.reachHigh;
      const waitForBounce = s.assistTwoBounce && s.hits <= 2 && s.bounces === 0;
      if (mine && !waitForBounce && p.swing && p.cooldown <= 0) {
        const reach = TUNE.reach * (0.9 + 0.02 * s.defs[i].attrs.reflexes);
        if (dist <= TUNE.sweet || (dist <= reach && dist > p.prevDist)) doHit(s, i, dist, inputs[i], out);
      }
      p.prevDist = dist;
      // A volley's momentum must not carry the player into the kitchen.
      if (p.volleyTimer > 0) {
        p.volleyTimer -= DT;
        if (s.phase === 'live' && inKitchen(p)) endRally(s, 1 - i, 'kitchen', i, out);
      }
    }
  }

  ballEv.length = 0;
  stepBall(s.ball, DT, ballEv);
  for (const e of ballEv) {
    if (e.type === 'net') { s.netTouched = true; out.push({ type: 'net' }); }
    else onBounce(s, e.x, e.y, out);
  }

  if (s.phase === 'dead') {
    s.deadTimer -= DT;
    if (s.deadTimer <= 0) setupServe(s);
  }
}

// Exposed for rule tests.
export const _test = { onBounce, endRally, doHit };
