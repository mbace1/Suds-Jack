// A track is RIBBONS: one main spline (closed, or open for the Long Haul) and
// some branches. You are on the road if you are inside ANY open ribbon, so
// where a branch leaves the main road it opens the wall by itself.
//
// Authoring is in control-point numbers ("from 3.5 to 5"), never in metres, so
// moving a corner moves everything that belongs to it.
// Plain numbers only here: the rules and the drawing both read the result.

export const STEP = 1.5;                         // metres between samples
export const F = { GAP: 1, WATER: 2, BRIDGE: 4, OPEN_L: 8, OPEN_R: 16, RIDE_L: 32, RIDE_R: 64, GLIDE: 128, TUNNEL: 256 };

const cat = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

function ribbon(def, closed) {
  const P = def.pts, n = P.length, segs = closed ? n : n - 1;
  const at = (i) => closed ? P[((i % n) + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  const val = (p, k, d) => p[3]?.[k] ?? d;
  const w0 = def.width ?? 9;
  // walk it finely, then lay samples at equal steps of ground distance
  const fine = [];
  for (let i = 0; i < segs; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, e = smooth(t);
      fine.push([cat(a[0], b[0], c[0], d[0], t), b[2] + (c[2] - b[2]) * e, cat(a[1], b[1], c[1], d[1], t),
        val(b, 'w', w0) + (val(c, 'w', w0) - val(b, 'w', w0)) * e, i + t]);
    }
  }
  if (!closed) { const l = P[n - 1]; fine.push([l[0], l[2], l[1], val(l, 'w', w0), n - 1]); } else fine.push([...fine[0].slice(0, 4), n]);
  const acc = [0];
  for (let i = 1; i < fine.length; i++) acc.push(acc[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][2] - fine[i - 1][2]));
  const len = acc[acc.length - 1], N = Math.max(4, Math.round(len / STEP)), ds = len / N, M = closed ? N : N + 1;
  const f = () => new Float64Array(M);
  const r = { closed, n: M, ds, len, x: f(), y: f(), z: f(), u: f(), half: f(), sh: f(), tx: f(), tz: f(), rx: f(), rz: f(), bank: f(), curv: f(), line: f(), flags: new Uint16Array(M), theme: new Uint8Array(M), lapOpen: def.lap ?? 0, id: def.id ?? 'main' };
  for (let i = 0, k = 0; i < M; i++) {
    const s = i * ds; while (k < acc.length - 2 && acc[k + 1] < s) k++;
    const t = (s - acc[k]) / ((acc[k + 1] - acc[k]) || 1), A = fine[k], B = fine[k + 1];
    const q = (j) => A[j] + (B[j] - A[j]) * t;
    r.x[i] = q(0); r.y[i] = q(1); r.z[i] = q(2); r.half[i] = q(3); r.u[i] = q(4); r.sh[i] = def.shoulder ?? 2.5;
  }
  const w = (i) => closed ? (i + M) % M : Math.max(0, Math.min(M - 1, i));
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

export function buildTrack(src, mirror = false) {
  const m = mirror ? -1 : 1;
  const flip = (def) => !mirror ? def : {
    ...def, pts: def.pts.map((p) => [-p[0], ...p.slice(1)]),
    flags: Object.fromEntries(Object.entries(def.flags ?? {}).map(([k, v]) => [k.replace(/_([LR])$/, (_, s) => s === 'L' ? '_R' : '_L'), v])),
  };
  const T = { id: src.id, closed: !src.open, laps: src.laps ?? 3, def: src, mirror, theme: src.theme ?? 0, ribs: [], rails: [], pads: [], ramps: [], boxes: [], bolts: [], vents: [], swings: [], movers: [], gates: [] };
  const main = ribbon(flip(src), !src.open); T.ribs.push(main); T.main = main; T.len = main.len;
  for (const b of src.branches ?? []) {
    const r = ribbon(flip({ theme: src.theme, ...b }), false);
    r.i0 = main.at(b.from); r.i1 = main.at(b.to); r.branch = T.ribs.length; r.kind = b.kind ?? 'road';
    r.s0 = r.i0 * main.ds; r.s1 = r.i1 * main.ds; if (r.s1 < r.s0) r.s1 += T.len;
    r.flags.forEach((_, i) => { if (b.bridge) r.flags[i] |= F.BRIDGE; });
    T.ribs.push(r);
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
  for (const o of src.vents ?? []) T.vents.push({ ...put(o), period: o.period ?? 4, phase: o.phase ?? 0 });
  for (const o of src.swings ?? []) T.swings.push({ ...put(o), amp: o.amp ?? 6, period: o.period ?? 4.5 });
  for (const o of src.movers ?? []) T.movers.push({ i0: main.at(o.u) * main.ds, d: o.d * m, v: o.v, kind: o.kind ?? 'truck' });
  for (const o of src.gates ?? []) T.gates.push({ s: main.at(o.u) * main.ds, keep: o.keep });
  for (const o of src.rails ?? []) {
    const r = rib(o), a = r.at(o.from), b = r.at(o.to), pts = [], n = b - a;
    for (let k = 0; k <= n; k++) {
      const i = a + k, t = k / n, e = smooth(t), d = ((o.d ?? 0) + ((o.d2 ?? o.d ?? 0) - (o.d ?? 0)) * e) * m;
      const lift = 0.45 + ((o.h ?? 2) - 0.45) * smooth(Math.min(t * 5, (1 - t) * 8, 1)) ;
      pts.push([r.x[i] + r.rx[i] * d, r.y[i] + d * r.bank[i] + lift + (o.arc ?? 0) * Math.sin(Math.PI * t), r.z[i] + r.rz[i] * d]);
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
export const waveY = (x, z, t) => 0.32 * Math.sin(x * 0.16 + t * 1.5) + 0.24 * Math.sin(z * 0.21 - t * 1.9);
