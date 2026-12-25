// two/road.js — season 3's ground: a convoy. Trucks are rigid boxes that carry their own
// carved steel; you stand on the steel, keep its speed when you leave, and look at skulls
// to shoot them. All of it lives in the convoy's own frame: the road runs towards +z at V.
//   s is a place on the road, counted forward; here and now that is z = run - s.
import { V3, UP, sub, len, dot, norm, cross, mad, clamp, dist, turnTo, lookDir, toLocal, dirLocal, toWorld, dirWorld, rng } from './vec.js';
import { T } from './tune.js';
import { box, advance, push, speedAt, CLEAR } from './bodies.js';
import { STEEL } from './steel.js';

export const ROAD = {
  half: 13, lanes: [-9.6, -4.8, 0, 4.8, 9.6], ahead: 58, behind: 36, late: 26,                      // late: a new truck comes out of the haze and drops back into its place
  refill: .22, few: 3, see: 36,                           // how often the pack looks ahead of you, and how many trucks have to be left there, how far
  burst: 11, exit: 1.6, free: .9, lob: 21,                         // coming out of a truck: skulls this near are thrown back, you leave at least this high above the road, nothing bites for this long, and it throws you at a deck this near
  ease: 9,                                                // how fast the pack beyond a hole drops back, m/s
 
  stair: .5, grab: 1, body: .36, reach: 7.6, rise: 2.6,   // reach: the gap two jumps cross with room to spare
  tell: 1.75, cool: 70, fuse: 3.4, blast: 2.4,              // tell: how long red lasts before the pads die. fuse: how long a wreck burns
  lock: { full: .7, first: .25, cone: .15, wide: .22, far: 34, every: .40, quick: .22, speed: [22, 50], turn: [2.4, 12], dmg: [1.5, 3], life: 1.7 },
  gate: { h: 1.3, post: 12.2 }, wind: 11, steer: 6,        // steer: how well you turn in the air; this season is about jumps
};
const L = ROAD.lanes, clear = (a, b, x = 0, z = 0) => Math.hypot(Math.max(0, Math.abs(b.p.x + x - a.p.x) - a.half[0] - b.half[0]), Math.max(0, Math.abs(b.p.z + z - a.p.z) - a.half[2] - b.half[2])), top = b => b.p.y + b.half[1];

export class Road {
  constructor(season) { this.S = season; }

  reset(sim, from) {
    this.r = rng(4177); this.run = 0; this.V = 16; this.trucks = []; this.gates = []; this.gaps = []; this.tunnel = null; this.gust = null; this.strikes = []; this.darts = []; this.lock = { to: null, k: 0, t: 0 }; this.on = null; this.last = null; this.guard = null; this.left = 0; this.flash = 0; this.rows = 0; this.lane = 2; this.front = 0; this.count = {}; this.hits = new Map(); this.wet = 0; this.dark = 0; this.idle = 0; this.closed = false;
    Object.assign(sim.stats, { trucks: 0, tunnels: 0, tipped: 0, wrecks: 0, fails: 0, darts: 0, ducked: 0, flung: 0, dreads: 0 });
    this.beat = this.S.beats.findLastIndex(b => b[0] <= from); this.B = this.S.beats[this.beat][2]; this.V = this.B.V; if (from) { const e = this.S.beats[this.beat]; if (e[2].tunnel) this.tunnel = { s0: -60, s1: e[2].tunnel }; this.wet = e[2].wet || 0; }
    const b = this.truck(sim, 'wide', 0, 0); this.lane = 2; this.front = -b.half[2]; b.heat = .15; for (const x of [1, 3]) { const c = this.truck(sim, 'flat', L[x] * 1.12, 5); if (c) c.heat = .3; } this.grow(sim); this.settle(b);
    sim.p.feet = V3(0, top(b) + .02, 2); sim.p.on = true; this.on = this.last = b; b.used = true;
  }
  settle() { for (let i = 0; i < 60; i++) advance(this.trucks, 1 / 120, this, () => {}); }

  // ------------------------------------------------------------ the road itself
  z(s) { return this.run - s; }
  /** Is there road under this point? */
  solid(x, z) { if (x > 13 || x < -13) return false; for (const g of this.gaps) if (x > g.x0 && x < g.x1) { const s = this.run - z; if (s > g.s0 && s < g.s1) return false; } return true; }

  // ------------------------------------------------------------ trucks
  /** Put a truck on the road, or null when every copy of that shape is out. */
  truck(sim, kind, x, z, o = {}) {
    const i = sim.slot(kind); if (i < 0) return null; const S = STEEL[kind], b = Object.assign(box(S.half, S.mass, V3(x, S.half[1] + CLEAR, z)), { id: ++sim.id, kind, slot: i, r: Math.hypot(...S.half), x0: x, z0: z, heat: 0, fail: 0, hurt: 0, open: 0, age: 0, hue: this.r(), sway: this.r() * 6.28, wreck: false, glow: 0 }, o);
    b.aim = { x, vz: 0 }; this.trucks.push(b); return b;
  }
  drop(sim, b) { sim.slots[b.slot].busy = false; b.gone = true; if (this.on === b) this.on = null; }
  sound(b) { return !b.wreck && !b.fail && b.heat < .72 && b.power > 0 && b.kind !== 'sign' && !b.hang && b.m[4] > .9 && b.p.y > b.half[1] + .45; }
  /** The gap between two decks, or a big number when the far one is too high. */
  gap(a, b, x = 0, z = 0) { return top(b) - top(a) > ROAD.rise ? 99 : clear(a, b, x, z); }
  /** The decks one could jump to from b right now, also counting where they will be when you land. */
  near(b, R = ROAD.reach) { return this.trucks.filter(o => { if (o === b || !this.sound(o)) return false; const x = o.v.x - b.v.x, z = o.v.z - b.v.z; return x * x + z * z < 170 && this.gap(b, o) < R && this.gap(b, o, x * .4, z * .4) < R && !this.doomed(o); }); }
  /** Will the road be gone under it before you could use it? */
  doomed(b, secs = 2.2) { for (const g of this.gaps) { const s = this.run - b.p.z; if (b.aim.x + b.half[0] > g.x0 && b.aim.x - b.half[0] < g.x1 && s < g.s1 && s > g.s0 - this.V * secs) return true; } return this.strikes.some(q => q.b === b); }

  /** Is there a hole in the road right in front of it, where it is driving now? */
  falls(b, secs) { for (const g of this.gaps) { const s = this.run - b.p.z + b.half[2]; if (b.p.x > g.x0 + .4 && b.p.x < g.x1 - .4 && b.aim.x > g.x0 && b.aim.x < g.x1 && s < g.s1 && s > g.s0 - this.V * secs) return true; } return false; }
  /** Lay the convoy out ahead of you, row by row. One truck in each row is the way on. */
  grow(sim) {
    const B = this.B, z = sim.p.feet.z;
    while (this.front > z - ROAD.ahead) {
      const pick = w => { let q = this.r(), k; for (k in w) if ((q -= w[k]) < 0) break; return k; }, r0 = this.r(), step = r0 < .30 ? 0 : r0 < .65 ? -1 : 1, was = this.lane; this.lane = clamp(this.lane + step, 0, 4); if (this.lane === was && step) this.lane = clamp(was - step, 0, 4);
      const gone = i => this.gaps.some(g => { const s = this.run - this.front; return L[i] + 1.7 > g.x0 && L[i] - 1.7 < g.x1 && s + 30 > g.s0 && s - 12 < g.s1; }); for (let k = 0; k < 5 && gone(this.lane); k++) this.lane = (this.lane + 1) % 5;
      let kind = pick(B.path); if (kind === 'box' && this.tall) kind = 'flat'; if (kind === 'wide' && (this.lane === 0 || this.lane === 4)) kind = 'flat';
      const g = B.gap[0] + (B.gap[1] - B.gap[0]) * this.r(), h = STEEL[kind].half[2], at = this.front - g - h; const b = this.truck(sim, kind, L[this.lane], at, { path: true }) || this.truck(sim, 'flat', L[this.lane], at, { path: true }) || this.truck(sim, 'tug', L[this.lane], at, { path: true }); if (!b) return; this.tall = b.kind === 'box'; const late = o => { if (sim.t > 0) { o.p.z -= ROAD.late; o.v.z = 7; } }; late(b);
      for (let i = 0; i < 5; i++) { const room = Math.abs(L[i] - b.p.x) - b.half[0]; if (room < 2.4 || this.r() > B.side) continue; const k = pick(B.other), zz = at + (this.r() - .5) * 5; if (this.trucks.some(o => Math.abs(o.p.x - L[i]) < o.half[0] + STEEL[k].half[0] + .3 && Math.abs(o.z0 - zz) < o.half[2] + STEEL[k].half[2] + 1.5)) continue; const c = this.truck(sim, k, L[i], zz); if (c) late(c); }
      this.front = at - b.half[2]; this.rows++;
    }
  }

  /** Trucks are lost ahead of you, and the pack closes up: everybody beyond the first hole eases off, and where nobody is left a new one drops back out of the haze. */
  close(sim, dt) {
    this.busy = (this.busy ?? 1) - dt; if (this.busy > 0 || sim.over) return; this.busy = ROAD.refill; const B = this.B, z = sim.p.feet.z, c = this.on || this.last; if (this.trucks.filter(o => !o.gone && !o.wreck && !o.fail && o !== c && o.kind !== 'sign' && (o.late ? o.z0 : o.p.z) < z - 3 && (o.late ? o.z0 : o.p.z) > z - ROAD.see).length >= ROAD.few) return; let edge = (c && !c.gone ? Math.min(z, c.p.z - c.half[2]) : z), prev = c, room = B.gap[1] + 6.6;
    const row = this.trucks.filter(o => !o.gone && !o.wreck && !o.fail && !o.cut && !o.ram && o.kind !== 'sign' && o !== c && o.z0 - o.half[2] < edge).sort((a, b) => b.z0 + b.half[2] - a.z0 - a.half[2]); let hole = null; for (const o of row) { if (o.z0 + o.half[2] < edge - room) { hole = o; break; } if (o.z0 - o.half[2] < edge) { edge = o.z0 - o.half[2]; prev = o; } }
    if (!hole && edge < this.front + room || edge < z - ROAD.ahead) return;
    if (hole) { const by = Math.min(ROAD.ease * ROAD.refill, edge - hole.z0 - hole.half[2] - B.gap[1]); for (const o of this.trucks) if (o.z0 <= hole.z0 + 1 && o !== c && o.kind !== 'sign') o.z0 += by; this.front += by; return; }
    const near = prev ? L.reduce((q, x, i) => Math.abs(x - prev.x0) < Math.abs(L[q] - prev.x0) ? i : q, 0) : 2, tail = z - ROAD.ahead - ROAD.late * .4, at = edge - B.gap[0] - (B.gap[1] - B.gap[0]) * this.r() - 3.2;
    // it has to get there: a lane with nobody in the way, that still has its road
    const clearTo = (i, half) => !this.gaps.some(g => { const q = this.run - at; return L[i] + 1.7 > g.x0 && L[i] - 1.7 < g.x1 && q < g.s1 && q > g.s0 - this.V * 5; }) && !this.trucks.some(o => o !== c && !o.gone && Math.abs(o.x0 - L[i]) < o.half[0] + half + .3 && o.p.z < at + 8 && o.p.z > tail - 8);
    const lanes = [0, 1, 2, 3, 4].filter(i => clearTo(i, 1.7)).sort((a, b) => Math.abs(a - near) - Math.abs(b - near) + (this.r() - .5) * .8); let n = 0; for (const i of lanes) { if (n && this.r() > B.side) continue; const w = n ? B.other : B.path; let q = this.r(), kind = 'flat'; for (const k in w) if ((q -= w[k]) < 0) { kind = k; break; } if (kind === 'wide' || kind === 'box' && this.tall) kind = 'flat'; const b = this.truck(sim, kind, L[i], at - (n ? this.r() * 3 : 0), { path: !n, late: true }) || this.truck(sim, 'tug', L[i], at, { path: !n, late: true }); if (!b) return; if (!n) this.tall = b.kind === 'box'; b.p.z = Math.min(at - ROAD.late, tail); b.v.z = 14; if (++n > 2) break; }
  }

  /** What each truck wants: its place in the pack, a gap to the one ahead, and sometimes neither. */
  think(sim, dt) {
    const B = this.B, t = sim.clock;
    for (const b of this.trucks) {
      b.age += dt; b.glow = Math.max(0, b.glow - dt * .8); b.scrape = Math.max(0, (b.scrape || 0) - dt * 4);
      // a near miss is a better film than a hit: what tumbles towards your deck is pulled past it
      if (b.wreck || b.kind === 'sign') for (const c of [this.on, this.guard]) { if (!c || c === b || b.hang) continue; const dx = b.p.x - c.p.x, dz = b.p.z - c.p.z, room = Math.abs(dx) - c.half[0] - Math.max(b.half[0], b.half[2] * .7) - .5; if (room < 0 && dz > -30 && dz < c.half[2] + b.half[2]) { const side = Math.sign(dx) || (b.hue < .5 ? -1 : 1), out = Math.abs(c.p.x + side * (c.half[0] + 4)) > 12.5 ? -side : side; b.v.x += out * 46 * dt; } }
      if (b.kind === 'sign') continue;
      if (b.come) { const c = b.come; if (c.gone || this.last !== c || c.wreck) b.come = null; else { b.x0 = c.p.x + b.dx; b.z0 = c.p.z + b.dz; } }
      const sway = b === this.on ? .25 : 1, q = b.sway + t * .55; b.aim.x = b.x0 + Math.sin(q) * B.sway * sway + (b.cut ? 0 : Math.sin(t * .21 + b.id) * B.sway * .5 * sway); const to = b.z0 + Math.sin(q * 1.3 + 1) * B.surge * sway; if (b.late && Math.abs(to - b.p.z) < 5) b.late = false; const rush = b.come || b.late ? 16 : 7; b.aim.vz = clamp((to - b.p.z) * 1.3, -rush, rush); b.lean += (B.lean * Math.sin(t * .8 + b.sway) - b.lean) * Math.min(1, dt * 2);
      b.thrust = b.ram || b.come || b.late ? 22 : 10; if (b.ram && !b.wreck) { b.aim.vz = -13; if (!b.ram.gone) b.aim.x = b.ram.p.x + .5; continue; }
      // follow: hold off the one in front, and do not drift into the lane beside you
      const mine = b === this.on || b === this.guard, free = mine && this.gaps.some(g => { const s = this.run - b.p.z; return s < g.s1 && s > g.s0 - this.V * 4; });   // round a hole these two push through whatever is beside them
      for (const o of this.trucks) { if (o === b || o.hang || o.ram === b || free && o !== this.on && o !== this.guard) continue; const wide = b.half[0] + o.half[0] + .35, dx = o.p.x - b.p.x, dz = o.p.z - b.p.z, room = Math.abs(dz) - b.half[2] - o.half[2]; if (Math.abs(dx) < wide && room < 2.2 && room > -4 && !o.wreck) b.aim.vz = dz < 0 ? Math.max(b.aim.vz, o.v.z + (2.2 - room)) : Math.min(b.aim.vz, o.v.z - (2.2 - room) * .4); else if (room < .4 && Math.abs(dx) < wide + .9 && Math.sign(b.aim.x - b.p.x) === Math.sign(dx)) b.aim.x = b.p.x - Math.sign(dx) * .2; else if (o.wreck && (b.path || b === this.on) && dz < 0 && room < 24 && Math.abs(dx) < wide + .4) b.aim.x = clamp(b.p.x - Math.sign(dx || b.sway - 3) * 4, -10.4, 10.4); }
      // the way on steers round a hole in the road; the others find out
      if (b.path || b === this.guard || b === this.on || b.come) for (const g of this.gaps) { const s = this.run - b.p.z; if (s < g.s0 && s > g.s0 - this.V * 4 && b.x0 + 1.7 > g.x0 && b.x0 - 1.7 < g.x1) { const i = this.free(g, b); if (b.come) b.come = null; b.x0 = L[i]; } }
    }
  }
  /** The nearest lane that is still there. */
  free(g, b) { let best = 2, d = 99; L.forEach((x, i) => { if (this.gaps.some(q => x + 1.6 > q.x0 && x - 1.6 < q.x1)) return; const crowd = this.trucks.some(o => o !== b && (b !== this.on && b !== this.guard || o === this.on || o === this.guard) && Math.abs(o.x0 - x) < 2 && Math.abs(o.p.z - b.p.z) < o.half[2] + b.half[2] + 1) ? 6 : 0, e = Math.abs(x - b.p.x) + crowd; if (e < d) { d = e; best = i; } }); return best; }

  /** The promise: whatever happens to the truck under you, there is another one you can reach. */
  shepherd(sim, dt) {
    const c = this.on || this.last; if (!c || c.gone || c.wreck) return; const low = this.gates.some(g => !g.past), fit = o => !(low && o.kind === 'box');   // with a bridge coming, the way on has to be a low deck
    if (this.guard && (!fit(this.guard) || this.guard.gone || !this.sound(this.guard) || this.guard === c || this.gap(c, this.guard) > ROAD.reach)) this.guard = null;
    if (!this.guard) { let best = null, score = 1e9; for (const o of this.near(c)) { if (!fit(o)) continue; const s = this.gap(c, o) + (o.p.z > c.p.z + 3 ? 9 : 0) + (o.kind === 'box' ? 2 : 0) + o.heat * 6 + (o.path ? 0 : 1.5); if (s < score) { score = s; best = o; } } this.guard = best; }
    if (this.guard) { this.guard.ram = null; this.alone = 0; return; }
    // nobody near: call the closest good truck over
    this.alone = (this.alone || 0) + dt; if (this.trucks.some(o => o.come === c && this.sound(o))) return; let best = null, d = 1e9; for (const o of this.trucks) { if (!this.sound(o) || o === c || o.kind === 'box' || this.doomed(o)) continue; const e = Math.abs(o.p.z - c.p.z) + Math.abs(o.p.x - c.p.x) * .6 + (o.p.z > c.p.z + 6 ? 8 : 0); if (e < d) { d = e; best = o; } }
    if ((!best || d > 34) && this.alone > .3) { const i = L.reduce((q, x, k) => Math.abs(x - c.p.x) > 3.6 && Math.abs(x - c.p.x) < Math.abs(L[q] - c.p.x) + (Math.abs(L[q] - c.p.x) < 3.6 ? 99 : 0) && !this.gaps.some(g => x > g.x0 && x < g.x1) ? k : q, 0); const q = this.truck(sim, 'tug', L[i], c.p.z + 26) || this.truck(sim, 'flat', L[i], c.p.z + 26); if (q) { q.v.z = -12; best = q; } }
    if (best) { const side = Math.abs(best.p.x - c.p.x) < c.half[0] + best.half[0] + .4; best.come = c; best.ram = null; best.dx = side ? clamp(best.p.x - c.p.x, -.6, .6) : Math.sign(best.p.x - c.p.x) * (c.half[0] + best.half[0] + 1.3); if (Math.abs(c.p.x + best.dx) > 11) { best.dx = -best.dx; } best.dz = side ? Math.sign(best.p.z - c.p.z) * (c.half[2] + best.half[2] + 2.6) : clamp(best.p.z - c.p.z, -5, 3); this.alone = 0; sim.emit('come', { p: { ...best.p } }); }
  }

  /** Red light: these pads have had enough. Nothing dies without it while you stand on it. */
  doom(sim, b, why = 'pads') { if (b.fail || b.wreck) return; b.fail = ROAD.tell; b.why = why; if (b === this.on) sim.stats.fails++; sim.emit('warn', { p: { ...b.p }, mine: b === this.on, why }); }
  /** And there it goes: the nose drops, digs in, and the tail comes over. */
  crash(sim, b, dir = 0, forced = true) {
    if (b.wreck) return; if (!forced && this.trucks.filter(o => o.wreck).length >= (this.B.mess || 2)) { b.hurt = 3; return; }   // one crash may start another, but not the whole convoy
    b.wreck = true; b.fuse = ROAD.fuse + this.r() * .8; b.fail = 0; b.power = 0; b.heat = 1; b.come = b.ram = null; const k = this.r(); b.pads = k < .5 ? [0, 0, .7, .7] : k < .75 ? [0, .8, 0, .8] : [.8, 0, .8, 0]; if (this.trucks.includes(b)) { const m = 1 / b.im; b.dig = 1.25; push(b, 0, 0, b.half[2] * .9, dir * 2 * m, (b.half[1] < 1 ? 5.5 : 3) * m + 3.5 * this.r() * m, 2 * m); b.w.z += (dir || (this.r() < .5 ? -1 : 1)) * (1.2 + this.r()); } sim.stats.wrecks++; sim.emit('wreck', { p: { ...b.p }, mine: b === this.on, kind: b.kind });
  }
  /** A blast throws you: up, and away from it. You keep both jumps, so it is a chance as much as a danger. */
  fling(sim, d, k) { const p = sim.p, l = Math.hypot(d.x, d.z) || 1; p.v.x += d.x / l * 5 * k; p.v.z += d.z / l * 3 * k; p.vy = Math.max(p.vy, 11 * k); p.feet.y += .1; p.on = false; p.jumps = T.jumps; p.coyote = 0; this.on = null; sim.stats.flung++; sim.emit('fling', { k }); }
  /** A wreck burns out: it is gone, and what was close to it knows. */
  boom(sim, b) {
    const f = sim.p.feet, q = toLocal(b, V3(f.x, f.y + .8, f.z)), near = b === this.on || Math.hypot(...[q.x, q.y, q.z].map((v, i) => Math.max(0, Math.abs(v) - b.half[i]))) < ROAD.blast; sim.emit('boom', { p: { ...b.p }, kind: b.kind, hue: b.hue }); this.drop(sim, b);
    for (const o of this.trucks) { if (o.gone || o.hang) continue; const d = sub(o.p, b.p), l = len(d); if (l > 9) continue; const k = (1 - l / 9) * (o === this.on || o === this.guard ? 1.5 : 5) / o.im; push(o, 0, 0, clamp(b.p.z - o.p.z, -3, 3), d.x / l * k, k * .8, d.z / l * k * .5); }
    for (const s of sim.skulls.slice()) if (dist(s.p, b.p) < 5.5) sim._kill(s, norm(sub(s.p, b.p)), true); if (near && !sim.p.thread) this.fling(sim, sub(f, b.p), b === this.on || !this.on ? 1 : .8);
  }
  blow(sim, a, b, at, v) {
    const key = Math.min(a.id, b.id) * 65536 + Math.max(a.id, b.id); if (sim.t - (this.hits.get(key) ?? -9) < .35) return; this.hits.set(key, sim.t); sim.emit('bang', { p: at, v }); for (const c of [a, b]) if (c.ram === a || c.ram === b) { c.ram = null; c.z0 = c.p.z + 4; }
    if (v < 4) return; for (const c of [a, b]) { const q = toLocal(c, at), mine = c === this.on || c === this.guard; if (!mine || Math.hypot(at.x - sim.p.feet.x, at.z - sim.p.feet.z) > 2.4) this.bite(sim, c, q, .55 + Math.min(.9, v * .06)); c.hurt += v * (c.kind === 'box' ? .7 : 1); if (c.kind === 'sign') continue; if (mine) { if (c.hurt > 9 && c === this.on && this.near(c).length) this.doom(sim, c, 'rammed'); } else if (c.hurt > 6.5) this.crash(sim, c, Math.sign(c.p.x - (c === a ? b : a).p.x), false); }
  }
  bite(sim, b, q, r) { const s = sim.slots[b.slot]; q = { ...q }; for (let i = 0; i < 9 && s.V.sample(q.x, q.y, q.z) > .2; i++) { q.x *= .9; q.y *= .8; q.z *= .97; }
    const [x, y, z] = b.half, X = Math.abs(q.x), Z = Math.abs(q.z); if (y < 1 && (X >= x - .55 || Z >= z - .55)) r = Math.min(r, Math.max((X - x * .45) / 1.25, (Z - z + 1.2) / 1.25)); else if (y < 1) q.y = q.y > -y * .5 ? Math.max(q.y, y - .7 + r * 1.25) : Math.min(q.y, -y + .22 - r * 1.25);   // edges tear off, but the keel holds: a crater, never a hole under a landing
    s.V.cutSphere(q.x, q.y, q.z, r, .2, b.id + q.z); sim._dirty(s); b.glow = 1; }
  /** Blow a container open from end to end. */
  tear(sim, b, p) { if (b.open || b.kind !== 'box') return; const s = sim.slots[b.slot], K = STEEL.box.tunnel; s.V.cutCapsule(0, K.y, 5.8, 0, K.y, -5.8, K.r, .07, b.id); sim._dirty(s); b.open = 1; b.glow = 1; sim.stats.opened++; sim.gain(.08); sim.emit('open', { p: toWorld(b, V3(0, K.y, 5)), q: toWorld(b, V3(0, K.y, -5)), d: norm(sub(b.p, p)), kind: 'truck' }); }
  /** A skull that dies close to a truck takes some of the truck with it. */
  burst(sim, p, big) {
    let best = null, d = big ? 4.6 : 3.4; for (const b of this.trucks) { if (b.hang) continue; const q = toLocal(b, p), e = Math.hypot(Math.max(0, Math.abs(q.x) - b.half[0]), Math.max(0, Math.abs(q.y) - b.half[1]), Math.max(0, Math.abs(q.z) - b.half[2])) - (b.kind === 'box' && !b.open ? 1.2 : 0); if (e < d) { d = e; best = { b, q }; } }
    if (!best) return; const { b, q } = best; if (b.kind === 'box' && !b.open) { this.tear(sim, b, p); return; }
    const c = V3(clamp(q.x, -b.half[0], b.half[0]), clamp(q.y, -b.half[1], b.half[1]), clamp(q.z, -b.half[2], b.half[2])), f = toLocal(b, sim.p.feet); if (Math.hypot(c.x - f.x, c.z - f.z) < 2.3) return; this.bite(sim, b, c, big ? 1.3 : .85); sim.emit('bitten', { p: toWorld(b, c) });
  }
  /** A slam: the deck goes down under you, and comes back. */
  tip(sim, power) { const b = this.on; if (!b) return; const f = sim.p.feet, m = 1 / b.im; push(b, f.x - b.p.x, f.y - b.p.y, f.z - b.p.z, 0, -8 * power * Math.sqrt(m), 0); if (Math.abs(f.z - b.p.z) > b.half[2] * .4) sim.stats.tipped++; b.heat = Math.min(1, b.heat + .06); }

  // ------------------------------------------------------------ one step of the whole thing
  step(sim, dt) {
    const p = sim.p, f = p.feet, on = this.on, hold = on && p.on ? toLocal(on, f) : null, v0 = hold ? speedAt(on, f) : null, d = p.thread?.truck, dv = d ? { ...d.v } : null; const clock = sim.clock;
    while (this.beat + 1 < this.S.beats.length && this.S.beats[this.beat + 1][0] <= clock) { this.beat++; const [, name, B] = this.S.beats[this.beat]; this.B = B; this.enter(sim, B); sim.emit('beat', { n: this.beat, name, say: B.say }); }
    this.V += clamp(this.B.V - this.V, -(this.B.brake || 3) * dt, 3.2 * dt); this.run += this.V * dt; this.wet += clamp((this.B.wet || 0) - this.wet, -dt * .25, dt * .25); this.flash = Math.max(0, this.flash - dt * 2.6);
    this.think(sim, dt); this.shepherd(sim, dt); if (on && p.on) { const m = 1 / on.im; push(on, f.x - on.p.x, f.y - on.p.y, f.z - on.p.z, 0, -2.6 * dt * Math.min(1, m), 0); }
    for (const b of this.trucks) { const S = STEEL[b.kind], k = b === on || b === this.guard ? .3 : 1; b.im = k / S.mass; const [x, y, z] = S.half, m = 3 * k / S.mass; b.ii[0] = m / (y * y + z * z); b.ii[1] = m / (x * x + z * z); b.ii[2] = m / (x * x + y * y); }   // the two that matter to you are heavy: they plough through
    for (let i = 0; i < 2; i++) advance(this.trucks, dt / 2, this, (a, b, at, v) => this.blow(sim, a, b, at, v));
    for (const b of this.trucks) if (b.kind !== 'sign' && !b.wreck && !b.fail && !b.hang && this.gaps.length && this.falls(b, ROAD.tell)) this.doom(sim, b, 'gap');
    // your weight burns the pads; red lasts at least `tell`, never begins with nowhere to go, and waits while there is nowhere to go
    for (const b of this.trucks) {
      if (b === on && p.on && !b.wreck) { b.heat += dt / (this.B.hold * STEEL[b.kind].hold); if (b.heat >= 1) { b.heat = 1; if (!b.fail && this.guard) this.doom(sim, b); } } else if (!b.wreck && !b.fail) b.heat = Math.max(0, b.heat - dt / ROAD.cool);
      if (b.fail) { if (b !== on || !p.on || b.why === 'gap' || this.near(b).length) b.fail -= dt; b.pads = b.pads.map((_, i) => .72 + .28 * Math.sin(b.fail * 34 + i * 2)); if (b.fail <= 0) this.crash(sim, b, this.r() - .5); }
      if (b.wreck && (b.fuse -= dt) <= 0) this.boom(sim, b); else if (b.p.y < -14 || b.p.z > f.z + ROAD.behind + (b.wreck ? 14 : 0) || b.p.z < f.z - ROAD.ahead - 60) this.drop(sim, b); else if (!b.wreck && b.kind !== 'sign' && (b.p.y < .25 || (b.down = b.m[4] < .5 || b.p.y < b.half[1] + .2 ? (b.down || 0) + dt : 0) > .35)) this.crash(sim, b);   // on its side, or on its belly: that is a wreck
      else if (!b.wreck && b.age > 4 && b !== on && b.p.z > f.z + 24) { b.heat = Math.max(b.heat, .8); }
    }
    if (this.trucks.some(b => b.gone)) this.trucks = this.trucks.filter(b => !b.gone); if (this.last?.gone) this.last = null;
    if (hold && !on.gone) { const w = toWorld(on, hold); f.x = w.x; f.y = w.y; f.z = w.z; const v1 = speedAt(on, f), x = v1.x - v0.x, z = v1.z - v0.z, k = Math.min(1, 1.2 / (Math.hypot(x, z) || 1)); p.v.x += x * k; p.v.z += z * k; }   // you lean with the deck; only a hard knock slides you if (dv && !d.gone) for (const q of p.thread.path) { q.x += dv.x * dt; q.y += dv.y * dt; q.z += dv.z * dt; }
    this.features(sim, dt); this.grow(sim); this.close(sim, dt);
  }
  /** A new beat begins. */
  enter(sim, B) { if (B.tunnel) this.tunnel = { s0: this.run - sim.p.feet.z + 95, s1: this.run - sim.p.feet.z + 95 + B.tunnel }; }

  /** What the road brings: bridges, holes, wind, lightning. */
  features(sim, dt) {
    const p = sim.p, f = p.feet; this.dark += clamp((this.inside(f.z) ? 1 : 0) - this.dark, -dt * .9, dt * 1.1);
    this.gates = this.gates.filter(g => this.z(g.s) < f.z + 45); this.gaps = this.gaps.filter(g => this.z(g.s1) < f.z + 50); if (this.tunnel && this.z(this.tunnel.s1) > f.z + 60) this.tunnel = null; if (this.gust && (this.gust.t += dt) > this.gust.long) this.gust = null;
    for (const g of this.gates) { const z = this.z(g.s), y = g.y; if (!g.cut) for (const b of this.trucks) if (b.kind !== 'sign' && !b.hang && Math.abs(b.p.z - z) < 1 && top(b) > y + .35 && Math.abs(b.p.x) < 12) { this.crash(sim, b); sim.emit('bang', { p: V3(b.p.x, y, z), v: 14 }); } for (const s of sim.skulls) if (Math.abs(s.p.z - z) < 1 && s.p.y > y - .6 && s.p.y < y + ROAD.gate.h + .6 && !s.dead) sim._kill(s, V3(0, 0, 1), true); if (!g.past && z > f.z + 1) { g.past = true; sim.stats.ducked++; sim.emit('under', { over: f.y > y }); } }
    for (const q of this.strikes) { q.t -= dt; const b = q.b; if (b.gone) { q.t = -9; continue; } if (q.t > 0) continue; q.t = -9; this.flash = 1; sim.emit('strike', { p: V3(b.p.x, top(b), b.p.z), b: b.id }); if (b === this.on && !p.thread) sim._hurt(V3(f.x, f.y, f.z - 1), 'lightning'); for (const s of sim.skulls.slice()) if (dist(s.p, b.p) < 7) sim._kill(s, UP, true); if (b.kind === 'box') this.tear(sim, b, V3(b.p.x, 20, b.p.z)); else this.bite(sim, b, V3((this.r() - .5) * 2, b.half[1], (this.r() - .5) * 5), 1.1); this.crash(sim, b, this.r() - .5); }
    this.strikes = this.strikes.filter(q => q.t > 0);
    for (const b of this.trucks) if (b.hang && b.p.z > b.hang.z) { b.hang = null; b.v = V3(0, -4, this.V * .25); b.w = V3((this.r() - .5) * 2, 0, (this.r() - .5)); sim.emit('fall', { p: { ...b.p } }); } else if (b.hang) { b.p.z += this.V * dt; }
  }
  inside(z) { const t = this.tunnel; if (!t) return false; const s = this.run - z; return s > t.s0 && s < t.s1; }

  // ------------------------------------------------------------ your feet
  /** How fast the steel under your feet moves. */
  deck(sim) { return this.on ? speedAt(this.on, sim.p.feet) : V3(); }
  /** The first steel under (x, z), looking down from `up` above y. inside: there is no room to look from. */
  under(x, y, z, up = .5, down = 1.2, sim) {
    let best = null; for (const b of this.trucks) {
      if (b.hang) continue; const dx = x - b.p.x, dz = z - b.p.z, R = b.half[2] + .6; if (dx * dx + dz * dz > R * R + b.half[0] ** 2 || Math.abs(y - b.p.y) > b.r + up + down) continue;
      const V = sim.slots[b.slot].V, q = toLocal(b, V3(x, y + up, z)), d = dirLocal(b, V3(0, -1, 0)); if (V.sample(q.x, q.y, q.z) < 0) { if (!best) best = { b, y: y + up, inside: true }; continue; }
      const t = V.march(q.x, q.y, q.z, d.x, d.y, d.z, up + down, .004, 40); if (t < 0) continue; const h = y + up - t; if (!best || best.inside || h > best.y) best = { b, y: h, q: V3(q.x + d.x * t, q.y + d.y * t, q.z + d.z * t) };
    } return best;
  }
  slope(sim, g) { const V = sim.slots[g.b.slot].V, e = .2, q = g.q, n = norm(V3(V.sample(q.x + e, q.y, q.z) - V.sample(q.x - e, q.y, q.z), V.sample(q.x, q.y + e, q.z) - V.sample(q.x, q.y - e, q.z), V.sample(q.x, q.y, q.z + e) - V.sample(q.x, q.y, q.z - e))); return dirWorld(g.b, n); }
  /** Steel is solid from every side: three points up the body are pushed out of it. */
  walls(sim, dv) {
    const p = sim.p, f = p.feet, R = ROAD.body, e = .1; let wall = null;
    for (let turn = 0; turn < 2; turn++) for (const b of this.trucks) {
      if (b.hang) continue; const x = f.x - b.p.x, y = f.y + .9 - b.p.y, z = f.z - b.p.z; if (x * x + y * y + z * z > (b.r + 1.5) ** 2) continue; const V = sim.slots[b.slot].V;
      for (const h of [.6, 1.1, 1.62]) { const q = toLocal(b, V3(f.x, f.y + h, f.z)), d = V.sample(q.x, q.y, q.z); if (d >= R) continue; let n = V3(V.sample(q.x + e, q.y, q.z) - V.sample(q.x - e, q.y, q.z), V.sample(q.x, q.y + e, q.z) - V.sample(q.x, q.y - e, q.z), V.sample(q.x, q.y, q.z + e) - V.sample(q.x, q.y, q.z - e)); const l = len(n); if (l < 1e-5) continue; n = dirWorld(b, V3(n.x / l, n.y / l, n.z / l)); const k = Math.min(.5, R - d);
        if (n.y < -.6) { if (!p.on) { f.y += n.y * k; p.vy = Math.min(p.vy, Math.max(-2, b.v.y)); } continue; } const s = Math.hypot(n.x, n.z); if (s < .3) continue; f.x += n.x / s * k; f.z += n.z / s * k; const vx = p.v.x + dv.x - b.v.x, vz = p.v.z + dv.z - b.v.z, a = (vx * n.x + vz * n.z) / s; if (a < 0) { p.v.x -= n.x / s * a; p.v.z -= n.z / s * a; } wall = { b, x: -n.x / s, z: -n.z / s, a }; }
    }
    return wall;
  }
  /** Where a step ends: on a deck, over an edge, against a side, or on the road, which is the end. */
  stand(sim, dt, ground, dv) {
    const p = sim.p, f = p.feet, was = f.y, wish = Math.hypot(p.v.x, p.v.z), dir = wish > 1 ? V3(p.v.x / wish, 0, p.v.z / wish) : null, w = this.walls(sim, dv);
    if (w && dir && dir.x * w.x + dir.z * w.z > .3 && p.vy > -11) { const g = this.under(f.x + w.x * .75, f.y, f.z + w.z * .75, ROAD.grab, 0, sim); if (g && !g.inside && g.y > f.y + .1 && this.room(sim, f.x + w.x * .75, g.y, f.z + w.z * .75)) { p.step = clamp(f.y - g.y, -.9, 0); f.x += w.x * .75; f.z += w.z * .75; f.y = g.y; p.vy = 0; this.touchdown(sim, g.b, 2, true); return; } }
    const drop = p.vy * dt, g = this.under(f.x, f.y, f.z, ROAD.stair, ground && p.vy <= 0 ? .55 : Math.max(.02, -drop + .02), sim), steep = g && !g.inside && this.slope(sim, g).y < .55;
    if (g && !g.inside && !steep && p.vy <= (g.b.v.y > 0 ? g.b.v.y + .5 : .5) && (ground || f.y + drop <= g.y)) { const new_ = !ground || g.b !== this.on; if (g.y - was > .02 || (ground && was - g.y > .02)) p.step = clamp(p.step + was - g.y, -.7, .7); const v = -p.vy; f.y = g.y; p.vy = 0; if (new_) this.touchdown(sim, g.b, v, !ground); this.on = this.last = g.b; p.on = true; }
    else if (steep && g.y > f.y + Math.min(drop, 0)) { const n = this.slope(sim, g); f.x += n.x * 5 * dt; f.z += n.z * 5 * dt; const u = this.under(f.x, f.y, f.z, ROAD.stair, .6, sim); f.y = Math.max(f.y + drop, u && !u.inside ? u.y : -99); p.vy = Math.max(p.vy, -4); this.on = null; }
    else { this.on = null; f.y += drop; }
    if (Math.abs(f.x) > 11.6 && this.inside(f.z)) f.x = clamp(f.x, -11.6, 11.6); if (this.inside(f.z) && f.y > 7.2) { f.y = 7.2; p.vy = Math.min(p.vy, 0); }
    if (f.y < .15 && (this.solid(f.x, f.z) || f.y < -9)) { p.mercy = 0; sim._hurt(V3(f.x, 0, f.z - 1), f.y < -2 ? 'drop' : 'road'); }
  }
  /** Coming down hard on a deck, or past it. */
  slammed(sim, dt) {
    const p = sim.p, f = p.feet, u = this.under(f.x, f.y, f.z, T.slam.speed * dt + .25, 0, sim); if (u && !u.inside) { f.y = u.y; const from = p.slam.from; p.slam = null; p.v.x = (p.v.x - u.b.v.x) * .4 + u.b.v.x; p.v.z = (p.v.z - u.b.v.z) * .4 + u.b.v.z; this.touchdown(sim, u.b, 0, false); sim._land(from); return; }
    if (f.y < .15) { p.slam = null; p.mercy = 0; sim._hurt(V3(f.x, 0, f.z - 1), 'road'); }
  }
  room(sim, x, y, z) { for (const b of this.trucks) { if (dist(b.p, V3(x, y, z)) > b.r + 2) continue; const q = toLocal(b, V3(x, y + 1.3, z)); if (sim.slots[b.slot].V.sample(q.x, q.y, q.z) < .3) return false; } return true; }
  touchdown(sim, b, v, air) {
    const p = sim.p, m = 1 / b.im, f = p.feet; this.on = b; p.on = true; if (air && v > 2) { push(b, f.x - b.p.x, 0, f.z - b.p.z, 0, -.11 * v * Math.sqrt(m), 0); p.landed = 0; sim.emit('land', { v }); }
    if (b !== this.last) { const fresh = !b.used; b.used = true; if (fresh) { sim.stats.trucks++; sim.gain(.05); } this.left = 0; sim.emit('deck', { fresh, p: { ...f }, n: sim.stats.trucks }); } this.last = b;
  }

  // ------------------------------------------------------------ the eyes
  /** Is there steel between the eye and this point? */
  hidden(sim, e, q) { const d = sub(q, e), l = len(d), n = mad(V3(), d, 1 / l); for (const b of this.trucks) { if (b.hang) continue; const v = sub(b.p, e), a = clamp(dot(v, n), 0, l); if (len(mad(v, n, -a)) > b.r) continue; const o = toLocal(b, e), k = dirLocal(b, n), t = sim.slots[b.slot].V.march(o.x, o.y, o.z, k.x, k.y, k.z, l - .9, .004, 60); if (t >= 0) return true; } return false; }
  /** Hold a skull near the middle of the view and the ring closes. The fuller the ring, the faster and harder the missile. */
  look(sim, dt, inp) {
    const K = ROAD.lock, k = this.lock, e = sim.eye, d = lookDir(sim.p.yaw, sim.p.pitch), cone = inp.assist ? K.wide : K.cone, full = K.full * (1 - .35 * sim.flow); k.t -= dt;
    const off = s => { const v = sub(s.p, e), l = len(v); return l > K.far || l < .5 ? 9 : Math.max(0, Math.acos(clamp(dot(v, d) / l, -1, 1)) - Math.min(.35, .8 / l)); };
    if (k.to && (k.to.dead || off(k.to) > cone * 1.4 || this.hidden(sim, e, k.to.p))) { k.lost = (k.lost || 0) + dt; if (k.to.dead || k.lost > .12) { k.to = null; k.k = k.k * (k.done ? .55 : .25); k.done = false; } } else k.lost = 0;
    if (!k.to && !sim.p.thread) { let best = cone; for (const s of sim.skulls) { if (s.dead || s.stun > 0 && s.p.y < 1) continue; const a = off(s) + this.aimed(s) * .05; if (a < best && !this.hidden(sim, e, s.p)) { best = a; k.to = s; } } if (k.to) sim.emit('look', { p: { ...k.to.p } }); }
    if (!k.to) { k.k = Math.max(0, k.k - dt * 2.4); return; } const was = k.k; k.k = Math.min(1, k.k + dt / full); if (k.k >= 1 && was < 1) sim.emit('locked', { p: { ...k.to.p } });
    const dmg = K.dmg[0] + (K.dmg[1] - K.dmg[0]) * k.k; if (k.k * full < K.first || k.t > 0 || this.aimed(k.to) >= k.to.hp) return;
    k.t = K.every + (K.quick - K.every) * k.k; const x = V3(Math.cos(sim.p.yaw), 0, -Math.sin(sim.p.yaw)), y = cross(x, d), side = (this.darts.length & 1 ? 1 : -1), from = mad(mad(mad(e, x, .34 * side), y, -.28), d, .5), q = k.k;
    this.darts.push({ p: from, q: { ...from }, d: norm(mad(mad(d, x, side * (.42 - .25 * q)), y, .30 - .15 * q)), to: k.to, k: q, speed: K.speed[0] + (K.speed[1] - K.speed[0]) * q, turn: K.turn[0] + (K.turn[1] - K.turn[0]) * q, dmg, t: 0 }); sim.stats.darts++; sim.emit('dart', { k: q, d });
  }
  /** How much is already on its way to this one. */
  aimed(s) { let n = 0; for (const o of this.darts) if (o.to === s) n += o.dmg; return n; }
  fly(sim, dt) {
    const K = ROAD.lock; for (const o of this.darts) {
      o.t += dt; o.q = { ...o.p }; const to = o.to; if (to && !to.dead) { const v = sub(to.p, o.p), l = len(v); o.d = turnTo(o.d, norm(v), o.turn * dt * Math.min(1.6, .5 + o.t * 3)); const step = o.speed * dt, r = T[to.kind].r + .35; const b = clamp(dot(v, o.d), 0, step); if (len(mad(v, o.d, -b)) < r) { o.p = mad(o.p, o.d, b); o.gone = true; to.hp -= o.dmg; to.hot = 1; to.v = mad(to.v, o.d, 3); if (to.slot >= 0 && to.hp > 0) sim.bite(to, { p: mad(to.p, o.d, -T[to.kind].r * .8), d: o.d }, 1.5); if (to.hp <= 0) sim._kill(to, o.d); else sim.emit('hit', { p: { ...o.p }, d: o.d }); continue; } if (l > 60) o.gone = true; } else o.to = null;
      o.p = mad(o.p, o.d, o.speed * dt); if (o.t > K.life || o.p.y < 0) { o.gone = true; sim.emit('fizz', { p: { ...o.p } }); }
    } this.darts = this.darts.filter(o => !o.gone);
  }

  // ------------------------------------------------------------ through a container
  way(e, d, best) {
    for (const b of this.trucks) if (b.open && Math.abs(b.p.z - e.z) < 24) {
      const y = STEEL.box.tunnel.y, A = toWorld(b, V3(0, y, 5.2)), Z = toWorld(b, V3(0, y, -5.4)), near = dist(A, e) < dist(Z, e) ? [A, Z] : [Z, A], to = sub(near[0], e), l = len(to); if (l > T.thread.reach) continue; const ax = norm(sub(near[1], near[0])), a = Math.acos(clamp(dot(norm(to), d), -1, 1)), ang = l < 2.5 ? Math.min(.2, a) : a; if (dot(ax, norm(sub(near[1], e))) < .72 || b.m[4] < .7) continue; if (ang < T.thread.cone && ang < best.score) { best.score = ang; best.way = { truck: b, a: near[0], c: near[1] }; }
    } return best;
  }
  into(sim, h) { const p = sim.p, ax = norm(sub(h.c, h.a)), out = mad(h.c, ax, 1.4); out.y += .5; p.thread = { path: [sim.eye, h.a, h.c, out], i: 0, truck: h.truck, ax, speed: T.thread.speed }; this.on = null; sim.emit('enter', { d: ax, kind: 'truck' }); }
  /** Out of the far end: you keep what the truck gave you, and both jumps. The burst throws back whatever was waiting there. */
  /** The truck you came through throws you at the next deck: the flight ends there if you do nothing, and you can still steer out of it. */
  lob(sim, b) {
    const p = sim.p, f = p.feet; let best = null, low = 1e9; const gate = this.gates.find(g => !g.past), soon = gate ? (f.z - this.z(gate.s)) / (this.V + 17) : 99;   // the bridge comes at you while you fly at it
    for (const o of this.trucks) {
      if (o === b || !this.sound(o) || gate && o.kind === 'box') continue; const w = Math.max(0, o.half[0] - 1), x = clamp(f.x, o.p.x - w, o.p.x + w), z = o.p.z + o.half[2] - Math.min(3, o.half[2]), D = f.z - z; if (D < 5 || D > ROAD.lob || Math.abs(x - f.x) > 7) continue;
      const cost = D + Math.abs(x - f.x) * 2 + (o.half[1] > 1 ? 4 : 0); if (cost < low) { low = cost; best = { o, x, D, y: o.p.y + o.half[1] - f.y }; }
    }
    if (!best) return null; const { o, x, D, y } = best, t = clamp(D / 17, .55, 1.15); if (soon < t + .35) return null; p.v.x = (x - f.x) / t + o.v.x; p.v.z = -D / t + o.v.z; p.vy = y / t - T.gravity * t / 2; sim.stats.lobs = (sim.stats.lobs || 0) + 1; return o;
  }
  out(sim, b) { sim.stats.holes++; sim.stats.tunnels++; sim.gain(.26); sim.p.v.x += b.v.x; sim.p.v.z += b.v.z; sim.p.vy = 6.2; sim.p.feet.y = Math.max(sim.p.feet.y, ROAD.exit); sim.p.mercy = Math.max(sim.p.mercy, ROAD.free); const to = this.lob(sim, b); sim.hitStop = .10; b.used || sim.stats.trucks++; b.used = true; this.last = to || b; if (to) this.guard = null; sim.emit('blown', { p: { ...b.p } });
    for (const s of sim.skulls) { const d = sub(s.p, sim.eye), l = len(d) || 1; if (l > ROAD.burst || s.stun > 0) continue; sim.toss(s, V3(d.x / l * 9, 6 + this.r() * 3, d.z / l * 9), 1.5); }
    if (b !== this.guard) this.doom(sim, b, 'open'); }

  // ------------------------------------------------------------ what the script asks for
  /** The road's own lines of the script. Anything it does not know is a skull. */
  call(sim, kind, n, o = {}) {
    const f = sim.p.feet, ahead = (lo, hi, w = () => true) => this.trucks.filter(b => this.sound(b) && b !== this.guard && b !== this.on && b.p.z < f.z - lo && b.p.z > f.z - hi && w(b)).sort((a, b) => b.p.z - a.p.z), any = a => a[Math.floor(this.r() * a.length)];
    if (kind === 'gate') { this.gates.push({ s: this.run - f.z + 92, y: o.y || 5.5 }); sim.emit('gate', {}); return true; }
    if (kind === 'ram') { for (let i = 0; i < n; i++) { const b = any(ahead(12, 62, b => !b.ram)); if (!b) break; const to = this.trucks.filter(q => q !== b && q.p.z < b.p.z - 3 && q !== this.guard && Math.abs(q.p.x - b.p.x) < 6).sort((a, c) => c.p.z - a.p.z)[0]; if (to) { b.ram = to; sim.emit('horn', { p: { ...b.p } }); } } return true; }
    if (kind === 'burn') { for (let i = 0; i < n; i++) { const b = any(ahead(10, 60)); if (b) this.doom(sim, b); } return true; }
    if (kind === 'cut') { for (let i = 0; i < n; i++) { const s = this.r() < .5 ? -1 : 1, z = f.z - 24 - this.r() * 26, b = this.truck(sim, this.r() < .5 ? 'flat' : 'tug', s * 27, z, { cut: true }) || this.truck(sim, 'box', s * 27, z, { cut: true }); if (!b) break; b.p.y = 7.5; b.v = V3(-s * 15, 5, 0); b.m = [Math.cos(s * .8), 0, -Math.sin(s * .8), 0, 1, 0, Math.sin(s * .8), 0, Math.cos(s * .8)]; b.w = V3(0, 0, s * .5); b.x0 = L[Math.floor(this.r() * 5)]; b.aim.x = b.x0; sim.emit('horn', { p: { ...b.p } }); } return true; }
    if (kind === 'sign') { for (let i = 0; i < n; i++) { const t = any(ahead(16, 46)), x = t ? t.p.x : L[Math.floor(this.r() * 5)], z = t ? t.p.z : f.z - 30, b = this.truck(sim, 'sign', x, z - this.V * 2.6 - 6); if (!b) break; b.p.y = 11; b.hang = { z: z - 5 }; b.m = [1, 0, 0, 0, .2, .98, 0, -.98, .2]; sim.emit('creak', { p: { ...b.p } }); } return true; }
    if (kind === 'gap') { const s0 = this.run - f.z + 96, k = o.k ?? (this.r() < .5 ? 0 : 1); const [a, b] = o.lanes || (k ? [2, 4] : [0, 2]); if (this.gaps.some(g => s0 < g.s1 + 30)) return true; this.gaps.push({ x0: a === 0 ? -13.1 : L[a] - 2.4, x1: b === 4 ? 13.1 : L[b] + 2.4, s0, s1: s0 + (o.long || 34) }); sim.emit('gap', { a, b }); return true; }
    if (kind === 'gust') { this.gust = { t: -.8, long: o.long || 2.4, x: (this.r() - .5) * .8 }; sim.emit('gust', {}); return true; }
    if (kind === 'strike') { for (let i = 0; i < n; i++) { const mine = o.mine && this.on && this.guard && !this.on.fail, b = mine ? this.on : any(ahead(6, 48, b => !this.strikes.some(q => q.b === b))); if (b) { this.strikes.push({ b, t: ROAD.tell + .25 + i * .3 }); sim.emit('charge2', { p: { ...b.p }, mine }); } } return true; }
    return false;
  }
  /** Where a skull comes from: out of the road ahead, over the trucks. */
  place(sim, { early, camp, i, n, j, k }) { const f = sim.p.feet; if (camp) return V3(f.x + (i - (n - 1) / 2) * 3, 4.5 + k * 2, f.z + 17); return V3(clamp(early ? f.x * .6 + (i - (n - 1) / 2) * 3 : j * 22, -11, 11), (this.inside(f.z - 30) ? 3.6 : 4.2) + k * 3, f.z - (early ? 30 : 33 + (i % 4) * 4)); }
  /** Skulls fly over steel, not through it, and what falls to the road stays behind. */
  skull(sim, s, dt) {
    if (s.p.y < .9) { s.p.y = .9; if (s.stun > 0) s.v.z += (this.V - s.v.z) * Math.min(1, dt * 6); } if (this.inside(s.p.z)) { s.p.y = Math.min(s.p.y, 7); s.p.x = clamp(s.p.x, -11, 11); }
    for (const b of this.trucks) { if (b.hang) continue; const q = toLocal(b, s.p), r = T[s.kind].r, x = Math.abs(q.x) - b.half[0], y = Math.abs(q.y) - b.half[1], z = Math.abs(q.z) - b.half[2]; if (x > r || y > r || z > r) continue; const d = Math.max(x, y, z), n = d === y || y > -.8 ? V3(0, Math.sign(q.y) || 1, 0) : d === x ? V3(Math.sign(q.x), 0, 0) : V3(0, 1, 0), w = dirWorld(b, n); s.p = mad(s.p, w, Math.min(r - d, dt * 14)); }
    if (s.p.z > sim.p.feet.z + 15 && sim.p.still < 1.5) { s.dead = true; if (s.slot >= 0) sim.slots[s.slot].busy = false; return true; } return false;
  }
  /** The other things that can end the run. */
  touch(sim) {
    const p = sim.p, f = p.feet, e = sim.eye; if (p.thread) return; for (const g of this.gates) { const z = this.z(g.s); if (Math.abs(z - f.z) < .8 + this.V / 120 && (e.y + .15 > g.y && f.y < g.y + ROAD.gate.h || Math.abs(f.x) > ROAD.gate.post - .3)) { sim._hurt(V3(f.x, 0, f.z - 1), 'bridge'); return; } }
    for (const b of this.trucks) if (b.kind === 'sign' && !b.hang && b !== this.on) { const v = speedAt(b, e); if (Math.hypot(v.x - p.v.x, v.y, v.z - p.v.z) < 5) continue; for (const c of [e, V3(f.x, f.y + .8, f.z)]) { const q = toLocal(b, c); if (Math.abs(q.x) < b.half[0] + .2 && Math.abs(q.y) < b.half[1] + .3 && Math.abs(q.z) < b.half[2] + .2) { sim._hurt(b.p, 'sign'); return; } } }
  }
  /** Wind on a body: hard in the air, little on the deck. */
  air(sim, dt, ground) { const g = this.gust; if (!g || g.t < 0) return; const k = Math.sin(Math.min(1, g.t / g.long) * Math.PI) * dt * (ground ? .25 : 1); sim.p.v.z += ROAD.wind * k; sim.p.v.x += ROAD.wind * g.x * k; }
  /** The run is over and you lasted: the pack drives on. */
  calm(sim, dt) { if (sim.over === 'dead') { const f = sim.p.feet; f.z += this.V * dt * .8; f.y = Math.max(f.y - 9 * dt, this.solid(f.x, f.z) ? 0 : -20); this.on = null; } this.B = { ...this.B, hold: 1e9, lean: 0 }; this.closed = true; this.V += (24 - this.V) * Math.min(1, dt); this.run += this.V * dt; this.think(sim, dt); const on = this.on, h = on && toLocal(on, sim.p.feet); for (const b of this.trucks) if (b.fail) b.fail = 0; advance(this.trucks, dt, this, () => {}); if (h) sim.p.feet = toWorld(on, h); }
}
