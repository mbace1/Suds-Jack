"""g13.py <shot> <out> <pct> <samples> [first last step]: Onfim at 24 pictures a second"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if sys.argv[1] in ('nimi', 'kirjaimet'): os.environ['RR'] = '.32'
from pen import *
S, OUT, PCT, SAMP, AR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]; Q = Cue('ep13'); c, w = Q.c, Q.w; sc = start(1080, 1920, PCT, SAMP, int(os.environ.get('TH', '4')))
def close(L=30, y=-1.35):      # the point, close
    bark_world(); point((-1.05, .75, 3.30), 40, (1, .60, .27), .03); area((-2.4, .7, 3.9), (.1, 1.75, 2.75), 105, .4, (.58, .70, 1)); area((1.6, -2.2, 3.0), (.0, 1.6, 2.7), 52, .9, (.80, .86, 1)); world((.12, .14, .24), .4); cam((.0, y, 2.62), (.0, 1.75, 2.74), L, 4., (0, 1.75, 2.75))
if S == 'puikko':
    close(); P, wd, ends = text('ГДЕ'); sc_ = 1.02 / wd; x0, z0 = -.60, 3.02; t0 = c[3]; X = Film('ep13', OUT, PCT, SAMP, t0, c[4]); pa = Path(strokes(P, x0, z0, sc_), ends, 1.5, .05, .12, .12, .05); pa.fit(c[4] - t0 - .05); json.dump(dict(scratch=pa.on), open(OUT + '/cues.json', 'w')); H = Hand(X.T, 1.7, **json.loads(os.environ.get('HV', '{}'))); cr = Crumbs(pa, wally, 60, .0065); X.moving += H.parts
    def fn(i, t):
        tp, l, k = H.set(pa, t, wally)
        def b_(): carve(P, x0, z0, sc_, k, .0145) if k > .002 else None; cr.build(t)
        X.shot(i, 'a', b_, props=[H.parts], split=False)
    X.run(fn, AR)
def stage(L=30, z=1.18, tz=1.32, y=-3.6):      # the bark, with Toko's own size in front of it
    bark_world(); point((-1.35, .35, 1.75), 62, (1, .60, .27), .04); area((-3.2, -.6, 4.4), (.0, 1.6, 1.1), 170, .6, (.58, .70, 1)); area((2.6, -3.6, 2.6), (.1, 1.3, .9), 150, 1.1, (.86, .90, 1)); world((.16, .18, .28), .5); cam((.0, y, z), (.0, 1.6, tz), L, 4., (0, 1.4, 1.))
if S == 'kirjaimet':      # letters as tall as himself, written sideways: on tiptoe, on one knee, a look at us in between
    stage(40, 1.0, .88); t0 = w(2, 'opetteli') - .35; X = Film('ep13', OUT, PCT, SAMP, t0, c[3]); T = X.T; hh = .84; zt = 1.24; ST = [[(-.81 + a * .56, zt - b * hh) for a, b in q] for q in G['А'][1]] + [[(-.19 + a * .65, zt - b * hh) for a, b in q] for q in G['Б'][1]]; pa = Path(ST, {2}, 2.0, .07, .16, .22, .25); pa.fit(w(2, 'koivun') - t0); json.dump(dict(scratch=pa.on), open(OUT + '/cues.json', 'w')); gl = next(b for (a, b) in pa.on[2:3]); E0 = pa.T + .05
    s_ = Scribe(T, pa, wally, glance=(gl - .05,)); X.moving += s_.parts; cr = Crumbs(pa, wally, 60, .006); bx = lambda t: s_.body(t) + .05 * io(seg(t, E0 - .1, E0 + .55)); ft = Feet(bx, X.N / FPS + 1)
    def f(t):
        P = s_.pose(t); fe = ft.at(t); bob = fe.pop('bob'); P['at'] = (bx(t), s_.y, 0); P = s_.settle(P, fe, bob); k = io(seg(t, E0, E0 + .30))
        if k > 0:      # done: he turns to us. look at that
            o, H = P['mitL']; v = spring(t - E0, .5, 12); a, b = A3(*o), A3(bx(t) - .42, .98, .90 + .02 * math.sin(t * 5)); P['mitL'] = (a + (b - a) * min(1.08, v) + A3(0, -.10, .05) * math.sin(math.pi * k), rot_to(H @ A3(0, 0, 1), n_(H @ A3(0, 0, 1) * (1 - k) + A3(-.5, -.35, .8) * k)) @ H); P['turn'] = RD(lerp(s_.turn, -14, min(1.05, v))); P['yaw'] = RD(lerp(s_.yaw, 0, k)); P['crouch'] *= 1 - k; P = bl(P, dict(hR=(.02, -.05, -.22), dR=(-.8, -.3, -.4), eR=(1, .15, 0), fL=(0, 0, 0, 0), fR=(0, 0, 0, 0), pitch=0.), k); P['sq'] += .05 * imp(t, E0 + .28, 1., .3, 12); P['bend'] += .05 * k; P['eL'] = (-.9, .2, -.5)
        P['ex'], P['ex2'], P['ek'] = ('happy', 'curious', .6) if k <= 0 else ('happy', 'proud', k); P['blink'] = blink(t, [.9, 3.3, E0 + .8]); return P
    def fn(i, t):
        T.act(f, t); o, H = s_.T.w['L']
        if t > E0: s_.pen.matrix_world = Matrix.Translation(Vector(o + H @ s_.tl * s_.k)) @ Vector(H @ -s_.u).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        k = pa.at(t)[2]; X.shot(i, 'a', lambda: (carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, k, .0165) if k > .002 else None, cr.build(t)), props=[s_.parts], split=False, ground=(.3, .3, 0), lamp=(-1.35, .35, 1.75), wall=1.75)
    X.run(fn, AR)
HO = ('hL', 'hR', 'cL', 'cR')
def note(**k): json.dump(k, open(OUT + '/cues.json', 'w'))
def clean(P): [P.pop(k, None) for k in ('amp', 'ph', 'bob', 'tip')]; return P
def legs(j): return {a: v for a, v in j.items() if a not in HO}
class Lantern:      # hangs from the fist and swings by itself
    def __init__(s, X, k): n0 = set(bpy.data.objects); lantern((.03, -.02, -.30 * k), k); s.o = [o for o in bpy.data.objects if o not in n0]; s.e = grp('lyhty', (0, 0, 0)); [setattr(o, 'parent', s.e) for o in s.o]; X.moving += s.o; s.k = k
    def set(s, p, sw=0., tw=0.): s.e.matrix_world = Matrix.Translation(Vector(p)) @ Matrix.Rotation(sw, 4, 'Y') @ Matrix.Rotation(tw, 4, 'X')
    def hang(s, P, at, k, h, sw=0., tw=0.): p = Vector(at) + Vector((0, 0, P.get('z', 0.))) + Vector(h) * k; s.set(p + Vector((0, -.01, -.02)), sw, tw); P['gripR'] = (tuple(p), (-.9, .30, .10)); return P
LAMP = []
def cave(front=62, lamp=(-.33, -.72, .50), e=150, side=105): LAMP.append(point(lamp, e, (1, .58, .24), .018)); area((-3.4, .2, 4.6), (.4, 1.7, 2.7), side, .5, (.55, .68, 1)); area((-2.4, -3.6, 2.6), (-.5, -.4, .7), front, .8, (.66, .78, 1)); world((.10, .13, .24), .30)
LP = (-.33, -.72, .50)
def giant(grow=1., boil=0, hgt=2.35, at=(.26, .85)):
    P, asp = tuohi_wire(HERE + '/tex/giant.png', (0, 0, 199, 228)); w_ = hgt * asp; P = [q if q[0][1] >= q[-1][1] else q[::-1] for q in P]; out = []
    for q in P:
        lo = 1 - max(y for _, y in q); a, b = lo * .62, lo * .62 + .38; g = min(1, max(0, (grow - a) / (b - a)))
        if g < .04: continue
        q = q[:max(12, int(len(q) * g))]; k = max(2, min(34, len(q) // 9)); out.append([q[int(j)] for j in np.linspace(0, len(q) - 1, k)])
    willow([[((x - .5) * w_, y * hgt) for x, y in q] for q in out], at[0], at[1], .03 + hgt, 1., boil, lean=0., warp=lambda x, z: (x, z), r=.024)
if S == 'jatti':      # the giant draws itself, he watches it grow, and has to step back
    bark_world(); cave(82); cam((.05, -5.7, .95), (.05, .6, 1.80), 28, 2.8, (.0, .3, 1.)); X = Film('ep13', OUT, PCT, SAMP, 0, c[1]); T = X.T; k = .82; G0, G1 = .30, 3.05; eyes = w(0, 'noin') + .02; L_ = Lantern(X, 1.05); note(grow=[G0, G1], eyes=eyes, hop=eyes + .02 + .06 + .36, step=[1.45, 1.75, 2.35, 2.6])
    pt = lambda t: key(t, [(0, (-.46, -.60)), (1.25, (-.46, -.60)), (1.85, (-.58, -.58)), (2.20, (-.58, -.58)), (2.75, (-.70, -.55)), (9, (-.70, -.55))]); FK = [(0, 0, 0), (.35, 0, 0), (.75, 62, 48), (eyes - .02, 62, 48), (eyes + .22, 4, 0), (eyes + 1.25, 4, 0), (eyes + 1.62, 48, 34), (9, 48, 34)]; ft = Feet(lambda t: pt(t)[0], X.N / FPS + 1, k, .05, .16, .06, by=lambda t: pt(t)[1])
    def f(t):
        P = idle(t, 1.); fe = ft.at(t); bob = fe.pop('bob'); P['at'] = (*pt(t), 0); P['turn'] = tw(t, FK)[0]; P.update(feetin(fe, P['turn'])); P = face(P, t, FK); P['sq'] += .02 * bob; u = io(seg(t, .5, 2.6)); e = spring(t - eyes, .45, 13) if t > eyes else 0; P['pitch'] = -.14 * u * (1 - clamp(e)); P = over(P, legs(jump(t, eyes - .06, .22, .36))) if eyes - .2 < t < eyes + .8 else P; T_ = P['turn']; c1, s1 = math.cos(T_), math.sin(T_); hx, hy = .20, -.24
        h = (hx * c1 - hy * s1, hx * s1 + hy * c1, .62 + .46 * u * (1 - .55 * clamp(e)) + .02 * math.sin(t * 2.1)); L_.hang(P, P['at'], k, h, .10 * math.sin(t * 4.6) * math.exp(-.25 * t) + .22 * math.exp(-3 * max(0, t - eyes)) * math.sin(14 * max(0, t - eyes)) + .05 * math.sin(t * 2.3), .04 * math.sin(t * 3.1))
        P = bl(P, dict(hL=(.02, -.23, .02 + .02 * math.sin(t * 3)), dL=(.35, -.5, .8), cL=.35), u * (1 - clamp(e)))      # a hand at the chest
        P['ex'], P['ex2'], P['ek'] = ('happy', 'curious', io(seg(t, .4, .7))) if t < eyes else ('laughing', 'surprised', 1 - io(seg(t, eyes + 1.10, eyes + 1.4))); P['blink'] = blink(t, [1.05, 2.45, eyes + 1.05]); q = min(1.1, e) * (1 - io(seg(t, eyes + 1.15, eyes + 1.45)))
        if q > 0: P = bl(P, dict(hL=(-.20, -.14, .22), dL=(-.40, -.15, 1), cL=.02, eL=(-.9, .2, -.7)), q)
        u2 = io(seg(t, eyes + 1.35, eyes + 1.70))      # and shows it to us
        if u2 > 0: P = bl(P, dict(hL=(-.02, -.33, .20 + .03 * math.sin(t * 6)), dL=(.0, -.8, .75), cL=.05), u2)
        return P
    def fn(i, t): T.act(f, t, s_=k); g = seg(t, G0, G1) * .5 + .5 * io(seg(t, G0, G1)); bo = int(t * 8) % 3 if t < G1 or t > eyes else 0; X.shot(i, 'a', (lambda: giant(g, bo)) if g > .02 else None, props=[L_.o], split=False, ground=(.15, .3, 0))
    own_lamp(LAMP[0], X.moving); X.run(fn, AR)
if S == 'nimi':      # on his belly on the floor, as one does homework; then he sits up and shows his name
    stage(48, 1.05, .62, -4.0); X = Film('ep13', OUT, PCT, SAMP, c[1], c[2]); T = X.T; k = 1.05; AT = Vector((.16, .55, .015)); UP = w(1, 'kuusi') - c[1] - .42; P_, wd, ends = text('ОНѲИМЕ'); CW_, CH_ = .74, .34; hh = .60 / wd; n0 = set(bpy.data.objects); CE = grp('lappu', (0, 0, 0)); o_, _ = sheet(CW_, [(0, i * CH_ / 20) for i in range(21)], barkmat('kb', (.7, .35), (.80, .52, .28)), 40, name='card', bend=lambda x, y, z, u, v: (x, y - .035 * (2 * u - 1) ** 2 + .010 * noise.noise(Vector((x * 6, z * 6, 1))), z - CH_ / 2)); q_ = o_.modifiers.new('s', 'SOLIDIFY'); q_.thickness = .012; m = mat('groove', (.045, .018, .007), .95, spec=.1); cy = lambda x: -.035 * (2 * x / CW_) ** 2 - .009; ST = [[(a * hh - .30, .070 - b * hh) for a, b in q] for q in P_]; pa = Path(ST, ends, .9, .03, .09, .07, .10); pa.fit(UP - .10); LT = []
    for q in ST: qq = smooth(q, .02); LT.append(sweep([(a, cy(a), b) for a, b in qq], [.0066] * len(qq), m, n=max(4, len(qq) * 3), seg=8))
    CO = [o for o in bpy.data.objects if o not in n0 and o != CE]; [setattr(o, 'parent', CE) for o in CO]; X.moving += CO; pe, PO = bone(k * 1.15); X.moving += PO; Q_, u_ = pen_axis(-1); tl = Q_ + u_ * .13; note(scratch=pa.on, tada=UP + .30); FW = Vector((-math.sin(RD(52)), -math.cos(RD(52)), 0)); PF = AT + FW * .70 + Vector((0, 0, .030)); MF = Matrix.Translation(PF) @ Matrix.Rotation(RD(-52), 4, 'Z') @ Matrix.Rotation(RD(-80), 4, 'X')
    def cm(t):
        u = io(seg(t, UP + .04, UP + .42)); v = spring(t - UP - .10, .5, 11) if t > UP + .10 else 0; r = math.sin((t - UP) * 5.4) * math.exp(-.35 * (t - UP)); B_ = Matrix.Translation(AT + Vector((0, -.42 * k, .50 * k + .015 * math.sin(t * 4) + .03 * (v - u)))) @ Matrix.Rotation(-.12, 4, 'X') @ Matrix.Rotation(.07 * r * u, 4, 'Y')
        if u <= 0: return MF
        q = MF.to_quaternion().slerp(B_.to_quaternion(), u); return Matrix.Translation(MF.to_translation().lerp(B_.to_translation(), u) + Vector((0, 0, .10 * math.sin(math.pi * u)))) @ q.to_matrix().to_4x4()
    def f(t):
        kk = math.sin(t * 3.6); P = dict(at=tuple(AT), **BELLY); P['turn'], P['yaw'] = RD(-52), RD(-36); P['fL'] = (0, .12 + .05 * kk, .11 + .06 * kk, 1.75); P['fR'] = (0, .12 - .05 * kk, .11 - .06 * kk, 1.75); P['bend'] = .05 * math.sin(t * 2.1); P['twist'] = .06 * math.sin(t * 2.9)      # the heels go up and down
        M_ = cm(t); W3 = lambda a, b, d: Vector(M_ @ Vector((a, cy(a) - d, b))); u = io(seg(t, UP, UP + .40)); v = spring(t - UP, .55, 10) if t > UP else 0
        if u < .35:
            p, l, _ = pa.at(t); z = pa.lazy(t, .16); tip = A3(*W3(p[0], p[1], l)); H = frame(A3(*(FW * .75 + Vector((0, 0, -.30)))), A3(0, 0, -1)); H = rot_to(H @ u_, n_(A3(*(FW * .30 + Vector((0, 0, -1)))) + .8 * A3(p[0] - z[0], 0, 0))) @ H; o = tip - H @ tl * k; P['mitL'] = (o, H); f.pen = (tip, H @ -u_); P['cL'] = .8; P['tR'] = tuple(W3(.33, -.10, .02) - FW * .13 * k + Vector((0, 0, .045))); P['dR'] = None; P['cR'] = .3
        if u > 0:
            g = P.get('mitL'); S_ = dict(SIT, z=0., lie=0., turn=RD(0), yaw=0.); P2 = bl({a: b for a, b in P.items() if a not in ('mitL', 'tR')}, S_, min(1.06, v)); P2['pitch'] = lerp(P['pitch'], .02, u) ; P2['crouch'] = 2.02 * u; r = math.sin((t - UP) * 5.4) * math.exp(-.35 * (t - UP)); P2['bend'] = .07 * r * u; P2['hip'] = .02 * r * u; hL, hR = W3(-.368, -.085, -.034), W3(.368, -.085, -.012); P2['mitL'] = (tuple(Vector(hL) + Vector((-.02, .02, -.085 * k))), frame(A3(.45, -.05, .85), A3(.60, .70, .1))) if u >= .35 else g; P2['mitR'] = (tuple(Vector(hR) + Vector((.02, .02, -.085 * k))), frame(A3(-.45, -.05, .85), A3(-.60, .70, .1))) if u >= .35 else None; P2['cL'] = P2['cR'] = .5; P = P2
            if P['mitR'] is None: P.pop('mitR'); P['tR'] = tuple(W3(.33, -.10, .02) - FW * .13 * k + Vector((0, 0, .045)))
            tp = .25 * math.sin(t * 7); P['fL'] = (P['fL'][0], P['fL'][1], P['fL'][2], P['fL'][3] + tp * u); P['fR'] = (P['fR'][0], P['fR'][1], P['fR'][2], P['fR'][3] - tp * u)
        P['ex'], P['ex2'], P['ek'] = ('happy', 'thinking', .6) if t < UP else ('happy', 'proud', u); P['blink'] = blink(t, [.8, UP + .15, UP + 1.5]); return P
    def fn(i, t):
        T.act(f, t, s_=k); CE.matrix_world = cm(t); [setattr(o, 'hide_render', t < a) for o, (a, b) in zip(LT, pa.on)]; [setattr(o, 'hide_render', t > UP + .10) for o in PO]
        if t <= UP + .10: tip, ax = f.pen; pe.matrix_world = Matrix.Translation(Vector(tip)) @ Vector(ax).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        X.shot(i, 'a', props=[CO, PO], split=False, ground=(.3, .3, 0), lamp=(-1.35, .35, 1.75), wall=1.75)
    X.run(fn, AR)
if S == 'karkaa':      # the line runs away from the letters and becomes somebody
    close(); P0, wd, ends = text('ГДЕ'); sc_ = 1.02 / wd; x0, z0 = -.60, 3.02; X = Film('ep13', OUT, PCT, SAMP, c[4], c[5]); last = P0[-1][-1]; e = (x0 + last[0] * sc_, z0 - last[1] * sc_); M_ = lambda x, z: (x * .60 - .10, 3.075 + (-z - 1.20) * .57)
    F_ = [[(.14, -2.44), (.00, -2.40), (-.13, -2.28), (-.17, -2.13), (-.12, -1.98), (.0, -1.93), (.12, -1.98), (.17, -2.13), (.12, -2.30), (.0, -2.40)], [(-.09, -2.18), (-.03, -2.18)], [(.04, -2.18), (.10, -2.18)], [(.0, -2.16), (.0, -2.06)], [(-.06, -2.02), (.07, -2.015)], [(-.11, -1.95), (-.15, -1.62), (-.13, -1.22), (-.26, -1.21)], [(.11, -1.95), (.14, -1.62), (.12, -1.22), (.25, -1.20)], [(-.13, -1.86), (-.40, -1.78), (-.54, -1.98), (-.53, -2.22)], [(-.66, -2.40), (-.65, -2.22), (-.41, -2.225), (-.40, -2.38)], [(-.53, -2.23), (-.53, -2.42)], [(.13, -1.86), (.40, -1.78), (.54, -1.96), (.54, -2.20)], [(.42, -2.36), (.42, -2.20), (.66, -2.195), (.67, -2.34)], [(.54, -2.20), (.55, -2.40)]]
    ST = [[e, (e[0] + .09, e[1] + .01), (e[0] + .13, e[1] + .12), (e[0] + .10, e[1] + .42), (.40, 3.60), (.22, 3.80), (.06, 3.815)] + [M_(*q) for q in F_[0]]] + [[M_(*q) for q in s_] for s_ in F_[1:]]; pa = Path(ST, (), 2.6, .04, .045, .0, .02); pa.fit(w(4, 'piirtää', True) - c[4] + .10); note(scratch=pa.on); H = Hand(X.T, 1.7, d=(.62, .25, .72), lean=(-.55, .50, .66), arm=(.40, -.30, -.42)); cr = Crumbs(pa, wally, 90, .0065); X.moving += H.parts
    def fn(i, t): tp, l, k = H.set(pa, t, wally); X.shot(i, 'a', lambda: (carve(P0, x0, z0, sc_, 1., .0145), carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, k, .0135) if k > .002 else None, cr.build(t)), props=[H.parts], split=False)
    X.run(fn, AR)
if S == 'novgorod':      # across the wooden street with a lantern
    town(); area((-3.2, -4.5, 4.2), (0, 0, .5), 260, 1.2, (.58, .70, 1)); area((0, 10.5, 5.5), (0, 0, .6), 620, 3.0, (1, .55, .32)); area((2.5, 4.5, 6.), (0, 7, 2.5), 420, 1.5, (1, .66, .44)); world((.07, .10, .22), .7); [haze(y, 12, 3.4, (.86, .50, .40), a, .40) for y, a in ((2.6, .10), (4.6, .18), (6.4, .22))]; cam((0, -4.9, .92), (0, 2.0, 1.62), 27, 2.8, (0, -1.1, .7)); LAMP.append(point((.0, -1.2, .5), 38, (1, .58, .24), .02)); X = Film('ep13', OUT, PCT, SAMP, c[2], w(2, 'opetteli') - .35); T = X.T; k = .80; W_ = Go(lambda t: (lerp(-.62, .42, seg(t, -.15, 1.75)), lerp(-.55, -1.35, seg(t, -.15, 1.75))), 3., k, .28, .11, .035, look=.66); L_ = Lantern(X, 1.); note(step=W_.steps)
    def f(t): P = W_.at(t); ph = P['ph']; c1, s1 = math.cos(P['turn']), math.sin(P['turn']); hx, hy = .20, -.27; L_.hang(P, P['at'], k, (hx * c1 - hy * s1, hx * s1 + hy * c1, .74 + .03 * abs(math.sin(ph))), .20 * math.cos(ph - .5), .10 * math.sin(ph)); P['blink'] = blink(t, [.7]); return clean(P)
    own_lamp(LAMP[0], X.moving, .22); X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', props=[L_.o], split=False, ground=(.12, .20, .035))), AR)
if S in ('peto', 'hevonen', 'kirje', 'oma', 'loppu'):
    bark_world(); cave(82, lamp=(-.95, -1.75, 1.05) if S == 'kirje' else LP, side=130)
if S == 'hevonen':      # a horse with two riders, from the great drawing, and he runs for it
    cam((.05, -5.7, .95), (.05, .6, 1.62), 30, 2.8, (.0, .3, 1.)); X = Film('ep13', OUT, PCT, SAMP, w(5, 'hevosia') - .45, c[6]); T = X.T; k = .84; P_, asp = tuohi_wire(HERE + '/tex/horse.png', (0, 0, 294, 116)); H_ = .92; P_ = [[((x - .5) * H_ * asp, y * H_) for x, y in q] for q in P_]; P_ = [[q[int(j)] for j in np.linspace(0, len(q) - 1, max(2, min(30, len(q) // 9)))] for q in P_]; BE = .46; W_ = Go(lambda t: (lerp(.42, -1.15, seg(t, -.1, 1.25)), lerp(-.62, -.80, seg(t, 0, 1.2))), 3., k, .40, .17, run=1., look=.60, lim=52); note(hoof=[BE * (j + .08) for j in range(4) if BE * j < X.N / FPS - .1], step=W_.steps)
    def f(t): P = W_.at(t); P['ex2'], P['ek'] = 'surprised', 1. - io(seg(t, .45, .7)); P['yaw'] += RD(36) * bump(t, .40, .55); return clean(P)
    def fn(i, t): p = t / BE * math.tau; X.T.act(f, t, s_=k); x = 1.62 - 1.12 * t; z = .17 * max(0, math.sin(p)); rk = .08 * math.cos(p); X.shot(i, 'a', lambda: willow(P_, x, .75, .10 + H_ + z, 1., int(t * 10) % 3, r=.018, warp=lambda a, b: (a, b + rk * a)), split=False, ground=(.15, .3, 0))
    own_lamp(LAMP[0], X.moving); X.run(fn, AR)
if S == 'peto':      # I am a wild beast: down he goes on his bottom, up again, and roars back
    cam((.05, -5.7, .95), (.05, .6, 1.66), 28, 2.8, (.0, .3, 1.)); lantern((-.42, -1.02, 0), .95); X = Film('ep13', OUT, PCT, SAMP, c[6], c[7]); T = X.T; k = .84; A = [q for kk in ('vartalo', 'paa', 'kieli', 'jalat', 'hanta', 'laatikko') for q in PETO[kk]]; s_ = .0225; GX = -.62; LA = .55; K0, K1 = w(6, 'viereen') - c[6], w(6, 'olen') - c[6] - .10; RO = w(6, 'olen') - c[6] + .02; UP = K0 + .15; note(land=LA, scratch=[[K0, K1]], roar=RO, hop=[LA + .42, RO + .62])
    zb = lambda t: 3.1 * max(0, 1 - ((t - .12) / (LA - .12)) ** 2) if t < LA else .10 * max(0, math.sin(math.pi * (t - LA) / .20)) if t < LA + .20 else 0.; sqb = lambda t: imp(t, LA, .13, .3, 20) + (imp(t, RO + .20, .05, .3, 16) if t > RO + .2 else 0)
    FK = [(0, 40, 30), (LA, 40, 34), (LA + .30, 20, 8), (LA + .95, 20, 8), (LA + 1.25, 34, 42), (UP + .1, 38, 44), (UP + .6, 58, 46), (RO + .62, 62, 46), (RO + .92, 0, 0), (9, 0, 0)]; pt = lambda t: key(t, [(0, (-.70, -.60)), (LA + .04, (-.70, -.60)), (LA + .40, (-.84, -.62), outc), (UP + .2, (-.84, -.62)), (UP + .7, (-.80, -.60)), (RO - .02, (-.84, -.60)), (RO + .16, (-.64, -.62), outc), (RO + .60, (-.64, -.62)), (RO + .95, (-.74, -.66)), (9, (-.74, -.66))])
    def f(t):
        P = face(idle(t, 2.), t, FK); P['at'] = (*pt(t), 0); st = spring(t - LA - .06, .55, 13) if t > LA + .06 else 0; st = clamp(st, 0, 1.04) * (1 - io(seg(t, UP, UP + .40)))
        if t < LA + .06: P['crouch'] = .35 * io(seg(t, .15, LA)); P['ex2'], P['ek'] = 'curious', io(seg(t, .05, .2)); P['pitch'] = -.12; P = bl(P, dict(hR=(-.02, -.20, .10), dR=(-.2, -.2, 1), cR=.3), io(seg(t, .1, .4)))
        if st > 0:
            P = bl(P, SIT, st); P['z'] += .16 * max(0, math.sin(math.pi * seg(t, LA + .04, LA + .30))); sh = 1 - io(seg(t, LA + .75, LA + 1.05)); s1 = math.sin(t * 38) * .02; P = bl(P, dict(hL=(-.20, -.14, .22 + s1), hR=(.20, -.14, .22 - s1), dL=(-.4, -.15, 1), dR=(.4, -.15, 1), cL=.02, cR=.02), sh * clamp(st)); P['ex2'], P['ek'] = 'surprised', sh; P['pitch'] = lerp(-.25, .04, 1 - sh); tp = .35 * math.sin(t * 9) * sh; P['fL'] = (*P['fL'][:3], P['fL'][3] + tp); P['fR'] = (*P['fR'][:3], P['fR'][3] - tp)
        if UP < t < RO: a = io(seg(t, UP + .35, UP + .65)) * (1 - io(seg(t, RO - .15, RO))); P = bl(P, dict(hR=(-.04, -.215, .12), dR=(-.25, -.05, 1), cR=.75, eR=(.6, -.3, -.8), hL=(.12, -.19, -.10), dL=(1, -.1, .1), cL=.5), a); P['pitch'] += .10 * a; P['ex2'], P['ek'] = 'thinking', a
        u = spring(t - RO, .45, 13) if t > RO else 0
        if u > 0:      # he is one too: claws, first at the beast, then at us
            g = math.sin((t - RO) * 11) * math.exp(-.5 * (t - RO)); P = bl(P, dict(hL=(-.15, -.24, .15 + .035 * g), hR=(.15, -.24, .15 - .035 * g), dL=(-.12, -.48, .9), dR=(.12, -.48, .9), nL=(0, -1, -.2), nR=(0, -1, -.2), cL=.62, cR=.62, eL=(-1, .2, -.1), eR=(1, .2, -.1)), min(1.1, u)); P['crouch'] = P.get('crouch', 0) + .55 * clamp(u); P['bend'] += .09 * g; P['hip'] += .03 * g; P['pitch'] = .20 * clamp(u) - .10 * io(seg(t, RO + .62, RO + .92)); P['ex2'], P['ek'] = 'laughing', clamp(u); P['sq'] += .03 * abs(g); P['fL'] = (-.05, -.05, P['fL'][2], P['fL'][3]); P['fR'] = (.05, .07, P['fR'][2], P['fR'][3]); P = over(P, legs(jump(t, RO + .50, .18, .30))) if RO + .45 < t < RO + 1.1 else P
        P['blink'] = blink(t, [LA + .85, K0 + .7]); return P
    def fn(i, t):
        T.act(f, t, s_=k); kt = seg(t, K0, K1); z = zb(t)
        def b_():
            if z < 3: willow(A, GX + (.10 * io(seg(t, RO + .10, RO + .30))), .80, .05 + 106 * s_ + z, s_, int(t * 5) % 3 if t > LA + .3 else 0, r=.023, warp=lambda a, b: (a + .02 * math.sin(t * 3) * (b > -1), b * (1 - sqb(t))))
            if kt > 0: carve([[(x - 24, y - 33) for x, y in q] for q in ZVERE], -.70, 3.40, .046, kt, .015)
        X.shot(i, 'a', b_, split=False, ground=(.15, .3, 0))
    own_lamp(LAMP[0], X.moving); X.run(fn, AR)
if S == 'kirje':      # greetings from Onfim to Danilo
    cam((.05, -5.0, .95), (.05, .4, 1.36), 31, 2.8, (.0, -.3, .9)); X = Film('ep13', OUT, PCT, SAMP, c[7], c[8]); T = X.T; k = .84; LT = [text(t) for t in ('ПОКЛОНО', 'ѾНѲИМА', 'КО ДАНИЛѢ')]; LQ = (-.95, -1.75, 1.05)
    DAN = [[(0, -.0), (-.16, .06), (-.21, .22), (-.15, .37), (0, .43), (.15, .37), (.21, .22), (.16, .06), (0, 0)], [(-.09, .16), (-.05, .16)], [(.05, .16), (.09, .16)], [(0, .18), (0, .28)], [(-.07, .33), (.0, .355), (.08, .325)], [(-.12, .42), (-.17, .75), (-.15, 1.18), (-.28, 1.20)], [(.12, .42), (.17, .75), (.15, 1.18), (.28, 1.20)]]
    def ARM(u, s): hx, hy = s * (.46 + .02 * u), .74 - .56 * u; f = .11 if u < .5 else -.12; return [[(s * .15, .52), (s * (.36 + .06 * u), .58 - .12 * u), (hx, hy)]] + [[(hx + dx * .8, hy), (hx + dx * 1.1, hy + f)] for dx in (-.075, -.025, .025, .075)] + [[(hx - .07, hy), (hx + .07, hy)]]
    n0 = set(bpy.data.objects); CE = grp('kirje', (0, 0, 0)); o_, _ = sheet(.74, [(0, i * .02) for i in range(24)], barkmat('kb', (.7, .5), (.80, .52, .28)), 30, name='card', bend=lambda x, y, z, u, v: (x, y - .16 * (2 * u - 1) ** 2 * .35 + .012 * noise.noise(Vector((x * 6, z * 6, 1))), z - .23)); q_ = o_.modifiers.new('s', 'SOLIDIFY'); q_.thickness = .012; m = mat('groove', (.045, .018, .007), .95, spec=.1); cy = lambda x: -.056 * (x / .37) ** 2 - .010
    for r, (P_, wd, _) in enumerate(LT): kk = min(.56 / wd, .108); [sweep([((a * kk - wd * kk / 2), cy(a * kk - wd * kk / 2), .165 - r * .135 - b * kk) for a, b in smooth(q, .3)], [.0062] * len(smooth(q, .3)), m, n=max(4, len(q) * 6), seg=8) for q in P_]
    CO = [o for o in bpy.data.objects if o not in n0 and o != CE]; [setattr(o, 'parent', CE) for o in CO]; X.moving += CO; GO = w(7, 'kaverille') - c[7] - .30; GV = GO + .72; J0 = w(7, 'danilolle') - c[7] - .05; note(step=[GO + .1, GO + .35], give=GV, hop=[J0 + .42, J0 + .98])
    pt = lambda t: key(t, [(0, (-.50, -.52)), (GO, (-.50, -.52)), (GO + .66, (-.10, -.50)), (GV + .30, (-.10, -.50)), (GV + .70, (-.30, -.52)), (9, (-.30, -.52))]); FK = [(0, 0, 0), (GO - .16, 0, 0), (GO + .20, 66, 46), (GV + .28, 66, 46), (J0 - .10, 34, 26), (J0 + .30, 14, 0), (9, 14, 0)]; ft = Feet(lambda t: pt(t)[0], X.N / FPS + 1, k, .05, .15, .07, by=lambda t: pt(t)[1])
    def cpos(t):      # where the letter is
        x, y = pt(t); q_ = 1 - io(seg(t, GO - .20, GO + .12)); s1 = math.sin(t * 5.2) * q_; A_ = Vector((x + .045 * s1, y - .335, .50 + .012 * math.sin(t * 2.8) + .035 * abs(s1))); B_ = Vector((x + .60, y - .10, .56 + .02 * abs(math.sin((t - GO) * 9)))); u = io(seg(t, GO - .12, GO + .26)); p = A_.lerp(B_, u); v = ioc(seg(t, GV - .04, GV + .20)); return p.lerp(Vector((.60, -.44, .60)), v) + Vector((0, 0, jz(t) if v >= 1 else 0)), u, v, s1
    jz = lambda t: .15 * max(0, math.sin(math.pi * (t - J0) / .42)) if J0 < t < J0 + .42 else .11 * max(0, math.sin(math.pi * (t - J0 - .50) / .36)) if J0 + .50 < t < J0 + .86 else 0.
    def f(t):
        P = face(idle(t, 2.), t, FK); fe = ft.at(t); bob = fe.pop('bob'); P['at'] = (*pt(t), 0); f0 = {q: P.get(q) for q in ('fL', 'fR')}; P.update(feetin(fe, P['turn'])); P['z'] += .02 * bob; p, u, v, s1 = cpos(t); al = 1 - io(seg(t, GV, GV + .16)); q_ = 1 - io(seg(t, GO - .20, GO + .05))
        P['hip'] += .040 * s1; P['bend'] += .07 * s1; P['sq'] += .025 * abs(s1); P['z'] += .03 * abs(s1); P['pitch'] += .14 * u * al
        if q_ > .02: P['fL'] = (P['fL'][0], P['fL'][1], P['fL'][2] + .05 * max(0, s1), .4 * max(0, s1)); P['fR'] = (P['fR'][0], P['fR'][1], P['fR'][2] + .05 * max(0, -s1), .4 * max(0, -s1))
        if al > .45:      # by both edges; when he turns, by the near one
            c_, sn = math.cos(.07 * s1), math.sin(.07 * s1); L0 = p + Vector((-.335 * c_, -.075, -.085 + .335 * sn)); R0 = p + Vector((.335 * c_, -.075, -.085 - .335 * sn)); L1 = p + Vector((-.33, -.080, -.14)); R1 = p + Vector((-.33, .035, .10)); P['mitL'] = (tuple(L0.lerp(L1, u)), frame(A3(*mixp((.62, .10, .70), (.95, .05, .25), u)), A3(*mixp((.45, .85, .1), (.15, .95, .1), u)))); P['mitR'] = (tuple(R0.lerp(R1, u)), frame(A3(*mixp((-.62, .10, .70), (.95, -.05, .25), u)), A3(*mixp((-.45, .85, .1), (.1, -.95, .1), u)))); P['cL'] = P['cR'] = .55
        else:
            j = spring(t - GV - .10, .5, 12); P = bl(P, dict(hL=(.02, -.22, .03), hR=(-.02, -.22, .03), dL=(.35, -.5, .8), dR=(-.35, -.5, .8), cL=.35, cR=.35), min(1.05, j))      # hands together, waiting: does he like it?
            if t > J0: j = spring(t - J0, .45, 13); s2 = math.sin((t - J0) * 16); P = bl(P, dict(hL=(-.215 - .03 * s2, -.10, .25), hR=(.215 - .03 * s2, -.10, .25), dL=(-.2 - .3 * s2, -.1, 1), dR=(.2 - .3 * s2, -.1, 1), cL=.05, cR=.05), min(1.1, j)); P = over(P, legs(jump(t, J0 - .04, .22, .40))) if t < J0 + .52 else over(P, legs(jump(t, J0 + .48, .16, .34))); P['ex2'], P['ek'] = 'laughing', clamp(j)
        P['ex2'] = P.get('ex2') or 'proud'; P['ek'] = P.get('ek') or .8 * io(seg(t, .1, .4)); P['blink'] = blink(t, [.95, GV + .1]); return P
    def fn(i, t):
        T.act(f, t, s_=k); p, u, v, s1 = cpos(t); CE.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(-.10, 4, 'X') @ Matrix.Rotation(.04 * math.sin(t * 3.1) - .02 + .10 * v + .07 * s1, 4, 'Y'); joy = clamp(io(seg(t, J0 - .08, J0 + .08))) if t > GV else -.25 * 0 + .0; near = .30 * io(seg(t, GO + .2, GV)) * (1 - joy); hop = jz(t); wv = .03 * math.sin(t * 4.2)
        X.shot(i, 'a', lambda: willow(DAN + ARM(max(near + wv, joy), -1) + ARM(max(.5 * near, joy) if v < 1 else max(.05, 0.), 1) if v < 1 else DAN + ARM(max(near, joy), -1) + ARM(joy, 1), .64, -.05, 1.28 + hop, 1.02, int(t * 6) % 3 if hop else int(t * 3) % 2, r=.021), props=[CO], split=False, lamp=LQ, wall=1.75)
    own_lamp(LAMP[0], X.moving); X.run(fn, AR)
if S == 'maa':      # down in the wet ground, layer on layer
    cam((0, -5.6, 1.5), (0, 0, 1.30), 31, 5., (0, -.5, 1.)); area((-2.6, -4.2, 4.6), (0, 0, 1.6), 260, 1., (1, .86, .70)); area((3, -4, 1.0), (0, 0, .6), 70, 1.6, (.60, .74, 1)); world((.30, .36, .50), .40); backdrop([(.0, (1., .80, .56)), (.30, (.98, .78, .58)), (.45, (.62, .70, .80)), (.75, (.22, .40, .70))], 3.6, 14, 9, -1.5, .95); X = Film('ep13', OUT, PCT, SAMP, c[8], c[9]); T = X.T; k = .72
    COL = [(.120, .058, .030), (.058, .044, .038), (.190, .105, .050), (.090, .082, .080), (.140, .078, .040), (.050, .036, .030), (.150, .090, .050), (.075, .062, .055)]; HGT = [.42, .34, .36, .32, .34, .36, .40, .44]
    def layer(i, z):
        random.seed(20 + i); m = mat('maa%d' % i, COL[i], .38 if i % 2 else .55, coat=.35 if i % 2 else .1, bumps=(('thumb', 3.5, .8, .05), ('noise', 14, .6, .02), ('noise', 60, .4, .004)), vary=.35, vscale=4); h = HGT[i]; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=90, y_segments=14, size=.5)
        for v in bm.verts: x, t = v.co.x * 3.6, v.co.y + .5; bump_ = .035 * noise.noise(Vector((x * 1.4, i * 3.7, 5))); v.co = (x, -.50 - .035 * math.sin(math.pi * t) ** .5 - .045 * noise.noise(Vector((x * 2.5, t * 2 + i, 1))), z + t * h + (bump_ if t > .02 else 0))
        me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); O = [mkob('l', me, m), box(m, (0, .0, z + h * .5), (3.6, .98, h * .96), .02)]; st = mat('kivi', (.30, .28, .26), .6, bumps=(('noise', 9, .5, .02),), vary=.3); lg = mat('log', (.20, .105, .050), .75, bumps=(('noise', 18, .7, .010),), vary=.5)
        if i in (1, 3, 5): O += [cyl(lg, (-1.75 + q * .185, -.70, z + h - .045), (-1.75 + q * .185, .3, z + h - .045), .075, 24, .006) for q in range(20)]      # the old street, under the next one
        else: O += [ball(random.uniform(.03, .075), (random.uniform(-1.5, 1.5), -.60, z + h * random.uniform(.25, .75)), st, (1.3, .7, .9), lump=.012, seg=32) for _ in range(5)]
        return O
    layer(0, 0.); layer(5, -.36); layer(6, -.76); layer(7, -1.20); m_ = barkmat('sb', (.8, .5), (.80, .50, .26)); z_ = HGT[0] - .02; o, _ = sheet(.86, [(0, i * .01) for i in range(90)], m_, 24, name='roll', bend=lambda x, y, zz, u, v: (x, -.60 - (.060 + .055 * v) * math.cos(v * 10.5), z_ + .115 + (.060 + .055 * v) * math.sin(v * 10.5))); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .008
    T0 = [w(8, 'hautautuivat') - c[8] + .25 + .80 * j for j in range(4)]; ZS = [HGT[0]]; LY = []
    for j in range(4): LY.append(layer(j + 1, ZS[-1])); X.moving += LY[-1]; ZS.append(ZS[-1] + HGT[j + 1])
    note(slap=T0, hop=[a + .16 for a in T0])
    e_ = T0[-1] + .50; FK = [(0, -62, -44), (T0[0] - .62, -62, -44), (T0[0] - .32, -6, 0)] + [q for j, a in enumerate(T0) for q in ((a - .28, (-34, 34)[j % 2], (-24, 24)[j % 2]), (a + .10, (-34, 34)[j % 2], (-24, 24)[j % 2]))] + [(e_ - .05, 20, 10), (e_ + .3, -16, 0), (e_ + .95, -16, 0), (e_ + 1.25, -30, -34), (9, -30, -34)]
    def f(t):
        P = idle(t, 3.); b = ZS[0]; x = .56
        for j, a in enumerate(T0):
            u = seg(t, a - .20, a + .16); b += (ZS[j + 1] - ZS[j]) * ioc(u)
            if a - .30 < t < a + .50: P = over({q_: v for q_, v in P.items() if q_ not in ('hL', 'hR')}, jump(t, a - .26, .30, .36))
        for j, a in enumerate(T0): x += (-.26 if j % 2 == 0 else .26) * io(seg(t, a - .18, a + .14))
        P = face(P, t, FK); y = lerp(-.15, -.44, io(seg(t, e_ - .10, e_ + .22))); P['at'] = (x, y, b + .02); kn = 1 - io(seg(t, T0[0] - .66, T0[0] - .36))
        if kn > 0: pat = sum(bump(t, a, .22) for a in (.35, .65, .95)); P = bl(P, dict(KNEEL, hL=(.02, -.26, -.05 - .10 * pat), dL=(.1, -.75, -.55 - .2 * pat), nL=(0, -.2, -1), cL=.12, hR=(.06, -.19, -.17), dR=(-.3, -.8, -.4), cR=.35, pitch=.20 + .06 * pat), kn)      # the scroll goes to sleep
        v = spring(t - e_, .55, 12) if t > e_ else 0
        if v > 0: s1 = math.sin((t - e_) * 6.2); P['z'] += .09 * max(0, math.sin(math.pi * seg(t, e_ - .02, e_ + .20))); P = bl(P, DANGLE, min(1.03, v)); P['fL'] = (-.02, -.24 - .06 * s1, -.18 + .05 * s1, .15 - .5 * s1); P['fR'] = (.02, -.24 + .06 * s1, -.18 - .05 * s1, .15 + .5 * s1); P['bend'] = .05 * s1 * .6; P['pitch'] = -.05
        P['ex'], P['ex2'], P['ek'] = ('happy', 'curious', .8 * kn) if t < T0[0] - .35 else ('laughing', 'proud', clamp(v)); P['blink'] = blink(t, [.85, e_ + .6]); return P
    SL = [X.still] if 0 else None
    def fn(i, t):
        T.act(f, t, s_=k); n = sum(t > a + .05 for a in T0)
        for j, (O, a) in enumerate(zip(LY, T0)):
            u = seg(t, a - .30, a); dx = (3.7 * (1 - inc(u) * .0 - ioc(u))) * (1 if j % 2 == 0 else -1); vis = t > a - .30
            for o in O:
                if 'x0' not in o: o['x0'] = o.location.x
                o.location.x = o['x0'] + (dx if t < a else 0.); o.hide_render = not vis
        done = [O for O, a in zip(LY, T0) if t > a + .05]; keep = X.moving; key_ = 'n%d' % n; X.moving = [o for o in keep if not any(o in O for O in done)]
        if n: [setattr(o, 'hide_render', False) for O in done for o in O]
        X.shot(i, key_, props=[O for O, a in zip(LY, T0) if a - .30 < t <= a + .05], split=False, ground=(.25, .1, P_top(t))); X.moving = keep
    P_top = lambda t: ZS[0] + sum((ZS[j + 1] - ZS[j]) * (t > a) for j, a in enumerate(T0)); X.run(fn, AR)
if S in ('oma', 'loppu'):      # his own face, with a very long pen
    cam((.05, -5.7, .95), (.05, .6, 1.70), 28, 2.8, (.0, .3, 1.)); TF = []
    for q_ in ('eyeL', 'eyeR', 'mouthInner', 'mouthOuter'): P_ = [((a - FCX) / FW * 1.12, (b - FCY) / FW * 1.12) for a, b in zip(F[q_][0::2], F[q_][1::2])][::3]; TF.append(P_ + [P_[0]])
    giant(1., 0, 1.75, (-.66, 1.05)); s_ = .0118; willow([q for kk in ('vartalo', 'paa', 'jalat', 'hanta', 'laatikko', 'kieli') for q in PETO[kk]], .30, 1.0, .05 + 106 * s_, s_, 0, r=.016); lantern((-.46, -.86, 0), .95); X = Film('ep13', OUT, PCT, SAMP, c[9] if S == 'oma' else Q.end, Q.end if S == 'oma' else Q.total); T = X.T; k = .86; at = (.04, -.62, 0); ST = [[(a + .02, 3.14 - b) for a, b in q] for q in TF]
    if S == 'oma':
        pa = Path(ST, (), 2.2, .06, .10, .05, .30); pa.fit(w(9, 'kuka') - c[9] + .05); note(scratch=pa.on, tada=pa.T + .12); m = mat('pole', (.72, .46, .20), .55, bumps=(('noise', 16, .4, .006),), vary=.3); bo = mat('bone', (.80, .70, .52), .38, sss=.2); LL = 3.35; PO = [cyl(m, (0, 0, -.45), (0, 0, LL - .16), .020, 24, .003), cyl(bo, (0, 0, LL - .16), (0, 0, LL), .020, 24, 0, r2=.004), torus(.021, .008, (0, 0, LL - .17), mat('tape', (.5, .1, .06), .7))]; pe = grp('stang', (0, 0, 0)); [setattr(o, 'parent', pe) for o in PO]; X.moving += PO; cr = Crumbs(pa, wally, 60, .009); E0 = pa.T + .10
        HM, SH = E0 + 1.02, E0 + 2.15; FK = [(0, -118, -54), (1.05, -118, -54), (1.20, -96, -14), (1.55, -96, -14), (1.75, -118, -54), (E0, -118, -54), (E0 + .34, 0, 0), (HM, 0, 0), (HM + .3, 16, 10), (SH, 16, 14), (SH + .3, 4, 0), (9, 4, 0)]
        def f(t):
            b, l, kk = pa.at(t); z2 = pa.lazy(t, .16); dx, dz = z2[0] - .02, z2[1] - 3.14; tip = Vector((b[0], wally(b[0], b[1]) - l, b[1])); e = io(seg(t, E0, E0 + .35)); q = 1 - e; P = face(idle(t, 1.), t, FK); P['at'] = (at[0] + .10 * dx * q, at[1], at[2]); T_ = P['turn']; fw = Vector((math.sin(T_), -math.cos(T_), 0)); G = Vector(at) + (fw * .25 + Vector((-.22 * dx, 0, .80 - .22 * dz))) * k; d = (tip - G).normalized(); G2 = tip - d * LL
            P['hip'] += (.10 * dx) * q; P['bend'] += (.16 * dx) * q; P['twist'] += .30 * dx * q; P['crouch'] = max(0, .20 - .9 * dz) * q; P['sq'] += .07 * clamp(dz / .3) * q; P['pitch'] = (-.12 + .25 * dz) * q; P['z'] += .04 * clamp(dz * 3) * q; P['fL'] = (*P['fL'][:3], P['fL'][3] + .5 * clamp(dz * 3) * q) if 'fL' in P else (-.02, .04, 0, .5 * clamp(dz * 3) * q); P['fR'] = (*P['fR'][:3], P['fR'][3] + .5 * clamp(dz * 3) * q) if 'fR' in P else (.02, -.05, 0, .5 * clamp(dz * 3) * q)
            sit = spring(t - HM, .55, 11) if t > HM else 0; jz_ = legs(jump(t, E0 + .30, .20, .40)); hold = Vector(at) + Vector((.33, -.14, .62 - .16 * clamp(sit))) * k; dd = Vector((.05, .03, 1)); G2 = G2.lerp(hold, e); dn = d.lerp(dd.normalized(), e).normalized(); up = Vector((0, 0, jz_['z'] * k * .6 if e > .4 else 0)); pe.matrix_world = Matrix.Translation(G2 + up) @ dn.to_track_quat('Z', 'Y').to_matrix().to_4x4(); P['gripR'] = (tuple(G2 + up), tuple(dn))
            if e < .4: P['gripL'] = (tuple(G2 - dn * .27 * k), tuple(dn))
            else:
                v = spring(t - E0 - .12, .5, 12); P = bl(P, dict(hL=(-.215, -.09, .26 + .015 * math.sin(t * 7)), dL=(-.25, -.1, 1), cL=.05, eL=(-.9, .3, -.8)), v); P = over(P, jz_)
            if sit > 0:      # who looks at them in hundreds of years? he sits down and wonders, and does not know
                S_ = {a: b for a, b in SIT.items() if a not in ('hL', 'hR', 'dL', 'dR')}; P['z'] += .10 * max(0, math.sin(math.pi * seg(t, HM - .02, HM + .22))); P = bl(P, S_, min(1.04, sit)); hm = io(seg(t, HM + .10, HM + .36)) * (1 - io(seg(t, SH - .10, SH + .06))); r_ = math.sin(t * 9); P = bl(P, dict(hL=(.045 + .008 * r_, -.215, .115), dL=(.25, -.05, 1), cL=.75, eL=(-.5, -.4, -.8)), hm); P['bend'] -= .08 * hm; tp = .22 * math.sin(t * 6); P['fL'] = (*P['fL'][:3], P['fL'][3] + tp); P['fR'] = (*P['fR'][:3], P['fR'][3] - tp)
                sh = spring(t - SH, .5, 12) if t > SH else 0
                if sh > 0: P = bl(P, dict(hL=(-.255, -.12, .02 + .03 * math.sin((t - SH) * 5)), dL=(-.78, -.45, .42), nL=(0, -.45, 1), cL=.08, eL=(-.75, .55, -.45)), min(1.1, sh)); P['bend'] += .07 * math.sin((t - SH) * 3.5)
            P['ex'], P['ex2'], P['ek'] = ('happy', 'thinking', .7 * io(seg(t, .2, .5))) if t < E0 else ('happy', 'laughing', io(seg(t, E0 + .15, E0 + .35)) * (1 - io(seg(t, HM - .1, HM + .1)))) if t < HM + .1 else ('happy', 'thinking' if t < SH else 'curious', clamp(sit)); P['blink'] = blink(t, [1.25, HM + .5, SH + .55]); return P
        def fn(i, t): T.act(f, t, s_=k); kk = pa.at(t)[2]; X.shot(i, 'a', lambda: (carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, kk, .019) if kk > .002 else None, cr.build(t)), props=[PO], split=False, lamp=LP, wall=1.75)
    else:
        carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, 1., .019); note(hop=1.86)
        def f(t):
            s1 = math.sin(t * 6.5); P = bl(idle(t, 1.), SIT, 1.); P['at'] = at; P = over({a: v for a, v in P.items() if a not in (('hR', 'dR', 'eR', 'cR') if .1 < t < 9 else ())}, wave(t, .10, 1.40)) if t < 1.75 else P; P['fL'] = (*SIT['fL'][:3], -1.05 + .28 * s1); P['fR'] = (*SIT['fR'][:3], -1.05 - .28 * s1); v = io(seg(t, 1.60, 1.80))      # and with both
            if v > 0: w_ = math.sin((t - 1.6) * 12); j = spring(t - 1.62, .45, 13); P = bl(P, dict(hL=(-.225 - .04 * w_, -.10, .25), hR=(.225 - .04 * w_, -.10, .25), dL=(-.2 - .35 * w_, -.1, 1), dR=(.2 - .35 * w_, -.1, 1), cL=.03, cR=.03, eL=(-.9, .35, -.8), eR=(.9, .35, -.8)), min(1.08, j)); P['bend'] = -.05 * w_; P['z'] += .05 * max(0, math.sin(math.pi * seg(t, 1.60, 1.85)))
            P['ex'], P['ex2'], P['ek'] = 'happy', 'laughing', v; P['blink'] = blink(t, [.85, 2.5]); return P
        fn = lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', split=False, lamp=LP, wall=1.75))
    own_lamp(LAMP[0], X.moving); X.run(fn, AR)
