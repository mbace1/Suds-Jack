// THE TOWERS and the forest on them. Limestone that rain has been dissolving for
// a very long time: sheer, fluted, streaked black and orange, and green on every
// ledge that will hold a root. The trees are pictures of trees, painted here
// leaf by leaf with the way each leaf faces, so the light on them is worked out
// and not painted.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, S, lightAt, air, noise } from './light.js?v=1';
const { attribute, varying, texture, positionGeometry, positionWorld, normalWorldGeometry, cameraPosition, vec2, vec3, float, mix, smoothstep, max, abs, normalize, sin, exp } = THREE.TSL;
const { n3, f2, smooth, lerp, rng, WATER, SUN } = F, Q = F.TIER.name === 'quest';

// Is something standing between here and the sun? The towers, as plain drums.
function shadow(x, y, z, self) {
  const h = Math.hypot(SUN.x, SUN.z), dx = SUN.x / h, dz = SUN.z / h, up = SUN.y / h; let s = 1;
  for (const T of F.TOWERS) { if (T === self) continue; const ax = T.x - x, az = T.z - z, on = ax * dx + az * dz; if (on < T.R * 0.5) continue; const off = Math.abs(ax * dz - az * dx), top = T.H * (T.bare > 0.5 ? 0.90 : 0.7); s = Math.min(s, Math.max(smooth(T.R * 0.80, T.R * 1.15, off), smooth(top - 8, top + 8, y + on * up))); }
  return s;
}
function tower(T, out) {
  const dist = Math.hypot(T.x, T.z), see = Math.max(T.R * 1.2, T.H) / Math.max(20, dist - T.R), k = Q ? 0.72 : 1, nu = Math.round(Math.min(104, Math.max(34, see * 88)) * k), nv = Math.round(Math.min(56, Math.max(18, see * 50)) * k), P = [], I = [], J = [];
  const home = Math.atan2(-T.z, -T.x), ca = Math.cos(T.turn), sa = Math.sin(T.turn), big = Math.min(T.R * 0.26, 13), sc = 0.55 + T.R / 46;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = Math.pow(j / nv, 0.94), a = home + (i / nu - 0.5) * 4.5, c = Math.cos(a), s = Math.sin(a), lump = n3(c * 1.25 + 7, T.seed, s * 1.25 + 7, T.seed), sheer = (1 - 0.15 * v) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 4.2))), hill = Math.pow(1 - v, 0.62) * (1 + 0.1 * v), r = T.R * lerp(hill, sheer, T.bare) * (0.72 + 0.56 * n3(c * 0.9 + 3, T.seed + 2, s * 0.9 + 3, T.seed + 1));
    let lx = c * r * T.long, lz = s * r / Math.sqrt(T.long), x = lx * ca - lz * sa, z = lx * sa + lz * ca, y = T.H * v * lerp(0.64 + 0.66 * lump, 1, Math.pow(v, 5));
    // buttresses down it, beds across it, and lumps everywhere
    const wx = T.x + x, wz = T.z + z, rib = 1 - Math.abs(f2(wx / (15 * sc) + y * 0.004, wz / (15 * sc), T.seed, 3) * 2 - 1), bed = n3(wx / 34, y / (7.5 * sc), wz / 34, T.seed + 9), lum = f2(wx / (6 * sc), wz / (6 * sc) + y / (9 * sc), T.seed + 5, 3), push = (rib - 0.62) * big * 1.5 * lerp(0.4, 1, T.bare) + (bed - 0.5) * big * 0.55 * T.bare + (lum - 0.5) * big * 0.75, n = Math.hypot(c, s) || 1, flat = smooth(1, 0.72, v);
    x += c / n * push * (0.35 + 0.65 * flat); z += s / n * push * (0.35 + 0.65 * flat); y += (lum - 0.5) * big * 1.3 * smooth(0.25, 0.8, v) + (rib - 0.6) * big * 0.8 * smooth(0.6, 0.95, v);
    P.push(T.x + x, WATER - 2.5 + y * (1 + 2.5 / T.H), T.z + z);
    if (i && j) { const e = j * (nu + 1) + i, f = e - nu - 1; I.push(f - 1, e - 1, f, f, e - 1, e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; let flip = 0; for (let i = 0; i < N.count; i++) flip += N.getX(i) * (P[i * 3] - T.x) + N.getZ(i) * (P[i * 3 + 2] - T.z); if (flip < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; for (let i = 0; i < N.count * 3; i++) N.array[i] *= -1; }
  for (let i = 0; i < N.count; i++) { const [x, y, z] = P.slice(i * 3, i * 3 + 3), ny = N.getY(i), w = f2(x / 13, z / 13 + y / 17, T.seed + 30, 3), foot = smooth(24, 7, y) * (0.65 * smooth(0.36, 0.54, f2(x / 24, z / 24, 77, 2))); let j = smooth(0.20, 0.46, ny + (w - 0.5) * 1.45 + foot * 1.3); j = lerp(1, j, smooth(0.1, 0.6, T.bare)); J.push(j, shadow(x, y, z, T)); }
  // trees: thrown at the surface, kept where there is something to stand on
  const r = rng(T.seed * 31), size = Math.min(21, Math.max(5.6, dist * 0.040)) * (Q ? 1.32 : 1), A = new THREE.Vector3(), B = new THREE.Vector3(), E = new THREE.Vector3();
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; A.fromArray(P, a * 3); B.fromArray(P, b * 3).sub(A); E.fromArray(P, c * 3).sub(A); const area = B.clone().cross(E).length() / 2, j = (J[a * 2] + J[b * 2] + J[c * 2]) / 3, want = area * (j > 0.35 ? 0.35 + 0.65 * j : 0.05) / (size * size * (dist < 120 && T.bare < 0.4 ? 0.21 : 0.34)); let n = Math.floor(want + r());
    while (n-- > 0) { let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const x = A.x + B.x * u + E.x * v, y = A.y + B.y * u + E.y * v, z = A.z + B.z * u + E.z * v; if (y < WATER + 0.8 + r() * 1.6) continue; if (Math.hypot(x, z) < 34 && z < 12) continue; const s = size * (0.55 + 0.75 * r()) * (j > 0.35 ? 1 : 0.55), nx = N.getX(a), ny = N.getY(a), nz = N.getZ(a), face = smooth(-0.25, 0.35, nx * SUN.x + ny * SUN.y + nz * SUN.z);
      const q = r(), kind = j < 0.35 ? (r() * 3 | 0) : q < 0.70 ? r() * 4 | 0 : q < 0.82 ? 4 : q < 0.91 ? 5 : q < 0.975 ? 6 : 7; out.trees.push([x + nx * s * 0.1, y, z + nz * s * 0.1, s * (kind === 7 ? 1.7 : kind === 6 ? 1.0 : 1), kind, r(), J[a * 2 + 1] * (0.25 + 0.75 * face), 0.55 + 0.45 * smooth(-0.2, 0.7, ny)]); } }
  const base = out.P.length / 3; out.P.push(...P); for (let i = 0; i < N.count * 3; i++) out.N.push(N.array[i]); out.J.push(...J); for (const i of I) out.I.push(i + base);
}

// ---- eight trees ------------------------------------------------------------------------
// red: how deep in the crown. green, blue: which way the leaf faces. alpha: leaf or not.
function atlas() {
  const S = 192, W = S * 4, H = S * 2, d = new Uint8Array(W * H * 4), r = rng(4711);
  for (let i = 0; i < W * H; i++) { d[i * 4 + 1] = d[i * 4 + 2] = 128; d[i * 4] = 90; }
  const dab = (k, x, y, rx, ry, turn, tone, nx, ny) => { const ox = (k % 4) * S, oy = (k >> 2) * S, c = Math.cos(turn), s = Math.sin(turn), m = Math.ceil(Math.max(rx, ry)); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const u = (i * c + j * s) / rx, v = (j * c - i * s) / ry; if (u * u + v * v > 1) continue; const X = Math.round(x + i), Y = Math.round(y + j); if (X < 2 || Y < 2 || X > S - 3 || Y > S - 3) continue; const q = ((oy + Y) * W + ox + X) * 4; d[q] = Math.max(0, Math.min(255, tone * 255 * (0.86 + 0.14 * v))); d[q + 1] = 128 + 120 * Math.max(-1, Math.min(1, nx + u * 0.25)); d[q + 2] = 128 + 120 * Math.max(-1, Math.min(1, ny + v * 0.25)); d[q + 3] = 255; } };
  const stick = (k, x0, y0, x1, y1, w0, w1, tone) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / n, w = lerp(w0, w1, t); dab(k, lerp(x0, x1, t), lerp(y0, y1, t), w, w, 0, tone, 0, 0.1); } };
  const puff = (k, cx, cy, R, squash, n, leaf) => { const L = []; for (let i = 0; i < n; i++) { let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1); const l = Math.cbrt(Math.hypot(x, y, z)) / (Math.hypot(x, y, z) || 1); L.push([x * l, y * l, z * l]); } L.sort((a, b) => a[2] - b[2]); for (const [x, y, z] of L) { const deep = 0.34 + 0.40 * (z * 0.5 + 0.5) + 0.26 * (y * 0.5 + 0.5); dab(k, cx + x * R, cy + y * R * squash, leaf * (0.7 + 0.7 * r()), leaf * (0.35 + 0.35 * r()), r() * 3.1, deep * (0.80 + 0.34 * r()), x * 0.85 + (r() - 0.5) * 0.7, y * 0.85 + (r() - 0.5) * 0.7); } };
  for (let k = 0; k < 4; k++) { stick(k, S / 2, 2, S / 2, S * 0.4, 3.4, 2, 0.40); const m = 5 + k * 2, parts = []; for (let i = 0; i < m; i++) { const a = i / m * 6.28 + r(), q = 0.10 + 0.17 * r(); parts.push([S / 2 + Math.cos(a) * S * q * 1.35, S * (0.50 + 0.03 * k) + Math.sin(a) * S * q, S * (0.13 + 0.09 * r())]); } parts.sort((a, b) => b[1] - a[1]); for (const [x, y, R] of parts) puff(k, x, y, R, 0.80, 210, 5.2); }
  // 4: tall and open, with a pale bole. 5: hung with creepers. 6: a palm. 7: the
  // one that stands clean out of the canopy
  stick(4, S / 2, 2, S * 0.52, S * 0.66, 3.4, 1.8, 0.78); for (let i = 0; i < 6; i++) { const y = S * (0.48 + 0.07 * i), sx = (i % 2 ? 1 : -1) * S * (0.10 + 0.12 * r()); stick(4, S / 2, y - S * 0.06, S / 2 + sx, y, 1.6, 1, 0.6); puff(4, S / 2 + sx, y + 4, S * (0.10 + 0.05 * r()), 0.55, 120, 4.4); }
  for (let i = 0; i < 12; i++) { const x = S * (0.24 + 0.52 * r()); for (let y = S * 0.66; y > S * (0.05 + 0.3 * r()); y -= 4) dab(5, x + 5 * Math.sin(y * 0.08 + i), y, 6.5, 3, r() * 3, 0.36 + 0.4 * r(), (r() - 0.5) * 0.9, 0.1); } puff(5, S / 2, S * 0.70, S * 0.29, 0.72, 420, 5.2);
  for (let y = 2, x = S * 0.44; y < S * 0.62; y++) { dab(6, x + Math.sin(y * 0.016) * 9, y, 2.5, 2, 0, 0.66 + 0.1 * Math.sin(y * 0.9), 0, 0); } { const X = S * 0.44 + Math.sin(S * 0.62 * 0.016) * 9, Y = S * 0.62; for (let i = 0; i < 17; i++) { const a = i / 17 * 6.28 + 0.2, l = S * (0.30 + 0.06 * r()); for (let t = 0; t < 1; t += 0.035) { const x = X + Math.cos(a) * l * t, y = Y + Math.sin(a) * l * t * 0.75 + S * 0.10 * t - S * 0.26 * t * t; for (const s of [-1, 1]) dab(6, x + s * 1.5, y - 3 * t, 1.6, 8.5 * (1 - t * 0.7), 0.35 * s, 0.50 + 0.42 * r(), Math.cos(a) * 0.5 + s * 0.3, 0.65 - t * 0.7); } } }
  stick(7, S * 0.50, 2, S * 0.49, S * 0.72, 3.0, 1.9, 0.92); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; stick(7, S * 0.49, S * 0.62, S * 0.49 + Math.sin(a) * S * 0.20, S * 0.80, 1.7, 1, 0.8); puff(7, S * 0.49 + Math.sin(a) * S * 0.22, S * (0.80 + 0.05 * Math.cos(a * 2)), S * 0.10, 0.60, 130, 4.2); }
  const t = new THREE.DataTexture(d, W, H); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function forest(list) {
  const P = [], K = [], M = [], I = []; list.forEach(([x, y, z, s, kind, tint, vis, open], i) => { const flip = tint * 7 % 1 > 0.5 ? 1 : 0; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x, y, z); K.push(u, v, s, kind + (flip ? 0.5 : 0)); M.push(tint, vis, open); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aTree', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('aLook', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide, alphaTest: 0.42 }), a = attribute('aTree', 'vec4'), l = varying(attribute('aLook', 'vec3')), kind = a.w.floor(), flip = a.w.fract().greaterThan(0.25).select(1, 0), T = atlas();
  const to = normalize(cameraPosition.xz.sub(positionGeometry.xz)), rt = vec3(to.y, 0, to.x.negate()), sway = sin(F.uTime.mul(0.9).add(positionGeometry.x.mul(0.21))).mul(F.uGust).mul(0.030).mul(a.y).mul(a.z);
  m.positionNode = positionGeometry.add(rt.mul(a.x.sub(0.5).mul(a.z).add(sway))).add(vec3(0, a.y.mul(a.z).sub(a.z.mul(0.24)), 0));
  const u = mix(a.x, a.x.oneMinus(), flip), at = varying(vec2(kind.mod(4).add(u).div(4), kind.div(4).floor().add(a.y).div(2))), t = texture(T, at).toVar(), side = varying(flip.mul(-2).add(1)), R = varying(rt), Z = varying(vec3(to.x, 0.18, to.y));
  const nx = t.g.mul(2).sub(1).mul(side), ny = t.b.mul(2).sub(1), N = normalize(R.mul(nx).add(vec3(0, 1, 0).mul(ny.add(0.12))).add(Z.mul(0.62))), tone = t.r;
  const hue = l.x.toVar(), leaf = mix(mix(vec3(0.022, 0.064, 0.013), vec3(0.074, 0.122, 0.020), smoothstep(0.15, 0.8, hue)), vec3(0.150, 0.110, 0.030), smoothstep(0.955, 0.985, hue).mul(0.55)), bark = smoothstep(0.75, 0.90, tone).mul(smoothstep(0.12, 0.0, abs(nx).add(abs(ny.sub(0.1)))));
  m.colorNode = air(mix(leaf, vec3(0.34, 0.31, 0.26), bark).mul(lightAt(positionWorld, N, { wrap: 0.35, thin: 0.55, vis: l.y, open: l.z.mul(tone.mul(1.15).add(0.12)) })).mul(tone.mul(1.15).add(0.12)), positionWorld); m.opacityNode = t.a;
  const mesh = new THREE.Mesh(g, m); mesh.name = 'forest'; mesh.frustumCulled = false; return mesh;
}

export async function create({ scene }) {
  const out = { P: [], N: [], J: [], I: [], trees: [] }; for (const T of F.TOWERS) { tower(T, out); await new Promise(r => setTimeout(r, 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.N, 3)); g.setAttribute('aGreen', new THREE.Float32BufferAttribute(out.J, 2)); g.setIndex(out.I);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), P = positionWorld, N0 = normalize(normalWorldGeometry).toVar(), k = varying(attribute('aGreen', 'vec2')), w = abs(N0).pow(3), ws = w.x.add(w.z).add(0.001);
  // streaks: what the rain leaves on the way down, so they are tall and thin
  const wall = (sx, sy, o = 0) => noise(vec2(P.z.div(sx).add(o), P.y.div(sy))).mul(w.x).add(noise(vec2(P.x.div(sx).add(o), P.y.div(sy))).mul(w.z)).div(ws);
  const a = wall(26, 150).toVar(), b = wall(7.5, 60, 0.4).toVar(), c = wall(31, 24, 0.7).toVar(), f = wall(5.2, 5.6, 0.2).toVar();
  let rock = mix(vec3(0.155, 0.160, 0.150), vec3(0.470, 0.445, 0.385), smoothstep(0.32, 0.68, c.r.mul(0.6).add(f.r.mul(0.4)))); rock = mix(rock, vec3(0.460, 0.255, 0.105), smoothstep(0.54, 0.72, a.g.mul(0.7).add(c.g.mul(0.3))).mul(0.80)); rock = mix(rock, vec3(0.040, 0.044, 0.042), smoothstep(0.50, 0.70, b.r.mul(0.62).add(a.r.mul(0.38))).mul(0.78)).mul(f.g.mul(0.7).add(0.62));
  const green = smoothstep(0.30, 0.62, k.x.add(f.r.sub(0.5).mul(0.7))).toVar(), bath = smoothstep(3.0, 1.7, P.y.sub(F.WATER).add(c.r.mul(1.4))), base = mix(mix(rock, vec3(0.020, 0.044, 0.011).mul(f.g.mul(0.9).add(0.5)), green), vec3(0.40, 0.36, 0.28).mul(f.r.mul(0.7).add(0.5)), bath.mul(0.80)).mul(mix(vec3(0.34, 0.40, 0.34), vec3(1), smoothstep(0.05, 0.55, P.y.sub(F.WATER))));      // the lake goes up and down with the year, and leaves a line
  const T = normalize(vec3(N0.z, 0.0001, N0.x.negate())), bump = f.ba.sub(0.5).mul(1.1).add(b.ba.sub(0.5).mul(vec2(0.8, 0.1))), N = normalize(N0.add(T.mul(bump.x)).add(vec3(0, 1, 0).mul(bump.y)));
  m.colorNode = air(base.mul(lightAt(P, N, { vis: k.y, open: smoothstep(-0.7, 0.5, N0.y).mul(0.55).add(0.45) })), P);
  const rockMesh = new THREE.Mesh(g, m), trees = forest(out.trees); rockMesh.name = 'towers'; rockMesh.frustumCulled = false; scene.add(rockMesh, trees);
  return { towers: rockMesh, trees, count: out.trees.length, tris: out.I.length / 3 };
}
