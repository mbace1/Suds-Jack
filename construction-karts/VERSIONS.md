# Construction Karts — versions

## v1 — 2026-12-30 — open the gates

The first one you can play.

- **Four tracks and one long road.** Groundworks, Pipeworks, the Grove, Night
  Shift, and the 4 km Long Haul from morning to night. Each gets something
  built on it during the race: a bridge, a pipe, a rope bridge, a ramp over the
  containers.
- **Twelve machines, five drivers, ten colours.** 24 on the road.
- **Drift, charge jump, rails, arrow walls, tricks, gliding, water, wakes, and
  a rewind** when you race alone. Sixteen items, two slots.
- **The Cup** (four races and a podium), **Clock Out** (the last four go home
  at each gate), **Time Trial** with your ghost, **Single Race**, and **two
  players** on one screen. Four classes, the last one mirrored.
- **DualSense first**, then thumbs (upright or sideways), then keys. Assists:
  a hand on the wheel, gas by itself, a calm camera.
- Replays of any race, filmed from the roadside.
- Finnish, English, Japanese.

Traps already paid for:

- A kart's model has to be flattened *before* it moves to its holder, or every
  machine comes out white.
- `Material.map` shaders that share a name for a local (`d`) with the paper
  shader need their own braces.
- The wet road reads the picture from the frame before, whose alpha is
  distance. In split screen that is two pictures, so reflections are off there.
- The start: holding gas through the whole countdown stalls you. With gas by
  itself, the game waits until two seconds before the flag.
- A pad that is still holding gas on the results screen has not pressed it.
