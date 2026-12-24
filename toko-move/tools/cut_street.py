"""THE STREET, IN LAYERS (v4.1). The owner's approved tram picture (art/sunny-new-locations,
tram-master.png, 1024 square) cut so the tram can drive: clouds, the street without its tram,
the tram, what stands in front of the tram, and the courier. Nothing is redrawn except what the
tram was hiding: the foot of the houses, the far pavement, the road and its rails, in colours
sampled beside them. `python3 -I tools/cut_street.py` writes scenes/street/*.webp.
Also a wet and a snowy street, from the same picture (the winter light of the pitch)."""
import json
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(HERE, 'art/sunny-new-locations')
OUT = os.path.join(HERE, 'scenes/street')
os.makedirs(OUT, exist_ok=True)
N, K = 1024, 4
master = Image.open(f'{A}/masters/tram-master.png').convert('RGB')
px = np.asarray(master).astype(float)
rng = np.random.default_rng(7)


def poly(*shapes, blur=0.6):
    """a soft mask from polygons, drawn four times over"""
    m = Image.new('L', (N * K, N * K))
    d = ImageDraw.Draw(m)
    for s in shapes:
        d.polygon([(x * K, y * K) for x, y in s], fill=255)
    m = m.resize((N, N), Image.LANCZOS)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m


def strokes(lines):
    m = Image.new('L', (N * K, N * K))
    d = ImageDraw.Draw(m)
    for w, pts in lines:
        d.line([(x * K, y * K) for x, y in pts], fill=255, width=int(w * K), joint='curve')
    return m.resize((N, N), Image.LANCZOS)


def smooth(pts, n=14):
    """a Catmull-Rom line through the points"""
    p = [pts[0], *pts, pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, e = (np.array(q, float) for q in p[i - 1:i + 3])
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t ** 2 + (3 * b - a - 3 * c + e) * t ** 3)))
    return [*out, tuple(pts[-1])]


ROOF = [(120, 322), (152, 328), (176, 330), (200, 333), (240, 343), (280, 353), (320, 364), (360, 376), (400, 389), (440, 402), (480, 417), (520, 431), (560, 443),
        (600, 456), (640, 469), (680, 484), (700, 493), (720, 500), (740, 508), (760, 517), (775, 523), (790, 532), (802, 542), (811, 553), (818, 565), (819.5, 577)]
SIDE = [(819.5, 600), (823, 601), (829.5, 607), (829.5, 636), (821, 640), (822, 712), (823, 748), (826.5, 760), (827.5, 788), (824, 806), (819, 818), (806, 826), (780, 831),
        (740, 833), (700, 832), (678, 827)]
FOOT = [(655, 823), (640, 812), (622, 799), (592, 779), (567, 761), (535, 737), (505, 716), (480, 697), (457, 681), (424, 660), (390, 640), (360, 616), (320, 590), (280, 564), (240, 542), (200, 517), (180, 505), (152, 489), (120, 470)]
body = [*smooth(ROOF, 6), *SIDE, *smooth(FOOT, 6)]
PANTO = [(4.4, smooth([(592, 375), (603, 363), (620, 355), (650, 352.5), (685, 353), (704, 357), (713, 366), (717.5, 374)])), (3.4, smooth([(606, 372), (616, 363), (640, 361.5), (690, 361.5), (702, 366), (707, 373)])),
         (3.6, [(624, 364), (695, 427)]), (3.6, [(685, 362), (708, 427)]), (5.5, [(692, 428), (709, 429)]), (8, [(701, 430), (660, 490)]), (3.2, [(705, 432), (678, 490)]), (2, [(640, 368), (684, 369)]), (1.6, [(648, 385), (698, 408)]), (3, [(618, 364), (626, 370)]), (4, [(683, 362), (694, 372)])]
tram_m = np.maximum(np.asarray(poly(body)), np.asarray(strokes(PANTO).filter(ImageFilter.GaussianBlur(0.4))))

# ── what the tram hides ────────────────────────────────────────────────────
VP = (-298, 196)                                  # where its lines meet: the way it drives


def ray(x0, y0, x):                               # the line from the vanishing point through (x0, y0), at x
    return VP[1] + (y0 - VP[1]) * (x - VP[0]) / (x0 - VP[0])


def band(y_far, y_near, x0=100, x1=840):          # a strip of ground between two such lines, given at x=825
    return [(x0, ray(825, y_far, x0)), (x1, ray(825, y_far, x1)), (x1, ray(825, y_near, x1)), (x0, ray(825, y_near, x0))]


street = px.copy()
hole = np.asarray(Image.fromarray(tram_m).filter(ImageFilter.MaxFilter(11))).astype(float) / 255
hole = np.maximum(hole, np.asarray(poly([(815, 645), (826, 645), (828, 690), (815, 690)])) / 255)                       # the car's end showing past the cab
hole = np.maximum(hole, np.asarray(poly([(655, 818), (840, 800), (845, 842), (815, 856), (720, 856), (690, 848), (640, 829), (585, 790), (600, 775)], blur=2)) / 255)   # its shadow on the road
# the houses run on down behind it, flat, in their own colours
fill = px.copy()
leaf = Image.new('RGB', (N, N), (84, 100, 45))            # the bow's thin lines, over the tree and the red wall
for _ in range(900):
    x, y, q = rng.integers(500, 690), rng.integers(330, 450), rng.integers(5, 11)
    ImageDraw.Draw(leaf).ellipse([x - q, y - q, x + q, y + q], fill=[(84, 100, 45), (128, 129, 52), (104, 115, 48)][rng.integers(3)])
fill[330:445, 510:676] = np.asarray(leaf)[330:445, 510:676]
fill[330:445, 676:679] = (52, 50, 48)
fill[330:445, 679:760] = np.median(px[285:315, 690:720].reshape(-1, 3), axis=0)


def lay(mask, colour, a=1.0):
    global fill
    m = np.asarray(mask).astype(float)[..., None] / 255 * a
    fill = fill * (1 - m) + np.array(colour, float) * m


s = lambda x, y, r=5: np.median(px[y - r:y + r, x - r:x + r].reshape(-1, 3), axis=0)
road_c = np.percentile(px[688:712, 832:856].reshape(-1, 3), 40, axis=0)
walk_c, stone, cream, dark = s(850, 632, 4), s(860, 470), s(455, 396, 3), np.array((38, 45, 50.))
lay(poly([(100, 300), (516, 300), (516, 560), (100, 560)]), cream)
lay(poly([(100, ray(825, 566, 100)), (516, ray(825, 566, 516)), (516, ray(825, 604, 516)), (100, ray(825, 604, 100))]), cream * 0.8)
for x0 in (238, 300, 340, 372, 442, 474, 500):                                           # its ground floor: a row of dark shop windows
    y0 = ray(825, 552, x0)
    lay(poly([(x0, y0 - 16), (x0 + 13, y0 - 12), (x0 + 13, y0 + 4), (x0, y0)]), s(298, 350, 2))
lay(poly([(516, 424), (684, 480), (684, 640), (516, 640)]), s(560, 420, 6) * 0.86)       # the park: hedge under the trees
rows = np.linspace(0, np.pi * 9, 60)
lay(poly([(510, 640), *[(510 + 178 * i / 59, ray(825, 520, 510 + 178 * i / 59) - 7 - 5 * abs(np.sin(a))) for i, a in enumerate(rows)], (688, 640)]), s(600, 400, 8))
lay(poly([(678, 438), (900, 438), (900, 640), (678, 640)]), stone)                       # the red house's stone floor, its door and window
lay(poly([(716, 466), (760, 470), (760, 560), (716, 548)]), s(740, 495, 3))
lay(poly([(800, 486), (826, 488), (826, 590), (800, 584)]), s(815, 500, 3))
lay(poly([(678, ray(825, 580, 678)), (840, ray(825, 580, 840)), (840, 660), (678, 660)]), stone * 0.74)
lay(poly(band(604, 1100)), road_c)
lay(poly(band(602, 652)), walk_c)
lay(poly(band(650, 658)), walk_c * 0.74)
lay(poly(band(683, 686.5, 300)), (232, 220, 202))        # the lane's edge line
fill += np.asarray(Image.fromarray((rng.random((N, N)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))).astype(float)[..., None] / 255 * 5 - 2.5
# the rails come up to meet the ones the picture already has
r1 = smooth([(152, 440), (330, 551), (520, 681), (650, 780), (700, 822), (748, 860)])
r2 = smooth([(152, 415), (330, 512), (520, 625), (680, 737), (780, 820), (826, 856)])
for r in (r1, r2):
    lay(strokes([(8, r)]).filter(ImageFilter.GaussianBlur(1)), road_c * 0.8)
    lay(strokes([(3.4, r)]), (38, 42, 46))
    lay(strokes([(1, [(x + 1.6, y - 1.6) for x, y in r])]), (150, 146, 140))
# the platform's edge, along the foot of the tram
edge = [(x + 3, y - 1) for x, y in smooth(FOOT[::-1], 6) if x < 660]
lay(poly([*edge, (690, 846), (690, 870), (120, 870)], blur=1), (150, 134, 120))
hole = np.maximum(hole, np.asarray(Image.fromarray((hole * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255 * (np.arange(N) > 700))
h = np.clip(hole, 0, 1)[..., None]
street = street * (1 - h) + fill * h

# ── the sky, let go of ─────────────────────────────────────────────────────
r_, g_, b_ = px[..., 0], px[..., 1], px[..., 2]
yy, xx = np.mgrid[0:N, 0:N]
blue = (b_ > r_ * 1.12) & (b_ > 120) & (yy < 330) & (g_ > 95)
white = (r_ > 205) & (g_ > 200) & (b_ > 185)
boxes = [(345, 28, 478, 70), (622, 30, 920, 112), (586, 182, 674, 204)]
cloud = np.zeros((N, N), bool)
for x0, y0, x1, y1 in boxes:
    cloud[y0:y1, x0:x1] = white[y0:y1, x0:x1]
sky = blue | cloud
sky &= ~((xx < 154) | ((xx < 565) & (yy > 100) & (yy > 118 + (xx - 152) * 0.10)))             # windows are not sky
sky &= ~((xx > 664) & (yy > 236)) & ~((xx > 676) & (yy > 214))
sky_m = Image.fromarray((sky * 255).astype('uint8')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
sky_a = np.asarray(sky_m).astype(float) / 255
# clouds alone, whole
ca = np.asarray(Image.fromarray((cloud * 255).astype('uint8')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(0.8)))
clouds = np.dstack([np.full((N, N, 3), (247, 243, 232), float), ca])
cl = Image.fromarray(clouds.astype('uint8'), 'RGBA').crop((0, 0, N, 256))


def rgba(rgb, a):
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.asarray(a).astype(float) * (255 if np.asarray(a).max() <= 1 else 1)]).astype('uint8'), 'RGBA')


def save(im, name, q=88):
    im.save(f'{OUT}/{name}.webp', quality=q, method=6, alpha_quality=95)


# ── the courier, on their own (the pavement behind them stays as painted: they only ever grow) ──
who = [(425, 698), (419, 706), (418, 742), (412, 752), (413, 778), (419, 784), (418, 802), (424, 806), (421, 846), (422, 857), (438, 858), (441, 852), (441, 860), (462, 861), (463, 851), (454, 844), (458, 806), (463, 800), (460, 760), (470, 752),
       (494, 744), (496, 722), (478, 716), (460, 724), (458, 735), (450, 718), (446, 703)]
head = Image.new('L', (N * K, N * K))
ImageDraw.Draw(head).ellipse([(440 - 13.4) * K, (688.5 - 13.8) * K, (440 + 13.4) * K, (688.5 + 13.8) * K], fill=255)
courier_m = np.maximum(np.asarray(poly(who)), np.asarray(head.resize((N, N), Image.LANCZOS)))

# ── what stands before the tram: the corner house, its tree, the lamp post ──
front_m = poly([(0, 0), (152.5, 0), (152.5, 560), (150, 700), (0, 700)], [(171.5, 226), (184.5, 226), (185.5, 798), (171, 798)], [(155, 578), (198, 578), (198, 605), (186, 605), (170, 602), (158, 594)], blur=0.5)


def looks(rgb, kind):
    """the same street in other weather"""
    if kind == 'clear':
        return rgb
    x = np.clip(rgb, 0, 255) / 255
    lum = (x @ [.3, .59, .11])[..., None]
    if kind == 'rain':
        x = lum + (x - lum) * 0.66
        x = x * np.array([.80, .87, .95]) * 0.94 + np.array([.02, .03, .045])
    else:
        hsv = np.asarray(Image.fromarray((np.clip(rgb, 0, 255)).astype('uint8')).convert('HSV')).astype(float) / 255
        hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
        tree = (hh > .16) & (hh < .36) & (ss > .3) & (vv > .2) & (yy < 760)
        t = np.asarray(Image.fromarray((tree * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2)))[..., None] / 255
        x = x * (1 - t) + t * (lum * .6 + np.array([.45, .465, .485]))
        lum = (x @ [.3, .59, .11])[..., None]
        x = lum + (x - lum) * .62
        x = x * np.array([.88, .94, 1.04]) + np.array([.03, .045, .08])
        ground = (ss < .38) & (vv > .28) & (yy > np.where(xx < 152, 700, np.where(xx > 830, 612, ray(825, 606, xx))))
        g = np.asarray(Image.fromarray((ground * 255).astype('uint8')).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(2)))[..., None] / 255
        x = x * (1 - g * .55) + np.array([.90, .94, 1.0]) * g * .55
    return np.clip(x, 0, 1) * 255


if __name__ == '__main__':
    save(cl, 'clouds')
    for kind in ('clear', 'rain', 'snow'):
        tail = '' if kind == 'clear' else f'-{kind}'
        save(rgba(looks(street, kind), 1 - sky_a), f'street{tail}')
        save(rgba(looks(px, kind), front_m), f'front{tail}')
    shade = np.asarray(poly([(120, 470), (655, 826), (690, 846), (760, 853), (815, 848), (838, 826), (836, 790), (700, 700), (300, 480)], blur=5)).astype(float) / 255 * 0.42
    a = tram_m.astype(float) / 255 * np.clip((xx - 151.5), 0, 1)      # it begins behind the corner house
    both = a + shade * (1 - a)
    # the lamp post stood before it: the tram's own side runs on under it, along its lines
    car = px.copy()
    for x in range(168, 190):
        k = (x - 168) / 22
        ys = np.arange(300, 540)
        for src, w in ((167, 1 - k), (190, k)):
            y2 = np.clip(VP[1] + (ys - VP[1]) * (src - VP[0]) / (x - VP[0]), 0, N - 1).astype(int)
            car[ys, x] = car[ys, x] * (0 if src == 167 else 1) + px[y2, src] * w
    rgb = np.where(both[..., None] > 0, (car * a[..., None] + np.array([30, 28, 34.]) * (shade * (1 - a))[..., None]) / np.maximum(both, 1e-6)[..., None], 0)
    save(rgba(rgb, both), 'tram', 90)
    save(rgba(px, courier_m).crop((392, 660, 520, 880)), 'courier', 92)
    boxes = {'land': {}, 'actor': {}}
    # ── the walls, as masks: a stop's own colours are laid on them (js/street.js)
    r, g, b = street[..., 0], street[..., 1], street[..., 2]
    red = (r > g * 1.45) & (r > 95) & (xx > 664) & (yy > 205) & (yy < 450)
    far = (r > 165) & (g > 145) & (r - b > 18) & (xx > 153) & (xx < 566) & (yy > 80) & (yy < 440)
    near = (r > 165) & (g > 140) & (r - b > 25) & (r >= g) & (xx < 153) & (yy < 640)
    for name, m in (('red', red), ('far', far), ('near', near)):
        a = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
        save(Image.merge('RGBA', [Image.new('L', (N, N), 0)] * 3 + [a]).resize((512, 512), Image.LANCZOS), f'wall-{name}', 70)
    # ── each stop's landmark (make_act1.py's), small, down the end of the street
    for f in sorted(os.listdir(os.path.join(HERE, 'scenes/stop/916'))):
        if f.startswith('01b-land-'):
            k = f[9:-5]
            if k in ('olympiaterminaali', 'kruunuvuori', 'laajasalo', 'kauppatori', 'lansiterminaali'):
                continue                                  # all water: these stops have a picture of their own, or none
            im = Image.open(os.path.join(HERE, 'scenes/stop/916', f)).convert('RGBA')
            im = im.crop(im.getbbox())
            q = min(150 / im.width, 215 / im.height)
            im = im.resize((round(im.width * q * 1.5), round(im.height * q * 1.5)), Image.LANCZOS)
            w, h_ = im.width / 1.5, im.height / 1.5
            x, y = 612 - w / 2, 322 - h_
            save(im, f'land-{k}', 86)
            boxes['land'][k] = [round(v / N, 4) for v in (x, y, w, h_)]
        # ── who the card is about (make_actors.py's), on the pavement beside the courier
        if f.startswith('07-actor-'):
            k = f[9:-5]
            im = Image.open(os.path.join(HERE, 'scenes/stop/916', f)).convert('RGBA')
            im = im.crop(im.getbbox())
            q = {'gull': .5, 'gull2': .5, 'umbrella': .56, 'puffy': .56, 'dog': .8, 'busker': .56}.get(k, .585)
            w, h_ = im.width * q, im.height * q
            foot = {'gull': (487, 725), 'gull2': (505, 858), 'umbrella': (560, 868), 'puffy': (566, 866), 'dog': (560, 852), 'busker': (560, 866)}.get(k, (556, 856))
            x, y = foot[0] - w / 2, foot[1] - h_
            save(im.resize((round(w * 1.3), round(h_ * 1.3)), Image.LANCZOS), f'actor-{k}', 90)
            boxes['actor'][k] = [round(v / N, 4) for v in (x, y, w, h_)]
    json.dump(boxes, open(f'{OUT}/street.json', 'w'), separators=(',', ':'))
    for f in sorted(os.listdir(OUT)):
        print(f, os.path.getsize(f'{OUT}/{f}') // 1024, 'KB')
