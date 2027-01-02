# GameLabNews

**GameLabNews** is a new narrated gaming news channel under Toko Midori's **Gameplay Laboratory (GL)** brand.

## Purpose & Positioning
- **Main GL (`@GameplayLaboratory`):** Short game-design teardowns, indie mechanic spotlights, and deep dives into how games work.
- **GameLabNews (`@GameLabNews`):** Fast, tightly scripted, narrated gaming-industry, hardware, and dev-culture news — modeled on the pacing and visual clarity of `@WaitTheyMadeThat` while carrying Gameplay Laboratory's Swiss-minimalist brand DNA and Toko Midori's editorial voice.

## Operating Rules (Non-Negotiable)
1. **Repo scope:** All GameLabNews work lives **strictly inside `GameLabNews/`** in `mbace1/Suds-Jack`. Every other folder in `mbace1/Suds-Jack` (including `toko/BRAND.md` and `toko/master/`) is **read-only reference**.
2. **Branch & PR workflow:** Never push directly to `main`. All changes go via branch + Pull Request and are merged **only with Toko's explicit OK**.
3. **Sign-off gate:** Toko approves everything before it goes live — every PR merge, published video, external post/share, or spend.
4. **Account sign-ups** *(owner's update, Dec 18, 2026)*: one of the Grok bots will likely create the GameLabNews social channels. Every account's details (handle, sign-up email, recovery info, login) are saved to the **main password document in the owner's Google Drive** and nowhere else. **No credential, recovery code or sign-up email is ever written into this repository, a PR, a commit message or a chat log.** `HANDLES.md` records only public facts: which handle was taken on which platform, and the date. Creating an account is still an external action: the owner's go-ahead comes first.
5. **Licensing:** Publish **only commercially licensed or CC0 tools and assets**, all credited in `CREDITS.md` and video descriptions. **Zero NC (Non-Commercial) licenses.**
6. **Narration workflow:** Internal review cuts may use temporary placeholder narration (e.g. `edge-tts`, explicitly marked non-commercial / internal review only) so Toko can approve pacing and visuals. Before publishing, Toko records her own narration (or approves a commercially licensed TTS), and word-level caption timing is re-aligned to the final voiceover.
7. **Published videos:** **Never delete published videos.**

## Launch Status (owner, Dec 18, 2026)
The format copied from GL and the reference channels is enough to **start the channel**. Launch runs on `FORMAT_PLAN.md` as written. The on-screen Toko host (`TOKO_HOST.md`) stays in testing and is not a launch dependency.

## Document Index
| File | What It Covers |
|---|---|
| [`START_HERE.md`](START_HERE.md) | **Read first.** Reading order, the brand on one screen, the phased plan, and what is for later |
| [`ideas/`](ideas/README.md) | **Add ideas here**, one file each |
| [`RECORDING_SHEET.md`](RECORDING_SHEET.md) | **For the owner's voice:** every line of the five films, in the order to record them |
| [`STATUS.md`](STATUS.md) | Where things stand: accounts, tests, what is next |
| [`BRAND_BRIEF.md`](BRAND_BRIEF.md) | Gameplay Laboratory's verified public look & channels, Toko's `toko/BRAND.md` canon, and GameLabNews's visual/editorial adaptation |
| [`FORMAT_PLAN.md`](FORMAT_PLAN.md) | Narrated news format modeled on `@WaitTheyMadeThat`, beat structure, placeholder-to-final narration workflow, cadence, and licensing stack |
| [`HANDLES.md`](HANDLES.md) | Verified social handle & domain availability (as of Dec 18, 2026) plus ready-to-paste profile copy for Toko's manual sign-ups |
| [`EPISODE_IDEAS.md`](EPISODE_IDEAS.md) | First 5 pilot & launch episode concepts with working titles, hooks, visual beat sheets, and sourcing/licensing notes |
| [`TOKO_HOST.md`](TOKO_HOST.md) | The Toko newscaster clips that already exist, where they live, how they fit this plan, and the decisions still open |
| [`episodes/00-trailer/`](episodes/00-trailer/README.md) | Episode 00, the channel trailer: silent review cut, script, and the code to copy for the next episode |
| [`pitches/2026-12-22/`](pitches/2026-12-22/PITCHES.md) | Six story pitches, frames for the top three, a motion test, and the coverage rules |
| [`episodes/01-so-they-dug/`](episodes/01-so-they-dug/script.md) | Episode 01, Yacht Club Games: script, sources and code. The first in the printed look, with real game footage |
| [`episodes/02-the-queue/`](episodes/02-the-queue/script.md) | Episode 02, *Food Devils*: no host. Script, sources and code |
| [`episodes/03-four-numbers/`](episodes/03-four-numbers/script.md) | Episode 03, a four-story bulletin **with the anchor**. Script, sources and code |
| [`episodes/04-keep-the-sand/`](episodes/04-keep-the-sand/script.md) | Episode 04, *Sandcastle*, **with Toko**. Script, sources and code |
| [`episodes/05-tiny-patch/`](episodes/05-tiny-patch/script.md) | Episode 05, why a tiny patch is a huge download, **with both hosts**. Script, sources and code |
| [`episodes/06-two-doors/`](episodes/06-two-doors/script.md) | Episode 06, two stories about shut doors, **with both hosts**. Script, sources and code |
| `lib/` | `print.js` (the look), `show.js` (cuts the film to the voice), `host.js` (the anchor), `toko2d.js` (Toko), `things.js` (single 3D objects, printed), `narrate.py` (the guide voice, and the timing), `mix.py` and `sounds/` (real CC0 recordings), `footage.mjs` (fetches official Steam trailers and Bluesky videos), `render.mjs` (the renderer), `make_script.py` (writes `script.md`), and `gl-logo.svg`. **Copy episode 01 for one story, 03 for a bulletin, 04 for Toko, 05 for a conversation** |
