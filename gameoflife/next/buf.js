// The 2.0 drawing surface: a tall 180x320 picture held as plain numbers.
// Writing pixels straight into memory (rather than one fillRect each) is what
// lets a whole phone screen be dithered on every frame.
export const W = 180, H = 320;
// A tall phone shows more sky: rows above 0, down to TOP (negative). The ground
// stays at the bottom, so a scene is composed once and only its sky grows.
export let TOP = 0, ROWS = H;
export function setTall(extra) { extra = Math.max(0, Math.min(90, Math.round(extra))); const was = TOP; TOP = -extra || 0; ROWS = H + extra; return was !== TOP; }
export const at = (x, y) => (y - TOP) * W + x;

const HEX = new Map(), parse = h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
export const hex = s => { let c = HEX.get(s); if (c === undefined) HEX.set(s, c = parse(s)); return c; }; // asked for inside every loop, so worked out once
export const far = (a, b) => Math.sqrt(a * a + b * b); // hypot, without its price
export const mix = (a, b, t) => {
  if (t <= 0) return a; if (t >= 1) return b;
  const r = (a & 255) + ((b & 255) - (a & 255)) * t, g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * t,
    l = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * t;
  return (255 << 24 | l << 16 | g << 8 | r) >>> 0;
};
export const mul = (c, f) => (255 << 24 | Math.min(255, (c >> 16 & 255) * f) << 16 | Math.min(255, (c >> 8 & 255) * f) << 8 | Math.min(255, (c & 255) * f)) >>> 0;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const span = (t, a, b) => clamp((t - a) / (b - a));

// 8x8 ordered dither: finer steps than 1.0's 4x4, so big skies stay smooth
const B8 = new Float32Array(64);
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
  let v = 0; for (let b = 0; b < 3; b++) { const X = x >> b & 1, Y = y >> b & 1; v = v * 4 + ((X ^ Y) * 2 + Y); }
  B8[y * 8 + x] = (v + .5) / 64;
}
export const bay = (x, y) => B8[(y & 7) * 8 + (x & 7)];
export const hash = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), u = ease(x - X), v = ease(y - Y);
  return (hash(X, Y) * (1 - u) + hash(X + 1, Y) * u) * (1 - v) + (hash(X, Y + 1) * (1 - u) + hash(X + 1, Y + 1) * u) * v;
}
export const ramp = a => a.map(hex);
export const pick = (r, u, d) => r[Math.min(r.length - 1, Math.max(0, Math.floor(clamp(u) * (r.length - 1) + d)))];

export class Buf {
  constructor() { this.d = new Uint32Array(W * ROWS); }
  px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= TOP && x < W && y < H) this.d[at(x, y)] = c; }
  get(x, y) { x = clamp(x | 0, 0, W - 1); y = clamp(y | 0, TOP, H - 1); return this.d[at(x, y)]; }
  tint(x, y, c, a) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= TOP && x < W && y < H) { const i = at(x, y); this.d[i] = mix(this.d[i], c, a); } }
  rect(x, y, w, h, c) { for (let j = Math.max(TOP, Math.round(y)); j < Math.min(H, Math.round(y + h)); j++) this.d.fill(c, at(clamp(Math.round(x), 0, W), j), at(clamp(Math.round(x + w), 0, W), j)); }
  disc(cx, cy, r, c) { for (let y = Math.ceil(cy - r); y <= cy + r; y++) { const w = Math.sqrt(Math.max(0, r * r - (y - cy) ** 2)); for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) this.px(x, y, c); } }
  ring(cx, cy, r, c) { const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) this.px(cx + Math.cos(i / n * 6.2832) * r, cy + Math.sin(i / n * 6.2832) * r, c); }
  // a lit ball: light from the upper left, tones stippled into each other
  ball(cx, cy, r, tones, lift = 0) {
    for (let y = Math.ceil(cy - r); y <= cy + r; y++) for (let x = Math.ceil(cx - r); x <= cx + r; x++) {
      const dx = (x - cx) / r, dy = (y - cy) / r; if (dx * dx + dy * dy > 1) continue;
      this.px(x, y, pick(tones, .5 - dx * .34 - dy * .5 + lift, hash(x, y)));
    }
  }
  // light that adds to what is under it, thrown in dither
  glow(cx, cy, r, c, a = 1) {
    for (let y = Math.ceil(cy - r); y <= cy + r; y++) for (let x = Math.ceil(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) this.tint(x, y, c, a * Math.floor((1 - d) ** 2 * 6 + bay(x, y)) / 6);
    }
  }
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (w > 1.5) this.disc(x, y, w / 2, c); else this.px(x, y, c); } }
  poly(p, c) {
    const f = typeof c === 'function' ? c : () => c; let lo = 1e9, hi = -1e9; for (const q of p) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); }
    for (let y = Math.max(TOP, Math.floor(lo)); y <= Math.min(H - 1, hi); y++) {
      const xs = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[1] <= y + .5) !== (b[1] <= y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.round(xs[i])); x < Math.min(W, Math.round(xs[i + 1])); x++) this.d[at(x, y)] = f(x, y);
    }
  }
  // a tall gradient through [y, colour] stops, in many small stippled steps
  sky(stops, y0 = TOP, y1 = H) {
    for (let y = Math.max(TOP, y0); y < Math.min(H, y1); y++) for (let x = 0; x < W; x++) {
      const yy = y + (bay(x, y) - .5) * 9; let i = 0; while (i < stops.length - 2 && yy > stops[i + 1][0]) i++;
      const a = stops[i], b = stops[i + 1]; this.d[at(x, y)] = mix(a[1], b[1], Math.round(clamp((yy - a[0]) / (b[0] - a[0])) * 12) / 12);
    }
  }
  copy(b) { this.d.set(b.d); }
  // b laid over this one; empty pixels are 0. `bend` shifts a row sideways
  over(b, bend) { for (let y = TOP; y < H; y++) { const s = bend ? Math.round(bend(y)) : 0; for (let x = 0; x < W; x++) { const X = x - s; const c = b.d[at(X < 0 ? 0 : X >= W ? W - 1 : X, y)]; if (c) this.d[at(x, y)] = c; } } }
}
export const stops = a => a.map(([y, c]) => [y, hex(c)]);
export const blend = (a, b, t) => a.map((s, i) => [s[0] + (b[i][0] - s[0]) * t, mix(s[1], b[i][1], t)]);
