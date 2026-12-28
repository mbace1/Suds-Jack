"""The places (v6.0): the order's square masters, art/location-request/places/<id>.png (PR #769), as the game
shows them. A phone takes the middle 576 px, a wide screen y 200-776, both as they were ordered and nothing
else done to them. Prints where the courier's face is, for js/places.js.
  python3 -I tools/cut_places.py <folder of the masters> <the game's folder>"""
import glob, os, sys
import numpy as np
from PIL import Image
src, game = sys.argv[1:3]
for f in sorted(glob.glob(os.path.join(src, '*.png'))):
    im = Image.open(f).convert('RGB'); a = np.asarray(im).astype(int); name = os.path.basename(f)[:-4]
    # the cyan disc: the only flat, bright cyan of its size
    m = (abs(a[..., 0] - 28) < 26) & (abs(a[..., 1] - 180) < 24) & (abs(a[..., 2] - 220) < 28); best = (0, 0, 0)
    c = np.pad(m.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0))); k = 72
    w = c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]; w[:380] = 0; w[720:] = 0
    y, x = np.unravel_index(w.argmax(), w.shape); ys, xs = np.nonzero(m[y:y + k, x:x + k])
    print(f"  {name}: at({int(x + np.median(xs))}, {int(y + np.median(ys))}),   // {int(w.max())} px")
    for fmt, box in (('916', (224, 0, 800, 1024)), ('169', (0, 200, 1024, 776))):
        out = os.path.join(game, 'scenes/places', fmt); os.makedirs(out, exist_ok=True)
        im.crop(box).save(os.path.join(out, name + '.webp'), quality=82, method=6)
