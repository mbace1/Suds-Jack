// A player for the island: the same look, stick, trigger and two buttons as bot.mjs, and a sense of when a wave arrives.
import { rng } from '../js/sim.js';
import { WAVE, SEA } from '../js/sea.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), RISE = 8.6 / 24;   // from the press to the top of a jump

/** opts as in bot.mjs, and: jump (does it jump at all), doors (does it ever dig one). */
export function sailor(o = {}) {
  const c = { move: true, shoot: true, dash: true, gems: true, jump: true, doors: true, err: 0.035, turn: 5, react: 0.25, care: 0.7, knack: 1, ...o }, r = rng(o.seed || 3), late = () => (r() + r() + r() - 1.5) * (0.40 - 0.33 * c.care);
  let yaw = 0, pitch = 0, ex = 0, ey = 0, et = 0, target = null, think = 0, side = 1, rest = 0, mx = 0, my = 0, mt = 0, wait = 0; const plan = new Map();
  return (s, dt) => {
    const e = s.eye, p = s.p, sea = s.sea, inp = { yaw, pitch, move: { x: 0, y: 0 }, fire: false, jump: false, dash: false }; think -= dt; et -= dt; rest -= dt; mt -= dt; wait -= dt;
    if (et <= 0) { et = 0.25; ex = (r() - .5) * 2 * c.err; ey = (r() - .5) * 2 * c.err; }
    const d = b => Math.hypot(b.p.x - e.x, b.p.y - e.y, b.p.z - e.z) - (b.r || 0), foes = s.skulls.filter(k => k.stun <= 0), near = foes.slice().sort((a, b) => d(a) - d(b))[0];
    // every wave gets one plan, made when it is first noticed: over it, or through it
    let next = null, tta = 9; for (const w of sea.crests) { const a = e.x * w.d.x + e.z * w.d.z - w.front; if (a < 0) continue; const T = a / Math.max(3, w.K.speed - p.v.x * w.d.x - p.v.z * w.d.z); if (T < tta) { tta = T; next = w; } if (!plan.has(w.id)) plan.set(w.id, { late: late(), late2: late(), blind: r() < (Math.abs(wrap(Math.atan2(w.d.x, w.d.z) - yaw)) > 1 ? .45 : .08) * (1 - c.care), door: c.doors && w.K.hits && r() < c.knack * .75, l: null, one: false, two: false }); }
    const q = next && plan.get(next.id), dist = next ? tta * next.K.speed : 99, door = next && next.holes.find(h => h.open); let at = null, digging = false;
    if (q?.door && !(near && d(near) < 4.5) && dist < 42 && tta > .55) { if (q.l === null) q.l = -p.feet.x * next.d.z + p.feet.z * next.d.x; const h = door || { l: q.l, v: .5 }; at = sea.door(next, h, .2); digging = !door; }
    if (think <= 0 || !target || target.dead) { think = c.react; target = near || null; if (r() < .08) side = -side; if (c.gems && rest <= -1.2 && s.gems.some(g => g.t > .4 && !g.fly) && !(near && d(near) < 4.5)) rest = .6; }
    if (!at && target && d(target) < 30) at = target.p; if (!at && next && dist < 30) at = { x: e.x - next.d.x * 9, y: e.y, z: e.z - next.d.z * 9 };
    if (at) { const x = at.x - e.x, y = at.y - e.y, z = at.z - e.z, wy = Math.atan2(-x, -z) + ex, wp = Math.atan2(y, Math.hypot(x, z)) + ey, k = c.turn * dt, dy = wrap(wy - yaw), dp = wp - pitch; yaw += Math.max(-k, Math.min(k, dy)); pitch += Math.max(-k, Math.min(k, dp)); inp.yaw = yaw; inp.pitch = pitch; const on = Math.abs(dy) < .12 && Math.abs(dp) < .12; if (c.shoot && on && !door && (digging || (target && rest <= 0))) inp.fire = true; }
    // through it, if it is open and close; otherwise over it, on time or nearly
    if (c.dash && door && dist < SEA.reach && wait <= 0 && s.wayThrough()) { inp.dash = r() < c.knack; wait = .3; }
    if (c.jump && next && !q.blind && !(door && q.door && tta > .30 && !inp.dash)) { const T = tta + q.late, U = tta + q.late2, tall = next.K.land > 1.6 || sea.level > sea.floor(p.feet.x, p.feet.z) + .1; if (tall) { if (!q.one && T < RISE * 1.95 && p.on) { inp.jump = true; q.one = true; } else if (!q.two && !p.on && U < RISE * .98) { inp.jump = true; q.two = true; } } else if (!q.one && T < RISE && p.on) { inp.jump = true; q.one = true; } }
    if (c.move) {
      if (mt <= 0) {
        mt = .06 + (1 - c.care) * .3; const R = Math.hypot(e.x, e.z), hold = sea.shore() === 2 ? 2.2 : 5; let px = -e.x * .06, pz = -e.z * .06; if (R > hold) { px -= e.x / R * (R - hold) * .45; pz -= e.z / R * (R - hold) * .45; }
        for (const b of foes) { const L = d(b); if (L > 7) continue; const w = (b.slot >= 0 ? 2 : 1) * c.care * 5 / (.6 + Math.max(0, L)) ** 1.6, x = e.x - b.p.x, z = e.z - b.p.z, l = Math.hypot(x, z) || 1; px += x / l * w; pz += z / l * w; }
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw); px += rx * side * .55; pz += rz * side * .55; if (q?.door && q.l !== null && tta < 1.6) { const w = door ? door.l : q.l, off = w - (-e.x * next.d.z + e.z * next.d.x); px = -next.d.z * off * 2; pz = next.d.x * off * 2; } const L = Math.max(.6, Math.hypot(px, pz)); mx = (px * rx + pz * rz) / L; my = (px * fx + pz * fz) / L;
      }
      inp.move = { x: mx, y: my }; const close = foes.filter(b => d(b) < 2.6).length; if (close > 1 && p.dashCd <= 0 && c.dash && tta > .5 && r() < c.care * c.care * dt * 12 && Math.hypot(e.x, e.z) < 11) inp.dash = true;
    }
    return inp;
  };
}
export { WAVE };
