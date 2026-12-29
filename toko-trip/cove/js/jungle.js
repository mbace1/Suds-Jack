// THE JUNGLE BEHIND THE CHAIR. Big soft leaves in front, tall trees behind
// them, and a hill of crowns that shuts the view, so that the beach has a back
// to it. Near things are real leaves; anything over your head is leaf cards.
//
// It asks the page two things and decides nothing about the ground itself:
// groundHeight(x, z), and jungleAt(x, z), 0 on the sand and 1 under the trees.
// Everything is merged by strips of ground, so looking out to sea draws none.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import { C, U, rng, lerp, smooth, noise, CoveMaterial } from './shade.js?v=5';
import { strip, breeze } from './plants.js?v=6';
import { kind } from './solid.js?v=6';
const { attribute, vertexColor, positionLocal, positionWorld, cameraPosition, uv, vec3, vec4, float, texture, output, mix, smoothstep, exp, max, sin, abs, cross, normalize, dFdx, dFdy, Fn } = THREE.TSL;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
const dirOf = a => V(Math.sin(a), 0, Math.cos(a));

// ---- one leaf ------------------------------------------------------------------
// A midrib that rises and falls over, with a blade folded along it. `tears` is
// for the big ones: the wind splits a banana leaf between its veins.
function leaf(s, r, root, a, { len, wide, pitch, fall, stalk = 0.25, n = 7, col, tip, rib, tears = 0, ph = 0, stiff = 1, tail = 0.8, fold = 0.35 }) {
  const dir = dirOf(a), side = V(dir.z, 0, -dir.x), roll = (r() - 0.5) * 0.7; side.applyAxisAngle(dir, roll);
  const pts = [], tan = [], p = root.clone(); let e = pitch; const m = n + 2, st = len / m;
  for (let i = 0; i <= m; i++) { pts.push(p.clone()); tan.push(dir.clone().multiplyScalar(Math.cos(e)).setY(Math.sin(e))); p.addScaledVector(tan[i], st); e -= fall / m * (0.4 + 1.2 * i / m); }
  const at = t => { const q = Math.min(0.9999, Math.max(0, t)) * m, i = Math.floor(q); return pts[i].clone().lerp(pts[i + 1], q - i); }, tn = t => tan[Math.min(m, Math.round(t * m))];
  const bend = t => t * t * len * 0.45 / stiff, c = new THREE.Color(), w0 = Math.max(0.008, wide * 0.05);
  // the stalk and the rib, one long thin wedge
  { const N = V().crossVectors(tn(0.2), side).normalize(); let l = null; for (let i = 0; i <= 4; i++) { const t = i / 4 * 0.94, q = at(t), w = lerp(w0, 0.003, t), k = [s.v(q.clone().addScaledVector(side, -w), N, rib, bend(t), ph), s.v(q.clone().addScaledVector(side, w), N, rib, bend(t), ph)]; if (l) { s.tri(l[0], k[0], l[1]); s.tri(l[1], k[0], k[1]); } l = k; } }
  const width = v => wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.07 + 0.93 * v)), 0.62) * lerp(1, tail, v);
  for (const sg of [-1, 1]) { let l = null;
    for (let i = 0; i <= n; i++) { const v = i / n, t = stalk + (1 - stalk) * v, q = at(t), T = tn(t), N = V().crossVectors(T, side).normalize(); if (N.y < 0) N.negate();
      const w = width(v), out = side.clone().multiplyScalar(sg).addScaledVector(N, fold - 0.25 * v), droop = w * w * 0.22 / Math.max(wide, 0.1) * (0.5 + r());
      c.copy(col).lerp(tip, 0.15 + 0.55 * v * v + 0.2 * r()); const Nn = N.clone().addScaledVector(side, -sg * fold * 0.9).normalize(), b = bend(t);
      const mid = s.v(q, Nn, c.clone().lerp(rib, 0.35), b, ph), edge = q.clone().addScaledVector(out, w); edge.y -= droop;
      const torn = tears && i > 0 && i < n && r() < tears, k = [mid, s.v(edge.clone().addScaledVector(T, torn ? -st * 0.45 : 0).setY(edge.y - (torn ? 0.05 : 0)), Nn, c, b + w * 0.7, ph + v * 2 + sg)];
      if (l) { s.tri(l[0], k[0], l[1]); s.tri(l[1], k[0], k[1]); }
      l = torn ? [mid, s.v(edge.clone().addScaledVector(T, st * 0.35), Nn, c, b + w * 0.9, ph + v * 2 + sg + 1)] : k; } }
}
const G = { banana: [rgb(0.070, 0.165, 0.026), rgb(0.185, 0.270, 0.050), rgb(0.250, 0.310, 0.085)], taro: [rgb(0.032, 0.105, 0.030), rgb(0.075, 0.175, 0.045), rgb(0.150, 0.235, 0.090)],
  fern: [rgb(0.055, 0.140, 0.022), rgb(0.150, 0.235, 0.045), rgb(0.120, 0.110, 0.040)], fan: [rgb(0.045, 0.120, 0.034), rgb(0.135, 0.205, 0.060), rgb(0.150, 0.180, 0.070)], ginger: [rgb(0.036, 0.110, 0.022), rgb(0.090, 0.180, 0.036), rgb(0.110, 0.170, 0.050)] };
const stem = (s, a, b, w, col, bend = 0, ph = 0) => { const T = b.clone().sub(a).normalize(), X = V().crossVectors(T, V(0.3, 0.1, 0.9)).normalize(), Y = V().crossVectors(T, X); let l = null;
  for (const [q, k, d] of [[a, 1, 0], [b, 0.7, bend]]) { const m = [0, 1, 2, 3, 4].map(i => { const f = i / 5 * 6.283, n = X.clone().multiplyScalar(Math.cos(f)).addScaledVector(Y, Math.sin(f)); return s.v(q.clone().addScaledVector(n, w * k), n, col.clone().multiplyScalar(0.75 + 0.25 * Math.sin(i * 2.1)), d, ph); });
    if (l) for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; s.tri(l[i], l[j], m[i]); s.tri(l[j], m[j], m[i]); } l = m; } };

// ---- the plants, each grown round its own root ------------------------------------
const PLANTS = {
  banana(s, r) { const h = 0.8 + 1.5 * r(), n = 7 + Math.floor(r() * 3), top = V((r() - 0.5) * 0.3, h, (r() - 0.5) * 0.3), ph = r() * 6; stem(s, V(), top, 0.10, rgb(0.17, 0.15, 0.055), 0.05, ph);
    for (let i = 0; i < n; i++) { const k = i / n; leaf(s, r, top.clone().add(V(0, -0.12 * k, 0)), i * 2.4 + r() * 0.4, { len: lerp(1.7, 2.5, r()), wide: 0.25 + 0.10 * r(), pitch: lerp(1.35, 0.45, k), fall: lerp(0.8, 1.9, k), stalk: 0.16, n: 8, col: G.banana[0], tip: k > 0.85 && r() < 0.5 ? rgb(0.26, 0.19, 0.06) : G.banana[1], rib: G.banana[2], tears: 0.12 + 0.35 * k, ph, stiff: 1.1 }); } },
  taro(s, r, quest) { const n = 7 + Math.floor(r() * 5), ph = r() * 6, S = 0.75 + 0.5 * r();
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.5, h = S * (0.5 + 0.75 * r()), out = S * (0.25 + 0.4 * r()), d = dirOf(a), top = d.clone().multiplyScalar(out).setY(h), w = S * (0.20 + 0.10 * r()); stem(s, d.clone().multiplyScalar(0.04), top, 0.013, G.taro[2], 0.35, ph + i);
      // a heart, hung from its notch: ribs that catch the light, and a blade that dips between them
      const f = V(d.x, -0.75 - 0.4 * r(), d.z).normalize(), x = V(d.z, 0, -d.x), nn = V().crossVectors(f, x).normalize(); if (nn.y < 0) nn.negate(); const c = G.taro[0].clone().lerp(G.taro[1], r()), pale = c.clone().lerp(G.taro[2], 0.75), q = V(), M = quest ? 16 : 24, wave = r() * 6;
      const heart = g => { const t = Math.abs(g) / Math.PI, w2 = Math.sin(Math.PI * Math.pow(t, 0.80)), len = lerp(2.15, 0.62, Math.pow(t, 0.72)) * (1 - 0.72 * smooth(0.90, 1.0, t)); return [Math.sin(g) * len * (0.78 + 0.34 * w2), Math.cos(g) * len]; };
      const at = (g, k, dip) => { const [u, v] = heart(g), a = Math.abs(u); q.copy(top).addScaledVector(x, u * w * k).addScaledVector(f, v * w * k).addScaledVector(nn, w * (a * k * 0.30 - v * v * k * k * 0.07 - dip + 0.035 * k * Math.sin(g * 5 + wave))); return q; };
      const hub = s.v(top, nn, pale, 0.35, ph + i); let l = null;
      for (let j = 0; j <= M; j++) { const g = (j / M * 2 - 1) * Math.PI, rib = !(j % 2), u = Math.sin(g), n1 = nn.clone().addScaledVector(x, -u * 0.40 + (rib ? 0 : (j % 4 - 2) * 0.12)).normalize(), v = 0.42 + Math.cos(g) * 0.1;
        const k = [s.v(at(g, 0.55, rib ? 0 : 0.045), n1, rib ? pale : c, v, ph + i), s.v(at(g, 1, rib ? 0 : 0.02), n1, rib ? c.clone().lerp(pale, 0.4) : c.clone().lerp(G.taro[1], 0.35), v + 0.06, ph + i)];
        if (l) { s.tri(hub, l[0], k[0]); s.tri(l[0], l[1], k[0]); s.tri(k[0], l[1], k[1]); } l = k; } } },
  fern(s, r, q) { const n = 9 + Math.floor(r() * 4), ph = r() * 6, S = 0.8 + 0.5 * r(), pairs = q ? 11 : 15;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.4, d = dirOf(a), x = V(d.z, 0, -d.x), L = S * (0.75 + 0.5 * r()), e0 = 1.15 - 0.5 * r(), c = G.fern[0].clone().lerp(G.fern[1], r() * 0.8); const at = t => d.clone().multiplyScalar(L * (0.15 * t + 0.75 * t * t)).setY(L * (Math.sin(e0) * t - 0.72 * t * t)), b = t => t * t * L * 0.7;
      let l = null; for (let j = 0; j <= 4; j++) { const t = j / 4, p = at(t), w = 0.006 * (1 - t * 0.7), k = [s.v(p.clone().addScaledVector(x, -w), UP, G.fern[2], b(t), ph), s.v(p.clone().addScaledVector(x, w), UP, G.fern[2], b(t), ph)]; if (l) { s.tri(l[0], k[0], l[1]); s.tri(l[1], k[0], k[1]); } l = k; }
      for (let j = 0; j < pairs; j++) { const t = 0.12 + 0.88 * j / pairs, p = at(t), p2 = at(Math.min(1, t + 0.8 / pairs)), w = L * 0.26 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.22 + 0.76 * t)), 0.9), c1 = c.clone().lerp(G.fern[1], t); for (const sg of [-1, 1]) { const nn = V(-d.x * 0.3, 1, -d.z * 0.3).addScaledVector(x, sg * 0.25).normalize(), tipP = p.clone().lerp(p2, 1.4).addScaledVector(x, sg * w); tipP.y -= w * 0.32; const i0 = s.v(p, nn, c, b(t), ph), i1 = s.v(p2, nn, c, b(t), ph), i2 = s.v(tipP, nn, c1, b(t) + w * 0.4, ph + t * 3); s.tri(i0, i2, i1); } } } },
  fan(s, r) { const n = 7 + Math.floor(r() * 5), ph = r() * 6, S = 0.8 + 0.7 * r();
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.5, d = dirOf(a), x = V(d.z, 0, -d.x), k = r(), top = d.clone().multiplyScalar(S * (0.35 + 0.45 * k)).setY(S * (1.35 - 0.8 * k)); stem(s, V(), top, 0.012, G.fan[2], 0.35, ph + i);
      const f = d.clone().setY(0.35 - 0.9 * k).normalize(), nn = V().crossVectors(f, x).normalize(); if (nn.y < 0) nn.negate(); const R = S * (0.50 + 0.15 * r()), c = G.fan[0].clone().lerp(G.fan[1], r() * 0.6), m = 13, hub = s.v(top, nn, c, 0.35, ph + i);
      for (let j = 0; j < m; j++) { const g = (j / (m - 1) - 0.5) * 4.3, o = f.clone().multiplyScalar(Math.cos(g)).addScaledVector(x, Math.sin(g)), t = V().crossVectors(o, nn).normalize(), e = top.clone().addScaledVector(o, R * (0.85 + 0.15 * Math.cos(g))); e.y -= R * 0.16 * (1 + r() * 0.8); const h = top.clone().addScaledVector(o, R * 0.55), w = R * 0.088; const q = nn.clone().addScaledVector(t, 0.25).normalize(), z = nn.clone().addScaledVector(t, -0.25).normalize(), a1 = s.v(h.clone().addScaledVector(t, w), q, c, 0.5, ph + i), a2 = s.v(h.clone().addScaledVector(t, -w), z, c, 0.5, ph + i), a3 = s.v(e, nn, c.clone().lerp(G.fan[1], 0.7), 0.75, ph + i + j * 0.2); s.tri(hub, a1, a2); s.tri(a1, a3, a2); } } },
  ginger(s, r, quest) { const n = 6 + Math.floor(r() * 4), red = r() < 0.7 ? [rgb(0.62, 0.030, 0.035), rgb(0.85, 0.11, 0.05)] : [rgb(0.80, 0.20, 0.025), rgb(0.90, 0.48, 0.05)];
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = dirOf(a), root = d.clone().multiplyScalar(0.12 + 0.25 * r()), H = 0.9 + 0.8 * r(), top = root.clone().addScaledVector(d, 0.35 * r() + 0.1).setY(H), ph = r() * 6; stem(s, root, top, 0.012, G.ginger[2], 0.35, ph); const m = 7;
      for (let j = 0; j < m; j++) { const t = 0.25 + 0.72 * j / m; leaf(s, r, root.clone().lerp(top, t), a + (j % 2 ? 1.4 : -1.4) + (r() - 0.5) * 0.4, { len: 0.42 + 0.16 * r(), wide: 0.055, pitch: 0.75, fall: 1.1, stalk: 0.06, n: 3, col: G.ginger[0], tip: G.ginger[1], rib: G.ginger[2], ph, tail: 0.6 }); }
      // the flower: stiff keeled beaks, left and right up a zigzag stalk
      if (r() < 0.55) { const a2 = r() * 6.28, X = dirOf(a2), Z = V(X.z, 0, -X.x), nb = quest ? 8 : 10; stem(s, top, top.clone().add(V(0, 0.30, 0)), 0.006, red[0], 0.36, ph);
        for (let j = 0; j < nb; j++) { const t = j / nb, sg = j % 2 ? 1 : -1, c = top.clone().add(V(0, 0.02 + t * 0.27, 0)), L = 0.125 * (1 - 0.62 * t), wd = 0.021 * (1 - 0.5 * t), q0 = red[0].clone().lerp(red[1], t * 0.8), out = X.clone().multiplyScalar(sg);
          const P = (u, y, z) => c.clone().addScaledVector(out, u * L).add(V(0, y * L, 0)).addScaledVector(Z, z * wd), nl = Z.clone().addScaledVector(UP, -0.35).normalize(), nr = Z.clone().negate().addScaledVector(UP, -0.35).normalize();
          const tip = s.v(P(1, 0.62, 0), out, red[1], 0.4, ph); for (const [z, n] of [[1, nl], [-1, nr]]) { const k0 = s.v(P(0, -0.10, 0), n, q0, 0.36, ph), k1 = s.v(P(0.42, 0.02, 0), n, q0, 0.38, ph), u0 = s.v(P(0.02, 0.24, z), n, q0, 0.36, ph), u1 = s.v(P(0.45, 0.36, z), n, red[1], 0.38, ph); s.tri(k0, k1, u0); s.tri(k1, u1, u0); s.tri(k1, tip, u1); } } } }
 },
};

// ---- four sprays of leaves, painted once, for everything overhead ----------------------
// Each is a few twigs going their own ways, so its outline is a ragged one. A
// single round rosette, used for all of them, made every tree a heap of balls.
function spray() {
  const S = 1024, H = S / 2, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(31); g.lineCap = 'round';
  const ink = v => `rgb(${v * 1.02 | 0},${v | 0},${v * 0.84 | 0})`;
  const one = (x, y, a, L, l) => { const w = L * (0.23 + 0.10 * r()), bow = (r() - 0.5) * w * 1.2; g.save(); g.translate(x, y); g.rotate(a);
    for (const sg of [-1, 1]) { g.fillStyle = ink(l * (sg < 0 ? 1.05 : 0.80)); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.18, sg * w * 1.15, L * 0.62, sg * w + bow, L, bow); g.quadraticCurveTo(L * 0.5, bow * 0.4, 0, 0); g.fill(); }
    g.strokeStyle = ink(l * 1.28); g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, bow * 0.4, L * 0.9, bow * 0.85); g.stroke(); g.restore(); };
  for (let c = 0; c < 4; c++) { const cx = (c % 2 + 0.5) * H, cy = ((c >> 1) + 0.5) * H; g.save(); g.beginPath(); g.rect(cx - H / 2 + 5, cy - H / 2 + 5, H - 10, H - 10); g.clip();
    for (let layer = 0; layer < 3; layer++) { const n = 6 + Math.floor(r() * 3); let a = r() * 6.283;
      for (let i = 0; i < n; i++) { a += 6.283 / n * (0.45 + 1.1 * r()); const R = (238 - layer * 50) * (0.62 + 0.38 * r()), steps = 9, off = 40 * r(); let x = cx + Math.cos(a) * off, y = cy + Math.sin(a) * off, b = a; const curl = (r() - 0.5) * 0.24;
        for (let k = 0; k < steps; k++) { const t = k / steps, nx = x + Math.cos(b) * (R - off) / steps, ny = y + Math.sin(b) * (R - off) / steps; g.strokeStyle = `rgb(${66 + layer * 14},${56 + layer * 12},42)`; g.lineWidth = 3.6 * (1 - 0.6 * t); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; b += curl + (r() - 0.5) * 0.22;
          const L = (40 + 20 * r()) * (1 - 0.35 * t), l = 84 + layer * 44 + r() * 54; if (t > 0.12) for (const sg of [-1, 1]) if (r() > 0.10) one(x, y, b + sg * (0.55 + 0.55 * r()), L, l * (sg < 0 ? 1 : 0.9)); if (k === steps - 1) one(x, y, b, L, l * 1.1); } } }
    g.restore(); }
  const d = g.getImageData(0, 0, S, S).data; let m = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; n++; } for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 128) for (let k = 0; k < 3; k++) d[i + k] = m[k] / n;
  const t = new THREE.DataTexture(new Uint8Array(d), S, S, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// A bundle of cards round a point. The light on them is the light on a round
// crown (`heart` is its middle), so a tree has a bright side and a dark one.
function cards() {
  const P = [], N = [], K = [], B = [], Q = [], I = [], a = V(), b = V(), c = V(), o = V(), p = V(), n = V();
  return { put(r, at, R, heart, col, count, ph, far = 0, flat = 0.75) { for (let i = 0; i < count; i++) {
      o.set(r() - 0.5, (r() - 0.5) * flat, r() - 0.5).normalize(); c.copy(at).addScaledVector(o, R * 0.45 * Math.sqrt(r())); a.set(r() - 0.5, (r() - 0.5) * 0.9, r() - 0.5).normalize(); b.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(a).normalize(); n.crossVectors(a, b);
      if (Math.abs(n.y) < 0.25) { b.addScaledVector(UP, 0.3).addScaledVector(a, -0.3 * a.y).normalize(); } const S = R * (0.80 + 0.28 * r()), k0 = P.length / 3, l = 0.72 + 0.5 * r(), cu = r() < 0.5 ? 0 : 0.5, cv = r() < 0.5 ? 0 : 0.5;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.copy(c).addScaledVector(a, u * S).addScaledVector(b, v * S); P.push(p.x, p.y, p.z); n.copy(p).sub(heart).normalize().addScaledVector(UP, 0.35).normalize(); N.push(n.x, n.y, n.z);
        const under = 0.52 + 0.48 * smooth(-0.9, 0.9, (p.y - heart.y) / (R * 1.6) + 0.25); K.push(col.r * l * under, col.g * l * under, col.b * l * under); B.push(far ? 0 : 0.55, ph + i, far); Q.push(cu + u * 0.25 + 0.25, cv + v * 0.25 + 0.25); }
      I.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3); } },
    get size() { return I.length / 3; },
    geo() { const g = new THREE.BufferGeometry(), f = (k, d, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); f('position', P, 3); f('normal', N, 3); f('color', K, 3); f('aBend', B, 3); f('uv', Q, 2); g.setIndex(I); return g; } };
}

// ---- a trunk: straight and pale, standing on its own buttresses ----------------------------
function trunk(foot, H, R, lean, seed) {
  const r = rng(seed), rows = 16, n = 14, P = [], K = [], Q = [], I = [], wings = 4 + Math.floor(r() * 2), a0 = r() * 6, d = dirOf(r() * 6.28);
  for (let j = 0; j <= rows; j++) { const t = Math.pow(j / rows, 1.6), h = t * H, cx = foot.x + d.x * lean * t * t * H, cz = foot.z + d.z * lean * t * t * H, butt = Math.exp(-h / 0.95);
    for (let i = 0; i <= n; i++) { const a = i / n * 6.283, w = R * lerp(1, 0.55, t) * (1 + 0.06 * Math.sin(a * 3 + h * 0.7)) + R * 2.1 * butt * Math.pow(Math.max(0, Math.cos((a - a0) * wings / 1)), 3); P.push(cx + Math.sin(a) * w, foot.y - 0.35 + h, cz + Math.cos(a) * w);
      const moss = smooth(2.6, 0.2, h + Math.sin(a * 2 + seed) * 0.8), l = (0.55 + 0.45 * smooth(0, 1.6, h)) * (0.85 + 0.3 * r()); K.push(lerp(0.225, 0.085, moss) * l, lerp(0.185, 0.115, moss) * l, lerp(0.135, 0.035, moss) * l); Q.push(h, a * R); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals();
  return { geo: kind(g, 1), top: V(foot.x + d.x * lean * H, foot.y - 0.35 + H, foot.z + d.z * lean * H), at: t => V(foot.x + d.x * lean * t * t * H, foot.y - 0.35 + t * H, foot.z + d.z * lean * t * t * H) };
}

/**
 * @returns group (add it to the island), trunks (for the page's own solid pile),
 *   update(t, dt, night), and stats
 */
export function createJungle({ groundHeight, jungleAt, inland, pathGap, quest, density = 1, solid }) {
  const r = rng(4077), group = new THREE.Group(); group.name = 'jungle';
  const EDGES = [-60, -15, -5, 5, 15, 60], strips = EDGES.slice(1).map(() => ({ s: strip(), near: cards(), far: cards() }));
  const strikeOf = x => { for (let i = 0; i < 5; i++) if (x < EDGES[i + 1]) return strips[i]; return strips[4]; };
  const trunks = [];

  // ---- what stands on the floor, thickest where the light gets in ----
  const placed = [], shadeAt = (x, z) => 1 - 0.62 * smooth(6.5, 13, inland(x, z));
  const grow = (name, x, z, k) => { const S = strikeOf(x), t = strip(); PLANTS[name](t, r, quest); const a = r() * 6.283, ca = Math.cos(a) * k, sa = Math.sin(a) * k, y = groundHeight(x, z) - 0.03, off = S.s.P.length / 3, dim = shadeAt(x, z), tone = 0.82 + 0.36 * r();
    for (let i = 0; i < t.P.length; i += 3) { const px = t.P[i], py = t.P[i + 1], pz = t.P[i + 2], nx = t.N[i], nz = t.N[i + 2], l = dim * tone * (0.34 + 0.66 * smooth(0, 1.0, py * k)); S.s.P.push(x + px * ca + pz * sa, y + py * k, z - px * sa + pz * ca); S.s.N.push((nx * ca + nz * sa) / k, t.N[i + 1], (nz * ca - nx * sa) / k); S.s.K.push(t.K[i] * l, t.K[i + 1] * l, t.K[i + 2] * l); }
    for (const b of t.B) S.s.B.push(b); for (const i of t.I) S.s.I.push(i + off); placed.push({ name, x, z, r: k }); };
  const plantBand = (n, lo, hi, half, gap, pick, size) => { let tries = n * 60, got = 0; while (got < n && tries-- > 0) { const x = (r() * 2 - 1) * half, z = -3 - r() * 22, f = inland(x, z); if (f < lo || f > hi || jungleAt(x, z) < 0.35 || pathGap(x, z) < 0.55 + gap * 0.95 || placed.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (gap * (0.7 + 0.3 * p.r)) ** 2)) continue; grow(pick(), x, z, size[0] + (size[1] - size[0]) * r()); got++; } };
  const of = (...l) => () => { let q = r(); for (const [n, w] of l) if ((q -= w) < 0) return n; return l[0][0]; }, D = density;
  plantBand(Math.round(15 * D), 5.0, 10.5, 19, 1.75, of(['banana', 1]), [0.95, 1.45]);
  plantBand(Math.round(78 * D), 3.2, 7.0, 21, 0.74, of(['fern', 0.30], ['taro', 0.34], ['ginger', 0.18], ['fan', 0.18]), [0.75, 1.15]);
  plantBand(Math.round(44 * D), 6.0, 13, 20, 1.05, of(['fan', 0.40], ['taro', 0.32], ['fern', 0.28]), [1.1, 1.75]);

  // ---- the trees ----
  const greens = [rgb(0.090, 0.205, 0.036), rgb(0.135, 0.235, 0.040), rgb(0.070, 0.180, 0.046), rgb(0.180, 0.235, 0.050)];
  const trees = []; const tree = (x, z, H, R) => { const y = groundHeight(x, z), T = trunk(V(x, y, z), H, R, 0.05 + 0.10 * r(), 100 + trees.length * 13), S = strikeOf(x), W = H * (0.30 + 0.07 * r()), heart = T.top.clone().add(V(0, -0.4, 0)), col = greens[Math.floor(r() * 4)], ph = r() * 6; trunks.push(T.geo); trees.push({ x, z, y, H, R, W, heart });
    const m = Math.round((quest ? 20 : 27) * W / 3.4); for (let i = 0; i < m; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / m) * W, p = heart.clone().add(V(Math.sin(a) * q, W * 0.42 * Math.sqrt(1 - (q / W) ** 2 * 0.9) + (r() - 0.6) * 1.1, Math.cos(a) * q)); S.near.put(r, p, 1.05 + 0.45 * r(), heart, col, quest ? 4 : 5, ph + i); }
    for (let i = 0; i < 5; i++) { const a = i * 1.256 + r(), from = T.at(0.70 + 0.24 * r()), to = heart.clone().add(V(Math.sin(a) * W * 0.62, W * 0.26, Math.cos(a) * W * 0.62)); limb(from, to, R * 0.42); } };
  const limb = (a, b, w) => { const g = new THREE.CylinderGeometry(w * 0.4, w, 1, 6, 3), p = g.attributes.position, d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), L = d.length(), v = V(), K = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5; v.set(p.getX(i), t * L, p.getZ(i)).applyQuaternion(q).add(a); v.y -= Math.sin(t * Math.PI) * L * 0.07; p.setXYZ(i, v.x, v.y, v.z); K.set([0.13, 0.105, 0.07], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); trunks.push(kind(g, 1)); };
  for (const [x, f, H, R] of [[-17.5, 8.0, 8.5, 0.20], [-11.5, 8.6, 10.5, 0.27], [-6.4, 9.8, 9.5, 0.22], [3.2, 9.4, 11.5, 0.30], [8.8, 8.2, 9.0, 0.22], [14.2, 9.0, 10.5, 0.26], [20.0, 8.4, 8.5, 0.20],
    [-14.5, 14, 13, 0.32], [-8.5, 15.5, 14, 0.34], [-1.8, 14.5, 13.5, 0.33], [5.8, 16, 14.5, 0.36], [12.0, 14.8, 13, 0.30], [18.0, 15, 12.5, 0.28]]) { const z = -f - 0.0045 * x * x; if (pathGap(x, z) > 0.7) tree(x, z, H, R); }

  // bushes: what fills the dark between the trunks
  for (let i = 0, k = 0; i < 1200 && k < (quest ? 50 : 90); i++) { const x = (r() * 2 - 1) * 24, z = -6 - r() * 17, f = inland(x, z); if (f < 7.5 || f > 20 || pathGap(x, z) < 1.7) continue; k++; const R = 0.8 + 0.9 * r(), y = groundHeight(x, z) + R * (0.7 + 1.3 * r()), at = V(x, y, z); strikeOf(x).near.put(r, at, R, at.clone().add(V(0, -R * 0.6, 0)), greens[Math.floor(r() * 4)].clone().multiplyScalar(shadeAt(x, z) * 0.95), quest ? 5 : 6, r() * 6); }

  // lianas: they hang between the front trees, and somebody always looks up
  for (let i = 0; i < 13; i++) { const T = trees[i % 7], a = r() * 6.28, q = T.W * (0.3 + 0.6 * r()), top = T.heart.clone().add(V(Math.sin(a) * q, 0.3, Math.cos(a) * q)), L = Math.min(top.y - T.y - 0.6, 3 + 5 * r()), S = strikeOf(T.x).s, sw = (r() - 0.5) * 1.6, ph = r() * 6, d = dirOf(r() * 6.28), x = V(d.z, 0, -d.x), c = rgb(0.085, 0.085, 0.030), n = 9; let l = null;
    const at = t => top.clone().add(V(0, -L * t, 0)).addScaledVector(d, sw * Math.sin(t * 2.6)); for (let j = 0; j <= n; j++) { const t = j / n, p = at(t), w = 0.013, k = [s2(S, p, x, -w, d, c, t, ph), s2(S, p, x, w, d, c, t, ph), s2(S, p, d, w * 1.4, x, c, t, ph)]; if (l) for (const [u, v] of [[0, 1], [1, 2], [2, 0]]) { S.tri(l[u], k[u], l[v]); S.tri(l[v], k[u], k[v]); } l = k;
      if (j > 1) for (let m = 0; m < 2; m++) { const g = r() * 6.28, o = dirOf(g).setY(-0.5).normalize(), e = V(o.z, 0, -o.x).normalize(), W = 0.07 + 0.05 * r(), q = p.clone().addScaledVector(o, W * 2), h = p.clone().addScaledVector(o, W), nn = V(o.x * 0.4, 0.9, o.z * 0.4).normalize(), k0 = G.taro[1], b = t * 0.9; const i0 = S.v(p, nn, k0, b, ph), i1 = S.v(h.clone().addScaledVector(e, W * 0.55), nn, k0, b + 0.1, ph), i2 = S.v(q, nn, k0, b + 0.2, ph), i3 = S.v(h.clone().addScaledVector(e, -W * 0.55), nn, k0, b + 0.1, ph); S.tri(i0, i1, i2); S.tri(i0, i2, i3); } } }
  function s2(S, p, x, w, n, c, t, ph) { return S.v(p.clone().addScaledVector(x, w), n, c, t * 0.9, ph); }

  // ---- the hill: nothing but crowns, going up into the haze ----
  for (let i = 0, k = 0; i < 6000 && k < (quest ? 190 : 360); i++) { const a = (r() * 2 - 1) * 1.9, d = 19 + 52 * Math.pow(r(), 1.25), x = Math.sin(a) * d, z = -Math.cos(a) * d, f = inland(x, z); if (f < 17 && d < 27) continue; const g = groundHeight(x, z); if (g < 0.7) continue; k++; const R = lerp(1.7, 3.3, smooth(19, 60, d)) * (0.8 + 0.5 * r()), up = lerp(3.0, 5.0, r()) * smooth(0.5, 4, g), at = V(x, g + up, z); strikeOf(x).far.put(r, at, R, at.clone().add(V(0, -R * 0.7, 0)), greens[Math.floor(r() * 4)].clone().multiplyScalar(1.05), quest ? 6 : 7, r() * 6, 1, 0.6); }

  // ---- what they are made of ----
  const bend = attribute('aBend', 'vec2'), under = new CoveMaterial({ wrap: 0.28, thin: vertexColor().mul(vec3(2.1, 2.3, 0.75)), spec: 0.16, shine: 34 }, { side: THREE.DoubleSide });
  under.colorNode = vertexColor(); under.positionNode = positionLocal.add(breeze(bend.x, bend.y, 0.085));
  const T = spray(), tx = texture(T, uv()).bias(0.6).toVar(), tint = vertexColor().mul(tx.rgb).mul(2.2), b3 = attribute('aBend', 'vec3');
  // An edge as wide as a pixel, however far off the leaf is, and the headset's
  // own four samples do the rest. A card seen from its side is let go.
  const px = uv().mul(1024), lod = max(dFdx(px).dot(dFdx(px)), dFdy(px).dot(dFdy(px))).max(1e-6).log2().mul(0.5).max(0).toVar();
  const side = smoothstep(0.05, 0.26, abs(normalize(cross(dFdx(positionWorld), dFdy(positionWorld))).dot(normalize(positionWorld.sub(cameraPosition)))));
  // three.js would cut it again at alphaTest, over a width that is nothing where
  // the card is empty, so the cut is made here and alphaTest is left alone.
  const edge = Fn(() => { const a = tx.a.mul(lod.mul(0.05).add(1)).mul(side).sub(0.45).mul(mix(float(1.9), float(1.25), smoothstep(0, 1.5, lod))).add(0.5).clamp().toVar(); a.lessThan(0.22).discard(); return a; })();
  const top = new CoveMaterial({ wrap: 0.42, thin: tint.mul(vec3(1.35, 1.45, 0.5)), spec: 0.05, shine: 16 }, { side: THREE.DoubleSide, alphaToCoverage: true });
  top.colorNode = tint; top.opacityNode = edge; top.positionNode = positionLocal.add(breeze(b3.x, b3.y, 0.10));
  // the hill stands in more air than its distance says: that is what makes it a hill
  const hill = new CoveMaterial({ wrap: 0.42, thin: tint.mul(vec3(1.35, 1.45, 0.5)) }, { side: THREE.DoubleSide, alphaToCoverage: true });
  hill.colorNode = tint; hill.opacityNode = edge;
  { const d = positionWorld.sub(cameraPosition).length(), k = float(1).sub(exp(max(d.sub(16), 0).mul(-0.0062))); hill.outputNode = vec4(mix(output.rgb, mix(C.haze, C.shade, 0.55).mul(0.62), k), output.a); }

  let tris = 0;
  for (const S of strips) for (const [src, mat, cast] of [[S.s, under, true], [S.near, top, true], [S.far, hill, false]]) { const g = src.geo(); if (!g.index.count) continue; tris += g.index.count / 3; g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = mat !== hill; m.name = 'jungle'; m.raycast = () => {}; group.add(m); }

  // ---- butterflies by day ----
  const flies = []; { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.035, 0.075, 0, 0.075, 0.085, 0, 0.012, 0, 0, -0.02, 0.055, 0, -0.055, 0.02, 0, -0.06], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0.01, 0.02, 0.05, 0.02, 0.10, 0.42, 0.01, 0.02, 0.05, 0.02, 0.16, 0.62, 0.02, 0.12, 0.45, 0.01, 0.02, 0.05], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]); g.computeVertexNormals(); const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.color.setScalar(0.55);
    for (let i = 0; i < 5; i++) { const o = new THREE.Group(), a = new THREE.Mesh(g, m), b = new THREE.Mesh(g, m); b.scale.x = -1; o.add(a, b); o.scale.setScalar(0.55 + 0.25 * r()); o.userData = { ph: r() * 60, x: (r() - 0.5) * 11, z: -4.4 - r() * 2.2, s: 0.7 + 0.5 * r() }; for (const q of [a, b]) q.raycast = () => {}; flies.push(o); group.add(o); } }

  return { group, trunks, trees, placed, under, top, get tris() { return tris; },
    update(t, night) { for (const o of flies) { const d = o.userData, a = t * 0.23 * d.s + d.ph; o.visible = night < 0.4; if (!o.visible) continue; const x = d.x + Math.sin(a) * 1.7 + Math.sin(a * 2.7) * 0.6, z = d.z + Math.cos(a * 1.3) * 1.1, beat = Math.sin(t * 13 * d.s + d.ph) * (0.35 + 0.65 * smooth(-0.6, 0.2, Math.sin(a * 5))); o.rotation.y = Math.atan2(x - o.position.x, z - o.position.z) || 0; o.position.set(x, groundHeight(x, z) + 1.05 + 0.45 * Math.sin(a * 3.1) + 0.05 * beat, z); o.children[0].rotation.z = 0.5 + beat; o.children[1].rotation.z = -0.5 - beat; } } };
}
