# scenes3d: Toko's face in the material of the age

One film, one object, one material. `scene.py` builds each of them in Blender from code. The face is always the traced original (`face.json`), upright, never bent out of shape, only laid on the surface.

```
uv run --with bpy python scene.py <scene> <out.png> [samples] [percent of 1080 x 1920]
```

| Film | Scene | Command (final quality) | Notes |
|---|---|---|---|
| 3 Kuume | metal type, lamp | `scene.py type …`, `scene.py light …` | |
| 4 Verkko | pine-bark float | `python tex_float.py`, then `scene.py float float.png 40` | |
| 5 Tietokone meren pohjassa | turning gears | `scene.py gears <dir> 9 50 0 0 95` | 96 pictures, then `ffmpeg -framerate 21 -i <dir>/f%03d.png -vf scale=1080:1920:flags=lanczos -crf 16 gears.mp4` |
| | the green gear | `scene.py patina patina.png 24` | |
| 6 Lohikäärmehälytin | bronze ball | `scene.py ball ball.png 32 70` | see-through background |
| 7 Turha höyrykone | steam ball and pot | `scene.py heron <dir> 14 50 20 0 19` | 20 pictures of half a turn, scaled to 1080 x 1920 as `s00.jpg` … `s19.jpg`; the film picks the picture, so it sets the speed |
| 8 Luuluistimet | ice | `scene.py ice ice.png 26` | |
| 9 Tulivuoribetoni | concrete wall | `scene.py betoni betoni.png 20` | |
| 10 Vesikello | alabaster clock | `scene.py vesikello vesikello.png 24`, then `post_vesikello.py` | the stars get their yellow back |
| 11 Ötzin reppu | all his things | `scene.py otzi otzi.png 18 150`, then `post_otzi.py` | also writes `otzi.json`: where each thing is, for the camera (`studio/src/episodes/otzi.json`) |

The pictures go to `studio/public/ep<n>assets/` as `.jpg` (the ball stays `.png`). Finished stills are kept in `pictures/`, because some take ten minutes. Bark scenes need `python tex.py` once first.
