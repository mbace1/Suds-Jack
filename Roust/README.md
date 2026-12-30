# Roust: combat lab

Roust is the shipping name of the game that has been testing as SKLTR. This folder is its first
build step: a whole run in three acts, used to answer how deep close combat should go. It is a test build, not the game.

**Fixed in every version:** movement, dash, enemies, pills, guns opening enemies.
**What changes:** only the weapon list (`js/content/versions.js`). Every run is random.

| Version | Close combat |
|---|---|
| Lance | The dash strikes, and finishes opened enemies |
| Blade | Swing chains, a shield that throws attacks back, a late dodge that slows time |
| All | Lance, blade and a plasma gun; each weapon sets its own mix |

## Floors
`js/core/floor.js` grows each floor on a grid, Isaac's way: winding paths with dead ends. Always one
boss, one treasure room, one shop, one hidden room, and a boss at a dead end.
- Gates shut during a fight. The sign over a gate shows what is behind it.
- Rooms give two pills to choose from, health, or ink. Ink buys things in the shop; the price is counted in drops.
- The hidden room is a flickering crack in the wall. Dash at it.
- Bosses get their body, name and four moves from the floor's seed. A finish takes a fifth of their health.
- The map shows rooms you have seen and their neighbours, never the hidden one.

## A run
`js/content/acts.js`: six floors, two per act. After each boss there are two ways on, three if you found the hidden room.
- Every way has its own lands, colour and enemies, one plus and one minus. Look at an exit to read them. Arrows above it mean a slide or a flight.
- Floor 6 ends with EINNOR, Ronnie mirrored: on foot, on a bird, then wearing everything you have grown while the
  world loses its colour. Beat it and the way leads home. The run can go on after that, without an end.
- **Difficulty** is the `GROW` object in `core/sim.js` and nothing else. Enemy health looks huge late on because pills multiply.
- Bosses are hard to stagger while attacking and cannot be opened again at once, so no build can lock them in place.
- The shop has a die that swaps the wares and costs more each time.

## Enemies that use the land
`js/core/foes.js`, one entry per behaviour. Diver: hovers, drops on you, follows a rider into the air. Lobber: shells over
cover at where you are heading. Sniper: one long shot that needs to see you; blocks and hills stop it. Roller: bounces off
walls, can be jumped. `sees()` answers every question about cover.

## Lands and big moments
`js/core/land.js` holds one height function per land: dunes, hills, crater, summit, canyon, terraces, sea,
columns, swell, spires, ribs, flat. Each path names four; room pills can bring any. To add one, add an entry to the END of `LANDS` (the shader knows them by order), to `PLACES`, and to a path.
- **The rules are played flat.** `y` is height above the ground, and shaders lift everything by the land.
  Only sight, unaimed shots, jumps and running speed ask about the slope.
- **The body:** `js/core/morph.js` turns the pills taken into one set of numbers (`sim.morph`) that bend Ronnie's own body. `warp` and
  the shader text `WARP` hold the same few lines: change both. A new growth needs a row in `DO` there. Looks only: the hit size stays.
- **What a body does:** `js/core/body.js`, one line per part, switched on by the numbers in `sim.morph` (`BODY_ACT`).
- **Still water:** `Ink.mirror` draws everyone once more from below at half size, only when sharpness allows; the sky in it is computed (`pond`).
- **Between worlds:** `js/core/climb.js`. A climb is drawn from `PIECES`; to add one, write a function that calls `put` and ends on somewhere to stand.
  `tests/lab.mjs` climbs 24 of them with a bot, so a piece nobody can climb fails there.
- **What stays:** `js/core/keep.js`: light, what it buys (`KEEPS`), depths (`TWISTS`). Saved as `store.home`, read back through `readHome` only.
  Every run is the same three acts with a new seed; `depth` bends the floor's numbers. Paths with `wins` wait until you have won that often.
- **Two looks, one picture:** `first()` in `js/draw/ink.js` decides where the 1.0 look has the ground; `share()` in `js/draw/blend.js` how much per room.
- **Sharpness:** `js/core/pace.js` decides it from frame times (down at once, up only in a quiet moment); `js/speed.js` is the
  speed test in Settings, and its answer becomes the starting point on that device (`store.step`).
- **Moonlight:** `js/core/moon.js`, drawn by `js/draw/moon.js`. `p.glow` runs 0 to 1; at 1 the next dash is made of light.
  What a room holds besides its land (islands, waves, moonbeams) is decided in one place, `furnish` in `js/core/sim.js`.
- **Waves and wakes:** `js/core/tide.js`. A wave is part of `sim.ground`, so nothing else needs to know about it. The same sum is
  in the shaders (`tide()` in `js/draw/pen.js`): change both or neither. `sim.wakes` is the current behind a dash.
- **Abstract looks:** `js/draw/abstract.js` picks curl, line pattern, sky and colour distance per room from its seed. It only
  bends what is drawn, and only past 36 from the middle, so nothing you can touch is ever somewhere else than it looks.
- **Islands and rising water:** `js/core/loft.js`, drawn by `js/draw/loft.js`. `room.isles` are floors only from above and use real
  heights (`y` in the world), unlike blocks. They sink under you, so high ground is never a hiding place. `room.falls` lift you and
  swallow enemy shots. `floorAt` and `solid` are the two questions to ask; `heightAt` knows only blocks.
- **Meadow:** clear a fight unhurt and a seed may be left (the first time, always). Touch it, wake six flowers.
- **Water slide:** `js/core/ride.js`. Always after the first boss, then a bit more than half the time.
- `js/draw/nature.js` has the grass, motes, raymarched forms and slide. Touch devices get fewer blades and motes.
- The two moments bring their own colours and daylight. Everywhere else colour is still earned.

## The bird

An egg waits in the first room. Touch it and Ronnie has a mount (`stepBird` in `core/sim.js`, drawn in `draw/bird.js`):
faster, two extra flaps in the air, and Joust's rule: land on an enemy from above and you win. It takes hits
with you (half damage) until its feathers run out, then bolts, and comes back when the room is clear.

Ronnie and the bird change together. `wild(sim)` runs from 0 to nearly 1 with the number of pills taken and drives
every part of the bird's shape; Ronnie's growths start as buds and swell with each later pill (`swell`). Forms
change the bird's body: beast four legs and horns, bug six legs, angel four wings, ghost none, machine jets.

## Pills stay, gear comes off

- **Pills** are permanent for the run.
- **Gear** (`content/gear.js`) is worn: hat, saddle, claws. Always one plus and one minus, never on the same thing.
  Taking a piece drops the old one at your feet so you can swap back.
- `remod()` works every modifier out from scratch (pills in order, forms, then gear). Never change `sim.m` anywhere
  else, or gear will leave traces when it comes off.
- A round marker is swallowed; square brackets are worn.

## Big moments

Seeds alternate meadow and giant; exits alternate slide and clouds. The row of icons on the title screen starts each
one directly, for testing. The giant is a land like any other with an oval edge (`arena.oval`); its head, legs and tail
are the four-to-six `forms` in `draw/nature.js`. The flight (`core/flight.js`) is the slide with a free height.

## Pills
Treasure rooms, bosses, shops and most fights offer generated pills, each about something different. Look at one to read it,
walk into it to take it.

- **Scopes:** hero, gun, foe, room. Every third offer has one that touches all four. A "deal" gives
  three good effects for 25 health. A mystery pill hides its effects and is always strong.
- **Effects** live in `js/content/effects.js`: one line each. `js/core/pills.js` mixes, names, colours and
  shapes them. Anything marked `bad` is always paid for with a good effect. `LIMITS` keeps endless stacks playable.
- **Colour is the family.** Every pill grows something on Ronnie; three of a family transform the whole figure.
- Room pills also change the skyline, the shape in the sky and the floor pattern.
- **Champions** are tinted enemies with one trait; they drop health.

Variety follows The Binding of Isaac: effects that combine instead of a list of finished items, looks that
stack on the body, sets of three, coloured enemy variants. Unlike it, a pill says what it does up front.

## The look
Clean white line, black solids, glossy floor. One number, `amp` (0 to 1, from pills and the colour
meter), drives everything else: ink colour, glow, floor rings, sky, echoes, dash width. At 0 the room is
still and white. Add new effects by multiplying by `amp`, never as an always-on layer.

## Rules that hold
- `js/core/sim.js` owns every rule and knows nothing about drawing. Content is data in `js/content/`.
- Real height everywhere: muzzle, bullets and bodies. A low ring can be jumped.
- Patterns are fired whole. Never delete bullets afterwards to control pressure; change the pattern.
- Every kill goes through `kill()`, so a dash kill counts like any other.
- Pink is danger and nothing else, and danger is never echoed or covered by floor paint.
- The hero is Ronnie: block body, square ears, x x eyes. Colour is earned, never ambient.
- On screen: no labels while playing, one word at most when something is new, icons for touch.
- One `?v=` token per module; bump it everywhere that module is imported when its bytes change.

## Settings
Look speed, sound, flip look, less motion, softer hits (about half damage). Kept on the device. A controller works in
every menu; arrow keys do too. Slow devices lose resolution first, then the horizon shapes, then grass.

## Music
`js/core/score.js` decides the notes, `js/music.js` plays them. No files and no library.
- A run starts as one thin line. Every pill colour is an instrument: orange bass, yellow bells, green mallets, blue chords,
  purple lead. More pills of a colour make it louder, forms detune it. Drums follow the number of enemies.
- Each path has its own key and scale. Meadow and slide have theirs too.
- EINNOR plays Ronnie's tune (`THEME`) backwards, and in its last shape takes the band away.
- Big hits push the music down for a moment (`DUCK` in `main.js`).

## Meadow trial
`meadow.html` with `js/trial/meadow.js`: one scene on three.js 0.188 and WebGPU, apart from the game, to decide whether
the renderer is worth changing. Rules, controls and figures are the game's own. The grass and petals are simulated on the graphics
card and remember being stepped on. The buttons set the amount, switch engine, and time it.

## How it looks
- `js/draw/ink.js` draws everything as black shapes with running lines; a thicker line means more light. `INK` in `pen.js` is the line itself, shared by every shader.
- `js/draw/blend.js` holds the styles as three weights: lines, grass, glow. `MIX` gives each land its own; `Blend.tick` moves them (grass takes over a room once it is won, room pills add glow); a change always travels as a wave.
- `js/draw/fluid.js` is the flow. Call `stir` or `ring` to push the ground; lines and grass read it.
- Danger is pink and nothing else is. Grass is short in a fight and lies flat under a danger mark.
- Open choices are numbers in `CHOICE` and can be switched in Settings while playing.
- `?look=1` starts with the older look, `?look=2` with this one.
- Vibration is a bonus: iPad Safari may not offer it, so nothing is told by vibration alone.

## 2.0 look (a pitch, not the game)
`pitch/index.html` with `pitch/look.js`: a live target for the next look, and the plan. Nothing in the game imports it.
One rule draws everything: a surface carries running lines, their thickness is the light, and they split as you come closer
(`eng` in `look.js`). `F` says which way the lines run on each land, `H` its height; a change of land spreads from Ronnie as a wave.
WebGL, the game's own three.js version. Pictures in `pitch/img` are frames from it, apart from `old-*`, which are the game.

## Run and check
No build step. Serve the folder and open `index.html`.

    node Roust/tests/lab.mjs            # the rules, and a bot through every version
    node Roust/tests/pace.mjs [version] [skills] [runs] [seconds] # bots of several skills play whole runs
    node Roust/tests/lab-browser.cjs    # real keys, mouse and touch (needs Playwright); run its three parts one or two at a time

GitHub runs the first and the last on every push (`.github/workflows/roust.yml`), plus 16 bot runs for each version and
skill; every night, once the file is on the default branch, 96. The table is on the run's summary page.

    node Roust/tests/balance.mjs run <version> <skill> <runs> <out.json>   # the same on this machine

Results stay on the tester's device. "Copy" under Results puts them on the clipboard.
The bot numbers show that the versions are fair to each other, not that they are fun.
