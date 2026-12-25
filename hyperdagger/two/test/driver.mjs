// A player for the convoy: the same look, stick and two buttons as the others, no trigger, and legs that plan a jump.
import { rng } from '../js/sim.js';
import { ROAD } from '../js/road.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), top = b => b.p.y + b.half[1];

/** opts as in bot.mjs, and: tunnels (does it ever go through one). `care` is how early it sees that a deck is burning, `knack` how clean its jumps are. */
export function driver(o = {}) {
  const c = { move: true, shoot: true, dash: true, jump: true, tunnels: true, err: .035, turn: 5, react: .25, care: .7, knack: 1, ...o }, r = rng(o.seed || 3), n3 = () => r() + r() + r() - 1.5;
  let yaw = 0, pitch = 0, ex = 0, ey = 0, et = 0, target = null, think = 0, to = null, was = null, leave = .6, slack = 0, wait = 0, mx = 0, my = 0, side = 1, blind = new Map(), noticed = 0, air = 0, again = 0, jumps = 0;
  return (s, dt) => {
    const R = s.road, p = s.p, f = p.feet, e = s.eye, on = R.on, inp = { yaw, pitch, move: { x: 0, y: 0 }, fire: false, jump: false, dash: false }; et -= dt; think -= dt; wait -= dt;
    if (et <= 0) { et = .25; ex = (r() - .5) * 2 * c.err; ey = (r() - .5) * 2 * c.err; }
    // the eyes: the nearest skull that is not already being dealt with
    const d = k => Math.hypot(k.p.x - e.x, k.p.y - e.y, k.p.z - e.z), foes = s.skulls.filter(k => k.stun <= 0); if (think <= 0 || target?.dead) { think = c.react; target = foes.filter(k => d(k) < 36 && (R.aimed(k) < k.hp || foes.length < 2)).sort((a, b) => d(a) - d(b) + (Math.abs(wrap(Math.atan2(e.x - a.p.x, e.z - a.p.z) - yaw)) - Math.abs(wrap(Math.atan2(e.x - b.p.x, e.z - b.p.z) - yaw))) * 3)[0] || null; if (r() < .1) side = -side; }
    let wy = 0, wp = -.06; if (target && c.shoot) { const x = target.p.x - e.x, y = target.p.y - e.y, z = target.p.z - e.z; wy = Math.atan2(-x, -z) + ex; wp = Math.atan2(y, Math.hypot(x, z)) + ey; } else if (to) wy = clamp(Math.atan2(f.x - to.p.x, f.z - to.p.z), -.7, .7);
    // the legs: a deck, how long it is good for, and where to go from it. Whoever dives through a truck looks for a new one on the other side
    if (p.thread) to = null;
    if (on !== was) { if (on) { leave = clamp(.58 + (1 - c.care) * .50 + n3() * .08, .3, 1.4); noticed = 0; to = null; slack = (r() - .5) * .9 * (1 - c.knack); } was = on; } if (p.jumps > jumps) again = 0; jumps = p.jumps; again -= dt; if (on) { const bad = on.fail || on.wreck || R.strikes.some(q => q.b === on) || R.doomed(on, 3); if (bad) noticed += dt; air = 0; } else air += dt;
    const gate = R.gates.map(g => ({ g, t: (f.z - R.z(g.s)) / R.V })).filter(g => g.t > -.05).sort((a, b) => a.t - b.t)[0]; if (gate && !blind.has(gate.g)) blind.set(gate.g, r() < (1 - c.care) * .30); const low = gate && !blind.get(gate.g) ? gate : null, duck = on && low && top(on) + 1.75 > low.g.y;
    const hush = low && low.t < 1.05 + .5 * c.care && low.t > -.05 && !(on && (on.fail && on.fail < .7 || on.wreck));
    const go = on && c.jump && (on.heat > leave || noticed > c.react * 1.1 || (duck && low.t < 3.2)); if (go && (!to || to.gone || !R.sound(to) || to === on || R.gap(on, to) > 9)) { to = null;
      let best = null, score = 1e9; for (const b of R.near(on, 8.4)) { const g = R.gap(on, b), q = g * (1.3 - .5 * c.knack) + b.heat * 8 + (b.p.z > on.p.z + 4 ? 7 : 0) + (b.kind === 'box' ? (duck || low && low.t < 5 ? 30 : 3) : b.kind === 'tug' ? 1 : 0) + r() * 3 * (1 - c.care); if (q < score) { score = q; best = b; } } to = best; } else if (on && !go) to = null;
    // a container that is open, on the way: straight through
    const beyond = b => R.trucks.some(o => R.sound(o) && o.p.z < b.p.z - 7 && o.p.z > b.p.z - 24 && Math.abs(o.p.x - b.p.x) < 8), door = c.dash && c.tunnels && wait <= 0 ? s.wayThrough() : null, way = door && (beyond(door.truck) || r() > c.knack) ? door : null, hole = !way && c.tunnels && on && R.trucks.find(b => b.open && beyond(b) && b.p.z < on.p.z && on.p.z - b.p.z < 17 && Math.abs(b.p.x - f.x) < 3); if (hole && c.knack > r() * 1.2 && !(target && d(target) < 9)) { wy = Math.atan2(f.x - hole.p.x, f.z - hole.p.z - hole.half[2]); wp = -.1; } if (way && s.p.pitch > -.4 && !(low && low.t < .4 + 2 * c.care) && r() < c.knack * .5) { inp.dash = true; wait = .4; }
    { const k = c.turn * dt, a = wrap(wy - yaw), b = wp - pitch; yaw += clamp(a, -k, k); pitch += clamp(b, -k, k); inp.yaw = yaw; inp.pitch = pitch; }
    if (!c.move) return inp; let px = 0, pz = 0;
    const heed = low && low.t < .55 && low.t > -.05;
    if (on) {
      const hx = on.half[0] - .5, hz = on.half[2] - .6; px = (on.p.x - f.x) * .5; pz = (on.p.z - on.half[2] * .15 - f.z) * .35;
      for (const k of foes) { const l = d(k); if (l > 6) continue; const w = c.care * 4 / (.5 + l), x = f.x - k.p.x, z = f.z - k.p.z, q = Math.hypot(x, z) || 1; px += x / q * w - z / q * side * w * .8; pz += z / q * w * .4 + x / q * side * w * .8; }
      const lx = f.x - on.p.x, lz = f.z - on.p.z; if (!go) { if (Math.abs(lx) > hx) px = -Math.sign(lx) * 2; if (Math.abs(lz) > hz) pz = -Math.sign(lz) * 2; }
      if (go && to) { const x = to.p.x - f.x, z = to.p.z - f.z, cx = Math.abs(x) < to.half[0] - .6 ? 0 : x - Math.sign(x) * (to.half[0] - .7), cz = Math.abs(z) < to.half[2] - .8 ? 0 : z - Math.sign(z) * (to.half[2] - 1), l = Math.hypot(cx, cz) || 1; px = cx / l * 3; pz = cz / l * 3;
        // how much deck is left in that direction
        const ux = cx / l, uz = cz / l, ax = ux ? (Math.sign(ux) * on.half[0] - lx) / ux : 99, az = uz ? (Math.sign(uz) * on.half[2] - lz) / uz : 99, left = Math.min(ax, az); if (hush && left < 1.6) { px = pz = 0; } if (left < .75 + slack && !heed && !hush && (p.v.x * ux + p.v.z * uz > 2.5 || left < .3)) { inp.jump = true; again = .3; } }
      // too fast to stop: a jump is better than a fall
      { const vx = p.v.x - on.v.x, vz = p.v.z - on.v.z, v = Math.hypot(vx, vz), t = Math.min(vx ? (Math.sign(vx) * on.half[0] - lx) / vx : 9, vz ? (Math.sign(vz) * on.half[2] - lz) / vz : 9); if (c.jump && v > 5 && t < .07 && r() < c.knack * .6) { inp.jump = true; again = .3; } }
    } else {
      const b = to && !to.gone ? to : R.trucks.filter(b => !b.wreck && !b.hang && b.p.z < f.z + 8).map(b => [b, Math.hypot(Math.max(0, Math.abs(b.p.x - f.x - p.v.x * .5) - b.half[0]), Math.max(0, Math.abs(b.p.z - f.z - p.v.z * .5) - b.half[2])) + Math.max(0, top(b) - f.y - 1) * 3 + (b.fail ? 3 : 0)]).sort((a, q) => a[1] - q[1])[0]?.[0]; if (b) { const x = b.p.x - f.x, z = b.p.z - f.z, out = Math.max(Math.abs(x) - b.half[0], Math.abs(z) - b.half[2]); const slow = .10 + .30 * c.knack, zz = Math.abs(z) < b.half[2] * .5 ? z * .3 : z; px = x + (b.v.x - p.v.x) * slow; pz = zz + (b.v.z - p.v.z) * slow;
        const t = top(b); if (c.jump && p.jumps > 0 && again <= 0 && p.vy < 1.5 && !(heed && top(b) < 3) && (out > .1 || f.y < t - .1) && !(out < .9 && f.y > t + .5) && (f.y < t + 1.0 + n3() * (1 - c.knack) || p.vy < -3)) { if (r() < .5 + .5 * c.knack) inp.jump = true; again = inp.jump ? .4 : .12; } if (c.dash && p.dashCd <= 0 && p.jumps === 0 && out > 1.6 && p.vy < 0 && r() < c.knack * .4) { inp.dash = true; const a = Math.atan2(-x, -z) - yaw; inp.flick = { x: -Math.sin(a), y: -Math.cos(a) }; } }
    }
    const l = Math.max(.6, Math.hypot(px, pz)), fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw); mx = (px * rx + pz * rz) / l; my = (px * fx + pz * fz) / l; inp.move = { x: mx, y: my };
    // over a bridge when there is nowhere low to stand
    if (on && duck && low.t < .34 && low.t > .2) inp.jump = true; const close = foes.find(k => d(k) < 2.4); if (close && on && !go && p.dashCd <= 0 && c.dash && r() < c.care * dt * 10) { if (on.half[2] - Math.abs(f.z - on.p.z) > 5.6) { inp.dash = true; } else if (r() < .5) inp.jump = !heed; }
    return inp;
  };
}
export { ROAD };
