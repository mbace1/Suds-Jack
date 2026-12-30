// A track is RIBBONS: one main spline (closed, or open for the Long Haul) and
// some branches. You are on the road if you are inside ANY open ribbon, so
// where a branch leaves the main road it opens the wall by itself.
//
// Authoring is in control-point numbers ("from 3.5 to 5"), never in metres, so
// moving a corner moves everything that belongs to it.
// Plain numbers only here: the rules and the drawing both read the result.

export const STEP = 1.5;                         // metres between samples
export const F = { GAP: 1, WATER: 2, BRIDGE: 4, OPEN_L: 8, OPEN_R: 16, RIDE_L: 32, RIDE_R: 64, GLIDE: 128, TUNNEL: 256, SKY: 512 };
// what the road is made of. No tarmac anywhere: a road here is something odd.
export const SKINS = ['dirt', 'plank', 'card', 'steel', 'neon', 'flume', 'moss', 'brick'];

const cat = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

// heights: a curve through the points that climbs steadily and never overshoots
function tangents(y, closed) {
  const n = y.length, g = (i) => closed ? y[(i + n) % n] : y[Math.max(0, Math.min(n - 1, i))];
  return y.map((_, i) => { const a = g(i) - g(i - 1), b = g(i + 1) - g(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
}
const herm = (a, b, ma, mb, t) => { const q = t * t, c = q * t; return (2 * c - 3 * q + 1) * a + (c - 2 * q + t) * ma + (3 * q - 2 * c) * b + (c - q) * mb; };
// A HILL is written { u, h, up, down }: `u` is its top. kind 'roll' is round on
// both sides; 'jump' climbs like a ramp to a lip and falls away behind it.
export const HILL = { roll: { h: 1.4, up: 11, down: 11 }, jump: { h: 2.2, up: 16, down: 8 } };
export const spread = (hills) => (hills ?? []).flatMap((o) => Array.from({ length: o.n ?? 1 }, (_, k) => ({ kind: 'jump', ...HILL[o.kind ?? 'jump'], ...o, u: o.u + k * (o.gap ?? 0) })));

function ribbon(def, closed) {
  const P = def.pts, n = P.length, segs = closed ? n : n - 1;
  const at = (i) => closed ? P[((i % n) + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  const val = (p, k, d) => p[3]?.[k] ?? d;
  const w0 = def.width ?? 9;
  const Y = P.map((p) => p[2]), TY = tangents(Y, closed);
  // walk it finely, then lay samples at equal steps of ground distance
  const fine = [];
  for (let i = 0; i < segs; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, e = smooth(t);
      fine.push([cat(a[0], b[0], c[0], d[0], t), herm(Y[i], Y[(i + 1) % n], TY[i], TY[(i + 1) % n], t), cat(a[1], b[1], c[1], d[1], t),
        val(b, 'w', w0) + (val(c, 'w', w0) - val(b, 'w', w0)) * e, i + t]);
    }
  }
  if (!closed) { const l = P[n - 1]; fine.push([l[0], l[2], l[1], val(l, 'w', w0), n - 1]); } else fine.push([...fine[0].slice(0, 4), n]);
  const acc = [0];
  for (let i = 1; i < fine.length; i++) acc.push(acc[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][2] - fine[i - 1][2]));
  const len = acc[acc.length - 1], N = Math.max(4, Math.round(len / STEP)), ds = len / N, M = closed ? N : N + 1;
  const f = () => new Float64Array(M);
  const r = { closed, n: M, ds, len, x: f(), y: f(), z: f(), u: f(), half: f(), sh: f(), tx: f(), tz: f(), rx: f(), rz: f(), bank: f(), curv: f(), line: f(), flags: new Uint16Array(M), theme: new Uint8Array(M), skin: new Uint8Array(M), bowl: f(), lapOpen: def.lap ?? 0, id: def.id ?? 'main' };
  for (let i = 0, k = 0; i < M; i++) {
    const s = i * ds; while (k < acc.length - 2 && acc[k + 1] < s) k++;
    const t = (s - acc[k]) / ((acc[k + 1] - acc[k]) || 1), A = fine[k], B = fine[k + 1];
    const q = (j) => A[j] + (B[j] - A[j]) * t;
    r.x[i] = q(0); r.y[i] = q(1); r.z[i] = q(2); r.half[i] = q(3); r.u[i] = q(4); r.sh[i] = def.shoulder ?? 2.5;
  }
  const w = (i) => closed ? (i + M) % M : Math.max(0, Math.min(M - 1, i));
  r.y0 = r.y.slice(); r.lip = new Uint8Array(M); r.lips = [];
  for (const o of spread(def.hills)) {
    let c = 0; while (c < M - 1 && r.u[c] < o.u) c++;
    for (let k = -Math.ceil(o.up / ds); k <= Math.ceil(o.down / ds); k++) {
      const q = Math.max(0, 1 - Math.abs(k) * ds / (k < 0 ? o.up : o.down));
      r.y[w(c + k)] += o.h * (k <= 0 && o.kind === 'jump' ? q * q * (1.6 - 0.6 * q) : smooth(q));
      if (o.kind === 'jump' && k < 0 && k >= -6) r.lip[w(c + k)] = 7 + k;             // painted run-up
    }
    r.lips.push({ i: c, h: o.h, kind: o.kind });
  }
  for (let i = 0; i < M; i++) {
    const a = w(i - 1), b = w(i + 1), dx = r.x[b] - r.x[a], dz = r.z[b] - r.z[a], l = Math.hypot(dx, dz) || 1;
    r.tx[i] = dx / l; r.tz[i] = dz / l; r.rx[i] = -dz / l; r.rz[i] = dx / l;       // right = (-tz, tx)
  }
  for (let i = 0; i < M; i++) {
    const a = w(i - 4), b = w(i + 4);
    r.curv[i] = (r.tx[a] * r.tz[b] - r.tz[a] * r.tx[b]) / (8 * ds);              // + = bends right
  }
  // tilt the road into its bends, softly
  for (let i = 0; i < M; i++) { let c = 0; for (let k = -8; k <= 8; k++) c += r.curv[w(i + k)]; r.bank[i] = Math.max(-0.16, Math.min(0.16, -c / 17 * 6)); }
  r.wrap = w;
  // u → sample, both ways of asking
  r.at = (u) => { let lo = 0, hi = M - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (r.u[m] < u) lo = m + 1; else hi = m; } return lo; };
  r.span = (from, to) => { const out = []; if (to >= from) { for (let i = r.at(from); i <= r.at(to); i++) out.push(i); } else { for (let i = r.at(from); i < M; i++) out.push(i); for (let i = 0; i <= r.at(to); i++) out.push(i); } return out; };
  for (const [k, spans] of Object.entries(def.flags ?? {})) for (const [a, b] of spans) for (const i of r.span(a, b)) r.flags[i] |= F[k];
  for (const [a, b, sh] of def.shoulders ?? []) for (const i of r.span(a, b)) r.sh[i] = sh;
  for (const [a, b, th] of def.themes ?? [[0, 99, def.theme ?? 0]]) for (const i of r.span(a, Math.min(b, n))) r.theme[i] = th;
  for (const [a, b, sk] of def.skins ?? []) for (const i of r.span(a, Math.min(b, n))) r.skin[i] = SKINS.indexOf(sk);
  // a bowl is a half pipe: the sides curl up by so many metres
  for (const [a, b, h] of def.bowls ?? []) { const q = r.span(a, b), e = Math.min(14, q.length / 3); q.forEach((i, k) => { r.bowl[i] = Math.max(r.bowl[i], h * smooth(Math.min(k, q.length - 1 - k) / e)); }); }
  for (let i = 0; i < M; i++) if (r.flags[i] & F.SKY) r.flags[i] |= F.BRIDGE;
  // a driving line: pull each point towards the middle of its neighbours and
  // keep it on the tarmac. Forty passes is plenty to cut the corners.
  for (let p = 0; p < 90; p++) for (let i = 0; i < M; i++) {
    const a = w(i - 5), b = w(i + 5);
    const mx = (r.x[a] + r.rx[a] * r.line[a] + r.x[b] + r.rx[b] * r.line[b]) / 2, mz = (r.z[a] + r.rz[a] * r.line[a] + r.z[b] + r.rz[b] * r.line[b]) / 2;
    const d = (mx - r.x[i]) * r.rx[i] + (mz - r.z[i]) * r.rz[i], lim = r.half[i] - 2.6;
    r.line[i] = Math.max(-lim, Math.min(lim, r.line[i] + (d - r.line[i]) * 0.5));
  }
  return r;
}

// a branch leaves and meets the main road at the main road's own height; its
// middle points say how far ABOVE the line between the two ends they stand
function seat(main, b) {
  const y0 = main.y[main.at(b.from)], y1 = main.y[main.at(b.to)], n = b.pts.length - 1;
  return { ...b, pts: b.pts.map((p, i) => [p[0], p[1], y0 + (y1 - y0) * i / n + (i && i < n ? p[2] : 0), p[3]]) };
}
function join(T, r) {
  const M = T.main, N = r.n;
  for (const end of [0, 1]) {
    let hint = end ? r.i1 : r.i0, last = 0, gap = 0;
    for (let k = 0; k < N >> 1; k++) {
      const i = end ? N - 1 - k : k, p = project(M, r.x[i], r.z[i], hint, 12), over = Math.abs(p[2]) - M.half[p[0]] - M.sh[p[0]] - r.half[i]; hint = p[0];
      if (over < 0) { last = k; const y = height(T, M, p[0], p[1], p[2], -1) + 0.03 + (M.flags[p[0]] & F.WATER ? 0.35 : 0); gap = y - r.y[i]; r.y[i] = y; }
      else { const q = 1 - (k - last) * r.ds / 20; if (q <= 0) break; r.y[i] += gap * smooth(q); }
    }
  }
}

export function buildTrack(src, mirror = false) {
  const m = mirror ? -1 : 1;
  const flip = (def) => !mirror ? def : {
    ...def, pts: def.pts.map((p) => [-p[0], ...p.slice(1)]),
    flags: Object.fromEntries(Object.entries(def.flags ?? {}).map(([k, v]) => [k.replace(/_([LR])$/, (_, s) => s === 'L' ? '_R' : '_L'), v])),
  };
  const T = { id: src.id, closed: !src.open, laps: src.laps ?? 3, def: src, mirror, theme: src.theme ?? 0, ribs: [], rails: [], pads: [], ramps: [], boxes: [], bolts: [], vents: [], swings: [], belts: [], stomps: [], bounces: [], bigs: [], movers: [], gates: [] };
  const main = ribbon(flip(src), !src.open); T.ribs.push(main); T.main = main; T.len = main.len;
  for (const b of src.branches ?? []) {
    const r = ribbon(flip({ theme: src.theme, ...seat(main, b) }), false);
    r.i0 = main.at(b.from); r.i1 = main.at(b.to); r.branch = T.ribs.length; r.kind = b.kind ?? 'road';
    r.s0 = r.i0 * main.ds; r.s1 = r.i1 * main.ds; if (r.s1 < r.s0) r.s1 += T.len;
    r.flags.forEach((_, i) => { if (b.bridge) r.flags[i] |= F.BRIDGE; });
    T.ribs.push(r); join(T, r);
  }
  const rib = (o) => o.on ? T.ribs.find((r) => r.id === o.on) : main;
  const put = (o, d = o.d ?? 0) => {
    const r = rib(o), i = r.at(o.u);
    return { rib: T.ribs.indexOf(r), i, d: d * m, x: r.x[i] + r.rx[i] * d * m, y: height(T, r, i, 0, d * m), z: r.z[i] + r.rz[i] * d * m, h: Math.atan2(r.tz[i], r.tx[i]), s: progress(T, r, i, 0) };
  };
  for (const o of src.ramps ?? []) { // a wedge you leave the ground from
    const r = rib(o), i1 = r.at(o.u), n = Math.round((o.len ?? 9) / r.ds);
    T.ramps.push({ rib: T.ribs.indexOf(r), i0: i1 - n, i1, h: o.h ?? 1.6, d0: Math.min((o.d ?? 0) * m - (o.w ?? 4), (o.d ?? 0) * m + (o.w ?? 4)), d1: (o.d ?? 0) * m + (o.w ?? 4), glide: !!o.glide, lap: o.lap ?? 0 });
  }
  for (const o of src.pads ?? []) T.pads.push({ ...put(o), w: o.w ?? 2, lap: o.lap ?? 0 });
  for (const o of src.boxes ?? []) for (const d of o.ds ?? [-6, -3, 0, 3, 6]) T.boxes.push({ ...put(o, d), lap: o.lap ?? 0 });
  for (const o of src.bolts ?? []) { const n = o.n ?? 5, r = rib(o); for (let k = 0; k < n; k++) { const i = r.wrap(r.at(o.u) + k * 3); const q = put({ ...o, u: r.u[i] }, (o.d ?? 0) + (o.slide ?? 0) * k); q.y += o.y ?? 0; T.bolts.push({ ...q, lap: o.lap ?? 0 }); } }
  for (const o of spread(src.hills)) if (o.kind === 'jump' && o.arc !== 0) for (let k = 0; k < 5; k++) { // bolts hung along the flight
    const i0 = main.at(o.u), t = 0.16 + k * 0.13, v = 32, i = main.wrap(i0 + Math.round(v * t / main.ds)), a = main.wrap(i0 - 1), vy = (main.y[i0] - main.y[a]) / main.ds * v;
    const q = put({ u: main.u[i] }, o.d ?? 0); q.y = Math.max(q.y, main.y[i0] + vy * t - 12 * t * t + 0.2); T.bolts.push({ ...q, lap: 0 });
  }
  for (const o of src.vents ?? []) T.vents.push({ ...put(o), period: o.period ?? 4, phase: o.phase ?? 0 });
  for (const o of src.stomps ?? []) T.stomps.push({ ...put(o), period: o.period ?? 3.6, phase: o.phase ?? 0, w: o.w ?? 2.7 });
  for (const o of src.bounces ?? []) for (const d of o.ds ?? [o.d ?? 0]) T.bounces.push({ ...put(o, d), w: o.w ?? 2.6, vy: o.vy ?? 13 });
  for (const o of src.bigs ?? []) T.bigs.push({ ...put(o), ...o, d: (o.d ?? 0) * m, turn: (o.turn ?? 0) * m });
  for (const o of src.belts ?? []) { const r = rib(o); T.belts.push({ rib: T.ribs.indexOf(r), i0: r.at(o.from), i1: r.at(o.to), d0: Math.min(o.d0 * m, o.d1 * m), d1: Math.max(o.d0 * m, o.d1 * m), v: o.v }); }
  for (const o of src.swings ?? []) T.swings.push({ ...put(o), amp: o.amp ?? 6, period: o.period ?? 4.5 });
  for (const o of src.movers ?? []) T.movers.push({ i0: main.at(o.u) * main.ds, d: o.d * m, v: o.v, kind: o.kind ?? 'truck' });
  for (const o of src.gates ?? []) T.gates.push({ s: main.at(o.u) * main.ds, keep: o.keep });
  for (const o of src.rails ?? []) {
    const r = rib(o), a = r.at(o.from), b = r.at(o.to), pts = [], n = b - a;
    for (let k = 0; k <= n; k++) {
      const i = a + k, t = k / n, e = smooth(t), d = ((o.d ?? 0) + ((o.d2 ?? o.d ?? 0) - (o.d ?? 0)) * e) * m;
      const lift = 0.45 + ((o.h ?? 2) - 0.45) * smooth(Math.min(t * 5, (1 - t) * 8, 1)) ;
      pts.push([r.x[i] + r.rx[i] * d, r.y0[i] + (r.y[i] - r.y0[i]) * 0.6 + d * r.bank[i] + lift + (o.arc ?? 0) * Math.sin(Math.PI * t), r.z[i] + r.rz[i] * d]);
    }
    T.rails.push({ pts, n: pts.length, kind: o.kind ?? 'pipe', lap: o.lap ?? 0, s0: progress(T, r, a, 0), i0: a, rib: T.ribs.indexOf(r) });
  }
  // start grid: two staggered files each side of the middle, 24 deep in fours
  T.grid = []; const back = src.open ? 60 : T.len - 5;
  for (let k = 0; k < 24; k++) {
    const row = k >> 2, col = k & 3, s = back - row * 5.2 - col * 0.9, i = Math.floor(s / main.ds) % main.n, d = (col - 1.5) * 4.1;
    T.grid.push({ x: main.x[i] + main.rx[i] * d, z: main.z[i] + main.rz[i] * d, y: height(T, main, i, 0, d), h: Math.atan2(main.tz[i], main.tx[i]), s: s - (src.open ? 0 : T.len), i });
  }
  return T;
}

export function progress(T, r, i, f) {
  const s = (i + f) * r.ds;
  if (!r.branch) return s;
  return r.s0 + (r.s1 - r.s0) * Math.min(1, s / r.len);
}

// road height at sample i+f, d metres right of the middle, lap-gated ramps aside
export function height(T, r, i, f, d, lap = 99) {
  const j = r.wrap(i + 1), y = r.y[i] + (r.y[j] - r.y[i]) * f, b = r.bank[i] + (r.bank[j] - r.bank[i]) * f;
  let h = y + Math.max(-r.half[i], Math.min(r.half[i], d)) * b;
  if (r.bowl[i] > 0 || r.bowl[j] > 0) { const q = Math.max(0, Math.min(1.1, Math.abs(d) / (r.half[i] + r.sh[i])) - 0.3) / 0.7; h += (r.bowl[i] + (r.bowl[j] - r.bowl[i]) * f) * q * q; }
  const id = r.branch ?? 0;
  for (const p of T.ramps) if (p.rib === id && lap >= p.lap && i >= p.i0 && i < p.i1 && d > p.d0 && d < p.d1) { const t = (i + f - p.i0) / (p.i1 - p.i0); h += p.h * t * t * (1.6 - 0.6 * t); }
  return h;
}

// where (x,z) falls on ribbon r near sample `hint` → [i, frac, d]
const _p = [0, 0, 0];
export function project(r, x, z, hint, reach = 14) {
  let best = 1e18, bi = hint;
  const lo = hint < 0 ? 0 : hint - reach, hi = hint < 0 ? r.n - 1 : hint + reach;
  for (let k = lo; k <= hi; k++) {
    const i = r.wrap(k), dx = x - r.x[i], dz = z - r.z[i], q = dx * dx + dz * dz;
    if (q < best) { best = q; bi = i; }
  }
  let a = (x - r.x[bi]) * r.tx[bi] + (z - r.z[bi]) * r.tz[bi];
  if (a < 0 && (r.closed || bi > 0)) { bi = r.wrap(bi - 1); a += r.ds; }
  const f = Math.max(0, Math.min(1, a / r.ds)), j = r.wrap(bi + 1);
  const cx = r.x[bi] + (r.x[j] - r.x[bi]) * f, cz = r.z[bi] + (r.z[j] - r.z[bi]) * f;
  const rx = r.rx[bi] + (r.rx[j] - r.rx[bi]) * f, rz = r.rz[bi] + (r.rz[j] - r.rz[bi]) * f;
  _p[0] = bi; _p[1] = f; _p[2] = (x - cx) * rx + (z - cz) * rz;
  // past the open end of a branch: say how far past, so it isn't "on" it
  _p[3] = !r.closed && ((bi === 0 && a < -1) || (bi >= r.n - 1 && a > 1)) ? 1 : 0;
  return _p;
}
// how much the road leans at d, metres per metre, + = higher on the right
export const lean = (r, i, d) => { const l = r.half[i] + r.sh[i], q = Math.max(0, Math.abs(d) / l - 0.3) / 0.7; return (Math.abs(d) < r.half[i] ? r.bank[i] : 0) + Math.sign(d) * 2 * r.bowl[i] * q / (0.7 * l); };
// a falling weight: metres off the road at time t. Up, a shiver, SLAM, a rest.
export const stompY = (p, t) => { const u = ((t + p.phase) % p.period) / p.period; return u < 0.5 ? 9 : u < 0.57 ? 9 - 9 * ((u - 0.5) / 0.07) ** 2 : u < 0.72 ? 0 : 9 * smooth((u - 0.72) / 0.28); };
export const waveY = (x, z, t) => 0.32 * Math.sin(x * 0.16 + t * 1.5) + 0.24 * Math.sin(z * 0.21 - t * 1.9);
