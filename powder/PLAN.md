# Powder: the plan for the complete game

Written 23 December 2026, after reading every version (v1 to v12), every
Powder pull request, the 16 concept plates, and the sibling games that solved
related problems. This file is the design authority for Powder from v13 on.
`VERSIONS.md` stays the record of what shipped.

**Status:** direction set by Mikael; details below are proposals until he
answers the four questions in section 9. Defaults are marked **(default)**.

---

## 1. The game in one paragraph

You race a rocket sled one full lap around a small planet, chasing the setting
sun. Ride fast and the sun climbs back up the sky. Ride slowly and it sinks,
the shadows reach across the sand, and the ground behind you freezes. A grid of
sleds starts with you and the cold takes them one at a time. Between legs you
stop at a safety hub to repair, fit a part and pick the next route, while the
sun keeps moving. The sand is a real surface: every sled cuts it, piles it up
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
- A full lap takes about 18 minutes. Most early runs should end in 4 to 8.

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
- **Renderer:** stay on WebGL2, using only passes every phone can run. Move to
  WebGPU only if the phone test says we must.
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
2. **Six to eight legs**, about two minutes each. Split times at landmarks.
3. **A safety hub** between legs: a huge lit structure you see from kilometres
   out and drive *into*. Repair **or** take one of three parts, then choose one
   of two or three routes. The sun keeps moving **(default)**.
4. **The cold cuts the field.** Rivals who fall behind freeze, and you pass
   their statues on a later leg.
5. **The finish** is the place you started, reached from the other side. The
   sun's height as you cross the line is your score, from dusk to noon.
6. **Close the tab mid-run and it is there tomorrow**, saved at the last hub.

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

### What carries over **(default)**

New sleds, parts and routes join the pool for later runs. Your sled never
starts stronger. Records: furthest leg, best sun at the finish, best split per
region, and your own ghost.

---

## 6. The F1 part

- **Twelve sleds, drawn from your plates.** The 16 plates hold at least a dozen
  different machines: the delta 5, the tail-fin 7, the gold needle 1, the green
  six-bore 1, the purple roundel, the maroon twin and more. Each becomes a
  rival with a number, a colour and a way of driving. You already know them
  before you unlock one.
- Six are playable at 1.0. Each has a different handling idea, not better stats.
- The feel stays v12's: tiny inputs flat out, deep board-like carves when slow.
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
- **Five regions:** Salt Pans (fast and flat), Dune Sea (big rollers and
  tunnels), The Rift (today's canyon, with its breaches and bridges), Boneyard
  (wrecks and sand banked over ruins), Glass Coast (half-frozen, near the end).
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
| **v14. The run** | Legs, hubs, routes, ten parts, saving, the finish | A bot can finish a lap, and bots with different parts finish at different rates |
| **v15. The grid** | Twelve sleds, launch, groove slipstream, freezing rivals | Following a groove is measurably faster, and passing is possible |
| **v16. The planet** | Five regions, giant landmarks, the sun's colour curve | A screenshot of each region is recognisable with the panel hidden |
| **v17. The cast** | Rivals and six playable sleds from the plates, all 24 parts, music and sound | Each sled is picked by somebody for a reason |
| **1.0** | Finnish, English and Japanese; first-minute teaching; offline play; pad menus; a trailer cut from real play | A stranger finishes a leg without being told anything |

Every step ships to the hub on its own and is playable. The regions, cast and
parts can each be cut in half without breaking the game. The sand, sun and hubs
cannot, so they come first.

**Checks that stay on throughout:** handling ladder, thumb test, phone layout,
the bad-pixel test, and the same photographs of every version. New ones: the
driving field and the drawn field agree to within 2 cm, sand is neither created
nor lost, and no route puts a hub out of reach.

### Risks

| risk | answer |
|---|---|
| Sand too heavy for phones | Step 1a, three quality levels, meshes as the fallback |
| Phone and desktop sand behave differently | Quality changes only the drawing. Physics is identical everywhere |
| Chasing the sun means always driving into glare | The sun sits off to one side of the route; the glare is already tuned not to cover the sled |
| Falling behind feels hopeless | Shade recharges boost, routes differ in risk, and a good leg visibly lifts the sun |
| Twelve full physics sleds cost too much | Only nearby ones run the full model |
| Scope | One region with all the rules beats five without. Cut content, not rules |

---

## 9. Four questions for Mikael

1. **The sun.** You chase it west and speed raises it **(default)**; or it sets
   on a fixed clock; or it is the danger and rises behind you?
2. **Hubs.** An F1 pit stop while the sun keeps moving **(default)**; or a calm
   break where it waits?
3. **Rivals.** A full grid that the cold thins out **(default)**; a few named
   drivers; or only you and the sun?
4. **After you freeze.** New sleds, parts and routes unlock **(default)**;
   permanent upgrades; or nothing but the record?
