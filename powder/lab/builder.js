// Builds the set pieces off the main thread: the mesh from the field, and the
// light on it and on the ground round it — how much sun reaches each point and
// how much sky it can see, both asked of the same field. For the
// canyon this is the streaming worker: one stretch at a time, ahead of the race.
import { BOX, COURSE, base, solid, canyon, meshPieces, normal, sunlit, open, rockiness } from './field.js?v=4';
import * as parts from './parts.js?v=3';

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
  const rock = canyon.mesh(n, cell * 3.4, cell * 2.5), w = parts.mesh(n), nor = canyon.normals(rock.pos, rock.idx, rock.skirt), o = {}, s = {}, up = { x: 0, y: 1, z: 0 };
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
  const a = sorted(rock.pos, rock.idx, 40), b = sorted(w.pos, w.idx, 80);
  return { n, leg, loop, pos: rock.pos, nor, info: info(rock.pos, nor, rock.local, true), idx: a.idx, bins: a.bins, light, W, D, beam,
    w: { pos: w.pos, nor: w.nor, col: w.col, uv: w.uv, idx: b.idx, bins: b.bins, info: info(w.pos, w.nor, w.kind) }, ms: Date.now() - t0 };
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
    try { w = new Worker(new URL(`./builder.js?v=5&course=${COURSE}`, import.meta.url), { type: 'module' }); } catch { return here(); }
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
        const w = new Worker(new URL(`./builder.js?v=5&course=${COURSE}`, import.meta.url), { type: 'module' }); h = { w, q: null }; this.hands.push(h);
        w.onmessage = e => this._finish(h.q, e.data, h);
        // no workers here: what was asked for is made on this side instead
        w.onerror = e => { e.preventDefault?.(); this.alone = true; for (const a of this.hands) { a.w.terminate(); if (a.q) { this.busy.delete(a.q.k); this.queue.unshift(a.q); a.q = null; } } this.hands.length = 0; this._next(); };
      } catch { this.alone = true; return this._next(); }
    }
    if (!h) return; h.q = this.queue.shift(); this.busy.set(h.q.k, h.q); h.w.postMessage({ job: h.q.o }); this._next();
  }
}
