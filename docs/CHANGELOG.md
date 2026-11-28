# Changelog

Keep in step with `package.json` and `site/devnotes.json`.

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
