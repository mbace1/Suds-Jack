// The 1,170 m of Flowsnow 2.0's slice. Pure: no DOM, no three.js, no clock.
//
// 1.0 asks a formula for its height, 3 us a time, and the picture asks a
// different, coarser version of it. Here the formula is run ONCE into a one-metre
// grid and everything after that - the rider, the flakes, the mesh on the GPU -
// reads the same grid through the same cubic spline. So they cannot disagree
// about where the ground is, the curvature the pump lives on is smooth, and a
// height costs a tenth of what it did.

export const RUN = 1170;                      // metres down to the village
export const W = 256, D = 1344;               // grid cells, one metre each
export const X0 = -128, Z0 = 56;              // the corner: x grows right, d grows downhill (-z)
export const GRADE = 0.27;
export const ROLL = 25;                       // metres from one hollow to the next
export const ROLL_FROM = 45, ROLL_TO = 190;
export const FORK = 194, JOIN = 420;          // where the way down splits, and meets again
export const LIP = 458;                       // the big jump
export const SLIDE = 562, SLIDE_TO = 905;     // where you are chased, and where it stops
export const DARK = 950;                      // and from here you see by what you saved
export const VILLAGE = 1200;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;

function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
}

// ---- the plan -----------------------------------------------------------------
// The slope down the middle, as steepness by distance and then summed: a drop in,
// an even pitch, a steep landing under the jump, and the ground easing to nothing
// where people would build houses.
function pitch(d) {
  let g = GRADE;
  g += 0.34 * smooth(-6, 6, d) * (1 - smooth(18, 34, d));             // the drop in
  g -= 0.19 * (1 - smooth(-24, -2, d));                               // the shelf you start on
  g += 0.30 * smooth(LIP + 16, LIP + 30, d) * (1 - smooth(LIP + 62, LIP + 84, d));   // the landing
  g += 0.05 * smooth(LIP + 84, LIP + 120, d) * (1 - smooth(SLIDE_TO - 30, SLIDE_TO, d));         // the chase is steep
  g -= 0.12 * smooth(SLIDE_TO - 10, SLIDE_TO + 20, d) * (1 - smooth(DARK - 5, DARK + 30, d));    // the bench it dies on
  g -= 0.05 * smooth(DARK - 5, DARK + 30, d);                         // the dark is slower
  g -= 0.165 * smooth(RUN - 46, RUN + 8, d);                          // the run-out
  return g;
}
const PROFILE = new Float32Array((D + 40) * 2);
{ let y = 0; for (let i = 0; i < PROFILE.length; i++) { PROFILE[i] = y; y -= pitch(i / 2 - 80) * 0.5; } }
const Y0 = PROFILE[160];
const profile = d => { const f = clamp((d + 80) * 2, 0, PROFILE.length - 2), i = Math.floor(f); return mix(PROFILE[i], PROFILE[i + 1], f - i) - Y0; };

const middle = d => 11 * Math.sin(d / 62) * smooth(20, 90, d) * (1 - smooth(LIP - 60, LIP - 10, d) * 0.999)
  + 13 * Math.sin((d - DARK) / 27) * smooth(DARK - 10, DARK + 30, d) * (1 - smooth(RUN - 60, RUN - 15, d));      // the dark has bends in it
const apart = d => smooth(FORK, FORK + 88, d) * (1 - smooth(JOIN - 84, JOIN, d));   // 0 together .. 1 split
// the three ways to be on the mountain: 'left' is the deep line, 'right' is the ridge
export function lineOf(d, way = 'right') { return middle(d) + apart(d) * 27 * (way === 'left' ? -1 : 1); }
export const forked = d => apart(d) > 0.05;

const roll = d => 0.5 - 0.5 * Math.cos((d - ROLL_FROM) / ROLL * Math.PI * 2);        // 0 in a hollow, 1 on a crest
export const hollows = [];
for (let d = ROLL_FROM + ROLL; d < ROLL_TO; d += ROLL) hollows.push(d);
const RIDGE_ROLL = 27, RIDGE_FROM = FORK + 66;
const ridgeRoll = d => 0.5 - 0.5 * Math.cos((d - RIDGE_FROM) / RIDGE_ROLL * Math.PI * 2);
export const ridgeHollows = [1, 2, 3].map(k => RIDGE_FROM + k * RIDGE_ROLL);

// and the chase: longer, because you are faster
const RUSH = 34, RUSH_FROM = SLIDE + 14, RUSH_N = 9;
const rush = d => 0.5 - 0.5 * Math.cos((d - RUSH_FROM) / RUSH * Math.PI * 2);
export const rushHollows = Array.from({ length: RUSH_N }, (_, k) => RUSH_FROM + (k + 1) * RUSH);

// long slow swells under the powder: the same verb at a different tempo
const DEEP_ROLL = 35, DEEP_FROM = FORK + 60;
const deepRoll = d => 0.5 - 0.5 * Math.cos((d - DEEP_FROM) / DEEP_ROLL * Math.PI * 2);
export const deepHollows = [1, 2].map(k => DEEP_FROM + k * DEEP_ROLL);

function shape(x, d) {
  const c = middle(d), a = apart(d), off = x - c;
  let y = profile(d);
  // the valley: open floor, walls that saturate rather than stop
  const half = 20 + 34 * a + 12 * smooth(LIP, LIP + 60, d) * (1 - 0.8 * smooth(SLIDE_TO, DARK + 20, d)) + 24 * smooth(RUN - 40, RUN + 10, d);
  y += 26 * Math.tanh(Math.max(0, Math.abs(off) - half) / 46);
  // the rollers
  const rows = smooth(ROLL_FROM - 4, ROLL_FROM + 10, d) * (1 - smooth(ROLL_TO - 12, ROLL_TO, d));
  y += 1.75 * roll(d) * rows * (1 - smooth(17, 30, Math.abs(off)));
  // the island between the two lines
  y += a * 8.5 * Math.exp(-((off / 11.5) ** 2));
  // the ridge: a raised back with its own rollers and a fall-away either side
  const r = off - 27 * a, ra = smooth(0.5, 1, a);
  y += ra * 3.2 * Math.exp(-((r / 13) ** 2));
  y += ra * 1.9 * ridgeRoll(d) * smooth(RIDGE_FROM, RIDGE_FROM + 8, d) * (1 - smooth(RIDGE_FROM + RIDGE_ROLL * 3.4, RIDGE_FROM + RIDGE_ROLL * 3.9, d)) * Math.exp(-((r / 12) ** 2));
  // the deep line: a trough the wind has filled
  y -= ra * 2.2 * Math.exp(-(((off + 27 * a) / 15) ** 2));
  y += ra * 1.7 * deepRoll(d) * smooth(DEEP_FROM, DEEP_FROM + 10, d) * (1 - smooth(DEEP_FROM + 92, DEEP_FROM + 104, d)) * Math.exp(-(((off + 27 * a) / 17) ** 2));
  // the jump: sixteen metres of transition to a lip you can see from the ridge
  const u = clamp((d - (LIP - 17)) / 17, 0, 1), across = 1 - smooth(9, 15, Math.abs(off));
  if (d <= LIP) y += 3.7 * u * u * across;
  // the chase
  const go = smooth(RUSH_FROM, RUSH_FROM + 12, d) * (1 - smooth(RUSH_FROM + RUSH * (RUSH_N + 0.4), RUSH_FROM + RUSH * (RUSH_N + 0.9), d)) * (1 - smooth(8, 14, Math.abs(off)));
  y += 2.7 * rush(d) * go;
  // wind on the open snow, kept off anything you ride for its shape
  const quiet = Math.max(go, rows * (1 - smooth(14, 26, Math.abs(off))), smooth(LIP - 40, LIP - 22, d) * (1 - smooth(LIP + 100, LIP + 130, d)) * (1 - smooth(12, 24, Math.abs(off))), ra * Math.exp(-((r / 12) ** 2)));
  y += (noise(x / 26, d / 31) * 0.8 + noise(x / 9, d / 11) * 0.16) * (1 - 0.92 * quiet);
  return y;
}
function snow(x, d) {
  const c = middle(d), a = apart(d), off = x - c;
  let v = 0.22 + 0.55 * smooth(12, 26, Math.abs(off)) + noise(x / 17 + 9, d / 19) * 0.12;
  v = mix(v, 1.15, smooth(0.35, 0.9, a) * Math.exp(-(((off + 27 * a) / 17) ** 2)));
  v = mix(v, 0.14, smooth(0.35, 0.9, a) * Math.exp(-(((off - 27 * a) / 12) ** 2)));
  v = mix(v, 0.08, smooth(LIP - 32, LIP - 18, d) * (1 - smooth(LIP, LIP + 3, d)));
  v = mix(v, 0.55, smooth(LIP + 24, LIP + 40, d) * (1 - smooth(LIP + 80, LIP + 110, d)));
  v = mix(v, 0.10 + 0.75 * smooth(4.5, 9, Math.abs(off)), smooth(SLIDE, SLIDE + 20, d) * (1 - smooth(SLIDE_TO - 20, SLIDE_TO + 10, d)));  // off the fast line it is deep
  v = mix(v, 0.16 + 0.85 * smooth(5, 9, Math.abs(off)), smooth(DARK - 20, DARK + 10, d) * (1 - smooth(RUN - 40, RUN - 10, d)));
  return Math.max(0.05, v);
}

// ---- the grid -----------------------------------------------------------------
export const H = new Float32Array(W * D);
export const S = new Float32Array(W * D);
for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = X0 + i, d = j - Z0; H[j * W + i] = shape(x, d); S[j * W + i] = snow(x, d); }

const B = new Float64Array(12);
function weights(t, o) {                      // the uniform cubic B-spline, and its slope
  const s = 1 - t, t2 = t * t, t3 = t2 * t;
  B[o] = s * s * s / 6; B[o + 1] = (3 * t3 - 6 * t2 + 4) / 6; B[o + 2] = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6; B[o + 3] = t3 / 6;
}
const G = [0, 0, 0];                          // height, dy/dx, dy/dd
function surface(x, z) {
  const fx = clamp(x - X0, 1, W - 3), fd = clamp(-z + Z0, 1, D - 3);
  const i = Math.floor(fx), j = Math.floor(fd), t = fx - i, v = fd - j;
  weights(t, 0); weights(v, 4);
  const dw = [-0.5 * (1 - t) * (1 - t), 1.5 * t * t - 2 * t, -1.5 * t * t + t + 0.5, 0.5 * t * t];
  const dv = [-0.5 * (1 - v) * (1 - v), 1.5 * v * v - 2 * v, -1.5 * v * v + v + 0.5, 0.5 * v * v];
  let h = 0, gx = 0, gd = 0;
  for (let b = 0; b < 4; b++) {
    const row = (j - 1 + b) * W + i - 1;
    const p = H[row], q = H[row + 1], r = H[row + 2], s = H[row + 3];
    const l = p * B[0] + q * B[1] + r * B[2] + s * B[3];
    h += l * B[4 + b]; gd += l * dv[b]; gx += (p * dw[0] + q * dw[1] + r * dw[2] + s * dw[3]) * B[4 + b];
  }
  G[0] = h; G[1] = gx; G[2] = gd; return G;
}
export const height = (x, z) => surface(x, z)[0];
export function depth(x, z) {
  const fx = clamp(x - X0, 0, W - 2), fd = clamp(-z + Z0, 0, D - 2), i = Math.floor(fx), j = Math.floor(fd);
  const o = j * W + i; return mix(mix(S[o], S[o + 1], fx - i), mix(S[o + W], S[o + W + 1], fx - i), fd - j);
}
export function normal(x, z, out = [0, 1, 0]) {
  const g = surface(x, z), l = 1 / Math.hypot(g[1], 1, g[2]);
  out[0] = -g[1] * l; out[1] = l; out[2] = g[2] * l; return out;       // z = -d flips the last one
}
// how hard the ground bends along a heading: + in a hollow, - over a crest, in 1/m
export function bend(x, z, hx, hz, r = 2.6) {
  const h0 = height(x, z), a = height(x + hx * r, z + hz * r), b = height(x - hx * r, z - hz * r);
  const s = (a - b) / (2 * r);
  return (a - 2 * h0 + b) / (r * r) / (1 + s * s) ** 1.5;
}

// ---- what stands on it ----------------------------------------------------------
export const trees = [], houses = [];
{
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let k = 0; k < 5200 && trees.length < 620; k++) {
    const d = -30 + rnd() * 1260, x = X0 + 14 + rnd() * (W - 28);
    const a = apart(d), off = x - middle(d);
    const clear = a > 0.15 ? Math.min(Math.abs(off + 27 * a), Math.abs(off - 27 * a)) : Math.abs(off);
    const island = a > 0.6 && Math.abs(off) < 11;
    if (clear < (d > SLIDE_TO + 20 ? 11 : d > SLIDE - 30 ? 25 : d > LIP - 30 ? 21 : island ? 13 : 15)) continue;
    if (d > VILLAGE - 45 && Math.abs(off) < 62) continue;
    if (noise(x / 24 + 3, d / 24) < (island ? -0.4 : 0.02)) continue;                    // woods, not a pattern
    if (trees.some(t => Math.hypot(t.x - x, t.z + d) < 3.2)) continue;
    trees.push({ x, z: -d, y: height(x, -d) - 0.25, h: 5 + rnd() * 6, yaw: rnd() * 6.28, tone: rnd() });
  }
  // the dark is a way through a wood: trees either side of every bend
  for (let d = DARK + 22; d < RUN - 42; d += 6.5) for (const side of [-1, 1]) {
    if (rnd() < 0.22) continue;
    const e = d + rnd() * 4, x = middle(e) + side * (9.5 + rnd() * 4.5); if (trees.some(t => Math.hypot(t.x - x, t.z + e) < 3)) continue;
    trees.push({ x, z: -e, y: height(x, -e) - 0.25, h: 5.5 + rnd() * 5, yaw: rnd() * 6.28, tone: rnd() });
  }
  trees.sort((a, b) => b.z - a.z);
  // the village: one street running away down the valley, which is the shape a
  // phone held upright can see all of. Nearest first
  const plan = [[-9, 9], [9.5, 5], [-10.5, -5], [10, -9], [-8.5, -19], [11, -23], [-10, -34], [10.5, -38], [-7, -50], [5.5, -54]];
  for (const [ox, od] of plan) {
    const d = VILLAGE - od, x = middle(d) + ox;
    houses.push({ x, z: -d, y: height(x, -d) - 0.2, yaw: (ox > 0 ? -1 : 1) * (0.32 + 0.25 * hash(od, ox)), size: 0.95 + 0.25 * hash(ox, od) });
  }
}

export const terrain = {
  height, depth, normal, bend, base: (x, z) => height(x, z) - depth(x, z), natural: height,
  lineX: z => { const d = -z; return lineOf(d, terrain.way); }, way: 'right', GRADE, trees, houses,
  TILE: 48, monolithsIn: () => [],             // the board model asks for standing stones; there are none
};
