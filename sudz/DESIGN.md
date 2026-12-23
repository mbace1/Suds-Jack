# Suds Jack v7: the river along the bar

**One picture.** A giant bar at night. A river of soapy water runs down the
counter between bottles, pint glasses and beer taps the size of towers. Jack, a
little guy who is mostly foam, surfs it on a bar of soap. Huge shining bubbles
come down the river; so does the grime.

It is still the owner's Horizon Mesh: nine lanes, you move left and right and
jump, everything arrives from the horizon, waves, chains, three lives. The rules
live in `game.js` and need no picture (`test/core.mjs` runs them in bare Node).
The picture is `js/`, in WebGL. No WebGL: `game.js` still draws its old lines.

**The colour law** (from the earlier build, and it holds): what you want is
cold, round and glows. What hurts is warm, angular or drippy, and never glows.

**One bubble is lit.** Taking the lit one raises the chain; the others only pay.
Miss it and the chain is gone.

**The suds.** Chained bubbles fill the SUDS meter. Full: the next landing is a
WASH, a ring of foam that cleans every bit of grime off the river.

## Files

| file | is | owns |
|---|---|---|
| `game.js` | the rules, input, HUD, states | everything that can be tested |
| `js/space.js` | (lane, depth, up) to world, and the wave palettes | read it first |
| `js/world.js` | river, banks, sky, camera, bloom | `createWorld` |
| `js/cast.js` | Jack, bubbles, grime, what flies when they burst | `createCast` |
| `js/sound.js` | music and effects, synthesised | `createSound` |
| `js/view.js` | joins them to the rules, once a frame | |

## The state every part is handed each frame (never changed by them)

```js
S = {
  mode,                 // 'title' | 'play' | 'over'
  t, dt,                // seconds
  wave,                 // 1..
  speed,                // depth per second, 0.12 .. 0.35
  travel,               // total depth travelled, so a texture can scroll with the water
  rows,                 // [{ depth, heights[9], peak[9] }] far to near, 31 of them, moving at speed
  things,               // [{ id, kind, lane, depth, up, phase, lit }]  alive ones only
                        // up = world units above the water there: 0 riding on it, 1.5 to 3 for
                        // bubbles hung in the air over a jump (an arc of them), about 1.3 for a dart
                        // kind: 'orb' | 'boost' | 'crawler' | 'spike' | 'dart'
  player,               // { lane, up, vz, onGround, floating, input (-1..1), invuln, boosting }
                        // up = world units above the water under Jack
  mult, chain, suds,    // 1..8, count, 0..1
  events,               // this frame's: [{ type, lane, depth, up, kind, points, big }]
                        // type: 'jump' 'peakjump' 'land' 'collect' 'lit' 'miss' 'boost' 'stomp'
                        //       'hurt' 'over' 'wave' 'wash' 'start' 'near'
  quality,              // 'low' | 'high'
}
```
