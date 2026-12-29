// SMALL THINGS near the chair, looked at from an arm's length: the post you
// turn the day with, the paper in the lamps, the birds.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import { kind, n3 } from './solid.js?v=5';
const { uniform, vec3, normalWorld, positionWorld, positionLocal, cameraPosition, normalize, dot, smoothstep, sin, mix, reflect } = THREE.TSL;

const tint = (g, f) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) a.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

// A trunk the sea has had: it leans, it is never round, and it is worn thin
// where the sand rubs it. uv is metres along the grain, as solid.js wants.
const girth = (a, y, h, r, seed) => { const c = Math.cos(a), s = Math.sin(a); return r * (1.12 - 0.26 * y / h) * (0.86 + 0.34 * n3(c * 1.5 + 5, y * 2.4, s * 1.5, seed) + 0.10 * n3(c * 6, y * 5, s * 6, seed + 1)) * (1 - 0.10 * Math.exp(-y * 9)); };
function trunk(h, r, seed) {
  const g = new THREE.CylinderGeometry(1, 1, h, 18, 14), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + h / 2, a = Math.atan2(p.getZ(i), p.getX(i)), d = Math.hypot(p.getX(i), p.getZ(i)), c = Math.cos(a), s = Math.sin(a);
    const k = d * girth(a, y, h, r, seed);
    const bx = 0.030 * Math.sin(y * 3.1 + seed), bz = 0.022 * Math.sin(y * 2.3 + 1);
    p.setXYZ(i, c * k + bx, y + (y > h - 0.01 ? 0.018 * c : 0), s * k + bz); uv.setXY(i, y, (uv.getX(i) * 6.283) * r);
  }
  g.computeVertexNormals(); return kind(g, 1);
}
// one rope, wound n times round the trunk, lying on it
function rope(H, r, y, n, t, col) {
  const pts = []; for (let i = 0; i <= n * 14; i++) { const a = i / 14 * Math.PI * 2, h = y + i / 14 * t * 1.95, R = girth(a, h, H, r, 7) + t * 0.55; pts.push(new THREE.Vector3(Math.cos(a) * R + 0.030 * Math.sin(h * 3.1 + 7), h, Math.sin(a) * R + 0.022 * Math.sin(h * 2.3 + 1))); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 36, t, 5);
  const q = g.attributes.uv, K = new Float32Array(q.count * 3);      // the lay of the strands
  for (let i = 0; i < q.count; i++) { const k = 0.70 + 0.30 * Math.sin((q.getX(i) * n * 12 + q.getY(i)) * 6.283); K.set([col[0] * k, col[1] * k, col[2] * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3)); return kind(g, 0);
}

// ── the post ── driftwood, rope, and a glass net-float on top with the day in
// it. Touch it and the hour moves on.
export function dayPost(satin, wood) {
  const g = new THREE.Group(), H = 0.90, glow = uniform(0.5), day = uniform(new THREE.Color(1, 0.62, 0.30));
  const post = new THREE.Mesh(BGU.mergeGeometries([
    tint(trunk(H, 0.076, 7), (x, y) => { const k = 0.62 + 0.38 * Math.min(1, y / 0.6); return [wood.r * k, wood.g * k, wood.b * k]; }),
    rope(H, 0.076, 0.58, 5, 0.0085, [0.42, 0.31, 0.19]), rope(H, 0.076, 0.675, 2, 0.0060, [0.42, 0.10, 0.055]),
    rope(H, 0.076, 0.835, 3, 0.0085, [0.42, 0.31, 0.19]),
  ].map(q => { const o = q.index ? q.toNonIndexed() : q; return o; })), satin);
  const R = 0.088, float = new THREE.Group(), glass = new THREE.MeshBasicNodeMaterial({ fog: false });
  { const V = normalize(cameraPosition.sub(positionWorld)), N = normalize(normalWorld), f = dot(N, V).clamp().oneMinus(), up = N.y.mul(0.5).add(0.5), L = reflect(V.negate(), N);
    // thick at the rim, where the green of old glass collects; thin and lit in the middle
    const body = mix(vec3(0.055, 0.165, 0.125), vec3(0.010, 0.050, 0.040), smoothstep(0.25, 0.95, f)).mul(up.mul(0.7).add(0.5)), swirl = sin(positionLocal.x.mul(38).add(sin(positionLocal.y.mul(52)).mul(1.6))).mul(0.06).add(1);
    glass.colorNode = body.mul(swirl).add(day.mul(glow).mul(f.oneMinus().pow(2.6)).mul(0.60)).add(vec3(0.75, 0.82, 0.95).mul(f.pow(4)).mul(L.y.mul(0.5).add(0.5)).mul(0.55)).add(vec3(1).mul(smoothstep(0.955, 0.985, dot(L, normalize(vec3(-0.35, 0.85, 0.40))))).mul(0.8)); }
  float.add(new THREE.Mesh(new THREE.SphereGeometry(R, 32, 22), glass));
  { // the net: six cords from pole to pole, and two round the middle
    const parts = [], t = 0.0042, cord = [0.36, 0.265, 0.16];
    for (let i = 0; i < 6; i++) { const pts = []; for (let k = 0; k <= 12; k++) { const a = -1.45 + 2.9 * k / 12, b = i / 6 * Math.PI * 2 + 0.35 * Math.sin(k / 12 * Math.PI * 2) * (i % 2 ? 1 : -1); pts.push(new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)).multiplyScalar(R + t * 0.5)); } parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, t, 5)); }
    for (const y of [-0.45, 0.45]) { const c = new THREE.TorusGeometry(R * Math.cos(y) + t * 0.5, t, 5, 36); c.rotateX(Math.PI / 2); c.translate(0, R * Math.sin(y), 0); parts.push(c); }
    const knot = new THREE.SphereGeometry(0.013, 8, 6); knot.translate(0, R + 0.006, 0); parts.push(knot);
    const n = kind(BGU.mergeGeometries(parts), 0); tint(n, (x, y) => cord.map(v => v * (0.8 + 0.3 * Math.sin(y * 700)))); float.add(new THREE.Mesh(n, satin)); }
  float.position.set(0.030 * Math.sin(H * 3.1 + 7), H + R * 0.88, 0.022 * Math.sin(H * 2.3 + 1));
  g.add(post, float); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { group: g, update(t, night) { glow.value = 0.42 + 0.55 * night + 0.05 * Math.sin(t * 0.9); } };
}

// ── the paper in a lamp ── bamboo ribs, fibres, and a flame somewhere low
export function lampPaper() {
  const make = lit => { const c = document.createElement('canvas'); c.width = 96; c.height = 160; const g = c.getContext('2d');
    if (lit) { g.fillStyle = '#2c1605'; g.fillRect(0, 0, 96, 160); const r = g.createRadialGradient(48, 104, 4, 48, 92, 92); r.addColorStop(0, '#fff2cf'); r.addColorStop(0.22, '#ffcf86'); r.addColorStop(0.6, '#c26f2a'); r.addColorStop(1, '#40200a'); g.fillStyle = r; g.fillRect(0, 0, 96, 160); }
    else { const r = g.createLinearGradient(0, 0, 0, 160); r.addColorStop(0, '#cdb58d'); r.addColorStop(0.5, '#f3e2bf'); r.addColorStop(1, '#bb9b70'); g.fillStyle = r; g.fillRect(0, 0, 96, 160); }
    let s = 5; const q = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { const x = q() * 96, y = q() * 160, a = q() * 6.28, l = 4 + q() * 12; g.strokeStyle = q() > 0.5 ? 'rgba(90,55,20,0.13)' : 'rgba(255,250,230,0.16)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.fillStyle = lit ? 'rgba(40,16,2,0.80)' : 'rgba(92,62,34,0.85)'; for (const x of [32, 64]) g.fillRect(x - 1.5, 0, 3, 160); for (const y of [40, 80, 120]) g.fillRect(0, y - 1.5, 96, 3);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  return { map: make(false), emissiveMap: make(true) };
}

// ── the book, shut ── cloth over board, a round back, the edges of the pages,
// and a title stamped in gold that wear has got at. It lies on its back cover.
export function shutBook(satin) {
  const g = new THREE.Group(), W = 0.185, H = 0.032, L = 0.262, t = 0.0034, parts = [], red = [0.185, 0.036, 0.026];
  const add = (q, c, k, x, y, z) => { const o = q.index ? q.toNonIndexed() : q; if (!o.attributes.aKind) kind(o, k); tint(o, typeof c === 'function' ? c : () => c); o.translate(x, y, z); parts.push(o); };
  for (const y of [t / 2, H - t / 2]) add(kind(new THREE.BoxGeometry(W, t, L), 0), red, 0, 0, y, 0);
  { const q = new THREE.CylinderGeometry(H / 2, H / 2, L, 12, 1, false, Math.PI, Math.PI); q.rotateX(Math.PI / 2); q.scale(0.62, 1, 1); add(q, red, 0, -W / 2 + 0.0015, H / 2, 0); }
  for (const z of [-0.082, -0.028, 0.028, 0.082]) { const q = new THREE.CylinderGeometry(H / 2 + 0.0012, H / 2 + 0.0012, 0.005, 12, 1, false, Math.PI, Math.PI); q.rotateX(Math.PI / 2); q.scale(0.64, 1, 1); add(q, [0.30, 0.075, 0.045], 0, -W / 2 + 0.0015, H / 2, z); }
  { // three hundred leaves, seen from the side
    const q = new THREE.BoxGeometry(W - 0.010, H - t * 2, L - 0.012, 1, 14, 1); add(q, (x, y) => { const k = 0.72 + 0.28 * Math.abs(Math.sin(y * 2600 + 0.6)); return [0.60 * k, 0.51 * k, 0.36 * k]; }, 0, -0.0035, H / 2, 0); }
  { const q = new THREE.BoxGeometry(0.009, 0.0007, 0.05); q.rotateY(0.16); add(q, [0.36, 0.20, 0.05], 0, 0.034, 0.012, L / 2 + 0.017); }       // a ribbon to keep the place
  const hull = new THREE.Mesh(BGU.mergeGeometries(parts), satin);
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 544; const c = cv.getContext('2d'); c.fillStyle = '#7c2a20'; c.fillRect(0, 0, 384, 544);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 544; y += 3) for (let x = 0; x < 384; x += 3) { c.fillStyle = `rgba(${r() > 0.5 ? '255,190,150' : '20,0,0'},${0.05 * r()})`; c.fillRect(x, y, 3, ((x + y) / 3) % 2 ? 1 : 3); }
  c.strokeStyle = c.fillStyle = '#d6a94e'; c.lineWidth = 4; c.strokeRect(26, 26, 332, 492); c.lineWidth = 1.5; c.strokeRect(36, 36, 312, 472); c.textAlign = 'center'; c.font = 'bold 50px Georgia, serif'; c.fillText('TREASURE', 192, 132); c.fillText('ISLAND', 192, 188); c.font = 'italic 25px Georgia, serif'; c.fillText('R. L. Stevenson', 192, 462);
  c.save(); c.translate(192, 320); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 74, 0, 7); c.stroke(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, l = i % 4 ? (i % 2 ? 24 : 40) : 68; c.beginPath(); c.moveTo(Math.cos(a) * l, Math.sin(a) * l); c.lineTo(Math.cos(a + 0.2) * 13, Math.sin(a + 0.2) * 13); c.lineTo(Math.cos(a - 0.2) * 13, Math.sin(a - 0.2) * 13); c.fill(); } c.restore();
  for (let i = 0; i < 420; i++) { const e = r() < 0.7, x = e ? (r() < 0.5 ? r() * 14 : 384 - r() * 14) : r() * 384, y = e ? r() * 544 : r() * 544; c.fillStyle = `rgba(${e ? '196,140,104' : '124,42,32'},${0.10 + 0.4 * r()})`; c.fillRect(x, y, 1 + r() * 4, 1 + r() * 3); }
  const m = new THREE.CanvasTexture(cv); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; const art = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.002, L - 0.002).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: m })); art.position.y = H + 0.0004; art.receiveShadow = true;
  g.add(hull, art); return g;
}

// ── a gull ── a body, and wings with an elbow in them. +x is a wing, −z ahead.
export function gull(mat) {
  const g = new THREE.Group(), body = new THREE.SphereGeometry(1, 8, 6); body.scale(0.055, 0.050, 0.24);
  { const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z > 0 ? 1 - 0.55 * z / 0.24 : 1; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, z); } }
  const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.01, 0.14, 0.075, 0, 0.33, -0.075, 0, 0.33], 3)); tail.setIndex([0, 1, 2]);
  body.deleteAttribute('uv'); body.deleteAttribute('normal');
  const pale = [0.40, 0.39, 0.40], dark = [0.055, 0.055, 0.065], panel = (P, K) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(K.flat(), 3)); b.setIndex([0, 1, 2, 1, 3, 2]); return b; };
  g.add(new THREE.Mesh(tint(BGU.mergeGeometries([body, tail]), (x, y) => pale.map(v => v * (y < 0 ? 0.7 : 1.05))), mat));
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(), hand = new THREE.Group(); arm.position.set(s * 0.03, 0.02, 0); hand.position.set(s * 0.30, 0, 0);
    arm.add(new THREE.Mesh(panel([[0, 0, -0.09], [s * 0.30, 0, -0.14], [0, 0, 0.10], [s * 0.30, 0, 0.045]], [pale, pale, pale, pale]), mat), hand);
    hand.add(new THREE.Mesh(panel([[0, 0, -0.14], [s * 0.24, 0, -0.07], [0, 0, 0.045], [s * 0.42, 0, 0.09]], [pale, [0.24, 0.24, 0.25], pale, dark]), mat));
    g.add(arm); arms.push([arm, hand, s]);
  }
  // a few beats, then a long glide
  g.userData.fly = t => { const beat = Math.min(1, Math.max(0, Math.sin(t * 0.55) * 3 - 1.2)), a = Math.sin(t * 7.5) * beat, b = Math.sin(t * 7.5 - 0.9) * beat; for (const [arm, hand, s] of arms) { arm.rotation.z = s * (0.16 + 0.42 * a); hand.rotation.z = s * (-0.30 + 0.45 * b); } };
  return g;
}

// ── the radio ── a wooden set from before anybody hurried. Its face is +z.
export function radioSet(satin, wood) {
  const g = new THREE.Group(), W = 0.30, H = 0.185, D = 0.105, parts = [], put = (q, c, x = 0, y = 0, z = 0) => { if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); const o = q.index ? q.toNonIndexed() : q; if (!o.attributes.aKind) kind(o, 0); if (c) tint(o, typeof c === 'function' ? c : () => c); o.translate(x, y, z); parts.push(o); };
  const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const slab = (w, h, r, d, bevel) => { const q = new THREE.ExtrudeGeometry(round(w - bevel * 2, h - bevel * 2, r), { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 }); q.translate(0, 0, -d / 2 + bevel); return q; };
  const grain = q => { const p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) + 1.7, Math.abs(n.getZ(i)) > 0.6 ? p.getY(i) : p.getZ(i) + p.getY(i)); return kind(q, 1); };
  const brass = [0.52, 0.36, 0.13], dark = [0.045, 0.034, 0.028], cream = [0.60, 0.50, 0.35];
  put(grain(slab(W, H, 0.034, D, 0.006)), [wood.r * 0.62, wood.g * 0.36, wood.b * 0.22]);
  put(slab(0.166, 0.138, 0.014, 0.006, 0.002), brass, -0.047, 0, D / 2 + 0.001);            // round the cloth
  { const q = slab(0.156, 0.128, 0.011, 0.007, 0.002), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i)); put(kind(q, 3), [0.46, 0.36, 0.215], -0.047, 0, D / 2 + 0.002); }
  for (const y of [-0.036, -0.012, 0.012, 0.036]) put(new THREE.CapsuleGeometry(0.0026, 0.146, 3, 7).rotateZ(Math.PI / 2), [wood.r * 0.50, wood.g * 0.28, wood.b * 0.16], -0.047, y, D / 2 + 0.007);
  put(slab(0.082, 0.048, 0.008, 0.006, 0.002), brass, 0.090, 0.040, D / 2 + 0.001);
  for (const [x, r] of [[0.069, 0.0165], [0.111, 0.0165]]) { // two knobs, fluted
    const q = new THREE.CylinderGeometry(r * 0.88, r, 0.018, 28, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.hypot(p.getX(i), p.getZ(i)) > r * 0.5 ? 1 + 0.045 * Math.cos(a * 14) : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    q.rotateX(Math.PI / 2); put(q, dark, x, -0.036, D / 2 + 0.010); const c = new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.002, 20); c.rotateX(Math.PI / 2); put(c, brass, x, -0.036, D / 2 + 0.0195); }
  for (const x of [-0.115, 0.115]) for (const z of [-0.03, 0.03]) put(new THREE.CylinderGeometry(0.010, 0.008, 0.012, 10), dark, x, -H / 2 - 0.005, z);
  { // a strap to carry it by, and an aerial that pulls out in three
    const c = new THREE.CatmullRomCurve3([[-0.115, 0.088], [-0.108, 0.106], [-0.06, 0.119], [0, 0.123], [0.06, 0.119], [0.108, 0.106], [0.115, 0.088]].map(([x, y]) => new THREE.Vector3(x, y, -0.006))), q = new THREE.TubeGeometry(c, 30, 0.0058, 7); q.scale(1, 1, 1.9); put(q, [0.16, 0.075, 0.035]);
    for (const x of [-0.115, 0.115]) { const b = new THREE.SphereGeometry(0.0085, 10, 7); put(b, brass, x, 0.092, -0.011); }
    for (const [r, l, y] of [[0.0032, 0.13, 0.065], [0.0024, 0.13, 0.19], [0.0016, 0.12, 0.31]]) { const a = new THREE.CylinderGeometry(r, r, l, 7); a.translate(0, y, 0); a.rotateZ(-0.38); put(a, [0.34, 0.33, 0.31], 0.118, H / 2 - 0.012, -0.036); }
    const e = new THREE.SphereGeometry(0.0036, 8, 6); e.translate(0, 0.37, 0); e.rotateZ(-0.38); put(e, brass, 0.118, H / 2 - 0.012, -0.036); }
  g.add(new THREE.Mesh(BGU.mergeGeometries(parts), satin));
  // the dial: a lit strip with stations on it, warm while it plays
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 136; const k = cv.getContext('2d'); const bg = k.createLinearGradient(0, 0, 0, 136); bg.addColorStop(0, '#e9cf98'); bg.addColorStop(1, '#fbe9c0'); k.fillStyle = bg; k.fillRect(0, 0, 256, 136);
  k.strokeStyle = k.fillStyle = '#3b2412'; k.lineWidth = 2; for (let i = 0; i <= 24; i++) { const x = 16 + i * 9.3; k.beginPath(); k.moveTo(x, 58); k.lineTo(x, i % 4 ? 48 : 38); k.stroke(); } k.beginPath(); k.moveTo(14, 58); k.lineTo(242, 58); k.stroke();
  k.font = 'bold 19px Georgia, serif'; k.textAlign = 'center'; ['55', '70', '90', '120', '160'].forEach((v, i) => k.fillText(v, 30 + i * 49, 29)); k.font = 'italic 24px Georgia, serif'; k.fillText('Toko Midori', 128, 104); k.fillStyle = '#c22a1a'; k.fillRect(150, 34, 3.5, 42);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const lit = uniform(0), dial = new THREE.MeshBasicNodeMaterial(); dial.colorNode = THREE.TSL.texture(map).rgb.mul(mix(vec3(0.42, 0.38, 0.34), vec3(1.25, 0.95, 0.60), lit));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.040), dial); face.position.set(0.090, 0.040, D / 2 + 0.0045); g.add(face);
  let on = 0; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.userData.play = (v, dt) => { on += ((v ? 1 : 0) - on) * Math.min(1, dt * 2.5); lit.value = on; };
  return g;
}
