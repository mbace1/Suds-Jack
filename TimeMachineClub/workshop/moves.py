"""moves.py: what Toko does, as functions of time. Poses are dicts for rig.Toko.pose; times in seconds."""
from anim import *
def add(a, b): return tuple(x + y for x, y in zip(a, b))
def mixp(a, b, k): return tuple(lerp(x, y, k) for x, y in zip(a, b))
DOWN_L, DOWN_R = (-.10, -.03, -.29), (.10, -.03, -.29)
def idle(t, seed=0.):      # standing is never still: breath, weight from foot to foot, arms that hang and follow
    b = math.sin(t * 2.6); w = wob(t, seed, .8); return dict(sq=1 + .012 * b, hip=.016 * w, bend=-.035 * w, twist=.03 * wob(t, seed + 2, .7), hL=add(DOWN_L, (.010 * w, 0, .010 * b)), hR=add(DOWN_R, (.010 * w, 0, .010 * b)), hz=.004 * math.sin(t * 2.6 - .5), z=0., pitch=0., crouch=0.)
def walk(ph, stride=.16, lift=.085, sway=.030, face=1.):
    """ph: phase in steps*pi. feet travel under a body that moves on. face=1 walks towards us, -1 away, side: use turn"""
    def foot(p): c = math.cos(p); up = max(0, math.sin(p)); return (0, -face * stride * -c * .5 if False else face * stride * c * .5, lift * up, .55 * up * (1 if c > 0 else .4) - .25 * max(0, -c) * (1 if up <= 0 else 0))
    b = abs(math.sin(ph)); s_ = math.sin(ph + .3); return dict(fL=foot(ph), fR=foot(ph + math.pi), sq=1 + .045 * (b - .5), z=.020 * b, hip=sway * math.cos(ph), bend=.07 * math.cos(ph), twist=.16 * math.cos(ph), pitch=-.05 * face, hL=(-.13 - .03 * b, -.03 + .15 * math.cos(ph) * face * -1, -.25 + .05 * abs(math.cos(ph))), hR=(.13 + .03 * b, -.03 + .15 * math.cos(ph) * face, -.25 + .05 * abs(math.cos(ph))), hz=.012 * math.sin(2 * ph - .9), cL=.45, cR=.45)
def wave(t, t0, t1, side='R'):      # up with a swing, three or four waves from the elbow, and down again
    sg = 1 if side == 'R' else -1; k = spring(t - t0, .5, 11) * (1 - io(seg(t, t1, t1 + .30))); w = math.sin((t - t0) * 12.5) * seg(t, t0 + .12, t0 + .35) * (1 - seg(t, t1 - .05, t1 + .1)); d = DOWN_R if sg > 0 else DOWN_L
    return {'h' + side: mixp(d, (sg * (.250 + .060 * w), -.10, .245 - .015 * abs(w)), k), 'd' + side: tuple(lerp(a, b, clamp(k * 1.2)) for a, b in zip((sg * .1, -.2, -1), (sg * (.12 + .55 * w), -.12, 1))), 'c' + side: lerp(.28, .02, clamp(k)), 'e' + side: (sg * .9, .35, -.8), 'bend': -sg * .06 * k + sg * .025 * w * k, 'hip': sg * .02 * k}
def jump(t, t0, h=.34, T=.50):      # crouch, stretch, hang, squash, settle
    a = bump(t, t0 - .02, .085); u = seg(t, t0 + .06, t0 + .06 + T); up = 4 * h * u * (1 - u); v = abs(1 - 2 * u) if 0 < u < 1 else 0; land = imp(t, t0 + .06 + T, .30, .33, 17); air = math.sin(math.pi * u) if 0 < u < 1 else 0
    return dict(z=up, sq=1 - .17 * a + .16 * v * (1 if 0 < u < 1 else 0) - land, crouch=1.0 * a + max(0, land) * 1.7, hL=mixp(add(DOWN_L, (0, .10 * a, .05 * a)), (-.25, -.06, .22), air ** .6 if air > 0 else 0), hR=mixp(add(DOWN_R, (0, .10 * a, .05 * a)), (.25, -.06, .22), air ** .6 if air > 0 else 0), fL=(-.02 * air, .02 * air, 0, .5 * air), fR=(.02 * air, .05 * air, .05 * air, .7 * air), cL=.28 - .26 * air, cR=.28 - .26 * air)
def over(*D):      # later ones win, but offsets add up
    o = {}
    for d in D:
        for k, v in d.items():
            if k in ('hip', 'bend', 'twist', 'pitch', 'z', 'hx', 'hz', 'crouch') and k in o: o[k] += v
            elif k == 'sq' and k in o: o[k] *= v
            else: o[k] = v
    return o
def key(t, K, e=io):      # (time, value[, easing into it]) ... values may be tuples
    if t <= K[0][0]: return K[0][1]
    for a, b in zip(K, K[1:]):
        if t < b[0]:
            k = (b[2] if len(b) > 2 else e)((t - a[0]) / (b[0] - a[0])); return tuple(lerp(x, y, k) for x, y in zip(a[1], b[1])) if isinstance(a[1], (tuple, list)) else lerp(a[1], b[1], k)
    return K[-1][1]
def bl(P, Q, k):      # from pose P to pose Q
    o = dict(P)
    for a, v in Q.items():
        u = P.get(a); o[a] = v if u is None or isinstance(v, str) or v is None else tuple(lerp(x, y, k) for x, y in zip(u, v)) if isinstance(v, (tuple, list)) else lerp(u, v, k)
    return o
def taps(TK, rest=.10, back=.24, touch=.0, wind=.12, rec=.09):      # how far a stick is from what it knocks on
    K = [(-9, rest)]
    for t in TK: K = [k for k in K if k[0] < t - wind]; K += [(t - wind - .07, rest), (t - wind, back, outc), (t, touch, inc), (t + .025, touch), (t + rec, rest * 1.15, outc)]
    return sorted(K, key=lambda k: k[0]) + [(TK[-1] + rec + .12, rest)]
class Walk:
    """a walk along p(t) = (x, y): the steps fit the ground, the body turns a little where it goes, and it grows out of standing and back into it"""
    def __init__(s, p, T_, k=.9, stride=.27, lift=.11, z=0., seed=0.):
        s.p, s.k, s.st, s.lf, s.z, s.seed = p, k, stride, lift, z, seed; s.h = 1 / 120; n = int(T_ / s.h) + 40; s.ph, s.v = [0.], []; s.steps = []
        for i in range(n):
            a, b = p(i * s.h), p((i + 1) * s.h); d = math.hypot(b[0] - a[0], b[1] - a[1]); s.v.append(((b[0] - a[0]) / s.h, (b[1] - a[1]) / s.h)); q = s.ph[-1] + math.pi * d / (stride * k)
            if int((q - .25) / math.pi) != int((s.ph[-1] - .25) / math.pi) or (i == 0 and d > 0): s.steps.append(round(i * s.h, 3))
            s.ph.append(q)
        m = 14; s.v = [tuple(sum(v[j] for v in s.v[max(0, i - m):i + m]) / len(s.v[max(0, i - m):i + m]) for j in (0, 1)) for i in range(n)]
    def at(s, t):
        i = int(clamp(t / s.h, 0, len(s.v) - 1)); vx, vy = s.v[i]; sp = math.hypot(vx, vy); a = clamp(sp / .45); ph = s.ph[i]; x, y = s.p(t); W = walk(ph, s.st, s.lf); W['fL'], W['fR'] = [(f[0], f[1], f[2], f[3]) for f in (W['fL'], W['fR'])]; P = bl(idle(t, s.seed), W, io(a)); P['turn'] = .95 * math.atan2(vx, max(.12, abs(vy))) * io(a) * (.75 if vy <= 0 else .75); P['at'] = (x, y, s.z); P['amp'] = a; P['ph'] = ph; return P
