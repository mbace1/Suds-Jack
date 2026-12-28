# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projects

**Owner direction, 2026-09-26 — the workshop as one evolving game.** In their words:

> *"We are the game that feels evolving.*
> *Toko Move turns into Piritori stories or a kids game depending on the user.*
> *Toko Drop explores all of gaming through the twin sticks and is more like a
> curated history lesson that takes us through multiple games.*
> *The proportions of Toko are right but we should explore many colors and
> alternative ways of video behavior."*

Read with the goal set the same day — *"export cool MP4s that work as marketing
for Toko and the games"*. Where each part lives: Toko Move → `toko-move/ROADMAP.md`;
Toko Drop → `TOKO_DROP_ROADMAP.md`; Toko's colours and video behaviour →
`toko-live/LEVELS.md` (and `toko/BRAND.md` §2c, which already allows every
carrier colour and "other colours for a context or a mood"). Each is a direction,
not a spec: the lanes turn it into a design their owner signs off before building.


### Toko Drop 2.0 (`toko-drop-2/`) — the release candidate, ACTIVE
**Read `toko-drop-2/CLAUDE.md`, `AGENTS.md` and `DESIGN.md` first.** 2.0 ships from `gh-pages` (live at `/Suds-Jack/toko-drop-2/`). This folder on `main` is its reconciled copy, from v155 on: ship by PR into `gh-pages`, then bring the folder back here in the same session. It is designed through the Sakurai skill (`.claude/skills/sakurai`). Classic `toko-drop/` is not the ship target.

### The arcade — `index.html` + `hub/`
The landing page: **every playable thing in the repo on one page**, each cabinet with a
**Play** link and a **Feedback** button. Vanilla ES modules, no build step, no image
assets — every marquee is a 128×72 pixel canvas drawn in code (`hub/art.js`) and tinted
from that game's own accent.
It wears **the same terminal as `gameoflife/`** (see the locked visual plan there): cold
near-black, monospace, `>` carets, `[ PLAY ]` brackets, rules instead of card borders,
and a status line carrying the same three-colour **screen accent** (persisted under
`sudsJackHubAccent`). The accent tints the *chrome* only — each cabinet keeps its own
colour on its caret, its Play button and its bezel, because that is the game's colour and
not the terminal's. Every marquee is seen **through the same curved glass**: `throughGlass`
in `art.js` bakes barrel distortion + one scanline per source row + a corner vignette into
a 256×144 remap **once at load** (a marquee never moves, so nine cabinets cost nine passes
total — no WebGL, no per-frame cost, unlike the live version in `gameoflife/js/crt.js`). Adding a game is **two edits**: an entry in `hub/games.js`
(title, tagline, lineage, tags, controls, `path`, `accent`, `art`, `inRepo`, `status`) and
a draw function in `hub/art.js`; `hub/hub.js` knows about no game in particular.
**The marquees are covers, not icons** (owner's direction, 2026-07). A cover is a
*composition* that says what the game is before you read a word: a framing device, a
subject with somewhere to be, depth, and one thing happening. The house register is
**Atari and Master System** — meaning the constraints, not nostalgia. A 2600 changed
colour **once per scanline**, so a burning sky is a stack of flat horizontal bars with
hard seams (`skull`); a Master System sprite is a **flat fill inside a hard black line**,
so the shape has to live in the *silhouette* because there is no shading to put it in.
`mix()` in `art.js` is for those ramps. Per-cover references are the owner's to give —
Neon Ronin is the Phantasy Star III box (gate, receding stair, hero cropped by the
frame), Hyper Dagger is **HYPERDEMON × Bone Dust**. Three things were learned building
those two and hold generally: a hero cannot be a black silhouette against a dark scene
(light it, or rim it in two colours); **cropping** a foreground figure at the frame is
what makes it read as foreground; and a framing device has to be **lighter** than the
sky behind it or it is just an outline floating in the void. The rack **grows with the screen — 2 / 2 / 3 / 4** at 1100 / 1480px, inside a 1520px
wrap; a phone gets two because one cabinet to a screen turns the floor into a scroll and
you cannot compare what you cannot see at once. At that width the card is cut to a
**poster** — cover, name, three clamped lines, two of state, the buttons — because the
tagline alone wrapped to six. Three **shapes** switch the whole floor from the status
line (`rack` / `wide` / `list`, persisted under `sudsJackHubLayout`), and **every note
records which one was in force**, so "the covers are too small" and "too loud" can be
told apart. The page also has a memory: it diffs `versions.json` against the numbers you
last saw (`sudsJackHubSeen`, written on `pagehide`) and tags what **moved**; pressing
Play marks a cabinet **tried** (`sudsJackHubPlayed`). Neither reorders the floor.
`/#hyperdagger` deep-links a cabinet and `/#hyperdagger/feedback` opens its note panel —
the cabinet title is the anchor, so there is no third button on the card.
**`live: false`** marks a cabinet with nothing behind it: the marquee goes unlit and
un-linked, Play becomes a dead `[ NOT UP ]`, and the `note` field replaces the controls
line with why. Not every button has to work for a game to be worth listing — and a
button that says so beats one that 404s. Feedback stays open on those cabinets.
**`status`** splits the page in two: `active` gets the top of the page, `archived` sits
under its own heading with dimmed marquees — still listed, still playable, not competing
with the live work. One word moves a game between them. The default split was drawn on
last-commit dates (July = active; the June ones — Suds Jack, Paper Route, 20/20 and the
goo sketches — archived).
The short URL **`/AnotherHUB`** (`AnotherHUB/index.html`) is the same page one level down
with a `<base href="../">` so every relative link still resolves against the site root;
the smoke test asserts the two files are byte-identical apart from that tag, because two
copies of a page drift.
**Controllers.** `hub/pad.js` is the one gamepad reader the site shares — the Gamepad
API has no press events, so it is a single rAF poller doing edge-detected buttons,
deadzoned sticks, d-pad-or-stick direction and hold-repeat. It reports the stick
**returning to centre** as `dir(0,0)`, which menus ignore and the key bridge depends on.
`hub/shell.js` is one line in a game's `index.html`: a HOME button top-left plus a
**hold** on Start/Back (750 ms, the button fills as confirmation — a press would collide
with the pause button several of these games bind to Start). It navigates on **`pointerup`
AND `touchend`**, never on `click`: ten of the twelve games `preventDefault` every touch
outside their own UI, which kills the synthesised click — and cancelling `touchstart` in
the capture phase cancels the pointer stream too, so the element gets `pointercancel` and
never `pointerup`. `touchend` survives both. That is why the button worked with a mouse
and did nothing under a thumb. `hub/padkeys.js` gives a pad
to games that never grew one, driven by `pad` in the catalogue: `'native'` = the game
reads a pad itself and nothing is layered on it (Hyper Dagger, Toko Drop, SKLTR, Tiny
Hawk, sudz, voxel); `{keys:{…}}` dispatches the key events the game already listens for
(Drop Cabal, Powder, Neon Ronin); `{pointer:true}` feeds a one-button surface (Tiny 2D);
`{ui:true}` walks the page's own buttons (The Game of Life). Honest limits: synthetic key
events are untrusted, and mouse-**aimed** games get movement and keyed actions from the
pad but not aim — that needs their own code. On the arcade itself a direction moves the
selection, A plays, Y leaves a note, B backs out, and in the note panel left/right sets
the rating and A sends; selection is real DOM focus with its own ring, since a pad user
may never trigger `:focus-visible`.
**The room.** `hub/arcade.js` is the atmosphere layer, kept out of `hub.js` because
hub.js is the floor. Everything in it is allowed to do nothing: `prefers-reduced-motion`
turns off the **marquee flicker** (one tube struggles for a moment, never two at once).
**Two animations, and they belong in different places.** The **CRT power-on** is the
hub's: the tube strikes across the *whole* screen, opens, and the floor is there — once
per **tab** (sessionStorage), since every game is a real navigation and a boot animation
on each return is a toll on the way home. The **Toko sting** is a studio logo, so it plays
in front of a **game**, not in front of a menu: pressing Play holds the navigation, plays
it once per **browser**, and goes when it is done *either way* — if the import fails or
`toko/` is not in the tree, the catch still sends you to the game. Both are skippable from
frame one, and skipping the sting still takes you through rather than stranding you. For a
while both played on arrival *at once* — a black veil sweeping open under a magenta panel
at z-index 99999 that hid it completely. Neither plays in front of a **deep link**.
There are **two stings** (`STYLES` in `sting.js`), for the same reason the floor has three
layouts: `draw` reveals the arcs along their own path; `goo` flops a Toko Drop gel cube in,
which thins into the mark — the face is *drawn* at ~4× stroke weight, where the slots close
and it is a blob, and thinning to `GEO.stroke` IS the transformation, so nothing crossfades
and no third colour is needed. `playStingOnce` picks one at random and **records which**
(`tokoStingStyle`), which rides on every note as `intro` — an intro you saw once and cannot
name is one you cannot give feedback about. The brand board plays both on demand. Find the
sting by **`.toko-sting`**, never `[role="img"]`: every signed game carries a badge with
that role, and a test looking for one found the signature in the corner of the game it had
just navigated to. **Room tone** is a detuned-saw bed plus a coin
on Play, routed through one master gain and **off until asked**. Three counters hang off
the single honest signal this page gets — pressing Play — and only appear once there is
something to count: **credits**, a **streak** counted back from TODAY (counted from the
most recent day instead, a streak that ended in March still shows in July), and
**tickets**, which buy nothing. The **score wall** reads each game's own `localStorage`
best off *your* disk via a `score: {key, fmt}` field in the catalogue; nothing is fetched
and nothing is sent, which is why there is no leaderboard. The **Konami code** unlocks a
`secret: true` cabinet — the brand board, which is real and already in the repo. A secret
leaks through every list that reads `GAMES` directly rather than `onFloor()`: its tag
showed up in the filter row, the "showing N of M" count, and a pasted `#brand`. Its id is
**`brand`, not `toko`** — that fragment already belongs to the counter. The `wide` layout
is now a **true full-width marquee** (cover at the width of the wrap, words underneath);
it must not use `object-fit`, which crops the composition *and* resamples smoothly no
matter what `image-rendering` says, turning a 9× pixel upscale into a blur.
**Versions.** Toko Drop's system (a `VERSIONS.md` log with `## vN` entries plus a `?v=N`
module token, moved together by `scripts/bump-version.sh`) now covers the whole floor.
`node scripts/versions.mjs [siteRoot]` writes `hub/versions.json` by reading each
project's `VERSIONS.md` first and falling back to its `?v=` token, so a project gets a
number before anyone starts logging for it and switches to the release number the moment
they do. The cabinets fetch that file, so shipping one game does not mean redeploying the
arcade. **A deploy must carry that game's `VERSIONS.md` with it** — the site is the only
tree where every project exists, so a cabinet that arrives without its log leaves its
number with nothing behind it, and the next person to run the generator moves it by
guesswork.
**Never REGENERATE `hub/versions.json` on the deployed tree** — run `--check`, and
`--check --repair` to take the safe half. A plain run rewrites every key from whatever
that tree happens to hold, and gh-pages does not hold every log: the last attempt moved
eight cabinets, most of them BACKWARDS (hyperdagger 31→25, piritori 3→1), and four
separate deploys had already hand-edited around it. `--check` names each disagreement and
**says which way it leans**, which is the whole diagnosis: a log AHEAD of the file means a
release shipped and nobody moved the number, so take it; a log BEHIND means the code
shipped and its log did not travel, so the log is a stale copy and taking it would move the
cabinet backwards. `--repair` applies only the ahead ones plus cabinets the file never knew
about, and leaves the rest named for a person.
It is worth being the person. Drop Cabal read "log is BEHIND" and was the opposite case:
the deployed game has none of v3's gamepad code, so the site's v2 log was right and
`versions.json` had been advertising a release that **never shipped**. The lean is a
prompt to go and look, not an answer.
**Deploying is `node scripts/deploy-hub.mjs <siteRoot> [--dry]`, never a hand-copy.**
Three bugs in one session were the same bug: a number in one file disagreeing with a
number in another (a precache list a token behind the page — an arcade that loads online
and is blank on a plane; an `index.html` two features back, so the language switch had no
ids to write into; tokens picked by hand, so a file could change without its number
moving). The rule that removes the class is **one token per module, bumped when and only
when its bytes change, and written into every reference by the script** — including each
game's `../hub/shell.js` tag, which is how sixteen pages were found pinned to shells as
old as `?v=1`. It copies only what this branch owns (`games.js`/`art.js` are the site's —
overwriting them deletes a cabinet), derives `sw.js`'s SHELL via `scripts/sw-shell.mjs`
(run that alone to keep the branch's own worker honest; the smoke gate asserts it) — which
**walks the import graph from `index.html`** rather than matching `hub/*`, because a
pattern is a hand-kept list with extra steps: the counter is twelve modules under `toko/`
and the arcade came up offline with a dead bar across the top until the walk found them.
It skips any folder shipping its own `sw.js` (a narrower scope wins its own pages), takes
**built specifiers** (`import('./dialogue.js' + V)` inherits the importer's token, and is
invisible to a literal `?v=` match), and checks each path is a real file — a line of
documentation inside `chat.js` had put `toko/js/toko/js/chat.js` in the list. An
**untokened** module goes in the list but is served network-first with the cache as
fallback: the counter imports its own modules bare, and cache-first would pin them
forever with no URL to bust, regenerates `AnotherHUB/`, and puts back any `<script>` block the
site has and this branch does not — that is how the counter mount survives.
**It will not overwrite a file the site has moved on its own**: gh-pages is edited from
more than one direction, and a plain byte comparison says *that* two copies differ, never
*which way*. So it asks whether this branch has ever HELD the site's bytes (tokens
stripped, since a deployed file has been renumbered); if not, that is somebody else's
work, it is left alone, and the run stops and tells you to bring it back first. It found
three files that way on its first real run. **Deploys never merge.**
**A GAME is `node scripts/deploy-game.mjs <id> <siteRoot> [--dry]`** —
deploy-hub.mjs ships the shell and no game folder, so every game release had
been a hand copy. It moves the folder (minus `test/`/`art-src/`, in the SITE's
line endings by majority, references out of the folder taking the token MOST
of the site uses), splices only that cabinet's entry into the site's
`games.js`, climbs the catalogue's token to ONE number everywhere (healing a
split), rolls the worker, writes one `versions.json` row, refuses a cabinet
note that names another version, refuses to move the site backwards or over
work the branch never held, and checks all of it before writing. It was
proven by REPLAY: run from Flowsnow's v5 and v4 source commits against the
site as it stood before each hand deploy, it reproduces both byte for byte
except where the hand deploy was wrong (v5 flipped a fully-CRLF page to LF;
v4's note was edited on the site and never existed on the branch). The first
draft failed the replay twice, both worth knowing: the site's `games.js` is LF
with eight stray CRLF lines, so "contains a CRLF" is the wrong test for its
line endings; and the site asks for `toko/js/signature.js` under three tokens
at once (v3 ×10, v62 ×2, v1 ×1), so "the highest" moves a cabinet onto one
other game's number. `.github/workflows/flowsnow-deploy.yml` is the button
around it: gates on the source, the cabinet gate on the untouched site and
again AFTER the deploy with the FAIL lines compared (the delta is the finding),
`test/deploy-check.cjs`, `flowsnow/test/arcade-route.cjs` (floor → Play → a
ride → HOME, off the site tree), a check that the diff is one cabinet, and
only then a push — replayed onto gh-pages if it moved, never forced — and a
wait on the Pages build. `push` defaults OFF, so a run is a rehearsal unless
someone says otherwise. It climbs the catalogue ONE level, as the hand
deploys did, not to a fixpoint: the worker precaches with `cache: 'reload'`
so a roll refetches every shell module, and a full climb would move
`shell.js` and rewrite every cabinet's page for one game's release.
**`hub/hub.js` and `test/hub-smoke.cjs` are CRLF** while everything around
them is LF, so a rewrite through any tool that normalises newlines reflows the
whole file and buries a three-line change in a two-thousand-line diff. Check
`git diff --stat` before committing either.
**A release pin is a number, so it lives in ONE file.** Slay Kallio's cabinet
launches at `?release=N` so a cached copy of its HTML is never reused across a
release; that number was typed into `hub.js` and promptly became the third
place a version lives and the third one nobody moved — v34 shipped with the
pin at 33, the cabinet's own `VERSION` at 33 and `versions.json` at 34, three
files and three answers. `RELEASE_PINNED` now names which cabinets want the
parameter and the number is READ from `versions.json` when it lands, with
`relink()` rewriting the links that were drawn before it. The race is real and
deliberate: until that fetch returns the link carries no parameter, which is
the behaviour the hub had anyway.
`hub/feedback.js` reuses the transport the games already ship (`scripts/feedback-sheet.gs`
on `gh-pages`): a `SHEET_ENDPOINT` Apps Script if pasted in — unlimited, but `no-cors`, so
its answer cannot be read and that path reports **`sent-blind`**, never `sent` — otherwise
the Formspree endpoint `toko-drop` already uses. Every note lands in `localStorage` first;
undeliverable ones queue in an outbox drained one at a time on the next visit; Send with
nothing said records nothing. `window.__hub` exposes `{games, sketches, feedback, debug}`
(`feedback.setEndpoint(url, blind)` points it at a stub for tests).
`node test/hub-smoke.cjs` = 166 checks: a cabinet per catalogue entry, every in-repo link
resolving 200, every marquee actually painted, the full feedback path (empty / sent /
queued / drained), modal behaviour (Esc, backdrop, focus returned), WCAG AA, 44px targets,
no horizontal overflow on a phone.
**`inRepo`** marks which games this branch carries: the `gh-pages` site root is a curated
tree holding games `main` does not (Suds Jack itself at `sudz/`, `Skltr/`, `neon-ronin/`,
`eye-test/`), so the test loop only checks links it can see. **Deployed** to the `gh-pages`
root on 2026-07-26 (live at `/Suds-Jack/`), which took the place of the Suds Jack game
that used to be the root page. Check which copy is newer before "refreshing" anything:
`sudz/` was ahead of the old root build, not behind it, so it was left untouched and the
root's orphaned `game.js`/`style.css`/`levels.json` were removed. `paperboy/` and the
`goo-*.html` sketches had to be carried onto `gh-pages` with the hub — the site had never
held them, and four of the hub's links pointed at them.

### CONCRETE (`concrete/`) — the skate score attack, ACTIVE
Two minutes in a warehouse, Tony Hawk's shape: ollie, flip, grab, grind, bank
the combo. Three.js r185 vendored, no build step, `concrete/VERSIONS.md` is the
log and `node concrete/test/playthrough.cjs` (Playwright) the gate; CI also runs
`python3 concrete/art-source/validate.py` over the GLBs.
**The DualSense is the reference controller (owner, 2026-09-19) and every
menu is built for it**: `pad.js` is a tiny edge reader over the standard
mapping, `main.js` walks title / pause / options / controls with the d-pad or
stick, cross confirms, circle backs, Options pauses, Create resets, and the
glyphs follow the pad in hand (`html[data-glyphs]`). The layout is THPS's:
cross ollie, square flip, circle grab, **triangle grind**, L1/R1 spin, R2
push. The bug that prompted it: the pad wrote into the key table and skipped
`key()`, where the grind buffer is armed, so a controller could never grind.
Everything the pad does goes through `key()` now, and the game **drains** the
pad on start and resume so the press that confirmed a menu is not the first
ollie of the run (sudsjack's lesson, again).
**Physics reads the slope.** `ground(x, z)` is the one ride-height function
and `slopeAlong()` its derivative along the heading; gravity along it, the
rider's pitch, where pushing stops working and where a quarter pipe becomes a
**vert launch** (past 3.4 m with the slope still climbing) all come from it.
Off the lip the board goes up, not on along the tangent — vy from the speed
carried, a small drift back, heading flipped — so the skater lands on the same
transition and rolls out; too slow and `speed < 0` on a slope flips the heading
instead (fakie roll-back). A bail recovers **in place**; the deck slides off
ahead while the skater is down. Spins score on landing and a near landing is
straightened, THPS-style.
**The skater is code** (`skater.js`): Lambert boxes, nearest-filtered
canvas face and shirt print, poses written as edits of `base(crouch)` so the
legs and hips always agree, snapping at a keyframe rate and held to 15 steps a
second with vertex snap on the PS1 look. It is the house skater on both tiers;
the Blender rig is the SKATER option, loaded on demand (`art.setSkater`), and
its twelve clips and grab IK still gate on desktop. Render the pose sheet
(`__concrete.debug.pose(name)`) before touching a pose — the first sheet was
twelve screenshots of the pause menu, because a debug hook that freezes the
figure does not hide the overlay in front of it.
**`look.js` is the room's look and may do nothing**: a wet floor via the
vendored `Reflector` (a real mirrored second render, throttled to 40 ms, masked
by a wetness canvas — the figure and the sparks ARE in it, which a cube map
cannot give), window light shafts, and a PS1 pass (240-line HalfFloat target,
nearest upscale, Bayer dither, shadows off). Tone mapping and colour space are
applied in the blit, since three skips both when rendering into a target.
`renderer.info` is reset by hand because the PS1 blit is a second `render()`.
Options persist under `concrete-opts`; `?skater=blender&look=ps1&reflections=on`
override them for a link.
**The room is a LEVEL, and it is one table** (v5). `PROPS` in `skate.js` holds
every object's position (the Blender room's own, `art-source/export.py`),
footprint, height and whether its top edges grind; the physics, the procedural
dressing and the grind list all read it, so what you can see is what you can
hit. v4's shelves, lockers and stair set were drawn by the procedural tier
ALONE and stood in two of the three ramp run-ups — gone, and the gate asserts
no prop stands in a quarter pipe, its run-up or the funbox. `DECKS` gives each
coping the platform `ground()` had been promising over open air.
**A wall is where the ground stops being SMOOTH** — the rise over this step
against what the local slope predicts. Measuring the rise alone reads the steep
half of a quarter pipe (1.2 m per metre) as a wall and slams anyone carrying
speed into it, and the same confusion with the sign flipped made a roll-in read
as a transfer and popped the skater into the air at the bottom of every ramp.
In the air the comparison is against the **apex of the ollie you are in**, not
your height right now: against the current height, ollieing onto the funbox
from the side slammed every time, because the board crosses the edge early in
the arc.
**Stalls** (owner, 2026-09-20): triangle into a lip hangs the board on the
coping — Axle / Nose / Tail / Rock to Fakie by the direction held — cross
ollies out, letting it run drops you back in. **Ledges**: a grindable line is
an axis, a length and a height, so a rail down z and a crate edge along x share
every rule; the funbox's four top edges, each crate's four and the benches' two
all grind. **A rail is only an obstacle when you CUT ACROSS it** — riding the
line itself puts the across-coordinate at exactly zero, and `Math.sign(0)` is 0,
"opposite" to every sign, so the skater stopped dead on open floor beside its
own rail and pressing forward re-blocked it every frame with no way out.
**`debug.placeAt` is SETUP ONLY** and the gate's v5 block uses it that way:
it stands the skater somewhere and every action under test is a real pad press.
Counters (`grindsDone`, `stallsDone`, `transfers`, `lastGrind`) exist because a
0.8 s ledge grind is invisible to a 40 ms poll at SwiftShader frame rates —
observation, never drive. `debug.props/rails/ground` expose the room's tables
so the gate asserts what the room CONTAINS. **`concrete/THPS_PARITY.md`** is
the ordered distance to Tony Hawk's Pro Skater, with three things deliberately
out of scope and the two pieces of art-side drift the Blender room still
carries (its bins stand inside the east quarter pipe; it has no decks).

### Suds Jack (`sudz/`) — Horizon Mesh, ACTIVE
**Owner's call, 2026-08-19: continue the current live Bomb Jack × Tempest
lane-survival direction and make it a functioning game.** This is the canvas
Horizon Mesh build at `sudz/`: nine clamped lanes, left/right movement, jump,
incoming orbs and hazards, chains, waves and three-life score attack. It is
not the Hyper-Dagger-based rebuild below. Author it on `main`, add a top entry
to `sudz/VERSIONS.md` for every game change, bump its `game.js?v=` cache token,
run `node sudz/test/core.mjs`, then deploy the `sudz/` copy plus only its
catalogue/version changes to `gh-pages`.

### Suds Jack (`sudsjack/`) — the earlier rebuild, SET DOWN
**Owner's call, 2026-08: the Hyper-Dagger-based rebuild was a mistake — stop building
it.** The code stays in the repo like `paperboy/` does, the deployed copy stays
unlisted, and the arcade's `sudsjack` cabinet points at the active Horizon Mesh build at
`sudz/`. Do not resume `sudsjack/` without the owner
asking in their own words. The section below is kept as a record of what was learned
building it (the traps generalise); it is not a to-do list.
Concept: "Bomb Jack x Suds 51 x Tempest 2000", taken **literally and in that order** —
Bomb Jack is the *game* (collect, in the right order, **no weapon**), Tempest is the
*shape* (a tube you ride the rim of), the suds are what it is made of.
**Two things share the name.** The playable one is the **Horizon Mesh canvas build**,
live at `sudz/` on `gh-pages` (← → move, Space jump). The earlier rebuild is
`sudsjack/`, deployed unlisted and still set down.
It is a **half tunnel** — a channel open along the top, walls sweeping up both sides, Jack
lying on the floor of it (owner's direction, and it is a design change, not a view: **a
closed ring has no ends**, so you can always keep running, while a channel has two lips and
the lane at each one is somewhere you can be **cornered**. Lanes clamp instead of wrapping
and grime has no short way round).
**Every position in the game is `(lane, depth)`** — `tube.js` owns the only conversion to
world space, which is what lets the channel change shape per level (pipe / trough / gutters /
wave / drain / vee) with no game logic knowing: a bubble rises the same way up a vee as up a
pipe. **`gutters`** (level 3) is five identical half-pipes in a row with a **ridge** between
each, and it is the one shape that brings a verb with it: a ridge is the only thing that
stops you *riding* somewhere, so you **jump** it (`↑`/`W`, pad X, flick up). A jump commits
your lane the way a dive commits your depth, and **grime passes under you while you are off
the floor** — which is what stops the verb being dead weight on the five levels with no
ridges. Grime cannot cross a ridge or jump either, so each bay keeps its own problem and the
level is a route rather than a hiding place. That shape gets its own **camera seat** (`SEATS`
in `main.js`), further back, because a level about choosing a bay fails if you cannot see the
bays. **The dive is the game**: standing at the mouth and taking what arrives is safe and
slow, meeting a bubble halfway down pays up to 3× and **locks your lane until you are
back** (Flash Prince's commitment rule, on a 0.62s clock). **One bubble is lit at a time** —
taking it raises the chain, letting it past resets it, and the *deepest* remaining bubble
lights next so the chain stays reachable rather than becoming a coin flip. **Grime steps
toward you** as it rises (Tempest's flipper minus the gun) — a hazard that came straight up
its own lane could be dodged by standing still in the right place, which is a waiting room,
not a game. Bubbles are cold, round and bloom; grime is warm, angular and never does.
Inherited from `hyperdagger/`: no build step, ACES + `EffectComposer`, a director that
spawns **away** from where you stand, and `window.__sj` for the smoke test to drive. **Not**
inherited: the first-person controller and the flat arena — a tube is not an arena. three.js
comes from a **local `vendor/` copy**, not the CDN (hyperdagger on `gh-pages` already went
that way for its offline worker).
Traps, all the same lesson — *depth is easy to throw away*: the **cross-section was shrunk
with depth as well as by the camera**, which is right for Tempest (2D vector, no camera) and
wrong here — the floor climbed away and the channel read as a flat paper fan, and risers had
the same double-shrink; the camera was outside looking in, when only from **inside** the
channel (above the floor, below the lips) is it somewhere you are lying; and the afterimage
at **0.82** ghosted the rails into a starburst (0.5). One more that was a control bug, not a
look: **three of the five channel shapes ran right-to-left**, so on those levels pressing
right moved you left and the claw drew upside down — the gate now asserts every shape's
direction and floor angle. The ridges added three more of the same family: a **wall you
could walk through** (the bay was read *after* the step, so the clamp asked the bay you had
already reached whether you were allowed there), a jump lifted **along the floor's normal**
(which swings 90° crossing a ridge and threw Jack out of the channel), and **outer bays that
were not bays** (end ramps to lip height ate half of the first and last).
One more of the same family, on the way in rather than the look: **the pad was polled
inside the play branch**, below the `mode !== 'play'` early return, so a controller could
ride the rim but could not reach it — the menu and the recap take a pointer or Enter and
nothing else. Polled in every mode now, A or Start is a way in, and because A is *also*
dive the same press had to be drained at both edges of a run (`clearPending()`) or it
started you mid-dive and restarted you off the recap.
**The float** (owner's direction): jump pressed again in its falling half chains one more
bay on a hop that GLIDES (`1 − k²` from wherever the arc was — it never rises, because a
float that climbs reads as a double jump), each press starting lower until grime stops
fitting underneath; three floats is lip to lip from a lip bay, deliberately. Found under
it: **the declared peaks were not the drawn ridges** — main.js still passed the 13 lanes
that predate the ridged channel while the peaks are declared for the tube's own default
of 20, so the walls sat beside the ridges, one peak was past the lip, and the fifth bay
was a sliver. The gate now asks the geometry, not the declaration, and every
lane-denominated tuning carries a ×20/13 rescale to keep world-space feel.
**The Scum Line** (v6): grime past the mouth **settles** instead of dying — a film on its
lane, three layers deep, because dodging used to be free and nothing accumulated, so a
patient run idled forever. Scum is **sticky** (rim ×0.4 underfoot; airborne exempt, which
makes the float the way across a fouled stretch on every shape), **barren** (the director
skips fouled lanes, so neglect starves the chain rather than blocking you) and past **80%
coverage the channel floods** — a life, the chain, a clean rim. The **dive is the only
scrub** (one layer per completed dive, 50 × level; a dive cancelled by a hit scrubs
nothing) — which is what finally makes the stated core verb load-bearing: it advertised
3× but capped at 2.1× against a ×16 chain that never needed it. Level clear washes the
channel and pays 40 × level × clean lanes — the chain's missing cash-out beat. The scum
line itself is a 20-cell strip under the channel: route map and flood meter, one fact.
`node sudsjack/test/smoke.cjs` = 60 checks: boot, the director, the
lane-lock during a dive, collection, the chain, damage, mercy frames, the level shapes,
game over, the way home and the signature — all driven off **game state, not the wall
clock**, because a sandbox with no GPU renders this at a handful of frames a second.
Build tooling: none — same no-build rule as every other demo here.

### Slay Kallio (`slaykallio/`) — the deckbuilder, ACTIVE
**An agent arriving cold should read `slaykallio/HANDOFF.md` first** — the state
of the project rather than its history: how to run it, every gate and what each
is for, the `__sk` seam, which measurements to distrust and why, the prepared
deploy, and an honest list of what is weak. This section is the record; that is
the orientation.
**Owner's brief, 2026-09-04: mostly Slay the Spire 2, with some Balatro jokers
thrown in.** Read `slaykallio/GDD.md` before touching anything — this is the
summary, that is the source. A deckbuilder fought on a **thick plank bridge**
over a Kallio canal: six bums, **two acts of six chosen spans and a boss each**,
events, rests, upgrades.
**Parity direction (owner, 2026-09-05): "multiple characters, lots of cards
(class specific and neutral), Eldritch night theme — start run during day, as
evening comes, things start mutating."** So the route is rolled from the seed
(`buildRoute`) and offers two or three spans a step; `hourOf(state)` runs 0 → 1
across it; the arena lerps three light rigs (day/evening/night, `MOOD`, `DAY`,
`NIGHT` in `data.js`); the plates follow the hour (`PLATES` in `main.js`, the
owner's photographs, one per stage per seed); and past dusk what spawns is
**mutated** (`nightfall`: +15% HP and grown eyes through the evening, +30% and
1 Strength at night — never a boss, a boss IS the night). **The fork is a torn-paper
map** (`js/map.js`, from the owner's Piritori reference): every span of the
act pinned to a torn sheet, the walked route a strip of tape, real 48px
buttons laid over the current step's pins; `pos(step, option)` is the one
place the orientation lives, so portrait runs bottom-to-top with upright
text; the paper is tinted by the hour. **Upgrades are one
rule** (`engine.upgrade`), not a second copy of every card. **Beating an act
boss heals half** — without it everyone reached act two at 40% and the middle
of the run was a wall (`balance.mjs` reads per act now). Three pre-existing
bugs this pass found: enemy debuffs on the hero ticked away before they did
anything (fixed with StS's own just-applied rule, `hero.fresh`); the camera
never came forward after a boss (`ensureHeadroom` now restores the seat); and
the English gate's regex flagged the English word "on".
**It is two experiments at once, and both are the owner's stated point**: a test
of a unique look that has to work in **horizontal** (mobile sideways / Switch)
AND **vertical** (a phone in one hand), and a practice run at the **deep logic
and artefact synergy** that makes Slay the Spire worth a hundred runs.
**Second owner pass, same day, and it moved the art wholesale**: gritty and
realistic; the camera from the other direction so no bench back panels block the
view; a background like **tilt-shift nature**, a real photo being fair game;
heroes who are **Kallio bums**; **everything in English**; enemies that are
**rats, mutating blobs and other bum cardboard cutouts**; **a basic picture on
every card**; a **thick wooden bridge**, much closer to the characters; **tin
soldiers and painted cardboard figures**.
**`js/engine.js` is the rules and NOTHING else** — no DOM, no three.js, no
clock, deterministic from a seed, which is why `test/core.mjs` can assert exact
numbers in bare node (a Swing is 6, a doubled Swing is 12, Encore after three
cards is 16) and run a bot over 160 whole runs. `js/data.js` is every card,
character, friend, enemy and encounter as data; the engine reads ids out of it
and knows nothing about "a bottle collector" or "a rat".
**The damage pipeline is Balatro's shape over Slay the Spire's numbers**: base
(card + scaling + strength + buzz) → **adds** → **mults** → floor, with the
breakdown riding on the log entry so the view pops the base, then each `+3`,
then each `×2`. And **`preview()` and the real play call the same code**, so a
card's face text is written from its effects at the current state — quoting a
number you then do not use is the unforgivable bug in a full-information game.
**Every character is a question, not a stat block** — the Park Drinker (Buzz, a
strength that fades with the turn), the Busker (cards scale on what you played
before them), the Bottle Collector (free Bottle tokens and a counted hand), the
Cart Pusher (block that hits and block that stays) — and each starting deck
carries two cards that teach the mechanic on turn one. **A character is named by
their CLASS** (owner, 2026-09-06: *"maybe just English class names"*), the way
Slay the Spire names the Ironclad. Six Finnish first names used to stand there,
the one thing the English rule exempted — a name is not a language — and it was
the wrong exemption to take: a character select exists to say what the deck DOES
before a run is committed to it, and "VEKKU" does not do that in any language.
The class is the name in both skins now (the Park Drinker is the Sot over
there), which also removes a seam the lookup had: the skin used to swap the
epithet and hold the Finnish first name still. `title` is gone rather than kept
as a second line saying it again — the blurb was already carrying the person —
and the English gate reads `name` on characters now, so no field in the game can
hold a Finnish word unremarked. **A
friend bends arithmetic you already do and never adds a verb** — a verb is a
card's job — and the one to copy is Morning Can, which **costs** a card for its
energy, because a friend that only gives is a number rather than a decision.
**Everything player-facing is ENGLISH** and a gate enforces it: any Finnish left
in a card, title, friend, enemy or encounter name — in either skin — fails
`core.mjs`. Personal names are exempt; a name is not a language.
**The fantasy theme is a LOOKUP, not a second data set**: every named thing
carries a name in both skins, so the menu switch is one word per entry.
**The board is a bridge because a bench has a BACKREST** (`js/scene.js`). That
is not a theme change, it is a staging fix: a backrest crosses a standing figure
at the chest, and every puppet was being cut in half by a slat. A bridge carries
its structure underneath, so beams, braces and piles take the eye down into the
canal instead of putting a fence across the fight. Three rules hold it and the
gate checks all three — **nothing stands above the deck over the play area**
(this caught a far-side top rail above head height that still drew a line across
the frame; it is gone, and two broken stubs on the end posts say it used to be
there), **the deck is many boards and not one slab** (thirty planks over a dark
board so every gap is a shadow, nail heads over the stringers, no two tones the
same and none of them quite flat), and **the camera is close and nearly level**
(action width 4.6, tilted down about ten degrees — dead level hides the boards
entirely and makes the understructure the whole lower half of the frame, any
higher turns the bridge into a floor plan).
**The hour is EVENING and the look is Darkest Dungeon** (owner, 2026-09-05:
*"let's go Eldritch Kallio ... evening is darker etc"*, then *"art make over"*).
DD's look is a **lighting setup before it is an art style**: one warm source
close to the party, everything past its falloff going to black, one cold edge
separating a figure from the dark. So the hour is DATA — `MOOD` in `data.js`,
one rig per skin — and every surface reads it instead of being tinted by hand.
A **`PointLight` with a real distance and decay**, never a directional: a
directional cannot fall off and the falloff IS the effect, the thing that makes
the ends of the deck disappear and the middle of the bridge the only place there
is. **Fog takes what falloff cannot** (a plank at the frame edge is no further
from the torch than one just off centre, but it IS further from the camera) —
and the backdrop and near band are set `fog: false`, because fogging an already
graded picture flattens it to one colour. The backdrop gets a **film grade in a
colourist's terms** rather than a CSS filter stack: exposure, a **lifted** black
rather than a crushed one, saturation out, shadows tinted cold and highlights
toward the torch, grain, and a vignette doing most of the work of making a frame
feel enclosed — the lifted black and the split tint are exactly the two things
that sell evening and exactly the two with no filter primitive.
**The torch is PAINTED INTO the puppets**, because a cutout is an unlit
`MeshBasicMaterial` plane and nothing the scene's lights do reaches it: the hour
changed and the figures stayed in daylight, standing in front of the night
rather than in it. Three passes — a cold wash gathering to the far edge, a warm
one on the near, then a **rim on each side**, which is the load-bearing one
since a dark figure against a dark backdrop has no outline until something draws
one. **And the UI is the bigger half of any such change**: cards are the
brightest thing on screen by area, so five lit rectangles over a night scene
read as holes cut in it — dark leather stock with bone text, dark card-art
panels, and the same substitution on the roster picks and friend cards, one
cream gradient that turned out to be the loudest thing in the game.
The makeover surfaced a real bug: **the act card printed the encounter's raw
id**. `nameOf(table, id)` wants a lookup keyed by id and was handed the
encounter object plus its own id, so it fell through to the id every time and
the `||` fallback could never fire; nobody noticed while the ids read as words,
until the fantasy skin put **KING_RAT** across the screen.
**Falloff is the look; an unreadable enemy is a bug.** DD lights the RANK, not
the room, so there are two warm sources: the torch beside the party (at x −3.6,
which is the only place consistent with the rim painted into every cutout — at
−1.4 it stood to the hero's *right* while his warm edge was on his left) and a
dimmer **rank light that follows the enemy row**. And because a cutout is an
unlit plane no scene light can touch, `Arena.lightAt(x)` hands each one a light
LEVEL it multiplies into `mat.color`, **floored** by `figureFloor`: past the
floor a figure stops getting darker and only stops getting warmer. The hit flash
rides on that level rather than replacing it, or a flash would reset a figure
standing in the dark to full brightness and leave it there. The torch **gutters**
(three incommensurate sines, one slow enough to take the others down with it) and
holds still under `prefers-reduced-motion` — a steady light is a dimmer.
**Render the cast at full size, not just the scene.** Four faults were invisible
in a fight and obvious on a contact sheet: every figure had **glowing
chickenpox**, because the rim pass finds every edge in the alpha and `nicks()`
punches HOLES in it — light the clean silhouette, THEN take the bites out; the
rat's fur read as a **boar**, because evenly spaced triangles are a comb whatever
their heights are and the *gaps* are what make it fur; the rat's **ear read as
its eye**, a ringed disc mid-skull pulling every glance while the real eye was a
5px square; and the blob had **two literal rectangles**, a `fillRect` pupil and a
bar mouth — a square is the one shape that reads as UI rather than as an animal.
**The figures are MADE of paper, not painted like it** (`fibre`, `newsprint` in
`js/puppet.js`, from the owner's collage references): a torn edge is pale
because the board's core is lighter than its face, so the silhouette — and
every nick, a nick being where it tore — carries an intermittent light rim,
**lit from one side** (at a constant alpha it reads as a white sticker
outline). Newsprint goes in as rows of dashes too small to read, in **two
inks**, because a dark dash is invisible on the figures that are mostly black.
A daylight plate then exposed a week-old bug the dark had hidden: unit labels
were drawn over the HUD plate, because the gutter reserved the anchor and not
the label's own box. It is measured off the plate's rect now — and note that
`offsetParent` is **always null on a `position: fixed` element**, which broke
the first fix silently.
**The figures are CARD, so the animation moves the card** (v17, owner:
*"can you test the Paper Mario type figures here now? as a toggle in the
menu?"*, after the same direction was written up for TURF in
`turf/ART_REQUEST.md` §12). `js/motion.js` is the vocabulary and it is **pure**
— no three.js, no DOM, no clock — so `core.mjs` asserts it in bare node.
Offsets are in the figure's **own height** (one number reads the same on a rat
and on the Bridge King) and every rotation and squash is anchored at the
**feet**, because a cutout stands on a base and about the centre a rotation
reads as a sprite being spun. An attack is 0.20s leaning AWAY, 0.11s
committing, 0.30s recovering — **the anticipation is what makes a lunge read as
a lunge** rather than a slide, and the commit is under half a step so it never
reads as the figure having MOVED. Being hit **bends the card**: the shear is
the point, and since three.js has no shear field a `flex` group composes its
own matrix. That group sits **between the base and the body** — putting the
squash on the whole group made the figure's stand breathe with it, which reads
as the camera bobbing. The breath is phase-offset per figure (a row of six
breathing in unison is the tell) and, unlike the TURF brief's recommendation,
it is **on**: turf's `anim.js` stops its rAF when nothing is animating so a
breath there never stops, while this scene renders every frame regardless. It
is a **toggle, not a replacement** (`figures: paper` / `still`, persisted under
`slayKallio.figures`), and the switch is one module-level setting so it reaches
the enemies already on the bridge — comparing the same fight twice is the only
way to know whether motion carries a verb. **A contact sheet needs its own
clock**: a frame grab is ~1s under SwiftShader and the whole attack is 0.61s, so
the first strip caught the lunge once and the breath five times —
`__sk.debug.scrub(clip, t)` holds a clip at an exact moment and `unfreeze()`
gives the figures back, both gated because a hook that can freeze every figure
for good is the kind that gets left on.
**TURF's cast IS the look** (v18, owner: *"I would like the turf art used on
those figures"*; **the default since v21**, owner on the four-way contact sheet:
*"the first characters, style and all work. let's make that the default"* — the
first of the four being the plates, **die-cut**). `js/plates.js` casts 13 of the
23 figures from the owner's 32 TURF character plates; `art: drawn / turf` is
still a menu toggle and the drawn cutouts are one tap away, but the game boots
on the plates, so **the mixed row is the ordinary look now** rather than a
fallback — thirteen plated people, ten drawn rats, blobs, birds and a bear, and
it reads because they are different KINDS of thing. That promotion has one real
engineering consequence: **the preload is on the critical path**, because a
figure whose plate has not decoded falls back to the drawn cutout and BAKES it
into a `CanvasTexture` made once at construction, so everything built before the
preload resolves has to be built again (the roster, and a fight if one is
already running). And
the rule that makes it work is that **the plate replaces the PAINT, not the
process** — `paintCutout` still runs newsprint, torchlight, nicks, fibre and
grime over it, because those passes are what make a figure belong to this
bridge rather than to TURF's board (a raw plate stands in TURF's lighting in
front of a Kallio evening, which is v10's unlit-plane lesson from the other
direction; the gate counts warm pixels to prove the pass ran). The other ten
figures are the point of a lookup rather than an omission: **a roster of street
operators has no rat, blob, pigeon or bear in it**, so those keep the drawn
cutout and a mixed row is the normal state — the gate asserts nothing
non-person is cast AND that every person is, since a half-plated row is worse
than none. Plates are sized **off their INK, never their file** (each is padded
differently; TURF's `render.js` pays for the same lesson on props) and ship from
**`figures/`, not `art-src/`** — a Slay Kallio deploy is the folder minus
`test/` and `art-src/`, so runtime art there would 404. **On weapons: v19 refused eight
plates for carrying a gun and the owner REVERSED it** (2026-09-09: *"of course
they can have firearms"*). The reasoning was mine, not theirs — a knife on a bum
is plausible, a man drinking in a park with a pistol is a different game in a
different country — and `art-src/concepts/README.md`'s *no weapons* filter
cannot be applied literally anyway, since every one of the 32 plates carries
something. The ban is **gone rather than left passing vacuously**; `FIREARMS`
became `WITH_GUNS`, a **note** (a real fact about the set, established by a pass
over all thirty-two at full size, and the thing you want while casting), and the
gate now only checks the note still names plates that exist. **The cast was NOT
reverted with the rule**, which is the deliberate half: three of v19's five
recasts are better on their own terms and that reasoning outlives the permission
— `grunt-ragged`'s **bandaged fists** ARE the Old Boxer, `cleaver`'s apron and
face mask ARE the Night Shift, `knuckle` is a Bridge King — and the owner had
just approved that exact cast as the default one version earlier, so reversing
it here would undo their decision in the name of their permission. What the
permission buys is the **spare pool, 11 → 19**; all nineteen are people, so they
do nothing for the ten drawn figures and what they buy is more human enemies.
**Three passes were putting WHITE DOTS on every figure** (v20, owner: *"white
dots on both"*), and rendering the cast at full size named all three: `grime`
drew 55% of 1500 specks near-white and, unlike the dark half, **did not scale
them by the figure's own grime**, so a black coat got full snow; `nicks`
punched holes **anywhere on the canvas**, which was survivable only because on
a die-cut figure most of them missed; and `fibre` at 0.46 is a sticker rim on
pixel art, whose outline carries far more high-contrast edge than a painted
one. **A nick is damage at an EDGE** now — placed where the silhouette actually
ends — and the count had to fall with it (18+22 → 9+9), which is the part to
remember: making the placement smarter RAISED the effective density, because
the misses had been doing the thinning.
**The card can be CUT rather than die-cut** (`cut: silhouette / card`, owner:
*"circular cut card board instead of fitting to the exact dimensions of the
art"*). Die-cutting to the figure makes every edge of the drawing an edge of
the CARD, which is what forced the fibre pass to trace the whole figure; cut it
as a board — straight sides, round top, flat foot, sized to the drawing's own
**measured** ink (a board on fixed bounds stands a rat inside a poster) — and
the torn edge is the board's edge, with the art inside left alone. **It suits
the plates and hurts the drawn figures**: the painted cutouts were built to be
read as silhouettes, and a pale field behind one takes that away, while a TURF
plate carries its own internal detail and never depended on its outline. That
asymmetry is why cut and art are independent toggles rather than one "style".
**Figures are tin soldiers AND painted cardboard cutouts** (`js/puppet.js`):
`look.base` picks a stamped metal oval with a lip or a cardboard wedge with tape
over the feet, and mixing them is the point — a row of these should look
collected rather than manufactured. **Gritty is in the drawing, not in a
filter**: the ink line is drawn twice at different weights, paint is scumbled in
broken strokes of **a lighter tint of the fill and never white** (white on a
small head reads as a smear across the face rather than as light on it),
outlines are nicked because a cutout that has been carried around is not cut
clean, and every figure carries streaks, stains and specks scaled by its own
`grime`. Death **topples it in 3D**, about its feet on an axis tilted between
the camera's x and the depth axis: a flat cutout tipping in the picture plane
reads as a sprite rotating, and tipping *into* the scene is what makes it a
thing that was standing there.
**`js/cardart.js` puts a picture on every card** — a 96×62 painted panel in the
same register, cached per picture and accent so re-rendering the hand does not
repaint ten canvases. A card with only words on it is a spreadsheet row. The
gate fails on a card with no picture, a picture the module cannot draw, or a set
that has collapsed to fewer than fifteen distinct drawings.
**And the cards are in the FIGURES' register now** (v29, owner: *"please make
the turf assets the primary look"*). The figures had been TURF plates since v21
and the cards had not moved, so the frame carried two art languages at once —
and the cards are the brightest thing on it by area, which is v10's lesson
about the UI being the bigger half of any look change. Rendering one of each at
full size named the gap in four measurable parts: the cards filled every shape
with ONE flat tone where a TURF prop carries three or four off a real light;
they had no MATERIAL (a TURF barrel is rust streaks running DOWN it, chips,
dents and panel seams, and wear is most of what makes it read as a thing); the
ink line was a soft wobble against TURF's hard one; and a card shape is a
flat-on silhouette where a prop is a three-quarter volume. **Three of the four
are properties of the SHARED HAND**, which is the whole reason it was worth
doing — `wob` and `blob` draw all forty-two pictures, so banding, wear and
`amp` 1.2 → 0.75 landed on every one at once and no picture was redrawn; the
fourth, volume, is per-picture geometry and is not claimed. The five card
subjects that have a real TURF prop plate (bin, lamp, cart, cardboard, stack)
were deliberately NOT dropped in: that is the mixed-row problem without the
thing that makes the mixed row work on the bridge, where a plate and a drawn
rat are different KINDS of thing — **a plated bin next to a drawn fist is the
same kind rendered two ways.** The technique travels; the plates would not.
**The bug under it took two renders to see**: `bands()` calls `beginPath()` to
lay each half-plane down and `beginPath()` THROWS THE CURRENT PATH AWAY, so
`wear()` clipped to the last band rather than to the object and `wob`'s closing
stroke inked that band's half-plane — every card had two black diagonals ruled
corner to corner. A `Path2D` carried explicitly is the fix. A first cut of the
banding had the same fault one level up: half-planes measured from the middle
of the 96×62 card, so a small object fell entirely on one side of the boundary
and was *darkened* rather than modelled — a band has to be a fraction of the
THING, which is what makes one piece of code read on a fist and on a tram.
**Both gates are calibrated against the broken code and the first cut of each
was wrong** (Kindling's *the page was right and the ruler was wrong*, twice in
one hour): a darkness threshold on the corners was reading the panel's own
vignette and flagged 42 of 42 clean or broken, and counting distinct tones in
the glass was reading the speckle and read 8 either way. What ships is the
bottle's glass split along the light axis and compared by **mean** — a mean
cancels speckle — reading 23 with the bands in against 10 with them out, and
corner patches measured against their own median flagging 1 picture clean
against 30 leaking. It is gated as a COUNT, not a per-picture bar, because the
fault lives in the shared hand and takes all forty-two at once.
**The backdrop is photographic and the sharp band FOLLOWS THE DECK** (`js/bg.js`,
`js/scene.js`): a repaint whenever the deck's row on screen moves — a miniature
photograph is only convincing while the one sharp stripe lies on what you are
looking at, and the deck sits nowhere near the same place in portrait as in
landscape. The painted fallback is canopy as scattered dabs rather than
lollipops, haze eating contrast with distance, the canal with the treeline
smeared into it, film grain; there is a matching **out-of-focus foreground
band** along the bottom. `?bg=<url>&stereo=sbs&eye=left` puts any photograph
(or one eye of a side-by-side stereo pair) behind the bridge through the same
pass — the seam for testing real plates is a URL, not a rewrite.
**The shipped plate is the Karhupuisto bear** (`bg/plate.jpg`, the owner's own
photo, 2026-09-05), and dropping it in exposed the seam's real fault: the
backdrop texture was **stretched** onto a plane scaled to the frame. A painted
canopy of dabs has no proportions to get wrong and survived that, which is
exactly why it hid the bug for two versions; a photograph of a bear squashed
into a phone is a vertical smear. So a plate is now **CUT to the frame** — the
largest centred rectangle of the frame's own shape — and recut when the frame
changes shape or the row moves. The consequence decides the crop, and it is the
rule to remember when swapping the photo: **portrait keeps only the MIDDLE of a
landscape plate**, and that middle is what the puppets stand in front of in both
formats, so the subject goes off to one side and the middle stays a quiet mass.
Two bugs of one family came with it — a `_cutting` guard that **dropped** the
re-cut instead of folding it in (boot cuts at the camera's placeholder square
aspect, the first resize asks for the real one a tick later, and only the wrong
one survived), and `setTheme` **silently dropping the plate** because it builds a
fresh background material. Both are gated.
**One camera rule for both formats: fit the ACTION WIDTH, not the bridge** —
the deck runs off both ends of the frame on purpose. Portrait fits a narrower
width, is deliberately **flatter** (a phone frame is tall, so every degree of
downward tilt spends screen on the water instead of on the fight), and gives the
bottom to the hand, which becomes a five-column grid instead of a fan.
**LOOK AT THE WHOLE CAST, not just the first fight.** Rendering every encounter
for the first time — the blob, the rival bum, the King Rat and the Bridge King
had all shipped without anyone laying eyes on them — found a **crash** (the
fantasy `Imp Lord` look was missing its `shape`, so it fell through to the
person painter and read a `bottom` colour a rat has not got), a **boss cropped
by the top of the frame** (the camera fits the action WIDTH, which says nothing
about height — `ensureHeadroom()` pulls back only for the fight that needs it),
a **three-wide row on the frame edge** (the layout was guessing the visible
width from the action width instead of asking the camera: `halfWidthAt(z)`),
and a **unit label off the top of the screen** on the one fight where reading
the intent matters most. All four were invisible to a green suite. The framing
gate now measures each sprite's own BOUNDS rather than its centre point and
walks **all six encounters in both orientations**, and `__sk.debug.jumpTo(i)`
exists so nobody has to win five fights to look at the sixth.
`window.__sk` is the seam the browser gate drives, and `setSpeed(0)` + `flush()`
drain the replay queue — the view reads the engine's log back at a human pace
the way turf's `anim.js` does, so nothing in the test is timed off the clock.
**Six bots that play differently** (`test/bots.mjs`, a measuring instrument and
never a gate) — every balance number this game had came from ONE bot that plays
the highest-value card it can afford, which empties its hand, while Roope's whole
mechanic is holding one; so "the collector wins 2%" could mean the character is
weak OR that the instrument cannot hold him, and one bot can never say which.
Each is a policy over **six decisions** — card, map, event, rest, pick, draft —
and `greedy` is **the control**: the engine's own `botStep` imported rather than
copied, so its column reproduces v11's recorded rates by construction (TURF's
discipline; a control that reproduces the known numbers is what makes the other
columns mean anything). **The finding is that `synergist` beats `greedy` by 17
points on Ilona and 19 on Vekku** — playing your powers on turn one and the
card that counts what came before it LAST is worth more than any tuning here,
and the greedy bot answers that backwards every turn because it sorts by face
value, so every balance number before this was measuring a bot that did not know
what order to play in. The **negative** result carries as much: `hoarder` did NOT
rescue the collector (3% against 2%), so Roope is weak at his own best line
rather than mis-measured. And **surviving is not winning** — `defensive` reaches
act two most and wins least, because both bosses are damage checks. The bots
found a real bug on one seed in nine hundred: a rest offering an upgrade with
every card already upgraded had **no way out** (`skipPick`/`pickable` are the
fix, and the panel now offers to walk on).
**`native` is the seventh bot and one card policy per character** — it shares
`synergist`'s drafting and walk exactly, so any gap between those two columns is
the mechanic and nothing else. It moved the Dog Walker 5% → 24% (nobody had ever
played her) and, with four policies now agreeing, let the two genuinely weak
characters be named. **The Bottle Collector was ONE NUMBER**: `dig_the_bin` cost
1, a third of a turn's energy spent on setup by a character whose line is dig
then cash, so he dug and could not afford to cash; at 0 the bots go 3/6/7% →
13/29/16% and nothing else moves him (deepening the counters reads as noise).
**The Park Drinker was diffuse** — no single number moved him at 200 seeds;
72 HP (he was the frailest AND the weakest, two disadvantages for one price),
First Sip 3 Buzz and Never Sober 3 a turn together take him 8% → 14%, and he is
**still last for a structural reason: buzz does not compound**, so he cannot
build into a boss the way block-that-stays can. Left open rather than papered
over. The **HP ledger** answers what the deaths list cannot — an ordinary fight
costs 8.9 HP, an elite 16, a boss 41.5 — and its first cut was wrong in a way
worth keeping: it subtracted end from start, but the post-fight heal lands in
the same step that closes the fight, so it reported 5.4 against a 6 HP heal and
would have had someone cut the heal. **Sum the drops; a heal is not a fight
being cheaper.** Twelve event checks in `core.mjs` were literals (`hp === 68`)
and a two-point HP change failed all twelve at once — none of them is about the
Drinker's HP, so they read `CHARACTERS.drinker.hp` now.
**Enemies REACT now** (v23). Every one of the seventeen this game shipped with
was a fixed loop with a random start — the move lists differ, so a dealer curses
where a preacher buffs, but the SHAPE was identical and nothing on the bridge
reacted to anything, which is TURF's *"eighteen portraits of one enemy"* in a
subtler form. **`when` on a move is the whole feature**: the enemy takes the
first move whose condition holds, else the next in its rotation, and the
rotation walks only the UNCONDITIONAL moves. Four conditions, one user each
because a condition with no user is dead code — `first` (the Lookout's opener,
the one thing a rotation can never do since a rotation starts anywhere), `alone`
(the Scrapper enrages, so kill ORDER is a decision), `walled` (the Hard Case
answers a wall with frail — block was strictly safe before this), `hurt`+`once`
(the Bottle Thief's one second wind, and the Bridge King having had enough at
half). **Three bugs came out of it**: intents were planned BEFORE the fight
state was reset, so an opener read the previous fight's turn counter; **`walled`
could never once have fired**, because an intent is planned at the end of the
enemy phase for the turn after, by which point the block it reacts to has been
spent absorbing the attacks that just landed (it reads what the row walked
INTO); and `enemyPhase` crashed on a null intent, impossible before v23 and now
a state the engine itself produces. And one brittleness with the same shape as
v16's `hp === 68` literals: putting a conditional move at the FRONT of a list
shifts every index behind it, so four unrelated checks failed at once —
`moves[2]` is `moves.find(m => m.id === …)` now. **The measurement is the honest
half**: best lines went 14/29/30/35/24/16 → **15/43/25/43/19/16**, the mean
barely moving (25→27) while everything under it moved in BOTH directions and
the band got wider, not tighter. Three changes landed in one version (two fights
per act pool, four enemies, five reacting) against one measurement, so there is
no causal story to give and none is invented — it needs a tuning pass with the
changes separated, and VERSIONS.md v23 records that it has not had one.
**THE NOISE FLOOR IS 13 POINTS PER CHARACTER, AND IT WAS NEVER MEASURED UNTIL
v24.** Four independent blocks of 150 seeds against IDENTICAL code swing a
single character's win rate by up to **13 points** while the MEAN across the
six swings **2**. `bots.mjs` carried "a few points at 150 seeds is noise" as a
GUESS from v14, and `report()`'s findings bar was 8 points — *inside* the
floor, so it was admitting noise as a finding by construction. The bar is
`> NOISE.perCharacter` now, anything between 6 and the floor prints as
explicitly not a finding, `node test/bots.mjs --noise` re-derives the floor on
demand, and the footer names the measured number scaled to the sample actually
run. **Read the mean; a per-character cell at 150 seeds is worth about ±6.**
What it takes back: **v23's "the band widened" is withdrawn** (separated, the
new fights are +2 points, the boss enrage +1, everything together +3 — a 2×2
that reads almost flat), and **v16's Park Drinker buff was overstated** — sold
on "8% → 14%", it re-measures at 600 seeds as greedy **+0**, synergist **+4**,
native **+6**; the +6 reproduced on a 4× sample so it is probably real, but the
evidence supports "a few points on his best line and nothing on the naive one",
not the headline. v16's Collector (+23 on synergist) and v14's synergist
finding (17 and 19) both clear the floor and stand.
**PAPER MARIO'S OTHER HALF, AND THE ART WAS ALREADY IN THE REPO** (v25). v17
moved the card and left the drawing alone, which is half of what it promised:
Paper Mario moves the OBJECT *and* swaps a small number of drawn frames under
it. Asked whether all of TURF's characters were in, the honest answer needed an
enumeration rather than a memory — and the enumeration found
`turf/art-src/sprites/cast/`, seven unopened subdirectories holding a **seven-pose
set per character** (idle, move, attack-windup, attack-release, hit, death-fall,
death-down, two facings) generated to `ART_REQUEST.md` §6's own frame table and
read by **nothing**. `leopard` — the Dog Walker since v18 — is one of the two
carried through the whole table. **`frameAt(name, t)` walks the SAME stage
durations `poseAt` walks**, so a drawing cannot end up one beat out of step with
the transform: the attack's stages are 0.20/0.11/0.30 and the swap to the
release frame is the same instant as the commit because it is the same number
read twice. The **recovery HOLDS the release** — the arm is extended and the
body is settling under it, so popping back to idle on frame one reads as a
second, faster attack. Textures are **baked at construction, never on the beat**
(`paintCutout` runs newsprint, torchlight, nicks, fibre and grime; that is far
too much work to do inside an attack), `posesFor` returns `['idle']` for
everything else so the ordinary figure pays what it always paid, and a frame
that failed to decode resolves to idle rather than to a blank plane. **Front
only, and that is geometry rather than economy**: everybody faces across this
bridge and `body.scale.x = facing` already mirrors the enemy row, so a rear
frame would never be drawn. Death is the exception that is not on a clip — the
topple is physics, so `death-fall` goes over and `death-down` lands.
**SIX PEOPLE OFF THE SPARE PLATES, AND ONE VERY CLEAN NUMBER** (v26). Six of
the fourteen uncast plates are on the bridge, each cast for what the PICTURE
shows rather than for a hole in a stat table — `gunner` is the Debt Collector
and is **the second figure that can act**, since he is the other character with
a full pose set. Two new conditions, one user each: **`crowded`** is `alone`'s
mirror, so thinning the row cuts both ways; **`bleeding`** is the first that
reads YOU rather than the row — `walled` reads the hero, but it reads one
turn's choice, and this reads the state of the run. **The measurement is the
version's real content.** 400 seeds a cell against a v25 control: every bot's
mean win rate is flat, and what moved is **what an ordinary fight COSTS — +1.0
± 0.2 HP, six bots, one direction** — while the elite and boss costs do not
move at all. The share of a run's HP lost to ordinary fights goes 46% → 50% on
greedy, which is the direction v11 asked for and had never got. **And the
separation is complete**: split by act and run as two more blocks, the act-one
three reproduce v26 exactly and the act-two three reproduce the CONTROL exactly.
**The act-two additions are not flat, they are INVISIBLE** — 30-45% of runs
reach act two and those that do draw six spans from a thirteen-fight pool, so
three additions there are barely sampled. That is a fact about the instrument
nobody had written down, and it means `bat`, `sable` and both new conditions
are **unmeasured**, which is a different claim from harmless: anything aimed at
act two needs its own harness first. One cost named rather than hidden —
reaching act two fell 6-12 points while the win rate did not, so the runs that
used to die at the Bear now die earlier at the same rate, and whether that is
better pacing is taste, not measurement. **The findings bar now scales with the
sample**: v24 measured 13 points at 150 seeds and then held every later run to
that number, so a 400-seed block (real floor ~8) was throwing away findings it
had paid for. Two more brittle checks of the `hp === 68` family fell out — the
condition list was typed into `core.mjs` and now reads `WHEN`'s own keys, and a
check on digging in a bin was really asserting WHICH FRIEND the seed rolled,
since a friend that grants max HP grants the HP with it. And a third ruler moved
with the thing it measured: the deck-falloff check samples planks near the torch
against planks far from it, but **the rank light FOLLOWS the enemy row**, so a
wider row flattens the very ratio being measured — left on whatever fight the run
had wandered into it failed on a scene with nothing wrong with it. Pinned to
encounter 0 now, which is three rats in every version. Kindling's band-brightness
lesson again: *the page was right and the ruler was wrong.*
**THE OWNER'S OWN 26 ARE CUT AT LAST** (v27, `turf/tools/sheet-cut.mjs` →
`turf/art-src/sprites/cast/roster/`). The thirty `*-plate.png` files are **new
characters generated in the sheets' technique** — `turfGrim` says in as many
words to copy the technique and never the reference's specific character — so
the owner's OWN roster existed in this repo as two magenta PNGs and nothing
else: 20 on `casting-sheet-full.png` and 6 on `casting-sheet-3.png`
(`-detail-1` is a byte-identical duplicate of the latter and `-detail-2` a zoom
crop of the former). Nothing is generated; Idle is the one pose that never
needs a model, and `cast/README.md` already said so. Three things the tool gets
right that a nominal grid does not: **cells are found by PROJECTION** (the
sheets "bleed slightly past their nominal boundary" and a nominal crop put a
sliver of a neighbour into `gunner-idle` twice), each figure's own top is
tightened out of its row band (a band is as tall as its tallest member, so a
short character cut to it stands in the air), and **a prop can BRIDGE two
cells** — the sledgehammer reaches into its own back view and merged two
figures into one 300px run, silently shifting every name after it, so an
over-wide run is split at its thinnest interior column. **The key is two-stage
and that is the whole difference between a cut-out and a sticker**: the sheets
are antialiased AGAINST magenta, so the pixel ring where a figure meets the
background is its colour BLENDED with the key — nowhere near the key, kept by
any distance threshold, and the result is every character wearing a magenta
rim. Stage two recognises contamination rather than proximity (magenta has no
green, so it reads as R and B both well above G) and tests **edge pixels only**,
or a purple pair of trousers gets eaten from the inside. What it unlocks: a
pose set for any of the 26 is now **12 generations against a local reference
crop** rather than a re-derivation of the recipe — and that step is the first
one here that needs an API key, which this environment does not have.
**THE ACT-TWO HARNESS, AND ACT TWO HAS NO MIDDLE** (v27, `node test/bots.mjs
--act2`). v26 proved the whole-run matrix cannot see act two; this starts there.
Phase A snapshots every `native` run **at the door of act two** — deck, friends,
HP, route, and the rng's exact internal state, which mulberry32 exposes as one
integer so a resumed run is bit-identical to one that never stopped (`core.mjs`
asserts it; a snapshot that dropped the rng would still RUN, it would just be
measuring a different game). Phase B resumes every snapshot under every bot. One
bot breeds the population on purpose, so a column is about act two and not
about arrival strength — which makes every rate a **ceiling**. The floor is
re-derived for this instrument: **8 points per character** at ~236 arrivals a
half. **What it found: act two is a Bear check and almost nothing else.** For
every non-random bot "The Bear Wakes" is **78–95% of all act-two deaths**; the
ordinary fights cost 11–13 HP and kill nearly nobody; the Bear costs **42–65 HP**
against arrivals at ~87% of max. Every enemy v23 and v26 put into act two is
*present* in the deaths list at 1–5% and is not what decides a run. **The Cart
Pusher wins act two at 66% from the door; nobody else clears 40%** —
block-that-stays is the one mechanic that accumulates across a fight, which is
v16's "buzz does not compound" confirmed from the other side. The Drinker from
the door is mid-pack (30%), not last: his weakness is *two* things, arriving
least often but one (70%) AND converting at the mean. The Boxer is the one
genuinely worst in act two (22%). **The harness is deterministic from the seed,
so a change that cannot touch a character's cards must reproduce that column
EXACTLY** — a control by construction, and v28 leans on it.
**THE PARK DRINKER COMPOUNDS** (v28). v16's structural diagnosis — *buzz does
not compound* — was right, and v27 confirmed it from the other side (the
character whose mechanic accumulates hardest beats the Bear). The fix is one
rule, not a number: `RULES.buzzCarry = 1/3`, a third of the buzz survives the
end of turn, which gives it a **fixed point** rather than a reset (Never Sober's
+3 settles at 4; gated) so it compounds without running away and the drink still
mostly wears off. **Measured against an EXACT control**: buzz is on no card but
his, so the deterministic harness must reproduce the other five characters'
columns to the arrival — and does, byte-identical across carry 0/⅓/½. His best
line goes **21% → 32% whole-run** (last → fourth) and **30% → 39% from the door
of act two**, both clearing the 8-point floor; the naive lines move +5/+6,
inside it — the rule rewards knowing how to play him. **⅓ not ½**: half lands
him second only to the Cart Pusher and turns "mostly wears off" into "half
stays", which is a different character. Withdrawn: GDD §6's *"Numbers will not
fix that"* — the numbers tried were sizes of a thing that reset; the carry is
what stops the reset.
Gates: `node slaykallio/test/core.mjs` (761 checks) and
`NODE_PATH=$(npm root -g) node slaykallio/test/smoke.cjs` (130). Hub entry:
`hub/games.js` id `slaykallio`, marquee `bench` in `hub/art.js` (the key kept
its name through the bench-to-bridge change; the drawing is a bridge), accent
`#c8a03a`. Build tooling: none — same no-build rule as everything else here.
**Deployed to `gh-pages` 2026-09-05 (v6), and `deploy-hub.mjs` is NOT the tool
for it** — its `OWNED` list is the arcade *shell*, so it ships no game folder at
all. A game deploy is a copy of `slaykallio/` (minus `test/` and `art-src/`)
plus this cabinet's own rows, and the two catalogue files are the trap:
`games.js` and `art.js` are `THEIRS`, and the live catalogue carries cabinets
this branch has never had (`piritori-godot` when this one shipped), so the entry
and the marquee must be **spliced into** the site's copies — overwriting them
deletes somebody else's cabinet from the floor. `versions.json` gets ONE row by
hand: never regenerate on the deployed tree, and do not reach for `--repair`
either, because it also moves whatever else has drifted (three other lanes'
cabinets that day) and widens a deploy that is supposed to be limited to one
game. Last trap: hand-deploying skips the token renumbering, so check the
`../hub/shell.js?v=` the rest of the site asks for — this cabinet shipped pinned
to `v17` while fourteen others were on `v34`.
**THERE ARE TWO SLAY KALLIO LINEAGES AND `git merge-base` RETURNS NOTHING**
(found 2026-09-10). This is Eeri's disease in a second project, and it is why
the owner asked for *"the turf characters back as the main style"*: **the
deployed game has never had a plate in it.** The live cabinet is `gh-pages`
v7 (PR #496, "card targeting") and carries no `plates.js`, no `figures/`, no
`bg/` and no art toggle — nothing on that tree so much as mentions a plate. The
plate system, the route map and the Paper Mario motion exist ONLY in
`claude/slay-kallio-project-3lv3l9`; `input.js` and v7's card targeting exist
only on the site. Version numbers collide exactly as Eeri's did (their v7
against this branch's v30) so `hub/versions.json` looks fine. **A wholesale
deploy of either tree DELETES the other's work** — the live one loses the whole
TURF cast, this one loses card targeting — so this is a reconciliation, not a
copy, and it needs the owner to say which lineage is the game before anybody
writes to `gh-pages`. Eeri's recipe applies: merge by KIND against the content
ancestor each `VERSIONS.md` names, never `--allow-unrelated-histories`.
**A style toggle is a comparison, not a decision** (v30). The style switches
exist so the same fight can be watched twice, which means the owner flips them
WHILE COMPARING — and every flip writes to `localStorage`. So a value picked
while looking at four options beat the default for good: v21 made the plates
the house answer and any browser already on `drawn` never saw it. `LOOK_REV` in
`main.js` is bumped when the house answer moves and a stored `art`/`cut`/
`figures` older than it is dropped rather than obeyed — gated both ways, since
a reset that ate every choice would be worse than the bug. The theme, the seed
and the run are untouched: nobody sets those while comparing.
**THE OWNER'S OWN 26 ARE THE CAST, AND THEY ARE CUT OUT** (v34, owner:
*"continue development with the new directions and assets"*, then mid-build
*"characters should look more like cut outs"*). v27 cut his twenty-six out of
the casting sheets and, through the join, nothing read them — all 23 cast
figures were generated `*-plate` files, most of them drawn FROM one of his.
Every cast slot is one of the 26 now, cast for what the picture shows, which
mostly means the original replacing its copy (`grunt-barfly` →
`beanie-bottle`, `grunt-ragged` → `rasta-bandaged`, `cleaver` → `cook-mask`);
`sledge` turned out to have been shipping as the generated plate under the
same name. `core.mjs` fails on a cast plate that is not one of the 26. **The
cut-out is the default cut, and it is cut AROUND the figure**: the first draft
printed the art on a round-topped standee (#484's phrase taken literally) and
it read as a sticker on a tombstone — the board was a field behind the figure
and took the silhouette away, v20's objection to boarding a rat now on
everyone. `cutoutBorder` dilates the drawing's own alpha into a kraft border
(a raised arm keeps air under it), cuts the foot flat, and darkens the outer
2 px as the card's edge — and because the silhouette survives, it cuts every
figure, plated or drawn, so a row is one kind of object. The gate measures the
SHAPE of the growth (a border: ink +8–90%, width +6–22 px), not its amount.
`LOOK_REV` 3 drops a `cut` saved against the old default. **`ART_REQUEST.md`
is the ask for everything else in the 26's register** — and its §2 is the v33
finding as a spec: the TURF scenery is an iso render behind a perspective
bridge and reads as a poster; backgrounds must be made in the bridge's camera
(36°/46° vFOV, eye 1.6/1.25, ~10° down, action width 4.6, portrait keeps the
middle).
**ACT TWO HAD NO MIDDLE, AND THE BY-KIND LEDGER COULD NOT SAY SO** (v35).
`--act2` now prices every SPAN — met, HP, and how often it kills — because a
table that averages thirteen fights into one number cannot tell a pool where
every fight costs eleven (an HP tax the boss collects) from one with two
fights that cost thirty (a route with a decision on it). On v34 it read: the
Bear 41.3 HP and **67% of everyone who met it**, and **eight of the thirteen
ordinary fights under 11 HP killing 0-1%** — act two was act ONE's shapes with
a mutation multiplier on top, and two gulls and a pigeon is a fight you have
outgrown by the time it is offered. The retune is **rosters, not numbers**
(a second gull, a second thief, a second Sable, a third spawn, a rival behind
the Dealers), and it moved the ordinary fight 10.9 → 15.4 HP and where act two
ends by **18 points on greedy and 19 on hoarder** for about 3 points of mean
win rate. **It half-worked and that is the finding**: the naive lines die in
the middle now, the strong ones still die at the Bear (`native` 83%), because
a competent deck walks the middle and then meets a 41 HP check — moving THAT
needs a cheaper Bear or spikes that threaten a HEALTHY hero, and neither was
tried. **One rule was built, measured and CUT**: the night taking the breather
(the post-fight 6 HP scaled by the hour) cost every bot four points of win rate
to move the same needle three, and on top of the retune bought two for two —
kept at the site in `engine.js` because it is the obvious next idea and it does
not work. Two bugs: the ledger flushed a fatal fight on the same iteration that
set its loss, so **every span including the boss read 0% kills**; and v34
shipped `VERSION` at 33 while `VERSIONS.md` and `hub/versions.json` both said
34 — the arcade advertised a release the cabinet denied, and `core.mjs` now
reads both files and fails when they disagree.
**THE ASCENSION LADDER, AND EVERY RUNG RIDES A LEVER THAT EXISTED** (v36).
Six rungs — an elite offered a span earlier, what you meet mutated a level
ahead of the hour, a rest giving back a fifth instead of a third, a carried
Doubt, a point of Strength on every boss, a third instead of a half between
the acts — and **no new mechanic**, which is the point rather than a saving: a
ladder that needs new systems is a second game. Rungs are **cumulative**, so
only rung 0 can be an exact control, and `core.mjs` proves it IS one by driving
whole bot runs at rung 0 and at no rung and comparing the LOGS entry by entry.
Getting that check right took three passes and the ruler was wrong every time:
**`uid` is a module-level counter**, so two identical runs number their cards
and enemies differently purely by running second, and it rides on `target`,
`enemy`, `src` and `from` as well as on `uid` — it renumbers by order of first
appearance rather than stripping those keys, because WHICH body was hit is what
the control is checking. Measured at 150 seeds a cell (`--asc N`), `native`
reads **25/22/19/16/11/9/6%** and `synergist` 18/17/14/12/9/7/5 — monotone on
both competent bots with no tuning pass. **Rung 1 is the weakest and that is a
fact about the RULE**: an elite is offered, not forced, and a competent line
declines it (greedy even goes UP, which at a 13-point floor is noise, not a
finding). Two rules a rung may never break, written at the lookup: it may not
make a run non-deterministic from the seed, and it may not hide information —
rung 5's boss hits harder and the intent line quotes the bigger number.
**A ladder is a DECISION, not a comparison**, so unlike `art`/`cut`/`figures`
it is kept OUT of `LOOK_KEYS`: v30 drops a stored look older than the house
answer, and doing that to a difficulty somebody earned is the same bug with the
sign flipped. Stored per character, raised by ONE and only by a WIN.
**The spelling is one word, `slaykallio/`** (owner, 2026-09-05). PR #448 seeded a
hyphenated `slay-kallio/` from TURF concept salvage; that is the losing spelling.
**The concept pack is FILTERED, not adopted** — `art-src/concepts/README.md`
carries the five filters and a verdict per sheet (three kept, six rejected), and
the two rules that did most of the work are *identity only, never pixels* and
*no weapons*: nearly every figure in the pack carries a knife, which is TURF's
grammar and not a game whose verbs are a swing, a bottle and a shopping trolley.

### TURF (`turf/`) — grid tactics, ACTIVE
**Owner's brief, 2026-08-28: `turf/GDD.md` and `turf/PRODUCTION_PIPELINE.md`, read those
before touching anything — this section is the summary, they are the source.** Three street
operators fight turn-based tactics on a grid in a grim, rain-lit Nordic city — Into the
Breach's full-information telegraphing crossed with Metal Slug Tactics' numerous-weaker-
enemies energy, Mewgenics-lite progression on the roadmap but explicitly **not** in v1.
Milestone 1 (one encounter, no loot/XP) shipped and is **passed** — GDD §9's Phase 2 list is
now struck through in full: **five encounters** in sequence (`SEQUENCE` in `main.js`), XP and
levels, weapon-swap drops, and as of v21 **trinkets**, which closes §5's v1 progression list.
The GDD's exit criterion — the fight is "fun/tense to play through repeatedly" — is still the
open question, and it is a feel question only a playtest answers, not another system.
**Everything through v19 is live** at `/Suds-Jack/turf/`; the deployed build ran on v9 art for
a long time, so a cabinet that looks wrong is worth checking against `hub/versions.json`
before assuming the code is.
**Everything is data** (`data/{units,weapons,enemies,encounters}.json`, GDD §3's rule) —
the engine (`js/grid.js`, `js/combat.js`) reads ids out of them and knows
nothing about "a knife" or "a shotgun" as concepts, so Phase 2's encounter sequence or a
fourth enemy archetype is new JSON, never a rebuild. The grid is **orthogonal
(4-directional)**, not 8 — Into the Breach's own convention, and what keeps range and line
of sight unambiguous. **Two cover kinds, genuinely different**: full cover (dumpsters,
fences) blocks movement and LOS outright; partial cover (crates, curbs) only softens a
ranged hit (−30% to-hit) and never blocks anything — melee is hitChance 1, deterministic,
so cover is a reason to close distance, not a permanent hiding spot. **The telegraph is
real ITB**, not a one-time snapshot: `combat.js`'s `planIntent` is recomputed after *every*
player action (not once per round), so the "this enemy will move here and hit that unit"
markers on screen never go stale mid-turn — verified in `test/smoke.mjs` by asserting the
telegraph map actually changes shape after a player move. **Knockback** (the pipe's whole
reason to exist) pushes along the dominant axis of the hit and stops at the first blocked
tile — a target shoved into a wall or another body just stops, it does not tunnel through.
`approachTile` (`grid.js`) is the one function that answers "can this unit reach a tile
that lets it hit that target this turn" — the AI's telegraph, the UI's click-to-attack
highlighting, and the actual click-to-attack command (`combat.js`'s `orderAttack`) all call
it, on purpose: it was written three times in three files before being pulled out, and a
fourth copy is a bug waiting for someone to fix only one of them.
**THE INVARIANT: the player sees every consequence before committing** (v39, owner:
*"rewrite ai.js + combat.js as one system in a single pass. State the invariant up front"*).
`combat.js` is that one system; `ai.js` is gone. Every change to the board is made by one
function, `resolve`, which logs what it does as it does it — **the log IS the effect list**,
the same one anim.js animates. A **preview** is `resolve` on a copy with an oracle for the
dice (`previewCommand`: your rolls all land / all miss, each branch carrying the effects, the
telegraph the board would show AFTER, and the result). The **telegraph** is that preview per
rival, and the badge reads the rival's own preview. The **enemy phase** runs the frozen plan
through the same `resolve`; where the board moved under a plan the rival HOLDS and the log
says why (`blocked`/`died`/`displaced`/`target-gone`/`out-of-position`) — never silent, never
improvised. **It found two live lies**: the badge missed the +1 a four-tile step banks
(`grunt_runt`/`grunt_milo`, move 4 — execution banked the step then struck, the forecast was
taken before it, and the v34 gate compared the badge to the same mis-timed forecast), and
the mirror image — a plan previewed mid-player-turn carries momentum `endPlayerTurn` wipes,
so rivals are previewed from the top of the phase. The rewrite is **proven faithful by
`balance.mjs` reading bit-identical** (53/82/65/32/68/18/12): the dice are asked through one
seam in the old order and the brain's scoring is untouched. Two owner directives are
recorded in `MST_PARITY.md` §4: Blender iso facings before the Piritori move (no Blender
here, not acted on), and rot.js FOV only / skip PathFinding.js — **taken in v40**.
**RULE PROFILES — TURF is also Piritori's Option A** (v43). `js/rules.js`
holds profiles an encounter opts into with `rules: 'piritori-c11'`: armour,
brace and bandage verbs, edge cover (`[x, y, 'north']`), supercover sight with
bodies blocking, no momentum or drops, Piritori's LCG dice, and frozen plans
(a broken plan holds whole). piritori-eden vendors this engine pinned
(`web/vendor/turf`, `web/tools/vendor-turf.mjs`) and holds it to the same
battle request as its C line. **The promise is that TURF's own game cannot
see any of it**: no `rules` means no profile field in the state and every old
path — `balance.mjs` must read bit-identical and `test/rules.mjs` asserts the
rest. A rule a profile needs is a switch read where that rule forks, never a
second engine; the rival brain is deliberately NOT a switch.
**Line of sight is recursive shadowcasting** (rot.js's algorithm ported into `grid.js`,
no dependency; BFS movement untouched), shipped as the **MUTUAL** rule: A sees B iff B sees
A. Raw shadowcasting is asymmetric (4,887 of 81,810 tile pairs across the boards) and so,
nobody had noticed, was the old Bresenham line (2,290) — a pair where a rival can shoot
you from a tile you cannot shoot back at is hidden information by geometry. Mutual is
+2.3 points of visibility over the old rule, leaves six of seven balance rates
bit-identical at 200 seeds and moves `the-crossing` 22→54: traced, it is a holder that
used to have to step ONTO an extraction pad to get a shot and now fires past the wall's
corner from where it stands. Raw `fov` and `either` take `underpass` 26→11 (corners pay
the side holding them). `lineLOS` stays as the control, `balance.mjs --los <mode>` runs
any of the four, and a gate asserts symmetry over every pair of every board. **The trap**:
the first four columns came back bit-identical because `balance.mjs` imported
`../js/grid.js` bare while the engine imports `./grid.js?v=6` — two module instances, and
the switch flipped the one nobody plays on. It is re-exported from `combat.js` for that
reason, and a smoke gate asserts a flip there changes what a rival can shoot.
**READING A HUMAN INSTEAD OF A BOT** (v41). Every number this project had came from a
bot, and no bot can answer GDD §9's exit criterion — that the fight is "fun/tense to play
through repeatedly" — because a bot has no clock, never hesitates, never misreads a
telegraph and never closes the tab. `js/playlog.js` reads those four off a real session:
**where they hesitated** (a clock opened when the board became theirs, with the enemy
phase thrown away rather than averaged in), **what was offered and never used** (counted
once per encounter, and `neverUsed` lists only what was OFFERED and declined — a skill the
run never put on screen was not refused, it was missing), **whether they walked into a
forecast marked LETHAL** (the incoming total read before and after a move, lethal measured
on the TOTAL the way the board's badge measures it), and **where they STOPPED**, which is
not the same event as losing and had been invisible since Milestone 1. It is a READER like
`anim.js` — the engine is untouched — and it hangs off the animator's single `onEvent` and
the single `onChange`, never off the five command handlers, because a reader wired per
handler misses the sixth one somebody adds. **Local only**: it writes through the site's
own `hub/playlog.js` ("Local-only by design ... nothing is uploaded"), whose header invites
exactly this, which is also how Toko's counter can read a session back without learning
anything about TURF; the import is dynamic and swallowed on failure, the sting's rule. Two
bugs came out of driving a REAL browser session and neither was visible to a pure test:
the reader counted **three moves for one tap** because `onChange` runs several times per
action and "the freshest log entry" is the same each time (the cursor now lives in
`playlog.js` where a bare-node gate holds it), and **every rival swing was filed as the
player's command** because the enemy phase appends its own attack entries while onChange
runs (whose command it is comes from the actor in the entry, since `state.turn` has already
flipped). `summarise()` is pure, its `headline` ranks quitting above losing on purpose, and
`__turf.play.report()` prints it. No upload, no dashboard, no consent prompt — there is
nothing to consent to.
**NO CARDBOARD, AND METAL SLUG TACTICS' TECHNIQUE ON THE WHOLE BOARD** (v45,
owner: *"get rid of the cardboard part of the player characters ... a huge leap
into the visuals, more Metal Slug Tactics look that was in the art bible"*). The
bible is ART_REQUEST §2: a hard outline carrying the silhouette, flat fills with
no soft edges, a real pixel grid. **The cardboard** was v38's kraft extrusion and
its resting 0.42 rad turn; yaw is zero everywhere now and the edge is never
drawn (the standee keeps the mechanism behind a `thickness` of 0) — hop, lean,
lunge and the death fall stay, because those are motion. **`js/mstcut.js`** is
pure and re-cuts every plate at load onto a **58px figure grid** (`MST_H`),
chosen off a contact sheet (`tools/mst-sheet.html`) rather than guessed: 29px is
the board's own grid and collapses a face (§2.4's rejection, again), 87px is
just the plate with an outline. Median sampling (a mean smears the plates' own
line art into every fill), MAXIMIN-seeded k-means to 18 bands (quantile seeds
ate every white trainer), hard alpha, a closed 1px outline. **Props are cut at
the figures' density** (`MST_DENSITY`, 2 cut px per board px) so a bin and the
man beside it share one grid, with a lower coverage threshold because a
bicycle's spokes never reach half a pixel. **The board**: the plate had a 55-85%
black scrim over the whole photograph and every tile a near-black outline —
most of why the yard read as murk — so the scrim is 18-42% and the grid a light
hairline; the plate is **cut too** (`flattenImage`: median denoise, 28 bands
fitted to itself, a value lift, two 3x3 majority passes, because the first cut
was a speckle no majority filter could touch) **in a module Worker**
(`platecut.js`, ~1.2s desktop, seconds on a phone — never on the main thread),
the photograph staying up until the cut arrives. The role glyph moved off every
figure's chest onto a **nameplate** (dark frame, faction cap, HP ticked per
point). It is a switch — `Look` on the title, `?figures=painted`, stored as
`turf.figures` — because a style toggle is a comparison. **The ceiling is
named**: an algorithm cannot decide an eye is one dark pixel, so `js/mstart.js`
maps a plate to a **hand-authored** sprite the board then draws instead of the
cut, `tools/mst-export.mjs` writes native scaffolds and `--check`s a delivery
with `mstProblems` (the one definition the gate also uses).
That lane is set down: **`turf/art-request/`** is the work order now (131
pictures for GPT: person + pose guide + words, one page each, all written by
`tools/clips/request.py`; `intake.py` checks and cuts what comes back,
`pack.py` puts it in the game). **Never copy a pose from a finished walk**:
all seven have repeated or swapped legs, which is why the guides come from a
posed dummy (`tools/clips/dummy.py`). A deploy leaves `art-request/` behind.
`test/png.mjs` reads PNGs in bare node so
the gate holds all 32 real plates to the bible and asserts the highlights
survive against the draft that lost them.
**THE READING IS ON THE SCREEN, AND A RELEASE PIN LIVES IN ONE FILE** (v44).
v41 built the instrument that answers GDD §9's exit criterion and then put the
answer behind `__turf.play.report()` in a **console** — and this game is played
on a phone. A reading nobody can reach is a reading that does not exist, and it
went unnoticed for two versions because a console works perfectly on the machine
the code is written on. `reportLines`/`reportText` are PURE, so `smoke.mjs`
asserts the **wording** in bare node the way it already asserted the numbers:
two lines are written so they cannot be read as a score (closing under fire is
usually correct; a declined skill may be a weak skill), and a report that blames
the player for the board is a worse instrument than none. The card is **closed
by default and one line tall** — the result screen already gates Continue behind
the skill pick, and a report about legibility that pushes that button below the
fold would be its own joke — and it is on the **title screen too**, which is the
only place a QUIT can ever be read, since a closed tab files its record on
`pagehide` and by the next visit there is no result screen left. One folding
(`sessionSummary`) serves the card and the console, so they cannot give two
answers about one session. **`summarise()` was left alone**: its "too few plays"
headline is right for an instrument with a sample and reads as a shrug at the
block you just finished, so the card substitutes *"one block in — the numbers
below are real, the pattern is not yet"* and the gate asserts the instrument's
own wording is unchanged. **Copy, then paste** is the whole point — one session
on a sofa becoming readable by somebody who was not holding the phone — with a
selected `<textarea>` fallback where the clipboard is gated.
**Four faults, and only one of them a gate could have found.** The pad's default
A press is `buttons[0]`, so a toggle above Continue silently made A *open the
report* instead of starting the next block, and the Copy button — enabled, in a
**collapsed** body — was in the list too: `menuButtons()` now drops anything with
no client rects (`offsetParent` is always null on a `position: fixed` overlay,
kindling's trap) and sorts `data-secondary` last. The other three came off
**screenshots**: the headline read `1 time(s)`; the card counted ITSELF as an
affordance, so `report` appeared in its own *offered and never used* list — the
card telling you, in the card, that you had not opened the card, which is
anim.js's stay-outside-what-you-watch rule applied to the instrument; and the
two-column grid on a 390px phone wrapped every reading to three lines beside a
one-word label, so under 430px the label sits above its value. A fifth was the
fold itself: de-duplicating on `at|type|encounter` **drops a real play** when two
blocks file in the same millisecond, and the key carries the record's own numbers
now. **And the title screen said `v42` while VERSIONS.md said `v43`** — a release
pin is a number, so it lives in ONE file (slaykallio paid for this twice).
`VERSION` is one constant in `main.js`, written into the title at boot, with a
gate failing when it disagrees with the log's top entry and a second failing if a
literal version reappears in the markup. Nothing caught the drift before, because
nothing was looking. Balance reads bit-identical, which is the only claim worth
making about a change that adds a panel.
**IMPACT — A BLOW SAYS HOW HARD IT WAS** (v42, `MST_PARITY` §2.7 closed). Through v41 a
hit was a white flash and a number; both say a hit HAPPENED and neither says how hard.
`js/impact.js` is the spec, and it is **pure** — no DOM, no clock — so every tier, curve
and sound layer is asserted in bare node; `anim.js` (the only rAF loop) drives it and
`camera.js` applies it. **A TIER IS A SHARE, NOT A NUMBER**: four damage to a four-HP grunt
is a body hitting the ground and four to a sixteen-HP operator is a scratch, so the tier is
`damage / maxHp` — the same number the player reads off the HP bar, so what they see and
what they feel agree. A kill is not a share and outranks everything; a miss is its own row,
lighter than a landed graze. **Shake** is quadratic in accumulated, capped trauma (linear
wobbles the screen on every scratch; the cap is because this roster is weaker-but-numerous
and a swarm must not shake the board apart) and deterministic rather than random, so it can
be tested and reproduced. **The punch returns to EXACTLY 1** — v34 made the zoom the
player's, and a residue would quietly edit their setting. **The hitstop** holds the
animator's clock 45ms on a heavy blow and 110ms on a kill, so clips hold mid-pose while the
GAME keeps running (the phase pacing is on its own timers); frozen time is subtracted, not
skipped, and a second kill extends the stop rather than restarting it. **SFX are layered by
the same tier the shake uses**, with a new `thud` under `hit`/`down`. `prefers-reduced-motion`
takes all three to zero and leaves v41's flash, floater and sound doing the whole job.
**Three bugs, all off MEASURED MOTION rather than a green suite** (Toko Drop's rule applied
to a tactics board): the shake read **0.00px** while the punch worked, because the rAF loop
stops itself when nothing animates and the stale decay clock wiped a fresh shake on its
first frame; a kill then moved the board **1.6px**, because the spec is in BOARD pixels and
was written straight into a CSS transform (camera.js scales by the live CSS scale now, and
a kill reads 4.3px); and **the punch slid the yard out from under the grid**, the one thing
v33 exists to prevent — the board and plate are different elements whose centres sit ~126px
apart, so a common scale about each element's own centre displaces them by `(s-1)` times
that separation, **3.78px** at the kill tier. The plate takes the BOARD's centre as its
transform-origin now. **The ruler was wrong twice on that last one** (Kindling's lesson):
comparing the two ELEMENT centres reports the correct fix as a failure, because they are
supposed to diverge once the origin moves. What must be compared is where each element's
transform puts the same viewport point — 0.000px with the fix, 3.781px without, and
`test/impact.cjs` asserts **both**, because a reading of zero means nothing without a
control that reads non-zero. Balance is untouched and identical, which is the point.
**Rendering is plain canvas 2D isometric**, not Three.js — the GDD says "Three.js or
similar," and a tactics grid with move/attack-range overlays and telegraph markers is far
easier to get right in 2D; drawn low-res and upscaled with `image-rendering: pixelated`,
the same trick `dropcabal/` uses, with the HUD (turn state, HP, the win/lose screen) as a
DOM/CSS overlay rather than canvas-painted text, per the production doc's own §2.4
recommendation. All game logic stays in plain `(x,y)` grid coordinates
(`grid.js`/`combat.js`, zero DOM, tested in bare node — `test/smoke.mjs`, 177
checks including a bot-vs-bot full playthrough that must reach a win or a loss, not a
stalemate, within a round cap); `render.js`'s `toScreen`/`screenToGrid` are a one-way,
invertible projection onto an isometric diamond grid and never feed anything back into
game state. `window.__turf` exposes `{state, layout, boot, select, move, attack, endTurn}`
for console tinkering, the same shape every other game's debug hook takes (`__hd`, `__dc`,
`__sj`). **Three input methods reduce to one decision path**: mouse/touch resolves a
screen point to a unit's actual sprite bounds (`input.js`'s `unitAtPoint` — the tile-only
lookup used to miss a unit's head, drawn `UNIT_H` above its tile) or a grid tile; keyboard
(arrows/WASD move a cursor, Enter/Space confirms, Esc cancels, E ends turn) and a native
gamepad (`hub/pad.js` — the same shared reader `sudsjack`/`hyperdagger`/`dropcabal` read
directly, never Start since that's the shell's hold-for-home) drive the same cursor
instead. Either way it lands in the same `handlePoint(hit, x, y)`, so `combat.js` never
knows which input method drove a given move or attack. The cursor (`render.js`'s
`drawCursor`, a double-ringed reticle) only renders once a key or pad button has actually
been pressed — gameoflife's `:focus-visible`-only-on-keyboard rule, applied to a canvas.
**Hazards are what make knockback a weapon** (v18, GDD §10's "set dressing with mechanical
teeth"). `data/hazards.json`: den fire (2 on entry AND 2 again if you end the round in it),
broken glass (1, no linger), open stairwell (**lethal**, ignores HP). A hazard NEVER blocks
movement — that is cover's job; it makes a tile *cost* something so the board asks a question
instead of drawing a wall, and every one cuts both ways so a player can set one up
deliberately. Every position change routes through one `enterHazard`, because the third copy
is the one that forgets. **A lethal hazard catches what is shoved across it** — found by
test: the pipe's knockback is 2, so a body shoved at a stairwell sailed clean over it, which
also made the heaviest knockback weapons the *worst* at using a pit. The rival brain scores hazard
cost in HP so the telegraph cannot promise a suicide.
**Enemy behaviours** (v19) — before this, eighteen enemies all ran "close on the nearest and
swing", so the roster was one enemy with eighteen portraits. `charger` / `skirmisher` (keeps
its gun's range, pays for melee reach) / `holder` (fights from cover) / `flanker` (refuses to
shoot into cover), plus `nearest`/`weakest` focus. `approachTile` is deliberately NOT used
for this: it answers "the cheapest tile", exactly what a behaviour must disagree with, and
click-to-attack depends on that meaning. Ties break on uid everywhere — a telegraph that
flickers between two equally good tiles is unreadable even though each frame is correct.
**The movement economy** (v24) — before this there was no reason to move once a unit was
in range, so standing still and shooting dominated and every board knotted into a scrum by
round one. `js/momentum.js`: a unit banks one point per tile it moves **under its own
power** (a knockback is not momentum); unspent, each point is -6% to be *shot* (never
stabbed, and capped below partial cover's -30% so cover stays a decision); spent on a
swing, a full move is +1 damage. **The swing spends the pool**, so the same points are
damage *or* evasion, never both — and that rule is not a flourish: with momentum permanent,
evasion favoured whoever was chasing, which is the AI every single turn, and the measured
skill gap against a positional bot *narrowed* (+46 points to +19). It is **visible**,
because this game promises full information: pips over every unit's HP bar, a HUD line
spelling out both halves, a damage floater reading `5 (+1)`, and the rival brain folding a target's
evasion into its focus scoring so the telegraph never promises a shot it cannot land.
**A third rule — SYNC, straight out of MST — was built, measured three ways and CUT**, and
the finding is kept in `momentum.js`'s header because it is the obvious next idea: free, it
took `the-yard` from 68% winnable to **0% on its own** (anything multiplied by "allies in
range" pays the side with more bodies, and this roster is weaker-but-numerous by design, so
never the player); capped at one partner, the same collapse; gated on the partner still
carrying momentum, symmetric and safe and **inert** — a bot built to set syncs up scored 72%
against 92% for the same bot ignoring them. Everything above was decided by **four bots over
five encounters at 120 seeds with a v23 checkout as the control column**, and the control
reproducing v23's rates exactly (37/39/64/24/68) is what makes the other columns mean
anything. Honest limits, both recorded in VERSIONS.md: `EVADE_PER` barely moves bot play
(+/-1 point across a 2.25x range) because bots always attack and so always spend it, and
`DAMAGE_PER` is `Math.floor`-quantised over a range of four, so it is a cliff (0.25 and 0.34
are 23 points apart), not a dial.
**Backgrounds must be rendered in the BOARD'S CAMERA** (v32, owner: *"that background
doesn't fit the grid directions"*). A 2:1 iso grid (TILE_W 32 / TILE_H 16) puts a tile edge
at `atan(0.5)` = **26.57°**, which is an orthographic camera at **45° yaw / 30° elevation** —
the same one `tools/render-frames.mjs` cuts sprite frames from. `courtyard.jpg` and
`schoolyard.jpg` are true iso renders and fit; **`dockyard.jpg` is a one-point perspective
plate and does not**, so the three encounters it carried moved off it (it stays as a title
card, where nothing must line up). The ten-second test: lay the grid over the plate, and a
ground line either runs parallel to a tile edge or it does not. A gate refuses any encounter
on a known-perspective or unknown plate. **`ART_REQUEST.md` §10** is the spec plus a list of
six more subjects in the right camera.
**The plate is SEATED ON THE BOARD, not centred in the stage** (v33, owner, with two blue
lines drawn on a screenshot: *"blue lines show where the grid should start"*). The photo was
`background: cover center` on `#stage` and the canvas was flex-centred in the same box — both
centred, **neither placed against the other**, and a courtyard's paving is nowhere near the
middle of its own picture. `js/plates.js` gives each plate a **floor quad** (the flat ground,
in image fractions, measured off the picture) and `fitPlate()` scales it so the floor's
half-height equals the board diamond's half-height with the two centres together, which puts
the grid's near vertex on the paving's near vertex. A `#plate` element carries it — a scrim on
`#stage` paints *behind* a child, not over it — and it and the canvas share one `--cam`
custom property so a pan moves the yard and the grid as one object. It closes into the stage
colour with a vignette, since a seated plate no longer covers the viewport and a photograph
that simply stops draws a hard seam. **More columns cannot make the grid fill the yard**: a
board's bounding diamond is ALWAYS 2:1 (a tile is 32×16, so the box is `(cols+rows-2)*16` by
`*8`), while the courtyard's paving is 2.78:1. Measured anyway — +2 columns with the layout
left alone moves **nothing** (all seven rates identical; the new columns are empty asphalt
nobody enters), and +2 with every x stretched across the wider board **destroys the set**
(three encounters to 0%, three to 98-100%). Lateral distance is as load-bearing as approach.
**The zoom is the PLAYER'S, and zooming in owes them what it hides** (v34, owner: *"should
be zoomed in more. readability and comprehension in general is hard"*). v25's `MIN_TILE_W`
made the fit a floor rather than a ceiling; v34 puts a persisted multiplier on top of it
(default **1.35**, 0.7–2.6, via pinch / wheel / `+`-`-`-`0` / a control on the board's corner),
because how big a tile must be depends on the screen, the arm holding it and the eyes reading
it — none of which the code can measure. The counterweight is **FIT** (one tap, whole board)
plus **edge pips** for every living unit outside the viewport, faction-coloured, counting what
is stacked behind them and ringed when one is telegraphing. The pips are **DOM on the stage,
never paint on the canvas**: a pan translates the canvas through the compositor without
repainting, so a marker drawn into the board slides away with the thing it points at.
**`incomingThreats` (combat.js) is what is about to happen, as a number** — every telegraphed
attack run through `forecastAttack` (the one place odds live) **from the tile the rival will
actually shoot from**, totalled per target and drawn over that operator's head as `-4` or
**LETHAL**. Lethal is measured on the TOTAL, not the worst single hit: two rivals each taking
half your health is the case that kills you and the one a per-attack marker hides; the gate
asserts the badge quotes exactly what `resolveAttack` will roll. Selecting an operator
**focuses** the telegraph — threats aimed at them at full weight, the rest at a quarter —
which changes weight only and so cannot cost information. And move range is **outlined, not
washed**: a 0.48-alpha fill per tile was the loudest thing on screen and was covering the very
cover a player moves toward, so it is now a faint interior plus a hard edge where the region
stops. Two HUD lines say the rest in words — `can hit:` (ranked off `state.forecasts`, the
same map the board badges read, so they cannot disagree) and `incoming:` (who it is from).
**Everything on the board is sized against the TILE, not against its plate** (v33). `SPRITE_H`
46 → 32 → **29** across two owner looks ("way too big", then "10% too big"): a body is one
tile wide, and layout headroom and the tap hit-box both follow that one constant. Props were
worse — every prop plate is padded to the same 240px by the cutter, so one target height per
cover KIND made a rubbish bin as tall as the bear statue; `PROP_H` gives each its own height
against a standing person. And **"use them sparingly" is rarity, not spacing**: the greedy
spread keeps repeats apart, and `backlot` still drew the bear twice, so `RARE_PROPS` caps the
statue and the tram-stop panel at one each per board. **`art-src/props/props.json` is the one
source for how big a prop is**: each declares `heightM`, its real height in metres, and
render.js derives `PROP_H` as `SPRITE_H x heightM / 1.8` — mirrored rather than fetched
(render() is synchronous), with a gate asserting mirror and manifest agree and a second
asserting each pool matches the prop's declared cover class. The street set of sixteen
(dumpster, skip, carwreck, pipes, tank, hydrant, tyres…) landed from another lane in 2026-09
and took the pools from 4/4 to **11/12**; it shipped that manifest with nothing reading it.
**A prop's height comes from its INK, never its file** — the cells are padded differently
(carwreck's ink is 44% of its frame, hydrant's 96%) and several objects are drawn off-centre,
so scaling or centring on the frame drew the car half-size and stood others beside their own
tile. `ART_REQUEST.md` §11 carries the sizing rule and the six subjects still wanted. **Bigger boards, and COLUMNS are the safe axis** (owner: *"I didn't mean bigger characters,
I meant more squares"*). Every board is 2 columns wider now (13×9, 11×10 — ~20% more tiles).
Growing ROWS lengthens the crew's approach, the most load-bearing number on these maps: +2
rows reads **0% on all three deadline missions**. +2 columns leaves approach distance alone
and **six of seven encounters do not move at all** (`loading-dock` 67→82%, being the
narrowest). +4 breaks the depot, +6 breaks warehouse. **Growing a board means moving what is
anchored to its edges** — the crew keeps its back to the bottom (that edge is cover), rivals
and arrivals enter from the top, extraction pads stay on the far edge, props drift to the
middle.
**A REAL BUG the suite could not see**: `the-depot` had spawned its shotgun grunt and its
cache on the SAME TILE (5,2) since v26, live through v31, so every depot number was tuned on
a board with two stacked units. A throwaway grow-script's sanity assertion caught it;
unstacking took the map 13%→0%, re-tuned to 12% (cache 4 HP, grunt screening from (5,4)).
`smoke.mjs` now asserts no two things spawn on one tile, nothing spawns in full cover, and no
spawn/arrival/pad sits off the board.
**Reinforcements** (v31**Reinforcements** (v31 — `MST_PARITY.md` §2.4). Rivals arrive on a schedule, **announced a
round early** (`ARRIVAL_NOTICE`, the tile marked and the rival named on it) and landing at
the **top of the player's turn** — mid-phase would let one act on the turn it appeared. An
arrival never lands on an occupied tile (nearest free, ties on tile key), and **clearing the
board is no longer automatically a win** while more are due: an empty board with arrivals
pending is a lull, and handing the win out there skips the half of the encounter the
schedule exists to provide. **The finding is that the mechanic is for STAGING pressure, not
adding it**: bolting two extra rivals onto `underpass`'s five took the hardest map from 27%
to **0%**, while splitting the SAME five into three-plus-two-arriving reads **32%** —
slightly fairer without being emptier. Arrival timing is a cliff (both arrivals one round
later reads 87%), so the schedule is measured, never nudged by eye.
**The level-up pick** (v30) — where the Mewgenics loop lands. `awardXp` grants a **slot**
per level and `learnSkill` spends it, in two places on purpose: the pick is the player's, on
the result screen, and an engine that picked for them would be the class box back through
the side door. An offer is **three from the whole pool minus what is held**, drawn from the
encounter's own rng (same seed, same three — a reroll-by-reload is a player the design has
already lost), and it deliberately includes skills the current weapon cannot use, dashed
and labelled *inert with this weapon*, because §5.1's payoff is a build that goes live when
a gun drops. **Continue is disabled while a slot is unspent** — the pick is made before the
next block, never during one; under AUTO the first card is taken so an unattended run never
stalls. Kit capped at four (the phone's action row wraps past that; a level past the cap
still pays HP). `crewProgress` carries the kit and unspent slots per run, and the saved kit
REPLACES the def's starting loadout on restore rather than adding to it. One bug the
browser check caught and no gate could: an enabled Continue still reading "Pick 1 skill
first" — the label was overwritten and never restored.
**Skills are CATEGORIES, not classes** (v29, owner: *"I never said that only one type of
skills class is available to 1 unit. treat them like categories"* — and `GDD.md` §5.1
already said so). v25-v28 keyed the kit on `role`, which is the fixed archetype §5.1
rejects: every melee operator had the identical pair. Now six **lines** (Slasher / Shiv /
Marksman / Enforcer / Bruiser / Anchor), twelve skills, and **every one of the fourteen
operators has a loadout crossing two lines** — the gate asserts the crossing, because a
roster of pure lines is the class box wearing new names. **Backstab is the flanking skill
and this engine has no facing**, so "flanked" means *the rival is adjacent to one of your
OTHER operators* — the tactics-genre reading, and the better one on a three-operator crew
since it rewards the pair rather than one unit's footwork; `abilityTargets` offers only
flanked rivals so the board never invites a swing it would refuse. The flank bonus resolves
**per target** (one options object would have paid Cleave's bonus on every body in the
swing). **A skill the weapon cannot use stays on screen and says why** — §5.1's payoff is a
build going live when a gun drops, and a hidden skill is a payoff nobody notices arriving.
`Cripple` takes tiles off the budget inside `moveRange` alone, so every reader sees it,
floored at 1. `Planted` is read off the BOARD rather than stored per ally, so it stops the
moment the anchor moves. One regression caught by measurement: AUTO on `the-crossing` fell
27%→8% because v28's smarter approach walked the free swing off the extraction route — on
an objective run the swing may not move you.
**Choosing where you fire from** (v28, owner: *"do they still automatically bump into
others?"* — yes, and in the worst way). A tap on a rival ran the operator to the CHEAPEST
tile that could reach, which was fine when cost was all a tile had; by v27 tiles also had
cover (v6), hazards (v18) and DISTANCE-as-momentum (v24). Measured over 400 one-tap attacks
with a real choice of tile, the old default **banked less momentum than an available
alternative 80% of the time** and **stopped in the open when cover was on offer 20% of the
time** — the commonest input in the game fighting every system built around it, while v26's
forecast badge dutifully quoted odds from a tile nobody chose. `firingTileScore` in
`grid.js` replaces cheapest with best (cover, exposure, hazards priced in HP, distance as a
small positive); the same 400 cases go to 0% and 30%, and that residual is correct — those
are boards where the longest run costs cover. **And the player picks**: a tap that can
already fire from where you stand still fires immediately, and so does one with only one
firing tile, but a tap that WOULD MOVE YOU offers the positions, each labelled with its own
odds and damage, best marked — tap a tile to take it or the rival again for the default.
Aiming REPLACES the ordinary overlays (move range + attack targets + firing positions is
three meanings in one colour field), and the labels paint over the bodies while the tile
markings stay under them, because a screenshot caught an option's label hidden behind the
very operator being asked to move. `balance.mjs` cannot see any of this — its bot calls
`attack` directly and never takes the one-tap path — so the 400-case measurement is the
evidence, not the gate.
**Ammo and reload** (v27 — `MST_PARITY.md` §2.3, taken before the boss on the owner's
direction that *bosses come after mechanics*). `js/ammo.js`: ranged weapons hold a
magazine, firing spends a round, and **reloading costs your action and never your move** —
so an empty turn is a turn to reposition, which hands the movement economy and the ability
kit the empty turns they were competing with a free attack for. Melee has no magazine (a
knife does not run out, and that reliability is what melee trades its range for). The round
is spent inside `resolveAttack` alone, so every firing path pays. Enemies reload on the same
rule and **telegraph it**, backing off while they do. `ammo.js` is a leaf module because
until v39 the brain lived in `ai.js`, which `combat.js` imported (circular), and an **absent** round count means FULL, not
empty — any path that assigns a weapon without seeding the count would otherwise hand back a
silently empty gun. **The balance consequence is the headline and is not a bug**: the rule's
effect scales with each side's RANGED SHARE, and the encounters were tuned when ammo was
infinite — `warehouse` (crew 0/3 ranged) went 65%→98%, `underpass` (crew 2/3) went 17%→0%,
and `the-yard` (0 vs 0) did not move at all, which is what confirms the mechanism. Magazine
size was swept: at 5+ the bots never run dry and the rule is inert, at 3 it distorts every
rate by 20-30 points, **4/4/3 is the only setting that holds**. Any future roster change now
carries a balance consequence it did not have before. `the-depot` needed re-tuning and is
**bimodal on enemy count** (3 foes 100%, 4 foes 0% at every layout tried) because it is a
race; cache HP is the only fine-grained lever there, and cache POSITION is non-monotonic
(y=1 100%, y=2 0%, y=3 98% — y=2 is a chokepoint) so it must not be nudged. Reload sits with
the abilities, not the utility row: it is the same currency, and putting it elsewhere pushed
the phone panel to five rows.
**The forecast, and two more mission types** (v26 — `MST_PARITY.md` §2.1 and §2.2).
**`forecastAttack` is the ONE place the odds are worked out** and `resolveAttack` calls it,
so the number quoted and the number rolled against are the same code rather than two copies
that drift — v24 had added a rule that silently modified a hit chance the board never
showed, which in a full-information game is the unforgivable kind of change. It draws as a
badge over every reachable target (`70% · 4`, or `70% KILL`) rather than a hover tooltip,
because touch has no hover; the cursor also gets the REASON in the HUD. **A forecast is
taken from the tile you would SHOOT FROM**, since `orderAttack` steps you into range first
and cover is a property of where you end up.
**`extract` and `destroy`**, both with a `deadline` — which gives the game its second and
third loss conditions (it had exactly one, a crew wipe). A cache is a **third faction**, not
a new entity type: `attackableTargets` filters on `faction !== mine` while `livingEnemies`
and the rival brain filter on the names, so an objective is attackable by both sides and invisible
to the win check and the enemy brain without either learning anything. **`need` is
absolute** — clamping it to the living made losing an operator make an extraction EASIER.
**Both new encounters are cliffs, not dials, and were tuned by measurement**: an open-pad
extraction is 0% at four rounds and 100% at five (an uncontested extraction is arithmetic,
so guards stand ON the approach), and `the-depot` read 0% at every setting until the gate's
bot was taught to attack a cache at all — "nearest target that is not mine" always answers
"an enemy", which is the point of the mission and made the mission invisible. **A mode the
bots cannot pursue is a mode nobody can balance.** Two readability faults came off
screenshots, not gates: the cache drew as a humanoid, and the extraction pads opened off
screen on the frame that tells you to stand on them.
**Actions, and a camera** (v25, straight off an owner playtest of v24: *"zoom in a bit on
mobile... there are no actions at all, fighters just bump into each other and I can't see
who is going where"*). **`js/abilities.js` + `data/abilities.json`** close the momentum
loop — **you move to afford the thing you then do**, six abilities by role (Cleave,
Takedown, Snap Shot, **Overwatch** — the only reaction in the game — Shove, Barricade), an
ability IS your action and charges its own cost. `resolveAttack` grew an options argument
so an ability *bends one attack* rather than this codebase growing a second damage
pipeline. **Enemies deliberately have no kit**: their variety is `behaviour`, which the
telegraph can draw, and "and then it will Cleave" six times over is a wall of text, not
full information — the same reasoning as the sync cut. Two bugs the gate caught that a
playtest would not have: enemies inherited the whole player kit (`role` is shared, so
`abilitiesFor` must gate on faction first), and Snap Shot's `-0.15` was read as an
ABSOLUTE hit chance rather than a modifier — `accuracy` **replaces**, `accuracyMod`
**shifts**, and they are separate fields because conflating them turned a 70% ability into
a 5% one.
**`js/camera.js`**: fitting the whole board and making it legible are different requests,
and on a phone they disagree, so the fit is a **floor** (`MIN_TILE_W` 46) and the board is
allowed to overflow — drag to pan, CSS-transition follow (**no second rAF**; anim.js owns
the only loop), and a drag is never also an order. Filling the leftover *height* was tried
and **rejected on the screenshot**: an iso 11×9 board is wide and short while a phone is
tall and narrow, so filling the height crops half the width, and this game cannot show you
half the enemies. The vertical letterbox is geometry; the wasted three tiles of bottom
margin in `computeLayout` were the actual waste. A `ResizeObserver` on `#stage` is
load-bearing — the bottom bar grows a row when a selected operator carries momentum, which
shrinks the stage with no window resize event (measured: 644px of board in a 620px stage).
The enemy phase now runs **two beats per enemy** — LOOK (name, spotlight, camera, hold)
then ACT — because resolving both in one frame is exactly why it read as bumping; plus
`drawIntentPath`, since a diamond on a destination says WHERE but with four enemies
telegraphing at once it does not say WHO.
**`js/autoplay.js` is the AUTO switch**, and it is not a new bot: it is the tactical bot
from v24's experiment (92% against the naive bot's 57%), driven through the same command
functions a tap calls. 300 runs: 91% wins, 1344 abilities used. It never uses Barricade —
a gap in the bot, not evidence about the ability, recorded in `MST_PARITY.md` §3.
**`turf/MST_PARITY.md`** is the ordered distance to Metal Slug Tactics, and it names two
pillars deliberately OUT of scope (hidden intent, sync) plus the sequencing trap: a
branching run map before more objective types is a menu in front of the same fight.
**The feel layer** (v17) — `anim.js` reads `state.log` rather than being called by
`combat.js` (which stays pure and bare-node tested) and owns the only rAF loop, stopping
itself when nothing is mid-clip. Movement tweens in fractional TILES, not pixels: `toScreen`
is linear in (gx,gy) so it is identical and keeps the file free of layout. `audio.js` is the
first sound this game had — synthesised, every voice through one master gain so mute really
mutes. The hit flash REDRAWS the sprite in `lighter` composite rather than painting a white
rect, which clips it to the silhouette instead of a glowing box.
**Art is real casting-sheet sprites now, not placeholders** — `art-src/sprites/` is the
RUNTIME path (`units.json` points `sprite`/`portrait` there), which is why a deploy must
carry it; CLAUDE.md's "a deploy omits `art-src/`" rule is written for eeri, where art-src is
source. `art-src/reference/` (20MB) is source material and stays behind.
**The owner's OWN 26 are cut** (v37, `tools/sheet-cut.mjs` →
`art-src/sprites/cast/roster/`). The thirty `*-plate.png` files are new
characters generated in the sheets' TECHNIQUE — `turfGrim` says in as many words
to copy the technique and never the reference's specific character — so "we have
32 characters" was true and "we have the owner's roster" was not: his own 26 (20
on `casting-sheet-full.png`, 6 on `casting-sheet-3.png`; `-detail-1` is a
byte-identical duplicate of the latter and `-detail-2` a zoom crop of the former)
lived here as two magenta PNGs. Nothing is generated — Idle is the one pose that
never needs a model. Cells are found by **projection**, not a nominal grid (the
sheets bleed past their nominal boundaries, which is how a sliver of a neighbour
got into `gunner-idle` twice), each figure's top is tightened out of its row band,
and an over-wide run is **split** because a prop can bridge two cells — the
sledgehammer reaches into its own back view and merged two figures, shifting every
name after it. **The key is two-stage**: the sheets are antialiased AGAINST
magenta, so the edge ring is the figure's colour BLENDED with the key — nowhere
near it, kept by any distance threshold, and the result is a magenta rim on
everyone. Stage two recognises contamination rather than proximity (magenta has no
green, so it reads as R and B both well above G) on **edge pixels only**, or a
purple pair of trousers gets eaten from the inside. A pose set for any of the 26
is now 12 generations against a local crop rather than a re-derivation of the
recipe.
**`turf/tools/spritecheck.py` is the mechanical source of truth for sprite QA** (PR #419's
Sprite Factory owns the state/UI). Thresholds are calibrated against the real 28-frame cast
set, not guessed: anything legitimately different tops out at 0.841 IoU, so `DUP_IOU` is
0.86. Commands: `frames` / `pairs` / `cycle` / `move` / `zoom` / `silhouette` / `facing` /
`vocab`. **The lesson worth carrying: no similarity metric separates a pose change from a
camera change.** A regenerated attack pair passed every IoU check and was still wrong — both
frames had rotated to the near-profile Bible §5 forbids, and the rotation *improved* the
score. Any auto-approve keyed on IoU will pass profile art; direction stays a human gate.
`render-frames.mjs` renders frames from a rigged GLB at the board's own projection (45° yaw,
30° elevation, derived from TILE_W 32 × TILE_H 16) — the Meshy path, and structurally immune
to the duplicate-half-cycle failure since you cannot get a duplicate from sampling one curve.
No `GEMINI_API_KEY`/`MESHY_API_KEY` in the environment (`node scripts/assets.mjs doctor`
confirms), so nothing can be generated here — validator and recipe work only.
Hub entry: `hub/games.js` id `turf`, marquee `backlot` in `hub/art.js` (a cropped
foreground operator rim-lit in the cabinet's own cold accent against a sodium-lit
Nordic block, per the marquee-as-cover rule the rest of the arcade follows) — accent
`#6fa8c9`, deliberately desaturated next to the arcade's neon brights, matching the
GDD's grim tone rather than the house's usual arcade brightness.
Build tooling: none — same no-build rule as every other demo here.

### Flowsnow (`flowsnow/`) — the snowboarding game, ACTIVE
**Owner's brief, 2026-09-09: "a simplistic snowboarding game where Journey gliding
or Sword of the Sea art style, mix with the realistic snowboarding of Shredders and
snow particle physics simulations."** Taken as three separate instructions, because
they pull in different directions and each one owns a different file: the ART is
Journey, the HANDS are Shredders, and the SNOW is a simulation rather than a texture.
One run, 2,400 m down a meandering gully, dawn-gold at the top and dusk at the bottom.
**Three modules are PURE** — no DOM, no three.js, no clock — which is what lets
`test/core.mjs` assert real numbers in bare node the way slaykallio's engine and
turf's grid do. `main.js` is the only file that touches the page or the wall clock.
**The board model is the game** (`js/physics.js`). The board has a HEADING and the
rider has a VELOCITY, and **the two are allowed to disagree**; the edge is what pulls
one after the other. Lean sets the edge, the edge turns the board along its sidecut,
grip drags the velocity round after it as far as it can hold — ask for more and the
velocity lags, and that lag (the slip angle) is the single quantity that scrubs speed,
throws spray and drains flow. Nothing else models "sliding". **Air is not a button**:
the ground falling away faster than gravity can follow IS the take-off, so a kicker
throws you without asking, and Space only adds a pop on top. Landing across the line
at speed is a fall; landing backwards is not — that is a board pointing the other way,
and it rides **switch**.
**Flow is the score.** A clean carve at speed earns it, air holds it, a landing pays
out on it, a scrub or a fall spends it. Best under `flowsnow.best`; nothing leaves the
browser, which is why the cabinet has a `score` entry and no leaderboard.
**The snow is a simulation** (`js/particles.js`) — a 5,000-flake pool in typed arrays
with gravity, drag, wind and a collision **against the terrain function**, so a flake
that reaches the snow fades on its surface and never under it (a gate asserts exactly
that). Spray comes off the working edge in proportion to speed, edge and skid; a
landing throws a cloud sized by its impact.
**The mountain is a function** (`js/terrain.js`) — every height and normal from
`height(x, z)`, so the renderer, the rider, the snow and the collision cannot disagree
about where the ground is. A ring of tiles follows the rider and rebuilds only the new
ones, nearest first, because the ground under you must never be the last to arrive.
**There are TWO surfaces** (v2, owner: *more powder and sinking-into-snow type
gameplay*): `base(x, z)` is the firm floor, `depth(x, z)` is the loose snow lying over
it, and `height()` is the sum — what you see, what the flakes settle on, and what the
rider sinks INTO. Wind loads the gully, scours the walls back to bare and leaves a
beaten line down the middle; a kicker is stamped firm, because you cannot build a
take-off out of powder.
**`sink` is the powder model, and everything follows from that one number.** At rest
the board settles to the floor of the pack; speed PLANES it back out; trim says where
the nose points while it does. Plowing costs sink × speed, so the resistance falls away
as you slow — **a bog is somewhere you crawl out of, never a trap**. Deep snow runs at
about 13 m/s against 20 on the packed line and scores several times more, so leaving
the fast line is the decision the run is made of. **One key means two things and the
medium decides**: a tail pushed into deep snow cannot bite, so the brake's pivot, scrub
and grip cost all fade with the depth of the pack and what is left is pure trim — `↓`
scrubs on hardpack and floats the nose in powder, `↑` tuck is faster on hardpack and
buries you in powder. Buried, nose-heavy and quick goes **over the front**.
**The snow is lit by hand, not by a light** (`js/snowmat.js`). A Lambert surface cannot
do what a snowfield does, so the shader wraps the terminator (the shadow side stays
luminous), adds a broad sheen toward the sun and a scatter of glints that wink as the
camera passes them. **Fog resolves to the SKY IN THAT DIRECTION, not to one colour** —
fogging to a single tone left a visible band where the far snow met the sky, so
`skyAt()` is shared by the dome and the fog and the horizon simply dissolves.
**Traps, and they are the part worth reading:**
- **The velocity was pulled toward the board's NOSE**, which meant riding switch tried
  to drag the whole board round and the rider stalled to walking pace on open snow.
  The edge resists *lateral* motion only, so the pull target is **whichever end of the
  board is nearer** — that one line is what makes switch a stance rather than a bug.
- **A hard `Math.min` cap on the gully wall** gave it a flat top with a crisp edge, and
  a crisp edge against the sky draws every mesh triangle as a sawtooth on the horizon.
  It saturates through `tanh` now. The same pass halved the wind-ripple amplitude,
  because fine noise on a launch lip is the difference between a kicker and a rattle.
- **A kicker event keyed on vertical speed never fired.** A terrain launch is not a
  jump: the test is the speed you were carrying (`> 8`), not the `vy` it produced.
- **The browser gate read state in a different `page.evaluate` from the step that
  produced it**, and the live rAF loop kept running in between — so a check saw a
  rider several seconds past the moment under test. Step and read in ONE call.
- **A LINEAR lift curve leaves a hump the rider cannot climb.** Plowing costs
  sink × speed and sink falls roughly linearly with speed, so the product peaks in
  the middle of the range: the rider stalled at walking pace and could never reach
  a plane, which made powder a wall rather than a medium. The lift is a SQUARE
  ROOT, which flattens the plow and lets a drop-in accelerate all the way through.
- **Keying the brake fade to the current SINK made the float fight itself.** Planing
  lifts you out, which handed the tail its edge back, which scrubbed, which slowed
  you, which sank you again; weight-back bogged to walking pace. Whether an edge can
  bite is a property of the snow you are in, so it is keyed to `depth`, not to sink.
- **Scoring keyed to sink paid you for sinking**, which is the opposite of the skill.
  It is keyed to depth × speed × planing: deep snow *ridden well*.
- **Taking off from a sunk position landed on the same frame.** The jump began below
  the surface, the landing test fired immediately, and a pop in powder was a stutter
  — 250 take-offs in one run and no air. Leaving the ground means the board comes OUT
  of its trench: zero the sink and start from the surface.
- **Every particle emitter fired from inside the mountain.** The board rides below the
  surface, so a plume spawned at the rider started underground, and the sim only lifts
  a flake out once it is already falling. One `surfaceY()` helper, used by all of them.
- **Two tests were measuring the terrain rather than the model.** An unsteered board
  traverses and climbs the gully wall, so "a bog is not a trap" was really measuring a
  side-hill; and a held lean carves across a depth field that varies in space, so two
  step sizes end in different snow and the medium, not the integrator, explains the
  gap. Both had to be re-posed — steered, and down the packed line.
- **An exponential ramp to zero is a RangeError, not a silence.** `impact` is
  `max(0, -vn)`, so a grazing re-contact — most landings on rolling ground —
  lands with an impact of exactly 0; `audio.land` scaled its thud by that and
  `_tone` ramps *exponentially* to the gain it is handed. It threw out of
  `physicsStep` and cost that frame its render. A tone nobody can hear is not
  played at all.
- **Every module was imported BARE, so a fix would not have shipped.**
  `index.html` busts `main.js`, and `main.js` asked for `./audio.js` with no
  token — a returning browser keeps every module except the entry. All eleven
  carry one from v3, and `core.mjs` asserts both halves: every local import is
  tokened, and ONE module is never asked for under two tokens (`palette.js` has
  three importers, `snowmat.js` two).
- **And the gate could not see that the plume filled the frame.** `deep snow throws a
  wall of it` passed green while the rooster tail hid the rider, the trench and the
  mountain: the camera sits behind you, so a tail thrown astern is a tail thrown at
  the lens. Thrown up rather than back, and a third of the count. This is the house
  rule earned again — **a gate that certifies *works* cannot see *looks***, so an art
  change ends in a screenshot.
**What a LOOK at the whole run found, and it is the owner's call** (2026-09-10).
Nobody had seen the middle or the bottom; a capture every 300 m says the snow
reads as a **flat gradient** for most of the descent, and the reason is not the
ground. Measured: relief is even along the whole run (5.51 mean over the first
700 m against 5.86 over the last), and the surface has proper fractal grain —
0.21 m over a board length, doubling per scale step to 5.8 m over a swell. The
hour is not it either: the same ground at p 0.06, 0.40 and 0.80 renders almost
identically. It is the **shading**. `wrap = ndl * 0.55 + 0.45` compresses the
Lambert range so a board-length undulation (a 6° facet, with the sun at 20-31°)
moves the pixel by about **2% luminance** — invisible after tone mapping. The
wrapped terminator is canon and it is what makes snow read as snow; it is also
what spends the grain. Journey's dunes read because they have a hard lit/shadow
face. Reconciling those two is a look decision, not a bug, so it is recorded
rather than changed: the options are a firmer wrap, or a second unwrapped
detail term that shades slope independently of the sun. The one frame where the
game already looks right is ~1900 m, where a low sun rakes a ridge with an arch
on it — worth looking at before deciding.
**And the answer taken (v4) was BOTH, as two terms rather than one dial.** The sun
gets a real terminator — a lit face and a shadow face, softened only by the sun's
own width — and the sky term stays WRAPPED, because snow really is lit from every
direction by every other bit of snow; `uForm` mixes them, at 0.72. On top of that,
`terrain.occlusion` marches the horizon along the sun's azimuth over `height()` and
`Field` **bakes it per vertex** when a tile is built, re-baking one tile a frame once
the sun has drifted 0.05 down the run — so the far field carries the shadow of every
swell and gully wall with no shadow map. Three things it cost, all of them the same
mistake in different clothes — **a number that is right in the abstract and wrong
against the range the game actually occupies**:
- **A terminator has to SPAN the range the ground occupies.** Ramping
  `smoothstep(-0.05, 0.32, ndl)` put every pixel past it with the sun at 20-31° over
  a field tilted ~17° — fully lit, and FLATTER than the wrap it replaced. `-0.10 ..
  0.92` is where a real slope lives.
- **Amplitude is a SLOPE.** Sastrugi at 0.028 m over a 0.47 m period is a **21°
  facet**, and a field of those is corrugated iron: the frame read as corduroy to the
  horizon. 0.005 m is a skin, and the raking light is what makes it read, not its size.
- **Fade detail on the FOOTPRINT, not on distance.** A 1-2.4 m grain seen at 200 m
  down a grazing surface covers a fraction of a pixel and beats against the grid.
  A pixel's footprint is distance over `dot(n, V)`; on that, the skin simply runs out.
The sky gained two ranges of **ridgeline** read off the azimuth, and because `skyAt()`
is shared by the dome and the fog, a far slope now fogs into the range that is actually
behind it. **And a gate caught what four screenshots could not**: `SKY` grew a
dependency on `hash21` and on `uShade`, `skyMaterial` declared neither, so the DOME
failed to compile while the ground compiled fine and every picture still looked right.
The house rule has a mirror — **a screenshot cannot see *works* any more than a gate
can see *looks***.
**THE RUN HAS FIVE CHAPTERS** (v5, and it is the content leap the look work kept
pointing at): one run used to be ONE FORMULA from top to bottom, with nothing
changing in 2,400 m but the light. `chapter(z)` is that same formula with its own
numbers blended along z, and because it lives inside `base()` and `depth()` the
renderer, the rider, the snow, the collision and the sun occlusion all read one
surface and none of them knows a chapter exists — **bowl → gully → couloir →
glacier → run-out**, each changing the SHAPE and the SNOW rather than the colour.
**Crevasses need no new physics and that is the point**: the rider already flies
when the ground drops faster than gravity and already tumbles on a hard landing,
so SPEED is the answer to a crevasse, which inverts the powder chapters where
speed is what you give up. Four things it cost, and every one is a **constant that
was right for one formula and wrong the moment the formula varied**:
- **A slot deeper than `GRADE × its ramp` is a PIT by arithmetic** — its far lip
  stands above its own floor. The first cut left the rider sitting at the bottom
  at 1,380 m with the clock still running, which is worse than dying.
  `CREV_MAX_DROP` is derived from the grade so no one can choose a bigger number.
- **A kicker's spread was a flat 50 m**, which put take-offs 25 m up the couloir's
  17 m-wide wall: three measured NEGATIVE prominence — not bumps, just less wall.
- **The run-out is as deep as the float model can lift a board out of.** Swept:
  1.40 settles at 7.8 m/s and plane 0.63, **1.15 at 11.0 and 0.82**. Past ~1.2 the
  payoff chapter stops planing and becomes a slog.
- **Six powder checks silently became tests of the wrong place**, all starting at
  `z = 0`, which is now the deliberately shallow bowl. WHERE a test rides is part
  of what it measures — and the sample point is itself a measurement, since a 10 s
  hold from `-2300` crosses the 2,400 m FINISH and every later step is inert.
**THE LIP WAS BUILT, MEASURED THREE WAYS AND CUT**, which is the transferable
finding. A 4.6 m slot 26 m ahead of a chase camera on a 17° slope is **invisible**
— you find it by falling in. Real crevasses carry a windward ridge, so one was
built: at a height that reads (2.57 m proud) the run sticks behind it, and at a
height that does not read it STILL traps, because **a ridge across the fall line
has a crest and a crest is a line of zero gradient you can balance on** — the
pilot stopped dead on one with every metre ahead of it lower. Crevasse visibility
is recorded as OPEN rather than papered over. **And the browser pilot rides in
bare node now**: it takes a different line from every other check, two changes
passed all of them and stuck it anyway, and that cost a browser and three minutes
to find where it now costs two seconds — verified falsifiable by putting the lip
back, which turns it red and names the chapter. One more round of *the page was
right and the ruler was wrong*, three times in a sitting: a boundary check that
divided by a field starting at zero read a 100% step on a change of a millionth;
a prominence check measured the couloir's WALLS and called a take-off a hole; and
a "never stops climbing" check counted frame-to-frame jitter at equilibrium.
`window.__fs` is the seam the browser gate drives (`debug.step(seconds, input)` advances
the game off the wall clock, since a sandbox with no GPU renders this at a handful of
frames a second — the same discipline `sudsjack/` and `slaykallio/` use).
Gates: `node flowsnow/test/core.mjs` (144 checks),
`NODE_PATH=$(npm root -g) node flowsnow/test/smoke.cjs` (46) and
`NODE_PATH=$(npm root -g) node flowsnow/test/playthrough.cjs` (9), plus the
cabinet in `node test/hub-smoke.cjs`. **`smoke.cjs` proves the INTERFACE and
`playthrough.cjs` proves the MOUNTAIN** — the same split eeri has, and for the
same reason. smoke.cjs tested the ending by putting the rider at `z = -2395`
and stepping three seconds, so nothing ever rode the 2,400 m in between; the
playthrough rides all of it and found a crash at 163 m on its first run. Its
pilot is **P plus D**, and the D is not a refinement: undamped it overshoots,
pins the edge, and the edge scrubs nearly everything, so the run reads 0.06 m/s
mid-descent and the terrain looks like a bog it is not. **A tireless bot that
rides badly measures its own riding.**
**THE SPRAY IS INSTANCED QUADS, NOT POINTS** (v6). A `THREE.Points` sprite can only
be a round disc, and a round disc at the old 90 px cap is a bokeh ball — the rooster
tail was a string of beads with a rider somewhere inside it. One draw call either
way, so the quad costs nothing and can be any shape. Three things make it snow and
none is more particles: a crystal in flight is **STRETCHED**, in **screen** space
(a flake thrown at the lens is a dot, the same flake thrown across the frame is a
streak, and that difference IS the motion — stretched along its world velocity the
one particle that should stay a point smears); snow **scatters forward** hard, so
the plume between you and the sun lights up rather than going grey, and the old
material had no view-to-sun term at all; and each kind gets its own edge. Three of
the numbers were then wrong in the same way — **right about a particle, wrong about
a mass**: the stretch at 0.085 bought a 44% elongation on a 5 m/s crystal, which is
invisible; a crystal at alpha 0.85 is an object you can point at, so the plume is a
string of them; and a cloud at 0.38 is the same fault one scale up. **Density has to
come from OVERLAP** — twice as many at two thirds the size and half the alpha, and
the same snow becomes a texture. Two traps worth the space. **A world-space quad has
no `gl_PointSize` clamp**, and that clamp was doing real work: a cloud born a metre
from the lens is a six-metre disc, the first cut painted **20% of the frame** and put
the rider inside his own tail (v3's lesson in new clothes), and every emit count in
the game had been tuned against the 90 px cap. It clamps in **NDC** now —
`r * P[1][1] / depth` is the half-size as a fraction of half the frame height, the
same clamp in units that need no viewport — with the caps converted from the old
pixel ones, so the amount of snow is unchanged and everything else is what is new.
And **a mirror is not a rotation**: the quad is laid on the basis `(perp, dir)`, and
`perp = (-dir.y, dir.x)` has determinant **−1**, so every quad's winding reversed,
back-face culling ate all of it, and the frame had 680 live flakes and **zero** pixels
of snow — no error, no warning, all 41 gates green. `vec2(dir.y, -dir.x)` is the
proper rotation, and the material is `DoubleSide` besides, because a particle quad has
no meaningful facing and trusting the winding of a procedurally built basis is the
fragility that cost the two passes. Both halves are now gated, because neither is a
taste question: **the mesh is toggled and the frame diffed** (it must paint, and it
must paint under 12% of the picture). A gate still cannot see whether the plume LOOKS
like snow — that ended in five screenshots across four chapters, as it always does.
Named rather than implied: the streak is the particle's own velocity, **not its
velocity relative to the camera**, so a chase camera at 20 m/s does not smear the air
it flies through; that is a real speed cue this does not have, and it wants its own
pass because it would streak the ambient snowfall into rain.
**THE SNOW REMEMBERS YOU** (v7, `js/snowpack.js` — pure, so bare node asserts all
of it). The displacement is a term in **`depth`, not in `height`**, and that is the
whole design: `depth` was already what the board sinks into, what decides whether an
edge can bite, what cushions a landing and what the score is keyed to, so putting the
board's displacement there means your own groove is shallower snow — faster, grippier
— and your berm is deeper, with nothing told and cutting into the firm floor
impossible by construction. **What you take, you put somewhere**: `cut` totals the
volume removed and distributes exactly that over the berm ring, gated at 1e-9 m³,
because a pack that quietly loses mass flattens the mountain over 2,400 m and nothing
else would report it. **THE TRENCH IS BEHIND THE BOARD**, and that is the
load-bearing rule: a lane reaching even half a metre ahead means the board always
arrives on ground it has already stripped, `sink` goes to zero, and the float, the
spray, the cushion and the whole surfing score go with it — the powder model and the
displacement model eating the same snow. Cut behind the contact patch and *nothing in
physics.js changes at all*. Four shapes of one mistake were paid for on the way, each
hiding the next: **a progressive cut is a ramp** (the ground behind deepens faster
than the ground ahead, so the rider climbs the leading face of its own trench — not a
rate to tune, the ramp IS the rate; `depth` is a target and converges in one pass);
**a disc-shaped cut is also a ramp** (a bowl centred on the board follows it downhill,
putting the ground 0.35 m ahead — where `normal` samples — about 7° above the ground
0.35 m behind, a forty per cent tax on a 17° grade, reading as glue at 0.6-3.5 m/s;
a trench is a cross-section swept along a path); **a berm laid in a ring is a bow
wave**; and **a board that is not sweeping displaces nothing** (a standing start
otherwise excavates a pit and walls itself in before it reaches walking pace).
**The landing crater was a FEEDBACK LOOP and only the count showed it** — a crater
centred on the rider lowers the ground the rider is standing on, the rider drops in,
that registers as another landing: **2,320 landings against 32 real ones**, 168 s →
270 s, every other number it produced plausible. **And the bare-node pilot fires the
game's events now**: it passed none, so it never dug a crater, and the loop was
invisible to 111 green checks — *a gate that passes events the game does not pass is
measuring a different game*. **The ribbon is the trench because the terrain mesh
cannot be**: a tile is 48 m over SEG 20, so its vertices are **2.4 m** apart against a
0.30 m board and there is nowhere to put a groove at any refresh rate, so the trail
strip (which already follows the exact path) went from two vertices to five — crest,
wall, floor, wall, crest — with every height from `terrain.height` and its width from
the numbers physics cuts with, replacing a second `drop` model that was free to drift.
**Open and the owner's call**: the groove reads as a groove and little more, for a
reason about the CAMERA rather than the geometry — the chase seat looks forward, so
your own trench is mostly out of frame and the plume is usually on top of what is
left. That is the v5 crevasse finding again, a thing correct and hard to see, and it
wants a person's eyes before more is spent on it.
**THE CAMERA IS THE THING UNDER TEST** (v8, `js/camera.js` — pure, so bare node
asks it where the seat WOULD be, which is the only way to test a camera that is
not a screenshot). Two leaps in a row were built, gated green and turned out to
be invisible for a reason that was the seat rather than the thing: v5's
crevasses and v7's trench. v7's numbers are kept exactly and every new term is
zero at rest, gated — a camera pass that quietly re-frames the ordinary case is
one nobody can review. **THE GLANCE OVER THE SHOULDER** (`C`/`Q`, pad LB, HELD)
is the answer to v7: the snowpack records where you have BEEN and the seat looks
where you are GOING, so the glance crosses to the downhill side and aims back up
the hill, costing you the view ahead for as long as you want your own line —
the honest price, and the reason it is a verb. **The height is the whole thing
and 3.4 m was nowhere near**: looking back is looking at ground UPHILL of you,
which on a 17° slope climbs away as fast as you back off, so the first cut sat a
metre over the snow and framed a wall of it; a groove 15 m behind at a 20°
depression wants ~12 m over the rider. **A glance on a slope is a drone shot and
there is no version of it that is not.**
**THE CREVASSE IS ANSWERED AND THE ANSWER IS A CUT.** v5 tried geometry and cut
a ridge; v8 tried the camera. Detecting is solved — **sag below a chord** from
6 m to 42 m separates (ordinary ground never exceeds **1.73 m** anywhere, the
slot reads **3.21 m at 24 m**), where the obvious metric does not (extrapolating
the grade off a 6 m baseline to 34 m amplifies curvature: ordinary couloir reads
7.19 m "below grade" against a crevasse's 8-10). *A hole has a far side and a
roll-over does not, and only the chord asks that.* But showing one is impossible
from here: **occluded** by 3.3 m of hill beyond 20 m; **out of frame** inside
16 m (at 16 m back and 5 m up, 38 of 78 interior points are geometrically clear
and none is in the picture — aiming AT the sag recovered 2 of 78); and a seat
**8-12 m up** is what it takes to see a third of it, which is not a chase
camera. So the remaining options are a genuinely different camera (a drone seat
while a hole is near — the sag measure is exactly its trigger) or a non-visual
tell, both the owner's call, so neither is built and the detector went with the
response: a detector with no user is dead code. **The seat backs off in deep
snow**, swept rather than chosen — plume share of the frame at sink 0.58 reads
2.58 / 1.84 / **1.41** / 1.00% across 0, 1.1, 2.2 and 3.5 of pull-back, monotone
with the knee at 2.2/0.9. Honest reading: the plume is pulled back, not removed,
and whether the run is more READABLE is not something a pixel count can say. One
thing it bought that was not asked for — from the higher seat the v7 trench
reads **while riding forward**, not only on the glance. Touch is deliberately
unbound: both halves already carry a verb, and overloading one is how you get a
glance every time somebody means to turn.
Hub entry: `hub/games.js` id `flowsnow`, marquee `flowsnow`
in `hub/art.js` (Atari sky bars, dune faces in hard lit/shadow, an arch **lighter than
the sky** per the marquee-as-cover rule, the traveller cropped by the bottom edge
mid-carve), accent `#f4a27a`, `pad: 'native'`, and its own lead kinds in `hub/topics.js`.
fi / en / ja, signed, `../hub/shell.js` for the way home.
**Deployed to `gh-pages` 2026-09-09 (v1, commit `820be2eb`), by hand — `deploy-hub.mjs`
is not the tool for a game folder.** The catalogue files are the trap, exactly as
slaykallio's section says: `games.js`, `art.js` and `topics.js` are **THEIRS**, the live
copies carry cabinets this branch has never had, so the entry, the marquee and the lead
kinds are **spliced into** the site's copies rather than overwriting them, and
`versions.json` gets ONE row by hand. Those three modules' bytes moved, so **a bump has
to climb**: every importer was renumbered (`games.js` 70→71, `art.js` 21→22,
`topics.js` 5→6 in `hub/hub.js`, `hub/shell.js`, `hub/toko-cabinet.js` and `sw.js`) and
the worker rolled v59→v60, or a returning browser holds the old `hub.js` and asks for
the old catalogue by name. The deployed copy also takes the SITE's shell token (`v35`),
not this branch's.
**v2 deployed 2026-09-10 (commit `597a822a`)**, the same shape one rung narrower: only
`games.js` moved this time (`art.js` and `topics.js` did not change, so their tokens
stayed put), its token climbed 73→74 across the same four importers and the worker rolled
v62→v63. Two things that deploy taught. **Splice in BINARY**: the site's `games.js` ends
`\r\n`, and a python text-mode read-and-write silently normalised it, putting a byte
outside the entry into the diff — a deploy that is supposed to be one cabinet has to be
one cabinet all the way down. And **run the gate against the SITE tree and baseline it**:
`test/hub-smoke.cjs` on the spliced site read six failures, and the identical six come off
an untouched `gh-pages` checkout, because the gate is written for a tree that holds every
project's source and the site is a curated tree that does not. Six against six is the
finding; six on its own would have looked like a broken deploy. `gh-pages` also moved
twice while that deploy was being built, so **re-fetch immediately before the push** and
replay the one commit onto the new head — the other lane touched only `concrete/`.
**v3 deployed 2026-09-11 (commit `e233a67d`)**, and it added one step worth keeping:
**walk the arcade route on the spliced tree before pushing**, not just the game. The
gates boot `flowsnow/` directly; a player comes off the floor, so a throwaway probe took
the cabinet's own Play link, checked the title printed the shipped number, tapped into
gameplay and measured the way home — which is the release contract's step 5 and the one
thing a green game gate cannot stand in for. It also caught that `__fs` exposes the
version as `version`, not `VERSION`. Same shape as v2 otherwise: `games.js` 75→76 across
the same four importers — `hub/toko-cabinet.js` was **stranded at 74**, which is the
split-state bug the rule exists to prevent, so the climb brought it level — and the
worker rolled v68→v69. The baseline discipline paid again: nine hub-gate failures on the
spliced site, and the run against an untouched `gh-pages` checkout is **byte-identical
apart from the worktree path**, so the delta is zero. (Nine now rather than v2's six —
the site has taken ten other lanes' deploys since, and the gate's own abort at
`holding Start starts filling the home button` is one of them. The number is not the
finding; the delta is.)
**v4 deployed 2026-09-18 (commit `beec2390`)**, and it found a split that was not
Flowsnow's: `hub/games.js` was imported under `?v=103` by `hub/hub.js` and `?v=96`
by `hub/shell.js`, `hub/playlog-auto.js` and `toko/js/project-knowledge.js`, with
`sw.js` precaching BOTH rather than reconciling them — so bumping one half would
have left most of the site serving a catalogue a version behind. All four are one
token now. Also learned: `gh-pages` ships its own `test/`, so copying the repo's
in nests it and BOTH gate runs die at module load with zero checks — two runs
agreeing because neither ran is not a baseline, and the count of checks that
actually executed is part of the comparison now.
**v5 deployed 2026-09-18 (commit `753b3d4c`)**, carrying the five chapters. One thing that release taught about the
paperwork rather than the game — **a game version lives in two files**, its own
`VERSIONS.md` and the `hub/versions.json` row, and CI's `versions.json agrees with
every log` is what catches a release that moved only one. It caught this one. The
local run could not: `test/hub-smoke.cjs` had been run during the merge verification,
BEFORE the version bump, and a cabinet gate run ahead of the bump is a gate run
against the previous release. **It goes after.**
**THE HANDS, AND THE RATES WERE CALIBRATED AGAINST A NUMBER NOBODY HAD MEASURED**
(v9). An air was a TIMER — seconds aloft, yaw rounded to the nearest 180, and a
`grab` flag that set a boolean, went into the landing toast as the word *grab*
and touched no number anywhere. `js/tricks.js` is the vocabulary, **pure** like
the board and the snowpack, so bare node asserts every trick in the game. A grab
has an IDENTITY off controls the board already had — the edge from `lean`, the
reach along the board from the trim keys — and it is chosen **once**, at the
instant the hand goes down, because a grab you can change with the stick is a
menu. The trim keys also PITCH the board, and the board levels toward the
**nearest whole rotation** rather than toward zero, so going all the way round is
a way of getting back and stopping in the middle is what hurts: on an ordinary
0.75 s pop, **hold the pitch up to 0.35 s and you bail and land, 0.40–0.55 s is a
fall every time, 0.60 s and up the levelling carries you round and it is a
Flip.** Half a second is the decision. **The rates are divisions into the air the
mountain actually gives, logged for the first time: 312 airs a descent, median
0.72 s, p90 0.82, best 1.37** — the first cut had guessed them and put a 360 at
1.21 s and a flip at 1.43, both past the longest air on the hill, so every spin
anybody tried failed the landing test and the pitch key was a crash button with
nothing on the far side. **Raising the spin rate then broke the STEERING**, one
control meaning two things for the third time in that file (`tuck` picks a grab
*and* pitches the board, which is why a Nose grab used to flip you): lean steers
on the ground and spins in the air, at 5.2 a corrective lean was a few invisible
degrees and at 7.6 the same held stick is a quarter turn — the bare-node pilot,
which steers with a ±0.45 lean and does not know it is airborne, started landing
sideways off the crevasses and that chapter read **1.8 m/s**. A spin is a
committed stick now (`SPIN_DEAD`, rescaled above it). Pay ORDER is the claim and
is read off the same distribution: 180 (202) < Flip (343) < 360 (372), where
`PAY.flip` 220 had the hardest thing in the game costing a fraction over the
easiest. Two smaller ones worth the line: **a neutral stick was a Melon**, since
`lean > 0` makes a resting stick a heel lean by arithmetic, and **the figure's
arm could never have reached the board** — a 0.62 m stick on a chest-height pivot
stops a third of a metre above the deck, so the reaching arm extends to 0.98 m,
to the edge and not through it. And the honest half: **at play distance you read
the grab off the toast, not off the rider.** The figure is ~90 px tall with a
scarf across half of it; four angles at 3.4 m tell the grabs apart cleanly and a
chase camera is not one of them — v5's crevasse and v7's trench for the third
time, so it is recorded rather than tuned.
**THERE WERE THREE FLOWSNOWS AND v10 IS THE ONE** (2026-12-28). Another session
built v6-v8 straight on `gh-pages` (paper lanterns, pines and cabins, a drop in, a
close seat, Toko at the table) while this branch wrote its own v6-v9, and `main`
still carried September's game: Eeri's and Slay Kallio's disease in a third
project, with 6, 7 and 8 each meaning two different games. Merged by kind against
the content ancestor (live v5, `753b3d4c3`) with `git merge-file`, live first.
**v8 is the base wherever the two disagreed on what a player sees**: its two
playtesters said "lovely, and slow, and empty, and where did my rider go", and
nobody has ever played the branch's v9. `VERSIONS.md` keeps both histories.
- **The seat is v8's and CARRIED WITH the rider**: an exp-lerp chasing a thing
  that does 25 m/s settles four metres further back, which is where the rider
  went. Only the turn may lag. It lives in the pure `Rig`, so bare node holds it.
- **Nobody gets parked.** A bot stopped dead at 1,494 m on live v8 and stayed for
  an hour: 1.8 degrees of slope against 1.6 of friction. Under 4 m/s the rider
  skates AND points the board downhill; pushing alone left 589 of 707 standing
  starts creeping along the hill, because a board across the slope only creeps.
- **The snow shader writes straight to the screen**, so no tone mapping reaches it
  and anything over 1 clips: the couloir at noon was a white sheet. `shoulder()`.
- **A flake asks for the ground only when it could have reached it** (`clear` in
  `particles.js`): `height()` is 3 us and there are two thousand of them.
**v10 is authored and NOT deployed.** `flowsnow/TWO.md` is the 2.0 design and
`flowsnow/two/` its slice (1,170 m), unlinked, for the owner to play and judge.
**The slice, `two/`** (2026-12-28) borrows `../js` for the board model, the sky
and the spray, so a deploy of it needs those files at v10 beside it, not v8's.
- **One height grid, two readers.** The mountain is baked to a 1 m grid and
  sampled by the same cubic B-spline in JS and in the vertex shader, so the board
  and the drawn snow cannot disagree. `deform.js` is a wrapping 512² field at
  0.1 m, and only its dirty rectangles are uploaded.
- **The pump is work, not a bonus**: legs extending against curvature. `core.mjs`
  asserts good hands beat none, holding is worth nothing, and the window is wide
  enough for a thumb. If a change breaks that, the change is wrong.
- **The bank is laid along the length of a cut, never round its ends**, or every
  step leaves a crescent. It is dug from the nose, or the board is under the snow
  it has yet to move.
- **`test/pilot.mjs` is the one rider** the gates and the capture scripts share. A
  pilot that looks too near ahead weaves, misses lanterns and reads as a
  level-design fault.
- **The slide and the dark** (built 2026-12-28, owner's go). `run.js` is one whole
  run, pure, and the game and its tests step the same one.
  - **The slide stumbles over every lantern it takes** (`STUMBLE`). Without that its
    front sticks to a slow rider and every slow ride loses the same number. What it
    costs has to follow how you rode, or the dark has nothing to say.
  - **The wall is cut out, not blended** (`wall.js`): placed in the vertex shader,
    never sorted, with a faint blended powder round it. Its arms reach ahead of you
    down the valley sides, because nothing directly behind a chase camera exists;
    on an upright phone they have to reach further.
  - **In the dark the string goes ahead of you**, two by two, so how far you see IS
    how many you have. The camera rises, or the light falls over the next crest.
  - A bot that never lets go of the stick weaves on a straight and loses 4 m/s. The
    first tuning was against that, and was wrong.
  - `?from=440&carry=24` starts part way down with lanterns in hand.
- Never measured: a real phone's frame rate, a real thumb, and the sound.
**The deploy is a button** (see the arcade section: `scripts/deploy-game.mjs`,
`flowsnow-deploy.yml`), which GitHub only shows once the workflow is on `main`.
It has not been rehearsed against v8's site.
**Never verified live from a session.** The agent proxy refuses `github.io`, so the
Pages run concluding `success` is the only evidence the deploy has — the cabinet and a
run from the title into gameplay still want a human's eyes on the real URL.
Build tooling: none — same no-build rule as every other demo here.

### Paper Route — Dawn Run (`paperboy/`)
A **Paperboy clone** built on Three.js r167 with an **isometric, flat-shaded homage to
the original Paperboy art** — orthographic 3/4 camera, bright sunny-day palette (sky-blue
backdrop, grey road, green lawns, cube houses with pitched roofs, a little BMX kid in a
yellow helmet). It renders **flat and unlit** — `MeshBasicMaterial` solid colours, **no
lights, shadows, fog, bloom, chromatic-aberration or gel transmission** (those belong to
toko-drop) — for a deliberately 2D poster read. The whole colour scheme lives in
`paperboy/js/palette.js` so it re-tints in one edit. Endless auto-scrolling route;
deliver to the teal subscriber houses, dodge road hazards, refill from blue bundles,
survive 3 crashes. No build step — open `paperboy/index.html` (three.js loads from the
jsDelivr CDN via an importmap, same as toko-drop).

> Note on deploys: the published site is served from the **`gh-pages` branch** (a
> separate curated site root that already holds `toko-drop/`), **not** `main`. Demo
> updates must be copied onto `gh-pages` to go live at `/Suds-Jack/paperboy/`.

### Hyper Dagger (`hyperdagger/`)
A first-person **Devil Daggers × HYPERDEMON homage** on Three.js r167 — survive a swarm
of **voxel** skulls on a neon disc in a synthwave void; survival time is the only score.
Enemies are string-art voxel models (one `InstancedMesh` per enemy, per-voxel colors) and
deaths explode them into **physical voxel debris** (gravity, floor bounce, tumble) from a
shared pool. Combat: **hold to stream daggers**, gems drop from heavy kills and level
the daggers up (LV 3 = **homing**); enemy roster is skulls, crowned skulls, splitter
skulls (burst into minis), brutes, drifting totem spawners (which also pulse **jumpable
orb rings**), **watcher** drones firing aimed orb volleys, thorn spikes erupting under
the player, **blinkers** that teleport toward you, a **segmented serpent** whose rings
gib individually (its pale **ghost** variant is armored from the front — shoot the rings
from behind), spider gem-thieves that also lay **egg sacs** (hatch 2 skulls unless shot,
harmless to touch), and the Leviathan boss. Returnal-inspired bullet-hell: enemy orbs are slow, readable,
and the **dash phases through projectiles** (never bodies). Movement: **jump + double
jump**, dash with FOV kick (requests buffered 0.25 s across the cooldown). Art is **black & white with dark red as the only contrast color** — the neon grid
just stops at the arena edge (no barrier visual). Desktop: pointer-lock mouse look,
**fire is automatic while moving** (hold LMB when still), Space jump ×2, Shift dash,
Esc = pause/options. Touch: dual on-screen sticks — left moves, right looks; **firing is
automatic while moving** (or while the look stick is held); **tap either stick = jump ×2,
flick either stick = dash**; ⏸ button top-right. The pause menu carries persisted
options (`hyperDaggerOpts`): game speed ×1/1.25/1.5, FOV 70/80/90, look sensitivity, and smear/
shake/chroma toggles. Touch play requests fullscreen + landscape lock on start. Onboarding
is paced across the first ~150s (one new enemy roughly every 15-20s) and recurring spawns
tighten over time; the death screen recaps what killed you, a kill breakdown, and your
last 10 run times. No build step — open `hyperdagger/index.html` (three.js via jsDelivr
importmap, same as toko-drop). Same `gh-pages` deploy caveat as paperboy.

### Drop Cabal (`dropcabal/`)
A **Cabal (1988 arcade) homage** on Three.js r167 with the **blob and cube enemies from
Toko Drop** — a gallery shooter with layered depth shooting. Pixel look: renders at a
**220 px internal height** upscaled with `image-rendering: pixelated` + a CSS scanline
overlay; everything is unlit `MeshBasicMaterial` with `NoToneMapping` (flat 2D read,
same rule as paperboy). The little teal gel commando runs along a foreground strip
behind a sandbag row; the mouse/touch crosshair raycasts into a perspective field
(ground plane, falling back to an invisible far wall at z −32) and tracers fly INTO the
depth rows — near enemies and destructible suds towers intercept shots aimed at far
ones. Enemy orbs fly OUT toward the player plane and are dodged by running or the
i-frame roll. Grenades lob to the crosshair point (start 3, +1 per stage / bonus tower,
cap 9). Stage quota gauge Cabal-style; clearing pops all stragglers. No build step —
open `dropcabal/index.html` (three.js via jsDelivr importmap). Same `gh-pages` deploy
caveat as paperboy.

### Powder (`powder/`)
**Rebuilt from scratch on the owner's direction, 2026-07 — "simulator like details,
surreal 3d graphics, a bit more of flatlands with canyons".** The previous build (a
PS1-styled arcade descent down a snow/sand ribbon) is gone. What survived it: the
reference-plate craft design in `powder/ref/`, the dust plume, the multiply-blended
ground scars, and the camera rig. Read this section before retuning anything — most of
the numbers in it were reached by measurement and the reasons are recorded here.

A hover racer on an open flatland cut by a canyon. Three.js r167, no build step.

**The simulation** (`js/vehicle.js`). There is no lerp toward a target pose anywhere. The
craft is a rigid body on **four sprung hover pads**, integrated at a fixed **120 Hz** on
an accumulator, because a spring this stiff is not stable on a variable frame time. Each
pad springs against the ground height under it and damps its own vertical velocity, and
the moments those four forces make about the centre of mass ARE the pitch and roll — so
cresting a dune pitches the nose and a hard turn rolls onto the outside pads. **Weight
transfer is not modelled separately; it is just where the load went.** The turbine has
**spool lag** (throttle commands N1, N1 chases it over about a second, thrust goes as N1
squared), so you cannot stab the throttle out of a mistake. Lateral force is linear in
slip speed up to a friction limit set by the surface mu and the load *currently* on the
pads, so the breakaway is real and comes sooner when the craft is light over a crest.
**Walls are not special-cased**: any ground steeper than ~34 degrees that you are closing
on returns an impulse along its normal, so canyon walls, mesa sides and boulder flanks
all behave without knowing about each other.
**Front drive (v4).** The sleds are rocket-propelled at the FRONT and handle like a
front-wheel-drive hot rod, and none of it is scripted: thrust acts along the *steered*
nose (so under power the nose is pulled through the corner — the yaw moment is
`+hl * thrust * sin(delta)` in this right-positive yaw convention), grip is per axle from
the loads the pads are already carrying, the driven front's traction circle loses what
the thrust is using (`circle`), and lifting off transfers load forward, unloads the rear,
and the tail comes round. **`circle` was measured, not guessed**: at 0.55 the front had
*no* lateral force under full power — thrust is ~1.2 g here against a ~6 kN axle — and
the sled could only push; 0.18 takes ~15% off the front at full throttle, which is a hot
rod's push rather than a lost nose. The sand **sinks**: each runner settles toward the
surface's `sink` under load (time constants 0.30 s in, 0.55 s out) and the lateral bite
is filtered by the surface's `shear` — 0.22 s on deep sand — which is the ground shifting
under you mid-carve. The pads push along the surface **normal**, not straight up; on the
flat that changes nothing, on the mountain it is what pulls you down the grade.

**Four sign errors were paid for here and not one of them looked like a sign error.**
Getting the pad pitch moment backwards does not read as a wrong sign, it reads as the
craft being fired 150 m into the air, because it is a positive feedback loop that
saturates the attitude in half a second (more load at the back pitches the nose DOWN:
`tau_x = -z*F`). The pad-height roll term had the same fault. The self-aligning moment
was signed so the nose was pushed AWAY from the direction of travel, and the craft
crabbed sideways down the flats at 60 km/h with the driver doing nothing — `yaw`
increases to the right while a rotation about +y turns the nose left, so the torque picks
up a minus on the way into this convention. And `yaw = Math.PI` faces +z, not -z, so the
whole field spawned backwards. All four are commented at the site.
**And two more that survived to v11, found by LOOKING at a carve shot**, not by any
number: the mesh took `+yaw` (so it turned opposite to the physics and the camera — at a
heading of 20 degrees the car sat 40 off its own path, nose swinging OUT of every
corner), and the pads' feet were placed `pos + forward*z` while the kit and every moment
put the nose at -z (front pads reading the ground behind the car; self-consistent, so
nothing diverged, but every crest unloaded the wrong end first and the car rode nose-up
down the grade). `pose()` takes `-yaw` and the pads `- forward*z` now. A third: the pad
damper used ABSOLUTE vertical velocity, so on the 4.5% grade — where the ground falls
away at ~2 m/s — it pulled every pad off the sand and the v10 car was airborne half the
time on the dune flats. It damps `vel.y - gRate` (the ground's own rate under that pad).

**The carve (v11, owner: "the feel is comparable to carving in powder").** The sled
BANKS into a turn — each pad's rest height offset by the bank (`bank`/`bankSteer`,
lagged `bankLag`) — and bank INTO the steer is the EDGE: up to
`edge` 38% more grip, with the lowered pads digging in (`edgeDig`). The runners PLANE
(`plane`: sink falls as the square root of speed from `planeMin` to `planeFull`), each
pad PLOUGHS by its own sink x speed (`plow`) plus a load-scaled `wallow`, and the lateral
forces roll the body out about `rollArm`. `rest` is 0.75 m (2.6 floated the old kit two
metres up). The synchronous ladder (3 s of sim a phase, NOSE on dune): quarter lock
0.37 g at 0.7 m/s slip, half 0.71 g at 1.4, full 1.07 g sliding at 10.6. The camera is a
formula chase seat (`SEATS[0]`: 8.6 m back, 2.35 up, FOV 60 opening with speed, rolled
into the bank); `SEATS[1]` is the old high seat, swapped by C / RB / the CAM chip and
remembered (`powderCam`). The CAM chip answers `touchend`/`pointerup`, since `input.js`
cancels every touchstart for the sticks.
**v12, the owner's correction: "more like the reference concept art than actual formula
cars ... the formula reference was only to high octane racing with miniscule movements
at high speed and more snowboarding like at lower speeds. It's a rocket sled."** So the
kit (`craft.js`) is the `ref/` plates' ROCKET SLED: a lofted cream fuselage from a chrome
nose cone, a bubble canopy, the hull pinched open behind the cockpit on a machinery bay
(the livery paints that stretch dark, so the pinch reads as a hole), the accent on the
lower half with a flaked edge, rust, flank roundels, and chrome cans the size of the
cockpit — NOSE: two either side of the nose with open fans plus two burning-only
sustainers at the tail; AFT: two off the rear hub, bores to the camera. No pods: the
cushion is invisible as on every plate, and `posePods` only lays its glow on the sand.
The livery canvas is painted nose-at-top with `flipY = false` — flipped, the bay's dark
band landed a metre forward. Under the 9,000-triangle ship budget (8.9k / 7.8k). **The
feel** is measured by `test/ladder.mjs` (speed x lock in SIM time, rocks cleared, on
the flats — on the rift floor half the mid-speed runs hit the wall and read as a
washout): the lock shrinks as **1/v** past 20 m/s (`lockRef`/`lockMin`, because the
yaw rate a given g needs is 1/v), the **bank depends on speed** (`bankMaxSlow` 27 deg
to 12 m/s, blending to `bankMax` 11 by 40, the lean reading the STICK), and
`rearCircle` 0.14 — at 0.28 the AFT sled slid 8-10 m/s at a QUARTER lock from 30 m/s
up. A quarter lock at 180 km/h is now 5 degrees in 2 s on either chassis; full lock
at 36 km/h is a 12 m carve at 26 degrees of lean.
**A NaN is the whole frame, not a pixel** (v12, the owner's phone showed the race
running under a blank WHITE view): the world renders into a half-float target that
holds NaN, and bloom blurs every pixel into every other, so one NaN — here `pow()` of
a hair-negative base in the planet's limb, which only a phone GPU produced — becomes
the picture (white on mobile, black on desktop). A SANITISE pass after the scene
render replaces NaN/Infinity before bloom, written as comparisons rather than
`isnan()` (fast-math drivers fold it away); `test/nan.mjs` plants a NaN and fails
without it. Any new shader: clamp a `pow()` base, and never trust a dot of unit
vectors to stay inside [-1, 1].

**The world** (`js/terrain.js`). Open, not a ribbon: `height(x, z)` is a pure function,
and the tile meshes, the hover pads, the props and the dust all read it, so they cannot
disagree. Streamed as an 11x11 grid of 100 m tiles around the craft. The whole field is a
**mellow mountain** (`GRADE` 4.5% down the route) of white sand with mesas standing on it;
the rift is a meandering 70-130 m canyon with a salt floor — the fastest surface in the
game. **Roads cross it** every 940 m (`ROAD_CYCLE`, phase −150), each carried over the
rift on a **bridge deck** you can ride or run under. A heightfield cannot hold a bridge,
so the deck is NOT in `height()`: `groundUnder(x, z, y)` is the two-layer query the
runners use — the deck when you are at or above it, the floor otherwise — and the piers
are registered as boulders so they collide.
**The breaches are the load-bearing idea.** The walls are ~60 degrees and unclimbable, so
without shallow sections the canyon is a trap you enter and never leave; the breaches are
the on-ramps and they set the rhythm of a run. Their width was **measured, not guessed**:
with the first window only ~90 m either side of centre, every approach met deep wall and
stopped dead, because every real approach is a diagonal. About 40% of each cycle is
drivable now, and that is what turns the canyon from scenery into a route.
`js/route.js` lays gates alternately on the deepest rift floor and beside a breach out on
the flats, at **half the terrain's breach cycle** — decoupling those two numbers puts a
gate on a canyon floor with no reachable entrance for 400 m. The HUD points at the
**breach** rather than the gate whenever you and the gate are on opposite sides of the rim
— *either* way — because without that the display is telling you to drive at something
you cannot reach. The first version only covered the way in, and the autopilot wedged
itself against the far wall trying to climb out to a flats gate.

**The look** (`js/sky.js`, `js/props.js`, and the grade pass in `main.js`). Violet zenith
through purple into a lilac horizon over white-grey sand (v4: "more whites and greys in
the sand, more purples in the sky"); a low raking key so everything standing up throws its length
across the flats; a cold fill from behind that nothing in a desert would have; rock that
hangs in the air and turns; arches with nothing holding them up; slabs too regular to be
geology. Post is bloom (strong, threshold 0.72, and the sun disc is drawn **over-white** —
`MeshBasic` does not clamp — so it is the one thing in the sky that blooms), vignette,
mild chromatic aberration, a heat shimmer that only bites near the bottom of the frame,
and (v4, "more PS2-like") a **posterise to 36 levels with a 4x4 Bayer dither**. The PS2 is
in the renderer too: the framebuffer is **0.62x the window, upscaled soft** by the browser
(no `image-rendering: pixelated` — that is the other console), materials are Lambert, the
shadow map is 1024 and hard (`PCFShadowMap`). **The ringed body must sit AHEAD (-z)** — parked
behind the player it is the best thing in the sky and nobody ever sees it.
Four rules that keep being relearned, now written into the files: **`horizon` and `fog`
must be the same value** or the ground stops at a hard seam; **anything large and dark
near the horizon reads as a wall across the frame**, so the distant range sits within a
hair of the haze; the hemisphere fill must be **generous** because the key is low, or
every face turned from the sun crushes to black and the monoliths become holes; and
particle size needs a **clamp**, because a puff that has grown for two seconds twenty
metres out resolves to a 900 px sprite and fills the frame with white.

**Quality** is a real persisted setting (`powderQuality`, `?q=low|high`), not a test hook:
shadows, bloom and antialiasing are exactly what a weak machine cannot afford and exactly
what this look is made of.

**The keyboard (v9).** A key is a switch, and full lock the instant it closes is a slide at
any real speed — the sticks and the pad are analog, the keyboard was not, and it was the
keyboard the "nightmare" report came from. `input.js` **ramps the digital steer** (0.22 s
to full lock, 0.09 s back) so a tap is a quarter turn and a hold a committed one; the
vehicle **shrinks the lock with speed** (since v12 as 1/v: all of it below 20 m/s, 40%
at 50) because the sustainable yaw rate falls as 1/v; the spool is 0.75 s (idle to half thrust
0.8 s, not 1.4); the camera in a slide looks **half way to the travel heading** so the
sled slides across the frame instead of the world swinging round it; `brakeDrag` 7.
`powder/test/keys.mjs` drives real key events: one second of A at 140 km/h is 17° of
heading with 7.8 m/s of slide, where it was a spin. Under SwiftShader the sim runs ~75%
real time at `q=low`, so its spool number reads 1.25 s for a 0.8 s constant — read deltas.
**The harnesses live in `powder/test/`** and share `_browser.mjs`, which serves the repo
on a free port, launches Chromium on SwiftShader, and routes the importmap's jsDelivr
URLs to a local three only when one resolves (so a sandbox with no network runs them
exactly as CI does): `NODE_PATH=$(npm root -g) node powder/test/keys.mjs`. `drive2` and
`corner` are the lock ladders, `pad` and `touch` the two other input paths (stubbed pad,
real CDP touch), `hazecheck` the with/without pixel diff, `perf2` the per-pass counts,
`refexport` regenerates `models/reference/`, `roundtrip` loads it back. None is a gate
yet: they print numbers for a person to read. v11 added `look` (the race through the
game's own camera: menu, start, cruise, carve, rift, boost) and `car` (the kit on a
turntable), both built on `__pw.debug.advance(n)`, which runs the whole race step n times
at the sim's rate — under SwiftShader the loop gets a fraction of real time, so without it
a shot is of a car still landing after its teleport. The wall-clock harnesses (`keys`,
`thumbs`, `drive2`) read SLOWER in v11 because a SwiftShader frame costs ~1.8x v10's at
low: compare their deltas within one version, never across.

**The Blender pipeline (v9).** `powder/pipeline/README.md` is the contract and
`js/models.js` **enforces** it at load: envelope (which way the ship faces is read off
the bounding box — long axis X means built sideways, long axis Y means exported
standing up), triangle budgets, material names (`HULL ACCENT CHROME GUNMETAL GLASS
INTAKE DECAL FAN`, `LAND` for landmarks), the `nozzle_L/R` empties, optional `fan_L/R`.
A file that fails is reported and **not registered**, so that chassis stays on the kit —
exports can be early and often. `craft.js` swaps materials **by name** and supplies
chrome/accent/numeral/flames, keeping only the HULL's own textures and the FAN's; the
result has the same `userData` contract as the kit so `vehicle.pose()` cannot tell them
apart. Landmarks merge to one vertex-coloured geometry and go through `bakeProps`
unchanged (the bake now keeps an authored `color` attribute; a kit prop still gets its
material colour painted on) and are placed by `populate` at 6% of tiles — the random
draw happens only when landmarks exist, so a world without them lays out exactly as
before. `models/manifest.json` (ids `nose`/`aft`) is empty in production; **`?models=
reference`** loads `models/reference/`, which is the kit exported by `refexport.mjs`
through three's GLTFExporter with the 0.74 scale and the fans' radii baked into the
geometry (the contract wants object scale 1) — the round trip in `roundtrip.mjs` is the
test of the door with no Blender in the loop. `pipeline/powder_blender.py` builds the
template scene (metres, nose along Blender +Y, pad markers, envelope box, empties, fan
discs, stub materials), validates against the same numbers, and exports with the right
flags; it compiles but has not been run in Blender here. The README's "PS2 question"
records the owner's note that the world look may be reframed — the assets are authored
to the plates, not to the dither, so nothing in the pipeline moves if it is.

**Making it drivable (v8), and what was actually wrong.** The owner reported the
controls as a nightmare; measured through the real key path, three separate faults.
**There was no self-aligning moment anywhere in the model** — no directional stability
at all — so once the rear stepped out nothing brought it back: full lock from a cruise
ran away to 1.41 rad/s with 18.6 m/s of slide and stayed there, and releasing the stick
did nothing. `SPEC.weather` is that restoring moment, tanh-saturated on slip and with
its speed term **capped** (`weatherSpeed`): uncapped at 520 it reached 20.8 kN·m at
40 m/s against a 22 kN·m rudder, and half lock then produced a wide slide with almost
no yaw — the sled washing wide without ever changing heading, which is the worst thing
a vehicle can do. Sign: `slip` is velocity along the RIGHT vector and yaw is
right-positive, so sliding right needs a POSITIVE moment; backwards, it reads as the
sled crabbing sideways on its own, which is how the last one was caught.
**Steering had a 0.73 s time constant** (`Izz/yawDamp`) — 1.8 degrees of heading in the
first quarter second of full lock. And `steer/yawDamp` is **not** the steady rate:
the axle forces are themselves a yaw damper worth ~54 kN·m per rad/s, *more* than
`yawDamp`, so while the runners grip the sled is much lazier than the arithmetic
predicts and only wakes up once it is sliding and that damping has gone — lazy while
planted, eager while sliding, exactly backwards. So the rudder is 45000 and **fades
with slip** (`bite` = `1 - steerFade*tanh(|slip|/steerFadeSlip)`): it is the runners
biting, not an air vane. Big-while-gripping answers small inputs; fading-while-sliding
is what stops the driver steering into a spin, and it is what makes a rudder that big
safe. The ladder at 90 km/h is 0.13/0.40/0.54 rad/s at quarter/half/full lock for
0.7/4.8/9.5 m/s of slide, and at 140 km/h every lock slides — corner speed is a
decision again. `rearSteer` had to come from 1.9 to **1.15**: it was calibrated against
the old 9000 rudder and against 45000 it made the aft sled three times twitchier than
the nose sled. Airborne, the rockets keep **0.40** of their thrust (they do not need
the ground) and the rudder **0.55** — at 0.60/0.25 respectively, air time became a
speed exploit (the autopilot fell into the rift and hit 260 km/h against a 140 cruise)
or a random loss of control on a dune field where the craft is airborne ~17% of the
time. Deep sand's `shear` went 0.22 → 0.12: the bite should arrive late, not a third of
a second late, on top of every other lag. The HUD's **SLIP turns amber then red off
`bite`**, because otherwise there is no way to tell turning from sliding until the
scenery tells you. Harness note: `drive2.mjs` / `corner.mjs` teleport onto the rift's
flat salt floor before every phase — the open-field version kept drifting into a mesa
and reporting the crash as a handling number.

**Two chassis and the weight axis (v5).** `Vehicle` takes `drive: 'front' | 'rear'` and
applies thrust at that axle, which is the whole difference. **NOSE** rockets point where
the front is *steered*, so power adds a yaw moment and pulls you through the corner, and
the front's traction circle loses what the thrust is using. **AFT** rockets point along
the body and add no yaw at all — measured, that left the aft sled turning less than half
as hard as the nose sled (0.22 rad/s against 0.51), so it carries a much bigger rudder
(`rearSteer`) and a bigger traction circle (`rearCircle`) instead: comparable turn-in,
but power mid-corner is what steps the tail out. They now measure 0.65 rad/s at 2.7 m/s
slip (nose) against 0.89 at 6.3 (aft) — the same pace, a different character.
The right stick's vertical axis is **weight**, not a button. Back boosts *and* lifts the
nose: the boost line acts below the centre of mass, so the front runners unload and the
sled planes over the deep stuff. **`liftLever` was measured**: at 1.35 the boost unloaded
the front axle by 52% (6712 N → 3202 N) and the sled would not turn while lit, so
anything that boosted drove into the first wall — a hot rod lifts its nose, it does not
lose the ability to steer, and 0.75 halves the unload and keeps the drama. Forward is a
**front spoiler**: nose-down force going as the square of airspeed, applied at the front
axle, so it adds front load and bite and costs *no* speed — but on deep sand the extra
front load digs the runners in and ploughs, which is why leaning forward through soft
ground is slow. Carving *into* the roll earns extra grip (`edge`), so committing to a
turn is rewarded.

**Grooves, shadows and the ship light (v11).** A groove is a TRAIL MAP (`trench.js`): a
render target round the player (128 m, 12.5 cm a texel on high) that every pod stamps,
depth in R and berm in G, max-blended, scrolled by a ping-pong copy of whole texels; the
ground shader reads it (floor darker, walls embossed toward the sun, berm lighter,
ripples wiped). A ribbon laid over `height()` was tried first and never showed: the
ground is drawn on a 6.25 m grid and the rendered sand sits decimetres off the height
function between vertices. The ships never cast on the sand, because three draws a
shadow map with the layers of the CAMERA it is rendering for and the world pass never
sees layer 1: each ship carries shadow stand-ins (a few boxes) on `L_CAST` (layer 4),
which `MASK_PS2` includes and the depth prepass must NOT (their boxes would punch holes
in the HD ship); the stand-in material has no colour or depth writes. Calling
`renderer.shadowMap.render()` directly was tried and crashes: it needs the render state
that only exists inside `render()`. `shipLight` is an HD-only key over the camera's
shoulder, because the route runs toward a low sun and every car you chase is backlit.

**The render stack (v5, made honest in v7).** The world is PS2; the ships are not.
Layers are `0` opaque world, `1` HD, `2` the world's transparencies (plume, scars), `3`
sky. **The canvas is full-resolution; only the composer is 0.62x** — until v7 the canvas
itself was 0.62x (`renderer.setSize` at the PS2 scale), so the "HD" layer was HD in
name only, and this file said full-res while the code did not. `renderFrame()` is five
passes: the composer over layers 0/2/3 into its own 0.62x buffer (posterised, dithered;
`composer.renderToScreen = false`); a **blit** of that buffer up onto the canvas with a
raw `ShaderMaterial` — the OutputPass has already tone-mapped and encoded it, so the
blit must not touch the colour again (a `MeshBasic` quad would encode it twice), and the
bilinear stretch IS the soft upscale; a **full-resolution depth-only prepass of layer
0**, because the HD layer needs a depth buffer that matches it; layer 1 over the top;
then the **heat haze** (`js/haze.js`), which `copyFramebufferToTexture`s the finished
frame and draws refracting sprites at the nozzles plus a mirage band along the horizon,
each fragment sampling the copy at a noise offset from its own screen position — light
bending, not a texture. The haze scene must be on **layer 1** (the camera is still
masked to HD when it runs; on layer 0 it was silently culled and moved zero pixels — the
with/without pixel diff in `hazecheck.mjs` is how that was caught), must depth-test
against the frame's depth so haze stays behind a hull, and must not write depth. It is
the one pass `q=low` skips. The sun's **lens flare** (`js/flare.js`, three's addon with
canvas textures) sits on layer 1 too. The lights must `layers.enable(1)` or the ships are
unlit and cast no shadow. **A `SpriteMaterial` with no map draws a solid quad** — the
first version put a white box round every ship.

**The model shop (v7, `js/craft.js`).** `buildCraft(env, accent, number, drive)` builds a
ship as a kit and merges everything static per material — hull (Phong, panel/rivet map),
accent, chrome, gunmetal, decals — so a ship is **14 draw calls** with the fans (live,
spun by N1) and the six flame parts (scaled by N1) as the only separate meshes; it was 23
with far less detail. **Chrome is `MeshStandard` at metalness 1 / roughness 0.1 with a
PMREM env map** from a two-tone scene (violet sky over white sand, a hard horizon line,
an over-white sun) built once by `makeEnvMap(renderer)` — that two-tone-with-a-bright-bar
is what the plates' nacelles actually show, and Phong "chrome" never had it. Each can:
turbine face in the mouth, open nozzle bell with the flame inside, two dark rings, three
tube-geometry pipes to a pump block. The flame is a cone with a **scrolling shock-diamond
map** on the core and a **length-fade `alphaMap`** on core and sheath — separate maps
because the diamonds scroll and the fade must not (`ConeGeometry` puts v=1 at the apex).
`vehicle.pose(dt)` runs it: RICH (orange, short, fat) while `throttle > n1`, LEAN once
the spool has caught up, diamonds streaming at the turbine's rate. `vehicle.nozzle(i,
out)` gives the world exhaust position for `emitHaze` / `emitWash` in `main.js`.
`disposeCraft()` frees the merged geometries and per-ship materials.

**The concept plates** live in `powder/art/` (960 px JPEG copies of six of the `ref/`
plates, named for what they show: `sun-one`, `aft-five`, `intake-green`, `nose-green`,
`roundel`, `delta`). The menu shows the chassis you are about to race (`nose-green` /
`aft-five`); the results frame `delta` (time out) or `intake-green` (hull failure). The
`#msg .plate` rule sizes them in vh and hides them under 520 px of height.

**Control priority (owner, 2026-09-07): on-screen twin-stick TOUCH is the main control
scheme, the gamepad second, the keyboard third.** Every controls pass measures touch
first — the v8/v9 passes went keyboard-first because that was where the report came
from, and the touch path had only the hidden auto-throttle fixed until `touch.mjs`
(real CDP touch events) existed. **`drive2`/`corner` override `input.read`, so they
measure the physics and cannot see ANY scheme's mapping** — `thumbs.mjs` is the
touch pass, and it found (v10) that the stick's gate was a **circle**: x is steer and
y is throttle on the left stick, so full lock was only reachable at y = 0, zero
throttle. It did not cause extra oversteer (the first guess, refuted by slip 5.4 vs
the keyboard's 5.8); it cost the **turbine**, N1 0.62 → 0.27 through a hard turn
against the keyboard's 0.90. The gate is **square** now — axes clamp independently,
as W and D always were — and the drawn stick follows it.

**Controls.** Left stick steers and works the throttle; right stick pans the camera
(x) and is your weight (y). Keyboard (v8): the arrow cluster **mirrors WASD** — W/Up
throttle, S/Down brake, A/Left and D/Right steer — **Space** boost (lean back),
**Shift** spoiler (lean forward), **Q/E** pan, **C** the camera seat (v11), F swaps the chassis on the menu, Esc
pause. It used to split the arrows three ways (up/down were the weight axis, left/right
panned the camera) and nothing did what an arrow key does in any other game.
**Gamepad (v6)** is the scheme's natural home,
because both axes v5 added are analog — the turbine spools so part throttle is a real
choice, and weight is a lean, not a button; keyboard flattens both to on and off.
`input.pollGamepad()` runs once per frame from `animate()` and feeds the SAME control
struct as keys and glass, **merged rather than exclusive**, so a stick in one hand and
a keyboard under the other still works: left stick steer + throttle/brake, right stick
pan + weight, RT/LT additionally throttle/brake, A drop in, Start pause, Y swap chassis, RB the camera seat
(buttons edge-detected in the poll, as the keyboard path does). Deadzone 0.16 with the
remainder rescaled, so half-stick really is part power. `drawSticks()` early-returns
while a pad is driving, so the touch overlay does not sit on top of a controller. The HUD is a telemetry cluster: N1, TGT, lateral g,
slip, hover gap, **sink** (cm the runners have settled), the weight axis, surface and
chassis. Touch is twin sticks: left steers and works the
throttle — there is no auto-throttle, managing spool is the point — right holds overdrive
and trims the slide.

**The frame budget, measured.** At 1280x720, q=high, in a race: **v7 is 284 draw calls
and 79k triangles** across the five passes (v6 was 384 / 65k) — 171 calls for the PS2
world (which includes the shadow map's second pass over it), 1 for the blit, ~44 for the
depth prepass, ~70 for the five merged ships and their effects, 3 for haze and flare.
At `?q=low` it is 185 calls / 53k triangles, with no shadow pass and no haze. The v7
ship merge is what paid for the engine-bay detail and the honest full-res HD pass:
under SwiftShader the frame interval did not move (254 ms against v6's 258) even though
the HD and prepass fragments went up 2.6x. `perf2.mjs` attributes by render-call order,
so since v7 its "depth prepass" row is the blit and the prepass is folded into "HD". Two things
came out of the first measurement and both are in the code now. The **depth prepass was
re-rendering all 121 streamed tiles at full resolution** when it exists only to occlude
the HD ships — a thing can only occlude what is behind it, so `renderFrame()` now hides
every tile farther away than the farthest ship (118 calls down to 44); the projection
must stay identical to the HD pass or the depth values are not comparable, which is why
it culls by visibility rather than by moving the far plane. And the **props were 1420
separate meshes for 30k triangles** — about 21 triangles a draw call, each drawn twice
(shadow map, then world). Everything but the floaters is static and shares a flat
Lambert colour, so `bakeProps()` merges each tile's props into ONE mesh with the colour
moved to a vertex attribute; the floaters spin and bob so they stay real meshes.
Culling granularity does not suffer — the merged mesh is exactly one tile, the unit the
terrain mesh was already culled by — but it does cost ~15% more triangles, which is the
trade. Two traps paid for here: **`toNonIndexed()` returns `this` when a geometry is
already unindexed**, and DodecahedronGeometry and OctahedronGeometry both are, so the
naive version transformed, stripped and then *disposed the kit's shared rock geometry*
and every rock in the world went black; and giving the merged mesh `receiveShadow` puts
it on both sides of the same 1024 hard map, and the self-shadow acne turns every prop
black too (it is off, as the props always effectively were).

**Measuring under SwiftShader, honestly.** Two things will lie to you. `renderer.info`
**resets on every `render()` call**, so a three-pass frame reports only the last pass
(54 calls, 2.5k triangles — off by a factor of 17); set `info.autoReset = false` and
reset by hand. And SwiftShader **submits asynchronously**, so the CPU time inside a
`render()` call is submission, not rasterisation, and the stall lands in whichever later
call syncs — per-pass milliseconds are meaningless, and removing the HD pass made the
PS2 pass appear three times slower. What is honest: the **frame interval**, and the draw
call and triangle counts, which are exact and hardware-independent. Read deltas between
variants, never absolutes.

**A testing note that will otherwise cost an afternoon:** under SwiftShader at high
quality the frame rate is low enough that `dt` clamping runs the simulation at roughly a
quarter of real time. A craft that looks stuck at 8 km/h in a headless capture is usually
fine — re-measure at `?q=low` before believing it. `window.__pw` exposes `{THREE, scene,
camera, renderer, composer, terrain, route, state, dust, scars, audio, sky, input,
player, field, debug:{start, over, setQuality, tp, gate}}`, and overriding `input.read`
is how the autopilot harness drives the real control path.

### The Game of Life (`gameoflife/`)
**Mini games and interactive stories that always revert to going back to nature.**
Minimalist pixel experiences (canvas 2D, no three.js, no build step), presented as a
retro-futurist ship terminal (see the locked visual plan below). The hub is **zen**:
never a menu — ONE offering at a time, drawn weighted by the content mix (**70% story /
20% game / 10% wisdom**, preferring unvisited-today; "something else, perhaps" redraws). After every 2nd finished
experience the hub *rests* and shows a nature invitation instead (evening 18:00–05:00
swaps outdoor prompts for a poem / look-at-art prompt). Invitations are **seasonal**:
`nature.js`'s `season(date, hemi)` puts two per-season prompts ahead
of the generic pool (winter frost / spring buds / summer barefoot grass / autumn
leaf-catching); it is **hemisphere-aware** — `'s'` shifts the year six months, seeded
once from the IANA timezone (`guessHemisphere()`) and flippable via a quiet
`seasons north|south` toggle in `.hub-footer` (`store.getHemi/setHemi`). Evening poems come from `js/poems.js`, a **cross-cultural pool**
(Bashō/Issa/Shiki/Leino/Wordsworth, each in all three languages — a haiku can arrive
in Finnish), filtered to the current season via per-poem `season` tags ('any' floats). Trilingual fi/en/ja — every string in
`js/i18n.js` (en fallback), browser-detected, persisted. Experiences export
`{ id, kind, start(host, ctx) }` (kind = story|game|wisdom; ctx = `{t, audio,
onComplete}`, start returns `{destroy}`) and register in `REGISTRY` in `main.js`;
current roster: `aqueduct` (game — Roman aqueduct story → rotate-stones channel puzzle,
BFS flow with live partial water), `forest` (story — branching walk → guided 4-breath
finale), `tern` (story — arctic tern migration pole to pole, 2 choices), `cup`
(wisdom — Nan-in's overflowing teacup; **hold** to pour a dithered Raku chawan past
full, the cyan excess cascading over the lip and off the table), `hanami`
(story — 12 centuries of hanami, Heian court → Edo riverbanks, mono no aware), and
`berry` (story — a Finnish blueberry summer teaching jokamiehenoikeus), and `stars`
(game — trace the Big Dipper star by star, then follow its pointer stars to Polaris;
tap-order chain + tap-the-right-star hit tests), `maple` (story — one tree through
four seasons on the same hill; phenology: spring unpacks, autumn reveals), and `plate`
(story — Boulevard du Temple 1838; a timed exposure erases the moving crowd, the still
man remains: the first photographed human), and `seam` (story — kintsugi: gather five
shards from the void, choose clay or gold, seams gild in GOLD_LUX with a frame-breaking
glow; `cup`'s overflow is now CYAN_LUX and runs off the table), and `dots` (story —
Galileo, Padua 1610: pass the nights, the four Galilean moons swing around Jupiter on
their real periods; a lens-vignette in the void with a notebook strip), and `glass`
(game — Muybridge, Palo Alto 1878: release the horse, tripwires fire 12 cameras, one
frame proves all four hooves airborne, then a zoetrope revives the stills; debuts the
cinematic-letterbox format), and `wait` (wisdom — Stand and Wait: press once then
stand while a dithered halftone fog burns off over ~9s to reveal an old pine,
green `LEAF_LUX` fireflies drifting past the frame; tapping only earns "the mist
keeps its own time"; built to `horizon-pine-vignette.png`), and `lichen` (wisdom —
The Lichen: leave the bare dithered stone alone ~14s and a stippled sage bloom
colonises it; *touching it makes the growth recoil*; luminescent `LEAF_LUX`
apothecia + rising spores break into the void — the interaction that teaches is
non-interaction), and `cloud` (story — The Cloudberry Patch: a midnight-sun aapa
mire, ripe lakka, a bear's track to your patch; the finest cluster asks to be left
— branching companion to `berry`, full-scene Finnish-nature family, not the void
vignette), and `ice` (story — The Ice Core: an arctic drill descending through
dithered annual ice bands, reading each era from wildfire soot to 20,000-year-old
air that glows `CYAN_LUX` and breaks the frame; reference-grade void-vignette
build), and `trace` (game — Trace the Chaos: tap star-to-star to draw your own
constellation from a scattered field, a dithered purple nebula blooming around
what you connect in glowing `GOLD_LUX`, then name it and learn the sky was never
arranged; extends `stars`, built to `constellation-nebula.png`), and `gears`
(game — The Bronze Gears: crank the Antikythera mechanism's meshed bronze gears
through the lunar months until the Sun/Moon hands meet the node and it predicts
an eclipse, a `GOLD_LUX` corona breaking the frame; void-vignette bronze build),
and `cairn` (game — The Cairn: tap where each of three irregular dithered stones
should rest on a dusk fell; near the balance line it holds, off it topples and you
retry — gravity is patient; the crowning stone catches the last light), and
`downhill` (game — Water Downhill: a tilt cousin of `aqueduct`; tap four stone
ledges to flip their slope until a trickle chains down and pours off the frame in
`CYAN_LUX`), and `tether` (story — The Tether: Paris 1783, cut the rope and the
ground lets go; Paris compresses into a map as you climb, embers eat the linen, and
the brazier flare throws `GOLD_LUX` sparks past the letterbox bars into the void —
cinematic-widescreen like `glass`), and `hedge` (story — The Living Wall: tap the
shrubs along thirty paces of an English hedge to count woody *species*; tapping a
repeat teaches that it is kinds you count, and Hooper's rule then dates the hedge
at ~700 years, older than the church behind it; a botanist's tally strip fills as
you go — full-scene English-lane build), and `seed` (wisdom — plant one and wait out the day/night cycle), `lightning` (story — Philadelphia 1882, Jennings holds a dry-plate open on a storm roof; the plate proves lightning is shaped like a river, not a zigzag), `whale` (story — a forty-tonne body sinks three km into unlit water and becomes a town of a hundred species over fifty years; per-pixel dithered water column in `cached()`, bioluminescence breaking the frame), and `pando` (story — pick four separate Utah aspens, then the ground goes transparent on one GOLD_LUX root system feeding all 47,000 stems). `plate` pilots the **2026-07 visual standard** (owner's master doc in `gameoflife/ideas/`, reference art in `ideas/ref/`):
jagged 16-bit vignettes in a pure-black void, muted environments, luminescent cyan/gold
interactive elements that break the frame (`PAL.VOID/CYAN_LUX/GOLD_LUX`, plus
`PAL.LEAF_LUX` — a luminescent green for nature-scene glow like fireflies). Shared `pixel.js`
gives all art crisp **defined sections** (1px darker seam between `bands()` colours) and
opt-in outline **edges** on `disc(cx,cy,r,color,edge)`/`rect(...,edge)` via `shade()`, plus a
warm `PAL.EMBER` contrast accent + `PAL.EDGE` ink; and for reference-grade scenes
**halftone dithering** (`bayer`/`rampDither` — stippled tonal ramps) + `softDisc`
(feathered vignette halos). `seam` is rebuilt to full `kintsugi-overflow.png` fidelity
(dithered Raku glaze ramp, gold veins with bright core, glowing cyan overflow); `dots`
also shares the toolkit — a cool halo behind the eyepiece + a dithered glass interior in
the lens + a cyan wash under the escaping orbits. (`plate` was given the same pass but
the halo/dither muddied its clean vignette, so it was reverted to its original art — the
toolkit is opt-in per scene, not a blanket restyle.) The owner's idea queue in that doc
takes priority over Claude's roadmap picks.
Dithering is expensive — one `fillRect` per pixel — so any scene whose art is mostly
static wraps it in **`scr.cached(key, drawFn)`** (`pixel.js`): `drawFn` paints into an
offscreen canvas once and is blitted each frame until `key` changes (`cached` retargets
`this.ctx`, so every helper works unchanged inside it). Used by `wait`/`gears`/`lichen`/
`hedge`/`seam`/`ice`; the discipline is to key on what actually changes
(`base:${found.size}`, `core:${stop}:${Math.round(scroll)}`) and lift every moving part
out of the callback — `gears` caches the radially symmetric gear bodies and redraws only
teeth/spokes, `lichen` caches the crust and keeps the pulsing apothecia live. When
drawing dither in 2px cells sample `bayer(x >> 1, y >> 1)` (the **cell** index): sampling
at even pixel coordinates only reaches 4 of the matrix's 16 values, all low, and the
stipple collapses into blobs. `startExperience` in `main.js` destroys `current` before
starting the next one — going experience→experience (as `__gol.debug.start` does) used to
leak the previous rAF loop against a detached canvas. Profile with Playwright + CDP
`Emulation.setCPUThrottlingRate(4)` and a wrapped `fillRect` counter, **one fresh page per
scene** or leaked loops inflate the counts.
**The 2026-07 terminal (locked visual plan).** The app is a quiet retro-futurist ship
terminal — Aliens computer screens crossed with zen. Two halves:
**(1) The CRT viewport** (`js/crt.js`). Experiences still draw into a flat 192×128 2D
canvas; what reaches the page is that canvas presented through a WebGL quad with a gentle
**barrel distortion** (`CURVE` 0.075) **overscanned** by `1/(1+CURVE)` so the picture
fills the bezel and only the corners round off (without it, black bands frame every
scene), **one scanline per source row**, a **phosphor bleed** off bright pixels tinted
toward the accent, and a corner vignette. No heavy bloom, no RGB separation. The bezel
itself is CSS on `.screen-wrap`. `PixelScreen` owns this: `this.ctx` still draws flat,
`this.canvas` is whatever is really on screen (the GL canvas, or the 2D one if WebGL is
missing — the fallback is silent and everything still works), and **`toPixel` runs the
same `warp()` the shader does**, or every hit test in every tappable scene drifts toward
the edges. `unwarp()` inverts it (4 fixed-point rounds, < 0.03 px) so the test loop can
tap by picture coordinates — `tapPixel(page, x, y)` in `smoke.cjs`. All live screens are
presented from ONE shared rAF; `liveCount()` is asserted to return to 0 on leaving a
scene, because a CRT still drawing on a destroyed scene is the leaked-rAF bug this
project has had before.
**(2) The terminal hub.** No living sky, no cards, no time-of-day greeting — a title, a
rule, one offering behind a `>` caret with its kind under it, `[ BEGIN ]`, `something
else...`, a rule, and a **status line** carrying every set-once switch: languages by code
(`fi en ja`, full name kept as the accessible name), the **screen accent**, sound,
hemisphere, the sound-garden `♪` glyphs, and the feedback link. The explanatory tagline
and cycle-hint still only show for newcomers (< 2 lifetime completions).
**The accent** (`ACCENTS` in `palette.js`, persisted as `accent`) is one phosphor colour
— cyan / green / white — driving the CSS `--accent`, the CRT's bleed tint, *and*
`PAL.CYAN_LUX`, so every in-scene interactive glow follows it. That last one means
**`PAL.CYAN_LUX` is not a constant**: read it at draw time, never `const C =
PAL.CYAN_LUX` at module level (that freezes at import — `ice`/`seam`/`downhill` had to be
converted). The app must never nag:
**rating is occasional** (`store.feedbackDue()` — after the 1st finish, then
every 5th; the footer's *leave a thought* link is always there, and an empty
submission records nothing rather than thanking you for silence), and
**"not yet" on a nature invitation holds for the visit** (`invitationPut` in
`main.js`, reset by the next finish) so a redraw or a language switch cannot
re-ask; Esc / a click on the backdrop is the same as *not yet*. Feedback
**leaves the browser** via `js/feedback.js`: paste a Formspree-style JSON
endpoint into its one `ENDPOINT` constant and notes POST there — unset, the app
sends nothing and *shows no delivery promise* (`fb.dest` only renders when
`outbound.configured()`); undeliverable notes go to a `store.outbox()` and
`flush()` drains them on the next visit one at a time, and every note is kept
locally either way. A fragment
deep-links one experience (`/gameoflife/#tether` → `openFromHash()`; `setHash()`
uses `replaceState` so it never fires the `hashchange` handler back at itself,
and the hub is always the plain address) — that is what makes a link shareable
for playtesting. `useLang()` mirrors the language onto `<html lang>`. Keyboard/
touch floor: a `:focus-visible` ring, `focusPrimary()` moving focus after a view
swap **only when the last input was a key** (so a tap never raises a ring), a
**44px minimum on every control** and **WCAG AA on every text colour** — both
measured in the smoke gate, because the muted-on-dark palette had drifted to
1.92:1 on the seasons label and both regressed twice while being fixed (text
greys are `#8d8165`, the primary button `#4e6839`; hierarchy comes from size,
never from being unreadable) — per-leaf rating `aria-label`s, `#app` as a `<main>`, `.exp-text`
marked `aria-live="polite"` centrally in `startExperience` (not in 22 modules)
with the scene canvas `aria-hidden` in `PixelScreen` — the text is the followable
channel — and `document.title` naming the current experience. The layout must
**hold still**: `.exp-text` holds six lines open (`min-height: 10.2em`) because
sizing it to short beats walked the Continue button ~190px between taps, and a
`max-height: 560px` block caps the scene at `38vh` so a phone held sideways fits
without scrolling. In portrait the title stays at the top and everything below it
floats to the middle (paired `auto` margins), with the scene placed **just above
the vertical midpoint** by a computed gap (`50vh − canvas height − 36px`, gated
behind `min-height: 700px` because on a 667px phone it costs a scroll). The UI
accent is **green** `#8faf6a` (headings, active toggles); gold stays inside scene
art only. **Every experience must be animated on its first screen** — a still
opening reads as a broken page — and for `cached()` scenes that motion is a live
layer drawn *after* the blit; the smoke gate samples each first screen twice and
names any that is frozen. `prefers-reduced-motion` freezes the decorative hub header
(one frame of the hour) while experiences keep animating. `pixel.js` gives a 192×128
`PixelScreen` upscaled with `image-rendering: pixelated`; `palette.js` is the single
colour source; `audio.js` is a quiet WebAudio kit routing **every** voice through one
master gain (nothing connects to `ctx.destination` directly) so the footer's
`sound on/off` toggle — persisted via `store.soundOn()` — mutes the app totally
and any sound added later inherits it; `storage.js` keeps completions /
cycle counter / 1–5-leaf feedback in `localStorage` (`golState`).
The **sound garden** is the reward loop's teeth: the hub's near-inaudible ambient
bed grows one voice per *accepted* invitation only (`accepted` in storage →
`gardenVoices()` capped at 5 → `audio.gardenStart(n)` layering ground note /
fifth / sparse pentatonic chimes / octave pad / bird figure). Screen time never
earns a voice; `gardenStop()` fires on entering an experience or the feedback
panel, so it plays on the hub alone. Shown in `.hub-footer` as `♪` glyphs
(plural-free across fi/en/ja) with a one-time "you went outside" acknowledgement. `window.__gol` exposes
`{store, audio, debug: {start, showInterlude, setLang, feedback}}` for console testing.
An opt-in **CRT look** (`crt on/off` in the footer, `store.crtOn()`, default OFF)
adds scanlines + tube bloom via a `.crt` class on `<html>`. Its period is locked to
the **source grid** (`background-size: 100% calc(100% / 64)` = one line per two of
the 128 canvas rows) — a fixed 3px period like dropcabal's beats against the
ordered dither and turns `whale`/`ice`/`seam`/`lichen`/`eel` to moiré. It is a
preference, not the house style: it flatters flat scenes and fights dithered ones.
The app is **offline-first**: `sw.js` precaches the shell cache-first and
`manifest.webmanifest` makes it installable — it sends you outdoors, so it has to
work where the signal stops. The worker registers on **https only** (or `?sw=1`)
so dev and the smoke gate never get a stale shell; `test/offline.cjs` kills the
server, goes offline and drives a whole experience, asserting zero network
requests. Its precache list must name every file (no build step), so
`check_levels.mjs` fails on a missing experience, a missing shared module, or
`?v=N` drift between `sw.js` and `index.html` — **bump the version in sw.js too**.
**Before adding an experience read `gameoflife/EXPERIENCES.md`** and copy
`js/experiences/_template.js` — it states the bar (all three languages, an
animated first screen, a real revert in the outro, a deterministic smoke block)
and the two art traps (dithering is opt-in; sample `bayer()` at the cell index).
Files under `js/experiences/` starting with `_` are skipped by the i18n scan.
Pipeline: develop on `claude/*` beta branches → greenlight to `main` → copy to
`gh-pages` to go live at `/Suds-Jack/gameoflife/` (same deploy caveat as paperboy);
bump `?v=N` cache-busters together when shipping. See `gameoflife/README.md` for the
roadmap of future experiences.

### Kindling (`kindling/`) — built in ANOTHER REPO; this folder is the cabinet
**A betterment game in Finch's shape, made small enough to be honest.** You tick off the
small real things you actually did, they become **kindling**, the kindling keeps a fire,
and the fire is the light you see the world by. The setting is a **moonlit dark-fantasy
bonfire camp**; the companion is **Ember**, dark porous stone with pale horns and a maroon
scarf. Daytime is for travel: the Walk tab is an ordered world of five regions, each opened
by bringing something home from the one before.
**The source lives in `mbace1/Kindling`, not here.** It is React 19 + TanStack Router +
Vite + Tailwind, ~70 npm packages, with account auth, Postgres and multiplayer aimed at
Vercel — none of which can live in a repo whose house rule is vanilla ES modules and no
build step. So that repo has **two build targets from one source**: `npm run build` for
Vercel, and **`npm run build:hub`** for the arcade, which is the same code with
`VITE_AUTH_ENABLED=false` and `VITE_HUB_STATIC=true`, a separate `vite.hub.config.ts`, and
`scripts/hub-finish.mjs` afterwards. It is a subset build, not a fork.
The port was an afternoon rather than a rewrite for exactly one reason: `store.ts` already
fell back to `localStorage` whenever nobody was signed in. **Accounts as an enhancement
over a working local save is the design decision that makes a cabinet possible at all** —
`DEPLOY_SPEC.md` at the repo root says so, and says the rest of what a generated app must
do to land here.
**Four seams connect it, and they are deliberately narrow**: `../hub/shell.js` for the HUB
button, loaded from the SITE root and never vendored; one entry in `hub/games.js`; the
`hearth` marquee in `hub/art.js`; and `VERSIONS.md`, which the build copies into its own
output so the arcade can read the number off the artifact. Deploying is a copy of
`dist/client` into `gh-pages/kindling/`.
`hub-finish.mjs` is what turns a static site into a CABINET, and each of its steps is a
trap already paid for: the HUB button goes in **after hydration**, because the app renders
`<html>` itself so React owns the document and DELETES any body child it did not render —
the button was there at `domcontentloaded` and gone a tick later, and it survived every
test where the app failed to load; `sw.js` is **generated by walking `dist/client`**, since
vite hashes filenames and a hand-kept precache list cannot track them; the webfont is
dropped **at the source** behind `VITE_HUB_STATIC`, because React hoists a `precedence`
stylesheet and deleting the link from prerendered HTML is a hydration mismatch that renders
an EMPTY page; and the first client pass renders nothing, matching the empty prerendered
shell, or React logs #418 on every load.
**The build belongs at exactly one URL.** TanStack takes the router's basepath from the
build-time base, so served anywhere else the page is "Not Found" with every asset loading
fine. Rewriting the URLs relative was tried twice and cannot be made correct — `./` is
right in the HTML and wrong inside a chunk, `../` by depth is the reverse. `test/hub-smoke.cjs`
therefore serves the tree at `/Suds-Jack/` as well as `/`, which is what GitHub Pages does.
**The design rules are load-bearing.** The day turns at **04:00**, not midnight (a list
that resets while you are still awake tells you that you failed at 00:01 on a night you
were doing fine). Nothing is ever taken away. Ticking a line off again is free and pays
nothing. The copy **never scolds**. **Nothing leaves the browser** — no account required,
no network call, no leaderboard — which is why it has no `score` entry in the catalogue: a
care app with a high score is a different app.
**What this folder still holds**, and why: `art-src/` is the **art canon** — read
`SHEETS.md` before touching the look, and `ART_GUIDE.md` is the arithmetic on top of it,
with the sheets winning where the two disagree. `art-src/palette.js` is the art SPEC, kept
after the renderer that owned it was deleted, because it is what a delivery is measured
against. `tools/` is the shared art pipeline — **`cut.mjs` is Piritori's too**, named in
five of its docs, so that folder is not Kindling's to delete. The `BETTERMENT_*.md` docs
are the design authority, `BETTERMENT_OWNER_DIRECTION.md` newest.
**The code-drawn game that used to be here is gone** (deleted 2026-08-21): thirteen canvas
modules at 192×128, their three gates, and the mobile layer from PR #267. Its lessons are
worth keeping. Four art bugs passed every gate and were visible only in a render — arch
openings showing raw VOID because the far plane was painted only where the ruin was not;
masonry hashed per pixel, which is noise rather than texture; a canopy hanging to the
ground, making a green cliff out of a tree; and moss run round a whole arch, which is a
horizontal-surface plant turned into a hoop of vine. **And the band-brightness gate
measured the wrong thing twice**, once after each art pass, because a sum-of-channels
threshold saturates the moment a scene has sky in it. Both times the page was right and
the ruler was wrong. That is the general shape: **a gate that certifies *works* cannot see
*looks***, so an art change ends in a screenshot, never in a green suite.

### Toko Midori Games — the brand (`toko/`)
The identity of the workshop, created by **美鳥十湖** (*Toko Midori*, "The Game
Creator") — the masked artist behind the look of every cabinet here: anarchist,
retro, pure-gameplay, art-first, using AI out loud while shouting **GO MAKE YOUR
OWN**. Zero dependencies, no build step, and everything on screen is **drawn
in code** — the SVG logo files are *generated* from the same outlines the canvas
fills, so a handed-over file can never drift from what's on screen.
**Read `toko/BRAND.md` §2c before drawing Toko anywhere** — it is the canon,
and it moved a lot in September–October. **The face is the owner's master
artwork** (`toko/master/`, the only images in the folder, plus his 2026-10-14
colour references) **traced to exact outlines in `js/master.js`**; that trace
draws the signature, the counter, the table, the lockup, the sticker sheet and
the 3D Toko (`js/toko3d.js`: enamel by default, `style: 'clay'` for Radio
Free's films — **clay is the house style for Toko on film**). The trace has no
pupils, so it acts by blinking and breathing the smile. **Magenta is the
original colour, but any of the nine carriers is still the original Toko**,
and a carrier may carry a context or a mood — which is how the **personas**
work (Kallio magenta, Mökki sky, Kyoto green, Tokyo purple; Toko Slomo is the
owner's Kallio Noir version). The rule that does not move: **one face, one
ground** — no shadow, outline or second colour inside the mark. The paragraph
below describes `GEO`, the OLDER measurement by eye, which still draws the
sting, the masthead and the favicon and should not be built on.
**The mark was first measured** (`js/face.js`): four fat round-capped arcs and two
stems, all from ONE geometry table (`GEO`) that both the canvas painter and the
SVG emitter read. The mouth is two nested arcs opening up, **both stopping short
of a semicircle** so the tips stand up straight and leave air under the eyes;
each eye is one arc opening down (legs ~30° past horizontal) with a **stem
dropped from the inside of its crown** — the stem cuts the two slots, and the
slots are what make an eye an eye. `GEO.stroke` is the most sensitive number in
the brand: too heavy and the slots close and the eyes go solid (this actually
happened — the first cut was ~38% over and rendered blobs), so `test/brand.cjs`
computes the slot width and fails on it. Carriers: the bare face, reversed, the
**badge** (face on a disc — stickers, favicon, the in-game signature) and the
**icon** (full-bleed rounded square). **Minimum 44px**; `sign()` clamps to it.
Align to `bounds()` (the ink), never the design box — the face hangs low in it.
**The identity pair**: black `#000000` (CMYK 0/0/0/100) and magenta `#F0027F`
(CMYK 0/100/0/0) — both process primaries, so it prints anywhere with nothing to
match; white is the paper, not a colour. Magenta is 4.0:1 on black — a *mark*
colour, never body copy. The nine carrier flats (`STICKER`) carry the mark on
screens too, one at a time (§2c); what stays print-only is the nine-up
**sticker sheet** (`SHEET`). `STICKER` is due to be reconciled against the
owner's references (`master/README.md`), whose files win.
The **logotype** is a condensed squarish grotesque set in three lines, tight,
with ™ at the foot of *Games*; the lockup is face + gap + three lines with the
logotype standing the face's height. **The real typeface is the owner's licence
and is NOT in this repo** — register it as the family `Toko Grotesk` (a
`@font-face` block is stubbed in `toko.css`) and every lockup picks it up;
until then `substituted()` is true and the board shows a banner rather than
quietly shipping wrong letterforms.
`glitch.js` keeps the seam-showing toolkit — `tear`/`split`/`dropout`/`shuffle`/
`scanlines`/`carrier`/`noise` + `hit()`. **Seeded** (a glitch you can't
reproduce is a bug in a costume) and an **event, not a state** (below ~0.25 the
mark reads clean). But the *resting* animation of a Toko mark is a **blink** —
eyes squashing shut for a beat every few seconds (`pulse()` in `util.js`);
`sign()` takes `glitch: true` and does not assume it.
`signature.js` is the one-line drop-in (`sign()`): badge in a corner, `z-index
4` so it sits **under** the HUD, safe-area insets, one still frame under
`prefers-reduced-motion`. **`counter: true`** — what every signed game passes —
points it at `../#toko`, so the signature is the way to say something about the
game you are standing in, from inside it. Two rules there that look like
fussiness and are not: it is **a link only where there is a cursor**
(`(pointer: fine)`), because bottom-left is where half these games put the left
stick and a 44px anchor would eat the touch that starts a run — touch already
has `hub/shell.js`'s HOME button in the opposite corner; and it navigates on
**`pointerup` and `touchend`, never `click`**, the same trap shell.js paid for.
Signed on `main` AND on `gh-pages`: `toko-drop/`, `paperboy/` (black-on-white
there — magenta fights the sunny-day palette), `dropcabal/`, `hyperdagger/`,
`flashprince/`, `slaykallio/`, `flowsnow/`, `eeri/`, `radiofree/`, `sudz/`.
**Toko at the table** (`js/table.js`, BRAND.md §6): every signed game except
Toko Drop seats him over the paused game instead of leaving for the arcade
(`sign({ table: true })`, or `open:` for Hyper Dagger), a TOKO button beside
HOME does the same under a thumb, and a game's `window.__tokoTable` gives the
table `pause`/`resume`/`cue`/`recap` — the recap is logged locally as you leave
(`hub/playlog-auto.js`) and is what he opens on next time. **`gameoflife/` is
deliberately unsigned** — the room where Toko takes the mask off (a magenta
badge would undo a zen app built to send you outdoors), and its service worker
precaches a list scoped to `/gameoflife/` with `test/offline.cjs` asserting
**zero** network requests, so a cross-directory import would break the offline
promise anyway.
`chat.js` is **the counter** — a slim bar for the top of the arcade hub that
animates open into a Sierra/Police-Quest-style conversation: Toko's head as a
portrait (blinking at rest, mouth working while speaking), a typewriter
transcript, and a numbered topic menu (1-9 pick / ENTER skip / ESC leave). It is
a **hand-written dialogue tree in `dialogue.js`, not a language model** — no
network call, so the offline-first promise holds; topics `opens:` others so the
tree grows as you dig. Self-contained (injects its own scoped CSS, reads the
brand custom properties with literal fallbacks), so it drops onto any page. Three
things it got wrong first and now guards: the typewriter was a `setTimeout` chain
and drifted to ~2.6s for a 1s line (timer resolution per character — it is now
time-driven off one rAF walking a precomputed schedule); the goodbye topic closed
the panel from a callback hung off the end of the typing, so **skipping** the
typing left the counter open forever (`after` now fires from `finishTyping`); and
stacked at the 44px tap floor the menu made a ~600px panel that pushed the
cabinets below the fold (two columns where there is room).
**Trilingual** like the arcade: English is the source inline in `dialogue.js`,
`dialogue.fi.js`/`dialogue.ja.js` are pure string packs overriding by topic id
with per-key English fallback, and the counter follows `__hub.lang()` → `<html
lang>` → en (watched with a `MutationObserver`, since hub.js re-renders rather
than firing an event). It never re-types the transcript. Both packs are drafts. **The Japanese parser is real**: Japanese does not space
its words, so a whitespace tokeniser sees one long run and matches nothing —
`findBySubstring` asks the other question instead ("which of my keys APPEAR in
what you typed"), the JA keys are **stems** rather than words (「作」 catches
作る・作った・作りたい), and a hit scores its own LENGTH so a long agreement beats a
short one and a stray character cannot carry a match. A Japanese browser lands
on the arcade in Japanese and the counter follows `<html lang>` with it.
What the packs still need is a **native read** — they were written to match
Toko's register rather than translated, by someone who does not speak either
language natively. `node scripts/ja-review.mjs` builds a review page: every
Japanese line beside its English source, grouped the way the counter is built,
with the register question (plain form + 「お前」 throughout) asked at the top.
The gate now also fails if **anything is left in English** in a pack — three
`CHANGED` entries shipped English-only in both packs and nothing caught it,
because per-key fallback is the right behaviour and completely silent.
**It runs both ways.** A `>` **parser** line takes a typed sentence and matches it
by word overlap against a keyword table (`find()` — still no model, and a miss
*says so* rather than answering the wrong question; typing reaches `locked` topics,
which is the reward for using your own words). **`note: true`** opens a box and
posts through the **arcade's own** `window.__hub.feedback` rather than a second
transport — saying nothing records nothing, and he never claims a delivery that
did not happen (`sent-blind` / `queued` / no-hub each get their own line).
**`scores: true`** reads the games' `localStorage` hi-scores off *your* machine,
shows them and sends them nowhere; **`notes: true`** reads your own past notes
back out of the archive and **`changed: true`** reads out `CHANGED` — a
*hand-kept* log of what actually got fixed, which is what stops a suggestion
box going stale (it never claims you asked; it does flag a cabinet you noted
about, once); a note taken in front of a cabinet **files under that
game's id** (plus the topic he was on), which is what makes the counter usable
as the single front door for feedback rather than a fourth inbox; **`askFaves: true`** racks up `FAVOURITES` — the games he did NOT
make, which is where the mantra turns into receipts (no Play link on those:
there is nowhere to send you). **`askGames: true`** turns the menu into a rack
of the **live** catalogue and he says his piece about whichever cabinet you point at
(`GAME_NOTES` per id, falling back to that game's tagline, so one added tomorrow
is answerable tonight — and naming it at the parser gets it directly). `asks:` turns the menu into your mouth for a
turn; `gift:` hands over the badge as an SVG data URI; `torn:` tears the portrait
while he answers (a glitch is an event, so it decays); `after:`/`needs:` gate a
topic by hour and by how far you have dug. `#toko` opens the counter. Traps found
building it: **`end` topics need a reserved slot** or goodbye falls off the
nine-item menu; a **field owns its own keys** (typing "3 CRASHES" used to pick
topic three); the panel's grid rows must be `minmax(0, 1fr)` or an `auto` row
overflows the clipped cap and hides the bottom of the menu on a phone; **no
back-ticks in the CSS template literal**; and `glitch.js` works through
`getImageData`, so a DPR `Surface` must pass **device** pixels plus a
`scale` (its displacements are tuned for a 44px mark).
**He knows which cabinet you just left.** The badge links here, so the referrer
usually names the game: the closed bar asks *how was hyper dagger?* before you
open him, he opens on that cabinet instead of a generic hello, and the note that
follows files under it. It reads **`document.baseURI`**, not `location`, because
`/AnotherHUB/` is the same page one level down behind a `<base href="../">`. No
referrer (bookmark, typed address, `file://`) is just the ordinary greeting — a
nicety, never a mechanism. The counter also **states its version** (`V5` in the
footer) from `VERSION` in `dialogue.js` rather than a fetch, so it is right
offline; `toko/VERSIONS.md` is the log, `scripts/versions.mjs` reads it into
`hub/versions.json` via a short `EXTRA` list (the brand is not a cabinet), and
the gate fails if code and log disagree.
`sting.js` is a ~3s sting where the face **draws itself** (arcs revealed by
dash-offset so they grow along their own path: mouth sweeps open → eyes drop in
→ blink → logotype lands), skippable on any input from frame one. The arcade
plays it **once per browser on the first Play** (`playStingOnce`, key
`tokoSting`), not merely on arrival: the mark belongs in front of a game, not
its menu. It is imported dynamically and swallowed on failure, so a nicety can
never be the reason a game does not open. `masthead.js`
is the animated lockup for the arcade hub — `stop()` it wherever the page
re-renders or the loop leaks against a detached canvas. `surface.js` is the
DPR-aware smooth canvas (the mark is curves, so antialiasing stays ON).
`toko/index.html` is the **brand board**, built out of the shipping modules.
`toko/test/brand.cjs` is the gate (Playwright, 184 checks): geometry invariants
(slot width, stem/crown merge, mouth-clears-eyes, symmetry), **every rendered
pixel checked against the two-colour system**, SVG well-formedness + that it
emits exactly the canvas's arcs at the shipping stroke weight, the sting
mounting/skipping, each signed game's badge (a link with a cursor, inert under a
thumb), and a real walk **out of a cabinet and into the counter** — two fixtures,
`toko/_tokentest.html` and `toko/_fromtest.html`, exist for that.
Two honest caveats recorded in `BRAND.md`: the face geometry is **measured off
the master artwork**, not lifted from the original vector file (replace `GEO` if
that file surfaces), and the logotype face is substituted.
**Deployed:** `toko/` is live on `gh-pages` and the counter is mounted at the top
of BOTH hub entry points (`index.html` and `AnotherHUB/index.html`) with one
module import that must sit **after `hub/hub.js`** — hub.js assigns
`window.__hub` wholesale, so a handle hung on before it is thrown away
(`window.__hub.chat`); the chat picks up hub.css's `--panel`/`--line`
so it sits inside the terminal's own chrome while keeping magenta for Toko. The
gh-pages copy omits `test/` (that branch ships docs but no test dirs). The games
**are signed on gh-pages** now, and `toko-drop/` and `hyperdagger/` there carry
offline service workers whose precache lists name `../toko/js/signature.js?v=N`
plus its five deps — so **changing `signature.js` means bumping that token and
the list entry in the same change**, or those two games serve the old badge out
of cache forever while every other cabinet gets the new one.

### Eeri (`eeri/`) — the platformer, and the one MULTI-AGENT project

**Two builds, one game (owner, 2026-08-21).** Eeri has a **separate repo
where a Godot port is produced from this build's version updates**. This
one is **upstream and is judged in PORTRAIT**; the port is judged in
**landscape**. Both carry both orientations — the direction is about where
each format is answered. The seam is **`eeri/spec/eeri.json`**, emitted by
`node eeri/tools/spec.mjs` from the modules the game itself reads: the
reach budget, every enemy clock, and all twelve levels compiled *including
each level's tile grid*, so the port never reimplements `parts.js`.
`test/rooms.mjs` fails if the committed spec has drifted — prose is a fine
way to say why a number changed and a terrible way to carry it. **Read
`eeri/PORT.md` before changing anything the port also has to know**, and
when a number moves, name it in `VERSIONS.md`. A design change lands here
first and reaches the port through a spec bump.

A Mario 3 / Yoshi-shaped platformer for a six-year-old: Eeri is the owner's
own kid, on a worksite of Tonka × Cat machines he can climb into. On foot is
the game (run, jump, stomp, climb); machines are short ride sequences. Three
levels of a planned twelve, four worlds of three.

**READ IN THIS ORDER BEFORE TOUCHING ANYTHING.** More than one agent works
this project at once, so the docs are the coordination and skipping them is
how work gets deleted:

1. **`eeri/PHASING.md`** — newest owner direction (2026-08-14) and it
   **supersedes the others where they disagree**. Holds the three things
   canon does not: the **80/20 reference ratio** (Yoshi's Crafted World 80,
   Tropical Freeze 20 — the *default* answer to any look question is Crafted
   World), the **tool-reality table** (what Nano Banana and Meshy can
   actually do; routing rule: *legs → Meshy rig · wheels/tracks → sliced
   nodes · deformation → code*), and the **phase gates** — no agent starts
   Phase N+1 while a Phase N item in its own lane is open.
2. `eeri/DESIGN.md` — what the game does, and §6 is the art pipeline's
   asset queue. §8 is the ordered plan.
3. `eeri/ART_BRIEF.md` — the look, and **`/ART_PIPELINE.md`** for how an
   asset is actually MADE: concept → mesh → rig → animate → integrate, the
   credit costs, and a trap index of everything that has shipped broken.
   Its two standing rules — **a Meshy feature is always the primary
   choice**, and **anything to be rigged is concepted in a T-POSE** —
   decide most art questions before they are asked. `/ART_TARGET.md` is
   the quality bar, with an acceptance test per rung.
4. `eeri/assets/README.md` + `assets/manifest.json` — the seam: node and
   clip contracts, layer rects and PNG sizes.
5. `eeri/VERSIONS.md` — what shipped and, more usefully, the traps.

**LANES — who owns which files.** Two agents editing one module is how two
lineages start. Stay in your lane; if you must cross it, say so in the
commit message.

| lane | owns |
|---|---|
| **Art** | `assets/**`, `art-src/**`, `js/craft.js`, `js/layers.js` paintings, `PAL` colour values, `ASSET_PLAN.md` |
| **Design/Level** | `js/rooms.js`, `js/parts.js`, `js/level.js`, `js/kid.js`, `js/input.js`, `js/robots.js`, `js/flag.js`, `test/**`, `DESIGN.md` |
| **Shared — coordinate first** | `js/main.js`, `js/assets.js`, `js/palette.js` (structure), `assets/manifest.json`, `index.html` |

**BRANCH RULE, and it is the one that has already cost this project twice:**

- **`main` is the only place to author.** `gh-pages` is a **deploy target,
  not a workspace**. Editing Eeri directly on `gh-pages` starts a lineage
  with no common ancestor to `main` — `git merge-base` returns *nothing* —
  and then neither tree can be merged into the other without hand work.
  This has happened **three** times: between two `claude/*` branches, then
  between `main` and `gh-pages`, then again with
  `claude/eeri-platformer-levels-dtfh0x`. All three are now joined into
  `main` (v12 and v14) — **`main` is the one tree, and it is ahead of every
  other branch.** Start from it.
- **Before any Eeri work: `git fetch origin` and check `git merge-base`
  against `origin/main`.** If it returns nothing, you are on a fourth
  lineage — stop and reconcile before writing anything. Code from whichever
  lineage is ahead *per file*, art re-judged against `PHASING.md` §0.1 no
  matter who shipped it.
- **`--allow-unrelated-histories` is not the tool.** It was tried: the
  Eeri branches descend from `gh-pages`, so merging one drags the whole
  deployed site — toko-drop, toko, voxel — into `main`. Scope the join to
  `eeri/js`, `eeri/test`, `index.html` and the manifest, and keep `main`'s
  docs whole.
- **Merge by KIND, and against the content ancestor.** There is no git
  ancestor, but each lineage's `VERSIONS.md` names where it forked, and
  that commit's tree usually *is* a real ancestor in content — check with
  a byte comparison on a file neither side touched. Then a genuine
  three-way `git merge-file` does the work instead of you picking files by
  hand; both v12 and v14 were done that way and the conflicts were mostly
  single import lines.
- **Version numbers do not detect this.** Both lineages independently
  reached "v11" and `hub/versions.json` said `v: 11` on each, so nothing
  looked wrong. It happened again at v13. **Never reuse a version number:
  fetch and read the other lineage's `VERSIONS.md` before writing a new
  heading.**
- **Versions are DECIMAL from v15** (2026-08-14): `vMAJOR.MINOR`, the
  integer a milestone and the decimal an increment on it. Burning a whole
  integer on ordinary work is what made the collisions above so easy.
  **`?v=` module tokens stay integers** — they are cache-busters tracking
  module-graph churn, not releases, and the two numbers are deliberately
  different. `scripts/versions.mjs` emits both a label (`"15.1"`) and a
  sort key (`15001`) because one number cannot do both jobs: a label
  cannot be compared (`'15.10' < '15.9'` lexically) and a float cannot be
  displayed (`15.0` prints as `15`).
- Deploying is a copy onto `gh-pages` limited to `eeri/` plus
  `hub/games.js` and `hub/versions.json`. It omits `test/` and `art-src/`
  (that branch ships docs, not test dirs). **Deploys never merge.**

**SIX GATES, all of which must be green before a deploy:**

```
node eeri/test/rooms.mjs                                 # the room prover
node eeri/test/fx-smoke.mjs                              # the FX spec, pool, inference
node eeri/test/dev-menu.mjs                              # the dev pack's contract
NODE_PATH=$(npm root -g) node eeri/test/smoke.cjs        # the game
NODE_PATH=$(npm root -g) node eeri/test/playthrough.cjs  # a bot finishes every level
NODE_PATH=$(npm root -g) node test/hub-smoke.cjs         # the cabinet
```

The two `.mjs` ones run in **bare node** — no browser, no GPU, no audio
device — which is why they are fast enough to run on every edit.

`rooms.mjs` proves a room's *geometry*; `playthrough.cjs` proves it is
*playable* — it exists because the prover passed a level nobody could
finish. The playthrough also measures **cost** (how often a level takes the
ride away), because a tireless bot will beat a level a child would put down.
`dev-menu.mjs` catches the one break nothing else can: the dev/FX pack reads
debug hooks that **nothing in the game depends on**, so renaming one breaks
the pack and no other test fails — the menu just quietly shows dashes while
the effects quietly stop.

**And one thing that is NOT a gate.** `node eeri/test/report.mjs` is the
level report card: one line per level — asks per ten tiles, worst dead-air
run, learned-run seconds, share not spent riding, how many DISTINCT things
the level asks for, and how many of those the game has not said before. It
never fails a build, because its job is the one the six gates cannot do:
telling **dull** from **broken**. A level is called `CUT` only when it is
thin AND says nothing new (a teaching level is quiet on purpose and is
exempt), which is what makes the owner's policy — *"we can always make more
levels and skip some if they are not usable"* — something you read rather
than argue about. Its first run named four back-half levels and the reason:
worlds 3 and 4 were quiet by **forgetting** — the skitter appeared in level
1 and never again, water was taught in world 2 and never asked for after
level 6. Run it before writing a level and before cutting one.

**The game speaks fi / en / ja** (`js/lang.js`) — house convention, and it
had none until v15.1, so the Finnish six-year-old it is built for read it in
English. English is the **per-key** fallback. `js/intro.js` is the title
screen (the owner's line: *seikkailee työkoneiden ja robottien maailmassa*),
shown before the scene builds and awaited after it; **`?skip` walks past it**
and every gate uses that. `js/glyphs.js` draws the button faces as inline
SVG — one set for a 13px hint line and a 62px touch button, and **no key
caps or mouse icons, ever** (§6.4).

**The dev / FX pack is peripheral by design** (`CLAUDE_HANDOFF.md`,
`EERI_DEV_PACK.md`, `eeri/dev/README.md`). `eeri/dev.html` **frames**
`index.html` rather than copying it, so the thing being tuned is the thing
that ships. Effects fire from **polling** `window.__eeri` and reading events
out of state differences, so there are zero hooks in `main.js`.
`js/fx.js` and `js/audio-fx.js` **inject** three.js and WebAudio instead of
importing them — that is what makes `fx-smoke.mjs` runnable in bare node,
and `dev-menu.mjs` fails if anyone adds a top-level `import * as THREE`.
Sound is **synthesised, never sampled**; a binary audio file under
`assets/audio/` fails the gate on purpose.

**Traps worth knowing before you spend a day on one** (all in `VERSIONS.md`):
one `?v=` token per module or the browser instantiates it twice and the
module's state splits — that silently unplugged 2.7 MB of layer art, twice;
a ride-ending hazard may never stand between a machine and its job; the
skinned rig is modelled facing +z and `FACE_TURN` already does the +z→+x
turn, so any extra yaw points him at the camera.

### Toko Drop (`toko-drop/`)

**THE MAIN PROJECT (owner's call, 2026-08).** Attention goes here first; Hyper Dagger
is second; everything else is maintenance unless the owner says otherwise. The owner's
diagnosis, recorded so sessions stop repeating the pattern: most games in this repo are
stuck at their initial prototype look and feel — every game got one intense burst that
produced a working prototype and never a second one. The way out is the method that
worked on the cover art: a reference from the owner, then render → LOOK → name what is
wrong → redo, discarding drafts freely — applied to one system at a time against
captured MOTION (`scripts/enemy-loop.mjs` records GIF loops from the real game code),
not against stills or state assertions, because the smoke gates certify *works* and
prototype-feel lives entirely in the part they cannot see.

Browser twin-stick swarm-survival game built with Three.js and ES modules, with
no build step. The current live implementation is the canonical gameplay
reference; the old UE5 notes no longer describe this repository.

- **`js/tuning.js` is the single source of truth for enemy look and feel.**
  Constants covered by `TUNING` must be read from it rather than duplicated in
  `enemy.js` or `main.js`.
- `enemy-lab.html` is the standalone visual reference. When a written brief and
  the lab disagree, the lab wins.
- `js/enemy.js` owns enemy types, behaviours, goo shaders and gel geometry.
- `js/main.js` owns orchestration: the game loop, waves, collisions, HUD and
  title/pause/death screens.
- `js/bullet.js`, `js/player.js`, `js/input.js`, `js/audio.js`, `js/lang.js`,
  `js/designer.js` and `js/retro.js` hold the major supporting systems.
- `TOKO_DROP_ROADMAP.md` is forward planning, `GDD.md` contains design truths,
  and `VERSIONS.md` records shipped changes. `RUSH_DESIGN.md` is the full
  design reference for RUSH MODE — mechanics as shipped, timed levels, and
  the S/A/B/C tier system.

**Release and visual-validation discipline:**

- Run `scripts/smoke.sh` for the main game gate. If a change affects modes or
  `inCabinet()`, also run `scripts/cabinets.sh`; it boots and plays all six
  cabinets and checks for mode leaks, retro-pass failures and page errors.
- `scripts/enemy-loop.mjs` records short looping GIFs from the real game code.
  Use it for movement and readability questions instead of hand-building a
  separate capture harness. Scenarios live in the script's `SCENARIOS` map.
  Stage captures in a throwaway copy of `toko-drop/`; test-only harness code
  must never reach the shipped tree. Do not use Playwright's `networkidle`
  wait because the service worker keeps the network active. SwiftShader takes
  roughly 1.5 seconds per screenshot, so run longer loops in the background.
  Keep capture-only dependencies such as `gifenc` and `pngjs` in scratch and
  expose them with `NODE_PATH` rather than vendoring them into the game.
- Every playable-project release must update its `hub/games.js` title/tagline,
  controls and status/note where relevant, plus `hub/versions.json`; bump every
  affected hub-module and worker cache token. Deploy the build
  and catalogue copy together to `gh-pages`, verify both the hub entry and live game
  actually load and play, then report the hub link and version. A merge alone is not
  a playable release.
- Every Toko Drop game change needs a new top entry in `VERSIONS.md` and matching
  cache tokens. `scripts/bump-version.sh <N>` performs the coordinated bump.
- Install the version guard with
  `cp scripts/pre-commit .git/hooks/pre-commit`. Never skip hooks with
  `--no-verify`, and never force-push a default or production branch.
- The live site remains on `gh-pages` until the source-of-truth migration is
  completed. Reconciliation branches must not deploy or force-push production.
- New resource paths need versioned URLs from their first release because the
  Pages CDN may temporarily cache a pre-deployment 404.

**Current production workflow (until the migration is complete):**

- Toko Drop changes go through a pull request and squash merge into
  `gh-pages`. After the merge, `scripts/release.sh` force-resyncs the working
  branch to `origin/gh-pages`; it discards unmerged commits on that working
  branch, so preserve or merge them before running it.
- Other games may be pushed directly to `gh-pages` only when the commit is
  limited to that game's directory. Concurrent agents must resync after those
  pushes and account for superseded deployment runs.
- After every production push, verify that the **pages build and deployment**
  Actions run—not merely the commit status—concludes `success`. A failed or
  superseded deployment can otherwise look exactly like a broken site.

**Godot sibling (`mbace1/toko-drop-godot`) — a separate repo, split the other
way round from Eeri's.** Eeri's port follows this repo on everything; Toko
Drop's split is by *discipline*, not by build: **this build (Three.js) leads
gameplay, modes and mechanics; the Godot build pushes graphics and physics**
(real engine-level SSS via `SSS_STRENGTH`/`SSS_TRANSMITTANCE_*`, verlet-rope
tentacle physics, GPU particles) that this renderer cannot reach — owner
direction, verbatim in the Godot repo's `CLAUDE.md`: *"We should aim the push
of graphics and physics here on Godot. Otherwise follow the lead of the JS
version."* Consequences that follow from that split:

- **A feature is designed once, here, then proposed to the port — never the
  reverse.** Rush mode is the example: it shipped here first (`v224`/`v225`),
  and the Godot repo's own Rush research fed back into `RUSH_DESIGN.md`
  rather than the port inventing its own mode.
- `toko-drop/GODOT_PORT.md` is a one-time material/shader dispatch brief
  (mirrored into the Godot repo's `PORT_BRIEF.md`) — it is not a living
  status doc. The Godot repo's own `PORT_STATUS.md` is the living
  mode-parity table; check it there, not here, for what the port currently
  has.
- Root **`QUEUE.md`** is the cross-repo work queue — items destined for
  either repo, or both, in one reviewable list. `RUSH_DESIGN.md` is the
  worked example of "designed once, here": the shipped mechanics plus the
  timed-level and S/A/B/C tier system, reconciled against the Godot repo's
  now-superseded tier/leg research.
- **CHALLENGES — archived, owner's call, 2026-08-28.** The Godot repo's
  `design/CAMPAIGN_LEVELS.md` designed a stage-select, rule-variant mode
  (Geometry Wars' Pacifism/King/Sequence shape) on the port side rather than
  proposing it upstream first — the one leadership-split violation this
  project had. It was never built, either side. Rather than migrate it here
  after the fact or leave it as an open question, it's shelved: no JS build,
  no further Godot build-out, the design doc stays as a record rather than
  being deleted. Same shape as `sudsjack/`'s "SET DOWN" — nobody resumes it
  without the owner asking in their own words. Tracked as `QUEUE.md` `Q-028`.

## Repository Structure

```
eeri/           # Eeri — the platformer. MULTI-AGENT: read PHASING.md before anything
  PHASING.md    # NEWEST owner direction — supersedes the rest where they disagree
  DESIGN.md     # what the game does; §6 is the art queue, §8 the ordered plan
  ART_BRIEF.md  # the look: Crafted World 80 / Tropical Freeze 20
  VERSIONS.md   # what shipped, and the traps
  vendor/       # three.js r167 + GLTFLoader, local — not the CDN
  assets/
    README.md   # THE SEAM: node/clip contracts, layer rects, PNG sizes
    manifest.json # every model + layer: "placeholder" (code-built) or "live" (file)
    2d/ 3d/     # the shipped art
  dev.html      # the dev/FX entry — a same-origin FRAME around index.html
  dev/
    dev-menu.js # the panel: level jumps, fire-an-effect, switches, live state
    dev-menu.css README.md
  js/
    main.js     # scene, loop, HUD, states, the ride handoff        (SHARED)
    assets.js   # the manifest reader; placeholder ⇄ live           (SHARED)
    palette.js  # PAL + the craft materials                         (SHARED)
    lang.js     # fi / en / ja, English as the per-KEY fallback     (SHARED)
    intro.js    # the title screen; ?skip walks past it
    glyphs.js   # the button faces, drawn as SVG — no key caps ever  (Art)
    fx.js       # visual spec + particle pool + event inference (three INJECTED)
    audio-fx.js # the voice table + synthesised kit (never sampled)
    layers.js   # the cutout diorama: LAYER_RECTS × PPU at real z    (Art)
    rooms.js    # the twelve levels, laid out in parts              (Design/Level)
    parts.js    # the room compiler + REACH, the reach budget       (Design/Level)
    level.js    # tile collision, ladders, the compiled room        (Design/Level)
    kid.js      # Eeri: run/jump/stomp/climb/ride, and the facing   (Design/Level)
    input.js    # keys / pad / on-screen glyph controls — pad-first (Design/Level)
    robots.js   # the small enemies; stomp response lives here      (Design/Level)
    flag.js     # the three-phase building flag, finished by running past
    excavator.js crane.js pieces.js hazards.js camera.js audio.js
  test/
    rooms.mjs      # the room prover — geometry against REACH
    smoke.cjs      # the game: boot, assets fetched, one token per module
    playthrough.cjs# a bot must FINISH every level, and it measures COST
    fx-smoke.mjs   # the FX spec, pool and inference — bare node
    dev-menu.mjs   # the dev pack's contract with the game — bare node
    report.mjs     # the level report card — not a gate; tells dull from broken
slaykallio/     # Slay Kallio — the deckbuilder. Read GDD.md first
  GDD.md        # the design authority: the look, both formats, where synergy lives
  VERSIONS.md
  vendor/       # three.js r167, local — not the CDN
  js/
    data.js     # every card, character, friend, enemy, encounter — both themes
    engine.js   # THE RULES: no DOM, no three.js, no clock, seeded; adds then mults
    puppet.js   # the gritty cutout, its tin or cardboard base, and the 3D topple
    cardart.js  # a painted picture for every card, cached per picture and accent
    scene.js    # the plank bridge, and one camera rule for two formats
    bg.js       # the photographic park, the tilt-shift, and the photo/stereo seam
    main.js     # boot, HUD, and the replay that acts the engine's log out
    audio.js    # synthesised kit, every voice through one master gain
  bg/
    plate.jpg   # the backdrop photograph — the Karhupuisto bear; swap the file, no code
    README.md   # what makes a plate: the middle is what the fight stands in front of
  test/
    core.mjs    # bare node: exact numbers, English-only, and a bot over 160 runs
    smoke.cjs   # a browser: puppets, the topple, the staging rules, the plate, both formats
flowsnow/       # Flowsnow — snowboarding: Journey's look, Shredders' hands, simulated snow
  VERSIONS.md
  vendor/       # three.js r167, local — not the CDN
  js/
    terrain.js  # TWO SURFACES: base + depth = height; the gully, kickers, monoliths
    snowpack.js # THE DELTA the board writes into depth — conserving, behind the board
    camera.js   # THE SEAT — pure, so the gate can ask where it would be; the glance
    physics.js  # THE BOARD: heading vs velocity, and the sink it rides at in the pack
    particles.js# THE SNOW: a 5,000-flake pool that collides with the terrain function
    snowmat.js  # the look: a sun terminator over a wrapped sky term, a skin, ridgelines
    figure.js   # the robed traveller, and a scarf on a verlet chain
    world.js    # the tile ring that follows the rider, the track, the contact shadow
    palette.js  # the hour: every colour on screen asks hour(p) as the run descends
    main.js     # boot, the loop, the camera, the HUD — the only file that touches the DOM
    input.js audio.js lang.js
  test/
    core.mjs    # bare node: the terrain, the board model, the snow, the tokens
    smoke.cjs   # a browser: the INTERFACE — a tap starts a ride, the HUD, the recap
    playthrough.cjs # a browser: the MOUNTAIN — all 2,400 m of it, ridden and timed
  TWO.md        # the 2.0 design, for the owner to approve, change or drop
  two/          # its slice, 1,170 m: unlinked, own index.html, js/ and test/
sudz/           # Suds Jack — active Horizon Mesh canvas score attack
  game.js       #   lanes, terrain, director, collisions, score and render
  test/core.mjs #   bare-Node core-loop gate
sudsjack/       # Suds Jack — earlier tube-collection rebuild, SET DOWN
  index.html    #   deployed unlisted; the arcade points at sudz/
  VERSIONS.md
  vendor/       # three.js r167, local — not the CDN
  js/
    tube.js     # the channel: (lane, depth) → world, and the five shapes
    player.js   # the claw on the floor; the dive, and the lane-lock that pays for it
    things.js   # risers: bubbles (one lit) and grime (steps toward you); pops
    main.js     # scene, render stack, director, scoring, levels, HUD, states
    input.js    # keys / pad / drag-the-rim touch, all feeding three getters
    audio.js    # synth kit: pop, lit, miss, dive, hit, level, and a two-note bed
    palette.js  # soap: everything you want is cold and blooms, everything else is warm
  test/
    smoke.cjs   # 25 checks, driven off game state rather than the clock
turf/           # TURF — grid tactics, past Milestone 1. Read GDD.md first
  GDD.md        # the owner's composite design doc
  MST_PARITY.md # ordered distance to Metal Slug Tactics, and what is OUT of scope
  PRODUCTION_PIPELINE.md # asset/data pipeline the GDD's assumptions were resolved against
  VERSIONS.md
  data/         # units/weapons/enemies/encounters/hazards/trinkets/abilities (six skill lines)
  js/
    grid.js     # the board: coords, BFS move range, LOS, cover, and firing-tile scoring
    combat.js   # THE ONE SYSTEM: resolve (the log is the effect list), preview, the rival brain, the telegraph, the phase
    render.js   # iso projection + canvas paint, upscaled pixelated (dropcabal's trick)
    input.js    # pointer/keyboard/pad — three methods, one decision path
    momentum.js # the movement economy: bank it by moving, spend it on the swing
    ammo.js     # magazines; a leaf module (grid.js reads it, and it predates the v39 merge of ai.js into combat.js)
    abilities.js# the skill LINES: catalogue, loadouts, weapon gates, flanking — pure
    autoplay.js # the AUTO switch — v24's tactical bot, not a new one
    camera.js   # phone zoom floor, drag-to-pan, follow the acting unit
    anim.js     # the feel layer: log-driven tweens, hit flash, damage numbers, the only rAF
    audio.js    # synthesised kit, every voice through one master gain so mute really mutes
    playlog.js  # what a PERSON did: hesitation, what went unused, lethal misreads, where they STOPPED
    mstcut.js   # the MST cut: pixel grid, hard outline, flat bands; flattenImage + mstProblems — pure
    mstart.js   # plate -> hand-authored pixel sprite; listed ones replace the cut
    platecut.js # the plate cut, in a module Worker so a phone never freezes on it
    impact.js   # what a blow FEELS like: tier by SHARE of maxHp, trauma, punch, hitstop, SFX layers — pure
    main.js     # boot, HUD, the enemy-phase pacing loop — the only DOM-touching file
    palette.js  # Nordic rain-and-sodium, deliberately desaturated next to the arcade's neon
  art-src/
    sprites/    # THE RUNTIME ART — units.json points here; a deploy must carry it
    backgrounds/# per-encounter photo behind the transparent grid
    reference/  # 20MB of source material — deliberately NOT deployed
  tools/
    spritecheck.py   # sprite QA, thresholds calibrated against the real cast set
    render-frames.mjs# frames from a rigged GLB at the board's own iso projection (Meshy path)
  test/
    smoke.mjs   # bare-node, 177 checks: data, grid, turn economy, combat, hazards,
                #   trinkets, AI behaviours, momentum, abilities, overwatch,
                #   the forecast, ammo/reload, both new loss conditions, and a
                #   bot playthrough of every encounter
    balance.mjs # is each encounter WINNABLE — the question smoke.mjs cannot ask
    impact.cjs  # a browser: the grid stays on the yard under a punch (vs a control), and
                #   the impact returns to exactly nothing rather than editing the zoom
index.html      # the arcade: every game on one page, Play + Feedback each
hub/
  games.js      # the catalogue — one entry per playable thing (path, accent, art, inRepo)
  art.js        # a 128×72 pixel marquee per game, drawn in code (no image assets)
  feedback.js   # SHEET_ENDPOINT (no-cors) → Formspree → local archive + retried outbox
  hub.js        # renders the cabinets, runs the feedback panel (modal, focus, Esc)
  hub.css       # the dark room; AA contrast + 44px controls are load-bearing here
test/
  hub-smoke.cjs # headless checks over the hub
kindling/       # Kindling — the cabinet, the art canon, the docs. NOT the source:
                #   that is mbace1/Kindling, built with `npm run build:hub`
  index.html    # built output — do not hand-edit; a deploy replaces it
  assets/ art/ sw.js hub-shell.js favicon.svg og.jpg x-banner.jpg
  VERSIONS.md   # copied in BY the build, so the number cannot drift from the bytes
  BETTERMENT_OWNER_DIRECTION.md  # newest design authority
  BETTERMENT_GDD.md BETTERMENT_DESIGN.md BETTERMENT_GDD_AMENDMENT_KINDLING.md
  ART_GUIDE.md  # the arithmetic; art-src/SHEETS.md wins where they disagree
  art-src/      # THE ART CANON — sheets, requests, the pipeline, approved-hires/
    palette.js  # the art SPEC, kept after the renderer that owned it was deleted
  tools/        # the art pipeline — SHARED: cut.mjs is Piritori's too
toko/           # Toko Midori Games — the brand (face, lockups, sting, signature)
  BRAND.md      # the rules: the creed, construction notes, the two colours, do/don't
  index.html    # the brand board — every mark live, glitch lab, SVG downloads
  toko.css      # palette as CSS custom properties + the CSS-only glitch text
  js/
    palette.js  # the two colours, the sticker sheet, the type spec, VOICE
    face.js     # THE MARK — one GEO table; drawFace/Icon/Badge + svgFace/svgBadge
    lockup.js   # logotype (1- and 3-line), the lockups, sticker sheet, credit line
    surface.js  # DPR-aware smooth canvas + reduced-motion-safe rAF loop
    glitch.js   # tear, split, dropout, shuffle, scanlines, carrier, noise, hit
    util.js     # seeded RNG + pulse() (the resting blink)
    sting.js    # the ~3s sting, the face drawing itself (skippable frame one)
    chat.js     # the counter — Sierra-style conversation panel for the hub
    dialogue.js # what Toko says: the hand-written topic tree
    signature.js# sign() — the corner badge; counter:true links it to #toko
    masthead.js # the animated lockup for the arcade hub
    board.js    # wires toko/index.html out of the shipping modules
  test/
    brand.cjs   # Playwright gate: geometry, two-colour ink, SVG, sting, signed games
toko-drop/
  index.html
  js/
    main.js     # Three.js scene, game loop, collision, wave management
    input.js    # Virtual joystick (touch) + WASD/mouse fallback
    player.js   # Player movement, dash mechanic, firing
    enemy.js    # Enemy class — 4 bullet-hell patterns, each with distinct color
    bullet.js   # Object-pooled bullets (300 cap, shared pool for all bullets)
powder/         # Powder — hover SIM racer, open flatlands cut by a canyon, surreal
  index.html    # telemetry cluster HUD
  ref/          # the reference plates the craft design is held against
  art/          # six of them, downscaled, for the menu and results
  pipeline/     # README.md = the Blender contract; powder_blender.py = setup/validate/export
  models/       # manifest.json (empty in prod) + reference/ = the kit exported as .glb
  js/
    main.js     # scene, shadow/bloom/grade stack, race loop, camera rig, HUD
    palette.js  # the whole colour scheme + the two light directions
    terrain.js  # height(x,z), the rift and its BREACHES, streamed tile grid
    vehicle.js  # THE SIM: four sprung hover pads, turbine spool, slip-limited grip
    craft.js    # THE MODEL SHOP: PMREM chrome, engine bay, merged per material — kit OR .glb
    models.js   # the pipeline's door: loads, VALIDATES and registers .glb ships/landmarks
    haze.js     # heat-haze refraction: copies the frame, bends it behind the exhaust
    flare.js    # the sun's lens flare (three's addon, canvas textures)
    props.js    # monoliths, arches, floating rock — and bakeProps, one mesh a tile
    route.js    # gates, alternating rift floor and flats, aligned to the breaches
    dust.js     # one pooled particle class, configured as plume / spindrift / sparks
    input.js    # twin sticks: steer+throttle, and pan+WEIGHT / keyboard / gamepad
    audio.js    # WebAudio turbine stack driven by N1, wind, surface roar
    sky.js      # gradient dome, sun, the ringed body, distant mesa range
paperboy/       # Paper Route — Dawn Run (Paperboy clone, toko-drop art, new palette)
  index.html
  js/
    main.js     # Scene + render pipeline (bloom/chroma/ACES/IBL), loop, collisions, HUD, states
    palette.js  # Central warm-dawn colour scheme (single source of truth for all tints)
    world.js    # Route streaming (houses/hazards/pickups) + cull, paper→house resolution
    player.js   # Gel rider + low-poly bike, steer/throttle, lean, crash mercy, ghost trail
    paper.js    # Object-pooled thrown papers with arc/gravity physics + landing detection
    input.js    # Touch stick (steer/throttle) + two throw buttons; WASD/ZX keyboard fallback
    audio.js    # WebAudio bleep kit (throw/deliver/smash/pickup/crash/day-clear)
dropcabal/      # Drop Cabal — Cabal-style gallery shooter, toko-drop enemies, pixel render
  index.html
  js/
    main.js     # Scene (sunset sky/hills/checker field), pixel renderer, crosshair raycast,
                #   spawn director, tracer/orb/grenade collisions, HUD, states
    palette.js  # Suds-sunset colour scheme (sky/hills/ground/towers/player)
    enemy.js    # Toko Drop gels on depth rows: GLOBBO/YELA/SPITTOR/ORANGE/SPLITTA(+MINI)
    player.js   # Gel commando: run along strip, gun lookAt crosshair, dodge roll, mercy
    shots.js    # Pooled tracers (prev-pos segment tests), enemy orbs (lob gravity), grenades
    fx.js       # InstancedMesh debris pool + additive boom shells
    input.js    # Mouse aim/LMB fire/A-D run/Space roll/G-RMB nade; dual virtual sticks (touch)
    audio.js    # WebAudio bleep kit (fire/thock/splat/boom/pew/fanfare…)
hyperdagger/    # Hyper Dagger — FPS Devil Daggers × HYPERDEMON homage, voxel enemies
  index.html
  js/
    main.js     # Scene (grid arena, rainbow sky, afterimage/bloom/chroma), director, combat, HUD, style meter
    voxel.js    # String-art voxel models + parser, VoxelSprite (InstancedMesh), DebrisPool physics
    enemy.js    # Skull/Wraith, Brute, Totem (spawner), Serpent (chain), Spider (thief), Leviathan
    daggers.js  # Object-pooled dagger projectiles; homing steer at LV 3; segment hit tests
    gems.js     # DD-style gem drops: ballistic scatter, hover, player magnet, collect
    player.js   # First-person controller: yaw/pitch, WASD/stick strafe, jump, dash, head-bob
    input.js    # Pointer-lock mouse+WASD, gamepad (sticks/RT/A/B), or dual touch sticks; tap-vs-hold fire
    audio.js    # WebAudio synth kit (fire/hit/gib/gem/levelup/dash/roar/death + drone + intensity music)
flashprince/    # Flash Prince — cinematic platformer, Another World × Flashback × PoP
  index.html
  VERSIONS.md
  js/
    screen.js   # 320×192 polygon buffer + the pass that quantises it to 16 colours; cached()
    palette.js  # the sixteen as ROLES, six biome sets, and the continuous fade between them
    figure.js   # 13-angle poses → eleven polygons; the pose library and clip sampler
    hero.js     # the move table: scripted lengths, ledges, mantles, falls, the pistol
    enemy.js    # Sentry (spot→draw→aim→fire on the same clock you are on), Beast, Drone
    rooms.js    # fourteen 20×12 ASCII screens + the one line of text each act gets
    level.js    # tiles, collision, ledge finding, traps, and turning the grid into masses
    scenery.js  # flat polygon backdrops with overlapping biome windows; fronds, glyphs
    fx.js       # debris, shots, shake, flash
    input.js    # keys (up is also jump), gamepad, on-screen cross; direction HOLD counting
    audio.js    # one held drone tuned by biome + one envelope per event, nothing looping
```

## Toko Drop — Architecture Notes

**Entry point:** `toko-drop/js/main.js` sets up the Three.js scene, wires input/player/enemy/bullets together, and runs the game loop.

**Controls:** Virtual twin-sticks (left half / right half of screen). Right stick release triggers a **dash** with i-frames. Desktop fallback: WASD move, hold LMB + mouse to aim and fire, Space to dash.

**Enemy patterns** (all four spawn simultaneously per wave, each with a unique color):
- `Pattern.RING` — orange, radial burst of 10 bullets every 2 s
- `Pattern.SPIRAL` — purple, rotating single shot every 80 ms
- `Pattern.SPREAD` — blue, 5-bullet aimed cone every 1.5 s
- `Pattern.ALTERNATING` — green, alternates ring burst and direct aimed shot every 1.1 s

**Bullet pool:** `BulletPool` pre-allocates 300 `THREE.Mesh` instances. `spawnDir(x, z, dx, dz, isPlayer, color)` pops from pool; `recycleAt(i)` splices active array at index `i` (always iterate backwards when recycling mid-loop).

**Dash:** 0.18 s at 26 units/s, 0.9 s cooldown, invincible during dash. Direction uses last aim direction if stick was released before movement.

**Wave progression:** when all 4 enemies are dead, `spawnWave()` removes old meshes from scene and spawns fresh enemies at `0.6 × HALF` radius in a cross pattern. Wave counter displayed in UI.

## Drop Cabal (`dropcabal/`) — Architecture Notes

**Layout:** player strip at z = 8 (`PLAYER_Z`), sandbag row at z ≈ 2.8, enemy depth rows
at z −7 / −16 / −26 (`ROWS`, weighted far-heavy), destructible towers scattered z −9…−28,
invisible crosshair far wall at `AIM_WALL_Z` −32, hills/sky behind it. Camera is a
perspective cam at (playerX·0.35, 7.4, 19.5) — it trucks with the player for the Cabal
scroll, plus trauma shake.

**Aim / layered shooting:** `computeAim()` raycasts the pointer through the camera at
the ground plane; misses (or hits behind the wall) fall back to the z −32 wall plane.
Tracers spawn at the gun tip toward the aim point (+jitter) at 90 u/s and keep `prev`
each frame; `collideTracers()` picks the LOWEST segment-param hit among tower chunks
(sphere-approximated), enemies, and enemy orbs (shootable, +20), else ground puff /
far-wall recycle — so near things really do eat shots aimed at far things.

**Enemies (`enemy.js`):** toko-drop family — GLOBBO (teal hop, aimed orb), YELA CUBE
(fast slide, quick orb), SPITTOR (red gel, gravity lob), ORANGE CUBE (3-spread), SPLITTA
(big green, splits into 2 rushing MINIs on death — minis kamikaze the player plane and
don't count toward spawn quota). Enter from a row edge, then strafe between random
targets; fire only once in `strafe` state. Debuts (non-GLOBBO) toast once per run.

**Stage flow:** quota = 14 + stage·6 kills; the director keeps ≤ min(8, 3+stage·0.8)
mains alive, interval tightening with stage. `killEnemy` → gauge; quota reached →
`stageClear()` pops stragglers, +1 bomb, bonus = stage·1000, 2.4 s banner → next stage
(fresh scenery, +1 tower per stage capped +3). Bonus towers (gold cap, 22%) give +1
grenade when fully levelled. Player: 3 lives, orb/mini hit costs one unless rolling
(0.36 s, i-frames) or in 2 s mercy flicker; grenade = 0.75 s arc to the crosshair ground
point, r 5.4 boom killing enemies/towers/orbs. Hi-score in localStorage `dropCabalHi`.
Touch is **dual virtual sticks** drawn on a full-res `#ui` canvas overlay: left stick
x = run, right stick is a **rate controller** (deflection = crosshair velocity, `AIM_PX`
1100 px/s at full tilt, integrated in `applyTouchAim`) + autofire while held; a quick
sub-250 ms / sub-12 px tap on EITHER stick = roll; idle sticks show dashed RUN/AIM
hints once touch is seen. Module imports carry `?v=2` cache-busters (paperboy
convention) so gh-pages picks up coherent versions.

**Pixel render:** `renderer.setSize(iw, 220, false)` + CSS `image-rendering: pixelated`
(canvas stretched to viewport) + scanline overlay div; `NearestFilter` on the sky /
checker `CanvasTexture`s. The sky canvas is 608×256 to match the 190×80 plane aspect so
the sun stays round. Careful iterating pools: `hitPlayer()` calls `orbs.clear()`, so the
orb-vs-player loop re-checks `i` against length; `boomAt`/mini handlers bail out when a
kill triggers `stageClear`/`gameOver` mid-loop. `window.__dc` exposes
`{enemies(), orbs, tracers, player, debug: {state, score, setStage, addNades, killAll,
start}}` for console tinkering and headless smoke tests.

## Hyper Dagger (`hyperdagger/`) — Architecture Notes

**Voxel pipeline (`voxel.js`):** `MODELS` defines enemies as string-art layers —
`layers[0]` is the bottom slice, each layer an array of rows, row 0 the *front* face
(mapped to +z so `Object3D.lookAt(player)` points the face at the player). Palette values
are hex ints, or `[r,g,b]` arrays with components > 1 for **HDR glow voxels** (eyes,
totem veins) that trip the bloom threshold while bone/body stays matte. `VoxelSprite`
bakes a model into one `InstancedMesh` (per-voxel `setColorAt`; hit-flash brightens
`material.color`, which multiplies every instance). `DebrisPool` is a single 1600-cube
`InstancedMesh`: gravity −28, floor bounce ×−0.38 with friction, Euler tumble, shrink-out
over the last 0.3 s; `burst(worldVoxels, …)` explodes a dead enemy's actual voxels
outward from their centroid plus the killing dagger's impulse.

**Combat:** hold LMB (or hold the right touch stick) = dagger stream. Weapon levels via
gems — `LEVEL_GEMS = [0,0,10,30]`, `WEAPON[lv]` sets stream rate / homing. LV 3 daggers steer toward the best target in a
~37° cone (`DaggerPool.update(dt, targets)`). Each dagger keeps `prev` position and
collisions use **segment-vs-sphere** tests so fast projectiles can't tunnel. Skulls take
knockback along the dagger direction (brutes mostly resist via lower `knock`).
Enemy → player kill test is against both torso and camera positions; totems don't kill,
they `player.pushOut(...)` as solids. Gems (`gems.js`) scatter ballistically, hover, then
magnet to the player inside 5.5 u.

**Spawn director (`main.js`):** all heavy spawns are **telegraphed** — an additive light
beam marks the spot for 0.7 s (`pending[]`), then the enemy appears. First-appearance
times are spread across the first ~150s so mechanics land one at a time rather than
piling up (each debut in `resetRun()`, each recurring cadence tightening via
`Math.max(floor, base - gameTime * rate)` in `director()`; each debut fires a one-per-run
`announce()` — big toast + `audio.stinger()`, keys in `announced{}`, the Leviathan
re-announcing on every respawn): totems (cap 6, slow orbit
drift) from t=0 every 24s tightening to 16s, exhaling skulls (global cap 46, 30% gilded
`Wraith` after 60s) at a tightening interval and pulsing an orb ring every 6s; **watchers**
(cap 3) from t=25 every 20s tightening to 12s; brutes from t=45 every 16s tightening to
10s; **thorns** from t=60 (0.9s sigil warning, lethal below `feet.y` 1.4) every 12s
tightening to 6s; **spiders** (cap 2) from t=75 every 30s tightening to 20s, laying an egg
sac every ~10s; **blinkers** (cap 3) from t=90 every 25s tightening to 14s; **serpents**
(cap 2) from t=100 every 45s tightening to 32s — every second serpent is a ghost; the
**Leviathan** from t=150, one at a time, respawning every 120s. Totem exhales roll
splitters (15%, > 45s) before crowned skulls (30%, > 60s). A `Serpent` is a controller
owning 12 `SerpentSegment` enemies (pushed into the main `enemies` array so the normal
collision loops apply); the head weaves around the player and dive-bombs every 8s,
surviving segments chain-follow at 0.95 u spacing, and each ring gibs + drops a gem
individually. Spiders skitter on the floor and eat loose gems — killing one refunds
everything it swallowed + 1. The Leviathan is a 60-HP god-head at the arena centre that
exhales skulls and every 9s drags the player toward itself for 1.8s (`player.nudge` at
7 u/s — walk or dash out); it drops 10 gems. A pairwise separation pass (skull/brute
only) keeps the swarm from collapsing into one blob.

**Death recap (`main.js`):** `killsByType` tallies kills by `e.type` (Wraith/Splitter/
MiniSkull all report `'skull'` — they never override the base type, so the breakdown
line only ever needs the handful of distinct enemy types) and `lastKiller` is
overwritten by every `playerStruck(sx, sz, killerType)` call, so on the fatal call it's
already the correct cause — no post-hoc reordering needed. `showDeath()` builds a
"felled by ___ · daggers LV_" line plus the kill breakdown, then reads/writes a
`hyperDaggerHistory` localStorage array (last 10 runs, newest first) and renders
`hist.slice(1, 9)` — skipping index 0, the run that was just pushed — as the "recent"
line, since showing the run you're already looking at the big stat line for is
redundant. TIME OUT (HYPER's clock hitting 0 in `step()`) bypasses the cause line
entirely rather than blaming a stale `lastKiller` from an earlier survived hit.

**Modes:** menu-button toggle, persisted in `localStorage` (`hyperDaggerMode`). PURE =
one-touch death (DD). HYPER = HYPERDEMON rules: `lifeT` drains in real time (start 30,
cap 60), kills add `e.score` seconds, an enemy touch costs 10 + `player.nudge`
knockback + 1.2 s `mercyT` i-frames, and 0 → `die(true)` = TIME OUT. Hi-scores are
per-mode (`hyperDaggerHi` / `hyperDaggerHiHyper`).

**Input quirks:** shooting is minimalistic — the stream is automatic whenever move
input is nonzero (`getMove()` length > 0.15), and holding LMB / the look stick fires
while standing still. A sub-250 ms / sub-12 px tap on EITHER stick = jump (works
mid-air for the double jump; a second finger tapping an occupied half also jumps); a
fast ≥40 px flick within the last 150 ms before release on **either stick = dash**
along the screen-space flick direction. No on-screen buttons —
touches that start on DOM controls (`button`, `#pauseBtn`) are left alone so the pause
menu stays tappable. Pointer-lock mousemove deltas with `hypot > 400` are dropped —
some browsers emit one giant bogus delta right after locking. On desktop the pause
button can't be clicked while pointer-locked (lock routes all events to the canvas) —
Esc is the pause path there; the button exists for touch. **Gamepad** is a third path:
`input.pollGamepad()` runs once per frame in `animate()`, reading the first connected
controller and feeding the SAME `getMove`/`getLookRate`/`firing` getters as
mouse+keyboard (left stick move, right stick look-rate, RT/RB hold-fire) with A =
jump ×2 and B/LT = dash edge-detected in the poll — so nothing downstream knows a pad
is in use. Axes are deadzoned (0.18) and the move vector clamped to unit length. When
no pad is present the getters fall through to the existing mouse/keyboard/touch logic.

**Style meter (`main.js`):** a Returnal/DMC-style rank that rewards chaining. `addStyle`
adds by event (per-type kills via `STYLE_GAIN`, +4 per dash-through-orb credited once
via `o.phased`, +n on gem pickup) into `styleVal` (cap 150); `step()` bleeds it every
frame at `6 + styleVal*0.05` per second so the top tiers (`STYLE_TIERS` D→SSS) stay
fleeting and demand a continuous chain. The tier drives a HUD badge (`#style` rank +
`×mult` + fill bar, `updateStyleHud()`), folds into music intensity (0.35 weight
alongside threat count and run progress), and only **S+** rank-ups toast/flourish so
lower crossings never clobber an enemy-debut announcement. `stylePeakIdx` is the
run-end "peak rank" recap line. Debug: `__hd.debug.addStyle(n)` / `getStyle()`.

**Render / feel:** ACES tone mapping + `EffectComposer` (`RenderPass` →
`AfterimagePass` 0.72 (HYPERDEMON motion smear) → `UnrealBloomPass` 0.7/0.45/0.6 →
chromatic-aberration `ShaderPass` → `OutputPass`); smear/shake/chroma each sit behind a
pause-menu toggle. Bloom is *selective* via HDR colors (white daggers/blade/crown, red
eyes/veins/gems exceed 1.0). A **trauma** value (kills, shotgun, dash,
death) drives camera shake + the chroma amount; dash and shotgun kick the FOV. The
first-person **voxel gauntlet** is a camera child (`scene.add(camera)` required) at
z −1.05 — closer and it smears into a slab at the screen corner; its glove is
checkerboarded because unlit same-color voxels read as one flat polygon. Death = red
vignette + slow-mo debris.

**Audio (`audio.js`):** all-synth, no assets. A detuned-saw **drone** underlays every run;
over it sits an **intensity-driven music layer** — an A1 minor-pentatonic arpeggio on a
lookahead scheduler (`musicUpdate(intensity)` called each frame schedules 16th notes
~0.15 s ahead so it stays steady regardless of frame rate; falling >0.25 s behind, e.g.
after a pause, resyncs instead of bursting). Voices layer in by intensity (computed in
`step()` from live-threat count + run progress): bass always, arp > 0.25, hi-hat tick
> 0.5, lead counter-melody > 0.75. `musicStart/Stop` bracket the drone in `startGame`/
`die`; a MUSIC pause-menu toggle (`opts.music`) reconciles live via `applyOpts` →
`musicPlaying()`.

Sky is a `BackSide` sphere: greyscale band shimmer over black with one dark-red ember
glow at the horizon (`fog: false`); the floor is a `CanvasTexture` white-on-black grid
on a circle of exactly `ARENA_R` — the grid simply ends at the edge, no barrier mesh. Death/menu/pause are DOM overlays; touch sticks
are drawn on the `#canvas-ui` overlay each frame. Hi-score lives in `localStorage` under
`hyperDaggerHi`. `window.__hd` exposes `{enemies, player, debris, daggers, gems,
serpents, audio, debug}` (debug: `addGems(n)`, `spawnSerpent()`, `spawnSpider()`,
`spawnLeviathan()`, `setTime(t)` + `getSchedule()` — the raw `nextXAt` timers, for
verifying onboarding pacing / announcements without real-time simulation) for console
tinkering and
automated smoke tests.

## Paper Route (`paperboy/`) — Architecture Notes

**Coordinate system:** forward = −z (the bike auto-advances into −z); +x is right. The
road, lawns, and kerbs are long static meshes re-centred on `player.position.z` every
frame, and the road's lane texture scrolls via `roadTex.offset.y` to sell the speed —
so the world is effectively infinite without moving the geometry.

**Camera / art:** a fixed-angle `OrthographicCamera` offset by `ISO_OFF` from the bike
gives the isometric Paperboy read; the route rolls mostly *up* the screen with a slight
rightward lean. Rendering is a plain `renderer.render` (no `EffectComposer`) with
`NoToneMapping`, and every mesh is **unlit `MeshBasicMaterial`** — no lights, shadows or
fog — for a flat 2D look. House "flash" on a delivery/smash is a colour lerp toward white
(`bodyMat.color.lerp(_WHITE, k)`), since `MeshBasic` has no emissive channel; `baseColor`
is updated on delivery so the house stays green after the flash settles.

**Streaming (`world.js`):** houses (both kerbs), hazards, and pickups spawn ahead of the
bike (independent z-cursors advancing toward `playerZ - SPAWN_AHEAD`) and are culled +
disposed once well behind. Houses are randomly subscriber (~55%, mint) or not (coral).
Each house carries a delivery zone `{ zoneX, z, zoneR }` near its mailbox.

**Throw → delivery:** `paper.js` is an arc-physics pool — `throw_(x,z,side,speed)` launches
a paper with lateral velocity toward `side`, slight forward lead, and gravity. On landing
it's flagged; `main` polls `papers.freshLandings()` and calls `world.resolvePaper(p)`,
which finds the nearest same-side house within `zoneR`: subscriber → deliver (250 ×
streak), non-subscriber → window smash (100). Tuning that matters: `THROW_VX`,
`HOUSE_X`/`zoneX`, and `zoneR` jointly set the deliverable lane band — land-x ≈
playerX + THROW_VX·flightTime must fall within `zoneX ± zoneR`, so the rider delivers
from the matching lane, not dead centre.

**Crash / lives:** `world.hazardHit()` returns an overlapping live hazard; a hit calls
`player.crash()` (mercy i-frames + flicker, returns false while invincible to avoid
double-hits), costs a life, breaks the streak. 0 lives → game over → auto-restart.

**Days:** every `DAY_DIST` (130 m) increments the day, bumps `player.setBaseSpeed` and
`world.setDifficulty` (hazard density + car speed), and awards a bonus. Hi-score persists
in `localStorage` under `paperRouteHi`.

**Controls:** desktop A/D-←/→ steer, W/S throttle, Z/X (or M) throw left/right, Space
throws toward the lean side, Esc pause. Touch: left-half stick (x = steer, y = throttle)
+ on-screen ◀ ▶ throw buttons whose hit-rects live on `InputManager` and are drawn by the
HUD.
