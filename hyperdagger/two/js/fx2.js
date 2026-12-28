// two/fx2.js — Season 2's small things: drops, foam, gold and jade splinters, sunlight.
import { Fx } from './fx.js';
import { WAVE, SEA } from './sea.js';
const R = Math.random, r1 = () => R() * 2 - 1, GOLD = 2, JADE = 3, STONE = 4;
const DROP = [.62, .78, .82], LIGHT = [6.5, 4.6, 2.1], JADES = [.25, 1.5, 1.2], GREY = [.75, .70, .60];

export class SeaFx extends Fx {
  constructor() { super(); this.dart = [0, [5, 4.1, 2.6], [5.4, 4.3, 2.4], [6.2, 4.4, 1.8], [7.4, 5, 1.7]]; this.stone = 5; this.cold = [1.0, .62, .16]; this.due = 0; }
  ground(x, z) { const s = this.sim?.sea; return s ? s.top(x, z) : -99; }
  /** Water: heavy, white, and gone when it lands. */
  drop(p, v, life = 1, w = .03, c = DROP, g = -17) { this.spark(p, v, life, w, c, .55, g, .5); this.S[this.S.length - 1].wet = true; }
  spray(p, n, up, wide, push = { x: 0, z: 0 }, w = .034, life = 1) { for (let i = 0; i < n; i++) { const a = R() * 6.283, k = wide * Math.sqrt(R()); this.drop({ x: p.x + Math.cos(a) * .3, y: p.y, z: p.z + Math.sin(a) * .3 }, { x: Math.cos(a) * k + push.x, y: up * (.3 + R()), z: Math.sin(a) * k + push.z }, life * (.5 + R() * .7), w * (.4 + R())); } }
  /** Splinters of one stuff. */
  bits(of, ...a) { this.of = of; this.bones(...a); this.of = 0; }

  on(e) {
    const p = e.p, back = e.d && { x: -e.d.x, y: -e.d.y, z: -e.d.z }, up = { x: 0, y: 1, z: 0 }, t = e.type;
    if (t === 'hit') { this.burst(p, back, 6, 8, 3, .3, .018, LIGHT, 1); this.bits(JADE, p, back, 2, 6, 2.5, .07, .8, .3); }
    else if (t === 'chip') { this.burst(p, up, 3, 4, 1.6, .3, .016, GREY, .6); if (R() < .5) this.bits(STONE, p, up, 1, 5, 1.6, .06, .8, 0); }
    else if (t === 'drip') { if (e.wave) { this.spray(p, 7, 3, 2.4, { x: back.x * 7, z: back.z * 7 }, .036, .7); this.burst(p, back, 2, 9, 2, .3, .02, LIGHT, 1); } else this.spray(p, 5, 5, .9, undefined, .026, .7); }
    else if (t === 'kill') { this.burst(p, e.d, 22, 9, 5, .6, .026, LIGHT, 1); this.bits(GOLD, p, e.d, 7, 7, 4.2, .14, 1.2, .35); this.bits(JADE, p, e.d, 5, 7, 4.2, .13, 1.2, .1); this.glow({ ...p }, .9, .35); this.spark(p, { x: 0, y: 0, z: 0 }, .14, .8, [3.2, 2.3, 1.1], 0, 0); }
    else if (t === 'crumble') { this.burst(p, up, 70, 8, 8, .9, .03, LIGHT, 1); this.bits(GOLD, p, e.d, 30, 7, 7, .24, 1.7, .5); this.bits(JADE, p, e.d, 26, 7, 7, .22, 1.7, .2); this.glow({ ...p }, 3, .8); this.ring(p.x, p.z, .6, 12); }
    else if (t === 'open') { this.burst(p, e.d, 60, 15, 4, .8, .034, LIGHT, 1); this.spray(e.q, 60, 6, 6, { x: -e.d.x * 9, z: -e.d.z * 9 }, .05, 1.1); this.spray(p, 40, 7, 4, { x: e.d.x * 4, z: e.d.z * 4 }, .045, 1); this.glow({ ...p }, 1.6, .9); }
    else if (t === 'clear') { if (e.how === 'door') { this.ring(p.x, p.z, 1.1, 18); this.spray({ x: p.x, y: p.y + 1, z: p.z }, 70, 7, 8, { x: -e.d.x * 5, z: -e.d.z * 5 }, .045, 1.1); this.burst({ x: p.x, y: p.y + 1.2, z: p.z }, { x: -e.d.x, y: .3, z: -e.d.z }, 60, 14, 7, .8, .032, LIGHT, 1); this.glow({ x: p.x, y: p.y + 1.4, z: p.z }, 3, .9); } else this.spray({ x: p.x, y: p.y - .3, z: p.z }, 26, 4, 4, { x: e.d.x * 6, z: e.d.z * 6 }, .036, .8); }
    else if (t === 'part') { for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const a = this.sim ? this.sim.p.yaw : 0, f = i / 46 * 9, l = s * (SEA.part + r1() * .4); this.drop({ x: p.x - Math.sin(a) * f + Math.cos(a) * l, y: p.y + .2, z: p.z - Math.cos(a) * f - Math.sin(a) * l }, { x: Math.cos(a) * s * 3 + r1(), y: 5 + R() * 6, z: -Math.sin(a) * s * 3 + r1() }, .8 + R() * .5, .05); } }
    else if (t === 'slam') { this.ring(p.x, p.z, 1.1 * e.power, 21); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, s = 7 + R() * 9; this.drop({ x: p.x + Math.cos(a) * .7, y: p.y + .1, z: p.z + Math.sin(a) * .7 }, { x: Math.cos(a) * s, y: 2 + R() * 6, z: Math.sin(a) * s }, .6 + R() * .4, .036); } this.bits(STONE, { x: p.x, y: p.y + .1, z: p.z }, up, 14, 8, 5, .12, 1, 0); }
    else if (t === 'splash') this.spray(p, 120, 11, 6, undefined, .055, 1.3);
    else if (t === 'ashore') { const k = WAVE[e.kind].bite; for (let i = 0; i < 60 * k; i++) { const l = r1() * 15, x = p.x - p.z / 12 * l, z = p.z + p.x / 12 * l; this.drop({ x, y: this.ground(x, z) + .3, z }, { x: -p.x / 12 * (2 + R() * 6), y: 5 + R() * 6 * k, z: -p.z / 12 * (2 + R() * 6) }, 1 + R() * .7, .05 + R() * .03); } this.bits(STONE, { x: p.x * 1.15, y: .8, z: p.z * 1.15 }, up, Math.round(14 * k), 9, 5, .22, 1.6, 0); }
    else if (t === 'toss') this.spray(p, 10, 6, 2.5, undefined, .034, .8);
    else if (t === 'leap') this.spray(p, 14, 4, 3, undefined, .036, .8);
    else if (t === 'spawn' && p) this.spray({ x: p.x, y: this.ground(p.x, p.z) + .1, z: p.z }, 24, 9, 2.6, undefined, .045, 1);
    else if (t === 'gem') for (let i = 0; i < 4; i++) this.spark(p, { x: r1() * 3, y: r1() * 3, z: r1() * 3 }, .25, .016, [4.6, 3, 1], 1, 0);
  }

  /** Every lip throws spray where you can see it, and so does the shore. */
  extra(dt, sim) {
    const sea = sim.sea; if (!sea) return; const e = sim.eye; this.due += dt * 60; const beats = Math.min(3, Math.floor(this.due)); this.due -= beats; if (this.due > 3) this.due = 0;
    for (let b = 0; b < beats; b++) for (const c of sea.crests) {
      const d = c.d, s = e.x * d.x + e.z * d.z - c.front; if (s > 34 || s < -12) continue; const at = -e.x * d.z + e.z * d.x, tall = c.kind !== 'swell';
      for (let i = 0; i < (tall ? 3 : 1); i++) { const l = at + r1() * 20, x = d.x * c.front - d.z * l, z = d.z * c.front + d.x * l; sea.read(c, x, z); if (sea.H < .4) continue; const tip = c.K.lean * sea.H * .9; this.drop({ x: x + d.x * tip, y: sea.base + sea.H * (.92 + R() * .1), z: z + d.z * tip }, { x: d.x * c.K.speed * (.75 + R() * .45) + r1(), y: 1.5 + R() * (tall ? 4.5 : 3), z: d.z * c.K.speed * (.75 + R() * .45) + r1() }, .7 + R() * .6, .024 + R() * .03); }
    }
  }
  /** Where a skull will come up, the sea boils first. */
  omen(put, q, k) { if (R() < .5 * k) this.spray({ x: q.p.x, y: this.ground(q.p.x, q.p.z) + .05, z: q.p.z }, 2, 3 + 3 * k, 1.2, undefined, .035, .6); if (q.kind !== 'skull') put(q.p.x, this.ground(q.p.x, q.p.z), q.p.z, .05 + .12 * k, q.p.x, 14, q.p.z, 1.5 * k, 1.05 * k, .45 * k, .4); }
  /** Salt in the air instead of embers. */
  air(put, dt) { for (const e of this.embers) { e.p += dt; e.x += (.7 + Math.sin(e.p * .5) * .4) * dt; e.y += Math.sin(e.p * .8) * dt * .25; e.z += Math.cos(e.p * .6) * dt * .5; if (e.x > 22) e.x = -22; const f = (.35 + .65 * Math.max(0, Math.sin(e.p * 2.3)) ** 6) * .5; put(e.x, Math.abs(e.y) + .5, e.z, e.w * .7, e.x, Math.abs(e.y) + .52, e.z, 1.3 * f, 1.15 * f, .85 * f, 1); } }
}
