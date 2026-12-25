# Changelog

Keep in step with `package.json` and `site/devnotes.json`.

## 0.4.0 (2026-12-24)

- Characters rebuilt for realism (`looks.ts`): bodies are lofted from elliptical cross-sections with real proportions (head about one-eighth of height); face, hair and headband are painted onto the head with a canvas texture; shirts carry trim and a back number. Same joints, same animation.
- Crowd removed from the stands at the creative director's request; rows of seats remain.

## 0.3.0 (2026-12-24)

- Characters are now built in code (`src/game/looks.ts`) from simple shapes on a named joint hierarchy. A `Look` is plain data: skin, hair style and colour, kit colours, accessories, build, height, paddle colour.
- Four looks: hero (the player), banger, dinker, wall. The opponent's look follows the chosen style.
- Removed the two Meshy character models (`man.glb`, `woman.glb`) at the creative director's request. The medal model stays.
- The animation system in `characters.ts` is unchanged and drives the new figures.

## 0.2.0 (2026-12-24)

- Venue rebuilt in code (`src/game/venue.ts`): sky, lighting, court and run-off, net, sponsor boards, three stands with an instanced crowd, floodlights, palms, skyline.
- Characters (`src/game/characters.ts`): two new models (`man.glb`, `woman.glb`), each reduced from a 600k to 900k triangle source to 7,000 triangles with a rebaked texture and a 16-bone skeleton fitted by script. The earlier trial model and the block figures are removed.
- Animation is generated from engine state with spring-eased joints: ready stance, stride and shuffle from real velocity, head tracking, split-step, forehand, backhand, overhead and serve swings, win and lose reactions.
- First-place medal model shown when the player wins. Ball trail. Camera changed to a 20 degree lens from further back. Internal resolution raised from about 360 to about 480 lines.
- Asset pipeline scripts: `scripts/lowpoly.py`, `scripts/rig.py`, `scripts/static_glb.py`.
- Debug: `?force=` holds a pose, `?closeup=front|back|side`, `?freeze=`.

## 0.1.2 (2026-11-27)

- Trial character model (`public/models/player.glb`, 5,167 triangles, 24 bones) loaded in place of the block figures, with code-driven run, ready and swing poses and a paddle attached to the right hand. Block figures remain as the fallback and behind `?blocks`.
- `scripts/shrink_glb.py` repacks a `.glb` with smaller JPEG textures (32 MB source became 1.3 MB).
- Debug: `?closeup=front|back` camera.

## 0.1.1 (2026-11-27)

- Fixed: GitHub Pages was serving the repository root (unbuilt source), so the Play button did nothing. Added a GitHub Actions workflow that builds and publishes `dist/`.
- The menu shows a message if the game code fails to load.
- Web manifest paths are relative so the site works under `/dinkordie/`.

## 0.1.0 (2026-11-27)

- Engine: ball physics, shot solver, movement, swing and contact model, rules, side-out scoring, seeded randomness.
- CPU opponents: three styles, three skill levels.
- Playable prototype: Three.js court, block-figure players, keyboard and gamepad, scoreboard, placeholder sound.
- Tests for physics, rules, scoring, full matches, reproducibility and CPU speed.
- Landing and version-tracking site.
- Governance documents.

## 0.0.1 (2026-11-27)

- Project direction, name and plan agreed.
