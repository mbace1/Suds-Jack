// Flying between floors: the same idea as the slide, but open air. s is metres along the way,
// u is metres to the right, y is metres up. Storm clouds knock drops loose; nothing here can kill.
import { Ride } from './ride.js?v=17';
export const FLY = { speed: 25, push: 5, boost: 20, steer: 46, climb: 34, flap: 7.5, drag: 2.7, sink: 5, wide: 10, low: -5, high: 8 };
export class Flight extends Ride {
  constructor(r, len = 460) {
    super(r, len, { pitch: 0.02, swing: 0.22, end: 34 }); this.fly = true; this.items = []; this.vy = 0; this.roll = 0; this.hit = 0; this.y = 0; let s = 36;
    while (s < len - 24) { const n = 7 + Math.floor(r() * 7), x = (r() - 0.5) * 12, y = -2 + r() * 7, a = r() * 6.283, wide = 1.5 + r() * 3; for (let i = 0; i < n; i++) { const k = i / n * 5; this.items.push({ s: s + i * 2.6, u: x + Math.sin(k + a) * wide, y: y + Math.cos(k + a) * wide * 0.7, on: true }); }
      s += n * 2.6 + 8; const e = r(); if (e < 0.45) { this.items.push({ s, u: x * 0.6, y: y * 0.7, ring: true, on: true }); s += 9; } else if (e < 0.9) { for (let i = 0; i < 2; i++) this.items.push({ s: s + i * 9, u: (r() - 0.5) * 15, y: -3 + r() * 9, storm: true, on: true }); s += 20; } }
  }
  on(s, x, y = 0) { const g = this.at(s); return g.p.map((v, j) => v + g.r[j] * x + g.u[j] * y); }
  step(dt, it, say) {
    const K = FLY, g = this.at(this.s); if (it.dash && this.fast < 0.3) { this.fast = 1; this.roll = 1; say('dash', {}); } this.fast = Math.max(0, this.fast - dt * 0.8); this.roll = Math.max(0, this.roll - dt * 1.7); this.hit = Math.max(0, this.hit - dt);
    this.speed = K.speed + this.fast * K.boost - g.f[1] * 16 - this.hit * 6; this.s += this.speed * dt; if (it.jump) { this.vy += K.flap; this.flapT = 1; say('flap', {}); } this.flapT = Math.max(0, (this.flapT || 0) - dt * 2.5);
    this.v += (it.mx * K.steer - this.v * K.drag) * dt; this.vy += (it.mz * K.climb - (it.mz ? 0 : K.sink) - this.vy * K.drag) * dt; this.u += this.v * dt; this.y += this.vy * dt;
    if (Math.abs(this.u) > K.wide) { this.u = Math.sign(this.u) * K.wide; this.v = 0; } if (this.y < K.low || this.y > K.high) { this.y = Math.max(K.low, Math.min(K.high, this.y)); this.vy = 0; }
    for (const q of this.items) { if (!q.on) continue; const d = q.s - this.s; if (d < -1.5) { q.on = false; if (!q.ring && !q.storm) this.streak = 0; continue; } if (Math.abs(d) > 1.4) continue; const e = Math.hypot(q.u - this.u, q.y - this.y - 0.8); if (e > (q.ring ? 3.4 : q.storm ? 2.3 : 1.9)) continue; q.on = false; if (q.ring) { this.fast = 1; say('ring', {}); } else if (q.storm) { if (this.roll > 0) { say('ring', {}); continue; } this.got = Math.max(0, this.got - 8); this.streak = 0; this.hit = 1; say('zap', {}); } else { this.got++; this.streak++; say('drop', { n: this.streak }); } }
    return this.s >= this.len;
  }
}
