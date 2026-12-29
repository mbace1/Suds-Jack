// THE RAIN WHERE IT IS NEAR ENOUGH TO BE DROPS: streaks round you, and the small
// crowns they make on the sand and the boards. Far off it is only a change in
// the air, the sky and the sea, and weather.js has that.
import * as THREE from 'three';
import { C, U, rng } from './shade.js?v=5';
import { RAIN, DIR, LONG, rainNode } from './weather.js?v=2';
const { attribute, varying, positionGeometry, cameraPosition, vec2, vec3, float, max, abs, fract, floor, sin, smoothstep, step, length, normalize } = THREE.TSL;

function quads(n, r) { const A = [], B = [], I = []; for (let i = 0; i < n; i++) { const a = [r(), r(), r(), r()]; for (const c of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { A.push(...c, 0); B.push(...a); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aDrop', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); return g; }
const water = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
const wrap = (p, box) => p.sub(cameraPosition.xz).add(box / 2).mod(box).sub(box / 2).add(cameraPosition.xz);
const tint = C.haze.add(C.up.mul(0.42)).add(C.front.mul(0.22));

/** `ground(p)` is the world height of whatever is at p, sea included, as a node */
export function createRain({ scene, quest, ground, fireAt, uFire }) {
  const r = rng(616), a = attribute('aDrop', 'vec4'), q = positionGeometry, away = vec3(0, -60, 0);
  // the fire is in every drop that falls near it
  const warm = p => { const d = fireAt.sub(p); return vec3(1.0, 0.36, 0.08).mul(uFire).mul(float(1.1).div(d.dot(d).add(0.5))); };
  const m = water(); {
    const BOX = 24, at = wrap(vec2(a.x, a.y).mul(BOX), BOX).toVar(), dist = length(at.sub(cameraPosition.xz)).toVar(), y = cameraPosition.y.add(6.5).sub(fract(a.z.add(U.time.mul(a.w.mul(0.14).add(0.80)))).mul(9.5));
    const on = step(a.w, rainNode(at).mul(1.03)).mul(step(0.7, dist)), top = vec3(at.x, y, at.y).toVar(), side = normalize(vec2(at.y.sub(cameraPosition.z), cameraPosition.x.sub(at.x)));
    m.positionNode = top.add(vec3(side.x, 0, side.y).mul(q.x).mul(dist.mul(0.00055).add(0.0012))).add(vec3(0, 1, 0).sub(vec3(DIR.x, 0, DIR.z).mul(U.gust.mul(0.26).add(0.05))).mul(q.y).mul(a.w.mul(0.20).add(0.34))).mul(on).add(away.mul(on.oneMinus()));
    const v = varying(vec3(q.x, q.y, dist)); m.colorNode = tint.mul(1.25).add(varying(warm(top)));
    m.opacityNode = smoothstep(1, 0.2, abs(v.x)).mul(smoothstep(0, 0.25, v.y)).mul(smoothstep(1, 0.4, v.y)).mul(smoothstep(0.7, 2.0, v.z)).mul(smoothstep(12, 6, v.z).mul(0.6).add(0.4)).mul(0.46);
  }
  // a crown: up and out and gone in a quarter of a second, then one somewhere else
  const s = water(); {
    const BOX = 9, t = U.time.mul(a.z.mul(0.8).add(2.6)).add(a.w.mul(9)).toVar(), n = floor(t).mod(61), k = fract(t).toVar(), h = p => fract(sin(p).mul(4375.85));
    const at = wrap(vec2(h(n.mul(1.7).add(a.x.mul(97))), h(n.mul(2.3).add(a.y.mul(89)))).mul(BOX), BOX).toVar(), on = step(a.w, rainNode(at).mul(1.03)).toVar(), c = vec3(at.x, ground(at), at.y), side = normalize(vec2(at.y.sub(cameraPosition.z), cameraPosition.x.sub(at.x)));
    const wide = k.mul(0.016).add(0.006), tall = sin(k.mul(3.1416)).mul(a.z.mul(0.020).add(0.014));
    s.positionNode = c.add(vec3(side.x, 0, side.y).mul(q.x).mul(wide)).add(vec3(0, 1, 0).mul(q.y).mul(tall)).mul(on).add(away.mul(on.oneMinus()));
    const v = varying(vec3(q.x, q.y, k)); // two horns and the dip between
    m.name = 'streaks'; s.colorNode = tint.mul(1.7).add(varying(warm(c))); s.opacityNode = smoothstep(0.30, 0.0, abs(abs(v.x).sub(v.y.mul(0.55).add(0.25)))).mul(smoothstep(1, 0.5, v.y)).mul(v.z.oneMinus()).mul(0.50);
  }
  const streaks = new THREE.Mesh(quads(quest ? 1100 : 2000, r), m), crowns = new THREE.Mesh(quads(quest ? 220 : 420, r), s); streaks.name = 'rain'; crowns.name = 'splashes';
  for (const o of [streaks, crowns]) { o.frustumCulled = false; o.renderOrder = 6; o.visible = false; o.raycast = () => {}; scene.add(o); }
  return { streaks, crowns, update() { streaks.visible = crowns.visible = RAIN.live && RAIN.head > -30 && RAIN.head < LONG + 40; } };
}
