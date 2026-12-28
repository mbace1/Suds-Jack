// carry.js — v204: what a CARRY room asks you to bring somewhere (the owner's 50-room plan, 24 Dec).
//
//   goal  { "type": "carry", "what": "stray", "need": 8 }
//   loads [{ "x", "z", "t"? }]        lost beads, each out from `t`: touch one and it follows in a tail behind you. A body
//                                     that touches the tail knocks the last one loose, and so does a hit on you: it stays
//                                     where it fell and is never lost for good
//   pads  [{ "x", "z", "r" }]         home. Walk onto it and the whole tail goes in, one after another, each worth more
//                                     than the one before it
//
//   goal  { "type": "carry", "what": "block" }
//   loads [{ "x", "z", "r"? }]        one heavy block: lean on it and it goes, let go and it glides (THE FOAM's slick floor;
//                                     anywhere else it drags). It stops bullets, yours too, and flattens what it hits at speed
//   pads  [{ "x", "z", "r" }, …]      the lit one is where it goes next; through the last is the clear
//
// On the room's clock, no dice. The sim keeps w.ch.carry = { what, loads, pads, pad (the lit one), tail }.
import { TUNING } from '../tuning.js?v=204';

const T = TUNING, C = T.campaign.carry;

export function create(L, turn) {
  const sw = (p) => ({ ...p, x: turn ? p.z : p.x, z: turn ? p.x : p.z });
  return { what: L.goal.what ?? 'stray', pad: 0, tail: [], cd: 0, in: 0, trip: 0,
    pads: (L.pads ?? []).map((p) => ({ r: C.pad, ...sw(p) })),
    loads: (L.loads ?? []).map((q, i) => ({ i, t: 0, r: L.goal.what === 'block' ? C.block.r : C.stray.r, vx: 0, vz: 0, state: 'lost', grace: 0, spin: 0, ...sw(q) })) };
}
export const need = (L) => (L.goal.what === 'block' ? (L.pads ?? []).length : L.goal.need ?? (L.loads ?? []).length);

const clamp = (w, q) => {
  const mx = w.hx - q.r, mz = w.hz - q.r; let hit = false;
  if (Math.abs(q.x) > mx) { q.x = Math.sign(q.x) * mx; q.vx *= -C.block.bounce; hit = true; }
  if (Math.abs(q.z) > mz) { q.z = Math.sign(q.z) * mz; q.vz *= -C.block.bounce; hit = true; }
  return hit;
};

// `home(q, nth)` counts one in (sim/challenge.js pays it)
export function step(w, Y, t, dt, api, home) {
  if (Y.what === 'block') block(w, Y, dt, api, home); else strays(w, Y, t, dt, home);
}

function strays(w, Y, t, dt, home) {
  const h = w.hero, S = C.stray;
  if (Y.cd > 0) Y.cd -= dt;
  const drop = (why) => { const q = Y.tail.pop(); if (!q) return; q.state = 'lost'; q.grace = S.grace; Y.cd = S.shield; w.events.push({ type: 'strayLost', x: q.x, z: q.z, why }); };
  for (const q of Y.loads) {
    if (q.grace > 0) q.grace -= dt;
    if (q.state === 'lost' && t >= q.t && !q.seen) { q.seen = true; w.events.push({ type: 'stray', x: q.x, z: q.z }); }
    if (q.state === 'lost' && q.seen && q.grace <= 0 && h?.alive && Math.hypot(h.x - q.x, h.z - q.z) < S.reach + T.hero.radius) {
      q.state = 'tail'; Y.tail.push(q); Y.cd = Math.max(Y.cd, 0.3); w.events.push({ type: 'strayTaken', x: q.x, z: q.z, n: Y.tail.length });
    }
  }
  // the tail: each keeps `gap` behind the one before it, on the path you took
  let ax = h.x, az = h.z, gap = S.gap + T.hero.radius * 0.5;
  for (const q of Y.tail) {
    const dx = q.x - ax, dz = q.z - az, d = Math.hypot(dx, dz) || 1e-6;
    if (d > gap) { const k = Math.min(1, S.follow * dt), nx = ax + (dx / d) * gap, nz = az + (dz / d) * gap; q.x += (nx - q.x) * k; q.z += (nz - q.z) * k; }
    ax = q.x; az = q.z; gap = S.gap;
  }
  // a hit on you, or a body on the tail, shakes the last one off
  if ((w.hits || 0) > (Y.hits ?? 0)) drop('hit');
  Y.hits = w.hits || 0;
  if (Y.cd <= 0 && Y.tail.length) for (const g of w.gels) {
    if (!g.alive || g.state !== 'active') continue;
    if (Y.tail.some((q) => Math.hypot(g.x - q.x, g.z - q.z) < g.r + q.r)) { drop('body'); break; }
  }
  // home: one after another while you stand on it
  const P = Y.pads[Y.pad];
  Y.in = Math.max(0, Y.in - dt);
  const on = P && h?.alive && Math.hypot(h.x - P.x, h.z - P.z) < P.r;
  if (!on) Y.trip = 0;
  else if (Y.in <= 0 && Y.tail.length) { const q = Y.tail.shift(); q.state = 'home'; q.x = P.x; q.z = P.z; Y.in = S.every; Y.trip++; home(q, Y.trip); }
}

function block(w, Y, dt, api, home) {
  const q = Y.loads[0], h = w.hero, B = C.block, R = q.r + T.hero.radius;
  if (!q) return;
  // you lean on it: it takes your speed the way you push, up to `max`; you never walk into it
  if (h?.alive) {
    const dx = q.x - h.x, dz = q.z - h.z, d = Math.hypot(dx, dz) || 1e-6;
    if (d < R) {
      const nx = dx / d, nz = dz / d, vn = q.vx * nx + q.vz * nz, want = B.max;
      if (vn < want) { const k = Math.min(want - vn, B.push * dt); q.vx += nx * k; q.vz += nz * k; }
      h.x -= nx * (R - d); h.z -= nz * (R - d);
      if (!q.pushed) w.events.push({ type: 'blockPush', x: q.x, z: q.z });
      q.pushed = 0.15;
    }
  }
  q.pushed = Math.max(0, (q.pushed || 0) - dt);
  // near a wall it is pressed back in, so there is always room to get behind it
  const wx = w.hx - q.r - B.off, wz = w.hz - q.r - B.off;
  if (Math.abs(q.x) > wx) q.vx -= Math.sign(q.x) * B.back * dt;
  if (Math.abs(q.z) > wz) q.vz -= Math.sign(q.z) * B.back * dt;
  const drag = Math.exp(-(w.rule?.kind === 'slip' ? B.glide : B.rough) * dt); q.vx *= drag; q.vz *= drag;
  let v = Math.hypot(q.vx, q.vz); if (v < 0.05) q.vx = q.vz = v = 0;
  q.x += q.vx * dt; q.z += q.vz * dt;
  if (clamp(w, q) && v > 2) w.events.push({ type: 'blockHit', x: q.x, z: q.z, v });
  // what it meets: a small body in its way at speed is flattened, the rest is shoved aside
  for (const g of w.gels.slice()) {
    if (!g.alive || g.state !== 'active') continue;
    const dx = g.x - q.x, dz = g.z - q.z, d = Math.hypot(dx, dz) || 1e-6, m = q.r + g.r;
    if (d >= m) continue;
    const nx = dx / d, nz = dz / d, into = q.vx * nx + q.vz * nz;
    if (into > B.crush && !g.isBoss && !(g.size >= 3)) { g.crushed = true; w.events.push({ type: 'blockHit', x: g.x, z: g.z, v: into }); api.kill(w, g, 'block'); continue; }
    g.x += nx * (m - d); g.z += nz * (m - d);
  }
  for (const b of w.bullets) if (!b.dead && Math.hypot(b.x - q.x, b.z - q.z) < q.r) b.dead = true;
  const P = Y.pads[Y.pad];
  if (P && Math.hypot(q.x - P.x, q.z - P.z) < P.r) { Y.pad++; home(P, Y.pad); }
}
