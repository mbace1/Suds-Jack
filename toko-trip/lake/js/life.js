// SIGNS OF LIFE, all of it at a distance and none of it wanting anything: two
// hornbills that cross the bay now and then, fireflies along the shore at night,
// a fish that comes up. And one thing of yours: a little banana-leaf float with
// a candle in it, set down on the water, which the lake then carries off.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, lightAt, air } from './light.js?v=1';
import { FLOATS } from './water.js?v=1';
import { kind } from '../../cove/js/solid.js?v=2';
import { tint, merge, lathe } from '../../place/make.js?v=1';
const { attribute, varying, vertexColor, uniform, positionGeometry, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix, frontFacing, vec2, vec3, float, sin, cos, abs, max, exp, length, smoothstep, mix, uv, dot, normalize } = THREE.TSL;
const { WATER } = F, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- the hornbills ------------------------------------------------------------------------------
// Black, with white in the wing and tail, and a bill you can see from across the
// water. A few beats, then a long glide: that is how you know them.
function bird() {
  const P = [], K = [], W = [], tri = (a, b, c, col, w = [0, 0, 0]) => { for (const [i, p] of [a, b, c].entries()) { P.push(...p); K.push(...col); W.push(w[i]); } }, blk = [0.020, 0.019, 0.020], wht = [0.66, 0.63, 0.54], yel = [0.72, 0.44, 0.06];
  const oct = (z0, z1, r0, r1, y0, y1, c) => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, p = (t, r, y, z) => [Math.cos(t) * r, y + Math.sin(t) * r, z]; tri(p(a, r0, y0, z0), p(b, r0, y0, z0), p(a, r1, y1, z1), c); tri(p(b, r0, y0, z0), p(b, r1, y1, z1), p(a, r1, y1, z1), c); } };
  oct(-0.30, 0.05, 0.05, 0.11, 0.02, 0, blk); oct(0.05, 0.34, 0.11, 0.04, 0, 0.01, blk); oct(-0.52, -0.30, 0.045, 0.05, 0.05, 0.02, wht); oct(-0.62, -0.52, 0.070, 0.045, 0.06, 0.05, blk); oct(-0.90, -0.62, 0.008, 0.045, 0.00, 0.05, yel); oct(-0.76, -0.60, 0.004, 0.035, 0.12, 0.11, yel);
  tri([-0.05, 0.01, 0.32], [0.05, 0.01, 0.32], [-0.15, 0, 0.62], wht); tri([0.05, 0.01, 0.32], [0.15, 0, 0.62], [-0.15, 0, 0.62], wht); tri([-0.15, 0, 0.62], [0.15, 0, 0.62], [0.12, 0, 0.74], blk); tri([-0.15, 0, 0.62], [0.12, 0, 0.74], [-0.12, 0, 0.74], blk);
  for (const s of [-1, 1]) { const q = [[0.07, -0.18, 0.16], [0.36, -0.22, 0.24], [0.66, -0.15, 0.25], [0.86, 0.02, 0.18]]; for (let i = 0; i < 3; i++) { const [x0, a0, b0] = q[i], [x1, a1, b1] = q[i + 1], m0 = b0 - 0.10, m1 = b1 - 0.10, c = i === 1 ? blk : blk; tri([s * x0, 0.03, a0], [s * x1, 0.03, a1], [s * x0, 0.03, m0], c, [x0, x1, x0]); tri([s * x1, 0.03, a1], [s * x1, 0.03, m1], [s * x0, 0.03, m0], c, [x1, x1, x0]); tri([s * x0, 0.03, m0], [s * x1, 0.03, m1], [s * x0, 0.03, b0], wht, [x0, x1, x0]); tri([s * x1, 0.03, m1], [s * x1, 0.03, b1], [s * x0, 0.03, b0], wht, [x1, x1, x0]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aWing', new THREE.Float32BufferAttribute(W, 1)); g.computeVertexNormals(); return g;
}
function flock(scene) {
  const g = bird(), out = []; for (let i = 0; i < 2; i++) { const beat = uniform(0), m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), w = attribute('aWing', 'float'), th = beat.mul(w.mul(0.55).add(0.75)); m.positionNode = vec3(positionGeometry.x.mul(mix(float(1), cos(th), smoothstep(0, 0.1, w))), positionGeometry.y.add(w.mul(sin(th))), positionGeometry.z); m.colorNode = air(vertexColor().rgb.mul(lightAt(positionWorld, normalize(normalWorldGeometry).mul(frontFacing.select(1, -1)), { wrap: 0.5, thin: 0.3 })), positionWorld); const o = new THREE.Mesh(g, m); o.visible = false; o.frustumCulled = false; o.scale.setScalar(1.15); o.name = 'hornbill'; o.userData.noMirror = true; scene.add(o); out.push({ o, beat, off: i * 1.9, ph: i * 2.1 }); } return out;
}
// ---- fireflies: each on its own clock --------------------------------------------------------------------
function flies(n) {
  const r = F.rng(2001), P = [], B = [], I = []; for (let i = 0; i < n; i++) { const h = F.HUTS[i % 5], s = F.SNAGS[i % F.SNAGS.length], near = i % 3, c = near === 0 ? [s.x + (r() - 0.5) * 3, WATER + 0.6 + r() * 3, s.z + (r() - 0.5) * 3] : near === 1 ? [h.x + (r() - 0.5) * 16, 0.6 + r() * 4, h.z + 7 + r() * 9] : [-24 + r() * 60, 0.5 + r() * 5, 27 + r() * 10], q = [r(), r()]; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...c); B.push(u, v, ...q); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFly', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), b = attribute('aFly', 'vec4'), t = F.uTime, e = k => vec3(cameraViewMatrix.element(0)[k], cameraViewMatrix.element(1)[k], cameraViewMatrix.element(2)[k]);
  const at = positionGeometry.add(vec3(sin(t.mul(b.z.mul(0.5).add(0.3)).add(b.w.mul(40))), sin(t.mul(b.w.mul(0.6).add(0.4)).add(b.z.mul(30))).mul(0.6), cos(t.mul(b.z.mul(0.4).add(0.35)).add(b.w.mul(20)))).mul(0.5)), s = length(cameraPosition.sub(at)).mul(0.0022).add(0.030); m.positionNode = at.add(e('x').mul(b.x).add(e('y').mul(b.y)).mul(s));
  const f = varying(b.xy), lit = varying(smoothstep(0.55, 0.95, sin(t.mul(b.z.mul(1.1).add(1.1)).add(b.w.mul(60)))).mul(F.LOOK.u).mul(F.uOver.oneMinus())); m.colorNode = vec3(0.62, 1.15, 0.16).mul(exp(length(f).mul(-4.5))).mul(smoothstep(1, 0.6, length(f))).mul(lit).mul(2.4);
  const o = new THREE.Mesh(g, m); o.name = 'fireflies'; o.frustumCulled = false; o.renderOrder = 7; o.userData.noMirror = true; return o;
}
// ---- the floats -----------------------------------------------------------------------------------------------
const leaf = [0.040, 0.115, 0.022];
function shell() { const L = [lathe([[0, 0.036], [0.066, 0.036], [0.070, 0.030], [0.066, -0.012], [0, -0.014]], 22, [0.20, 0.23, 0.10])]; for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 14; i++) { const a = (i + ring * 0.5) / 14 * 6.283, g = new THREE.ConeGeometry(0.018, 0.062 - ring * 0.012, 4, 1).rotateX(0.62 - ring * 0.30); g.translate(0, 0.030 + ring * 0.012, 0.074 - ring * 0.016); g.rotateY(a); L.push(tint(kind(g, 0), leaf.map(v => v * (0.75 + 0.5 * ((i * 7 + ring * 3) % 5) / 5)))); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; L.push(tint(kind(new THREE.IcosahedronGeometry(0.014, 1), 0), i % 2 ? [0.78, 0.36, 0.02] : [0.42, 0.05, 0.26]).translate(Math.cos(a) * 0.034, 0.045, Math.sin(a) * 0.034)); } L.push(lathe([[0, 0.092], [0.0075, 0.091], [0.008, 0.036], [0, 0.036]], 10, [0.80, 0.62, 0.34])); return merge(L); }

export async function create({ scene, camera }) {
  const birds = flock(scene), ff = flies(F.TIER.density < 1 ? 46 : 80), g = shell(), r = F.rng(99), eye = V(0, 0, 0); scene.add(ff); let heard = null, next = 16, go = null, n = 0, fish = 9;
  const mat = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }); mat.colorNode = air(vertexColor().rgb.mul(lightAt(positionWorld, normalize(normalWorldGeometry).mul(frontFacing.select(1, -1))).add(vec3(0.75, 0.34, 0.10).mul(F.LOOK.u.mul(0.8).add(0.2)))), positionWorld);
  const fm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), q = uv().sub(vec2(0.5, 0.42)), y = q.y.add(0.06), wide = y.mul(9).clamp().sqrt().mul(float(0.20).sub(y).max(0)).mul(0.30), tongue = smoothstep(wide, wide.mul(0.2), abs(q.x)).mul(smoothstep(0, 0.03, y)); fm.colorNode = mix(vec3(3.2, 1.25, 0.24), vec3(5, 3.2, 1.3), smoothstep(0.14, 0.0, y)).mul(tongue).add(vec3(1.0, 0.42, 0.10).mul(exp(length(q).mul(-13))).mul(smoothstep(0.45, 0.2, length(q))).mul(F.LOOK.u.mul(0.9).add(0.25)));
  const boats = FLOATS.map((slot, i) => { const o = new THREE.Mesh(g, mat), f = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), fm); f.position.y = 0.112; f.renderOrder = 8; o.add(f); o.visible = false; o.frustumCulled = f.frustumCulled = false; o.name = 'float'; o.userData.noMirror = f.userData.noMirror = true; scene.add(o); return { o, f, slot, x: 0, z: 0, live: false, lit: 0, age: 0, i }; });
  const ray = new THREE.Ray(), hit = V(), lake = new THREE.Plane(V(0, 1, 0), -WATER);
  function put(x, z) { const b = boats[n++ % boats.length]; Object.assign(b, { x, z, live: true, lit: 1, age: 0 }); b.slot.set(x, z, F.uTime.value, 1); b.o.visible = true; b.o.rotation.y = r() * 6; heard?.('plop', x, z); return b; }
  return { birds, boats, flies: ff, listen: f => { heard = f; },
    // the first time the lake gives you a light it is an arm's length off the boards
    float(from) { ray.copy(from); if (!ray.intersectPlane(lake, hit)) return null; const d = Math.hypot(hit.x, hit.z), k = Math.min(1, 7.5 / d); let x = hit.x * k, z = hit.z * k; if (F.onBoards(x, z) || Math.hypot(hit.x - from.origin.x, hit.z - from.origin.z) > 60) return null; if (x < -2.9 && x > -5.3 && z > -5.6 && z < 4) return null; return put(x, z); },
    cross() { const s = r() < 0.5 ? -1 : 1, y0 = 24 + 16 * r(), z = -62 - 30 * r(); go = { t: 0, secs: 26, a: V(-150 * s, y0 + 8, z - 40), m: V(0, y0, z), b: V(150 * s, y0 + 14, z + 10) }; heard?.('hornbill', go.a); return go; },
    update(dt, t) {
      camera.getWorldPosition(eye); if (F.LOOK.v < 0.4 && !go && t > next && F.RAIN.over < 0.2) this.cross();
      if (go) { go.t += dt / go.secs; const p = V(), d = V(); for (const b of birds) { const k = go.t - b.off / go.secs, on = k > 0 && k < 1; b.o.visible = on; if (!on) continue; const at = (q, o) => o.set(0, 0, 0).addScaledVector(go.a, (1 - q) ** 2).addScaledVector(go.m, 2 * q * (1 - q)).addScaledVector(go.b, q * q); at(k, p); at(k + 0.01, d); b.o.position.copy(p); b.o.position.y += Math.sin(t * 0.7 + b.ph) * 0.8; b.o.lookAt(d.sub(p).negate().add(b.o.position)); const c = (t * 0.8 + b.ph) % 5.2, flap = c < 2.6; b.beat.value += ((flap ? 0.55 * Math.sin(t * 13 + b.ph) + 0.08 : 0.10) - b.beat.value) * Math.min(1, dt * 14); if (flap && !b.was) heard?.('wings', p); b.was = flap; } if (go.t > 1 + 2 / go.secs) { go = null; next = t + 55 + 70 * r(); for (const b of birds) b.o.visible = false; } }
      ff.visible = F.LOOK.v > 0.5; if (t > fish && F.RAIN.here < 0.05) { fish = t + 14 + 30 * r(); const a = -1.1 + 2.2 * r(), d = 7 + 12 * r(), free = boats.find(b => !b.live); if (free) { free.slot.set(Math.sin(a) * d, -Math.cos(a) * d, F.uTime.value, 0); heard?.('fish', Math.sin(a) * d, -Math.cos(a) * d); } }
      for (const b of boats) if (b.live) { b.age += dt; const w = 0.055 + 0.16 * F.uGust.value; b.x += (0.35 * w + 0.018 * Math.sin(b.age * 0.3 + b.i)) * dt; b.z -= w * dt * (b.z < -1 ? 1 : 0.4); if (F.rainAt(b.x, b.z) > 0.4) { if (b.lit > 0.98) b.out = b.age + 2 + 3 * r(); if (b.age > (b.out ?? 1e9)) b.lit = Math.max(0, b.lit - dt * 2); else b.lit = Math.min(b.lit, 0.97); }
        b.o.position.set(b.x, WATER + 0.004 + 0.004 * Math.sin(b.age * 1.7 + b.i), b.z); b.o.rotation.set(0.02 * Math.sin(b.age * 1.3), b.o.rotation.y + dt * 0.06, 0.02 * Math.sin(b.age * 1.1 + 2)); b.f.visible = b.lit > 0.05; b.f.scale.setScalar(Math.max(0.05, b.lit * (1 + 0.08 * Math.sin(t * 11 + b.i * 2)))); b.f.rotation.y = Math.atan2(eye.x - b.x, eye.z - b.z) - b.o.rotation.y; b.slot.x = b.x; b.slot.y = b.z; b.slot.w = b.lit * (0.25 + 0.75 * F.LOOK.v);
        if (b.age > 420 || Math.hypot(b.x, b.z) > 90) { b.live = false; b.o.visible = false; b.slot.w = 0; } }
    } };
}
