// nests.js — v202: what a DEMOLISH room asks you to break (the owner's 50-room plan, 24 Dec): bodies that never move and
// pour out others until they are broken. Shoot the source, not the flood.
//
//   goal  { "type": "demolish" }              every nest broken is the clear; the clock running out is the fail
//   nests [{ "x", "z", "hp", "kind"?, "size"?,  its body: a species' own flesh, standing still (default TUNING … nest)
//            "wake",                          s into the room it starts; asleep it can still be shot
//            "pours": ["splitta", …], "n"?,   what comes out, in turn, `n` a pour
//            "every", "lot"?,                 s between pours; it is empty after `lot` bodies
//            "door"? }]                       { "open", "shut", "first"?, "jam"? } s: an iron shutter. Shut, nothing goes in
//                                             or out; under a third of its hp it beats quicker; `jam`: it sticks open at half
//
// A nest is a gel like any other to a shot, a dash and the crowd (sim/world.js), flagged `g.nest`: its species' own
// behaviour never runs. Its clocks are the room's; its dice the run's. No DOM, no wall clock.
import { TUNING } from '../tuning.js?v=202';

const N = TUNING.campaign.nest, kindOf = (t) => TUNING.campaign.kinds[t] ?? t;

export function create(L, turn) {
  return (L.nests ?? []).map((q, i) => ({ i, x: turn ? q.z : q.x, z: turn ? q.x : q.z, hp: q.hp, kind: kindOf(q.kind ?? N.kind), size: q.size ?? N.size, wake: q.wake ?? 0,
    pours: q.pours.map(kindOf), n: q.n ?? 1, every: q.every, lot: q.lot ?? N.lot, door: q.door ?? null, c: 0, k: 0, out: 0, awake: false, shut: !!q.door, lid: q.door ? 1 : 0, d: 0, body: null, broken: false }));
}

export function step(w, list, dt, api) {
  let poured = 0;
  for (const g of w.gels) if (g.alive && g.fromNest) poured++;
  for (const q of list) {
    if (q.broken) continue;
    if (!q.body) {
      const g = q.body = api.spawn(w, q.kind, q.x, q.z, { hp: q.hp, size: q.size });
      g.anchored = true; g.nest = q;
      q.x = g.x; q.z = g.z;
    }
    const g = q.body;
    g.x = q.x; g.z = q.z; g.kx = g.kz = 0;
    if (!q.awake && w.ch.t >= q.wake - 1e-9) { q.awake = true; q.d = 0; q.c = q.every - (q.door ? 0 : N.tell); w.events.push({ type: 'chStep', what: 'nestWake', x: q.x, z: q.z, n: w.ch.n, of: w.ch.of }); }
    // the shutter's beat
    if (q.door) {
      const low = g.hp < g.maxHp / 3, jam = q.door.jam && g.hp <= g.maxHp / 2, D = q.door, open = D.open * (low ? N.low.open : 1), shut = D.shut * (low ? N.low.shut : 1);
      const was = q.shut;
      if (jam) q.shut = false;
      else if (!q.awake) q.shut = true;
      else if ((q.d += dt) >= (!q.shut ? open : q.k ? shut : D.first ?? 0)) { q.shut = !q.shut; q.d = 0; }
      if (was !== q.shut) { w.events.push({ type: 'nestDoor', x: q.x, z: q.z, shut: q.shut }); if (!q.shut) { q.k++; q.c = q.every - N.tell; } }
      q.lid += Math.sign((q.shut ? 1 : 0) - q.lid) * Math.min(Math.abs((q.shut ? 1 : 0) - q.lid), dt / N.lid);
    }
    g.shield = q.shut;
    // the pour: it swells for `tell` s, then out they come, on the side you are
    if (!q.awake || q.shut || q.out >= q.lot) { q.c = Math.min(q.c, q.every - N.tell); continue; }
    if (poured >= N.cap && q.c >= q.every - N.tell) continue;   // the floor is full of them: it waits
    const before = q.c; q.c += dt;
    if (before < q.every - N.tell && q.c >= q.every - N.tell) g.sqV += N.swell;
    if (q.c >= q.every) {
      q.c = 0;
      const h = w.hero, a = Math.atan2(h.z - q.z, h.x - q.x);
      for (let i = 0; i < q.n && q.out < q.lot; i++) {
        const b = a + (i - (q.n - 1) / 2) * N.fan + w.rng.range(-0.25, 0.25), kind = q.pours[q.out % q.pours.length];
        const c = api.spawn(w, kind, q.x + Math.cos(b) * (g.r + 0.5), q.z + Math.sin(b) * (g.r + 0.5), { child: true, ...(w.ch.esc !== 1 ? { speedMult: w.ch.esc } : {}) });
        c.fromNest = true; c.kx = Math.cos(b) * N.throw; c.kz = Math.sin(b) * N.throw; api.clamp(w, c);
        q.out++; poured++;
      }
      g.sqV -= N.swell;
      w.events.push({ type: 'nestPour', x: q.x + Math.cos(a) * g.r, z: q.z + Math.sin(a) * g.r, dx: Math.cos(a), dz: Math.sin(a), kind: q.kind });
    }
  }
}
