// fracture.js — how a gel comes apart: a body's shape, broken beforehand into a few rough pieces that fit each other.
//
// v189 (owner, 22 Dec 2026: "it should feel really gelatin physics and ripping into these shapes and real breaks rather
// than random confetti"). A kill used to throw balls and cubes that had nothing to do with the body. Here the body's own
// solid is parted between a few seeds, the border between two of them bent by a noise both share, so a torn face is
// uneven and its neighbour's is its match; each piece is meshed (naive surface nets) with its edges rounded over, as
// jelly breaks. Local space is the body's: unit radius, standing on y = 0, THE SHOT RUNNING ALONG +x (it came in at −x).
//
// Pure JS: no three.js, no DOM. Built once a shape and kept (tear.js).
import { TUNING } from '../tuning.js?v=190';

const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

// the living bodies' own solids (gel.js domeGeometry, cubeGeometry; heroGeometry)
export const SOLIDS = {
  blob: (x, y, z) => { const c = TUNING.blob.domeCut; return smax(Math.hypot(x, y - c, z) - 1, -y, TUNING.blob.domeRound); },
  cube: (x, y, z) => { const h = 0.9, r = 0.24, q = h - r, a = Math.max(Math.abs(x) - q, 0), b = Math.max(Math.abs(y - h) - q, 0), c = Math.max(Math.abs(z) - q, 0);
    return Math.hypot(a, b, c) + Math.min(Math.max(Math.abs(x), Math.abs(y - h), Math.abs(z)) - q, 0) - r; },
  hero: (x, y, z) => Math.hypot(x, y - 1, z) - 1,
};
// where each way of breaking parts: the first tear runs in along the shot, so the near side opens to either side of it
export const BREAKS = [
  [[-0.05, 0.5, 0.5], [0.05, 0.5, -0.5]],
  [[-0.35, 0.45, 0.55], [-0.3, 0.45, -0.55], [0.62, 0.5, 0.05]],
  [[-0.45, 0.5, -0.1], [0.4, 0.5, 0.55], [0.45, 0.45, -0.5]],
  [[-0.5, 0.35, 0.5], [-0.45, 0.35, -0.5], [0.5, 0.35, 0.52], [0.55, 0.35, -0.48], [0.05, 1.15, 0.05]],
];
const wave = (x, y, z, s) => Math.sin(3.1 * x + 1.7 * z + s) * Math.sin(2.7 * y - 2.2 * z + s * 1.7) + 0.5 * Math.sin(6.3 * z + 4.1 * y + s * 2.3) * Math.sin(5.7 * x - 3.9 * y + s);

// → { pieces: [{ pos, nor, cut, idx, box: [x0,y0,z0,x1,y1,z1], vol }], bonds: [[i, j, x, y, z]…] }
// `cut`: 1 on a torn face, 0 on the skin. A bond is a point on the border of two pieces, inside the body
export function fracture(family, way) {
  const { grid: N, rough, round } = TUNING.death.tear, solid = SOLIDS[family], seeds = BREAKS[way].map((s) => [s[0], s[1] * (family === 'cube' ? 1.35 : 1), s[2]]), n = seeds.length;
  const X0 = -1.16, Y0 = -0.12, L = 2.32, d = L / N, M = N + 1, at = (i, j, k) => (i * M + j) * M + k;
  const parts = (x, y, z, out) => { for (let s = 0; s < n; s++) out[s] = Math.hypot(x - seeds[s][0], y - seeds[s][1], z - seeds[s][2]) + rough * wave(x, y, z, s * 2.1 + way); return out; };
  const f = new Float64Array(n), body = new Float32Array(M * M * M), fld = Array.from({ length: n }, () => new Float32Array(M * M * M)), marks = new Map();
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) for (let k = 0; k < M; k++) {
    const x = X0 + i * d, y = Y0 + j * d, z = X0 + k * d, q = at(i, j, k), b = solid(x, y, z);
    body[q] = b; parts(x, y, z, f);
    let a = 0, c = -1;
    for (let s = 1; s < n; s++) if (f[s] < f[a]) a = s;
    for (let s = 0; s < n; s++) if (s !== a && (c < 0 || f[s] < f[c])) c = s;
    for (let s = 0; s < n; s++) fld[s][q] = smax(b, (f[s] - (s === a ? f[c] : f[a])) / 2, round);
    if (b < -0.14 && f[c] - f[a] < d * 0.9) { const key = Math.min(a, c) * n + Math.max(a, c); if (!marks.has(key)) marks.set(key, []); marks.get(key).push([x, y, z]); }
  }
  const pieces = fld.map((F) => mesh(F, body, N, d, X0, Y0));
  const bonds = [];
  for (const [key, pts] of marks) {
    pts.sort((p, q) => p[0] - q[0]);   // from where the shot came in to where it goes out: the order they snap in
    for (const u of n > 3 ? [0.15, 0.85] : [0.08, 0.35, 0.65, 0.92]) bonds.push([Math.floor(key / n), key % n, ...pts[Math.floor(u * (pts.length - 1))]]);
  }
  return { pieces, bonds };
}

// naive surface nets over one piece's field: a point in every cell the surface runs through, a quad over every edge it
// cuts. v190: written for speed (a bitten body is meshed again as each shot lands): only the cells on the surface are
// looked at closely, and nothing is allocated for the rest
let scratch = null;
export function mesh(F, body, N, d, X0, Y0) {
  const M = N + 1, MM = M * M, E = [0, MM, M, M + MM, 1, MM + 1, M + 1, MM + M + 1], T = MM * M;
  if (!scratch || scratch.sign.length < T) scratch = { sign: new Uint8Array(T), cell: new Int32Array(T), v: new Float64Array(8), w: new Float64Array(8) };
  const { sign, cell, v, w: bv } = scratch, pos = [], nor = [], cut = [], idx = [], box = [9, 9, 9, -9, -9, -9]; let n8 = 0;
  for (let q = 0; q < T; q++) sign[q] = F[q] < 0 ? 1 : 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0, q = (i * M + j) * M; k < N; k++, q++) {
    const n = sign[q] + sign[q + MM] + sign[q + M] + sign[q + M + MM] + sign[q + 1] + sign[q + MM + 1] + sign[q + M + 1] + sign[q + MM + M + 1];
    n8 += n; if (n === 0 || n === 8) continue;
    let sx = 0, sy = 0, sz = 0, c = 0;
    for (let a = 0; a < 8; a++) { v[a] = F[q + E[a]]; bv[a] = body[q + E[a]]; }
    for (let a = 0; a < 8; a++) for (let bit = 1; bit < 8; bit <<= 1) {
      const b = a | bit; if (b === a || (v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += (a & 1) + (bit === 1 ? t : 0); sy += ((a >> 1) & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); c++;
    }
    const u = sx / c, y1 = sy / c, t = sz / c, u0 = 1 - u, y0 = 1 - y1, t0 = 1 - t;
    // the field's gradient at the point, off the cell's corners, and how deep in the whole body it is
    const gx = ((v[1] - v[0]) * y0 + (v[3] - v[2]) * y1) * t0 + ((v[5] - v[4]) * y0 + (v[7] - v[6]) * y1) * t;
    const gy = ((v[2] - v[0]) * u0 + (v[3] - v[1]) * u) * t0 + ((v[6] - v[4]) * u0 + (v[7] - v[5]) * u) * t;
    const gz = ((v[4] - v[0]) * u0 + (v[5] - v[1]) * u) * y0 + ((v[6] - v[2]) * u0 + (v[7] - v[3]) * u) * y1, l = Math.hypot(gx, gy, gz) || 1;
    const deep = -(((bv[0] * u0 + bv[1] * u) * y0 + (bv[2] * u0 + bv[3] * u) * y1) * t0 + ((bv[4] * u0 + bv[5] * u) * y0 + (bv[6] * u0 + bv[7] * u) * y1) * t);
    const x = X0 + (i + u) * d, y = Math.max(0, Y0 + (j + y1) * d), z = X0 + (k + t) * d;
    cell[q] = pos.length / 3; pos.push(x, y, z); nor.push(gx / l, gy / l, gz / l); cut.push(Math.min(1, Math.max(0, (deep - 0.03) / 0.09)));
    if (x < box[0]) box[0] = x; if (y < box[1]) box[1] = y; if (z < box[2]) box[2] = z; if (x > box[3]) box[3] = x; if (y > box[4]) box[4] = y; if (z > box[5]) box[5] = z;
  }
  const quad = (a, b, c, e, flip) => { if (flip) idx.push(a, c, b, a, e, c); else idx.push(a, b, c, a, c, e); };
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) for (let k = 1, q = (i * M + j) * M + 1; k < N; k++, q++) {
    const o = sign[q];
    if (o !== sign[q + MM]) quad(cell[q - M - 1], cell[q - 1], cell[q], cell[q - M], !o);
    if (o !== sign[q + M]) quad(cell[q - MM - 1], cell[q - MM], cell[q], cell[q - 1], !o);
    if (o !== sign[q + 1]) quad(cell[q - MM - M], cell[q - M], cell[q], cell[q - MM], !o);
  }
  return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), cut: Float32Array.from(cut), idx: Uint16Array.from(idx), box, vol: n8 / 8 * d * d * d };
}
