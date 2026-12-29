// The canyon: a track round a planet. It never repeats and it is always the
// same: everything comes from the number of the stretch, so a wreck lies where
// it fell and hub 7 looks like hub 7 for everybody.
//
// A STRETCH is 640 m and is a kind of place (PLACES below). Its shape is a row
// of KNOTS, one every 40 m: where the middle is, how wide, how high the sand
// rolls, how it banks. Between them runs a smooth curve, here and in the
// shader, off the same table, so the two cannot disagree across a join.
//
// The floor is a height (shape(), written once and turned into GLSL by
// field.js). The walls are a WIDTH: at every height above the floor, how far
// the rock stands from the middle, which may lean out over you. The mesh, the
// hull, the camera and the light all ask it.
//
// z runs down from 0 at the hub you left. Stretch n of the leg is centred on
// z = -640 n: 0 is that hub, 5 is the next one, and -1 and 6 are what you see
// past either end.
import { works, forget } from './parts.js?v=4';

export const PERIOD = 640;
export const DEEP = 62;                      // m from the sand to the rim
const K = 0.009817477042468103;              // 2 pi / PERIOD
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** A dice that always falls the same way for the same place. */
export function dice(seed) { let s = (Math.imul(seed + 101, 48271) ^ 0x5bd1e99) >>> 0 || 1; const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; for (let i = 0; i < 6; i++) r(); return r; }

// ---------------------------------------------------------------- the leg
export const LEGS = 5, FIRST = -1, TILES = 8, NK = TILES * 16, KNOT = 40, TOP = 320 - FIRST * PERIOD;
/** Kinds of place. The hub opens every leg; the rest are dealt so that no leg has one twice. */
export const PLACES = ['hub', 'carve', 'stacks', 'wreck', 'slot', 'arches', 'rings', 'town', 'rollers'];
export const NAMES = { hub: '', carve: 'The Long Turns', stacks: 'The Stacks', wreck: 'Freighter Graveyard', slot: 'The Slot', arches: 'The Windbridges', rings: 'The Old Rings', town: 'Cliff Town', rollers: 'The Rollers' };
/** What is on stretch T of the planet. */
export function placeAt(T) {
  const h = Math.floor(T / LEGS), i = T - h * LEGS; if (!i) return 'hub';
  if (h === 0) return ['carve', 'stacks', 'wreck', 'rollers'][i - 1];
  if (h === 1) return ['arches', 'slot', 'town', 'rings'][i - 1];
  const r = dice(h * 31 + 5), a = PLACES.slice(1); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a[i - 1];
}
export const at = { leg: 0, loop: false };
/** Which stretch of the planet is stretch n of this leg? A loop (the test laps) is one hub, again and again. */
export const stretch = n => at.loop ? 0 : at.leg * LEGS + n;
export const tileAt = z => clamp(Math.floor((320 - z) / PERIOD), FIRST, FIRST + TILES - 1);
/** Shapes: along f 0..1 with e the ease in and out of the place. [middle, half width, rolls, how open the rim is] */
const SHAPE = {
  hub: r => (f, e, z) => [31 * Math.sin(K * z + 0.6) + 8.5 * Math.sin(2 * K * z + 2.1), 11.5 + 15 * (0.5 + 0.5 * Math.sin(K * z + 1.35)) ** 2 + 5 * (0.5 + 0.5 * Math.sin(3 * K * z - 0.4)), 1, 1],
  // one long turn into the next, each with a bank to throw yourself at
  carve: r => { const n = 2 + (r() < 0.5 ? 0.5 : 0), s = r() < 0.5 ? -1 : 1, A = 21 + 4 * r(); return (f, e) => [s * A * Math.sin(f * n * 2 * Math.PI) * e, 21 + 2 * Math.cos(f * n * 4 * Math.PI), 0.45, 1.15]; },
  stacks: r => { const s = r() < 0.5 ? -1 : 1; return (f, e) => [s * 9 * Math.sin(f * 2 * Math.PI) * e, 22 + 9 * e, 0.8, 1.4]; },
  wreck: r => { const s = r() < 0.5 ? -1 : 1; return (f, e) => [s * 14 * Math.sin(f * 2 * Math.PI) * e, 21 + 6 * e, 0.8, 1.1]; },
  slot: r => { const p = r() * 6, A = 13 + 4 * r(); return (f, e) => [A * Math.sin(f * 3 * Math.PI + p) * e, 22 - 10 * Math.min(1, e * 1.3), 0.5, 0.35]; },
  arches: r => { const s = r() < 0.5 ? -1 : 1; return (f, e) => [s * 19 * Math.sin(f * 2.5 * Math.PI) * e, 21 + 3 * Math.sin(f * 14), 0.9, 1.0]; },
  rings: r => { const s = r() < 0.5 ? -1 : 1; return (f, e) => [s * 21 * Math.sin(f * 2 * Math.PI) * e, 22 + 3 * e, 0.7, 1.3]; },
  town: r => { const s = r() < 0.5 ? -1 : 1; return (f, e) => [s * 15 * Math.sin(f * 2 * Math.PI) * e, 21 + 3 * Math.sin(f * 9), 0.5, 0.7]; },
  // the dunes come right through: crest to crest, and no walls to speak of
  rollers: r => { const s = r() < 0.5 ? -1 : 1; return (f, e) => [s * 12 * Math.sin(f * 2 * Math.PI) * e, 22 + 9 * e, 1 + 1.35 * e, 2.0]; },
};
/** The stone: 0 red sandstone, 1 pale and violet, 2 black glass from an old eruption. */
const TONE = { hub: 0, carve: 0.15, stacks: 1, wreck: 0.4, slot: 2, arches: 1.1, rings: 1.8, town: 0.2, rollers: 0.8 };

/** The knots: row 0 is middle, half width, rolls, chance; row 1 is bank left, bank right, stone, openness. */
export const table = new Float32Array(NK * 8);
export let version = 0;
export function set(leg = 0, loop = false) {
  if (version && at.leg === leg && at.loop === loop) return false;
  at.leg = leg; at.loop = loop; version++; lz = NaN; line = null; rocksOf.clear(); forget();
  const W = new Float64Array(NK), X = new Float64Array(NK), T = table, R1 = NK * 4;
  for (let i = 0; i < TILES; i++) {
    const n = i + FIRST, t = stretch(n), kind = placeAt(t), r = dice(t * 7 + 3), f0 = SHAPE[kind](r), hub = SHAPE.hub();
    // the ends of a place meet the ends of its neighbours: all of them where the hub's own ends are
    for (let j = 0; j < 16; j++) {
      const f = (j + 0.5) / 16, zl = 320 - j * KNOT, g = j / 16, e = kind === 'hub' ? 1 : ss(0, 0.16, g) * (1 - ss(0.84, 1, g)), [x, w, roll, open] = f0(g, e, zl), H = hub(0, 1, 320), k = i * 16 + j;
      X[k] = kind === 'hub' ? x : x + H[0]; W[k] = kind === 'hub' ? w : w + (H[1] - w) * (1 - e) * 0.6;
      T[k * 4 + 2] = roll; T[k * 4 + 3] = at.loop ? 0 : (Math.imul(t, 7919) % 97 + 97) % 97 * 0.21 * (t ? 1 : 0); T[R1 + k * 4 + 2] = TONE[kind] + (t ? (r() - 0.5) * 0.25 : 0); T[R1 + k * 4 + 3] = open;
    }
  }
  for (let k = 0; k < NK; k++) {
    // sand piles up on the outside of a bend
    const a = X[Math.max(0, k - 1)], b = X[Math.min(NK - 1, k + 1)], c = clamp((a + b - 2 * X[k]) / 14, -1, 1);
    T[k * 4] = X[k]; T[k * 4 + 1] = W[k]; T[R1 + k * 4] = 4.4 + 1.7 * Math.max(0, c); T[R1 + k * 4 + 1] = 4.4 + 1.7 * Math.max(0, -c);
  }
  return true;
}

// ------------------------------------------------------- the curve between
const V = new Float64Array(8); let lz = NaN;
function knots(z) {
  lz = z; const s = clamp((TOP - z) / KNOT, 1, NK - 2.001), i = Math.floor(s), f = s - i, g = 1 - f;
  const a = g * g * g / 6, b = (3 * f * f * f - 6 * f * f + 4) / 6, c = (3 * g * g * g - 6 * g * g + 4) / 6, d = f * f * f / 6, o = (i - 1) * 4;
  for (let k = 0; k < 4; k++) { const p = o + k, q = p + NK * 4; V[k] = table[p] * a + table[p + 4] * b + table[p + 8] * c + table[p + 12] * d; V[k + 4] = table[q] * a + table[q + 4] * b + table[q + 8] * c + table[q + 12] * d; }
}
/** The middle of the canyon. */
export function midX(z) { if (z !== lz) knots(z); return V[0]; }
/** Half the width of the floor. */
export function halfW(z) { if (z !== lz) knots(z); return V[1]; }
const chance = z => { if (z !== lz) knots(z); return V[3]; };
const openness = z => { if (z !== lz) knots(z); return V[7]; };
export const toneAt = z => { if (z !== lz) knots(z); return V[6]; };

// ------------------------------------------------ rules: see field.js glsl()
/** The sand: long rolls, and banked up against both walls. m middle, w half width, r how high it rolls, p chance, bl and br the banks. */
export function shape(x, z, m, w, r, p, bl, br) {
  const u = x - m;
  const k = 0.009817477042468103;
  const roll = r * (1.10 * Math.sin(k * z * 8 + x * 0.045 + 0.7 * Math.sin(k * z * 3 + p) + p * 1.7) + 0.42 * Math.sin(k * z * 13 - x * 0.10 + p * 2.3)) + 0.05 * Math.sin(k * z * 41 - x * 0.21);
  // a banked wall of sand each side: the outside of a bend is a ramp to ride
  const q = Math.min(1.35, Math.abs(u) / w);
  const bank = (bl + (br - bl) * Math.min(1, Math.max(0, u / w * 2 + 0.5))) * q * q * q * q;
  // past the rock the desert above, so the far rings have something to be
  const t = Math.min(1, Math.max(0, (Math.abs(u) - w - 34) / 14));
  return roll + bank + (50 + 5 * Math.sin(x * 0.021 + z * k * 3)) * t * t * (3 - 2 * t);
}
export function floor(x, z) { if (z !== lz) knots(z); return shape(x, z, V[0], V[1], V[2], V[3], V[4], V[5]); }
/** The same curve for the shaders: the table is a picture, two rows high. */
export const TRACK_GLSL = `
uniform highp sampler2D tTrack;
vec4 track(float z, int row) {
  float s = clamp((${TOP.toFixed(1)} - z) / ${KNOT.toFixed(1)}, 1.0, ${(NK - 2.001).toFixed(3)}), i = floor(s), f = s - i, g = 1.0 - f; int o = int(i);
  return (texelFetch(tTrack, ivec2(o - 1, row), 0) * (g * g * g) + texelFetch(tTrack, ivec2(o, row), 0) * (3.0 * f * f * f - 6.0 * f * f + 4.0)
    + texelFetch(tTrack, ivec2(o + 1, row), 0) * (3.0 * g * g * g - 6.0 * g * g + 4.0) + texelFetch(tTrack, ivec2(o + 2, row), 0) * (f * f * f)) / 6.0;
}
`;

// --------------------------------------------------------------- the sun
/** Which way it goes down, and how high it stands (degrees) for a racer who has come this far. */
export const AZ = -0.30, HEIGHT = [50, 41, 33, 25, 17, 12];
export function sunHeight(z) { const d = Math.max(0, -z), l = Math.min(4, Math.floor(d / PERIOD)); return HEIGHT[l] + (HEIGHT[l + 1] - HEIGHT[l]) * ss(330, 610, d - l * PERIOD); }
export function sunDir(z, o = {}) { const e = sunHeight(z) * Math.PI / 180; o.x = -Math.sin(AZ) * Math.cos(e); o.y = Math.sin(e); o.z = -Math.cos(AZ) * Math.cos(e); return o; }
// ---------------------------------------------------------------------------

function ss(a, b, x) { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); }
const S = Math.sin;

/** Hard and soft beds of rock, from the bottom up: thickness, how far each sets back. */
const BEDS = []; { let y = -4, s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let i = 0; while (y < DEEP + 12) { const h = 2.2 + r() * 6.5; BEDS.push([y, h, (i++ % 2 ? 1 : 0) * (0.9 + r() * 1.7)]); y += h; } }
export const bedAt = y => { for (let i = BEDS.length - 1; i >= 0; i--) if (y >= BEDS[i][0]) return i; return 0; };
function ledge(y) {
  const i = bedAt(y), B = BEDS[i], N = BEDS[Math.min(BEDS.length - 1, i + 1)];
  return B[2] + (N[2] - B[2]) * ss(0.72, 1, (y - B[0]) / B[1]);
}

/** From the middle to the rock at height Y. side -1 or 1. */
export function wall(z, Y, side) {
  const w = halfW(z), c = chance(z), k = K * z + c * 0.31, t = Y / DEEP, p = side * 1.7 + c;
  // buttresses and alcoves: long ones the whole height, short ones that change with it
  let o = 3.4 * S(k * 9 + p) + 2.2 * S(k * 17 + p * 2 + t * 2.1) + 1.1 * S(k * 38 + p + t * 5) + 0.5 * S(k * 83 + t * 9 + p);
  const cut = S(k * 13 + p * 3); o += cut > 0.72 ? (cut - 0.72) * 16 : 0;             // side gullies
  // it leans out over the slot, and steps back near the rim
  const slot = 1 - ss(13, 24, w);
  o -= (4.5 + 5.5 * slot) * ss(0.12, 0.42, t) * (1 - ss(0.55, 0.85, t));
  o += 24 * openness(z) * ss(0.44 - 0.12 * Math.min(1, openness(z) - 1), 1.0, t) * t + 1.5 * t;
  return Math.max(6.5, w + 1.5 + Math.max(o, -w * 0.45) * ss(-0.05, 0.10, t) + ledge(Y + 1.6 * S(k * 5 + p)) );
}

// what stands free of the walls: pillars, and bridges the wind has left
export function stackR(P, Y, a) { const t = Y / P.h; return Math.max(0.2, P.r * (0.80 + 0.42 * ss(0.25, 0.75, t) * P.top - 0.5 * ss(0.85, 1.08, t)) + 0.5 * S(a * 3 + Y * 0.22 + P.z) + 0.35 * S(a * 7 - Y * 0.4) - 0.55 * ledge(Y)); }
const archR = (P, a) => { const c = Math.abs(Math.cos(a)); return P.r * (1 + 0.9 * c * c * c) + 0.55 * S(a * 7 + P.z) + 0.35 * S(a * 17 + P.z * 2); };
const rocksOf = new Map();
/** The free rock of stretch n, in the leg's own z. */
export function standing(n) {
  let L = rocksOf.get(n); if (L) return L; rocksOf.set(n, L = []);
  const t = stretch(n), kind = placeAt(t), r = dice(t * 13 + 1), z0 = -PERIOD * n, stack = (zl, off, R, h, top = 1) => L.push({ t: 'stack', z: z0 + zl, off, r: R, h, top });
  if (kind === 'hub') { stack(46, 9, 5.4, 46); stack(-66, -7, 4.6, 33); }
  if (kind === 'stacks') { let s = r() < 0.5 ? -1 : 1; for (let zl = 170; zl > -215; zl -= 90 + 22 * r()) { stack(zl, s * (5 + 6 * r()), 4.2 + 3.6 * r(), 26 + 44 * r(), 0.6 + 1.5 * r()); s = -s; } }
  if (kind === 'rollers') { stack(110 - 60 * r(), 10 - 20 * r(), 6 + 2 * r(), 58, 0.3); stack(-90 - 70 * r(), 10 - 20 * r(), 5 + 3 * r(), 40, 1.6); }
  if (kind === 'arches') for (let zl = 200; zl > -230; zl -= 78 + 26 * r()) { const z = z0 + zl, y = -14 * r(), w = halfW(z) + 5; L.push({ t: 'arch', z, off: 0, y, R: Math.hypot(w, y), r: 3.0 + 2.6 * r(), yaw: Math.atan2(midX(z - 4) - midX(z + 4), 8) + 0.3 * (r() - 0.5) }); }
  return L;
}

/** Distance to the nearest rock, for a point Y above the sand. Negative inside. */
export function rock(x, Y, z) {
  const u = x - midX(z), s = u < 0 ? -1 : 1;
  let d = Math.abs(u) < 5 && halfW(z) > 16 ? 9 : Y > DEEP + 3 ? 20 : (wall(z, Math.max(0, Y), s) - Math.abs(u)) * 0.8;
  if (Y > DEEP - 6 && Y <= DEEP + 3) d = Math.max(d, Y - DEEP);
  for (const P of standing(tileAt(z))) {
    const dz = z - P.z, far = P.t === 'arch' ? 34 : 20; if (dz > far || dz < -far) continue;
    if (P.t === 'arch') {
      const X = x - midX(P.z), c = Math.cos(P.yaw), q = Math.sin(P.yaw), a = X * c + dz * q, w = -X * q + dz * c, v = Y - P.y, l = Math.hypot(a, v);
      d = Math.min(d, (Math.hypot(l - P.R, w) - archR(P, Math.atan2(v, a))) * 0.8); continue;
    }
    const dx = u - P.off, q = dx * dx + dz * dz; if (q > 400) continue;
    d = Math.min(d, Math.max(Math.sqrt(q) - stackR(P, Math.max(0, Y), Math.atan2(dz, dx)), (Y - P.h)) * 0.85);
  }
  return Math.min(d, works(x, Y + floor(x, z), z) * 0.95);
}

// ------------------------------------------------------------ for the drivers
// The racing line is not drawn by hand: it is the easiest way through whatever
// was dealt, found once for the leg. Every 4 m, how far off the middle.
const STEP = 4, NL = TILES * PERIOD / STEP; let line = null, wide = null;
function clearAt(x, z) { return Math.min(rock(x, 1.2, z), rock(x, 3.2, z)); }
function find() {
  const N = 23, G = 2.2, o0 = -(N - 1) / 2 * G, C = new Float32Array(NL * N), cost = new Float32Array(NL * N), from = new Uint8Array(NL * N), X = new Float32Array(NL), M = new Float32Array(NL);
  for (let i = 0; i < NL; i++) X[i] = midX(TOP - i * STEP);
  for (let i = 0; i < NL; i++) {
    const z = TOP - i * STEP, e = 4, bend = X[Math.min(NL - 1, i + e)] - 2 * X[i] + X[Math.max(0, i - e)], want = clamp(bend * 0.62, -1, 1) * Math.max(0, Math.min(7, halfW(z) - 11));
    for (let k = 0; k < N; k++) {
      const o = o0 + k * G, c = C[i * N + k] = Math.abs(o) > halfW(z) - 4 ? -1 : clearAt(X[i] + o, z), q = Math.max(0, 6.5 - c), own = (o - want) ** 2 * 0.012 + q * q * 3 + (c < 2.4 ? 400 : 0);
      if (!i) { cost[k] = own; continue; }
      let b = 1e9, bj = 0; for (let j = Math.max(0, k - 1); j <= Math.min(N - 1, k + 1); j++) { const v = cost[(i - 1) * N + j] + (j === k ? 0 : 2.6); if (v < b) { b = v; bj = j; } }
      cost[i * N + k] = b + own; from[i * N + k] = bj;
    }
  }
  let k = 0; for (let j = 1; j < N; j++) if (cost[(NL - 1) * N + j] < cost[(NL - 1) * N + k]) k = j;
  for (let i = NL - 1; i >= 0; i--) { M[i] = o0 + k * G; k = from[i * N + k]; }
  for (let p = 0; p < 60; p++) { let a = M[0]; for (let i = 1; i < NL - 1; i++) { const b = M[i]; M[i] = (a + 2 * b + M[i + 1]) / 4; a = b; } }
  // smoothing cuts corners: where it cut too near a rock, lean away again
  for (let p = 0; p < 24; p++) {
    for (let i = 0; i < NL; i++) { const z = TOP - i * STEP, c = clearAt(X[i] + M[i], z); if (c < 4.6) { const l = clearAt(X[i] + M[i] - 1, z), r = clearAt(X[i] + M[i] + 1, z); M[i] += Math.sign(r - l) * Math.min(1.2, 4.6 - c); } }
    let a = M[0]; for (let i = 1; i < NL - 1; i++) { const b = M[i]; M[i] = (a + 2 * b + M[i + 1]) / 4; a = b; }
  }
  line = new Float32Array(NL); wide = new Float32Array(NL);
  for (let i = 0; i < NL; i++) line[i] = X[i] + M[i];
  for (let i = 0; i < NL; i++) {
    const z = TOP - i * STEP; let r = 0; while (r < halfW(z) - 9 && Math.min(clearAt(line[i] - r - 1, z), clearAt(line[i] + r + 1, z)) > 3.4) r++; wide[i] = r;
  }
  for (let i = NL - 1; i >= 0; i--) for (let q = 1; q < 4; q++) wide[i] = Math.min(wide[i], wide[Math.min(NL - 1, i + q)] + 1.5);
}
const read = (T, z) => { const s = clamp((TOP - z) / STEP, 1, NL - 2.001), i = Math.floor(s), f = s - i; return T[i] + (T[i + 1] - T[i]) * f; };
/** The racing line: in toward the inside of each bend, round whatever stands there. */
export function lineX(z) { if (!line) find(); return read(line, z); }
/** Metres of floor to either side of the line that are safe to use. */
export function room(z) { if (!line) find(); return read(wide, z); }
const slope = z => (lineX(z - 6) - lineX(z + 6)) / 12;
/** Fastest a sled can take the line here. A flick holds more than a long bend, which it has to sit through. */
export function cornerSpeed(z) {
  let c = 0; for (const d of [0, 12, 24, 38]) c = Math.max(c, Math.abs(slope(z - d - 6) - slope(z - d + 6)) / 12 * (1 - d * 0.008));
  const long = Math.abs(slope(z - 50) - slope(z + 4)) / 54; return Math.sqrt(Math.min(15 / Math.max(c, 0.004), 8.4 / Math.max(long, 0.004)));
}
/** The best place within reach of z for something to lie: straight, open, nothing near. */
export function clearing(z, reach = 90) {
  let best = z, s = -1e9; for (let q = z - reach; q <= z + reach; q += 6) { let r = 99; for (const d of [-14, 0, 14, 34, 60]) r = Math.min(r, room(q + d)); const v = r * 2 + Math.min(40, cornerSpeed(q + 20)) * 0.5 - Math.abs(q - z) * 0.03; if (v > s) { s = v; best = q; } } return best;
}

// ---------------------------------------------------------------- the mesh
/**
 * Two sheets of wall and what stands free, for stretch n. `local` is how far up
 * the wall (the shader wants the beds, not the world's y). `skirt`: triangles past the
 * ends, there only so the light meets its neighbour's at the join.
 */
/** The face is broken: blocks of a bed have come away. 0..1, how far back this one lies. Only seen, and only ever back from the track. */
function broken(z, Y, s) { const b = Math.floor((Y + 0.7 * S(z * 0.05 + s)) / 2.6), c = Math.floor(z / (3.4 + 1.5 * S(b * 2.3 + s)) + b * 0.37), h = S(c * 127.1 + b * 311.7 + s * 74.7) * 43758.5; return h - Math.floor(h); }
/** What has fallen lies along the foot of both walls, big at the wall and small further out. Out of everybody's way. */
function rubble(n, put) {
  const r = dice(stretch(n) * 29 + 5), z0 = 320 - PERIOD * n;
  for (let k = 0; k < 260; k++) {
    const s = r() < 0.5 ? -1 : 1, near = r() ** 2.2, z = z0 - (Math.floor(k / 7) * 7 / 260 + 0.02 * r()) * PERIOD, w = halfW(z), u = w * (1.0 - 0.26 * near) + 0.8, x = midX(z) + s * u, R = (0.16 + 1.25 * r() ** 3.5) * (1 - 0.72 * near), a = r() * 6.3, q = [r(), r(), r()];
    if (Math.abs(x - lineX(z)) < 7 || rock(x, 1, z) < R * 0.3) continue; put(x, floor(x, z) + R * 0.22, z, R, a, q);
  }
}
const BALL = (() => { const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(c => c / l); }), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], I = [];
  // every face on its own, so an edge stays an edge
  const W = []; for (const f of F) for (const a of f) I.push(W.push(V[a]) - 1);
  return { V: W, I }; })();

export function mesh(n, step = 1.7, rise = 1.25) {
  const pos = [], loc = [], idx = [], skirt = [];
  const nz = Math.round(PERIOD / step), dz = PERIOD / nz, low = Math.ceil(19 / (rise * 0.6)), ny = low + Math.ceil((DEEP + 5 - low * rise * 0.6) / rise), up = i => i <= low ? i * rise * 0.6 : low * rise * 0.6 + (i - low) * rise, z0 = 320 - PERIOD * n;
  for (const s of [-1, 1]) {
    const o = loc.length, row = ny + 3;
    for (let j = -1; j <= nz + 1; j++) {
      const z = z0 - j * dz, m = midX(z), w = halfW(z);
      for (let i = 0; i < row; i++) {
        // the last rows turn the corner and run back over the top
        const Y = Math.min(DEEP + 1.2 * S(z * K * 23) + 0.8 * S(z * K * 61), up(i) - 5), back = Math.max(0, i - (ny - 1));
        const u = wall(z, Math.max(0, Y), s) + [0, 6, 20, 44][back] + (back ? 0 : (0.9 * broken(z, Y, s) + 0.35 * broken(z * 2.7 + 9, Y * 2.3, s)) * ss(0.5, 2.5, Y)), x = m + s * u;
        pos.push(x, floor(m + s * Math.min(u, w * 1.35), z) * (1 - ss(0, 14, Y)) + Y + (back > 1 ? -1.5 * back : 0), z); loc.push(back ? DEEP + 3 : Y + 1.6 * S(z * K * 5 + s * 1.7));
      }
    }
    for (let j = 0; j < nz + 2; j++) for (let i = 0; i < row - 1; i++) { const a = o + j * row + i, b = a + 1, c = a + row, d = c + 1, I = j && j <= nz ? idx : skirt; if (s < 0) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
  }
  for (const P of standing(n)) {
    const o = loc.length, m = midX(P.z);
    if (P.t === 'arch') {
      const na = 64, nb = 18, c = Math.cos(P.yaw), q = Math.sin(P.yaw), a0 = Math.asin(clamp((-4 - P.y) / P.R, -1, 1));
      for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { const a = a0 + (Math.PI - 2 * a0) * i / na, b = j / nb * 2 * Math.PI, R = P.R + archR(P, a) * Math.cos(b), u = Math.cos(a) * R, f = archR(P, a) * S(b), Y = P.y + S(a) * R; pos.push(m + u * c - f * q, Y + floor(m, P.z) * 0.5, P.z + u * q + f * c); loc.push(Y); }
      for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = o + i * (nb + 1) + j, b = a + 1, e = a + nb + 1, f = e + 1; idx.push(a, e, b, b, e, f); } continue;
    }
    const nn = 40, h = Math.ceil((P.h + 4) / 1.2);
    for (let i = 0; i <= h; i++) for (let j = 0; j <= nn; j++) {
      const Y = Math.min(P.h, i * 1.2 - 4), a = j / nn * 2 * Math.PI, r = i === h ? 0 : stackR(P, Math.max(0, Y), a);
      const z = P.z + S(a) * r, x = midX(z) + P.off + Math.cos(a) * r;
      pos.push(x, floor(m + P.off, P.z) * (1 - ss(0, 10, Y)) + Y, z); loc.push(Y);
    }
    for (let i = 0; i < h; i++) for (let j = 0; j < nn; j++) { const a = o + i * (nn + 1) + j, b = a + 1, c = a + nn + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  }
  rubble(n, (x, y, z, R, a, q) => {
    const o = loc.length, c = Math.cos(a), k = S(a); // a lump with three sides knocked off it
    const cut = q.map((v, i) => { const t = v * 6.3 + i * 2.1, e = i === 0 ? 0.9 : 0.2 * i; return [Math.cos(t) * (1 - e * e) ** 0.5, e, S(t) * (1 - e * e) ** 0.5, 0.45 + 0.3 * q[(i + 1) % 3]]; });
    for (const v of BALL.V) { let [X, Y, Z] = v; for (const [A, B, C, D] of cut) { const d = X * A + Y * B + Z * C - D; if (d > 0) { X -= A * d; Y -= B * d; Z -= C * d; } } X *= 1.25; Y *= 0.8; pos.push(x + (X * c - Z * k) * R, y + Y * R, z + (X * k + Z * c) * R); loc.push(3 + q[0] * 9 + Y * R); }
    for (const i of BALL.I) idx.push(o + i);
  });
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx), local: new Float32Array(loc), skirt };
}
/** Smooth normals off the triangles; `more` are triangles that count and are not drawn. */
export function normals(P, I0, more = []) {
  const I = new Uint32Array(I0.length + more.length); I.set(I0); I.set(more, I0.length);
  const N = new Float32Array(P.length);
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
set(0);
