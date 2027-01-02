# GameLabNews — Narrated News Format Plan

*Modeled on Toko's primary reference: **Wait, They Made That?** (`https://www.youtube.com/@WaitTheyMadeThat`, Channel ID `UCTTLW-9WB08BKm7WMXclHbg`)*

---

## 1. What Makes `@WaitTheyMadeThat` Work (Verified Dec 18, 2026)

Public channel stats: **11K subscribers · 255 videos**, regularly hitting **3,000–61,800 views per Short** on high-frequency uploads (multiple drops per day). Their channel bio states: *"Tech news that's hard to believe. I pick the stories and decide what's worth explaining... Motion graphics made with Claude. Narration by ElevenLabs."*

### Concrete Format Takeaways We Are Adopting
1. **One Surprising, Concrete Story Per Video (45–75 seconds):**
   - Never cram 5 unrelated headlines into a Short. Each Short isolates **one** strange, clever, or consequential thing in gaming — a weird piece of hardware, a hidden engine/design trick, a wild publisher decision, or a tiny studio shipping something impossible.
   - Verified durations on `@WaitTheyMadeThat`: `1:00` (*LEGO's $30 Smart Brick: Charger Not Included*), `1:18` (*Why Does Your Ethernet Plug Click?* — 61,869 views).
2. **Dead-Simple, High-Curiosity Title Formulas:**
   - `[Company/Studio] Made a [Thing] That [Unexpected Twist]` *(e.g. "8BitDo Made a Keyboard Dressed as a GameCube")*
   - `[Company] Took [Expected Feature] Out of [Product]` *(e.g. "Panasonic Took the Window Out of Its New Microwave")*
   - `The [Tiny Detail] Is Secretly a [Hidden Function]` *(e.g. "The Red Tipped Christmas Bulb Is Secretly a Switch")*
   - `Why Does [Familiar Gaming Thing] [Do That]?` *(e.g. "Why Does Your Ethernet Plug Click?")*
3. **Instant-Read Visual Thumbnail / Frame-1 Grammar:**
   - Dark matte charcoal backdrop (`#141418`), crisp centered hero object/diagram, and a **2–4 word bold condensed all-caps top headline** where **1–2 words sit inside a solid flat highlight bar** (e.g. `NO [CHARGER]`, `[IT BLINKS] ALL 50.`).
   - Zero cluttered collages, zero reaction faces.
4. **Diagrammatic Motion Graphics (Built in Code):**
   - Clean vector/Remotion motion graphics explain *how* the thing works (cutaways, spec callouts, price comparisons, timeline bars) in lockstep with the voiceover.
5. **Structured, Sourced Descriptions (Built for Trust):**
   - Every `@WaitTheyMadeThat` video description follows a clean 3-part template:
     1. **2-sentence plain-English summary**
     2. **Key facts** (6–8 crisp bullet points with exact numbers, dates, and specs)
     3. **Primary Sources** (direct links to official press releases, patents, Steam pages, or dev posts)
   - This aligns 100% with `toko/BRAND.md`'s rule: *"a persona is a stage, not a source."*

---

## 2. GameLabNews Show Architecture

### Tier 1 — Primary Engine: Narrated Gaming News Shorts (50–75s, 9:16 Vertical)
- **Cadence:** Start at **3x/week** (Mon / Wed / Fri, 17:00 EET / UTC+2), scalable to 5x/week once templates are dialed in.
- **Platforms:** YouTube Shorts (primary), X native video, Bluesky video, Instagram Reels & TikTok (Phase 2).
- **Beat Sheet (60s target, ~140–160 spoken words):**
  - **0:00–0:05 — Cold Hook:** State the unbelievable or concrete premise immediately. Frame 1 shows the bold 2–4 word headline + highlight bar + hero graphic.
  - **0:05–0:22 — The What (Specs & Proof):** Exact numbers, release date, price, or mechanic shown via animated callouts and on-screen primary source tag.
  - **0:22–0:42 — The How / Why It Works (The "Lab" Cutaway):** Motion-graphics diagram breaking down the hidden mechanism, business logic, or engineering trade-off.
  - **0:42–0:55 — The Human Side / Builder Takeaway:** What this means for players or indie devs — no corporate PR spin.
  - **0:55–1:00 — Closing Card:** Clean `gamelab news.` minimalist card + source cue.

### Tier 2 — Weekly Flagship (Optional Phase 2): "The Lab Report" (6–8 min, 16:9 Horizontal)
- Launches after the first 10–15 Shorts validate topic resonance.
- Bundles 3 deeper stories of the week + a 60-second Rapid Patch Ticker + one human-side editorial, reusing the same motion-graphics component library.

---

## 3. Narration & Caption Pipeline (Placeholder -> Final Voice)

Following Toko's proven workflow from her kids history channels (*Time Machine Club / Aikakoneklubi*):

1. **Stage 1 — Script & Source Pack (`sources.md` + `script.md`):**
   - Research and verify every number/date from at least one primary source (official announcement, SteamDB/Steam page, patent, dev post, regulatory filing).
   - Write a tight, spoken-cadence script (~145 words for 60s) in GL's plain, concrete register.
2. **Stage 2 — Internal Review Cut (Placeholder Narration ONLY):**
   - Generate a temporary review voiceover using **`edge-tts`** (or local scratch TTS) **strictly for internal timing, pacing, and motion-graphics review**.
   - Every review render carries a visible corner watermark: `INTERNAL REVIEW — PLACEHOLDER VOICE — DO NOT PUBLISH`.
   - Placeholder TTS is **never** published on any channel.
3. **Stage 3 — Toko Review & Final Voiceover:**
   - Toko reviews the cut, approves or edits script lines, and either:
     - **Records her own narration** (preferred — authentic human voice, zero TTS licensing overhead), **or**
     - Explicitly approves a **commercially licensed TTS** voice.
4. **Stage 4 — Re-Align Captions & Final Render:**
   - Run word-level forced alignment / transcription on the **final** voiceover track and re-time all motion-graphics cues and on-screen captions to match exact word timestamps.
   - Verify `CREDITS.md` and video description links.
5. **Stage 5 — Toko Publish Sign-Off:**
   - Publish only after Toko's explicit greenlight. **Never delete published videos.**

---

## 4. Commercial / CC0 Tool & Asset Stack (Zero NC Licenses)

| Layer | Approved Tools / Assets | License Rule |
|---|---|---|
| **Motion Graphics & Video** | Remotion (code-driven motion graphics, matching `@WaitTheyMadeThat`'s Claude-built approach) + FFmpeg + Blender | Open-source / commercial-safe (verify Remotion commercial threshold if revenue scales) |
| **Typography** | Space Grotesk, Barlow Condensed, Inter, IBM Plex Mono, Noto Sans JP | **SIL OFL 1.1** (commercial use permitted, no redistribution of Toko's proprietary logotype font) |
| **Music & SFX** | CC0 / Public Domain packs (Freesound CC0-only filter, Kenney.nl CC0 UI/click chimes) or original synthesized Web Audio stings | **CC0 or paid commercial license only — strictly NO CC-BY-NC / CC-BY-NC-SA** |
| **Visuals / Stills** | Original vector diagrams, press-kit / official product stills used under editorial news commentary with explicit credit, or CC0 textures | Every external asset logged in `CREDITS.md` + episode description |
