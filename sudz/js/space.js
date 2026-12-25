// Where things are. The one place that turns the game's (lane, depth, height)
// into the world, so the web, you and everything on it agree.
//
//   lane   0..8, a float while something moves between two; -.5..8.5 on a shut web
//   depth  0 at the horizon, PLAYER_DEPTH where you ride, about 1.05 gone past
//   up     world units off the web, along the way it faces there
//
// World: you ride at z = 0 looking down -z. Right is +x, up is +y.
//
// THE WEB IS NEVER JUST FLAT. Its cross-section is a list of angles, one per
// quarter lane: which way the web runs there. Walk along them and you have the
// shape. Mixing two shapes mixes their angles, so a floor rolls up into a pipe and
// a pipe shuts into a ring, and a lane never gets longer or shorter on the way.
// Shapes lie along the road (`keys`), so you see the next one coming.

export const LANES = 9, MID = 4, LANE_W = 1.25, PLAYER_DEPTH = 0.88, FAR_Z = -62;
export const K = -FAR_Z / PLAYER_DEPTH;          // world units per unit of depth
export const RISE = 2.4;                         // terrain height 0..0.64 → 0..1.5 units
export const JUMP = 0.62;                        // the rules' jump height → world units

export const zOf = depth => (depth - PLAYER_DEPTH) * K;
export const depthOf = z => z / K + PLAYER_DEPTH;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// ---- the shapes. u is lanes from the middle, -4.5..4.5; the answer is an angle.
export const N = 37, HALF = 18;                  // a point every quarter lane
const corner = (u, at, w = .3) => smooth((u - at + w) / (2 * w));
const both = f => u => u < 0 ? -f(-u) : f(u);    // the same on both sides
const SHAPE = {
  swell:  { a: u => -.1 * u },
  bowl:   { a: u => .21 * u },
  pipe:   { a: u => .36 * u },
  vee:    { a: both(u => .68 * Math.tanh(u * 1.6)) },
  twin:   { a: u => -.88 * Math.sin(u * Math.PI * 2 / 4.5) },
  castle: { a: u => { let v = 0; for (const [at, d] of [[-3.5, 1], [-2.5, -1], [-1.5, -1], [-.5, 1], [.5, 1], [1.5, -1], [2.5, -1], [3.5, 1]]) v += d * corner(u, at, .18); return v * 1.02; } },
  hill:   { a: u => -.24 * u },
  barrel: { a: u => -.36 * u },
  ess:    { a: u => .85 * Math.cos(u * .78) },
  ring:   { a: u => u * Math.PI * 2 / 9, shut: 1, w: 1.6 },
  square: { a: both(u => Math.PI / 2 * (corner(u, 1.125, .22) + corner(u, 3.375, .22))), shut: 1, w: 1.55 },
  tri:    { a: both(u => Math.PI * 2 / 3 * corner(u, 1.5, .25)), shut: 1, w: 1.7 },
  clover: { a: u => u * Math.PI * 2 / 9 + .8 * Math.sin(u * Math.PI * 8 / 9), shut: 1, w: 1.8 },
};
for (const s of Object.values(SHAPE)) { s.w ||= 1; s.shut ||= 0; s.th = Float32Array.from({ length: N }, (_, i) => s.a((i - HALF) / 4)); }

// What each wave runs through, and how far it rolls. A wave whose shapes are shut has
// no ends: game.js (SHUT) lets you go all the way round it, and the test compares the two.
export const ROADS = [
  { shapes: ['bowl', 'pipe', 'vee', 'pipe'], roll: 0 },
  { shapes: ['ring', 'square', 'ring'], roll: 0, shut: true },
  { shapes: ['twin', 'castle', 'vee', 'castle'], roll: .15 },
  { shapes: ['clover', 'ring', 'square', 'ring'], roll: 0, shut: true },
  { shapes: ['barrel', 'ess', 'hill', 'twin'], roll: .3 },
  { shapes: ['tri', 'ring', 'clover', 'ring'], roll: 0, shut: true },
  { shapes: ['castle', 'pipe', 'ess', 'pipe'], roll: .5 },
];
export const roadOf = n => ROADS[(Math.max(1, n) - 1) % ROADS.length];
const SHOW = ['pipe', 'ring', 'castle', 'pipe', 'twin', 'clover', 'vee', 'square', 'ess'];      // the title goes through them all

const EVERY = 50, TURN = 26;                     // units of road a shape lasts, and that it takes to become it
let keys = [{ s: -1e9, len: 1, sh: SHAPE.bowl, roll: 0 }];
const lay = (s, len, name, roll) => keys.push({ s, len, sh: SHAPE[name], roll });
const cut = s => { keys = keys.filter(k => k.s < s); if (!keys.length) keys = [{ s: -1e9, len: 1, sh: SHAPE.bowl, roll: 0 }]; };
export function roadTitle(s) { keys = [{ s: -1e9, len: 1, sh: SHAPE.pipe, roll: 0 }]; for (let i = 1; i < 400; i++) lay(s + i * 46, 30, SHOW[i % SHOW.length], 0); }
export function roadStart(s, wave) { keys = [{ s: -1e9, len: 1, sh: SHAPE[roadOf(wave).shapes[0]], roll: 0 }]; road(s, wave, 1); }
// The next wave, from where its great wave stands: the web opens out under your
// flight, `fly` units long, and has shut into its new shape before you land on it.
export function roadNext(s, wave, fly) { cut(s - 4); lay(s - 2, 12, 'swell', 0); road(s + fly * .5, wave, 0, fly * .36); keys = keys.slice(-40); }
function road(s, wave, from, first = TURN) { const r = roadOf(wave); for (let i = from; i < 12; i++) lay(s + i * EVERY, i ? TURN : first, r.shapes[i % r.shapes.length], r.roll * (i % 2 ? -1 : 1)); }

// ---- the web as it stands now: a table of points and the way each one faces.
// neon.js hands the same table to the graphics card, so there is one truth.
export const Z0 = -84, DZ = 1.6, ROWS = 60;
export const table = new Float32Array(N * ROWS * 4), shutAt = new Float32Array(ROWS), cx = new Float32Array(ROWS), cy = new Float32Array(ROWS), wide = { half: 4, top: 0, low: 0, shut: 0 };
export const ROUND_R = 2.86;                     // from a shut web to its middle: jump that high and you are across (game.js has the same number)
export const river = { bend: 0, rise: 0 };       // neon.js eases these; both about -1..1
export const web = { shut: false };              // the rules say you can go round
// The road bends, and never where you ride: nothing within 8 units of you moves
// sideways, so what you see beside you is exactly what you can touch.
export function bendAt(z) { const d = Math.max(0, -z - 8) / 54; return { x: river.bend * 15 * d * d, y: river.rise * 7 * d * d }; }

const th = new Float32Array(N), px = new Float32Array(N), py = new Float32Array(N);
export function shapeWeb(run, t, alive = 1) {
  let k = 0;
  for (let j = 0; j < ROWS; j++) {
    const z = Z0 + j * DZ, s = run - z;                                   // far rows are further along the road
    k = keys.length - 1; while (k > 0 && keys[k].s > s) k--;
    const B = keys[k], A = keys[Math.max(0, k - 1)], m = smooth((s - B.s) / B.len), w = (A.sh.w * (1 - m) + B.sh.w * m) * LANE_W / 4, shut = A.sh.shut * (1 - m) + B.sh.shut * m;
    const swell = alive * (.07 + .05 * Math.sin(s * .031)) * (1 - shut * .5), roll = (A.roll * (1 - m) + B.roll * m) * Math.sin(s * .045) * 1.05;
    for (let i = 0; i < N; i++) { const u = (i - HALF) / 4; th[i] = A.sh.th[i] * (1 - m) + B.sh.th[i] * m + swell * Math.sin(u * 1.35 + s * .11 - t * 1.7) * (1 - shut) + swell * .9 * u * Math.sin(t * 1.15 + s * .05) * .35 * (1 - shut); if (shut) th[i] += shut * swell * 1.6 * Math.sin(u * Math.PI * 4 / 9 + t * .9 + s * .06); }
    px[HALF] = py[HALF] = 0;
    for (let i = HALF + 1; i < N; i++) { const a = (th[i] + th[i - 1]) / 2; px[i] = px[i - 1] + Math.cos(a) * w; py[i] = py[i - 1] + Math.sin(a) * w; }
    for (let i = HALF - 1; i >= 0; i--) { const a = (th[i] + th[i + 1]) / 2; px[i] = px[i + 1] - Math.cos(a) * w; py[i] = py[i + 1] - Math.sin(a) * w; }
    const seal = shut ** 6, gx = (px[N - 1] - px[0]) * seal, gy = (py[N - 1] - py[0]) * seal, b = bendAt(z), cr = Math.cos(roll), sr = Math.sin(roll), Y = 2.6;
    shutAt[j] = shut; let mx = 0, my = 0;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1) - .5, x = px[i] - gx * f, y = py[i] - gy * f - Y, a = th[i] + roll, o = (j * N + i) * 4;
      table[o] = x * cr - y * sr + b.x; table[o + 1] = x * sr + y * cr + Y + b.y; table[o + 2] = -Math.sin(a); table[o + 3] = Math.cos(a); if (i) { mx += table[o]; my += table[o + 1]; }
    }
    cx[j] = mx / (N - 1); cy[j] = my / (N - 1);
  }
  // how wide and how high it stands where you are, for the camera
  let half = 0, top = -99, low = 99; const j0 = Math.round((-1 - Z0) / DZ) * N * 4;
  for (let i = 0; i < N; i++) { half = Math.max(half, Math.abs(table[j0 + i * 4])); top = Math.max(top, table[j0 + i * 4 + 1]); low = Math.min(low, table[j0 + i * 4 + 1]); }
  wide.shut = shutAt[j0 / N / 4]; wide.half = half; wide.top = top; wide.low = low;
}

// The big one, as far as the picture knows; neon.js keeps it. fly 0..1 while the
// great wave has you in the air, up how much taller height is drawn then,
// wall the z the wall stands at (above 0: there is none).
export const big = { fly: 0, up: 1, wall: 1 };

// out is any { x, y, z }; it also gets the way the web faces there (nx, ny) and
// that as an angle (turn): 0 on a floor, a quarter turn on a wall to your right
export function place(out, lane, depth, up = 0) {
  const z = zOf(depth);
  if (lane < -.5 || lane > 8.5) lane = web.shut ? ((lane + .5) % LANES + LANES) % LANES - .5 : clamp(lane, -.5, 8.5);
  const c = (lane + .5) * 4, i = Math.min(N - 2, Math.floor(c)), f = c - i, r = clamp((z - Z0) / DZ, 0, ROWS - 1.001), j = Math.floor(r), g = r - j;
  const o = (j * N + i) * 4, q = o + N * 4, at = e => (table[o + e] * (1 - f) + table[o + 4 + e] * f) * (1 - g) + (table[q + e] * (1 - f) + table[q + 4 + e] * f) * g;
  let nx = at(2), ny = at(3); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
  // near: 1 at the web, 0 in the middle of a ring, where a thing's own height off the web has to vanish
  // straight off the web to begin with; higher than that it goes up, or everybody in a pipe would meet in the middle
  const shut = shutAt[j] * (1 - g) + shutAt[j + 1] * g, cap = 4.2, d = up > 0 ? cap * (1 - Math.exp(-up / cap)) : up, bx = at(0), by = at(1);
  out.x = bx + nx * d; out.y = by + ny * d + (up - d); out.near = 1;
  // in a shut one, up is towards the middle, and every lane's way up meets every other's there
  if (shut > 0 && up > 0) { const k = up / ROUND_R, m = smooth(k), sx = (bx + nx * up) * (1 - m) + (bx + (cx[j] * (1 - g) + cx[j + 1] * g - bx) * k) * m, sy = (by + ny * up) * (1 - m) + (by + (cy[j] * (1 - g) + cy[j + 1] * g - by) * k) * m; out.x += (sx - out.x) * shut; out.y += (sy - out.y) * shut; out.near = 1 - shut * m; }
  out.z = z; out.nx = nx; out.ny = ny; out.turn = Math.atan2(-nx, ny);
  return out;
}

// The rows are { depth, heights[9] } sorted far to near; heights are 0..0.64.
export function heightAt(rows, lane, depth) {
  if (!rows.length) return 0;
  let a = rows[0], b = rows[rows.length - 1];
  for (const r of rows) { if (r.depth <= depth && r.depth >= a.depth) a = r; if (r.depth >= depth && r.depth <= b.depth) b = r; }
  const round = l => web.shut ? (l + LANES) % LANES : clamp(l, 0, LANES - 1), l0 = Math.floor(lane), lo = round(l0), hi = round(l0 + 1), f = lane - l0;
  const at = r => r.heights[lo] * (1 - f) + r.heights[hi] * f, m = b.depth > a.depth ? Math.max(0, Math.min(1, (depth - a.depth) / (b.depth - a.depth))) : 0;
  return (at(a) * (1 - m) + at(b) * m) * RISE;
}

// One figure and one palette a wave: `grid` the web, `hot` what it turns where
// something has shaken it, `far` and `far2` the figure on the horizon.
// What you want and what hurts keep their own colours in every wave: neon.js, INK.
export const WAVES = [
  { name: 'PRISM',       grid: '#1b3cff', hot: '#59e1ff', far: '#ffb03a', far2: '#ff5fa8', haze: '#3a1466' },
  { name: 'SPIRAL',     grid: '#7a22ff', hot: '#ff7bf0', far: '#7fd4ff', far2: '#ffd34d', haze: '#0d2b72' },
  { name: 'LATTICE', grid: '#008f86', hot: '#8dffd9', far: '#b58cff', far2: '#ffe27a', haze: '#1c1250' },
  { name: 'SUN',      grid: '#d3187f', hot: '#ffb0dc', far: '#3ff0ff', far2: '#ff9a3c', haze: '#4a0f5e' },
  { name: 'ARC', grid: '#2261d8', hot: '#74b4ff', far: '#ff5a3c', far2: '#ffc65a', haze: '#0c1f55' },
  { name: 'STAR',      grid: '#2f9a1c', hot: '#e6ff7a', far: '#ffd76a', far2: '#ff7ad9', haze: '#0f3a2c' },
  { name: 'ORBIT', grid: '#4b46a8', hot: '#a99dff', far: '#c9a2ff', far2: '#4dffc3', haze: '#15102e' },
];
export const waveOf = n => WAVES[(Math.max(1, n) - 1) % WAVES.length];
