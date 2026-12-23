// Where things are. The one place that turns the game's (lane, depth, height)
// into the world, so the river, Jack and everything on the water agree.
//
//   lane   0..8, a float while something moves between two
//   depth  0 at the horizon, PLAYER_DEPTH where Jack rides, about 1.05 gone past
//   up     world units above the water's own level
//
// World: Jack rides at z = 0 looking down -z. Right is +x, up is +y. A lane is
// one unit and a bit wide; the horizon is 62 units away.

export const LANES = 9, MID = 4, LANE_W = 1.25, PLAYER_DEPTH = 0.88, FAR_Z = -62;
export const K = -FAR_Z / PLAYER_DEPTH;          // world units per unit of depth
export const RISE = 2.4;                         // terrain height 0..0.64 → 0..1.5 units
export const JUMP = 0.62;                        // the rules' jump height → world units

export const zOf = depth => (depth - PLAYER_DEPTH) * K;
export const depthOf = z => z / K + PLAYER_DEPTH;

// The river bends, and never where you ride: nothing within 8 units of Jack moves
// sideways, so what you see beside you is exactly what you can touch.
export const river = { bend: 0, rise: 0 };       // world.js eases these; both about -1..1
export function bendAt(z) { const d = Math.max(0, -z - 8) / 54; return { x: river.bend * 15 * d * d, y: river.rise * 7 * d * d }; }

// The big one, as far as the picture knows; world.js keeps it. fly 0..1 while the
// wall of foam has him in the air, up how much taller height is drawn then,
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

// One palette a wave. Cold is what you want, warm is what you do not: bubbles,
// foam and Jack are never drawn in `grime`, and grime never glows.
export const WAVES = [
  { name: 'HAPPY HOUR',   sky: ['#160a3a', '#7a1f7d', '#ff7a59'], water: ['#062a52', '#0e7fb0'], foam: '#eafcff', line: '#35e8d8', glow: '#ff4fa3', bubble: '#8ff3ff', grime: '#8a5a1c' },
  { name: 'PINK SOAP',    sky: ['#2a0838', '#c2307f', '#ffc07a'], water: ['#3a0f4d', '#c04a9c'], foam: '#fff0fa', line: '#ff8ad0', glow: '#ffd166', bubble: '#c4f4ff', grime: '#7d5a12' },
  { name: 'LAST ORDERS',  sky: ['#08101f', '#17435a', '#6fd6c4'], water: ['#03252b', '#0c7a70'], foam: '#eafff6', line: '#6bffb8', glow: '#35e8d8', bubble: '#c8fff0', grime: '#a03a1c' },
  { name: 'GRAPEFRUIT',   sky: ['#3a0a1e', '#e0405a', '#ffd9a0'], water: ['#1b1a5e', '#6f7cf0'], foam: '#fff4fb', line: '#9df4ff', glow: '#ff4f6a', bubble: '#cdf6ff', grime: '#8a4310' },
  { name: 'BLUE MONDAY',  sky: ['#020410', '#0d1f6b', '#5a8bff'], water: ['#030a30', '#1a3fd0'], foam: '#eef3ff', line: '#6fa8ff', glow: '#b06bff', bubble: '#cfe0ff', grime: '#8a4a12' },
  { name: 'ACID WASH',    sky: ['#0b1f0a', '#4fa01a', '#f3ff6b'], water: ['#0a2a14', '#3fae3a'], foam: '#fbffe6', line: '#d4ff3a', glow: '#35e8d8', bubble: '#c9fff0', grime: '#8f2f12' },
  { name: 'LOCK-IN',      sky: ['#000000', '#2a0a3a', '#ff2f92'], water: ['#08020f', '#5a1a8a'], foam: '#ffffff', line: '#ff2f92', glow: '#35e8d8', bubble: '#ffffff', grime: '#b0521a' },
];
export const waveOf = n => WAVES[(Math.max(1, n) - 1) % WAVES.length];
