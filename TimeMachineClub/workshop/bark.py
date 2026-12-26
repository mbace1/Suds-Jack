"""bark.py: the world of birch bark. A wall of bark that lines can be scratched into, figures bent out of willow, a town of sticks and bark, wet soil"""
from engine import *
from lines import *
R_, YB, W_ = float(os.environ.get('RR', '1.0')), 1.75, 9.
def _prof():
    p = [(-6 + i * .25, 0) for i in range(int((YB - R_ + 6) / .25) + 1)]; p += [(YB - R_ + R_ * math.sin(t), R_ - R_ * math.cos(t)) for t in np.linspace(.0, math.pi / 2, 24)[1:]]; return p + [(YB + .02 * math.sin(z * 2), R_ + z) for z in np.linspace(.1, 6.5 - R_, 40)]
PROF = _prof(); TOT = sum(math.dist(a, b) for a, b in zip(PROF, PROF[1:]))
def wally(x, z): v = (TOT - (6.5 - z)) / TOT; return YB + .02 * math.sin((z - R_) * 2) + .10 * noise.noise(Vector((x * .5, v * 7, 3)))
def barkmat(n='bark', size=(W_, TOT), base=(.74, .43, .205)): return printed(n, base, (0, 0, 0), [], size, .72, fibre=((.8, 26), .34), marks=(1.7, 17), bump=.55)
def bark_world(): sheet(W_, PROF, barkmat(), 60, name='bark', bend=lambda x, y, z, u, v: (x, y + .10 * noise.noise(Vector((x * .5, v * 7, 3))), z + (.035 * noise.noise(Vector((x * 1.1, y * 1.1, 0))) if z < .02 else 0)))
def smooth(q, step=.6):      # corners stay a little round, as a twig or a knife would have them
    out = [Vector((*q[0], 0))]
    for a, b in zip(q, q[1:]):
        a, b = Vector((*a, 0)), Vector((*b, 0)); n = max(1, int((b - a).length / step)); out += [a.lerp(b, i / n) for i in range(1, n + 1)]
    if len(q) > 3 and math.dist(q[0], q[-1]) < 1e-6:      # a ring has no corner where it closes
        r = out[:-1]
        for _ in range(2): r = [(r[i - 1] + 2 * r[i] + r[(i + 1) % len(r)]) / 4 for i in range(len(r))]
        return [(p.x, p.y) for p in r + r[:1]]
    for _ in range(2): out = [out[0]] + [(p + 2 * q_ + r) / 4 for p, q_, r in zip(out, out[1:], out[2:])] + [out[-1]] if len(out) > 2 else out
    return [(p.x, p.y) for p in out]
def cut(P, k):      # the first part k (0..1) of a list of lines, by length; and the point where the knife is now
    L = [sum(math.dist(a, b) for a, b in zip(q, q[1:])) for q in P]; left = sum(L) * k; out, tip = [], P[0][0]
    for q, l in zip(P, L):
        if left <= 1e-6: break
        if l <= left: out.append(q); left -= l; tip = q[-1]; continue
        r = [q[0]]
        for a, b in zip(q, q[1:]):
            s_ = math.dist(a, b)
            if s_ >= left: t = left / s_; r.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))); break
            r.append(b); left -= s_
        out.append(r); tip = r[-1]; break
    return out, tip
def carve(P, x0, z0, s, k=1., r=.011, m=None):
    """lines scratched into the wall. (x0, z0) is where the drawing's own (0, 0) sits, y down, s metres to its unit. gives back the point of the knife"""
    m = m or mat('groove', (.045, .018, .007), .95, spec=.1); Q, tip = cut(P, k); pt = lambda q: (x0 + q[0] * s, wally(x0 + q[0] * s, z0 - q[1] * s) + .004, z0 - q[1] * s)
    for q in Q:
        q = smooth(q, .05 / s * .8); L_ = sum(math.dist(a, b) for a, b in zip(q, q[1:])) * s
        if L_ > .004: sweep([pt(a) for a in q], [r] * len(q), m, n=max(4, int(L_ / .012)), seg=10, lump=.0025, lscale=30)
    return Vector(pt(tip))
def twigmat(): return mat('twig', (.115, .048, .022), .62, bumps=(('noise', 22, .6, .008), ('noise', 90, .4, .002)), vary=.5, vscale=8)
def willow(P, x0, y0, z0, s, boil=0, r=.024, lean=0., m=None, wob=.05, warp=None):
    """a figure bent out of willow, standing in the room. y down in the drawing, z0 the ground"""
    m = m or twigmat()
    for i, q in enumerate(P):
        q = smooth(q, .09 / s); L_ = sum(math.dist(a, b) for a, b in zip(q, q[1:])) * s
        if L_ < .012: continue
        pts = []
        for a, b in q:
            x, z = a * s, -b * s; h = z; 
            if warp: x, z = warp(x, z)
            pts.append((x0 + x + .006 * noise.noise(Vector((a * s * 9, b * s * 9, boil * 3.1))), y0 - lean * z * z + wob * noise.noise(Vector((a * s * 3, b * s * 3, i * .7))), z0 + z + .005 * noise.noise(Vector((a * s * 9, b * s * 9, 7 + boil * 3.1)))))
        rr = r if L_ > .3 else r * .74; sweep(pts, [rr * random.uniform(.92, 1.1) for _ in pts], m, n=max(6, int(L_ / .02)), seg=12, lump=.003, lscale=14)
def stylus(tip, lift=0., side=1, hand_=True):
    """a bone point in a big clay hand"""
    tip = Vector(tip) + Vector((0, -lift, 0)); d = Vector((.34 * side, -.80, -.50)).normalized(); bone = mat('bone', (.80, .70, .52), .38, sss=.2, bumps=(('noise', 14, .3, .006),), vary=.2); cyl(bone, tip, tip + d * .10, .0035, 24, 0, r2=.017); cyl(bone, tip + d * .10, tip + d * .62, .017, 32, .004); torus(.0175, .004, tip + d * .56, bone, d.to_track_quat('Z', 'Y').to_euler())
    if hand_:
        P = lambda n, c: mat(n, c, .52, sss=.12, bumps=(('thumb', 7, .75, .030), ('noise', 38, .30, .006)), vary=.10, vscale=4.); w = tip + d * .40 + Vector((.10 * side, -.02, -.17)); hd = Vector((-.55 * side, .05, .85)).normalized(); hand(w, hd, P('c1', BLUE), side, 1.55, True); sweep([tuple(w - hd * .02), tuple(w - hd * .30 + Vector((.05 * side, -.10, 0))), tuple(w - hd * .9 + Vector((.30 * side, -.40, -.2))), tuple(w - hd * 2.2 + Vector((.95 * side, -.95, -.6)))], [.080, .098, .115, .135], P('c3', (.022, .022, .026)), n=70, lump=.016, lscale=6)
def cabin(x, y, w, d, h, rot, log, roof, glow, lit=True):
    E = grp('cabin', (x, y, 0), rot); before = set(bpy.data.objects); n = int(h / .075)
    for i in range(n):
        z = .04 + i * .075
        for s_ in (-1, 1): cyl(log, (-w / 2 - .07, s_ * d / 2, z), (w / 2 + .07, s_ * d / 2, z), .041, 14, .006); cyl(log, (s_ * w / 2, -d / 2 - .07, z + .037), (s_ * w / 2, d / 2 + .07, z + .037), .041, 14, .006)
    H = .04 + n * .075; k = .62 * d
    for i in range(7): t = i / 7; [cyl(log, (s_ * w / 2, -d / 2 * (1 - t), H + k * t), (s_ * w / 2, d / 2 * (1 - t), H + k * t), .040, 14, .006) for s_ in (-1, 1)]
    a = math.atan2(k, d / 2); ln = math.hypot(k, d / 2) + .16
    for s_ in (-1, 1):
        for i in range(6): q = w + .34; box(roof, (-q / 2 + (i + .5) * q / 6, s_ * (d / 4 + .035), H + k / 2 + .045), (q / 6 - .008, ln, .024), .006, (-s_ * a, 0, random.uniform(-.02, .02)))
    cyl(log, (-w / 2 - .20, 0, H + k + .075), (w / 2 + .20, 0, H + k + .075), .036, 14, .006); box(glow if lit else log, (.0, -d / 2 - .032, H * .56), (.20, .03, .20), .004); [box(log, (.0 + a_, -d / 2 - .05, H * .56 + b_), (c_, .03, e_), .004) for a_, b_, c_, e_ in ((-.115, 0, .03, .26), (.115, 0, .03, .26), (0, .115, .26, .03), (0, -.115, .26, .03), (0, 0, .018, .2), (0, 0, .2, .018))]
    for o in set(bpy.data.objects) - before: o.parent = E
    if lit: point((x + .30 * math.sin(rot), y - (d / 2 + .28) * math.cos(rot), H * .56), 5, (1, .50, .14), .10)
def town():
    """Novgorod out of sticks and bark: log houses, a street paved with split logs, and the white cathedral with its helmets"""
    log = mat('log', (.20, .105, .050), .75, bumps=(('noise', 18, .7, .010), ('noise', 70, .4, .003)), vary=.5, vscale=6); roof = printed('roofbark', (.62, .56, .48), (0, 0, 0), [], (1, 1), .8, fibre=((2, 30), .3), marks=(3, 30), bump=.5); glow = mat('wglow', (1, .36, .05), .5, emit=2.2); lime = mat('lime', (.62, .59, .54), .9, bumps=(('noise', 9, .6, .02), ('noise', 50, .4, .004)), vary=.25); lead = mat('lead', (.13, .16, .18), .38, .75, bumps=(('noise', 12, .4, .01),), vary=.3); gold = mat('gold', (.95, .58, .16), .25, 1., bumps=(('noise', 12, .3, .008),)); dark = mat('slit', (.02, .02, .03), .6); random.seed(8)
    for i in range(74): y = -3.6 + i * .115; x = .10 * math.sin(y * .7); cyl(log, (x - .62 + random.uniform(-.03, .03), y, -.012 + random.uniform(-.006, .006)), (x + .62 + random.uniform(-.03, .03), y + random.uniform(-.01, .01), -.012 + random.uniform(-.006, .006)), .055, 16, .006)
    g = mat('earth', (.060, .042, .030), .95, bumps=(('noise', 4, .8, .08), ('noise', 30, .6, .01)), vary=.4); plane(g, (0, 6, -.055), 30, 26)
    for (x, y, w, d, h, r, l) in ((-1.42, -.55, 1.15, .95, .78, .22, 1), (1.50, .10, 1.2, 1.0, .86, -.24, 1), (-1.55, 1.35, 1.1, 1.0, .82, .16, 1), (1.62, 1.95, 1.2, .95, .78, -.14, 0), (-1.62, 3.2, 1.2, 1.0, .86, .10, 1), (1.75, 3.7, 1.2, 1.0, .82, -.10, 1), (-3.0, 2.2, 1.2, 1., .8, .3, 0), (3.1, 2.8, 1.2, 1., .8, -.3, 1)): cabin(x, y, w, d, h, r, log, roof, glow, bool(l))
    Y = 7.6; box(lime, (0, Y, 1.25), (3.3, 1.6, 2.5), .04)      # the cathedral of Holy Wisdom, 1050, from its broad side
    for i in range(4): x = -1.24 + i * .826; cyl(lime, (x, Y - .84, 2.42), (x, Y + .8, 2.42), .40, 48, .01); box(dark, (x, Y - .81, 1.75), (.10, .04, .55), .01); box(lime, (x - .413, Y - .84, 1.2), (.09, .10, 2.4), .01)
    box(lime, (1.65, Y - .84, 1.2), (.09, .10, 2.4), .01); arch = box(dark, (0, Y - .82, .42), (.42, .04, .84), .02)
    def helmet(x, y, z, r, m): cyl(lime, (x, y, z - .55), (x, y, z + .02), r * .86, 40, .006); torus(r * .88, .022, (x, y, z), lime); sweep([(x, y, z), (x, y, z + r * .40), (x, y, z + r * .95), (x, y, z + r * 1.45), (x, y, z + r * 1.72)], [r * .92, r * 1.02, r * .76, r * .28, r * .04], m, n=40, up=(0, 1, 0)); cyl(gold, (x, y, z + r * 1.6), (x, y, z + r * 2.35), .014, 10, 0); cyl(gold, (x - r * .24, y, z + r * 2.10), (x + r * .24, y, z + r * 2.10), .012, 10, 0); [box(dark, (x + q * r * .44, y - r * .84 * math.cos(q * .5), z - .26), (.045, .03, .26), .004) for q in (-1, 0, 1)]
    helmet(0, Y - .1, 3.70, .50, gold); [helmet(x, Y - .3, 3.22, .33, lead) for x in (-.92, .92)]; [helmet(x, Y + .4, 3.30, .33, lead) for x in (-.80, .80)]
    wool = mat('smoke', (.62, .60, .66), 1., sheen=.5, bumps=(('noise', 9, .8, .03),))
    for (x, y, z) in ((-1.5, 1.35, 1.55), (1.62, 3.7, 1.55)): [ball(.06 + .032 * k, (x + .02 * k * k + random.uniform(-.03, .03), y, z + .13 * k), wool, lump=.03, lscale=2.2, seg=36) for k in range(8)]
    backdrop([(.07, (1., .52, .24)), (.17, (.84, .38, .30)), (.30, (.30, .20, .38)), (.50, (.040, .070, .20)), (.75, (.012, .024, .080))], 12.5, 34, 19.5, -1.5, .60)
