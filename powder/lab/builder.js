// Builds the set pieces off the main thread: the mesh from the field, and the
// light on it and on the ground round it — how much sun reaches each point and
// how much sky it can see, both asked of the same field. For the
// canyon this is the streaming worker: one stretch at a time, ahead of the race.
import { BOX, COURSE, base, solid, canyon, meshPieces, normal, sunlit, open, rockiness } from './field.js?v=5';
import * as parts from './parts.js?v=4';

const CANYON = COURSE === 'canyon';
export const LIGHT = CANYON ? { x0: -72, z0: -320, w: 144, d: 640, cell: 1.6 } : { x0: -78, z0: -262, w: 132, d: 262, cell: 0.8 };

/** The sun's rays through the air (air.js): one number for each spot on the level `plane`. */
export const BEAM = { x0: -112, w: 224, d: 640, cell: 2, plane: 12 };
/** Down one ray of sun from above everything: the height of the first thing it meets, or the bottom. */
function lastIn(x, z, s) {
  let Y = 121; const ax = s.x / s.y, az = s.z / s.y, slow = s.y * 0.92;
  while (Y > -5) { const d = solid(x + ax * (Y - BEAM.plane), Y, z + az * (Y - BEAM.plane)); if (d < 0.15) return Y; Y -= Math.max(0.35, Math.min(14, d) * slow); }
  return -6;
}

/**
 * Light that has bounced once: what the sunlit sand and rock round a point send
 * on to it, and in what colour. Asked at probes every 8 to 10 metres, sixteen
 * looks each, kept as six directions; everything between is read off those.
 */
export const GI = { cell: 4, w: 36, d: 160, top: 0.5 };
const GX = 16, GZ = 65, GY = [1.2, 4.5, 10, 19, 32, 50], LOOK = Array.from({ length: 16 }, (_, i) => { const y = 1 - (i + 0.5) / 8, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a)]; });
const STONE = [[0.52, 0.22, 0.14], [0.46, 0.33, 0.48], [0.10, 0.085, 0.13]];
function bounce(n, beam, bw, bd) {
  const P = new Float32Array(GX * GY.length * GZ * 18), ok = new Uint8Array(GX * GY.length * GZ), z0 = -320 - canyon.PERIOD * n, s = {};
  const sunny = (x, y, z) => { canyon.sunDir(z, s); const k = (y - BEAM.plane) / s.y, i = Math.floor((x - s.x * k - BEAM.x0) / BEAM.cell), j = Math.floor((z - s.z * k - z0) / BEAM.cell); if (i < 0 || i >= bw) return 0; if (j < 0 || j >= bd) return sunIn(x, y, z, s) > 0.5 ? 1 : 0; return y > beam[j * bw + i] / 255 * 128 - 6 ? 1 : 0; };
  for (let c = 0; c < GZ; c++) for (let b = 0; b < GY.length; b++) for (let a = 0; a < GX; a++) {
    const x = -60 + a * 8, z = z0 + c * 10, q = (c * GY.length + b) * GX + a, y = GY[b] + base(x, z); if (solid(x, y, z) < 0.3) continue; ok[q] = 1;
    for (const [dx, dy, dz] of LOOK) {
      let t = 0.5, d = 1; while (t < 46 && (d = solid(x + dx * t, y + dy * t, z + dz * t)) > 0.2) t += Math.max(0.6, d * 0.95); if (d > 0.2) continue;
      t -= 0.5; const X = x + dx * t, Y = y + dy * t, Z = z + dz * t, sun = sunny(X, Y, Z);
      const m = solid(X, Y, Z), nx = solid(X + 0.5, Y, Z) - m, ny = solid(X, Y + 0.5, Z) - m, nz = solid(X, Y, Z + 0.5) - m, l = Math.hypot(nx, ny, nz) || 1;
      // what the sun does to it, and what the open sky does in its shade
      const ndl = sun * Math.max(0, (nx * s.x + ny * s.y + nz * s.z) / l) + 0.13 + 0.07 * ny / l;
      const sand = Y - base(X, Z) < 0.9 || ny / l > 0.7, T = canyon.toneAt(Z), lo = Math.max(0, Math.min(1, Math.floor(T))), f = Math.min(1, Math.max(0, T - lo));
      for (let k = 0; k < 3; k++) { const L = (sand ? [0.64, 0.615, 0.60][k] : STONE[lo][k] * (1 - f) + STONE[lo + 1][k] * f) * ndl * 0.25; P[q * 18 + k] += L * Math.max(dx, 0); P[q * 18 + 3 + k] += L * Math.max(-dx, 0); P[q * 18 + 6 + k] += L * Math.max(dy, 0); P[q * 18 + 9 + k] += L * Math.max(-dy, 0); P[q * 18 + 12 + k] += L * Math.max(dz, 0); P[q * 18 + 15 + k] += L * Math.max(-dz, 0); }
    }
  }
  const cl = (v, m) => Math.max(0, Math.min(m, v)), out = [0, 0, 0];
  return (x, y, z, nx, ny, nz) => {
    const u = cl((x + 60) / 8, GX - 1.001), w = cl((z - z0) / 10, GZ - 1.001), h = y - base(x, z); let b = 0; while (b < GY.length - 2 && h > GY[b + 1]) b++; const v = cl((h - GY[b]) / (GY[b + 1] - GY[b]), 1), i = Math.floor(u), j = Math.floor(w), fu = u - i, fw = w - j; let W = 1e-5; out[0] = out[1] = out[2] = 0;
    for (let e = 0; e < 8; e++) { const g = ((e & 1 ? fu : 1 - fu) + 0.02) * ((e & 2 ? v : 1 - v) + 0.02) * ((e & 4 ? fw : 1 - fw) + 0.02), q = ((j + (e >> 2)) * GY.length + b + (e >> 1 & 1)) * GX + i + (e & 1); if (!ok[q]) continue; W += g; const X = q * 18 + (nx > 0 ? 0 : 3), Y = q * 18 + (ny > 0 ? 6 : 9), Z = q * 18 + (nz > 0 ? 12 : 15); for (let k = 0; k < 3; k++) out[k] += g * (P[X + k] * nx * nx + P[Y + k] * ny * ny + P[Z + k] * nz * nz); }
    for (let k = 0; k < 3; k++) out[k] = Math.min(255, out[k] / W / GI.top * 255); return out;
  };
}

/** Toward the sun until the ray is clear of the towers. Long steps far out: a wall's edge is soft by then. */
function sunIn(x, y, z, s) {
  let t = 0.8, v = 1;
  while (t < 520) {
    const Y = y + s.y * t; if (Y > 175) break;
    const d = solid(x + s.x * t, Y, z + s.z * t);
    v = Math.min(v, 0.5 + d / (0.035 * t + 0.5)); if (v <= 0) return 0;
    t += Math.max(0.7 + t * 0.02, Math.min(16, d * 0.95));
  }
  return v;
}
/** The triangles sorted into lengths of `len` metres, so what is behind a bend is not drawn: { idx, bins: [start, count, middle, reach] }. */
function sorted(P, I, len) {
  const m = new Map(); for (let i = 0; i < I.length; i += 3) { const k = Math.floor(P[I[i] * 3 + 2] / len); let a = m.get(k); if (!a) m.set(k, a = []); a.push(I[i], I[i + 1], I[i + 2]); }
  const idx = new Uint32Array(I.length), bins = []; let o = 0;
  for (const a of m.values()) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of a) for (let c = 0; c < 3; c++) { const v = P[q * 3 + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    idx.set(a, o); bins.push([o, a.length, lo.map((v, c) => (v + hi[c]) / 2), Math.hypot(...hi.map((v, c) => v - lo[c])) / 2]); o += a.length;
  }
  return { idx, bins };
}
/**
 * Stretch n of a leg: its rock, what is built in it, and the light on both.
 * aInfo: sun, sky, height in the beds, stone. Every point is lit for the hour at
 * which a racer gets there, so nothing has to be lit twice and no shade jumps.
 */
export function buildTile({ leg, loop, n, cell }) {
  const t0 = Date.now(); canyon.set(leg, loop);
  const rock = canyon.mesh(n, cell * 2.6, cell * 2.5), w = parts.mesh(n), nor = canyon.normals(rock.pos, rock.idx, rock.skirt), o = {}, s = {}, up = { x: 0, y: 1, z: 0 };
  const info = (P, N, third, fourth) => {
    const c = P.length / 3, a = new Float32Array(c * 4);
    for (let i = 0; i < c; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = o.x = N[i * 3], ny = o.y = N[i * 3 + 1], nz = o.z = N[i * 3 + 2]; canyon.sunDir(z, s);
      a[i * 4] = nx * s.x + ny * s.y + nz * s.z > -0.05 ? sunIn(x + nx * 0.4, y + ny * 0.4, z + nz * 0.4, s) : 0;
      a[i * 4 + 1] = open(x + nx * 0.1, y + ny * 0.1, z + nz * 0.1, o); a[i * 4 + 2] = third[i]; a[i * 4 + 3] = fourth ? canyon.toneAt(z) : 0;
    }
    return a;
  };
  const W = Math.round(LIGHT.w / LIGHT.cell), D = Math.round(LIGHT.d / LIGHT.cell), light = new Uint8Array(W * D * 4);
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const x = LIGHT.x0 + (i + 0.5) * LIGHT.cell, z = -320 - canyon.PERIOD * n + (j + 0.5) * LIGHT.cell, q = (j * W + i) * 4, y = base(x, z); canyon.sunDir(z, s);
    light[q] = light[q + 2] = 255 * sunIn(x, y + 0.2, z, s); light[q + 1] = 255 * open(x, y + 0.12, z, up); light[q + 3] = 255;
  }
  const bw = BEAM.w / BEAM.cell, bd = BEAM.d / BEAM.cell, beam = new Uint8Array(bw * bd);
  for (let j = 0; j < bd; j++) { const z = -320 - canyon.PERIOD * n + (j + 0.5) * BEAM.cell; canyon.sunDir(z, s); for (let i = 0; i < bw; i++) beam[j * bw + i] = Math.max(0, Math.min(255, Math.round((lastIn(BEAM.x0 + (i + 0.5) * BEAM.cell, z, s) + 6) / 128 * 255))); }
  const gi = bounce(n, beam, bw, bd), glow = (P, N) => { const c = P.length / 3, a = new Uint8Array(c * 4); for (let i = 0; i < c; i++) { const k = i * 3; a.set(gi(P[k] + N[k] * 1.5, P[k + 1] + N[k + 1] * 1.5, P[k + 2] + N[k + 2] * 1.5, N[k], N[k + 1], N[k + 2]), i * 4); } return a; }, floor = new Uint8Array(GI.w * GI.d * 4);
  for (let j = 0; j < GI.d; j++) for (let i = 0; i < GI.w; i++) { const x = LIGHT.x0 + (i + 0.5) * GI.cell, z = -320 - canyon.PERIOD * n + (j + 0.5) * GI.cell; floor.set(gi(x, base(x, z) + 1, z, 0, 1, 0), (j * GI.w + i) * 4); }
  const a = sorted(rock.pos, rock.idx, 40), b = sorted(w.pos, w.idx, 80);
  return { n, leg, loop, pos: rock.pos, nor, info: info(rock.pos, nor, rock.local, true), idx: a.idx, bins: a.bins, light, W, D, beam, floor, glow: glow(rock.pos, nor),
    w: { glow: glow(w.pos, w.nor), pos: w.pos, nor: w.nor, col: w.col, uv: w.uv, idx: b.idx, bins: b.bins, info: info(w.pos, w.nor, w.kind) }, ms: Date.now() - t0 };
}

export function build(cell, sun) {
  const t0 = Date.now();
  const m = meshPieces(cell);
  const n = m.local.length, nor = new Float32Array(n * 3), info = new Float32Array(n * 4), o = {};
  for (let i = 0; i < n; i++) {
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
    normal(x, y, z, o, 0.18);
    nor[i * 3] = o.x; nor[i * 3 + 1] = o.y; nor[i * 3 + 2] = o.z;
    const ndl = o.x * sun.x + o.y * sun.y + o.z * sun.z;
    info[i * 4] = info[i * 4 + 3] = ndl > -0.05 ? sunlit(x + o.x * 0.15, y + o.y * 0.15, z + o.z * 0.15, sun) : 0;
    info[i * 4 + 1] = open(x, y, z, o);
    info[i * 4 + 2] = rockiness(x, m.local[i], z);
  }
  const W = Math.round(LIGHT.w / LIGHT.cell), D = Math.round(LIGHT.d / LIGHT.cell);
  const light = new Uint8Array(W * D * 4), up = { x: 0, y: 1, z: 0 };
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const x = LIGHT.x0 + (i + 0.5) * LIGHT.cell, z = LIGHT.z0 + (j + 0.5) * LIGHT.cell, y = base(x, z) + 0.12, q = (j * W + i) * 4;
    // outside the pieces' box the field is plain dune, which the ground mesh
    // already shades for itself
    light[q] = light[q + 2] = 255 * sunlit(x, y, z, sun);
    light[q + 1] = x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1 ? 255 * open(x, y, z, up) : 255;
    light[q + 3] = 255;
  }
  return { pos: m.pos, idx: m.idx, nor, info, light, W, D, ms: Date.now() - t0 };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const r = e.data.job ? buildTile(e.data.job) : build(e.data.cell, e.data.sun), all = o => Object.values(o).filter(v => v?.buffer).map(v => v.buffer);
    self.postMessage(r, [...all(r), ...(r.w ? all(r.w) : [])]);
  };
}

/** Off the main thread where the browser lets us, on it where it does not. */
export function buildAsync(cell, sun) {
  return new Promise(res => {
    const here = () => setTimeout(() => res({ ...build(cell, sun), worker: false }), 30);
    let w;
    try { w = new Worker(new URL(`./builder.js?v=7&course=${COURSE}`, import.meta.url), { type: 'module' }); } catch { return here(); }
    w.onmessage = e => { res({ ...e.data, worker: true }); w.terminate(); };
    w.onerror = e => { e.preventDefault?.(); w.terminate(); here(); };
    w.postMessage({ cell, sun });
  });
}

/**
 * The stretches of the canyon, made before you reach them. Two hands: at the
 * start the hub and what lies beyond it are wanted at once.
 */
export class Stream {
  constructor(cell) { this.cell = cell; this.done = new Map(); this.hands = []; this.queue = []; this.busy = new Map(); this.alone = false; }
  key(o) { return `${o.loop ? 'x' : o.leg}:${o.n}`; }
  has(o) { return this.done.get(this.key(o)); }
  /** Promise of stretch n of a leg. now: before whatever else is waiting. */
  want(leg, loop, n, now = false) {
    const o = { leg, loop, n, cell: this.cell }, k = this.key(o), d = this.done.get(k); if (d) { this.done.delete(k); this.done.set(k, d); return Promise.resolve(d); }
    const b = this.busy.get(k) || this.queue.find(q => q.k === k); if (b) { if (now && this.queue.includes(b)) { this.queue.splice(this.queue.indexOf(b), 1); this.queue.unshift(b); } return b.p; }
    const q = { o, k }; q.p = new Promise(r => { q.res = r; }); if (now) this.queue.unshift(q); else this.queue.push(q); this._next(); return q.p;
  }
  _finish(q, r, h) { this.busy.delete(q.k); if (h) h.q = null; this.done.set(q.k, r); while (this.done.size > 14) this.done.delete(this.done.keys().next().value); q.res(r); this._next(); }
  _next() {
    if (!this.queue.length) return;
    if (this.alone) { if (this.busy.size) return; const q = this.queue.shift(); this.busy.set(q.k, q); setTimeout(() => { const was = { ...canyon.at }, r = buildTile(q.o); canyon.set(was.leg, was.loop); this._finish(q, r); }, 20); return; }
    let h = this.hands.find(h => !h.q);
    if (!h && this.hands.length < 2) {
      try {
        const w = new Worker(new URL(`./builder.js?v=7&course=${COURSE}`, import.meta.url), { type: 'module' }); h = { w, q: null }; this.hands.push(h);
        w.onmessage = e => this._finish(h.q, e.data, h);
        // no workers here: what was asked for is made on this side instead
        w.onerror = e => { e.preventDefault?.(); this.alone = true; for (const a of this.hands) { a.w.terminate(); if (a.q) { this.busy.delete(a.q.k); this.queue.unshift(a.q); a.q = null; } } this.hands.length = 0; this._next(); };
      } catch { this.alone = true; return this._next(); }
    }
    if (!h) return; h.q = this.queue.shift(); this.busy.set(h.q.k, h.q); h.w.postMessage({ job: h.q.o }); this._next();
  }
}
