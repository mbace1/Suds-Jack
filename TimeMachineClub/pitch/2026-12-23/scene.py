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
bpy.ops.render.render(write_still=True)
