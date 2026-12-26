"""kit3d.py: the workshop. Soft bodies out of swept tubes, cloth, knit, felt, clay, brass; and Toko's traced face laid on a head, exact from the front."""
import bpy, bmesh, json, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix, noise
HERE = os.path.dirname(os.path.abspath(__file__)); F = json.load(open(HERE + '/face.json'))
_X = [v for k in F for v in F[k][0::2]]; _Y = [v for k in F for v in F[k][1::2]]; FCX, FCY, FW = (min(_X) + max(_X)) / 2, (min(_Y) + max(_Y)) / 2, max(_X) - min(_X)
def lin(h): return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 3294.6 for i in (1, 3, 5))
def start(w, h, pct, samples, threads=4):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; bpy.ops.preferences.addon_enable(module='cycles'); r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 5; c.transparent_max_bounces = 10; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, pct; r.threads_mode = 'FIXED'; r.threads = threads; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; return sc
def link(o): bpy.context.scene.collection.objects.link(o); return o
# ---------------------------------------------------------------- materials
def mat(n, col, rough=.5, metal=0., emit=0., trans=0., bumps=(), sheen=0., coat=0., sss=0., vary=0., vscale=3., col2=None, spec=.5):
    """bumps: (kind, scale, strength, distance). kind: noise | rib (uv, knitted) | cord (uv, corduroy) | thumb (clay)"""
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; I = b.inputs; I['Base Color'].default_value = (*col, 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Transmission Weight'].default_value = trans; I['Specular IOR Level'].default_value = spec
    if emit: I['Emission Color'].default_value = (*col, 1); I['Emission Strength'].default_value = emit
    if sheen: I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .45; I['Sheen Tint'].default_value = (*[min(1, c * .6 + .4) for c in col], 1)
    if coat: I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.6, .35, .25); I['Subsurface Scale'].default_value = .06
    N = nt.nodes.new; L = nt.links.new; tc = N('ShaderNodeTexCoord')
    if vary:
        q = N('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = vscale; q.inputs['Detail'].default_value = 6; L(tc.outputs['Object'], q.inputs['Vector']); r = N('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .35; e[1].position = .68; d = col2 or tuple(c * (1 - vary) for c in col); e[0].color = (*d, 1); e[1].color = (*col, 1); L(q.outputs['Fac'], r.inputs['Fac']); L(r.outputs['Color'], I['Base Color'])
    last = None
    for kind, sc_, st, di in bumps:
        if kind in ('rib', 'cord'):
            sp = N('ShaderNodeSeparateXYZ'); L(tc.outputs['UV'], sp.inputs['Vector']); mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = sc_[0] * math.tau; L(sp.outputs['X'], mu.inputs[0]); s1 = N('ShaderNodeMath'); s1.operation = 'SINE'; L(mu.outputs[0], s1.inputs[0]); out = s1.outputs[0]
            if kind == 'rib':      # the little Vs of a stitch: the wave along the wool is pushed sideways by the rib
                mv = N('ShaderNodeMath'); mv.operation = 'MULTIPLY'; mv.inputs[1].default_value = sc_[1] * math.tau; L(sp.outputs['Y'], mv.inputs[0]); ab = N('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L(s1.outputs[0], ab.inputs[0]); a2 = N('ShaderNodeMath'); a2.operation = 'MULTIPLY_ADD'; L(ab.outputs[0], a2.inputs[0]); a2.inputs[1].default_value = 2.6; L(mv.outputs[0], a2.inputs[2]); s2 = N('ShaderNodeMath'); s2.operation = 'SINE'; L(a2.outputs[0], s2.inputs[0]); a3 = N('ShaderNodeMath'); a3.operation = 'MULTIPLY_ADD'; L(s2.outputs[0], a3.inputs[0]); a3.inputs[1].default_value = .42; L(ab.outputs[0], a3.inputs[2]); out = a3.outputs[0]
        else:
            q = N('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc_; q.inputs['Detail'].default_value = 3 if kind == 'thumb' else 9; q.inputs['Distortion'].default_value = .8 if kind == 'thumb' else 0; L(tc.outputs['Object'], q.inputs['Vector']); out = q.outputs['Fac']
        B = N('ShaderNodeBump'); B.inputs['Strength'].default_value = st; B.inputs['Distance'].default_value = di; L(out, B.inputs['Height'])
        if last: L(last.outputs['Normal'], B.inputs['Normal'])
        last = B
    if last: L(last.outputs['Normal'], I['Normal'])
    return m
# ---------------------------------------------------------------- shapes
def cat(P, n):      # Catmull-Rom through P, n samples
    P = [np.array(p, float) for p in P]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; k = len(P) - 3; out = []
    for i in range(n):
        u = i / (n - 1) * k; j = min(int(u), k - 1); t = u - j; a, b, c, d = P[j:j + 4]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)
def sweep(path, rad, m, seg=48, n=64, cap=(1, 1), mod=None, arc=None, up=(0, 1, 0), lump=0., lscale=4., solid=0., sub=0, name='s', shift=None):
    """a soft tube along path. rad: radius or (rx, ry) at each path point. mod(t, a) multiplies the radius. arc=(a0, a1): only a part of the way round. cap: 0 open, 1 round"""
    C = cat(path, n); R = cat([(r, r) if np.isscalar(r) else r for r in rad], n); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.array(up, float); u -= T[0] * u.dot(T[0]); u /= np.linalg.norm(u); rings = []
    for i in range(n):
        u = u - T[i] * u.dot(T[i]); u /= np.linalg.norm(u); rings.append((C[i], np.cross(u, T[i]), u.copy(), R[i], T[i], i / (n - 1), 1.))
    if cap[0]: c, s, uu, r, t, _, _ = rings[0]; h = min(r); rings = [(c - t * h * math.sin(a) * cap[0], s, uu, r, t, 0., math.cos(a)) for a in (1.52, 1.3, 1.05, .8, .5, .25)] + rings
    if cap[1]: c, s, uu, r, t, _, _ = rings[-1]; h = min(r); rings += [(c + t * h * math.sin(a) * cap[1], s, uu, r, t, 1., math.cos(a)) for a in (.25, .5, .8, 1.05, 1.3, 1.52)]
    A = np.linspace(0, math.tau, seg, endpoint=False) if arc is None else np.linspace(arc[0], arc[1], seg); bm = bmesh.new(); uvl = bm.loops.layers.uv.new('uv'); V = []
    for c, s, uu, r, t, tt, k in rings:
        row = []
        for a in A: q = (mod(tt, a) if mod else 1.) * k; row.append(bm.verts.new(Vector(c + s * r[0] * q * math.cos(a) + uu * r[1] * q * math.sin(a))))
        V.append(row)
    m_ = len(rings); w = seg if arc is None else seg - 1
    for i in range(m_ - 1):
        for j in range(w):
            f = bm.faces.new((V[i][j], V[i][(j + 1) % seg], V[i + 1][(j + 1) % seg], V[i + 1][j])); f.smooth = True
            for l, (p, q) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))): l[uvl].uv = (q / w, p / (m_ - 1))
    if arc is None and cap[0]: bm.faces.new(V[0][::-1])
    if arc is None and cap[1]: bm.faces.new(V[-1])
    if lump:
        for v in bm.verts: v.co += v.normal * 0 + Vector([noise.noise(v.co * lscale + Vector((7 * j, 3 * j, 0))) * lump for j in range(3)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me)); me.materials.append(m)
    if solid: q = o.modifiers.new('so', 'SOLIDIFY'); q.thickness = solid; q.offset = 1.
    if sub: q = o.modifiers.new('su', 'SUBSURF'); q.levels = 0; q.render_levels = sub
    return o
_S = {}
def mkob(n, me, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if m: me.materials.append(m)
    o = bpy.data.objects.new(n, me); o.location = loc; o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); return o
def ball(r, loc, m, sc=(1, 1, 1), lump=0., lscale=3., seg=64, rot=(0, 0, 0)):
    me = bpy.data.meshes.new('ball'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * sc[0], v.co.y * sc[1], v.co.z * sc[2]))
        if lump: v.co += v.co.normalized() * noise.noise(v.co * lscale / r) * lump
    bm.to_mesh(me); bm.free(); return mkob('ball', me, m, loc, rot)
def box(m, loc, dim, bevel=.01, rot=(0, 0, 0), seg=3):
    x, y, z = (d / 2 for d in dim); V = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; me = bpy.data.meshes.new('box'); me.from_pydata(V, [], F); me.uv_layers.new(); o = mkob('box', me, m, loc, rot, False)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'NONE'
    return o
def cyl(m, a, b, r, seg=40, bevel=.004, r2=None):
    a, b = Vector(a), Vector(b); d = b - a; me = bpy.data.meshes.new('cyl'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length); bm.to_mesh(me); bm.free(); o = mkob('cyl', me, m, (a + b) / 2, d.to_track_quat('Z', 'Y').to_euler())
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = 2; q.angle_limit = .7; q.limit_method = 'ANGLE'
    if seg >= 12: e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .7
    return o
def torus(R, r, loc, m, rot=(0, 0, 0), sc=(1, 1, 1)):
    n, k = 96, 20; V = [((R + r * math.cos(j * math.tau / k)) * math.cos(i * math.tau / n), (R + r * math.cos(j * math.tau / k)) * math.sin(i * math.tau / n), r * math.sin(j * math.tau / k)) for i in range(n) for j in range(k)]; F = [(i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)]; me = bpy.data.meshes.new('torus'); me.from_pydata(V, [], F); o = mkob('torus', me, m, loc, rot); o.scale = sc; return o
def plane(m, loc, w, h, rot=(0, 0, 0)):
    me = bpy.data.meshes.new('plane'); me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new().data
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u[i].uv = c
    return mkob('plane', me, m, loc, rot, False)
def fuzz(o, n=9000, length=.012, r=.0007, m=None):      # the short hairs that make wool look like wool
    bpy.context.view_layer.objects.active = o; q = o.modifiers.new('fz', 'PARTICLE_SYSTEM'); s = o.particle_systems[-1].settings; s.type = 'HAIR'; s.count = n; s.hair_length = length; s.hair_step = 2; s.use_advanced_hair = True; s.brownian_factor = length * .55; s.normal_factor = .0; s.factor_random = length * .3; s.root_radius = r * 1000 / 1000; s.tip_radius = r * .3; s.radius_scale = 1.; s.render_step = 2; s.material = 1
# ---------------------------------------------------------------- the face, exact from the front
def face_on(depth, zc, w, m, thick=.02, bevel=.007, res=.006, parent=None, blink=0.):
    """depth(x, z) -> y of the surface facing -y. the outlines keep their x and z: from the front they are the master, to the hair"""
    c = bpy.data.curves.new('toko', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = thick / 2; c.bevel_depth = bevel; c.bevel_resolution = 3; c.offset = -bevel
    for k in F:
        Y = F[k][1::2]; foot = max(Y); p = []
        for i in range(0, len(F[k]), 2):
            y = F[k][i + 1]; y = foot - (foot - y) * (1 - .86 * blink) if k.startswith('eye') else y; p.append(((F[k][i] - FCX) / FW * w, -(y - FCY) / FW * w))
        s = c.splines.new('POLY'); s.points.add(len(p) - 1); s.use_cyclic_u = True
        for q, (x, y) in zip(s.points, p): q.co = (x, y, 0, 1)
    o = link(bpy.data.objects.new('toko', c)); c.materials.append(m); bpy.context.view_layer.objects.active = o; [q.select_set(False) for q in bpy.context.selected_objects]; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = res; bpy.ops.object.modifier_apply(modifier='r')
    for v in o.data.vertices: x, y, z = v.co; v.co = (x, depth(x, zc + y) - z - thick * .28, zc + y)
    q = o.modifiers.new('s', 'SMOOTH'); q.iterations = 4; bpy.ops.object.shade_smooth()
    if parent: o.parent = parent
    return o
# ---------------------------------------------------------------- light and camera
def area(loc, at, e, size, col=(1, 1, 1), sy=None):
    bpy.ops.object.light_add(type='AREA', location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = size; L.data.color = col; L.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if sy: L.data.shape = 'RECTANGLE'; L.data.size_y = sy
    return L
def point(loc, e, col=(1, .7, .4), size=.05): bpy.ops.object.light_add(type='POINT', location=loc); L = bpy.context.object; L.data.energy = e; L.data.color = col; L.data.shadow_soft_size = size; return L
def cam(loc, at, lens, f=None, focus=None, portrait=True):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens; c.data.sensor_fit = 'VERTICAL' if portrait else 'HORIZONTAL'; c.data.clip_end = 200; bpy.context.scene.camera = c
    if f: c.data.dof.use_dof = True; c.data.dof.aperture_fstop = f; c.data.dof.focus_distance = (Vector(focus or at) - Vector(loc)).length
    return c
def world(col, k): w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (*col, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = k
def fog(size, loc, dens, col=(1, 1, 1), an=.3):
    v = bpy.data.materials.new('fog'); v.use_nodes = True; nt = v.node_tree; nt.nodes.clear(); O = nt.nodes.new('ShaderNodeOutputMaterial'); A = nt.nodes.new('ShaderNodeVolumePrincipled'); A.inputs['Color'].default_value = (*col, 1); A.inputs['Density'].default_value = dens; A.inputs['Anisotropy'].default_value = an; nt.links.new(A.outputs['Volume'], O.inputs['Volume']); bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = size; o.data.materials.append(v); return o
def shoot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
