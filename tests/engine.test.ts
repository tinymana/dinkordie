import { describe, expect, it } from 'vitest';
import { Ball, BallEvent, stepBall } from '../src/engine/ball';
import { DT } from '../src/engine/court';
import { makeBrain, makeCpu, STYLES } from '../src/engine/cpu';
import { Input, MatchEvent, MatchState, NO_INPUT, PlayerDef, _test, createMatch, maxSpeed, stepMatch } from '../src/engine/match';
import { solveShot } from '../src/engine/shots';

const even: PlayerDef = { name: 'Even', attrs: { power: 5, speed: 5, accuracy: 5, control: 5, reflexes: 5, stamina: 5, defense: 5 } };
const fresh = (over: Partial<MatchState> = {}): MatchState => Object.assign(createMatch({ seed: 1, players: [even, even] }), over);
const live = (over: Partial<MatchState>): MatchState => fresh({ phase: 'live', hits: 3, lastHitter: 0, bounces: 0, ...over });
const rally = (ev: MatchEvent[]) => ev.find((e) => e.type === 'rally') as Extract<MatchEvent, { type: 'rally' }> | undefined;

function fly(b: Ball, maxSteps = 2000): BallEvent[] {
  const ev: BallEvent[] = [];
  for (let i = 0; i < maxSteps && ev.length === 0; i++) stepBall(b, DT, ev);
  return ev;
}

describe('ball physics', () => {
  it('bounces like a pickleball: a 78 inch drop rebounds 30 to 34 inches', () => {
    const b: Ball = { x: 0, y: 5, z: 6.5, vx: 0, vy: 0, vz: 0, spin: 0 };
    fly(b);
    let peak = 0;
    for (let i = 0; i < 400; i++) { stepBall(b, DT, []); peak = Math.max(peak, b.z); }
    expect(peak * 12).toBeGreaterThan(29);
    expect(peak * 12).toBeLessThan(35);
  });
  it('stops a low ball at the net and lets a high one over', () => {
    const low: Ball = { x: 0, y: -5, z: 2, vx: 0, vy: 40, vz: 0, spin: 0 };
    expect(fly(low)[0].type).toBe('net');
    const high: Ball = { x: 0, y: -5, z: 4, vx: 0, vy: 40, vz: 6, spin: 0 };
    const e = fly(high)[0];
    expect(e.type).toBe('bounce');
    expect((e as { y: number }).y).toBeGreaterThan(0);
  });
  it('lets a ball travel around the post', () => {
    const b: Ball = { x: 12, y: -3, z: 1, vx: -8, vy: 30, vz: 4, spin: 0 };
    expect(fly(b)[0].type).toBe('bounce');
  });
  it('topspin lands shorter than slice for the same launch', () => {
    const land = (spin: number) => { const b: Ball = { x: 0, y: -20, z: 3, vx: 0, vy: 45, vz: 12, spin }; return (fly(b)[0] as { y: number }).y; };
    expect(land(0.8)).toBeLessThan(land(-0.8) - 2);
  });
  it('solver lands shots on target', () => {
    for (const [tx, ty, T] of [[5, 16, 1.1], [-4, 4, 1.2], [0, 19, 2]] as const) {
      const from = { x: 1, y: -18, z: 2.5 };
      const v = solveShot(from, tx, ty, T, 0.2, 0);
      const b: Ball = { ...from, vx: v.vx, vy: v.vy, vz: v.vz, spin: 0.2 };
      const e = fly(b)[0] as { x: number; y: number };
      expect(Math.hypot(e.x - tx, e.y - ty)).toBeLessThan(0.3);
    }
  });
});

describe('rules', () => {
  it('serves from the right on even scores to the diagonal court', () => {
    const s = fresh();
    expect(s.players[0].x).toBeGreaterThan(0);
    expect(s.boxSign).toBe(-1);
    const odd = fresh({ score: [1, 0] });
    odd.phase = 'dead'; odd.deadTimer = 0;
    stepMatch(odd, [NO_INPUT, NO_INPUT], []);
    expect(odd.players[0].x).toBeLessThan(0);
  });
  it('faults a serve that lands in the kitchen or the wrong court', () => {
    for (const [x, y] of [[-5, 5], [5, 15], [-5, 7]]) {
      const s = fresh({ phase: 'live', hits: 1, lastHitter: 0 });
      const ev: MatchEvent[] = [];
      _test.onBounce(s, x, y, ev);
      expect(rally(ev)?.reason).toBe('serve fault');
      expect(s.server).toBe(1); // side out
    }
    const ok = fresh({ phase: 'live', hits: 1, lastHitter: 0 });
    _test.onBounce(ok, -5, 15, []);
    expect(ok.phase).toBe('live');
  });
  it('calls out, net and double-bounce correctly', () => {
    let ev: MatchEvent[] = []; _test.onBounce(live({}), 11, 10, ev); expect(rally(ev)?.reason).toBe('out');
    ev = []; _test.onBounce(live({ netTouched: true }), 0, -2, ev); expect(rally(ev)?.reason).toBe('net');
    ev = []; _test.onBounce(live({ bounces: 1 }), 0, 12, ev); expect(rally(ev)).toMatchObject({ reason: 'winner', winner: 0 });
    ev = []; _test.onBounce(live({}), 10, 22, ev); expect(rally(ev)).toBeUndefined(); // lines are in
  });
  it('enforces the two-bounce rule and the kitchen', () => {
    const swing = { kind: 'drive' as const, mod: false, t: 0.2, held: 0.2, holding: true, sinceRelease: 0 };
    let s = live({ hits: 2, lastHitter: 1 }); s.players[0].swing = { ...swing }; s.players[0].y = -15;
    let ev: MatchEvent[] = []; _test.doHit(s, 0, 1, NO_INPUT, ev);
    expect(rally(ev)?.reason).toBe('two-bounce rule');
    s = live({ hits: 4, lastHitter: 1 }); s.players[0].swing = { ...swing }; s.players[0].y = -5; s.players[0].x = 0;
    ev = []; _test.doHit(s, 0, 1, NO_INPUT, ev);
    expect(rally(ev)?.reason).toBe('kitchen');
    s = live({ hits: 4, lastHitter: 1, bounces: 1 }); s.players[0].swing = { ...swing }; s.players[0].y = -5;
    s.ball = { x: 0, y: -4, z: 1.5, vx: 0, vy: 0, vz: 0, spin: 0 };
    ev = []; _test.doHit(s, 0, 1, NO_INPUT, ev);
    expect(rally(ev)).toBeUndefined(); // a bounced ball may be played from the kitchen
  });
  it('scores side-out and wins by two', () => {
    const s = live({ server: 0, score: [10, 10], lastHitter: 0, bounces: 1 });
    let ev: MatchEvent[] = []; _test.onBounce(s, 0, 12, ev);
    expect(s.score).toEqual([11, 10]); expect(s.phase).toBe('dead');
    s.phase = 'live'; s.lastHitter = 1; s.bounces = 1; ev = []; _test.onBounce(s, 0, -12, ev);
    expect(s.score).toEqual([11, 10]); expect(s.server).toBe(1); // receiver wins rally: side out, no point
    s.phase = 'live'; s.server = 0; s.lastHitter = 0; s.bounces = 1; ev = []; _test.onBounce(s, 0, 12, ev);
    expect(s.score).toEqual([12, 10]); expect(s.phase).toBe('over'); expect(s.winner).toBe(0);
  });
});

function playCpuMatch(seed: number, a: string, b: string, skill = 'club') {
  const defs: [PlayerDef, PlayerDef] = [{ name: a, attrs: STYLES[a].attrs }, { name: b, attrs: STYLES[b].attrs }];
  const s = createMatch({ seed, players: defs });
  const cpus = [makeCpu(makeBrain(a, skill), seed + 1), makeCpu(makeBrain(b, skill), seed + 2)];
  const log: Input[][] = [];
  const ev: MatchEvent[] = [];
  let tooFast = 0;
  while (s.phase !== 'over' && s.step < 120 * 60 * 30) {
    const inp: [Input, Input] = [cpus[0](s, 0), cpus[1](s, 1)];
    log.push(inp);
    stepMatch(s, inp, ev);
    for (let i = 0; i < 2; i++) { const p = s.players[i]; if (Math.hypot(p.vx, p.vy) > maxSpeed(defs[i], p) + 0.01) tooFast++; }
  }
  return { s, log, ev, defs, tooFast };
}

describe('full matches', () => {
  it('CPU matches finish with a legal score and real rallies', () => {
    for (const [a, b] of [['banger', 'dinker'], ['wall', 'banger'], ['dinker', 'wall']]) {
      const { s, ev, tooFast } = playCpuMatch(42, a, b);
      expect(s.phase).toBe('over');
      const [w, l] = s.winner === 0 ? s.score : [s.score[1], s.score[0]];
      expect(w).toBeGreaterThanOrEqual(11); expect(w - l).toBeGreaterThanOrEqual(2);
      const hits = ev.filter((e) => e.type === 'hit').length;
      expect(hits / s.rallies).toBeGreaterThan(1.5);
      expect(tooFast).toBe(0);
    }
  });
  it('is reproducible: same seed and inputs give the same match', () => {
    const first = playCpuMatch(7, 'banger', 'wall');
    const replay = createMatch({ seed: 7, players: first.defs });
    for (const inp of first.log) stepMatch(replay, inp as [Input, Input], []);
    expect(JSON.stringify(replay)).toBe(JSON.stringify(first.s));
  });
  it('better skill wins more often with the same style', () => {
    let pro = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const defs: [PlayerDef, PlayerDef] = [{ name: 'pro', attrs: STYLES.wall.attrs }, { name: 'rookie', attrs: STYLES.wall.attrs }];
      const s = createMatch({ seed, players: defs, firstServer: (seed % 2) as 0 | 1 });
      const c = [makeCpu(makeBrain('wall', 'pro'), seed), makeCpu(makeBrain('wall', 'rookie'), seed + 9)];
      while (s.phase !== 'over' && s.step < 120 * 60 * 30) stepMatch(s, [c[0](s, 0), c[1](s, 1)], []);
      if (s.winner === 0) pro++;
    }
    expect(pro).toBeGreaterThanOrEqual(9);
  });
});
