# Dink or Die

**Rule the Kitchen.** A retro arcade pickleball game by Tiny Mana Studios: real pickleball, ridiculous arcade personality, endless competitive progression.

Status: **Phase 1 prototype (v0.3.0).** One singles match against a CPU opponent in a full stadium, with original characters built and animated in code, and placeholder sounds.

## Run it

```
npm install
npm run dev        # play locally
npm test           # engine tests
npm run build      # builds the game and the site into dist/
npm run preview    # serves dist/ at http://localhost:4173
```

## Controls

| Action | Keyboard | Controller |
| --- | --- | --- |
| Move | WASD or arrows | Left stick or D-pad |
| Drive | J (or Z) | A |
| Soft shot (dink or drop) | K (or X) | B |
| Lob | L (or C) | Y or X |
| Spin modifier | Shift | Any shoulder button |
| Mute, menu | M, Esc | |

Press a shot button before the ball arrives; hold it to charge. Hold a direction at contact to aim.

## Hosting

The site is published to GitHub Pages at https://tinymana.github.io/dinkordie/ by `.github/workflows/pages.yml`, which runs the tests, builds, and deploys `dist/` on every push to `main`. The landing page is `dist/index.html` and the game is at `dist/play/`.

One-time setup: in the repository on GitHub, Settings, Pages, set **Source** to **GitHub Actions**. Until that is set, Pages serves the unbuilt source and the game will not start.

Opening the HTML files directly from disk will not work; use `npm run preview`.

## Version tracking

Each update gets an entry at the top of `site/devnotes.json` (shown on the site), a matching entry in `docs/CHANGELOG.md`, and the version in `package.json`.

## Documents

Everything about design and decisions is in [`docs/`](docs). Start with [GAME_DESIGN.md](docs/GAME_DESIGN.md), [ARCHITECTURE.md](docs/ARCHITECTURE.md) and [DECISIONS.md](docs/DECISIONS.md).
