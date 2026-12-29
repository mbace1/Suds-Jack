// WHAT IS BY YOU. A bench with a hide on it, a kick-sled, the hole in the ice and
// its ladder, five lanterns frozen in a bucket, and the sauna at the end of the
// boards. All of it is drawn a second time upside down, for the clear ice.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, S, lightAt, air, noise, uFlame } from './light.js?v=1';
import { kind, board, boulder } from '../../cove/js/solid.js?v=6';
import { tint, tube, lathe, merge } from '../../place/make.js?v=5';
const { attribute, varying, positionWorld, normalWorld, cameraPosition, vertexColor, uv, vec2, vec3, float, mix, smoothstep, step, max, abs, dot, normalize, length, reflect, Fn } = THREE.TSL;
const V = (x, y, z) => new THREE.Vector3(x, y, z), { rng, n3, HOLE, SAUNA, BENCH, SLED } = F;
// what a thing is made of
const WOOD = 0, STEEL = 1, SNOW = 2, FUR = 3, GLASS = 4, ICE = 5, FLAME = 6;
const PINE = [0.34, 0.215, 0.115], GREY = [0.27, 0.235, 0.195], TAR = [0.150, 0.095, 0.060], RED = [0.42, 0.050, 0.030], WHITE = [0.80, 0.86, 0.93];
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
const plank = (w, h, d, c, k = WOOD) => tint(kind(board(w, h, d), k), c), rod = (a, b, r, c, k = WOOD, n = 8) => { const d = b.clone().sub(a).setLength(0.001), e = t => t < 0.01 || t > 0.99 ? 0.0005 : r; return tube([a.clone().sub(d), a, a.clone().lerp(b, 0.5), b, b.clone().add(d)], e, n, c, k); };
// snow that has lain a while: a slab with its edges gone round
function drift(w, h, d, seed) { const g = new THREE.BoxGeometry(w, h, d, 12, 3, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const e = Math.min(1, Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)) / 0.30), up = (y + h / 2) / h; y = -h / 2 + up * h * (0.35 + 0.65 * Math.sqrt(Math.max(0, e))) * (0.82 + 0.36 * n3(x * 1.3 + 7, 0, z * 1.3, seed)); const out = 1 + 0.045 * Math.sin(up * 3.14); p.setXYZ(i, x * out, y, z * (1 + 0.02 * Math.sin(up * 3.14))); } g.computeVertexNormals(); return tint(kind(g, SNOW), WHITE); }

function sauna() {
  const L = [], w = 1.8, d = 1.5, r = rng(12), tone = () => { const k = 0.82 + 0.36 * r(); return TAR.map(v => v * k); };
  for (let i = 0; i < 10; i++) { const y = 0.10 + i * 0.225; for (const s of [-1, 1]) { L.push(rod(V(-w - 0.28, y, s * d), V(w + 0.28, y, s * d), 0.122, tone(), WOOD, 9), rod(V(s * w, y + 0.112, -d - 0.28), V(s * w, y + 0.112, d + 0.28), 0.122, tone(), WOOD, 9)); } }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = -1.72 + i * 0.43, h = (1 - Math.abs(x) / 2.05) * 1.18; if (h > 0.05) L.push(at(plank(0.42, h, 0.05, tone()), x, 2.28 + h / 2 - 0.03, s * d)); }
  // roof: boards, and half a metre of winter on them
  const a = 0.52; for (const s of [-1, 1]) { L.push(at(plank(2.55, 0.07, 4.0, GREY), s * 1.09, 2.92, 0, 0, 0, -s * a), at(drift(2.62, 0.44, 4.12, 4 + s), s * 1.20, 3.12, 0, 0, 0, -s * a)); }
  L.push(at(drift(0.95, 0.34, 4.10, 9), 0, 3.66, 0), at(plank(0.46, 1.5, 0.46, [0.21, 0.17, 0.155], STEEL), -0.85, 3.55, -0.55), at(drift(0.52, 0.12, 0.52, 3), -0.85, 4.34, -0.55));
  // door, step, window
  L.push(at(plank(0.82, 1.72, 0.09, PINE), -0.72, 0.98, d + 0.12), at(plank(0.035, 0.30, 0.05, GREY), -0.44, 0.98, d + 0.19), at(plank(1.3, 0.10, 0.62, GREY), -0.72, 0.02, d + 0.50));
  for (const [x, y, W, H] of [[0, 0.33, 0.74, 0.07], [0, -0.33, 0.80, 0.07], [0.34, 0, 0.07, 0.66], [-0.34, 0, 0.07, 0.66], [0, 0, 0.028, 0.62], [0, 0, 0.62, 0.028]]) L.push(at(plank(W, H, 0.10, [0.56, 0.53, 0.48]), 0.62 + x, 1.28 + y, d + 0.13));
  L.push(at(tint(kind(new THREE.PlaneGeometry(0.62, 0.60), GLASS), [1, 1, 1]), 0.62, 1.28, d + 0.125), at(drift(0.78, 0.09, 0.14, 8), 0.62, 1.66, d + 0.13), at(drift(0.80, 0.08, 0.15, 6), 0.62, 0.99, d + 0.14));
  // birch, split and stacked against the wall
  for (let i = 0; i < 26; i++) { const row = i / 7 | 0, x = -1.62 + (i % 7) * 0.0; void x; L.push(at(rod(V(0, 0, -0.17), V(0, 0, 0.17), 0.055 + 0.012 * r(), i % 3 ? [0.52, 0.44, 0.33] : [0.62, 0.60, 0.56], WOOD, 6), 1.62 - 0.11 * (i % 7) - 0.05 * (row % 2) + 0.12, 0.10 + row * 0.105, d + 0.32)); }
  return L.map(g => at(g, SAUNA.x, SAUNA.y - 0.04, SAUNA.z, 0, SAUNA.turn));
}
function boards() {
  const L = [], r = rng(6), s = Math.sin(SAUNA.turn), c = Math.cos(SAUNA.turn), a = V(SAUNA.x - 0.72 * c + 2.45 * s, 0, SAUNA.z + 0.72 * s + 2.45 * c), b = V(HOLE.x - HOLE.w - 0.55, 0, HOLE.z - 0.12), n = Math.floor(a.distanceTo(b) / 0.30), turn = Math.atan2(b.x - a.x, b.z - a.z);
  for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n), e = 0.05, up = Math.atan2(F.groundHeight(p.x - Math.sin(turn) * e, p.z - Math.cos(turn) * e) - F.groundHeight(p.x + Math.sin(turn) * e, p.z + Math.cos(turn) * e), 2 * e), k = 0.85 + 0.3 * r(); L.push(at(at(plank(0.74 + 0.05 * r(), 0.030, 0.17, GREY.map(v => v * k)), 0, 0, 0, up, 0, 0), p.x, F.groundHeight(p.x, p.z) + 0.022, p.z, 0, turn + (r() - 0.5) * 0.09)); }
  return L;
}
function hole() {
  const L = [], x = HOLE.x, z = HOLE.z, w = HOLE.w, d = HOLE.d, r = rng(9);
  for (const s of [-1, 1]) L.push(tube([V(x - w - 0.62, 0.02, z + s * 0.21), V(x - w - 0.20, 0.72, z + s * 0.21), V(x - w + 0.02, 0.84, z + s * 0.21), V(x - w + 0.14, 0.62, z + s * 0.21), V(x - w + 0.17, -0.55, z + s * 0.21)], () => 0.024, 9, PINE));
  for (const y of [-0.16, 0.06, 0.28]) L.push(rod(V(x - w + 0.165, y, z - 0.21), V(x - w + 0.165, y, z + 0.21), 0.019, PINE));
  // what was sawn out of it, stood on edge beside it
  for (const [X, Y, Z, a, s, l] of [[w + 0.40, 0.15, -0.30, 0.3, 0.30, 0.02], [w + 0.46, 0.14, 0.12, -0.2, 0.28, -0.03], [w + 0.33, 0.42, -0.13, 0.7, 0.25, 0.10], [w + 0.78, 0.10, -0.12, 1.1, 0.20, 0.05], [0.35, 0.10, -d - 0.40, 0.5, 0.21, 0.02]]) L.push(at(tint(kind(board(s * 1.35, s, s, 0.028), ICE), [0.44, 0.66, 0.74]), x + X, Y, z + Z, l, a, l * 0.6));
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + r() * 0.4, k = 1.10 + 0.12 * r(); L.push(at(tint(kind(boulder(0.10 + 0.08 * r(), 60 + i, 2, { flat: 0.45, rough: 0.6 }), SNOW), WHITE), x + Math.sign(Math.cos(a)) * Math.min(w * k + 0.12, Math.abs(Math.cos(a)) * (w + 0.55)), 0.015, z + Math.sin(a) * (d + 0.28))); }
  return L;
}
function lanterns() {
  return F.LANTERNS.flatMap((p, i) => { const h = 0.27 + 0.05 * (i % 2), g = lathe([[0.002, 0.05], [0.082, 0.05], [0.088, h], [0.098, h + 0.012], [0.125, h], [0.134, h * 0.5], [0.126, 0.0]], 22, [0.55, 0.72, 0.78], ICE), q = g.attributes.position; for (let j = 0; j < q.count; j++) { const x = q.getX(j), y = q.getY(j), z = q.getZ(j), k = 1 + 0.10 * (n3(x * 16, y * 16, z * 16, 20 + i) - 0.5); q.setXYZ(j, x * k, y, z * k); } g.computeVertexNormals();
    return [at(g, p.x, 0, p.z, 0, i, 0), at(lathe([[0, 0.05], [0.022, 0.05], [0.022, 0.12], [0, 0.122]], 8, [0.8, 0.74, 0.6], SNOW), p.x, 0, p.z), at(lathe([[0, 0.122], [0.008, 0.135], [0.005, 0.155], [0, 0.178]], 8, [1, 1, 1], FLAME), p.x, 0, p.z)]; });
}
function bench() {
  const L = [], X = BENCH.x, Z = BENCH.z, t = -0.12;
  for (const s of [-1, 1]) L.push(at(rod(V(0, 0.0, -0.17), V(0, 0, 0.17), 0.105, [0.40, 0.34, 0.27], WOOD, 12), s * 0.36, 0.10, 0)); L.push(at(plank(1.12, 0.075, 0.36, PINE), 0, 0.243, 0));
  // a reindeer hide, thrown over it
  const g = new THREE.PlaneGeometry(0.98, 0.66, 26, 20).rotateX(-Math.PI / 2), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const a = Math.atan2(z / 0.33, x / 0.49), R = 1 + 0.12 * Math.sin(a * 4 + 1) + 0.07 * Math.sin(a * 7), q = Math.max(Math.abs(x) / 0.49, Math.abs(z) / 0.33), l = Math.hypot(x / 0.49, z / 0.33) || 1; x *= q / l * R; z *= q / l * R; const over = Math.max(0, Math.abs(z) - 0.175), y = 0.290 - over * 0.95 + 0.008 * n3(x * 14, 0, z * 14, 3); p.setXYZ(i, x, y, Math.sign(z) * (Math.min(Math.abs(z), 0.175) + over * 0.24)); const k = F.smooth(0.25, 0.75, n3(x * 4 + 3, 0, z * 5, 8)) * F.smooth(1.0, 0.4, q); col.push(0.50 - 0.28 * k, 0.44 - 0.27 * k, 0.37 - 0.25 * k); }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); L.push(at(kind(g, FUR), -0.08, 0, 0, 0, 0.05));
  // a birch cup, and a pot that was hot a minute ago
  L.push(at(lathe([[0.0, 0.0], [0.030, 0.0], [0.046, 0.016], [0.050, 0.042], [0.045, 0.045], [0.040, 0.020], [0, 0.010]], 20, [0.44, 0.27, 0.13]), 0.42, 0.283, 0.05), at(plank(0.075, 0.012, 0.030, [0.44, 0.27, 0.13]), 0.50, 0.322, 0.05));
  L.push(at(lathe([[0, 0], [0.066, 0], [0.072, 0.012], [0.058, 0.115], [0.044, 0.140], [0.046, 0.146], [0.020, 0.160], [0.010, 0.172], [0, 0.174]], 24, [0.030, 0.085, 0.19], STEEL), 0.70, 0.0, 0.14), at(tube([V(0.062, 0.035, 0), V(0.095, 0.065, 0), V(0.118, 0.125, 0)], k => 0.013 - 0.004 * k, 8, [0.030, 0.085, 0.19], STEEL), 0.70, 0, 0.14), at(tube([V(-0.05, 0.125, 0), V(-0.098, 0.115, 0), V(-0.095, 0.05, 0), V(-0.066, 0.035, 0)], () => 0.0065, 7, [0.03, 0.03, 0.035], STEEL), 0.70, 0, 0.14));
  return L.map(q => at(q, X, 0, Z, 0, t));
}
function sled() {
  const L = []; for (const s of [-1, 1]) { const x = s * 0.19; L.push(tube([V(x, 0.012, 1.02), V(x, 0.012, 0.3), V(x, 0.012, -0.55), V(x, 0.045, -0.82), V(x, 0.16, -0.99), V(x, 0.30, -1.02)], () => 0.0105, 7, [0.10, 0.10, 0.11], STEEL), rod(V(x, 0.02, 0.02), V(x, 0.95, 0.20), 0.0155, PINE), rod(V(x, 0.02, -0.58), V(x, 0.42, -0.46), 0.0145, PINE), rod(V(x, 0.42, -0.50), V(x, 0.42, 0.12), 0.0145, PINE), rod(V(x, 0.30, -1.02), V(x, 0.41, -0.50), 0.010, [0.10, 0.10, 0.11], STEEL)); }
  for (let i = 0; i < 4; i++) L.push(at(plank(0.44, 0.016, 0.088, RED), 0, 0.445, -0.46 + i * 0.098)); L.push(rod(V(-0.29, 0.95, 0.20), V(0.29, 0.95, 0.20), 0.0165, RED), rod(V(-0.19, 0.62, 0.137), V(0.19, 0.62, 0.137), 0.011, PINE)); for (const s of [-1, 1]) L.push(rod(V(s * 0.29, 0.95, 0.20), V(s * 0.19, 0.95, 0.20), 0.0205, [0.03, 0.03, 0.03], FUR));
  return L.map(g => at(g, SLED.x, 0, SLED.z, 0, SLED.turn));
}

function material(over) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    if (over) positionWorld.y.greaterThan(0.004).discard();
    const W = positionWorld.toVar(), P = over ? vec3(W.x, W.y.negate(), W.z) : W, N0 = normalize(normalWorld).toVar(), N1 = over ? vec3(N0.x, N0.y.negate(), N0.z) : N0, k = varying(attribute('aKind', 'float')).toVar(), is = v => smoothstep(0.5, 0.4, abs(k.sub(v))), base = vertexColor().rgb.toVar(), u = uv();
    const steel = is(STEEL), snow = is(SNOW), fur = is(FUR), glass = is(GLASS), ice = is(ICE), flame = is(FLAME), wood = is(WOOD), g = noise(vec2(u.x.mul(1.3), u.y.mul(9))).toVar(), f = noise(P.xz.add(P.y.mul(0.6)).mul(3.1)).toVar(), hair = noise(vec2(P.x.mul(3.4), P.z.mul(11))).toVar();
    const N = normalize(N1.add(f.baa.sub(0.5).mul(snow.mul(0.45).add(ice.mul(0.5)))).add(hair.baa.sub(0.5).mul(fur.mul(0.9)))).toVar(), V_ = normalize(cameraPosition.sub(P)).toVar();
    base.mulAssign(mix(float(1), g.r.mul(0.75).add(0.58), wood)); base.mulAssign(mix(float(1), hair.r.mul(0.9).add(0.55), fur));
    // hoar on whatever looks up
    const rime = smoothstep(0.55, 0.95, N.y).mul(smoothstep(0.40, 0.62, f.r.mul(0.6).add(g.g.mul(0.4)))).mul(wood.mul(0.65).add(steel.mul(0.20))); base.assign(mix(base, vec3(0.72, 0.79, 0.87), rime));
    const E = lightAt(P, N, { wrap: 0.10, thin: 0, open: smoothstep(-0.1, 0.45, P.y).mul(0.35).add(0.65).mul(N.y.mul(0.2).add(0.8)) }).toVar(), out = base.mul(E).toVar();
    const R = reflect(V_.negate(), N), sp = max(dot(R, S), 0); out.addAssign(C.sun.mul(sp.pow(50)).mul(steel.mul(0.30).add(ice.mul(0.5)).add(wood.mul(0.02))));
    // light that has gone some way through ice, from the sun or from a candle inside
    const inside = F.LANTERNS.reduce((a, L) => { const c = vec3(L.x, 0.15, L.z).sub(P); return a.add(smoothstep(0.19, 0.06, length(vec2(c.x, c.z))).mul(smoothstep(0.24, 0.0, abs(c.y)))); }, float(0)).toVar();
    out.addAssign(ice.mul(C.sun.mul(vec3(0.10, 0.17, 0.19)).mul(max(dot(V_.negate(), S), 0).pow(2).mul(0.8).add(0.12)).add(C.lamp.mul(uFlame).mul(inside).mul(f.r.mul(1.1).add(0.65)).mul(2.1))));
    out.assign(mix(out, C.room.mul(noise(u.mul(0.35)).r.mul(0.7).add(0.35)).mul(smoothstep(-0.2, 0.7, u.y).mul(-0.35).add(1)), glass)); out.assign(mix(out, vec3(6.5, 3.4, 1.0).mul(uFlame), flame));
    return air(out, P);
  })(); return m;
}
// and the sun lays all of it down along the ice
function shade(g) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, side: THREE.DoubleSide }), p = attribute('position', 'vec3'), k = max(p.y, 0).div(F.SUN.y); m.depthFunc = THREE.LessDepth;
  m.positionNode = vec3(p.x.sub(k.mul(F.SUN.x)), 0.006, p.z.sub(k.mul(F.SUN.z))); m.colorNode = vec3(0.05, 0.08, 0.17); m.opacityNode = F.LOOK.u.oneMinus().mul(0.42).mul(smoothstep(16, 6, length(positionWorld.xz))); const o = new THREE.Mesh(g, m); o.name = 'shadows'; o.renderOrder = 2; o.frustumCulled = false; return o;
}
export async function create({ scene }) {
  const close = merge([...hole(), ...lanterns(), ...bench(), ...sled()]), far = merge([...sauna(), ...boards()]), g = merge([close, far]), up = new THREE.Mesh(g, material(false)), down = new THREE.Mesh(g, material(true)), s = shade(close); up.name = 'by you'; down.name = 'by you, in the ice'; down.scale.y = -1; up.frustumCulled = down.frustumCulled = false; scene.add(up, down, s);
  return { group: up, tris: g.attributes.position.count / 3, update() { s.visible = F.LOOK.v < 0.98; } };
}
