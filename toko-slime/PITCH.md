# TOKO SLIME: a pitch slice (PROPOSAL, not a version of Toko Drop 2.0)

Live as its own cabinet since 29 Dec 2026, on the owner's word ("put TOKO SLIME live, as new cabinet on Suds jack").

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
3. **The heart** slips away to another corner each time it is hit. Six hits and it goes: the whole body lets go at once, floods the pool and runs down the drain.

Twin sticks and a dash, as in the game. Three hits. Being swallowed is a hit: dash out.

## House rules it keeps
No hitstop or freeze, no glow for its own sake, no dark rim, no confetti, no announcer. A calm floor; one big thing to look at.

## iPad M2 and DualSense
- **Three sizes of the same jelly**, picked by a short test at the start: `fine` (about 108,000 grains in the big one, 8 steps a
  frame), `tablet` (62,000 grains, 5 steps) and `light` (43,000, 5 steps). Dropped side by side, `tablet` falls, squashes and
  rebounds like `fine` (heights within about one cell).
- Only the storeys that hold jelly are worked on, and only the blocks that hold jelly are blurred. At most two pictures wait on
  the graphics chip, so the hands never run ahead of the eyes. The picture's size follows the frame rate. 120 Hz screens draw 60.
- **DualSense**: sticks with a soft start, a light lean toward a heart you nearly point at, R2 (half pull) or cross dashes, Options
  is the menu, the d-pad, cross and circle work it. Rumble for cuts, landings, hearts and hurts, **where the browser offers it**:
  WebKit's bug list still had it missing on iPadOS in early 2025 (bugs 263022, 288839), so nothing depends on it.
- **Not measured on an iPad.** Menu → Speed readout shows frames a second, the size picked and the test's time.

## Menu
Eyes on or off (remembered), sound, rumble, picture (auto, high, light), speed readout, start again.

## Rounds
1. **It works.** The jelly falls, squashes, tears and melts; a gun can saw it at the waist and the top hinges open. Wrong: the death
   was a cauliflower and not a flood, the heart could be drilled in half a second, the floor was grey, small ones shattered.
2. **Goo became a liquid** (pressure from how crowded it is), so the big one floods and drains. The heart slips away when hit. Slime
   stays on the floor in each jelly's colour. The mosaic pool. Physics cut to tablet size. Wrong: at that strength the gun only
   scratched, wounds pressed shut, the light outside was brighter than the jelly.
3. **The gun bites.** Chunks hang by strings, eyes come loose, torn flesh is pale and rough. Calmer refraction, darker hall, tougher
   small ones in groups, a limit on waiting pictures, menu and pad tested.

## What it does not do yet
One room, one weapon, no scoring, English only. WebGPU only. The feel by hand is untested: a bot played it.
