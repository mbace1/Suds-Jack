// The box-heads: Eeri's friends, the cardboard robots who hide in every level
// (eeri/js/friends.js, buildFriend). Same measures, same colours, same hard hat
// or bobble on a wire; here they sit, or throw their arms up. One geometry each.
import { THREE } from './gfx.js?v=7';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js?v=7';

const INK = '#2a2018', DARK = '#6b5a4c', PALE = '#fff2d8', HAT = '#ffb01f', BOBBLE = '#ffd64a', DOT = '#e8473f', EYE = '#fffaf0', TAPE = '#f3e2b8';
// a box with its edges rubbed round, the way a handled box goes
function box(w, h, d, r = 0.035) {
  const g = new THREE.BoxGeometry(w, h, d, 5, 5, 5), P = g.attributes.position, N = g.attributes.normal, half = [w / 2, h / 2, d / 2], v = [0, 0, 0];
  const line = (x, s) => { const i = Math.round((x / (2 * s) + 0.5) * 5); return [-s, -s + r * 0.35, -s + r, s - r, s - r * 0.35, s][i]; };
  for (let i = 0; i < P.count; i++) { const p = [line(P.getX(i), half[0]), line(P.getY(i), half[1]), line(P.getZ(i), half[2])]; let l = 0; for (let k = 0; k < 3; k++) { const c = Math.max(-half[k] + r, Math.min(half[k] - r, p[k])); v[k] = p[k] - c; p[k] = c; l += v[k] * v[k]; } l = Math.sqrt(l) || 1; P.setXYZ(i, p[0] + v[0] / l * r, p[1] + v[1] / l * r, p[2] + v[2] / l * r); N.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}
export function boxhead(tint, hat) {
  const ink = [tint, INK, DARK, PALE, HAT, BOBBLE, DOT, EYE, TAPE], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = ink.length * 8; c.height = 8; ink.forEach((k, i) => { x.fillStyle = k; x.fillRect(i * 8, 0, 8, 8); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; const out = { map };
  for (const pose of ['sit', 'cheer']) {
    const all = [], m = new THREE.Matrix4(), e = new THREE.Euler();
    const put = (g, col, X, Y, Z, rx = 0, rz = 0) => { g.applyMatrix4(m.makeRotationFromEuler(e.set(rx, 0, rz)).setPosition(X, Y, Z)); const U = g.attributes.uv, u = (ink.indexOf(col) + 0.5) / ink.length; for (let i = 0; i < U.count; i++) U.setXY(i, u, 0.5); all.push(g); };
    put(box(0.56, 0.46, 0.42), tint, 0, 0.46, 0); put(box(0.3, 0.2, 0.04, 0.012), PALE, 0, 0.47, 0.212); put(new THREE.CircleGeometry(0.055, 14), DOT, 0, 0.47, 0.235);
    put(box(0.72, 0.46, 0.46), tint, 0, 0.95, 0); put(box(0.13, 0.462, 0.02, 0.008), TAPE, 0, 0.95, -0.226);          // the tape that holds the box shut
    for (const s of [-1, 1]) { const X = s * 0.15; put(new THREE.CircleGeometry(0.12, 22), EYE, X, 0.98, 0.236); put(new THREE.CircleGeometry(0.062, 16), INK, X + 0.02, 0.97, 0.241); put(new THREE.CircleGeometry(0.022, 10), EYE, X + 0.05, 1.02, 0.246); }
    put(new THREE.TorusGeometry(0.09, 0.02, 6, 14, Math.PI), INK, 0, 0.84, 0.236, 0, Math.PI);
    if (hat) { const g = new THREE.SphereGeometry(0.3, 20, 8, 0, 6.3, 0, 1.57); g.scale(1, 0.75, 1); put(g, HAT, 0, 1.17, 0); put(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 24), HAT, 0, 1.19, 0.04); }
    else { put(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8), DARK, 0, 1.32, 0); put(new THREE.SphereGeometry(0.09, 14, 10), BOBBLE, 0, 1.5, 0); }
    for (const s of [-1, 1]) {
      const up = pose === 'cheer', rx = up ? 0 : -1.25, a = new THREE.Vector3(0, -0.17, 0), h = new THREE.Vector3(0, -0.38, 0), rz = up ? s * 2.7 : s * -0.1; e.set(rx, 0, rz); a.applyEuler(e); h.applyEuler(e);
      const o = s * (up ? 0.37 : 0.34); put(box(0.11, 0.36, 0.12, 0.025), DARK, o + a.x, 0.62 + a.y, a.z, rx, rz); put(new THREE.SphereGeometry(0.09, 12, 9), tint, o + h.x, 0.62 + h.y, h.z);
      put(box(0.16, 0.3, 0.2, 0.03), DARK, s * 0.15, 0.3, 0.3, -1.45);
    }
    const g = mergeGeometries(all.map((q) => q.index ? q.toNonIndexed() : q)); g.translate(0, -0.23, 0); g.rotateY(Math.PI / 2); const f = 1 / 1.15; g.scale(f, f, f); g.computeBoundingBox(); out[pose] = g;
  }
  return out;
}
