// Everything that lives on the water: Jack, the bubbles, the grime, and what flies
// when they burst. createCast({ scene, quality }) → { update(S), setQuality, group, dispose }.
//
// Eleven draw calls at most. Every solid thing is one merged geometry whose ink
// outline is folded in as a second, inside-out copy, so an outline costs no call.
import * as THREE from 'three';
import { LANES, LANE_W, PLAYER_DEPTH, K, place, heightAt, bendAt, zOf, depthOf, waveOf, big } from './space.js?v=1';

const V3 = THREE.Vector3, TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt), rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const lin = h => new THREE.Color(h);

// ── geometry kit ─────────────────────────────────────────────────────────────
// type: 0 plain, 1 striped suit, 2 foam, 3 tinted by the wave's grime, 4 flat ink/eye
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.m = []; this.i = []; }
  add(geo, { color = '#fff', at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], bone = 0, bone2 = bone, w = null, type = 0, gloss = 0, hull = 1 }) {
    geo = geo.clone().applyMatrix4(new THREE.Matrix4().compose(new V3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new V3(...scale)));
    const P = geo.attributes.position, N = geo.attributes.normal, fn = typeof color === 'function' ? color : null, base = fn ? null : lin(color);
    const idx = geo.index ? geo.index.array : Array.from({ length: P.count }, (_, i) => i);
    for (let h = 0; h < (hull ? 2 : 1); h++) {
      const off = this.p.length / 3;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), c = fn ? lin(fn(x, y, z)) : base;
        this.p.push(x, y, z); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(c.r, c.g, c.b);
        this.b.push(bone, bone2, w ? w(x, y, z) : 0); this.m.push(type, gloss, h ? hull : 0);
      }
      for (let i = 0; i < idx.length; i += 3) h ? this.i.push(off + idx[i], off + idx[i + 2], off + idx[i + 1]) : this.i.push(off + idx[i], off + idx[i + 1], off + idx[i + 2]);
    }
    geo.dispose();
    return this;
  }
  ball(r, o = {}) { const [w, h] = o.seg || [14, 10]; const g = new THREE.SphereGeometry(1, w, h); return this.add(g, { ...o, scale: Array.isArray(r) ? r : [r, r, r] }); }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aC', f(this.c, 3));
    g.setAttribute('aB', f(this.b, 3)); g.setAttribute('aM', f(this.m, 3)); g.setIndex(this.i);
    return g;
  }
}
const cyl = (a, b, h, s = 16, hs = 1, open = false) => new THREE.CylinderGeometry(a, b, h, s, hs, open);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// A box with every edge rolled over: a soap bar.
function soapGeo(hx, hy, hz, e = 0.5, seg = 26) {
  const g = new THREE.SphereGeometry(1, seg, 16), P = g.attributes.position, N = g.attributes.normal;
  const s = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    P.setXYZ(i, s(x, e) * hx, s(y, 0.42) * hy, s(z, e) * hz);
    N.setXYZ(i, s(x, 2 - e) / hx, s(y, 1.58) / hy, s(z, 2 - e) / hz);
  }
  g.normalizeNormals(); return g;
}

// ── Jack ─────────────────────────────────────────────────────────────────────
const B = { board: 0, hips: 1, chest: 2, head: 3, foam: 4, aLU: 5, aLL: 6, aRU: 7, aRL: 8, lLU: 9, lLL: 10, lRU: 11, lRL: 12, handL: 13, handR: 14 }, NB = 15;
const ARM = 0.2, LEG = 0.21, SKIN = '#ffb48a', RED = '#ff2540';
function jackGeo() {
  const k = new Kit();
  // the soap, and the J stamped where you can see it: on the tail
  k.add(soapGeo(0.44, 0.13, 0.98, 0.62), { color: (x, y) => y < -0.03 ? '#ff8fc0' : '#ffb3d6', at: [0, 0.1, 0], bone: B.board, gloss: 0.9, hull: 1.3 });
  k.add(new THREE.TorusGeometry(0.3, 0.018, 6, 30), { color: '#ff7db5', at: [0, 0.226, 0.44], rot: [Math.PI / 2, 0, 0], scale: [0.86, 1.18, 1], bone: B.board, hull: 0 });
  k.add(new THREE.CapsuleGeometry(0.042, 0.26, 4, 8), { color: '#e8337f', at: [0.07, 0.226, 0.4], rot: [Math.PI / 2, 0, 0], bone: B.board, hull: 0 });
  k.add(new THREE.TorusGeometry(0.085, 0.042, 6, 14, Math.PI), { color: '#e8337f', at: [-0.015, 0.226, 0.53], rot: [Math.PI / 2, 0, 0], bone: B.board, hull: 0 });
  k.add(new THREE.CapsuleGeometry(0.036, 0.14, 4, 8), { color: '#e8337f', at: [0.07, 0.226, 0.25], rot: [Math.PI / 2, 0, Math.PI / 2], bone: B.board, hull: 0 });
  // boots
  for (const [s, z] of [[-1, -0.3], [1, 0.16]]) {
    k.ball([0.125, 0.1, 0.17], { color: RED, at: [s * 0.13, 0.3, z - 0.03], rot: [0, -0.5, 0], bone: B.board, gloss: 0.6 });
    k.ball([0.115, 0.06, 0.115], { color: '#ffffff', at: [s * 0.13, 0.385, z], bone: B.board, type: 2 });
  }
  // hips and striped body, a pear
  k.ball([0.235, 0.19, 0.215], { color: RED, at: [0, 0.03, 0], bone: B.hips, seg: [18, 12] });
  k.ball([0.225, 0.29, 0.2], { color: '#ffffff', at: [0, 0.2, 0], bone: B.chest, type: 1, seg: [20, 16] });
  k.add(new THREE.TorusGeometry(0.135, 0.075, 10, 18), { color: RED, at: [0, 0.42, 0], rot: [Math.PI / 2, 0, 0], scale: [1.12, 1, 0.95], bone: B.chest });
  // head: a face at the front, and everything else foam
  k.ball([0.25, 0.24, 0.235], { color: SKIN, at: [0, 0.2, -0.05], bone: B.head, seg: [18, 14] });
  for (const s of [-1, 1]) {
    k.ball([0.066, 0.09, 0.03], { color: '#ffffff', at: [s * 0.095, 0.235, -0.268], bone: B.head, type: 4, hull: 0.5 });
    k.ball([0.036, 0.055, 0.02], { color: '#1a0b33', at: [s * 0.085, 0.235, -0.292], bone: B.head, type: 4, hull: 0 });
    k.ball([0.055, 0.07, 0.05], { color: SKIN, at: [s * 0.25, 0.18, -0.03], bone: B.head });
  }
  k.ball(0.05, { color: '#ff7a66', at: [0, 0.165, -0.3], bone: B.head, gloss: 0.8, hull: 0.6 });
  k.ball([0.1, 0.045, 0.03], { color: '#7a1030', at: [0, 0.085, -0.262], bone: B.head, type: 4, hull: 0 });
  k.ball([0.085, 0.018, 0.03], { color: '#ffffff', at: [0, 0.108, -0.268], bone: B.head, type: 4, hull: 0 });
  // the foam: big at the crown and swept back, so it has a front and a back
  const puffs = [[0, 0.35, 0.07, 0.27], [0.2, 0.31, 0.06, 0.18], [-0.21, 0.32, 0.05, 0.18], [0.13, 0.19, 0.18, 0.17], [-0.13, 0.18, 0.18, 0.17], [0, 0.31, 0.23, 0.19], [0.02, 0.06, 0.18, 0.12],
    [0.15, 0.5, 0.0, 0.19], [-0.13, 0.52, 0.03, 0.19], [0.0, 0.5, 0.2, 0.14], [0.02, 0.6, -0.1, 0.21], [0.13, 0.46, -0.2, 0.14], [-0.14, 0.45, -0.18, 0.13], [0.08, 0.73, -0.2, 0.165], [0.15, 0.85, -0.2, 0.12], [0.23, 0.9, -0.15, 0.08], [-0.3, 0.45, 0.08, 0.09], [0.31, 0.43, 0.1, 0.09],
    [-0.11, 0.345, -0.255, 0.05], [-0.06, 0.35, -0.27, 0.04], [0.11, 0.345, -0.255, 0.05], [0.06, 0.35, -0.27, 0.04]];
  for (const [x, y, z, r] of puffs) k.ball(r, { color: '#ffffff', at: [x, y, z], bone: B.foam, type: 2, seg: r > 0.15 ? [14, 10] : [10, 7] });
  // limbs: one bendy tube each, authored hanging down from the joint
  const limb = (u, l, L, r0, r1, col) => {
    const t = cyl(r0, r1, L * 2, 12, 10, true).translate(0, -L, 0);
    k.add(t, { color: col, bone: u, bone2: l, w: (x, y) => sm(-L + 0.07, -L - 0.07, y) });
  };
  limb(B.aLU, B.aLL, ARM, 0.072, 0.06, SKIN); limb(B.aRU, B.aRL, ARM, 0.072, 0.06, SKIN);
  limb(B.lLU, B.lLL, LEG, 0.105, 0.078, SKIN); limb(B.lRU, B.lRL, LEG, 0.105, 0.078, SKIN);
  for (const [b, s] of [[B.aLU, -1], [B.aRU, 1]]) k.ball([0.1, 0.1, 0.1], { color: '#2b52ff', bone: b, at: [0, -0.015, 0] });
  for (const b of [B.lLU, B.lRU]) k.add(cyl(0.125, 0.135, 0.17, 14, 2, false), { color: RED, bone: b, at: [0, -0.05, 0] });
  // mitts of foam
  for (const [b, s] of [[B.handL, 1], [B.handR, -1]]) { k.ball([0.115, 0.115, 0.1], { color: '#ffffff', bone: b, type: 2 }); k.ball(0.05, { color: '#ffffff', at: [s * 0.09, 0.04, -0.03], bone: b, type: 2, seg: [10, 8] }); }
  return k.build();
}

// ── the things ───────────────────────────────────────────────────────────────
// All face +z, towards you. aB.x picks a small motion in the shader:
// 1 left foot, 2 right foot, 3 spins about z, 4 / 5 wings.
function crawlerGeo() {
  const k = new Kit(), t = { type: 3 };
  // squat, and flat on top: a greasy landing pad
  const prof = [[0, 0], [0.5, 0], [0.62, 0.05], [0.66, 0.16], [0.6, 0.32], [0.53, 0.46], [0.5, 0.52]].map(p => new THREE.Vector2(...p));
  const g = new THREE.LatheGeometry(prof, 30), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), q = 1 + 0.07 * Math.sin(a * 5 + 1) * (1 - y) + 0.04 * Math.sin(a * 9); P.setX(i, x * q); P.setZ(i, z * q * 0.86); }
  g.computeVertexNormals(); k.add(g, { ...t, color: '#ffffff', hull: 1.4, gloss: 0.5 });
  k.add(cyl(0.5, 0.52, 0.09, 30), { type: 5, color: '#ffe9b0', at: [0, 0.55, 0], scale: [1.06, 1, 0.92], gloss: 0.4, hull: 1.3 });
  k.add(cyl(0.36, 0.36, 0.02, 24), { type: 5, color: '#e8c878', at: [0, 0.602, 0], scale: [1.06, 1, 0.92], hull: 0 });
  for (const [a, l, r] of [[0.5, 0.2, 0.075], [1.25, 0.12, 0.06], [2.1, 0.17, 0.07], [2.75, 0.1, 0.055], [3.9, 0.18, 0.07], [5.2, 0.15, 0.07]])
    k.add(new THREE.CapsuleGeometry(r, l, 4, 8), { type: 5, color: '#ffe9b0', at: [Math.cos(a) * 0.55, 0.52 - l / 2, Math.sin(a) * 0.475], gloss: 0.4 });
  for (const s of [-1, 1]) {
    k.ball([0.15, 0.13, 0.08], { color: '#fffbe6', at: [s * 0.19, 0.3, 0.5], type: 4, hull: 0.9 });
    k.ball([0.058, 0.07, 0.03], { color: '#1a0b1a', at: [s * 0.155, 0.275, 0.572], type: 4, hull: 0 });
    k.add(new THREE.CapsuleGeometry(0.052, 0.21, 4, 8), { color: '#3a1a10', at: [s * 0.2, 0.4, 0.565], rot: [0, 0, Math.PI / 2 + s * 0.42], type: 4, hull: 0 });
    k.ball([0.2, 0.1, 0.19], { ...t, color: '#8f8f8f', at: [s * 0.33, 0.02, 0.36], bone: s < 0 ? 1 : 2 });
  }
  k.add(new THREE.TorusGeometry(0.1, 0.026, 6, 12, Math.PI), { color: '#3a1a10', at: [0, 0.08, 0.575], type: 4, hull: 0 });
  return k.build();
}
function spikeGeo() {
  // a broken bottle standing up out of its own scum
  const k = new Kit(), n = 22, g = cyl(0.3, 0.36, 0.86, n, 6, true).translate(0, 0.41, 0), P = g.attributes.position, N = g.attributes.normal;
  // snapped on a slant, high on one side: even teeth read as a crown, and a crown is a prize
  const jag = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, hi = 0.5 + 0.5 * Math.cos(a - 2.2); return i % 3 === 0 ? 0.2 + hi * 0.95 + (i % 2) * 0.14 : i % 3 === 1 ? 0.02 + hi * 0.3 : hi * 0.12; });
  for (let i = 0; i <= n; i++) { P.setY(i, 0.76 + jag[i % n] * 0.62); N.setXYZ(i, N.getX(i) * 0.7, 0.7, N.getZ(i) * 0.7); }
  const inner = g.clone(), ix = inner.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = q; }
  k.add(inner, { type: 5, color: '#2e0f08', scale: [0.97, 1, 0.97], hull: 0 });
  k.add(g, { type: 5, color: (x, y) => y > 0.98 ? '#ffd0a0' : y > 0.72 ? '#d05a18' : '#8a340c', gloss: 1, hull: 1.5 });
  k.add(cyl(0.327, 0.35, 0.36, n, 1, true), { type: 5, color: '#ffe9c8', at: [0, 0.4, 0], hull: 0 });
  // a skull is the oldest warning label there is
  k.ball([0.12, 0.1, 0.03], { color: '#3a1a10', at: [0, 0.445, 0.345], type: 4, hull: 0 }); k.ball([0.07, 0.05, 0.03], { color: '#3a1a10', at: [0, 0.335, 0.35], type: 4, hull: 0 });
  for (const s of [-1, 1]) k.ball([0.033, 0.035, 0.02], { color: '#ffe9c8', at: [s * 0.05, 0.44, 0.375], type: 4, hull: 0 });
  for (const [a, d, h, l] of [[0.4, 0.52, 0.5, 0.5], [2.7, 0.52, 0.42, 0.45], [1.45, 0.56, 0.3, 0.6]]) k.add(new THREE.ConeGeometry(0.11, h, 4), { type: 5, color: '#a83c10', at: [Math.cos(a) * d, h * 0.4, Math.sin(a) * d], rot: [Math.sin(a) * l, 0, -Math.cos(a) * l], gloss: 1 });
  k.add(cyl(0.52, 0.64, 0.1, 22), { color: '#ffffff', type: 3, at: [0, 0.03, 0], gloss: 0.5 });
  return k.build();
}
function dartGeo() {
  // an angry bottle cap: the toothed rim spins like a saw, the face does not
  const k = new Kit(), T = 17, seg = T * 4, pos = [], idx = [];
  const rings = [[0.3, 0.1, 0], [0.38, 0.08, 0], [0.42, 0.0, 0.03], [0.47, -0.13, 0.085]];
  for (const [r, z, amp] of rings) for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, q = r + amp * Math.cos(a * T); pos.push(Math.cos(a) * q, Math.sin(a) * q, z); }
  const W = seg + 1; for (let r = 0; r < 3; r++) for (let i = 0; i < seg; i++) { const a = r * W + i, b = a + W; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  k.add(g, { type: 5, color: (x, y) => Math.hypot(x, y) > 0.45 ? '#ffd9a0' : '#d63a12', bone: 3, gloss: 0.9, hull: 1.4 });
  k.add(cyl(0.33, 0.33, 0.04, 28), { type: 5, color: '#ff6a24', at: [0, 0, 0.09], rot: [Math.PI / 2, 0, 0], gloss: 0.6, hull: 0 });
  k.add(cyl(0.44, 0.44, 0.02, 24), { type: 5, color: '#5a1a08', at: [0, 0, -0.1], rot: [Math.PI / 2, 0, 0], hull: 0 });
  for (const s of [-1, 1]) {
    k.ball([0.1, 0.095, 0.04], { color: '#fffbe6', at: [s * 0.125, 0.045, 0.12], type: 4, hull: 0.6 });
    k.ball([0.04, 0.05, 0.02], { color: '#1a0b1a', at: [s * 0.1, 0.03, 0.155], type: 4, hull: 0 });
    k.add(new THREE.CapsuleGeometry(0.04, 0.17, 4, 8), { color: '#3a1008', at: [s * 0.135, 0.135, 0.155], rot: [0, 0, Math.PI / 2 + s * 0.5], type: 4, hull: 0 });
    k.ball([0.34, 0.13, 0.025], { type: 5, color: '#d9c7b8', at: [s * 0.66, 0.2, -0.1], rot: [0, 0, s * 0.42], bone: s < 0 ? 4 : 5, hull: 0.9, gloss: 0.4 });
  }
  for (let i = -2; i <= 2; i++) k.add(new THREE.ConeGeometry(0.034, 0.075, 4), { color: '#fffbe6', at: [i * 0.06, -0.12 - (2 - Math.abs(i)) * 0.012, 0.125], rot: [Math.PI, 0, 0], type: 4, hull: 0 });
  return k.build();
}
function duckGeo() {
  const k = new Kit(), y = '#ffd60a';
  k.ball([0.46, 0.3, 0.52], { color: y, at: [0, 0.24, -0.06], gloss: 0.7, seg: [20, 14], hull: 1.4 });
  k.add(new THREE.ConeGeometry(0.2, 0.42, 12), { color: y, at: [0, 0.46, -0.52], rot: [-0.7, 0, 0], gloss: 0.4 });
  for (const s of [-1, 1]) k.ball([0.08, 0.17, 0.3], { color: '#ffb800', at: [s * 0.42, 0.31, -0.1], rot: [0.35, 0, s * 0.25], gloss: 0.5 });
  k.ball(0.32, { color: y, at: [0, 0.72, 0.12], gloss: 0.7, seg: [20, 14], hull: 1.3 });
  k.ball([0.2, 0.06, 0.18], { color: '#ff7a1a', at: [0, 0.63, 0.44], gloss: 0.8 }); k.ball([0.16, 0.05, 0.13], { color: '#e85a08', at: [0, 0.575, 0.42] });
  for (const s of [-1, 1]) { k.add(soapGeo(0.155, 0.1, 0.05, 0.7, 16), { color: '#14102e', at: [s * 0.16, 0.8, 0.4], rot: [0, s * 0.3, 0], gloss: 1, hull: 0.5 }); k.ball([0.05, 0.022, 0.012], { color: '#8ff3ff', at: [s * 0.16 - 0.05, 0.835, 0.452], rot: [0, 0, 0.6], type: 4, hull: 0 }); }
  k.add(cyl(0.02, 0.02, 0.14, 6), { color: '#14102e', at: [0, 0.83, 0.43], rot: [0, 0, Math.PI / 2], hull: 0 });
  k.ball([0.05, 0.13, 0.05], { color: y, at: [0.02, 1.06, 0.06], rot: [-0.5, 0, 0.2] }); k.ball([0.045, 0.1, 0.045], { color: y, at: [-0.05, 1.03, 0.04], rot: [-0.7, 0, 0.6] });
  return k.build();
}
function crestGeo() {
  const k = new Kit(); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++) { const u = i / 29 * 2 - 1; k.ball(0.5 + r() * 0.35, { at: [u * 6.6, 0.25 + r() * 0.25, u * u * 2.6 + r() * 0.3], type: 2, seg: [10, 7] }); if (i % 2) k.ball(0.3 + r() * 0.28, { at: [u * 6.5, 0.85 + r() * 0.35, u * u * 2.6 - 0.15], type: 2, seg: [9, 6] }); }
  return k.build();
}

// THE BIG ONE: a wave of foam from bank to bank, hollow in front, its lip falling over you
const wallTop = x => 1 + 0.10 * Math.sin(x * 0.55 + 0.6) + 0.05 * Math.sin(x * 1.7);
function wallGeo() {
  const k = new Kit(), prof = new THREE.CatmullRomCurve3([[3.4, -0.6], [1.5, 0.4], [0.2, 1.9], [-0.5, 3.8], [-0.3, 5.7], [0.8, 7.3], [2.4, 8.0], [3.7, 7.5], [4.2, 6.6]].map(p => new V3(0, p[1], p[0])));
  const nx = 56, ny = 26, pos = [], idx = []; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const on = (u, x) => { const p = prof.getPoint(u), t = wallTop(x); return [x, p.y * t, p.z * (0.8 + 0.2 * t) + x * x * 0.018]; };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pos.push(...on(j / ny, (i / nx * 2 - 1) * 11.5));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  k.add(g, { type: 6, hull: 0 });
  for (let i = 0; i < 46; i++) { const x = (i / 45 * 2 - 1) * 11.6, p = on(0.97, x), R = 0.62 + r() * 0.5; k.ball(R, { at: [p[0], p[1] + r() * 0.3, p[2]], type: 2, seg: [10, 7], hull: 2 }); if (i % 2) k.ball(R * 0.6, { at: [p[0], p[1] - 0.8 - r() * 0.9, p[2] + 0.25], type: 2, seg: [9, 6], hull: 2 }); if (i % 2 === 0) { const q = on(0.78, x); k.ball(0.75 + r() * 0.5, { at: [q[0], q[1] + 0.35, q[2] - 0.2], type: 2, seg: [10, 7], hull: 2 }); } }
  for (let i = 0; i < 30; i++) { const x = (i / 29 * 2 - 1) * 11.4; k.ball(0.5 + r() * 0.75, { at: [x, 0.35 + r() * 0.3, 2.9 + x * x * 0.018 + r()], type: 2, seg: [10, 7], hull: 1.6 }); }
  return k.build();
}

// ── shaders ──────────────────────────────────────────────────────────────────
const TOON_V = `
attribute vec3 aC, aB, aM; varying vec3 vC, vN, vW, vL; varying vec3 vM;
uniform float uT;
#ifdef BONES
uniform mat4 uB[${NB}];
#else
attribute vec3 iP; // phase, flash, grey
#endif
void main(){
  vec3 p = position, n = normal; vL = position; vC = aC; vM = aM;
#ifdef BONES
  mat4 m = uB[int(aB.x + .5)] * (1. - aB.z) + uB[int(aB.y + .5)] * aB.z;
#else
  mat4 m = instanceMatrix; float ph = iP.x;
  if (aB.x > .5 && aB.x < 2.5) { float s = aB.x < 1.5 ? 0. : 3.1416; p.y += max(0., sin(ph * 2. + s)) * .14; p.z += cos(ph * 2. + s) * .1; }
  else if (aB.x > 2.5 && aB.x < 3.5) { float a = uT * 9.; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)); p.xy = r * p.xy; n.xy = r * n.xy; }
  else if (aB.x > 3.5) { float a = sin(uT * 42. + ph) * .5 * (aB.x < 4.5 ? -1. : 1.); p.y += abs(p.x) * a; }
#endif
  vec4 w = m * vec4(p, 1.); vec3 wn = normalize(mat3(m) * n);
  if (aM.z > 0.) w.xyz += wn * aM.z * (.013 + .0016 * distance(cameraPosition, w.xyz));
  vN = wn; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const TOON_F = `
varying vec3 vC, vN, vW, vL; varying vec3 vM;
uniform vec3 uGrime, uRim, uFog, uInk, uDeep, uWater; uniform float uFlash, uT;
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), col = vC; float ty = vM.x;
  vec3 shade = vec3(.5, .36, .62);
  bool wall = ty > 5.5, warm = ty > 2.5 && !wall; if (wall) ty = 0.; if (warm && ty < 3.5) col *= uGrime * 1.25; if (ty > 4.5) ty = 3.;
  if (ty > .5 && ty < 1.5) col = mix(vec3(1.), vec3(.03, .1, 1.), smoothstep(-.12, .12, sin(vL.y * 46. + .9)));
  float d = dot(n, normalize(vec3(-.45, .75, .55))) * .5 + .5, ndv = max(0., dot(n, v));
  float band = smoothstep(.40, .45, d) * .62 + smoothstep(.70, .76, d) * .38;
  float rim = smoothstep(.52, .74, 1. - ndv) * smoothstep(-.35, .35, n.y + n.x * .5);
  if (ty > 1.5 && ty < 2.5) { // foam keeps its shadows cool and clean
    float e = dot(n, normalize(vec3(-.6, .78, .16))) * .5 + .5; col = mix(vec3(.24, .42, .82), vec3(.56, .79, 1.), smoothstep(.36, .43, e)); col = mix(col, vec3(1.), smoothstep(.60, .66, e)); col += uRim * rim * .25;
  } else if (ty < 3.5) {
    col = mix(col * shade, col * 1.06, band);
    col += (warm ? vec3(.42, .22, .10) : uRim * .42) * rim;
    float s = dot(n, normalize(normalize(vec3(-.45, .75, .55)) + v)); col += vM.y * .55 * smoothstep(.955, .97, s);
  }
  if (wall) { // water sucked up the face, and foam torn into strings by it
    float x = vL.x, y = vL.y, w = sin(x * 1.9 + sin(y * .8 + x * .6) * 1.1) + .6 * sin(x * 4.3 - y * .5 + 2.) + .35 * sin(y * 2.6 - uT * 9. + x * 1.3);
    col = mix(uDeep, uWater, smoothstep(.5, 3., y)); col = mix(col, uWater * 1.5 + uRim * .22, smoothstep(3.6, 4.1, y + w * .35)); col = mix(col, uWater * 1.2 + uRim * .5, smoothstep(5.4, 5.8, y + w * .3));
    float foam = smoothstep(.95, 1.1, w + smoothstep(4., 8., y) * .5); foam = max(foam, smoothstep(6.6, 6.8, y + w * .5)); foam = max(foam, 1. - smoothstep(1., 1.25, y - w * .3));
    col = mix(col, mix(vec3(.62, .84, 1.), vec3(1.), smoothstep(1.1, 1.5, w + y * .06)), foam);
  }
  if (vM.z > 0.) col = uInk;
  col = mix(col, vec3(1.), uFlash);
  float dist = length(cameraPosition - vW); col = mix(col, uFog, smoothstep(26., 70., dist) * (wall ? .4 : .18));
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const BUB_V = `
attribute vec4 iP; varying vec3 vN, vV, vO; varying vec4 vP; varying float vD; uniform float uT;
void main(){
  vec3 n = normal; float ph = iP.x;
  float w = sin(n.y * 3. + ph * 1.3 + uT * 2.) * .5 + sin(n.x * 3.4 - uT * 2.6 + ph) * .5;
  vec3 p = position * (1. + w * .055); p.y *= 1. + sin(uT * 3.1 + ph) * .05; p.xz *= 1. - sin(uT * 3.1 + ph) * .035;
  vec4 mv = viewMatrix * instanceMatrix * vec4(p, 1.);
  vN = normalize(normalMatrix * mat3(instanceMatrix) * n); vV = -mv.xyz; vO = n; vP = iP; vD = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const BUB_F = `
varying vec3 vN, vV, vO; varying vec4 vP; varying float vD; uniform float uT; uniform vec3 uBub, uFog;
void main(){
  vec3 n = normalize(vN), v = normalize(vV); float ndv = max(0., dot(n, v)), f = 1. - ndv;
  float sw = sin(vO.y * 5. + sin(vO.x * 4. + uT * .9 + vP.x) * 1.6 + uT * .7) + .6 * sin(vO.z * 7. - uT * .8 + vO.y * 3.);
  vec3 film = .5 + .5 * cos(6.2832 * (f * 1.15 + sw * .16 + vP.x * .13 + vec3(0., .36, .68)));
  vec3 col = mix(uBub, film, .78); col = mix(col, col * col * vec3(.75, .95, 1.15), .75);
  float body = .42 + .42 * smoothstep(.2, .75, f) * (.6 + .4 * sw) + .16 * smoothstep(.5, 1.3, sw), edge = smoothstep(.56, .70, f) * (1. - smoothstep(.965, 1., f) * .35);
  edge *= .8 + .2 * sw; float a = clamp(body + edge * .85, 0., 1.);
  col = mix(col, mix(uBub, vec3(1.), .3) * 1.1, edge * .5);
  col = mix(col, mix(uBub * vec3(.05, .22, .75), vec3(.55, .1, .8), .5 + .5 * sin(vO.y * 3. + vO.x * 4. + uT)), smoothstep(.76, .88, f) * .9); a = max(a, smoothstep(.76, .88, f) * .95);
  // lit: a lamp inside
  float core = pow(ndv, 2.4);
  col = mix(col, mix(vec3(1.1, .74, .04), vec3(2., 1.85, 1.3), smoothstep(.12, .7, core)), vP.y * .9); a = mix(a, max(a, .9 + .1 * core), vP.y);
  // a window, and its small reflection on the far side
  float h1 = dot(n, normalize(vec3(-.48, .58, .66))), h2 = dot(n, normalize(vec3(.52, -.5, .69)));
  float hi = smoothstep(.925, .945, h1) + smoothstep(.972, .982, h2) * .8 + smoothstep(.55, .62, dot(n, normalize(vec3(-.55, .62, .42)))) * edge * .4;
  col = mix(col, vec3(1.25), clamp(hi, 0., 1.)); a = max(a, clamp(hi, 0., 1.) * .97);
  float g = dot(col, vec3(.33)) * .5; col = mix(col, vec3(g * 1.05, g, g * .95), vP.z);
  col = mix(col, uFog, smoothstep(30., 75., vD) * .3); a *= vP.w;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= a;
}`;
// Billboards. 0 drop 1 bubble 2 puff 3 film ring 4 grime 5 sparkle 6 streak 7 beam 8 halo star
const PAR_V = `
attribute vec4 iA, iC, iD; attribute vec3 iV; varying vec2 vU; varying vec4 vC, vD;
void main(){
  vU = position.xy; vC = iC; vD = iD; vec4 mv = viewMatrix * vec4(iA.xyz, 1.); vec2 q = position.xy * iA.w;
  if (iD.x > 5.5 && iD.x < 6.5) { vec4 e = viewMatrix * vec4(iA.xyz - iV, 1.); vec2 d = normalize((mv.xy / mv.z - e.xy / e.z) + 1e-5); mv = mix(mv, e, position.y * .5 + .5); mv.xy += vec2(-d.y, d.x) * position.x * iA.w; }
  else if (iD.x > 6.5 && iD.x < 7.5) { mv.x += position.x * iA.w; vec4 u = viewMatrix * vec4(0., 1., 0., 0.); mv.xyz += u.xyz * (position.y * .5 + .5) * iV.y; }
  else { float c = cos(iD.y), s = sin(iD.y); mv.xy += mat2(c, s, -s, c) * q; }
  if (abs(iD.x - 3.) < .5 || abs(iD.x - 8.) < .5) mv.xyz *= 1. - min(.4, iA.w * .7 / length(mv.xyz)); // the ray stays, the water stops cutting it
  if (iD.x < 5.5) vC.a *= smoothstep(1.2, 2.8, -mv.z); // nothing smears across the lens
  gl_Position = projectionMatrix * mv; if (abs(iD.x - 3.) < .5) gl_Position.z = -.9 * gl_Position.w; // a pop is never half under water
}`;
const PAR_F = `
varying vec2 vU; varying vec4 vC, vD;
void main(){
  float r = length(vU), t = vD.x, a = 0., add = 0.; vec3 c = vC.rgb;
  if (t < .5) { a = 1. - smoothstep(.86, 1., r); c = mix(c, c * vec3(.42, .66, .95), smoothstep(.68, .8, length(vU - vec2(-.2, .25)))); c = mix(c, vec3(1.), 1. - smoothstep(.2, .28, length(vU - vec2(-.32, .36)))); }
  else if (t < 1.5) { a = smoothstep(.62, .86, r) * (1. - smoothstep(.92, 1., r)) + .12 * (1. - step(1., r)); vec3 f = .5 + .5 * cos(6.283 * (vU.y * .5 + vD.w + vec3(0., .36, .68))); c = mix(c, f, .4) * 1.1; float h = 1. - smoothstep(.16, .24, length(vU - vec2(-.35, .4))); a = max(a, h); c = mix(c, vec3(1.2), h); }
  else if (t < 2.5) { float an = atan(vU.y, vU.x), e = .74 + .22 * abs(sin(an * 3. + vD.w * 9.)); a = 1. - smoothstep(e - .05, e, r); float d = vU.y - vU.x * .5; c = mix(vec3(.5, .74, 1.), vec3(1.), smoothstep(-.35, -.15, d)) * mix(vec3(1.), c, .5); }
  else if (t < 3.5) { float w = mix(.24, .05, vD.z), e = .93 + .04 * sin(atan(vU.y, vU.x) * 6. + vD.w * 7.); a = smoothstep(e - w, e - w * .4, r) * (1. - smoothstep(e - .02, e + .03, r)); vec3 f = .5 + .5 * cos(6.283 * (atan(vU.y, vU.x) * .32 + vD.w + r + vec3(0., .36, .68))); c = mix(c, f * 1.25, .5); add = .35; }
  else if (t < 4.5) { float an = atan(vU.y, vU.x), e = .78 + .18 * sin(an * 3. + vD.w * 9.); a = 1. - smoothstep(e - .05, e, r); c = mix(c, c * .35, smoothstep(e - .26, e - .18, r)); c = mix(c, c * 1.7 + .1, 1. - smoothstep(.12, .2, length(vU - vec2(-.22, .28)))); }
  else if (t < 5.5) { vec2 q = abs(vU); float s = max(0., 1. - (q.x * q.y * 26. + r)); a = smoothstep(0., .35, s); c *= 1.5; add = .8; }
  else if (t < 6.5) { a = (1. - abs(vU.x)) * smoothstep(-1., -.4, vU.y) * (1. - smoothstep(.0, 1., vU.y)); add = .5; }
  else if (t < 7.5) { float y = vU.y * .5 + .5, w = 1. - abs(vU.x); a = (smoothstep(0., .9, w) * .5 + smoothstep(.55, .9, w) * .5) * pow(1. - y, 1.1); c = mix(c * 1.25, vec3(1.4, 1.25, .8), smoothstep(.7, 1., w) * (1. - y)); a = min(1., a * 1.5); c = mix(vec3(1., .70, .06), c, smoothstep(.1, .5, w)); add = .15; }
  else if (t > 8.5) { // far-off grime: a dark, jagged patch with a hot edge, so it reads before its face does
    float an = atan(vU.y, vU.x), e = .70 + .26 * abs(fract(an / 6.2832 * 9.) * 2. - 1.); a = 1. - smoothstep(e - .04, e, r); c = mix(vec3(.05, .01, .07), c, smoothstep(e - .17, e - .13, r)); }
  else { // a turning ring of dashes and a round glow: never points, points are for what hurts
    float an = atan(vU.y, vU.x), seg = abs(fract(an / 6.2832 * 7.) - .5) * 2., rr = abs(r - .84), dash = max(rr / .075, (seg - .62) / .16);
    float ink = 1. - smoothstep(1.35, 1.6, dash), on = 1. - smoothstep(.75, 1., dash), glow = .62 * (1. - smoothstep(.45, .98, r)) * smoothstep(.36, .5, r);
    a = max(ink, glow); c = mix(mix(vec3(1., .80, .16), vec3(.16, .05, .34), ink), vec3(1.15, .88, .10), on); add = .25 * (1. - ink); }
  a *= vC.a; if (a < .004) discard;
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= a; gl_FragColor.a = a * (1. - add);
}`;
// Marks lying on the water, tilted to it. 0 shadow + foam collar, 1 splash ring, 2 warm shadow only, 3 height target
const DEC_V = `
attribute vec4 iA, iD; attribute vec2 iS; attribute vec3 iC; varying vec2 vU; varying vec4 vD; varying vec3 vC;
void main(){ vU = position.xy; vD = iD; vC = iC; vec2 q = position.xy * iA.w; vec3 w = iA.xyz + vec3(q.x, q.x * iS.x + q.y * iS.y + .045, q.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const DEC_F = `
varying vec2 vU; varying vec4 vD; varying vec3 vC; uniform float uT;
void main(){
  float r = length(vU), an = atan(vU.y, vU.x), a, k = vD.z; vec3 c = vC;
  float wob = sin(an * 7. + uT * 2. + vD.w * 6.) * .04 + sin(an * 13. - uT * 3. + vD.w) * .025;
  if (vD.x < .5) { float ring = smoothstep(.66 + wob, .71 + wob, r) * (1. - smoothstep(.88 + wob, .93 + wob, r)); ring *= .8 + .2 * sin(an * 9. + vD.w * 5. + uT); float sh = (1. - smoothstep(.45, .8, r)) * .62; a = max(ring * .95, sh); c = mix(vec3(.01, .01, .06), vC, step(sh, ring * .95)); }
  else if (vD.x < 1.5) { float w = mix(.2, .03, k); a = smoothstep(.92 - w + wob, .96 - w * .6 + wob, r) * (1. - smoothstep(.93 + wob, .98 + wob, r)); a *= smoothstep(-.5, .3, sin(an * 11. + vD.w * 9.) + sin(an * 5. - vD.w * 4.) * .6 + 1.1 - k * 1.4); }
  else { float ring = smoothstep(.74, .78, r) * (1. - smoothstep(.92, .96, r)) * step(0., sin(an * 6. + uT * 3.)); a = max((1. - smoothstep(.3, .62, r)) * .7, ring * .9); c = mix(vec3(.02, .0, .04), vC, ring); }
  a *= vD.y; if (a < .01) discard; gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SCARF_V = `
attribute vec3 aT; attribute vec2 aU; varying vec2 vU; varying float vS;
void main(){ vec3 v = cameraPosition - position, s = cross(aT, v); float l = length(s); s = l > .001 ? s / l : vec3(1., 0., 0.); s = normalize(s + vec3(.0, .25, .0)); if (s.y < 0.) s = -s;
  float w = mix(.075, .17, smoothstep(0., .6, aU.y)); vU = aU; vS = dot(normalize(aT), vec3(.0, 1., 0.)); gl_Position = projectionMatrix * viewMatrix * vec4(position + s * aU.x * w, 1.); }`;
const SCARF_F = `
varying vec2 vU; varying float vS; uniform vec3 uInk, uRim; uniform float uFlash;
void main(){
  float fr = step(.93, vU.y) * step(.15, sin(vU.x * 14.)); if (fr > .5) discard;
  vec3 c = mix(vec3(.62, .0, .10), vec3(1., .035, .07), smoothstep(-.32, -.22, vS + vU.x * .28)); c = mix(c, vec3(1., .22, .2), smoothstep(.25, .32, vS + vU.x * .2) * .7);
  float b = step(.74, vU.y) * step(vU.y, .80) + step(.85, vU.y) * step(vU.y, .91); c = mix(c, vec3(1.), b);
  c = mix(c, uInk, smoothstep(.80, .86, abs(vU.x))); c = mix(c, vec3(1.), uFlash); gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const WAKE_F = `
varying vec2 vU; varying float vA; uniform vec3 uFoam;
float h(vec2 p){ p.y = mod(p.y, 97.); return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 1.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); float r = h(i + g); d = min(d, length(g + vec2(r, fract(r * 57.)) - f) - r * .22); } return d; }
void main(){
  float age = vU.y, e = abs(vU.x) + (.09 * sin(vA * 4.3 + vU.x * 2.) + .07 * sin(vA * 9.7 - vU.x * 3.)) * (.4 + age) + .08; vec2 p = vec2(vU.x * (1.6 + age * 2.4), vA) * 3.4;
  float c = cell(p), edge = smoothstep(.55, .8, e) * (1. - smoothstep(.93, 1., e)), mid = (1. - smoothstep(.2, .75, e));
  float a = step(c, .16 + .5 * edge + mid * .30 * (1. - age)) * smoothstep(1., .9, e); a *= (1. - age * age) * .85;
  if (a < .01) discard; gl_FragColor = vec4(mix(uFoam * vec3(.72, .88, 1.), uFoam, step(c, .12 + .3 * edge)), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const WAKE_V = `attribute vec2 aU; attribute float aA; varying vec2 vU; varying float vA; void main(){ vU = aU; vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

// ── springs ──────────────────────────────────────────────────────────────────
const PN = ['hipY', 'hipX', 'hipZ', 'yaw', 'pitch', 'roll', 'hYaw', 'hPitch', 'hRoll', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'bRoll', 'bPitch', 'bYaw', 'sq', 'foam', 'fx', 'fz'];
const PI = Object.fromEntries(PN.map((n, i) => [n, i]));
const STIFF = { hipY: [260, 0.55], sq: [320, 0.32], foam: [70, 0.35], fx: [150, 0.2], fz: [150, 0.2], bRoll: [170, 0.6], bYaw: [130, 0.7], hYaw: [120, 0.7], roll: [130, 0.55] };

export function createCast({ scene, quality = 'high' }) {
  const group = new THREE.Group(); group.name = 'cast'; scene.add(group);
  const trash = [], keep = x => (trash.push(x), x);
  let q = quality, wave = -1, clock = 0;
  const U = { uT: { value: 0 }, uGrime: { value: lin('#8a5a1c') }, uRim: { value: lin('#35e8d8') }, uFog: { value: lin('#7a1f7d') }, uInk: { value: lin('#1b0a38') }, uBub: { value: lin('#8ff3ff') }, uFoam: { value: lin('#eafcff') }, uDeep: { value: lin('#062a52') }, uWater: { value: lin('#0e7fb0') } };
  const flash = { value: 0 }, noFlash = { value: 0 }, bones = Array.from({ length: NB }, () => new THREE.Matrix4());
  const shader = (v, f, extra = {}, u = {}) => keep(new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...U, uFlash: noFlash, ...u }, ...extra }));
  const mesh = (g, m, order = 0) => { const o = new THREE.Mesh(keep(g), m); o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };

  const jack = mesh(jackGeo(), shader(TOON_V, TOON_F, { defines: { BONES: 1 } }, { uB: { value: bones }, uFlash: flash }), 2);

  // solid things, instanced
  const toon = shader(TOON_V, TOON_F), CAP = 24, M4 = new THREE.Matrix4();
  const solid = geo => { const g = keep(geo), m = new THREE.InstancedMesh(g, toon, CAP); m.iP = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', m.iP); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; group.add(m); return m; };
  const solids = { crawler: solid(crawlerGeo()), spike: solid(spikeGeo()), dart: solid(dartGeo()), boost: solid(duckGeo()) };
  const crest = solid(crestGeo()), wall = solid(wallGeo());

  const BCAP = 34, bubG = keep(new THREE.SphereGeometry(1, 28, 20)), bubP = new THREE.InstancedBufferAttribute(new Float32Array(BCAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
  bubG.setAttribute('iP', bubP);
  const pre = { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const bub = new THREE.InstancedMesh(bubG, shader(BUB_V, BUB_F, pre), BCAP); bub.frustumCulled = false; bub.renderOrder = 6; bub.count = 0; group.add(bub);

  // instanced quads
  const quad = (cap, defs, mat, order) => {
    const g = keep(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = {}; for (const [n, s] of defs) { at[n] = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, at[n]); }
    g.instanceCount = 0; const m = mesh(g, mat, order); m.at = at; m.cap = cap; return m;
  };
  const send = (m, n) => { m.geometry.instanceCount = n; m.visible = n > 0; for (const k in m.at) { const a = m.at[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };
  const PCAP = 560, PX = 56, par = quad(PCAP + PX, [['iA', 4], ['iC', 4], ['iD', 4], ['iV', 3]], shader(PAR_V, PAR_F, { ...pre, side: THREE.DoubleSide }), 8);
  const DCAP = 72, dec = quad(DCAP, [['iA', 4], ['iD', 4], ['iS', 2], ['iC', 3]], shader(DEC_V, DEC_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 1);

  // ── particles: struct of arrays, dead ones swapped out ──
  const S_ = 17, pd = new Float32Array(PCAP * S_); let pn = 0;           // x y z vx vy vz size grow r g b type rot spin life max grav
  function puff(type, x, y, z, vx, vy, vz, size, grow, col, life, grav) {
    if (pn >= (q === 'low' ? 230 : PCAP)) return;
    const o = pn++ * S_; pd[o] = x; pd[o + 1] = y; pd[o + 2] = z; pd[o + 3] = vx; pd[o + 4] = vy; pd[o + 5] = vz; pd[o + 6] = size; pd[o + 7] = grow; pd[o + 8] = col.r; pd[o + 9] = col.g; pd[o + 10] = col.b;
    pd[o + 11] = type; pd[o + 12] = rnd(TAU); pd[o + 13] = rnd(4, -4); pd[o + 14] = pd[o + 15] = life; pd[o + 16] = grav;
  }
  const RINGS = 18, rg = new Float32Array(RINGS * 8); let rp = 0;         // x z lane size life max  (they ride away with the water)
  function ring(x, z, size, life, warm = 0) { const o = (rp++ % RINGS) * 8; rg[o] = x; rg[o + 1] = z; rg[o + 2] = size; rg[o + 3] = rg[o + 4] = life; rg[o + 5] = warm; rg[o + 6] = Math.random(); }
  const WHITE = lin('#ffffff'), GOLD = lin('#ffcf3a'), YEL = lin('#ffd60a'), CREAM = lin('#ffe2a0'), RUST = lin('#d63a12'), HOT = lin('#ff5a1f');
  const cap = n => q === 'low' ? Math.ceil(n * 0.5) : n;
  function spray(type, n, x, y, z, sp, up, size, col, life = 0.6, grav = 12, flat = 1) { n = cap(n); for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * TAU, s = sp * rnd(1.15, 0.55); puff(type, x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12, Math.cos(a) * s, up * rnd(1.2, 0.4), Math.sin(a) * s * flat, size * rnd(1.35, 0.6), 0, col, life * rnd(1.2, 0.7), grav); } }

  // ── scarf: two tails of rope that remember where he was ──
  const SN = 15, TAILS = [{ len: 0.128, off: 0.05 }, { len: 0.08, off: -0.06 }], sp = TAILS.map(() => Array.from({ length: SN }, () => ({ p: new V3(), o: new V3() })));
  const sg = new THREE.BufferGeometry(), sv = SN * 2 * 2, sPos = new THREE.BufferAttribute(new Float32Array(sv * 3), 3), sTan = new THREE.BufferAttribute(new Float32Array(sv * 3), 3), sU = new Float32Array(sv * 2), sI = [];
  for (let t = 0; t < 2; t++) for (let i = 0; i < SN; i++) { const o = (t * SN + i) * 2; sU.set([-1, i / (SN - 1), 1, i / (SN - 1)], o * 2); if (i < SN - 1) sI.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  sg.setAttribute('position', sPos); sg.setAttribute('aT', sTan); sg.setAttribute('aU', new THREE.BufferAttribute(sU, 2)); sg.setIndex(sI);
  const scarf = mesh(sg, shader(SCARF_V, SCARF_F, { side: THREE.DoubleSide }, { uFlash: flash }), 3); let scarfReady = false;

  // ── wake: where the board has been, carried back by the water ──
  const WN = 22, wk = new Float32Array(WN * 3), wg = new THREE.BufferGeometry(), wPos = new THREE.BufferAttribute(new Float32Array(WN * 6), 3), wA = new THREE.BufferAttribute(new Float32Array(WN * 2), 1), wU = new Float32Array(WN * 4), wI = [];
  for (let i = 0; i < WN; i++) { wU.set([-1, i / (WN - 1), 1, i / (WN - 1)], i * 4); if (i < WN - 1) wI.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  wg.setAttribute('position', wPos); wg.setAttribute('aA', wA); wg.setAttribute('aU', new THREE.BufferAttribute(wU, 2)); wg.setIndex(wI);
  const wake = mesh(wg, shader(WAKE_V, WAKE_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 1);

  // ── Jack's puppet ──
  const o3 = (p) => { const o = new THREE.Object3D(); if (p) p.add(o); return o; };
  const root = o3(), tum = o3(root), body = o3(tum), board = o3(body), hips = o3(body), chest = o3(hips), head = o3(chest), foam = o3(head);
  tum.position.y = 0.75; body.position.y = -0.75; chest.position.y = 0.06; head.position.y = 0.44;
  const X = new Float32Array(PN.length), XV = new Float32Array(PN.length), XT = new Float32Array(PN.length), XK = PN.map(n => STIFF[n] || [150, 0.62]);
  const set = (n, v) => { XT[PI[n]] = v; }, kick = (n, v) => { XV[PI[n]] += v; }, jump = (n, v) => { X[PI[n]] = v; }, get = n => X[PI[n]];
  const hands = (lx, ly, lz, rx, ry, rz) => { XT[PI.lx] = lx; XT[PI.ly] = ly; XT[PI.lz] = lz; XT[PI.rx] = rx; XT[PI.ry] = ry; XT[PI.rz] = rz; };
  const J = { x: 0, y: 0, lean: 0, vx: 0, tHurt: 9, tWash: 9, tLand: 9, tJump: 9, tDuck: 9, spin: 0, peak: false, air: 0, over: 0, last: -1, sprayAcc: 0, mode: '', b1: new V3(), b2: new V3(), v1: new V3(), v2: new V3(), hop: 0, face: 2.55, fly: 0 };
  X[PI.foam] = 1; X[PI.hipY] = 0.36;

  const a = new V3(), b = new V3(), c = new V3(), d = new V3(), e = new V3(), hint = new V3(), wp = new V3(), tq = new THREE.Quaternion(), te = new THREE.Euler(), one = new V3(1, 1, 1), sc = new V3();
  // bone from A to B hanging down its own -y; shift slides the second half of the tube into place
  function seg(out, A, Bv, side, shift, L) {
    c.subVectors(A, Bv); const l = c.length() || 1e-4; c.multiplyScalar(1 / l); d.crossVectors(side, c); if (d.lengthSq() < 1e-6) d.set(1, 0, 0); d.normalize(); e.crossVectors(d, c).normalize();
    const s = l / L; out.set(d.x, c.x * s, -e.x, A.x, d.y, c.y * s, -e.y, A.y, d.z, c.z * s, -e.z, A.z, 0, 0, 0, 1);
    if (out.determinant() < 0) out.set(-d.x, c.x * s, -e.x, A.x, -d.y, c.y * s, -e.y, A.y, -d.z, c.z * s, -e.z, A.z, 0, 0, 0, 1);
    if (shift) out.multiply(M4.makeTranslation(0, shift, 0));
  }
  const mid = new V3(), ax = new V3();
  function limb(A, T, L, h, bu, bl, stretch) {
    ax.subVectors(T, A); let D = ax.length(); if (D > L * 1.995 && !stretch) { T.copy(A).addScaledVector(ax, L * 1.995 / D); D = L * 1.995; } ax.normalize();
    const half = Math.min(D / 2, L * 0.9975), hh = Math.sqrt(Math.max(0, L * L - half * half)); hint.copy(h).addScaledVector(ax, -h.dot(ax)); if (hint.lengthSq() < 1e-5) hint.set(0, 0, -1); hint.normalize();
    mid.copy(A).addScaledVector(ax, D / 2).addScaledVector(hint, hh); seg(bones[bu], A, mid, h, 0, L); seg(bones[bl], mid, T, h, L, L);
  }

  const RIGID = [['board', board], ['hips', hips], ['chest', chest], ['head', head], ['foam', foam]].map(([k, o]) => [bones[B[k]], o]), LOOSE = [[J.b1, J.v1, 0.33, 0.68, 0.16, 0.115], [J.b2, J.v2, -0.24, 0.8, 0.14, 0.075]], byDepth = (m, r) => m.depth - r.depth;
  function poseJack(S, dt) {
    const P = S.player, n = Math.max(1, Math.min(4, Math.ceil(dt / 0.012))), title = S.mode === 'title', over = S.mode === 'over', T = clock;
    for (const k of ['tHurt', 'tWash', 'tLand', 'tJump', 'tDuck']) J[k] += dt;
    let lane = P.lane, extra = 0, input = P.input || 0, ground = P.onGround, spin = 0, floating = P.floating, vz = P.vz || 0;
    const cyc = T % 11;
    if (title) { // he shows off when nobody is playing
      lane += Math.sin(T * 0.9) * 0.55; input = Math.cos(T * 0.9);
      if (cyc > 6 && cyc < 7.3) { const u = (cyc - 6) / 1.3; extra = 4 * u * (1 - u) * 1.9; ground = false; vz = (0.5 - u) * 20; spin = -TAU * sm(0.08, 0.92, u); if (J.hop !== 1) { J.hop = 1; kick('hipY', 3); splash(J.x, J.y, 10); } }
      else if (J.hop === 1) { J.hop = 0; land(); }
    }
    const nx = place(wp, lane, PLAYER_DEPTH, 0).x, h = heightAt(S.rows, lane, PLAYER_DEPTH);
    if (J.last < 0) { J.x = nx; J.last = 0; J.y = h; }
    const vx = clamp((nx - J.x) / Math.max(dt, 0.001), -14, 14); J.vx += (vx - J.vx) * ease(14, dt); J.x = nx;
    J.y += (h - J.y) * ease(ground ? 22 : 8, dt); const y = J.y + (P.up || 0) * big.up + extra;
    const lean = clamp(input * 0.55 + J.vx * 0.075, -1, 1); J.lean += (lean - J.lean) * ease(12, dt); const L = J.lean, al = Math.abs(L);
    const bob = Math.sin(T * 5.2) * 0.012, wind = T * 17;

    // riding: low, arms wide, the inside hand reaching for the water
    set('hipY', 0.35 - al * 0.075 + bob); set('hipX', L * 0.13); set('hipZ', 0.0); set('yaw', -0.5 - L * 0.15); set('pitch', 0.2 + al * 0.12); set('roll', -L * 0.42);
    set('hYaw', 0.45 - L * 0.3); set('hPitch', -0.1); set('hRoll', L * 0.25);
    hands(-0.52, 0.34 + L * 0.24 + bob * 2, -0.16, 0.52, 0.36 - L * 0.24 - bob * 2, -0.02);
    const sx = (heightAt(S.rows, lane + 0.3, PLAYER_DEPTH) - heightAt(S.rows, lane - 0.3, PLAYER_DEPTH)) / (0.6 * LANE_W), sz = (heightAt(S.rows, lane, PLAYER_DEPTH - 0.012) - heightAt(S.rows, lane, PLAYER_DEPTH + 0.012)) / (0.024 * K);
    set('bRoll', -L * 0.62 + (ground ? clamp(sx, -0.5, 0.5) * 0.5 : 0)); set('bYaw', -L * 0.5); set('bPitch', ground ? clamp(sz, -0.5, 0.5) * 0.7 + 0.05 : 0); set('sq', 0); set('foam', 1);
    const idle = T % 7;
    if (ground && al < 0.15 && idle > 5.2 && !title) { set('hYaw', idle < 6.1 ? 2.2 : -1.0); set('hPitch', 0); if (idle < 6.1) set('yaw', 0.05); }
    if (title) {
      if (cyc > 2.4 && cyc < 5.6) { set('yaw', 0.15); set('hYaw', 0.25); set('roll', 0.1); const w = Math.sin(T * 11) * 0.13; hands(-0.4, 0.1, -0.02, 0.5 + w, 0.62, 0.0); set('pitch', 0.02); set('hRoll', 0.2); }
      else if (cyc > 7.8) { const f = Math.sin(T * 7) * 0.03; set('pitch', -0.12); set('hipY', 0.39); hands(-0.48, 0.58 + f, -0.04, 0.48, 0.58 - f, -0.04); set('hPitch', 0.15); }
    }
    if (!ground) {
      set('bRoll', -L * 0.45); J.air += dt; J.fly = big.fly > 0.05 ? J.fly + dt : 0;
      if (J.fly) { // the big one: a full turn out of the lip, arms out over the bar, a look back at you, then down
        const u = J.fly, fl = Math.sin(T * 13) * 0.05; if (u < 0.95) spin = -TAU * sm(0.1, 0.95, u);
        if (u < 0.6) { set('hipY', 0.15); set('pitch', 0.95); set('hPitch', -0.7); hands(-0.5, 0.6, 0.1, 0.24, -0.16, -0.1); }
        else { set('hipY', 0.4); set('pitch', -0.18); set('hPitch', 0.12); set('roll', L * 0.35); set('bPitch', 0.35); set('bRoll', -0.35 - L * 0.4); hands(-0.62, 0.42 + fl, -0.05, 0.62, 0.42 - fl, -0.05); if (u > 1.15 && u < 2.1) { set('hYaw', 2.3); set('yaw', 0.25); hands(-0.6, 0.4, 0, 0.42 + Math.sin(T * 12) * 0.12, 0.68, 0); } }
      } else if (floating && vz > 5) { set('hipY', 0.15); set('pitch', 0.95); set('hPitch', -0.75); set('bPitch', 0.12); set('bRoll', -0.75); hands(-0.5, 0.55, 0.1, 0.24, -0.16, -0.1); } // the grab
      else if (floating) { const w = 0.34, k = T * 16; set('hipY', 0.38); set('pitch', 0.05 + Math.sin(k * 0.5) * 0.1); hands(-0.32, 0.36 + Math.sin(k) * w, Math.cos(k) * w, 0.32, 0.36 + Math.sin(k + 2.6) * w, Math.cos(k + 2.6) * w); set('bPitch', Math.sin(k * 0.5) * 0.18 + 0.1); set('hPitch', 0.12); }
      else if (vz > 0) { set('hipY', 0.45); set('pitch', -0.05); hands(-0.5, 0.55, -0.06, 0.5, 0.55, -0.06); set('bPitch', 0.4); set('sq', 0.07); }
      else { set('hipY', 0.29); set('pitch', 0.3); hands(-0.52, 0.56, 0.02, 0.52, 0.56, 0.02); set('bPitch', -0.12); set('sq', 0.06); }
      if (title) { set('hipY', 0.17); set('pitch', 0.8); set('hPitch', -0.6); hands(-0.5, 0.6, 0.1, 0.25, -0.14, -0.1); }
    } else J.air = J.fly = 0;
    if (J.tDuck < 0.22 && ground) { set('hipY', 0.1); set('pitch', 1.05); set('hPitch', -0.5); hands(-0.3, 0.42, -0.24, 0.3, 0.42, -0.24); }
    if (J.tWash < 1.5) { const f = Math.sin(T * 16) * 0.04; set('yaw', -0.15); set('pitch', -0.18); set('hPitch', 0.25); set('hipY', 0.41 + Math.abs(Math.sin(T * 8)) * 0.05); hands(-0.5, 0.56 + f, -0.05, 0.5, 0.56 - f, -0.05); set('hYaw', 0.1); }
    let roll = 0; const hurtU = J.tHurt / 0.75;
    if (hurtU < 1) { roll = -TAU * sm(0, 1, hurtU); const k = T * 24; hands(-0.4, 0.4 + Math.sin(k) * 0.3, Math.cos(k) * 0.3, 0.4, 0.4 + Math.cos(k) * 0.3, Math.sin(k) * 0.3); set('hipY', 0.2); extra += Math.sin(hurtU * Math.PI) * 0.75; }
    if (J.tHurt < 1.3) set('foam', 0.38);
    if (over) { set('sq', 0); set('hipY', 0.09); set('hipZ', 0.05); set('yaw', -0.35); set('pitch', 0.55 + Math.sin(T * 1.6) * 0.04); set('hPitch', 0.62); set('hYaw', 0.1); set('roll', 0.06); set('foam', 0.5); hands(-0.2, 0.0, -0.26, 0.2, 0.0, -0.26); set('bRoll', Math.sin(T * 1.3) * 0.08); }

    const ax_ = clamp((J.vx - (J.pvx || 0)) / Math.max(dt, 0.004), -60, 60); J.pvx = J.vx; set('fx', -ax_ * 0.004 - J.vx * 0.012); set('fz', 0.05 + S.speed * 0.25 + clamp(-vz * 0.004, -0.05, 0.05));
    for (let s = 0, hd = dt / n; s < n; s++) for (let i = 0; i < X.length; i++) { const [k, z] = XK[i]; XV[i] += (k * (XT[i] - X[i]) - 2 * z * Math.sqrt(k) * XV[i]) * hd; X[i] += XV[i] * hd; }
    X[PI.hipY] = clamp(X[PI.hipY], 0.05, 0.5); const sq = clamp(get('sq'), -0.3, 0.13);

    root.position.set(J.x, y + (hurtU < 1 ? Math.sin(hurtU * Math.PI) * 0.75 : 0), 0); root.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5).multiplyScalar(innerWidth < innerHeight ? 1.42 : 1.28);
    J.face += ((title ? 2.55 : over ? 2.7 : 0) - J.face) * ease(5, dt); root.rotation.y = J.face; // nobody playing: he turns round, so you meet him
    tum.rotation.set(roll ? Math.sin(hurtU * Math.PI) * 0.5 : 0, spin, roll); // a cartwheel: end over end hid him behind his own board
    board.rotation.set(get('bPitch'), get('bYaw'), get('bRoll'), 'YXZ');
    // hips sit over the board's own tilt, so he and it carve as one
    a.set(get('hipX'), 0.27 + get('hipY'), get('hipZ') - 0.05).applyEuler(te.set(get('bPitch') * 0.6, 0, get('bRoll') * 0.45)); hips.position.copy(a);
    hips.rotation.set(0, get('yaw') + get('bYaw') * 0.5, get('bRoll') * 0.3, 'YXZ'); chest.rotation.set(-get('pitch'), 0, get('roll'), 'YXZ');
    head.rotation.set(get('pitch') * 0.65 + get('hPitch') * -1, get('hYaw'), get('hRoll'), 'YXZ');
    const fs = Math.max(0.15, get('foam')), wob = Math.sin(T * 9) * 0.012; foam.scale.set(fs * (1 - wob), fs * (1 + wob + sq * 0.5), fs); foam.position.y = 0.2 * (1 - fs); foam.rotation.set(get('fz'), 0, get('fx'));
    root.updateMatrixWorld(true);
    for (const [m, o] of RIGID) m.copy(o.matrixWorld);
    for (let s = -1; s < 2; s += 2) {
      const l = s < 0; a.set(s * 0.115, -0.03, 0).applyMatrix4(hips.matrixWorld); b.set(s * 0.13, 0.36, l ? -0.3 : 0.16).applyMatrix4(board.matrixWorld);
      ax.set(s * 0.75, 0.1, -0.75).transformDirection(board.matrixWorld); hv.copy(ax); limb(a, b, LEG * 1.06, hv, l ? B.lLU : B.lRU, l ? B.lLL : B.lRL, true);
      a.set(s * 0.2, 0.33, 0).applyMatrix4(chest.matrixWorld); b.set(l ? get('lx') : get('rx'), l ? get('ly') : get('ry'), l ? get('lz') : get('rz')).applyMatrix4(chest.matrixWorld);
      hv.set(s * 0.3, -0.7, 0.55).transformDirection(chest.matrixWorld); limb(a, b, ARM * 1.06, hv, l ? B.aLU : B.aRU, l ? B.aLL : B.aRL, false);
      bones[l ? B.handL : B.handR].copy(chest.matrixWorld).setPosition(b);
    }
    // hurt: flicker by flashing white, and only blink out in the gaps, so you never lose him
    const inv = P.invuln > 0 && !over; flash.value = J.tHurt < 0.12 ? 0.9 : inv && !J.fly && Math.sin(T * 26) > 0.55 ? 0.4 : 0; jack.visible = scarf.visible = !(inv && !J.fly && J.tHurt > 0.75 && Math.sin(T * 40) < -0.75);
    J.wy = y;
  }
  const hv = new V3(); // knee and elbow hints

  function stepScarf(S, dt) {
    const w = 5 + S.speed * 34, n = 2, h = Math.min(dt, 0.04) / n, T = clock;
    for (let t = 0; t < 2; t++) {
      const R = sp[t], len = TAILS[t].len; a.set(TAILS[t].off, 0.44, 0.15).applyMatrix4(chest.matrixWorld);
      if (!scarfReady) for (let i = 0; i < SN; i++) { R[i].p.set(a.x, a.y + i * 0.03, a.z + i * len); R[i].o.copy(R[i].p); }
      for (let s = 0; s < n; s++) {
        R[0].p.copy(a);
        for (let i = 1; i < SN; i++) {
          const k = R[i], u = i / SN; const vx = (k.p.x - k.o.x) * 0.95, vy = (k.p.y - k.o.y) * 0.95, vz = (k.p.z - k.o.z) * 0.95; k.o.copy(k.p);
          const g = Math.sin(T * 7.5 - i * 0.62 + t * 2) * u, g2 = Math.sin(T * 5.1 - i * 0.5 + t);
          k.p.x += vx + (g * 26 + (t ? 7 : 11) * (1 - u * 0.4) + J.face * 9) * h * h; k.p.y += vy + (g2 * u * 15 + 2.6 - 0.5 * w * u * 0.2) * h * h; k.p.z += vz + w * (1.35 - J.face * 0.55) * h * h;
        }
        for (let it = 0; it < 5; it++) for (let i = 1; i < SN; i++) { const p0 = R[i - 1].p, p1 = R[i].p; b.subVectors(p1, p0); const l = b.length() || 1e-4, m = (l - len) / l; if (i > 1) { p0.addScaledVector(b, m * 0.5); p1.addScaledVector(b, -m * 0.5); } else p1.addScaledVector(b, -m); }
      }
      for (let i = 0; i < SN; i++) { const p = R[i].p, o = (t * SN + i) * 2; b.subVectors(R[Math.min(SN - 1, i + 1)].p, R[Math.max(0, i - 1)].p).normalize(); for (let s = 0; s < 2; s++) { sPos.setXYZ(o + s, p.x, p.y, p.z); sTan.setXYZ(o + s, b.x, b.y, b.z); } }
    }
    scarfReady = true; sPos.needsUpdate = sTan.needsUpdate = true;
  }

  const waterY = (S, x, z) => { const bd = bendAt(z); return heightAt(S.rows, clamp((x - bd.x) / LANE_W + 4, 0, LANES - 1), depthOf(z)) + bd.y; };
  function stepWake(S, dt) {
    const flow = Math.max(5, S.speed * K), wet = S.player.onGround && !J.hop, step = 0.3;
    J.wacc = (J.wacc || 0) + flow * dt;
    while (J.wacc > step) { J.wacc -= step; for (let i = WN - 1; i > 0; i--) { wk[i * 3] = wk[i * 3 - 3]; wk[i * 3 + 1] = wk[i * 3 - 2]; wk[i * 3 + 2] = wk[i * 3 - 1]; } J.wn = (J.wn || 0) + 1; wk[2] = J.wn; }
    wk[0] = J.x; wk[1] += ((wet ? 1 : 0) - wk[1]) * ease(20, dt);
    for (let i = 0; i < WN; i++) { const z = 0.55 + i * step + (i ? J.wacc : 0), u = i / (WN - 1), w = (0.32 + u * 1.15) * Math.max(0, wk[i * 3 + 1] * 1.25 - 0.25), x = wk[i * 3], yy = waterY(S, x, z) + 0.05; wPos.setXYZ(i * 2, x - w, yy, z); wPos.setXYZ(i * 2 + 1, x + w, yy, z); const v = wk[i * 3 + 2] * step - (i ? 0 : -J.wacc); wA.setX(i * 2, v); wA.setX(i * 2 + 1, v); }
    wPos.needsUpdate = wA.needsUpdate = true;
  }

  function splash(x, y, n, up = 5) { spray(0, n, x, y + 0.15, 0.1, 2.6, up, 0.085, U.uFoam.value, 0.6, 15); spray(2, n * 0.6, x, y + 0.1, 0.1, 2, up * 0.45, 0.16, WHITE, 0.45, 6); ring(x, 0.1, 1.5, 0.5); }
  function land(hard = 1) { jump('sq', -0.1 * hard); kick('sq', -3.2 * hard); kick('hipY', -3.4 * hard); J.tLand = 0; splash(J.x, J.y, 14 * hard, 4.5); }

  // ── the things, remembered by id so they can move and die properly ──
  const recs = [], pool = []; let front = 9, washT = 9;
  const rec = () => pool.pop() || { vel: new V3(), pos: new V3() };
  function burst(ev, x, y, z) {
    if (ev === 'orb' || ev === 'lit') {
      const L = ev === 'lit', col = L ? GOLD : U.uBub.value;
      puff(3, x, y, z, 0, 0, 1, 0.5, L ? 8.5 : 5.5, col, L ? 0.42 : 0.3, 0); if (L) { puff(3, x, y, z, 0, 0, 1, 0.3, 5, WHITE, 0.32, 0); puff(5, x, y, z, 0, 0, 0, 1.6, 4, GOLD, 0.24, 0); }
      spray(0, L ? 16 : 9, x, y, z, L ? 4.6 : 3.4, 3.4, 0.075, L ? GOLD : U.uBub.value, 0.55, 13); spray(1, L ? 9 : 5, x, y, z, 1.7, 2.2, 0.13, U.uBub.value, 0.95, -1); if (L) spray(5, 9, x, y, z, 3, 3.4, 0.24, GOLD, 0.7, 4);
      ring(x, z, L ? 2.4 : 1.4, 0.45);
    } else if (ev === 'boost') { spray(0, 16, x, y, z, 3.2, 6, 0.1, U.uFoam.value, 0.7, 14); spray(5, 8, x, y + 0.4, z, 2.4, 4, 0.24, YEL, 0.7, 5); spray(0, 8, x, y + 0.3, z, 2, 5, 0.08, YEL, 0.7, 13); ring(x, z, 2.2, 0.5); }
    else if (ev === 'crawler') { spray(4, 14, x, y + 0.15, z, 4, 4.6, 0.15, grimeC, 0.65, 15); spray(2, 9, x, y + 0.1, z, 3, 1.6, 0.24, WHITE, 0.5, 3); ring(x, z, 2.1, 0.45); }
    else { spray(4, 10, x, y + 0.3, z, 3.6, 4.5, 0.12, ev === 'dart' ? RUST : CREAM, 0.6, 15); }
  }
  const grimeC = new THREE.Color();
  function events(S) {
    for (const ev of S.events) {
      const lane = ev.lane ?? S.player.lane, dep = ev.depth ?? PLAYER_DEPTH; place(wp, lane, dep, 0); wp.y += heightAt(S.rows, lane, dep); const { x, y, z } = wp;
      switch (ev.type) {
        case 'jump': jump('hipY', 0.17); kick('hipY', 5.5); jump('sq', -0.2); kick('sq', 2.2); J.tJump = 0; splash(x, y, 9, 4); break;
        case 'peakjump': jump('hipY', 0.12); kick('hipY', 5); kick('sq', 2.5); J.tJump = 0; J.peak = true; // a plume as tall as he goes
          for (let i = 0, m = cap(30); i < m; i++) { const r = rnd(0.45), an = rnd(TAU); puff(i % 3 ? 2 : 0, x + Math.cos(an) * r, y + 0.1, 0.25 + Math.sin(an) * r, Math.cos(an) * 1.1, rnd(13, 4), Math.sin(an) * 1.1, i % 3 ? rnd(0.3, 0.16) : 0.1, 0.12, i % 3 ? WHITE : U.uFoam.value, rnd(0.9, 0.5), 15); }
          spray(5, 6, x, y + 0.6, z, 2, 7, 0.26, U.uRim.value, 0.7, 8); ring(x, 0.2, 2.8, 0.6); break;
        case 'land': land(ev.big ? 1.4 : 1); J.peak = false; break;
        case 'collect': case 'lit': cause('orb', lane, dep, 'pop', ev.type === 'lit' ? 'lit' : 'orb', x, y + 0.7, z); kick('foam', 1.6); break;
        case 'boost': cause('boost', lane, dep, 'duck', 'boost', x, y + 0.3, z); kick('sq', 4); break;
        case 'stomp': cause('crawler', lane, dep, 'splat', 'crawler', x, y, z); kick('sq', -3); break;
        case 'miss': cause('orb', lane, dep, 'grey', '', x, y, z); break;
        case 'hurt': case 'over': if (J.tHurt > 0.3) { J.tHurt = 0; cause(ev.kind || '', lane, dep, 'smash', ev.kind || 'spike', x, y + 0.4, z); const hy = J.wy + 1.4; jump('foam', 0.3); spray(2, 20, J.x, hy, 0, 3.6, 4.4, 0.21, WHITE, 0.85, 7); spray(1, 6, J.x, hy, 0, 2, 2.6, 0.15, U.uBub.value, 1.1, -1); splash(J.x, J.y, 12); } break;
        case 'wash': J.tWash = 0; washT = 0; front = PLAYER_DEPTH; ring(x, 0, 6, 0.7); ring(x, 0, 3.4, 0.5); spray(2, 26, x, y + 0.2, 0, 7, 4, 0.3, WHITE, 0.8, 8); spray(5, 10, x, y + 1.2, 0, 3, 5, 0.3, GOLD, 0.9, 4); kick('hipY', 4); break;
        case 'wave': spray(5, 8, J.x, J.wy + 1.6, 0, 2.4, 3.6, 0.22, U.uRim.value, 0.8, 4); break;
        case 'near': spray(5, 3, J.x, J.wy + 1, 0, 2.2, 2, 0.16, WHITE, 0.35, 0); break;
        case 'start': J.tHurt = 9; jump('sq', -0.15); kick('hipY', 4); splash(J.x, J.y, 12); break;
      }
    }
  }
  // the thing an event is about: nearest of its kind, dying or not
  function cause(kind, lane, dep, how, fx, x, y, z) {
    let best = null, bd = 1.6; for (const r of recs) if (!r.how && (!r.seen || how === 'grey') && (!kind || r.kind === kind)) { const dd = Math.abs(r.lane - lane) + Math.abs(r.depth - dep) * 8; if (dd < bd) { bd = dd; best = r; } }
    if (best) { best.how = how; best.age = 0; x = best.pos.x; z = best.pos.z; y = best.pos.y + best.wy + (kind === 'orb' ? 0.7 + best.up * (best.up > 0.6 ? big.up : 1) : 0.2); } if (fx) burst(fx, x, y, z);
  }

  const cnt = { crawler: 0, spike: 0, dart: 0, boost: 0 }; let bn = 0, dn = 0, xn = 0;
  function putSolid(m, i, x, y, z, rx, ry, rz, sx, sy, sz, ph) { M4.compose(wp.set(x, y, z), tq.setFromEuler(te.set(rx, ry, rz)), sc.set(sx, sy, sz)); m.setMatrixAt(i, M4); m.iP.setXYZ(i, ph, 0, 0); }
  function putBub(x, y, z, r, ph, lit, grey, al, sy = 1) { if (bn >= BCAP) return; const m = bub.instanceMatrix.array, o = bn * 16; m.fill(0, o, o + 16); m[o] = r; m[o + 5] = r * sy; m[o + 10] = r; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1; bubP.setXYZW(bn++, ph, lit, grey, al); }
  function putDec(S, type, x, y, z, size, al, age, seed, col, slope = true) {
    if (dn >= DCAP) return; let sx = 0, sz = 0; if (slope) { const r = Math.min(size, 0.6); sx = (waterY(S, x + r, z) - waterY(S, x - r, z)) / (2 * r); sz = (waterY(S, x, z + r) - waterY(S, x, z - r)) / (2 * r); }
    const A = dec.at; A.iA.setXYZW(dn, x, y, z, size); A.iD.setXYZW(dn, type, al, age, seed); A.iS.setXY(dn, sx, sz); A.iC.setXYZ(dn, col.r, col.g, col.b); dn++;
  }
  function putPar(i, type, x, y, z, size, col, al, rot, age, seed, vx, vy, vz) { const A = par.at; A.iA.setXYZW(i, x, y, z, size); A.iC.setXYZW(i, col.r, col.g, col.b, al); A.iD.setXYZW(i, type, rot, age, seed); A.iV.setXYZ(i, vx, vy, vz); }

  const col = new THREE.Color(), xs = new Float32Array(PX * 11);
  function putExtra(type, x, y, z, size, cl, al, rot, tall) { const o = xn++ * 11; xs[o] = type; xs[o + 1] = x; xs[o + 2] = y; xs[o + 3] = z; xs[o + 4] = size; xs[o + 5] = cl.r; xs[o + 6] = cl.g; xs[o + 7] = cl.b; xs[o + 8] = al; xs[o + 9] = rot; xs[o + 10] = tall; }

  function things(S, dt) {
    for (const r of recs) r.seen = false;
    for (const t of S.things) {
      let r = null; for (const k of recs) if (k.id === t.id && !k.dead) { r = k; break; }
      if (!r) { r = rec(); r.id = t.id; r.kind = t.kind; r.lane = t.lane; r.age = 0; r.how = ''; r.dead = false; r.grey = 0; r.lit = t.lit ? 1 : 0; r.wy = heightAt(S.rows, t.lane, t.depth); r.grow = 0; r.sway = 0; r.vel.set(0, 0, 0); r.tossed = false; r.ph = t.phase || 0; recs.push(r); }
      r.seen = true; r.vl = (t.lane - r.lane) / Math.max(dt, 0.001); r.lane += (t.lane - r.lane) * ease(18, dt); r.depth = t.depth; r.ph = t.phase ?? r.ph + dt * 6; r.want = t.lit ? 1 : 0; r.up = t.up || 0;
      r.pos.x = place(wp, r.lane, r.depth).x; r.pos.y = wp.y; r.pos.z = wp.z;
    }
    // his foam ducks what flies at his head
    for (const r of recs) if (r.seen && r.kind === 'dart' && Math.abs(r.lane - S.player.lane) < 0.7 && r.depth > PLAYER_DEPTH - 0.09 && r.depth < PLAYER_DEPTH + 0.03) J.tDuck = 0;
  }
  function draw(S, dt) {
    cnt.crawler = cnt.spike = cnt.dart = cnt.boost = 0; bn = dn = 0; const flow = S.speed;
    recs.sort(byDepth);
    for (let i = recs.length - 1; i >= 0; i--) {
      const r = recs[i]; r.age += dt;
      if (!r.seen && !r.dead) { r.dead = true; if (!r.how) r.how = washT < 1.4 && r.kind !== 'orb' && r.kind !== 'boost' ? 'toss' : 'fade'; if (r.how !== 'grey') r.age = 0; }
      const life = !r.how ? 1e9 : r.how === 'splat' ? 0.42 : r.how === 'duck' ? 0.7 : r.how === 'toss' ? 3 : r.how === 'grey' ? 1.2 : 0.12;
      if (r.dead && (r.age > life || r.depth > 1.12)) { recs.splice(i, 1); pool.push(r); }
    }
    for (const r of recs) {
      if (r.dead && !r.tossed) { r.depth += flow * dt; place(r.pos, r.lane, r.depth); }
      if (r.how === 'pop' || r.how === 'smash') continue;
      const h = heightAt(S.rows, r.lane, r.depth); r.wy += (h - r.wy) * ease(25, dt); r.grow += (1 - r.grow) * ease(5, dt); r.lit += ((r.want || 0) - r.lit) * ease(8, dt);
      const f = r.how === 'fade' ? Math.max(0, 1 - r.age / 0.12) : 1, g = r.grow * f, x = r.pos.x, z = r.pos.z, wy = r.pos.y + r.wy, T = clock, ph = r.ph;
      if (r.kind === 'orb') {
        const hi = r.up > 0.6 ? r.up * big.up : r.up; let R = lerp(0.6, 0.76, r.lit) * g * (1 + clamp((-z - 9) / 40, 0, 1) * 0.6), y = wy + 0.72 + hi + Math.sin(T * 2.4 + r.id) * 0.08, sy = 1;
        if (r.how === 'grey') { r.grey += (1 - r.grey) * ease(14, dt); y -= r.age * r.age * 5; sy = 1 - Math.min(0.4, r.age * 0.6); if (y < wy - 0.3) { if (!r.plop) { r.plop = true; ring(x, z, 1.2, 0.5); } continue; } } else r.plop = false;
        putBub(x, y, z, R, r.id * 1.7 % 7, r.lit, r.grey, clamp((3.4 - z) / 2.2, 0, 1), sy); putDec(S, 0, x, wy, z, (r.up > 0.6 ? 0.34 : 0.68) * g, r.up > 0.6 ? 0.4 : 0.85, 0, r.id * 0.37 % 1, U.uFoam.value);
        if (r.lit > 0.05 && xn + 2 < PX) { const far = clamp(-z / 50, 0, 1), k = r.lit * f * clamp(1.5 - z / 2, 0, 1); putExtra(7, x, r.up > 0.6 ? y - 0.4 : wy, z, 0.5 + far * 0.45, GOLD, 0.9 * k, 0, 7 + far * 5); putExtra(8, x, y, z, (1.45 + far * 1.3 + Math.sin(T * 5) * 0.08) , GOLD, 0.85 * k, T * 0.5, 0); }
        continue;
      }
      const m = solids[r.kind]; if (!m) continue; const n = cnt[r.kind]; if (n >= CAP) continue; cnt[r.kind]++;
      // drawn larger the further off it is, true to size by the time it can touch you
      const far = clamp((-z - 9) / 40, 0, 1), bad = r.kind !== 'boost' && !r.how; if (!r.tossed) r.big = 1 + far * (bad ? 1.25 : 0.7);
      if (bad && far > 0.02 && xn < PX) putExtra(9, x, wy + (r.kind === 'dart' ? 1.72 : 0.42) * r.big, z - 1.1, (0.95 + far * 0.2) * r.big * g, HOT, Math.min(1, far * 5) * f, 0.17, 0);
      let rx = 0, ry = 0, rz = 0, sx = g * r.big, sy = g * r.big, y = wy, px = x, pz = z, shadow = 1;
      if (r.how === 'toss') { // the wash throws it up as the ring goes by
        if (!r.tossed && r.depth > PLAYER_DEPTH + 0.02) { r.depth = 9; continue; } // behind him: gone, not in the lens
        if (!r.tossed && front < r.depth) { r.tossed = true; r.age = 0; r.vel.set(rnd(5, -5), rnd(13, 8), rnd(-2, -9)); spray(2, 7, x, wy + 0.3, z, 3, 5, 0.35, WHITE, 0.6, 9); spray(4, 5, x, wy + 0.3, z, 3, 6, 0.18, grimeC, 0.7, 14); }
        if (r.tossed) { r.vel.y -= 22 * dt; r.pos.addScaledVector(r.vel, dt); px = r.pos.x; y = r.pos.y + r.wy; pz = r.pos.z; rx = r.age * 9; rz = r.age * 7; shadow = 0; const s = clamp(1.5 - r.age * 1.1, 0, 1); sx = sy = s; }
      }
      if (r.kind === 'crawler') { const w = Math.sin(ph); if (r.how === 'splat') { const u = r.age / 0.42; sx = 1.25 + u * 0.75; sy = 0.16 * (1 - u); } else { rz += w * 0.13; ry += Math.sin(ph) * 0.18; sy *= 1 + Math.abs(Math.cos(ph)) * 0.14 - 0.06; sx *= 1.02 - Math.abs(Math.cos(ph)) * 0.05; px += w * 0.05; } if (shadow) putDec(S, 0, x, wy, z, 1.02 * g, 0.9, 0, r.id * 0.37 % 1, U.uFoam.value); }
      else if (r.kind === 'spike') { rz += Math.sin(T * 1.7 + r.id) * 0.09; rx += Math.sin(T * 1.3 + r.id) * 0.05; ry += Math.sin(T * 0.6 + r.id) * 0.35; y += Math.sin(T * 2.1 + r.id) * 0.04 - 0.04; if (shadow) putDec(S, 0, x, wy, z, 0.98 * g, 0.9, 0, r.id * 0.37 % 1, U.uFoam.value); }
      else if (r.kind === 'dart') { if (!r.tossed) { y += 1.72 + Math.sin(T * 6 + r.id) * 0.06; px += Math.sin(T * 4 + r.id) * 0.05; rx += -0.32; rz += Math.sin(T * 3 + r.id) * 0.16; } if (shadow) putDec(S, 3, x, wy, z, 0.72 * g, 0.9, 0, r.id * 0.37 % 1, RUST); sx *= 1.15; sy *= 1.15; }
      else { rz += Math.sin(T * 3 + r.id) * 0.1; rx += Math.sin(T * 2.3 + r.id) * 0.08; ry += Math.sin(T * 1.1 + r.id) * 0.4; y += Math.sin(T * 3.4 + r.id) * 0.05 - 0.02; if (r.how === 'duck') { ry += r.age * 26; y += Math.sin(Math.min(1, r.age / 0.7) * Math.PI) * 1.3; const u = clamp((0.7 - r.age) / 0.2, 0, 1); sx *= u; sy *= u * (1 + Math.sin(r.age * 40) * 0.2); } if (shadow) putDec(S, 0, x, wy, z, 0.92 * g, 0.9, 0, r.id * 0.37 % 1, U.uFoam.value); }
      putSolid(m, n, px, y, pz, rx, ry, rz, sx, sy, sx, ph);
    }
    for (const k in solids) { const m = solids[k]; m.count = cnt[k]; m.visible = cnt[k] > 0; m.instanceMatrix.needsUpdate = m.iP.needsUpdate = true; }

    // the wash itself
    washT += dt; if (washT < 1.5) {
      front = PLAYER_DEPTH - Math.pow(washT / 1.35, 1.5) * PLAYER_DEPTH; const z = zOf(front), bd = bendAt(z), u = washT / 1.35, s = Math.min(1, washT * 6) * (1 + u * 1.6) * clamp((1.5 - washT) * 6, 0, 1); let hh = 0; for (let l = 0; l < LANES; l += 2) hh = Math.max(hh, heightAt(S.rows, l, front));
      crest.count = 1; crest.visible = true; putSolid(crest, 0, bd.x, bd.y + hh * 0.6, z, 0, 0, Math.sin(clock * 20) * 0.01, 1, s, 1 + u, 0); crest.instanceMatrix.needsUpdate = crest.iP.needsUpdate = true;
      for (let i = cap(5); i--;) { const x = bd.x + rnd(6, -6); puff(rnd() > 0.4 ? 2 : 0, x, bd.y + hh + 0.8, z, rnd(1, -1), rnd(6, 3), rnd(3, 0), rnd(0.35, 0.12) * (1 + u), 0, WHITE, 0.6, 12); }
    } else { crest.count = 0; crest.visible = false; front = 9; }

    // the wall of foam: it grows as it comes, and breaks under his feet
    if (big.wall < 0) {
      const z = big.wall, bd = bendAt(z), fall = clamp((z + 7) / 7, 0, 1), s = (1.05 + 0.4 * clamp((z + 60) / 45, 0, 1)) * (1 - 0.8 * fall * fall);
      wall.count = 1; wall.visible = true; putSolid(wall, 0, bd.x, bd.y + Math.sin(clock * 7) * 0.12, z, 0, 0, Math.sin(clock * 5) * 0.012, 1.12, s, 1.15, 0); wall.instanceMatrix.needsUpdate = wall.iP.needsUpdate = true;
      for (let i = cap(3); i--;) { const x = bd.x + rnd(11, -11); puff(rnd() > 0.35 ? 2 : 0, x, bd.y + 7.6 * s, z + 4, rnd(1, -1), rnd(5, 1), rnd(7, 2), rnd(0.6, 0.2), 0, WHITE, 0.9, 12); }
      J.wall = true;
    } else { wall.count = 0; wall.visible = false; if (J.wall) { J.wall = false; for (let i = cap(46); i--;) puff(i % 3 ? 2 : 0, J.x + rnd(6, -6), J.y + rnd(1), rnd(0, -3), rnd(3, -3), rnd(15, 4), rnd(-2, -9), rnd(0.55, 0.15), 0, WHITE, rnd(1.2, 0.6), 14); } }

    // his own shadow, and two loose bubbles that never quite keep up with his hair
    const upH = Math.max(0, J.wy - J.y); putDec(S, upH > 0.25 ? 3 : 0, J.x, J.y, 0.02, upH > 0.25 ? 0.7 + upH * 0.08 : 1.02, 0.85, 0, 0.3, upH > 0.25 ? U.uRim.value : U.uFoam.value);
    const fs = get('foam');
    for (const [p, v, ox, oy, oz, r] of LOOSE) {
      a.set(ox, oy, oz).applyMatrix4(foam.matrixWorld); if (p.distanceToSquared(a) > 9) p.copy(a); b.subVectors(a, p).multiplyScalar(420).addScaledVector(v, -13); v.addScaledVector(b, Math.min(dt, 0.02)); p.addScaledVector(v, Math.min(dt, 0.02));
      if (jack.visible && J.tHurt > 0.9) putBub(p.x, p.y, p.z, r * fs, ox * 9, 0, 0, 1);
    }
    bub.count = bn; bub.visible = bn > 0; bub.instanceMatrix.needsUpdate = bubP.needsUpdate = true;
    for (let i = 0; i < RINGS; i++) { const o = i * 8; if (rg[o + 3] <= 0) continue; rg[o + 3] -= dt; rg[o + 1] += flow * K * dt * 0.6; const u = 1 - Math.max(0, rg[o + 3]) / rg[o + 4], s = rg[o + 2] * (1 - (1 - u) * (1 - u)); putDec(S, 1, rg[o], waterY(S, rg[o], rg[o + 1]), rg[o + 1], 0.2 + s, 1 - u * u, u, rg[o + 6], U.uFoam.value); }
    send(dec, dn);
  }

  function particles(S, dt) {
    // spray off the rail he is leaning on, and streaks when the river runs fast
    if (S.player.onGround && !J.hop && S.mode !== 'over') {
      J.sprayAcc += dt * (8 + S.speed * 40 + Math.abs(J.lean) * 60) * (q === 'low' ? 0.5 : 1);
      while (J.sprayAcc > 1) { J.sprayAcc--; const side = Math.abs(J.lean) > 0.25 ? Math.sign(J.lean) : Math.random() < 0.5 ? -1 : 1, hard = Math.abs(J.lean); puff(Math.random() < 0.55 ? 2 : 0, J.x - side * 0.1 + side * 0.36 * (1 - hard * 0.4), J.y + 0.05, rnd(1, 0.45), side * rnd(-0.6, -2.6) * hard + side * rnd(1.6, 0.6) * (1 - hard), rnd(2.6, 1.2) * (0.6 + hard * 1.1), rnd(4.5, 2), rnd(0.15, 0.06) * (0.8 + hard * 0.6), 0.1, WHITE, rnd(0.45, 0.25), 11); }
    }
    const fast = clamp((S.speed - 0.17) / 0.16, 0, 1); J.streak = (J.streak || 0) + dt * (4 + fast * 34) * (q === 'low' ? 0.5 : 1);
    while (J.streak > 1 && S.mode === 'play') { J.streak--; const s = Math.random() < 0.5 ? -1 : 1; puff(6, s * rnd(8.5, 3.2), rnd(3.4, 0.5), rnd(-14, -26), 0, 0, 24 + fast * 26, 0.018 + fast * 0.014, 0, U.uFoam.value, 0.8, 0); }
    if (big.fly > 0.2) { J.rush = (J.rush || 0) + dt * 70 * (q === 'low' ? 0.5 : 1); while (J.rush > 1) { J.rush--; const an = rnd(TAU), R = rnd(9, 3.4); puff(6, J.x + Math.cos(an) * R * 1.3, J.wy + 0.8 + Math.sin(an) * R * 0.8, rnd(-18, -34), 0, 0, 62, 0.035, 0, U.uFoam.value, 0.65, 0); } }
    for (let i = 0; i < pn; i++) {
      const o = i * S_; pd[o + 14] -= dt;
      if (pd[o + 14] <= 0) { pn--; if (i < pn) pd.copyWithin(o, pn * S_, pn * S_ + S_); i--; continue; }
      const dr = 1 - 1.2 * dt; pd[o + 4] -= pd[o + 16] * dt; if (pd[o + 11] !== 6) { pd[o + 3] *= dr; pd[o + 5] *= dr; } pd[o] += pd[o + 3] * dt; pd[o + 1] += pd[o + 4] * dt; pd[o + 2] += pd[o + 5] * dt; pd[o + 6] += pd[o + 7] * dt; pd[o + 12] += pd[o + 13] * dt * (pd[o + 11] === 5 || pd[o + 11] === 4 ? 1 : 0.15);
    }
    for (let i = 0; i < pn; i++) { const o = i * S_, u = 1 - pd[o + 14] / pd[o + 15], ty = pd[o + 11], fade = ty === 3 || ty === 8 ? 1 - u : u > 0.7 ? (1 - u) / 0.3 : 1, sh = ty === 2 || ty === 0 || ty === 4 ? 0.35 + 0.65 * fade : 1; col.setRGB(pd[o + 8], pd[o + 9], pd[o + 10]); putPar(i, ty, pd[o], pd[o + 1], pd[o + 2], pd[o + 6] * sh * Math.min(1, u * 9 + 0.4), col, ty === 2 || ty === 0 || ty === 4 ? 1 : fade, ty === 0 || ty === 1 || ty === 2 ? 0 : pd[o + 12], u, (i * 0.618) % 1, pd[o + 3] * 0.05, pd[o + 4] * 0.05, pd[o + 5] * 0.05); }
    // a lit bubble's beam and star, asked for while the things were drawn
    for (let k = 0; k < xn; k++) { const o = k * 11; col.setRGB(xs[o + 5], xs[o + 6], xs[o + 7]); putPar(pn + k, xs[o], xs[o + 1], xs[o + 2], xs[o + 3], xs[o + 4], col, xs[o + 8], xs[o + 9], 0, 0, 0, xs[o + 10], 0); }
    send(par, pn + xn);
  }

  function palette(n) {
    const w = waveOf(n); wave = n; U.uGrime.value.set(w.grime); U.uRim.value.set(w.line); U.uFog.value.set(w.sky[1]); U.uBub.value.set(w.bubble); U.uFoam.value.set(w.foam); U.uDeep.value.set(w.water[0]); U.uWater.value.set(w.water[1]); grimeC.set(w.grime).multiplyScalar(1.3);
  }
  function update(S) {
    const dt = clamp(S.dt || 0, 0, 0.05); clock += dt; U.uT.value = clock; if (S.wave !== wave) palette(S.wave); if (S.quality && S.quality !== q) q = S.quality;
    if (J.mode !== S.mode) { J.mode = S.mode; J.hop = 0; }
    things(S, dt); events(S); poseJack(S, dt); stepScarf(S, dt); stepWake(S, dt); xn = 0; draw(S, dt); particles(S, dt);
  }
  palette(1);
  return { update, group, setQuality(v) { q = v; }, dispose() { scene.remove(group); for (const t of trash) t.dispose(); }, debug: { pose: J } };
}
