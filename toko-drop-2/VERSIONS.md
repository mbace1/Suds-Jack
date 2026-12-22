# Toko Drop 2.0 — Version Log

<!-- Rules:
  - A new top `## vN — YYYY-MM-DD` entry, with a bold one-line title and
    bullets, for EVERY commit that touches game files. Game files are
    everything except docs (*.md), scripts/, test/, .github/ and spec/.
  - `scripts/bump-version.sh <N>` moves the `?v=N` cache tokens, the HUD
    label (`2.0 · vN`) and this file's stub together. Fill the stub in
    before committing: the hook refuses an entry that still says TODO.
  - At each multiple of 10, roll the previous decade into the Archive
    below, one line per version.
  - `scripts/pre-commit` checks the commit being made, not the disk. It
    refuses a game-file commit that does not change this file, leaves a
    malformed top entry or an unfilled stub anywhere, skips an archive, or
    carries a version that origin/main already has. Main is what Pages
    serves, so changed bytes under a released `?v=N` would sit stale on
    phones. Install it once per clone:
      cp scripts/pre-commit .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
    Never `--no-verify`.
-->

## v189 — 2026-12-22
**Kills that tear**
- Asked for (owner, 22 Dec: "it should feel really gelatin physics and ripping into these shapes and real breaks rather than random confetti"; kills first; "bold" light on the hero; splatter kept clear of him). A look, and four faults put right. No score, damage, wave, mode or unlock changes.
- **A killed gel is torn into its own pieces**: it rips along the shot that killed it into two to five big pieces of its own body with torn faces, held by threads of goo that let go from the shot's side first. Each piece is soft: it comes off stretched, wobbles, tumbles, lands and sinks into a puddle. New: `render/fracture.js` (how a body breaks), `render/tear-sim.js` (how the pieces move), `render/tear.js` (how they are drawn). `TUNING.death.tear`; `on: false` is v188's burst.
- **The confetti is gone**: no cubes, no crown of beads, a few fine drops. This takes back v102's "more goo to see". A dash through a big body still cuts it clean in two.
- **A dying boss is watched to the end**: it breaks into five slabs, the view leans up to 6 m toward it, and WORLD CLEAR waits until it is over. The run's own clock is as it was.
- **The hero comes apart too**: on the last hit he tears and his two eyes hop out, inside the same 1.4 s before the results. A wave's words no longer stand over it.
- **He is lit in the dark worlds** (cistern, boiler room, the deep) by a brighter light of his own, with no rim and no glow; and splatter keeps clear of him and draws under the shots. `heroLook.key`, `goo.clear`.
- **Fixed: CONTINUE forgot where a run began.** A run started at world 4 and taken up again was scored as one from world 1 and could overwrite the real best. It keeps its start, its time and its near misses now.
- **Fixed: a browser that blocks saves** (as some do to a game in a frame) could not open campaign room 2. What is won now counts while the game is open, and the title says that nothing is kept.
- **Fixed: DASH THROUGH! stood over red gates**, where a dash pays nothing. It skips them, hides while a boss dies, has lost its glow, and dashing a red gate no longer counts as having learned it.
- `test/tear.mjs`: new (292 checks: closed pieces, volume, threads, motion, the cap). `test/pickups.mjs`, `test/itch.cjs` (saves blocked) and `test/smoke.mjs` have checks for the rest; smoke waits 150 s for a slow machine's answer, not 60.
- Not yet played by a person, on a phone or on WebGPU. New strings in Finnish and Japanese are not yet read by a speaker.

## v188 — 2026-12-22
**A world's big swarms hold its own species**
- A balance change, asked for (owner, 18 Nov: "a world's own species take a bigger share of its swarm waves, with the rest of the roster still in them"; 22 Dec: go, behind a switch).
- **The biggest waves were the same three gels in every world.** A swarm in worlds 2-9 held 0% of that world's own species (300 seeds a wave): 1.x's swarm draws bodies of cost 2 or less, and every world's own costs 3. v163's extra copies never reached it.
- **Now a swarm opens on a pack of the world's own kind and about a quarter of it is that kind** (HOPPA, BUBBLA, STEAMA, SALMA, SKATA, GLOWA, MIRRA), with GLOBBO, YELA and SLUDGE still in it. They cost more, so the wave has about a quarter fewer bodies. `TUNING.waves.signature`; `on: false` with `worlds: {}` is the swarm as it was (`sim/director/arcade.js` `schedule`).
- **The sewer keeps its swarm**: it was two thirds SLUDGE already, its favoured kind, and one or two WORMA in it cost the average bot half a life a wave where the swarm cost 0.08.
- **As hard as they were, measured** (`scripts/swarms.mjs`, new: a bot put straight at each swarm; mean lives lost a wave). ARCADE, average bot, before then after: driveway 0.05 and 0.00 then 0.10 and 0.11; cistern 0.29, 0.16; boiler 0.15 and 0.14, 0.14 and 0.15; river 0.25, 0.23; ice 0.20, 0.11; deep 0.20 and 0.21, 0.19 and 0.17; core 0.28, 0.36 (each give or take 0.05). The driveway's rise is real and small. HARDCADE: level with before or under it from world 4 on, once a pack was made to take the room of three entries (four in the core) and a swarm held to eight of its own; without that the core's swarm cost twice the lives.
- ARCADE, HARDCADE and DAILY draw these waves the same way, so a DAILY's swarms differ from v187's on the same day. World 1, every wave that is not a swarm, SURVIVAL and the campaign are drawn exactly as before. No score, mode or unlock changes. No new strings.
- `test/worlds.mjs`: 7 more (44); the heavy bodies' share is read over twenty seeds, not six. `scripts/curve.mjs --signature off` plays the swarms as they were.
- Not tried by a person. The itch file is not rebuilt (v177's stands).
- Cache tokens `?v=187` → `?v=188`; HUD label → `2.0 · v188`

---

## v187 — 2026-12-22
**No dark rim on the ice, and no gel left standing white as a run ends**
- The eighth round on the game in play (owner, 18 Dec; "yes continue to 187", 22 Dec).
- **The hero's dark rim on the ice is gone** (owner, 22 Dec, on seeing it before and after in the trailer: "Actually, no dark rim"). v184 drew it; its mesh, its colours (`worlds.light.ice.heroRim`) and its switch (`heroLook.rim`) are taken out, so the hero on the ice is v183's again.
- **A gel hit on the very last step of a run stood solid white until the results**, 1.4 s after a death and 2.8 s after a win. A step is what counts a hit flash down (`sim/world.js`), and a run that is over is not stepped. The view now counts the rest of it (`render/actors.js`), in the one place every species' own look reads. Seen in the footage for the trailer.
- Measured and left alone, for the owner: how the hero stands out from the floor in each world (the body's brightness against the floor round it, WCAG contrast, six spots a world). Lowest on the ice (1.02–1.17), then the cistern (1.26–1.85), the boiler room (1.57–2.28 where the hero is not behind a post), the river (1.66–1.90) and the deep (1.45–2.33); the grid is 6–7. In the cistern and the boiler room the hero is a dull grey on a grey or a brown floor.
- No rule, score, mode or unlock changes. No new strings.
- `test/itch.cjs`: `--says` still has 21: the rim's check is replaced by one on the white gel (it fails on v186).
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- Cache tokens `?v=186` → `?v=187`; HUD label → `2.0 · v187`

---

## v186 — 2026-12-21
**A tag over the floor stays whole on the screen**
- The seventh round on the game in play (owner, 18 Dec; "Keep going", 21 Dec).
- **DASH THROUGH! over a gate at the arena's side was cut by the screen's edge**: 7 px of it on a desk (960×540), 15 px on a phone held upright, so a new player read `ASH THROUGH!`. A tag's box is now measured on the screen each frame and moved back along the camera's right and up by what hangs over (`render/pickups.js` `onto`; `TUNING.pickups.label.edge`, 0.96 of the half screen, 0 leaves a tag over its thing as before). The same keeps a bounty's tag, STEP OUT! and CLEAR THE LANE! on the screen. A tag that is already whole does not move.
- Looked at and left alone: a phone held sideways (the floor ends short of the screen's sides there, and the tag was whole); a tag at the arena's top (whole at all three sizes).
- **Calls the agent made, for the owner to turn back if wrong:** the 0.96 margin.
- No rule, score, mode or unlock changes. No new strings.
- `test/itch.cjs`: `--says` has 1 more (21): the tag over a gate at each side is whole on a desk's screen, and hangs off it with the keeping switched off.
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- Cache tokens `?v=185` → `?v=186`; HUD label → `2.0 · v186`

---

## v185 — 2026-12-21
**The lines a run says once are short, and wait their turn**
- The sixth round on the game in play (owner, 18 Dec; "Keep going", 21 Dec).
- **The heat tip is one line.** It was two sentences and wrapped onto a second row on a phone, down toward the fight. It now reads `CLOSE, FAST KILLS HEAT THE ×` (fi, ja to match).
- **A near miss is named the first time it pays.** A bullet that passes close has always paid; nothing said so. The first graze of a browser's life raises `A NEAR MISS PAYS`, once, as the heat and rule lines are (`TUNING.hudSays.grazeHint`; off takes it away).
- **Two of these lines never come back to back.** After one has been read the next waits at least 6 s (`hudSays.hintGap`), so a first run on a ruled world is not a string of lessons.
- **GRAPHICS LOST's RELOAD button takes the focus**, so Enter or a pad's A reloads without a pointer.
- A line already said is remembered for the session, so a browser that refuses storage is not told twice in one sitting.
- Looked at and left alone, after v184's SDF bug hid on one world: every optional look (GELS · SDF, STYLE cel and watercolor, the tilt lens, SPLATTER off, the neon worlds) booted and fought for 3 s on each of the nine worlds, on WebGL 2. 54 runs, no error in any. Both new lines photographed on a phone in three languages: one row each held sideways; upright the heat line takes two short rows, high above the fight.
- **Calls the agent made, for the owner to turn back if wrong:** the new line and its words in three languages (the Finnish and Japanese are unreviewed), the 6 s gap, the shorter heat line.
- No rule, score, mode or unlock changes.
- `test/itch.cjs`: `--says` has 1 more (20): the graze line shown, read, and not said twice.
- `test/smoke.mjs`: two checks that failed once each on v184 and passed when run again are made steady. The bullets in flight while the gun is held are looked at for up to 1.5 s, not once; a run through a pool must lay two track stamps, not three (a foot lays goo only on a dry cell, and the kill's own spray can wet the floor past the pool).
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- Cache tokens `?v=184` → `?v=185`; HUD label → `2.0 · v185`

---

## v184 — 2026-12-21
**The hero has a thin dark rim on the ice; GELS · SDF draws its bodies on the driveway again**
- The fifth round on the game in play (owner, 18 Dec; "Keep going", 21 Dec).
- **On the ice the white hero stood on a floor as pale as itself** and was the hardest thing on the screen to find (v121 had already turned its own light down there). It now has a thin dark line round it: the body's shape a tenth bigger, its far side only, drawn under the body in a dark ice blue (`TUNING.worlds.light.ice.heroRim`; `heroLook.rim.on` off takes it away). It blinks with the body through a dash and mercy. World 7 and the CAMPAIGN's rooms in the ice's look have it; no other world does.
- **Fixed: under GELS · SDF no body was drawn on the driveway**, and a box of shader errors lay over the run (world 2, and every room in the driveway's look; GELS · CLASSIC, which a fresh browser plays, was never touched). The fields' two shader functions read their uniforms from inside; three builds such a function once and hands the same text to every later build of the material, and the driveway's light builds each material a second time with its uniforms numbered differently. The functions now take every uniform as a parameter (`render/sdf.js`). Found because this release's gate failed on 21 Dec: TODAY'S ROOM that day wears the driveway, and v183, already live, fails the same way. How long it had been so was not traced.
- Looked at and left alone: darker shadows on the ice (×1.5 and ×3 hardly show on that floor); the hero on the driveway and the river (its shadow and the water's colour carry it); what a kill leaves on the ice (it shows well); all nine worlds photographed in a fight, and a phone's HUD in Finnish and Japanese (nothing collides).
- **Calls the agent made, for the owner to turn back if wrong:** the rim itself (the hero's look is the owner's: 1.x's white satin is untouched, the line is outside it), its colour, width and strength.
- No rule, score, mode or unlock changes. No new strings.
- `test/smoke.mjs`: a thirteenth scenario, `sdf-world2` (the fields on the driveway and on into the sewer). It fails on v183's shader and passes on this one, so the gate no longer needs a lucky date to meet it.
- `test/itch.cjs`: `--says` has 1 more (19), the rim on world 7 and not on world 1; IN THE FRAME's hero is guarded while nobody steers it (v183's gate found it dying before a click).
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- The hub note and `hub/versions.json` at 184.
- Cache tokens `?v=183` → `?v=184`; HUD label → `2.0 · v184`

---

## v183 — 2026-12-19
**The curtain's kind and the pod's name are said in the language played in**
- The fourth round on the game in play (owner, 18 Dec; DESIGN decision log). A small one.
- **Two banners had an English word in front of a Finnish or a Japanese one**: `DIAG VERHO!`, `CROSS カーテン！`, `SPREAD KAPSELI`, `SHOTGUN ポッド LV2！`. The curtain's three kinds and the five pods now have their own words: `VINOVERHO!`, `十字のカーテン！`, `HAJAKAPSELI`, `ショットガンポッド LV2！`. English reads as it did (`DIAG CURTAIN!`, `SPREAD POD`). Seen in v182's pictures of a run in Finnish.
- **Calls the agent made, for the owner to turn back if wrong:** the words themselves (HAJA, SARJA, LASER, PIKA, HAULIKKO; SEINÄ-, VINO-, RISTIVERHO; スプレッド, バースト, レーザー, ラピッド, ショットガン; 壁の, 斜めの, 十字のカーテン), unread by anyone who reads those languages; Finnish and Japanese write the pod's name and POD as one word.
- No rule, score, mode or unlock changes. Nine new strings in three languages.
- `test/itch.cjs` `--says`: 3 more (18), the two banners in each language. `test/smoke.mjs`: the hero nobody steers is guarded from the run's first frame (v180 began the guard after the firing, dash and pad checks, and v182's gate showed a hero already dead by then). `test/itch.cjs`: IN THE FRAME's wheel check gives the page up to 3 s to have scrolled (one look after 250 ms came back 0 in three whole runs from v182 on, never alone; with the wait the whole run passes), and the graphics-lost part has a browser of its own.
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- The hub note and `hub/versions.json` at 183.
- Cache tokens `?v=182` → `?v=183`; HUD label → `2.0 · v183`

---

## v182 — 2026-12-18
**A world's rule is said the first time it is met; the d-pad walks; a run pauses and says so when the browser drops its graphics**
- The third round on the game in play (owner, 18 Dec; DESIGN decision log).
- **A world's rule in a line, the first time a browser meets it** (`TUNING.hudSays.ruleHint`): `THE FLOOR IS SLICK`, `FIND THE GAP IN THE LINE`, `EVERYTHING RIDES THE CURRENT`, `THE DARK CLOSES IN AND OPENS`, `THE FLOOR SHOVES OUTWARD` (each short enough for one line on a phone held sideways, where two lines came down to the hero), in the banner's band 2.5 s after the floor is underfoot, for 3.6 s, once. In ARCADE, HARDCADE and the daily when the run lands in the world; in a CAMPAIGN room when it starts. Nothing in the game said what a world's rule was: the rail flashed and a line of shots came.
- **A line said once waits for the band and is said again if it was wiped.** v181's heat line was put up at the first ×2 and marked as said on the spot, and WAVE 2's banner could take the band a third of a second later. A line now waits until the band is free, counts as read after 1.8 s in it (`hintMin`), and comes back 1.2 s after a banner that took the band sooner (`hintRetry`).
- **The d-pad walks**, at full speed in its eight directions, when the left stick is at rest. It only moved the menus; a pad without sticks, or a hand that prefers the d-pad, could not play.
- **The graphics lost.** A browser can take the GPU from a page (a phone short of memory, a tab long in the background). three stopped drawing and said so in the console's words, and the sim went on unseen under a frozen picture until the hero died. Now the run pauses and stays paused, and the fault box says `The browser stopped drawing the game: it took the graphics back. Reload to play on.` in the language played in, with RELOAD under it and three's own message under that.
- **Calls the agent made, for the owner to turn back if wrong:** saying a world's rule at all, and the five lines' wording in three languages (the Finnish and Japanese unread by anyone who reads them); the waits (2.5 s, 1.8 s, 1.2 s); the d-pad at full speed with no walk; reload as the only way on after the graphics are lost (a WebGL context can come back, and nothing here tries to pick the run up again).
- No rule, score, mode or unlock changes. Six new strings in three languages.
- `test/itch.cjs`: a new part `--lost` (5 checks: the WebGL context taken in a run); `--says` has 15 (the heat line said again after a banner wiped it; a rule said once); `--pad` has 11 (the d-pad's diagonal).
- Not tried: a real pad's d-pad; a real phone losing its context; WebGPU's device loss (the test takes a WebGL context; the same callback serves both in three r186).
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- The hub note and `hub/versions.json` at 182.
- Cache tokens `?v=181` → `?v=182`; HUD label → `2.0 · v182`

---

## v181 — 2026-12-18
**A pad rumbles and its run pauses when it goes; the last boss dies whole before the results; the first ×2 says how heat works**
- The second round on the game in play (owner, 18 Dec; DESIGN decision log).
- **A run won holds for the last boss's whole death.** OMEGA's death plays for 2 s (v154) and the results came up 1.4 s after it began, over its last burst. A run won now holds 2.8 s (`TUNING.flow.wonBeat`); a death is 1.4 s as before. The sim is not touched: the run is already won and scored when the hold begins.
- **A pad in the hands.**
  - It rumbles on a hit and, longer and harder, on the last one, as a phone buzzes (`heroLook.rumble`; Chrome, Edge and Safari; a pad with no motor is left alone).
  - The run pauses when the pad it is played on disconnects. It went on with the hero standing still. A pad unplugged while the keys or the thumbs play changes nothing.
  - **SETTINGS has VIBRATION** (on / off) where something can buzz: a phone that can, or a pad that can rumble. It was a save with no switch. Turning it on gives one buzz to feel. It is the last row under SOUND: under CONTROLS it made a fifth row on the right of a phone held sideways, and the panel went 9 px under the fold at 844×390 (the size walk caught it).
- **The first time the × climbs to ×2 in a browser, the banner says how heat works**: `KILL CLOSE AND FAST TO HEAT THE ×; A HIT COOLS IT`, once, for 3.6 s. The line was written in v51 in three languages and never shown anywhere.
- **What a room teaches is in Finnish and Japanese on its card** (36 lines; `js/gels-said.js` `ROOM_LINES`). It was English in every language. A gel's name stays its name.
- **Calls the agent made, for the owner to turn back if wrong:** 2.8 s for the won run's hold; the rumble's strengths and that only a hit and the last hit rumble (as the phone's buzz); showing the heat line at all, and at the first ×2 (`TUNING.hudSays.heatHint`); the Finnish and Japanese room lines, which nobody who reads those languages has checked.
- No rule, score, mode or unlock changes. One new string in three languages (VIBRATION).
- `test/itch.cjs`: a new part `--pad` (10 checks) with a made-up pad that writes down what its motor was asked for; `--says` has 1 more (13). `test/bossphases.mjs`: 5 more (110), that every room's line is said in both languages.
- Not felt: no real pad was rumbled, no real phone buzzed. Not seen on a real phone.
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- The hub note and `hub/versions.json` at 181.
- Cache tokens `?v=180` → `?v=181`; HUD label → `2.0 · v181`

---

## v180 — 2026-12-18
**A run says back what it was written to say: the × pops, LIFE BACK and BANKED show, the last life beats red**
- The first round on the game in play (owner, 18 Dec: "Can you polish the game itself and all the aspects?"; DESIGN decision log). The ten before it were menus.
- **Feedback that was written and never seen.** The × popping as the heat climbs to ×3 and over, its cold flash when a hit throws the heat away (both v52), and the banners `A LIFE BACK +1` / `LIVES BACK +n` (v62), `BANKED +n` and `POT LOST −n` were inside the announcer's code, after its "is the announcer on?" line. The announcer has been off for every player since v156, and was off unless turned on before that, so a player never saw any of them. They are now said voice or none (`main.js` `runSays`). Nothing about when they fire changes.
- **The last life says so.** In a run that began with more than one life, the one dot left turns red and beats once a second. A room played on a single life is not marked: it only ever had the one.
- **REDUCE MOTION (the game's own switch in SETTINGS) now holds the HUD still too.** It stopped the camera's shake and the scenery; the × pop, the banner's drop and the red edge on a hit obeyed only the device's own setting. Now both. The words still show; they do not move. The last life's dot is red and still.
- **Under REDUCE MOTION a big boss's death flashes at most 3 times a second.** It climbed from 3 to 16 a second (v154); the shudder was already dropped. With the switch off, the death is as it was.
- **Calls the agent made, for the owner to turn back if wrong** (each has a switch in `TUNING.hudSays`, and `bossDeath.flashCalm`): showing the pop and the banners at all (they were written, and by the look of the code meant, for every player); the last life's red beating dot, which is new; 3 a second as the limit.
- No rule, score, mode or unlock changes. No new strings.
- `test/itch.cjs`: a new part `--says` (12 checks) hands a run the sim's own events with the announcer off and reads the HUD: the pop from ×3 and not ×2, the cold flash, the three banners, the red edge, the last life, and all of it still under REDUCE MOTION. `__toko.event(e)` is the hook it uses.
- `test/smoke.mjs`: the hero nobody steers is kept from dying until the run is held still for the look checks. Since v169 one scenario or another failed in a full run and passed alone; v177's print showed the page at `state "over"` with the hero dead each time. Whether this ends it is for the next full runs to show.
- Not heard and not felt: this round has no sound in it. Not seen on a real phone.
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- The hub note and `hub/versions.json` at 180.
- Cache tokens `?v=179` → `?v=180`; HUD label → `2.0 · v180`

---

## Archive

One line per version; the full entries are in git history (`git log -p VERSIONS.md`).

- **v179** (2026-12-18) — RECORDS has a CALENDAR: a month to a page, a grade on every day played
- **v178** (2026-12-18) — TODAY'S ROOM's share line shows the week so far: seven squares, one a day
- **v177** (2026-12-18) — The mouse is a crosshair in a run; the itch.io kit rebuilt at v177 (the file, the pictures, the GIF)
- **v176** (2026-12-18) — On a big screen everything written is drawn larger: the HUD, the banners, the menus
- **v175** (2026-12-18) — In Finnish and Japanese a run's banners are in the language too: a boss's acts, SWARM, HEAVY
- **v174** (2026-12-18) — Three dots while the game loads, where there was a dark page
- **v173** (2026-12-18) — The menus answer: a tick when the ring moves, a note for a button pressed and for back
- **v172** (2026-12-18) — The arrows go where the eye goes: in two columns RIGHT of ARCADE is CAMPAIGN; one focus ring; a held pad direction repeats
- **v171** (2026-12-18) — The controls shown are the ones in your hands: a desktop's title and SETTINGS speak of keys, not thumbs
- **v170** (2026-12-18) — TODAY and the week's cards read whole, and a gel's picture no longer faults when its card changes size
- **v169** (2026-12-18) — In itch.io's frame: the keys and the wheel stay in the game, and a click outside pauses
- **v168** (2026-12-18) — Every menu whole on a short screen: itch.io's frame, a laptop's window, a phone held sideways
- **v167** (2026-12-06) — THIS WEEK: five rooms on three hits, ending on a boss
- **v166** (2026-12-06) — TODAY: the day's run and the day's room
- **v165** (2026-12-01) — A browser that can draw neither way is told so
- **v164** (2026-12-01) — Room 12 asks for what it pays: lead the drift, and let the current bring them
- **v163** (2026-11-23) — Every arcade world has its own enemies
- **v162** (2026-11-22) — Room 1 eases; ARCADE's worlds 7–9 change shape at world 6's pressure
- **v161** (2026-11-22) — Room 20's hunt can end early; the bots hit an endurance boss to cut its clock and hold room 22's middle
- **v160** (2026-11-21) — An endurance room is graded on its score, the time cut off its boss's clock and the hits taken; room 1 asks for no strategy; room 3 puts its shooters first
- **v159** (2026-11-21) — The campaign's boss rooms fight as their kind, and the bots read a boss's window
- **v158** (2026-11-20) — The first boss eased back, and fair spawns in ARCADE
- **v157** (2026-11-19) — Bosses by turns (an ENDURANCE boss you outlast, then a STRATEGIC boss you read), fair spawns in the campaign, and portrait tested as fully as landscape
- **v156** (2026-11-19) — A player's pause menu and settings list, a start menu in one style, sticks that follow the thumb, and the owner's recorded intro
- **v155** (2026-11-18) — A room's RETRY is under the heading, and the result says how far the next grade was
- **v154** (2026-11-15) — Bosses fight in three phases, each a little longer, and die slowly; WORLD CLEAR moves to a side card; a testers' unlock (?unlock=all, ?room=N)
- **v153** (2026-11-12) — A campaign room can wear any world: the shaped and moving rooms take the neon grid, and the sewer and the core are in the campaign
- **v152** (2026-11-12) — The sewer's stream runs in a gentle trench: shallow, rounded, level water in the bottom of it
- **v151** (2026-11-12) — REDUCE MOTION reaches the floors: the core's beat and the boiler's flare are held back when it is on
- **v150** (2026-11-12) — The deep is alive and lit from above — shoals, jellyfish, crabs, shafts of the surface's light; the core's heart drives its machine, every beat a kick
- **v149** (2026-11-11) — The boiler room stokes — fire in pits under the grates, blown on a beat, steam off the floor, engines turning; the ice keeps the trails of what slides over it, under more snow
- **v148** (2026-11-11) — The river's lily pads stay where they grow; the sewer's chute is a half-pipe with the stream swinging in it; leaves afloat in the cistern
- **v147** (2026-11-11) — The core's deck is glass, and the machine is under it: a great rotor turning over a heart that beats
- **v146** (2026-11-11) — The river's water is simulated too, and flows; its fish are of three kinds. The deep is under water: light from the surface, a ray's shadow going over, plankton lit where the water is stirred
- **v145** (2026-11-11) — The sewer's stream runs in a chute, the boiler room is a dark machine hall with square decks, and the ice is broken unevenly under more snow
- **v144** (2026-11-11) — The cistern's water is water: a wave simulation the fight stands in. And the cistern is dark, with the sewer's water falling into it
- **v143** (2026-11-11) — The water answers the hero: rings go out from it in the cistern, and the river breaks round it and trails a wake
- **v142** (2026-11-11) — The campaign's rooms wear the new floors properly: leaves, chips and puddles to the room's own size, and a shaped room's floor cut to its shape
- **v141** (2026-11-10) — Chips of broken ice lie on the sheet, and they skitter: a kick sends one a long way, off the banks and the blocks — and into a hole, and gone
- **v140** (2026-11-10) — The floors of worlds 3 to 9, past their concepts: no two flagstones, slabs or plates alike — and fish in the river, snow drifted over the ice, starfish on the seabed, light running through the core's deck
- **v139** (2026-11-10) — A hole in the ice is broken through, not bored; and the blockers of worlds 3 to 9 belong to their floors — a rock is a mound, and everything stands in what gathers round it
- **v138** (2026-11-10) — World 2 to the owner's concept, and past it: an old slab, worn curb stones, a puddle with the sky in it, and fallen leaves that are really there
- **v137** (2026-11-10) — The blockers block out the floor: rounded islands and footprints of each world's own material, and pits
- **v136** (2026-11-10) — HARDCADE's BERG lunges at you, and lunges again
- **v135** (2026-11-10) — The campaign's C lines where a beginner reaches them: 26 lowered, nothing raised
- **v134** (2026-11-10) — A heart room started again shows its heart whole
- **v133** (2026-11-10) — The film builds its shaders before it starts, behind black, and plays without a hitch
- **v132** (2026-11-09) — Every shadow grows out of its body — as wide as the body where it leaves it, darkest at the foot — and the domes stand on the widest of themselves
- **v131** (2026-11-09) — The bodies sit on the ground — flatter domes, a shade where each one meets the slab, its shadow from its foot — and the opening film is the one it was, in the owner's letters, smooth, and shows nothing of a later world
- **v130** (2026-11-09) — The opening logo says the owner's words in the owner's letters: Toko, Midori and Games as their original sets them — and "drop" made of the same letters
- **v129** (2026-11-09) — The trees' shade is cast from trees — trunk, limbs and leaves, sun coming through — and a gel carries its motion: its top lags when it is pushed and swings back when it stops
- **v128** (2026-11-09) — The driveway at golden hour: the sun glints in every gel, the shadows run long and the trees' shade falls across the slab — and the goo splashes as jelly
- **v127** (2026-11-09) — The title after a run is the title again: nothing of the run is drawn under it — and the progress trailer re-cut without its glitches
- **v126** (2026-11-09) — The run's own end made safe: nothing hurts you under WORLD CLEAR, a run decided on a step stays decided, and the ★ chip lights for the pickup alone
- **v125** (2026-11-09) — The run's flow declared: one table owns what entering and leaving each state does, and eleven ways out that went wrong now go right
- **v124** (2026-11-09) — 1.x's dash is back: lift the right thumb and it dashes, where you walk, 1.x's length — and it passes through, as 1.x's did
- **v123** (2026-11-08) — World 1 alone in the void: the grid round it gone, lines of neon running round it, every body a light, the grid sharper
- **v122** (2026-11-07) — A sound pass, standing in for the owner's ears: the game 4 dB louder on a phone, and the boiler's song brought up to the others
- **v121** (2026-11-07) — A screenshot pass, standing in for the owner's eye: every screen and world shot on a phone and read, and what it found fixed
- **v120** (2026-11-06) — The lines pass: eight lines drawn again by the bots that read the warning, PACK ICE a little harder for a beginner, and the campaign's ending previewed
- **v119** (2026-11-06) — Clips for the itch page: the real game, filmed frame by frame, played by the look-ahead bot, under its own music
- **v118** (2026-11-06) — DAILY: one run a day, the same waves for everyone — its own best and tries, and a line to share
- **v117** (2026-11-04) — Every level played by bots: corpse fire now passes through a heart (on HARD, CLOT could not be won), and the bots read the warning lines a person reads
- **v116** (2026-11-04) — A phone pass: no shader is built mid-fight any more for a body, a trail, a tag or a ghost — one compiled graph a kind of thing, and the rest compiled on the title
- **v115** (2026-11-03) — The floor teaches its own attacks: STEP OUT! over a giant gathering for its slam, CLEAR THE LANE! by a sewer ram's lit lane — until you have once got out in time
- **v114** (2026-11-03) — Bullet sponges you can see soaking it up: a big body sheds goo where it is hit, and wears down as its life goes (owner: "anything that pushes the gelatin look and behavior is great for enemies")
- **v113** (2026-11-03) — Polish: the ice reads as ice, the cistern's broken columns as broken stone, and the columns cost less to draw
- **v112** (2026-11-03) — The giant's slam: a giant's own attack, told and bullet-free (owner: "a bit less shooting and more unique patterns")
- **v111** (2026-11-03) — The driveway's ball: something rolls across the second world too (owner: "We need some dynamic elements")
- **v110** (2026-11-03) — The floor moves: the sewer's rams punch out of its walls, the ice's blocks drift (owner: "We need some dynamic elements")
- **v109** (2026-11-03) — A world's boss comes in under its own name, and a world ends on a beat (owner: "I finished world 1 quite abruptly.. was there a boss or what was the trigger?")
- **v108** (2026-11-03) — The floor's own shape: things stand in every later world's floor, and they block (owner: "arcade arena shapes are boring. We need some dynamic elements")
- **v107** (2026-11-03) — The gate family: five more gates, and every gate redrawn (owner: "The gates are a good base concept but we need more similar ones … Gates get boring fast and look boring")
- **v106** (2026-11-03) — The enemy pool, step two: formations — bodies that come as one unit (owner: "more unique patterns and synergies")
- **v105** (2026-11-03) — The enemy pool, step one: every body a size from 1 to 5, giants in their own colour, tanks a dash cannot kill, and less shooting (owner: "Essential more enemies in a pool maybe each on a size scale 1-5. Or different color giants" and "more tank and bullet sponge, a bit less shooting")
- **v104** (2026-11-02) — A slight zoom-in, and light instead of glow (owner: "We need a slight zoom in and more HD graphics and light. No cheap effects like glow")
- **v103** (2026-11-02) — HARDCADE's corpse fire warns first and aims where you stood (owner: "Revenge bullets on Hardcade ... needs certain predictability to stay fair")
- **v102** (2026-11-02) — Less paint, more goo (owner: "There is too much splatter paint left over visually, but not enough goo vfx")
- **v101** (2026-11-02) — An art pass on every world (owner: "Can you do a upgrade pass on all level art?"): the boiler, the sewer, the deep and the core to their approved pictures
- **v100** (2026-11-01) — The ice to its approved picture: fractured, between banks of ice raised round the floor and cut straight down at it — and the snowfield into the day's haze
- **v99** (2026-11-01) — The river to its approved picture: a pebble bed in the shallows with the caustic web on it, the sun glittering off the ripples, a shore that wanders
- **v98** (2026-11-01) — The cistern's light through the roof: shafts falling onto a warm patch of daylight, dust turning in them
- **v97** (2026-11-01) — The cistern to its approved picture: clear water over pale slabs, and a web of caustic light on them
- **v96** (2026-11-01) — The hero's eyes from the owner's style sheet: a big highlight above, a small dot below
- **v95** (2026-11-01) — The river and the ice in daylight, to the owner's approved pictures (the concept handoff)
- **v94** (2026-11-01) — LENS: TILT-SHIFT in OPTIONS — the run as a miniature, sharp where you play (owner: "look into the tilt-shift look, detailed central area, maybe it works with small objects too if there are enough details")
- **v93** (2026-11-01) — The worlds' own light: each floor lit by what stands in it, and every shadow thrown by the sun (owner: "better lights. Actual things that make sense, not just some random stuff")
- **v92** (2026-10-31) — STYLE: PHYSICAL, CEL-SHADED or WATERCOLOR (owner: "Do you have the 3 visual options, watercolor, cell shaded, physical 3d?"; "Test the 'splatter' in multiple styles, as now it's the most washed out watercolor look")
- **v91** (2026-10-31) — Flick to dash at 1.x parity (owner: "get flick to dash to 1.x parity")
- **v90** (2026-10-31) — The squeeze: a body pressed from both sides squashes (v82 summed the pushes as one vector, and opposite pushes cancelled)
- **v89** (2026-10-31) — The title: the icon's logo, and ARCADE, the HARD switch and CAMPAIGN in a stack
- **v88** (2026-10-31) — The glow is out
- **v87** (2026-10-31) — RECORDS: one page in OPTIONS with your bests, your campaigns and your last runs
- **v86** (2026-10-31) — CONTROLS and AUTO QUALITY in OPTIONS: left-handed, the stick's size, the dead zone, and a picture that steps down on a slow phone
- **v85** (2026-10-31) — START AT A REACHED WORLD: the title offers any world a run has reached, and a run from there keeps its scores apart
- **v84** (2026-10-31) — Spray and tracks: a body running or dashing through a pool throws it out of its foot, and a foot that stood in goo leaves tracks
- **v83** (2026-10-31) — Chunks that behave: a strand off the burst, a bounce and a jiggle where they land, and a melt into the puddle
- **v82** (2026-10-31) — Contact squash: a gel flattens where it presses on another, on a wall or on the hero, and bulges at its sides
- **v81** (2026-10-31) — Goo up the walls: splatter that meets the rail clings to it, runs down and dries there
- **v80** (2026-10-31) — CONTINUE: a run is kept at each world's door, and the title takes it up again
- **v79** (2026-10-31) — GLOW in OPTIONS, off by default: bright things bleed light
- **v78** (2026-10-31) — The waters differ: puddles on the sewer's flagstones and oil under the boiler's pipes, a murky channel, a river that flows; only the cistern keeps its sheet of water
- **v77** (2026-10-31) — World particles: embers over the boilers, snow on the ice, dust in the sewer's sun shafts, motes in the cistern's lamps, fireflies over the river, marine snow in the deep
- **v76** (2026-10-31) — Caustics under every gel, and the dash's ghosts lit at the rim and leaving light on the floor
- **v75** (2026-10-31) — Each world lit in its own light
- **v74** (2026-10-31) — Shaders compiled where nobody is looking: a world's set under the dark of the world change, every species and the challenge pieces on the title; the river's pads at rest in a new place
- **v73** (2026-10-31) — The campaign's rooms wear the worlds: each campaign world in the look of the arcade world its rule comes from
- **v72** (2026-10-31) — Worlds 5 to 9 built as places: the boiler room, the river, the ice, the deep and the core, each from a brief of its own
- **v71** (2026-10-31) — World 4, the cistern: stone columns standing in dark water, lamps at their feet, column stumps and drip rings on the floor
- **v70** (2026-10-31) — World 3, the sewer, built to its brief: wall pieces, corner piers, framed gates, pipe mouths, sunlight through the grates
- **v69** (2026-10-31) — The death screen always says what got you
- **v68** (2026-10-31) — World 2 costs less to draw
- **v67** (2026-10-31) — YELA tumbles on the diagonals too (owner)
- **v66** (2026-10-31) — World 2 in summer daylight, its curb taller than the hero (owner)
- **v65** (2026-10-30) — World 2 built to the owner's curb and lawn sheet: curb pieces, corners, rounded ends, grass tufts, cracks, the storm drain
- **v64** (2026-10-30) — PLAY RECORD copies inside itch's frame too
- **v63** (2026-10-30) — PLAY RECORD measures the phone: every room and run says how the phone ran it, and how the flicks read
- **v62** (2026-10-29) — HARDCADE gives a life back at every world's door, up to three
- **v61** (2026-10-29) — PLAY RECORD: every room and run you play is kept on your phone, and one tap copies it to send
- **v60** (2026-10-29) — WHITE HEAT: in two rooms the multiplier climbs past ×8 to ×16; THE BRAID banks; and every campaign world has a room with a mutator
- **v59** (2026-10-29) — The arcade's curve, on purpose: each world measured by eight bots that play eight ways, walking in with the pod and DASH level a run carries; the ice's floe off its swarm wave, a moving floor that closes in instead of snapping, and a breather at every world's door
- **v58** (2026-10-28) — Music: a song for every world and the title, layered by your HEAT, with boss sections, rule cues and stings; the effects no longer clip when they pile up
- **v57** (2026-10-28) — Ten rooms retuned into their difficulty bands: all 36 now sit where their difficulty says, measured by v56's bots
- **v56** (2026-10-28) — Every grade line redrawn by bots that play like people: S holds, A/B/C ask about a tenth more, HARD PAIN's FORGE is fixed
- **v55** (2026-10-27) — HARDCADE is harder, and a bot that looks ahead shows the arcade can be finished
- **v54** (2026-10-27) — The campaign has an ending and a crown for an all-S world; the arcade ramps gentler and gives lives back between worlds
- **v53** (2026-10-27) — HEAT holds through a lull, and the kill that empties the floor heats a level: the arcade shows HEAT from its first waves
- **v52** (2026-10-27) — HEAT you can see and hear, its own best scores, and S lines set by a bot that plays for it
- **v51** (2026-10-27) — HEAT: one multiplier for the whole game, paid for risk; campaign rooms graded on their score; and room clocks from 20 s to 100 s
- **v50** (2026-10-27) — The title is two big buttons, ARCADE and CAMPAIGN, with a small HARD switch between them and a small MENU below; HARD makes them HARDCADE and HARD PAIN, and the screen goes red
- **v49** (2026-10-26) — The HARD CAMPAIGN: the title's HARD switch turns the thirty-six rooms into their hard versions, where every corpse fires back, on their own grades and their own route
- **v48** (2026-10-25) — A phone held upright shows floor to the bottom of the screen in every world, the ice's cracks sit under the fight instead of over it, and DASH THROUGH! tags one gate rather than all of them
- **v47** (2026-10-25) — Thirteen more campaign rooms tuned until the floor is never empty for long and a sharp player clearly beats a rough one; the campaign re-measured and re-ordered
- **v46** (2026-10-25) — The campaign is thirty-six rooms: the six that scored under 7 rebuilt from nothing, six new ones, and every world walked from its easiest room to its hardest as the bot measured them
- **v45** (2026-10-24) — Every arcade world ends on a boss of its own: CURB KING, MAW, BLISTER, KETTLE, PIKE, BERG and ANGLER between the TWIN PRISMS and OMEGA
- **v44** (2026-10-24) — Three arcade worlds have a wave whose floor moves: the river's banks breathe, the ice breaks into a drifting floe, the core splits into two discs going round each other
- **v43** (2026-10-24) — Portrait levels are bigger on the phone, and every world has something round its floor: a ground that fades into the dark, a glowing edge, and its own things standing along the sides
- **v42** (2026-10-24) — Arcade boss waves are fought like the campaign's boss rooms: the boss's health on screen, a clock and a grade, and the wave over when the boss is down
- **v41** (2026-10-24) — The game loads on the live site again: `_base.js` is `base.js`, because GitHub Pages leaves out every file whose name starts with "_"
- **v40** (2026-10-24) — A file that drops on the way no longer stops the game: the page checks every file and loads itself again
- **v39** (2026-10-24) — The intro plays every time a run starts from the title, and never on a retry
- **v38** (2026-10-24) — The start screen is ARCADE with HARD beside it, CAMPAIGN and MENU, and a MENU button stays at the top right while you play
- **v37** (2026-10-24) — Each arcade world asks its own challenge, three of them close their walls in for it, and the banners move off the fight
- **v36** (2026-10-24) — The arcade's challenge waves: what the campaign teaches, the arcade asks
- **v35** (2026-10-24) — The strategy curve: every room names the skills it asks for, and the rooms climb in measured steps
- **v34** (2026-10-24) — Grades you can read: the HUD says which grade you are on course for, the results put your number against the lines, and an F says why
- **v33** (2026-10-24) — The campaign is a grid of thirty tiles, and every room has a card with START
- **v32** (2026-10-24) — A game that fails to load says which file failed and why, and tries once more
- **v31** (2026-10-23) — THE CAMPAIGN, rebuilt: thirty rooms, thirty challenges, each with its chart, graded on tiers set by bot play
- **v30** (2026-10-23) — The campaign's framework: a room is a goal and its mods (CAMPAIGN_PLAN.md)
- **v29** (2026-10-23) — Worlds 4-9 each have a gel of their own
- **v28** (2026-10-23) — Worlds 4-9 each have a floor of their own
- **v27** (2026-10-23) — Arcade becomes nine worlds and can be won; the title is ARCADE with a HARD switch, and the campaign
- **v26** (2026-10-23) — The campaign's six worlds wear their own floors and play by their one rule each, as in 1.x
- **v25** (2026-10-23) — THE CAMPAIGN, from 1.x: eighteen rooms in six worlds, each with its own clock and goal, graded S to F
- **v24** (2026-10-23) — 1.x's settings in OPTIONS: LANGUAGE, VOLUME, the announcer with its own volume, and REDUCE MOTION
- **v23** (2026-10-23) — OPTIONS, like 1.x: the title keeps the modes, every switch moves to one page, and the pause menu and the death screen open it too
- **v22** (2026-10-23) — Each new world has its own gel (HOPPA hops the driveway, WORMA swims under the sewer), and WORLDS · NEON on the title swaps in abstract floors
- **v21** (2026-10-23) — Splatter: kills throw real goo that pools, smears and dries on the floor — on by default, SPLATTER on the title turns it off
- **v20** (2026-10-23) — SURVIVAL is back, and its floor changes size as you play
- **v19** (2026-10-23) — Worlds: the grid goes down a vortex to the driveway, the driveway down a drain to the sewer
- **v18** (2026-10-23) — The flick dash; the arena bigger and the right way round
- **v17** (2026-10-23) — Gates, pickups and the DASH pod; enemies dangerous on arrival; SDF gels on the title
- **v16** (2026-10-22) — The start intro, behind an INTRO button beside ARCADE
- **v15** (2026-10-22) — DRAPER and CLOAKER: all 27 of 1.x's gel types are in
- **v14** (2026-10-22) — The arena's light: shots and blasts light the floor, bodies cast shadows
- **v13** (2026-10-22) — Arcade juice: bullets glow, hits spark, kills flash and ring
- **v12** (2026-10-22) — PURP, PYRA, BOTFLY and BULWARK, and SLUG, REDD and SHEPHERD held to 1.x again
- **v11** (2026-10-22) — Jelly that dents when hit, and big gels die sliced in two
- **v10** (2026-10-22) — The first graphics pass: the gels are jelly now
- **v9** (2026-10-22) — Four more of 1.x's roster, and every earlier port held to 1.x
- **v8** (2026-10-22) — The bosses: OMEGA, the TWIN PRISMS and the WARDEN, as 1.x had them
- **v7** (2026-10-22) — A third dash on test: CUT goes through and hurts
- **v6** (2026-10-22) — The PUSH dash on test beside 1.x's, and tougher gels to push around
- **v5** (2026-10-21) — 1.x's rules underneath: a species module each, 1.x's crowd, score, hits and HARDCADE
- **v4** (2026-10-20) — 1.x's gelatin, on 1.x's floor, in 1.x's units — and ARCADE / HARDCADE / SURVIVAL
- **v3** (2026-10-19) — A game: twin sticks, six species, the night, HARDIVAL — playable from the menu
- **v2** (2026-10-19) — The slab fills the screen; the garage, lawns and street sit at its edges
- **v1** (2026-10-19) — M0: repo and rules — a blank night driveway with the version on screen
