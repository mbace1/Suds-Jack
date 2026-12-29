// THE STARS every place shares. Points of their own, because a star smeared over a
// pixel is not a star. `dark`: a node, 0 day to 1 night. `seen(dir)`: a node, how
// much of the sky there is not behind cloud. R: how far off they are drawn.
import * as THREE from 'three';
import { catalogue, wanderers, over } from './heaven.js?v=1';
const { attribute, varying, cameraPosition, cameraViewMatrix, vec3, vec4, float, mix, smoothstep, length, sin } = THREE.TSL;
export function stars({ n, dark, time, seen = null, R = 1200, gain = 1, order = -9 }) {
  const list = [...wanderers().map(w => ({ ...w, still: 1 })), ...catalogue(n)], at = [], bit = [], look = [], idx = [];
  list.forEach((s, i) => { const k = i * 4, w = Math.min(1.35, Math.pow(Math.max(0, 6.3 - s.mag) / 7.7, 1.75)); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(s.p.x, s.p.y, s.p.z); bit.push(u, v, (i * 0.618034) % 1, w); look.push(s.warm, s.still ? 0.15 : 1); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 2)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), b = attribute('aBit', 'vec4'), l = attribute('aLook', 'vec2'), E = (i, j) => cameraViewMatrix.element(i)[j], rt = vec3(E(0, 'x'), E(1, 'x'), E(2, 'x')), up = vec3(E(0, 'y'), E(1, 'y'), E(2, 'y'));
  const dir = over(attribute('position', 'vec3')).toVar(), on = smoothstep(b.z.mul(0.3).add(0.55), b.z.mul(0.3).add(0.70), dark), size = b.w.mul(3.5).add(1.45).mul(R / 1200);
  m.positionNode = dir.mul(R).add(cameraPosition).add(rt.mul(b.x).add(up.mul(b.y)).mul(size).mul(on.greaterThan(0.001).and(dir.y.greaterThan(0.015)).select(1, 0)));
  // low ones swim in the air; the ones that wander hardly do, which is how you tell
  const low = smoothstep(0.02, 0.22, dir.y), tw = sin(time.mul(b.z.mul(3).add(1.6)).add(b.z.mul(90))).mul(low.oneMinus().mul(0.45).add(0.10)).mul(l.y).add(0.92);
  let e = on.mul(low).mul(tw).mul(b.w.mul(2.6).add(smoothstep(0, 0.05, b.w).mul(0.30)).add(0.24)); if (seen) e = e.mul(seen(dir));
  const f = varying(vec4(b.x, b.y, e.mul(1.5 * gain), 0)), tint = varying(mix(mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.96, 0.90), smoothstep(0.10, 0.42, l.x)), vec3(1.0, 0.70, 0.46), smoothstep(0.45, 0.95, l.x)));
  m.colorNode = tint.mul(smoothstep(1, 0, length(f.xy)).pow(2.2)).mul(f.z);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'stars'; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.raycast = () => {}; mesh.userData.count = list.length; return mesh;
}
