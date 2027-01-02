"""engine.py: puppet shots the way a puppet film is shot. The set is photographed once (a plate), then only the part of the picture where something moves
is photographed again for every new pose, and laid on the plate with a soft edge. 12 pictures a second; a pose used twice is rendered once."""
import json, hashlib
from sets import *
from PIL import Image, ImageDraw, ImageFilter
from bpy_extras.object_utils import world_to_camera_view as w2c
class Shot:
    def __init__(s, out, pct, samp, plate_samp=None, bounces=4):
        s.out, s.pct, s.samp, s.ps = out, pct, samp, plate_samp or samp * 2; os.makedirs(out + '/crop', exist_ok=True); s.mem = {}; sc = bpy.context.scene; sc.render.use_persistent_data = True; sc.cycles.max_bounces = bounces; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 4
        s.W, s.H = 1080 * pct // 100, 1920 * pct // 100; s.n = 0
    def _shoot(s, path, box_=None, samp=8):
        r = bpy.context.scene.render; bpy.context.scene.cycles.samples = samp; r.use_border = r.use_crop_to_border = bool(box_)
        if box_: r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = box_
        r.filepath = path; bpy.ops.render.render(write_still=True)
    def plate(s, key='a'):
        p = '%s/plate_%s.png' % (s.out, key)
        if not os.path.exists(p): s._shoot(p, None, s.ps)
        return p
    def region(s, objs, pad=.05, ground=None, lamp=None, wall=1.80):
        sc = bpy.context.scene; bpy.context.view_layer.update(); X, Y = [], []
        for o in objs:
            if o.type not in ('MESH',): continue
            for c in o.bound_box:
                v = o.matrix_world @ Vector(c)
                for q in ([v] if ground is None else [v, Vector((v.x + ground[0], v.y + ground[1], ground[2]))]): u = w2c(sc, sc.camera, q); X.append(u.x); Y.append(u.y)
                if lamp and v.y > lamp[1] + .08:      # where its shadow falls on the wall
                    t = (wall - lamp[1]) / (v.y - lamp[1]); q = Vector(lamp) + (v - Vector(lamp)) * t; q.z = max(0, q.z); u = w2c(sc, sc.camera, q); X.append(min(1, max(0, u.x))); Y.append(min(1, max(0, u.y)))
        if not X: return 0., 0., 0., 0.
        f = lambda v, n, up: min(1., max(0., (math.ceil if up else math.floor)(v * n) / n)); return f(min(X) - pad, s.W, 0), f(max(X) + pad, s.W, 1), f(min(Y) - pad * .6, s.H, 0), f(max(Y) + pad * .6, s.H, 1)
    def clear(s, objs):
        for o in objs:
            try: d = o.data
            except ReferenceError: continue
            bpy.data.objects.remove(o, do_unlink=True)
            if isinstance(d, bpy.types.Mesh) and d.users == 0: bpy.data.meshes.remove(d)
        for n in s.mem.pop('mats' if objs is s.mem.get('objs') else 'fm', []):
            m = bpy.data.materials.get(n)
            if m and m.users == 0: bpy.data.materials.remove(m)
    def still(s, fn, params):      # what stands still for a while belongs to the plate: gives back the plate's name
        k = 's' + hashlib.md5(json.dumps(params, sort_keys=True, default=str).encode()).hexdigest()[:10]
        if s.mem.get('still') != k:
            s.clear(s.mem.get('objs', [])); before = set(bpy.data.objects); mb = {m.name for m in bpy.data.materials}; random.seed(5); fn(**params); s.mem = dict(still=k, objs=[o for o in bpy.data.objects if o not in before], mats=[m.name for m in bpy.data.materials if m.name not in mb])
        return k
    def only(s, i, plate): Image.open(s.plate(plate)).convert('RGB').save('%s/%03d.jpg' % (s.out, i), quality=92); print('frame', i, plate, flush=True)
    def frame(s, i, build, params, plate='a', pad=.05, ground=None, feather=14, lamp=None):
        """build(**params) puts the moving things in the set; they are taken out again afterwards"""
        k = hashlib.md5(json.dumps([params, plate], sort_keys=True, default=str).encode()).hexdigest()[:12]; f = '%s/crop/%s.png' % (s.out, k); dst = '%s/%03d.jpg' % (s.out, i)
        if os.path.exists(dst): return
        P = s.plate(plate)
        if not os.path.exists(f):
            before = set(bpy.data.objects); mb = {m.name for m in bpy.data.materials}; random.seed(5); build(**params); s.mem['fm'] = [m.name for m in bpy.data.materials if m.name not in mb]; new = [o for o in bpy.data.objects if o not in before]; bx = s.region(new, pad, ground, lamp)
            if (bx[1] - bx[0]) * s.W < 40 or (bx[3] - bx[2]) * s.H < 40: bx = (0., max(40 / s.W, .06), 0., max(40 / s.H, .04))      # nothing of it in the picture: a small corner of the plate
            s._shoot(f, bx, s.samp); json.dump(bx, open(f[:-4] + '.json', 'w'))
            s.clear(new)
        bx = json.load(open(f[:-4] + '.json')); im = Image.open(P).convert('RGB'); c = Image.open(f).convert('RGB'); x, y = round(bx[0] * s.W), round((1 - bx[3]) * s.H); m = Image.new('L', c.size, 0); e = lambda at, lim: 0 if at <= 0 or at >= lim else feather
        d = ImageDraw.Draw(m); d.rectangle((0 if x <= 0 else feather, 0 if y <= 0 else feather, c.width - (1 if x + c.width >= s.W else feather), c.height - (1 if y + c.height >= s.H else feather)), fill=255); m = m.filter(ImageFilter.GaussianBlur(feather / 2.4)); im.paste(c, (x, y), m); im.save(dst, quality=92); s.n += 1; print('frame', i, k, flush=True)
def switch(on):      # which of the switchable windows are lit
    for k, (a, b) in SWITCH.items():
        for o in a: o.hide_render = k not in on
        for o in b: o.hide_render = k in on
def ease(x): c = min(1, max(0, x)); return c * c * (3 - 2 * c)
