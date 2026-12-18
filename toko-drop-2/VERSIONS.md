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

## v169 — 2026-12-18
**In itch.io's frame: the keys and the wheel stay in the game, and a click outside pauses**
- Polish round 2 toward the itch.io release. The game was put in a 960 × 540 frame on a longer page that scrolls, as itch.io's is, and played there. Three things went wrong that never show when the game is the whole page.
- **The arrow keys scrolled the page around the game.** A run steered with the arrows moved itch's page 40 px a press, and Page Down, End and Home threw it to the comments. Only Space was held back (a menu already kept its own arrows). `js/input.js` now keeps the arrows and Space always, and Page Up/Down, Home and End in a run. In a menu those four stay the browser's, as a player may be reading the page under the frame.
- **The wheel scrolled it too.** In a run the mouse wheel does nothing now. In a menu it is still the browser's: it scrolls a long panel, then the page.
- **A click outside the frame left the run going.** The keys were let go but the run went on, steered by nobody, and was usually dead by the time the player was back. A run in play now pauses when the page loses the keyboard (`blur`): a click on the page around the frame, another window, the address bar. A menu, a death and the intro film are left alone. A hidden page already paused (v125).
- `test/itch.cjs` gains IN THE FRAME: the game framed in a longer page; in a run each of the nine keys and the wheel must leave that page where it is, a click on the page around the frame must pause the run, and on the title the wheel must still scroll the page. 14 checks; against v168's code 8 of them fail (ArrowDown and ArrowUp by 40 px, Page Down by 630, End by 2,300, Home and Page Up, the wheel, and the click outside, which left the run in play). `--frame` and `--fit` run one part alone.
- `itch/tokodropv169.html`; the hub note and `hub/versions.json` at 169.
- Cache tokens `?v=168` → `?v=169`; HUD label → `2.0 · v169`

---

## v168 — 2026-12-18
**Every menu whole on a short screen: itch.io's frame, a laptop's window, a phone held sideways**
- Polish round 1 of the run toward the itch.io release (owner, 18 Dec 2026: "new polish rounds for itch.io"). An audit photographed every menu at itch's frame (960 × 540, `itch/README.md`), a phone upright and sideways, and a small phone, in English, Finnish and Japanese, and listed what was cut off. itch's frame stood **between** the two layouts: taller than the short one's 520 px limit, shorter than the tall one needs. So on itch the title stopped half-way through TODAY, SETTINGS lost BACK, the campaign lost its sixth world, and a room's result lost SHARE and TODAY.
- **The short layout now reaches 640 px** (it was 520), so itch's frame gets the two-column menus a phone held sideways has. Its logo grows with the height (158 px on a phone, 278 in itch's frame). On the tall layout the logo gives way to a short window, so a 1366 × 768 laptop's browser (about 650 px tall) shows the whole title too; it scrolled by a line.
- **SETTINGS on a short screen** is SOUND on the left, CONTROLS and GENERAL on the right, RECORDS and BACK under them. It was one list down the left with BACK stretched into a box the height of the panel. Upright it reads as the one list it was.
- **A result on any wide screen** (a short one, or 860 px and wider) has the words on the left and the buttons on the right, RETRY or AGAIN first: the gel that got you over the numbers, and the grade lines beside them. Before, a phone held sideways put RETRY beside an empty half with SHARE, TODAY and SETTINGS under the fold, and on a laptop a room you died in ran 85 px past the card. **This changes the result card on a desktop from one column to two.** Upright on a phone it is one column, as before.
- **The campaign on a phone held sideways** (440 px and under) shows all six worlds: the grid on the left with tiles of 44 px (they were 42, under a thumb's size), the route's chart, the room just played and BACK on the right. One column needed 438 px of the 357 a phone gives.
- `js/ui.js`: the panel carries its screen's name (`#menu[data-screen]`), SETTINGS is two lists, and a result's children are grouped as `info` and `acts`. No string, rule, score or save changes.
- **A new gate, `test/itch.cjs`** (browser): every menu (title, SETTINGS, RECORDS, TODAY, the campaign, the pause, an ARCADE death, a room cleared and a room died in) must stand inside the screen without scrolling at five sizes (itch 960 × 540, sideways 844 × 390, small 667 × 375, laptop 1366 × 650, upright 390 × 844) in three languages, with every button 44 px or taller on the phone sizes. 489 checks. Falsified: against v167's code it fails 57 of them (the title, SETTINGS, the campaign and both room results in itch's frame; the same and an ARCADE death on a phone held sideways; the title and a room died in on the laptop). Not covered yet: the week's result, which still scrolls on a phone held sideways (its five-room list; a later round).
- `itch/tokodropv168.html`; the hub note and `hub/versions.json` at 168.
- Cache tokens `?v=167` → `?v=168`; HUD label → `2.0 · v168`

---

## v167 — 2026-12-06
**THIS WEEK: five rooms on three hits, ending on a boss**
- The owner's "A" (6 Dec 2026, DESIGN decision log; plan `docs/CHALLENGES_AND_PROGRESSION.md` §4). The TODAY card gains a third row, **THIS WEEK**: the week's best, tries and grade, and the days and hours it has left. The week runs Monday 00:00 UTC to the next Monday, the same for everyone.
- **THE WEEK'S GAUNTLET** (`js/sim/weekly.js`) is five rooms in a row. The first four are campaign rooms, one from each of the daily room's bands (the gentlest third, the middle, the hardest and a showcase floor), played in order of difficulty. The fifth is one of the five boss rooms. Each takes one twist (the daily room's ten), and no twist comes twice in a week. **One set of three hits for all five:** the hero walks into each room with the hits it walked out of the last one with. Between rooms, a card says THROUGH and shows the room's score, the total so far, the hits left (●●○) and the next room; NEXT goes on. Anything but a clear ends the chain. The five scores added are graded once against the week's lines (D under C, F not through). RETRY, and the pause's RESTART, start again from room 1 on three hits. The results list the five rooms with what each scored, or ✕ where the chain broke. SHARE hands over `TOKO DROP · THIS WEEK <monday>`, the grade, the total, the rooms reached and a strip (🟩 cleared, 🟥 where it broke, ⬛ not reached). Its best, tries and grade are kept per week (`toko2.week.<monday>`), apart from the campaign's grades. RECORDS lists the week.
- **The weeks are chosen offline** by `scripts/weekly-rooms.mjs` and shipped in `levels/weekly.json` (18 weeks, from the week of 30 Nov 2026 to the week of 29 Mar 2027, as far as the days go). Every room passes the daily room's two checks (the average bot gets through half the time both ways round; its strategy still pays) and keeps its own lines for the HUD. The **week** is kept only where the average bot gets through the **whole chain on three hits** at least half the time, sideways and upright; its lines come from the chain's total (each the lower of the two orientations, 16 seeds a skill). When a chain fails, the room that ended most of the average bot's chains gives way to the next candidate in its slot. Last week's rooms and boss are tried only after every other candidate, so they come back only when the checks have emptied a slot. Bosses take any of their twists, since there are only five.
- **Fix: a twisted boss room fights as its campaign room.** `sim/bossfight.js` and `sim/director/campaign.js` looked up a boss room's own hold time, rounds and strategic health (`BOSS_KINDS.rooms`) by the room's id. A room built from a campaign room with a twist has an id of its own (`week-…`), so its boss fell back to the defaults: DEEP END's ANGLER had 36 health instead of 40, PACK ICE's BERG a 36 s hold instead of 34, and PACK ICE and THE SLUDGE asked for one break instead of two. They now look up `plan.base`, the campaign room it was built from. The campaign's own rooms and every daily room (none is a boss room) are unchanged, and every bare-node suite passes as before.
- **The two generators share their parts.** `scripts/room-play.mjs` now holds the bot's room play (with the lives carried in and out), the pool, the bands, the twists a room can take, the lines and the strategy check. `scripts/daily-rooms.mjs` reproduces `levels/daily.json`'s days exactly from it.
- **Fix:** a cleared TODAY'S ROOM said GAME OVER over its results. It now says THROUGH, and the week's last clear says ALL FIVE THROUGH.
- Tests: `test/daily.mjs` checks the weeks: Mondays, none missing, as far as the days go; four climbing rooms and a boss; one twist each, none twice; each room's lines and the chain's; last week's rooms back only rarely. It also plays the first week's chain through for the sharp bot with the hits carried. The browser smoke walks TODAY → THIS WEEK: room 1 on three hits, THROUGH with ●●○, NEXT into room 2 on two, a death as an F with the five rooms listed, RETRY to room 1 on three, and five clears to ALL FIVE THROUGH with the total kept.
- `itch/tokodropv167.html`; the hub note and `hub/versions.json` at 167.
- Cache tokens `?v=166` → `?v=167`; HUD label → `2.0 · v167`

---

## v166 — 2026-12-06
**TODAY: the day's run and the day's room**
- The owner's "A" (2 Dec 2026, DESIGN decision log; plan `docs/CHALLENGES_AND_PROGRESSION.md` §3.2), built first by the owner's "closer to B" (6 Dec). The title's DAILY is now **TODAY**: a card with TODAY'S RUN (v118's DAILY, unchanged, the HARD switch making it HARDCADE's) and **TODAY'S ROOM**, with today's best, tries and grade on each and the time the day has left (UTC, the same day for everyone). The title's line names the day's room once it has loaded.
- **TODAY'S ROOM** is a campaign room (not a boss room, not THE CORE) with **one twist it does not have**: another world's rule (THE CURRENT, THE SWEEP, THE DARK, THE SLIP, THE UPDRAFT), a score mutator (BANK, COLD GUN, WHITE HEAT) or a mod (FASTER, NO HITS), in the look its twist goes with (a rule wears its world's place; a floor that is a shape or moves wears the grid, as the campaign's do). `js/sim/daily.js` builds the room from the day's entry; the bots and the game build it the same way, so the lines the bots drew are the lines the player is graded on.
- **The days are chosen offline** by `scripts/daily-rooms.mjs` and shipped in `levels/daily.json` (2026-12-06 onward, 120 days). The week has a shape: Monday and Tuesday draw from the gentlest third of the rooms, Wednesday and Thursday the middle, Friday and Saturday the hardest, and Sunday is a showcase (a floor that is a shape or moves). No room comes back within 14 days, no twist two days running. A candidate is kept only where the average bot gets through at least half the time **both sideways and upright** (room-tiers' rule; each line the lower of the two orientations, 16 seeds a skill), and where **its strategy still pays** (strategy.mjs's verdict: the sharp or the average bot does clearly worse without it). Rejected candidates are printed with why; nothing is generated in the browser. A day the file has no entry for shows the run alone and says so.
- **It is one room for everyone and stands apart from the campaign:** the HARD switch does not change it, it never touches the campaign's grades, and its best, tries and grade are kept for the day (`toko2.daily.room.<day>`, the same 30 days as the run's). Its results card has RETRY first, SHARE (`TOKO DROP · TODAY'S ROOM <day>`, the grade, the score, the room and its twist, the try) and TODAY. RECORDS lists today's room.
- Tests: `test/daily.mjs` checks the calendar (every day a campaign room with one twist it does not have, its look, ordered lines, no room within 14 days, no twist twice running, no gap over two days) and plays a day a week to its end; the browser smoke walks TODAY → TODAY'S RUN and TODAY → TODAY'S ROOM to its results and back.
- Cache tokens `?v=165` → `?v=166`; HUD label → `2.0 · v166`

---

## v165 — 2026-12-01
**A browser that can draw neither way is told so**
- DESIGN §8 E asked that "a desktop browser without WebGPU gets a fallback or a clear message". Checked at v164: three's `WebGPURenderer` falls back to WebGL 2 by itself, with no `?webgl` — a Chromium with no WebGPU adapter, and one with `navigator.gpu` removed altogether, both reach the title as `· webgl2` with no page error. But a browser with NEITHER met three's own `Cannot read properties of null (reading 'getSupportedExtensions')` in the fault box. `js/main.js` now checks before it builds the renderer (a WebGL 2 context, else a WebGPU adapter) and, with neither, puts one sentence in the fault box in the player's language (`noGraphics`, en/ja/fi: try a current Chrome, Edge, Firefox or Safari, or turn on hardware acceleration) and goes no further. A browser with either is untouched.
- `test/nographics.cjs` (browser, as the smoke): the WebGL-2-only boot and the neither boot, each with no page error. Falsified: against v164's `main.js` the neither boot fails it on the TypeError.
- `itch/tokodropv165.html`; the hub note and `hub/versions.json` at 165.
- Cache tokens `?v=164` → `?v=165`; HUD label → `2.0 · v165`

---

## v164 — 2026-12-01
**Room 12 asks for what it pays: lead the drift, and let the current bring them**
- UNDERTOW (room 12, THE WELL) asked for position and movement, and the strategy report (`scripts/strategy.mjs`) found neither moved a thing: the bots score the same with and without them, to the point. What does pay there is aim — a body on THE WELL's current moves at 2.6 m/s on top of its own walk, and without leading its shots the sharp bot's score halves (13.9k → 6.9k, 12 seeds; leading alone changes almost nothing in rooms 2, 5 and 8). And standing a step downstream of the pack, where the current carries the bodies onto the gun close and a close kill heats the most, adds a little (sharp 13.9k → 14.7k, average 8.2k → 8.7k). The room now asks for aim and position (`plan.strategy`), names its place (`plan.place: "downstream"`), and the bot plays that place (`scripts/bot.mjs`). Worlds 2–3 still pair every two skills at least once (room 17 keeps position + movement). Report, 24 seeds: pays both, sideways and upright. Lines re-measured (`scripts/room-tiers.mjs --both --write`): S/A/B/C 15000/8700/7600/4000 (was 14000/8000/6800/3300), HARD 23000/12000/11000/6100 (was 21000/11000/9900/8600).
- `itch/tokodropv164.html`; the hub note and `hub/versions.json` at 164.
- Cache tokens `?v=163` → `?v=164`; HUD label → `2.0 · v164`

---

## v163 — 2026-11-23
**Every arcade world has its own enemies**
- Owner, 23 Nov: "Go ahead, world specific enemies" (DESIGN 22 Nov, A: a signature enemy or two per world, seen mostly there). A world's own kind (HOPPA, WORMA, BUBBLA, STEAMA, SALMA, SKATA, GLOWA, MIRRA — only ever drawn in its world) now comes at `speciesWeight` 6, not 3 (worlds 4–9; the driveway and the sewer keep their 4 and 3), and each world also favours one of the shared kinds that belongs to its place, four copies more in its draw (`favour`): the driveway REDD, the sewer SLUDGE, the cistern SPLITTA, the boiler PYRA, the river RIBBON, the ice YELA, the deep CLOAKER, the core MAGNA. In the ice's late waves the two are about half of the mob's draws (were about a quarter). Measured against the old worlds (`scripts/curve.mjs`, 24 seeds, the average bot's first tries): ORANGE (a shooter) in the driveway and a doubled HOPPA took world 2 from 79% to 38%, SLUG in the sewer took world 3 from 25% to 8%; with REDD, SLUDGE and the old weights they are 67% and 25%. Worlds 4–9 against v162, 24 seeds, sharp / average first tries: 4: 67/0 → 67/4, 5: 79/17 → 83/17, 6: 42/8 → 46/4, 7: 71/29 → 79/42, 8: 58/4 → 83/8, 9: 54/0 → 54/0 — no world harder.
- `itch/tokodropv163.html`; the hub note and `hub/versions.json` at 163.
- Cache tokens `?v=162` → `?v=163`; HUD label → `2.0 · v163`

---

## v162 — 2026-11-22
**Room 1 eases; ARCADE's worlds 7–9 change shape at world 6's pressure**
- **Room 1 (FIRST LIGHT)** (owner, 22 Nov: "B" — the same rule, an F likely the first try or two, built easier than now): every fourth GLOBBO is gone (87 bodies → 67) and the walkers come at 0.9 of their speed, the fronts' rhythm kept. No bot can measure it (one weaker than the first-timer gets through 23 times in 24), so the owner's playtest is the check. Lines re-measured.
- **ARCADE, worlds 7–9** (owner: "A for both" — new shapes, not more pressure): a world past 6 presses as the same wave of world 6 would (`waves.gentle.plateau`, `pressure()`; HARDCADE keeps climbing), and from world 7 a wave carries up to two linked pairs, each at 70% (`forms.pair.late`; before, one at 35%). Measured (`scripts/curve.mjs`, 12 seeds, each world walked into with the kit its run carried): the sharp bot's first tries clear worlds 7, 8, 9 at 92%, 50%, 67% (v161: 58%, 25%, 33%), world 6 unchanged at 42%; the average bot's at 17%, 0%, 0% as before, OMEGA taking 9 of the sharp bot's 11 lives lost in world 9. So the last three worlds are no harder than the sixth; what is left of world 9's wall is its boss.
- `itch/tokodropv162.html`; the hub note and `hub/versions.json` at 162.
- Cache tokens `?v=161` → `?v=162`; HUD label → `2.0 · v162`

---

## v161 — 2026-11-22
**Room 20's hunt can end early; the bots hit an endurance boss to cut its clock and hold room 22's middle**
- `scripts/bot.mjs`: in a campaign endurance room a bot that plays the room's priority keeps on the boss when it is within 8 (hitting it cuts the fight short, and v160 pays the seconds). Measured first without the 8: every shot at a far, tumbling SLUDGE CUBE met an add on the way and the room scored less. With it, room 27 (PACK ICE) pays the best bot +6% and room 34 (BOIL OVER) +16%, and the ordinary bot gets through room 34 nine times in 12 instead of seven; room 9 does not move.
- Rooms 9, 27 and 34's lines re-measured with it, normal and HARD, both orientations.
- **Room 20 (LIGHTS OUT):** the second five CLOAKERS come 20 s sooner (27–35 s, not 47–55), so the hunt can end early and putting the quarry down first pays: a first-timer who hunts gets through 10 times in 12, one who does not 3; the ordinary bot scores 6% more. A back-to-the-wall rule (a CLOAKER's flank point past a wall taken on your other side) was built and dropped: from the wall the dark hides the far side, and the best bot then got through 4 times in 12.
- `scripts/strategy.mjs`: without POSITION, a bot no longer holds the middle (that IS room 22's positioning — three turning circles, and only the middle is always floor); it moves as it always does. A room may name its place for the bot (`plan.place: 'middle'`, room 22). Room 22 and room 34 now pay their strategy; rooms 7 and 12 had looked as if they did only because holding the middle was bad there.
- A two-rooms rule for room 31 (cross to the other room when a DRAPER in yours winds up) was built and dropped: the bots kill every DRAPER before its first curtain.
- Rooms 20 and 22's lines re-measured, normal and HARD, both orientations.
- `scripts/strategy.mjs` flags 7 rooms: 4 and 16 pay the first-timer; 7's order is the room's own rule; 9, 14 and 31 go to a playtest (no bot is hit there, or a DRAPER never fires); 12 is next.
- `itch/tokodropv161.html`; the hub note and `hub/versions.json` at 161.
- (superseded) `scripts/strategy.mjs` flagged 6 rooms (4, 9, 14, 16, 22, 34). Rooms 4 and 16 pay the first-timer (room 4 without aim: 12% less; room 16: slower), which the report does not ask; rooms 9 and 14 are rooms where nothing a bot chooses changes anything, because no bot is ever hit there — a person's read, not a bot's (DESIGN, 22 Nov); in rooms 22 and 34 holding the middle still beats moving.
- Cache tokens `?v=160` → `?v=161`; HUD label → `2.0 · v161`

---

## v160 — 2026-11-21
**An endurance room is graded on its score, the time cut off its boss's clock and the hits taken; room 1 asks for no strategy; room 3 puts its shooters first**
- Owner, 21 Nov: "Recommend and choose will be the answer to all room questions." Room 1 (FIRST LIGHT) teaches the controls: move, shoot, stay alive. It no longer names a strategy (it named aim, which does nothing against GLOBBOs: the bot without it scored the same), and the room card shows no strategy line for it. THE SURFACE's other five rooms still teach one each, all five.
- `scripts/strategy.mjs` (a report, not a gate): it plays the AVERAGE bot with and without each room's strategy too, and a strategy pays a player when, without it, they get through clearly less often, or reach their line with it (S for the sharp player, A for the average one; owner, 19 Nov: "proper strategy should earn you A or S a bit more easily") and fall under it without. Rooms are numbered. Rooms 20 and 31 pay the ordinary player (without positioning, the average bot gets through room 20 nine times in 12 instead of 12, and room 31 eight times in 12 at a fifth of the score).
- Room 3 (THREE RINGS) names what to put down first (`plan.first`: SPITTOR, FANNER — "shooters first"), and the bots that play the room's priority do that (`scripts/bot.mjs`; only where a room names it: a blanket "shooters first" made most rooms worse). The average bot playing it scores 33.2k against 22.3k without (the A line is 23k).
- `scripts/strategy.mjs`: without AIM is a first-timer's unsteady aim (the rough bot's noise), not only no lead — leading alone changed almost nothing, as a body moves at a sixth of a shot's speed or less. The rooms where the strategy pays neither player: 11, then 7 (3, 4, 9, 14, 16, 22, 34), then 6 with room 3.
- **The campaign's endurance rooms (9, 27, 34) are graded on one number made of three** (owner, 21 Nov: "Score and time, and hits taken", then "A"). The boss's clock set the length of the fight, so the room's seconds left paid nearly all of its score whatever was played (room 9: 10,750 for every bot). Now: the room's play score, plus 600 a second cut off the boss's clock (hitting hard takes up to 30% off it), less 15% for every hit taken in the room (`campaign.points.endure`, `sim/director/campaign.js` `endure`). The room list shows the three parts under the grade. Rooms 9 and 27 ask for twice the boss's health in damage for the whole cut (`bosskinds.js` rooms `need`: both the sharp and the ordinary bot took all of it off room 9), room 34 once, as before (at twice, the ordinary bot got through 42% of the time). The three rooms' lines re-measured, normal and HARD, both orientations, and room 3's with its priority.
- `itch/tokodropv160.html`; the hub note and `hub/versions.json` at 160.
- Archive: v150 to v159 rolled to one line each.
- Cache tokens `?v=159` → `?v=160`; HUD label → `2.0 · v160`

---

## Archive

One line per version; the full entries are in git history (`git log -p VERSIONS.md`).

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
