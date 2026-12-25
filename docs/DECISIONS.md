# Decisions

Newest first. Approved by the creative director unless marked open.

## 2026-11-27

| # | Decision | Outcome |
| --- | --- | --- |
| 1 | Project direction | Pure arcade sports game. No facility ownership, construction or business management. Replaces the first brief |
| 2 | Name | Dink or Die, tagline "Rule the Kitchen". Formerly Pickleball Dynasty |
| 3 | Rendering | Stylized low-poly 3D court and players, 2D menus and cards, pixel-art title screen kept as key art |
| 4 | Stack | TypeScript, Three.js, React, Web Audio, Vite, Vitest. Supabase from Phase 3 |
| 5 | Controls | Drive, soft shot, lob, one modifier. Aim by direction. Hold to charge |
| 6 | Match format | Side-out scoring, win by two. Quick 7, Standard 11, Championship 15. Single game by default, best of three in tournaments |
| 7 | Hosting | GitHub Pages at tinymana.github.io/dinkordie (chosen by the creative director), built by GitHub Actions |
| 8 | Repository | github.com/tinymana/dinkordie, pushing to `main` |
| 9 | Website | Version-tracking site modelled on the Ryan's Road site |

## Made during implementation, for review

| Item | What was done | Why |
| --- | --- | --- |
| Double-bounce assist | The engine waits for the bounce instead of letting the player fault on the return or third shot | Avoids accidental faults for new players. Can be switched off |
| React not yet added | Phase 1 has one small menu built with plain DOM | No need for the dependency until career screens exist |
| Serve | One button press, no timing meter yet | Keeps Phase 1 small; a meter can follow if wanted |
| Characters (2026-12-24) | Outside models were tried twice and rejected by the creative director, who then asked for characters to be made in-house. They are now built in code (`looks.ts`) | Creative director's request |
| Character style (2026-12-24) | Realistic proportions, "more Virtua Tennis". The big-head arcade style was tried and rejected | Creative director's direction |
| Crowd (2026-12-24) | Removed | Creative director: "no crowd" |
| Court (2026-12-24) | The supplied padel court was not used; a new stadium was built in code | Creative director: "make me a better court" |
| Camera (2026-12-24) | 20 degree lens from further back; about 480 lines internal resolution | Keeps the far player readable and shows the new characters |

## Open

| Item | Needed by |
| --- | --- |
| Final art and announcer voice sources | Phase 2 |
| Momentum triggers and bonuses | Phase 2 |
| Attribute numbers | Phase 3 |
| PIN length and recovery | Phase 3 |
| Launch roster size | Phase 3 |
| Backend plan and cost | Phase 3 |
| Online match transport | Phase 6 |
| Name and tagline clearance (trademark search) | Before public launch |
