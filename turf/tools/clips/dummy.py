"""The posing dummy: a jointed figure, seen from the board's side, for a generator to copy POSES from.

It is a guide and never game art. The finished clips could not do this job: every
one of the seven walks has two steps that are nearly the same drawing or legs that
swap sides, and a copied fault is a fault times nineteen people.

Space is the FIGURE's own: f forward, r to its right, u up; 100 units is a standing
person. Forward runs along a tile edge, so the front view heads down-right and the
rear view up-right. Right limbs are orange, left limbs blue.
"""
import math
import numpy as np
from PIL import Image

CELL, STAND, OX, OY = 512, 300, 250, 408        # px a picture quarter, a standing figure, and where its feet go
ELEV = math.radians(24)
KEY = (255, 0, 255)
BODY, RIGHT, LEFT, FACE, HAIR, STEEL, GRIP = (150, 152, 160), (232, 138, 52), (70, 132, 206), (240, 226, 205), (112, 114, 122), (236, 238, 240), (92, 70, 54)
v = lambda *a: np.array(a, float)
unit = lambda a: a / (np.linalg.norm(a) or 1)

def limb(a, b, la, lb, bend):
    """The joint between a and b, bent toward `bend`; b is pulled in when it is out of reach."""
    d = b - a; n = np.linalg.norm(d); reach = min(max(n, 1e-3), (la + lb) * .995); b = a + unit(d) * reach
    x = (la * la - lb * lb + reach * reach) / (2 * reach); h = math.sqrt(max(0, la * la - x * x)); u = unit(b - a)
    return a + u * x + unit(bend - u * bend.dot(u)) * h, b

# A pose: hip (f, r, u) · pitch forward / roll right / twist right, degrees · feet and hands as targets.
# aim is where the weapon points; toe tips a foot onto its toes.
def P(hip=(0, 0, 40), pitch=4, roll=0, twist=0, R=(8, 8, 0), L=(-8, -8, 0), hr=(6, 17, 40), hl=(8, -17, 42), aim=(1, 0, -.6), head=0, toeR=0, toeL=0, **k):
    return dict(hip=v(*hip), pitch=pitch, roll=roll, twist=twist, R=v(*R), L=v(*L), hr=v(*hr), hl=v(*hl), aim=v(*aim), head=head, toeR=toeR, toeL=toeL, **k)

WALK = [  # contact, passing, contact, passing: the two halves are different legs, not a mirror
    P(hip=(0, 0, 37), pitch=12, twist=-14, R=(22, 6, 0), L=(-24, -6, 6), toeL=50, toeR=-14, hr=(-14, 17, 44), hl=(20, -14, 50), aim=(.2, .2, -1)),
    P(hip=(0, 0, 42), pitch=9, R=(-1, 5, 0), L=(0, -6, 17), toeL=38, hr=(0, 18, 42), hl=(8, -17, 45), aim=(.5, .1, -1), kneeL=1),
    P(hip=(0, 0, 37), pitch=12, twist=14, L=(22, -6, 0), R=(-24, 6, 6), toeR=50, toeL=-14, hr=(20, 14, 50), hl=(-14, -17, 44), aim=(1, 0, .1)),
    P(hip=(0, 0, 42), pitch=9, L=(-1, -5, 0), R=(0, 6, 17), toeR=38, hr=(8, 17, 45), hl=(0, -18, 42), aim=(.8, 0, -.6), kneeR=1),
]
STAB = [
    P(hip=(-7, 0, 35), pitch=-4, twist=42, R=(-18, 9, 0), L=(12, -8, 0), hr=(-20, 20, 58), hl=(18, -12, 56), aim=(1, -.1, .15)),
    P(hip=(9, 0, 31), pitch=22, twist=-38, R=(27, 6, 0), L=(-24, -8, 3), toeL=40, hr=(66, 5, 60), hl=(-12, -24, 42), aim=(1, 0, .02)),
    P(hip=(11, 0, 30), pitch=30, twist=-40, R=(27, 6, 0), L=(-22, -8, 3), toeL=40, hr=(52, 2, 30), hl=(-10, -24, 48), aim=(.7, -.1, -.7)),
    P(hip=(0, 0, 38), pitch=8, twist=-6, R=(12, 8, 0), L=(-12, -8, 0), hr=(17, 10, 52), hl=(12, -14, 48), aim=(.75, -.1, .9)),
]
SWING = [
    P(hip=(-6, 0, 36), pitch=-12, twist=34, R=(-17, 9, 0), L=(12, -8, 0), hr=(-12, 19, 96), hl=(24, -15, 62), aim=(-.75, .1, .6)),
    P(hip=(9, 0, 31), pitch=24, twist=-32, R=(26, 6, 0), L=(-23, -8, 3), toeL=40, hr=(62, 6, 58), hl=(-10, -24, 44), aim=(1, 0, .12)),
    P(hip=(11, 0, 29), pitch=36, twist=-40, R=(27, 6, 0), L=(-22, -8, 3), toeL=40, hr=(46, 2, 22), hl=(-10, -24, 50), aim=(.75, -.05, -.62)),
    P(hip=(0, 0, 38), pitch=8, twist=-6, R=(12, 8, 0), L=(-12, -8, 0), hr=(15, 13, 46), hl=(12, -14, 48), aim=(.7, .1, .8)),
]
HEAVY = [dict(p, both=1) for p in SWING]
HEAVY[0] = P(hip=(-6, 0, 36), pitch=-10, twist=24, R=(-17, 9, 0), L=(12, -8, 0), hr=(-4, 12, 90), aim=(-.85, .1, .5), both=1)
SHOOT = [
    P(hip=(0, 0, 37), pitch=2, twist=14, R=(-11, 9, 0), L=(11, -8, 0), hr=(20, 8, 54), hl=(18, 2, 52), aim=(1, 0, -.35)),
    P(hip=(-5, 0, 36), pitch=-12, twist=4, R=(-14, 9, 0), L=(11, -8, 0), hr=(29, 4, 78), hl=(20, -6, 70), aim=(.8, 0, .62)),
    P(hip=(1, 0, 36), pitch=7, twist=4, R=(-13, 9, 0), L=(12, -8, 0), hr=(38, 4, 64), hl=(32, 0, 61), aim=(1, 0, 0)),
    P(hip=(0, 0, 38), pitch=4, twist=8, R=(-9, 9, 0), L=(9, -8, 0), hr=(18, 14, 44), hl=(12, -15, 44), aim=(.8, 0, -.75)),
]
FALL = [
    P(hip=(-3, 0, 37), pitch=-14, twist=20, roll=6, head=-22, R=(-13, 8, 0), L=(12, -8, 0), hr=(-2, 22, 44), hl=(16, -12, 58), aim=(.3, .4, -.9)),
    P(hip=(-12, 0, 35), pitch=-30, twist=8, head=-26, R=(-27, 8, 0), L=(12, -8, 2), toeL=-28, hr=(4, 30, 62), hl=(16, -28, 66), aim=(.4, .8, .3)),
    P(hip=(-15, 0, 15), pitch=-24, twist=-10, head=30, R=(8, 9, 0), L=(13, -10, 0), hr=(-32, 17, 3), hl=(-6, -20, 26), aim=(.35, .9, .12)),
    P(hip=(5, 0, 8), pitch=-88, twist=0, head=0, R=(41, 12, 4), L=(38, -14, 4), toeR=-68, toeL=-52, hr=(-11, 33, 4), hl=(-31, -30, 4), aim=(.6, .8, 0), lie=1),
]
SHEETS = {'walk': WALK, 'stab': STAB, 'swing': SWING, 'heavy': HEAVY, 'shoot': SHOOT, 'fall': FALL}
STRIKE = {'knife': 'stab', 'club': 'swing', 'hammer': 'heavy', 'gun': 'shoot'}

def body(p, arm):
    """-> spheres (n, 4) and their colours; a limb is a row of them."""
    S, C = [], []
    def rod(a, b, ra, rb, c):
        n = max(2, int(np.linalg.norm(b - a) / 1.1))
        for i in range(n + 1): t = i / n; S.append((*(a + (b - a) * t), ra + (rb - ra) * t)); C.append(c)
    pt, ro, tw = (math.radians(p[k]) for k in ('pitch', 'roll', 'twist'))
    up = unit(v(math.sin(pt), math.sin(ro), math.cos(pt) * math.cos(ro))); fw = unit(v(1, 0, 0) - up * up[0]) if abs(up[0]) < .98 else v(0, 0, 1)
    rt = np.cross(up, fw) * (1 if np.cross(up, fw)[1] > 0 else -1)
    sr = rt * math.cos(tw) - fw * math.sin(tw); sf = fw * math.cos(tw) + rt * math.sin(tw)
    hip = p['hip']; chest = hip + up * 25
    rod(hip - rt * 3, hip + rt * 3, 10.5, 10.5, BODY); rod(hip, chest - up * 3, 11.5, 12.5, BODY); rod(chest - sr * 9, chest + sr * 9, 8.5, 8.5, BODY)
    ht = math.radians(p['head']); hu = unit(up * math.cos(ht) + sf * math.sin(ht)); hf = unit(sf * math.cos(ht) - up * math.sin(ht))
    look = unit(hf * .75 + v(1, 0, 0) * .6) if not p.get('lie') else hf
    hc = chest + up * 6 + hu * 15; rod(chest, hc, 5, 5, BODY); head = (hc, 14.6, look)
    for s, foot, toe, c, k in ((1, p['R'], p['toeR'], RIGHT, 'kneeR'), (-1, p['L'], p['toeL'], LEFT, 'kneeL')):
        top = hip + rt * 7 * s; ank = foot + v(-3 if toe <= 0 else 0, 0, 5 + max(0, toe) * .1)
        bend = v(0, .25 * s, 1) if p.get('lie') else v(1, .12 * s, .35)
        kn, ank = limb(top, ank, 19.5, 18.5, bend); rod(top, kn, 9, 7.6, c); rod(kn, ank, 7.6, 6.6, c)
        t = math.radians(toe); rod(ank - v(1, 0, 1), ank + v(9 * math.cos(t), 1.2 * s, -9 * math.sin(t) - 1.2), 5.4, 4.6, c)
    aim = unit(p['aim'])
    hands = [(1, p['hr'], RIGHT), (-1, p['hr'] - aim * 11 if p.get('both') else p['hl'], LEFT)]
    for s, hand, c in hands:
        sh = chest + sr * 15.5 * s; el, hand = limb(sh, hand, 16, 15, v(-.8, .7 * s, -.7) if not p.get('lie') else v(0, s, .1))
        rod(sh, el, 6.4, 5.6, c); rod(el, hand, 5.6, 4.6, c); rod(hand, hand, 5.4, 5.4, c)
        if s == 1: grip = hand
    if arm == 'knife': rod(grip, grip + aim * 5, 2, 2, GRIP); rod(grip + aim * 6, grip + aim * 22, 2.1, .7, STEEL)
    if arm == 'club': rod(grip - aim * 4, grip + aim * 27, 1.9, 3.3, STEEL)
    if arm == 'gun':
        rod(grip, grip + aim * 14, 2.4, 2.2, STEEL)
    if arm == 'hammer':
        rod(grip - aim * 15, grip + aim * 24, 1.8, 1.8, GRIP); side = unit(np.cross(aim, v(0, 1, 0))); rod(grip + aim * 25 - side * 6, grip + aim * 25 + side * 6, 4.4, 4.4, STEEL)
    return np.array(S), C, head

def draw(p, arm, rear):
    """One figure -> RGBA quarter with its feet's origin at (OX, OY), 3 flat tones and an outline."""
    S, C, (hc, hr, look) = body(p, arm); k = STAND / (96 * math.cos(ELEV) + 6)
    q = math.sqrt(.5); ce, se = math.cos(ELEV), math.sin(ELEV)
    def cam(a):  # x right, y down, z toward the viewer
        f, r, u = a[..., 0], a[..., 1], a[..., 2]
        x = (f + r) * q if rear else (f - r) * q; near = (r - f) * q if rear else (f + r) * q
        return np.stack([x, -(u * ce - near * se), near * ce + u * se], -1)
    z = np.full((CELL, CELL), -1e9); rgb = np.zeros((CELL, CELL, 3)); yy, xx = np.mgrid[0:CELL, 0:CELL]; sun = unit(v(-.5, -.75, .55))
    face = cam(look)
    balls = [(cam(s[:3]) * k, s[3] * k, c, 0) for s, c in zip(S, C)] + [(cam(hc) * k, hr * k, HAIR, 1)]
    for (cx, cy, cz), r, col, hd in balls:
        cx += OX; cy += OY; x0, x1, y0, y1 = (int(max(0, min(CELL, t))) for t in (cx - r - 1, cx + r + 2, cy - r - 1, cy + r + 2))
        if x1 <= x0 or y1 <= y0: continue
        X = (xx[y0:y1, x0:x1] - cx) / r; Y = (yy[y0:y1, x0:x1] - cy) / r; D = X * X + Y * Y; Z = np.sqrt(np.clip(1 - D, 0, 1)); w = cz + Z * r
        on = (D <= 1) & (w > z[y0:y1, x0:x1]); lit = X * sun[0] + Y * sun[1] + Z * sun[2]
        tone = np.where(lit > .55, 1.12, np.where(lit > .05, .92, .68))[..., None]; c = np.broadcast_to(np.array(col, float), (*X.shape, 3)).copy()
        if hd:
            n = X * face[0] + Y * face[1] + Z * face[2]; c[n > .42] = FACE
            side = np.cross(face, v(0, -1, 0)); a = X * side[0] + Y * side[1] + Z * side[2]; up = -Y * ce + Z * se
            c[(n > .55) & (abs(abs(a) - .34) < .12) & (abs(Y - face[1] * .8 + .02) < .17)] = (30, 28, 32)
        z[y0:y1, x0:x1][on] = w[on]; rgb[y0:y1, x0:x1][on] = np.clip(c * tone, 0, 255)[on]
    m = z > -1e8; out = np.zeros((CELL, CELL, 4), 'uint8'); g = m.copy()
    for _ in range(3): q2 = np.pad(g, 1); g = q2[1:-1, 1:-1] | q2[:-2, 1:-1] | q2[2:, 1:-1] | q2[1:-1, :-2] | q2[1:-1, 2:]
    # inner lines where one part passes in front of another
    e = np.zeros_like(m); e[:, 1:] |= abs(z[:, 1:] - z[:, :-1]) > 26; e[1:] |= abs(z[1:] - z[:-1]) > 26; e &= m; e = e | np.roll(e, 1, 0) & m
    rgb[e] = (38, 34, 42); out[..., :3] = rgb; out[g & ~m] = (24, 20, 24, 255); out[g, 3] = 255
    return Image.fromarray(out)

def quarters(clip, row, arm):
    """walk / strike / fall, for somebody holding `arm`."""
    two = arm == 'hammer' and clip != 'fall'
    return [draw(dict(p, both=1, hr=v(p['hr'][0] * .3 + 14, 9, 46), aim=v(.3, 1, .1)) if two and clip == 'walk' else p, arm, row == 'rear')
            for p in SHEETS[STRIKE[arm] if clip == 'strike' else clip]]

def sheet(clip, row, arm='knife'):
    """Four figures on flat magenta, read left to right and down."""
    W = Image.new('RGB', (CELL * 2, CELL * 2), KEY)
    for i, c in enumerate(quarters(clip, row, arm)): W.paste(c, (i % 2 * CELL, i // 2 * CELL), c)
    return W
