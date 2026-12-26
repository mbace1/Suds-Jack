"""pen.py: handwriting. Strokes get the speed of a hand (slow in the bends, fast on the straights), the pen is lifted in small arcs between them,
and the wrist does not go where the pen goes: it follows lazily, so the pen tilts and the hand rocks."""
from bark import *; from film30 import *
class Path:
    def __init__(s, P, ends=(), v=1.25, lift=.045, hop=.13, letter=.10, start=.10):
        """P: strokes [(x, z), ...] in metres on the wall. ends: after which strokes a letter is finished. v: metres a second on a straight"""
        s.t, s.p, s.l, s.k = [0.], [P[0][0]], [lift], [0.]; T_ = start; s.on = []
        for j, q in enumerate(P):
            q = [np.array(a, float) for a in q]; L = [0.]; 
            for a, b in zip(q, q[1:]): L.append(L[-1] + max(1e-6, np.linalg.norm(b - a)))
            n = max(8, int(L[-1] / .006)); u = np.linspace(0, L[-1], n); X = np.stack([np.interp(u, L, [a[k] for a in q]) for k in (0, 1)], 1)
            for _ in range(4): X[1:-1] = (X[:-2] + 2 * X[1:-1] + X[2:]) / 4
            d = np.diff(X, axis=0); a = np.unwrap(np.arctan2(d[:, 1], d[:, 0])); ds = np.linalg.norm(d, axis=1) + 1e-6; w = np.abs(np.gradient(a)) / ds; w = np.convolve(np.pad(w, 3, 'edge'), np.ones(7) / 7, 'valid'); sp = v / (1 + (w / 9.) ** .8); e = u[:-1] / L[-1]; r = min(.35, .05 / L[-1]); sp = sp * np.clip(np.minimum(e / r, (1 - e) / r) + .30, .30, 1); dt = np.cumsum(ds / sp)
            if j: g = hop + .10 * np.linalg.norm(X[0] - np.array(s.p[-1])) + (letter if j in ends else 0); p0, p1 = np.array(s.p[-1]), X[0]; [(s.t.append(T_ + g * m), s.p.append(tuple(p0 + (p1 - p0) * io(m))), s.l.append(lift * (1.15 if j in ends else .75) * math.sin(math.pi * min(1, m)) ** .8), s.k.append(s.k[-1])) for m in np.linspace(.08, 1, 9)]; T_ += g
            else: s.t.append(T_); s.p.append(tuple(X[0])); s.l.append(0.); s.k.append(0.)
            k0 = s.k[-1]; s.on.append((T_, T_ + dt[-1])); [(s.t.append(T_ + dt[m]), s.p.append(tuple(X[m + 1])), s.l.append(0.), s.k.append(k0 + u[m + 1])) for m in range(len(dt))]; T_ += dt[-1]
        s.T = T_; s.L = s.k[-1]; s.t = np.array(s.t); s.p = np.array(s.p); s.l = np.array(s.l); s.k = np.array(s.k) / s.L; s.P = P
        tt = np.arange(-1.5, s.T + 3, 1 / 120); xy = np.stack([np.interp(tt, s.t, s.p[:, i]) for i in (0, 1)], 1); s.tt = tt; s.slow = {}
        for tau in (.07, .16, .45):
            y = xy.copy(); a = 1 - math.exp(-1 / 120 / tau)
            for _ in range(2):
                for i in range(1, len(y)): y[i] = y[i - 1] + a * (y[i] - y[i - 1])
            s.slow[tau] = y
    def fit(s, T_):      # the same hand, faster or slower: finished at time T_
        f = T_ / s.T; s.t = s.t * f; s.tt = s.tt * f; s.on = [(a * f, b * f) for a, b in s.on]; s.T = T_; return s
    def at(s, t): return np.array([np.interp(t, s.t, s.p[:, i]) for i in (0, 1)]), float(np.interp(t, s.t, s.l)), float(np.interp(t, s.t, s.k))
    def lazy(s, t, tau): y = s.slow[tau]; return np.array([np.interp(t, s.tt, y[:, i]) for i in (0, 1)])
    def writing(s, t): return any(a <= t <= b for a, b in s.on)
def strokes(P, x0, z0, s): return [[(x0 + a * s, z0 - b * s) for a, b in q] for q in P]
def rot_to(a, b): a, b = n_(a), n_(b); v = np.cross(a, b); c = a.dot(b); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def bone(k=1.):      # the writing point, along +z, the point at 0
    m = mat('bone', (.80, .70, .52), .38, sss=.2, bumps=(('noise', 14, .3, .006),), vary=.2); O = [cyl(m, (0, 0, 0), (0, 0, .060 * k), .0030 * k, 24, 0, r2=.0125 * k), cyl(m, (0, 0, .060 * k), (0, 0, .40 * k), .0125 * k, 32, .003), torus(.0125 * k, .0028 * k, (0, 0, .37 * k), m)]; e = grp('pen', (0, 0, 0)); [setattr(o, 'parent', e) for o in O]; return e, O
class Hand:
    """the writing hand, large. q 'L' is a right hand seen from behind, which is how we see one that writes on a wall"""
    def __init__(s, T, k=1.6, q='L', tip=.165, d=(.80, .15, .55), n=(.35, .93, -.10), lean=(-.70, .45, .50), arm=(.52, -.30, -.25), arm2=(.55, -.45, -.75)): s.T, s.k, s.q, s.sg = T, k, q, -1 if q == 'L' else 1; s.pen, s.parts = bone(k); Q, u = pen_axis(s.sg); s.tl = Q + u * tip; s.u = u; s.H0 = frame(A3(d[0] * s.sg, d[1], d[2]), A3(n[0] * s.sg, n[1], n[2])); s.H0 = rot_to(s.H0 @ u, A3(*lean)) @ s.H0; s.arm, s.arm2 = A3(*arm), A3(*arm2); T.hide(True, keep=T.part(q))
    def set(s, path, t, wall, press=1., off=(0, 0, 0), jitter=1.):
        p, l, k = path.at(t); z1, z2, z3 = path.lazy(t, .07), path.lazy(t, .16), path.lazy(t, .45); W3 = lambda v, d: A3(v[0], wall(v[0], v[1]) - d, v[1]); off = A3(*off); tip = W3(p, l - .004) + off; base = .25 * p + .30 * z1 + .45 * z2; d = p - base; m = np.linalg.norm(d); base = p - d * min(1, .050 * s.k / max(m, 1e-6)); H0 = s.H0; r = s.k * np.linalg.norm(s.tl); c0 = W3(base, 0) + off - H0 @ s.tl * s.k + A3(0, -l * .55, l * .30); dv = path.lazy(t, .07) - path.lazy(t - .05, .07)
        n = n_(tip - c0); H = rot_to(H0 @ n_(s.tl), n) @ H0; o = tip - n * r; roll = .55 * dv[0] * jitter; c, s_ = math.cos(roll), math.sin(roll); H = np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]) @ H; o = tip - H @ s.tl * s.k; el0 = W3(.35 * z2 + .65 * z3, 0) + off
        el = el0 + s.arm * s.k; sh = el + s.arm2 * s.k; s.T.free_arm(s.q, o, H, el, sh, s.k, .70 + .10 * (0 if l > .004 else 1) + .02 * math.sin(t * 9)); ax = H @ -s.u; s.pen.matrix_world = Matrix.Translation(Vector(tip)) @ Vector(ax).to_track_quat('Z', 'Y').to_matrix().to_4x4(); return tip, l, k
class Crumbs:      # what the point scrapes out of the bark falls down
    def __init__(s, path, wall, n=70, r=.0055, seed=2): rr = random.Random(seed); s.m = mat('crumb', (.62, .33, .13), .9); s.w = wall; s.path = path; s.c = [(a + (b - a) * rr.random(), rr.uniform(-.22, .22), rr.uniform(.10, .42), rr.uniform(-.05, .30), rr.uniform(.5, 1.3) * r) for a, b in path.on for _ in range(max(1, int((b - a) * n / path.T)))]
    def build(s, t):
        for (b, vx, vy, vz, r) in s.c:
            a = t - b
            if 0 < a < 1.1: p = s.path.at(b)[0]; ball(r, (p[0] + vx * a, s.w(p[0], p[1]) - .01 - vy * a, p[1] + vz * a - 2.6 * a * a), s.m, (1, .6, 1.4), seg=8, rot=(a * 9, a * 7, 0))
class Scribe:
    """Toko at the wall, sideways, his face to the pen: he writes with the whole body, on tiptoe for the top, on one knee for the bottom, and walks backwards as the word grows"""
    def __init__(s, T, path, wall, k=.95, y=1.34, dx=.50, zmid=.86, lean=(-.45, .80, .30), tip=.15, turn=-76, yaw=-50, knee=(.80, .22), glance=()):
        s.T, s.p, s.wall, s.k, s.y, s.dx, s.zm, s.turn, s.yaw, s.knee, s.glance = T, path, wall, k, y, dx, zmid, turn, yaw, knee, glance; Q, u = pen_axis(-1); s.tl = Q + u * tip; s.u = u; H = frame(A3(-.70, .35, .45), A3(-.10, .85, -.40)); s.H0 = rot_to(H @ u, A3(*lean)) @ H; s.pen, s.parts = bone(k * 1.25)
    def body(s, t): a = s.p.lazy(t, .45); return a[0] + s.dx * s.k
    def pose(s, t):
        p = s.p; b, l, k = p.at(t); z1, z2, z3 = p.lazy(t, .07), p.lazy(t, .16), p.lazy(t, .45); v = (p.lazy(t, .07) - p.lazy(t - .05, .07)) / .05; tip = A3(b[0], s.wall(b[0], b[1]) - l + .004, b[1]); xb = s.body(t); zz = .5 * z2[1] + .5 * z3[1]; hi = (zz - s.zm) / .36
        c0 = A3(.4 * b[0] + .6 * z2[0], s.wall(b[0], b[1]) - l * .5, .4 * b[1] + .6 * z2[1]) - s.H0 @ s.tl * s.k; H = rot_to(s.H0 @ n_(s.tl), n_(tip - c0)) @ s.H0; o = tip - H @ s.tl * s.k; s.pen.matrix_world = Matrix.Translation(Vector(tip)) @ Vector(H @ -s.u).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        up, dn = max(0, hi), max(0, -hi); kn = io(clamp((s.knee[0] - zz) / s.knee[1])); reach = ((xb - s.dx * s.k) - z1[0]) / .25; P = dict(at=(xb, s.y, 0), turn=RD(s.turn), yaw=RD(s.yaw), crouch=.45 * dn, sq=1 + .055 * min(1.2, up), bend=.05 * math.sin(t * 5.1), hip=.015 * math.sin(t * 5.1), twist=.10, pitch=clamp(.05 + .16 * reach + .06 * dn - .06 * up, -.12, .30), z=.05 * clamp(up) * s.k, mitL=(o, H), cL=.80, eL=(-.35, .10, -.9), wat=(-.2, -.9, .3))
        P['hR'] = mixp((.02, -.05, -.215), (.12, .15 + .03 * v[1], -.10 - .03 * v[1]), clamp(up)); P['dR'] = mixp((-.8, -.3, -.4), (.35, .6, -.4), clamp(up)); P['eR'] = (1, .15, 0); P['cR'] = lerp(.7, .15, clamp(up)); P['tip'] = .6 * clamp(up); P['kn'] = kn
        for g in s.glance: q = io(seg(t, g, g + .14)) * (1 - io(seg(t, g + .50, g + .68))); P['yaw'] += RD(38) * q; P['turn'] += RD(10) * q; P['bend'] += .03 * q      # a look at us
        return P
    def settle(s, P, fe, bob):      # the feet, and the knee on the ground
        kn, tp = P.pop('kn'), P.pop('tip'); fe = feetin(fe, P['turn']); P['z'] = P.get('z', 0) + .020 * bob; [fe.__setitem__(q, (*fe[q][:3], max(fe[q][3], tp))) for q in ('fL', 'fR')]; P.update(fe)
        if kn > 0: P = bl(P, dict(crouch=max(P.get('crouch', 0), KNEEL['crouch']), fL=KNEEL['fL'], fR=KNEEL['fR'], hR=(.06, -.19, -.17), dR=(-.3, -.8, -.4), cR=.35), kn)
        return P
class Feet:
    """feet that stay where they are put until the body has gone too far; then one of them steps"""
    def __init__(s, bx, T_, k=.95, thr=.055, dur=.17, lift=.055, by=lambda t: 0., half=.0):
        s.h = 1 / 60; n = int(T_ / s.h) + 60; F_ = {'L': [bx(0), by(0)], 'R': [bx(0), by(0)]}; mv = {}; s.r = []
        for i in range(n):
            t = i * s.h; x, y = bx(t), by(t); vx, vy = (bx(t + .05) - x) / .05, (by(t + .05) - y) / .05
            for q in list(mv):
                a, p0, p1 = mv[q]; u = (t - a) / dur
                if u >= 1: F_[q] = p1; del mv[q]
                else: e = io(u); F_[q] = [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e]
            if not mv:
                e = {q: math.hypot(F_[q][0] - x, F_[q][1] - y) for q in 'LR'}; q = max(e, key=lambda q: e[q] + (.02 if (q == 'R') == (vx > 0) else 0))
                if e[q] > thr * k: mv[q] = (t, list(F_[q]), [x + vx * dur * 1.3, y + vy * dur * 1.3])
            s.r.append({q: (F_[q][0] - x, F_[q][1] - y, math.sin(math.pi * clamp((t - mv[q][0]) / dur)) if q in mv else 0.) for q in 'LR'})
        s.k, s.lift = k, lift
    def at(s, t, turn=0.):
        r = s.r[int(clamp(round(t / s.h), 0, len(s.r) - 1))]; return {'f' + q: (r[q][0] / s.k, r[q][1] / s.k, s.lift * r[q][2], .35 * r[q][2]) for q in 'LR'} | dict(bob=max(r['L'][2], r['R'][2]))
