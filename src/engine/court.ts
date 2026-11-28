// Units: feet and seconds. x runs across the court, y along it, z is height.
// The net is at y = 0. Player 0 defends y < 0, player 1 defends y > 0.
export const DT = 1 / 120;
export const GRAVITY = 32.17;
export const COURT_HALF_W = 10; // 20 ft wide
export const COURT_HALF_L = 22; // 44 ft long
export const KITCHEN = 7; // non-volley zone depth each side
export const NET_HALF_W = 11; // posts sit 1 ft outside the sidelines
export const NET_H_CENTER = 34 / 12;
export const NET_H_POST = 36 / 12;
export const BALL_R = 0.122; // 2.9 in diameter

export function netHeight(x: number): number {
  const ax = x < 0 ? -x : x;
  return NET_H_CENTER + (NET_H_POST - NET_H_CENTER) * (ax > NET_HALF_W ? 1 : ax / NET_HALF_W);
}

export function inCourt(x: number, y: number): boolean {
  return x >= -COURT_HALF_W && x <= COURT_HALF_W && y >= -COURT_HALF_L && y <= COURT_HALF_L;
}
