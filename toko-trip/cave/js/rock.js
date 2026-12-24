// THE ROCK: the hollow itself, the floor, and everything that has dripped into
// being. One material, one kind of stone.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './field.js?v=2';
import { C, E3, nearArch, nearTube, lightAt, noise, air } from './light.js?v=2';
const { rng, smooth, lerp, n3, WATER, TIER } = F;
const { vertexColor, positionWorld, normalWorldGeometry, cameraPosition, vec2, vec3, vec4, float, mix, smoothstep, normalize, max, abs, dot, exp, length } = THREE.TSL;

export function rockMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), P = positionWorld, K = vertexColor(), Ng = normalWorldGeometry;
  const V = normalize(cameraPosition.sub(P)).toVar(), G = Ng.mul(dot(Ng, V).lessThan(0).select(-1, 1)).toVar();
  const w = abs(G).pow(4).toVar(), ws = w.x.add(w.y).add(w.z), look = s => noise(P.zy.div(s)).mul(w.x).add(noise(P.xz.div(s)).mul(w.y)).add(noise(P.xy.div(s)).mul(w.z)).div(ws);
  const a = look(2.7).toVar(), b = look(0.61).toVar(), round = THREE.TSL.atan(P.x.sub(F.MID.x), P.z.sub(F.MID.z)), run = mix(noise(vec2(round.mul(11), P.y.div(7.5))), noise(P.xz.div(1.9)), smoothstep(0.45, 0.8, abs(G.y))).toVar();      // streaks, the way water goes
  const close = smoothstep(7, 1.5, length(P.sub(cameraPosition))).toVar(), c = noise(P.xz.div(0.21).add(P.y.mul(1.7))).toVar();
  const T = normalize(vec3(0.0001).add(G.yzx.cross(G))), B = G.cross(T), bump = a.ba.sub(0.5).mul(1.0).add(b.ba.sub(0.5).mul(0.42)).add(c.ba.sub(0.5).mul(0.50).mul(close)), near = smoothstep(26, 5, length(P.sub(cameraPosition))).mul(0.6).add(0.4);
  const N = normalize(G.add(T.mul(bump.x).add(B.mul(bump.y)).mul(near))).toVar(), side = abs(G.y).oneMinus();
  // cream where the lime is new, ochre and rust in the streaks, grey where it is old
  let col = mix(vec3(0.330, 0.268, 0.200), vec3(0.560, 0.470, 0.345), a.r); col = mix(col, vec3(0.300, 0.165, 0.080), smoothstep(0.52, 0.82, run.r).mul(side).mul(0.55)); col = mix(col, vec3(0.125, 0.118, 0.108), smoothstep(0.50, 0.80, run.g).mul(side).mul(0.60));
  col = col.mul(b.r.mul(0.55).add(0.70)).mul(c.r.sub(0.5).mul(close).mul(0.75).add(1));
  // a tide mark of dark slime at the waterline, moss where the hole can see
  const h = P.y.sub(WATER), slime = smoothstep(0.30, 0.02, h.add(a.g.sub(0.5).mul(0.35))).mul(smoothstep(-0.9, -0.1, h)), q = vec3(F.HOLE.x, F.HOLE.y, F.HOLE.z).sub(P), lit = q.y.max(0).div(dot(q, q).add(8)).mul(9);
  const moss = smoothstep(0.50, 0.74, a.g.mul(0.55).add(b.g.mul(0.20)).add(K.g.mul(0.62)).add(lit.mul(0.10))).mul(smoothstep(0.05, 0.55, G.y.add(K.g.mul(0.35)))).mul(smoothstep(0.0, 0.18, h));
  col = mix(col, vec3(0.040, 0.044, 0.026), slime.mul(0.75)); col = mix(col, mix(vec3(0.016, 0.034, 0.007), vec3(0.072, 0.108, 0.020), b.r.mul(0.7).add(c.g.mul(0.3)).smoothstep(0.25, 0.75)), moss.mul(0.92));
  const E = lightAt(P, N, K.r), wet = smoothstep(0.50, 0.72, run.b.mul(0.6).add(a.r.mul(0.4))).mul(moss.oneMinus()).mul(0.92).add(0.08);
  // the wet shine: the hole, the pool and the lantern, each seen in the stone
  const shine = (L, p) => dot(N, normalize(L.add(V))).clamp().pow(p), O = normalize(q), W = vec3(F.ISLE.x, WATER, F.ISLE.z + 2.2).sub(P), l = vec3(F.LAMP.x, F.LAMP.y + 0.1, F.LAMP.z).sub(P);
  const na = nearArch(P).sub(P).toVar(), nt = nearTube(P).sub(P).toVar();
  const spec = C.sky.mul(shine(O, 60)).mul(0.62).div(dot(q, q).add(8)).add(C.pool.mul(shine(normalize(W), 26)).mul(0.42).div(dot(W, W).add(18))).add(C.lamp.mul(shine(normalize(l), 50)).mul(0.5).div(dot(l, l).add(0.2))).add(E3.neon.mul(shine(normalize(na), 34)).mul(0.34).div(length(na).add(1.2))).add(E3.tube.mul(shine(normalize(nt), 34)).mul(0.34).div(length(nt).add(1.2))).mul(K.r).mul(wet).mul(smoothstep(-0.05, 0.05, h));
  m.colorNode = air(col.mul(E).add(spec), P);
  return m;
}

// How much of the cave a point can see: a few rays against the hollow itself.
const DIRS = Array.from({ length: 10 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 10, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function openness(x, y, z, nx, ny, nz) { let s = 0, w = 0; for (const [a, b, c] of DIRS) { const d = a * nx + b * ny + c * nz; if (d < 0.1) continue; w += d; let k = 0; for (const t of [0.45, 1.1, 2.2]) if (F.inside(x + nx * 0.15 + a * t, y + ny * 0.15 + b * t, z + nz * 0.15 + c * t)) k += 1 / 3; s += d * k; } return w ? s / w : 1; }

function hollow() {                       // the walls and roof, with the hole left out
  const Q = TIER.name === 'quest', nu = Q ? 176 : 232, nv = Q ? 84 : 112, P = [], K = [], I = [], cut = [];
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
  const P = [], K = [], I = [], n = 72; for (let j = 0; j <= 7; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, h = j / 7 * 2.8, y = F.HOLE.y - 0.4 + h, q = (y - F.HOLE.y) / F.SUN.y, w = i % n, R = F.rim(a) * (1 + 0.05 * h) + (n3(Math.cos(w / n * 6.28318) * 2, h * 1.4, Math.sin(w / n * 6.28318) * 2, 5) - 0.5) * 0.7 * smooth(0, 0.7, h); P.push(F.HOLE.x + F.SUN.x * q + Math.cos(a) * R, y, F.HOLE.z + F.SUN.z * q + Math.sin(a) * R); K.push(0.9, 0.55 + 0.45 * smooth(0.4, 2.4, h), 0); }
  for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function floor() {
  const n = TIER.name === 'quest' ? 118 : 150, X = 13.5, Z0 = -21.5, Z1 = 10.5, P = [], K = [], I = [], ok = [];
  // finer where you sit and at the water's edge, coarse in the dark
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, x = X * u * (0.55 + 0.45 * u * u), z = lerp(Z1, Z0, j / n), y = F.bedHeight(x, z); P.push(x, y, z); const isle = smooth(3.0, 0.8, Math.hypot(x - F.ISLE.x, z - F.ISLE.z)); K.push(0.45 + 0.55 * smooth(-0.2, 1.2, F.HALF.x * (1 - Math.hypot((x - F.MID.x) / F.HALF.x, (z - F.MID.z) / F.HALF.z))), isle, 0); ok.push(F.inside(x, 0.6, z) || F.inside(x * 0.92, 0.6, z * 0.94)); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (ok[a] || ok[b] || ok[c] || ok[d]) I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Anything grown by dripping: a stack of rings, each a little out of true.
function drip(foot, top, r0, r1, seed, { rows = 9, n = 9, waist = 0, sag = 0 } = {}) {
  const P = [], K = [], I = [], r = rng(seed), bx = (r() - 0.5) * 0.12, bz = (r() - 0.5) * 0.12, H = top.y - foot.y, ph = r() * 6;
  for (let j = 0; j <= rows; j++) { const t = j / rows, R = lerp(r0, r1, Math.pow(t, 0.75)) * (1 - waist * Math.sin(Math.PI * t)) * (1 + 0.16 * Math.sin(t * 17 + ph) + 0.10 * Math.sin(t * 41 + ph)), cx = lerp(foot.x, top.x, t) + Math.sin(t * 3) * bx, cz = lerp(foot.z, top.z, t) + Math.sin(t * 4) * bz;
    for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, w = R * (1 + 0.14 * Math.sin(a * 3 + ph + t * 2) + 0.08 * Math.sin(a * 7 + t * 5)); P.push(cx + Math.cos(a) * w, foot.y + H * t, cz + Math.sin(a) * w); K.push(0.62 + 0.38 * smooth(1, 0.75, t), sag, 0); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export async function create({ scene }) {
  const mat = rockMaterial(), r = rng(808), pile = [], Vv = (x, y, z) => new THREE.Vector3(x, y, z), tips = [];
  // columns, in one piece from floor to roof
  for (const [i, c] of F.COLUMNS.entries()) { const y0 = F.bedHeight(c.x, c.z) - 0.3, y1 = (F.roofAt(c.x, c.z) ?? 7) + 0.5; pile.push(drip(Vv(c.x, y0, c.z), Vv(c.x + 0.1, y1, c.z - 0.1), c.r * 1.55, c.r * 1.9, 20 + i, { rows: 30, n: 16, waist: 0.52 })); 
    for (let k = 0; k < 4; k++) { const a = r() * 6.28, d = c.r * (1.0 + 0.7 * r()), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y = F.roofAt(x, z); if (y) pile.push(drip(Vv(x, y - 0.8 - 1.8 * r(), z), Vv(x, y + 0.4, z), 0.02, 0.20 + 0.12 * r(), 70 + i * 9 + k)); } }
  // stalactites, in families: a big one and its small ones
  const N = Math.round(44 * (TIER.name === 'quest' ? 0.8 : 1)); for (let i = 0, tries = 0; i < N && tries < 4000; tries++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.86, x = F.MID.x + Math.cos(a) * d * F.HALF.x, z = F.MID.z + Math.sin(a) * d * F.HALF.z, y = F.roofAt(x, z); if (!y || F.offHole(x, y, z) < 0.7 || y < 3.4) continue; i++; const over = Math.hypot(x, z) < 2.2, big = Math.min((y - 2.6) * (over ? 0.25 : 0.62), 0.7 + 2.9 * r() * r());
    for (let k = 0, m = 3 + Math.floor(r() * 4); k < m; k++) { const s = k ? 0.25 + 0.5 * r() : 1, b = r() * 6.28, e = k ? 0.16 + 0.55 * r() : 0, X = x + Math.cos(b) * e, Z = z + Math.sin(b) * e, Y = F.roofAt(X, Z); if (!Y) continue; const L = big * s, tip = Vv(X, Y - L, Z); pile.push(drip(tip, Vv(X, Y + 0.35, Z), 0.010, (0.09 + 0.085 * L) * (0.8 + 0.5 * r()), 200 + i * 17 + k, { rows: k ? 6 : 11, n: k ? 6 : 9 })); if (!k && F.groundHeight(X, Z) < WATER - 0.4) tips.push(tip); } }
  const low = [];                         // what stands in or by the water: water.js mirrors it another way
  // and what grew up to meet them, along the back and the sides of the shelf
  for (const [x, z, h, w] of [[-4.6, -1.5, 1.1, 0.26], [-4.1, -0.9, 0.55, 0.20], [-5.3, -0.6, 0.75, 0.24], [4.9, -1.2, 0.85, 0.27], [5.5, -0.5, 1.5, 0.30], [4.5, 4.6, 1.2, 0.30], [-4.7, 3.9, 0.9, 0.28], [-1.4, 6.2, 0.7, 0.24], [2.4, 6.3, 1.3, 0.30], [2.0, -11.6, 0.8, 0.22], [-3.0, -13.6, 2.6, 0.42], [4.4, -15.2, 3.1, 0.50], [-6.2, -8.4, 2.9, 0.40]]) { const y = F.bedHeight(x, z) - 0.25; low.push(drip(Vv(x, y, z), Vv(x + 0.04, y + 0.25 + h, z), w * 1.5, w * 0.30, 900 + Math.round(x * 31 + z), { rows: 12, n: 10 })); }
  // flat stones to step on
  for (const [i, s] of F.STONES.entries()) { const g = BGU.mergeVertices(new THREE.CylinderGeometry(s.r * 0.98, s.r * 1.9, 1, 20, 9).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, K = []; const bed = F.bedHeight(s.x, s.z) - 0.4, H = s.y - bed;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k) + 0.5, z = p.getZ(k), a = Math.atan2(z, x), q = 1 + 0.16 * Math.sin(a * 2 + i) + 0.07 * Math.sin(a * 5 + i * 2), soft = y > 0.99 ? 1 : 1 + 0.06 * Math.sin(y * 14 + i); p.setXYZ(k, s.x + x * q * soft, bed + H * y - (y > 0.99 ? 0.035 * smooth(0.6, 1, Math.hypot(x, z) / s.r) : 0), s.z + z * q * soft); K.push(0.9, 0.42, 0); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); low.push(g); }
  pile.push(hollow(), chimney()); low.push(floor());
  const put = (list, name) => { const m = new THREE.Mesh(BGU.mergeGeometries(list), mat); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); return m; };
  const rock = put(pile, 'rock'), bed = put(low, 'bed'); bed.userData.noMirror = true;
  return { rock, bed, mat, tips };
}
