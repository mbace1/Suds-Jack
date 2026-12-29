// The sand lab's FIELD — how far is this point from the sand?
//
// PLAN.md section 4: one function, and the physics, the drawing and the
// shadows all ask it. This is that function for the lab's test ground:
//
//   base(x, z)     the wind's dunes, as a height. Written ONCE, in JavaScript,
//                  and turned into GLSL by glsl() below, so the shader cannot
//                  hold a second copy that drifts.
//   sand(x, y, z)  the true distance field: the dunes, the hollow dune with a
//                  tunnel through it, the curling wave, and the sand banked up
//                  round the rocks. Negative inside.
//   rock(x, y, z)  the boulders the sand has banked against.
//
// The live sand (grooves, berms, slides) is live.js. It sits on top of base().
//
// The lab's dunes repeat every PERIOD metres both ways, so it is endless to
// drive and still one small set of meshes. The canyon does not repeat.
import { meshField } from './nets.js?v=1';
import * as C from './canyon.js?v=4';

// Two courses share this file's questions: the lab's open dunes, and the
// canyon (canyon.js). The page says which before anything loads; the worker
// is told in its own address.
export const COURSE = globalThis.POWDER_COURSE || new URLSearchParams(globalThis.location?.search || '').get('course') || 'lab';
const CANYON = COURSE === 'canyon';

export const PERIOD = 640;

// ------------------------------------------------------------- the dunes
// Rules for this body, because glsl() translates it with a few regexes: only
// `const`, Math.*, + - * /, and one return. No branches, no loops.
function labBase(x, z) {
  const k = 0.009817477042468103;                       // 2 pi / PERIOD
  const a = k * (x * 3 + z * 6) + 0.7 * Math.sin(k * (x * 5 - z * 2) + 1.3);
  const b = k * (x * 9 - z * 13) + 0.6 * Math.sin(k * (x * 4 + z * 7));
  const c = k * (x * 17 + z * 27) + 0.8 * Math.sin(k * (x * 11 - z * 6) + 2.1);
  // the crests lean downwind: a long face, then a steep one
  const h = 2.9 * Math.sin(a + 0.45 * Math.cos(a)) + 1.15 * Math.sin(b + 0.5 * Math.cos(b)) + 0.26 * Math.sin(c);
  // and the ground levels out along the middle, where the set pieces stand
  const zl = z + 145 - PERIOD * Math.floor((z + 145) / PERIOD + 0.5);
  const xl = x - PERIOD * Math.floor(x / PERIOD + 0.5);
  const mx = Math.min(1, Math.max(0, (Math.abs(xl) - 26) / 44));
  const mz = Math.min(1, Math.max(0, (Math.abs(zl) - 108) / 50));
  const m = 1 - (1 - mx * mx * (3 - 2 * mx)) * (1 - mz * mz * (3 - 2 * mz));
  return h * (0.16 + 0.84 * m);
}

/** The course's ground. Everything downstream calls this one. */
export const base = CANYON ? C.floor : labBase;

/** base() as GLSL, with the helpers it calls. The source above is the only copy there is. */
export function glsl(name = 'baseH') {
  const one = (fn, as) => {
    let s = fn.toString().replace(/\/\/.*$/gm, '');
    const args = s.slice(s.indexOf('(') + 1, s.indexOf(')')).split(',').map(a => `float ${a.trim()}`).join(', ');
    s = s.slice(s.indexOf('{') + 1, s.lastIndexOf('}'));
    s = s.replace(/Math\./g, '').replace(/\bPERIOD\b/g, String(PERIOD))
      .replace(/\b(?:const|let|var)\b/g, 'float')
      // every bare integer becomes a float: GLSL will not mix them
      .replace(/(?<![\w.])(\d+)(?![\w.])/g, '$1.0');
    return `float ${as}(${args}) {${s}}\n`;
  };
  if (!CANYON) return one(base, name);
  // one read of the table for all of it, not one a question
  return C.TRACK_GLSL + one(C.shape, 'shape') + `float ${name}(float x, float z) { vec4 a = track(z, 0), b = track(z, 1); return shape(x, z, a.x, a.y, a.z, a.w, b.x, b.y); }\n`;
}

export function baseGrad(x, z, e = 0.5) {
  return [(base(x + e, z) - base(x - e, z)) / (2 * e), (base(x, z + e) - base(x, z - e)) / (2 * e)];
}

// ---------------------------------------------------------- the set pieces
export const wrap = v => v - PERIOD * Math.round(v / PERIOD);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

/** Everything that is not plain dune stands inside this box, (x, z) in the period. */
export const BOX = { x0: -48, x1: 48, z0: -258, z1: -34, h: 13 };

/** Middle line of the tunnel, and of the wave's barrel, at z. */
const labTunnelX = z => 2.6 * Math.sin((z + 85) * 0.036);
const labBarrelX = z => -5 + 3 * Math.sin((z + 200) * 0.036);
export const tunnelX = labTunnelX, barrelX = labBarrelX;
export const TUNNEL = { z0: -118, z1: -52, r: 4.5, y: 2.1 };
export const WAVE = { z0: -238, z1: -162, r: 4.4, y: 2.7 };

// Where a piece has no height left it dives under the ground. Left level with
// it, "no piece here" is a second ground lying exactly on the first, and the
// fillet between the two lifts every floor for sixty metres around.
const dive = H => H - 2.2 * (1 - ss(0, 1.6, H));

/** The hollow dune: a long mound, a bore through it, and a hole in its roof. */
function hollow(x, Y, z) {
  const dx = x - tunnelX(z);
  // slopes a sled can climb: miss the mouth and you go over the top instead
  const m = 9.4 * (1 - ss(4.5, 31, Math.abs(dx))) * (1 - ss(6, 40, Math.abs(z + 85)));
  let f = (Y - dive(m)) * 0.7;
  const bore = Math.hypot(dx, Y - TUNNEL.y) - TUNNEL.r;
  f = smax(f, -bore, 2.0);
  const sky = Math.max(Math.hypot(dx - 1.2, z + 86) - 2.7, 3 - Y);
  return smax(f, -sky, 1.8);
}

/** The curl: a dune breaking like a wave, with a barrel to ride in. */
function curl(x, Y, z) {
  const u = x - barrelX(z);
  const e = ss(-240, -216, z) * (1 - ss(-184, -160, z));
  const top = 8.6 * e;
  // up the long back, over, and down the front: past the barrel's middle
  const H = top * ss(-27, -3.5, u) * (1 - ss(0.4, 5.6, u));
  let f = (Y - dive(H)) * 0.6;
  const r = WAVE.r * (0.35 + 0.65 * e);
  const barrel = Math.hypot((u - 0.9) * 0.94, Y - WAVE.y * (0.3 + 0.7 * e)) - r;
  return smax(f, -barrel, 2.0);
}

export const ROCKS = [
  // x, z, radii, sunk
  { x: 12.5, z: -139, a: 3.6, b: 3.0, c: 4.4, y: 0.9, r: 0.5 },
  { x: -17, z: -146, a: 2.4, b: 2.0, c: 2.2, y: 0.5, r: 1.9 },
  { x: 27, z: -196, a: 5.2, b: 6.4, c: 4.2, y: 1.6, r: 2.7 },
  { x: 20, z: -60, a: 2.8, b: 2.4, c: 3.4, y: 0.7, r: 0.9 },
];

/** The boulders. x, z in the period; Y above the dunes. */
function rocks(x, Y, z) {
  let d = 1e3;
  for (const R of ROCKS) {
    const dx = x - R.x, dz = z - R.z;
    if (dx * dx + dz * dz > 380) continue;
    const c = Math.cos(R.r), s = Math.sin(R.r);
    const u = (dx * c - dz * s) / R.a, w = (dx * s + dz * c) / R.c, v = (Y - R.y) / R.b;
    const lump = 0.07 * Math.sin(u * 4.1 + R.r) * Math.sin(v * 3.7 + 1) + 0.06 * Math.sin(w * 5.3 + v * 2);
    const facet = Math.max(Math.abs(u) * 0.72 + Math.abs(w) * 0.62, Math.abs(v) * 0.8 + Math.abs(u) * 0.5);
    const q = Math.max(Math.hypot(u, v, w), facet) - 1 + lump;
    d = Math.min(d, q * Math.min(R.a, R.b, R.c) * 0.8);
  }
  return d;
}

const inBox = (x, z) => x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1;

/** The set pieces alone, Y above the dunes: solid sand and rock, no ground. */
export function pieces(xw, Y, zw) {
  if (CANYON) return C.rock(xw, Y, zw);
  const x = wrap(xw), z = wrap(zw);
  if (!inBox(x, z)) return 30;
  return Math.min(hollow(x, Y, z), curl(x, Y, z), rocks(x, Y, z));
}

/**
 * The whole thing. Sand meets sand with a small fillet; sand meets rock with a
 * big one, which is the sand banked up against the stone.
 */
export function solid(xw, yw, zw) {
  if (CANYON) return Math.min((yw - base(xw, zw)) * 0.9, C.rock(xw, yw - base(xw, zw), zw));
  const Y = yw - base(xw, zw), x = wrap(xw), z = wrap(zw);
  const g = Y * 0.92;
  if (!inBox(x, z)) return g;
  const s = smin(g, Math.min(hollow(x, Y, z), curl(x, Y, z)), 1.6);
  return smin(s, rocks(x, Y, z), 2.6);
}

/** 0 sand .. 1 bare rock, for a point on the surface. */
export function rockiness(x, Y, z) {
  const s = smin(Y * 0.92, Math.min(hollow(x, Y, z), curl(x, Y, z)), 1.6);
  return ss(0.55, 1.15, s);
}

/** Outward normal of solid() at a world point, into `out`. */
export function normal(x, y, z, out, e = 0.25) {
  const nx = solid(x + e, y, z) - solid(x - e, y, z);
  const ny = solid(x, y + e, z) - solid(x, y - e, z);
  const nz = solid(x, y, z + e) - solid(x, y, z - e);
  const l = Math.hypot(nx, ny, nz) || 1;
  out.x = nx / l; out.y = ny / l; out.z = nz / l;
  return out;
}

/**
 * What is under this point? Falls from just above y until it meets the field:
 * the tunnel's floor when you are in the tunnel, the dune's back when you are
 * on top of it. `piece` says whether that is a set piece or the open dunes.
 */
export function under(x, z, y, out) {
  const b = base(x, z);
  out.h = b; out.piece = false;
  if (CANYON) return out;                    // walls stop you; only sand carries you
  if (!inBox(wrap(x), wrap(z))) return out;
  let hi = y + 0.9;
  // started inside it: climb out, but never through a roof
  let up = 0;
  while (solid(x, hi, z) < 0 && up < 14) { hi += 0.35; up++; }
  if (up >= 14) hi = y + 0.9;
  let lo = hi, d = solid(x, lo, z), n = 0;
  while (d > 0.004 && lo > b - 1 && n++ < 60) { hi = lo; lo -= Math.max(0.05, d * 0.9); d = solid(x, lo, z); }
  if (d < 0) for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (solid(x, m, z) > 0) hi = m; else lo = m; }
  const h = Math.max(b, lo);
  // a fillet's first centimetres still belong to the live sand
  if (h > b + 0.06) { out.h = h; out.piece = true; }
  return out;
}

/** Is the straight line from here toward the sun clear? 0 shade .. 1 light, soft. */
export function sunlit(x, y, z, s, far = 60) {
  let t = 0.25, v = 1;
  for (let i = 0; i < 48 && t < far; i++) {
    const d = solid(x + s.x * t, y + s.y * t, z + s.z * t);
    if (d < 0.01) return 0;
    v = Math.min(v, 9 * d / t);
    t += clamp(d * 0.95, 0.12, 3.5);
  }
  return clamp(v, 0, 1);
}

/** How open the sky is here, 0..1: five steps out along the normal. */
export function open(x, y, z, n) {
  let o = 0, w = 1;
  for (let i = 1; i <= 5; i++) {
    const h = 0.35 * i * i * 0.6;
    o += Math.max(0, h * 0.92 - solid(x + n.x * h, y + n.y * h, z + n.z * h)) * w / h;
    w *= 0.75;
  }
  return clamp(1 - o * 0.42, 0, 1);
}

/** The set pieces as a mesh. `cell` metres a voxel. */
export function meshPieces(cell) {
  return meshField({
    box: { x0: BOX.x0 + 1, x1: BOX.x1 - 1, y0: -0.7, y1: BOX.h, z0: BOX.z0 + 1, z1: BOX.z1 - 1 }, cell,
    // Y is height above the dunes in here, so the grid follows the ground
    f: (x, Y, z) => {
      const s = smin(Y * 0.92, Math.min(hollow(x, Y, z), curl(x, Y, z)), 1.6);
      return smin(s, rocks(x, Y, z), 2.6);
    },
    // only what stands clear of the dunes: the ground mesh draws the rest
    keep: Y => Y > 0.05,
    lift: base,
  });
}

/** What the canyon course adds for the page: its middle, its walls, its mesh. */
export const canyon = C;
