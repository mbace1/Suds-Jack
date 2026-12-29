// THE TREES. Every tree in field.js's TREES, each one grown from its own seed,
// so there are no clones to spot: the geometry is unique per tree and merged
// into one near group plus six wedges, which the renderer can cull.
//
// Three materials carry it all:
//   bark     tubes for trunks and thick limbs; a 5-layer texture array
//   twig     camera-facing ribbons for everything thinner than about 3 cm
//   needles  alpha-to-coverage cards: pine crowns, young spruces, lingonberry
// plus one ring of far silhouettes in the haze.
//
// WHY RIBBONS FOR TWIGS. A birch twig is 2 mm thick and a headset pixel at
// 15 m is 16 mm. Cards alias (or vanish) in the mips. A ribbon is never drawn
// thinner than about one pixel; the width it had to borrow is paid back as
// transparency, so a far crown sums to the right soft haze and does not
// sparkle when your head moves. They also cost almost no fill.
import * as THREE from 'three';
import * as F from './field.js?v=4';
import { uPx } from '../../place/eye.js?v=1';
const T = THREE.TSL;
const { attribute, texture, float, vec2, vec3, vec4, mix, smoothstep, normalize, cross, dot, max, min, abs, pow, sin,
  cameraPosition, cameraViewMatrix, positionWorld, uniform, vertexStage, uv, dFdx, dFdy, Fn, sqrt, clamp } = T;
const { rng, vnoise, groundHeight, TREES, LOOK, WINTER, SUN, WIND, TIER, uTime, windNode } = F;
const TAU = Math.PI * 2, V3 = THREE.Vector3;
const sat = v => Math.min(1, Math.max(0, v)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, v) => { const k = sat((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- textures
// Tileable noise: the lattice wraps at (px, py).
function h2(ix, iy, s) { let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function tn(x, y, px, py, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = ((x0 % px) + px) % px, b = (a + 1) % px, c = ((y0 % py) + py) % py, d = (c + 1) % py;
  const p = h2(a, c, s), q = h2(a, d, s);
  return (p + (h2(b, c, s) - p) * u) * (1 - v) + (q + (h2(b, d, s) - q) * u) * v;
}
const fbm = (x, y, px, py, s) => tn(x, y, px, py, s) * 0.55 + tn(x * 2, y * 2, px * 2, py * 2, s + 1) * 0.29 + tn(x * 4, y * 4, px * 4, py * 4, s + 2) * 0.16;
const vor = { d: 0, id: 0 };
function voronoi(x, y, px, py, s) {      // distance to the cell border, and the cell's own number
  const ix = Math.floor(x), iy = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const cx = ((ix + i) % px + px) % px, cy = ((iy + j) % py + py) % py;
    const dx = ix + i + 0.15 + 0.7 * h2(cx, cy, s) - x, dy = iy + j + 0.1 + 0.8 * h2(cx, cy, s + 7) - y, d = dx * dx + dy * dy;
    if (d < a) { b = a; a = d; id = h2(cx, cy, s + 13); } else if (d < b) b = d;
  }
  vor.d = Math.sqrt(b) - Math.sqrt(a); vor.id = id;
}
const TW = 512, TH = 512, TILE_U = 0.5, TILE_V = 0.75;       // one tile is 0.5 x 0.75 m
const PLATE = 0, FLAKE = 1, BIRCH = 2, DEAD = 3, SMOOTH = 4, LAYERS = 5;

function barkTextures(aniso) {
  const N = TW * TH, col = new Uint8Array(N * 4 * LAYERS), nor = new Uint8Array(N * 4 * LAYERS), H = new Float32Array(N), C = [0, 0, 0];
  const set = (r, g, b) => { C[0] = r; C[1] = g; C[2] = b; };
  const to = (r, g, b, k) => { C[0] += (r - C[0]) * k; C[1] += (g - C[1]) * k; C[2] += (b - C[2]) * k; };
  // the birch's marks are stamped first, then read back per pixel
  const mark = new Float32Array(N), r = rng(77);
  const stamp = (cx, cy, rx, ry, k, rough) => {
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const dx = (x - cx) / rx, dy = (y - cy - (rough ? Math.abs(dx) * ry * 0.7 - ry * 0.3 : 0)) / ry;
      const e = 1 - Math.hypot(dx, dy) + (rough ? (tn(x * 0.09, y * 0.2, 9999, 9999, 5) - 0.5) * rough : 0);
      const i = ((y % TH + TH) % TH) * TW + ((x % TW + TW) % TW), v = k * sat(e * (rough ? 3.5 : 1.6)); if (v > mark[i]) mark[i] = v;
    } };
  for (let i = 0; i < 170; i++) stamp(r() * TW, r() * TH, 5 + r() * r() * 46, 0.9 + r() * 1.7, 0.45 + r() * 0.5, 0);
  for (let i = 0; i < 9; i++) stamp(r() * TW, r() * TH, 22 + r() * 62, 6 + r() * 15, 1, 1.1);
  const pix = [
    (u, v) => {                                              // PLATE: old pine, low down. Long ragged furrows, cross cracks, layered scales
      const w = fbm(u * 5, v * 6, 5, 6, 11) - 0.5, w2 = fbm(u * 22, v * 20, 22, 20, 15) - 0.5;
      const fur = Math.abs(fbm(u * 8 + w * 0.9 + w2 * 0.30, v * 3 + w * 0.5, 8, 3, 17) - 0.48) * 7;
      voronoi(u * 8 + w * 2.2 + w2 * 0.9, v * 9 + w * 1.6 + w2 * 0.8, 8, 9, 3);
      const id = vor.id, body = Math.min(ss(0.04, 0.62, fur + w2 * 0.5), 0.42 + 0.58 * ss(0.0, 0.16, vor.d + w2 * 0.12));
      const f = fbm(u * 11, v * 15, 11, 15, 21) * 7 + id * 3, lv = Math.floor(f), step = ss(0, 0.2, f - lv), flake = h2(lv, (id * 97) | 0, 9), fine = tn(u * 100, v * 46, 100, 46, 31), g = tn(u * 40, v * 10, 40, 10, 33);
      set(0.335, 0.285, 0.265); to(0.47, 0.42, 0.405, flake * 0.8); to(0.37, 0.245, 0.195, (1 - step) * 0.45 + (id > 0.7 ? 0.35 : 0));
      to(0.13, 0.092, 0.08, 1 - ss(0.05, 0.85, body)); to(0.42, 0.44, 0.36, ss(0.58, 0.74, fbm(u * 10, v * 9, 10, 9, 41)) * 0.4 * body);
      const k = 0.76 + fine * 0.28 + g * 0.2; C[0] *= k; C[1] *= k; C[2] *= k;
      return body * 0.62 + step * 0.12 * body + flake * 0.13 + fine * 0.07;
    },
    (u, v) => {                                              // FLAKE: the thin orange skin higher up
      const w = fbm(u * 5, v * 5, 5, 5, 51) - 0.5;
      const f = (fbm(u * 6 + w, v * 9 + w * 1.5, 6, 9, 61)) * 9, lv = Math.floor(f), fr = f - lv, step = ss(0, 0.14, fr);
      const tone = h2(lv, 3, 71), fine = tn(u * 80, v * 40, 80, 40, 73), g = tn(u * 40, v * 9, 40, 9, 75);
      set(0.53, 0.325, 0.215); to(0.67, 0.465, 0.335, tone * 0.8); to(0.44, 0.37, 0.33, ss(0.42, 0.72, tn(u * 4, v * 5, 4, 5, 81)) * 0.75);
      to(0.30, 0.15, 0.09, (1 - step) * 0.5 * ss(0.3, 0.6, tn(u * 13, v * 17, 13, 17, 77))); const k = 0.82 + fine * 0.2 + g * 0.18; C[0] *= k; C[1] *= k; C[2] *= k;
      return 0.35 + step * 0.35 + lv * 0.02 + fine * 0.05;
    },
    (u, v, i) => {                                           // BIRCH: paper, dashes and scars
      const m = mark[i], b = tn(u * 3, v * 42, 3, 42, 91), c = fbm(u * 5, v * 4, 5, 4, 95), pl = ss(0.80, 0.84, tn(u * 4, v * 26, 4, 26, 97));
      set(0.80, 0.775, 0.73); to(0.90, 0.88, 0.85, b * 0.7); to(0.70, 0.56, 0.46, ss(0.55, 0.85, c) * 0.4); to(0.62, 0.47, 0.38, pl * 0.45);
      to(0.10, 0.085, 0.08, m); const k = 0.93 + 0.12 * tn(u * 60, v * 60, 60, 60, 99); C[0] *= k; C[1] *= k; C[2] *= k;
      return 0.6 - m * 0.35 + b * 0.06 + pl * 0.12 + (m > 0.6 ? tn(u * 50, v * 50, 50, 50, 98) * 0.25 : 0);
    },
    (u, v) => {                                              // DEAD: bare wood, split along the grain
      const w = tn(u * 4, v * 3, 4, 3, 101) - 0.5, g = fbm(u * 30 + w * 5, v * 2, 30, 2, 103), g2 = tn(u * 95 + w * 14, v * 4, 95, 4, 107);
      const cr = 1 - ss(0.0, 0.11, Math.abs(tn(u * 9 + w * 2.4, v * 2, 9, 2, 109) - 0.5)) , open = cr * ss(0.35, 0.6, tn(u * 6, v * 4, 6, 4, 111));
      set(0.44, 0.27, 0.20); to(0.66, 0.44, 0.33, ss(0.35, 0.7, g)); to(0.50, 0.475, 0.455, ss(0.42, 0.62, tn(u * 7 + w, v * 3, 7, 3, 113)) * 0.75);
      to(0.20, 0.10, 0.07, (1 - g2) * 0.6); to(0.05, 0.034, 0.03, open);
      return 0.5 + g * 0.25 + g2 * 0.13 - open * 0.55;
    },
    (u, v, i) => {                                           // SMOOTH: aspen, rowan and alder poles
      const a = fbm(u * 6, v * 5, 6, 5, 121), b = tn(u * 12, v * 60, 12, 60, 123), l = ss(0.58, 0.7, fbm(u * 9, v * 11, 9, 11, 125));
      set(0.42, 0.41, 0.33); to(0.55, 0.54, 0.43, a); to(0.62, 0.65, 0.56, l * 0.7); to(0.26, 0.22, 0.18, mark[i] * 0.7); const k = 0.88 + b * 0.2; C[0] *= k; C[1] *= k; C[2] *= k;
      return 0.5 + b * 0.06 + l * 0.06 + mark[i] * 0.12;
    }];
  const depth = [2.1, 1.5, 1.1, 1.6, 0.7];
  for (let L = 0; L < LAYERS; L++) {
    const o = L * N * 4, fn = pix[L];
    for (let y = 0, i = 0; y < TH; y++) for (let x = 0; x < TW; x++, i++) {
      H[i] = fn(x / TW, y / TH, i); const k = o + i * 4;
      col[k] = sat(C[0]) * 255; col[k + 1] = sat(C[1]) * 255; col[k + 2] = sat(C[2]) * 255; col[k + 3] = sat(H[i]) * 255;
    }
    for (let y = 0, i = 0; y < TH; y++) for (let x = 0; x < TW; x++, i++) {
      const dx = H[y * TW + (x + 1) % TW] - H[y * TW + (x + TW - 1) % TW], dy = H[((y + 1) % TH) * TW + x] - H[((y + TH - 1) % TH) * TW + x], k = o + i * 4;
      nor[k] = sat(0.5 - dx * depth[L]) * 255; nor[k + 1] = sat(0.5 - dy * depth[L] * 0.7) * 255; nor[k + 2] = 255; nor[k + 3] = 255;
    }
  }
  const mk = (d, cs) => { const t = new THREE.DataArrayTexture(d, TW, TH, LAYERS); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
    t.colorSpace = cs; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  return { col: mk(col, THREE.SRGBColorSpace), nor: mk(nor, THREE.NoColorSpace) };
}

// What grows on cards, a quarter of the sheet each: two boughs of pine, one of
// spruce, one lingonberry plant. All enter at the bottom middle of their quarter.
// A pine tuft is SMALL, about as wide as a hand. Drawn larger it reads as a maple
// leaf from the ground, which is what the first two versions of this wood did.
function needleTexture(aniso) {
  const S = 1024, Q = S / 2, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(4242); g.lineCap = 'round';
  const line = (x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const rgb = (a, b, k) => `rgb(${a.map((v, i) => lerp(v, b[i], k) | 0)})`;
  const quarter = (q, f) => { g.save(); g.translate((q & 1) * Q + Q / 2, (1 - (q >> 1)) * Q + Q - 2); g.beginPath(); g.rect(-Q / 2 + 5, -Q + 7, Q - 10, Q - 6); g.clip(); f(); g.restore(); };
  // k: how far out in the light the tuft is. Thin needles and air: the sky has to show between them.
  const tuft = (x, y, a, R, k) => { const n = 34; for (let i = 0; i < n; i++) {
    const sp = (r() + r() - 1) * 1.9, b = a + sp, back = r() * R * 0.75, L = R * (0.62 + r() * 0.5), px = x - Math.cos(a) * back, py = y - Math.sin(a) * back;
    line(px, py, px + Math.cos(b) * L, py + Math.sin(b) * L, 1.1 + r() * 0.8, rgb([30, 47, 36], [104, 128, 84], sat(k * 0.6 + (r() - 0.4) * 0.6))); } };
  for (const q of [0, 1]) quarter(q, () => {
    const tips = [], stem = (x, y, a, len, w, d) => { const n = d > 1 ? 7 : 4, L = len / n;
      for (let i = 0; i < n; i++) { const x0 = x, y0 = y; x += Math.cos(a) * L; y += Math.sin(a) * L; line(x0, y0, x, y, Math.max(1.8, w * (1 - i * 0.12)), '#46311f'); a += (r() - 0.5) * 0.36;
        if (d && (i > 0 || d < 2)) { const sgn = (i + q) & 1 ? 1 : -1; stem(x, y, a + sgn * (0.6 + r() * 0.45), len * (0.52 - i * 0.045) * (0.8 + r() * 0.4), w * 0.55, d - 1); if (r() < 0.55) stem(x, y, a - sgn * (0.7 + r() * 0.4), len * 0.30, w * 0.5, 0); } }
      tips.push([x, y, a]); };
    stem(0, 0, -Math.PI / 2 + (r() - 0.5) * 0.2, Q * 0.74, 6, 2);
    for (const t of tips) { t[0] *= Math.min(1, 200 / Math.max(1, Math.abs(t[0]))); t[1] = Math.max(t[1], -Q + 62); }
    tips.sort((m, n) => n[1] - m[1]);
    for (const [x, y, a] of tips) tuft(x, y, lerp(a, -Math.PI / 2, 0.35), 40 + r() * 22, sat(0.15 + (-y - 100) / 430 + r() * 0.35));
  });
  quarter(2, () => {                                          // spruce: a flat fan of combed sprays with air between them
    const spray = (x, y, a, len, w, d) => { const n = Math.max(4, Math.round(len / 7)), L = len / n; let next = d > 1 ? 4 : 3, sgn = r() < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++) { const x0 = x, y0 = y, k = i / n; x += Math.cos(a) * L; y += Math.sin(a) * L; a += (r() - 0.5) * 0.07;
        line(x0, y0, x, y, Math.max(1.4, w * (1 - k * 0.7)), '#33241a');
        if (d && i >= next) { next = i + (d > 1 ? 2.4 + r() * 2 : 4 + r() * 3); sgn = -sgn; spray(x, y, a + sgn * (0.62 + r() * 0.3), (len * (d > 1 ? 0.50 : 0.36) * Math.pow(1 - k, 0.75) + 14) * (0.55 + r() * 0.75), w * 0.5, d - 1); }
        if (d < 2 || k > 0.5) for (const e of [-1, 1, -0.6, 0.6]) { const b = a + e * (0.62 + r() * 0.3), l = 10 + r() * 7, h = r() * L; line(x - Math.cos(a) * h, y - Math.sin(a) * h, x + Math.cos(b) * l, y + Math.sin(b) * l, 2.2, rgb([19, 33, 28], [88, 110, 74], sat(0.12 + k * 0.5 + (r() - 0.4) * 0.45))); } } };
    spray(0, 0, -Math.PI / 2, Q * 0.94, 7, 2);
  });
  quarter(3, () => {                                          // lingonberry: small glossy leaves that stay green all winter, some gone red, a few berries
    const leaves = [];
    for (let i = 0; i < 34; i++) { let x = (r() - 0.5) * 360, y = 0, a = -Math.PI / 2 + (r() - 0.5) * 0.7; const h = (170 + r() * 260) * (1 - 0.45 * Math.abs(x) / 195), n = 10, red = i % 13 === 5, z = r();
      for (let k = 0; k < n; k++) { const x0 = x, y0 = y; x += Math.cos(a) * h / n; y += Math.sin(a) * h / n; a += (r() - 0.5) * 0.26; line(x0, y0, x, y, 2.6, '#3e261b');
        if (k > 0) for (const s of [-1, 1]) if (r() < 0.85) leaves.push([z, x, y, a + s * (0.5 + r() * 0.7), 19 + r() * 11, k / n, red && k > 5]); } }
    leaves.sort((m, n) => m[0] - n[0]);
    for (const [z, x, y, a, l, k, red] of leaves) { g.save(); g.translate(x, y); g.rotate(a); const c = sat(z * 0.3 + k * 0.4 + (r() - 0.6) * 0.4);
      g.fillStyle = red ? rgb([64, 24, 20], [128, 58, 40], c) : rgb([20, 32, 19], [84, 104, 54], c); g.beginPath(); g.ellipse(l * 0.55, 0, l * 0.55, l * 0.28, 0, 0, TAU); g.fill();
      line(l * 0.1, -1, l * 0.95, -1, 1.2, red ? 'rgba(190,120,90,.4)' : 'rgba(170,190,136,.35)'); g.restore(); }
    for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 300, y = -120 - r() * 150; for (let j = 0; j < 3; j++) { const bx = x + r() * 18, by = y + r() * 16; g.fillStyle = '#761512'; g.beginPath(); g.arc(bx, by, 7, 0, TAU); g.fill(); g.fillStyle = '#b8402f'; g.beginPath(); g.arc(bx - 2, by - 2, 2.6, 0, TAU); g.fill(); } }
  });
  const im = g.getImageData(0, 0, S, S), d = im.data;         // no dark or white fringe in the mips
  const data = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3], k = sat(a / 90); data[i] = lerp(52, d[i], k); data[i + 1] = lerp(70, d[i + 1], k); data[i + 2] = lerp(40, d[i + 2], k); data[i + 3] = a; }
  const flip = new Uint8Array(data.length); for (let y = 0; y < S; y++) flip.set(data.subarray(y * S * 4, (y + 1) * S * 4), (S - 1 - y) * S * 4);
  const t = new THREE.DataTexture(flip, S, S, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}

// The far wood: one long strip of silhouettes, coverage only.
function ringTexture() {
  const W = 2048, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = rng(909); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const wrap = f => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
  const line = (x0, y0, x1, y1, w, a) => wrap(() => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); });
  const blob = (x, y, w, h, n) => { for (let i = 0; i < n; i++) { const a = r() * TAU, k = Math.sqrt(r()); line(x + Math.cos(a) * w * k, y + Math.sin(a) * h * k, x + Math.cos(a) * w * k * 1.12 + (r() - 0.5) * 7, y + Math.sin(a) * h * k - 2 - r() * 5, 2.4, 0.85); } };
  for (let i = 0; i < 74; i++) {                              // trunks stay solid: a see-through trunk is a ghost
    const x = r() * W, h = 290 + r() * 185, w = 3.2 + r() * 4.4, lean = (r() - 0.5) * 20, kind = r();
    if (kind < 0.74) { line(x, H, x + lean, H - h, w, 1);
      for (let k = 0, m = 9 + r() * 5; k < m; k++) { const t = lerp(0.60, 1.0, k / m), side = (k & 1 ? 1 : -1) * (0.3 + 0.7 * r()) * 46 * Math.sin(Math.PI * (0.18 + 0.78 * k / m)), cy = H - h * t, cx = x + lean * t; line(cx, cy + 9, cx + side, cy - 3, 1.6, 0.9); blob(cx + side, cy - 7, 13 + r() * 12, 7 + r() * 6, 60); }
      blob(x + lean, H - h - 1, 13, 9, 60); }
    else { line(x, H, x + lean, H - h * 0.9, w * 0.6, 0.95);
      for (let k = 0; k < 60; k++) { const t = 0.35 + 0.58 * r(), s = r() < 0.5 ? -1 : 1, y = H - h * t, x0 = x + lean * t, l = (14 + r() * 34) * (1.2 - t); line(x0, y, x0 + s * l, y - l * 0.95, 1.0, 0.45); } }
  }
  for (let i = 0; i < 62; i++) {                              // and spruces of every age close it below
    const x = r() * W, h = 60 + r() * r() * 250, w = h * (0.15 + r() * 0.07); line(x, H, x, H - h, 2, 1);
    for (let y = 0; y < h * 0.97; y += 2.2) { const k = 1 - y / h, l = w * Math.pow(k, 0.85) * (0.45 + r() * 0.75); line(x, H - y - 2, x - l, H - y + l * (0.10 + r() * 0.35), 2.6, 1); line(x, H - y - 2, x + l * (0.6 + r() * 0.5), H - y + l * (0.10 + r() * 0.35), 2.6, 1); }
  }
  g.globalAlpha = 1; const gr = g.createLinearGradient(0, H - 120, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.62, 'rgba(255,255,255,.75)'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, H - 120, W, 120);
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------- geometry
const GROUPS = 7;
const buckets = [], empty = () => ({
  bark: { p: [], n: [], ax: [], uv: [], c: [], l: [], s: [], i: [] },
  twig: { p: [], d: [], r: [], c: [], i: [], k: [] },
  leaf: { p: [], n: [], uv: [], f: [], i: [] } });
const groupOf = t => { const d = Math.hypot(t.x, t.z); return d < 13 ? 0 : 1 + Math.min(5, Math.floor(((Math.atan2(t.x, -t.z) + TAU + TAU / 12) % TAU) / TAU * 6)); };

const _a = new V3(), _n = new V3(), _b = new V3(), _pn = new V3(), _q = new V3();
// A tube along pts (array of V3) with a radius per point. o: layer a/b, blend,
// tint, sway and lump are functions of (point index, turn 0..1, point).
function tube(B, pts, rad, sides, o) {
  const base = B.p.length / 3, n = pts.length; let v = o.v0 || 0; _pn.set(0, 0, 0);
  for (let i = 0; i < n; i++) {
    _a.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    if (i === 0) { _pn.set(o.seamX ?? 0.01, 0, o.seamZ ?? 1); if (Math.abs(_a.dot(_pn)) > 0.9) _pn.set(1, 0.2, 0); }
    _n.copy(_pn).addScaledVector(_a, -_pn.dot(_a)).normalize(); _pn.copy(_n); _b.crossVectors(_a, _n);
    if (i) v += pts[i].distanceTo(pts[i - 1]) / TILE_V;
    const dr = i < n - 1 ? (rad[i] - rad[i + 1]) / Math.max(0.02, pts[i].distanceTo(pts[i + 1])) : 0;
    for (let k = 0; k <= sides; k++) {
      const q = k / sides, c = Math.cos(q * TAU), s = Math.sin(q * TAU), R = rad[i] * (o.lump ? o.lump(i, q % 1, pts[i]) : 1);
      _q.copy(_n).multiplyScalar(c).addScaledVector(_b, s);
      B.p.push(pts[i].x + _q.x * R, pts[i].y + _q.y * R, pts[i].z + _q.z * R);
      _q.addScaledVector(_a, Math.min(1, dr)).normalize(); B.n.push(_q.x, _q.y, _q.z);
      B.ax.push(_a.x, _a.y, _a.z); B.uv.push(q * o.tiles + o.u0, v);
      const t = o.tint(i, q, pts[i]); B.c.push(t[0], t[1], t[2]);
      B.l.push(o.la, o.lb, o.blend(i, q, pts[i])); const w = o.sway(i, pts[i]); B.s.push(w[0], w[1], o.phase);
    }
  }
  const w = sides + 1;
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const a = base + i * w + k, b = a + 1, c = a + w, d = c + 1; B.i.push(a, b, c, b, d, c); }
  if (o.cap) {                                                // a broken end, not an open pipe
    const top = base + (n - 1) * w, m = B.p.length / 3, e = pts[n - 1];
    B.p.push(e.x + _a.x * rad[n - 1] * o.cap, e.y + _a.y * rad[n - 1] * o.cap, e.z + _a.z * rad[n - 1] * o.cap); B.n.push(_a.x, _a.y, _a.z); B.ax.push(_a.x, _a.y, _a.z);
    B.uv.push(o.u0 + 0.1, v + 0.05); const t = o.tint(n - 1, 0, e); B.c.push(t[0] * 0.8, t[1] * 0.8, t[2] * 0.8); B.l.push(o.la, o.lb, o.blend(n - 1, 0, e)); const s = o.sway(n - 1, e); B.s.push(s[0], s[1], o.phase);
    for (let k = 0; k < sides; k++) B.i.push(top + k, top + k + 1, m);
  }
}
// A ribbon: two vertices per point, spread toward the eye in the vertex stage.
function ribbon(B, pts, r0, r1, col, sway, w2a, w2b, phase) {
  const base = B.p.length / 3, n = pts.length; let v = phase * 7.3 % 1;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), p = pts[i]; if (i) v += p.distanceTo(pts[i - 1]) / TILE_V; _a.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    const r = lerp(r0, r1, k), c = typeof col === 'function' ? col(k) : col, w1 = sway(p), w2 = lerp(w2a, w2b, k);
    for (const s of [-1, 1]) { B.p.push(p.x, p.y, p.z); B.d.push(_a.x, _a.y, _a.z, s); B.r.push(r, w1, w2, phase); B.c.push(c[0], c[1], c[2], v); }
    if (i) { const a = base + i * 2 - 2; B.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); B.k.push(r); }
  }
}
// Thick before thin. The ribbons write depth, and a faint twig drawn first would
// punch gaps in the branch behind it.
function thickFirst(B) {
  const n = B.k.length, o = Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => B.k[b] - B.k[a]), out = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) out[i * 6 + j] = B.i[o[i] * 6 + j]; return out;
}
// Walk a line that wanders: n steps of a direction that bends and is pulled.
function wander(r, p, dir, len, n, bend, pull, out = []) {
  const d = dir.clone().normalize(), c = p.clone(), s = len / n; out.push(c.clone());
  for (let i = 0; i < n; i++) { d.x += (r() - 0.5) * bend; d.y += (r() - 0.5) * bend + pull; d.z += (r() - 0.5) * bend; d.normalize(); c.addScaledVector(d, s); out.push(c.clone()); }
  return out;
}
const at = (pts, k) => { const f = sat(k) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return pts[i].clone().lerp(pts[i + 1], f - i); };
const tangent = (pts, k) => { const i = Math.min(pts.length - 2, Math.floor(sat(k) * (pts.length - 1))); return pts[i + 1].clone().sub(pts[i]).normalize(); };

// The trunk line every tree shares: the lean from field.js, and a slow bow.
function trunkLine(t, r, ys, bow) {
  const a = r() * TAU, b = r() * TAU, lx = Math.cos(t.dir) * t.lean, lz = Math.sin(t.dir) * t.lean;
  return ys.map(y => { const k = Math.max(0, y / t.h), e = bow * Math.sin(k * 3.6 + b) * k, e0 = bow * 0.35 * Math.sin(k * 9 + a) * Math.min(1, k * 5);
    return new V3(t.x + lx * y + Math.cos(a) * e + Math.cos(b) * e0, t.y + y, t.z + lz * y + Math.sin(a) * e + Math.sin(b) * e0); });
}
const footTop = t => { let m = 9; for (let i = 0; i < 6; i++) m = Math.min(m, groundHeight(t.x + Math.cos(i) * t.r * 2, t.z + Math.sin(i) * t.r * 2)); return m - t.y - 0.22; };
const D = TIER.density;
const lod = t => { const d = Math.hypot(t.x, t.z); return d < 13 ? 0 : d < 21 ? 1 : 2; };

function pine(t, hero) {
  const r = rng(t.seed), L = lod(t), G = buckets[groupOf(t)], sides = [20, 13, 8][L], ph = r(), y0 = footTop(t);
  const ys = [y0, 0, 0.12, 0.3, 0.6]; const rings = [15, 10, 6][L]; for (let i = 1; i <= rings; i++) ys.push(0.6 + (t.h - 0.6) * (i / rings));
  const pts = trunkLine(t, r, ys, 0.10 + r() * 0.22), lob = r() * TAU, nl = 3 + Math.floor(r() * 3);
  const rad = ys.map(y => t.r * (y < 1.3 ? 1 + 0.34 * Math.exp(-Math.max(0, y) * 3.2) + 0.08 * (1.3 - y) : lerp(1, 0.05, Math.pow((y - 1.3) / (t.h - 1.3), 1.6))));
  const sway = p => 0.34 * Math.pow(sat((p.y - t.y) / t.h), 2.1), turn = 3.4 + r() * 2.6, grey = r(), warm = 0.88 + r() * 0.22;
  tube(G.bark, pts, rad, sides, { la: PLATE, lb: FLAKE, tiles: Math.max(1, Math.round(TAU * t.r * 1.05 / TILE_U)), u0: r(), v0: r(), phase: ph,
    seamX: t.x, seamZ: t.z,
    lump: (i, q, p) => { const y = ys[i]; return 1 + 0.16 * Math.exp(-Math.max(0, y) * 3) * Math.sin(q * TAU * nl + lob) + 0.045 * Math.sin(q * TAU * 2 + y * 1.3 + lob) + 0.03 * Math.sin(q * TAU * 5 + y * 3.1); },
    blend: (i, q, p) => ss(turn - 1.6, turn + 3.6, ys[i] + 1.3 * Math.sin(q * TAU + lob) + (r() - 0.5) * 0.6),
    tint: (i, q) => { const y = ys[i], m = Math.exp(-Math.max(0, y) * 2.2) * 0.55, g = 1 - grey * 0.16; return [warm * lerp(1, 0.62, m), g * lerp(0.98, 0.78, m), g * lerp(0.95, 0.50, m)]; },
    sway: (i, p) => [sway(p), 0] });

  // Dead lower branches: snapped short, or long, dark and crooked.
  const nDead = Math.round((hero ? 17 : [10, 7, 4][L]) * (0.75 + r() * 0.5));
  for (let i = 0; i < nDead; i++) {
    const y = lerp(hero ? 2.2 : 1.7, t.h * 0.68, r()), k = y / t.h, p = at(pts, idx(ys, y)), a = r() * TAU, long = r() < (hero ? 0.6 : 0.36);
    const len = long ? 0.8 + r() * (hero ? 2.3 : 1.5) : 0.10 + r() * 0.4, dir = _q.set(Math.cos(a), -0.12 + r() * 0.45, Math.sin(a)).clone();
    const br = wander(r, p, dir, len, long ? [9, 6, 4][L] : 1, long ? 0.62 : 0.3, long ? -0.05 + r() * 0.09 : 0), rr = (long ? 0.011 + r() * 0.012 : 0.009 + r() * 0.008) * (hero ? 1.25 : 1);
    const c = k > 0.4 ? [0.25, 0.165, 0.125] : [0.19, 0.155, 0.14];
    ribbon(G.twig, br, rr, long ? rr * 0.3 : rr * 0.6, c, sway, 0, long ? 0.03 : 0, ph + i * 0.13);
    if (long) for (let j = 0, m = Math.round([5, 4, 2][L] * D); j < m; j++) { const kk = 0.3 + 0.65 * r(), d = tangent(br, kk); d.x += (r() - 0.5) * 1.7; d.y += (r() - 0.35) * 1.1; d.z += (r() - 0.5) * 1.7;
      ribbon(G.twig, wander(r, at(br, kk), d, len * (0.12 + r() * 0.33), 3, 0.6, 0.02), rr * 0.4, 0.0018, c, sway, 0.03 * kk, 0.05, ph + i * 0.13); }
  }

  // The crown: limbs that rise, and tufts held up at their ends.
  const cy = t.h * (0.56 + r() * 0.12), nl2 = Math.round([20, 17, 14][L] * (0.85 + r() * 0.3)), wide = 1.8 + r() * 1.3, cx = pts[pts.length - 1];
  const cen = new V3(lerp(t.x, cx.x, 0.8), t.y + (cy + t.h) / 2, lerp(t.z, cx.z, 0.8));
  for (let i = 0; i < nl2; i++) {
    const k = (i + r() * 0.8) / nl2, y = lerp(cy, t.h * 0.985, Math.pow(k, 0.85)), p = at(pts, idx(ys, y)), a = i * 2.4 + r() * 0.9;
    const len = wide * (0.35 + 0.8 * Math.sin(Math.PI * (0.22 + 0.74 * k))) * (0.7 + r() * 0.55), rise = lerp(0.12, 1.0, k * k) + (r() - 0.4) * 0.3;
    const limb = wander(r, p, _q.set(Math.cos(a), rise, Math.sin(a)).clone(), len, [5, 4, 3][L], 0.34, 0.075), rr = lerp(0.030, 0.012, k) * t.r / 0.15;
    ribbon(G.twig, limb, rr, rr * 0.35, [0.40, 0.21, 0.12], sway, 0, 0.09, ph + i * 0.21);
    const ns = Math.round([9, 8, 7][L] * (0.7 + r() * 0.5) * (0.6 + 0.4 * D));
    for (let j = 0; j < ns; j++) {
      const kk = j === 0 ? 1 : 0.34 + 0.64 * r(), q = at(limb, kk), d = tangent(limb, kk), s = j === 0 ? 0.2 : 1.5; d.x += (r() - 0.5) * s; d.y += 0.25 + r() * 0.4; d.z += (r() - 0.5) * s; d.normalize();
      const sl = j === 0 ? 0.12 : 0.2 + r() * 0.5, e = q.clone().addScaledVector(d, sl);
      if (j && L < 1 && j < 6) ribbon(G.twig, [q, e], rr * 0.45, rr * 0.25, [0.32, 0.18, 0.11], sway, 0.08 * kk, 0.10, ph + i * 0.21);
      tuft(G.leaf, r, e.addScaledVector(d, -0.16), d, (0.58 + r() * 0.34) * [1.0, 1.15, 1.45][L], [3, 3, 2][L], cen, sway(e), ph + i * 0.21, wide, (t.h - cy) / 2);
    }
  }
  // the crown closes over its own leader: a bare spike up there is a telegraph pole
  for (let i = 0; i < 7; i++) { const a = i * 2.4, o = i ? 0.42 : 0; _q.set(Math.cos(a) * o, 1, Math.sin(a) * o).normalize(); const d = _q.clone(), p = at(pts, 1 - (i % 4) * 0.022).addScaledVector(d, -0.28);
    tuft(G.leaf, r, p, d, (0.72 + r() * 0.3) * [1.05, 1.15, 1.4][L], [3, 3, 2][L], cen, sway(p), ph, wide, (t.h - cy) / 2); }
}
const idx = (ys, y) => { let i = 0; while (i < ys.length - 2 && ys[i + 1] < y) i++; return (i + sat((y - ys[i]) / (ys[i + 1] - ys[i]))) / (ys.length - 1); };

const _u = new V3(), _w = new V3(), _c = new V3();
function tuft(B, r, p, d, size, cards, cen, w1, phase, wide = 2, tall = 2) {
  const roll = r() * Math.PI; _u.set(-d.z, 0.01, d.x).normalize(); _w.crossVectors(d, _u);
  const ex = Math.hypot(p.x - cen.x, p.z - cen.z) / wide, ey = (p.y - cen.y) / tall, ao = sat(-0.05 + 0.42 * Math.hypot(ex, ey) + 0.24 * ey + 0.38 * r());
  for (let i = 0; i < cards; i++) {
    const a = roll + i * Math.PI / cards + (r() - 0.5) * 0.4, ou = Math.floor(r() * 2) * 0.5, ov = 0, fl = r() < 0.5, base = B.p.length / 3, s = size * (0.85 + r() * 0.3);
    _c.copy(_u).multiplyScalar(Math.cos(a)).addScaledVector(_w, Math.sin(a));
    const tilt = (r() - 0.5) * 0.5;
    for (let k = 0; k < 4; k++) { const x = (k & 1) - 0.5, y = k >> 1;
      const px = p.x + _c.x * x * s + (d.x + _c.x * tilt) * y * s, py = p.y + _c.y * x * s + (d.y + _c.y * tilt) * y * s, pz = p.z + _c.z * x * s + (d.z + _c.z * tilt) * y * s;
      B.p.push(px, py, pz); _n.set(px - cen.x, (py - cen.y) * 0.8 + 0.5, pz - cen.z).normalize(); B.n.push(_n.x, _n.y, _n.z);
      B.uv.push(ou + 0.006 + (fl ? 1 - (k & 1) : k & 1) * 0.488, ov + 0.006 + y * 0.488); B.f.push(w1, 0.10 + 0.05 * y, phase, ao); }
    B.i.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
}

function birch(t) {
  const r = rng(t.seed), L = lod(t), G = buckets[groupOf(t)], sides = [16, 11, 7][L], ph = r(), y0 = footTop(t);
  const ys = [y0, 0, 0.15, 0.4, 0.8]; const rings = [15, 10, 7][L]; for (let i = 1; i <= rings; i++) ys.push(0.8 + (t.h - 0.8) * (i / rings));
  const pts = trunkLine(t, r, ys, 0.25 + r() * 0.3), lob = r() * TAU;
  const rad = ys.map(y => t.r * (y < 1.3 ? 1 + 0.45 * Math.exp(-Math.max(0, y) * 4) : lerp(1, 0.10, Math.pow((y - 1.3) / (t.h - 1.3), 0.95))));
  const sway = p => 0.42 * Math.pow(sat((p.y - t.y) / t.h), 2);
  tube(G.bark, pts, rad, sides, { la: PLATE, lb: BIRCH, tiles: 1, u0: r(), v0: r(), phase: ph, seamX: t.x, seamZ: t.z,
    lump: (i, q) => 1 + 0.2 * Math.exp(-Math.max(0, ys[i]) * 4) * Math.sin(q * TAU * 4 + lob) + 0.03 * Math.sin(q * TAU * 2 + ys[i] * 2),
    blend: (i, q) => ss(0.25, 1.35, ys[i] + 0.35 * Math.sin(q * TAU * 2 + lob) + (r() - 0.5) * 0.3),
    tint: (i) => { const y = ys[i], up = ss(0.62, 0.95, y / t.h), m = 1 - ss(0.2, 1.2, y); return [lerp(lerp(1, 0.40, up), 0.55, m), lerp(lerp(1, 0.28, up), 0.52, m), lerp(lerp(0.98, 0.25, up), 0.5, m)]; },
    sway: (i, p) => [sway(p), 0] });
  const bark = [0.20, 0.13, 0.125], fine = [0.215, 0.125, 0.125], nb = Math.round([26, 20, 15][L] * (0.85 + r() * 0.3));
  for (let i = 0; i < nb; i++) {
    const k = (i + r()) / nb, y = lerp(t.h * 0.26, t.h * 0.97, Math.pow(k, 0.9)), p = at(pts, idx(ys, y)), a = i * 2.4 + r();
    const len = lerp(3.0, 0.8, k) * (0.6 + r() * 0.6), up = 0.9 + k * 0.9 + r() * 0.3, rr = lerp(0.019, 0.006, k) * t.r / 0.085;
    const br = wander(r, p, _q.set(Math.cos(a), up, Math.sin(a)).clone(), len, 6, 0.26, -0.16), pc = ph + i * 0.17;
    ribbon(G.twig, br, rr, 0.0028, bark, sway, 0, 0.10, pc);
    for (let j = 0, m = Math.round([6, 4, 3][L] * (0.7 + 0.3 * D)); j < m; j++) {
      const kk = 0.28 + 0.72 * (j + r() * 0.8) / m, d = tangent(br, kk); d.x += (r() - 0.5) * 1.5; d.y += (r() - 0.5) * 0.7; d.z += (r() - 0.5) * 1.5;
      const sl = 0.35 + r() * 0.8, sb = wander(r, at(br, kk), d, sl, L > 1 ? 1 : L ? 2 : 3, 0.3, L ? -0.3 : -0.2), wa = 0.10 * kk;
      ribbon(G.twig, sb, 0.0034, 0.0016, fine, sway, wa, 0.14, pc);
      for (let h = 0, q = Math.round([5, 3.4, 2][L] * D * (0.7 + r() * 0.6)); h < q; h++) {      // the hanging ends
        const g = 0.25 + 0.75 * r(), e = tangent(sb, g); e.x = e.x * 0.6 + (r() - 0.5) * 0.8; e.y -= 0.35; e.z = e.z * 0.6 + (r() - 0.5) * 0.8;
        ribbon(G.twig, wander(r, at(sb, g), e, 0.35 + r() * 0.75, L > 1 ? 1 : L ? 2 : 3, 0.22, L ? -0.5 : -0.42), L ? 0.0022 : 0.0017, 0.0010, fine, sway, 0.12, 0.26, pc); }
    }
  }
}

function sapling(t) {
  const r = rng(t.seed), L = lod(t), G = buckets[groupOf(t)], ph = r(), stems = 1 + (r() < 0.7) + (r() < 0.4) + (r() < 0.2), y0 = -0.15;
  const kind = r();                                           // aspen grey-green, rowan brown, young birch
  const tint = kind < 0.55 ? [1.08, 1.02, 0.76] : kind < 0.8 ? [0.90, 0.68, 0.54] : [1.12, 0.96, 0.80];
  const tw = kind < 0.55 ? [0.19, 0.16, 0.12] : [0.18, 0.115, 0.105];
  for (let s = 0; s < stems; s++) {
    const h = t.h * (s ? 0.55 + r() * 0.35 : 1), rr = t.r * (s ? 0.75 : 1), n = [8, 6, 4][L], a = r() * TAU, out = s ? 0.05 + r() * 0.16 : t.lean;
    const p0 = new V3(t.x + (s ? Math.cos(a) * 0.1 : 0), 0, t.z + (s ? Math.sin(a) * 0.1 : 0)); p0.y = groundHeight(p0.x, p0.z) + y0;
    const pts = wander(r, p0, _q.set(Math.cos(a) * out, 1, Math.sin(a) * out).clone(), h, n, 0.13, 0.05);
    const rad = pts.map((_, i) => rr * lerp(i ? 1 : 1.25, 0.28, i / n)), sway = p => 0.20 * Math.pow(sat((p.y - t.y) / 6.5), 1.8), pc = ph + s * 0.3;
    // stems are ribbons too: 3 cm of trunk at 12 m is under two headset pixels
    const st = k => { const d = 0.15 * lerp(0.55, 1, ss(0, 0.16, k)) * lerp(1, 0.75, k); return [tint[0] * d, tint[1] * d, tint[2] * d]; }; ribbon(G.twig, pts, rad[0], rad[n], st, sway, 0, 0.03, pc);
    const nb = Math.round([15, 11, 8][L] * (s ? 0.6 : 1) * (0.5 + 0.5 * D) * (0.7 + r() * 0.6));
    for (let i = 0; i < nb; i++) {
      const k = 0.22 + 0.76 * (i + r()) / nb, p = at(pts, k), b = i * 2.4 + r() * 1.2, len = (0.5 + r() * 0.95) * (1.25 - k * 0.75) * h / 5, bw = rr * lerp(0.30, 0.16, k);
      const br = wander(r, p, _q.set(Math.cos(b), 1.2 + r() * 1.5, Math.sin(b)).clone(), len, [4, 3, 2][L], 0.42, 0.02);
      ribbon(G.twig, br, bw, 0.0016, tw, sway, 0, 0.06, pc);
      for (let j = 0, m = Math.round([3.4, 2.4, 1.4][L] * (0.6 + r() * 0.8)); j < m; j++) { const kk = 0.3 + 0.6 * r(), d = tangent(br, kk); d.x += (r() - 0.5) * 1.3; d.y += (r() - 0.3) * 0.5; d.z += (r() - 0.5) * 1.3;
        ribbon(G.twig, wander(r, at(br, kk), d, len * (0.2 + r() * 0.35), 2, 0.4, 0.05), bw * 0.4, 0.0011, tw, sway, 0.05 * kk, 0.08, pc); }
    }
  }
}

// One card with its foot at p: `d` where it grows, `u` across, a bend at half way.
const _m = new V3();
function card(B, p, d, u, len, wid, q, drop, n, w1, w2, phase, ao0, ao1, flip) {
  const base = B.p.length / 3, ou = (q & 1) * 0.5, ov = (q >> 1) * 0.5, rows = drop ? 3 : 2;
  for (let k = 0; k < rows; k++) { const y = k / (rows - 1); _m.copy(p).addScaledVector(d, y * len); _m.y -= drop * y * y * len;
    for (const s of [0, 1]) { B.p.push(_m.x + u.x * (s - 0.5) * wid, _m.y + u.y * (s - 0.5) * wid, _m.z + u.z * (s - 0.5) * wid); B.n.push(n.x, n.y, n.z); B.uv.push(ou + 0.006 + (flip ? 1 - s : s) * 0.488, ov + 0.006 + y * 0.488); B.f.push(w1 + 0, w2 * y, phase, lerp(ao0, ao1, y)); }
    if (k) { const a = base + k * 2 - 2; B.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
}
// A young spruce: whorls of flat boughs, long below and short above, each hanging a little.
function spruce(t) {
  const r = rng(t.seed), L = lod(t), G = buckets[groupOf(t)], ph = r(), top = new V3(t.x + (r() - 0.5) * 0.04 * t.h, t.y + t.h, t.z + (r() - 0.5) * 0.04 * t.h), foot = new V3(t.x, t.y - 0.1, t.z);
  const sway = k => 0.05 * t.h * 0.3 * k * k, wide = t.h * (0.21 + r() * 0.05) + 0.18, d = new V3(), u = new V3(), n = new V3(), p = new V3();
  ribbon(G.twig, [foot, foot.clone().lerp(top, 0.5), top], t.r * 0.42, 0.003, [0.075, 0.055, 0.045], q => sway(sat((q.y - t.y) / t.h)), 0, 0, ph);
  const step = [0.115, 0.14, 0.24][L] * Math.max(1, t.h / 3.6); let turn = r() * TAU;
  for (let y = 0.10 + r() * 0.08; y < t.h - 0.05; y += step * lerp(1, 0.62, y / t.h)) {
    const k = y / t.h, reach = wide * Math.pow(1 - k, 0.82) + 0.09, m = Math.max(4, Math.round((L > 1 ? 7 : 9) * (1 - k * 0.45))); turn += 1.1;
    for (let i = 0; i < m; i++) { const a = turn + i / m * TAU + (r() - 0.5) * 0.7, up = lerp(-0.02, 0.8, k * k) + (r() - 0.5) * 0.34, len = reach * (0.52 + r() * 0.62), tw = (r() < 0.5 ? -1 : 1) * (0.25 + r() * 1.0);
      d.set(Math.cos(a), up, Math.sin(a)).normalize(); u.set(-Math.sin(a) * Math.cos(tw), Math.sin(tw), Math.cos(a) * Math.cos(tw)); n.set(Math.cos(a) * 0.75, 0.55 + k * 0.4, Math.sin(a) * 0.75).normalize();
      p.copy(foot).lerp(top, k + 0.02 + (r() - 0.5) * 0.03); card(G.leaf, p, d, u, len, len * 0.86 + 0.06, 2, lerp(0.34, 0.05, k) * (0.5 + r()), n, sway(k), 0.035, ph + i * 0.13, -0.15, 0.30 + 0.70 * r(), r() < 0.5); } }
  for (let i = 0; i < 2; i++) { const a = i * 1.57; p.copy(top); p.y -= 0.16; card(G.leaf, p, d.set(0, 1, 0), u.set(Math.cos(a), 0, Math.sin(a)), 0.27, 0.17, 2, 0, n.set(0, 1, 0), sway(1), 0.02, ph, 0.5, 1, false); }
}
// Lingonberry grows in mats with a clean edge, and climbs a little round a trunk.
export const lingon = (x, z) => ss(0.50, 0.62, vnoise(x * 0.30 + 40, z * 0.30 + 11) * 0.72 + vnoise(x * 1.1 + 3, z * 1.1) * 0.28);
function berries(count) {
  const r = rng(8080), d = new V3(), u = new V3(), n = new V3(), p = new V3(), trunks = TREES.filter(t => t.r > 0.04 && Math.hypot(t.x, t.z) < 26); let put = 0;
  for (let i = 0; put < count && i < count * 14; i++) {
    let x, z; if (r() < 0.22) { const t = trunks[Math.floor(r() * trunks.length)], a = r() * TAU, q = 0.22 + r() * 0.5; x = t.x + Math.cos(a) * q; z = t.z + Math.sin(a) * q; }
    else { const a = r() * TAU, q = 3.4 + Math.pow(r(), 0.72) * 22; x = Math.cos(a) * q; z = Math.sin(a) * q; if (r() > lingon(x, z)) continue; }
    if (F.rockness(x, z) > 0.42 || F.pathDist(x, z) < 1.0 || F.meadow(x, z) > 0.45 || Math.hypot(x - F.STONE.x, (z - F.STONE.z) * 1.3) < 1.0 || Math.hypot(x, z) < 3) continue;
    const far = Math.hypot(x, z), s = (0.24 + r() * 0.16) * (far > 14 ? 1.5 : 1), G = buckets[groupOf({ x, z })], a0 = r() * TAU, m = far > 14 ? 2 : 3, shade = r() * 0.5; p.set(x, groundHeight(x, z) - 0.02, z);
    for (let k = 0; k < m; k++) { const a = a0 + k / m * Math.PI, lean = (r() - 0.5) * 0.5; u.set(Math.cos(a), 0, Math.sin(a)); d.set(-Math.sin(a) * lean, 1, Math.cos(a) * lean).normalize(); n.set((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7).normalize();
      card(G.leaf, p, d, u, s, s * 2.1, 3, 0, n, 0, 0.018, r(), 0, 0.45 + shade, r() < 0.5); }
    put++; }
}

// THE SNAG, by hand. Coordinates are metres in the plane that faces the seat:
// x to the right, y up, z toward you.
function snag(t) {
  const r = rng(t.seed), G = buckets[groupOf(t)], ph = 0.4, k = t.h / 6.4, yaw = Math.atan2(-t.x, -t.z), cs = Math.cos(yaw), sn = Math.sin(yaw);
  const P = a => a.map(([x, y, z = 0]) => new V3(t.x + (x * cs + z * sn) * k, t.y + y * k, t.z + (-x * sn + z * cs) * k));
  const fine = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts); return c.getPoints(n); };
  const fr = (rs, n) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n * (rs.length - 1), a = Math.min(rs.length - 2, Math.floor(f)); return lerp(rs[a], rs[a + 1], f - a) * k; });
  const sway = p => 0.05 * Math.pow(sat((p.y - t.y) / t.h), 2), red = [0.80, 0.66, 0.60], base = [0.80, 0.82, 0.78];
  const limb = (a, rs, n, sides, o = {}) => { const pts = fine(P(a), n), s = r() * 9;
    tube(G.bark, pts, fr(rs, n), sides, { la: DEAD, lb: o.lb ?? DEAD, tiles: o.tiles || 1, u0: r(), v0: r(), phase: ph, cap: o.cap ?? 1.4, seamX: t.x, seamZ: t.z,
      lump: (i, q) => 1 + 0.10 * Math.sin(q * TAU * 3 + i * 0.55 + s) + 0.08 * Math.sin(q * TAU * 5 - i * 0.9 + s) + (o.lump ? o.lump(i / n, q) : 0),
      blend: o.blend || (() => 0), tint: o.tint || (() => red), sway: (i, p) => [sway(p), 0] }); return pts; };
  // the trunk: grey bark still holding on at the foot, bare red wood above
  limb([[0, -0.3], [-0.01, 0.0], [-0.02, 0.6], [0, 1.4], [0.02, 2.3, 0.02], [0.0, 3.1, 0.03], [-0.03, 3.9, 0.02], [-0.11, 4.45], [-0.18, 4.8]],
    [0.27, 0.235, 0.185, 0.17, 0.175, 0.165, 0.15, 0.13, 0.105], 34, 22, { lb: PLATE, tiles: 2, cap: 0.3,
      lump: (h, q) => 0.22 * Math.exp(-h * 16) * Math.sin(q * TAU * 4 + 1) + 0.16 * Math.exp(-Math.pow((h - 0.64) * 14, 2)) * Math.max(0, Math.sin(q * TAU + 0.6)),
      blend: (i, q) => ss(0.62, 0.30, i / 34 + 0.10 * Math.sin(q * TAU * 2 + 1) + 0.05 * Math.sin(q * TAU * 5)),
      tint: (i) => { const h = ss(0.25, 0.7, i / 34); return [lerp(base[0], red[0], h), lerp(base[1], red[1], h), lerp(base[2], red[2], h)]; } });
  // left limb, snapped at the top
  const left = limb([[-0.14, 4.6], [-0.30, 5.0, 0.05], [-0.50, 5.45, 0.10], [-0.70, 5.92, 0.08], [-0.86, 6.28, 0.04], [-0.95, 6.40]], [0.115, 0.095, 0.08, 0.066, 0.055, 0.03], 16, 12, { cap: 2.2 });
  // the middle stub with its knob
  limb([[-0.13, 4.55, -0.02], [-0.11, 5.1, -0.06], [-0.14, 5.55, -0.05], [-0.13, 5.9, -0.02], [-0.10, 6.02]], [0.09, 0.07, 0.062, 0.066, 0.085], 14, 12, { cap: 0.5 });
  // the knuckle on the right, and the limb that peeled off it and hangs
  limb([[0.02, 3.25, 0.03], [0.18, 3.72, 0.08], [0.34, 3.98, 0.10], [0.42, 4.26, 0.08], [0.40, 4.42, 0.05]], [0.12, 0.105, 0.095, 0.07, 0.035], 14, 12, { cap: 1.2 });
  const hang = limb([[0.35, 3.93, 0.09], [0.47, 4.03, 0.14], [0.60, 3.90, 0.18], [0.67, 3.62, 0.20], [0.665, 3.30, 0.15], [0.70, 3.02, 0.16], [0.60, 2.78, 0.20], [0.475, 2.62, 0.19], [0.40, 2.43, 0.23], [0.24, 2.36, 0.25], [0.12, 2.47, 0.27]],
    [0.07, 0.085, 0.108, 0.10, 0.118, 0.092, 0.10, 0.066, 0.055, 0.030, 0.006], 44, 14,
    { lb: FLAKE, lump: (h, q) => 0.16 * Math.sin(h * 41 + q * TAU * 2) * Math.sin(h * 17 + 1) + 0.10 * Math.sin(q * TAU * 4 - h * 60) - 0.22 * Math.max(0, Math.sin(q * TAU + 2.2 + h * 5)) ** 6,
      blend: (i, q) => (0.5 + 0.5 * Math.sin(q * TAU * 2 + i * 0.35)) * ss(0.05, 0.25, i / 44) * (1 - ss(0.75, 1, i / 44)), tint: (i, q) => { const g = 0.5 + 0.5 * Math.sin(q * TAU + i * 0.2); return [lerp(0.50, 0.72, g), lerp(0.50, 0.64, g), lerp(0.47, 0.58, g)]; } });
  const dark = [0.20, 0.12, 0.095], thin = (a, r0, r1, n) => { const pts = fine(P(a), n); ribbon(G.twig, pts, r0 * k, r1 * k, dark, sway, 0, 0.012, ph); return pts; };
  // the long arm reaching right, bent like wire
  const arm = [[0.38, 4.22, 0.06], [0.62, 4.52, 0.0], [0.95, 4.66, -0.1], [1.4, 4.70, -0.16], [1.85, 4.84, -0.1], [2.3, 4.72, -0.2], [2.7, 4.86, -0.15]];
  limb(arm, [0.05, 0.034, 0.028, 0.022, 0.016, 0.011, 0.005], 18, 8, { cap: 2, tint: () => [0.55, 0.42, 0.38] });
  const armP = fine(P(arm), 18);
  limb([[-0.16, 4.78], [-0.42, 4.86, 0.05], [-0.70, 4.84, 0.12], [-0.95, 4.80, 0.10]], [0.05, 0.035, 0.024, 0.01], 8, 8, { cap: 2 });
  for (const a of [[[-0.12, 4.35], [-0.45, 4.30, 0.1], [-0.72, 4.16, 0.14], [-0.95, 3.96, 0.1]], [[0.0, 3.4, 0.0], [-0.4, 3.50, 0.2], [-0.72, 3.56, 0.18]], [[0.02, 3.05, -0.1], [-0.35, 3.2, -0.3], [-0.6, 3.1, -0.5]],
    [[0.0, 2.65, 0.0], [0.3, 2.9, 0.3], [0.42, 3.15, 0.36]], [[0, 2.15, 0], [0.2, 2.3, -0.5], [0.3, 2.6, -0.7]]]) thin(a, 0.021, 0.005, 7);
  // splinters where the tops snapped
  for (const [x, y, w] of [[-0.93, 6.36, 0.05], [-0.10, 5.99, 0.075], [0.40, 4.36, 0.035]]) for (let i = 0; i < 9; i++) { const a = r() * TAU, p = P([[x + Math.cos(a) * w, y - 0.03, Math.sin(a) * w]])[0];
    ribbon(G.twig, wander(r, p, _q.set(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35).clone(), 0.05 + r() * 0.17, 2, 0.3, 0), 0.013 * k, 0.001, [0.30, 0.18, 0.13], sway, 0, 0, ph); }
  // curls at the broken tips
  for (let i = 0; i < 15; i++) { const p = at(left, 0.55 + 0.45 * r()), a = r() * TAU; ribbon(G.twig, wander(r, p, _q.set(Math.cos(a) - 0.5, r() * 0.9 - 0.2, Math.sin(a)).clone(), 0.25 + r() * 0.5, 7, 0.85, -0.09), 0.009 * k, 0.0025, dark, sway, 0, 0.02, ph); }
  for (let i = 0; i < 20; i++) { const g = 0.2 + 0.8 * r(), a = r() * TAU; ribbon(G.twig, wander(r, at(armP, g), _q.set(Math.cos(a), 0.3 + r() * 0.8, Math.sin(a)).clone(), 0.18 + r() * 0.5, 5, 0.75, 0.0), 0.0075 * k, 0.002, dark, sway, 0, 0.02, ph); }
  for (let i = 0; i < 9; i++) { const p = P([[-0.12 + r() * 0.08, 5.7 + r() * 0.35, 0]])[0], a = r() * TAU; ribbon(G.twig, wander(r, p, _q.set(Math.cos(a), r() * 0.6, Math.sin(a)).clone(), 0.12 + r() * 0.3, 4, 0.8, 0), 0.008 * k, 0.002, dark, sway, 0, 0.015, ph); }
}

// ---------------------------------------------------------------- materials
const eyeRay = () => normalize(positionWorld.sub(cameraPosition));
const sunDir = vec3(SUN.dir.x, SUN.dir.y, SUN.dir.z), day = LOOK.u.oneMinus();
const wDir = vec3(WIND.dx, 0, WIND.dz), wSide = vec3(-WIND.dz, 0, WIND.dx);

// How far a point has moved in the wind. w1 is metres of trunk sway, w2 metres
// of flutter; both come with the vertex so a twig stays on its branch.
const swayed = (p, w1, w2, phase) => { const g = windNode(p.x, p.z).toVar(), f = phase.mul(TAU);
  const lean = g.mul(sin(uTime.mul(0.85).add(f)).mul(0.28).add(0.72)), roll = g.mul(sin(uTime.mul(0.62).add(f.mul(1.7)))).mul(0.3);
  const fl = g.add(0.12), q = p.x.add(p.y).add(p.z).mul(0.9);
  return p.add(wDir.mul(lean.mul(w1))).add(wSide.mul(roll.mul(w1)))
    .add(vec3(sin(uTime.mul(1.9).add(f).add(q)).mul(0.6).add(g), sin(uTime.mul(1.5).add(f.mul(2.3)).add(q)).mul(0.5), sin(uTime.mul(1.7).add(f.mul(1.3)).sub(q)).mul(0.6)).mul(fl.mul(w2))); };
// Snow lies on what faces up and is driven onto what faces the wind.
const snowOn = (N, grit) => { const lie = N.y.mul(1.25), driven = dot(N, wDir).negate().mul(0.72).sub(0.10);
  return smoothstep(0.0, 0.22, max(lie, driven).add(grit).sub(mix(float(1.75), float(0.42), WINTER.u))); };
const SNOW = vec3(0.80, 0.84, 0.90);
// Low sun behind a thing lights its edge. Lambert cannot: at the outline the
// face is square to the light. Strongest looking into the sun, on the sun's side.
const rimOf = (N, ray, power) => { const nv = clamp(dot(N, ray).negate(), 0, 1), into = clamp(dot(ray, sunDir), 0, 1);
  return pow(nv.oneMinus(), power).mul(smoothstep(-0.55, 0.35, dot(N, sunDir))).mul(into); };

function barkMaterial(tex) {
  const m = new THREE.MeshLambertNodeMaterial(), lay = attribute('aLay', 'vec3'), sw = attribute('aSway', 'vec3');
  m.positionNode = swayed(attribute('position', 'vec3'), sw.x, sw.y, sw.z);
  m.castShadowPositionNode = attribute('position', 'vec3');   // the shadow map is static; so are its casters
  const N0 = normalize(attribute('normal', 'vec3')), A = normalize(attribute('aAxis', 'vec3')), Tn = normalize(cross(A, N0));
  const la = lay.x.add(0.5).floor(), lb = lay.y.add(0.5).floor();
  const ca = texture(tex.col, uv()).depth(la).toVar(), cb = texture(tex.col, uv()).depth(lb).toVar();
  const k = smoothstep(0.30, 0.70, lay.z.add(ca.a.sub(0.6).mul(-0.45)).add(cb.a.sub(0.5).mul(0.2))).toVar();
  const c = mix(ca, cb, k).toVar(), d = mix(texture(tex.nor, uv()).depth(la).xy, texture(tex.nor, uv()).depth(lb).xy, k).mul(2).sub(1);
  const N = normalize(N0.add(Tn.mul(d.x.mul(1.5))).add(A.mul(d.y.mul(1.5)))).toVar(), ray = eyeRay();
  const snow = snowOn(N, c.a.sub(0.5).mul(0.7)).toVar(), tint = attribute('aTint', 'vec3');
  m.normalNode = N.transformDirection(cameraViewMatrix);
  m.colorNode = mix(c.rgb.mul(tint), SNOW, snow);
  const rim = rimOf(normalize(N0.add(N.mul(0.6))), ray, 3.0).mul(c.a.mul(1.3).add(0.15));
  m.emissiveNode = SUN.color.mul(rim).mul(c.rgb.mul(1.6).add(vec3(0.16, 0.09, 0.04))).mul(day.mul(2.6));
  return m;
}
function twigMaterial(tex) {
  const m = new THREE.MeshLambertNodeMaterial({ transparent: true, side: THREE.DoubleSide, forceSinglePass: true }), ad = attribute('aDir', 'vec4'), ar = attribute('aRib', 'vec4');
  const p = swayed(attribute('position', 'vec3'), ar.y, ar.z, ar.w).toVar(), to = cameraPosition.sub(p).toVar(), dist = to.length().toVar(), V = to.div(dist);
  const S = normalize(cross(ad.xyz, V).add(vec3(1e-4, 2e-4, 1e-4))).toVar(), half = max(ar.x, dist.mul(uPx).mul(0.62)).toVar();
  m.positionNode = p.add(S.mul(ad.w.mul(half)));
  const cover = vertexStage(ar.x.div(half)), side = vertexStage(ad.w), vS = vertexStage(S), vF = vertexStage(normalize(cross(S, ad.xyz))), vV = vertexStage(V);
  const f = vF.mul(dot(vF, vV).sign()), N = normalize(vS.mul(side).add(f.mul(sqrt(max(float(0), side.mul(side).oneMinus()))))).toVar(), ray = eyeRay();
  // Once a twig is a pixel wide its round shading would sparkle; use the average instead.
  const wide = vertexStage(smoothstep(1.0, 3.5, ar.x.div(dist.mul(uPx)))), at = attribute('aTint', 'vec4');
  const grain = texture(tex.col, vec2(side.mul(0.045).add(at.w.mul(0.31)), at.w)).depth(4), tint = at.xyz.mul(dot(grain.rgb, vec3(0.8, 0.9, 0.7)).mul(1.9).pow(1.3));
  const flat = ad.y.mul(ad.y).oneMinus().max(0).sqrt(), snow = mix(smoothstep(0.35, 1.0, flat).mul(0.5), smoothstep(0.12, 0.55, N.y.add(dot(N, wDir).mul(-0.22))), wide).mul(WINTER.u);
  m.normalNode = normalize(mix(f.add(vec3(0, 0.12, 0)), N, wide)).transformDirection(cameraViewMatrix);
  m.colorNode = mix(tint, SNOW, snow);
  const into = clamp(dot(ray, sunDir), 0, 1), rim = mix(into.mul(into).mul(0.07), rimOf(N, ray, 3.0), wide);
  m.emissiveNode = SUN.color.mul(rim.mul(0.6).add(pow(into, 14).mul(0.10))).mul(tint.add(0.10)).mul(day.mul(2.0));
  m.opacityNode = cover;
  return m;
}
function needleMaterial(tex) {
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }), a = attribute('aFol', 'vec4');
  m.positionNode = swayed(attribute('position', 'vec3'), a.x, a.y, a.z);
  const t = texture(tex, uv()).toVar(), px = uv().mul(1024), lod = max(float(0), max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))).log2().mul(0.5));
  const face = normalize(cross(dFdx(positionWorld), dFdy(positionWorld))), ray = eyeRay(), edge = smoothstep(0.08, 0.34, abs(dot(face, ray)));
  const al = t.a.mul(lod.mul(0.02).add(0.98)).mul(edge).toVar();
  // near: crisp needles. far: the mip's own grey goes out as coverage, which is the soft edge a real crown has
  m.opacityNode = clamp(al.sub(0.5).mul(mix(float(2.4), float(1.0), smoothstep(0.0, 1.5, lod))).add(0.5), 0, 1);
  const N = normalize(attribute('normal', 'vec3')), g = windNode(positionWorld.x, positionWorld.z);
  const snow = smoothstep(0.42, 0.86, N.y.mul(0.22).add(uv().y.mul(2).fract().mul(0.42)).add(a.w.mul(0.14)).add(t.g.mul(1.6))).mul(WINTER.u).mul(0.72);
  // light goes through and around needles, so the dark side of a crown is never black
  m.normalNode = normalize(N.add(sunDir.mul(day.mul(0.42)))).transformDirection(cameraViewMatrix);
  // a gust turns the needles over, and their backs are paler
  m.colorNode = mix(t.rgb.mul(mix(float(0.50), float(1.16), a.w)).mul(vec3(1, 1, 0.98).add(vec3(0.24, 0.26, 0.24).mul(g))), SNOW, snow);
  const into = clamp(dot(ray, sunDir), 0, 1);
  m.emissiveNode = SUN.color.mul(t.rgb).mul(pow(into, 5).mul(0.75).add(into.mul(0.08))).mul(day);
  return m;
}
function ringMaterial(tex) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false }), k = attribute('aFar', 'float'), ray = eyeRay();
  const sunward = smoothstep(0.90, 0.995, dot(normalize(vec3(ray.x, 0, ray.z)), normalize(vec3(sunDir.x, 0, sunDir.z))));
  const a = texture(tex, uv()).a, up = uv().y;
  const dusk = mix(mix(vec3(0.12, 0.135, 0.125), vec3(0.085, 0.115, 0.095), smoothstep(0.35, 0.85, up)), vec3(0.020, 0.026, 0.040), LOOK.u);
  // away from the sun the far trunks are lit, not hazed
  const lit = SUN.color.mul(vec3(0.10, 0.058, 0.034)).mul(smoothstep(0.35, -0.8, dot(ray, sunDir))).mul(day);
  m.colorNode = mix(dusk.add(lit), SUN.haze, mix(k, k.mul(0.6).add(0.1), LOOK.u).add(smoothstep(0.45, 0.0, up).mul(0.30)));
  m.opacityNode = a.mul(mix(float(0.95), smoothstep(0.42, 0.05, up).mul(0.6).add(0.3), sunward));
  return m;
}

// ---------------------------------------------------------------- assembly
const f32 = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
function mesh(attrs, index, mat, name) {
  const g = new THREE.BufferGeometry(); for (const k in attrs) g.setAttribute(k, attrs[k]);
  const n = attrs.position.count; g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
  g.computeBoundingSphere(); g.boundingSphere.radius += 0.8; const m = new THREE.Mesh(g, mat); m.name = name; m.matrixAutoUpdate = false; return m;
}
export async function create(ctx) {
  const group = new THREE.Group(); group.name = 'trees';
  const aniso = Math.min(TIER.name === 'quest' ? 4 : 8, ctx.renderer.getMaxAnisotropy?.() ?? 8);
  const tex = barkTextures(aniso), bark = barkMaterial(tex), twig = twigMaterial(tex), leaf = needleMaterial(needleTexture(aniso));
  let hero = 0; for (let i = 0; i < GROUPS; i++) buckets[i] = empty();
  // Brush: thin poles that came up beside the pines, as they do. field.js does
  // not know them, so they keep off the path, the stone, the seat and the sun.
  const rb = rng(515), brush = [];
  for (const t of TREES) if (t.kind === 'pine') for (let i = 0; i < (rb() < 0.5 ? 1 : 2); i++) {
    const a = rb() * TAU, d = 0.5 + rb() * 1.1, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, h = 2.4 + rb() * 3.4, seed = (rb() * 1e9) | 0;
    if (Math.hypot(x, z) < 6.5 || Math.hypot(x, z) > 30 || F.pathDist(x, z) < 1.4 || Math.hypot(x - F.STONE.x, z - F.STONE.z) < 2.3 || (z < 0 && Math.abs(x + z * Math.tan(F.SUN_AZ)) < 1.3)) continue;
    brush.push({ kind: 'sapling', x, z, y: groundHeight(x, z), h, r: 0.009 + rb() * 0.012, lean: 0.05, dir: a, seed });
  }
  for (const t of brush) sapling(t);
  // And more pines at the sides and behind, past where you can walk.
  for (let n = 0, i = 0; n < Math.round(46 * D) && i < 900; i++) {
    const a = rb() * TAU, d = Math.sqrt(lerp(20 * 20, 36 * 36, rb())), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z < -8 && x < 12 || F.pathDist(x, z) < 1.6 || F.meadow(x, z) > 0.1 || TREES.some(t => t.r > 0.04 && Math.hypot(t.x - x, t.z - z) < 1.7)) continue;
    pine({ kind: 'pine', x, z, y: groundHeight(x, z), h: 12 + rb() * 6, r: 0.10 + rb() * 0.10, lean: rb() * 0.05, dir: rb() * TAU, seed: (rb() * 1e9) | 0 }); n++;
  }
  for (const t of F.SPRUCES) spruce(t);
  berries(Math.round(3000 * (0.4 + 0.6 * D)));
  for (const t of TREES) t.kind === 'pine' ? pine(t, hero++ < 2) : t.kind === 'birch' ? birch(t) : t.kind === 'snag' ? snag(t) : sapling(t);
  buckets.forEach((b, i) => {
    if (b.bark.i.length) { const m = mesh({ position: f32(b.bark.p, 3), normal: f32(b.bark.n, 3), aAxis: f32(b.bark.ax, 3), uv: f32(b.bark.uv, 2), aTint: f32(b.bark.c, 3), aLay: f32(b.bark.l, 3), aSway: f32(b.bark.s, 3) }, b.bark.i, bark, 'bark' + i);
      m.castShadow = m.receiveShadow = true; group.add(m); }
    if (b.twig.i.length) { const m = mesh({ position: f32(b.twig.p, 3), aDir: f32(b.twig.d, 4), aRib: f32(b.twig.r, 4), aTint: f32(b.twig.c, 4) }, thickFirst(b.twig), twig, 'twig' + i); m.renderOrder = -2; m.receiveShadow = true; group.add(m); }
    if (b.leaf.i.length) { const m = mesh({ position: f32(b.leaf.p, 3), normal: f32(b.leaf.n, 3), uv: f32(b.leaf.uv, 2), aFol: f32(b.leaf.f, 4) }, b.leaf.i, leaf, 'needles' + i); m.receiveShadow = true; group.add(m); }
  });
  buckets.length = 0;                                         // the JS copies are done with

  const rp = [], ru = [], rk = [], ri = [];                   // two rings, for a little parallax
  for (const [R, y0, h, rep, far, off] of [[60, -4, 23, 5, 0.58, 0.31], [45, -3, 17, 4, 0.36, 0]]) { const n = 48, b = rk.length;
    for (let i = 0; i <= n; i++) for (const y of [0, 1]) { const a = i / n * TAU; rp.push(Math.sin(a) * R, y0 + y * h, -Math.cos(a) * R); ru.push(i / n * rep + off, y); rk.push(far); }
    for (let i = 0; i < n; i++) { const a = b + i * 2; ri.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } }
  const ring = mesh({ position: f32(rp, 3), uv: f32(ru, 2), aFar: f32(rk, 1) }, ri, ringMaterial(ringTexture()), 'far-wood'); ring.renderOrder = -3; group.add(ring);
  ctx.scene.add(group);

  const cam = ctx.camera, size = new THREE.Vector2(), tris = group.children.reduce((s, m) => s + m.geometry.index.count / 3, 0);
  return { group, debug: { tris, parts: () => group.children.map(m => [m.name, m.geometry.index.count / 3]) },
    update() { // the size of a pixel is kept by place/eye.js
} };
}
