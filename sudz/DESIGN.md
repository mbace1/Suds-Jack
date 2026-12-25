# Suds Jack v8: Geometry Wars meets Bomb Jack

**The owner's two references, and nothing invented on top of them** (v7 was a
river of soap along a bar; the owner: "the gameplay is close but visuals made
up"). From Geometry Wars: black, a glowing grid that everything shakes, shapes
made of lines, a burst of sparks for every event. From Bomb Jack: a jump that
glides, and round things of which exactly one is lit.

**It is ABSTRACT, and there is no character** (owner, 2026-12-25: "Suds jack
shouldn't have a character but should be abstract"). No limbs, no face, no
landmark, no fuse on a bomb. Shapes may do things; they are not things.

It is still the Horizon Mesh: nine lanes, you move left and right and jump,
everything arrives from the horizon, waves, chains, three lives. The rules live
in `game.js` and need no picture (`test/core.mjs` runs them in bare Node). The
picture is `js/`, in WebGL. No WebGL: `game.js` still draws its old lines.

**The colour law.** What you want is ROUND: rings cyan, the lit one gold, the one that
throws you up every colour. What hurts is SHARP: pinwheels magenta, spikes orange, arrowheads green.
You are the only white. These never change; the grid and the figure on the horizon change every wave.

**Only lines.** No textures, no lights, no fills except the near-black inside of a
shape, which is there so the grid does not run through it. A new thing is a list
of `seg()` calls in `neon.js`.

**The grid is the reaction.** `shock(x, z, strength, speed)` sends a ring through
it; `uW` holds the few things that dent it (positive) or lift it (negative). If
something matters, the floor says so.

**One ring is lit.** Taking the lit one raises the chain; the others only pay.
Miss it and the chain is gone. Chained rings fill the charge; full, the next
landing clears the grid. (In the code it is still `suds` and `wash`.)

## Files

| file | is | owns |
|---|---|---|
| `game.js` | the rules, input, HUD, states | everything that can be tested |
| `js/space.js` | (lane, depth, up) to world, and the wave palettes | read it first |
| `js/lines.js` | the glowing line and the dark fill under it | `Lines`, `Fills`, `lineMaterial` |
| `js/places.js` | the seven figures, as strokes | `PLACES` |
| `js/neon.js` | grid, rings, enemies, you, sparks, camera, bloom | `createNeon` |
| `js/sound.js` | music and effects, synthesised | `createSound` |
| `js/view.js` | joins them to the rules, once a frame | |

You are drawn in two layers over everything else (the trail, then the splinter and
its arcs), because lines do not hide one another: a shape only covers what is in a
layer below it. The arcs carry the state: open is a glide, gold is the charge.

## The state every part is handed each frame (never changed by them)

```js
S = {
  mode,                 // 'title' | 'play' | 'over'
  t, dt,                // seconds
  wave,                 // 1..
  speed,                // depth per second, 0.12 .. 0.35
  travel,               // total depth travelled, so sparks can ride with the grid
  rows,                 // [{ depth, heights[9], peak[9] }] far to near, 31 of them, moving at speed
  things,               // [{ id, kind, lane, depth, up, phase, lit }]  alive ones only
                        // up = world units above the grid there: 0 standing on it, 1.5 to 3 for
                        // rings hung in the air over a jump (an arc of them), about 1.3 for a dart
                        // kind: 'orb' | 'boost' | 'crawler' | 'spike' | 'dart'
  player,               // { lane, up, vz, onGround, floating, input (-1..1), invuln, boosting }
                        // up = world units above the grid under you
  mult, chain, suds,    // 1..8, count, 0..1
  events,               // this frame's: [{ type, lane, depth, up, kind, points, big }]
                        // type: 'jump' 'peakjump' 'land' 'collect' 'lit' 'miss' 'boost' 'stomp'
                        //       'hurt' 'over' 'wave' 'wash' 'start' 'near'
  quality,              // 'low' | 'high'
}
```
