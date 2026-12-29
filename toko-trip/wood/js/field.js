// THE WOOD'S ONE SOURCE OF TRUTH. A Helsinki wood on a low-sun November
// afternoon, from the owner's own photographs. Everything that has a position
// or moves in the air asks this file, the way the cove asks groundHeight().
//
// Metres. The seat is the origin and its floor is y = 0, so the real chair and
// the real floor need no offset. The sitter faces −z, into the low sun.
// No scene code here: pure functions, two uniforms, and one list of trees.
import { snowAt } from '../../place/now.js?v=2';
import * as THREE from 'three';
const { uniform, float, sin } = THREE.TSL;

export const WOOD_R = 38;      // the ground mesh and the last trees
export const WALK_R = 17;      // how far you can wander
export const SUN_AZ = 0.06;    // radians off −z, + is to the right

export function rng(seed) {    // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
function hash(ix, iz) { let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

// The whaleback of bare, mossy bedrock you sit on: 1 on the rock, 0 off it.
export function rockness(x, z) {
  const dx = (x + 0.6) / 6.4, dz = (z + 1.2) / 4.6;
  return 1 - smooth(0.62, 1.05, Math.hypot(dx, dz) + (vnoise(x * 0.7, z * 0.7) - 0.5) * 0.28);
}
// Distance to the trodden path: it comes in from behind on the right, passes
// the rock and goes into the pines. 0 on the centre line, in metres.
export function pathDist(x, z) { return Math.abs(x - (6.8 + 1.5 * Math.sin(z * 0.16) + z * -0.06)); }
export const PATH_W = 0.75;    // half width
// Where the clearing of pale dry grass is (front left): 0..1
export function meadow(x, z) { return smooth(0.1, 0.9, 1 - Math.hypot((x + 12) / 11, (z + 11) / 9)); }

export function groundHeight(x, z) {
  const r = Math.hypot(x, z);
  let h = -0.55 + (vnoise(x * 0.16 + 9, z * 0.16) - 0.5) * 0.9 + (vnoise(x * 0.6, z * 0.6 + 4) - 0.5) * 0.16;
  h += 0.62 * smooth(3, 20, -x) * smooth(4, 18, -z);                  // the clearing rises
  const k = rockness(x, z);
  const rock = 0.02 - 0.012 * (x * x * 0.7 + (z + 0.6) * (z + 0.6)) + (vnoise(x * 1.3, z * 1.3) - 0.5) * 0.10;
  h += (Math.max(rock, h) - h) * k;
  h -= 0.10 * (1 - smooth(PATH_W * 0.6, PATH_W * 1.5, pathDist(x, z))) * (1 - k);
  // the long bedrock ridge the sun goes down behind
  h += 3.6 * smooth(27, 32, -z + (vnoise(x * 0.3, 3) - 0.5) * 3) * (0.55 + 0.45 * Math.cos((x - 3) * 0.075));
  return h * smooth(0.75, 1.7, r);                                    // flat under the chair
}
export function groundNormal(x, z, out = new THREE.Vector3(), e = 0.12) {
  return out.set(groundHeight(x - e, z) - groundHeight(x + e, z), 2 * e, groundHeight(x, z - e) - groundHeight(x, z + e)).normalize();
}

// THE GRANITE. It stands front right, close enough to be company.
export const STONE = { x: 4.6, z: -5.6, h: 2.7, r: 0.95, ry: -0.5 };

// TREES: { kind, x, y, z, h, r (trunk radius at breast height), lean, dir, seed }
//   pine    tall bare orange trunk, crown only in the top third
//   birch   white trunk, fine hanging twigs, no leaves
//   sapling thin grey-green stems, many
//   snag    the one dead, broken pine in the clearing
export const TREES = (() => {
  const rnd = rng(20201122), out = [];
  const add = (kind, x, z, h, r, lean = rnd() * 0.05, dir = rnd() * 6.283) =>
    out.push({ kind, x, z, y: groundHeight(x, z), h, r, lean, dir, seed: (rnd() * 1e9) | 0 });
  const clear = (x, z, gap) => Math.hypot(x, z) > 3.4 && pathDist(x, z) > PATH_W + 0.35
    && Math.hypot(x - STONE.x, z - STONE.z) > 2.1 && out.every(t => Math.hypot(t.x - x, t.z - z) > gap);
  add('snag', -4.4, -9.2, 6.4, 0.17, 0.10, 2.6);
  // hand-placed: the frame around the sun, as in the photograph
  add('pine', -1.7, -8.6, 15, 0.15); add('pine', 2.5, -7.6, 17, 0.21, 0.02);
  add('pine', 1.75, -12.5, 14, 0.12); add('pine', -0.9, -15.5, 15, 0.12);
  add('birch', -7.2, -5.6, 12, 0.09); add('birch', 9.4, -3.0, 13, 0.10); add('birch', -6.0, 4.8, 12, 0.10);
  const lane = (x, z) => z < -5 && Math.abs(x - -z * Math.tan(SUN_AZ)) < 0.9;      // keep the sun open
  const fill = (n, kind, pick, gap, h, r) => { for (let i = 0, tries = 0; i < n && tries < n * 60; tries++) {
    const [x, z] = pick(); if (Math.hypot(x, z) > WOOD_R - 1 || !clear(x, z, gap) || lane(x, z)) continue;
    add(kind, x, z, h[0] + rnd() * (h[1] - h[0]), r[0] + rnd() * (r[1] - r[0])); i++; } };
  const ring = (a, b) => () => { const q = rnd() * 6.283, d = Math.sqrt(a * a + rnd() * (b * b - a * a)); return [Math.cos(q) * d, Math.sin(q) * d]; };
  const box = (x0, x1, z0, z1) => () => [x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0)];
  fill(26, 'pine', box(3, 24, -26, -3), 1.7, [12, 18], [0.10, 0.20]);     // the dense side
  fill(54, 'pine', ring(11, 36), 2.0, [12, 18], [0.10, 0.20]);
  fill(20, 'birch', ring(8, 32), 2.2, [9, 14], [0.05, 0.11]);
  fill(46, 'sapling', box(-14, 2, -20, -4.5), 0.7, [3, 6.5], [0.012, 0.03]);
  fill(90, 'sapling', ring(5.5, 26), 0.7, [2.5, 6], [0.012, 0.03]);
  return out;
})();
// The young spruces under the pines, in families: a tall one and its small ones.
// Their own list, so nobody who asks for "the nearest tree" is handed a bush.
export const SPRUCES = (() => {
  const rnd = rng(61124), out = [];
  const add = (x, z, h) => out.push({ kind: 'spruce', x, z, y: groundHeight(x, z), h, r: 0.045 + h * 0.008, seed: (rnd() * 1e9) | 0 });
  const free = (x, z) => Math.hypot(x, z) > 7.5 && pathDist(x, z) > 1.7 && rockness(x, z) < 0.05 && Math.hypot(x - STONE.x, z - STONE.z) > 2.8
    && !(z < 0 && Math.abs(x + z * Math.tan(SUN_AZ)) < 2.2) && TREES.every(t => t.r < 0.04 || Math.hypot(t.x - x, t.z - z) > 0.9) && out.every(t => Math.hypot(t.x - x, t.z - z) > 0.55 + 0.12 * (t.h));
  for (const [x, z, h] of [[-9.4, -12.6, 4.6], [-10.6, -11.4, 1.7], [-8.3, -13.6, 2.3], [9.6, -9.4, 3.8], [10.6, -8.2, 1.5], [-10.4, -0.8, 3.1], [-11.3, 0.8, 1.3], [-9.6, 1.0, 0.9],
    [-3.9, 10.2, 2.5], [-2.7, 11.0, 1.1], [2.6, 12.4, 4.4], [3.9, 11.4, 1.5], [11.6, 3.2, 3.3], [12.6, 1.9, 1.4], [-7.6, 8.4, 1.6]]) if (free(x, z)) add(x, z, h);
  for (let i = 0, n = 0; n < 40 && i < 2000; i++) { const q = rnd() * 6.283, d = Math.sqrt(170 + rnd() * 980), x = Math.cos(q) * d, z = Math.sin(q) * d, h = 1.6 + rnd() * rnd() * 7;
    if (free(x, z) && meadow(x, z) < 0.35) { add(x, z, h); n++; } }
  return out;
})();
// What you cannot walk through: { x, z, r }
export const SOLIDS = [{ x: STONE.x, z: STONE.z, r: STONE.r + 0.25 },
  ...TREES.filter(t => t.r > 0.04).map(t => ({ x: t.x, z: t.z, r: t.r + 0.2 })),
  ...SPRUCES.map(t => ({ x: t.x, z: t.z, r: 0.2 + t.h * 0.09 })),
  { x: 0.80, z: -0.27, r: 0.40 }];                                       // the stump with the cup on it

// ONE WIND. A gust is a travelling wave, so you see it cross the clearing
// before you hear it in your own pines. The CPU and the GPU ask the same sum.
export const WIND = { dx: 0.88, dz: 0.475, speed: 5.5 };
export const uTime = uniform(0), uWind = uniform(1);       // main.js sets both
export function wind(x, z, t) {                            // 0..~1.1
  const s = (x * WIND.dx + z * WIND.dz) - WIND.speed * t, c = z * WIND.dx - x * WIND.dz;
  const a = 0.5 + 0.5 * Math.sin(s * 0.13 + 0.9 * Math.sin(c * 0.08 + t * 0.05));
  const b = 0.5 + 0.5 * Math.sin(s * 0.041 + 1.7);
  return (0.14 + 0.95 * a * a * b) * uWind.value;
}
export function windNode(x, z) {                           // the same, as TSL
  const s = x.mul(WIND.dx).add(z.mul(WIND.dz)).sub(uTime.mul(WIND.speed)), c = z.mul(WIND.dx).sub(x.mul(WIND.dz));
  const a = sin(s.mul(0.13).add(sin(c.mul(0.08).add(uTime.mul(0.05))).mul(0.9))).mul(0.5).add(0.5);
  const b = sin(s.mul(0.041).add(1.7)).mul(0.5).add(0.5);
  return float(0.14).add(a.mul(a).mul(b).mul(0.95)).mul(uWind);
}

// THE LOOK. 0 = the afternoon of the photographs. 1 = the lantern night: dark,
// snowing, lights strung in the pines. main.js eases it; everyone reads it.
export const LOOK = { v: 0, u: uniform(0) };
// THE WINTER. How much snow lies, 0..1. It was the same thing as night until v41;
// now the date has it, and turning the night on by hand still brings it along.
export const WINTER = { v: 0, u: uniform(0), real: 0 };
export const LAT = 60.2, FACE = 199 * Math.PI / 180, SKY_R = 140;
export function season(d, live) { WINTER.real = live ? snowAt(d) : 0; }
// hand: 1 the night is being turned on by hand and brings its snow, -1 it is
// being turned off and takes it away again, 0 the clock has it.
export function winterTick(dt, hand) {
  const to = Math.max(WINTER.real, hand > 0 ? LOOK.v : hand < 0 ? Math.min(WINTER.v, LOOK.v) : 0);
  WINTER.u.value = WINTER.v += Math.max(-dt / 6, Math.min(dt / 6, to - WINTER.v));
}
// Shared light, written by light.js and read by anyone who shades by hand.
export const SUN = { dir: new THREE.Vector3(Math.sin(SUN_AZ), 0.13, -Math.cos(SUN_AZ)).normalize(),
  color: uniform(new THREE.Color(1, 0.8, 0.52)), haze: uniform(new THREE.Color(0.8, 0.74, 0.62)) };
export const TIER = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest\b/.test(location.search)
  ? { name: 'quest', density: 0.55, shadow: 1024, scale: 1.0 } : { name: 'desk', density: 1, shadow: 2048, scale: 1.0 };
