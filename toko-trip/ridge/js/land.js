// THE MOUNTAINS, AND THE CLOUD LYING ON THEM. Both hang on one round net, dense
// by your feet and wide far off, so the edge where cloud meets rock is known
// exactly at every knot of it and can be soft without asking the depth buffer.
import * as THREE from 'three';
import * as F from './field.js?v=8';
import { C, S, S2, M, lightAt, air, hazeAt, noise } from './light.js?v=8';
import { CLIFF, TURF } from './stone.js?v=8';
import { slopes, tile } from '../../cove/js/shade.js?v=5';
const { smooth, lerp, rng, TIER, SEA } = F;
const { attribute, varying, texture, vertexColor, positionGeometry, positionWorld, normalWorldGeometry, cameraPosition, vec2, vec3, float, mix, smoothstep, max, min, abs, dot, normalize, length, exp, sin, Fn } = THREE.TSL;

// ---- the net, and what is baked into its knots ------------------------------------------------
function survey() {
  const A = TIER.round, R = TIER.out, r0 = 1.1, n = A * R, X = new Float32Array(n), Z = new Float32Array(n), H = new Float32Array(n), rad = Array.from({ length: R }, (_, j) => r0 * Math.pow(F.REACH / r0, j / (R - 1)));
  for (let j = 0, k = 0; j < R; j++) for (let i = 0; i < A; i++, k++) { const a = (i + (j & 1) * 0.5) / A * Math.PI * 2; X[k] = Math.sin(a) * rad[j]; Z[k] = -Math.cos(a) * rad[j]; H[k] = F.land(X[k], Z[k]); }
  // heights by place, for shadows: read back off the net itself
  const at = (x, z) => { const r = Math.hypot(x, z); if (r >= F.REACH * 0.98) return -95; const j = Math.max(0, Math.log(r / r0) / Math.log(F.REACH / r0) * (R - 1)), J = Math.floor(j), t = j - J, a = (Math.atan2(x, -z) / (Math.PI * 2) + 1) * A;
    const row = q => { const u = a - (q & 1) * 0.5, i = Math.floor(u), f = u - i, b = q * A; return H[b + (i + A) % A] * (1 - f) + H[b + (i + 1 + A) % A] * f; }; return row(J) * (1 - t) + row(Math.min(R - 1, J + 1)) * t; };
  const seen = (x, y, z, d, soft) => { let v = 1; for (let k = 5; k < 620; k *= 1.22) { const over = y + d.y * k - at(x + d.x * k, z + d.z * k); v = Math.min(v, 0.5 + over / (k * soft)); if (v <= 0) return 0; } return smooth(0, 1, v); };
  return { A, R, n, X, Z, H, rad, at, seen };
}
// Triangles of the net, but only those somebody could see.
function weave({ A, R }, from, keep) {
  const I = []; for (let j = from; j < R - 1; j++) for (let i = 0; i < A; i++) { const e = (i + 1) % A, a = j * A + i, b = j * A + e, c = a + A, d = b + A, odd = j & 1; for (const [p, q, s] of odd ? [[a, d, b], [a, c, d]] : [[a, c, b], [b, c, d]]) if (keep(p) || keep(q) || keep(s)) I.push(p, s, q); }
  return new THREE.BufferAttribute(new Uint32Array(I), 1);
}

// What stands in the grass keeps the low sun off what is behind it, for six
// times its own height; and it is dark where it touches the ground.
const STAND = [...F.ROCKS.map(q => [q.x, q.r * 0.30, q.z, q.r * 0.78]), ...F.BUSHES.map(q => [q.x, q.r * 0.25, q.z, q.r * 0.78])].map(([x, y, z, r]) => [x, F.land(x, z) + y, z, r]);
function stood(x, y, z) { let s = 1, k = 1; for (const [X, Y, Z, R] of STAND) { const dx = X - x, dy = Y - y, dz = Z - z, d2 = dx * dx + dy * dy + dz * dz, a = dx * F.SUN.x + dy * F.SUN.y + dz * F.SUN.z; if (d2 < R * R * 5) k = Math.min(k, 0.45 + 0.55 * smooth(0.85, 1.7, Math.sqrt(d2) / R)); if (a < 0 || a > 24) continue; const off = Math.sqrt(Math.max(0, d2 - a * a)), soft = 0.05 + a * 0.014; s *= 0.16 + 0.84 * smooth(-soft, soft, off - R); } return [Math.max(0.10, s), k]; }

// ---- rock and grass ------------------------------------------------------------------------------
function mountains(net) {
  const { n, X, Z, H, at, seen } = net, P = new Float32Array(n * 3), K = new Float32Array(n * 3);
  const under = i => H[i] < SEA - 16 && F.cloudBase(X[i], Z[i], H[i])[0] > H[i] + 12;
  for (let i = 0; i < n; i++) { P.set([X[i], H[i], Z[i]], i * 3); if (under(i)) continue; const r = Math.hypot(X[i], Z[i]), e = 2 + r * 0.03, dip = (at(X[i] + e, Z[i]) + at(X[i] - e, Z[i]) + at(X[i], Z[i] + e) + at(X[i], Z[i] - e)) / 4 - H[i];
    const [sh, kiss] = r < 36 ? stood(X[i], H[i], Z[i]) : [1, 1]; K.set([seen(X[i], H[i] + 0.4 + r * 0.004, Z[i], F.SUN, 0.05) * sh, Math.max(0.25, Math.min(1, 0.92 - dip / e * 0.9)) * kiss, seen(X[i], H[i] + 0.4 + r * 0.004, Z[i], F.MOON, 0.08)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(weave(net, 0, i => !under(i))); g.computeVertexNormals();
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }), Q = positionWorld, N0 = normalWorldGeometry, k = vertexColor(), far = length(Q.sub(cameraPosition)).toVar();
  const w = abs(N0).pow(4), ws = w.x.add(w.y).add(w.z), look = s => noise(Q.zy.div(s)).mul(w.x).add(noise(Q.xz.div(s)).mul(w.y)).add(noise(Q.xy.div(s)).mul(w.z)).div(ws), a = look(46).toVar(), b = noise(Q.xz.add(Q.y.mul(0.37)).div(9.5)).toVar();
  // cliff, on its two upright sides, at the size of a face and the size of a ledge; turf on top, at the size of a hand and of a room
  const wx = w.x.div(w.x.add(w.z).add(1e-5)).toVar(), K1 = CLIFF(), K2 = TURF(), wobble = a.ba.sub(0.5).mul(0.05), side = (s, soft) => { const p = texture(K1, Q.zy.div(s).add(wobble)).bias(soft), q = texture(K1, vec2(Q.x, Q.y).div(s).add(0.37).add(wobble)).bias(soft); return [p.x.mul(wx).add(q.x.mul(wx.oneMinus())), p.y.mul(wx).add(q.y.mul(wx.oneMinus())), vec3(q.z.mul(wx.oneMinus()).add(wx.mul(0.5)), p.w.mul(wx).add(q.w.mul(wx.oneMinus())), p.z.mul(wx).add(wx.oneMinus().mul(0.5))).sub(0.5)].map(v => v.toVar()); };
  const [h1, g1, t1] = side(58, 0), [h2, g2, t2] = side(11.5, 0.6), fine = smoothstep(420, 90, far), t = texture(K2, Q.xz.div(1.7)).bias(0.7).toVar(), near = smoothstep(13, 2.5, far).toVar(), tw = texture(K2, Q.xz.div(9.1).add(0.31)).bias(0.6).toVar();
  const up = smoothstep(0.58, 0.76, N0.y.add(b.r.sub(0.5).mul(0.30)).add(h1.sub(0.5).mul(0.42)).add(h2.sub(0.5).mul(0.20))).toVar();          // grass keeps to the ledges
  const tilt = mix(t1.mul(3.0).add(t2.mul(fine).mul(2.2)), vec3(t.z.sub(0.5), 0, t.w.sub(0.5)).mul(near).mul(1.1).add(vec3(tw.z.sub(0.5), 0, tw.w.sub(0.5)).mul(0.35)).add(vec3(a.b.sub(0.5), 0, a.a.sub(0.5)).mul(0.5)), up).toVar(), N = normalize(N0.add(tilt.sub(N0.mul(dot(tilt, N0)))));
  const run = noise(vec2(Q.x.add(Q.z).div(13), Q.y.div(74).add(a.r.mul(0.3)))).toVar(), cav = g1.mul(0.75).add(g2.mul(0.75)).sub(0.02).clamp(0.22, 1.15);                                                     // and the stains, the way water goes
  let stone = mix(vec3(0.130, 0.112, 0.106), vec3(0.330, 0.288, 0.252), h1.mul(0.55).add(h2.mul(0.45)).add(a.r.mul(0.5)).sub(0.28).clamp()); stone = mix(stone, vec3(0.300, 0.180, 0.105), smoothstep(0.52, 0.80, run.r).mul(0.42)); stone = mix(stone, vec3(0.070, 0.066, 0.070), smoothstep(0.52, 0.82, run.g).mul(0.50)).mul(cav);
  const straw = b.g.mul(0.9).add(a.g.mul(0.5)).add(t.x.sub(0.4).mul(near).mul(0.8)).sub(0.32).clamp(), turf = mix(vec3(0.088, 0.108, 0.030), vec3(0.330, 0.245, 0.098), straw).mul(mix(tw.x.mul(0.7).add(0.66), t.x.mul(1.2).add(0.68).mul(t.y.mul(0.6).add(0.60)).mul(tw.x.mul(0.6).add(0.70)), near)), wood = mix(vec3(0.020, 0.036, 0.024), vec3(0.045, 0.062, 0.030), h2);
  const trees = smoothstep(0.52, 0.66, a.g.add(b.r.mul(0.25)).sub(0.10)).mul(smoothstep(14, -12, Q.y)).mul(smoothstep(26, 60, far)).mul(smoothstep(0.42, 0.62, N0.y));         // pines on what is not cliff, further down
  const ground = mix(mix(stone, turf, up), wood.mul(b.a.mul(0.9).add(0.5)), trees);
  m.colorNode = air(ground.mul(lightAt(Q, N, { vis: k.r, moon: k.b, open: k.g, wrap: 0.10 })), Q);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'land'; mesh.frustumCulled = false; return mesh;
}

// ---- the cloud ---------------------------------------------------------------------------------------
// One tile of cauliflower: round heads, small ones on big ones. R height,
// G how open the place is to the sky, B and A the lean.
function heads() {
  const W = 512, h = new Float32Array(W * W), r = rng(404), warp = (() => { const q = rng(8), p = 8, t = Float32Array.from({ length: p * p * 2 }, q); return (x, y, c) => { const X = x * p, Y = y * p, i = Math.floor(X), j = Math.floor(Y), f = smooth(0, 1, X - i), g = smooth(0, 1, Y - j), v = (a, b) => t[((b % p) * p + a % p) * 2 + c]; return lerp(lerp(v(i, j), v(i + 1, j), f), lerp(v(i, j + 1), v(i + 1, j + 1), f), g) - 0.5; }; })();
  const sets = [[6, 0.52], [13, 0.30], [29, 0.13], [61, 0.05]].map(([n, a]) => ({ n, a, p: Float32Array.from({ length: n * n * 3 }, r) }));
  for (let y = 0, k = 0; y < W; y++) for (let x = 0; x < W; x++, k++) { let u = x / W, v = y / W, s = 0; const wx = warp(u, v, 0) * 0.035, wy = warp(u, v, 1) * 0.035; u += wx + 1; v += wy + 1;
    for (const { n, a, p } of sets) { const X = u * n, Y = v * n, i = Math.floor(X), j = Math.floor(Y); let best = 0; for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const q = (((j + b) % n + n) % n * n + ((i + c) % n + n) % n) * 3, dx = i + c + 0.15 + 0.7 * p[q] - X, dy = j + b + 0.15 + 0.7 * p[q + 1] - Y, R = 0.78 + 0.36 * p[q + 2], d = 1 - (dx * dx + dy * dy) / (R * R); if (d > 0) best = Math.max(best, Math.sqrt(d) * (0.55 + 0.45 * p[q + 2])); } s += a * best; }
    h[k] = smooth(0.18, 0.94, s); }
  // how much lower than its surroundings: two passes of a running mean, both ways
  let m = h; const blur = (src, R) => { let a = src; for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(W * W); for (let q = 0; q < W; q++) { let s = 0; const id = t => { t = (t + W) % W; return dx ? q * W + t : t * W + q; }; for (let t = -R; t <= R; t++) s += a[id(t)]; for (let t = 0; t < W; t++) { o[id(t)] = s / (2 * R + 1); s += a[id(t + R + 1)] - a[id(t - R)]; } } a = o; } return a; }; m = blur(h, 22); const m2 = blur(h, 7);
  const d = new Uint8Array(W * W * 4); for (let i = 0; i < W * W; i++) { d[i * 4] = h[i] * 255; d[i * 4 + 1] = 255 * Math.min(1, Math.max(0, 0.56 + (h[i] - m[i]) * 0.95 + (h[i] - m2[i]) * 1.3)); }
  slopes(h, W, 1100, (i, x, y) => { d[i * 4 + 2] = x; d[i * 4 + 3] = y; }); return tile(d, W);
}
export const TOWNS = [[-70, -150, 26, 0.75], [-150, -265, 42, 1], [22, -300, 38, 0.9], [-300, -330, 60, 1], [120, -330, 40, 0.8], [-20, -430, 55, 1], [-290, -20, 40, 0.8], [190, 40, 34, 0.7], [170, -640, 80, 1], [-60, 170, 34, 0.7]];
function cloudSea(net) {
  const { A, R, X, Z, H, seen } = net, from = net.rad.findIndex(r => r > 17), n = A * R, P = new Float32Array(n * 3), K = new Float32Array(n * 4), D = new Float32Array(n * 2);
  for (let i = from * A; i < n; i++) { const [y, f] = F.cloudBase(X[i], Z[i], H[i]); P.set([X[i], y, Z[i]], i * 3); if (H[i] > y + 20) { K[i * 4] = H[i]; continue; }
    let town = 0; for (const [x, z, r, e] of TOWNS) town += e * Math.exp(-((X[i] - x) ** 2 + (Z[i] - z) ** 2) / (r * r)); K.set([H[i], seen(X[i], y + 5, Z[i], F.SUN, 0.085), town, f], i * 4); D.set([seen(X[i], y + 5, Z[i], F.MOON, 0.12), 0], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aSea', new THREE.BufferAttribute(K, 4)); g.setAttribute('aMoon', new THREE.BufferAttribute(D, 2)); g.setIndex(weave(net, from, i => i >= from * A && H[i] < P[i * 3 + 1] + 14));
  const T = heads(), t = F.uTime, k = attribute('aSea', 'vec4'), Wd = vec2(F.WIND.x, F.WIND.z);
  // two sheets of it sliding over each other at two speeds, so it never repeats and never stops
  const uvA = p => p.div(185).sub(Wd.mul(t.mul(0.0085))), uvB = p => vec2(p.x.mul(0.8).sub(p.y.mul(0.6)), p.x.mul(0.6).add(p.y.mul(0.8))).div(66).sub(vec2(0.017, 0.012).mul(t)), uvC = p => p.div(23).sub(Wd.mul(t.mul(0.045)));
  const g0 = positionGeometry, calm = k.w.mul(-0.75).add(1), lift = texture(T, uvA(g0.xz)).level(1).r.mul(17).add(texture(T, uvB(g0.xz)).level(1).r.mul(6)).sub(11).mul(calm), slow = sin(g0.x.mul(0.013).add(t.mul(0.05))).mul(sin(g0.z.mul(0.017).sub(t.mul(0.037)))).mul(2.2);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: true, fog: false }); m.positionNode = g0.add(vec3(0, lift.add(slow.mul(calm)), 0));
  const Q = positionWorld, p = Q.xz, kk = varying(k), mo = varying(attribute('aMoon', 'vec2')).x;
  const parts = Fn(() => {
    const V = normalize(cameraPosition.sub(Q)).toVar(), far = length(cameraPosition.sub(Q)).toVar(), a = texture(T, uvA(p)).bias(1.6).toVar(), b = texture(T, uvB(p)).bias(1.2).toVar(), c = texture(T, uvC(p)).bias(0.8).toVar(), fine = smoothstep(420, 60, far).toVar();
    // the lean of B is in B's own turned frame; turn it back
    const lb = b.ba.sub(0.5), lean = a.ba.sub(0.5).mul(1.6).add(vec2(lb.x.mul(0.8).add(lb.y.mul(0.6)), lb.y.mul(0.8).sub(lb.x.mul(0.6))).mul(1.7)).add(c.ba.sub(0.5).mul(0.45).mul(fine)).mul(calm.oneMinus().mul(-0.4).add(1));
    // the pour: long threads of it, coming down the rock
    const st = vec2(p.x.sub(F.GAP.x).mul(F.GAP.ax).add(p.y.sub(F.GAP.z).mul(F.GAP.az)), Q.y), run = noise(vec2(st.x.div(16), st.y.div(52).add(t.mul(0.040)))).toVar(), run2 = noise(vec2(st.x.div(7).add(0.3), st.y.div(30).add(t.mul(0.066)))), thread = run.r.mul(0.6).add(run2.g.mul(0.4));
    const N = normalize(vec3(lean.x, 0.62, lean.y).add(vec3(run.b.sub(0.5), 0, run.b.sub(0.5)).mul(kk.w).mul(1.2))), open = mix(a.g.mul(0.52).add(b.g.mul(0.34)).add(c.g.mul(0.14)), thread, kk.w.mul(0.7)).toVar();
    // light goes some way into cloud, so it wraps far round; and thin edges between you and the sun burn
    const s = mix(dot(N, S), dot(N, S2), F.NOON.u), into = smoothstep(-0.42, 0.75, s.add(open.sub(0.5).mul(0.9))), ahead = max(dot(V.negate(), S), 0).toVar(), rim = float(1).sub(max(dot(N, V), 0)).pow(2.2).mul(smoothstep(0.35, 0.8, open));
    const day = C.shade.mul(open.mul(1.55).add(0.10)).add(C.lit.mul(into.mul(0.64).add(0.04)).mul(kk.y)).add(C.glow.mul(rim).mul(ahead.pow(5)).mul(kk.y).mul(0.62));
    const mn = smoothstep(-0.35, 0.9, dot(N, M).add(open.sub(0.5).mul(0.8))).mul(mo), nightly = C.moon.mul(mn.mul(0.62).add(rim.mul(max(dot(V.negate(), M), 0).pow(4)).mul(1.1)));
    // towns: the glow comes through where it is thin, and the hollows hold it
    const lamp = kk.z.mul(open.oneMinus().mul(1.5).add(0.30)).mul(a.r.oneMinus().mul(0.8).add(0.55)), speck = smoothstep(0.72, 0.90, c.g.mul(0.5).add(b.r.oneMinus().mul(0.62))).mul(smoothstep(0.25, 0.9, kk.z));
    const col = day.add(nightly).add(C.town.mul(lamp.mul(0.50).add(speck.mul(0.9))));
    const thick = Q.y.sub(kk.x), alpha = smoothstep(0.2, 6.5, thick.add(open.sub(0.5).mul(5)).sub(kk.w.mul(thread.oneMinus().mul(3.4)))).mul(smoothstep(16, 24, length(p)));
    return THREE.TSL.vec4(air(col, Q), alpha);
  })();
  m.colorNode = parts.rgb; m.opacityNode = parts.a; m.alphaTest = 0.012;
  const mesh = new THREE.Mesh(g, m); mesh.name = 'cloud'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.tex = T; return mesh;
}

// ---- wisps ---------------------------------------------------------------------------------------------
// Loose mist where the cloud touches rock: soft cards, only at the shore of it.
function wisps(net) {
  const r = rng(71), L = []; let guard = 0; while (L.length < Math.round(54 * TIER.density + 10) && guard++ < 9000) { const pour = L.length % 4 === 0, a = -1.9 + 3.8 * r(), d = pour ? 0 : 34 + 210 * r() * r(); let x = Math.sin(a) * d, z = -Math.cos(a) * d; if (pour) { const s = (r() - 0.5) * 46, q = -3 - 26 * r(); x = F.GAP.x + F.GAP.ax * s + F.GAP.az * q; z = F.GAP.z + F.GAP.az * s - F.GAP.ax * q; } const h = net.at(x, z), y = F.cloudBase(x, z, h)[0]; if (Math.abs(h - y) > (pour ? 30 : 5)) continue; const s = (pour ? 11 : 9 + d * 0.055) * (0.7 + 0.8 * r()); L.push([x, Math.max(h, y) + s * 0.12, z, s, r()]); }
  const at = [], bit = [], idx = []; L.forEach((p, i) => { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(p[0], p[1], p[2]); bit.push(u, v, p[4], p[3]); } const k = i * 4; idx.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), b = attribute('aBit', 'vec4'), t = F.uTime, life = t.mul(b.z.mul(0.018).add(0.022)).add(b.z.mul(17)).fract().toVar(), P = positionGeometry.add(vec3(F.WIND.x, 0.10, F.WIND.z).mul(life.sub(0.5)).mul(b.w).mul(2.2));
  const to = normalize(cameraPosition.sub(P)), rt = normalize(vec3(to.z, 0, to.x.negate())); m.positionNode = P.add(rt.mul(b.x).mul(b.w)).add(vec3(0, 1, 0).mul(b.y).mul(b.w).mul(0.42));
  const f = varying(b), l = varying(life), q = f.xy, body = noise(q.mul(vec2(0.16, 0.09)).add(f.z.mul(7)).add(vec2(t.mul(0.006), 0))).r.mul(0.6).add(noise(q.mul(vec2(0.42, 0.22)).add(f.z.mul(3)).sub(vec2(t.mul(0.012), 0))).g.mul(0.4)), soft = smoothstep(1, 0.1, length(q));
  m.opacityNode = smoothstep(0.34, 0.80, body.mul(soft.mul(0.6).add(0.4))).mul(soft).mul(sin(l.mul(Math.PI))).mul(0.62);
  const Q = positionWorld; m.colorNode = air(C.shade.mul(1.15).add(C.lit.mul(0.26).mul(q.y.mul(0.4).add(0.6))).add(C.glow.mul(max(dot(normalize(Q.sub(cameraPosition)), S), 0).pow(6)).mul(0.22)).add(C.moon.mul(0.30)), Q);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'wisps'; mesh.frustumCulled = false; mesh.renderOrder = 4; return mesh;
}

export async function create({ scene }) {
  const net = survey(); await 0; const rock = mountains(net), sea = cloudSea(net), mist = wisps(net); scene.add(rock, sea, mist);
  return { rock, sea, mist, net };
}
