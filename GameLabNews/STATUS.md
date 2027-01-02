# GameLabNews — Current Status (22 Dec 2026)

## Channels & accounts (no passwords here — see the Vault / master sheet)
| Platform | Handle / address | Status |
|---|---|---|
| Gmail | thegamelabnews@gmail.com | Live (forwarding to tokomidorigames@gmail.com waiting on confirmation) |
| YouTube | @GameLabNews | Live |
| Bluesky | @gamelabnews.bsky.social | Live |
| X | @GameLabNews | Pending — Toko signs up from her phone |
| Instagram / TikTok | — | Not started |

## Creative direction
- 9:16 vertical comes first; 16:9 cut-downs are secondary.
- A sculpted 3D newscaster is on screen for 15–20% of the runtime; the other 80–85% is game/engine footage.
- "Simplified is better": keep the layout clean, use few on-screen words, and use proofread captions.
- Always use the real GL logo (see `toko/master/` / `branding/` in this repo — those folders are read-only).
- Chosen caster direction: **C · Faceted Anchor**, a low-poly human bust with glasses and a grey suit.

## UE 5.9 / UE6 roadmap tests (renders stay on the bot's box, not in git)
Box path: `/workspace/gamelabnews/ue_roadmap_tests/`
| File | What it is |
|---|---|
| ue_direct_short.mp4 | Straight engine-footage short, no caster |
| ue_toko_bulletin.mp4 | Bulletin version with the Toko caster |
| sculpt_newscaster/…/toko_newscaster_sculpt_test.mp4 | First sculpted newscaster test, compared against the existing look |
| sculpt_tests_v2/sculpt_v2_motion_reel.mp4 (~4 MB) | 16 s reel of 4 caster directions: A Vinyl, B Clay, C Faceted, D Swiss Minimal |
| anchor_c_ep/ue_roadmap_9x16_anchor_c.mp4 | **Latest:** 59.23 s 9:16 episode, caster on screen 18.23% of the time, male test VO (for internal review only) |

### Known polish item
- 0:45–0:49 (Beat 04): Epic's own title text wipes across the UE 5.8 clip and clashes with the captions. Swap in a clean clip during the final pass with Toko's voiceover.

### Next
- Toko records the narration from `scripts/ue_roadmap_9x16_anchor_c_script.md`. Then re-sync the anchor's lip movement and the captions to her voice.

## Files in this folder for comparison
- `scripts/`: recording and test scripts
- `sculpt_tests/`: comparison sheets, QA contact sheet, Three.js scene sources (sculpt v2 + anchor C), audit notes
- `CREDITS.md`: asset and tool credits (commercial/CC0 only)

## Episodes in review (Claude's side, 23 Dec 2026)
| # | Host | Length | Where |
|---|---|---|---|
| 03 Four numbers | **The anchor** (the owner's likeness). Four stories in one bulletin | 88 s | `episodes/03-four-numbers/` |
| 04 Keep the sand | **Toko**. *Sandcastle*, one developer | 37 s | `episodes/04-keep-the-sand/` |
| 05 Tiny patch | **Both**, talking to each other. Why a small fix is a huge download | 39 s | `episodes/05-tiny-patch/` |
| 01 So they dug | None, narration only. Yacht Club Games | 46 s | `episodes/01-so-they-dug/` |
| 06 Two doors | **Both**, two stories: a festival shuts and another opens; twenty laid-off developers now own their studio | 54 s | `episodes/06-two-doors/` |
| 02 The queue | **Parked** (owner, 23 Dec). *Food Devils* and Steam's review queue | 53 s | `episodes/02-the-queue/` |

- **Owner, 28 Dec:** asked whether they are ready for voice. **Yes: 03, 05, 04, 01, 06, in that order.** All lines to read are in `RECORDING_SHEET.md`. Three lines were softened to match their sources (04, 05, 06) and those films rebuilt; each `sources.md` has a second check dated 28 Dec and what is still to be read.
- **None is approved.** All six now have a guide voice and real recorded sounds (CC0). **The guide voice is never published:** the owner records the final one from each `script.md`.
- **Owner, 22 Dec:** the anchor's look is OK; voice and pacing needed much work. Toko must feel different from the anchor: **orange here, never like a golf ball, more anime**. Make separate videos for Toko, for the anchor and with no host, and combine the hosts too.
- **What that became:**
  - *Voice:* a new guide voice, about 200 words a minute instead of 116, written as talk. Several takes of every paragraph, and the best one is kept (`lib/narrate.py`).
  - *Pacing:* every cut, word and sound now hangs on a word of the voice (`lib/show.js`). Change the recording and the film re-times itself.
  - *Anchor:* halftone print, large squared glasses, and the glasses are screens: the numbers appear in the lenses and the camera dives through one into the next story.
  - *Toko:* flat manga ink (`lib/toko2d.js`): the traced face on an orange mask, a scarf, a hoodie, white gloves. Speed lines and big landing words instead of a news desk.
- The review cuts have game footage in them, so they go straight to the owner and never into git.
- **Owner, 23 Dec, after seeing all six:** "All are nice", the queue (02) least, so **02 is parked**. They could also run on **main GL's channel**. Two fixes for Toko: no black under the jaw, no earmuffs. **And the big one: no more drawings of many small items** (keys, people, icons): they look like generic AI.
- **What that became (23 Dec):** `lib/things.js`. One idea, one object, built in 3D and printed in the anchor's halftone ink: a cake and a blender, a door and a badge that becomes a key, a tape measure, a lamp with the game playing in its light. 03, 04, 05 and 06 are rebuilt with them. See them all in `tests/things.html`.
- **Two brandings from one film:** `--brand gl` renders with main GL's logo alone; without it the NEWS tag is on.
- See the designs side by side: `tests/variations.html` (five anchors, five Tokos), `tests/hosts.html` and `tests/toko.html`.
- **Needed from the bot:** the original GL logo file (`gl_logo_dark_transparent.png` in its `CREDITS.md`). `lib/gl-logo.svg` is a trace.
