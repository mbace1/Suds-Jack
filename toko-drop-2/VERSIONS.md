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

## v206 — 2026-12-29
**TODAY and THIS WEEK play all fifty rooms**
- **TODAY'S ROOM**, every day from 4 January to the end of 2027, drawn again from the 50-room campaign: 38 rooms in turn, and SLAB, SLEDGE, STRAYS, BULLRING, STOKERS, PLUGHOLE, PRESSURE, SPRINKLER, POINT BLANK and HIGH TIDE are among them, each with a twist it does not have in the campaign.
- **THIS WEEK**, every gauntlet from 4 January on, drawn the same way.
- The rules for keeping one are as they were: the average bot gets through at least half the time, both ways up, and the room's own strategy still pays. HIVE and IN ORDER are not in the days: no twist kept their strategy worth playing.
- On the ice, the score and the goal line stand on a dark plate like the banner's: amber on snow was hard to read.
- Days and weeks up to 3 January, and every grade and stamp already earned, are untouched.
- Cache tokens `?v=205` → `?v=206`; HUD label → `2.0 · v206`

---

## v205 — 2026-12-28
**The CHEESE WIRE, and the fiftieth room**
- **CHEESE WIRE** (`TUNING.hero.weapons.wire`): a taut wire flown broadside, 4.4 m wide, about one a second, reaching 9 m, so a row has to come close first. It goes on through everything it can cut, each body once, and a big jelly comes apart at the waist. A plate, an aura or armour stops the whole wire. LASER wants bodies one behind another; the wire wants them side by side. No pod drops it: it is a room's own weapon (`mods.weapon`), so ARCADE does not have it.
- From the third body one throw cuts, each pays 400 more (`campaign.points.row`), times your multiplier. The points float up off it and a string plucks, a step higher for each body more.
- Fixed: in a room without pick-ups on the floor, a floating number was wiped the moment it appeared (`render/pickups.js`).
- **SLAB** (THE FOAM, after BUBBLE BATH) is where you meet it: rows of big cubes, first level, then at a slant, then from both sides at once, then the widest right across the floor. It is down in the sewer, wet and dark, so the wire shows. Room 50 of 50.
- It looks and sounds like a wire: pale steel with a grip at each end, bowed as it flies, and a plucked note.
- The bots learned to wait for a row. ARCADE, saved grades and controls are unchanged.
- Tests: `test/challenge.mjs` 116 checks (the row, its ends, its pay); `test/shots.mjs` holds the wire as wide as it is drawn.
- Cache tokens `?v=204` → `?v=205`; HUD label → `2.0 · v205`

---

## v204 — 2026-12-28
**Carry and crash: three new campaign rooms, 49 in all**
- **CARRY**, a new goal (`sim/carry.js`):
  - **STRAYS** (THE VOID, after ORBIT): lost beads hop about in the dark. Touch one and it follows; lead ten home. A body on the tail, or a hit on you, knocks the last one loose where it is. Each one of a trip pays half as much again as the one before.
  - **SLEDGE** (THE FOAM, after BREATH): lean on a block of ice, let go, and it glides. Six pads in order. It stops bullets, yours too, and flattens small bodies at speed. Near a wall it is pressed back in, so there is always room to get behind it.
- **BULLRING** (THE KILN, after CRUCIBLE): TOROs of iron that nothing hurts until one charges into another. Both lie on their sides for 6 s, and are soft. Only in this room (`"mods": { "crash": true }`): ARCADE's TORO is unchanged.
- The bots learned to carry, push and bait. ARCADE, saved grades and controls are unchanged.
- Tests: `test/challenge.mjs` 113 checks (tail, pads, block, walls, crash, both ways up).
- Cache tokens `?v=203` → `?v=204`; HUD label → `2.0 · v204`

---

## v203 — 2026-12-28
**Six older rooms get a point of their own**
- **THREE RINGS** ends when its 14 shooters are down (it was: last 30 s). A hunt can name several kinds now (`"kinds"`).
- **HANDS UP** counts what the gates take: lead 16 into the beams, no gun, and a HOPPA joins from 14 s (it was: last 25 s). `{ "type": "lure", "by": "gates" }`.
- **THE BRAID** is a hunt: 20 SLUGs, and a cut one counts for both halves (it was: last 45 s).
- **PULSE**: three BAMBU lob onto what is left of the floor, and fewer walkers.
- **NEEDLE**: WORMA comes up under the route in place of half the HOPPA (a rough player gets through 25%, as before).
- **CROSSFIRE**: three of its curtains come from one side, not two (4% → 8% for a rough player; still the peak of its world).
- Days and weeks to come that hold one of the six were measured again. Saved grades stay; ARCADE and controls are unchanged.
- Tests: `test/challenge.mjs` 89 checks (a hunt for several kinds, a gate's kills).
- Cache tokens `?v=202` → `?v=203`; HUD label → `2.0 · v203`

---

## v202 — 2026-12-28
**The floor and the nests: four new campaign rooms, 46 in all, and two new goals**
- **DEMOLISH** (`sim/nests.js`): bodies that never move and pour out others until they are broken. They are carved like any big jelly. The ring under one fills toward its next pour; a grey ring is one still asleep, and it can be shot already.
  - **HIVE** (THE VEIN, after PULSE): four nests that wake one after another across the cistern, under the sweeping lines.
  - **STOKERS** (THE KILN, after BELLOWS): three furnaces in iron shutters, and BURST for everyone. Shut, nothing gets in, a dash neither. Nearly broken, one beats quicker; the last sticks open at half its health.
- **LURE** (`sim/traps.js`): only what the floor takes counts.
  - **PLUGHOLE** (THE WELL, before WEIR): a drain in the river swallows bodies and every bullet over it, yours too. It draws you to its lip and never hurts. Lead 28 across it.
  - **PRESSURE** (THE KILN, after FORGE): five steam grates. One goes amber from its middle out for 1.2 s, then blows, and it hurts you too. Lead 10 onto them.
- **FORGE** is a hunt for its six DRAPER now, with most of its shooters gone (surviving it was 8% for a rough player, now 38%). **BELLOWS** has fewer shooters (4% → 17%).
- The bots learned both goals; days and weeks to come that hold FORGE or BELLOWS were measured again. ARCADE, saved grades and controls are unchanged.
- Tests: `test/challenge.mjs` 84 checks (nests, shutters, the drain and the grate, both ways up).
- Cache tokens `?v=201` → `?v=202`; HUD label → `2.0 · v202`

---

## v201 — 2026-12-28
**One weapon each: three new campaign rooms, 42 in all**
- Some rooms now hand everyone the same weapon (`mods.weapon`). It is in hand from the first step; a hit cannot take it and a pod cannot change it, so a room's lines compare like with like. The card says which one.
- **SPRINKLER** (THE SURFACE, before KERB): SPREAD. Hold the middle ring 24 of 36 s while the circles close in, each thicker than the last.
- **POINT BLANK** (THE VOID, after ORBIT): SHOTGUN on a small floor, 120 down in 45 s, under COLD GUN: a shot that reaches nobody costs heat.
- **HIGH TIDE** (THE CORE's row, before THE CORE): RAPID against THE TIDE (`arena.tide`). The walls creep in all the time and everything put down pushes them back, a big body further. The score line shows how much floor is left.
- **ANVIL** is a LASER room now: three big STEAMA in a line, elites round them, clear the floor. It was a count of 14 with whatever weapon came.
- **CRUCIBLE** speeds up less with each step (0.24 → 0.18) and three of its six FANNER are YELA CUBE. No rough bot ever got through it; about one in twelve does now.
- The days and weeks to come that hold ANVIL or CRUCIBLE were measured again; two days changed their twist, because ANVIL has a rule of its own now.
- THE CORE's row on the grid holds two rooms. The bots learned to walk up to a SHOTGUN's reach and hold fire until then. ARCADE, saved grades and controls are unchanged.
- On a phone held sideways a room's card shows its six lines in two rows, so its name and START are in view together.
- Tests: `test/challenge.mjs` 61 checks (the weapon and the tide, both ways up).
- Cache tokens `?v=200` → `?v=201`; HUD label → `2.0 · v201`

---

## v200 — 2026-12-25
**OMEGA by name on the score line**
- With OMEGA down in THE CORE, the line under the menu button said GAUNTLET 7/6. It counts the six stages out of six and then says OMEGA. The room's card and its result name it too (GAUNTLET → OMEGA). Seen in the clip of v199; `test/itch.cjs` now reads that line.
- Cache tokens `?v=199` → `?v=200`; HUD label → `2.0 · v200`

---

## Archive

One line per version; the full entries are in git history (`git log -p VERSIONS.md`).

- **v199** (2026-12-25) — A boss at the end of every world, and an ending: the campaign is 39 rooms
- **v198** (2026-12-25) — HISTORY OF TWIN-STICK: fourteen years to watch, or take over
- **v197** (2026-12-24) — Waves with a shape, from every side
- **v196** (2026-12-24) — Weapons that play differently, and floors that let you see
- **v195** (2026-12-24) — Everything tells itself apart: your weapon, the wall, the clear and the gels
- **v194** (2026-12-23) — Every big jelly is its own kind, and comes apart its own way
- **v193** (2026-12-23) — Bosses come apart as you carved them
- **v192** (2026-12-23) — The campaign is made of jelly, and its walls come down
- **v191** (2026-12-22) — Torn jelly obeys the world it lies in
- **v190** (2026-12-22) — Every shot punches a hole in the big jellies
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
