"""sets.py: miniature sets. katu = a street before the alarm clock · tuohi = a boy's drawing, 750 years old · ovi = the day that was only once"""
from toko import *
def tex_brick(n, a, b, mortar, scale=7., bump=.5):
    m = mat(n, a, .88, bumps=()); nt = m.node_tree; p = nt.nodes['Principled BSDF']; N, L = nt.nodes.new, nt.links.new; tc = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); br = N('ShaderNodeTexBrick'); br.inputs['Color1'].default_value = (*a, 1); br.inputs['Color2'].default_value = (*b, 1); br.inputs['Mortar'].default_value = (*mortar, 1); br.inputs['Scale'].default_value = scale; br.inputs['Mortar Size'].default_value = .022; br.inputs['Mortar Smooth'].default_value = .3; br.inputs['Bias'].default_value = -.1; br.inputs['Brick Width'].default_value = .5; br.inputs['Row Height'].default_value = .22
    sx = N('ShaderNodeSeparateXYZ'); cx = N('ShaderNodeCombineXYZ'); ad = N('ShaderNodeMath'); ad.operation = 'ADD'; L(tc.outputs['Object'], sx.inputs[0]); L(sx.outputs['X'], ad.inputs[0]); L(sx.outputs['Y'], ad.inputs[1]); L(ad.outputs[0], cx.inputs['X']); L(sx.outputs['Z'], cx.inputs['Y']); L(cx.outputs[0], br.inputs['Vector'])
    no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3.; no.inputs['Detail'].default_value = 8; L(tc.outputs['Object'], no.inputs['Vector']); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = .55; L(br.outputs['Color'], mx.inputs['A']); rr = N('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position = .35; rr.color_ramp.elements[0].color = (.30, .28, .30, 1); rr.color_ramp.elements[1].position = .62; L(no.outputs['Fac'], rr.inputs['Fac']); L(rr.outputs['Color'], mx.inputs['B']); L(mx.outputs['Result'], p.inputs['Base Color'])
    B = N('ShaderNodeBump'); B.inputs['Strength'].default_value = bump; B.inputs['Distance'].default_value = .02; B.invert = True; L(br.outputs['Fac'], B.inputs['Height']); n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 40; n2.inputs['Detail'].default_value = 6; L(tc.outputs['Object'], n2.inputs['Vector']); B2 = N('ShaderNodeBump'); B2.inputs['Strength'].default_value = .4; B2.inputs['Distance'].default_value = .008; L(n2.outputs['Fac'], B2.inputs['Height']); L(B.outputs['Normal'], B2.inputs['Normal']); L(B2.outputs['Normal'], p.inputs['Normal']); return m
def backdrop(stops, y, w, h, z0, k=1.):      # a painted sky on a board, lit from itself
    m = bpy.data.materials.new('sky'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new; O = N('ShaderNodeOutputMaterial'); E = N('ShaderNodeEmission'); E.inputs['Strength'].default_value = k; tc = N('ShaderNodeTexCoord'); s = N('ShaderNodeSeparateXYZ'); L(tc.outputs['UV'], s.inputs[0]); no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.6; no.inputs['Detail'].default_value = 7; mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 4.5, 1); L(tc.outputs['UV'], mp.inputs[0]); L(mp.outputs[0], no.inputs['Vector']); ma = N('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = .16; L(no.outputs['Fac'], ma.inputs[0]); L(s.outputs['Y'], ma.inputs[2]); r = N('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1)
    L(ma.outputs[0], r.inputs['Fac']); L(r.outputs['Color'], E.inputs['Color']); L(E.outputs[0], O.inputs['Surface']); o = plane(m, (0, y, z0 + h / 2), w, h, (math.pi / 2, 0, 0)); return o
WD = 1.16
SWITCH = {}
def katu(lit=(1,), far=True, switch=(), day=False, seventies=False, factory=False, sky=None):
    """lit: which windows of the right-hand house glow. arm: 0..1 the tap"""
    random.seed(11); B1 = tex_brick('b1', (.235, .085, .050), (.150, .055, .038), (.060, .055, .055)); B2 = tex_brick('b2', (.190, .095, .060), (.120, .060, .045), (.055, .050, .050)); B3 = tex_brick('b3', (.150, .075, .060), (.105, .050, .045), (.050, .046, .048)); trim = mat('trim', (.34, .32, .29), .8, bumps=(('noise', 20, .5, .01),), vary=.4); frame = mat('frame', (.40, .39, .35), .6, bumps=(('noise', 30, .4, .005),), vary=.25, vscale=9); slate = mat('slate', (.040, .046, .060), .5, bumps=(('noise', 14, .6, .02),), vary=.35); iron = mat('iron', (.018, .020, .022), .42, .6, bumps=(('noise', 40, .3, .004),)); dark = mat('glassd', (.010, .016, .030), .10, spec=.8); glow = mat('glow', (1, .33, .035), .5, emit=1.5); curtain = mat('curt', (.95, .42, .07), .9, emit=.55, bumps=(('noise', 6, .5, .03),)); doors = [mat('d%d' % i, c, .45, bumps=(('noise', 20, .4, .006),), vary=.3) for i, c in enumerate([(.045, .115, .085), (.16, .035, .025), (.035, .055, .12)])]; brass = mat('brs', (.80, .50, .18), .3, 1.); stone = mat('stone', (.145, .150, .165), .34, bumps=(('noise', 26, .5, .010),), vary=.5, vscale=2.2); kerb = mat('kerb', (.20, .20, .205), .55, bumps=(('noise', 18, .6, .012),), vary=.3)
    WIN = []
    def house(side, y0, w, floors, brick, door, idx):
        x = side * WD; X = lambda d: x - side * d      # d: out of the wall, towards the street
        h = .30 + floors * .98; box(brick, (x + side * .7, y0 + w / 2, h / 2), (1.4, w - .008, h), .012); box(trim, (X(.035), y0 + w / 2, h + .02), (.13, w - .01, .075), .012); box(trim, (X(.012), y0 + w / 2, 1.13), (.05, w - .01, .05), .008); box(trim, (X(.018), y0 + w / 2, .09), (.06, w - .02, .18), .01)
        o = box(slate, (x + side * .62, y0 + w / 2, h + .34), (1.45, w, .05), .01, (0, side * -.52, 0)); box(brick, (x + side * .55, y0 + w * .5, h + .62), (.34, .30, .86), .012); [cyl(mat('pot', (.28, .11, .06), .8, vary=.3), (x + side * (.47 + .16 * k), y0 + w * .5, h + 1.03), (x + side * (.47 + .16 * k), y0 + w * .5, h + 1.22), .055, 24, .008) for k in (0, 1)]
        for f in range(floors):
            for c in range(2):
                yc = y0 + w * (.27 + .46 * c) + random.uniform(-.01, .01); zc = .30 + f * .98 + .47
                if f == 0 and c == door:
                    box(trim, (X(.02), yc, .50), (.08, .46, 1.02), .012); box(doors[idx % 3], (X(.045), yc, .47), (.06, .36, .90), .010); [box(doors[idx % 3], (X(.078), yc + q, z), (.012, .13, .26), .008) for q in (-.085, .085) for z in (.27, .62)]; ball(.018, (X(.095), yc - .135, .45), brass, seg=20); box(kerb, (X(.13), yc, .035), (.26, .50, .07), .012); continue
                kk = (side, y0, f, c); sw = kk in SWK; on = kk in LITSET or sw; B0 = set(bpy.data.objects); ww, wh = .40, .60; box(trim, (X(.025), yc, zc - wh / 2 - .045), (.11, ww + .13, .055), .010); box(trim, (X(.015), yc, zc + wh / 2 + .045), (.07, ww + .10, .075), .010); g_ = box(glow if on else dark, (X(.003), yc, zc), (.012, ww, wh), 0); WIN.append((side, y0, f, c, (X(0), yc, zc)))
                C_ = []
                if on: C_ = [box(CUR, (X(.011), yc + q * ww * .37, zc), (.008, ww * .25, wh), .004) for q in (-1, 1)]
                for q in (-ww / 2, 0, ww / 2): box(frame, (X(.012), yc + q, zc), (.060, .030 if q else .020, wh + .02), .004)
                for q in (-wh / 2, 0, wh / 2): box(frame, (X(.014), yc, zc + q), (.062, ww + .02, .032 if q else .038), .004)
                if on: C_.append(point((X(.22), yc, zc), 6, (1, .46, .12), .16))
                if sw: SWITCH[kk] = (C_ + [g_], [box(dark, (X(.003), yc, zc), (.012, ww, wh), 0)])
    global LITSET, SWK, CUR
    SWITCH.clear()
    ys = [-2.2 + i * 1.75 for i in range(7)]; order = [(1, ys[1], 1, 1), (-1, ys[2], 1, 0), (1, ys[2], 2, 0), (-1, ys[3], 2, 1), (1, ys[3], 1, 0), (-1, ys[4], 1, 1), (1, ys[4], 2, 1), (-1, ys[5], 1, 0)]; SWK = {order[i] if isinstance(i, int) else i for i in switch}; CUR = curtain; LITSET = {order[i] for i in lit} | ({(1, ys[a], f, c) for a, f, c in ((3, 1, 0), (3, 2, 1), (4, 0, 1), (4, 1, 1), (4, 2, 0), (5, 1, 0), (5, 2, 1), (6, 1, 1), (6, 2, 0))} if far else set())
    for i, y in enumerate(ys): house(-1, y, 1.75, 3, (B2, B1, B3)[i % 3], i % 2, i); house(1, y, 1.75, 3, (B1, B3, B2)[i % 3], (i + 1) % 2, i + 1)
    # setts: every stone its own, laid in rows, a little hollow in the middle
    V, F_ = [], []; C8 = [(a, b, c) for a in (-.5, .5) for b in (-.5, .5) for c in (-.5, .5)]; FF = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    for r in range(150):
        yy = -3.0 + r * .088
        for c in range(24):
            x_ = -1.30 + c * .1135 + (.055 if r % 2 else 0) + random.uniform(-.006, .006); y_ = yy + random.uniform(-.004, .004); z_ = -.03 - .05 * (1 - min(1, abs(x_) / .9) ** 2) + random.uniform(-.006, .006); a = random.uniform(-.05, .05); n0 = len(V)
            V += [(x_ + p[0] * .104 * math.cos(a) - p[1] * .079 * math.sin(a), y_ + p[0] * .104 * math.sin(a) + p[1] * .079 * math.cos(a), z_ + p[2] * .07) for p in C8]; F_ += [tuple(n0 + q for q in f) for f in FF]
    me = bpy.data.meshes.new('setts'); me.from_pydata(V, [], F_); o = mkob('setts', me, stone); q = o.modifiers.new('b', 'BEVEL'); q.width = .017; q.segments = 3; plane(mat('mud', (.03, .028, .028), .3), (0, 4, -.075), 4, 16)
    for s in (-1, 1):
        for r in range(18): box(kerb, (s * (WD - .13), -2.8 + r * .72, -.005), (.27, .712, .09), .012)
    lx, ly = -(WD - .30), 2.1; cyl(iron, (lx, ly, 0), (lx, ly, 2.05), .030); cyl(iron, (lx, ly, 0), (lx, ly, .30), .055); torus(.036, .014, (lx, ly, .33), iron); cyl(iron, (lx - .16, ly, 1.92), (lx + .16, ly, 1.92), .014); lamp = mat('lamp', (.8, .8, .78), .4, emit=0.) if day else mat('lamp', (1, .70, .32), .4, emit=9.); cyl(lamp, (lx, ly, 2.16), (lx, ly, 2.30), .045, 24, .02); gl = mat('gl', (.9, .95, 1), .05, trans=1.); g = cyl(gl, (lx, ly, 2.07), (lx, ly, 2.36), .125, 6, 0); g.visible_shadow = False; cyl(iron, (lx, ly, 2.04), (lx, ly, 2.075), .10, 6); 
    cyl(iron, (lx, ly, 2.36), (lx, ly, 2.52), .175, 6, 0, r2=.03); ball(.03, (lx, ly, 2.54), iron, seg=16); None if day else point((lx, ly, 2.22), 34, (1, .66, .30), .07)
    wool = mat('smoke', (.62, .60, .66), 1., sheen=.5, bumps=(('noise', 9, .8, .03),))      # cotton wool out of a chimney
    for (sx, yy, zz) in ((-1, ys[3] + .87, 4.55), (1, ys[4] + .87, 4.55)):
        for k in range(7): ball(.09 + .045 * k, (sx * (WD + .53) + .10 * k * k * .28 + random.uniform(-.05, .05), yy + random.uniform(-.1, .1), zz + .17 * k), wool, lump=.05, lscale=2.2, seg=40)
    if seventies:      # television has come to the street
        al = mat('alu', (.60, .62, .64), .35, .9)
        for sd, i, h in ((1, 1, .95), (1, 3, 1.1), (1, 5, .9), (-1, 2, 1.0), (-1, 4, 1.1)):
            x_, y_, z_ = sd * (WD + .55), ys[i] + .60, .30 + 3 * .98 + .9; cyl(al, (x_, y_, z_), (x_, y_, z_ + h), .013, 12, 0); cyl(al, (x_ - .30, y_, z_ + h - .04), (x_ + .30, y_, z_ + h - .04), .009, 12, 0)
            for q in range(7): cyl(al, (x_ - .28 + q * .093, y_ - .20 + q * .012, z_ + h - .04), (x_ - .28 + q * .093, y_ + .20 - q * .012, z_ + h - .04), .006, 10, 0)
    if factory:      # the mill at the end of the street
        fb = tex_brick('fb', (.150, .062, .045), (.110, .048, .038), (.05, .045, .045), 5.); box(fb, (0, 11.4, 1.7), (5.2, 1.2, 3.4), .02); box(trim, (0, 10.78, 3.42), (5.3, .14, .10), .01)
        for r in range(3): [box(glow, (-1.95 + c * .557, 10.79, .72 + r * .98), (.30, .03, .56), 0) for c in range(8)]; [box(frame, (-1.95 + c * .557 , 10.77, .72 + r * .98), (.018, .03, .56), 0) for c in range(8)]
        for x_, h, k_ in ((-1.15, 6.9, 1.), (.55, 7.9, 1.15)):
            cyl(fb, (x_, 11.6, 3.2), (x_, 11.6, h), .30 * k_, 40, 0, r2=.19 * k_); torus(.205 * k_, .035, (x_, 11.6, h - .1), fb); torus(.235 * k_, .030, (x_, 11.6, h - .9), fb)
            for k in range(9): ball(.20 + .085 * k, (x_ + .10 * k + .035 * k * k + random.uniform(-.06, .06), 11.6 + random.uniform(-.1, .1), h + .10 + .26 * k), wool, lump=.09, lscale=2.2, seg=40)
    backdrop(sky or [(.07, (1., .46, .20)), (.20, (.70, .30, .30)), (.335, (.185, .150, .330)), (.52, (.030, .055, .165)), (.75, (.010, .020, .070))], 13.5, 34, 19.5, -1.5, 1.25 if day else .55)
    return dict(win=WIN, first=order)
def haze(y, w, h, col, a, k=1.):      # a card of gauze across the street, thick at the foot: that is how a stage makes morning air
    m = bpy.data.materials.new('hz'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new; O = N('ShaderNodeOutputMaterial'); mx = N('ShaderNodeMixShader'); T = N('ShaderNodeBsdfTransparent'); E = N('ShaderNodeEmission'); E.inputs['Color'].default_value = (*col, 1); E.inputs['Strength'].default_value = k; tc = N('ShaderNodeTexCoord'); s = N('ShaderNodeSeparateXYZ'); L(tc.outputs['UV'], s.inputs[0]); r = N('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (a, a, a, 1); e[1].position = 1; e[1].color = (0, 0, 0, 1); L(s.outputs['Y'], r.inputs['Fac']); L(r.outputs['Color'], mx.inputs['Fac']); L(T.outputs[0], mx.inputs[1]); L(E.outputs[0], mx.inputs[2]); L(mx.outputs[0], O.inputs['Surface']); o = plane(m, (0, y, h / 2 - .06), w, h, (math.pi / 2, 0, 0)); o.visible_shadow = False; o.visible_diffuse = o.visible_glossy = False; return o
def tuohi_wire(png, crop, thr=.5, simp=2.2):      # a drawing -> its lines, as lists of points
    from skimage.morphology import skeletonize; from PIL import Image; im = np.asarray(Image.open(png).convert('L').crop(crop).resize(((crop[2] - crop[0]) * 3, (crop[3] - crop[1]) * 3), Image.BICUBIC)).astype(float) / 255; sk = skeletonize(im < .62); H, W = sk.shape; nb = lambda y, x: [(y + a, x + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and 0 <= y + a < H and 0 <= x + b < W and sk[y + a, x + b]]
    P = {(y, x) for y, x in zip(*np.nonzero(sk))}; deg = {p: len(nb(*p)) for p in P}; used = set(); out = []
    for st in sorted(P, key=lambda p: (deg[p] != 1, deg[p] == 2)):
        for n0 in nb(*st):
            if frozenset((st, n0)) in used: continue
            path = [st, n0]; used.add(frozenset((st, n0)))
            while deg[path[-1]] == 2:
                nx = [q for q in nb(*path[-1]) if frozenset((path[-1], q)) not in used and q != path[-2]]
                if not nx: break
                used.add(frozenset((path[-1], nx[0]))); path.append(nx[0])
            if len(path) > 9: out.append([(x / W, y / H) for y, x in path])
    return out, W / H

def sheet(w, prof, m, nx=40, hole=None, name='sheet', bend=None):      # a sheet bent along a side profile [(y, z)...]: uv u = across, v = along
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); L = [0.]
    for a, b in zip(prof, prof[1:]): L.append(L[-1] + math.dist(a, b))
    V = [[bm.verts.new(bend(w * (i / nx - .5), y, z, i / nx, l / L[-1]) if bend else (w * (i / nx - .5), y, z)) for i in range(nx + 1)] for (y, z), l in zip(prof, L)]
    for j in range(len(prof) - 1):
        for i in range(nx):
            if hole and hole(w * ((i + .5) / nx - .5), (L[j] + L[j + 1]) / 2): continue
            f = bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i])); f.smooth = True
            for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): lp[uv].uv = (a / nx, L[b] / L[-1])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); return link(bpy.data.objects.new(name, me)), L[-1]
def printed(n, base, inkc, pics, size, rough=.85, carve=.0, fibre=((3, 60), .35), marks=None, bump=.35, glow=0.):
    """a sheet of bark or paper. pics: [(png, x0, z0, w)] in metres on the sheet (white = nothing); size (w, h) in metres; carve > 0 presses the lines in"""
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']; N, L = nt.nodes.new, nt.links.new; p.inputs['Roughness'].default_value = rough; tc = N('ShaderNodeTexCoord'); sc = N('ShaderNodeMapping'); sc.inputs['Scale'].default_value = (size[0], size[1], 1); L(tc.outputs['UV'], sc.inputs['Vector'])
    def nz(scale, det, sx=1., sy=1.): mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (sx, sy, 1); L(sc.outputs[0], mp.inputs[0]); t = N('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = det; L(mp.outputs[0], t.inputs['Vector']); return t.outputs['Fac']
    def ramp(f, a, b): r = N('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = a[0], (*a[1], 1); e[1].position, e[1].color = b[0], (*b[1], 1); L(f, r.inputs['Fac']); return r.outputs['Color']
    def mul(a, b, k=1.): x = N('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs['Factor'].default_value = k; L(a, x.inputs['A']); L(b, x.inputs['B']); return x.outputs['Result']
    (fx, fy), fk = fibre; big = nz(1.3, 6); col = ramp(big, (.32, tuple(c * .62 for c in base)), (.68, tuple(min(1, c * 1.15) for c in base))); fib = nz(1., 5, fx, fy); col = mul(col, ramp(fib, (.30, (.45, .40, .36)), (.62, (1, 1, 1))), fk); H = [(fib, bump)]
    if marks: k_ = nz(1., 1.5, *marks); mk = ramp(k_, (.655, (1, 1, 1)), (.70, (.16, .085, .05))); col = mul(col, mk, .9)      # the little dashes a birch breathes through
    for (png, x0, z0, w) in pics:
        im = bpy.data.images.load(HERE + '/tex/' + png); im.colorspace_settings.name = 'Non-Color'; h = w * im.size[1] / im.size[0]; mp = N('ShaderNodeMapping'); mp.inputs['Location'].default_value = (-x0 / w, -z0 / h, 0); mp.inputs['Scale'].default_value = (1 / w, 1 / h, 1); L(sc.outputs[0], mp.inputs[0]); t = N('ShaderNodeTexImage'); t.image = im; t.extension = 'EXTEND'; t.interpolation = 'Cubic'; L(mp.outputs[0], t.inputs['Vector']); iv = N('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; L(t.outputs['Color'], iv.inputs[1]); mk = N('ShaderNodeMath'); mk.operation = 'MULTIPLY'; L(iv.outputs[0], mk.inputs[0]); L(t.outputs['Alpha'], mk.inputs[1])
        x = N('ShaderNodeMix'); x.data_type = 'RGBA'; L(mk.outputs[0], x.inputs['Factor']); L(col, x.inputs['A']); x.inputs['B'].default_value = (*inkc, 1); col = x.outputs['Result']
        if carve: H.append((mk.outputs[0], -carve))
    L(col, p.inputs['Base Color']); nrm = None
    for f, k in H: B = N('ShaderNodeBump'); B.invert = k < 0; B.inputs['Strength'].default_value = min(1, abs(k)); B.inputs['Distance'].default_value = .012 if k > 0 else .030; L(f, B.inputs['Height']); (L(nrm, B.inputs['Normal']) if nrm else None); nrm = B.outputs['Normal']
    L(nrm, p.inputs['Normal'])
    if glow: p.inputs['Subsurface Weight'].default_value = glow; p.inputs['Subsurface Radius'].default_value = (.05, .03, .015)
    return m
def tuohi(hgt=2.35, at=(.26, .85), lean=.10, grow=1., boil=0, bow=0., shut=0.):
    """birch bark as the whole world; his letters scratched in the wall; his giant bent out of willow"""
    r = 1.0; yb = 1.75; prof = [(-6 + i * .25, 0) for i in range(int((yb - r + 6) / .25) + 1)]; prof += [(yb - r + r * math.sin(t), r - r * math.cos(t)) for t in np.linspace(.0, math.pi / 2, 24)[1:]]; prof += [(yb + .02 * math.sin(z * 2), r + z) for z in np.linspace(.1, 5.5, 40)]; W = 9.; tot = sum(math.dist(a, b) for a, b in zip(prof, prof[1:])); wall = lambda z: tot - (6.5 - z)
    bark = printed('bark', (.74, .43, .205), (.060, .026, .012), [('letters.png', W / 2 - 1.02, wall(2.92), 2.02), ('name.png', W / 2 - .52, wall(2.50), 1.02)], (W, tot), .72, carve=1., fibre=((.8, 26), .34), marks=(1.7, 17), bump=.55); sheet(W, prof, bark, 60, name='bark', bend=lambda x, y, z, u, v: (x, y + .10 * noise.noise(Vector((x * .5, v * 7, 3))), z + (.035 * noise.noise(Vector((x * 1.1, y * 1.1, 0))) if z < .02 else 0)))
    twig = mat('twig', (.115, .048, .022), .62, bumps=(('noise', 22, .6, .008), ('noise', 90, .4, .002)), vary=.5, vscale=8); P, asp = tuohi_wire(HERE + '/tex/giant.png', (0, 0, 199, 228)); X0, Y0 = at; w = hgt * asp; n = 0; P = [q if q[0][1] >= q[-1][1] else q[::-1] for q in P]; lo = lambda q: 1 - max(y for _, y in q); hi_ = lambda q: 1 - min(y for _, y in q)
    for q in P:
        a, b = lo(q) * .62, lo(q) * .62 + .38; g = min(1, max(0, (grow - a) / (b - a)))      # a line starts when the lines below it have got that far
        if g < .04: continue
        q = q[:max(12, int(len(q) * g))]; q = np.array(q); k = max(2, min(34, len(q) // 9)); q = q[np.linspace(0, len(q) - 1, k).astype(int)]; q = np.vstack([q[:1], (q[:-2] + q[1:-1] * 2 + q[2:]) / 4, q[-1:]]) if len(q) > 3 else q; pts = [Vector((X0 + (x - .5) * w, Y0 - (lean + bow) * (1 - y) ** 2 * hgt + .07 * noise.noise(Vector((x * 4, y * 4, n * .7))) + .007 * noise.noise(Vector((x * 9, y * 9, boil * 3.1))), .03 + (1 - y) * hgt * (1 - .5 * bow) + .006 * noise.noise(Vector((x * 9, y * 9, 7 + boil * 3.1))))) for x, y in q]; L_ = sum((a - b).length for a, b in zip(pts, pts[1:]))
        if L_ < .05: continue
        rr = .024 if L_ > .5 else .017; sweep([tuple(v) for v in pts], [rr * random.uniform(.92, 1.1) for _ in pts], twig, n=max(6, int(L_ / .02)), seg=14, lump=.0035, lscale=14); n += 1
    return n
def lantern(at, s=1.):      # tin, horn windows, a candle
    B4 = set(bpy.data.objects); x, y, z = at; tin = mat('tin', (.10, .085, .07), .45, .85, bumps=(('noise', 30, .4, .004),), vary=.4, vscale=12); R = .085 * s; H = .20 * s; cyl(tin, (x, y, z), (x, y, z + .022 * s), R * 1.12, 40); cyl(tin, (x, y, z + H), (x, y, z + H + .018 * s), R * 1.12, 40); cyl(tin, (x, y, z + H + .0175 * s), (x, y, z + H + .1025 * s), R * 1.05, 40, .003, r2=R * .18); torus(.032 * s, .006 * s, (x, y, z + H + .128 * s), tin, (math.pi / 2, 0, 0))
    for i in range(4): a = math.pi / 4 + i * math.pi / 2; cyl(tin, (x + R * math.cos(a), y + R * math.sin(a), z), (x + R * math.cos(a), y + R * math.sin(a), z + H), .007 * s, 12, 0)
    cyl(mat('wax', (.9, .82, .62), .5, sss=.4), (x, y, z + .02 * s), (x, y, z + .09 * s), .024 * s, 24); f = ball(.017 * s, (x, y, z + .125 * s), mat('flame', (1, .62, .20), .5, emit=26.), (1, 1, 2.0), seg=24); f.visible_shadow = False
    for o in set(bpy.data.objects) - B4: o.visible_shadow = False      # the tin does not darken the room
def ovi(hinge=1.15):
    """a wall that is the real almanac page for February 1712, and under its row 30 a door cut in the paper"""
    S_ = .0076; PW, PH = 466 * S_, 817 * S_; x0, x1, h = -1.10, .02, 1.46; ny = 130; prof = [(1.2, i * PH / ny) for i in range(ny + 1)]
    paper = printed('page', (.70, .585, .400), (.030, .022, .020), [('page.png', 0, 0, PW)], (PW, PH), .88, fibre=((5, 9), .30), bump=.25, glow=.25); bl = printed('blank', (.70, .585, .400), (0, 0, 0), [], (1, 1), .88, fibre=((5, 9), .30), bump=.25, glow=.25)
    fr = lambda x, y, z, u, v: (x, y + .05 * noise.noise(Vector((x * .8, z * .8, 1))) - .30 * max(0, abs(u - .5) - .44) ** 1 * 6 * (.5 + .5 * math.sin(z * 1.3 + (3 if u > .5 else 0))) - .9 * max(0, v - .955) * 6, z)
    o, _ = sheet(PW, prof, paper, 110, hole=lambda x, z: x0 < x < x1 and z < h, name='page', bend=fr); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .022; q.offset = 1
    w = x1 - x0; fl = [(0, i * h / 40) for i in range(41)]; o, _ = sheet(w, fl, bl, 30, name='flap', bend=lambda x, y, z, u, v: (x0 + w * u * math.cos(hinge * (.75 + .35 * u)) , 1.18 - w * u * math.sin(hinge * (.75 + .35 * u)), z * 1.004)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .022
    ring = mat('ring', lin('#c3221a'), .85, bumps=(('noise', 60, .5, .004),)); cx, cz = -PW / 2 + (521 - 484 + 6) * S_, PH - (566 - 22 + 6) * S_; P = [(cx + (.215 + .012 * math.sin(3 * a)) * math.cos(a), 1.165 - .010 * a / 6, cz + (.135 + .008 * math.cos(2 * a)) * math.sin(a)) for a in np.linspace(.6, .6 + math.tau * 1.08, 40)]; sweep(P, [.0095] * 40, ring, n=160, seg=14, lump=.002, lscale=20)
    backdrop([(.0, (1., .60, .20)), (.35, (1., .42, .09)), (.8, (.80, .22, .035)), (1., (.45, .10, .02))], 2.9, 2.3, 2.6, -.3, 1.25); random.seed(2)
    return dict(door=(x0, x1, h), y=1.2, S=S_)
def snow(n, src, seed=4):      # cotton wool, thrown out of the door
    random.seed(seed); m = mat('snow', (.92, .93, .96), .9, sss=.25, sheen=.3, bumps=(('noise', 60, .6, .006),)); (x0, x1, h), y = src
    for i in range(n):
        t = random.random() ** .75; x = random.uniform(x0 + .06, x1 - .06) * (1 - t * .1) + t * random.uniform(-.15, 1.0); yy = y - t * 2.6; z = max(.05, random.uniform(.15, h - .08) + t * random.uniform(-.55, .95))
        if yy < 0 and abs(x - .56) < .46 and z < 1.75: continue      # never in front of the face
        ball(random.uniform(.008, .021), (x, yy, z), m, lump=.004, lscale=40, seg=14)
    for (cx, cy, r, sx, sy, sz) in ((-.45, 1.15, .62, 1.0, 1.0, .42), (-.30, .72, .55, 1.25, .9, .26), (.10, .40, .50, 1.3, .8, .16), (-.45, .45, .34, 1.1, 1, .20)): ball(r, (cx, cy, -.02), m, (sx, sy, sz), lump=.05, lscale=2.4, seg=128)
    for i in range(46): a = random.uniform(0, math.tau); d_ = random.uniform(.6, 1.25); ball(random.uniform(.010, .030), (-.15 + d_ * math.cos(a) * 1.15, .55 + d_ * math.sin(a) * .75, .012), m, lump=.004, lscale=40, seg=14)

def sleeper(k, w=.40, h=.60):      # a shadow on the curtain: a nightcap, a head, shoulders. k 0..1 he sits up. points in the window's own plane, clipped to the glass
    P = [(-.21, -.40), (-.20, -.17), (-.15, -.105), (-.055, -.085), (-.050, -.060), (-.088, -.025), (-.108, .02), (-.095, .075), (-.080, .10), (-.052, .165), (0, .215), (.07, .222), (.135, .175), (.160, .118), (.178, .098), (.170, .070), (.145, .072), (.138, .098), (.105, .150), (.075, .150), (.092, .095), (.100, .07), (.106, .02), (.085, -.03), (.050, -.060), (.055, -.085), (.15, -.105), (.20, -.17), (.21, -.40)]
    Q = [Vector((x, z, 0)) for x, z in P]; P = [(q.x, q.y) for a_, b_, c_, d_ in zip(Q[-1:] + Q[:-1], Q, Q[1:] + Q[:1], Q[2:] + Q[:2]) for t in (0, .25, .5, .75) for q in [.5 * ((2 * b_) + (c_ - a_) * t + (2 * a_ - 5 * b_ + 4 * c_ - d_) * t * t + (3 * b_ - a_ - 3 * c_ + d_) * t ** 3)]]
    P = [(x, z - .42 * (1 - k) + .03) for x, z in P]
    for ax, sg, lim in ((0, 1, w / 2 - .02), (0, -1, w / 2 - .02), (1, 1, h / 2 - .02), (1, -1, h / 2 - .02)):
        out = []
        for a, b in zip(P, P[1:] + P[:1]):
            ia, ib = a[ax] * sg <= lim, b[ax] * sg <= lim
            if ia: out.append(a)
            if ia != ib: t = (lim * sg - a[ax]) / (b[ax] - a[ax]); out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
        P = out
        if not P: return None
    return P
def bed(night=False):
    """seen from the ceiling: the bed stands up like a wall, so the face looks straight at us"""
    fl = mat('plank', (.30, .165, .080) if not night else (.26, .150, .085), .55, bumps=(('noise', 5, .4, .02), ('noise', 50, .35, .004)), vary=.5, vscale=5, coat=.15); oak = mat('oak', (.36, .175, .070), .45, bumps=(('noise', 9, .4, .012),), vary=.35, coat=.3); linen = mat('linen', (.86, .83, .76), .9, sheen=.3, bumps=(('noise', 7, .8, .03), ('noise', 120, .3, .002))); tick = mat('tick', (.70, .66, .56), .9, bumps=(('noise', 60, .4, .003),)); red = mat('blanket', lin('#b8321f'), 1., sheen=.7, bumps=(('noise', 90, .9, .006), ('noise', 7, .5, .02)), vary=.18)
    for i in range(12): x = -1.65 + i * .30; [box(fl, (x, .52, z), (.292, .04, 2.38), .006) for z in ((-3.0 + (i % 3) * .55) + 2.4 * k for k in range(4))]
    box(oak, (0, .28, .62), (1.34, .40, 2.46), .03); box(tick, (0, .13, .62), (1.24, .26, 2.34), .07, seg=5); box(oak, (0, .10, 1.93), (1.42, .60, .11), .04); [ball(.070, (s * .71, -.12, 1.93), oak, seg=40) for s in (-1, 1)]
    ball(1., (0, .06, 1.33), mat('pillow', (.93, .91, .86), .9, sheen=.4, bumps=(('noise', 6, .9, .04), ('noise', 120, .3, .002))), (.52, .20, .36), lump=.045, lscale=1.7, seg=96)
    return dict(red=red, linen=linen, oak=oak)
def blanket(m, breath=0., wide=1.36):
    """a wool blanket over a small sleeper"""
    n = 44; prof = [(0, -.62 + i * (1.42 / n)) for i in range(n + 1)]
    def bn(x, y, z, u, v): body = math.exp(-(x / .27) ** 4) * (1 - .45 * ease_(1 - v)); ex = max(0, abs(x) - .60); return (x - math.copysign(ex * .5, x), -.045 - (.215 + .022 * breath) * body - .17 * math.exp(-((z - .06) / .15) ** 2) * math.exp(-(x / .24) ** 4) - .02 * noise.noise(Vector((x * 5, z * 5, 2))) - .012 * noise.noise(Vector((x * 13, z * 11, 5))) + ex * 3.2, z)
    ease_ = lambda c: c * c * (3 - 2 * c); o, _ = sheet(wide, prof, m['red'], 60, name='blanket', bend=bn); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .022; q = o.modifiers.new('u', 'SUBSURF'); q.levels = q.render_levels = 1
    prof = [(0, .74 + i * .02) for i in range(9)]; o, _ = sheet(wide, prof, m['linen'], 60, name='fold', bend=lambda x, y, z, u, v: (lambda p: (p[0], p[1] - .020 - .025 * math.sin(math.pi * v), p[2]))(bn(x, y, z, u, 1.))); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .016; q = o.modifiers.new('u', 'SUBSURF'); q.levels = q.render_levels = 1
def phone(m_scr=None, on=False, at=(0, 0, 0), s=1., rot=0.):
    body = mat('phb', (.012, .013, .018), .25, .3, coat=.6); scr = mat('phs', (.05, .55, .75) if on else (.006, .008, .012), .1, emit=2.2 if on else 0., coat=.8); wh = mat('phw', (1, 1, 1), .4, emit=5. if on else 0.); E = grp('ph', at, 0, s); before = set(bpy.data.objects); box(body, (0, 0, 0), (.30, .035, .60), .014, seg=5); box(scr, (0, -.0185, 0), (.272, .002, .572), 0)
    if on:      # a bell
        P = [(-.075, -.045), (-.060, -.020), (-.052, .045), (-.030, .080), (0, .090), (.030, .080), (.052, .045), (.060, -.020), (.075, -.045)]; me = bpy.data.meshes.new('bell'); me.from_pydata([(x, -.0205, z + .03) for x, z in P], [], [tuple(range(len(P)))]); mkob('bell', me, wh, smooth=False); ball(.017, (0, -.0205, -.030), wh, (1, .1, 1), seg=20)
    for o in set(bpy.data.objects) - before: o.parent = E
    E.rotation_euler.y = rot; return E

def coinmat(): return mat('bronze', (.55, .30, .10), .34, .95, bumps=(('noise', 30, .3, .003),), vary=.35, vscale=9)
def coinface(png):      # a photograph of a real penny, pressed into the metal
    m = mat('face', (1, 1, 1), .36, .82); nt = m.node_tree; p = nt.nodes['Principled BSDF']; N, L = nt.nodes.new, nt.links.new; im = bpy.data.images.load(HERE + '/tex/' + png, check_existing=True); t = N('ShaderNodeTexImage'); t.image = im; g = N('ShaderNodeGamma'); g.inputs["Gamma"].default_value = 1.08; L(t.outputs['Color'], g.inputs['Color']); L(g.outputs[0], p.inputs['Base Color']); B = N('ShaderNodeBump'); B.inputs['Strength'].default_value = .55; B.inputs['Distance'].default_value = .006; L(t.outputs['Color'], B.inputs['Height']); L(B.outputs['Normal'], p.inputs['Normal']); return m
def coin(m, face, loc, rx, rz, r=.092):
    E = grp('coin', loc, 0, 1.); before = set(bpy.data.objects); cyl(m, (0, 0, -.007), (0, 0, .0065), r, 80, .003); n = 80; me = bpy.data.meshes.new('disc'); me.from_pydata([(r * .985 * math.cos(i * math.tau / n), r * .985 * math.sin(i * math.tau / n), .0072) for i in range(n)], [], [tuple(range(n))]); u = me.uv_layers.new().data
    for i in range(n): u[i].uv = (.5 + .497 * math.cos(i * math.tau / n), .5 + .497 * math.sin(i * math.tau / n))
    mkob('disc', me, face, smooth=False)
    for o in set(bpy.data.objects) - before: o.parent = E
    E.rotation_euler = (Matrix.Rotation(rx, 3, 'X') @ Matrix.Rotation(rz, 3, 'Z')).to_euler(); return E
