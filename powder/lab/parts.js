// What people built in the canyon: every beam, ring, tower and hull, as one
// list. The list is a distance (the walls the sleds hit, and what casts the
// shade) and it is a mesh (what you see). No three.js here: the worker that
// bakes the light reads the same list.
import { midX, halfW, floor } from './canyon.js?v=1';

// canyon.js reads this file too; its functions are ready by now, its constants are not
const PERIOD = 640, DEEP = 62;
const S = Math.sin, C = Math.cos;
const CREAM = [0.74, 0.68, 0.55], WHITE = [0.74, 0.74, 0.76], STEEL = [0.20, 0.21, 0.25], DARK = [0.055, 0.055, 0.075], RUST = [0.46, 0.17, 0.08], TEAL = [0.09, 0.24, 0.25];
export const CYAN = [0.30, 1.0, 0.92], AMBER = [1.0, 0.50, 0.13], RED = [1.0, 0.10, 0.06];
const PANEL = 0, CITY = 1, GLOW = 2, WORKS = 3;

const parts = [];
/** A box, `h` half sizes, turned by yaw then leaned over by roll. solid: it stops you and throws shade. */
const box = (x, y, z, h, col, kind = PANEL, o = {}) => parts.push({ t: 'box', x, y, z, h, col, kind, yaw: 0, roll: 0, solid: true, ...o });
/** A tube from a to b. r(t) may change along it. */
const tube = (a, b, r, col, kind = PANEL, o = {}) => parts.push({ t: 'tube', a, b, r: typeof r === 'number' ? () => r : r, rad: typeof r === 'number' ? r : o.rad, col, kind, n: 10, m: 2, solid: true, ...o });
/** A ring across the canyon. */
const ring = (x, y, z, R, r, col, kind = PANEL, o = {}) => parts.push({ t: 'ring', x, y, z, R, r, col, kind, yaw: 0, tilt: 0, n: 64, m: 10, a0: 0, a1: Math.PI * 2, solid: true, ...o });
const lit = { solid: false };
const heading = z => Math.atan2(midX(z - 4) - midX(z + 4), 8);

// ------------------------------------------------------- the start, z = -6
export const GATE = { z: -6, x: midX(-6), yaw: heading(-6), y: 20 };
{
  const { x, z, yaw } = GATE, c = C(yaw), s = S(yaw), W = 26;
  const at = (u, y, f, h, col, k, o) => box(x + u * c + f * s, y, z + u * s - f * c, h, col, k, { yaw, ...o });
  for (const e of [-1, 1]) {
    at(e * W, 9, 0, [2.0, 13, 3.2], CREAM); at(e * (W + 0.6), 27, 0, [1.3, 6, 2.0], STEEL, WORKS);
    at(e * (W - 2.1), 9, 2.4, [0.10, 9, 0.22], CYAN, GLOW, lit); at(e * W, 33.6, 0, [0.25, 0.6, 0.25], RED, GLOW, lit);
    at(e * (W - 5), 19.5, 0, [4, 0.5, 1.2], STEEL, WORKS, { roll: e * 0.75 });
  }
  at(0, 22.6, 0, [W + 1, 1.7, 1.9], CREAM); at(0, 25.2, 0, [W, 0.35, 0.35], STEEL, WORKS); at(0, 20.6, 0, [W - 3, 0.18, 0.5], AMBER, GLOW, lit);
  at(0, 18.4, -0.2, [7.6, 1.7, 0.7], DARK, WORKS);
}
// ------------------------------------------------ the ring you race through
{
  const z = -118, x = midX(z) + 1, yaw = heading(z) + 0.16;
  ring(x, 11, z, 34, 2.7, CREAM, PANEL, { yaw, tilt: 0.10, n: 96, m: 12 });
  ring(x, 11, z, 31.2, 0.22, CYAN, GLOW, { yaw, tilt: 0.10, n: 96, m: 5, a0: 0.12, a1: 2.1, ...lit });
  ring(x, 11, z, 31.2, 0.22, CYAN, GLOW, { yaw, tilt: 0.10, n: 40, m: 5, a0: 2.5, a1: 3.05, ...lit });
  for (let i = 0; i < 11; i++) {
    const a = 0.18 + i * 0.28, R = 34 + (i % 3 === 0 ? 1.6 : 0.4), u = C(a) * R, y = S(a) * R;
    box(x + u * C(yaw), 11 + y * C(0.10), z + u * S(yaw) + y * S(0.10), [2.3, 1.6 + (i % 2) * 1.2, 3.5], i % 4 === 1 ? RUST : STEEL, WORKS, { yaw, roll: a });
  }
}
// ------------------------------------------- the slot: ribs, lamps and pipes
export const RIBS = [];
for (let i = 0; i < 7; i++) {
  const z = -196 - i * 18, x = midX(z), R = halfW(z) + 4.2, yaw = heading(z); RIBS.push(z);
  ring(x, 8, z, R, 0.95, i % 3 === 1 ? RUST : STEEL, WORKS, { yaw, n: 40, m: 8, a0: -0.5, a1: Math.PI + 0.5 });
  ring(x, 8, z, R - 1.05, 0.13, i % 2 ? AMBER : CYAN, GLOW, { yaw, n: 32, m: 4, a0: 0.5, a1: Math.PI - 0.5, ...lit });
}
for (let i = 0; i < 12; i++) {
  const a = -186 - i * 11, b = a - 11.4;
  for (const [s, y, r, col] of [[-1, 17, 0.8, CREAM], [-1, 18.9, 0.45, RUST], [1, 21, 0.6, STEEL]]) tube([midX(a) + s * (halfW(a) + 0.6), y, a], [midX(b) + s * (halfW(b) + 0.6), y, b], r, col, i % 5 ? PANEL : WORKS);
}
// ------------------------------------------------- the bridge on the rim
export const BRIDGE = { z: 262, x: midX(262), y: 47, yaw: 0.16 };
{
  const { x, y, z, yaw } = BRIDGE, c = C(yaw), s = S(yaw);
  const at = (u, dy, f, h, col, k, o) => box(x + u * c + f * s, y + dy, z + u * s - f * c, h, col, k, { yaw, ...o });
  at(0, 0, 0, [62, 1.6, 7], WHITE); at(0, -2.6, 0, [62, 1.1, 2.6], STEEL, WORKS);
  for (const e of [-1, 1]) { at(0, 2.4, e * 6.7, [62, 0.8, 0.25], CREAM); at(0, -1.75, e * 6.2, [44, 0.10, 0.18], AMBER, GLOW, lit); }
  for (let i = -5; i <= 5; i++) at(i * 7.5, -3.6, 0, [0.5, 1.6, 6.4], STEEL, WORKS);
  for (const e of [-1, 1]) { at(e * 17, -12, 0, [1.4, 13, 4], CREAM, PANEL, { roll: e * -0.62 }); at(e * 26, 9, 0, [1.0, 9, 1.0], STEEL, WORKS); }
}
// ------------------------------------- the freighter that did not make it
{
  const z = 196, x = midX(z), a = [x - 34, 62, z + 20], b = [x + 25, 3, z - 10], at = t => a.map((v, i) => v + (b[i] - v) * t);
  const hull = t => 7.4 * (t < 0.12 ? 0.72 + t * 2.3 : t > 0.80 ? 1 - (t - 0.80) * 1.5 : 1);
  tube(a, b, hull, CREAM, PANEL, { n: 28, m: 26, rad: 7.2 });
  for (const t of [0.14, 0.17, 0.42, 0.45, 0.74]) tube(at(t), at(t + 0.018), 7.9, t === 0.42 ? RUST : STEEL, WORKS, { n: 28, solid: false });
  // the spine and the bridge deck, windows still lit
  tube(at(0.18).map((v, i) => v + [2.5, 6.6, 0][i]), at(0.60).map((v, i) => v + [2.5, 6.6, 0][i]), 2.0, STEEL, WORKS, { n: 8, m: 8 });
  tube(at(0.23).map((v, i) => v + [3.4, 8.4, 0][i]), at(0.35).map((v, i) => v + [3.4, 8.4, 0][i]), 2.4, TEAL, CITY, { n: 8, m: 3 });
  // its engines, up in the air behind it
  for (const [dx, dz] of [[-3, 4.5], [3, -4.5], [4, 4.5], [-4, -4]]) { const p = at(-0.09), q = at(0.09); tube([p[0] + dx, p[1] + dx * 0.9, p[2] + dz], [q[0] + dx, q[1] + dx * 0.9, q[2] + dz], t => 2.6 - 0.6 * t, WHITE, PANEL, { n: 18, m: 4, rad: 2.4 }); }
  tube(at(0.10).map((v, i) => v + [0, 0, 7.5][i]), at(0.72).map((v, i) => v + [0, 0, 7.7][i]), 0.12, AMBER, GLOW, { n: 5, m: 14, ...lit });
}
// --------------------------------------------------- the dock in the wall
export const PADS = [];
{
  const L = (z, u) => midX(z) - halfW(z) - u, R = (z, u) => midX(z) + halfW(z) + u;
  const tower = (x, z, w, d, y0, y1, col = CREAM, k = CITY) => box(x, (y0 + y1) / 2, z, [w, (y1 - y0) / 2, d], col, k);
  tower(L(120, 12), 120, 9, 15, -2, 38); tower(L(120, 11), 126, 7, 7, 38, 52, WHITE); tower(L(142, 9), 146, 7, 6, -2, 62, TEAL); tower(L(142, 9), 146, 4, 3.5, 62, 76);
  tower(L(98, 12), 97, 8, 7, -2, 27, WHITE); tower(L(98, 13), 97, 5, 4, 27, 44); tower(L(166, 9), 168, 6, 8, -2, 30); tower(R(136, 13), 140, 8, 10, 8, 40, CREAM); tower(R(112, 12), 108, 7, 9, 14, 34, TEAL);
  for (const [z, u, y, r] of [[112, 0, 19, 8.5], [140, 1, 30, 7], [92, 1, 12.5, 6]]) {
    const x = L(z, u); PADS.push([x, y + 0.7, z, r]);
    tube([x, y - 0.8, z], [x, y + 0.6, z], r, STEEL, WORKS, { n: 24, m: 1, cap: true, sq: true }); ringFlat(x, y + 0.75, z, r - 0.5, AMBER);
    box(x - r, y - 4, z, [r * 0.8, 0.6, 1.1], STEEL, WORKS, { roll: 0.62 });
  }
  // a crane out over the track, and what it is holding
  const cx = R(150, 8), cz = 158; tower(cx, cz, 1.8, 1.8, 0, 46, RUST, WORKS); box(cx - 15, 46, cz, [21, 1.0, 1.0], RUST, WORKS);
  tube([cx - 27, 46, cz], [cx - 27, 29, cz], 0.12, DARK, WORKS, { n: 5, solid: false }); box(cx - 27, 26.5, cz, [2.4, 2.4, 5], CREAM);
  // the hangar: light pouring out of the rock
  box(R(100, 4), 9, 84, [2.2, 7.5, 9], STEEL, WORKS); box(R(100, 1.7), 9, 84, [0.2, 6.2, 7.6], [0.42, 0.22, 0.09], GLOW, lit);
}
/** A flat glowing circle, for the pads. */
function ringFlat(x, y, z, R, col) { parts.push({ t: 'flat', x, y, z, R, r: 0.16, col, kind: GLOW, n: 40, m: 4, a0: 0, a1: Math.PI * 2, solid: false }); }
// ----------------------------------------------------- towers on the rim
export const MASTS = [];
for (const [z, s, u, h, w] of [[-52, 1, 20, 58, 7], [-66, 1, 34, 92, 9], [-168, -1, 22, 74, 8], [-150, -1, 40, 44, 11], [30, -1, 26, 84, 8], [52, -1, 42, 50, 12], [214, 1, 30, 70, 8], [300, -1, 24, 96, 9], [-250, 1, 26, 66, 8], [-306, 1, 38, 110, 10]]) {
  const x = midX(z) + s * (halfW(z) + u), y = DEEP - 6;
  box(x, y + h * 0.3, z, [w, h * 0.3, w * 0.8], CREAM, CITY); box(x + w * 0.2, y + h * 0.72, z, [w * 0.62, h * 0.14, w * 0.55], TEAL, CITY); box(x + w * 0.2, y + h * 0.93, z, [w * 0.3, h * 0.08, w * 0.3], WHITE, PANEL);
  tube([x + w * 0.2, y + h, z], [x + w * 0.2, y + h * 1.3, z], 0.35, STEEL, WORKS, { n: 5, solid: false }); MASTS.push([x + w * 0.2, y + h * 1.3 + 0.6, z]);
}
// posts for the lamps along both sides
for (let i = 0; i < PERIOD / 16; i++) for (const s of [-1, 1]) { const z = 312 - i * 16, x = midX(z) + s * halfW(z) * 0.98, y = floor(x, z); tube([x, y - 0.6, z], [x, y + 1.35, z], 0.14, STEEL, WORKS, { n: 5, m: 1, solid: false }); }
export const PARTS = parts;

// ------------------------------------------------------------ the distance
const CELL = 16, cells = Array.from({ length: PERIOD / CELL }, () => []);
for (const p of parts) if (p.solid) {
  let a, b; if (p.t === 'box') { const e = Math.hypot(...p.h); p.c = C(p.yaw); p.s = S(p.yaw); p.cr = C(p.roll); p.sr = S(p.roll); const d = Math.min(e, Math.abs(p.h[0] * p.s) + p.h[2] + p.h[1] * 0.3); a = p.z - d; b = p.z + d; }
  else if (p.t === 'tube') { a = Math.min(p.a[2], p.b[2]) - p.rad; b = Math.max(p.a[2], p.b[2]) + p.rad; p.d = p.b.map((v, i) => v - p.a[i]); p.dd = p.d.reduce((q, v) => q + v * v, 0); }
  else { const d = p.R * (Math.abs(S(p.yaw)) + Math.abs(S(p.tilt))) + p.r; a = p.z - d; b = p.z + d; p.c = C(p.yaw); p.s = S(p.yaw); p.ct = C(p.tilt); p.st = S(p.tilt); }
  for (let k = Math.floor((a - 10 + 320) / CELL); k <= Math.floor((b + 10 + 320) / CELL); k++) cells[((k % cells.length) + cells.length) % cells.length].push(p);
}
/** Distance to the nearest thing that was built, for a WORLD point. Ten metres is "far". */
export function works(x, y, zw) {
  const z = zw - PERIOD * Math.round(zw / PERIOD); let D = 10;
  for (const p of cells[Math.min(cells.length - 1, Math.floor((z + 320) / CELL))]) {
    let d;
    if (p.t === 'box') {
      const X = x - p.x, Y = y - p.y; let Z = z - p.z; Z -= PERIOD * Math.round(Z / PERIOD);
      const u = X * p.c + Z * p.s, w = -X * p.s + Z * p.c, q = u * p.cr + Y * p.sr, v = -u * p.sr + Y * p.cr;
      const a = Math.abs(q) - p.h[0], b = Math.abs(v) - p.h[1], c = Math.abs(w) - p.h[2];
      d = Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0);
    } else if (p.t === 'tube') {
      let Z = z - p.a[2]; Z -= PERIOD * Math.round(Z / PERIOD);
      const X = x - p.a[0], Y = y - p.a[1], t = (X * p.d[0] + Y * p.d[1] + Z * p.d[2]) / p.dd, k = t < 0 ? 0 : t > 1 ? 1 : t;
      if (p.sq) { const r = Math.hypot(X, Z) - p.rad, h = Math.abs(Y - p.d[1] / 2) - Math.abs(p.d[1]) / 2; d = Math.max(r, h); }
      else d = Math.hypot(X - p.d[0] * k, Y - p.d[1] * k, Z - p.d[2] * k) - p.rad;
    } else {
      const X = x - p.x, Y = y - p.y; let Z = z - p.z; Z -= PERIOD * Math.round(Z / PERIOD);
      const u = X * p.c + Z * p.s, w = -X * p.s + Z * p.c, v = Y * p.ct + w * p.st, n = -Y * p.st + w * p.ct;
      d = Math.hypot(Math.hypot(u, v) - p.R, n) - p.r;
    }
    if (d < D) D = d;
  }
  return D;
}

// ---------------------------------------------------------------- the mesh
/** pos, nor, col (rgb), kind; one lap. Faces are cut to about 3 m so the baked light has somewhere to sit. */
export function mesh() {
  const pos = [], nor = [], col = [], kind = [], uv = [], idx = [];
  const put = (p, n, P, a, b) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(...P.col); kind.push(P.kind); uv.push(a, b); return kind.length - 1; };
  for (const P of parts) {
    if (P.t === 'box') {
      const c = C(P.yaw), s = S(P.yaw), cr = C(P.roll), sr = S(P.roll), w = (q, v, f) => { const u = q * cr - v * sr, y = q * sr + v * cr; return [u * c - f * s, y, u * s + f * c]; };
      for (let ax = 0; ax < 3; ax++) for (const e of [-1, 1]) {
        const b = (ax + 1) % 3, d = (ax + 2) % 3, step = P.kind === GLOW ? 40 : 3.2, nb = Math.max(1, Math.round(2 * P.h[b] / step)), nd = Math.max(1, Math.round(2 * P.h[d] / step)), o = kind.length, n = [0, 0, 0]; n[ax] = e; const N = w(...n);
        for (let i = 0; i <= nb; i++) for (let j = 0; j <= nd; j++) {
          const q = [0, 0, 0]; q[ax] = e * P.h[ax]; q[b] = P.h[b] * (2 * i / nb - 1); q[d] = P.h[d] * (2 * j / nd - 1);
          const W = w(...q), A = ax === 1 ? q[0] : q[ax === 0 ? 2 : 0], B = ax === 1 ? q[2] : q[1];
          put([P.x + W[0], P.y + W[1], P.z + W[2]], N, P, A + P.x, B + P.y);
        }
        for (let i = 0; i < nb; i++) for (let j = 0; j < nd; j++) { const a = o + i * (nd + 1) + j, q = a + 1, r = a + nd + 1, t = r + 1; if (e > 0) idx.push(a, r, q, q, r, t); else idx.push(a, q, r, q, t, r); }
      }
    } else if (P.t === 'tube') {
      const d = P.b.map((v, i) => v - P.a[i]), L = Math.hypot(...d), D = d.map(v => v / L), up = Math.abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      let U = cross(up, D); const l = Math.hypot(...U); U = U.map(v => v / l); const V = cross(D, U), o = kind.length;
      const ringAt = (t, r, n) => { for (let j = 0; j <= P.n; j++) { const a = j / P.n * 2 * Math.PI, N = U.map((v, i) => v * C(a) + V[i] * S(a)); put(P.a.map((v, i) => v + d[i] * t + N[i] * r), n || N, P, a * P.rad, t * L); } };
      const strip = (o, up2) => { for (let j = 0; j < P.n; j++) { const a = o + j, b = a + 1, c = a + P.n + 1, e = c + 1; if (up2) idx.push(a, b, c, b, e, c); else idx.push(a, c, b, b, c, e); } };
      for (let i = 0; i <= P.m; i++) ringAt(i / P.m, P.r(i / P.m));
      for (let i = 0; i < P.m; i++) strip(o + i * (P.n + 1), true);
      // both ends closed; the inside of an engine is dark
      for (const t of [0, 1]) { const q = kind.length, n = D.map(v => t ? v : -v); ringAt(t, P.r(t), n); ringAt(t, 0, n); strip(q, !!t); }
    } else {
      const flat = P.t === 'flat', c = C(P.yaw || 0), s = S(P.yaw || 0), ct = C(P.tilt || 0), st = S(P.tilt || 0), o = kind.length;
      const w = (u, v, n) => { if (flat) return [u, n, v]; const y = v * ct - n * st, f = v * st + n * ct; return [u * c - f * s, y, u * s + f * c]; };
      for (let i = 0; i <= P.n; i++) for (let j = 0; j <= P.m; j++) {
        const a = P.a0 + (P.a1 - P.a0) * i / P.n, b = j / P.m * 2 * Math.PI, R = P.R + P.r * C(b);
        const p = w(C(a) * R, S(a) * R, P.r * S(b)), n = w(C(a) * C(b), S(a) * C(b), S(b));
        put([P.x + p[0], P.y + p[1], P.z + p[2]], n, P, a * P.R, b * P.r);
      }
      for (let i = 0; i < P.n; i++) for (let j = 0; j < P.m; j++) { const a = o + i * (P.m + 1) + j, b = a + 1, e = a + P.m + 1, f = e + 1; if (flat) idx.push(a, b, e, b, f, e); else idx.push(a, e, b, b, e, f); }
    }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), kind: new Float32Array(kind), uv: new Float32Array(uv), idx: new Uint32Array(idx) };
}
