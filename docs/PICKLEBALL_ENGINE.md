# Pickleball Engine

What the engine in `src/engine` implements as of v0.1.0.

## Court

20 by 44 feet. Kitchen (non-volley zone) 7 feet each side of the net. Net 34 inches at the centre, 36 at the posts, posts 1 foot outside the sidelines. Lines are in, except that a serve landing on the kitchen line is short.

## Ball

- Gravity, air drag and a spin force. Topspin dips and kicks forward; slice floats and stays low.
- Bounce keeps 64% of vertical speed. A 78-inch drop rebounds about 31 inches, inside the 30 to 34 inch range of a real ball (covered by a test).
- The net is a finite barrier. A ball that passes outside a post is legal, so around-the-post shots can happen.

## Controls and shots

| Input | Shot |
| --- | --- |
| Drive | Hard, flat. Becomes a smash on a ball above 5.5 feet. A drive struck before the bounce is a volley |
| Soft | Dink when within 11 feet of the net, drop from deeper. A drop on the third shot is named a third-shot drop |
| Lob | High and deep |
| Modifier | Topspin on drives and lobs, slice on soft shots |
| Direction at contact | Aim left or right; forward aims deeper, back aims shorter |
| Hold the button | Charges power (up to +15%) and slows movement |

A swing is armed by pressing a button and connects when the ball comes within reach. Shot quality (0 to 1) falls with stretching for the ball, moving at contact and swinging late. Low quality widens the landing error and adds height error, which is what produces balls into the net and out.

Attributes run 0 to 10. Five is baseline and each point shifts its margin by 5%, so the range is 25% either side.

## Rules

- Underhand serve from behind the baseline: right side on an even score, left on odd, into the diagonal service court.
- Double-bounce rule: the return and the third shot must be played after a bounce.
- Kitchen: a volley is a fault if the player is in the kitchen, or enters it within half a second after the volley.
- Faults: out, into the net, serve fault, kitchen, two-bounce rule.
- Side-out scoring, win by two. Target score 7, 11 or 15.

## Assist (for review)

By default the engine will not swing at a ball that the double-bounce rule says must bounce first; it waits for the bounce. This prevents accidental faults on the return. It can be turned off per match (`assistTwoBounce`).

## Not yet implemented

Doubles and doubles serving rotation, a serve timing meter, net-cord rollovers, Erne detection and naming, fatigue beyond a simple stamina value, replay files, rally-scoring variant.

Rules and dimensions are from general knowledge of the sport and still need checking against the current official rulebook.
