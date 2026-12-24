// ── The flock ──────────────────────────────────────────────────────────────
// Small round birds asleep on the air where a good jump goes. Fly through one
// and it wakes and falls in behind, riding exactly the line you rode; land badly
// and they scatter. Nobody has to be told any of that.

import * as THREE from 'three';
import { COL } from './palette.js?v=5';
import { BIRD_LAYER, BIRD_SCALE } from './bird.js?v=5';

const HUES = [0xffd84a, 0x7df0dc, 0xff9ec4, 0xffffff, 0xffa24d];
const REACH = 4.1, GAP = 3.5, MAX = 14;
const M = new Map(), mat = (c) => { if (!M.has(c)) M.set(c, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false })); return M.get(c); };
const disc = new THREE.CircleGeometry(1, 24);
const wingGeo = new THREE.CircleGeometry(1, 20).translate(-0.7, 0, 0);   // hinged at the shoulder
const tri = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.25), new THREE.Vector2(0.55, 0), new THREE.Vector2(0, -0.2)]));

function chick(hue) {
  const g = new THREE.Group();
  const p = (geo, c, x, y, z, sx, sy) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, 1); m.layers.set(BIRD_LAYER); g.add(m); return m; };
  p(disc, COL.ink, 0, 0, -0.2, 1.14, 1.06);
  p(tri, 0xff7a3c, 0.8, 0.05, -0.1, 1.1, 1.1);
  p(disc, hue, 0, 0, 0, 1, 0.92);
  p(disc, 0xffffff, 0.4, 0.2, 0.02, 0.34, 0.36);
  g.eye = p(disc, COL.ink, 0.5, 0.2, 0.03, 0.18, 0.24);
  const wing = p(disc, new THREE.Color(hue).multiplyScalar(0.55).getHex(), -0.38, 0, 0.04, 0.6, 0.27);
  wing.geometry = wingGeo; g.wing = wing;
  g.scale.setScalar(1.15);
  return g;
}

export class Flock {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.wild = []; this.line = []; this.gone = [];
    this.path = []; this.lastCrest = 30; this.n = 0; this.t = 0; this.most = 0; this.hop = 9;
  }

  spawn(ahead) {
    const p = this.terrain.pts;
    for (let i = 1; i < p.length - 1; i++) {
      const c = p[i];
      if (c.x <= this.lastCrest || c.x > ahead || c.y < p[i + 1].y || c.y < p[i - 1].y - 9) continue;
      this.lastCrest = c.x + 1;
      // along the arc a full pop off this lip flies at an ordinary speed
      const v = 30, count = 1 + (this.n++ % 3);
      for (let k = 0; k < count; k++) {
        const dx = 9 + k * 5.5, t = dx / v, g = chick(HUES[(this.n + k) % HUES.length]);
        const b = { g, x: c.x + dx, y: Math.max(c.y + 9 * t - 17 * t * t, this.terrain.heightAt(c.x + dx) + 3.2) + 3.4, ph: this.n + k, vx: 0, vy: 0 };
        this.scene.add(g); this.wild.push(b);
      }
    }
  }

  // returns the birds met this frame
  update(dt, s, camX, playing) {
    this.t += dt; this.hop += dt;
    this.spawn(camX + 90);
    const bx = s.x, by = s.y + 1.7 * BIRD_SCALE, met = [];
    const last = this.path[0];
    if (!last || Math.hypot(last.x - s.x, last.y - s.y) > 0.4) this.path.unshift({ x: s.x, y: s.y });
    if (this.path.length > 220) this.path.length = 220;

    for (let i = this.wild.length - 1; i >= 0; i--) {
      const b = this.wild[i], y = b.y + Math.sin(this.t * 2.4 + b.ph) * 0.45;
      if (b.x < camX - 70) { this.scene.remove(b.g); this.wild.splice(i, 1); continue; }
      this.place(b, b.x, y, Math.sin(this.t * 1.7 + b.ph) * 0.12, 9, Math.sin(this.t * 0.9 + b.ph) > 0.93);
      if (playing && Math.hypot(b.x - bx, y - by) < REACH) { this.wild.splice(i, 1); b.y = y; this.line.push(b); met.push(b); }
    }
    while (this.line.length > MAX) this.leave(this.line.shift(), 0);
    this.most = Math.max(this.most, this.line.length);

    // follow the line you rode, each a gap further back
    let seg = 0, run = 0, px = s.x, py = s.y;
    this.line.forEach((b, i) => {
      const want = 4.6 + i * GAP;
      while (seg < this.path.length) {
        const q = this.path[seg], d = Math.hypot(q.x - px, q.y - py);
        if (run + d >= want) break;
        run += d; px = q.x; py = q.y; seg++;
      }
      const q = this.path[Math.min(seg, this.path.length - 1)], h = this.hop - i * 0.07;
      const jump = h > 0 && h < 0.42 ? Math.sin(h / 0.42 * Math.PI) * 3 : 0;
      const ty = (q ? q.y : s.y) + 1.5 + jump + Math.sin(this.t * 6 + i) * 0.2, k = 1 - Math.pow(0.00002, dt), tx = px;
      const ox = b.x, oy = b.y;
      b.x += (tx - b.x) * k; b.y += (ty - b.y) * k;
      this.place(b, b.x, b.y, Math.max(-0.6, Math.min(0.6, (b.y - oy) / Math.max(0.2, b.x - ox))), 24, false);
    });

    for (let i = this.gone.length - 1; i >= 0; i--) {
      const b = this.gone[i]; b.life -= dt; b.vy += 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      this.place(b, b.x, b.y, 0.4, 34, false);
      if (b.life <= 0) { this.scene.remove(b.g); this.gone.splice(i, 1); }
    }
    return met;
  }

  place(b, x, y, rot, beat, blink) {
    b.g.position.set(x, y, -1.8); b.g.rotation.z = rot;
    b.g.wing.rotation.z = -0.3 + Math.sin(this.t * beat + b.ph) * 0.7;
    b.g.eye.scale.y = blink ? 0.04 : 0.24;
  }
  leave(b, i) { b.vx = 6 + Math.random() * 30; b.vy = 8 + Math.random() * 16; b.life = 2.2; this.gone.push(b); }
  scatter(keep) { const n = this.line.length; while (this.line.length > keep) this.leave(this.line.pop()); return n - this.line.length; }
  cheer() { this.hop = 0; }
  remove() { for (const b of [...this.wild, ...this.line, ...this.gone]) this.scene.remove(b.g); }
}
