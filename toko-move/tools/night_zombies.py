"""THE ZOMBIES OF NIGHT (v4.5): people in the coats of the owner's own street (scenes/street/street.webp: the
navy jacket, the long coat, the brown one, the cream one), who have been awake since Thursday. The same flat
shapes and colours, bent: a spine that has given up, a head that hangs, arms that hang from it. Lit by the
street's own lamp (night_street.py). No wounds, no blood: they are tired,
and (owner, v4.6) their cheeks have caved in and their clothes are coming apart.
`python3 -I tools/night_zombies.py [outdir]` writes scenes/street/zombie-<name>-night.webp, all facing right."""
import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'scenes/street')
K = 6                                                    # drawn this much larger, then brought down
W, H = 150, 200                                          # a figure's own box; the feet stand at y = 192


def strip(points, widths):
    """a bent strip: the outline round a centre line, `widths` = (behind it, in front of it)"""
    a, b = [], []
    for i, (x, y) in enumerate(points):
        x0, y0 = points[max(0, i - 1)]
        x1, y1 = points[min(len(points) - 1, i + 1)]
        d = math.hypot(x1 - x0, y1 - y0) or 1
        nx, ny = (y1 - y0) / d, -(x1 - x0) / d
        back, front = widths[i]
        a.append((x + nx * back, y + ny * back))
        b.append((x - nx * front, y - ny * front))
    return a, b


def lerp(table, t):
    for (t0, v0), (t1, v1) in zip(table, table[1:]):
        if t <= t1:
            k = (t - t0) / (t1 - t0)
            return tuple(p + (q - p) * k for p, q in zip(v0, v1))
    return table[-1][1]


def worn(im, box, spots, coat, skin, K=K):
    """a hole shows the lining, a patch is from another coat, a stain is only darker; all of it stays on the cloth"""
    cloth = np.asarray(im)[..., :3].astype(int)
    d = ImageDraw.Draw(im)
    for kind, x, y, s in spots:
        X, Y = int(x * K), int(y * K)
        if not (0 <= Y < cloth.shape[0] and 0 <= X < cloth.shape[1]):
            continue
        c = cloth[Y, X]
        if kind == 'hole':                               # a slit that has opened: narrow, crooked, a thread still across it
            tear = lambda k: [(X + u * s * K * k, Y + v * s * K * k) for u, v in ((-.15, -1.25), (.35, -.7), (.6, .1), (.3, .55), (.5, 1.2), (-.1, .9), (-.5, .35), (-.3, -.2), (-.55, -.6))]
            d.polygon(tear(1.3), fill=(*[int(v * .66) for v in c], 255))
            d.polygon(tear(1), fill=(*[int(v * .8) for v in skin], 255) if box else (*[int(v * .3) for v in c], 255))
            d.line([X - s * K * .6, Y - s * K * .05, X + s * K * .7, Y + s * K * .2], fill=(*[int(v * .75) for v in c], 255), width=int(.7 * K))
        elif kind == 'patch':
            q = [(-1, -.9), (1, -1), (.9, 1), (-1.05, .85)]
            d.polygon([(X + u * s * K, Y + v * s * K) for u, v in q], fill=(*[int(min(255, v * .5 + 62)) for v in c[::-1]], 255))
            for u, v in q:
                d.line([X + u * s * K * .8, Y + v * s * K * .8, X + u * s * K * 1.25, Y + v * s * K * 1.25], fill=(*[int(v * .5) for v in c], 255), width=int(.7 * K))
        else:
            for u, v, k in ((0, 0, 1), (.7, .5, .6), (-.5, .8, .55), (.15, 1.5, .4)):   # it ran
                a, b = X + u * s * K, Y + v * s * K
                d.ellipse([a - s * K * k, b - s * K * k * .8, a + s * K * k, b + s * K * k * .8], fill=(*[int(v * .86) for v in c], 255))


def zombie(coat, legs, hair, skin, lean, head, hem, foot=(0, 9), long_hair=False, hood=False, reach=0, one_shoe=False, tall=1.0, wear=(), rags=6):
    im = Image.new('RGBA', (W * K, H * K))
    d = ImageDraw.Draw(im)
    shade = lambda c, k: tuple(int(max(0, min(255, v * k))) for v in c)
    P = lambda pts, c: d.polygon([(x * K, y * K) for x, y in pts], fill=(*c, 255))
    E = lambda x, y, rx, ry, c: d.ellipse([(x - rx) * K, (y - ry) * K, (x + rx) * K, (y + ry) * K], fill=(*c, 255))
    hx, hy, base = 56, 192 - 78 * tall, 192
    knee = 6 + abs(lean) * .05                           # the more they fold, the more the knees go
    # the far leg, then the near one: hip, knee, ankle, shoe
    for k, (dx, c) in enumerate(((foot[1], shade(legs, .7)), (foot[0], legs))):
        x0, x1, x2 = hx + 2 - k * 4, hx + knee + dx * .6, hx - 1 + dx - k * 2
        y1 = (hy + base) / 2 + 2
        P([(x0 - 8, hy), (x0 + 8, hy), (x1 + 6.5, y1), (x2 + 5, base - 6), (x2 - 5, base - 6), (x1 - 7, y1)], c)
        P([(x2 - 5.4, base - 7), (x2 + 5.2, base - 7), (x2 + 5.6, base - 4.4), (x2 + 3, base - 6), (x2 + 1.4, base - 2.8), (x2 - 1, base - 5.6), (x2 - 3, base - 3), (x2 - 5.8, base - 5)], shade(c, .8))
        shoe = (38, 26, 20) if not (one_shoe and k) else skin
        P([(x2 - 6, base - 8), (x2 + 5, base - 8), (x2 + 9, base - 4), (x2 + 15, base - 1.5), (x2 + 15, base), (x2 - 6, base)], shoe)
    # the spine: from the hip up, turning forward all the way
    n, L = 26, 62 * tall
    pts, x, y = [(hx, hy)], hx, hy
    for i in range(n):
        a = math.radians(lean * (.25 + .95 * ((i + 1) / n) ** .8))
        x, y = x + math.sin(a) * L / n, y - math.cos(a) * L / n
        pts.append((x, y))
    w = [lerp([(0, (15, 14)), (.35, (14, 14)), (.75, (17, 13)), (.93, (13, 8)), (1.01, (8, 6))], i / n) for i in range(n + 1)]
    back, front = strip(pts, w)
    sx, sy = pts[int(n * .8)]                            # the shoulder
    a1 = math.radians(lean * 1.2)
    frayed = []
    # the far arm hangs behind the coat
    def arm(ox, c, out):
        ax, ay = sx + ox, sy + 1
        ex, ey = ax + 3 + out * .5, ay + 27
        wx, wy = ex + 1 + out, ey + 24 - abs(out) * .5
        P([(ax - 7, ay), (ax + 7, ay - 1), (ex + 6, ey), (wx + 5, wy), (wx - 5, wy + 1), (ex - 6.5, ey)], c)
        E(ax, ay, 7.2, 7, c)
        frayed.append(([(wx - 5, wy - .5), (wx + 5, wy - 1.5), (wx + 5.4, wy + 2.5), (wx + 3, wy + .6), (wx + 1.4, wy + 4.4), (wx - .6, wy + .8), (wx - 2.6, wy + 3.6), (wx - 5.4, wy + 1.6)], c))
        P([(wx - 3.6, wy), (wx + 3.8, wy), (wx + 4.4, wy + 7), (wx + 1.5, wy + 13), (wx - .5, wy + 9), (wx - 2.4, wy + 12.5), (wx - 4, wy + 6)], skin)
        P(*frayed.pop())
    arm(5, shade(coat, .62), reach + 3)
    # the coat's skirt, then the coat, the back of it in the dark
    hemline = [(hx + 16 - 33 * k / rags / 2, hy + hem + (0 if k % 2 else 5.5 - 2.6 * ((k // 2) % 3))) for k in range(rags * 2 + 1)]
    P([(hx - 15, hy - 6), (hx + 14, hy - 5)] + hemline, coat)
    P(back + front[::-1], coat)
    P(back + [(p[0] - (p[0] - q[0]) * .35, p[1] - (p[1] - q[1]) * .35) for p, q in zip(pts, back)][::-1], shade(coat, .74))
    E(hx - 4, hy - 2, 12, 9, shade(coat, .74)) if lean > 60 else None
    P([(hx - 15, hy - 6), (hx - 5, hy - 6), (hx - 5, hy + hem - 1), (hx - 8, hy + hem + 3), (hx - 11, hy + hem - 1), (hx - 17, hy + hem)], shade(coat, .74))
    # the head hangs from the neck, on its own angle
    nx, ny = pts[-1]
    h = math.radians(head)
    cx, cy = nx + math.sin(h) * 11, ny - math.cos(h) * 11
    def at(u, v):                                        # u: towards the face, v: towards the crown
        return cx + u * math.cos(h) + v * math.sin(h), cy + u * math.sin(h) - v * math.cos(h)
    P([at(-4, -16), at(5, -15), at(6, -4), at(-5, -4)], shade(skin, .8))
    face = [at(-7, 9), at(5, 10), at(9, 5), at(9.2, 1.8), at(12.6, -1.6), at(9, -2.8), at(7.4, -4.6), at(9.2, -6.2), at(8.2, -7.6), at(8.4, -10.4), at(5.6, -11.6), at(1.6, -9), at(-3.4, -4), at(-6, -2)]
    P(face, skin)
    P([at(-2.6, -1), at(1.6, -2), at(6, -2.4), at(7.2, -4.6), at(5.6, -7), at(4.4, -9.4), at(1.4, -8)], shade(skin, .58))      # the cheek, gone in
    P([at(-.4, -2.6), at(4.8, -3.4), at(5.4, -5), at(3.4, -7.4)], shade(skin, .4))
    P([at(-2, 0), at(2.4, .2), at(6.6, -1.2), at(6.2, -2.2), at(1.8, -1.6), at(-2.6, -1)], shade(skin, 1.12))                   # the bone over it
    P([at(4.2, 3), at(8.9, 2.8), at(9, -.2), at(5.6, -.6)], shade(skin, .4))                                                  # the eye, sunk
    P([at(5.8, -6.6), at(9.1, -6), at(8.6, -8.2), at(6, -7.9)], (48, 26, 32))                                                   # the mouth, open
    if hood:
        P([at(-13, 4), at(-9, 12), at(-1, 15), at(8, 12.5), at(9.5, 8), at(3, 7), at(1.5, -3), at(4, -13), at(-6, -16), at(-13, -8)], coat)
        P([at(-13, 4), at(-9, 12), at(-4, 13.6), at(-6, 3), at(-6, -16), at(-13, -8)], shade(coat, .74))
    else:
        cap = [at(-10.5, 0), at(-10, 8), at(-4, 13), at(4, 13), at(9.6, 8.5), at(8.6, 5.6), at(2, 6.5), at(-1, 1), at(-3.4, -6), at(-8, -6)]
        P(cap, hair)
        if long_hair:                                    # it hangs straight down, whatever the head does
            (ax, ay), (bx, by) = sorted([at(-10, 5), at(8, 11)])
            P([(ax - 1, ay - 3), (bx + 2, by - 4), (bx + 2.4, by + 17), (bx - 3, by + 26), ((ax + bx) / 2, max(ay, by) + 21), (ax + 2, ay + 22), (ax - 1.6, ay + 12)], hair)
    arm(0, shade(coat, 1.08), reach)
    d.line([((sx - 7) * K, (sy + 2) * K), ((sx - 4) * K, (sy + 27) * K)], fill=(*shade(coat, .6), 255), width=int(.9 * K))
    for bare in (False, True):
        worn(im, bare, [w[1:] for w in wear if w[0] == bare], coat, skin)
    im = im.resize((W, H), Image.LANCZOS)
    under = Image.new('RGBA', (W, H))                    # what they stand in: the lamp is behind them, to the right
    ImageDraw.Draw(under).ellipse([10, 186, 84, 197], fill=(8, 8, 22, 120))
    under = under.filter(ImageFilter.GaussianBlur(1.6))
    return im, under


NAVY, LONG, BROWN, CREAM, GREY, WINE = (30, 52, 72), (40, 62, 98), (74, 50, 34), (222, 204, 168), (92, 98, 106), (108, 44, 54)
DARK, JEANS, EARTH = (40, 42, 50), (36, 56, 88), (66, 54, 42)
PALE, SALLOW, ASH = (206, 208, 178), (196, 184, 142), (142, 126, 104)
CAST = {
    # the fold, the reach, the long hair, the hood, the one shoe
    'fold':  dict(coat=BROWN, legs=JEANS, hair=(74, 46, 28), skin=SALLOW, lean=78, head=165, hem=8, foot=(0, 12), wear=[(0, 'hole', 76, 98, 3.2), (0, 'stain', 60, 104, 4), (1, 'hole', 66, 152, 3.6)]),
    'coat':  dict(coat=LONG, legs=DARK, hair=(98, 60, 34), skin=PALE, lean=34, head=88, hem=34, foot=(-3, 10), reach=5, wear=[(0, 'patch', 66, 120, 4.4), (0, 'stain', 72, 92, 4)]),
    'hair':  dict(coat=CREAM, legs=JEANS, hair=(58, 36, 28), skin=PALE, lean=52, head=128, hem=22, foot=(0, 9), long_hair=True, wear=[(0, 'stain', 68, 104, 5), (0, 'hole', 60, 126, 3.4)]),
    'hood':  dict(coat=GREY, legs=DARK, hair=(40, 30, 28), skin=ASH, lean=24, head=60, hem=10, foot=(-4, 13), hood=True, reach=10, wear=[(0, 'hole', 64, 106, 3.4), (1, 'hole', 65, 150, 4)]),
    'shoe':  dict(coat=WINE, legs=EARTH, hair=(150, 140, 126), skin=SALLOW, lean=44, head=112, hem=9, foot=(1, 11), one_shoe=True, wear=[(0, 'patch', 68, 100, 4.2), (0, 'stain', 74, 84, 3.6), (0, 'hole', 58, 116, 3)]),
}


def night(im, lamp=1.0):
    """the pavement's own light: sodium from above and behind, the sky's blue for the rest, the feet in it"""
    a = np.asarray(im).astype(float) / 255
    c, al = a[..., :3], a[..., 3]
    yy = np.mgrid[0:H, 0:W][0] / H
    grey = c.mean(-1, keepdims=True)
    c = grey + (c - grey) * .82
    L = np.array([.155, .19, .34]) + np.array([1.0, .66, .32]) * (lamp * (.62 + .1 * yy))[..., None]
    o = c * L
    edge = al - np.asarray(Image.fromarray((al * 255).astype('uint8')).transform((W, H), Image.AFFINE, (1, 0, -1.6, 0, 1, -1.6))) / 255.
    o += np.clip(edge, 0, 1)[..., None] * np.array([1.0, .7, .38]) * .34 * lamp          # the lamp, on the side it stands
    return Image.fromarray((np.dstack([np.clip(o, 0, 1), al]) * 255 + .5).astype('uint8'), 'RGBA')


if __name__ == '__main__':
    for name, spec in CAST.items():
        im, under = zombie(**spec)
        under.alpha_composite(night(im))
        under.save(f'{OUT}/zombie-{name}-night.webp', quality=90, method=6)
        print(name)
