// The snow the board has moved, ten centimetres at a time. Pure: the numbers
// here, the upload in snowfield.js.
//
// A window of 51 m that travels with the rider, addressed round and round
// (x mod N), so moving it costs only the rows that come into view. What is
// stored is metres: below zero is dug, above is thrown up.
export const N = 512, CELL = 0.1;
const wrap = i => ((i % N) + N) % N;
function lump(i, j) { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); }
const soft = (i, j) => { const a = Math.floor(i / 3), b = Math.floor(j / 3), u = i / 3 - a, v = j / 3 - b;
  return (lump(a, b) * (1 - u) + lump(a + 1, b) * u) * (1 - v) + (lump(a, b + 1) * (1 - u) + lump(a + 1, b + 1) * u) * v; };
const ramp = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

export class Deform {
  constructor() { this.d = new Float32Array(N * N); this.cx = 0; this.cz = 0; this.dirty = []; this.all = true; }
  clear() { this.d.fill(0); this.all = true; this.dirty = []; }
  at(x, z) {
    const fx = x / CELL - 0.5, fz = z / CELL - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const g = (a, b) => this.d[wrap(b) * N + wrap(a)];
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
  }
  // keep the window on the rider; whatever row comes round again comes back clean
  follow(x, z) {
    const cx = Math.round(x / CELL), cz = Math.round(z / CELL), h = N / 2;
    if (Math.abs(cx - this.cx) >= N || Math.abs(cz - this.cz) >= N) { this.cx = cx; this.cz = cz; this.clear(); return; }
    for (; this.cx !== cx;) { const s = Math.sign(cx - this.cx); this.cx += s; const i = wrap(this.cx + (s > 0 ? h - 1 : -h)); for (let j = 0; j < N; j++) this.d[j * N + i] = 0; this.dirty.push([i, 0, 1, N]); }
    for (; this.cz !== cz;) { const s = Math.sign(cz - this.cz); this.cz += s; const j = wrap(this.cz + (s > 0 ? h - 1 : -h)); this.d.fill(0, j * N, j * N + N); this.dirty.push([0, j, N, 1]); }
  }
  _box(x0, z0, x1, z1, fn) {
    const i0 = Math.floor(x0 / CELL), i1 = Math.ceil(x1 / CELL), j0 = Math.floor(z0 / CELL), j1 = Math.ceil(z1 / CELL);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const o = wrap(j) * N + wrap(i), v = this.d[o], n = fn((i + 0.5) * CELL, (j + 0.5) * CELL, v, i, j);
      if (n !== v) this.d[o] = n;
    }
    // split where it crosses the seam
    const cut = (a, b) => { const w = wrap(a), n = b - a + 1; return w + n <= N ? [[w, n]] : [[w, N - w], [0, w + n - N]]; };
    for (const [j, h] of cut(j0, j1)) for (const [i, w] of cut(i0, i1)) this.dirty.push([i, j, w, h]);
  }
  // the board went from a to b: half-width w, dug to `deep`, thrown to one side
  // (-1 left .. +1 right of the way it is going; 0 both) as high as `bank`
  sweep(ax, az, bx, bz, w, deep, bank, side) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, l = Math.sqrt(l2);
    if (l < 1e-4) return;
    const rx = -dz / l, rz = dx / l, m = w + 0.85;
    this._box(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, (x, z, v, i, j) => {
      const raw = ((x - ax) * dx + (z - az) * dz) / l2, k = Math.max(0, Math.min(1, raw));
      const qx = x - ax - dx * k, qz = z - az - dz * k, u = qx * rx + qz * rz, r = Math.hypot(qx, qz);
      const dig = -deep * (1 - ramp(w * 0.55, w + 0.13, r));
      if (dig < -0.004 && dig < v) return dig;
      // the bank belongs to the length of the cut, not to its round ends, or every
      // step leaves a crescent and the bank comes out ribbed
      if (v < -0.01 || raw < 0 || raw > 1) return v;
      const e = (r - w - 0.3) / 0.19, half = 0.5 + 0.5 * Math.max(-1, Math.min(1, side * Math.sign(u) || 0));
      const up = bank * Math.exp(-e * e) * (0.25 + half * 0.75) * (0.5 + 0.6 * soft(i, j) + 0.5 * soft(i * 0.31 + 40, j * 0.31) + 0.16 * lump(i, j));
      return up > v ? up : v;
    });
  }
  // a landing: wide, shallow, with a rim
  punch(x, z, r, deep) {
    this._box(x - r * 2, z - r * 2, x + r * 2, z + r * 2, (px, pz, v, i, j) => {
      const d = Math.hypot(px - x, pz - z) / r, dig = -deep * (1 - ramp(0.35, 1, d));
      if (dig < -0.004) return Math.min(v, dig);
      const e = (d - 1.25) / 0.25; return Math.max(v, deep * 0.6 * Math.exp(-e * e) * (0.4 + soft(i, j)));
    });
  }
}
