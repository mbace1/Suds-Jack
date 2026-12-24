// WHAT IS HARD: driftwood, rock, paint and canvas, all in one material and so
// in one draw. `aKind` says which: 0 plain, 1 wood (uv is metres, u along the
// grain), 2 rock, 3 woven cloth.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import { C, U, rng, smooth, lerp, noise, CoveMaterial, toView } from './shade.js?v=2';
const { attribute, vertexColor, uv, vec2, vec3, float, positionWorld, normalWorldGeometry, mix, smoothstep, normalize, sin, abs, max, frontFacing } = THREE.TSL;

export function kind(g, k) { g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; }

// A board: a box with its edges taken off, as wood that has been outside always has.
export function board(w, h, d, bevel = Math.min(0.007, Math.min(w, h, d) * 0.22)) {
  const H = [w / 2, h / 2, d / 2], P = [], N = [], Q = [], long = w >= d && w >= h ? 0 : d >= h ? 2 : 1, off = [Math.abs(Math.sin(w * 91 + d * 37 + h * 13)) * 3, 0];
  const tri = (a, b, c) => { const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); if (n.dot(a.clone().add(b).add(c)) < 0) { [b, c] = [c, b]; n.negate(); }
    const ax = Math.abs(n.x) > 0.8 ? 0 : Math.abs(n.y) > 0.8 ? 1 : 2, across = ax === long ? (long + 1) % 3 : 3 - ax - long, along = ax === long ? (long + 2) % 3 : long;
    for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); const v = p.toArray(); Q.push(v[along] + off[0], v[across] + ax * 0.37); } };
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
  const g = uv(), f1 = noise(vec2(g.x.mul(0.42), g.y.mul(7.5))).toVar(), f2 = noise(vec2(g.x.mul(1.3).add(0.4), g.y.mul(26))).toVar(), crack = smoothstep(0.30, 0.16, f1.g.mul(0.65).add(f2.g.mul(0.35)));
  const silver = Nw.y.clamp().mul(0.35), woodC = mix(base, vec3(base.r.add(base.g).add(base.b).div(3).mul(1.05)), silver).mul(f1.r.mul(0.34).add(f2.r.mul(0.30)).add(0.82)).mul(crack.mul(-0.38).add(1));
  // rock: three flat looks at the same noise, picked by which way the face turns
  const w = abs(Nw).pow(4), ws = w.x.add(w.y).add(w.z), look = s => noise(P.zy.div(s)).mul(w.x).add(noise(P.xz.div(s)).mul(w.y)).add(noise(P.xy.div(s)).mul(w.z)).div(ws);
  const a = look(1.9).toVar(), b = look(0.43).toVar(), hgt = P.y.sub(floorY);
  const lichen = smoothstep(0.60, 0.74, a.g).mul(Nw.y.clamp()).mul(smoothstep(0.5, 0.9, hgt)), weed = smoothstep(0.24, 0.02, hgt.add(a.r.sub(0.5).mul(0.18))), barn = smoothstep(0.62, 0.70, b.g).mul(smoothstep(0.42, 0.28, hgt)).mul(smoothstep(0.12, 0.24, hgt)), soak = smoothstep(U.damp.add(0.10), U.damp.sub(0.02), hgt);
  let rockC = base.mul(a.r.mul(0.62).add(b.r.mul(0.55)).add(0.42)).mul(mix(vec3(1), vec3(1.10, 0.96, 0.82), a.g));
  rockC = mix(rockC, vec3(0.34, 0.33, 0.21), lichen.mul(0.55)); rockC = mix(rockC, vec3(0.52, 0.49, 0.42), barn.mul(0.6)); rockC = mix(rockC, vec3(0.045, 0.060, 0.022), weed.mul(0.80)).mul(soak.mul(-0.45).add(1));
  // cloth: over and under
  const wv = sin(g.x.mul(1900)).mul(sin(g.y.mul(1900))).mul(0.10).add(f1.r.mul(0.16)).add(0.88);

  const m = new CoveMaterial({ wrap: cloth.mul(0.35), thin: base.mul(cloth).mul(1.15), spec: rock.mul(soak).mul(0.20).add(wood.mul(0.05)).add(0.02), shine: 26 });
  // what stands in the sea loses its light on the way down, red first, as the sand does
  const sunk = max(U.sea.sub(hgt), 0), drowned = vec3(2.6, 1.35, 1.15).mul(sunk).negate().exp();
  m.colorNode = mix(mix(mix(base, woodC, wood), rockC, rock), base.mul(wv), cloth).mul(drowned);
  const T = normalize(vec3(0.0001).add(Nw.yzx.cross(Nw))), B = Nw.cross(T);
  const bump = a.ba.sub(0.5).mul(0.9).add(b.ba.sub(0.5).mul(0.55)).mul(rock).add(vec2(f1.a.sub(0.5).mul(0.34), f2.a.sub(0.5).mul(0.42)).mul(wood));
  m.normalNode = toView(normalize(Nw.add(T.mul(bump.x)).add(B.mul(bump.y)))).mul(frontFacing.select(1, -1));
  m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide;
  return m;
}
