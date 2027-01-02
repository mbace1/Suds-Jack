"""g01.py <shot> <out> <pct> <samples> [first last step]: Muumiot. Out of the crack; natron, and forty days of waiting; what is in the jar?; think with the heart; he winds himself into the linen; the coffin that looks back"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cameo import *
S, OUT, PCT, SAMP, AR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]; Q = Cue('ep01'); c, w = Q.c, Q.w; start(1080, 1920, PCT, SAMP, int(os.environ.get('TH', '4'))); k = .9
def sun(e=640): area((-3.0, -3.6, 5.0), (0, 0, .6), e, .9, (1, .92, .74)); area((3, -3, 2.4), (0, 0, .7), 160, 2, (.80, .84, 1)); world((.66, .60, .50), .6)
def kammio(lamp=(.98, .55)):      # a chamber of big stone blocks: one shaft of day from the door on the left, one small oil lamp
    r = random.Random(4); sa = [mat('hiekkakivi%d' % j, tuple(v * f for v in (.40, .275, .160)), .95, bumps=(('noise', 2.2, .7, .05), ('noise', 14, .6, .014), ('noise', 80, .4, .003)), vary=.38, vscale=1.5) for j, f in enumerate((1., .90, 1.08))]; z = -.02
    for j, h in enumerate((.58, .50, .66, .52, .60, .60)):
        x = -2.9 - r.uniform(0, .5)
        while x < 3: L_ = r.uniform(.75, 1.25); box(sa[r.randrange(3)], (x + L_ / 2, 1.9 + r.uniform(-.018, .018), z + h / 2), (L_ - .006, .4, h - .006), .010); x += L_
        z += h
    for j in range(7):
        x = -2.6 - r.uniform(0, .4)
        while x < 2.6: L_ = r.uniform(.55, .95); box(sa[r.randrange(3)], (x + L_ / 2, 1.5 - j * .62, -.05 + r.uniform(-.005, .005)), (L_ - .010, .61, .1), .010); x += L_
    cl = mat('savi', (.42, .19, .085), .75, bumps=(('noise', 12, .4, .01),), vary=.3); x, y = lamp; sweep([(x, y, .005), (x, y, .03), (x, y, .06)], [.05, .085, .070], cl, n=20, seg=40, cap=(1, 0), solid=.008); sweep([(x - .06, y - .01, .045), (x - .12, y - .02, .058)], [.024, .018], cl, n=12, seg=20); fl = mat('liekki', (1, .55, .16), .5, emit=26); ball(.013, (x - .125, y - .02, .088), fl, (1, 1, 2.1), seg=20); point((x - .125, y - .06, .12), 7, (1, .52, .18), .03)
    q = bpy.data.lights.new('ovi', 'SPOT'); q.energy = 1150; q.color = (1, .85, .60); q.spot_size = RD(38); q.spot_blend = .55; q.shadow_soft_size = .10; o = link(bpy.data.objects.new('ovi', q)); o.location = (-3.4, -3.3, 4.6); o.rotation_euler = (Vector((.12, .5, .62)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    area((-3.0, -4.0, 1.6), (0, 0, .7), 46, 1.4, (1, .86, .70)); area((3.2, -3.4, 2.4), (0, 0, .7), 60, 2, (.42, .58, 1)); world((.10, .10, .15), .45)
if S == 'rako':      # out of the crack, a look up at what stands there, and a whistle through the teeth he has not got
    t0 = .95; X = Cameo('ep01', OUT, PCT, SAMP, t0, c[1] + .3); T = X.T; sun(); LA = .50; note(OUT, whirl=.02, thud=[LA], step=[LA + .55, LA + .75], tada=2.2); FK = [(LA, 8, 8), (LA + .22, 8, 8), (LA + .62, 158, 150), (2.02, 158, 170), (2.36, -10, 0), (99, -10, 4)]
    def f(t):
        u = seg(t, 0, LA); P = face(idle(t, 1.), t, FK, .03) if t > LA else dict(idle(t, 1.), turn=RD(key(t, [(0, 368), (LA, 8)])), yaw=RD(key(t, [(0, 350), (LA, 8)]))); P['at'] = (.10 * (1 - u) ** 2, 0, 0); P['z'] = P.get('z', 0) + (1 - u) * 1.0 + .70 * u * (1 - u) * 2; q = imp(t, LA, 1., .42, 15); P['sq'] = P.get('sq', 1.) - .12 * q + .06 * math.sin(math.pi * u); P['crouch'] = P.get('crouch', 0) + 1.2 * max(0, q); d = 1 - io(seg(t, LA + .16, LA + .40)); P = bl(P, UPB, d)
        a = on(t, LA + .55, 2.05, .25, .15); P = bl(P, HIPS, a) if a > 0 else P; P['pitch'] = P.get('pitch', 0) - .16 * a; v = spring(t - 2.10, .5, 12) if t > 2.10 else 0; P = bl(P, dict(hL=(-.25, -.10, .20), dL=(-.55, -.3, .8), nL=(0, -.8, .5), cL=.06, hR=(.25, -.10, .20), dR=(.55, -.3, .8), nR=(0, -.8, .5), cR=.06), min(1.06, v)) if v > 0 else P
        P['ex'], P['ex2'], P['ek'] = 'surprised', 'surprised' if t < 1.9 else 'laughing', io(seg(t, 2.05, 2.25)); P['blink'] = blink(t, [LA + .22, 2.02, 3.1]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k * lerp(.12, 1, outc(seg(t, -.05, LA - .08)))), X.shot(i, ground=(.9, .5, 0), pad=.06)), AR)
if S == 'suola':      # somebody lies under a sheet, and he pours natron over it from the feet to the head. and then: waiting
    X = Film('ep01', OUT, PCT, SAMP, c[2], c[4]); T = X.T; kammio(); D_ = X.N / FPS; WA = c[3] - c[2]; FO = w(3, '40') - c[2]; P0, P1 = w(2, 'peitettiin') - c[2] - .35, w(2, 'jauheella') - c[2] + .55; st = mat('poyta', (.40, .30, .20), .9, bumps=(('noise', 5, .5, .02), ('noise', 40, .4, .004)), vary=.25); TZ, TY = .50, -.10
    box(st, (.02, TY, TZ - .07), (1.66, .70, .14), .02); [box(st, (.02 + s_ * .58, TY, (TZ - .14) / 2), (.24, .54, TZ - .14), .02) for s_ in (-1, 1)]; cam((.02, -6.0, 1.70), (.02, 0, .84), 52, 5., (0, -.1, .7)); ln = mat('pellava', (.50, .33, .16), .95, sheen=.4, bumps=(('noise', 7, .4, .02), ('noise', 120, .5, .003)), vary=.12); na = mat('natron', (.96, .95, .92), .9, bumps=(('noise', 60, .9, .010), ('noise', 14, .6, .02)), sss=.2)
    ju = mat('kori', (.52, .33, .14), .8, bumps=(('noise', 60, .5, .006),), vary=.35, vscale=9); BE = grp('kulho', (0, 0, 0)); BO = [sweep([(0, 0, -.075), (0, 0, -.02), (0, 0, .05)], [.085, .150, .178], ju, n=26, seg=60, cap=(1, 0), solid=.012, mod=lambda t, a: 1 + .012 * math.sin(t * 60)), torus(.180, .012, (0, 0, .052), ju, (0, 0, 0)), ball(.158, (0, 0, .018), na, (1, 1, .30), lump=.02, seg=50)]; [setattr(o, 'parent', BE) for o in BO]; [X.prop(o) for o in BO]
    from scipy.ndimage import gaussian_filter, map_coordinates
    GX, GY = np.meshgrid(np.linspace(-.80, .80, 321), np.linspace(-.32, .32, 129)); el = lambda x, z, a, b_, c_, y=0.: np.where(((GX - x) / a) ** 2 + ((GY - y) / b_) ** 2 < 1, z + c_ * np.sqrt(np.maximum(0, 1 - ((GX - x) / a) ** 2 - ((GY - y) / b_) ** 2)), 0)      # feet on the left, head on the right
    BD = np.max([el(.575, .075, .098, .082, .098), el(.40, .05, .10, .19, .075), el(.24, .055, .22, .150, .085), el(-.02, .05, .20, .150, .072), el(-.28, .04, .32, .072, .070, .075), el(-.28, .04, .32, .072, .070, -.075), el(-.60, .06, .045, .060, .105, .075), el(-.60, .06, .045, .060, .105, -.075)], 0); BL = gaussian_filter(BD, (5, 5)); BS = gaussian_filter(np.where(BD > 0, BD + .040, 0), (8, 8)) * 1.06
    look = lambda A: (lambda x, y: float(map_coordinates(A, [[(y + .32) / .64 * 128], [(x + .80) / 1.6 * 320]], order=1, mode='nearest')[0])); bl_, bs_ = look(BL), look(BS)
    def body(x, y): return bl_(x, y) + .003 * noise.noise(Vector((x * 14, y * 14, 1))) + .004 * math.sin(x * 60 + 5 * math.sin(y * 9)) * clamp(bl_(x, y) * 30) * noise.noise(Vector((x * 5, y * 5, 9)))
    def grid(fn, m, nm):
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=150, y_segments=60, size=.5)
        for v in bm.verts: x, y = v.co.x * 1.58, v.co.y * .60; v.co = (.02 + x, TY + y, TZ + fn(x, y))
        me = bpy.data.meshes.new(nm); bm.to_mesh(me); bm.free(); return mkob(nm, me, m)
    grid(body, ln, 'lakana'); bx = lambda t: key(t, [(P0 - .4, -.42), (P1, .46, lambda x: x), (P1 + .5, .20)]); W_ = Go(lambda t: (bx(t), .46), D_ + 1, k, .20, .06, 0, rest=lambda t: (8, 0)); fr = lambda t: key(t, [(P0, -.78), (P1 + .1, .80, lambda x: x)])
    note(OUT, pour=[[P0, P1]], step=[], whoosh=[P1 + .08], crash=[P1 + .85], tap=[FO + .9]); FK = [(0, 10, 0), (P0, 10, -24), (P1, 0, 20), (WA, 0, 0), (WA + .5, 0, -44), (WA + 1.2, 0, -44), (WA + 1.6, 0, 44), (FO - .1, 0, 44), (FO + .2, 0, 0), (99, 0, 0)]
    def salt(t):
        a = fr(t); g = lambda x: clamp((a - x) / .26)
        def h(x, y): q = io(g(x)); e = clamp((1 - max(abs(x) / .745, abs(y) / (.262 + .012 * math.sin(x * 11))) ** 6) * 1.6); return max(body(x, y) - .010, q * (bs_(x, y) + .026 * e + .010 * e * noise.noise(Vector((x * 9, y * 9, 3))) + .004 * e * noise.noise(Vector((x * 30, y * 30, 5)))) - .012 + .012 * q * e) if q > 0 else -.02
        return h
    lean = lambda t: io(seg(t, WA - .10, WA + .35))
    def bowl(t): return .60 * on(t, P0 - .20, P1, .3, .3), key(t, [(P1 + .05, 0.), (P1 + .32, 1.)])      # tilt, and how far it is put away
    def f(t):
        P = clean(W_.at(t)); a, b = tw(t, FK); P['turn'], P['yaw'] = a, b; ti, aw = bowl(t); s1 = math.sin(t * 15) * ti
        P = bl(P, dict(hL=(-.058, -.245, .02 + .015 * s1), hR=(.058, -.245, .02 - .015 * s1), dL=(.10, -.9, .2), dR=(-.10, -.9, .2), nL=(1, 0, .15), nR=(-1, 0, .15), cL=.30, cR=.30), 1 - aw); P['pitch'] = P.get('pitch', 0) + .16 * ti; P['twist'] = P.get('twist', 0) + .06 * s1
        l = lean(t); br = .010 * math.sin(t * 2.4)
        if l > 0: P = bl(P, dict(crouch=.62, pitch=.30, hL=(.10, -.225, .215 + br), hR=(-.10, -.225, .215 + br), dL=(.18, -.35, 1), dR=(-.18, -.35, 1), nL=(0, .2, 1), nR=(0, .2, 1), cL=.75, cR=.75, eL=(-.9, -.55, -.7), eR=(.9, -.55, -.7)), l); P['at'] = (P['at'][0], .46 - .06 * l, 0); P['bend'] = P.get('bend', 0) + .05 * wob(t, 2, 1.1) * l; P['fR'] = (.03, 0, 0, -.4 * max(0, math.sin(t * 9)) * l)
        P['ex'], P['ex2'], P['ek'] = 'happy', 'curious' if t < FO - .3 else 'surprised', on(t, WA, FO - .3, .2, .1) if t < FO - .3 else on(t, FO, FO + 1.2, .1, .4); dz = io(seg(t, D_ - 1.15, D_ - .75)); P['blink'] = max(blink(t, [.9, P1 + .2, WA + 1.3]), dz); return P      # and at last he falls asleep
    HM = [None]
    def fn(i, t):
        T.act(f, t, s_=k); ti, aw = bowl(t); x = bx(t); (oL, _), (oR, _) = T.w['L'], T.w['R']; m = (Vector(oL) + Vector(oR)) / 2 + Vector((0, -.055, -.02)); q9 = t - P1 - .10; HM[0] = m if q9 < 0 else HM[0] or m; BE.matrix_world = Matrix.Translation(m if q9 < 0 else HM[0] + Vector((-2.6 * q9, .55 * q9, 2.9 * q9 - 4.9 * q9 * q9)) if q9 < .9 else Vector((-3, 0, -2))) @ (Matrix.Rotation(ti * 1.45, 4, 'X') if q9 < 0 else Matrix.Rotation(-7 * q9, 4, 'Y') @ Matrix.Rotation(3 * q9, 4, 'X'))      # and the empty bowl goes over his shoulder
        def b_():
            grid(salt(t), na, 'suola'); rr = random.Random(int(t * 24)); q = clamp(ti * 1.7)
            if ti > .15:
                p0 = BE.matrix_world @ Vector((0, -.17, .05))
                for j in range(90): u = rr.random(); zz = p0.z - u * (p0.z - TZ - .10); sp = .02 + .05 * u; ball(rr.uniform(.004, .011) * q, (p0.x + rr.gauss(0, sp) + .03 * u, p0.y - .05 * u + rr.gauss(0, sp * .7), zz), na, (1, 1, 1.5), seg=6)
                for j in range(5): ball(.05 * rr.uniform(.6, 1.3) * q, (p0.x + rr.gauss(0, .10), TY - .10 + rr.gauss(0, .05), TZ + .13 + rr.random() * .05), na, (1.3, 1, .6), lump=.02, seg=14)
        X.shot(i, 'a', b_, props=[BO], split=False, ground=(.5, .5, 0))
    X.run(fn, AR)
if S == 'purkki':      # knock knock. what is in there? he puts his ear to it. oh.
    t0 = c[4] - .2; X = Cameo('ep01', OUT, PCT, SAMP, t0, c[5] + .3); T = X.T; sun(560); OH = w(4, 'suolet') - t0 + .30; KN = [.80, .97, 1.14]; note(OUT, step=[.14, .38], knock=KN, hop=[OH + .42]); pt = lambda t: (key(t, [(0, .55), (.62, .0, outc), (OH, .0), (OH + .40, .30, outc)]), 0.); W_ = Go(pt, 7., k, .28, .12, 0, rest=lambda t: (-84, -50)); FK = [(OH, -84, -50), (OH + .28, -16, -4), (OH + 1.0, -16, -4), (OH + 1.35, 6, 0)]
    def f(t):
        P = clean(W_.at(t)); P = face(P, t, FK) if t > OH else P; kk = on(t, .55, 1.38, .16, .12); s1 = sum(bump(t, a, .12) for a in KN); P = bl(P, dict(hR=(.02, -.24 - .05 * s1, .12), dR=(0, -.7, .8), cR=.9), kk) if kk > 0 else P
        l = on(t, 1.38, OH + .02, .22, .06); P = bl(P, dict(hL=(-.10, -.12, .29), dL=(.05, -.15, 1), nL=(-1, -.2, 0), cL=.18, hR=(.12, -.20, .02), dR=(.0, -.9, .5), cR=.1), l) if l > 0 else P; P['pitch'] = P.get('pitch', 0) + .12 * kk + .20 * l; P['crouch'] = P.get('crouch', 0) + .35 * l
        if t > OH: P = over(P, legs(jump(t, OH, .14, .30))) if t < OH + .5 else P; P = bl(P, dict(hL=(.075, -.235, .235), hR=(-.075, -.235, .235), dL=(.35, -.1, 1), dR=(-.35, -.1, 1), nL=(0, 1, 0), nR=(0, 1, 0), cL=.25, cR=.25), spring(t - OH - .06, .6, 14)); P['bend'] = P.get('bend', 0) + .03 * math.sin(t * 19) * io(seg(t, OH + 1.0, OH + 1.3))      # both mittens over the mouth, and then he giggles
        P['ex'], P['ex2'], P['ek'] = 'curious', 'surprised' if t < OH + 1.05 else 'laughing', io(seg(t, OH - .02, OH + .06)) if t < OH + 1.05 else 1.; P['blink'] = blink(t, [.5, 1.60, OH + 1.05]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, ground=(.9, .5, 0), pad=.06)), AR)
if S == 'sydan':      # to think: up here? no, down here
    t0 = c[5] - .2; X = Cameo('ep01', OUT, PCT, SAMP, t0, c[6] + .3); T = X.T; sun(560); D_ = X.N / FPS; HE_ = w(5, 'sydän') - t0; AJ = w(5, 'ajatteli') - t0; SI = w(5, 'sillä') - t0; TA = w(5, 'mielestä') - t0; BT = [HE_ + .15 + .62 * j for j in range(3)] + [SI + .05 + .46 * j for j in range(5) if SI + .05 + .46 * j < D_ - .2]; note(OUT, step=[.14, .38], heart=BT, tap=[TA + .25, TA + .45], hop=[]); W_ = Go(lambda t: (lerp(-.60, 0, outc(seg(t, -.2, .50))), 0), D_ + 1, k, .27, .12, 0, rest=lambda t: (16, 0)); FK = [(.45, 16, 0), (TA - .3, 16, 0), (TA, -12, 12), (SI - .12, -12, 12), (SI + .12, 6, 0), (99, 6, 0)]
    CH = dict(hR=(-.135, -.215, -.035), dR=(-.9, -.15, .35), nR=(0, 1, 0), cR=.10); HD = dict(hR=(.10, -.10, .375), dR=(-.35, -.1, 1), nR=(-1, .2, 0), cR=.80); TH_ = dict(hL=(-.10, -.18, -.12), dL=(.7, -.5, .2), cL=.3)
    def f(t):
        P = clean(W_.at(t)); P = face(P, t, FK) if t > .5 else P; a = on(t, HE_ - .10, TA - .20, .22, .22); b_ = on(t, TA - .05, SI - .10, .22, .14); d = spring(t - SI + .06, .55, 13) if t > SI - .06 else 0; P = bl(P, CH, a) if a > 0 else P
        if b_ > 0: P = bl(P, dict(HD, **TH_), b_); q = sum(bump(t, x, .07) for x in (TA + .25, TA + .45)); P['hR'] = (P['hR'][0] + .035 * (1 - q) * b_, *P['hR'][1:])
        if d > 0: P = bl(P, dict(CH, hL=(.115, -.225, -.055), dL=(.9, -.15, .35), nL=(0, 1, 0), cL=.10), min(1.05, d))
        p = sum(math.exp(-((t - x) / .055) ** 2) + .55 * math.exp(-((t - x - .17) / .055) ** 2) for x in BT); P['sq'] = P.get('sq', 1) + .030 * p; P['pitch'] = P.get('pitch', 0) - .05 * p; P['crouch'] = P.get('crouch', 0) + .10 * p
        P['ex'], P['ex2'], P['ek'] = 'happy', 'thinking' if t < SI else 'proud', on(t, TA - .1, SI - .05, .2, .1) if t < SI else io(seg(t, SI, SI + .2)); P['blink'] = blink(t, [.6, TA - .15, SI - .05, SI + 1.]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, ground=(.9, .5, 0), pad=.06)), AR)
if S == 'kaare':      # the linen: it comes from the right and never ends, and he spins into it. then one thumb gets out, with a bandage of its own
    X = Film('ep01', OUT, PCT, SAMP, c[6], c[8]); T = X.T; kammio(); D_ = X.N / FPS; cam((.05, -6.0, 1.10), (.05, 0, .74), 56, 5., (0, -.1, .8)); S0, S1, NR = .45, w(6, 'metrejä') - c[6] + .10, 9; JO = w(7, 'jokainen') - c[6] - .10; OU = w(7, 'sormi') - c[6] - .05
    ln = mat('kaare', (.86, .78, .62), .95, sheen=.45, sss=.10, bumps=(('noise', 9, .35, .012), ('noise', 150, .55, .003), ('noise', 40, .3, .003)), vary=.13, vscale=5); AR_ = dict(hL=(.10, -.205, -.02), hR=(-.10, -.225, -.05), dL=(.55, -.1, .85), dR=(-.55, -.1, .85), nL=(0, 1, 0), nR=(0, 1, 0), cL=.35, cR=.35, fL=(.045, 0, 0, 0), fR=(-.045, 0, 0, 0)); HOP = [S1 + .62, S1 + 1.06]
    def spin(t):      # turns made
        a, b, r = S0, S1, .55; q = clamp(t - a, 0, b - a); L_ = b - a; v = NR / (L_ - r); u = .5 * v * q * q / r if q < r else v * (q - r / 2) if q < L_ - r else NR - .5 * v * (L_ - q) ** 2 / r; return min(NR, u)
    T.pose(at=(0, 0, 0), s_=k, **{**AR_, 'sq': 1.}); PT = []      # how wide he is, all the way round and all the way up: the linen lies on that
    for o in T.objs:
        if o is T.head or any(o is q for q, _ in T.face.values()): continue
        V = co(o); PT.append(V[::3])
    PT = np.concatenate(PT); NA, NZ, Z0, Z1 = 72, 34, .055, .885 * k; PS = np.linspace(0, math.tau, 144, endpoint=False); RT = np.zeros((NZ, NA)); zz = np.linspace(Z0, Z1, NZ)
    for i, z in enumerate(zz):
        V = PT[abs(PT[:, 2] - z) < .040]; V = V if len(V) > 6 else np.array([[.1, 0, z], [-.1, 0, z], [0, .1, z], [0, -.1, z]]); sup = np.array([(V[:, 0] * math.cos(p) + V[:, 1] * math.sin(p)).max() for p in PS])
        for j in range(NA): a = j / NA * math.tau; cc = np.cos(PS - a); ok = cc > .15; RT[i, j] = (sup[ok] / cc[ok]).min()
    for _ in range(3): RT = (np.roll(RT, 1, 1) + RT * 2 + np.roll(RT, -1, 1)) / 4; RT[1:-1] = (RT[:-2] + 2 * RT[1:-1] + RT[2:]) / 4
    def rad(a, z): x = (a / math.tau * NA) % NA; j = int(x); fx = x - j; y = clamp((z - Z0) / (Z1 - Z0)) * (NZ - 1); i = min(NZ - 2, int(y)); fy = y - i; return float((RT[i, j % NA] * (1 - fx) + RT[i, (j + 1) % NA] * fx) * (1 - fy) + (RT[i + 1, j % NA] * (1 - fx) + RT[i + 1, (j + 1) % NA] * fx) * fy)
    WI = .140; ZA, ZB = .045, Z1 - WI * .75; zc = lambda n: lerp(ZA, ZB, clamp(n / NR) ** .96) + .008 * math.sin(n * 2.3); A0_ = -math.pi / 2; NV = 7
    def ribbon(n1, turn, z_up, tail):      # n1 turns are on him. each new turn lies over the upper edge of the last
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); rows = []; m = max(2, int(n1 * 72)); ct, st_ = math.cos(turn), math.sin(turn)
        for i in range(m + 1):
            n = n1 * i / m; a = A0_ + n * math.tau; row = []
            for j in range(NV): v = j / (NV - 1); z = zc(n) + v * WI + .006 * noise.noise(Vector((n * 7, v, 2))); q = rad(a, z) + .010 + .012 * (1 - v) + .0045 * math.sin(n * 40 + v * 3) * (1 - v) + .006 * noise.noise(Vector((n * 9, v * 2, 7))); x, y = q * math.cos(a), q * math.sin(a); row.append(bm.verts.new((x * ct - y * st_, x * st_ + y * ct, z + z_up)))
            rows.append((row, n * 8.))
        row0 = [v.co.copy() for v in rows[-1][0]]; L_ = 26
        for i in range(1, L_ + 1):
            u = i / L_; row = []
            for j in range(NV):
                p = row0[j]
                if tail is None: x = p.x + 2.3 * u; z = p.z + .10 * math.sin(math.pi * u) * -1 + .14 * u + .012 * math.sin(u * 14 - spin_t[0] * 30); y = p.y - .30 * u + .02 * math.sin(u * 9 - spin_t[0] * 22) + (j / (NV - 1) - .5) * .05 * math.sin(u * 7 + spin_t[0] * 9)
                else: s_, fall = tail; l = .34 * u; x = p.x + .10 * math.sin(u * 2.2) + l * (1 - fall) * 2. + .05 * s_ * u; z = p.z - l * fall * 1.5 + (j / (NV - 1) - .5) * -.03 * u; y = p.y - .035 * math.sin(u * math.pi * 1.2) - .02 * u
                row.append(bm.verts.new((x, y, z)))
            rows.append((row, n1 * 8. + u * 6))
        for (a, ua), (b, ub) in zip(rows, rows[1:]):
            for j in range(NV - 1):
                q = bm.faces.new((a[j], b[j], b[j + 1], a[j + 1])); q.smooth = True
                for l, (x, y) in zip(q.loops, ((ua, j), (ub, j), (ub, j + 1), (ua, j + 1))): l[uv].uv = (x, y / (NV - 1))
        me = bpy.data.meshes.new('kaare'); bm.to_mesh(me); bm.free(); o = mkob('kaare', me, ln); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .006; q.offset = 1; return o
    spin_t = [0.]; hz = lambda t: sum(.17 * 4 * u * (1 - u) for u in (seg(t, h_, h_ + .32) for h_ in HOP) if 0 < u < 1); note(OUT, spin=[S0, S1], hop=[h_ + .32 for h_ in HOP], up=[h_ for h_ in HOP], pop=OU, tada=OU + .5); hx = lambda t: 0.
    def f(t):
        n = spin(t); tr = -n * math.tau; y0 = RD(key(t, [(0, 34), (S0 - .10, 30), (S0 + .1, 0), (S1 + .05, 0), (JO, 0), (JO + .2, -10), (OU + .10, -26), (OU + 1.2, -26), (OU + 1.5, 0), (99, 0)])); P = {**AR_, 'at': (0, 0, hz(t)), 'turn': tr, 'yaw': tr + y0, 'sq': 1., 'hx': .012 * math.sin((t - S1) * 9) * math.exp(-1.5 * (t - S1)) if t > S1 else 0.}
        o_ = spring(t - OU, .5, 12) if t > OU else 0
        if o_ > 0: P = bl(P, dict(hR=(.085, -.29, .15 + .012 * math.sin(t * 6)), dR=(-.10, -.25, 1), nR=(0, 1, 0), cR=.06, eR=(.8, -.2, -.7)), min(1.06, o_))
        P['ex'], P['ex2'], P['ek'] = 'happy', 'surprised' if t < OU - .1 else 'laughing', io(seg(t, S0, S0 + .15)) if t < S1 else io(seg(t, OU - .1, OU + .1)) if t > OU - .1 else 1.; P['blink'] = blink(t, [.12, S1 + .12, HOP[1] + .40, OU + 1.3]); return P
    def thumb():      # a small bandage round the thumb, with two ends
        o, H = T.w['R']; g = lambda p: Vector(o + k * (H @ A3(*p))); A = [(.074, .011, .052), (.094, .016, .076), (.107, .021, .104), (.114, .024, .124)]; sweep([g(p) for p in A], [.036 * k, .036 * k, .033 * k, .027 * k], ln, n=40, seg=28, cap=(0, 1), mod=lambda t, a: 1.05 + .07 * ((t * 5 + a / math.tau) % 1), solid=.003)
        for s_ in (-1, 1): q = g((.124, .010, .078)); sweep([q, q + Vector((.036, -.012, .022 * s_)), q + Vector((.066, -.014, .036 * s_ - .014))], [(.004, .010), (.003, .012), (.002, .011)], ln, n=14, seg=10)
    def fn(i, t):
        n = spin(t); spin_t[0] = t; T.pose(s_=k, **f(t)); z = hz(t); tl = None if t < S1 else (math.sin((t - S1) * 7) * math.exp(-1.2 * (t - S1)) + (.5 if z > 0 else 0), io(seg(t, S1, S1 + .30)))
        X.shot(i, 'a', lambda: (ribbon(max(.03, n + .10), -n * math.tau, z, tl), thumb() if t > OU + .03 else None), split=False, ground=(.6, .55, 0))
    X.run(fn, AR)
if S == 'arkku':      # two painted eyes, to see out with. he looks in. do they see him?
    t0 = c[9] - .2; X = Cameo('ep01', OUT, PCT, SAMP, t0, c[10] + .3); T = X.T; sun(560); D_ = X.N / FPS; EY = w(9, 'silmät') - t0; NA_ = w(9, 'nähdä') - t0; WK = NA_ + .10; note(OUT, step=[.2, .44, .68, .92], wink=WK, hop=[WK + .50], tada=WK + .8); W_ = Go(lambda t: (key(t, [(0, 1.05), (1.15, .16, outc), (2.25, .16), (2.85, -.20)]), 0), D_ + 1, k, .27, .12, 0, rest=lambda t: (-150, -58)); FK = [(1.15, -150, -140), (2.2, -150, -140), (2.45, -120, -100), (2.75, -120, -100), (3.05, -165, -172), (WK + .02, -165, -172), (WK + .34, -14, 0), (99, -14, 0)]
    def f(t):
        P = clean(W_.at(t)); P = face(P, t, FK) if 1.15 < t < 2.25 or t > 2.85 else P; l = max(on(t, 1.30, 2.35, .3, .2), on(t, 2.85, WK, .3, .06)); P = bl(P, dict(crouch=.55 + .10 * math.sin(t * 3), pitch=.30, hL=(-.13, -.17, -.235), hR=(.13, -.17, -.235), dL=(.1, -.3, -1), dR=(-.1, -.3, -1), cL=.3, cR=.3), l) if l > 0 else P; v = on(t, EY - .15, WK - .02, .2, .05); q = math.sin(t * 13)
        P = bl(P, dict(hR=(.10 + .10 * q, -.28, .16), dR=(.2 * q, -.35, 1), nR=(0, -1, 0), cR=.04), v) if v > 0 else P
        if t > WK: P = over(P, legs(jump(t, WK - .02, .22, .36))) if t < WK + .6 else P; a = 1 - io(seg(t, WK + .60, WK + .85)); P = bl(P, UPB, spring(t - WK, .6, 15) * a) if a > 0 else P; b_ = io(seg(t, WK + .70, WK + .95)); P = bl(P, dict(hR=(.24, -.08, .20), dR=(.75, -.1, .7), nR=(0, -.6, .6), cR=.06, **{a_: v_ for a_, v_ in HIPS.items() if a_.endswith('L')}), b_) if b_ > 0 else P
        P['ex'], P['ex2'], P['ek'] = 'curious', 'surprised' if t < WK + .75 else 'laughing', io(seg(t, WK - .02, WK + .05)); P['blink'] = blink(t, [.6, WK + .72]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, ground=(.9, .5, 0), pad=.06)), AR)
