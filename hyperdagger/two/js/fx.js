// two/fx.js — sparks, embers, splinters, rings. Fed only by the simulation's events.
import { MAX_SPARK, MAX_SHARD } from './render.js';
import { DISC } from './sim.js';
const R = Math.random, r1 = () => R() * 2 - 1;
/** What you throw, by the level of the hand: bone first, colder and brighter as it learns. */
const DART = [0, [5, 3.4, 2], [4.6, 4, 3.6], [3.2, 4.4, 5.8], [2.4, 4.8, 7.4]];

export class Fx {
  constructor() { this.dart = DART; this.stone = 1; this.cold = [.16, .50, 1.05]; this.sparks = new Float32Array(MAX_SPARK * 12); this.shards = new Float32Array(MAX_SHARD * 12); this.rings = new Float32Array(16); this.glows = new Float32Array(16); this.S = []; this.H = []; this.G = []; this.L = []; this.embers = []; for (let i = 0; i < 90; i++) this.embers.push(this._ember(true)); this.ns = this.nh = 0; }
  clear() { this.S.length = this.H.length = this.G.length = this.L.length = 0; }
  _ember(any) { const a = R() * 6.283, r = Math.sqrt(R()) * 22; return { x: Math.cos(a) * r, y: any ? R() * 9 : -1, z: Math.sin(a) * r, v: .25 + R() * .9, p: R() * 9, w: .010 + R() * .022, k: .5 + R() * 1.6 }; }
  /** The height things bounce at, far down where there is no floor. */
  ground(x, z) { return x * x + z * z < DISC * DISC ? 0 : -99; }
  spark(p, v, life, w, c, core = 1, g = -14, drag = 1.4) { if (this.S.length > MAX_SPARK - 220) this.S.shift(); this.S.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, life, t: life, w, c, core, g, drag }); }
  shard(p, v, size, life, hot) { if (this.H.length >= MAX_SHARD) this.H.shift(); const a = r1(), b = r1(), c = r1(), l = Math.hypot(a, b, c) || 1; this.H.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, ax: a / l, ay: b / l, az: c / l, a: R() * 6, w: r1() * 14, sx: size * (.5 + R()), sy: size * (.25 + R() * .5), sz: size * (.4 + R() * .7), life, t: life, hot, of: this.of }); }
  ring(x, z, k, speed = 17, life = .75) { this.G.push({ x, z, r: .4, k, speed, life, t: life }); if (this.G.length > 4) this.G.shift(); }
  glow(p, k, life) { this.L.push({ p, k, life, t: life }); if (this.L.length > 4) this.L.shift(); }
  burst(p, d, n, speed, spread, life, w, c, core) { for (let i = 0; i < n; i++) { const s = speed * (.25 + R()); this.spark(p, { x: d.x * s + r1() * spread, y: d.y * s + r1() * spread + 1, z: d.z * s + r1() * spread }, life * (.4 + R() * .8), w * (.5 + R()), c, core); } }
  bones(p, d, n, speed, spread, size, life, hot) { for (let i = 0; i < n; i++) { const s = speed * (.2 + R()); this.shard({ x: p.x + r1() * size * 2, y: p.y + r1() * size * 2, z: p.z + r1() * size * 2 }, { x: d.x * s + r1() * spread, y: d.y * s + Math.abs(r1()) * spread, z: d.z * s + r1() * spread }, size, life * (.6 + R() * .7), hot); } }

  on(e) {
    const back = e.d && { x: -e.d.x, y: -e.d.y, z: -e.d.z };
    if (e.type === 'carve') { this.burst(e.p, back, 5, 9, 3.2, .38, .020, [7, 2.4, .5], 1); if (R() < .5) this.bones(e.p, back, 1, 6, 2.5, .07, .8, 1); }
    else if (e.type === 'hit') this.burst(e.p, back, 6, 8, 3, .3, .018, [6, 2.2, .6], 1);
    else if (e.type === 'chip') this.burst(e.p, { x: e.d.x * .3, y: .8, z: e.d.z * .3 }, 2, 4, 1.6, .25, .014, [4, 1.2, .25], 1);
    else if (e.type === 'kill') { this.burst(e.p, e.d, 26, 9, 5, .6, .026, [7, 2, .4], 1); this.bones(e.p, e.d, 11, 7, 4.2, .15, 1.1, .75); this.glow({ ...e.p }, 1.3, .35); this.spark(e.p, { x: 0, y: 0, z: 0 }, .16, .95, [5, 1.6, .35], 0, 0); }
    else if (e.type === 'open') { this.burst(e.q, e.d, 90, 22, 4, .8, .034, [9, 4, 1.2], 1); this.burst(e.p, back, 40, 13, 4, .6, .028, [9, 3.4, .9], 1); this.bones(e.q, e.d, 16, 15, 4, .17, 1.2, 1); this.glow({ ...e.q }, 3, .8); }
    else if (e.type === 'split') { for (let i = 0; i < 3; i++) this.burst({ x: e.p.x + e.d.x * (i - 1) * 1.6, y: e.p.y + (i - 1) * .8, z: e.p.z + e.d.z * (i - 1) * 1.6 }, e.d, 55, 13, 9, .95, .034, [9, 3, .6], 1); this.bones(e.p, e.d, 60, 12, 9, .17, 1.5, 1); this.glow({ ...e.p }, 5, .9); this.ring(e.p.x, e.p.z, 1, 15); }
    else if (e.type === 'crumble') { this.burst(e.p, { x: 0, y: 1, z: 0 }, 80, 7, 8, .9, .03, [7, 1.8, .35], 1); this.bones(e.p, e.d, 60, 5, 7, .28, 1.6, .9); this.ring(e.p.x, e.p.z, .7, 11); }
    else if (e.type === 'slam') { this.ring(e.p.x, e.p.z, 1.15 * e.power, 21); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, s = 7 + R() * 9; this.spark({ x: e.p.x + Math.cos(a) * .7, y: .1, z: e.p.z + Math.sin(a) * .7 }, { x: Math.cos(a) * s, y: 1 + R() * 6, z: Math.sin(a) * s }, .5 + R() * .4, .026, [7, 2.2, .5], 1); } this.bones(e.p, { x: 0, y: 1, z: 0 }, 14, 8, 5, .13, 1, .8); }
    else if (e.type === 'thud') { this.ring(e.p.x, e.p.z, .4, 9, .5); this.bones({ x: e.p.x, y: .4, z: e.p.z }, { x: 0, y: 1, z: 0 }, 8, 4, 4, .14, .9, .5); }
    else if (e.type === 'charge') this.burst(e.p, { x: 0, y: .2, z: 0 }, 24, 4, 6, .6, .03, [7, .8, .12], 1);
    else if (e.type === 'crack') this.burst(e.p, back, 6, 9, 3, .3, .02, e.maw ? [8, 3, .8] : [6, 1.6, .3], 1);
    else if (e.type === 'link') { this.burst(e.p, e.d, 34, 11, 6, .7, .028, [8, 2.2, .4], 1); this.bones(e.p, e.d, 12, 9, 5, .17, 1.2, 1); if (!e.ride || R() < .4) this.glow({ ...e.p }, 1.6, .4); }
    else if (e.type === 'squash') { this.burst(e.p, { x: 0, y: 1, z: 0 }, 40, 6, 6, .7, .026, [7, 1.6, .3], 1); this.bones(e.p, { x: 0, y: 1, z: 0 }, 22, 6, 6, .16, 1.3, .8); this.glow({ ...e.p }, 1.8, .5); }
    else if (e.type === 'slain' || e.type === 'gutted') { for (let i = 0; i < 90; i++) { const a = R() * 6.283, s = 6 + R() * 12; this.spark(e.p, { x: Math.cos(a) * s, y: r1() * 8, z: Math.sin(a) * s }, .7 + R() * .7, .032, [9, 3, .7], 1, -6); } this.glow({ ...e.p }, 5, 1.1); this.ring(Math.max(-9, Math.min(9, e.p.x)), Math.max(-9, Math.min(9, e.p.z)), 1.3, 19, 1); }
    else if (e.type === 'rise') { this.ring(e.p.x, e.p.z, .9, 9, .9); this.bones({ x: e.p.x, y: .3, z: e.p.z }, { x: 0, y: 1, z: 0 }, 16, 9, 4, .2, 1.3, .9); }
    else if (e.type === 'thump') this.ring(e.p.x, e.p.z, .35, 8, .4);
    else if (e.type === 'gem' || e.type === 'eat') { const mine = e.type === 'gem', n = mine ? 4 : 10; for (let i = 0; i < n; i++) this.spark(e.p, { x: r1() * 3, y: r1() * 3, z: r1() * 3 }, .25, .016, [.8, 2.4, 4.6], 1, 0); }
  }

  step(dt, sim) {
    this.sim = sim; this.extra?.(dt, sim);
    for (const s of this.S) { s.life -= dt; const k = Math.max(0, 1 - s.drag * dt); s.vx *= k; s.vz *= k; s.vy = s.vy * k + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < 3) { const g = this.ground(s.x, s.z) + .03; if (s.y < g) { s.y = g; s.vy *= -.4; if (s.wet) s.life = 0; } } } this.S = this.S.filter(s => s.life > 0);
    for (const h of this.H) { h.life -= dt; h.vy -= 19 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; h.a += h.w * dt; h.hot = Math.max(0, h.hot - dt * .9); const g = h.y < 3 ? this.ground(h.x, h.z) + h.sy : -99; if (h.y < g) { h.y = g; if (h.vy < 0) h.vy *= -.35; h.vx *= .75; h.vz *= .75; h.w *= .6; } } this.H = this.H.filter(h => h.life > 0);
    for (const g of this.G) { g.life -= dt; g.r += g.speed * dt; } this.G = this.G.filter(g => g.life > 0); for (const l of this.L) l.life -= dt; this.L = this.L.filter(l => l.life > 0);
    this.rings.fill(0); this.G.forEach((g, i) => this.rings.set([g.x, g.z, g.r, g.k * (g.life / g.t)], i * 4)); this.glows.fill(0); this.L.forEach((l, i) => this.glows.set([l.p.x, l.p.y, l.p.z, l.k * (l.life / l.t)], i * 4));
    const o = this.sparks, far = p => Math.hypot(p.x - sim.eye.x, p.y - sim.eye.y, p.z - sim.eye.z); let n = 0, m = 0; const put = (ax, ay, az, w, bx, by, bz, r, g, b, core) => { if (n >= MAX_SPARK) return; o.set([ax, ay, az, w, bx, by, bz, 0, r, g, b, core], n++ * 12); };
    for (const b of sim.bolts) { const near = Math.hypot(b.p.x - sim.eye.x, b.p.y - sim.eye.y, b.p.z - sim.eye.z), L = Math.min(1.1, near * .22); put(b.p.x - b.d.x * L, b.p.y - b.d.y * L, b.p.z - b.d.z * L, .017 * Math.min(1, near / 3), b.p.x, b.p.y, b.p.z, ...this.dart[sim.level], 1.6); }
    // something is coming: a thread of light where the ground will open, a red breath where a skull will be
    for (const q of sim.omens) { const k = Math.max(0, Math.min(1, 1 - q.t / .8)); if (q.t > .85) continue; if (this.omen) this.omen(put, q, k); else if (q.kind === 'skull') put(q.p.x, q.p.y, q.p.z, .2 + .7 * k, q.p.x, q.p.y, q.p.z, 1.6 * k, .12 * k, .03 * k, .2); else put(q.p.x, -.2, q.p.z, .05 + .16 * k, q.p.x, 17, q.p.z, 3.4 * k, .42 * k, .08 * k, .5); }
    // gems: cut stones with their own cold light
    for (const g of sim.gems) { if (m >= MAX_SHARD - 60) break; const left = 16 - g.t; if (left < 3 && Math.sin(g.t * 26) > .2) continue; const k = Math.min(1, g.t * 6) * Math.min(1, far(g.p) / 1.6), bob = g.fly ? 0 : Math.sin(g.t * 3 + g.id) * .05, L = Math.hypot(.18, 1, .1); this.shards.set([g.p.x, g.p.y + bob, g.p.z, .6 + .4 * Math.sin(g.t * 5 + g.id), .18 / L, 1 / L, .1 / L, g.t * 2.6 + g.id, .13 * k, .24 * k, .13 * k, this.stone], m++ * 12); const t = g.fly ? .035 : 0; put(g.p.x - g.v.x * t, g.p.y + bob - g.v.y * t, g.p.z - g.v.z * t, .20 * k, g.p.x, g.p.y + bob, g.p.z, ...this.cold, 0); }
    for (const s of this.S) { const k = Math.min(1, s.life / s.t * 1.6), q = .022; put(s.x - s.vx * q, s.y - s.vy * q, s.z - s.vz * q, s.w, s.x, s.y, s.z, s.c[0] * k, s.c[1] * k * k, s.c[2] * k * k, s.core); }
    if (this.air) this.air(put, dt, sim); else for (const e of this.embers) { e.p += dt; e.y += e.v * dt; e.x += Math.sin(e.p * .9) * dt * .4; e.z += Math.cos(e.p * .7) * dt * .4; if (e.y > 10) Object.assign(e, this._ember(false)); const f = (.55 + .45 * Math.sin(e.p * 5)) * e.k; put(e.x, e.y, e.z, e.w, e.x, e.y + .02, e.z, 3.4 * f, .72 * f, .12 * f, 1); }
    this.ns = n; for (const h of this.H) { if (m >= MAX_SHARD) break; const k = Math.min(1, h.life * 3, Math.hypot(h.x - sim.eye.x, h.y - sim.eye.y, h.z - sim.eye.z) / 4); this.shards.set([h.x, h.y, h.z, h.hot, h.ax, h.ay, h.az, h.a, h.sx * k, h.sy * k, h.sz * k, h.of || 0], m++ * 12); } this.nh = m;
  }
}
