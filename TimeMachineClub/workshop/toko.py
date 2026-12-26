"""toko.py: kid Toko as a stop-motion puppet. nukke = wool, felt and rubber boots · savi = plasticine · sukeltaja = the time diver"""
from kit3d import *
BLUE, GREEN = lin('#1149A6'), lin('#12783a')
def grp(name, loc, rot=0., s=1.): e = bpy.data.objects.new(name, None); link(e); e.location = loc; e.rotation_euler.z = rot; e.scale = (s, s, s); return e
def own(fn):      # everything made inside belongs to one empty
    def w(*a, at=(0, 0, 0), turn=0., s=1., **k):
        before = set(bpy.data.objects); info = fn(*a, **k); e = grp('toko', at, turn, s)
        for o in set(bpy.data.objects) - before - {e}:
            if o.parent is None: o.parent = e
        return e, info
    return w
def hand(p, d, m, side, s=1., grip=False, fz=0):
    """a mitten hand with a thumb and three soft fingers. p wrist, d direction"""
    p, d = Vector(p), Vector(d).normalized(); u = Vector((0, -1, 0)); u = (u - d * u.dot(d)).normalized(); a = d.cross(u) * side; O = []; L = lambda *q: tuple(p + d * q[0] * s + a * q[1] * s + u * q[2] * s)
    O.append(sweep([L(-.02, 0, 0), L(.05, 0, 0), L(.11, 0, .005)], [(.036 * s, .030 * s), (.056 * s, .036 * s), (.052 * s, .032 * s)], m, n=24, up=tuple(u), lump=.004))
    for k, y in enumerate((-.036, 0, .036)):
        P = [L(.10, y, 0), L(.155, y * 1.12, .004), L(.205, y * 1.2, .010)] if not grip else [L(.10, y, 0), L(.150, y, .022), L(.142, y, .072), L(.098, y, .080)]
        O.append(sweep(P, [.0235 * s, .0225 * s, .020 * s] if not grip else [.0235 * s] * 4, m, seg=28, n=22, up=tuple(u)))
    P = [L(.035, -.045, .005), L(.075, -.088, .014), L(.115, -.098, .022)] if not grip else [L(.035, -.04, .01), L(.075, -.062, .045), L(.105, -.03, .078)]
    O.append(sweep(P, [.026 * s, .024 * s, .021 * s], m, seg=28, n=20, up=tuple(u))); return O
def watch(p, d, brass, dial, ink, strap, s=1.):
    p, d = Vector(p), Vector(d).normalized(); u = Vector((0, -1, 0)); u = (u - d * u.dot(d)).normalized(); sweep([tuple(p - d * .018 * s), tuple(p + d * .018 * s)], [.056 * s, .056 * s], strap, n=8, cap=(0, 0), solid=.007 * s); c = p + u * .066 * s; cyl(brass, c - u * .012 * s, c + u * .012 * s, .046 * s, bevel=.006); cyl(dial, c + u * .0121 * s, c + u * .0141 * s, .038 * s, bevel=0)
    a = d.cross(u); cyl(ink, c + u * .016 * s, c + u * .016 * s + d * .026 * s, .0028 * s, bevel=0); cyl(ink, c + u * .016 * s, c + u * .016 * s + a * .018 * s, .0028 * s, bevel=0); cyl(brass, c - a * .046 * s, c - a * .060 * s, .009 * s, bevel=.002)
@own
def nukke(head=BLUE, armL=None, armR=None, gripL=False, gripR=False, stance=.12, egg=True, hair=True, blink=0., lean=0., legL=(0, 0), legR=(0, 0), watch_=True):
    """wool jumper, yellow quilted vest, corduroy, rubber boots. arms: (elbow, wrist, hand direction) from the shoulder at +-.17, .80"""
    skin = mat('head', head, .34, coat=.35, sss=.08, bumps=(('noise', 3.2, .05, .02),), vary=.07, vscale=2.); felt = mat('hand', head, .85, sheen=.7, bumps=(('noise', 60, .5, .004),)); white = mat('white', (.93, .92, .88), .30, coat=.4); wool = mat('wool', (.020, .022, .030), .95, sheen=.6, bumps=(('rib', (30, 30), .9, .010), ('noise', 160, .4, .002))); sleeve = mat('sleeve', (.020, .022, .030), .95, sheen=.6, bumps=(('rib', (13, 26), .9, .009), ('noise', 160, .4, .002))); rib = mat('rib', (.026, .028, .038), .95, sheen=.6, bumps=(('cord', (22, 0), .9, .012), ('noise', 140, .4, .002)))
    vest = mat('vest', lin('#FFC400'), .42, sheen=.25, bumps=(('noise', 9, .35, .012), ('noise', 45, .30, .003)), vary=.10); lining = mat('lining', (.72, .33, .02), .7); cordu = mat('cord', (.030, .034, .055), .9, sheen=.5, bumps=(('cord', (34, 0), .8, .007),)); rubber = mat('boot', (.90, .88, .82), .26, coat=.5, bumps=(('noise', 5, .15, .01),)); sole = mat('sole', tuple(c * .9 for c in head), .5); brass = mat('brass', (.86, .56, .20), .22, 1., bumps=(('noise', 30, .15, .003),)); dial = mat('dial', (.95, .93, .85), .4); ink = mat('ink', (.02, .02, .02), .5); strap = mat('strap', (.26, .10, .035), .6, bumps=(('noise', 40, .4, .004),)); steel = mat('zip', (.65, .66, .68), .28, 1.)
    # legs and boots
    for s in (-1, 1):
        x = s * stance; dy, dz = legL if s < 0 else legR; n0 = set(bpy.data.objects); L_ = sweep([(s * .075, 0, .46), (s * .10, -.01 + dy * .45 - dz * .5, .33 + dz * .45), (x, dy, .17 + dz)], [(.088, .092), (.074, .078), (.078, .082)], cordu, n=40, cap=(1, 0), lump=.010, lscale=9)
        n1 = set(bpy.data.objects)
        sweep([(x, .0, .065), (x, .0, .15), (x, .0, .235)], [(.070, .076), (.074, .080), (.090, .096)], rubber, n=30, cap=(0, 0), solid=.010); sweep([(x, .0, .213), (x, .0, .240)], [(.0945, .1005), (.0955, .1015)], sole, n=8, cap=(0, 0), solid=.007)
        sweep([(x, .075, .058), (x, .0, .062), (x * 1.04, -.095, .054), (x * 1.06, -.165, .050)], [(.062, .056), (.074, .066), (.080, .062), (.066, .050)], rubber, n=44, up=(0, 0, 1)); sweep([(x, .078, .016), (x, .0, .016), (x * 1.04, -.095, .016), (x * 1.06, -.172, .016)], [(.066, .017), (.079, .017), (.086, .017), (.072, .017)], sole, n=44, up=(0, 0, 1))
        for o in set(bpy.data.objects) - n1: o.location = (0, dy, dz)
    # jumper, collar, hem
    b = sweep([(0, 0, .42), (0, 0, .52), (0, -.004, .66), (0, 0, .80), (0, .004, .875)], [(.158, .122), (.170, .132), (.164, .126), (.138, .106), (.080, .078)], wool, n=70, seg=96, cap=(1, 0)); sweep([(0, 0, .405), (0, 0, .455)], [(.166, .130), (.174, .137)], rib, n=12, cap=(0, 0), solid=.012); col = sweep([(0, .004, .845), (0, .002, .885), (0, .0, .930), (0, .0, .938), (0, .0, .895)], [(.098, .094), (.088, .086), (.092, .090), (.102, .100), (.106, .104)], rib, n=40, seg=96, cap=(0, 0))
    if hair: fuzz(b, 7000, .013, m=wool)
    # vest: a shell with an open front, blown up between the seams
    A0, A1 = -math.pi / 2 + .34, 1.5 * math.pi - .34
    def puff(t, a): k = abs(math.sin(math.pi * 5.0 * t)) ** .55; e = min(1, (a - A0) / .16, (A1 - a) / .16); return .955 + .115 * k * (e ** .5 if e > 0 else 0) + .012 * noise.noise(Vector((math.cos(a) * 5, math.sin(a) * 5, t * 14)))
    v = sweep([(0, 0, .435), (0, 0, .56), (0, -.002, .69), (0, .002, .79), (0, .006, .852)], [(.196, .158), (.204, .166), (.197, .158), (.172, .136), (.112, .108)], vest, n=110, seg=150, cap=(0, 0), arc=(A0, A1), mod=puff, solid=.018)
    sweep([(0, .008, .842), (0, .010, .885), (0, .012, .925)], [(.122, .118), (.128, .124), (.142, .138)], vest, n=26, seg=110, cap=(0, 0), arc=(A0 + .12, A1 - .12), mod=lambda t, a: 1 + .07 * math.sin(math.pi * t) ** .6, solid=.020)
    for s in (-1, 1):      # zip teeth, pockets, a stitched flap
        for i in range(34): t = i / 33; z = .445 + t * .395; a = -math.pi / 2 + s * .335; rx, ry = np.interp(z, [.435, .56, .69, .79, .852], [.196, .204, .197, .172, .112]), np.interp(z, [.435, .56, .69, .79, .852], [.158, .166, .158, .136, .108]); box(steel, (rx * math.cos(a), ry * math.sin(a) - .010, z), (.011, .010, .0062), .0015, (0, 0, 0), 1)
        box(vest, (s * .120, -.147, .560), (.082, .020, .030), .009, (0, 0, s * .52)); ball(.0075, (s * .1225, -.1615, .5575), brass, (1, .6, 1), seg=20)
    # arms
    for s, arm, grip in ((-1, armL, gripL), (1, armR, gripR)):
        el, wr, dr = arm or ((s * .262, .012, .665), (s * .285, -.055, .535), (s * .05, -.22, -1)); a = sweep([(s * .118, .002, .802), (s * .178, .004, .775), el, wr], [(.066, .062), (.070, .068), (.060, .060), (.054, .054)], sleeve, n=70, cap=(1, 0), up=(0, 1, 0), lump=.012, lscale=10); d = (Vector(wr) - Vector(el)).normalized(); w = Vector(wr); sweep([tuple(w - d * .012), tuple(w + d * .028)], [(.058, .058), (.056, .056)], rib, n=8, cap=(0, 0), solid=.009); H = hand(w + d * .035, dr, felt, s, 1., grip)
        if hair: fuzz(a, 3500, .012, m=sleeve); [fuzz(h, 500, .006, m=felt) for h in H]
        if s < 0 and watch_: watch(w - d * .045, d, brass, dial, ink, strap)
    # neck and head
    sweep([(0, 0, .86), (0, -.002, .93), (0, -.004, 1.0)], [.070, .064, .070], skin, n=20, cap=(0, 0)); a, b_, c, zc = (.262, .232, .305, 1.235) if egg else (.272, .236, .272, 1.215); tp = (lambda z: 1 - .085 * max(0, -z) ** 1.4 - .055 * max(0, z) ** 2) if egg else (lambda z: 1.)
    h = ball(1., (0, 0, 0), skin, seg=128)
    for v_ in h.data.vertices: k = tp(v_.co.z); v_.co = (v_.co.x * a * k, v_.co.y * b_ * k, v_.co.z * c)
    h.location = (0, 0, zc); dep = lambda x, z: -b_ * tp((z - zc) / c) * math.sqrt(max(.0004, 1 - (x / (a * tp((z - zc) / c))) ** 2 - ((z - zc) / c) ** 2)); face_on(dep, zc + (.035 if egg else 0), .335 if egg else .355, white, .016, .006, .0042, blink=blink)
    return dict(top=zc + c)
@own
def savi(head=BLUE, armL=None, armR=None, gripL=False, gripR=False, blink=0.):
    """plasticine: fat simple forms, thumb prints, a seam where two colours were pressed together"""
    P = lambda n, c, k=0.: mat(n, c, .52, sss=.12, bumps=(('thumb', 7, .75, .030), ('noise', 38, .30, .006), ('noise', 150, .25, .0015)), vary=.10 + k, vscale=4.); skin, white, black, yel, shoe = P('c1', head), P('c2', (.90, .88, .82)), P('c3', (.022, .022, .026)), P('c4', lin('#FFC400')), P('c5', (.88, .86, .80)); sole = P('c6', head)
    for s in (-1, 1): sweep([(s * .085, 0, .36), (s * .10, 0, .24), (s * .115, 0, .10)], [.094, .086, .088], black, n=30, lump=.016, lscale=7); sweep([(s * .115, .075, .062), (s * .12, -.03, .070), (s * .125, -.135, .062)], [(.080, .060), (.100, .074), (.092, .062)], shoe, n=36, up=(0, 0, 1), lump=.012, lscale=9); sweep([(s * .115, .080, .015), (s * .12, -.03, .015), (s * .125, -.145, .015)], [(.084, .018), (.106, .018), (.098, .018)], sole, n=30, up=(0, 0, 1), lump=.006, lscale=10)
    sweep([(0, 0, .36), (0, 0, .50), (0, 0, .66), (0, 0, .78)], [(.170, .140), (.196, .160), (.176, .142), (.105, .098)], black, n=60, lump=.016, lscale=6); sweep([(0, 0, .40), (0, 0, .52), (0, 0, .66), (0, 0, .755)], [(.200, .168), (.214, .178), (.194, .160), (.140, .124)], yel, n=60, seg=90, cap=(0, 0), arc=(-math.pi / 2 + .42, 1.5 * math.pi - .42), solid=.030, lump=.014, lscale=7)
    for s in (-1, 1): box(yel, (s * .128, -.180, .505), (.092, .030, .070), .014, (0, 0, s * .55), 4); ball(.015, (s * .0, -.205 + .0, .56 + .07 * s), P('btn', (.88, .86, .80)), (1, .5, 1), seg=24)
    torus(.098, .034, (0, .004, .795), black)
    for s, arm, grip in ((-1, armL, gripL), (1, armR, gripR)):
        el, wr, dr = arm or ((s * .275, .01, .62), (s * .300, -.06, .47), (s * .04, -.2, -1)); sweep([(s * .13, 0, .735), (s * .19, 0, .715), el, wr], [.074, .072, .062, .056], black, n=50, cap=(1, 0), lump=.014, lscale=8); d = (Vector(wr) - Vector(el)).normalized(); hand(Vector(wr) + d * .015, dr, skin, s, 1.28, grip)
    sweep([(0, 0, .77), (0, 0, .88)], [.072, .070], skin, n=10, cap=(0, 0)); a, zc = .300, 1.105; h = ball(1., (0, 0, 0), skin, seg=128)
    for v in h.data.vertices: v.co = Vector((v.co.x * a, v.co.y * a * .86, v.co.z * a)) * (1 + .020 * noise.noise(v.co * 2.2 + Vector((4, 1, 2))))
    h.location = (0, 0, zc); face_on(lambda x, z: -a * .86 * math.sqrt(max(.0004, 1 - (x / a) ** 2 - ((z - zc) / a) ** 2)) - .003, zc, .400, white, .030, .011, .0050, blink=blink); return dict(top=zc + a)
@own
def sukeltaja(head=BLUE, armL=None, armR=None, gripL=False, gripR=False, blink=0.):
    """the time diver: padded canvas, brass, a glass bowl, and a clock where a diver has his pressure gauge"""
    canvas = mat('canvas', (.80, .72, .56), .9, sheen=.3, bumps=(('noise', 7, .5, .02), ('noise', 90, .55, .003)), vary=.16); pad = mat('pad', head, .8, sheen=.4, bumps=(('noise', 8, .5, .015), ('noise', 80, .5, .003))); brass = mat('brass', (.86, .54, .19), .24, 1., bumps=(('noise', 6, .12, .02), ('noise', 45, .2, .003)), vary=.35, vscale=7); skin = mat('head', head, .34, coat=.35, sss=.08); white = mat('white', (.93, .92, .88), .30, coat=.4); rub = mat('rub', (.030, .028, .028), .55); dial = mat('dial', (.96, .92, .80), .4, emit=.35); ink = mat('ink', (.02, .02, .02), .5); red = mat('red', lin('#c3372a'), .4); glass = mat('glass', (1, 1, 1), .0, trans=1.); glass.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.08; cream = mat('cream', (.86, .80, .66), .85, bumps=(('noise', 80, .5, .003),))
    q = lambda N, k=.09: (lambda t, a: .95 + k * abs(math.sin(math.pi * N * t)) ** .55)
    for s in (-1, 1): sweep([(s * .085, 0, .44), (s * .105, -.005, .31), (s * .115, 0, .15)], [(.106, .108), (.094, .098), (.098, .102)], canvas, n=90, mod=q(5), lump=.008, lscale=9); sweep([(s * .115, 0, .150), (s * .115, 0, .195)], [(.108, .112), (.110, .114)], brass, n=8, cap=(0, 0), solid=.010); sweep([(s * .115, .085, .070), (s * .118, -.02, .078), (s * .122, -.13, .066)], [(.078, .068), (.096, .082), (.088, .066)], pad, n=44, up=(0, 0, 1), lump=.006); sweep([(s * .115, .092, .020), (s * .118, -.02, .020), (s * .122, -.142, .020)], [(.084, .022), (.103, .022), (.095, .022)], rub, n=36, up=(0, 0, 1)); torus(.070, .012, (s * .121, -.150, .062), brass, (1.25, 0, 0), (1.12, .8, 1))
    sweep([(0, 0, .42), (0, 0, .54), (0, 0, .68), (0, 0, .79)], [(.180, .150), (.202, .170), (.192, .160), (.150, .134)], canvas, n=110, seg=90, mod=q(4, .07), lump=.008, lscale=6); sweep([(0, 0, .455), (0, 0, .490)], [(.196, .166), (.200, .170)], mat('belt', (.23, .10, .045), .6, bumps=(('noise', 40, .4, .004),)), n=8, cap=(0, 0), solid=.014); box(brass, (0, -.186, .473), (.074, .018, .054), .008)
    cyl(brass, (0, -.150, .645), (0, -.196, .645), .088, 64, .010); cyl(dial, (0, -.1965, .645), (0, -.1985, .645), .072, 64, 0)
    for i in range(12): a = i * math.tau / 12; cyl(ink, (.060 * math.sin(a), -.1995, .645 + .060 * math.cos(a)), (.050 * math.sin(a), -.1995, .645 + .050 * math.cos(a)), .0030, 12, 0)
    cyl(ink, (0, -.2005, .645), (.026, -.2005, .674), .0042, 12, 0); cyl(red, (0, -.2015, .645), (-.012, -.2015, .697), .0032, 12, 0); ball(.008, (0, -.202, .645), brass, seg=16)
    for s in (-1, 1): sweep([(s * .150, .10, .46), (s * .165, .155, .60), (s * .135, .150, .76), (s * .085, .10, .845)], [.018] * 4, rub, n=70, mod=lambda t, a: 1 + .16 * math.sin(math.tau * 26 * t), seg=24)
    for s, arm, grip in ((-1, armL, gripL), (1, armR, gripR)):
        el, wr, dr = arm or ((s * .292, .01, .645), (s * .318, -.06, .500), (s * .04, -.2, -1)); sweep([(s * .135, 0, .765), (s * .195, 0, .745), el, wr], [.080, .080, .068, .062], canvas, n=90, mod=q(7), cap=(1, 0), lump=.006); d = (Vector(wr) - Vector(el)).normalized(); w = Vector(wr); sweep([tuple(w - d * .008), tuple(w + d * .022)], [.068, .068], brass, n=8, cap=(0, 0), solid=.008); hand(w + d * .035, dr, pad, s, 1.12, grip)
    torus(.168, .030, (0, 0, .822), brass); torus(.150, .020, (0, 0, .862), brass)
    for i in range(10): a = i * math.tau / 10 + .31; ball(.0125, (.170 * math.cos(a), .170 * math.sin(a), .852), brass, (1, 1, .7), seg=20)
    sweep([(0, 0, .80), (0, 0, .93)], [.064, .064], skin, n=8, cap=(0, 0)); a, zc = .222, 1.125; ball(a, (0, 0, zc), skin, (1, .88, 1), seg=128); face_on(lambda x, z: -a * .88 * math.sqrt(max(.0004, 1 - (x / a) ** 2 - ((z - zc) / a) ** 2)), zc, .292, white, .016, .006, .0040, blink=blink)
    g = ball(.318, (0, 0, 1.115), glass, seg=128); bm = bmesh.new(); bm.from_mesh(g.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.245], context='VERTS'); bm.to_mesh(g.data); bm.free(); s_ = g.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .006; g.visible_shadow = False; return dict(top=1.43)
