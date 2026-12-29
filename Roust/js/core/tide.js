// Land that moves: long waves crossing a room, and the current a dash leaves behind.
// A wave is part of the ground, so everything rides over it by itself. Run with one and it carries you: surfing.
// Waves grow with the fight, as the music does.
export const TIDE = { speed: 13, front: 1.7, back: 3.6, wide: 15, from: -64, to: 58, gap: 27, low: 1, high: 3, outer: 1.4, carry: 1, push: 0.28, hop: 1.32, ram: 10, poise: 34, max: 6 };
export const WAKE = { every: 0.028, life: 0.75, r: 2, pull: 11, sip: 0.3 };
const OFTEN = { sea: 1, swell: 1, spiral: 0.4, dunes: 0.35, hills: 0.25, clouds: 0.5 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const hasTide = (kind, seed) => (OFTEN[kind] || 0) > (seed % 97) / 97;
export function makeTide(r, R) { const a = r() * 6.283, t = { a, x: Math.cos(a), z: Math.sin(a), R, list: [], r }; for (let s = TIDE.from; s < -R - 4; s += TIDE.gap) t.list.push(wave(t, s)); return t; }
const wave = (t, s) => ({ s, c: (t.r() - 0.5) * 16, h: TIDE.low, hit: new Set() });
// How high the waves lift a point. The same sum is in the shaders (draw/pen.js): change both or neither.
export function tideAt(t, x, z) { let y = 0; const k = 1 + TIDE.outer * step(t.R + 1, t.R + 26, Math.hypot(x, z)); for (const w of t.list) { const d = x * t.x + z * t.z - w.s; if (d > 7 || d < -14) continue; const o = (z * t.x - x * t.z - w.c) / TIDE.wide, e = d / (d > 0 ? TIDE.front : TIDE.back); y += w.h * k * Math.exp(-e * e - o * o); } return y; }
export function stepTide(sim, dt) {
  const t = sim.room.tide, p = sim.p; p.surf = Math.max(0, (p.surf || 0) - dt * 4); if (!t) return; const g0 = sim.ground(p.x, p.z), heat = clamp(sim.enemies.length / 5, 0, 1), want = TIDE.low + (TIDE.high - TIDE.low) * (sim.here?.type === 'boss' ? 1 : heat);
  for (const w of t.list) { w.s += TIDE.speed * dt; w.h += (want * step(TIDE.from, TIDE.from + 14, w.s) * step(TIDE.to, TIDE.to - 12, w.s) - w.h) * Math.min(1, dt * 1.5); }
  if (t.list[0]?.s > TIDE.to) t.list.shift(); if (t.list.length < TIDE.max && (!t.list.length || t.list.at(-1).s > TIDE.from + TIDE.gap)) t.list.push({ ...wave(t, TIDE.from), h: 0 });
  p.y = Math.max(p.ground ? -9 : 0, p.y + g0 - sim.ground(p.x, p.z)); if (p.ground) p.y = Math.max(p.y, sim.floorAt(p.x, p.z, Math.max(0, p.y))); // the ground moved under you, you did not
  for (const w of t.list) {
    const near = (x, z) => { const d = x * t.x + z * t.z - w.s, o = Math.abs(z * t.x - x * t.z - w.c); return d > -1.8 && d < 2.6 && o < TIDE.wide * 0.95; }; if (w.h < 0.5) continue;
    // On its face you go as fast as the wave does, and carve sideways.
    if (p.ground && p.y < 0.4 && p.dash <= 0 && near(p.x, p.z)) { const go = Math.hypot(p.vx, p.vz) > 2 ? (p.vx * t.x + p.vz * t.z) / Math.hypot(p.vx, p.vz) : 0; const d = p.x * t.x + p.z * t.z - w.s, k = go > 0.35 ? TIDE.carry - Math.max(0, p.vx * t.x + p.vz * t.z) / TIDE.speed * clamp((d - 0.2) / 1.6, 0, 1) : TIDE.push; if (go > 0.35) { if (p.surf <= 0) sim.emit('surf', { x: p.x, y: 0, z: p.z }); p.surf = 1; p.wave = w; } p.x += t.x * TIDE.speed * k * dt; p.z += t.z * TIDE.speed * k * dt; sim.pushOut(p, sim.body.r, p.y); }
    for (const e of sim.enemies) { if (!e.alive || e.state === 'arrive' || e.moves || !near(e.x, e.z)) continue; e.kx += t.x * TIDE.speed * 0.22 * 7 * dt; e.kz += t.z * TIDE.speed * 0.22 * 7 * dt; }
    if (p.surf > 0.6 && p.wave === w) for (const e of sim.enemies) if (e.alive && e.state !== 'arrive' && !w.hit.has(e) && Math.hypot(e.x - p.x, e.z - p.z) < e.d.r + sim.body.r + 0.35) { w.hit.add(e); e.kx += t.x * 14; e.kz += t.z * 14; sim.hurtEnemy(e, TIDE.ram, TIDE.poise, 'surf'); sim.emit('ram', { x: e.x, y: 0.6, z: e.z }); }
  }
}
// The current: enemies are dragged along it, and enemy shots that cross it fizzle out.
export function stepWake(sim, dt, wdt) {
  const p = sim.p, L = sim.wakes, power = sim.m.wake; if (p.dash > 0) { p.wakeT = (p.wakeT || 0) - dt; if (p.wakeT <= 0) { p.wakeT = WAKE.every; L.push({ x: p.x, z: p.z, y: p.y, dx: p.dashX, dz: p.dashZ, t: WAKE.life }); } } for (const w of L) w.t -= dt; while (L.length && L[0].t <= 0) L.shift(); if (!L.length) return;
  const at = (x, z, r) => { let b = null, k = 0; for (const w of L) { const v = (1 - Math.hypot(w.x - x, w.z - z) / r) * w.t / WAKE.life; if (v > k) { k = v; b = w; } } return b && [b, Math.min(1, k * 1.8)]; };
  for (const e of sim.enemies) { if (!e.alive || e.state === 'arrive') continue; const q = at(e.x, e.z, WAKE.r * Math.sqrt(power) + e.d.r); if (!q) continue; const k = WAKE.pull * power * q[1] * (e.moves ? 0.1 : Math.min(1, 0.5 / e.d.r)) * 7 * wdt; e.kx += q[0].dx * k; e.kz += q[0].dz * k; }
  for (const s of sim.shots) { if (s.mine) continue; const q = at(s.x, s.z, WAKE.r); if (!q || Math.abs(s.y - q[0].y) > 2) continue; s.sip = (s.sip || 0) + dt * q[1]; const k = Math.exp(-6 * dt * q[1]); s.vx *= k; s.vz *= k; if (s.sip > WAKE.sip * 0.5) { if (sim.m.undertow) { let g = null, b = 18; for (const e of sim.enemies) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (e.alive && e.state !== 'arrive' && d < b) { b = d; g = e; } } const x = g ? g.x - s.x : q[0].dx, y = g ? g.y + (g.up || 0) + g.d.h * 0.5 - s.y : 0, z = g ? g.z - s.z : q[0].dz, l = Math.hypot(x, y, z) || 1; Object.assign(s, { mine: true, vx: x / l * 26, vy: y / l * 26, vz: z / l * 26, damage: 14 * sim.damageMul(), poise: 14, r: 0.28, hit: new Set(), life: 1.4, pierce: false, hang: 0, drag: 0 }); sim.emit('tow', { x: s.x, y: s.y, z: s.z }); continue; } s.life = 0; sim.emit('sip', { x: s.x, y: s.y, z: s.z }); } }
}
