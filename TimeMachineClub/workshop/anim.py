"""anim.py: the movement language of the flat Toko (studio/src/reel/anim.ts), for the 3D one. Everything is a pure function of time, in seconds."""
import math
clamp = lambda x, a=0., b=1.: min(b, max(a, x)); lerp = lambda a, b, k: a + (b - a) * k
seg = lambda t, a, b: clamp((t - a) / max(1e-6, b - a)); io = lambda p: .5 - .5 * math.cos(math.pi * clamp(p)); ioc = lambda p: 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2; outc = lambda p: 1 - (1 - clamp(p)) ** 3; inc = lambda p: clamp(p) ** 3
def spring(t, z=.55, w=13.):      # 0 -> 1 with overshoot
    if t <= 0: return 0.
    if z >= 1: return 1 - math.exp(-w * t) * (1 + w * t)
    d = w * math.sqrt(1 - z * z); return 1 - math.exp(-z * w * t) * (math.cos(d * t) + z * w / d * math.sin(d * t))
def sk(t, keys):      # [(time, value, zeta, omega)]: each key springs from the last value to its own. values may be tuples
    v = keys[0][1]; tup = isinstance(v, (tuple, list)); v = list(v) if tup else v
    for a, b in zip(keys, keys[1:]):
        k = spring(t - b[0], *(b[2:] or (.55, 13.)))
        if tup: v = [x + (q - p) * k for x, p, q in zip(v, a[1], b[1])]
        else: v += (b[1] - a[1]) * k
    return tuple(v) if tup else v
def ek(t, start, segs, e=ioc):      # eased, no overshoot: [(t0, t1, value)]
    v = start; tup = isinstance(v, (tuple, list))
    for a, b, q in segs: p = e(seg(t, a, b)); v = tuple(lerp(x, y, p) for x, y in zip(v, q)) if tup else lerp(v, q, p)
    return v
def imp(t, t0, amp, z=.35, w=18.):      # a knock that rings out
    u = t - t0
    if u <= 0: return 0.
    d = w * math.sqrt(1 - z * z); return amp * math.exp(-z * w * u) * math.sin(d * u)
bump = lambda t, c, w: math.exp(-((t - c) / w) ** 2)
def blink(t, at):      # closes in .17, stays .12, opens in .36: the canon tempo. 0 open, 1 shut
    k = 0.
    for b in at:
        u = t - b
        if 0 < u < .65: k = max(k, math.sin(u / .17 * math.pi / 2) if u < .17 else 1. if u < .29 else 1 - math.sin((u - .29) / .36 * math.pi / 2))
    return k
def wob(t, s=0., f=1.):      # slow, never the same: for standing still without being still
    return .6 * math.sin(t * 1.13 * f + s) + .3 * math.sin(t * 1.93 * f + 2.1 * s + 1) + .1 * math.sin(t * 3.7 * f + s * 3)
