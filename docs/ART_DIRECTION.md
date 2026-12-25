# Art Direction

Target: an arcade sports game that could have existed around 1999 to 2001.

## Approved approach (2026-11-27)

- **Match:** stylized low-poly 3D. Big heads, big hands, oversized paddles. Flat or lightly shaded colours. Rendered at a low internal resolution (about 360 lines) and scaled up sharply.
- **Menus, player cards, broadcast graphics:** 2D, bold and loud.
- **Key art:** the 2D pixel-art title screen is used for the title, website and marketing. The match does not try to match it exactly, the way arcade cabinet art differed from the game on screen.
- **Player cards:** portraits rendered from the player's own model.

Palette taken from the key art: sunset purple and magenta, gold, court blue, kitchen purple, grass green.

## Current state (v0.3.0)

- **Venue:** built in code in the key-art palette: sunset sky, floodlit stadium, crowd on three sides, sponsor boards, palms, skyline.
- **Players:** original characters built in code from simple shapes: oversized head and hands, chunky limbs, flat colours, a distinct silhouette and kit per character. This is the exaggerated arcade look the brief asks for, and each character is a small data record, which is the basis for create-a-player.
- **Movement:** generated in code from the engine's state, eased with springs. It replaces hand-made animation clips and can be swapped for clips later.

## Open

Who produces final character models, venues and the announcer voice.
