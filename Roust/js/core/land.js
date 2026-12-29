// The shape of the ground. The rules are played flat: y is always height above the ground, and
// drawing bends the world over this. So every land is fair, and a new one is one function.
const SIZE = 193, CELL = 1, HALF = 96, TAU = Math.PI * 2; // the grid repeats as a mirror, so land never ends
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const noise = s => { const h = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7 + s * 0.0173) * 43758.5453; return v - Math.floor(v); }; return (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = step(0, 1, x - i), v = step(0, 1, z - j); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); }; };
// Smooth union: hills melt into each other instead of crossing.
const smax = (a, b, k) => { const h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return mix(b, a, h) + k * h * (1 - h); };
// Each gets c = { x, z, r (distance), R (arena), n (noise), a (a random turn), q (a random 0..1) }.
export const LANDS = {
  flat: { style: 'box', cover: 0, motes: 0, form: 3 },
  dunes: { style: 'rock', cover: 0, motes: 1, form: 0, h: c => { const u = c.x * Math.cos(c.a) + c.z * Math.sin(c.a), w = c.n(c.x / 17, c.z / 17) * 5, d = (1 - Math.abs(Math.sin(u * (0.11 + c.q * 0.05) + w * 0.5))) ** 1.6; return d * mix(2.8, 11, step(c.R, c.R + 40, c.r)); } },
  hills: { style: 'stump', cover: 0.42, motes: 2, form: 4, h: c => (c.n(c.x / 13, c.z / 13) * 3 + c.n(c.x / 6, c.z / 6) * 0.5) + step(c.R, c.R + 45, c.r) * c.n(c.x / 24 + 9, c.z / 24) * 19 },
  crater: { style: 'rock', cover: 0, motes: 3, form: 1, h: c => c.r < c.R + 9 ? 5.5 * (c.r / c.R) ** 2 + step(c.R, c.R + 9, c.r) * c.n(c.x / 7, c.z / 7) * 9 : mix(5.5 * ((c.R + 9) / c.R) ** 2 + c.n(c.x / 7, c.z / 7) * 9, c.n(c.x / 14, c.z / 14) * 5, step(c.R + 9, c.R + 34, c.r)) },
  summit: { style: 'ruin', cover: 0.22, motes: 4, form: 3, h: c => { const own = -3 * (c.r / c.R) ** 2 - Math.max(0, c.r - c.R) * 1.7, far = step(c.R + 14, c.R + 40, c.r) * c.n(c.x / 11, c.z / 11) ** 3 * 62 - 44; return smax(own, far, 6); } },
  canyon: { style: 'rock', cover: 0, motes: 1, form: 1, h: c => { const u = c.x * Math.cos(c.a) + c.z * Math.sin(c.a), v = c.z * Math.cos(c.a) - c.x * Math.sin(c.a) + Math.sin(u * 0.07 + c.q * 6) * 5, d = Math.abs(v) + c.n(c.x / 6, c.z / 6) * 3; return step(7, 13, d) * 3.2 + step(c.R, c.R + 6, c.r) * step(9, 17, d) * 15 + step(c.R + 8, c.R + 12, d) * 9 + c.n(c.x / 9, c.z / 9) * 0.7; } },
  terraces: { style: 'crystal', cover: 0, motes: 5, form: 2, h: c => { const v = c.n(c.x / 15, c.z / 15) * 4.6 + step(c.R, c.R + 45, c.r) * c.n(c.x / 20 + 5, c.z / 20) * 17, k = Math.floor(v / 1.25); return (k + step(0.3, 0.7, v / 1.25 - k)) * 1.25; } },
  sea: { style: 'crystal', cover: 0, motes: 5, form: 0, h: c => step(0.55, 0.9, c.n(c.x / 9, c.z / 9)) * 1.7 + step(c.R + 6, c.R + 30, c.r) * step(0.6, 0.85, c.n(c.x / 17 + 3, c.z / 17)) * 24 },
  // The wide one, only ever reached through a seed.
  meadow: { style: 'stump', cover: 1.1, motes: 2, form: 4, h: c => smax(smax(c.n(c.x / 26, c.z / 26) * 13, c.n(c.x / 15 + 7, c.z / 15) * 7, 5), c.n(c.x / 40, c.z / 40 + 4) * 16 - 2, 6) },
  clouds: { style: 'rock', cover: 0, motes: 0, form: 3, h: c => { const b = (x, z) => 1 - Math.abs(c.n(x, z) * 2 - 1); return b(c.x / 15, c.z / 15) ** 0.7 * 9 + b(c.x / 6 + 4, c.z / 6) * 2.6 + c.n(c.x / 34, c.z / 34) * 9; } },
  // The back of something enormous: tail behind (+z), shoulders, then a neck ahead. The world is far below.
  giant: { style: 'crystal', cover: 0.3, motes: 2, form: 5, h: c => { const z = c.z, e = Math.hypot(c.x / 16, z / 43), top = 13 * Math.exp(-(((z + 10) / 13) ** 2)) + 5.5 * Math.exp(-(((z - 17) / 9) ** 2)) - 5.5 * (c.x / 16) ** 2 + c.n(c.x / 5, z / 5) * 0.9 - 3 * step(24, 42, z); return mix(top, -46 + c.n(c.x / 20, z / 20) * 5, step(1, 1.5, e)); } },
};
// Lands of the deeper acts, kept after the big moments because the drawing knows the first ones by number.
Object.assign(LANDS, {
  columns: { style: 'rock', cover: 0, motes: 3, form: 2, h: c => { const s = 2.1, j = Math.round(c.z / (s * 0.866)), i = Math.round(c.x / s - (j & 1) * 0.5), X = (i + (j & 1) * 0.5) * s, Z = j * s * 0.866, r = Math.hypot(X, Z), v = c.n(X / 9, Z / 9) * 3.4 + c.n(X / 2 + 7, Z / 2) * 0.9; return Math.round(v / 0.85) * 0.85 + step(c.R + 1, c.R + 26, r) * Math.round(c.n(X / 5 + 3, Z / 5) * 16) * 1.3; } },
  swell: { style: 'crystal', cover: 0, motes: 5, form: 0, h: c => { const u = c.r * 0.34 + c.n(c.x / 12, c.z / 12) * 3 + c.q * 6, w = (0.5 + 0.5 * Math.sin(u)) ** 1.6; return w * mix(2.5, 10, step(c.R, c.R + 40, c.r)) * step(0, 7, c.r); } },
  spires: { style: 'crystal', cover: 0.16, motes: 4, form: 2, h: c => c.n(c.x / 10, c.z / 10) * 2 + step(c.R + 1, c.R + 9, c.r) * c.n(c.x / 3.6, c.z / 3.6) ** 5 * 44 },
  ribs: { style: 'ruin', cover: 0, motes: 3, form: 1, h: c => { const u = c.x * Math.cos(c.a) + c.z * Math.sin(c.a), v = c.z * Math.cos(c.a) - c.x * Math.sin(c.a), k = Math.abs(Math.cos(u * 0.27)) ** 9, side = Math.abs(v); return k * (step(4, 20, side) * 2.1 + step(c.R, c.R + 24, side) * 17) + c.n(c.x / 14, c.z / 14) * 1.1 + step(3, 0, side) * 0.7; } },
  // The top of an island: past the edge there is nothing at all, only sky above and below.
  isles: { style: 'rock', cover: 0.3, motes: 5, form: 3, h: c => { const w = c.n(c.x / 5, c.z / 5) * 3.4 + 0.6, e = c.r - c.R - w; return (c.n(c.x / 10, c.z / 10) * 1.5 + c.n(c.x / 4 + 5, c.z / 4) * 0.3) * step(3, 9, c.r) - step(0, 3.4, e) * 60; } },
  // Paper folded along straight creases.
  folds: { style: 'box', cover: 0, motes: 0, form: 3, h: c => { const u = c.x * Math.cos(c.a) + c.z * Math.sin(c.a), v = c.z * Math.cos(c.a) - c.x * Math.sin(c.a), tri = q => Math.abs(q - 2 * Math.floor(q / 2) - 1), k = mix(1, 5.5, step(c.R, c.R + 34, c.r)); return (tri(u / 8 + tri(v / 11) * 0.8) * 2.3 + tri(v / 15 + c.q) * 1.1) * k; } },
  // Two arms turning round the middle, low where you fight and tall behind.
  spiral: { style: 'crystal', cover: 0.12, motes: 5, form: 3, h: c => { const w = 0.5 + 0.5 * Math.sin(Math.atan2(c.z, c.x) * 2 + c.r * 0.26 + c.a); return step(3, 11, c.r) * (w ** 1.5 * 2.4 + step(c.R, c.R + 30, c.r) * w ** 2.5 * 20); } },
  // A square bowl of low steps, and square towers beyond it.
  steps: { style: 'box', cover: 0, motes: 0, form: 3, h: c => { const u = Math.abs(c.x * Math.cos(c.a) + c.z * Math.sin(c.a)), v = Math.abs(c.z * Math.cos(c.a) - c.x * Math.sin(c.a)), m = Math.max(u, v), f = Math.floor(m / 4.5), i = Math.floor(u / 7), j = Math.floor(v / 7), q = c.n(i * 3.7 + 0.5, j * 5.3 + 0.5); return (f + step(0.72, 1, m / 4.5 - f)) * 0.62 + step(c.R + 2, c.R + 8, c.r) * Math.round(q * 9) * 2.3; } },
});
export const PLACES = ['dunes', 'hills', 'crater', 'summit', 'canyon', 'terraces', 'sea', 'flat', 'columns', 'swell', 'spires', 'ribs', 'isles', 'folds', 'spiral', 'steps'];
export class Land {
  constructor(kind, seed, R) {
    this.kind = kind; this.seed = seed; this.R = R; Object.assign(this, LANDS[kind]); this.flat = !this.h; this.index = Object.keys(LANDS).indexOf(kind); this.grid = null; if (this.flat) return;
    const g = this.grid = new Float32Array(SIZE * SIZE), n = noise(seed), a = seed * 0.37 % TAU, q = seed * 0.713 % 1; for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) { const x = i * CELL - HALF, z = j * CELL - HALF; g[j * SIZE + i] = this.h({ x, z, r: Math.hypot(x, z), R, n, a, q }); }
  }
  at(x, z) {
    if (!this.grid) return 0; const f = v => { v = Math.abs((((v + HALF) % (4 * HALF)) + 4 * HALF) % (4 * HALF)); return (v > 2 * HALF ? 4 * HALF - v : v) / CELL; }, X = f(x), Z = f(z), i = Math.min(SIZE - 2, X | 0), j = Math.min(SIZE - 2, Z | 0), u = X - i, v = Z - j, g = this.grid, o = j * SIZE + i;
    return mix(mix(g[o], g[o + 1], u), mix(g[o + SIZE], g[o + SIZE + 1], u), v);
  }
}
export const FLAT = new Land('flat', 1, 25), GRID = { SIZE, CELL, HALF };
