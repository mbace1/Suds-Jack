// shapes.js — v197: an arcade wave has a SHAPE, and comes from somewhere (owner, 22 Dec: "Enemy waves and designs aren't
// all working"; 23 Dec: "A", more small bodies in clear shapes first).
//
// Measured with scripts/probe.mjs, 82% of all waves landed their first body on the right, and the floor held two bodies
// or fewer for 60% of the time: a wave was a few bodies, spread evenly, from nowhere in particular. Now:
//   the TURN   every wave's ring is turned, so it opens on another side than the last one did
//   FLOOD      one small kind pours in along one whole wall, and then it is quiet
//   PINCER     two packs, on opposite walls, at once
//   LINE       the wave's shooters all of one kind, ranked along one wall behind a few small ones
// World 1 teaches them one at a time (`first`); past it a wave in `waves` draws one, never the last one again. A wave
// with a goal of its own (sim/challenge.js) or a floor that moves keeps its own idea. What a shape brings is paid for
// with the end of the wave's ordinary mob (`keep` of it stays), and at most `kinds` kinds are on the floor.
// On dice of its own, so the waves draw as they did. ARCADE, HARDCADE and TODAY alone: 1.x's oracle has no worlds.
import { TUNING } from '../../tuning.js?v=198';

const W = TUNING.waves, TAU = Math.PI * 2;

// the shape of wave `n` (1…8) of `world`: 'flood' | 'pincer' | 'line' | null
export function shapeFor(world, n, last, rng) {
  const S = W.shapes, all = Object.keys(S.of), u = rng.next();
  if (!S.on) return null;
  if (world === 1) return S.first[n] ?? null;
  if (!S.waves.includes(n)) return null;
  const from = all.filter((k) => k !== last);
  return from[Math.floor(u * from.length)];
}

// a point `u` (0…1) along wall `side` (0 right, 1 near, 2 left, 3 far) of the floor `f`, `inset` m in from it. `f` is
// worlds.spawnFrame as the body lands: on a floor wider than the screen, the part of it round the hero
export function wallAt(f, side, u, inset) {
  const x = f.hx - inset, z = f.hz - inset, t = u * 2 - 1;
  return side === 0 ? [f.cx + x, f.cz + z * t] : side === 1 ? [f.cx + x * t, f.cz + z] : side === 2 ? [f.cx - x, f.cz + z * t] : [f.cx + x * t, f.cz - z];
}

// turn the ring, and give the wave its shape. `d` the director, laid out and sized; `rng` the shapes' own
export function apply(w, d, rng, plain) {
  const S = W.shapes; d.shape = null; if (!S.on || d.kind === 'boss') return;
  // the turn: never less than `turn[0]` of the way round from where the last one opened
  const step = (S.turn[0] + rng.next() * (S.turn[1] - S.turn[0])) * TAU;
  d.turn = ((d.turn ?? rng.next() * TAU) + step) % TAU;
  for (const s of d.queue) if (!s.boss && !s.shooter) s.angle += d.turn;
  const n = d.wave - (w.world - 1) * W.rhythm.bossEvery, shape = shapeFor(w.world, n, d.lastShape, rng), pick = (a) => a[Math.floor(rng.next() * a.length)];
  d.shape = plain ? shape : null; if (!d.shape) return;
  d.lastShape = shape;
  const Z = S.of[shape], press = d.plan.press, room = d.plan.liveCap && w.world ? TUNING.worlds.list[w.world - 1]?.room ?? 1 : 1;
  const ease = S.ease[w.world] ?? 1, count = Math.max(4, Math.round(Math.min(Z.n.max, Z.n.base + press * Z.n.per) * room * ease)), kind = pick(Z.kinds);
  const side = (d.lastSide = d.lastSide == null ? Math.floor(rng.next() * 4) : (d.lastSide + 1 + Math.floor(rng.next() * 3)) % 4);
  const like = d.queue.find((s) => !s.boss) ?? { speedMult: 1, intervalMult: 1 }, add = [];
  const small = (delay, wall, u, inset) => add.push({ kind, delay, angle: 0, ox: 0, oz: 0, at: [wall, u, inset], shooter: false, boss: false, front: null,
    speedMult: like.speedMult, intervalMult: like.intervalMult, variant: 'normal', affix: null, size: 1, shape });
  if (shape === 'flood') {
    // along the wall in the golden step, so it fills everywhere at once and never in a visible order
    const u0 = rng.next(); for (let i = 0; i < count; i++) small(Z.at + (i / count) * Z.over, side, 0.04 + 0.92 * ((u0 + i * 0.618034) % 1), 1 + (i % 2) * 0.9);
  } else if (shape === 'pincer') {
    const half = Math.ceil(count / 2); for (let i = 0; i < half; i++) for (const o of [0, 2]) small(Z.at + (i / half) * Z.over, (side + o) % 4, 0.5 + ((i + 0.5) / half - 0.5) * Z.wide, 1 + (i % 2) * 1.1);
  } else {
    const guns = d.queue.filter((s) => s.shooter), G = Z.guns, want = Math.round(Math.min(G.max, G.base + Math.floor(press / G.per)) * ease), type = pick(G.kinds.filter((k) => (W.pool.find(([p]) => p === k)?.[1] ?? 0) <= d.wave));
    d.queue = d.queue.filter((s) => !s.shooter || s.size === 5);   // (a giant stays, and its escort with it)
    for (let i = 0; i < want; i++) add.push({ ...(guns[0] ?? like), kind: type, delay: Z.at + i * G.gap, angle: 0, ox: 0, oz: 0, at: [side, (i + 0.5) / want, G.inset], shooter: true, boss: false, front: null, variant: 'normal', affix: null, size: 2, shape });
    for (let i = 0; i < count; i++) small(Z.at + Z.after + (i / count) * Z.over, side, (i + 0.5) / count, 3.2);
  }
  // the bill: the end of the ordinary mob makes room, and no more than `kinds` kinds stand
  const plainMob = (s) => s.front != null && !s.shooter && !s.boss && s.size !== 5 && !s.moon && !s.pair && s.hp == null;
  const mob = d.queue.filter(plainMob), drop = new Set(mob.slice(Math.ceil(mob.length * S.keep)));
  d.queue = d.queue.filter((s) => !drop.has(s));
  const seen = new Set(add.map((s) => s.kind)), own = TUNING.worlds.list[w.world - 1]?.species?.[0]?.[0];
  for (const s of d.queue) if (s.size === 5 || s.pair || s.moon || s.kind === own) seen.add(s.kind);
  for (const s of d.queue) { if (seen.has(s.kind)) continue; if (seen.size < S.kinds || !plainMob(s)) seen.add(s.kind); else { s.kind = kind; } }
  // in with the rest in the order they are due (the pump looks only at the head)
  add.sort((a, b) => a.delay - b.delay);
  const out = []; let i = 0; for (const s of d.queue) { while (i < add.length && add[i].delay <= s.delay && !s.moon && s.pair?.end !== 1) out.push(add[i++]); out.push(s); }
  d.queue = out.concat(add.slice(i));
  d.liveCap += count; d.childCap += count;
}
