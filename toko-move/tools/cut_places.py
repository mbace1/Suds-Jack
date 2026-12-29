"""The places (v6.0): the order's square masters, art/location-request/places/<id>.png (PR #769), as the game
shows them. A phone takes the middle 576 px, a wide screen y 200-776, both as they were ordered and nothing
else done to them. Prints where the courier's face is, for js/places.js.
The walk is cut the same way (walk.png beside them); the six boxes keep one scale between them.
  python3 -I tools/cut_places.py <the order's folder, with places/, boxes/ and walk.png> <the game's folder>
  … <the order's folder, with night/ too> <the game's folder> night     (PR #773: the same places after eleven; `snow` the same way)
The night's face was laid over from the day with a ragged edge that carried bits of daylight; here it is
put back as a clean disc, and what the day left round it is filled from the night beside it.
The snow's faces came with a clean round edge: cut as they are."""
import glob, os, sys
import numpy as np
from PIL import Image
src, game = sys.argv[1:3]; sub = sys.argv[3] if len(sys.argv) > 3 else ''
# the person stands too far to the right for the middle of these (js/places.js SLIDE)
SLIDE = {'rautatientori': 340, 'ruoholahti': 400, 'kalasatama': 70}
def fitted(d, cx, cy):
    H, W = d.shape[:2]
    # the disc in the day's picture: its middle, and where the white ring ends (the middle value over every angle)
    def ring(cx, cy):
        out = []
        for t in np.linspace(0, 2 * np.pi, 180, endpoint=False):
            rs = np.arange(8, 70, .5); px = d[np.clip((cy + rs * np.sin(t)).astype(int), 0, H - 1), np.clip((cx + rs * np.cos(t)).astype(int), 0, W - 1)]
            blue = np.nonzero((px[:, 0] < 90) & (px[:, 2] > 185) & (px[:, 1] > 130))[0]; run = blue[np.r_[True, np.diff(blue) < 14].cumprod().astype(bool)] if len(blue) else blue
            if not len(run): continue
            k = run[-1] + 1
            while k < len(rs) - 1 and px[k + 1].min() >= px[k].min() or px[k].min() > 205:
                k += 1
                if k >= len(rs) - 1: break
            out.append((t, rs[run[-1]], rs[min(k, len(rs) - 1)]))
        return np.array(out)
    for _ in range(4):      # a circle through the edge of the blue, without the angles where a thumb or a lamp is in the way
        o = ring(cx, cy); X, Y = cx + o[:, 1] * np.cos(o[:, 0]), cy + o[:, 1] * np.sin(o[:, 0]); keep = np.ones(len(X), bool)
        for _ in range(6):
            (p, q, s), *_r = np.linalg.lstsq(np.c_[2 * X, 2 * Y, np.ones(len(X))][keep], (X ** 2 + Y ** 2)[keep], rcond=None); r = np.sqrt(s + p * p + q * q)
            e = abs(np.hypot(X - p, Y - q) - r); keep = e <= max(.8, np.quantile(e, .6))
        cx, cy = p, q
    R = float(np.median(o[:, 2])) - .5
    return cx, cy, R
# THE APPROVED FACE (owner, 2026-12-29: "Only use approved toko face look from here out"): the paintings came with a
# smiley of their own on the courier (three of them, from sunny-city-arrivals, have the right one). Toko's face, traced (js/face.js) on its disc, goes exactly over it, ring and all.
DISC = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'toko-disc.png')).convert('RGBA')
def approved(im, cx, cy):
    cx, cy, R = fitted(np.asarray(im).astype(float), cx, cy); R += 1.2; k = 4; n = int(np.ceil(R)) + 2; x0, y0 = int(cx) - n, int(cy) - n; side = 2 * n
    big = Image.new('RGBA', (side * k, side * k)); d = DISC.resize((round(2 * R * k),) * 2, Image.LANCZOS); big.paste(d, (round((cx - x0 - R) * k), round((cy - y0 - R) * k)))
    a = np.asarray(big).astype(float); a[..., :3] *= a[..., 3:] / 255; a = a.reshape(side, k, side, k, 4).mean((1, 3)); al = a[..., 3:] / 255
    out = np.asarray(im).astype(float).copy(); out[y0:y0 + side, x0:x0 + side] = out[y0:y0 + side, x0:x0 + side] * (1 - al) + a[..., :3]
    print(f"    the approved face at ({cx:.1f}, {cy:.1f}), r {R:.1f}"); return Image.fromarray(out.round().clip(0, 255).astype('uint8'))
def clean(im, day, cx, cy):
    n, d = np.asarray(im).astype(float), np.asarray(day).astype(float); H, W = n.shape[:2]
    cx, cy, R = fitted(d, cx, cy); yy, xx = np.mgrid[:H, :W]; far = np.hypot(xx - cx, yy - cy)
    # what is still the day's, just outside the ring: exactly its pixels, or next to one
    left = (abs(n - d).max(2) <= 3) & (far < R + 26) & (far > R - 1); bad = (far < R + 1.5) | left
    for _ in range(2): bad |= (np.roll(bad, 1, 0) | np.roll(bad, -1, 0) | np.roll(bad, 1, 1) | np.roll(bad, -1, 1)) & (far < R + 28)
    ok = ~bad; ys, xs = np.nonzero(bad & (far > R - 3)); out = n.copy(); gy, gx = np.nonzero(ok & (far < R + 50))
    for y, x in zip(ys, xs):
        q = (gy - y) ** 2 + (gx - x) ** 2; k = np.argpartition(q, 6)[:6]; w = 1 / (q[k] + .5); out[y, x] = (n[gy[k], gx[k]] * w[:, None]).sum(0) / w.sum()
    m = (R + .5 - far).clip(0, 1)[..., None]; out = d * m + out * (1 - m)
    print(f"    disc ({cx:.1f}, {cy:.1f}) r {R:.1f}, {int(left.sum())} px of daylight taken out")
    return Image.fromarray(out.round().astype('uint8'))
for f in sorted(glob.glob(os.path.join(src, sub + '/*.png' if sub else 'places/*.png'))) + ([] if sub else [os.path.join(src, 'walk.png')]):
    im = Image.open(f).convert('RGB'); a = np.asarray(im).astype(int); name = os.path.basename(f)[:-4]
    # the cyan disc: the only flat, bright cyan of its size
    m = (a[..., 0] < 56) & (abs(a[..., 1] - 182) < 26) & (a[..., 2] > 192); best = (0, 0, 0)
    c = np.pad(m.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0))); k = 72
    w = c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]; w[:380] = 0; w[720:] = 0
    y, x = np.unravel_index(w.argmax(), w.shape); ys, xs = np.nonzero(m[y:y + k, x:x + k])
    print(f"  {name}: at({int(x + np.median(xs))}, {int(y + np.median(ys))}),   // {int(w.max())} px")
    day = os.path.join(src, 'walk.png' if name == 'walk' else f'places/{name}.png')
    if sub == 'night' and os.path.exists(day): im = clean(im, Image.open(day).convert('RGB'), x + np.median(xs), y + np.median(ys))
    if name not in ('kalasatama', 'rautatientori', 'ruoholahti'): im = approved(im, x + np.median(xs), y + np.median(ys))
    for fmt, box in (('916', (SLIDE.get(name, 224), 0, SLIDE.get(name, 224) + 576, 1024)), ('169', (0, 200, 1024, 776))):
        out = os.path.join(game, 'scenes/places', fmt, sub); os.makedirs(out, exist_ok=True)
        im.crop(box).save(os.path.join(out, name + '.webp'), quality=82, method=6)
for f in sorted(glob.glob(os.path.join(src, 'boxes/*.png'))):
    im = Image.open(f).convert('RGBA'); x0, y0, x1, y1 = im.getchannel('A').getbbox(); k = 480; x, y = (x0 + x1 - k) // 2, (y0 + y1 - k) // 2
    out = os.path.join(game, 'scenes/boxes'); os.makedirs(out, exist_ok=True)
    im.crop((x, y, x + k, y + k)).resize((240, 240), Image.LANCZOS).save(os.path.join(out, os.path.basename(f)[:-4] + '.webp'), quality=86, method=6)
