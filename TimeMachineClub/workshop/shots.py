"""shots.py <shot> <out.png> [pct] [samples]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toko import *
S, OUT = sys.argv[1], sys.argv[2]; PCT = int(sys.argv[3]) if len(sys.argv) > 3 else 40; SAMP = int(sys.argv[4]) if len(sys.argv) > 4 else 16
if S == 'kolme':
    sc = start(1800, 1300, PCT, SAMP); paper = mat('paper', (.62, .55, .45), .95, bumps=(('noise', 30, .1, .004),)); bpy.ops.mesh.primitive_plane_add(size=30); bpy.context.object.data.materials.append(paper); bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 4.5, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(paper)
    wave = ((.300, -.03, .80), (.330, -.09, 1.00), (.15, -.12, 1)); hip = None
    nukke(armR=wave, at=(-1.02, 0, 0)); savi(at=(0, 0, 0), s=1.10); sukeltaja(at=(1.02, 0, 0), s=1.02, armL=((-.31, -.02, .70), (-.33, -.13, .88), (-.1, -.2, 1)))
    area((-3.0, -4.2, 4.2), (0, 0, .7), 330, 1.8, (1, .93, .84)); area((3.8, -2.4, 2.2), (0, 0, .7), 90, 2.4, (.68, .80, 1)); area((1.5, 3.2, 3.4), (0, 0, 1), 200, 1.4, (1, .86, .70)); world((.55, .56, .60), .30); cam((0, -6.4, 1.15), (0, 0, .735), 72, 4., (0, -.2, 1), portrait=False)
    shoot(OUT)
if S == 'katu':
    from sets import *
    sc = start(1080, 1920, PCT, SAMP); K = katu(lit=(1, 2, 3, 5, 7)); wood = mat('pole', (.72, .46, .20), .55, bumps=(('noise', 16, .4, .006),), vary=.3)
    wp = next(w[4] for w in K['win'] if w[:4] == K['first'][2]); T_ = Vector((-.20, -.30, -.075)); sc_ = .74; h = Vector((.395, -.115, .86)); tip = Vector((wp[0] - .05, wp[1] - .10, wp[2] - .02)); hw = T_ + h * sc_; d = (tip - hw).normalized()
    nukke(at=T_, s=sc_, armR=((.300, -.03, .74), (.352, -.105, .845), tuple(d)), gripR=True, armL=((-.275, .0, .665), (-.262, -.125, .56), (.25, -.6, -.6)))
    a = hw - d * .42; cyl(wood, a, tip, .0165, 24, .003); kn = mat('knob', (.80, .66, .42), .6); ball(.030, tip, kn, seg=32); torus(.016, .006, tip - d * .05, mat('tape', (.5, .1, .06), .7), d.to_track_quat('Z', 'Y').to_euler())
    for y, a_ in ((2.6, .10), (4.4, .16), (6.4, .24), (8.6, .34)): haze(y, 5, 4.2, (.80, .46, .40), a_, .42)
    area((-1.6, -4.6, 2.4), (-.2, -.3, .7), 105, 1.2, (.70, .80, 1)); area((0, 10, 5.0), (0, 0, .6), 420, 3.0, (1, .55, .34)); area((0, -1, 7), (0, 1, 0), 110, 5, (.34, .47, 1)); world((.05, .085, .20), .7); cam((-.78, -5.1, .46), (.13, .4, 1.40), 32, 2.4, (-.2, -.45, .9)); shoot(OUT)
if S == 'tuohi':
    from sets import *
    sc = start(1080, 1920, PCT, SAMP); print('twigs', tuohi()); T_ = Vector((-.62, -.55, 0)); k = .74; W_ = (.345, -.13, .80)
    savi(at=T_, s=k, armR=((.300, -.03, .66), W_, (.2, -.25, .9)), gripR=True); hw = T_ + Vector((W_[0] + .02, W_[1] - .03, W_[2] + .04)) * k; lantern((hw.x + .03, hw.y - .02, hw.z - .30), 1.); lp = (hw.x + .03, hw.y - .02, hw.z - .30 + .13)
    point(lp, 150, (1, .58, .24), .018); area((-3.4, .2, 4.6), (.4, 1.7, 2.7), 105, .5, (.55, .68, 1)); area((-2.4, -3.6, 2.6), (-.5, -.4, .7), 62, .8, (.66, .78, 1)); world((.10, .13, .24), .30); cam((.05, -5.7, .95), (.05, .6, 1.80), 28, 2.8, (.0, .3, 1.)); shoot(OUT)
if S == 'ovi':
    from sets import *
    sc = start(1080, 1920, PCT, SAMP); D = ovi(); snow(170, (D['door'], 1.15)); fl = mat('floor', (.050, .058, .085), .42, bumps=(('noise', 3, .4, .02), ('noise', 40, .3, .003)), vary=.3); bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0)); bpy.context.object.data.materials.append(fl); dk = mat('dk', (.020, .026, .048), .9); bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 4.2, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(dk)
    sukeltaja(at=(.56, -.40, .0), s=.98, armL=((-.300, -.03, .74), (-.345, -.14, .92), (-.15, -.55, .8)))
    gold = area((-.52, 2.6, 1.3), (.15, -.2, .25), 420, 1.0, (1, .62, .24)); point((-.45, 1.75, .8), 30, (1, .70, .34), .2); area((-3.4, -2.2, 5.6), (0, 1.2, 3.4), 520, 1.2, (.66, .78, 1)); area((2.6, -3.8, 2.2), (.5, -.4, .8), 110, 1.2, (.84, .90, 1)); world((.05, .07, .14), .5); cam((.04, -6.3, 1.45), (.0, .8, 2.62), 26, 9., (.45, .2, 1.)); shoot(OUT)
if S == 'liike':      # moving test, 12 pictures a second, each one set by hand: OUT is a folder, PCT SAMP then first last
    from sets import *
    A, B = int(sys.argv[5]), int(sys.argv[6]); ease = lambda x: (lambda c: c * c * (3 - 2 * c))(min(1, max(0, x)))
    for f in range(A, B):
        png = '%s/%03d.png' % (OUT, f)
        if os.path.exists(png): continue
        random.seed(5); sc = start(1080, 1920, PCT, SAMP); g = ease((f - 5) / 26); bow = .16 * ease((f - 33) / 9); up = ease((f - 30) / 8)
        if f > 5: tuohi(grow=g, boil=f, bow=bow)
        else: tuohi(grow=0, boil=f)
        T_ = Vector((-.62, -.55, 0)); k = .74; W_ = (.345, -.13 - .03 * up, .74 + .12 * up); bl = {16: .6, 17: 1., 18: .5, 44: .6, 45: 1., 46: .4}.get(f, 0.); random.seed(5)
        savi(at=T_, s=k, blink=bl, armR=((.300, -.03, .63 + .05 * up), W_, (.2, -.25, .9)), gripR=True); hw = T_ + Vector((W_[0] + .02, W_[1] - .03, W_[2] + .04)) * k; sw = .012 * math.sin(f * .9); lc = (hw.x + .03 + sw, hw.y - .02, hw.z - .30); lantern(lc, 1.); fk = 1 + .10 * math.sin(f * 2.3) + .06 * math.sin(f * 5.1)
        point((lc[0], lc[1], lc[2] + .13), 150 * fk, (1, .58, .24), .018); area((-3.4, .2, 4.6), (.4, 1.7, 2.7), 105, .5, (.55, .68, 1)); area((-2.4, -3.6, 2.6), (-.5, -.4, .7), 62, .8, (.66, .78, 1)); world((.10, .13, .24), .30); cam((.05, -5.7, .95), (.05, .6, 1.80), 28, 2.8, (.0, .3, 1.)); shoot(png)
