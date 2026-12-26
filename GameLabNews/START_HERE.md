# GameLabNews — start here

> **Adding an idea or a detail?** Ideas go in [`ideas/`](ideas/README.md), one file each. News about the channel itself goes in [`STATUS.md`](STATUS.md).

*For any bot or person picking this channel up. Read this page first; it says what to learn, in what order, and what
is for later. Owner's direction, Dec 18, 2026: know the host work, but know the **branding and the plans** best.*

---

## 1. Reading order

| # | Read | Why | Weight |
|---|---|---|---|
| 1 | `BRAND_BRIEF.md` | What the channel looks and sounds like | **Learn fully** |
| 2 | `../toko/BRAND.md` §2c, §3, §7, §7b | The canon behind the brief: the face, the colours, the rules, the channels | **Learn fully** |
| 3 | `FORMAT_PLAN.md` | The episode: beats, runtime, narration steps, licences | **Learn fully** |
| 4 | `EPISODE_IDEAS.md` | The first five episodes | **Learn fully** |
| 5 | `README.md` | The operating rules and the sign-off gate | **Learn fully** |
| 6 | `HANDLES.md` | Which handles are free; where logins go (never here) | Know it |
| 7 | `TOKO_HOST.md` | The on-screen host that exists in testing | Know it exists; do not build on it yet |

## 2. The brand on one screen

- **Name and mark:** `gamelab` heavy over `news.` thin, with one accent dot. It copies Gameplay Laboratory's `gameplay / laboratory.` so the two read as sisters.
- **Ground:** dark slate `#141418`. **Accent:** one flat colour, used as the dot and as a solid bar behind one or two headline words. **Accent for now: GL's orange `#FB5416`** (owner, Dec 18, 2026).
- **One accent per video, as main GL does it.** Watched on Bluesky, 18 Dec: GL gives each video one accent for the hook bar, the border, the beat tags and the end card. Measured: orange `#FF5413` (its default now), pinks `#EE76C7` and `#E93EAC`, mint `#3FDEAB`; cyan and yellow seen but not measured. News starts on orange only. A second colour needs the owner's OK and a stated meaning (for example, one colour per news beat).
- **Borrow GL's skeleton.** Hook in two lines with the second in the accent bar; a title card; three or four numbered beats; an end card whose top half is the flat accent. The full breakdown is in `GameplayLaboratory/START_HERE.md` on branch `claude/radio-free-helsinki-pvtsw5`.
- **No gradients, no drop shadows, no tints** in the mark or the headline bar.
- **Voice:** compressed, concrete, no hype. A title states the exact thing: *"the pinball has a gun."*
- **Toko has no face of a person.** Only the traced master face is original. Never invent a body, a photo or a quote for Toko.
- **A persona is a stage, not a source.** Every claim on screen has a primary source, linked in the description.
- **Carrier colours are a fixed set of nine**, defined in `../toko/js/palette.js` (`STICKER`): green `#12783A`, red `#E0141B`, sky `#4CB7E2`, orange `#F07D12`, blue `#1149A6`, yellow `#F5C400`, purple `#7C1D96`, lime `#8DC21F`, pink `#EC1A7C`. Magenta `#F0027F` is the original.

> **Check before use:** `BRAND_BRIEF.md` lists yellow `#FFCC00` and cyan `#33B2D2` as measured off the master artwork. `palette.js` gives yellow `#F5C400` and sky `#4CB7E2`. Where they differ, the code is the canon. The cyan in the brief's "Option B" should be read as sky `#4CB7E2` unless the owner says otherwise. GL's own dot, `#FB5416`, is GL's colour and is not one of Toko's nine.

## 2b. What we cover (owner, 22 Dec 2026)
- **No Sony coverage:** no PlayStation, no Sony-owned studio.
- All other games news and related tech. **Lead with indies and people.**
- **The kind of story to look for (owner, 22 Dec):** a small studio or a person with something at stake, told through real numbers, like Yacht Club Games. Any news peg will do.
- **Look rules (owner, 22 Dec):** the print filter goes on the drawings only. The logo and the words stay clean. Use main GL's real logo with a NEWS tag under it.
- **One idea, one object (owner, 23 Dec):** never a crowd, a grid or a row of small drawn items to show a number. They read as generic AI. Find the one object that carries the idea and print it big (`lib/things.js`; all of them in `tests/things.html`).
- **Footage:** use real pictures or video of the game whenever they exist, from the studio's official trailers, credited on screen. `lib/footage.mjs` fetches them. Never commit footage, or a video that contains it: this repo is public.
- **Sound (owner, 22 Dec):** no typical AI sound effects. Real recordings only, and a thing makes its own sound. Rules and credits: `lib/sounds/CREDITS.md`.
- **Voice:** the owner's, recorded later. Until then a guide voice stands in, for review only. **The voice comes first:** `timing.json` holds the time of every spoken word, and every cut, caption and sound hangs on a word.
- **Hosts (owner, 22 Dec), three ways to make a video:** the anchor for bulletins, Toko for one story told fast, and no host for the short ones. Both hosts can share one. Toko is orange here, more anime than news, and never looks like a golf ball.
- Current pitches, and the look proposed for real episodes: `pitches/2026-12-22/PITCHES.md`. It moves from the dark slate of the trailer to one flat colour per video; not approved yet.

## 3. The plan, in phases

| Phase | What | Needs |
|---|---|---|
| **1. Launch** (now) | Narrated motion-graphics Shorts, 50–75 s, one story each. Episode 00 first, then 01–04 | Accounts created; the owner's sign-off on each video |
| **2. Rhythm** | Three a week. Learn which beats and titles hold viewers, and write that down here | Ten or more published Shorts |
| **3. Host tests** | Try the Toko host as cold open, closing card or corner bug. Compare against the same episode without it | Phase 2 numbers; two bots working together |
| **4. Advanced** | The weekly long-form "Lab Report"; gameplay splices; the floating head; other carrier colours for other beats | The owner asks for it |

Do the phases in order. Phase 3 and 4 ideas are welcome as notes; they are not work to start.

**Where phase 1 stands (22 Dec 2026):** Episode 00 exists as a silent review cut in `episodes/00-trailer/`, waiting for the owner. Its `README.md` says how to build the next one from it. It is not approved: do not publish it.

## 4. How to learn from what is published

- After each video, add one line to a `LOG.md` in this folder: title, date, length, the hook used, and what the numbers said after a week. Facts, not guesses.
- Take lessons from main GL's own posts first: they are the closest evidence of what this audience watches.
- When a rule in these files turns out wrong, change the file in a PR and say why. Do not work around it quietly.

## 5. Hard limits (repeated from `README.md` because they matter most)

- Nothing is published, posted, merged or paid for without the owner's explicit OK.
- No login, recovery code or sign-up email in this repository, ever. They go to the main password document in the owner's Google Drive.
- Placeholder narration is never published.
- Only commercially licensed or CC0 assets. No non-commercial licences.
- Published videos are never deleted.
