// SMALL SHAPES every place is built from: a colour laid on, a round thing along a
// line, a turned thing, and many things made one.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import { kind } from '../cove/js/solid.js?v=2';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
// a round thing along a line of points; uv is metres along and round, for the grain
export function tube(pts, rad, sides, c, k = 1) {
  const P = [], Q = [], I = [], a = V(), b = V(), u = V(); let run = 0; pts.forEach((p, i) => { if (i) run += p.distanceTo(pts[i - 1]); a.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize(); u.set(0.31, 0.2, 1).cross(a).normalize(); b.crossVectors(a, u); const r = rad(i / (pts.length - 1)); for (let j = 0; j <= sides; j++) { const t = j / sides * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r; P.push(p.x + u.x * x + b.x * y, p.y + u.y * x + b.y * y, p.z + u.z * x + b.z * y); Q.push(run, t * r); if (i && j) { const e = i * (sides + 1) + j, f = e - sides - 1; I.push(f - 1, f, e - 1, e - 1, f, e); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals(); return tint(kind(g, k), c);
}
export const lathe = (pts, n, c, k = 0) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); g.computeVertexNormals(); return tint(kind(g, k), c); };
export const merge = list => BGU.mergeGeometries(list.map(g => { const f = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(f.attributes)) if (!['position', 'normal', 'uv', 'color', 'aKind'].includes(k)) f.deleteAttribute(k); if (!f.attributes.uv) f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2)); return f; }));
