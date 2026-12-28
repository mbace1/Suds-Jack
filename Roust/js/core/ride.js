// The water slide between floors: a path, a half pipe around it, and things to gather on the way.
// s is metres along it, u is the angle up the side, y is height off the water.
export const PIPE = 4.2, RIDE = { speed: 25, push: 7, boost: 19, steer: 15, pull: 9, drag: 2.6, jump: 9.5, grav: 21, wall: 1.25 };
const TAU = Math.PI * 2;
export class Ride {
  constructor(r, len = 420, { pitch: tilt = 0.17, swing = 0.2, end = 16 } = {}) {
    const a = r() * TAU, b = r() * TAU, c = r() * TAU, w = 0.7 + r() * 0.5; this.len = len; this.pts = []; this.items = []; let x = 0, y = 0, z = 0, yaw = r() * TAU;
    for (let i = 0; i <= len + 60; i++) {
      const calm = Math.min(1, i / 40), k = calm * w * (0.030 * Math.sin(i * 0.031 + a) + 0.026 * Math.sin(i * 0.073 + b)), pitch = (tilt > 0.1 ? 0.1 : 0) + calm * (tilt + swing * Math.sin(i * 0.045 + c)); yaw += k; const fx = -Math.sin(yaw) * Math.cos(pitch), fy = -Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
      this.pts.push({ x, y, z, yaw, k, fx, fy, fz, bank: -k * 9 }); x += fx; y += fy; z += fz;
    }
    const drop = this.pts[len].y; for (const p of this.pts) p.y += end - drop; // ends just over the hills
    for (let s = 34; s < len - 20;) { const n = 8 + Math.floor(r() * 9), u0 = (r() - 0.5) * 1.5, v = (r() - 0.5) * 0.26, up = r() < 0.25; for (let i = 0; i < n; i++) this.items.push({ s: s + i * 2, u: Math.max(-1, Math.min(1, u0 + v * i)), y: up ? 1.2 + Math.sin(i / n * Math.PI) * 1.6 : 0.5, on: true }); s += n * 2 + 7; if (r() < 0.45) { this.items.push({ s, u: 0, y: 0, ring: true, on: true }); s += 9; } }
    this.s = 4; this.u = 0; this.v = 0; this.y = 0; this.vy = 0; this.fast = 0; this.got = 0; this.streak = 0;
  }
  // The frame at s: where the bottom of the pipe is and which way is right and up.
  at(s) {
    const i = Math.max(0, Math.min(this.pts.length - 2, Math.floor(s))), t = Math.max(0, Math.min(1, s - i)), a = this.pts[i], b = this.pts[i + 1], m = k => a[k] + (b[k] - a[k]) * t, f = [m('fx'), m('fy'), m('fz')], q = m('yaw'), n = m('bank'), r0 = [Math.cos(q), 0, -Math.sin(q)], u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]], C = Math.cos(n), S = Math.sin(n);
    return { p: [m('x'), m('y'), m('z')], f, yaw: q, k: m('k'), r: r0.map((v, j) => v * C + u0[j] * S), u: u0.map((v, j) => v * C - r0[j] * S) };
  }
  // A point u up the side and y off the surface (towards the middle of the pipe).
  on(s, u, y = 0) { const g = this.at(s), R = PIPE - y, a = Math.sin(u) * R, b = PIPE - Math.cos(u) * R; return g.p.map((v, j) => v + g.r[j] * a + g.u[j] * b); }
  step(dt, it, say) {
    const K = RIDE; if (it.dash && this.fast < 0.3) { this.fast = 1; say('dash', {}); } this.fast = Math.max(0, this.fast - dt * 0.8);
    const g = this.at(this.s), speed = K.speed + it.mz * K.push + this.fast * K.boost - g.f[1] * 14; this.speed = speed; this.s += speed * dt;
    this.v += (it.mx * K.steer - Math.sin(this.u) * K.pull + g.k * speed * speed * 0.16 - this.v * K.drag * PIPE / 2) * dt / PIPE * 2; this.u += this.v * dt; if (Math.abs(this.u) > K.wall) { this.u = Math.sign(this.u) * K.wall; this.v *= -0.3; }
    if (it.jump && this.y <= 0) { this.vy = K.jump; say('jump', {}); } this.vy -= K.grav * dt; const was = this.y; this.y = Math.max(0, this.y + this.vy * dt); if (!this.y) { if (was > 0) say('splash', {}); this.vy = 0; }
    for (const q of this.items) { if (!q.on) continue; const d = q.s - this.s; if (d < -1.5) { q.on = false; if (!q.ring) this.streak = 0; continue; } if (Math.abs(d) > 1.4) continue; if (q.ring ? true : Math.abs(q.u - this.u) * PIPE < 1.15 && Math.abs(q.y - this.y - 0.5) < 1.5) { q.on = false; if (q.ring) { this.fast = 1; say('ring', {}); } else { this.got++; this.streak++; say('drop', { n: this.streak }); } } }
    return this.s >= this.len;
  }
}
