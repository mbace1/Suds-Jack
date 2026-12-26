"""g14.py <shot> <out> <pct> <samples> [first last step]: 30. helmikuuta at 24 pictures a second"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film30 import *
S, OUT, PCT, SAMP, AR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]; Q = Cue('ep14'); c, w = Q.c, Q.w; sc = start(1080, 1920, PCT, SAMP, int(os.environ.get('TH', '4'))); HO = ('hL', 'hR', 'cL', 'cR')
def note(**k): json.dump(k, open(OUT + '/cues.json', 'w'))
def clean(P): [P.pop(k, None) for k in ('amp', 'ph', 'bob', 'tip')]; return P
def legs(j): return {a: v for a, v in j.items() if a not in HO}
UPB = dict(hL=(-.215, -.10, .25), hR=(.215, -.10, .25), dL=(-.2, -.1, 1), dR=(.2, -.1, 1), cL=.05, cR=.05); SHRUG = dict(hL=(-.25, -.12, .02), hR=(.25, -.12, .02), dL=(-.78, -.45, .42), dR=(.78, -.45, .42), nL=(0, -.45, 1), nR=(0, -.45, 1), cL=.08, cR=.08); EARS = dict(hL=(-.125, -.10, .31), hR=(.125, -.10, .31), dL=(.35, .05, 1), dR=(-.35, .05, 1), nL=(1, 0, -.4), nR=(-1, 0, -.4), cL=.25, cR=.25); THINK = dict(hR=(-.02, -.215, .12), dR=(-.25, -.05, 1), cR=.75, eR=(.6, -.3, -.8), hL=(.12, -.19, -.10), dL=(1, -.1, .1), cL=.5); HIPS = dict(hL=(-.02, -.05, -.22), hR=(.02, -.05, -.22), dL=(.8, -.3, -.4), dR=(-.8, -.3, -.4), eL=(-1, .15, 0), eR=(1, .15, 0), cL=.7, cR=.7)
def on(t, a, b, r=.18, f=.18): return io(seg(t, a, a + r)) * (1 - io(seg(t, b - f, b)))
# ---- the room with the big tear-off calendar
CX, CY, CZ, CW, CH = .20, 1.18, 1.98, 1.36, 1.36 * 1100 / 900
def leafmat(png, w): h = w * 1100 / 900; return printed('leaf_' + png, (.78, .69, .53), (.028, .022, .020), [(png + '.png', 0, 0, w)], (w, h), .88, fibre=((5, 9), .25), bump=.22, glow=.2)
def leaf(png, loc, w=CW, rot=(0, 0, 0), curl=0.):
    """one leaf. loc: the middle of its upper edge. curl rolls the foot of it up towards us"""
    h = w * 1100 / 900; E = grp('leaf', loc); before = set(bpy.data.objects); pr = [(0, i * h / 26) for i in range(27)]; o, _ = sheet(w, pr, leafmat(png, w), 24, name='leaf', bend=lambda x, y, z, u, v: (x, -curl * h * .55 * (1 - v) ** 2 - .010 * math.sin(math.pi * u) * (1 - v), z - h + curl * h * .32 * (1 - v) ** 2)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .006; o.parent = E; E.rotation_euler = rot; return E
def room(col=(.022, .055, .115), cal=True):
    wall = mat('wall', col, .9, bumps=(('noise', 3, .5, .03), ('noise', 24, .5, .006)), vary=.22, vscale=1.4); plane(wall, (0, 1.42, 4), 14, 10, (math.pi / 2, 0, 0)); oak = mat('oak', (.26, .125, .050), .45, bumps=(('noise', 9, .4, .012),), vary=.35, coat=.3); fl = mat('plank', (.20, .105, .050), .42, bumps=(('noise', 5, .4, .02), ('noise', 50, .35, .004)), vary=.5, vscale=5, coat=.2)
    for i in range(26): x = -3.9 + i * .30; [box(fl, (x, -3.2 + (i % 3) * .7 + 2.4 * k, -.02), (.292, 2.38, .04), .006) for k in range(3)]
    box(oak, (0, 1.38, .14), (14, .07, .28), .012); box(oak, (0, 1.36, .295), (14, .10, .03), .01)
    if cal: board(oak)
    return oak
def board(oak, x=CX, z=CZ, w=CW, year=None):
    h = w * 1100 / 900; k = w / CW; brass = mat('brass', (.86, .54, .19), .24, 1., bumps=(('noise', 45, .2, .003),), vary=.35, vscale=7); box(oak, (x, CY + .14, z + .04 * k), (w * 1.16, .10, h * 1.17), .025 * k); pg = mat('pages', (.72, .64, .50), .9, bumps=(('noise', 200, .4, .002),)); box(pg, (x, CY + .045, z), (w * .995, .085, h * .995), .004)
    box(brass, (x, CY - .012, z + h / 2 - .02 * k), (w * 1.02, .03, .07 * k), .008); [ball(.022 * k, (x + s * w * .42, CY - .03, z + h / 2 - .02 * k), brass, (1, .5, 1), seg=24) for s in (-1, 1)]; torus(.055 * k, .011 * k, (x, CY + .10, z + h / 2 + .20 * k), brass, (math.pi / 2, 0, 0))
def tag(t, x=CX, z=None, w=.80, k=1.):      # a paper label over the calendar
    z = CZ + CH / 2 + .40 if z is None else z; h = w * 230 / 900; m = printed('tag_' + t, (.78, .69, .53), (.45, .05, .03) if t[0] == '1' else (.03, .02, .02), [('t_%s.png' % t, 0, 0, w)], (w, h), .88, fibre=((5, 9), .25), bump=.22); o, _ = sheet(w, [(0, i * h / 8) for i in range(9)], m, 16, name='tag', bend=lambda a, y, b, u, v: (x + a, CY + .10 - .03 * math.sin(math.pi * u), z - h / 2 + b)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .01
def light(k=1., night=False):
    if not night: area((-3.2, -3.6, 5.0), (.2, 1.2, 1.7), 760 * k, .6, (1, .84, .62)); area((3.4, -3.8, 2.4), (.2, 0, 1), 170 * k, 2, (.62, .76, 1)); world((.30, .36, .50), .35)
    else: area((-3.2, -2.6, 5.2), (.2, 1.2, 1.7), 290 * k, .7, (.38, .55, 1)); world((.05, .08, .20), .6)
def camR(): cam((.0, -6.2, 1.42), (.0, .6, 1.60), 35, 5., (.1, .5, 1.6))
FRONT = lambda png, **k: leaf(png, (CX, CY - .008, CZ + CH / 2), **k)
TP = (-.50, -.35, 0)
if S in ('ovi', 'loppu', 'sivu'):
    LK = dict(door=(-1.10, .02, 1.46)); n0 = set(bpy.data.objects); D = ovi(1.15); flap = [o for o in set(bpy.data.objects) - n0 if o.name.startswith('flap')]; ring = [o for o in set(bpy.data.objects) - n0 if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.startswith('ring')]
    for o in flap + ring: bpy.data.objects.remove(o, do_unlink=True)
    plane(mat('floor', (.050, .058, .085), .42, bumps=(('noise', 3, .4, .02), ('noise', 40, .3, .003)), vary=.3), (0, 0, 0), 30, 30); plane(mat('dk', (.020, .026, .048), .9), (0, 4.2, 0), 30, 30, (math.pi / 2, 0, 0)); area((-3.4, -2.2, 5.6), (0, 1.2, 3.4), 520, 1.2, (.66, .78, 1)); area((2.6, -3.8, 2.2), (.5, -.4, .8), 110, 1.2, (.84, .90, 1)); world((.05, .07, .14), .5); gold = [area((-.52, 2.6, 1.3), (.15, -.2, .25), 420, 1.0, (1, .62, .24)), point((-.45, 1.75, .8), 30, (1, .70, .34), .2)]; S_ = D['S']; PW, PH = 466 * S_, 817 * S_; (dx0, dx1, dh) = D['door']
    def ring_(k=1.):
        m = mat('ring', lin('#c3221a'), .85, bumps=(('noise', 60, .5, .004),)); cx, cz = -PW / 2 + (521 - 484 + 6) * S_, PH - (566 - 22 + 6) * S_; P = [(cx + (.215 + .012 * math.sin(3 * a)) * math.cos(a), 1.165 - .010 * a / 6, cz + (.135 + .008 * math.cos(2 * a)) * math.sin(a)) for a in np.linspace(.6, .6 + math.tau * 1.08 * k, max(4, int(40 * k)))]; sweep(P, [.0095] * len(P), m, n=max(8, int(160 * k)), seg=14, lump=.002, lscale=20)
    def flap_(hinge):
        w = dx1 - dx0; bl = printed('blank', (.70, .585, .400), (0, 0, 0), [], (1, 1), .88, fibre=((5, 9), .30), bump=.25, glow=.25); o, _ = sheet(w, [(0, i * dh / 40) for i in range(41)], bl, 30, name='flap', bend=lambda x, y, z, u, v: (dx0 + w * u * math.cos(hinge * (.75 + .35 * u)), 1.18 - w * u * math.sin(hinge * (.75 + .35 * u)), z * 1.004)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .022
    def flakes(f, heap):      # cotton wool thrown out of the door, f pictures after it opened
        r = random.Random(4); m = mat('snow', (.92, .93, .96), .9, sss=.25, sheen=.3, bumps=(('noise', 60, .6, .006),))
        for i in range(150):
            b, vx, vy, vz, x, z, rad = r.uniform(0, 46), r.uniform(-.10, .85), r.uniform(.7, 2.0), r.uniform(-.2, 1.0), r.uniform(dx0 + .08, dx1 - .08), r.uniform(.2, dh - .1), r.uniform(.009, .021); a = (f - b) / 12
            if a < 0: continue
            y = 1.05 - vy * a * .8; zz = z + vz * a - .62 * a * a; xx = x + vx * a
            if zz < .012: t = (vz + math.sqrt(vz * vz + 4 * .62 * z)) / (2 * .62); y = 1.05 - vy * t * .8; xx = x + vx * t; zz = .012
            if y < .60 and abs(xx - .62) < .46 and zz < 1.45: continue
            if y > -2.6: ball(rad, (xx, y, zz), m, lump=.004, lscale=40, seg=12)
        if heap > .02:
            for (cx, cy, rr, sx, sy, sz) in ((-.45, 1.15, .62, 1.0, 1.0, .42), (-.30, .72, .55, 1.25, .9, .26), (.10, .40, .50, 1.3, .8, .16), (-.45, .45, .34, 1.1, 1, .20)): ball(rr * (.45 + .55 * heap), (cx, cy + .35 * (1 - heap), -.02), m, (sx, sy, sz), lump=.05, lscale=2.4, seg=96)
    if S == 'sivu':
        cam((.0, -6.3, 3.05), (.0, 1.2, 3.42), 27, 14., (0, 1.2, 3.4)); X = Film('ep14', OUT, PCT, SAMP, c[1], c[2], toko=False)
        for g_ in gold: g_.hide_render = True
        flap_(.0); R0 = w(1, 'oikea') - c[1]; note(ring=R0)
        def fn(i, t):
            k = io(seg(t, R0, R0 + .75)); X.shot(i, 'a', (lambda: ring_(k)) if k > .01 else None)
        X.run(fn, AR)
    else:
        ring_(); cam((.04, -6.3, 1.45), (.0, .8, 2.62), 26, 9., (.45, .2, 1.)); X = Film('ep14', OUT, PCT, SAMP, 0 if S == 'ovi' else Q.end, c[1] if S == 'ovi' else Q.total); T = X.T; k = 1.0
        if S == 'ovi':
            B = w(0, '30') - .06; KN = [B - 1.95, B - 1.45, B - .98, B - .62, B - .34, B - .14]; note(knock=KN, burst=B, hop=B + .52)
            def hinge(t):
                if t < B: return .012 + sum((.05 + .035 * j) * math.exp(-13 * (t - a)) * abs(math.sin(26 * (t - a))) for j, a in enumerate(KN) if t > a)
                return .012 + 1.15 * spring(t - B, .32, 11)
            note(knock=KN, burst=B, hop=B + .46, step=[.62, .86, 1.10, 1.34]); LA = B + .44; pt = lambda t: (key(t, [(0, .92), (.45, .92), (1.50, .34), (B, .34), (LA, .66, outc)]), key(t, [(0, -.40), (.45, -.40), (1.50, .56), (B, .56), (LA, .02, outc)])); W_ = Go(pt, B - .3, 1., .17, .13, 0, rest=lambda t: (-125, -52) if t < 1. else (-92, -40)); FK = [(0, -92, -40), (B, -92, -40), (LA, -58, -34), (LA + .55, -58, -34), (LA + .80, -52, -14), (9, -52, -14)]
            def f(t):
                if t < B:
                    P = W_.at(t); P['ex'], P['ex2'], P['ek'] = 'happy', 'curious', io(seg(t, .3, .6)); q = P['amp']; P = bl(P, dict(hL=(-.13, -.20, .02), hR=(.13, -.20, .02), dL=(-.1, -.3, 1), dR=(.1, -.3, 1), cL=.5, cR=.5), q); P['crouch'] = P.get('crouch', 0) + .45 * q      # on tiptoe
                    u = io(seg(t, 1.42, 1.66))
                    if u > 0: P = bl(P, dict(hL=(-.20, -.10, .20), dL=(-.3, -.1, 1), nL=(-1, .2, 0), cL=.05, hR=(.02, -.22, .10), dR=(-.3, -.3, 1), cR=.3), u); P['bend'] -= .24 * u; P['hip'] += .03 * u      # an ear against the paper
                    for a in KN: q = imp(t, a, 1., .4, 18); P['z'] += .05 * max(0, math.sin(math.pi * seg(t, a, a + .18))) * (0 < t - a < .18); P['sq'] += .04 * q; P['bend'] += .10 * q; P['hip'] += .02 * q
                    P['at'] = (*pt(t), 0); P['blink'] = blink(t, [.30]); return clean(P)
                u = seg(t, B, LA); st = io(seg(t, B + .05, LA - .02)); P = face(idle(t, 2.), t, FK, .02); P = bl(P, SIT, st); P['at'] = (*pt(t), 0); P['z'] = 1.7 * u * (1 - u) * .95; q = imp(t, LA, 1., .4, 15); P['sq'] = 1 - .10 * q + .05 * math.sin(math.pi * u); d = 1 - io(seg(t, LA + .42, LA + .68)); s1 = math.sin(t * 30) * .03 * d
                P = bl(P, dict(hL=(-.215, -.10, .22 + s1), hR=(.215, -.10, .22 - s1), dL=(-.4, -.15, 1), dR=(.4, -.15, 1), cL=.03, cR=.03), d * io(seg(t, B, B + .10))); tp = .35 * math.sin(t * 11) * d * (u >= 1); P['fL'] = (*P['fL'][:3], P['fL'][3] + tp); P['fR'] = (*P['fR'][:3], P['fR'][3] - tp); z = io(seg(t, LA + .50, LA + .78)); m_ = math.sin((t - B) * 4)
                if z > 0: P = bl(P, dict(hL=(-.13, -.22, .02 + .025 * m_), hR=(.13, -.22, .02 - .025 * m_), dL=(-.2, -.9, .35), dR=(.2, -.9, .35), nL=(0, .3, 1), nR=(0, .3, 1), cL=.12, cR=.12), z)      # snow in the palms
                P['ex'], P['ex2'], P['ek'] = 'laughing', 'surprised', d; P['blink'] = blink(t, [LA + 1.0]); return clean(P)
            fn = lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', lambda: (flap_(hinge(t)), flakes((t - B) * 12, ease((t - B) / 1.2)) if t > B else None), split=False))
        else:
            note(hop=1.95)
            W_ = Go(lambda t: (lerp(1.05, .50, outc(seg(t, -.35, 1.0))), lerp(-.62, -.30, outc(seg(t, -.35, 1.0)))), 5., k, .26, .11, 0, rest=lambda t: (-14, 0) if t > .3 else (-100, -50)); note(step=[s_ for s_ in W_.steps if s_ < .95], hop=1.95)
            def f(t):
                P = W_.at(t); P = over(P, wave(t, .95, 1.45)) if .95 < t < 1.9 else P
                if t > 1.42: P = over({a: v for a, v in P.items() if a not in ('hL', 'hR', 'dL', 'dR', 'eL', 'eR', 'cL', 'cR')} if t > 1.75 else P, {a: v for a, v in jump(t, 1.44, .22, .42).items() if t > 1.75 or a not in HO})
                P = over(P, wave(t, 2.05, 9)) if t > 2.05 else P; P['ex2'], P['ek'] = 'laughing', io(seg(t, 1.4, 1.55)) * (1 - io(seg(t, 2.3, 2.6))); P['blink'] = blink(t, [.70, 2.6]); return clean(P)
            fn = lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', lambda: (flap_(1.16 + .02 * math.sin(t * 2)), flakes(46 + t * 8, 1.)), split=False))
        X.run(fn, AR)
if S == 'sekaisin':      # the calendar loses its head, and he tries to catch the days
    room(); light(); camR(); X = Film('ep14', OUT, PCT, SAMP, c[2], c[3]); T = X.T; k = .95; N_ = ['h28', 'm1', 'h17', 'h30', 'h21', 'h29', 'p11', 'h24', 'h19', 'p21']; M0 = w(2, 'kalenteri') - c[2] - .55; note(whirl=M0, grab=[M0 + .75, M0 + 1.25, M0 + 1.75])
    def b_(t):
        f = (t - M0) * 12; FRONT(N_[int(max(0, f) // 3) % 10]); r = random.Random(3)
        for j in range(9):
            ph, sp, rad, zz = r.uniform(0, math.tau), r.uniform(.85, 1.25), r.uniform(.80, 1.15), r.uniform(.6, 3.0); a = ph + sp * f / 12 * 2.6; q = min(1, max(0, (f - j * 1.5) / 6))
            if q <= 0: continue
            p = Vector((-.05 + rad * math.cos(a), .10 + .62 * math.sin(a), zz + .25 * math.sin(a * 2 + j))); p.z = p.z + (1.95 + .3 * math.sin(j) - p.z) * clamp((.75 - abs(p.x + .05)) / .15) * clamp((.55 - p.y) / .15) if p.z < 1.95 else p.z; p = Vector((CX, CY - .1, CZ + CH / 2)).lerp(p, ease(q)); leaf(N_[j % 10], tuple(p), .46, (.5 * math.sin(a * 1.7 + j), .45 * math.sin(a * 1.3 + 2 * j), -.55 * math.sin(a) + .3 * math.sin(j)), .45)
    pt = lambda t: key(t, [(0, (-.05, -.35)), (M0 + .45, (-.05, -.35)), (M0 + .80, (.16, -.42)), (M0 + 1.05, (.16, -.42)), (M0 + 1.40, (-.26, -.42)), (M0 + 1.6, (-.26, -.42)), (M0 + 1.95, (-.02, -.40)), (9, (-.02, -.40))]); W_ = Walk(pt, X.N / FPS + 1, k, .20, .08)
    SP = M0 + 1.36; pt = lambda t: (key(t, [(0, -.30), (M0 + .22, -.30), (M0 + .62, .30), (M0 + .84, .30), (M0 + 1.26, -.38), (M0 + 1.40, -.38), (9, -.10)]), -.42); W_ = Go(pt, X.N / FPS + 1, k, .24, .11, run=.8, lim=48, rest=lambda t: (150, 58) if t < .45 else (14, 4) if t < M0 - .15 else (60, 40) if t < M0 + .75 else (-60, -40), tau=.07); note(whirl=M0, grab=[M0 + .75, M0 + 1.25, M0 + 1.75], step=[s_ for s_ in W_.steps if s_ < SP])
    def f(t):
        P = W_.at(t); u = on(t, .55, M0 - .05, .2, .16); P = bl(P, SHRUG, u) if u > 0 else P      # looks at it, turns round: how can that be?
        for a, sg in ((M0 + .62, 1), (M0 + 1.24, -1)):      # jumps after a day, and misses
            q = on(t, a - .20, a + .26, .14, .14); q = max(0, q)
            if q > 0: P = over(P, legs(jump(t, a - .16, .22, .28))); P = bl(P, dict(hL=(-.05, -.22, .27), hR=(.05, -.22, .27), dL=(-.1, -.4, 1), dR=(.1, -.4, 1), cL=.1, cR=.1), q); P['cL'] = P['cR'] = lerp(.05, .9, io(seg(t, a, a + .10)))
        if t > SP: a = key(t, [(SP, -60), (SP + .62, 372, lambda x: outc(x) * .7 + x * .3), (9, 372)]); P['turn'], P['yaw'] = RD(a), RD(key(t + .05, [(SP, -40), (SP + .62, 368, lambda x: outc(x) * .7 + x * .3), (9, 368)])); v = io(seg(t, SP, SP + .15)); s1 = math.sin(t * 9); P = bl(P, dict(hL=(-.29, -.05, .06 + .05 * s1), hR=(.29, -.05, .06 - .05 * s1), dL=(-1, -.1, .2), dR=(1, -.1, .2), cL=.1, cR=.1), v); P['bend'] = P.get('bend', 0) + .10 * s1 * v; P['fL'] = (0, 0, .06 * max(0, math.sin(t * 24)), 0); P['fR'] = (0, 0, .06 * max(0, -math.sin(t * 24)), 0)      # round and round
        P['ex'], P['ex2'], P['ek'] = 'happy', 'thinking' if t < M0 else 'surprised', on(t, .1, M0, .2, .1) if t < M0 else io(seg(t, M0 + .1, M0 + .25)); P['blink'] = blink(t, [.50, M0 + 1.0]); return clean(P)
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', lambda: b_(t), split=False)), AR)
def fly(png, u, side=1, p0=None):      # a leaf torn off: up, over and out. u 0..1
    e = u ** 1.3; p = Vector((CX + side * (.10 * u + 1.7 * e), CY - .06 - 1.5 * u, CZ + CH / 2 + .30 * math.sin(math.pi * min(1, u * 1.2)) - 1.25 * u * u)); leaf(png, tuple(p), CW * (1 - .25 * u), (-1.0 * math.sin(math.pi * u), .3 * u, -side * (.15 + 1.1 * u)), .25 + .75 * math.sin(math.pi * min(1, u + .1)))
if S == 'v1700':      # 28, 29, and the leap day goes: he tears the leaves himself
    room(); tag('1700'); light(); camR(); t0 = w(3, 'vähitellen') - .45; X = Film('ep14', OUT, PCT, SAMP, t0, c[4]); T = X.T; k = 1.08; R1, R2 = w(3, '1700') - t0 - .20, w(3, 'jätettiin') - t0 + .12; note(rip=[R1, R2]); D_ = .62; AT = (-.66, .66, 0); CR = Vector((CX - CW / 2 + .10, CY - .10, CZ - CH / 2 + .10))
    def b_(t):
        fr = 'h28' if t < R1 else 'h29' if t < R2 else 'm1'; pull = max(on(t, R1 - .22, R1 + .001, .20, .001), on(t, R2 - .22, R2 + .001, .20, .001)); FRONT(fr, curl=.55 * pull)
        for a, png in ((R1, 'h28'), (R2, 'h29')):
            u = (t - a) / D_
            if 0 <= u < 1: fly(png, .10 + .90 * u)
    FK = [(0, 118, 56), (R1 - .06, 132, 58), (R1 + .20, 62, 40), (R1 + .62, 24, 6), (R2 - .78, 24, 6), (R2 - .42, 132, 58), (R2 - .06, 134, 58), (R2 + .20, 58, 36), (R2 + .55, 8, 0), (9, 8, 0)]
    def f(t):
        P = face(idle(t, 3.), t, FK); P['at'] = AT
        for a in (R1, R2):
            q = on(t, a - .42, a + .34, .20, .22)
            if q > 0:      # takes the corner with both hands, sinks, and the whole of him pulls it off
                hit = seg(t, a - .02, a + .16); up = io(seg(t, a - .40, a - .22)) * (1 - io(seg(t, a - .16, a - .02))); P['z'] += .05 * up; P['crouch'] += .75 * io(seg(t, a - .16, a + .02)) * (1 - io(seg(t, a + .12, a + .40))); C0 = CR + Vector((0, -.02, .02)); g_ = C0.lerp(Vector(AT) + Vector((.42, -.62, .95)), outc(hit)); P = reach(P, 'R', tuple(g_), q, k); P = reach(P, 'L', tuple(g_ + Vector((.10, .02, -.05)) if hit < .5 else g_ + Vector((-.12, -.05, -.10))), q, k); P['dR'] = P['dL'] = None if hit > 0 else (0, -.5, .8); c_ = .9 * io(seg(t, a - .26, a - .18)) * (1 - io(seg(t, a + .06, a + .14))); P['cR'] = P['cL'] = max(.1, c_); P['pitch'] += .10 * q * (1 - hit) - .18 * bump(t, a, .34)
        u = on(t, .30, R1 - .50, .2, .16)      # this one? he points at it
        if u > 0: s1 = math.sin(t * 9); P = bl(P, dict(hR=(-.02, -.275, .17 + .02 * s1), dR=(0, -1, .55), cR=.45), u); P = bl(P, dict(hL=(-.02, -.05, -.22), dL=(.8, -.3, -.4), eL=(-1, .15, 0), cL=.7), u)
        u = on(t, R1 + .55, R2 - .80, .2, .16)
        if u > 0: P = bl(P, HIPS, u); tp = max(0, math.sin(t * 11)); P['fR'] = (.02, -.02, 0, -.45 * tp * u); P['hip'] -= .02 * u; P['sq'] += .012 * tp * u
        e = R2 + .60; v = spring(t - e, .5, 12) if t > e else 0; P = bl(P, SHRUG, min(1.08, v)) if v > 0 else P; P['ex'], P['ex2'], P['ek'] = 'happy', 'proud' if t < e else 'surprised', max(on(t, R1 + .1, R1 + 1.6), on(t, R2 + .1, R2 + .55)) if t < e else clamp(v); P['blink'] = blink(t, [.35, R1 + .75, e + .5]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', lambda: b_(t), split=False)), AR)
if S == 'sota':      # then the war came
    room(); tag('1704'); light(); camR(); X = Film('ep14', OUT, PCT, SAMP, c[4], c[5]); T = X.T; k = .95; FRONT('h29'); br = mat('gun', (.80, .46, .15), .26, 1., bumps=(('noise', 30, .25, .004),), vary=.4, vscale=7); wd = mat('gunw', (.30, .12, .045), .5, bumps=(('noise', 12, .4, .01),), vary=.3); GP = Vector((.62, -.95, .30)); gd = Vector((-.10, .62, .52)).normalized()
    def cannon(rec):
        o = GP - gd * rec; q = gd; sweep([tuple(o - q * .30), tuple(o - q * .22), tuple(o), tuple(o + q * .30), tuple(o + q * .34)], [.085, .105, .090, .070, .082], br, n=40, cap=(1, 0), solid=.014); ball(.035, tuple(o - q * .36), br, seg=24)
        for s in (-1, 1):
            c = Vector((o.x + s * .155, o.y - .02, .20)); torus(.175, .024, tuple(c), wd, (0, math.pi / 2, 0)); cyl(br, c - Vector((.03, 0, 0)), c + Vector((.03, 0, 0)), .038, 24); [cyl(wd, c, c + Vector((0, .165 * math.cos(a), .165 * math.sin(a))), .012, 12, 0) for a in [k * math.tau / 8 for k in range(8)]]
        box(wd, (o.x, o.y - .22, .13), (.13, .62, .07), .012, (.30, 0, 0))
    def smoke(g):
        m = mat('puff', (.74, .72, .72), 1., sheen=.5, bumps=(('noise', 9, .8, .03),)); r = random.Random(6); M_ = GP + gd * .40
        for j in range(26):
            t = r.uniform(0, 1); a = max(0, min(1, g * 1.5 - t * .5)); 
            if a <= .02: continue
            p = M_ + gd * (.15 + 1.75 * t) * a + Vector((r.uniform(-.55, .45) * a * (.3 + t), r.uniform(-.2, .15) * a, r.uniform(-.35, .50) * a * (.3 + t))); ball((.10 + .20 * t) * a + .04, tuple(p), m, lump=.05, lscale=2.2, seg=40)

    B = w(4, 'sodan') - c[4] - .02; note(boom=B, hop=B + .5)
    DN = B - .46; FK = [(0, 38, 14), (.80, 38, 14), (1.05, 78, 46), (DN - .06, 78, 46), (DN + .20, -62, -30), (B + .30, -62, -30), (B + .62, 48, 30), (9, 48, 30)]
    def f(t):
        P = face(idle(t, 3.), t, FK); P['at'] = (key(t, [(0, -.44), (DN, -.44), (B, -.50), (B + .22, -.62, outc)]), TP[1], 0); u = on(t, .10, 1.10, .2, .2); P = bl(P, THINK, u) if u > 0 else P      # what was the plan again?
        u = on(t, 1.02, DN, .16, .10); P = bl(P, dict(hL=(-.20, -.10, -.02), hR=(.20, -.10, -.02), dL=(-.7, -.4, .5), dR=(.7, -.4, .5), cL=.05, cR=.05), u) if u > 0 else P; P['pitch'] -= .14 * u; P['ex'], P['ex2'], P['ek'] = 'happy', 'thinking' if t < 1.05 else 'surprised', on(t, .1, 1.05, .2, .08) if t < 1.05 else 1.
        d = io(seg(t, DN, DN + .24)) * (1 - io(seg(t, B + .42, B + .72)))      # down on the floor, hands over his head
        if d > 0: P = bl(P, dict(KNEEL, crouch=1.75, hL=(-.10, -.08, .30), hR=(.10, -.08, .30), dL=(.45, .1, 1), dR=(-.45, .1, 1), nL=(1, 0, -.4), nR=(-1, 0, -.4), cL=.2, cR=.2), d); P['pitch'] += .30 * d; sh = math.exp(-3 * max(0, t - B)) * (t > B); P['hip'] += .02 * math.sin(t * 55) * sh; P['z'] += .10 * max(0, math.sin(math.pi * seg(t, B, B + .22))); P['sq'] -= .07 * imp(t, B + .22, 1., .4, 17)
        v = io(seg(t, B + .50, B + .72))      # waves the smoke away
        if v > 0: s1 = math.sin((t - B) * 15); P = bl(P, dict(hR=(-.02 + .10 * s1, -.25, .10), dR=(-.2 + .7 * s1, -.3, .9), nR=(-.9, 0, 0), cR=.05), v); P['crouch'] = P.get('crouch', 0) + .7 * v; P['twist'] += .08 * s1 * v
        P['blink'] = max(on(t, DN + .1, B + .32, .08, .1), blink(t, [.60])); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', lambda: (cannon(.17 * math.exp(-7 * (t - B)) if t > B else 0.), smoke(ease((t - B) / 1.1)) if t > B else None), split=False)), AR)
if S == 'kolme':      # the same morning in three countries
    oak = room(cal=False); light(); cam((.0, -6.2, 1.42), (.0, .6, 1.72), 30, 5., (.1, .5, 1.6)); W3 = .70; X3 = (-.87, .0, .87); Z3 = 2.05; X = Film('ep14', OUT, PCT, SAMP, c[5], c[6]); T = X.T; k = .95
    def b_(st):
        for j, (x, n, t) in enumerate(zip(X3, ('p10', 'p11', 'p21'), ('VENAJA', 'RUOTSI', 'TANSKA'))):
            if st[j] is None: continue
            before = set(bpy.data.objects); board(oak, x, Z3, W3); leaf(n, (x, CY - .008, Z3 + W3 * 1100 / 1800), W3); tag(t, x, Z3 + .80, .62)
            for o in set(bpy.data.objects) - before:
                if o.parent is None: o.location.z += st[j]
    TH_ = [.22, .56, .90]; W1 = w(5, 'eri') - c[5]; note(thud=TH_)
    FK = [(0, -70, -35), (.18, -128, -58), (.40, -128, -58), (.80, 128, 58, lambda x: io(x)), (1.02, 128, 58), (W1 - .16, 0, 0), (W1, -48, -20), (W1 + .34, -48, -20), (W1 + .58, 48, 20), (W1 + .92, 48, 20), (W1 + 1.10, 0, 0), (9, 0, 0)]
    def f(t):
        P = face(idle(t, 3.), t, FK); P['at'] = (0, -.35, 0)
        for j, a in enumerate(TH_): q = imp(t, a, 1., .4, 17); P['z'] += .10 * max(0, math.sin(math.pi * seg(t, a, a + .24))); P['sq'] += -.05 * q; h_ = on(t, a - .02, a + .30, .06, .16); P = bl(P, dict(hL=(-.22, -.06, .06), hR=(.22, -.06, .06), dL=(-.8, -.1, .5), dR=(.8, -.1, .5), cL=.03, cR=.03), max(0, h_))
        for a, b, sg in ((W1 - .12, W1 + .42, -1), (W1 + .44, W1 + .98, 1)):      # that one says this, that one says that
            u = on(t, a, b, .16, .16); q_, o_ = ('R', 'L') if sg > 0 else ('L', 'R')
            if u > 0: P = reach(P, q_, (sg * .72, -.30, 1.30), u, k); P['d' + q_] = None; P['c' + q_] = .5; P = bl(P, {'h' + o_: (sg * .02, -.05, -.22), 'd' + o_: (-sg * -.8, -.3, -.4), 'e' + o_: (-sg, .15, 0), 'c' + o_: .7}, u); P['bend'] += .12 * sg * u * math.cos(P['turn']); P['hip'] += .03 * sg * u; P['crouch'] += .25 * u
        e = W1 + 1.04; v = spring(t - e, .5, 12) if t > e else 0; P = bl(P, SHRUG, min(1.08, v)) if v > 0 else P; P['ex'], P['ex2'], P['ek'] = 'happy', 'curious' if t < e else 'surprised', on(t, 1.1, e, .2, .1) if t < e else clamp(v); P['blink'] = blink(t, [W1 + .30, e + .7]); return P
    dz = lambda u: None if u < -.24 else 1.35 * (u / .24) ** 2 if u < 0 else .055 * max(0, math.sin(math.pi * u / .18)) if u < .18 else 0.
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', lambda: b_([dz(t - a) for a in TH_]), split=False)), AR)
if S == 'kuningas':
    oak = room(cal=False); light(); camR(); X = Film('ep14', OUT, PCT, SAMP, c[6], c[7]); T = X.T; k = .92; im = bpy.data.images.load(HERE + '/tex/kaarle.jpg'); g = mat('kulta', (.78, .46, .13), .34, .95, bumps=(('noise', 26, .8, .012), ('noise', 80, .4, .003)), vary=.35, vscale=9)
    def b_(rot, dz):
        E = grp('taulu', (.16, 1.30, 3.05 + dz)); before = set(bpy.data.objects); w, h = 1.42, 1.42 * 1216 / 932; m = bpy.data.materials.new('kuva'); m.use_nodes = True; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; p = nt.nodes['Principled BSDF']; nt.links.new(t.outputs['Color'], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .5; nt.links.new(t.outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .35; plane(m, (0, -.035, -h / 2 - .16), w, h, (math.pi / 2, 0, 0))
        for (x, z, a, b) in ((0, -.10, w + .30, .15), (0, -h - .22, w + .30, .15), (-w / 2 - .07, -h / 2 - .16, .14, h - .02), (w / 2 + .07, -h / 2 - .16, .14, h - .02)): box(g, (x, -.05, z), (a, .13 if not x else .12, b), .035, seg=5); box(g, (x * .945, -.10, z if x else (-.155 if z > -1 else -h - .165)), (a * .93 if not x else .035, .05, b * .93 if x else .035), .012)
        crn = [ball(.062 - .010 * abs(k), (k * .115, -.08, .05 - .018 * abs(k)), g, (1, .6, 1.2), lump=.012, seg=28) for k in range(-3, 4)]; cyl(oak, (-.35, -.0, -.05), (0, -.02, .42), .006, 10, 0); cyl(oak, (.35, -.0, -.05), (0, -.02, .42), .006, 10, 0)
        for o in set(bpy.data.objects) - before: o.parent = E
        E.rotation_euler.y = rot
    A = .46; BO = w(6, 'kaarle') - c[6] + .15; EN = w(6, 'palata') - c[6]; note(thud=[A], bow=BO)
    FK = [(0, 30, 8), (A, 30, 8), (A + .22, 128, 58), (BO - .02, 116, 52), (EN - .40, 116, 52), (EN - .06, 22, 6), (9, 22, 6)]; KD = BO + .02
    def f(t):
        P = face(idle(t, 3.), t, FK); P['at'] = (-.52, -.50, 0); P['z'] += .13 * max(0, math.sin(math.pi * seg(t, A, A + .26))); P['sq'] -= .06 * imp(t, A + .02, 1., .4, 17); h_ = on(t, A, KD, .08, .2); P = bl(P, dict(hL=(-.22, -.06, .10), hR=(.22, -.06, .10), dL=(-.6, -.1, .8), dR=(.6, -.1, .8), cL=.03, cR=.03), max(0, h_))
        u = io(seg(t, KD, KD + .34)) * (1 - io(seg(t, EN - .44, EN - .12)))      # down on one knee before the king, one arm across
        if u > 0: n_ = bump(t, KD + .55, .6); P = bl(P, dict(KNEEL, crouch=1.45, hL=(.13, -.21, -.10), dL=(1, -.2, .1), cL=.35, hR=(.20, .10, -.16), dR=(.5, .4, -.6), cR=.15), u); P['pitch'] += (.10 + .26 * n_) * u; P['sq'] -= .03 * n_ * u
        v = spring(t - EN, .5, 12) if t > EN else 0      # "back": the thumb over the shoulder
        if v > 0: s1 = math.sin((t - EN) * 9) * math.exp(-1.1 * (t - EN)); P = bl(P, dict(hL=(-.02, -.05, -.22), dL=(.8, -.3, -.4), eL=(-1, .15, 0), cL=.7, hR=(.17 + .02 * s1, -.10, .16), dR=(.35 + .3 * s1, .35, 1), nR=(-.4, -.9, 0), cR=.75), min(1.06, v)); P['bend'] += .05 * s1
        P['ex'], P['ex2'], P['ek'] = 'happy', 'surprised' if t < KD else 'proud', on(t, A, KD, .06, .2) if t < KD else clamp(max(u, v)); P['blink'] = max(on(t, KD + .5, KD + 1.0, .1, .1), blink(t, [EN + .6])); return P
    def rz(t): u = t - A; return (1.75 * (u / .30) ** 2 if u < 0 else .05 * max(0, math.sin(math.pi * u / .2)) if u < .2 else 0.), (.085 * math.exp(-u / .75) * math.cos(u * 8.2 + .3) if u > 0 else .0)
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', (lambda: b_(*rz(t)[::-1])) if t > A - .30 else None, split=False)), AR)
if S == 'lisaa':      # one more leaf: he jumps and slaps it on
    room(); tag('1712'); light(); camR(); FRONT('h29'); X = Film('ep14', OUT, PCT, SAMP, c[7], c[8]); T = X.T; k = .98; TH_ = w(7, 'lisättiin') - c[7] - .05; SL = TH_ + .42; note(whoosh=TH_, slap=SL, hop=[SL + .62]); A1 = Vector((CX, CY - .040, CZ + CH / 2)); AT = Vector((-.52, -.45, 0))
    R_ = TH_ - .62; pt = lambda t: (key(t, [(0, -.66), (R_, -.66), (TH_ - .06, -.42, inc), (SL, -.34, outc)]), key(t, [(0, -.62), (R_, -.62), (TH_ - .06, .18, inc), (SL, .34, outc)])); W_ = Go(pt, X.N / FPS + 1, k, .26, .13, run=1., rest=lambda t: (62, 26) if t < R_ - .10 else (118, 52) if t < SL + .20 else (10, 0), lim=56); note(whoosh=TH_, slap=SL, hop=[SL + .62], step=[s_ for s_ in W_.steps if s_ < TH_])
    def f(t):
        P = W_.at(t); q = 1 - io(seg(t, TH_ - .02, TH_ + .10)); wu = bump(t, R_ - .38, .40) if t < R_ + .05 else 0      # holds it up, sinks back, runs, jumps, slaps
        P = bl(P, dict(hL=(-.075, -.20, .10), hR=(.075, -.20, .10), dL=(.20, -.35, .95), dR=(-.20, -.35, .95), nL=(.8, -.2, .1), nR=(-.8, -.2, .1), cL=.55, cR=.55), q); P['crouch'] = P.get('crouch', 0) + .8 * wu; P['pitch'] = P.get('pitch', 0) - .14 * wu; P = over(P, legs(jump(t, TH_ - .16, .34, .52)))
        s_ = on(t, TH_ - .04, SL + .26, .10, .16)
        if s_ > 0: P = bl(P, dict(hL=(-.06, -.24, .24), hR=(.06, -.24, .24), dL=(0, -.5, 1), dR=(0, -.5, 1), nL=(0, 1, .3), nR=(0, 1, .3), cL=.05, cR=.05), s_)
        v = spring(t - SL - .34, .45, 13) if t > SL + .34 else 0
        if v > 0: s1 = math.sin((t - SL) * 15) * math.exp(-1.2 * (t - SL - .3)); P = bl(P, dict(UPB, hL=(-.215 - .02 * s1, -.10, .25), hR=(.215 - .02 * s1, -.10, .25)), min(1.1, v)); P = over(P, legs(jump(t, SL + .40, .20, .36)))
        P['ex'], P['ex2'], P['ek'] = 'proud', 'laughing', clamp(v); P['blink'] = blink(t, [.35, SL + .95]); return clean(P)
    T.act(f, TH_, s_=k); A00 = Vector((T.w['L'][0] + T.w['R'][0]) / 2) + Vector((.10, -.10, .30))
    def lf(t):
        u = seg(t, TH_ - .01, SL); e = io(u); m = (T.w['L'][0] + T.w['R'][0]) / 2; A0 = Vector(m) + Vector((.10, -.10, .30)); 
        if t < TH_: leaf('h30', tuple(A0), .42, (-.10, 0, .04 * math.sin(t * 5)), .10); return
        A0 = A00; p = A0.lerp(A1, e) + Vector((0, -.22 * math.sin(math.pi * e), .42 * math.sin(math.pi * e))); sl = math.exp(-9 * max(0, t - SL)) * .22 * abs(math.cos(16 * max(0, t - SL))) if t > SL else 0; leaf('h30', tuple(p), .42 + (CW - .42) * e, (-.35 * math.sin(math.pi * e), 0, -.30 * math.sin(math.pi * e)), .45 * (1 - e) * e * 4 * .5 + sl)
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', lambda: lf(t), split=False)), AR)
if S == 'katoaa':      # eleven days in one night
    room(); tag('1753'); n0 = set(bpy.data.objects); light(); dayL = set(bpy.data.objects) - n0; n0 = set(bpy.data.objects); light(1., True); nitL = set(bpy.data.objects) - n0; wd_, wn_ = bpy.data.worlds[-2], bpy.data.worlds[-1]; camR(); X = Film('ep14', OUT, PCT, SAMP, c[8], c[9]); T = X.T; k = .98
    def tod(night):
        for o in dayL: o.hide_render = night
        for o in nitL: o.hide_render = not night
        bpy.context.scene.world = wn_ if night else wd_

    NI = w(8, 'yhdessä') - c[8] - .10; T0 = w(8, 'katosi') - c[8] - .10; DT = .112; MO = T0 + 11 * DT + .18; note(night=NI, leaves=[T0 + DT * j for j in range(12)], morning=MO, hop=MO + .5)
    def b_(t):
        if t < T0: FRONT('h17'); return
        q = (t - T0) / DT; n = min(12, int(q) + 1); FRONT('m1' if n >= 12 else 'h%d' % (17 + n))
        for j in range(12): u = (q - j) / 4.6; fly('h%d' % (17 + j), u, (-1) ** j) if 0 <= u < 1 else None
    VI = w(8, 'vihdoin') - c[8]; pt = lambda t: (key(t, [(0, -.72), (.10, -.72), (.86, -.12), (1.00, -.12), (1.66, -.62), (9, -.62)]), -.40); W_ = Go(pt, X.N / FPS + 1, k, .22, .09, rest=lambda t: (90, 45) if t < .5 else (-20, -4), lim=50); note(night=NI, leaves=[T0 + DT * j for j in range(12)], morning=MO, hop=MO + .5, step=[s_ for s_ in W_.steps if s_ < 1.7]); FK = [(1.70, -20, -4), (2.75, -20, -4), (VI - .02, 118, 56), (VI + .32, 118, 56), (VI + .58, 12, 0), (NI - .30, 12, 0), (NI + .02, 40, 24), (MO, 40, 24), (MO + .24, 128, 58), (9, 128, 58)]
    def f(t):
        P = clean(W_.at(t)); y = on(t, NI - .98, NI - .25, .26, .16); P = face(P, t, FK) if t > 1.70 else P; P['ex2'], P['ek'] = 'thinking', 0
        u = on(t, -.3, 1.75, .25, .2)      # up and down he goes, arms folded: well, when?
        if u > 0: P = bl(P, dict(hL=(.13, -.20, -.10), dL=(1, -.15, .15), cL=.4, hR=(-.13, -.225, -.065), dR=(-1, -.15, .10), cR=.4), u); P['pitch'] = P.get('pitch', 0) + .06 * u; P['ex2'], P['ek'] = 'thinking', u
        u = on(t, 1.68, VI - .30, .22, .14)
        if u > 0: tp = max(0, math.sin(t * 11)); P = bl(P, dict(hL=(.155, -.235, .035), dL=(1, -.10, .10), cL=.55, eL=(-.5, -.5, -.8), hR=(.03, -.16, -.12), dR=(-.75, -.45, .5), cR=.4), u); P['wat'] = (0, -.9, .4); P['bend'] += .05 * u; P['fR'] = (.03, -.02, 0, -.45 * tp * u); P['ex2'], P['ek'] = 'curious', u
        u = on(t, VI - .06, VI + .66, .12, .2)
        if u > 0: s1 = math.sin((t - VI) * 18) * .02; P = bl(P, dict(UPB, hL=(-.215, -.10, .25 + s1), hR=(.215, -.10, .25 - s1)), u); P['ex2'], P['ek'] = 'laughing', u
        if VI - .1 < t < VI + .9: P = over(P, legs(jump(t, VI - .06, .20, .36)))
        if y > 0: P = bl(P, dict(hL=(-.19, -.02, .30), hR=(.16, -.12, .235), dL=(-.35, .1, 1), dR=(-.55, -.1, .8), cL=.6, cR=.5), y); P['sq'] += .07 * y; P['bend'] += .08 * y; P['ex2'], P['ek'] = 'surprised', y
        z = io(seg(t, NI - .34, NI + .02)) * (1 - io(seg(t, MO - .02, MO + .10)))      # sits down on the floor and is gone
        if z > 0: br = math.sin(t * 2.9); nod = max(0, math.sin(t * 2.3)); P = bl(P, dict(SIT, hL=(.05, -.20, -.13), hR=(-.05, -.20, -.13), dL=(.7, -.5, -.3), dR=(-.7, -.5, -.3)), z); P['sq'] += (.025 * br - .06 * imp(t, NI, 1., .5, 15)) * z; P['pitch'] = lerp(P.get('pitch', 0), .10 + .05 * nod, z); P['bend'] += .10 * z; P['hz'] = P.get('hz', 0) - (.03 + .02 * nod) * z; P['hx'] = P.get('hx', 0) + .03 * z
        if t > MO: v = spring(t - MO, .42, 14); P = over(P, legs(jump(t, MO, .30, .40))); s1 = math.sin((t - MO) * 24) * math.exp(-2.5 * (t - MO)) * .03; P = bl(P, dict(UPB, hL=(-.215, -.10, .24 + s1), hR=(.215, -.10, .24 - s1)), min(1.1, v)); P['ex2'], P['ek'] = 'surprised', 1.
        P['ex'] = 'happy'; P['blink'] = max(io(seg(t, NI - .30, NI - .05)) * (t < MO), on(t, NI - .75, NI - .30, .2, .1), blink(t, [.9, 2.3]) if t < NI - 1.0 else 0); return P
    def fn(i, t): nt = NI <= t < MO; tod(nt); T.act(f, t, s_=k); X.shot(i, 'yo' if nt else 'paiva', lambda: b_(t), split=False)
    X.run(fn, AR)
if S == 'kakku':      # when is the party?
    oak = room(); light(.8); camR(); FRONT('h30'); X = Film('ep14', OUT, PCT, SAMP, c[9], Q.end); T = X.T; k = .98; tx, ty = .62, -.62; cl = mat('cloth', (.80, .78, .72), .9, sheen=.3, bumps=(('noise', 7, .6, .02), ('noise', 120, .3, .002))); sp = mat('sponge', (.42, .20, .075), .9, bumps=(('noise', 40, 1., .012),), vary=.3); ic = mat('icing', (.92, .82, .80), .35, sss=.3, coat=.3, bumps=(('noise', 5, .3, .01),)); rd = mat('berry', lin('#b3121c'), .25, coat=.6, bumps=(('noise', 30, .3, .003),)); pl = mat('plate', (.88, .88, .86), .2, coat=.6)
    cyl(oak, (tx, ty, 0), (tx, ty, .50), .05, 32); cyl(oak, (tx, ty, 0), (tx, ty, .04), .22, 48, .01); cyl(cl, (tx, ty, .50), (tx, ty, .54), .42, 64, .012); cyl(pl, (tx, ty, .54), (tx, ty, .555), .33, 64, .006)
    for z, r in ((.555, .27), (.70, .27)): cyl(sp, (tx, ty, z), (tx, ty, z + .12), r, 64, .015); cyl(ic, (tx, ty, z + .115), (tx, ty, z + .150), r * 1.03, 64, .015)
    for i in range(14): a = i * math.tau / 14; ball(.030, (tx + .225 * math.cos(a), ty + .225 * math.sin(a), .872), rd, lump=.003, seg=24); ball(.034, (tx + .27 * math.cos(a), ty + .27 * math.sin(a), .80 - .02 * (i % 3)), ic, (1, 1, 1.5 + .4 * (i % 3)), lump=.004, seg=24)
    cyl(mat('wax', lin('#1149A6'), .5, sss=.4), (tx, ty, .85), (tx, ty, 1.06), .017, 24, .003); lp = point((tx, ty, 1.12), 20, (1, .62, .26), .03)
    M_ = w(9, 'milloin') - c[9] - .06; BE = .42; FL = X.prop(ball(.021, (tx, ty, 1.105), mat('flame', (1, .62, .20), .5, emit=22.), (1, 1, 2.0), seg=24)); FL.visible_shadow = False; X.moving = [o for o in X.moving if o != FL] + [FL]; note(beat=[.35 + BE * j for j in range(12) if .35 + BE * j < M_ - .2], shrug=M_)
    SP = .35 + 2 * BE; ho = lambda x: io(x) * .5 + x * .5; FK = [(0, 62, 40), (SP - .05, 62, 40), (SP + .55, 360, 360, ho), (SP + 2 * BE, 360, 360), (SP + 2 * BE + .30, 310, 330), (SP + 3 * BE + .10, 405, 385), (M_ - .10, 360, 360), (4.55, 360, 360), (4.85, 428, 404), (9, 428, 404)]
    def f(t):
        P = face(idle(t, 3.), t, FK); P['at'] = (-.44 + .10 * io(seg(t, 4.55, 4.9)), -.45, 0); a = on(t, .0, M_, .2, .2); ph = (t - .35) / BE; b = abs(math.sin(math.pi * ph)); sw = math.cos(math.pi * ph); sp = math.sin(math.pi * seg(t, SP - .05, SP + .55))      # a birthday dance: claps for the cake, once round, hips left and right
        if a > 0: cl_ = abs(math.cos(math.pi * ph)) ** 3; P = bl(P, dict(hL=(lerp(-.10, .085, cl_), -.225, -.035), hR=(lerp(.10, -.085, cl_), -.225, -.035), dL=(.12, -.55, .9), dR=(-.12, -.55, .9), nL=(1, 0, 0), nR=(-1, 0, 0), cL=.08, cR=.08), a); P = bl(P, dict(hL=(-.27, -.05, .16), hR=(.27, -.05, .16), dL=(-.7, -.1, .8), dR=(.7, -.1, .8), cL=.05, cR=.05), sp); P['z'] += (.055 * b + .05 * sp) * a; P['hip'] += .045 * sw * a * (1 - sp); P['bend'] -= .08 * sw * a * (1 - sp); P['sq'] += (-.05 * (1 - b) ** 2 + .02) * a; P['fL'] = (0, 0, .06 * max(0, sw) * b * a, .4 * b * a); P['fR'] = (0, 0, .06 * max(0, -sw) * b * a, .4 * b * a)
        v = spring(t - M_, .5, 12) * (1 - io(seg(t, 4.5, 4.75))) if t > M_ else 0
        if v > 0: r = math.sin((t - M_) * 3.6); P = bl(P, dict(SHRUG, hL=(-.25, -.12, .02 + .055 * r), hR=(.25, -.12, .02 - .055 * r)), min(1.08, v)); P['bend'] += .06 * r; P['hip'] += .02 * r
        u = io(seg(t, 4.55, 4.9))      # and then the cake
        if u > 0: s1 = math.sin(t * 16) * .012; P = bl(P, dict(hL=(-.035 + s1, -.23, -.02), hR=(.035 - s1, -.23, -.02), dL=(.2, -.5, .9), dR=(-.2, -.5, .9), nL=(1, 0, 0), nR=(-1, 0, 0), cL=.15, cR=.15), u); P['pitch'] = P.get('pitch', 0) + .20 * u; P['crouch'] += .25 * u
        P['ex'], P['ex2'], P['ek'] = 'laughing', 'thinking', io(seg(t, M_ - .05, M_ + .15)) * (1 - io(seg(t, 4.5, 4.7))); P['blink'] = blink(t, [1.3, M_ + .9]); return P
    def fn(i, t): fl = .5 * math.sin(t * 17) + .5 * math.sin(t * 27 + 1); FL.location = (tx + .004 * fl, ty, 1.105 + .002 * fl); FL.scale = (1, 1, 1 + .07 * fl); FL.rotation_euler = (0, .10 * fl, 0); T.act(f, t, s_=k); X.shot(i, 'a', props=[[FL]], pad=.04)
    X.run(fn, AR)
