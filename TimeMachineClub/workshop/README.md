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

Run everything with `uv run --with bpy --with numpy --with scikit-image --with pillow python …`. Look at 30 % and 8 samples first: 10 to 30 seconds.

Lessons: `lump` is in metres, so 0.004 for a twig, not 0.1. Glass has to sit in front of the wall. Bright emission goes pale: use a deeper colour and less strength.
