# CPU Opponents

## Principles

- A CPU produces the same `Input` record a human does, one per step.
- It sees only positions and the ball in flight. It never reads the player's buttons.
- It moves at the speed its attributes allow. A test checks this.
- Difficulty comes from reaction time, judgement and shot choice.

## How a CPU thinks (`src/engine/cpu.ts`)

1. **Read.** After a reaction delay, follow the ball's flight with the same physics and pick a point it can get to: a comfortable ball after the bounce, otherwise a volley, otherwise the best chance available. A judgement error is added to that point.
2. **Move.** Go there. When the ball is going away, recover to the kitchen line or the baseline depending on style.
3. **Choose.** Weigh drive, soft and lob by style and situation (ball height, who is at the net), and aim mostly away from the opponent.
4. **Swing.** Press the button shortly before contact.

## Styles in v0.1.0

| Style | Plays | Weakness |
| --- | --- | --- |
| The Banger | Drives nearly everything, big power | Poor soft game |
| Dink Master | Comes to the kitchen line, soft and precise | Little power |
| The Wall | Fast, steady, gets everything back | Rarely finishes points |

## Skill levels

| Level | Reaction (s) | Judgement error (ft) |
| --- | --- | --- |
| Rookie | 0.33 | 2.0 |
| Club | 0.26 | 1.4 |
| Pro | 0.17 | 0.8 |

## Known balance state (CPU versus CPU, 20 games each)

- Banger beats Dink Master 12 to 8, and beats The Wall 19 to 1. The Wall is too weak and needs work.
- Dink Master beats The Wall 15 to 5.
- Games between consistent CPUs run long (8 to 19 minutes at Club and Pro). Human games will differ; this needs play-testing.

Run `npx vite-node scripts/sim.ts` for the current report.

## Planned

The full roster structure (10 divisions, 8 opponents and a champion each, 10 legends), Technician and Lob Specialist styles, adaptability, champions with signature tactics. Roster size at launch is an open decision.
