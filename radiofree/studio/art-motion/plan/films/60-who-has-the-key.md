# 60 · Who Has the Key? (RFH, Helsinki series) — Blender stills, 11 Dec
Owner, 11 Dec: "aim to do a high quality RFH film"; on the visit: "if you get a good angle on this, go ahead"; on the
tool proofs: "The first pic looks great [Blender], the 2nd has a bit barren surrounding [Sculta props on empty ground]".
Pitch A of `59-pitches-11-dec.md`, with its corrections. **Stills only: no film, no sound, nothing posted.**

## Message and target
Finland leads the world's shelter coalition and has 50,500 shelters of its own, but most property managers in a 2026
survey said nobody is named as responsible for theirs. The target is our own housekeeping. Never Ukraine, never the
visit. The shelters are NOT said to be in bad shape: the tag on shot 4 says inspections find most in adequate condition.

## Device: one object, a key — and the hook it is not on
One world, the basement of a Finnish apartment block at night, photographed like a real place.

| # | shot (`scene.py <id>`) | picture | caption | tag |
|---|---|---|---|---|
| 1 | `door` | the blast door at the end of the cellar corridor: wheel, dogs, hinges, the orange/blue civil-defence sign, storage cages, a bike, pipes | This week Finland / led the world's / [shelter] coalition. | HELSINKI, 8 DEC 2026 · 25 MEMBERS, OVER €100M PLEDGED |
| 2 | `inside` | the shelter: folded bunks, benches, numbered bays, water tanks, strip lights and a duct running into depth; tidy and ready | It has [50,500] / shelters of its own. / Room for / 4.8 million. | INTERIOR MINISTRY, 2023 |
| 3 | `desk` | the property manager's desk: a clipboard form, the RESPONSIBLE PERSON line empty, the pen laid down | A survey asked / property / managers who is / [responsible]. | VSR SURVEY 2026 · 88 PROPERTY MANAGERS, 1,451 SHELTERS |
| 4 | `cabinet` | the key cabinet in the corridor: every hook has a key and a tag, except the one labelled SHELTER | Most said: / [nobody] is named. | 58% OF MANAGERS · INSPECTIONS: MOST SHELTERS ARE IN ADEQUATE CONDITION |
| 5 | `hook` | macro: the empty hook under the orange SHELTER label | Room for / everyone. / Who has / the [key]? | AN ILLUSTRATION · NO KEY IS REPORTED MISSING |

Roles: setup, three evidence, punchline. All lines under 800 px and inside the safe area (756 / 789 / 729 / 759 / 428).
Stills: `previews/who-has-the-key-stills.png` (sheet), `previews/who-has-the-key-still-1..5.png`.

## How it is made
- `blender/who-has-the-key/scene.py <shot> <out.png> [--samples N] [--pct P] [--t 0..1]` — Blender 5.0 (`bpy` from PyPI
  through `uv`), Cycles on the CPU, denoised. Procedural materials only (concrete with water stains, paint worn to bare
  metal at the edges, a scuffed painted floor, paper, brass): no image textures, nothing CAD-clean. `--t` moves the
  camera along each shot's slow push, so the same script renders a film's frames.
- Hard-surface props are our own Sculta scripts in `tools/sculta/`: `shelterdoor`, `key`, `hook`, `watertank`,
  `ventunit` (exported to `tools/sculta/models/*.glb` by `tools/sculta/build.sh`; Sculta itself is installed at build
  time and never committed). Blender imports the GLBs and re-dresses them by material name.
- Type on props is the repo's own fonts (Anton, Poppins, Caveat), unpacked from .woff to .ttf in scratch at render time.
- `blender/who-has-the-key/stills.sh <scratch> [--no-render]` renders the five shots, burns each tag in, and runs the
  HOUSE caption pass (`pipeline/plan.mjs` + `pipeline/text/overlay.html`), so the captions match every other RFH film.

## Render timings (4 CPU cores, no GPU; 1080×1920, 24 samples + denoise)
door 91 s · inside 97 s · desk 68 s · cabinet 98 s · hook 106 s per frame. Tests at 40-60% size took 5-20 s.

## What a full film would cost, and how to cut it
A 31 s film at 30 fps is ~940 frames: at ~92 s each that is **about 24 hours** of rendering here. Ways down:
- **Slow moves on twos:** render 12-15 fps and double the frames (the pushes are slow): ~10-12 h.
- **Half size + upscale** (4× fewer pixels, ~20 s a frame) with the captions drawn at full size on top: ~5 h; on twos ~2.5 h.
- **16 samples** instead of 24 (the proof found 16 nearly indistinguishable after denoising): about a third off.
- **Static plates with 2.5D parallax:** render 2-3 layers per shot once (foreground, subject, background, plus a depth
  pass) and move them in our own compositor: 5 shots × ~3 layers ≈ 25 minutes of rendering in total. The corridor and
  shelter shots suit this; the macro (shallow focus) is better rendered for real.
- A sensible mix: parallax plates for shots 1, 2 and 4, real frames on twos at half size for shots 3 and 5: **under 2 h.**
Sound would be its own kit (per SOUND.md): the cellar's hum, the blast door's wheel, a pen that is put down unsigned,
keys knocking on their hooks, one hook that makes no sound.

## Sources (search summaries on 11 Dec; no page opened — every caption is marked UNCHECKED in `copy.json`)
- Summit: Kyiv Independent, Ukrinform, Helsinki Times, Kyiv Post (8 Dec 2026): 25 members, over €100M pledged, Finland €10M.
- 50,500 shelters, 4.8 million places: Interior Ministry study 2023:57.
- VSR, "Väestönsuojien nykytila Suomessa 2026": 88 property managers, 1,451 shelters; 58% said nobody is named as
  responsible; Yle 74-20239925. Kiinteistöliitto via STT (Dec 2026): most housing-company shelters in adequate condition.

## Unverified / to settle before a film
- Read the VSR report and the ministry study on the page: the exact question behind "58%", and whether "most" is fair
  for 58% of managers (it is a majority of the managers asked, not of shelters).
- "This week" is true only for the week of 8 Dec; a later post needs "In December" or the date.
- "Led the world's shelter coalition": Finland hosted the summit and is reported as leading the coalition; confirm.
- The form, the key cabinet, the labels and the sign are invented props, not real documents or a real building. No key
  is reported missing anywhere: tag 5 says so.

## What looks good, what does not (my own read of the stills)
- Good: shot 5 (the empty hook and the label read at a glance); shot 1 (a real-looking door in a used corridor); shot 2
  (depth, reflections on the floor); the materials no longer look CAD-clean.
- Weak: shot 3's form text is small — RESPONSIBLE PERSON is legible but not at a glance, and the blank line does not
  yet read as "empty" on its own; shot 4's wall above the cabinet is a plain bright field under the caption; the paint
  wear on the door is a little speckled; shot 2's left wall (the bunks) is dark; the blast door is not visible behind
  the hook in shot 5 as first planned (the cabinet is on the side wall, so the angle does not allow it).

## 18 Dec: built as a moving film — a DRAFT, not approved
- Rendered in Blender on twos at 648×1152 and upscaled (about 2 h on this machine; `scene.py --anim N --step 2`). Sound: its own kit `pipeline/sound/shelter.py`, cue sheet `score.py`. Preview: `previews/18-12-RFH-Who-Has-the-Key-en.mp4`.
- First caption reworded: "On 8 December, Finland hosted an international shelter coalition" ("this week" was stale; "led the world's" overstated it).
- **Owner, 18 Dec, on the recent renders: "don't look well framed for text and the art quality is minimal."** True here too: the captions sit over the door, the ceiling and the form, because no shot was composed with a clear area for words. Do not post. Next pass must compose for the text first.
- The frames live only in scratch; a re-render is needed for any change.

## 18 Dec, v2: quiet titles and a sparse room (owner: "Shelter graphics look great. Sounds and overlay text is a bit too AI.")
- **Titles** (`blender/who-has-the-key/titles.py`): no house caption pass. A book serif (Libre Baskerville) set low and left on a soft shade, the one key word in bold, no colour, no word-by-word pop; the source in small caps under a short rule. Each caption fades in and out as a whole.
- **Sound** (`score.py` v2): the room (ventilation, a tube's ballast, three drips) and five events: the door, a page, the keys once, one bare hook. Nothing lands on a caption word. No marimba sting; the station sign-off keeps its own.
- Files: `films/18-12-Helsinki11-Who-Has-the-Key(-loop).mp4`, preview `previews/18-12-RFH-Who-Has-the-Key-en.mp4`. Not approved, not for posting.
- This titles-and-sound treatment is a candidate for every film if the owner likes it; the other three still carry the old captions.
