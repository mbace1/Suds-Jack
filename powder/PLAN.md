# Powder: the plan for the complete game

Written 23 December 2026, after reading every version (v1 to v12), every
Powder pull request, the 16 concept plates, and the sibling games that solved
related problems. This file is the design authority for Powder from v13 on.
`VERSIONS.md` stays the record of what shipped.

**Status:** direction set by Mikael, including the four answers of 23 December
recorded in section 9. The details are proposals until they are played.
**Section 0 is the 2.0 direction of 24 and 25 December and wins wherever a later
section disagrees.**

---


## The machines (Mikael, 29 Dec 2026, part of section 0)

> *"The ship should feel like it's snowboarding through deep powder snow, hence the name."*
> *"Design multiple ships with slightly different weight distribution and handling. But all should feel really powerful and nice to take corners in."*

Also asked for the same day: ships and sound past arcade, toward simulation; a cockpit view; lights and shadows a few notches up; gliding across the dunes.

What that is in the canyon now, and the rules it set:

- **Every machine is a board in deep snow first and a rocket second.** It sinks when slow, floats up with speed, goes on its edge to turn, and the turn loads up. Come off the edge and that load lifts it and shoves it out of the corner. This is `lab/feel.js`, measured by `test/feel.mjs`.
- **They differ in where the weight sits.** Board: tail, deepest lean, biggest kick. Runner: nose, quickest in, tightest line. Ray: heavy and even, floats highest, strongest pull.
- **Power is felt low down.** 0 to 100 km/h in about 1.9 s, against 3.6 with the old handling.
- **The ground is long swells, not chop**, so a line of turns has a rhythm.
- **Leave the stick alone and the sand guides you.** Steer and it is yours.
- **The machine shows what the physics is doing.** Blades sit on the contact points, the plank bends over the crest, the wing takes the load.
- **Powder is quiet.** The snow is the loudest thing after the engine, and it stops when you leave the ground. `lab/sound.js`, checked by `test/sound.mjs`; nobody has judged it by ear yet.
- `js/vehicle.js` is shared with the live game and is not changed for this.

### The first stretch (built 29 December, the Board leads)

Mikael: *"Assuming board feels best, continue with next steps."* So `canyon.html` is
now one leg of the endless race instead of five laps (`lab/leg.js`; `&race` keeps the
laps for the sums).

- **You join, you do not line up.** You wait at the hub's mouth and the race comes past.
- **3.2 km to the next hub**, about a minute and a half, noon to dusk.
- **Three wrecks of three ages**: one lying in the way, one the sand has made a ramp of,
  one with only its tail out of a dune. The bank is live sand, not a model.
- **Lose your hull and your sled stays.** You come back as the next number. It is there
  next time, then a ramp, then a dune. Touch it to take back a part it carried.
- **The hub is ridden through.** Three bays: fix the hull, or one of two parts.
- Four parts so far, each with a price: Cold loop, Hot turbine, Wide runners, Groove skates.

**Not there yet:** the five stretches of a leg are the same canyon under five suns.
Night does not kill you yet. Rivals do not leave wrecks.

### iPad on its side, DualSense in the hands (Mikael, 29 December)

*"Aim for ipad and horizontal view with dual sense centric design."* This replaces the
earlier order (thumbs first) for 2.0. Controller first, then thumbs, then keys.

- R2 power and L2 brake by how far they are pulled, cross or R1 boost, left stick lean,
  right stick look, L1 look back, triangle cockpit, options pause (`lab/pad.js`).
- Every menu works from the pad. While it is in use the screen has no buttons on it.
- **An iPad's browser gives a page no rumble and no trigger resistance** (WebKit bugs
  263022 and 288839). So the feel has to be in the picture, the sound and the handling.
  Rumble is wired for browsers that have it. A native app would open both.
- Judge every picture at 1180 x 820 and 1366 x 1024 first. `test/ipad.mjs` rides with a
  stand-in pad; nobody has held a real one yet.

### A canyon that never repeats (item 1, built 29 December)

One long track round the planet, made from the number of the stretch, so it is
always the same track: a wreck has to lie where it fell, and hub 7 is hub 7 for
everybody. A run differs by how far you get and what lies there, not by a new map.

- A stretch is 640 m and a kind of place: hub, The Long Turns, The Stacks, Freighter
  Graveyard, The Slot, The Windbridges, The Old Rings, Cliff Town, The Rollers. A leg
  is a hub and four of them, never the same twice in a leg. `?hub=2` starts further on.
- `lab/canyon.js` holds the shape: a table of knots every 40 m, one smooth curve
  through them, read by the physics and the shaders alike (they agree to 0.1 cm).
  `lab/parts.js` holds what people built, one builder a place.
- The racing line is found, not drawn: the easiest way through whatever was dealt.
  `test/canyon.mjs` checks 60 legs for a clear line, joins and corners.
- Made in the background, two stretches ahead (about 2 s each against 16 s to ride one).
  Every point is lit for the hour a racer gets there, so nothing is lit twice.
- The stone changes too: red sandstone, pale and violet, black glass.
- Still the same everywhere: the hub itself, the depth of the canyon, the weather.

### The visual list (Mikael, 29 December): one at a time

Nine items, in the order they help this game most. Each one ships alone, with a
before and after picture, a Low setting that costs little or nothing, and the checks
passing. The next one starts when Mikael has seen the last. **iPad speed has to be
known before 3**, because everything after it costs frame time.

| order | item | what it means in Powder | done when |
|---|---|---|---|
| 1, built | Procedural generation | The five stretches of a leg stop being the same canyon: width, bends, height, buildings from a seed, a new leg for every hub | No two stretches of a leg match, and the bot finishes 20 seeds |
| 2, built | Volumetric lighting | Sun shafts that really stop at the rock, lamps that glow in the dust. The baked shade already knows where the sun reaches | You can see the shade of an arch hanging in the air |
| 3, built | Global illumination | Red rock warms the sand beside it, the snow lights the underside of the rock and the sled. Baked from the distance field with the sun, one bounce | Shaded rock is coloured by what is next to it |
| 4, built | PBR materials | The sleds have it. Rock, sand and buildings get it: wet and dry rock, ice, glints that move with your eye | Everything on screen answers one light the same way |
| 5, built | High-poly geometry | Broken rock edges, ledges and rubble near the track, more detail close and less far away | A wall holds up from three metres |
| 6, built | Fluid simulation | Powder that swirls: air pushed by the sleds carries the spray, round wrecks and out of corners | The cloud behind a rival curls when you cut through it |
| 7, built | Ray-marched clouds | A weather front over the rim and dust storms down the canyon, lit by the low sun | A storm you see coming and ride into |
| 8, built | Ray-traced water | There is no sea, so: frozen meltwater on the canyon floor, black ice that mirrors the walls and lamps. Rays through the distance field. Fast, with no grip | The gate stands upside down in the ice |
| 9, built | FFT ocean | The same maths on sand: an open powder sea between canyons, long swells moving with the wind | One leg of a run crosses it |

## 0. Powder 2.0

Mikael, 24 and 25 December: *"Let's aim for a 2.0 pitch. Closer to Galactic Racer
Meets Scifi F1 simulator in a physics particle world"*, then *"Webgl"*, then
*"Pitch the 2.0 with cool canyons and much better scifi visuals"*.

**The ground is grains at rest.** What a sled digs up flies as real grains and
lands again. Nothing is created or lost.

**The core loop: the line is fast and it cooks you. The powder is slow and it
cools you.**

| part | rule | in the canyon proof |
|---|---|---|
| The line | Every sled packs the sand across its whole width. Packed sand drags less and grips more | 255 m: fresh 8.02 s, packed once 7.78, packed four times 7.62 |
| The powder | Fresh sand cools the turbine, and it is where you pass | yes |
| The dust | Behind a rival: a tow, and their sand heats your turbine | tow alone 7.82 s |
| The redline | Boost pulls about a third harder past 72% heat, and blows at 100% | yes |
| The sun | Sinks every lap, and the shade is baked from the real shape | five suns, 50 to 12 degrees |

**The world (Mikael, 25 December):** *"It's a planet with a wide track around it's
equator. There are hubs on it. The race has been going on for hundreds of years.
Racers enter and exit at different points or leave a carcass."*

One track, one race, and it never stops. This replaces the earlier proposal of
laps round a hub with a "stay out or go west" choice. What follows from it (my
reading, to be played):

- **One lap is the planet.** Quarter, half and full circle are measured from the
  hub where you joined. A full circle ends where you came in.
- **No grid and no start line.** You leave a hub and merge into a race already at
  full speed. Racers around you joined elsewhere and will leave elsewhere.
- **The sun is why it never stops.** The race lives in the band of evening light
  moving round the planet. Drop out of it and you freeze where you are.
- **Carcasses are the history.** Old ones are buried hulks you ride through, recent
  ones are obstacles and shade. A racer who dies in your run becomes one, and so
  do you.
- **Proposal: the race cut the canyon.** Centuries of sleds wore the line down into
  the rock. So the track is wide: the deep old line in the middle, fast and hot,
  and open powder on the shoulders, slow and cool.
- **Proposal: night blows the track over.** Each morning there is fresh sand on the
  old packed bed, so the racers ahead of you today decide where the line is.

It overrides two older ideas: choosing a latitude (section 3) becomes choosing
where to ride across the wide track, and the "Latitudes" ladder (section 5) needs
another form, such as joining later, closer to dark. A twelve-sled launch from a
grid (sections 5, 6 and 8) becomes the merge out of a hub.

**The full pitch (29 December, all proposals until Mikael agrees):**

- **Your wreck becomes the track.** The centre of the game. You come back as a new
  racer; the lost sled stays where it stopped, and it ages: an obstacle, then a
  ramp of banked sand, then a dune with a fin in it, then a tunnel. This is what
  "the sand is SDF" is for: the wreck and the sand are one field.
- **Three ways to ride:** the old line (fast, hot), the powder shoulders (slow,
  cool, where you pass) and the rim (bridges and ruins, short cuts and falls).
- **Hubs are driven through, with no menus.** Three bays each hold a part and you
  take the one you drive into; a fourth repairs one system; the last turning
  leaves the race and banks the distance.
- **Rivals' lives carry on between runs.** The six plates are the first six. They
  age, retire or become wrecks, and somebody new takes the number.
- **The race has a real clock.** Its place comes from the time of day, 18 minutes a
  lap, so a run starts at whichever of the eight hubs it reaches next. No server.
  The clock only picks the start; after that your own sun runs the leg.
- **The gold number 1** is a plume on the horizon in every run. After a full circle
  you can try to catch it.
- **Later, if the game is good alone:** other players' wrecks, from a small server.
- **Left out:** money, garages, weapons, lap counters, cutscenes.

First build: two hubs about two minutes apart, three wrecks of different ages, and
your own wreck staying.

**The look.** Leaning red and cream strata, white sand, and things people built:
start gate, ribbed tunnel, orbital ring, crashed freighter, dock city, bridge
with a train, towers on the rim, a ringed planet at the end. Early laps are
daylight; the last is lamps, arrows and neon. HDR with bloom, sun shafts and a
light blur at the edges. Section 7's rule on violet stands: it belongs to dusk.

**Renderer: WebGL 2, decided.** No compute shaders. Grains are GPU points moved by
drawing to textures: 16k on Low, 66k on High.

**Where it is:** `canyon.html` is the proof, `sprint.html` the same rules on the
open dunes, `sandlab.html` the sand alone. All live in `lab/` and none is on the
hub. The rock, the buildings, collision and baked shade share one distance field
(`lab/canyon.js`, `lab/parts.js`).

**Not known:** the frame rate on a real phone, and whether the heat gamble is fun.
A 5% line may be too subtle to feel; if it is, raise the drag of fresh sand before
lowering the packed line's, because the sleds are already quick for the bends.

**Order of work now:** (1) phone numbers from the canyon; (2) the visual list above, one
at a time, starting with stretches that differ; (3) the quarter, as v14 in section 8.

---

## 1. The game in one paragraph

You race a rocket sled around a small planet, chasing the setting sun. The goals
are a quarter of the way round, then half way, then the full circle. Ride fast and the sun climbs back up the sky. Ride slowly and it sinks,
the shadows reach across the sand, and the ground behind you freezes. A grid of
sleds races with you. Machines break, lose power and freeze, and new racers join
at the safety hubs, where you repair, fit a part and pick the next route while
the sun keeps moving. The sand is a real surface: every sled cuts it, piles it up
and leaves a line that others can use.

### Mikael's direction (his words in quotes)

| date | direction |
|---|---|
| Jul 2026 | Weighty like Jet Moto, a pack like MotorStorm, Moebius / Otomo hover-racer plates |
| Jul 2026 | "simulator like details, surreal 3d graphics, a bit more of flatlands with canyons" |
| 27 Sep | "Sand is fine, just the feel is comparable to carving in powder" |
| 27 Sep | "high octane racing with miniscule movements at high speed and more snowboarding like at lower speeds. It's a rocket sled after all" |
| 23 Dec | "racing against a setting sun. Sort of roguelike runs. Planet will freeze when the sun catches you, possibly some safety hubs. Dynamic, epic looking, giant scale. F1 of space speeders" |
| 23 Dec | "SDF is a central feature": **the sand is SDF**. World look: **Full HD** |
| 23 Dec | "Ultimate goals are quarter round, half way across the planet, and then full circle around the globe" |

---

## 2. Where Powder stands today

**Strong:** the sled. A real physics body on four sprung pads, a turbine that
spools, a lean that bites, two chassis that behave differently. Touch, pad and
keyboard are all measured. The sleds match the plates.

**Missing for a complete game:**

- **No arc.** One endless run against a 60-second clock, one score, no ending.
- **No reason to come back** beyond that score.
- **Rivals are extras.** Four of them, never met again.
- **The sand is mostly paint.** Grooves are a shading trick; the ground never
  changes shape and nothing you cut affects anyone.
- **The world feels small.** The view ends at 550 m, the props are
  person-sized, and nothing on the horizon gets closer.
- **Sharp ships over a soft, dithered world**, the opposite of Full HD.
- English only, and it needs the network (three.js comes from a CDN).
- **It has never been measured on a real phone.**

---

## 3. The sun is the clock

There is no timer on screen. The sun's height is the timer.

- Your lead over nightfall is a distance. The sun's height is that lead.
- Westward speed above the planet's turning raises the sun. Below it, it sinks.
- **Shade is cold, light is warm.** As the sun drops, shadows stretch and the
  lit line gets narrower. That is the difficulty curve, and it draws itself.
- Shade also cools the turbine, so ducking into it recharges the boost
  (`TGT` already exists). Light is safety, shade is power: a choice every few
  seconds.
- When the sun is gone the **frost front** rolls over you. The sand locks hard,
  grip goes, the hull ices from the tail, and you have about five seconds to
  drive back into light. Fail and your sled becomes a statue on the plain.

### Numbers, taken from the v12 physics

Measured with the game's own rival driver over three minutes per chassis:

| | nose rockets | aft rockets |
|---|---|---|
| average westward pace | 28.5 m/s | 28.3 m/s |
| peak speed | 75.6 m/s | 76.6 m/s |
| hull at the end | destroyed | destroyed |

Peak speed is misleading: the route zigzags, so real progress is under
40% of it. A sun tuned to top speed would be unbeatable. A person will ride
better than this driver, so these are a floor.

| sun height | 14° (today's fixed sun) | 10° | 7° | 5° | 3° | 2° | 1° |
|---|---|---|---|---|---|---|---|
| route ground in shade | 3% | 5% | 9% | 11% | 16% | 21% | 26% |

So shade works late in a run on today's terrain, and needs much bigger
landforms to matter early. Asking "is this point lit?" costs about 9
microseconds on the test machine, cheap enough for a full grid of sleds.

**Starting tuning (to be played, not trusted):**

- Planet radius 6 km for the sun's maths only, so one lap is about 38 km.
- A run starts with the sun at 14°, a lead of about 1.5 km.
- The planet turns under you at 26 m/s in the first leg and 42 m/s in the last.
- Standing still at the start gives you about 56 seconds. A 15-second pit stop
  costs about 4°. A five-second crash costs a little over 1°.
- A full circle takes about 18 minutes. Most early runs should end around the
  quarter, 3 to 5 minutes in.

**Route choice comes from geography.** Near the pole the planet turns slowly:
a gentler sun, rougher ground. Near the equator the sun is fast and so is the
ground, and the best parts are there.

The horizon is *not* drawn with a 6 km curve. That would put it 200 metres
away and make the world tiny. The picture says giant, the maths says beatable.

---

## 4. The sand is the feature

One function answers "how far is this point from the sand?". The physics, the
drawing and the shadows all ask that same function, so they can never disagree.
That has been Powder's best rule since v3 (`height()`); this extends it from a
height to a true distance field.

### What the player sees and uses

1. **Sand banks against things.** Rocks, wrecks and frozen sleds melt into the
   dune rather than poking through it.
2. **Crests curl and dunes have tunnels.** Overhangs, wave lips to ride under,
   hollow dunes to shoot through. A height map cannot do this.
3. **Grooves have real depth**, with berms and their own shadows.
4. **The racing line is made by the race.** A groove is packed sand: faster,
   less drag. Follow the leader's and you gain; to pass you must climb out into
   the deep. This is F1's slipstream, made of sand.
5. **It slides.** Cut a steep face and it avalanches. Do it above a rival.
6. **It freezes.** Behind the frost front the sand stops moving, and every
   groove turns to ice exactly as it was left.

### How it is built

Decision: **the field is the truth, and each part is drawn the cheapest way
that still looks right.** No full-screen ray march.

| zone | how it is drawn |
|---|---|
| Around the sled, about 128 m | Fine mesh pushed into shape by a live sand texture, then a short per-pixel march for grooves, ripples and their shadows |
| Curls, tunnels, banked rocks | Meshes built from the field in a background worker as they stream in |
| Out to about 4 km | Rings of mesh that get coarser with distance (a clipmap) |
| Horizon, 4 km and beyond | Giant landmarks and mountains, one cheap layer |

- **Live sand** is one or two small GPU passes a frame: stamp the sleds in, let
  steep sand slump to its natural angle, scroll with the player. Today's
  `trench.js` already does the stamping and scrolling.
- **Physics never waits for the GPU.** The same stamps also go into a coarse
  grid on the CPU, which the pads read.
- **Renderer:** stay on WebGL2, using only passes every phone can run. Decided on 24 December;
  WebGPU is out.
- **Full HD** replaces the 0.62x world, the dither and the separate ship pass
  with one full-resolution scene. That removes passes. Resolution then adapts
  to hold the frame rate.

### What the other games already paid to learn

| from | rule |
|---|---|
| Hyper Dagger | Keep field drawing inside a bounded shape. Full screen only with measured GPU evidence. Always ship a fallback |
| Toko Drop 2.0 | Real bodies drawn this way need a fitted hull and a safe step size per shape |
| Flowsnow | Cut the groove **behind** the runner, or you always arrive on ground you already stripped. Move sand, never delete it. A landing crater can trigger itself: it logged 2,320 landings for 32 real ones |
| Flowsnow | The chase camera looks where you are going, so your own trench is behind you. **Other sleds'** grooves are the ones you see, which is why point 4 above matters |
| Powder v11 | A groove laid on top of a coarse mesh is invisible. It has to be in the surface |
| Powder v12 | One bad pixel plus bloom whites out a phone. The guard stays, and every new shader is tested for it |
| Snowflow (outside project, MIT) | Same shape as this plan: 870 m of mesh rings plus an 80 m live patch, 3.2 ms a frame. But on a top desktop card, with no phone figures |

**The honest risk:** nobody has shown this at 60 fps on a phone, including us.
Phase 1 exists to find out before anything depends on it.

---

## 5. A run

1. **The grid.** Twelve sleds on the salt, engines spooling, sun low ahead.
   Launch is a skill: catch the turbine at the right moment.
2. **Eight legs to a full circle**, a little over two minutes each. Split times
   at landmarks.
3. **A safety hub** between legs: a huge lit structure you see from kilometres
   out and drive *into*. Repair **or** take one of three parts, then choose one
   of two or three routes. The sun keeps moving the whole time.
4. **The grid changes at every hub.** Racers leave there and fresh ones join, so
   the pack is full again at each start and thins out during the leg.
   **You can leave too:** stop at a hub and your result is banked, or go on and
   risk it.
5. **Three finishes on one lap:** the quarter, the half and the full circle
   (below). The sun's height as you cross each is your score there, from dusk to
   noon.
6. **Close the tab mid-run and it is there tomorrow**, saved at the last hub.

### Quarter, half, full circle

One continuous run, not three modes. Each mark is a real win with its own
ending. You can stop there and keep it, or ride on.

| goal | hubs | distance | riding time | how fast night follows |
|---|---|---|---|---|
| **Quarter round** | 2 | 9 km | about 4 to 5 minutes | 26 to 30 m/s |
| **Half way across** | 4 | 19 km | about 9 minutes | up to 34 m/s |
| **Full circle** | 8 | 38 km | about 18 minutes | up to 42 m/s |

- **Quarter** is the first thing a new player wins, after a handful of tries.
- **Half** needs a sled built with some thought.
- **Full circle** is the ending of the game. It brings you back to the start line
  from the other side, past the salt your own grid launched from.

**The sky shows how far round you are.** The ringed moon hangs above the starting
line and never moves from there, so your own travel moves it across the sky:

| place | the moon |
|---|---|
| Start | straight overhead |
| Quarter | setting on the horizon behind you |
| Half | gone; the far side has its own dark sky |
| Three quarters | rising ahead, beside the sun |
| Full circle | overhead again |

No progress bar is needed, and the moonrise tells you that you are going home.

### Breakdowns

Machines fail, yours and theirs. Failure follows from how a sled is ridden, and
it always warns first. Nothing breaks on a dice roll.

| system | what wears it | first sign | when it fails |
|---|---|---|---|
| Turbine | running hot, long boosts in full sun | orange, coughing flame | power drops to a limp |
| Power cell | boosting on empty, deep cold | lights and panel flicker | no boost, weak pads |
| Pads | hard landings, rocks | one corner sags | the sled pulls to that side |
| Hull | walls, rivals, ice | panels tear off | the machine is dead |

- **One failure is a limp, not an ending.** You can still nurse the sled to the
  next hub, if the sun allows it.
- **A dead machine ends that racer's round, and yours.** So does the freeze.
- Rivals follow the same rules. A sled ahead with a coughing flame can be
  caught, and a dead one is an obstacle on the line everybody was following.
- At a hub you can fix one system fully or take a part. That is the pit stop.

### Parts

Each part bends arithmetic the sled already does and never adds a button.
Every one has a price. First set, about 24 in total:

| part | gives | costs |
|---|---|---|
| Wide runners | rides higher, less drag in deep sand | bites less in a carve |
| Needle nose | more top speed | pushes wide under power |
| Hot turbine | spools almost instantly | heats twice as fast |
| Mirror sail | boost recharges in light | nothing recharges in shade |
| Cold loop | shade cools twice as well | ices sooner |
| Plough | your groove is deeper and lasts | you are slower cutting it |
| Groove skates | much faster in someone else's line | worse on fresh sand |
| Frost blades | full grip on frozen ground | poor on salt |
| Ballast | stays down over crests | slower to turn |
| Bare frame | lighter, quicker everywhere | half a hull |

### What carries over

**New options, never a stronger start.** Every run adds something, even a bad
one. What each reference teaches:

| game | what it does | what Powder takes |
|---|---|---|
| FTL | A fleet chases you across every sector, so you cannot linger. Ships unlock through deeds, and each has other layouts to earn | The sun already is that fleet. Sleds unlock through deeds, and each has a second build |
| Slay the Spire | New cards and characters join the pool; you start no stronger | New parts join the pool after a run, win or lose |
| Hades | Dying moves the story on | Hub crews and rivals remember how your last run ended |
| Spelunky | Shortcuts to later areas | Start from a hub you have reached, but without the parts you would have collected |
| Pacific Drive | Reviewers liked the drives; some found the late upgrades a chore | No currency and no grinding for materials |

It can grow in this order, and each layer works without the next:

1. **Parts and routes** join the pool as you reach new hubs. The quarter, the
   half and the full circle each open a bigger set.
2. **Sleds**, each won by one deed that suits it. Examples: beat the gold needle
   to a hub; cross a leg without boosting; bring a sled home with a dead turbine.
3. **Start hubs**, which also make a short session on a phone possible.
4. **A second build** for each sled: same body, different starting parts.
5. **Your own statue.** The sled you lost stands where it froze. Reach it on a
   later run and you may take back one part.
6. **Latitudes**, the difficulty ladder for people who have finished the full circle. Each
   step nearer the equator adds one rule and keeps those before it.

Records: furthest hub, best sun at the quarter, half and full circle, best split per region, and your
own ghost. Records from a later start hub are kept separately.

---

## 6. The F1 part

- **Twelve sleds on track, drawn from your plates.** The 16 plates hold at least a dozen
  different machines: the delta 5, the tail-fin 7, the gold needle 1, the green
  six-bore 1, the purple roundel, the maroon twin and more. Each becomes a
  rival with a number, a colour and a way of driving. The full cast is larger
  than one grid, because racers come and go at the hubs. You already know them
  before you unlock one.
- Six are playable at 1.0. Each has a different handling idea, not better stats.
- The feel stays v12's: tiny inputs flat out, deep board-like carves when slow.
- **Your place at the hub matters.** The first three in choose from four parts
  instead of three.
- Racecraft: the groove slipstream, the launch, pit timing, clean landings
  paying a kick of speed (from v1), and roofing a rival with an avalanche.
- Distant sleds use a one-piece version, because twelve full ones would cost
  about 107,000 triangles.

---

## 7. Scale and look

- **Three sizes in every frame:** a sled, something 100 times bigger you will
  reach this leg, and something 1,000 times bigger you will not.
- Landmarks are measured in hundreds of metres: a half-buried ring, a
  derrick the size of a city block, a wrecked carrier with a dune grown through
  it, a wave of sand that has been breaking for a century.
- **The sun changes the colour of everything.** Pale gold high up, then orange,
  then violet, then blue ice. One curve driven by its height drives sky, fog,
  sand and shadow together.
- The palette moves toward the plates: cream, ochre, teal and maroon against
  bleached sand. Violet is kept for dusk, so it means something.
- Sand gets the grain sparkle and the low-sun sheen that made *Journey*'s dunes.
- **Five regions, placed by how far round you are:**
  - *Start to quarter:* Salt Pans (fast and flat), then Dune Sea (big rollers and
    tunnels).
  - *Quarter to half:* The Rift (today's canyon, with its breaches and bridges),
    then Boneyard (wrecks and sand banked over ruins).
  - *The far side:* Glass Coast (half-frozen, crevasses, no moon).
  - *The way home:* the first four again, crossed the other way round, lower in
    the light and partly frozen.
- The instrument panel shrinks to speed, turbine and hull. The sun, the frost on
  the canopy and the sound carry the rest.
- **Sound:** the turbine leads, the pack has a voice, music rises as the sun
  falls, and in the frost everything drops out except the ice.

### Old ideas: what comes back and what stays out

| idea | from | verdict |
|---|---|---|
| Deep / packed / crust: leave the fast line to earn boost | v1 | **Back**, as groove, deep sand and shade |
| Jump lips, clean landing pays | v1 | **Back** |
| Rift, breaches, bridges | v3–v4 | **Kept** as one region |
| Blender ships and derrick | v9 | **Kept**; the route for final sleds and landmarks |
| Crevasses, where speed is the only answer | Flowsnow | **In**, on the Glass Coast |
| Gates and a countdown | v1–v12 | **Out**; hubs, landmarks and the sun replace them |
| PS1 / PS2 look | v1–v12 | **Out** by the Full HD decision; kept as a hidden option only if free |
| Formula wings and pods | v11 | **Out**, corrected in v12 |
| Trick names and grabs | Flowsnow | **Out**; this is a race |
| Walkable outposts, story | — | **Not in 1.0** |

---

## 8. The order of work

Two things could sink this game: the sand might not run on your phone, or the
sun might not be fun. Both get tested first, side by side and separately.

| step | what you get | done when |
|---|---|---|
| **v12** | The rocket sleds and phone fixes | Live on the hub |
| **1a. Sand lab** | A test page: one sled, 128 m of real sand with grooves, slumping, a curl and a tunnel, at three quality levels, showing its frame rate | **You open it on your phone.** 60 fps is the goal, 30 the floor at the lowest level. Below that, curls become plain meshes and the short march goes |
| **1b. Sun test** | v12's world with the sun as the clock, shade, frost, and one leg to a hub. Plain visuals | You play five runs and want a sixth. If not, we fix the rule before building on it |
| **v13. The sand** | The field replaces the ground for driving and drawing; Full HD; three.js bundled locally | Handling matches v12's measured numbers on untouched sand; sleds and picture agree on where the ground is |
| **v14. The quarter** | The first real game: two regions, two legs, hubs, routes, breakdowns, ten parts, leaving at a hub, saving, the quarter finish | A bot can reach the quarter, bots with different parts reach it at different rates, and a person wins it within about ten tries |
| **v15. The grid** | Twelve sleds, launch, groove slipstream, racers joining, leaving, breaking down and freezing | Following a groove is measurably faster, and passing is possible |
| **v16. The half** | The Rift and Boneyard, giant landmarks, the sun's colour curve, the moon that marks your progress | The half can be won, and a screenshot of each region is recognisable with the panel hidden |
| **v17. The full circle** | Glass Coast, the way home, the ending, six playable sleds, all 24 parts, sled deeds and second builds, music and sound | A bot can finish the circle, and each sled is picked by somebody for a reason |
| **1.0** | Finnish, English and Japanese; first-minute teaching; offline play; pad menus; a trailer cut from real play | A stranger finishes a leg without being told anything |

**Built, waiting for Mikael's hands (24 December):** 1a is `sandlab.html` with
`lab/`; 1b is the normal game with `?sun=1` (`js/sun.js`). Neither is on the
hub. Starting tuning in 1b differs from section 3 after measuring a clean line
down the rift at 38 to 43 m/s: the sun starts at 10 degrees and night moves at
34 m/s, 2 faster each leg. No frame rate has been measured on a real phone yet.

Every step ships to the hub on its own and is playable. The quarter is
already a whole small game, so each later goal adds to something finished. The
regions, cast and parts can each be cut in half without breaking it. The sand, sun and hubs
cannot, so they come first.

**Checks that stay on throughout:** handling ladder, thumb test, phone layout,
the bad-pixel test, and the same photographs of every version. New ones: the
driving field and the drawn field agree to within 2 cm, sand is neither created
nor lost, and no route puts a hub out of reach. For the canyon: `test/sprint.mjs` and
`test/canyontouch.mjs`.

### Risks

| risk | answer |
|---|---|
| Sand too heavy for phones | Step 1a, three quality levels, meshes as the fallback |
| Phone and desktop sand behave differently | Quality changes only the drawing. Physics is identical everywhere |
| Chasing the sun means always driving into glare | The sun sits off to one side of the route; the glare is already tuned not to cover the sled |
| Breakdowns feel unfair | Every failure has a cause and a visible warning, and one failure still leaves you a way home |
| Falling behind feels hopeless | Shade recharges boost, routes differ in risk, and a good leg visibly lifts the sun |
| Twelve full physics sleds cost too much | Only nearby ones run the full model |
| Scope | One region with all the rules beats five without. Cut content, not rules |

---

## 9. Mikael's answers, 23 December

| question | answer |
|---|---|
| How is the sun the threat? | You chase it west. Speed raises it, slowness sinks it |
| What is a safety hub? | A pit stop, and the sun keeps moving |
| Who else is racing? | "Full grid, but racers can enter and exit at safety spots. Sometimes machines break, loose power, etc, round ends" |
| What are the goals? | "Quarter round, half way across the planet, and then full circle around the globe" |
| What carries over? | "New options, not power. Can be expanded on, look at Roguelike references" |
| What is 2.0? (24 and 25 Dec) | Galactic Racer meets a sci-fi F1 simulator in a physics particle world; WebGL; "cool canyons and much better scifi visuals" |
| What is the race? (25 Dec) | One wide track round the equator with hubs on it, running for hundreds of years. Racers enter and exit at different points "or leave a carcass" |

**How "round ends" was read:** a dead machine is out, and if it is yours the run
is over, but a single fault only slows you down.

### References

- FTL: [ships and layouts](https://ftl.fandom.com/wiki/Ship),
  [the fleet](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/FTL)
- Variety instead of power:
  [design note](https://saschb2b.github.io/game-mechanics/concepts/meta-as-variety-not-power),
  [roguelite progression guide](https://bugnet.io/blog/how-to-design-a-roguelite-meta-progression)
- Hades: [Greg Kasavin on death and story](https://gamedeveloper.com/design/how-supergiant-weaves-narrative-rewards-into-i-hades-i-cycle-of-perpetual-death)
- Pacific Drive: [Goonhammer](https://goonhammer.com/pacific-drive-a-challenging-run-based-ride-through-the-zone-if-you-want-it-to-be),
  [Press Start](https://press-start.com.au/reviews/ps5-reviews/2024/02/21/pacific-drive-review-a-captivating-roadlite/)

Read as search summaries, not in full. The Spelunky row is from general knowledge.

## Items 3 to 9, as built (29 Dec 2026)

All nine are in `canyon.html`. What each one is, and what it costs on Low:

- **3 Bounced light.** Baked with the stretch: probes every 8 to 10 m, one bounce, kept as six directions. A vertex colour and a small floor picture when drawn, so the same on every setting.
- **4 Materials.** One `shine()` for all: roughness and base reflection for varnish, black glass, painted hull, bare metal, windows and packed snow, mirroring the same sky and haze.
- **5 Broken rock.** Finer low down and near, blocks missing from the beds, rubble along both walls. Only seen: the driving field is unchanged, and blocks only ever go back from the track.
- **6 Fluid air.** 128 x 128 cells, a metre each, pressure solved in 10, 14 or 18 turns. It carries the grains and a cloud of fine powder, and goes round pillars and walls.
- **7 Weather.** `clouds.js` paints the sky a strip at a time (192, 320 or 448 across). A storm stands across one stretch of most legs, drawn in its own small pass and only when near. The first leg always has one, in the Freighter Graveyard.
- **8 The Mirror.** A new place. The floor under the water level is ice (`canyon.ice`), nearly no grip, no digging. Rays go through the distance to walls, arches and gates: 22 steps on Mid, 40 on High. Low mirrors sky, lamps and sleds, not rock. The rock in the mirror is a simpler copy of the walls and leaves out the smallest beds.
- **9 The Powder Sea.** A new place. A spectrum of waves summed by an FFT four times a second and blended between, 0.25 ms a frame. It lies in the canyon's own table, so pads and picture read the same numbers.

Both new places are on the second leg (`?hub=2`). Speed on a real iPad has not been measured for any of this.
