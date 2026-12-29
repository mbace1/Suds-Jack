// two/foes.js — how the larger things behave. sim.js owns the world and its rules;
// this file only decides where a body goes next and what hurting it does.
import * as M from './exact.js';
import { V3, UP, sub, len, dot, norm, cross, mad, clamp, dist, turnTo, facing } from './vec.js';
import { T, DISC } from './tune.js';
import { rise, palmStep } from './giant.js';

const flat = v => norm(V3(v.x, 0, v.z)), radius = p => M.hypot(p.x, p.z);

/** An omen has run out: put the thing itself in the world. False when there is no room for it yet. */
export function arrive(s, o) {
  if (o.kind === 'skull') { s.skullAt({ ...o.p }, o.v && { ...o.v }); return true; }
  if (o.kind === 'dread') { const i = s.slot('dread'); if (i < 0) return false; const b = s.skullAt({ ...o.p }, o.v && { ...o.v }, false, 'dread'); if (!b) { s.slots[i].busy = false; return false; } Object.assign(b, { slot: i, r: T.dread.r, lost: 0, line: null }); return true; }
  if (o.kind === 'giant') { if (s.slots.filter(q => q.kind === 'palm' && !q.busy).length < 2) return false; return rise(s); }
  if (o.kind === 'worm') { s.worms.push(worm(s, o.p)); return true; }
  const slot = s.slot(o.kind); if (slot < 0) return false;
  const K = T[o.kind], face = flat(sub(s.eye, o.p)), b = { id: ++s.id, kind: o.kind, slot, p: V3(o.p.x, 0, o.p.z), m: facing(face), s: K.scale, r: s.kinds[o.kind].r * K.scale, face, hot: 0, stun: 0, born: 0, lost: 0, line: null, hole: null, held: false, flare: 0 };
  if (o.kind === 'spider') { Object.assign(b, { hp: K.hp, state: 'walk', clock: 2.4, vy: 0, v: V3(), belly: 0, r: K.r, side: s.id % 2 ? 1 : -1 }); b.p.y = 0.8; s.spiders.push(b); s.emit('scuttle', { p: { ...b.p } }); }
  else { Object.assign(b, o.kind === 'brute' ? { state: 'stalk', clock: 1.9 } : { state: 'stand', clock: K.first, brood: 0, puff: 0 }); s.bigs.push(b); s.emit('rise', { p: { ...b.p }, kind: b.kind }); }
  return true;
}

function worm(s, p) {
  const W = T.worm, out = flat(p), side = norm(cross(UP, out)), w = { id: ++s.id, whole: true, state: 'circle', clock: W.rest * 0.55, gape: 0, spin: 1, dir: mad(mad(V3(), side, 0.8), UP, 0.6), links: [], t: 0 }; w.root = w.id;
  for (let i = 0; i < W.links; i++) w.links.push(link(s, w, i ? 'link' : 'maw', V3(p.x - side.x * i * W.gap * 0.8, -7 - i * W.gap * 0.6, p.z - side.z * i * W.gap * 0.8)));
  s.emit('worm', { p: { ...p } }); return w;
}
const link = (s, w, kind, p) => ({ id: ++s.id, kind, p, m: facing(w.dir), s: kind === 'maw' ? T.worm.maw : T.worm.link, r: kind === 'maw' ? 0.95 : 0.88, hp: kind === 'maw' ? T.worm.hpMaw : T.worm.hpLink, hot: 0, w });

export const FOES = {
  // ------------------------------------------------------------ brute and squid: the ones you fly through
  bigs(s, dt) {
    const e = s.eye;
    for (const b of s.bigs) {
      b.born += dt; b.hot = Math.max(0, b.hot - dt * 3); if (b.hole && !b.held) heal(s, b, dt); if (b.held) continue; if (b.kind === 'palm') { if (b.stun > 0) b.stun -= dt; palmStep(s, b, dt); continue; }
      let sway = 0; if (b.stun > 0) { b.stun -= dt; sway = M.sin(b.born * 22) * 0.05 * clamp(b.stun, 0, 1); }
      (b.kind === 'brute' ? brute : squid)(s, b, dt, e, sway);
      for (const o of s.bigs) if (o !== b && o.kind !== 'palm') { const x = b.p.x - o.p.x, z = b.p.z - o.p.z, L = M.hypot(x, z) || 1, room = (b.kind === 'brute' ? 2.6 : 1.5) + (o.kind === 'brute' ? 2.6 : 1.5); if (L < room) { const k = (room - L) * Math.min(1, dt * 3) / L; b.p.x += x * k; b.p.z += z * k; } }
    }
  },

  // ------------------------------------------------------------ spider: the thief
  spiders(s, dt) {
    const K = T.spider, e = s.eye;
    for (const b of s.spiders) {
      b.born += dt; b.hot = Math.max(0, b.hot - dt * 4); b.clock -= dt; const to = sub(e, b.p), L = M.hypot(to.x, to.z), dir = flat(to);
      if (b.state === 'down') { b.vy -= 22 * dt; b.p.y += b.vy * dt; if (b.p.y < 0.8) { b.p.y = 0.8; b.vy = 0; } const f = clamp(b.clock / 0.5, 0, 1); b.m = facing(b.face, Math.PI * f + M.sin(b.born * 18) * 0.12 * f); if (b.clock <= 0) { b.state = 'walk'; b.clock = 1.4; } continue; }
      if (b.state === 'leap') { b.vy -= 24 * dt; b.p = mad(b.p, b.v, dt); b.p.y += b.vy * dt; if (b.p.y < 0.8) { b.p.y = 0.8; b.state = 'walk'; b.clock = 3.4; s.emit('thump', { p: { ...b.p } }); } b.m = facing(mad(b.face, UP, b.vy * 0.05)); hold(b, 1.2); continue; }
      // loose gems first; with none to eat, it circles you and jumps
      let meal = null, near = 30; for (const g of s.gems) if (!g.fly && g.t > 0.6) { const d = M.hypot(g.p.x - b.p.x, g.p.z - b.p.z); if (d < near) { near = d; meal = g; } }
      let go; if (meal) { go = flat(sub(meal.p, b.p)); if (near < 1.3) { meal.gone = true; b.belly++; s.gems = s.gems.filter(g => g !== meal); s.emit('eat', { p: { ...b.p }, n: b.belly }); } }
      else { const side = V3(-dir.z * b.side, 0, dir.x * b.side); go = norm(mad(side, dir, L > 8 ? 1 : L < 5.5 ? -0.8 : 0)); }
      const crouch = b.state === 'crouch'; if (!crouch) { b.p = mad(b.p, go, K.speed * (0.75 + 0.35 * M.sin(b.born * 5 + b.id)) * (b.born < 0.5 ? 0.3 : 1) * dt); if (b.clock <= 0 && !meal && L < 10) { b.state = 'crouch'; b.clock = 0.55; s.emit('hiss', { p: { ...b.p } }); } }
      else if (b.clock <= 0) { b.state = 'leap'; const air = 0.72; b.v = mad(V3(), dir, clamp(L + 1.5, 4, 13) / air); b.vy = 24 * air / 2; s.emit('leap', { p: { ...b.p } }); }
      hold(b, 1.2); if (radius(b.p) > DISC - 1.3 && !meal) b.side = -b.side * (Math.abs(b.flip || 0) < b.born - 0.8 ? (b.flip = b.born, 1) : -1);
      b.face = turnTo(b.face, crouch || !meal ? dir : go, dt * 7); b.p.y = 0.8 + s.disc.top(b.p.x, b.p.z) + Math.abs(M.sin(b.born * 15)) * 0.07 * (crouch ? 0 : 1) - (crouch ? 0.22 : 0); b.m = facing(b.face, M.sin(b.born * 15) * 0.05);
    }
  },
  hitSpider(s, b, o) {
    const h = s._ray(b, o.p, o.d, 2.6); if (h >= 0) o.p = mad(o.p, o.d, h); s.bite(b, o, 0.62);
    b.hp -= b.state === 'down' ? 2 : 1; if (b.hp > 0) return;
    b.dead = true; s.spiders = s.spiders.filter(x => x !== b); s.slots[b.slot].busy = false; s.stats.spiders++; s.gain(0.12 + 0.02 * b.belly); s._drop(b.p, b.belly + 1, o.d, 5); s.emit('squash', { p: { ...b.p }, d: o.d, n: b.belly });
  },

  // ------------------------------------------------------------ centipede: the one that turns the lights out
  worms(s, dt) {
    const W = T.worm, e = s.eye;
    for (const w of s.worms) {
      if (w.held) continue; w.t += dt; w.clock -= dt; const h = w.links[0], to = sub(e, h.p), L = len(to); let want, sp = W.speed * (1 + 0.25 * s.flow), turn = 2.1;
      if (w.state === 'circle') {
        const a = M.atan2(h.p.x, h.p.z) + 0.55 * w.spin, R = DISC + 3.6; want = sub(V3(M.sin(a) * R, 5.4 + M.sin(w.t * 0.9 + w.id) * 2, M.cos(a) * R), h.p);
        // one mouth at a time: the others wait their turn at the rim
        if (w.clock <= 0 && h.p.y > 2 && !s.worms.some(o => o !== w && o.state !== 'circle')) { w.state = 'open'; w.clock = 0.75; s.emit('roar', { p: { ...h.p }, w: w.id }); }
      } else if (w.state === 'open') { want = mad(to, UP, 1.5); sp *= 0.45; turn = 4.2; if (w.clock <= 0) { w.state = 'dive'; w.clock = 2.6; w.near = 99; s.emit('dive2', { p: { ...h.p } }); } }
      else { want = to; sp = W.dive * (1 + 0.15 * s.flow); w.near = Math.min(w.near, L); turn = L > 6 && w.near > 5 ? 1.7 : 0.35; if (w.clock <= 0 || (w.near < 5.5 && L > w.near + 4)) { w.state = 'circle'; w.clock = W.rest * (w.links.length > 5 ? 1 : 0.75); w.spin = -w.spin; } }
      w.gape += ((w.state === 'circle' ? 0 : 1) - w.gape) * Math.min(1, dt * 7);
      const over = radius(h.p) < DISC + 1.5; if (over && h.p.y < 1.9 && want.y < 0.4) want = V3(want.x, 0.6 + (1.9 - h.p.y) * 4, want.z);
      const was = w.dir; w.dir = turnTo(w.dir, norm(want), turn * dt); if (over && h.p.y < 1.25 && w.dir.y < 0) w.dir = norm(V3(w.dir.x, 0.1, w.dir.z));
      h.p = mad(h.p, w.dir, sp * dt); if (over && h.p.y < 1.15) h.p.y = 1.15; w.bank = (w.bank || 0) + (clamp(cross(was, w.dir).y / Math.max(dt, 1e-3) * 0.3, -0.7, 0.7) - (w.bank || 0)) * Math.min(1, dt * 4);
      h.m = facing(w.dir, w.bank); h.hot = Math.max(0, h.hot - dt * 5);
      for (let i = 1; i < w.links.length; i++) { const l = w.links[i], q = w.links[i - 1]; let d = sub(l.p, q.p); d = norm(d); l.p = mad(q.p, d, W.gap); if (radius(l.p) < DISC + 0.5 && l.p.y < 1 && l.p.y > -1.5) l.p.y = 1; l.m = facing(V3(-d.x, -d.y, -d.z), w.bank + M.sin(w.t * 5 - i * 0.8) * 0.16); l.hot = Math.max(0, l.hot - dt * 5); }
    }
  },
  hitLink(s, l, o) {
    l.hp--; l.hot = 1; s.emit('crack', { p: { ...o.p }, d: o.d, maw: l.kind === 'maw' }); if (l.hp > 0) return;
    const w = l.w, i = w.links.indexOf(l); if (i < 0) return; const rest = w.links.splice(i); rest.shift(); shed(s, l, o.d); s.gain(0.05);
    if (rest.length) {
      s.stats.cuts += i ? 1 : 0; const n = i ? { ...w, id: ++s.id, whole: false, state: 'circle', clock: T.worm.rest * 0.5, spin: -w.spin, links: rest, gape: 0 } : w; w.links = i ? w.links : rest; for (const q of rest) q.w = n;
      const h = rest[0]; n.dir = V3(h.m[6], h.m[7], h.m[8]); h.kind = 'maw'; h.s = T.worm.maw; h.r = 0.95; h.hp = T.worm.hpMaw * 0.6; if (i) { s.worms.push(n); s.emit('cut', { p: { ...l.p }, n: s.worms.length }); }
      if (rest.length < T.worm.short) perish(s, n, o.d);
    }
    if (w.links.length < T.worm.short && s.worms.includes(w)) perish(s, w, o.d); else FOES.gone(s, w, l.p);
  },
  /** The last piece of a centipede is dead, by whatever road. */
  gone(s, w, p) { if (s.worms.some(o => o.root === w.root)) return false; if (w.counted) return true; w.counted = true; s.stats.worms++; s.gain(0.35); s.emit('slain', { p: { ...p } }); return true; },
};

function shed(s, l, d) { l.dead = true; s.stats.links++; s._drop(over(l.p), 1, d, 4); s.emit('link', { p: { ...l.p }, d, maw: l.kind === 'maw' }); }
/** Too short to live: the rest of it comes apart at once. */
function perish(s, w, d) { s.worms = s.worms.filter(o => o !== w); const p = w.links[0]?.p || V3(); for (const l of w.links) shed(s, l, d); w.links = []; FOES.gone(s, w, p); }
/** A gem from something past the rim still has to land on the disc. */
function over(p) { const r = radius(p), m = DISC - 2; return r > m ? V3(p.x * m / r, clamp(p.y, 1, 8), p.z * m / r) : V3(p.x, clamp(p.y, 1, 8), p.z); }
function hold(b, edge) { const r = radius(b.p), m = DISC - edge; if (r > m) { b.p.x *= m / r; b.p.z *= m / r; } }

function brute(s, b, dt, e, sway) {
  const K = T.brute, to = sub(e, b.p), L = M.hypot(to.x, to.z), dir = flat(to); b.flare += ((b.state === 'wind' ? 1 : b.state === 'charge' ? 0.8 : 0) - b.flare) * Math.min(1, dt * 7);
  if (b.stun <= 0) {
    b.clock -= dt * (s.p.still > 1 ? 2.2 : 1); const pace = (1 + 0.35 * s.flow + (b.angry ? 0.25 : 0)) * (s.p.still > 1.5 ? 1.4 : 1), crowd = s.bigs.some(o => o !== b && o.kind === 'brute' && o.state !== 'stalk');
    if (b.state === 'stalk') { const go = L > 5.5 ? K.speed * pace * (L > 14 ? 2.6 : 1) : L < 4 ? -1.6 : 0.3; b.p = mad(b.p, dir, go * dt); if (b.clock <= 0 && L < 13 && !crowd) { b.state = 'wind'; b.clock = s.stats.brutes ? 0.75 : 0.95; s.emit('wind', { p: { ...b.p } }); } }
    else if (b.state === 'wind') { b.p = mad(b.p, dir, -1.4 * dt); if (b.clock <= 0) { b.state = 'charge'; b.clock = 0.85; b.go = dir; s.emit('charge', { p: { ...b.p } }); } }
    else { b.p = mad(b.p, b.go, K.charge * pace * dt); if (b.clock <= 0 || radius(b.p) > DISC - 2.2) { b.state = 'stalk'; b.clock = (b.angry ? 1.5 : 2.6) - s.flow; } }
  }
  const r = radius(b.p), max = Math.max(DISC - 2, DISC + 5 - b.born * 4); if (r > max) { b.p.x *= max / r; b.p.z *= max / r; }
  b.p.y = 3.05 + M.sin(b.born * 1.6) * 0.14 + clamp(1 - b.born, 0, 1) * -5;
  // it turns to face you, but slower than you can run round it; once it is open the hole stays yours to line up with
  const k = b.state === 'charge' ? 0.5 : b.stun > 0 ? 0.6 : 2.6; b.face = norm(mad(b.face, sub(dir, b.face), Math.min(1, dt * k)));
  const lean = b.state === 'wind' ? 0.2 : b.state === 'charge' ? -0.28 : 0; b.m = facing(V3(b.face.x, lean, b.face.z), M.sin(b.born * 1.1) * 0.05 + sway);
}

/** It stands, turns, and breathes out skulls. An open one cannot breathe: the hole goes through its throat. */
function squid(s, b, dt, e, sway) {
  const K = T.squid, up = clamp(b.born / 1.3, 0, 1); b.flare += ((b.brood > 0 || (b.clock < 1 && !b.hole) ? 1 : 0) - b.flare) * Math.min(1, dt * 4);
  const a = M.atan2(b.p.x, b.p.z) + K.drift * dt * (b.id % 2 ? 1 : -1), R = K.ring; if (b.stun <= 0) { b.p.x += (M.sin(a) * R - b.p.x) * Math.min(1, dt * 0.6 + K.drift * dt); b.p.z += (M.cos(a) * R - b.p.z) * Math.min(1, dt * 0.6 + K.drift * dt); }
  b.p.y = 3.2 + M.sin(b.born * 1.2 + b.id) * 0.12 - (1 - up * (2 - up)) * 7; b.face = turnTo(b.face, flat(sub(e, b.p)), dt * K.turn * (b.hole ? 0.2 : 2.4)); b.m = facing(b.face, M.sin(b.born * 0.9) * 0.04 + sway * 0.7);
  if (b.hole || up < 1) return; b.clock -= dt;
  if (b.clock <= 0) { b.clock = K.every - 2 * s.flow; b.brood = K.brood; b.puff = 0; s.emit('breath', { p: { ...b.p } }); }
  if (b.brood > 0 && (b.puff -= dt) <= 0) { b.puff = 0.2; b.brood--; const z = V3(b.m[6], b.m[7], b.m[8]), x = V3(b.m[0], b.m[1], b.m[2]), j = (s.rnd() - 0.5) * 5; const k = s.skullAt(mad(mad(b.p, z, 1.7), UP, 0.1), mad(mad(V3(0, 1.5, 0), z, 8), x, j)); if (k) k.born = 0.15; }
}

/** An unused hole closes: the sculpt grows back round a tunnel that narrows, and it wakes angry. */
function heal(s, b, dt) {
  const K = T[b.kind], h = b.hole, slot = s.slots[b.slot], was = h.k || 0; h.t += dt; const k = clamp((h.t - K.open) / K.close, 0, 1); if (k <= 0) return; h.k = k;
  if (Math.floor(k * 8) === Math.floor(was * 8) && k < 1) return; slot.V.data.set(s.kinds[b.kind].V.data); slot.V.version++;
  if (k < 1) { const R = h.r / b.s * Math.sqrt(1 - k); slot.V.cutCapsule(h.a.x, h.a.y, h.a.z, h.b.x, h.b.y, h.b.z, R, 0.1, b.id); h.r1 = R; }
  else { b.hole = null; b.lost = 0; b.line = null; b.angry = true; if (b.kind === 'brute') { b.state = 'wind'; b.clock = 0.6; } else if (b.kind === 'squid') b.clock = 0.8; s.emit('shut', { p: { ...b.p }, kind: b.kind }); }
  slot.dirty = [0, 0, 0, slot.V.nx - 1, slot.V.ny - 1, slot.V.nz - 1];
}
