# Architecture

## Stack (approved 2026-11-27)

| Layer | Choice | Notes |
| --- | --- | --- |
| Language | TypeScript (strict) | |
| Engine | Custom, in `src/engine` | No rendering, browser or clock dependencies |
| Rendering | Three.js, pinned (`package.json`) | Low-poly 3D court and players |
| Menus and career screens | React | Not added yet; Phase 1 has one small DOM menu |
| Audio | Web Audio API | Placeholder synthesized tones in Phase 1 |
| Build and tests | Vite, Vitest | |
| Backend | Supabase | From Phase 3. No backend before then |
| Hosting | GitHub Pages | `.github/workflows/pages.yml` builds and publishes `dist/` on every push to `main` |

## Layers

1. **Engine** (`src/engine`). Takes inputs, produces state and events. Deterministic: the same seed and inputs always give the same match.
2. **Controllers.** A human (keyboard or gamepad), a CPU brain (`cpu.ts`), later a replay file or network peer. All produce the same `Input` record each step.
3. **Presentation** (`src/game`). Three.js draws engine state; sound and HUD react to engine events.

Presentation may import the engine. The engine never imports presentation.

## Engine rules

- Fixed timestep: 120 steps per second (`DT` in `court.ts`).
- Units are feet and seconds. `x` across the court, `y` along it, `z` up. Net at `y = 0`. Player 0 defends `y < 0`.
- Only `+ - * /` and `Math.sqrt` in simulation code. No `Math.sin`, `Math.random`, `Date` or other calls that can differ between machines.
- All randomness comes from the seeded generator in `rng.ts`.
- Tuning values live in `TUNE` (`match.ts`) and `BALL_TUNING` (`ball.ts`).

## Repository layout

```
src/engine/   ball.ts court.ts shots.ts match.ts cpu.ts rng.ts
src/game/     main.ts venue.ts characters.ts looks.ts sound.ts game.css
tests/        engine tests (Vitest)
site/         landing and version-tracking site (static)
scripts/      build helpers, balance report (sim.ts)
docs/         governance documents
```

## Build

- `npm run dev` runs the game locally.
- `npm test` runs the engine tests.
- `npm run build` type-checks, builds the game into `dist/play/` and copies `site/` into `dist/`.
- `npm run preview` serves `dist/`.
