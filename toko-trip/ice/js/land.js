// THE LAKE AND ITS SHORE. Black ice, clear for as deep as light goes: cracks that
// stand in it like sheets of glass, breath from the bottom caught in white coins, and
// the wind's snow lying over it in long patches. Round it the land, and the trees.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, S, lightAt, air, noise, mirrorAt, PROFILE, uFlame } from './light.js?v=1';
import { tile } from '../../cove/js/shade.js?v=5';
const { attribute, varying, positionWorld, positionLocal, cameraPosition, instanceIndex, normalWorld, texture, vec2, vec3, vec4, float, mix, smoothstep, max, min, abs, dot, normalize, length, exp, sin, fract, floor, fwidth, reflect, Fn, If } = THREE.TSL;
const { rng, smooth, n3, TIER, HOLE } = F, q = TIER.density < 1;

// how the ice broke: r the great cracks, g the small ones, b the bubbles, a their size
function broken() {
  const N = 512, d = new Uint8Array(N * N * 4), cells = (K, seed) => { const r = rng(seed), P = Array.from({ length: K * K }, () => [r(), r()]); return (u, v) => { const x = u * K, y = v * K, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, A = null, B = null; for (let m = -2; m <= 2; m++) for (let n = -2; n <= 2; n++) { const p = P[((j + n + K) % K) * K + (i + m + K) % K], X = i + m + p[0] - x, Y = j + n + p[1] - y, D = X * X + Y * Y; if (D < a) { b = a; B = A; a = D; A = [X, Y]; } else if (D < b) { b = D; B = [X, Y]; } } const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; return (dx * (A[0] + B[0]) + dy * (A[1] + B[1])) / (2 * l); }; };
  const big = cells(5, 31), small = cells(14, 77), W = (u, v, s) => (n3(u * 8, 0, v * 8, s) - 0.5) * 0.05, wrapd = (u, v, s) => { const a = smooth(0, 0.12, u), b = smooth(0, 0.12, v); return W(u, v, s) * a * smooth(1, 0.88, u) * b * smooth(1, 0.88, v); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, a = u + wrapd(u, v, 3), b = v + wrapd(u, v, 4), i = (y * N + x) * 4; d[i] = 255 * Math.min(1, big(a, b) * 3.2); d[i + 1] = 255 * Math.min(1, small(a, b) * 3.2); }
  const r = rng(5); for (let k = 0; k < 420; k++) { const herd = k % 6 ? 1 : 0, cx = k % 6 ? broken.x + (r() - 0.5) * 60 : (broken.x = r() * N), cy = k % 6 ? broken.y + (r() - 0.5) * 60 : (broken.y = r() * N), R = 2 + 10 * r() * r() * (herd ? 0.8 : 1.3); for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const x = ((cx + i | 0) + N) % N, y = ((cy + j | 0) + N) % N, e = (Math.hypot(i, j) / R) * (1 + 0.16 * Math.sin(Math.atan2(j, i) * 3 + k)); if (e < 1.05) { const n = (y * N + x) * 4; d[n + 2] = Math.max(d[n + 2], 255 * smooth(1.05, 0.72, e) * (0.62 + 0.38 * e * e)); } } }
  return tile(d, N, 8);
}

function iceMaterial(B, close) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: close, depthWrite: true }), t = F.uTime;
  if (close) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true; }
  const all = Fn(() => {
    const P = positionWorld.toVar(), p = P.xz.toVar(), to = cameraPosition.sub(P), dist = length(to).toVar(), V = to.div(dist).toVar(), px = max(length(fwidth(p)), 0.0005).toVar(), side = V.xz.div(max(V.y, 0.10).mul(V.y).add(0.60)).toVar();
    // the hole somebody keeps open
    const hx = abs(p.x.sub(HOLE.x)).sub(HOLE.w), hz = abs(p.y.sub(HOLE.z)).sub(HOLE.d), rag = noise(p.mul(0.9)).r.sub(0.5).mul(0.10), hole = max(hx, hz).add(rag).toVar(), wet = smoothstep(0.012, -0.012, hole).toVar();
    // snow the wind has left: long patches, sharp to windward, thin at the tail
    const w = vec2(p.x.mul(F.WIND.x).add(p.y.mul(F.WIND.z)), p.x.mul(F.WIND.z).sub(p.y.mul(F.WIND.x))).toVar(), n1 = noise(vec2(w.x.div(46), w.y.div(15)).add(0.17)).toVar(), n2 = noise(vec2(w.x.div(9), w.y.div(3.1))).toVar(), n3_ = noise(p.div(0.9)).toVar();
    const depth = n1.r.mul(0.62).add(n2.g.mul(0.30)).add(n3_.r.mul(0.08)).add(smoothstep(30, 210, length(p)).mul(0.10)).add(smoothstep(0.9, 0.15, abs(hole.sub(0.42))).mul(0.10)).sub(smoothstep(12, 3, length(p.sub(vec2(-0.3, -3.4)))).mul(0.085)).sub(0.575).toVar();
    // and the snow that is on its way over it now
    const g = F.gustNode(p).toVar(), run = float(0).toVar(); If(g.greaterThan(0.24), () => { const y = w.y.add(noise(vec2(w.x.sub(t.mul(3)).div(47), w.y.div(37))).r.mul(1.3)), a = noise(vec2(w.x.sub(t.mul(8)).div(60), y.div(6))).r, b = noise(vec2(w.x.sub(t.mul(10.5)).div(41), y.div(2.3).add(0.4))).r; run.assign(smoothstep(0.24, 0.85, g).mul(smoothstep(0.44, 0.78, a.mul(0.5).add(b.mul(0.5))))); });
    const snow = max(smoothstep(-0.004, 0.030, depth), run.mul(0.55)).mul(wet.oneMinus()).toVar(), rime = smoothstep(-0.10, 0.0, depth).mul(0.20).toVar();
    // looking down into it
    const deep = float(0).toVar(), coin = float(0).toVar();
    If(dist.lessThan(60), () => {
      const near = smoothstep(60, 22, dist);
      for (const [z, k, wide] of [[0, 1, 0.007], [0.05, 0.34, 0.030], [0.12, 0.26, 0.045], [0.21, 0.20, 0.060], [0.32, 0.14, 0.080]]) { const s = p.sub(side.mul(z)), T = texture(B, s.div(9.5)); const L = float(wide).add(px.mul(0.7)); deep.addAssign(smoothstep(L, 0, T.r.mul(0.594)).mul(float(wide).div(L)).mul(k)); if (z < 0.13) deep.addAssign(smoothstep(L.mul(0.7), 0, texture(B, s.div(5.3).add(0.3)).g.mul(0.118)).mul(float(wide).div(L)).mul(k).mul(0.45)); }
      for (const [z, k] of [[0.07, 0.75], [0.16, 0.42], [0.28, 0.22]]) coin.addAssign(texture(B, p.sub(side.mul(z)).div(4.1).add(z * 3)).b.mul(k).mul(smoothstep(0.35, 0.62, noise(p.div(11).add(z)).g)));
      deep.mulAssign(near.mul(wet.oneMinus())); coin.mulAssign(near.mul(wet.oneMinus()));
    });
    const N = normalize(vec3(n2.b.sub(0.5).mul(0.9).add(n3_.b.sub(0.5).mul(0.35)).mul(snow), 1, n2.a.sub(0.5).mul(0.9).add(n3_.a.sub(0.5).mul(0.35)).mul(snow))).toVar(), E = lightAt(vec3(P.x, 0.02, P.z), N, { wrap: 0.02, open: smoothstep(0, 0.5, length(p.sub(vec2(F.BENCH.x, F.BENCH.z)))).mul(0.4).add(0.6) }).toVar();
    const body = vec3(0.010, 0.034, 0.046).mul(E).add(vec3(0.42, 0.60, 0.68).mul(E).mul(deep.min(1).mul(0.62).add(coin.mul(0.55)).add(rime)).mul(0.62)).toVar(); body.mulAssign(wet.mul(-0.85).add(1));
    const F0 = float(0.035).add(float(1).sub(max(V.y, 0)).pow(5).mul(0.93)).mul(rime.mul(1.6).add(deep.min(1).mul(0.25)).oneMinus().max(0.2)).mul(snow.oneMinus()).toVar();
    // snow is white because of what is above it; toward a low sun it glitters
    const white = vec3(0.80, 0.86, 0.93).mul(E).toVar(), gl = floor(p.div(0.016)), h = fract(sin(dot(gl, vec2(12.9898, 78.233))).mul(43758.5453)); white.addAssign(C.sun.mul(0.7).mul(smoothstep(0.994, 1, fract(h.add(dot(V, vec3(3.1, 1.7, 2.3)))))).mul(smoothstep(3.4, 1.2, dist)));
    white.assign(mix(white, white.mul(0.72).add(C.sky.mul(0.16)), run.mul(smoothstep(0.03, -0.01, depth))));
    const out = mix(body, white, snow).toVar();
    // each lantern laid down in the ice, long toward you
    const R = vec3(V.x.negate(), V.y, V.z.negate()); for (const L of F.LANTERNS) { const c = vec3(L.x, L.y + 0.02, L.z).sub(P).toVar(), c1 = length(c).toVar(), a = c.div(c1).sub(R), b2 = dot(a.xz, a.xz).mul(14).add(a.y.mul(a.y)); out.addAssign(C.lamp.mul(uFlame).mul(exp(b2.mul(-120).div(float(1)))).mul(F0.mul(5).add(0.02)).mul(snow.oneMinus()).mul(exp(c1.mul(-0.12))).mul(0.8)); }
    const sp = max(dot(R, S), 0); out.addAssign(C.sun.mul(sp.pow(260).mul(1.9).add(sp.pow(36).mul(0.10))).mul(F0).mul(snow.oneMinus()));
    if (close) return vec4(out, F0.oneMinus());
    const rough = n2.ba.sub(0.5).mul(0.02), D = normalize(vec3(R.x.add(rough.x), max(R.y, 0.002), R.z.add(rough.y))); out.addAssign(mirrorAt(D, length(p), q ? 2 : 3).mul(F0)); return vec4(air(out, P), 1);
  })();
  m.colorNode = all.rgb; if (close) m.opacityNode = all.a; return m;
}

// ---- the land ------------------------------------------------------------------------------------
function ground() {
  const R = [3.5]; while (R.at(-1) < 1090) R.push(R.at(-1) + Math.max(q ? 0.55 : 0.34, R.at(-1) * (q ? 0.040 : 0.027))); const A = q ? 200 : 320, P = [], I = [], NN = [], n = new THREE.Vector3(), inn = [];
  for (const r of R) for (let j = 0; j < A; j++) { const a = j / A * Math.PI * 2, x = Math.sin(a) * r, z = -Math.cos(a) * r, e = Math.max(0.3, r * 0.012); P.push(x, F.land(x, z), z); n.set(F.land(x - e, z) - F.land(x + e, z), 2 * e, F.land(x, z - e) - F.land(x, z + e)).normalize(); NN.push(n.x, n.y, n.z); inn.push(F.shore(x, z) > -1.6); }
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A, c = a + A, d = b + A; if (!(inn[a] || inn[b] || inn[c] || inn[d])) continue; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setIndex(I);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }); m.colorNode = Fn(() => {
    positionWorld.y.lessThan(-0.55).discard(); const Q = positionWorld.toVar(), p = Q.xz, d = length(Q.sub(cameraPosition)), a = noise(p.div(6.1)).toVar(), b = noise(p.div(1.3)).toVar(), fine = smoothstep(70, 15, d), N = normalize(varying(attribute('normal', 'vec3')).add(vec3(a.b.sub(0.5), 0, a.a.sub(0.5)).mul(0.65)).add(vec3(b.b.sub(0.5), 0, b.a.sub(0.5)).mul(fine).mul(0.30))).toVar();
    // the woods, once they are too far off to be trees
    const far = smoothstep(170, 330, d).mul(smoothstep(0.40, 0.56, noise(p.div(vec2(150, 90))).r.add(noise(p.div(23)).g.mul(0.35)).sub(Q.y.mul(0.0062)))).mul(0.72), foot = smoothstep(0.0, 0.30, Q.y).mul(0.3).add(0.7);
    return air(mix(vec3(0.80, 0.86, 0.93), vec3(0.15, 0.19, 0.20), far).mul(foot).mul(lightAt(Q, N, { wrap: 0.12, vis: float(0.92) })), Q); })();
  const o = new THREE.Mesh(g, m); o.name = 'the land'; o.frustumCulled = false; return o;
}

// ---- spruces under their snow ------------------------------------------------------------------
// Skirt under skirt, each one weighed down: white on top, and dark where you see up under it.
function spruce(skirts, sides, seed) {
  const r = rng(seed), P = [], K = [], I = [], lump = (a, k, f) => n3(Math.cos(a) * f + k * 3.1, k * 0.7, Math.sin(a) * f, seed) * 2 - 1;
  const row = (y, rad, snow, k, sag = 0) => { for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2 + k * 0.37, l = 1 + 0.42 * lump(a, k, 1.9), x = Math.cos(a) * rad * l; P.push(x, y + sag * lump(a, k + 40, 2.6) - sag * 0.6 * (l - 1), Math.sin(a) * rad * l); K.push(snow); } };
  let k = 0; for (let i = 0; i < skirts; i++) { const f = i / skirts, y = 0.045 + 0.90 * Math.pow(f, 0.94) + (r() - 0.5) * 0.35 / skirts, h = 0.95 / skirts, R = 0.135 * Math.pow(1 - f, 0.72) * (0.74 + 0.52 * r()) + 0.014; row(y + 0.012, R * 0.66, 0.05, k++); row(y - h * 0.16, R * 0.98, 0.34, k++, h * 0.42); row(y + h * 0.16, R, 0.95, k++, h * 0.42); row(y + h * 0.62, R * 0.80, 1, k++, h * 0.2); } row(1, 0.006, 1, k++);
  for (let i = 0; i < k - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; I.push(a, a + sides, b, b, a + sides, b + sides); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aSnow', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function trees() {
  const r = rng(404), T = []; let guard = 0; const near = q ? 60 : 110, far = q ? 480 : 1050, S0 = F.SAUNA;
  while (T.length < near + far && guard++ < 60000) { const close = T.length < near, a = r() * Math.PI * 2, d = close ? 9 + 38 * r() : 55 + 250 * Math.pow(r(), 0.8), x = Math.sin(a) * d, z = -Math.cos(a) * d, s = F.shore(x, z); if (s < (close ? 1.8 : 1.2) || s > 120 || n3(x / 24, 0, z / 24, 9) < 0.40 + s * 0.0007 || Math.hypot(x - S0.x - 1.6, z - S0.z - 1.4) < 4.6) continue; const y = F.land(x, z); if (y > 52 || T.some(o => close && Math.hypot(o.x - x, o.z - z) < 1.9)) continue; T.push({ x, y: y - 0.12, z, h: (3.6 + 6.6 * r()) * (close ? 0.80 : 1.1 + 0.3 * r()), t: r() * 6.28, w: 0.85 + 0.55 * r() }); }
  const make = (list, g, name) => { const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), sn = varying(attribute('aSnow', 'float'));
    m.colorNode = Fn(() => { const Q = positionWorld.toVar(), N = normalize(normalWorld).toVar(), n = noise(vec2(Q.x.add(Q.z.mul(0.7)), Q.y.mul(1.3)).div(0.62)), k = smoothstep(0.30, 0.62, sn.add(N.y.mul(0.28)).add(n.r.sub(0.5).mul(1.35)).add(0.06)).toVar(); return air(mix(vec3(0.030, 0.050, 0.036), vec3(0.80, 0.86, 0.93), k).mul(lightAt(Q, N, { wrap: 0.25, thin: 0.16, open: mix(float(0.45), float(1), sn), lamps: name === 'spruces' })), Q); })();
    const o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), e = new THREE.Euler(), qq = new THREE.Quaternion(); list.forEach((v, i) => o.setMatrixAt(i, M.compose(new THREE.Vector3(v.x, v.y, v.z), qq.setFromEuler(e.set(0, v.t, 0)), new THREE.Vector3(v.h * v.w, v.h, v.h * v.w)))); o.name = name; o.frustumCulled = false; return o; };
  return { list: T, near: make(T.slice(0, near), spruce(q ? 9 : 12, q ? 9 : 12, 3), 'spruces'), far: make(T.slice(near), spruce(5, 6, 8), 'far spruces') };
}
// the shore as a line round the seat, for the ice to give back
function profile(T) {
  const D = PROFILE.image.data, n = 1024; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); let top = 0, at = 400; for (let r = 5; r < 900; r *= 1.05) if (F.shore(x * r, z * r) > 0) { const k = F.land(x * r, z * r) / r; if (k > top) { top = k; at = r; } }   // how far off the tallest thing is, not the nearest
      D.set([top, at, 0.10 + 0.6 * smooth(80, 330, at), 1], i * 4); }
  for (const t of T) { const d = Math.hypot(t.x, t.z), w = t.h * 0.15 * t.w / d, a = Math.atan2(t.x, t.z), c = a / (Math.PI * 2) * n, k = w / (Math.PI * 2) * n; for (let i = Math.floor(c - k); i <= c + k; i++) { const j = ((i % n) + n) % n * 4, u = 1 - Math.abs((i + 0.5 - c) / Math.max(k, 0.6)); const top = (t.y + t.h * Math.min(1, u * 1.1)) / d; if (u > 0 && top > D[j]) { D[j] = top; D[j + 1] = d; D[j + 2] = 0.10 + 0.6 * smooth(80, 330, d); } } }
  PROFILE.needsUpdate = true;
}
export async function create({ scene }) {
  const B = broken(), T = trees(), CLOSE = 17, OFF = [0.37, 0, 0.23],       // off centre: a corner straight under the eye has no depth to divide by
    a = new THREE.Mesh(new THREE.RingGeometry(0.02, CLOSE, 64, 7).rotateX(-Math.PI / 2).translate(...OFF), iceMaterial(B, true)), b = new THREE.Mesh(new THREE.RingGeometry(CLOSE, 420, 64, 5).rotateX(-Math.PI / 2).translate(...OFF), iceMaterial(B, false)), g = ground();
  profile(T.list); a.name = 'the ice'; b.name = 'the far ice'; a.renderOrder = 1; a.frustumCulled = b.frustumCulled = false; scene.add(g, T.near, T.far, b, a);
  return { ice: a, trees: T.list, mesh: g };
}
