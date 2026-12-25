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

## v199 — 2026-12-25
**A boss at the end of every world, and an ending: the campaign is 39 rooms**
- **Every campaign world now ends on its boss**, and no two worlds share one: CURB KING, PIKE, BLISTER, ANGLER, BERG, KETTLE. Three rooms are new: KERB (move late, then hit), WEIR (let the pike hit the wall) and LANCE (three bubbles to break, each just after a line). THE DEEP END, PACK ICE and BOIL OVER moved to the end of their worlds.
- **THE CORE stands alone, last.** Six stages, each under another world's rule; then the floor clears and OMEGA lands. You win by beating it, not by lasting the clock.
- **The campaign has an ending.** OMEGA comes apart, and every world's jelly runs out of it across the floor in its own colour while the camera draws back. Then the tally, the credit, and the way on to HARD PAIN. About ten seconds, every time THE CORE is cleared; one press skips it. REDUCE MOTION gets a short one with the camera still.
- **A boss does not hold the door for ever.** After five F's on a world's last room the next world opens anyway, with NEXT beside RETRY. The boss stays ungraded and nothing gets easier. (Owner, 25 Dec: "Go".)
- **A hit costs in every boss room:** 15% of what the room paid, each. Until now only the rooms on a boss's clock did, so a run that scraped through scored the same as a clean one. The card says what the seconds left and the hits came to.
- BOIL OVER's KETTLE vents shorter and rages with three jets, not four: no weak run had ever got through it, and it now holds a door. PACK ICE has two SKATA in it. New grade lines in the eight boss rooms, normal and HARD, played 24 times by each bot, both ways up.
- **Nothing you had is lost.** Every grade, every open room and every crown is kept, on both routes; `test/campaign.mjs` checks it with four old saves.
- **The grid** has seven worlds of different lengths. A boss's tile shows its shape. A phone held upright gets four large tiles a line and scrolls, opened at the room that is next; held sideways it still shows whole.
- The weeks from 21 December that end on one of the changed rooms were played and measured again (`levels/weekly.json`).
- `test/ending.mjs`; the door, the ending and the end screen in `test/itch.cjs`. `scripts/campaign-rooms.py` is retired: it would have written the old rooms back.
- Cache tokens `?v=198` → `?v=199`; HUD label → `2.0 · v199`

---

## v198 — 2026-12-25
**HISTORY OF TWIN-STICK: fourteen years to watch, or take over**
- **A new row on the title.** Thirteen real games, 1982 to 2017, each played by the drop in that game's own look: Robotron: 2084, Gauntlet, Ikari Warriors, Smash TV, Loaded, Tapan Kaikki 3, Crimsonland, Geometry Wars: Retro Evolved, Super Stardust HD, The Binding of Isaac, Hotline Miami, Enter the Gungeon, Nex Machina. (Owner, 24 Dec: "the games are real and this is an interactive homage reel"; 25 Dec: "a short mode and a demo for td2 0".)
- **It plays itself**, twelve seconds a year, about three minutes in all. Touch it, move a stick or press WASD and you are playing, right there, to the end of that stop. Let go for six seconds and it plays on. The arrows, the d-pad or ‹ › pick the year.
- **Every stop has something to pick up**, and one thing of 2.0's in it: bodies that are really cut. Eight stops are redrawn since the sketch (owner, 25 Dec: "Some games still need better visuals and upgrades").
- **2007 is not the Earth.** A dark, cratered planet under a shield whose net lights up where a rock lands or breaks, against red space. (Owner, 25 Dec: not "as earth like, closer to orginal".)
- **2026 is this game.** THE DRIVEWAY's boss wave plays itself for 24 seconds behind one line: press anything and your own ARCADE run starts. Leave it and the title comes back.
- **It cannot touch your saves.** No grade, no best, nothing kept, and a hit ends nothing. The real games are named; none of their pictures, music, logos or characters are used.
- On a phone held upright, each old game fills the width in its own screen's shape. English, Finnish and Japanese; keys, thumbs and pad; LEFT-HANDED and REDUCE MOTION hold in it. The songs under it are the game's own.
- The title fits its window with every row it can have (START AT and CONTINUE both): its logo gives way. With both it used to scroll on a laptop.
- It is its own small game in `js/history/`, loaded only when its row is pressed (0.5 MB, of which 0.2 MB is the gels' picture). ARCADE, the campaign and the days are untouched.
- `test/history.cjs`: every stop played through by its bot, the whole flow, and three phones.
- `TUNING.history` holds the last stop's world, gun and seconds.
- Cache tokens `?v=197` → `?v=198`; HUD label → `2.0 · v198`

---

## v197 — 2026-12-24
**Waves with a shape, from every side**
- **FLOOD.** One small kind pours in along a whole wall, and then it is quiet.
- **PINCER.** Two packs land on opposite walls at the same time.
- **LINE.** Three or four shooters of one kind stand ranked along a wall, a few small ones in front.
- **World 1 teaches them one at a time**, on waves 3, 4 and 6. Past it a world draws one on most of its waves, never the same one twice running, and a shaped wave holds three kinds at most, so you can read it. (Owner, 22 Dec: "Enemy waves and designs aren't all working"; 23 Dec: small bodies in clear shapes first, tougher giants tried after.)
- **Waves come from every side.** Measured over 368 waves, 301 used to open on the right. Now each wall gets about a quarter.
- **The floor is empty less often.** The time with two bodies or fewer up is down from 55% to 43% of a run. It is about as hard as before: an average bot is hit 0.49 times a wave, against 0.45 in v195.
- **Four gels act sooner in ARCADE.** STEAMA vents within two seconds, SKATA lines up on you every second bounce, GLOWA bites from further out, and PURP's brood stops at eight. The campaign's rooms, and so their grades, are as they were.
- **The river is ink blue down the middle and the deep is blue.** The gels, the shots and the hero stand out from them. The deep's fish are fewer and fainter; they were the size of its shots.
- **TODAY and THIS WEEK are filled in to the end of 2027.** Every room was played by the bots first, as before.
- ARCADE bests carry on from v196, which started them again earlier today.
- `TUNING.waves.shapes.on: false` plays the old waves.
- Cache tokens `?v=196` → `?v=197`; HUD label → `2.0 · v197`

---

## v196 — 2026-12-24
**Weapons that play differently, and floors that let you see**
- **LASER goes through.** One shot hits every body in its line, once each, for 2. A plate, a bubble or a pillar still stops it. It used to be the bare gun in red.
- **BURST thumps, then waits.** Seven rounds come out almost together, then there is a gap. Before, its rounds were spaced so evenly it felt like the gun.
- **SHOTGUN is slow, heavy and short.** Seven pellets of 2, in a tighter fan, gone 10 m out. Get close.
- **SPREAD, RAPID and the bare gun are as they were.** Measured with a bot holding each one for a whole world, the five now stand closer together; LASER was the weakest and is no longer.
- **A third pod of the weapon in your hands keeps its second level** and pays points. It used to drop you back to level 1, as in 1.x. A shot moth drops a pod 35% of the time, not 55%, so you keep a weapon longer.
- **ARCADE and HARDCADE bests start again** (owner, 23 Dec: old bests stay in RECORDS as from before the change). The old ones are listed there, marked "before v196". The campaign's rooms hand out no weapons, so its grades are untouched.
- **The ice is darker in the middle.** The snow lies banked along the rail, and you, the gels and the shots stand out from the sheet. The core's grid, pads and machine are dimmer than the smallest shot.
- `TUNING.hero.weaponsNew: false` plays the old weapons and `TUNING.calmFloors.on: false` shows the old floors.
- Cache tokens `?v=195` → `?v=196`; HUD label → `2.0 · v196`

---

## v195 — 2026-12-24
**Everything tells itself apart: your weapon, the wall, the clear and the gels**
- **Each weapon is its own to the eye, the ear and the jelly** (owner, 23 Dec: "Weapons need more ideas and rebalancing"). LASER is a long needle that drills straight bores, SHOTGUN fat pellets with wide craters, BURST three slugs down one hole, RAPID small caps that stitch a line, SPREAD a fan of drops. Each has its own sound and its own pop at the muzzle. All of yours have a pale mint nose, and a gel's shot is a round ball, so the two never mix. What they do is unchanged; that comes next.
- **When the walls come in, you see which wall stops you.** A dashed line shows where they are going, and fills in. Then the edge that stops you wears the world's own rail (the cistern's stone, the boiler's hazard band), the floor beyond it drops away, and the old rail goes dark. It used to stay the brightest line on the screen. The same for a world's floor that moves and a campaign room's.
- **Clearing a campaign room is a moment.** What is still standing bursts, nearest first. The grade is stamped on a splat of goo, bigger and with more notes the better it is, beside your score, the points to the next grade and what is new. NEXT is lit from the first frame, and the room you won stays in view.
- **A run that died with points for a C or better says so.** The grade is still an F.
- **No two gels share a colour.** CLOAKER, WARDEN, SHEPHERD, MAGNA, WORMA, BOTFLY, PYRA and SLUDGE moved off the colours they shared. SKATA has a dark heart, GLOWA a pale belly and SALMA a stripe, small ones too.
- A key or a stick still held from the fight no longer presses anything on a result.
- For us: the play record keeps how long each weapon was held and the hits taken with it; `scripts/probe.mjs` measures what a wave is like to stand in, for the waves to come; the bots read the game's own tuning; the cache-token check covers the tests and the scripts.
- No rule, score, balance number or saved grade changed.

## v194 — 2026-12-23
**Every big jelly is its own kind, and comes apart its own way**
- **Lit as gelatin is** (owner, 23 Dec: "It could be actual physical rendering"). In a big jelly, light is followed through the flesh that is really there: it bends going in, takes the gel's colour the deeper it goes, scatters, and shows the floor behind, bent. A hole lets light in. The painted shading is gone from big bodies (`js/render/clear.js`).
- **Something is set in each** ("more variations make it better"): cherries in REDD, grapes in PURP, an orange's slices in ORANGE, air in YELA, layers in HOPPA, FANNER, GLOBBO and MIRRA, what it splits into in SPLITTA, bubbles in BUBBLA, a fire in STEAMA and KETTLE, cracks in SKATA's and BERG's ice, a lit heart in GLOWA and WARDEN, iron in MAGNA, a marbling in SLUDGE. Three arrangements of each. `TUNING.death.flesh.clear.kinds`.
- **It comes apart five ways** ("try cutting along the waist of the cube … cubes should not always split in the middle"): cut round the waist, so the lid tips off; a corner on a slope; a slab off one side; the lid in two; or, one time in seven, down the middle. Two thirds of your shots dig along the line it will break on, the rest scatter. A dash always takes the lid off. `death.flesh.breaks`.
- **A rolling cube takes its holes with it.** They used to jump back to where they were cut each time it landed, and a cube hit mid-roll was cut at its own level, not the floor's.
- **A hit shakes the jelly, not the whole model.** A cube lost half its height in one frame; the top now sinks about a tenth and rings for most of a second.
- **The sun shines through it.** In worlds with a low sun, a big jelly's shadow is stained with its colour. No world is so dark now that a big jelly turns to mud.
- STEAMA has an outline of its own: a brass valve on top.
- A phone that has already lowered its picture works the light out in fewer steps.
- Looks only: no rule, score, wave or health number changes. No new strings. Still code only, no picture or sound files: the light and everything inside the jellies is 14 KB (6 KB zipped).
- Reviewed before release, and mended: a big CLOAKER never faded; about one death in 25 lost a piece; with four or more big bodies one could be drawn for a frame with no flesh to light; the memory of melted pieces was never given back (since v190). The new shader and the insides are made on the title, not in the fight.
- Cost, on a desktop: four untouched big bodies take 2 ms a frame to wobble and light (nothing before v194), more once carved. How a phone copes is not known.
- Tests: new `bigjelly.mjs` (the real drawing code: 12 checks, each a fault the other gates let through); `flesh.mjs` (each way goes right through; the lid is on top; a hole goes round with the cube and comes home after four rolls); `place.mjs` samples more kills.
- Not yet played by a person, on a phone or on WebGPU. Small jellies keep the older shading.
- Cache tokens `?v=193` → `?v=194`; HUD label → `2.0 · v194`

---

## v193 — 2026-12-23
**Bosses come apart as you carved them**
- **A boss's death is its own flesh breaking** (owner, 22 Dec: "real breaks rather than random confetti"). For two seconds wide bites give way all round it, then the rest rips in two. The white flashing, the cracks of dark goo and the big flash of light are gone for it, and so is its danger ring. CURB KING, BLISTER, KETTLE, PIKE, BERG and THE ANGLER; MAW, OMEGA and the TWIN PRISMS have no single gel and die as they did. Switch: `TUNING.bossDeath.flesh.on`.
- **The results wait for it in a room as well.** A campaign, daily or weekly room cleared by its boss had 1.4 s before the results, and the death takes 2 s: they covered the end of it. (v181 mended this for ARCADE only.)
- **Your first minute has a big cube.** ARCADE's second wave always brings one big YELA, 18 shots deep. World 1 had a big body in one wave of four. It takes an ordinary body's place, and the bill for it is paid as for any big one.
- **A world's giant is one of its own**: HOPPA, SLUDGE, SPLITTA or BUBBLA, STEAMA, SKATA, GLOWA, MIRRA or MAGNA, where the wave holds one; on THE DRIVEWAY, the ice and the deep always. The river keeps a mix (a SALMA is too small to make a giant of).
- SALMA is a long drop, nose upstream, and MIRRA a wide pane. Both were a GLOBBO in another colour.
- Measured by bots: the first seven waves are no harder with the cube (0.42 → 0.45 hits a run, ±0.11), nor are the driveway (−0.12 ±0.12 hits), the ice (−0.31 ±0.32), the boiler (−0.08 ±0.17). The deep and the core rest on an earlier, smaller run (−0.03, +0.22).
- Tests: `worlds.mjs` (own giants; the cube in 60 runs of 60), `flesh.mjs` (a boss is in pieces, with a body left for the last rip).
- STEAMA still has no outline of its own. Not yet played by a person, on a phone or on WebGPU. No new strings.
- Cache tokens `?v=192` → `?v=193`; HUD label → `2.0 · v193`

---

## v192 — 2026-12-23
**The campaign is made of jelly, and its walls come down**
- Asked for (owner, 22 Dec: "Look into the enemies and the arenas. How can we tie all these features and feels in? … Make sure campaign mode reflects it and is balanced"). Room files, score lines and looks. ARCADE's waves, the scoring rules, modes and unlocks are unchanged.
- **Big jellies to carve, from room 1 on.** Twenty of the 36 rooms hold one (eight of the first twelve); before, the first big body stood in room 13 of 36. A room file can name a `size`, as ARCADE's waves do.
- **Every campaign world has its own gels**: HOPPA on THE SURFACE, SALMA in THE WELL, BUBBLA in THE VEIN, GLOWA in THE VOID, SKATA in THE FOAM, STEAMA in THE KILN. Four of the six had none. THE CORE's stages each bring back the gel of the world their rule is from.
- **Balance.** Rooms 18, 22 and 28-31 lose spare shooters: the weakest test player got through them in 0 to 5% of runs, four in a row. ONE BY ONE has a second beat (it was over in 4 s). THE DEEP END comes before ORBIT, and CRUCIBLE before BOIL OVER, so the climb has no cliff. THE ANGLER has 55 health there, not 40. Rooms 2-6 stay as gentle as they were.
- **S has to be earned where everybody got one**: HIGH GROUND and THE DEEP END gave an S to almost any run. (Corrected in v194: this entry named ORBIT too, and that was wrong. The average bot still gets an S in nine runs of ten there.) All 36 rooms' lines are measured again, normal and HARD, both ways up. Grades you already have stay. The days and weeks built on the edited rooms are measured again too; a few take another twist.
- **Jelly falls off the edge.** Where a floor is a shape, or has an open well, a piece or a half knocked past the edge tips over and drops out of sight. It used to lie on nothing.
- SKATA bounces off a round floor's rim (it slid along it), in the campaign and on ARCADE's ice floe.
- Big jellies keep their colour over the neon grid and in THE CORE, and a hole's inside is honey, not mud. A carved body that has come to rest costs nothing, and at most three are worked out a frame.
- Tests: `campaign.mjs` (big bodies arrive, and before the room ends; each world's own gel), `daily.mjs` (no day measured on a room as it used to be), `tear.mjs`, `flesh.mjs`, `skata.mjs`.
- Measured by bots only. Not yet played by a person, on a phone or on WebGPU. No new strings.
- Cache tokens `?v=191` → `?v=192`; HUD label → `2.0 · v192`

---

## v191 — 2026-12-22
**Torn jelly obeys the world it lies in**
- Asked for (owner, 22 Dec: "look into the enemies and the arenas. How can we tie all these features and feels in? It's an arcade game with modern heart"). A look only: no score, damage, health, wave, mode or unlock changes.
- **The floor's rule now moves the pieces too.** The hero and the living gels always felt it; what was cut out of them lay still. Pieces and halves drift with the river's current, are shoved out by the boiler's updraft, and slide on the ice.
- **Each world's jelly is its own**: on the **ice** it is frozen stiff, holds no threads, breaks in more pieces and skates; on the **boiler's** hot plates it goes limp and runs to a puddle at once; in the **deep** it hangs in the water and sinks slowly; in the **sewer** the threads are long and the puddles wide; the **cistern** and the **river** splash where a piece lands. THE CORE takes the jelly of whichever rule is on. A campaign room on the neon grid takes its rule's, so its world is felt there too.
- **The big ones keep their colour**: over the blue ice, in the boiler and in the deep a big gel went brown; more of its own colour shows from inside (no glow added).
- THE SLUDGE, the campaign's first boss, is cut by your shots like the other big cubes (it was 7 cm too small).
- A dead half gives way to the hero, so none lies over him.
- New: `render/place.js`, `TUNING.death.place` (`on: false` is v190's), `test/place.mjs` (28 checks).
- Not yet played by a person, on a phone or on WebGPU. No new strings.
- Cache tokens `?v=190` → `?v=191`; HUD label → `2.0 · v191`

---

## v190 — 2026-12-22
**Every shot punches a hole in the big jellies**
- Asked for (owner, 22 Dec: "test a bigger [jelly enemy] where smaller bullets really tear into the jelly flesh"; "think of a machine gun cutting into a block of butter, just making it a gelatin cube … actually physical deformation"). His word on the first try, whose shots ploughed the top open and whose dead slid, toppled or split: "none work. If I had to choose, 1 is ok"; "it should be a 3d cube with holes and chunks. Imagine what it would look like from a 3rd person cam. Then we need to simplify that to an isometric view"; the death about one second. A look only: no score, damage, health, wave, mode or unlock changes.
- **Every shot at a big body leaves a round, ragged hole in the face it hit** (the brutes, tanks and giants, and any gel over a metre round). The skin dents, tears, and the shot digs in; the body around and over the hole stays, so a cube stays a cube. Holes land all over the face and join where they meet. The insides are darker and wet, so a hole reads as a hole from the game's own camera. One shot in five takes a chunk off the top edge, which flies.
- **It moves as jelly**: a lattice of springs as strong as the flesh still between them, so it wobbles at each hit and is weaker where it is cut. It hangs together while it lives.
- **The last shot rips it in two through where it went in.** The halves flop over on their sides, bend, slap down and melt, in about a second.
- Not cut: the bamboo lobber (its segments pop off, as before), bodies made of several parts, and every small gel, which tears as in v189.
- New: `render/flesh.js` and `test/flesh.mjs` (44 checks: dent before cut, holes apart then joined, closed skins, nothing lost, parts at rest on the floor). `TUNING.death.flesh`; `on: false` is v189.
- Cost, on this machine: about 2 ms for a shot that cuts, 1.5 ms a frame while it wobbles, up to 20-30 ms once when a giant dies. Not measured on a phone.
- Not yet played by a person, on a phone or on WebGPU. No new strings.
- Cache tokens `?v=189` → `?v=190`; HUD label → `2.0 · v190`

---
## Archive

One line per version; the full entries are in git history (`git log -p VERSIONS.md`).

- **v189** (2026-12-22) — Kills that tear
- **v188** (2026-12-22) — A world's big swarms hold its own species
- **v187** (2026-12-22) — No dark rim on the ice, and no gel left standing white as a run ends
- **v186** (2026-12-21) — A tag over the floor stays whole on the screen
- **v185** (2026-12-21) — The lines a run says once are short, and wait their turn
- **v184** (2026-12-21) — The hero has a thin dark rim on the ice; GELS · SDF draws its bodies on the driveway again
- **v183** (2026-12-19) — The curtain's kind and the pod's name are said in the language played in
- **v182** (2026-12-18) — A world's rule is said the first time it is met; the d-pad walks; a run pauses and says so when the browser drops its graphics
- **v181** (2026-12-18) — A pad rumbles and its run pauses when it goes; the last boss dies whole before the results; the first ×2 says how heat works
- **v180** (2026-12-18) — A run says back what it was written to say: the × pops, LIFE BACK and BANKED show, the last life beats red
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
