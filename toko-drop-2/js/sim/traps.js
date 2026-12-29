// traps.js — v202: the floor's own pieces in a LURE room (the owner's 50-room plan, 24 Dec): they kill what is led onto
// them, and only what they kill counts.
//
//   goal  { "type": "lure", "need": 24 }      this many taken by the floor is the clear
//   floor [{ "kind": "drain", "x", "z", "r" }                 turns all the time: it draws bodies in from `reach` × r and
//                                             swallows them, and every bullet over it, yours too. It draws you to its lip, never hurts
//          { "kind": "vent", "x", "z", "r", "beats": [s, …] }]  a grate: amber for `warn` s, then steam for `blow` s, that
//                                             takes every body on it and hurts you
//
// On the room's clock, no dice. A body it takes is a kill like any other, marked `g.floored` (sim/challenge.js counts it).
import { TUNING } from '../tuning.js?v=205';

const T = TUNING, F = T.campaign.floorTraps;

export const create = (L, turn) => (L.floor ?? []).map((q, i) => ({ i, kind: q.kind, x: turn ? q.z : q.x, z: turn ? q.x : q.z, r: q.r, beats: q.beats ?? [], bi: 0, phase: 'rest', u: 0, left: Infinity }));

const takeIn = (w, g, api) => { g.floored = true; api.kill(w, g, 'floor'); };

export function step(w, list, t, dt, api) {
  const h = w.hero;
  for (const q of list) {
    if (q.kind === 'drain') {
      const D = F.drain, R = q.r * D.reach;
      const draw = (o, k) => {
        const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz);
        if (d > R || d < 1e-6) return d;
        const v = D.pull * k * (1 - d / R) + (d < q.r ? D.pull * k : 0), s = Math.min(v * dt, d), c = D.swirl;   // it goes round as it goes in
        o.x += ((dx - dz * c) / d) * s; o.z += ((dz + dx * c) / d) * s;
        return d;
      };
      for (const g of w.gels.slice()) if (g.alive && g.state === 'active' && !g.isBoss && draw(g, g.size >= 3 ? 0.5 : 1) < q.r * D.mouth) takeIn(w, g, api);
      // it draws you to its lip and no further: nobody stands in the hole and lets them come (you are thrown back out)
      if (h?.alive) {
        const lip = q.r * D.mouth + T.hero.radius, d = Math.hypot(h.x - q.x, h.z - q.z);
        if (d < lip) { const k = Math.min(lip - d, D.out * dt), nx = d > 1e-3 ? (h.x - q.x) / d : 0, nz = d > 1e-3 ? (h.z - q.z) / d : 1; h.x += nx * k; h.z += nz * k; } else draw(h, D.hero);
      }
      for (const b of w.bullets) if (!b.dead && Math.hypot(b.x - q.x, b.z - q.z) < q.r * D.mouth) b.dead = true;
    } else {
      const V = F.vent;
      while (q.bi < q.beats.length && t >= q.beats[q.bi] + V.blow) q.bi++;
      const at = q.beats[q.bi] ?? Infinity, was = q.phase;
      q.left = at - t;
      q.phase = t >= at ? 'blow' : t >= at - V.warn ? 'warn' : 'rest';
      q.u = q.phase === 'blow' ? (t - at) / V.blow : q.phase === 'warn' ? 1 - (at - t) / V.warn : 0;
      if (q.phase !== was && q.phase !== 'rest') w.events.push({ type: q.phase === 'warn' ? 'ventWarn' : 'ventBlow', x: q.x, z: q.z, r: q.r });
      if (q.phase === 'blow') {
        for (const g of w.gels.slice()) if (g.alive && g.state === 'active' && !g.isBoss && Math.hypot(g.x - q.x, g.z - q.z) < q.r + g.r * 0.3) takeIn(w, g, api);
        if (h?.alive && Math.hypot(h.x - q.x, h.z - q.z) < q.r) api.hurt(w, 'steam');
      }
    }
  }
}
