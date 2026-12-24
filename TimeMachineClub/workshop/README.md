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

## The films
| File | What |
|---|---|
| `engine.py` | how a shot is photographed: the set once (a plate), then only the part where something moves. `still` = what stands for a while and belongs to the plate. A pose used twice is rendered once. 12 pictures a second |
| `f12.py` | *Herättäjä*: koputus, ammatti, kulku, ikkuna, kolikot, putki, herneikkuna, kuka, uni, tv, puhelin, loppu |
| `f13.py`, `bark.py`, `lines.py` | *Onfim*: jatti, nimi, novgorod, kirjaimet, karkaa, hevonen, peto, kirje, maa, oma, loppu. His lines and letters, drawn again by us |
| `f14.py`, `leaves.py` | *30. helmikuuta*: ovi, sivu, sekaisin, v1700, sota, kolme, kuningas, lisaa, katoaa, kakku, loppu |
| `all.sh`, `queue13.sh`, `queue14.sh` | many shots one after another, from a frozen copy of the code (`snap*/`) |

One shot: `python f13.py peto out/peto 72 9` (size in percent, samples), and `… 34 5 50 51` for a quick look at picture 50. Pictures that exist are not made again.
`tex/` is made by `texprep.py` and `leaves.py` from the old pictures; it also needs `penny.png`, `penny2.png` (the two coins, cropped to the edge, 900 px), `horse.png` (`onfim.jpg` cropped to 538,36,832,152), `kaarle.jpg` (cropped to 14,14,946,1230) and `libre-caslon-text.ttf` (npm `@fontsource/libre-caslon-text`).
The finished pictures go to `studio/public/ep12assets/<shot>/000.jpg …`; `studio/src/episodes/puppet.tsx` shows them.

Run everything with `uv run --with bpy --with numpy --with scikit-image --with pillow python …`. Look at 30 % and 8 samples first: 10 to 30 seconds.

Lessons: `lump` is in metres, so 0.004 for a twig, not 0.1. Glass has to sit in front of the wall. Bright emission goes pale: use a deeper colour and less strength. A lamp somebody carries must not cast the shadow of its own tin, or the plate and the moving part will not match. Call `start()` in every new file, or Blender looks for a graphics card.
