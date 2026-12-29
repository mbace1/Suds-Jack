// The canyon — the 2.0 proof's course. One lap is 640 m and closes on itself.
//
// The floor is a height (floor(), written once and turned into GLSL by
// field.js like the lab's dunes). The walls are a WIDTH: at every height above
// the floor, how far the rock stands from the middle. That is one function
// too, and it may lean out over you, which a height map never can. The mesh,
// the hull, the camera and the light all ask it.
import { works } from './parts.js?v=2';

export const PERIOD = 640;
export const DEEP = 62;                      // m from the sand to the rim
const K = 0.009817477042468103;              // 2 pi / PERIOD

// ------------------------------------------------ rules: see field.js glsl()
/** The middle of the canyon. */
export function midX(z) {
  return 31 * Math.sin(0.009817477042468103 * z + 0.6) + 8.5 * Math.sin(0.019634954084936207 * z + 2.1) + 2.5 * Math.sin(0.04908738521234052 * z);
}
/** Half the width of the floor: a wide bowl, then a slot, then wide again. */
export function halfW(z) {
  const a = 0.5 + 0.5 * Math.sin(0.009817477042468103 * z + 1.35);
  const b = 0.5 + 0.5 * Math.sin(0.029452431127404312 * z - 0.4);
  return 11.5 + 15 * a * a + 5 * b;
}
/** The sand: long rolls, and banked up against both walls. */
export function floor(x, z) {
  const u = x - midX(z);
  const w = halfW(z);
  const k = 0.009817477042468103;
  const roll = 1.10 * Math.sin(k * z * 8 + x * 0.045 + 0.7 * Math.sin(k * z * 3)) + 0.42 * Math.sin(k * z * 13 - x * 0.10) + 0.05 * Math.sin(k * z * 41 - x * 0.21);
  // a banked wall of sand each side: the outside of a bend is a ramp to ride
  const q = Math.min(1.35, Math.abs(u) / w);
  const bank = 4.6 * q * q * q * q;
  // past the rock the desert above, so the far rings have something to be
  const t = Math.min(1, Math.max(0, (Math.abs(u) - w - 34) / 14));
  return roll + bank + (50 + 5 * Math.sin(x * 0.021 + z * k * 3)) * t * t * (3 - 2 * t);
}
export const HELPERS = [midX, halfW];
// ---------------------------------------------------------------------------

const ss = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const wrap = v => v - PERIOD * Math.round(v / PERIOD);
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
  const k = K * z, w = halfW(z), t = Y / DEEP, p = side * 1.7;
  // buttresses and alcoves: long ones the whole height, short ones that change with it
  let o = 3.4 * S(k * 9 + p) + 2.2 * S(k * 17 + p * 2 + t * 2.1) + 1.1 * S(k * 38 + p + t * 5) + 0.5 * S(k * 83 + t * 9 + p);
  const cut = S(k * 13 + p * 3); o += cut > 0.72 ? (cut - 0.72) * 16 : 0;             // side gullies
  // it leans out over the slot, and steps back near the rim
  const slot = 1 - ss(13, 24, w);
  o -= (4.5 + 5.5 * slot) * ss(0.12, 0.42, t) * (1 - ss(0.55, 0.85, t));
  o += 24 * ss(0.44, 1.0, t) * t + 1.5 * t;
  return Math.max(6.5, w + 1.5 + Math.max(o, -w * 0.45) * ss(-0.05, 0.10, t) + ledge(Y + 1.6 * S(k * 5 + p)) );
}

// the stacks: pillars left standing in the wide parts. Pass either side.
export const STACKS = [{ z: 46, off: 4, r: 6.2, h: 46 }, { z: -66, off: -4, r: 5.0, h: 33 }];
export function stackR(P, Y, a) { const t = Y / P.h; return Math.max(0.2, P.r * (0.80 + 0.42 * ss(0.25, 0.75, t) - 0.5 * ss(0.85, 1.08, t)) + 0.5 * S(a * 3 + Y * 0.22) + 0.35 * S(a * 7 - Y * 0.4) - 0.55 * ledge(Y)); }

/** Distance to the nearest rock, for a point Y above the sand. Negative inside. */
export function rock(x, Y, z) {
  const u = x - midX(z), s = u < 0 ? -1 : 1;
  let d = Math.abs(u) < 5 && halfW(z) > 16 ? 9 : Y > DEEP + 3 ? 20 : (wall(z, Math.max(0, Y), s) - Math.abs(u)) * 0.8;
  if (Y > DEEP - 6 && Y <= DEEP + 3) d = Math.max(d, Y - DEEP);
  for (const P of STACKS) {
    const dz = wrap(z - P.z), dx = u - P.off, q = dx * dx + dz * dz;
    if (q > 400) continue;
    d = Math.min(d, Math.max(Math.sqrt(q) - stackR(P, Math.max(0, Y), Math.atan2(dz, dx)), (Y - P.h)) * 0.85);
  }
  return Math.min(d, works(x, Y + floor(x, z), z) * 0.95);
}

// ------------------------------------------------------------ for the drivers
const curve = z => { const e = 9; return (midX(z + e) - 2 * midX(z) + midX(z - e)) / (e * e); };
/** The racing line: in toward the inside of each bend, round the stacks. */
export function lineX(z) {
  let o = Math.max(-1, Math.min(1, curve(z) * 170)) * Math.min(7, halfW(z) - 10);
  for (const P of STACKS) { const d = wrap(z - P.z), k = 1 - ss(16, 62, Math.abs(d)), side = P.off > 0 ? -1 : 1; o = o * (1 - k) + k * (P.off + side * (P.r + 6.5)); }
  return midX(z) + o;
}
/** Metres of floor to either side of the line that are safe to use. */
export const room = z => Math.max(0, halfW(z) - 9);
const slope = z => (lineX(z - 6) - lineX(z + 6)) / 12;
/** Fastest a sled can take the line here. */
export function cornerSpeed(z) { let c = 0; for (const d of [0, 12, 24, 38]) c = Math.max(c, Math.abs(slope(z - d - 6) - slope(z - d + 6)) / 12 * (1 - d * 0.008)); return Math.sqrt(15 / Math.max(c, 0.004)); }

// ---------------------------------------------------------------- the mesh
/**
 * Two sheets of wall and the stacks, one lap long. aInfo: sun, sky, and how
 * far up the wall (the shader wants the beds, not the world's y).
 */
export function mesh(step = 1.7, rise = 1.25) {
  const pos = [], loc = [], idx = [];
  const nz = Math.round(PERIOD / step), dz = PERIOD / nz, ny = Math.ceil((DEEP + 5) / rise);
  for (const s of [-1, 1]) {
    const o = loc.length, row = ny + 3;
    for (let j = 0; j <= nz; j++) {
      const z = 320 - j * dz, m = midX(z);
      for (let i = 0; i < row; i++) {
        // the last rows turn the corner and run back over the top
        const Y = Math.min(DEEP + 1.2 * S(z * K * 23) + 0.8 * S(z * K * 61), i * rise - 5), back = Math.max(0, i - (ny - 1));
        const u = wall(z, Math.max(0, Y), s) + [0, 6, 20, 44][back], x = m + s * u;
        pos.push(x, floor(m + s * Math.min(u, halfW(z) * 1.35), z) * (1 - ss(0, 14, Y)) + Y + (back > 1 ? -1.5 * back : 0), z); loc.push(back ? DEEP + 3 : Y + 1.6 * S(z * K * 5 + s * 1.7));
      }
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < row - 1; i++) { const a = o + j * row + i, b = a + 1, c = a + row, d = c + 1; if (s < 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  }
  for (const P of STACKS) {
    const o = loc.length, n = 40, h = Math.ceil((P.h + 4) / 1.2), m = midX(P.z);
    for (let i = 0; i <= h; i++) for (let j = 0; j <= n; j++) {
      const Y = Math.min(P.h, i * 1.2 - 4), a = j / n * 2 * Math.PI, r = i === h ? 0 : stackR(P, Math.max(0, Y), a);
      const z = P.z + S(a) * r, x = midX(z) + P.off + Math.cos(a) * r;
      pos.push(x, floor(m + P.off, P.z) * (1 - ss(0, 10, Y)) + Y, z); loc.push(Y);
    }
    for (let i = 0; i < h; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx), local: new Float32Array(loc) };
}
/** Smooth normals off the triangles; the two ends of the lap agree because they are the same place. */
export function normals(P, I) {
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
