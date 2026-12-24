// flesh.js — a big gel's own flesh: shots cut into it where they land, and it gives, sags, tears and comes apart as jelly.
//
// v190 (owner, 22 Dec 2026: "think of a machine gun cutting into a block of butter, just making it a gelatin cube …
// actually physical deformation"). Two things, one body:
//   THE FIELD   what flesh there is: samples of the body's solid (fracture.js SOLIDS) in its own unit space. A shot cuts
//               a channel out of it, so a swept line of fire cuts a trench, and shots on one line dig through. The skin
//               is meshed again from it (naive surface nets) with `cut` 1 on opened flesh, 0 on skin.
//   THE LATTICE how it moves: points a few to a side, held to each other by links as strong as the flesh between them
//               (rays through the field that nothing has cut), so where it is cut through it bends, hangs and opens, and
//               past a stretch it rips: the rip is cut into the field too. The skin rides in the lattice.
// A part no flesh joins to the rest any more is a Flesh of its own, with the motion it had. Nothing is premade.
//
// Pure JS: no three.js, no DOM. A look only: what the gel IS (its circle, its hp) knows nothing of it.
import { PLACE, carried } from './place.js?v=195';
import { TUNING } from '../tuning.js?v=195';
import { SOLIDS, mesh } from './fracture.js?v=195';

const C = () => TUNING.death.flesh, X0 = -1.16, L = 2.32, Y0 = 0.9 - 0.45 * L /* (a cube's middle is on a point of the grid, so a quarter turn of it is one of the grid: roll) */, whole = new Map();
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

function start(family, N) {
  const key = `${family}${N}`; if (whole.has(key)) return whole.get(key);
  const M = N + 1, d = L / N, F = new Float32Array(M * M * M), f = SOLIDS[family]; let n = 0;
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) for (let k = 0; k < M; k++) if ((F[(i * M + j) * M + k] = f(X0 + i * d, Y0 + j * d, X0 + k * d)) < 0) n++;
  const w = { F, n }; whole.set(key, w); return w;
}
// the lattice's links, the same for every body of `G` cells: along each axis, and across each face both ways
const nets = new Map();
function net(G) {
  if (nets.has(G)) return nets.get(G);
  const H = G + 1, id = (i, j, k) => (i * H + j) * H + k, a = [], b = [], ax = [], axis = new Map(), faces = [];
  const add = (p, q, t) => { a.push(p); b.push(q); ax.push(t); return a.length - 1; };
  for (let i = 0; i < H; i++) for (let j = 0; j < H; j++) for (let k = 0; k < H; k++) for (const [t, x, y, z] of [[0, 1, 0, 0], [1, 0, 1, 0], [2, 0, 0, 1]]) if (i + x < H && j + y < H && k + z < H) axis.set(`${i},${j},${k},${t}`, add(id(i, j, k), id(i + x, j + y, k + z), t));
  for (let i = 0; i < H; i++) for (let j = 0; j < H; j++) for (let k = 0; k < H; k++) for (const [s, t] of [[0, 1], [0, 2], [1, 2]]) {
    const u = [s === 0, s === 1, s === 2].map(Number), v = [t === 0, t === 1, t === 2].map(Number); if (i + u[0] + v[0] >= H || j + u[1] + v[1] >= H || k + u[2] + v[2] >= H) continue;
    const sides = [axis.get(`${i},${j},${k},${s}`), axis.get(`${i},${j},${k},${t}`), axis.get(`${i + u[0]},${j + u[1]},${k + u[2]},${t}`), axis.get(`${i + v[0]},${j + v[1]},${k + v[2]},${s}`)];
    faces.push([add(id(i, j, k), id(i + u[0] + v[0], j + u[1] + v[1], k + u[2] + v[2]), 3), ...sides], [add(id(i + u[0], j + u[1], k + u[2]), id(i + v[0], j + v[1], k + v[2]), 3), ...sides]);
  }
  const n = { a: Int32Array.from(a), b: Int32Array.from(b), ax: Uint8Array.from(ax), nAxis: axis.size, faces, H }; nets.set(G, n); return n;
}

// v194: how a direction in the bent body reads in the unbent one (the inverse of how it is bent there), into `o` at `i`
function turn(D, o, i) {
  const a = D[4] * D[8] - D[5] * D[7], b = D[5] * D[6] - D[3] * D[8], c = D[3] * D[7] - D[4] * D[6], det = D[0] * a + D[1] * b + D[2] * c, k = Math.abs(det) > 1e-9 ? 1 / det : 0;
  o[i] = a * k; o[i + 1] = b * k; o[i + 2] = c * k; o[i + 3] = (D[2] * D[7] - D[1] * D[8]) * k; o[i + 4] = (D[0] * D[8] - D[2] * D[6]) * k; o[i + 5] = (D[1] * D[6] - D[0] * D[7]) * k; o[i + 6] = (D[1] * D[5] - D[2] * D[4]) * k; o[i + 7] = (D[2] * D[3] - D[0] * D[5]) * k; o[i + 8] = (D[0] * D[4] - D[1] * D[3]) * k;
}

export class Flesh {
  constructor(family) {
    const T = C(), w = start(family, T.grid), G = this.G = T.cells, H = this.H = G + 1, n = H * H * H;
    this.family = family; this.N = T.grid; this.M = T.grid + 1; this.d = L / T.grid; this.g = L / G; this.net = net(G);
    this.body = w.F; this.n0 = this.n = w.n; this.F = w.F.slice(); this.dirty = true; this.cuts = 0; this.age = 0; this.free = false; this.soft = 1; this.ripAt = T.rip;
    this.X = new Float64Array(3 * n); this.V = new Float64Array(3 * n); this.P = new Float64Array(3 * n); this.R = new Float64Array(3 * n); this.mass = new Float64Array(n); this.top = family === 'cube' ? 1.8 : 1.3; this.dents = []; this.holes = [];
    for (let i = 0; i < H; i++) for (let j = 0; j < H; j++) for (let k = 0; k < H; k++) { const q = 3 * ((i * H + j) * H + k); this.R[q] = X0 + i * this.g; this.R[q + 1] = Y0 + j * this.g; this.R[q + 2] = X0 + k * this.g; }
    this.X.set(this.R); this.S = new Float32Array(this.net.a.length); this.len = new Float64Array(this.net.a.length); this.scale = [1, 1, 1]; this.floor = 0;
    this._lengths(); this._links(); this.still = true;
  }
  get left() { return this.n / this.n0; }
  _lengths() { const { a, b } = this.net, { R, len } = this; for (let e = 0; e < a.length; e++) { const p = 3 * a[e], q = 3 * b[e]; len[e] = Math.hypot(R[p] - R[q], R[p + 1] - R[q + 1], R[p + 2] - R[q + 2]); } }

  // how strong each link is: of the rays beside it that ran through flesh when the body was whole, the share that still do
  // (`lo`, `hi`: only those in this box of the lattice changed)
  _links(lo = null, hi = null) {
    const { M, d, g, F, body, S, H, G, mass } = this, { a, b, ax, nAxis, faces } = this.net, W = 4, nS = Math.ceil(g / d), step = [M * M, M, 1];
    const all = !lo || !this.H1; if (all) { this.H1 = new Uint8Array(nAxis); this.H0 = new Uint8Array(nAxis); }
    mass.fill(0);
    for (let e = 0; e < nAxis; e++) {
      const p = a[e], i = Math.floor(p / (H * H)), j = Math.floor(p / H) % H, k = p % H, t = ax[e], o = [i, j, k], u = (t + 1) % 3, v = (t + 2) % 3; let had = 0, has = 0;
      if (!all && (i > hi[0] || j > hi[1] || k > hi[2] || i + 1 < lo[0] || j + 1 < lo[1] || k + 1 < lo[2])) { had = this.H0[e]; has = this.H1[e]; } else {
      for (let y = 0; y < W; y++) for (let z = 0; z < W; z++) {
        const c = [0, 0, 0]; c[t] = o[t] * g; c[u] = (o[u] + (y + 0.5) / W - 0.5) * g; c[v] = (o[v] + (z + 0.5) / W - 0.5) * g;
        const r = c.map((x) => Math.round(x / d)); if (r[u] < 0 || r[v] < 0 || r[u] >= M || r[v] >= M) continue;
        let q = r[0] * M * M + r[1] * M + r[2], was = false, is = true; const end = Math.min(nS, M - 1 - r[t]);
        for (let s = 0; s <= end; s++, q += step[t]) if (body[q] < 0) { was = true; if (F[q] >= 0) { is = false; break; } }
        if (was) { had++; if (is) has++; }
      }
      this.H0[e] = had; this.H1[e] = has; }
      S[e] = had && !this.torn?.[e] ? has / had : 0; mass[a[e]] += has; mass[b[e]] += has;
    }
    for (const [e, p, q, r, s] of faces) S[e] = Math.min(Math.max(S[p], S[s]), Math.max(S[q], S[r]));   // a face holds across as its better sides do
    if (!this.free) { const t = C().threads; for (let e = 0; e < S.length; e++) if (S[e] < t) S[e] = t; }   // alive, it hangs together, however it is cut
    // a point outside the body still carries the skin near it: it goes along with its neighbours, and weighs next to nothing
    for (let e = 0; e < a.length; e++) if (S[e] === 0 && (mass[a[e]] === 0) !== (mass[b[e]] === 0)) S[e] = 0.35;
    for (let p = 0; p < mass.length; p++) mass[p] = 1 / Math.max(0.12, mass[p] / (6 * W * W));   // (kept as its inverse)
  }

  at(x, y, z) {
    const { M, d, F } = this, u = Math.round((x - X0) / d), v = Math.round((y - Y0) / d), w = Math.round((z - X0) / d);
    return u < 0 || v < 0 || w < 0 || u >= M || v >= M || w >= M ? 1 : F[(u * M + v) * M + w];
  }
  // a shot along (dx, dz) at height y through (px, pz) → where it meets flesh, or null (it goes through where others went).
  // `dy` (v194): a cube caught mid-roll is hit along a line that is not level to IT; here and below
  meet(px, y, pz, dx, dz, dy = 0) {
    const s0 = -(px * dx + (dy ? (y - this.top / 2) * dy : 0) + pz * dz) - 1.8; for (let s = s0; s < s0 + 3.6; s += this.d * 0.5) if (this.at(px + dx * s, y + dy * s, pz + dz * s) < 0) return [px + dx * s, y + dy * s, pz + dz * s];
    return null;
  }
  // how wide a hole takes `v` of the flesh, one 1.7 × as deep as it is wide across half
  wide(v) { return Math.cbrt(v / 4.6); }
  // a shot landed at `p`, flying along (dx, dz): the skin gives first (a dent), and after `give` s it tears and the shot digs
  // a hole `r` wide and `len` long. `chunk`: what it dug comes out whole; `bore` (v195): as wide at its end as at its mouth
  hit(p, dx, dz, r, len, chunk = false, dy = 0, bore = false) { const T = C(); this.dents.push({ p, dx, dy, dz, r, len, chunk, bore, t: 0, cut: false }); if (this.dents.length > T.dent.max) this.dents.shift(); this.still = false; }
  // the dents' own clock → what came off
  _give(dt) {
    const T = C().dent, out = [];
    for (let i = this.dents.length - 1; i >= 0; i--) {
      const D = this.dents[i]; D.t += dt;
      if (!D.cut && D.t >= T.give) { D.cut = true; const o = this.cut(D.p, D.dx, D.dz, D.r, D.len, D.chunk, D.dy, D.bore); out.push(...o.parts); }
      if (D.t > T.give + T.ring) this.dents.splice(i, 1);
    }
    return out;
  }
  // how deep a dent is now: in, as it gives; then the torn lips spring back out, and ring
  _dent(D) { const T = C().dent, u = D.t - T.give; return u < 0 ? T.deep * Math.sin((D.t / T.give) * Math.PI / 2) : T.deep * Math.exp(-u * T.damp) * Math.cos(u * T.rate); }
  cut(p, dx, dz, r, len, chunk = false, dy = 0, bore = false) {
    // (a round, ragged hole in the face it hit, wide at the mouth and narrower in: the body around it, over it too, stays)
    const A = [p[0] - dx * r * 0.4, p[1] - dy * r * 0.4, p[2] - dz * r * 0.4], L = len + r * 0.4 - r * 0.6, q = [A[0] + dx * L, A[1] + dy * L, A[2] + dz * L], s = Math.random() * 40, wide = bore ? 1 : 1.12, thin = bore ? 0 : 0.42, rag = bore ? 0.1 : 0.2;
    const f = (x, y, z) => {
      const t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / L)), a = x - A[0] - dx * t * L, b = y - A[1] - dy * t * L, c = z - A[2] - dz * t * L, far = Math.sqrt(a * a + b * b + c * c); if (far > r * 2) return r - far;
      return r * (wide - thin * t) * (1 + rag * Math.sin(x * 9 + s) * Math.sin(y * 10 - s) * Math.sin(z * 9 + s * 2) + 0.07 * Math.sin(x * 23 - s) * Math.sin(y * 21 + z * 19)) - far;
    };
    let lump = null;
    if (chunk) { const { M, d, F } = this, G = new Float32Array(F.length).fill(d * 0.5); let n = 0; for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) for (let k = 0; k < M; k++) { const c = (i * M + j) * M + k; if (F[c] < d * 2) { const v = G[c] = Math.max(F[c], d * 0.4 - f(X0 + i * d, Y0 + j * d, X0 + k * d)); if (v < 0) n++; } } if (n * d ** 3 > C().small) lump = { vol: n * d ** 3, at: this.place(...p), flesh: this._own(G, n), chunk: true }; }
    this.holes.push([p[0], p[1], p[2], r]); if (this.holes.length > 40) this.holes.shift();
    const o = this._carve(A, q, f, r); if (lump) o.parts.push(lump); return o;
  }
  // a body of its own, with the motion this one has, of the flesh `F`
  _own(F, n) { const c = Object.assign(Object.create(Flesh.prototype), this, { torn: this.torn?.slice(), F, dents: [], holes: this.holes.slice(), X: this.X.slice(), V: this.V.slice(), P: this.P.slice(), R: this.R.slice(), mass: new Float64Array(this.mass.length), S: new Float32Array(this.S.length), len: this.len.slice(), scale: [...this.scale], _seen: null, _stack: null, H1: null, n, dirty: true, still: false, age: 0, free: true }); c._links(); return c; }
  // the last cut goes right through it: a ragged sheet of flesh is gone → the parts. `how` (v194; owner, 23 Dec 2026: "try
  // cutting along the waist of the cube … cubes should not always split in the middle like that"):
  //   middle  down through the last hole, along the shot (v190's)          third  the same, off to one side
  //   waist   level, through the band its shots cut: the top comes off     slant  a corner of it, on a slope
  // `side` 1 or -1: which side, where there is one; `up` the world's up, in its own space (a cube rolls). Leaves
  // `this.plane` { n, p }: what is over it goes, what is under it stays
  split(p, dx, dz, how = 'middle', side = 1, dy = 0, up = [0, 1, 0]) {
    const half = this.d * 1.05, s = Math.random() * 9, k = Math.SQRT1_2, f = [dx, dy, dz], m = this.top / 2, mid = [0, m, 0]; let o = [p[0], p[1], p[2]], n = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const a = n;
    if (how === 'third') { const c = (o[0] * n[0] + (o[1] - m) * n[1] + o[2] * n[2]), to = 0.36 * side; o = o.map((v, i) => v + n[i] * (to - c)); }
    else if (how === 'waist') { n = up.map((v, i) => v + f[i] * 0.12); o = mid.map((v, i) => v + up[i] * (this.waist(up) - m)); }
    else if (how === 'slant') { n = up.map((v, i) => v * k + a[i] * k * side + f[i] * 0.25); o = mid.map((v, i) => v + up[i] * this.top * 0.14); }
    const l = Math.hypot(...n); n = n.map((v) => v / l); this.plane = { n, p: o };
    // two ways along the sheet, for its raggedness
    const u = Math.abs(n[1]) > 0.8 ? [1, 0, 0] : [-n[2], 0, n[0]].map((v) => v / Math.hypot(n[0], n[2])), w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    return this._carve([-1.2, -0.2, -1.2], [1.2, 2.2, 1.2], (x, y, z) => { const X = x - o[0], Y = y - o[1], Z = z - o[2], b = X * n[0] + Y * n[1] + Z * n[2]; if (b > 0.4 || b < -0.4) return -0.1; const a = X * u[0] + Y * u[1] + Z * u[2], c = X * w[0] + Y * w[1] + Z * w[2]; return half - Math.abs(b + 0.09 * Math.sin(a * 5 + s) + 0.07 * Math.sin(c * 6 - s) + 0.03 * Math.sin(a * 13 + c * 11)); }, this.d * 2).parts;
  }
  // the height its shots have cut it at, on the whole
  waist(up = [0, 1, 0]) { const o = this.holes.slice(-12), h = this.top, m = h / 2; return o.length > 2 ? Math.min(0.66 * h, Math.max(0.34 * h, m + o.reduce((t, q) => t + q[0] * up[0] + (q[1] - m) * up[1] + q[2] * up[2], 0) / o.length)) : m; }
  // v194: a cube has rolled onto another of its sides: its holes go round with it. `Q` (nine whole numbers, by rows) takes a
  // point of it as it stood to where that is now, about its middle. The look turns a cube as it rolls and stands it upright
  // again when it is down, which no whole cube shows; a bitten one did: its holes jumped back
  roll(Q) {
    const { M, d, F } = this, m = this.top / 2, MM = M * M, c = [-X0 / d, (m - Y0) / d, -X0 / d], turn = (x, y, z, o = [0, 0, 0]) => { y -= m; o[0] = Q[0] * x + Q[1] * y + Q[2] * z; o[1] = Q[3] * x + Q[4] * y + Q[5] * z + m; o[2] = Q[6] * x + Q[7] * y + Q[8] * z; return o; };
    // `T`: how it stands against the way it was made (clear.js: what is set in it goes round too)
    const T0 = this.T ?? [1, 0, 0, 0, 1, 0, 0, 0, 1], T = this.T = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const r = Math.floor(i / 3) * 3, k = i % 3; return Q[r] * T0[k] + Q[r + 1] * T0[3 + k] + Q[r + 2] * T0[6 + k]; }), map = this.map = new Int32Array(F.length), step = [MM, M, 1];
    // where a step along each side of it now lies in it as it was: a quarter turn keeps the sides apart, so a table a side does
    const table = (R) => [0, 1, 2].map((s) => { const e = [0, 1, 2].find((k) => R[s * 3 + k]), at = new Int32Array(M); for (let i = 0; i < M; i++) at[i] = Math.max(0, Math.min(M - 1, Math.round(R[s * 3 + e] * (i - c[s]) + c[e]))) * step[e]; return at; });
    const take = ([A, B, E], put) => { for (let i = 0, q = 0; i < M; i++) for (let j = 0; j < M; j++) { const o = A[i] + B[j]; for (let k = 0; k < M; k++) put(q++, o + E[k]); } };
    take(table(T), (q, o) => { map[q] = o; });
    if (this.n < this.n0) { const was = F.slice(); let n = 0; take(table(Q), (q, o) => { if ((F[q] = was[o]) < 0) n++; }); this.n = n; this.dirty = true; }
    for (const h of this.holes) [h[0], h[1], h[2]] = turn(h[0], h[1], h[2]);
    for (const D of this.dents) { D.p = turn(...D.p); [D.dx, D.dy, D.dz] = [Q[0] * D.dx + Q[1] * D.dy + Q[2] * D.dz, Q[3] * D.dx + Q[4] * D.dy + Q[5] * D.dz, Q[6] * D.dx + Q[7] * D.dy + Q[8] * D.dz]; }
    this.X.set(this.R); this.V.fill(0); this.torn = null; this.H1 = null; this.rolls = (this.rolls ?? 0) + 1; this.still = false; this._links();
  }
  _carve(A, B, f, r, more = false) {
    const { M, d, F } = this, R = r * 1.5 + d, lo = (a, b, o) => Math.max(0, Math.floor((Math.min(a, b) - R - o) / d)), hi = (a, b, o) => Math.min(M - 1, Math.ceil((Math.max(a, b) + R - o) / d)); let gone = 0;
    for (let i = lo(A[0], B[0], X0), i1 = hi(A[0], B[0], X0); i <= i1; i++) for (let j = lo(A[1], B[1], Y0), j1 = hi(A[1], B[1], Y0); j <= j1; j++) for (let k = lo(A[2], B[2], X0), k1 = hi(A[2], B[2], X0); k <= k1; k++) {
      const q = (i * M + j) * M + k, was = F[q]; if (was > d * 3) continue;
      F[q] = smax(was, f(X0 + i * d, Y0 + j * d, X0 + k * d), r * 0.3); if (was < 0 && F[q] >= 0) gone++;
    }
    if (more) return gone;   // (one of several: the caller looks at what they did together)
    if (!gone) return { gone: 0, parts: [] };
    this.n -= gone; this.dirty = true; this.cuts++; this.still = false;
    const parts = this._parts(), g = this.g, e = d * 2, at = (v, o) => (v - o) / g;   // (`e`: the rays start and end on the nearest point of the grid, so they reach a little past their link)
    if (parts.length) this._links(); else this._links([at(Math.min(A[0], B[0]) - R - e, X0), at(Math.min(A[1], B[1]) - R - e, Y0), at(Math.min(A[2], B[2]) - R - e, X0)], [at(Math.max(A[0], B[0]) + R + e, X0), at(Math.max(A[1], B[1]) + R + e, Y0), at(Math.max(A[2], B[2]) + R + e, X0)]);
    return { gone: gone * d ** 3, parts };
  }

  // what no flesh joins to the rest any more: a body of its own each, taken out of this one; crumbs are only counted
  _parts() {
    const { M, F, d } = this, seen = (this._seen ??= new Int32Array(F.length)).fill(0), stack = (this._stack ??= new Int32Array(F.length)), part = [], step = [1, -1, M, -M, M * M, -M * M];
    for (let q0 = 0; q0 < F.length; q0++) {
      if (F[q0] >= 0 || seen[q0]) continue;
      const id = part.length + 1, P = { n: 0, x: 0, y: 0, z: 0 }; let top = 0; stack[top++] = q0; seen[q0] = id;
      while (top) { const q = stack[--top], j = Math.floor(q / M) % M; P.n++; P.x += Math.floor(q / (M * M)); P.y += j; P.z += q % M; for (const s of step) { const t = q + s; if (F[t] < 0 && !seen[t]) { seen[t] = id; stack[top++] = t; } } }   // the border is always outside, so no walk leaves it
      part.push(P);
    }
    if (part.length < 2) return [];
    // the biggest stays the body. While it lives only crumbs and lumps fall: the rest hangs on till the end (owner, 22 Dec)
    let main = 0; part.forEach((P, i) => { if (P.n > part[main].n) main = i; });
    const T = C(), out = [], stay = part.map((P, i) => i === main || (!this.free && !this.ending && P.n * d ** 3 > T.lump)); let n = 0;
    part.forEach((P, i) => {
      if (stay[i]) { n += P.n; return; }
      const at = this.place(X0 + d * P.x / P.n, Y0 + d * P.y / P.n, X0 + d * P.z / P.n), vol = P.n * d ** 3;
      out.push({ vol, at, flesh: vol > T.small ? this._own(F.map((v, q) => (seen[q] && seen[q] !== i + 1 ? d * 0.5 : v)), P.n) : null });
    });
    for (let q = 0; q < F.length; q++) if (seen[q] && !stay[seen[q] - 1]) F[q] = d * 0.5;
    this.n = n; return out;
  }
  // its last moment: from here on what is cut through is apart → the parts it was in
  end() { this.ending = true; for (const D of this.dents) if (!D.cut) { D.cut = true; this.cut(D.p, D.dx, D.dz, D.r, D.len, false, D.dy, D.bore); } return this._parts(); }

  // where a point of the unit body is now
  place(x, y, z, o = [0, 0, 0]) {
    const { g, G, H, X } = this, u = Math.min(G - 1e-6, Math.max(0, (x - X0) / g)), v = Math.min(G - 1e-6, Math.max(0, (y - Y0) / g)), w = Math.min(G - 1e-6, Math.max(0, (z - X0) / g)), i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k;
    o[0] = o[1] = o[2] = 0;
    for (let q = 0; q < 8; q++) { const m = (q & 4 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 1 ? c : 1 - c), p = 3 * (((i + (q >> 2)) * H + j + ((q >> 1) & 1)) * H + k + (q & 1)); o[0] += X[p] * m; o[1] += X[p + 1] * m; o[2] += X[p + 2] * m; }
    return o;
  }
  // out of its body's space into the world's (`f` moves a point), falling free from now on
  release(f, vx = 0, vz = 0) {
    const { X, R, V, P } = this, o = [0, 0, 0], q = [0, 0, 0];
    for (let p = 0; p < X.length; p += 3) { const x = X[p], y = X[p + 1], z = X[p + 2]; f(x, y, z, o); f(x + V[p] * 0.01, y + V[p + 1] * 0.01, z + V[p + 2] * 0.01, q); X[p] = o[0]; X[p + 1] = o[1]; X[p + 2] = o[2]; V[p] = (q[0] - o[0]) * 100 + vx; V[p + 1] = (q[1] - o[1]) * 100; V[p + 2] = (q[2] - o[2]) * 100 + vz; }
    // its links keep their lengths, in metres now
    const { a, b } = this.net, s = [0, 1, 2].map((k) => { const e = [0, 0, 0], z = [0, 0, 0]; e[k] = 1; f(...e, o); f(...z, q); return Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]); });
    for (let p = 0; p < R.length; p += 3) { R[p] *= s[0]; R[p + 1] *= s[1]; R[p + 2] *= s[2]; }
    this.metre = s[0]; this._lengths(); this.free = true; this.still = false; this.age = 0; P.set(X); return this;
  }

  // v191: a dead part gives way to the hero, `reach` m round him: none lies over him
  clear(x, z, reach) {
    const { X, P } = this; let cx = 0, cz = 0, m = 0, r = 0; for (let q = 0; q < X.length; q += 3) if (this.mass[q / 3] < 4) { cx += X[q]; cz += X[q + 2]; m++; } if (!m) return;
    cx /= m; cz /= m; const ex = cx - x, ez = cz - z, e = Math.hypot(ex, ez) || 1; for (let q = 0; q < X.length; q += 3) if (this.mass[q / 3] < 4) r = Math.max(r, -((X[q] - cx) * ex + (X[q + 2] - cz) * ez) / e);
    const near = reach + r - e; if (near <= 0) return; const k = Math.min(0.12, near * 0.3) / e; for (let q = 0; q < X.length; q += 3) { X[q] += ex * k; X[q + 2] += ez * k; P[q] += ex * k; P[q + 2] += ez * k; } this.still = false;
  }

  // a shove at `p` (its own space): the points near it take `v`, the nearer the more
  punch(p, vx, vy, vz, reach) { const { X, V } = this; for (let q = 0; q < X.length; q += 3) { const m = Math.exp(-(((X[q] - p[0]) ** 2 + (X[q + 1] - p[1]) ** 2 + (X[q + 2] - p[2]) ** 2) / (reach * reach))); V[q] += vx * m; V[q + 1] += vy * m; V[q + 2] += vz * m; } this.still = false; }

  // v194: which way its own three sides point now, on the whole (clear.js: where the sun stands, seen from inside it)
  sides() {
    const { X, S, H } = this, { a, b, ax, nAxis } = this.net, o = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let e = 0; e < nAxis; e++) { const w = S[e]; if (w <= 0) continue; const p = 3 * a[e], q = 3 * b[e], t = o[ax[e]]; t[0] += (X[q] - X[p]) * w; t[1] += (X[q + 1] - X[p + 1]) * w; t[2] += (X[q + 2] - X[p + 2]) * w; }
    for (const t of o) { const l = Math.hypot(...t) || 1; t[0] /= l; t[1] /= l; t[2] /= l; } return o;
  }

  // v194: a landing or a knock: the higher a point the more it goes down (`k` < 0) or up, and what is squeezed swells out
  jolt(k, cx = 0, cz = 0) { const { X, V } = this; for (let q = 0; q < X.length; q += 3) { const h = X[q + 1]; V[q] -= k * 0.35 * (X[q] - cx) * Math.min(1, h); V[q + 1] += k * h; V[q + 2] -= k * 0.35 * (X[q + 2] - cz) * Math.min(1, h); } this.still = false; }
  // the middle of what is left of it
  heart() { const { M, F, d } = this; let x = 0, y = 0, z = 0, c = 0; for (let i = 0, q = 0; i < M; i++) for (let j = 0; j < M; j++) for (let k = 0; k < M; k++, q++) if (F[q] < 0) { x += i; y += j; z += k; c++; } c ||= 1; return [X0 + x / c * d, Y0 + y / c * d, X0 + z / c * d]; }
  // which side of a cut its flesh is on: over it (> 0) or under
  over({ n, p }) { const { M, F, d } = this; let t = 0, c = 0; for (let i = 0; i < M; i += 2) for (let j = 0; j < M; j += 2) for (let k = 0; k < M; k += 2) if (F[(i * M + j) * M + k] < 0) { t += (X0 + i * d - p[0]) * n[0] + (Y0 + j * d - p[1]) * n[1] + (X0 + k * d - p[2]) * n[2]; c++; } return c ? t / c : 0; }

  // a step. `unit`: metres in one of its units (1 when free); `ax, az`: how its body is being hurried along (it lags)
  // → the parts that ripped off
  step(dt, unit = 1, ax = 0, az = 0) {
    // v192: a living one that has come to rest sleeps till it is hit, or its body is hurried along again
    if (this.still) { if (this.free || Math.abs(ax) + Math.abs(az) < 2) return []; this.still = false; this.calm = 0; }
    let tx = 0, tz = 0; if (this.free && (PLACE.cx || PLACE.cz || PLACE.out)) { const X = this.X; let x = 0, z = 0, low = 9; for (let q = 0; q < X.length; q += 3) { x += X[q]; z += X[q + 2]; low = Math.min(low, X[q + 1]); } if (low < this.floor + 0.05) [tx, tz] = carried(x * 3 / X.length, z * 3 / X.length); }   // the floor takes what lies on it (place.js)
    // (`whole`, v194: one nobody has hit yet only wobbles, and a coarse step of it, held as firmly to its stance, does: a floor of big ones is a phone's whole frame otherwise)
    const off = this._give(dt), T = C(), { X, V, P, R, S, len, mass, H } = this, { a, b } = this.net, whole = !this.free && this.n === this.n0 && !this.dents.length, its = whole ? 1 : 3, n = whole ? Math.max(1, Math.round(dt / (1 / 50))) : Math.max(1, Math.round(dt / (1 / 120))), h = dt / n, drag = Math.exp(-(T.damp + (this.free ? PLACE.drag : 0)) * h), G = T.gravity * (this.free ? PLACE.gravity : 1) / unit, k0 = 1 - (1 - Math.min(0.5, T.stiff * this.soft * (this.free ? PLACE.soft : Math.sqrt(PLACE.soft)))) ** (h * 120 * 3 / its), fr = Math.min(1, 0.3 * PLACE.friction), cw = [0, 0], hold = this.free ? 0 : whole ? Math.min(0.5, T.hold * (h * 120) ** 2) : T.hold, rips = [];
    for (let s = 0; s < n; s++) {
      for (let q = 0; q < X.length; q += 3) {
        V[q] = (V[q] - ax / unit * h) * drag; V[q + 1] = V[q + 1] * drag - G * h; V[q + 2] = (V[q + 2] - az / unit * h) * drag;
        P[q] = X[q]; P[q + 1] = X[q + 1]; P[q + 2] = X[q + 2]; X[q] += V[q] * h; X[q + 1] += V[q + 1] * h; X[q + 2] += V[q + 2] * h;
      }
      for (let it = 0; it < its; it++) for (let e0 = 0, m = a.length; e0 < m; e0++) {
        const e = it & 1 ? m - 1 - e0 : e0, str = S[e]; if (str <= 0) continue;
        const p = 3 * a[e], q = 3 * b[e], dx = X[q] - X[p], dy = X[q + 1] - X[p + 1], dz = X[q + 2] - X[p + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, over = l / len[e] - 1;
        if (it === 0 && this.free && e < this.net.nAxis && over > this.ripAt * (0.25 + 0.75 * str) && rips.length < T.tears && mass[a[e]] < 8 && mass[b[e]] < 8) { rips.push(e); S[e] = 0; (this.torn ??= new Uint8Array(this.net.nAxis))[e] = 1; continue; }
        const wa = mass[a[e]], wb = mass[b[e]], c = (l - len[e]) / l * k0 * Math.sqrt(str) / (wa + wb);
        X[p] += dx * c * wa; X[p + 1] += dy * c * wa; X[p + 2] += dz * c * wa; X[q] -= dx * c * wb; X[q + 1] -= dy * c * wb; X[q + 2] -= dz * c * wb;
      }
      let most = 0;
      for (let p = 0, q = 0; q < X.length; p++, q += 3) {
        if (!this.free) {
          // it stands: its foot stays where it is, and all of it leans back to its stance a little
          const foot = p % (H * H) < 2 * H ? 0.5 : hold; X[q] += (R[q] - X[q]) * foot; X[q + 1] += (R[q + 1] - X[q + 1]) * foot; X[q + 2] += (R[q + 2] - X[q + 2]) * foot;
        // (v192: past the edge of a floor that is a shape, `edge`, nothing holds a point up, and what has gone under stays under)
        } else if (X[q + 1] < this.floor && !(this.edge && ((this.fell ??= new Uint8Array(mass.length))[p] ||= this.edge.sdf(X[q], X[q + 2]) > 0 ? 1 : 0)) && !this.fell?.[p]) { X[q + 1] = this.floor; X[q] -= (X[q] - P[q]) * fr; X[q + 2] -= (X[q + 2] - P[q + 2]) * fr; }
        V[q] = (X[q] - P[q]) / h; V[q + 1] = (X[q + 1] - P[q + 1]) / h; V[q + 2] = (X[q + 2] - P[q + 2]) / h; most = Math.max(most, Math.abs(V[q]) + Math.abs(V[q + 1]) + Math.abs(V[q + 2]));
      }
      this.busy = most;
      if (tx || tz) for (let q = 0; q < X.length; q += 3) { X[q] += tx * h; X[q + 2] += tz * h; }   // carried, not thrown
    }
    if (!this.free && !this.dents.length && this.busy < 0.04 && Math.abs(ax) + Math.abs(az) < 2) { if (++this.calm >= 8) this.still = true; } else this.calm = 0;
    if (!rips.length) return off;
    let gone = 0;
    for (const e of rips) {   // a rip is a crack in the flesh too, across the link that gave
      // right across the link's own share of the body, and waving on into its neighbours', so rips side by side are one
      const t = this.net.ax[e], i = a[e], u = (t + 1) % 3, w = (t + 2) % 3, c = [X0 + Math.floor(i / (H * H)) * this.g, Y0 + (Math.floor(i / H) % H) * this.g, X0 + (i % H) * this.g], half = this.d * 0.95, side = this.g * 0.54; c[t] += this.g * 0.5;
      gone += this._carve(c, c, (x, y, z) => { const D = [x, y, z], along = D[t] - c[t] + this.g * 0.17 * Math.sin(D[u] * 7 + t * 2) + this.g * 0.17 * Math.sin(D[w] * 6 - t), out = Math.max(Math.abs(D[u] - c[u]), Math.abs(D[w] - c[w])); return Math.min(half - Math.abs(along), side - out); }, this.g * 0.6, true);
    }
    this.rips = (this.rips ?? 0) + rips.length; if (!gone) return off;
    this.n -= gone; this.dirty = true; const parts = this._parts(); this._links(); return off.concat(parts);
  }

  // the skin, meshed from the field when it was cut, and set where the lattice has it: → { pos, nor, cut, idx }
  skin() {
    if (this.dirty || !this.rest) {
      const m = this.rest = mesh(this.F, this.body, this.N, this.d, X0, Y0), n = m.pos.length / 3, { g, G, H } = this, cell = m.cell = new Int32Array(n), w = m.w = new Float32Array(n * 3); m.out = new Float32Array(n * 3); m.nout = new Float32Array(n * 3); m.inv = new Float32Array(n * 9); this.dirty = false;
      const lip = C().lip; for (let i = 0; i < n; i++) { if (m.cut[i] > 0.5) continue; const x = m.pos[3 * i], y = m.pos[3 * i + 1], z = m.pos[3 * i + 2]; let h = 0; for (const o of this.holes) { const D2 = (x - o[0]) ** 2 + (y - o[1]) ** 2 + (z - o[2]) ** 2; if (D2 < o[3] * o[3] * 7) { const u = (Math.sqrt(D2) / o[3] - 1.35) / 0.45; h = Math.max(h, Math.exp(-u * u)); } } if (h > 0.02) { h *= lip; m.pos[3 * i] += m.nor[3 * i] * h; m.pos[3 * i + 1] += m.nor[3 * i + 1] * h; m.pos[3 * i + 2] += m.nor[3 * i + 2] * h; } } this.remeshed = true;
      for (let i = 0; i < n; i++) { const u = Math.min(G - 1e-4, (m.pos[3 * i] - X0) / g), v = Math.min(G - 1e-4, (m.pos[3 * i + 1] - Y0) / g), z = Math.min(G - 1e-4, (m.pos[3 * i + 2] - X0) / g), a = u | 0, b = v | 0, c = z | 0; cell[i] = (a * H + b) * H + c; w[3 * i] = u - a; w[3 * i + 1] = v - b; w[3 * i + 2] = z - c; }
    }
    const { X, H, rest: m } = this, wide = C().dent.wide, dents = this.dents.map((D) => { const k = this._dent(D), w = wide * D.r; return [D.p[0], D.p[1], D.p[2], D.dx * k, D.dz * k, 1 / (w * w), D.dy * k]; }), HH = H * H, O = [0, 1, H, H + 1, HH, HH + 1, HH + H, HH + H + 1].map((v) => 3 * v), out = m.out, no = m.nout, turned = C().clear.on;
    for (let i = 0; i < m.cell.length; i++) {
      const c = 3 * m.cell[i], a = m.w[3 * i], b = m.w[3 * i + 1], e = m.w[3 * i + 2], A = 1 - a, B = 1 - b, E = 1 - e, w = [A * B * E, A * B * e, A * b * E, A * b * e, a * B * E, a * B * e, a * b * E, a * b * e];
      const D = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const v0 = X[c + O[0] + k], v1 = X[c + O[1] + k], v2 = X[c + O[2] + k], v3 = X[c + O[3] + k], v4 = X[c + O[4] + k], v5 = X[c + O[5] + k], v6 = X[c + O[6] + k], v7 = X[c + O[7] + k];
        out[3 * i + k] = v0 * w[0] + v1 * w[1] + v2 * w[2] + v3 * w[3] + v4 * w[4] + v5 * w[5] + v6 * w[6] + v7 * w[7];
        D[k] = ((v4 - v0) * E + (v5 - v1) * e) * B + ((v6 - v2) * E + (v7 - v3) * e) * b; D[3 + k] = ((v2 - v0) * E + (v3 - v1) * e) * A + ((v6 - v4) * E + (v7 - v5) * e) * a; D[6 + k] = ((v1 - v0) * B + (v3 - v2) * b) * A + ((v5 - v4) * B + (v7 - v6) * b) * a;
      }
      if (dents.length) { const x = m.pos[3 * i], y = m.pos[3 * i + 1], z = m.pos[3 * i + 2]; for (const q of dents) { const u = ((x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2) * q[5]; if (u < 6) { const k = Math.exp(-u); out[3 * i] += q[3] * k; out[3 * i + 1] += q[6] * k; out[3 * i + 2] += q[4] * k; } } }
      // the normal, turned as the flesh around it is (by the cofactors of how it is bent)
      const x = m.nor[3 * i], y = m.nor[3 * i + 1], z = m.nor[3 * i + 2];
      const nx = x * (D[4] * D[8] - D[5] * D[7]) + y * (D[7] * D[2] - D[8] * D[1]) + z * (D[1] * D[5] - D[2] * D[4]), ny = x * (D[5] * D[6] - D[3] * D[8]) + y * (D[8] * D[0] - D[6] * D[2]) + z * (D[2] * D[3] - D[0] * D[5]), nz = x * (D[3] * D[7] - D[4] * D[6]) + y * (D[6] * D[1] - D[7] * D[0]) + z * (D[0] * D[4] - D[1] * D[3]), l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      if (turned) turn(D, m.inv, 9 * i);
      no[3 * i] = nx / l; no[3 * i + 1] = ny / l; no[3 * i + 2] = nz / l;
    }
    return { pos: out, nor: no, cut: m.cut, idx: m.idx, at: m.pos, inv: m.inv };
  }
}
