"""THE LOCATION SCREEN (v6.0; owner, 2026-12-27: "a location screen that shows a generic tramstop with a visible
landmark from that location to show that you're in a different spot").

One tram stop for the whole city, and the place's landmark standing big behind it. The street of cut_street.py /
night_street.py with its far house taken out (`open*`), a square and a skyline where it stood (`ground*`), and
each place's landmark (make_act1.py, make_places.py) at the size a building there would be (`place-<id>`).
The painted landmarks ordered in art/ART-REQUEST-LOCATIONS.md replace `place-<id>` file for file: same box, same light.
  python3 -I tools/cut_places.py            writes scenes/street/{open*,ground*,place-*}.webp and `place` in street.json"""
import glob, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = f'{HERE}/scenes/street'; N, K = 1024, 3
# the hole: everything between the corner house and the red one, down to the wall along the street and the top of the trees
HOLE = [(153, 20), (560, 20), (676, 250), (669, 268), (655, 292), (630, 268), (599, 281), (573, 290), (549, 306), (530, 330), (510, 358), (510, 426), (410, 391), (307, 359), (205, 330), (153, 320)]
BOX = (150, 20, 600, 446)                       # where a landmark may stand: x0, y0, x1, y1 on the 1024 picture
BASE, CX, FIT = 436, 352, (392, 372)            # its foot (behind the wall), its middle, the most it may measure
def poly(p, blur=.6):
    m = Image.new('L', (N * K, N * K)); ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in p], fill=255)
    return m.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))
def save(im, name, q=88): im.save(f'{D}/{name}.webp', quality=q, method=6, alpha_quality=95)
hole = np.asarray(poly(HOLE)) / 255.
for tail in ('', '-rain', '-snow', '-night', '-night-snow'):
    im = Image.open(f'{D}/street{tail}.webp').convert('RGBA').resize((N, N)); a = np.asarray(im).copy(); a[..., 3] = (a[..., 3] * (1 - hole)).astype('uint8'); save(Image.fromarray(a), f'open{tail}')
# the square behind the wall, and a pale skyline a long way off: [the skyline, the square, its far edge, the bushes]
TONES = {'': ('#b9cfd0', '#dccfb4', '#c9bb9d', '#8fa066'), '-rain': ('#9fb0b8', '#b5b0a5', '#a29d92', '#75886a'), '-snow': ('#b9c6d6', '#e4e9f1', '#cbd4e1', '#aebbd8'), '-night': ('#141f33', '#1c2233', '#161b2a', '#131c22'), '-night-snow': ('#1c2940', '#39435a', '#2c354a', '#28334a')}
rng = np.random.default_rng(23); tops = [(150 + i * 26, 300 - int(rng.integers(0, 44))) for i in range(20)]; blobs = [(156 + i * 15, 366 + i * 1.3 + rng.integers(-4, 5), rng.integers(9, 15)) for i in range(28)]
for tail, (sky, floor, edge, bush) in TONES.items():
    im = Image.new('RGBA', (N * 2, N * 2)); d = ImageDraw.Draw(im); q = lambda *v: [x * 2 for x in v]
    for x, y in tops: d.rectangle(q(x, y, x + 27, 380), fill=sky)
    for x, y, r in blobs: d.ellipse(q(x - r, y - r, x + r, y + r), fill=bush)
    d.rectangle(q(150, 372, 690, 380), fill=edge); d.rectangle(q(150, 378, 690, 470), fill=floor)
    save(im.resize((N, N), Image.LANCZOS), f'ground{tail}')
boxes = json.load(open(f'{D}/street.json')); boxes['place'] = {}
SMALL = {'eira': .84, 'kapyla': .95, 'messukeskus': .95}                      # a villa is not a cathedral
for f in sorted(glob.glob(f'{HERE}/scenes/stop/916/01b-land-*.webp')):
    k = os.path.basename(f)[9:-5]; im = Image.open(f).convert('RGBA')
    if k in ('lansiterminaali', 'olympiaterminaali'): im.alpha_composite(Image.open(f'{HERE}/scenes/stop/916/01c-ferry.webp').convert('RGBA').resize(im.size))
    if k == 'kauppatori': im.alpha_composite(Image.open(f'{HERE}/scenes/stop/916/01c-wheel.webp').convert('RGBA').resize(im.size))
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 24)).getbbox()); s = min(FIT[0] / im.width, FIT[1] / im.height) * SMALL.get(k, 1)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); a = np.asarray(im).astype(float)
    # the painted street's light: warm from the upper left, a little darker toward the foot
    yy, xx = np.mgrid[0:im.height, 0:im.width]; g = 1.02 - .1 * (yy / im.height) - .05 * (xx / im.width); a[..., 0] *= g; a[..., 1] *= g * .985; a[..., 2] *= g * .94
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); x, y = max(BOX[0] + 4, round(CX - im.width / 2)), max(BOX[1] + 14, BASE - im.height)
    save(im, f'place-{k}', 90); boxes['place'][k] = [round(v / N, 4) for v in (x, y, im.width, im.height)]
json.dump(boxes, open(f'{D}/street.json', 'w'), separators=(',', ':')); print(len(boxes['place']), 'places')
