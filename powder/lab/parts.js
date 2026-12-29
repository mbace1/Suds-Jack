// What people built in the canyon, and what they lost there: every beam, ring,
// tower and hull of a stretch, as one list. The list is a distance (the walls
// the sleds hit, and what casts the shade) and it is a mesh (what you see). No
// three.js here: the worker that bakes the light reads the same list.
//
// One builder a kind of place (canyon.js deals them). Inside a builder z runs
// 320 .. -320 over its own stretch; box, tube and ring put it on the track.
import * as Y from './canyon.js?v=4';

// canyon.js reads this file too; its functions are ready by now, its constants are not
const PERIOD = 640, DEEP = 62;
const S = Math.sin, C = Math.cos;
const CREAM = [0.74, 0.68, 0.55], WHITE = [0.74, 0.74, 0.76], STEEL = [0.20, 0.21, 0.25], DARK = [0.055, 0.055, 0.075], RUST = [0.46, 0.17, 0.08], TEAL = [0.09, 0.24, 0.25], WINE = [0.34, 0.07, 0.10], SLATE = [0.16, 0.17, 0.30];
export const CYAN = [0.30, 1.0, 0.92], AMBER = [1.0, 0.50, 0.13], RED = [1.0, 0.10, 0.06];
const PANEL = 0, CITY = 1, GLOW = 2, WORKS = 3;

let z0 = 0, now = null;
const midX = z => Y.midX(z + z0), halfW = z => Y.halfW(z + z0), floor = (x, z) => Y.floor(x, z + z0);
/** A box, `h` half sizes, turned by yaw then leaned over by roll. solid: it stops you and throws shade. */
const box = (x, y, z, h, col, kind = PANEL, o = {}) => now.parts.push({ t: 'box', x, y, z: z + z0, h, col, kind, yaw: 0, roll: 0, solid: true, ...o });
/** A tube from a to b. r(t) may change along it. */
const tube = (a, b, r, col, kind = PANEL, o = {}) => now.parts.push({ t: 'tube', a: [a[0], a[1], a[2] + z0], b: [b[0], b[1], b[2] + z0], r: typeof r === 'number' ? () => r : r, rad: typeof r === 'number' ? r : o.rad, col, kind, n: 10, m: 2, solid: true, ...o });
/** A ring across the canyon. */
const ring = (x, y, z, R, r, col, kind = PANEL, o = {}) => now.parts.push({ t: 'ring', x, y, z: z + z0, R, r, col, kind, yaw: 0, tilt: 0, n: 64, m: 10, a0: 0, a1: Math.PI * 2, solid: true, ...o });
/** A flat glowing circle, for the pads. */
const ringFlat = (x, y, z, R, col) => now.parts.push({ t: 'flat', x, y, z: z + z0, R, r: 0.16, col, kind: GLOW, n: 40, m: 4, a0: 0, a1: Math.PI * 2, solid: false });
const lit = { solid: false };
const heading = z => Math.atan2(midX(z - 4) - midX(z + 4), 8);
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ------------------------------------------------------------- the pieces
/** Where a hub's gate stands, for stretch n of the leg. */
export function gate(n) { const z = -6 - PERIOD * n; return { x: Y.midX(z), z, y: 20, yaw: Math.atan2(Y.midX(z - 4) - Y.midX(z + 4), 8) }; }
function gateway() {
  const GATE = { z: -6, x: midX(-6), yaw: heading(-6) };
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
/** A racing ring from the old days. */
function ringway(z, R, o = {}) {
  const x = midX(z) + (o.off || 0), y = o.y ?? 11, yaw = heading(z) + (o.yaw ?? 0.16), tilt = o.tilt ?? 0.10, a0 = o.a0 ?? 0, a1 = o.a1 ?? 2 * Math.PI, col = o.col || CREAM, on = o.on || CYAN, some = f => a0 + (a1 - a0) * f;
  ring(x, y, z, R, 2.7, col, PANEL, { yaw, tilt, n: 96, m: 12, a0, a1 });
  if (!o.dead) { ring(x, y, z, R - 2.8, 0.22, on, GLOW, { yaw, tilt, n: 96, m: 5, a0: Math.max(a0, 0.12), a1: Math.min(a1, 2.1), ...lit }); if (a1 > 3.05) ring(x, y, z, R - 2.8, 0.22, on, GLOW, { yaw, tilt, n: 40, m: 5, a0: 2.5, a1: 3.05, ...lit }); }
  for (let i = 0; i < 11; i++) {
    const a = o.a0 === undefined ? 0.18 + i * 0.28 : some((i + 0.5) / 11), q = R + (i % 3 === 0 ? 1.6 : 0.4), u = C(a) * q, v = S(a) * q; if (y + v < 1) continue;
    box(x + u * C(yaw), y + v * C(tilt), z + u * S(yaw) + v * S(tilt), [2.3, 1.6 + (i % 2) * 1.2, 3.5], i % 4 === 1 ? RUST : STEEL, WORKS, { yaw, roll: a });
  }
}
/** Ribs, lamps and pipes, from a to b down a slot. */
function gallery(a, b, step, r) {
  let i = 0; for (let z = a; z > b; z -= step, i++) {
    const x = midX(z), R = halfW(z) + 4.2, yaw = heading(z);
    ring(x, 8, z, R, 0.95, i % 3 === 1 ? RUST : STEEL, WORKS, { yaw, n: 40, m: 8, a0: -0.5, a1: Math.PI + 0.5 });
    ring(x, 8, z, R - 1.05, 0.13, i % 2 ? AMBER : CYAN, GLOW, { yaw, n: 32, m: 4, a0: 0.5, a1: Math.PI - 0.5, ...lit });
  }
  i = 0; for (let z = a + 10; z > b - 6; z -= 11, i++) for (const [s, y, q, col] of [[-1, 17, 0.8, CREAM], [-1, 18.9, 0.45, RUST], [1, 21, 0.6, STEEL]]) tube([midX(z) + s * (halfW(z) + 0.6), y, z], [midX(z - 11.4) + s * (halfW(z - 11.4) + 0.6), y, z - 11.4], q, col, i % 5 ? PANEL : WORKS);
}
/** A bridge from rim to rim, or lower down between two walls. The train runs on the first of a stretch. */
function span(z, y, yaw, W = 62) {
  const x = midX(z); now.bridges.push({ x, y, z: z + z0, yaw });
  const c = C(yaw), s = S(yaw);
  const at = (u, dy, f, h, col, k, o) => box(x + u * c + f * s, y + dy, z + u * s - f * c, h, col, k, { yaw, ...o });
  at(0, 0, 0, [W, 1.6, 7], WHITE); at(0, -2.6, 0, [W, 1.1, 2.6], STEEL, WORKS);
  for (const e of [-1, 1]) { at(0, 2.4, e * 6.7, [W, 0.8, 0.25], CREAM); at(0, -1.75, e * 6.2, [W * 0.7, 0.10, 0.18], AMBER, GLOW, lit); }
  for (let i = -5; i <= 5; i++) at(i * 7.5, -3.6, 0, [0.5, 1.6, 6.4], STEEL, WORKS);
  for (const e of [-1, 1]) { at(e * 17, -12, 0, [1.4, 13, 4], CREAM, PANEL, { roll: e * -0.62 }); at(e * 26, 9, 0, [1.0, 9, 1.0], STEEL, WORKS); }
}
/** A freighter that did not make it: nose in the sand on side s, its engines k of the way up the rock. */
function freighter(z, s = 1, k = 1, CREAM = [0.74, 0.68, 0.55]) {
  const x = midX(z), a = [x - s * 34 * k, 62 * k, z + 20 * k], b = [x + s * 25, 3, z - 10], at = t => a.map((v, i) => v + (b[i] - v) * t);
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
const tower = (x, z, w, d, y0, y1, col = CREAM, k = CITY) => box(x, (y0 + y1) / 2, z, [w, (y1 - y0) / 2, d], col, k);
const L = (z, u) => midX(z) - halfW(z) - u, R = (z, u) => midX(z) + halfW(z) + u;
/** A landing pad out of the wall. */
function pad(x, y, z, r, s = -1) {
  now.pads.push([x, y + 0.7, z + z0, r]);
  tube([x, y - 0.8, z], [x, y + 0.6, z], r, STEEL, WORKS, { n: 24, m: 1, cap: true, sq: true }); ringFlat(x, y + 0.75, z, r - 0.5, AMBER);
  box(x + s * r, y - 4, z, [r * 0.8, 0.6, 1.1], STEEL, WORKS, { roll: -s * 0.62 });
}
function dock() {
  tower(L(120, 12), 120, 9, 15, -2, 38); tower(L(120, 11), 126, 7, 7, 38, 52, WHITE); tower(L(142, 9), 146, 7, 6, -2, 62, TEAL); tower(L(142, 9), 146, 4, 3.5, 62, 76);
  tower(L(98, 12), 97, 8, 7, -2, 27, WHITE); tower(L(98, 13), 97, 5, 4, 27, 44); tower(L(166, 9), 168, 6, 8, -2, 30); tower(R(136, 13), 140, 8, 10, 8, 40, CREAM); tower(R(112, 12), 108, 7, 9, 14, 34, TEAL);
  for (const [z, u, y, r] of [[112, 0, 19, 8.5], [140, 1, 30, 7], [92, 1, 12.5, 6]]) pad(L(z, u), y, z, r);
  // a crane out over the track, and what it is holding
  const cx = R(150, 8), cz = 158; tower(cx, cz, 1.8, 1.8, 0, 46, RUST, WORKS); box(cx - 15, 46, cz, [21, 1.0, 1.0], RUST, WORKS);
  tube([cx - 27, 46, cz], [cx - 27, 29, cz], 0.12, DARK, WORKS, { n: 5, solid: false }); box(cx - 27, 26.5, cz, [2.4, 2.4, 5], CREAM);
  // the hangar: light pouring out of the rock
  box(R(100, 4), 9, 84, [2.2, 7.5, 9], STEEL, WORKS); box(R(100, 1.7), 9, 84, [0.2, 6.2, 7.6], [0.42, 0.22, 0.09], GLOW, lit);
}
/** Towers on the rim. */
function rim(list) {
  for (const [z, s, u, h, w] of list) {
    const x = midX(z) + s * (halfW(z) + u), y = DEEP - 6;
    box(x, y + h * 0.3, z, [w, h * 0.3, w * 0.8], CREAM, CITY); box(x + w * 0.2, y + h * 0.72, z, [w * 0.62, h * 0.14, w * 0.55], TEAL, CITY); box(x + w * 0.2, y + h * 0.93, z, [w * 0.3, h * 0.08, w * 0.3], WHITE, PANEL);
    tube([x + w * 0.2, y + h, z], [x + w * 0.2, y + h * 1.3, z], 0.35, STEEL, WORKS, { n: 5, solid: false }); now.masts.push([x + w * 0.2, y + h * 1.3 + 0.6, z + z0]);
  }
}
const towers = (r, n) => rim(Array.from({ length: n }, () => [290 - 580 * r(), r() < 0.5 ? -1 : 1, 24 + 22 * r(), 40 + 66 * r(), 6 + 5 * r()]));
/** A scatter of hull plates and cases half under the sand, out toward the walls. */
function junk(r, a, b, n) {
  for (let i = 0; i < n; i++) { const z = a + (b - a) * r(), s = r() < 0.5 ? -1 : 1, x = midX(z) + s * halfW(z) * (0.62 + 0.26 * r()), h = [0.8 + 2.6 * r(), 0.3 + 1.1 * r(), 0.8 + 2.0 * r()]; box(x, floor(x, z) + h[1] * 0.35, z, h, pick(r, [CREAM, RUST, STEEL, SLATE]), r() < 0.5 ? PANEL : WORKS, { yaw: r() * 3, roll: (r() - 0.5) * 0.9 }); }
}

// ------------------------------------------------------------- the places
const BUILD = {
  hub(r, first) {
    gateway(); ringway(-118, 34, { off: 1 }); gallery(-196, -306, 18, r); span(262, 47, 0.16); freighter(196); dock();
    rim([[-52, 1, 20, 58, 7], [-66, 1, 34, 92, 9], [-168, -1, 22, 74, 8], [-150, -1, 40, 44, 11], [30, -1, 26, 84, 8], [52, -1, 42, 50, 12], [214, 1, 30, 70, 8], [300, -1, 24, 96, 9], [-250, 1, 26, 66, 8], [-306, 1, 38, 110, 10]]);
  },
  // nothing in the way of the turns: only what tells you where they go
  carve(r) { for (let z = 240; z > -260; z -= 96) { const s = midX(z + 40) + midX(z - 40) < 2 * midX(z) ? 1 : -1, x = midX(z) + s * (halfW(z) + 5); tower(x, z, 1.6, 1.6, -2, 26 + 12 * r(), pick(r, [RUST, WINE, SLATE]), WORKS); box(x - s * 3, 25, z, [4, 0.8, 1.2], STEEL, WORKS); box(x - s * 7.2, 25, z, [0.3, 1.1, 1.5], AMBER, GLOW, lit); } towers(r, 4); },
  stacks(r) { towers(r, 3); span(-262, 44, (r() - 0.5) * 0.5); },
  wreck(r) {
    const s = r() < 0.5 ? -1 : 1; freighter(120 + 30 * r(), s, 1, pick(r, [CREAM, WHITE, SLATE])); freighter(-60 - 30 * r(), -s, 0.72, pick(r, [WINE, TEAL, RUST])); junk(r, 190, -190, 26); towers(r, 2);
    // the back half of a third, on end against the rock
    const z = -205, x = midX(z) + s * (halfW(z) + 1); tube([x - s * 5, -4, z], [x + s * 6, 44, z - 8], t => 6.4 - 1.2 * t, STEEL, PANEL, { n: 24, m: 14, rad: 6 }); tube([x + s * 5.7, 42.6, z - 7.7], [x + s * 6.3, 45.4, z - 8.3], 5.6, DARK, WORKS, { n: 24, m: 1, solid: false });
  },
  slot(r) { const a = 190 - 20 * r(); gallery(a, a - 130, 16 + 5 * r(), r); gallery(-60, -200, 16 + 5 * r(), r); for (const z of [30, 0, -30]) { box(midX(z), 30 + 8 * r(), z, [halfW(z) + 8, 1.4, 2.2], pick(r, [CREAM, RUST]), WORKS, { yaw: heading(z) + (r() - 0.5) * 0.3 }); } },
  arches(r) { towers(r, 3); for (const z of [150, -40]) { const s = r() < 0.5 ? -1 : 1; pad(s < 0 ? L(z, 0) : R(z, 0), 14 + 14 * r(), z, 6 + 2 * r(), s); } },
  // the race ran here before there was a race. Most of the lights are out
  rings(r) { let i = 0; for (let z = 215; z > -235; z -= 62 + 14 * r(), i++) { const q = r(), whole = q < 0.45, a = r() * 1.2; ringway(z, 31 + 7 * r(), { y: whole ? 11 : 4 + 5 * r(), yaw: (r() - 0.5) * 0.7, tilt: (r() - 0.5) * 0.5, off: (r() - 0.5) * 6, dead: q > 0.7, col: pick(r, [CREAM, WHITE, RUST, SLATE]), on: i % 2 ? AMBER : CYAN, ...(whole ? {} : { a0: -0.4 + a, a1: 2.3 + a }) }); } junk(r, 200, -200, 12); towers(r, 2); },
  town(r) {
    for (const s of [-1, 1]) for (let z = 232; z > -240; z -= 17 + 12 * r()) {
      const at = s < 0 ? L : R, h = 16 + 34 * r() * (0.5 + r()), w = 5 + 4 * r(), d = 5 + 5 * r(), y = r() < 0.25 ? 9 + 6 * r() : -2, col = pick(r, [CREAM, WHITE, TEAL, CREAM, RUST, SLATE]);
      tower(at(z, w + 1 + 3 * r()), z, w, d, y, y + h, col); if (r() < 0.6) tower(at(z, w + 5), z - 2, w * 0.6, d * 0.6, y + h, y + h * (1.2 + 0.5 * r()), pick(r, [CREAM, TEAL, WHITE]));
      if (r() < 0.35) box(at(z, 0.6), y + h * 0.4 + 3, z, [0.2, 1.4 + 2 * r(), d * 0.5], pick(r, [CYAN, AMBER, RED]), GLOW, lit);
    }
    for (let z = 180; z > -200; z -= 60 + 40 * r()) { const y = 21 + 20 * r(), yaw = heading(z) + (r() - 0.5) * 0.4, W = halfW(z) + 9; box(midX(z), y, z, [W, 1.2, 2.4], pick(r, [CREAM, STEEL, RUST]), WORKS, { yaw }); box(midX(z), y + 2.6, z, [W, 1.4, 2.0], pick(r, [CREAM, TEAL]), CITY, { yaw }); box(midX(z), y - 1.35, z, [W * 0.8, 0.1, 0.2], pick(r, [AMBER, CYAN]), GLOW, { yaw, ...lit }); }
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, z = 170 - i * 95 - 20 * r(); pad(s < 0 ? L(z, 0) : R(z, 0), 12 + 16 * r(), z, 5.5 + 2 * r(), s); }
    towers(r, 4);
  },
  melt(r) { towers(r, 4); for (const [z, R, on] of Y.GATES) ringway(z, R, { y: 10, on: on === 1 ? CYAN : AMBER }); },
  sea(r) { freighter(60, 1, 0.8, WINE); towers(r, 5); },
  rollers(r) { freighter(-10 - 40 * r(), r() < 0.5 ? -1 : 1, 0.5, SLATE); towers(r, 3); junk(r, 200, -200, 8); },
};

// what is made is kept until the leg changes. `var`: canyon.js calls forget() before this file has run
var made = new Map(), cells = new Map();
export function forget() { made = new Map(); cells = new Map(); }
const CELL = 16;
/** Everything built on stretch n: { parts, masts, pads, bridges }. */
export function built(n) {
  let b = made.get(n); if (b) return b;
  const was = [z0, now], t = Y.stretch(n); z0 = -PERIOD * n; now = b = { parts: [], masts: [], pads: [], bridges: [] }; made.set(n, b);
  BUILD[Y.placeAt(t)](Y.dice(t * 17 + 9), n);
  // posts for the lamps along both sides
  for (let i = 0; i < PERIOD / 16; i++) for (const s of [-1, 1]) { const z = 312 - i * 16, x = midX(z) + s * halfW(z) * 0.98, y = floor(x, z); tube([x, y - 0.6, z], [x, y + 1.35, z], 0.14, STEEL, WORKS, { n: 5, m: 1, solid: false }); }
  for (const p of b.parts) if (p.solid) {
    let a, b; if (p.t === 'box') { const e = Math.hypot(...p.h); p.c = C(p.yaw); p.s = S(p.yaw); p.cr = C(p.roll); p.sr = S(p.roll); const d = Math.min(e, Math.abs(p.h[0] * p.s) + p.h[2] + p.h[1] * 0.3); a = p.z - d; b = p.z + d; }
    else if (p.t === 'tube') { a = Math.min(p.a[2], p.b[2]) - p.rad; b = Math.max(p.a[2], p.b[2]) + p.rad; p.d = p.b.map((v, i) => v - p.a[i]); p.dd = p.d.reduce((q, v) => q + v * v, 0); }
    else { const d = p.R * (Math.abs(S(p.yaw)) + Math.abs(S(p.tilt))) + p.r; a = p.z - d; b = p.z + d; p.c = C(p.yaw); p.s = S(p.yaw); p.ct = C(p.tilt); p.st = S(p.tilt); }
    for (let k = Math.floor((a - 10) / CELL); k <= Math.floor((b + 10) / CELL); k++) { let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(p); }
  }
  [z0, now] = was; return b;
}
/** Distance to the nearest thing that was built, for a WORLD point. Ten metres is "far". */
export function works(x, y, z) {
  let D = 10; const n = Y.tileAt(z), q = 320 - z - PERIOD * n;                    // how far into its stretch: near an end, the neighbour's things reach over
  if (!made.has(n)) built(n); if (q < 60 && n > Y.FIRST && !made.has(n - 1)) built(n - 1); if (q > PERIOD - 60 && n < Y.FIRST + Y.TILES - 1 && !made.has(n + 1)) built(n + 1);
  const near = cells.get(Math.floor(z / CELL)); if (!near) return D;
  for (const p of near) {
    let d;
    if (p.t === 'box') {
      const X = x - p.x, Y = y - p.y; const Z = z - p.z;
      const u = X * p.c + Z * p.s, w = -X * p.s + Z * p.c, q = u * p.cr + Y * p.sr, v = -u * p.sr + Y * p.cr;
      const a = Math.abs(q) - p.h[0], b = Math.abs(v) - p.h[1], c = Math.abs(w) - p.h[2];
      d = Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0);
    } else if (p.t === 'tube') {
      const Z = z - p.a[2];
      const X = x - p.a[0], Y = y - p.a[1], t = (X * p.d[0] + Y * p.d[1] + Z * p.d[2]) / p.dd, k = t < 0 ? 0 : t > 1 ? 1 : t;
      if (p.sq) { const r = Math.hypot(X, Z) - p.rad, h = Math.abs(Y - p.d[1] / 2) - Math.abs(p.d[1]) / 2; d = Math.max(r, h); }
      else d = Math.hypot(X - p.d[0] * k, Y - p.d[1] * k, Z - p.d[2] * k) - p.rad;
    } else {
      const X = x - p.x, Y = y - p.y; const Z = z - p.z;
      const u = X * p.c + Z * p.s, w = -X * p.s + Z * p.c, v = Y * p.ct + w * p.st, n = -Y * p.st + w * p.ct;
      d = Math.hypot(Math.hypot(u, v) - p.R, n) - p.r;
    }
    if (d < D) D = d;
  }
  return D;
}

// ---------------------------------------------------------------- the mesh
/** pos, nor, col (rgb), kind; one stretch. Faces are cut to about 3 m so the baked light has somewhere to sit. */
export function mesh(n) {
  const pos = [], nor = [], col = [], kind = [], uv = [], idx = [];
  const put = (p, n, P, a, b) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(...P.col); kind.push(P.kind); uv.push(a, b); return kind.length - 1; };
  for (const P of built(n).parts) {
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
