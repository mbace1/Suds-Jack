# Toko Assistant — patch notes

## 2026-12-24 — one face, and an overview page that shows it

On this branch only; it becomes brand v6 the day it is put live, which is when
`VERSION` in dialogue.js and its URL tokens move.

- **The face measured by eye is deleted.** `face.js` places the traced master
  now, so the sting, the masthead, the tab icon, the counter's gift sticker and
  Toko Live's cabinet cover all draw the owner's artwork. Same function names;
  `GEO`, `arcs()` and the `open` pupil are gone. (Owner, 2026-09-27: *"the toko
  faces and logos should use the recent Toko".*)
- **The logo is the owner's own arrangement** (`drawLogo`, `svgLogo`), with its
  proportions read off `master/logo-original.png`. The page used to show only
  the bare-face version.
- **The head is an egg on a round neck**, as the owner's diagram has it. It was
  a round head on a flared stand and looked like a flask.
- **`toko/index.html` is an overview, not a test bench**: who Toko is, the face,
  the ten colours (tap one and the page and the downloads wear it), the logo, clay
  and enamel in 3D, the four personas, the one and the clusters, how Toko moves,
  drawn yes-and-no rules, and the counter. Files as SVG and PNG.
- The counter's buttons are 44px again; the layout guard had taken them to 34.
- When this goes live, delete `js/approved-face-only.js` and `js/board-base.js`
  there. They exist only on gh-pages, and they paint the old face over nine
  sections of the live page a quarter of a second after it loads.

## 2026-11-09 — idle means silence, including host replies

- Reset the counter’s 24-second idle wait on real text input and on transcript
  lines added by a host such as Toko Live. An aside no longer interrupts a
  typed conversation; true silence still produces the existing limited asides.
  Disconnect the activity observer when the counter is destroyed.
- Regression gate covers typing across the old deadline, host-owned replies,
  subsequent silence, closing and destruction. The old counter fails it.
- Shared module URLs: chat 26, table 6, signature 10. Update their direct
  importers and worker graphs, preserving each file’s newline convention.
  Toko Live main 22 and Hyper main/worker registration 111 (only import URLs
  changed); no game mechanics or brand/game release labels change. Root
  cache v283, Hyper cache v81; shared-counter cache suffix toko26 for Radio
  Free/Toko Drop. Source precaches regenerated. This prerequisite is separate
  from Hyper Dagger’s v60 feature PR #628.
  Production already used Toko Live main URL 21 and hub cache 282; choose
  22/283 to advance both lineages instead of reusing a deployed URL.
- Hyper’s precache walker now carries a module’s URL token into built
  dialogue/language imports. The old walker cached untokened substitutes,
  leaving a first offline counter opening dependent on an earlier online
  conversation. A standalone fixture checks the inherited URLs.

## 2026-09-24 — the canon, and the master artwork

- **The owner's master artwork is in the repo** (`master/`, white on yellow and
  yellow on white) and traced to exact outlines in `js/master.js` by
  `tools/trace-master.cjs` — 99.7% pixel overlap with the traced file, 98.6%
  with the other. `GEO` is an earlier measurement by eye; surfaces move onto
  the trace one at a time.
- **BRAND.md §2c — the canon.** Magenta is the original colour; Toko on any of
  the nine carriers is still the original Toko; other colours may carry a
  context or a mood. **Toko Slomo is the Kallio Noir version — valid, not
  original.** Every assistant-drawn body is listed as not original, and the
  Piritori room art is flagged as generated.
- **The counter knows.** Two new topics in all three languages — *What colour
  are you?* (opened by the mask) and *Who is Toko Slomo?* (opened by the
  clusters) — and his *"the brand is black and magenta"* line now says magenta
  is his first colour, not his only. Keys: `COLOUR`/`YELLOW`, `SLOMO`/`NOIR`.
- Not a brand release: the counter stays `V5`, like the other post-v5 content.
## 2026-09-24 — Toko at the table, for thumbs

- The sticker in a game's corner seats Toko at the table with a cursor; under a
  thumb it is a picture on purpose, because it sits on the stick. So on a
  touchscreen `hub/shell.js` now offers him beside HOME — a TOKO button in the
  same chrome, top-left where every game keeps HUD rather than controls — on
  every game that lays a table (`sign({ table: true })`), and on no other.
- `signature.js` publishes the seat it built (`__tokoSeat`, plus a `toko:seat`
  event, because the page that signs and the shell that offers load in no
  particular order). No game changed a line.
- Same traps as HOME: `pointerup` AND `touchend`, never `click`; the button
  stops its own events so the game never sees the tap; it cannot open twice.
- Not a brand release (the counter's V5 stays). Tokens: `hub/shell.js?v=41` on
  every page — one shell, one token — and `toko/js/signature.js?v=7`.

## 2026-09-10 — two modules that took a page down with them

- **`conversation-plus.js` no longer fights for `.tc-menu`.** It watched that
  element with a `MutationObserver` and re-rendered its starter list whenever
  anything else wrote into it — but `chat.js` renders the same element. Two
  owners writing one node is a ping-pong at microtask speed. On
  `/toko-live/` it saturated the renderer's main thread about two seconds
  after load: no error, no 404, the character simply never drawn, and even a
  screenshot timing out. It now coalesces to a frame, never reacts to its own
  writes (`takeRecords()`), and **disconnects after six rounds inside a second
  and a half**, saying so in the console. A decoration may lose the menu; it
  may not take the page.
- **`board.js` no longer dies on a missing tab icon.** Its opening line was a
  bare `$('#favicon').href = …`; the brand board's `<head>` lost that `<link>`
  in a rewrite, so the assignment threw and every section built after it — the
  glitch lab, the sting buttons, the carriers — silently never mounted. The
  `<link>` is back and the assignment is guarded. `test/brand.cjs` had been
  red at *motion* with `#lab canvas` null, six hundred lines from the cause;
  it now runs 128 checks further.
- Neither is a brand release: the mark, the carriers, the sting, the signature
  and the counter are unchanged, so `VERSIONS.md` and the counter's `V5` stay
  where they are. Tokens moved with the bytes — `board.js?v=3`,
  `conversation-plus.js?v=11`.

## 2026-08-28 — project knowledge pass 1

- Added `project-knowledge.js`, a dedicated internal-project knowledge layer separate from general game-history knowledge.
- Toko now carries curated design intent, roadmap, constraints and source-of-truth references for Toko Drop, Piritori → Eden, Eeri, Hyper Dagger, Suds Jack and Flash Prince.
- Toko Drop knowledge is grounded in the living `GDD.md` plus the reconciled `TOKO_DROP_ROADMAP.md`, including the WebGPU/art arc, Early Access path, mobile-first constraints and cabinet hold.
- Piritori knowledge follows the repository's declared authority stack (`DESIGN_AUTHORITY`, `DESIGN_LOCKS`, GDD, art/UX docs) and preserves the Era I → Era II phase gate.
- Eeri knowledge preserves the platformer-first pivot, 80/20 Crafted World/Tropical Freeze reference balance, four-world/twelve-level structure, generous child-first difficulty rules and short machine-ride philosophy.
- Hyper Dagger, Suds Jack and Flash Prince have concise design/roadmap summaries derived from their current repo direction; projects without a dedicated rich entry fall back to hub catalogue metadata instead of being treated as unknown.
- Added `project-conversation.js`. Toko can answer `WHAT IS THE DESIGN OF TOKO DROP?`, `TOKO DROP ROADMAP`, `WHAT NEXT FOR EERI?`, `PIRITORI CONSTRAINTS`, `SOURCE OF TRUTH FOR PIRITORI`, and short follow-ups such as `ROADMAP` after a project is established.
- Project knowledge is intentionally authored/curated rather than parsing markdown at runtime, so the assistant stays concise and offline while the repo documents remain the real authority.
- No chat-layout dimensions changed in this pass; the existing menu-overlap regression guard remains active.

## 2026-08-27 — cross-game awareness pass 3

- Toko can now answer reflective questions such as `WHAT KIND OF PLAYER AM I?`, `WHAT DO YOU NOTICE ABOUT HOW I PLAY?`, and `READ MY PLAY HISTORY`.
- Reflection compares return frequency, accumulated session time, average session length, declared favourites and recurring catalogue tags.
- Toko explicitly frames these observations as a mirror made from play evidence, not a diagnosis or personality profile.
- Game-specific summaries now include average session length when enough local session evidence exists.
- Added stronger observations for long sessions, repeat returns, repeated failures and mismatch between stated favourites and actual play time.
- The reflective layer continues to read only explicit Toko catalogue/play-log data and declared score keys.

## 2026-08-27 — cross-game awareness pass 2

- Added `hub/playlog-auto.js`, a catalogue-wide coarse session logger that resolves the current game from the existing hub catalogue.
- Wired it through `hub/pad.js`, which is already loaded by the shared game shell, so catalogued games can report visits and meaningful session duration without individual game edits.
- Very short accidental opens still count as visits but do not become play-time sessions; duration starts at 8 seconds.
- The automatic layer deliberately does **not** invent run/death/failure semantics. Those remain explicit game-owned events for later hooks.
- `play-awareness.js` now totals local play duration and can distinguish “opened once” from “keeps returning” / “spends the most time here.”
- Game-specific Toko summaries now include coarse play time alongside score, visits, runs, failures and favourites when available.
- No network sync and no arbitrary localStorage scanning were added.

## 2026-08-27 — cross-game awareness pass 1

- Added `hub/playlog.js`, a shared local-only play log for the whole Toko catalogue.
- The log has a stable API for visits, starts/runs, failures/deaths/game-over events and favourites, so games can report richer play evidence without Toko importing game internals.
- Added `play-awareness.js`, which reads only declared catalogue score keys plus the shared play log and existing hub day/credit/ticket counters; it does not scan unrelated localStorage.
- Toko can now answer `WHAT HAVE I PLAYED?`, `MY SCORES`, `MY FAVOURITES`, and game-specific questions such as `HOW AM I DOING IN TOKO DROP?`.
- Existing high scores already stored by games are visible immediately, even before richer play-log events are adopted by every game.
- Added local favourite commands such as `FAVOURITE TOKO DROP` / `UNFAVOURITE TOKO DROP`.
- Added `play-conversation.js` as a separate bridge so cross-game awareness stays modular and does not expand the core parser.
- `toko/index.html` now loads the cross-game layer and describes play awareness as part of the counter.

## 2026-08-26 — live news pass 2

- Expanded live discovery with separate Games, Game Industry and Art/Culture channels using public JSON news discovery rather than scraping arbitrary HTML.
- Kept Hacker News as a technology signal and Helsinki Linked Events as the local culture/event signal.
- Added a one-way Helsinki Free Radio bridge into Toko's factual wire: only RFH stories explicitly marked `sourced: true` are ingested.
- RFH parody bulletins never enter Toko's factual news store, preserving the station's invented-actor editorial boundary.
- The RFH bridge reads the latest network-first episode index, so straight-report items can become part of Toko's current conversation without duplicating copy.
- Browser failures remain non-blocking and are visible only in source state/debug data.

## 2026-08-26 — live news pass 1

- Added `news-sources.js`, a browser-safe live source layer on top of the shared news wire.
- Added a real technology feed via Hacker News' public JSON API.
- Added a real Helsinki cultural/event signal via Helsinki Linked Events.
- Live refresh happens once per page session, fails silently when offline or blocked, and records source status instead of breaking the counter.
- Added a generic `registerJSONSource()` adapter so Games, Industry and Art/Culture sources can be plugged in without changing the wire or chat code.
- Added `news-conversation.js` for individual story discussion.
- Players can now refer to `STORY 1`, `HEADLINE 2`, `LATEST STORY`, or a story by title words.
- Once a story is selected, follow-ups such as `SOURCE`, `SUMMARY`, `YOUR TAKE`, `WHY DOES IT MATTER?`, `NEXT STORY` and `PREVIOUS STORY` stay on that story.
- Story facts remain separate from Toko's commentary; asking for the source never returns Toko's opinion as evidence.
- These live stories automatically enter the same normalized wire that Helsinki Free Radio can read through `radioQueue()`.

## 2026-08-26 — news wire pass 1

- Added `news-wire.js` as a shared normalized news layer intended for both Toko Assistant and Helsinki Free Radio.
- Defined separate Games, Industry, Tech, Art/Culture and Helsinki channels with persistent enable/disable settings.
- News ingestion preserves headline, source, URL, summary, category and publication time as factual wire data.
- Toko commentary is generated separately from the factual story object, so his philosophy/opinion cannot silently become part of the source summary.
- Added commentary lenses for layoffs/closures, acquisitions, AI, live-service/monetisation, delays, cancellations, indie development, art/culture and Finnish/Helsinki stories.
- Added `radioQueue()` to expose the same stories in a radio-friendly shape including a separate commentary field.
- The wire deliberately does not scrape arbitrary sites from the browser. External feed collection can now plug into one stable `TokoNewsWire.ingest()` interface instead of being coupled to the chat UI.

## 2026-08-26 — game knowledge pass 1

- Added `game-lineage.js`, a separate curated genre-family module rather than turning Toko into a trivia dump.
- Toko can now explain design ancestry for roguelikes/run-based games, FPS, immersive sims, Souls games, platformers, open worlds, stealth, strategy, deckbuilders, metroidvanias, rhythm games and authored/narrative exploration.
- Each lineage includes a historical spine, Toko's interpretation of the design inheritance, and a criticism/tension about how the genre is commonly misunderstood.
- Genre questions work as free text: e.g. `ROGUELIKE`, `WHERE DID IMMERSIVE SIMS COME FROM?`, `WHAT IS THE SOULSLIKE LINEAGE?`.
- Toko remembers the lineage currently being discussed, so follow-ups such as `WHAT IS THE PROBLEM?` or `WHY?` continue that genre discussion.
- Added lineage-vs-lineage comparison support when two recognizable genre families are named.
- Added a context-driven `SHOW ME A GENRE FAMILY TREE` suggestion to the rotating short menu.
- Kept the lineage data modular so it can expand independently of the conversation parser.

## 2026-08-26 — conversation pass 3

- Follow-up questions now carry the previous subject: short inputs such as `WHY?`, `HOW SO?`, `REALLY?`, `GO ON` and `WHAT DO YOU MEAN?` continue the conversation instead of being parsed as isolated questions.
- Added a lightweight session context tracking the last subject, last answer and turn count.
- Contextual suggested questions now react to the current conversation subject as well as time, durable interests, memory depth and news state.
- Ordinary typed conversation is written into Toko's durable memory with a subject tag, so future sessions can weight prompts around recurring interests.
- Explicit disagreement (`I DISAGREE`, `YOU'RE WRONG`, etc.) is remembered separately. Toko accepts the disagreement rather than trying to win, and `MEMORY` can later acknowledge what the two of you last argued about.
- Exposed narrow `remember()` and `disagree()` hooks from `mind.js` so conversation features can extend persistent state without duplicating storage logic.
- Kept the visible menu at four varied suggestions plus Leave; the authored Sierra tree remains underneath.

## 2026-08-26 — conversation pass 2

- Free-text questions now get a broader Toko response layer before the old parser gives up.
- Toko stays honest on unknown factual questions instead of inventing an answer.
- Added broader authored reactions around games, art, replay, failure, industry habits, development, nature, AI, the player/developer relationship and Toko's own aesthetic.
- The visible prompt list is reduced to four suggested questions plus the way out.
- Suggested questions rotate and are weighted by time of day, stored interests, memory depth and whether news is available.
- Suggestions deliberately vary by subject so the menu does not become four versions of the same design question.
- The authored Sierra-style dialogue tree is still intact underneath; typing remains the deeper route.
- Added `conversation-plus.js` as a separate module so the original parser and language packs remain merge-safe.

## 2026-08-26 — conversation pass 1

- Added `mind.js` as an additive layer behind the existing dialogue tree.
- Persistent local memory for recurring subjects, interests and discoveries.
- Curated genre-defining game canon from early computer/arcade work through modern landmarks.
- Toko commentary on AI, monetisation/live service, open worlds, indie development and visual fidelity.
- Time/season-aware nature prompts and the principle that Toko never asks for proof that you went outside.
- Shared local news inbox API for Toko and later Helsinki Free Radio use.
- First hidden DOS layer: `DIR`, `WHOAMI`, `MEMORY`, `TYPE MANIFESTO.TXT`, `NATURE.EXE`, and `MIRROR.EXE`.
- `MIRROR.EXE` is the first rare full-screen fourth-wall event.

## 2026-11-09 — reviewed rollout and delivery status

- Shared-counter prerequisite #635 merged at `f421a84b5` after passing CI
  and clean final-head review. Old-code and disconnected-observer controls
  both fail the new regression; typing, delayed host replies and subsequent
  silence pass with the fix. No assertions were relaxed.
- Hyper v60 #628 merged at `fe9a50b73`. Its scoped publication `14c298e81`
  preserves the independent Toko Move/Piritori releases and the live Toko
  layers; it uses chat 26, table 6, signature 10 and Toko Live main 22.
- The older Radio Free note to leave a brand-kit URL alone is documented
  as a narrow shared-dependency exception in its AGENTS.md. Native Radio
  Free VERSION/V/leaf modules stay 73; no art, wire or language data changes.
- Pages build succeeded but file syncing timed out. A same-job retry was
  superseded by downstream Toko Drop 2 v131 (`6b8d06f48`), which contains
  the approved publication. Delivery was pending at 23:10 UTC; this is not a claim
  that the public hub has v60 yet. Full source/staging and first-offline
  counter-use checks pass; physical-device performance is unmeasured.
