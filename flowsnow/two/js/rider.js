// The rider: two legs with knees, a back, arms that balance, and a coat that is
// cloth. The legs are the ones ride.js pumps with, so what you see bend is what
// is making you faster.
import * as THREE from 'three';
import { solidMaterial, paint } from './look.js?v=1';
import { GRABS } from '../../js/tricks.js?v=1';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RED = 0xb8352c, DEEP = 0x7c2024, DARK = 0x2a2030, SKIN = 0x1a1220, CREAM = 0xf3dfba, WOOD = 0xc98a4a;
const THIGH = 0.45, SHIN = 0.46, ARM = 0.30, FORE = 0.29;
const COLS = 16, ROWS = 7, DROP = 0.105, LINKS = 10, LINK = 0.15;

// a bone: one metre of tube along +y, stretched between two points
const bone = (r0, r1, hex) => paint([[new THREE.CylinderGeometry(r1, r0, 1, 9, 1).translate(0, 0.5, 0), hex], [new THREE.SphereGeometry(r1, 9, 6).scale(1, 0.35, 1).translate(0, 1, 0), hex]]);

export class Rider {
  constructor(scene, u) {
    this.u = u; this.mat = solidMaterial(u, { rim: 0.9 }); this.cloth = solidMaterial(u, { rim: 0.9, side: THREE.DoubleSide });
    this.g = new THREE.Group(); scene.add(this.g); this.scene = scene;
    const add = geo => { const m = new THREE.Mesh(geo, this.mat); m.frustumCulled = false; this.g.add(m); return m; };
    // the board: a bent plank, nose and tail turned up, waisted
    const b = new THREE.BoxGeometry(0.29, 0.028, 1.62, 4, 1, 22), p = b.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), k = Math.abs(z) / 0.81, end = Math.max(0, k - 0.72) / 0.28;
      p.setX(i, p.getX(i) * (0.86 + 0.2 * Math.min(1, k * 1.3) ** 2) * Math.sqrt(Math.max(0.02, 1 - end ** 3)));
      p.setY(i, p.getY(i) + end * end * 0.13);
    }
    b.computeVertexNormals();
    this.board = add(paint([[b, WOOD], [new THREE.BoxGeometry(0.2, 0.006, 0.34).translate(0, 0.018, 0), CREAM]]));
    this.boots = [0, 1].map(() => add(paint([[new THREE.BoxGeometry(0.29, 0.11, 0.125).translate(0.02, 0.055, 0), DARK], [new THREE.CylinderGeometry(0.066, 0.075, 0.17, 9).translate(-0.05, 0.15, 0), DARK]])));
    this.shin = [0, 1].map(() => add(bone(0.066, 0.082, DARK))); this.thigh = [0, 1].map(() => add(bone(0.082, 0.112, DARK)));
    this.hip = add(paint([[new THREE.SphereGeometry(0.165, 12, 8).scale(1, 0.75, 1.1), DEEP]]));
    this.back = add(paint([[new THREE.CylinderGeometry(0.205, 0.17, 0.46, 12, 3).scale(0.82, 1, 1.12).translate(0, 0.23, 0), RED], [new THREE.SphereGeometry(0.2, 12, 7).scale(0.82, 0.6, 1.16).translate(0, 0.45, 0), RED]]));
    this.head = add(paint([
      [new THREE.SphereGeometry(0.128, 14, 10).translate(0, 0.12, 0), DEEP],
      [new THREE.ConeGeometry(0.125, 0.30, 12).rotateX(0.62).translate(0, 0.29, 0.10), DEEP],              // the hood's point, trailing
      [new THREE.SphereGeometry(0.098, 12, 9).scale(0.9, 1, 0.75).translate(0, 0.11, -0.075), SKIN],
      [new THREE.TorusGeometry(0.105, 0.026, 7, 16).translate(0, 0.115, -0.085), RED],
    ]));
    this.arm = [0, 1].map(() => add(bone(0.055, 0.066, RED))); this.fore = [0, 1].map(() => add(bone(0.047, 0.055, RED)));
    this.hand = [0, 1].map(() => add(paint([[new THREE.SphereGeometry(0.058, 9, 7), DARK]])));

    const sheet = (cols, rows, hexOf) => {
      const g = new THREE.BufferGeometry(), n = cols * rows, col = new Float32Array(n * 3), idx = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const h = hexOf(i, j), o = (j * cols + i) * 3; col[o] = (h >> 16) / 255; col[o + 1] = ((h >> 8) & 255) / 255; col[o + 2] = (h & 255) / 255; }
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i, c = a + cols; idx.push(a, c, a + 1, a + 1, c, c + 1); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aPaint', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, this.cloth); m.frustumCulled = false; scene.add(m); return m;
    };
    this.coat = sheet(COLS + 1, ROWS, (i, j) => j === ROWS - 1 ? CREAM : j === ROWS - 2 ? DEEP : RED);
    this.scarf = sheet(3, LINKS, (i, j) => j % 5 === 4 ? 0xc4562f : CREAM);
    this.cp = Array.from({ length: COLS * ROWS }, () => V()); this.cq = this.cp.map(() => V());
    this.sp = Array.from({ length: LINKS }, () => V()); this.sq = this.sp.map(() => V());
    this.h = 0.7; this.hv = 0; this.lean = 0; this.pitch = 0; this.spread = 0; this.reach = 0; this.roll = 0; this.fresh = true; this.gust = V();
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion();
    this.root = this.g; this.feet = V(); this.top = V(); this.nose = V(); this.tail = V(); this.k = 0;
  }
  _limb(mesh, a, b) { const d = this._d ??= V(); d.subVectors(b, a); mesh.position.copy(a); mesh.scale.set(1, d.length(), 1); mesh.quaternion.setFromUnitVectors(this._y ??= V(0, 1, 0), d.normalize()); }
  // the joint between a and b, bent toward `way`
  _joint(a, b, l1, l2, way, out) {
    const d = V().subVectors(b, a), l = Math.min(l1 + l2 - 0.002, Math.max(0.05, d.length())); d.normalize();
    const k = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const w = V().copy(way).addScaledVector(d, -way.dot(d)).normalize();
    return out.copy(a).addScaledVector(d, k).addScaledVector(w, h);
  }
  update(s, dt, time) {
    const up = V(...s.up).normalize(), f = V(Math.sin(s.yaw), 0, -Math.cos(s.yaw)); f.addScaledVector(up, -f.dot(up)).normalize();
    const r = V().crossVectors(f, up).normalize();
    this.m.makeBasis(r, up, f.clone().negate()); this.g.position.set(s.x, s.y + 0.03 + (s.sink ?? 0) * 0.35, s.z); this.g.quaternion.setFromRotationMatrix(this.m);
    const down = s.tumble > 0; this.k += dt;
    if (down) { this.roll += dt * 8.5; this.g.quaternion.multiply(this.q.setFromAxisAngle(V(1, 0, 0), -this.roll)); this.g.position.y += 0.35; } else this.roll = 0;

    // the hip rides a spring over the legs, so weight arrives a moment after the ground does
    const ease = 1 - Math.exp(-dt * 9), want = down ? 0.42 : 0.46 + 0.36 * s.legs - Math.max(0, Math.min(0.16, (s.load - 1) * 0.055)) * (1 - s.legs * 0.6);
    this.hv += ((want - this.h) * 260 - this.hv * 22) * dt; this.h += this.hv * dt; this.h = Math.max(0.34, Math.min(0.88, this.h));
    this.lean += ((s.grounded ? s.edge : s.edge * 0.3) - this.lean) * ease;
    this.pitch += ((s.grounded ? 0.52 - 0.36 * s.legs : 0.34) - this.pitch) * ease;
    this.spread += ((s.grounded ? 0.12 + Math.abs(s.edge) * 0.5 + (1 - s.legs) * 0.25 : 0.95) - this.spread) * ease;
    this.reach += ((s.grab ? 1 : 0) - this.reach) * (1 - Math.exp(-dt * 13));
    const L = this.lean, H = this.h;
    this.board.rotation.set(0, 0, -L * 0.75);
    // regular stance: left foot ahead, chest to the right of the board and turned a little downhill
    const foot = [V(0, 0.03, -0.27), V(0, 0.03, 0.27)], hip = V(-0.09 + L * H * 0.62, H * (1 - Math.abs(L) * 0.16) + 0.05, 0.03);
    const knee = V(), front = V(1, 0.1, 0);
    for (let i = 0; i < 2; i++) {
      this.boots[i].position.copy(foot[i]); this.boots[i].rotation.set(0, i ? -0.12 : 0.26, -L * 0.7);
      const ankle = V(-0.05, 0.19, 0).applyEuler(this.boots[i].rotation).add(foot[i]), top = V(hip.x, hip.y - 0.04, hip.z + (i ? 0.095 : -0.095));
      this._joint(ankle, top, SHIN - 0.1, THIGH, V(front.x, front.y, i ? 0.42 : -0.42), knee);
      this._limb(this.shin[i], ankle, knee); this._limb(this.thigh[i], knee, top);
    }
    this.hip.position.copy(hip); this.hip.rotation.set(0, 0, -L * 0.4);
    const spine = V(Math.sin(this.pitch) * 0.85 + L * 0.30 * (1 - this.pitch), Math.cos(this.pitch), -0.16 - (1 - s.legs) * 0.12).normalize();
    this.back.position.copy(hip); this.back.quaternion.setFromUnitVectors(V(0, 1, 0), spine);
    this.back.quaternion.multiply(this.q.setFromAxisAngle(V(0, 1, 0), 0.38));                // shoulders opened downhill
    const chest = V().copy(hip).addScaledVector(spine, 0.45), neck = V().copy(hip).addScaledVector(spine, 0.53);
    this.head.position.copy(neck); this.head.rotation.set(-0.08 + this.pitch * 0.2, -0.18 - L * 0.55, -L * 0.18);
    const g = s.grabKind ? GRABS[s.grabKind] : null, along = g ? (g.along === 'nose' ? -0.5 : g.along === 'tail' ? 0.5 : 0) : 0, R = this.reach;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, sh = V(0, -0.03, side * 0.215).applyQuaternion(this.back.quaternion).add(chest);
      const sway = Math.sin(time * 2.1 + i * 2) * 0.03, w = this.spread;
      const at = V(0.22 - w * 0.08 + (i ? -0.10 : 0.06) - L * 0.12, 0.14 - 0.30 * (1 - w) + 0.24 * w + sway + s.legs * 0.03, side * (0.24 + 0.30 * w)).add(hip).add(V(0, 0.18, 0));
      if (R > 0.01 && i === (g && g.edge === 'toe' ? 0 : 1)) at.lerp(V((g && g.edge === 'toe' ? 1 : -1) * 0.13, 0.05, along), R);
      const d = V().subVectors(at, sh); if (d.length() > ARM + FORE) at.copy(sh).addScaledVector(d.normalize(), ARM + FORE - 0.004);
      const el = this._joint(sh, at, ARM, FORE, V(-0.6, -0.5, side * 0.5), V());
      this._limb(this.arm[i], sh, el); this._limb(this.fore[i], el, at); this.hand[i].position.copy(at);
    }
    this.g.updateMatrixWorld(true);
    const W = v => v.applyMatrix4(this.g.matrixWorld);
    this.feet.set(0, 0.1, 0); W(this.feet); W(this.top.copy(neck).add(V(0, 0.12, 0))); W(this.nose.set(0, 0.05, -0.8)); W(this.tail.set(0, 0.05, 0.8));

    // ---- cloth ----
    const wind = this.gust.set(-s.vx, -s.vy * 0.22, -s.vz).multiplyScalar(0.9); const gust = 0.8 + 0.35 * Math.sin(time * 9) * Math.sin(time * 5.3);
    wind.multiplyScalar(gust); wind.x += Math.sin(time * 7) * 0.8 - s.vz * 0.16; wind.y += 0.7 + Math.sin(time * 11) * 0.8;
    const pin = [], n0 = Math.min(3, Math.max(1, Math.round(dt * 90))), h = Math.min(dt, 0.05) / n0;
    for (let i = 0; i < COLS; i++) { const a = i / COLS * Math.PI * 2; pin.push(W(V(Math.cos(a) * 0.155, 0.02, Math.sin(a) * 0.205).applyQuaternion(this.back.quaternion).add(hip))); }
    const throat = W(V(-0.12, -0.03, 0.05).add(neck)), body = [W(V(0, -0.1, 0).add(hip)), W(this.thigh[0].position.clone().lerp(hip, 0.45)), W(this.thigh[1].position.clone().lerp(hip, 0.45)), W(this.thigh[0].position.clone()), W(this.thigh[1].position.clone())], rad = [0.19, 0.145, 0.145, 0.115, 0.115];
    if (this.fresh || this.sp[0].distanceTo(throat) > 3) {
      this.fresh = false; const back = V(0, 0, 1).applyQuaternion(this.g.quaternion);
      this.cp.forEach((p, k) => { p.copy(pin[k % COLS]); p.y -= Math.floor(k / COLS) * DROP; this.cq[k].copy(p); });
      this.sp.forEach((p, k) => { p.copy(throat).addScaledVector(back, k * LINK); this.sq[k].copy(p); });
    }
    // ride with the rider first and let only the difference be cloth: at 30 m/s a
    // chain solved from world positions is mostly a chain solving how far it is behind
    const mx = s.vx * h * 0.93, my = s.vy * h * 0.93, mz = s.vz * h * 0.93, t = V(), P = this.cp, Q = this.cq;
    const go = (p, q, drag, i) => { const vx = (p.x - q.x) * 0.965, vy = (p.y - q.y) * 0.965, vz = (p.z - q.z) * 0.965; q.copy(p); const fl = 1 + 0.45 * Math.sin(time * 13 + i * 1.7);
      p.x += vx + wind.x * fl * drag * h * h; p.y += vy + (wind.y * fl * drag - 9.8) * h * h; p.z += vz + wind.z * fl * drag * h * h;
      p.x += mx; p.y += my; p.z += mz; q.x += mx; q.y += my; q.z += mz; };
    const tie = (a, b, len, fixed) => { t.subVectors(b, a); const l = t.length() || 1e-4, c = (l - len) / l; if (fixed) b.addScaledVector(t, -c); else { a.addScaledVector(t, c * 0.5); b.addScaledVector(t, -c * 0.5); } };
    for (let it = 0; it < n0; it++) {
      for (let k = COLS; k < P.length; k++) go(P[k], Q[k], 0.62 + 0.05 * Math.floor(k / COLS), k);
      for (let i = 0; i < COLS; i++) { P[i].copy(pin[i]).addScaledVector(V(s.vx, s.vy, s.vz), -h * (n0 - 1 - it)); Q[i].copy(P[i]); }
      for (let c = 0; c < 3; c++) {
        for (let j = 1; j < ROWS; j++) { const wide = 0.078 + j * 0.0125; for (let i = 0; i < COLS; i++) { const k = j * COLS + i; tie(P[k - COLS], P[k], DROP, j === 1); if (i !== 4) tie(P[k], P[j * COLS + (i + 1) % COLS], wide, false); } }
        for (let k = COLS; k < P.length; k++) for (let b = 0; b < body.length; b++) { t.subVectors(P[k], body[b]); const l = t.length(); if (l < rad[b]) P[k].addScaledVector(t, (rad[b] - l) / (l || 1)); }
      }
      for (let k = 1; k < LINKS; k++) go(this.sp[k], this.sq[k], 1.5, k * 2.3);
      this.sp[0].copy(throat).addScaledVector(V(s.vx, s.vy, s.vz), -h * (n0 - 1 - it)); this.sq[0].copy(this.sp[0]);
      for (let c = 0; c < 4; c++) for (let k = 1; k < LINKS; k++) tie(this.sp[k - 1], this.sp[k], LINK, k === 1);
    }
    const cg = this.coat.geometry, ca = cg.attributes.position.array;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i <= COLS; i++) { const p = P[j * COLS + i % COLS], o = (j * (COLS + 1) + i) * 3; ca[o] = p.x; ca[o + 1] = p.y; ca[o + 2] = p.z; }
    // the coat opens at the front, between two columns
    for (let j = 1; j < ROWS; j++) { const a = P[j * COLS + 4], b = P[j * COLS + 5], o = (j * (COLS + 1) + 5) * 3; ca[o] = b.x; ca[o + 1] = b.y; ca[o + 2] = b.z; void a; }
    cg.attributes.position.needsUpdate = true; cg.computeVertexNormals();
    const sg = this.scarf.geometry, sa = sg.attributes.position.array, side = V();
    for (let k = 0; k < LINKS; k++) {
      t.subVectors(this.sp[Math.min(LINKS - 1, k + 1)], this.sp[Math.max(0, k - 1)]).normalize(); side.set(t.z, 0, -t.x); if (side.length() < 0.2) side.copy(r); side.normalize().applyAxisAngle(t, Math.sin(time * 4 + k * 0.6) * 0.5);
      const w = 0.075 + 0.035 * k / LINKS, p = this.sp[k];
      for (let c = 0; c < 3; c++) { const o = (k * 3 + c) * 3; sa[o] = p.x + side.x * w * (c - 1); sa[o + 1] = p.y + side.y * w * (c - 1) + (c === 1 ? 0.012 : 0); sa[o + 2] = p.z + side.z * w * (c - 1); }
    }
    sg.attributes.position.needsUpdate = true; sg.computeVertexNormals();
    this.u.uBodyA.value.copy(this.feet); this.u.uBodyB.value.copy(this.top); this.u.uNose.value.copy(this.nose); this.u.uTail.value.copy(this.tail);
  }
  // where the snow leaves the board, and which way it goes
  edge(s, out, dir) {
    const side = s.edge >= 0 ? 1 : -1;
    out.set(side * 0.14, 0.05, 0.1).applyQuaternion(this.g.quaternion).add(this.g.position);
    dir.set(-side * 0.8, 0.55, 0.35).applyQuaternion(this.g.quaternion).normalize(); return out;
  }
}
