// two/fx3.js — Season 3's small things: missiles, torn plates, sparks off the road, rain, wind.
// The convoy stands still in its own frame, so the air and the road both run backwards: whatever
// is loose is taken by them, and that is most of what tells you how fast you are going.
import { Fx } from './fx.js';
const R = Math.random, r1 = () => R() * 2 - 1, UP = { x: 0, y: 1, z: 0 }, FIRE = [8, 2.7, .55], WHITE = [7, 5.2, 3], ZAP = [4.6, 5.6, 10], BARE = 2;
/** Which paint a truck wears: the same five as the shader, two numbers further on. */
const coat = h => (h < .24 ? 3 : h < .46 ? 4 : h < .64 ? 5 : h < .82 ? 6 : 7);

export class RoadFx extends Fx {
  constructor() { super(); this.arcs = []; this.dust = Array.from({ length: 420 }, () => ({ x: r1(), y: R(), z: r1(), k: .4 + R() * .6 })); this.due = 0; this.shift = 0; }
  clear() { super.clear(); this.arcs.length = 0; }
  ground(x, z) { const r = this.sim?.road; return r ? (r.solid(x, z) ? 0 : -99) : 0; }
  /** Flat pieces of steel, in one paint. */
  plates(of, p, d, n, speed, spread, size, life, hot) { for (let i = 0; i < n; i++) { const s = speed * (.2 + R()); this.of = of; this.shard({ x: p.x + r1() * size * 3, y: p.y + r1() * size * 2, z: p.z + r1() * size * 3 }, { x: d.x * s + r1() * spread, y: d.y * s + Math.abs(r1()) * spread, z: d.z * s + r1() * spread }, size, life * (.6 + R() * .7), hot * R()); const h = this.H[this.H.length - 1]; h.sy = size * .09; h.sx *= 1.2; } this.of = 0; }
  arc(p, h, k = 1, life = .22) { const a = [{ ...p }]; let x = p.x, z = p.z; for (let y = 0; y < h;) { y += 2.2 + R() * 3; x += r1() * 1.7; z += r1() * 1.7; a.push({ x, y: p.y + y, z }); if (R() < .3) { let u = x, v = y, w = z; const b = [{ x: u, y: p.y + v, z: w }]; for (let i = 0; i < 4; i++) { u += r1() * 2.4 + 1; v -= R() * 2; w += r1() * 2.4; b.push({ x: u, y: p.y + v, z: w }); } this.arcs.push({ a: b, k: k * .4, life, t: life }); } } this.arcs.push({ a, k, life, t: life }); }

  on(e) {
    const p = e.p, t = e.type, back = e.d && { x: -e.d.x, y: -e.d.y, z: -e.d.z };
    if (t === 'hit') { this.burst(p, back, 8, 8, 4, .3, .020, FIRE, 1); this.glow({ ...p }, .5, .2); }
    else if (t === 'kill') { this.burst(p, e.d || UP, 26, 9, 5, .6, .026, FIRE, 1); this.bones(p, e.d || UP, 9, 7, 4.2, .15, 1.1, .75); this.glow({ ...p }, 1.1, .32); this.spark(p, { x: 0, y: 0, z: 0 }, .16, .9, [5, 1.8, .4], 0, 0); }
    else if (t === 'crumble') { this.burst(p, UP, 80, 8, 9, .9, .03, FIRE, 1); this.plates(BARE, p, e.d || UP, 34, 6, 7, .24, 1.6, .9); this.bones(p, e.d || UP, 16, 6, 7, .2, 1.5, .9); this.glow({ ...p }, 2.6, .8); }
    else if (t === 'dart') { for (let i = 0; i < 4; i++) this.spark({ x: this.sim.eye.x + e.d.x, y: this.sim.eye.y - .3, z: this.sim.eye.z + e.d.z }, { x: r1() * 2, y: r1() * 2, z: 3 + R() * 4 }, .18, .014, WHITE, 1, 0); }
    else if (t === 'fizz') this.burst(p, UP, 5, 3, 3, .25, .014, FIRE, 1);
    else if (t === 'bang') { const k = Math.min(1.6, e.v / 8); this.burst(p, { x: 0, y: .5, z: 1 }, Math.round(26 * k), 10, 6, .6, .024, FIRE, 1); this.plates(BARE, p, { x: 0, y: .8, z: .4 }, Math.round(4 * k), 5, 5, .12, 1.1, .8); if (e.v > 6) this.glow({ ...p }, .9 * k, .22); }
    else if (t === 'bitten') { this.burst(p, UP, 34, 9, 6, .6, .026, FIRE, 1); this.plates(BARE, p, UP, 9, 6, 5, .15, 1.2, 1); this.glow({ ...p }, 1.2, .4); }
    else if (t === 'open') { for (const [q, s] of [[e.q, -1], [p, 1]]) { this.burst(q, { x: 0, y: .1, z: s }, 60, 16, 5, .8, .032, WHITE, 1); this.plates(3 + Math.floor(R() * 5), q, { x: 0, y: .3, z: s }, 12, 10, 6, .22, 1.5, .9); } this.glow({ ...p }, 2.4, .9); }
    else if (t === 'blown') { this.burst(p, { x: 0, y: .3, z: 1 }, 80, 18, 7, .8, .034, WHITE, 1); this.plates(BARE, p, { x: 0, y: .5, z: 1 }, 16, 12, 7, .2, 1.3, 1); this.glow({ ...p }, 2.4, .5); }
    else if (t === 'warn') this.burst(p, UP, 14, 5, 5, .4, .022, [8, .8, .12], 1);
    else if (t === 'wreck') { this.burst({ x: p.x, y: .2, z: p.z - 3 }, { x: 0, y: .6, z: 1 }, 60, 13, 7, .8, .028, FIRE, 1); this.plates(BARE, { x: p.x, y: .6, z: p.z - 3 }, { x: 0, y: .9, z: .4 }, 10, 8, 6, .18, 1.5, .8); this.glow({ ...p }, 1.6, .5); }
    else if (t === 'boom') { this.burst(p, UP, 110, 13, 12, .95, .036, FIRE, 1); this.plates(coat(e.hue), p, UP, e.kind === 'box' ? 26 : 8, 9, 10, .34, 1.9, .8); this.plates(BARE, p, UP, 22, 9, 10, .28, 1.9, .9); for (let i = 0; i < 9; i++) this.spark({ x: p.x + r1() * 1.6, y: p.y + r1(), z: p.z + r1() * 3 }, { x: r1() * 3, y: 2 + R() * 4, z: r1() * 3 }, .35 + R() * .3, 1.1 + R(), [2.6, .75, .14], 0, 0, 2); this.glow({ ...p }, 5, .7); this.ring(p.x, p.z, 1.4, 24, .6); }
    else if (t === 'strike') { this.arc(p, 70, 1.6, .30); this.arc(p, 70, .8, .20); this.burst(p, UP, 80, 12, 10, .6, .026, ZAP, 1); this.plates(BARE, p, UP, 14, 9, 7, .2, 1.4, 1); this.ring(p.x, p.z, 1.6, 30, .5); }
    else if (t === 'slam') { for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, s = 6 + R() * 8; this.spark({ x: p.x + Math.cos(a) * .7, y: p.y + .1, z: p.z + Math.sin(a) * .7 }, { x: Math.cos(a) * s, y: 1 + R() * 5, z: Math.sin(a) * s }, .5 + R() * .3, .024, [2.2, 5, 6], 1); } this.plates(BARE, p, UP, 7, 7, 5, .13, 1, .4); }
    else if (t === 'deck' && e.fresh) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; this.spark({ x: p.x + Math.cos(a) * .4, y: p.y + .06, z: p.z + Math.sin(a) * .4 }, { x: Math.cos(a) * 4, y: 1, z: Math.sin(a) * 4 }, .3, .018, [.6, 3.6, 4.4], 1, -4); }
    else if (t === 'land' && e.v > 9) this.burst({ x: this.sim.p.feet.x, y: this.sim.p.feet.y + .05, z: this.sim.p.feet.z }, UP, 10, 3, 4, .3, .016, FIRE, 1);
    else if (t === 'fall') this.burst(p, { x: 0, y: -.2, z: 0 }, 30, 6, 7, .6, .024, FIRE, 1);
    else if (t === 'charge2') this.arc(p, 26, .25, .25);
  }

  /** The wind takes sparks, the road takes scrap; missiles and wrecks leave fire behind them. */
  extra(dt, sim) {
    const r = sim.road; if (!r) return; const V = r.V, e = sim.eye; for (const s of this.S) s.vz += V * Math.min(1, s.drag * dt); for (const h of this.H) h.vz += h.y < .25 ? (V - h.vz) * Math.min(1, dt * 7) : V * dt * .5;
    for (const g of this.G) g.z += V * dt; for (const a of this.arcs) a.life -= dt; this.arcs = this.arcs.filter(a => a.life > 0);
    this.due += dt * 60; const n = Math.min(3, Math.floor(this.due)); this.due -= n; if (this.due > 3) this.due = 0;
    for (let i = 0; i < n; i++) {
      for (const o of r.darts) this.spark({ x: o.p.x, y: o.p.y, z: o.p.z }, { x: r1() * .8, y: r1() * .8, z: r1() * .8 }, .22 + R() * .16, .030 + .02 * o.k, [6, 2.3 + o.k * 1.5, .6 + o.k * 1.5], .6, 0, 3);
      for (const b of r.trucks) { if (b.gone || b.p.z < e.z - 62) continue;
        if (b.scrape > .1 && b.at && R() < .8) this.spark(b.at, { x: r1() * 5, y: 1 + R() * 5, z: 4 + R() * 9 }, .3 + R() * .4, .020, FIRE, 1);
        if (b.wreck && R() < .55) { const m = b.m, x = r1() * b.half[0], z = r1() * b.half[2]; this.spark({ x: b.p.x + m[0] * x + m[6] * z, y: b.p.y + m[1] * x + m[7] * z, z: b.p.z + m[2] * x + m[8] * z }, { x: r1(), y: 1.5 + R() * 3, z: 0 }, .5 + R() * .5, .3 + R() * .5, [1.05, .23, .035], 0, 1, 2.5); }
        else if (b.fail && R() < .7) this.spark({ x: b.p.x + (R() < .5 ? -1 : 1) * b.half[0], y: b.p.y - .4, z: b.p.z + r1() * b.half[2] }, { x: r1() * 4, y: R() * 4, z: 2 }, .35, .018, [8, 1.2, .15], 1); }
    }
  }
  omen(put, q, k) { if (q.kind === 'skull' || q.kind === 'dread') { const s = q.kind === 'dread' ? 1.5 : 1; put(q.p.x, q.p.y, q.p.z, (.2 + .7 * k) * s, q.p.x, q.p.y, q.p.z, 2.1 * k, .14 * k, .03 * k, .25); } }

  /** Dust that passes you, rain when it rains, long threads when the wind hits, and the lightning itself. */
  air(put, dt, sim) {
    const r = sim.road, e = sim.eye, V = r ? r.V : 16, wet = r ? r.wet * (1 - r.dark) : 0, g = r?.gust && r.gust.t > 0 ? Math.sin(Math.min(1, r.gust.t / r.gust.long) * Math.PI) : 0; this.shift += dt;
    const many = Math.round(46 + 300 * wet + 90 * g); for (let i = 0; i < many && i < this.dust.length; i++) {
      const d = this.dust[i], rain = i >= 46 && i < 46 + 300 * wet, wind = !rain && i >= 46, v = wind ? V + 34 : V * .92; d.z += v * dt / 24; if (rain) d.y -= 1.9 * dt; if (d.z > 1) { d.z -= 2; d.x = r1(); d.y = R(); } if (d.y < 0) d.y += 1;
      const x = e.x + d.x * (wind ? 9 : 14), y = rain ? e.y - 3 + d.y * 10 : (wind ? e.y - 1.6 + d.y * 4 : .3 + d.y * 8), z = e.z + d.z * 24 - 4, near = Math.min(1, Math.hypot(x - e.x, y - e.y, z - e.z) / 3);
      if (rain) put(x, y + .52, z - V * .022, .0075, x, y, z, .30 * d.k * near, .37 * d.k * near, .50 * d.k * near, .6); else if (wind) put(x, y, z - 2.6, .010, x + (r.gust.x || 0), y, z, .85 * g * d.k * near, .62 * g * d.k * near, .42 * g * d.k * near, .4); else { const k = d.k * near * .8; put(x, y, z - V * .012, .011, x, y, z, 1.5 * k, .95 * k, .6 * k, .8); }
    }
    for (const a of this.arcs) { const k = a.k * (a.life / a.t) * (.6 + .4 * R()); for (let i = 1; i < a.a.length; i++) { const p = a.a[i - 1], q = a.a[i]; put(p.x, p.y, p.z, .10 + .07 * k, q.x, q.y, q.z, ZAP[0] * k, ZAP[1] * k, ZAP[2] * k, 1.2); } }
    if (r) for (const o of r.darts) { const L = .5 + o.k * .5; put(o.p.x - o.d.x * L, o.p.y - o.d.y * L, o.p.z - o.d.z * L, .040 + .018 * o.k, o.p.x, o.p.y, o.p.z, 7, 4.6, 2.4 + o.k * 3, 1.5); put(o.p.x, o.p.y, o.p.z, .22 + .12 * o.k, o.p.x, o.p.y, o.p.z, 1.5, .55, .15, 0); }
  }
}
