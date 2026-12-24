// WHAT GROWS UP HERE: grass the gusts run through, a few flowers in it, and one
// old pine that has leaned away from the wind all its life.
import * as THREE from 'three';
import * as F from './field.js?v=2';
import { C, S, lightAt, air, noise } from './light.js?v=2';
import { hard } from './near.js?v=2';
import { tube, merge } from '../../place/make.js?v=1';
const { rng, smooth, TIER, PINE, DECK } = F, V = (x, y, z) => new THREE.Vector3(x, y, z);
const { attribute, varying, vertexColor, positionGeometry, positionWorld, cameraPosition, vec2, vec3, float, mix, smoothstep, max, dot, normalize, length, sin, cos } = THREE.TSL;
const W3 = vec3(F.WIND.x, 0, F.WIND.z);

function meadow() {
  const r = rng(7), at = [], bit = [], col = [], idx = [], n = V(), tufts = Math.round(3000 * TIER.density); let made = 0, guard = 0;
  const blade = (x, y, z, h, w, a, lean, c, seed) => { const k = at.length / 3; for (const [s, t] of [[-1, 0], [1, 0], [-0.75, 0.55], [0.75, 0.55], [0, 1]]) { at.push(x, y, z); bit.push(s * w, t, a, h); col.push(c[0], c[1], c[2], lean + seed * 0.0001); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); };
  while (made < tufts && guard++ < tufts * 12) {
    const a = r() * 6.283, d = 1.9 + 21 * Math.pow(r(), 1.75), x = Math.sin(a) * d, z = -Math.cos(a) * d; if (x > DECK.x0 - 0.05 && x < DECK.x1 + 0.05 && z > DECK.z0 - 0.02 && z < DECK.z1 + 0.05) continue;
    F.groundNormal(x, z, n, 0.4); if (n.y < 0.62 || F.n3(x * 0.35, 0, z * 0.35, 5) + 0.25 * r() < 0.36) continue; if (F.ROCKS.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 0.85)) continue;
    if (F.BUSHES.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 0.8)) continue;
    const y = F.land(x, z) - 0.02, tall = (0.19 + 0.28 * F.n3(x * 0.5, 0, z * 0.5, 15)) * (0.75 + 0.6 * r()), dry = smooth(0.35, 0.75, F.n3(x * 0.22, 0, z * 0.22, 25)), m = 7 + (r() * 5 | 0), far = smooth(5, 20, d);
    for (let i = 0; i < m; i++) { const b = r() * 6.283, q = 0.10 * Math.sqrt(r()) * (1 + far), s = 0.75 + 0.5 * r(), k = dry * 0.75 + 0.35 * r() - 0.1; blade(x + Math.cos(b) * q, y, z + Math.sin(b) * q, tall * s, 0.0032 + 0.0024 * r() + 0.010 * far, b + r() - 0.5, 0.25 + 0.55 * r(), [0.075 + 0.255 * k, 0.110 + 0.105 * k, 0.022 + 0.044 * k], r()); }
    if (r() < 0.10 && d < 11) { const c = [[0.10, 0.12, 0.62], [0.72, 0.70, 0.62], [0.70, 0.46, 0.05]][r() * 3 | 0]; for (let j = 0; j < 3; j++) { const b = r() * 6.283, q = 0.13 * r(), h = tall * (0.55 + 0.35 * r()), X = x + Math.cos(b) * q, Z = z + Math.sin(b) * q; blade(X, y, Z, h, 0.0016, b, 0.15, [0.08, 0.12, 0.03], 0); const k = at.length / 3; for (let e = 0; e < 5; e++) { const g = e / 5 * 6.283, L = 0.013 + 0.004 * r(), w = 0.011, base = at.length / 3; for (const [px, pz] of [[0, 0], [Math.cos(g - 0.42) * L, Math.sin(g - 0.42) * L], [Math.cos(g + 0.42) * L, Math.sin(g + 0.42) * L]]) { at.push(X + px, y + 0.003 * (px ? 1 : 0), Z + pz); bit.push(0, 1, b, h); col.push(c[0], c[1], c[2], 0.15); } idx.push(base, base + 1, base + 2); } } }
    made++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), P0 = positionGeometry, b = attribute('aBit', 'vec4'), c = attribute('aCol', 'vec4'), t = F.uTime, G = F.gustNode(P0.xz).toVar(), up = b.y.mul(b.y), dir = vec3(cos(b.z), 0, sin(b.z)), sd = vec3(sin(b.z).negate(), 0, cos(b.z));
  const press = G.mul(0.95).add(sin(t.mul(3.6).add(b.z.mul(5)).add(P0.x.mul(2))).mul(G).mul(0.13)).min(1.15), off = dir.mul(c.w.mul(0.55)).add(W3.mul(press)).mul(up).mul(b.w), stand = float(1).sub(press.mul(press).mul(up).mul(0.36));
  m.positionNode = P0.add(off).add(vec3(0, b.w.mul(b.y).mul(stand), 0)).add(sd.mul(b.x));
  const tip = varying(b.y), bend = varying(press), N = normalize(varying(dir.mul(0.55)).add(vec3(0, 0.75, 0)).add(W3.mul(bend.mul(0.25)))), Q = positionWorld;
  m.colorNode = air(varying(c).xyz.mul(tip.mul(0.95).add(0.30)).mul(lightAt(Q, N, { wrap: 0.4, thin: 0.6, open: tip.mul(0.6).add(0.4) })).add(C.sun.mul(max(dot(normalize(Q.sub(cameraPosition)), S), 0).pow(5)).mul(tip.mul(tip)).mul(varying(c).xyz).mul(0.75)), Q);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'grass'; mesh.frustumCulled = false; return { mesh, tufts: made };
}

// The bushes: a dark heart so you cannot see through one, and leaves standing
// off it, brightest at the tips. They shiver in a gust rather than bend.
function bushes() {
  const r = rng(311), at = [], bit = [], col = [], idx = [], mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), q = V(), nn = V(), s1 = V(), up = V(0, 1, 0);
  const LOOKS = [[[0.030, 0.056, 0.034], [0.110, 0.165, 0.092], 0.078, 0.0110], [[0.026, 0.056, 0.016], [0.100, 0.170, 0.038], 0.054, 0.0180], [[0.070, 0.036, 0.018], [0.265, 0.082, 0.034], 0.038, 0.0150]], rare = 1 / Math.sqrt(0.15 + 0.85 * TIER.density);
  for (const b of F.BUSHES) {
    const [dark, tip, long, wide] = LOOKS[b.kind], lobes = Array.from({ length: 5 }, (_, i) => { const a = i * 1.257 + r(), d = i ? b.r * (0.42 + 0.22 * r()) : 0, R = b.r * (i ? 0.42 + 0.16 * r() : 0.60); return [b.x + Math.cos(a) * d, b.z + Math.sin(a) * d, R, R * (b.kind === 2 ? 0.85 : b.kind ? 1.30 : 1.0) * (0.85 + 0.3 * r())]; }), high = Math.max(...lobes.map(l => l[3]));
    for (const [cx, cz, R, H] of lobes) {
      const y0 = F.land(cx, cz) - 0.03, heart = new THREE.IcosahedronGeometry(1, 1), hp = heart.attributes.position, k0 = at.length / 3; for (let i = 0; i < hp.count; i++) { at.push(cx + hp.getX(i) * R * 0.86, y0 + Math.max(-0.2, hp.getY(i)) * H * 0.86, cz + hp.getZ(i) * R * 0.86); bit.push(0, 0.5, Math.max(0, hp.getY(i)) * H / high, 0); const c = mixc(dark, [0, 0, 0], 0.80); col.push(...c, hp.getY(i) * 0.5); idx.push(k0 + i); }
      const n = Math.round(R * (R + H) * (b.kind === 2 ? 1500 : 1200) / (rare * rare)); for (let i = 0; i < n; i++) {
        const a = r() * 6.283, h = Math.pow(r(), 0.85), s = Math.sqrt(1 - h * h), out = 0.84 + 0.20 * r(); nn.set(Math.cos(a) * s, h, Math.sin(a) * s); q.set(cx + nn.x * R * out, y0 + nn.y * H * out, cz + nn.z * R * out); if (lobes.some(([X, Z, P, Q]) => X !== cx && ((q.x - X) / P) ** 2 + ((q.z - Z) / P) ** 2 + ((q.y - y0) / Q) ** 2 < 0.62)) continue;
        nn.addScaledVector(up, b.kind ? 0.35 : 0.8); nn.x += (r() - 0.5) * 1.1; nn.y += (r() - 0.5) * 0.7; nn.z += (r() - 0.5) * 1.1; nn.normalize(); s1.crossVectors(nn, up).normalize().applyAxisAngle(nn, r() * 3.14);
        const L = long * (0.7 + 0.6 * r()) * rare, w = wide * (0.8 + 0.4 * r()) * rare, k = at.length / 3, sd = r(), tall = (q.y - y0) / high, bloom = b.kind === 1 && h > 0.35 && r() < 0.085, c0 = mixc(dark, tip, 0.15 + 0.35 * sd), c1 = bloom ? [0.62, 0.075 + 0.08 * sd, 0.20] : mixc(dark, tip, 0.55 + 0.45 * sd);
        const pieces = bloom ? 5 : 1; for (let e = 0; e < pieces; e++) { if (bloom) { s1.applyAxisAngle(nn, 1.257); q.addScaledVector(s1, 0.004); } const m = at.length / 3, lift = bloom ? 0.35 : 1, side = bloom ? 0.8 : 0, P = (l, x, t, c) => { at.push(q.x + nn.x * L * l * lift + s1.x * (x * w + L * l * side), q.y + nn.y * L * l * lift + s1.y * (x * w + L * l * side), q.z + nn.z * L * l * lift + s1.z * (x * w + L * l * side)); bit.push(t, sd, tall, bloom ? 1 : 0); col.push(...c, h); }; P(0, 0, 0.2, bloom ? c1 : c0); P(0.5, 1, 0.7, c1); P(0.5, bloom ? -0.4 : -1, 0.7, c1); P(1, 0, 1, c1); idx.push(m, m + 1, m + 2, m + 1, m + 3, m + 2); }
      } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), P0 = positionGeometry, b = attribute('aBit', 'vec4'), c = attribute('aCol', 'vec4'), G = F.gustNode(P0.xz).toVar(), sh = sin(F.uTime.mul(8).add(b.y.mul(40)).add(P0.x.mul(3))).mul(G).mul(b.x).mul(0.007);
  m.positionNode = P0.add(W3.mul(G.mul(b.z).mul(b.z).mul(0.055))).add(vec3(sh, sh.mul(0.5), sh.negate()));
  const f = varying(b), K = varying(c), Q = positionWorld, N = normalize(vec3(sin(f.y.mul(6.28)).mul(0.7), K.w.mul(0.9).add(0.35), sin(f.y.mul(6.28).add(1.57)).mul(0.7))), open = f.z.clamp().mul(0.65).add(0.25).mul(f.x.mul(0.45).add(0.55));
  m.colorNode = air(K.xyz.mul(lightAt(Q, N, { wrap: 0.35, thin: 0.55, open })).add(C.sun.mul(max(dot(normalize(Q.sub(cameraPosition)), S), 0).pow(6)).mul(K.xyz).mul(f.x).mul(0.8)), Q);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'bushes'; mesh.frustumCulled = false; return mesh;
}

// The pine. A trunk that went up, thought better of it, and went along; the
// needles lie in flat shelves, as they do on every pine that lives in wind.
function pine() {
  const r = rng(88), gy = F.land(PINE.x, PINE.z), bark = [0.120, 0.078, 0.056], wood = [], at = [], bit = [], idx = [];
  const spline = (pts, n) => new THREE.CatmullRomCurve3(pts).getPoints(n), limb = (pts, a, b, s = 9, n = 14) => { const p = spline(pts, n); wood.push(tube(p, t => (a + (b - a) * Math.pow(t, 0.8)) * (1 + 0.10 * Math.sin(t * 23 + a * 90)), s, bark, 1)); return p; };
  const trunk = limb([V(PINE.x - 0.05, gy - 0.35, PINE.z + 0.05), V(PINE.x, gy + 0.25, PINE.z), V(PINE.x - 0.18, 0.75, PINE.z + 0.05), V(PINE.x + 0.02, 1.55, PINE.z - 0.10), V(PINE.x + 0.42, 2.20, PINE.z - 0.18), V(PINE.x + 0.50, 2.85, PINE.z - 0.30), V(PINE.x + 1.02, 3.42, PINE.z - 0.36), V(PINE.x + 1.75, 3.72, PINE.z - 0.50)], 0.155, 0.030, 12, 30);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; limb([V(PINE.x, gy + 0.10, PINE.z), V(PINE.x + Math.cos(a) * 0.22, gy + 0.02, PINE.z + Math.sin(a) * 0.22), V(PINE.x + Math.cos(a) * 0.55, gy - 0.12, PINE.z + Math.sin(a) * 0.55)], 0.075, 0.018, 7, 6); }
  const shelves = [];                                       // where, how wide, how deep
  const bough = (t, to, shelf) => { const p = trunk[Math.round(t * 30)], q = V(...to), m = p.clone().lerp(q, 0.5); m.y += 0.10; const pts = limb([p, m, q], 0.050, 0.013, 7, 9); shelf.forEach(([k, rad, lift]) => { const c = pts[Math.round(k * 9)].clone(); c.y += lift; shelves.push([c, rad]); }); };
  const X = PINE.x, Z = PINE.z;
  bough(0.52, [X - 1.05, 2.18, Z + 0.35], [[1, 0.46, 0.06], [0.6, 0.34, 0.09]]); bough(0.62, [X + 1.42, 2.62, Z - 0.75], [[1, 0.50, 0.05], [0.66, 0.42, 0.08]]); bough(0.70, [X - 0.55, 3.02, Z - 0.75], [[1, 0.52, 0.07], [0.5, 0.36, 0.1]]); bough(0.76, [X + 0.30, 3.12, Z + 0.62], [[1, 0.44, 0.07]]);
  bough(0.84, [X + 2.05, 3.22, Z - 0.05], [[1, 0.50, 0.06], [0.62, 0.40, 0.08]]); bough(0.90, [X + 0.75, 3.88, Z - 0.45], [[1, 0.55, 0.06]]); bough(0.95, [X + 2.55, 3.72, Z - 0.95], [[1, 0.52, 0.05], [0.55, 0.50, 0.08]]); shelves.push([trunk[30].clone().add(V(0.05, 0.08, 0)), 0.50], [trunk[27].clone().add(V(-0.1, 0.18, 0)), 0.45]);
  for (const [c, R] of shelves) { const n = Math.round(R * R * 520 * (0.45 + 0.55 * TIER.density)); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, x = c.x + Math.cos(a) * d * 1.15, z = c.z + Math.sin(a) * d, y = c.y + 0.10 * (1 - (d / R) ** 2) + 0.05 * (r() - 0.5) - 0.06 * (d / R), sd = r(), edge = d / R;
    if (i % 9 === 0) wood.push(tube([V(c.x + (x - c.x) * 0.15, c.y - 0.05, c.z + (z - c.z) * 0.15), V((c.x + x) / 2, c.y - 0.02, (c.z + z) / 2), V(x, y, z)], t => 0.007 * (1.2 - t), 4, bark, 1));
    for (let k = 0; k < 11; k++) { const b = r() * 6.283, e = 0.15 + 1.0 * r(), L = 0.085 + 0.055 * r(), dx = Math.cos(b) * Math.cos(e) + Math.cos(a) * 0.35 * edge, dy = Math.sin(e), dz = Math.sin(b) * Math.cos(e) + Math.sin(a) * 0.35 * edge, w = 0.0058, q = at.length / 3, px = -Math.sin(b) * w, pz = Math.cos(b) * w; at.push(x - px, y, z - pz, x + px, y, z + pz, x + dx * L, y + dy * L, z + dz * L); for (const v of [0, 0, 1]) bit.push(v, sd, (y - c.y + 0.10) / 0.22, k / 11); idx.push(q, q + 1, q + 2); } } }
  const sway = (P0) => { const h = smoothstep(0.6, 3.6, P0.y), G = F.gustNode(vec2(PINE.x, PINE.z)); return W3.mul(G.mul(0.070).add(sin(F.uTime.mul(1.15)).mul(G).mul(0.022))).mul(h.mul(h)); };
  const trunkMesh = new THREE.Mesh(merge(wood), hard({ sway: sway(positionGeometry) })); trunkMesh.name = 'pine'; trunkMesh.frustumCulled = false;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), b = attribute('aBit', 'vec4'), P0 = positionGeometry, fl = sin(F.uTime.mul(5).add(b.y.mul(40))).mul(F.gustNode(vec2(PINE.x, PINE.z))).mul(0.010).mul(b.x); m.positionNode = P0.add(sway(P0)).add(vec3(fl, fl.mul(0.6), 0));
  const f = varying(b), Q = positionWorld, N = normalize(vec3(sin(f.w.mul(6.28)).mul(0.5), 0.85, cos(f.w.mul(6.28)).mul(0.5))), green = mix(vec3(0.016, 0.042, 0.018), vec3(0.072, 0.125, 0.030), f.x.mul(0.6).add(f.y.mul(0.4))), deep = f.z.clamp().mul(0.75).add(0.25);
  m.colorNode = air(green.mul(lightAt(Q, N, { wrap: 0.35, thin: 0.55, open: deep })).mul(deep).add(C.sun.mul(max(dot(normalize(Q.sub(cameraPosition)), S), 0).pow(8)).mul(green).mul(f.x).mul(0.9)), Q);
  const needles = new THREE.Mesh(g, m); needles.name = 'needles'; needles.frustumCulled = false; return { trunkMesh, needles };
}
export async function create({ scene }) { const g = meadow(), b = bushes(); await 0; const p = pine(); scene.add(g.mesh, b, p.trunkMesh, p.needles); return { tufts: g.tufts, grass: g.mesh, bushes: b, pine: p.needles }; }
