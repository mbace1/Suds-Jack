"""g12.py <shot> <out> <pct> <samples> [first last step]: Herättäjä at 24 pictures a second"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film30 import *; import sets
S, OUT, PCT, SAMP, AR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]; Q = Cue('ep12'); c, w = Q.c, Q.w; sc = start(1080, 1920, PCT, SAMP, int(os.environ.get('TH', '4')))
YS = [-2.2 + i * 1.75 for i in range(7)]; HIT = (1, YS[2], 2, 0); wpos = lambda K, k: next(q[4] for q in K['win'] if q[:4] == k)
def note(**k): json.dump(k, open(OUT + '/cues.json', 'w'))      # when things sound, in shot time, for the sound mix
def light_night(front=105, col=(.70, .80, 1)):
    for y, a_ in ((2.6, .10), (4.4, .16), (6.4, .24), (8.6, .34)): haze(y, 5, 4.2, (.80, .46, .40), a_, .42)
    area((-1.6, -4.6, 2.4), (-.2, -.3, .7), front, 1.2, col); area((0, 10, 5.0), (0, 0, .6), 420, 3.0, (1, .55, .34)); area((0, -1, 7), (0, 1, 0), 110, 5, (.34, .47, 1)); world((.05, .085, .20), .7)
class Pole:      # one stick for the whole shot: length L above the upper hand, back below it
    def __init__(s, X, L, back=.50, k=1.):
        m, kn, tp = mat('pole', (.72, .46, .20), .55, bumps=(('noise', 16, .4, .006),), vary=.3), mat('knob', (.80, .66, .42), .6), mat('tape', (.5, .1, .06), .7); s.L, s.back = L, back; s.o = [cyl(m, (0, 0, -back), (0, 0, L), .0165 * k, 24, .003), ball(.030 * k, (0, 0, L), kn, seg=32), torus(.016 * k, .006 * k, (0, 0, L - .05), tp)]; s.e = grp('stang', (0, 0, 0)); [setattr(o, 'parent', s.e) for o in s.o]; X.moving += s.o
    def set(s, G, d): G, d = Vector(G), Vector(d).normalized(); s.e.matrix_world = Matrix.Translation(G) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    def hold(s, G, d, k, gap=.27, two=True): d = tuple(Vector(d).normalized()); G = Vector(G); s.set(G, d); o = dict(gripR=(tuple(G), d)); return {**o, 'gripL': (tuple(G - Vector(d) * gap * k), d)} if two else o
def knock(X, P_, at, k, G0, tip0, B, wins, extra=None, two=lambda t: True):
    """he knocks: the point of the stick is B(t) from the pane, the hands and the whole body go with it"""
    at, G0, tip0 = Vector(at), Vector(G0), Vector(tip0); away = Vector((-.62, -.55, -.35)).normalized(); r0 = B(-9)
    def f(t):
        b = B(t); db = b - r0; v = (B(t) - B(t - .04)) / .04; tip = tip0 + away * b; G = G0 + away * db * .42 + Vector((0, -.05, -.06)) * db; d = (tip - G).normalized(); G = tip - d * P_.L; i = idle(t, 1.); P = over(i, dict(bend=-.40 * db + .03 * (db < 0), hip=-.20 * db, twist=.20 - .75 * db, pitch=.02 - .20 * db, crouch=max(0, 1.5 * db), sq=1 - .16 * db + (.05 if db < 0 else 0) * min(1, -db / .10), fL=(-.03 - .12 * max(0, db), .02, 0, 0), fR=(.03, -.02, .02 * clamp(3 * db), .30 * clamp(3 * db)))); P['at'] = tuple(at); P.update(P_.hold(G, d, k, two=two(t))); return extra(t, P) if extra else P
    return f
if S == 'koputus':      # he taps, turned to the house, the window lights up
    K = katu(lit=(), switch=(HIT,)); light_night(165); cam((-.78, -5.1, .46), (.13, .4, 1.40), 32, 2.4, (-.2, -.45, .9)); q = Vector(wpos(K, HIT)); X = Film('ep12', OUT, PCT, SAMP, 0, c[1]); T = X.T; k = .92; at = (-.26, -.72, -.075); G0 = (at[0] + .225 * k, at[1] - .180 * k, at[2] + .90 * k); tip0 = q + Vector((-.012, -.05, -.02)); L = (tip0 + Vector((-.62, -.55, -.35)).normalized() * .10 - Vector(G0)).length; P_ = Pole(X, L, .50, 1.5)
    TK = [.36, .66, .96, 1.78, 2.08]; KY = taps(TK, .12, .52, 0., .15, .10); on = 2.36; hop = on + .16; note(tap=TK, lamp=on, hop=hop + .06 + .44); B = lambda t: key(t, KY); FK = [(0, 58, 42), (1.04, 58, 42), (1.22, 40, 0), (1.50, 40, 0), (1.64, 58, 42), (on + .06, 58, 42), (hop + .22, 6, 0), (9, 6, 0)]
    def ex(t, P):
        a = seg(t, 1.12, 1.26) * (1 - seg(t, 1.50, 1.62)); db = P['bend'] / -.40; P = face(P, t, FK); P['pitch'] += -.30 * clamp(db, -.2, .5) + .06; P['ex'], P['ex2'], P['ek'] = 'happy', 'curious', io(a); P['blink'] = blink(t, [1.28, 3.0])
        if t > hop - .05:
            j = jump(t, hop, .24, .44); [j.pop(q_) for q_ in ('hL', 'hR', 'cL', 'cR')]; P = over(P, j); z = j['z'] * k; P['gripR'] = (tuple(Vector(P['gripR'][0]) + Vector((0, 0, z * .55))), P['gripR'][1]); P_.set(*P['gripR']); u = io(seg(t, hop - .02, hop + .20)); P.pop('gripL', None); wv = math.sin((t - hop) * 13); P['hL'] = mixp((.02, -.22, -.16), (-.235 - .05 * wv, -.08, .24), u); P['dL'] = mixp((.6, -.4, .2), (-.10 - .5 * wv, -.1, 1), u); P['cL'] = lerp(.8, .02, u); P['eL'] = (-.9, .35, -.8); P['ex2'], P['ek'] = 'laughing', io(seg(t, hop, hop + .12))
        return P
    f = knock(X, P_, at, k, G0, tip0, B, None, ex)
    def fn(i, t): switch({HIT} if t >= on else set()); T.act(f, t, s_=k); X.shot(i, 'on' if t >= on else 'off', props=[P_.o], split=False, ground=(.25, .30, -.075))
    X.run(fn, AR)
def legs(j): return {a: v for a, v in j.items() if a not in ('hL', 'hR', 'cL', 'cR')}
def clean(P): [P.pop(k, None) for k in ('amp', 'ph', 'bob', 'tip')]; return P
STREET = dict(lit=(4, 6), factory=True)
if S == 'ammatti':      # he marches in from the side, turns on his heel, plants the stick and salutes
    K = katu(switch=(), **STREET); light_night(170); cam((.0, -5.4, .62), (0, 1.0, 1.62), 30, 2.8, (0, -.5, .9)); X = Film('ep12', OUT, PCT, SAMP, c[1], c[2]); T = X.T; k = .92; T1 = 2.05; tk = T1 + .66; sal = w(1, 'herättäjä') - c[1] - .28; W_ = Go(lambda t: (lerp(-1.30, 0., seg(t, -.1, T1)), lerp(-.30, -.85, seg(t, -.1, T1))), X.N / FPS + 1, k, .32, .16, -.075, rest=lambda t: (0, 0), look=.74); P_ = Pole(X, 1.50, .60, 1.4); note(step=W_.steps + [T1 + .30], tok=tk, salute=sal + .16)
    def f(t):
        P = W_.at(t); a, ph, T_ = P['amp'], P['ph'], P['turn']; P['sq'] -= imp(t, T1 + .30, .05); stomp = bump(t, T1 + .06, .24); P['fL'] = (P['fL'][0], P['fL'][1] - .06 * stomp, P['fL'][2] + .13 * stomp, P['fL'][3]); lift = .16 * bump(t, tk - .20, .20) + .05 * bump(t, T1, .15); tilt = .05 * math.sin(ph) * a; c1, s1 = math.cos(T_), math.sin(T_); hx, hy = .305, -.16; G = Vector(P['at']) + Vector((hx * c1 - hy * s1, hx * s1 + hy * c1, .63 + lift)) * k + Vector((0, 0, .02 * abs(math.sin(ph)) * a)); d = (tilt + .01 - .16 * a, .03 * math.cos(ph) * a, 1)
        if t >= tk: P['sq'] -= imp(t, tk, .035); P['bend'] += imp(t, tk, .03)
        P.update(P_.hold(G, d, k, two=False)); P['hL'] = tuple(A3(*P['hL']) + A3(-.02, 0, .08 * a)); P['pitch'] = -.02; u = io(seg(t, sal, sal + .16)); v = spring(t - sal, .45, 16) if t > sal else 0
        if u > 0: P['hL'] = mixp(P['hL'], (-.150, -.170, .330), min(1.06, v)); P['dL'] = mixp((-.1, -.3, -1), (.74, -.05, .66), u); P['nL'] = (.25, -.75, -.6) if u > .5 else None; P['cL'] = lerp(.45, .0, u); P['eL'] = (-1, .1, -.25); P['ex2'], P['ek'] = 'proud', u; P['sq'] += .045 * u
        P['blink'] = blink(t, [1.1, sal + .75]); return clean(P)
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', props=[P_.o], split=False, ground=(.10, .25, -.075))), AR)
if S == 'kulku':      # from door to door, on tiptoe: knock, knock, and on to the next one
    W2 = (1, YS[1], 1, 0); K = katu(switch=(W2,), **STREET); light_night(170); cam((.0, -5.4, .62), (0, 1.0, 1.62), 30, 2.8, (0, -.5, .9)); X = Film('ep12', OUT, PCT, SAMP, c[2], c[3]); T = X.T; k = .92; q = Vector(wpos(K, W2)); A_, B_ = 1.45, 2.30; ON = 2.36
    pt = lambda t: key(t, [(0, (-.72, .75)), (A_, (.02, q.y - .50), lambda x: x * (1.55 - .55 * x)), (B_, (.02, q.y - .50)), (X.N / FPS + .3, (-.62, -1.85), lambda x: x * x * (1.6 - .6 * x))]); W_ = Go(pt, X.N / FPS + 1, k, .30, .15, -.075, rest=lambda t: (66, 48), look=.70); TK = [A_ + .28, A_ + .56]; KY = taps(TK, .30, .50, .0, .13, .10); at0 = Vector((.02, q.y - .50, -.075)); G1 = at0 + Vector((.24, -.14, .84)) * k; tip0 = q + Vector((-.02, -.04, -.04)); aw = Vector((-.75, -.35, -.35)).normalized(); P_ = Pole(X, (tip0 - G1).length, .50, 1.4); note(step=[s_ for s_ in W_.steps if s_ < A_ or s_ > B_], tap=TK, lamp=ON)
    def f(t):
        P = W_.at(t); a, ph, T_ = P['amp'], P['ph'], P['turn']; u = io(seg(t, A_ - .12, A_ + .14)) * (1 - io(seg(t, B_ - .12, B_ + .16))); at = Vector(P['at']); b = key(t, KY); db = b - .30; tip = tip0 + aw * b; Gk = G1 + aw * db * .4; dk = (tip - Gk).normalized(); Gk = tip - dk * P_.L; c1, s1 = math.cos(T_), math.sin(T_)
        hx, hy = .03, -.385; Gw = at + Vector((hx * c1 - hy * s1, hx * s1 + hy * c1, .68 + .03 * abs(math.sin(ph)))) * k; fw = Vector((s1, -c1, 0)); dw = (fw * (.38 + .06 * math.sin(ph)) + Vector((0, .02 * math.cos(ph), 1))).normalized(); G = Gw.lerp(Gk, u); d = dw.lerp(dk, u).normalized(); P['crouch'] = P.get('crouch', 0) + .45 * a + max(0, 1.3 * db) * u; P['pitch'] += .10 * a - .35 * clamp(db, -.2, .3) * u; P['z'] += .03 * a; P['hip'] += -.10 * db * u; P.update(P_.hold(G, d, k)); P['ex2'], P['ek'] = 'curious', .8 * max(u, .6 * a); P['yaw'] -= RD(48) * bump(t, B_ - .10, .55) * .8; P['blink'] = blink(t, [2.9]); return clean(P)
    X.run(lambda i, t: (switch({W2} if t >= ON else set()), T.act(f, t, s_=k), X.shot(i, 'on' if t >= ON else 'off', props=[P_.o], split=False, ground=(.10, .25, -.075))), AR)
if S in ('ikkuna', 'herneikkuna'):      # the window, close
    K = katu(lit=(), switch=(HIT,)); wx, wy, wz = wpos(K, HIT); area((-1.4, wy - 1.6, wz + 1.5), (wx, wy, wz), 62, .8, (.62, .74, 1)); area((-1.0, wy + 2.6, wz + .4), (wx, wy, wz), 62, .8, (1, .58, .36)); world((.05, .085, .20), 1.); cam((-1.02, wy - .62, wz - .30), (wx, wy + .02, wz + .03), 26, 5., (wx, wy, wz))
    if S == 'ikkuna':
        X = Film('ep12', OUT, PCT, SAMP, c[3], c[4], toko=False); k0 = [w(3, 'kop') - c[3] + a for a in (.02, .50, .98)]; TK = k0 + [k0[2] + .75, k0[2] + .98, k0[2] + 1.21]; KY = taps(TK, .07, .20, 0., .11, .08); on = w(3, 'nukkuja') - c[3] + .05; P_ = Pole(X, 1.0, .9, 1.); out = on + .25; note(tap=TK, lamp=on, wake=on + .3)
        def fn(i, t):
            b = key(t, KY); dn = 1.5 * inc(seg(t, out, out + .9)); tip = Vector((wx - .055 - b, wy - .05 - b * .3, wz - .10 - b * .35 - dn)); h = Vector((wx - .62 - b * .8, wy - .30, wz - 1.05 - dn)); d = (tip - h).normalized(); P_.set(tip - d * P_.L, d); u = t - on - .22; kk = clamp(spring(u, .55, 7.5)) if u < .5 else spring(u, .55, 7.5) if u > 0 else 0; kk = min(1.04, kk) + .012 * math.sin(max(0, u) * 7); side = 1
            def b_():
                q_ = sleeper(kk) if u > .02 else None
                if q_: me = bpy.data.meshes.new('sil'); me.from_pydata([(wx - .0205, wy - y * side - .02 * math.sin(max(0, u) * 5) * (z + .3), wz + z) for y, z in q_], [], [tuple(range(len(q_)))]); mkob('sil', me, mat('sil', (.075, .022, .008), 1., spec=0.), smooth=False)
            switch({HIT} if t >= on else set()); X.shot(i, 'on' if t >= on else 'off', b_, props=[P_.o], split=False)
        X.run(fn, AR)
    else:      # dried peas
        X = Film('ep12', OUT, PCT, SAMP, w(5, 'ikkunoihin') - .25 + .75, w(5, 'putkella') - .18, toko=False); m = mat('pea', (.42, .50, .13), .55, bumps=(('noise', 9, .7, .02),), vary=.3); PE = [(.22, -.08, .05), (.48, .07, -.03), (.70, -.03, .14), (.98, .09, .10)]; PE = [p for p in PE if p[0] < X.N / FPS - .1]; O = [X.prop([ball(.025, (0, 0, 0), m, lump=.004, lscale=2.5, seg=28)])[0] if 0 else ball(.025, (0, 0, 0), m, lump=.004, lscale=2.5, seg=28) for _ in PE]; X.moving += O; on = PE[-1][0] + .06; note(pea=[p[0] for p in PE], lamp=on)
        def fn(i, t):
            for o, (t0, dy, dz) in zip(O, PE):
                u = t - t0; tg = Vector((wx - .035, wy + dy, wz + dz)); v = Vector((-3.6, -1.4, -2.6)); q_ = tg + v * -u if u < 0 else tg + Vector((-.62 * u, (-.12 + 1.2 * dy) * u, .55 * u - 4.4 * u * u)); o.location = q_; o.rotation_euler = (u * 14, u * 9, 0); o.hide_render = u < -.30 or u > .9
            switch({HIT} if t >= on else set()); X.shot(i, 'on' if t >= on else 'off', props=[[o] for o in O], pad=.02)
        X.run(fn, AR)
if S == 'kolikot':      # a few coins a week
    K = katu(lit=(1, 3)); light_night(60); area((-1.2, -3.4, 1.9), (0, -1.6, .8), 44, .5, (1, .76, .50)); area((1.5, -2.2, 2.2), (0, -1.6, .8), 26, .6, (.55, .70, 1)); cam((0, -3.05, 1.92), (0, -1.46, .86), 44, 3.6, (0, -1.45, .95)); X = Film('ep12', OUT, PCT, SAMP, c[4], c[5]); T = X.T; co_ = coinmat(); face = [coinface('penny.png'), coinface('penny2.png')]; th = .98; D_ = A3(0, math.sin(th), math.cos(th)); N_ = A3(0, -math.cos(th), math.sin(th)); W0 = A3(-.02, -1.60, .82); kk = 2.25; T.hide(True, keep=T.part('R')); H = frame(D_ + A3(-.10, 0, 0), N_)
    LD = [(.30, -.045, .215, .150, .25, 1), (.56, .055, .260, .160, -.35, 0), (.80, -.030, .325, .172, .10, 1), (1.04, .020, .225, .186, -.12, 0)]; TS = 1.42; Z = [before_ for before_ in ()]
    C = []
    for (t0, x, l, n, rz, fc) in LD: n0 = set(bpy.data.objects); E = coin(co_, face[fc], (0, 0, 0), 0, 0, .098); C.append((E, [o for o in bpy.data.objects if o not in n0 and o.type == 'MESH']))
    X.moving += [o for _, m_ in C for o in m_]; note(coin=[q[0] for q in LD] + [TS + .42, TS + .47], toss=TS)
    def fn(i, t):
        y = sum(-.050 * math.exp(-9 * (t - q[0])) * math.sin(22 * (t - q[0])) for q in LD if t > q[0]) * 1.; y += .03 * wob(t, 1, 2.2) * .5 - .055 * bump(t, TS - .16, .16) + .085 * bump(t, TS, .16) - .05 * math.exp(-10 * max(0, t - TS - .42)) * math.sin(24 * max(0, t - TS - .42)); roll = .05 * wob(t, 3, 2.) ; o0 = W0 + A3(.012 * wob(t, 5, 1.6), 0, y); R_ = np.array(Matrix.Rotation(roll, 3, 'Y')); Hh = R_ @ H; T.free_arm('R', o0, Hh, o0 + A3(.04, -.42, -.75), o0 + A3(.10, -.95, -1.75), kk, .14 + .05 * bump(t, TS, .3) + .03 * sum(bump(t, q[0], .15) for q in LD)); up = 0 if t < TS + .03 else max(0, .92 * (t - TS - .03) - 2.36 * (t - TS - .03) ** 2)
        for j, ((E, m_), (t0, x, l, n, rz, fc)) in enumerate(zip(C, LD)):
            u = t - t0; base = o0 + Hh @ A3(x, n - .02, l) * 1.; h = 0 if u >= 0 else 5.2 * u * u + .4 * -u; h += up * (1 + .16 * j); spin = -u * 6 if u < 0 else up * 5 * (-1) ** j + (.10 * math.exp(-10 * u) * math.sin(30 * u)); q = A3(0, 0, 1); p = base + N_ * (up * (.6 + .12 * j)) + A3(0, 0, h if u < 0 else 0); E.location = tuple(p); E.rotation_euler = (Matrix.Rotation(math.pi / 2 - th + spin, 3, 'X') @ Matrix.Rotation(rz, 3, 'Z')).to_euler(); [setattr(o, 'hide_render', u < -.45) for o in m_]
        X.shot(i, 'a', props=[[o for _, m_ in C for o in m_]], split=False)
    X.run(fn, AR)
if S in ('putki', 'putki2'):      # he blows peas through a long tube
    TG = (1, YS[1], 1, 1); K = katu(lit=()); light_night(180); cam((-.62, -4.7, .52), (.12, .2, 1.16), 34, 2.8, (-.2, -.7, .9)); t0, t1 = (c[5], w(5, 'ikkunoihin') + .50) if S == 'putki' else (w(5, 'putkella') - .18, c[6]); X = Film('ep12', OUT, PCT, SAMP, t0, t1); T = X.T; k = .90; at = Vector((-.30, -.75, -.075)); q = Vector(wpos(K, TG)); tin = mat('tube', (.95, .72, .34), .30, .45, coat=.4, bumps=(('noise', 30, .2, .003),)); LT = 1.15; TU = [cyl(tin, (0, 0, 0), (0, 0, LT), .028, 32, .003), torus(.033, .009, (0, 0, 0), tin), torus(.033, .009, (0, 0, LT), tin)]; e = grp('tube', (0, 0, 0)); [setattr(o, 'parent', e) for o in TU]; X.moving += TU; pm = mat('pea', (.42, .50, .13), .55, bumps=(('noise', 9, .7, .02),), vary=.3); PEA = [ball(.032, (0, 0, 0), pm, seg=24) for _ in range(3)]; X.moving += PEA; BT = [w(5, 'puhalsi') - t0 + a for a in (.05, .52, .99)] if S == 'putki' else []; up0 = .16; note(blow=[b for b in BT if b < X.N / FPS], show=up0)
    def body(t):
        P = face(idle(t, 2.), t, [(0, 74, 54), (9, 74, 54)] if S == 'putki' else [(0, 74, 54), (up0 - .06, 74, 54), (up0 + .24, 4, 0), (9, 4, 0)]); P['at'] = tuple(at)
        for b in BT: a = bump(t, b - .34, .34) * (1 if t < b else 0); h = imp(t, b, 1., .4, 15) if t >= b else 0; P['sq'] += .075 * io(seg(t, b - .34, b - .10)) * (1 - io(seg(t, b - .04, b + .03))) - .085 * h; P['pitch'] += -.11 * io(seg(t, b - .34, b - .08)) * (1 - io(seg(t, b - .05, b + .04))) + .10 * h; P['bend'] += .02 * h; P['crouch'] = P.get('crouch', 0) + .35 * max(0, h)
        near = max([bump(t, b - .06, .30) for b in BT] + [0.]); P['ex'], P['ex2'], P['ek'] = 'happy', 'surprised', min(1, near * 1.4); P['blink'] = max([blink(t, [b_]) for b_ in ([.42] if S == 'putki' else [.7])]); return P
    def f(t):
        P = body(t); T.pose(**{**P, 's_': k, 'at': tuple(Vector(P['at']) + Vector((0, 0, P.get('z', 0.))))} if 0 else {**{a: v for a, v in P.items() if a != 'z'}, 's_': k}); hw = Vector(T.hw); yw = P['yaw']; m0 = hw + Vector((math.sin(yw) * .262 + .010, -math.cos(yw) * .245, -.088)) * k; d = (q - m0).normalized()
        if S == 'putki2':
            j = jump(t, up0, .16, .36); [j.pop(a) for a in ('hL', 'hR', 'cL', 'cR')]; P = over(P, j); u = spring(t - up0, .5, 13); A0 = Vector(at) + Vector((-.05, -.30, .62)) * k; B0 = Vector(at) + Vector((.0, -.18, 1.06)) * k; base = m0.lerp(B0 + Vector((-.52, 0, .50 + j['z'] * .8)), clamp(u) if u < 1 else u); d2 = Vector((1, .05, .05 + .06 * math.sin(t * 9))).normalized(); dd = d.lerp(d2, clamp(u)).normalized(); e.matrix_world = Matrix.Translation(base) @ dd.to_track_quat('Z', 'Y').to_matrix().to_4x4(); P['gripL'] = (tuple(base + dd * (lerp(.17, .28, clamp(u)))), tuple(dd)); P['gripR'] = (tuple(base + dd * lerp(.46, .74, clamp(u))), tuple(-dd if u > .5 else dd)); P['ex2'], P['ek'] = 'proud', clamp(u); return P
        rec = sum(-.05 * imp(t, b, 1., .4, 20) for b in BT if t >= b); m1 = m0 + d * rec; e.matrix_world = Matrix.Translation(m1) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); P['gripL'] = (tuple(m1 + d * .20 * k), tuple(d)); P['gripR'] = (tuple(m1 + d * .46 * k), tuple(d)); f.end = m1 + d * LT; return P
    def fn(i, t):
        T.act(f, t, s_=k); f(t) if 0 else None
        for j, o in enumerate(PEA):
            u = (t - BT[j]) / .34 if j < len(BT) else -1; o.hide_render = not 0 <= u < 1
            if 0 <= u < 1: o.location = f.end + (q - f.end) * u + Vector((0, 0, .10 * math.sin(math.pi * u)))
        X.shot(i, 'off', props=[TU] + [[o] for o in PEA], split=False, ground=(.10, .25, -.075))
    X.run(fn, AR)
if S == 'kuka':      # who wakes the waker? he has fallen asleep sitting in the street
    K = katu(lit=(2, 4, 6)); light_night(150); cam((.06, -4.1, .80), (.06, -.2, .98), 44, 2.4, (0, -.75, .8)); X = Film('ep12', OUT, PCT, SAMP, c[6], c[7]); T = X.T; k = .94; at = (0, -.62, -.075); P_ = Pole(X, 0., 2.6, 1.5); t_ = w(6, 'herätti') - c[6]; TK = [t_, t_ + .27, t_ + .54]; KY = [(t_ - .55, 1.1), (t_ - .22, .20, outc)] + [q for j, a in enumerate(TK) for q in ((a, 0., inc), (a + .03, 0.), (a + .14, .17, outc))] + [(TK[-1] + .20, .20), (TK[-1] + .50, 1.4, inc)]; UP = TK[-1] + .16; note(head=TK); FK = [(0, 26, 30), (t_, 26, 30), (t_ + .16, 14, 0), (9, 6, 0)]
    def f(t):
        P = face(idle(t, 4.), t, FK); P['at'] = at; h = sum(imp(t, a, 1., .42, 17) for a in TK); st = 1 - io(seg(t, UP, UP + .22)); sl = 1 - io(seg(t, t_ - .01, t_ + .05)); nod = max(0, math.sin(t * 4.2 - .6)) * sl; P = bl(P, dict(SIT, hL=(.06, -.20, -.12), hR=(-.06, -.20, -.12), dL=(.7, -.5, -.3), dR=(-.7, -.5, -.3)), st); P['crouch'] += .30 * max(0, h) * st; P['sq'] -= .09 * h; P['hz'] = P.get('hz', 0) - .035 * sl - .025 * nod - .012 * h; P['hx'] = P.get('hx', 0) + .03 * sl; P['bend'] += .10 * sl + .03 * nod; P['pitch'] += .10 * sl
        aw = io(seg(t, t_ + .02, t_ + .14)) * (1 - io(seg(t, UP, UP + .15))); P = bl(P, dict(hL=(-.17, -.15, .12), hR=(.17, -.15, .12), dL=(-.4, -.2, 1), dR=(.4, -.2, 1), cL=.05, cR=.05), aw); u = spring(t - UP - .10, .5, 13) if t > UP + .10 else 0
        if t > UP - .1: P = over(P, legs(jump(t, UP - .04, .22, .32)))
        if u > 0: P = bl(P, dict(hL=(-.25, -.12, .03), hR=(.25, -.12, .03), dL=(-.75, -.45, .5), dR=(.75, -.45, .5), nL=(0, -.45, 1), nR=(0, -.45, 1), cL=.08, cR=.08), min(1.1, u))
        P['ex'], P['ex2'], P['ek'] = 'happy', 'surprised', io(seg(t, t_, t_ + .06)); P['blink'] = max(sl, sum(bump(t, a_ - .03, .18) for a_ in TK[1:])); return P
    def fn(i, t): T.act(f, t, s_=k); top = Vector(T.hw) + Vector((.03, -.02, .300 * k + .030)); b = key(t, KY); P_.set(top + Vector((.22, 0, 1)) * b, (-.30, -.05, -1)); X.shot(i, 'a', props=[P_.o], split=False, ground=(.10, .25, -.075))
    X.run(fn, AR)
if S in ('uni', 'puhelin'):
    NT = S == 'puhelin'; m = bed(NT); cam((.10 if NT else 0, -5.6, .98), (.10 if NT else 0, 0, .98), 34 if NT else 37, 6., (0, -.2, 1.2)); X = Film('ep12', OUT, PCT, SAMP, c[7 if not NT else 9], c[8] if not NT else Q.end); T = X.T; oak = m['oak']; cyl(mat('stool', (.50, .28, .12), .5, bumps=(('noise', 9, .4, .01),), vary=.3, coat=.2), (.95, .42, 1.42), (.95, .02, 1.42), .27, 64, .02); wd = mat('pole', (.72, .46, .20), .55, bumps=(('noise', 16, .4, .006),), vary=.3); cyl(wd, (-.95, .40, -.55), (-1.04, .40, 1.9), .021, 24, .003); ball(.036, (-1.045, .40, 1.93), mat('knob', (.80, .66, .42), .6), seg=32); [setattr(o, 'hide_render', True) for o, _ in T.vest]; X.moving = [o for o in X.moving if o not in [v for v, _ in T.vest]]; hid = [o for o, _ in T.vest] + [T.leg[q_].o for q_ in 'LR'] + [o for q_ in 'LR' for o, _ in T.rigid['boot' + q_]]; [setattr(o, 'hide_render', True) for o in hid]; X.moving = [o for o in X.moving if o not in hid]
    PIL = dict(hL=(-.215, -.055, .165), dL=(-.25, -.05, 1), nL=(0, -1, .1), cL=.42); UND = dict(hR=(.05, .02, -.30), dR=(-.2, 0, -1), cR=.3); ARM = {**PIL, **UND}; MIR = lambda P: {k_[:-1] + 'LR'[k_[-1] == 'L']: ((-v_[0],) + tuple(v_[1:]) if isinstance(v_, tuple) else v_) for k_, v_ in P.items()}      # asleep: one arm up on the pillow, the other under the blanket
    if not NT:      # the sun through a sash window
        area((3.2, -5.2, 4.6), (.0, .1, .85), 1500, .10, (1, .80, .52)); g = mat('gobo', (0, 0, 0), 1.); D = (Vector((.0, .1, .85)) - Vector((3.2, -5.2, 4.6))); E = grp('gobo', Vector((3.2, -5.2, 4.6)) + D * .45); E.rotation_euler = D.to_track_quat('Z', 'Y').to_euler(); before = set(bpy.data.objects)
        for (cx, cz, w_, h_) in ((-1.66, 0, 2.4, 6), (1.66, 0, 2.4, 6), (0, 2.2, 6, 3), (0, -2.2, 6, 3), (0, 0, .055, 3), (0, 0, 2, .055)): box(g, (cx, cz, 0), (w_, h_, .01), 0)
        for o in set(bpy.data.objects) - before: o.parent = E; o.visible_camera = False
        area((-3, -4.6, 2.4), (0, 0, .8), 130, 2.6, (.62, .78, 1)); world((.45, .60, .85), .35); tin = mat('enamel', (.90, .90, .86), .25, coat=.5); torus(.085, .012, (1.0, -.10, 1.46), tin, (math.pi / 2, 0, 0)); cyl(tin, (1.0, .02, 1.46), (1.0, -.10, 1.46), .085, 48, .004); cyl(mat('tea', (.16, .06, .02), .15), (1.0, -.09, 1.46), (1.0, -.095, 1.46), .076, 48, 0); torus(.045, .011, (1.105, -.03, 1.46), tin, (0, 0, 0)); sun = w(7, 'aamulla') - c[7] - .15; note(breath=[.25, 2.0], sun=sun)
        BR = lambda t: .5 - .5 * math.cos((t - .1) / 1.75 * math.tau)
        def f(t):
            br = BR(t); P = dict(REST); P = dict(at=(0, .04, -.02), sq=1 + .022 * br, **ARM); P['turn'], P['yaw'] = tw(t, [(0, 16, 30), (sun - .04, 16, 30), (sun + .40, -30, -50), (9, -30, -50)]); P['cL'] = .42 - .22 * br; sc_ = io(seg(t, .75, .98)) * (1 - io(seg(t, 1.85, 2.10))); r = math.sin(t * 17) * sc_; P = bl(P, dict(hR=(.02 + .022 * r, -.255, .175 + .012 * r), dR=(-.35, -.1, 1), nR=(0, 1, .1), cR=.45 + .25 * math.sin(t * 17)), sc_);      # scratches a cheek in his sleep
            P['hx'] = .035 - .08 * io(seg(t, sun, sun + .4)); P['hz'] = .012 * br; u = spring(t - sun, .6, 11) if t > sun else 0      # the hand goes up against the light
            if u > 0: P = bl(P, dict(hR=(.075, -.20, .335), dR=(-.30, -.10, 1), nR=(-.8, .5, 0), cR=.18), min(1.03, u)); P['eR'] = (.3, 1, -.4)
            P['blink'] = 1. - .75 * bump(t, sun - .14, .50); P['ex'], P['ex2'], P['ek'] = 'happy', 'curious', bump(t, sun - .12, .5); return P
        X.run(lambda i, t: (T.act(f, t, s_=1.), X.shot(i, 'a', lambda: blanket(m, BR(t)), split=False)), AR)
    else:
        area((-2.4, -4.8, 3.6), (0, 0, .8), 210, 1.6, (.34, .46, 1)); world((.06, .10, .26), .8); PH = (.95, -.02, 1.42); gl = point((.92, -.55, 1.36), 16, (.35, .85, 1), .10); gl.hide_render = True; R0 = .62; R1 = w(9, 'kuka') - c[9] - .10; RG = [(R0, R0 + .40), (R1, R1 + .40), (R1 + .75, R1 + 1.15), (R1 + 1.5, R1 + 1.9)]; W_ = R1 + .14; note(ring=[r[0] for r in RG if r[0] < X.N / FPS - .2], on=R0, wake=W_)
        def f(t):
            br = .5 - .5 * math.cos(t / 1.7 * math.tau); u = spring(t - W_, .42, 13) if t > W_ else 0; P = dict(at=(0, .04, -.02), sq=1 + .02 * br + .05 * u, **MIR(ARM)); P['turn'], P['yaw'] = tw(t, [(0, -18, -32), (W_, -18, -32), (W_ + .16, 16, 52), (W_ + .74, 16, 52), (W_ + .98, 0, 0), (9, 0, 0)]); P['cR'] = .42 - .2 * br; v = spring(t - W_ - .75, .6, 10) if t > W_ + .75 else 0; s1 = math.sin((t - W_) * 21) * math.exp(-3.2 * max(0, t - W_))
            if u > 0: P = bl(P, dict(hL=(-.20, -.17, .20 + .03 * s1), hR=(.20, -.17, .20 - .03 * s1), dL=(-.35, -.1, 1), dR=(.35, -.1, 1), nL=(0, -1, .1), nR=(0, -1, .1), cL=.02, cR=.02), min(1.12, u))
            if v > 0: P = bl(P, dict(hL=(-.215, -.055, .165), dL=(-.25, -.05, 1), nL=(0, -1, .1), cL=.35, hR=(.33, -.16, .185 + .014 * math.sin((t - W_) * 15) * (t > W_ + 1.)), dR=(1, -.05, .42), nR=(0, 1, 0), cR=.75), min(1.05, v))      # that one: points at it and looks at us
            P['hz'] = .03 * u * (1 - .7 * clamp(v)) + .012 * br; P['hx'] = .012 * s1 - .035 * (1 - clamp(u)); P['blink'] = 1 - io(seg(t, W_, W_ + .09)) * (1 - blink(t, [W_ + .72])); P['ex'], P['ex2'], P['ek'] = 'happy', 'surprised', io(seg(t, W_, W_ + .08)) * (1 - .8 * clamp(v)); return P
        def fn(i, t):
            on = t >= R0; ri = any(a <= t < b for a, b in RG); gl.hide_render = not on; ji = math.sin(t * 150 + i * 1.7) if ri else 0; T.act(f, t, s_=1.); X.shot(i, 'on' if on else 'off', lambda: (blanket(m, .5 - .5 * math.cos(t / 1.7 * math.tau)), phone(on=on, at=(PH[0] + ji * .012, PH[1], PH[2] + (.02 if ri else 0) * abs(ji)), s=.62, rot=.12 + ji * .06)), split=False)
        X.run(fn, AR)
if S == 'tv':      # still there when television came, and dancing
    K = katu(lit=(), far=False, day=True, seventies=True, sky=[(.07, (1., .86, .66)), (.22, (.80, .84, .86)), (.42, (.42, .62, .86)), (.80, (.16, .36, .74))]); area((-4.5, -4.0, 6.5), (.6, 1.5, 1.2), 1500, .7, (1, .87, .66)); area((0, -5, 4), (0, 0, 1), 160, 4, (.70, .84, 1)); world((.50, .66, .92), .55); cam((-.78, -5.1, .46), (.13, .4, 1.40), 32, 3.2, (-.2, -.45, .9)); q = Vector(wpos(K, HIT)); X = Film('ep12', OUT, PCT, SAMP, c[8], c[9]); T = X.T; k = .92; at = (-.26, -.72, -.075); G0 = (at[0] + .225 * k, at[1] - .180 * k, at[2] + .90 * k); tip0 = q + Vector((-.012, -.05, -.02)); L = (tip0 + Vector((-.62, -.55, -.35)).normalized() * .10 - Vector(G0)).length; P_ = Pole(X, L, .50, 1.5); D0 = w(8, '1970') - c[8] - .10; TK = [.45, .75, 1.05]; KY = taps(TK, .12, .52, 0., .15, .10); BE = .40; note(tap=TK, disco=[D0 + BE * i for i in range(8) if D0 + BE * i < X.N / FPS - .1]); SP = D0 + 2 * BE; FK = [(0, 58, 42), (1.20, 58, 42), (1.45, 30, 0), (1.85, 30, 0), (D0 - .15, 0, 0), (SP, 0, 0), (SP + .62, 360, 360, lambda x: io(x) * .6 + x * .4), (9, 360, 360)]
    def ex(t, P):
        a = io(seg(t, 1.30, 1.50)) * (1 - io(seg(t, D0 - .15, D0))); db = P['bend'] / -.40; P = face(P, t, FK, .0); P['pitch'] += (-.30 * clamp(db, -.2, .5) + .06) * (t < 1.3); P['ex'], P['ex2'], P['ek'] = 'happy', 'curious', a; P['blink'] = blink(t, [1.55, 3.9]); u = io(seg(t, D0 - .18, D0 + .02)); sp = seg(t, SP, SP + .62) if t < SP + .62 else 0
        if u > 0:      # up, down, up, and round, and up: the arm, and the hips the other way
            ph = (t - D0) / BE; b = .5 - .5 * math.cos(math.pi * ph); b = b if ph > 0 else 0; sw = math.cos(math.pi * ph); s_ = math.sin(math.pi * sp) if sp else 0; Gd = Vector(at) + Vector((.37, -.12, .62)) * k; dd = (.03 + .02 * sw, .05, 1); G = Vector(P['gripR'][0]).lerp(Gd, u); d = Vector(P['gripR'][1]).lerp(Vector(dd), u).normalized(); P_.set(G, d); P.pop('gripL', None) if u > .3 else None
            if sp: P.pop('gripR'); P['hR'] = (.10, -.14, .06); P['dR'] = (-.3, -.6, .6); P['cR'] = .6      # lets go of the stick for one turn, it stands by itself that long
            else: P['gripR'] = (tuple(G), tuple(d))
            hi, lo = (-.23, -.12, .27), (.13, -.215, -.17); P['hL'] = mixp(mixp(hi, lo, b), (-.10, -.16, .10), s_); P['dL'] = mixp((-.55, -.15, 1), (.75, -.3, -.55), b); P['cL'] = .30; P['eL'] = (-.9, .3, -.7); P['hip'] = lerp(P['hip'], .055 * sw * (1 - s_), u); P['bend'] = lerp(P['bend'], -.10 * sw * (1 - s_), u); P['twist'] = lerp(P['twist'], .22 * sw * (1 - s_), u); P['crouch'] = P.get('crouch', 0) * (1 - u) + u * .55 * abs(math.sin(math.pi * ph)) * (1 - s_); P['sq'] = lerp(P['sq'], 1 + .02 * abs(sw) + .04 * s_, u); P['z'] += .05 * s_
            if not sp: P['fL'] = (-.02, 0, .05 * max(0, -sw) * u, .5 * max(0, -sw) * u); P['fR'] = (.02, 0, .05 * max(0, sw) * u, .5 * max(0, sw) * u)
            P['ex2'], P['ek'] = 'laughing', u; P['hx'] = P.get('hx', 0) + .016 * sw * u * (1 - s_)
        return P
    f = knock(X, P_, at, k, G0, tip0, lambda t: key(t, KY), None, ex); X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', props=[P_.o], split=False, ground=(.45, .40, -.075))), AR)
if S == 'loppu':      # goodbye, in the first sun: walks in, stops, turns to us
    K = katu(lit=(), far=False, day=True, sky=[(.07, (1., .62, .30)), (.20, (.98, .66, .50)), (.38, (.46, .56, .78)), (.80, (.14, .30, .62))]); area((-3.2, -5.0, 3.6), (.4, .5, 1.0), 620, .7, (1, .78, .52)); area((2, -5, 3), (0, 0, 1), 110, 3, (.66, .78, 1)); area((0, 10, 4), (0, 0, .6), 700, 3, (1, .66, .40)); world((.50, .56, .82), .45); cam((0, -5.4, .62), (0, 1.0, 1.62), 30, 2.8, (0, -.6, .9)); X = Film('ep12', OUT, PCT, SAMP, Q.end, Q.total); T = X.T; k = .92; W_ = Go(lambda t: (lerp(.95, 0, outc(seg(t, -.35, .95))), lerp(-.55, -.95, outc(seg(t, -.35, .95)))), 4., k, .30, .13, -.075, rest=lambda t: (0, 0)); note(step=[s_ for s_ in W_.steps if s_ < .9], hop=2.13)
    def f(t):
        P = W_.at(t); P = over(P, wave(t, .72, 1.75)) if .72 < t < 2.1 else P
        if t > 1.62: P = over({a: v for a, v in P.items() if a not in ('hL', 'hR', 'dL', 'dR', 'eL', 'eR', 'cL', 'cR')} if t > 1.95 else P, {a: v for a, v in jump(t, 1.62, .22, .42).items() if t > 1.95 or a not in ('hL', 'hR', 'cL', 'cR')})
        P = over(P, wave(t, 2.25, 9)) if t > 2.25 else P; P['ex2'], P['ek'] = 'laughing', io(seg(t, 1.6, 1.75)) * (1 - io(seg(t, 2.4, 2.7))); P['blink'] = blink(t, [1.05, 2.75]); return clean(P)
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, 'a', split=False, ground=(.35, .40, -.075))), AR)