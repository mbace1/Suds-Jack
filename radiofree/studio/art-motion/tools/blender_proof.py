"""Blender headless proof (11 Dec): can this machine (4 CPU cores, no GPU) render film frames with bpy?
Our own script, written after reading Leonxlnx/escapement (MIT) for the idea of driving Blender from Python; no code is
copied from it. A small table scene in the register of Not Yet Listed: a cork board, map pins, a paper tag, a desk lamp.
    uv run -q --with bpy python tools/blender_proof.py <out.png> [--engine CYCLES|EEVEE] [--samples N] [--pct P]
Prints the render time in seconds.
"""
import sys, time, math, random
import bpy

args = sys.argv[1:]
OUT = args[0] if args and not args[0].startswith('--') else 'proof.png'
def arg(name, default, cast=str):
    return cast(args[args.index(name) + 1]) if name in args else default
ENGINE = arg('--engine', 'CYCLES'); SAMPLES = arg('--samples', 48, int); PCT = arg('--pct', 100, int)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.render.filepath = OUT; sc.render.image_settings.file_format = 'PNG'
if ENGINE == 'CYCLES':
    bpy.ops.preferences.addon_enable(module='cycles')
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.cycles.use_adaptive_sampling = True
    sc.render.threads_mode = 'AUTO'
else:
    sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = SAMPLES
sc.view_settings.view_transform = 'AgX'


def mat(name, color, rough=0.6, metal=0.0, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit[0], 1); b.inputs['Emission Strength'].default_value = emit[1]
    return m


def cork():
    """procedural cork: noise drives colour and a little bump, so the board is not a flat fill"""
    m = bpy.data.materials.new('cork'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 90; n.inputs['Detail'].default_value = 8
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (0.16, 0.08, 0.03, 1); r.color_ramp.elements[1].color = (0.55, 0.33, 0.16, 1)
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.35
    nt.links.new(n.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    nt.links.new(n.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.9
    return m


def add(prim, mat_, loc, scale=(1, 1, 1), rot=(0, 0, 0), bevel=0.0, **kw):
    getattr(bpy.ops.mesh, 'primitive_' + prim + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(mat_)
    if bevel:
        bv = o.modifiers.new('bevel', 'BEVEL'); bv.width = bevel; bv.segments = 3
    if prim != 'cube':
        bpy.ops.object.shade_smooth()
    return o


random.seed(7)
add('cube', mat('table', (0.05, 0.035, 0.03), 0.35), (0, 0, -0.06), (3, 3, 0.05), bevel=0.01)
add('cube', cork(), (0, 0.1, 0.01), (0.62, 0.86, 0.02), bevel=0.006)
add('cube', mat('frame', (0.12, 0.07, 0.04), 0.5), (0, 0.1, 0.0), (0.66, 0.9, 0.018), bevel=0.01)
paper = mat('paper', (0.86, 0.82, 0.72), 0.8)
brass = mat('brass', (0.83, 0.62, 0.22), 0.22, 1.0); grey = mat('grey', (0.18, 0.19, 0.21), 0.7, 0.3)
red = mat('redglass', (0.75, 0.04, 0.05), 0.08)
for i in range(46):   # a scatter of pins; about one in ten is brass and taller
    x, y = random.uniform(-0.52, 0.52), random.uniform(-0.62, 0.82)
    tall = i % 10 == 0; h = 0.11 if tall else 0.05
    add('cylinder', brass if tall else grey, (x, y, 0.03 + h / 2), (0.004, 0.004, h / 2), vertices=12)
    add('uv_sphere', red if tall else grey, (x, y, 0.03 + h), (0.016,) * 3 if tall else (0.009,) * 3, segments=24, ring_count=12)
add('cube', paper, (0.12, -0.42, 0.045), (0.2, 0.075, 0.002), rot=(0.05, 0, 0.12), bevel=0.001)        # a price tag
add('cube', paper, (-0.22, 0.3, 0.04), (0.16, 0.11, 0.002), rot=(0, 0.03, -0.08), bevel=0.001)        # a note
add('uv_sphere', mat('bulb', (1, 0.8, 0.5), 0.3, 0, ((1, 0.62, 0.3), 30)), (-0.75, 0.95, 0.55), (0.05,) * 3, segments=24, ring_count=12)

bpy.ops.object.light_add(type='AREA', location=(-0.9, 1.0, 0.9)); L = bpy.context.object
L.data.energy = 70; L.data.size = 0.5; L.data.color = (1, 0.78, 0.55); L.rotation_euler = (math.radians(-48), math.radians(-38), 0)
bpy.ops.object.light_add(type='AREA', location=(1.2, -1.0, 1.0)); F = bpy.context.object
F.data.energy = 12; F.data.size = 2.0; F.data.color = (0.5, 0.65, 1.0); F.rotation_euler = (math.radians(40), math.radians(45), 0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.004, 0.005, 0.01, 1)

bpy.ops.object.empty_add(location=(0.1, -0.3, 0.05)); tgt = bpy.context.object
bpy.ops.object.camera_add(location=(0.55, -1.75, 0.72)); cam = bpy.context.object; sc.camera = cam
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
cam.data.lens = 50; cam.data.sensor_fit = 'VERTICAL'
cam.data.dof.use_dof = True; cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = 1.8

t0 = time.time(); bpy.ops.render.render(write_still=True)
print(f'RENDER {ENGINE} samples={SAMPLES} pct={PCT} seconds={time.time() - t0:.1f}')
