// THE BLOCK (TURF 2.0). Every fight stands on its own piece of city, cut out of
// the ground and set down on a plain sky: paving and paint on top, two back
// walls, and the street's insides showing down the front. It replaces the
// photograph the grid used to be laid over.
//
// Painted once per fight into a buffer on the FIGURES' pixel grid (two pixels
// per board unit) and blitted under everything. No DOM and no canvas in here:
// `paintSlab` returns plain RGBA, so a bare-node gate can hold it.
import { dice } from './street.js?v=2';

export const PX = 2;                       // slab pixels per board unit
const TW = 32 * PX, TH = 16 * PX;          // one tile, in slab pixels
export const WALL = 50, DEPTH = 26;        // board units above the back edge, below the front
export const RIM_BACK = 0.62, RIM_FRONT = 0.3;  // tiles of pavement outside the grid

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const blend = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
const mul = (c, k) => c.map(v => Math.min(255, v * k));
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Smooth blotches, for wear, wet and moss.
const blot = (x, y, size, s) => {
  const gx = x / size, gy = y / size, ix = Math.floor(gx), iy = Math.floor(gy), f = t => t * t * (3 - 2 * t);
  const tx = f(gx - ix), ty = f(gy - iy), a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
};

const INK = hex('#17121f'), WARM = hex('#ffc46b'), SKYLIT = hex('#8fa6dc');
const BRICK = { base: hex('#a8523f'), lit: hex('#c96a4c'), dark: hex('#7c3a38'), seam: hex('#5c2c33') };

// ── one look per fight ─────────────────────────────────────────────
// ground: which surface a tile wears. paint: lines and markings on top of it,
// in tile units. left/right: the two back walls.
const court = (c, r) => (u, v) => {
  const x0 = 1.5, x1 = c - 2.5, y0 = 0.5, y1 = r - 1.5, near = (a, b, w = 0.055) => Math.abs(a - b) < w;
  const inX = u > x0 - 0.05 && u < x1 + 0.05, inY = v > y0 - 0.05 && v < y1 + 0.05;
  if (inX && (near(v, y0) || near(v, y1))) return '#f2ead6';
  if (inY && (near(u, x0) || near(u, x1))) return '#f2ead6';
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  if (inY && near(u, mx)) return '#f2ead6';
  if (near(Math.hypot(u - mx, v - my), 1.05, 0.06)) return '#f2ead6';
  for (const [e, d] of [[x0, 1], [x1, -1]]) {
    const a = (u - e) * d;
    if (a > -0.05 && a < 2.6 && (near(Math.abs(v - my), 1.1) || (near(a, 2.55) && Math.abs(v - my) < 1.1))) return '#f2ead6';
  }
  return null;
};
const zebra = (at, w) => (u, v) => (u > at && u < at + w && ((v * 1.6) % 1 + 1) % 1 < 0.5 ? '#ece6d8' : null);
const THEMES = {
  'the-yard': { ground: (x, y, c, r) => {
      if (x < 2 || y < 1 || x > c - 3 || y > r - 2) return 'paving';
      const my = (r - 1) / 2; return (x < 4 || x > c - 5) && Math.abs(y - my) < 1.4 ? 'key' : 'court'; },
    paint: court, left: 'school', right: 'school' },
  backlot: { ground: (x, y) => (y < 2 ? 'concrete' : 'cobble'), left: 'brick', right: 'garage' },
  'loading-dock': { ground: (x, y) => (y < 2 ? 'concrete' : 'asphalt'), left: 'concrete', right: 'dock',
    paint: () => (u, v) => (Math.abs(v - 1.62) < 0.1 ? (((u + v) * 2.4) % 1 < 0.5 ? '#f0b93a' : '#2a2430') : null) },
  warehouse: { ground: () => 'concrete', left: 'tin', right: 'tin',
    paint: (c, r) => (u, v) => ([1.5, c - 2.5].some(a => Math.abs(u - a) < 0.06) && v < r - 0.6 ? '#f0b93a' : null) },
  underpass: { ground: (x, y, c) => (x < 2 || x > c - 3 ? 'paving' : 'asphalt'), left: 'concrete', right: 'concrete',
    paint: c => (u, v) => (Math.abs(u - (c - 1) / 2) < 0.07 && ((v * 0.8) % 1 + 1) % 1 < 0.55 ? '#ece6d8' : null) },
  'the-crossing': { ground: (x, y, c, r) => (y < 2 || y > r - 3 ? 'paving' : 'asphalt'), left: 'brick', right: 'shops',
    paint: c => { const z = zebra((c - 1) / 2 - 1.1, 2.2); return (u, v) => z(u, v); }, rails: true },
  'the-depot': { ground: (x, y) => (hash(x, y, 4) < 0.2 ? 'cobble' : 'concrete'), left: 'tin', right: 'dock' },
};
export const themeOf = id => THEMES[id] || THEMES.backlot;
// What stands on the pavement behind the grid. Never in front: it would hide feet.
export function dressing(id, cols, rows) {
  const lamp = (x, y) => ({ x, y, art: 'lamp' });
  return [lamp(Math.round(cols * 0.3) + 0.5, -0.86), lamp(-0.86, Math.round(rows * 0.62) + 0.5), lamp(cols - 0.9, -0.86)];
}

/** @returns {{data:Uint8ClampedArray,w:number,h:number}} the block, on the layout's own box. */
export function paintSlab(id, grid, layout, seed = 7) {
  const theme = themeOf(id), { cols, rows } = grid, w = layout.width * PX, h = layout.height * PX;
  const data = new Uint8ClampedArray(w * h * 4), rnd = dice(seed + id.length * 131);
  const ox = layout.originX * PX, oy = layout.originY * PX;
  const set = (x, y, c, k = 1) => {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4; data[i] = c[0] * k; data[i + 1] = c[1] * k; data[i + 2] = c[2] * k; data[i + 3] = 255;
  };
  const get = (x, y) => { const i = (y * w + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  const at = (u, v) => ({ x: ox + (u - v) * TW / 2, y: oy + (u + v) * TH / 2 });
  const u0 = -0.5 - RIM_BACK, v0 = u0, u1 = cols - 0.5 + RIM_FRONT, v1 = rows - 0.5 + RIM_FRONT;
  const T = at(u0, v0), R = at(u1, v0), L = at(u0, v1), B = at(u1, v1);

  // ── the lights: the lamps on the back pavement, and the windows
  const lamps = dressing(id, cols, rows).filter(d => d.art === 'lamp').map(d => ({ u: d.x + (d.y < -0.5 ? 0 : 0.7), v: d.y + (d.y < -0.5 ? 0.7 : 0) }));
  const glow = (u, v) => { let g = 0; for (const l of lamps) g += Math.max(0, 1 - Math.hypot(u - l.u, v - l.v) / 3.6); return Math.min(1, g); };

  // ── the floor
  const paint = theme.paint && theme.paint(cols, rows);
  const wetAt = (x, y) => blot(x, y * 2, 46, seed * 7 + id.length * 13 + id.charCodeAt(4)) + blot(x, y * 2, 15, seed + 9) * 0.3;
  for (let y = Math.floor(T.y); y <= B.y; y++) for (let x = Math.floor(L.x); x <= R.x; x++) {
    const a = (x + 0.5 - ox) / (TW / 2), b = (y + 0.5 - oy) / (TH / 2), u = (a + b) / 2, v = (b - a) / 2;
    if (u < u0 || v < v0 || u > u1 || v > v1) continue;
    const gx = Math.round(u), gy = Math.round(v), on = gx >= 0 && gy >= 0 && gx < cols && gy < rows;
    const fu = u - gx + 0.5, fv = v - gy + 0.5, n = hash(x, y, 1), kind = on ? theme.ground(gx, gy, cols, rows) : 'kerb';
    let c, wear = blot(x, y * 2, 30, seed);
    const alt = (gx + gy) & 1;
    if (kind === 'court' || kind === 'key') {
      c = kind === 'court' ? hex(alt ? '#3f8f8c' : '#459a94') : hex(alt ? '#c9615a' : '#d26c60');
      if (wear > 0.68) c = blend(c, hex('#6b6a80'), 0.55); else if (n < 0.05) c = mul(c, 0.86); else if (n > 0.965) c = mul(c, 1.14);
    } else if (kind === 'paving' || kind === 'kerb') {
      const s = 2, su = (fu * s) % 1, sv = (fv * s) % 1, id2 = hash(Math.floor(u * s + 99), Math.floor(v * s + 99), 2);
      c = mul(hex('#9a8cae'), 0.9 + Math.floor(id2 * 4) * 0.055);
      if (su < 0.07 || sv < 0.07) c = hex('#5f5876'); else if (su < 0.14 || sv < 0.14) c = mul(c, 1.13);
      if (n > 0.985) c = mul(c, 0.8);
      if (kind === 'kerb') c = mul(c, 0.93);
    } else if (kind === 'cobble') {
      const row = Math.floor(v * 5 + 500), cu = u * 4 + (row & 1) * 0.5 + 400, su = cu % 1, sv = (v * 5 + 500) % 1;
      c = mul(hex('#8276a0'), 0.82 + Math.floor(hash(Math.floor(cu), row, 5) * 5) * 0.075);
      if (su < 0.13 || sv < 0.16) c = hex('#453e58'); else if (sv < 0.34) c = mul(c, 1.16);
    } else if (kind === 'concrete') {
      c = hex(alt ? '#978aa0' : '#a092a6');
      if ((gx % 2 === 0 && fu < 0.035) || (gy % 2 === 0 && fv < 0.035)) c = hex('#5c566a');
      if (wear > 0.62) c = mul(c, 0.89); if (n < 0.03) c = mul(c, 0.86); else if (n > 0.975) c = mul(c, 1.09);
    } else {                                              // asphalt
      c = hex(alt ? '#5f5680' : '#675d88');
      if (n < 0.1) c = mul(c, 0.88); else if (n > 0.93) c = mul(c, 1.16);
      if (wear > 0.66) c = mul(c, 0.88);
    }
    if (on && theme.rails && [rows / 2 - 1.05, rows / 2 + 0.05].some(k => Math.abs(v - k) < 0.05)) c = hex('#c4c8d8');
    const mark = on && paint && paint(u, v);
    if (mark && hash(x >> 1, y, 8) > (wear > 0.6 ? 0.45 : 0.1)) c = blend(c, hex(mark), 0.86);
    // Standing water keeps the sky. Hard edge, one bright lip.
    const wet = wetAt(x, y);
    if (on && kind !== 'kerb' && wet > 0.97) c = wet < 0.985 ? hex('#c3cdf2') : (x + y * 2) % 64 < 7 && wet > 1.02 ? hex('#a9b8ee') : wet > 1.1 ? hex('#5a63a6') : hex('#6b76b8');
    // The light, in three flat steps.
    const g = Math.floor(glow(u, v) * 3.99 + (hash(x >> 1, y >> 1, 6) - 0.5) * 0.5) / 4;
    c = blend(mul(c, 0.86 + g * 0.34), WARM, Math.max(0, g) * 0.2);
    const back = Math.min(u - u0, v - v0);                // the wall's own shadow
    if (back < 0.34) c = mul(blend(c, hex('#2c2350'), 0.42), 0.86);
    // The tile lines, so a square is always a square.
    if (on && (fu < 0.03 || fv < 0.03)) c = blend(c, hex('#241c3a'), 0.42);
    else if (on && (fu > 0.968 || fv > 0.968)) c = blend(c, hex('#ffffff'), 0.13);
    if (!on && ((gx === cols && fu < 0.05) || (gy === rows && fv < 0.05) || (gx === -1 && fu > 0.95 && gy >= 0) || (gy === -1 && fv > 0.95 && gx >= 0))) c = hex('#3c3354');
    set(x, y, c);
  }
  // Manholes, drains and cracks.
  const flat = [];
  for (let i = 0; i < 3; i++) flat.push({ u: 1 + Math.floor(rnd() * (cols - 2)), v: 1 + Math.floor(rnd() * (rows - 2)), r: i ? 0.2 : 0.27 });
  for (const m of flat) {
    const p = at(m.u, m.v), rx = Math.round(m.r * TW * 0.72), ry = Math.round(rx / 2);
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      const d = Math.hypot(x / rx, y / ry); if (d > 1) continue;
      set(p.x + x, p.y + y, d > 0.86 ? hex('#2b2438') : d > 0.7 ? hex('#8f8aa2') : ((x + y * 2) & 3) < 2 ? hex('#5b556c') : hex('#6f6982'));
    }
  }
  for (let i = 0; i < 7; i++) {
    let p = at(rnd() * (cols - 1), rnd() * (rows - 1)), a = rnd() * 6.28;
    for (let k = 0; k < 26 + rnd() * 30; k++) {
      const x = Math.round(p.x), y = Math.round(p.y), q = get(Math.min(w - 1, x), Math.min(h - 1, y)); set(x, y, mul(q, 0.62));
      a += (rnd() - 0.5) * 1.1; p = { x: p.x + Math.cos(a) * 1.3, y: p.y + Math.sin(a) * 0.65 };
      const uu = ((p.x - ox) / (TW / 2) + (p.y - oy) / (TH / 2)) / 2, vv = ((p.y - oy) / (TH / 2) - (p.x - ox) / (TW / 2)) / 2;
      if (uu < 0 || vv < 0 || uu > cols - 1 || vv > rows - 1) break;
    }
  }

  // ── the two back walls. s runs along the foot of the wall, z up it.
  const Z = WALL * PX;
  const side = (from, len, rise, k) => ({ len: Math.round(len), put: (s, z, c) => set(from.x + s, from.y + rise * Math.floor(s / 2) - z, c, k), base: s => from.y + rise * Math.floor(s / 2), x: s => from.x + s });
  const left = side(L, T.x - L.x, -1, 0.78), right = side(T, R.x - T.x, 1, 1);
  const box = (W, s0, z0, sw, zh, c) => { for (let s = Math.round(s0); s < s0 + sw; s++) for (let z = Math.round(z0); z < z0 + zh; z++) if (s >= 0 && s < W.len && z >= 0) { const v = typeof c === 'function' ? c(s - s0, z - z0) : c; if (v) W.put(s, z, v); } };
  const frame = (W, s, z, sw, zh, c) => { box(W, s - 2, z - 2, sw + 4, zh + 4, INK); box(W, s, z, sw, zh, c); };
  const pane = (W, s, z, sw, zh, on, seedling) => {
    frame(W, s, z, sw, zh, (a, b) => {
      if (a % Math.ceil(sw / 2) === 0 && a > 0) return hex(on ? '#8a4a32' : '#2a2440');
      if (b === Math.floor(zh / 2)) return hex(on ? '#8a4a32' : '#2a2440');
      if (!on) return hash(0, Math.floor((a + b) / 5), seedling) > 0.62 ? hex('#6d7cb8') : hex('#454a7c');
      return b > zh * 0.72 ? hex('#fff1b8') : hash(Math.floor(a / 3), 0, seedling) > 0.7 && b < zh * 0.5 ? hex('#c9763a') : hex('#ffcf6e');
    });
    box(W, s - 3, z - 5, sw + 6, 3, hex('#cfc6d8'));                                  // sill
  };
  const door = (W, s, zh, c) => { frame(W, s, 0, 24, zh, (a, b) => (a < 2 || a > 21 || b > zh - 3 ? mul(c, 0.75) : (b % 16 < 2 ? mul(c, 0.8) : c))); box(W, s + 18, zh * 0.45, 2, 4, hex('#f3d27a')); box(W, s - 1, zh + 6, 26, 3, hex('#3a3050')); box(W, s + 9, zh + 1, 6, 5, hex('#ffe9a6')); };
  const shutter = (W, s, sw, zh, c) => { frame(W, s, 0, sw, zh, (a, b) => (b % 6 === 0 ? mul(c, 0.66) : b % 6 === 1 ? mul(c, 1.14) : c)); box(W, s, 0, sw, 3, INK); };
  const TAGS = ['TURF', 'KALLIO', 'EI', 'SORKKA', '00530'];
  const GLYPH = { T: '111010010010010', U: '101101101101111', R: '110101110101101', F: '111100110100100', K: '101101110101101', A: '010101111101101', L: '100100100100111', I: '010010010010010', O: '111101101101111', E: '111100110100111', S: '111100111001111', 0: '111101101101111', 5: '111100110001110', 3: '111001011001111' };
  const tag = (W, s, z, word, c, k = 3) => {
    const each = (grow, col) => [...word].forEach((ch, i) => {
      for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (GLYPH[ch][r * 3 + q] === '1') box(W, s + i * k * 4 + q * k - grow, z + (4 - r) * k + (i & 1) * 2 - grow, k + grow * 2, k + grow * 2, col);
    });
    each(2, INK); each(0, c);
  };
  const skin = {
    brick: (s, z) => { const r = Math.floor(z / 5), o = (r & 1) * 5, q = (s + o) % 10; if (z % 5 === 0 || q === 0) return BRICK.seam; const n = hash(Math.floor((s + o) / 10), r, 3); return n > 0.8 ? BRICK.lit : n < 0.17 ? BRICK.dark : BRICK.base; },
    plaster: (s, z) => { const n = blot(s, z, 22, 12); if (n < 0.24) return skin.brick(s, z); return n < 0.29 ? hex('#8d6b62') : hash(s, z, 2) > 0.97 ? hex('#e7bd8c') : hex(z < 22 ? '#a96b5f' : '#d9a878'); },
    concrete: (s, z) => { if (s % 56 < 2 || z % 34 === 0) return hex('#5e5874'); if (s % 56 > 48 && s % 56 < 51 && z % 34 > 26 && z % 34 < 30) return hex('#4d4762'); return blot(s, z * 0.4, 13, 5) > 0.72 ? hex('#7c7590') : hex('#938ca6'); },
    tin: (s, z) => { const q = s % 8, c = q < 2 ? '#3f6480' : q < 5 ? '#6f9ab0' : '#5683a0'; return blot(s, z, 16, 31) > 0.74 ? hex(q < 2 ? '#7a4634' : '#b0673f') : z % 46 === 0 ? hex('#2f4a62') : hex(c); },
  };
  const build = (W, kind, n) => {
    const base = { school: skin.plaster, brick: skin.brick, garage: skin.brick, dock: skin.concrete, concrete: skin.concrete, tin: skin.tin, shops: skin.plaster }[kind];
    for (let s = 0; s < W.len; s++) for (let z = 0; z < Z; z++) W.put(s, z, z < 9 ? (z === 8 ? hex('#a79fb8') : hex('#5d5570')) : base(s, z));
    const step = 56, lots = Math.floor((W.len - 20) / step), off = Math.round((W.len - lots * step) / 2);
    for (let i = 0; i < lots; i++) {
      const s = off + i * step + 8, r = hash(i, n, seed), low = kind !== 'tin' && kind !== 'concrete';
      if (kind === 'garage' && i % 2 === 0) { shutter(W, s - 4, 46, 52, hex(['#5f8f86', '#c27a48', '#7a7fb0'][i % 3])); if (r > 0.4) tag(W, s, 16, TAGS[i % 3], hex(r > 0.7 ? '#ffe36a' : '#ff8fb0')); }
      else if (kind === 'dock' && i % 2 === 0) { shutter(W, s - 2, 44, 56, hex('#d8a23c')); box(W, s - 6, 0, 4, 60, (a, b) => hex((b >> 2) & 1 ? '#f0b93a' : '#2a2430')); }
      else if (kind === 'shops' && i % 2 === 0) { frame(W, s - 6, 12, 50, 34, (a, b) => (b < 4 ? hex('#8a4a32') : (a % 17 === 0 ? hex('#5c2f38') : hash(Math.floor(a / 5), Math.floor(b / 8), i) > 0.55 ? hex('#f59a56') : hex('#ffd982')))); box(W, s - 10, 50, 58, 10, (a) => hex((a >> 3) & 1 ? '#f4ecdc' : ['#d6524e', '#3f8f8c', '#7a5fb0'][i % 3])); box(W, s - 10, 48, 58, 2, INK); }
      else if (i % 4 === 1 && low) { door(W, s + 6, 46, hex(['#3f7f86', '#b8483f', '#5a6cb0'][n % 3])); }
      else if (kind === 'concrete' || kind === 'tin') { if (r > 0.55) tag(W, s - 4, 14 + r * 12, TAGS[(i + n) % TAGS.length], hex(['#ffe36a', '#ff7f9f', '#7fe0c8'][i % 3])); else if (r < 0.25) pane(W, s + 4, 50, 34, 18, true, i); }
      else pane(W, s + 5, 24, 30, 26, r > 0.42, i);
      if (low && kind !== 'shops' && Z > 90) { pane(W, s + 5, 70, 30, 20, hash(i, n, seed + 5) > 0.55, i + 9); }
      if (r < 0.3) { box(W, s + 47, 9, 4, Z - 14, hex('#3f3a58')); box(W, s + 48, 9, 1, Z - 14, hex('#8f8ab0')); }        // downpipe
      if (r > 0.82 && low) { frame(W, s + 38, 56, 13, 11, (a, b) => (b % 3 === 0 ? hex('#7f8aa0') : hex('#c6cede'))); }   // a box on the wall
    }
    for (let i = 0; i < 5; i++) { const s = 12 + hash(i, n, 77) * (W.len - 40), c = ['#f4ecdc', '#ffcf6e', '#7fd0c8', '#f08a8a'][i % 4]; if (kind !== 'tin') box(W, s, 13 + hash(i, n, 78) * 7, 8, 11, (a, b) => (a === 0 || b === 0 ? INK : b % 3 === 0 ? mul(hex(c), 0.7) : hex(c))); }   // bills
    // The cut top: a coping you look down on.
    const cope = 7;
    for (let s = 0; s < W.len; s++) { for (let z = Z; z < Z + cope; z++) W.put(s, z, z === Z ? INK : z < Z + 3 ? hex('#6a6284') : hex('#c9c1da')); W.put(s, Z + cope, INK); }
    for (let s = 0; s < W.len; s++) for (let z = 9; z < Z; z++) {     // the light on it, warmer near a lamp
      const p = { x: W.x(s) | 0, y: (W.base(s) - z) | 0 }; if (p.x < 0 || p.y < 0 || p.x >= w || p.y >= h) continue;
      const along = n ? s / (TW / 2) + u0 : v1 - s / (TW / 2);
      let g = 0; for (const l of dressing(id, cols, rows)) { const mine = n ? l.y < -0.5 : l.x < -0.5; if (mine) g = Math.max(g, 1 - Math.hypot(along - (n ? l.x : l.y), (z - 78) / 26) / 2.3); }
      g = Math.floor(Math.max(0, g) * 4) / 4;
      if (g > 0) set(p.x, p.y, blend(mul(get(p.x, p.y), 1 + g * 0.25), WARM, g * 0.24));
    }
  };
  build(left, theme.left, 0); build(right, theme.right, 1);
  for (let z = 0; z < Z + 8; z++) set(T.x, T.y - z, INK);

  // ── the cut front: kerb, road, brick, earth, and whatever runs through it
  const D = DEPTH * PX;
  const cut = (from, len, rise, k, n) => {
    for (let s = 0; s < len; s++) {
      const x = from.x + s, y = from.y + rise * Math.floor(s / 2);
      const deep = D - 9 - Math.floor(blot(s, n * 50, 19, 41) * 16) - (hash(s >> 2, n, 42) > 0.7 ? 3 : 0);
      for (let d = 0; d < deep; d++) {
        let c;
        if (d < 1) c = hex('#e6dff0'); else if (d < 8) c = s % 40 < 1 ? hex('#5f5876') : hex('#a79fb8'); else if (d < 9) c = INK;
        else if (d < 15) c = hash(s >> 1, d >> 1, 7) > 0.8 ? hex('#5d5668') : hex('#443e52');
        else if (d < 27) { const r = Math.floor((d - 15) / 4), q = (s + (r & 1) * 5) % 10; c = (d - 15) % 4 === 0 || q === 0 ? hex('#4b2733') : hash(Math.floor((s + (r & 1) * 5) / 10), r, 9) > 0.75 ? hex('#a85a48') : hex('#8a4540'); }
        else { const q = hash(s >> 2, d >> 1, 13); c = q > 0.9 ? hex('#a58a7a') : q > 0.72 ? hex('#5a3f48') : hex('#6f4c4a'); }
        // Services: a water main, a drain mouth, a cable that shows and goes.
        const run = s % 150;
        if (run > 30 && run < 96 && d > 17 && d < 24) c = d === 18 || d === 23 ? INK : d === 19 ? hex('#a8d8dc') : (run % 22 < 3 ? hex('#356f80') : hex('#4f9aa8'));
        if (run > 112 && run < 128) { const e = Math.hypot(run - 120, d - 24); if (e < 8) c = e > 6 ? hex('#a79fb8') : e > 5 ? INK : hex('#1d1830'); if (e < 5 && run > 117 && run < 122 && d > 24) c = hex('#7fc0d8'); }
        if (d === 31 + Math.round(Math.sin(s / 17) * 2)) c = hex('#e0763f');
        if (d > deep - 3) c = INK;
        set(x, y + d, c, d < 1 ? 1 : k);
      }
    }
  };
  cut(L, B.x - L.x, 1, 1, 0); cut(B, R.x - B.x, -1, 0.7, 1);
  for (let d = 2; d < 15; d++) set(B.x, B.y + d, hex('#e6dff0'), 0.75);

  // ── one dark line round the whole thing
  const edge = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (data[(y * w + x) * 4 + 3]) continue;
    if (data[(y * w + x - 1) * 4 + 3] || data[(y * w + x + 1) * 4 + 3] || data[((y - 1) * w + x) * 4 + 3] || data[((y + 1) * w + x) * 4 + 3]) edge.push(x, y);
  }
  for (let i = 0; i < edge.length; i += 2) set(edge[i], edge[i + 1], INK);
  return { data, w, h };
}
