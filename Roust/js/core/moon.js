// Moonlight. Beams wander over the room. Stand in one and it fills you; full, your next dash is made of light:
// it cuts everything near its path, dissolves enemy shots, heals a little and is ready again at once.
// The beam goes dark for a while after you used it up, so there is always somewhere else to be.
export const MOON = { r: 2.3, fill: 1.1, dark: 6, reach: 2.5, damage: 34, poise: 60, heal: 4, sweep: 3.2, moth: 0.8 };
export function makeMoons(r, R, n) { return Array.from({ length: n }, (_, i) => ({ a: r() * 6.283, b: r() * 6.283, k: 0.11 + r() * 0.08, d: R * (0.34 + r() * 0.2), x: 0, z: 0, r: MOON.r, light: 1, rest: 0, i })); }
export function stepMoon(sim, dt, wdt) {
  const p = sim.p, L = sim.room.moons; p.glow ||= 0; if (L) { let inside = false;
    for (const q of L) { const t = sim.time * q.k; q.x = Math.cos(q.a + t * 2.1) * q.d + Math.cos(q.b - t * 3.3) * q.d * 0.45; q.z = Math.sin(q.a + t * 1.7) * q.d + Math.sin(q.b + t * 2.9) * q.d * 0.45; if (q.rest > 0) { q.rest -= dt; q.light = Math.max(0, q.light - dt * 2); continue; } q.light = Math.min(1, q.light + dt);
      if (Math.hypot(p.x - q.x, p.z - q.z) < q.r && p.glow < 1 && p.dash <= 0) { inside = true; p.glow = Math.min(1, p.glow + dt / MOON.fill); if (p.glow >= 1) { q.rest = MOON.dark; sim.emit('moonfull', { x: p.x, y: p.y, z: p.z }); } } }
    if (!inside && p.glow < 1) p.glow = Math.max(0, p.glow - dt * 0.12); }
  if (p.dash > 0 && p.glow >= 1 && !p.moon) { p.glow = 0; p.moon = new Set(); p.refund = true; p.dashCD = 0; sim.mend(MOON.heal); sim.emit('moondash', { x: p.x, y: p.y, z: p.z }); }
  if (!p.moon) return; if (p.dash <= 0) { p.moon = null; return; } const w = sim.wakes.at(-1); if (w) w.moon = true;
  for (const e of [...sim.enemies]) if (e.alive && e.state !== 'arrive' && !p.moon.has(e) && Math.hypot(e.x - p.x, e.z - p.z) < MOON.reach + e.d.r) { p.moon.add(e); sim.hurtEnemy(e, MOON.damage * sim.m.melee, MOON.poise, 'moon'); }
  for (const s of sim.shots) if (!s.mine && Math.hypot(s.x - p.x, s.z - p.z) < MOON.sweep) { s.life = 0; sim.emit('sip', { x: s.x, y: s.y, z: s.z }); }
}
// What a moth wants: the nearest beam that is lit.
export const lit = (sim, x, z) => (sim.room.moons || []).reduce((b, q) => q.rest <= 0 && (!b || Math.hypot(q.x - x, q.z - z) < Math.hypot(b.x - x, b.z - z)) ? q : b, null);
