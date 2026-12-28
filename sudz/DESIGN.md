# Suds Jack v9: Geometry Wars meets Bomb Jack, on Tempest's web, with Rez as the bar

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

**THE WEB IS NEVER JUST FLAT** (owner, 2026-12-25: "a varied shape that lives. Look at tempest").
`js/space.js` keeps a cross-section as a list of ANGLES, one per quarter lane. Walk along
them and you have the shape; mix two shapes by mixing their angles, so a floor rolls up into
a pipe, a pipe shuts into a ring, and a lane is always a lane wide. Shapes lie along the road
(`ROADS`, one list a wave), so you see the next one coming. The rules know nothing about any
of it except one thing: some waves are SHUT (`SHUT` in `game.js`), and on those lane 8 has
lane 0 beside it. A new shape is one line in `SHAPE`; the test holds its lanes to their width
and a shut one to being shut. `place()` answers with the way the web faces there too (`turn`),
and everything that stands on it is drawn turned by that. High things go up rather than
straight off the wall, or everybody in a pipe would meet in the middle.

**REZ IS THE BAR** (owner, same day), and what was taken from it is how, not what:
nothing you do makes a sound effect, it plays a NOTE, in key, on the next sixteenth
(`onBeat` in `js/sound.js`), and the track is built in layers that your chain adds and a miss
takes away. The great wave is the break, the landing the drop. The picture reads the same beat
(`S.beat`). With the sound off it keeps the time it would have had.

**The colour law.** What you want is ROUND: rings cyan, the lit one gold, the one that
throws you up every colour. What hurts is SHARP: pinwheels magenta, spikes orange, arrowheads green, hunters red.
You are the only white. These never change; the grid and the figure on the horizon change every wave.

**Lines, and points for what is far away.** No textures, no lights, no fills except the
near-black inside of a shape, which is there so the web does not run through it. A new thing is a list
of `seg()` calls in `neon.js`.

**The grid is the reaction.** `shock(lane, z, strength, speed)` sends a ring through
it; `uW` holds the few things that dent it (positive) or lift it (negative). If
something matters, the floor says so.

**One ring is lit.** Taking the lit one raises the chain; the others only pay.
Miss it and half the chain is gone. Chained rings fill the charge (`suds` in the code).

**The turn (v11, Bomb Jack's power ball).** Charged, a DIVE turns everything sharp to gold,
and the next two phrases with it (`turn()`, event `wash`). The player picks the moment: the
more turned at once, the more each is worth. What has turned stays turned until it has gone
by, so nothing goes sharp in your hands, and it drifts to your lane. Bots that spend at once
and bots that wait for five score the same (177k a minute); hammering the button cannot use
it at all (60k).

**The hunter** steers for your lane and height until `HUNT_DEPTH`, then it is locked: be
somewhere else, or dive through it.

**You are never lost in the sparks**: `clear()` in `neon.js` dims them round you.

## Files

| file | is | owns |
|---|---|---|
| `game.js` | the rules, input, HUD, states | everything that can be tested |
| `js/space.js` | the shapes, the road, (lane, depth, up) to world, the palettes | read it first |
| `js/lines.js` | the glowing line and the dark fill under it | `Lines`, `Fills`, `lineMaterial` |
| `js/forms.js` | the seven figures and the dust, as points | `FORMS`, `createForms` |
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
                        // kind: 'orb' | 'boost' | 'crawler' | 'spike' | 'dart' | 'hunter'; gold: turned; set: a hunter that has chosen
  player,               // { lane, up, vz, onGround, floating, input (-1..1), invuln, boosting }
                        // up = world units above the grid under you
  mult, chain, suds,    // 1..8, count, 0..1
  events,               // this frame's: [{ type, lane, depth, up, kind, points, big }]
                        // type: 'jump' 'peakjump' 'land' 'collect' 'lit' 'miss' 'boost' 'stomp'
                        //       'hurt' 'over' 'wave' 'wash' 'gold' 'haul' 'lock' 'start' 'near'
  shut, flight,         // the web is a ring just now; 1..0 through a great wave's flight
  beat,                 // { kick 0..1, since } from the music; view.js puts it in
  quality,              // 'low' | 'high'
}
```

## The jump (v10)

Bomb Jack's, and it is where the points are. `game.js` keeps all of it.

| you do | it does |
|---|---|
| hold | goes high (4.8, or 3 world units) and then floats down at 3 a second, while there is `air` |
| let go early | a hop, half a second |
| tap in the air | hangs: a small lift, costs `HANG_COST` of your air |
| down | dives; spinners beside the landing go with it |
| go past the middle of a shut web | you are over the opposite lane, coming down, once a jump |

Landing, bouncing off a spinner and a gold ring caught in the air give air back.
Phrases are laid out in seconds, not depth, so they fit the jump at every speed.
Things in the air have to be avoided too, or hammering the button would be the best
way to play. Three bots measured it (points a minute): floor 14k, hammering 69k,
going for the gold 114k; doing nothing is over in 28 seconds.

## How it runs fast (v12)

- The rules and the drawing lists take about half a millisecond a frame. The cost is in the
  picture, so that is where the care goes: `glow.js` (few passes, no depth, one last step) and
  `pace.js` (sharpness follows the machine; the page's size never changes).
- `bake` in `neon.js`: each crossing of the grid is worked out once a frame into a table of
  37 by 80, and lines look themselves up. Change `GRID` and both ways change with it.
- `Sparks` in `lines.js`: written once at birth, flown by the shader. Never move one from here.
- Tried and cut: an afterglow (copies of the web hid the way through) and the smaller float
  format (slower here, and nobody could measure it on a real chip). Looked at and not used:
  pmndrs/postprocessing whole (330 KB for one filter), three.quarks, WebGPU (25 draw calls do
  not need it).
- `node sudz/test/pace.mjs` plays slow machines to it.
