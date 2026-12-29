// THE STARS every place shares. Points of their own, because a star smeared over a
// pixel is not a star. `on` is a node from 0 to 1: how dark it is.
import * as THREE from 'three';
import { rng } from '../cove/js/shade.js?v=5';
const { attribute, varying, positionGeometry, cameraPosition, cameraViewMatrix, vec3, mix, smoothstep, length, sin } = THREE.TSL;
export function stars({ n, pole, dark, time, floor = 0.03 }) {
  const r = rng(1969), at = [], bit = [], idx = [], p = new THREE.Vector3(); let made = 0;
  while (made < n) { p.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); const l = p.length(); if (l > 1 || l < 0.1) continue; p.divideScalar(l); if (p.y < floor) continue; const o = p.dot(pole); if (r() > 0.32 + 0.68 * Math.exp(-o * o * 11)) continue; const mag = Math.pow(r(), 6.5), q = r(), k = made * 4; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(p.x * 1200, p.y * 1200, p.z * 1200); bit.push(u, v, q, mag); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); made++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), b = attribute('aBit', 'vec4'), E = (i, j) => cameraViewMatrix.element(i)[j], rt = vec3(E(0, 'x'), E(1, 'x'), E(2, 'x')), up = vec3(E(0, 'y'), E(1, 'y'), E(2, 'y'));
  const on = smoothstep(b.z.mul(0.3).add(0.55), b.z.mul(0.3).add(0.70), dark), size = b.w.mul(1.9).add(1.35);
  m.positionNode = positionGeometry.add(cameraPosition).add(rt.mul(b.x).add(up.mul(b.y)).mul(size).mul(on.greaterThan(0.001).select(1, 0)));
  const low = smoothstep(0.02, 0.22, positionGeometry.y.div(1200)), tw = sin(time.mul(b.z.mul(3).add(1.6)).add(b.z.mul(90))).mul(low.oneMinus().mul(0.45).add(0.10)).add(0.92), e = varying(on.mul(low).mul(tw).mul(b.w.mul(2.1).add(0.34))), f = varying(b), tint = varying(mix(vec3(1.0, 0.80, 0.60), vec3(0.66, 0.80, 1.0), smoothstep(0.15, 0.6, b.z)));
  m.colorNode = tint.mul(smoothstep(1, 0, length(f.xy)).pow(2.2)).mul(e).mul(1.5); const mesh = new THREE.Mesh(g, m); mesh.name = 'stars'; mesh.frustumCulled = false; mesh.renderOrder = -9; return mesh;
}
