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
if S == 'kirjaimet':      # letters as tall as himself
    stage(40, 1.0, .88); t0 = w(2, 'opetteli') - .35; X = Film('ep13', OUT, PCT, SAMP, t0, c[3]); T = X.T; hh = .84; zt = 1.26; ST = strokes(G['А'][1], -.80, zt, hh * .62) if 0 else [[(-.80 + a * .56, zt - b * hh) for a, b in q] for q in G['А'][1]] + [[(-.19 + a * .68, zt - b * hh) for a, b in q] for q in G['Б'][1]]; pa = Path(ST, {2}, 2.0, .07, .16, .16, .25); pa.fit(w(2, 'koivun') - t0)
    json.dump(dict(scratch=pa.on), open(OUT + '/cues.json', 'w')); s_ = Scribe(T, pa, wally); X.moving += s_.parts; cr = Crumbs(pa, wally, 60, .006); E0 = pa.T + .05; bx = lambda t: s_.body(t) + .16 * io(seg(t, E0 - .1, E0 + .55)); ft = Feet(bx, X.N / FPS + 1)
    def f(t):
        P = s_.pose(t); fe = ft.at(t); bob = fe.pop('bob'); P['at'] = (bx(t), s_.y, 0); P['z'] += .018 * bob; tp = P.pop('tip'); [fe.__setitem__(q, (fe[q][0], fe[q][1], fe[q][2], max(fe[q][3], tp))) for q in ('fL', 'fR')]; P.update(fe); P['sq'] *= 1 + .012 * math.sin(t * 2.6)
        k = io(seg(t, E0, E0 + .30))      # done: a step back, and look at that
        if k > 0:
            o, H = P['mitL']; a, b = A3(*o), A3(bx(t) - .40, .98, .92 + .02 * math.sin(t * 5)); P['mitL'] = (a + (b - a) * k + A3(0, -.10, .05) * math.sin(math.pi * k), rot_to(H @ A3(0, 0, 1), n_(H @ A3(0, 0, 1) * (1 - k) + A3(-.5, -.35, .8) * k)) @ H); P['twist'] *= 1 - .7 * k; h2 = A3(.02, -.05, -.22); P['hR'] = tuple(A3(*P['hR']) * (1 - k) + h2 * k); P['dR'] = (-.8, -.3, -.4) if k > .5 else None; P['eR'] = (1, .15, 0) if k > .5 else None; P['sq'] += .05 * imp(t, E0 + .30, 1., .3, 12); P['bend'] += .05 * k
        P['ex'], P['ex2'], P['ek'] = 'happy', 'proud', k; ek = io(seg(t, .3, .6)) * (1 - io(seg(t, E0 - .1, E0 + .1)))
        if k <= 0: P['ex2'], P['ek'] = 'curious', .75 * ek
        P['blink'] = blink(t, [.9, 2.6, E0 + .9]); return P
    def fn(i, t):
        T.act(f, t); o, H = s_.T.w['L']
        if t > E0: s_.pen.matrix_world = Matrix.Translation(Vector(o + H @ s_.tl * s_.k)) @ Vector(H @ -s_.u).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        k = pa.at(t)[2]
        def b_(): carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, k, .0165) if k > .002 else None; cr.build(t)
        X.shot(i, 'a', b_, props=[s_.parts], split=False, ground=(.3, .3, 0), lamp=(-1.35, .35, 1.75), wall=1.75)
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
if S == 'jatti':      # the giant draws itself, and he has to step back
    bark_world(); cave(82); cam((.05, -5.7, .95), (.05, .6, 1.80), 28, 2.8, (.0, .3, 1.)); X = Film('ep13', OUT, PCT, SAMP, 0, c[1]); T = X.T; k = .80; G0, G1 = .30, 3.05; eyes = w(0, 'noin') + .02; L_ = Lantern(X, 1.05); note(grow=[G0, G1], eyes=eyes, hop=eyes + .02 + .06 + .36)
    pt = lambda t: key(t, [(0, (-.56, -.62)), (1.30, (-.56, -.62)), (1.95, (-.66, -.56)), (2.9, (-.66, -.56))]); W_ = Walk(pt, X.N / FPS + 1, k, .16, .06)
    def f(t):
        P = W_.at(t); P['turn'] = 0; u = io(seg(t, .4, 2.6)); e = spring(t - eyes, .45, 13) if t > eyes else 0; P['bend'] -= .05 * u * (1 - clamp(e)); P['pitch'] = -.05 * u - .05 * bump(t, eyes, .3); P['hip'] -= .015 * u; P = over(P, legs(jump(t, eyes - .06, .20, .36))); h = (.265 + .01 * wob(t, 3), -.17, .60 + .40 * u + .02 * math.sin(t * 2.1)); L_.hang(P, P['at'], k, h, .10 * math.sin(t * 4.6) * math.exp(-.25 * t) + .22 * math.exp(-3 * max(0, t - eyes)) * math.sin(14 * max(0, t - eyes)) + .05 * math.sin(t * 2.3), .04 * math.sin(t * 3.1))
        P['ex'], P['ex2'], P['ek'] = ('happy', 'curious', io(seg(t, .5, .8))) if t < eyes else ('laughing', 'surprised', 1 - io(seg(t, eyes + 1.15, eyes + 1.45))); P['blink'] = blink(t, [1.05, 2.55, eyes + 1.10]); cz = clamp(e) * (1 - io(seg(t, eyes + 1.2, eyes + 1.45)))
        if e > 0: P = bl(P, dict(hL=(-.20, -.14, .20), dL=(-.40, -.15, 1), cL=.02, eL=(-.9, .2, -.7)), min(1.1, e) * (1 - io(seg(t, eyes + 1.2, eyes + 1.45))))
        u2 = io(seg(t, eyes + 1.35, eyes + 1.65))      # and shows it to us
        if u2 > 0: P = bl(P, dict(hL=(.02, -.21, -.05 + .02 * math.sin(t * 6)), dL=(.9, -.15, .55), cL=.05), u2); P['nL'] = (.2, -.5, .85); P['twist'] += -.15 * u2
        return clean(P)
    def fn(i, t):
        T.act(f, t, s_=k); g = ioc(seg(t, G0, G1)) if 0 else seg(t, G0, G1) * .5 + .5 * io(seg(t, G0, G1)); bo = int(t * 8) % 3 if t < G1 or t > eyes else 0; X.shot(i, 'a', (lambda: giant(g, bo)) if g > .02 else None, props=[L_.o], split=False, ground=(.15, .3, 0))
    own_lamp(LAMP[0], X.moving); X.run(fn, AR)
if S == 'nimi':      # his name, letter by letter
    stage(40, 1.0, .88); X = Film('ep13', OUT, PCT, SAMP, c[1], c[2]); T = X.T; P_, wd, ends = text('ОНѲИМЕ'); hh = .96 / wd; ST = strokes(P_, -.80, 1.18, hh); pa = Path(ST, ends, 1.5, .05, .10, .07, .15); pa.fit(w(1, 'kuusi') - c[1] - .05); E0 = pa.T + .04; note(scratch=pa.on, tada=E0 + .1); s_ = Scribe(T, pa, wally); X.moving += s_.parts; cr = Crumbs(pa, wally, 46, .005); bx = lambda t: s_.body(t) + .06 * io(seg(t, E0 - .1, E0 + .5)); ft = Feet(bx, X.N / FPS + 1, dur=.15); J0 = w(1, 'seitsemän') - c[1] + .05
    def f(t):
        P = s_.pose(t); fe = ft.at(t); bob = fe.pop('bob'); P['at'] = (bx(t), s_.y, 0); P['z'] += .022 * bob; P['sq'] *= 1 + .02 * bob; P.pop('tip'); P.update(fe); k = io(seg(t, E0, E0 + .28)); P['bend'] += .03 * math.sin(t * 5.5) * (1 - k)
        if k > 0:      # ta-da
            o, H = P['mitL']; v = spring(t - E0, .5, 12); a, b = A3(*o), A3(bx(t) - .40, .98, .86 + .015 * math.sin(t * 5)); P['mitL'] = (a + (b - a) * v + A3(0, -.10, .05) * math.sin(math.pi * clamp(v)), rot_to(H @ A3(0, 0, 1), n_(H @ A3(0, 0, 1) * (1 - k) + A3(-.6, -.35, .7) * k)) @ H); P['twist'] *= 1 - .7 * k; P['hR'] = tuple(A3(*P['hR']) * (1 - k) + A3(.24, -.12, .02) * k); P['dR'] = (.85, -.4, .4); P['nR'] = (0, -.45, 1); P['cR'] = .08; P['bend'] += .06 * k; j = legs(jump(t, J0, .17, .34)); z_ = j['z'] * s_.k; P = over(P, j); P['mitL'] = (P['mitL'][0] + A3(0, 0, z_), P['mitL'][1])
        a = io(seg(t, .2, .5)) * (1 - k); P['ex'], P['ex2'], P['ek'] = ('happy', 'thinking', .7 * a) if t < E0 else ('happy', 'laughing', io(seg(t, J0 - .1, J0 + .1))); P['blink'] = blink(t, [1.2, E0 + .55]); return P
    def fn(i, t):
        T.act(f, t); o, H = T.w['L']
        if t > E0: s_.pen.matrix_world = Matrix.Translation(Vector(o + H @ s_.tl * s_.k)) @ Vector(H @ -s_.u).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        k = pa.at(t)[2]; X.shot(i, 'a', lambda: (carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, k, .0115) if k > .002 else None, cr.build(t)), props=[s_.parts], split=False, ground=(.3, .3, 0), lamp=(-1.35, .35, 1.75), wall=1.75)
    X.run(fn, AR)
if S == 'karkaa':      # the line runs away from the letters and becomes somebody
    close(); P0, wd, ends = text('ГДЕ'); sc_ = 1.02 / wd; x0, z0 = -.60, 3.02; X = Film('ep13', OUT, PCT, SAMP, c[4], c[5]); last = P0[-1][-1]; e = (x0 + last[0] * sc_, z0 - last[1] * sc_); M_ = lambda x, z: (x * .60 - .10, 3.075 + (-z - 1.20) * .57)
    F_ = [[(.14, -2.44), (.00, -2.40), (-.13, -2.28), (-.17, -2.13), (-.12, -1.98), (.0, -1.93), (.12, -1.98), (.17, -2.13), (.12, -2.30), (.0, -2.40)], [(-.09, -2.18), (-.03, -2.18)], [(.04, -2.18), (.10, -2.18)], [(.0, -2.16), (.0, -2.06)], [(-.06, -2.02), (.07, -2.015)], [(-.11, -1.95), (-.15, -1.62), (-.13, -1.22), (-.26, -1.21)], [(.11, -1.95), (.14, -1.62), (.12, -1.22), (.25, -1.20)], [(-.13, -1.86), (-.40, -1.78), (-.54, -1.98), (-.53, -2.22)], [(-.66, -2.40), (-.65, -2.22), (-.41, -2.225), (-.40, -2.38)], [(-.53, -2.23), (-.53, -2.42)], [(.13, -1.86), (.40, -1.78), (.54, -1.96), (.54, -2.20)], [(.42, -2.36), (.42, -2.20), (.66, -2.195), (.67, -2.34)], [(.54, -2.20), (.55, -2.40)]]
    ST = [[e, (e[0] + .09, e[1] + .01), (e[0] + .13, e[1] + .12), (e[0] + .10, e[1] + .42), (.40, 3.60), (.22, 3.80), (.06, 3.815)] + [M_(*q) for q in F_[0]]] + [[M_(*q) for q in s_] for s_ in F_[1:]]; pa = Path(ST, (), 2.6, .04, .045, .0, .02); pa.fit(w(4, 'piirtää', True) - c[4] + .10); note(scratch=pa.on); H = Hand(X.T, 1.7, d=(.62, .25, .72), lean=(-.55, .50, .66), arm=(.40, -.30, -.42)); cr = Crumbs(pa, wally, 90, .0065); X.moving += H.parts
    def fn(i, t): tp, l, k = H.set(pa, t, wally); X.shot(i, 'a', lambda: (carve(P0, x0, z0, sc_, 1., .0145), carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, k, .0135) if k > .002 else None, cr.build(t)), props=[H.parts], split=False)
    X.run(fn, AR)
if S == 'novgorod':      # up the wooden street with a lantern
    town(); area((-3.2, -4.5, 4.2), (0, 0, .5), 260, 1.2, (.58, .70, 1)); area((0, 10.5, 5.5), (0, 0, .6), 620, 3.0, (1, .55, .32)); area((2.5, 4.5, 6.), (0, 7, 2.5), 420, 1.5, (1, .66, .44)); world((.07, .10, .22), .7); [haze(y, 12, 3.4, (.86, .50, .40), a, .40) for y, a in ((2.6, .10), (4.6, .18), (6.4, .22))]; cam((0, -4.9, .92), (0, 2.0, 1.62), 27, 2.8, (0, -1.1, .7)); LAMP.append(point((.0, -1.2, .5), 38, (1, .58, .24), .02)); X = Film('ep13', OUT, PCT, SAMP, c[2], w(2, 'opetteli') - .35); T = X.T; k = .76; W_ = Walk(lambda t: (-.10 + .03 * math.sin(t * 2), lerp(-.15, -1.35, seg(t, -.2, 1.9))), 3., k, .24, .10, .035); L_ = Lantern(X, 1.); note(step=W_.steps)
    def f(t): P = W_.at(t); P['turn'] = 0; ph = P['ph']; L_.hang(P, P['at'], k, (.30, -.20, .72 + .03 * abs(math.sin(ph))), .16 * math.cos(ph - .5), .10 * math.sin(ph)); P['blink'] = blink(t, [.7]); return clean(P)
    own_lamp(LAMP[0], X.moving, .22); X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', props=[L_.o], split=False, ground=(.12, .20, .035))), AR)
if S in ('peto', 'hevonen', 'kirje', 'oma', 'loppu'):
    bark_world(); cave(82, lamp=(-.95, -1.75, 1.05) if S == 'kirje' else LP, side=130)
if S == 'hevonen':      # a horse with two riders, from the great drawing; he bounces along
    cam((.05, -5.7, .95), (.05, .6, 1.62), 30, 2.8, (.0, .3, 1.)); X = Film('ep13', OUT, PCT, SAMP, w(5, 'hevosia') - .45, c[6]); T = X.T; k = .74; P_, asp = tuohi_wire(HERE + '/tex/horse.png', (0, 0, 294, 116)); H_ = .92; P_ = [[((x - .5) * H_ * asp, y * H_) for x, y in q] for q in P_]; P_ = [[q[int(j)] for j in np.linspace(0, len(q) - 1, max(2, min(30, len(q) // 9)))] for q in P_]; L_ = Lantern(X, 1.); BE = .46; note(hoof=[BE * (j + .08) for j in range(4) if BE * j < X.N / FPS - .1])
    def f(t): b = abs(math.sin(math.pi * t / BE)); P = idle(t); P['at'] = (-.70, -.75, .10 * b); P['sq'] = 1 - .07 * (1 - b) ** 3 + .04 * b; P['bend'] = .08 * math.cos(math.pi * t / BE); P['crouch'] = .5 * (1 - b) ** 3; L_.hang(P, P['at'], k, (.29, -.20, .92 + .05 * b), .25 * math.cos(math.pi * t / BE), 0); P['hL'] = (-.10, -.21, -.06 + .06 * b); P['dL'] = (.4, -.8, .2); P['cL'] = .9; P['fL'], P['fR'] = (0, 0, 0, .5 * b), (0, 0, 0, .5 * b); P['ex2'], P['ek'] = 'laughing', 1.; return P
    def fn(i, t): p = t / BE * math.tau / 1.; X.T.act(f, t, s_=k); x = 1.30 - .80 * t; z = .17 * max(0, math.sin(p)); rk = .08 * math.cos(p); X.shot(i, 'a', lambda: willow(P_, x, .75, .10 + H_ + z, 1., int(t * 10) % 3, r=.018, warp=lambda a, b: (a, b + rk * a)), props=[L_.o], split=False, ground=(.15, .3, 0))
    own_lamp(LAMP[0], X.moving); X.run(fn, AR)
if S == 'peto':      # I am a wild beast
    cam((.05, -5.7, .95), (.05, .6, 1.66), 28, 2.8, (.0, .3, 1.)); lantern((-.42, -.98, 0), .95); X = Film('ep13', OUT, PCT, SAMP, c[6], c[7]); T = X.T; k = .82; A = [q for kk in ('vartalo', 'paa', 'kieli', 'jalat', 'hanta', 'laatikko') for q in PETO[kk]]; s_ = .0225; GX = -.62; LA = .55; K0, K1 = w(6, 'viereen') - c[6], w(6, 'olen') - c[6] - .10; RO = w(6, 'olen') - c[6] + .02; note(land=LA, scratch=[[K0, K1]], roar=RO, hop=LA + .10 + .40)
    zb = lambda t: 3.1 * max(0, 1 - ((t - .12) / (LA - .12)) ** 2) if t < LA else .10 * max(0, math.sin(math.pi * (t - LA) / .20)) if t < LA + .20 else 0.; sqb = lambda t: imp(t, LA, .13, .3, 20)
    pt = lambda t: key(t, [(0, (-.72, -.60)), (LA + .06, (-.72, -.60)), (LA + .46, (-.86, -.55), outc), (K0 - .2, (-.86, -.55)), (K0 + .35, (-.76, -.58)), (9, (-.76, -.58))]); W_ = Walk(pt, X.N / FPS + 1, k, .16, .06)
    def f(t):
        P = W_.at(t); P['turn'] = 0; sc_ = spring(t - LA - .02, .42, 14) if t > LA + .02 else 0; dn = 1 - io(seg(t, 1.35, 1.7)); P = over(P, legs(jump(t, LA + .02, .26, .38))); q = sc_ * dn
        if t < LA: P['crouch'] = .3 * io(seg(t, .2, LA)); P['ex2'], P['ek'] = 'curious', io(seg(t, .1, .3))
        if q > 0: P = bl(P, dict(hL=(-.215, -.13, .24 + .02 * math.sin(t * 38) * dn), hR=(.215, -.13, .24 - .02 * math.sin(t * 38) * dn), dL=(-.4, -.15, 1), dR=(.4, -.15, 1), cL=.02, cR=.02), min(1.12, q)); P['ex2'], P['ek'] = 'surprised', clamp(q); P['pitch'] = -.08 * clamp(q)
        if K0 - .1 < t < RO: a = io(seg(t, K0 - .1, K0 + .2)) * (1 - io(seg(t, RO - .15, RO))); P = bl(P, dict(hR=(-.02, -.215, .12), dR=(-.25, -.05, 1), cR=.75, eR=(.6, -.3, -.8), hL=(.12, -.19, -.10), dL=(1, -.1, .1), cL=.5), a); P['ex2'], P['ek'] = 'curious', a
        u = spring(t - RO, .45, 13) if t > RO else 0
        if u > 0:      # he is one too: claws
            g = math.sin((t - RO) * 11) * math.exp(-.6 * (t - RO)); P = bl(P, dict(hL=(-.17, -.20, .13 + .035 * g), hR=(.17, -.20, .13 - .035 * g), dL=(-.12, -.42, .9), dR=(.12, -.42, .9), nL=(0, -1, -.2), nR=(0, -1, -.2), cL=.62, cR=.62, eL=(-1, .2, -.1), eR=(1, .2, -.1)), min(1.1, u)); P['crouch'] = P.get('crouch', 0) + .45 * clamp(u); P['bend'] += .09 * g; P['hip'] += .03 * g; P['pitch'] = .10 * clamp(u); P['ex2'], P['ek'] = 'laughing', clamp(u); P['sq'] += .03 * abs(g); P['fL'] = (-.05, 0, 0, 0); P['fR'] = (.05, 0, 0, 0)
        P['blink'] = blink(t, [1.75, 3.1]); return clean(P)
    def fn(i, t):
        T.act(f, t, s_=k); kt = seg(t, K0, K1); z = zb(t)
        def b_():
            if z < 3: willow(A, GX, .80, .05 + 106 * s_ + z, s_, int(t * 5) % 3 if t > LA + .3 else 0, r=.023, warp=lambda a, b: (a + .02 * math.sin(t * 3) * (b > -1), b * (1 - sqb(t))))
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
    pt = lambda t: key(t, [(0, (-.56, -.48)), (GO, (-.56, -.48)), (GO + .55, (-.27, -.50)), (9, (-.27, -.50))]); W_ = Walk(pt, X.N / FPS + 1, k, .20, .08); D_ = (.62, -.42, .56)
    def cpos(t):      # where the letter is
        x, y = pt(t); a = Vector((x, y - .335 + .01 * math.sin(t * 5), .50 + .02 * math.sin(t * 2.8) + .03 * bump(t, .15, .35))); u = io(seg(t, GO + .30, GV)); p = a.lerp(Vector((.12, -.80, .62)), u); v = ioc(seg(t, GV + .02, GV + .34)); return p.lerp(Vector((.60, -.44, .60)), v) + Vector((0, 0, .10 * math.sin(math.pi * v) + (jz(t) if v >= 1 else 0))), u, v
    jz = lambda t: .15 * max(0, math.sin(math.pi * (t - J0) / .42)) if J0 < t < J0 + .42 else .11 * max(0, math.sin(math.pi * (t - J0 - .50) / .36)) if J0 + .50 < t < J0 + .86 else 0.
    def f(t):
        P = W_.at(t); P['turn'] *= .4; p, u, v = cpos(t); al = 1 - io(seg(t, GV - .02, GV + .10)); tl = .05 * math.sin(t * 3.1) - .05; hw = .36
        L0, R0 = p + Vector((-hw, -.045, .02)), p + Vector((hw, -.045, .02)); P['bend'] += .10 * u * al + .02; P['twist'] += -.30 * u * al
        if al > .5:      # held at both edges
            P['mitL'] = (tuple(p + Vector((-.335 , -.075, -.085))), frame(A3(.62, .10, .70), A3(.45, .85, .1))); P['mitR'] = (tuple(p + Vector((.335 if u < .3 else .335 - .30 * io(seg(u, .3, .8)), -.075 - .02 * u, -.085 - .16 * io(seg(u, .3, .8))))), frame(A3(-.62, .10, .70), A3(-.45, .85, .1))); P['cL'] = P['cR'] = .55
        else:
            j = spring(t - GV, .5, 12); P = bl(P, dict(hL=(-.12, -.19, .02), hR=(.24, -.18, .02), dL=(.4, -.6, .6), dR=(.9, -.4, .25), nR=(0, -.4, 1), cL=.3, cR=.1), 1.)
            if t > J0: j = spring(t - J0, .45, 13); s1 = math.sin((t - J0) * 16); P = bl(P, dict(hL=(-.215 - .03 * s1, -.10, .25), hR=(.215 - .03 * s1, -.10, .25), dL=(-.2 - .3 * s1, -.1, 1), dR=(.2 - .3 * s1, -.1, 1), nR=(0, -1, 0), cL=.05, cR=.05), min(1.1, j)); P = over(P, legs(jump(t, J0 - .04, .22, .40))) if t < J0 + .52 else over(P, legs(jump(t, J0 + .48, .16, .34))); P['ex2'], P['ek'] = 'laughing', clamp(j)
        P['ex2'] = P.get('ex2') or 'proud'; P['ek'] = P.get('ek') or .8 * io(seg(t, .1, .4)); P['blink'] = blink(t, [.95, GV + .1]); f.p, f.tl = p, tl; return clean(P)
    def fn(i, t):
        T.act(f, t, s_=k); p, u, v = cpos(t); CE.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(-.10, 4, 'X') @ Matrix.Rotation(.05 * math.sin(t * 3.1) - .03 + .10 * v, 4, 'Y'); joy = clamp(io(seg(t, J0 - .08, J0 + .08))) if t > GV else -.25 * 0 + .0; near = .30 * io(seg(t, GO + .2, GV)) * (1 - joy); hop = jz(t); wv = .03 * math.sin(t * 4.2)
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
    def f(t):
        P = idle(t, 3.); b = ZS[0]; x = .42
        for j, a in enumerate(T0):
            u = seg(t, a - .20, a + .16); b += (ZS[j + 1] - ZS[j]) * ioc(u); s_ = -1 if j % 2 else 1; J_ = jump(t, a - .26, .30, .36); 
            if a - .30 < t < a + .50: P = over({q_: v for q_, v in P.items() if q_ not in ('hL', 'hR')}, J_)
        for j, a in enumerate(T0): x += (-.20 if j % 2 == 0 else .20) * io(seg(t, a - .18, a + .14))
        P['at'] = (x, -.15, b + .02); e = T0[-1] + .55; u = io(seg(t, 0, .3)) * (1 - io(seg(t, T0[0] - .5, T0[0] - .3)))
        if u > 0: P = bl(P, dict(hR=(-.02, -.215, .12), dR=(-.25, -.05, 1), cR=.75, eR=(.6, -.3, -.8), hL=(.12, -.19, -.10), dL=(1, -.1, .1), cL=.5), u)
        P['ex'], P['ex2'], P['ek'] = 'happy', 'curious' if t < T0[0] - .35 else 'laughing', .8 * u if t < T0[0] - .35 else io(seg(t, T0[0] - .3, T0[0]))
        if t > e: v = spring(t - e, .5, 12); P = bl(P, dict(hL=(-.02, -.05, -.22), hR=(.02, -.05, -.22), dL=(.8, -.3, -.4), dR=(-.8, -.3, -.4), eL=(-1, .15, 0), eR=(1, .15, 0), cL=.7, cR=.7), v); P['ex2'] = 'proud'; P['sq'] += .03 * v; P['hip'] += .02 * math.sin((t - e) * 5)
        P['blink'] = blink(t, [.55, e + .5]); return P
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
        def f(t):
            b, l, kk = pa.at(t); z1, z2 = pa.lazy(t, .07), pa.lazy(t, .16); dx, dz = z2[0] - .02, z2[1] - 3.14; tip = Vector((b[0], wally(b[0], b[1]) - l, b[1])); e = io(seg(t, E0, E0 + .35)); P = idle(t, 1.); P['at'] = at; G = Vector(at) + Vector((.13 - .30 * dx, -.27, .74 - .24 * dz)) * k; d = (tip - G).normalized(); G2 = tip - d * LL; G2 = Vector((G2.x, G2.y, G2.z)); q = 1 - e; P['hip'] += (-.10 * dx) * q; P['bend'] += (.26 * dx) * q; P['twist'] += -.35 * dx * q; P['crouch'] = max(0, .25 - .9 * dz) * q; P['sq'] += .07 * clamp(dz / .3) * q; P['pitch'] = -.05 * q; P['fL'] = (-.03, 0, 0, .4 * clamp(dz * 3) * q); P['fR'] = (.03, 0, 0, .4 * clamp(dz * 3) * q)
            hold = Vector(at) + Vector((.33, -.14, .62)) * k; dd = Vector((.05, .03, 1)); G2 = G2.lerp(hold, e); dn = d.lerp(dd.normalized(), e).normalized(); pe.matrix_world = Matrix.Translation(G2) @ dn.to_track_quat('Z', 'Y').to_matrix().to_4x4(); P['gripR'] = (tuple(G2), tuple(dn)); f.g = G2
            if e < .4: P['gripL'] = (tuple(G2 - dn * .27 * k), tuple(dn))
            else:
                v = spring(t - E0 - .12, .5, 12); P = bl(P, dict(hL=(-.215, -.09, .26 + .015 * math.sin(t * 7)), dL=(-.25, -.1, 1), cL=.05, eL=(-.9, .3, -.8)), v); j = legs(jump(t, E0 + .30, .20, .40)); P = over(P, j); P['gripR'] = (tuple(G2 + Vector((0, 0, j['z'] * k * .6))), tuple(dn)); pe.matrix_world = Matrix.Translation(Vector((0, 0, j['z'] * k * .6))) @ pe.matrix_world
            P['ex'], P['ex2'], P['ek'] = ('happy', 'thinking', .7 * io(seg(t, .2, .5))) if t < E0 else ('happy', 'laughing', io(seg(t, E0 + .2, E0 + .4)) * (1 - io(seg(t, E0 + 1.2, E0 + 1.5)))); P['blink'] = blink(t, [1.1, E0 + 1.0]); return P
        def fn(i, t): T.act(f, t, s_=k); kk = pa.at(t)[2]; X.shot(i, 'a', lambda: (carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, kk, .019) if kk > .002 else None, cr.build(t)), props=[PO], split=False, lamp=LP, wall=1.75)
    else:
        carve([[(a, -b) for a, b in q] for q in ST], 0, 0, 1, 1., .019); note(hop=1.95)
        def f(t):
            P = over(idle(t, 1.), wave(t, .10, 1.45)); P['at'] = at
            if t > 1.42: P = over({a: v for a, v in P.items() if a not in ('hL', 'hR', 'dL', 'dR', 'eL', 'eR', 'cL', 'cR')} if t > 1.7 else P, {a: v for a, v in jump(t, 1.44, .22, .42).items() if t > 1.7 or a not in HO})
            P = over(P, wave(t, 2.05, 9)) if t > 2.05 else P; P['ex2'], P['ek'] = 'laughing', io(seg(t, 1.4, 1.55)) * (1 - io(seg(t, 2.3, 2.6))); P['blink'] = blink(t, [.85, 2.6]); return P
        fn = lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', split=False, lamp=LP, wall=1.75))
    own_lamp(LAMP[0], X.moving); X.run(fn, AR)
