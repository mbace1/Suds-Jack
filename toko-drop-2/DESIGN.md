# Toko Drop — design authority (producer) · 2.0 + Zero

**Status:** living producer design doc · promoted 11 Nov 2026 into `toko-drop-2/DESIGN.md`  
**Producer:** D-sign  
**Repo path:** `toko-drop-2/DESIGN.md`  
**Playable tree:** currently on the `gh-pages` branch of `mbace1/Suds-Jack` (not a top-level folder on `main`). This doc is also kept on `main` under `toko-drop-2/` so agents starting from `main` can find it.  
**Live:** https://mbace1.github.io/Suds-Jack/toko-drop-2/

### Relationship to existing canon

**Defers to:** root `GDD.md` (classic Drop), `TOKO_DROP_ROADMAP.md`, `toko-drop/RUSH_DESIGN.md` / port briefs, live **`toko-drop-2/VERSIONS.md`** on `gh-pages`, Godot `toko-drop-godot/CLAUDE.md` (JS leads gameplay; Godot pushes graphics/physics).

Workflow on `gh-pages`: [`docs/ACTIVEPRODUCER.md`](docs/ACTIVEPRODUCER.md).

This file only adds **Decision 10 Nov 2026** lane split and merge rule. Classic cabinets-on-hold and curriculum notes in the roadmap stay until separately revisited.

---

## 1. Vision

Twin-stick swarm survival where gels and corpses fight back. **2.0** is the gameplay product; **Drop Zero** is a visual/tech lab. Parts of Zero **may** later land in 2.0 only by joint decision.

---

## 2. Pillars

1. **Keep the feel that already works** (**Decision 10 Nov 2026**) — 2.0 adds **challenge and strategy**, not a different fantasy.
2. **Corpses / gels matter** — classic GDD identity.
3. **Two play fantasies in 2.0:** Arcade pressure vs Campaign puzzles (below).
4. **Zero explores look and tech** without silently rewriting 2.0 systems.
5. **No unilateral Zero→2.0 merges** (**Decision 10 Nov 2026** + ACTIVEPRODUCER §3b).

---

## 3. Structure

### 3.1 Toko Drop 2.0 (Claude) — SHIPPED base, evolving

**Live:** https://mbace1.github.io/Suds-Jack/toko-drop-2/ (~v130). Already has **basic environment art that looks much better** than earlier Drop (**Decision 10 Nov 2026** note).

| Mode | Role (**Decision 10 Nov 2026**) |
|---|---|
| **Arcade** | Which **waves** and **enemy types** are introduced **when** |
| **Campaign** | Individual **timed challenges**, each unique, with more **variety** and fun **modifiers / limitations**; some challenges **double as strategies** usable in Arcade |

HARD / HEAT / rooms / bosses already exist in 2.0 VERSIONS — treat as SHIPPED systems under this framing unless a brief changes them.

### 3.2 Drop Zero (Codex) — LOCKED-NOT-BUILT as a located tree

**18 Nov 2026: not attached to 2.0.** Mikael: "drop Zero is not attached to this project, it's just a test." Nothing here needs finding; the rest of this section is kept as the record.

**Role (**Decision 10 Nov 2026**):** lab for a **great HD visual style pushed to its limits** (may or may not become cel shading or other looks), plus **physics**, **enemy division**, and **tech exploration**.

**Status:** codebase **not found** on disk / Pages (branch name `codex/toko-drop-zero-court` is behind main with no unique files). Authority for Zero cannot deepen until Mikael points at a path or zip.

### 3.3 Classic Drop + Godot

Classic `toko-drop/` remains the historical / hub v221 lineage. Godot port follows JS gameplay; may push presentation. Not the same as Zero.

### 3.4 History of Twin-Stick — SHIPPED v198

Asked for by Mikael (24 Dec 2026), who then called it "a short mode and a demo for td2 0" (25 Dec). An interactive homage reel that names the real games: thirteen stops from 1982 to 2017 play by themselves and can be taken over at any moment, then the real 2.0 plays itself until something is pressed. No grades, bests or saves. How it works and what is still open: [`docs/HISTORY_OF_TWIN_STICK.md`](docs/HISTORY_OF_TWIN_STICK.md).

---

## 4. Gaps vs current build

| Design | Build | Gap |
|---|---|---|
| Zero as HD visual/physics lab | Tree not located | None: Zero is a test, not attached to 2.0 (18 Nov) |
| Campaign challenges as portable Arcade strategies | Campaign rooms + mutators exist; "strategy export to Arcade" not named as a system | Design + plumbing |
| Joint merge process | No producer checklist yet | Process |
| Arcade = deliberate enemy/wave curriculum | Wave directors exist; "history of gaming" curriculum still open in roadmap | Content design |
| Daily/weekly challenges and progression (owner, 1 Dec 2026: "Plan a system…") | DAILY run (v118), grades, crown, RECORDS; nothing builds up across sessions | [`docs/CHALLENGES_AND_PROGRESSION.md`](docs/CHALLENGES_AND_PROGRESSION.md): all six §9 questions answered (decision log, 1–6 Dec). **SHIPPED:** TODAY'S ROOM (v166), THE WEEK'S GAUNTLET (v167), the share line's week strip (v178), the CALENDAR in RECORDS (v179). **LOCKED-NOT-BUILT:** MODS, DROPS and the level's looks. GEL FILE and FEATS stay PROPOSAL |

---

## 5. Decision log

### Decision 10 Nov 2026 — 2.0 feel + Arcade/Campaign + Zero lab + joint merges
- **Mikael (paraphrase):** 2.0 keeps the already-good feel and adds challenge and strategy. Arcade = which waves and enemy types are introduced when. Campaign = individual timed challenges, each unique, with more variety and fun modifiers/limitations; some double as strategies for arcade. Drop Zero (Codex) = lab for a great HD visual style pushed to its limits (may or may not translate to cel shading or other looks), plus physics, enemy division and tech exploration. 2.0 (Claude) = gameplay and systems; already has better basic environment art. Merges from Zero to 2.0 are decided jointly by Mikael and the producer.
- **Locks:** as above.
- **Extends:** GDD / 2.0 VERSIONS; does not invent Zero's missing tree.

---

### Decision 10 Nov 2026 — Campaign ↔ Arcade link
- **Mikael:** "Many of the bigger beats in the campaign are enemy or wave variations you see in the arcade. It's up to the player to play either and see them."
- **Locks:** no equip/loadout system; the link is **shared enemy/wave variations** — campaign set-pieces showcase arcade threats, discoverable in either mode, in any order.

### Decision 10 Nov 2026 — Release candidate and hub
- **Mikael:** Eventually 2.0 will be the release candidate. The hub is just a dev tool; once more games are public, it should be made public, or a similar concept with a new version.
- **Locks:** 2.0 = future release candidate (classic is not the ship target); hub = internal dev tool for now, public hub/portal later when more games are public.

---

### Decision 15 Nov 2026 — Sakurai skill adopted for 2.0
- **Mikael:** "https://github.com/kociden/sakurai-skill — Add this to Toko Drop 2.0 and aim to design accordingly."
- **Locks:** 2.0 is designed and reviewed through the Sakurai principles (§6). Coding agents load the skill, cite the chapter, and bring design questions back to D-sign/Mikael. The mappings in §6 stay **PROPOSAL** until Mikael picks. Pillar 1 (keep the feel) wins on conflict.
- **Caveat:** the skill is an unofficial AI summary (in Japanese) of Sakurai's videos, not his words.

### Decision 18 Nov 2026 — answers to the Sakurai-lens questions (§6)
- **Mikael, in his words, question by question:**
  1. Entering a new world: **"fresh"**, i.e. a breath first, not a continued squeeze. This matches 15 Nov (full health on arrival).
  2. Hitstop: **"no hitstop"**. This matches 15 Nov ("no need for any freezes"). §6 row 8's hitstop proposal is **rejected**. Big bosses get elaborate deaths instead (v154).
  3. What a boss is: **"strategic bullet wave, weak spots etc. General boss design."** A boss is a pattern to read with a weak point to find, not an hp wall. It builds on v154's three phases.
  4. The campaign's first minutes: **"simplest strategy, riding difficult tiers and more complex strategy. The first 3rd should have some finished but not tested."**
     - Producer's reading, to be confirmed by Mikael: room 1 asks for the simplest strategy. The campaign then climbs in difficulty tiers, each asking for a more complex strategy.
     - The first third of the rooms are built but not yet playtested.
  5. World identity versus even difficulty: the question as written **made no sense** to Mikael. It needs re-asking in plain words (see §7).
- **Drop Zero:** "made by Codex". Its location is still not given.
- **Locks:** answers 1–3. Answer 4 is a direction pending confirmation of the reading.

### Decision 18 Nov 2026 (later) — bosses either way; played on a phone; ship checklist
- **Mikael:** "Bosses can be one or the other." "I have played it on a phone." "Write the ship checklist into DESIGN.md."
- **Mikael, later the same day:** "I'm doing the html publish for donations." 2.0 goes on itch.io as an HTML game, free with donations, starting at v155.
- **Locks:**
  - A boss is **either** a puzzle (a pattern to read, a weak point to find) **or** an endurance wall (outlast it). Each boss is designed as one or the other, on purpose, and its kind is written down. This widens answer 3 above, which asked for the puzzle shape only.
  - The owner has played 2.0 on a phone. Which phone, which build and what he found are not recorded yet.

### Decision 18 Nov 2026 (evening) — the §7 questions answered
- **Mikael, question by question:**
  1. Swarms: "let's look into world specific enemies, but otherwise there are tons of enemies anyway to use in waves."
  2. The campaign climb: "that's the general direction yes, start pretty easily and then add challenge and strategies. Fun twists and slightly easier bits every once in a while, rollercoaster of difficulty."
  3. The phone: "I have only tested on Pixel 10 pro." Could he reach ROOMS and OPTIONS on a result card held sideways: "I think so."
  4. itch release status: "in development."
  5. Drop Zero: "drop Zero is not attached to this project, it's just a test."
- **Locks:**
  - World-specific enemies are worth a look: a world's own species can take a bigger share of its swarm waves. The rest of the roster stays in the waves; this is a direction to explore, not a rule that every swarm is the world's own.
  - The campaign starts easy and adds challenge and strategy as it goes, with fun twists and easier stretches along the way: a roller coaster, not a ramp. This confirms answer 4 of the earlier 18 Nov entry and matches the 11 Nov roller-coaster decision.
  - The only phone tested is a Pixel 10 Pro (Android). No iPhone yet.
  - itch.io release status: **In development**.
  - Drop Zero is not part of 2.0 (§3.2).

### Decision 18 Nov 2026 (night) — the pause menu is for players; v156 waits for the rest
- **Mikael:** the pause menu "is insanely cluttered and not for the public". "Pause menu needs a restart if you want to abandon run but no enemy card. Please think logical here and you can always check what 1.x has done." "No need to ship 156 untill all are fixed." Also: "the controls aren't as good as 1.x", the start menu is "a bit" messy, and the announcer is "ancient" with "no voice announce that I recorded".
- **Locks (built on the work branch, not shipped):**
  - The pause menu is PAUSED · RESUME · RESTART · SETTINGS · QUIT. There is no enemy card on it; the result screen keeps its GOT YOU card. RESTART is the result screen's AGAIN for an abandoned run: the run is recorded as quit, then the same mode starts again.
  - SETTINGS (renamed from OPTIONS, and the title's MENU button) is 1.x's settings page plus music, language and the two thumb controls. Since 19 Nov (owner: "Should be neat list of toggles or options") it is a LIST, one row per setting, its name on the left and its value on the right, under three headings: SOUND, CONTROLS, GENERAL. RECORDS appears there only from the title. Every other switch moved to a DEVELOPER block shown only with `?dev`. Nothing was removed.
  - The announcer (owner: "The robo voice is ok, could be a lot better. The issue is what he says, those are from the Smash tv mode"). Its lines are rewritten for 2.0: gel and splats, the world you land on by name, the boss by name. None of SMASH TV's game show is left (studio, contestant, prizes, money, the mop). The robot voice stays.
  - The owner's recorded shout ("TOKO DROP — START SHOOTING!", 1.x's v121) plays on arriving at the title, as in 1.x, with its own INTRO VOICE switch in SETTINGS (on by default) at the announcer's volume. It is carried in the code (`js/introvoice.js`), so the single-file itch build has it too.
  - The controls (owner, 19 Nov: "not responsive enough, not enough directions of shooting ... feels like there are major directions but it's currently shooting at 16 sub directions instead of closer to 360 degrees"). Nothing in the code rounds the aim; the cause is the touch stick both builds had: its centre stays where the thumb landed, so a thumb drifted 100 px out turns the aim only ~18° for a 30 px circle of the thumb. The sticks now FOLLOW the thumb (TUNING.input.follow): past 45 px (aim) or the stick's radius (move) the centre is dragged behind it, and the same circle turns it 59°. On by default; ?dev's STICK FOLLOW turns it off to compare. **PROPOSAL until the owner has felt it on the Pixel.**
  - The camera trails the hero less: `TUNING.camera.follow.tau` 0.22 → 0.1 s. 1.x's camera stood still; 2.0's (v104's zoom) eases after the hero, and a walking hero ran 1.26 m ahead of the view (more than its own body) before it caught up. Now 0.55 m. **PROPOSAL until the owner has felt it.**
  - SETTINGS' HAND is MOVE WITH (LEFT THUMB / RIGHT THUMB) and STICK is STICK SIZE (owner, 19 Nov: "Hand, stick?", then "Ok" to the names).
  - The start menu (owner: "a bit" messy) is one family: ARCADE, CAMPAIGN, DAILY (and CONTINUE) are the same full-width boxes with one short line each; HARD and START AT (was FROM WORLD) are rows under ARCADE like SETTINGS' (name left, switch or value right); SETTINGS is a row last. The order is the owner's (v89): ARCADE, HARD, CAMPAIGN. A phone held sideways keeps two columns, both fitting without a scroll.
  - No announcer for now (owner, 19 Nov: "No announcer needed for now"). The commentary voice is off for every player, whatever was saved, and its two rows are out of SETTINGS; `?dev` keeps the switch to try it, and its new lines stay in the code. The owner's recorded INTRO VOICE stays, with its own row.
  - v156 ships once the menus, the announcer (the owner's recorded voice) and the controls are all fixed.

### Decision 18 Nov 2026 (night) — the itch upload is one .html file
- **Mikael:** "Just .html for now." Then, after uploading v155 to itch: "It works well."
- **Locks:** the itch upload is a single file, `tokodropv<N>.html`, built by `tools/itch-html.cjs` (AGENTS.md, "The itch.io upload"). No zip unless he asks. v155 is live on itch this way and plays.
  - §8 is the ship checklist. The percentage to shipping is counted off it, not judged.

---

### Decision 19 Nov 2026 — bosses take turns: endurance, then strategic
- **Mikael**, asked whether a boss is a puzzle or an endurance wall: "make first boss endurance, second strategic, and so on".
- **Locks:** world 1's boss is an endurance boss, world 2's strategic, and so on. Endurance: TWIN PRISMS (1), MAW (3), KETTLE (5), BERG (7), OMEGA (9). Strategic: CURB KING (2), BLISTER (4), PIKE (6), ANGLER (8). This settles answer 3 of 18 Nov ("strategic bullet wave, weak spots") and the later "one or the other": both kinds, by turns. Sakurai §2 (#105, alternate the problems with the walls) and §1 (#009, squeeze then release).
- **What each kind means** (producer's reading, built in v157 behind `?bosskinds=off`; the details are **PROPOSAL** until Mikael has played them):
  - **Endurance:** a clock you outlast. The boss's bar is the clock and empties on its own; hitting it takes time off, but at most 30%. Graded on the hits you took (S none, A one, B two).
  - **Strategic:** armoured except in a window its own pattern opens (the ring under it is magenta when open, slate when shut). Graded on time.
- **Still open for Mikael:**
  - Whether the campaign's boss rooms (PACK ICE, BOIL OVER, THE DEEP END) follow the same call. They are as they were in v157.
  - The windows (CURB KING dazed after landing; PIKE lining up or stunned; ANGLER telling or resting) and the endurance holds (30–44 s) are first cuts, measured with bots only.

### Decision 19 Nov 2026 (later) — room 1 eased by fairer spawns; two games, landscape and portrait
- **Mikael**, after playing FIRST LIGHT (campaign room 1): "it was quite challenging as I could not be[at] it even for the lowest tier. I like the challenge but we might want to bring it down a little bit. The biggest impact on this would be how the enemies spawn. They shouldn't spawn too close and also could avoid the direction of movement slightly."
- **Mikael:** "At some point we also have to reconcile that we are making 2 games, landscape and portrait. Both need to be tested equally and steam will get landscape and mobiles likely both."
- **Locks:**
  - Campaign bodies arrive **fair** (v157, `sim/fairspawn.js`, `TUNING.fairSpawn`, `?fair=off` to compare). A body never arrives within 5 u of the hero, nor (while the hero moves) in a 35° cone ahead of it out to 9 u. Its authored point is kept when fair. Otherwise it moves to the nearest fair mirror or turn of that point, so the room keeps its shape and its count and timing. A boss is left where its room puts it. Sakurai §2 (#211: never put the player into danger they could not see coming).
    - Measured with a roaming hero (a loop near the walls, 30 seeds): in FIRST LIGHT 14% of bodies had arrived within 5 u and 9% ahead; with the rule, 0.2% and 0.7%. Hits fell from 0.8 a run to 0, and the score rose from 50k to 54k (the C line is 44k). Across all 36 rooms, close arrivals drop in all but the four whose close bodies come from splits and broods.
  - **Two games, tested equally.** Landscape is a game and portrait is a game. Steam gets landscape; phones likely get both. Every test that runs one runs the other. From v157 the browser smoke walks the same menus, pause, settings and campaign upright as sideways, in `--quick` too, and `scripts/room-tiers.mjs --portrait` plays every room turned.
- **Still open for Mikael:**
  - Whether ARCADE gets the same fair-spawn rule. Its bodies come in on the arena's edge at 1.x's ring with no keep-out; v157 leaves that as 1.x had it.
  - Whether FIRST LIGHT's score lines should also come down. They are the bots' (C is the rough bot's median, 44k), and a person scores below the rough bot. The spawn rule eases the room without moving the lines.

### Decision 19 Nov 2026 (evening) — the grades are a climb: F, D, C, B, A, S
- **Mikael:** "S- tier should be possible in all campaign levels. F likely for first 2 or so tries, the D and C.. only after really great runs should get B, A, and really practice gets you an S. Sometimes proper strategy should earn you A or S a bit more easily. This is a way to teach strategies." Asked whether similar games use a D: they do. Devil May Cry, osu! and Sugary Spire all put D at the bottom of a clear, and Sonic Adventure 2 goes down to E. Then: "Go ahead, fix it all. Also there is a fail state."
- **Locks (v157):**
  - **F is the fail state**: a run that did not get through (dying, the clock, the heart, a hit in a no-hits room). The room card still says why.
  - **D is getting through**: a clear under the C line, where it used to be an F (this replaces 27 Oct's "F is a small but still challenging score"). A D opens the next room.
  - C, B, A and S stay on the bots' lines: C the rough bot's median, B the average bot's weaker quarter, A the average bot's median, S the sharp bot's median. For a person, B and A are great runs and S is practice.
  - Every room's S is checked reachable: the sharp bot gets through every room and its median is the S line (scripts/room-tiers.mjs, both orientations).
- **Answered 20 Nov (below):** "proper strategy should earn you A or S a bit more easily". Each room names what it teaches (`plan.teaches`, `plan.strategy`). A room could pay a bonus when it is played its way, for example killing in order in IN ORDER, or dashing the gates in GATE RUN. Which rooms, and how much, is Mikael's call. No bonus: the room itself pays its strategy.

### Decision 20 Nov 2026 — arcade spawns, the strategy pays by itself, Steam is the landscape game
- **Mikael**, on the open questions of 19 Nov:
  - 2, should ARCADE get the fair spawns too: **"yes"**.
  - 1, whether the campaign's boss rooms copy the arcade bosses: asked to check first. Three use an arcade boss's behaviour (BOIL OVER: KETTLE, PACK ICE: BERG, THE DEEP END: ANGLER), each in its own arena, at its own health, in its own swarm. Two are bosses of their own (THE SLUDGE: SLUDGE CUBE, SIREN: SIREN). All five fight v153's single rage. Which kind each takes is still Mikael's call.
  - 3, a strategy bonus: **"by default a strategy followed is optimizing in a way that may otherwise not happen."**
  - 4, Steam: **"steam landscape is the exact same as all landscape versions and can use m/kb or controller."**
- **Locks:**
  - ARCADE, HARDCADE and DAILY bodies arrive fair, like the campaign's (v158). Measured with the human-like bots (`scripts/curve.mjs`) it is neutral to slightly better.
  - **The first boss eased back** (v158, found measuring the spawns). As an endurance boss at 30 s, the TWIN PRISMS took world 1 from 100% cleared to 67% for the average bot, so its hold is 20 s now (96%).
  - **No strategy bonus.** Following a room's strategy is itself the way to optimise its score: a room is built so that playing it its way scores what playing it otherwise cannot. This is a rule for designing rooms, not a mechanic. A room whose S line can be reached as well without its strategy is a room to look at. Sakurai §1 (#191: risk and return close together) and §4 (#244: the tutorial lives inside the real game).
  - **Steam is the landscape game, unchanged.** There is no separate Steam build or Steam-only feature. It plays with mouse and keyboard or a controller, as every landscape version does (both SHIPPED).

### Decision 21 Nov 2026 — the campaign's boss rooms take the kinds; a bot that plays the room's way
- **Mikael:** "1 yes" (the campaign's boss rooms follow their arcade boss's kind, and THE SLUDGE and SIREN take the suggested ones), and "5 yes" (a bot that plays each room with and without its strategy).
- **Locks (v159):** THE SLUDGE, BOIL OVER and PACK ICE are endurance rooms; THE DEEP END and SIREN are strategic. SIREN's window is its scream: open while it inhales and for a moment after.
- **First result of the strategy rule:** a bot that reads a boss's window clears THE DEEP END every time, one that does not 21% (sharp) to 54% (the weakest, at the lower health). The bot that plays every room with and without its strategy is next.

### Decision 21 Nov 2026 — room questions are Claude's to answer; rooms go by number
- **Mikael:** "Ask me only design questions 1 at a time", then "Campaign rooms just have simple numbers", and "Recommend and choose will be the answer to all room questions." So a question about one room is answered by the agent, recorded here, and not brought to Mikael; a campaign room is named by its number (1–36).
- **Room 1 (v160):** asks for no strategy: it teaches the controls (move, shoot, stay alive). It named aim, and leading a shot does nothing against GLOBBOs.
- **Rooms 20 and 31 (chosen, not built):** room 20 is to reward the back to the wall (a CLOAKER cannot take a flank point past a wall), room 31 the change of rooms (a DRAPER's curtain stops at the corridor). Measured again with the ordinary player first (v160 `scripts/strategy.mjs`): their strategies already decide whether the AVERAGE player gets through (room 20: 12 of 12 with, 9 without; room 31: 12 with, 8 without, at a fifth of the score). The sharp player is the one who does not need them, so neither is built until the sharp player's score is the question.
- **What the report can and cannot see:** the bot plays a room's "priority" only as a hunt's quarry, a shield, a plate and a boss's window, so a room whose priority is anything else (room 3's "shooters first") reads as no difference whatever the room does. A blanket "shooters first" for the bot was tried and dropped: it lowered the sharp bot's score in most rooms (about 20 of 36), and in room 35 it took its rate of getting through from 100% to 58%. Such a room is taught to the bot one room at a time (as THE DEEP END's bait was), or answered by a person playing it.

### Decision 21 Nov 2026 — aim means hitting what is hard to hit
- **Mikael:** "A". Of the five strategies, AIM is not leading a slow body (it does almost nothing: the bots score about the same without it, and 7 of the 11 rooms the v160 report still flags name aim). An aim room brings in bodies a sloppy shot misses — fast crossers, small targets, dodgers, a weak spot — so precision and leading pay. The fix is in what the 17 aim rooms bring in, not in the rules of shooting.

### Decision 21 Nov 2026 — an endurance room is graded on score, time and hits, as one number
- **Mikael:** "Score and time, and hits taken", then "A" (one number, not three grades).
- **Locks (v160):** a campaign endurance room's score is its play score + 600 a second cut off the boss's clock − 15% of it for each hit taken in the room; the room list shows the three parts. The room's seconds left no longer pay there (the clock fixed them: room 9 paid every bot 10,750). Rooms 9 and 27 ask for twice the boss's health in damage for the whole 30% cut; room 34 once.

### Decision 22 Nov 2026 — the rooms the bots cannot read go to a playtest
- **Agent's call (room questions are the agent's, 21 Nov).** After v160/v161 the strategy report flags 6 rooms. Rooms 4 and 16 stay: their strategy pays the first-timer. Rooms 9 and 14 stay as they are and go to Mikael's playtest list: no bot is ever hit in them, so no choice a bot makes moves the result, and a human's read is the only measurement left (rooms 9 and 14 also hold the only "movement + priority" and "priority + risk" pairs of worlds 2–3, so they cannot be re-tagged without breaking the strategy curve). Rooms 22 and 34 then paid once the report stopped counting "hold the middle" as playing without positioning (it is room 22's positioning). Room 20 moved its second five CLOAKERS 20 s sooner so the hunt can end early; room 31 joins 9 and 14 on the playtest list (the bots kill every DRAPER before its first curtain).

### Decision 22 Nov 2026 — room 1 eases under the same rule; worlds 7–9 change shape, not pressure
- **Room 1. Mikael:** "B" — room 1 follows every room's rule (an F is likely the first try or two) but is built easier than now, so a few tries are enough. Fixed difficulty: nothing changes with the number of tries ("Do you mean to dynamic all change difficulty based on number of tries?" — no). No bot can measure it (even a bot weaker than the first-timer gets through 23 times in 24), so the easing is by design and Mikael's playtest is the check: a quarter fewer GLOBBOs, the walkers 10% slower, the fronts' rhythm kept (v162).
- **Worlds 7–9. Mikael:** "Yeah that sounds a bit too hard" (to more pressure after world 6), then "A for both": from world 7 the waves change SHAPE — new mixes (a heavy with escorts, pairs that cover each other, a world's own rule as the ask) — at about world 6's pressure. Speed and fire clocks stay capped. Not built yet.

### Decision 23 Nov 2026 — every arcade world has its own enemies
- **Mikael:** "Go ahead, world specific enemies" (the 22 Nov question: A, a signature enemy or two per world, seen mostly there). Each world already had a kind of its own; it now comes about twice as often, and one shared kind that fits the place is favoured there too (v163). The worlds should stay as hard as they were: measured with `scripts/curve.mjs` before it ships.

### Decision 1 Dec 2026 — no separate source repository
Owner: "Really don't see any need for new repo at this point." 2.0 is worked on in Suds-Jack's `toko-drop-2/`, which has held its tests and scripts since 19 Nov. The §8 item asking for `mbace1/toko-drop` is struck. The pre-v153 history stays in the git bundle on branch `ccr-bc9acb4a-ydet19`; keep that branch as the archive.

### Decision 1 Dec 2026 — room 12 asks for aim and position (Claude's room call)
- **UNDERTOW (room 12)** asked for position and movement; neither changed what either bot scored. On the current, what is hard to hit is a body the floor is carrying, so the room's skill is **aim** (DESIGN 21 Nov: aim is hitting what is hard to hit) — without leading, the sharp bot's score halves. Its **position** is a step downstream of the pack, so the current brings the bodies onto the gun close. Both pay both bots (v164). Owner: "move on to room 12" under "Recommend and choose will be the answer to all room questions".

### Decision 1 Dec 2026 — nothing earned makes a score mode easier
- **Mikael:** "A", to [`docs/CHALLENGES_AND_PROGRESSION.md`](docs/CHALLENGES_AND_PROGRESSION.md) §9 Q1.
- **Locks:** what a player earns is new asks, looks and knowledge, never strength. ARCADE, HARDCADE, DAILY and the campaign's rooms stay comparable between players and between a player's own runs. Difficulty may be turned *up* for score (MODS, §5.2), never bought down. The rest of that plan stays PROPOSAL; its questions 2–6 come one at a time.

### Decision 2 Dec 2026 — TODAY holds a daily room next to the daily run
- **Mikael:** "A", to [`docs/CHALLENGES_AND_PROGRESSION.md`](docs/CHALLENGES_AND_PROGRESSION.md) §9 Q2.
- **Locks:** the title's DAILY becomes TODAY, with today's run (v118, unchanged) and TODAY'S ROOM: one goal, one mod or rule, one arena shape, one world's look, built from the campaign's parts. The rooms are generated offline a quarter at a time, kept only where the bots pass them (C reachable, the strategy pays, both orientations), and shipped with their measured lines (plan §3.2). Nothing is generated in the browser. The weekly, MODS, the level's rewards and the phase order are still PROPOSAL.

### Decision 6 Dec 2026 — MODS: campaign mods unlock into ARCADE at C; a run with them is MODIFIED
- **Mikael:** "Sure but don't call [it] a dare. And unlock at C", to [`docs/CHALLENGES_AND_PROGRESSION.md`](docs/CHALLENGES_AND_PROGRESSION.md) §9 Q4.
- **Locks:** a room's mod unlocks for ARCADE when that room is cleared at **C** (the plan said B). Switched on before a run, each raises the score multiplier, and those scores are kept apart from the plain best (plan §5.2). Not in TODAY's run. **Not called DARES.** Named after the owner's "Mods or modified" (6 Dec): the feature is **MODS**, and a run played with any is marked **MODIFIED**.

### Decision 6 Dec 2026 — what a level gives
- **Mikael:** "A", to [`docs/CHALLENGES_AND_PROGRESSION.md`](docs/CHALLENGES_AND_PROGRESSION.md) §9 Q5.
- **Locks:** the drop LEVEL's rewards are splatter colours, drop looks (tint, rim, trail, face), a bigger kill burst for S grades and boss kills, title floors (any world reached) and world music on the title (plan §5.1). All looks, never strength (Decision 1 Dec). A few MODS may also come from levels. The pace and the order of the list are tuned when it is built.

### Decision 6 Dec 2026 — the daily room is built first
- **Mikael:** "Closer to B", to [`docs/CHALLENGES_AND_PROGRESSION.md`](docs/CHALLENGES_AND_PROGRESSION.md) §9 Q6 (A: Phase 0 first; B: the daily room first).
- **Locks:** TODAY'S ROOM (Phase 1) is built first, with only as much of Phase 0 as it needs to be played: the TODAY card with its RUN and ROOM rows, and the room's result. The share line's week strip and the calendar follow. The weekly (Q3) is still open.

### Decision 6 Dec 2026 — the weekly is a five-room gauntlet ending on a boss
- **Mikael:** "A", to [`docs/CHALLENGES_AND_PROGRESSION.md`](docs/CHALLENGES_AND_PROGRESSION.md) §9 Q3 (A: five rooms ending on a boss; B: a weekly ARCADE run with the week's mods; C: no weekly yet).
- **Locks:** THE WEEK'S GAUNTLET (plan §4): five rooms in a row, the same for everyone from Monday 00:00 UTC to the next, one set of three hits for the whole chain, the fifth a boss room. The score is the five added, graded once; unlimited tries, the best counts; RETRY starts from the first room.
- **Room questions decided here (the owner's standing rule: room questions are the agent's to decide and record):**
  - **The four before the boss** come one from each of the daily room's bands (the gentlest third, the middle, the hardest, a showcase floor) and are played in order of difficulty, so the chain climbs and then the boss squeezes.
  - **"A tier harder"** (plan §4) is the twist on every room, the boss's included, with no twist twice in a week, plus the three shared hits. Nothing else is made harder.
  - **Kept only where the bots pass it:** every room passes the daily room's two checks, and the average bot gets through the whole chain on three hits at least half the time, both ways round. The lines come from the chain's total.
  - **No bonus for hits left.** Each room's own score already pays for playing clean (heat), and a second reward for the same thing would double-count it.

### Decision 18 Dec 2026 — polish rounds toward itch.io; every version to the site and Sharez, the itch file every 10 or 20
- **Mikael:** "I'm looking at new polish rounds for itch.io and at least 10 versions on Sharez", then, to the agent's stated reading (polish versions of 2.0 toward the itch.io release, each also put on Sharez): "Yes, always keep suds and Sharez updated. Only ship itch.io every 10 or 20 versions".
- **Locks:** A run of polish versions (v168 on), at least ten. **Every version** ships to `mbace1/Suds-Jack` (the live site on `gh-pages`, then `main`) **and** to `mbace1/Sharez`, whose `toko-drop-2/` is a copy refreshed from the live tree by a PR there. **The itch.io file is not built every version any more:** `itch/tokodropv<N>.html` is rebuilt every 10 or 20 versions. This replaces 19 Nov's "keep the folder up to date" for the file; the kit's other parts follow the file.
- **What a polish round is (the agent's reading, not a lock):** an audit first (pictures at itch's frame, a phone both ways, three languages; the game framed in a longer page), then fixes for what the audit shows. No new mode, rule, score or unlock. A change to what a card says or how it is laid out is recorded in `VERSIONS.md`; anything that would change the game goes to Mikael as a question first.
- **Calls the agent made inside these rounds (not locks; Mikael can turn any of them back):**
  - v172: in a menu of two columns an arrow or a pad's direction goes to the button that lies that way, and a direction held on a pad repeats.
  - v173: **the menus have sounds** (a tick as the ring moves, two notes for a press, two for back). They are new sounds, written and measured without speakers, so they wait for Mikael's ear. `TUNING.audio.ui = 0` turns them off.
  - v174: three dots show while the game loads.
  - v175: a run's banners (a boss's acts, SWARM, HEAVY, BOSS!) have Finnish and Japanese lines. **The lines are the agent's and nobody who reads those languages has checked them**; they are in `js/gels-said.js`, `RUN_LINES`. Boss names stay names.
  - v176: on a big screen everything written is drawn larger (1.3× from 1400 × 880, 1.5× from 1800 × 1000, 2× from 2400 × 1350, 3× from 3600 × 2000). The steps are the agent's; they are the `--big` lines at the top of `index.html`'s style.
  - v177: the mouse is a crosshair over the floor during a run.
- **Where the itch file stands:** `itch/tokodropv177.html`, built with the tenth polish version, with the kit's 11 screenshots and its GIF re-shot from the same build. The next is due between v187 and v197. On itch itself the upload is still v155 until Mikael replaces it (`itch/README.md` has the five steps).

### Decision 18 Dec 2026 — the week strip, then the calendar
- **Mikael:** "Week strip and calendar? Explain", then, to the agent's account of the two (the strip a fourth line of squares on the share text; the calendar a month grid in RECORDS that only records, with no streak and nothing that resets) and its offer to build the strip first and the calendar after: "Go".
- **Locks:** Both are built, in that order, as the plan has them (`docs/CHALLENGES_AND_PROGRESSION.md` §3.4 and §5.3). Neither adds a mode, a rule or a score.
- **Calls the agent made in the strip (v178; not locks):** a D is a yellow square (the plan names none for it); only TODAY'S ROOM's line has the strip, because the squares are the room's grades (the plan drew the run and the room on one line; they were built as two).
- **Calls the agent made in the calendar (v179; not locks):**
  - **It is a button at the top of RECORDS, not a tab.** RECORDS has no tabs yet (the plan's Phase 0 tab bar is not built), and one more row on a long page would not be found.
  - **A day with only the run played shows a dash.** The plan stamps "each played day" with the room's grade and has nothing for a day with no room grade.
  - **The dot means: that day, a later try at the run beat the day's best.** The plan's words are "a dot when today's run beat that day's previous best". A first try has nothing to beat, so it earns no dot.
  - **The stamps are kept in one save of their own, `toko2.stamps`,** not under `toko2.daily.*` as the plan has it. An older build still cached in a browser deletes everything under that name after 30 days, and would delete the stamps with it.
  - **Days played before v179 are folded in from the saves still kept (30 days),** with the room's grade and no dot, because whether a run was bettered was not kept. Older days are gone and stay blank.
  - **The month can be turned only between the first month with anything in it and this one.** No blank months before the first, no months ahead.
  - **Nothing counts.** No streak, no total, no "days played" number on the page (the plan's rule 4).
  - **The words on the page** (the legend, and the Finnish and Japanese lines) are the agent's and are not reviewed. Month names and weekday letters come from the browser, in the game's language.

### Decision 18 Dec 2026 — polish the game in play
- **Mikael:** "Can you polish the game itself and all the aspects?"
- **Locks:** Polish rounds go on, now on a run itself: what it says back, how threats read, the HUD, sound, each world's look, performance, the first minute, the endings, the controls. Every version goes to the site, `main` and Sharez; the itch file at v187–v197 (the rule above).
- **What a round may not do (the agent's reading, as for the rounds before):** change a rule, a score, a balance number, a mode or an unlock; those go to Mikael as a question first. The locks stand: no hitstop and no freezes, no announcer, no glow, a body dangerous from its first step. A feel change has a switch in `TUNING` so it can be compared on a phone.
- **Calls the agent made in v180 (not locks):** the × pop, its cold flash and the LIFE BACK / BANKED / POT LOST banners show for every player (they were written inside the announcer's code and so never shown; `TUNING.hudSays.heat`, `.banners`); the last life's dot is red and beats (`hudSays.lastLife`); REDUCE MOTION holds the HUD's pops and the red edge still, and holds a big boss's death flashing at 3 a second (`bossDeath.flashCalm`). Sakurai §9 (the HUD shows what makes play easier) and §4 (every press gets a reaction).
- **Calls the agent made in v181 (not locks):** a run won holds 2.8 s, so the last boss's death plays whole before the results (`flow.wonBeat`; the owner's "Big bosses can have elaborate death animations instead", 15 Nov, and Sakurai §5: a boss kill gets its beat); a pad rumbles on a hit and on the last hit, and the run pauses when it disconnects; SETTINGS has VIBRATION; the first ×2 in a browser shows the heat line once (`hudSays.heatHint`; Sakurai §4: the tutorial lives inside the real game); what a room teaches is in Finnish and Japanese. **Not done on purpose:** a sound for the dash. It has none in 1.x either, so its silence is the feel that is kept (Pillar 1), not a gap. VIBRATION sits under SOUND, not CONTROLS, so SETTINGS fits a phone held sideways (four rows a side).
- **Calls the agent made in v182 (not locks):** a world's rule is said in one line the first time a browser meets it (`hudSays.ruleHint`; Sakurai §3, teach at the moment of need, and §11: say it once, in the band, never the middle of the fight). A line said once waits for the band, is read after 1.8 s and comes back if a banner wiped it. The d-pad walks at full speed. When the browser takes the graphics the run pauses and the fault box says so with RELOAD; picking the run up again without a reload is not tried. Not done on purpose: a mark for the dash coming back (0.75 s, 1.x has none; the owner's to ask for), and a darker shadow for the hero on the ice (tried at ×1.5 and ×3: it does not show on that floor; the hero's contrast there is a look question for the owner).
- **Calls the agent made in v183 (not locks):** the curtain's kind and the pod's name have Finnish and Japanese words in their banners (the words are the agent's, unreviewed).
- **Calls the agent made in v186 (not locks):** a tag over the floor (DASH THROUGH!, a bounty's, STEP OUT!, CLEAR THE LANE!) is moved back onto the screen when its box hangs over the edge (`pickups.label.edge` 0.96; 0 is as before). Sakurai §5: a lesson the player cannot read was not taught.
- **Calls the agent made in v185 (not locks):** a near miss is named the first time it pays (`A NEAR MISS PAYS`, once a browser, `hudSays.grazeHint`; Sakurai §5: a reward the player cannot see was not given); the heat line is cut to one row (`CLOSE, FAST KILLS HEAT THE ×`), dropping "a hit cools it", which the × says for itself when it falls; two said-once lines keep 6 s apart (`hudSays.hintGap`). The Finnish and Japanese are the agent's and unreviewed.
- **Calls the agent made in v184 (not locks):** (a fix, not a call: GELS · SDF drew no body on the driveway; see VERSIONS v184.) the hero has a thin dark rim on the ice only (`worlds.light.ice.heroRim`, switch `heroLook.rim.on`), so it can be found on a floor as pale as itself (Sakurai §4: the player's own character is the first thing to read). The owner was asked on 18 Dec whether to try it and answered "Keep going"; it shipped with before and after pictures. **Taken out in v187: the owner said no (22 Dec).** Open for the owner: a risk gate tells go from no-go by green and red alone (1.x's), which a red-green colour-blind player cannot read; a mark for the dash coming back.

### Decision 22 Dec 2026 — No dark rim on the hero (Mikael)
- **Context:** v184 drew a thin dark rim round the hero on the ice, so it could be found on a floor as pale as itself. The owner saw it before and after in the v186 trailer, said "Yes, keep the rim", then: "Actually, no dark rim".
- **Decision:** the hero has no dark outline, on the ice or in any world. Taken out in v187.
- **What stays open:** the hero is hard to pick out on the ice, and dull against the cistern's and the boiler room's floors (measured in VERSIONS v187). Any answer has to be something other than a rim, and is shown to the owner first.

### Decision 22 Dec 2026 — each world's own species in its swarms (Mikael)
- **Mikael:** "yes continue to 187", to "do v187 with the two small items, then start on each world's own enemies behind a switch?". It carries out the 18 Nov answer on swarms (above) and goes on from v163.
- **Locks:** a world's swarm waves hold its own species, the rest of the roster stays in them, and the worlds stay as hard as they were. Worlds 7-9 change shape, not pressure (22 Nov).
- **Calls the agent made in v188 (not locks):** about a quarter of the bodies; the wave opens on a pack of them; fewer bodies to pay for it; the sewer left as it is (two thirds SLUDGE already, and WORMA in a crowd is a wall); a ceiling of eight. All in `TUNING.waves.signature`. For a person to judge: whether a thinner swarm still feels like a swarm.

### Decision 22 Dec 2026 — what the picture is for: kills that tear, not confetti (Mikael)
- **Mikael:** "Latest screens look like way too busy. If we can utilize the graphics side, it should feel really gelatin physics and ripping into these shapes and real breaks rather than random confetti."
- **Mikael, asked where visual work goes first:** kills and hits, "if I had to pick 1". Then boss entrances and deaths, one wow moment per world, and the title, menus and results.
- **Mikael, on three more questions:** the hero in dim worlds is **bold** (a brighter light on him; still no rim, no glow); **splatter keeps clear of the hero**; the first look on itch.io shows **juicy gels first, clean arcade action second**, and the two swap if that does not work.
- **Locks:** a body breaks into pieces of itself; loose bits are kept few and small; live shots are the brightest small things on the floor. This replaces v102's "more goo to see".
- *Built 22 Dec (v189, for the owner to judge after playing it):* `TUNING.death.tear`, `heroLook.key`, `goo.clear`.
- **Calls the agent made in v189 (not locks):** two to five pieces by size; about a second on the floor; at most 72 at once; a dash still cuts a big body in two; the hero tears the same way.

### Decision 22 Dec 2026 — shots cut into the big jellies (Mikael)
- **Mikael:** "Better but maybe test a bigger [jelly enemy] where smaller bullets really tear into the jelly flesh." Then, on the first try: "Doesn't look natural. Think of a machine gun cutting into a block of butter, just making it a gelatin cube. Moving from left to right, not like the premade portions but actually physical deformation."
- **Mikael, asked about the physics:** one bullet **digs a groove**, also dents then tears, "sometimes maybe" knocks a chunk off; a sweep is **mostly a row of separate holes**, maybe one trench; the jelly is **firm gelatin**, with a wobble at every hit; cut through, it "kinda" **only falls at death**, with "many real physics options".
- **Mikael, on a film of three deaths (split, top slides off, topples):** "None work. If I had to choose, 1 is ok"; what is wrong: "Top gets carved into, when it should be a 3d cube with holes and chunks"; the death lasts about a second; "Imagine what it would look like from a 3rd person cam. Then we need to simplify that to an isometric view"; "Bigger cube to see impact"; "One shot enemies don't need as much details, but the look is central".
- **Mikael, not built:** a cut that sags shut "could work on a taller enemy, like the stationary lobber".
- *Built 22 Dec (v190, for the owner to judge after playing it):* `render/flesh.js`, `TUNING.death.flesh`.
- **Calls the agent made in v190 (not locks):** which bodies (size class 3 and up, or over 1.05 m round); holes land all over the face that was hit, on its least dug part; one shot in five takes a chunk off the top edge; a hole's inside is darker than the skin; the last shot always splits it (the one of the three deaths he could live with).

### Decision 22 Dec 2026 — enemies, arenas and jelly are one idea (Mikael)
- **Mikael:** "Look into the enemies and the arenas. How can we tie all these features and feels in? It's an arcade game with modern heart. Make sure campaign mode reflects it and is balanced."
- **The one idea (the agent's reading, for Mikael to correct):** *everything is jelly, and the place decides how it breaks.* An enemy is a shape to tear; an arena is what that tearing does.
- *Built 22 Dec (v191, for the owner to judge after playing it):* `render/place.js`, `TUNING.death.place`. Torn jelly takes the floor's rule (current, updraft, slip, dark, sweep) and its world's stiffness, weight and speed of melting. A look only.
- **Calls the agent made in v191 (not locks):** the jelly goes by the RULE before the look, so the 17 campaign rooms on the neon grid feel their world too; THE CORE takes the jelly of the rule that is on; big gels show more of their own colour in the five worlds that turned them brown.
- *Built 23 Dec (v192, for the owner to judge after playing it):* the campaign carries it. A room file can ask for a big body (`size`). There is one to carve in 20 of the 36 rooms and eight of the first twelve; there were none before room 13. Every campaign world has its own species in its rooms, where four of six had none.
- **Pressure taken out on purpose (v192, the agent's reading of "balanced"):** rooms 18, 22 and 28-31. The weakest bot got through none to 5% of runs there, and four of them stood in a row. The lock that "the worlds stay as hard as they were" is read as the ARCADE worlds'; the campaign is still a roller coaster, with a dip after BREATH and at THE KILN's door, and its last three rooms were not eased. The weakest bot still gets through none of SKATE or BUBBLE BATH; the learner and the average one do.
- *Built 23 Dec (v193, for the owner to judge):* ARCADE carries it too. The second wave always has one big cube (`sizes.draw.show`), a world's giant is one of its own gels (`worlds.list[].giant`), and a boss of one gel dies by coming apart where it was carved (`bossDeath.flesh`), not by flashing. The river has no giant of its own: a SALMA giant would be the weakest big body in the game. The boiler only makes STEAMA its giant where the wave already holds one; forcing it made the world easier.
- *Asked for, 23 Dec (owner):* "It could be actual physical rendering"; then "New is starting to look better but keep refining and more variations make it better"; then "try cutting along the waist of the cube. Scattering bullets are great but cubes should not always split in the middle". *Built in v194, for the owner to judge:* big bodies are lit by following the light through their flesh (`death.flesh.clear`), each kind has something set in it (`clear.kinds`), and a body comes apart one of five ways (`death.flesh.breaks`), one in seven down the middle.
- **Calls the agent made in v194 (not locks):** what is set in each kind; that about two shots in three dig along the line the body will break on; that a dash always takes the lid off; that small bodies keep the older shading for now.
- **Decision 23 Dec (Mikael, "Yes. A first, A, go to 50"), on the plan after the four-area audit:**
  - **Locks:** weapon and wave strength may change (his "yes"); old ARCADE bests stay in RECORDS, marked as from before the change, and new bests start beside them. Waves fill with more small bodies in clear shapes first; fewer, tougher giants are tried after that, on their own. Some campaign rooms hand everyone one fixed weapon; no random weapon drops in rooms. The campaign grows from 36 rooms to 50 (read from "go to 50"; the offer had been 39).
  - **The order (the agent's plan):** v195 weapons told apart, a result for a cleared room, a line on the closing wall · v196 LASER pierces, BURST thumps, SHOTGUN heavy and short, a darker ice · v197 waves with shapes, from every side; worlds' own gels act at once · v198 on: finales, the ending, the new rooms · then the CHEESE WIRE, met first in a room.
  - **He asked for this with:** "Weapons need more ideas and rebalancing. Enemy waves and designs aren't all working. Campaign is cool but incomplete. Level visuals and look still needs refinement", and "Original Toko Drop 1.x may still have lots of ideas and features to look at".
- **Decision 25 Dec (Mikael, "Go", to the plan for v199 to v207 and its one new rule):**
  - **Lock:** a world's last room is its boss's. After five F's on it the next world opens anyway; the boss stays ungraded and nothing gets easier. It holds on HARD PAIN too, for a room already cleared on the normal route.
  - **The order:** v199 finales and the ending (39 rooms) · then, a version each: rooms that hand everyone one weapon (42) · DEMOLISH and LURE (46) · six older rooms reworked · CARRY, and TOROs that crash (49) · the CHEESE WIRE's room (50), and the days and weeks redone · polish, then the itch build. (v200 was a fix, so each comes one number later than he was told.)
  - **Calls the agent made in v199 (not locks):** which boss ends which world; THE CORE as a seventh world of one room; 15% off for a hit in every boss room, so an S means a clean fight; BOIL OVER eased because it is now a door; the ending plays every time THE CORE is cleared, the end screen only the first; a world's crown, once won, is kept when the world gets a new room.
  - **Calls the agent made in v201 (not locks):** a room's own weapon is never lost or changed, so its lines compare like with like; POINT BLANK asks for 120 down, not the plan's 44 (44 took the bots 11 s), and plays under COLD GUN, because without it a careful player scored no more than a careless one; HIGH TIDE stops closing at 42% of the floor; SPRINKLER's ring is 24 of 36 s, not 20 of 32; ANVIL and HIGH TIDE are marked a little easier than planned (6 and 8), as the bots found them.
  - **Calls the agent made in v202 (not locks):** nobody can stand in PLUGHOLE's drain (it throws you to its lip), or the room plays itself; PRESSURE asks for 10, not the plan's 18, and warns for 1.2 s, not 1; HIVE's and FORGE's cards ask for risk rather than target priority, because the bots showed that is what their scores reward; FORGE lost most of its shooters, since going out to hunt is far more dangerous than holding the doorway was.
  - **Calls the agent made in v203 (not locks):** a room whose goal changed keeps its saved grade; THE BRAID asks for 20 because a cut SLUG is two; HANDS UP's bots score the same playing safe or close, so whether it rewards risk is for a person to judge.
  - **Calls the agent made in v204 (not locks):** SLEDGE has six pads, not three (the bots were through three in ten seconds), and its block kills; STRAYS asks for ten, not eight; a crash in BULLRING needs only one TORO charging, since two charging at once was too rare to plan for.
  - **Calls the agent made in v205 (not locks):** the wire is narrower and slower than first tried (at 6 m and twice the pace every bot cleared SLAB); the plan's BULWARK in a row is a row from each side instead, because a plate stops the whole wire and there was no way round it that the card could teach in a line. The wire stays out of ARCADE's pods: whether it should drop there is the owner's to say.
- **Lock (Mikael, 23 Dec: "Only credits is Toko"):** the credits, in the game, on the itch page and in the trailer, are one word: Toko. No other name. The itch page exists already (hidden; v155 went up on 18 Nov), so the next build replaces its file.
- *Built 24 Dec (v195, for the owner to judge after playing it):* step 1 of that plan, looks and sound only. Each pod has its own shot, sound and hole (`tuning/shots.js`); the walls' edge as they close (`tuning.closing`); a cleared campaign room's card (`tuning/cleared.js`); no two gels one colour (`test/colours.mjs`).
- *Built 24 Dec (v196, for the owner to judge after playing it):* step 2. LASER pierces (each body once, 2 a hit; a plate, shell or post stops it), BURST 7 rounds then a gap, SHOTGUN 7 pellets of 2 to 10 m (`hero.weapons`, the old numbers in `weaponsWas`). A third pod of the same kind keeps level 2. Moths drop fewer pods. Measured over all nine worlds with the average bot (6 seeds): hits a wave 0.33 → 0.25, a little easier; v197's crowds are meant to take that back. The snow the owner asked for twice stays, but at the rail only: **he has not yet said which he prefers** (`calmFloors.on`). ANVIL's LASER waits for the 50 rooms.
- *Built 24 Dec (v197, for the owner to judge after playing it):* step 3. An ARCADE, HARDCADE or TODAY wave has a shape (FLOOD, PINCER, LINE; `TUNING.waves.shapes`, `js/sim/director/shapes.js`), and each opens on another side than the last. World 1 teaches one at a time on waves 3, 4 and 6. A shape's small bodies are paid for with the end of the wave's ordinary mob; giants stay. Average bot, 8 seeds, all worlds: hits a wave 0.45 (v195) → 0.49, two bodies or fewer up 55% → 43% of the time. STEAMA, SKATA, GLOWA and PURP act sooner, in ARCADE only. River and deep bluer. The campaign is untouched. *Not tried yet:* tougher giants, which the owner wanted after the shapes and on their own.
- *Proposed 24 Dec, sent to the owner:* the 50 rooms, one line each: six worlds of eight and a last stand of two, a boss at the end of every world, six rooms with one weapon for everyone. None is built.
- **Open, the agent's to build: ORBIT has a score ceiling.** Nearly every run that survives it lands between 95,000 and 102,000, so no line can tell good from great and an S is anybody's (90% of the average bot's runs, 23 Dec). The room needs something a better player can earn more from; moving the lines will not do it.
- **Later (owner, 23 Dec: small bodies first, then this on the giants):** in ARCADE most big bodies are gone in 0.5 to 1.2 s, before their holes join up. Should they take about twice the shots, with fewer bodies in the wave to keep it as hard?
- **Calls the agent made in v192 (not locks):** THE VOID plays THE DEEP END before ORBIT (its two bosses stood back to back, after a jump from the world's easiest room to a wall); THE KILN plays CRUCIBLE before BOIL OVER, the harder of the two; THE ANGLER has 55 health there, not 40 (an 11 s fight became 15 s); ONE BY ONE has a second beat ending on a big cube; an S has to be earned where every bot used to get one (`scripts/lines.mjs`, `flat`), and a room under BANK no longer gives a B to a run that lost its pot.

## 6. Sakurai principles (adopted 15 Nov 2026)

**Source:** [kociden/sakurai-skill](https://github.com/kociden/sakurai-skill). It's an unofficial, fan-made AI summary of Masahiro Sakurai's YouTube series *桜井政博のゲーム作るには* and **not Sakurai's own words**. Agents load it as `.claude/skills/sakurai` (see `toko-drop-2/AGENTS.md`). Citations below use the skill's chapter (§) and video numbers (#NNN).
**Evidence base:** D-sign's playtest board: Astra's campaign and arcade playtests (11 Nov 2026, build v147; mostly read from files because of software-WebGL lag) and Toko Art's 8 room pitches, and the live `VERSIONS.md` (v153). Note that v153 (12 Nov) let a room wear any world's look. The Core now wears the core, NEEDLE wears the sewer, and 17 shaped or moving rooms wear the neon grid. That changed the *look* only. Rules, rosters, goals and clocks are unchanged, so the gameplay findings below still stand.

**Adoption (Decision 15 Nov 2026):** Toko Drop 2.0 is designed and reviewed through the Sakurai lens. The principles are a **review checklist, not locks**. Every mapping below is a **PROPOSAL** until Mikael picks. Pillar 1, "keep the feel that already works", still wins on any conflict. Feel changes ship behind a tuning toggle so Mikael can A/B them on a phone.

| # | Principle (cite) | Drop 2.0 now: follows / violates (evidence) | PROPOSAL |
|---|---|---|---|
| 1 | **Risk and return sit close together and are balanced** (§1; #006, #191, #236 "did the player do something that good?") | **Follows:** HEAT is "one multiplier, paid for risk" (v51). The dash goes through bodies (v124). HARD makes corpses fire back. **Violates:** **salma** costs 3 but has 1 hp, so you get reward with no risk. **World-5 protect-heart** loses half the heart in ~2 s, a penalty before the player has done anything wrong. **13/36 rooms are survive-for-score**: the card pairs a clock with a points line, so the player can't tell which risk pays. | Score and cost scale with how dangerous a kill is (#236). Give salma a threat (e.g. it leaps when the current carries it) or drop its cost to 1. Give heart rooms a 3–5 s grace before the heart takes damage. Each room card states **one** win condition. |
| 2 | **Squeeze, then release (ギュッとしてパッと)** (§1; #009, #071) | **Follows:** the arcade is a rising sawtooth (breather after spike, spike every 4 waves, boss every 8; v59). **Violates:** **deep troughs at world boundaries**: a full 3-life heal plus a breather opener (worlds 3, 4, 6, 7, 9) is a release with no squeeze. **Floor shifts land on breathers** (River breathe, Ice floe, Core twins), so the biggest moments score as dips. Survive rooms end when the clock runs out, not on a release beat. | Open each world on its **signature wave** at about pre-boss pressure, and heal 2 instead of 3 (pending Q1). Move floor shifts onto the rising wave before the spike. Every campaign room ends on a payoff (last clear, boss, gate, flush), not on a clock. |
| 3 | **Sharpen every enemy until it fits in one phrase** (§1; #204: "even Gordo, which just sits there, makes strategy through placement") | **Follows:** Mirra "mirrors your volleys", Weeva "fastest gun (0.16 s)", the giant's slam "step out", the sewer ram "clear the lane". **Violates:** **swarms can only draw cost ≤2 mobs**, so big waves are almost all globbo, yela and sludge. Signature species (hoppa, worma, bubbla, steama, salma, skata, glowa, mirra) show up at only about 0.3–1.5 bodies per wave. Salma has no phrase. Bubbla is shared between two worlds. | Keep a **one-phrase table** for every species next to `TUNING`. Each world gets a **signature-swarm** variant where its own species fill the big waves. A species with no phrase gets sharpened or leaves the pool. |
| 4 | **Don't flatten the strength curve: alternate bosses and flats** (§2; #105: a boss is "a problem that makes you think", not just "stronger than its surroundings") | **Follows:** the curve rises with peaks and dips (Decision 11 Nov roller coaster). **Violates:** **boss hp spikes**: Curbking 200 (world 2) against Prism 36, Maw 54 and **Blister 30**, so one is a wall and one is a letdown. **Worlds 7–9 plateau**: speed and fire clocks cap around world 6, and wave 72 presses like wave 38. | Define each boss by its **one trick** (its phrase), with hp in a smooth band by world. Curbking comes down and Blister goes up and gains a mechanic. After world 6, keep rising through **composition** (heavies, linked pairs, rule-driven asks), not speed. |
| 5 | **Fast retry** (§2; #116: the speed of getting back in matters more than the size of the penalty; also no enemies on top of you at respawn) | **Follows:** the intro never plays on a retry (v39). The death screen says what got you (v69). CONTINUE at each world's door (v80). **Unknown/violates:** death-to-control time is not measured in either mode. **World 8:** 22 gels on the player at 0:03 with `?world=8`, and a retry died instantly (respawn-into-threat, which #116 calls out). | Measure death-to-control and aim for ≤2 s. RETRY is the primary, one-tap button on the campaign result card (especially on an F). Guarantee a spawn-safe radius on every start or restart. |
| 6 | **Show the fun in the first 3 minutes** (§4; #017, #233: open on a climax) | **Follows:** arcade play starts within seconds. Every world ends on a named boss (v109). **Violates:** **campaign room 1 (First Light) is the weakest card** (2/3/2: "survive 25 s" plus a 44,000-point C line read as two goals). Astra got F twice and could not move on. Surface is 4 survive rooms out of 6. | Room 1 is the clearest, showiest single-goal room (Gate Run-style), with a wow (moving floor or signature enemy) inside 60 s. Cut First Light's double goal. |
| 7 | **Tutorial inside the real game** (§4; #085, #171) | **Follows:** v115's floor teaches its own attacks (STEP OUT!, CLEAR THE LANE!) until you get out once. **Violates:** **rules are inherited, not designed for.** Vein's sweep is never taught. Foam's slip matters in about 2 of 6 rooms. Kiln's updraft only bites in The Core's last ~17 s. In arcade, Cistern (sweep) and Deep (dark) only switch their rule on. | The first room or wave of each world is a **rule-as-goal ask**, with *Lights Out* as the template (e.g. Vein "thread the sweep", Foam "no brakes", Toko Art's Thin Ice / Piston Deck / The Ray Passes / Log Run). Extend the v115 floor prompts to sweep, updraft, dark, current and slip. |
| 8 | **Hitstop, hit feel and effects checklist** (§5, §7; specs #003, #047; effects #056, #103, #130, #221) | **Follows:** 1.x trauma shake on kill, hurt and death. Hit flash, sparks, kill flash and ring (v13). Jelly dents and slices (v10–11). Goo and splatter. **Gap:** **no hitstop found**: none in live `main.js` or `tuning.js` (v153), and none in an 11 Nov snapshot of all of `toko-drop-2/js`. Boss kills and hero death get shake but no stop plus flash. Hit marks aren't checked for a dark component on bright floors (driveway, ice). | A hitstop pass behind `TUNING` toggles: a few frames scaled by body size on big kills, longer on boss kill and hero death, plus a flash with light and dark alternating. Keep the swarm flowing (no stop on small kills). Check hit-mark readability on ice and the driveway. Mikael A/Bs it on a phone (pending Q2). |
| 9 | **Externalized parameters and a debug mode** (§11; #046 "the program is the skeleton, parameters are the muscle", #193) | **Follows (strongly):** `TUNING` in `tuning.js`, level JSONs, URL params (`?world`, `?nointro`, `?ending`, `goo/lens/gels/style`), and bots that play every room. **Violates:** **no debug unlock**. The campaign is strictly sequential, so testers can't open a room directly (Astra rated 12 of 13 rooms on paper). No in-game tuning overlay. | `?room=<id>` and `?unlock=all` for dev only, never writing saved progress. A small debug overlay (invulnerable, slow-mo, jump to wave N). |
| 10 | **Hang the reward right in front of the player** (§3; #023, #075, #095 "praise the player") | **Follows:** the HUD shows the grade you're on course for (v34). Results put your number against the lines, and an F says why. Crown for an all-S world, RECORDS, HEAT. **Gap:** no "how far to the next grade" on the result card. Arcade has no visible next target beyond score. There's little praise staging on S grades or boss kills. | Result card: "+3,200 for B". Arcade HUD: next best or next unlock in reach. Praise beats on S and boss kill (announcer line, burst of goo-confetti). |
| 11 | **Don't average in balance** (§1; #216, #245: grow the strengths *and* the weaknesses) | **Risk:** the process tunes everything into bands (v56/v57 bot-retuned rooms, v135 lowered 26 C lines). That's fine for fairness, but trimming toward the mean makes rooms and enemies alike. Fixing Curbking/Blister by equalising hp alone would be averaging. | Balance on **another axis** (tell time, recovery, hitbox, spawn count) and keep the signature stat. Keep extremes like Mirra's deadliness and give them a counter instead of a nerf. |

### Open questions these principles raise (for Mikael)

1. **Entering a new world:** should it feel like a fresh breath (full heal, easy opener) or a continued squeeze (carry some damage in and open on the world's signature wave)?
2. **Hitstop vs flow:** Sakurai says always add a short freeze on impact. In Drop, should big kills, boss kills and your own death freeze for a beat, or does the swarm's unbroken flow matter more than the punch of a single hit?
3. **What is a boss:** should each boss be a short puzzle with one trick to read, or an endurance wall you outlast? (Today Curbking is a wall and Blister is a pushover.)
4. **The campaign's first minutes:** should room 1 be the showiest room (a moving floor or a signature enemy) even if it's harder, rather than the gentlest survive room?
5. **World identity vs even difficulty:** should each world's signature species take over its big swarm waves, so worlds feel distinct but harder in different ways, rather than the cheap common mobs filling every swarm?

---

## Boss phases (PROPOSAL, implemented in PR)

**v157: every boss also has a KIND** (Decision 19 Nov 2026, `tuning/bosskinds.js`): endurance in odd worlds, strategic in even ones. An endurance boss's phases come on its clock (stages 1 : 1.15 : 1.3 of the hold), and its health no longer holds at a line. A strategic boss's phases still read its health, which falls only in its windows. PIKE (28 hp) and ANGLER (36 hp) have their own health for that reason. The grade lines below are re-measured with the phases and kinds on (v157), so the `tiers` estimate is gone. The table below is v154's and predates the kinds.

Per **Decision 15 Nov 2026: Bosses are multi-wave fights**. Implemented in v154 (`toko-drop-2/js/tuning/bossphases.js`, `sim/species/bosskit.js`). It applies in ARCADE and HARDCADE. Campaign boss rooms (PACK ICE, BOIL OVER, THE DEEP END) keep v153 behaviour unless `?bossphases=all` is set. `?bossphases=off` restores v153 for A/B.

Rules:
- Each world boss has 3 phases, gated by health lines set per boss. Phases only go up, and none can be skipped: health holds one point above the next line until the phase has lasted its `min`.
- **Stage lengths (owner, 15 Nov 2026: "3 stages, slightly longer each time is a good general rule").** Each stage lasts a little longer than the one before, targeting about 1 : 1.15 : 1.3 of fight time.
  - The lines are not thirds. Each boss takes damage in its own rhythm: MAW only while surfaced, BLISTER only while bare, KETTLE between stalls.
  - So the hp split and each phase's `min` (shortest length, in s) were tuned against the bot bench.
- P1 is the boss's own trick. P2 is its old half-health rage. P3 adds that world's signature gel and a pace ramp, and tightens the boss's own numbers.
- Big bosses get a ~2 s death sequence (shudder, white flashes, floor cracks of light and goo, 8 goo bursts, then a 1.6× final burst). It is visual only, with no freeze.
- **WORLD CLEAR is a side card (owner, 15 Nov 2026).** It sits flush to the far right edge, halfway down, and slides in from off-screen, so it no longer covers the dying boss in the centre.
  - It shows the cleared world and grade, plus a line for the next world: `NEXT → WORLD n · NAME`.
  - With REDUCE MOTION (the in-game option or the device setting) it appears without the slide.
  - On a phone held upright it sits a little lower (58%) and narrower (≤46vw).
  - The boss intro card is unchanged (top band).
- TWIN PRISMS (w1) and OMEGA (w9) keep their 1.x phases. OMEGA already has 3 acts at 66%/33%.

| World · boss | HP v153→v154 | P1 (min s) | P2 line (min s) | P3 line | P1 / P2 / P3, s | Fight s |
|---|---|---|---|---|---|---|
| 2 · CURB KING: single hop, 10-ring → hops twice, doubled ring, HOPPA brood every 5th → **+3 HOPPA**, pace ×1.15, 12-ring, crouch 0.4 s, brood every 3rd | 200→**110** | 6.8 | ≤65% (8.4) | ≤37% | 7.8 / 9.2 / 9.9 (1 : 1.18 : 1.27) | 29 |
| 3 · MAW: surface + 3-arm spiral → surfaces sooner, sludge holes → **+2 WORMA**, pace ×1.1, 4-arm spiral, 18-ring erupt, up 2.6 s | 54→**70** | 5.3 | ≤75% (9) | ≤64% | 8.5 / 10.2 / 12.3 (1 : 1.20 : 1.45) | 29 |
| 4 · BLISTER: shell 10, bare 4 s → faster blows, bigger bursts → **+3 BUBBLA**, pace ×1.15, shell 11, bare 3.4 s, 7-shot panic fans | 30→**40** | 6.3 | ≤73% (7.2) | ≤44% | 6.6 / 8.5 / 9.2 (1 : 1.28 : 1.39) | 27.5 |
| 5 · KETTLE: 3 jets, stalls every 2nd vent → 4 jets, alternating spin, fill 1.9 s → **+2 STEAMA**, pace ×1.1, 5 jets, fill 1.5 s, stalls every 3rd vent, bigger steam | 140→**120** | 7.6 | ≤72% (8.9) | ≤69% | 7.7 / 10.4 / 10.5 (1 : 1.34 : 1.37) | 36 |
| 6 · PIKE: circle, 1 charge → **2** chained charges, aim 0.6 s → **+3 SALMA**, pace ×1.1, **3** charges, aim 0.5 s, charge speed 19 | 80→**90** | 6.8 | ≤76.3% (8.4) | ≤54.4% | 7.6 / 9.2 / 10.4 (1 : 1.21 : 1.37) | 27 |
| 7 · BERG: slide, 4 icicle lines → calves 2 SKATA, faster, 8 lines → **+2 SKATA**, pace ×1.1, freezes every 3.6–4.4 s, tell 0.65 s, 6-icicle walls | 88→**100** | 6.0 | ≤61% (7.5) | ≤40% | 6.7 / 7.9 / 8.9 (1 : 1.18 : 1.33) | 26 |
| 8 · ANGLER: creep, bite, 3 lanterns → 2 GLOWA, lanterns ×2 → **+2 GLOWA**, pace ×1.15, bite tell 0.45 s, rest 0.9 s, 16-ring, 4 lanterns | 150→150 | 7.2 | ≤62.3% (8.9) | ≤44.8% | 7.9 / 9.1 / 10.0 (1 : 1.14 : 1.26) | 32 |

These numbers come from my own simple dodge-and-shoot bot: 16 seeds, ARCADE, run in node against the sim (`stagebench.mjs`). They are medians per stage and per fight. It is not the repo's `scripts/boss-tiers.mjs` pass, so use them only for comparison.

- **Fight band:** v153 7–38 s; first v154 cut (66%/33%, 5 s holds) 20–33 s; now **26–36 s**.
- **HARDCADE** follows the same shape for 6 of 7 bosses. BLISTER is the exception at 7.2 / 13.3 / 6.9: its bare windows quantise the stages.
- **Open questions:**
  - MAW's and KETTLE's P3 lines sit high (64%, 69%). Their stages are bounded by surfacings and stalls, so their P2 is mostly a timed hold.
  - MAW needed +16 hp so its last stage could outlast its second.
- **Grade lines:** the S/A/B lines are still the old measured lines × a per-boss estimate (`tiers`) until boss-tiers is re-run.

## 7. Open questions

1. ~~Where is Drop Zero's project?~~ Not needed: Zero is a test, not attached to 2.0 (18 Nov evening).
2. ~~The five Sakurai-lens questions at the end of §6, and Q5 re-asked in plain words.~~ All answered 18 Nov (§5). On swarms: look into world-specific enemies; the rest of the roster stays in the waves.
3. ~~Q4, confirm the reading.~~ Confirmed 18 Nov: start easy, add challenge and strategy, with twists and easier stretches along the way.
4. ~~What does "shipped" mean for 2.0?~~ Answered 18 Nov: an HTML (play-in-browser) release on itch.io, free with donations, published from v155. Release status: **In development**.
5. ~~Which phone?~~ A Pixel 10 Pro (18 Nov). No iPhone yet.

No questions from 18 Nov are open.

---

## 8. Ship checklist (18 Nov 2026)

**How to read it.** `[x]` is done, with its evidence. `[ ]` is open. The percentage to shipping is the share of boxes ticked. Ticking a box needs the evidence named on its line: a version, a playtest note or an owner answer. An agent may not tick a design box on its own judgment. Rows tagged **PROPOSAL** are the producer's suggestion until Mikael confirms them; he may cut or add rows.

**Count at v159: 20 of 40 (50%).** Most of the remaining boxes are decisions and playtests, not code. (v155: 17 of 36; v157 added the campaign boss rooms, landscape-and-portrait parity and a Steam build as rows.)

### A. The target (owner)
- [x] Where 2.0 is released: **itch.io, as an HTML game played in the browser** (owner, 18 Nov).
- [x] Free or paid: **free, with donations** (owner, 18 Nov). The first upload is v155, as one file (`tokodropv155.html`; how to build it is in AGENTS.md).
- [ ] Which devices it must run on: phone (iOS / Android), desktop browser, gamepad.

### B. Content (SHIPPED)
- [x] ARCADE, HARDCADE and DAILY (VERSIONS).
- [x] A 50-room CAMPAIGN graded S to F, a boss at the end of every world, an ending, and HARD PAIN (VERSIONS).
- [x] Nine worlds, each ending on a named boss (v109).
- [x] Multi-phase bosses in ARCADE and HARDCADE, with big-boss deaths and the WORLD CLEAR side card (v154).
- [x] English, Finnish and Japanese (`ui.js`).
- [x] Touch, keyboard and mouse, and gamepad controls.
- [x] REDUCE MOTION, in-game and from the device setting (v151, v154).
- [x] Fast retry: death to control within 2 s, RETRY first on a room's result card (v155).
- [x] The next grade on the result card (v155).
- [x] A testers' unlock: `?unlock=all` and `?room=N`, which write no saves (v154).

### C. Design (from the 18 Nov answers)
- [x] Every boss is named as a **puzzle** (strategic) or an **endurance wall**, and plays as its kind, in ARCADE and HARDCADE: endurance first, then strategic, by turns (owner, 19 Nov; v157).
- [x] The campaign's boss rooms follow the same call (owner, 21 Nov; v159).
- [x] Boss grade lines re-measured with `scripts/boss-tiers.mjs` with the phases and kinds on (v157).
- [ ] Room 1 asks for the simplest strategy, and the campaign climbs in tiers that ask for more complex ones, with fun twists and easier stretches along the way: a roller coaster (owner, 18 Nov).
- [ ] A new world opens **fresh**: a breath, then the squeeze. World 8's first hit at about 1 s is answered (v155 measured it).
  - *Measured 1 Dec (v164, for the owner to tick or not):* an ARCADE world walked into as a run walks in (the 1.5 s breather after the droplet lands, then its first wave at `entry` [2, 1] waves' less pressure), the average bot, 24 seeds a world. The median first hit is 17–55 s in every world (world 8: 21 s); the earliest are 3.5–6.5 s in, in 0–6 runs of 24 a world (world 3 the most, 6 of 24: WORMA reaching you). The v155 "about 1 s" was a world started straight on its first wave, with no breather and before fair spawns (v158). Tried and not taken: the first wave landing at least 10 m off (no change: the bodies land on the ring far off already), and `entry` [4, 2] or [6, 3] (early hits 19 → 15 or 10 of 216 runs, within noise of each other; a weak knob, as v59 found). A body is dangerous from its first step by the owner's rule (2026-10-22), so a settling-in pause is not offered.
- [ ] Worlds 7–9 keep rising instead of pressing like world 6 (§6 row 4).
- [ ] World-specific enemies looked into: a world's own species take a bigger share of its swarm waves, with the rest of the roster still in them (owner, 18 Nov).
  - *Built 22 Dec (v188, for the owner to tick or not after playing it):* 0% of a swarm was the world's own in all eight worlds; now about a quarter, except in the sewer, whose swarm is mostly SLUDGE. Difficulty measured level (VERSIONS v188).
- [ ] Survive-for-score rooms say one goal, not a clock and a points line (§6 rows 1 and 6). **PROPOSAL**

### D. Playtests (people, not bots)
- [ ] The first third of the campaign (rooms 1–12) played by a human, and its notes acted on. Room 1 played by Mikael 19 Nov: too hard to make even C; fairer spawns in v157 (not yet played).
- [ ] The whole campaign played through once by a human.
- [ ] ARCADE played to world 9 by a human.
- [ ] HARDCADE and HARD PAIN played by a human. **PROPOSAL**

### E. Devices
- [x] Played on a phone by the owner: a Pixel 10 Pro (18 Nov).
- [ ] Played on at least one iPhone and one Android phone, in both orientations, at the release version. Android so far: a Pixel 10 Pro.
- [ ] **Landscape and portrait tested equally** (owner, 19 Nov: "2 games"; Steam is landscape, phones likely both). The browser smoke walks both (v157), the room pass plays both (`--portrait`, v157), and a person plays both orientations before a release.
- [ ] Steam: the landscape game, exactly as every landscape version (owner, 20 Nov), played with mouse and keyboard and with a controller before a Steam release. No separate build.
- [ ] Every campaign room's strategy is how it scores best (owner, 20 Nov: "a strategy followed is optimizing"): a room whose S line is reached as well without its strategy is reworked. A bot that plays each room against its own `plan.strategy` is the instrument; it does not exist yet. **PROPOSAL** (the instrument).
- [ ] Holds a playable frame rate on those phones through a late-world swarm and a boss death. The target number is Mikael's to set. **PROPOSAL**
- [x] The result card's lower buttons (ROOMS, OPTIONS) can be reached on a phone held sideways: the owner thinks so on a Pixel 10 Pro (18 Nov). An emulator check at v155 had them below the bottom of the screen, so look again on an iPhone.
- [x] A desktop browser without WebGPU gets a fallback or a clear message. **PROPOSAL** — checked 1 Dec at v164: three.js's `WebGPURenderer` falls back to WebGL 2 on its own (`js/main.js` awaits `renderer.init()` before reading the backend). Booted with no `?webgl` in Chromium with no WebGPU adapter, and again with `navigator.gpu` removed altogether (an older browser): both reach the title as `2.0 · v164 · webgl2` with no page error. A browser with neither gets one sentence in its own language, not three's TypeError (v165, `test/nographics.cjs`).

### F. Release
- [x] The playable build is live at `toko-drop-2/` on `gh-pages` (v155).
- [x] `main` carries the whole tree (#650).
- [x] An itch.io kit exists: screenshots, clips, a cover and a zip (at v151).
- [ ] The itch kit re-shot at the release version. *Measured 18 Dec, not ticked: the file, the 11 screenshots and the GIF are all from v177. Whether v177 is the release version is Mikael's to say.*
- ~~The source lives in its own repository, `mbace1/toko-drop`, rather than as a bundle.~~ Struck (owner, 1 Dec): the source, tests and scripts live in `toko-drop-2/` here.
- [ ] The release version is tagged, with `VERSIONS.md`, the HUD label and `hub/versions.json` agreeing.
- [ ] The store or release page text is final, in the languages the target needs. *18 Dec: a first English draft is in `itch/README.md`, "The page's text", as a **PROPOSAL**. Nothing about it is final and no other language is written.*
