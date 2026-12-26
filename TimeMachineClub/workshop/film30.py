"""film30.py: puppet shots at 24 pictures a second with the one Toko (rig.py). The set is a plate; what moves is rendered again for every picture, only where it is.
    X = Film('ep12', 'koputus', out, pct, samp); T = X.T; X.run(lambda i, t: ...)      cues come from the narration: X.w(sentence, word)"""
import re; from engine import *; from rig import *; from moves import *
FPS = 24; TL_ = (HERE + '/..' if os.path.isdir(HERE + '/../studio') else HERE + '/../..') + '/studio/studio/public/%s_fi/timeline.json'
class Film(Shot):
    def __init__(s, ep, out, pct, samp, t0, t1, toko=True, plate_samp=None, bounces=3, tail=.12):
        super().__init__(out, pct, samp, plate_samp or samp * 4, bounces); cy = bpy.context.scene.cycles; cy.use_fast_gi = True; cy.fast_gi_method = 'REPLACE'; cy.ao_bounces_render = 1; cy.use_light_tree = False; cy.denoising_quality = 'FAST'; cy.denoising_prefilter = 'FAST'      # measured: the same picture in under half the time
        s.T = Toko() if toko else None; s.moving = list(s.T.objs) if toko else []; s.t0, s.t1 = t0, t1; s.N = int(math.ceil((t1 - t0 + tail) * FPS)); s.state = {}; json.dump(dict(n=s.N, t0=t0, t1=t1, fps=FPS), open(out + '/shot.json', 'w')); s.cur = None
    def prop(s, *O): s.moving += O; return O[0]
    def plate(s, key='a'):
        p = '%s/plate_%s.png' % (s.out, key)
        if not os.path.exists(p): H = [(o, o.hide_render) for o in s.moving]; [setattr(o, 'hide_render', True) for o in s.moving]; s._shoot(p, None, s.ps); [setattr(o, 'hide_render', h) for o, h in H]
        return p
    def boxes(s, groups, pad, ground, lamp, wall):
        sc = bpy.context.scene; bpy.context.view_layer.update(); B = []
        for g in groups:
            X, Y = [], []
            for o in g:
                if o.type != 'MESH' or o.hide_render or not len(o.data.vertices): continue
                V = co(o); st = max(1, len(V) // 260); V = np.concatenate([V[::st], V[V.argmin(0)], V[V.argmax(0)]]); M_ = np.array(o.matrix_world); V = V @ M_[:3, :3].T + M_[:3, 3]; Q = [V]
                if ground is not None: G = V.copy(); h = V[:, 2] - ground[2]; G[:, 0] += ground[0] * h; G[:, 1] += ground[1] * h; G[:, 2] = ground[2]; Q.append(G)
                if lamp is not None:
                    L_ = np.array(lamp, float); k = V[:, 1] > L_[1] + .08
                    if k.any(): U = V[k]; t = ((wall - L_[1]) / (U[:, 1] - L_[1]))[:, None]; R = L_ + (U - L_) * t; R[:, 2] = np.maximum(0, R[:, 2]); Q.append(R)
                for j, V in enumerate(Q):
                    for v in V[:: 1 if j == 0 else 3]: u = w2c(sc, sc.camera, Vector(v)); X.append(min(1.2, max(-.2, u.x))); Y.append(min(1.2, max(-.2, u.y)))
            if not X: continue
            f = lambda v, n, up: min(1., max(0., (math.ceil if up else math.floor)(v * n) / n)); b = [f(min(X) - pad, s.W, 0), f(max(X) + pad, s.W, 1), f(min(Y) - pad * .6, s.H, 0), f(max(Y) + pad * .6, s.H, 1)]
            if (b[1] - b[0]) * s.W < 2 or (b[3] - b[2]) * s.H < 2: continue      # outside the picture
            for j, n in ((0, s.W), (2, s.H)):      # too small a window is a trouble for the denoiser: open it a little
                if (b[j + 1] - b[j]) * n < 40: m_ = round((b[j] + b[j + 1]) / 2 * n); a_ = min(max(0, m_ - 20), n - 40); b[j], b[j + 1] = a_ / n, (a_ + 40) / n
            B.append(b)
        ch = True
        while ch:      # two that touch are one
            ch = False
            for i in range(len(B)):
                for j in range(i + 1, len(B)):
                    a, b = B[i], B[j]
                    if a[0] < b[1] and b[0] < a[1] and a[2] < b[3] and b[2] < a[3]: B[i] = [min(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), max(a[3], b[3])]; B.pop(j); ch = True; break
                if ch: break
        return B
    def shot(s, i, plate='a', build=None, props=(), pad=.035, ground=None, lamp=None, wall=1.8, feather=12, split=True):
        """picture i as the world stands now; build() makes things that live for this picture only; props: more moving objects that get a box of their own"""
        q0 = time.time(); dst = '%s/%03d.jpg' % (s.out, i); P = s.plate(plate); before = set(bpy.data.objects); mb = {m.name for m in bpy.data.materials}; new = []
        if build: random.seed(5); build(); new = [o for o in bpy.data.objects if o not in before]
        G = [list(s.T.objs)] if s.T else []; G += [list(p) for p in props] + ([new] if new else []); G = G if split else [sum(G, [])]; B = s.boxes(G, pad, ground, lamp, wall); im = Image.open(P).convert('RGB'); q1 = time.time()
        for k, bx in enumerate(B):
            f = '%s/crop/_%03d_%d.png' % (s.out, i, k); s._shoot(f, bx, s.samp); c = Image.open(f).convert('RGB'); os.remove(f); x, y = round(bx[0] * s.W), round((1 - bx[3]) * s.H); m = Image.new('L', c.size, 0); ImageDraw.Draw(m).rectangle((0 if x <= 0 else feather, 0 if y <= 0 else feather, c.width - (1 if x + c.width >= s.W else feather), c.height - (1 if y + c.height >= s.H else feather)), fill=255); im.paste(c, (x, y), m.filter(ImageFilter.GaussianBlur(feather / 2.4)))
        im.save(dst + '.part', format='JPEG', quality=92); os.replace(dst + '.part', dst)
        s.tm = (round(q1 - q0, 2), round(time.time() - q1, 2), [[round(v, 2) for v in b] for b in B])
        if new:
            s.mem['fm'] = [m.name for m in bpy.data.materials if m.name not in mb]; s.clear(new)
    def run(s, fn, args):
        """fn(i, t) sets the world and calls s.shot; args: [first last step] from the command line, for sharing a shot between processes"""
        a = [int(v) for v in args] or [0, s.N, 1]; a = a + [1] if len(a) == 2 else a; t_ = time.time(); n = 0
        for i in range(a[0], min(a[1], s.N), a[2]):
            if os.path.exists('%s/%03d.jpg' % (s.out, i)): continue
            fn(i, i / FPS); n += 1
            if n % 20 == 1 or AR_V: print('frame', i, 'of', s.N, round((time.time() - t_) / n, 2), 's each', s.tm, flush=True)
        print('done', s.out, n, round(time.time() - t_), 's', flush=True)
import time; AR_V = os.environ.get("V")
class Cue:
    def __init__(s, ep): s.d = json.load(open(TL_ % ep)); s.S = [x['s'] for x in s.d['sentences']]; s.c = [x - .3 for x in s.S]; s.end = s.d['end']; s.total = s.d['total']
    def w(s, i, q, e=False):      # when a word of sentence i is said, in film time
        for x in s.d['words']:
            if x['sent'] == i and re.sub(r'[^\wåäö-]', '', x['w'].lower()).startswith(q.lower()): return x['e' if e else 's']
        raise KeyError((i, q))
def stick_mat(o, a, b):      # put a rod modelled along +z from 0 so that it runs from a towards b
    a, b = Vector(a), Vector(b); o.matrix_world = Matrix.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
def own_lamp(light, objs, k=.10):
    """a lamp in the hand would burn him white and blacken the wall behind him: he gets a small lamp of his own, and the big one does not see him"""
    c = bpy.data.collections.new('ei'); [c.objects.link(o) for o in objs]
    for q in c.collection_objects: q.light_linking.link_state = 'EXCLUDE'
    light.light_linking.blocker_collection = c; light.light_linking.receiver_collection = c; L = light.data; b = point(tuple(light.location + Vector((.10, -.45, .25))), L.energy * k, tuple(L.color), .12); d = bpy.data.collections.new('vain'); [d.objects.link(o) for o in objs]; b.light_linking.receiver_collection = d; return b
