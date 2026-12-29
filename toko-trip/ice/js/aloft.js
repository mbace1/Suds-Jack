// WHAT IS IN THE AIR: smoke from the sauna, steam off the open water, ice too fine to
// fall, and a stone if you throw one. A stone on thin black ice sings.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, S, lightAt, air, noise } from './light.js?v=1';
const { attribute, varying, positionGeometry, cameraPosition, cameraViewMatrix, positionWorld, normalWorld, uniform, vec2, vec3, vec4, float, mix, smoothstep, max, abs, dot, normalize, length, exp, sin, fract, Fn } = THREE.TSL, V = (x, y, z) => new THREE.Vector3(x, y, z);
const right = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), up = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y);
const cards = (n, fill, size) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), A = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) A.set(fill(i), i * 4); g.setAttribute('aOne', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n; return g; };

function breath() {
  const s = Math.sin(F.SAUNA.turn), c = Math.cos(F.SAUNA.turn), top = vec3(F.SAUNA.x - 0.85 * c - 0.55 * s, F.SAUNA.y + 4.35, F.SAUNA.z + 0.85 * s - 0.55 * c), n = 22, m = 16, r = F.rng(31), t = F.uTime;
  const g = cards(n + m, i => i < n ? [0, i / n, r(), r()] : [1, (i - n) / m, r(), r()]), q = attribute('aOne', 'vec4'), M = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }), k = fract(q.y.add(t.mul(mix(float(0.045), float(0.10), q.x)))).toVar(), low = q.x;
  const blow = F.gustNode(mix(vec2(top.x, top.z), vec2(F.HOLE.x, F.HOLE.z), low)), out = k.mul(mix(float(7.5), float(0.85), low)), lift = mix(k.pow(0.75).mul(5.2), k.mul(0.55).add(0.05), low);
  const from = mix(top, vec3(q.z.sub(0.5).mul(F.HOLE.w * 1.6).add(F.HOLE.x), 0.02, q.w.sub(0.5).mul(F.HOLE.d * 1.6).add(F.HOLE.z)), low), at = from.add(vec3(out.mul(0.45).add(out.mul(blow).mul(1.2)), lift, out.mul(0.16).add(sin(k.mul(7).add(q.z.mul(6))).mul(0.10)))), size = mix(k.mul(1.35).add(0.16), k.mul(0.30).add(0.13), low);
  M.positionNode = at.add(right.mul(positionGeometry.x).add(up.mul(positionGeometry.y)).mul(size)); const f = varying(positionGeometry.xy), kk = varying(k), id = varying(q), P = positionWorld;
  M.colorNode = air(vec3(0.85, 0.88, 0.94).mul(lightAt(P, vec3(0, 1, 0), { wrap: 0.9, thin: 0.6, lamps: true })).add(C.glow.mul(max(dot(normalize(P.sub(cameraPosition)), S), 0).pow(5)).mul(0.16)), P);
  M.opacityNode = smoothstep(1, 0.1, length(f)).mul(smoothstep(0.22, 0.62, noise(f.mul(0.16).add(id.zw).add(t.mul(0.008))).r)).mul(smoothstep(0, 0.10, kk)).mul(kk.oneMinus().pow(1.4)).mul(mix(float(0.50), float(0.26), id.x)); const o = new THREE.Mesh(g, M); o.name = 'breath'; o.frustumCulled = false; o.renderOrder = 4; return o;
}
// diamond dust: it hangs, and each piece catches the light for a moment
function dust() {
  const n = Math.round(900 * F.TIER.density), r = F.rng(77), g = cards(n, () => [r(), r(), r(), r()]), q = attribute('aOne', 'vec4'), m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), t = F.uTime, box = vec3(15, 5, 15), go = vec3(t.mul(0.16), t.mul(-0.10), t.mul(0.07)).add(vec3(sin(t.mul(0.3).add(q.w.mul(40))).mul(0.2), 0, 0));
  const w = fract(q.xyz.add(go.sub(cameraPosition).div(box))).sub(0.5), p = w.mul(box).add(cameraPosition).add(vec3(0, 1.2, 0)), d = length(p.sub(cameraPosition)), e = max(abs(w.x), max(abs(w.y), abs(w.z))), wink = sin(t.mul(q.w.mul(2.6).add(1.1)).add(q.w.mul(90))).max(0).pow(9), size = max(float(0.0022), d.mul(0.0013));
  m.positionNode = p.add(right.mul(positionGeometry.x).add(up.mul(positionGeometry.y)).mul(size)); const a = varying(wink.mul(smoothstep(0.5, 0.36, e)).mul(smoothstep(0.7, 1.5, d))), f = varying(positionGeometry.xy), toSun = varying(max(dot(normalize(p.sub(cameraPosition)), S), 0).pow(3));
  m.colorNode = C.sun.mul(toSun.mul(0.75).add(0.10)).add(C.sky.mul(1.2)).add(C.lamp.mul(0.10)).mul(a).mul(smoothstep(1, 0.2, length(f))); const o = new THREE.Mesh(g, m); o.name = 'diamond dust'; o.frustumCulled = false; o.renderOrder = 5; return o;
}
function stones(scene) {
  const g = new THREE.IcosahedronGeometry(0.034, 1).scale(1.25, 0.55, 1), m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = air(vec3(0.085, 0.080, 0.078).mul(lightAt(positionWorld, normalize(normalWorld), { wrap: 0.2 })), positionWorld);
  const pool = Array.from({ length: 5 }, () => { const o = new THREE.Mesh(g, m); o.visible = false; o.name = 'stone'; scene.add(o); return { o, v: V(), live: false, spin: 0 }; }); let next = 0;
  // where it struck: a white star in the ice
  const N = 36, M = Array.from({ length: N }, () => new THREE.Vector4(0, 0, -1e4, 0)), mk = cards(N, i => [0, 0, -1e4, 0]), A = mk.attributes.aOne, q = attribute('aOne', 'vec4'), mm = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false }); let nm = 0;
  mm.positionNode = vec3(q.x.add(positionGeometry.x.mul(q.w)), 0.004, q.y.sub(positionGeometry.y.mul(q.w))); const f = varying(positionGeometry.xy), id = varying(q), r = length(f), a = f.x.atan(f.y); mm.side = THREE.DoubleSide;
  mm.colorNode = vec3(0.70, 0.82, 0.88).mul(lightAt(vec3(positionWorld), vec3(0, 1, 0), {})); mm.opacityNode = smoothstep(0.20, 0.0, r).mul(0.8).add(smoothstep(0.80, 1, sin(a.mul(3).add(id.x.mul(9)).add(noise(f.mul(0.3).add(id.xy)).r.mul(5))).abs()).mul(smoothstep(1, 0.1, r)).mul(0.6)).mul(smoothstep(100, 60, F.uTime.sub(id.z))); const marks = new THREE.Mesh(mk, mm); marks.name = 'stars in the ice'; marks.frustumCulled = false; marks.renderOrder = 3; scene.add(marks); void M;
  const mark = (p, k) => { A.setXYZW(nm, p.x, p.z, F.uTime.value, 0.05 + 0.10 * k); nm = (nm + 1) % N; A.needsUpdate = true; };
  let hear = null;
  return { pool, mark, throw(ray, cb) { hear = cb; const p = pool[next]; next = (next + 1) % pool.length; const d = ray.direction.clone().normalize(), flat = V(d.x, 0, d.z).normalize(); p.o.position.copy(ray.origin).addScaledVector(d, 0.4); p.o.position.y = Math.max(0.35, p.o.position.y - 0.25); const reach = d.y < 0 ? Math.min(60, p.o.position.y / -d.y) : 60; p.v.copy(flat).multiplyScalar(9 + reach * 0.16); p.v.y = 0.6 + d.y * 3; p.live = p.o.visible = true; p.spin = 14; return p; },
    update(dt) { for (const p of pool) if (p.live) { let left = Math.min(dt, 0.1); while (left > 0) { const h = Math.min(left, 0.01), o = p.o.position; left -= h; if (o.y > 0.019 || p.v.y > 0) p.v.y -= 9.8 * h; o.addScaledVector(p.v, h); if (F.shore(o.x, o.z) > 0) { p.live = false; o.y = F.groundHeight(o.x, o.z) + 0.01; hear?.(o, 0, true); break; }
        if (o.y <= 0.019 && p.v.y < 0) { const hit = -p.v.y; o.y = 0.019; if (hit > 0.28) { p.v.y = hit * 0.62; p.v.x *= 0.975; p.v.z *= 0.975; mark(o, Math.min(1, hit / 4)); hear?.(o, Math.min(1, hit / 3.4), false); } else p.v.y = 0; }
        if (!p.v.y) { const s = Math.hypot(p.v.x, p.v.z), k = Math.max(0, 1 - 0.55 * h / Math.max(s, 1e-3)); p.v.x *= k; p.v.z *= k; if (s < 0.05) { p.live = false; break; } } }
      p.o.rotation.y += p.spin * dt; p.spin *= Math.exp(-dt * 0.3); } } };
}
export async function create({ scene }) {
  const b = breath(), d = dust(), s = stones(scene); scene.add(b, d);
  return { stones: s, breath: b, dust: d, cast(ray, cb) { if (ray.direction.y > 0.5) return null; return s.throw(ray, cb); }, update(dt) { s.update(dt); } };
}
