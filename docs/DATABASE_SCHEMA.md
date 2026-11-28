# Database Schema

Not yet built. Planned for Phase 3 (Supabase). No backend exists today.

| Table | Holds |
| --- | --- |
| players | id, name (unique, case-insensitive), pin_hash, optional recovery_email, created_at |
| characters | Appearance, nickname, celebration |
| careers | Per mode: experience, attribute allocation, rating, peak rating, division, streaks |
| opponent_records | Head-to-head against each CPU opponent |
| matches | Every ranked match: participants, score, seed, engine_version, replay, validated |
| match_stats | Per-player performance in a match |
| tournaments, tournament_results | Events and history |
| achievements, unlocks | Earned milestones and content |
| training_records | Minigame bests and medals |
| world_state | CPU ratings, rankings and calendar for a player's world |
| dynasties, dynasty_members, dynasty_seasons | Friend groups, standings, champions |
| sessions | Private multiplayer codes |

The CPU roster, venues, tournaments and cosmetics are data files in the repository.

## Name and PIN

- The PIN is sent over an encrypted connection to a server function and checked against a slow salted hash. It is never stored, logged or sent to another player.
- The browser cannot read the players table. Career writes go through server functions.
- Guessing is throttled per name and per network address. A device that has signed in before keeps a trusted token so a stranger cannot lock the owner out.
- Optional recovery email, used only to reset the PIN.
- Ranked results are accepted only after the server replays the recorded inputs through the same engine.

Open: 4 or 6 digit PIN (see DECISIONS.md).
