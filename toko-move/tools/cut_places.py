"""The places (v6.0): the order's square masters, art/location-request/places/<id>.png (PR #769), as the game
shows them. A phone takes the middle 576 px, a wide screen y 200-776, both as they were ordered and nothing
else done to them. Prints where the courier's face is, for js/places.js.
The walk is cut the same way (walk.png beside them); the six boxes keep one scale between them.
  python3 -I tools/cut_places.py <the order's folder, with places/, boxes/ and walk.png> <the game's folder>
  … <a folder with places/ of the night's pictures> <the game's folder> night     (PR #773: the same places after eleven)"""
import glob, os, sys
import numpy as np
from PIL import Image
src, game = sys.argv[1:3]; sub = sys.argv[3] if len(sys.argv) > 3 else ''
# the person stands too far to the right for the middle of these two (js/places.js SLIDE)
SLIDE = {'rautatientori': 340, 'ruoholahti': 400}
for f in sorted(glob.glob(os.path.join(src, 'places/*.png'))) + ([] if sub else [os.path.join(src, 'walk.png')]):
    im = Image.open(f).convert('RGB'); a = np.asarray(im).astype(int); name = os.path.basename(f)[:-4]
    # the cyan disc: the only flat, bright cyan of its size
    m = (a[..., 0] < 56) & (abs(a[..., 1] - 182) < 26) & (a[..., 2] > 192); best = (0, 0, 0)
    c = np.pad(m.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0))); k = 72
    w = c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]; w[:380] = 0; w[720:] = 0
    y, x = np.unravel_index(w.argmax(), w.shape); ys, xs = np.nonzero(m[y:y + k, x:x + k])
    print(f"  {name}: at({int(x + np.median(xs))}, {int(y + np.median(ys))}),   // {int(w.max())} px")
    for fmt, box in (('916', (SLIDE.get(name, 224), 0, SLIDE.get(name, 224) + 576, 1024)), ('169', (0, 200, 1024, 776))):
        out = os.path.join(game, 'scenes/places', fmt, sub); os.makedirs(out, exist_ok=True)
        im.crop(box).save(os.path.join(out, name + '.webp'), quality=82, method=6)
for f in sorted(glob.glob(os.path.join(src, 'boxes/*.png'))):
    im = Image.open(f).convert('RGBA'); x0, y0, x1, y1 = im.getchannel('A').getbbox(); k = 480; x, y = (x0 + x1 - k) // 2, (y0 + y1 - k) // 2
    out = os.path.join(game, 'scenes/boxes'); os.makedirs(out, exist_ok=True)
    im.crop((x, y, x + k, y + k)).resize((240, 240), Image.LANCZOS).save(os.path.join(out, os.path.basename(f)[:-4] + '.webp'), quality=86, method=6)
