# Dink or Die

**Rule the Kitchen.** A retro arcade pickleball game by Tiny Mana Studios: real pickleball, ridiculous arcade personality, endless competitive progression.

Status: **Phase 1 prototype (v0.1.0).** One singles court against a CPU opponent, with placeholder block figures and sounds.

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

The site is static. Build command `npm run build`, output directory `dist`. The landing page is `dist/index.html` and the game is at `dist/play/`. `site/_headers` is read by Cloudflare Pages and Netlify.

## Version tracking

Each update gets an entry at the top of `site/devnotes.json` (shown on the site), a matching entry in `docs/CHANGELOG.md`, and the version in `package.json`.

## Documents

Everything about design and decisions is in [`docs/`](docs). Start with [GAME_DESIGN.md](docs/GAME_DESIGN.md), [ARCHITECTURE.md](docs/ARCHITECTURE.md) and [DECISIONS.md](docs/DECISIONS.md).
