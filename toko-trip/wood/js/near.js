// WHAT IS WITHIN REACH: a split-log bench with a folded wool blanket, and a
// stump to the right holding a birch cup of something hot and an old lantern.
// Six draw calls: wood, blanket, cup, lantern, glass + flame, steam.
import * as THREE from 'three';
import { LOOK, WINTER, SUN, TIER, wind, windNode, uTime, groundHeight, rng } from './field.js?v=5';
const { texture, uv, attribute, vec2, vec3, vec4, float, normalMap, normalWorldGeometry, normalView, positionLocal,
  positionWorld, positionViewDirection, normalLocal, smoothstep, mix, sin, uniform, cameraPosition, normalize, pow, max, floor } = THREE.TSL;

const STUMP = { x: 0.80, z: -0.27, r: 0.25, y: 0.47 };
const CUP = { x: STUMP.x - 0.105, z: STUMP.z + 0.085 }, LAMP = { x: STUMP.x + 0.045, z: STUMP.z - 0.085 };
const BENCH = { x0: -0.95, x1: 0.47, z: 0.045, r: 0.215, y: 0.45 };
const RUG = { x: -0.53, w: 0.36 };
const { sin: S, cos: C, PI, hypot, abs, min, max: M, exp, floor: FL } = Math;
const clamp = (v, a = 0, b = 1) => min(b, M(a, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- noise
const H = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function pn(u, v, px, py, s) {                 // tiles over u, v in 0..1
  const x = u * px, y = v * py, X = FL(x), Y = FL(y), fx = x - X, fy = y - Y;
  const a = ((X % px) + px) % px, b = (a + 1) % px, c = ((Y % py) + py) % py, d = (c + 1) % py;
  const p = fx * fx * (3 - 2 * fx), q = fy * fy * (3 - 2 * fy);
  const k = H(a, c, s), l = H(a, d, s);
  return lerp(k + (H(b, c, s) - k) * p, l + (H(b, d, s) - l) * p, q);
}
const n3 = (x, z, s = 0) => pn(x / 64, z / 64, 64, 64, s) - 0.5;    // free noise, -0.5..0.5

// ---------------------------------------------------------------- textures
// Six 512² tiles in one array: colour, and normal.xy + roughness + mask.
const HEWN = 0, BARK = 1, END = 2, BIRCH = 3, WOOL = 4, METAL = 5, N = 512;
const o = { r: 0, g: 0, b: 0, h: 0, q: 0, a: 0 };
const ink = (r, g, b) => { o.r = r; o.g = g; o.b = b; }, toward = (r, g, b, k) => { o.r += (r - o.r) * k; o.g += (g - o.g) * k; o.b += (b - o.b) * k; };
const shade = k => { o.r *= k; o.g *= k; o.b *= k; };
const PAINT = [
  { bump: 7, f(u, v) {                         // hewn: flat-sawn grain along u, silvered
    const w = (pn(u, v, 3, 4, 1) - 0.5) * 0.17 + (pn(u, v, 9, 12, 2) - 0.5) * 0.022, y = (v + w) * 17, k = y - FL(y);
    const ring = ss(0.0, 0.72, k) * (1 - ss(0.86, 1, k)), fib = pn(u, v, 22, 256, 3) * 0.6 + pn(u, v, 60, 170, 10) * 0.4, fib2 = pn(u, v, 130, 200, 4), wide = pn(u, v, 4, 6, 5);
    let crack = 0;
    for (let i = 0; i < 9; i++) { const cu = H(i, 1, 6), cv = H(i, 2, 6), L = 0.07 + 0.2 * H(i, 3, 6);
      let du = u - cu; du -= Math.round(du); let dv = v - cv - (pn(u, v, 7, 3, 7) - 0.5) * 0.05; dv -= Math.round(dv);
      const e = 1 - (du / L) * (du / L); if (e > 0) { const t = 0.0032 * e; crack = M(crack, 1 - ss(t * 0.35, t, abs(dv))); } }
    ink(0.62, 0.52, 0.40); toward(0.40, 0.30, 0.21, ring * 0.55); toward(0.57, 0.54, 0.485, 0.30 + 0.5 * wide);
    shade(0.92 + 0.11 * fib + 0.05 * fib2); toward(0.10, 0.075, 0.055, crack * 0.92);
    o.h = ring * 0.10 + fib * 0.075 + fib2 * 0.02 - crack * 0.75; o.q = 0.86 - ring * 0.1; o.a = pn(u, v, 40, 15, 8) * 0.6 + pn(u, v, 130, 50, 9) * 0.4; } },
  { bump: 11, f(u, v) {                        // pine bark: long ragged plates and furrows, v runs up the trunk
    const a1 = pn(u, v, 6, 3, 11) - 0.5, a2 = pn(u, v, 20, 9, 12) - 0.5, a3 = pn(u, v, 52, 26, 10) - 0.5, wu = u + a1 * 0.16 + a2 * 0.055 + a3 * 0.018, wv = v + (pn(u, v, 5, 4, 19) - 0.5) * 0.2 + a2 * 0.09, gx = 8, gy = 3;
    const cx = FL(wu * gx), cy = FL(wv * gy); let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = cx + i, Y = cy + j, a = ((X % gx) + gx) % gx, b = ((Y % gy) + gy) % gy;
      const d = hypot(X + 0.12 + 0.76 * H(a, b, 13) - wu * gx, (Y + 0.12 + 0.76 * H(a, b, 14) - wv * gy) * 0.8); if (d < d1) { d2 = d1; d1 = d; id = H(a, b, 15); } else if (d < d2) d2 = d; }
    const f1 = pn(u, v, 26, 14, 16), f2 = pn(u, v, 110, 60, 17), f3 = pn(u, v, 44, 9, 9), e = d2 - d1 + a3 * 0.12, deep = 0.12 + 0.34 * pn(u, v, 9, 4, 8), plate = ss(0.0, deep, e);
    const lay = f1 * 2.2 + f3 * 1.7 + id * 2 + a1 * 2, st = FL(lay), fr = lay - st, edge = ss(0.0, 0.28, fr), tone = H(st, 3, 18);      // paper-thin flakes, each with a dark lip
    ink(0.40, 0.335, 0.285); toward(0.565, 0.385, 0.265, ss(0.3, 0.9, tone) * 0.55); toward(0.52, 0.485, 0.44, ss(0.45, 0.9, id * 0.6 + f3 * 0.5) * 0.6);
    shade((0.74 + 0.40 * f2) * (0.94 + 0.06 * edge)); toward(0.135, 0.095, 0.072, (1 - plate) * 0.88);
    o.h = plate * 0.9 + edge * 0.05 + tone * 0.06 + f2 * 0.10 + f3 * 0.12; o.q = 0.93; o.a = f1; } },
  { bump: 8, f(u, v) {                         // end grain: rings, drying cracks, saw marks
    const x = (u - 0.5) * 2.08, y = (v - 0.5) * 2.08, r = hypot(x, y), th = Math.atan2(y, x), au = th / (2 * PI) + 0.5;
    const rr = r * (1 + 0.10 * (pn(au, 0.5, 5, 2, 21) - 0.5) + 0.03 * (pn(au, r * 0.5, 17, 4, 22) - 0.5)), g = Math.pow(M(rr, 0), 0.86) * 42 + pn(0.5, rr, 2, 9, 23) * 4.5, k = g - FL(g), year = 0.35 + 0.65 * H(FL(g), 3, 20);
    const ring = ss(0.1, 0.8, k) * (1 - ss(0.88, 1, k)) * year, f = pn(u, v, 128, 128, 24), f2 = pn(u, v, 256, 256, 25), blot = pn(u, v, 5, 5, 26);
    let crack = 0;
    for (let i = 0; i < 11; i++) { const a0 = i * 0.5712 + H(i, 5, 27) * 0.4 - PI, big = H(i, 6, 27) > 0.68, L = big ? 0.96 : 0.35 + 0.4 * H(i, 7, 27), from = big ? 0 : 1 - L;
      let da = th - a0 - (pn(0.5, r * 0.5, 2, 13, 30 + i) - 0.5) * 0.16; da -= Math.round(da / (2 * PI)) * 2 * PI; const w = (big ? 0.011 : 0.006) * ss(from, from + 0.25, r) * (big ? 1 : 1) + 0.0015;
      if (r > from) crack = M(crack, 1 - ss(w * 0.4, w, abs(da) * r)); }
    ink(0.68, 0.575, 0.445); toward(0.47, 0.35, 0.24, ring * 0.55); toward(0.36, 0.25, 0.17, (1 - ss(0.30, 0.52, rr)) * 0.42);
    toward(0.57, 0.54, 0.485, 0.30 + 0.4 * blot); shade((0.86 + 0.10 * f + 0.16 * f2) * (1 - 0.3 * ss(0.82, 1, r))); toward(0.075, 0.055, 0.045, crack * 0.95);
    const saw = 0.5 + 0.5 * S((x * 0.93 + y * 0.36 + 0.03 * S(y * 3)) * 118);
    o.h = ring * 0.11 + f * 0.05 + f2 * 0.05 + saw * 0.03 - crack * 0.9; o.q = 0.88; o.a = pn(u, v, 24, 24, 28) * 0.6 + pn(u, v, 80, 80, 29) * 0.4; } },
  { bump: 2.2, f(u, v) {                       // curly birch: honey, flame figure, dark flecks
    const wx = pn(u, v, 4, 4, 41) - 0.5, wy = pn(u, v, 5, 5, 42) - 0.5, uu = u + wx * 0.16, vv = v + wy * 0.13;
    const y = vv * 15 + (pn(uu, vv, 6, 6, 43) - 0.5) * 2.4, k = y - FL(y), ring = ss(0.05, 0.8, k) * (1 - ss(0.88, 1, k));
    const fig = pn(uu, vv, 26, 7, 44), fib = pn(uu, vv, 18, 160, 45), sp = pn(u, v, 34, 46, 46), fl = ss(0.80, 0.90, sp) * ss(0.45, 0.6, pn(u, v, 7, 7, 47));
    ink(0.80, 0.585, 0.345); toward(0.60, 0.375, 0.185, ring * 0.55); toward(0.89, 0.70, 0.46, ss(0.45, 0.8, fig) * 0.5); shade(0.88 + 0.2 * fib); toward(0.27, 0.14, 0.07, fl * 0.75);
    o.h = ring * 0.06 + fib * 0.10 - fl * 0.12; o.q = 0.42 + 0.14 * fib + 0.1 * ring; o.a = pn(u, v, 40, 40, 48); } },
  { bump: 5, f(u, v) {                         // wool: herringbone twill, 40 yarns to the tile, felted
    const K = 40, wob = (pn(u, v, 20, 20, 51) - 0.5) * 0.5, x = u * K + wob, y = v * K + (pn(u, v, 20, 20, 52) - 0.5) * 0.5;
    const i = FL(x), j = FL(y), fx = x - i - 0.5, fy = y - j - 0.5, dir = FL((((i % K) + K) % K) / 10) % 2 ? 1 : -1;
    const c = (((i * dir + j) % 4) + 4) % 4, over = c < 2, along = over ? (c + (over && dir ? 0.5 : 0.5) + fy) / 2 : (c - 2 + 0.5 + fx) / 2;
    const across = over ? fx : fy, round = Math.sqrt(M(0, 1 - across * across * 3.4)), belly = 0.65 + 0.35 * S(PI * clamp(along));
    const tw = 0.5 + 0.5 * S(((over ? fx * 0.9 + fy : fx + fy * 0.9)) * 13), fz = pn(u, v, 170, 170, 53), fz2 = pn(u, v, 60, 60, 54);
    if (over) ink(0.86, 0.83, 0.77); else ink(0.66, 0.62, 0.56);
    shade((0.52 + 0.48 * round * belly) * (0.90 + 0.12 * tw) * (0.80 + 0.28 * fz + 0.12 * fz2));
    o.h = round * belly * 0.42 + tw * 0.06 + fz * 0.22 + fz2 * 0.12; o.q = 0.96; o.a = fz2; } },
  { bump: 2.4, f(u, v) {                       // old enamelled tin: worn, dulled, rust at the pits
    const a = pn(u, v, 5, 5, 61), b = pn(u, v, 17, 17, 62), c = pn(u, v, 64, 64, 63), d = pn(u, v, 200, 200, 64);
    const rust = ss(0.60, 0.74, a * 0.5 + b * 0.34 + c * 0.2), scr = ss(0.80, 0.86, pn(u + v * 0.3, v, 90, 7, 65));
    ink(0.74, 0.74, 0.72); shade(0.80 + 0.22 * b + 0.12 * c); toward(0.92, 0.92, 0.90, scr * 0.35); toward(0.43, 0.225, 0.115, rust * (0.6 + 0.4 * d));
    o.h = rust * (0.18 + 0.2 * d) + c * 0.05 + a * 0.12 - scr * 0.03; o.q = 0.42 + 0.14 * c + rust * 0.42; o.a = rust; } },
];
async function buildTiles() {
  const L = PAINT.length, col = new Uint8Array(N * N * 4 * L), nor = new Uint8Array(N * N * 4 * L), h = new Float32Array(N * N);
  for (let l = 0; l < L; l++) {
    await new Promise(q => setTimeout(q, 0));      // let the page breathe
    const { f, bump } = PAINT[l], base = l * N * N * 4;
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { f((i + 0.5) / N, (j + 0.5) / N); const q = base + k * 4;
      col[q] = clamp(o.r) * 255; col[q + 1] = clamp(o.g) * 255; col[q + 2] = clamp(o.b) * 255; col[q + 3] = 255;
      nor[q + 2] = clamp(o.q) * 255; nor[q + 3] = clamp(o.a) * 255; h[k] = o.h; }
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      const x = (h[j * N + ((i + N - 1) & (N - 1))] - h[j * N + ((i + 1) & (N - 1))]) * bump * 0.5, y = (h[((j + N - 1) & (N - 1)) * N + i] - h[((j + 1) & (N - 1)) * N + i]) * bump * 0.5;
      const m = 1 / Math.sqrt(x * x + y * y + 1), q = base + k * 4; nor[q] = (x * m * 0.5 + 0.5) * 255; nor[q + 1] = (y * m * 0.5 + 0.5) * 255; }
  }
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, N, N, L); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return [mk(col, true), mk(nor, false)];
}
function buildMist() {                         // tiling cloud for the steam
  const n = 128, d = new Uint8Array(n * n * 4);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const u = i / n, v = j / n;
    const f = s => pn(u, v, 4, 4, s) * 0.5 + pn(u, v, 8, 8, s + 1) * 0.28 + pn(u, v, 18, 18, s + 2) * 0.15 + pn(u, v, 40, 40, s + 3) * 0.07;
    d[k] = f(71) * 255; d[k + 1] = f(81) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- geometry
// v: x y z, texture u v, tint r g b, ao, layer (or kind), snow
class Shape {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.d = []; this.i = []; }
  grid(nu, nv, f, flip = false) {
    const base = this.p.length / 3, v = { x: 0, y: 0, z: 0, u: 0, v: 0, r: 1, g: 1, b: 1, ao: 1, l: 0, s: 0 }, P = [], key = new Map(), own = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { v.r = v.g = v.b = v.ao = 1; v.s = 0; f(i / nu, j / nv, v, i, j);
      P.push(v.x, v.y, v.z); this.t.push(v.u, v.v); this.c.push(v.r, v.g, v.b, v.ao); this.d.push(v.l, v.s);
      const k = `${Math.round(v.x * 2e4)},${Math.round(v.y * 2e4)},${Math.round(v.z * 2e4)}`; if (!key.has(k)) key.set(k, own.length); own.push(key.get(k)); }
    const nn = new Float64Array(P.length), W = nu + 1, face = (a, b, c) => { if (flip) { const q = b; b = c; c = q; }
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z < 1e-20) return;
      this.i.push(base + a, base + b, base + c); for (const q of [a, b, c]) { const g = own[q] * 3; nn[g] += x; nn[g + 1] += y; nn[g + 2] += z; } };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; face(a, b, d); face(a, d, c); }
    for (let k = 0; k < own.length; k++) { const g = own[k] * 3, m = hypot(nn[g], nn[g + 1], nn[g + 2]); if (m) this.n.push(nn[g] / m, nn[g + 1] / m, nn[g + 2] / m); else this.n.push(0, 1, 0); }
    for (const q of P) this.p.push(q);
  }
  // spin a profile of [radius, y] points round the y axis
  lathe(pts, seg, sub, w, scale = 8) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'), q = new THREE.Vector3(), nv = (pts.length - 1) * sub;
    this.grid(seg, nv, (a, b, v) => { cv.getPoint(b, q); const t = a * 2 * PI; v.x = C(t) * M(0, q.x); v.z = S(t) * M(0, q.x); v.y = q.y; v.u = a * Math.round(scale * 0.3) ; v.v = b * pts.length * 0.01 * scale; w(v, a, b); }, true);
  }
  tube(pts, rad, seg, around, w, closed = false) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'centripetal'), fr = cv.computeFrenetFrames(seg, closed), q = new THREE.Vector3(), L = cv.getLength();
    this.grid(around, seg, (a, b, v, i, j) => { cv.getPointAt(b, q); const t = a * 2 * PI, r = (typeof rad === 'function' ? rad(b, a) : rad), n = fr.normals[j], m = fr.binormals[j], c = C(t) * r, s = S(t) * r;
      v.x = q.x + n.x * c + m.x * s; v.y = q.y + n.y * c + m.y * s; v.z = q.z + n.z * c + m.z * s; v.u = a * 0.2; v.v = b * L * 8; w(v, a, b); }, true);
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.t, 2)); g.setAttribute('tint', f(this.c, 4)); g.setAttribute('dat', f(this.d, 2));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
// Naive surface nets: turns a distance function into a smooth skin.
function skin(shape, sdf, lo, hi, cell, paint) {
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
  const at = (i, j, k) => i + nx * (j + ny * k), D = new Float32Array(nx * ny * nz), V = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const v = { r: 1, g: 1, b: 1, ao: 1, l: 0, s: 0, u: 0, v: 0 }, e = cell * 0.4;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0; const c = []; for (let q = 0; q < 8; q++) c.push(D[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
    for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) if (!(a & b)) { const p = c[a], q = c[a | b]; if ((p < 0) === (q < 0)) continue; const t = p / (p - q); n++;
      sx += (a & 1) + (b === 1 ? t : 0); sy += ((a >> 1) & 1) + (b === 2 ? t : 0); sz += (a >> 2) + (b === 4 ? t : 0); }
    if (!n) continue;
    const x = lo[0] + (i + sx / n) * cell, y = lo[1] + (j + sy / n) * cell, z = lo[2] + (k + sz / n) * cell;
    let gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e); const m = 1 / (hypot(gx, gy, gz) || 1);
    V[at(i, j, k)] = shape.p.length / 3; v.r = v.g = v.b = v.ao = 1; v.s = 0; paint(x, y, z, v);
    shape.p.push(x, y, z); shape.n.push(gx * m, gy * m, gz * m); shape.t.push(v.u, v.v); shape.c.push(v.r, v.g, v.b, v.ao); shape.d.push(v.l, v.s);
  }
  const quad = (a, b, c, d, f) => f ? shape.i.push(a, b, c, a, c, d) : shape.i.push(a, c, b, a, d, c);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = D[at(i, j, k)] < 0;
    if (s !== D[at(i + 1, j, k)] < 0) quad(V[at(i, j - 1, k - 1)], V[at(i, j, k - 1)], V[at(i, j, k)], V[at(i, j - 1, k)], s);
    if (s !== D[at(i, j + 1, k)] < 0) quad(V[at(i - 1, j, k - 1)], V[at(i - 1, j, k)], V[at(i, j, k)], V[at(i, j, k - 1)], s);
    if (s !== D[at(i, j, k + 1)] < 0) quad(V[at(i - 1, j - 1, k)], V[at(i, j - 1, k)], V[at(i, j, k)], V[at(i - 1, j, k)], s); }
}

const LOD = TIER.name === 'quest' ? 0.75 : 1, seg = n => Math.max(3, Math.round(n * LOD));

function woodShape() {
  const g = new Shape(), { x0, x1, z: zc, r: R, y: Y } = BENCH;
  // --- the split log
  const rad = x => R * (1 + 0.05 * (x1 - x) / (x1 - x0) - 0.04 + 0.05 * n3(x * 2.1, 3, 5)), bend = x => 0.010 * S(x * 2.3);
  const facet = (x, z) => { const a = x * 11 + n3(x * 3, z * 9, 6) * 2.2 + FL(z * 11 + 0.5 + n3(x * 2, 1, 7)) * 0.63, k = a - FL(a) - 0.5; return -0.0042 * (1 - 4 * k * k) * (0.6 + n3(FL(a), FL(z * 11), 8)); };
  const topY = (x, z) => Y + facet(x, z) + 0.006 * n3(x * 5, z * 12, 9) - 0.004 * (1 - ss(0.15, 0.45, abs(x + 0.02)));     // the seat is worn a little
  const end = (x) => { const a = M(0, 0.022 - (x - x0)), b = M(0, 0.022 - (x1 - x)), t = M(a, b) / 0.022; return 0.018 * (1 - Math.sqrt(M(0, 1 - t * t))); };
  const seat = x => ss(0.20, 0.34, abs(x)) * (1 - ss(RUG.w / 2 + 0.045, RUG.w / 2 - 0.01, abs(x - RUG.x)));
  const rugShade = (x, z) => { const d = M(abs(x - RUG.x) - RUG.w / 2, abs(z - 0.02) - 0.2); return 0.35 + 0.65 * ss(-0.02, 0.07, d); };
  const stretch = u => { const e = 0.022 / (x1 - x0), k = 0.06; return u < k ? e * u / k : u > 1 - k ? 1 - e * (1 - u) / k : lerp(e, 1 - e, (u - k) / (1 - 2 * k)); };
  g.grid(seg(110), seg(22), (u, w, v) => { const x = lerp(x0, x1, stretch(u)), r = rad(x) - 0.007, q = w * 2 - 1, k = Math.sign(q) * Math.pow(abs(q), 0.8);
    const e = M(0, abs(k) - 0.90) / 0.10, round = 0.014 * (1 - Math.sqrt(M(0, 1 - e * e))); const z = zc + bend(x) + k * r * (1 + 0.012 * n3(x * 14, k > 0 ? 1 : 2, 10));
    v.x = x; v.z = z; v.y = topY(x, z) - round - end(x); v.u = x / 0.80 + 0.13; v.v = (z - zc) / 0.36 + 0.31; v.l = HEWN;
    const st = 0.88 + 0.26 * n3(x * 3, z * 5, 11) + 0.18 * n3(x * 11, z * 14, 12), wear = 1 - ss(0.1, 0.4, abs(x)) * 0.10; v.r = st * wear * 1.02; v.g = st * wear; v.b = st * wear * 0.97;
    v.ao = rugShade(x, z); v.s = seat(x) * (1 - ss(0.93, 1, abs(k)) * 0.5); }, true);
  g.grid(seg(90), seg(26), (u, w, v) => { const x = lerp(x0 + 0.002, x1 - 0.002, stretch(u)), q0 = min(w, 1 - w), a = PI * clamp((w - 0.04) / 0.92), lip = S(PI / 2 * clamp(q0 / 0.04));
    const bump = 0.010 * n3(x * 9, a * 5, 13) + 0.007 * n3(x * 26, a * 13, 14), r = rad(x) + 0.004 + bump * lip - (1 - lip) * 0.026 - end(x) * 0.6; const cz = zc + bend(x);
    v.x = x; v.z = cz - C(a) * r; v.y = Y - 0.008 - S(a) * r * 0.93 - 0.010 * (1 - Math.sqrt(1 - Math.pow(1 - lip, 2))); v.u = a * R / 0.34; v.v = x / 0.40; v.l = BARK;
    const st = 0.95 + 0.5 * n3(x * 4, a * 2, 15), m = ss(0.1, 0.5, S(a)) * ss(0.05, 0.3, n3(x * 3, a * 3, 16) + 0.1) * 0.5; v.r = st * (1 - m * 0.45); v.g = st * (1 + m * 0.05); v.b = st * (1 - m * 0.6); v.ao = lerp(0.95, 0.30, ss(0.2, 0.95, S(a))); });
  for (const sd of [0, 1]) g.grid(seg(44), seg(9), (u, w, v) => { const x = sd ? x1 : x0, a = u * PI, q = Math.sqrt(w), r = (rad(x) - 0.003) * q, cz = zc + bend(x), dir = sd ? 1 : -1;
    const y = -S(a) * r * 0.93; v.z = cz - C(a) * r; v.y = Y - 0.016 + y; v.x = x - dir * (0.010 * ss(0.86, 1, q) * ss(0.86, 1, q) + 0.012 * n3(v.z * 9, y * 9, 17) + 0.03 * y); v.l = END; v.u = 0.5 + (v.z - cz) / R * 0.46; v.v = 0.5 + y / R * 0.46 - 0.02; v.r = v.g = v.b = 0.82; v.ao = 0.9; }, !sd);
  // --- two short rounds it rests on, laid across
  for (const [lx, r0, z0, z1] of [[-0.70, 0.118, -0.17, 0.25], [0.24, 0.124, -0.155, 0.27]]) {
    const cy = 0.105, bump = (a, z) => 0.012 * n3(C(a) * 3 + 8, z * 14 + S(a) * 3 + lx * 9, 18) + 0.006 * n3(C(a) * 9 + 20, z * 30 + S(a) * 9, 19);
    g.grid(seg(30), seg(14), (u, w, v) => { const a = u * 2 * PI, e = M(0, abs(w * 2 - 1) - 0.94) / 0.06, z = lerp(z0, z1, w), r = r0 + bump(a, z) - 0.008 * e * e; v.x = lx + C(a) * r; v.y = cy + S(a) * r; v.z = z;
      v.u = Math.round(2 * PI * r0 / 0.34) * u; v.v = z / 0.34 + lx; v.l = BARK; v.ao = lerp(0.35, 0.8, ss(-1, 0.1, S(a))) * lerp(1, 0.5, ss(0.3, 0.9, S(a))); const m = 0.35 * ss(0.2, -0.6, S(a)); v.r = 1 - m * 0.5; v.g = 1; v.b = 1 - m * 0.6; });
    for (const sd of [0, 1]) g.grid(seg(30), 6, (u, w, v) => { const a = u * 2 * PI, q = Math.sqrt(w), z = sd ? z1 : z0, r = (r0 + bump(a, z) * q - 0.007) * q, dir = sd ? 1 : -1; v.x = lx + C(a) * r; v.y = cy + S(a) * r; v.z = z + dir * (0.004 - 0.008 * ss(0.8, 1, q) + 0.01 * n3(v.x * 12, v.y * 12, 20));
      v.u = 0.5 + C(a + lx * 4) * q * 0.47; v.v = 0.5 + S(a + lx * 4) * q * 0.47; v.l = END; const k = lerp(0.45, 0.80, ss(-1, 0.8, S(a) * q)); v.r = v.g = v.b = k; v.ao = 0.85; }, !!sd); }
  // --- the stump
  const T = STUMP, out = a => T.r * (1 + 0.05 * C(2 * a + 0.6) + 0.035 * C(3 * a + 2.1) + 0.05 * n3(C(a) * 4 + 9, S(a) * 4 + 9, 21));
  const flat = (x, z) => 0.0035 * n3(x * 16, z * 16, 22) + 0.012 * ss(0.150, 0.172, x * 0.90 - z * 0.44 + 0.012 * n3(x * 40, z * 40, 23));      // the hinge the saw left
  const base = groundHeight(T.x, T.z);
  g.grid(seg(120), seg(20), (u, w, v) => { const a = u * 2 * PI, h = w < 0.86 ? w / 0.86 : 1, over = w > 0.86 ? (w - 0.86) / 0.14 : 0, r1 = out(a), y01 = Math.pow(h, 1.25);
    const root = exp(-y01 * T.y / 0.085) * (0.18 + 0.34 * Math.pow(0.5 + 0.5 * C(5 * a + 0.8 + n3(C(a) * 2, S(a) * 2, 24) * 2), 2)), bark = (0.018 * n3(C(a) * 6 + 7, S(a) * 6 + 7 + y01 * 5, 25) + 0.009 * n3(C(a) * 15 + 17, S(a) * 15 + 17 + y01 * 9, 26)) * (1 - 0.45 * y01);
    let r = r1 * (1 + root) + bark * (1 - over), y = lerp(base - 0.05, T.y - 0.006, y01) + flat(C(a) * r1, S(a) * r1) * y01; if (over) { r -= over * 0.024; y += S(over * PI) * 0.005 - over * over * 0.016; }
    v.x = T.x + C(a) * r; v.z = T.z + S(a) * r; v.y = y; v.u = u * 5; v.v = (y01 * T.y + over * 0.02) / 0.34; v.l = BARK;
    const m = ss(0.42, 0.02, y01 + 0.7 * n3(C(a) * 4, S(a) * 4 + y01 * 3, 27)), st = 0.95 + 0.4 * n3(C(a) * 3, S(a) * 3 + y01 * 2, 28); v.r = st * (1 - 0.62 * m); v.g = st * (1 - 0.12 * m); v.b = st * (1 - 0.72 * m); v.ao = lerp(0.42, 1, ss(0, 0.45, y01)); v.s = over > 0 ? 0.62 : 0; }, true);
  g.grid(seg(120), seg(14), (u, w, v) => { const a = u * 2 * PI, q = w, r = (out(a) - 0.015) * q, x = C(a) * r, z = S(a) * r; v.x = T.x + x; v.z = T.z + z; v.y = T.y - 0.003 + flat(x, z) - 0.006 * ss(0.93, 1, q); v.l = END; v.u = 0.5 + x / T.r * 0.47; v.v = 0.5 + z / T.r * 0.47;
    const st = 0.95 + 0.3 * n3(x * 14, z * 14, 29); v.r = st; v.g = st; v.b = st * 0.98; const dl = hypot(v.x - LAMP.x, v.z - LAMP.z), dc = hypot(v.x - CUP.x, v.z - CUP.z); v.s = ss(0.085, 0.13, dl) * ss(0.065, 0.10, dc) * (1 + 0.35 * ss(0.8, 1, q)); });
  return g.build();
}

function rugShape() {                          // one sheet, folded to and fro, its last length over the edge
  const g = new Shape(), pts = [], y0 = BENCH.y + 0.008, gap = 0.0165, zf = -0.125, zb = 0.185, V2 = (z, y) => pts.push(new THREE.Vector3(0, y, z));
  const fold = (z, y, dir, r) => { for (let i = 0; i <= 5; i++) { const a = -PI / 2 + PI * i / 5; V2(z + dir * C(a) * r * 1.35, y + r + S(a) * r); } };
  for (let i = 0; i < 5; i++) { const y = y0 + i * gap, f = zf + [0, 0.004, 0.010, 0.003, 0][i], b = zb - [0.012, 0, 0.007, 0, 0.004][i], fw = i % 2 === 0;
    for (let k = 1; k < 7; k++) V2(fw ? lerp(b, f, k / 7) : lerp(f, b, k / 7), y); if (i < 4) fold(fw ? f : b, y, fw ? -1 : 1, gap / 2); }
  const yt = y0 + 4 * gap; for (const [z, y] of [[-0.150, yt - 0.001], [-0.176, yt - 0.007], [-0.196, yt - 0.024], [-0.206, yt - 0.052], [-0.208, yt - 0.09], [-0.205, yt - 0.13], [-0.204, yt - 0.175], [-0.206, yt - 0.215]]) V2(z, y);
  const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = cv.getLength(); cv.arcLengthDivisions = 900; cv.updateArcLengths();
  const q = new THREE.Vector3(), t = new THREE.Vector3(), th = 0.0036, hangS = L - 0.23;
  const place = (s, x, side, v) => {           // s along the sheet, x across it (-1..1), side: offset along the normal
    cv.getPointAt(clamp(s / L), q); cv.getTangentAt(clamp(s / L), t); const nz = -t.y, ny = t.z, flipN = -1;      // normal in the zy plane
    const X = RUG.x + 0.012 * n3(s * 3.1, 4, 31) + 0.004 * n3(s * 15, 4, 32) + x * RUG.w / 2 * (1 + 0.010 * n3(s * 5, x > 0 ? 1 : 2, 33)), hang = ss(hangS, L, s), lift = clamp((q.y - y0) / (4 * gap));
    const sag = (1 - hang) * lift * (0.012 * n3(X * 9 + 4, q.z * 8, 34) + 0.006 * n3(X * 24, q.z * 20, 35) - 0.008 * ss(0.75, 1, abs(x)));
    const wave = hang * (0.013 * S(X * 38 + 1) + 0.010 * S(X * 17) + 0.02 * n3(X * 12, s * 4, 36)), n = side * flipN;
    v.x = X + hang * 0.006 * S(s * 20 + x * 3); v.y = q.y + ny * n + sag; v.z = q.z + nz * n - wave - hang * 0.004; };
  const A = seg(18), ring = []; for (let i = 0; i <= A; i++) ring.push([lerp(-1, 1, i / A), 1]); for (let i = 1; i < 4; i++) ring.push([1, C(i * PI / 4), S(i * PI / 4)]); for (let i = 0; i <= A; i++) ring.push([lerp(1, -1, i / A), -1]); for (let i = 1; i < 4; i++) ring.push([-1, -C(i * PI / 4), -S(i * PI / 4)]); ring.push([-1, 1]);
  const Ln = seg(132);
  g.grid(ring.length - 1, Ln, (u, w, v, i, j) => { const [x, sd, ex = 0] = ring[i], s = w * L, tip = min(1, min(j, Ln - j) + 0.15); place(s, x * 0.985, sd * th * tip, v); v.x += ex * th * 1.3;
    v.u = (x + 1) / 2 * RUG.w / 0.085; v.v = s / 0.085; v.l = WOOL; const lay = clamp((v.y - y0) / (4 * gap)), top = sd > 0 ? ss(L - 0.575, L - 0.545, s) : 0; const inner = abs(x) < 0.97;
    v.ao = lerp(s > hangS ? 0.6 : inner ? 0.35 : lerp(0.45, 0.85, lay) * lerp(0.75, 1, abs(ex)), 1, top); if (inner && sd < 0 && s > L - 0.61 && s < L - 0.545) v.ao = 0.8; v.s = top * 0.42; });
  // blanket stitch down both edges, and yarn ends at the hem
  const a = {}, b = {}, c = {}, yarn = (v) => { v.l = WOOL; v.u *= 0.35; v.v *= 0.35; v.r = 0.60; v.g = 0.40; v.b = 0.31; v.ao = 0.9; };
  const step = 0.0125 / LOD; for (const e of [-1, 1]) for (let s = 0.02, k = 0; s < L - 0.01; s += step, k++) { const j = 0.0015 * n3(k * 1.7, e, 37);
    if (e < 0 && s < L - 0.55) continue;       // the far edge of the inner folds is never seen
    const inn = 1 - (0.038 + 0.008 * n3(k * 2.3, 5, 38)); place(s + j, e * inn, th + 0.0007, a); place(s, e * 1.0, 0, b); b.x += e * th * 1.5; place(s - j, e * inn, -th - 0.0007, c);
    const m = {}; place(s, e * 0.985, th + 0.0009, m); const m2 = {}; place(s, e * 0.985, -th - 0.0009, m2);
    g.tube([[a.x, a.y, a.z], [m.x, m.y, m.z], [b.x, b.y, b.z], [m2.x, m2.y, m2.z], [c.x, c.y, c.z]], 0.00095, 5, 3, v => { yarn(v); if (s < hangS) v.ao = lerp(0.5, 0.95, clamp((v.y - y0) / (4 * gap))); }); }
  const rnd = rng(7), F = seg(46); for (let k = 0; k < F; k++) { const x = lerp(-0.965, 0.965, (k + 0.5 + (rnd() - 0.5) * 0.4) / F); place(L - 0.002, x, 0, a); const len = 0.034 + rnd() * 0.012, dx = (rnd() - 0.5) * 0.010, dz = (rnd() - 0.5) * 0.010;
    g.tube([[a.x, a.y + 0.004, a.z], [a.x + dx * 0.3, a.y - len * 0.35, a.z + dz * 0.6], [a.x + dx * 0.8, a.y - len * 0.7, a.z + dz], [a.x + dx, a.y - len, a.z + dz * 0.8]], p => 0.0021 * (p < 0.04 ? 0.5 : p > 0.93 ? 0.9 : 1 - 0.28 * exp(-Math.pow((p - 0.22) / 0.05, 2))), 7, 5, (v, u, p) => { v.l = WOOL; v.u = u * 0.14 + p * 0.5; v.v = p * 0.45; v.r = 0.98; v.g = 0.95; v.b = 0.88; v.ao = 0.95; }); }
  return { geo: g.build(), L };
}

const FILL = 0.0385;                           // how full the cup is
function cupShape() {
  const g = new Shape(), sm = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); }, sM = (a, b, k) => -sm(-a, -b, k);
  const ell = (x, y, z, a, b, c) => { const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 ? k0 * (k0 - 1) / k1 : -min(a, b, c); };
  const lip = (x, z) => 0.0545 + 0.10 * x * x * 6 * 0.5 + (x > 0 ? x * 0.06 : 0) + 0.0012 * S(z * 60 + 1);
  const cuts = (x, y, z) => { const a = Math.atan2(z, x) * 4.8 / 1 + FL(y / 0.013) * 0.55, k = a - FL(a) - 0.5, m = (y / 0.013) - FL(y / 0.013) - 0.5; return 0.0011 * (k * k + m * m * 0.7) * 2 - 0.0005; };      // knife facets
  const sdf = (x, y, z) => {
    let bowl = ell(x, y - 0.041, z, 0.058, 0.0465, 0.0505) - cuts(x, y, z); bowl = sM(bowl, 0.0035 - y, 0.006);
    const t = clamp((x - 0.045) / 0.075), hy = 0.0475 + 0.012 * t * t - 0.003 * S(t * PI), hw = lerp(0.027, 0.0165, ss(0, 0.8, t)) + 0.003 * ss(0.75, 1, t), hh = lerp(0.0075, 0.0048, t);
    const ex = abs(x - 0.078) - 0.046, qx = M(ex + 0.010, 0), qy = abs(y - hy) - hh + 0.0040, qz = abs(z) - hw + 0.010; const han = hypot(qx, M(qz, 0) , 0) - 0.010 + 0, slab = sM(han, qy - 0.0040, 0.005);
    let d = sm(bowl, slab, 0.014); d = sM(d, y - lip(x, z), 0.0035);
    d = sM(d, -ell(x, y - 0.0465, z, 0.0505, 0.0395, 0.0435), 0.0030);
    d = sM(d, -(hypot((x - 0.079) / 1.35, z) - 0.0105), 0.0045); d = sM(d, -(hypot(x - 0.112, z) - 0.0026), 0.0018);
    return d; };
  skin(g, sdf, [-0.066, -0.004, -0.058], [0.132, 0.072, 0.058], TIER.name === 'quest' ? 0.0036 : 0.0028, (x, y, z, v) => { const inn = ss(0.0035, 0.0005, ell(x, y - 0.0465, z, 0.0505, 0.0395, 0.0435)); v.l = 0;
    v.ao = lerp(lerp(0.45, 1, ss(0.0, 0.028, y)), lerp(0.45, 1, ss(0.02, 0.055, y)), inn); const wet = inn * ss(FILL + 0.007, FILL, y), burn = 1 - 0.1 * inn, dk = lerp(burn, 0.5, wet), rim = 1 + 0.08 * ss(0.05, 0.056, y); v.r = dk * rim; v.g = dk * 0.98 * rim; v.b = dk * 0.95 * rim; });
  g.grid(28, 5, (u, w, v) => { const a = u * 2 * PI, e = 1 / hypot(C(a) / 0.0500, S(a) / 0.0430) * Math.sqrt(M(0, 1 - Math.pow((FILL - 0.0465) / 0.0395, 2))) + 0.0008, r = e * w; v.x = C(a) * r; v.z = S(a) * r; v.y = FILL + 0.0012 * ss(0.86, 1, w); v.l = 1; v.r = 0.036; v.g = 0.015; v.b = 0.008; });
  // a leather thong through the end of the handle
  const lea = v => { v.l = 2; v.r = 0.20; v.g = 0.095; v.b = 0.045; v.ao = 0.9; };
  g.tube([[0.112, 0.052, 0], [0.114, 0.064, 0.001], [0.124, 0.067, 0.002], [0.134, 0.056, 0.004], [0.139, 0.030, 0.007], [0.136, 0.008, 0.012], [0.128, 0.0022, 0.021], [0.112, 0.0020, 0.026], [0.100, 0.0026, 0.018], [0.104, 0.010, 0.008], [0.110, 0.030, 0.003], [0.112, 0.046, 0]], 0.0014, 54, 6, lea);
  g.tube([[0.1335, 0.052, 0.0015], [0.137, 0.050, 0.004], [0.1365, 0.047, 0.0065], [0.133, 0.048, 0.004], [0.1335, 0.052, 0.0015]], 0.0016, 12, 5, lea);
  return g.build();
}

function lampShape() {                         // a barn lantern, 27 cm, dull green enamel and brass
  const g = new Shape(), paint = (r, gg, b, ao = 1, m = 0) => v => { v.l = m; v.r = r; v.g = gg; v.b = b; v.ao = ao; }, GREEN = [0.155, 0.225, 0.185], TIN = [0.52, 0.51, 0.48], BRASS = [0.62, 0.43, 0.17], n = seg(40);
  const chip = v => { const k = ss(0.12, 0.30, n3(v.x * 60 + 9, v.z * 60 + v.y * 40, 41) + 0.7 * n3(v.x * 190, v.z * 190 + v.y * 150, 42)); v.r = lerp(v.r, 0.33, k); v.g = lerp(v.g, 0.27, k); v.b = lerp(v.b, 0.22, k); v.l = lerp(v.l, 0.6, k); };
  g.lathe([[0, 0.003], [0.055, 0.003], [0.0615, 0.0005], [0.0655, 0.0025], [0.0665, 0.007], [0.0650, 0.011], [0.0640, 0.013], [0.0645, 0.022], [0.0645, 0.034], [0.0655, 0.0365], [0.0650, 0.0395], [0.0600, 0.0430], [0.0500, 0.0475], [0.0380, 0.0510], [0.0300, 0.0530], [0.0265, 0.0550]], n, 3, v => { paint(...GREEN)(v); chip(v); v.ao = lerp(0.35, 1, ss(0, 0.02, v.y)); v.s = ss(0.038, 0.045, v.y) * 0.8; });
  g.lathe([[0.0265, 0.054], [0.0270, 0.058], [0.0245, 0.060], [0.0245, 0.066], [0.0400, 0.0685], [0.0425, 0.0700], [0.0425, 0.0725], [0.0395, 0.0735], [0.0290, 0.0735], [0.0200, 0.0745], [0.0165, 0.080], [0.0120, 0.0845], [0.0055, 0.0865], [0.0045, 0.0845]], n, 2, v => { paint(...BRASS, 0.75, 1)(v); });
  g.lathe([[0.0045, 0.083], [0.0045, 0.0905], [0, 0.0912]], 10, 2, paint(0.055, 0.045, 0.04, 1, 0));             // wick
  g.lathe([[0.0245, 0.1490], [0.0300, 0.1475], [0.0345, 0.1490], [0.0350, 0.1530], [0.0330, 0.1560], [0.0325, 0.1720], [0.0335, 0.1745], [0.0480, 0.1735], [0.0500, 0.1750], [0.0490, 0.1775], [0.0360, 0.1850], [0.0290, 0.1920], [0.0275, 0.1990], [0.0290, 0.2020], [0.0315, 0.2025], [0.0315, 0.2045], [0.0220, 0.2110], [0.0090, 0.2145], [0, 0.2150]], n, 3, v => { paint(...GREEN)(v); chip(v); const soot = ss(0.176, 0.205, v.y); v.r *= 1 - 0.55 * soot; v.g *= 1 - 0.6 * soot; v.b *= 1 - 0.55 * soot; v.s = ss(0.174, 0.177, v.y) * 0.9; });
  // dark vent slots round the chimney
  for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI + 0.2, r = 0.0331; g.tube([[C(a) * r, 0.1595, S(a) * r], [C(a) * r, 0.1645, S(a) * r], [C(a) * r, 0.1695, S(a) * r]], b => 0.0021 * Math.sqrt(M(0.02, 1 - Math.pow(b * 2 - 1, 4))), 5, 5, paint(0.02, 0.018, 0.016, 0.5, 0)); }
  for (const s of [-1, 1]) {
    g.tube([[s * 0.050, 0.040, 0], [s * 0.066, 0.049, 0], [s * 0.0765, 0.066, 0], [s * 0.0785, 0.090, 0], [s * 0.0785, 0.120, 0], [s * 0.0775, 0.148, 0], [s * 0.0700, 0.170, 0], [s * 0.0560, 0.1815, 0], [s * 0.0340, 0.1865, 0]], b => 0.0068 + 0.0006 * exp(-Math.pow((b - 0.5) / 0.02, 2)), seg(30), seg(12), v => { paint(...GREEN)(v); chip(v); v.s = ss(0.16, 0.18, v.y) * 0.8; });
    g.tube([[s * 0.0778, 0.1475, 0], [s * 0.0835, 0.150, 0], [s * 0.0850, 0.157, 0], [s * 0.0820, 0.162, 0], [s * 0.0775, 0.160, 0]], 0.0017, 10, 5, paint(...TIN, 1, 1));   // ears
  }
  const hoop = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI; hoop.push([C(a) * 0.0835, 0.156 + S(a) * 0.098 * C(0.62), -S(a) * 0.098 * S(0.62)]); } g.tube(hoop, 0.0015, seg(44), 6, paint(...TIN, 1, 1));
  const grip = []; for (let i = 0; i <= 4; i++) { const a = PI * (0.40 + 0.20 * i / 4); grip.push([C(a) * 0.0835, 0.156 + S(a) * 0.098 * C(0.62), -S(a) * 0.098 * S(0.62)]); } g.tube(grip, b => 0.0050 * Math.sqrt(M(0.03, 1 - Math.pow(abs(b * 2 - 1), 5))), 14, 10, paint(0.17, 0.095, 0.05, 1, 0));
  for (const y of [0.098, 0.124]) { const c = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; c.push([C(a) * 0.0472, y, S(a) * 0.0472]); } g.tube(c, 0.0012, seg(48), 5, paint(...TIN, 1, 1), true); }       // wire guard
  for (const a of [PI / 2 - 0.5, PI / 2 + 0.5, -PI / 2 - 0.5, -PI / 2 + 0.5]) g.tube([[C(a) * 0.041, 0.072, S(a) * 0.041], [C(a) * 0.0462, 0.082, S(a) * 0.0462], [C(a) * 0.0484, 0.098, S(a) * 0.0484], [C(a) * 0.0484, 0.124, S(a) * 0.0484], [C(a) * 0.044, 0.143, S(a) * 0.044], [C(a) * 0.035, 0.152, S(a) * 0.035]], 0.0012, 16, 5, paint(...TIN, 1, 1));
  { const c = new Shape(); c.lathe([[0.0095, 0], [0.0100, 0.004], [0.0112, 0.0045], [0.0112, 0.0095], [0.0095, 0.0115], [0, 0.0118]], 16, 3, v => { const a = Math.atan2(v.z, v.x), k = 1 + 0.05 * S(a * 8) * ss(0.004, 0.005, v.y) * ss(0.0115, 0.0095, v.y); v.x *= k; v.z *= k; paint(...BRASS, 1, 1)(v); });      // filler cap
    const b = g.p.length / 3; for (let i = 0; i < c.p.length; i += 3) g.p.push(c.p[i] - 0.020, c.p[i + 1] + 0.0415, c.p[i + 2] + 0.043); for (const k of ['n', 't', 'c', 'd']) for (const q of c[k]) g[k].push(q); for (const q of c.i) g.i.push(q + b); }
  g.tube([[0.024, 0.0635, 0.006], [0.034, 0.0640, 0.022], [0.046, 0.0635, 0.044], [0.050, 0.0630, 0.050]], 0.0013, 10, 5, paint(...BRASS, 1, 1));                                  // wick wheel
  g.lathe([[0, -0.0014], [0.0062, -0.0014], [0.0070, 0], [0.0062, 0.0014], [0, 0.0014]], 14, 2, v => { const y = v.y; v.y = 0.063 + v.x; v.x = 0.050 + v.z * 0.76 + y * 0.6; v.z = 0.050 - v.z * 0.6 + y * 0.8; paint(...BRASS, 1, 1)(v); });
  return g.build();
}
// kinds: 0 glass, 1 flame, 2 halo. The last two are quads that turn to face you.
function glowShape() {
  const g = new Shape();
  g.lathe([[0.0262, 0.0735], [0.0290, 0.0765], [0.0370, 0.0880], [0.0415, 0.1010], [0.0410, 0.1150], [0.0360, 0.1300], [0.0290, 0.1420], [0.0265, 0.1500]], seg(40), 3, v => { v.l = 0; });
  g.grid(1, 1, (u, w, v) => { v.x = 0; v.y = 0.1075; v.z = 0; v.u = u; v.v = w; v.l = 1; v.r = (u - 0.5) * 0.030; v.g = (w - 0.5) * 0.052; v.b = 0; });
  g.grid(1, 1, (u, w, v) => { v.x = 0; v.y = 0.1075; v.z = 0; v.u = u; v.v = w; v.l = 2; v.r = (u - 0.5) * 0.42; v.g = (w - 0.5) * 0.42; v.b = 0.13; });
  // grid() drops zero-area faces, so index the two quads by hand
  const n = g.p.length / 3; for (const b of [n - 8, n - 4]) g.i.push(b, b + 1, b + 3, b, b + 3, b + 2);
  return g.build();
}

// ---------------------------------------------------------------- build
export async function create(ctx) {
  const group = new THREE.Group(); group.name = 'near';
  const [colT, norT] = await buildTiles(), mistT = buildMist(), uGlow = uniform(0), uLit = uniform(1), lookU = WINTER.u;
  const tint = attribute('tint', 'vec4'), dat = attribute('dat', 'vec2'), warm = vec3(1.0, 0.50, 0.17);
  const lampW = new THREE.Vector3(LAMP.x, STUMP.y - 0.002, LAMP.z), cupW = new THREE.Vector3(CUP.x, STUMP.y - 0.0035, CUP.z);
  const add = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = cast; group.add(m); return m; };
  const nmap = (n, k) => normalMap(vec3(n.xy, 1), float(k));
  const frost = vec3(0.70, 0.77, 0.90);
  const snowOn = (mask, noise) => smoothstep(0.34, 0.58, mask.mul(lookU).mul(smoothstep(0.35, 0.8, normalWorldGeometry.y)).add(noise.sub(0.5).mul(0.42)).sub(float(1).sub(lookU).mul(0.3)));
  const lift = positionLocal.add(vec3(0, 1, 0).mul(dat.y.mul(lookU).mul(0.013).mul(normalLocal.y.max(0))));

  // the lantern's light come back off the snow and the stump top
  const bounce = base => { const d = positionWorld.sub(uniform(lampW)); return base.mul(warm).mul(uGlow).mul(float(0.020).div(d.dot(d).add(0.09))).mul(positionViewDirection.dot(normalView).saturate().mul(0.5).add(0.5)); };

  { // wood
    const m = new THREE.MeshStandardNodeMaterial(), l = dat.x.add(0.5).floor(), c = texture(colT, uv()).depth(l), n = texture(norT, uv()).depth(l);
    const kiss = smoothstep(0.045, 0.13, positionWorld.distance(uniform(lampW))).mul(0.78).add(0.22).mul(smoothstep(0.022, 0.085, positionWorld.distance(uniform(cupW))).mul(0.72).add(0.28));
    const k = snowOn(dat.y, n.a), occ = tint.a.mul(kiss);
    m.positionNode = lift; m.colorNode = mix(c.rgb.mul(tint.rgb).mul(1.12), frost, k).mul(mix(float(1), occ, k.mul(-0.4).add(0.72))); m.aoNode = occ;
    m.roughnessNode = mix(n.b, float(0.85), k); m.metalnessNode = float(0); m.normalNode = nmap(n, k.oneMinus());
    m.emissiveNode = bounce(c.rgb.mul(tint.rgb).mul(occ)).mul(k.oneMinus());
    add(woodShape(), m, 'near-wood');
  }
  { // blanket
    const { geo, L } = rugShape(), m = new THREE.MeshStandardNodeMaterial(), l = float(WOOL), c = texture(colT, uv()).depth(l), n = texture(norT, uv()).depth(l), far = texture(norT, uv().mul(0.13)).depth(l).a;
    const yarn = 0.085 / 40, e = floor(uv().y.mul(0.085).negate().add(L).div(yarn).add(far.mul(1.2))).mul(yarn), band = (a, b) => smoothstep(a, a + 0.0011, e).mul(smoothstep(b, b + 0.0011, e).oneMinus());
    const isYarn = smoothstep(0.955, 0.965, tint.g.add(tint.r).mul(0.5));                 // stripes are woven in, not on the stitches
    const dark = band(0.040, 0.078).add(band(0.086, 0.092)).add(band(0.300, 0.306)).add(band(0.314, 0.352)).add(band(0.360, 0.366)).min(1), rust = band(0.052, 0.066).add(band(0.326, 0.340)).min(1);
    const wool = mix(mix(vec3(0.60, 0.555, 0.475), vec3(0.135, 0.105, 0.088), dark.mul(isYarn)), vec3(0.36, 0.115, 0.055), rust.mul(isYarn)).mul(far.mul(0.22).add(0.90));
    const rim = positionViewDirection.dot(normalView).saturate().oneMinus(), k = snowOn(dat.y, n.a).mul(0.5);
    const base = c.rgb.mul(1.25).mul(tint.rgb).mul(wool).mul(1.15);
    m.colorNode = mix(base.mul(rim.mul(rim).mul(0.7).add(1)), frost, k).mul(mix(float(1), tint.a, 0.7)); m.aoNode = tint.a; m.roughnessNode = float(0.97); m.metalnessNode = float(0); m.normalNode = nmap(n, 0.85);
    m.emissiveNode = base.mul(SUN.haze).mul(rim.pow(4)).mul(tint.a).mul(0.35).add(bounce(base.mul(tint.a)));      // back-lit fuzz
    add(geo, m, 'near-blanket');
  }
  const cup = new THREE.Vector3(CUP.x, STUMP.y - 0.0035, CUP.z);
  { // cup: planar birch from three sides, so the grain runs through the wood
    const m = new THREE.MeshStandardNodeMaterial(), p = positionLocal.mul(5.2), w0 = normalLocal.abs().pow(vec3(5)), w = w0.div(w0.x.add(w0.y).add(w0.z)), l = float(BIRCH), s = q => texture(colT, q).depth(l).rgb;
    const birch = s(p.xz.add(0.21)).mul(w.y).add(s(vec2(p.x, p.y).add(0.37)).mul(w.z)).add(s(vec2(p.z, p.y).add(0.63)).mul(w.x)), isW = smoothstep(0.4, 0.6, dat.x), isDrink = isW.mul(smoothstep(1.4, 1.6, dat.x).oneMinus());
    const base = mix(birch, vec3(1), isW).mul(tint.rgb); m.colorNode = base.mul(mix(float(1), tint.a, 0.75)); m.aoNode = tint.a; m.roughnessNode = mix(mix(float(0.46), float(0.8), isW), float(0.07), isDrink); m.metalnessNode = float(0);
    const fr = positionViewDirection.dot(normalView).saturate().oneMinus().pow(5).mul(0.95).add(0.035); m.emissiveNode = SUN.haze.mul(fr).mul(isDrink).mul(0.55).add(bounce(base.mul(tint.a)));
    const me = add(cupShape(), m, 'near-cup'); me.position.copy(cup); me.rotation.y = Math.atan2(-0.72, -0.70);
  }
  { // lantern
    const m = new THREE.MeshStandardNodeMaterial(), l = float(METAL), c = texture(colT, uv()).depth(l), n = texture(norT, uv()).depth(l), k = snowOn(dat.y, n.b);
    m.positionNode = lift; m.colorNode = mix(mix(c.rgb.mul(tint.rgb).mul(1.35), c.rgb, n.a.mul(0.8)), frost, k).mul(mix(float(1), tint.a, 0.7)); m.aoNode = tint.a;
    m.roughnessNode = mix(n.b, float(0.85), k); m.metalnessNode = dat.x.clamp(0, 1).mul(0.75).mul(n.a.oneMinus()).mul(k.oneMinus()); m.normalNode = nmap(n, 0.7);
    // what the flame lights from inside: the burner, the wires, the underside of the hood
    const d = positionLocal.sub(vec3(0, 0.108, 0)); m.emissiveNode = c.rgb.mul(tint.rgb).mul(warm).mul(uGlow).mul(float(0.0011).div(d.dot(d).add(0.0008))).mul(smoothstep(0.052, 0.040, d.xz.length()).mul(0.9).add(0.1));
    const me = add(lampShape(), m, 'near-lantern'); me.position.copy(lampW); me.rotation.y = -1.17;      // the side tubes stay clear of the flame, seen from the seat
  }
  const premult = () => { const m = new THREE.MeshBasicNodeMaterial(); m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.fog = false; return m; };
  { // glass, flame and its halo
    const m = premult(), kind = dat.x, isQ = smoothstep(0.4, 0.6, kind), centre = vec3(lampW.x, lampW.y + 0.1075, lampW.z);
    const f = cameraPosition.sub(centre).normalize(), rgt = vec3(f.z, 0, f.x.negate()).normalize(), upF = f.cross(rgt), isH = smoothstep(1.4, 1.6, kind);
    const face = positionLocal.add(rgt.mul(tint.x)).add(mix(vec3(0, 1, 0), upF, isH).mul(tint.y)).add(f.mul(tint.z));
    m.positionNode = mix(positionLocal, face, isQ);
    const q = uv().sub(0.5).mul(2), sway = sin(uTime.mul(2.3)).mul(0.05).add(sin(uTime.mul(5.1)).mul(0.03)).mul(uv().y), fx = q.x.add(sway).abs(), fy = uv().y;
    const wid = smoothstep(0.02, 0.30, fy).mul(smoothstep(0.95, 0.30, fy)).mul(0.62).add(0.001), body = smoothstep(wid, wid.mul(0.45), fx).mul(smoothstep(0.03, 0.12, fy)), core = smoothstep(wid.mul(0.75), 0, fx).mul(smoothstep(0.85, 0.35, fy));
    const flame = mix(vec3(1.0, 0.33, 0.05), vec3(1.0, 0.74, 0.34), core).mul(mix(1.6, 6.5, core)).mul(body).mul(mix(float(0.25), float(1), smoothstep(0.05, 0.3, fy)));
    const hr = q.length().oneMinus().saturate(), halo = warm.mul(hr.mul(hr).mul(hr)).mul(0.30);
    const nv = positionViewDirection.dot(normalView).abs(), fr = nv.oneMinus().pow(3), soot = smoothstep(0.120, 0.150, positionLocal.y).mul(0.35), lit = nv.mul(0.7).add(0.3);
    const gA = fr.mul(0.42).add(0.05).add(soot.mul(0.6)), gC = SUN.haze.mul(fr.mul(0.40).add(0.012)).add(warm.mul(vec3(1, 1.08, 1.15)).mul(uGlow).mul(lit).mul(0.42).mul(soot.mul(1.6).oneMinus()));
    const quad = mix(flame, halo, isH).mul(uGlow);
    m.fragmentNode = null; m.colorNode = mix(gC, quad, isQ); m.opacityNode = mix(gA, float(0), isQ); m.outputNode = vec4(mix(gC, quad, isQ), mix(gA, float(0), isQ));
    const me = add(glowShape(), m, 'near-glow', false); me.position.copy(lampW); me.renderOrder = 5; me.frustumCulled = true;
    me.geometry.boundingSphere.set(new THREE.Vector3(0, 0.11, 0), 0.4);
  }
  { // steam: one soft ribbon that turns to you and leans with the wind
    const m = premult(), g = new THREE.PlaneGeometry(1, 1, 5, 18); g.translate(0, 0.5, 0); const h = uv().y, x = uv().x.sub(0.5).mul(2);
    const at = vec3(cup.x, cup.y + FILL + 0.004, cup.z), f = cameraPosition.sub(at), rgt = vec3(f.z, 0, f.x.negate()).normalize(), w = windNode(float(CUP.x), float(CUP.z));
    const lean = w.mul(0.17).mul(h.mul(h).add(h.mul(0.35))), curl = sin(h.mul(7).sub(uTime.mul(1.1))).mul(0.011).add(sin(h.mul(13).sub(uTime.mul(1.9)).add(1.3)).mul(0.005)).mul(h);
    m.positionNode = rgt.mul(x.mul(h.mul(0.055).add(0.034)).add(curl)).add(vec3(0.88, 0, 0.475).mul(lean)).add(vec3(0, h.mul(0.30), 0));
    const flow = uTime.mul(0.16), s1 = texture(mistT, vec2(x.mul(0.16).add(sin(h.mul(5).sub(uTime.mul(0.8))).mul(0.03)), h.mul(0.42).sub(flow))), s2 = texture(mistT, vec2(x.mul(0.30).add(s1.g.mul(0.22)).add(0.4), h.mul(0.75).sub(flow.mul(1.7))));
    const wisp = smoothstep(0.38, 0.72, s1.r.mul(0.55).add(s2.g.mul(0.55))), side = x.mul(x).oneMinus().saturate(), a = wisp.mul(side.mul(side)).mul(smoothstep(0, 0.12, h)).mul(h.oneMinus().pow(1.4)).mul(0.9).mul(w.mul(-0.3).add(1));
    const vd = positionWorld.sub(cameraPosition).normalize(), ph = vd.dot(uniform(SUN.dir)).saturate().pow(6), lamp = warm.mul(uGlow).mul(0.45).mul(h.mul(0.5).oneMinus());
    const c = SUN.haze.mul(0.62).add(SUN.color.mul(ph.mul(0.7).add(0.10))).add(lamp);
    m.colorNode = c; m.outputNode = vec4(c.mul(a), a); m.side = THREE.DoubleSide;
    const me = add(g, m, 'near-steam', false); me.position.set(cup.x, cup.y + FILL + 0.004, cup.z); me.renderOrder = 6; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.15, 0), 0.4);
  }
  // The lantern's own light. No shadow; a slow decay so the stump is not burnt out.
  const light = new THREE.PointLight(0xff9a48, 0, 5.5, 1.25); light.position.set(lampW.x, lampW.y + 0.125, lampW.z); group.add(light);
  ctx.scene.add(group);

  let on = true;
  return { group,
    update(dt, t) {
      const g = on ? ss(0.12, 0.7, LOOK.v) : 0, w = wind(LAMP.x, LAMP.z, t), f = 1 + 0.035 * S(t * 2.3) + 0.025 * S(t * 5.1 + 1) + 0.02 * S(t * 9.7 + w * 3) - 0.05 * w;
      uGlow.value = g * f; light.intensity = 0.55 * g * f;
    },
    debug: { light, lamp(v) { on = v; }, tiles: [colT, norT], tris() { let n = 0; group.traverse(m => { if (m.isMesh) n += m.geometry.index.count / 3; }); return n; } } };
}
