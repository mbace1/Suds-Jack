// two/palm.js — the giant's own hand and forearm, made here instead of baked: bones written into the
// same byte volume every other body uses, so a hole you shoot in the palm is a hole in the picture too.
// Local axes: x across, y towards the fingertips, z OUT OF the palm.
import * as M from './exact.js';
import { Volume } from './volume.js';

const seg = (x, y, z, a, b, ra, rb) => { const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; let h = (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez); h = h < 0 ? 0 : h > 1 ? 1 : h; const s = h * (1 - h) * 4; return M.hypot(px - ex * h, py - ey * h, pz - ez * h) - (ra + (rb - ra) * h) * (1 - 0.24 * s); };
const smin = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };

// four fingers: where each starts on the knuckles, where it leans, how long it is
const F = [[-1.62, 0.55, -0.24, 2.9], [-0.56, 0.95, -0.06, 3.35], [0.56, 0.90, 0.09, 3.2], [1.58, 0.42, 0.28, 2.6]].map(([x, y, lean, L]) => {
  const p = [[x, y, 0]]; let bend = 0.10; for (const k of [0.46, 0.31, 0.25]) { const a = p[p.length - 1], l = L * k, c = M.cos(bend); p.push([a[0] + M.sin(lean) * l * c, a[1] + M.cos(lean) * l * c, a[2] + M.sin(bend) * l]); bend += 0.44; } return p;
});
const THUMB = [[-1.35, -2.0, 0.1], [-2.35, -1.05, 0.5], [-2.75, -0.05, 0.95], [-2.70, 0.75, 1.45]];
function palm(x, y, z) {
  // the plate you have to dig through: four long bones grown together, thinner between them
  const ax = Math.max(0, Math.abs(x) - 1.35), ay = Math.max(0, Math.abs(y + 0.95) - 1.05), az = z + 0.05 + 0.10 * x * x / 4; let d = M.hypot(ax, ay, az * 1.0) - 0.47;
  for (const f of F) d = smin(d, seg(x, y, z, [f[0][0] * 0.62, -2.35, -0.12], f[0], 0.42, 0.46), 0.16);
  d = smin(d, M.hypot(x * 0.8, (y + 2.75) * 1.1, z + 0.05) - 0.92, 0.35);
  for (const f of F) for (let i = 0; i < 3; i++) { const r = [0.40, 0.32, 0.25][i]; d = Math.min(d, seg(x, y, z, f[i], f[i + 1], r, i === 2 ? 0.05 : r * 0.86)); }
  for (let i = 0; i < 3; i++) d = Math.min(d, seg(x, y, z, THUMB[i], THUMB[i + 1], [0.44, 0.36, 0.28][i], i === 2 ? 0.05 : 0.32));
  return d;
}
function arm(x, y, z) { return Math.min(seg(x, y, z, [-0.34, -6.9, 0.05], [-0.52, 6.7, 0], 0.62, 0.50), seg(x, y, z, [0.42, -6.9, -0.05], [0.56, 6.7, 0], 0.46, 0.58)); }

/** One sculpt as {V, val, meta}, the shape kindFrom() gives a baked one. */
function make(f, half, cell, off = 0) {
  const n = half.map(h => 2 * Math.ceil(h / cell)), V = new Volume(n[0], n[1], n[2], cell, 6), val = new Uint8Array(V.data.length); let q = 0;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++, q++) V.data[q] = V.enc(f((i + 0.5) * cell - V.hx, (j + 0.5) * cell - V.hy, (k + 0.5) * cell - V.hz + off) / cell);
  // how open each cell lies: what is pale is high, what is dark is a hollow, as in the baked sculpts
  q = 0; const w = 0.42; for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++, q++) {
    const x = (i + 0.5) * cell - V.hx, y = (j + 0.5) * cell - V.hy, z = (k + 0.5) * cell - V.hz; let v = 0; if (V.data[q] < 175) for (const [a, b, c] of [[w, 0, 0], [-w, 0, 0], [0, w, 0], [0, -w, 0], [0, 0, w], [0, 0, -w]]) v += Math.max(-0.2, Math.min(w, V.sample(x + a, y + b, z + c))) / w; val[q] = Math.max(0, Math.min(255, (0.10 + v * 0.24) * 255));
  }
  return { V, val, meta: { ext: [V.hx * 2 - 0.05, V.hy * 2 - 0.05, V.hz * 2 - 0.05], nx: n[0], ny: n[1], nz: n[2], cell, band: 6 }, solid: V.solidCount(), r: M.hypot(...half) };
}
export const HANDS = ['palm', 'arm'];
/** Add the giant's bones to a set of loaded sculpts, once. */
export function grow(kinds) { kinds.palm ||= make(palm, [3.15, 4.35, 1.6], 0.11, 0.55); kinds.arm ||= make(arm, [1.35, 7.4, 1.0], 0.17); return kinds; }
