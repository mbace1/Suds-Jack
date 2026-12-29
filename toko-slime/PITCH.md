# TOKO SLIME: a pitch slice (PROPOSAL, not a version of Toko Drop 2.0)

Asked for 29 Dec 2026: "a huge leap into AAA graphical look and slimy physics presentation and gameplay
implementation. Make a separate pitch vertical slice. Plan well and then test, improve again twice and then present."

It stands alone in this folder. It shares no code with `toko-drop-2/` and changes nothing there.

## The leap, in one line
**The jelly stops being a model that reacts, and becomes a material that is simulated.** Its body is its health bar.

## Three ideas
1. **The body is the health.** No hit points. A shot takes out the jelly it touches. What you cut off is off.
2. **It wants to be whole.** Pieces and goo creep back to the heart and set again. So: cut, keep it apart, get to the heart.
3. **Light goes through it.** You see the heart, the eyes and the floor through the body, bent and tinted, and the jelly
   throws its own coloured light on the tiles.

## How (all code, no art files)
| | Toko Drop 2.0 | The slice |
|---|---|---|
| Body | a mesh with holes cut in it | ~100,000 particles of jelly (MLS-MPM: elastic, tears, melts, sticks, sets) |
| Cut, squash, splat, merge | separate effects | one simulation; nothing is animated by hand |
| Look | lit surface | every pixel a traced ray: bends in, is tinted by the thickness, bends out, sees what is behind |
| Light on the floor | a shadow | traced sunlight through the jelly: coloured shadows and caustics |
| Runs on | WebGL 2 or WebGPU | WebGPU only |

## The slice (about 90 s, one room: THE BATHHOUSE)
1. **Little ones** hop in over the rim: four shapes. Learn that shots tear.
2. **BIG LIME** drops in: 2.4 m, a heart inside. Saw it, watch it crawl back together, dash through it.
3. **The heart** goes: the whole body lets go at once, floods the pool and runs down the drain.

Twin sticks and a dash, as in the game. Three hits. Being swallowed is a hit: dash out.

## House rules it keeps
No hitstop or freeze, no glow for its own sake, no dark rim, no confetti, no announcer. A calm floor; one big thing to look at.

## Rounds
Each round is filmed, looked at against this page, and the worst things fixed. See the log at the end.
