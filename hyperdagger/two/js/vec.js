// two/vec.js — small vector arithmetic, shared by the rules. Plain objects {x, y, z};
// a body's axes are nine numbers: x axis, y axis, z axis (z is the face).
export const V3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const sub = (a, b) => V3(a.x - b.x, a.y - b.y, a.z - b.z);
export const len = a => Math.hypot(a.x, a.y, a.z);
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const norm = a => { const l = len(a) || 1; return V3(a.x / l, a.y / l, a.z / l); };
export const cross = (a, b) => V3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const mad = (a, b, k) => V3(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const UP = V3(0, 1, 0);
export const lookDir = (yaw, pitch) => { const c = Math.cos(pitch); return V3(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c); };
/** Turn a towards b by at most `ang` radians. Both are unit vectors. */
export function turnTo(a, b, ang) {
  const c = clamp(dot(a, b), -1, 1), t = Math.acos(c); if (t <= ang) return { ...b };
  const s = Math.sin(t); if (s < 1e-4) return norm(mad(a, cross(a, UP), ang));
  return norm(mad(V3(a.x * Math.sin(t - ang) / s, a.y * Math.sin(t - ang) / s, a.z * Math.sin(t - ang) / s), b, Math.sin(ang) / s));
}

export function facing(dir, roll = 0) {
  const z = norm(dir); let x = cross(UP, z); x = len(x) < 1e-4 ? V3(1, 0, 0) : norm(x);
  const y = cross(z, x), c = Math.cos(roll), s = Math.sin(roll);
  return [x.x * c + y.x * s, x.y * c + y.y * s, x.z * c + y.z * s, y.x * c - x.x * s, y.y * c - x.y * s, y.z * c - x.z * s, z.x, z.y, z.z];
}
export function spin(m, ax, a) {
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c, { x, y, z } = ax, o = new Array(9);
  const r = [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = r[j] * m[i * 3] + r[3 + j] * m[i * 3 + 1] + r[6 + j] * m[i * 3 + 2];
  return o;
}

// a body is {p, m, s}: where, which way, how big. Local units are the sculpt's own.
export const toLocal = (b, p) => { const x = p.x - b.p.x, y = p.y - b.p.y, z = p.z - b.p.z, m = b.m, s = 1 / b.s; return V3((x * m[0] + y * m[1] + z * m[2]) * s, (x * m[3] + y * m[4] + z * m[5]) * s, (x * m[6] + y * m[7] + z * m[8]) * s); };
export const dirLocal = (b, d) => { const m = b.m; return V3(d.x * m[0] + d.y * m[1] + d.z * m[2], d.x * m[3] + d.y * m[4] + d.z * m[5], d.x * m[6] + d.y * m[7] + d.z * m[8]); };
export const toWorld = (b, q) => { const m = b.m, s = b.s; return V3(b.p.x + (q.x * m[0] + q.y * m[3] + q.z * m[6]) * s, b.p.y + (q.x * m[1] + q.y * m[4] + q.z * m[7]) * s, b.p.z + (q.x * m[2] + q.y * m[5] + q.z * m[8]) * s); };
export const dirWorld = (b, d) => { const m = b.m; return V3(d.x * m[0] + d.y * m[3] + d.z * m[6], d.x * m[1] + d.y * m[4] + d.z * m[7], d.x * m[2] + d.y * m[5] + d.z * m[8]); };

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
