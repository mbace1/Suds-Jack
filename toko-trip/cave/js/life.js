// WHAT MOVES IN THE CAVE: the shaft of light and the dust in it, what grows
// down from the rim, the drips, the glow-worms, and one candle.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './field.js?v=2';
import { C, lightAt, shaftAt, web, noise, air, uFlame } from './light.js?v=2';
const { rng, smooth, lerp, WATER, TIER } = F;
const { attribute, uniform, vertexColor, positionWorld, positionGeometry, cameraPosition, cameraViewMatrix, normalWorldGeometry, vec2, vec3, vec4, float, uv, sin, cos, fract, floor, mix, smoothstep, max, min, abs, dot, normalize, length, exp, varying, Fn, clamp, atan } = THREE.TSL;
const S = vec3(F.SUN.x, F.SUN.y, F.SUN.z), O = vec3(F.HOLE.x, F.HOLE.y, F.HOLE.z);
const glow = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

// ---- the shaft ------------------------------------------------------------------------
// One leaning cylinder and no stack of sheets: each pixel works out how long the
// eye's line runs inside the light, and looks for streaks at five places on it.
function shaft() {
  const R = F.HOLE.r * 1.12, len = (F.HOLE.y + 2.2 - WATER) / F.SUN.y, g = new THREE.CylinderGeometry(R, R, len, 40, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), F.SUN)); const mid = (WATER - F.HOLE.y) / F.SUN.y + len / 2; g.translate(F.HOLE.x + F.SUN.x * mid, F.HOLE.y + F.SUN.y * mid, F.HOLE.z + F.SUN.z * mid);
  const seen = Fn(() => {
    const o = cameraPosition.sub(O).toVar(), d = normalize(positionWorld.sub(cameraPosition)).toVar(), oa = dot(o, S), da = dot(d, S), op = o.sub(S.mul(oa)), dp = d.sub(S.mul(da));
    const a = max(dot(dp, dp), 1e-4), b = dot(op, dp), c = dot(op, op).sub(R * R), q = max(b.mul(b).sub(a.mul(c)), 0).sqrt();
    const down = float(WATER).sub(cameraPosition.y).div(min(d.y, -1e-4)), end = min(b.negate().add(q).div(a), d.y.lessThan(0).select(down, 60)).toVar(), start = max(b.negate().sub(q).div(a), 0).toVar(), run = max(end.sub(start), 0).toVar();
    let sum = float(0); for (let i = 0; i < 5; i++) { const p = cameraPosition.add(d.mul(start.add(run.mul((i + 0.5) / 5)))), r = p.sub(O), k = dot(r, S), w = r.sub(S.mul(k));
      const streak = noise(w.xz.div(3.1).add(vec2(F.uTime.mul(0.006), F.uTime.mul(-0.004)))).r, drift = noise(vec2(p.x.add(p.z).div(6), p.y.div(5).sub(F.uTime.mul(0.012)))).g;
      sum = sum.add(shaftAt(p).mul(smoothstep(0.30, 0.78, streak).mul(1.5).add(0.22)).mul(drift.mul(0.8).add(0.5)).mul(smoothstep(-3.2, 4.0, k.negate().sub(4)).mul(-0.55).add(1))); }
    return C.beam.mul(sum.div(5)).mul(run).mul(dot(d, S).mul(0.5).add(0.72)).mul(0.0200).mul(smoothstep(0.2, 3.5, start).mul(0.75).add(0.25));
  })();
  const group = new THREE.Group(); for (const side of [THREE.FrontSide, THREE.BackSide]) { const m = glow(); m.side = side; m.colorNode = seen; m.depthTest = side === THREE.FrontSide; const mesh = new THREE.Mesh(g, m); mesh.name = 'shaft'; mesh.renderOrder = 6; mesh.frustumCulled = false; mesh.userData.noMirror = true; group.add(mesh); }
  return { group, inside: p => { const q = p.clone().sub(new THREE.Vector3(F.HOLE.x, F.HOLE.y, F.HOLE.z)), k = q.dot(F.SUN); return q.addScaledVector(F.SUN, -k).length() < R + 0.1; } };
}

// ---- little lights --------------------------------------------------------------------------
// Squares turned to the eye in the vertex shader. aAt is where, aBit is [corner, corner, random, size].
function flecks(list, material) {
  const at = [], bit = [], idx = []; for (const [i, p] of list.entries()) { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(p[0], p[1], p[2]); bit.push(u, v, p[4], p[3]); } const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setIndex(idx); const m = new THREE.Mesh(g, material); m.frustumCulled = false; return m;
}
const right = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), up = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y);
const soft = b => { const d = length(b.xy); return smoothstep(1, 0, d).pow(2); };

function dust(n) {                              // only where the light is, so the light can be seen to be somewhere
  const r = rng(5), L = []; for (let i = 0; i < n; i++) { const k = -r() * 9.6 / F.SUN.y, a = r() * 6.283, d = Math.sqrt(r()) * F.HOLE.r * 1.05; L.push([F.HOLE.x + F.SUN.x * k + Math.cos(a) * d, F.HOLE.y + F.SUN.y * k, F.HOLE.z + F.SUN.z * k + Math.sin(a) * d, 0.004 + 0.007 * r() * r(), r()]); }
  const m = glow(), b = attribute('aBit', 'vec4'), t = F.uTime, w = b.z.mul(6.283), P = positionGeometry.add(vec3(sin(t.mul(0.11).add(w)).mul(0.5), sin(t.mul(0.07).add(w.mul(3))).mul(0.4).sub(fract(t.mul(0.006).add(b.z)).mul(0.8)), cos(t.mul(0.09).add(w.mul(2))).mul(0.5)));
  const far = length(P.sub(cameraPosition)), size = max(b.w, far.mul(0.0011)), lit = varying(shaftAt(P).mul(b.w.div(size)).mul(sin(t.mul(b.z.mul(1.4).add(0.5)).add(w)).mul(0.35).add(0.65)));
  m.positionNode = P.add(right.mul(b.x).add(up.mul(b.y)).mul(size)); m.colorNode = C.beam.mul(lit).mul(soft(b)).mul(0.9); const mesh = flecks(L, m); mesh.name = 'dust'; mesh.userData.noMirror = true; mesh.renderOrder = 7; return mesh;
}
function worms(n) {                             // in drifts, like stars, thickest over the water
  const r = rng(31), L = [], V = []; let guard = 0; while (L.length < n && guard++ < n * 30) { const a = r() * 6.283, d = Math.pow(r(), 0.62) * 0.98, x = F.MID.x + Math.cos(a) * d * F.HALF.x, z = F.MID.z + Math.sin(a) * d * F.HALF.z, k = F.n3(x * 0.42, 0, z * 0.42, 77) * 0.65 + F.n3(x * 1.1, 0, z * 1.1, 78) * 0.35; if (k < 0.40 + 0.22 * r() - 0.07 * smooth(2, -6, z)) continue; const y = F.roofAt(x, z); if (!y || y < 2.4 || F.offHole(x, y, z) < 0.35) continue; L.push([x, y - 0.05 - 0.05 * r(), z, 0.010 + 0.016 * r() * r(), r()]); V.push([x, y, z]); }
  const m = glow(), b = attribute('aBit', 'vec4'), P = positionGeometry, far = length(P.sub(cameraPosition)), size = max(b.w.mul(3.4), far.mul(0.0046)).toVar();
  const on = smoothstep(b.z.mul(0.55).add(0.25), b.z.mul(0.55).add(0.45), F.LOOK.u), pulse = sin(F.uTime.mul(b.z.mul(0.5).add(0.25)).add(b.z.mul(40))).mul(0.22).add(0.78);
  m.positionNode = P.add(right.mul(b.x).add(up.mul(b.y)).mul(size).mul(on.greaterThan(0.001).select(1, 0))); const e = varying(on.mul(pulse).mul(b.z.mul(0.7).add(0.5)));
  m.colorNode = mix(vec3(0.05, 0.62, 1.05), vec3(0.16, 1.05, 0.70), smoothstep(0.70, 1, b.z)).mul(soft(b).mul(e)).mul(1.5).add(vec3(0.42, 1, 1.05).mul(smoothstep(0.30, 0.0, length(b.xy))).mul(e).mul(1.35)); const mesh = flecks(L, m); mesh.name = 'worms'; mesh.renderOrder = 4;
  // their fishing lines: a few beads of wet on a thread, under the nearest ones
  const pos = [], col = [], near = V.filter(v => Math.hypot(v[0], v[2] + 3) < 9).slice(0, Math.round(150 * TIER.density)); for (const [x, y, z] of near) for (let k = 0, m = 2 + r() * 3; k < m; k++) { const a = r() * 6.28, X = x + Math.cos(a) * 0.12 * r(), Z = z + Math.sin(a) * 0.12 * r(), l = 0.10 + 0.32 * r(); pos.push(X, y, Z, X, y - l, Z); col.push(0.5, 0.5, 0.5, 1, 1, 1); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const lm = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); lm.colorNode = C.worms.mul(vertexColor().r).mul(0.7).mul(fract(positionWorld.y.mul(24)).smoothstep(0.6, 0.9).mul(1.6).add(0.4)).mul(F.LOOK.u); const lines = new THREE.LineSegments(lg, lm); lines.name = 'threads'; lines.userData.noMirror = true;
  return { mesh, lines, n: L.length };
}

// ---- what grows ---------------------------------------------------------------------------------
// color: r how far along (it sways that much), g random, b shade of green.
function strand(pts, w, r, tone, lay = null) {
  const P = [], K = [], I = [], a = new THREE.Vector3(), s = new THREE.Vector3(), g0 = r(); pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], t = i / (pts.length - 1); a.subVectors(q, o); lay ? s.copy(lay) : s.set(a.z, 0, -a.x); if (s.lengthSq() < 1e-6) s.set(Math.cos(g0 * 6), 0, Math.sin(g0 * 6)); s.normalize().multiplyScalar(w(t)); P.push(p.x - s.x, p.y - s.y, p.z - s.z, p.x + s.x, p.y + s.y, p.z + s.z); K.push(t, g0, tone, t, g0, tone); if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
function leaf(at, dir, len, wide, droop, r, tone, sway) { const n = 4, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(at.x + dir.x * len * t, at.y + dir.y * len * t - droop * len * t * t, at.z + dir.z * len * t)); } const g = strand(pts, t => wide * Math.sin(Math.PI * Math.min(0.98, t * 0.86 + 0.12)), r, tone, new THREE.Vector3(-dir.z, 0.25 * (r() - 0.5), dir.x)); const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setX(i, sway); return g; }
function growth() {
  const r = rng(64), pile = [], V = (x, y, z) => new THREE.Vector3(x, y, z), D = TIER.density;
  // vines over the edge of the hole, thick on the far side where you can see them lit
  for (let i = 0, n = Math.round(62 * (0.4 + 0.6 * D)); i < n; i++) { const a = r() * 6.283, R = F.rim(a) * (0.98 + 0.10 * r()), h = r() * 0.8, q = h / F.SUN.y, x = F.HOLE.x + F.SUN.x * q + Math.cos(a) * R, z = F.HOLE.z + F.SUN.z * q + Math.sin(a) * R, L = 0.8 + 4.6 * r() * r() * (i % 5 ? 0.75 : 1.2), pts = [], bend = r() * 6; for (let k = 0; k <= 9; k++) { const t = k / 9; pts.push(V(x - Math.cos(a) * 0.28 * Math.sin(t * 2.4) + 0.06 * Math.sin(t * 7 + bend), F.HOLE.y + 0.5 + h - L * t, z - Math.sin(a) * 0.28 * Math.sin(t * 2.4) + 0.06 * Math.cos(t * 6 + bend))); }
    pile.push(strand(pts, t => 0.014 * (1.2 - t), r, 0.2)); const m = Math.round(L * 9 * (0.55 + 0.45 * D)); for (let k = 0; k < m; k++) { const t = (k + r()) / m, p = pts[Math.min(9, Math.round(t * 9))], b = r() * 6.283; pile.push(leaf(V(p.x, F.HOLE.y + 0.5 + h - L * t, p.z), V(Math.cos(b) * 0.8, -0.25, Math.sin(b) * 0.8), 0.10 + 0.12 * r(), 0.030 + 0.020 * r(), 0.7, r, 0.35 + 0.6 * r(), t)); } }
  // long bare roots that found the water
  for (let i = 0; i < 9; i++) { const a = r() * 6.283, R = F.rim(a) * 1.03, x = F.HOLE.x + Math.cos(a) * R, z = F.HOLE.z + Math.sin(a) * R, L = 5.2 + 3.6 * r(), pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(V(x - Math.cos(a) * 0.5 * t + 0.09 * Math.sin(t * 9 + i), F.HOLE.y + 0.8 - L * t, z - Math.sin(a) * 0.5 * t + 0.09 * Math.cos(t * 7 + i))); } pile.push(strand(pts, t => 0.018 * (1.15 - t), r, 0.0)); }
  // ferns: on the lit rock, round the rim, and a few at your end where the light just reaches
  const fern = (x, y, z, s, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.5, lift = 0.55 + 0.75 * r(), len = s * (0.75 + 0.5 * r()), dir = V(Math.cos(a), lift, Math.sin(a)).normalize(), tone = 0.35 + 0.6 * r(), at = t => V(x + dir.x * len * t, y + dir.y * len * t - len * 0.75 * t * t, z + dir.z * len * t), side = V(-dir.z, 0, dir.x).normalize(), pairs = Math.round(TIER.name === 'quest' ? 8 : 12);
      pile.push(strand([0, 0.25, 0.5, 0.75, 1].map(at), t => 0.006 * (1.1 - t), r, tone)); for (let k = 1; k <= pairs; k++) { const t = k / (pairs + 0.6), p = at(t), w = s * 0.26 * Math.sin(Math.PI * Math.pow(t, 0.7) * 0.94 + 0.12); for (const e of [-1, 1]) { const d = side.clone().multiplyScalar(e).addScaledVector(dir, 0.35).setY(-0.15); const g = strand([p, p.clone().addScaledVector(d, w * 0.6), p.clone().addScaledVector(d, w)], u => s * 0.026 * (1 - u * 0.85), r, tone, dir), c = g.attributes.color; for (let q = 0; q < c.count; q++) c.setX(q, t * 0.6); pile.push(g); } } } };
  const cut = () => pile.splice(0), high = cut();
  const spots = [[F.ISLE.x - 0.7, F.ISLE.z - 0.5, 0.75, 11], [F.ISLE.x + 0.6, F.ISLE.z - 0.9, 0.95, 12], [F.ISLE.x - 0.2, F.ISLE.z - 1.2, 0.6, 9], [F.ISLE.x + 1.1, F.ISLE.z - 0.1, 0.5, 9], [F.ISLE.x - 1.1, F.ISLE.z + 0.4, 0.42, 8], [-3.7, -2.0, 0.55, 9], [-4.4, -2.2, 0.75, 10], [4.0, -2.3, 0.62, 10], [5.4, -2.0, 0.8, 9], [3.5, -1.9, 0.36, 8]]; for (const [x, z, s, n] of spots) fern(x, F.bedHeight(x, z) - 0.03, z, s, n);
  const low = cut(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r(), R = F.rim(a) * 1.03; fern(F.HOLE.x + Math.cos(a) * R, F.HOLE.y + 0.25, F.HOLE.z + Math.sin(a) * R, 0.75 + 0.5 * r(), 8); }
  const put = list => { const g = BGU.mergeGeometries(list); g.computeVertexNormals(); return g; };
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), K = vertexColor(), P0 = positionGeometry, t = F.uTime, hang = K.x.mul(smoothstep(2.5, 6.0, P0.y)).add(K.x.mul(0.10)), w = K.y.mul(6.28);
  m.positionNode = P0.add(vec3(sin(t.mul(0.55).add(w).add(P0.y.mul(0.5))).mul(0.13), 0, cos(t.mul(0.43).add(w.mul(1.7)).add(P0.y.mul(0.4))).mul(0.11)).mul(hang));
  const P = positionWorld, N0 = normalWorldGeometry, V1 = normalize(cameraPosition.sub(P)), N = normalize(N0.mul(dot(N0, V1).lessThan(0).select(-1, 1)).add(vec3(0, 0.35, 0)));
  const green = mix(vec3(0.085, 0.066, 0.040), mix(vec3(0.018, 0.085, 0.020), vec3(0.085, 0.190, 0.030), K.z), smoothstep(0.02, 0.3, K.z)); m.colorNode = air(green.mul(lightAt(P, N, float(0.85), { wrap: 0.5, thin: true })).mul(1.15), P);
  const g = new THREE.Group(); g.name = 'growth'; for (const [list, near] of [[high.concat(pile), false], [low, true]]) { const mesh = new THREE.Mesh(put(list), m); mesh.frustumCulled = false; mesh.userData.noMirror = near; g.add(mesh); } return g;
}

// ---- the candle by your foot -------------------------------------------------------------------------
function candle() {
  const at = F.LAMP, y0 = F.groundHeight(at.x, at.z), group = new THREE.Group(), pile = [], r = rng(3);
  for (const [dx, dz, rad, h] of [[0, 0, 0.042, 0.20], [0.085, 0.045, 0.036, 0.11], [-0.055, 0.080, 0.030, 0.07]]) { const g = new THREE.LatheGeometry([[0.0, h - 0.010], [rad * 0.62, h - 0.008], [rad * 0.88, h], [rad, h - 0.010], [rad * 1.02, h * 0.6], [rad * 1.08, h * 0.25], [rad * 1.45, 0.012], [rad * 1.9, 0]].map(p => new THREE.Vector2(...p)).reverse(), 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.07 * Math.sin(a * 5 + dx * 60) * smooth(h, h * 0.4, p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.translate(dx, 0, dz); g.computeVertexNormals(); pile.push(g); }
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), P = positionWorld, top = y0 + 0.20, d = length(P.sub(vec3(at.x, top, at.z))); m.colorNode = vec3(0.72, 0.62, 0.46).mul(lightAt(P, normalWorldGeometry, float(0.9))).add(C.lamp.mul(uFlame).mul(exp(d.mul(-15)).mul(1.5).add(exp(d.mul(-5)).mul(0.16)))); const wax = new THREE.Mesh(BGU.mergeGeometries(pile), m); group.add(wax);
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0026, 0.022, 6).translate(0, 0.198, 0), new THREE.MeshBasicMaterial({ color: 0x120c08, fog: false })); group.add(wick);
  const fm = glow(), q = uv().sub(vec2(0.5, 0)).toVar(), sway = noise(vec2(F.uTime.mul(0.21), 0.3)).b.sub(0.5).mul(0.5), xx = q.x.sub(sway.mul(q.y.mul(q.y))).toVar(), wide = q.y.mul(3.4).clamp().sqrt().mul(q.y.oneMinus().max(0).pow(0.9)).mul(0.36), body = smoothstep(wide, wide.mul(0.25), abs(xx)).mul(smoothstep(0.02, 0.14, q.y)), halo = exp(length(vec2(q.x, q.y.sub(0.36))).mul(-9)).mul(smoothstep(0.5, 0.28, length(vec2(q.x, q.y.sub(0.5)))));
  fm.colorNode = mix(vec3(3.4, 1.35, 0.26), vec3(5.0, 3.3, 1.35), smoothstep(0.65, 0.15, q.y)).mul(body).mul(uFlame).add(vec3(1.0, 0.42, 0.10).mul(halo).mul(0.55).mul(uFlame)); fm.colorNode = fm.colorNode.sub(vec3(1.6, 1.0, 0.1).mul(body).mul(smoothstep(0.16, 0.04, q.y))).max(0);
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.085).translate(0, 0.0425, 0), fm); flame.position.y = 0.200; flame.renderOrder = 8; group.add(flame); group.position.set(at.x, y0, at.z); group.name = 'candle'; flame.userData.noMirror = true; return { group, flame };
}

// ---- drips ---------------------------------------------------------------------------------------------
// Water comes off the same few stones for ever. Each has its own beat; the drop
// falls as fast as a drop falls, and where it lands the pool rings.
function drips(tips, heard) {
  const r = rng(12), from = tips.filter(p => Math.hypot(p.x, p.z) < 13).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 9).map((p, i) => ({ p, every: 5.5 + r() * 9 + i, t: r() * 9, y: null, v: 0 })), g = new THREE.SphereGeometry(0.0085, 7, 6); g.scale(1, 2.6, 1);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = C.sky.mul(0.010).add(C.pool.mul(0.10)).add(C.worms.mul(0.6)).add(vec3(0.004)); const mesh = new THREE.InstancedMesh(g, m, from.length); mesh.frustumCulled = false; mesh.name = 'drips'; mesh.userData.noMirror = true; const M = new THREE.Matrix4(), far = new THREE.Matrix4().makeTranslation(0, -50, 0); let fell = 0;
  return { mesh, from, get fell() { return fell; }, update(dt) { from.forEach((d, i) => { d.t += dt; if (d.y === null && d.t > d.every) { d.y = d.p.y; d.v = 0; d.t = 0; } if (d.y !== null) { d.v += 9.8 * dt; d.y -= d.v * dt; if (d.y <= WATER) { d.y = null; fell++; F.ring(d.p.x, d.p.z, 0.8 + 0.3 * r()); heard(d.p.x, d.p.z, i); } } mesh.setMatrixAt(i, d.y === null ? far : M.makeTranslation(d.p.x, d.y, d.p.z)); }); mesh.instanceMatrix.needsUpdate = true; } };
}

export async function create({ scene, camera, tips, heard }) {
  const beam = shaft(), motes = dust(Math.round(420 * TIER.density)), sky = worms(Math.round(3600 * TIER.density)), green = growth(), light = candle(), wet = drips(tips(), heard), eye = new THREE.Vector3();
  // the sky you see through the hole
  const sm = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), sp = positionWorld.xz.div(9).add(F.uTime.mul(0.0015)); sm.colorNode = mix(C.out, C.out.mul(0.35).add(C.beam.mul(0.55)), smoothstep(0.42, 0.72, noise(sp).r.mul(0.7).add(noise(sp.mul(2.7)).g.mul(0.3)))); const lid = new THREE.Mesh(new THREE.CircleGeometry(9, 24).rotateX(Math.PI / 2).translate(F.HOLE.x + F.SUN.x * 6, F.HOLE.y + 6, F.HOLE.z + F.SUN.z * 6), sm); lid.name = 'sky';
  scene.add(lid, beam.group, motes, sky.mesh, sky.lines, green, light.group, wet.mesh);
  return { wet, worms: sky.n, light, beam,
    update(dt, t) {
      wet.update(dt); camera.getWorldPosition(eye); const inn = beam.inside(eye); beam.group.children[0].visible = !inn; beam.group.children[1].visible = inn;
      light.flame.rotation.y = Math.atan2(eye.x - F.LAMP.x, eye.z - F.LAMP.z); uFlame.value = 1 + (0.05 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 3.1 + 1.7) + 0.035 * Math.sin(t * 13.7)) * F.uWind.value; } };
}
