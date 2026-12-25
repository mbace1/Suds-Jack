// THE ROCK: the hollow itself, the floor, and everything that has dripped into
// being. One material, one kind of stone.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './field.js?v=4';
import { C, E3, lineHue, nearLine, roundPool, lightAt, noise, air } from './light.js?v=4';
import { slopes, tile } from '../../cove/js/shade.js?v=2';
const { rng, smooth, lerp, n3, WATER, TIER } = F;
const { vertexColor, positionWorld, normalWorldGeometry, cameraPosition, vec2, vec3, vec4, float, mix, smoothstep, normalize, max, abs, dot, exp, length } = THREE.TSL;

// ---- the stone, drawn --------------------------------------------------------------------
// Two tiles of limestone. WALL is where water ran: flutes, with small ripples
// across them. FLOOR is where it stood: tiny dams of lime, one behind another,
// pits, and grit. R how high, G how deep in a hollow, BA the lean.
function lattice(px, py, seed) { const r = rng(seed), t = Float32Array.from({ length: px * py }, r); return (u, v) => { const X = u * px, Y = v * py, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i0 = ((i % px) + px) % px, i1 = (i0 + 1) % px, j0 = (((j % py) + py) % py) * px, j1 = (((j + 1) % py + py) % py) * px; return (t[j0 + i0] * (1 - a) + t[j0 + i1] * a) * (1 - b) + (t[j1 + i0] * (1 - a) + t[j1 + i1] * a) * b; }; }
function carve(W, lean, height) {
  const h = new Float32Array(W * W); for (let y = 0, k = 0; y < W; y++) for (let x = 0; x < W; x++, k++) h[k] = height(x / W, y / W);
  let m = h; for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(W * W), R = Math.round(W / 40); for (let q = 0; q < W; q++) { const id = t => { t = (t + W) % W; return dx ? q * W + t : t * W + q; }; let sum = 0; for (let t = -R; t <= R; t++) sum += m[id(t)]; for (let t = 0; t < W; t++) { o[id(t)] = sum / (2 * R + 1); sum += m[id(t + R + 1)] - m[id(t - R)]; } } m = o; }
  const d = new Uint8Array(W * W * 4); for (let i = 0; i < W * W; i++) { d[i * 4] = 255 * Math.min(1, Math.max(0, h[i])); d[i * 4 + 1] = 255 * Math.min(1, Math.max(0, 0.60 + (h[i] - m[i]) * 2.6)); }
  slopes(h, W, lean, (i, x, y) => { d[i * 4 + 2] = x; d[i * 4 + 3] = y; }); return tile(d, W);
}
const fold = v => 1 - Math.abs(v * 2 - 1);
function wallTile() {
  const w1 = lattice(3, 4, 1), w2 = lattice(7, 9, 2), f1 = lattice(9, 2, 3), f2 = lattice(23, 4, 4), f3 = lattice(61, 9, 5), rp = lattice(12, 46, 6), pop = lattice(58, 58, 7), where = lattice(4, 3, 8), lump = lattice(15, 12, 10), lump2 = lattice(31, 27, 11), grit = lattice(170, 170, 9);
  return carve(512, 520, (u, v) => { const s = u + (w1(u, v) - 0.5) * 0.10 + (w2(u, v) - 0.5) * 0.035, a = f1(s, v), b = fold(f2(s, v)), c = f3(s, v), p = smooth(0.52, 0.74, where(u, v)), q = pop(u, v);
    return 0.08 + 0.26 * a + 0.10 * b + 0.05 * c + 0.03 * rp(s, v) + 0.22 * lump(s, v) + 0.13 * lump2(u, v) + (0.05 + 0.15 * p) * q * q + 0.05 * grit(u, v); });
}
function floorTile(W) {
  const b1 = lattice(3, 3, 21), b2 = lattice(7, 7, 22), b3 = lattice(17, 17, 23), where = lattice(4, 4, 24), pit = lattice(40, 40, 25), pit2 = lattice(97, 97, 26), g1 = lattice(150, 150, 27), g2 = lattice(330, 330, 28), cr = lattice(5, 5, 29), wr = lattice(11, 11, 30), sc = lattice(38, 38, 31), sc2 = lattice(74, 74, 32), brk = lattice(13, 13, 33);
  return carve(W, 900, (u, v) => { const base = b1(u, v) * 0.60 + b2(u, v) * 0.28 + b3(u, v) * 0.12, q = base * 9 + fold(sc(u, v)) * 0.62 + fold(sc2(u, v)) * 0.26, s = q - Math.floor(q), on = smooth(0.48, 0.66, where(u, v)) * (0.35 + 0.65 * smooth(0.30, 0.62, brk(u, v)));
    const dam = Math.pow(s, 3.2) * (1 - smooth(0.86, 1, s)) * 0.95 + 0.20 * s, holes = smooth(0.70, 0.92, pit(u, v)) * 0.5 + smooth(0.74, 0.95, pit2(u, v)) * 0.3, crack = smooth(0.035, 0, Math.abs(cr(u + wr(u, v) * 0.05, v + wr(v, u) * 0.05) - 0.5)) * smooth(0.5, 0.7, where(v, u));
    return 0.30 + base * 0.20 + on * dam * 0.34 + (1 - on) * (b3(u, v) * 0.16 - holes * 0.26) + g1(u, v) * 0.07 + g2(u, v) * 0.05 - crack * 0.22; });
}

export function rockMaterial() {
  const WALL = wallTile(), FLOOR = floorTile(1024), tex = (t, p) => THREE.TSL.texture(t, p);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), P = positionWorld, K = vertexColor(), Ng = normalWorldGeometry;
  const far = length(P.sub(cameraPosition)).toVar(), V = cameraPosition.sub(P).div(far).toVar(), G = Ng.mul(dot(Ng, V).lessThan(0).select(-1, 1)).toVar();
  const w4 = abs(G).pow(5), w = w4.div(w4.x.add(w4.y).add(w4.z)).toVar(), side = abs(G.y).oneMinus();
  const a = noise(P.zy.div(3.1)).mul(w.x).add(noise(P.xz.div(2.7)).mul(w.y)).add(noise(P.xy.div(3.1)).mul(w.z)).toVar();
  const run = noise(vec2(P.z.div(2.9), P.y.div(11))).mul(w.x).add(noise(vec2(P.x.div(2.9), P.y.div(11))).mul(w.z)).add(a.mul(w.y)).toVar();      // stains, the way water goes
  const sx = tex(WALL, vec2(P.z, P.y).div(2.1)).toVar(), sz = tex(WALL, vec2(P.x.add(0.37), P.y).div(2.1)).toVar(), sy = tex(FLOOR, P.xz.div(1.55)).toVar(), s = sx.mul(w.x).add(sy.mul(w.y)).add(sz.mul(w.z)).toVar();
  const big = a.ba.sub(0.5), tilt = vec3(sy.b.mul(w.y).add(sz.b.mul(w.z)).add(w.x.mul(0.5)), sx.a.mul(w.x).add(sz.a.mul(w.z)).add(w.y.mul(0.5)), sy.a.mul(w.y).add(sx.b.mul(w.x)).add(w.z.mul(0.5))).sub(0.5).mul(1.9).add(vec3(big.x, big.y, big.x.negate()).mul(0.55)).toVar();
  const lean = tilt.sub(G.mul(dot(tilt, G))).toVar(), N = normalize(G.add(lean)).toVar(), Ns = normalize(G.add(lean.mul(smoothstep(12, 2, far).mul(0.55).add(0.10)))).toVar();      // the shine asks a calmer stone, or it crawls
  // cream where the lime is new, honey where iron came with it, grey where it is old
  const sky = smoothstep(0.6, 0.95, K.b).toVar(), drape = smoothstep(0.30, 0.48, K.b).mul(sky.oneMinus()).toVar(), lime = smoothstep(0, 0.22, K.b).mul(smoothstep(0.26, 0.40, K.b).oneMinus()).toVar();
  let col = mix(vec3(0.250, 0.218, 0.180), vec3(0.460, 0.378, 0.272), smoothstep(0.18, 0.80, a.r.mul(0.6).add(s.r.mul(0.4)))); col = mix(col, vec3(0.360, 0.195, 0.082), smoothstep(0.42, 0.86, run.r.mul(0.75).add(s.r.mul(0.25))).mul(side.mul(0.75).add(0.25)).mul(0.60)); col = mix(col, vec3(0.105, 0.098, 0.090), smoothstep(0.46, 0.90, run.g).mul(side).mul(0.52));
  col = mix(col, vec3(0.640, 0.570, 0.450), smoothstep(0.42, 0.95, s.r).mul(smoothstep(0.30, 0.75, a.g)).mul(0.42));
  col = mix(col, mix(vec3(0.520, 0.385, 0.240), vec3(0.720, 0.640, 0.510), s.r.mul(0.7).add(a.g.mul(0.5)).smoothstep(0.3, 0.8)), lime.mul(0.72)); col = mix(col, vec3(0.200, 0.195, 0.165), sky.mul(0.7));
  col = mix(col, mix(vec3(0.600, 0.490, 0.350), vec3(0.340, 0.165, 0.075), smoothstep(0.52, 0.72, noise(vec2(K.g.mul(0.8), 0.3)).r)), drape.mul(0.85));      // the curtains are banded, like bacon
  const cav = s.g.mul(1.15).add(0.22).clamp(0.25, 1.15).toVar(); col = col.mul(cav);
  // a tide mark of dark slime at the waterline, moss where the hole can see
  const h = P.y.sub(WATER), slime = smoothstep(0.30, 0.02, h.add(a.g.sub(0.5).mul(0.35))).mul(smoothstep(-0.9, -0.1, h)), q = vec3(F.HOLE.x, F.HOLE.y, F.HOLE.z).sub(P), lit = q.y.max(0).div(dot(q, q).add(8)).mul(9), grow = K.g.mul(drape.oneMinus());
  const moss = smoothstep(0.50, 0.70, a.g.mul(0.40).add(s.r.mul(0.30)).add(grow.mul(0.62)).add(lit.mul(0.10))).mul(smoothstep(0.05, 0.55, G.y.add(grow.mul(0.35)))).mul(smoothstep(0.0, 0.18, h)).toVar();
  col = mix(col, vec3(0.040, 0.044, 0.026), slime.mul(0.75)); col = mix(col, mix(vec3(0.016, 0.034, 0.007), vec3(0.078, 0.115, 0.022), s.r.mul(0.8).add(a.r.mul(0.4)).smoothstep(0.25, 0.80)), moss.mul(0.92));
  const open = K.r.mul(cav.mul(0.35).add(0.65)), E = lightAt(P, N, open).add(C.sky.mul(sky).mul(N.y.mul(0.012).add(0.030))).add(C.sky.mul(vec3(1, 0.55, 0.25)).mul(drape).mul(lit).mul(0.012));
  const wet = smoothstep(0.25, 0.85, run.r.mul(0.6).add(s.r.mul(0.4))).mul(moss.oneMinus()).mul(0.80).add(0.14);
  // the wet shine: the hole, the pool and the lantern, each seen in the stone
  const tight = smoothstep(14, 2, far).mul(0.75).add(0.25).toVar(), shine = (L, p) => { const k = tight.mul(p); return dot(Ns, normalize(L.add(V))).clamp().pow(k).mul(tight.mul(0.8).add(0.2)); }, O = normalize(q), W = vec3(F.ISLE.x, WATER, F.ISLE.z + 2.2).sub(P), l = vec3(F.LAMP.x, F.LAMP.y + 0.1, F.LAMP.z).sub(P), fl = vec3(F.HALOS[2].at.x, F.HALOS[2].at.y, F.HALOS[2].at.z).sub(P);
  const lu = roundPool(P).toVar(), nl = nearLine(P, lu).sub(P).toVar();
  const spec = C.sky.mul(shine(O, 44)).mul(0.26).div(dot(q, q).add(26)).add(C.pool.mul(shine(normalize(W), 26)).mul(0.42).div(dot(W, W).add(18))).add(C.lamp.mul(shine(normalize(l), 50)).mul(0.5).div(dot(l, l).add(0.2))).add(E3.halo.mul(shine(normalize(fl), 40)).mul(0.20).mul(smoothstep(0.5, 2.6, length(fl))).div(dot(fl, fl).add(5))).add(lineHue(lu).mul(shine(normalize(nl), 34)).mul(0.40).div(length(nl).add(1.0)).mul(smoothstep(3.0, 1.7, abs(lu)))).mul(K.r).mul(wet).mul(smoothstep(-0.05, 0.05, h));
  m.colorNode = air(col.mul(E).add(spec), P);
  return m;
}

// How much of the cave a point can see: a few rays against the hollow itself.
const DIRS = Array.from({ length: 10 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 10, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function openness(x, y, z, nx, ny, nz) { let s = 0, w = 0; for (const [a, b, c] of DIRS) { const d = a * nx + b * ny + c * nz; if (d < 0.1) continue; w += d; let k = 0; for (const t of [0.45, 1.1, 2.2]) if (F.inside(x + nx * 0.15 + a * t, y + ny * 0.15 + b * t, z + nz * 0.15 + c * t)) k += 1 / 3; s += d * k; } return w ? s / w : 1; }

function hollow() {                       // the walls and roof, with the hole left out
  const Q = TIER.name === 'quest', nu = Q ? 220 : 288, nv = Q ? 104 : 136, P = [], K = [], I = [], cut = [];
  for (let j = 0; j <= nv; j++) { const v = j / nv, phi = lerp(0.02, 2.05, v); for (let i = 0; i <= nu; i++) { const a = i / nu * 6.28318530718, dx = Math.sin(phi) * Math.sin(a), dy = Math.cos(phi), dz = Math.sin(phi) * Math.cos(a), r = F.wallR(dx, dy, dz); P.push(F.MID.x + dx * r, F.MID.y + dy * r, F.MID.z + dz * r); } }
  const at = (i, j) => j * (nu + 1) + i;
  // the rim is pulled onto the hole's own curve, so its edge is a line and not a staircase
  for (let k = 0; k < P.length / 3; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], d = y > 5 ? F.offHole(x, y, z) : 9; cut.push(d); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); for (const t of [[a, b, c], [b, d, c]]) if (t.some(k => cut[k] > 0)) I.push(...t); }
  for (let k = 0; k < cut.length; k++) if (cut[k] <= 0) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], q = (y - F.HOLE.y) / F.SUN.y, cx = F.HOLE.x + F.SUN.x * q, cz = F.HOLE.z + F.SUN.z * q, th = Math.atan2(z - cz, x - cx), R = F.rim(th) * 1.004; P[k * 3] = cx + Math.cos(th) * R; P[k * 3 + 2] = cz + Math.sin(th) * R; P[k * 3 + 1] = y + 0.12; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = at(0, j), b = at(nu, j), x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) n.setXYZ(k, x / l, y / l, z / l); }
  for (let k = 0; k < n.count; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; let nx = n.getX(k), ny = n.getY(k), nz = n.getZ(k); if (nx * (F.MID.x - x) + ny * (F.MID.y - y) + nz * (F.MID.z - z) < 0) { nx = -nx; ny = -ny; nz = -nz; n.setXYZ(k, nx, ny, nz); } K.push(0.25 + 0.75 * openness(x, y, z, nx, ny, nz), smooth(2.6, 0.1, cut[k]), 0); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
function chimney() {                      // the thickness of the roof, seen up through the hole
  const P = [], K = [], I = [], n = 72; for (let j = 0; j <= 7; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, h = j / 7 * 2.8, y = F.HOLE.y - 0.4 + h, q = (y - F.HOLE.y) / F.SUN.y, w = i % n, R = F.rim(a) * (1 + 0.05 * h) + (n3(Math.cos(w / n * 6.28318) * 2, h * 1.4, Math.sin(w / n * 6.28318) * 2, 5) - 0.5) * 0.7 * smooth(0, 0.7, h); P.push(F.HOLE.x + F.SUN.x * q + Math.cos(a) * R, y, F.HOLE.z + F.SUN.z * q + Math.sin(a) * R); K.push(0.9, 0.55 + 0.45 * smooth(0.4, 2.4, h), 0.62 + 0.38 * smooth(0, 1.6, h)); }
  for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// How dark the floor is under and beside whatever stands on it.
const FEET = [...F.COLUMNS.map(c => [c.x, c.z, c.r * 1.5]), ...F.MITES.map(m => [m.x, m.z, m.w * 1.5]), ...F.BLOCKS.map(b => [b.x, b.z, b.r * 0.95]), [F.SWITCH.x, F.SWITCH.z, 0.10], [F.LAMP.x, F.LAMP.z, 0.06]];
const footing = (x, z) => { let v = 1; for (const [X, Z, R] of FEET) { const d = Math.hypot(x - X, z - Z) - R; if (d < 0.6) v *= lerp(0.42, 1, smooth(-0.05, 0.25 + R * 0.7, d)); } return v; };
function floor() {
  const n = TIER.name === 'quest' ? 140 : 170, X = 13.5, Z0 = -21.5, Z1 = 10.5, P = [], K = [], I = [], ok = [];
  // finer where you sit and at the water's edge, coarse in the dark
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, x = X * u * (0.55 + 0.45 * u * u), z = lerp(Z1, Z0, j / n), y = F.bedHeight(x, z); P.push(x, y, z); const isle = smooth(3.0, 0.8, Math.hypot(x - F.ISLE.x, z - F.ISLE.z)); K.push(0.45 + 0.55 * smooth(-0.2, 1.2, F.HALF.x * (1 - Math.hypot((x - F.MID.x) / F.HALF.x, (z - F.MID.z) / F.HALF.z))) * footing(x, z), isle, 0); ok.push(F.inside(x, 0.6, z) || F.inside(x * 0.92, 0.6, z * 0.94)); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (ok[a] || ok[b] || ok[c] || ok[d]) I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// ---- grown by dripping -------------------------------------------------------------------
// A turned shape, but never a true one: `at(t, a)` says how far out it is, t up it
// and a round it. shade(t, a, r) fills the colour.
function turned(foot, top, rows, n, at, shade, bend = 0.05, seed = 1) {
  const P = [], K = [], I = [], H = top.y - foot.y; for (let j = 0; j <= rows; j++) { const t = j / rows, cx = lerp(foot.x, top.x, t) + Math.sin(t * 3 + seed) * bend * Math.sin(t * Math.PI), cz = lerp(foot.z, top.z, t) + Math.sin(t * 4 + seed * 2) * bend * Math.sin(t * Math.PI);
    for (let i = 0; i <= n; i++) { const a = (i % n) / n * 6.28318, R = at(t, a); P.push(cx + Math.cos(a) * R, foot.y + H * t, cz + Math.sin(a) * R); K.push(...shade(t, a, R)); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j <= rows; j++) { const a = j * (n + 1), b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) N.setXYZ(k, x / l, y / l, z / l); }      // no seam down the back
  return g;
}
const Q = TIER.name === 'quest', wrap = (a, y, s, f) => n3(Math.cos(a) * f + 9, y, Math.sin(a) * f + 9, s);
// Lips of stone, one hung over the next: out it swells, then back under.
const lip = p => { const s = p - Math.floor(p); return Math.pow(s, 0.6) * (1 - smooth(0.80, 1, s)); };
function column(c, i, y0, y1) {
  const H = y1 - y0, r = c.r, y = t => y0 + H * t, tier = (t, a) => (1 - t) * H * 0.62 + (wrap(a, y(t) * 0.22, 40 + i, 1.1) - 0.5) * 1.7;
  return turned(new THREE.Vector3(c.x, y0, c.z), new THREE.Vector3(c.x + 0.1, y1, c.z - 0.1), Q ? 46 : 64, Q ? 26 : 36, (t, a) => {
    const flute = Math.abs(Math.sin(a * 5.5 + (wrap(a, y(t) * 0.35, 60 + i, 0.8) - 0.5) * 5));
    return r * (0.80 + 1.15 * Math.exp(-t * 6.5) + 1.45 * Math.exp(-(1 - t) * 6)) * (1 + (wrap(a, y(t) * 0.30, 20 + i, 0.9) - 0.5) * 0.65) + r * (0.24 * lip(tier(t, a)) - 0.10 + 0.075 * flute); },
  (t, a) => [(0.74 + 0.26 * smooth(1, 0.85, t)) * (1 - 0.42 * smooth(0.80, 0.98, tier(t, a) - Math.floor(tier(t, a)))), 0, 0.13 * smooth(0.3, 0.7, tier(t, a) - Math.floor(tier(t, a)))], 0.16, i);
}
function mite({ x, z, h, w, i }) {
  const y0 = F.bedHeight(x, z) - 0.22, H = h + 0.22, fat = w > 0.2, tier = (t, a) => (1 - t) * H * 3.4 + (wrap(a, t, 30 + i, 0.8) - 0.5) * 0.9, r = rng(500 + i), lx = (r() - 0.5) * 0.10 * h, lz = (r() - 0.5) * 0.10 * h;
  return turned(new THREE.Vector3(x, y0, z), new THREE.Vector3(x + lx, y0 + H, z + lz), Q ? 18 : 26, fat ? (Q ? 16 : 22) : (Q ? 11 : 15), (t0, a) => {
    const t = t0, dome = t > 0.84 ? Math.sqrt(Math.max(0, 1 - ((t - 0.84) / 0.16) ** 2)) : 1;
    return w * dome * ((0.52 + 0.40 * (1 - t) + 1.0 * Math.exp(-t * H * 5.5)) * (1 + (wrap(a, t * H * 1.4, 90 + i, 0.9) - 0.5) * 0.55 + (wrap(a, t * H * 5, 70 + i, 1.6) - 0.5) * 0.20) + 0.25 * lip(tier(t, a)) * smooth(0.88, 0.70, t) - 0.08 * smooth(0.95, 0.7, t)); },
  (t, a) => [(0.50 + 0.50 * smooth(0.02, 0.26, t)) * (1 - 0.35 * smooth(0.82, 0.98, tier(t, a) - Math.floor(tier(t, a)))), 0, 0.17 * smooth(0.35, 1, t)], 0.03 * h, i);
}
// Thin all the way and wide only where it hangs from.
function tite(tip, top, R, seed, big) {
  const H = top.y - tip.y, y = t => t * H; return turned(tip, top, big ? (Q ? 15 : 20) : (Q ? 8 : 11), big ? (Q ? 11 : 14) : (Q ? 7 : 9), (t, a) => (0.007 + R * (0.34 * Math.pow(t, 0.7) + 0.20 * t + 0.75 * Math.pow(t, 6))) * (1 + (wrap(a, y(t) * 1.3, seed, 0.8) - 0.5) * 0.55 + 0.13 * Math.sin(y(t) * 21 + seed)), t => [0.70 + 0.30 * smooth(1, 0.7, t), 0, 0], 0.02 * H, seed);
}
// A curtain: where water ran along a sloping roof before it fell. K.g is how far down it.
function curtain(x, z, turn, long, deep, seed) {
  const n = Q ? 40 : 60, m = Q ? 7 : 10, P = [], K = [], I = [], dx = Math.sin(turn), dz = Math.cos(turn); let ok = true;
  for (let i = 0; i <= n; i++) { const s = i / n, u = (s - 0.5) * long, sway = 0.22 * Math.sin(u * 1.7 + seed), X = x + dx * u + dz * sway, Z = z + dz * u - dx * sway, Y = F.roofAt(X, Z); if (!Y || F.offHole(X, Y, Z) < 0.4) { ok = false; break; }
    const D = deep * smooth(0, 0.10, s) * (0.16 + 0.84 * Math.pow(s, 0.8)) * smooth(1, 0.66, s) * (0.72 + 0.56 * n3(u * 2.6, seed, 0, 5)) + 0.05;
    for (let j = 0; j <= m; j++) { const v = j / m, f = 0.11 * Math.sin(u * 13 + 2.2 * Math.sin(u * 2.3 + seed)) * Math.pow(v, 0.7) + 0.05 * Math.sin(u * 29 + seed) * v; P.push(X + dz * f, Y + 0.12 - (D + 0.12) * v, Z - dx * f); K.push(0.62 + 0.38 * v, v * 0.95 + 0.05 * Math.sin(u * 2), 0.5); } }
  if (!ok) return null; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// The waterfall behind you, that turned to stone.
function fall() {
  const { x: X0, w, top, foot } = F.FALL, nu = Q ? 96 : 140, nv = Q ? 64 : 92, P = [], K = [], I = [], back = (x, y) => { let lo = 2, hi = 12; for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2; if (F.inside(x, y, m)) lo = m; else hi = m; } return lo; };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, rag = 0.84 + 0.30 * n3(Math.sign(u) * 3, v * 7.5, 0, 15) + 0.12 * n3(Math.sign(u) * 5, v * 21, 0, 16), x = X0 + u * w * (0.46 + 0.54 * Math.pow(v, 0.8)) * lerp(1, rag, Math.abs(u) ** 2), y = lerp(top, -0.30, Math.pow(v, 0.92)), wz = back(x, Math.max(0.4, y));
    const p = v * 5.4 + (n3(x * 0.7, 3, 1, 5) - 0.5) * 1.1 + (n3(x * 2.4, Math.floor(v * 5), 2, 6) - 0.5) * 0.42, s = p - Math.floor(p), size = 0.20 + 0.30 * v, out = lip(p) * size, pipe = Math.pow(Math.abs(Math.sin(x * 8.5 + 4 * n3(x * 0.9, v * 2.2, 0, 7))), 0.6) * (0.05 + 0.13 * smooth(0.15, 0.85, s));
    const front = foot + 1.3 * u * u + (n3(x * 0.6, 0, 4, 9) - 0.5) * 0.9, z = lerp(wz - 0.30, front, Math.pow(v, 1.15)) - out - pipe + (n3(x * 1.1, y * 1.1, 0, 12) - 0.5) * 0.30 + Math.pow(smooth(0.52, 1.0, Math.abs(u)), 1.6) * 2.9 + smooth(0.10, 0, v) * 1.1;
    P.push(x, y - 0.16 * smooth(0.45, 0.85, s) * size * 2 * Math.abs(Math.sin(x * 8.5 + 4 * n3(x * 0.9, v * 2.2, 0, 7))), z); K.push((0.95 - 0.52 * smooth(0.80, 0.97, s)) * lerp(1, 0.72, smooth(0.9, 1, v)), 0, 0.21); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function block({ x, z, r, i }) {
  const g = BGU.mergeVertices(new THREE.IcosahedronGeometry(1, Q ? 4 : 5).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, q = rng(60 + i), cuts = Array.from({ length: 13 }, () => { const a = q() * 6.283, y = q() * 1.15 - 0.15, k = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * k, y, Math.sin(a) * k, 0.40 + 0.34 * q()]; }), y0 = Math.min(...Array.from({ length: 9 }, (_, k) => F.bedHeight(x + (k ? Math.cos(k * 0.785) * r * 0.75 : 0), z + (k ? Math.sin(k * 0.785) * r * 0.75 : 0)))) + 0.10 * r, t = q() * 6.283, K = [], sx = 0.85 + 0.5 * q(), sy = 0.62 + 0.3 * q();
  for (let k = 0; k < p.count; k++) { let X = p.getX(k), Y = p.getY(k), Z = p.getZ(k), d = 1; for (const [a, b, c, e] of cuts) { const o = X * a + Y * b + Z * c; if (o > e) d = Math.min(d, lerp(1, e / o, 0.97)); } d *= 1 + (n3(X * 2.4, Y * 2.4 + i, Z * 2.4, 14) - 0.5) * 0.16; X *= d * sx; Y *= d * sy; Z *= d; const yy = y0 + (Y + 0.02) * r; p.setXYZ(k, x + (X * Math.cos(t) + Z * Math.sin(t)) * r, yy, z + (Z * Math.cos(t) - X * Math.sin(t)) * r); K.push(0.40 + 0.55 * smooth(-0.05, 0.55 * r, yy - y0), 0.10, 0); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g;
}

export async function create({ scene }) {
  const mat = rockMaterial(), r = rng(808), pile = [], Vv = (x, y, z) => new THREE.Vector3(x, y, z), tips = [];
  // columns, in one piece from floor to roof
  for (const [i, c] of F.COLUMNS.entries()) { const y0 = F.bedHeight(c.x, c.z) - 0.3, y1 = (F.roofAt(c.x, c.z) ?? 7) + 0.5; pile.push(column(c, i, y0, y1)); 
    for (let k = 0; k < 4; k++) { const a = r() * 6.28, d = c.r * (1.0 + 0.7 * r()), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y = F.roofAt(x, z); if (y) pile.push(tite(Vv(x, y - 0.8 - 1.8 * r(), z), Vv(x, y + 0.4, z), 0.24 + 0.14 * r(), 70 + i * 9 + k, true)); } }
  // stalactites, in families: a big one and its small ones
  const N = Math.round(44 * (TIER.name === 'quest' ? 0.8 : 1)); for (let i = 0, tries = 0; i < N && tries < 4000; tries++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.86, x = F.MID.x + Math.cos(a) * d * F.HALF.x, z = F.MID.z + Math.sin(a) * d * F.HALF.z, y = F.roofAt(x, z); if (!y || F.offHole(x, y, z) < 0.7 || y < 3.4) continue; i++; const over = Math.hypot(x, z) < 2.2, big = Math.min((y - 2.6) * (over ? 0.25 : 0.62), 0.7 + 2.9 * r() * r());
    for (let k = 0, m = 3 + Math.floor(r() * 4); k < m; k++) { const s = k ? 0.25 + 0.5 * r() : 1, b = r() * 6.28, e = k ? 0.16 + 0.55 * r() : 0, X = x + Math.cos(b) * e, Z = z + Math.sin(b) * e, Y = F.roofAt(X, Z); if (!Y) continue; const L = big * s, tip = Vv(X, Y - L, Z); pile.push(tite(tip, Vv(X, Y + 0.35, Z), (0.12 + 0.105 * L) * (0.8 + 0.5 * r()), 200 + i * 17 + k, !k)); if (!k && F.groundHeight(X, Z) < WATER - 0.4) tips.push(tip); } }
  const low = [];                         // what stands in or by the water: water.js mirrors it another way
  // and what grew up to meet them, what fell, and what hangs like cloth
  for (const m of F.MITES) low.push(mite(m)); for (const b of F.BLOCKS) low.push(block(b)); pile.push(fall());
  for (const [i, [x, z, a, l, d]] of [[-3.9, -6.4, 0.7, 2.6, 2.1], [-4.4, -7.4, 0.9, 2.2, 1.7], [5.2, -8.2, 2.5, 2.6, 2.2], [5.9, -4.2, 3.3, 2.4, 1.8], [-1.4, -13.4, 1.8, 2.8, 2.3], [-4.0, 2.4, 2.6, 2.2, 1.6], [3.7, 3.8, 0.6, 2.2, 1.7]].entries()) { const g = curtain(x, z, a, l, d, i * 3 + 1); if (g) pile.push(g); }
  // flat stones to step on
  for (const [i, s] of F.STONES.entries()) { const g = BGU.mergeVertices(new THREE.CylinderGeometry(s.r * 0.98, s.r * 1.9, 1, 20, 9).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, K = []; const bed = F.bedHeight(s.x, s.z) - 0.4, H = s.y - bed;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k) + 0.5, z = p.getZ(k), a = Math.atan2(z, x), q = 1 + 0.16 * Math.sin(a * 2 + i) + 0.07 * Math.sin(a * 5 + i * 2), soft = y > 0.99 ? 1 : 1 + 0.06 * Math.sin(y * 14 + i); p.setXYZ(k, s.x + x * q * soft, bed + H * y - (y > 0.99 ? 0.035 * smooth(0.6, 1, Math.hypot(x, z) / s.r) : 0), s.z + z * q * soft); K.push(0.9, 0.42, 0); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); low.push(g); }
  pile.push(hollow(), chimney()); low.push(floor());
  const put = (list, name) => { const m = new THREE.Mesh(BGU.mergeGeometries(list), mat); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); return m; };
  const rock = put(pile, 'rock'), bed = put(low, 'bed'); bed.userData.noMirror = true;
  return { rock, bed, mat, tips };
}
