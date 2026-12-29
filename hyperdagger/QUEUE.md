# Hyper Daggers queue

The plan queue for Hyper Daggers only. The root `QUEUE.md` is the Toko Drop queue. Do not add Hyper Daggers items there, and do not add Toko items here.

`VERSIONS.md` stays the in-game version narrative. `versioncontrol.md` is the coordination log of what already landed. This file is what is planned, before the code starts.

## How this file works

Stable IDs, allocated high-water-mark. Every item is `HD-NNN`, from HD-001 upward. An ID is assigned once, when its block is written in this file, and is never reused, renumbered, or recycled, including after Dropped. These are not `Q-NNN`, so they cannot collide with the Toko queue.

One item per block, and blocks are append-mostly. Adding work appends a block. Do not reflow or re-sort a section to make it look tidy.

Status changes move exactly one line: the status line inside the block, and the block moves under the matching heading. Do not rewrite the body while changing status. If the plan changed, that is a separate edit.

Landing is recorded, not implied. When an item lands, its status line gains the commit SHA, and the pull request number if there was one.

The next plan is written here before the code starts, by whoever is building it (D-sign or Grok Build). Middler does not pick up Hyper Daggers features. Do not deploy or merge from this file. Mikael approves merges.

### Item template

```
### HD-000 — one-line title

- status: Queued
- size: S | M | L
- blocked-by: —
- design: the doc this follows, if there is one

Two or three sentences of what and why.
```

Statuses: Queued, In progress, Landed (with the SHA), Blocked, or Dropped. A dropped item stays in place. It is not deleted.

## Queued

### HD-004 — Daily seeded runs and remote leaderboard for all modes

- status: Landed (script ready)
- size: M
- blocked-by: —
- design: existing daily board skeleton in main.js

Script accepts season. Game sends season. Endpoint empty until deployed. Top-10 display ready.

### HD-005 — Feature completeness pass on current seasons

- status: Landed (partial): seasons 1–2 pinned on PURE and HYPER, pad and touch (#604), and the daily best filed under the mode played (#605), via #619, a7b38706; Season 3 truck/cargo/gaze pins are still open
- size: L
- blocked-by: HD-002
- design: SEASONS.md, VERSIONS.md v54

Verify Season 1 rubble/rockfall, Season 2 jumpable waves/tide/drain, and Season 3 truck/cargo/gaze all feed the pure timer correctly on PURE and HYPER. Confirm mobile and gamepad paths. Update VERSIONS.md and hub note.


### HD-016 — The convoy crashes on its own

- status: Queued
- size: M
- blocked-by: HD-017 step 1 (the seeded convoy), HD-018
- design: Mikael, 17 Oct 2026 — yes to the convoy crashing on its own, Clustertruck's comedy at the cost of fairness
- gate: after HD-014 lands (both rewrite `convoy.js`); plan before code; separate PR; Mikael's yes to merge

From the 17 Oct comparison with Clustertruck. Today's trucks are polite drivers: FOLLOW never lets one drive through the truck ahead. So the only chaos is a jackknife the player causes with missiles, plus the scripted pile-up at 180 s. Clustertruck's trucks crash on their own, and the disaster is the joy.

Plan sketch:
- A crash is the existing fold (crawl, trailer swung across the lane, load spilled), so there is no new wreck state. It has two causes:
  - A REAR-END: now and then one truck ignores FOLLOW for a few seconds and closes on the truck ahead. On contact both jolt and the rear one folds.
  - A BLOWOUT: a truck at speed folds in the middle of a lane change.
- A one-second tell comes first: hazard lights blink and the truck wobbles. Surprise is the comedy. The tell keeps a fall the player's misread rather than a coin flip.
- It can happen to the truck you stand on. A crawling wreck is still floor (the pile-up proves it). The danger is being left behind while the convoy drives off, so the move is to jump ship.
- Rate: none in the first wave (learn the platforms), then roughly one every 20–30 s, and more after the finale. The rate is data on the season, measured with `hd-loop`, not set by eye.
- The way forward always holds: a crash never leaves the road ahead empty, because laying works off the frontmost truck within reach.
- Every roll comes from the run's own stream, so a daily run crashes the same way for everyone.
- Settled 18 Oct: the player does not shoot trucks or save crates, and the load is not the score (HD-018). A crash costs nothing directly. The danger is being left behind on a wreck.

### HD-017 — Hand-built roads on some days

- status: Queued
- size: L
- blocked-by: —
- design: Mikael, 17 Oct 2026 — yes to some days using a hand-built road, for mastery and speedruns; 18 Oct — just one road for now; HD-004 (daily runs)
- gate: plan before code; step 1 is its own small PR; Mikael's yes to merge each step

Clustertruck's mastery comes from authored levels with lines you can learn. Season 3's road is generated. And, found while planning this item, it is not seeded either. `convoy.js` draws every gap, lane, deck height, speed and brake from `Math.random`. So a DAILY run shares the enemy schedule but every player gets a different road, and HD-004's promise that everyone faces the same seed does not hold for season 3.

Plan sketch:
1. Seed the convoy. A daily run draws its road from the run seed, so the same day gives everyone the same road. Free runs stay random. A check proves two daily runs lay the same trucks, and that a free run does not.
2. Segments are the authoring unit: short hand-built pieces of 10–20 s, written as data. Each lists every truck's lane, gap, deck height and speed, plus scripted events (brake at t, lane change at t, crash at t). A first set, as examples:
   - THE STAIRS: decks stepping up.
   - THE LADDER: gaps only the double jump clears.
   - THE WEAVE: lane changes under your feet.
   - THE BRAKE WALL: a row braking at once.
   - THE FUNNEL: one lane only.
3. ONE hand-built road for now (Mikael, 18 Oct). It is a named, fixed chain of segments out to 300 s, with the pile-up still at 180 s. On its day it replaces the generated road, and the goal card names it (TODAY'S ROAD: THE LADDER). The trucks drive their script, so a line can be learned, and nothing the player does changes it (since HD-018, v58, the missiles do not reach the trucks).
4. The daily board and run history stay keyed as they are (season:mode). The road's name rides on the entry.
- Later: generated days could draw from the same segments, so the hand-built pieces turn up in ordinary runs too.
- Schedule, as read from "just one for now": one road, and it is the daily one day a week, the same road every week, so a player races their own last time. Correct this line if that is not what was meant.

### HD-026 — v65: Season 1 is the small disc, and three hits

- status: Queued
- size: L
- blocked-by: —
- design: `COMPLETE_GAME.md`, "Season 1: the small disc"; Mikael, 23 Dec 2026 — the small open disc; three hits in Seasons 1 and 2, one in Season 3, and the timer always counts up

Season 1 moves to a bare disc of radius 13 with one fixed script (skull, spider, squid, brute, centipede, then laps), on today's bodies. The clock you buy with kills goes: time counts up, a body takes three hits, and new rules get a new record so old bests are not compared with new ones.

In order:

1. Move the spawn director out of `main.js` with no change in play. The existing gates prove it.
2. The hits and timer rule, for all three seasons, with its own record key.
3. The disc, its rim and the script, with one pace dial.
4. TEST THIS DEVICE: a short check that reports frame time and what the controller sends, because no real iPad, phone or DualSense has been measured.

Gate: a body that never fires is dead by 40 s at the median; standing still is never better than moving; the script is the same on every run; three real hits end a run in Seasons 1 and 2 and one ends it in Season 3; the timer never goes down.

Not in this item: SDF bodies and hearts, the centipede's cuts, Season 2's island, Season 3's roads.

## In progress

### HD-037 — 2.0 gets its own cabinet in the arcade

- status: In progress
- size: S
- blocked-by: —
- design: Mikael, 29 Dec 2026 — *"Make a new arcade cabinet for 2.0"*

2.0 stops being hidden. The arcade gets a "Hyper Dagger 2.0" cabinet with its own cover, a film of real play in all three seasons, words in English, Finnish and Japanese, two feedback questions, and a place in the coin run (not on phones). `two/VERSIONS.md` starts its number at 2.0, and the page may be found by search engines.

The arcade keeps one cabinet a game (Mikael, 25 Dec 2026), so v64 moves down to the extras. It stays playable at its own address.

### HD-038 — 2.0: a giant, and floors that shift

- status: In progress (Season 1 built; Seasons 2 and 3 to follow)
- size: L
- blocked-by: HD-037
- design: Mikael, 29 Dec 2026 — *"Keep developing 2.0 / More cool features , impressive enemies and cool shifting elements"*

One season at a time, each with the thing it already is made to move.

1. **Season 1: the giant and the seven stones.** A skull the size of a house with both hands on the edge of the disc. Its slam breaks the plate it hits, its sweep has to be jumped, and each blow ends with the palm held up to you: dig it, dash through it. No hands left, it breathes in, and the mouth is the way through. The disc is a hub and six plates that sink into lava or throw you up. It comes at the end of the first lap (about 1:46), so the opening stays the Devil Daggers one, and the order of enemies is Mikael's as it was.
2. **Season 2: the sea and the island shift.** No extra enemies and no extra platforms: that was settled.
3. **Season 3: the convoy and the road shift.** Trucks are still not shot at, and nothing scores cargo.

Gates: every sweep can be jumped from anywhere on the disc, every slam can be run from, there is always somewhere to stand, and the difficulty gate is not loosened.

### HD-014 — Season 3 trucks become floating landspeeders

- status: In progress (#598, #599, #600, #602, #603, #607, #613)
- size: M
- blocked-by: HD-006
- design: NOTES.md (12 Oct 2026, Mikael design direction)
- gate: after HD-006; plan before code; separate PR; Mikael's yes to merge

From NOTES.md (12 Oct 2026), Mikael's design direction: highway trucks become floating landspeeder platforms — no wheels, they hover, and cargo still rides on them. Cargo and haul rules stay the same so existing haul checks still mean something.

Plan sketch: change the truck mesh/visuals only — remove wheels, add a hover height or bob, and a glow or thruster under the hull. Do not change collision, cargo attachment, jackknife, haul scoring, or tests. Keep the existing haul and smoke checks green.

Note, 18 Oct (HD-018, v58): there is no haul scoring any more, and the missiles no longer jackknife a truck. The fold itself stays, for the pile-up and HD-016. Read "do not change haul scoring" as "do not bring a cargo score back", and "jackknife" as the fold.

### HD-024 — The top visual: sky, lit bodies, the sea as a surface, the platforms, SDF as the hero

- status: In progress (steps 1 and 2 landed: #644, 08267675; live as gh-pages 8d9fc5d0)
- size: L
- blocked-by: —
- design: Mikael, 11 Nov 2026 — asked *"What's the top visual we can aim for"*, given five gaps in order of payoff, answered *"All in order"*

In order, each looked at on a contact sheet before the next:

1. **The sky.** The largest thing in every frame and the least drawn. A season declares what hangs in it (`sky.air`): EMBER smoke lit from below, INCA the sun's shafts and gilded cloud bars, HAUL dusk stratus across a low sun and heat off the road.
2. **The world lights the bodies.** One shared shader term (`voxel.js`, `WORLD_LIGHT`): the season's key as a stepped modulation, a rim that follows the body's roundness, and the same four event lights the floor reads. `light` per season.
3. **INCA's sea as a surface.** The crest is a block mesh; a shaded, foaming face.
4. **HAUL's platforms.** Slabs with a cab. Built in code (no Blender or mesh generator in the cloud session), toward the landspeeder direction (HD-014).
5. **SDF as the hero look.** As far as it can go without a real GPU: budgets and a fallback. It does not become the default without frame times from a real phone.

All of it sits behind the switches the look already has: EFFECTS OFF and the lowest perf tier draw the sky and the bodies as they were. VOID stays the control.

## Landed

### HD-036 — 2.0 tests run by themselves

- status: Landed
- size: S
- blocked-by: —
- design: COMPLETE_GAME.md, "Finished means" line 15

Every 2.0 gate runs on GitHub when 2.0 or a file it loads changes, in five groups side by side. `two/test/all.mjs` holds the groups and fails if a test is in none. The live v64 game's own gates are not part of this.

The first run found a bug at once: on a small phone held sideways the language and sound switches covered the title. `tongues` in `page.cjs` now measures that in wide fonts at three sizes.

### HD-035 — 2.0 finish the page: a way home, an icon, the signature, the old times

- status: Landed (#772; not on the live page yet)
- size: S
- blocked-by: HD-027 to HD-034
- design: line 12 of "Finished means" in `COMPLETE_GAME.md` (*"Old bests are still there"*); Mikael, 28 Dec 2026 — *"Yes, merge and start"*

What every other game here has and 2.0 does not. No change to the rules, the seasons or the difficulty.

1. **Home.** A button on the title, the pause card and the result card, in the page's own style and three languages. Not the shared `hub/shell.js`: 2.0 sits one folder deeper, so that button would lead to the old game, and it stands in the corner where the hits are drawn. Never on screen during a run. Not shown where there is no arcade above the page.
2. **Icon and home screen.** Drawn by the game's own renderer (`two/tools/make-icons.cjs`), never by hand. A manifest, so an iPad can open it full screen from its home screen.
3. **Toko's signature** on the title, at the end of the buttons, so it can never lie over one. Gone during a run.
4. **Old times.** Under each season in *Best runs*: the best from the old game, marked as the old game's. It is read and never written, and it does not count as a record under the new rules.

The hub still does not link to 2.0.

**Built, 28 Dec 2026.** `finish` in `two/test/page.cjs` holds it, and went red with each piece broken: the button sent to the folder above, the old times left out, the mark left up during a run, the mark floating over the buttons, and a page with no arcade above it still offering the way there.

- The old game's best is the higher of its two Season 1 records (HYPER and the older PURE), and its own record for Seasons 2 and 3.
- 2.0's offline copy now holds the signature's six files too, so the title is signed without a network.
- The signature follows the house rule: a link where there is a cursor, a picture under a thumb.

### HD-034 — 2.0 world board, off until it has an address

- status: Landed (#770, c623bfc6; switched off until it has an address)
- size: M
- blocked-by: HD-031
- design: step 5 of the 2.0 pitch (*"Replays, a world board, practice, a sound pass, and all three languages"*); the owner's *"Continue"*, 27 Dec 2026

One board for each season and rules number. A time on it is not a claim: it carries its run, and anyone can watch it. Three letters and the run are all that is ever sent, and only when the player presses Send. With no address set there is no request, no button and no empty table. The script that answers is for Mikael's own Google account, like the other boards in this repo; turning it on is his step.

**Built, 27 Dec 2026** (`two/js/board.js`, `scripts/world-board.gs`). `ADDRESS` is empty: the gate plays a run, opens the lists and counts zero requests. With an address your best run gets three letters and a Send button, and the best runs get ten rows from the world, each with Watch.

- The gate runs the real script against a paper sheet with a real sheet's limits: order, the same run twice, a five-minute run (cut over four cells, longest 45,000 characters), nine kinds of nonsense turned away, a hundred rows kept to a season.
- The first version let a run lie about its time, because only its last position was compared. Its time, its flow and its end are compared now, and a row that lies is taken off by the device that watched it.
- **Mikael's step:** where it lives. The script is for a Google Sheet he owns. It has never run on Google; only on paper.

### HD-033 — 2.0 sound pass

- status: Landed (#770, c623bfc6; hidden test page live as gh-pages 6a545f53, nothing links to it)
- size: M
- blocked-by: HD-030
- design: step 5 of the 2.0 pitch

Nobody here can listen, so the pass is made of things that can be measured: nothing clips, the sound that can kill you is never buried under the ones that cannot, each season has its own music, and the player can turn sound and music down on their own.

**Built, 27 Dec 2026** (`two/js/sound.js`), and measured by rendering forty seconds of a real run in the real page (`two/test/sound.cjs`):

| | before | now |
|---|---|---|
| loudness, seasons 1 / 2 / 3 | -29 / -24 / -27 dB | -21 / -20 / -20.5 dB |
| highest peak | 0.65 | 0.81 (nothing clips) |
| a warning over the crowd, at the middle | as low as 19 dB under it | 11 to 16 dB over it, the least 4.6 |

- Warnings are measured above 200 Hz, because a tablet's speaker plays little below it. The big omen and the waves had nothing up there and got a voice.
- Three songs: 132 beats in A, six to the bar in D, 150 beats in E. The music is still earned with flow, except that Season 3's bass and drum never stop: riding gives little flow, so its music was heard a quarter of the time.
- Tried and taken out again: letting flow drain slower on a truck. It lifted the music and made the season easier for average players; the difficulty gate caught it. The rules are as they were.
- Nobody has *listened* to it.

### HD-032 — 2.0 in English, Finnish and Japanese

- status: Landed (#770, c623bfc6; hidden test page live as gh-pages 6a545f53, nothing links to it)
- size: M
- blocked-by: HD-030
- design: step 5 of the 2.0 pitch; line 14 of "Finished means" in the plan

Every word the game can say, in three packs, English per word where one is missing. A gate fails if a pack is short, if a word is left in English, or if a line does not fit its place on a phone. The Finnish and the Japanese are drafts until someone who speaks them has read them.

**Built, 27 Dec 2026** (`two/js/words.js`): about 200 lines in each pack. Your own choice wins, then the arcade's, then the browser's. `two/test/words.mjs` looks for every line in the code and the seasons and asks for it in both packs; the `tongues` part of the page gate opens every card in three languages on three phones. Still wanted: a native read of both.

### HD-031 — 2.0 replays

- status: Landed (#770, c623bfc6; hidden test page live as gh-pages 6a545f53, nothing links to it)
- size: L
- blocked-by: HD-030
- design: step 5 of the 2.0 pitch (*"a replay of any run"*)

Every run starts from the same seed in the same order, so a replay is only what the player's hands did. It is kept as about three bytes a step and played by the same rules, not by a second player.

1. **The same everywhere.** `sin`, `cos`, `atan2`, `exp`, `hypot` and `**` may differ in the last digit from one browser to the next, and a run grows such a digit into another run. The rules use `two/js/exact.js` instead, which is made of the five operations that are the same on every machine.
2. **Watch the run** on the end card and from the title for your best one. Space or a tap stops it, left and right jump ten seconds, and *The end* starts eight seconds before the hit.
3. **A run that does not play back to its own time is not shown as that time.**

**Built, 27 Dec 2026** (`two/js/reel.js`, `watch.js`, `shelf.js`). A minute is about 11.5 KB. The three best of each season are kept with their runs. `two/test/reel.mjs` plays runs at 60, 120 and uneven frames on a machine that has been used, and again on a browser whose sine is wrong in the last digit: the same end, to the digit. It found a real bug: two of Season 3's clocks survived a restart.

Also here, from line 14 of "Finished means": 2.0 plays with no connection after one visit (`two/sw.js`; `two/test/offline.cjs` stops the server and plays all three seasons). It switches itself on only on the published site.

### HD-030 — 2.0 Season 3, complete

- status: Landed (#770, c623bfc6; hidden test page live as gh-pages 6a545f53, nothing links to it)
- size: XL
- blocked-by: HD-029
- design: Mikael, 25 Dec 2026, after Season 2 — *"Continue development"*; step 3 of the 2.0 pitch (*"Trucks with real physics, ten beats, and no truck that is safe for long"*); his decisions D5 (one hit in Season 3), HD-014 (floating landspeeder platforms, no wheels), HD-016 (yes to the convoy crashing on its own), HD-018 (*"you don't shoot trucks.. or save crates"*) and his first words for this season: *"forward momentum. Also double jump and dash. No need for shoot, but if you look at enemies close enough it deploys homing missiles, with slightly longer look meaning faster, more targeted missiles"*

Grows in `two/` beside the other two, on the same rules file. Seasons 1 and 2 must not change.

**The idea.** No truck is safe for long. Your legs keep you alive and your eyes do the killing.

1. **Trucks with real physics.** Every truck is a rigid body held up by four pads and driven by thrust. It leans, brakes, gets rammed, loses pads, digs its nose in and rolls. You keep the speed of the deck you leave.
2. **Your weight burns the pads.** A deck's edge light runs from cyan to amber to red while you stand on it. Red gives at least 1.6 seconds, and the truck may not fail until another deck is in jump reach. So standing still never wins, and no crash is a trick.
3. **Looking is shooting.** Hold a skull near the middle of the view and a ring closes round it. A short look sends a slow missile, a full one a fast one that turns hard. Skulls only. There is no trigger.
4. **Steel that opens.** A skull that dies close to a container blows it open from end to end: dash straight through. Two trucks that hit each other bite holes in each other. The hole in the rules is the hole in the picture.
5. **Slam a deck** and it tips; jump from it while it kicks back and you go higher.
6. **One hit.** A skull, a low bridge, the lightning or the road ends the run.
7. **Ten beats of about thirty seconds,** each one new idea: close convoy, cross traffic, low bridges, headwind, falling signs, the dark tunnel, the broken bridge, the storm, the pile-up, the fast lane. Any of them can be practised alone.
8. **The sky goes from sunset to night to dawn,** so the picture tells you how far you are.

Fair means: in 200 failures of the truck under you, every one warns at least 1.5 seconds and leaves a deck in reach the whole time. With skulls off, a body that never moves is dead by 45 s at the median and 90 s in every seed. A skull that comes head-on can be held at full lock for at least half a second. Aim for bots: median rises with skill at every step, near the other two seasons, and no ordinary run reaches 300 s.

Left out: the hand-built road of the day (HD-017), cargo that counts, shooting trucks. English only for now.

**What building it changed.** Each of these came out of a measurement, and each has a test that goes red without it.

- *The pack closes up.* Late in a run the road was almost empty. When fewer than three good trucks are left in front of you, the ones further on ease back and new ones drop out of the haze.
- *A truck you come through throws you at the next deck.* Do nothing and you land on it; you can steer out of it. Before this, riders who went through trucks lasted 65 s less than riders who never did, so the season's own move was a bad deal. Now it is an even one (149 against 119 s for a good rider, 190 against 213 s for a strong one). The burst also throws back the skulls that wait at the exit.
- *The promise goes with you.* With a bridge coming, the throw never picks a container and never flies up into the bridge, and there is always a deck in reach of the one it picked.
- *Bridges come back* once in the wind and once in the storm, after you have learned them.
- *A blast throws you, it does not kill you,* and a wreck that tumbles towards your deck is pulled past it. Road, skull, bridge and lightning kill.

**Where it lives.** `two/js/road.js` (the convoy), `bodies.js` (rigid bodies), `steel.js` (truck shapes and what tears), `season3.js` (the order of things), `sky3.js`, `shaders3.js`, `fx3.js`. `test/road.mjs` proves the rules, `test/driver.mjs` is the rider, `test/page.cjs` the page.

Measured with riders at four skills: median 40 / 80 / 149 / 190 s; the best of 48 ordinary rides is 225 s. A rider who never moves lasts 12 s, one who never looks 15 s, one who never jumps 21 s. A full scene costs 370 ms to draw on the software renderer here, against 333 and 324 ms for Seasons 1 and 2. Those two are unchanged: the same seeds give the same runs, and compared pictures are identical to the pixel. Not measured: a person playing, a real iPad, a real controller, the sound by ear.

### HD-029 — 2.0 Season 2, complete

- status: Landed (#770, c623bfc6; hidden test page live as gh-pages 6a545f53, nothing links to it)
- size: XL
- blocked-by: HD-028
- design: Mikael, 25 Dec 2026, after Season 1 — *"Continue, build the full Season 2 in 2.0"*; decision D4 (an island in the sea) and his own words in `SEASONS.md`: *"season 2 just the wave that you need to jump over"*, *"only random skulls as enemies"*, *"a whiter background with some blue horizon"*, *"slightly Aztec themed"*

Grows in `two/` beside Season 1, on the same rules file. Season 1 does not change: the same seed must still give the same run.

1. **The place.** A stepped stone island, three terraces, in an aquamarine sea. One height for every point, so there is nothing to fall through. Steps are walked up. Wading is slow. Deep water is a hit and throws you back.
2. **The wave.** It crosses the whole island. Only the moment its front reaches you counts; behind it the water is only wet. Low waves take one jump, tall ones two.
3. **Water that opens.** Shoot a tall wave in one place until you see through it. Dash through the hole, or stand where it will pass. That pays gems and gives one hit back. A slam parts the water in front of you.
4. **One carved surface.** Shots chip the stone and every wave bites the shore. The rules and the picture read the same bytes.
5. **The sea climbs** one step, then another, runs out, sends the great wave, and comes back until one stone is left. At 300 seconds it lies flat.
6. **Only skulls:** the small one, and a horned one you can chip. Some ride the foam. What floats low when a tall wave comes is thrown up.
7. **The sky turns** from a white morning with a blue horizon to evening, so the picture tells you how far you are.

The wave must be fair: at every dry spot, standing or moving, there are at least 300 ms in which the jump works. Aim for bots: median rises with skill at every step, near Season 1's, and no ordinary run reaches 300 s.

Left out: the calm ebbs and the seven finale steps of v64, two skulls melting into one, gems on the sea floor. English only for now.

**The page.** The title offers the two seasons as two buttons; either one starts at once, and the last one played stands behind the title. Each season keeps its own best time under its own rules number, and practice lists the parts of both. The second season is only built when it is chosen.

**Where it lives.** `two/js/sea.js` (island, waves, tide), `season2.js` (the order of things), `shaders2.js` (the world), `fx2.js` (spray and splinters). `test/sea.mjs` proves the rules, `test/page.cjs` the page.

Measured with bots at four skills: median 44 / 67 / 84 / 133 s. Going through the water lasts 134 s against 119 s for going over it. The best of 60 ordinary runs is 233 s. A full scene costs the same to draw as Season 1's (318 against 321 ms on the software renderer here). Season 1 is unchanged: the same seeds give the same runs, and two compared pictures are identical to the pixel. Not measured: a person playing it, the frame rate on an iPad, a real DualSense, the sound by ear.

### HD-028 — 2.0 Season 1, complete

- status: Landed (#770, c623bfc6; hidden test page live as gh-pages 6a545f53, nothing links to it)
- size: XL
- blocked-by: HD-027
- design: Mikael, 25 Dec 2026, after the slice — *"Continue, build the full Season 1 in 2.0. Season 1 should still feel a bit like Devil Daggers"*

Grows in `two/` from the slice. v64 is not touched and nothing links to it.

**What "a bit like Devil Daggers" means here.** The feel, with our own moves and Mikael's own sculpts: a bare disc in the dark, time is the only score, no pause in the pressure, gems that raise the hand, enemies you hear before you see, no words once you know the rules, and a restart in a moment.

1. **The order, fixed and learnable:** skull, spider, squid, brute, centipede, then faster laps. Flow brings the next one sooner; the order never changes. The same run every time.
2. **The hole works on every big body.** The squid is thin and opens fast, so it teaches the move before the brute. An open squid cannot breathe skulls. A brute flown through gives one hit back, never above three.
3. **The centipede.** Shots kill a link and cut it in two; both ends hunt; a piece shorter than three dies. When it dives its mouth burns: dash into the mouth and fly out through the whole body.
4. **Gems.** They come to you when you stop shooting. The hand rises at 8, 40 and 120. The spider eats loose gems and gives them all back when it dies.
5. **The dark.** The sun goes black while a centipede lives.
6. **Sound from the side it comes from.**
7. **A crowd.** A skull dies in one hit and comes with many others. The first build had fewer than two alive on average through the first minute, and an empty disc is not this season. A hit throws the crowd off you, so one mistake costs one hit.
8. **The end:** 300 seconds. Grades D, C 25, B 49, A 90, S 180. Any part can be practised alone; practice sets no record.

Aim for bots: median rises with skill at every step, about 49 s for an average one, about 90 s for a good one, and no run of an ordinary player reaches 300 s. Standing still is worse than moving at every skill. A body that never fires is dead by 40 s.

Measured with bots at four skills: median 37 / 51 / 94 / 156 s, and the best of 60 ordinary runs 141 s. Not measured: a person playing it, the frame rate on an iPad, a real DualSense. On the software renderer here the title scene costs 12% more than the slice did, and a full disc (44 bodies) about twice the slice; the picture size follows the frame rate.

Rules kept: three hits, the timer counts up, the rim holds you, the trigger shoots at once, no tap shotgun, no firing by walking.

### HD-027 — The 2.0 slice: one minute of Season 1

- status: Landed (#770, c623bfc6; hidden test page live as gh-pages 6a545f53, nothing links to it)
- size: L
- blocked-by: —
- design: the 2.0 pitch, 24 Dec 2026 — *"Pitch me 2.0 that upgrades all visuals and gameplay. Target on parity to Hyper Demon and ClusterTruck"*, then *"Continue"* to building this minute first

One playable minute in its own folder, `two/`. v64 is not touched and nothing links to it. It exists to answer one question: is this the game?

What it holds:

1. **The hole.** Shots dig into the big one, on Mikael's own horned sculpt. The first shot that passes clean through opens a tunnel. Dash through it: the head tears open around you, you keep the speed, the dash is ready again. A hole you leave alone heals in about seven seconds.
2. **The slam.** Dash while looking down in the air. It throws small skulls up.
3. **Flow.** Chaining raises it, a hit or standing still drops it. It brings the next threat sooner.
4. **The look.** One lit SDF world: light through the hole, a floor that reflects, no cubes.
5. **The wide view, as a switch,** with a red warning for what is behind you. It was removed in v25, so it is here to be compared, not decided.
6. **The frame rate, measured on the device** and shown at the end.

Rules kept: three hits, the timer counts up, the rim holds you. The trigger shoots at once.

Gates: `node hyperdagger/two/test/sim.mjs` plays the rules with bots in bare Node (a hole opens and is flown through; a dash at a closed one is a hit; a body that never moves does not finish; the same seed gives the same run), and `--prove` breaks each feature to show its check can fail. `node hyperdagger/two/test/page.cjs` drives the real page with a mouse, two thumbs and a simulated DualSense after a tap on the glass, and checks that a hole cut in the rules shows the sun on the screen.

Not known until it is played: the frame rate on a real iPad, and whether it is fun. English only for now.

If it is not the game, the folder is deleted and HD-026 goes ahead as written. If it is, HD-026 becomes part of finishing Season 1.

### HD-025 — A pad on a touch screen: it shoots, the menus can be walked, the run says what it wants

- status: Landed (#645, 29f27c30; live as gh-pages 8d9fc5d0)
- size: M
- blocked-by: —
- design: Mikael, 11 Nov 2026 playtest (iPad + DualSense) — *"Dualsense with ipad doesn't work well. The menus are hard to navigate. Controller doesn't shoot. Lack of communication of clear objectives. In general hard to read."*

Ahead of HD-024's remaining steps. The trigger was ignored in touch mode (0 daggers in 3 s held; 25 after). Pad hints in the pad's own shapes; the pause list cut to RESUME + five rows + MORE; a run progress strip, an objective line and a controls card; the HUD a size up on a tablet. Gate: `test/pad-tablet.cjs`.

### HD-023 — Three seasons, feature complete: a run can be finished, and finishing counts

- status: Landed (#641, b765a555; live as gh-pages ca06ec17)
- size: L
- blocked-by: HD-022 (#640) — built on its branch
- design: Mikael, 11 Nov 2026 — *"Plan and execute to ship 3 seasons feature complete. Act as Game design and art direction"*; ROADMAP "Feature Complete Ship"

Looked at first (the back half of every season, and a bot that kills every body the instant it exists and is never touched):

- **Seasons 1 and 2 cannot be finished.** The season wave table (12 Oct) returns before the tuned HYPER director runs, and spawns about one skull per breathing gap. The clock drains 1 s/s and a skull pays 1 s. The perfect bot is dead at 31 s in EMBER with one kill, and INCA spawned nothing in its first 22 s. "Survive to 5:00" is on the menu and nobody can.
- The table's `kind` is a toast and nothing else: the roster (watchers, husks, brutes, spiders, blinkers, serpents, dreads, totems, thorns, the leviathan) never appears in a season. It draws from `Math.random` per frame, so pressure depends on frame rate and a daily seed is not a seed.
- `waveIdx` is never reset: a second run starts in the last act.
- HAUL's table is dead data (TRUCK has no director, so not even the toast).
- EMBER and INCA share one best (the key is the mode's).
- Every finished run is 300.0 s, tier S, and ties with every other; the menu does not know a season was cleared.

Design decisions (mine, as asked):

1. **The table steers the tuned director instead of replacing it.** An act is `{t, kind, name, density, gap}`. `density` multiplies the tuned budget or cadence (1 = as tuned), `kind` leans the picks (`skulls` → swarm, `heavies` → spike), `gap` is a real valley when the act opens, and the act is named on screen. EMBER gets the whole HYPER roster back; INCA keeps skulls only, on its own cadence; HAUL's acts drive the convoy's skull rate.
2. **INCA: the sea pays.** A crest you clear in the air buys 2 s. The sea was only a cost; in the wave-led acts there are few skulls to buy time from, and jumping it is the season's verb.
3. **The clock stays the score; a clear is ranked by kills.** A finished run is 300.0 s as before. Among clears, more kills is better: stored per season and mode, shown on the end screen and on the menu, with a seal on the season's tab.
4. **The run ends on a beat:** LAST STAND at 30 s to go, a count for the last ten.
5. INCA gets its own best; EMBER keeps the old key.

Out of scope: the pause menu's restyle, HD-014 landspeeders, HD-016, new sculpts.

Gate: `test/seasons.cjs` (acts open and are named, the roster arrives, a second run starts in act one, the crest pays through a real jump, a clear is saved and shown) and a bare-node check of the tables; the perfect bot must reach 300 s in seasons 1 and 2.

### HD-022 — The look: particles, fluids and light, a different one per season

- status: Landed (#640, 9e63e2c4; live as gh-pages ca06ec17)
- size: L
- blocked-by: —
- design: Mikael, 10 Nov 2026 — *"Plan and execute the most visually impressive version of the game. Utilizing SDF and other systems that aren't that demanding but can be tweaked for impressive visuals. Including expert particle effects and fluids. Remember, seasons have slightly different styles and looks"*; `SEASONS.md` (a season is the arena's art); `ROADMAP.md` (the SDF track stays opt-in)
- gate: plan before code; one PR; Mikael's yes to merge; no rule, hitbox, timing or score changes

Read off screenshots of v60 in all three seasons: a kill is grey cubes on a black floor, a shot is invisible, and nothing in the frame is liquid or lit by what happens in it. The seasons differ in palette and arena, not in how a fight LOOKS.

Three cheap systems, each a module, each declared per season in `seasons.js` (`fx`), each scaled by the existing perf tiers and switchable from the pause menu:

1. **Particles** (`js/fx-particles.js`). Stateless: a particle is its birth record, and the vertex shader flies it (gravity, drag, one floor bounce, curl). Nothing is simulated on the CPU, so thousands cost two draw calls. Hard pixels and an ordered-dither fade, because the image is a coarse software raster and a soft alpha puff is the wrong language. Kinds: spark, ember, smoke, droplet, flash, ring.
2. **The floor is a fluid** (`js/fx-fluid.js`). A small ping-pong render target over the disc, read by the floor shader.
   - EMBER: kills spill a molten pool that spreads, crusts and cools, so a long run paints the arena.
   - INCA: the sea ripples. Steps, landings, nails, kills and the wave all ring it, the wave leaves a foam wake, and the sun's path bends through it.
   - HAUL: none. The road moves under you, so its liquids are smoke and fire in the air.
3. **Light from events.** A kill, a muzzle and an explosion light the floor around them for a few frames, in the season's colour.

Under RENDER · SDF only: an SDF body dies as **raymarched liquid** (a few smooth-unioned lobes in a bounded proxy, pooled) instead of only cubes. CLASSIC keeps its voxel deaths and gains the three systems above.

Per season:
- **EMBER** — fire in the dark: white-hot sparks that bounce, embers rising off the pools, low smoke, hot nail streaks.
- **INCA** — water and light: droplets and rings, spray off the crest, foam, glitter on the sun path, gold motes.
- **HAUL** — speed and smoke: missile flame and smoke swept back by the wind, fireballs, sparks under the convoy, dust streaks at road speed.

Not in this item: SDF as the default, new enemies or arenas (ROADMAP builds 4–5), the 300.0 scoring tie, any change to hit, damage, spawn or timing.

Exit: before/after screenshots of each season, a new gate (`test/fx-look.cjs`) that proves the effects fire, differ by season and switch off, `perf.cjs` and the whole existing suite green, and Mikael's look at it. Frame times on real hardware stay unmeasured here and are named as such.

### HD-021 — One arena navigation per touch gesture

- status: Landed (#638, f8353e757)
- size: S
- blocked-by: —
- design: v60 live acceptance; preserve the existing test-arena route and record isolation

A real touch on the test-arena chip delivers both pointerup and touchend.
On the deployed site both handlers assign location.href and abort the first
navigation. Guard the shared handler once per menu render; retain native
keyboard activation and the original exit/record assertions. Add a delayed
navigation regression and prove the old implementation fails it.


### HD-020 — SDF on the live menu: RENDER · CLASSIC | SDF

- status: Landed (#628, fe9a50b73)
- size: S
- blocked-by: —
- design: Mikael, 22 Oct 2026 — *"Can you make an SDF toggle in the main menu?"*, *"It should also work"*; the SDF builds are #626 (`ROADMAP.md`, the SDF conversion track)

#626's SDF builds (the skull family, and since build 3 the Watcher and the Totem, with carved wounds) and their Classic / SDF choice move from the separate `/hyperdagger-sdf/` preview onto the live game's menu. The choice becomes one segmented row, RENDER · CLASSIC | SDF, so START fits a phone held sideways. Build 3's test-arena link becomes a header chip. CLASSIC stays the default, and `test/sdf-play.cjs` proves the choice reaches play in all three seasons.


### HD-019 — The menu is the season: pick 1-3, see its arena and rules, press START

- status: Landed (#624, a6f299ec)
- size: M
- blocked-by: —
- design: Mikael, 18 Oct 2026 — *"Redesign menu. Make it look very different and nicer. Only show season1-3, have the back ground and rules change as you choose it. Have a start button under neath"*

The menu offers seasons 1-3 only, as three tabs. Picking one builds that season's arena behind the menu, live, and shows its rules; START underneath starts it. Picking no longer starts a run. The mode row goes (the season declares its mode, v50), and RUN FREE / DAILY moves to the pause menu, applying from the next run (HD-004's daily runs keep their way in).

### HD-001 — short press jumps, hold fires

- status: Landed (#587, via #619, a7b38706)
- size: M
- blocked-by: —
- design: Mikael's locked gun grammar (this block)

A short press is a jump on sticks, mouse, and pad. Firing happens only while the button is held: mouse and pad stream after the stream delay, and touch streams while the right stick is held. Walking does not start the stream. A short press does not shotgun, and a short alt press (RMB/LT) does not dump a homing burst. Dash stays as it is. The old shotgun tap's height boost is not replaced.

### HD-002 — Unify scoring contract for all modes and seasons

- status: Landed (#605, #606, #609, via #619, a7b38706)
- size: M
- blocked-by: —
- design: PLATFORM.md, SEASONS.md, VERSIONS.md

Daily keys and board include season. Recap shows tier. Full death/complete path unification still open for v57.

### HD-003 — Polish main menu for seasons and modes

- status: Landed (#591, #610, #611, #612, via #619, a7b38706)
- size: S
- blocked-by: —
- design: SEASONS.md (owner brief on menu labels)

Explicit mode buttons + ALL, grouped rows, best line shows season · mode. Touch/gamepad polish remains for v57.

### HD-006 — Season 3 new runs must survive the first five seconds

- status: Landed (#590, 603e76d)
- size: M
- blocked-by: —
- design: NOTES.md (12 Oct 2026 playtest)

From NOTES.md (12 Oct 2026), new Season 3 runs died at 1.3 s and 0.7 s with 0 kills, death screen "felled by something". Free mode on the truck highway shows the same deaths (2.0, 0.7, 2.0 s). Add a headless test that a new run survives the first 5 s with no input so spawn kills cannot return silently.

### HD-007 — Name the killer on every death screen

- status: Landed (#592, via #619, a7b38706)
- size: S
- blocked-by: —
- design: NOTES.md (12 Oct 2026 playtest)

From NOTES.md (12 Oct 2026), the death screen said "felled by something", which teaches the player nothing. Every enemy and hazard, in every season, must supply a real killer name on the death screen. Never fall back to "something".

### HD-008 — Keep the kill counter visible during runs

- status: Landed (#593, via #619, a7b38706)
- size: S
- blocked-by: —
- design: NOTES.md (12 Oct 2026 playtest)

From NOTES.md (12 Oct 2026), the kill counter shows before a run but disappears from the HUD in seasons 1 and 2. Keep it visible for the whole run so players can track kills without leaving the season.

### HD-009 — Verify fire, jump, and dash feedback in seasons 1 and 2

- status: Landed (#594, via #619, a7b38706)
- size: S
- blocked-by: —
- design: NOTES.md (12 Oct 2026 playtest)

From NOTES.md (12 Oct 2026), fire, jump, and dash had no visible feedback in seasons 1 and 2; the browser ran ~5x slow, so the miss may be frame-rate. Check muzzle flash, dash streak, and jump puff before adding new VFX.

### HD-010 — Season start goal card and clear clock HUD copy

- status: Landed (#595, via #619, a7b38706)
- size: M
- blocked-by: —
- design: NOTES.md (12 Oct 2026 playtest)

From NOTES.md (12 Oct 2026), the season clock counts down without explaining what it scores, and Season 3's "load 36 · +0s" is opaque. Show a one-line goal card at each season start (survive, haul crates, etc.), label what the countdown means, and explain Season 3's load line.

### HD-011 — Perf budget smoke check and delta-time clamp review

- status: Landed (#597, via #619, a7b38706)
- size: M
- blocked-by: —
- design: NOTES.md (12 Oct 2026 playtest)

From NOTES.md (12 Oct 2026), the box browser ran ~5x slower than real time, so slow devices can silently play in slow motion. Add a perf budget smoke check and review delta-time clamping so underpowered clients fail loudly instead of distorting feel.


### HD-012 — Death-screen load debug line overlaps HUB

- status: Landed (#596, via #619, a7b38706)
- size: S
- blocked-by: —
- design: NOTES.md (12 Oct 2026 playtest, free.png)

From NOTES.md (12 Oct 2026 free mode), the debug line "load 33 · +0s" sits on top of the HUB button on the death screen (free.png). Move or hide that line so the HUB control stays readable and clickable.

### HD-013 — Desktop start click must lock the mouse for look

- status: Landed (#596, via #619, a7b38706)
- size: S
- blocked-by: —
- design: NOTES.md (12 Oct 2026 playtest, free-midrun.png)

From NOTES.md (12 Oct 2026 free mode), the run-start click does not lock the mouse on desktop, so mouse look never engages (free-midrun.png). Capture the pointer on start so look works without a second click.

### HD-018 — Season 3: no truck shots, no crate saves, the load is not the score

- status: Landed (#622, 61a45808)
- size: S
- blocked-by: —
- design: Mikael, 18 Oct 2026 — *"You don't shoot trucks.. or save crates"*, then *"Sure"* to taking out the three mechanics that let you

v53 made the cabs gaze targets (three missiles jackknife a truck). v54 let a stomp set a loose crate back for +1 s, and made the run's time the clock plus the load (−1 s per spill). All three came from a "go ahead on all" round, not a brief. HD-018 takes them out:
- The look locks skulls only.
- A stomp saves nothing.
- The clock is the run time again (TIME SURVIVED, the TRUCK mode's words).

Crates still ride and spill as floor and spectacle, and the fold stays for the pile-up and HD-016. The convoy's now-unused hit and cab proxy, and the cargo's unused stomp, are removed with HD-016, so that the HD-014 stack's files are not touched twice.

## Blocked

No items.

## Dropped

No items.
