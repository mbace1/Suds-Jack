// One run: the rider, the string and the slide, and what they do to each other.
// Pure, so the game and its tests are playing the same one.
import { terrain, height, lineOf, forked, trees, houses, FORK, JOIN, LIP, DARK, RUN } from './mountain.js?v=1';
import { createRide, stepRide } from './ride.js?v=1';
import { Lanterns } from './lanterns.js?v=1';
import { Slide } from './slide.js?v=1';

// trees by ten metres, so a step asks about three of them and not six hundred
const near = new Map(); for (const t of trees) { const k = Math.floor(-t.z / 10); (near.get(k) ?? near.set(k, []).get(k)).push(t); }

export class Run {
  constructor() { this.lamps = new Lanterns(); this.slide = new Slide(); this.reset(); }
  // `from` starts further down with some lanterns in hand, for looking at one part
  reset(from = 0, carried = 0) {
    this.way = terrain.way = 'right'; this.lamps.reset(); this.slide.reset(); this.bumped = 0; this.knock = 0;
    const s = this.s = createRide(terrain, lineOf(from), -from); s.vz = from ? -21 : -8; s.vy = from ? -5.6 : -2.5;
    this.lamps.all.forEach((L, i) => { if (-L.z < from - 4) this.lamps.got.add(i); });
    const could = this.lamps.all.filter(L => -L.z < from - 4 && L.way !== 'left').length;
    for (let k = 0; k < Math.min(carried, could); k++) { this.lamps.taken++; this.lamps.tail.push({ x: s.x, y: s.y, z: s.z + k * 0.4, t: 0 }); }
    return s;
  }
  // c: { lean, press, brake, up, down, jump }
  step(c, dt, ev = {}, playing = true) {
    const s = this.s, d = -s.z;
    // on one side of the island or the other, by where you are
    if (d > FORK && d < JOIN && forked(d)) this.way = s.x < (lineOf(d, 'left') + lineOf(d, 'right')) / 2 ? 'left' : 'right';
    terrain.way = this.way;
    let lean = c.lean ?? 0;
    if (Math.abs(lean) < 0.08 && s.grounded) lean = Math.max(-0.2, Math.min(0.2, (Math.atan2(lineOf(d + 24, this.way) - s.x, 24) - s.yaw) * 0.6));
    stepRide(s, { ...c, lean }, dt, terrain, ev);
    this.knock -= dt;
    const k = Math.floor(-s.z / 10);
    for (let q = k - 1; q <= k + 1; q++) for (const t of near.get(q) ?? []) if (s.y < t.y + t.h * 0.6) this.shove(t, 0.75, ev);
    for (const h of houses) this.shove(h, 3.4 * h.size, ev);
    if (playing) { this.lamps.step(s, ev); this.slide.step(s, this.lamps, dt, ev); }
  }
  shove(o, r, ev) {
    const s = this.s, dx = s.x - o.x, dz = s.z - o.z, l = Math.hypot(dx, dz); if (l >= r || l < 1e-3) return;
    s.x = o.x + dx / l * r; s.z = o.z + dz / l * r;
    const into = (s.vx * dx + s.vz * dz) / l; if (into >= 0) return;
    s.vx -= into * dx / l; s.vz -= into * dz / l;
    if (into < -4 && this.knock <= 0) { this.knock = 1; this.bumped++; this.lamps.drop(1); ev.bump?.(o); }     // a tree at speed shakes one loose
  }
  // 0 by day, 1 when the only light is yours
  get dark() { const d = -this.s.z; return d > DARK - 12 && d < RUN ? 1 : 0; }
}
