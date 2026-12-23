// ── The landing ────────────────────────────────────────────────────────────
// Sparks and a ring on the ground. They sit in the glowing world (layer 0), so
// the bloom takes them; the light that runs along the hill is terrain.js's.

import * as THREE from 'three';

const N = 160, R = 6;
const o = new THREE.Object3D(), c = new THREE.Color();

export class Fx {
  constructor(scene) {
    this.p = Array.from({ length: N }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, s: 0, max: 1 }));
    this.at = 0;
    this.mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false }), N);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
    for (let i = 0; i < N; i++) { this.mesh.setColorAt(i, c.setRGB(1, 1, 1)); }
    scene.add(this.mesh);
    this.rings = Array.from({ length: R }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.91, 1, 56), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.visible = false; m.renderOrder = 19; scene.add(m); return { m, t: 9, dur: 1, r: 1, flat: 1 };
    });
    this.ri = 0;
    this.update(0);
  }
  spark(x, y, vx, vy, s, life, rgb) {
    const i = this.at = (this.at + 1) % N;
    Object.assign(this.p[i], { x, y, vx, vy, s, life, max: life });
    this.mesh.setColorAt(i, c.setRGB(rgb[0] * 0.72, rgb[1] * 0.72, rgb[2] * 0.72)); this.mesh.instanceColor.needsUpdate = true;
  }
  // slope: the angle of the ground; the burst goes up and out along it
  burst(x, y, slope, n, speed, rgb, size = 0.42) {
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, up = Math.random(), a = slope + (side > 0 ? 0.12 + up * 1.1 : Math.PI - 0.12 - up * 1.1), v = speed * (0.35 + Math.random() * 0.8);
      this.spark(x, y + 0.3, Math.cos(a) * v + speed * 0.35, Math.sin(a) * v, size * (0.5 + Math.random()), 0.45 + Math.random() * 0.5, rgb);
    }
  }
  ring(x, y, slope, r, rgb, flat = 0.26, dur = 0.55) {
    const q = this.rings[this.ri = (this.ri + 1) % R];
    q.t = 0; q.r = r; q.dur = dur; q.flat = flat; q.m.position.set(x, y, 2); q.m.rotation.z = slope; q.m.material.color.setRGB(rgb[0] * 0.5, rgb[1] * 0.5, rgb[2] * 0.5); q.m.visible = true;
  }
  update(dt) {
    this.p.forEach((q, i) => {
      if (q.life > 0) { q.life -= dt; q.vy -= 34 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      const k = Math.max(0, q.life / q.max); o.position.set(q.x, q.y, 6); o.scale.setScalar(q.life > 0 ? q.s * k : 0.0001); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const q of this.rings) {
      if (!q.m.visible) continue;
      q.t += dt; const k = q.t / q.dur; if (k >= 1) { q.m.visible = false; continue; }
      const e = 1 - (1 - k) ** 3, r = q.r * (0.15 + e); q.m.scale.set(r, r * q.flat, 1); q.m.material.opacity = (1 - k) ** 1.4;
    }
  }
}
