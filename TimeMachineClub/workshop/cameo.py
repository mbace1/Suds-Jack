"""cameo.py: Toko inside an old picture. The same Toko, moves and clock as in the puppet films, but on nothing: a see-through picture with his own shadow, laid over the painting in the edit.
    X = Cameo('ep03', out, pct, samp, t0, t1, floor=0.); X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i)), AR)"""
from film30 import *
class Cameo(Film):
    def __init__(s, ep, out, pct, samp, t0, t1, floor=0., wall=None, **k):
        super().__init__(ep, out, pct, samp, t0, t1, **k); r = bpy.context.scene.render; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; m = mat('catch', (.5, .5, .5), .9)
        if floor is not None: o = plane(m, (0, 0, floor), 40, 40); o.is_shadow_catcher = True
        if wall is not None: o = plane(m, (0, wall, 0), 40, 40, (math.pi / 2, 0, 0)); o.is_shadow_catcher = True
        cam((0, -6., 1.12), (0, 0, .80), 45)      # 3.2 metres of world from top to bottom of the picture, at his feet
    def shot(s, i, build=None, props=(), pad=.05, ground=None, split=False, **_):
        dst = '%s/%03d.webp' % (s.out, i); before = set(bpy.data.objects); q0 = time.time(); new = []
        if build: random.seed(5); build(); new = [o for o in bpy.data.objects if o not in before]
        G = [sum([list(s.T.objs)] + [list(p) for p in props] + ([new] if new else []), [])]; B = s.boxes(G, pad, ground, None, 1.8); im = Image.new('RGBA', (s.W, s.H), (0, 0, 0, 0))
        for k, bx in enumerate(B): f = '%s/crop/_%03d_%d.png' % (s.out, i, k); s._shoot(f, bx, s.samp); c = Image.open(f).convert('RGBA'); os.remove(f); A_ = np.asarray(c.getchannel('A')).astype(float); c.putalpha(Image.fromarray(np.clip((A_ - 16) * 255 / 239, 0, 255).astype('uint8'))); im.paste(c, (round(bx[0] * s.W), round((1 - bx[3]) * s.H)))
        im.save(dst + '.part', format='WEBP', quality=90, method=2); os.replace(dst + '.part', dst); s.tm = (round(time.time() - q0, 2), [[round(v, 2) for v in b] for b in B]); s.clear(new) if new else None
    def run(s, fn, args):
        a = [int(v) for v in args] or [0, s.N, 1]; a = a + [1] if len(a) == 2 else a; t_ = time.time(); n = 0
        for i in range(a[0], min(a[1], s.N), a[2]):
            if os.path.exists('%s/%03d.webp' % (s.out, i)): continue
            fn(i, i / FPS); n += 1
            if n % 20 == 1 or AR_V: print('frame', i, 'of', s.N, round((time.time() - t_) / n, 2), 's each', s.tm, flush=True)
        print('done', s.out, n, round(time.time() - t_), 's', flush=True)
HO = ('hL', 'hR', 'cL', 'cR')
def note(OUT, **k): json.dump(k, open(OUT + '/cues.json', 'w'))
def legs(j): return {a: v for a, v in j.items() if a not in HO}
def clean(P): [P.pop(k, None) for k in ('amp', 'ph', 'bob', 'tip')]; return P
def on(t, a, b, r=.18, f=.18): return max(0., io(seg(t, a, a + r)) * (1 - io(seg(t, b - f, b))))
UPB = dict(hL=(-.215, -.10, .25), hR=(.215, -.10, .25), dL=(-.2, -.1, 1), dR=(.2, -.1, 1), cL=.05, cR=.05); SHRUG = dict(hL=(-.25, -.12, .02), hR=(.25, -.12, .02), dL=(-.78, -.45, .42), dR=(.78, -.45, .42), nL=(0, -.45, 1), nR=(0, -.45, 1), cL=.08, cR=.08); HEAD = dict(hL=(-.125, -.10, .31), hR=(.125, -.10, .31), dL=(.35, .05, 1), dR=(-.35, .05, 1), nL=(1, 0, -.4), nR=(-1, 0, -.4), cL=.25, cR=.25); THINK = dict(hR=(-.02, -.215, .12), dR=(-.25, -.05, 1), cR=.75, eR=(.6, -.3, -.8), hL=(.12, -.19, -.10), dL=(1, -.1, .1), cL=.5); HIPS = dict(hL=(-.02, -.05, -.22), hR=(.02, -.05, -.22), dL=(.8, -.3, -.4), dR=(-.8, -.3, -.4), eL=(-1, .15, 0), eR=(1, .15, 0), cL=.7, cR=.7)
FACEP = dict(hR=(-.10, -.245, .26), dR=(-.75, -.1, .7), nR=(0, .95, -.2), cR=.12)      # a hand on his own forehead
GL_ = json.load(open((HERE + '/..' if os.path.isdir(HERE + '/../studio') else HERE + '/../..') + '/studio/studio/src/episodes/glyphs.json'))
def letter(ch, h, m, name='kirjain'):      # one round letter standing at the origin, h high, as a tube; parented to an empty that is returned
    g = GL_[ch]; r = GL_['weight'] * h / 2; E = grp(name, (0, 0, 0)); O = []
    for p in g['s']:
        P = [(x * h - g['w'] * h / 2, 0, (1 - y) * h) for x, y in p]; Q = [Vector(P[0])]
        for a, b in zip(P, P[1:]): a, b = Vector(a), Vector(b); n = max(1, int((b - a).length / (h * .03))); Q += [a.lerp(b, (j + 1) / n) for j in range(n)]
        o = sweep([tuple(q) for q in Q], [r] * len(Q), m, n=len(Q) * 2, seg=28, lump=.0025, lscale=9); o.parent = E; O.append(o)
    E['w'] = g['w'] * h; return E, O
def gear(R, n, m, th=.05, tooth=.10, arms=4, hub=.16, name='ratas'):      # a wheel with pointed teeth cut out of a plate, lying in the xz plane, its axle along y
    import bmesh as bmm
    bm = bmm.new(); A = [(R * (1 if j % 2 == 0 else 1 - tooth), math.tau * j / (2 * n)) for j in range(2 * n)]; r1 = R * .74; N_ = len(A)
    ring = lambda r_, y: [bm.verts.new((r_ * math.cos(a), y, r_ * math.sin(a))) for _, a in A]; outer = lambda y: [bm.verts.new((r * math.cos(a), y, r * math.sin(a))) for r, a in A]; V = [outer(-th / 2), outer(th / 2), ring(r1, -th / 2), ring(r1, th / 2)]
    for j in range(N_):
        k = (j + 1) % N_; bm.faces.new((V[0][j], V[0][k], V[1][k], V[1][j])); bm.faces.new((V[2][j], V[3][j], V[3][k], V[2][k])); bm.faces.new((V[0][j], V[2][j], V[2][k], V[0][k])); bm.faces.new((V[1][j], V[1][k], V[3][k], V[3][j]))
    bmm.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = mkob(name, me, m, smooth=False); q = o.modifiers.new('b', 'BEVEL'); q.width = .004; q.segments = 2; q.limit_method = 'ANGLE'; E = grp(name, (0, 0, 0)); O = [o]
    for j in range(arms): a = math.tau * j / arms; O.append(box(m, (math.cos(a) * (r1 + hub * R) / 2, 0, math.sin(a) * (r1 + hub * R) / 2), (r1 - hub * R + .04 * R, th * .8, .17 * R), .006, (0, -a, 0)))
    O.append(cyl(m, (0, -th * .75, 0), (0, th * .75, 0), hub * R, 32, .006)); [setattr(q_, 'parent', E) for q_ in O]; return E, O
