"""THE STREET AT NIGHT (v4.3). The same approved picture as the day's street (cut_street.py), lit again:
not made darker, but given a night's own light. Every layer's colours are multiplied by the light that
reaches them (a blue sky's worth everywhere, a sodium lamp on the pavement, the bar on the corner, the tram's
own lamps), and what gives light itself is painted on top: windows, the sign, the headlamps, the wet road.
`python3 -I tools/night_street.py [outdir]` writes scenes/street/{street,front,tram,courier,glow}-night.webp, and a snowy street and front."""
import os
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(HERE, 'scenes/street')
OUT = sys.argv[1] if len(sys.argv) > 1 else SRC
N = 1024
yy, xx = np.mgrid[0:N, 0:N].astype(float)
rng = np.random.default_rng(11)


SNOW = False


def load(name, day=False):
    if SNOW and not day and name in ('street', 'front'):
        name += '-snow'
    a = np.asarray(Image.open(f'{SRC}/{name}.webp').convert('RGBA')).astype(float) / 255
    return a[..., :3], a[..., 3]


def blur(m, r):
    return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255


def poly(*shapes, r=0.8):
    im = Image.new('L', (N * 2, N * 2))
    d = ImageDraw.Draw(im)
    for s in shapes:
        d.polygon([(x * 2, y * 2) for x, y in s], fill=255)
    m = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255
    return blur(m, r) if r else m


def pool(cx, cy, rx, ry, p=2.0):
    """light lying on something: 1 in the middle, nothing at the rim"""
    d = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
    return np.clip(1 - d, 0, 1) ** p


def pieces(mask, least=30):
    """the connected parts of a mask"""
    seen = np.zeros_like(mask, bool)
    out = []
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        q, part = deque([(y, x)]), []
        seen[y, x] = True
        while q:
            a, b = q.popleft()
            part.append((a, b))
            for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= c < N and 0 <= d < N and mask[c, d] and not seen[c, d]:
                    seen[c, d] = True
                    q.append((c, d))
        if len(part) >= least:
            out.append(np.array(part))
    return out


SKY = np.array([.115, .155, .315])            # what the sky alone gives
LAMP = np.array([1.0, .66, .32])              # sodium
BAR = np.array([1.0, .25, .42])               # the sign on the corner
WARM = np.array([1.0, .80, .46])
CAR = np.array([1.0, .90, .66])
LAMPS = [(178, 236), (543, 284)]              # the heads of the two posts


def light(kind):
    """how much of which light falls where (the picture's own perspective, by hand)"""
    L = np.ones((N, N, 3)) * SKY
    L *= (0.85 + 0.4 * np.clip((yy - 200) / 800, 0, 1))[..., None]
    L += (pool(330, 770, 400, 210, 1.3) * 1.0)[..., None] * LAMP                      # on the pavement, under the lamp
    L += (pool(150, 330, 230, 330, 1.6) * .75)[..., None] * LAMP                      # up the house beside it
    L += (pool(545, 420, 170, 200, 1.7) * .55)[..., None] * LAMP                      # the far lamp, on the trees
    if kind != 'front':
        L += (pool(900, 560, 210, 190, 1.5) * .95)[..., None] * BAR                   # the bar's door
        L += (pool(890, 660, 260, 120, 1.4) * .55)[..., None] * BAR
    return L


def lit(name, kind=None, extra=None):
    c, a = load(name)
    L = light(kind or name)
    if SNOW and name in ('street', 'front'):
        L = L * [.86, .84, .78]                                                       # snow gives back all of it
    if extra is not None:
        L = L + extra
    grey = c.mean(-1, keepdims=True)
    c = grey + (c - grey) * 0.82                                                      # the dark takes some of the colour
    o = c * L
    return c, a, o


def save(name, rgb, a, q=88):
    rgb = np.clip(rgb, 0, 1)
    im = Image.fromarray((np.dstack([rgb, np.clip(a, 0, 1)]) * 255 + .5).astype('uint8'), 'RGBA')
    im.save(f'{OUT}/{name}.webp', quality=q, method=6)


# ── windows: the grey-blue panes in the walls; about one in four has somebody up
def panes(c, a, area):
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    return pieces((b > r + .02) & (g > r) & (r > .22) & (r < .74) & (a > .5) & (area > .5))


def light_windows(o, c, a, area, share, least=30, near=9):
    glow = np.zeros((N, N, 3))
    boxes = [[p[:, 0].min(), p[:, 0].max(), p[:, 1].min(), p[:, 1].max()] for p in panes(c, a, area)]
    joined = True
    while joined:                                                                     # the two halves of one window
        joined = False
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                A, B = boxes[i], boxes[j]
                if A[0] <= B[1] + 3 and B[0] <= A[1] + 3 and A[2] <= B[3] + near and B[2] <= A[3] + near:
                    boxes[i] = [min(A[0], B[0]), max(A[1], B[1]), min(A[2], B[2]), max(A[3], B[3])]
                    del boxes[j]
                    joined = True
                    break
            if joined:
                break
    for y0, y1, x0, x1 in boxes:
        if (y1 - y0) * (x1 - x0) < least * 2:
            continue
        s = np.s_[y0:y1 + 1, x0:x1 + 1]
        lum = c[s].mean(-1, keepdims=True)
        if rng.random() < share:
            tone = WARM * (0.85 + rng.random() * .25) if rng.random() < .82 else np.array([.50, .70, 1.0])   # somebody's television
            down = np.linspace(1.05, .72, y1 - y0 + 1)[:, None, None]
            o[s] = tone * down * (1 - .55 * np.clip((lum - .62) / .2, 0, 1))          # the frame is the dark part now
            if y1 - y0 > 20 and rng.random() < .5:                                    # a curtain, half across
                w = (x1 - x0) // 3
                o[y0:y1 + 1, x0:x0 + w] *= .72
            glow[s] = tone
        else:
            o[s] = o[s] * .6 + np.array([.02, .035, .075])
    g = np.dstack([blur(glow[..., i], 9) for i in range(3)])
    return o + g * .5


for SNOW in (False, True):
    rng = np.random.default_rng(11)
    # ── the street
    _, a, o = lit('street')
    c = load('street', True)[0]                                                       # the panes are found in the dry picture
    houses = poly([(150, 128), (560, 165), (560, 400), (150, 330)], [(680, 230), (1024, 230), (1024, 440), (680, 440)])
    o = light_windows(o, c, a, houses, .27)
    # the bar on the corner: its panes and door, a sign over them, and what it throws on the pavement
    bar = poly([(700, 470), (1024, 470), (1024, 625), (700, 600)])
    for p in pieces((c.mean(-1) < .47) & (c[..., 2] > c[..., 0]) & (bar > .5) & (a > .5), 120):
        y, x = p[:, 0], p[:, 1]
        o[y, x] = np.array([1.0, .56, .30]) * (.95 - .4 * (y - y.min()) / max(1, np.ptp(y)))[:, None]
    awning = poly([(884, 484), (962, 484), (968, 512), (880, 512)], r=.6)[..., None]
    o = o * (1 - awning) + awning * np.array([.30, .06, .13]) * (.7 + .6 * np.clip((512 - yy) / 28, 0, 1))[..., None]
    # the wet road: what shines above it stands on its head in it
    road = poly([(250, 420), (430, 455), (770, 560), (1024, 700), (1024, 1024), (60, 1024), (560, 950), (640, 850), (620, 800)], r=5)
    streak = np.zeros((N, N, 3))
    for x, y0, y1, w, col, k in [(905, 640, 960, 46, BAR, .75), (820, 640, 900, 20, BAR, .4), (985, 650, 930, 22, WARM, .55), (543, 470, 690, 16, LAMP, .5), (690, 860, 1010, 40, LAMP, .28), (470, 940, 1020, 90, LAMP, .25)]:
        v = np.clip((yy - y0) / 30, 0, 1) * np.clip((y1 - yy) / (y1 - y0), 0, 1)
        wob = 6 * np.sin(yy / 7.3) + 3 * np.sin(yy / 2.9)
        streak += (np.exp(-((xx - x - wob) / w) ** 2) * v * k * (.72 + .28 * np.sin(yy / 3.1)))[..., None] * col
    o += streak * road[..., None] * (.45 if SNOW else 1)
    save('street-night' + ('-snow' if SNOW else ''), o, a)

    # ── what stands in front: the near house, its tree, the lamp post
    _, a, o = lit('front')
    c = load('front', True)[0]
    near = poly([(0, 0), (150, 0), (150, 330), (0, 330)])
    o = light_windows(o, c, a, near, .6, 200, 14)
    save('front-night' + ('-snow' if SNOW else ''), o, a)

# ── the tram: lit from inside, green under the lamps, eyes on
c, a, o = lit('tram', extra=np.ones((N, N, 3)) * np.array([.12, .13, .16]))
lum = c.mean(-1)
step = np.clip((lum - .085) / .05, 0, 1) * np.clip((.36 - lum) / .06, 0, 1)            # glass: neither the black frames nor the paint
side = poly([(150, 392), (300, 428), (470, 497), (590, 545), (640, 572), (640, 712), (590, 690), (470, 622), (300, 530), (150, 452)], r=1)
cab = poly([(650, 592), (812, 592), (816, 700), (655, 700)], r=1)
glass = blur(side * step, .7)
val = .34 + 2.5 * lum + .10 * np.sin(xx / 31)
o = o * (1 - glass[..., None]) + glass[..., None] * CAR * np.clip(val, .3, 1.05)[..., None]
cabin = blur(cab * step, .7)
o = o * (1 - cabin[..., None]) + cabin[..., None] * CAR * np.clip(.12 + 1.3 * lum, 0, .6)[..., None]
glass = np.clip(glass + cabin * .4, 0, 1)
g = blur(glass, 12)
o += g[..., None] * CAR * .20
halo = np.zeros((N, N))
for x, y in [(694, 740), (804, 739)]:
    halo = np.maximum(halo, np.exp(-(((xx - x) / 11) ** 2 + ((yy - y) / 9) ** 2)))
    o += (np.exp(-(((xx - x) / 34) ** 2 + ((yy - y) / 30) ** 2)) * .9)[..., None] * CAR
o = o * (1 - halo[..., None]) + halo[..., None]
save('tram-night', o, a)

# ── the light the tram brings with it: on the road in front, along the kerb, in the air
g = np.zeros((N, N))
for x, y in [(694, 740), (804, 739)]:
    g += np.exp(-(((xx - x) / 95) ** 2 + ((yy - y) / 80) ** 2)) * .42
    wob = 7 * np.sin(yy / 8.1)
    g += np.exp(-((xx - x - (yy - y) * .32 - wob) / 24) ** 2) * np.clip((yy - y) / 40, 0, 1) * np.clip((1010 - yy) / 240, 0, 1) * .55
kerb = poly([(170, 520), (640, 830), (560, 850), (150, 560)], r=22)
g += kerb * .30
g *= np.clip((xx - 150) / 40, 0, 1)
save('glow-night', np.ones((N, N, 3)) * CAR, np.clip(g, 0, .85), 80)

# ── the courier: the lamp on one shoulder, the dark on the other
im = np.asarray(Image.open(f'{SRC}/courier.webp').convert('RGBA')).astype(float) / 255
c, a = im[..., :3], im[..., 3]
h, w = a.shape
Y, X = np.mgrid[0:h, 0:w].astype(float)
L = np.array([.34, .38, .58]) + (np.clip(1 - X / w * 1.1, 0, 1) * .75)[..., None] * LAMP + .18 * np.clip(Y / h, 0, 1)[..., None] * LAMP
o = c * L
face = (c[..., 2] > c[..., 0] + .35) & (c[..., 1] > .5) | ((c.min(-1) > .85) & (Y < h * .2))
face = blur(face.astype(float), .6)[..., None]
o = o * (1 - face) + np.clip(c * 1.06, 0, 1) * face
im = Image.fromarray((np.clip(np.dstack([o, a]), 0, 1) * 255 + .5).astype('uint8'), 'RGBA')
im.save(f'{OUT}/courier-night.webp', quality=92, method=6)
SNOW = False
# ── the title's picture: all of it at once
sky = np.linspace(0, 1, N)[:, None, None]
pic = np.clip(np.array([.03, .05, .13]) + (np.array([.14, .21, .42]) - np.array([.03, .05, .13])) * np.clip(sky / .45, 0, 1), 0, 1) * np.ones((N, N, 3))
full = Image.fromarray((pic * 255).astype('uint8')).convert('RGBA')
for f in ['street', 'glow', 'tram', 'front']:
    full.alpha_composite(Image.open(f'{OUT}/{f}-night.webp').convert('RGBA'))
full.alpha_composite(Image.open(f'{OUT}/courier-night.webp').convert('RGBA'), (392, 660))
from PIL import ImageFont
glow = Image.new('RGBA', (N, N))
ImageDraw.Draw(glow).text((926, 459), 'BAARI', font=ImageFont.truetype('Inter-Bold.otf', 30), anchor='mm', fill=(0, 0, 0, 0), stroke_width=1, stroke_fill=(255, 217, 230, 255))
for r in (9, 3):
    m = glow.getchannel('A').filter(ImageFilter.GaussianBlur(r)).point(lambda v: min(255, v * 3))
    full.paste((255, 47, 119, 255), (0, 0), m)
full.alpha_composite(glow)
full.convert('RGB').save(f'{OUT}/title-night.webp', quality=86, method=6)
print({f: os.path.getsize(f'{OUT}/{f}-night.webp') // 1024 for f in ['street', 'front', 'tram', 'glow', 'courier']}, 'KB')
