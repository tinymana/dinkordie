# Working on Dink or Die

The creative director approves major gameplay, architectural and artistic decisions. The full brief is `docs/MASTER_BRIEF.md`.

- Do not change approved mechanics or add major features without approval. Approved decisions are in `docs/DECISIONS.md`; record new ones there.
- Before starting a new phase, present the design, requirements, risks and acceptance criteria and wait for approval.
- No facility ownership, business or money management. All characters, art and branding are original.
- Engine code (`src/engine`) must stay deterministic: only `+ - * /` and `Math.sqrt`, no `Math.random`, `Date`, or trigonometry calls, and no imports from `src/game`.
- Run `npm test` and `npm run build` before committing.
- For every shipped update: add an entry at the top of `site/devnotes.json`, update `docs/CHANGELOG.md`, bump `package.json`, and update any document the change affects.
- `npx vite-node scripts/sim.ts` prints a CPU-versus-CPU balance report.
