# Toko Drop 2.0 — agent pointers

## Producer design docs

Read `[`DESIGN.md`](DESIGN.md)` before design-affecting work. Also read [`docs/ACTIVEPRODUCER.md`](docs/ACTIVEPRODUCER.md).

Items are tagged **SHIPPED** / **LOCKED-NOT-BUILT** / **PROPOSAL**. Do not decide open design questions silently — list them in the PR description or ask the producer (D-sign) / Mikael. Do not implement LOCKED-NOT-BUILT systems without a producer brief.

Playable 2.0 tree (this branch). Do not merge Drop Zero into 2.0 without a joint Mikael + producer decision.

## Sakurai skill (adopted 15 Nov 2026)

Design and review Toko Drop 2.0 using the sakurai skill (`.claude/skills/sakurai` at the repo root): apply its principles, cite the chapter, and bring design questions back to D-sign/Mikael instead of deciding quietly. The Drop-specific mapping (all **PROPOSAL** until Mikael picks) is in [`DESIGN.md`](DESIGN.md) §6. The skill is an unofficial AI summary of Sakurai's videos, not his words (see `.claude/skills/sakurai/NOTICE.md`).

## Testers: unlock and room jump (v154)

- `?unlock=all` opens every campaign room (HARD PAIN's too) and lets START AT pick any of the 9 arcade worlds.
- `?room=N` goes straight into campaign room N. N is its number on the grid (1–36) or its id, e.g. `?room=12` or `?room=undertow`. It also implies `?unlock=all`.
- Both make the page a **sandbox**. Saved progress is read but never written: grades, bests, the furthest world, the kept run, the play record and settings changes all live in memory until the page closes. The language picker is the one exception, because it writes to localStorage directly. The title shows `TEST UNLOCK · NOT SAVED`.
- `?world=N` (existing) still starts an arcade run in world N.
- `?bossphases=off` gives the v153 bosses (one rage at half health, old health) for an A/B. `?bossphases=all` also puts the three-phase bosses in the campaign boss rooms.
- Console helpers: `__toko.unlock`, `__toko.sandbox` (what the sandbox kept), `__toko.room(id)`, `__toko.bossWave()`.


## Tests and scripts (in the repo from v156)

Until v156 the gates lived only in the 2.0 source bundle; they are in `test/` and `scripts/` now, at the game's tokens. Run everything from `toko-drop-2/`:

    bash scripts/smoke.sh                                   # the gate before every commit (bare node + the browser)
    node test/<name>.mjs                                    # one bare-node suite: sim, hero, species, campaign, bossphases, follow…
    NODE_PATH=$(npm root -g) node test/smoke.mjs --quick --gl   # the browser smoke alone; --gl in a sandbox with no GPU
    NODE_PATH=$(npm root -g) node test/nographics.cjs           # a browser without WebGPU: falls back to WebGL 2, or (with neither) says so
    NODE_PATH=$(npm root -g) node test/history.cjs              # v198: HISTORY OF TWIN-STICK: every stop played through, the flow, three phones
    NODE_PATH=$(npm root -g) node test/itch.cjs                 # v168: every menu whole at itch's frame, a laptop's window and a phone both ways, in three languages; v169: and the game framed in a longer page, as on itch (~8 min)

- **`--gl`** runs every scenario on WebGL 2. Without a GPU, WebGPU fails and the browser smoke reports a black screen for every scenario. The browser smoke takes 20–40 minutes under SwiftShader; run it in the background.
- **Tokens:** a test imports `../js/x.js?v=N` at the game's own token. A test on an old token loads a second copy of the module, and two copies of a module do not share state: v156 found five suites failing for that reason alone. `scripts/bump-version.sh <N>` moves `test/` and `scripts/` with the game; `scripts/check-tokens.mjs` skips `itch/` (minified) and `tools/`.
- **The 1.x oracle:** `test/director.mjs` and `test/pickups.mjs` compare against 1.x's own source at `../toko-drop` (set `TOKO_1X` to use another tree). Without it they say "skipped" and still pass.
- **TODAY'S ROOM's calendar** (v166): `levels/daily.json` holds a room a day, chosen and measured offline by `scripts/daily-rooms.mjs` (a room with a twist is measured once a run, so nine more months took about 50 minutes; run it in the background). The file runs **2026-12-06 to 2027-12-31** (v197). Extend it well before it runs out: `node scripts/daily-rooms.mjs --from <the day after the last> --days 120 --keep` keeps the days already there and carries the 14-day and twist rules across the join. Never edit the file by hand: its lines are the bots'. Re-run it (from the next day on, with `--keep`) whenever a change moves the campaign's rooms, the sim or the bots, as `room-tiers.mjs --write` is re-run for the campaign. `test/daily.mjs` fails a gap of more than two days.
- **THE WEEK'S GAUNTLET's weeks** (v167): `levels/weekly.json` holds five rooms a week (Monday to Monday UTC), chosen and measured offline by `scripts/weekly-rooms.mjs`. Each room passes the daily room's checks, and the average bot must get through the whole chain on three hits at least half the time, both ways round; the lines are drawn from the chain's total. Run it in the background: a room with a twist is measured once per run and cached, and a chain takes about 15 s, but a week whose chains keep failing can take several minutes. The file runs **2026-11-30 to the week of 2027-12-27** (v197; as far as the days). Extend it alongside the days: `node scripts/weekly-rooms.mjs --from <the Monday after the last> --weeks 18 --keep`. Never edit the file by hand. `test/daily.mjs` fails a missing week, or weeks that stop before the days do. `scripts/room-play.mjs` holds what the two generators share (the bot's room play, the pool, the bands, the twists, the lines and the strategy check), so a change there moves both calendars: re-run both.
- **Boss phases:** `test/lib/boss.mjs` turns `BOSS_PHASES` off, because the species specs test the v153 single rage. `test/bossphases.mjs` tests the phases themselves.
- `scripts/pre-commit` is written for 2.0 as a repo of its own (it reads paths from the root and compares with `origin/main`). Do not install it in Suds-Jack; it belongs to the planned `mbace1/toko-drop` source repo.

## The itch.io upload

- **What to make:** ONE file, `tokodropv<N>.html`, where `<N>` is the version: `tokodropv155.html`, then `tokodropv156.html` and so on. Only the number changes. Owner, 18 Nov 2026: "Just .html for now". v155 went up this way and "It works well". Do not make a zip unless the owner asks.
- **What it is:** the whole game in one page. It contains `js/` bundled, three.js, and every `levels/*.json`, so itch needs no other file.
- **Building it:** run `tools/itch-html.cjs`. It needs esbuild, which is not vendored, so install it somewhere scratch:

      npm i --prefix /tmp/esb esbuild@0.24.2
      NODE_PATH=/tmp/esb/node_modules node toko-drop-2/tools/itch-html.cjs
      # → toko-drop-2/tokodropv<N>.html

  It rewrites two lines in the bundle only, never in the game's own files. main.js's level `fetch` reads the room from the page instead. record.js's version read from its `?v=` URL becomes the number itself. If either line changes shape, the tool stops and says so instead of building a broken file.
- **When (owner, 18 Dec 2026: "Only ship itch.io every 10 or 20 versions"):** not every release. The file is rebuilt every 10 or 20 versions; between builds `itch/` keeps the last file and its README says which version that is. Every version still goes to the live site, `main` and `mbace1/Sharez` (DESIGN.md decision log, 18 Dec).
- **Where it lives:** move the file into `itch/` and commit it, replacing the previous version's `.html` (only the current one is kept). `itch/` is the kit: the `.html`, `cover.png` and `screenshots/`, with a README. It goes to `gh-pages`, then back to `main`, like any change here, so the producer (and anyone) finds it at `toko-drop-2/itch/` in the repo or at https://mbace1.github.io/Suds-Jack/toko-drop-2/itch/. The game never loads anything from `itch/`.
- **Screenshots (v197):** `scripts/itch-stills.cjs` takes them with the bot playing, 1920 × 1080: two jellies being cut first, then the nine worlds, a boss room and a cleared room's grade (owner, 23 Dec: juicy gels first, clean arcade action second). It takes several pictures a shot; choose one by looking and save it as JPEG (quality 88) in `itch/screenshots/`, numbered in the page's order. (`scripts/itch-shots.mjs` is the older way, from a zip, with nobody playing.)
- **The trailer and the GIFs (v197):** `scripts/itch-film.cjs` films the shots, `scripts/itch-cut.cjs` joins them with the music and the sounds and ends on "Toko". The GIFs are cut from the same frames with ffmpeg: 560 px, 10 to 15 fps, 80 to 128 colours, under 3 MB each. The trailer is handed to the owner and not committed (about 16 MB). The frames take about 25 minutes in a sandbox with no GPU: run it in the background.
- **Before handing it over:** put the file alone in an empty folder, serve that folder and open the page. Check three things:
  - it makes no request besides the page itself
  - the HUD reads `2.0 · v<N>`
  - a campaign room starts: `__toko.room(Object.keys(__TOKO_LEVELS)[0])`
  
  In a sandbox with no GPU the screen stays black (WebGPU `createBuffer` errors). The file and the zip both do that there, so judge it by those three checks, not by the picture.
- **Upload settings** (owner, 18 Nov): HTML, "This file will be played in the browser", 960 × 540, Mobile friendly on, Fullscreen button on, free with donations ("$0 or donate"), release status In development. See DESIGN.md §5.
- **The zip, if it is ever asked for again:** name it `tokodropv<N>.zip`. Put `index.html` first, at the top level and not in a folder; itch refuses the zip otherwise. Add `js/`, `vendor/` and `levels/`:

      zip -q -X -D tokodropv$N.zip index.html && zip -q -r -X -D tokodropv$N.zip js vendor levels
