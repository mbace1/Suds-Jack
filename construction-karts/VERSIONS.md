# Construction Karts — versions

## v7 — 2027-01-01

**The right box-heads.**

- The riders are Eeri, Ade and the six cardboard robots who hide in Eeri's levels:
  Pip, Sunny, Plum, Puddle, Pea and Oat. Box head, big eyes, a hard hat or a
  bobble on a wire, drawn by the same measures as in Eeri (`js/boxhead.js`).
- Hopper, Bolt, Bucket and the three recoloured Hoppers are gone, from the seats,
  the crowd and the statues. They were robots Eeri's own game had already retired.

## v6 — 2027-01-01

**Machines that hold together, and Ade.**

- **The wheels turn on their axles.** A wheel used to come with a slice of
  mudguard on it and turned about the middle of the two, so at speed it swung
  through the bodywork, and the wheelbarrow went round whole. Every wheel is cut
  out again along its own tyre. `test/models.mjs` measures each one.
- **Clean paint.** The light copies had torn seams and streaks of the wrong
  colour. All twelve are rebuilt as one piece and painted again
  (`tools/build-machines.py`), with more in them: 7 to 10 thousand triangles.
- **Ade drives.** So do the box-heads: Hopper, and Brick, Moss and Denim in red,
  green and blue. Bolt, Hopper and Bucket are the newer, smoother robots from
  Eeri's game, with arms and legs that bend only at the joint. The Foreman, the
  plain yellow one, has gone home.
- Eight riders instead of five draws different rivals, so old ghosts are put away.

## v5 — 2026-12-30

**Slow machines.**

- The automatic picture quality ignored every frame slower than 20 a second, so
  the machines that needed help most never got any. Four slow frames in a row
  now drop it straight to the light picture, and four more make that smaller.
- With no graphics card the game starts light, and the race behind the menu
  redraws every few seconds instead of keeping the buttons waiting. The way
  home answers in a tenth of a second there; it took seven.
- Loading takes a breath between its long steps, so a press is heard.

## v4 — 2026-12-30

**A sharp picture.**

- The title screen films its race with a long lens and a thin slice in focus.
  That focus stayed on when you started your own race, so your kart and the
  others near you were soft. Every version had it; nobody had measured a race
  that came after the title. A race sets its own lens now, and the drive test
  checks it.
- On the SHAREZ disk as well: <https://mbace1.github.io/Sharez/#construction-karts>.

## v3 — 2026-12-30

**Places, not circuits.**

The owner: *"Levels should be closer to Mario kart, not actual Carting."* They
were right: grey tarmac, lane lines, kerbs and a barrier down both sides is a
karting circuit, whatever stands behind it. All four courses are new.

- **Groundworks** spirals down a pit round a digger the size of a house.
  **Pipeworks** is a water slide, a lake and a coil up a water tower. **The
  Grove** climbs round a giant tree and glides off the top. **Night Shift** is
  a road of coloured light over a city of toy blocks.
- **No tarmac anywhere.** Eight kinds of road: dirt, planks, card, steel, water
  slide, turf, toy bricks, light. The Long Haul uses them all.
- **The road can pass over itself**, coil, and curl into a half pipe.
- **New on the road:** conveyors (green with you, red against), weights with
  faces that slam down, drums that throw you, hoops to drive through.
- **Edges.** Barriers are gone. There are banks, rope rails, light tubes, rows
  of blocks, and on the high parts often nothing. The steering help still
  keeps you on.
- Rivals dodge the weights, drift the long bends, and give up on a shortcut
  they have missed (one used to circle for over a minute).
- Ghosts from v2 are not used: these are different courses.

## v2 — 2026-12-30

**Up, over and down.**

The owner asked for height differences and jumps. The old tracks were nearly
flat (Groundworks rose 8 m in a kilometre) and the rules glued a kart to any
smooth hill, however fast it went.

- **Real hills.** Groundworks, Pipeworks and Night Shift climb 33 to 36 m, the
  Grove 42, the Long Haul 46.
- **Jumps across the whole road**, painted orange and white, with bolts hung
  along the flight. Rolling bumps to skip over. Written as `hills` in
  `tracks.js`, one short entry each.
- **Any crest throws you if you are fast enough.** A second, free-falling kart
  is worked out beside yours; when the road drops away faster than it can
  fall, the wheels leave the ground.
- **Tricks off any crest with air under it**, and pressing DRIFT just before a
  lip is now a trick, not a small hop that spoilt the jump.
- **Climbs slow you a little, descents pay it back.**
- The camera tips with the road and the flight. Hard landings show.
- A long glide sinks faster after three seconds; it no longer skips half the
  Grove.
- Shortcuts meet the road at its own height. Some had a step of up to 2 m.
- Ghosts from v1 are not used: these are different tracks.

## v1 — 2026-12-30

**Open the gates.**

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
