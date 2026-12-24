// THE RAIN, where it is near enough to be drops. Far off it is only a change in
// the air (light.js) and on the lake (water.js). Here: the streaks out past the
// eaves, and what runs off the thatch, which goes on for a while afterwards.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, L0 } from './light.js?v=1';
const { attribute, varying, positionGeometry, cameraPosition, vec2, vec3, float, max, min, abs, dot, fract, floor, smoothstep, step, length, normalize, mix, sin } = THREE.TSL;
const { EAVE, WATER } = F;

function quads(n, put) { const A = [], B = [], I = []; for (let i = 0; i < n; i++) { const a = put(i); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { A.push(u, v, 0); B.push(...a); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aDrop', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); return g; }
const drip = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
const lampOn = P => { const d = L0.sub(P); return C.lamp.mul(float(0.35).div(dot(d, d).add(0.5))); };

export async function create({ scene }) {
  const r = F.rng(616), t = F.uTime, Q = F.TIER.name === 'quest';
  // a box of rain, 26 m across, with you somewhere in it
  const BOX = 26, TALL = 9, a = attribute('aDrop', 'vec4'), q = positionGeometry, m = drip();
  const home = vec2(a.x, a.y).mul(BOX), at = home.sub(cameraPosition.xz).add(BOX / 2).mod(BOX).sub(BOX / 2).add(cameraPosition.xz).toVar(), fall = fract(a.z.add(t.mul(a.w.mul(0.16).add(0.90)))).oneMinus().mul(TALL).toVar();
  const roofed = step(float(EAVE.z), at.y).mul(step(abs(at.x), EAVE.x)).mul(step(at.y, 4)), dist = length(at.sub(cameraPosition.xz)), on = step(a.w, F.rainNode(at).mul(1.02)).mul(roofed.oneMinus()).mul(step(0.7, dist)), top = vec3(at.x, fall.add(WATER), at.y), lean = vec3(F.DIR.x, 0, F.DIR.y).mul(F.uGust.mul(0.12)), to = normalize(vec2(at.y.sub(cameraPosition.z), cameraPosition.x.sub(at.x)));
  m.positionNode = top.add(vec3(to.x, 0, to.y).mul(q.x).mul(dist.mul(0.00055).add(0.0012))).add(vec3(0, 1, 0).add(lean.negate()).mul(q.y).mul(a.w.mul(0.20).add(0.34))).mul(on).add(vec3(0, -50, 0).mul(on.oneMinus()));
  const v = varying(vec3(q.x, q.y, dist)); m.colorNode = C.veil.mul(1.55).add(varying(lampOn(top))); m.opacityNode = smoothstep(1, 0.2, abs(v.x)).mul(smoothstep(0, 0.25, v.y)).mul(smoothstep(1, 0.4, v.y)).mul(smoothstep(0.6, 2.0, v.z)).mul(smoothstep(13, 6, v.z).mul(0.6).add(0.4)).mul(0.34);
  const streaks = new THREE.Mesh(quads(Q ? 900 : 1900, () => [r(), r(), r(), r()]), m); streaks.name = 'streaks';
  // off the eave: each leaf-tip has its own time, and gives up at its own dryness
  const e = drip(), x = a.x.mul(EAVE.x * 2).sub(EAVE.x), per = a.z.mul(0.9).add(0.55), n = t.div(per).add(a.y.mul(9)), k = fract(n), flow = max(F.rainNode(vec2(0, 0)), F.uDamp.mul(0.62)), go = step(a.w, flow.mul(1.05)), secs = k.mul(per), y = secs.mul(secs).mul(4.9), from = float(EAVE.y - 0.04), long = secs.mul(0.085).add(0.010), low = step(float(-0.02), from.sub(y));
  const dx = normalize(vec2(float(EAVE.z).sub(cameraPosition.z), cameraPosition.x.sub(x)));
  e.positionNode = vec3(x, from.sub(y), a.y.mul(0.05).add(EAVE.z - 0.06)).add(vec3(dx.x, 0, dx.y).mul(q.x).mul(0.0030)).add(vec3(0, 1, 0).mul(q.y).mul(long)).mul(go.mul(low)).add(vec3(0, -50, 0).mul(go.mul(low).oneMinus()));
  const w = varying(vec2(q.x, q.y)); e.colorNode = C.veil.mul(1.9).add(varying(lampOn(vec3(x, from.sub(y), EAVE.z))).mul(1.6)); e.opacityNode = smoothstep(1, 0.1, abs(w.x)).mul(smoothstep(0, 0.3, w.y)).mul(smoothstep(1, 0.5, w.y)).mul(0.62);
  const drips = new THREE.Mesh(quads(Q ? 170 : 300, () => [r(), r(), r(), r()]), e); drips.name = 'drips';
  for (const o of [streaks, drips]) { o.frustumCulled = false; o.renderOrder = 6; o.userData.noMirror = true; scene.add(o); }
  return { streaks, drips, update() { streaks.visible = F.RAIN.live && F.RAIN.head > -40 && F.RAIN.head < F.LONG + 60; drips.visible = F.RAIN.damp > 0.02 || F.RAIN.here > 0; } };
}
