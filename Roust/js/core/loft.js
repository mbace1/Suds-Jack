// Islands in the air, and water that runs up to them.
// An island is a floor only from above: jump up through it. It holds you for a moment, then sinks under your weight and
// comes back once you have left, so the high ground is a place to pass through and never a place to hide.
// Some drift from side to side and carry you, the last of a stair may throw you up, and a wheel of three turns on a tilt.
// Rising water carries whoever jumps into it and swallows enemy shots, until it runs dry for a while.
export const LOFT = { thick: 1.1, hold: 1.4, sink: 2.2, low: 0.5, back: 2.6, rise: 13, push: 120, wet: 2.4, dry: 5, sip: 0.05, spring: 14.5, turn: 0.32, sway: 1.1 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// `y` and `top` are real heights in the world, not heights above the ground: an island is level whatever is under it.
export function makeLoft(r, room, land, gates, n) {
  const isles = [], falls = [], R = room.radius, far = (x, z, d) => gates.every(([u, v]) => Math.hypot(x - u * (R - 2), z - v * (R - 2)) > d), free = (x, z, rad) => Math.hypot(x, z) < R - rad - 1.5 && far(x, z, rad + 3) && !isles.some(q => Math.hypot(q.x - x, q.z - z) < q.r + rad + 0.9), over = (x, z) => room.blocks.reduce((h, b) => Math.abs(x - b.x) < b.w / 2 + 3 && Math.abs(z - b.z) < b.d / 2 + 3 ? Math.max(h, b.h) : h, 0);
  const add = (x, z, rad, y) => { const g = land.at(x, z); isles.push({ kind: 'still', x, z, x0: x, z0: z, r: rad, y, y0: y, h0: y - g, sunk: 0, t: 0, away: 9, ph: r() * 6.283, seed: r(), drop: true }); return isles.at(-1); };
  for (let tries = 0; isles.length < n && tries < 40; tries++) { // stairs of two to four, each a jump from the last
    const a = r() * 6.283, d = R * (0.3 + r() * 0.4), x = Math.cos(a) * d, z = Math.sin(a) * d, rad = 2.1 + r() * 0.7; if (!free(x, z, rad)) continue;
    let q = add(x, z, rad, land.at(x, z) + 2.3 + over(x, z) * 0.9), way = r() * 6.283; const chain = [q];
    for (let i = 0; i < 1 + Math.floor(r() * 3) && isles.length < n; i++) for (let k = 0; k < 10; k++) { const b = way + (r() - 0.5) * 2.4, w = 1.6 + r() * 1.1, l = q.r + w + 1.2 + r() * 1.8, X = q.x + Math.cos(b) * l, Z = q.z + Math.sin(b) * l; if (!free(X, Z, w)) continue; way = b; q = add(X, Z, w, Math.max(q.y + 1.7 + r() * 0.5, land.at(X, Z) + 2.4)); q.from = isles.indexOf(chain.at(-1)); chain.push(q); break; }
    if (chain.length > 1) for (let k = 0; k < 12; k++) { const b = r() * 6.283, l = q.r + 2, X = q.x + Math.cos(b) * l, Z = q.z + Math.sin(b) * l; if (Math.hypot(X, Z) > R - 3 || !far(X, Z, 4) || isles.some(o => Math.hypot(o.x - X, o.z - Z) < o.r + 1.3) || room.blocks.some(o => Math.abs(X - o.x) < o.w / 2 + 1.4 && Math.abs(Z - o.z) < o.d / 2 + 1.4)) continue; falls.push({ x: X, z: Z, r: 1.25, top: q.y + 1.2, wet: 1, rest: 0, ph: r() }); break; }
  }
  for (const q of isles) { if (q.from == null) continue; const last = !isles.some(o => isles[o.from] === q), gap = Math.min(...isles.filter(o => o !== q).map(o => Math.hypot(o.x - q.x, o.z - q.z) - o.r - q.r)), k = r(); if (last && k < 0.4) q.kind = 'spring'; else if (gap > LOFT.sway + 0.2 && far(q.x, q.z, q.r + 4) && Math.hypot(q.x, q.z) < R - q.r - 2.7 && k < 0.85) { q.kind = 'drift'; q.way = r() * 6.283; } }
  if (n > 4 || r() < 0.6) for (let k = 0; k < 30; k++) { const a = r() * 6.283, d = R * r() * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d, W = 3.7, w = 1.55, reach = W + w + 0.9; if (!far(x, z, reach + 3) || isles.some(q => Math.hypot(q.x - x, q.z - z) < q.r + reach + LOFT.sway) || falls.some(f => Math.hypot(f.x - x, f.z - z) < f.r + reach) || room.blocks.some(b => Math.abs(x - b.x) < b.w / 2 + reach && Math.abs(z - b.z) < b.d / 2 + reach)) continue;
    const H = Array.from({ length: 12 }, (_, i) => land.at(x + Math.cos(i * 0.5236) * W, z + Math.sin(i * 0.5236) * W)), hi = Math.max(...H); if (hi - Math.min(...H) > 1.6) continue; for (let i = 0; i < 3; i++) { const b = i * 2.094 + a, q = add(x + Math.cos(b) * W, z + Math.sin(b) * W, w, hi + 1.9); Object.assign(q, { kind: 'wheel', cx: x, cz: z, W, a0: b }); } break; }
  return { isles, falls };
}
export const inFall = (f, x, z, extra = 0) => f.rest <= 0 && Math.hypot(x - f.x, z - f.z) < f.r + extra;
// Everything that moves by itself. `on` is the island you stand on, if any.
export function stepLoft(sim, dt) {
  const { isles, falls } = sim.room, p = sim.p; if (!isles) return; const on = p.ground ? sim.isleAt(p.x, p.z, p.y) : null, amp = sim.m.piston ? 0.9 : 0.12;
  for (const q of isles) {
    if (q === on) { q.t += dt; q.away = 0; if (q.t > LOFT.hold) q.sunk = Math.min(Math.max(0, q.h0 - LOFT.low), q.sunk + LOFT.sink * dt); if (q.drop && sim.map) { q.drop = false; const all = isles.every(o => !o.drop); if (sim.room.climb) { if (++sim.here.got % 3 === 0) sim.pay(1); } else if (all) sim.pay(2); sim.emit('glint', { x: q.x, y: p.y, z: q.z, all }); } }
    else { q.away += dt; if (q.away > 0.5) { q.t = 0; q.sunk = Math.max(0, q.sunk - LOFT.back * dt); } }
    let up = 0; if (q.kind !== 'still' && q.kind !== 'spring') { const X = q.x, Z = q.z; if (q.kind === 'drift') { const s = Math.sin(sim.time * 0.7 + q.ph) * (q.sway || LOFT.sway); q.x = q.x0 + Math.cos(q.way) * s; q.z = q.z0 + Math.sin(q.way) * s; } else { const a = q.a0 + sim.time * LOFT.turn; q.x = q.cx + Math.cos(a) * q.W; q.z = q.cz + Math.sin(a) * q.W; up = 0.9 + 0.9 * Math.sin(a); } if (q === on) { p.x += q.x - X; p.z += q.z - Z; } }
    q.y = q.y0 - q.sunk + up + Math.sin(sim.time * 0.8 + q.ph) * amp; if (q === on && q.kind === 'spring' && q.t > 0.06 && p.dash <= 0) { p.vy = LOFT.spring; p.ground = false; p.y += 0.05; p.coyote = 0; p.airJump = sim.flaps; q.t = 0; q.hit = sim.time; sim.emit('pad', { x: q.x, y: p.y, z: q.z }); }
  }
  const G = sim.ground(p.x, p.z); for (const f of falls) {
    if (f.rest > 0) { f.rest -= dt; f.wet = clamp(1 - f.rest / LOFT.dry, 0, 1); continue; }
    if (!p.ground && p.dash <= 0 && inFall(f, p.x, p.z, 0.15) && p.y + G < f.top && p.y + G > (f.base ?? -1e9) - 1) { if (!f.held) { f.held = true; sim.emit('lift', { x: f.x, y: p.y, z: f.z }); } p.vy = Math.min(LOFT.rise, p.vy + LOFT.push * dt); p.airJump = sim.flaps; f.wet -= dt / LOFT.wet; } else f.held = false;
    if (f.wet <= 0) { f.rest = LOFT.dry; f.held = false; sim.emit('dry', { x: f.x, y: 0, z: f.z }); }
  }
}
