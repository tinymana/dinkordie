// Balance report: CPU versus CPU. Run with: npx vite-node scripts/sim.ts
import { makeBrain, makeCpu, STYLES } from '../src/engine/cpu';
import { MatchEvent, PlayerDef, createMatch, stepMatch } from '../src/engine/match';
for (const [a, b, sk] of [['banger', 'dinker', 'club'], ['wall', 'banger', 'club'], ['dinker', 'wall', 'club'], ['banger', 'banger', 'rookie'], ['dinker', 'dinker', 'pro']]) {
  const reasons: Record<string, number> = {}, shots: Record<string, number> = {};
  let hits = 0, rallies = 0, wins = [0, 0], secs = 0, unfinished = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const defs: [PlayerDef, PlayerDef] = [{ name: a, attrs: STYLES[a].attrs }, { name: b, attrs: STYLES[b].attrs }];
    const s = createMatch({ seed, players: defs, firstServer: (seed % 2) as 0 | 1 });
    const c = [makeCpu(makeBrain(a, sk), seed * 3), makeCpu(makeBrain(b, sk), seed * 5)];
    const ev: MatchEvent[] = [];
    while (s.phase !== 'over' && s.step < 120 * 60 * 30) stepMatch(s, [c[0](s, 0), c[1](s, 1)], ev);
    if (s.phase !== 'over') unfinished++; else wins[s.winner]++;
    secs += s.step / 120; rallies += s.rallies;
    for (const e of ev) { if (e.type === 'hit') { hits++; shots[e.shot] = (shots[e.shot] ?? 0) + 1; } if (e.type === 'rally') reasons[e.reason] = (reasons[e.reason] ?? 0) + 1; }
  }
  console.log(`${a} v ${b} (${sk}): wins ${wins} unfinished ${unfinished} avg ${(secs / 20 / 60).toFixed(1)} min, ${(hits / rallies).toFixed(1)} hits/rally`, reasons, shots);
}
