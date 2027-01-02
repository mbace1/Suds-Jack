"""f13.py <shot> <out> <pct> <samples> [first last]: Onfim, the boy who drew on his homework"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bark import *
S, OUT, PCT, SAMP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); FR = range(int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else None
sc = start(1080, 1920, PCT, SAMP)
def toko_lantern(at, k, up=0., blink=0., sw=0., light=None, armL=None, s=1.):
    at = Vector(at); w = (.345, -.13 - .03 * up, .74 + .12 * up); savi(at=at, s=k, blink=blink, armR=((.300, -.03, .63 + .05 * up), w, (.2, -.25, .9)), gripR=True, armL=armL); hw = at + Vector((w[0] + .02, w[1] - .03, w[2] + .04)) * k; lantern((hw.x + .03 + sw, hw.y - .02, hw.z - .30 * k / .74), k / .74); return hw
def cave(front=62, lamp=(-.33, -.72, .50), e=150, side=105):      # raking light along the bark, and the candle
    point(lamp, e, (1, .58, .24), .018); area((-3.4, .2, 4.6), (.4, 1.7, 2.7), side, .5, (.55, .68, 1)); area((-2.4, -3.6, 2.6), (-.5, -.4, .7), front, .8, (.66, .78, 1)); world((.10, .13, .24), .30)
BL = {0: 0., 1: .55, 2: 1.}
def giant(grow=1., bow=0., boil=0, hgt=2.35, at=(.26, .85)):
    P, asp = tuohi_wire(HERE + '/tex/giant.png', (0, 0, 199, 228)); w = hgt * asp; P = [q if q[0][1] >= q[-1][1] else q[::-1] for q in P]; out = []
    for q in P:
        lo = 1 - max(y for _, y in q); a, b = lo * .62, lo * .62 + .38; g = min(1, max(0, (grow - a) / (b - a)))
        if g < .04: continue
        q = q[:max(12, int(len(q) * g))]; k = max(2, min(34, len(q) // 9)); out.append([q[int(j)] for j in np.linspace(0, len(q) - 1, k)])
    willow([[((x - .5) * w, y * hgt) for x, y in q] for q in out], at[0], at[1], .03 + hgt, 1., boil, lean=0., warp=lambda x, z: (x, z), r=.024)
if S == 'jatti':      # the giant draws itself
    bark_world(); cave(); cam((.05, -5.7, .95), (.05, .6, 1.80), 28, 2.8, (.0, .3, 1.)); X = Shot(OUT, PCT, SAMP)
    LP = (-.33, -.72, .50)
    for i in FR or range(76):
        j = i // 2 * 2 if i < 46 else i // 6 * 6; g = round(ease((j - 6) / 38), 3); bl = {20: 1, 21: 2, 22: 1, 58: 1, 59: 2, 60: 1}.get(i, 0); k = X.still(toko_lantern, dict(at=(-.62, -.55, 0), k=.74, up=[0, .5, 1][min(2, max(0, (i - 40) // 2))], blink=BL[bl]))
        if g < .02: X.only(i, k)
        else: X.frame(i, giant, dict(grow=g, bow=0., boil=j // 2 % 3), k, lamp=LP)
if S in ('nimi', 'kirjaimet', 'karkaa'):      # the hand that writes
    bark_world(); point((-.95, .55, 2.72), 46, (1, .60, .27), .03); area((-2.6, .9, 3.6), (.2, 1.75, 2.45), 120, .4, (.58, .70, 1)); area((1.4, -2.4, 3.2), (.0, 1.6, 2.4), 46, 1., (.80, .86, 1)); world((.12, .14, .24), .35); X = None
    T_ = 'ОНѲИМЕ' if S == 'nimi' else 'АБВГДЕЖ'; P, w, ends = text(T_); sc_ = 1.16 / w if S == 'nimi' else 1.84 / w; x0 = -w * sc_ / 2; z0 = 2.62 if S == 'nimi' else 2.86
    if S == 'nimi': cam((.02, -1.15, 2.30), (.02, 1.75, 2.40), 24, 4., (0, 1.75, 2.5))
    else: cam((.0, -1.75, 2.10), (.0, 1.75, 2.26), 22, 4., (0, 1.75, 2.5))
    X = Shot(OUT, PCT, SAMP)
    def b_(k, lift, P2=None, k2=0., away=0.):
        tip = carve(P, x0, z0, sc_, k, .0125) if k > 0 else Vector((x0, wally(x0, z0), z0))
        if P2 and k2 > 0: tip = carve([[tuple(q) for q in r] for r in P2], .0, 0., 1., k2, .0125)
        if away < 1: stylus(tip + Vector((away * 1.6, -away * .8, -away * 1.6)), lift)
    if S == 'nimi':
        for i in FR or range(67): j = i // 2 * 2; k = round(min(1, max(0, (j - 4) / 34)), 3); X.frame(i, b_, dict(k=k, lift=.03 if k in (0, 1) else 0, away=round(ease((j - 40) / 10), 2)), 'a', pad=.03)
    if S == 'kirjaimet':
        for i in FR or range(71): j = i // 2 * 2; k = round(min(1, max(0, (j - 2) / 62)), 3); X.frame(i, b_, dict(k=k, lift=.03 if k in (0,) else 0), 'a', pad=.03)
    if S == 'karkaa':      # the pen runs away from the line and becomes somebody
        fig = [[(.86, -2.70), (.93, -2.50), (.80, -2.36), (.52, -2.34), (.28, -2.28), (.12, -2.12), (.00, -1.985)], [(.0, -1.985), (-.13, -1.93), (-.17, -1.80), (-.12, -1.67), (.0, -1.62), (.12, -1.67), (.17, -1.80), (.13, -1.93), (.0, -1.985)], [(-.07, -1.86), (-.03, -1.86)], [(.04, -1.86), (.08, -1.86)], [(.0, -1.84), (.0, -1.75)], [(-.05, -1.70), (.06, -1.695)], [(-.11, -1.66), (-.15, -1.40), (-.13, -1.12), (-.24, -1.11)], [(.11, -1.66), (.14, -1.40), (.12, -1.12), (.23, -1.10)], [(-.13, -1.58), (-.38, -1.52), (-.52, -1.72), (-.50, -1.98)], [(-.62, -1.98), (-.38, -1.985)], [(-.62, -1.98), (-.63, -2.12)], [(-.54, -1.98), (-.545, -2.13)], [(-.46, -1.98), (-.46, -2.13)], [(-.385, -1.985), (-.38, -2.12)], [(.13, -1.58), (.38, -1.52), (.52, -1.70), (.52, -1.95)], [(.40, -1.95), (.64, -1.945)], [(.40, -1.95), (.39, -2.09)], [(.48, -1.95), (.475, -2.10)], [(.56, -1.948), (.56, -2.10)], [(.64, -1.945), (.65, -2.08)]]
        for i in FR or range(37): j = i // 2 * 2; X.frame(i, b_, dict(k=1, lift=0, P2=fig, k2=round(min(1, max(0, (j - 4) / 26)), 3), away=0), 'a', pad=.03)
if S in ('peto', 'hevonen', 'kirje', 'oma', 'loppu'):
    bark_world(); cave(lamp=(-.95, -1.75, 1.05) if S == 'kirje' else (-.33, -.72, .50), side=130)
if S == 'hevonen':      # a horse with two riders, from the great drawing
    cam((.05, -5.7, .95), (.05, .6, 1.62), 30, 2.8, (.0, .3, 1.)); X = Shot(OUT, PCT, SAMP); P, asp = tuohi_wire(HERE + '/tex/horse.png', (0, 0, 294, 116)); H = .92; P = [[((x - .5) * H * asp, y * H) for x, y in q] for q in P]
    P = [[q[int(j)] for j in np.linspace(0, len(q) - 1, max(2, min(30, len(q) // 9)))] for q in P]
    def b_(x, z, rk, boil): willow(P, x, .75, .10 + H + z, 1., boil, r=.018, warp=lambda a, b: (a, b + rk * a))
    for i in FR or range(22): p = i / 6 * math.tau; k = X.still(toko_lantern, dict(at=(-.70, -.75, 0), k=.62, up=1., blink=BL[{12: 1, 13: 2, 14: 1}.get(i, 0)])); X.frame(i, b_, dict(x=round(1.30 - .062 * i, 3), z=round(.16 * max(0, math.sin(p)), 3), rk=round(.07 * math.cos(p), 3), boil=i % 3), k, lamp=(-.33, -.72, .50))
if S == 'peto':      # I am a wild beast
    cam((.05, -5.7, .95), (.05, .6, 1.66), 28, 2.8, (.0, .3, 1.)); X = Shot(OUT, PCT, SAMP); A = [q for k in ('vartalo', 'paa', 'kieli', 'jalat', 'hanta', 'laatikko') for q in PETO[k]]; s_ = .0225; GX = -.70
    def tk(scare, blink): toko_lantern((-.84 - .10 * scare, -.62, .10 * math.sin(math.pi * scare) if 0 < scare < 1 else 0), .66, scare, blink, armL=None if scare < .3 else ((-.33, -.04, .78), (-.36, -.12, .98), (-.15, -.2, 1)))
    def b_(z, sq, boil, kt):
        willow(A, GX, .80, .05 + 106 * s_ + z, s_, boil, r=.023, warp=lambda a, b: (a, b * (1 - sq)))
        if kt > 0: carve([[(x - 24, y - 33) for x, y in q] for q in ZVERE], -.76, 3.40, .046, kt, .015)
    for i in FR or range(59):
        z = {4: 2.2, 5: 1.5, 6: .8, 7: .25, 8: 0, 9: .10, 10: .06, 11: 0}.get(i, 0 if i > 11 else None); j = i // 2 * 2
        k = X.still(tk, dict(scare=round(min(1, max(0, (i - 7) / 3)), 2), blink=BL[{8: 2, 9: 1, 30: 1, 31: 2, 32: 1}.get(i, 0)]))
        if z is None: X.only(i, k)
        else: X.frame(i, b_, dict(z=z, sq={8: .10, 9: 0, 11: .04}.get(i, 0), boil=(j // 4) % 3 if i > 11 else 0, kt=round(min(1, max(0, (j - 24) / 22)), 3)), k, lamp=(-.33, -.72, .50))
if S == 'kirje':      # greetings from Onfim to Danilo
    cam((.05, -5.0, .95), (.05, .4, 1.36), 31, 2.8, (.0, -.3, .9)); X = Shot(OUT, PCT, SAMP); LT = [text(t) for t in ('ПОКЛОНО', 'ѾНѲИМА', 'КО ДАНИЛѢ')]
    DAN = [[(0, -.0), (-.16, .06), (-.21, .22), (-.15, .37), (0, .43), (.15, .37), (.21, .22), (.16, .06), (0, 0)], [(-.09, .16), (-.05, .16)], [(.05, .16), (.09, .16)], [(0, .18), (0, .28)], [(-.07, .33), (.0, .355), (.08, .325)], [(-.12, .42), (-.17, .75), (-.15, 1.18), (-.28, 1.20)], [(.12, .42), (.17, .75), (.15, 1.18), (.28, 1.20)]]
    ARM = lambda u, s: [[(s * .15, .52), (s * (.36 + .06 * u), .58 - .12 * u), (s * (.46 + .02 * u), .74 - .56 * u)]] + [[(s * (.46 + .02 * u) + dx * .8, .74 - .56 * u), (s * (.46 + .02 * u) + dx * 1.1, .74 - .56 * u + (.11 if u < .5 else -.12))] for dx in (-.075, -.025, .025, .075)] + [[(s * (.46 + .02 * u) - .07, .74 - .56 * u), (s * (.46 + .02 * u) + .07, .74 - .56 * u)]]
    def card(p, tilt, s=1.):
        E = grp('kirje', p, 0, s); before = set(bpy.data.objects); o, _ = sheet(.74, [(0, i * .02) for i in range(24)], barkmat('kb', (.7, .5), (.80, .52, .28)), 30, name='card', bend=lambda x, y, z, u, v: (x, y - .16 * (2 * u - 1) ** 2 * .35 + .012 * noise.noise(Vector((x * 6, z * 6, 1))), z - .23)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .012; m = mat('groove', (.045, .018, .007), .95, spec=.1); cy = lambda x: -.056 * (x / .37) ** 2 * 1. - .010
        for r, (P, w, _) in enumerate(LT): k = min(.56 / w, .108); [sweep([((a * k - w * k / 2), cy(a * k - w * k / 2), .165 - r * .135 - b * k) for a, b in smooth(q, .3)], [.0062] * len(smooth(q, .3)), m, n=max(4, len(q) * 6), seg=8) for q in P]
        for o in set(bpy.data.objects) - before: o.parent = E
        E.rotation_euler = (-.10, tilt, 0)
    def b_(give, joy, hop, blink, boil):
        a = ease(give); savi(at=(-.50, -.45, 0), s=.80, blink=blink, armL=((-.36, -.06, .60), (-.475 + .10 * a, -.34, .50), (.30, -.55, .60)) if give < 1 else ((-.330, -.03, .80), (-.350, -.10, 1.0), (-.10, -.12, 1)), armR=((.36, -.06, .60), (.475 + .02 * a, -.34, .50 + .20 * a), (-.30 + .9 * a, -.55, .60)) if give < 1 else ((.330, -.03, .80), (.350, -.10, 1.0), (.10, -.12, 1)))
        p0, p1 = Vector((-.50, -.80, .43)), Vector((.62, -.42, .56)); card(tuple(p0.lerp(p1, a) + Vector((0, 0, .16 * math.sin(math.pi * a) + hop))), -.05 + .12 * a, 1.)
        willow(DAN + ARM(joy, -1) + ARM(joy, 1), .64, -.05, 1.28 + hop, 1.02, boil, r=.021)
    LP = (-.33, -.72, .50); bl = lambda i: BL[{14: 1, 15: 2, 16: 1, 52: 1, 53: 2, 54: 1}.get(i, 0)]
    def full(**q): b_(**q)
    for i in FR or range(59):
        j = i // 2 * 2; g = 0. if i < 26 else round(min(1, (j - 24) / 10), 2); hp = round(.10 * abs(math.sin((j - 38) / 6 * math.pi)), 3) if 38 <= i < 50 else 0.; X.only(i, X.still(full, dict(give=g, joy=1. if i >= 36 else (.5 if i >= 34 else 0.), hop=hp, blink=bl(i), boil=0 if hp else (i // 12) % 2)))
if S == 'novgorod':
    town(); area((-3.2, -4.5, 4.2), (0, 0, .5), 230, 1.2, (.58, .70, 1)); area((0, 10.5, 5.5), (0, 0, .6), 620, 3.0, (1, .55, .32)); area((2.5, 4.5, 6.), (0, 7, 2.5), 420, 1.5, (1, .66, .44)); world((.07, .10, .22), .7); [haze(y, 12, 3.4, (.86, .50, .40), a, .40) for y, a in ((2.6, .10), (4.6, .18), (6.4, .22))]; cam((0, -4.9, .92), (0, 2.0, 1.62), 27, 2.8, (0, -1.1, .7)); lp = point((.0, -1.2, .5), 38, (1, .58, .24), .02); X = Shot(OUT, PCT, SAMP)
    for i in FR or range(35): X.frame(i, toko_lantern, dict(at=(-.12, -1.25, .035), k=.70, up=round(.5 + .5 * math.sin(i // 3 * 3 / 9 * math.tau / 2), 2), blink=BL[{12: 1, 13: 2, 14: 1, 28: 1, 29: 2, 30: 1}.get(i, 0)]), 'a', ground=(.12, .10, .05))
if S == 'maa':      # down in the wet ground, layer on layer
    cam((0, -5.6, 1.5), (0, 0, 1.30), 31, 5., (0, -.5, 1.)); area((-2.6, -4.2, 4.6), (0, 0, 1.6), 260, 1., (1, .86, .70)); area((3, -4, 1.0), (0, 0, .6), 70, 1.6, (.60, .74, 1)); world((.30, .36, .50), .40); backdrop([(.0, (1., .80, .56)), (.30, (.98, .78, .58)), (.45, (.62, .70, .80)), (.75, (.22, .40, .70))], 3.6, 14, 9, -1.5, .95); X = Shot(OUT, PCT, SAMP)
    COL = [(.120, .058, .030), (.058, .044, .038), (.190, .105, .050), (.090, .082, .080), (.140, .078, .040), (.050, .036, .030), (.150, .090, .050), (.075, .062, .055)]; HGT = [.42, .34, .36, .32, .34, .36, .40, .44]
    def layer(i, z, sq=0.):
        random.seed(20 + i); m = mat('maa%d' % i, COL[i], .38 if i % 2 else .55, coat=.35 if i % 2 else .1, bumps=(('thumb', 3.5, .8, .05), ('noise', 14, .6, .02), ('noise', 60, .4, .004)), vary=.35, vscale=4); h = HGT[i] * (1 - sq); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=90, y_segments=14, size=.5)
        for v in bm.verts: x, t = v.co.x * 3.6, v.co.y + .5; bump = .035 * noise.noise(Vector((x * 1.4, i * 3.7 + (1 if t > .5 else 0) * 0, 5))); v.co = (x, -.50 - .035 * math.sin(math.pi * t) ** .5 - .045 * noise.noise(Vector((x * 2.5, t * 2 + i, 1))), z + t * h + (bump if t > .02 else 0))
        me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); mkob('l', me, m); box(m, (0, .0, z + h * .5), (3.6, .98, h * .96), .02)
        st = mat('kivi', (.30, .28, .26), .6, bumps=(('noise', 9, .5, .02),), vary=.3); lg = mat('log', (.20, .105, .050), .75, bumps=(('noise', 18, .7, .010),), vary=.5)
        if i in (1, 3, 5): [cyl(lg, (-1.75 + k * .185, -.70, z + h - .045), (-1.75 + k * .185, .3, z + h - .045), .075, 24, .006) for k in range(20)]      # the old street, under the next one
        else: [ball(random.uniform(.03, .075), (random.uniform(-1.5, 1.5), -.60, z + h * random.uniform(.25, .75)), st, (1.3, .7, .9), lump=.012, seg=32) for _ in range(5)]
    def scroll(z, s=1.): m = barkmat('sb', (.8, .5), (.80, .50, .26)); P = [(.80, 0)] ; o, _ = sheet(.86, [(0, i * .01) for i in range(90)], m, 24, name='roll', bend=lambda x, y, zz, u, v: (x, -.60 - (.060 + .055 * v) * math.cos(v * 10.5) , z + .115 + (.060 + .055 * v) * math.sin(v * 10.5))); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .008
    def b_(n, slide, hop, blink):      # the next layer comes in from the side, and he hops up onto it
        z = HGT[0]
        for i in range(1, n + 1):
            n0 = set(bpy.data.objects); layer(i, z)
            if i == n and slide:
                for o in set(bpy.data.objects) - n0: o.location.x += slide
            z += HGT[i]
        savi(at=(.45, -.15, z + hop + .02), s=.62, blink=blink, armR=((.320, -.03, .74), (.350, -.12, .92), (.10, -.2, 1)), armL=((-.320, -.03, .74), (-.350, -.12, .92), (-.10, -.2, 1)) if hop > .05 else None)
    layer(0, 0.); layer(5, -.36); layer(6, -.76); layer(7, -1.20); scroll(HGT[0] - .02)
    for i in FR or range(66):
        n, sl, hp = 0, 0., 0.
        for k, t0 in enumerate((14, 24, 33, 42)):
            if i >= t0 - 3: n = k + 1; u = i - t0; sl = {-3: 3.3, -2: 2.1, -1: .9}.get(u, 0.); hp = {-3: .10, -2: .26, -1: .30, 0: .16, 1: 0.}.get(u, 0.)
        X.frame(i, b_, dict(n=n, slide=sl, hop=hp, blink=BL[{6: 1, 7: 2, 8: 1, 54: 1, 55: 2, 56: 1}.get(i, 0)]), 'a')
def face_lines():      # Toko's own face, one line at a time, to be scratched
    P = []
    for k in ('eyeL', 'eyeR', 'mouthOuter', 'mouthInner'): Q = [((a - FCX) / FW, (b - FCY) / FW) for a, b in zip(F[k][0::2], F[k][1::2])][::3]; P.append(Q + [Q[0]])
    return P
if S in ('oma', 'loppu'):
    cam((.05, -5.7, .95), (.05, .6, 1.70), 28, 2.8, (.0, .3, 1.)); X = Shot(OUT, PCT, SAMP)
    def b_(k, wave, blink, boil):
        giant(1., 0., boil, 1.75, (-.62, 1.05)); s_ = .0118; willow([q for kk in ('vartalo', 'paa', 'jalat', 'hanta', 'laatikko', 'kieli') for q in PETO[kk]], .28, 1.0, .05 + 106 * s_, s_, boil, r=.016)
        if k > 0: carve(TF, .02, 3.18, 1., k, .019)
        a = ((.330, -.03, .82), (.350 + .04 * wave, -.10, 1.02), (.10 + .25 * wave, -.12, 1)); savi(at=(.02, -.62, 0), s=.80, blink=blink, armR=a if S == 'loppu' else ((.32, -.03, .80), (.335, -.12, .99), (.05, -.2, 1)) if wave else None, armL=((-.32, -.03, .80), (-.335, -.12, .99), (-.05, -.2, 1)) if S == 'oma' and wave else None); lantern((-.42, -.80, 0), .9)
    TF = [[(x * 1.12, y * 1.12) for x, y in q] for q in face_lines()]
    for i in FR or range(38 if S == 'loppu' else 76):
        if S == 'loppu': X.only(i, X.still(b_, dict(k=1, wave=[0, 1, 0, -1][i // 2 % 4], blink=BL[{14: 1, 15: 2, 16: 1}.get(i, 0) if i // 2 % 4 == 0 else 0], boil=0)))
        else:
            j = i // 2 * 2; k_ = round(min(1, max(0, (j - 6) / 36)), 3); pl = X.still(b_, dict(k=0, wave=1 if k_ >= 1 else 0, blink=BL[{50: 1, 51: 2, 52: 1}.get(i, 0)], boil=0))
            if k_ > 0: X.frame(i, lambda k: carve(TF, .02, 3.18, 1., k, .019), dict(k=k_), pl, pad=.03)
            else: X.only(i, pl)
print('done', S)
