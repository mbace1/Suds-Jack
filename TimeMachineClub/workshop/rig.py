"""rig.py: THE Toko. One outfit (wool jumper, yellow vest, cord trousers, boots, watch, knitted mittens), built once, then moved by numbers.
Same ideas as the flat Toko: arms with elbows, hands that lag behind, squash and stretch in the body only. The head never turns, tilts or squashes: it always looks at us.
    T = Toko(); T.pose(at=(x, y, z), s=.8, **P)     P: see REST
Body space: x to our right, z up, -y towards us. A hand target is measured from its shoulder."""
from toko import *
from anim import *
EX = dict(happy=(0, 0, 1, 1, 0, 0, 1, 1, 0), curious=(-26, 4, 1.12, .85, -9, 3, .8, .75, -7), surprised=(-34, -34, 1.2, 1.2, 0, 0, .58, .9, 0), laughing=(8, 8, .55, .55, 6, -6, 1.14, 1.35, 0), thinking=(-24, 2, 1.18, .92, -6, 4, 1., 1., -9), proud=(-6, -6, .72, .72, 0, 0, 1.22, 1.3, 0))      # the approved faces, from Toko.tsx: ll lr sqL sqR tiltL tiltR gx gy gRot
REST = dict(sq=1., crouch=0., hip=0., bend=0., twist=0., pitch=0., turn=0., hx=0., hz=0., hL=(-.10, -.03, -.29), hR=(.10, -.03, -.29), dL=None, dR=None, nL=None, nR=None, cL=.28, cR=.28, eL=None, eR=None, fL=(0, 0, 0, 0), fR=(0, 0, 0, 0), gL=None, gR=None, shr=1., wat=None, yaw=0., hy=0., lie=0., roll=0., ex='happy', ex2=None, ek=0., blink=0.)
L1, L2 = .185, .175; n_ = lambda v: v / max(1e-9, np.linalg.norm(v)); A3 = lambda *v: np.array(v, float)
def rest_coords(o, C=None):      # the grain of the wool stays on the wool
    me = o.data; a = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', (co(o) if C is None else C).astype('f4').ravel())
def co(o): v = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3).astype(float)
def put(o, V): o.data.vertices.foreach_set('co', V.astype('f4').ravel()); o.data.update()
def stick(m):      # materials that read object space read the resting shape instead
    nt = m.node_tree; at = None
    for n in list(nt.nodes):
        if n.type != 'TEX_COORD': continue
        for l in list(nt.links):
            if l.from_node == n and l.from_socket.name in ('Object', 'Generated'):
                if at is None: at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'rest'
                nt.links.new(at.outputs['Vector'], l.to_socket)
    return m
def ik(S, T, pole, l1=L1, l2=L2):
    d = T - S; D = np.linalg.norm(d); m = (l1 + l2) * .995
    if D > m: k = min(D / m, 1.14); l1, l2 = l1 * k, l2 * k; T = S + d / D * min(D, (l1 + l2) * .995); d = T - S; D = np.linalg.norm(d)
    D = max(D, abs(l1 - l2) + .03, .06); u = n_(d) if np.linalg.norm(d) > 1e-6 else A3(0, 0, -1); a = (l1 * l1 + D * D - l2 * l2) / (2 * D); h = math.sqrt(max(0, l1 * l1 - a * a)); p = pole - u * pole.dot(u); return S + u * a + n_(p) * h, S + u * D
def frame(d, n):      # columns a, n, d: across the hand, out of the palm, along the fingers
    d = n_(d); n = n - d * n.dot(d); n = n_(n) if np.linalg.norm(n) > 1e-4 else n_(np.cross(d, A3(1, 0, 0))); return np.stack([np.cross(n, d), n, d], 1)
class Tube:      # a sleeve or a trouser leg: always the same threads, a new bend for every picture
    def __init__(s, m, N=34, G=28, rib=1.): s.N, s.G = N, G; s.o = sweep([(0, 0, 0), (0, 0, .2), (0, 0, .4)], [.06, .06, .06], m, seg=G, n=N, cap=(0, 0)); a = np.linspace(0, math.tau, G, endpoint=False); s.cs, s.sn = np.cos(a), np.sin(a); s.C = np.concatenate([np.stack([s.cs * .06, s.sn * .06, np.full(G, i / (N - 1) * .40)], 1) for i in range(N)]); rest_coords(s.o, s.C)
    def set(s, P, R, up, X=lambda v: v):
        C = cat([tuple(p) for p in P], s.N); r = cat([(q, q) if np.isscalar(q) else q for q in R], s.N); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.array(up, float); V = np.empty((s.N, s.G, 3))
        for i in range(s.N): u = u - T[i] * u.dot(T[i]); u = n_(u); b = np.cross(u, T[i]); V[i] = C[i] + np.outer(s.cs * r[i, 0], b) + np.outer(s.sn * r[i, 1], u)
        put(s.o, X(V.reshape(-1, 3)))
class Toko:
    def __init__(s, head=BLUE):
        s.M = M = {}; mk = lambda k, *a, **q: M.setdefault(k, stick(mat(k, *a, **q))); before = set(bpy.data.objects)
        skin = mk('head', head, .34, coat=.35, sss=.08, bumps=(('noise', 3.2, .05, .02),), vary=.07, vscale=2.); felt = mk('mitten', head, .9, sheen=.8, bumps=(('noise', 60, .5, .004), ('noise', 14, .25, .006)), vary=.06); white = mk('white', (.93, .92, .88), .30, coat=.4); wool = mk('wool', (.020, .022, .030), .95, sheen=.6, bumps=(('rib', (30, 30), .9, .010), ('noise', 160, .4, .002))); sleeve = mk('sleeve', (.020, .022, .030), .95, sheen=.6, bumps=(('rib', (13, 26), .9, .009), ('noise', 160, .4, .002))); rib = mk('rib', (.026, .028, .038), .95, sheen=.6, bumps=(('cord', (22, 0), .9, .012), ('noise', 140, .4, .002)))
        vest = mk('vest', lin('#FFC400'), .42, sheen=.25, bumps=(('noise', 9, .35, .012), ('noise', 45, .30, .003)), vary=.10); cordu = mk('cord', (.030, .034, .055), .9, sheen=.5, bumps=(('cord', (34, 0), .8, .007),)); rubber = mk('boot', (.90, .88, .82), .26, coat=.5, bumps=(('noise', 5, .15, .01),)); sole = mk('sole', tuple(c * .9 for c in head), .5); brass = mk('brass', (.86, .56, .20), .22, 1., bumps=(('noise', 30, .15, .003),)); dial = mk('dial', (.95, .93, .85), .4); ink = mk('ink', (.02, .02, .02), .5); strap = mk('strap', (.26, .10, .035), .6, bumps=(('noise', 40, .4, .004),)); steel = mk('zip', (.65, .66, .68), .28, 1.)
        def group(fn): b = set(bpy.data.objects); fn(); return [o for o in bpy.data.objects if o not in b]
        def bake(O):      # one set of vertices in body space, whatever the object's own matrix
            out = []
            for o in O:
                bpy.context.view_layer.update(); V = co(o); m = np.array(o.matrix_world); V = V @ m[:3, :3].T + m[:3, 3]; o.matrix_world = Matrix(); put(o, V); rest_coords(o); out.append((o, V))
            return out
        # the body: jumper, hem, collar
        s.body = bake(group(lambda: (sweep([(0, 0, .42), (0, 0, .52), (0, -.004, .66), (0, 0, .80), (0, .004, .875)], [(.158, .122), (.170, .132), (.164, .126), (.138, .106), (.080, .078)], wool, n=70, seg=96, cap=(1, 0)), sweep([(0, 0, .405), (0, 0, .455)], [(.166, .130), (.174, .137)], rib, n=12, cap=(0, 0), solid=.012), sweep([(0, .004, .845), (0, .002, .885), (0, .0, .930), (0, .0, .938), (0, .0, .895)], [(.098, .094), (.088, .086), (.092, .090), (.102, .100), (.106, .104)], rib, n=40, seg=96, cap=(0, 0)))))
        A0, A1 = -math.pi / 2 + .34, 1.5 * math.pi - .34
        def puff(t, a): k = abs(math.sin(math.pi * 5.0 * t)) ** .55; e = min(1, (a - A0) / .16, (A1 - a) / .16); return .955 + .115 * k * (e ** .5 if e > 0 else 0) + .012 * noise.noise(Vector((math.cos(a) * 5, math.sin(a) * 5, t * 14)))
        def vest_():
            sweep([(0, 0, .435), (0, 0, .56), (0, -.002, .69), (0, .002, .79), (0, .006, .852)], [(.196, .158), (.204, .166), (.197, .158), (.172, .136), (.112, .108)], vest, n=90, seg=130, cap=(0, 0), arc=(A0, A1), mod=puff, solid=.018)
            sweep([(0, .008, .842), (0, .010, .885), (0, .012, .925)], [(.122, .118), (.128, .124), (.142, .138)], vest, n=26, seg=110, cap=(0, 0), arc=(A0 + .12, A1 - .12), mod=lambda t, a: 1 + .07 * math.sin(math.pi * t) ** .6, solid=.020)
            for q in (-1, 1):
                for i in range(34): t = i / 33; z = .445 + t * .395; a = -math.pi / 2 + q * .335; rx, ry = np.interp(z, [.435, .56, .69, .79, .852], [.196, .204, .197, .172, .112]), np.interp(z, [.435, .56, .69, .79, .852], [.158, .166, .158, .136, .108]); box(steel, (rx * math.cos(a), ry * math.sin(a) - .010, z), (.011, .010, .0062), .0015, (0, 0, 0), 1)
                box(vest, (q * .120, -.147, .560), (.082, .020, .030), .009, (0, 0, q * .52)); ball(.0075, (q * .1225, -.1615, .5575), brass, (1, .6, 1), seg=20)
        V_ = group(vest_); small = [o for o in V_ if o.data.materials[0].name.split('.')[0] == 'zip']; big = [o for o in V_ if o not in small]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in small]; bpy.context.view_layer.objects.active = small[0]; bpy.ops.object.join(); s.vest = bake(big + [small[0]])
        # arms, cuffs, watch, mittens
        s.arm = {q: Tube(sleeve) for q in 'LR'}; s.leg = {q: Tube(cordu, 26, 28) for q in 'LR'}; s.rigid = {}
        for q in 'LR':
            s.rigid['cuff' + q] = bake(group(lambda: (sweep([(0, 0, -.030), (0, 0, .022)], [(.057, .057), (.060, .060)], rib, n=8, cap=(0, 0), solid=.009), sweep([(0, 0, .012), (0, 0, .040)], [(.047, .047), (.050, .044)], felt, n=6, cap=(0, 0), solid=.006))))
        def watch_(): sweep([(0, 0, -.018), (0, 0, .018)], [.060, .060], strap, n=8, cap=(0, 0), solid=.007); c = Vector((0, -.070, 0)); u = Vector((0, -1, 0)); cyl(brass, c - u * .012, c + u * .012, .046, bevel=.006); cyl(dial, c + u * .0121, c + u * .0141, .038, bevel=0); cyl(ink, c + u * .016, c + u * .016 + Vector((0, 0, .026)), .0028, bevel=0); cyl(ink, c + u * .016, c + u * .016 + Vector((.018, 0, 0)), .0028, bevel=0); cyl(brass, c + Vector((.046, 0, 0)), c + Vector((.060, 0, 0)), .009, bevel=.002)
        s.rigid['watch'] = bake(group(watch_)); s.mit = {}; CU = [0, .25, .5, .75, 1.]
        for q, sg in (('L', -1), ('R', 1)):
            sets = []
            for c in CU:
                th, P, y, z = 0., [(0, 0, -.012), (0, 0, .022), (0, .002, .058)], .002, .058
                for i in range(5): th += c * (.30 if i == 0 else .62); y += .030 * math.sin(th); z += .030 * math.cos(th); P.append((0, y, z))
                o1 = sweep(P, [(.040, .036), (.056, .043), (.066, .046), (.068, .046), (.066, .044), (.061, .041), (.052, .036), (.040, .029)], felt, seg=36, n=44, up=(0, 1, 0)); k = c ** .8; TP = [(sg * .040, .002, .022), (sg * lerp(.074, .058, k), lerp(.010, .030, k), .050), (sg * lerp(.100, .040, k), lerp(.018, .066, k), lerp(.082, .074, k)), (sg * lerp(.108, .012, k), lerp(.022, .080, k), lerp(.108, .084, k))]
                o2 = sweep(TP, [(.026, .026), (.030, .029), (.029, .028), (.024, .024)], felt, seg=24, n=26, up=(0, 1, 0)); sets.append((o1, o2))
            keep = sets[1]; [rest_coords(o) for o in keep]; s.mit[q] = [(keep[j], np.stack([co(x[j]) for x in sets])) for j in (0, 1)]
            for x in sets:
                if x is not keep: [bpy.data.objects.remove(o, do_unlink=True) for o in x]
        s.CU = CU
        # boots, measured from the sole under the ankle
        for q, sg in (('L', -1), ('R', 1)):
            s.rigid['boot' + q] = bake(group(lambda: (sweep([(0, .0, .065), (0, .0, .15), (0, .0, .235)], [(.070, .076), (.074, .080), (.090, .096)], rubber, n=30, cap=(0, 0), solid=.010), sweep([(0, .0, .213), (0, .0, .240)], [(.0945, .1005), (.0955, .1015)], sole, n=8, cap=(0, 0), solid=.007), sweep([(0, .075, .058), (0, .0, .062), (sg * .005, -.095, .054), (sg * .008, -.165, .050)], [(.062, .056), (.074, .066), (.080, .062), (.066, .050)], rubber, n=44, up=(0, 0, 1)), sweep([(0, .078, .016), (0, .0, .016), (sg * .005, -.095, .016), (sg * .008, -.172, .016)], [(.066, .017), (.079, .017), (.086, .017), (.072, .017)], sole, n=44, up=(0, 0, 1)))))
        # head and face: about the middle of the head
        s.neck = Tube(skin, 12, 32); a, b_, c = .262, .232, .305; tp = lambda z: 1 - .085 * max(0, -z) ** 1.4 - .055 * max(0, z) ** 2; h = ball(1., (0, 0, 0), skin, seg=128); V = co(h); K = np.array([tp(z) for z in V[:, 2]]); V = V * np.stack([a * K, b_ * K, np.full(len(K), c)], 1); put(h, V); rest_coords(h); s.head = h; s.ZC = 1.235
        s.dep = lambda x, z: -b_ * (lambda q: (1 - .085 * np.maximum(0, -q) ** 1.4 - .055 * np.maximum(0, q) ** 2))(z / c) * np.sqrt(np.maximum(.0004, 1 - (x / (a * (1 - .085 * np.maximum(0, -z / c) ** 1.4 - .055 * np.maximum(0, z / c) ** 2))) ** 2 - (z / c) ** 2)); s.fw, s.fz = .335, .035; s.face = {}; s._f = None
        for k in F:
            cu = bpy.data.curves.new('f' + k, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .008; cu.bevel_depth = .006; cu.bevel_resolution = 3; cu.offset = -.006; P = [((F[k][i] - FCX) / FW * s.fw, -(F[k][i + 1] - FCY) / FW * s.fw) for i in range(0, len(F[k]), 2)]; sp = cu.splines.new('POLY'); sp.points.add(len(P) - 1); sp.use_cyclic_u = True
            for q, (x, y) in zip(sp.points, P): q.co = (x, y, 0, 1)
            o = link(bpy.data.objects.new('f' + k, cu)); cu.materials.append(white); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .0042; bpy.ops.object.modifier_apply(modifier='r'); V = co(o); q = o.modifiers.new('s', 'SMOOTH'); q.iterations = 4; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); rest_coords(o); s.face[k] = (o, V)
        s.objs = [o for o in bpy.data.objects if o not in before]
        for o in s.objs: o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)) if len(o.data.polygons) > 40 else None
    def _expr(s, a, b, k, bl):
        key = (a, b, round(k, 3), round(bl, 3))
        if key == s._f: return
        s._f = key; e = [lerp(x, y, k) for x, y in zip(EX[a], EX[b or a])]; ll, lr, sl, sr, tl, tr, gx, gy, gr = e; g = FW / s.fw
        for n, (o, V) in s.face.items():
            X, Y = V[:, 0] * g + FCX, -V[:, 1] * g + FCY
            rot = lambda X, Y, cx, cy, d: (cx + (X - cx) * math.cos(math.radians(d)) - (Y - cy) * math.sin(math.radians(d)), cy + (X - cx) * math.sin(math.radians(d)) + (Y - cy) * math.cos(math.radians(d)))
            if n.startswith('eye'): cx, l, q, t = (200, ll, sl, tl) if n == 'eyeL' else (496, lr, sr, tr); foot = Y.max(); Y = foot - (foot - Y) * (1 - .86 * bl) if bl > 0 else Y; Y = 320 + (Y - 320) * q; X, Y = rot(X, Y, cx, 300, t); Y = Y + l
            else: X = 350 + (X - 350) * gx; Y = 350 + (Y - 350) * gy; X, Y = rot(X, Y, 350, 350, gr)
            x, z = (X - FCX) / g, -(Y - FCY) / g; put(o, np.stack([x, s.dep(x, z + s.fz) - V[:, 2] - .0045, z + s.fz], 1))
    def pose(s, at=(0, 0, 0), s_=.8, **k):
        P = {**REST, **k}; at = A3(*at); sq, HZ = P['sq'], .42; dz = -.17 * P['crouch']; ct, st = math.cos(P['turn']), math.sin(P['turn']); Rz = np.array([[ct, -st, 0], [st, ct, 0], [0, 0, 1]]); cl, sl, cr, sr = math.cos(P['lie']), math.sin(P['lie']), math.cos(P['roll']), math.sin(P['roll']); Rr = np.array([[1, 0, 0], [0, cl, -sl], [0, sl, cl]]) @ np.array([[cr, 0, sr], [0, 1, 0], [-sr, 0, cr]]); pv = A3(P['hip'], 0, HZ + dz); RA = Rz @ Rr; W = lambda V: at + s_ * (((V - pv) @ Rr.T + pv) @ Rz.T)      # lie: the whole body tips over about the hips (the head stays upright); turn: about the vertical
        def D(V, sq=sq):      # the spine
            V = np.atleast_2d(np.asarray(V, float)); t = np.clip((V[:, 2] - HZ) / .46, 0, 1.15); t = t * t * (3 - 2 * np.minimum(t, 1)) if False else t; w = 1 / math.sqrt(sq); x, y, z = V[:, 0] * w, V[:, 1] * w, (V[:, 2] - HZ) * sq; b, p, r = P['bend'] * t, P['pitch'] * t, P['twist'] * t
            x, y = x * np.cos(r) - y * np.sin(r), x * np.sin(r) + y * np.cos(r); x, z = x * np.cos(b) + z * np.sin(b), -x * np.sin(b) + z * np.cos(b); y, z = y * np.cos(p) - z * np.sin(p), y * np.sin(p) + z * np.cos(p); return np.stack([x + P['hip'], y, z + HZ + dz], 1)
        for o, V in s.body: put(o, W(D(V)))
        for o, V in s.vest: put(o, W(D(V, k.get('vsq', sq))))
        s.w = {}
        for q, sg in (('L', -1), ('R', 1)):
            S0, S1 = D([(sg * .100, .002, .795)])[0], D([(sg * .168, .004, .775)])[0]; IW = lambda p: ((A3(*p) - at) @ Rz / s_ - pv) @ Rr + pv; IV = lambda v: n_(A3(*v) @ RA); tg = P.get('t' + q); gp = P.get('grip' + q); mh = P.get('mit' + q); pole = A3(*P['e' + q]) if P['e' + q] else A3(sg * .75, .55, -.45); goal = IW(mh[0]) if mh is not None else IW(tg) if tg is not None else IW(gp[0]) if gp is not None else S1 + A3(*P['h' + q])
            up_ = clamp((goal[2] - S1[2] + .06) / .34); S1 = S1 + A3(-sg * .012, 0, .038) * up_ * P['shr']; nrm = A3(*P['n' + q]) if P['n' + q] else None
            if gp is not None:      # a stick through the fist: gp = (point on the stick, the stick's direction), thumb towards that end
                G, ax = IW(gp[0]), IV(gp[1]) * sg; fo = n_(G - S1)
                for _ in range(4): dr = n_(fo - ax * fo.dot(ax)); H = np.stack([ax, np.cross(dr, ax), dr], 1); wr = G - H @ A3(0, .052, .062) - fo * .026; el, wr = ik(S1, wr, pole); fo = n_(wr - el)
            elif mh is not None:      # the mitten itself is given: (where, axes) in the world
                H = RA.T @ mh[1]; o_ = goal; fo = n_(o_ - S1)
                for _ in range(4): el, wr = ik(S1, o_ - fo * .026, pole); fo = n_(wr - el)
            else: el, wr = ik(S1, goal, pole); fo = n_(wr - el)
            l = (np.linalg.norm(el - S1) + np.linalg.norm(wr - el)) / (L1 + L2); g = 1 / math.sqrt(max(.8, l))
            s.arm[q].set([S0, S1, S1 * .12 + el * .88 + (el - (S1 + wr) / 2) * .04, el * .55 + wr * .45, wr], [.064, .069 * g, .063 * g, .057 * g, .053 * g], (0, 1, 0), W)
            def rigid(O, R, o_):
                for o, V in O: put(o, W(V @ R.T + o_))
            if gp is None and mh is None:
                dr = n_(A3(*P['d' + q])) if P['d' + q] else fo; dr = n_(dr + P['g' + q]) if P['g' + q] is not None else dr; u_ = clamp(.5 + .75 * dr[2]); nr = nrm if nrm is not None else A3(-sg * (1 - u_) * .9, -u_ + (1 - u_) * .30, -.45 * (1 - abs(dr[2]))); H = frame(dr, nr)
            rigid(s.rigid['cuff' + q], frame(fo, A3(0, -1, 0) if abs(fo[1]) < .93 else A3(0, 0, 1)), wr)
            if q == 'L': rigid(s.rigid['watch'], frame(fo, A3(*P['wat']) if P['wat'] else A3(0, -1, 0) if abs(fo[1]) < .93 else A3(0, 0, 1)) @ np.diag([1, -1, 1]), wr - fo * .062)
            c = clamp(.93 if gp is not None else P['c' + q]) * 4; i = min(3, int(c)); f = c - i; w0 = wr + fo * .026
            for o, B in s.mit[q]: put(o, W((B[i] * (1 - f) + B[i + 1] * f) @ H.T + w0))
            s.w[q] = (W(w0[None])[0], RA @ H)      # where the mitten is, for anything it holds
            fx, fy, lf, pt = P['f' + q]; an = A3(sg * .12 + fx, fy, lf); cp, sp_ = math.cos(pt), math.sin(pt); RB = np.array([[1, 0, 0], [0, cp, -sp_], [0, sp_, cp]]); toe = A3(0, -.11, 0) if pt > 0 else A3(0, .05, 0)
            for o, V in s.rigid['boot' + q]: put(o, W((V - toe) @ RB.T + toe + an))
            ak = (A3(0, 0, .17) - toe) @ RB.T + toe + an; hp = D([(sg * .078, 0, .46)])[0]; kn, _ = ik(hp, ak, A3(sg * .22, -1, .05), .165, .165); s.leg[q].set([hp, hp * .1 + kn * .9, ak * .75 + kn * .25, ak], [(.088, .092), (.078, .082), (.076, .080), (.078, .082)], (0, 1, 0), W)
        top = D([(0, 0, .90)])[0]; hw = W(A3(top[0], top[1] * .8, top[2])[None])[0] + s_ * (Rz @ A3(P['hx'], P['hy'], 0) + A3(0, 0, .335 + P['hz'])); yw = P['yaw']; fw_ = A3(math.sin(yw), -math.cos(yw), 0)
        nb = W(D([(0, 0, .85)]))[0]; tn = hw - A3(0, 0, .24 * s_); s.neck.set([nb, (nb + tn) / 2, tn], [.070 * s_, .064 * s_, .070 * s_], (0, 1, 0)); s._expr(P['ex'], P['ex2'], P['ek'], P['blink'])      # yaw: the head turns like a head on a neck. it never tilts, nods or squashes
        for o in [s.head] + [o for o, _ in s.face.values()]: o.matrix_world = Matrix.LocRotScale(Vector(hw), Matrix.Rotation(yw, 3, 'Z').to_quaternion(), Vector((s_, s_, s_)))
        s.fwd = fw_
        s.at, s.s, s.hw = at, s_, hw
    def act(s, f, t, **k):      # f(t) -> pose. what hangs from the body arrives a little later than the body
        P, Q, R = f(t), f(t - .045), f(t - .095); g = lambda d, n: d.get(n, REST.get(n))
        for q in 'LR':
            if any(P.get(a + q) is not None for a in ('t', 'grip', 'mit')): continue
            P['h' + q] = g(Q, 'h' + q); v = (A3(*g(Q, 'h' + q)) - A3(*g(R, 'h' + q))) / .05 + A3(0, 0, (g(Q, 'z') or 0) - (g(R, 'z') or 0)) * 8
            m = np.linalg.norm(v); P['g' + q] = -v * .16 * min(1, 5.5 / max(m, 1e-6))
        P['vsq'] = g(Q, 'sq'); P['hx'] = (P.get('hx', 0) or 0) + .5 * ((g(Q, 'hip') or 0) - (g(P, 'hip') or 0)) + .16 * ((g(Q, 'bend') or 0) - (g(P, 'bend') or 0)); at = P.pop('at', (0, 0, 0)); z = P.pop('z', 0.); s.pose(at=(at[0], at[1], at[2] + z), **{**P, **k})
    def hide(s, on=True, keep=()):
        for o in s.objs: o.hide_render = on and o not in keep
    def part(s, q): return [s.arm[q].o] + [o for o, _ in s.rigid['cuff' + q]] + [o for o, _ in s.mit[q]] + ([o for o, _ in s.rigid['watch']] if q == 'L' else [])
    def free_arm(s, q, origin, H, el, sh, k, curl=.8, sh2=None):
        """one arm alone, in world space, k times as large: the mitten at origin with the axes H, a forearm to el, an upper arm out of the picture"""
        origin, el, sh = (A3(*v) for v in (origin, el, sh)); fo = n_(origin - el); wr = origin - fo * .026 * k; c = clamp(curl) * 4; i = min(3, int(c)); f = c - i; F_ = frame(fo, A3(0, -1, 0))
        for o, B in s.mit[q]: put(o, (B[i] * (1 - f) + B[i + 1] * f) @ H.T * k + origin)
        for o, V in s.rigid['cuff' + q]: put(o, V @ F_.T * k + wr)
        if q == 'L':
            for o, V in s.rigid['watch']: put(o, V @ (F_ @ np.diag([1, -1, 1])).T * k + wr - fo * .064 * k)
        P = [sh, el * .8 + sh * .2, el * .62 + wr * .38, wr]; s.arm[q].set(P, [.075 * k, .068 * k, .060 * k, .053 * k], (0, 1, 0))
PENQ, PENW = A3(.022, .085, .100), A3(.074, -.004, .030)      # a pen in the mitten (for a thumb on +x): between thumb and finger, over the root of the thumb
def pen_axis(sg): Q, W = PENQ * A3(sg, 1, 1), PENW * A3(sg, 1, 1); u = n_(Q - W); return Q, u
