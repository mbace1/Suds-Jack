// Where you sit. Everything is placed from the pilot's eye: x right, y up,
// z back, in metres. The tub, the frame, the glass and the seat are part of
// every machine (you can see a pilot in there); the instruments, the hands and
// the thread on the glass are only in yours, and all of them read the race.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const HZ = 0.98, HX = 0.335, R = 0.33, MID = -0.36;                          // the opening: half length, half width, corner, middle from the eye
const edge = a => { const c = Math.cos(a), s = Math.sin(a), p = HX / Math.pow(Math.pow(Math.abs(c), 2.3) + Math.pow(Math.abs(s), 2.3), 1 / 2.3); return [p * c, (s > 0 ? 1 : -1) * Math.abs(p * s) / HX * HZ]; };
const wide = z => { const t = clamp(Math.abs(z - MID) / HZ, 0, 1); return HX * Math.pow(1 - Math.pow(t, 2.3), 1 / 2.3); };
const tall = z => { const t = clamp((z - MID + HZ) / (2 * HZ), 0, 1); return 0.50 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.66))), 0.72); };

export function cabin(K, [sx, sy, sz], top, X, fine) {
  const P = (x, y, z) => [sx + x, sy + y, sz + z], rail = (x, z) => top(sx + x, sz + z) - sy, inside = { c: [0.050, 0.060, 0.050], r: 0.62, m: 0.1, k: 0 };
  const E = Array.from({ length: 48 }, (_, i) => edge(i / 48 * 2 * Math.PI));
  K.tube([...E, E[0]].map(([x, z]) => P(x, rail(x, z + MID) + 0.004, z + MID)), 0.015, X.black, 7, 1);
  K.loft([[1.0, 0.0], [0.99, 0.05], [0.95, 0.30], [0.86, 0.62], [0.70, 0.68], [0.02, 0.69]].map(([k, d]) => E.map(([x, z]) => P(x * k, Math.min(rail(x, z + MID) - d, 0.2), z * k + MID)).reverse()), inside);
  // the frame: a hoop in front of you, one behind, and a spine between
  const arch = (z, n = 14, k = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI, x = Math.cos(a) * wide(z) * k; return P(x, rail(x, z) + tall(z) * Math.pow(Math.sin(a), 0.75) * k, z); });
  K.tube(arch(-0.40, 26), 0.0105, X.black, 7, 2); K.tube(arch(0.30, 20), 0.014, X.black, 7, 2); K.tube(Array.from({ length: 9 }, (_, i) => { const z = -0.40 + 0.70 * i / 8; return P(0, rail(0, z) + tall(z), z); }), 0.010, X.black, 6, 2);
  for (const s of [-1, 1]) { K.tube(Array.from({ length: 7 }, (_, i) => { const z = 0.30 + 0.32 * i / 6; return P(s * wide(z) * 0.6, rail(0, z) + tall(z) * 0.82, z); }), 0.010, X.black, 6, 2); for (const z of [-0.95, -0.55, 0.05]) K.box(...P(s * (wide(z) + 0.004), rail(s * wide(z), z) + 0.012, z), 0.020, 0.030, 0.055, X.iron, 0.004); }
  // the seat and whoever is in it
  K.box(...P(0, -0.38, 0.30), 0.42, 0.62, 0.09, X.leather, 0.03, [-0.22, 0, 0]); K.box(...P(0, 0.0, 0.31), 0.20, 0.17, 0.08, X.leather, 0.03, [-0.10, 0, 0]); for (const s of [-1, 1]) K.box(...P(s * 0.17, -0.36, 0.22), 0.07, 0.46, 0.08, X.leather, 0.025, [-0.22, s * 0.3, 0]);
  K.rev([[-0.24, 0], [-0.22, 0.10], [-0.10, 0.175], [0.10, 0.19], [0.30, 0.165], [0.42, 0]].map(([z, r]) => [z, r]), X.cloth, 0, 0, 0, 18); { const at = K._from, q = new THREE.Matrix4().makeTranslation(...P(0, -0.46, 0.10)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + 0.18)), v = V(), N = new THREE.Matrix3().getNormalMatrix(q); for (let i = at; i < K.P.length; i += 3) { v.set(K.P[i], K.P[i + 1], K.P[i + 2]).applyMatrix4(q); K.P[i] = v.x; K.P[i + 1] = v.y; K.P[i + 2] = v.z; v.set(K.N[i], K.N[i + 1], K.N[i + 2]).applyMatrix3(N); K.N[i] = v.x; K.N[i + 1] = v.y; K.N[i + 2] = v.z; } }
  for (const s of [-1, 1]) K.tube([P(s * 0.10, -0.14, 0.20), P(s * 0.10, -0.18, 0.02), P(s * 0.05, -0.40, -0.07)], 0.018, X.red, 4, 5);
  // the panel under its hood
  const hood = []; for (let i = 0; i <= 6; i++) { const t = i / 6, z = -0.80 + 0.34 * t, w = Math.min(wide(z) - 0.012, 0.312); hood.push(Array.from({ length: 16 }, (_, j) => { const u = j / 15 * 2 - 1, x = u * w; return P(x, -0.204 + 0.030 * (1 - u * u) - 0.05 * Math.pow(Math.abs(u), 4) - 0.02 * (1 - t), z); })); }
  { const lower = hood.map(r => r.map(([x, y, z]) => [x, y - 0.014, z])); K.loft(hood.map((r, i) => [...r, ...lower[i].slice().reverse()]), X.leather, true); }
  K.box(...P(0, -0.345, -0.565), 0.60, 0.235, 0.03, X.black, 0.008, [-0.42, 0, 0]);
  if (fine > 0.7) {
    for (const [x, y, z, r] of DIALS) { K.ring(0, 0, 0, r + 0.004, 0.0055, X.steel, 36); const T = new THREE.Matrix4().makeTranslation(...P(x, y, z)).multiply(new THREE.Matrix4().makeRotationX(-0.42)), v = V(), N = new THREE.Matrix3().getNormalMatrix(T); for (let i = K._from; i < K.P.length; i += 3) { v.set(K.P[i], K.P[i + 1], K.P[i + 2]).applyMatrix4(T); K.P[i] = v.x; K.P[i + 1] = v.y; K.P[i + 2] = v.z; v.set(K.N[i], K.N[i + 1], K.N[i + 2]).applyMatrix3(N); K.N[i] = v.x; K.N[i + 1] = v.y; K.N[i + 2] = v.z; } }
    for (const s of [-1, 1]) {
      K.box(...P(s * 0.285, -0.345, -0.36), 0.05, 0.10, 0.46, X.black, 0.012);                                // consoles, with switches under guards
      for (let i = 0; i < 6; i++) { const z = -0.52 + i * 0.045; K.rod(P(s * 0.283, -0.297, z), P(s * 0.283, -0.272, z + (i % 2 ? 0.010 : -0.010)), 0.0035, X.alu, 6); if (i % 3 === 0) K.box(...P(s * 0.283, -0.284, z), 0.018, 0.020, 0.022, X.red, 0.004); }
      K.tube([P(s * 0.31, -0.30, -0.10), P(s * 0.315, -0.30, -0.35), P(s * 0.29, -0.33, -0.60)], 0.007, X.rubber, 5, 6); K.tube([P(s * 0.30, -0.34, 0.0), P(s * 0.318, -0.33, -0.3), P(s * 0.26, -0.37, -0.58)], 0.005, X.bronze, 5, 6);
      for (const [x, y] of [[0.285, -0.262], [0.285, -0.405], [0.10, -0.425]]) K.bolts(...P(s * x, y, -0.545 + (y + 0.345) * -0.42 + 0.016), 0.0001, 1, 0.005, X.alu);
    }
    // a spare compass on the hood, because the sun lies about where west is
    K.rev([[-0.022, 0], [-0.022, 0.026], [0.010, 0.030], [0.016, 0.026], [0.016, 0.022, X.bone], [0.012, 0]], X.iron, ...P(0.20, -0.168, 0).slice(0, 2), sz - 0.58, 20); K.box(...P(0.20, -0.196, -0.58), 0.016, 0.03, 0.03, X.iron, 0.004);
  }
  // the glass
  const G = [], n = 34, m = 22, I = [], z0 = MID - HZ * 0.995, z1 = MID + HZ * 0.995;
  for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; for (let j = 0; j <= m; j++) { const a = j / m * Math.PI, x = Math.cos(a) * wide(z); G.push(...P(x, rail(x, z) + 0.002 + tall(z) * Math.pow(Math.sin(a), 0.75), z)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const DIALS = [[-0.168, -0.342, -0.545, 0.060], [0, -0.338, -0.543, 0.076], [0.168, -0.342, -0.545, 0.060]];

/** The pilot's head: a painted shell, a dark visor, a hose. Not drawn when you are looking out of it. */
export function headGeometry(K, X) {
  K.add(new THREE.SphereGeometry(0.135, 26, 18), v => v.y < 0.045 && v.y > -0.055 && v.z < -0.045 ? X.chrome : v.y > 0.09 ? X.red : X.bone, new THREE.Matrix4().makeScale(0.95, 1.06, 1.14));
  K.tube([[0.13, 0.05, 0.0], [0.09, 0.055, -0.12], [0, 0.058, -0.158], [-0.09, 0.055, -0.12], [-0.13, 0.05, 0.0]], 0.007, X.black, 5, 4); K.box(0, -0.085, -0.115, 0.12, 0.07, 0.07, X.black, 0.02); K.tube([[0.03, -0.10, -0.13], [0.10, -0.20, -0.10], [0.16, -0.32, 0.02]], 0.014, X.rubber, 7, 6); return K.build();
}
/** A gloved hand round a grip, the sleeve behind it. */
function handGeometry(K, X, s) {
  K.rev([[-0.075, 0], [-0.075, 0.015], [0.055, 0.017], [0.065, 0.021, X.iron], [0.085, 0.021], [0.085, 0]], X.rubber, 0, 0, 0, 14); { const v = V(); for (let i = 0; i < K.P.length; i += 3) { [K.P[i + 1], K.P[i + 2]] = [-K.P[i + 2], K.P[i + 1]]; [K.N[i + 1], K.N[i + 2]] = [-K.N[i + 2], K.N[i + 1]]; } void v; }
  K.box(0, 0.082, 0, 0.030, 0.018, 0.036, X.iron, 0.005); K.rev([[-0.006, 0], [-0.006, 0.008], [0.004, 0.008], [0.004, 0]], X.red, -s * 0.004, 0.092, -0.012, 10);
  for (let f = 0; f < 4; f++) { const y = 0.040 - f * 0.024, r = 0.0118 - f * 0.0006; K.tube([[s * 0.036, y + 0.004, 0.026], [s * 0.040, y + 0.002, -0.006], [s * 0.018, y, -0.034], [-s * 0.014, y - 0.002, -0.034], [-s * 0.032, y - 0.004, -0.014]], r, X.leather, 8, 5); K.add(new THREE.SphereGeometry(r * 1.02, 8, 6), X.leather, new THREE.Matrix4().makeTranslation(-s * 0.032, y - 0.004, -0.014)); }
  K.tube([[s * 0.030, 0.030, 0.040], [s * 0.012, 0.064, 0.030], [-s * 0.012, 0.080, 0.006]], 0.0130, X.leather, 8, 5); K.add(new THREE.SphereGeometry(1, 14, 10), X.leather, new THREE.Matrix4().makeTranslation(s * 0.026, 0.002, 0.036).multiply(new THREE.Matrix4().makeScale(0.024, 0.055, 0.032)));
  K.tube([[s * 0.022, -0.010, 0.050], [s * 0.030, -0.050, 0.130], [s * 0.034, -0.085, 0.19]], 0.040, X.black, 12, 4); K.tube([[s * 0.031, -0.055, 0.140], [s * 0.030, -0.14, 0.30], [-s * 0.02, -0.24, 0.52]], 0.052, X.cloth, 12, 5); return K.build();
}

export class Cockpit {
  constructor(ship, Kit, X) {
    this.ship = ship; const [x, y, z] = this.seat = ship.p.D.seat, g = this.g = new THREE.Group(); g.position.set(x, y, z); ship.body.add(g);
    const c = this.c = document.createElement('canvas'); c.width = 1024; c.height = 512; this.x = c.getContext('2d'); this.faces = this.paintFaces();
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter;
    this.mat = new THREE.MeshStandardMaterial({ map: this.tex, emissiveMap: this.tex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0, envMapIntensity: 0.6 });
    const mesh = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); m.layers.set(1); m.receiveShadow = true; to.add(m); return m; };
    DIALS.forEach(([a, b, d, r], i) => { const q = new THREE.CircleGeometry(r, 40), uv = q.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (171 + 341 * i + (uv.getX(k) - 0.5) * 336) / 1024, 1 - (171 - (uv.getY(k) - 0.5) * 336) / 512); const m = mesh(q, this.mat); m.position.set(a, b + 0.001, d + 0.002); m.rotation.x = -0.42; });
    const strip = new THREE.PlaneGeometry(0.40, 0.036), uv = strip.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, uv.getY(k) ? 1 - 352 / 512 : 1 - 444 / 512); const s = mesh(strip, this.mat); s.position.set(0, -0.2475, -0.5005); s.rotation.x = -0.42;
    this.head = mesh(headGeometry(new Kit(1), X), ship.mat); this.head.position.set(0, -0.015, 0.075); this.head.castShadow = true;
    this.hands = [-1, 1].map(k => { const h = mesh(handGeometry(new Kit(1), X, k), ship.mat); h.position.set(k * 0.222, -0.285, -0.40); h.castShadow = true; return h; });
    // a red thread taped to the glass: the oldest slip gauge there is
    const T = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.002, 0.003, 0.03), V(-0.002, 0.004, 0.07), V(0.001, 0.007, 0.11)]), 12, 0.0016, 5); this.wool = mesh(T, new THREE.MeshStandardMaterial({ color: 0xc01810, roughness: 0.9, emissive: 0x300503 })); this.wool.position.set(0, -0.105, -0.80); this.wool.rotation.x = -0.50;
    this.t = 0; this.eye = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, look: 0, roll: 0, pitch: 0 }; this.slip = 0; this.pull = 0;
  }
  paintFaces() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#07080a'; g.fillRect(0, 0, 1024, 512); g.textAlign = 'center'; g.textBaseline = 'middle';
    const F = 'Arial Narrow, Helvetica Neue, Arial, sans-serif';
    const dial = (i, max, step, minor, label, unit, red) => {
      g.save(); g.translate(171 + 341 * i, 171); const A = v => (0.75 + 1.5 * v / max) * Math.PI; const f = g.createRadialGradient(0, 0, 20, 0, 0, 168); f.addColorStop(0, '#14161a'); f.addColorStop(1, '#0a0b0d'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 168, 0, 7); g.fill();
      if (red) { g.strokeStyle = '#d8301c'; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, 146, A(red), A(max)); g.stroke(); }
      g.strokeStyle = g.fillStyle = '#f1e6c8'; for (let v = 0; v <= max + 1e-6; v += minor) { const big = Math.abs(v / step - Math.round(v / step)) < 1e-6, a = A(v), r = big ? 122 : 136; g.lineWidth = big ? 5 : 2.4; g.beginPath(); g.moveTo(Math.cos(a) * 152, Math.sin(a) * 152); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); if (big) { g.font = `700 27px ${F}`; g.fillText(Math.round(v), Math.cos(a) * 98, Math.sin(a) * 98); } }
      g.font = `700 21px ${F}`; g.fillText(label, 0, -44); g.font = `600 17px ${F}`; g.fillStyle = '#b3a888'; g.fillText(unit, 0, 46); g.restore();
    };
    dial(0, 100, 20, 5, 'N1', '% RPM', 0); dial(1, 320, 40, 10, 'SPEED', 'KM/H', 0); dial(2, 100, 20, 5, 'TURBINE', 'HEAT', 72); return c;
  }
  /** @param o { place, of, lap, laps, sun } */
  update(v, dt, o, inside) {
    const e = this.eye, k = Math.min(1, dt * 10); this.head.visible = !inside; this.ship.gmat.userData.u.uIn.value = inside ? 1 : 0;
    // hands do what the sticks do: the left steers and gives power, the right pulls for boost
    this.pull += ((v.overdrive ? 1 : 0) - this.pull) * k; const st = clamp(v.steerVis * 1.6, -1, 1), [L, R] = this.hands;
    L.rotation.set(-0.30 - 0.30 * v.throttle, 0, -st * 0.35); R.rotation.set(-0.35 + 0.42 * this.pull, 0, -st * 0.22); R.position.z = -0.40 + 0.055 * this.pull; L.position.z = -0.385 - 0.03 * v.throttle;
    this.slip += (clamp(Math.atan2(v.slip, Math.max(6, v.speed)) * 2.2, -1.2, 1.2) - this.slip) * k; this.wool.rotation.y = this.slip + 0.05 * Math.sin(performance.now() * 0.021) * Math.min(1, v.speed / 20);
    // the head: a weight on a spring neck
    const pull = (a, want, w) => { const f = (want - e[a]) * w * w - 1.25 * w * e['v' + a]; e['v' + a] += f * Math.min(dt, 0.04); e[a] = clamp(e[a] + e['v' + a] * Math.min(dt, 0.04), -0.09, 0.09); };
    const j = clamp((v.vel.y - (this.vy ?? v.vel.y)) / Math.max(dt, 1e-3), -40, 40); this.vy = v.vel.y; pull('x', clamp(-v.gLat, -1.5, 1.5) * 0.034, 9); pull('z', clamp(v.gLong, -1.4, 1.4) * 0.040, 8); pull('y', clamp(-j, -25, 25) * 0.0016, 11);
    if (!inside && this.t < 0.5 || (this.t += dt) < 0.08) { this.t += inside ? 0 : dt; return; } this.t = 0;
    const g = this.x; g.drawImage(this.faces, 0, 0); const F = 'Arial Narrow, Helvetica Neue, Arial, sans-serif';
    const needle = (i, f, col = '#ff5a2a') => { g.save(); g.translate(171 + 341 * i, 171); g.rotate((0.75 + 1.5 * clamp(f, 0, 1)) * Math.PI); g.fillStyle = col; g.beginPath(); g.moveTo(-34, -6); g.lineTo(140, -1.6); g.lineTo(140, 1.6); g.lineTo(-34, 6); g.fill(); g.fillStyle = '#23252a'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.restore(); };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb562'; g.font = `700 46px ${F}`; g.fillText(Math.round(v.kph), 512, 236); needle(0, v.n1 * 0.97 + (v.overdrive ? 0.03 : 0)); needle(1, v.kph / 320); needle(2, v.heat, v.heat > 0.72 ? '#ff2a14' : '#ff5a2a');
    const cell = (x, w, t, on, col) => { g.fillStyle = on ? col : '#15110d'; g.fillRect(x, 356, w, 84); g.fillStyle = on ? '#120a06' : '#5d5444'; g.font = `800 40px ${F}`; g.fillText(t, x + w / 2, 400); };
    const read = (x, w, t) => { g.fillStyle = '#0d0a07'; g.fillRect(x, 356, w, 84); g.fillStyle = '#ffb562'; g.font = `800 48px ${F}`; g.fillText(t, x + w / 2, 400); };
    read(8, 170, `P${o.place}/${o.of}`); read(186, 190, o.to || `LAP ${o.lap}/${o.laps}`); cell(384, 160, v.tripped ? 'BLOWN' : 'RED', v.tripped || v.red, '#ff3a1c'); cell(552, 150, 'TOW', v.tow > 0.3, '#7fe0d2'); cell(710, 150, 'DUST', v.dust > 0.35, '#ffb562'); read(868, 148, `${o.sun.toFixed(0)}\u00b0`); this.tex.needsUpdate = true;
  }
  /** Look out. */
  look(camera, v, dt, pan) {
    const e = this.eye, k = Math.min(1, dt * 6), b = this.ship.body, fwd = Math.max(6, v.speed);
    e.look += (clamp(Math.atan2(v.slip, fwd) * 0.7 + v.steerVis * 0.22, -0.5, 0.5) + pan * 1.25 - e.look) * k;
    e.roll += (v.roll * 0.62 - e.roll) * Math.min(1, dt * 12); e.pitch += (v.pitch * 0.78 - e.pitch) * Math.min(1, dt * 14);
    this.g.updateWorldMatrix(true, false); const hum = 0.00035 * v.n1 + (v.grounded ? 0.0007 * Math.min(1, v.speed / 45) : 0) + (v.red ? 0.0009 : 0);
    camera.position.set(e.x + (Math.random() - 0.5) * hum, e.y + (Math.random() - 0.5) * hum * 1.6, e.z).applyMatrix4(this.g.matrixWorld); void b;
    camera.rotation.set(e.pitch - 0.105, -(v.yaw + e.look), -e.roll, 'YXZ'); const f = (camera.aspect < 0.8 ? 84 : 66) + 8 * clamp((v.speed - 15) / 40, 0, 1);
    if (Math.abs(camera.fov - f) > 0.05 || camera.near !== 0.07) { camera.fov += (f - camera.fov) * (camera.near === 0.07 ? k : 1); camera.near = 0.07; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  }
}
