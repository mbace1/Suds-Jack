// A FIRE TO SIT BY. A ring of stones on the sand, driftwood, and coals that
// breathe. It burns down while you sit; point at it and there is another piece of
// wood on it. After dark it never goes quite out. Rain gets it down to smoke, and
// it comes back by itself.
import * as THREE from 'three';
import { C, U, rng, noise } from './shade.js?v=3';
import { boulder, kind } from './solid.js?v=4';
import { gustNode, gustAt, WIND } from './wind.js?v=2';
import { RAIN } from './weather.js?v=1';
const { attribute, varying, positionGeometry, positionWorld, cameraPosition, uniform, uv, vec2, vec3, float, abs, fract, sin, mix, smoothstep, step, length, normalize, Fn } = THREE.TSL;
export const uHeat = uniform(0.5), fireAt = uniform(new THREE.Vector3());
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** stones and wood for the static pile; terrain heights */
export function hearth(x, z, y, ground, [px, pz]) {
  const r = rng(77), out = [], tint = (g, c) => { const n = g.attributes.position.count, K = new Float32Array(n * 3); for (let i = 0; i < n; i++) K.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); return g; };
  const log = (a, b, ra, rb, c, seed) => { const len = a.distanceTo(b), g = new THREE.CylinderGeometry(rb, ra, len, 9, 6), p = g.attributes.position, q = rng(seed), k = q() * 9; for (let i = 0; i < p.count; i++) { const u = p.getY(i) / len + 0.5, s = 1 + 0.10 * Math.sin(u * 9 + k); p.setXYZ(i, p.getX(i) * s + Math.sin(u * 3.1 + k) * ra * 0.35, p.getY(i), p.getZ(i) * s); } const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getY(i) * len, t.getX(i) * 0.25); g.computeVertexNormals(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); out.push(kind(tint(g, c), 1)); };
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + r() * 0.22, s = 0.066 + 0.042 * r(), d = 0.33 + r() * 0.035, g = boulder(s, 700 + i, 2, { sy: 0.80 }), c = 0.52 + 0.26 * r(), K = g.attributes.color; for (let k = 0; k < K.count; k++) { const inw = Math.max(0, -(g.attributes.position.getX(k) * Math.cos(a + 0) + g.attributes.position.getZ(k) * Math.sin(a)) / s); const q = c * (1 - 0.72 * Math.min(1, inw * 1.3)); K.setXYZ(k, K.getX(k) * q, K.getY(k) * q, K.getZ(k) * q); }
    g.translate(x + Math.cos(a) * d, ground(x + Math.cos(a) * d, z + Math.sin(a) * d) + s * 0.34, z + Math.sin(a) * d); out.push(g); }
  const ash = new THREE.CircleGeometry(0.31, 26).rotateX(-Math.PI / 2); { const p = ash.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(x + p.getX(i), z + p.getZ(i)) - y); } ash.translate(x, y + 0.016, z); out.push(kind(tint(ash, [0.060, 0.053, 0.050]), 0));
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + 0.5; log(V(x + Math.cos(a) * 0.24, y + 0.030, z + Math.sin(a) * 0.24), V(x - Math.cos(a) * 0.045, y + 0.165 + 0.010 * i, z - Math.sin(a) * 0.045), 0.033, 0.021, i % 2 ? [0.030, 0.024, 0.021] : [0.090, 0.060, 0.040], 30 + i); }
  // and more for later, silvered by the sea
  for (let i = 0; i < 6; i++) { const u = px + 0.074 * (i % 3) + (i > 2 ? 0.036 : 0), g = ground(u, pz + 0.05) + 0.030 + (i > 2 ? 0.058 : 0); log(V(u + r() * 0.03, g, pz - 0.20 + r() * 0.05), V(u + 0.03 * r(), g + 0.004, pz + 0.24 + r() * 0.08), 0.030 + 0.006 * r(), 0.026, [0.33 + 0.08 * r(), 0.27, 0.205], 60 + i); }
  return out;
}

export function createFire({ scene, x, z, y, quest }) {
  const t = U.time, add = new THREE.Group(); add.name = 'the fire'; scene.add(add); fireAt.value.set(x, y + 0.40, z);
  // the coals
  { const r = rng(9), P = [], N = [], I = []; for (let i = 0; i < 22; i++) { const g = boulder(0.016 + 0.020 * r(), 760 + i, 1), a = r() * 6.2832, d = 0.19 * Math.sqrt(r()); g.translate(x + Math.cos(a) * d, y + 0.030 + 0.030 * (1 - d / 0.19) * r(), z + Math.sin(a) * d); const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const k of g.index.array) I.push(k + o); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), n = noise(positionWorld.xz.mul(1.9).add(vec2(t.mul(0.030), t.mul(-0.022)))).r.mul(0.6).add(noise(positionWorld.xz.mul(7).add(positionWorld.y.mul(9))).g.mul(0.4)), hot = smoothstep(uHeat.mul(-0.42).add(0.72), uHeat.mul(-0.42).add(1.02), n.add(0.10));
    m.colorNode = mix(vec3(0.030, 0.026, 0.025).mul(C.up.add(C.front)), vec3(3.4, 0.78, 0.09), hot.mul(smoothstep(0, 0.1, uHeat))); add.add(new THREE.Mesh(g, m)); }
  // the flames: two sheets that lean apart, so it has a front and a back
  const sheet = (seed, wide) => { const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), q = uv();
    m.colorNode = Fn(() => { const X = q.x.sub(0.5).mul(2), Y = q.y, n = noise(vec2(X.mul(0.10).add(0.3 + seed), Y.mul(0.16).sub(t.mul(0.33)))).toVar(), k = noise(vec2(X.mul(0.27).add(0.1 + seed), Y.mul(0.30).sub(t.mul(0.60)))).toVar();
      const lean = X.add(n.b.sub(0.5).mul(1.1).mul(Y)).add(n.r.sub(0.5).mul(0.9).mul(Y)).toVar(), w = Y.oneMinus().max(0).pow(0.75).mul(smoothstep(-0.06, 0.16, Y)).mul(wide), tongue = n.r.mul(0.55).add(k.r.mul(0.55)).sub(Y.mul(0.62)).sub(0.10);
      const heat = smoothstep(w, w.mul(0.10), abs(lean)).mul(smoothstep(0.0, 0.34, tongue)).toVar(); return mix(vec3(1.7, 0.30, 0.03), vec3(3.0, 1.55, 0.40), smoothstep(0.35, 0.95, heat)).mul(heat).mul(smoothstep(1, 0.75, Y)).mul(smoothstep(0.10, 0.45, uHeat)).mul(mix(0.60, 0.95, U.night)); })();
    const o = new THREE.Mesh(g, m); o.renderOrder = 5; o.position.set(x, y + 0.045, z); add.add(o); return o; };
  const f1 = sheet(0, 0.62), f2 = sheet(0.47, 0.42);
  // sparks, and the smoke when it is wet
  const seeds = (n, seed) => { const r = rng(seed), A = [], B = [], I = []; for (let i = 0; i < n; i++) { const s = [r(), r(), r(), r()]; for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { A.push(...c, 0); B.push(...s); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); return g; };
  const uFed = uniform(0), uSmoke = uniform(0), s = attribute('aSeed', 'vec4'), g0 = gustNode(vec2(x, z)), pg = positionGeometry;
  const facing = c => { const v = normalize(cameraPosition.sub(c)); return normalize(vec3(v.z, 0, v.x.negate())); };
  const sm = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); {
    const life = s.x.mul(2.0).add(1.8), k = fract(t.div(life).add(s.y)).toVar(), a = k.mul(life).toVar(), on = step(s.z, uFed.add(g0.mul(0.4)).add(0.10)).mul(step(0.3, uHeat)), sway = sin(a.mul(3.1).add(s.w.mul(30))).mul(0.10).mul(k).add(sin(a.mul(5.7).add(s.x.mul(40))).mul(0.045)), blow = k.mul(k).mul(g0.mul(1.8).add(0.35));
    const c = vec3(x, y + 0.20, z).add(vec3(s.z.sub(0.5).mul(0.24).add(sway).add(blow.mul(WIND.x)), a.mul(0.80).add(k.mul(k).mul(1.2)), s.w.sub(0.5).mul(0.24).add(sway.mul(0.7)).add(blow.mul(WIND.z)))).toVar(), size = k.oneMinus().mul(0.7).add(0.4).mul(0.0042).max(length(cameraPosition.sub(c)).mul(0.0010)).mul(on);
    sm.positionNode = c.add(facing(c).mul(pg.x).add(vec3(0, 1, 0).mul(pg.y)).mul(size)); sm.colorNode = vec3(3.4, 1.05, 0.14).mul(varying(k.oneMinus().mul(k.oneMinus()).mul(sin(a.mul(23).add(s.w.mul(9))).mul(0.3).add(0.8)))); }
  const km = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false }); {
    const life = s.x.mul(1.6).add(4.4), k = fract(t.div(life).add(s.y)).toVar(), blow = k.mul(k).mul(g0.mul(1.6).add(0.55)), c = vec3(x, y + 0.14, z).add(vec3(sin(k.mul(5).add(s.w.mul(6.28))).mul(0.10).mul(k).add(blow.mul(WIND.x)), k.mul(1.75), blow.mul(WIND.z).add(s.z.sub(0.5).mul(0.12)))).toVar(), size = k.mul(0.30).add(0.07);
    km.positionNode = c.add(facing(c).mul(pg.x).add(vec3(0, 1, 0).mul(pg.y)).mul(size)); const p = varying(vec3(pg.x, pg.y, k)), e = varying(s.w), d = noise(p.xy.mul(0.13).add(vec2(e.mul(3), e.mul(7).sub(t.mul(0.02))))).r;
    km.colorNode = C.haze.add(C.up.mul(0.16)).add(vec3(0.9, 0.30, 0.07).mul(uHeat).mul(smoothstep(0.35, 0.0, p.z)).mul(0.5)); km.opacityNode = smoothstep(1, 0.1, length(p.xy)).mul(smoothstep(0.25, 0.75, d)).mul(smoothstep(0, 0.10, p.z)).mul(p.z.oneMinus()).mul(uSmoke).mul(0.42); }
  const sparks = new THREE.Mesh(seeds(quest ? 40 : 64, 4), sm), smoke = new THREE.Mesh(seeds(14, 5), km); sparks.renderOrder = 6; smoke.renderOrder = 4; for (const o of [sparks, smoke]) { o.frustumCulled = false; add.add(o); }
  add.traverse(o => { o.raycast = () => {}; });
  const light = new THREE.PointLight(new THREE.Color().setRGB(1, 0.40, 0.095, THREE.LinearSRGBColorSpace), 0, 9, 1.7); light.position.set(x, y + 0.42, z); scene.add(light);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 10)); hit.position.set(x, y + 0.2, z); hit.visible = false; hit.name = 'fire'; scene.add(hit);

  const S = { fuel: 0.55, heat: 0.5, fed: 0, eye: V(0, 0, 0) };
  return { hit, light, state: S, group: add,
    feed() { S.fuel = 1; S.fed = 1; },
    update(dt, clock, camera) {
      const night = U.night.value; S.fuel = Math.max(0.22 + 0.33 * night, S.fuel - dt / 420); S.fed = Math.max(0, S.fed - dt / 2.2);
      const want = Math.max(0.10, S.fuel * (1 - 0.92 * Math.min(1, RAIN.damp * 1.15)) + 0.15 * S.fed); S.heat += (want - S.heat) * Math.min(1, dt * (want > S.heat ? 0.5 : 0.35));
      const g = gustAt(x, z), flick = 0.92 + 0.08 * Math.sin(clock * 7.3) * Math.sin(clock * 3.1 + 1) + 0.05 * Math.sin(clock * 17.1 + 2) + 0.10 * g, live = Math.max(0, (S.heat - 0.08) / 0.92);
      uHeat.value = S.heat; uFed.value = S.fed; uSmoke.value = Math.min(1, 0.16 + 1.1 * Math.max(0, RAIN.damp - 0.02) * (1 - S.heat * 0.6));
      light.intensity = 5.2 * live * flick; light.position.set(x + 0.03 * Math.sin(clock * 5.1) + WIND.x * g * 0.08, y + 0.36 + 0.10 * live + 0.03 * Math.sin(clock * 6.7), z + 0.03 * Math.cos(clock * 4.3));
      camera.getWorldPosition(S.eye); const a = Math.atan2(S.eye.x - x, S.eye.z - z), h = (0.28 + 0.62 * live) * (1 + 0.10 * Math.sin(clock * 4.7) + 0.05 * Math.sin(clock * 9.1));
      f1.rotation.y = a + 0.35; f2.rotation.y = a - 0.55; f1.scale.set(0.34 + 0.34 * live + 0.1 * g, h, 1); f2.scale.set(0.30 + 0.26 * live, h * 0.80, 1); f1.visible = f2.visible = S.heat > 0.11; smoke.visible = uSmoke.value > 0.2 || S.heat < 0.6;
    } };
}
