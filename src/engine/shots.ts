import { Ball, BallEvent, stepBall } from './ball';
import { BALL_R, DT, GRAVITY, netHeight } from './court';

export interface Launch { vx: number; vy: number; vz: number; netHit: boolean; netClear: number }

// Find the launch velocity that lands a ball at (tx, ty) after roughly T seconds.
// Vertical speed comes from T; horizontal speed is corrected by simulating the
// real flight (drag and spin included) a few times. Uses only + - * / sqrt.
export function solveShot(from: { x: number; y: number; z: number }, tx: number, ty: number, T: number, spin: number, vzJitter: number): Launch {
  const dx = tx - from.x, dy = ty - from.y;
  const d = Math.sqrt(dx * dx + dy * dy) || 0.001;
  const ux = dx / d, uy = dy / d;
  const vz = ((BALL_R - from.z + 0.5 * GRAVITY * T * T) / T) * (1 + vzJitter);
  let vh = d / T;
  let netHit = false, netClear = 99;
  const ev: BallEvent[] = [];
  for (let iter = 0; iter < 9; iter++) {
    const b: Ball = { x: from.x, y: from.y, z: from.z, vx: ux * vh, vy: uy * vh, vz, spin };
    netHit = false; netClear = 99;
    let landed = 0;
    for (let n = 0; n < 720; n++) {
      const py = b.y, pz = b.z, px = b.x;
      ev.length = 0;
      stepBall(b, DT, ev);
      if ((py < 0 && b.y >= 0) || (py > 0 && b.y <= 0)) {
        const t = py / (py - b.y);
        netClear = pz + (b.z - pz) * t - BALL_R - netHeight(px + (b.x - px) * t);
      }
      if (ev.length) {
        if (ev[0].type === 'net') { netHit = true; break; }
        const ex = b.x - from.x, ey = b.y - from.y;
        landed = Math.sqrt(ex * ex + ey * ey);
        break;
      }
    }
    // Fell short into the net: drag ate the speed. Push harder and try again.
    if (netHit) { vh *= 1.06; continue; }
    if (landed <= 0) break;
    const ratio = d / landed;
    if (ratio > 0.995 && ratio < 1.005) break;
    vh *= ratio;
  }
  return { vx: ux * vh, vy: uy * vh, vz, netHit, netClear };
}

// Raise the arc (longer flight) until the ball clears the net, up to a limit.
export function planFlightTime(from: { x: number; y: number; z: number }, tx: number, ty: number, T0: number, spin: number, margin: number): number {
  let T = T0;
  for (let k = 0; k < 10; k++) {
    const s = solveShot(from, tx, ty, T, spin, 0);
    if (!s.netHit && s.netClear > margin) return T;
    T += 0.07;
  }
  return T;
}
