"""f12.py <shot> <out> <pct> <samples> [first last]: Herättäjä, the knocker-up"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import *
import sets
S, OUT, PCT, SAMP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); FR = range(int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else None
YS = [-2.2 + i * 1.75 for i in range(7)]; DEF_L = ((-.275, .0, .665), (-.262, -.125, .56), (.25, -.6, -.6)); BL = {0: 0., 1: .55, 2: 1.}
def M(): return dict(wood=mat('pole', (.72, .46, .20), .55, bumps=(('noise', 16, .4, .006),), vary=.3), knob=mat('knob', (.80, .66, .42), .6), tape=mat('tape', (.5, .1, .06), .7))
def pole(hw, tip, back=.42):
    m = M(); hw, tip = Vector(hw), Vector(tip); d = (tip - hw).normalized(); cyl(m['wood'], hw - d * back, tip, .0165, 24, .003); ball(.030, tip, m['knob'], seg=32); torus(.016, .006, tip - d * .05, m['tape'], d.to_track_quat('Z', 'Y').to_euler())
def toko_pole(at, s, h, tip, armL=DEF_L, blink=0., legL=(0, 0), legR=(0, 0), el=(.300, -.03, .74), back=.42):      # he holds the pole, and the hand follows the tip
    at = Vector(at); hw = at + Vector(h) * s; d = (Vector(tip) - hw).normalized(); wr = Vector(h) - Vector((.043, -.010, .015)); nukke(at=at, s=s, armR=(el, tuple(wr), tuple(d)), gripR=True, armL=armL, blink=blink, legL=legL, legR=legR); pole(hw, tip, back)
def light_night(front=105, col=(.70, .80, 1)):
    for y, a_ in ((2.6, .10), (4.4, .16), (6.4, .24), (8.6, .34)): haze(y, 5, 4.2, (.80, .46, .40), a_, .42)
    area((-1.6, -4.6, 2.4), (-.2, -.3, .7), front, 1.2, col); area((0, 10, 5.0), (0, 0, .6), 420, 3.0, (1, .55, .34)); area((0, -1, 7), (0, 1, 0), 110, 5, (.34, .47, 1)); world((.05, .085, .20), .7)
HIT = (1, YS[2], 2, 0); wpos = lambda K, k: next(w[4] for w in K['win'] if w[:4] == k)
sc = start(1080, 1920, PCT, SAMP); T_ = (-.20, -.30, -.075); H0 = (.395, -.115, .86)
if S == 'koputus':      # he taps, the window lights up
    K = katu(lit=(), switch=(HIT,)); light_night(); cam((-.78, -5.1, .46), (.13, .4, 1.40), 32, 2.4, (-.2, -.45, .9)); w = wpos(K, HIT); X = Shot(OUT, PCT, SAMP)
    F = FR or range(55); seq = [{7: 1, 8: 2, 11: 1, 12: 2, 15: 1, 16: 2, 25: 1, 26: 2, 29: 1, 30: 2, 33: 1, 34: 2}.get(j, 0) for j in range(80)]; back = {0: .10, 1: .26, 2: .05}
    for i in F:
        on = i >= 41; q = seq[i]; b = back[q]; tip = (w[0] - b, w[1] - .10 - .3 * (b - .10), w[2] - .02 - .10 * (b - .10)); switch({HIT} if on else set()); hh = (H0[0] - .25 * (b - .10), H0[1], H0[2] - .12 * (b - .10)); bl = {20: 1, 21: 2, 22: 1, 48: 1, 49: 2, 50: 1}.get(i, 0)
        X.frame(i, toko_pole, dict(at=T_, s=.74, h=hh, tip=tip, blink=BL[bl]), 'on' if on else 'off', ground=(.12, .10, -.05))
if S in ('ammatti', 'kulku'):      # straight down the street, the mill at the end
    K = katu(lit=(4, 6), factory=True, switch=()); light_night(120); cam((.0, -5.4, .62), (0, 1.0, 1.62), 30, 2.8, (0, -.5, .9)); X = Shot(OUT, PCT, SAMP)
    if S == 'ammatti':      # to attention, like a guardsman
        for i in FR or range(53):
            k = ease((i - 39) / 3); bl = {16: 1, 17: 2, 18: 1, 47: 1, 48: 2, 49: 1}.get(i, 0); up = .10 * max(0, 1 - abs(i - 41) / 3); h = (.36, -.16, .70 + up * .4); at = (0, -.75, -.075); hw = Vector(at) + Vector(h) * .80
            X.frame(i, toko_pole, dict(at=at, s=.80, h=h, tip=(hw.x + .015, hw.y + .02, 2.05 + up), blink=BL[bl], el=(.305, -.01, .62), back=.60 + up * .3, armL=((-.275, .0, .665), (-.290, -.050, .52), (-.02, -.15, -1)) if k < .5 else ((-.355, -.03, .86), (-.365, -.115, 1.09), (.50, -.12, .85))), ground=(.12, .10, -.05))
    else:      # from door to door
        N = 57
        for i in FR or range(N):
            t = i / (N - 1); p = i % 8 / 8 * math.tau; st = lambda q: (round(-.115 * math.cos(q), 4), round(max(0, .085 * math.sin(q)), 4)); y = 5.2 - 5.6 * t; at = (-.34 + .42 * math.sin(t * 2.6), y, -.070 + .012 * abs(math.sin(p))); h = (.33, -.15, .74 + .010 * math.sin(p)); hw = Vector(at) + Vector(h) * .74; sw = .05 * math.sin(p)
            X.frame(i, toko_pole, dict(at=at, s=.74, h=h, tip=(hw.x + .42 + sw, hw.y + .30, hw.z + 1.22), legL=st(p), legR=st(p + math.pi), el=(.300, -.02, .64), back=.36, armL=((-.27, .03 + .04 * math.sin(p), .64), (-.285, -.06 + .10 * math.sin(p), .52), (0, -.3, -1))), ground=(.12, .10, -.05))
if S in ('ikkuna', 'herneikkuna'):      # the window, close
    K = katu(lit=(), switch=(HIT,)); wx, wy, wz = wpos(K, HIT); area((-1.4, wy - 1.6, wz + 1.5), (wx, wy, wz), 62, .8, (.62, .74, 1)); area((-1.0, wy + 2.6, wz + .4), (wx, wy, wz), 62, .8, (1, .58, .36)); world((.05, .085, .20), 1.); cam((-1.02, wy - .62, wz - .30), (wx, wy + .02, wz + .03), 26 if S == 'ikkuna' else 26, 5., (wx, wy, wz)); X = Shot(OUT, PCT, SAMP)
    if S == 'ikkuna':
        seq = {3: 1, 4: 2, 7: 1, 8: 2, 11: 1, 12: 2, 20: 1, 21: 2, 24: 1, 25: 2}
        def b_(b, k, side, dn=0.):
            tip = Vector((wx - .055 - b, wy - .05 - b * .3, wz - .10 - b * .35 - dn)); pole((wx - .62 - b, wy - .30, wz - 1.05 - dn), tip, 1.2)
            if k > 0:
                P = sleeper(k)
                if P: me = bpy.data.meshes.new('sil'); me.from_pydata([(wx - .0205, wy - y * side, wz + z) for y, z in P], [], [tuple(range(len(P)))]); mkob('sil', me, mat('sil', (.075, .022, .008), 1., spec=0.), smooth=False)
        for i in FR or range(52):
            on = i >= 35; q = seq.get(i, 0); b = {0: .07, 1: .20, 2: 0.}[q] if i < 28 else .10; dn = 0. if i < 30 else min(1.4, .10 * (i - 29) ** 1.3); k = 0 if i < 38 else round(min(1, .30 + .14 * (i - 38)) - (.05 if i in (45, 46) else 0), 3); switch({HIT} if on else set())
            X.frame(i, b_, dict(b=round(b, 3), k=k, side=1, dn=round(dn, 3)), 'on' if on else 'off')
    else:      # dried peas
        def b_(P):
            m = mat('pea', (.42, .50, .13), .55, bumps=(('noise', 9, .7, .02),), vary=.3)
            for j, q in enumerate(P): ball(.017, q, m, lump=.004, lscale=2.5, seg=28)
        T0 = [(3, -.08, .05), (6, .07, -.03), (9, -.03, .14), (13, .09, .10)]
        for i in FR or range(29):
            P = []
            for (t0, dy, dz) in T0:
                u = i - t0; tgt = Vector((wx - .03, wy + dy, wz + dz)); v = Vector((-.42, -.16, -.34))
                if -2 <= u < 0: P.append(tuple(tgt + v * (-u)))
                elif 0 <= u < 9: t = u / 12 * 1.6; P.append(tuple(tgt + Vector((-.50 * t, -.10 * t + dy * t, .30 * t - 1.5 * t * t))))
            on = i >= 16; switch({HIT} if on else set())
            if P: X.frame(i, b_, dict(P=[tuple(round(c, 3) for c in p) for p in P]), 'on' if on else 'off', pad=.03)
            else: Image.open(X.plate('on' if on else 'off')).convert('RGB').save('%s/%03d.jpg' % (OUT, i), quality=92)
if S == 'putki':      # he blows peas through a long tube
    TG = (1, YS[1], 1, 1); K = katu(lit=()); light_night(120); cam((-.62, -4.7, .52), (.12, .2, 1.16), 34, 2.8, (-.2, -.7, .9)); X = Shot(OUT, PCT, SAMP); at = Vector((-.28, -.75, -.075)); s_ = .82; w = Vector(wpos(K, TG)); m0 = at + Vector((.055, -.27, 1.135)) * s_; d = (w - m0).normalized(); end = m0 + d * 1.05
    def b_(puff, blink, peas):
        q = d * (-.02 * puff); h1 = (m0 + d * .30 + q - at) / s_; h2 = (m0 + d * .50 + q - at) / s_; o1 = Vector((0, .055, -.060))
        nukke(at=at, s=s_, blink=blink, gripR=True, armL=((-.345, .02, .665), (-.225, -.115, .545), (.75, -.35, -.35)), armR=((.330, -.06, .80), tuple(h2 + Vector((-.012, .02, -.100))), (.12, -.10, 1))); tin = mat('tube', (.80, .62, .30), .28, .9, bumps=(('noise', 30, .2, .003),)); cyl(tin, m0 + q, end + q, .0185, 32, .003); torus(.0215, .006, m0 + q, tin, d.to_track_quat('Z', 'Y').to_euler()); torus(.0215, .006, end + q, tin, d.to_track_quat('Z', 'Y').to_euler())
        pm = mat('pea', (.42, .50, .13), .55, bumps=(('noise', 9, .7, .02),), vary=.3); [ball(.020, end + (w - end) * u - Vector((0, 0, -.10 * math.sin(math.pi * u))), pm, seg=24) for u in peas]
    for i in FR or range(39):
        pf = 1 if i in (18, 19, 24, 25, 30, 31) else 0; P = [round((i - t0) / 4.5, 3) for t0 in (18, 24, 30) if 0 <= i - t0 < 5]; bl = 1 if pf else {8: 1, 9: 2, 10: 1}.get(i, 0); X.frame(i, b_, dict(puff=pf, blink=BL[2] if pf else BL[bl], peas=[min(.97, p) for p in P]), 'off', ground=(.12, .10, -.05))
if S == 'kolikot':      # a few coins a week
    K = katu(lit=(1, 3)); light_night(60); area((-1.2, -3.4, 1.9), (0, -1.6, .8), 44, .5, (1, .76, .50)); area((1.5, -2.2, 2.2), (0, -1.6, .8), 26, .6, (.55, .70, 1)); cam((0, -3.05, 1.92), (0, -1.46, .86), 44, 3.6, (0, -1.45, .95)); X = Shot(OUT, PCT, SAMP)
    th = .98; D_ = Vector((0, math.sin(th), math.cos(th))); N_ = Vector((0, -math.cos(th), math.sin(th))); W0 = Vector((0, -1.62, .80)); face = [coinface('penny.png'), coinface('penny2.png')]; co = coinmat(); keep = plane(co, (0, 40, 0), .01, .01); [plane(f, (0, 40, 0), .01, .01) for f in face]
    def b_(C, dip):
        E = grp('hand', W0 - Vector((0, 0, dip))); before = set(bpy.data.objects); fe = mat('hand', BLUE, .85, sheen=.7, bumps=(('noise', 60, .5, .004),)); O = hand((0, 0, 0), (0, 0, 1), fe, 1, 2.1); [fuzz(h, 1800, .007, m=fe) for h in O]; sl = mat('sleeve', (.020, .022, .030), .95, sheen=.6, bumps=(('rib', (13, 26), .9, .009), ('noise', 160, .4, .002))); rb = mat('rib', (.026, .028, .038), .95, sheen=.6, bumps=(('cord', (22, 0), .9, .012),)); sweep([(0, 0, -.60), (0, 0, -.06)], [.110, .100], sl, n=60); sweep([(0, 0, -.13), (0, 0, -.02)], [(.110, .102), (.106, .096)], rb, n=20, cap=(0, 0), solid=.014)
        for o in set(bpy.data.objects) - before: o.parent = E
        E.rotation_euler.x = -th
        for (x, l, n, up, tilt, rz, f) in C: coin(co, face[f], W0 + Vector((x, 0, up - (dip if up == 0 else 0))) + D_ * l + N_ * n, math.pi / 2 - th + tilt, rz)
    LAND = [(9, -.062, .165, .088, .25, 1), (14, .060, .215, .094, -.35, 0), (18, -.030, .300, .102, .10, 1), (23, .012, .205, .112, -.12, 0)]
    for i in FR or range(33):
        C = []; dip = 0
        for (t0, x, l, n, rz, f) in LAND:
            u = i - t0
            if u >= 0: C.append((x, l, n, 0, 0. if u != 1 else .10, rz, f)); dip = max(dip, {0: .022, 1: .012}.get(u, 0))
            elif u >= -4: C.append((x, l, n, round(.055 * u * u, 3), round(u * .5, 2), rz, f))
        X.frame(i, b_, dict(C=C, dip=dip), 'a')
if S == 'kuka':      # who wakes the waker?
    K = katu(lit=(2, 4, 6)); light_night(105); cam((.06, -4.1, .98), (.06, -.2, 1.12), 44, 2.4, (0, -.75, 1.)); X = Shot(OUT, PCT, SAMP); at = (0, -.62, -.075); top = Vector((.02, -.62, -.075 + 1.545 * .84))
    def b_(b, sq, blink, look):
        nukke(at=(at[0], at[1], at[2] - .012 * sq), s=.84, blink=blink, armR=((.285, -.01, .665), (.300, -.06, .53), (.02, -.2, -1)) if not look else ((.330, -.02, .80), (.330, -.10, .98), (.10, -.35, .95)), armL=((-.285, -.01, .665), (-.300, -.06, .53), (-.02, -.2, -1)) if not look else ((-.330, -.02, .80), (-.330, -.10, .98), (-.10, -.35, .95)))
        if b is not None: tip = top + Vector((.02 + b * .30, 0, .028 + b)); pole(tip + Vector((.62, .10, 1.9)), tip, .6)
    seq = {7: .55, 8: .30, 9: .14, 10: 0, 11: .09, 12: .14, 13: 0, 14: .09, 15: .14, 16: 0, 17: .10, 18: .30, 19: .62}
    for i in FR or range(32): b = seq.get(i, None); X.frame(i, b_, dict(b=b, sq=1 if b == 0 else 0, blink=BL[{10: 1, 13: 1, 16: 1}.get(i, {18: 1, 19: 2, 20: 1}.get(i, 0))], look=i >= 21), 'a', ground=(.12, .10, -.05))
def undress():      # no vest in bed
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name.split('.')[0] in ('vest', 'zip'): bpy.data.objects.remove(o, do_unlink=True)
if S in ('uni', 'puhelin'):
    N_ = S == 'puhelin'; m = bed(N_); cam((0, -5.6, .78), (0, 0, .78), 30, 6., (0, -.2, 1.2)); X = Shot(OUT, PCT, SAMP)
    oak = m['oak']; cyl(mat('stool', (.50, .28, .12), .5, bumps=(('noise', 9, .4, .01),), vary=.3, coat=.2), (.95, .42, 1.42), (.95, .02, 1.42), .27, 64, .02); wd = M(); cyl(wd['wood'], (-.95, .40, -.55), (-1.04, .40, 1.9), .021, 24, .003); ball(.036, (-1.045, .40, 1.93), wd['knob'], seg=32)
    if not N_:      # the sun through a sash window
        sun = area((3.2, -5.2, 4.6), (.0, .1, .85), 1500, .10, (1, .80, .52)); g = mat('gobo', (0, 0, 0), 1.); D = (Vector((.0, .1, .85)) - Vector((3.2, -5.2, 4.6))); E = grp('gobo', Vector((3.2, -5.2, 4.6)) + D * .45); E.rotation_euler = D.to_track_quat('Z', 'Y').to_euler(); before = set(bpy.data.objects)
        for (cx, cz, w_, h_) in ((-1.66, 0, 2.4, 6), (1.66, 0, 2.4, 6), (0, 2.2, 6, 3), (0, -2.2, 6, 3), (0, 0, .055, 3), (0, 0, 2, .055)): box(g, (cx, cz, 0), (w_, h_, .01), 0)
        for o in set(bpy.data.objects) - before: o.parent = E; o.visible_camera = False
        area((-3, -4.6, 2.4), (0, 0, .8), 130, 2.6, (.62, .78, 1)); world((.45, .60, .85), .35); mg = grp('mug', (.98, 0, 1.44)); tin = mat('enamel', (.90, .90, .86), .25, coat=.5); torus(.085, .012, (1.0, -.10, 1.46), tin, (math.pi / 2, 0, 0)); cyl(tin, (1.0, .02, 1.46), (1.0, -.10, 1.46), .085, 48, .004); cyl(mat('tea', (.16, .06, .02), .15), (1.0, -.09, 1.46), (1.0, -.095, 1.46), .076, 48, 0); torus(.045, .011, (1.105, -.03, 1.46), tin, (0, 0, 0))
        def b_(br, z): nukke(at=(0, .04, -.02), blink=1., hair=True, armL=((-.31, -.10, .69), (-.21, -.235, .60), (.75, -.12, -.25)), armR=((.31, -.10, .69), (.23, -.235, .57), (-.75, -.12, -.25)), watch_=False); undress(); blanket(m, br)
        for i in FR or range(51): q = i % 24; br = round(.5 - .5 * math.cos(q / 24 * math.tau), 2); br = round(br * 5) / 5; X.frame(i, b_, dict(br=br, z=0), 'a')
    else:
        area((-2.4, -4.8, 3.6), (0, 0, .8), 120, 1.6, (.30, .42, 1)); world((.06, .10, .26), .55); PH = (.95, -.02, 1.42); glow_ = point((.92, -.55, 1.36), 16, (.35, .85, 1), .10); glow_.hide_render = True
        def b_(on, jit, blink, arm): phone(on=on, at=(PH[0] + jit * .012, PH[1], PH[2]), s=.62, rot=.12 + jit * .05); nukke(at=(0, .04, -.02), blink=blink, armL=((-.31, -.10, .69), (-.21, -.235, .60), (.75, -.12, -.25)), armR=((.31, -.10, .69), (.23, -.235, .57), (-.75, -.12, -.25)) if not arm else ((.36, -.14, .80), (.52, -.20, 1.03), (.70, -.20, .72)), watch_=False); undress(); blanket(m, 0.)
        for i in FR or range(47):
            on = i >= 15; glow_.hide_render = not on; j = [0, 1, -1, 1, -1, 0, 0, 0][(i - 15) % 8] if on and i < 40 else 0; bl = 1. if i < 27 else {27: .75, 28: .5, 29: .25, 30: 0., 33: .55, 34: 1., 35: .55}.get(i, 0.); X.frame(i, b_, dict(on=on, jit=j, blink=bl, arm=i >= 38), 'on' if on else 'off')
if S == 'tv':      # still there when television came
    K = katu(lit=(), far=False, day=True, seventies=True, sky=[(.07, (1., .86, .66)), (.22, (.80, .84, .86)), (.42, (.42, .62, .86)), (.80, (.16, .36, .74))]); area((-4.5, -4.0, 6.5), (.6, 1.5, 1.2), 1500, .7, (1, .87, .66)); area((0, -5, 4), (0, 0, 1), 160, 4, (.70, .84, 1)); world((.50, .66, .92), .55); cam((-.78, -5.1, .46), (.13, .4, 1.40), 32, 3.2, (-.2, -.45, .9)); w = wpos(K, HIT); X = Shot(OUT, PCT, SAMP); back = {0: .10, 1: .26, 2: .05}
    for i in FR or range(75):
        q = {17: 1, 18: 2, 21: 1, 22: 2, 25: 1, 26: 2, 45: 1, 46: 2, 49: 1, 50: 2, 53: 1, 54: 2}.get(i, 0); b = back[q]; tip = (w[0] - b, w[1] - .10 - .3 * (b - .10), w[2] - .02 - .10 * (b - .10)); hh = (H0[0] - .25 * (b - .10), H0[1], H0[2] - .12 * (b - .10)); X.frame(i, toko_pole, dict(at=T_, s=.74, h=hh, tip=tip, blink=BL[{34: 1, 35: 2, 36: 1, 62: 1, 63: 2, 64: 1}.get(i, 0)]), 'a', ground=(.12, .10, -.05))
if S == 'loppu':      # goodbye, in the first sun
    K = katu(lit=(), far=False, day=True, sky=[(.07, (1., .62, .30)), (.20, (.98, .66, .50)), (.38, (.46, .56, .78)), (.80, (.14, .30, .62))]); area((-3.2, -5.0, 3.6), (.4, .5, 1.0), 620, .7, (1, .78, .52)); area((2, -5, 3), (0, 0, 1), 110, 3, (.66, .78, 1)); area((0, 10, 4), (0, 0, .6), 700, 3, (1, .66, .40)); world((.50, .56, .82), .45); cam((0, -5.4, .62), (0, 1.0, 1.62), 30, 2.8, (0, -.6, .9)); X = Shot(OUT, PCT, SAMP)
    for i in FR or range(38): q = [0, 1, 2, 1][i // 2 % 4]; X.frame(i, nukke, dict(at=(0, -.9, -.075), s=.86, blink=BL[{14: 1, 15: 2, 16: 1}.get(i, 0)], armR=((.325, -.03, .83), (.350 + .035 * (q - 1), -.09, 1.03), (.10 + .22 * (q - 1), -.12, 1))), 'a', ground=(.12, .10, -.05))
print('done', S)
