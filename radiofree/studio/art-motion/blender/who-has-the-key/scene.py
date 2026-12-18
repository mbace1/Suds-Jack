"""WHO HAS THE KEY? (RFH, Helsinki series) — the picture, rendered in Blender (Cycles, CPU).
One world: the basement of a Finnish apartment block at night. Five shots:
  1 door     the shelter's blast door at the end of the cellar corridor
  2 inside   the shelter itself: tidy, ready, rows repeating into depth
  3 desk     the property manager's desk: the form's RESPONSIBLE PERSON line is empty
  4 cabinet  the key cabinet in the corridor: every hook has a key but one
  5 hook     macro: the empty hook labelled SHELTER, the blast door soft behind it
Hard-surface props are our own Sculta scripts exported to tools/sculta/models/*.glb; materials, dressing and light are
here. Nothing is CAD-clean: every material carries noise, stains and worn edges.

    uv run -q --with bpy --with fonttools python blender/who-has-the-key/scene.py <shot> <out.png> [--samples N] [--pct P] [--t 0..1]
--t moves the camera along the shot's slow move (0 = start, 1 = end); stills use 0.6.
"""
import sys, os, math, time, random, tempfile
import bpy
from mathutils import Vector

A = sys.argv[1:]
SHOT = A[0]; OUT = A[1]
def arg(n, d, c=str): return c(A[A.index(n) + 1]) if n in A else d
SAMPLES = arg('--samples', 16, int); PCT = arg('--pct', 100, int); T = arg('--t', 0.6, float)
# animation: --anim N renders the shot's N frames (camera a -> b, eased) into OUT as a directory; --step 2 renders on twos; --from i resumes
ANIM = arg('--anim', 0, int); STEP = arg('--step', 1, int); FROM = arg('--from', 0, int); CAMS = {}
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
MODELS = os.path.join(ROOT, 'tools', 'sculta', 'models'); FONTS = os.path.join(ROOT, 'am', '代码工程', 'lib', 'fonts')
R = math.radians
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.filepath = OUT; sc.render.image_settings.file_format = 'PNG'
bpy.ops.preferences.addon_enable(module='cycles')
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 3
sc.cycles.use_adaptive_sampling = True; sc.cycles.sample_clamp_indirect = 6.0; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.002, 0.0025, 0.004, 1)

# ---------------------------------------------------------------- fonts: the repo's .woff, unpacked to .ttf in scratch
_fonts = {}
def font(name):
    if name not in _fonts:
        from fontTools.ttLib import TTFont
        d = os.path.join(tempfile.gettempdir(), 'whk-fonts'); os.makedirs(d, exist_ok=True); p = os.path.join(d, name + '.ttf')
        if not os.path.exists(p):
            f = TTFont(os.path.join(FONTS, name + '.woff')); f.flavor = None; f.save(p)
        _fonts[name] = bpy.data.fonts.load(p)
    return _fonts[name]

# ---------------------------------------------------------------- materials (procedural; object coordinates, so scale-free)
def _nt(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; return m, nt, nt.nodes['Principled BSDF']
def _coords(nt, scale=(1, 1, 1)):
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); return mp.outputs['Vector']
def _noise(nt, vec, scale, detail=6, rough=0.6):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    nt.links.new(vec, n.inputs['Vector']); return n.outputs['Fac']
def _ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(0.5)
    for el, (pos, col) in zip(e, stops): el.position = pos; el.color = (*col, 1) if len(col) == 3 else col
    nt.links.new(fac, r.inputs['Fac']); return r.outputs['Color']
def _mix(nt, a, b, fac, mode='MIX'):
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = mode
    for s, v in ((6, a), (7, b)):
        if isinstance(v, tuple): m.inputs[s].default_value = (*v, 1)
        else: nt.links.new(v, m.inputs[s])
    if isinstance(fac, (int, float)): m.inputs[0].default_value = fac
    else: nt.links.new(fac, m.inputs[0])
    return m.outputs[2]
def _bump(nt, b, height, strength=0.3, dist=0.01):
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    nt.links.new(height, bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])

def concrete(name='concrete', tint=(0.34, 0.34, 0.33), stain=0.55):
    """cast concrete: mottled greys, a few dark water stains running down, pores in the bump"""
    m, nt, b = _nt(name); v = _coords(nt)
    base = _ramp(nt, _noise(nt, v, 3.2, 8), [(0.3, tuple(c * 0.62 for c in tint)), (0.7, tint)])
    streak = _ramp(nt, _noise(nt, _coords(nt, (3.0, 3.0, 0.25)), 2.2, 4), [(0.42, (1, 1, 1)), (0.62, (stain, stain, stain * 0.95))])
    col = _mix(nt, base, streak, 1.0, 'MULTIPLY'); nt.links.new(col, b.inputs['Base Color'])
    fine = _noise(nt, v, 60, 4); _bump(nt, b, fine, 0.35, 0.004)
    nt.links.new(_ramp(nt, fine, [(0.3, (0.75, 0.75, 0.75)), (0.8, (0.95, 0.95, 0.95))]), b.inputs['Roughness'])
    return m
def painted(name, color, metal=0.0, rough=0.5, wear=0.5, bare=(0.1, 0.07, 0.05), dirt=0.6):
    """paint over steel: colour drifts a little, the edges are worn to bare metal, grime sits in the low places"""
    m, nt, b = _nt(name); v = _coords(nt)
    drift = _ramp(nt, _noise(nt, v, 1.8, 6), [(0.3, tuple(c * 0.86 for c in color)), (0.75, tuple(min(1, c * 1.06) for c in color))])
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    chips = _ramp(nt, _noise(nt, v, 42, 5, 0.7), [(0.5, (0, 0, 0)), (0.66, (1, 1, 1))])
    edge = _ramp(nt, geo.outputs['Pointiness'], [(0.56 + 0.03 * (1 - wear), (0, 0, 0)), (0.64, (1, 1, 1))])
    sparse = _ramp(nt, _noise(nt, v, 26, 6, 0.75), [(0.9 + 0.04 * (1 - wear), (0, 0, 0)), (0.96, (1, 1, 1))])
    worn = _mix(nt, _mix(nt, edge, chips, 1.0, 'MULTIPLY'), sparse, 1.0, 'ADD')
    col = _mix(nt, drift, bare, worn)
    grime = _ramp(nt, _noise(nt, _coords(nt, (2.0, 2.0, 0.5)), 2.6, 5), [(0.45, (1, 1, 1)), (0.75, (dirt, dirt * 0.97, dirt * 0.92))])
    nt.links.new(_mix(nt, col, grime, 1.0, 'MULTIPLY'), b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = metal
    rr = _ramp(nt, _noise(nt, v, 9, 4), [(0.3, (rough * 0.75,) * 3), (0.8, (min(1, rough * 1.3),) * 3)]); nt.links.new(rr, b.inputs['Roughness'])
    _bump(nt, b, _noise(nt, v, 70, 3), 0.08, 0.002)
    return m
def floorpaint(name='floor', color=(0.2, 0.23, 0.22)):
    """a painted cellar floor: scuffed, patchy gloss, long scratches along the walking line"""
    m, nt, b = _nt(name); v = _coords(nt)
    base = _ramp(nt, _noise(nt, v, 2.4, 9, 0.65), [(0.25, tuple(c * 0.6 for c in color)), (0.6, color), (0.85, tuple(min(1, c * 1.5) for c in color))])
    scr = _ramp(nt, _noise(nt, _coords(nt, (30, 0.6, 1)), 5, 6, 0.8), [(0.55, (1, 1, 1)), (0.7, (0.72, 0.72, 0.7))])
    nt.links.new(_mix(nt, base, scr, 1.0, 'MULTIPLY'), b.inputs['Base Color'])
    nt.links.new(_ramp(nt, _noise(nt, v, 1.6, 7), [(0.3, (0.22, 0.22, 0.22)), (0.75, (0.6, 0.6, 0.6))]), b.inputs['Roughness'])
    _bump(nt, b, _noise(nt, v, 90, 3), 0.12, 0.002)
    return m
def metal(name, color=(0.56, 0.57, 0.58), rough=0.35):
    m, nt, b = _nt(name); v = _coords(nt)
    nt.links.new(_ramp(nt, _noise(nt, v, 14, 5), [(0.3, tuple(c * 0.7 for c in color)), (0.8, color)]), b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = 1.0
    nt.links.new(_ramp(nt, _noise(nt, v, 30, 4), [(0.3, (rough * 0.6,) * 3), (0.8, (min(1, rough * 1.6),) * 3)]), b.inputs['Roughness'])
    return m
def plain(name, color, rough=0.6, metal_=0.0, emit=0.0, ecol=None):
    m, nt, b = _nt(name); v = _coords(nt)
    nt.links.new(_ramp(nt, _noise(nt, v, 8, 5), [(0.3, tuple(c * 0.86 for c in color)), (0.8, color)]), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal_
    if emit: b.inputs['Emission Color'].default_value = (*(ecol or color), 1); b.inputs['Emission Strength'].default_value = emit
    return m
def paper(name='paper', color=(0.82, 0.79, 0.7)):
    m, nt, b = _nt(name); v = _coords(nt)
    nt.links.new(_ramp(nt, _noise(nt, v, 5, 7), [(0.3, tuple(c * 0.86 for c in color)), (0.8, color)]), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.85; _bump(nt, b, _noise(nt, v, 220, 2), 0.05, 0.001); return m
def wood(name='wood', color=(0.36, 0.22, 0.12)):
    m, nt, b = _nt(name); v = _coords(nt, (1, 14, 14))
    nt.links.new(_ramp(nt, _noise(nt, v, 3.5, 8, 0.7), [(0.25, tuple(c * 0.55 for c in color)), (0.75, color)]), b.inputs['Base Color'])
    nt.links.new(_ramp(nt, _noise(nt, _coords(nt), 6, 4), [(0.3, (0.3,) * 3), (0.8, (0.55,) * 3)]), b.inputs['Roughness']); return m
def glow(name, color, strength):
    m, nt, b = _nt(name); b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = strength; return m

M = dict(
    concrete=concrete(), wall=concrete('wall', (0.4, 0.4, 0.38), 0.6), ceiling=concrete('ceiling', (0.3, 0.3, 0.3), 0.7), floor=floorpaint(),
    door=painted('door', (0.16, 0.26, 0.2), 0.3, 0.45, 0.75), frame=painted('frame', (0.1, 0.15, 0.12), 0.3, 0.5, 0.6),
    steel=metal('steel'), darksteel=metal('darksteel', (0.16, 0.17, 0.18), 0.5), brass=metal('brass', (0.78, 0.56, 0.2), 0.28),
    rubber=plain('rubber', (0.02, 0.02, 0.02), 0.9), paper=paper(), white=paper('white', (0.9, 0.9, 0.86)), ink=plain('ink', (0.02, 0.02, 0.025), 0.7),
    orange=painted('orange', (0.9, 0.36, 0.03), 0.0, 0.5, 0.3, (0.5, 0.5, 0.5), 0.8), blue=plain('blue', (0.02, 0.1, 0.45), 0.5), yellow=painted('yellow', (0.85, 0.62, 0.05), 0.0, 0.5, 0.4, (0.25, 0.25, 0.25), 0.7),
    cabinet=painted('cabinet', (0.42, 0.44, 0.44), 0.4, 0.45, 0.6), tank=plain('tank', (0.62, 0.66, 0.64), 0.4), lid=plain('lid', (0.03, 0.12, 0.35), 0.45),
    stand=metal('stand', (0.08, 0.08, 0.09), 0.5), gauge=plain('gauge', (0.85, 0.85, 0.8), 0.3), wood=wood(), canvas=plain('canvas', (0.2, 0.24, 0.17), 0.95),
    red=painted('red', (0.6, 0.03, 0.03), 0.2, 0.35, 0.3), pipe=painted('pipe', (0.5, 0.5, 0.48), 0.3, 0.5, 0.5), tyre=plain('tyre', (0.015, 0.015, 0.015), 0.85),
    bulb=glow('bulb', (1.0, 0.72, 0.42), 60), tube=glow('tube', (0.9, 0.95, 1.0), 22), mug=plain('mug', (0.75, 0.74, 0.7), 0.25), coffee=plain('coffee', (0.03, 0.015, 0.008), 0.1),
    desk=wood('desk', (0.16, 0.1, 0.06)), binder=plain('binder', (0.1, 0.16, 0.3), 0.6), tagred=paper('tagred', (0.7, 0.12, 0.08)), tagblue=paper('tagblue', (0.12, 0.3, 0.6)),
    taggreen=paper('taggreen', (0.15, 0.45, 0.2)), tagyel=paper('tagyel', (0.85, 0.7, 0.15)), tagorange=paper('tagorange', (0.92, 0.4, 0.05)), cork=plain('cork', (0.4, 0.25, 0.13), 0.95),
    lamp=painted('lamp', (0.05, 0.12, 0.1), 0.5, 0.35, 0.6), plastic=plain('plastic', (0.8, 0.8, 0.76), 0.35),
)

# ---------------------------------------------------------------- builders
def box(mat_, loc, size, rot=(0, 0, 0), bevel=0.004):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot); o = bpy.context.object
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2); bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(M[mat_] if isinstance(mat_, str) else mat_)
    if bevel: bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = 2
    return o
def cyl(mat_, loc, r, h, rot=(0, 0, 0), verts=32):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, rotation=rot, radius=r, depth=h, vertices=verts); o = bpy.context.object
    o.data.materials.append(M[mat_]); bpy.ops.object.shade_auto_smooth(angle=R(40)); return o
def ball(mat_, loc, r, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc, radius=r, segments=32, ring_count=16); o = bpy.context.object
    o.scale = scale; o.data.materials.append(M[mat_]); bpy.ops.object.shade_smooth(); return o
def torus(mat_, loc, R_, r, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(location=loc, rotation=rot, major_radius=R_, minor_radius=r, major_segments=48, minor_segments=12); o = bpy.context.object
    o.data.materials.append(M[mat_]); bpy.ops.object.shade_smooth(); return o
def text(s, mat_, loc, size, rot=(R(90), 0, 0), fnt='Anton-400', align='CENTER', extrude=0.0006, spacing=1.0):
    """text on a wall faces -Y by default (rot X 90); on a table pass rot=(0, 0, a)"""
    bpy.ops.object.text_add(location=loc, rotation=rot); o = bpy.context.object
    o.data.body = s; o.data.font = font(fnt); o.data.size = size; o.data.align_x = align; o.data.align_y = 'CENTER'; o.data.extrude = extrude; o.data.space_character = spacing
    o.data.materials.append(M[mat_]); return o
def glb(name, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0, remap=None):
    """import one of our Sculta props and dress it in the procedural materials above (matched by material name)"""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name + '.glb')); new = [o for o in bpy.data.objects if o not in before]
    bpy.ops.object.empty_add(location=(0, 0, 0)); root = bpy.context.object
    for o in new:
        if o.parent is None: o.parent = root
        if o.type == 'MESH':
            for s in o.material_slots:
                k = (s.material.name.split('.')[0] if s.material else ''); k = (remap or {}).get(k, k)
                if k in M: s.material = M[k]
    root.location = loc; root.rotation_euler = rot; root.scale = (scale,) * 3; return root
def light_point(loc, energy, color=(1, 0.75, 0.5), radius=0.05):
    bpy.ops.object.light_add(type='POINT', location=loc); L = bpy.context.object; L.data.energy = energy; L.data.color = color; L.data.shadow_soft_size = radius; return L
def light_area(loc, energy, size, rot, color=(1, 1, 1)):
    bpy.ops.object.light_add(type='AREA', location=loc, rotation=rot); L = bpy.context.object; L.data.energy = energy; L.data.size = size; L.data.color = color; return L
def camera(a, b, target_a, target_b, lens, fstop, focus=None):
    """a slow move from a to b (camera) and target_a to target_b, sampled at T"""
    k = T; loc = Vector(a).lerp(Vector(b), k); tg = Vector(target_a).lerp(Vector(target_b), k)
    bpy.ops.object.empty_add(location=tg); t = bpy.context.object
    bpy.ops.object.camera_add(location=loc); cam = bpy.context.object; sc.camera = cam
    c = cam.constraints.new('TRACK_TO'); c.target = t; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    cam.data.lens = lens; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36
    cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = fstop
    CAMS.update(cam=cam, t=t, a=Vector(a), b=Vector(b), ta=Vector(target_a), tb=Vector(target_b))
    if focus is None: cam.data.dof.focus_object = t
    else:
        bpy.ops.object.empty_add(location=focus); cam.data.dof.focus_object = bpy.context.object
    return cam

def cage_lamp(loc):
    """a bulkhead lamp: a glowing bulb in a wire cage on a cast base"""
    x, y, z = loc
    cyl('darksteel', (x, y, z + 0.03), 0.07, 0.06); ball('bulb', (x, y, z - 0.05), 0.04, (1, 1, 1.25))
    for k in range(4): torus('darksteel', (x, y, z - 0.06), 0.065, 0.004, (R(90), 0, R(45 * k)))
    torus('darksteel', (x, y, z - 0.02), 0.068, 0.004); torus('darksteel', (x, y, z - 0.1), 0.05, 0.004)
    light_point((x, y, z - 0.07), 55, (1.0, 0.7, 0.42), 0.04)
def sign(loc, s=1.0, rot_z=0.0):
    """the shelter sign: an orange plate with the international civil-defence mark (a blue triangle), SHELTER under it. Faces -Y."""
    x, y, z = loc
    box('orange', (x, y, z), (0.34 * s, 0.012, 0.34 * s), bevel=0.004)
    bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.15 * s, depth=0.004, location=(x, y - 0.008, z - 0.02 * s), rotation=(R(90), 0, 0)); t = bpy.context.object; t.data.materials.append(M['blue'])
    box('white', (x, y, z - 0.27 * s), (0.34 * s, 0.01, 0.12 * s), bevel=0.003)
    text('SHELTER', 'ink', (x, y - 0.0065, z - 0.275 * s), 0.078 * s, spacing=1.06)
    for dx in (-0.14, 0.14):
        for dz in (0.14, -0.14): cyl('steel', (x + dx * s, y - 0.007, z + dz * s), 0.006 * s, 0.004, (R(90), 0, 0), 12)
def key_on_hook(x, y, z, tagmat, label, swing=0.0, with_key=True):
    """a hook on the cabinet back (which is at y), a brass key hanging from it, and a paper tag on a split ring. The cabinet faces -Y."""
    glb('hook', (x, y, z))
    if not with_key: return
    kz = z - 0.0265; ky = y - 0.0135
    k = glb('key', (x, ky, kz), (R(3 * swing), R(7 * swing), R(12 * swing)))
    torus('steel', (x + 0.012, ky - 0.004, kz - 0.008), 0.009, 0.0007, (R(80), R(20 * swing), 0))
    tg = box(tagmat, (x + 0.02, ky - 0.006, kz - 0.036), (0.026, 0.0012, 0.042), (R(-5 + 4 * swing), R(8 * swing), R(-10 + 14 * swing)), 0.0006)
    text(label, 'ink', (x + 0.02, ky - 0.0075, kz - 0.039), 0.0064, (R(85 + 4 * swing), R(8 * swing), R(-10 + 14 * swing)), 'Caveat-600')

# ---------------------------------------------------------------- the corridor (shots 1, 4, 5): runs along Y, the blast door in the end wall at y = 0
def corridor():
    Wd, Hc, Ln = 2.3, 2.45, 9.0
    box('floor', (0, -Ln / 2, -0.05), (Wd + 0.4, Ln, 0.1), bevel=0)
    box('wall', (-Wd / 2 - 0.1, -Ln / 2, Hc / 2), (0.2, Ln, Hc), bevel=0); box('wall', (Wd / 2 + 0.1, -Ln / 2, Hc / 2), (0.2, Ln, Hc), bevel=0)
    box('ceiling', (0, -Ln / 2, Hc + 0.1), (Wd + 0.4, Ln, 0.2), bevel=0)
    # the end wall, with the door's opening left dark behind it
    box('wall', (-0.9, 0.12, Hc / 2), (0.52, 0.24, Hc), bevel=0); box('wall', (0.9, 0.12, Hc / 2), (0.52, 0.24, Hc), bevel=0); box('wall', (0, 0.12, 2.35), (1.3, 0.24, 0.22), bevel=0)
    box('ink', (0, 0.3, 1.1), (1.4, 0.05, 2.3), bevel=0)
    glb('shelterdoor', (0, -0.02, 0))
    sign((0.92, -0.005, 1.55), 1.25)
    # a painted dado: darker to hip height, a yellow hazard strip by the door, the floor line
    box(painted('dado', (0.13, 0.17, 0.15), 0, 0.6, 0.4, (0.36, 0.36, 0.34), 0.6), (-Wd / 2 + 0.004, -Ln / 2, 0.55), (0.008, Ln, 1.1), bevel=0)
    box(painted('dado2', (0.13, 0.17, 0.15), 0, 0.6, 0.4, (0.36, 0.36, 0.34), 0.6), (Wd / 2 - 0.004, -Ln / 2, 0.55), (0.008, Ln, 1.1), bevel=0)
    for i in range(7): box('yellow' if i % 2 == 0 else 'ink', (-0.56 + i * 0.187, -0.75, 0.002), (0.187, 0.1, 0.004), bevel=0)
    # services on the ceiling and the right wall: pipes with brackets, a cable tray, a valve
    for x, r_, m_ in ((0.78, 0.045, 'pipe'), (0.92, 0.03, 'pipe'), (-0.86, 0.06, 'pipe')):
        cyl(m_, (x, -Ln / 2, Hc - 0.12 - r_), r_, Ln, (R(90), 0, 0))
        for y in (-0.6, -2.2, -3.8, -5.4): box('darksteel', (x, y, Hc - 0.06), (r_ * 2 + 0.04, 0.03, 0.12), bevel=0.002)
    cyl('pipe', (1.08, -1.55, 1.2), 0.03, 2.4); torus('red', (1.08, -1.55, 1.25), 0.05, 0.008, (R(90), 0, R(90))); cyl('darksteel', (1.03, -1.55, 1.25), 0.008, 0.1, (0, R(90), 0), 12)
    box('darksteel', (-0.5, -Ln / 2, Hc - 0.03), (0.2, Ln, 0.02), bevel=0.002)
    cage_lamp((0, -3.1, Hc - 0.02)); cage_lamp((0, -6.6, Hc - 0.02))
    # storage cages on the left: timber frame, wire mesh, things inside
    for y0 in (-3.55, -2.0):
        for z in (0.05, 2.2): box('wood', (-0.72, y0, z), (0.05, 1.45, 0.07))
        for yy in (y0 - 0.7, y0 + 0.7): box('wood', (-0.72, yy, 1.12), (0.06, 0.06, 2.2))
        for k in range(30): cyl('darksteel', (-0.72, y0 - 0.68 + k * 0.047, 1.12), 0.0018, 2.1, verts=6)
        for k in range(40): cyl('darksteel', (-0.72, y0, 0.1 + k * 0.053), 0.0018, 1.4, (R(90), 0, 0), 6)
        for k in range(4): box('paper' if k % 2 else 'canvas', (-0.98, y0 - 0.45 + k * 0.3, 0.2 + 0.18 * (k % 3)), (0.34, 0.26, 0.3 + 0.1 * (k % 2)), (0, 0, R(8 * k - 10)), 0.01)
        cyl('red', (-0.95, y0 + 0.45, 0.9), 0.13, 0.5); box('wood', (-1.0, y0, 1.3), (0.3, 1.2, 0.03))
        box('darksteel', (-0.7, y0 - 0.2, 1.1), (0.03, 0.06, 0.08), bevel=0.004)
    # a bicycle leaning on the right wall, near the camera
    by = -1.15
    for dy in (-0.52, 0.52): torus('tyre', (0.93, by + dy, 0.34), 0.31, 0.022, (0, R(82), 0)); torus('steel', (0.93, by + dy, 0.34), 0.285, 0.008, (0, R(82), 0))
    def tube(a, b, r=0.014, m_='red'):
        a, b = Vector(a), Vector(b); d = b - a; o = cyl(m_, (a + b) / 2, r, d.length, verts=12); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
    tube((0.93, by - 0.52, 0.34), (0.95, by - 0.12, 0.82)); tube((0.95, by - 0.12, 0.82), (0.96, by + 0.36, 0.86)); tube((0.93, by + 0.52, 0.34), (0.96, by + 0.36, 0.9)); tube((0.95, by - 0.12, 0.82), (0.94, by + 0.02, 0.36)); tube((0.94, by + 0.02, 0.36), (0.93, by - 0.52, 0.34), 0.01); tube((0.94, by + 0.02, 0.36), (0.96, by + 0.36, 0.86))
    tube((0.95, by - 0.12, 0.82), (0.95, by - 0.18, 0.98), 0.012, 'steel'); box('ink', (0.95, by - 0.2, 1.0), (0.14, 0.26, 0.05), (0, 0, 0), 0.02)
    tube((0.96, by + 0.36, 0.9), (0.96, by + 0.38, 1.04), 0.012, 'steel'); tube((0.76, by + 0.38, 1.05), (1.1, by + 0.38, 1.03), 0.011, 'steel')
    # a notice by the door, a floor drain, a mop bucket: the corridor is used
    box('white', (-0.86, -0.003, 1.5), (0.21, 0.004, 0.3), (0, R(2), 0), 0.001)
    for k in range(7): box('ink', (-0.86, -0.006, 1.6 - k * 0.03), (0.15 - 0.03 * (k % 3), 0.002, 0.008), bevel=0)
    cyl('darksteel', (0.5, -2.2, 0.003), 0.09, 0.006)
    cyl('yellow', (-0.9, -0.55, 0.16), 0.14, 0.32); cyl('wood', (-0.86, -0.48, 0.75), 0.013, 1.3, (R(8), R(-6), 0), 12)
def cabinet(with_shelter_key=False):
    """the key cabinet on the right wall of the corridor at y = -2.05: a steel box, door swung open, 3 rows of 6 hooks"""
    cx, cy, cz = 1.15, -2.05, 1.42   # the cabinet faces -X; build it facing -Y in a group, then turn it
    bpy.ops.object.empty_add(location=(0, 0, 0)); root = bpy.context.object; before = set(bpy.data.objects)
    box('cabinet', (0, 0.0, 0), (0.56, 0.012, 0.44), bevel=0.002)                                   # back
    for dx in (-0.28, 0.28): box('cabinet', (dx, -0.035, 0), (0.012, 0.08, 0.452), bevel=0.002)
    for dz in (-0.22, 0.22): box('cabinet', (0, -0.035, dz), (0.56, 0.08, 0.012), bevel=0.002)
    d = box('cabinet', (-0.28 - 0.27, -0.08 - 0.02, 0), (0.56, 0.012, 0.452), bevel=0.002); d.rotation_euler = (0, 0, R(0)); d.location = (-0.28 - 0.2, -0.26, 0); d.rotation_euler = (0, 0, R(-62))
    box('brass', (-0.62, -0.47, 0.0), (0.02, 0.012, 0.05), (0, 0, R(-62)), 0.002)
    labels = ['STORAGE', 'BIKES', 'LAUNDRY', 'SAUNA', 'ROOF', 'BOILER', 'WASTE', 'CLUB ROOM', 'GARAGE', 'ATTIC', 'SHELTER', 'YARD', 'MAINS', 'STAIR A', 'STAIR B', 'DRYING', 'PRAMS', 'WORKSHOP']
    tags = ['tagred', 'tagblue', 'taggreen', 'tagyel', 'paper', 'tagblue', 'taggreen', 'tagred', 'tagyel', 'paper', 'tagorange', 'tagblue', 'tagred', 'taggreen', 'paper', 'tagyel', 'tagblue', 'tagred']
    for i, lab in enumerate(labels):
        col, row = i % 6, i // 6; x = -0.215 + col * 0.086; z = 0.15 - row * 0.142
        empty = lab == 'SHELTER' and not with_shelter_key
        key_on_hook(x, -0.006, z, tags[i], lab.title() if lab != 'SHELTER' else 'Shelter', random.uniform(-1, 1), not empty)
        strip = box('tagorange' if lab == 'SHELTER' else 'white', (x, -0.0075, z + 0.028), (0.07, 0.002, 0.018), bevel=0.0004)
        text(lab, 'ink', (x, -0.009, z + 0.0275), 0.0105 if len(lab) < 8 else 0.0085, fnt='Poppins-600')
    box('white', (0, -0.0075, 0.2), (0.3, 0.002, 0.022), bevel=0.0004); text('KEYS · SIGN OUT IN THE BOOK', 'ink', (0, -0.009, 0.1995), 0.011, fnt='Poppins-600')
    for o in set(bpy.data.objects) - before:
        if o.parent is None: o.parent = root
    root.rotation_euler = (0, 0, R(-90)); root.location = (cx - 0.008, cy, cz)
    # around it on the wall: a sign-out book on a chain, a light switch, conduit, a small lamp over the cabinet
    box('binder', (1.135, cy + 0.42, cz - 0.1), (0.02, 0.16, 0.22), (0, R(-6), 0), 0.004); box('white', (1.123, cy + 0.42, cz - 0.08), (0.004, 0.11, 0.05), (0, R(-6), 0), 0.001)
    text('KEY BOOK', 'ink', (1.1205, cy + 0.42, cz - 0.08), 0.022, (R(90), 0, R(-90)), 'Poppins-600')
    box('plastic', (1.142, cy - 0.5, cz - 0.15), (0.014, 0.08, 0.08), bevel=0.004); box('plastic', (1.133, cy - 0.5, cz - 0.15), (0.008, 0.03, 0.045), (0, R(8), 0), 0.002)
    cyl('pipe', (1.135, cy - 0.5, cz + 0.55), 0.008, 1.3, verts=12)
    L = light_area((0.9, cy, cz + 0.3), 2.4, 0.3, (0, R(-55), 0), (1.0, 0.8, 0.56)); L.visible_camera = False   # a picture light over the cabinet; the fitting is out of shot

# ---------------------------------------------------------------- the shots
if SHOT in ('door', 'cabinet', 'hook'):
    corridor(); cabinet()
    light_area((0, -6.5, 1.6), 9, 1.5, (R(90), 0, 0), (0.45, 0.6, 1.0))        # the cold spill from the stairwell behind the camera
if SHOT == 'door':
    light_area((-0.5, -1.5, 2.1), 30, 0.6, (R(50), 0, R(-20)), (1.0, 0.78, 0.55))
    camera((0.1, -5.3, 1.25), (0.04, -4.3, 1.22), (0.0, 0, 1.62), (-0.02, 0, 1.56), 32, 2.0, (0, -0.1, 1.1))
elif SHOT == 'cabinet':
    camera((0.05, -2.46, 1.42), (0.16, -2.4, 1.42), (1.15, -2.03, 1.58), (1.15, -2.035, 1.55), 58, 3.2, (1.13, -2.05, 1.42))
elif SHOT == 'hook':
    # the empty hook is the 11th: column 4, row 1 -> cabinet-local x = -0.215 + 4*0.086 = 0.129 (world y = -2.05 + 0.129), z = 1.42 + 0.008
    hy, hz = -2.05 - 0.129, 1.42 + 0.008
    camera((0.88, hy - 0.27, hz + 0.012), (0.93, hy - 0.2, hz + 0.008), (1.128, hy + 0.01, hz + 0.004), (1.128, hy + 0.004, hz + 0.0), 55, 3.2, (1.128, hy, hz))
    light_area((0.9, hy - 0.1, hz + 0.25), 1.2, 0.2, (0, R(-50), 0), (1.0, 0.85, 0.65))
elif SHOT == 'inside':
    Wd, Hc, Ln = 6.0, 2.6, 16.0
    box('floor', (0, Ln / 2 - 1, -0.05), (Wd + 0.4, Ln + 2, 0.1), bevel=0); box('ceiling', (0, Ln / 2 - 1, Hc + 0.1), (Wd + 0.4, Ln + 2, 0.2), bevel=0)
    box('wall', (-Wd / 2 - 0.1, Ln / 2 - 1, Hc / 2), (0.2, Ln + 2, Hc), bevel=0); box('wall', (Wd / 2 + 0.1, Ln / 2 - 1, Hc / 2), (0.2, Ln + 2, Hc), bevel=0)
    box('wall', (0, Ln + 0.1, Hc / 2), (Wd, 0.2, Hc), bevel=0); box('wall', (0, -2.1, Hc / 2), (Wd, 0.2, Hc), bevel=0)
    dado = painted('dadoi', (0.13, 0.17, 0.15), 0, 0.6, 0.4, (0.36, 0.36, 0.34), 0.6)
    for sx in (-1, 1): box(dado, (sx * (Wd / 2 - 0.004), Ln / 2 - 1, 0.5), (0.008, Ln + 2, 1.0), bevel=0)
    n = 0
    for i in range(10):
        y = 0.6 + i * 1.5
        # left wall: bunks folded up flat, two high, on chains; a stencilled bay number over each
        for z in (0.75, 1.65):
            box('darksteel', (-Wd / 2 + 0.06, y, z), (0.05, 1.3, 0.62), bevel=0.006); box('canvas', (-Wd / 2 + 0.09, y, z), (0.02, 1.2, 0.54), bevel=0.004)
            for dy in (-0.6, 0.6): cyl('steel', (-Wd / 2 + 0.11, y + dy, z + 0.38), 0.004, 0.2, (0, R(25), 0), 8)
        n += 1; text(f'{n:02d}', 'ink', (-Wd / 2 + 0.006, y, 2.25), 0.2, (R(90), 0, R(90)))
        # right wall: a bench with a slatted seat; water tanks every third bay
        box('darksteel', (Wd / 2 - 0.25, y, 0.2), (0.4, 1.3, 0.04));
        for k in range(4): box('wood', (Wd / 2 - 0.4 + k * 0.1, y, 0.44), (0.085, 1.34, 0.03), bevel=0.004)
        for dy in (-0.55, 0.55): box('darksteel', (Wd / 2 - 0.25, y + dy, 0.21), (0.4, 0.04, 0.42))
        n += 1; text(f'{n:02d}', 'ink', (Wd / 2 - 0.006, y, 2.25), 0.2, (R(90), 0, R(-90)))
        # the ceiling: a strip light per bay, the supply duct down the middle with an outlet each
        box('darksteel', (0, y, Hc - 0.04), (0.16, 1.1, 0.06), bevel=0.006); box('tube' if i > 1 else 'plastic', (0, y, Hc - 0.075), (0.09, 1.0, 0.012), bevel=0)
        light_area((0, y, Hc - 0.1), 26 if i < 9 else 10, 0.9, (0, 0, 0), (0.86, 0.93, 1.0))
        cyl('steel', (1.2, y + 0.75, Hc - 0.22), 0.06, 0.16, verts=20)
    cyl('steel', (1.2, Ln / 2 - 1, Hc - 0.14), 0.14, Ln + 2, (R(90), 0, 0))
    for i in range(5):
        glb('watertank', (Wd / 2 - 0.5 - 0.0, 2.1 + i * 3.0 - 0.0, 0), (0, 0, R(90)));
    for i, y in enumerate((1.35, 4.35)): glb('watertank', (Wd / 2 - 1.3, y, 0), (0, 0, R(60 + 40 * i)))
    glb('ventunit', (-Wd / 2 + 1.25, -0.2, 0), (0, 0, R(-35)))
    # columns down the middle left, first-aid and tool boards, the far door, a floor line, stacked stretchers
    for y in (3.3, 7.8, 12.3): box('concrete', (-1.3, y, Hc / 2), (0.34, 0.34, Hc), bevel=0.012); box('yellow', (-1.3, y - 0.172, 0.6), (0.34, 0.004, 1.2), bevel=0)
    glb('shelterdoor', (0.6, Ln - 0.02, 0)); sign((-0.5, Ln - 0.006, 1.75), 1.2)
    for i in range(60): box('yellow', (-0.35, -1.6 + i * 0.3, 0.002), (0.08, 0.2, 0.004), bevel=0)
    box('white', (Wd / 2 - 0.006, 0.0, 1.5), (0.006, 0.5, 0.5), bevel=0.002); box('red', (Wd / 2 - 0.012, 0.0, 1.5), (0.006, 0.3, 0.09), bevel=0); box('red', (Wd / 2 - 0.012, 0.0, 1.5), (0.006, 0.09, 0.3), bevel=0)
    for k in range(3): box('canvas', (-Wd / 2 + 0.5, -1.2, 0.08 + k * 0.1), (0.6, 1.9, 0.07), (0, 0, R(2 * k - 2)), 0.02)
    for k in range(6): box('paper', (2.0 - 0.0, -1.3 + (k % 3) * 0.42, 0.16 + (k // 3) * 0.32), (0.5, 0.4, 0.3), (0, 0, R(3 * k - 6)), 0.012)
    light_area((0.3, -1.6, 1.8), 30, 1.6, (R(72), 0, 0), (1.0, 0.82, 0.62))
    camera((0.5, -1.75, 1.55), (0.42, -1.15, 1.55), (-0.3, 8, 0.55), (-0.3, 8, 0.5), 24, 4.0, (0, 5, 1.0))
elif SHOT == 'desk':
    # an office in the same building: the desk by a wall, shelves of binders behind, one lamp
    box('desk', (0, 0, 0.72), (1.8, 0.9, 0.04), bevel=0.006); box('darksteel', (0, 0, 0.35), (1.7, 0.8, 0.7), bevel=0.01)
    box('wall', (0, 0.62, 1.3), (4, 0.2, 2.8), bevel=0); box('floor', (0, -1, -0.05), (4, 4, 0.1), bevel=0)
    box('wall', (-2.0, -1, 1.3), (0.2, 4, 2.8), bevel=0)
    for z in (1.25, 1.62):   # shelves
        box('wood', (0.25, 0.4, z), (1.6, 0.26, 0.03))
        x = -0.5
        for k in range(15):
            wdt = random.choice((0.05, 0.07, 0.08)); cmat = random.choice(('binder', 'ink', 'tagred', 'taggreen', 'paper', 'binder'))
            box(cmat, (x + wdt / 2, 0.4, z + 0.175), (wdt - 0.004, 0.24, 0.32), (0, R(random.uniform(-2, 2) if k % 5 else 9), 0), 0.004)
            box('white', (x + wdt / 2, 0.278, z + 0.2), (wdt * 0.6, 0.002, 0.1), bevel=0); x += wdt
    box('cork', (-0.95, 0.515, 1.45), (0.7, 0.02, 0.5), bevel=0.004); box('wood', (-0.95, 0.512, 1.45), (0.74, 0.016, 0.54), bevel=0.006)
    for k in range(6): box('white' if k % 2 else 'paper', (-1.2 + (k % 3) * 0.24, 0.5, 1.56 - (k // 3) * 0.22), (0.16, 0.002, 0.18), (0, R(random.uniform(-5, 5)), 0), 0.001); ball('red', (-1.2 + (k % 3) * 0.24, 0.496, 1.635 - (k // 3) * 0.22), 0.007)
    # the clipboard: a hardboard, a spring clip, the form
    cb = (0.02, -0.14, 0.742)
    box('wood', cb, (0.26, 0.36, 0.006), (0, 0, R(-7)), 0.002); box('white', (cb[0], cb[1] - 0.005, cb[2] + 0.004), (0.215, 0.305, 0.001), (0, 0, R(-7)), 0)
    box('steel', (cb[0] - 0.02, cb[1] + 0.165, cb[2] + 0.012), (0.11, 0.035, 0.016), (0, 0, R(-7)), 0.004)
    def onform(u, v):   # form coordinates (metres from its centre, v up the page) -> world
        a = R(-7); return (cb[0] + u * math.cos(a) - (v - 0.005) * math.sin(a), cb[1] + u * math.sin(a) + (v - 0.005) * math.cos(a), cb[2] + 0.0052)
    rz = (0, 0, R(-7))
    text('SHELTER', 'ink', onform(-0.095, 0.118), 0.028, rz, 'Anton-400', 'LEFT'); text('ANNUAL CHECK', 'ink', onform(0.098, 0.119), 0.0085, rz, 'Poppins-600', 'RIGHT')
    box('ink', onform(0, 0.098), (0.196, 0.0012, 0.0004), rz, 0)
    rows = [('BUILDING', 0.078, True), ('PLACES', 0.056, True), ('LAST INSPECTED', 0.034, True), ('RESPONSIBLE PERSON', 0.004, False), ('DEPUTY', -0.026, False), ('SIGNED', -0.1, False)]
    for lab, v, filled in rows:
        big = lab == 'RESPONSIBLE PERSON'
        text(lab, 'ink', onform(-0.095, v + 0.0085), 0.0125 if big else 0.0068, rz, 'Poppins-600', 'LEFT')
        box('ink', onform(0, v - 0.006 if big else v - 0.004), (0.196, 0.0009, 0.0004), rz, 0)
        if filled:   # earlier fields are filled in, in blue biro, as a scrawl
            pen_ = plain('biro', (0.03, 0.06, 0.35), 0.5); x = -0.03
            for k in range(random.randint(3, 5)):
                wd = random.uniform(0.012, 0.028); box(pen_, onform(x + wd / 2, v + 0.001), (wd, 0.0035, 0.0004), (0, 0, R(-7 + random.uniform(-4, 4))), 0); x += wd + 0.006
    for k, v in enumerate((-0.05, -0.064, -0.078)):
        box(plain('grey', (0.55, 0.55, 0.55), 0.8), onform(-0.02, v), (0.15, 0.0022, 0.0004), rz, 0)
    # the pen across the form, the ring binder, the mug, the lamp, a stapler, the phone, a stack of post
    cyl('blue', (0.13, -0.2, 0.752), 0.0045, 0.14, (R(90), 0, R(-38)), 12); cyl('steel', (0.085, -0.257, 0.752), 0.002, 0.012, (R(90), 0, R(-38)), 8)
    box('binder', (-0.5, 0.05, 0.775), (0.3, 0.33, 0.07), (0, 0, R(12)), 0.006); box('white', (-0.44, -0.11, 0.775), (0.16, 0.002, 0.035), (0, 0, R(12)), 0); text('SHELTERS', 'ink', (-0.4395, -0.1125, 0.775), 0.02, (R(90), 0, R(12)), 'Poppins-600')
    cyl('mug', (0.25, 0.1, 0.79), 0.042, 0.1); cyl('coffee', (0.25, 0.1, 0.835), 0.037, 0.004); torus('mug', (0.298, 0.1, 0.79), 0.026, 0.007, (R(90), 0, 0))
    lx, ly = -0.62, 0.3
    cyl('lamp', (lx, ly, 0.75), 0.09, 0.02); cyl('steel', (lx + 0.06, ly - 0.04, 0.98), 0.008, 0.48, (R(10), R(18), 0), 12)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.11, radius2=0.035, depth=0.14, location=(lx + 0.2, ly - 0.12, 1.2), rotation=(R(28), R(-30), 0)); s = bpy.context.object; s.data.materials.append(M['lamp']); bpy.ops.object.shade_smooth()
    ball('bulb', (lx + 0.22, ly - 0.14, 1.165), 0.03)
    bpy.ops.object.light_add(type='SPOT', location=(lx + 0.24, ly - 0.16, 1.14)); L = bpy.context.object; L.data.energy = 260; L.data.color = (1.0, 0.74, 0.46); L.data.spot_size = R(95); L.data.spot_blend = 0.6; L.data.shadow_soft_size = 0.04
    c = L.constraints.new('TRACK_TO'); bpy.ops.object.empty_add(location=(0.05, -0.16, 0.74)); c.target = bpy.context.object; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    box('darksteel', (0.6, -0.25, 0.755), (0.05, 0.16, 0.03), (0, 0, R(-20)), 0.006)
    for k in range(5): box('white' if k % 2 else 'paper', (0.62, 0.16, 0.744 + k * 0.003), (0.22, 0.31, 0.002), (0, 0, R(random.uniform(-8, 8))), 0)
    box('ink', (-0.2, 0.22, 0.765), (0.16, 0.2, 0.05), (0, 0, R(-8)), 0.012); box('ink', (-0.25, 0.22, 0.8), (0.05, 0.2, 0.035), (0, 0, R(-8)), 0.014)
    light_area((1.6, -1.6, 1.6), 22, 1.5, (R(60), 0, R(45)), (0.45, 0.6, 1.0)); light_area((0, 0.2, 2.3), 14, 1.2, (0, 0, 0), (1.0, 0.85, 0.7))
    camera((0.14, -0.62, 1.22), (0.08, -0.47, 1.06), (0.03, -0.11, 0.8), (0.025, -0.135, 0.76), 50, 4.0, (0.02, -0.14, 0.745))

if ANIM:
    os.makedirs(OUT, exist_ok=True); t0 = time.time(); n = 0
    for f in range(FROM, ANIM, STEP):
        fp = os.path.join(OUT, f'f{f:05d}.png')
        if os.path.exists(fp): continue
        k = f / max(1, ANIM - 1); k = k * k * (3 - 2 * k) * 0.5 + k * 0.5        # half eased, half linear: it never quite stops
        CAMS['cam'].location = CAMS['a'].lerp(CAMS['b'], k); CAMS['t'].location = CAMS['ta'].lerp(CAMS['tb'], k)
        sc.cycles.seed = f; sc.render.filepath = fp; bpy.ops.render.render(write_still=True); n += 1
        print(f'FRAME {f}/{ANIM} {time.time() - t0:.0f}s', flush=True)
    print(f'RENDER shot={SHOT} frames={n} seconds={time.time() - t0:.1f}'); sys.exit(0)
t0 = time.time(); bpy.ops.render.render(write_still=True)
print(f'RENDER shot={SHOT} samples={SAMPLES} pct={PCT} seconds={time.time() - t0:.1f}')
