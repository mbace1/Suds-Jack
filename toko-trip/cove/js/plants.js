// WHAT GROWS HERE: coconut palms, marram grass and sea oats. All of it is thin,
// and the sun is low, so most of the light on it comes from behind and through.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import { U, rng, lerp, smooth, noise, CoveMaterial } from './shade.js?v=5';
import { gustNode, WIND } from './wind.js?v=4';
const { attribute, modelWorldMatrix, vec4, vertexColor, positionLocal, positionWorld, vec3, sin, mix } = THREE.TSL;

// aBend: x how far it gives (0 at the root), y where in the gust it is
export const breeze = (bend, ph, amt) => { const w = gustNode(modelWorldMatrix.mul(vec4(positionLocal, 1)).xz).toVar(), g = w.mul(1.5).add(1);
  return vec3(sin(U.time.mul(1.15).add(ph)).mul(0.6).add(sin(U.time.mul(2.7).add(ph.mul(2.3))).mul(0.32)), sin(U.time.mul(1.9).add(ph.mul(1.7))).mul(-0.42), sin(U.time.mul(1.4).add(ph.mul(1.3))).mul(0.5)).mul(g).add(vec3(WIND.x, -0.30, WIND.z).mul(w.mul(2.7))).mul(bend.mul(bend)).mul(amt); };
export function createPlantMaterials() {
  const bend = attribute('aBend', 'vec2');
  const frond = new CoveMaterial({ wrap: 0.30, thin: vertexColor().mul(vec3(2.5, 2.25, 0.85)), spec: 0.10, shine: 18 }, { side: THREE.DoubleSide });
  frond.colorNode = vertexColor(); frond.positionNode = positionLocal.add(breeze(bend.x, bend.y, 0.10));
  const grass = new CoveMaterial({ wrap: 0.45, thin: vertexColor().mul(vec3(2.2, 2.0, 0.9)), spec: 0.08, shine: 14 }, { side: THREE.DoubleSide });
  const ph = positionLocal.x.mul(0.55).add(positionLocal.z.mul(0.75)).add(bend.y);       // a gust is seen crossing it
  grass.positionNode = positionLocal.add(breeze(bend.x, ph, 0.085));
  grass.colorNode = vertexColor().mul(mix(0.72, 1.18, noise(positionWorld.xz.div(5)).r));
  return { frond, grass };
}

// a growing list of triangles, with everything the materials ask for
export function strip() {
  const P = [], N = [], K = [], B = [], I = [];
  return { P, N, K, B, I, v(p, n, c, bx, by) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); K.push(c.r, c.g, c.b); B.push(bx, by); return P.length / 3 - 1; },
    tri(a, b, c) { I.push(a, b, c); },
    geo() { const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', P, 3); f('normal', N, 3); f('color', K, 3); f('aBend', B, 2); g.setIndex(I); return g; } };
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
const UP = V(0, 1, 0);

// One frond: a stalk that arches out and falls, and forty pairs of leaflets that
// leave it at an angle, hang from their own weight, and are never all there.
function frond(s, r, { a, pitch, len, fall, dead, pairs, wide = 1 }) {
  const dir = V(Math.sin(a), 0, Math.cos(a)), side = V(dir.z, 0, -dir.x), ph = r() * 6.28, twist = (r() - 0.5) * 0.5;
  const green = dead ? rgb(0.30, 0.195, 0.095) : rgb(lerp(0.075, 0.125, r()), lerp(0.150, 0.195, r()), 0.032), tipC = dead ? rgb(0.36, 0.25, 0.13) : rgb(0.21, 0.225, 0.060), stalk = dead ? rgb(0.30, 0.2, 0.11) : rgb(0.27, 0.25, 0.085);
  const n = 14, pts = []; let p = V(), e = pitch; for (let i = 0; i <= n; i++) { pts.push(p.clone()); const st = len / n; p.addScaledVector(dir, Math.cos(e) * st); p.y += Math.sin(e) * st; e -= fall / n * (0.55 + 1.1 * i / n); }
  const at = t => { const x = Math.min(0.9999, t) * n, i = Math.floor(x); return pts[i].clone().lerp(pts[i + 1], x - i); };
  const tan = t => at(Math.min(1, t + 0.03)).sub(at(Math.max(0, t - 0.03))).normalize();
  // the stalk: a flat gutter, broad where it clasps the trunk
  let prev = null; for (let i = 0; i <= n; i++) { const t = i / n, w = lerp(0.050, 0.006, Math.pow(t, 0.6)), T = tan(t), nn = V().crossVectors(T, side).normalize(), b = t * t * len * 0.8, q = pts[i];
    const row = [s.v(q.clone().addScaledVector(side, -w), nn.clone().addScaledVector(side, -0.7).normalize(), stalk, b, ph), s.v(q.clone().addScaledVector(nn, -w * 0.7), nn.clone().negate(), stalk, b, ph), s.v(q.clone().addScaledVector(side, w), nn.clone().addScaledVector(side, 0.7).normalize(), stalk, b, ph)];
    if (prev) for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { s.tri(prev[x], row[x], prev[y]); s.tri(prev[y], row[x], row[y]); } prev = row; }
  const K = V(), D = V(), M = V(), E = V(), nn = V(), W = V(), c0 = new THREE.Color(), c1 = new THREE.Color();
  for (let i = 0; i < pairs; i++) for (const sg of [-1, 1]) {
    const t = 0.13 + 0.86 * (i + (sg > 0 ? 0.5 : 0) + (r() - 0.5) * 0.5) / pairs; if (r() < (dead ? 0.35 : 0.05)) continue;
    const T = tan(t), up = V().crossVectors(T, side).normalize(); if (up.y < 0) up.negate();
    const L = len * 0.265 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.80 * t)), 0.75) * (0.85 + 0.3 * r()), hang = (dead ? 1.5 : 0.62) + 0.35 * r() + 0.3 * t;
    D.copy(side).multiplyScalar(sg * 0.86).addScaledVector(T, 0.42 + 0.5 * t + (r() - 0.5) * 0.12).addScaledVector(up, 0.30 - 0.12 * t + twist * sg).normalize();
    const root = at(t), w = (0.021 + 0.007 * r()) * wide, b0 = t * t * len * 0.8, q = ph + t * 3 + sg;
    K.copy(root).addScaledVector(D, L * 0.5); K.y -= hang * L * 0.13; M.copy(D); M.y -= hang * 0.85; M.normalize(); E.copy(K).addScaledVector(M, L * 0.52);
    W.copy(T).addScaledVector(D, -T.dot(D)).normalize(); nn.crossVectors(W, D).normalize(); if (nn.y < 0) nn.negate(); nn.lerp(UP, 0.25).normalize();
    c0.copy(green).lerp(tipC, 0.25 * t).multiplyScalar(0.75 + 0.35 * r()); c1.copy(c0).lerp(tipC, dead ? 0.6 : 0.35 + 0.4 * r());
    const a1 = s.v(root.clone().addScaledVector(W, -w * 0.7), nn, c0, b0, q), a2 = s.v(root.clone().addScaledVector(W, w * 0.7), nn, c0, b0, q), b1 = s.v(K.clone().addScaledVector(W, -w), nn, c0, b0 + 0.22, q), b2 = s.v(K.clone().addScaledVector(W, w), nn, c0, b0 + 0.22, q), e1 = s.v(E, nn, c1, b0 + 0.62, q);
    s.tri(a1, b1, a2); s.tri(a2, b1, b2); s.tri(b1, e1, b2);
  }
}
// A palm on the page's own plan: `spot.seg0…5` say where the trunk goes, `spot.crown` where it ends.
// far: seen only from a long way off, so fewer and broader leaflets that do not flicker.
export function palm(spot, foot, seed, quest, far = null) {
  const r = rng(seed), s = strip(), live = 15 + Math.floor(r() * 4), pairs = far?.pairs ?? (quest ? 34 : 44), wide = far?.wide ?? 1;
  for (let i = 0; i < live; i++) { const k = i / (live - 1); // from the spear in the middle to the old ones that hang
    frond(s, r, { a: i * 2.39996 + r() * 0.3, pitch: lerp(1.28, -0.22, Math.pow(k, 0.8)) + (r() - 0.5) * 0.16, len: lerp(1.9, 2.9, Math.sin(Math.min(1, k * 1.5) * Math.PI / 2)) * (0.92 + 0.16 * r()), fall: lerp(1.0, 1.75, k) + r() * 0.3, pairs, wide }); }
  for (let i = 0; i < 4; i++) frond(s, r, { a: r() * 6.28, pitch: -0.75 - r() * 0.4, len: 1.5 + r() * 0.5, fall: 0.75, dead: true, pairs: Math.round(pairs * 0.5), wide });
  const crown = [s.geo()];
  // coconuts, and the brown sheath they hang from
  const lump = (rad, x, y, z, sy, c, d = 1) => { const g = BGU.mergeVertices(new THREE.IcosahedronGeometry(rad, d).deleteAttribute('uv').deleteAttribute('normal')); g.scale(1, sy, 1); g.translate(x, y, z); g.computeVertexNormals();
    const n = g.attributes.position.count, K = new Float32Array(n * 3), q = g.attributes.normal; for (let i = 0; i < n; i++) { const l = 0.55 + 0.45 * q.getY(i); K[i * 3] = c.r * l; K[i * 3 + 1] = c.g * l; K[i * 3 + 2] = c.b * l; } g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setAttribute('aBend', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g; };
  crown.push(lump(0.14, 0, -0.06, 0, 1.7, rgb(0.20, 0.135, 0.075), 2));
  for (let i = 0, n = 6 + Math.floor(r() * 4); i < n; i++) { const a = i * 2.4 + r(), k = 0.17 + r() * 0.05; crown.push(lump(0.088 + r() * 0.022, Math.sin(a) * k, -0.17 - r() * 0.16, Math.cos(a) * k, 1.2, r() < 0.6 ? rgb(0.20, 0.215, 0.055) : rgb(0.30, 0.185, 0.075), 2)); }

  // the trunk: a curve through the plan, swollen at the root, ringed where every old frond let go
  const way = new THREE.CatmullRomCurve3([V(spot.x, foot - 0.25, spot.z), V(spot.x, foot + 0.05, spot.z), ...[0, 1, 2, 3, 4].map(i => V(...spot[`seg${i}`])), V(...spot.crown)]);
  const L = way.getLength(), rows = Math.round(L / (quest ? 0.085 : 0.058)), n = quest ? 9 : 12, P = [], K = [], Q = [], I = [], X = V(1, 0, 0), T = V(), B = V(), A = V();
  for (let j = 0; j <= rows; j++) { const t = j / rows, h = t * L - 0.25, q = way.getPointAt(t); way.getTangentAt(t, T); B.crossVectors(T, X).normalize(); A.crossVectors(B, T);
    const ring = h / (0.105 + 0.02 * Math.sin(h * 3)), f = ring - Math.floor(ring), rad = (0.098 - 0.022 * smooth(0, 3.6, h) + 0.095 * Math.exp(-Math.max(0, h) * 3.2)) * (1 + 0.075 * (1 - f));
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, w = rad * (1 + 0.05 * Math.sin(a * 3 + h * 2)); P.push(q.x + (A.x * Math.cos(a) + B.x * Math.sin(a)) * w, q.y + (A.y * Math.cos(a) + B.y * Math.sin(a)) * w, q.z + (A.z * Math.cos(a) + B.z * Math.sin(a)) * w);
      const l = (0.58 + 0.42 * smooth(0, 0.35, f)) * (0.72 + 0.28 * smooth(-0.1, 0.5, h)) * (0.93 + 0.14 * Math.sin(a * 5 + j)); K.push(0.375 * l, 0.315 * l, 0.245 * l); Q.push(a * 0.1, h); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const trunk = new THREE.BufferGeometry(); trunk.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); trunk.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); trunk.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); trunk.setIndex(I); trunk.computeVertexNormals();
  return { crown: BGU.mergeGeometries(crown.map(g => { const h = g.index ? g : BGU.mergeVertices(g); return h; })), trunk };
}

// One tuft of marram: long thin blades, most of them bent over, some of them last year's.
export function tuft(seed, blades, segs = 4) {
  const r = rng(seed), s = strip(), c = new THREE.Color(), t = new THREE.Color();
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4 + r(), out = V(Math.sin(a), 0, Math.cos(a)), side = V(out.z, 0, -out.x), h = 0.20 + 0.32 * r(), lean = 0.10 + 0.95 * r() * r(), w = 0.0042 + 0.0026 * r(), k = 0.05 * Math.sqrt(r()), old = r() < 0.3, ph = r() * 1.5;
    c.setRGB(...(old ? [0.30, 0.225, 0.100] : [0.085 + 0.05 * r(), 0.135 + 0.05 * r(), 0.040]), THREE.LinearSRGBColorSpace); t.setRGB(...(old ? [0.45, 0.35, 0.18] : [0.24, 0.255, 0.095]), THREE.LinearSRGBColorSpace);
    let l = null; const n = segs; for (let j = 0; j <= n; j++) { const v = j / n, p = out.clone().multiplyScalar(k + h * lean * v * v); p.y = h * (v - 0.42 * lean * v * v * v); const g = c.clone().lerp(t, v * v).multiplyScalar(0.40 + 0.60 * smooth(0, 0.55, v)), nn = V(0, 0.75, 0).addScaledVector(out, -0.35).normalize(), wv = w * (1 - v * 0.75);
      if (j === n) { const q = s.v(p, nn, g, v * h * 2, ph); s.tri(l[0], q, l[1]); break; }
      const m = [s.v(p.clone().addScaledVector(side, -wv), nn, g, v * h * 2, ph), s.v(p.clone().addScaledVector(side, wv), nn, g, v * h * 2, ph)]; if (l) { s.tri(l[0], m[0], l[1]); s.tri(l[1], m[0], m[1]); } l = m; }
  }
  return s.geo();
}
// Sea oats: a tall stem that nods under its own seed.
export function oats(seed, stems) {
  const r = rng(seed), s = strip(), straw = rgb(0.42, 0.32, 0.155), seedC = rgb(0.50, 0.375, 0.19);
  for (let i = 0; i < stems; i++) {
    const a = r() * 6.28, out = V(Math.sin(a), 0, Math.cos(a)), side = V(out.z, 0, -out.x), root = V((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5), h = 0.85 + 0.45 * r(), nod = 0.16 + 0.22 * r(), ph = r() * 2, n = 7; let l = null;
    const at = v => root.clone().addScaledVector(out, nod * v * v * v * 1.6).setY(h * (v - 0.16 * v ** 5));
    for (let j = 0; j <= n; j++) { const v = j / n, p = at(v), w = 0.0032 * (1 - v * 0.5), nn = V(0, 0.7, 0).addScaledVector(out, -0.5).normalize(), m = [s.v(p.clone().addScaledVector(side, -w), nn, straw, v * 1.2, ph), s.v(p.clone().addScaledVector(side, w), nn, straw, v * 1.2, ph)]; if (l) { s.tri(l[0], m[0], l[1]); s.tri(l[1], m[0], m[1]); } l = m; }
    for (let j = 0; j < 20; j++) { const v = 0.70 + 0.30 * j / 19, p = at(v), q = r() * 6.28, d = side.clone().multiplyScalar(Math.cos(q)).addScaledVector(out, Math.sin(q) * 0.6), L = 0.045 * (1.25 - v) * 2.4 + 0.014, e = p.clone().addScaledVector(d, L); e.y -= 0.035; const m = p.clone().lerp(e, 0.55), w = 0.0065, nn = V(0, 1, 0);
      const x = s.v(p, nn, straw, v * 1.2, ph), y = s.v(m.clone().addScaledVector(UP, w), nn, seedC, v * 1.2, ph), z = s.v(m.clone().addScaledVector(UP, -w), nn, seedC, v * 1.2, ph), k = s.v(e, nn, seedC, v * 1.2, ph); s.tri(x, z, y); s.tri(y, z, k); }
  }
  return s.geo();
}
