// A player made of a look, a stick, a trigger and two buttons. Pure, so it also drives the page.
import { rng, toWorld } from '../js/sim.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** opts: move, shoot, dash, aim error (rad), turn (rad/s), react (s) */
export function player(o = {}) {
  const c = { move: true, shoot: true, dash: true, slam: true, err: 0.035, turn: 5, react: 0.25, ...o }, r = rng(o.seed || 3); let yaw = 0, pitch = 0, ex = 0, ey = 0, et = 0, target = null, think = 0, side = 1, wait = 0;
  return (s, dt) => {
    const e = s.eye, inp = { yaw, pitch, move: { x: 0, y: 0 }, fire: false, jump: false, dash: false }; think -= dt; et -= dt; wait -= dt;
    if (et <= 0) { et = 0.25; ex = (r() - .5) * 2 * c.err; ey = (r() - .5) * 2 * c.err; }
    const all = [...s.skulls.filter(k => k.stun <= 0), ...s.brutes], d = b => Math.hypot(b.p.x - e.x, b.p.y - e.y, b.p.z - e.z) - (b.r || 0);
    if (think <= 0 || !target || target.dead) { think = c.react; const open = s.brutes.find(b => b.hole), near = s.skulls.filter(k => k.stun <= 0).sort((a, b) => d(a) - d(b))[0]; target = near && d(near) < 6 ? near : open || s.brutes[0] || near || null; if (r() < 0.1) side = -side; }
    if (target) {
      let at = target.p; if (target.hole) at = toWorld(target, target.hole.a);
      const x = at.x - e.x, y = at.y - e.y, z = at.z - e.z, wy = Math.atan2(-x, -z) + ex, wp = Math.atan2(y, Math.hypot(x, z)) + ey, k = c.turn * dt, dy = wrap(wy - yaw), dp = wp - pitch;
      yaw += Math.max(-k, Math.min(k, dy)); pitch += Math.max(-k, Math.min(k, dp)); inp.yaw = yaw; inp.pitch = pitch; const on = Math.abs(dy) < 0.12 && Math.abs(dp) < 0.12;
      if (c.shoot && !target.hole) inp.fire = on; if (c.dash && target.hole && on && wait <= 0) { inp.dash = true; wait = 0.4; }
      if (c.move) { const L = d(target); inp.move = { x: side * 0.9, y: target.hole ? 0.8 : L > 9 ? 0.6 : L < 5 ? -0.8 : 0 }; }
    }
    if (c.move) { const danger = all.filter(b => d(b) < 3.2 && b !== target?.hole).length; if (danger && s.p.feet.y < 0.01 && r() < dt * 3) inp.jump = true; const ch = s.brutes.find(b => b.state === 'charge' && !b.hole); if (ch && s.p.dashCd <= 0 && c.dash && d(ch) < 6 && wait <= 0) { inp.dash = true; inp.move = { x: side, y: 0 }; wait = 0.5; } }
    return inp;
  };
}
