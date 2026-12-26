# The workshop: puppets and miniature sets, in code

Blender as a Python module, no Blender file and no downloaded models.

| File | What |
|---|---|
| `kit3d.py` | soft bodies, wool, corduroy, clay, brass, lights, camera; Toko's traced face laid on a head, exact from the front |
| `toko.py` | the three puppets: `nukke` (wool), `savi` (plasticine), `sukeltaja` (time diver). Arms are `(elbow, wrist, direction of the hand)`; `blink` 0..1 |
| `sets.py` | `katu` street, `tuohi` birch bark, `ovi` the almanac wall |
| `texprep.py` | makes the props' pictures out of the old ones: `python texprep.py <folder with onfim.jpg, onfim200.jpg, feb1712.jpg>` (960, 500 and 960 px wide thumbs from Commons) |
| `testmix.py` | the sound of the moving test: log drum, harp, flute (VSCO 2 CE, CC0) |
| `shots.py` | one picture: `python shots.py kolme|katu|tuohi|ovi out.png 40 12` (size in percent of 1080×1920, samples). Moving test: `python shots.py liike out_folder 50 10 0 52` |

## Toko, since 24 Dec, late evening: one outfit, one skeleton
The owner on the first cuts: "static and hands mostly weird … if you don't change the outfit every time you can do more animations … especially the hand writing was too stiff". So there is now **one Toko in every film**, built once and moved by numbers, 24 pictures a second.

| File | What |
|---|---|
| `rig.py` | THE Toko: wool jumper, yellow vest, cord trousers, boots, watch, **mittens**. `T.pose(at=, s_=, **P)`; what can be moved is in `REST`. Elbows and knees are worked out from where the hand or foot has to be; the thumb is on the true side. The head turns (`yaw`, about 55° at most so the face stays readable) and never tilts, nods or squashes. `turn` turns the body, `lie` and `crouch` put him down. `gripL/gripR` = a stick through the fist, `mitL/mitR` = the mitten given exactly |
| `anim.py`, `moves.py` | the flat Toko's motion helpers in Python (spring, knock, blink, wobble) and moves made of them: `idle` (standing is never still), `Walk` (steps that fit the ground), `wave`, `jump` (crouch, stretch, squash), `taps`, `key`, `bl` |
| `pen.py` | handwriting. `Path`: the speed of a hand, slow in the bends, small lifts between strokes. `Hand`: the wrist follows lazily, so the pen tilts. `Scribe`: Toko writes with the whole body. `Crumbs`: what the point scrapes out |
| `film30.py` | the engine: `Film` (plate + what moves), `Cue` (when a word is said, from the narration's `timeline.json`), `own_lamp` (a lamp in the hand must not burn him white or blacken the wall) |

## The films
| File | What |
|---|---|
| `g12.py` | *Herättäjä*: koputus, ammatti, kulku, ikkuna, kolikot, putki, herneikkuna, putki2, kuka, uni, tv, puhelin, loppu |
| `g13.py`, `bark.py`, `lines.py` | *Onfim*: jatti, nimi, novgorod, kirjaimet, puikko, karkaa, hevonen, peto, kirje, maa, oma, loppu. His lines and letters, drawn again by us |
| `g14.py`, `leaves.py` | *30. helmikuuta*: ovi, sivu, sekaisin, v1700, sota, kolme, kuningas, lisaa, katoaa, kakku, loppu |
| `f12.py`, `f13.py`, `f14.py`, `engine.py`, `toko.py` | the first cuts, 12 pictures a second, kept because the sets and helpers are used from there |

**The movement follows the narration.** Every shot asks `Cue` when a word is said, so after a new recording: `ep_prep.py`, then render again. Every shot writes `cues.json` (taps, steps, strokes), and `pipeline/ep_audio.py` puts the sounds there.

One shot: `./go.sh g13.py peto $PWD/out/f13_v3/peto 72 6` (size in percent, samples; then first, last, step). Quick look at many: `./prev.sh 12 g13:peto g14:ovi` (every 12th picture, tiny). All of them: lines `g13.py peto f13_v3 0 999 1` in a file, then `./work.sh <file>`: two at a time, finished pictures are skipped. Then `./toedit.sh`, and `softshadow.py <ep..>` (his shadow fades out inside a painting; ep02 also `retouch.py`). About 4.5 s a picture on four cores, 70 to 80 minutes a film.
`tex/` is made by `texprep.py` and `leaves.py` from the old pictures; it also needs `penny.png`, `penny2.png` (the two coins, cropped to the edge, 900 px), `horse.png` (`onfim.jpg` cropped to 538,36,832,152), `kaarle.jpg` (cropped to 14,14,946,1230) and `libre-caslon-text.ttf` (npm `@fontsource/libre-caslon-text`).
The finished pictures go to `studio/public/ep12s/<shot>/000.jpg …`; `studio/src/episodes/puppet.tsx` shows them.

Run everything with `uv run --with bpy --with numpy --with scikit-image --with pillow python …`. Look at 30 % and 8 samples first: 10 to 30 seconds.

Lessons: `lump` is in metres, so 0.004 for a twig, not 0.1. Glass has to sit in front of the wall. Bright emission goes pale: use a deeper colour and less strength. A lamp somebody carries must not cast the shadow of its own tin, or the plate and the moving part will not match. Call `start()` in every new file, or Blender looks for a graphics card. Fast GI, no light tree and the fast denoiser give the same picture in under half the time. A pose is good when it can be read in a picture 140 pixels wide.

## Toko's body (owner, 24 Dec 2026: sideways when he writes, and many body positions)

- He faces what he does. Writing, tearing, knocking, listening: body turned 70–130°, head 40–58° so the face still shows.
- `moves.py`: `SIT`, `KNEEL`, `BELLY`, `DANGLE` are positions to blend into with `bl(P, SIT, k)`; `face(P, t, [(time, body°, head°)…])` turns him on the spot with small steps; `Go` walks or runs and faces where it goes; `reach(P, 'R', point, u, k)` puts a hand on a point in the world also when he is turned.
- Two or three different positions in every shot. No shot where he only stands and waves.
- Arms under a blanket: keep a sleeve in sight, or the mitten looks cut off.
- `swapf.py g14.py blocks.txt` replaces only what Toko does in a shot; `big.py` lays a preview out in rows.

## Toko inside an old picture (`cameo.py`, films with paintings: 03–11)

- `Cameo` renders the same Toko on nothing, with his own shadow, as see-through webp pictures. The edit lays them over the painting: `Pic … toko={{dir, T, t0, u, v, s}}` (glued to the painting, moves with it) or `Stand` (glued to the screen). `place.py` shows where he lands before anything is edited.
- `g03.py` … `g07.py`: one file per film. Every film opens the same way: a crack in time, Toko tumbles out and lands ON something in the picture (a bed, a dragon, a barrel). `g00.py` is the goodbye they all share.
- One full 3D scene per film where he does the thing the film is about: he swaps the letter (Kuume), digs (Verkko), turns the crank (Tietokone).
- `letter()` makes the round letters as tubes, `gear()` a toothed wheel.
