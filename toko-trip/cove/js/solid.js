// WHAT IS HARD: driftwood, rock, paint and canvas, all in one material and so
// in one draw. `aKind` says which: 0 plain, 1 wood (uv is metres, u along the
// grain), 2 rock, 3 woven cloth.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import { C, U, rng, smooth, lerp, noise, slopes, tile, CoveMaterial, toView } from './shade.js?v=5';
import { uWet } from './weather.js?v=2';
const { attribute, vertexColor, uv, texture, vec2, vec3, float, positionWorld, normalWorldGeometry, mix, smoothstep, normalize, sin, abs, max, frontFacing } = THREE.TSL;

export function kind(g, k) { g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; }

// ---- one plank, 1.6 m by 0.4, that joins up with itself -----------------------------
// R how light the wood is, G the cracks, B and A the slopes. The rings run as
// they do in a sawn board: long waves, pushed aside by a knot, close together
// where the cut ran along them. Noise stretched one way was squares, up close.
function plankTile() {
  const S = 512, d = new Uint8Array(S * S * 4), h = new Float32Array(S * S), r = rng(63), TAU = Math.PI * 2;
  const wrapN = (px, py) => { const t = Float32Array.from({ length: px * py }, r); return (x, y) => { x = x / S * px; y = y / S * py; const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), q = (a, b) => t[(b % py) * px + a % px]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); }; };
  const slow = wrapN(3, 4), mid = wrapN(7, 13), fib = wrapN(9, 200), fine = wrapN(24, 256), tone = wrapN(4, 46), split = wrapN(5, 90);
  const knots = Array.from({ length: 5 }, () => [r() * S, r() * S, 5 + 5 * r()]), near = (a, b) => { const q = Math.abs(a - b); return Math.min(q, S - q); };
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    let ring = y / S * 9 + slow(x, y) * 3.4 + mid(x, y) * 0.55, eye = 0;
    for (const [kx, ky, R] of knots) { const dx = near(x, kx) * 0.36, dy = near(y, ky), q = Math.hypot(dx, dy) / R; ring += 1.9 * Math.exp(-q * q * 0.16); eye = Math.max(eye, smooth(1.15, 0.55, q)); }
    const f = ring - Math.floor(ring), late = smooth(0.35, 0.95, f) * smooth(1, 0.95, f), fibre = fib(x, y) * 0.6 + fine(x, y) * 0.4;
    const crack = smooth(0.80, 0.93, split(x, y)) * smooth(0.45, 0.7, mid(y, x)), l = 0.72 + 0.17 * tone(x, y) + 0.20 * (fibre - 0.5) - 0.20 * late - 0.32 * eye - 0.30 * crack;
    h[i] = 0.55 * fibre - 0.35 * late - 1.3 * crack - 0.3 * eye; d[i * 4] = Math.max(0, Math.min(255, l * 255)); d[i * 4 + 1] = 255 * Math.min(1, crack + eye * 0.5); }
  slopes(h, S, 62, (i, x, y) => { d[i * 4 + 2] = x; d[i * 4 + 3] = y; });
  return tile(d, S, 8);
}
let boards = 0;       // no two boards are sawn from the same place

// A board: a box with its edges taken off, as wood that has been outside always has.
export function board(w, h, d, bevel = Math.min(0.007, Math.min(w, h, d) * 0.22)) {
  const H = [w / 2, h / 2, d / 2], P = [], N = [], Q = [], long = w >= d && w >= h ? 0 : d >= h ? 2 : 1, off = [Math.abs(Math.sin(w * 91 + d * 37 + h * 13)) * 3 + boards * 0.618, boards++ * 0.1307];
  const tri = (a, b, c) => { const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); if (n.dot(a.clone().add(b).add(c)) < 0) { [b, c] = [c, b]; n.negate(); }
    const ax = Math.abs(n.x) > 0.8 ? 0 : Math.abs(n.y) > 0.8 ? 1 : 2, across = ax === long ? (long + 1) % 3 : 3 - ax - long, along = ax === long ? (long + 2) % 3 : long;
    for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); const v = p.toArray(); Q.push(v[along] + off[0], v[across] + ax * 0.137 + off[1]); } };
  const v = (sx, sy, sz, face) => new THREE.Vector3(...[sx, sy, sz].map((s, i) => s * (H[i] - (i === face ? 0 : bevel))));
  const S = [-1, 1];
  for (let f = 0; f < 3; f++) for (const s of S) { const a = (f + 1) % 3, b = (f + 2) % 3, c = (x, y) => { const q = [0, 0, 0]; q[f] = s; q[a] = x; q[b] = y; return v(...q, f); }; tri(c(-1, -1), c(1, -1), c(1, 1)); tri(c(-1, -1), c(1, 1), c(-1, 1)); }
  for (let e = 0; e < 3; e++) for (const s of S) for (const t of S) { const a = (e + 1) % 3, b = (e + 2) % 3, c = (x, f) => { const q = [0, 0, 0]; q[e] = x; q[a] = s; q[b] = t; return v(...q, f); }; tri(c(-1, a), c(1, a), c(1, b)); tri(c(-1, a), c(1, b), c(-1, b)); }
  for (const x of S) for (const y of S) for (const z of S) tri(v(x, y, z, 0), v(x, y, z, 1), v(x, y, z, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); return kind(g, 1);
}

// Solid noise, for bending rock. Never by vertex number: that is how the old rocks came apart.
const h3 = (x, y, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) + Math.imul(s, 69069)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function n3(x, y, z, s) { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), f = smooth(0, 1, x - a), g = smooth(0, 1, y - b), k = smooth(0, 1, z - c), q = (i, j, l) => h3(a + i, b + j, c + l, s);
  return lerp(lerp(lerp(q(0, 0, 0), q(1, 0, 0), f), lerp(q(0, 1, 0), q(1, 1, 0), f), g), lerp(lerp(q(0, 0, 1), q(1, 0, 1), f), lerp(q(0, 1, 1), q(1, 1, 1), f), g), k); }
// A boulder: split along its bedding, worn round everywhere else.
export function boulder(size, seed, detail = 3, { flat = 0.72, rough = 1, sy = 1 } = {}) {
  const g = BGU.mergeVertices(new THREE.IcosahedronGeometry(1, [0, 1, 4, 7][detail]).deleteAttribute('uv').deleteAttribute('normal'), 1e-5), p = g.attributes.position, r = rng(seed), K = new Float32Array(p.count * 3);
  const cuts = Array.from({ length: 6 }, () => { const n = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.9, r() - 0.5).normalize(); return [n, 0.66 + 0.24 * r()]; }), v = new THREE.Vector3(), tone = 0.82 + 0.3 * r();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
    for (const [n, d] of cuts) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o * 0.80 * rough); }
    const lay = v.y * 4.2 + n3(v.x * 1.4, v.y * 1.4, v.z * 1.4, seed) * 1.6, step = lay - Math.floor(lay), k = 1 + rough * ((n3(v.x * 2.1 + 9, v.y * 2.1, v.z * 2.1, seed) - 0.5) * 0.30 + (n3(v.x * 5.3, v.y * 5.3, v.z * 5.3, seed + 1) - 0.5) * 0.10 + (smooth(0, 0.25, step) - 0.7) * 0.05);
    v.multiplyScalar(k); const l = tone * (0.72 + 0.28 * smooth(-0.8, 0.5, v.y)) * (0.80 + 0.20 * smooth(0, 0.3, step)); K.set([0.300 * l, 0.248 * l, 0.196 * l], i * 3); p.setXYZ(i, v.x * size, v.y * size * flat * sy, v.z * size); }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); return kind(g, 2);
}

export function createSolid(floorY) {
  const kindAt = attribute('aKind', 'float').toVarying(), is = k => smoothstep(0.5, 0.1, abs(kindAt.sub(k))), wood = is(1).toVar(), rock = is(2).toVar(), cloth = is(3).toVar();
  const P = positionWorld, base = vertexColor(), Nw = normalWorldGeometry;
  // wood: long fibres, darker in the cracks, silvered on top by the sun
  const g = uv(), f1 = texture(plankTile(), vec2(g.x.div(1.6), g.y.div(0.4))).toVar();
  const silver = Nw.y.clamp().mul(f1.r.mul(0.9).add(0.05)).clamp().mul(0.55), wet = uWet.mul(Nw.y.mul(0.5).add(0.62).clamp()).toVar(), woodC = mix(base, vec3(base.r.add(base.g).add(base.b).div(3).mul(1.12)), silver).mul(f1.r.mul(1.55).sub(0.10)).mul(f1.g.mul(-0.35).add(1));
  // rock: three flat looks at the same noise, picked by which way the face turns
  const w = abs(Nw).pow(4), ws = w.x.add(w.y).add(w.z), look = s => noise(P.zy.div(s)).mul(w.x).add(noise(P.xz.div(s)).mul(w.y)).add(noise(P.xy.div(s)).mul(w.z)).div(ws);
  const a = look(1.9).toVar(), b = look(0.43).toVar(), hgt = P.y.sub(floorY);
  const lichen = smoothstep(0.60, 0.74, a.g).mul(Nw.y.clamp()).mul(smoothstep(0.5, 0.9, hgt)), weed = smoothstep(0.24, 0.02, hgt.add(a.r.sub(0.5).mul(0.18))), barn = smoothstep(0.62, 0.70, b.g).mul(smoothstep(0.42, 0.28, hgt)).mul(smoothstep(0.12, 0.24, hgt)), soak = smoothstep(U.damp.add(0.10), U.damp.sub(0.02), hgt);
  let rockC = base.mul(a.r.mul(0.62).add(b.r.mul(0.55)).add(0.42)).mul(mix(vec3(1), vec3(1.10, 0.96, 0.82), a.g));
  rockC = mix(rockC, vec3(0.34, 0.33, 0.21), lichen.mul(0.55)); rockC = mix(rockC, vec3(0.52, 0.49, 0.42), barn.mul(0.6)); rockC = mix(rockC, vec3(0.045, 0.060, 0.022), weed.mul(0.80)).mul(soak.mul(-0.45).add(1));
  // cloth: over and under
  const wv = sin(g.x.mul(1900)).mul(sin(g.y.mul(1900))).mul(0.10).add(noise(vec2(g.x.mul(0.42), g.y.mul(7.5))).r.mul(0.16)).add(0.88);

  const m = new CoveMaterial({ near: true, wrap: cloth.mul(0.35), thin: base.mul(cloth).mul(1.15), spec: rock.mul(max(soak, wet)).mul(0.20).add(wood.mul(wet.mul(0.30).add(0.05))).add(0.02), shine: 26 });
  // what stands in the sea loses its light on the way down, red first, as the sand does
  const sunk = max(U.sea.sub(hgt), 0), drowned = vec3(2.6, 1.35, 1.15).mul(sunk).negate().exp();
  m.colorNode = mix(mix(mix(base, woodC, wood), rockC, rock), base.mul(wv), cloth).mul(drowned).mul(wet.mul(-0.46).add(1));
  const T = normalize(vec3(0.0001).add(Nw.yzx.cross(Nw))), B = Nw.cross(T);
  const bump = a.ba.sub(0.5).mul(0.9).add(b.ba.sub(0.5).mul(0.55)).mul(rock).add(vec2(f1.b.sub(0.5).mul(0.5), f1.a.sub(0.5).mul(0.9)).mul(wood));
  m.normalNode = toView(normalize(Nw.add(T.mul(bump.x)).add(B.mul(bump.y)))).mul(frontFacing.select(1, -1));
  m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide;
  return m;
}
