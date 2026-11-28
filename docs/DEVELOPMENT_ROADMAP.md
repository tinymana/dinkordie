# Development Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1. Gameplay engine | One singles court, movement, ball, shots, rules, scoring, basic CPU, keyboard and gamepad | In progress |
| 2. Arcade presentation | Characters, animation, HUD, player cards, commentary, momentum, clutch moments, celebrations, replays | Planned |
| 3. Hangtime career | Create-a-player, name and PIN, saved careers, attributes, experience, roster, divisions, champions, stats | Planned |
| 4. World Tour | Brackets, world rankings, training minigames, venues, rivalries, legends, unlocks | Planned |
| 5. Doubles | Doubles play, partner AI, partner selection, doubles events and rankings | Planned |
| 6. Multiplayer dynasty | Private sessions, friend rankings, human doubles, private tournaments, seasons | Planned |
| 7. Polish and expansion | More opponents, courts, cosmetics, commentary, accessibility, optimisation | Planned |

Each phase opens with a proposal for the creative director's approval and closes with updated documents, passing tests and a new entry in `site/devnotes.json`.

## Phase 1 acceptance criteria

- [x] A full game to 11, win by two, plays start to finish with correct side-out scoring (CPU matches complete in tests)
- [x] Double-bounce, kitchen, serve, out and net faults each have an automated test
- [x] Seven shot types and both spins exist in the engine
- [x] The same seed and inputs reproduce the same match (test)
- [x] The CPU never moves faster than its attributes allow (test)
- [x] Keyboard and gamepad input are wired
- [ ] Shots are visibly distinct to a player (needs play-testing)
- [ ] A new player can rally within 30 seconds (needs play-testing)
- [ ] A well-played weaker character can beat a stronger mid-level CPU (needs play-testing)
- [ ] Replay files can be saved and played back
- [ ] 60 frames per second on a typical desktop browser (not measured)
- [ ] Gamepad checked on real hardware
- [ ] The creative director has played it and says the rally is fun

Phase 1 does not close until the last box is ticked.
