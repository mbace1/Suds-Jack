# Race copies of Eeri's twelve machines. Run by hand, never by the game:
#   pip install numpy scipy pillow meshoptimizer xatlas
#   python3 tools/build-machines.py [name ...]
# Reads ../eeri/assets/3d, writes assets/3d. It never writes to eeri/.
#
# Eeri's machines were sliced with boxes: a wheel came away with a piece of
# mudguard on it and its pivot in the middle of the two, so a wheel that turned
# swung through the bodywork. Here a wheel is what lies inside the tyre's own
# circle (WHEELS, measured off side views), everything that never moves is one
# welded body, and the paint is baked again on to a clean layout.
import json, os, struct, sys, io
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
from scipy.ndimage import binary_erosion, distance_transform_edt
import xatlas
from meshoptimizer import simplify, simplify_scale

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, '../../eeri/assets/3d'), os.path.join(HERE, '../assets/3d')
CT = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8, 5122: np.int16, 5120: np.int8}
# source, triangles, the parts that move, wheels: name -> (x, y, r, widest |z| or None)
M = {
    'dumptruck': ('dumptruck_v1', 9000, ['tipper'], {'wheelF': (.94, .333, .34, None), 'wheelM': (-.285, .333, .34, None), 'wheelR': (-1.055, .333, .34, None)}),
    'forklift': ('forklift_v1', 9000, ['carriage'], {'wheelF': (.17, .208, .214, None), 'wheelR': (-.683, .208, .214, None)}),
    'roller': ('roller_v1', 9000, [], {'drum': (.785, .415, .422, .6), 'wheelR': (-.62, .407, .418, None)}),
    'excavator': ('excavator_v2', 9000, ['boom', 'stick', 'bucket'], {}),
    'crane': ('crane_v1', 10000, ['boom', 'ball'], {}),
    'pipelayer': ('pipelayer_v1', 9500, ['load'], {}),
    'cherrypicker': ('cherrypicker_v1', 9500, ['boom'], {'wheelF': (-.01, .28, .287, None), 'wheelM': (-.605, .28, .287, None), 'wheelR': (-1.2, .28, .287, None)}),
    'floodlight': ('floodlight_v1', 8000, ['mast'], {'wheelL': (-.35, .21, .217, None), 'wheelR': (.35, .21, .217, None)}),
    'compressor': ('compressor_v1', 8000, [], {'wheelF': (.308, .109, .112, None), 'wheelR': (-.205, .109, .112, None)}),
    'generator': ('generator_v1', 7000, [], {}),
    'wheelbarrow': ('wheelbarrow_v1', 7000, [], {'wheelF': (-.407, .147, .151, .075)}),
    'rollerbot': ('rollerbot_v1', 7000, [], {'drum': (-.25, .165, .168, .3), 'wheelR': (.235, .138, .142, None)}),
}
TEX = 1024


def load(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]

    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = CT[a['componentType']]
        s = np.dtype(t).itemsize; r = np.ndarray((a['count'], c), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', c * s), s)).copy()
        return np.maximum(r / np.iinfo(t).max, -1) if a.get('normalized') else r
    v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); img = np.array(Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB'))
    nodes = {}

    def walk(i, T, parent):
        N = j['nodes'][i]; x, y, z, w = N.get('rotation', [0, 0, 0, 1]); W = np.eye(4)
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        W[:3, :3] = R * np.array(N.get('scale', [1, 1, 1])); W[:3, 3] = N.get('translation', [0, 0, 0]); W = T @ W; e = {'at': W[:3, 3], 'parent': parent}
        if 'mesh' in N:
            T3, U3 = [], []
            for q in j['meshes'][N['mesh']]['primitives']:
                p = acc(q['attributes']['POSITION']).astype(float) @ W[:3, :3].T + W[:3, 3]; u = acc(q['attributes']['TEXCOORD_0']).astype(float)
                f = acc(q['indices']).reshape(-1, 3).astype(int) if 'indices' in q else np.arange(len(p)).reshape(-1, 3)
                x = j['materials'][q['material']].get('pbrMetallicRoughness', {}).get('baseColorTexture', {}).get('extensions', {}).get('KHR_texture_transform')
                if x: u = u * x.get('scale', [1, 1]) + x.get('offset', [0, 0])
                T3.append(p[f]); U3.append(u[f])
            e['tri'] = np.vstack(T3); e['uv'] = np.vstack(U3)
        nodes[N.get('name', str(i))] = e
        for c in N.get('children', []): walk(c, W, N.get('name', str(i)))
    for r in j['scenes'][0]['nodes']: walk(r, np.eye(4), None)
    return nodes, img


def tex(img, uv):
    h, w = img.shape[:2]; return img[np.floor(uv[:, 1] * h).astype(int) % h, np.floor(uv[:, 0] * w).astype(int) % w].astype(np.float32)


def yellow(c): m = c.max(1) + 1e-6; return (c[:, 2] / m < .68) & (c[:, 1] / m > .5) & (m > 90)


def weld(tri):
    k = np.round(tri.reshape(-1, 3) * 20000).astype(np.int64); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    f = inv.reshape(-1, 3); ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); return tri.reshape(-1, 3)[first], f[ok]


def crease(p, f, deg=42):
    t = p[f]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); a = np.linalg.norm(n, axis=1, keepdims=True); u = n / np.maximum(a, 1e-12)
    at = [[] for _ in p]; [at[v].append(i) for i, q in enumerate(f) for v in q]; cos = np.cos(np.radians(deg)); out = np.zeros((len(f), 3, 3))
    for i, q in enumerate(f):
        for c, v in enumerate(q):
            k = np.array(at[v]); k = k[u[k] @ u[i] > cos]; s = n[k].sum(0) if len(k) else u[i]; out[i, c] = s / max(np.linalg.norm(s), 1e-12)
    return out


def build(name):
    src, want, moving, wheels = M[name]; nodes, img = load(os.path.join(SRC, src + '.glb')); rng = np.random.default_rng(1)
    # which moving part a mesh belongs to: the nearest one above it, or the body
    T, U, own = [], [], []; names = ['body'] + moving + list(wheels)
    for n, e in nodes.items():
        if 'tri' not in e: continue
        q = e['parent']
        while q and q not in moving: q = nodes[q]['parent']
        T.append(e['tri']); U.append(e['uv']); own.append(np.full(len(e['tri']), names.index(q) if q else 0))
    T, U, own = np.vstack(T), np.vstack(U), np.concatenate(own); col = tex(img, U.mean(1)); mid = T.mean(1); yel = yellow(col)
    for w, (x, y, r, zm) in wheels.items():
        d = np.hypot(T[:, :, 0] - x, T[:, :, 1] - y).max(1); ins = (d < r * 1.02) & (own == 0); az = np.abs(mid[:, 2])
        if zm: take = ins & ~yel & (np.abs(T[:, :, 2]).max(1) < zm)
        else:
            rim = ins & ~yel & (d > r * .88); z0 = np.percentile(az[rim], 4) - .004; take = ins & (az >= z0)
        if name == 'wheelbarrow': take &= col.max(1) < 110       # the fork is grey, the tyre is black
        own[take] = names.index(w)
    # lighter, part by part; a cut edge stays where it was cut
    parts = []; total = len(T)
    for i, n in enumerate(names):
        s = own == i
        if not s.any(): continue
        p, f = weld(T[s]); tgt = int(max(260, want * s.sum() / total)); idx = f.astype(np.uint32).ravel(); dst = np.zeros_like(idx); pf = p.astype(np.float32).copy()
        k = simplify(dst, idx, pf, target_index_count=tgt * 3, target_error=.02, options=1); f2 = dst[:k].reshape(-1, 3).astype(int); use, inv = np.unique(f2, return_inverse=True)
        parts.append((i, n, p[use], inv.reshape(-1, 3)))
    # paint: a cloud of colour samples off the original, then every texel asks its neighbours
    area = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); pick = rng.choice(len(T), 420000, p=area / area.sum()); a, b = rng.random((2, len(pick), 1)); fl = (a + b) > 1; a, b = np.where(fl, 1 - a, a), np.where(fl, 1 - b, b)
    S = T[pick, 0] + a * (T[pick, 1] - T[pick, 0]) + b * (T[pick, 2] - T[pick, 0]); SU = U[pick, 0] + a * (U[pick, 1] - U[pick, 0]) + b * (U[pick, 2] - U[pick, 0]); SC = tex(img, SU); SO = own[pick]; h, w = img.shape[:2]
    # the old layout is thousands of scraps on black: a colour read at a scrap's edge is not paint
    im = Image.new('1', (w, h)); dr = ImageDraw.Draw(im); [dr.polygon([(a * w - .5, b * h - .5) for a, b in t], fill=1) for t in U % 1.0000001]
    good = tex(binary_erosion(np.array(im), iterations=1)[..., None], SU)[:, 0] > 0
    if name in ('generator', 'compressor', 'wheelbarrow'):      # no thin dark drawing on these, so a thin dark fleck is dirt
        g = np.nonzero(good)[0]; dark = SC[g].max(1) < 120; _, k = cKDTree(S[g]).query(S[g[dark]], 260, workers=-1); good[g[dark][dark[k].mean(1) < .5]] = False
    if name == 'pipelayer':      # torn paint: blue on the cab roof, yellow on the tracks
        good &= ~((S[:, 1] > 1.28) & (S[:, 0] < .3) & (S[:, 0] > -.9) & (SO == 0) & (SC[:, 2] > SC[:, 0] * .62)); good &= ~((S[:, 1] < .5) & (np.abs(S[:, 2]) > .3) & yellow(SC))
    nn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); SN = (nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12))[pick]
    P = np.vstack([p for _, _, p, _ in parts]); off = np.cumsum([0] + [len(p) for _, _, p, _ in parts]); Fa = np.vstack([f + off[k] for k, (_, _, _, f) in enumerate(parts)]); Pi = np.concatenate([np.full(len(f), i) for i, _, _, f in parts])
    nrm = np.vstack([crease(p, f) for _, _, p, f in parts])
    at = xatlas.Atlas(); at.add_mesh(P.astype(np.float32), Fa.astype(np.uint32)); po = xatlas.PackOptions(); po.resolution = TEX; po.padding = 4; po.bilinear = True; co = xatlas.ChartOptions(); co.max_iterations = 2; at.generate(co, po); vm, ind, uv = at[0]
    X = at.width, at.height; uvp = uv * np.array(X); sc = TEX / max(X); uvp *= sc; uv = uvp / TEX
    pos = np.zeros((TEX, TEX, 3), np.float32); nor = np.zeros((TEX, TEX, 3), np.float32); pid = np.full((TEX, TEX), -1)
    for t, (q, o) in enumerate(zip(ind, Pi)):
        A, B_, C = uvp[q]; lo = np.maximum(np.floor(np.minimum(np.minimum(A, B_), C) - 1).astype(int), 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(A, B_), C) + 1).astype(int), TEX)
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); den = (B_[1] - C[1]) * (A[0] - C[0]) + (C[0] - B_[0]) * (A[1] - C[1])
        if abs(den) < 1e-9: continue
        l0 = ((B_[1] - C[1]) * (gx - C[0]) + (C[0] - B_[0]) * (gy - C[1])) / den; l1 = ((C[1] - A[1]) * (gx - C[0]) + (A[0] - C[0]) * (gy - C[1])) / den; l2 = 1 - l0 - l1
        e = .02; m = (l0 >= -e) & (l1 >= -e) & (l2 >= -e)
        if not m.any(): continue
        iy, ix = (gy[m] - .5).astype(int), (gx[m] - .5).astype(int); v = P[vm[q]]; pos[iy, ix] = l0[m, None] * v[0] + l1[m, None] * v[1] + l2[m, None] * v[2]; n = np.cross(v[1] - v[0], v[2] - v[0]); nor[iy, ix] = n / max(np.linalg.norm(n), 1e-12); pid[iy, ix] = o
    out = np.zeros((TEX, TEX, 3), np.float32)
    for i, n, _, _ in parts:
        iy, ix = np.nonzero(pid == i)
        if not len(iy): continue
        s = (SO == i) & good
        if n in wheels: s &= ~yellow(SC)                          # a stray fleck of body paint on a tyre
        K = 18; tree = cKDTree(S[s]); _, k = tree.query(pos[iy, ix], K, workers=-1); c = SC[s][k]; w = (np.einsum('pkc,pc->pk', SN[s][k], nor[iy, ix]) > .25).astype(np.float32); w[w.sum(1) == 0] = 1
        cost = np.einsum('pabc,pb->pa', np.abs(c[:, :, None] - c[:, None]), w) + (1 - w) * 1e6; out[iy, ix] = c[np.arange(len(c)), cost.argmin(1)]
    hole = pid < 0; near = distance_transform_edt(hole, return_distances=False, return_indices=True); out = out[near[0], near[1]]
    buf = io.BytesIO(); Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(buf, 'WEBP', quality=88, method=6)
    # corners that share a place, a normal and a texel share a vertex
    bin_, views, accs, meshes, gn = bytearray(), [], [], [], []

    def put(arr, typ, target=None, mm=False):
        while len(bin_) % 4: bin_.append(0)
        raw = arr.tobytes(); views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(raw), **({'target': target} if target else {})}); bin_.extend(raw)
        accs.append({'bufferView': len(views) - 1, 'componentType': {np.dtype('f4'): 5126, np.dtype('u2'): 5123}[arr.dtype], 'count': len(arr), 'type': typ, **({'min': arr.min(0).tolist(), 'max': arr.max(0).tolist()} if mm else {})}); return len(accs) - 1
    pivot = {'body': np.zeros(3), **{m: nodes[m]['at'] for m in moving}, **{w: np.array([v[0], v[1], 0.]) for w, v in wheels.items()}}
    up = {n: next((q for q in iter_up(nodes, n) if q in moving), 'body') if n in moving else 'body' for n in names}
    for i, n, _, _ in parts:
        s = Pi == i; v = np.hstack([(P[vm[ind[s]]] - pivot[n]).reshape(-1, 3), nrm[s].reshape(-1, 3), uv[ind[s]].reshape(-1, 2)]).astype(np.float32); _, first, inv = np.unique(np.round(v, 4), axis=0, return_index=True, return_inverse=True); q = v[first]
        meshes.append({'primitives': [{'attributes': {'POSITION': put(q[:, :3], 'VEC3', 34962, True), 'NORMAL': put(q[:, 3:6], 'VEC3', 34962), 'TEXCOORD_0': put(q[:, 6:], 'VEC2', 34962)}, 'indices': put(inv.astype(np.uint16).ravel(), 'SCALAR', 34963), 'material': 0}]})
        at0 = pivot[n] - (pivot[up[n]] if n != 'body' else 0); gn.append({'name': n, 'translation': [round(float(t), 5) for t in at0], 'children': [], 'mesh_': len(meshes) - 1, 'up': up[n] if n != 'body' else None})
    ids = {g['name']: k for k, g in enumerate(gn)}; extra = []
    for g in gn:
        u = g.pop('up'); extra.append({'name': g['name'] + '_mesh', 'mesh': g.pop('mesh_')}); g['children'].append(len(gn) + len(extra) - 1)
        if u: gn[ids[u]]['children'].append(ids[g['name']])
    allN = gn + extra
    while len(bin_) % 4: bin_.append(0)
    views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(buf.getvalue())}); bin_.extend(buf.getvalue())
    while len(bin_) % 4: bin_.append(0)
    j = {'asset': {'version': '2.0', 'generator': 'build-machines.py'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': allN, 'meshes': meshes, 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .6}}], 'textures': [{'extensions': {'EXT_texture_webp': {'source': 0}}}], 'images': [{'mimeType': 'image/webp', 'bufferView': len(views) - 1}], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); raw = struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
    open(os.path.join(OUT, name + '.glb'), 'wb').write(raw); print(name, total, '->', len(Fa), f'{len(raw) // 1024}K', f'atlas {X}', {n: int((Pi == i).sum()) for i, n, _, _ in parts}, flush=True)


def iter_up(nodes, n):
    q = nodes[n]['parent']
    while q: yield q; q = nodes[q]['parent']


for n in sys.argv[1:] or M: build(n)
