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
| Trial character | A Meshy-generated rigged model supplied by the creative director is loaded for both players (opponent tinted), head scaled 1.35 times | To judge the look in the game. Whether Meshy is the art source for opponents, and how created players get modular parts, is still open |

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
