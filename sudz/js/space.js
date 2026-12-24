// Where things are. The one place that turns the game's (lane, depth, height)
// into the world, so the grid, Jack and everything on it agree.
//
//   lane   0..8, a float while something moves between two
//   depth  0 at the horizon, PLAYER_DEPTH where Jack rides, about 1.05 gone past
//   up     world units above the grid's own level
//
// World: Jack rides at z = 0 looking down -z. Right is +x, up is +y. A lane is
// one unit and a bit wide; the horizon is 62 units away.

export const LANES = 9, MID = 4, LANE_W = 1.25, PLAYER_DEPTH = 0.88, FAR_Z = -62;
export const K = -FAR_Z / PLAYER_DEPTH;          // world units per unit of depth
export const RISE = 2.4;                         // terrain height 0..0.64 → 0..1.5 units
export const JUMP = 0.62;                        // the rules' jump height → world units

export const zOf = depth => (depth - PLAYER_DEPTH) * K;
export const depthOf = z => z / K + PLAYER_DEPTH;

// The grid bends, and never where you ride: nothing within 8 units of Jack moves
// sideways, so what you see beside you is exactly what you can touch.
export const river = { bend: 0, rise: 0 };       // neon.js eases these; both about -1..1
export function bendAt(z) { const d = Math.max(0, -z - 8) / 54; return { x: river.bend * 15 * d * d, y: river.rise * 7 * d * d }; }

// The big one, as far as the picture knows; neon.js keeps it. fly 0..1 while the
// great wave has him in the air, up how much taller height is drawn then,
// wall the z the wall stands at (above 0: there is none).
export const big = { fly: 0, up: 1, wall: 1 };

// out is any { x, y, z }
export function place(out, lane, depth, up = 0) {
  const z = zOf(depth), b = bendAt(z);
  out.x = (lane - MID) * LANE_W + b.x; out.y = up + b.y; out.z = z;
  return out;
}

// The rows are { depth, heights[9] } sorted far to near; heights are 0..0.64.
export function heightAt(rows, lane, depth) {
  if (!rows.length) return 0;
  let a = rows[0], b = rows[rows.length - 1];
  for (const r of rows) { if (r.depth <= depth && r.depth >= a.depth) a = r; if (r.depth >= depth && r.depth <= b.depth) b = r; }
  const lo = Math.max(0, Math.min(LANES - 1, Math.floor(lane))), hi = Math.min(LANES - 1, lo + 1), f = Math.max(0, Math.min(1, lane - lo));
  const at = r => r.heights[lo] * (1 - f) + r.heights[hi] * f, m = b.depth > a.depth ? Math.max(0, Math.min(1, (depth - a.depth) / (b.depth - a.depth))) : 0;
  return (at(a) * (1 - m) + at(b) * m) * RISE;
}

// One place and one palette a wave: `grid` the floor, `hot` what it turns where
// something has shaken it, `far` and `far2` the landmark on the horizon.
// What you want and what hurts keep their own colours in every wave: neon.js, INK.
export const WAVES = [
  { name: 'GIZA',       grid: '#1b3cff', hot: '#59e1ff', far: '#ffb03a', far2: '#ff5fa8', haze: '#3a1466' },
  { name: 'ATHENS',     grid: '#7a22ff', hot: '#ff7bf0', far: '#7fd4ff', far2: '#ffd34d', haze: '#0d2b72' },
  { name: 'THE CASTLE', grid: '#008f86', hot: '#8dffd9', far: '#b58cff', far2: '#ffe27a', haze: '#1c1250' },
  { name: 'MIAMI',      grid: '#d3187f', hot: '#ffb0dc', far: '#3ff0ff', far2: '#ff9a3c', haze: '#4a0f5e' },
  { name: 'THE BRIDGE', grid: '#2261d8', hot: '#bfe2ff', far: '#ff5a3c', far2: '#ffc65a', haze: '#0c1f55' },
  { name: 'PARIS',      grid: '#2f9a1c', hot: '#e6ff7a', far: '#ffd76a', far2: '#ff7ad9', haze: '#0f3a2c' },
  { name: 'DEEP SPACE', grid: '#5b5f86', hot: '#ffffff', far: '#c9a2ff', far2: '#4dffc3', haze: '#15102e' },
];
export const waveOf = n => WAVES[(Math.max(1, n) - 1) % WAVES.length];
