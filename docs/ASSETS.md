# Assets

| Asset | Location | Status | Source |
| --- | --- | --- | --- |
| Title screen key art | `site/assets/title_screen.webp` | Final (key art) | Supplied by the creative director |
| Site icons and favicon | `site/assets/icon-*.png`, `site/favicon.png` | Placeholder | Drawn in code |
| Prototype screenshot | `site/assets/shot_court.webp` | Placeholder | Captured from the build |
| Fonts: Jersey 15, Tiny5 | `site/fonts`, `public/fonts` | In use | Same files as the Ryan's Road site; licence to be confirmed |
| Characters: hero, banger, dinker, wall | Built in `src/game/looks.ts` | In use | Code. Original designs, realistic proportions, painted faces |
| Meshy characters (man, woman) | Removed in v0.3.0 | Not used | Rejected by the creative director |
| First-place medal | `public/models/medal.glb` | In use | Meshy model supplied by the creative director, reduced to 3,000 triangles |
| Padel court model | Not in the repository | Not used | Supplied by the creative director; replaced by a court built in code at their request |
| Stadium (court, net, empty stands, boards, lights, palms, skyline) | Built in `src/game/venue.ts` | In use | Code. Sponsor names are invented |
| Paddle | Built in `src/game/looks.ts` | In use | Code |
| Sound effects | `src/game/sound.ts` | Placeholder | Synthesized |

The medal is Meshy-generated; that plan's commercial-use terms still need confirming.

`scripts/lowpoly.py`, `scripts/rig.py` and `scripts/static_glb.py` remain for turning a heavy `.glb` into a game-ready one, should outside models be used again.
