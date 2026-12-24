// WHAT THE AIR IS CARRYING: balloons coming up out of the cloud and going down
// into it, a few birds round the crag, and the paper gliders you let go of.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, S, lightAt, air, noise } from './light.js?v=1';
const { rng, smooth, lerp, SEA, TABLE } = F, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { attribute, varying, uniformArray, positionGeometry, positionWorld, normalGeometry, cameraPosition, uv, vec2, vec3, float, mix, smoothstep, max, min, abs, dot, normalize, length, sin, cos, exp, fract, int } = THREE.TSL;

// ---- balloons --------------------------------------------------------------------------------------
const N = 7, AT = Array.from({ length: N }, () => new THREE.Vector4(0, -90, 0, 0)), at = uniformArray(AT, 'vec4');          // xyz the middle of the envelope, w how hard the burner is on
const DYES = [[[0.62, 0.045, 0.030], [0.80, 0.52, 0.08]], [[0.012, 0.060, 0.270], [0.70, 0.62, 0.46]], [[0.78, 0.30, 0.035], [0.50, 0.035, 0.050]], [[0.035, 0.270, 0.240], [0.80, 0.62, 0.20]], [[0.360, 0.050, 0.210], [0.80, 0.36, 0.16]], [[0.74, 0.68, 0.56], [0.62, 0.060, 0.040]], [[0.075, 0.075, 0.260], [0.72, 0.16, 0.10]]];
// how wide it is, up from the mouth: 0 at the mouth, 1 at the crown; metres
const girth = u => u < 0.42 ? lerp(1.15, 7.4, Math.pow(Math.sin(u / 0.42 * Math.PI / 2), 0.92)) : 7.4 * Math.sqrt(Math.max(0, 1 - ((u - 0.42) / 0.58) ** 2.15)), TALL = 17.6, MOUTH = -9.6;
function balloonMesh() {
  const P = [], U = [], K = [], I = [], G = 24, H = 15;
  for (let b = 0; b < N; b++) {
    const [a, c] = DYES[b], k0 = P.length / 3, how = b % 4;
    for (let j = 0; j <= H; j++) for (let i = 0; i <= G; i++) { const u = j / H, t = i / G * Math.PI * 2, g = girth(u) * (1 + 0.020 * Math.cos(t * G / 2 * 2)); P.push(Math.cos(t) * g, MOUTH + u * TALL, Math.sin(t) * g); U.push(i / G, u);
      const on = how === 0 ? (i >> 1) % 2 : how === 1 ? +(u > 0.36 && u < 0.66) : how === 2 ? ((i >> 1) + (j >> 1)) % 2 : +(((i >> 1) + (u * 6 | 0)) % 3 === 0), q = on ? c : a; K.push(...q, b); }
    for (let j = 0; j < H; j++) for (let i = 0; i < G; i++) { const e = k0 + j * (G + 1) + i, f = e + G + 1; I.push(e, f, e + 1, e + 1, f, f + 1); }
    // the basket and its four ropes: the same dye channel, but a colour nobody dyes
    const box = new THREE.BoxGeometry(1.5, 1.15, 1.5), bp = box.attributes.position, k1 = P.length / 3; for (let i = 0; i < bp.count; i++) { P.push(bp.getX(i), bp.getY(i) - 13.2, bp.getZ(i)); U.push(0.5, -1); K.push(0.105, 0.062, 0.030, b); } for (const i of box.index.array) I.push(k1 + i);
    for (let r = 0; r < 4; r++) { const x = r & 1 ? 1 : -1, z = r & 2 ? 1 : -1, k = P.length / 3; for (const [px, py, pz] of [[x * 0.72 - 0.035, -12.7, z * 0.72], [x * 0.72 + 0.035, -12.7, z * 0.72], [x * 0.80 - 0.035, MOUTH, z * 0.80], [x * 0.80 + 0.035, MOUTH, z * 0.80]]) { P.push(px, py, pz); U.push(0.5, -1); K.push(0.05, 0.04, 0.03, b); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aDye', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), dye = attribute('aDye', 'vec4'), q = at.element(int(dye.w)), P0 = positionGeometry, t = F.uTime, w = sin(t.mul(0.33).add(dye.w.mul(2.1))).mul(0.030), r = t.mul(0.020).add(dye.w), c = cos(r), s = sin(r);
  const turn = p => vec3(p.x.mul(c).sub(p.z.mul(s)), p.y, p.x.mul(s).add(p.z.mul(c))), tip = p => p.add(vec3(p.y.mul(w), 0, 0)); m.positionNode = tip(turn(P0)).add(q.xyz);
  const Q = positionWorld, N0 = normalize(varying(turn(normalGeometry))), Vw = normalize(cameraPosition.sub(Q)), Nf = N0.mul(dot(N0, Vw).lessThan(0).select(-1, 1)), u = uv().y, cloth = smoothstep(-0.5, -0.1, u), fire = varying(q.w), D = varying(dye).xyz;
  // a seam between gores, a wide fold in each, and the light of the burner coming through the cloth
  const seam = smoothstep(0.0, 0.10, abs(fract(uv().x.mul(24)).sub(0.5)).oneMinus().sub(0.5).mul(2)).mul(0.22).add(0.78), rise = u.clamp(), core = exp(rise.mul(-2.5)).mul(0.75).add(0.30), burn = fire.mul(core).mul(cloth);
  const col = D.mul(mix(float(1), seam, cloth)).mul(lightAt(Q, Nf, { wrap: 0.25, thin: 0.42, lamp: false })).add(D.mul(vec3(1.55, 0.86, 0.38)).mul(burn).mul(mix(float(0.50), float(1.25), F.LOOK.u)));
  // it comes up through the last of the cloud rather than out of a hole in it
  const mist = C.shade.mul(0.9).add(C.lit.mul(0.36)).add(C.moon.mul(0.25)); m.colorNode = air(mix(col, mist, smoothstep(SEA + 13, SEA + 1, Q.y)), Q);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'balloons'; mesh.frustumCulled = false; return mesh;
}
// Where each goes: a long slow line with the wind, up and over and down again.
// The lines are looked for at the start, so that none of them has a mountain in it.
function courses() {
  const r = rng(2020), want = [[-16, -112, 22], [-84, -160, 34], [34, -215, 40], [-150, -240, 50], [-34, -320, 62], [130, -330, 66], [10, -84, 18]], out = [];
  for (let i = 0; i < N; i++) { const [X, Z, top] = want[i], span = 95 + i * 14; let best = null; for (let k = 0; k < 160 && !best; k++) { const up = top + k * 0.12, x = X + (r() - 0.5) * k * 1.1, z = Z + (r() - 0.5) * k * 1.1; let ok = true; for (let s = 0; s <= 24 && ok; s++) { const p = course({ x, z, top: up, span }, s / 24); if (p[1] - 15 > SEA - 6) for (const [ox, oz] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) if (F.land(p[0] + ox, p[2] + oz) > p[1] - 16) { ok = false; break; } } if (ok) best = { x, z, top: up, span }; } if (best) out.push({ ...best, id: i, every: 260 + i * 31, k: (i * 0.291 + 0.40) % 1, next: 3 + r() * 9, on: 0 }); }
  return out;
}
export const course = (c, k) => { const s = (k - 0.5) * 2 * c.span; return [c.x + F.WIND.x * s, SEA - 22 + (c.top - SEA + 22) * Math.pow(Math.sin(Math.PI * k), 0.75), c.z + F.WIND.z * s]; };

// ---- birds ---------------------------------------------------------------------------------------------
function birds(n) {
  const r = rng(55), P = [], B = [], I = []; for (let i = 0; i < n; i++) { const s = r(), k = P.length / 3, a = r(); for (const [x, y, z] of [[0, 0, -0.17], [0, 0, 0.15], [-0.40, 1, 0.05], [0.40, 1, 0.05], [-0.17, 0.4, -0.05], [0.17, 0.4, -0.05]]) { P.push(x, y, z); B.push(i / n, s, a); } I.push(k, k + 1, k + 4, k + 4, k + 1, k + 2, k, k + 5, k + 1, k + 5, k + 3, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aBird', new THREE.Float32BufferAttribute(B, 3)); g.setIndex(I);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), b = attribute('aBird', 'vec3'), p = positionGeometry, t = F.uTime, w = t.mul(b.y.mul(0.10).add(0.22)).add(b.x.mul(6.283)).toVar(), R = b.z.mul(16).add(11), where = vec3(cos(w).mul(R), sin(w.mul(0.7).add(b.y.mul(9))).mul(4).add(b.y.mul(9)), sin(w).mul(R)), fw = vec3(sin(w).negate(), 0, cos(w)), sd = vec3(cos(w), 0, sin(w)), beat = sin(t.mul(b.y.mul(5).add(9))).mul(smoothstep(-0.2, 0.5, sin(t.mul(0.5).add(b.z.mul(20))))).mul(0.20).add(0.08);
  m.positionNode = vec3(24, 9, -46).add(where).add(sd.mul(p.x).add(fw.mul(p.z)).add(vec3(0, p.y.mul(beat).sub(p.x.mul(0.35)), 0)).mul(1.15).mul(smoothstep(0.6, 0.3, F.LOOK.u))); m.colorNode = air(vec3(0.016, 0.014, 0.020), positionWorld);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'birds'; mesh.frustumCulled = false; return mesh;
}

// ---- gliders ---------------------------------------------------------------------------------------------
// A dart, folded: two wings and a keel. It flies the way paper does: it wants
// one speed, and trades height for it, and the wind has it the whole time.
function dart() {
  const L = 0.27, w = 0.085, P = [], I = [], quad = (...p) => { const k = P.length / 3; for (const q of p) P.push(...q); I.push(k, k + 1, k + 2); if (p.length > 3) I.push(k, k + 2, k + 3); }, nose = [0, 0, -L / 2], tail = [0, -0.004, L / 2]; for (const s of [-1, 1]) { quad(nose, [s * 0.008, 0.004, L / 2], [s * w, 0.016, L / 2]); quad(nose, [s * w * 0.55, 0.0100, L * 0.24], [s * w, 0.016, L / 2]); } quad(nose, [0, -0.034, L / 2 - 0.02], tail);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
const _a = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), UP = V(0, 1, 0);
export function fly(p, dt) {                            // one glider, one step. Returns false once the cloud has it.
  if (p.rest > 0) return (p.rest -= dt) > 0;
  p.t += dt; const g = 9.8, V0 = 3.4, v = Math.max(0.6, p.v), gust = F.gustAt(p.x.x, p.x.z), out = Math.max(0, -p.x.z);
  // phugoid, damped
  p.v = v + (-g * Math.sin(p.pitch) - g / (V0 * V0 * 8.5) * v * v) * dt; p.pitch += ((v * v / (V0 * V0) - Math.cos(p.pitch)) * g / v * 0.55 - p.pitch * 0.9 - 0.05) * dt; p.pitch = Math.max(-1.1, Math.min(0.9, p.pitch));
  p.bank += ((0.34 * Math.sin(p.t * 0.37 + p.seed * 6) + 0.20 * Math.sin(p.t * 0.83 + p.seed * 17) + p.lean) - p.bank) * dt * 0.9; p.yaw -= Math.tan(p.bank) * g / Math.max(2, p.v) * 0.20 * dt;
  const c = Math.cos(p.pitch) * p.v, lift = gust * 1.7 * smooth(0, 5, out) * smooth(70, 20, out);       // the ridge throws the wind upwards just in front of itself
  _a.set(-Math.sin(p.yaw) * c + F.WIND.x * gust * 2.6, Math.sin(p.pitch) * p.v + lift, -Math.cos(p.yaw) * c + F.WIND.z * gust * 2.6); p.x.addScaledVector(_a, dt);
  const ground = p.x.length() < 60 ? F.groundHeight(p.x.x, p.x.z) : -90; if (p.x.y < ground + 0.035) { p.x.y = ground + 0.035; p.pitch = 0; p.bank = 0.12; p.rest = 25; } return p.x.y > SEA - 4 && p.t < 150;
}
function paper(scene) {
  const g = dart(), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), Q = positionWorld, N0 = THREE.TSL.normalWorldGeometry, Vw = normalize(cameraPosition.sub(Q)), Nf = N0.mul(dot(N0, Vw).lessThan(0).select(-1, 1));
  m.colorNode = air(mix(vec3(0.78, 0.74, 0.66).mul(lightAt(Q, Nf, { wrap: 0.25, thin: 0.5 })), C.shade.add(C.lit.mul(0.4)), smoothstep(SEA + 9, SEA + 2, Q.y)), Q);
  const wait = new THREE.Mesh(g, m); wait.position.set(TABLE.x + 0.060, TABLE.y + 0.036, TABLE.z - 0.055); wait.rotation.set(0, 0.55, 0.10); wait.name = 'a glider, waiting'; scene.add(wait);
  const pool = Array.from({ length: 5 }, () => { const o = new THREE.Mesh(g, m); o.visible = false; o.name = 'glider'; scene.add(o); return { o, live: false, x: V() }; }); let n = 0;
  return { pool, wait, throwGlider(ray) {
      const d = ray.direction, p = pool[n++ % pool.length], flat = Math.hypot(d.x, d.z) || 1e-3; Object.assign(p, { live: true, v: 5.2, pitch: Math.max(-0.35, Math.min(0.55, Math.atan2(d.y, flat) + 0.12)), yaw: Math.atan2(-d.x, -d.z), bank: 0, lean: 0.05 * Math.sin(n * 2.4), seed: (n * 0.618) % 1, t: 0, rest: 0 });
      p.x.copy(ray.origin).addScaledVector(d, 0.45); p.x.y -= 0.10; p.x.y = Math.max(p.x.y, F.groundHeight(p.x.x, p.x.z) + 0.3); p.o.visible = true; pose(p); return p; },
    update(dt) { for (const p of pool) if (p.live) { let left = dt, ok = true; while (left > 0 && ok) { const s = Math.min(left, 0.033); ok = fly(p, s); left -= s; } if (!ok) { p.live = false; p.o.visible = false; } else pose(p); } } };
}
function pose(p) { p.o.position.copy(p.x); p.o.rotation.order = 'YXZ'; p.o.rotation.set(p.pitch, p.yaw, p.bank); }

export async function create({ scene }) {
  const bal = balloonMesh(), fleet = courses(), flock = birds(11), sheet = paper(scene), r = rng(4); scene.add(bal, flock); let heard = null;
  const place = c => { const p = course(c, c.k); AT[c.id].set(p[0], p[1] + 0.8 * Math.sin(F.uTime.value * 0.13 + c.id * 2), p[2], c.on); }; fleet.forEach(place);
  return { fleet, at: AT, pool: sheet.pool, throwGlider: ray => { heard?.('paper', ray.origin); return sheet.throwGlider(ray); }, listen: f => heard = f,
    update(dt, t) {
      for (const c of fleet) { c.k += dt / c.every; if (c.k >= 1) c.k -= 1; c.next -= dt; const up = c.k < 0.62;
        if (c.next < 0) { c.burn = 1.4 + 1.8 * r(); c.next = (up ? 7 : 16) + 9 * r(); const p = AT[c.id]; if (p.y > SEA + 4) heard?.('burner', p, c.burn); }
        c.burn = Math.max(0, (c.burn ?? 0) - dt); const want = c.burn > 0 ? 1 + 0.12 * Math.sin(t * 31 + c.id) : 0.05 + 0.42 * F.LOOK.v; c.on += (want - c.on) * Math.min(1, dt * (want > c.on ? 9 : 2.6)); place(c); }
      sheet.update(dt); } };
}
