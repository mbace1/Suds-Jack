// WHAT GROWS UP HERE: grass the gusts run through, a few flowers in it, and one
// old pine that has leaned away from the wind all its life.
import * as THREE from 'three';
import * as F from './field.js?v=3';
import { C, S, lightAt, air, noise } from './light.js?v=3';
import { sprigs, SHEET } from './stone.js?v=3';
import { hard } from './near.js?v=3';
import { tube, merge } from '../../place/make.js?v=1';
const { rng, smooth, TIER, PINE, DECK } = F, V = (x, y, z) => new THREE.Vector3(x, y, z);
const { texture, uv, dFdx, dFdy, cross, abs, attribute, varying, vertexColor, positionGeometry, positionWorld, cameraPosition, vec2, vec3, float, mix, smoothstep, max, dot, normalize, length, sin, cos } = THREE.TSL;
const W3 = vec3(F.WIND.x, 0, F.WIND.z);

function meadow() {
  const r = rng(7), at = [], bit = [], col = [], idx = [], n = V(), tufts = Math.round(1500 * TIER.density); let made = 0, guard = 0;
  const blade = (x, y, z, h, w, a, lean, c, seed) => { const k = at.length / 3; for (const [s, t] of [[-1, 0], [1, 0], [-0.75, 0.55], [0.75, 0.55], [0, 1]]) { at.push(x, y, z); bit.push(s * w, t, a, h); col.push(c[0], c[1], c[2], lean + seed * 0.0001); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); };
  while (made < tufts && guard++ < tufts * 12) {
    const a = r() * 6.283, d = 1.9 + 21 * Math.pow(r(), 1.75), x = Math.sin(a) * d, z = -Math.cos(a) * d; if (x > DECK.x0 - 0.05 && x < DECK.x1 + 0.05 && z > DECK.z0 - 0.02 && z < DECK.z1 + 0.05) continue;
    F.groundNormal(x, z, n, 0.4); if (n.y < 0.62 || F.n3(x * 0.35, 0, z * 0.35, 5) + 0.25 * r() < 0.36) continue; if (F.ROCKS.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 0.85)) continue;
    if (F.BUSHES.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 0.8)) continue;
    const y = F.land(x, z) - 0.02, tall = (0.19 + 0.28 * F.n3(x * 0.5, 0, z * 0.5, 15)) * (0.75 + 0.6 * r()), dry = smooth(0.35, 0.75, F.n3(x * 0.22, 0, z * 0.22, 25)), m = 7 + (r() * 5 | 0), far = smooth(2.5, 14, d);
    for (let i = 0; i < m; i++) { const b = r() * 6.283, q = 0.10 * Math.sqrt(r()) * (1 + far), s = 0.75 + 0.5 * r(), k = dry * 0.75 + 0.35 * r() - 0.1; blade(x + Math.cos(b) * q, y, z + Math.sin(b) * q, tall * s, 0.0034 + 0.0022 * r() + 0.012 * far, b + r() - 0.5, 0.25 + 0.55 * r(), [0.075 + 0.255 * k, 0.110 + 0.105 * k, 0.022 + 0.044 * k], r()); }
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

// ---- things with leaves: cards off one drawn sheet ---------------------------------------
// aFol: how far it gives to the wind, a phase, how open to the sky, how much sun comes through.
const pile = () => ({ p: [], n: [], uv: [], f: [], i: [] });
function card(B, q, x, y, z, d, u, len, wid, n, give, ph, o0, o1, thin, rows = 2, flip = false, droop = 0) {
  // nothing comes up through the boards
  for (const t of [0, 0.5, 1]) for (const s of [-0.5, 0.5]) { const X = x + d.x * len * t + u.x * s * wid, Z = z + d.z * len * t + u.z * s * wid; if (y < 1 && X > DECK.x0 - 0.02 && X < DECK.x1 + 0.02 && Z > DECK.z0 - 0.02 && Z < DECK.z1 + 0.02) return; }
  const k = B.p.length / 3, cx = q % SHEET.nx, cy = SHEET.ny - 1 - (q / SHEET.nx | 0);
  for (let j = 0; j < rows; j++) { const t = j / (rows - 1); for (const s of [0, 1]) { B.p.push(x + d.x * len * t + u.x * (s - 0.5) * wid, y + d.y * len * t - droop * t * t * len + u.y * (s - 0.5) * wid, z + d.z * len * t + u.z * (s - 0.5) * wid); B.n.push(n.x, n.y, n.z); B.uv.push((cx + 0.012 + (flip ? 1 - s : s) * 0.976) / SHEET.nx, (cy + 0.008 + t * 0.98) / SHEET.ny); B.f.push(give * t, ph, o0 + (o1 - o0) * t, thin); }
    if (j) { const a = k + j * 2 - 2; B.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
}
function leafy(B, name, tex, sway) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2)); g.setAttribute('aFol', new THREE.Float32BufferAttribute(B.f, 4)); g.setIndex(B.i);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false, alphaToCoverage: true }), P0 = positionGeometry, a = attribute('aFol', 'vec4'); m.positionNode = P0.add(sway(P0, a));
  const t = texture(tex, uv()).bias(0.4).toVar(), px = uv().mul(vec2(1536, 1024)), lod = max(float(0), max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))).log2().mul(0.5)), Q = positionWorld, ray = normalize(Q.sub(cameraPosition)).toVar(), face = normalize(cross(dFdx(Q), dFdy(Q)));
  // crisp near; far off, the sheet's own grey goes out as coverage; and a card seen on edge is not there
  const al = t.a.mul(lod.mul(0.02).add(1)).mul(smoothstep(0.05, 0.28, abs(dot(face, ray)))); m.opacityNode = al.sub(0.5).mul(mix(float(1.7), float(1.0), smoothstep(0, 1.0, lod))).add(0.5).clamp();
  const f = varying(a), N = normalize(varying(attribute('normal', 'vec3'))), into = max(dot(ray, S), 0);
  m.colorNode = air(t.rgb.mul(lightAt(Q, N, { wrap: 0.40, thin: 0.55, open: f.z }).mul(f.z.mul(0.45).add(0.62)).add(C.sun.mul(into.pow(6)).mul(f.w).mul(f.z))), Q);
  const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.frustumCulled = false; return mesh;
}
// The bushes: shingled sprigs over a small dark heart. They shiver rather than bend.
function bushes() {
  const r = rng(311), B = pile(), up = V(0, 1, 0), nn = V(), d = V(), u = V(), LOOK = [[0, 0.30, 0.26, 0.80], [1, 0.27, 0.25, 1.15], [2, 0.22, 0.21, 0.85]], rare = 0.45 + 0.55 * TIER.density;
  for (const b of F.BUSHES) { const [cell, long, wide, tall] = LOOK[b.kind], lobes = Array.from({ length: 5 }, (_, i) => { const a = i * 1.257 + r(), D = i ? b.r * (0.42 + 0.22 * r()) : 0, R = b.r * (i ? 0.42 + 0.16 * r() : 0.60); return [b.x + Math.cos(a) * D, b.z + Math.sin(a) * D, R, R * tall * (0.85 + 0.3 * r())]; });
    for (const [cx, cz, R, H] of lobes) { const y0 = F.land(cx, cz) - 0.03, n = Math.round((14 + R * (R + H) * 105) * rare); for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + r() * 0.5, h = Math.pow((i + r()) / n, 0.9), s = Math.sqrt(1 - h * h), out = 0.86 + 0.24 * r(); nn.set(Math.cos(a) * s, h, Math.sin(a) * s); const x = cx + nn.x * R * out, y = y0 + nn.y * H * out, z = cz + nn.z * R * out; if (lobes.some(([X, Z, P, Q]) => X !== cx && ((x - X) / P) ** 2 + ((z - Z) / P) ** 2 + ((y - y0) / Q) ** 2 < 0.55)) continue;
      d.copy(nn).multiplyScalar(0.75).addScaledVector(up, 0.62); d.x += (r() - 0.5) * 0.5; d.z += (r() - 0.5) * 0.5; d.normalize(); u.crossVectors(d, V(r() - 0.5, r() - 0.5, r() - 0.5).addScaledVector(nn, 0.9)).normalize();
      const L = long * (0.75 + 0.5 * r()) * (0.8 + 0.5 * b.r), w = wide * (0.8 + 0.4 * r()) * (0.8 + 0.5 * b.r), o = 0.25 + 0.55 * h; nn.addScaledVector(up, 0.5).normalize(); card(B, cell, x - d.x * L * 0.72, y - d.y * L * 0.72, z - d.z * L * 0.72, d, u, L, w, nn, 0.05 + 0.10 * h, r(), o * 0.30, Math.min(1, o + 0.30), 0.55, 2, r() < 0.5); } } }
  return B;
}
// And the short grass between everything, two cards to a tuft.
function sward(B) {
  const r = rng(1207), n = V(), d = V(), u = V(), want = Math.round(2300 * TIER.density); let made = 0, guard = 0;
  while (made < want && guard++ < want * 10) { const a = r() * 6.283, D = 1.9 + 15 * Math.pow(r(), 1.5), x = Math.sin(a) * D, z = -Math.cos(a) * D; if (x > DECK.x0 - 0.16 && x < DECK.x1 + 0.16 && z > DECK.z0 - 0.16 && z < DECK.z1 + 0.16) continue;
    F.groundNormal(x, z, n, 0.4); if (n.y < 0.66 || F.ROCKS.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 0.85) || F.BUSHES.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 0.7)) continue;
    const k = F.n3(x * 0.35, 0, z * 0.35, 5); if (k + 0.30 * r() < 0.30) continue; const dry = r() < smooth(0.30, 0.66, F.n3(x * 0.22, 0, z * 0.22, 25)), y = F.land(x, z) - 0.02, h = (0.10 + 0.17 * k) * (0.75 + 0.6 * r()) * (1 + 0.35 * smooth(4, 14, D)), w = h * (1.15 + 0.5 * r()) + 0.05, q = r() * 3.14;
    for (const e of [0, 1.45]) { u.set(Math.cos(q + e), 0, Math.sin(q + e)); d.set((r() - 0.5) * 0.35, 1, (r() - 0.5) * 0.35).normalize(); card(B, dry ? 4 : 3, x, y, z, d, u, h, w, V(n.x * 0.5, 1, n.z * 0.5).normalize(), h, q, 0.30, 0.95, 0.8, 3, r() < 0.5); } made++; }
  return made;
}
const inGust = (P0, a) => { const G = F.gustNode(P0.xz).toVar(), sh = sin(F.uTime.mul(6.5).add(a.y.mul(40)).add(P0.x.mul(3))).mul(G).mul(a.x).mul(0.10); return W3.mul(G.mul(a.x).mul(0.85)).add(vec3(sh, G.mul(G).mul(a.x).mul(-0.30), sh.negate())); };

// The pine. A trunk that went up, thought better of it, and went along; the
// needles lie in flat shelves, as they do on every pine that lives in wind.
function pine(tex) {
  const r = rng(88), gy = F.land(PINE.x, PINE.z), bark = [0.120, 0.078, 0.056], wood = [];
  const spline = (pts, n) => new THREE.CatmullRomCurve3(pts).getPoints(n), limb = (pts, a, b, s = 9, n = 14) => { const p = spline(pts, n); wood.push(tube(p, t => (a + (b - a) * Math.pow(t, 0.8)) * (1 + 0.10 * Math.sin(t * 23 + a * 90)), s, bark, 1)); return p; };
  const trunk = limb([V(PINE.x - 0.05, gy - 0.35, PINE.z + 0.05), V(PINE.x, gy + 0.25, PINE.z), V(PINE.x - 0.18, 0.75, PINE.z + 0.05), V(PINE.x + 0.02, 1.55, PINE.z - 0.10), V(PINE.x + 0.42, 2.20, PINE.z - 0.18), V(PINE.x + 0.50, 2.85, PINE.z - 0.30), V(PINE.x + 1.02, 3.42, PINE.z - 0.36), V(PINE.x + 1.75, 3.72, PINE.z - 0.50)], 0.155, 0.030, 12, 30);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; limb([V(PINE.x, gy + 0.10, PINE.z), V(PINE.x + Math.cos(a) * 0.22, gy + 0.02, PINE.z + Math.sin(a) * 0.22), V(PINE.x + Math.cos(a) * 0.55, gy - 0.12, PINE.z + Math.sin(a) * 0.55)], 0.075, 0.018, 7, 6); }
  const shelves = [];                                   // where, how wide, how deep
  const bough = (t, to, shelf) => { const p = trunk[Math.round(t * 30)], q = V(...to), m = p.clone().lerp(q, 0.5); m.y += 0.10; const pts = limb([p, m, q], 0.050, 0.013, 7, 9); shelf.forEach(([k, rad, lift]) => { const c = pts[Math.round(k * 9)].clone(); c.y += lift; shelves.push([c, rad]); }); };
  const X = PINE.x, Z = PINE.z;
  bough(0.52, [X - 1.05, 2.18, Z + 0.35], [[1, 0.46, 0.06], [0.6, 0.34, 0.09]]); bough(0.62, [X + 1.42, 2.62, Z - 0.75], [[1, 0.50, 0.05], [0.66, 0.42, 0.08]]); bough(0.70, [X - 0.55, 3.02, Z - 0.75], [[1, 0.52, 0.07], [0.5, 0.36, 0.1]]); bough(0.76, [X + 0.30, 3.12, Z + 0.62], [[1, 0.44, 0.07]]);
  bough(0.84, [X + 2.05, 3.22, Z - 0.05], [[1, 0.50, 0.06], [0.62, 0.40, 0.08]]); bough(0.90, [X + 0.75, 3.88, Z - 0.45], [[1, 0.55, 0.06]]); bough(0.95, [X + 2.55, 3.72, Z - 0.95], [[1, 0.52, 0.05], [0.55, 0.50, 0.08]]); shelves.push([trunk[30].clone().add(V(0.05, 0.08, 0)), 0.50], [trunk[27].clone().add(V(-0.1, 0.18, 0)), 0.45]);
  const B = pile(), d = V(), u = V(), nn = V();
  for (const [c, R] of shelves) { const n = Math.round(R * R * (120 + 110 * TIER.density)); for (let i = 0; i < n; i++) { const a = i * 2.39996 + r() * 0.6, e = Math.sqrt((i + r()) / n), x = c.x + Math.cos(a) * e * R * 1.15, z = c.z + Math.sin(a) * e * R, y = c.y + 0.10 * (1 - e * e) + 0.05 * (r() - 0.5) - 0.06 * e;
    if (i % 3 === 0) wood.push(tube([V(c.x + (x - c.x) * 0.15, c.y - 0.05, c.z + (z - c.z) * 0.15), V((c.x + x) / 2, c.y - 0.02, (c.z + z) / 2), V(x, y, z)], t => 0.007 * (1.2 - t), 4, bark, 1));
    d.set(Math.cos(a) * e * 0.9 + (r() - 0.5) * 0.9, 0.30 + 0.8 * r(), Math.sin(a) * e * 0.9 + (r() - 0.5) * 0.9).normalize(); u.crossVectors(d, V(r() - 0.5, r() - 0.5, r() - 0.5)).normalize(); nn.set(Math.cos(a) * e * 0.5, 0.9, Math.sin(a) * e * 0.5).normalize(); const L = 0.24 + 0.10 * r(); card(B, 5, x - d.x * L * 0.35, y - d.y * L * 0.35, z - d.z * L * 0.35, d, u, L, L * 1.05, nn, 1, r(), 0.35, 0.95, 0.5, 2, r() < 0.5); } }
  const sway = (P0) => { const h = smoothstep(0.6, 3.6, P0.y), G = F.gustNode(vec2(PINE.x, PINE.z)); return W3.mul(G.mul(0.070).add(sin(F.uTime.mul(1.15)).mul(G).mul(0.022))).mul(h.mul(h)); };
  const trunkMesh = new THREE.Mesh(merge(wood), hard({ sway: sway(positionGeometry) })); trunkMesh.name = 'pine'; trunkMesh.frustumCulled = false;
  const needles = leafy(B, 'needles', tex, (P0, a) => { const fl = sin(F.uTime.mul(5).add(a.y.mul(40))).mul(F.gustNode(vec2(PINE.x, PINE.z))).mul(0.014).mul(a.x); return sway(P0).add(vec3(fl, fl.mul(0.6), 0)); }); return { trunkMesh, needles };
}
export async function create({ scene, renderer }) {
  const tex = sprigs(Math.min(8, renderer?.getMaxAnisotropy?.() || 4)); await 0; const g = meadow(), B = bushes(), n = sward(B), b = leafy(B, 'bushes', tex, inGust); await 0; const p = pine(tex); scene.add(g.mesh, b, p.trunkMesh, p.needles);
  return { tufts: g.tufts + n, grass: g.mesh, bushes: b, pine: p.needles };
}
