import { BALL_R, GRAVITY, NET_HALF_W, netHeight } from './court';

export interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number }
export type BallEvent = { type: 'bounce'; x: number; y: number } | { type: 'net' };

// Tuning values. Drag suits a light perforated ball; spin > 0 is topspin.
export const BALL_TUNING = { drag: 0.012, magnus: 0.25, restitution: 0.64, grip: 0.8, spinKick: 0.14 };

export function stepBall(b: Ball, dt: number, out: BallEvent[]): void {
  const T = BALL_TUNING;
  const hs = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  const sp = Math.sqrt(hs * hs + b.vz * b.vz);
  const k = T.drag * sp;
  b.vx -= k * b.vx * dt;
  b.vy -= k * b.vy * dt;
  // A ball that has stopped bouncing rolls along the ground.
  const rolling = b.z <= BALL_R && b.vz === 0;
  if (rolling) { b.vx -= 2 * b.vx * dt; b.vy -= 2 * b.vy * dt; }
  else b.vz -= (k * b.vz + GRAVITY + T.magnus * b.spin * hs) * dt;

  const px = b.x, py = b.y, pz = b.z;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;

  // Net: test the height where the ball crosses the net plane.
  if ((py < 0 && b.y >= 0) || (py > 0 && b.y <= 0)) {
    const t = py / (py - b.y);
    const xi = px + (b.x - px) * t;
    const zi = pz + (b.z - pz) * t;
    if (xi >= -NET_HALF_W && xi <= NET_HALF_W && zi - BALL_R < netHeight(xi)) {
      b.x = xi;
      b.y = py < 0 ? -0.05 : 0.05;
      b.z = zi;
      b.vy = -b.vy * 0.12;
      b.vx *= 0.4;
      b.vz *= 0.4;
      out.push({ type: 'net' });
    }
  }

  if (b.z <= BALL_R && b.vz < 0) {
    b.z = BALL_R;
    out.push({ type: 'bounce', x: b.x, y: b.y });
    const f = T.grip + T.spinKick * b.spin;
    b.vx *= f;
    b.vy *= f;
    b.vz = -b.vz * T.restitution;
    b.spin *= 0.4;
    if (b.vz < 0.6) b.vz = 0;
  }
}

export function cloneBall(b: Ball): Ball {
  return { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, spin: b.spin };
}
