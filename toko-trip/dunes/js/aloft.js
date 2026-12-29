// WHAT GOES OVER THE CRESTS: sand, smoking off the edge with the light behind it,
// and a string of camels with somewhere to be. At night, somebody's lamps.
import * as THREE from 'three';
import * as F from './field.js?v=5';
import { C, S, lightAt, air, hazeAt, noise } from './light.js?v=5';
import { tint, tube, merge } from '../../place/make.js?v=5';
import { kind } from '../../cove/js/solid.js?v=6';
const { attribute, varying, vertexColor, instanceIndex, positionGeometry, positionLocal, positionWorld, normalWorldGeometry, cameraPosition, vec2, vec3, float, mix, smoothstep, max, abs, dot, normalize, length, sin, Fn } = THREE.TSL;
const V = (x, y, z) => new THREE.Vector3(x, y, z), top = (k, v) => { const u = F.crest(k, v), [x, z] = F.xz(u, v); return V(x, F.groundHeight(x, z), z); };

function smoke() {
  const P = [], A = [], I = [], S5 = [0, 0.12, 0.34, 0.64, 1]; let n = 0;
  for (const [k, a, b, d] of [[0, -110, 330, 3.5], [1, -40, 330, 4.5], [-1, -20, 360, 7], [2, 60, 360, 8]]) { let prev = -1; for (let v = a; v <= b; v += d) { const c = top(k, v), end = F.smooth(a, a + 30, v) * F.smooth(b, b - 40, v) * (k === 0 ? 1 - Math.exp(-(((v - 50) / 30) ** 4)) : 1), big = 0.75 + 0.35 * Math.sin(v * 0.05 + k); const row = n; for (const s of S5) { const l = s * 17 * big; P.push(c.x + F.WIND.x * (l - 0.5), c.y - 0.03 + 3.6 * big * Math.pow(s, 0.70) - 1.2 * s * s, c.z + F.WIND.z * (l - 0.5)); A.push(s, v + k * 37, end); n++; } if (prev >= 0) for (let i = 0; i < 4; i++) I.push(prev + i, row + i, prev + i + 1, prev + i + 1, row + i, row + i + 1); prev = row; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aRun', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }), a = varying(attribute('aRun', 'vec3')), t = F.uTime, w = varying(F.gustNode(positionGeometry.xz));
  m.positionNode = positionGeometry.add(vec3(0, 1, 0).mul(attribute('aRun', 'vec3').x.mul(sin(t.mul(1.9).add(attribute('aRun', 'vec3').y.mul(0.21))).mul(0.28))));
  const s = a.x, far = s.mul(17), n1 = noise(vec2(a.y.div(23), far.sub(t.mul(7.2)).div(46))).toVar(), n2 = noise(vec2(a.y.div(7.4), far.sub(t.mul(8.6)).div(21))).toVar();
  const puff = smoothstep(0.30, 0.72, n1.r.mul(0.6).add(n2.r.mul(0.4))), dir = normalize(positionWorld.sub(cameraPosition)), on = smoothstep(0.17, 0.75, w).mul(0.92).add(smoothstep(0.10, 0.2, w).mul(0.08));
  m.opacityNode = on.mul(puff.mul(0.85).add(0.12)).mul(smoothstep(0, 0.05, s)).mul(s.oneMinus().max(0).pow(1.35)).mul(a.z).mul(0.95).mul(smoothstep(6, 26, length(positionWorld.sub(cameraPosition))));
  const f = max(dot(dir, S), 0).toVar(); m.colorNode = air(vec3(0.72, 0.47, 0.29).mul(C.sun.mul(f.pow(4).mul(0.70).add(0.42)).add(C.noon.mul(0.22)).add(C.sky.mul(0.8)).add(C.low)), positionWorld);
  const o = new THREE.Mesh(g, m); o.name = 'smoke off the crests'; o.frustumCulled = false; o.renderOrder = 3; return o;
}

// ---- the string of camels -----------------------------------------------------------------------------
// They walk along +z of their own. aLeg: how far down the leg, and which beat.
const N = 6, PACE = 0.95, GAP = 4.4;
function camel(man) {
  const L = [], c = [0.250, 0.150, 0.080], add = (g, leg = 0, beat = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 2), p = g.attributes.position; if (leg) for (let i = 0; i < n; i++) { a[i * 2] = F.smooth(leg, 0, p.getY(i)); a[i * 2 + 1] = beat; } g.setAttribute('aLeg', new THREE.BufferAttribute(a, 2)); L.push(g); }, blob = (x, y, z, a, b, d, col = c) => { const g = kind(new THREE.SphereGeometry(1, 12, 9), 0); g.scale(a, b, d); g.translate(x, y, z); tint(g, col); return g; };
  if (man) { const w = [0.33, 0.30, 0.27]; add(blob(0, 1.02, 0, 0.19, 0.46, 0.16, w)); add(blob(0, 1.60, 0.02, 0.12, 0.15, 0.13, [0.05, 0.065, 0.16])); for (const s of [-1, 1]) add(tube([V(s * 0.08, 0.85, 0), V(s * 0.08, 0.4, 0), V(s * 0.08, 0.02, 0.02)], t => 0.085 - 0.03 * t, 7, w), 0.85, s > 0 ? 0 : 3.14); add(tube([V(0.2, 1.3, 0), V(0.26, 1.0, 0.05), V(0.24, 0.85, 0.12)], () => 0.05, 6, w)); add(tube([V(0.3, 0, 0.2), V(0.27, 1.5, 0.14)], () => 0.014, 5, [0.1, 0.07, 0.05])); }
  else {
    add(blob(0, 1.48, 0, 0.34, 0.37, 0.80)); add(blob(0, 1.84, -0.06, 0.20, 0.33, 0.34)); add(tube([V(0, 1.42, 0.66), V(0, 1.24, 1.02), V(0, 1.44, 1.34), V(0, 1.86, 1.48), V(0, 2.12, 1.54)], t => 0.175 - 0.095 * t, 9, c)); add(blob(0, 2.16, 1.70, 0.10, 0.115, 0.24)); add(tube([V(0, 1.6, -0.76), V(0, 1.3, -0.90), V(0, 1.0, -0.88)], () => 0.028, 5, c));
    for (const [x, z, b] of [[-0.19, 0.52, 0], [0.19, 0.52, 3.14], [-0.19, -0.52, 0.5], [0.19, -0.52, 3.64]]) add(tube([V(x, 1.40, z), V(x, 0.95, z + 0.02), V(x, 0.72, z + 0.03), V(x, 0.10, z), V(x, 0.0, z + 0.05)], t => [0.135, 0.085, 0.066, 0.040, 0.075][Math.round(t * 4)], 7, c), 1.25, b);
    add(blob(0, 1.72, -0.05, 0.37, 0.24, 0.46, [0.30, 0.035, 0.022])); for (const s of [-1, 1]) add(blob(s * 0.42, 1.42, -0.04, 0.16, 0.30, 0.36, [0.36, 0.27, 0.16])); add(tube([V(-0.45, 1.98, -0.05), V(0, 2.14, -0.05), V(0.45, 1.98, -0.05)], () => 0.09, 6, [0.42, 0.34, 0.22]));
  }
  return merge2(L);
}
function merge2(L) { const legs = L.flatMap(g => { const f = g.index ? g.toNonIndexed() : g; return [...f.attributes.aLeg.array]; }), g = merge(L); g.setAttribute('aLeg', new THREE.Float32BufferAttribute(legs, 2)); return g; }
function caravan() {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), l = attribute('aLeg', 'vec2'), ph = F.uTime.mul(3.0).add(l.y).add(float(instanceIndex).mul(1.7)), G = positionLocal, k = l.x;
  const way = attribute('aWay', 'vec3');
  m.positionNode = G.add(way.mul(sin(ph).mul(k).mul(0.34))).add(vec3(0, 1, 0).mul(max(sin(ph.add(1.57)), 0).mul(k).mul(0.13).add(sin(F.uTime.mul(3.0).add(float(instanceIndex).mul(1.7))).mul(k.oneMinus()).mul(0.03))));
  m.colorNode = air(vertexColor().rgb.mul(lightAt(positionWorld, normalize(normalWorldGeometry), { vis: float(1), fire: false })), positionWorld);
  return [[camel(false), N - 1], [camel(true), 1]].map(([g, n]) => { g.setAttribute('aWay', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.name = n > 1 ? 'camels' : 'who leads them'; return o; });
}
function lamps() {
  const g = new THREE.PlaneGeometry(1, 1), n = 3, m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), q = length(THREE.TSL.uv().sub(0.5)).mul(2);
  m.colorNode = vec3(5.0, 2.1, 0.60).mul(smoothstep(1, 0, q).pow(3)).mul(sin(F.uTime.mul(5).add(float(instanceIndex).mul(3))).mul(0.12).add(0.9)).mul(F.LOOK.u); const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.name = 'lamps'; o.renderOrder = 4; const M = new THREE.Matrix4();
  [[1, 176, 7], [1, 181, 5.5], [1, 187, 9]].forEach(([k, v, back], i) => { const [x, z] = F.xz(F.crest(k, v) - back, v); o.setMatrixAt(i, M.makeRotationY(Math.atan2(-x, -z)).setPosition(x, F.groundHeight(x, z) + 1.1, z)); M.identity(); }); return o;
}

export async function create({ scene }) {
  const s = smoke(), [herd, man] = caravan(), l = lamps(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(0, 0, 0), one = V(1, 1, 1), FROM = 178, SPAN = 262; let went = 0, now = 0; scene.add(s, herd, man, l);
  const place = (o, i, v) => { const on = v > FROM - SPAN + 30 && v < FROM, a = top(0, v), b = top(0, v - 0.8), d = V(b.x - a.x, 0, b.z - a.z).normalize(); a.x -= F.WIND.x * 0.5; a.z -= F.WIND.z * 0.5; a.y = F.groundHeight(a.x, a.z) - 0.04; o.setMatrixAt(i, M.compose(p.copy(a), q.setFromEuler(e.set(0, Math.atan2(d.x, d.z), 0)), one.setScalar(on ? 1.12 : 0.0001))); o.geometry.attributes.aWay.setXYZ(i, d.x, 0, d.z); };
  return { smoke: s, herd, where: () => now, update(dt) {
    herd.visible = man.visible = F.LOOK.v < 0.6; l.visible = F.LOOK.v > 0.3; went += dt * PACE; const v0 = now = FROM - 34 - (went % SPAN);
    if (!herd.visible) return; place(man, 0, v0 - 3.2); for (let i = 0; i < N - 1; i++) place(herd, i, v0 + i * GAP + 0.6 * Math.sin(i * 2.3)); for (const o of [herd, man]) { o.instanceMatrix.needsUpdate = true; o.geometry.attributes.aWay.needsUpdate = true; } } };
}
