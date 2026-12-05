# Radio Free Helsinki — dead air (DESIGN)

*The narrative layer, designed from the owner's answers of 2026-10-13. The decided table is the owner's; everything else is a proposal until they sign it off.*

## Built in v74

- **The stop.** One more post past the sign-off, `#dead-air`, `--.--` on the dial. Built like the sign-off (a static panel and a lower third), so every existing `signoff` check already skips it.
- **The handler.** Toko's four opening lines and a progress line, quiet register, fi/en/ja. No parser yet (that is `toko/js/chat.js`, phase 2).
- **Three drops**, chosen because their cabinets really write a best to disk: Hyper Dagger (`hyperDaggerHi`, survive 60 s), Toko Drop (`tokoDropHi`, 25,000), Drop Cabal (`dropCabalHi`, 15,000). **The lines are provisional** — tune them from real runs. Flash Prince was the obvious fourth and is out: the catalogue still names `flashPrinceBest`, but the live build no longer writes it.
- **Three secrets**: *I · Night shift, Pasila* (piece), *FILE · Warehouse of Thought Oy* (file — the operator, the town and the job figures come from the 2026-09-24 bulletin), *II · The second frequency* (piece). A dug secret stays dug.
- **The card**: 1080×1920 PNG of the dug secret, drawn in code.
- **`GATE`** in `js/deadair.js`: `false` (open). On, dead air needs a typed key; the weekly-code scheme is not built yet.
- Gates: `test/smoke.cjs` plants a best past one line and below another and asserts exactly one secret digs up; fi and ja are checked for leftover English.

## Ink — the handler talks back (v74, owner 2026-12-01: *"start with Ink for dead air"*)

The handler is a conversation now, written in **Ink** (inkle's narrative language, MIT, the one *80 Days* and *Heaven's Vault* were written in) and played by **inkjs 2.3.2**.

- **Where the words live.** `ink/handler.en.ink` is the source; `handler.fi.ink` and `handler.ja.ink` follow it knot for knot and choice for choice (both drafts, needing a native read). Edit the `.ink`, then `node radiofree/tools/ink.mjs` compiles them to `js/ink/handler.<lang>.js`. Nobody edits those.
- **What it does.** The opening lines are the old ones. Then the listener has things to say: *Who are you?*, *Why hide things in games?*, one question per **dug** secret, and a goodbye. Questions are used once. The page sets five variables before the story starts (`dug`, `total`, one per secret) and the story decides what there is to ask about. Adding a drop means adding its `VAR` and its `* {secret} [...]` choice in all three files.
- **No build step, no install.** The runtime is vendored (`vendor/ink-2.3.2.mjs`, 128 KB) and loaded only when dead air is painted. The compiler is vendored for the tool alone (`tools/vendor/ink-full-2.3.2.mjs`, 250 KB) and never reaches a listener. A compiled story is a JS module, not a JSON fetch, so it rides the same `?v=` token as everything else.
- **It may do nothing.** If the runtime or the story fails to load, the static lines in `js/deadair.js` `COPY` are the handler, exactly as in the first v74 build. It is **not precached** (the gate keeps `vendor/` out of the offline shell), so the first offline visit gets the scripted handler; once loaded online the worker keeps it.
- **Gates.** `node radiofree/test/ink.mjs` (bare node, 7 checks): the compiled modules match the sources; every language walked down every choice path under all 8 combinations of dug secrets (24 walks) reaches the end with no error and no unfilled `{var}`; fi and ja offer exactly the choices en does, everywhere (checked against a control: deleting one ja choice fails it); and a secret's question appears only once it is dug. `test/smoke.cjs` adds three browser checks: four things to say with one secret dug, asking about it answers and removes the question, goodbye ends it.
- **Why Ink and not `toko/js/chat.js`.** The counter's tree is hand-built JS with its own parser. Ink gives the dead air what a story needs and the counter does not: state that remembers what was said, conditional lines, and a text format the owner can write in directly ([Inky](https://github.com/inkle/inky) is a free editor with a live preview). The parser idea (§10.2) still stands, on top of this.

## Decided (owner)

| | |
|---|---|
| Where | **Inside Radio Free Helsinki.** Not a new cabinet, not a new name. |
| You | **A listener who found the frequency.** Outside, unknown, caught the signal. |
| Toko | **The handler.** Two-way: he talks, gives the jobs, answers what you type. |
| A job | **A dead drop.** The state archives everything, so the only place to hide a thing is in a score nobody reaches. One secret per cabinet; a run that gets far enough digs it up. **Games stay unchanged.** |
| A secret | **Pieces of one story, and files on the world.** Rarely, a real workshop truth. |
| Tone | **Two registers.** Files keep the wire's deadpan comedy; pieces are quieter and grimmer. |
| Gate | **Open for now.** The clips may hold the key later; build it as a switch. |
| Arc | **It never ends.** No finale; the story is the city. |
| Clips | **No DECODE in the social cut.** Bulletin, Toko, card. |

## 1. What it is

The station has two frequencies. **104.40** is the broadcast: the daily wire, the feed, the sign-off. Turn the dial off the band and the air is dead — and in the dead air somebody is waiting. That is where the handler talks, where the jobs come from, and where what the broadcast cannot say gets said. Same app, same shell, same offline promise.

## 2. Where it lives in the app

- The dial in the masthead already reads out the channel. Give it one more stop past the end of the band — `--.--` — and make it reachable: drag the dial, or the sign-off card's last line (*the carrier is gone. keep listening.*).
- It is a **mode of the same page**, like the sign-off is: the feed stays the feed, the dead-air screen is a codec panel over the same terminal. `#dead` deep-links it; `#drop/<id>` lands you on a job.
- House rules apply unchanged: fi/en/ja with the trilingual gate, no image assets, everything in the precache, one `?v=` token.

## 3. The loop

**tune off the band** → **the handler** (he knows what you have dug up, never who you are) → **the job** (a cabinet, a line to reach) → **the drop** (a piece, or a file; the card to post) → **back to the dial**. A new drop a week; the broadcast carries on daily underneath.

## 4. The handler

- Toko, **face only**, in the codec panel: `toko/js/chat.js`'s Sierra-style counter, dialogue tree and typed parser dropped into the page. No body (`BRAND.md`, `toko-live/CANON.md`). The eyes open while he answers — the one moment he is looking at somebody.
- He speaks the pieces' register: quiet, dry, no jokes. The files he hands over are in the wire's voice, because they *are* the wire's world.
- Topics open as drops are dug up; some open only **by your own words** at the parser, which is already how the counter rewards typing.
- He remembers through `localStorage` only. No name, no account, nothing leaves the browser — the brand's terms.

## 5. The jobs — dead drops

A drop is `{ cabinet, line, piece }`: which game, how far, what it buries. The handler names the line in the fiction (*"nobody has survived a minute in the dagger pit since the archive went live. Something is under that minute."*). The job deep-links the cabinet with `?drop=<id>`; the game is untouched; on return the dead-air screen reads the cabinet's own best or its playlog and, if the line is crossed, hands over the drop.

First eight, by verifiable seam (keys from `hub/games.js`, playlog from `hub/playlog.js`):

| Cabinet | Line (set from run histories, never guessed) |
|---|---|
| Hyper Dagger | survive N seconds |
| Toko Drop | reach a score / a wave |
| Drop Cabal | a score |
| Flowsnow | a score |
| Powder | a best |
| Paper Route | a score |
| Flash Prince | a best time |
| CONCRETE | points |

Phase 2: one playlog event per game buys richer lines (TURF: extract the crew; Toko Move: finish a shift) — one line of code in each, never a mechanic.

## 6. The secrets

- **Pieces** — one continuing story, numbered, 120–200 words each, the grim register. The story is the city as the broadcasts cannot report it. It never resolves; it accumulates.
- **Files** — dossiers on the wire's **invented actors**: the ministries, the operators, the techniques. They reuse the names the daily generator already invents, so a file you dig up is about a company that was on air that week. This is the continuity between the feed and the dead air, and it costs nothing — the wire writes the cast.
- **Truths** — rare, marked as such, written by the owner: what got cut, what was set down, a build nobody shipped. The mask slips once a season at most.
- Every drop renders a **card** (drawn in code, 1080×1920) you can post back into the feed: the piece's first line, the frequency, the badge.

All three obey `EDITORIAL.md`'s naming rule: real places, invented everyone, no real person ever.

## 7. Cadence and the gate

- Never ends: **one drop a week**, owner-paced. The week's drop can lean on that week's real bulletins, which is what makes the story feel like the city rather than a plot.
- **Open now.** `GATE` is one switch: off, every drop is reachable from the dial; on, the week's frequency printed on that week's clips is the only way in. Build the switch on day one so turning it on later is a flag, not a rewrite.

## 8. The films that point here (rev. 2, after the studio)

The clips are no longer the bulletin films. Since 2026-10-13 the socials carry the **studio's papercut films** (`studio/art-motion/`, nine steps, house captions, −14 LUFS; see `PIPELINE.md`). Dead air meets them in three places:

- **The end card.** One line on every film's card — *keep listening past 104.40* — and `#dead-air` in the post. Nothing in a film names a drop or a secret while `GATE` is off.
- **The mask.** In the films everybody wears Toko's traced master face as a magenta mask, and *the mask itself is the device* (*You Looked At It*: the red light on the strap is what looks, orders and bills). In dead air the handler is that same face with the mask's light off — the one place in the city it is not recording. That is the line between the films and this page, and pieces should use it.
- **The world.** Pieces draw on the films' Helsinki: the masked queue under LOOKING IS FREE*, the forest cleared for a data centre. But **dead air keeps the wire's naming rule** (invented names, always): the films may say Doodle because they carry sources; a piece is fiction, and fiction is never attached to a real company. The file on *Warehouse of Thought Oy* stays under that name.

The old v74 social cut of the bulletin films still exists (`render-day.mjs --social`) and stays off unless the owner wants a daily auto-track.

## 9. Not in this design

No account. No server. No leaderboard. No body for Toko. No real names. No second app.

## 10. Next (v2)

1. **Piece III — the mask.** Grim register, the mask as the device: a listener in the tram-stop queue who takes the mask off and finds the light still blinking in their pocket. Drawn from *You Looked At It*, under invented names. Its drop: a fourth cabinet whose best is really written to disk (Powder `powderBest` or Paper Route `paperRouteHi`).
2. **The handler parser**: typed words matched to the Ink story's choices (and to locked ones the menu never shows), the way the counter's parser rewards using your own words.
3. **The pieces in Ink.** The secrets are still static text in `js/deadair.js`; a piece that branches (Piece III's mask, taken off or not) is the first one worth moving.
4. **The card in the house style?** The card is a social asset, and the films have moved to papercut. Decide whether it follows them or stays a frame off the station.
5. Tune the three drop lines from real runs.

## 11. Still to decide, later, one at a time

The handler's antagonist (the archive? a ministry? nobody — just the city). Whether drops ever expire. Whether the card goes papercut.
