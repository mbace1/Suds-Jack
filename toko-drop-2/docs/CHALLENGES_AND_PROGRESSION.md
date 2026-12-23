# Daily and weekly challenges, progression, and the UX around them

**Status: PROPOSAL**, except §2 rule 1 (LOCKED 1 Dec 2026) and §3.2 TODAY'S ROOM (LOCKED 2 Dec 2026), both by the owner (Claude, 1 Dec 2026, asked for by the owner: "Plan a system for fun daily and weekly challenges,
fun progression systems and fitting ux"). Nothing here is decided or built. Each part waits for the owner's pick, one
question at a time (§9). Pillar 1 still wins any conflict: the meta wraps the game; it does not change how it plays.

---

## 1. What already exists (build on it, don't rebuild it)

| Part | Since | What it gives this plan |
|---|---|---|
| **DAILY** | v118 | The day's seed (UTC) for everyone, ARCADE's or HARDCADE's rules, its own best and tries, a SHARE line. Never kept at a world's door. This phone keeps 30 days. |
| **Campaign parts** | v35–v164 | Goal types (survive, quota, clear, gates, hold, protect, order, hunt, combo, collect, escort, hills, boss, gauntlet). Mods (flawless, no gun, dash cut, ammo, escalate, BANK, COLD GUN, WHITE HEAT). World rules (current, sweep, slip, dark, updraft). Moving arena shapes. Any room can wear any world's look (v153). |
| **The five skills** | v35 | Position, priority, aim, movement and risk. Every room names what it asks for. |
| **The bots** | v56–v164 | `room-tiers.mjs` draws grade lines, `strategy.mjs` proves a room pays its strategy, and `playthrough` finishes it. |
| **Rewards** | v34–v155 | A grade you are on course for, the next grade on the result card, a crown for an all-S world, HEAT bests, RECORDS. |
| **Gel lines** | `gels-said.js` | One plain line per species in three languages: the one-phrase table §6 row 3 asked for, already written. |

What is missing:
- The game asks nothing new of a returning player except "beat your score".
- Nothing builds up across sessions besides grades.
- §4's gap, "campaign challenges as portable Arcade strategies", has no system yet.

## 2. Rules for the whole meta (the lighthouse)

1. **No power in a score mode.** Nothing earned makes ARCADE, DAILY or a room easier. Scores stay comparable between players and between your own runs. What you earn is new **asks**, new **looks** and **knowledge**. (Sakurai §1: risk next to return. Bought strength is return without risk.)
2. **Every reward has a use** (§3, #095). No currency that only counts up.
3. **One door, then depth.** The title doesn't grow new peers. DAILY becomes **TODAY**, and everything time-bound sits behind it. GW3's lesson, recorded in `toko-drop/PROGRESSION_DESIGN.md` §3: one path, one currency, one thing to do next. Sektori's mistake was the number of doors.
4. **Nothing is lost by missing a day.** There are no streak resets and no limited-time cosmetics. A free game with a donate button doesn't need loss aversion. A missed day is a blank square, not a broken chain.
5. **Fast retry stays sacred** (§2, #116). Reward staging never stands between the player and RETRY. Every count-up can be skipped with one tap, and RETRY works during it.
6. **No server.** Everything runs on this phone, deterministic from the date, and is shared as a line of text (as DAILY's SHARE already is). A leaderboard is a later, separate question (§8).
7. **Measured, not hoped.** Every graded challenge has lines drawn by the same bots as the campaign, before it ships, never at runtime.

## 3. TODAY: the daily

The title's DAILY button becomes **TODAY**. It opens one card with three rows and a countdown to the next day ("new in 5 h", UTC as now).

### 3.1 TODAY'S RUN (exists)
The v118 DAILY, unchanged: the same waves for everyone, HARD switch for HARDCADE's. Best and tries are kept.

### 3.2 TODAY'S ROOM (new, the heart of the proposal)
- **What it is.** A 60–90 s room assembled from campaign parts: **one goal + one mod or rule + one arena shape + one world's look + one roster**.
- **How it reads.** "COLLECT THE ORBS · COLD GUN · on the ice". One goal, stated once (§6 rows 1 and 6).
- **Graded** S–F like any room, unlimited tries, best counts.
- **How it is made.**
  - A generator (`scripts/calendar.mjs`) builds a quarter's days **offline**.
  - It throws out combinations the bots reject:
    - the average bot can't reach C;
    - the S line is reached as well without the room's strategy (the owner's 20 Nov rule);
    - it doesn't play the same sideways and upright.
  - It writes `daily/2027q1.json` with each day's room and its measured lines.
  - The game reads the day's entry; nothing is generated in the browser.
  - A day with no entry (the file ran out) falls back to the day's run alone.
- **Rhythm across a week.** Monday is the gentlest; the week climbs to Saturday; Sunday is a "showcase" day (a moving floor or a boss). It's a roller coaster in small (§8 C), and it gives the week a shape before any weekly exists.
- **Built in v166** (`js/sim/daily.js`, `scripts/daily-rooms.mjs`, `levels/daily.json`): a day is one campaign room (its floor, goal and roster) plus one twist it does not have: another world's rule, a score mutator or a mod, in the look its twist goes with. Boss rooms and THE CORE are left out. 120 days from 6 Dec 2026, each kept only where the bots pass it both ways round and its strategy still pays. TODAY'S ROOM is not changed by the HARD switch and never touches the campaign's grades.
- **Why a room, not tasks.** Mobile-style "kill 40 hoppa" chores are background errands. A room is the game's own best unit: one ask, one clock, a grade. It puts the five skills to use daily, in combinations the 36 rooms never made.

### 3.3 THIS WEEK (row, §4)
A one-line summary with the week's best and days left. One tap opens it.

### 3.4 The share line
Today's line gains a grade strip that reads at a glance in any chat:
```
TOKO DROP · 2026-12-01
RUN 48,210 · world 6 · try 3
ROOM  A  COLLECT · COLD GUN · ice
WEEK  🟩🟩🟨⬛⬛⬛⬛
mbace1.github.io/Suds-Jack/toko-drop-2/
```
The emoji are the week's grades so far: S/A green, B/C yellow, F or unplayed black. The strip is text only, with no images, and it is the same in every language except the words.

**Built in v178** (`js/sim/daily.js` `weekStrip`, `roomLine`): the `WEEK` line is on TODAY'S ROOM's share line, which was built in v166 as a line of its own apart from the run's. Monday first, UTC. A D (through, under the C line), which this section does not name, is yellow. The line is English, as the run's is.

## 4. THIS WEEK: the weekly

- **THE WEEK'S GAUNTLET.** Five generated rooms in a row, from the same offline calendar but a tier harder. One set of three hits for the whole chain. The fifth room is a **boss room**, with one of the nine bosses under one twist mod.
  - Its score is the sum of the five, with a single grade.
  - Unlimited tries all week (ISO week, Monday 00:00 UTC). The best counts.
  - About 6–8 minutes: longer than a room, shorter than ARCADE.
- **Why this shape.** DAILY already covers "a run". The weekly asks for **range**: five different asks back to back, the campaign's variety in one sitting. It ends on a boss: squeeze, then release (§1, #009).
- **Retry.** RETRY restarts the chain from room 1; there is no mid-chain save. It is short enough not to need one, and that keeps the score honest.
- **What it gives.** A stamp in the calendar (§5.3) and DROPS (§5.1). **Never** a cosmetic you can only get that week (rule 4).
- **Built in v167** (`js/sim/weekly.js`, `scripts/weekly-rooms.mjs`, `levels/weekly.json`): four campaign rooms, one from each of the daily room's bands, in order of difficulty, then one of the five boss rooms, each with one of the day's twists, no twist twice. Every room passes the daily room's checks, and the week is kept only where the average bot gets through all five on three hits at least half the time, both ways round. Its lines come from the chain's total. It lives on the TODAY card as THIS WEEK. The DROPS and the calendar stamp come with their phases.

## 5. Progression: what builds up

### 5.1 DROPS and the drop LEVEL (the one currency)
- **Earned from everything you play.**
  - Runs pay by score.
  - A room pays the first time you reach each grade.
  - TODAY'S ROOM pays a first-play bonus each day.
  - The gauntlet pays by its grade.
  - Harder modes pay more (HARD ×1.5, MODS §5.2 by their multiplier), so risk carries the return.
- **A level bar** is always one glance away on the title: "LV 7 · 1,240 drops to LV 8 → a new splatter" (§3: hang the goal in front, #023).
- **Every level gives one thing**, from a fixed list in a fixed order, shown before you reach it.
  - Pace target, to be tuned with `scripts/curve.mjs`-style measurement: the first levels every ~15–20 min of play, slowing to ~1 h. About 40 levels cover ~25 hours.
- **What the levels give (all looks or asks, never power):**
  - **Splatter colours**: the goo palette you paint the floor with, from the worlds' own colours.
  - **Drop looks**: the hero's tint, rim and trail; a face for the drop.
  - **Kill bursts**: a stronger goo-confetti for S grades and boss kills (the §6 row 10 praise beat).
  - **Title floors**: put any world you have reached behind the title.
  - **Jukebox**: any world's music on the title.
  - **MODS** (§5.2): a few come from levels; most come from the campaign.

### 5.2 MODS: campaign lessons carried into ARCADE (§4's missing system)
- **The name (owner, 6 Dec 2026: "Mods or modified").** The feature is **MODS**; a run played with any switched on is marked **MODIFIED** on its result card and in RECORDS, which is the word for "kept apart".
- **What a mod is.** A campaign mod the player has met, switched on for an ARCADE run, before it starts, next to HARD and START AT.
  - **Examples:** COLD GUN, WHITE HEAT, BANK, AMMO, ESCALATE, FLAWLESS, DASH CUT, and a world rule out of its world (THE CURRENT everywhere).
- **Earned by meeting it.** Clear the room that teaches it at **C** and it unlocks (owner, 6 Dec 2026; the plan first said B). "Learn it in a room, carry it to the arcade" is literally Decision 10 Nov's "some challenges double as strategies usable in Arcade".
- **Risk carries return.**
  - Each mod raises the run's score multiplier (+10% to +50%, set by bots: the harder it measured, the more it pays).
  - The total shows on the start card: "MODS ×1.6".
  - MODIFIED scores are kept apart from the plain best, as START AT's are ("scores kept apart from the real best").
- **Not in DAILY.** TODAY's run stays pure so everyone plays the same thing.
- **Why it fits.** It is Hades' Heat / Tony Hawk's modifiers in this game's words. The player turns the difficulty up for score instead of grinding it down for power.

### 5.3 THE CALENDAR (in RECORDS)
- **A month grid.** Each played day gets a stamp: the day room's grade, and a dot when today's run beat that day's previous best.
- **Weeks** get the gauntlet's grade.
- **Purely a record.** No streak counter, no penalty, nothing that resets (rule 4). The joy is a page that fills.
- **Storage:** extends `toko2.daily.*`. `T.daily.keep` goes from 30 days to "the stamps forever, the bests for 30 days".

**Built in v179** (`js/sim/stamps.js`, `ui.calendar`): a CALENDAR button at the top of RECORDS opens a month's page, weeks Monday first (UTC), with a column for the week's gauntlet grade. A day with only the run played shows a dash. The dot is a later try that day beating the day's best run. The stamps are one save, `toko2.stamps`, kept forever and outside `toko2.daily.*` (an older cached build prunes that whole name); the day's own saves are still kept 30 days. Days from before v179 come in from the saves still kept, without dots. The calls are listed in `DESIGN.md` (Decision 18 Dec 2026).

### 5.4 THE GEL FILE (a bestiary that fills as you play)
- **One card per species and boss**, opened by putting the first one down.
  - Its one line from `gels-said.js` (already in three languages).
  - Its world.
  - How many you have put down.
  - Your best kill streak of it.
  - The skill it asks for.
- **Card ranks.** Each card has three: 10, 100 and 1,000 down, each rank a new frame. These are the long-tail collection for players who have levelled out, and each rank pays DROPS.
- **The phrase table.** The file *is* §6 row 3's one-phrase table, shown to the player. A species with no good phrase shows up here as a weak card, which keeps the design honest.

### 5.5 FEATS (one-time, skill-shaped)
- **About 30 one-time feats**, each named for one of the five skills, the way rooms are.
  - **Examples:** "×16 WHITE HEAT", "a boss down without a hit", "a wave cleared shooters-first", "thirty grazes in one run", "the gates without a miss".
- **Each pays DROPS once** and gets a line in RECORDS.
- **They are things a good player does anyway**, so they praise play rather than prescribe it (§3, #095: stage praise). No "play 10 runs" feats.

## 6. UX

### 6.1 The title
- **TODAY replaces DAILY** in the same place. Its short line becomes the room's ask: "COLLECT · COLD GUN · ice". A dot appears when today's room is unplayed.
- **The level bar** is one thin line under the logo: LV, drops to the next, and what it gives.
- **Nothing else is added.** MODS live inside ARCADE's start card (with HARD and START AT). The GEL FILE, CALENDAR and FEATS live in RECORDS, which becomes **RECORDS · COLLECTION**.
- **Both orientations.** In landscape TODAY keeps the right column with CONTINUE. In portrait it is a full-width box like the others (v89/v156 layout).

### 6.2 The TODAY card
- **Three rows: RUN, ROOM, WEEK.** Each shows your best and a big PLAY.
- **The room row** shows the room's look as a still: the world floor, plus the goal and mod chips the room list already draws.
- **A countdown** in small type: "new in 5 h 12 m".
- **SHARE** sits at the bottom, once.

### 6.3 The result card: the order matters
1. **The grade**, as now. On an S or a boss kill, a praise beat: an announcer line and the kill burst (§6 row 10).
2. **RETRY**: first, big, active at once (v155, unchanged).
3. **What you earned**, up to three lines that count up in ≤1.2 s:
   - DROPS and the bar;
   - a feat or a gel-card rank;
   - a new best.
   One tap skips the count-up, and RETRY is never covered. With REDUCE MOTION the numbers are just there.
4. **An unlock**, when there is one: a small side card in WORLD CLEAR's style (flush right, slides in, v154). "NEW SPLATTER · THE RIVER". A tap applies it now, or it waits in COLLECTION.

### 6.4 COLLECTION (RECORDS)
- **Tabs:** BESTS (as now) · CALENDAR · GEL FILE · FEATS · LOOKS.
- **LOOKS:** pick a splatter, drop, burst, title floor and music. A locked item shows its level, never a "?". The player always sees what's ahead (§2, "keep showing what's ahead").

### 6.5 Saves
- **Two sites, two saves.** Progress lives in `localStorage`, under one versioned key (`toko2.meta.v1`). The itch page and the GitHub Pages site are different origins, so they keep separate saves.
- **SAVE CODE.** Under OPTIONS, PLAY RECORD's neighbour copies the whole save as text, and LOAD CODE pastes it back. It is the same handover PLAY RECORD already uses (copy, share or file).
- **Old saves stay.** A save from before the meta builds its level from what is already there (rooms cleared, the crown, RECORDS), so a returning player doesn't start at LV 1.

### 6.6 Languages
- **en/ja/fi for every string.** A generated room's title is composed from translated parts (goal, mod, world), never from free text.
- **Room names are not translated**, as now.

## 7. Building it: phases, smallest first

Each phase ships on its own, with its own gates.

| Phase | What | Size | Proves |
|---|---|---|---|
| **0** | TODAY card around the existing run. Countdown, share line with a grade strip, CALENDAR stamps in RECORDS. | S | The door and the habit, with no new gameplay |
| **1** | TODAY'S ROOM. `scripts/calendar.mjs` (generator + bot filter + lines), `daily/<quarter>.json`, and `test/calendar.mjs`: every day loads, has lines, passes the strategy and orientation checks. | L | Variety every day, measured |
| **2** | THE WEEK'S GAUNTLET, built from the same calendar. | M | Range, and a weekly shape |
| **3** | MODS. Unlocked by campaign rooms at C, multipliers measured by bots, scores kept apart. | M | §4's portable-strategy gap closed |
| **4** | DROPS + LEVEL + LOOKS (splatter, drop, burst, title floor, jukebox), and the old-save carry-over. | L | Something builds up, all looks |
| **5** | GEL FILE + FEATS. | M | The long tail |

**Gates for every phase:** the smoke (both backends), the bare-node suites, `test/campaign.mjs`, and both orientations. Phase 1 adds `test/calendar.mjs`. Phase 4 adds a save-migration test from a v165 save.

## 8. Left out on purpose (say if you want them back)

- **Power upgrades, starting loadouts, or a roguelike deck** in the score modes (rule 1). If wanted, they belong in a separate mode with its own bests. That is a new-mode decision of its own, like Sektori's deck.
- **A global leaderboard.** It needs a server, and a client-side game can't stop a forged score. The share line is the leaderboard for now. If wanted later, a weekly board through the existing Google Sheets sink is possible, as a separate decision covering privacy and cheating.
- **Daily task lists** ("kill 40 hoppa"). Replaced by TODAY'S ROOM and FEATS (§3.2).
- **Limited-time rewards and streak counters** (rule 4).
- **Push notifications.** A browser game on itch shouldn't ask.
- **The Godot port.** It follows when the browser build has played this out (`toko-drop-godot/CLAUDE.md`).

## 9. Questions for the owner, one at a time, in this order

1. ~~**No power in score modes.**~~ **Answered A (owner, 1 Dec 2026):** everything earned is new asks, looks and knowledge, never strength. §2 rule 1 is LOCKED (DESIGN.md decision log).
2. ~~**TODAY'S ROOM.**~~ **Answered A (owner, 2 Dec 2026):** TODAY holds today's run and a generated room (§3.2 LOCKED).
3. ~~**The weekly.**~~ **Answered A (owner, 6 Dec 2026):** the five-room gauntlet ending on a boss (§4 LOCKED; built in v167).
4. ~~**Unlocked mods.**~~ **Answered (owner, 6 Dec 2026):** yes, unlocked at **C**, and named **MODS**, a run with them **MODIFIED** (owner, "Mods or modified"; §5.2 LOCKED).
5. ~~**The level's rewards.**~~ **Answered A (owner, 6 Dec 2026):** splatter, drop looks, kill bursts, title floors and the jukebox (§5.1 LOCKED).
6. ~~**Phase order.**~~ **Answered "closer to B" (owner, 6 Dec 2026):** the daily room (Phase 1) first, with only the part of Phase 0 it needs (the TODAY card's RUN and ROOM rows); the week strip and the calendar after.
