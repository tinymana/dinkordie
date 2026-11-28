# Changelog

Keep in step with `package.json` and `site/devnotes.json`.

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
