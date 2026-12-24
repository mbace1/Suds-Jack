"""f14.py <shot> <out> <pct> <samples> [first last]: 30. helmikuuta, the day that existed once"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import *
S, OUT, PCT, SAMP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); FR = range(int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else None
sc = start(1080, 1920, PCT, SAMP); BL = {0: 0., 1: .55, 2: 1.}
REST_R = ((.292, .01, .645), (.318, -.06, .500), (.04, -.2, -1)); REST_L = ((-.292, .01, .645), (-.318, -.06, .500), (-.04, -.2, -1)); UP_R = ((.300, -.03, .74), (.345, -.14, .92), (.15, -.55, .8)); UP_L = ((-.300, -.03, .74), (-.345, -.14, .92), (-.15, -.55, .8)); HI_R = ((.320, -.03, .80), (.36, -.10, 1.0), (.25, -.15, 1)); HI_L = ((-.320, -.03, .80), (-.36, -.10, 1.0), (-.25, -.15, 1)); SHR_R = ((.330, -.02, .66), (.45, -.14, .76), (.80, -.45, .35)); SHR_L = ((-.330, -.02, .66), (-.45, -.14, .76), (-.80, -.45, .35))
ARMS = dict(rest=(REST_L, REST_R), upR=(REST_L, UP_R), upL=(UP_L, REST_R), hiR=(REST_L, HI_R), hiL=(HI_L, REST_R), both=(HI_L, HI_R), shrug=(SHR_L, SHR_R))
def toko(at, s=.92, arms='rest', blink=0., hat=False, wave=0):
    a = ARMS[arms] if not wave else (REST_L, ((.325, -.03, .80), (.360 + .035 * (wave - 2), -.10, 1.0), (.10 + .25 * (wave - 2), -.12, 1)))
    sukeltaja(at=at, s=s, blink=blink, armL=a[0], armR=a[1])
    if hat: at = Vector(at); m = mat('hat', lin('#c3372a'), .6, bumps=(('noise', 40, .3, .003),)); g = mat('hatg', lin('#ffc400'), .5); z = at.z + (1.115 + .318) * s; cyl(m, (at.x, at.y, z - .03), (at.x, at.y, z + .30), .115, 48, .002, r2=.006); [torus(.115 - .105 * t, .009, (at.x, at.y, z - .03 + .33 * t), g) for t in (.0, .32, .62)]; ball(.034, (at.x, at.y, z + .31), g, lump=.008, seg=24)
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
            if y < 0 and abs(xx - .56) < .50 and zz < 1.75: continue
            if y > -2.6: ball(rad, (xx, y, zz), m, lump=.004, lscale=40, seg=12)
        if heap > .02:
            for (cx, cy, rr, sx, sy, sz) in ((-.45, 1.15, .62, 1.0, 1.0, .42), (-.30, .72, .55, 1.25, .9, .26), (.10, .40, .50, 1.3, .8, .16), (-.45, .45, .34, 1.1, 1, .20)): ball(rr * (.45 + .55 * heap), (cx, cy + .35 * (1 - heap), -.02), m, (sx, sy, sz), lump=.05, lscale=2.4, seg=96)
    def tk(arms='rest', blink=0., wave=0): toko((.56, -.40, 0), .98, arms, blink, False, wave)
    if S == 'sivu':
        cam((.0, -6.3, 3.05), (.0, 1.2, 3.42), 27, 14., (0, 1.2, 3.4)); X = Shot(OUT, PCT, SAMP)
        for g in gold: g.hide_render = True
        flap_(.0)
        for i in FR or range(65):
            k = round(min(1, max(0, (i - 43) / 9)), 3)
            if k > 0: X.frame(i, ring_, dict(k=k), 'a')
            else: X.only(i, 'a')
    else:
        ring_(); cam((.04, -6.3, 1.45), (.0, .8, 2.62), 26, 9., (.45, .2, 1.)); X = Shot(OUT, PCT, SAMP)
        def b_(hinge, f, heap): flap_(hinge); flakes(f, heap) if f >= 0 else None
        for i in FR or range(66 if S == 'ovi' else 38):
            if S == 'ovi':
                bl = {12: 1, 13: 2, 14: 1, 58: 1, 59: 2, 60: 1}.get(i, 0); k = X.still(tk, dict(arms='rest' if i < 44 else 'upL', blink=BL[bl])); r = {24: .05, 25: .02, 28: .06, 29: .02, 32: .08, 33: .03, 36: .10, 37: .04, 39: .12, 40: .05, 42: .45, 43: .95, 44: 1.32, 45: 1.10, 46: 1.18}.get(i, .012 if i < 42 else 1.15); f = (i - 42) if i >= 42 else -1; f = f if f < 0 else f // 2 * 2; X.frame(i, b_, dict(hinge=r, f=f, heap=round(ease((i // 2 * 2 - 42) / 14), 2) if i >= 42 else 0.), k)
            else: k = X.still(tk, dict(arms='rest', blink=BL[{14: 1, 15: 2, 16: 1}.get(i, 0) if i // 2 % 4 == 0 else 0], wave=[2, 3, 2, 1][i // 2 % 4])); X.frame(i, b_, dict(hinge=1.15, f=46 + i // 4 * 4, heap=1.), k)
if S == 'sekaisin':      # the calendar loses its head
    room(); light(); camR(); X = Shot(OUT, PCT, SAMP); N_ = ['h28', 'm1', 'h17', 'h30', 'h21', 'h29', 'p11', 'h24', 'h19', 'p21']
    def b_(f):
        FRONT(N_[(f // 4) % 10]); r = random.Random(3)
        for j in range(11):
            ph, sp, rad, zz = r.uniform(0, math.tau), r.uniform(.85, 1.25), r.uniform(.75, 1.15), r.uniform(.5, 3.0); a = ph + sp * f / 12 * 2.6; k = min(1, max(0, (f - j * 1.6) / 6))
            if k <= 0: continue
            p = Vector((-.05 + rad * math.cos(a), .10 + .62 * math.sin(a), zz + .25 * math.sin(a * 2 + j))); p.z = max(p.z, 1.95 + .3 * math.sin(j)) if p.y < .45 and abs(p.x + .05) < .70 else p.z; p = Vector((CX, CY - .1, CZ + CH / 2)).lerp(p, ease(k)); leaf(N_[j % 10], tuple(round(c, 3) for c in p), .46, (.5 * math.sin(a * 1.7 + j), .45 * math.sin(a * 1.3 + 2 * j), -.55 * math.sin(a) + .3 * math.sin(j)), .45)
    for i in FR or range(50): f = i // 2 * 2; k = X.still(toko, dict(at=(-.05, -.35, 0), s=.92, arms='both' if i >= 26 else 'rest', blink=BL[{16: 1, 17: 2, 18: 1, 40: 1, 41: 2}.get(i, 0)])); X.frame(i, b_, dict(f=f), k)
def fly(png, u, side=1):      # a leaf torn off: up, over and out. u 0..1
    e = u ** 1.3; p = Vector((CX + side * (.10 * u + 1.7 * e), CY - .06 - 1.5 * u, CZ + CH / 2 + .30 * math.sin(math.pi * min(1, u * 1.2)) - 1.25 * u * u)); leaf(png, tuple(round(c, 3) for c in p), CW * (1 - .25 * u), (-1.0 * math.sin(math.pi * u), .3 * u, -side * (.15 + 1.1 * u)), .25 + .75 * math.sin(math.pi * min(1, u + .1)))
if S == 'v1700':      # 28, 29, and the leap day goes
    room(); tag('1700'); light(); camR(); X = Shot(OUT, PCT, SAMP)
    def b_(front, torn, u): FRONT(front); fly(torn, u) if torn else None
    for i in FR or range(75):
        t1, t2 = 26, 52; fr, tn, u = ('h28', None, 0.) if i < t1 else ('h29', 'h28', (i - t1 + 1) / 9) if i < t1 + 8 else ('h29', None, 0.) if i < t2 else ('m1', 'h29', (i - t2 + 1) / 9) if i < t2 + 8 else ('m1', None, 0.)
        k = X.still(toko, dict(at=TP, arms='upR' if t1 - 3 <= i < t1 + 5 or t2 - 3 <= i < t2 + 5 else 'shrug' if i > 64 else 'rest', blink=BL[{12: 1, 13: 2, 14: 1, 44: 1, 45: 2, 46: 1}.get(i, 0)])); X.frame(i, b_, dict(front=fr, torn=tn, u=round(u, 3)), k)
if S == 'sota':      # then the war came
    room(); tag('1704'); light(); camR(); X = Shot(OUT, PCT, SAMP); FRONT('h29'); br = mat('gun', (.80, .46, .15), .26, 1., bumps=(('noise', 30, .25, .004),), vary=.4, vscale=7); wd = mat('gunw', (.30, .12, .045), .5, bumps=(('noise', 12, .4, .01),), vary=.3); GP = Vector((.62, -.95, .30)); gd = Vector((-.10, .62, .52)).normalized()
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
    def b_(rec, g): cannon(rec); smoke(g) if g > 0 else None
    for i in FR or range(49): j = i // 2 * 2; g = 0. if i < 30 else round(ease((j - 28) / 12), 3); X.frame(i, b_, dict(rec={30: .16, 31: .13, 32: .08, 33: .04}.get(i, 0.), g=g), X.still(toko, dict(at=TP, arms='rest' if i < 30 else 'both' if i < 40 else 'shrug', blink=BL[{12: 1, 13: 2, 14: 1, 30: 2, 31: 2, 32: 1}.get(i, 0)])))
if S == 'kolme':      # the same morning in three countries
    oak = room(cal=False); light(); cam((.0, -6.2, 1.42), (.0, .6, 1.72), 30, 5., (.1, .5, 1.6)); W3 = .70; X3 = (-.87, .0, .87); Z3 = 2.05; X = Shot(OUT, PCT, SAMP)
    def b_(st):
        for j, (x, n, t) in enumerate(zip(X3, ('p10', 'p11', 'p21'), ('VENAJA', 'RUOTSI', 'TANSKA'))):
            if st[j] is None: continue
            before = set(bpy.data.objects); board(oak, x, Z3, W3); leaf(n, (x, CY - .008, Z3 + W3 * 1100 / 1800), W3); tag(t, x, Z3 + .80, .62)
            for o in set(bpy.data.objects) - before:
                if o.parent is None: o.location.z += st[j]
    for i in FR or range(43): st = [None if i < t else {0: 1.2, 1: .35, 2: 0, 3: .05}.get(i - t, 0) for t in (3, 7, 11)]; X.frame(i, b_, dict(st=st), X.still(toko, dict(at=(0, -.35, 0), s=.92, arms='shrug' if i >= 26 else 'rest', blink=BL[{18: 1, 19: 2, 20: 1}.get(i, 0)])))
if S == 'kuningas':
    oak = room(cal=False); light(); camR(); X = Shot(OUT, PCT, SAMP); im = bpy.data.images.load(HERE + '/tex/kaarle.jpg'); g = mat('kulta', (.78, .46, .13), .34, .95, bumps=(('noise', 26, .8, .012), ('noise', 80, .4, .003)), vary=.35, vscale=9)
    def b_(rot, dz):
        E = grp('taulu', (.16, 1.30, 3.05 + dz)); before = set(bpy.data.objects); w, h = 1.42, 1.42 * 1216 / 932; m = bpy.data.materials.new('kuva'); m.use_nodes = True; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; p = nt.nodes['Principled BSDF']; nt.links.new(t.outputs['Color'], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .5; nt.links.new(t.outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .35; plane(m, (0, -.035, -h / 2 - .16), w, h, (math.pi / 2, 0, 0))
        for (x, z, a, b) in ((0, -.10, w + .30, .15), (0, -h - .22, w + .30, .15), (-w / 2 - .07, -h / 2 - .16, .14, h - .02), (w / 2 + .07, -h / 2 - .16, .14, h - .02)): box(g, (x, -.05, z), (a, .13 if not x else .12, b), .035, seg=5); box(g, (x * .945, -.10, z if x else (-.155 if z > -1 else -h - .165)), (a * .93 if not x else .035, .05, b * .93 if x else .035), .012)
        crn = [ball(.062 - .010 * abs(k), (k * .115, -.08, .05 - .018 * abs(k)), g, (1, .6, 1.2), lump=.012, seg=28) for k in range(-3, 4)]; cyl(oak, (-.35, -.0, -.05), (0, -.02, .42), .006, 10, 0); cyl(oak, (.35, -.0, -.05), (0, -.02, .42), .006, 10, 0)
        for o in set(bpy.data.objects) - before: o.parent = E
        E.rotation_euler.y = rot
    for i in FR or range(42): u = i - 4; dz = {0: 1.6, 1: .7, 2: 0, 3: .06}.get(u, 0.); rot = 0. if u < 2 else round(.075 * math.exp(-(u - 2) / 7) * math.cos((u - 2) * 1.15), 3); rot = rot if u < 24 else 0.; X.frame(i, b_, dict(rot=rot, dz=dz), X.still(toko, dict(at=(-.62, -.55, 0), s=.86, arms='hiR' if i >= 16 else 'rest', blink=BL[{10: 1, 11: 2, 12: 1, 30: 1, 31: 2, 32: 1}.get(i, 0)]))) if u >= 0 else X.only(i, X.still(toko, dict(at=(-.62, -.55, 0), s=.86, arms='rest', blink=0.)))
if S == 'lisaa':      # one more leaf
    room(); tag('1712'); light(); camR(); FRONT('h29'); X = Shot(OUT, PCT, SAMP); A0 = Vector((-.40, -.62, 1.02)); A1 = Vector((CX, CY - .022, CZ + CH / 2))
    def b_(u, sq):
        e = ease(u); p = A0.lerp(A1, e) + Vector((0, -.25 * math.sin(math.pi * e), .55 * math.sin(math.pi * e))); leaf('h30', tuple(round(c, 3) for c in p), .42 + (CW - .42) * e, (-.20 * (1 - e) + sq, .0, -.10 * (1 - e)), .30 * (1 - e) + sq)
    for i in FR or range(43): u = round(min(1, max(0, (i - 16) / 8)), 3); X.frame(i, b_, dict(u=u, sq={24: .10, 25: .05, 26: .02}.get(i, 0.)), X.still(toko, dict(at=TP, arms='both' if i >= 27 else 'upR' if i >= 15 else 'rest', blink=BL[{8: 1, 9: 2, 10: 1, 34: 1, 35: 2, 36: 1}.get(i, 0)])))
if S == 'katoaa':      # eleven days in one night
    room(); tag('1753'); n0 = set(bpy.data.objects); light(); dayL = set(bpy.data.objects) - n0; n0 = set(bpy.data.objects); light(1., True); nitL = set(bpy.data.objects) - n0; wd_, wn_ = bpy.data.worlds[-2], bpy.data.worlds[-1]; camR(); X = Shot(OUT, PCT, SAMP)
    def tod(night):
        for o in dayL: o.hide_render = night
        for o in nitL: o.hide_render = not night
        bpy.context.scene.world = wn_ if night else wd_
    def b_(front, F_, night):
        FRONT(front)
        for (png, u, s) in F_: fly(png, u, s)
    for i in FR or range(102):
        night = 62 <= i < 94; tod(night); T0 = 68; q = (i - T0) / 1.9; F_ = []
        if i < T0: fr = 'h17'
        else:
            n = min(12, int(q) + 1); fr = 'm1' if n >= 12 else 'h%d' % (17 + n)
            for j in range(12): u = (q - j) / 5.2; F_ += [('h%d' % (17 + j), round(u, 2), (-1) ** j)] if 0 <= u < 1 else []
        k = X.still(lambda night, **a: toko(**a), dict(night=night, at=TP, arms='both' if i >= 96 else 'rest', blink=1. if night and i < 90 else BL[{20: 1, 21: 2, 22: 1, 40: 1, 41: 2, 42: 1, 61: 2, 60: 1}.get(i, 0)])); X.frame(i, b_, dict(front=fr, F_=F_, night=night), k)
if S == 'kakku':      # when is the party?
    oak = room(); light(.8); camR(); FRONT('h30'); X = Shot(OUT, PCT, SAMP); tx, ty = .62, -.62; cl = mat('cloth', (.80, .78, .72), .9, sheen=.3, bumps=(('noise', 7, .6, .02), ('noise', 120, .3, .002))); sp = mat('sponge', (.42, .20, .075), .9, bumps=(('noise', 40, 1., .012),), vary=.3); ic = mat('icing', (.92, .82, .80), .35, sss=.3, coat=.3, bumps=(('noise', 5, .3, .01),)); rd = mat('berry', lin('#b3121c'), .25, coat=.6, bumps=(('noise', 30, .3, .003),)); pl = mat('plate', (.88, .88, .86), .2, coat=.6)
    cyl(oak, (tx, ty, 0), (tx, ty, .50), .05, 32); cyl(oak, (tx, ty, 0), (tx, ty, .04), .22, 48, .01); cyl(cl, (tx, ty, .50), (tx, ty, .54), .42, 64, .012); cyl(pl, (tx, ty, .54), (tx, ty, .555), .33, 64, .006)
    for z, r in ((.555, .27), (.70, .27)): cyl(sp, (tx, ty, z), (tx, ty, z + .12), r, 64, .015); cyl(ic, (tx, ty, z + .115), (tx, ty, z + .150), r * 1.03, 64, .015)
    for i in range(14): a = i * math.tau / 14; ball(.030, (tx + .225 * math.cos(a), ty + .225 * math.sin(a), .872), rd, lump=.003, seg=24); ball(.034, (tx + .27 * math.cos(a), ty + .27 * math.sin(a), .80 - .02 * (i % 3)), ic, (1, 1, 1.5 + .4 * (i % 3)), lump=.004, seg=24)
    cyl(mat('wax', lin('#1149A6'), .5, sss=.4), (tx, ty, .85), (tx, ty, 1.06), .017, 24, .003); lp = point((tx, ty, 1.12), 20, (1, .62, .26), .03)
    def b_(k): ball(.021, (tx + .006 * (k - 1), ty, 1.105), mat('flame', (1, .62, .20), .5, emit=22.), (1, 1, 1.9 + .15 * k), seg=24).visible_shadow = False
    for i in FR or range(70): X.frame(i, b_, dict(k=[0, 1, 2, 1][i // 3 % 4]), X.still(toko, dict(at=(-.42, -.45, 0), s=.92, arms='shrug' if i >= 40 else 'rest', blink=BL[{14: 1, 15: 2, 16: 1, 34: 1, 35: 2, 36: 1, 60: 1, 61: 2, 62: 1}.get(i, 0)], hat=True)), pad=.09)
print('done', S)
