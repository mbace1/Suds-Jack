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

## v179 — 2026-12-18
**RECORDS has a CALENDAR: a month to a page, a grade on every day played**
- The second of the two pieces the owner asked for on 18 Dec ("Go", to the week strip and then the calendar; DESIGN decision log). The plan is `docs/CHALLENGES_AND_PROGRESSION.md` §5.3.
- **A CALENDAR button at the top of RECORDS opens this month's page.** Seven days a row, Monday first (UTC, as the day and the week are counted), and an eighth column, `WK`, for the grade of that week's five rooms.
  - A day played shows **the grade kept for that day's room**, in the grade's colour. A day when only the run was played shows a dash.
  - **A gold dot** in the corner: that day, a later try at the run beat the day's best.
  - Today has a gold edge; days still ahead are dim.
  - `◄ JULY` and `SEPTEMBER ►` turn the page, and the ring stays on the way it was turning. The page turns only between the first month with anything in it and this one.
  - One line under the page says what the marks mean. BACK and Escape go back to RECORDS, with the ring on CALENDAR.
- **It only records.** No streak, no count of days, nothing lost by a day missed, nothing that resets (the plan's rule 4).
- **What is kept.** One new save, `toko2.stamps`: a day and one to three letters for it (the grade, that the run was played, that it was bettered). It is never pruned. The day's own saves are kept 30 days, as before.
  - Days played before this version come in from the saves still kept: the room's grade, and no dot, because whether a run was bettered was not kept. Days older than 30 days are gone and stay blank.
  - The save is outside `toko2.daily.*` on purpose. An older build still cached in a browser deletes everything under that name after 30 days.
- **Calls the agent made, for the owner to turn back if wrong** (the list is in `DESIGN.md`): a button, not a tab; the dash; what the dot means; where the stamps are kept; the words of the legend. The Finnish and Japanese lines are the agent's and not reviewed. Month names and weekday letters come from the browser, in the game's language.
- On a short screen (a phone sideways, itch's frame) the page is on the left and the month's name, the two turns, the legend and BACK on the right, so six weeks fit without scrolling.
- `js/sim/stamps.js` (new, no browser needed): what a stamp is, a month's page, the months that can be turned to. `test/stamps.mjs` (new): 28 checks. `test/itch.cjs`: the calendar, empty and full, is in the walk of every screen at every size in three languages, and a new part `--cal` (24 checks): the marks, the week grades, the turns, the ring, the way back, what a room and a run write, and saves 45 days old folded in and let go.
- No rule, score, mode or unlock changes. Four new strings in three languages.
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- The hub note and `hub/versions.json` at 179.
- Cache tokens `?v=178` → `?v=179`; HUD label → `2.0 · v179`

---

## v178 — 2026-12-18
**TODAY'S ROOM's share line shows the week so far: seven squares, one a day**
- The first of the two pieces the owner asked for on 18 Dec ("Go", to the week strip and then the calendar; DESIGN decision log). The plan is `docs/CHALLENGES_AND_PROGRESSION.md` §3.4.
- **The line SHARE hands over for TODAY'S ROOM has a fourth line, `WEEK 🟩🟨⬛⬛🟩⬛⬛`**: the week's seven days, Monday first (UTC, as the week's gauntlet counts them), each a square for the best grade kept for that day's room. S or A is green, B or C yellow, F or a day not played black. Today's square is the best of today's tries, so it can be greener than the grade on the line above, which is this try's.
- **Two calls the agent made, for the owner to turn back if wrong:**
  - **A D is yellow.** The plan names squares for S, A, B, C and F and none for D (through the room, under its C line). It is a room got through, which a black square would not say.
  - **Only the room's line has the strip.** The plan drew one line with the run and the room on it; as built (v166) they are two lines. The squares are the room's grades and the run has none, so the run's line (`DAILY`) and the week's own line are as they were.
- Nothing is stored that was not: the squares are read from the day's saves (`toko2.daily.room.<day>`), which are kept 30 days.
- `js/sim/daily.js`: `weekDays`, `stripSquare`, `weekStrip`, `roomLine` (the line itself, moved here from `main.js` so it can be checked without a browser). `test/daily.mjs`: 5 more checks (29). `test/itch.cjs` THE KEYS: 1 more (37), that the strip reads a week of saves put in by hand.
- No string, rule, score or save changes. The line is English, as the run's is.
- The itch file is not rebuilt (v177's stands; the owner's rule of 18 Dec).
- The hub note and `hub/versions.json` at 178.
- Cache tokens `?v=177` → `?v=178`; HUD label → `2.0 · v178`

---

## v177 — 2026-12-18
**The mouse is a crosshair in a run; the itch.io kit rebuilt at v177 (the file, the pictures, the GIF)**
- Polish round 10 toward the itch.io release, and the itch.io file's turn: the owner's rule of 18 Dec builds it every 10 or 20 versions, and this is the tenth since.
- **The mouse is a crosshair over the floor while a run is in play.** The mouse aims at the floor under it, and what marked that point was the arrow, whose point is its top left corner. Over the run's MENU button it is the hand; in a menu and a pause, the arrow as before. `test/itch.cjs` THE KEYS: 4 more checks (36).
- **`itch/tokodropv177.html`** replaces v169's: the whole game in one file, 2.18 MB. Served alone in a 960 x 540 frame: no request but the page, `2.0 · v177` on the title, the title whole, TODAY's room and the week load, a campaign room starts, no page error.
- **The 11 screenshots are re-shot** from this build at 1920 x 1080. They are the first to show the larger HUD a big screen gets (v176).
- **The GIF is re-filmed** from this build: the nine worlds in 16 s, and its small copy.
- **`itch/README.md`** is at v177: what to upload, the checks made on the file, the devlog draft with this run's ten versions in it, and a first draft of the page's text as a **PROPOSAL** (English; the other two languages are the owner's call).
- **DESIGN.md §8:** the row "The itch kit re-shot at the release version" has a note that it was re-shot at v177. It is not ticked: which version is the release is the owner's to say.
- **`test/smoke.mjs` says more when its known flake strikes.** Since v169, in a full `--quick --gl` run in the agent's container, one scenario (`world2`, `world2-neon` or `world3`, a different one each time) fails a few HUD and bounty checks and passes when run alone. It also happens with nothing else running (v174's gate). Two of those checks now print the game's state, whether the hero is alive, whether the page has focus and its frame count. **This version's own gate then showed the cause:** `world9` failed the bounty's two checks with the page at `state "over", alive false, lives 0`. The hero nobody steers had died, and every check that fails this way needs a run in play with a live hero (the MENU button, a dash, a bullet in flight, the bounty's label and its ping). Run alone, `world9` passed. No check is loosened. **Not done yet:** keeping that hero alive where the test is about what is drawn, which would end the flake.
- **`test/itch.cjs`: the wheel check in the frame is tried in a run that is still in play after it**, as the key checks have been since v169. It was made once, and a run that ended between its start and the wheel failed it once in v173's gate (v173 changes nothing near the wheel; the part passed when run again).
- **`test/itch.cjs`: a phone's hint check no longer fails on a mouse move the browser made up.** In v176's gate "a phone: the title's hint is for the thumbs before any input" failed in English and Japanese. Logged, the phone's page had been handed a trusted mouse move at 0,0 about 0.6 s after it loaded, which the test did not send; a mouse move rightly turns the hint to the keys. It shows only when the machine is quick enough for the game to be listening by then, which is why it was not seen while several jobs ran side by side. A phone's page that was handed a mouse event before the check is now loaded again (up to three times) and the check made on a page that got none; if it fails it says what the page was handed.
- No string, rule, score or save changes.
- The hub note and `hub/versions.json` at 177.
- Cache tokens `?v=176` → `?v=177`; HUD label → `2.0 · v177`

---

## v176 — 2026-12-18
**On a big screen everything written is drawn larger: the HUD, the banners, the menus**
- Polish round 9 toward the itch.io release: the play screen on a desktop. Everything written was the size a phone needs, on a screen of any size. On a 1920 x 1080 monitor (itch.io's fullscreen button, or the game in a desktop's window) the score was 22 px high in a corner, a wave's banner 20 px, and the title a 460 px column in the middle of the screen.
- **From 1400 x 880 it is all drawn 1.3 times larger; from 1800 x 1000, 1.5 times; from 2400 x 1350, twice; from 3600 x 2000, three times.** The HUD, a banner, a boss's card, the menus, the version, the loading dots. A 1920 x 1080 screen is now laid out as a 1280 x 720 one, so the score is 33 px and the title's column 690.
- **A phone, a tablet, a laptop and itch's 960 x 540 frame are as they were** (an iPad Pro held sideways is 1366 wide, under the first step).
- How: one custom property (`--big` in `index.html`) and CSS `zoom` on those boxes. A menu's height limit and the logo's give-way divide by it, since a length in `vh` inside a zoomed box is zoomed too. The route's and a room's charts are drawn with that many more pixels (`js/chart.js`), so they are not a small picture stretched.
- The floor, the gels and the labels that stand on the floor are the 3D scene and already filled the screen.
- `test/itch.cjs` walks two more sizes, a desktop's window (1440 x 900) and a monitor (1920 x 1080), in the three languages: every menu inside the screen, whole, nothing cut off; and at each of the seven sizes the scale is what it should be.
- **Checked in Chromium only.** `zoom` is in Safari and in Firefox from 126; a browser without it shows the game as before.
- No string, rule, score or save changes.
- The hub note and `hub/versions.json` at 176.
- Cache tokens `?v=175` → `?v=176`; HUD label → `2.0 · v176`

---

## v175 — 2026-12-18
**In Finnish and Japanese a run's banners are in the language too: a boss's acts, SWARM, HEAVY**
- Polish round 8 toward the itch.io release: the two other languages. The menus' 307 strings are whole in all three (none missing, none left in English but names). A run was not: the banners that come out of the game's data stayed English in a Finnish or Japanese game. "THE KING CALLS HIS COURT!", "THE KETTLE BLOWS ITS LID!", and "AALTO 12 · HEAVY".
- **19 lines, each now in Finnish and Japanese:** the 14 acts of the seven bosses, the twin prisms' "THE SURVIVOR RAGES!", the fallback "BOSS PHASE!", and a wave's SWARM, HEAVY and BOSS!. A boss keeps its name, as on its own card and in "MAW KAATUI": "CURB KING KUTSUU HOVINSA!", "MAWが床を割る！".
- They are keyed by the English line (`js/gels-said.js` `RUN_LINES`, `ui.js` `said`), which is what the sim sends and what English shows. Nothing in the sim or the data changes.
- **Left in English on purpose:** a pod's family (SPREAD, BURST, LASER, RAPID, SHOTGUN) and a curtain's style. They are names, like a gel's, and the pod's badge on the floor is the name's letter.
- Every line was put on the banner at a phone's width (390) and at itch's size in both languages: none off the screen or cut. Six Finnish lines take two lines on the phone, as the longest English ones do.
- `test/bossphases.mjs`: 6 more checks (105). Every line the data can send has a Finnish and a Japanese line, neither language has a line the data no longer sends, and no Japanese line has English words in it but a boss's name.
- **The Finnish and Japanese are the agent's**, in the register of the lines already there. Mikael reads Finnish: these are for his eye.
- The hub note and `hub/versions.json` at 175.
- Cache tokens `?v=174` → `?v=175`; HUD label → `2.0 · v175`

---

## v174 — 2026-12-18
**Three dots while the game loads, where there was a dark page**
- Polish round 7 toward the itch.io release: the first second. Until the game's first frame the page was the dark floor colour with the version in its corner and nothing else. The itch.io file is 2.3 MB (724 KB as a server sends it), and the site's build is 315 files, so on a phone's network that dark page can last seconds and reads as a game that did not start.
- **Three gold dots in the middle of the screen, rising in turn,** from 0.4 s after the page opens until the game is up. A game that comes up at once never shows them. They are in the page itself, so they are there before any script has arrived.
- **They stand still** where the device asks for reduced motion.
- **A fault hides them:** the fault box says what went wrong, and dots beside it would say the game is still coming.
- No word on them, so nothing to translate.
- `test/itch.cjs` gains WHILE IT LOADS (`--boot`): with the game's script held back, the dots are on the page and in the middle at itch's size and on a phone held upright; they are gone when the title is up; a fault hides them. 7 checks; 4 of them fail on v173's page.
- No string, rule, score or save changes.
- The hub note and `hub/versions.json` at 174.
- Cache tokens `?v=173` → `?v=174`; HUD label → `2.0 · v174`

---

## v173 — 2026-12-18
**The menus answer: a tick when the ring moves, a note for a button pressed and for back**
- Polish round 6 toward the itch.io release: sound in the menus. They had none: 57 sounds in a run, silence on every screen around it, so a key or a pad's push in a menu was answered by the gold ring alone.
- **A tick when the keys or a pad move the ring.** None when a direction has nothing that way, and none for a finger or the mouse passing over a button.
- **Two notes up for a button pressed** (a tap, a click, Enter, a pad's A), **two notes down for back** (BACK, Escape, a pad's B). Escape on the title, with nowhere back, is silent.
- **Quiet and short.** Rendered and measured at the output: the tick 0.027 (a shot is 0.032), a press 0.057 and back 0.048 (a hit is 0.071, a bounty 0.117); the tick lasts 35 ms, the notes 140 ms. They are on SOUND's volume, and SOUND at 0 silences them with the rest.
- `TUNING.audio.ui` scales them and 0 turns them off. **Nobody has heard them yet:** they were written and measured in a browser with no speakers, so this one is for Mikael's ear (DESIGN.md, 18 Dec).
- `test/itch.cjs` THE KEYS: 7 more checks (32), counting the ticks, presses and backs each key makes.
- No string, rule, score or save changes.
- The hub note and `hub/versions.json` at 173.
- Cache tokens `?v=172` → `?v=173`; HUD label → `2.0 · v173`

---

## v172 — 2026-12-18
**The arrows go where the eye goes: in two columns RIGHT of ARCADE is CAMPAIGN; one focus ring; a held pad direction repeats**
- Polish round 5 toward the itch.io release: the keys and a pad in the menus. An audit pressed all four arrows from every button of every menu at itch's size (960 x 540) and on a laptop. Since v168 the title, SETTINGS and a pause stand in two columns there, and the arrows still walked them as one list: RIGHT from ARCADE went down to HARD, DOWN from RESUME went across to RESTART.
- **A direction goes to the button that lies that way.** RIGHT of ARCADE is CAMPAIGN; DOWN from RESUME is SETTINGS under it; in SETTINGS, RIGHT of VOLUME is the right-hand list. The same for a pad's d-pad and stick. The campaign's grid already moved this way and is unchanged.
- **With nothing that way:** off the foot of a column DOWN goes on to the head of the next (HARD to CAMPAIGN, so DOWN alone still walks the whole title) or round to the head of its own; UP the same the other way; LEFT and RIGHT stay put. A menu of one column (a phone held upright, a result's buttons) moves as before.
- **One focus ring.** Tab moved the browser's own focus and drew a second, pale ring on another button than the gold one, and Enter pressed the gold one. The gold ring now goes with Tab's focus, and the browser's focus goes with the ring once Tab has put it in the menu. It is never taken from the page around the game.
- **A direction held on a pad repeats**, as a held key does: after 0.4 s, eight steps a second. It was one step for each push, 35 pushes to cross the campaign.
- `test/itch.cjs` gains THE KEYS (`--keys`): 25 checks; 14 of them fail on v171's code.
- No string, rule, score or save changes.
- The hub note and `hub/versions.json` at 172.
- Cache tokens `?v=171` → `?v=172`; HUD label → `2.0 · v172`

---

## v171 — 2026-12-18
**The controls shown are the ones in your hands: a desktop's title and SETTINGS speak of keys, not thumbs**
- Polish round 4 toward the itch.io release. On a desktop the title's last line said "LEFT THUMB MOVES · RIGHT THUMB AIMS AND FIRES · LIFT IT TO DASH" until the first key or mouse move, and then only on the title's next redraw. That is the first screen an itch.io player on a laptop sees.
- **The game starts on what the device has.** With no touch screen and a mouse (`navigator.maxTouchPoints`, `pointer: fine`) the input starts on the keys; it started on touch everywhere. A touch, a key, the mouse or a pad still changes it, as before.
- **The title's hint follows the hands at once.** A pad picked up, a key pressed or the screen touched changes the line on that frame, not when the title is next drawn.
- **SETTINGS' CONTROLS on a desktop** says how the keys and a pad play. It showed MOVE WITH (LEFT THUMB) and STICK SIZE, which set the touch sticks and do nothing without a touch screen. On a touch screen the two rows are there as before, and a stored choice still applies.
- **The keys' line says the arrows** ("WASD OR ARROWS MOVE"), in the three languages: they have always moved the hero, and since v169 they no longer scroll itch's page.
- `test/itch.cjs` now walks a desktop (itch's frame and the laptop, no touch screen) and a phone (the three phone sizes, touch) apart, and checks before any input that the title's hint is for the keys on the one and the thumbs on the other, and that SETTINGS has the right rows for each. 927 checks at the sizes.
- The hub note and `hub/versions.json` at 171.
- Cache tokens `?v=170` → `?v=171`; HUD label → `2.0 · v171`

---

## v170 — 2026-12-18
**TODAY and the week's cards read whole, and a gel's picture no longer faults when its card changes size**
- Polish round 3 toward the itch.io release: the audit's list for the cards v166 and v167 added. In each of the three languages something on them was cut off with "…" or broke over two lines.
- **TODAY's three rows** are each a name with two short lines under it: what it is, then how you stand on it. TODAY'S ROOM had its room and twist in its name ("TODAY'S ROOM · NEEDLE + THE UPDRAFT"), which broke over two lines everywhere; the room and its twist are now its first line, its goal and your best the second. THIS WEEK is no longer "THIS WEEK · 5 ROOMS" (its line already says five rooms on three hits, and Finnish read "5 HUONEET" where a number takes "huonetta"); the time it has left is its second line, which was cut off upright in Finnish.
- **The week's NEXT** says which room on one line and what it asks on a second, and both may wrap. One line held both and was cut off after the goal's first word ("… · SURVIVE · MO…") in every language and at every size.
- **The week's result** lists its five rooms a room and its score to a line, the score at the right (upright, each score stood on a line of its own under its room). Its summed TIME, KILLS and GRAZES are gone: the five rooms are the detail. On a wide screen the grade lines stand beside the numbers with the five rooms under both, and on a phone held sideways the gel that got you is its picture and name without the sentence. The card is whole at every size now; it ran about 110 px past a phone held sideways and 89 px past one held upright.
- **ARCADE's best** on the title is a line of its own. One line held the mode's sentence and the best, and Finnish's was cut off upright ("… · ENNÄTY…").
- A heading's second line (`.mode`) balances its two lines, so a last word no longer stands alone.
- **Fix: a gel's picture on a GOT YOU card could put "offset is out of bounds" in the fault box.** `js/render/specimen.js` reads the picture back a moment after drawing it. If the card changed size in between (a phone turned on GAME OVER, a window resized), the old rows were written past the end of the new, smaller image, and the error went unhandled into the fault box over the game. A late readback is now dropped and the next frame draws at the new size. Found by the gate below, which changes the screen's size between cards; it reproduced three times in three.
- `test/itch.cjs`: the week's two cards join the walk, and three rules join the list: no line cut off with "…", no button's name over two lines, and a page error now says which screen threw it and where. RECORDS, a log, may scroll. 912 checks at the sizes, 14 in the frame.
- Docs: the owner's rule of 18 Dec (DESIGN.md decision log, AGENTS.md, `itch/README.md`): every version goes to the live site, `main` and Sharez; the itch.io file is rebuilt every 10 or 20 versions, so `itch/` stays at v169's until the next is due.
- The hub note and `hub/versions.json` at 170.
- Cache tokens `?v=169` → `?v=170`; HUD label → `2.0 · v170`

---

## Archive

One line per version; the full entries are in git history (`git log -p VERSIONS.md`).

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
