// two/bodies.js — boxes that hover, ram each other, dig their nose in and roll.
// Impulses at points, four springs for the pads, friction with a road that runs by.
// Everything is in the convoy's own frame: the road moves towards +z at road.V.
import * as M from './exact.js';
import { V3, spin, clamp } from './vec.js';

export const G = 24, CLEAR = .9;   // CLEAR: how high the pads hold the bottom of a truck
const PTS = (() => { const o = []; for (const x of [-.8, .8]) for (const y of [-.7, .7]) for (const z of [-1, 1]) o.push([x, y, z]); for (const z of [-.8, -.4, 0, .4, .8]) for (const s of [-1, 1]) for (const k of [-.75, .75]) { o.push([s, k, z]); o.push([k, s, z]); } return o; })();
const CORNERS = PTS.map((p, i) => [p, i]).filter(([p]) => Math.abs(p[1]) >= .7 && Math.abs(p[2]) >= .8 || Math.abs(p[2]) === 0).map(([, i]) => i);

export function box(half, mass, p) { const [x, y, z] = half, i = k => 3 / (mass * k); return { half, im: 1 / mass, ii: [i(y * y + z * z), i(x * x + z * z), i(x * x + y * y)], p, v: V3(), w: V3(), m: [1, 0, 0, 0, 1, 0, 0, 0, 1], s: 1, pads: [1, 1, 1, 1], power: 1, aim: { x: p.x, vz: 0 }, lean: 0, thrust: 10, dig: 0 }; }

/** Turn a world torque into a change of spin. */
function twist(b, x, y, z, k = 1) { const m = b.m, a = (x * m[0] + y * m[1] + z * m[2]) * b.ii[0] * k, c = (x * m[3] + y * m[4] + z * m[5]) * b.ii[1] * k, d = (x * m[6] + y * m[7] + z * m[8]) * b.ii[2] * k; b.w.x += a * m[0] + c * m[3] + d * m[6]; b.w.y += a * m[1] + c * m[4] + d * m[7]; b.w.z += a * m[2] + c * m[5] + d * m[8]; }
/** An impulse J at a point r away from the middle. */
export function push(b, rx, ry, rz, jx, jy, jz) { b.v.x += jx * b.im; b.v.y += jy * b.im; b.v.z += jz * b.im; twist(b, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx); }
export const speedAt = (b, p) => { const x = p.x - b.p.x, y = p.y - b.p.y, z = p.z - b.p.z, w = b.w; return V3(b.v.x + w.y * z - w.z * y, b.v.y + w.z * x - w.x * z, b.v.z + w.x * y - w.y * x); };
/** How much one unit of impulse along n at r changes the speed there. */
function give(b, rx, ry, rz, nx, ny, nz) { const tx = ry * nz - rz * ny, ty = rz * nx - rx * nz, tz = rx * ny - ry * nx, m = b.m, a = tx * m[0] + ty * m[1] + tz * m[2], c = tx * m[3] + ty * m[4] + tz * m[5], d = tx * m[6] + ty * m[7] + tz * m[8]; return b.im + a * a * b.ii[0] + c * c * b.ii[1] + d * d * b.ii[2]; }

/** Four pads. Each holds its own corner up, if it still works and there is road under it. */
function lift(b, h, road) {
  const m = b.m, [hx, hy, hz] = b.half; if (m[4] < .25) return; const per = 1 / b.im;
  for (let i = 0; i < 4; i++) {
    if (b.pads[i] <= 0) continue; const x = (i & 1 ? .82 : -.82) * hx, z = (i & 2 ? .74 : -.74) * hz, rx = m[0] * x - m[3] * hy + m[6] * z, ry = m[1] * x - m[4] * hy + m[7] * z, rz = m[2] * x - m[5] * hy + m[8] * z, X = b.p.x + rx, Y = b.p.y + ry, Z = b.p.z + rz;
    if (Y > CLEAR * 2.4 || Y < -.6 || !road.solid(X, Z)) continue; const vy = b.v.y + b.w.z * rx - b.w.x * rz, up = CLEAR + b.lean * x, a = clamp(G / 4 + 14 * (up - Y) - 1.7 * vy, 0, 22) * b.pads[i]; push(b, rx, ry, rz, 0, a * per * h, 0);
  }
}
/** Thrust towards the speed and the lane it wants, and a nose that follows. */
function drive(b, h, V) {
  const m = b.m; if (b.power <= 0 || m[4] < .5) return; const grip = b.power * h; b.v.x += clamp(5 * (b.aim.x - b.p.x) - 3.4 * b.v.x, -8, 8) * grip; b.v.z += clamp(3 * (b.aim.vz - b.v.z), -b.thrust, b.thrust) * grip;
  const yaw = M.atan2(m[6], m[8]), to = -clamp(b.v.x / Math.max(9, V) * .9, -.35, .35); b.w.y += (14 * (to - yaw) - 6 * b.w.y) * grip; b.w.x *= 1 - 1.2 * grip; b.w.z *= 1 - 1.2 * grip;
}

/** Move everything by h. onHit(a, b, point, speed) is told about every blow worth hearing. */
export function advance(list, h, road, onHit) {
  const C = [], V = road.V;
  for (const b of list) { if (b.hang) continue; b.v.y -= G * h; lift(b, h, road); drive(b, h, V); const k = 1 - .25 * h; b.w.x *= k; b.w.y *= k; b.w.z *= k; const s = M.hypot(b.w.x, b.w.y, b.w.z); if (s > 9) { b.w.x *= 9 / s; b.w.y *= 9 / s; b.w.z *= 9 / s; } }
  for (const a of list) {
    if (a.hang) continue; const m = a.m, [hx, hy, hz] = a.half, low = a.p.y - Math.abs(m[1]) * hx - Math.abs(m[4]) * hy - Math.abs(m[7]) * hz;
    if (low < .05 || Math.abs(a.p.x) + hx + hz > 13) for (const i of CORNERS) {   // the road, and the rail at its side
      const q = PTS[i], x = q[0] * hx, y = q[1] * hy, z = q[2] * hz, rx = m[0] * x + m[3] * y + m[6] * z, ry = m[1] * x + m[4] * y + m[7] * z, rz = m[2] * x + m[5] * y + m[8] * z, X = a.p.x + rx, Y = a.p.y + ry, Z = a.p.z + rz;
      if (Y < 0 && Y > -1.1 && road.solid(X, Z)) C.push({ a, b: null, rx, ry, rz, nx: 0, ny: 1, nz: 0, d: -Y, j: 0, tx: 0, ty: 0, tz: 0 });
      else if (Math.abs(X) > 12.9 && Math.abs(X) < 14 && Y < 1.3 && Y > -.5 && Math.abs(a.p.x) < 13) C.push({ a, b: null, rx, ry, rz, nx: -Math.sign(X), ny: 0, nz: 0, d: Math.abs(X) - 12.9, j: 0, tx: 0, ty: 0, tz: 0 });
    }
  }
  for (let i = 0; i < list.length; i++) for (let k = 0; k < i; k++) {
    const A = list[i], B = list[k]; if (A.hang || B.hang) continue; const R = A.half[2] + B.half[2] + 1, dx = A.p.x - B.p.x, dy = A.p.y - B.p.y, dz = A.p.z - B.p.z; if (dx * dx + dy * dy + dz * dz > R * R) continue;
    if (Math.abs(A.m[6]) + Math.abs(B.m[6]) < .06 && Math.abs(dx) > A.half[0] + B.half[0] + .2) continue;
    for (const [a, b] of [[A, B], [B, A]]) {
      const m = a.m, n = b.m, [hx, hy, hz] = a.half, [bx, by, bz] = b.half; let worst = 0, at = null;
      for (const q of PTS) {
        const x = q[0] * hx, y = q[1] * hy, z = q[2] * hz, rx = m[0] * x + m[3] * y + m[6] * z, ry = m[1] * x + m[4] * y + m[7] * z, rz = m[2] * x + m[5] * y + m[8] * z, X = a.p.x + rx - b.p.x, Y = a.p.y + ry - b.p.y, Z = a.p.z + rz - b.p.z;
        const u = X * n[0] + Y * n[1] + Z * n[2], ex = bx - Math.abs(u); if (ex <= 0) continue; const v = X * n[3] + Y * n[4] + Z * n[5], ey = by - Math.abs(v); if (ey <= 0) continue; const w = X * n[6] + Y * n[7] + Z * n[8], ez = bz - Math.abs(w); if (ez <= 0) continue;
        const o = ex < ey && ex < ez ? 0 : ey < ez ? 3 : 6, s = Math.sign(o === 0 ? u : o === 3 ? v : w) || 1, d = Math.min(ex, ey, ez), c = { a, b, rx, ry, rz, qx: X, qy: Y, qz: Z, nx: n[o] * s, ny: n[o + 1] * s, nz: n[o + 2] * s, d, j: 0, tx: 0, ty: 0, tz: 0 }; C.push(c);
        const vn = -rel(c, 0); if (vn > worst) { worst = vn; at = c; }
      }
      if (at && worst > 2.5) onHit(a, b, V3(a.p.x + at.rx, a.p.y + at.ry, a.p.z + at.rz), worst);
    }
  }
  for (const c of C) { c.k = 1 / (give(c.a, c.rx, c.ry, c.rz, c.nx, c.ny, c.nz) + (c.b ? give(c.b, c.qx, c.qy, c.qz, c.nx, c.ny, c.nz) : 0)); const vn = rel(c, V); c.bias = Math.min(3, .18 / h * Math.max(0, c.d - .03)) + (vn < -4 ? -vn * .12 : 0); }
  for (let it = 0; it < 6; it++) for (const c of C) {
    const s = c.b ? speedDiff(c) : roadDiff(c, V), vn = s.x * c.nx + s.y * c.ny + s.z * c.nz, was = c.j; c.j = Math.max(0, was + (c.bias - vn) * c.k); const j = c.j - was; hit(c, c.nx * j, c.ny * j, c.nz * j);
    let tx = c.tx - (s.x - c.nx * vn) * c.k * .8, ty = c.ty - (s.y - c.ny * vn) * c.k * .8, tz = c.tz - (s.z - c.nz * vn) * c.k * .8; const l = M.hypot(tx, ty, tz), max = (c.b ? .35 : c.a.dig || .55) * c.j; if (l > max) { tx *= max / l; ty *= max / l; tz *= max / l; } hit(c, tx - c.tx, ty - c.ty, tz - c.tz); c.tx = tx; c.ty = ty; c.tz = tz;
  }
  for (const c of C) if (!c.b && c.ny > .5 && c.j > 0) { c.a.scrape = Math.max(c.a.scrape || 0, Math.min(1, M.hypot(c.a.v.x, c.a.v.z - V) / 12)); c.a.at = V3(c.a.p.x + c.rx, .05, c.a.p.z + c.rz); }
  for (const b of list) { b.p.x += b.v.x * h; b.p.y += b.v.y * h; b.p.z += b.v.z * h; const s = M.hypot(b.w.x, b.w.y, b.w.z); if (s > 1e-5) { b.m = spin(b.m, V3(b.w.x / s, b.w.y / s, b.w.z / s), s * h); square(b.m); } }
}
const S = V3();
function speedDiff(c) { const a = c.a, b = c.b, w = a.w, q = b.w; S.x = a.v.x + w.y * c.rz - w.z * c.ry - b.v.x - q.y * c.qz + q.z * c.qy; S.y = a.v.y + w.z * c.rx - w.x * c.rz - b.v.y - q.z * c.qx + q.x * c.qz; S.z = a.v.z + w.x * c.ry - w.y * c.rx - b.v.z - q.x * c.qy + q.y * c.qx; return S; }
function roadDiff(c, V) { const a = c.a, w = a.w; S.x = a.v.x + w.y * c.rz - w.z * c.ry; S.y = a.v.y + w.z * c.rx - w.x * c.rz; S.z = a.v.z + w.x * c.ry - w.y * c.rx - V; return S; }
function rel(c, V) { const s = c.b ? speedDiff(c) : roadDiff(c, V); return s.x * c.nx + s.y * c.ny + s.z * c.nz; }
function hit(c, x, y, z) { push(c.a, c.rx, c.ry, c.rz, x, y, z); if (c.b) push(c.b, c.qx, c.qy, c.qz, -x, -y, -z); }
/** Keep three axes at right angles; small errors add up over a run. */
function square(m) { let l = M.hypot(m[6], m[7], m[8]); m[6] /= l; m[7] /= l; m[8] /= l; const d = m[0] * m[6] + m[1] * m[7] + m[2] * m[8]; m[0] -= d * m[6]; m[1] -= d * m[7]; m[2] -= d * m[8]; l = M.hypot(m[0], m[1], m[2]); m[0] /= l; m[1] /= l; m[2] /= l; m[3] = m[7] * m[2] - m[8] * m[1]; m[4] = m[8] * m[0] - m[6] * m[2]; m[5] = m[6] * m[1] - m[7] * m[0]; }
