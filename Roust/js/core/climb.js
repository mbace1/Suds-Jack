// The way up from one world to the next. Nothing here is placed by hand: a climb is a handful of pieces drawn
// from PIECES, joined end to end round a middle, and every piece ends with somewhere to stand.
// The dark rises behind you. Touch it and it throws you back to the last place you stood, and sinks away.
import { Land } from './land.js?v=19';
import { LOFT, stepLoft } from './loft.js?v=19';
export const CLIMB = { R: 27, wait: 6, dark: 0.5, faster: 0.14, lead: 15, hurt: 10, sink: 9, door: 0.9 };
const C = Math.cos, S = Math.sin;
// c: { r (random), cur (last island), hard (0..1), put(gap, dy, rad, extra), at(gap, rad) }
export const PIECES = {
  stair: c => { for (let i = 0; i < 3 + Math.floor(c.r() * 2); i++) c.put(1.3 + c.r() * (0.9 + c.hard), 1.7 + c.r() * 0.5, 1.9 + c.r() * 0.7 - c.hard * 0.4); },
  stones: c => { for (let i = 0; i < 5; i++) c.put(0.9 + c.r() * 0.6, 1.2 + c.r() * 0.5, 1.15 + c.r() * 0.2); },
  drift: c => { for (let i = 0; i < 3; i++) c.put(1.9 + c.r() * 0.4, 1.7 + c.r() * 0.3, 1.9, { kind: 'drift', way: i % 2 ? 0 : 1.571, sway: 1.0 + c.hard * 0.5 }); },
  spring: c => { for (let i = 0; i < 1 + Math.round(c.r()); i++) { c.put(1.2, 1.5, 1.8, { kind: 'spring' }); c.put(1.5 + c.r() * 0.5, 4.6 + c.r() * 0.8, 2.3); } },
  wheel: c => { const W = 3.4, w = 1.6, h = c.at(1.0, W + w), y = c.cur.y + 1.0, a = c.r() * 6.283; for (let i = 0; i < 3; i++) { const b = a + i * 2.094; c.add(h.x + C(b) * W, h.z + S(b) * W, w, y, { kind: 'wheel', cx: h.x, cz: h.z, W, a0: b, group: 1 }); } c.next(); c.cur = { ...h, r: W + w - 0.6, y: y + 0.9, ang: h.ang, i: null }; c.put(1.2, 2.0, 2.4); },
  water: c => { const h = c.at(0.5, 1.25), up = 8 + c.r() * 4, base = c.cur.y - 1; c.falls.push({ x: h.x, z: h.z, r: 1.25, base, top: base + up, wet: 1, rest: 0, ph: c.r(), step: c.step }); c.cur = { ...h, r: 1.25, y: base + up, i: null }; c.put(0.5, 1.0, 2.6); },
};
export function makeClimb(r, { kind = 'isles', seed = 1, hard = 0 } = {}) {
  const land = new Land(kind, seed, CLIMB.R), isles = [], falls = [], spin = r() < 0.5 ? 1 : -1, want = 5 + Math.round(hard * 3), order = [];
  const c = { r, hard, falls, step: 0, cur: null, next() { this.step++; },
    at(gap, rad) { const o = this.cur, l = o.r + gap + rad, ring = 8.5 + S(this.step * 0.7 + seed) * 1.4, A = o.ang ?? Math.atan2(o.z, o.x); let best = null; for (let k = 1; k < 200; k++) { const a = A + spin * k * 0.02, x = C(a) * ring, z = S(a) * ring; if (Math.hypot(x - o.x, z - o.z) >= l) { best = { x, z, ang: a }; break; } } return best; },
    add(x, z, rad, y, extra = {}) { const q = { kind: 'still', x, z, x0: x, z0: z, r: rad, y, y0: y, h0: y - land.at(x, z), sunk: 0, t: 0, away: 9, ph: r() * 6.283, seed: r(), drop: r() < 0.6, step: this.step, ...extra }; isles.push(q); return q; },
    put(gap, dy, rad, extra) { const h = this.at(gap, rad), q = this.add(h.x, h.z, rad, this.cur.y + dy, extra); if (this.cur.i != null) q.from = this.cur.i; if (q.way != null) q.way += h.ang; q.ang = h.ang; this.cur = { x: h.x, z: h.z, r: rad, y: q.y, ang: h.ang, i: isles.length - 1 }; this.next(); return q; } };
  const a0 = r() * 6.283, x0 = C(a0) * 8.5, z0 = S(a0) * 8.5; let floor = land.at(x0, z0); c.add(x0, z0, 2.8, floor + 1.6, { ang: a0, drop: false }); c.cur = { x: x0, z: z0, r: 2.8, y: floor + 1.6, ang: a0, i: 0 }; c.next();
  let last = 'stones', bag = []; for (let i = 0; i < want; i++) { if (!bag.length) bag = Object.keys(PIECES); const list = bag.filter(k => k !== last && (i || k === 'stair' || k === 'drift')), k = list.length ? list[Math.floor(r() * list.length)] : 'stair'; bag = bag.filter(q => q !== k); PIECES[k](c); order.push(k); last = k; }
  const top = c.put(1.3, 1.9, 4.2, { summit: true, drop: false });
  return { arena: { radius: CLIMB.R, blocks: [], pads: [], land, isles, falls, climb: true }, top, order, start: { x: x0 + C(a0) * 6, z: z0 + S(a0) * 6 }, height: top.y - floor };
}
export function stepClimb(sim, dt) {
  const w = sim.here, p = sim.p, C_ = CLIMB, on = p.ground ? sim.isleAt(p.x, p.z, p.y) : null, y = p.y + sim.ground(p.x, p.z); w.t += dt; w.best = Math.max(w.best, y);
  if (on && on.step >= (w.last?.step ?? -1)) { w.last = on; }
  if (w.t > C_.wait && w.last) w.dark = Math.max(w.dark + (C_.dark + C_.faster * w.hard * 3) * dt, w.best - C_.lead);
  if (w.last && y < w.dark) { const q = w.last; p.hp = Math.max(1, p.hp - C_.hurt * sim.soft); p.hurtT = 0.35; p.iframe = 1; sim.emit('hurt'); p.x = q.x; p.z = q.z; q.sunk = 0; q.t = 0; p.y = q.y0 + 2.5 - sim.ground(q.x, q.z); p.vx = p.vz = 0; p.vy = 4; p.dash = 0; p.ground = false; p.airJump = sim.flaps; w.best = q.y0; w.dark = q.y0 - C_.sink; w.falls++; sim.emit('thrown', { x: q.x, y: p.y, z: q.z }); return false; }
  if (on?.summit && Math.hypot(p.x - on.x, p.z - on.z) < 2.2) { if (!w.up) { w.up = true; sim.emit('top', { x: on.x, y: p.y, z: on.z }); } w.door += dt; } return w.door > C_.door;
}
