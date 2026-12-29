// THE CAVE'S ONE SOURCE OF TRUTH: where the rock is, where the water is, where
// the light comes in. Pure functions and a few uniforms; no scene code here.
//
// Metres. The seat is the origin, on a flat shelf at the water's edge, and its
// floor is y = 0, so the real chair and the real floor need no offset. The
// sitter faces −z, over the pool, toward the rock the light falls on.
//
// place/move.js is handed this file as its field, so getting about is the same
// here as in the wood.
import * as THREE from 'three';
import { rng, smooth, lerp } from '../../cove/js/shade.js?v=5';
import { n3 } from '../../cove/js/solid.js?v=6';
const { uniform } = THREE.TSL;
export { rng, smooth, lerp, n3 };

export const TIER = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest\b/.test(location.search)
  ? { name: 'quest', density: 0.6, scale: 1.0 } : { name: 'desk', density: 1, scale: 1.0 };
export const WALK_R = 17, WATER = -0.35;

// ---- the hollow ------------------------------------------------------------------
// One closed surface you can ask about from its middle: an egg of rock, bent by
// noise into bays and ledges and fluted where water has run down it.
export const MID = new THREE.Vector3(0, 1.6, -5.5), HALF = new THREE.Vector3(12.0, 8.4, 14.5);
const fbm3 = (x, y, z, s) => n3(x, y, z, s) * 0.58 + n3(x * 2.1, y * 2.1, z * 2.1, s + 1) * 0.28 + n3(x * 4.4, y * 4.4, z * 4.4, s + 2) * 0.14;
export function wallR(dx, dy, dz) {             // metres from MID to the rock, along a unit direction
  const k = 1 / Math.sqrt((dx / HALF.x) ** 2 + (dy / HALF.y) ** 2 + (dz / HALF.z) ** 2);
  const x = dx * k, y = dy * k, z = dz * k, bays = fbm3(x * 0.17, y * 0.20, z * 0.17, 11) - 0.5, lay = y * 0.85 + fbm3(x * 0.2, y * 0.2, z * 0.2, 4) * 2.4;
  const ledge = Math.abs(lay - Math.floor(lay) - 0.5) - 0.25, a = Math.atan2(dx, dz), side = 1 - Math.abs(dy);
  const flute = Math.sin(a * 46 + fbm3(x * 0.5, 0, z * 0.5, 8) * 9) * smooth(0.35, 0.65, n3(x * 0.3, 2, z * 0.3, 21));
  return k * (1 + 0.42 * bays) + ledge * 0.55 * side + flute * 0.13 * side + (fbm3(x * 0.9, y * 0.9, z * 0.9, 31) - 0.5) * 0.75;
}
export function inside(x, y, z) { const a = x - MID.x, b = y - MID.y, c = z - MID.z, r = Math.hypot(a, b, c) || 1e-6; return r < wallR(a / r, b / r, c / r); }
export function roofAt(x, z) { if (!inside(x, MID.y + 0.4, z)) return null; let lo = MID.y + 0.4, hi = 14; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (inside(x, m, z)) lo = m; else hi = m; } return lo; }

// ---- the light: a hole in the roof, and the rock under it --------------------------
export const ISLE = { x: 0.7, z: -10.2, r: 1.9 };
export const SUN = new THREE.Vector3(0.36, 1, -0.24).normalize();       // toward it
export const HOLE = (() => { let y = 8.6, x = 0, z = 0; for (let i = 0; i < 12; i++) { x = ISLE.x + SUN.x / SUN.y * y; z = ISLE.z + SUN.z / SUN.y * y; y = roofAt(x, z) ?? y; } return { x, y, z, r: 2.15 }; })();
const rim = a => HOLE.r * (1 + 0.16 * Math.sin(a * 2 + 1) + 0.10 * Math.sin(a * 5) + 0.06 * Math.sin(a * 9 + 2));
// how far a point is outside the hole, measured round the leaning shaft: < 0 is open sky
export function offHole(x, y, z) { const k = (y - HOLE.y) / SUN.y, dx = x - HOLE.x - SUN.x * k, dz = z - HOLE.z - SUN.z * k; return Math.hypot(dx, dz) - rim(Math.atan2(dz, dx)); }
export { rim };

// ---- the floor -----------------------------------------------------------------------
// Six flat stones from the shelf to the rock in the light.
export const STONES = [[1.35, -3.35, 0.42], [2.05, -4.45, 0.40], [1.85, -5.65, 0.44], [2.45, -6.75, 0.40], [1.95, -7.85, 0.43], [1.35, -8.75, 0.40]].map(([x, z, r], i) => ({ x, z, r, y: -0.17 + (i % 2) * 0.03 }));
const shore = x => -2.35 + 0.42 * Math.sin(x * 0.75 + 0.6) - 0.05 * x * Math.sin(x * 0.4) - 1.9 * smooth(3.5, 9, Math.abs(x));   // the edge of the shelf
export function bedHeight(x, z) {
  const r = Math.hypot(x, z), e = z - shore(x) + (n3(x * 0.9, 0, z * 0.9, 51) - 0.5) * 0.7;
  const top = (n3(x * 0.5, 0, z * 0.5, 61) - 0.5) * 0.34 + (n3(x * 1.7, 0, z * 1.7, 62) - 0.5) * 0.10 + 0.028 * Math.max(0, z);
  let h = lerp(-3.3 + (n3(x * 0.4, 0, z * 0.4, 71) - 0.5) * 1.5, top * smooth(0.9, 2.4, r), smooth(-1.5, 0.12, e) * 0.72 + smooth(-5.5, -0.6, e) * 0.28);
  const d = Math.hypot(x - ISLE.x, (z - ISLE.z) * 1.12) + (n3(x * 1.1, 0, z * 1.1, 81) - 0.5) * 0.9;
  h = Math.max(h, lerp(-3.4, 0.10 + 0.55 * smooth(1.6, 0.2, d), smooth(ISLE.r + 1.5, ISLE.r - 0.45, d)));
  const a = x - MID.x, c = z - MID.z, k = Math.hypot(a / HALF.x, c / HALF.z);                                     // rubble at the foot of the wall
  return h + smooth(0.74, 1.0, k) * (1.5 + 1.6 * n3(x * 0.6, 0, z * 0.6, 91));
}
// What a foot feels: across the stones it is one level way, not six ditches.
export const groundHeight = (x, z) => { const h = bedHeight(x, z); return h < -0.16 && nearStone(x, z) ? -0.16 : h; };
export function groundNormal(x, z, out = new THREE.Vector3(), e = 0.12) { return out.set(groundHeight(x - e, z) - groundHeight(x + e, z), 2 * e, groundHeight(x, z - e) - groundHeight(x, z + e)).normalize(); }
// Where a foot may go: out of the water (a step from stone to stone is a step),
// and not into the wall.
const nearStone = (x, z) => STONES.some((s, i) => { const n = STONES[i + 1] ?? { x: ISLE.x + 0.35, z: ISLE.z + 1.3 }, p = i ? s : { x: 1.0, z: -2.2 }, seg = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < 0.34; }; return seg(s, n) || (!i && seg(p, s)); });
// Behind you a waterfall that turned to stone: it comes out of the wall five
// metres up and spreads over the floor. x is its middle, w half its width.
export const FALL = { x: 1.0, w: 3.9, top: 6.6, foot: 4.7 };
const underFall = (x, z) => Math.hypot((x - FALL.x) / (FALL.w * 0.92), (z - 7.6) / 3.1) < 1;
export const dry = (x, z) => inside(x, 1.0, z) && inside(x * 1.04, 1.7, z * 1.03) && groundHeight(x, z) > WATER + 0.06 && !underFall(x, z);

// ---- the columns --------------------------------------------------------------------------
// Where the roof came all the way down. Two of them frame the pool from the seat.
export const COLUMNS = [[-5.0, -5.4, 0.62], [6.6, -6.2, 0.70], [-6.9, 0.9, 0.50], [5.6, 2.6, 0.55], [-3.2, 5.4, 0.45], [-7.6, -10.6, 0.55], [7.8, -12.0, 0.5]].map(([x, z, r]) => ({ x, z, r }));
// What grew up from the floor to meet the roof: x, z, how high, how thick. The
// first ones were placed by eye; the rest came up in families, in the dark.
export const MITES = (() => {
  const L = [[-4.6, -1.5, 1.1, 0.24], [-4.1, -0.9, 0.55, 0.17], [-5.3, -0.6, 0.75, 0.20], [4.9, -1.2, 0.85, 0.22], [5.5, -0.5, 1.5, 0.27], [2.0, -11.6, 0.8, 0.20], [-3.0, -13.6, 2.6, 0.36], [4.4, -15.2, 3.1, 0.42], [-6.2, -8.4, 2.9, 0.34]], r = rng(4711);
  const free = (x, z, w) => Math.hypot(x, z) > 3.1 + w && inside(x * 1.06, 1.2, z * 1.05) && !underFall(x, z) && bedHeight(x, z) > WATER + 0.12 && COLUMNS.every(c => Math.hypot(x - c.x, z - c.z) > c.r * 1.5 + w) && L.every(m => Math.hypot(x - m[0], z - m[1]) > (m[3] + w) * 1.15) && Math.hypot(x + 1.25, z - 3.35) > 0.8;
  for (let f = 0, tries = 0; f < 9 && tries < 900; tries++) { const a = r() * 6.283, d = 3.6 + 4.6 * r(), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!free(x, z, 0.3)) continue; f++;
    for (let k = 0, m = 2 + Math.floor(r() * 4); k < m; k++) { const s = k ? 0.35 + 0.45 * r() : 1, e = k ? 0.35 + 0.55 * r() : 0, b = r() * 6.283, X = x + Math.sin(b) * e, Z = z + Math.cos(b) * e, h = (0.55 + 1.25 * r()) * s, w = 0.09 + 0.10 * h * (0.7 + 0.6 * r()); if (free(X, Z, w)) L.push([X, Z, h, w]); } }
  return L.map(([x, z, h, w], i) => ({ x, z, h, w, i })); })();
// Blocks the roof let go of, long ago, at the foot of the wall. x, z, size.
export const BLOCKS = [[-7.4, -2.5, 0.95], [-8.0, -1.2, 0.60], [-6.3, 3.6, 0.80], [-5.4, 4.5, 0.46], [6.6, 4.4, 0.85], [7.4, 0.2, 0.78], [7.0, -1.5, 0.52], [-3.9, 7.0, 0.70], [5.4, 6.0, 0.50], [-9.6, -7.2, 1.2], [9.4, -8.6, 1.3], [-1.9, -17.6, 1.1]].map(([x, z, r], i) => ({ x, z, r, i }));
export const LAMP = new THREE.Vector3(-0.92, 0.30, -0.62);              // beside your foot
// ---- the lights somebody carried in ----------------------------------------------------------
// One thin line of neon along the back of the pool, exactly where the rock comes
// down to the water, so the cave gives it its shape; and a halogen flood at the
// foot of each of the two columns that frame the view. LINE is asked by angle: u
// is 0 straight behind the pool, minus to the left. It is in lengths, with a hand's
// width of dark between, because glass is.
export const LINE = { y: WATER + 0.11, u0: -1.72, u1: 1.42, n: 512 };      // walked in from outside, past nothing: the rock in the middle is not the shore
{ const N = LINE.n, raw = []; for (let i = 0; i < N; i++) { const u = lerp(LINE.u0, LINE.u1, i / (N - 1)), dx = Math.sin(u), dz = -Math.cos(u); const wet = q => inside(MID.x + dx * q, LINE.y, MID.z + dz * q) && bedHeight(MID.x + dx * q, MID.z + dz * q) < WATER - 0.02; let r = 17; while (r > 5 && !(wet(r) && wet(r - 0.15) && wet(r - 0.3) && wet(r - 0.5) && wet(r - 0.75))) r -= 0.05; raw.push(r); }
  const low = raw.map((_, i) => Math.min(...raw.slice(Math.max(0, i - 5), i + 6))), soft = low.map((_, i) => { const w = low.slice(Math.max(0, i - 5), i + 6); return w.reduce((a, b) => a + b) / w.length; });
  LINE.at = i => { const k = Math.min(N - 1, Math.max(0, i)), a = Math.floor(k), r = lerp(soft[a], soft[Math.min(N - 1, a + 1)], k - a) - 0.09, u = lerp(LINE.u0, LINE.u1, k / (N - 1)); return new THREE.Vector3(MID.x + Math.sin(u) * r, LINE.y, MID.z - Math.cos(u) * r); };
  const cuts = [0]; let run = 0; for (let i = 1; i < N; i++) { run += LINE.at(i).distanceTo(LINE.at(i - 1)); if (run > 3.4 + 1.3 * Math.sin(cuts.length * 2.1)) { cuts.push(i); run = 0; } } cuts.push(N - 1);
  LINE.lengths = cuts.slice(1).map((b, k) => [cuts[k] + 2, b - 2]).filter(([a, b]) => b - a > 12); }
export const HALOS = [[COLUMNS[0], 0.55, 1.05], [COLUMNS[1], -0.62, 1.12]].map(([c, dx, dz]) => ({ at: new THREE.Vector3(c.x + dx, WATER + 0.16, c.z + dz), to: new THREE.Vector3(c.x, 4.6, c.z - 0.1) }));
HALOS.push({ at: new THREE.Vector3(-1.25, groundHeight(-1.25, 3.35) + 0.17, 3.35), to: new THREE.Vector3(1.0, 2.7, 6.3) });      // and one for what is behind you
export const SWITCH = new THREE.Vector3(-1.52, 0.42, -1.30);            // the yellow box they all run to
export const SOLIDS = [{ x: SWITCH.x, z: SWITCH.z, r: 0.26 }, ...COLUMNS.map(c => ({ x: c.x, z: c.z, r: c.r + 0.30 })), { x: LAMP.x, z: LAMP.z, r: 0.26 }, { x: HALOS[2].at.x, z: HALOS[2].at.z, r: 0.30 },
  ...MITES.map(m => ({ x: m.x, z: m.z, r: m.w * 1.5 + 0.20 })), ...BLOCKS.map(b => ({ x: b.x, z: b.z, r: b.r + 0.24 }))];

// ---- what moves ------------------------------------------------------------------------------
export const uTime = uniform(0), uWind = uniform(1);
export const LAT = 19;                // degrees north, for the hour the sun goes
export const LOOK = { v: 0, u: uniform(0) };          // 0 noon through the roof, 1 the night of the glow-worms
// Rings on the water: x, z, when, how hard. The surface, the walls and the
// night all read the same six.
export const RINGS = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -100, 0));
let next = 0;
export function ring(x, z, amp = 1) { RINGS[next].set(x, z, uTime.value, amp); next = (next + 1) % RINGS.length; }
