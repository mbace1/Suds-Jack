// WHAT THE TOWERS ARE MADE OF, drawn: limestone that rain has run down for a very
// long time, and one sheet of eight rainforest trees.
import * as THREE from 'three';
import { rng, smooth, lerp } from './field.js?v=2';
import { slopes, tile } from '../../cove/js/shade.js?v=2';
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;

function lattice(px, py, seed) { const r = rng(seed), t = Float32Array.from({ length: px * py }, r); return (u, v) => { const X = u * px, Y = v * py, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i0 = ((i % px) + px) % px, i1 = (i0 + 1) % px, j0 = (((j % py) + py) % py) * px, j1 = (((j + 1) % py + py) % py) * px; return (t[j0 + i0] * (1 - a) + t[j0 + i1] * a) * (1 - b) + (t[j1 + i0] * (1 - a) + t[j1 + i1] * a) * b; }; }
// how far below its surroundings a spot lies: a running mean, across and then down
function mean(h, W, R) { let m = h; for (const across of [1, 0]) { const o = new Float32Array(W * W); for (let q = 0; q < W; q++) { const id = t => { t = (t + W) % W; return across ? q * W + t : t * W + q; }; let sum = 0; for (let t = -R; t <= R; t++) sum += m[id(t)]; for (let t = 0; t < W; t++) { o[id(t)] = sum / (2 * R + 1); sum += m[id(t + R + 1)] - m[id(t - R)]; } } m = o; } return m; }
const fold = v => 1 - Math.abs(v * 2 - 1);

// R how high, G how deep in a hollow, BA the lean, the same as the cave's stone.
function wallTile(W = 512) {
  const w1 = lattice(3, 3, 1), w2 = lattice(8, 7, 2), big = lattice(7, 2, 3), mid = lattice(17, 3, 4), thin = lattice(43, 6, 5), lay = lattice(4, 13, 6), pit = lattice(38, 30, 7), grit = lattice(140, 140, 8), where = lattice(5, 4, 9), lump = lattice(12, 11, 10), h = new Float32Array(W * W);
  for (let y = 0, k = 0; y < W; y++) for (let x = 0; x < W; x++, k++) { const u = x / W, v = y / W, a = w1(u, v) - 0.5, b = w2(u, v) - 0.5, U = u + a * 0.05 + b * 0.022, V = v + a * 0.05;
    // flutes: the water keeps to its groove, so they are sharp in the hollows and round on the backs
    const f1 = Math.sqrt(fold(big(U, V))), f2 = Math.sqrt(fold(mid(U + b * 0.01, V))), f3 = fold(thin(U, V)), on = smooth(0.30, 0.62, where(u, v));
    // beds that stick out and drip: a lip, a shadow under it, and short teeth hanging off the lip
    const q = V * 6 + a * 1.3 + 0.22 * (mid(U, 0.3) - 0.5), s = q - Math.floor(q), tooth = 0.10 * fold(thin(U * 2, 0.5)) + 0.05, lip = smooth(0, tooth, s) * (1 - smooth(0.35, 1, s)), shelf = smooth(0.42, 0.66, lay(U, V));
    const hole = smooth(0.70, 0.90, pit(u + b * 0.05, v)) * (1 - on);
    h[k] = 0.10 + 0.24 * f1 + 0.17 * f2 * (0.35 + 0.65 * on) + 0.07 * f3 * on + 0.20 * lip * shelf + 0.13 * lump(U, V) + 0.05 * pit(U, V) - 0.16 * hole + 0.035 * grit(u, v); }
  const m = mean(h, W, 13), d = new Uint8Array(W * W * 4); for (let i = 0; i < W * W; i++) { d[i * 4] = 255 * sat(h[i] * 1.15); d[i * 4 + 1] = 255 * sat(0.62 + (h[i] - m[i]) * 3.0); }
  slopes(h, W, 620, (i, x, y) => { d[i * 4 + 2] = x; d[i * 4 + 3] = y; }); return tile(d, W);
}
let wall; export const WALL = () => wall ??= wallTile();

// ---- eight trees ------------------------------------------------------------------------
// red: how deep in the crown. green, blue: which way the leaf faces. alpha: leaf or not.
// Four broad crowns, one tall and open on a pale bole, one hung with creepers, a
// palm, and the one that stands clean out of the canopy.
export function atlas(aniso = 4) {
  const S = 320, W = S * 4, H = S * 2, d = new Uint8Array(W * H * 4), r = rng(4711), Z = S / 192;
  for (let i = 0; i < W * H; i++) { d[i * 4 + 1] = d[i * 4 + 2] = 128; d[i * 4] = 84; }
  const byte = v => 128 + 120 * Math.max(-1, Math.min(1, v));
  // a leaf: pointed at both ends, lighter on its upper half
  const leaf = (k, x, y, l, w, turn, tone, nx, ny) => { const ox = (k % 4) * S, oy = (k >> 2) * S, c = Math.cos(turn), s = Math.sin(turn), m = Math.ceil(Math.max(l, w)); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const u = (i * c + j * s) / l, v = (j * c - i * s) / w; if (Math.abs(v) + u * u > 1) continue; const X = Math.round(x + i), Y = Math.round(y + j); if (X < 3 || Y < 3 || X > S - 4 || Y > S - 4) continue; const q = ((oy + Y) * W + ox + X) * 4; d[q] = 255 * sat(tone * (0.90 + 0.14 * v)); d[q + 1] = byte(nx + u * 0.2); d[q + 2] = byte(ny + v * 0.2); d[q + 3] = 255; } };
  const dot = (k, x, y, w, tone) => leaf(k, x, y, w, w * 1.2, 0, tone, 0, 0.1);
  const stick = (k, x0, y0, x1, y1, w0, w1, tone) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / n; dot(k, lerp(x0, x1, t), lerp(y0, y1, t), lerp(w0, w1, t) + 0.6, tone); } };
  // a bough: a flat pad of sprays, bright on top, dark beneath, ragged round the rim
  const pad = (k, cx, cy, R, flat, n, shade, size = 1) => { const L = [], w = [r() * 6.28, r() * 6.28, r() * 6.28]; for (let i = 0; i < n; i++) { const a = r() * 6.28, e = Math.sqrt(r()), z = Math.sqrt(Math.max(0, 1 - e * e)) * (r() < 0.86 ? 1 : -1), rag = 0.80 + 0.13 * Math.sin(a * 3 + w[0]) + 0.10 * Math.sin(a * 5 + w[1]) + 0.08 * Math.sin(a * 9 + w[2]); L.push([Math.cos(a) * e * rag, Math.sin(a) * e * rag, z]); } L.sort((p, q) => (p[2] - q[2]) + (q[1] - p[1]) * 0.25);
    for (const [x, y, z] of L) { const up = y * 0.5 + 0.5, tone = shade * (0.30 + 0.42 * up + 0.26 * Math.max(0, z)) * (0.80 + 0.38 * r()), X = cx + x * R, Y = cy + y * R * flat, a = Math.atan2(y * flat, x) + (r() - 0.5) * 1.8, nx = x * 0.8, ny = y * 0.75 + 0.18; for (let i = 0; i < 4; i++) { const b = a + (i - 1.5) * 0.62 + (r() - 0.5) * 0.4, l = Z * size * (2.1 + 1.5 * r()); leaf(k, X + Math.cos(b) * l, Y + Math.sin(b) * l * 0.8 - l * 0.2, l, l * (0.34 + 0.14 * r()), b, tone * (0.88 + 0.24 * r()), nx + Math.cos(b) * 0.28 + (r() - 0.5) * 0.35, ny + (r() - 0.5) * 0.45); } } };
  const crown = (k, m, wide, base, top, R0, dome) => { const parts = []; for (let i = 0; i < m; i++) { const t = m > 1 ? i / (m - 1) : 0.5, a = i * 2.399 + r(), e = Math.sqrt((i + 0.4) / m), x = Math.cos(a) * e, rise = Math.sqrt(Math.max(0, 1 - e * e * dome)), y = base + (top - base) * rise * (0.50 + 0.50 * r()), z = Math.sin(a) * e; parts.push([S / 2 + x * S * wide, S * (y - z * 0.05), S * R0 * (0.72 + 0.55 * r()), z]); }
    parts.sort((a, b) => a[3] - b[3] || b[1] - a[1]); for (const [x, y] of parts) stick(k, S / 2, S * (base - 0.12), x, y - S * 0.02, 1.7 * Z, 0.7 * Z, 0.34); for (const [x, y, R, z] of parts) pad(k, x, y, R, 0.60, 150 * (R / (S * 0.1)) ** 1.6 | 0, 0.80 + 0.13 * z + 0.26 * smooth(S * base, S * top, y)); };
  stick(0, S / 2, 3, S / 2, S * 0.42, 3.2 * Z, 2 * Z, 0.40); crown(0, 17, 0.32, 0.36, 0.80, 0.105, 0.9);
  stick(1, S / 2, 3, S * 0.51, S * 0.50, 3.0 * Z, 2 * Z, 0.40); crown(1, 14, 0.36, 0.46, 0.78, 0.098, 0.75);      // an umbrella
  stick(2, S / 2, 3, S * 0.49, S * 0.36, 3.2 * Z, 2 * Z, 0.40); crown(2, 22, 0.27, 0.30, 0.88, 0.100, 0.95);      // taller than wide
  stick(3, S / 2, 3, S / 2, S * 0.40, 3.2 * Z, 2 * Z, 0.40); crown(3, 26, 0.35, 0.34, 0.84, 0.088, 0.85);         // many small boughs
  stick(4, S / 2, 3, S * 0.52, S * 0.68, 3.2 * Z, 1.7 * Z, 0.80); for (let i = 0; i < 9; i++) { const y = S * (0.46 + 0.052 * i), sx = (i % 2 ? 1 : -1) * S * (0.08 + 0.15 * r()) * (1 - i * 0.045); stick(4, S * 0.51, y - S * 0.06, S / 2 + sx, y, 1.5 * Z, 0.8 * Z, 0.6); pad(4, S / 2 + sx, y + 3 * Z, S * (0.075 + 0.05 * r()), 0.45, 130, 0.92); }
  for (let i = 0; i < 26; i++) { const x = S * (0.24 + 0.52 * r()), low = S * (0.05 + 0.42 * r()), g = 0.55 + 0.45 * r(); for (let y = S * 0.66; y > low; y -= 2.1 * Z) { const t = 1 - (y - low) / (S * 0.66 - low); leaf(5, x + 4 * Z * Math.sin(y * 0.05 + i) + (r() - 0.5) * 5 * Z * (1.1 - t), y, Z * (2.3 + 1.2 * r()), Z * 1.2, -1.57 + (r() - 0.5) * 1.7, g * (0.44 + 0.42 * r()), (r() - 0.5) * 0.9, 0.15); } } for (let i = 0; i < 9; i++) pad(5, S * (0.27 + 0.46 * (i / 8)), S * (0.66 + 0.13 * Math.sin(i / 8 * 3.14) + 0.03 * r()), S * 0.10, 0.62, 170, 0.92);
  for (let y = 3, x; y < S * 0.62; y++) { x = S * 0.44 + Math.sin(y / Z * 0.016) * 9 * Z; dot(6, x, y, 2.1 * Z, 0.64 + 0.12 * Math.sin(y * 0.55)); }
  { const X = S * 0.44 + Math.sin(S * 0.62 / Z * 0.016) * 9 * Z, Y = S * 0.62, F = []; for (let i = 0; i < 19; i++) F.push([i / 19 * 6.28 + 0.2 + (r() - 0.5) * 0.2, S * (0.29 + 0.08 * r()), r()]); F.sort((a, b) => a[2] - b[2]); for (const [a, l, z] of F) for (let t = 0; t < 1; t += 0.010) { const x = X + Math.cos(a) * l * t, y = Y + Math.sin(a) * l * t * 0.75 + S * 0.10 * t - S * 0.26 * t * t, tone = (0.36 + 0.46 * z) * (0.85 + 0.3 * r()); dot(6, x, y, 0.7 * Z, tone * 1.2); for (const s of [-1, 1]) leaf(6, x + s * 2.4 * Z, y - 4.2 * Z * (0.5 + t * 0.5), Z * 6.2 * (1 - t * 0.6), Z * 0.72, -1.57 + s * (0.55 - 0.3 * t), tone, Math.cos(a) * 0.5 + s * 0.3, 0.65 - t * 0.7); } }
  stick(7, S * 0.50, 3, S * 0.49, S * 0.72, 2.8 * Z, 1.7 * Z, 0.94); for (let i = 0; i < 7; i++) { const a = -1.05 + i * 0.35, x = S * 0.49 + Math.sin(a) * S * 0.24, y = S * (0.76 + 0.09 * Math.cos(a * 1.4)); stick(7, S * 0.49, S * 0.62, x, y, 1.5 * Z, 0.8 * Z, 0.82); pad(7, x, y + S * 0.015, S * (0.075 + 0.03 * r()), 0.50, 135, 0.98); }
  const t = new THREE.DataTexture(d, W, H); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
