// The machines. Three ways to ride sand, one workshop:
//   runner  a needle slung between four carving blades, on arms that follow
//           the dunes one by one while the body stays level
//   ray     one wide wing that lifts its tips and leans on the sand
//   board   a long plank that bends over the crests, a pod and one big fan
// What moves on them is what the physics already knows and never showed:
// where each contact point sits in the sand, the load, the bank, the g.
import * as THREE from 'three';
import { DROP } from './feel.js?v=1';
import { shipUniforms, shipMaterial, glassMaterial, livery, SCHEMES, PLAIN, PAINT, CHROME, GLOW, SOFT } from './skin.js?v=1';
import { cabin } from './cabin.js?v=1';
import { base } from './field.js?v=3';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const M = (c, r, m, k = PLAIN) => ({ c, r, m, k });
export const X = {
  chrome: M([0.80, 0.81, 0.84], 0.07, 1, CHROME), steel: M([0.40, 0.39, 0.39], 0.36, 1), iron: M([0.085, 0.08, 0.085], 0.46, 0.85), alu: M([0.60, 0.60, 0.61], 0.30, 1),
  bronze: M([0.52, 0.31, 0.14], 0.33, 1), blued: M([0.27, 0.24, 0.40], 0.26, 1), straw: M([0.55, 0.40, 0.20], 0.24, 1), dark: M([0.014, 0.013, 0.015], 0.8, 0.1), rubber: M([0.022, 0.021, 0.022], 0.72, 0, SOFT),
  paint: M([1, 1, 1], 0.4, 0, PAINT), red: M([0.42, 0.045, 0.025], 0.42, 0), yellow: M([0.62, 0.36, 0.05], 0.45, 0), leather: M([0.105, 0.048, 0.024], 0.62, 0, SOFT), cloth: M([0.30, 0.25, 0.19], 0.85, 0, SOFT), black: M([0.025, 0.025, 0.028], 0.55, 0, SOFT), bone: M([0.62, 0.58, 0.48], 0.4, 0),
  hot: M([3.4, 0.80, 0.11], 1, 0, GLOW), warm: M([0.75, 0.13, 0.02], 1, 0, GLOW), cyan: M([0.25, 1.6, 1.5], 1, 0, GLOW), amber: M([2.2, 0.9, 0.12], 1, 0, GLOW),
};

// ------------------------------------------------------------------ the kit
export class Kit {
  constructor(fine) { this.q = fine; this.P = []; this.N = []; this.C = []; this.A = []; this.I = []; }
  /** @param m a material, or a function of the point (before it is placed) giving one */
  add(g, m, T) {
    const p = g.attributes.position, n = g.attributes.normal, at = this.P.length / 3, v = V(), N = T && new THREE.Matrix3().getNormalMatrix(T), flip = T && T.determinant() < 0;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const s = typeof m === 'function' ? m(v) : m;
      if (T) v.applyMatrix4(T); this.P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i); if (T) v.applyMatrix3(N); v.normalize(); this.N.push(v.x, v.y, v.z);
      this.C.push(...s.c); this.A.push(s.r, s.m, s.k, 1);
    }
    const I = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < I.length; i += 3) flip ? this.I.push(at + I[i], at + I[i + 2], at + I[i + 1]) : this.I.push(at + I[i], at + I[i + 1], at + I[i + 2]);
    g.dispose(); return this;
  }
  /** Turned on a lathe along z: [z, radius, material?]. Corners stay sharp. */
  rev(prof, m, x = 0, y = 0, z = 0, n = 40, sx = 1) {
    n = Math.max(8, Math.round(n * this.q)); const P = [], N = [], C = [], I = [], seg = [];
    for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; seg.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); }
    const avg = (i, j) => { const a = seg[i], b = seg[j]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.80) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    seg.forEach((_, i) => [[prof[i], avg(i, i - 1)], [prof[i + 1], avg(i, i + 1)]].forEach(([p, nn], e) => {
      const s = prof[i][2] || m, at = P.length / 3;
      for (let j = 0; j <= n; j++) { const a = j / n * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a); P.push(c * p[1] * sx, d * p[1], p[0]); N.push(c * nn[1], d * nn[1], nn[0]); C.push(s); if (e && j < n) { const q = at + j, o = q - n - 1; I.push(o, o + 1, q, o + 1, q + 1, q); } }
    }));
    const at = this.P.length / 3;
    for (let i = 0; i < P.length; i += 3) { this.P.push(P[i] + x, P[i + 1] + y, P[i + 2] + z); this.N.push(N[i], N[i + 1], N[i + 2]); const s = C[i / 3]; this.C.push(...s.c); this.A.push(s.r, s.m, s.k, 1); }
    for (const i of I) this.I.push(at + i); return this;
  }
  tube(pts, r, m, n = 6, seg = 5) { const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), false, 'centripetal'); return this.add(new THREE.TubeGeometry(c, Math.max(2, Math.round((pts.length - 1) * seg * this.q)), r, Math.max(4, Math.round(n * this.q)), false), m); }
  rod(a, b, r, m, n = 8) { return this.tube([a, b], r, m, n, 1 / this.q); }
  /** A box with its edges taken off. */
  box(x, y, z, w, h, d, m, c = 0.012, rot = null) {
    c = Math.min(c, w * 0.3, h * 0.3, d * 0.3); const s = new THREE.Shape(), a = w / 2 - c, b = h / 2 - c; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: this.q > 0.7 ? 2 : 1 }); g.translate(0, 0, -d / 2 + c);
    return this.add(g, m, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), V(1, 1, 1)));
  }
  ring(x, y, z, R, r, m, n = 40) { const g = new THREE.TorusGeometry(R, r, this.q > 0.7 ? 8 : 5, Math.round(n * this.q)); return this.add(g, m, new THREE.Matrix4().makeTranslation(x, y, z)); }
  bolts(x, y, z, R, count, r, m) { if (this.q < 0.7) return this; for (let i = 0; i < count; i++) { const a = i / count * 2 * Math.PI; this.add(new THREE.CylinderGeometry(r, r, r * 1.5, 6).rotateX(Math.PI / 2), m, new THREE.Matrix4().makeTranslation(x + Math.cos(a) * R, y + Math.sin(a) * R, z)); } return this; }
  /** Rings of points swept along z; both ends open unless asked. */
  loft(rows, m, cap = false) {
    if (cap) { const c = [0, 1, 2].map(k => rows.reduce((a, r) => a + r.reduce((b, p) => b + p[k], 0), 0) / rows.length / rows[0].length); let vol = 0; for (let i = 0; i < rows.length - 1; i++) for (let j = 0, n = rows[0].length; j < n; j++) { const [a, b, d] = [rows[i][j], rows[i][(j + 1) % n], rows[i + 1][j]].map(p => p.map((v, k) => v - c[k])); vol += a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0]); } if (vol < 0) rows = rows.map(r => r.slice().reverse()); }
    const n = rows[0].length, P = [], I = [], w = n + 1;
    for (const r of rows) for (let j = 0; j <= n; j++) P.push(...r[j % n]);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * w + j, b = a + w; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const N = g.attributes.normal; for (let i = 0; i < rows.length; i++) { const a = i * w, b = a + n, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
    if (cap) for (const [r, s] of [[rows[0], 1], [rows.at(-1), -1]]) { const c = [0, 1, 2].map(k => r.reduce((a, p) => a + p[k], 0) / n), q = []; for (let j = 0; j < n; j++) { const a = r[j], b = r[(j + 1) % n]; q.push(...c, ...(s > 0 ? b : a), ...(s > 0 ? a : b)); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); e.computeVertexNormals(); this.add(e, m); }
    return this.add(g, m);
  }
  build() {
    const g = new THREE.BufferGeometry(); const at = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    at('position', this.P, 3); at('normal', this.N, 3); at('color', this.C, 3); at('aMat', this.A, 4); g.setIndex(this.I); g.computeBoundingSphere(); g.boundingSphere.radius += 0.8; this.P = this.N = this.C = this.I = null; return g;
  }
  get tris() { return this.I.length / 3; }
}

/** How much sky each point of the ship can see past the rest of it: eight-centimetre blocks, and a few short looks outward. */
function occlude(kit, hull) {
  const S = 0.08, O = [-3, -1.6, -6.2], nx = 76, ny = 40, nz = 156, G = new Uint8Array(nx * ny * nz), { P, N, A, I } = kit;
  const mark = (x, y, z) => { const i = Math.floor((x - O[0]) / S), j = Math.floor((y - O[1]) / S), k = Math.floor((z - O[2]) / S); if (i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz) G[(k * ny + j) * nx + i] = 1; };
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, L = Math.max(Math.abs(P[a] - P[b]), Math.abs(P[a + 1] - P[b + 1]), Math.abs(P[a + 2] - P[b + 2]), Math.abs(P[a] - P[c]), Math.abs(P[a + 1] - P[c + 1]), Math.abs(P[a + 2] - P[c + 2])), n = Math.min(24, Math.ceil(L / S * 1.4));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v, x = P[a] * w + P[b] * u + P[c] * v, y = P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, z = P[a + 2] * w + P[b + 2] * u + P[c + 2] * v; if (A[I[t] * 4 + 2] === PAINT && hull(x, y, z)) continue; mark(x, y, z); }
  }
  const D = Array.from({ length: 14 }, (_, i) => { const y = 1 - (i + 0.5) / 7, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  for (let i = 0; i < P.length / 3; i++) {
    const n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; let hit = 0, all = 0;
    for (const d of D) {
      const w = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (w < 0.12) continue; all += w;
      for (let s = 1.7; s < 9; s += 1.15) { const x = Math.floor((P[i * 3] + n[0] * S * 0.8 + d[0] * S * s - O[0]) / S), y = Math.floor((P[i * 3 + 1] + n[1] * S * 0.8 + d[1] * S * s - O[1]) / S), z = Math.floor((P[i * 3 + 2] + n[2] * S * 0.8 + d[2] * S * s - O[2]) / S); if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz && G[(z * ny + y) * nx + x]) { hit += w * (1 - s / 14); break; } }
    }
    A[i * 4 + 3] = Math.pow(Math.max(0, 1 - hit / Math.max(all, 0.1)), 1.35);
  }
}

// ---------------------------------------------------------------- the hulls
/** A table of rows, read smoothly at any z. */
const curve = rows => z => {
  let i = 0; while (i < rows.length - 2 && z > rows[i + 1][0]) i++;
  const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)], h = c[0] - b[0], t = clamp((z - b[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
  return b.map((_, k) => { if (!k) return z; const m0 = (c[k] - a[k]) / (c[0] - a[0] || 1) * h, m1 = (d[k] - b[k]) / (d[0] - b[0] || 1) * h; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m1; });
};
// [z, half width, up, down, middle, squareness, spine height, spine width]
class Hull {
  constructor(rows) { this.f = curve(rows); this.z0 = rows[0][0]; this.z1 = rows.at(-1)[0]; }
  top(x, z) { const [, w, u, , m, p, s, q] = this.f(z), t = Math.min(1, Math.abs(x) / Math.max(w, 1e-3)); return m + u * Math.pow(1 - Math.pow(t, p), 1 / p) + s * Math.exp(-((x / q) ** 2)); }
  bot(x, z) { const [, w, , d, m, p] = this.f(z), t = Math.min(1, Math.abs(x) / Math.max(w, 1e-3)); return m - d * Math.pow(1 - Math.pow(t, p), 1 / p); }
  rows(n, m) {
    const out = [], L = this.z1 - this.z0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, z = this.z0 + L * (t < 0.12 ? t * t / 0.24 : 0.06 + (t - 0.12) * 0.94 / 0.88), [, w, , , , p] = this.f(z), r = [];
      for (let j = 0; j < m; j++) { const a = j / m * 2 * Math.PI, c = Math.cos(a), x = w * Math.sign(c) * Math.pow(Math.abs(c), 2 / Math.max(p, 1.6)); r.push([x, Math.sin(a) >= 0 ? this.top(x, z) : this.bot(x, z), z]); }
      out.push(r);
    }
    return out;
  }
}

// ----------------------------------------------------------------- the parts
/** A turbofan in a mirror barrel. rear 'petal' burns through a nozzle; 'bore' is the open bucket on the plates. */
function can(K, fans, x, y, z0, z1, R, rear, F) {
  const L = z1 - z0, c = X.chrome;
  K.rev([[z0 + 0.34, R * 0.80, X.dark], [z0 + 0.10, R * 0.84, c], [z0 + 0.03, R * 0.86], [z0, R * 0.89], [z0 + 0.012, R * 0.93], [z0 + 0.06, R * 0.96], [z0 + L * 0.20, R * 0.995], [z0 + L * 0.20 + 0.012, R * 0.985, X.iron], [z0 + L * 0.20 + 0.03, R * 0.985, c], [z0 + L * 0.20 + 0.04, R], [z0 + L * 0.46, R], [z0 + L * 0.46 + 0.01, R * 1.018, X.steel], [z0 + L * 0.46 + 0.05, R * 1.018], [z0 + L * 0.46 + 0.06, R, c], [z0 + L * 0.68, R * 0.965], ...(rear === 'bore' ? [[z1 - 0.10, R * 0.93], [z1 - 0.02, R * 0.925], [z1, R * 0.90], [z1 - 0.012, R * 0.865], [z1 - 0.06, R * 0.85, X.blued], [z1 - 0.30, R * 0.83, X.iron], [z1 - 0.95, R * 0.74]] : [[z1 - 0.50, R * 0.885], [z1 - 0.49, R * 0.91, X.iron], [z1 - 0.43, R * 0.91], [z1 - 0.42, R * 0.84]])], c, x, y, 0, 56);
  K.bolts(x, y, z0 + L * 0.46 + 0.062, R * 1.008, 28, 0.009, X.iron);
  if (rear === 'petal') {                                                      // leaves that overlap, burnt blue and straw
    const n = Math.round(18 * Math.max(0.6, K.q)); K.rev([[z1 - 0.44, R * 0.78, X.iron], [z1 - 0.10, R * 0.56], [z1 - 0.55, R * 0.50, X.dark]], X.iron, x, y, 0, 30);
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, w = 2 * Math.PI * R * 0.80 / n * 0.58; K.box(0, 0, 0, w, 0.018, 0.46, v => v.z > 0.10 ? X.straw : v.z > -0.08 ? X.blued : X.steel, 0.006); placeLast(K, new THREE.Matrix4().makeTranslation(x, y, z1 - 0.22).multiply(new THREE.Matrix4().makeRotationZ(a - Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, R * 0.71, 0)).multiply(new THREE.Matrix4().makeRotationX(0.45))); }
    K.rev([[z1 - 0.52, R * 0.50, X.warm], [z1 - 0.52, R * 0.36, X.hot], [z1 - 0.51, R * 0.20, X.warm], [z1 - 0.51, 0.0]], X.hot, x, y, 0, 20);
  } else {                                                                     // look in: vanes, a hot ring, the bullet in the middle
    K.rev([[z1 - 0.95, R * 0.75, X.warm], [z1 - 0.95, R * 0.63, X.hot], [z1 - 0.95, R * 0.50, X.warm], [z1 - 0.95, R * 0.38, X.iron], [z1 - 0.94, R * 0.30], [z1 - 0.80, R * 0.27], [z1 - 0.52, R * 0.20], [z1 - 0.34, R * 0.09], [z1 - 0.29, 0]], X.steel, x, y, 0, 36);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI; K.box(0, 0, 0, 0.012, R * 0.50, 0.20, X.blued, 0.004); placeLast(K, new THREE.Matrix4().makeTranslation(x, y, z1 - 0.74).multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(new THREE.Matrix4().makeTranslation(0, R * 0.52, 0))); }
  }
  fans.push({ x, y, z: z0 + 0.24, r: R * 0.81, dir: 1 }); F.push({ x, y, z: rear === 'bore' ? z1 - 0.55 : z1 - 0.12, r: rear === 'bore' ? R * 0.52 : R * 0.50, out: V(x, y, z1 + 0.1) });
}
/** Move what was added last. Only for parts made at the origin. */
function placeLast(K, T) { const n = K._from ?? 0, N = new THREE.Matrix3().getNormalMatrix(T), v = V(); for (let i = n; i < K.P.length; i += 3) { v.set(K.P[i], K.P[i + 1], K.P[i + 2]).applyMatrix4(T); K.P[i] = v.x; K.P[i + 1] = v.y; K.P[i + 2] = v.z; v.set(K.N[i], K.N[i + 1], K.N[i + 2]).applyMatrix3(N).normalize(); K.N[i] = v.x; K.N[i + 1] = v.y; K.N[i + 2] = v.z; } }
for (const f of ['box', 'add', 'rev']) { const was = Kit.prototype[f]; Kit.prototype[f] = function (...a) { const top = !this._in; if (top) { this._in = true; this._from = this.P.length; } const r = was.apply(this, a); if (top) this._in = false; return r; }; }

/** Real blades: twisted, swept, and a spinner with a mark on it so you can see it turn. */
function fanGeometry(fine) {
  const K = new Kit(fine), n = fine > 0.7 ? 22 : 12;
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * Math.PI, P = [], I = [], S = 4;
    for (let k = 0; k <= S; k++) { const t = k / S, r = 0.24 + 0.74 * t, tw = 0.45 + 0.75 * t, w = 0.115 + 0.05 * t; for (const e of [-1, 1]) { const u = e * w * Math.cos(tw), z = e * w * Math.sin(tw) - 0.05 * t * t, b = a + (u + 0.08 * t * t) / r; P.push(Math.cos(b) * r, Math.sin(b) * r, -z * 0.9); } if (k) { const q = k * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); K.add(g, X.steel);
  }
  K.rev([[-0.40, 0], [-0.36, 0.07], [-0.24, 0.16], [-0.06, 0.235], [0.10, 0.25]], X.iron, 0, 0, 0, 28); K.tube([[0.03, 0, -0.385], [0.09, 0.06, -0.33], [0.05, 0.16, -0.235], [-0.10, 0.19, -0.13]], 0.016, X.bone, 5, 4);
  K.rev([[0.16, 0], [0.16, 1.0]], X.dark, 0, 0, 0, 24); return K.build();
}
/** The works: a cased core with manifolds, pumps, and pipes that hug it round every corner. */
function core(K, x, y, z0, z1, R, seed) {
  let s = seed * 131 + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, L = z1 - z0, at = t => z0 + L * t, fine = K.q > 0.7;
  const prof = [[z0, 0.02], [z0, R * 0.55, X.iron], [at(0.10), R * 0.72], [at(0.10), R * 0.86, X.steel], [at(0.13), R * 0.86], [at(0.13), R * 0.74, X.alu], [at(0.36), R * 0.68], [at(0.36), R * 0.82, X.steel], [at(0.39), R * 0.82], [at(0.39), R * 0.64, X.bronze], [at(0.52), R * 0.62], [at(0.60), R * 0.78, X.blued], [at(0.80), R * 0.78, X.iron], [at(0.80), R * 0.88, X.steel], [at(0.83), R * 0.88], [at(0.83), R * 0.70, X.iron], [z1, R * 0.62], [z1, 0.02]];
  K.rev(prof, X.iron, x, y, 0, 30); for (const t of [0.115, 0.375, 0.815]) K.bolts(x, y, at(t) + L * 0.022, R * 0.80, 18, 0.010, X.steel);
  for (let i = 0; i < (fine ? 7 : 3); i++) K.ring(x, y, at(0.16 + i * 0.03), R * 0.73, 0.010, X.iron, 30);                    // cooling fins
  K.ring(x, y, at(0.56), R * 0.92, R * 0.055, X.straw, 40); K.ring(x, y, at(0.30), R * 0.90, R * 0.035, X.steel, 40);         // manifolds
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + 0.2, c = Math.cos(a), d = Math.sin(a); K.rod([x + c * R * 0.92, y + d * R * 0.92, at(0.56)], [x + c * R * 0.76, y + d * R * 0.76, at(0.64)], R * 0.035, X.bronze, 5); }
  const n = fine ? 22 : 8;
  for (let i = 0; i < n; i++) {                                               // each pipe: along, round, along again, clipped to the case
    let a = r() * 6.2832, t = 0.06 + r() * 0.3; const rr = R * (0.90 + r() * 0.16), rad = 0.008 + r() * r() * 0.020, P = [], put = (q, ang, k = 1) => P.push(V(x + Math.cos(ang) * rr * k, y + Math.sin(ang) * rr * k, at(q)));
    put(t, a, 0.72); put(t + 0.02, a); for (let k = 0; k < 2; k++) { t += 0.12 + r() * 0.22; put(Math.min(t, 0.95), a); const da = (r() - 0.5) * 2.2; for (let e = 1; e <= 3; e++) put(Math.min(t + 0.02, 0.96), a + da * e / 3); a += da; } t += 0.08 + r() * 0.12; put(Math.min(t, 0.97), a); put(Math.min(t + 0.02, 0.98), a, 0.72);
    K.tube(P, rad, [X.steel, X.alu, X.bronze, X.rubber, X.steel, X.straw, X.red][Math.floor(r() * 6.4)], 6, 3);
  }
  for (let i = 0; i < (fine ? 9 : 4); i++) { const a = r() * 6.2832, c = Math.cos(a), d = Math.sin(a), q = R * 0.93, z = at(0.12 + r() * 0.7), w = 0.05 + r() * 0.08; if (r() < 0.5) K.box(x + c * q, y + d * q, z, w * 1.2, w, w * 1.8, r() < 0.3 ? X.yellow : r() < 0.5 ? X.alu : X.iron, 0.01, [0, 0, a - Math.PI / 2]); else { K.rev([[z - w, 0], [z - w, w * 0.45], [z - w * 0.3, w * 0.45], [z - w * 0.3, w * 0.55, X.steel], [z, w * 0.55], [z, w * 0.36, X.alu], [z + w, w * 0.36], [z + w, 0]], X.iron, x + c * q, y + d * q, 0, 12); } }
}
/** One swept blade of a fin: [z front, z back, x, y] at root and tip. */
function fin(K, root, tip, t = 0.035, m = X.paint) {
  const n = 6, R = []; for (let k = 0; k <= n; k++) { const u = k / n, a = mix(root[0], tip[0], u), b = mix(root[1], tip[1], u), x = mix(root[2], tip[2], u), y = mix(root[3], tip[3], u), th = t * (1 - 0.6 * u), dx = tip[2] - root[2], dy = tip[3] - root[3], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l; R.push([[0, 0], [0.12, 0.7], [0.4, 1], [0.8, 0.6], [1, 0.05], [0.8, -0.6], [0.4, -1], [0.12, -0.7]].map(([s, h]) => [x + nx * h * th, y + ny * h * th, mix(a, b, s)])); }
  K.loft(R, m, true);
}

// ------------------------------------------------------------- the three rides
const HP = Math.PI / 2;
export const RIDES = {
  runner: {
    title: 'Runner', say: 'Four blades on arms. Each one follows the sand on its own.',
    hull: [[-5.10, 0.012, 0.010, 0.010, 0.02, 2.0, 0, 0.4], [-4.70, 0.10, 0.09, 0.09, 0.03, 2.0, 0, 0.4], [-3.70, 0.30, 0.25, 0.24, 0.06, 2.1, 0, 0.4], [-2.40, 0.50, 0.42, 0.36, 0.09, 2.2, 0, 0.4], [-1.10, 0.60, 0.51, 0.42, 0.11, 2.3, 0, 0.4], [0.10, 0.62, 0.52, 0.43, 0.13, 2.3, 0.05, 0.3], [1.20, 0.58, 0.46, 0.38, 0.16, 2.3, 0.10, 0.26], [2.40, 0.40, 0.32, 0.26, 0.20, 2.2, 0.08, 0.2], [3.30, 0.20, 0.17, 0.14, 0.24, 2.1, 0.02, 0.15]],
    seat: [0, 0.86, -0.62], cuts: [[1.28, 0.16, 1.05, 0.215, 0.20, 0, 0.05], [-0.98, 0, 0.98, 0.335, 0.33, 1, 0.2], [1.25, 0, 0.62, 0.17, 0.12, 1, 0.3]],
    fit(K, H, fans, F) {
      for (const s of [-1, 1]) {
        can(K, fans, s * 0.90, 0.20, 0.85, 3.25, 0.43, 'petal', F);
        K.box(s * 0.62, 0.30, 1.45, 0.34, 0.05, 0.62, X.steel, 0.015); K.box(s * 0.62, 0.10, 2.15, 0.34, 0.05, 0.46, X.steel, 0.015);
        for (const [y, z] of [[0.36, 1.1], [0.05, 1.3], [0.38, 1.9]]) K.tube([[s * 0.30, y - 0.05, z - 0.25], [s * 0.48, y + 0.06, z - 0.10], [s * 0.56, y, z + 0.15]], 0.028, X.straw, 8, 6);
        fin(K, [2.35, 3.20, s * 0.22, 0.34], [3.15, 3.62, s * 0.62, 0.98], 0.03); fin(K, [-3.75, -3.25, s * 0.26, 0.05], [-3.40, -3.12, s * 0.74, -0.02], 0.016);
      }
      core(K, 0, 0.16, 0.30, 2.45, 0.40, 3); core(K, 0, 0.52, 0.75, 1.80, 0.16, 8);
      K.rev([[-5.62, 0.004], [-5.10, 0.010], [-5.02, 0.028], [-4.86, 0.062], [-4.84, 0.075, X.steel], [-4.78, 0.078]], X.chrome, 0, 0.025, 0, 20);
      for (const s of [-1, 1]) for (const z of [-2.85, 2.55]) K.rev([[-0.07, 0], [-0.07, 0.075], [0.07, 0.075], [0.07, 0]], X.iron, s * 0.44, -0.05, z, 16);
      K.rod([0, 0.44, 3.15], [0, 0.36, 4.05], 0.010, X.iron, 5); K.rod([0.05, 0.22, 3.2], [0.09, 0.26, 3.75], 0.007, X.iron, 5);
    },
    blades: { hip: [0.44, -0.05, 2.70], front: 2.5, rear: 2.0 }, shade: [[0.75, 0.55, 4.6, 0], [1.3, 0.4, 1.3, 2.0]],
  },
  ray: {
    title: 'Ray', say: 'One wide wing. It floats.',
    hull: [[-4.70, 0.02, 0.008, 0.010, -0.17, 1.9, 0, 0.4], [-4.20, 0.20, 0.04, 0.05, -0.15, 1.7, 0.02, 0.3], [-3.20, 0.62, 0.10, 0.12, -0.10, 1.6, 0.24, 0.32], [-2.10, 1.10, 0.17, 0.19, -0.05, 1.6, 0.48, 0.44], [-0.90, 1.66, 0.24, 0.26, 0.00, 1.8, 0.47, 0.52], [0.20, 2.06, 0.30, 0.31, 0.04, 2.3, 0.42, 0.52], [1.10, 2.18, 0.33, 0.33, 0.07, 3.0, 0.42, 0.50], [1.90, 2.05, 0.32, 0.31, 0.09, 3.6, 0.34, 0.48], [2.25, 1.90, 0.29, 0.27, 0.10, 3.6, 0.28, 0.46]],
    seat: [0, 0.94, -0.62], cuts: [[1.42, 0.06, 1.18, 0.30, 0.28, 0, 0.62], [-0.98, 0, 0.98, 0.335, 0.33, 1, 0.2], [1.42, 0, 0.72, 0.30, 0.16, 1, 0.34]],
    fit(K, H, fans, F) {
      for (const s of [-1, 1]) {
        can(K, fans, s * 1.16, 0.16, 1.45, 3.75, 0.70, 'bore', F); core(K, s * 1.20, 0.08, 0.20, 1.55, 0.36, 4 + s);
        for (let i = 0; i < 4; i++) K.tube([[s * (0.26 + i * 0.05), 0.40, 0.9 + i * 0.14], [s * (0.55 + i * 0.05), 0.66 - i * 0.03, 1.2 + i * 0.12], [s * (0.80 + i * 0.09), 0.64, 1.68 + i * 0.06]], 0.034, i % 2 ? X.straw : X.steel, 8, 7);
        fin(K, [0.55, 1.75, s * 1.86, 0.10], [1.35, 1.95, s * 2.10, 0.80], 0.035); K.box(s * 0.80, 0.20, 2.10, 0.42, 0.08, 0.40, X.steel, 0.02);
      }
      core(K, 0, 0.42, 0.55, 2.55, 0.30, 11); K.box(0, 0.86, 1.38, 0.24, 0.13, 0.62, X.iron, 0.02); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) K.rev([[-0.05, 0.030], [0.05, 0.040], [0.05, 0.028, X.dark], [0, 0.02]], X.alu, s * 0.07, 0.97, 1.16 + i * 0.15, 12);
      K.rev([[2.2, 0.20, X.iron], [2.75, 0.17], [2.75, 0.13, X.dark], [2.4, 0.10]], X.steel, 0, 0.30, 0, 24);
      for (const s of [-1, 1]) K.box(s * 0.62, -0.33, 0.2, 0.09, 0.07, 3.6, X.steel, 0.02);
    },
    shade: [[1.5, 0.45, 3.4, -0.2], [2.0, 0.55, 1.6, 2.2]],
  },
  board: {
    title: 'Board', say: 'A long plank under a pod. It bends over the crests and sits on its edge.',
    hull: [[-3.25, 0.03, 0.03, 0.03, 0.14, 2.1, 0, 0.4], [-2.95, 0.22, 0.19, 0.17, 0.17, 2.2, 0, 0.4], [-2.2, 0.44, 0.38, 0.3, 0.24, 2.3, 0, 0.4], [-1.2, 0.55, 0.5, 0.38, 0.29, 2.4, 0, 0.4], [-0.2, 0.57, 0.54, 0.4, 0.31, 2.4, 0.03, 0.3], [0.55, 0.53, 0.5, 0.37, 0.32, 2.4, 0.04, 0.3], [0.95, 0.46, 0.44, 0.33, 0.33, 2.4, 0.02, 0.3]],
    seat: [0, 1.07, -0.70], cuts: [[0.45, 0.26, 0.42, 0.20, 0.16, 0, 0.05], [-1.06, 0, 0.98, 0.335, 0.33, 1, 0.25], [0, 0, 0, 0, 0, 0, 0]],
    fit(K, H, fans, F) {
      can(K, fans, 0, 0.74, 1.15, 3.55, 0.60, 'petal', F); core(K, 0, 0.24, 0.0, 2.55, 0.36, 21);
      for (const s of [-1, 1]) { core(K, s * 0.46, 0.08, 0.9, 2.3, 0.17, 30 + s); K.tube([[s * 0.3, 0.1, 1.0], [s * 0.62, 0.32, 1.35], [s * 0.50, 0.66, 1.9]], 0.045, X.straw, 8, 7); fin(K, [2.75, 3.50, s * 0.42, 0.86], [3.35, 3.80, s * 0.98, 1.20], 0.028); for (const z of [-1.9, -0.4, 1.2, 2.5]) { K.rod([s * 0.32, -0.12, z], [s * 0.42, -0.36, z + 0.12], 0.035, X.chrome); K.rev([[-0.06, 0], [-0.06, 0.06], [0.06, 0.06], [0.06, 0]], X.iron, s * 0.42, -0.35, z + 0.12, 14); } }
      // the plank: wood and steel, turned up at both ends
      const rows = [], n = 44; for (let i = 0; i <= n; i++) { const t = i / n, z = -4.9 + 9.1 * t, e = Math.min(1, Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (Math.abs(t - 0.5) - 0.36) / 0.14), 2))) + 0.02), waist = 0.74 - 0.13 * Math.cos((t - 0.5) * 6.0) * (Math.abs(t - 0.5) < 0.4 ? 1 : 0.7), w = waist * e, up = 1.05 * Math.pow(Math.max(0, (0.24 - t) / 0.24), 2.2) + 0.5 * Math.pow(Math.max(0, (t - 0.84) / 0.16), 2), y = -0.40 + up; rows.push([[w, 0], [w * 0.96, 0.035], [w * 0.5, 0.05], [0, 0.055], [-w * 0.5, 0.05], [-w * 0.96, 0.035], [-w, 0], [-w * 0.96, -0.02], [0, -0.022], [w * 0.96, -0.02]].map(([x, h]) => [x, y + h, z])); }
      K.loft(rows, v => Math.abs(v.y) > 9 ? X.steel : X.paint, true);
      for (const s of [-1, 1]) { const E = rows.slice(2, -2).filter((_, i) => i % 2 === 0).map(r => [r[s > 0 ? 0 : 6][0] * 1.004, r[0][1], r[0][2]]); K.tube(E, 0.016, X.chrome, 6, 2); }
    },
    shade: [[0.85, 0.5, 4.6, -0.2], [0.75, 0.6, 1.5, 2.3]],
  },
};
export const ORDER = ['board', 'runner', 'ray'];

/** A carving blade, 1 m of it: long, thin, turned up in front, chrome along the edge that cuts. */
function bladeGeometry(fine) {
  const K = new Kit(fine), n = 26, rows = [];
  for (let i = 0; i <= n; i++) { const t = i / n, z = -0.62 + 1.12 * t, w = 0.050 * Math.min(1, 0.25 + 5 * t, 0.3 + 6 * (1 - t)), y = 0.26 * Math.pow(Math.max(0, (0.34 - t) / 0.34), 2.1) + 0.04 * Math.pow(Math.max(0, (t - 0.88) / 0.12), 2), h = 0.022 + 0.030 * ss(0.1, 0.5, t) * ss(1, 0.7, t); rows.push([[w, 0.004], [w * 0.92, h * 0.7], [w * 0.3, h], [-w * 0.3, h], [-w * 0.92, h * 0.7], [-w, 0.004], [-w * 0.6, -0.006], [w * 0.6, -0.006]].map(([x, d]) => [x, y + d, z])); }
  K.loft(rows, v => v.z < -0.43 ? X.red : X.alu, true);
  for (const s of [-1, 1]) K.tube(rows.filter((_, i) => i % 2 === 0).map(r => [r[s > 0 ? 0 : 5][0] * 1.02, r[0][1] - 0.004, r[0][2]]), 0.0065, X.chrome, 5, 2);
  K.box(0, 0.060, 0.02, 0.050, 0.055, 0.24, X.iron, 0.01); K.rev([[-0.045, 0], [-0.045, 0.030], [0.045, 0.030], [0.045, 0]], X.steel, 0, 0.088, 0.02, 14);
  return K.build();
}
/** An arm, 1 m from hip (z 0) to blade (z 1): a forged beam, a damper beside it, a brake line. */
function armGeometry(fine) {
  const K = new Kit(fine), rows = []; for (let i = 0; i <= 8; i++) { const t = i / 8, w = mix(0.075, 0.040, t) * (1 + 0.5 * ss(0.12, 0, t) + 0.4 * ss(0.9, 1, t)), h = mix(0.060, 0.032, t); rows.push([[w, 0], [w * 0.7, h], [-w * 0.7, h], [-w, 0], [-w * 0.7, -h], [w * 0.7, -h]].map(([x, y]) => [x, y, t])); }
  K.loft(rows, X.steel, true); K.rev([[0.03, 0], [0.03, 0.036], [0.46, 0.036], [0.46, 0.044, X.steel], [0.50, 0.044], [0.50, 0.019, X.chrome], [0.93, 0.019], [0.93, 0.030, X.steel], [0.99, 0.030], [0.99, 0]], X.yellow, 0, 0.125, 0, 16);
  if (fine > 0.7) K.tube(Array.from({ length: 61 }, (_, i) => { const a = i / 6 * 2 * Math.PI; return [Math.cos(a) * 0.052, 0.125 + Math.sin(a) * 0.052, 0.10 + i / 60 * 0.62]; }), 0.0075, X.red, 5, 1); K.tube([[0.05, 0.04, 0.02], [0.075, 0.075, 0.3], [0.06, 0.06, 0.7], [0.03, 0.05, 0.97]], 0.009, X.rubber, 5, 5);
  return K.build();
}

// ---------------------------------------------------------------- the flame
// The jet itself: a blue core with standing shocks in it, only as long as the
// power behind it, and most of its light is the air it has just heated.
function plume(list) {
  const P = [], A = [], N = []; const n = 18, m = 10;
  for (const f of list) for (const [layer, k] of [[0, 0.62], [1, 1.0]]) for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [0, 1], [1, 1], [1, 0]]) { const t = (i + a) / m, u = (j + b) / n * 2 * Math.PI; P.push(Math.cos(u), Math.sin(u), t); A.push(f.x, f.y, f.z, f.r * k); N.push(layer); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aL', new THREE.Float32BufferAttribute(N, 1)); g.boundingSphere = new THREE.Sphere(V(0, 0, 2), 9);
  const U = { uPow: { value: 0 }, uRed: { value: 0 }, uT: { value: 0 } };
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aAt; attribute float aL; uniform float uPow, uRed, uT; varying float vT, vL; varying vec3 vNn, vV;
      void main() { float t = position.z, len = aAt.w * (aL < 0.5 ? 3.0 + 6.0 * uPow + 5.0 * uRed : 2.2 + 4.2 * uPow + 5.0 * uRed) * (0.97 + 0.05 * sin(uT * 71.0 + aAt.x * 9.0)); vT = t; vL = aL;
        float r = aAt.w * (aL < 0.5 ? mix(0.85, 0.12, t) * (1.0 + 0.18 * cos(t * 26.0)) : mix(1.0, 0.30, t * t)); vec3 p = vec3(aAt.xy + position.xy * r, aAt.z + t * len);
        vec4 e = modelViewMatrix * vec4(p, 1.0); vNn = normalMatrix * vec3(position.xy, 0.12); vV = -e.xyz; gl_Position = projectionMatrix * e; }`,
    fragmentShader: `uniform float uPow, uRed, uT; varying float vT, vL; varying vec3 vNn, vV;
      void main() { float f = abs(dot(normalize(vNn), normalize(vV))), fade = pow(clamp(1.0 - vT, 0.0, 1.0), 1.6) * smoothstep(0.0, 0.05, vT + 0.03);
        float shock = pow(0.5 + 0.5 * cos(vT * 26.0 - 0.6), 5.0); vec3 c = vL < 0.5 ? mix(vec3(0.35, 0.55, 1.6), vec3(2.6, 1.9, 1.2), shock) * 2.6 : mix(vec3(0.10, 0.13, 0.42), vec3(1.7, 0.55, 0.13), 0.25 + 0.75 * uRed) * 1.1;
        gl_FragColor = vec4(c * fade * f * f * (0.10 + 0.75 * uPow * uPow + 0.9 * uRed), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
}

// --------------------------------------------------------------- one machine
const made = {};
function parts(kind, fine) {
  const key = kind + fine; if (made[key]) return made[key];
  const D = RIDES[kind], K = new Kit(fine), H = new Hull(D.hull), fans = [], F = [];
  K.loft(H.rows(Math.round(64 * Math.max(fine, 0.6)), Math.round(56 * Math.max(fine, 0.6))), X.paint);
  D.fit(K, H, fans, F);
  const glass = cabin(K, D.seat, (x, z) => H.top(x, z), X, fine);
  const C = D.cuts; occlude(K, (x, y, z) => C.some(([a, b, c, d, , top, lo]) => c > 0 && (top ? y > lo : Math.abs(x) > lo) && Math.abs(z - a) < c && Math.abs((top ? x : y) - b) < d));
  const n = K.tris; return made[key] = { D, H, fans, F, glass, geo: K.build(), tris: n };
}
let fan1 = {}, blade1 = {}, arm1 = {};

export class Ship {
  /** @param fine 1 for the one you sit in, less for the rest */
  constructor(kind, number, scheme, fine, sheet) {
    const p = this.p = parts(kind, fine); this.kind = kind; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body);
    const U = this.U = shipUniforms(); U.tPaint.value = livery(SCHEMES[scheme % SCHEMES.length], number, sheet); U.uNose.value = p.D.hull[0][0];
    p.D.cuts.forEach(([a, b, c, d, r, top, lo], i) => { U.uCut.value[i].set(a, b, c, d); U.uCutB.value[i].set(r, top, lo, 0); });
    const mat = this.mat = shipMaterial(U), mesh = (g, m = mat, to = this.body) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m === mat; to.add(o); return o; };
    this.hull = mesh(p.geo);
    fan1[fine] ||= fanGeometry(fine); this.fans = p.fans.map(f => { const o = mesh(fan1[fine]); o.position.set(f.x, f.y, f.z); o.scale.setScalar(f.r); o.castShadow = false; return o; });
    this.gmat = glassMaterial(U); this.glass = mesh(p.glass, this.gmat); this.glass.renderOrder = 4;
    this.fire = mesh(plume(p.F).geometry, plume(p.F).material); this.fire.renderOrder = 5; this.nozzles = p.F.map(f => f.out);
    if (p.D.blades) {
      blade1[fine] ||= bladeGeometry(fine); arm1[fine] ||= armGeometry(fine);
      const inst = (g, n) => { const o = new THREE.InstancedMesh(g, mat, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.g.add(o); return o; };
      this.blades = inst(blade1[fine], 4); this.arms = inst(arm1[fine], 8); this.foot = [0, 1, 2, 3].map(() => ({ y: -0.7, pitch: 0, roll: 0, on: 0 }));
    }
    this.g.traverse(o => o.layers.set(1));
    // what vehicle.js expects a craft to carry
    this.flash = { r: 1, setScalar: s => { U.uFlash.value = s > 1.5 ? 0.5 : 0; } };
    this.g.userData = { flares: [], fans: this.fans, hull: { material: { color: this.flash } }, nozzles: this.nozzles, geos: [], mats: [mat, this.gmat], cast: null };
    this.s = { roll: 0, rollV: 0, pitch: 0, pitchV: 0, y: 0, yV: 0, wing: [0, 0], twist: 0, camber: 0, t: Math.random() * 9 };
  }
  env(tex, k = 1) { for (const m of [this.mat, this.gmat]) { if (!m.envMap !== !tex) m.needsUpdate = true; m.envMap = tex; m.envMapIntensity = k; } }

  /** After vehicle.pose(): everything that gives. */
  move(v, dt) {
    const s = this.s, U = this.U; s.t += dt; dt = Math.min(dt, 0.05);
    // the body hangs in its springs: it lags what the runners do, and settles
    const spring = (k, want, w, z) => { const a = (want - s[k]) * w * w - 2 * z * w * s[k + 'V']; s[k + 'V'] += a * dt; s[k] = clamp(s[k] + s[k + 'V'] * dt, -0.4, 0.4); };
    const vy = v.vel.y, jerk = clamp((vy - (s.vy ?? vy)) / Math.max(dt, 1e-3), -40, 40); s.vy = vy;
    spring('roll', clamp(v.gLat, -1.6, 1.6) * 0.055, 9, 0.5); spring('pitch', clamp(v.gLong, -1.5, 1.5) * 0.030, 8, 0.45); spring('y', clamp(-jerk * 0.0035, -0.10, 0.10), 10, 0.55);
    const buzz = 0.0010 * v.n1 + (v.grounded ? 0.0016 * Math.min(1, v.speed / 40) : 0);
    this.body.rotation.set(s.pitch + buzz * Math.sin(s.t * 83), 0, -s.roll * (this.p.D.blades ? 1.3 : 0.7) + buzz * Math.sin(s.t * 67)); this.body.position.y = -DROP + s.y + buzz * Math.sin(s.t * 97);
    // wings: the loaded side is pushed up, and the tips trim the roll
    const pads = v.pads, load = (a, b) => (pads[a].fS + pads[b].fS) / 6900; const e = Math.min(1, dt * 9);
    s.wing[0] += (clamp(load(0, 2) - 0.75, -0.6, 1.4) * 0.16 + v.steerVis * 0.10 - s.wing[0]) * e; s.wing[1] += (clamp(load(1, 3) - 0.75, -0.6, 1.4) * 0.16 - v.steerVis * 0.10 - s.wing[1]) * e;
    s.twist += (v.steerVis * 0.10 - s.twist) * e;
    // the plank: lies on the sand it is over
    const f = (a, b) => (pads[a].gy === null || pads[b].gy === null) ? 0 : (pads[a].gy + pads[b].gy) / 2, mid = base(v.pos.x, v.pos.z);
    const sag = v.grounded && pads[0].gy !== null ? clamp((f(0, 1) + f(2, 3)) / 2 - mid, -0.4, 0.4) : -0.22; s.camber += (sag - s.camber) * Math.min(1, dt * 12);
    if (this.kind === 'ray') U.uBend.value.set(s.wing[0] + 0.05, s.wing[1] + 0.05, 0, s.twist * 0.4); else if (this.kind === 'board') U.uBend.value.set(0, 0, s.camber, s.twist * 1.6); else U.uBend.value.set(0, 0, 0, 0);
    // light: the burner, and the metal behind it
    const F = this.fire.material.uniforms; F.uT.value = s.t; F.uPow.value += ((v.tripped ? 0 : v.n1) - F.uPow.value) * Math.min(1, dt * 7); F.uRed.value += ((v.overdrive ? 0.55 : 0) + (v.red ? 0.45 : 0) - F.uRed.value) * Math.min(1, dt * 6); this.fire.visible = F.uPow.value > 0.1;
    U.uHot.value = 0.12 + v.n1 * v.n1 * 0.55 + v.heat * v.heat * 1.1;
    if (this.blades) this.walk(v, dt);
    this.g.updateMatrixWorld();
  }
  /** Each blade goes where its own contact point is, leans with the carve, and its arm reaches after it. */
  walk(v, dt) {
    const B = this.p.D.blades, inv = _inv.copy(this.g.matrixWorld).invert(), k = Math.min(1, dt * 26), sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
    v.pads.forEach((p, i) => {
      const o = this.foot[i], side = p.x < 0 ? -1 : 1, front = p.z < 0; _a.set(p.wx, (p.gy ?? v.pos.y - 0.7) + p.sink * 0.72 + 0.035, p.wz);
      const droop = v.pos.y - 1.02 - p.x * Math.sin(v.roll) - p.z * Math.sin(v.pitch), air = _a.y < droop; if (air) _a.y = droop;
      const h = (q) => base(p.wx + sy * q, p.wz - cy * q), slope = air ? 0.10 : Math.atan2(h(0.9) - h(-0.9), 1.8);
      _a.applyMatrix4(inv); o.y += (_a.y - o.y) * (o.on ? k : 1); o.pitch += (slope - v.pitch - o.pitch) * (o.on ? k * 0.6 : 1); o.roll += (clamp(v.roll * 0.9 + v.steerVis * 0.25 + v.gLat * 0.12, -0.55, 0.55) - o.roll) * (o.on ? k * 0.5 : 1); o.on = 1;
      const steer = front ? -v.steerVis * 0.30 : v.steerVis * 0.06, L = front ? B.front : B.rear; _e.set(o.pitch, steer, -o.roll, 'YXZ'); _q.setFromEuler(_e);
      _b.set(_a.x, o.y, _a.z); this.blades.setMatrixAt(i, _m.compose(_b, _q, _s.set(1.9, 1.7, L)));
      _b.y += 0.15; const hip = _h.set(side * B.hip[0], B.hip[1], p.z * 0.93).applyEuler(this.body.rotation); hip.y += this.body.position.y;
      const arm = (n, a, b) => { _z.subVectors(b, a); const l = _z.length(); _z.divideScalar(l); _x.crossVectors(_up, _z).normalize(); _y.crossVectors(_z, _x); _m.makeBasis(_x, _y, _z.multiplyScalar(l)).setPosition(a); this.arms.setMatrixAt(n, _m); };
      arm(i * 2, hip, _b); _c.copy(hip); _c.z += front ? 1.15 : -1.05; _c.y -= 0.04; arm(i * 2 + 1, _c, _b);
    });
    this.blades.instanceMatrix.needsUpdate = this.arms.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.U.tPaint.value.dispose(); this.mat.dispose(); this.gmat.dispose(); this.fire.geometry.dispose(); this.fire.material.dispose(); this.g.removeFromParent(); }
}
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4(), _a = V(), _b = V(), _c = V(), _h = V(), _s = V(), _x = V(), _y = V(), _z = V(), _up = V(0, 1, 0), _q = new THREE.Quaternion(), _e = new THREE.Euler();
