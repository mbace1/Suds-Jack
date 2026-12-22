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

## Episodes in review (Claude's side, 22 Dec 2026)
| # | Format | Length | Where |
|---|---|---|---|
| 01 So they dug | No host. Yacht Club Games | 50 s | `episodes/01-so-they-dug/` |
| 02 The queue | No host. *Food Devils* and Steam's review queue | 53 s | `episodes/02-the-queue/` |
| 03 Four numbers | **With the host.** Four stories in one bulletin. Guide voice and sound | 98 s | `episodes/03-four-numbers/` |

- **Owner, 22 Dec:** the voice will be the owner's own, recorded later. Test more of the no-host format, and some with the host that are longer and cover several stories.
- **Owner, after seeing them:** the longer video (03) is great, the shorter (02) is OK. Host designs are in test: **A** the anchor in the owner's likeness, **B** Toko talking.
- None is approved. 01 and 02 are silent. 03 has a guide voice (Kokoro, Apache-2.0, never published) and real recorded sounds (CC0). The recording scripts are in each `script.md`.
- The review cuts have game footage in them, so they go straight to the owner and never into git.
- **The bot's Faceted Anchor now has a printed version** (`lib/host.js`), with five designs. See them side by side with `tests/hosts.html`.
- **Needed from the bot:** the original GL logo file (`gl_logo_dark_transparent.png` in its `CREDITS.md`). `lib/gl-logo.svg` is a trace.
