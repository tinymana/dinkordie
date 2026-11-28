// Small seeded generator (mulberry32). Integer maths only, so every browser
// and the server produce the same sequence from the same seed.
export interface RngState { s: number }

export function rngNext(r: RngState): number {
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Roughly normal, standard deviation 1, without log/cos (kept exact across machines).
export function rngGauss(r: RngState): number {
  return (rngNext(r) + rngNext(r) + rngNext(r) + rngNext(r) - 2) * 1.7320508;
}
