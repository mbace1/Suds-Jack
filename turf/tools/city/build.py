#!/usr/bin/env python3
"""THE CITY: one real 3D block per fight, rendered from the board's own camera.

  <python with bpy, numpy, scipy, OpenEXR, pillow> turf/tools/city/build.py [id ...] [--ss 8] [--samples 96]

The grid is a 2:1 isometric one, which IS an orthographic camera at 45 degrees
of yaw and 30 of elevation; `frame` puts it so that tile (0,0) lands exactly on
the layout's origin (js/slab.js holds the same numbers and a gate compares
them). So the ground always lies under the grid, and moving a wall or a lamp is
an edit here, never a repaint. Everything is made in this file: no downloads.

World: one tile is one unit, x runs down-right on the screen, y down-left.
"""
import bpy, json, math, os, random, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); TURF = os.path.join(HERE, '../..'); OUT = TURF + '/art-src/backgrounds/city'
TMP = os.environ.get('CITY_TMP', '/tmp')
js = open(TURF + '/js/slab.js').read()
num = lambda k: float(re.search(rf'\b{k} = ([\d.]+)', js).group(1))
WALL, DEPTH, RB, RF, SKY = num('WALL'), num('DEPTH'), num('RIM_BACK'), num('RIM_FRONT'), 14
U = 32 / math.sqrt(2); UZ = U * math.cos(math.radians(30))       # board units per world unit, flat and upright
HW = (WALL - 6) / UZ

def layout(c, r):
    rim = RB + RF
    return dict(w=math.ceil((c + r) * 16 + rim * 32 + SKY * 2), h=math.ceil((c + r) * 8 + rim * 16 + WALL + DEPTH + SKY), ox=round((r + rim) * 16 + SKY), oy=round(WALL + 16 + RB * 16))

# ── materials ──────────────────────────────────────────────────────
lin = lambda h: tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 3294 for i in (1, 3, 5)) + (1,)
class M:
    """A tiny node writer."""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = s.t.nodes['Principled BSDF']
        s.co = s.n('ShaderNodeTexCoord').outputs['Object']
    def n(s, k, **kw):
        q = s.t.nodes.new(k)
        for a, v in kw.items(): setattr(q, a, v)
        return q
    def set(s, sock, v):
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        else: sock.default_value = v
    def noise(s, scale, detail=6, rough=.6, at=None, stretch=None):
        q = s.n('ShaderNodeTexNoise'); co = at or s.co
        if stretch: mp = s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; s.set(mp.inputs[0], co); co = mp.outputs[0]
        s.set(q.inputs['Vector'], co); q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough
        return q.outputs[0]
    def ramp(s, v, *stops):
        q = s.n('ShaderNodeValToRGB'); s.set(q.inputs[0], v); e = q.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = lin(c) if isinstance(c, str) else (c, c, c, 1)
        return q.outputs[0]
    def mix(s, f, a, b, how='MIX'):
        q = s.n('ShaderNodeMix', data_type='RGBA', blend_type=how)
        s.set(q.inputs[0], f); s.set(q.inputs[6], lin(a) if isinstance(a, str) else a); s.set(q.inputs[7], lin(b) if isinstance(b, str) else b); return q.outputs[2]
    def math(s, op, a, b=0.):
        q = s.n('ShaderNodeMath', operation=op); s.set(q.inputs[0], a); s.set(q.inputs[1], b); return q.outputs[0]
    def bump(s, h, k, d=.05, base=None):
        q = s.n('ShaderNodeBump'); s.set(q.inputs['Height'], h); q.inputs['Strength'].default_value = k; q.inputs['Distance'].default_value = d
        if base: s.set(q.inputs['Normal'], base)
        return q.outputs[0]
    def done(s, col, rough=.8, normal=None, metal=0., emit=None, power=0.):
        s.set(s.b.inputs['Base Color'], lin(col) if isinstance(col, str) else col); s.set(s.b.inputs['Roughness'], rough); s.b.inputs['Metallic'].default_value = metal
        if normal: s.set(s.b.inputs['Normal'], normal)
        if emit is not None: s.set(s.b.inputs['Emission Color'], lin(emit) if isinstance(emit, str) else emit); s.set(s.b.inputs['Emission Strength'], power)
        return s.m

def plain(name, col, rough=.7, metal=0., grit=.35):
    m = M(name); a = m.noise(3); c = m.mix(m.ramp(a, (.35, 0.), (.7, 1.)), col, tuple(x * (1 - grit) for x in lin(col)[:3]) + (1,))
    return m.done(c, rough, m.bump(m.noise(40), .15, .02), metal)

def masks(mask):
    """Top-down picture: R worn paint, G standing water, B grime."""
    im = bpy.data.images.new('mask', mask.shape[1], mask.shape[0], float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    a = np.ones((*mask.shape[:2], 4), 'f4'); a[..., :3] = mask; im.pixels.foreach_set(a[::-1].ravel()); im.pack(); return im

def ground(kind, img, ext):
    m = M('ground ' + kind); u0, v0, u1, v1 = ext
    mp = m.n('ShaderNodeMapping'); mp.inputs['Location'].default_value = (-u0 / (u1 - u0), v1 / (v1 - v0), 0); mp.inputs['Scale'].default_value = (1 / (u1 - u0), 1 / (v1 - v0), 1); m.set(mp.inputs[0], m.co)
    tex = m.n('ShaderNodeTexImage', image=img, interpolation='Cubic'); m.set(tex.inputs[0], mp.outputs[0])
    sep = m.n('ShaderNodeSeparateColor'); m.set(sep.inputs[0], tex.outputs[0]); paint, wet, grime = sep.outputs[0], sep.outputs[1], sep.outputs[2]
    big, mid, fine = m.noise(.7, 5), m.noise(4, 8, .7), m.noise(55, 4, .8)
    if kind == 'asphalt':
        c = m.ramp(mid, (.3, '#56575c'), (.55, '#6a6a6d'), (.75, '#7c7976')); h = fine
        vor = m.n('ShaderNodeTexVoronoi', feature='F1'); vor.inputs['Scale'].default_value = 34; m.set(vor.inputs['Vector'], m.co)
        c = m.mix(m.ramp(vor.outputs['Distance'], (.12, .5), (.3, 0.)), c, '#85827c'); h = m.math('SUBTRACT', fine, m.math('MULTIPLY', vor.outputs['Distance'], .6))
        nor = m.bump(h, .5, .02)
    elif kind in ('paving', 'concrete'):
        br = m.n('ShaderNodeTexBrick'); m.set(br.inputs['Vector'], m.co); br.offset = 0 if kind == 'concrete' else .5; s = 1 if kind == 'paving' else .5
        for k, v in {'Scale': s, 'Mortar Size': .018 if kind == 'paving' else .012, 'Brick Width': .5, 'Row Height': .5, 'Mortar Smooth': .3}.items(): br.inputs[k].default_value = v
        a, b = ('#928d86', '#777577') if kind == 'paving' else ('#8a8682', '#7c7977')
        br.inputs['Color1'].default_value = lin(a); br.inputs['Color2'].default_value = lin(b); br.inputs['Mortar'].default_value = lin('#2c2b2d')
        c = m.mix(m.ramp(mid, (.35, .75), (.7, 0.)), br.outputs[0], '#4c4a4a'); nor = m.bump(fine, .25, .015, m.bump(m.math('SUBTRACT', 1., br.outputs[1]), .8, .03))
    else:                                                                        # cobble
        br = m.n('ShaderNodeTexBrick'); w = m.n('ShaderNodeMix', data_type='VECTOR'); m.set(w.inputs[0], .03)
        nz = m.n('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; m.set(nz.inputs['Vector'], m.co); m.set(w.inputs[4], m.co); m.set(w.inputs[5], nz.outputs[1]); m.set(br.inputs['Vector'], w.outputs[1])
        for k, v in {'Scale': 1, 'Mortar Size': .022, 'Brick Width': .25, 'Row Height': .2, 'Mortar Smooth': .9}.items(): br.inputs[k].default_value = v
        br.inputs['Color1'].default_value = lin('#958e86'); br.inputs['Color2'].default_value = lin('#6c696c'); br.inputs['Mortar'].default_value = lin('#232224')
        c = m.mix(m.ramp(mid, (.35, .5), (.7, 0.)), br.outputs[0], '#403f41'); nor = m.bump(fine, .2, .01, m.bump(m.math('SUBTRACT', 1., br.outputs[1]), 1., .07))
    c = m.mix(m.ramp(big, (.38, .45), (.62, 0.)), c, '#3a393b')
    c = m.mix(grime, c, '#26242a')
    c = m.mix(m.math('MULTIPLY', paint, m.ramp(mid, (.38, .15), (.55, .8))), c, '#b9b3a4')
    damp = m.ramp(wet, (.35, 0.), (.55, 1.)); pool = m.ramp(wet, (.6, 0.), (.66, 1.))
    c = m.mix(m.math('MULTIPLY', damp, .3), c, '#1c1d22')
    rough = m.mix(pool, m.mix(damp, (.82, .82, .82, 1), (.38, .38, .38, 1)), (.03, .03, .03, 1))
    flat = m.n('ShaderNodeNewGeometry').outputs['Normal']; nm = m.n('ShaderNodeMix', data_type='VECTOR'); m.set(nm.inputs[0], pool); m.set(nm.inputs[4], nor); m.set(nm.inputs[5], flat)
    return m.done(c, rough, nm.outputs[1])

def brick(name, a, b, seam, w=.23, h=.08):
    m = M(name); br = m.n('ShaderNodeTexBrick'); g = m.n('ShaderNodeUVMap'); m.set(br.inputs['Vector'], g.outputs[0])
    for k, v in {'Scale': 1, 'Mortar Size': .008, 'Brick Width': w, 'Row Height': h, 'Mortar Smooth': .3}.items(): br.inputs[k].default_value = v
    br.inputs['Color1'].default_value = lin(a); br.inputs['Color2'].default_value = lin(b); br.inputs['Mortar'].default_value = lin(seam)
    c = m.mix(m.ramp(m.noise(1.3, 6), (.4, .6), (.65, 0.)), br.outputs[0], '#2b2527')
    return m.done(c, .85, m.bump(m.math('SUBTRACT', 1., br.outputs[1]), .7, .02))
def plaster(name, col, dark):
    m = M(name); streak = m.noise(2.2, 6, .65, stretch=(1.6, 1.6, .6)); peel = m.noise(1.7, 9, .72)
    c = m.mix(m.ramp(streak, (.36, .55), (.66, 0.)), col, dark); gone = m.ramp(peel, (.655, 0.), (.665, 1.)); c = m.mix(gone, c, '#5b4038')
    z = m.n('ShaderNodeSeparateXYZ'); m.set(z.inputs[0], m.co); c = m.mix(m.ramp(z.outputs[2], (.0, .6), (.35, 0.)), c, '#26221f')
    return m.done(c, .9, m.bump(m.noise(26, 6, .7), .3, .02, m.bump(gone, -.6, .03)))
def tin(name, col, dark):
    m = M(name); g = m.n('ShaderNodeUVMap'); w = m.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='X'); m.set(w.inputs[0], g.outputs[0]); w.inputs['Scale'].default_value = 2.4
    rust = m.ramp(m.noise(1.5, 8, .7, stretch=(2.5, 2.5, .5)), (.52, 0.), (.68, 1.)); c = m.mix(rust, m.mix(m.ramp(m.noise(4), (.3, .6), (.7, 0.)), col, dark), '#5b3826')
    return m.done(c, .55, m.bump(w.outputs[1], .8, .06), .2)
def glass(name, warm=None, power=0.):
    m = M(name)
    if not warm: return m.done('#0b0e14', .08, m.bump(m.noise(2), .05, .02))
    g = m.n('ShaderNodeUVMap'); s = m.n('ShaderNodeSeparateXYZ'); m.set(s.inputs[0], g.outputs[0])
    c = m.mix(m.ramp(m.noise(2.4, 3), (.35, .75), (.6, 0.)), warm, tuple(x * .3 for x in lin(warm)[:3]) + (1,))
    return m.done('#110d08', .25, emit=c, power=power)

# ── shapes ─────────────────────────────────────────────────────────
class Shop:
    """Boxes, gathered per material into one mesh."""
    def __init__(s): s.v = {}
    def box(s, mat, lo, hi, X=None):
        """X maps (along, out, up) to the world; the uv is (along, up)."""
        a, b = lo, hi; c = [(a[0], a[1], a[2]), (b[0], a[1], a[2]), (b[0], b[1], a[2]), (a[0], b[1], a[2]), (a[0], a[1], b[2]), (b[0], a[1], b[2]), (b[0], b[1], b[2]), (a[0], b[1], b[2])]
        V, F, T = s.v.setdefault(mat, ([], [], [])); n = len(V)
        V += [X(*p) if X else p for p in c]
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            F.append([n + i for i in f]); side = f in ((1, 2, 6, 5), (3, 0, 4, 7)); top = f in ((0, 3, 2, 1), (4, 5, 6, 7))
            T += [(c[i][0], c[i][1]) if top else (c[i][1] if side else c[i][0], c[i][2]) for i in f]
    def out(s):
        for mat, (V, F, T) in s.v.items():
            me = bpy.data.meshes.new(mat.name); me.from_pydata(V, [], F); uv = me.uv_layers.new(); uv.data.foreach_set('uv', np.array(T, 'f4').ravel())
            me.materials.append(mat); ob = bpy.data.objects.new(mat.name, me); bpy.context.collection.objects.link(ob)
            bm = ob.modifiers.new('b', 'BEVEL'); bm.width = .012; bm.segments = 1; bm.limit_method = 'ANGLE'

def facade(S, X, L, style, rnd, K):
    """One back wall in its own frame: s along it, o out toward the street, z up."""
    B = lambda m, s0, o0, z0, s1, o1, z1: S.box(m, (s0, o0, z0), (s1, o1, z1), X)
    skin, T = K['skin'][style], -.45
    if style in ('tin', 'concrete'):
        B(skin, 0, T, 0, L, 0, HW); B(K['stone'], 0, 0, 0, L, .07, .32); n = round(L / 2.6)
        for i in range(n + 1): B(K['steel'] if style == 'tin' else K['stone'], i * L / n - .07, 0, 0, i * L / n + .07, .1, HW)
        for i in range(n):
            a = i * L / n + .35; w = L / n - .7
            if i % 3 == 1 and w > 1.2:
                B(K['trim'], a, 0, 0, a + w, .09, 2.6)
                for k in range(16): B(K['shutter'], a + .08, .05, .02 + k * .155, a + w - .08, .11 + (k & 1) * .012, .16 + k * .155)
            else:
                B(K['trim'], a, 0, 2.55, a + w, .05, 3.35)
                for k in range(3): q = w / 3; B(rnd.choice(K['lit'][:2] + [K['dark']]), a + k * q + .05, .02, 2.62, a + (k + 1) * q - .04, .06, 3.28)
            if rnd.random() < .5: B(K['steel'], a + w * .8, .02, 1.2, a + w * .8 + .4, .24, 1.75)
        B(K['stone'], 0, T, HW, L, .06, HW + .12); return
    n = max(3, round(L / 1.42)); bw = L / n; floors = [(.95, 1.35), (3.1, 1.35)]; door = {n // 3, n - 2}; ww = .78
    if HW < 4.5: floors = [(.95, 1.3)]
    for i in range(n):
        a = i * bw; m = (bw - ww) / 2; shop = style == 'shops' and i % 3 != 2
        B(skin, a, T, 0, a + m, 0, HW); B(skin, a + bw - m, T, 0, a + bw, 0, HW); z = 0
        for f, (zb, zh) in enumerate(floors):
            gate = f == 0 and i in door and not shop; s0, s1 = a + m, a + bw - m
            if gate:
                B(K['door'][i % 2], s0, -.2, 0, s1, -.15, 2.05); B(K['lit'][0], s0, -.2, 2.1, s1, -.17, zb + zh)
                for q in (0, 1): B(K['trim'], s0 + .06 + q * ww / 2, -.16, .2, s0 + ww / 2 - .06 + q * ww / 2, -.12, .95); B(K['trim'], s0 + .06 + q * ww / 2, -.16, 1.1, s0 + ww / 2 - .06 + q * ww / 2, -.12, 1.9)
                B(K['trim'], s0 - .1, 0, 0, s0, .06, zb + zh + .1); B(K['trim'], s1, 0, 0, s1 + .1, .06, zb + zh + .1)
                B(K['stone'], s0 - .15, 0, 0, s1 + .15, .32, .12); B(K['steel'], s0 - .2, 0, zb + zh + .1, s1 + .2, .5, zb + zh + .17)
                B(K['bulb'], (s0 + s1) / 2 - .07, .1, zb + zh - .08, (s0 + s1) / 2 + .07, .24, zb + zh + .08)
                p = X((s0 + s1) / 2, .35, zb + zh - .15); lamp(p, 26, .12)
            else:
                B(skin, s0, T, z, s1, 0, zb); on = rnd.random() < .42
                g = rnd.choice(K['lit']) if on else K['dark']; B(g, s0, -.22, zb, s1, -.19, zb + zh)
                if on and rnd.random() < .7: B(K['cloth'], s0 + .05, -.2, zb + .05, s0 + .05 + ww * rnd.uniform(.15, .3), -.17, zb + zh - .04); B(K['cloth'], s1 - .05 - ww * rnd.uniform(.12, .28), -.2, zb + .05, s1 - .05, -.17, zb + zh - .04)
                w = K['sash']
                for q in (s0, (s0 + s1) / 2 - .025, s1 - .05): B(w, q, -.19, zb, q + .05, -.12, zb + zh)
                for q in (zb, zb + zh * .66, zb + zh - .05): B(w, s0, -.19, q, s1, -.125, q + .05)
                B(K['stone'], s0 - .07, -.12, zb - .07, s1 + .07, .09, zb); B(K['stone'], s0 - .07, -.02, zb + zh, s1 + .07, .05, zb + zh + .1)
                if f == 0 and rnd.random() < .25:
                    for q in range(6): B(K['steel'], s0 + .07 + q * .125, .0, zb, s0 + .09 + q * .125, .03, zb + zh)
            z = zb + zh
        B(skin, a + m, T, z, a + bw - m, 0, HW)
        if i % 3 == 0: B(K['steel'], a - .05, .02, .1, a + .05, .12, HW)
        if rnd.random() < .22: B(K['steel'], a + bw - .3, 0, 2.35, a + bw + .12, .22, 2.72)
    B(K['stone'], 0, 0, 0, L, .07, .5); B(K['stone'], 0, 0, 2.62, L, .06, 2.72); B(K['stone'], 0, T, HW, L, .16, HW + .1); B(K['steel'], .25, .1, HW - .1, L - .25, .2, HW)

def lamp(p, watts, size=.2, col=(1, .56, .24)):
    d = bpy.data.lights.new('l', 'POINT'); d.energy = watts; d.color = col; d.shadow_soft_size = size; o = bpy.data.objects.new('l', d); o.location = p; o.visible_camera = o.visible_glossy = False; bpy.context.collection.objects.link(o)

# ── the seven blocks ───────────────────────────────────────────────
B_ = lambda x, y, c, r: x < 2 or y < 1 or x > c - 3 or y > r - 2
BLOCKS = {
  'the-yard': dict(g=lambda x, y, c, r: 'paving' if B_(x, y, c, r) else 'asphalt', walls=('ochre', 'ochre'), paint='court'),
  'backlot': dict(g=lambda x, y, c, r: 'paving' if y < 1 else 'cobble', walls=('brick', 'grey')),
  'loading-dock': dict(g=lambda x, y, c, r: 'concrete' if y < 2 else 'asphalt', walls=('brick', 'concrete'), paint='bay'),
  'warehouse': dict(g=lambda *a: 'concrete', walls=('tin', 'tin'), paint='aisle'),
  'underpass': dict(g=lambda x, y, c, r: 'paving' if x < 2 or x > c - 3 else 'asphalt', walls=('concrete', 'concrete'), paint='dash'),
  'the-crossing': dict(g=lambda x, y, c, r: 'paving' if y < 2 or y > r - 3 else 'cobble', walls=('grey', 'shops'), paint='zebra', rails=True),
  'the-depot': dict(g=lambda x, y, c, r: 'cobble' if 3 < x < 9 and 2 < y < 7 else 'concrete', walls=('tin', 'brick'), paint='aisle'),
}
def paintmask(kind, u, v, c, r):
    near = lambda a, b, w=.045: np.abs(a - b) < w
    if kind == 'court':
        x0, x1, y0, y1 = 1.5, c - 2.5, .5, r - 1.5; ix, iy = (u > x0 - .04) & (u < x1 + .04), (v > y0 - .04) & (v < y1 + .04); mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        o = (ix & (near(v, y0) | near(v, y1))) | (iy & (near(u, x0) | near(u, x1) | near(u, mx))) | near(np.hypot(u - mx, v - my), 1.05)
        for e, d in ((x0, 1), (x1, -1)): a = (u - e) * d; o |= (a > -.04) & (a < 2.55) & near(np.abs(v - my), 1.1) | near(a, 2.55) & (np.abs(v - my) < 1.1)
        return o
    if kind == 'bay': return (np.abs((u % 2) - 1.5) < .045) & (v > 1.6) & (v < 4.4) | near(v, 1.6)
    if kind == 'aisle': return (near(u, 1.5) | near(u, c - 2.5)) & (v < r - .6)
    if kind == 'dash': return near(u, (c - 1) / 2, .06) & ((v * .8) % 1 < .55)
    if kind == 'zebra': return (np.abs(u - (c - 1) / 2) < 1.05) & ((v * 1.6) % 1 < .5) & (v > 1.5) & (v < r - 2.5)
    return np.zeros(u.shape, bool)

def fog(shape, size, rng):
    return sum(nd.zoom(rng.random((int(shape[0] / s) + 3, int(shape[1] / s) + 3)), s, order=3)[:shape[0], :shape[1]] * w for s, w in ((size, .62), (size / 3, .26), (size / 9, .12)))

def build(id, c, r, ss, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True); T = BLOCKS[id]; seed = sum(map(ord, id)); rnd = random.Random(seed); rng = np.random.default_rng(seed)
    u0 = v0 = -.5 - RB; u1, v1 = c - .5 + RF, r - .5 + RF; q = 96
    H, W = int((v1 - v0) * q), int((u1 - u0) * q); vv, uu = np.mgrid[0:H, 0:W] / q; uu = uu + u0; vv = vv + v0
    paint = nd.gaussian_filter(paintmask(T.get('paint'), uu, vv, c, r).astype(float), 1.2)
    wet = fog((H, W), 2.6 * q, rng); wet = (wet - wet.min()) / np.ptp(wet); wet = np.clip(.62 + (wet - np.quantile(wet, .9)) * 2.4, 0, 1)
    edge = np.minimum.reduce([uu - u0, vv - v0]); grime = np.clip(.6 - edge, 0, .6) + np.clip(fog((H, W), .8 * q, rng) - .62, 0, .25)
    for _ in range(4):                                                                 # manholes, in a tile's middle
        a, b = rnd.randrange(1, c - 1), rnd.randrange(1, r - 1); d = np.hypot(uu - a, vv - b); grime = np.maximum(grime, ((d < .3) & (d > .26)) * .9 + (d < .24) * (.35 + .35 * (((uu * 14) % 1 < .5) ^ ((vv * 14) % 1 < .5))))
    for _ in range(9):                                                                 # cracks
        x, y, an = rnd.uniform(0, c - 1), rnd.uniform(0, r - 1), rnd.uniform(0, 6.3)
        for _ in range(rnd.randrange(60, 170)):
            i, j = int((y - v0) * q), int((x - u0) * q)
            if 1 < i < H - 2 and 1 < j < W - 2: grime[i-1:i+1, j-1:j+1] = .95
            an += rnd.gauss(0, .35); x += math.cos(an) * .012; y += math.sin(an) * .012
    img = masks(np.dstack([paint, wet, np.clip(grime, 0, 1)])); ext = (u0, v0, u1, v1)
    # the ground, a face per tile so each kind is one mesh; the rim is paving
    kinds = {}
    xs = [u0] + [i - .5 for i in range(c + 1)] + [u1]; ys = [v0] + [i - .5 for i in range(r + 1)] + [v1]
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1): on = 1 <= i <= c and 1 <= j <= r; kinds.setdefault(T['g'](i - 1, j - 1, c, r) if on else 'paving', []).append((xs[i], ys[j], xs[i+1], ys[j+1]))
    for k, qs in kinds.items():
        V = []; F = []
        for a, b, d, e in qs: n = len(V); V += [(a, -e, 0), (d, -e, 0), (d, -b, 0), (a, -b, 0)]; F.append((n, n+1, n+2, n+3))
        me = bpy.data.meshes.new(k); me.from_pydata(V, [], F); me.materials.append(ground(k, img, ext)); bpy.context.collection.objects.link(bpy.data.objects.new(k, me))
    K = dict(stone=plain('stone', '#57534f', .85), steel=plain('steel', '#2c2f33', .45, .6), trim=plain('trim', '#3b3733', .7), sash=plain('sash', '#8d8577', .6), cloth=plain('cloth', '#7a4a32', .95),
      shutter=plain('shutter', '#4d5a5c', .5, .4), door=[plain('door a', '#2f4038', .55), plain('door b', '#4a2a24', .55)], dark=glass('dark'), lit=[glass('lit a', '#ffae58', 1.7), glass('lit b', '#ff9a48', 1.2), glass('lit c', '#ffc684', 1.4)], bulb=glass('bulb', '#ffcf8a', 5),
      skin=dict(ochre=plaster('ochre', '#8f8271', '#645a4e'), grey=plaster('grey', '#80807a', '#4a4948'), shops=plaster('shops', '#8a6f5c', '#4f3f36'), brick=brick('brick', '#7c4636', '#5b342b', '#3a302c'), concrete=plaster('conc', '#77746f', '#454447'), tin=tin('tin', '#5b6a70', '#3a464c')))
    S = Shop(); a, b = T['walls']
    facade(S, lambda s, o, z: (u0 + o, -v1 + s, z), v1 - v0, a, rnd, K); facade(S, lambda s, o, z: (u0 + s, -v0 - o, z), u1 - u0, b, rnd, K)
    D = (DEPTH - 6) / UZ; base = brick('base', '#4c3a33', '#3a2e2b', '#221d1d', .3, .12)              # the cut front: a kerb over old brick
    for lo, hi in (((u1, -v1 - .1, -.16), (u1 + .1, -v0, .035)), ((u0, -v1 - .1, -.16), (u1, -v1, .035))): S.box(K['stone'], lo, hi)
    S.box(base, (u0, -v1 - .04, -D), (u1 + .04, -v0, -.02))
    if T.get('rails'):
        for k in (r / 2 - 1.05, r / 2 + .05): S.box(K['steel'], (u0, -k - .035, -.02), (u1, -k + .035, .012))
    S.out()
    # light: a street lamp where the game stands one, a cold sky, a soft key from over the camera's shoulder
    for (x, y) in ((round(c * .3) + .5, -.4), (-.4, round(r * .62) + .5), (c - .9, -.4)): lamp((x, -y, 2.75), 170, .16)
    sun = bpy.data.lights.new('moon', 'SUN'); sun.energy = 1.5; sun.color = (.72, .82, 1); sun.angle = .2; o = bpy.data.objects.new('moon', sun); o.rotation_euler = (math.radians(38), math.radians(20), math.radians(20)); bpy.context.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background'] if 'Background' in w.node_tree.nodes else w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.36, .42, .55, 1); bg.inputs[1].default_value = .55
    # the board's own camera
    l = layout(c, r); s2 = math.sqrt(.5); dx = (l['w'] / 2 - l['ox']) / U; dy = (l['h'] / 2 - l['oy']) / U * 2; e = math.radians(30)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(l['w'], l['h']) / U; cam.clip_end = 200; co = bpy.data.objects.new('c', cam)
    co.location = (s2 * (dx + dy) + math.cos(e) * s2 * 60, s2 * (dx - dy) - math.cos(e) * s2 * 60, math.sin(e) * 60); co.rotation_euler = (math.radians(60), 0, math.radians(45)); bpy.context.collection.objects.link(co)
    sc = bpy.context.scene; sc.camera = co; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.cycles.adaptive_threshold = .03; sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = l['w'] * ss, l['h'] * ss; sc.render.resolution_percentage = 100; vl = sc.view_layers[0]; vl.use_pass_normal = True; vl.use_pass_z = True
    try: sc.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'
    except Exception: pass
    sc.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; sc.render.filepath = f'{TMP}/city-{id}.exr'; bpy.ops.render.render(write_still=True)
    return l

def finish(id, l, c, r, ss):
    """Grade it and ink it: a dark line wherever the surface turns or drops away."""
    import OpenEXR
    ch = {k: v for p in OpenEXR.File(f'{TMP}/city-{id}.exr', separate_channels=True).parts for k, v in p.channels.items()}; get = lambda *e: next(v.pixels for k, v in ch.items() if k.lower().endswith(tuple(x.lower() for x in e))).astype('f4')
    rgb = np.dstack([get('Combined.' + k) for k in 'RGB']); a = np.clip(get('Combined.A'), 0, 1); N = np.dstack([get('Normal.' + k) for k in 'XYZ']); z = np.where(a > .5, get('Depth.Z', 'Depth.V', 'Z.Z'), 80)
    x = np.clip(rgb * 1.0, 0, None); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); x = np.clip(x, 0, 1) ** (1 / 2.2)
    g = x.mean(2, keepdims=True); x = g + (x - g) * .82                                   # muted
    k = max(1, round(ss / 5)); d = lambda q, ax: np.abs(np.roll(q, k, ax) - np.roll(q, -k, ax))
    turn = sum(d(N[..., i], ax) for i in range(3) for ax in (0, 1)); far = d(z, 0) + d(z, 1)
    ink = np.clip((turn - .7) / .9, 0, 1) * .62 + np.clip((far - .32) / .3, 0, 1) * .6; ink = nd.gaussian_filter(np.clip(ink, 0, .8), .6)
    x = x * (1 - ink[..., None]) + np.array([.055, .05, .065]) * ink[..., None]
    # the tiles, drawn faintly so a square is always a square
    H, W = a.shape; yy, xx = np.mgrid[0:H, 0:W].astype('f4') / ss; p, q = (xx - l['ox']) / 16, (yy - l['oy']) / 8; u, v = (p + q) / 2 + .5, (q - p) / 2 + .5
    on = (u > -.02) & (v > -.02) & (u < c + .02) & (v < r + .02) & (N[..., 2] > .9) & (np.abs(z - np.median(z[a > .5])) < 40)
    e = np.minimum(np.abs(u - np.round(u)), np.abs(v - np.round(v))); line = np.clip((.022 - e) / .008, 0, 1) * on; hi = np.clip((.04 - e) / .008, 0, 1) * on - line
    x = x * (1 - .5 * line[..., None]) + .05 * np.clip(hi, 0, 1)[..., None]
    out = np.dstack([np.clip(x, 0, 1), a]); os.makedirs(OUT, exist_ok=True); im = Image.fromarray((out * 255 + .5).astype('u1'), 'RGBA'); im.save(f'{OUT}/{id}.webp', quality=86, method=6); book = OUT + '/city.json'; B = json.load(open(book)) if os.path.exists(book) else {}; B[id] = dict(cols=c, rows=r, w=l['w'], h=l['h'], ox=l['ox'], oy=l['oy']); json.dump(dict(sorted(B.items())), open(book, 'w'), indent=1); print(id, im.size, os.path.getsize(f'{OUT}/{id}.webp') // 1024, 'KB', flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]; opt = lambda k, d: int(a.pop(a.index(k) + 1)) if k in a else d
    ss, samples = opt('--ss', 8), opt('--samples', 96); D = json.load(open(TURF + '/data/encounters.json')); D = D if isinstance(D, list) else D.get('encounters', list(D.values()))
    again = '--again' in a                                                             # regrade the last render
    for e in D:
        if [i for i in a if i in BLOCKS] and e['id'] not in a: continue
        c, r = e['grid']['cols'], e['grid']['rows']; finish(e['id'], layout(c, r) if again else build(e['id'], c, r, ss, samples), c, r, ss)
