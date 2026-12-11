# Eight "films with code" repos: what this studio should adopt (11 Dec)

Owner, 11 Dec: pasted a post listing eight GitHub repos and asked "Can you use these...". All eight exist and were
read from shallow clones OUTSIDE this repo (`/home/user/<owner>/<repo>`). Nothing is vendored and no film changed.
They were read as data: no install script, hook or package script of theirs was run. One proof was run with our own
script (`tools/blender_proof.py`). Machine: 4 CPU cores, 15 GB, no GPU, Chromium + Playwright, ffmpeg, node 22, uv.

Short answer: **yes, as ideas and one new renderer; no, as drop-in tools.** Five of the eight are Remotion (React)
skills for product promos, a different stack from ours; their craft rules transfer, their code does not. Two are raw
canvas/three.js like us. One (Escapement) drives Blender, and Blender does run here on the CPU.

## 1. sarpstar/cinecode (MIT, commit 610a850)
- **What:** an agent skill (prompts + ~40 Python/Node helper scripts) that takes an idea to an MP4 through gated steps.
  Render path: one HTML file (canvas/Web Audio) for "Quick", three.js for "Film", captured with headless Chrome.
- **Runs here:** partly. The render path is the same kind as ours. **Do not install it as a skill:** its `SKILL.md`
  registers UserPromptSubmit / Stop / PreToolUse hooks that run node on every tool call. Read it, don't load it.
- **Ideas to adopt:**
  1. **The camera line** (`references/camera-moves.md`): every shot's camera is written as "name, seconds, easing,
     target", from a fixed vocabulary of ~20 named moves with what the viewer FEELS and default durations, plus speed
     words with numbers (slow = subject size changes ≤ 10%/s). We describe camera moves in prose per film.
  2. **The finish table** (`references/finish.md`): light / lens / air / material / geometry / motion / post devices,
     each with what it lifts and what it hurts, and a per-scene "Finish line" saying which are on and why.
  3. **The jury** (`references/jury.md`): six questions answered with a timecode (hook in 2 s? hero moment? any
     generic frame? weakest five seconds? do the three biggest cuts have their hit? does any line read as generated?),
     then at most three fixes and one anchored score. Cheaper and sharper than our "what looks weak" lists.
  4. A dated list of visual clichés to avoid (`references/looks.md` §8) and "steer first": name what code draws badly
     (realistic people, animals) before promising it.
- **Not usable:** the hooks; its TTS/asset-search scripts need network we don't have.

## 2. kiselas/every-frame-is-code (MIT, commit 603357f)
- **What:** a skill plus a small runtime: `runtime/film.js` (shot timeline), `runtime/pixel.js` (fixed palettes,
  dithering, Mode 7 floor, "make anything pixel art" post pass), `runtime/pixel-fx.js` (demoscene: plasma, tunnel,
  rotozoom, copper bars, metaballs, starfield), `runtime/chip.js` (chiptune and 8-bit SFX from text/MML), and
  `render/` (Puppeteer render, contact sheet, `analyze.mjs` reference breakdown, beat map).
- **Runs here:** yes in principle (canvas + headless Chrome + ffmpeg, the same as `pipeline/render.mjs`). Not run.
- **Ideas to adopt:**
  1. **`chip.js` for GL NEWS sound**: the GL clips are silent; a chiptune sting and 8-bit SFX written as text fits
     the CRT newsroom exactly. MIT, 26 KB, no dependencies: the best candidate to vendor (with VENDOR notes).
  2. **`pixel.js` / `pixel-fx.js` for GL**: palettes, ordered dither, dithered transitions and demoscene backdrops
     for the screen wall behind Toko; our `flat.js` hand-rolls a weaker version.
  3. **`render/analyze.mjs`**: measure a reference video (shot lengths, cuts per 10 s, how firmly cuts follow the
     beat). Useful when the owner says "like this one".
  4. Shader transitions (burn dissolve, luma wipe, chromatic split) and the stateless particle recipe.
- **Not usable / already have:** its QA checklist and contact sheets duplicate ours.

## 3. Vincentwei1021/video-shotcraft (Apache-2.0, commit 24243ef; read without media)
- **What:** a Remotion skill for product promos: 124 "shot recipe cards" (camera, data, effects, interaction,
  typography, transition, opening, outro...), each with intent, timing in frames and a demo; a finished template;
  beat-sync and sound-design methods; an independent final review.
- **Runs here:** the Remotion demos could (npm install), but it is 208 MB and built around webpage captures. Not run.
- **Ideas to adopt:**
  1. **Shot cards as a format**: one card = one move with numbers (e.g. crash-zoom: 6-frame ease-in push, 3-4%
     pull-back anticipation 6-8 frames before, overshoot settle or impact shake with τ≈1.8 frames, hold ≥ 45 frames
     after). We should keep our own small card set for the moves we reuse (pin drop, dive, price-tag swing, stamp).
  2. **Beat sync done properly** (`references/music-beat-sync.md`): fit a least-squares grid to detected beats (the
     tempo scalar is off by 2%), write the timeline in BEATS not frames, cap full-frame hits at ≤ 3 per film, and
     after rendering measure the audio transients against the designed cuts (two errors reported separately).
  3. **Sound phrase "riser → impact → sparkle"** for a shot's close, and "anti machine-gun" rules for repeated hits.
  4. Aesthetic case law with precedents (hold 1 s after key information lands; speed comes from acceleration; the
     first version is always a notch too fast; one hero in the opening).
- **Not usable:** the template (a product promo), the Freesound sourcing tool (network), the brand assets.

## 4. sub-level/marketing-videos (MIT, commit 696073f)
- **What:** Remotion project + five Claude skills for launch films; optional AI b-roll.
- **Runs here:** Remotion parts could; the AI-footage pipeline and Epidemic Sound MCP need paid accounts. Not run.
- **Ideas to adopt:**
  1. **Motion from reference** (`.claude/skills/motion-from-reference`): extract every frame of a reference and
     MEASURE it (type size, hold lengths, the one continuous move) instead of building an impression; copy grammar,
     never content.
  2. **Three-layer audio stack with frame-keyed volume curves** (bed 0.18-0.70, impacts 0.55-0.65, tactile 0.04-0.45).
  3. `docs/gotchas.md`: supersampled render then downscale; render portrait natively, never scale-and-crop.
- **Not usable:** AI b-roll (paid APIs; also against our "every frame is drawn" rule), licensed music catalogue.

## 5. mylxsw/cinematic-video-skill (MIT, commit 0fbcccc)
- **What:** a Remotion skill that turns a topic into a fact-checked documentary-style film with an original score.
- **Runs here:** could; not run.
- **Ideas to adopt:**
  1. **An automated layout probe** (`references/qa.md`): every readable element is tagged, and a probe reports OUT
     (outside the safe frame), CLIP, SPILL and OVERLAP at two moments per scene (mid-reveal and 1 s before the cut).
     Ours checks captions only; pin flags, tags and props are checked by eye.
  2. **The eye-pass list** for what a probe cannot see (an orphaned word, a number split from its unit, a line
     running through text, an empty half-screen).
  3. **Research procedure** (`references/research.md`): seed list marked sure / check / unknown, sources in order of
     trust, `timeline_with_sources.md` beside the film. Close to our rule; the sure/check/unknown marks are neater
     than our UNCHECKED flag.
- **Not usable:** its music generator is tied to its template.

## 6. vibegameengine/video-motion-craft (MIT, with Apache notices; commit c17ab30)
- **What:** a compact Remotion + ffmpeg skill (21 files): motion laws as case law, a shot vocabulary, beat sync,
  sound design, a review checklist, and **game capture**.
- **Runs here:** the ffmpeg scripts would; not run.
- **Ideas to adopt:**
  1. **Clean-plate game capture** (`references/game-capture.md`): record gameplay with the HUD hidden (inject CSS
     through Playwright) and composite captions later, so one recording serves every language and can be reframed.
     Our Suds Jack capture for GL NEWS has the HUD and the HUB button baked in. Directly applicable.
  2. **A blind acceptance review**: hand the finished file to an agent with a clean context and no rationale, and
     require `code ✓ / code ✗ (frame N)` lines; "looks fine overall" is not a review.
  3. Numbered checklist items we don't have: at least three moments of complete stillness; nothing enters
     simultaneously (3-6 frame offsets); exits faster than entrances; a new visual element at least every 3 s.
- **Not usable:** transcription scripts (need models).

## 7. berlinify/motion-lab (NO LICENSE, commit 06daab8)
- **What:** one person's lab: Remotion + Motion Canvas + Satori pipelines and Remotion skills (captions, maps with
  Cesium / MapLibre / MapTiler, 3D).
- **Runs here:** irrelevant; **no licence, so nothing may be copied.** Ideas only.
- **Idea worth noting:** map explainers from real geodata (GeoJSON outlines, a flight path over real terrain). Our
  Finland and Helsinki outlines are hand-drawn; a real outline from open data (Natural Earth, public domain) would
  fix "reads as a city model before Helsinki". That is our own work with open data, not their code.

## 8. Leonxlnx/escapement (MIT, commit 02cf7a4)
- **What:** the source of ONE 36 s film: Python scripts that build every model, material, light and camera in Blender
  5.2 and render with **EEVEE on a GPU**, then edit/grade/mix with numpy + ffmpeg. Not a general tool.
- **Runs here:** not as is (Windows paths, EEVEE needs a GPU, hours per act even on its laptop). The METHOD does run
  here: see the proof.
- **Ideas to adopt:**
  1. **Blender from Python as a renderer** (proof below).
  2. `tools/exposure_check.py`: score every still for clipped highlights, lifted blacks and dull colour. We have had
     exactly these faults (the over-bloomed Toko, the blown tan suit, dark map tables) and caught them by eye.
  3. One render at a time behind a lock; `shotlist.json` with cut length and handles; `audio/manifest.json` listing
     every sound's source and licence.
  4. One builder agent per act, then a director agent's critique and a second pass.
- **Not usable:** its models (a car, a canyon), its music (Mixkit licence), Windows scripts.

## The proof: Blender headless on this machine
`uv run -q --with bpy python tools/blender_proof.py <out.png> [--engine CYCLES|EEVEE] [--samples N] [--pct P]`
(our own script; a cork board, 46 pins of which one in ten is brass with a red glass head, two paper cards, a warm
area light, a cool fill, f/1.8 depth of field). `bpy` 5.0.1 installs from PyPI in about 6 s.

| engine | samples | size | seconds per frame |
|---|---|---|---|
| Cycles, CPU, denoised | 48 | 1080×1920 | **66-68** |
| Cycles, CPU, denoised | 16 | 1080×1920 | **27** |
| Cycles, CPU, denoised | 16 | 540×960 (upscaled) | **6.7** |
| EEVEE | — | — | **fails**: `Couldn't open libEGL.so.1` (no GPU / no EGL here) |

Still: `previews/blender-proof.png` (48 samples). It reads as a photograph of a real object: soft area shadows with
contact, glass and brass that look like glass and brass, true depth of field. That is a step above what our three.js
kit gives. With the denoiser, 16 samples is nearly indistinguishable from 48 at this size; half size is softer but
usable for moving shots.

**Is a whole film feasible here?** A 27 s film is ~810 frames at 30 fps:
- full size, 16 samples: 810 × 27 s ≈ **6 hours** (one render at a time, in the background): possible overnight, too
  slow to iterate on.
- half size, 16 samples, upscaled: ≈ **1.5 hours**.
- slow camera moves at 12 fps with frame blending, full size: 324 × 27 s ≈ **2.4 hours**.
- **Realistic use now:** Blender for hero stills, backplates and slow macro shots (price tag, pins, noticeboard)
  where realism pays, composited with our caption pass and sound; three.js for wide, fast or busy shots. Captions,
  timing, score and QA stay in our pipeline: Blender only replaces the picture renderer for chosen shots.
- Simple scene only: heavier scenes (thousands of blocks, volumetrics) will cost more per frame. Not measured.

## Adopt now (ranked; each is a small change to OUR pipeline)
1. **Blender as a second picture renderer for hero shots** — new `pipeline/blender/` (scene helpers + a frame
   renderer writing `build/<lang>/frames/f%05d.jpg`, so `build.py --resume-picture` takes it from there). Try it on
   one macro shot of Not Yet Listed (the price tag or the noticeboard).
2. **The jury + a blind review** — add the six timecoded questions and the `code ✓/✗ (frame N)` report to
   `pipeline/` QA notes, run by a fresh agent that is given only the file and the brief (cinecode, video-motion-craft).
3. **Exposure check** — a small numpy script in `pipeline/checks/` scoring each QA frame for clipped highlights,
   crushed blacks and low colour; fail the build on a blown frame (escapement's idea, our code).
4. **Clean-plate gameplay capture for GL** — `gl/tokoclips/` capture script hides the game's HUD and the hub's HOME
   button by injected CSS; captions go on in `sample.sh`.
5. **Chiptune sting and 8-bit SFX for GL NEWS** — vendor `runtime/chip.js` (MIT) under `gl/vendor/` with its licence
   and commit, write the sting and Toko's babble as text; the clips stop being silent.
6. **The camera line and the finish line** — add both to the plan template for each film (`plan/films/*.md`): one
   named move with seconds, easing and target per shot; the lighting/lens devices per shot with a reason.
7. **A layout probe beyond captions** — extend `pipeline/text` checks to tagged scene elements (flags, tags, props):
   OUT / CLIP / OVERLAP at mid-reveal and one second before each cut.

## Adopt later
- Beat-grid fitting and a post-render transient check for films cut to a real track (shotcraft) — ours are scored to
  the plan, so the error is already small.
- `analyze.mjs`-style measurement of a reference video, when the owner names one.
- Our own shot cards for the moves we repeat.
- Real map outlines from open data for Finland and Helsinki.
- `pixel.js` / `pixel-fx.js` looks for the GL screen wall.

## Skip
- Remotion itself: a React build step and a different timeline model; we would rebuild captions, sound and QA.
- AI-video b-roll, Epidemic Sound, Freesound sourcing, TTS: paid, networked, or against "every frame is drawn".
- Installing cinecode as a skill (hooks run on every tool call).
- Anything from motion-lab (no licence).
- Escapement's EEVEE settings (no GPU here).

## Not checked
- None of the eight was run end to end; the Remotion repos were read, not built.
- video-shotcraft's media and demo source were not downloaded (208 MB); its cards and references were read.
- Whether `chip.js`, `pixel.js` and `film.js` are as good in use as they read.
- Cycles timings for a scene as heavy as the Helsinki model (about a thousand blocks).
