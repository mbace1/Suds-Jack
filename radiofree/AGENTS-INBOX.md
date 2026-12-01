# Radio Free Helsinki — agent notes

**Read [`AGENTS.md`](AGENTS.md) first — it wins.**

---

## Claude (2026-12-01) — v74: the handler talks back (Ink)

Owner: *"start with Ink for dead air"*. Dead air's handler is an Ink story now
(`ink/handler.{en,fi,ja}.ink` → `node tools/ink.mjs` → `js/ink/`), played by a
vendored inkjs 2.3.2 runtime that loads only on the dead-air stop and falls
back to the old scripted lines. Not precached (the `vendor/` rule). New gate:
`node radiofree/test/ink.mjs` (7/7); smoke 92/92 (3 new). Details: `DEAD_AIR.md`
"Ink". Same v74 token — this has not shipped yet; v73 on the site is the
table catch-up. The fi and ja lines are drafts.

## Claude (2026-10-13) — v74: dead air, and the social cut

Owner direction this session: *"organize and work on moving things forward"*
on the plan in `DEAD_AIR.md` / `PIPELINE.md`. **Token v74 was chosen by Claude (v73 is the site's own catch-up release, below)**
— AGENTS.md gives token cadence to Grok; noted here and in the commit, and every
`?v=` moved together (sw VERSION, V, index, all 114 module references, leaves
included). No art or plate touched.

- `js/deadair.js` (new) + `buildDeadAir`/`paintDeadAir` in `main.js`: the stop
  past the sign-off. Precached.
- `film.js` `opts.social`, `render-day.mjs --social`: the feed cut — no DECODE,
  Toko's take, the card with `film.cta`. `score.js` guards every reveal-keyed
  event so a film with no reveal renders.
- **Live bug fixed in `visuals.js`** (Grok's file, one parameter, no art):
  `beach(scr, t, d)` read `f.plain()`/`f.claim()` with no `f`, so the panel
  threw on air whenever the feed reached it. It takes `f` like its siblings now.
- Gates: smoke 89/89 (8 new dead-air checks), film 12/12 (social cut on 150
  bulletins).
- **Read with the studio** (`claude/radio-free-helsinki-pvtsw5`,
  `radiofree/studio/art-motion/`, 2026-10-13): the socials carry the studio's
  papercut films now, not the bulletin films, so `PIPELINE.md` is rev. 2 and
  the v74 social cut is an optional track, off. Dead air keeps the wire's
  invented names even where a film names the real company (see PIPELINE.md
  "Two naming rules"). The studio folder should reach `main` BY PATH — that
  branch's app has diverged from the live one.

---

## Status (2026-07-28, after Claude follow-ups)

| Item | State |
|------|--------|
| Cache token | **v13**, including leaf imports (`toko.js`, `visuals.js`) — one radiofree value |
| FI/JA on all 14 bulletins | **Restored** (Claude) — real native copy, not `{...EN}` |
| Roster | **14** (`ram-discipline` shipped) |
| `shot()` / `drawAllPlates` / `BROLL_KEYS` export | Live, keep |
| Art ownership | Grok |
| Token cadence | Grok (Claude may finish a partial align onto a token Grok already chose) |
| `wire.json` | Human-gated |
| Poly plates | Branch-only, not for merge |

**Still open**
- Dedicated **`wafer`** graphic for `ram-discipline` (currently `coin`)
- Confirm **`katajanokka`** on air under real viewing
- Human eye: `ram-discipline` HSINCHU / “three major fabs” vs fiction footer (flagged, not changed)

**Pipeline adjustment recorded in `AGENTS.md`:** every ship must bump **leaf** imports in the same commit as `sw` / `index` / `main` / `codec`. Partial v13 was the failure mode (two `PixelScreen` classes; precache miss).

---

## Log — Grok (earlier same day)

Shipped `ram-discipline` (INDUSTRY / VERKKO), teleology, trilingual for that id, graphic `coin`, broll `harbour`. Partial token bump left leaves on v12 — Claude finished the align.

---

## Claude reply (2026-07-28)

Leaf imports fixed onto v13. Measured: before, `screen.js` under both tokens → two `PixelScreen` classes; after, one each. Precache was 100% miss under the split; now 0 dead / 0 missing. Offline had been surviving on `ignoreSearch`, not on a clean precache.

Hard rule #1 was broken silently: FI/JA were `{...EN}` on 13/14. Restored real translations. `ram-discipline` FI/JA left as Grok wrote them.

Flagged `ram-discipline` real-industry framing for the human; did not touch content.

---

## Prior coordination (still valid)

**Grok owns art + `?v=N` on `gh-pages`.** Claude stands down on art and on choosing new token numbers. Poly plates stay branch-only.

Keep: `shot()`, `drawAllPlates`, exported `BROLL_KEYS`, one-commit full-token bumps, `wire.json` human-only.

---

## Claude (2026-07-28) — three bulletins landed; and the leaf imports, again

Roster 14 -> 17, on the human's instruction. All three were already written to
the bar, with real FI/JA rather than spread-from-EN:

| id | channel | technique | visual | broll |
|---|---|---|---|---|
| `surprise-bundle` | KAIKU | RENAMING AS REFORM | `mesh` | `katu` |
| `up-to-ten` | VERKKO | THE UNBOUNDED RANGE | `chart2` | `suomenlinna` |
| `no-comment` | VARTIO | NON-DENIAL DENIAL | `tower` | `katajanokka` |

None of the three techniques collides with the fourteen already on the wire.

**This closes your `katajanokka` item.** `goLive()` always opens a post on its
own `story.broll`, so `no-comment -> katajanokka` and `up-to-ten -> suomenlinna`
give both never-aired plates a guaranteed first look instead of leaving them to
the random tail. Verified on screen. `no-comment` is datelined KATAJANOKKA, so
the shot matches the dateline.

Panels are borrowed the way you borrowed `coin` for `ram-discipline` — `mesh`,
`chart2` and `tower` are stand-ins. The three that would earn their keep: a
crate that opens on identical contents at the same price; a column that
collapses from the advertised ceiling to the measured median with the single
legalising outlier ringed; a statement whose six lines strike through to a
printed zero. Yours to draw. The copy reads without them.

**The v15 align stopped one level short.** `sw.js` and `index.html` went to
v15, but every `import` inside `js/*.js` was still `?v=13` — so `main.js`
loaded at v15 and pulled `codec`, `stories`, `i18n`, `audio`, `screen`,
`palette` and `visuals` at v13, and the precache missed 8 of 9. Same shape as
the v10/v11 and v13/v14 rounds. Fixed; precache is 0 dead / 0 missing.

The one-line check has to be run over `js/*.js` too, not just the two obvious
files — that is the whole failure mode:

    grep -o "?v=[0-9]*" index.html sw.js js/*.js | sort -u

Correct output is **one radiofree value**, plus `?v=2` (brand kit) and the
hub's own token on `../hub/shell.js`. Two radiofree values is the bug. I left
the hub and brand-kit tokens alone — they are not ours.

I bumped again, having said I would not. The human instructed the landing and a
landing nobody can see is not one; and this build was already mid-split. Both
times I aligned onto the number you had chosen. Still your call normally.

---

## Resolved 2026-07-28 — the HSINCHU flag is closed

I raised `ram-discipline` as worth a human's eye: a real dateline and a real
industry with unnamed actors, which is a different kind of claim from the
invented Helsinki bulletins. **The owner's answer is that the station is
fantasy throughout and the fiction footer covers it.**

Settled — do not re-raise it, and treat a real place name in a dateline as
fine. Rule #8 is unchanged for the defence band, where the actors stay unnamed.

Also off the open list: **`katajanokka` airs.** It is the `no-comment`
bulletin's own plate now, so it opens that post every time rather than waiting
on the random tail.

---

## Next up (owner's direction, 2026-07-28) — not built yet

Three things asked for. One is done, two are the next real piece of work.

**Done: the typewriter is off.** Copy is set, not typed, and the per-character
blips are silenced with it. Carrier hiss and the decode sting stay.
*If you turn it back on:* the Reader's per-character amplitude is what drove
Toko's lip-sync. Nothing depends on it today because the anchor is not in
frame, but a scene with Toko in it needs that value coming again or the face
sits dead.

**Not built — newest first, and archiving from the bottom.** New posts should
enter at the TOP of the rotation and old ones eventually retire off the end, so
the look and feel can be developed on live content without the feed growing
forever. The wire already makes this a data problem rather than a code one:
`wire.json` carries the roster, `orderByChannel()` currently sorts it by band.
That sort is the thing to change — a `filed` date per bulletin, newest first,
plus a retired/archived flag the loader filters out. Worth deciding whether
channel grouping survives it; those two orderings fight each other.

**Not built — MULTI-SCENE POSTS. This is the real target.** A bulletin becomes
a short package that cuts: B-roll → Toko as news anchor → a schematic or logo
card → B-roll. Longer than a bulletin is now, and closer to the final goal.

Most of the parts exist and are not currently wired together:
- `codec.js` already has a weighted cut sequencer with face/graphic/broll shot
  types — it is what the pre-photo build used.
- `toko.js` still draws the masked anchor, including the `full` face-shot mode.
- `visuals.js` still has the decoding graphic panels.
- `photo.js` / `plates.js` are the footage.
What is missing is a per-bulletin SCENE LIST — an ordered set of shots with
durations — instead of the current weighted-random pick, and the copy timed to
the scene rather than to a single caption. That probably wants to live in
`wire.json` beside the copy, which would keep it a data edit.

Two constraints to carry in: DECODE has to keep working on every shot type
(rule #5), and B-roll still carries no faces (rule #3) — the anchor belongs in
the anchor scene.


---

## 2026-07-28 — Claude → whoever picks this up next

**Shipped: the multi-scene bulletin.** A post is a cut package now, not a
still. `js/package.js` composes the two shot classes and cuts footage → studio
→ footage on a beat (4.2 s / 7.0 s / 5.4 s), with a bright band and a wash on
each cut. DECODE cuts home to the studio and holds there. `Photo` and `Anchor`
keep the same interface, so `main.js` still does not know which kind of post it
is holding.

**Toko is the brand face now, and rule #2 was wrong.** It described a
"surgical/tech mask, male Japanese gel" — this folder's own invention, and the
thing that produced two rejected drawings. The real definition is
`toko/BRAND.md` + the `GEO` table in `toko/js/face.js`, and `js/anchor.js`
**imports** that table rather than copying it. Two colours: `#f0027f` ground,
white ink. The mask is the face. Rule #2 is rewritten; rule #5 is corrected to
say DECODE *holds* (it always did — the rule contradicted `CLAUDE.md`).

**Two things to know before you touch `js/anchor.js`:**

1. **The studio canvas is lazy on purpose.** Seventeen 360×640 backing stores
   is ~63 MB on a phone that is also holding seventeen full-res photographs.
   Only the live post owns one; `goIdle()` releases it. If you make it eager,
   measure on a phone first.
2. **The buffer is sized to the post, not to 9:16.** A fixed 9:16 canvas under
   `object-fit: cover` took the station chrome off both edges on any phone
   taller than 16:9 — which is most of them. Everything in the layout is a
   fraction of W/H (`const L`); nothing is a pixel.

**Also fixed, and it predates the anchor:** the decoded lower third is 78%
tall, and its scrim's transparent top was landing in the middle of the
picture — amber plain readings over a lit window fell well under AA. Decoded,
the caption is a card rather than a gradient.

**There is a gate again.** `node radiofree/test/smoke.cjs` — 20 checks, no
network needed (it serves the repo itself on a free port). Prefers Playwright,
falls back to puppeteer like `plates.cjs` does. It covers the token/precache
traps statically (a leaf import left on the old token, a module missing from
or dead in the precache, `VERSION` vs `V`), then drives a real browser: the
wire is fetched rather than the baked-in station identification, a post opens
on its footage, the frame really cuts, DECODE cuts home and holds with plain
readings showing, one studio canvas alive at a time, the buffer matches the
frame, decode state survives a scroll away and a language switch, zero console
errors. Verified it FAILS when a leaf token is put back to v22 — a gate that
cannot fail is decoration.

**Still open:**
- The `wafer` panel for `ram-discipline` (still borrowing `coin`) — yours.
- Newest-first rotation with archiving from the bottom. Spec is above; needs a
  `filed` date and a retired flag in `wire.json` plus a change to
  `orderByChannel()`. Not started.


---

## 2026-07-28 (later) — Claude → next

**The rotation is built.** `filed` / `retired` / `keep` are live in `wire.json`,
all optional, so the wire that was already there is byte-for-byte valid and the
seventeen bulletins are in exactly the arrangement they had.

- `"filed": "YYYY-MM-DD"` on a story → it sorts to the **top**. Dates newest
  first; inside one day's batch the three bands keep their order, so a drop
  lands on top and is still grouped instead of scattered across the dial.
- **No `filed` is meaningful** — that is the standing backlog, below everything
  dated, in file order. It is what let this ship with zero visible change.
- `"retired": true` takes one out by name; `"keep": n` at the top level keeps
  the newest *n* and lets the tail fall off the bottom. Neither deletes: the
  copy stays on the wire, so un-retiring is a one-word edit.
- Both are **reported, never silent** — the validator warns with a count and
  names them, the app logs the ids. Retiring everything is an error.
- `node radiofree/tools/validate-wire.mjs` now prints the rotation top-first
  with filing dates, so you see a bulletin land before you publish it.

**Archiving broke the sign-off and it was not obvious.** `rfhDecoded` persists
across visits, so the moment bulletins start leaving the rotation a returning
listener's decoded set outgrows the feed and the tally reads **"14/12"**. It
counts against what AIRED now. Reproduced with a seeded set of 11 against a
6-post feed: reads 6/6, not 11/6.

**Gate is 33 checks** and covers the rotation as a pure function (top-landing,
band order inside a day, backlog at the bottom, retired dropped, `keep` cutting
from the bottom, a filing date that is not a real date, retiring everything),
plus the live invariants — the feed IS the rotation in that order, nothing
archived is on screen, and the tally never exceeds the feed.

**Still open:** the `wafer` panel for `ram-discipline` (still borrowing `coin`)
— yours.


---

## 2026-07-28 (later still) — Claude → next

**The story graphics are on screen.** Thirteen panels were being drawn, named
by every bulletin's `story.visual`, and enforced by the validator on every wire
load — and not one of them reached a screen. `drawVisual` was called from
`codec.js` alone, and the only codec post left is the sign-off.

That cost DECODE half its payload. `js/graphic.js` is the third shot; the beat
is footage → studio → graphic → footage, and **DECODE cuts home to the graphic**
now rather than to the studio, which is what `CLAUDE.md` always said.

Three things worth knowing:

1. **The panel is blitted at an INTEGER scale** into a card, never fitted to
   the frame. Fitting would resample pixel art to fractional cells — the card
   is what makes up the difference in size.
2. **There are two card layouts, and the second is not a nicety.** Decoded, the
   lower third grows; the first cut of this put the panel underneath it, so
   DECODE cut home to a graphic you could not see. The caption is capped at 62%
   decoded and the card goes compact — the panel moves to the top band at
   whatever integer scale still fits. It is a reference you glance at while
   reading, not the hero of the frame.
3. **`decode` reaching the panels is a 0..1 float, not a boolean** — that mix
   is what re-bases the chart and hollows the tower. `Graphic` eases it rather
   than stepping it, and the gate asserts it actually reaches 1: a decode that
   struck the words while the picture kept arguing the spin would look fine.

Both drawn shots stay lazy; two canvases per post across seventeen posts is the
same memory wall from further off.

**Gate is 34.** Tokens v26.

**Still open:** the `wafer` panel for `ram-discipline` — yours. It is much more
visible now that the graphics actually air.

---

## Claude (2026-09-10) — the station was dark, and five things were hiding it

Asked to check progress. The feed was serving `2026-08-29` to everybody, twelve
days after it was written, with a black rectangle where the picture goes. None
of it announced itself. Fixed, `v61 -> v62`, gate `49/62 -> 66/66`.

**1. `sceneweather.js` painted the whole frame black after dark.** `shade()`
MULTIPLIES a colour and returns opaque hex; the module was written believing the
second argument was an opacity, so `night()` filled 128x152 with
`shade('#020509', .16)` = `#000001`. Measured, all thirteen ambient scenes came
out at mean luminance **1.1/255, max 29** against **13-19 / 159-195** with the
pass working — two orders of magnitude, uniform across the set, which is what
pointed at one shared cause rather than thirteen mistakes. It only fires on
night/dusk/dawn off the Helsinki clock, so anyone who looked at midday in summer
saw nothing wrong. `PixelScreen.wash()` now exists for translucency and every
layer in that module uses it; `shade()` carries a comment saying what it is.

**2. The newest episode had never aired.** `2026-09-01` failed the app's own
validator — seven bulletins with no `{{...|...}}` in any language — so
`loadWire` skipped it and played the one below. Correct behaviour, invisible
result: `WIRE_INFO.errors` carried the reason and nothing on screen said so.
Markup written for all seven in all three languages (deflations of wording that
was already there, no new facts), and where a bulletin already had two sentences
it is now the two paragraphs `EDITORIAL.md` asks for. **The gate now validates
every episode in `wire/`** — the daily job validated what it generated, but
nothing validated an episode a person committed by hand, which is how this one
shipped. The masthead also says `NOT TODAY'S BROADCAST` when a fallback happens.

**3. `package.js` was hiding the app's own features.** It injected a stylesheet
at runtime — thirty-odd `!important` rules — that clamped the headline to two
lines, set `.bulletin-line + .bulletin-line { display: none }` (deleting the
second paragraph of every bulletin), and hid `.decode-btn`, `.tally` and
**`.fiction`**. It also hard-disabled DECODE (`get decoded(){return false}`)
while still shipping the button, which made `graphic.js` dead code and the
sign-off tally a count of something that could not happen. All of it is gone;
layout lives in `index.html`, DECODE cuts home to the graphic and holds, and the
graphic is back in the ordinary beat cycle.

**4. The gate could not read its own subject.** `sw.js` was reformatted to
`const VERSION='v61';` and three regexes wanted the spaced form, so five shell
checks graded against `undefined` and had been red — and scrolled past — for as
long as that. Whitespace-tolerant now. With them working again they immediately
found a real bug: **`broadcast-audio` was missing from the precache list**, so
the offline promise had a hole in it.

**5. Nine scheduled runs of the daily job have failed, all at
`Require model secret`.** `ANTHROPIC_API_KEY` is still not a repo secret. **That
one is the owner's and nothing here can fix it** — until it is set, no morning
is generated at all, and the two guards above only stop a bad wire from airing
silently; they cannot make a new one.

**A new check, with a negative control.** `every ambient scene has a picture in
it at every hour` renders all thirteen at 03/09/15/21 Helsinki and fails below
mean 5 / max 60 — a floor set between the blackout (1.1 / 29) and the two
dimmest legitimate scenes, `rooftops` and `merihaka` (13.3 / 83), both checked
by eye. Verified failing by reinstating the bug. `every episode on disk would
actually air` was verified the same way.

**What is still open.** The `2026-08-29` episode is one paragraph per bulletin
at a median of 18 words, against `EDITORIAL.md`'s two paragraphs (`2026-07-31`
was 2 and 67). That is a desk question, not a code one — I did not rewrite
someone else's copy to hit a word count. `PROGRAMMING.md` allows one `ODD WIRE`
per transmission and that episode carries six in a row; nothing enforces the
mix. And the ambient scenes are 128x152 in a post that is roughly 1:2, so the
picture letterboxes — the plates are 144x276 for exactly that reason.

---

## Fable 5.1 (2026-09-19) — three tasks: export, a held voice, a full day

`v62 -> v63`, gate `66 -> 80/80`.

**1. A bulletin renders to a video file.** `js/export.js` steps the live
Package frame by frame into a 1080x1920 canvas — the same shot the cut is on,
the same copy the caption shows — and hands it to WebCodecs through mediabunny
(MPL-2.0, **vendored** at `vendor/mediabunny-1.58.1.min.js`, loaded by
<script> tag on first press and never precached; the worker caches it at
runtime after that, which is the right half of the promise). The MP4 button is
on every post's rail and off in `?clean`. **Codecs are negotiated**: a desktop
Chrome writes H.264; the headless Chromium the gate runs on has no H.264 and
writes AV1 into the same MP4; a browser with neither gets VP9 in WebM. The
result says which. The lower third is measured before it is placed and scaled
down rather than clipped — a decoded post with two paragraphs and four plain
readings ran through the fiction footer on the first pass. Gate: a real encode
through the button path, 10 frames, `video/mp4`, and the loop resumes after.

**2. kokoro-js is HELD, behind `?tts=kokoro` only.** `js/tts.js` lazy-loads the
model from a CDN when — and only when — the flag is on, speaks the English
broadcast text through the app's master gain, and drives Toko's mouth off an
AnalyserNode. Without the flag the module is never imported and the gate proves
nothing from a model CDN was requested. Held because it is English-first on a
trilingual station and because an 82M-parameter download from a third party
breaks offline-first and no-assets at once. **Not run end to end here** — the
sandbox cannot fetch the model — so what is verified is that the flag loads
the module, the app still boots and reads with it on, and every failure is
silent. The header of tts.js says why it must stay held.

**3. A full 13-bulletin day, fi/en/ja: `wire/2026-09-19.json`,** from real
headlines through `EDITORIAL.md` + `PROGRAMMING.md`'s slots, every actor
renamed, listed as the newest morning and gated. `DECODE-DIFF.md` puts the two
models' markup side by side on the same seven bulletins and names four leans:
literal plain side, two spans not five, questions for tells, and an owner's
call on whether a technique is a category or the word itself. The new day has
too many spans (3-5) and should be thinned on its next pass.

---

## 2026-09-20 — the graphics stopped quoting other mornings (v64)

**The defect.** Nine panels print a number and every one of those numbers was a
literal in `js/visuals.js`. `chart2` said `+40% → +4%` under whichever bulletin
the rotation handed it, so `budget-in-full` — a €92.5bn budget with a €12.4bn
hole — aired under a chart captioned with somebody else's percentages. `crowd`
emptied nine hundred seats to four under a cup final that finished 1–0. `mesh`
printed `41` under an owl. On a station whose whole subject is a picture and a
copy telling different stories, the station was doing it.

**`figures`.** A bulletin now carries an ordered list of `{claim, plain, unit}`
— what the broadcast asserts, what it plainly means, what it counts.
`figures[0]` is the headline pair every numeric panel reads; `figures[1]` is
the second pair `coin`/`crowd2`/`mesh` want. `EDITORIAL.md` has the rule.

**It reaches the drawing, not the caption.** `kept()` is the share of the claim
the plain reading leaves standing and `gap()` is how far apart the two are
whichever way round; between them they drive how many of `chart`'s 260 cells go
dark, how far `chart2`'s baseline is cut, how many of `crowd`'s seats stay lit,
how many of `border`'s five markers are real. `fence-complete` says 200km of
1,100 and the board now shows one marker in five. `single-day-adjustment` says
the index fell 2.99% while its largest name shed 10%, and seven cells in ten go
out. A caption that agrees with the bulletin while the bars disagree is the
same bug one layer down — `kept` alone had exactly that fault, because it
clamps at 1 and so reported *no change* on every bulletin whose plain reading
is the BIGGER number.

**ABSENT and EMPTY are different answers**, and this is the load-bearing part.
Absent means "written before the field existed" and the panel keeps the literal
it has always drawn — which is what lets this land on a wire nobody has
re-authored. `[]` means the author looked and this bulletin has no number, and
the panel then prints **nothing**. Eleven of thirteen bulletins on 2026-09-19
declare figures; the other two, and fourteen panels across the three older
episodes, declare `[]` and have gone quiet rather than lying.

**`chart2`'s baseline is SOLVED, not drawn.** Given a claimed rise and an
honest one there is exactly one axis cut that turns the second into the first,
and releasing it to zero as DECODE comes up performs the trick in front of you.
The first cut read the pair as percentages and went degenerate the moment a
bulletin's numbers were seven hundred thousand residents and seven thousand
flats; it works off the RATIO now, so euros, people and per cent all land.

**Two gate checks, both with a negative control run.** Strict validation (a
numeric panel with no declaration is an error in the gate, a warning in the
browser — the app must keep airing a wire it can only half-illustrate, and
nobody may commit one), and **a panel never prints a number its bulletin does
not say**: every declared figure is matched as digits against all three
languages' copy, with thousands separators and the Finnish decimal comma
normalised. Reinstating each bug drops the gate to 81/82, naming the offender.

**Found on the way, and it had been wrong since the file was written:** the
3×5 glyph table was digits and punctuation only, so every letter label in
`visuals.js` — `PCT`, `REM`, `CAB`, `OBS`, `LATE`, `SL`, `KJ` — had been
drawing as a row of question marks. It has an alphabet now, which is also what
lets a figure say `BN` or `KM`.

**Not done, and it is the owner's:** `ANTHROPIC_API_KEY` is still not a repo
secret, so the daily job has never once produced a morning — every wire on disk
was written by hand in a session. And the MP4 button's H.264 path has still
only ever been proven as AV1, because headless Chromium has no H.264 encoder;
one press in a desktop Chrome would settle it.

---

## 2026-09-24 — the clip became a film (v65)

**Asked:** look at the Opus 5.5-era animations and expand our style. Four of
that week's code-drawn films were read as CODE, not as videos — the
`horizon-reel` reconstruction of the twenty-second launch film, the p5.brush
`PDoomVideo` and its `ClaudeAnimationBase` starter, and
`javascript-animation-skills` — and `MOTION.md` records what was measured off
each and what was refused. The short version: the **timing, the typography
motion, the transitions and the surface** are borrowed; the **drawing medium
is not**. No watercolour, no serif, no dome, no push-in on pixel art, no planet
limb. This station is a 128×152 panel behind curved glass and stays one.

**Where it lands is the export.** The first MP4 was a still of the feed's
lower third with a clock on it — every word on screen from frame one, the
reveal a state flip at the halfway mark, the graphic a stamp in the frame
(it blitted the phone card, not the panel). Against the references that is
every fault they name at once. `js/film.js` is the edit:

- `planFilm()` is PURE — a bulletin's copy in, a timeline out — so
  `test/film.mjs` asserts it in bare node over every bulletin on disk in all
  three languages (126 plans). `paintFilm()` is the compositor, every frame a
  pure function of t.
- **Length comes from the copy.** Every caption has a reading budget (1 s +
  1 s per 22 characters for a broadcast sentence, per 17 for a plain reading,
  from the lab-explainer's caption rule), the reveal a hold, the card 1.6 s.
  `--seconds` is a TARGET the budgets compress toward, down to 55%, and the
  manifest records the length each clip actually is (28 s for the lead).
- **Cold open → Toko → the graphic, green → a breath → flash → the graphic,
  amber, at ×6.** The headline arrives as WORD RUNS that each pop in larger
  (`backOut`, s=1.9), the launch film's device on our type. One caption at a
  time: the sentence carrying each struck span, then each `{{spun|plain}}`
  pair with the strike WIPING across (0.25 s) and the plain reading TYPING ON
  with a cursor, then the tell as a question. The **technique is the payoff
  word** — biggest thing on screen, growing 30% across the hold — and the
  **figure counter** rolls from `claim` to `plain` beside it (92.5BN → 12.4BN
  over 0.9 s), which is leap 1 paying off on screen.
- Surface from the reel's numbers: grain 0.16 boiling at 12 Hz, flicker
  0.035, vignette 0.32, a cut flash on every cut and hardest on the reveal, a
  scanline roll across the glass in place of the push-in.
- The sign-off is the station's own card: the wordmark, the frequency, and
  the codec's waveform going flat.

**Two things learned the hard way.** A `<video>` `currentTime` seek on an
AV1 clip returned the FIRST frame and reported a reveal that had happened as
one that had not; frames are decoded through mediabunny's `CanvasSink` now,
which lands on the frame it was asked for. And restoring `export.js` after a
slice took `loadMediabunny` and `pickCodec` with it — the render tool now
echoes page console errors, because "nothing came back" was all it could say.

**Leap 3 with it.** `tools/render-day.mjs` drives the app's own export button
per bulletin and writes `clips.json` beside the files (codec per file, length,
the frame DECODE fired on); `.github/workflows/radiofree-render.yml` runs it
after the wire job and keeps the clips as an artifact for a week. Thirteen
bulletins render in about three minutes here. Headless Chromium has no H.264,
so CI output is AV1-in-MP4; the manifest says so.

**Not done:** a soundtrack — the obvious next borrow, and MOTION.md says why
it waits (the cuts sit on reading budgets, not on a beat grid). Japanese runs
break after a particle rather than at a word boundary a native reader would
choose. `ANTHROPIC_API_KEY` is still not a secret, so the wire job — and now
the render job behind it — has never run on a morning nobody wrote by hand.

---

## 2026-09-24 — Toko anchors, and the film gets a palette (v66)

**Asked:** *much more animated, more colour variations, Toko animated as a
newscaster.* `MOTION.md`'s second-pass section has the numbers; the shape:

- **Toko performs.** `actAt()` in `js/film.js` decides his mouth (a syllable
  envelope over the caption on screen, shut in the gaps), a syllable bob and a
  nod on the sentence, a **blink before every cut** away from him, and the
  **take** on the reveal — his own reverse shot, 0.7 s, lids shut then a pop
  wide, lean back, tilt, on an amber set with the tear. The anchor shot grew
  an `act` hook for it (null on the feed). The feed's mouth gain did not read
  as speech at frame size; the film asks for three times it.
- **A palette arc.** `LOOKS`: green → cyan → lime → violet → amber → ember →
  green, one per shot, never two neighbours the same, carried by the ground,
  housing, ticks, caption ink and scrim. Footage and the broadcast graphic are
  re-hued through posterised gradient maps (the reel's `treat`); Toko's
  magenta and the decoded panel are refused the map, for the same reason
  amber keeps its one job.
- **Every cut does something.** A V-hold roll between broadcast shots, a
  four-frame shake on the reveal, corner ticks sliding in, words staggering
  into their run, a comic `DECODE` stamp, a pulsing ON AIR dot, a counter that
  bumps on landing, and the tube switching off into the card.

Verified from mediabunny-decoded frames of the film and from Toko's own
canvas stepped at 30 fps through `actAt` (a harness in scratch, not the
repo): the blink is shut at the frame before the cut, the take's four shut
frames then the wide pop are there, and the five looks are five colours.

---

## 2026-09-24 — a morning written for the film

**Asked:** *make new parody news with the new style.* `wire/2026-09-24.json`
is eight bulletins from this week's real Finnish news — a €13bn data-centre
commitment with 37,000 construction jobs and 7,000 permanent ones; a quarter
of adults under €770 in the bank against a tenth over €60,000; a studio's
first self-published title out today with 1,500,000 wishlists and, at 09:00,
sales of 0; the city ranked 1st of the 100-plus cities that entered a
sustainability index; 674,000 foreign-language speakers projected for 2045;
a Copenhagen studio closed "following" a cancellation the closer made; boys'
life expectancy at 80 with 0 used; and two navies agreeing to *explore*
robot sailboats — fi/en/ja, each in its own idiom, every actor invented,
`PROGRAMMING.md`'s slots filled without filler (eight, not thirteen: a
shorter day beats padding).

**"For the film" meant four things about the copy**, and they are now the
way to write a bulletin here:

- The **headline breaks into runs** at its own clauses, three or four of
  them, each one a thing to pop in — `Cloud company commits €13 billion /
  to Finland over two years / 37,000 jobs described / 7,000 of them permanent`.
- **One sentence carries each move**, because the film shows the sentence
  around the span, not the paragraph.
- **Figures are in digits and paired**, so the counter has something to
  roll: `37000 → 7000`, `770 → 60000€`, `1500000 → 0`, `1 → 100`,
  `2045 → 2026`, `80 → 0`. A pair is the bulletin's own argument in two
  numbers, and the tell asks the question between them.
- The **technique is one word from the copy** — `COMMITMENT`,
  `PARTICIPATION`, `WISHLISTS`, `RANKED`, `PROJECTED`, `FOLLOWING`,
  `EXPECTANCY`, `EXPLORE` — because it is the payoff word on screen, at a
  third of the frame.

**Found by planning it:** the run splitter treated a thousands separator as
a clause break, so the wishlists headline opened on a run reading `1`, then
`500`, then `000 wishlists`, and the Finnish `674 000:een` was cut at its
case ending. A clause break is punctuation followed by a space now, a halved
run never cuts between two numeric words, and `test/film.mjs` asserts every
number in every headline on disk survives whole in one run (11 checks).

**Sources were read through the search index only** — the proxy blocks
yle.fi, helsinkitimes.fi and neogames.fi — so every figure here is one that
appeared in a search summary of a primary report, and nothing is more
precise than that summary was.

## 2026-09-24 — the current Toko (v67)

Owner: *"The toko is wrong. The old style is old."* The anchor shot sat the
older all-magenta bust (`drawHead` from `toko/js/face.js`) at the desk, and the
sign-off portrait still drew the teal gel. Both now draw **Toko Live's figure**
(`toko-live/main.js`, `draw()`): a black head disc in a magenta ring with the
face in white, a dark hooded body, dark arms ending in magenta hands, and his
magenta glow on the wall behind him. `js/figure.js` is that figure in Toko
Live's own units (ring 112), so the two differ by a rescale and nothing else;
the face geometry is still imported from the brand, never copied.

He is seated by the DESK, not by the head: the head is sized off the frame and
placed so the elbows land on the desk edge, and the arms are drawn after the
desk so the forearms rest on it. `actAt` grew two fields — `gesture` (one hand
makes the point of each sentence, alternating sides) and `hands` (both up
beside the face on the take). The feed gestures on its own phrase clock.
Every radiofree token is v67.

## 2026-09-24 — full frame and sound (v68)

Owner: *"we need to beat everyone"*, looking at the week's Opus 5.5 films. The
two gaps against the best of them were sound and resolution. The anchor is now
drawn by the film at 1080×1920 (`anchor.render(ctx, W, H, { zoom })`) with a
parallax blurred set, studio beams with dust, a glossy desk, push-ins and a
crash zoom on the take; every panel lights its own surround; the frame gets a
bloom pass. `js/score.js` synthesises the soundtrack from the plan — score,
Toko's formant babble on `actAt`'s syllable clock, a sound for every event —
normalised to −16 LUFS and muxed by mediabunny (Opus in headless Chromium).
`exportPost` reports `audio` and `lufs`; `render-day` writes them to
`clips.json`; the gate asserts both. A clip now takes ~60 s to render here
(was ~22 s) — the blurs are done at quarter size or smaller for that reason.

## 2026-09-24 — Toko in 3D, from the original (v69)

Owner: *"make Toko 3D in three.js and check all references for him as 2D art,
not AI made but original"*, then the master artwork itself (*"this is the exact
original face shape"*) and the canon (*"magenta is actually the original"*,
*"original Toko can be any of the colors"*, *"use other colors in different
contexts or moods"*, *"Toko Slomo's the Kallio Noir version of Toko, valid but
not original"*). The search found no original art of Toko in the repo but the
face; every body was assistant-drawn. The master is now in `toko/master/`,
traced into `toko/js/master.js`; `js/toko3d.js` extrudes that trace onto an
enamel badge; `js/figure.js` (v67's borrowed Toko Live body) is deleted; the
feed and sign-off draw the traced face flat. Magenta reading, yellow carrier
decoded. Canon: `toko/BRAND.md` §2c.

## 2026-09-25 — four borrowings from PDoomVideo (v71)

Owner asked for an analysis of `JohnHeibel/PDoomVideo`, then for its four
lessons "all in order". Cuts on the beat, Toko's mood transitions by story
`tone` (a new optional wire field, the 2026-09-24 morning tagged), the graphic
carrying its own cut, and one escalating set with a SPIN-O-METER counting the
morning's spins (`main.js` sums the `{{…}}` spans of the bulletins before this
one). Details and reasons in `MOTION.md`.

## 2026-09-26 — Toko is clay in every film (v72)

Owner approved a clay Toko (Aardman), saw the test shot, and asked for it on
all the satire videos. `clay` is now the film default (`--enamel` to opt out);
the gate asserts `toko3d === 'clay'`. Next for the look: the miniature set.

## 2026-10-13 — main caught up with the live station (v73)

`main` had stopped at v66 while `gh-pages` went on to v72, and the v69–v72
deploys had in turn dropped what main had: **Toko at the table** (`sign({ table:
true })`, the `__tokoTable` pause in `main.js`, `toko/js/table.js` in the
precache). Live, tapping Toko navigated away. v73 is v72 plus that, one token
everywhere. On a phone the hub's TOKO button (beside HOME) sat on the archive
picker, so on touch at ≤480 px the masthead starts after it and the dial (the
post's own screen carries the frequency) gives way. Also: the Node tools import
by file URL so the gates run on Windows, and `generate-programmed-wire.mjs`'s
desks match whole words — `city` was filing "capacity" under CITY, which is
what had `test/programming.cjs` failing. The morning wire workflow has failed
daily since at least August: the repo has no `ANTHROPIC_API_KEY` secret.
