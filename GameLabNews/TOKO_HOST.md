# GameLabNews — Toko as host: what already exists

> **Status (owner, Dec 18, 2026): TESTING. Not part of the launch.** The host still needs two bots working together, so the channel starts without it, on the narrated motion-graphics format in `FORMAT_PLAN.md`. Nothing below blocks an episode.

*Added Dec 18, 2026 from the Radio Free Helsinki studio session. This file records work done before this folder
existed, so it is not lost and not redone. Nothing here is approved for publishing.*

---

## 1. What was built (Dec 5–8, 2026)

The owner asked for gaming-news clips with **Toko as a newscaster**, to be spliced with real gameplay.

| Item | State | Where (branch `claude/radio-free-helsinki-pvtsw5`) |
|---|---|---|
| Newscaster look | **Chosen by the owner:** flat 2D, heavy CRT filter, grey suit, orange mask ("4 orange is best") | `radiofree/studio/art-motion/gl/tokoclips/flat.js` |
| Clip set | 22 clips in three layouts: `desk` (full frame), `slot` (lower third), `head` (corner) | `gl/tokoclips/out/{desk,slot,head}/orange/` |
| Renderer | One command renders any colour, layout or clip | `gl/tokoclips/render.mjs`, `README.md` |
| Sample episode | Clips cut with recorded Suds Jack gameplay | `gl/tokoclips/sample/gl-sample-orange.mp4`, `sample.sh` |
| Floating low-poly head | Alternative host modelled on the owner's two public speaker photos, version 3. No motion test yet | `flat.js`, `?head=face&host=float` |

Rejected on the way, so nobody rebuilds them: the clay 3D studio, the tan 80s suit, the light-blue-on-white mask.

The chosen look, as a render query: `style=flat&accent=f07d12&suit=8a8d93&disc=f07d12&ink=f1eee6`.

## 2. Where this meets the launch plan, and where it does not

| Topic | Launch plan (this folder) | Existing work | Suggested resolution |
|---|---|---|---|
| **Format** | Narrated motion graphics, no host on screen | Toko on screen, cut with gameplay | Not a conflict: use the host clips as the cold open, the closing card and the `head` corner bug over the motion graphics. Owner to confirm. |
| **Accent** | Option A `#FB5416` (GL's dot) or Option B cyan `#33B2D2` | Orange mask at `#F07D12` | If Option A is chosen, re-render the set at `#FB5416` so there is one orange. It is one flag: `--query accent=fb5416&disc=fb5416`. |
| **Flat colour rule** | `toko/BRAND.md` §3: no gradients, no shadows | The CRT pass adds scanlines, a vignette and glare | The owner asked for the CRT filter by name. Keep it on the host clips; keep the wordmark and closing card clean. |
| **Toko's body** | Brief cites the traced master face only | The suit and body are not canon (`toko/BRAND.md` §2c) | The owner asked for the newscaster body. Treat it as this channel's costume, not as a change to the canon. |
| **Sound** | CC0 or synthesised stings | None yet: the clips are silent | Synthesise in code, as the RFH films do. No sampled audio, no licences to track. |
| **Narration** | Placeholder voice, then the owner's own | None | Unchanged. The host's mouth runs on a syllable clock, so it can be re-timed to any final voiceover. |

## 3. Open decisions (the owner's)

1. ~~Host on screen, or motion graphics only, or both.~~ **Decided Dec 18: motion graphics only for launch; the host stays in testing.**
2. ~~One orange.~~ **Decided Dec 18: `#FB5416` for now.** When the host is next tested, re-render it at `#FB5416` (`--query accent=fb5416&disc=fb5416`).
3. The floating head: motion test as it is, or square the jaw first. Or drop it.
4. Whether the clip tooling moves into `GameLabNews/` on `main`. Today it lives on the RFH studio branch and is not on `main`; the clip set is about 74 MB.

## 4. Useful from the RFH studio

- **The checked build pipeline** (`radiofree/studio/art-motion/pipeline/`): measures caption widths, reading time, loudness (−14 LUFS) and true peak before a film is delivered. A news Short can run through it unchanged.
- **Sourcing rule that held up:** every on-screen claim carries its source in the copy file, and a claim read only as a headline is marked unchecked. This matches "a persona is a stage, not a source".
- **Study of eight code-video repos** (`radiofree/studio/art-motion/plan/TOOLS-VIDEO-CODE.md`), with a ranked list of what to adopt. One of them has no licence: copy nothing from it.
