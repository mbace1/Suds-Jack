# GameLabNews — Unreal Engine 5.9 & UE6 Roadmap Video Tests: Credits & Licensing

**Produced:** December 18, 2026  
**Project:** GameLabNews (Gameplay Laboratory)  
**Outputs:**
- `ue_direct_short.mp4` (1080×1920, 9:16 vertical, 30 fps)
- `ue_toko_bulletin.mp4` (1920×1080, 16:9 widescreen, 30 fps)

---

## 1. Editorial Sources (Verified Facts)
1. **Epic Games — Unreal Engine 5.9 Released (Dec 10, 2026)**  
   Official announcement on Epic Developer Community Forums:  
   https://forums.unrealengine.com/t/unreal-engine-5-9-released/2880274
2. **Epic Games — State of Unreal 2026: Top news from the show (June 17, 2026)**  
   https://www.unrealengine.com/news/state-of-unreal-2026-top-news-from-the-show
3. **Epic Games — The road to Unreal Engine 6 (Marcus Wassmer, June 11, 2026)**  
   https://www.unrealengine.com/news/the-road-to-ue-6 (archived copy verified at https://web.archive.org/web/20260621132509/https://www.unrealengine.com/news/the-road-to-ue-6)
4. **Epic Games — Unreal Engine 5.8 is now available (June 23, 2026)**  
   https://www.unrealengine.com/news/unreal-engine-5-8-is-now-available

---

## 2. Official Video Footage (Editorial News / Press Use — Credited On-Screen)
1. **Unreal Engine 5.9 Feature Highlights** — Official *Unreal Engine* YouTube channel (Epic Games, Dec 2026)  
   https://www.youtube.com/watch?v=x2YWe9HJlOw
2. **Unreal Engine 5.8 Feature Highlights** — Official *Unreal Engine* YouTube channel (Epic Games, June 17, 2026)  
   https://www.youtube.com/watch?v=ExFF5gXVhDU

All footage segments are credited on-screen as `SOURCE: EPIC GAMES / UNREAL ENGINE`.

---

## 3. Brand Artwork & Identity
1. **Gameplay Laboratory Logo** (`gl_logo_dark_transparent.png`, `gl_logo_white_bg.png`) — Owned by Toko Midori / Gameplay Laboratory.
2. **Toko Midori Masked Persona Artwork** — Canonical traced vector outlines (`toko/js/master.js`) and brand specification (`toko/BRAND.md`) from `github.com/mbace1/Suds-Jack` (read-only reference). Owned by Toko Midori / Toko Midori Games™.

---

## 4. Typography, Software & Audio (Commercial / Open-License Only — Zero NC Licenses)
- **Motion Graphics & Video Rendering:** Remotion (`remotion`, `@remotion/media`, `@remotion/google-fonts`), FFmpeg.
- **Typography:**
  - *Plus Jakarta Sans* — SIL Open Font License 1.1 (commercial use permitted)
  - *Space Grotesk* — SIL Open Font License 1.1 (commercial use permitted)
  - *JetBrains Mono* — SIL Open Font License 1.1 (commercial use permitted)
- **Background Music Bed:** Custom-synthesized procedural ambient editorial pad generated locally in Python (100% original / CC0 equivalent, zero third-party samples, zero NC licenses).
- **Voiceover (TEMPORARY TEST ONLY):** Generated via `edge-tts` (`en-US-AvaNeural`) strictly for internal creative review. **DO NOT PUBLISH** with `edge-tts` audio — replace with Toko Midori's recorded narration using `ue_direct_short_script.md` and `ue_toko_bulletin_script.md` upon approval.

---

## 5. Anchor C · Faceted 9:16 Test Episode (`ue_roadmap_9x16_anchor_c.mp4`)
- **3D Newscaster Engine:** Three.js r167 (MIT License) rendered headlessly via Chromium / Playwright-core (Apache-2.0). Custom procedural faceted human anchor geometry (100% original procedural Three.js code, zero third-party models or NC assets).
- **2D Overlays & Compositing:** Python Pillow (MIT-CMU License), FFmpeg (LGPL/GPL CLI tool).
- **Typography:** *Inter*, *Space Grotesk*, and *JetBrains Mono* — SIL Open Font License 1.1 (commercial use permitted).
- **Brand Logo:** Official Gameplay Laboratory transparent logo (`/workspace/gamelabnews/brand/gl_logo_dark_transparent.png`), owned by Toko Midori / Gameplay Laboratory.
- **Official Video Footage (Credited On-Screen as `SOURCE: EPIC GAMES / UNREAL ENGINE`):**
  - *Unreal Engine 5.9 Feature Highlights* (Epic Games, Dec 2026) — https://www.youtube.com/watch?v=x2YWe9HJlOw
  - *Unreal Engine 5.8 Feature Highlights* (Epic Games, June 2026) — https://www.youtube.com/watch?v=ExFF5gXVhDU
- **Background Music Bed:** Original procedural stereo ambient editorial pad synthesized in Python/NumPy (100% original / CC0 equivalent, zero third-party samples, zero NC licenses).
- **Voiceover (NON-COMMERCIAL / TEMPORARY INTERNAL REVIEW ONLY — DO NOT PUBLISH):**
  - Generated via `edge-tts` (`en-US-BrianNeural`) strictly for internal creative review and lip-sync timing verification.
  - **DO NOT PUBLISH** with `edge-tts` audio — replace with Toko Midori's final recorded narration using `ue_roadmap_9x16_anchor_c_script.md` before publishing.

---

## 6. Episodes 01 to 06 (Claude's side, 23 Dec 2026)
- **Drawing, hosts and rendering:** original code. Three.js r167 (MIT), vendored in `lib/vendor/`. Headless Chromium through Playwright (Apache-2.0). FFmpeg.
- **Typography:** Inter, IBM Plex Mono (SIL OFL 1.1).
- **Footage:** listed per episode in `footage.json` and `sources.md`, and credited on screen. Episodes 05 and 06 have none.
- **Sound:** real recordings, all CC0, listed in `lib/sounds/CREDITS.md`.
- **Guide voices (review only, never published):** Chatterbox Turbo (Resemble AI, MIT), through its ONNX export. The voices it follows are synthetic ones made with Kokoro-82M v1.0 (Apache-2.0): **no real person's voice was copied.** Takes are checked with Whisper small.en through faster-whisper (both MIT). The final voice will be the owner's.
- **Anchor's likeness:** the owner's own, at the owner's request. The reference photos are not in this repo.
- **Toko:** the face is the traced master, `../toko/js/master.js`. The manga body is a drawing for this channel, not canon.
