# Suds Jack — Version Log

<!-- Same rules as VERSIONS.md at the site root, which this follows:
  - Add a new ## vN entry at the top for every commit that touches game files.
  - Stage this file alongside your changes.
  - scripts/versions.mjs reads the top entry to show the version on the arcade.
  game.js has an independent integer ?v= cache token. The log is the public
  release number shown by the arcade.
-->

## v13 — 2026-12-29

**You can feel it**

The hits, landings and pickups you hear are now also felt in a controller (`hub/rumble.js`, shared by the arcade). On by default, one switch beside the sound that every game remembers, or a click on a DualSense touchpad. Keyboard and touch play never buzz. Tested with a simulated pad, not a real one.

## v12 — sharper, faster, and more of it

*"Is it fully running in code and utilizing all the best ways to run fast and with best effects?"* It is all code: no pictures, no sound files. It was not yet the best way, so:

- **It finds its own speed.** The game used to have two settings, full or no glow. Now it watches how smoothly it runs and gives away a little sharpness at a time, in five steps, and takes it back when it can. Only the slowest machines lose the glow (`js/pace.js`).
- **The glow is new** (`js/glow.js`): the picture is shrunk and grown back in one small chain, and joined in a single last step. A whole frame is about 15% cheaper at the same sharpness (measured without a graphics chip). Bright colours stay their own colour instead of washing out to white, and the black is black.
- **The sparks are flown by the graphics chip**: up to 14,000 where there were 1,500, and the processor does no more than before. What you catch now streams into you.
- **A big hit bends the picture**, in a ring from where it was: a dive, a slam, the turn to gold, a hit on you. Off with reduced motion.
- **The grid is worked out once a frame** for each crossing, not once for every end of every line.
- Eleven files of a library left the game, and everything loads at once instead of in a chain.

## v11 — 2026-12-26

**The charge is yours to spend.** It used to go off by itself the next time you landed.

- **Dive with the charge full and everything sharp turns to gold**, and what comes next
  with it. Catch them: each pays more than the last, and one caught in the air keeps you
  up there. Early, there is little on the web; late, you have to live through it first.
- **The hunter**, from wave 3. A red barb that steers for you, along the web and up,
  until it is close. Then it has chosen, and you should be somewhere else. Or dive through it.
- **You can always see yourself.** Sparks and rings go dim round where you are.

## v10 — 2026-12-26

**The jump is the game now, as it is in Bomb Jack.** You could always jump; now
it is where the points are.

- **Hold and it goes high, and floats down.** Let go early and it is a hop. Tap in
  the air and you hang there; press down and you dive, and whatever stands next to
  where you hit goes too. The ring under you shows where you will land, and the
  light round it how much air you have left. Rings give some back.
- **Across.** Where the web is shut, a high jump goes through the middle and lands
  you on what was the ceiling, and the world rolls round to put it under you.
  Three waves in seven are shut now, the first of them wave 2.
- **New phrases**: a long float down a line of rings, one side to the other, straight
  across, hopping from pinwheel to pinwheel, a cloud to pick a way through, and
  traffic in the air. A gold ring caught in the air lifts you to the next.
- **A miss costs half the chain, not all of it**, so the high one is worth going for.
- **Three bands to try**: BLEND (a surf guitar over the machines), ELECTRO (v9's) and
  SURF (the whole band). The button under the sound switch, N, or Y on a pad.
- Doing nothing lasts about half a minute. Jumping well pays ten times what staying
  on the floor does and twice what hammering the button does.

## v9 — 2026-12-25

**The web is alive, and the music is played by you.** Owner: "Suds Jack shouldn't just always have a flat
floor, but rather a varied shape that lives. Look at Tempest for reference. Also look at Rez and Rez Infinite as a
sort of quality goal and competition."

- **The floor is a web that bends, rolls and shuts.** Bowls, pipes, vees, castles, a barrel you ride on top of. You see the
  next shape coming down the road, and it breathes while you are on it.
- **Two waves in seven are closed rings.** No ends: keep going right and you come round from the left.
- **The great wave opens it all out** under your flight, and it has folded into its new shape before you land.
- **A figure at the end of the road, made of 18,000 points of light,** one a wave. It gathers out of the dust, keeps the
  beat, and flies apart past you when you are thrown.
- **New music, and you are in it.** One electronic track with a movement for every wave. Every ring you take is a note, in key and on
  the beat. The chain adds the layers: lose it and the track falls back to its kick drum. The flight is the break, the
  landing is the drop.
- **The light keeps the beat too:** a line runs up the web on every kick, and you gain a hoop for every other step of the chain.

## v8 — 2026-12-25

**Geometry Wars meets Bomb Jack, and nothing in it is a picture of anything.**
The owner on v7: the gameplay is close, the visuals are made up. Then on the
first v8, which still had a little man in a cape: it shouldn't have a character
but should be abstract. The rules are the same rules to the last number.

- **You are a splinter of light held in two arcs.** The arcs are shut on the grid,
  fling open when you glide, turn over in a jump, and fill with gold as the
  charge does. The line behind you keeps the shape of the jump you just made.
- **The grid.** Glowing on black, and everything shakes it: a landing dents it, a
  gold ring throws a wave through it, a full charge rolls one to the horizon.
- **Rings.** Cyan ones pay; exactly one burns gold, and only it builds the chain.
- **What hurts is sharp**: pinwheels to land on, spikes to go round, arrowheads at
  head height. The ring in every colour throws you up to the high ones.
- **Everything bursts** into sparks, hundreds of them, each a line as long as it
  is fast.
- **Seven figures on the horizon**, one a wave, drawn in as the wave begins: a
  prism, a spiral, a lattice, a sun, an arc, a star, an orbit.
- The river's rush is out of the sound. The music and the effects are v7's.

## v7 — 2026-12-23

**The river along the bar.** The Horizon Mesh had good bones and no picture: a
wire grid, a diamond, three dots. It is a place now. Jack, who is mostly foam,
surfs a bar of soap down a river that runs along a giant bar at night, between
bottles and pint glasses the size of towers. Same nine lanes, same controls.

- **One bubble is lit.** Only the lit one builds the chain (it was a timer
  before), and letting it past loses it. So there is always somewhere to be.
- **The river comes in phrases**: a trail, a weave, an arc over a lump of grime,
  a wall with one way through. Half are aimed at the lane you are in. A test
  proves every one of them has a way through.
- **The suds.** Chained bubbles fill the tank; full, your next landing washes
  every bit of grime off the river.
- **The big one.** Every wave ends in a wall of foam across the whole river. It
  throws you over the bar for three seconds, through a trail of bubbles, and you
  land in the next wave. Catch all thirteen for a perfect flight.
- Foam ramps are rare now and always worth it (a fifth of the river used to be
  "peak", so none of it meant anything).
- Bubbles hang in the air, a rubber duck throws you up to them, a jump pressed a
  touch early still counts, a near miss pays, and grime is really stomped now.
- Seven waves with their own colours and names, then round again, faster. It used
  to stop getting harder at wave 7. Music, at last.
- Hits are fair: what hurts is half as long as what you can catch, spikes can be
  jumped at every speed, nothing touches you in the air, and the lit bubble is
  always one you can reach. Playing well now lasts longer than playing badly.
- SPACE! shows under Jack as his first grime arrives, until he has stomped one.
  Space, a tap or A starts the next run; Start pauses on a pad.
- It speaks Finnish and Japanese as well (`js/words.js`): the language chosen on the
  arcade, then the browser's.
- On a touchscreen the boxes are gone: one thumb anywhere, drag to steer, flick up
  or tap to jump. A second finger jumps the moment it lands.
- The score no longer sits under the HUB button. P pauses, M mutes.
- The picture is `js/` in WebGL with its own copy of three.js in `vendor/`; the
  rules are still `game.js`, still run in bare Node, and still draw the old
  lines where there is no WebGL. `DESIGN.md` says how the two meet.

## v6 — 2026-09-24

**Signed, and Toko at the table.** The live Suds Jack was the one cabinet on
the floor with no Toko sticker, so there was nothing to press. It carries the
signature now, and it seats him OVER the run rather than leaving for the
arcade: with a cursor the sticker, on a touchscreen TOKO beside HOME. The run
holds while he is open and resumes where it stopped.

- He opens on this game's own account of the run: wave, score and lives
  mid-run; on the game-over screen where you went down, your best, and the one
  thing that most changes a run here (peaks and boost triangles extend the
  jump — float over what you cannot stomp).
- On a touchscreen the move/JUMP pad spans the bottom edge and the lanes run
  right up to it, so no bottom corner is free: the badge goes to the empty sky
  under BEST. (A first cut raised it with `inset`, which moves it in from BOTH
  edges, and put it on the near lanes beside the player.)
- `window.__tokoTable` is the whole integration: `pause`, `resume` (which
  resets `last`, or the first frame back carries the conversation), `recap`.
- Tokens: `game.js?v=54`, `BUILD v6`, `const VERSION = "v6"` — moved together,
  as the gate asserts.

## v5 — 2026-08-19
**Make the update impossible to miss**
- A bright, persistent `BUILD v5` badge now sits below the HUD on the title,
  during play and on game over. It is HTML rather than a faint canvas footer,
  so the live build number stays readable on mobile and desktop.
- The v4 camera adjustment was too subtle. The central eye now sits at 48% of
  the screen instead of 31%, the playable web is shorter and 23% wider, and a
  stronger depth curve packs the distant rings tightly around the eye.
- Terrain relief is reduced again so the view reads as a flat Tempest web rather
  than a road. Gameplay, timing, collision depth and controls remain unchanged.
- `game.js?v=53` and `style.css?v=1` make both the camera and badge fresh URLs.
  `test/core.mjs`: 26 bare-Node checks retain the gameplay gate and pin the v5
  framing plus visible build marker.

## v4 — 2026-08-19
**The road becomes a Tempest web**
- The vanishing point moves from the top of the screen down into the playfield,
  putting the camera lower behind Jack instead of looking down an uphill road.
- Nonlinear depth now compresses the distant grid into a tight central eye while
  the near rim opens wider across the screen. Incoming objects use the same
  projection, so their approach remains readable and collision timing is unchanged.
- Terrain elevation is visually flatter so the converging lane web owns the
  silhouette. Scoring, hazards, waves, controls and the three-life loop are unchanged.
- `game.js?v=52` makes the new framing a fresh URL. `test/core.mjs`: 23 bare-Node
  checks retain the complete v3 gameplay gate and pin the v4 camera constants.

## v3 — 2026-08-19
**The horizon becomes a game**
- Owner direction: continue the live Horizon Mesh lane-survival game. This is
  work on `sudz/`; the separate Hyper-Dagger-based `sudsjack/` rebuild remains
  set down.
- Incoming objects now travel from the horizon through the collision line.
  The shipped loop never advanced `thing.depth`, so pickups, damage, stomps,
  scoring and game over were all unreachable while objects accumulated at the
  vanishing point.
- The spawn table is ordered correctly and introduces its vocabulary by wave:
  orbs and stompable crawlers first, low-flying darts and boost triangles in
  wave 2, then lane-blocking spikes. The previous first branch swallowed every
  later threshold, so darts, boosts and spikes could never exist.
- Terrain rows now recycle at the far horizon instead of being regenerated past
  the player. Player, pickups and hazards all sample the same interpolated mesh,
  so a visible peak is the peak that launches Jack.
- Seven explicit waves increase travel and spawn pressure. Chains, multiplier,
  three-life damage, game over, best score and restart are all reachable.
- Native gamepad movement/jump now matches the hub's controller claim. The HOME
  shell is restored, the title teaches the real rules, and `game.js?v=51` makes
  the corrected build a new URL.
- `test/core.mjs`: 19 bare-Node checks prove travel, bounded recycling, scoring,
  waves, damage, game over, restart, versioning and the way home.

## v2 — 2026-08-19
**The horizon mesh game reaches `main`, and the way home comes back**
- `game.js` was **rewritten on `gh-pages`** — the horizon vector landscape with
  Bomb Jack controls (437 lines, canvas `#c`). Only `index.html` and
  `style.css` were carried back to `main`, so `main` held the NEW shell over
  the OLD 902-line tube shooter, which looks for `#gameCanvas`. The page threw
  `Cannot read properties of null (reading 'getContext')` on load and the game
  did not run at all. The live site was fine; the source tree was not.
  `game.js` is now brought across, and `index.html`/`style.css` were already
  byte-identical.
- **`gh-pages` is a deploy target, not a workspace.** This is the same lineage
  split `eeri/` has paid for three times, arriving from the other direction:
  not two histories, but one file left behind. Author on `main`.
- The **HOME button** is back: `../hub/shell.js` had been dropped from
  `index.html` in the rewrite, and `test/hub-smoke.cjs` fails on it — *every
  game carries the home button*. It is the only cabinet the arcade could not
  get you out of, and the live copy has never had it.

## v1 — 2026-07-27
**The log starts here**
- The original canvas vector tube shooter, with the mobile touch controls.
- Numbered from 1: there was no prior version number to continue from
