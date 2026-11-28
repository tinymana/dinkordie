# DINK OR DIE
## Tiny Mana Studios — Master Development Prompt

*Received 2026-11-27 under the working title Pickleball Dynasty. Renamed Dink or Die the same day. Kept as written apart from this note and the title.*

## 1. Your Role

Act as the lead game developer, gameplay engineer and technical architect for Tiny Mana Studios.

I am the creative director and retain final approval over major gameplay, architectural and artistic decisions.

Develop an original browser-based arcade pickleball game combining authentic pickleball mechanics, 32-bit retro graphics, exaggerated arcade presentation and an exceptionally deep competitive career mode.

This is a pure competitive sports game.

There will be NO facility ownership, construction, business management or SimGolf-inspired mechanics.

## 2. Retro DNA

### Virtua Tennis

- Responsive court movement.
- Accessible but skill-based racket mechanics.
- Elevated court perspective.
- Shot timing and placement.
- World Tour career progression.
- Training minigames.
- International tournaments.
- Increasingly difficult opponents.

### NBA Jam

- Exaggerated characters.
- Arcade personality.
- Colorful attribute dots.
- Outrageous commentary.
- Heating Up and On Fire mechanics.
- Dramatic celebrations.
- Secret characters.
- Arcade attract mode.
- Fast, competitive gameplay.

### NBA Hangtime

- Create-a-player.
- Name and PIN entry.
- Persistent player records.
- Earned attribute points.
- CPU opponent progression.
- Unlockable customization.
- Long-term competitive advancement.

All artwork, characters, branding, interfaces and audio must be original.

**Design philosophy: Real pickleball. Ridiculous arcade personality. Endless competitive progression.**

## 3. Core Gameplay Loop

The game must be built around an addictive, repeatable gameplay loop:

1. Create your player.
2. Establish your name and personal PIN.
3. Allocate starting attribute points.
4. Begin at the lowest competitive tier.
5. Challenge CPU opponents.
6. Earn experience and attribute points.
7. Improve your character.
8. Defeat division champions.
9. Advance through competitive rankings.
10. Unlock new opponents, venues and tournaments.
11. Compete against friends.
12. Become the world's highest-ranked player.

Every match should feel meaningful.

Players should always have another opponent to defeat, milestone to achieve, tournament to enter or attribute to improve.

Avoid unnecessary menus, management chores and excessive grinding.

## 4. Technical Architecture

The entire game must run inside a modern web browser without requiring installation.

Proposed technology stack:

- TypeScript — custom gameplay engine.
- Three.js — stylized 3D court rendering.
- React — menus, character creation and career interfaces.
- Supabase — persistent profiles, rankings and multiplayer.
- Vercel — web hosting.
- Web Audio API — music, commentary and sound effects.

Evaluate whether stylized low-poly 3D or a sprite-based 2.5D approach would best capture the Virtua Tennis and NBA Jam aesthetic.

Do not finalize the rendering architecture without approval.

The gameplay engine must operate independently from rendering and interface components.

Support:

- Fixed-timestep simulation.
- Reproducible ball physics.
- Player movement.
- Collision detection.
- CPU opponent behavior.
- Pickleball rules.
- Multiplayer synchronization.
- Persistent career saves.
- Replay recording.
- Server-side competitive result validation.
- Versioned save states.

Do not build an unnecessary rendering engine from scratch.

## 5. Visual Art Direction

Target a modern interpretation of late-1990s, 32-bit arcade sports games with Virtua Tennis-style court presentation.

Visual characteristics:

- Exaggerated human proportions.
- Expressive character faces.
- Stylized retro character models or sprites.
- Saturated colors.
- Bold arcade typography.
- Detailed courts.
- Animated spectators.
- Dramatic lighting.
- Colorful attribute dots.
- Expressive celebrations.
- Energetic broadcast graphics.
- Retro arcade menus.

The camera should provide a clear elevated view of the entire court while maintaining the visual personality of each player.

Avoid photorealism and generic mobile-game graphics.

The game should feel like an arcade sports title that could have existed around 1999–2001.

## 6. Authentic Pickleball Gameplay

The game must feel like pickleball, not simply tennis with different equipment.

Implement:

- Authentic court dimensions.
- Non-volley zone, also known as the kitchen.
- Double-bounce rule.
- Diagonal serving.
- Legal serve mechanics.
- Side-out scoring.
- Doubles serving rotation.
- Fault detection.
- Net collisions.
- Court boundaries.
- Kitchen violations.
- Win-by-two scoring.

Support singles and doubles.

### Shot Types

- Serve.
- Forehand.
- Backhand.
- Drive.
- Dink.
- Drop shot.
- Third-shot drop.
- Volley.
- Lob.
- Overhead smash.
- Topspin.
- Slice.
- Block.
- Defensive reset.
- Erne.
- Around-the-post shot.

Advanced shots should emerge from positioning, timing and ball trajectory.

The underlying gameplay must reward authentic pickleball strategy.

## 7. Arcade Controls

Borrow Virtua Tennis's accessible control philosophy.

Players should be able to learn the basic controls within 30 seconds.

Proposed controls:

- WASD or arrow keys — movement.
- Button 1 — drive or standard return.
- Button 2 — dink or soft shot.
- Button 3 — lob.
- Modifier — advanced spin or shot placement.

Support keyboard and gamepad controls.

Shot quality should depend on:

- Positioning.
- Contact timing.
- Movement direction.
- Shot selection.
- Aim.
- Player attributes.
- Ball trajectory.
- Fatigue.

Charging a shot may improve power but leave the player vulnerable to poor positioning.

Avoid complicated button combinations for basic actions.

## 8. Match Formats

Keep matches short and replayable.

Proposed formats:

| Format | Target Score |
|---|---:|
| Quick Match | 7 |
| Standard Match | 11 |
| Championship Match | 15 |

Standard matches should follow traditional pickleball scoring.

Optional arcade rally-scoring formats may be considered separately.

Support single-game matches and best-of-three tournament matches.

Exact match formats require approval.

## 9. NBA Hangtime-Style Create-a-Player

The character creator is one of the game's defining features.

Players can customize:

- Name.
- Nickname.
- Face.
- Hair.
- Facial hair.
- Skin tone.
- Height.
- Body type.
- Dominant hand.
- Nationality.
- Shirt.
- Shorts.
- Shoes.
- Hat.
- Paddle.
- Accessories.
- Signature celebration.

Include exaggerated character designs and humorous unlockable cosmetics.

Players should be able to create recognizable versions of themselves and their friends.

Use a modular character architecture that supports additional customization assets without rewriting the creator.

## 10. Name and PIN Career System

Replicate the simplicity of classic NBA Hangtime arcade cabinets.

Players enter:

- Player name.
- Personal PIN.

The game retrieves their permanent career.

Save:

- Character appearance.
- Attributes.
- Experience.
- Competitive rating.
- Current division.
- Wins and losses.
- Defeated opponents.
- Tournament history.
- Achievements.
- Unlocked courts.
- Unlocked cosmetics.
- Career records.

Players must be able to access their careers from different computers.

Implement secure authentication, rate limiting, protected credential storage and account recovery behind the arcade interface.

Personal PINs must never be exposed to other players.

## 11. NBA Jam-Style Player Cards

When highlighting a player, display their portrait and colorful attribute dots.

Example:

**THE KITCHEN KING**

POWER　　　　●●●●●●●○○○  
SPEED　　　　●●●●●●○○○○  
ACCURACY　　 ●●●●●●●●○○  
CONTROL　　　●●●●●●●●●○  
REFLEXES　　 ●●●●●●●○○○  
STAMINA　　　●●●●●●○○○○  
DEFENSE　　　●●●●●●●●○○  

Additional card information:

- Competitive rating.
- World ranking.
- Current division.
- Career wins and losses.
- Tournament championships.
- Current winning streak.
- Playing archetype.
- Signature celebration.

Use the same player card system for human players and CPU opponents.

## 12. Attribute Progression

Borrow NBA Hangtime's create-a-player progression system.

Players begin with a limited pool of attribute points.

As they complete matches, win tournaments and achieve milestones, they earn additional points to improve their characters.

Proposed attributes:

| Attribute | Effect |
|---|---|
| Power | Maximum effective shot velocity |
| Speed | Court movement and acceleration |
| Accuracy | Shot placement tolerance |
| Control | Dinks, drops and soft shots |
| Reflexes | Reaction and volley timing |
| Stamina | Resistance to fatigue |
| Defense | Recovery and difficult returns |

Allow players to specialize rather than immediately maximizing every attribute.

Potential archetypes:

- The Banger.
- The Dink Master.
- The Wall.
- The Speedster.
- The Technician.
- The Counterpuncher.
- The All-Rounder.
- The Kitchen King.

Attributes should provide meaningful advantages without replacing player skill.

Final starting points, progression rates and attribute caps require approval.

## 13. World Tour Career Mode

Combine Virtua Tennis's World Tour progression with NBA Hangtime's opponent ladder.

Players begin as unknown recreational competitors.

They gradually advance through increasingly prestigious venues, tournaments and competitive divisions.

The career should feature:

- Ranked CPU matches.
- Division championships.
- Rival challenges.
- Training minigames.
- International tournaments.
- Major championships.
- Invitational events.
- Unlockable opponents.
- Secret challengers.
- World rankings.
- Career milestones.

Players should be able to choose their next competitive event from available opportunities.

Avoid requiring players to manage finances, businesses or facilities.

The focus is entirely on becoming a better pickleball player.

## 14. Competitive Ranking System

Develop a fictional competitive rating system inspired by pickleball skill ratings.

Proposed divisions:

| Tier | Rating | Division |
|---|---|---|
| 01 | 2.0–2.49 | Rookie |
| 02 | 2.5–2.99 | Recreational |
| 03 | 3.0–3.49 | Club Player |
| 04 | 3.5–3.99 | Intermediate |
| 05 | 4.0–4.49 | Advanced |
| 06 | 4.5–4.99 | Elite Amateur |
| 07 | 5.0–5.49 | Semi-Pro |
| 08 | 5.5–5.99 | Professional |
| 09 | 6.0–6.49 | Tour Elite |
| 10 | 6.5+ | World Class |

These are fictional game ratings, not official DUPR ratings.

Ranking should account for:

- Opponent strength.
- Match results.
- Score differential.
- Tournament performance.
- Recent competitive results.
- Minimum qualifying matches.

Separate competitive rating from experience points.

Experience represents character development.

Competitive rating represents demonstrated performance.

Players cannot reach the highest competitive tier simply by repeatedly defeating weak opponents.

## 15. CPU Opponent Ladder

Create an original roster of memorable fictional pickleball players.

Proposed launch target:

- 10 competitive divisions.
- 8 regular opponents per division.
- 1 division champion per division.
- 10 hidden or legendary opponents.
- 100 total CPU opponents.

Every opponent must have:

- Name.
- Nickname.
- Portrait.
- Nationality.
- Appearance.
- Attributes.
- Playing style.
- Strengths.
- Weaknesses.
- Personality.
- Signature celebration.
- Rivalry potential.

Defeating opponents should permanently update the player's career record.

Division champions should feel like classic arcade boss encounters.

Higher-ranked opponents must demonstrate better tactics rather than simply receiving unrealistic speed and power advantages.

The final roster size requires approval.

## 16. CPU Artificial Intelligence

Develop distinct CPU playing styles.

Examples:

**The Banger**

- Aggressive drives.
- Powerful serves.
- Frequent attacks.
- Vulnerable to controlled soft play.

**The Dink Master**

- Patient kitchen rallies.
- Excellent placement.
- Strong control.
- Limited finishing power.

**The Wall**

- Exceptional defensive recovery.
- Long rallies.
- Consistent returns.
- Limited offensive aggression.

**The Technician**

- Precise shot selection.
- Strategic placement.
- Strong resets.
- Exploits positioning mistakes.

**The Lob Specialist**

- Frequently attacks players positioned too close to the kitchen.
- Forces difficult overhead returns.

CPU difficulty should improve through:

- Reaction speed.
- Anticipation.
- Court positioning.
- Shot selection.
- Error management.
- Adaptability.
- Tactical decision-making.

Avoid input reading, teleportation and impossible ball recovery.

## 17. Division Champions and Legendary Opponents

Each division should feature a recognizable champion.

Champions receive:

- Unique introduction.
- Signature venue.
- Distinct personality.
- Specialized attributes.
- Unique playing style.
- Rivalry commentary.
- Special victory celebration.

Defeating a champion should unlock the next stage of the career, subject to qualification requirements.

Legendary opponents can unlock through:

- Winning streaks.
- Tournament victories.
- Career milestones.
- Defeating every opponent in a division.
- Exceptional performances.
- Hidden achievements.

The game should retain the excitement of discovering secret characters in classic arcade sports games.

## 18. Virtua Tennis-Style Training Minigames

Introduce optional training challenges that improve specific player attributes.

Proposed minigames:

### Target Practice

Hit designated court targets to improve accuracy.

### Kitchen Challenge

Land consecutive dinks inside designated areas to improve control.

### Paddle Cannon

Return increasingly difficult balls from a ball machine to improve reflexes.

### Smash Attack

Destroy targets using overhead smashes to improve power.

### Court Dash

Complete movement and positioning challenges to improve speed.

### Rally Marathon

Maintain increasingly long rallies to improve stamina.

### Defensive Survival

Return difficult shots from disadvantaged positions to improve defense.

Training must be entertaining in its own right.

Include bronze, silver and gold achievement targets, personal records and friend leaderboards.

Prevent unlimited repetitive training from trivializing career progression.

## 19. NBA Jam Momentum System

Introduce a temporary arcade momentum mechanic.

### Heating Up

Proposed trigger:

- Three consecutive rallies won.

Presentation:

- Announcer calls “HEATING UP!”
- Glowing player indicators.
- Increased crowd excitement.
- Enhanced animations.

### On Fire

Proposed trigger:

- Five consecutive rallies won.

Presentation:

- Announcer calls “ON FIRE!”
- Flaming paddle effects.
- Ball trails.
- Dramatic sound effects.
- Special celebrations.

Potential gameplay effects:

- Small temporary power increase.
- Slightly improved shot timing tolerance.

All bonuses must be transparent and balanced.

Momentum must not allow players to ignore pickleball rules or automatically win rallies.

The system should distinguish rallies won from points scored when using traditional side-out scoring.

Final triggers, expiration rules and bonuses require playtesting and approval.

## 20. Clutch Moments

Create dramatic pressure situations during:

- Match point.
- Championship point.
- Major comeback opportunities.
- Rivalry matches.
- Record-breaking performances.

Presentation may include:

- Heartbeat audio.
- Crowd silence.
- Reduced music.
- Dramatic camera framing.
- Slow-motion replays after decisive shots.
- Explosive crowd reactions.

Never secretly manipulate the outcome of a shot.

## 21. Arcade Commentary

Develop an original dynamic announcer system.

Example lines:

- “WELCOME TO THE KITCHEN!”
- “HE'S HEATING UP!”
- “SHE'S ON FIRE!”
- “ABSOLUTELY PICKLED!”
- “WHAT A DINK!”
- “THE KITCHEN IS CLOSED!”
- “RETURN TO SENDER!”
- “THAT PADDLE IS SMOKING!”
- “SOMEBODY CALL THE FIRE DEPARTMENT!”
- “WE HAVE A NEW CHAMPION!”

Commentary should respond to:

- Shot quality.
- Momentum.
- Long rallies.
- Spectacular winners.
- Errors.
- Rivalries.
- Comebacks.
- Tournament results.
- Career achievements.

Use contextual selection and cooldowns to prevent excessive repetition.

## 22. Tournament System

Create a fictional international competitive circuit.

Tournament categories:

- Local Open.
- Regional Championship.
- National Open.
- International Invitational.
- World Tour Championship.
- Major Championship.

Support:

- Singles brackets.
- Doubles brackets.
- Seeded opponents.
- Qualification requirements.
- Tournament ranking points.
- Championship trophies.
- Historical winners.
- Recurring annual events.

CPU opponents should compete against one another through simulated matches.

The world rankings should evolve as tournaments are completed.

The career should feel like a living competitive sports universe.

## 23. Doubles Gameplay

Support:

- Human player with CPU partner.
- Two human partners.
- Human versus CPU teams.
- Human versus human teams.
- Ranked doubles tournaments.

Players can develop partnerships with recurring CPU characters.

Partner selection should encourage complementary attributes and playing styles.

Implement authentic doubles positioning and serving rotation.

Track singles and doubles rankings separately.

## 24. Career Tracker

Every player must have a permanent career record.

### Competitive Statistics

- Current rating.
- Highest career rating.
- World ranking.
- Current division.
- Matches played.
- Wins.
- Losses.
- Win percentage.
- Current winning streak.
- Longest winning streak.
- Tournament victories.
- Championships.
- Opponents defeated.
- Head-to-head records.

### Performance Statistics

- Aces.
- Winners.
- Unforced errors.
- Forced errors.
- Serve success percentage.
- Return success percentage.
- Dink success rate.
- Drop-shot success rate.
- Volley success rate.
- Smash winners.
- Longest rally.
- Average rally length.
- Kitchen violations.
- Clutch points won.
- Comeback victories.
- Shutouts.

### Career Achievements

- Division promotions.
- Champions defeated.
- Legendary opponents defeated.
- Perfect matches.
- Tournament trophies.
- Training medals.
- Unlocked cosmetics.
- Personal records.

Maintain separate records for CPU competition, human multiplayer, singles and doubles.

## 25. Unlockable Content

Reward competitive achievements with:

- New courts.
- New characters.
- Secret opponents.
- Paddle designs.
- Clothing.
- Hairstyles.
- Hats.
- Shoes.
- Signature celebrations.
- Player nicknames.
- Portrait frames.
- Special visual effects.

Avoid real-money pay-to-win mechanics.

The strongest rewards should come from playing and mastering the game.

## 26. Court Locations

Unlock increasingly prestigious venues as the player progresses.

Proposed locations:

- Neighborhood public courts.
- Recreation center.
- Beachside courts.
- Rooftop courts.
- Desert resort.
- Mountain retreat.
- Indoor sports arena.
- International stadium.
- Neon nighttime arena.
- World championship center.

Each venue should have distinctive artwork, spectators, environmental details and atmosphere.

Courts are competitive venues only.

There is no facility ownership or construction system.

## 27. Multiplayer

Allow friends to play together using persistent created characters.

Features:

- Private session codes.
- Head-to-head singles.
- Human doubles partners.
- Human versus CPU teams.
- Private tournaments.
- Friend leaderboards.
- Career comparisons.
- Rivalry records.
- Seasonal competitions.

Players must be able to continue their CPU careers independently when friends are unavailable.

Support a balanced multiplayer ruleset where character progression does not make newcomers uncompetitive.

## 28. Private Dynasty

Allow friends to establish persistent competitive groups.

Track:

- Friend rankings.
- Head-to-head records.
- Seasonal standings.
- Tournament champions.
- Singles records.
- Doubles records.
- Winning streaks.
- Career achievements.
- Historical champions.
- Hall of Fame.

Players should be able to compare their NBA Jam-style player cards at any time.

The dynasty should create long-term rivalries without requiring complicated league administration.

## 29. Arcade Attract Mode

The title screen should behave like a classic arcade cabinet.

When idle, cycle through:

- CPU opponent profiles.
- Player career cards.
- Gameplay demonstrations.
- World rankings.
- Tournament champions.
- Spectacular rallies.
- Secret character silhouettes.
- Training records.
- Friend leaderboards.
- Career achievements.

Use original arcade music, animated transitions and energetic sound effects.

## 30. Proposed Main Menu

- PLAY NOW
- WORLD TOUR
- CREATE PLAYER
- TRAINING
- MULTIPLAYER
- WORLD RECORDS
- OPTIONS

World Tour is the primary career experience.

Final menu structure requires creative director approval.

## 31. Development Roadmap

### Phase 1 — Gameplay Engine

Build one fully playable singles court.

Implement:

- Court rendering.
- Player movement.
- Ball physics.
- Shot timing.
- Shot placement.
- Serving.
- Drives.
- Dinks.
- Lobs.
- Volleys.
- Kitchen rules.
- Double-bounce rule.
- Scoring.
- Basic CPU opponent.
- Keyboard and gamepad support.

Do not proceed until the core gameplay is genuinely enjoyable.

### Phase 2 — Arcade Presentation

Implement:

- Character artwork.
- Player animations.
- Arcade HUD.
- Player cards.
- Commentary.
- Momentum mechanics.
- Clutch moments.
- Celebrations.
- Replay cameras.

### Phase 3 — NBA Hangtime Career

Implement:

- Create-a-player.
- Name and PIN authentication.
- Persistent careers.
- Attribute allocation.
- Experience progression.
- CPU opponent roster.
- Competitive tiers.
- Division champions.
- Career statistics.

### Phase 4 — Virtua Tennis World Tour

Implement:

- Tournament brackets.
- World rankings.
- Training minigames.
- International venues.
- Rivalries.
- Legendary opponents.
- Championship history.
- Unlockable content.

### Phase 5 — Doubles

Implement:

- Doubles gameplay.
- CPU partner intelligence.
- Partner selection.
- Doubles tournaments.
- Separate doubles rankings.

### Phase 6 — Multiplayer Dynasty

Implement:

- Private multiplayer.
- Invitation codes.
- Friend rankings.
- Human doubles partners.
- Private tournaments.
- Seasonal competition.
- Persistent rivalry records.

### Phase 7 — Polish and Expansion

Implement:

- Additional opponents.
- Additional courts.
- Expanded character customization.
- Advanced CPU strategy.
- Improved commentary.
- Secret characters.
- Performance optimization.
- Accessibility.
- Additional training challenges.

## 32. Development Governance

Do not attempt to build the entire game in one implementation pass.

Before writing production code:

1. Review the complete product vision.
2. Evaluate the proposed technology stack.
3. Compare stylized 3D and sprite-based 2.5D rendering approaches.
4. Identify technical risks.
5. Propose the gameplay engine architecture.
6. Design the CPU opponent behavior system.
7. Propose the career progression architecture.
8. Define persistent database schemas.
9. Establish a phased development roadmap.
10. Identify decisions requiring creative director approval.

Wait for approval before implementation.

Maintain the following documentation:

- GAME_DESIGN.md
- ARCHITECTURE.md
- PICKLEBALL_ENGINE.md
- CPU_OPPONENTS.md
- CAREER_MODE.md
- PLAYER_ATTRIBUTES.md
- RANKING_SYSTEM.md
- TRAINING_MINIGAMES.md
- TOURNAMENTS.md
- DATABASE_SCHEMA.md
- MULTIPLAYER.md
- ART_DIRECTION.md
- DEVELOPMENT_ROADMAP.md
- DECISIONS.md
- CHANGELOG.md

Never silently change approved mechanics or introduce major features without approval.

The immediate objective is to create an exceptional arcade pickleball engine and build a compelling competitive career around it.

**Create your player. Beat the competition. Climb the rankings. Become a legend.**

Begin by presenting your technical assessment and proposed Phase 1 architecture. Do not begin coding until I approve the approach.