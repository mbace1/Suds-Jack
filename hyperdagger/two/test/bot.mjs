// A player made of a look, a stick, a trigger and two buttons. Pure, so it also drives the page.
import { rng, toWorld } from '../js/sim.js';
import { mouth as jaws } from '../js/giant.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** opts: move, shoot, dash, gems, aim error (rad), turn (rad/s), react (s), care (how well it sees trouble coming, 0..1),
 *  knack (how often a hole or an open mouth is noticed and used, 0..1) */
export function player(o = {}) {
  const c = { move: true, shoot: true, dash: true, gems: true, err: 0.035, turn: 5, react: 0.25, care: 0.7, knack: 1, ...o }, r = rng(o.seed || 3);
  let yaw = 0, pitch = 0, ex = 0, ey = 0, et = 0, target = null, think = 0, side = 1, wait = 0, rest = 0, seen = new Map(), mx = 0, my = 0, mt = 0;
  return (s, dt) => {
    const e = s.eye, inp = { yaw, pitch, move: { x: 0, y: 0 }, fire: false, jump: false, dash: false }; think -= dt; et -= dt; wait -= dt; rest -= dt; mt -= dt;
    if (et <= 0) { et = 0.25; ex = (r() - .5) * 2 * c.err; ey = (r() - .5) * 2 * c.err; }
    const links = s.worms.flatMap(w => w.links), mouth = s.worms.find(w => w.gape > 0.5 && w.links.length > 1), d = b => Math.hypot(b.p.x - e.x, b.p.y - e.y, b.p.z - e.z) - (b.kind === 'palm' ? 2.4 : b.r || 0), g = s.giant, throat = g?.state === 'gasp' ? { p: jaws(g), throat: true } : null, foes = [...s.skulls.filter(k => k.stun <= 0), ...s.spiders, ...s.bigs, ...links];
    if (think <= 0 || !target || target.dead) {
      think = c.react; const near = s.skulls.filter(k => k.stun <= 0).sort((a, b) => d(a) - d(b))[0], open = s.bigs.find(b => b.hole), big = s.bigs.filter(b => b.kind !== 'palm' || b.state === 'show').sort((a, b) => d(a) - d(b))[0], spider = s.spiders[0], tail = links.filter(l => l.kind === 'link').sort((a, b) => d(a) - d(b))[0];
      target = throat && c.dash && c.shoot && r() < 0.35 + c.knack ? throat : near && d(near) < 6 ? near : open || (mouth && c.dash && d(mouth.links[0]) < 16 ? mouth.links[0] : null) || (spider && d(spider) < 9 ? spider : null) || big || tail || near || spider || null; if (r() < 0.08) side = -side;
      if (c.gems && rest <= -1.2 && s.gems.some(g => g.t > 0.4 && !g.fly) && !(near && d(near) < 4.5)) rest = 0.75;
    }
    if (target?.throat) { if (throat) target = throat; else target = null; }
    if (target) {
      let at = target.p; if (target.hole) at = toWorld(target, target.hole.a); const eating = target.throat || (mouth && target === mouth.links[0]);
      const x = at.x - e.x, y = at.y - e.y, z = at.z - e.z, wy = Math.atan2(-x, -z) + ex, wp = Math.atan2(y, Math.hypot(x, z)) + ey, k = c.turn * dt, dy = wrap(wy - yaw), dp = wp - pitch;
      yaw += Math.max(-k, Math.min(k, dy)); pitch += Math.max(-k, Math.min(k, dp)); inp.yaw = yaw; inp.pitch = pitch; const on = Math.abs(dy) < 0.12 && Math.abs(dp) < 0.12;
      if (c.shoot && !target.hole && !target.throat && rest <= 0) inp.fire = on;
      if (c.dash && (target.hole || eating) && on && wait <= 0 && s.wayThrough()) { if (r() < c.knack * 0.7) inp.dash = true; wait = inp.dash ? 0.4 : 0.35 + (1 - c.knack) * 1.4; }
      if (target.hole) { my = 0.8; mx = side * 0.9; }
    }
    if (c.move) {
      // sum of pushes: away from what is close, along the rim, and round the target
      if (mt <= 0) {
        mt = 0.06 + (1 - c.care) * 0.3; let px = -e.x * 0.05, pz = -e.z * 0.05; const R = Math.hypot(e.x, e.z); if (R > 9) { px -= e.x / R * (R - 9) * 0.6; pz -= e.z / R * (R - 9) * 0.6; }
        for (const b of foes) { const L = d(b); if (L > 7) continue; if (!seen.has(b.id)) seen.set(b.id, r() < 0.35 + c.care * 0.65); const a = Math.abs(wrap(Math.atan2(-(b.p.x - e.x), -(b.p.z - e.z)) - yaw)); if (!seen.get(b.id) && a > 0.9) continue; const w = (b.r > 1 ? 2.4 : 1) * c.care * 5 / (0.6 + Math.max(0, L)) ** 1.6, x = e.x - b.p.x, z = e.z - b.p.z, l = Math.hypot(x, z) || 1; px += x / l * w; pz += z / l * w; }
        if (s.disc && r() < 0.25 + c.care) {   // the floor, and what is about to come down on it
          const D = s.disc, f = s.p.feet, away = (q, R, w) => { const x = f.x - q.x, z = f.z - q.z, l = Math.hypot(x, z) || 1; if (l < R) { px += x / l * w * c.care; pz += z / l * w * c.care; } };
          for (let k = 1; k < 7; k++) if (D.goal[k] < 0 || D.h[k] < -0.3 || (D.warn[k] > 0 && D.next[k] < 0)) { away(D.mid(k), 5.6, 3); if (D.plate(f.x, f.z) === k) { px -= f.x / R * 6 * c.care; pz -= f.z / R * 6 * c.care; } }
          for (const b of s.bigs) if (b.mark) away(b.mark, 6, 9); if (g && (g.state === 'bite' || g.state === 'daze' || (g.state === 'gasp' && !c.dash))) pz += 5 * c.care;
        }
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw); px += rx * side * 0.55; pz += rz * side * 0.55; const L = Math.hypot(px, pz) || 1; if (!target?.hole) { mx = (px * rx + pz * rz) / L; my = (px * fx + pz * fz) / L; }
      }
      inp.move = { x: mx, y: my }; const close = foes.filter(b => d(b) < 2.6).length; if (close && s.p.feet.y < 0.01 && r() < dt * 3 * c.care) inp.jump = true;
      const wipe = s.bigs.find(b => b.state === 'sweep'); if (wipe) { const gap = (s.p.feet.x - wipe.p.x) * Math.sign(-wipe.way.from * g?.side.x || 1); if (s.p.feet.y < s.disc.top(s.p.feet.x, s.p.feet.z) + 0.01 ? gap > 0 && gap < 6.6 : gap > -2 && s.p.vy < -1) if (r() < c.care) inp.jump = true; }
      const ch = foes.find(b => (b.state === 'charge' || b.state === 'leap') && !b.hole && d(b) < 6) || (mouth && d(mouth.links[0]) < 5 ? mouth.links[0] : null) || (close > 1 ? foes[0] : null); if (ch && s.p.dashCd <= 0 && c.dash && wait <= 0 && r() < c.care * c.care * dt * 14) { inp.dash = true; inp.flick = null; wait = 0.5; }
    }
    return inp;
  };
}
