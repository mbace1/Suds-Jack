// THE WATER — the river's pure functions, plus the three things that make it
// behave like water around THIS run: rocks, holes and splashes.
//
//   rocks     the current bends round a rock, piles up on its upstream face
//             (a pillow) and goes slack behind it (an eddy you can sit in)
//   holes     under every drop the surface water runs back upstream — a
//             stopper that holds a slow tube and spits out a fast one
//   ripples   anything that lands throws a ring wave that travels, lifts
//             what it passes under and shoves it outward
//
// No three.js, no physics engine, no DOM. The sim floats bodies on height()
// and drags them with flow(); the view draws the same two functions, so what
// rocks your tube is what you saw coming.

import * as R from './river.js?v=5';

const BUCKET = 8;
const MAX_RIPPLES = 40;

export class Water {
  constructor(rocks = []) {
    this.t = 0;
    this.ripples = [];
    this.rocks = rocks;
    this.buckets = new Map();
    for (const k of rocks) {
      const b = Math.floor(k.s / BUCKET);
      for (const i of [b - 1, b, b + 1]) { if (!this.buckets.has(i)) this.buckets.set(i, []); this.buckets.get(i).push(k); }
    }
  }
  step(dt) {
    this.t += dt;
    for (let i = this.ripples.length - 1; i >= 0; i--) { const r = this.ripples[i]; r.age += dt; if (r.age >= r.life) this.ripples.splice(i, 1); }
  }
  // a ring wave from (x, z): amp in metres at the source
  splash(x, z, amp = 0.4, speed = 4.5, life = 2.2) {
    if (this.ripples.length >= MAX_RIPPLES) this.ripples.shift();
    this.ripples.push({ x, z, amp, speed, life, age: 0 });
  }
  // strength of the hole under each drop at (s, u): 0..1
  _hole(s, u) {
    let k = 0;
    for (const [d, h] of R.DROPS) {
      const a = s - (d + 2), L = 2.5 + h;
      if (a <= 0 || a >= L) continue;
      const hw = R.halfW(s), lat = Math.max(0, 1 - Math.abs(u) / (hw * 0.75));
      k = Math.max(k, Math.sin(Math.PI * a / L) * Math.min(1, h / 4) * Math.min(1, lat * 2.5));
    }
    return k;
  }
  height(x, z) {
    const s = -z, t = this.t;
    let h = R.waterY(x, z, t);
    const near = this.buckets.get(Math.floor(s / BUCKET));
    if (near) {
      const sp = R.speed(s) / 6;
      for (const k of near) {
        const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz);
        if (d > k.r * 3.2 || d < 1e-3) continue;
        const up = dz / d;                                   // +1 on the upstream face
        const ring = Math.exp(-(((d - k.r) / 0.7) ** 2));
        h += sp * ring * (up > 0 ? 0.32 * up : 0.2 * up) * Math.min(1.6, 0.6 + k.r * 0.4);    // pillow in front, trough behind: bigger on a boulder
      }
    }
    const hole = this._hole(s, x - R.cx(s));
    if (hole > 0) h += 0.42 * hole * (0.55 + 0.45 * Math.sin(x * 3.1 + t * 9) * Math.sin(s * 2.5 - t * 7));
    for (const r of this.ripples) {
      const d = Math.hypot(x - r.x, z - r.z), f = 1 - r.age / r.life;
      const q = (d - r.speed * r.age) / 0.8;
      if (q > 3 || q < -3) continue;
      h += r.amp * f * Math.sqrt(f) * Math.exp(-q * q) / (1 + 0.15 * d);
    }
    return h;
  }
  // Slope of the surface with the river's own fall taken out: what is left is
  // the faces of waves, pillows and holes — the part a floating thing slides
  // down. Clamped, because a foam pile is not a cliff.
  grad(x, z, h0, out) {
    const e = 0.3, s = -z, b0 = h0 - R.surfY(s);
    let gx = (this.height(x + e, z) - R.surfY(s) - b0) / e;
    let gz = (this.height(x, z + e) - R.surfY(s - e) - b0) / e;
    const m = Math.hypot(gx, gz);
    if (m > 0.9) { gx *= 0.9 / m; gz *= 0.9 / m; }
    out.x = gx; out.z = gz;
    return out;
  }
  flow(x, z, out) {
    R.flow(x, z, out, this.t);
    if (out.x === 0 && out.z === 0) return out;
    const s = -z;
    const near = this.buckets.get(Math.floor(s / BUCKET));
    if (near) {
      for (const k of near) {
        const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz);
        if (d > k.r * 4.5 || d < 1e-3) continue;
        const nx = dx / d, nz = dz / d;
        if (d < k.r * 3) {                                   // bend round it
          const toward = -(out.x * nx + out.z * nz);
          if (toward > 0) { const q = Math.min(1.3, (k.r / d) ** 2) * 1.2 * toward; out.x += nx * q; out.z += nz * q; }
        }
        if (dz < 0) {                                        // the eddy in its lee
          const e = Math.exp(-((dx / k.r) ** 2)) * Math.exp(-(((-dz - 1.6 * k.r) / (1.4 * k.r)) ** 2));
          out.x *= 1 - 0.9 * e; out.z *= 1 - 1.18 * e;        // a pool: the water behind a rock creeps back UP to it
        }
      }
    }
    const hole = this._hole(s, x - R.cx(s));
    if (hole > 0) out.z *= 1 - 1.15 * hole;                   // past 0: the surface runs back upstream
    for (const r of this.ripples) {
      const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz);
      const q = (d - r.speed * r.age) / 0.8;
      if (q > 3 || q < -3 || d < 0.05) continue;
      const p = r.amp * (1 - r.age / r.life) * Math.exp(-q * q) * 5 / (1 + 0.15 * d);
      out.x += dx / d * p; out.z += dz / d * p;
    }
    return out;
  }
}
