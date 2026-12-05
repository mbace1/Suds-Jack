// THE RIVER — pure functions, no three.js, no physics engine, no DOM.
//
// Everything that wants to know about the water asks here: the buoyancy in
// sim.js, the terrain collider, the drawn terrain, the drawn water. One
// function per fact, so what you see is what you float on.
//
// Coordinates: the river runs DOWN -z. `s` is distance downstream, s = -z.
// x is across. y is up. The centreline meanders in x as a function of s.

export const LENGTH = 620;      // the finish line, in s
export const RUNOUT = 60;       // river that exists past the finish
export const START_S = 8;

// ── the course, as data ────────────────────────────────────────────────────
// rapids: [from, to, strength 0..1]. drops: [s, height]. A drop is a chute
// four metres long, so a 4 m drop is a 45° slide and a tube leaves the lip.
export const RAPIDS = [
  [70, 130, 0.6],
  [240, 330, 1.0],
  [430, 520, 0.9],
];
export const DROPS = [
  [160, 2.4],
  [350, 4.0],
  [480, 2.2],
];
export const WHIRLPOOLS = [
  { s: 205, u: -1.5, r: 5.5, pull: 5.0 },
  { s: 392, u: 2.0, r: 4.5, pull: 4.0 },
];

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function rapid(s) {
  let r = 0;
  for (const [a, b, k] of RAPIDS) {
    r = Math.max(r, k * smooth(a - 8, a + 8, s) * (1 - smooth(b - 8, b + 8, s)));
  }
  return r;
}

// slope of the water surface (positive = falling downstream)
function slopeAt(s) {
  let m = 0.006 + 0.05 * rapid(s);
  for (const [d, h] of DROPS) {
    const t = (s - (d - 2)) / 4;
    if (t > 0 && t < 1) m += h / 4 * 6 * t * (1 - t);   // d/ds of a smoothstep
  }
  return m;
}

// surface height is the integral of the slope: tabulated once, lerped after.
const STEP = 0.25;
const N = Math.ceil((LENGTH + RUNOUT + 80) / STEP) + 2;
const SURF = new Float32Array(N);
const S0 = -40;
{
  let y = 0;
  for (let i = 0; i < N; i++) {
    SURF[i] = y;
    y -= slopeAt(S0 + (i + 0.5) * STEP) * STEP;
  }
}
export function surfY(s) {
  const f = Math.max(0, Math.min(N - 1.001, (s - S0) / STEP));
  const i = f | 0, t = f - i;
  return SURF[i] + (SURF[i + 1] - SURF[i]) * t;
}
export const slope = slopeAt;

export const cx = s => 12 * Math.sin(s * 0.018) + 6 * Math.sin(s * 0.041 + 1.3);
export const dcx = s => 12 * 0.018 * Math.cos(s * 0.018) + 6 * 0.041 * Math.cos(s * 0.041 + 1.3);
export const halfW = s => 7.6 + 1.8 * Math.sin(s * 0.03 + 2) - 1.4 * rapid(s);

// speed of the current down the middle
export const speed = s => Math.min(10, 3 + 60 * slopeAt(s));

// ── waves ──────────────────────────────────────────────────────────────────
// Rapids are STANDING waves (the water moves, the shape mostly stays), so the
// phase drifts slowly rather than travelling at the current's speed.
export function wave(x, s, t) {
  const amp = 0.05 + 0.5 * rapid(s);
  return amp * (
    0.5 * Math.sin(s * 0.9 - t * 2.1 + x * 0.6) +
    0.3 * Math.sin(s * 1.7 + t * 1.3 - x * 1.1) +
    0.2 * Math.sin(x * 2.1 + s * 0.5 - t * 3.0));
}

function whirl(x, s, out) {
  // returns the dip; writes swirl velocity into out (x, z)
  let dip = 0;
  for (const w of WHIRLPOOLS) {
    const dx = x - (cx(w.s) + w.u), dz = -(s - w.s);     // z = -s
    const r2 = dx * dx + dz * dz;
    if (r2 > w.r * w.r * 6) continue;
    const g = Math.exp(-r2 / (w.r * w.r * 0.5));
    dip += 0.7 * g;
    if (out) {
      const r = Math.sqrt(r2) + 0.4;
      // tangential (counter-clockwise seen from above) plus a pull inward
      out.x += (-dz / r * w.pull - dx / r * 1.6) * g;
      out.z += (dx / r * w.pull - dz / r * 1.6) * g;
    }
  }
  return dip;
}

export function waterY(x, z, t) {
  const s = -z;
  return surfY(s) + wave(x, s, t) - whirl(x, s, null);
}

// The current at a point, written into out {x, z}. Fastest down the middle,
// slow at the banks, and it leans back toward the middle near an edge so
// nothing drifts ashore and stays there.
export function flow(x, z, out) {
  const s = -z, u = x - cx(s), hw = halfW(s);
  const k = Math.abs(u) / hw;
  if (k > 1.25) { out.x = 0; out.z = 0; return out; }
  const sp = speed(s) * Math.max(0.2, 1 - 0.6 * k * k);
  const tx = dcx(s), il = 1 / Math.hypot(tx, 1);
  out.x = tx * il * sp - Math.sign(u) * 1.2 * smooth(0.6, 1, k);
  out.z = -il * sp;
  whirl(x, s, out);
  return out;
}

// ── the ground ─────────────────────────────────────────────────────────────
const hash = (a, b) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
function bump(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export const BED = 1.7;         // depth of the river bed below the surface

// height of the ground, given how far outside the bank a point is (d < 0 is
// in the river)
export function groundAt(s, d, x) {
  const base = surfY(s);
  if (d < -2.2) return base - BED;
  if (d < 1.5) return base - BED + (BED + 1.1) * smooth(-2.2, 1.5, d);
  const far = Math.min(d - 1.5, 40);
  return base + 1.1 + far * 0.1 + bump(x * 0.09, s * 0.09) * far * 0.22;
}
export function ground(x, z) {
  const s = -z;
  return groundAt(s, Math.abs(x - cx(s)) - halfW(s), x);
}

// One grid, used for BOTH the drawn terrain and its collider.
const SIDE = [-3, -2.2, -1.2, -0.3, 0.6, 1.5, 3, 6, 12, 22, 40];
export function terrainGrid(ds = 2) {
  const rows = Math.ceil((LENGTH + RUNOUT + 30) / ds) + 1;
  const cols = SIDE.length * 2 + 3;
  const pos = new Float32Array(rows * cols * 3);
  const dist = new Float32Array(rows * cols);            // bank distance, for colouring
  for (let r = 0; r < rows; r++) {
    const s = -30 + r * ds, c0 = cx(s), hw = halfW(s);
    const us = [];
    for (let i = SIDE.length - 1; i >= 0; i--) us.push(-(hw + SIDE[i]));
    us.push(-(hw - 3) * 0.5, 0, (hw - 3) * 0.5);
    for (let i = 0; i < SIDE.length; i++) us.push(hw + SIDE[i]);
    for (let c = 0; c < cols; c++) {
      const x = c0 + us[c], d = Math.abs(us[c]) - hw, k = (r * cols + c) * 3;
      pos[k] = x; pos[k + 1] = groundAt(s, d, x); pos[k + 2] = -s;
      dist[r * cols + c] = d;
    }
  }
  const idx = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let n = 0;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + 1, e = a + cols, f = e + 1;
    idx[n++] = a; idx[n++] = b; idx[n++] = e;
    idx[n++] = b; idx[n++] = f; idx[n++] = e;
  }
  return { pos, idx, dist, rows, cols };
}

// ── what is IN the river ───────────────────────────────────────────────────
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const nearDrop = s => DROPS.some(([d]) => Math.abs(s - d) < 7);

// Rocks, ducks, barrels and logs — one table per course, from a seed.
export function populate(seed = 1) {
  const rnd = mulberry(seed);
  const rocks = [], ducks = [], floats = [];
  for (let s = 40; s < LENGTH - 15; s += 3.2) {
    const r = rapid(s);
    if (nearDrop(s)) continue;
    if (rnd() < 0.10 + 0.5 * r) {
      const hw = halfW(s), u = (rnd() * 2 - 1) * (hw - 1.2);
      const rad = 0.6 + rnd() * 0.9;
      // leave a lane: no two rocks side by side closing the river
      if (rocks.some(k => Math.abs(k.s - s) < 4 && Math.abs(k.u - u) < 3.4)) continue;
      rocks.push({ s, u, r: rad, x: cx(s) + u, z: -s, y: surfY(s) - rad * 0.25, spin: rnd() * 6 });
    }
  }
  const clear = (s, u) => !rocks.some(k => Math.abs(k.s - s) < 2 && Math.abs(k.u - u) < k.r + 1);
  for (let s = 30; s < LENGTH - 10; s += 7) {
    if (nearDrop(s)) continue;
    const n = rapid(s) > 0.3 ? 1 : 1 + (rnd() * 2.2 | 0);
    for (let i = 0; i < n; i++) {
      const ss = s + rnd() * 5, u = (rnd() * 2 - 1) * (halfW(ss) - 1.6);
      if (!clear(ss, u)) continue;
      ducks.push({ s: ss, u, gold: rnd() < 0.09 });
    }
  }
  for (let s = 55; s < LENGTH - 30; s += 26) {
    const ss = s + rnd() * 14;
    if (nearDrop(ss)) continue;
    const u = (rnd() * 2 - 1) * (halfW(ss) - 2.5);
    if (!clear(ss, u)) continue;
    floats.push({ s: ss, u, kind: rnd() < 0.5 ? 'log' : 'barrel', yaw: rnd() * 3.14 });
  }
  return { rocks, ducks, floats };
}
