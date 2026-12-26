"""g02.py <shot> <out> <pct> <samples> [first last step]: Jääkauden jalanjäljet. In the children's own footprints; the puddle in the sloth's; one small seed; not sure yet?; and a puddle of today"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cameo import *
S, OUT, PCT, SAMP, AR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]; Q = Cue('ep02'); c, w = Q.c, Q.w; start(1080, 1920, PCT, SAMP, int(os.environ.get('TH', '4'))); k = .9
def child(x, y, L=.25, sg=1):      # how deep a bare child's foot went in, 0..1, at (x, y) from its middle; the toes point to -y. a flat sole with a soft edge, and five toes
    x, y = np.asarray(x) / L * sg, -np.asarray(y) / L; e = lambda cx, cy, a, b: (1 - np.sqrt(((x - cx) / a) ** 2 + ((y - cy) / b) ** 2)) * min(a, b); sm = lambda u, v, q=.07: np.log(np.exp(u / q) + np.exp(v / q)) * q; ss = lambda v, w_: (lambda k_: k_ * k_ * (3 - 2 * k_))(np.clip(v / w_, 0, 1))
    F_ = sm(sm(e(.005, -.335, .130, .150), e(-.040, -.080, .105, .330)), e(-.005, .165, .185, .150)); F_ = np.minimum(F_, .2); d = ss(F_ - .005, .055) * (.80 + .20 * np.clip(np.maximum(e(.0, -.33, .13, .15), e(.0, .17, .18, .14)) / .10, 0, 1))
    for cx, cy, r, q in ((.118, .405, .068, 1.25), (.022, .432, .047, 1.25), (-.058, .408, .042, 1.2), (-.125, .362, .038, 1.15), (-.180, .300, .035, 1.1)): d = np.maximum(d, .85 * ss(e(cx, cy, r, r * q), .024))
    return d
def two(n, a, b, rough=.9, bumps=(), sp=.5, wet=.35):      # a ground that is darker where the attribute says so
    m = mat(n, a, rough, bumps=bumps, spec=sp); nt = m.node_tree; B = nt.nodes['Principled BSDF']; N, L_ = nt.nodes.new, nt.links.new; at = N('ShaderNodeAttribute'); at.attribute_name = 'syv'; no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3.; no.inputs['Detail'].default_value = 7; r1 = N('ShaderNodeValToRGB'); e = r1.color_ramp.elements; e[0].position, e[1].position = .32, .70; e[0].color = (*[v * .74 for v in a], 1); e[1].color = (*[min(1, v * 1.10) for v in a], 1); L_(no.outputs['Fac'], r1.inputs['Fac']); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; L_(at.outputs['Fac'], mx.inputs['Factor']); L_(r1.outputs['Color'], mx.inputs[6]); mx.inputs[7].default_value = (*b, 1); L_(mx.outputs[2], B.inputs['Base Color'])
    mr = N('ShaderNodeMapRange'); mr.inputs[3].default_value = rough; mr.inputs[4].default_value = wet; L_(at.outputs['Fac'], mr.inputs['Value']); L_(mr.outputs['Result'], B.inputs['Roughness']); return m
def ground(m, H, D, x0, x1, y0, y1, nx, ny):      # heights H(X, Y) and darkness D(X, Y) on a grid, and flat land beyond
    X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)); Z = H(X, Y); V = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange(nx * ny).reshape(ny, nx); F_ = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); me = bpy.data.meshes.new('maa'); me.from_pydata(V.tolist(), [], F_.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); at = me.attributes.new('syv', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.clip(D(X, Y), 0, 1).astype('f4').ravel()); return mkob('maa', me, m)
from scipy.ndimage import gaussian_filter as gf
rs = np.random.RandomState(3); NOI = [gf(rs.randn(512, 512), q, mode='wrap') for q in (3, 9, 28)]; NOI = [n / n.std() for n in NOI]
from scipy.ndimage import map_coordinates
def nz(X, Y, i, s): X, Y = np.broadcast_arrays(np.asarray(X, float), np.asarray(Y, float)); return map_coordinates(NOI[i], [Y * s * 100, X * s * 100], order=1, mode='grid-wrap')
def hiekka():      # the white sands of today: a flat, dunes behind, a big sky
    backdrop([(.0, (.95, .90, .78)), (.165, (.86, .90, .90)), (.205, (.42, .68, .92)), (.30, (.08, .30, .74)), (1., (.02, .10, .42))], 13, 30, 16, -2.6, 1.05); du = mat('dyyni', (.90, .87, .80), .9, bumps=(('noise', 2, .3, .05), ('noise', 40, .3, .004)))
    for x, y, a, b_, h in ((-3.4, 9.5, 4.2, 1.8, .85), (3.0, 10.4, 4.8, 1.6, 1.05), (.4, 11.6, 5., 1.6, .72)):
        X, Y = np.meshgrid(np.linspace(-1, 1, 90), np.linspace(-1, 1, 50)); r = np.sqrt(X ** 2 + Y ** 2); sk_ = X + .25 * Y; Z = h * np.maximum(0, 1 - r) ** 1.2 * (1 + .35 * sk_) + .02 * np.sin(X * 60 + 6 * Y) * np.maximum(0, 1 - r) * .3 - .03; V = np.stack([x + X * a, y + Y * b_, Z], -1).reshape(-1, 3); i = np.arange(90 * 50).reshape(50, 90); me = bpy.data.meshes.new('d'); me.from_pydata(V.tolist(), [], np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); mkob('d', me, du)
    sunl((.78, .42, -.60), 5.2, (1, .84, .60)); area((3.4, -4., 2.6), (0, 0, .7), 90, 2, (.50, .70, 1)); world((.36, .52, .82), .50)
def sunl(d, e, col, ang=1.2): q = bpy.data.lights.new('aurinko', 'SUN'); q.energy = e; q.color = col; q.angle = RD(ang); o = link(bpy.data.objects.new('aurinko', q)); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); return o
PLA = ((.66, .55, .40), (.150, .088, .050)); BU = (('noise', 5, .5, .012), ('noise', 40, .5, .004), ('noise', 160, .4, .0015))
def flat(P, L=.36, x=(-3.2, 3.2), y=(-2.4, 8.4), dep=.048):      # the flat with prints P = [(x, y, side, turn)]
    far = two('tasanko', *PLA, bumps=BU); hx = lambda X, Y: .006 * nz(X, Y, 1, .5) + .010 * nz(X, Y, 2, .35)
    def D(X, Y): return np.clip(sum(child((X - a) * math.cos(t_) + (Y - b_) * math.sin(t_), -(X - a) * math.sin(t_) + (Y - b_) * math.cos(t_), L, s_) for a, b_, s_, t_ in P), 0, 1)
    def rim(X, Y): return gf(D(X, Y), 5) - .75 * D(X, Y)
    a0, a1 = min(p[0] for p in P) - .5, max(p[0] for p in P) + .5; b0, b1 = min(p[1] for p in P) - .5, max(p[1] for p in P) + .5; ground(far, lambda X, Y: hx(X, Y) + .002 - dep * D(X, Y) + .012 * np.maximum(0, rim(X, Y)), lambda X, Y: D(X, Y) ** .55, a0, a1, b0, b1, int((a1 - a0) / .006), int((b1 - b0) / .006))
    o = ground(two('kaukana', *PLA, bumps=BU), lambda X, Y: hx(X, Y) - .06 * ((X > a0 + .09) & (X < a1 - .09) & (Y > b0 + .09) & (Y < b1 - .09)), lambda X, Y: X * 0, x[0] * 2.4, x[1] * 2.4, y[0], y[1], 420, 300); return o
if S == 'jalki':      # hop, hop, from print to print. his boots fit
    X = Film('ep02', OUT, PCT, SAMP, 0, c[1]); T = X.T; hiekka(); cam((.0, -5.2, 2.75), (.0, .30, .34), 46, 5., (0, 0, .5)); NP = 9; pr = [(.44 - .085 * n + (.12 if n % 2 == 0 else -.12), 2.35 - .345 * n, 1 if n % 2 == 0 else -1) for n in range(NP)]; TR = math.atan2(-.085, .345); flat([(a, b_, -s_, TR) for a, b_, s_ in pr] + [(-.45, -.79, -1, TR), (-.22, -1.16, 1, TR)]); T0, HT, N1 = .30, .385, 8; E_ = T0 + HT * (N1 - 1) + .10; note(OUT, step=[T0 + HT * n for n in range(N1)], tada=E_ + .85, hop=[]); FK = [(E_, math.degrees(TR), 0), (E_ + .35, 38, 34), (99, 38, 34)]
    bod = lambda n: (pr[n][0] - pr[n][2] * .12 * k * math.cos(TR), pr[n][1] + .02 - pr[n][2] * .12 * k * math.sin(TR))
    def f(t):
        q = clamp((t - T0) / HT, -.6, N1 - 1); n = max(0, int(math.floor(q))); u = q - n if q > 0 else 0.; n2 = min(n + 1, N1 - 1); a, b_ = bod(n), bod(n2); e = io(clamp((u - .28) / .72)); x, y = lerp(a[0], b_[0], e), lerp(a[1], b_[1], e); fl = clamp((u - .28) / .72); z = .15 * 4 * fl * (1 - fl); s0 = pr[n][2]; P = idle(t, 1.)
        P.update(at=(x, y, 0), turn=TR, yaw=TR); P['z'] = z; dn = math.exp(-((u - .10) / .12) ** 2) if t > T0 else 0.; P['crouch'] = .55 * dn + .15; P['sq'] = 1 + .05 * math.sin(math.pi * fl) - .05 * dn; end = io(seg(t, E_ - .05, E_ + .25)); air = math.sin(math.pi * fl)
        up = {1: (.03, .10, .15, .95), -1: (-.03, .10, .15, .95)}; w1 = io(clamp((u - .30) / .6)); lf = {s0: w1, -s0: 1 - w1}      # one foot stands in the print, the other is in the air
        for s_, n_ in ((1, 'fR'), (-1, 'fL')): g = lf[s_] * (1 - end); P[n_] = tuple(v * g for v in up[s_])
        sw = math.sin(q * math.pi); P['bend'] = .10 * s0 * (1 - w1) - .10 * s0 * w1; P = bl(P, dict(hL=(-.27, -.03, .05 + .07 * sw), hR=(.27, -.03, .05 - .07 * sw), dL=(-.9, -.1, .35), dR=(.9, -.1, .35), nL=(0, -.3, 1), nR=(0, -.3, 1), cL=.05, cR=.05), 1 - end)
        if t > E_ - .05:
            P = {**P, **{a_: v for a_, v in face(dict(P), t, FK).items() if a_ in ('turn', 'yaw', 'fL', 'fR')}}; v = spring(t - E_ - .30, .6, 11); P = bl(P, dict(KNEEL, crouch=1.15, pitch=.22, hL=(-.10, -.12, -.24), dL=(.2, -.4, -1), cL=.3), clamp(v)); tg = pr[N1][0] + .02, pr[N1][1] + .10, .10; g = io(seg(t, E_ + .55, E_ + .85)); P = reach(P, 'R', tg, g, k, (.1, -.45, -1)) if g > 0 else P; lk = io(seg(t, E_ + 1.15, E_ + 1.45)); P['yaw'] = lerp(P['yaw'], RD(-6), lk)
        P['ex'], P['ex2'], P['ek'] = 'happy', 'laughing' if t > E_ + 1. else 'curious', io(seg(t, E_ + 1.1, E_ + 1.35)) if t > E_ + 1. else on(t, E_, E_ + 1.05, .2, .1); P['blink'] = blink(t, [1.2, E_ + .1, E_ + 1.15]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, ground=(1.3, .7, 0))), AR)
def splash(t, hits, x0, y0, wt, z0=0., big=1.):      # crowns and drops
    rr = random.Random(11)
    for th, x, s_ in hits:
        u = t - th; R = [(rr.uniform(0, math.tau), rr.uniform(.6, 1.7), rr.uniform(1.2, 3.1), rr.uniform(.008, .026), rr.uniform(0, .04)) for _ in range(int(54 * s_))]
        for a, v, vz, r, d in R:
            q = u - d; z = z0 + vz * s_ ** .5 * big * q - 4.9 * q * q; q > 0 and z > z0 - .01 and ball(r * (1 - .3 * q), (x0 + x + math.cos(a) * (.10 + v * q * big), y0 + math.sin(a) * (.08 + .7 * v * q * big), z), wt, (1, 1, 1.25), seg=10)
        if 0 < u < .42:
            for m in range(int(30 * s_)): a = math.tau * m / int(30 * s_) + .2 * math.sin(m * 5); R1 = .17 + (.85 + .25 * math.sin(m * 9)) * u; h = (.20 + .12 * abs(math.sin(m * 7.3))) * s_ * math.sin(math.pi * u / .42); [ball((.017 - .004 * j) * (1 - .5 * u), (x0 + x + math.cos(a) * R1 * (1 + .10 * j), y0 + .72 * math.sin(a) * R1 * (1 + .10 * j), z0 + h * (j + .35) / 3), wt, (1, 1, 1.9), seg=8) for j in range(3)]
def ripples(X, Y, t, hits, x0, y0):
    Z = .00035 * (np.sin(X * 7 + 3 * Y + t * 3) + np.sin(Y * 11 - 4 * X - t * 2.6))
    for th, x, s_ in hits:
        u = t - th
        if u > 0: r = np.hypot(X - x0 - x, (Y - y0) * 1.1); Z = Z + .020 * s_ * np.exp(-1.7 * u) * np.exp(-((r - 1.05 * u) / (.10 + .10 * u)) ** 2) * np.cos((r - 1.05 * u) * 42)
    return Z
def water(m, t, hits, x0, y0, z, sx, sy, n=(150, 90)):
    X, Y = np.meshgrid(np.linspace(x0 - sx, x0 + sx, n[0]), np.linspace(y0 - sy, y0 + sy, n[1])); Z = z + ripples(X, Y, t, hits, x0, y0); i = np.arange(n[0] * n[1]).reshape(n[1], n[0]); me = bpy.data.meshes.new('v'); me.from_pydata(np.stack([X, Y, Z], -1).reshape(-1, 3).tolist(), [], np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return mkob('vesi', me, m)
def sloth(X, Y): a = np.maximum(0, 1 - (np.abs(X / .66) ** 2.4 + np.abs((Y - .10 * (X / .6) ** 2) / .36) ** 2.4)) ** .35; b_ = np.maximum(0, 1 - (((X + .60) / .17) ** 2 + ((Y - .20) / .14) ** 2)) ** .5; return np.maximum(a, .8 * b_)
def hops(t, J, h=.24, T_=.40):      # several jumps, one after another
    P = {}
    for t0 in J: P = over(P, jump(t, t0, h, T_)) if t0 - .2 < t < t0 + T_ + .55 else P
    return P
if S == 'latakko':      # a giant sloth went by, and it rained. what would you do?
    X = Film('ep02', OUT, PCT, SAMP, c[5], c[6]); T = X.T; D_ = X.N / FPS; LA = w(5, 'lätäkkö') - c[5] + .12; LO = w(5, 'loiskivat') - c[5]; backdrop([(.0, (.98, .74, .42)), (.165, (.98, .78, .50)), (.21, (.74, .74, .72)), (.32, (.22, .44, .66)), (1., (.05, .16, .36))], 12, 28, 15, -2.4, 1.05); md = two('muta', (.190, .110, .058), (.040, .024, .014), .62, (('noise', 4, .7, .03), ('noise', 18, .7, .010), ('noise', 90, .5, .002)), wet=.16); PX, PY = .06, -.10
    hh = lambda X_, Y_: .012 * nz(X_, Y_, 1, .6) + .022 * nz(X_, Y_, 2, .4); far = lambda X_, Y_: child(X_ - 1.55, Y_ - 1.75, .26, 1) + child(X_ - 1.30, Y_ - 1.38, .26, -1) + child(X_ + 1.20, Y_ - 1.9, .26, 1) + child(X_ + .95, Y_ - 2.3, .26, -1)
    def dp(X_, Y_): return sloth(X_ - PX, Y_ - PY)
    ground(md, lambda X_, Y_: hh(X_, Y_) * (1 - dp(X_, Y_)) - .085 * dp(X_, Y_) + .055 * np.maximum(0, gf(dp(X_, Y_), 9) - dp(X_, Y_)) - .03 * far(X_, Y_), lambda X_, Y_: np.clip(gf(dp(X_, Y_), 10) * 1.5 + .9 * far(X_, Y_), 0, 1), -2.2, 2.2, -1.6, 3.0, 640, 620); ground(two('muta2', (.190, .110, .058), (.04, .024, .014), .62, (('noise', 4, .7, .03), ('noise', 18, .7, .010))), lambda X_, Y_: .02 * nz(X_, Y_, 2, .2) - .08 * ((abs(X_) < 2.05) & (Y_ > -1.45) & (Y_ < 2.85)), lambda X_, Y_: X_ * 0, -7, 7, -3, 9, 240, 200)
    la = mat('jarvi', (.42, .58, .66), .6, emit=.55); plane(la, (0, 11.9, .10), 30, .62, (math.pi / 2, 0, 0)); wt = mat('vesi', (.050, .062, .066), .03, spec=1., coat=1.); dr = mat('pisara', (.62, .70, .74), .05, trans=.55, spec=1., coat=.6)
    sunl((.80, .40, -.62), 4.6, (1, .80, .52)); area((3, -4, 2.4), (0, 0, .7), 80, 2, (.52, .72, 1)); world((.28, .38, .56), .55); cam((.0, -5.4, 2.10), (.0, .02, .62), 47, 5., (0, -.1, .5))
    J = [LA - .52, LO - .30, LO + .22, LO + .74]; HT = .24; hits = [(LA, 0, 1.25)] + [(j + .06 + .40, .03 * (-1) ** m, .9) for m, j in enumerate(J[1:])]; note(OUT, step=[.16, .36, .56, .76, .96], hop=[], splash=[h_[0] for h_ in hits]); pt = lambda t: (key(t, [(0, -1.20), (1.05, -.62, lambda x: x), (LA - .46, -.50, outc), (LA, 0., lambda x: x)]), 0.); W_ = Go(pt, D_ + 1, k, .33, .15, 0, run=1., rest=lambda t: (70, 20) if t < LA else (0, 0)); FK = [(LA - .1, 70, 30), (LA + .30, 10, 0), (99, 6, 0)]
    def f(t):
        P = clean(W_.at(t)) if t < LA - .46 else idle(t, 1.); P['at'] = (*pt(t), 0.); u = seg(t, LA - .46, LA)
        if t > LA - .60:
            if t > LA - .46: P['turn'], P['yaw'] = tw(t, FK)
            a = bump(t, LA - .50, .08); air = math.sin(math.pi * u) if 0 < u < 1 else 0; P['z'] = P.get('z', 0) + 4 * .42 * u * (1 - u); q = imp(t, LA, .34, .34, 16); P['sq'] = P.get('sq', 1) * (1 - .14 * a + .12 * air * abs(1 - 2 * u) - q * .5); P['crouch'] = P.get('crouch', 0) + .9 * a + 1.5 * max(0, q); P = bl(P, dict(UPB, fL=(-.03, -.10, .05, -.3), fR=(.03, .08, .05, .6)), air ** .6) if air > 0 else P
        P = over(P, hops(t, J[1:])) if t > LA + .3 else P; g = io(seg(t, LA + .02, LA + .20)) * (1 - io(seg(t, LA + .55, LA + .80))); P = bl(P, dict(hL=(-.27, -.06, .04), hR=(.27, -.06, .04), dL=(-.9, -.2, .3), dR=(.9, -.2, .3), cL=.05, cR=.05), g) if g > 0 else P
        P['ex'], P['ex2'], P['ek'] = 'happy', 'surprised' if t < LA + .25 else 'laughing', io(seg(t, LA - .45, LA - .3)) if t < LA + .25 else 1.; P['blink'] = blink(t, [.5, LA + .20, LO + 1.2]); return P
    def fn(i, t): T.act(f, t, s_=k); X.shot(i, 'a', lambda: (water(wt, t, hits, PX, PY, -.012, .72, .44), splash(t, hits, PX, PY, dr, -.005)), split=False, ground=(1.3, .7, 0), pad=.045)
    X.run(fn, AR)
if S == 'siemen':      # how old is a footprint? down on one knee: something was in the mud
    X = Film('ep02', OUT, PCT, SAMP, c[7], c[9]); T = X.T; hiekka(); cam((.0, -4.7, 1.62), (.04, .10, .52), 46, 4., (0, -.1, .5)); flat([(.40, -.18, 1, RD(-70)), (.98, .16, -1, RD(-70)), (-.30, .26, -1, RD(-70))], L=.30, dep=.034); D_ = X.N / FPS; KN = 1.75; DI = [KN + .45 + .30 * j for j in range(4)]; UP = w(8, 'siemeniä') - c[7] - .25; sd = mat('siemen', (.035, .022, .012), .35, coat=.6); se = ball(.017, (0, 0, 0), sd, (1, 1, 1.5), seg=24); X.prop(se); mo = mat('murut', PLA[1], .9); note(OUT, step=[.1], dig=DI, tada=UP + .15, hop=[]); W_ = Go(lambda t: (lerp(-.80, -.14, outc(seg(t, -.35, .60))), -.02), D_ + 1, k, .27, .12, 0, rest=lambda t: (58, 40)); FK = [(.6, 58, 40), (1.0, 58, 40), (1.2, 40, 6), (1.62, 40, 6), (KN + .1, 74, 52), (UP + .05, 74, 52), (UP + .35, 34, 26), (99, 30, 20)]
    def f(t):
        P = clean(W_.at(t)); P = face(P, t, FK) if t > .62 else P; a = on(t, .75, KN - .05, .2, .15); P = bl(P, dict(HEAD, **{q_: v for q_, v in dict(hL=(-.24, -.12, -.02), dL=(-.7, -.4, .4), nL=(0, -.4, 1), cL=.1).items()}), a) if a > 0 else P; v = clamp(spring(t - KN, .7, 11)); up = io(seg(t, UP - .15, UP + .20))
        if v > 0:
            P = bl(P, dict(KNEEL, crouch=1.35, pitch=.40 * (1 - up) + .02), v); s1 = sum(bump(t, q_, .10) for q_ in DI); hole = (.40 + .03 * math.sin(t * 20), -.20, .055 - .045 * s1 + .04); P = reach(P, 'R', hole, v * (1 - up), k, (.3, -.2, -1)); P['cR'] = .55; P = bl(P, dict(hL=(-.06, -.20, -.22), dL=(.2, -.5, -.8), cL=.3), v)
        if up > 0: P = bl(P, dict(hR=(.05, -.32, .20 + .008 * math.sin(t * 5)), dR=(-.15, -.2, 1), nR=(-1, .1, 0), cR=.62), up)
        P['ex'], P['ex2'], P['ek'] = 'happy', 'thinking' if t < KN else 'curious' if t < UP else 'surprised' if t < UP + .9 else 'proud', on(t, .7, KN, .15, .1) if t < KN else 1.; P['blink'] = blink(t, [.5, 1.2, KN + .1, UP + .85]); return P
    def fn(i, t):
        T.act(f, t, s_=k); o, H = T.w['R']; tip = Vector(o + k * (H @ (PENQ * A3(1, 1, 1)))); se.hide_render = t < DI[-1]; se.location = tip + Vector((0, -.012, .020))
        def b_():
            rr = random.Random(5); n = sum(io(seg(t, q_, q_ + .1)) for q_ in DI); [ball(rr.uniform(.008, .022), (.40 + rr.gauss(.10, .06), -.20 + rr.gauss(-.05, .05), .010), mo, (1, 1, .7), lump=.004, seg=10) for _ in range(int(9 * n))]
            for q_ in DI: u = t - q_ - .05; 0 < u < .45 and [ball(rr.uniform(.006, .014), (.42 + rr.uniform(.2, .9) * u, -.22 + rr.uniform(-.4, .3) * u, .04 + rr.uniform(.8, 1.7) * u - 4.9 * u * u), mo, seg=8) for _ in range(9)]
        X.shot(i, 'a', b_, props=[[se]], split=False, ground=(1.3, .7, 0))
    X.run(fn, AR)
if S == 'itse':      # the seed itself, close: it rolls into the picture and lies there
    t0 = w(8, 'ja') - .15; X = Film('ep02', OUT, PCT, SAMP, t0, c[9], toko=False); md = two('savi', (.200, .118, .064), (.050, .030, .018), .72, (('noise', 5, .8, .03), ('noise', 16, .8, .014), ('noise', 60, .7, .004)), wet=.30); HG = lambda X_, Y_: .022 * nz(X_, Y_, 2, .30) + .012 * nz(X_, Y_, 1, .30) + .006 * nz(X_, Y_, 0, .30) - .05 * np.exp(-(X_ ** 2 + (Y_ + .05) ** 2) / .10); ground(md, HG, lambda X_, Y_: np.clip(.4 - .5 * nz(X_, Y_, 2, .30), 0, 1) * .6, -2.4, 2.4, -1.6, 4.6, 520, 520); H0 = float(np.max(HG(np.linspace(-.08, .10, 9), np.full(9, -.08))))
    sunl((.80, .30, -.52), 5., (1, .82, .56)); world((.26, .36, .54), .5); cam((.0, -2.5, 1.15), (.0, .02, .10), 50, 1.6, (0, -.10, .10)); sd = mat('siemen', (.40, .20, .060), .28, coat=.8, bumps=(('noise', 10, .5, .012), ('noise', 60, .4, .003)), vary=.55, vscale=7)
    S_ = sweep([(0, 0, -.20), (0, 0, -.15), (0, 0, -.02), (0, .012, .10), (0, .03, .19), (0, .05, .25)], [.020, .085, .130, .098, .040, .012], sd, n=70, seg=60, lump=.006, lscale=9); E = grp('siemen', (0, 0, 0)); S_.parent = E; X.prop(S_); note(OUT, tick=[.30])
    def fn(i, t): u = spring(t - .02, .62, 9); q = 1 - u; E.matrix_world = Matrix.Translation((.55 * q, -.08, H0 + .118 + .03 * abs(q))) @ Matrix.Rotation(-4.2 * q, 4, 'Y') @ Matrix.Rotation(.35, 4, 'Z') @ Matrix.Rotation(1.45, 4, 'X'); X.shot(i, props=[[S_]], ground=(1.5, .6, 0), pad=.08)
    X.run(fn, AR)
if S == 'epaily':      # not everybody is sure. good
    t0 = c[9] - .2; X = Cameo('ep02', OUT, PCT, SAMP, t0, c[10] + .3); T = X.T; area((-3.0, -3.6, 5.0), (0, 0, .6), 640, .9, (1, .93, .80)); area((3, -3, 2.4), (0, 0, .7), 160, 2, (.78, .84, 1)); world((.62, .62, .62), .6); D_ = X.N / FPS; LI = w(9, 'lisää') - t0; NI = w(9, 'Niin') - t0; note(OUT, step=[.12, .36], tada=NI, hop=[NI + .42]); W_ = Go(lambda t: (lerp(.85, 0, outc(seg(t, -.3, .55))), 0), D_ + 1, k, .27, .12, 0, rest=lambda t: (-30, 0)); FK = [(.5, -30, 0), (1.3, -30, 0), (1.55, 24, 30), (LI - .1, 24, 30), (LI + .15, 0, 0), (99, 0, 0)]
    def f(t):
        P = clean(W_.at(t)); P = face(P, t, FK) if t > .5 else P; a, b_ = on(t, .62, LI - .05, .22, .14), on(t, LI, NI - .02, .2, .1); P = bl(P, THINK, a) if a > 0 else P; P['hip'] = P.get('hip', 0) + .02 * a * math.sin(t * 2.4); P['fR'] = (.03, -.02, 0, -.4 * max(0, math.sin(t * 9)) * a) if a > .5 else P.get('fR', (0, 0, 0, 0)); P = bl(P, SHRUG, b_) if b_ > 0 else P
        if t > NI - .05: P = over(P, legs(jump(t, NI, .16, .32))) if t < NI + .6 else P; v = spring(t - NI, .5, 13); P = bl(P, dict(hR=(.10, -.30, .17), dR=(-.55, -.25, .35), nR=(-.3, .3, -1), cR=.85, **{a_: v_ for a_, v_ in HIPS.items() if a_.endswith('L')}), min(1.05, v))
        P['ex'], P['ex2'], P['ek'] = 'happy', 'thinking' if t < LI else 'curious' if t < NI else 'proud', on(t, .6, LI, .2, .1) if t < LI else 1.; P['blink'] = blink(t, [.8, LI + .02, NI + .1]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, ground=(.9, .5, 0), pad=.06)), AR)
if S == 'hyppy':      # after the rain, in the yard at home
    t0 = c[10]; X = Film('ep02', OUT, PCT, SAMP, t0, Q.total); T = X.T; D_ = X.N / FPS; H1 = w(10, 'hyppäät') - t0; LA = w(10, 'lätäkköön') - t0 + .10; TE = w(10, 'tekivät') - t0; JK = w(10, 'jääkaudella') - t0; backdrop([(.0, (1., .66, .30)), (.17, (1., .70, .36)), (.24, (.94, .60, .46)), (.36, (.30, .38, .66)), (1., (.05, .10, .30))], 9, 24, 15, -2.4, 1.05); asf = two('asfaltti', (.085, .087, .095), (.030, .031, .036), .80, (('noise', 60, .9, .006), ('noise', 190, .7, .003), ('noise', 6, .4, .010)), wet=.10); PX, PY = .05, -.12
    pud = lambda X_, Y_: np.clip((1.0 - np.hypot((X_ - PX) / .86, (Y_ - PY) / .46) + .16 * np.sin(np.arctan2(Y_ - PY, X_ - PX) * 3 + .8) + .08 * np.sin(np.arctan2(Y_ - PY, X_ - PX) * 5)) * 3.2, 0, 1); ground(asf, lambda X_, Y_: .004 * nz(X_, Y_, 1, .5) - .045 * pud(X_, Y_), lambda X_, Y_: np.clip(gf(pud(X_, Y_), 14) * 1.7, 0, 1), -4, 4, -2.4, 6.2, 900, 900)
    ta = mat('talo', (.46, .105, .060), .9, bumps=(('noise', 3, .4, .02),), vary=.18); box(ta, (-.85, 6.8, 1.30), (2.5, 1, 2.6), .02); [box(ta, (-2.1 + .155 * j, 6.29, 1.30), (.016, .02, 2.6), .004) for j in range(17)]; wh = mat('lista', (.86, .84, .78), .8); gl = mat('ikkuna', (1, .56, .16), .3, emit=1.5); [(box(wh, (x, 6.27, 1.50), (.62, .06, .82), .01), box(gl, (x, 6.23, 1.50), (.50, .05, .70), .005), box(wh, (x, 6.20, 1.50), (.035, .04, .70), .004), box(wh, (x, 6.20, 1.56), (.50, .04, .035), .004)) for x in (-1.35, -.35)]; box(wh, (-2.10, 6.28, 1.30), (.09, .06, 2.6), .01); box(wh, (.40, 6.28, 1.30), (.09, .06, 2.6), .01)
    ro = mat('katto', (.060, .060, .070), .8, bumps=(('noise', 30, .4, .01),)); box(ro, (-.85, 6.7, 2.74), (2.95, 1.5, .12), .02, (RD(-14), 0, 0)); bi = mat('koivu', (.84, .82, .76), .8, bumps=(('noise', 20, .6, .006),), vary=.12); dk = mat('juova', (.03, .025, .022), .9); sweep([(1.10, 3.4, -.1), (1.07, 3.4, 1.6), (1.15, 3.4, 4.2)], [.11, .095, .08], bi, n=50, seg=30, lump=.01); lf = [mat('lehti%d' % j, cc, .7) for j, cc in enumerate(((.92, .42, .03), (.80, .18, .03), (.92, .62, .06)))]; r = random.Random(6)
    for _ in range(16): z, a = r.uniform(.2, 3.4), r.uniform(-1.1, 1.1); l = r.uniform(.03, .09); R_ = .106 - .006 * z; sweep([(1.08 + R_ * math.sin(a + s_ * l * 5), 3.4 - R_ * math.cos(a + s_ * l * 5), z) for s_ in (-1, -.4, .4, 1)], [.002, .009, .008, .002], dk, n=12, seg=8)
    for j in range(9): x, y = r.uniform(-1.7, 1.7), r.uniform(-.9, 2.4); o = box(lf[j % 3], (x, y, .014), (.10, .075, .004), .002, (r.uniform(-.2, .2), r.uniform(-.2, .2), r.uniform(0, 6))); 
    wt = mat('vesi', (.022, .026, .034), .02, spec=1., coat=1.); dr = mat('pisara', (.62, .70, .80), .05, trans=.55, spec=1., coat=.6); sunl((.78, .46, -.62), 4.4, (1, .74, .42)); area((3, -4, 2.4), (0, 0, .7), 90, 2, (.46, .64, 1)); world((.24, .28, .44), .5); cam((.0, -5.6, 2.25), (.0, 0, .66), 46, 5., (0, -.1, .5))
    J = [TE - .46, TE + .10, JK - .46]; HH = [.24, .24, .34]; hits = [(LA, 0, 1.25)] + [(j + .06 + .40, .04 * (-1) ** m, .9) for m, j in enumerate(J)]; note(OUT, step=[.2, .42, .64, .86, 1.06], hop=[], splash=[h_[0] for h_ in hits], tada=JK + .2); pt = lambda t: (key(t, [(0, 1.15), (H1 - .02, .66, lambda x: x), (LA - .46, .52, outc), (LA, 0., lambda x: x)]), 0.); W_ = Go(pt, D_ + 1, k, .33, .15, 0, run=1., rest=lambda t: (-70, -20) if t < LA else (0, 0)); FK = [(LA - .1, -70, -30), (LA + .30, -8, 0), (99, -6, 0)]; BYE = Q.end - t0 + .25
    def f(t):
        P = clean(W_.at(t)) if t < LA - .46 else idle(t, 1.); P['at'] = (*pt(t), 0.); u = seg(t, LA - .46, LA)
        if t > LA - .60:
            if t > LA - .46: P['turn'], P['yaw'] = tw(t, FK)
            a = bump(t, LA - .50, .08); air = math.sin(math.pi * u) if 0 < u < 1 else 0; P['z'] = P.get('z', 0) + 4 * .46 * u * (1 - u); q = imp(t, LA, .34, .34, 16); P['sq'] = P.get('sq', 1) * (1 - .14 * a + .12 * air * abs(1 - 2 * u) - q * .5); P['crouch'] = P.get('crouch', 0) + .9 * a + 1.5 * max(0, q); P = bl(P, dict(UPB, fL=(-.05, -.02, .08, .5), fR=(.05, -.02, .08, .5)), air ** .6) if air > 0 else P
        for j, h in zip(J, HH): P = over(P, jump(t, j, h, .40)) if j - .2 < t < j + 1. else P
        g = io(seg(t, LA + .02, LA + .20)) * (1 - io(seg(t, LA + .60, LA + .9))); P = bl(P, dict(hL=(-.27, -.06, .04), hR=(.27, -.06, .04), dL=(-.9, -.2, .3), dR=(.9, -.2, .3), cL=.05, cR=.05), g) if g > 0 else P; m_ = on(t, LA + 1.0, TE - .55, .2, .15); P = bl(P, HIPS, m_) if m_ > 0 else P
        P = over(P, wave(t, BYE, D_ + .6)) if t > BYE else P; P['ex'], P['ex2'], P['ek'] = 'happy', 'surprised' if t < LA + .25 else 'laughing', io(seg(t, LA - .45, LA - .3)) if t < LA + .25 else 1. if t < LA + 1. or t > TE - .4 else .4; P['blink'] = blink(t, [.5, LA + .20, LA + 1.6, JK + .4, D_ - .8]); return P
    def fn(i, t): T.act(f, t, s_=k); X.shot(i, 'a', lambda: (water(wt, t, hits, PX, PY, -.014, 1.05, .62), splash(t, hits, PX, PY, dr, -.008)), split=False, ground=(1.3, .75, 0), pad=.045)
    X.run(fn, AR)
if S in ('lapset', 'polku'):      # one picture each: the children's prints all over; and the grown-up's, with the small ones beside them now and then, where the child was put down
    X = Film('ep02', OUT, PCT, SAMP, 0, .03, toko=False, plate_samp=40, tail=0); world((.62, .66, .74), .80); sunl((.62, -.62, -.88), 4.5, (1, .85, .62), 8); PLA = ((.50, .36, .22), (.165, .098, .054)); r = random.Random(3 if S == 'lapset' else 4); P = []
    if S == 'lapset':
        for L, x, y, a, n in ((.30, -.62, 2.1, 10, 7), (.24, .50, 1.9, -12, 8), (.19, -.30, -.95, 168, 7)):
            for j in range(n): q = RD(a + r.uniform(-7, 7) + 9 * math.sin(j)); s_ = 1 if j % 2 else -1; x += .30 * math.sin(q) * L / .24; y -= .33 * math.cos(q) * L / .24; P.append((x + s_ * .075 * math.cos(q), y + s_ * .075 * math.sin(q), s_, q, L))
    else:
        x, y = .20, 2.3
        for j in range(12): q = RD(-7 + r.uniform(-4, 4)); s_ = 1 if j % 2 else -1; x += .33 * math.sin(q); y -= .33 * math.cos(q); P.append((x + s_ * .085 * math.cos(q), y + s_ * .085 * math.sin(q), s_, q + RD(3 * s_), .33))
        x, y = .62, 1.05
        for j in range(5): q = RD(-10 + r.uniform(-14, 14)); s_ = 1 if j % 2 else -1; x += .17 * math.sin(q); y -= .17 * math.cos(q); P.append((x + s_ * .045, y, s_, q, .155))
    md = two('muta', *PLA, bumps=(('noise', 5, .6, .014), ('noise', 30, .6, .006), ('noise', 130, .5, .002)), wet=.35)
    def D(X_, Y_): return np.clip(sum(child((X_ - a) * math.cos(t_) + (Y_ - b_) * math.sin(t_), -(X_ - a) * math.sin(t_) + (Y_ - b_) * math.cos(t_), L, -s_) for a, b_, s_, t_, L in P), 0, 1)
    ground(md, lambda X_, Y_: .010 * nz(X_, Y_, 1, .5) + .016 * nz(X_, Y_, 2, .35) - .026 * D(X_, Y_) + .016 * np.maximum(0, gf(D(X_, Y_), 6) - D(X_, Y_)), lambda X_, Y_: np.clip(D(X_, Y_) ** .55 + .35 * np.clip(nz(X_, Y_, 2, .3), 0, 1), 0, 1), -2.2, 2.2, -2.2, 3.6, 760, 1000); cam((.0, -2.5, 3.1), (.0, .28, .0), 42, 11., (0, .2, 0)); p = X.plate('a'); Image.open(p).convert('RGB').save(OUT + '/000.jpg', quality=93)
