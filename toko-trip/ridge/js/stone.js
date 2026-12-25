// WHAT THE RIDGE IS MADE OF, drawn: broken cliff, turf seen from above, and one
// sheet of sprigs for everything that has leaves. R how high, G how deep in a
// hollow, BA the lean, the same as the cave's stone.
import * as THREE from 'three';
import { rng, smooth, lerp } from './field.js?v=3';
import { slopes, tile } from '../../cove/js/shade.js?v=2';
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;

function lattice(px, py, seed) { const r = rng(seed), t = Float32Array.from({ length: px * py }, r); return (u, v) => { const X = u * px, Y = v * py, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i0 = ((i % px) + px) % px, i1 = (i0 + 1) % px, j0 = (((j % py) + py) % py) * px, j1 = (((j + 1) % py + py) % py) * px; return (t[j0 + i0] * (1 - a) + t[j0 + i1] * a) * (1 - b) + (t[j1 + i0] * (1 - a) + t[j1 + i1] * a) * b; }; }
function carve(W, lean, h, wide = 40, deep = 2.6) {
  let m = h; for (const dx of [1, 0]) { const o = new Float32Array(W * W), R = Math.round(W / wide); for (let q = 0; q < W; q++) { const id = t => { t = (t + W) % W; return dx ? q * W + t : t * W + q; }; let sum = 0; for (let t = -R; t <= R; t++) sum += m[id(t)]; for (let t = 0; t < W; t++) { o[id(t)] = sum / (2 * R + 1); sum += m[id(t + R + 1)] - m[id(t - R)]; } } m = o; }
  const d = new Uint8Array(W * W * 4); for (let i = 0; i < W * W; i++) { d[i * 4] = 255 * sat(h[i]); d[i * 4 + 1] = 255 * sat(0.60 + (h[i] - m[i]) * deep); }
  slopes(h, W, lean, (i, x, y) => { d[i * 4 + 2] = x; d[i * 4 + 3] = y; }); return tile(d, W);
}
// Rock breaks into faces, each leaning its own way, with a crack between.
function faces(px, py, seed) { const r = rng(seed), t = Float32Array.from({ length: px * py * 5 }, r); return (u, v) => { const X = u * px, Y = v * py, i = Math.floor(X), j = Math.floor(Y); let a = 9, b = 9, h = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const k = ((((j + q) % py) + py) % py * px + (((i + p) % px) + px) % px) * 5, dx = i + p + t[k] - X, dy = j + q + t[k + 1] - Y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; h = t[k + 2] * 0.55 + (t[k + 3] - 0.5) * dx * 0.9 + (t[k + 4] - 0.35) * dy * 0.9; } else if (d < b) b = d; }
  return [h, Math.sqrt(b) - Math.sqrt(a)]; }; }
const fold = v => 1 - Math.abs(v * 2 - 1);
function cliffTile(W = 512) {
  const w1 = lattice(3, 3, 1), w2 = lattice(9, 9, 2), r1 = lattice(6, 4, 3), r2 = lattice(13, 9, 12), r3 = lattice(29, 23, 13), mid = faces(9, 7, 4), small = faces(29, 23, 5), lay = lattice(3, 23, 6), joint = lattice(17, 3, 8), grit = lattice(150, 150, 7), h = new Float32Array(W * W);
  for (let y = 0, k = 0; y < W; y++) for (let x = 0; x < W; x++, k++) { const u = x / W, v = y / W, a = w1(u, v) - 0.5, b = w2(u, v) - 0.5, U = u + b * 0.03, V = v + a * 0.05 + b * 0.012, [f2] = mid(U, V), [f3] = small(u + b * 0.02, v);
    // creases and buttresses; faces with no outline to them; beds that lean out as they rise and step back; a few upright joints
    const bed = (n, w) => { const q = V * n + a * w, s = q - Math.floor(q); return s * (1 - smooth(0.80, 1, s)); }, on = smooth(0.35, 0.65, lay(U, V));
    const crack = (q, w) => smooth(w, 0, Math.abs(q - 0.5)), p1 = r1(U, V), p2 = r2(U, V), p3 = r3(U + b * 0.03, V);      // open-ended, so they never close into scales
    h[k] = 0.16 + 0.16 * fold(p1) + 0.10 * fold(p2) + 0.22 * f2 + 0.14 * f3 + 0.20 * bed(5, 1.2) * (0.4 + 0.6 * on) + 0.11 * bed(17, 3) * (0.3 + 0.7 * on) + 0.05 * grit(u, v) + 0.05 * fold(p3) - 0.14 * crack(p1, 0.022) - 0.11 * crack(p2, 0.035) - 0.08 * crack(p3, 0.05) - 0.12 * crack(joint(u + a * 0.04, v), 0.05) * (1 - on * 0.6); }
  return carve(W, 640, h, 30, 2.9);
}
// Turf: last year's straw lying every way over this year's green.
function turfTile(W = 1024) {
  const cv = document.createElement('canvas'); cv.width = cv.height = W; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(77), flow = lattice(6, 6, 9), rich = lattice(9, 9, 10); g.fillStyle = 'rgb(34,34,34)'; g.fillRect(0, 0, W, W); g.lineCap = 'round';
  for (let i = 0, n = 15000; i < n; i++) { const x = r() * W, y = r() * W, k = i / n, a = flow(x / W, y / W) * 9 + (r() - 0.5) * 2.6, L = 12 + 34 * r() * (0.5 + rich(x / W, y / W)), c = 255 * sat(0.10 + 0.62 * k * (0.45 + 0.75 * r())) | 0, dx = Math.cos(a) * L, dy = Math.sin(a) * L, bx = (r() - 0.5) * L * 0.5, by = (r() - 0.5) * L * 0.5;
    g.strokeStyle = `rgb(${c},${c},${c})`; g.lineWidth = 1.5 + 1.6 * r(); for (const ox of x < 60 ? [0, W] : x > W - 60 ? [0, -W] : [0]) for (const oy of y < 60 ? [0, W] : y > W - 60 ? [0, -W] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + dx / 2 + bx, y + oy + dy / 2 + by, x + ox + dx, y + oy + dy); g.stroke(); } }
  const d = g.getImageData(0, 0, W, W).data, h = new Float32Array(W * W); for (let i = 0; i < h.length; i++) h[i] = d[i * 4] / 255; return carve(W, 300, h, 40, 1.5);
}

let cliff, turf; export const CLIFF = () => cliff ??= cliffTile(), TURF = () => turf ??= turfTile();

// Six sprigs on one sheet, three across: juniper, alpine rose, bilberry, and
// under them green grass, dry grass, and a hand of pine.
export const SHEET = { nx: 3, ny: 2 };
export function sprigs(aniso) {
  const Q = 512, W = Q * 3, HH = Q * 2, cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(909); g.lineCap = 'round';
  const line = (x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, rgb = (a, b, k) => `rgb(${a.map((v, i) => lerp(v, b[i], sat(k)) | 0)})`;
  const cell = (q, f) => { g.save(); g.beginPath(); g.rect((q % 3) * Q + 5, (q / 3 | 0) * Q + 5, Q - 10, Q - 8); g.clip(); g.translate((q % 3) * Q + Q / 2, (q / 3 | 0) * Q + Q - 3); f(); g.restore(); };
  // a bush's branching: a stem that forks, and a list of where leaves go, back to front
  const grow = (n, spread, tall, each) => { const out = []; for (let i = 0; i < n; i++) { let x = (i / (n - 1) - 0.5) * spread * 0.5, y = 0, a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.15 + (r() - 0.5) * 0.35; const h = tall * (0.72 + 0.32 * r()) * (1 - 0.35 * Math.abs(i / (n - 1) - 0.5)), z = r(), m = 12; for (let k = 0; k < m; k++) { const x0 = x, y0 = y; x += Math.cos(a) * h / m; y += Math.sin(a) * h / m; a += (r() - 0.5) * 0.24; out.push({ z, k: k / m, x0, y0, x, y, a, w: 5 * (1 - 0.7 * k / m) }); each(out, z, k / m, x, y, a); } } return out.sort((p, q) => p.z - q.z); };
  cell(0, () => {                                              // juniper: grey-green awls, thick on the twig
    const twig = (out, z, k, x, y, a) => { if (k < 0.12) return; for (const s of [-1, 1]) { let X = x, Y = y, b = a + s * (0.55 + 0.35 * r()); const n = 4 + (r() * 4 | 0); for (let i = 0; i < n; i++) { const x0 = X, y0 = Y; X += Math.cos(b) * 11; Y += Math.sin(b) * 11; b += (r() - 0.5) * 0.2 - s * 0.05; out.push({ z: z + 0.02 * r(), k: k + i * 0.05, x0, y0, x: X, y: Y, a: b, w: 2.4 }); } } };
    for (const p of grow(9, 330, 440, twig)) { line(p.x0, p.y0, p.x, p.y, p.w, '#3d2c20'); for (let i = 0; i < 9; i++) { const t = r(), b = p.a + (i % 2 ? 1 : -1) * (0.45 + 0.65 * r()), L = 11 + 8 * r(), X = lerp(p.x0, p.x, t), Y = lerp(p.y0, p.y, t); line(X, Y, X + Math.cos(b) * L, Y + Math.sin(b) * L, 2.3, rgb([18, 34, 24], [98, 122, 80], p.z * 0.35 + p.k * 0.35 + (r() - 0.35) * 0.5)); } }
  });
  const leaf = (p, l, wide, c, rib) => { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -l * wide, l, 0); g.quadraticCurveTo(l * 0.45, l * wide, 0, 0); g.fill(); g.strokeStyle = rib; g.lineWidth = 1.2; g.beginPath(); g.moveTo(l * 0.1, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); };
  cell(1, () => {                                              // alpine rose: leathery leaves in rosettes, and the flowers
    const put = (out, z, k, x, y, a) => { if (k > 0.12) for (const s of [-1, 1]) out.push({ leaf: 1, z: z + 0.001, k, x, y, a: a + s * (0.6 + 0.6 * r()), l: 26 + 16 * r() }); if (k > 0.88) { for (let i = 0; i < 7; i++) out.push({ leaf: 1, z: z + 0.002, k: 1, x, y, a: a + (i / 6 - 0.5) * 3.4, l: 32 + 14 * r() }); if (r() < 0.42) out.push({ rose: 1, z: z + 0.003, x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 12 }); } };
    for (const p of grow(10, 340, 420, put)) if (p.leaf) leaf(p, p.l, 0.30, rgb([22, 42, 18], [104, 138, 56], p.z * 0.35 + p.k * 0.4 + (r() - 0.45) * 0.45), 'rgba(176,196,120,.4)'); else if (p.rose) for (let i = 0; i < 6; i++) { const b = r() * 6.28, d = 13 * Math.sqrt(r()), X = p.x + Math.cos(b) * d, Y = p.y + Math.sin(b) * d; for (let e = 0; e < 5; e++) { g.fillStyle = rgb([168, 26, 72], [244, 128, 160], r()); g.beginPath(); g.ellipse(X + Math.cos(e * 1.257 + b) * 5.5, Y + Math.sin(e * 1.257 + b) * 5.5, 5.6, 3.8, e * 1.257 + b, 0, 7); g.fill(); } } else line(p.x0, p.y0, p.x, p.y, p.w, '#4a3322');
  });
  cell(2, () => {                                              // bilberry gone red, some leaves still between
    const put = (out, z, k, x, y, a) => { if (k > 0.08) for (const s of [-1, 1]) { if (r() < 0.45) { const b = a + s * 0.8, X = x + Math.cos(b) * 26, Y = y + Math.sin(b) * 26; out.push({ z, k, x0: x, y0: y, x: X, y: Y, a: b, w: 1.8 }); for (const e of [-1, 0, 1]) out.push({ leaf: 1, z: z + 0.001, k, x: X, y: Y, a: b + e * 0.9, l: 17 + 10 * r() }); } out.push({ leaf: 1, z: z + 0.001, k, x, y, a: a + s * (0.5 + 0.7 * r()), l: 18 + 11 * r() }); } };
    for (const p of grow(12, 350, 430, put)) if (p.leaf) { const c = p.z * 0.3 + p.k * 0.45 + (r() - 0.45) * 0.5, t = r(); leaf(p, p.l, 0.42, t < 0.12 ? rgb([70, 72, 24], [150, 140, 52], c) : t < 0.35 ? rgb([84, 40, 16], [176, 104, 44], c) : rgb([52, 16, 13], [142, 50, 34], c), 'rgba(240,150,110,.35)'); } else line(p.x0, p.y0, p.x, p.y, p.w * 0.8, '#5a3a26');
  });
  const blades = (n, lo, hi, heads) => { const L = Array.from({ length: n }, () => ({ z: r(), x: (r() - 0.5) * 250, a: (r() + r() - 1) * 0.95, h: Q * (0.45 + 0.50 * r()), w: 4 + 3.5 * r() })).sort((a, b) => a.z - b.z); for (const b of L) { const tx = sat((b.x + Math.sin(b.a) * b.h * 0.75 + 240) / 480) * 480 - 240, ty = -Math.cos(b.a) * b.h, mx = b.x + Math.sin(b.a) * b.h * 0.22, my = ty * 0.62, gr = g.createLinearGradient(0, 0, 0, ty); gr.addColorStop(0, rgb(lo, hi, 0.05)); gr.addColorStop(1, rgb(lo, hi, 0.35 + 0.65 * b.z)); g.fillStyle = gr; g.beginPath(); g.moveTo(b.x - b.w / 2, 0); g.quadraticCurveTo(mx - b.w / 2, my, tx, ty); g.quadraticCurveTo(mx + b.w / 2, my, b.x + b.w / 2, 0); g.fill(); if (heads && b.z > 0.55) for (let i = 0; i < 8; i++) { const k = i / 8 * 0.16, X = lerp(tx, mx, k), Y = lerp(ty, my, k); line(X, Y, X + (i % 2 ? 6 : -6), Y - 9, 3, rgb(lo, hi, 1)); } } };
  cell(3, () => blades(64, [44, 58, 20], [138, 150, 58], false)); cell(4, () => blades(56, [78, 66, 30], [206, 172, 96], true));
  cell(5, () => { for (let i = 0; i < 9; i++) { const t = i / 8, X = Math.sin((t - 0.5) * 2.2) * 150, Y = -Q * (0.34 + 0.26 * Math.cos((t - 0.5) * 2.6)) - (i % 2) * 40, a = Math.atan2(Y, X || 0.01); line(0, 0, X, Y, 5, '#4a3425'); for (const e of [0.62, 1]) for (let j = 0; j < 46; j++) { const b = a + (r() + r() - 1) * 1.7, L = 66 + 40 * r(), bx = X * e + (r() - 0.5) * 12, by = Y * e + (r() - 0.5) * 12; line(bx, by, bx + Math.cos(b) * L, by + Math.sin(b) * L, 1.7, rgb([26, 46, 30], [112, 140, 74], 0.25 + (r() - 0.3) * 0.8)); } } });
  const im = g.getImageData(0, 0, W, HH).data, out = new Uint8Array(im.length), mean = Array.from({ length: 6 }, () => [0, 0, 0, 0]), at = (x, y) => (x / Q | 0) + 3 * (y / Q | 0);
  for (let y = 0; y < HH; y += 3) for (let x = 0; x < W; x += 3) { const i = (y * W + x) * 4, m = mean[at(x, y)]; if (im[i + 3] > 200) { m[0] += im[i]; m[1] += im[i + 1]; m[2] += im[i + 2]; m[3]++; } }
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, o = ((HH - 1 - y) * W + x) * 4, m = mean[at(x, y)], k = sat(im[i + 3] / 90); for (let c = 0; c < 3; c++) out[o + c] = lerp(m[c] / (m[3] || 1), im[i + c], k); out[o + 3] = im[i + 3]; }      // no fringe in the mips
  const t = new THREE.DataTexture(out, W, HH, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
