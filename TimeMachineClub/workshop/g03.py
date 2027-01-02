"""g03.py <shot> <out> <pct> <samples> [first last step]: Kuume. Toko in three paintings, and the word that changes a letter"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cameo import *
S, OUT, PCT, SAMP, AR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]; Q = Cue('ep03'); c, w = Q.c, Q.w; start(1080, 1920, PCT, SAMP, int(os.environ.get('TH', '4'))); k = .9
if S == 'rako':      # out of the crack in time, onto the side of the bed; is he hot?
    t0 = .95; X = Cameo('ep03', OUT, PCT, SAMP, t0, c[1] + .3, floor=None); T = X.T; area((-3.2, -4.2, 3.6), (0, 0, .8), 520, 1.0, (1, .74, .46)); area((3, -3, 2.0), (0, 0, .8), 70, 2, (.62, .70, 1)); world((.30, .22, .16), .45); LA = .56; note(OUT, whirl=.02, thud=[LA], hop=w(0, 'joku') - t0); JO = w(0, 'joku') - t0; FK = [(0, 200, 200), (LA, -10, -24, lambda x: x), (LA + .30, -36, -48), (JO - .22, -36, -48), (JO, 14, 4), (JO + 1.05, 14, 4), (JO + 1.30, -34, -50), (9, -34, -50)]
    def f(t):
        u = seg(t, 0, LA); P = face(idle(t, 1.), t, FK, .0) if t > LA else dict(idle(t, 1.), turn=RD(key(t, [(0, 380), (LA, -10)])), yaw=RD(key(t, [(0, 340), (LA, -24)]))); P = bl(P, DANGLE, io(seg(t, LA - .22, LA))); P['at'] = (.10 * (1 - u) ** 2 * 2, .0, .36); P['z'] = (1 - u) * .55 + .70 * u * (1 - u) * 2; q = imp(t, LA, 1., .4, 15); P['sq'] = 1 - .11 * q + .06 * math.sin(math.pi * u); sw = math.sin(t * 5.2) * .5 * (t > LA); P['fL'] = (P['fL'][0], P['fL'][1] - .05 * sw, P['fL'][2], P['fL'][3] - .3 * sw); P['fR'] = (P['fR'][0], P['fR'][1] + .05 * sw, P['fR'][2], P['fR'][3] + .3 * sw)
        d = 1 - io(seg(t, LA + .04, LA + .30)); P = bl(P, dict(hL=(-.24, -.08, .20), hR=(.24, -.08, .20), dL=(-.5, -.1, 1), dR=(.5, -.1, 1), cL=.03, cR=.03), d); a = on(t, LA + .42, JO - .10, .2, .16); P = bl(P, FACEP, a) if a > 0 else P; P['pitch'] += .10 * a
        v = spring(t - JO + .04, .5, 12) if t > JO - .04 else 0
        if v > 0: s1 = math.sin((t - JO) * 7) * math.exp(-1.4 * (t - JO)); v *= 1 - io(seg(t, JO + 1.0, JO + 1.2)); P = bl(P, dict(hR=(.13 + .03 * s1, -.17, .23), dR=(.10 + .3 * s1, -.15, 1), nR=(0, -1, .1), cR=.55), min(1.06, v)); a = io(seg(t, JO + 1.2, JO + 1.45)); P = bl(P, THINK, a); P['pitch'] += .10 * a      # somebody! but who?
        P['ex'], P['ex2'], P['ek'] = 'surprised', 'curious' if t < JO - .1 else 'happy', io(seg(t, LA + .1, LA + .3)); P['blink'] = blink(t, [LA + .20, JO + .5]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k * lerp(.12, 1, outc(seg(t, -.05, LA - .08)))), X.shot(i)), AR)
if S == 'kivi':      # on the rock above Helsinki: lies and looks at the town, and up he flies
    t0 = c[5] - .2; X = Cameo('ep03', OUT, PCT, SAMP, t0, c[6] + .3); T = X.T; area((-3.4, -3.0, 4.6), (0, 0, .5), 640, 1.4, (1, .95, .86)); area((3, -4, 2.0), (0, 0, .6), 130, 2, (.86, .90, 1)); world((.80, .76, .68), .55); KU = w(5, 'kuollut') - t0; UP = KU - .10; note(OUT, hop=UP + .40); FK = [(0, 90, 42), (.9, 90, 42), (1.15, 90, 58), (UP - .35, 90, 58), (UP + .28, 6, 0), (9, 6, 0)]
    def f(t):
        P = face(idle(t, 2.), t, FK) if t > UP else dict(idle(t, 2.), turn=tw(t, FK)[0], yaw=tw(t, FK)[1]); b = 1 - io(seg(t, UP, UP + .20)); P['at'] = (0, 0, 0)
        if b > 0:
            s1, s2 = math.sin(t * 5.5), math.sin(t * 5.5 + math.pi); P = bl(P, dict(BELLY, hL=(-.015, -.215, .215), hR=(.015, -.215, .215), dL=(.25, -.1, 1), dR=(-.25, -.1, 1), nL=(0, 1, 0), nR=(0, 1, 0), cL=.35, cR=.35), b); P['fL'] = (0, .10 * b, .10 * b, (1.6 + .55 * s1) * b); P['fR'] = (0, .10 * b, .10 * b, (1.6 + .55 * s2) * b); P['hz'] = P.get('hz', 0) + .008 * math.sin(t * 3)
        if t > UP - .05: j = jump(t, UP + .02, .34, .40); P = over(P, legs(j)); v = spring(t - UP - .10, .5, 13) if t > UP + .10 else 0; s1 = math.sin(t * 26) * .02 * math.exp(-1.6 * max(0, t - UP)); P = bl(P, dict(HEAD, hL=(-.135, -.10, .30 + s1), hR=(.135, -.10, .30 - s1)), min(1.08, v)); P['bend'] += .05 * math.sin((t - UP) * 5) * clamp(v)
        P['ex'], P['ex2'], P['ek'] = 'curious', 'surprised', io(seg(t, UP - .12, UP)); P['blink'] = blink(t, [.8, UP + .9]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, ground=(1.5, .7, 0), pad=.07)), AR)
if S == 'mitta':      # on the edge of the table, with a thermometer from the old days: shake it down, read it
    t0 = c[12] - .2; MA = w(12, 'sanatkin') - .45; X = Cameo('ep03', OUT, PCT, SAMP, t0, MA + .3, floor=None); T = X.T; area((-2.8, -3.6, 4.4), (0, 0, .7), 560, 1.6, (.98, .97, 1)); area((3, -4, 2.0), (0, 0, .7), 110, 2, (1, .90, .76)); world((.42, .46, .50), .55); note(OUT, step=[.62, .86, 1.10], hop=MA)
    gm = mat('lasi', (.86, .92, .95), .08, spec=.8, coat=1.); rd = mat('elohopea', lin('#c8281e'), .3, emit=.25); bk = mat('asteikko', (.95, .92, .84), .6); G_ = [cyl(bk, (0, 0, -.10), (0, 0, .30), .024, 24, .004), cyl(gm, (0, -.016, -.08), (0, -.016, .29), .014, 20, .004), cyl(rd, (0, -.030, -.09), (0, -.030, .10), .0075, 12, .002), ball(.030, (0, -.006, -.125), rd, seg=24)]; E_ = grp('mittari', (0, 0, 0)); [setattr(o, 'parent', E_) for o in G_]; [X.prop(o) for o in G_]; FK = [(0, -34, -30), (.55, -34, -30), (1.30, -20, -10), (1.55, -6, 34), (9, -6, 34)]
    def f(t):
        P = face(idle(t, 3.), t, FK, .03); P = bl(P, DANGLE, 1.); P['at'] = (0, 0, .36); sw = math.sin(t * 4.6) * .5; P['fL'] = (P['fL'][0], P['fL'][1] - .05 * sw, P['fL'][2], P['fL'][3] - .3 * sw); P['fR'] = (P['fR'][0], P['fR'][1] + .05 * sw, P['fR'][2], P['fR'][3] + .3 * sw); a = on(t, .45, 1.30, .14, .16); fl = sum(bump(t, q, .20) for q in (.56, .80, 1.04)); r = io(seg(t, 1.30, 1.55)); th = lerp(.35, -1.15, clamp(fl)) * a + .15 * (1 - a); at = Vector((0, 0, .36)); ct, st = math.cos(P['turn']), math.sin(P['turn']); L_ = lambda v: tuple(Vector((v[0] * ct - v[1] * st, v[0] * st + v[1] * ct, v[2])) * k + at); G = L_((.30 + .03 * r, -.20 - .02 * r, .74 - .06 * fl + .04 * r)); d = Vector((math.sin(th) * ct, math.sin(th) * st, math.cos(th))).normalized(); P['gripR'] = (G, tuple(d)); E_.matrix_world = Matrix.Translation(Vector(G) - d * .23) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(-th * 0, 4, 'Z') @ Matrix.Scale(k, 4); P['hL'] = (-.12, -.02, -.235); P['pitch'] += .04 + .06 * r; P['bend'] += .05 * fl * a
        P['ex'], P['ex2'], P['ek'] = 'happy', 'curious', r; P['blink'] = blink(t, [.25, 1.42]); return P
    X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, props=[G_])), AR)
if S == 'sana':      # KUUMA, and one letter is changed: KUUME
    X = Film('ep03', OUT, PCT, SAMP, c[8], c[10], bounces=3); T = X.T; D_ = c[10] - c[8]; V, Y_, KI, H1, H2 = [q - c[8] for q in (w(8, 'vaihtoi'), w(8, 'yhden'), w(8, 'kirjaimen'), w(9, 'kuuma'), w(9, 'kuume'))]
    wall = mat('seina', lin('#12783a'), .92, bumps=(('noise', 3, .5, .03), ('noise', 30, .5, .005)), vary=.28, vscale=1.3); plane(wall, (0, 1.5, 3), 14, 10, (math.pi / 2, 0, 0)); oak = mat('oak', (.30, .150, .060), .45, bumps=(('noise', 9, .4, .012),), vary=.35, coat=.3)
    for i in range(12): box(oak, (0, -3.0 + i * .40, -.02), (12, .392, .04), .006)
    box(oak, (0, 1.46, .10), (14, .07, .20), .012); area((-3.0, -3.8, 4.8), (0, .4, .9), 760, .8, (1, .86, .66)); area((3.2, -3.8, 2.4), (0, 0, .6), 170, 2, (.66, .78, 1)); world((.26, .36, .34), .4); cam((.0, -6.2, 1.25), (.0, .3, 1.16), 35, 6., (0, 0, .5))
    H = .47; ir = mat('rauta', (.055, .055, .062), .42, .75, bumps=(('noise', 26, .6, .006), ('noise', 90, .4, .002)), vary=.5, vscale=6); b = ir.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .075, .006, 1); kylma = mat('kylma', (.055, .055, .062), .42, .75, bumps=(('noise', 26, .6, .006),), vary=.5, vscale=6); LT = [letter(ch, H, kylma if ch == 'A' else ir) for ch in 'KUUMAE']; gap = .10 * H; tot = sum(e['w'] for e, _ in LT[:5]) + 4 * gap; x = -tot / 2; XS = []
    for e, _ in LT[:5]: XS.append(x + e['w'] / 2); x += e['w'] + gap
    XS.append(XS[4] - (LT[4][0]['w'] - LT[5][0]['w']) / 2); YL = -.12
    for (e, o), q in zip(LT, XS): e.location = (q, YL, 0); [X.prop(z) for z in o]
    # a giant thermometer on the wall
    tz, th = 1.62, 1.50; box(mat('lauta', (.80, .74, .60), .7, vary=.15), (0, 1.40, tz + th / 2 - .05), (.46, .05, th + .42), .03); gl = mat('lasi', (.90, .95, .97), .06, trans=.0, coat=1.); cyl(gl, (0, 1.34, tz), (0, 1.34, tz + th), .062, 40, .02); rd = mat('neste', (.72, .020, .012), .25, emit=.12); bulb = X.prop(ball(.115, (0, 1.31, tz - .04), rd, seg=40)); col = X.prop(cyl(rd, (0, 0, 0), (0, 0, 1), .040, 24, 0)); ink = mat('viiva', (.05, .04, .04), .8)
    for j in range(13): box(ink, (.145, 1.372, tz + .22 + j * .095), (.10 if j % 4 == 0 else .055, .006, .012), .001)
    note(OUT, step=[.25, .55, .85, 1.15], thud=[KI + .30], whoosh=V + .28, crash=V + 1.0, sizzle=H1, hop=H2 + .42); AX = XS[4]; PY = .27; W_ = Go(lambda t: (lerp(1.75, AX - .02, outc(seg(t, 0, 1.45)) * .35 + io(seg(t, 0, 1.45)) * .65), PY), D_ + 1, k, .25, .10, rest=lambda t: (-18, -8), lim=48); FK = [(1.6, -18, -8), (V - .30, -18, -8), (V - .10, 0, 0), (V + .34, 0, 0), (V + .46, 24, 30), (Y_ - .05, 24, 30), (Y_ + .14, 60, 40), (Y_ + .40, 0, 0), (KI + .50, 0, 0), (KI + .72, -20, -34), (H1, -20, -34), (H2, -10, 8), (9, -10, 8)]; EU, ED = Y_ + .10, KI + .30
    TA = V + .30
    def apos(t):      # where the old letter is
        p = Vector((AX, YL, 0)).lerp(Vector((AX, PY - .26, .52)), io(seg(t, V - .10, V + .22))); u = max(0, t - TA); return p + Vector((1.9 * u, .9 * u, 3.4 * u - 4.6 * u * u))
    def efrom(t):      # the new letter: up from behind him, over, down
        a, b_, c_ = seg(t, EU, EU + .34), seg(t, EU + .34, ED - .16), seg(t, ED - .16, ED); p = Vector((AX + .10, PY + .10, -.62)).lerp(Vector((AX, PY - .26, .56)), io(a)).lerp(Vector((XS[5], YL, .30)), io(b_)); return p.lerp(Vector((XS[5], YL, 0)), inc(c_))
    def f(t):
        P = clean(W_.at(t)); P = face(P, t, FK, .03) if t > 1.6 else P; P['at'] = (W_.p(t)[0], PY, 0); u = on(t, .95, V - .22, .2, .16); P = bl(P, THINK, u) if u > 0 else P
        q = on(t, V - .34, TA + .30, .16, .24)      # that one has to go: up, and over the shoulder
        if q > 0:
            e = apos(min(t, TA)); wd = LT[4][0]['w'] / 2; go_ = io(seg(t, TA - .03, TA + .14))
            for q_, sg in (('L', -1), ('R', 1)): P = reach(P, q_, tuple(Vector((e.x + sg * (wd * .62 + .035), e.y + .04, max(.12, e.z + H * .40))).lerp(Vector((AX + sg * .20, PY + .16, 1.10)), go_)), q, k); P['d' + q_] = (-sg * .15, -.45 + .8 * go_, .9); P['n' + q_] = (-sg, 0, 0); P['c' + q_] = lerp(.35, .02, go_)
            P['pitch'] += (.12 * (1 - io(seg(t, V, V + .2))) - .20 * io(seg(t, V + .1, TA))) * q; P['crouch'] += .35 * q * (1 - io(seg(t, V, V + .25))); P['sq'] += .04 * go_ * q
        dn = io(seg(t, Y_ - .08, Y_ + .12)) * (1 - io(seg(t, EU + .12, EU + .38))); P['crouch'] += 1.5 * dn; P['pitch'] += .25 * dn
        h_ = io(seg(t, EU - .04, EU + .10)) * (1 - io(seg(t, ED + .04, ED + .20)))
        if h_ > 0:
            e = efrom(t); wd = LT[5][0]['w'] / 2; zz = max(.12, e.z + H * .52)
            for q_, sg in (('L', -1), ('R', 1)): P = reach(P, q_, (e.x + sg * (wd + .035), e.y + .04, zz), h_, k); P['d' + q_] = (-sg * .15, -.45, .9); P['n' + q_] = (-sg, 0, 0); P['c' + q_] = .35
            P['sq'] += .03 * on(t, EU + .2, ED - .1); P['pitch'] += .16 * io(seg(t, ED - .2, ED)) * h_
        pt_ = on(t, ED + .22, H1 - .10, .14, .14)
        if pt_ > 0: tp = abs(math.sin((t - ED) * 9)); P = reach(P, 'L', (XS[5] - .02, YL, H + .10 + .07 * tp), pt_, k); P['dL'] = (.2, -1, 0); P['nL'] = (0, 0, -1); P['cL'] = .1; P = bl(P, dict(hR=HIPS['hR'], dR=HIPS['dR'], eR=HIPS['eR'], cR=.7), pt_)
        lean = on(t, H1 - .12, H2 + .02, .14, .05)      # leans on it. it is hot
        if lean > 0: P = reach(P, 'L', (XS[5] - .02, YL + .01, H + .085), lean, k); P['dL'] = (.2, -1, 0); P['nL'] = (0, 0, -1); P['cL'] = .1; P['bend'] -= .12 * lean
        if t > H2: v = spring(t - H2, .45, 14); P = over(P, legs(jump(t, H2 - .04, .26, .40))); s1 = math.sin((t - H2) * 34) * math.exp(-1.6 * (t - H2)); bw = io(seg(t, H2 + .62, H2 + .82)); P = bl(P, dict(hL=(-.24 + .05 * s1, -.14, .16), dL=(-.4 + .8 * s1, -.2, 1), cL=.02, hR=(.22, -.10, .12), dR=(.5, -.2, .9), cR=.05), min(1.1, v)); P = bl(P, dict(hL=(.0, -.245, .13), dL=(.45, -.15, .9), nL=(-.3, 1, 0), cL=.15, hR=(-.02, -.20, .03), dR=(-.4, -.3, .9), cR=.55), bw)      # blows on his fingers
        P['ex'], P['ex2'], P['ek'] = 'happy', 'thinking' if t < V - .2 else 'proud' if t < H2 - .03 else 'surprised' if t < H2 + .75 else 'laughing', on(t, .95, V - .22) if t < V - .2 else on(t, ED, H2) if t < H2 - .03 else 1.; P['blink'] = blink(t, [.6, V + .5, H1 - .3]); return P
    def world_(t):
        E = LT[4][0]; E.location = apos(t); u = max(0, t - TA); E.rotation_euler = (-2.5 * u, 6.5 * u, 0); [setattr(o, 'hide_render', t > TA + 1.2) for o in LT[4][1]]
        E = LT[5][0]; sh = t < EU; [setattr(o, 'hide_render', sh) for o in LT[5][1]]; p = efrom(t); E.location = p; E.rotation_euler = (0, .10 * math.sin(t * 9) * on(t, EU, ED, .1, .2), 0)
        ht = .30 * io(seg(t, H1 - .1, H1 + .5)) + .70 * io(seg(t, H2 - .10, H2 + .25)); b.inputs['Emission Strength'].default_value = ht * (.80 + .07 * math.sin(t * 13)); b.inputs['Emission Color'].default_value = (1, .035 + .125 * ht, .002 + .01 * ht, 1); lv = .30 + .10 * io(seg(t, H1 - .1, H1 + .4)) + .72 * (spring(t - H2 + .05, .5, 9) if t > H2 - .05 else 0); L_ = lv * 1.25; col.matrix_world = Matrix.Translation((0, 1.268, tz + L_ / 2)) @ Matrix.Diagonal((1, 1, L_, 1))
    def fn(i, t): world_(t); T.act(f, t, s_=k); X.shot(i, 'a', props=[sum([o for _, o in LT], []), [bulb, col]], split=True, ground=(.25, .30, 0))
    X.run(fn, AR)
