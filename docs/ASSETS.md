# Assets

| Asset | Location | Status | Source |
| --- | --- | --- | --- |
| Title screen key art | `site/assets/title_screen.webp` | Final (key art) | Supplied by the creative director |
| Site icons and favicon | `site/assets/icon-*.png`, `site/favicon.png` | Placeholder | Drawn in code |
| Prototype screenshot | `site/assets/shot_court.webp` | Placeholder | Captured from the build |
| Fonts: Jersey 15, Tiny5 | `site/fonts`, `public/fonts` | In use | Same files as the Ryan's Road site; licence to be confirmed |
| Player character, man | `public/models/man.glb` | In use, not yet approved as final | Meshy model supplied by the creative director (916k triangles, no rig). Reduced to 7,000 triangles, texture rebaked to 1024, skeleton and skin weights fitted by `scripts/rig.py` |
| Opponent character, woman | `public/models/woman.glb` | In use, not yet approved as final | As above (600k triangles source) |
| First-place medal | `public/models/medal.glb` | In use | Meshy model supplied by the creative director, reduced to 3,000 triangles |
| Padel court model | Not in the repository | Not used | Supplied by the creative director; replaced by a court built in code at their request |
| Stadium (court, net, stands, crowd, boards, lights, palms, skyline) | Built in `src/game/venue.ts` | In use | Code. Sponsor names are invented |
| Paddle | Built in `src/game/characters.ts` | Placeholder | Code |
| Sound effects | `src/game/sound.ts` | Placeholder | Synthesized |

Meshy-generated assets: the plan's commercial-use terms still need confirming, and the two characters should be checked for resemblance to any real person before public launch, since the brief requires original characters.

To add a character: `python3 scripts/lowpoly.py source.glb name 7000 1024`, then `python3 scripts/rig.py name public/models/name.glb`. The source should be a standing figure with arms out to the sides.
