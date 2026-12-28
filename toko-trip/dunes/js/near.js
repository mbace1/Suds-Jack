// WHAT IS WITHIN REACH: a rug with the sand coming in over its edges, a cloth on
// four poles, cushions, tea on a brass tray, a lantern, and a fire in a ring of
// stones.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, S, lightAt, air, skyAt, noise, uFlame, uFire } from './light.js?v=1';
import { board, boulder, kind } from '../../cove/js/solid.js?v=3';
import { tint, tube, lathe, merge } from '../../place/make.js?v=2';
const { attribute, varying, vertexColor, uv, positionGeometry, positionLocal, positionWorld, normalWorldGeometry, cameraPosition, vec2, vec3, float, mix, smoothstep, max, min, abs, dot, normalize, length, sin, cos, fract, floor, reflect, exp, step, fwidth, select, Fn } = THREE.TSL;
const { rng, RUG, TENT, FIRE, LAMP, TRAY, POLES } = F, V = (x, y, z) => new THREE.Vector3(x, y, z);

// aKind: 0 plain, 1 wood, 2 stone, 3 cloth, 4 brass, 5 glass with tea in it, 6 embers
function hard() {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), P = positionWorld;
  m.colorNode = Fn(() => {
    const base = vertexColor().rgb.toVar(), k = varying(attribute('aKind', 'float')), is = n => smoothstep(0.5, 0.1, abs(k.sub(n))), N0 = normalize(normalWorldGeometry).toVar(), VV = normalize(cameraPosition.sub(P)).toVar(), N = select(dot(N0, VV).lessThan(0), N0.negate(), N0).toVar(), g = uv();
    const f1 = noise(vec2(g.x.mul(0.42), g.y.mul(7.5))).toVar(), f2 = noise(vec2(g.x.mul(1.3).add(0.4), g.y.mul(26))).toVar(), wood = is(1).toVar(), stone = is(2).toVar(), cloth = is(3).toVar(), brass = is(4).toVar(), glass = is(5), ember = is(6);
    const a = noise(P.xz.add(P.y.mul(0.7)).div(0.31)).toVar(), b = noise(P.zy.add(P.x.mul(0.4)).div(0.12)).toVar(), weave = noise(P.xz.add(P.y).div(0.16)).r;
    const col = base.mul(mix(float(1), f1.r.mul(0.5).add(f2.r.mul(0.4)).add(0.56), wood)).mul(mix(float(1), a.r.mul(0.35).add(b.r.mul(0.25)).add(0.70), stone)).mul(mix(float(1), weave.mul(0.5).add(0.75), cloth)).toVar();
    const bump = a.ba.sub(0.5).mul(0.45).add(b.ba.sub(0.5).mul(0.30)).mul(stone).add(vec2(f1.a, f2.a).sub(0.5).mul(0.22).mul(wood)).add(b.ba.sub(0.5).mul(0.05).mul(brass)), T = normalize(N.yzx.cross(N)); N.assign(normalize(N.add(T.mul(bump.x)).add(N.cross(T).mul(bump.y))));
    const low = smoothstep(-0.02, 0.10, P.y).mul(0.45).add(0.55), E = lightAt(P, N, { open: low });
    const c = uFire.sub(P).toVar(), R = reflect(VV.negate(), N).toVar(), fireSpec = max(dot(R, normalize(c)), 0).pow(24).mul(C.fire).mul(uFlame).div(dot(c, c).add(0.5)), sunSpec = max(dot(R, S), 0).pow(60).mul(C.sun);
    const mirror = mix(col.mul(C.low.mul(0.8)), mix(skyAt(vec3(R.x, abs(R.y), R.z)), vec3(dot(skyAt(vec3(R.x, abs(R.y), R.z)), vec3(0.34))), 0.72), smoothstep(-0.15, 0.25, R.y)).mul(base).mul(1.9).add(fireSpec.mul(base).mul(3)).add(sunSpec.mul(base).mul(0.8));
    const out = mix(col.mul(E), mirror, brass).toVar(); out.assign(mix(out, base.mul(C.sun.mul(0.24).add(C.sky.mul(0.7)).add(C.fire.mul(uFlame).mul(0.05))).add(skyAt(vec3(R.x, abs(R.y), R.z)).mul(0.10)).add(fireSpec), glass));
    const breath = noise(P.xz.mul(1.7).add(vec2(F.uTime.mul(0.03), F.uTime.mul(-0.02)))).r; out.addAssign(vec3(2.6, 0.62, 0.075).mul(smoothstep(0.32, 0.75, breath.mul(0.6).add(b.r.mul(0.5)))).mul(uFlame).mul(ember).mul(mix(float(0.55), float(1), F.LOOK.u)));
    return air(out, P);
  })();
  return m;
}

// ---- the rug --------------------------------------------------------------------------------------------
// Drawn thread by thread: a madder field with a lattice of stepped diamonds, two
// guards and an indigo border. Nobody's in particular.
function rug() {
  const w = RUG.x1 - RUG.x0, d = RUG.z1 - RUG.z0, g = new THREE.PlaneGeometry(w, d, 60, 44).rotateX(-Math.PI / 2), p = g.attributes.position; g.translate((RUG.x0 + RUG.x1) / 2, 0, (RUG.z0 + RUG.z1) / 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.min(x - RUG.x0, RUG.x1 - x, z - RUG.z0, RUG.z1 - z); p.setY(i, 0.010 + 0.007 * Math.sin(x * 3.1 + z * 2) * Math.sin(z * 4.3) * F.smooth(0.1, 0.5, e) + (F.n3(x * 4, 0, z * 4, 7) - 0.4) * 0.022 * F.smooth(0.35, 0, e)); } g.computeVertexNormals();
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), P = positionWorld, q = vec2(P.x, P.z.sub((RUG.z0 + RUG.z1) / 2));
  m.colorNode = Fn(() => {
    const T = 0.0075, px = fwidth(q).toVar(), near = smoothstep(T * 0.62, T * 0.18, max(px.x, px.y)).toVar(), c = q.div(T).floor().add(0.5).mul(T).toVar(), at = mix(q, c, near).toVar(), wob = noise(at.div(1.7)).r.sub(0.5).mul(0.02);
    const e = min(float(w / 2).sub(abs(at.x)), float(d / 2).sub(abs(at.y))).add(wob).toVar(), aa = max(px.x, px.y).mul(0.7).add(0.0006).toVar(), over = (x, edge) => smoothstep(edge.sub(aa), edge.add(aa), x);
    const RED = vec3(0.185, 0.030, 0.022), INK = vec3(0.030, 0.036, 0.090), CREAM = vec3(0.430, 0.330, 0.215), RUST = vec3(0.290, 0.105, 0.040);
    // the lattice
    const L = vec2(0.315, 0.27), id = floor(at.div(L)), o = abs(fract(at.div(L)).sub(0.5)).mul(2).toVar(), r = o.x.add(o.y).toVar(), odd = fract(id.x.add(id.y).mul(0.5)).mul(2), ring = (a, b) => over(r, float(a)).mul(over(r, float(b)).oneMinus());
    const f = mix(RED, INK, ring(0.93, 1.07)).toVar(); f.assign(mix(f, CREAM, ring(0.985, 1.015).add(ring(0.60, 0.66)).min(1))); f.assign(mix(f, mix(INK, RUST, odd), over(r, float(0.42)).oneMinus())); f.assign(mix(f, CREAM, over(r, float(0.16)).oneMinus())); const cor = abs(o.sub(1)); f.assign(mix(f, RUST, over(cor.x.add(cor.y), float(0.30)).oneMinus()));
    // the border: teeth, a line, a running row of triangles
    const run = select(float(w / 2).sub(abs(at.x)).lessThan(float(d / 2).sub(abs(at.y))), at.y, at.x).toVar(), tri = abs(fract(run.div(0.115)).sub(0.5)).mul(2);
    const inB = over(e, float(0.235)).oneMinus(), bd = mix(INK, RUST, over(tri, e.sub(0.075).div(0.13)).mul(over(e, float(0.075))).mul(over(e, float(0.205)).oneMinus())).toVar(); bd.assign(mix(bd, CREAM, over(e, float(0.215)).add(over(e, float(0.066)).mul(over(e, float(0.078)).oneMinus())).min(1))); f.assign(mix(f, bd, inB)); f.assign(mix(f, RED.mul(0.8), over(e, float(0.036)).oneMinus()));
    const worn = noise(P.xz.div(1.3).add(0.3)).toVar(), thread = sin(q.x.div(T).mul(6.2832)).mul(0.5).add(0.5).mul(sin(q.y.div(T).mul(6.2832)).mul(0.25).add(0.75)); f.mulAssign(worn.r.mul(0.5).add(0.76)); f.assign(mix(f, vec3(dot(f, vec3(0.33))).mul(vec3(1.2, 0.95, 0.75)), worn.g.mul(0.30))); f.mulAssign(mix(float(0.84), thread.mul(0.26).add(0.72), near));
    // sand blown in over the edge, and trodden in
    const dust = noise(P.xz.div(0.62)).toVar(), sandy = smoothstep(0.075, -0.01, e.sub(dust.r.mul(0.35).add(noise(P.xz.div(2.3).add(0.6)).r.mul(0.65)).sub(0.40).mul(0.22))).add(smoothstep(0.58, 0.90, dust.g.mul(0.6).add(worn.g.mul(0.4))).mul(0.30)).min(1); f.assign(mix(f, vec3(0.640, 0.375, 0.205).mul(dust.r.mul(0.2).add(0.88)), sandy));
    let kiss = float(1); for (const [x, z, r0] of [[TRAY.x, TRAY.z, 0.27], [LAMP.x, LAMP.z, 0.085]]) kiss = kiss.mul(smoothstep(r0 * 0.6, r0 * 1.8, length(P.xz.sub(vec2(x, z)))).mul(0.42).add(0.58));
    const N = normalize(normalWorldGeometry.add(vec3(dust.b.sub(0.5), 0, dust.a.sub(0.5)).mul(sandy).mul(0.25)).add(vec3(cos(q.x.div(T).mul(6.2832)).mul(0.16).mul(near), 0, 0)));
    return air(f.mul(lightAt(P, N, { open: kiss.mul(0.86) })), P);
  })();
  const mesh = new THREE.Mesh(g, m); mesh.name = 'the rug'; return mesh;
}

// ---- the cloth over you ----------------------------------------------------------------------------------
function awning() {
  const X = TENT.x + 0.35, z0 = TENT.z0 - 0.5, z1 = TENT.z1 + 0.35, nx = 44, nz = 34, P = [], Q = [], I = [], B = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const a = i / nx * 2 - 1, b = j / nz, x = a * X, z = z0 + (z1 - z0) * b, k = (z - TENT.z0) / (TENT.z1 - TENT.z0), inX = Math.min(1, Math.abs(x) / TENT.x), kk = Math.min(1, Math.max(0, k)); let y = TENT.y0 + (TENT.y1 - TENT.y0) * kk;
    const sag = (1 - inX * inX) * 0.17 + 4 * kk * (1 - kk) * 0.13 * (0.4 + 0.6 * (1 - inX)); y -= sag; if (k < 0) y -= 0.50 * (-k * 3) ** 2 * 0.62 + 0.02 * Math.sin(x * 9); if (k > 1) y -= (k - 1) * 1.7; if (Math.abs(x) > TENT.x) y -= (Math.abs(x) - TENT.x) * 0.8;
    P.push(x, y + 0.012 * Math.sin(x * 5 + z * 3) * (1 - inX), z); Q.push(x, (z - z0)); B.push(Math.min(1, sag * 3.6 + Math.max(0, -k) * 3 + Math.max(0, k - 1) * 2)); if (i && j) { const e = j * (nx + 1) + i, f = e - nx - 1; I.push(f - 1, e - 1, f, f, e - 1, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aGive', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), give = attribute('aGive', 'float'), G = positionGeometry, t = F.uTime, w = F.gustNode(G.xz).toVar(), ph = G.x.mul(F.WIND.x).add(G.z.mul(F.WIND.z)).mul(3.4).sub(t.mul(7.5));
  m.positionNode = G.add(vec3(F.WIND.x * 0.05, 1, F.WIND.z * 0.05).mul(sin(ph).mul(0.045).add(sin(ph.mul(2.1).add(G.z.mul(4))).mul(0.018)).add(0.075)).mul(w.sub(0.10).max(0)).mul(give).mul(1.5));
  m.colorNode = Fn(() => {
    const P = positionWorld, q = uv(), N0 = normalize(varying(attribute('normal', 'vec3'))), VV = normalize(cameraPosition.sub(P)), N = select(dot(N0, VV).lessThan(0), N0.negate(), N0), px = max(fwidth(q.x), 0.0005), n = noise(q.div(2.3)).toVar(), wv = noise(vec2(q.x.mul(11), q.y.mul(1.4))).r.toVar(), rib = sin(q.x.mul(6.2832 / 0.009)).mul(0.5).add(0.5).mul(smoothstep(0.0045, 0.0015, px)).toVar();
    const s = abs(fract(q.x.div(0.62)).sub(0.5)).mul(0.62).toVar(), band = (a, b) => smoothstep(float(a).sub(px), float(a).add(px), s).mul(smoothstep(float(b).sub(px), float(b).add(px), s).oneMinus());
    const col = mix(vec3(0.400, 0.315, 0.215), vec3(0.052, 0.038, 0.036), band(-1, 0.105)).toVar(); col.assign(mix(col, vec3(0.33, 0.066, 0.030), band(0.135, 0.158).add(band(0.175, 0.182)).min(1))); col.mulAssign(n.r.mul(0.26).add(0.85).mul(wv.mul(0.16).add(0.92)).mul(rib.mul(0.16).add(0.92)));
    // folds, and the light that comes through
    const fold = noise(vec2(q.x.div(0.9), q.y.div(3.1))).ba.sub(0.5).mul(0.24), Nn = normalize(N.add(vec3(fold.x, 0, fold.y)));
    return air(col.mul(lightAt(P, Nn, { thin: 0.26, wrap: 0.25, open: float(0.9) }).add(C.warm.mul(0.10))), P);
  })();
  const mesh = new THREE.Mesh(g, m); mesh.name = 'the awning'; return mesh;
}

function things() {
  const r = rng(31), L = [], put = (g, x, y, z, ry = 0, rz = 0, rx = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); L.push(g); return g; };
  const pole = [0.235, 0.145, 0.080], rope = [0.34, 0.25, 0.15];
  for (const [x, z, y] of POLES) { const lean = Math.sign(x) * 0.05, fz = z < 0 ? -0.05 : 0.05, gy = F.groundHeight(x, z); L.push(tube([V(x - lean, gy - 0.2, z - fz), V(x - lean * 0.6, y * 0.4, z - fz * 0.5), V(x, y * 0.75, z), V(x, y + 0.10, z)], t => 0.031 - 0.007 * t, 9, pole));
    // a guy rope out to a peg
    const px = x + Math.sign(x) * 1.05, pz = z + Math.sign(fz) * 0.95, py = F.groundHeight(px, pz); L.push(tube([V(x, y + 0.03, z), V((x + px) / 2, (y + py) / 2 - 0.05, (z + pz) / 2), V(px, py + 0.02, pz)], () => 0.0062, 5, rope, 3)); L.push(tube([V(px + Math.sign(x) * 0.03, py + 0.07, pz), V(px - Math.sign(x) * 0.02, py - 0.12, pz)], t => 0.014 * (1 - 0.6 * t), 6, pole)); L.push(tube([V(x, y - 0.03, z), V(x + 0.035, y, z), V(x, y + 0.03, z), V(x - 0.035, y, z), V(x, y - 0.03, z)], () => 0.009, 5, rope, 3)); }
  // cushions: a square that has been sat on
  const cushion = (x, z, y, s, h, turn, c, c2) => { const g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position, K = new Float32Array(p.count * 3), sq = v => Math.sign(v) * Math.pow(Math.abs(v), 0.42); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), l = Math.hypot(a, d) || 1, X = sq(a / l) * Math.min(1, l * 1.02), Z = sq(d / l) * Math.min(1, l * 1.02), e = Math.max(Math.abs(X), Math.abs(Z)); p.setXYZ(i, X * s, b * h * (0.32 + 0.68 * (1 - e ** 4)) - 0.10 * h * Math.exp(-(X * X + Z * Z) * 5) * (b > 0 ? 1 : 0), Z * s); const q = Math.abs(b) < 0.10 ? c2 : c; K.set(q, i * 3); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); kind(g, 3); put(g, x, y, z, turn); };
  cushion(-1.28, 0.56, 0.115, 0.29, 0.125, 0.3, [0.34, 0.085, 0.028], [0.52, 0.36, 0.19]); cushion(-1.17, 0.93, 0.115, 0.25, 0.12, -0.2, [0.045, 0.058, 0.130], [0.50, 0.40, 0.25]); cushion(1.24, 0.72, 0.115, 0.28, 0.125, 0.9, [0.42, 0.24, 0.075], [0.20, 0.036, 0.022]);
  // the tray on its folding legs
  const T = TRAY, B = [0.92, 0.60, 0.24], hy = T.y; put(lathe([[0, hy], [0.232, hy + 0.001], [0.246, hy + 0.016], [0.252, hy + 0.017], [0.254, hy + 0.012], [0.236, hy - 0.006], [0, hy - 0.007]], 48, B, 4), T.x, 0, T.z); put(lathe([[0.150, hy + 0.0025], [0.152, hy + 0.005], [0.158, hy + 0.0025]], 48, B, 4), T.x, 0, T.z);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, b = a + 2.7; L.push(tube([V(T.x + Math.cos(a) * 0.19, hy - 0.01, T.z + Math.sin(a) * 0.19), V(T.x + Math.cos(b) * 0.262, 0.012, T.z + Math.sin(b) * 0.262)], () => 0.0115, 8, [0.150, 0.078, 0.040])); }
  // the pot: a high lid, a long spout, tea poured from up here
  { const x = T.x + 0.06, z = T.z + 0.03, y = hy + 0.002; put(lathe([[0, 0], [0.044, 0], [0.047, 0.008], [0.040, 0.014], [0.060, 0.040], [0.066, 0.066], [0.058, 0.094], [0.036, 0.116], [0.033, 0.126], [0.038, 0.130], [0.034, 0.140], [0.018, 0.166], [0.006, 0.182], [0.009, 0.190], [0.008, 0.198], [0, 0.203]], 30, B, 4), x, y, z);
    L.push(tube([V(x - 0.052, y + 0.050, z + 0.01), V(x - 0.092, y + 0.066, z + 0.016), V(x - 0.108, y + 0.110, z + 0.02), V(x - 0.138, y + 0.140, z + 0.024)], t => 0.0135 - 0.0075 * t, 10, B, 4)); L.push(tube(Array.from({ length: 9 }, (_, i) => { const a = -1.15 + i / 8 * 2.5; return V(x + 0.040 + 0.062 * Math.cos(a), y + 0.082 + 0.048 * Math.sin(a), z - 0.008); }), () => 0.0052, 7, B, 4)); }
  for (const [x, z] of [[-0.13, 0.075], [-0.055, 0.155], [-0.16, -0.045]]) { put(lathe([[0, 0.004], [0.0205, 0.004], [0.0225, 0.046], [0.0205, 0.047], [0, 0.047]], 18, [0.46, 0.165, 0.020], 5), T.x + x, hy + 0.002, T.z + z); put(lathe([[0.0225, 0.046], [0.0245, 0.068], [0.0235, 0.068], [0.0218, 0.047]], 18, [0.30, 0.27, 0.22], 5), T.x + x, hy + 0.002, T.z + z); }
  // the lantern: brass, pierced; what comes through is lit in its own mesh
  { const { x, z } = LAMP; put(lathe([[0, 0], [0.070, 0], [0.074, 0.010], [0.060, 0.020], [0.056, 0.030]], 26, B, 4), x, 0.012, z); put(lathe([[0.060, 0.182], [0.068, 0.190], [0.048, 0.214], [0.022, 0.240], [0.012, 0.262], [0.016, 0.270], [0, 0.276]], 26, B, 4), x, 0.012, z); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; L.push(tube([V(x + Math.cos(a) * 0.057, 0.04, z + Math.sin(a) * 0.057), V(x + Math.cos(a) * 0.059, 0.198, z + Math.sin(a) * 0.059)], () => 0.0035, 5, B, 4)); } L.push(tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.2832; return V(x + 0.030 * Math.cos(a), 0.312 + 0.030 * Math.sin(a), z); }), () => 0.0032, 6, B, 4)); }
  // the fire: stones, ash, three logs leaning in
  { const { x, z } = FIRE, gy = F.groundHeight(x, z); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.2832 + r() * 0.2, s = 0.070 + 0.040 * r(), d = 0.355 + r() * 0.03, g = kind(boulder(s, 700 + i, 2, { sy: 0.78 }), 2), c = 0.10 + 0.05 * r(); put(tint(g, [c * 1.15, c * 0.95, c * 0.82]), x + Math.cos(a) * d, gy + s * 0.34, z + Math.sin(a) * d, r() * 6); }
    const ash = new THREE.CircleGeometry(0.33, 28).rotateX(-Math.PI / 2); put(tint(kind(ash, 0), [0.050, 0.044, 0.042]), x, gy + 0.020, z);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + 0.5, e = 0.25; L.push(tube([V(x + Math.cos(a) * e, gy + 0.035, z + Math.sin(a) * e), V(x + Math.cos(a + 0.2) * 0.13, gy + 0.085, z + Math.sin(a + 0.2) * 0.13), V(x - Math.cos(a) * 0.045, gy + 0.150 + 0.012 * i, z - Math.sin(a) * 0.045)], t => 0.034 - 0.008 * t, 9, i % 2 ? [0.028, 0.021, 0.018] : [0.075, 0.046, 0.030], i % 2 ? 6 : 1)); }
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 0.16 * Math.sqrt(r()), s = 0.016 + 0.020 * r(); put(tint(kind(boulder(s, 760 + i, 1), 6), [0.02, 0.014, 0.012]), x + Math.cos(a) * d, gy + 0.03 + r() * 0.02, z + Math.sin(a) * d); }
    // more wood for later
    for (let i = 0; i < 6; i++) L.push(tube([V(x + 0.80 + 0.075 * (i % 3) - (i > 2 ? 0.035 : 0), F.groundHeight(x + 0.9, z) + 0.032 + (i > 2 ? 0.06 : 0), z + 0.02 - 0.24 + r() * 0.05), V(x + 0.84 + 0.075 * (i % 3) + r() * 0.03, F.groundHeight(x + 0.9, z) + 0.034 + (i > 2 ? 0.06 : 0), z + 0.26 + r() * 0.06)], t => 0.030 + 0.006 * Math.sin(t * 9 + i), 8, [0.16 + 0.05 * r(), 0.105, 0.066])); }
  // fringe, and a blanket folded over
  for (const z of [RUG.z0, RUG.z1]) for (let x = RUG.x0 + 0.02; x < RUG.x1; x += 0.034) { const s = Math.sign(z - 0.04), l = 0.060 + 0.03 * r(), k = (r() - 0.5) * 0.05, y = F.groundHeight(x, z) + 0.018; L.push(tube([V(x, y + 0.004, z - s * 0.012), V(x + k * 0.3, y + 0.006, z + s * l * 0.5), V(x + k, F.groundHeight(x, z + s * l) + 0.013, z + s * l)], t => 0.0052 + 0.0016 * t, 4, [0.66, 0.50, 0.33], 3)); }
  return merge(L);
}

// ---- what burns -----------------------------------------------------------------------------------------------
function flames() {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), q = uv(), t = F.uTime;
  m.colorNode = Fn(() => { const x = q.x.sub(0.5).mul(2), y = q.y, n = noise(vec2(x.mul(0.10).add(0.3), y.mul(0.16).sub(t.mul(0.34)))).toVar(), k = noise(vec2(x.mul(0.27).add(0.1), y.mul(0.30).sub(t.mul(0.62)))).toVar();
    const lean = x.add(n.b.sub(0.5).mul(1.1).mul(y)).add(n.r.sub(0.5).mul(0.9).mul(y)).toVar(), w = y.oneMinus().max(0).pow(0.75).mul(smoothstep(-0.06, 0.16, y)).mul(0.62), tongue = n.r.mul(0.55).add(k.r.mul(0.55)).sub(y.mul(0.62)).sub(0.10);
    const heat = smoothstep(w, w.mul(0.10), abs(lean)).mul(smoothstep(0.0, 0.34, tongue)).toVar(); return mix(vec3(1.9, 0.34, 0.035), vec3(3.4, 1.75, 0.45), smoothstep(0.35, 0.95, heat)).mul(heat).mul(smoothstep(1, 0.75, y)).mul(uFlame).mul(mix(float(0.62), float(1), F.LOOK.u)); })();
  const f = new THREE.Mesh(g, m); f.name = 'the flames'; f.renderOrder = 5; f.position.set(FIRE.x, F.groundHeight(FIRE.x, FIRE.z) + 0.04, FIRE.z); return f;
}
function sparks(n) {
  const r = rng(4), at = [], b = [], I = []; for (let i = 0; i < n; i++) { const s = [r(), r(), r(), r()]; for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(...c, 0); b.push(...s); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(b, 4)); g.setIndex(I);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), s = attribute('aSeed', 'vec4'), t = F.uTime, life = s.x.mul(2.2).add(2.0), k = fract(t.div(life).add(s.y)).toVar(), on = step(s.z, F.gustNode(vec2(FIRE.x, FIRE.z)).mul(F.LOOK.u.mul(0.6).add(0.3)).add(F.LOOK.u.mul(0.16).add(0.05))), a = k.mul(life), rise = a.mul(0.85).add(k.mul(k).mul(1.4)), sway = sin(a.mul(3.1).add(s.w.mul(30))).mul(0.10).mul(k).add(sin(a.mul(5.7).add(s.x.mul(40))).mul(0.045));
  const c = vec3(FIRE.x, 0.22, FIRE.z).add(vec3(s.z.sub(0.5).mul(0.24).add(sway).add(k.mul(k).mul(1.1 * F.WIND.x)), rise, s.w.sub(0.5).mul(0.24).add(sway.mul(0.7)).add(k.mul(k).mul(1.1 * F.WIND.z)))).toVar(), view = normalize(cameraPosition.sub(c)), side = normalize(vec3(view.z, 0, view.x.negate())), size = float(0.0042).mul(k.oneMinus().mul(0.7).add(0.4)).max(length(cameraPosition.sub(c)).mul(0.0009)).mul(on);
  m.positionNode = c.add(side.mul(positionGeometry.x).add(vec3(0, 1, 0).mul(positionGeometry.y)).mul(size)); m.colorNode = vec3(3.6, 1.15, 0.16).mul(varying(k.oneMinus().mul(k.oneMinus()).mul(sin(a.mul(23).add(s.w.mul(9))).mul(0.3).add(0.8)))).mul(uFlame);
  const o = new THREE.Mesh(g, m); o.name = 'sparks'; o.frustumCulled = false; o.renderOrder = 6; return o;
}
function glow() {
  const g = new THREE.CylinderGeometry(0.0545, 0.0545, 0.158, 30, 1, true), m = new THREE.MeshBasicNodeMaterial({ fog: false }), q = uv(), a = q.x.mul(18), b = q.y.mul(6.2), cellA = abs(fract(vec2(a.add(floor(b).mul(0.5)), b)).sub(0.5)).mul(2).toVar(), hole = smoothstep(0.70, 0.56, length(cellA)), P = positionWorld;
  m.colorNode = air(mix(vec3(0.35, 0.22, 0.085).mul(lightAt(P, normalize(normalWorldGeometry), {})), mix(vec3(0.42, 0.17, 0.045), vec3(4.4, 2.0, 0.52), F.LOOK.u.mul(0.85).add(0.15)).mul(uFlame).mul(smoothstep(0.0, 0.5, q.y.oneMinus()).mul(0.6).add(0.4)), hole), P);
  const o = new THREE.Mesh(g, m); o.position.set(LAMP.x, 0.122, LAMP.z); o.name = 'the lantern'; return o;
}

export async function create({ scene, camera }) {
  const f = flames(), s = sparks(F.TIER.density < 1 ? 34 : 56), eye = V(0, 0, 0), solid = new THREE.Mesh(things(), hard()); solid.name = 'the camp'; solid.frustumCulled = false; scene.add(rug(), awning(), solid, f, s, glow());
  return { update(dt, t) {
    const g = F.gustAt(FIRE.x, FIRE.z); uFlame.value = 0.90 + 0.10 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.07 * Math.sin(t * 17.1 + 2) + 0.10 * g; uFire.value.set(FIRE.x + 0.03 * Math.sin(t * 5.1) + g * 0.05, 0.42 + 0.03 * Math.sin(t * 6.7), FIRE.z + 0.03 * Math.cos(t * 4.3));
    camera.getWorldPosition(eye); f.rotation.y = Math.atan2(eye.x - f.position.x, eye.z - f.position.z); f.scale.set(0.66 + 0.1 * g, (0.52 + 0.16 * F.LOOK.v) * (1 + 0.10 * Math.sin(t * 4.7) + 0.05 * Math.sin(t * 9.1)), 1);
  } };
}
