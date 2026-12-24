"""One idea: Toko's face, always the traced original, made of what the age wrote with.  scene.py bark|type|light <out.png> [samples] [pct]"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__))
import bpy, json, math, random
from mathutils import Vector
V, OUT = sys.argv[1], sys.argv[2]; SAMP = int(sys.argv[3]) if len(sys.argv) > 3 else 40; PCT = int(sys.argv[4]) if len(sys.argv) > 4 else 100
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; bpy.ops.preferences.addon_enable(module='cycles')
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT; sc.render.filepath = OUT; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
def lin(h): return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 3294.6 for i in (1, 3, 5))
def mat(n, col, rough=.5, metal=0., emit=0., trans=0., bump=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Transmission Weight'].default_value = trans
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    if bump:
        s, k = bump; N = nt.nodes.new('ShaderNodeTexNoise'); N.inputs['Scale'].default_value = s; N.inputs['Detail'].default_value = 9; C = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(C.outputs['Object'], N.inputs['Vector']); B = nt.nodes.new('ShaderNodeBump'); B.inputs['Strength'].default_value = k; B.inputs['Distance'].default_value = .02; nt.links.new(N.outputs['Fac'], B.inputs['Height']); nt.links.new(B.outputs['Normal'], b.inputs['Normal'])
        R = nt.nodes.new('ShaderNodeMapRange'); R.inputs['To Min'].default_value = rough - .13; R.inputs['To Max'].default_value = rough + .2; nt.links.new(N.outputs['Fac'], R.inputs['Value']); nt.links.new(R.outputs['Result'], b.inputs['Roughness'])
    return m
F = json.load(open('face.json')); X = [v for k in F for v in F[k][0::2]]; Y = [v for k in F for v in F[k][1::2]]; cx, cy, fw = (min(X) + max(X)) / 2, (min(Y) + max(Y)) / 2, max(X) - min(X)
def face(w, depth, bevel, m, res=3):      # the four traced outlines, exactly, w wide, standing on z = 0
    c = bpy.data.curves.new('toko', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = depth / 2; c.bevel_depth = bevel; c.bevel_resolution = res; c.offset = -bevel
    for k in F:
        p = [((F[k][i] - cx) / fw * w, -(F[k][i+1] - cy) / fw * w) for i in range(0, len(F[k]), 2)]; s = c.splines.new('POLY'); s.points.add(len(p) - 1); s.use_cyclic_u = True
        for q, (x, y) in zip(s.points, p): q.co = (x, y, 0, 1)
    o = bpy.data.objects.new('toko', c); sc.collection.objects.link(o); c.materials.append(m); return o
def text(s, size, depth, bevel, m, loc, font=None, mirror=False):
    bpy.ops.object.text_add(location=loc); o = bpy.context.object; o.data.body = s; o.data.size = size; o.data.extrude = depth / 2; o.data.bevel_depth = bevel; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'
    if font: o.data.font = bpy.data.fonts.load(font)
    o.data.materials.append(m); 
    if mirror: o.scale.x = -1
    return o
def box(m, loc, dim, bevel=.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = dim; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; o.data.materials.append(m); return o
def area(loc, at, e, size, col=(1, 1, 1)):
    bpy.ops.object.light_add(type='AREA', location=loc); L = bpy.context.object; L.data.energy = e; L.data.size = size; L.data.color = col; L.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return L
def cam(loc, at, lens, f=None, focus=None):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens; c.data.sensor_fit = 'VERTICAL'; sc.camera = c
    if f: c.data.dof.use_dof = True; c.data.dof.aperture_fstop = f; c.data.dof.focus_distance = (Vector(focus or at) - Vector(loc)).length
def world(col, k):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (*col, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = k
if V == 'bark':     # about 1250: cut into birch bark, one low lamp
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=540, y_subdivisions=960, size=1); o = bpy.context.object; o.scale = (1.62, 2.88, 1); bpy.ops.object.transform_apply(scale=True)
    m = bpy.data.materials.new('bark'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .92; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(HERE + '/bark_c.png'); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    h = nt.nodes.new('ShaderNodeTexImage'); h.image = bpy.data.images.load(HERE + '/bark_h.png'); h.image.colorspace_settings.name = 'Non-Color'; B = nt.nodes.new('ShaderNodeBump'); B.inputs['Strength'].default_value = .5; B.inputs['Distance'].default_value = .03; nt.links.new(h.outputs['Color'], B.inputs['Height']); nt.links.new(B.outputs['Normal'], b.inputs['Normal']); o.data.materials.append(m)
    tx = bpy.data.textures.new('h', 'IMAGE'); tx.image = h.image; d = o.modifiers.new('d', 'DISPLACE'); d.texture = tx; d.texture_coords = 'UV'; d.strength = .06; d.mid_level = .5
    for v in o.data.vertices: v.co.z += .05 * math.cos(v.co.x * 1.5) + .012 * math.sin(v.co.y * 3.1 + v.co.x)
    bpy.ops.object.shade_smooth(); area((-1.5, .95, .62), (0, .1, 0), 40, .30, (1, .88, .72)); area((1.6, -1.2, 1.7), (0, 0, 0), 34, 1.8, (.86, .92, 1)); world((.02, .025, .035), 1); cam((0, -.55, 3.05), (0, -.02, 0), 29, 3.5, (0, .1, 0))
if V == 'type':     # 1543: a piece of printer's type. the face has ink on it
    lead = mat('lead', (.30, .31, .33), .38, 1., bump=(26, .32)); ink = mat('ink', lin('#c3122b'), .20, 0., bump=(60, .10)); blk = mat('black', (.012, .012, .014), .22, 0., bump=(60, .10)); wood = mat('wood', (.10, .052, .026), .5, bump=(7, .5))
    def sort(x, y, w, l, H, r=0):
        o = box(lead, (x, y, H / 2), (w, l, H), .014, (0, 0, r)); n = box(mat('n', (.03, .03, .03), .8), (x, y - l / 2, H * .22), (w * 1.002, .035, .05), .012, (0, 0, r)); return o
    H = 1.05; sort(0, 0, 1.06, 1.06, H); f = face(.86, .085, .011, lead); f.location = (0, 0, H + .042); g = face(.86, .006, .003, ink); g.location = (0, 0, H + .0990)
    for i, (s, x, y) in enumerate([('A', -.74, 1.12), ('b', .0, 1.16), ('c', .72, 1.12)]): sort(x, y, .68, .72, H); text(s, .74, .085, .006, lead, (x, y - .02, H + .042), HERE + '/fraktur.ttf', True); text(s, .74, .008, .002, blk, (x, y - .02, H + .0950), HERE + '/fraktur.ttf', True)
    for i, (x, y, w) in enumerate([(-1.0, .0, .66), (1.0, .02, .66), (-.98, -.9, .7), (-.2, -1.02, .62), (.55, -1.0, .62), (1.25, -.95, .6)]): sort(x, y, w, .74 if y < -.5 else .92, H * .86)
    box(wood, (0, 0, -.05), (9, 9, .1)); area((-2.0, 1.9, 3.0), (0, .2, H), 240, .8, (1, .82, .60)); area((2.6, -.4, 2.2), (0, 0, H), 55, 1.6, (.56, .72, 1)); area((0, -2.4, 3.4), (0, 0, H), 26, 1.4); world((.03, .035, .05), 1); cam((0, -1.75, 4.25), (0, .06, H), 33, 1.4, (0, -.02, H + .09))
if V == 'light':    # 1845 to today: the face is the light
    sc.view_settings.look = 'AgX - Punchy'; wall = mat('wall', lin('#0c4a25'), .62, bump=(9, .35)); glow = mat('glow', (1, .80, .50), .3, 0, 2.6); br = mat('brass', (.80, .55, .20), .25, 1.); cord = mat('cord', (.01, .01, .01), .6)
    bpy.ops.mesh.primitive_plane_add(size=9); bpy.context.object.data.materials.append(wall)
    f = face(1.02, .10, .045, glow, 5); f.location = (0, .10, .17); f2 = face(1.02 * 1.0, .012, .004, br); f2.location = (0, .10, .085)
    for x, y in [(-.44, .24), (-.13, .24), (.13, .24), (.44, .24), (-.30, -.20), (.30, -.20)]: bpy.ops.mesh.primitive_cylinder_add(radius=.012, depth=.10, location=(x, y, .05)); bpy.context.object.data.materials.append(br)
    c = bpy.data.curves.new('cord', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .014; s = c.splines.new('BEZIER'); P = [(0, -.32, .05), (.10, -.62, .03), (-.10, -.95, .03), (.04, -1.7, .03)]; s.bezier_points.add(len(P) - 1)
    for q, p in zip(s.bezier_points, P): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('cord', c); sc.collection.objects.link(o); c.materials.append(cord); area((-1.6, 1.8, 1.6), (0, 0, 0), 85, 1.6, (.85, .95, 1)); world((.05, .06, .055), 1); cam((0, -.5, 3.0), (0, -.06, 0), 27, 5, (0, .1, .2))
if V == 'float':    # about 8300 BC: a float of pine bark in the net, under water. the face is cut into it
    sc.view_settings.look = 'AgX - Punchy'; bark = mat('pine', (.235, .085, .036), .85, bump=(22, .55)); cut = mat('cut', (.80, .46, .20), .8, bump=(30, .3)); cord = mat('cord', (.42, .33, .19), .9, bump=(60, .6)); stone = mat('stone', (.16, .19, .19), .7, bump=(6, .5))
    random.seed(3); import numpy as np, bmesh
    def px(n): i = bpy.data.images.load(HERE + '/' + n); i.colorspace_settings.name = 'Non-Color'; a = np.empty(len(i.pixels), 'f4'); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], -1)[..., 0]
    hm, sm = px('float_h.png'), px('float_m.png'); BW, BH = 1.16, 2.16
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=386, y_subdivisions=720, size=1); o = bpy.context.object; o.scale = (BW, BH, 1); bpy.ops.object.transform_apply(scale=True); bm = bmesh.new(); bm.from_mesh(o.data); dead = []
    for v in bm.verts:
        i, j = min(1159, int((v.co.x / BW + .5) * 1160)), min(2159, int((v.co.y / BH + .5) * 2160)); v.co.z = (hm[j, i] - .5) * .17
        if sm[j, i] < .5: dead.append(v)
    bmesh.ops.delete(bm, geom=dead, context='VERTS'); ed = [e for e in bm.edges if e.is_boundary]; G = bmesh.ops.extrude_edge_only(bm, edges=ed)['geom']
    for v in G:
        if isinstance(v, bmesh.types.BMVert): v.co.z -= .13; v.co.x *= .985; v.co.y *= .99
    bm.to_mesh(o.data); bm.free(); bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new('pinebark'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .8; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(HERE + '/float_c.png'); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    h = nt.nodes.new('ShaderNodeTexImage'); h.image = bpy.data.images['float_h.png']; B = nt.nodes.new('ShaderNodeBump'); B.inputs['Strength'].default_value = .55; B.inputs['Distance'].default_value = .05; nt.links.new(h.outputs['Color'], B.inputs['Height']); nt.links.new(B.outputs['Normal'], b.inputs['Normal']); o.data.materials.append(m)
    bpy.ops.mesh.primitive_torus_add(location=(0, .90, .01), rotation=(1.2, 0, 0), major_radius=.075, minor_radius=.019); bpy.context.object.data.materials.append(cord)
    def rope(P, r=.013):
        c = bpy.data.curves.new('r', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2; s = c.splines.new('BEZIER'); s.bezier_points.add(len(P) - 1)
        for q, p in zip(s.bezier_points, P): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
        g = bpy.data.objects.new('r', c); sc.collection.objects.link(g); c.materials.append(cord)
    N = {}      # the net behind it: diamonds, hanging a little loose
    for i in range(-7, 8):
        for j in range(-11, 9): N[i, j] = Vector((i * .30 + (.15 if j % 2 else 0) + random.uniform(-.02, .02), j * .20 + random.uniform(-.02, .02), -.42 - .10 * math.sin(i * .7 + j * .4)))
    for (i, j), p in N.items():
        for di in ((0, 1) if j % 2 else (-1, 0)):
            q = N.get((i + di, j + 1))
            if q: rope([p, (p + q) / 2 + Vector((0, -.012, .01)), q], .0085)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.021, location=p, segments=10, ring_count=6); bpy.context.object.data.materials.append(cord)
    rope([(0, .965, .03), (.05, 1.08, .06), (-.08, 1.5, -.1), (0, 2.4, -.3)], .019)
    vol = bpy.data.materials.new('water'); vol.use_nodes = True; nt = vol.node_tree; nt.nodes.clear(); O = nt.nodes.new('ShaderNodeOutputMaterial'); A = nt.nodes.new('ShaderNodeVolumePrincipled'); A.inputs['Color'].default_value = (.10, .42, .40, 1); A.inputs['Density'].default_value = .055; A.inputs['Anisotropy'].default_value = .5; nt.links.new(A.outputs['Volume'], O.inputs['Volume'])
    bpy.ops.mesh.primitive_cube_add(size=9, location=(0, 0, -1.2)); bpy.context.object.data.materials.append(vol)
    area((-1.2, 2.6, 3.0), (0, .1, 0), 340, .7, (1, .97, .84)); area((2.2, -1.6, 2.4), (0, 0, 0), 60, 1.4, (.35, .75, .80)); world((.010, .055, .055), 1); sc.cycles.volume_bounces = 0; sc.cycles.volume_step_rate = 4; cam((0, -.50, 3.3), (0, .02, 0), 27, 2.8, (0, -.1, .06))
def gear(N, m, mt, thick=.05, spokes=4, z=0., loc=(0, 0), rot=0., hole=.05, solid=False, bev=.006):      # teeth like the old ones: plain triangles
    c = bpy.data.curves.new('g', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = thick / 2; c.bevel_depth = bev; c.bevel_resolution = 1; r = N * m / 2
    def ring(P):
        q = c.splines.new('POLY'); q.points.add(len(P) - 1); q.use_cyclic_u = True
        for a, (x, y) in zip(q.points, P): a.co = (x, y, 0, 1)
    ring([((r + (m * .62 if k % 2 == 0 else -m * .70)) * math.cos(math.pi * k / N), (r + (m * .62 if k % 2 == 0 else -m * .70)) * math.sin(math.pi * k / N)) for k in range(2 * N)]); ring([(hole * math.cos(a / 20 * math.tau), hole * math.sin(a / 20 * math.tau)) for a in range(20)])
    if not solid:
        ro, ri, w = r - m * 1.5 - .055 * r ** .5, .16 * r + .05, .055 * r ** .5 + .012
        for k in range(spokes):
            a0, a1 = k * math.tau / spokes, (k + 1) * math.tau / spokes; do, di = math.asin(min(.9, w / ro)), math.asin(min(.9, w / ri)); ring([(ro * math.cos(a0 + do + (a1 - a0 - 2 * do) * i / 24), ro * math.sin(a0 + do + (a1 - a0 - 2 * do) * i / 24)) for i in range(25)] + [(ri * math.cos(a1 - di - (a1 - a0 - 2 * di) * i / 10), ri * math.sin(a1 - di - (a1 - a0 - 2 * di) * i / 10)) for i in range(11)])
    o = bpy.data.objects.new('g', c); sc.collection.objects.link(o); c.materials.append(mt); o.location = (*loc, z); o.rotation_euler.z = rot; return o
if V == 'gears':     # about 100 BC, when it was new: polished bronze. one tooth forward is the whole loop, so it can run for ever.  scene.py gears out.png samples pct phase(0..1)
    ph = float(sys.argv[5]) if len(sys.argv) > 5 else 0.; br = mat('bronze', (.72, .36, .10), .26, 1., bump=(34, .10)); br2 = mat('bronze2', (.60, .27, .08), .34, 1., bump=(34, .14)); dk = mat('steel', (.24, .11, .04), .4, 1.); wood = mat('back', (.045, .022, .012), .55, bump=(5, .4)); M = .037
    G = [(44, (-.14, -.16), .10, br, None), (20, None, .10, br2, (0, .62)), (34, None, .10, br, (1, 1.75)), (18, None, .10, br2, (0, -.75)), (28, None, .10, br, (3, -1.95)), (16, None, .10, br2, (0, 2.45)), (26, None, .10, br, (5, 1.75))]; pos, rots = [], []
    for i, (N, p, z, mt, link) in enumerate(G):
        if link is None: q, a = p, ph * math.tau / N
        else:
            j, th = link; Nj = G[j][0]; d = (N + Nj) * M / 2; q = (pos[j][0] + d * math.cos(th), pos[j][1] + d * math.sin(th)); a = math.pi + th + (th - rots[j]) * Nj / N + math.pi / N; a = th + math.pi + math.pi / N - (rots[j] - th) * Nj / N
        pos.append(q); rots.append(a); gear(N, M, mt, .055, 4 if N > 22 else 3, z + (.0 if i % 2 else .004), q, a, .045); box(dk, (*q, z + .02), (.07, .07, .16), .012, (0, 0, a)); 
    g2 = gear(72, .034, br2, .04, 4, -.06, (.10, .15), -ph * math.tau / 72, .04); g3 = gear(50, .034, br, .04, 4, -.06, (-.30, -1.15), ph * math.tau / 50, .04)
    TRAIN = [(o, o.rotation_euler.z, (1 if i in (0, 2, 4, 6) else -1) / G[i][0]) for i, o in enumerate([x for x in sc.collection.objects if x.name.startswith('g') and x.type == 'CURVE'][:len(G)])]
    TRAIN += [(o, o.rotation_euler.z, sgn / n_) for o, sgn, n_ in ((g2, -1, 72), (g3, 1, 50))]
    bpy.ops.mesh.primitive_plane_add(size=9, location=(0, 0, -.22)); bpy.context.object.data.materials.append(wood); area((-1.7, 1.9, 2.2), (0, 0, 0), 95, .9, (1, .86, .66)); area((1.9, -.6, 1.5), (0, 0, 0), 26, 1.6, (.55, .74, 1)); area((.2, -2.6, 2.4), (0, 0, 0), 24, 1.0, (1, .75, .5)); world((.05, .055, .07), 1); cam((0, -1.25, 3.1), (0, .02, .1), 29, 3.2, (0, .1, .12))
if V == 'ball':      # AD 132: the bronze ball out of the dragon's mouth, with the face standing up on it. see-through background
    sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 1000; br = mat('bronze', (.78, .42, .12), .30, 1., bump=(9, .35)); hi = mat('gold', (1., .66, .22), .16, 1., bump=(14, .12)); R = 1.
    bpy.ops.mesh.primitive_uv_sphere_add(radius=R, segments=128, ring_count=64); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(br)
    f = face(1.42, .10, .03, hi); bpy.context.view_layer.objects.active = f; f.select_set(True); bpy.ops.object.convert(target='MESH'); r = f.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .012; bpy.ops.object.modifier_apply(modifier='r')
    for v in f.data.vertices:
        x, y, z = v.co; a, b, q = x / R, y / R + .05, R + z + .02; v.co = (q * math.sin(a) * math.cos(b), q * math.sin(b), q * math.cos(a) * math.cos(b))
    t = f.modifiers.new('s', 'SMOOTH'); t.iterations = 6; bpy.ops.object.shade_smooth(); area((-2.2, 2.6, 3.0), (0, 0, 0), 330, 1.1, (1, .90, .74)); area((2.8, .4, 1.6), (0, 0, 0), 90, 1.6, (1, .45, .30)); area((0, -3, 1.8), (0, 0, 0), 60, 1.6, (.95, .30, .20)); world((.30, .16, .12), .7); cam((0, 0, 6), (0, 0, 0), 50); sc.camera.data.type = 'ORTHO'; sc.camera.data.ortho_scale = 2.12
if V == 'heron':     # Alexandria, the first century: the steam ball. the pot has the face, the ball does the work.  scene.py heron <dir> samples pct <n frames in half a turn> <first> <last>
    cu = mat('copper', (.80, .30, .13), .24, 1., bump=(7, .22)); gold = mat('gold', (1., .62, .20), .18, 1., bump=(14, .10)); dk = mat('iron', (.05, .045, .045), .5, 1., bump=(20, .3)); wood = mat('wood', (.11, .05, .022), .6, bump=(5, .5)); coal = mat('coal', (1, .16, .02), .9, 0, 3.4, bump=(16, .9)); ash = mat('ash', (.02, .017, .016), .95, bump=(18, .8)); wall = mat('wall', (.030, .040, .085), .9, bump=(3, .3))
    def tube(P, r, m, res=6):
        c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True; q = c.splines.new('BEZIER'); q.bezier_points.add(len(P) - 1)
        for a, b in zip(q.bezier_points, P): a.co = b; a.handle_left_type = a.handle_right_type = 'AUTO'
        o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); c.materials.append(m); return o
    def ball(r, loc, m, sc_=(1, 1, 1)): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=96, ring_count=48, location=loc); o = bpy.context.object; o.scale = sc_; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
    def ring(R, r, loc, m, rot=(0, 0, 0)): bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=16, location=loc, rotation=rot); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(m); return bpy.context.object
    PZ, SX, SZ = -.62, 1.02, .80; ball(1, (0, 0, PZ), cu, (SX, SX, SZ)); ring(.86, .055, (0, 0, PZ + .47), cu); ring(1.03, .030, (0, 0, PZ + .20), gold) if False else None
    ball(1, (0, 0, PZ + .46), cu, (.84, .84, .20)); ball(.075, (0, 0, PZ + .70), gold)
    f = face(1.16, .08, .026, gold); bpy.context.view_layer.objects.active = f; f.select_set(True); bpy.ops.object.convert(target='MESH'); r = f.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .011; bpy.ops.object.modifier_apply(modifier='r')
    for v in f.data.vertices:      # laid round the belly of the pot
        x, y, z = v.co; a, b, q = x / SX, y / SZ - .07, 1 + (z + .02) / SX; X_, Y_, Z_ = q * math.sin(a) * math.cos(b) * SX, q * math.sin(b) * SZ, q * math.cos(a) * math.cos(b) * SX; v.co = (X_, -Z_, PZ + Y_)
    t = f.modifiers.new('s', 'SMOOTH'); t.iterations = 5; bpy.ops.object.shade_smooth()
    BZ = 1.02
    for k in (-1, 1): tube([(k * .60, 0, PZ + .52), (k * .74, 0, PZ + .95), (k * .74, 0, BZ - .16), (k * .66, 0, BZ), (k * .44, 0, BZ)], .050, cu); ring(.078, .026, (k * .60, 0, PZ + .60), gold, (0, k * .3, 0)); ring(.070, .024, (k * .52, 0, BZ), gold, (0, math.pi / 2, 0))
    E_ = bpy.data.objects.new('spin', None); sc.collection.objects.link(E_); E_.location = (0, 0, BZ); B_ = [ball(.44, (0, 0, 0), cu), ring(.442, .016, (0, 0, 0), gold, (0, math.pi / 2, 0))]
    for k in (-1, 1): B_ += [tube([(0, k * .40, 0), (0, k * .62, 0), (0, k * .69, k * .06), (0, k * .69, k * .24)], .045, gold)]
    for o in B_: o.parent = E_
    for a in (-.72, -math.pi + .72, math.pi / 2): tube([(.72 * math.cos(a), .72 * math.sin(a), PZ - .45), (1.02 * math.cos(a), 1.02 * math.sin(a), PZ - .85), (.92 * math.cos(a), .92 * math.sin(a), PZ - 1.42)], .065, dk)
    FZ = PZ - 1.44; bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, FZ)); bpy.context.object.data.materials.append(wood); bpy.ops.mesh.primitive_plane_add(size=16, location=(0, 4.2, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(wall); random.seed(4)
    for i in range(46): a, d = random.uniform(0, math.tau), .60 * random.random() ** .6; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(.04, .09), scale=(1, random.uniform(.6, 1), random.uniform(.5, .9)), location=(d * math.cos(a), d * math.sin(a), FZ + .05 + .16 * (1 - d / .6) * random.random()), rotation=(random.random() * 3, random.random() * 3, 0)); bpy.context.object.data.materials.append(coal if random.random() < .5 else ash)
    bpy.ops.object.light_add(type='POINT', location=(0, -.35, FZ + .38)); L = bpy.context.object; L.data.energy = 95; L.data.color = (1, .36, .08); L.data.shadow_soft_size = .3
    area((-2.6, -3.0, 3.0), (0, 0, .2), 210, 1.0, (1, .88, .70)); area((3.0, -1.6, 1.6), (0, 0, .4), 90, 1.6, (.45, .62, 1)); area((0, 2.4, 3.0), (0, 0, .5), 130, 1.4, (.6, .72, 1)); world((.03, .035, .06), 1); cam((0, -7.6, .75), (0, 0, -.18), 42, 3.4, (0, -.8, 0))
    if len(sys.argv) > 7:
        for fr in range(int(sys.argv[6]), int(sys.argv[7]) + 1): E_.rotation_euler.x = -math.pi * fr / int(sys.argv[5]) + .5; sc.cycles.seed = fr; sc.render.filepath = f'{OUT}/s{fr:02d}.png'; bpy.ops.render.render(write_still=True)
        sys.exit()
    E_.rotation_euler.x = .5
if V == 'ice':       # a lake in January, seen from above: the face is frozen in, a hand's width down, white as trapped air
    sc.cycles.max_bounces = 8; sc.cycles.transmission_bounces = 6; from mathutils import noise; random.seed(8)
    ice = bpy.data.materials.new('ice'); ice.use_nodes = True; nt = ice.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.80, .93, 1, 1); b.inputs['Roughness'].default_value = .06; b.inputs['Transmission Weight'].default_value = 1.; b.inputs['IOR'].default_value = 1.31
    C = nt.nodes.new('ShaderNodeTexCoord'); n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 2.2; n1.inputs['Detail'].default_value = 6; nt.links.new(C.outputs['Object'], n1.inputs['Vector']); B = nt.nodes.new('ShaderNodeBump'); B.inputs['Strength'].default_value = .16; B.inputs['Distance'].default_value = .05; nt.links.new(n1.outputs['Fac'], B.inputs['Height']); nt.links.new(B.outputs['Normal'], b.inputs['Normal'])
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0)); bpy.context.object.data.materials.append(ice); deep = mat('deep', (.010, .115, .185), .9, bump=(2, .5)); bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, -1.5)); bpy.context.object.data.materials.append(deep)
    frost = mat('frost', (.86, .96, 1), .8, 0, .16, bump=(34, 1.)); f = face(1.36, .10, .035, frost); f.location = (0, .04, -.16)
    bub = mat('bub', (.70, .90, 1), .4, 0, .10)
    for i in range(340):
        x, y = random.uniform(-1.3, 1.3), random.uniform(-2.1, 2.1); z = -random.uniform(.05, .9); q = random.uniform(.004, .022); bpy.ops.mesh.primitive_uv_sphere_add(radius=q, segments=14, ring_count=8, location=(x, y, z)); o = bpy.context.object; o.scale.z = .35; bpy.ops.object.shade_smooth(); o.data.materials.append(bub)
    crack = bpy.data.materials.new('crack'); crack.use_nodes = True; nt = crack.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.85, .95, 1, 1); b.inputs['Emission Color'].default_value = (.7, .9, 1, 1); b.inputs['Emission Strength'].default_value = .22; n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 5; n2.inputs['Detail'].default_value = 8; R = nt.nodes.new('ShaderNodeMapRange'); R.inputs['From Min'].default_value = .42; R.inputs['From Max'].default_value = .72; R.inputs['To Max'].default_value = .85; nt.links.new(n2.outputs['Fac'], R.inputs['Value']); nt.links.new(R.outputs['Result'], b.inputs['Alpha'])
    for (x0, y0, a, L, d) in ((-1.5, 1.25, -.25, 3.4, .5), (.35, 2.2, -1.9, 2.0, .36), (-1.3, -1.0, .32, 3.2, .6), (.9, -2.2, 1.9, 1.7, .4), (-.2, 1.0, 1.1, 1.6, .28)):      # a crack is a thin wall that goes down
        P, x, y = [], x0, y0
        for i in range(26): P.append((x, y)); a += random.uniform(-.24, .24); x += L / 25 * math.cos(a); y += L / 25 * math.sin(a)
        me = bpy.data.meshes.new('c'); vs = [(px, py, -.004) for px, py in P] + [(px + .10 * d, py - .16 * d, -d * (.5 + .5 * math.sin(i / 25 * math.pi))) for i, (px, py) in enumerate(P)]; me.from_pydata(vs, [], [(i, i + 1, i + 27, i + 26) for i in range(25)]); o = bpy.data.objects.new('c', me); sc.collection.objects.link(o); me.materials.append(crack)
    snow = mat('snow', (.92, .95, 1), .95, bump=(60, .9)); 
    for cx_, cy_, r in ((-1.45, 1.75, .75), (1.5, -1.75, .85), (1.45, 1.95, .5)):
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=420, y_subdivisions=420, size=2.4, location=(cx_, cy_, 0)); o = bpy.context.object
        for v in o.data.vertices: d = math.hypot(v.co.x, v.co.y) / r + .5 * noise.noise(Vector((v.co.x * 2 + cx_, v.co.y * 2, 1))); v.co.z = .13 * (1 - d) + .02 * noise.noise(Vector((v.co.x * 9, v.co.y * 9, cy_)))
        import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.012], context='VERTS'); bm.to_mesh(o.data); bm.free(); bpy.ops.object.shade_smooth(); o.data.materials.append(snow)
    area((-1.9, 2.4, 2.4), (0, 0, 0), 190, .8, (1, .86, .70)); area((2.2, -1.2, 2.4), (0, 0, 0), 60, 1.6, (.55, .78, 1)); world((.30, .42, .60), .55); cam((0, -.75, 3.3), (0, -.02, 0), 26, 5.6, (0, 0, -.1))
if V == 'betoni':    # Rome: the face cast in the wall, with the marks of the boards, the stones, the holes and the white lumps of lime
    random.seed(12)
    def conc(n, base, dark):
        m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .93; C = nt.nodes.new('ShaderNodeTexCoord'); N = []
        for sc_, de in ((2.2, 8), (17, 10), (70, 4)): q = nt.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc_; q.inputs['Detail'].default_value = de; nt.links.new(C.outputs['Object'], q.inputs['Vector']); N.append(q)
        R = nt.nodes.new('ShaderNodeValToRGB'); e = R.color_ramp.elements; e[0].position = .34; e[0].color = (*dark, 1); e[1].position = .66; e[1].color = (*base, 1); nt.links.new(N[0].outputs['Fac'], R.inputs['Fac']); V_ = nt.nodes.new('ShaderNodeTexVoronoi'); V_.inputs['Scale'].default_value = 8.5; nt.links.new(C.outputs['Object'], V_.inputs['Vector']); VR = nt.nodes.new('ShaderNodeValToRGB'); f_ = VR.color_ramp.elements; f_[0].position = .16; f_[0].color = (.42, .27, .20, 1); f_[1].position = .27; f_[1].color = (1, 1, 1, 1); nt.links.new(V_.outputs['Distance'], VR.inputs['Fac'])
        X = nt.nodes.new('ShaderNodeMix'); X.data_type = 'RGBA'; X.blend_type = 'MULTIPLY'; X.inputs['Factor'].default_value = .80; nt.links.new(R.outputs['Color'], X.inputs['A']); nt.links.new(VR.outputs['Color'], X.inputs['B']); nt.links.new(X.outputs['Result'], b.inputs['Base Color']); last = None
        for q, st, di in ((N[1], .55, .020), (N[2], .75, .010)):
            B = nt.nodes.new('ShaderNodeBump'); B.inputs['Strength'].default_value = st; B.inputs['Distance'].default_value = di; nt.links.new(q.outputs['Fac'], B.inputs['Height'])
            if last: nt.links.new(last.outputs['Normal'], B.inputs['Normal'])
            last = B
        nt.links.new(last.outputs['Normal'], b.inputs['Normal']); return m
    wall, rel = conc('wall', (.50, .47, .425), (.31, .285, .255)), conc('rel', (.64, .60, .54), (.44, .405, .36)); y = -2.3
    while y < 2.4: h_ = random.uniform(.42, .62); box(wall, (0, y + h_ / 2, -.10 + random.uniform(-.005, .005)), (4.2, h_ + .001, .2), .003); y += h_
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, -.06)); bpy.context.object.data.materials.append(mat('gap', (.03, .025, .02), .95))
    f = face(1.38, .20, .035, rel); f.location = (0, .05, .045); lime = mat('lime', (.93, .91, .86), .85, bump=(40, .8)); hole = mat('hole', (.02, .017, .014), 1.)
    for i in range(70): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=random.uniform(.010, .042), location=(random.uniform(-1.1, 1.1), random.uniform(-1.9, 1.9), .002)); o = bpy.context.object; o.scale = (1, random.uniform(.6, 1), .35); o.rotation_euler.z = random.random() * 3; o.data.materials.append(lime)
    for i in range(130): bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.005, .018), segments=12, ring_count=6, location=(random.uniform(-1.1, 1.1), random.uniform(-1.9, 1.9), .0)); o = bpy.context.object; o.scale = (1, random.uniform(.6, 1), .12); o.data.materials.append(hole)
    area((-2.6, 2.2, .85), (0, 0, 0), 130, .35, (1, .90, .74)); area((1.8, -1.6, 2.6), (0, 0, 0), 26, 1.8, (.62, .78, 1)); world((.20, .24, .32), .5); cam((0, -.35, 3.3), (0, 0, 0), 26, 5.6, (0, .1, .08))
def tubeP(P, r, m, res=5, cyc=False):      # a rod, a cord, a stalk
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True; q = c.splines.new('BEZIER'); q.bezier_points.add(len(P) - 1); q.use_cyclic_u = cyc
    for a, b in zip(q.bezier_points, P): a.co = b; a.handle_left_type = a.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); c.materials.append(m); return o
def lathe(P, m, seg=128):      # P: (radius, height) from the outside bottom over the rim to the inside
    vs, fs, n = [], [], len(P)
    for i in range(seg):
        a = i / seg * math.tau; vs += [(r * math.cos(a), r * math.sin(a), z) for r, z in P]
    for i in range(seg):
        for j in range(n - 1): a, b = i * n + j, ((i + 1) % seg) * n + j; fs.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('l', me); sc.collection.objects.link(o); me.materials.append(m); me.shade_smooth(); me.update(); return o
if V == 'vesikello':     # Egypt, about 1380 BC: the alabaster water clock. the face is inlaid with blue, and somebody has left a lamp inside
    al = bpy.data.materials.new('alab'); al.use_nodes = True; nt = al.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .30; b.inputs['Subsurface Weight'].default_value = 1.; b.inputs['Subsurface Radius'].default_value = (1., .78, .50); b.inputs['Subsurface Scale'].default_value = .16
    C = nt.nodes.new('ShaderNodeTexCoord'); Mp = nt.nodes.new('ShaderNodeMapping'); Mp.inputs['Rotation'].default_value = (.35, .25, 0); Mp.inputs['Scale'].default_value = (.5, .5, 2.6); nt.links.new(C.outputs['Object'], Mp.inputs['Vector']); N = nt.nodes.new('ShaderNodeTexNoise'); N.inputs['Scale'].default_value = 2.3; N.inputs['Detail'].default_value = 7; N.inputs['Distortion'].default_value = 1.2; nt.links.new(Mp.outputs['Vector'], N.inputs['Vector']); R = nt.nodes.new('ShaderNodeValToRGB'); e = R.color_ramp.elements; e[0].position = .36; e[0].color = (.72, .47, .20, 1); e[1].position = .62; e[1].color = (.94, .82, .58, 1); nt.links.new(N.outputs['Fac'], R.inputs['Fac']); nt.links.new(R.outputs['Color'], b.inputs['Base Color'])
    blue = mat('blue', (.012, .085, .42), .16, 0., bump=(22, .12)); gold = mat('gold', (1., .62, .20), .22, 1., bump=(20, .12)); wall = mat('wall', (.010, .030, .115), .85, bump=(5, .35)); star = mat('star', (1., .50, .045), .5, 0, .28); stone = mat('stone', (.30, .20, .115), .9, bump=(14, .6)); water = mat('water', (.55, .85, 1), .03, 0, 0, 1.)
    r0, r1, H = .66, 1.12, 1.62; rad = lambda z: r0 + (r1 - r0) * z / H
    lathe([(.0, .0), (r0 - .02, .0), (r0, .02)] + [(rad(z), z) for z in (.2, .5, .8, 1.1, 1.4, 1.6)] + [(r1 - .015, H + .015), (r1 - .085, H + .015), (r1 - .10, H)] + [(rad(z) - .10, z) for z in (1.4, 1.1, .8, .5, .2)] + [(r0 - .14, .11), (0., .10)], al)
    f = face(1.06, .05, .014, blue); bpy.context.view_layer.objects.active = f; f.select_set(True); bpy.ops.object.convert(target='MESH'); r = f.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .009; bpy.ops.object.modifier_apply(modifier='r')
    for v in f.data.vertices: x, y, z = v.co; zz = y + .90; rr = rad(zz) + z + .008; a = x / rad(zz); v.co = (rr * math.sin(a), -rr * math.cos(a), zz)
    t = f.modifiers.new('s', 'SMOOTH'); t.iterations = 5; bpy.ops.object.shade_smooth()
    for z in (1.47, 1.53): bpy.ops.mesh.primitive_torus_add(major_radius=rad(z) + .004, minor_radius=.012, major_segments=160, location=(0, 0, z)); bpy.context.object.data.materials.append(gold if z > 1.5 else blue)
    bpy.ops.mesh.primitive_torus_add(major_radius=.042, minor_radius=.016, location=(0, -rad(.10) - .006, .10), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(gold); bpy.ops.mesh.primitive_uv_sphere_add(radius=.032, location=(0, -rad(.10) + .006, .10)); bpy.context.object.data.materials.append(mat('hole', (.01, .008, .006), 1.))
    box(stone, (0, .10, -.15), (1.9, 1.5, .30), .03); box(stone, (0, .10, -1.35), (1.5, 1.2, 2.1), .03)
    bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, -1.02)); bpy.context.object.data.materials.append(stone); lathe([(0, -1.0), (.42, -1.0), (.62, -.72), (.60, -.70), (.40, -.95), (0, -.95)], gold).location = (0, -1.25, 0); bpy.ops.mesh.primitive_circle_add(vertices=64, radius=.53, fill_type='NGON', location=(0, -1.25, -.80)); bpy.context.object.data.materials.append(water)
    bpy.ops.mesh.primitive_plane_add(size=16, location=(0, 2.4, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(wall)
    for i in range(-6, 7):
        for j in range(-6, 13):
            c = bpy.data.curves.new('st', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = .01; q = c.splines.new('POLY'); q.points.add(9); q.use_cyclic_u = True
            for k in range(10): a_, d_ = k * math.pi / 5 + math.pi / 2, (.135 if k % 2 == 0 else .038); q.points[k].co = (d_ * math.cos(a_), d_ * math.sin(a_), 0, 1)
            o = bpy.data.objects.new('st', c); sc.collection.objects.link(o); c.materials.append(star); o.rotation_euler.x = math.pi / 2; o.location = (i * .46 + (.23 if j % 2 else 0), 2.37, j * .40 - .8)
    bpy.ops.object.light_add(type='POINT', location=(0, 0, .75)); L = bpy.context.object; L.data.energy = 70; L.data.color = (1, .80, .46); L.data.shadow_soft_size = .25
    area((-2.6, -2.4, 3.0), (0, 0, .7), 95, 1.0, (.70, .82, 1)); area((2.8, -1.8, 1.0), (0, 0, .6), 40, 1.2, (1, .74, .46)); area((0, .6, 3.6), (0, 2.4, .8), 130, 2.2, (.60, .72, 1)); world((.02, .03, .06), 1); cam((0, -7.2, 1.35), (0, 0, .34), 44, 3.4, (0, -1.0, .8)); sc.cycles.max_bounces = 7
if V == 'otzi':      # the Alps, about 3300 BC: what he carried, laid out on a hide. the face is on the copper axe.   also writes where each thing is in the picture
    random.seed(21); hide = mat('hide', (.215, .120, .060), .95); nt = hide.node_tree; b = nt.nodes['Principled BSDF']; C = nt.nodes.new('ShaderNodeTexCoord'); Mp = nt.nodes.new('ShaderNodeMapping'); Mp.inputs['Scale'].default_value = (26, 3.2, 1); Mp.inputs['Rotation'].default_value = (0, 0, .5); N = nt.nodes.new('ShaderNodeTexNoise'); N.inputs['Scale'].default_value = 3.4; N.inputs['Detail'].default_value = 10; N.inputs['Distortion'].default_value = 1.4; nt.links.new(C.outputs['Object'], Mp.inputs['Vector']); nt.links.new(Mp.outputs['Vector'], N.inputs['Vector']); R = nt.nodes.new('ShaderNodeValToRGB'); e = R.color_ramp.elements; e[0].position = .30; e[0].color = (.075, .036, .016, 1); e[1].position = .72; e[1].color = (.36, .215, .115, 1); nt.links.new(N.outputs['Fac'], R.inputs['Fac']); nt.links.new(R.outputs['Color'], b.inputs['Base Color']); B = nt.nodes.new('ShaderNodeBump'); B.inputs['Strength'].default_value = 1.; B.inputs['Distance'].default_value = .035; nt.links.new(N.outputs['Fac'], B.inputs['Height']); nt.links.new(B.outputs['Normal'], b.inputs['Normal'])
    bpy.ops.mesh.primitive_plane_add(size=9); bpy.context.object.data.materials.append(hide); WH = {}
    wood = mat('wood', (.36, .185, .075), .6, bump=(9, .5)); yew = mat('yew', (.50, .27, .11), .55, bump=(11, .5)); cu = mat('copper', (.86, .36, .16), .24, 1., bump=(12, .22)); gold = mat('bright', (1., .60, .34), .14, 1., bump=(16, .10)); lea = mat('leather', (.085, .040, .020), .7, bump=(30, .5)); lea2 = mat('leather2', (.25, .13, .062), .75, bump=(22, .7)); cord = mat('cord', (.55, .42, .24), .9, bump=(60, .6)); hay = mat('hay', (.72, .56, .22), .85); flint = mat('flint', (.13, .13, .14), .30, bump=(8, .7)); fung = mat('fung', (.74, .62, .46), .92, bump=(20, .9)); leaf = mat('leafg', (.10, .24, .045), .6, bump=(18, .5)); coal = mat('coal', (1, .13, .015), .9, 0, 3., bump=(16, .9)); ash = mat('ash', (.03, .025, .022), .95, bump=(18, .8)); pitch = mat('pitch', (.018, .013, .010), .45, bump=(20, .4))
    bk = bpy.data.materials.new('bk'); bk.use_nodes = True; nt = bk.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(HERE + '/bark_c.png'); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    # the axe: a knee of yew, a copper blade, birch tar and a leather strap
    tubeP([(-.86, 1.02, .07), (-.40, 1.10, .08), (.10, 1.20, .09), (.42, 1.27, .10), (.62, 1.30, .11)], .046, yew); bl = bpy.data.curves.new('bl', 'CURVE'); bl.dimensions = '2D'; bl.fill_mode = 'BOTH'; bl.extrude = .030; bl.bevel_depth = .016; bl.bevel_resolution = 3; q = bl.splines.new('BEZIER'); BP = [(-.150, .36), (.150, .36), (.225, -.20), (.0, -.265), (-.225, -.20)]; q.bezier_points.add(4); q.use_cyclic_u = True
    for a_, p_ in zip(q.bezier_points, BP): a_.co = (*p_, 0); a_.handle_left_type = a_.handle_right_type = 'VECTOR' if p_[1] > 0 else 'AUTO'
    o = bpy.data.objects.new('bl', bl); sc.collection.objects.link(o); bl.materials.append(cu); o.location = (.60, .99, .135); o.rotation_euler = (0, 0, -.05); f = face(.315, .018, .006, gold); f.location = (.602, .965, .190)
    tubeP([(.62, 1.40, .11), (.615, 1.27, .12), (.61, 1.16, .125)], .062, yew)
    for i in range(7): y_ = 1.17 + i * .030; bpy.ops.mesh.primitive_torus_add(major_radius=.098, minor_radius=.0165, location=(.613, y_, .125), rotation=(math.pi / 2, 0, .05 * (-1) ** i)); bpy.context.object.scale = (1.12, .92, 1); bpy.context.object.data.materials.append(lea if i % 3 else pitch)
    WH['kirves'] = (.60, 1.00, .1); WH['kirves2'] = (.05, 1.15, .1)
    def tub(x, y, r, h, m): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=96, location=(x, y, h / 2), end_fill_type='NOTHING'); o = bpy.context.object; bpy.ops.object.shade_smooth(); sd = o.modifiers.new('s', 'SOLIDIFY'); sd.thickness = .016; o.data.materials.append(m); bpy.ops.mesh.primitive_circle_add(vertices=64, radius=r - .01, fill_type='NGON', location=(x, y, h * .45)); bpy.context.object.data.materials.append(ash); [tubeP([(x + (r + .006) * math.cos(a), y + (r + .006) * math.sin(a), z) for a in [k / 24 * math.tau for k in range(24)]], .011, cord, 3, True) for z in (h - .03, h - .062, .04)]; return o
    tub(-.42, .36, .25, .40, bk); tub(.14, .46, .20, .34, bk); WH['hiillos'] = (-.42, .36, .34); WH['rasia'] = (-.16, .40, .2)
    for i in range(34): a, d = random.uniform(0, math.tau), .19 * random.random() ** .6; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(.022, .046), location=(-.42 + d * math.cos(a), .36 + d * math.sin(a), .20 + .06 * random.random())); bpy.context.object.data.materials.append(coal if random.random() < .62 else ash)
    def maple(x, y, z, k, rx, ry, rz):
        c = bpy.data.curves.new('mp', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = .0015; Q = [(0, 1), (.13, .66), (.33, .74), (.29, .42), (.78, .50), (.66, .26), (.88, .10), (.42, -.10), (.50, -.34), (.12, -.27), (.03, -.62)]; Q = Q + [(-a, b_) for a, b_ in reversed(Q[1:])]; q = c.splines.new('POLY'); q.points.add(len(Q) - 1); q.use_cyclic_u = True
        for u, (a, b_) in zip(q.points, Q): u.co = (a * k, b_ * k, 0, 1)
        o = bpy.data.objects.new('mp', c); sc.collection.objects.link(o); c.materials.append(leaf); o.location = (x, y, z); o.rotation_euler = (rx, ry, rz)
    for a in (.3, 1.6, 2.8, 4.1, 5.3): maple(-.42 + .215 * math.cos(a), .36 + .215 * math.sin(a), .37, .115, .5 * math.sin(a), -.5 * math.cos(a), a - 1.5)
    maple(-.80, .10, .02, .13, .1, 0, .6)
    bpy.ops.object.light_add(type='POINT', location=(-.42, .33, .42)); L = bpy.context.object; L.data.energy = 5; L.data.color = (1, .40, .10); L.data.shadow_soft_size = .1
    for sx, sy, rz in ((.50, -.06, -.12), (.80, .06, -.02)):      # the shoes: bearskin under, deerskin over, a net of bast, and hay
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=64, ring_count=40, location=(0, 0, 0)); o = bpy.context.object; H_ = bpy.data.objects.new('H', None); sc.collection.objects.link(H_)
        for v in o.data.vertices: x, y, z = v.co; w_ = .125 + .020 * y; v.co = (x * w_, y * .285, max(-.02, .02 + z * (.150 - .045 * y)) + (.03 if z > .2 and y < -.2 else 0))
        bpy.ops.object.shade_smooth(); o.data.materials.append(lea2); o.parent = H_; bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, .0, .012)); q = bpy.context.object; q.scale = (.142, .302, .030); q.data.materials.append(lea); q.parent = H_
        bpy.ops.mesh.primitive_torus_add(major_radius=.082, minor_radius=.020, location=(0, -.125, .172)); q = bpy.context.object; q.scale = (1, 1.22, 1); q.data.materials.append(lea); q.parent = H_
        for i in range(70): a, d = random.uniform(0, math.tau), .070 * random.random() ** .5; x, y = d * math.cos(a), -.125 + 1.2 * d * math.sin(a); q = tubeP([(x, y, .13), (x * 1.5 + random.uniform(-.02, .02), y + 1.1 * (y + .125) + random.uniform(-.02, .02), .20 + random.uniform(0, .04)), (x * 1.9 + random.uniform(-.035, .035), y + 1.3 * (y + .125) + random.uniform(-.035, .035), .185 + random.uniform(-.03, .03))], .0034, hay, 1); q.parent = H_
        for i in range(6): y = -.02 + i * .045; w_ = .125 + .02 * y / .285; h_ = lambda u: .02 + math.sqrt(max(0, 1 - u * u - (y / .285) ** 2)) * (.150 - .045 * y / .285) + .008; q = tubeP([(u * w_, y + .035 * u * (-1) ** i, h_(u)) for u in (-.92, -.5, 0, .5, .92)], .0060, cord, 2); q.parent = H_
        H_.location = (sx, sy, 0); H_.rotation_euler.z = rz
    WH['kenka'] = (.65, -.02, .12)
    for i in range(12): tubeP([(-.90 + random.uniform(-.012, .012), -.36 - i * .021, .022 + .02 * (i % 2)), (.62 + random.uniform(-.05, .05), -.60 - i * .021, .022 + .02 * (i % 2))], .0098, wood, 3)
    for i in range(2):      # two that are finished: a flint point, tar, feathers
        y0 = -.92 - i * .085; A_, B_ = Vector((-.80, y0, .035)), Vector((.70, y0 - .24, .035)); d = (B_ - A_).normalized(); n_ = Vector((-d.y, d.x, 0)); tubeP([A_, B_], .0105, wood, 3); c = bpy.data.curves.new('pt', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = .007; c.bevel_depth = .006; q = c.splines.new('POLY'); q.points.add(4); q.use_cyclic_u = True
        for u, (a, b_) in zip(q.points, [(0, .0), (.045, .036), (.165, 0), (.045, -.036), (0, 0)]): u.co = (a, b_, 0, 1)
        o = bpy.data.objects.new('pt', c); sc.collection.objects.link(o); c.materials.append(flint); o.location = B_ - d * .02; o.rotation_euler.z = math.atan2(d.y, d.x); tubeP([B_ - d * .05, B_ + d * .015], .0165, pitch, 3)
        for s_ in (-1, 1):
            for k in range(16): p_ = A_ + d * (.06 + .013 * k); tubeP([p_, p_ - d * .028 + n_ * s_ * .046], .0052, ash if i else lea2, 1)
    WH['nuolet'] = (-.10, -.60, .03); WH['valmiit'] = (.55, -1.14, .03)
    tubeP([(-.95, -.10, .03), (-.80, -.02, .03), (-.62, -.06, .05), (-.50, -.10, .06), (-.35, -.14, .05), (-.20, -.10, .03), (-.02, -.13, .02)], .009, lea, 3)
    for x, y, r in ((-.66, -.055, .098), (-.40, -.125, .078)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=r, location=(x, y, r * .62)); o = bpy.context.object; tx = bpy.data.textures.new('c', 'CLOUDS'); tx.noise_scale = .10; dd = o.modifiers.new('d', 'DISPLACE'); dd.texture = tx; dd.strength = .05; o.scale = (1, .86, .66); bpy.ops.object.shade_smooth(); o.data.materials.append(fung)
    WH['kaapa'] = (-.53, -.09, .06)
    tubeP([(-.62, -1.02, .05), (-.66, -1.40, .05), (-.52, -1.72, .05), (0, -1.86, .05), (.52, -1.72, .05), (.66, -1.42, .05), (.62, -1.28, .05)], .038, wood)      # the frame: a bent hazel rod
    for y_ in (-1.36, -1.54): box(yew, (0, y_, .085), (1.26, .095, .026), .008, (0, 0, random.uniform(-.02, .02)))
    for x_ in (-.60, .60):
        for y_ in (-1.36, -1.54): bpy.ops.mesh.primitive_torus_add(major_radius=.062, minor_radius=.012, location=(x_, y_, .07), rotation=(math.pi / 2, 0, .3)); bpy.context.object.data.materials.append(cord)
    WH['kehys'] = (0, -1.52, .05)
    area((-2.4, 2.0, 3.2), (0, 0, 0), 175, .7, (1, .92, .80)); area((2.8, -1.0, 2.6), (0, 0, 0), 55, 1.8, (.66, .80, 1)); world((.32, .36, .44), .45); cam((0, -1.72, 4.55), (0, -.09, 0), 30.5, 11, (0, 0, .1)); sc.cycles.max_bounces = 6
    from bpy_extras.object_utils import world_to_camera_view as wv; bpy.context.view_layer.update(); json.dump({k: [round(wv(sc, sc.camera, Vector(v)).x, 4), round(1 - wv(sc, sc.camera, Vector(v)).y, 4)] for k, v in WH.items()}, open(OUT.replace('.png', '.json'), 'w'))
if V == 'patina':    # what the sea gave back: Toko's face in a corroded gear, on the sand
    N, M = 60, .036; pat = bpy.data.materials.new('patina'); pat.use_nodes = True; nt = pat.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85; n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 5.5; n1.inputs['Detail'].default_value = 12; n1.inputs['Roughness'].default_value = .68; C = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(C.outputs['Object'], n1.inputs['Vector']); R = nt.nodes.new('ShaderNodeValToRGB'); e = R.color_ramp.elements; e[0].position = .34; e[0].color = (.030, .060, .050, 1); e[1].position = .70; e[1].color = (.30, .62, .50, 1); k = R.color_ramp.elements.new(.52); k.color = (.075, .26, .21, 1); k2 = R.color_ramp.elements.new(.60); k2.color = (.20, .13, .06, 1); nt.links.new(n1.outputs['Fac'], R.inputs['Fac']); nt.links.new(R.outputs['Color'], b.inputs['Base Color']); B = nt.nodes.new('ShaderNodeBump'); B.inputs['Strength'].default_value = 1.; B.inputs['Distance'].default_value = .05; nt.links.new(n1.outputs['Fac'], B.inputs['Height']); nt.links.new(B.outputs['Normal'], b.inputs['Normal'])
    bright = mat('bright', (.86, .46, .14), .30, 1., bump=(18, .35)); sand = mat('sand', (.34, .27, .17), .95, bump=(42, .8)); from mathutils import noise; random.seed(5)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=260, y_subdivisions=420, size=1); o = bpy.context.object; o.scale = (4.2, 6.6, 1); bpy.ops.object.transform_apply(scale=True)
    for v in o.data.vertices: x, y = v.co.x, v.co.y; d = math.hypot(x, y); v.co.z = -.05 + .035 * math.sin(y * 9 + 1.6 * noise.noise(Vector((x * 1.4, y * 1.4, 0)))) + .05 * noise.noise(Vector((x * 2.2, y * 2.2, 4))) + .10 * math.exp(-((d - 1.18) / .16) ** 2) * (.6 + noise.noise(Vector((x * 3, y * 3, 8))))
    bpy.ops.object.shade_smooth(); o.data.materials.append(sand); H = bpy.data.objects.new('H', None); sc.collection.objects.link(H); H.rotation_euler = (.10, -.07, .1); H.location = (0, 0, .10)
    g = gear(N, M, pat, .13, 4, 0, (0, 0), .02, .001, True, .012); g.parent = H; f = face(1.42, .07, .014, bright); f.location = (0, -.02, .085); f.parent = H
    for i in range(26): a, d = random.uniform(0, math.tau), random.uniform(1.0, 2.6); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(.02, .07), location=(d * math.cos(a), d * math.sin(a), -.02)); q = bpy.context.object; q.scale = (1, random.uniform(.6, 1), .6); q.data.materials.append(sand)
    vol = bpy.data.materials.new('water'); vol.use_nodes = True; nt = vol.node_tree; nt.nodes.clear(); O = nt.nodes.new('ShaderNodeOutputMaterial'); A = nt.nodes.new('ShaderNodeVolumePrincipled'); A.inputs['Color'].default_value = (.06, .34, .48, 1); A.inputs['Density'].default_value = .10; nt.links.new(A.outputs['Volume'], O.inputs['Volume']); bpy.ops.mesh.primitive_cube_add(size=10, location=(0, 0, 3)); bpy.context.object.data.materials.append(vol); sc.cycles.volume_bounces = 0
    area((-1.5, 2.2, 3.2), (0, 0, 0), 230, .5, (.70, .95, 1)); area((2.4, -1.4, 2.0), (0, 0, 0), 50, 1.4, (.25, .60, .85)); world((.012, .05, .085), 1); cam((0, -1.15, 3.7), (0, -.05, 0), 21.5, 3.2, (0, 0, .12))
if V == 'gears' and len(sys.argv) > 7:
    AX = [x for x in sc.collection.objects if x.type == 'MESH' and max(x.dimensions) < .3]; A0 = [x.rotation_euler.z for x in AX]
    for fr in range(int(sys.argv[6]), int(sys.argv[7]) + 1):
        k = fr / 24 * 2.6      # teeth so far
        for o, z0, r in TRAIN: o.rotation_euler.z = z0 + k * math.tau * r
        for x, z0 in zip(AX, A0): x.rotation_euler.z = z0 + k * math.tau * min(TRAIN, key=lambda q: (q[0].location.xy - x.location.xy).length)[2]
        sc.cycles.seed = fr; sc.render.filepath = f'{OUT}/f{fr:03d}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
bpy.ops.render.render(write_still=True)
