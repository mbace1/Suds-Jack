// two/sim.js — the rules, for every season. No DOM, no GPU, no clock of its own:
// step(dt, input) moves the world and pushes events; the page draws and sounds
// them. That is what lets test/sim.mjs play it with bots in bare Node.
import * as M from './exact.js';
import { Volume } from './volume.js';
import { V3, UP, sub, len, dot, norm, cross, mad, clamp, dist, turnTo, lookDir, facing, spin, toLocal, dirLocal, toWorld, dirWorld, rng } from './vec.js';
import { T, DISC } from './tune.js';
import { S1, schedule } from './season1.js';
import { FOES, arrive } from './foes.js';
import { S2 } from './season2.js';
import { Sea, SEA, LAND } from './sea.js';
import { S3 } from './season3.js';
import { Road, ROAD } from './road.js';
import { STEEL, PLATES, forge } from './steel.js';
import { Disc, PLATE, DISC_GLSL } from './disc.js';
import { HANDS, grow } from './palm.js';
import { giant, swallow, mouth, headRay, headNear } from './giant.js';
export { T, DISC, S1, S2, S3, PLATES, HANDS, PLATE, DISC_GLSL, lookDir, facing, toLocal, dirLocal, toWorld, dirWorld, rng };

/** Split a baked file (distance, value, distance, value...) into a Volume and its colours. */
export function kindFrom(bytes, meta) {
  const n = meta.nx * meta.ny * meta.nz, d = new Uint8Array(n), val = new Uint8Array(n);
  for (let i = 0; i < n; i++) { d[i] = bytes[i * 2]; val[i] = bytes[i * 2 + 1]; }
  const V = new Volume(meta.nx, meta.ny, meta.nz, meta.cell, meta.band, d);
  return { V, val, meta, solid: V.solidCount(), r: M.hypot(...meta.ext) / 2 };
}
/** The sculpts travel as text: some hosts refuse to serve a bare binary file. */
export const unpack = file => Uint8Array.from(atob(file.bytes), c => c.charCodeAt(0));
export const KINDS = ['brute', 'skull', 'squid', 'spider', 'link', 'maw', 'dread'], SEASONS = [S1, S2, S3];
/** Bodies that carry their own wounds: each needs its own copy of the sculpt. */
export const CARVED = ['brute', 'squid', 'spider', 'dread'];

const p0 = s => s.sea.floor(s.p.feet.x, s.p.feet.z);

export class Sim {
  constructor(kinds, seed = 7, season = S1) {
    this.kinds = kinds; this.S = season; this.slots = []; this.sea = season.sea ? new Sea() : null; this.road = season.road ? new Road(season) : null; this.disc = season.sea || season.road ? null : new Disc(); this.most = season.hits || T.hits;
    if (this.road) { forge(kinds); for (const k of PLATES) for (let i = 0; i < STEEL[k].slots; i++) this.slots.push({ kind: k, V: kinds[k].V, dirty: null, busy: false }); }
    for (const k of CARVED) if (season.sculpts.includes(k)) for (let i = 0; i < T[k].slots; i++) this.slots.push({ kind: k, V: kinds[k].V.clone(), dirty: null, busy: false });
    if (season.giant) { grow(kinds); for (let i = 0; i < T.palm.slots; i++) this.slots.push({ kind: 'palm', V: kinds.palm.V, dirty: null, busy: false }); }
    this.reset(seed);
  }

  /** from: seconds into the season's script, for practice. gems: what the hand would have by then. */
  reset(seed = 7, from = 0, gems = 0) {
    this.rnd = rng(seed); this.t = 0; this.clock = from; this.practice = from > 0; this.over = null; this.by = ''; this.events = [];
    this.p = { feet: V3(0, 0, 6), v: V3(), vy: 0, yaw: 0, pitch: 0, jumps: T.jumps, coyote: 0, buf: 0, landed: 9, dashT: 0, dashCd: 0, dashBuf: 0, dashDir: V3(0, 0, -1), thread: null, slam: null, slamT: 9, duck: 0, mercy: 0, hits: this.most, still: 0, air: 0, step: 0, on: true };
    this.bolts = []; this.skulls = []; this.bigs = []; this.spiders = []; this.worms = []; this.gems = []; this.pieces = []; this.omens = []; this.giant = null; this.disc?.reset(); for (const s of this.slots) s.busy = false;
    this.fireT = 0; this.quiet = 9; this.flow = 0; this.flowSum = 0; this.peak = 0; this.gem = gems; this.level = 1; while (this.level < 4 && gems >= T.hand.gems[this.level + 1]) this.level++;
    this.script = schedule(this.S); this.next = 0; while (this.script(this.next)[0] < from) this.next++;
    this.id = 0; this.skullN = 0; this.hitStop = 0; this.night = from > 50 ? 0.4 : 0; this.met = {}; this.wounds = [];
    this.stats = { holes: 0, opened: 0, rides: 0, skulls: 0, spiders: 0, squids: 0, brutes: 0, worms: 0, links: 0, cuts: 0, air: 0, slams: 0, thrown: 0, crumbled: 0, shots: 0, gems: 0, healed: 0, palms: 0, giants: 0, burns: 0 };
    if (this.sea) this._ashore(from); if (this.road) { this.road.reset(this, from); this.night = clamp(from / 300, 0, 1); }
  }

  get eye() { const p = this.p; return V3(p.feet.x, p.feet.y + T.eye - p.duck + p.step, p.feet.z); }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  gain(k) { this.flow = clamp(this.flow + k, 0, 1); this.peak = Math.max(this.peak, this.flow); }
  /** Everything alive with a place and a size. */
  *foes() { yield* this.skulls; yield* this.bigs; yield* this.spiders; for (const w of this.worms) yield* w.links; }

  step(dt, inp) {
    if (this.over) { this._pieces(dt); if (this.over === 'done') this.sea?.calm(dt); this.road?.calm(this, dt); return; }
    // a breath of held time on the split, so the eye gets the picture; the clock still runs
    this.t += dt;
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.25; }
    const p = this.p; p.yaw = inp.yaw; p.pitch = inp.pitch;
    if (this.sea) this.sea.step(this, dt); if (this.road) this.road.step(this, dt); this.disc?.step(this, dt); this._player(dt, inp); if (this.road) { this.road.look(this, dt, inp); this.road.fly(this, dt); } else { this._gun(dt, inp); this._bolts(dt); } this._director(dt);
    this._skulls(dt); if (this.giant) giant(this, dt); FOES.bigs(this, dt); FOES.spiders(this, dt); FOES.worms(this, dt); this._gems(dt); this._pieces(dt); this._touch();
    const moving = M.hypot(p.v.x, p.v.z) > 3 || p.dashT > 0 || p.thread; p.still = moving ? 0 : p.still + dt;
    this.flow = clamp(this.flow - dt * (p.still > 0.7 ? 0.2 : 0.034), 0, 1); this.flowSum += this.flow * dt;
    // the sun goes black while a centipede lives, and the disc grows darker as the run grows long
    const dark = this.sea || this.road ? clamp(this.clock / 300, 0, 1) : this.worms.length ? 1 : this.giant ? 0 : clamp((this.clock - 30) / 200, 0, 0.6); this.night += clamp(dark - this.night, -dt * 0.5, dt * 0.55);
    if (this.t >= this.S.end && !this.over) { this.over = 'done'; this.emit('done'); }
  }

  // ------------------------------------------------------------ the body
  _player(dt, inp) {
    const p = this.p, f = p.feet;
    p.mercy = Math.max(0, p.mercy - dt); p.dashCd -= dt; p.slamT += dt; p.landed += dt; p.duck = Math.max(0, p.duck - dt * 5);
    if (inp.jump) p.buf = T.buffer; else p.buf = Math.max(0, p.buf - dt);
    if (inp.dash || inp.flick) { p.dashBuf = T.dash.buffer; p.flick = inp.flick || null; } else p.dashBuf = Math.max(0, p.dashBuf - dt);
    const sea = this.sea, road = this.road, g = sea ? sea.floor(f.x, f.z) : road ? road.on ? f.y : road.under(f.x, f.y, f.z, .1, 9, this)?.y ?? 0 : this.disc.floor(f.x, f.z); p.step *= M.exp(-dt * 13);
    if (p.thread) { this._threading(dt); return; }

    const fwd = V3(-M.sin(p.yaw), 0, -M.cos(p.yaw)), right = V3(M.cos(p.yaw), 0, -M.sin(p.yaw));
    const mv = inp.move || { x: 0, y: 0 }, ml = Math.min(1, M.hypot(mv.x, mv.y));
    const wish = ml > 0.05 ? norm(mad(V3(right.x * mv.x, 0, right.z * mv.x), fwd, mv.y)) : null;

    if (p.dashBuf > 0) {
      const way = this.wayThrough();
      if (way) { p.dashBuf = 0; this._enter(way); return; }
      if (p.dashCd <= 0) {
        p.dashBuf = 0;
        if (f.y - g > T.slam.minY && p.pitch < T.slam.pitch) { p.slam = { from: f.y - g }; p.dashT = 0; p.dashCd = 0.45; this.emit('dive'); }
        else {
          const d = p.flick ? norm(mad(V3(right.x * p.flick.x, 0, right.z * p.flick.x), fwd, -p.flick.y)) : wish || fwd;
          p.dashDir = d; p.dashT = T.dash.time; p.dashCd = T.dash.cd; p.vy = Math.max(p.vy, 0); this.emit('dash', { d });
        }
      }
    }
    if (p.slam) {
      f.y -= T.slam.speed * dt; f.x += p.v.x * dt * 0.4; f.z += p.v.z * dt * 0.4; if (road) { road.slammed(this, dt); return; }
      const h = sea ? sea.floor(f.x, f.z) : this.disc.top(f.x, f.z); if (f.y <= h) { if (!sea && this.disc.burning(f.x, f.z)) { p.slam = null; f.y = h; this._burn(); return; } f.y = h; const from = p.slam.from; p.slam = null; if (sea && sea.level - h > SEA.deep) this._splash(); else this._land(from); }
      this._rim(); return;
    }

    const dv = road ? road.deck(this) : null; if (dv) { p.v.x -= dv.x; p.v.z -= dv.z; }
    const top = T.speed * (1 + T.flow.speed * this.flow); let ground = f.y <= g + 0.001 && p.vy <= 0; p.on = ground;
    if (ground) { p.coyote = T.coyote; p.jumps = T.jumps; p.air = 0; } else { p.air += dt; const had = p.coyote > 0; p.coyote -= dt; if (had && p.coyote <= 0 && p.jumps === T.jumps) p.jumps--; }
    if (p.buf > 0 && p.jumps > 0) {
      const sp = M.hypot(p.v.x, p.v.z), hop = ground && p.landed < T.hopWindow && sp > T.speed * 0.8;
      p.vy = T.jumpV * (p.slamT < T.slam.window ? T.slam.jump : 1) + (dv ? clamp(dv.y, 0, 5) : 0); p.buf = 0; p.jumps--; p.coyote = 0; ground = false;
      if (hop) { const k = Math.min(T.cap, sp * T.hopBoost) / sp; p.v.x *= k; p.v.z *= k; this.gain(0.02); }
      this.emit('jump', { hop, big: p.slamT < T.slam.window });
    }
    if (ground) { const k = Math.max(0, 1 - T.friction * dt); p.v.x *= k; p.v.z *= k; }
    if (wish) { const w = top * ml * (sea && ground ? 1 - SEA.wade * clamp((sea.level - g) / SEA.deep, 0, 1) : 1), add = w - dot(p.v, wish); if (add > 0) p.v = mad(p.v, wish, Math.min(add, (ground ? T.accel : road ? ROAD.steer : T.airAccel) * dt * w)); }
    const sp = M.hypot(p.v.x, p.v.z), x0 = f.x, z0 = f.z; if (sp > T.cap) { p.v.x *= T.cap / sp; p.v.z *= T.cap / sp; }
    if (p.dashT > 0) { p.dashT -= dt; f.x += p.dashDir.x * T.dash.speed * dt; f.z += p.dashDir.z * T.dash.speed * dt; }
    f.x += p.v.x * dt; f.z += p.v.z * dt;
    p.vy += T.gravity * dt * (p.dashT > 0 ? 0.2 : 1); const was = f.y; if (sea) { this._stand(dt, x0, z0, ground); return; } if (road) { road.air(this, dt, ground); road.stand(this, dt, ground, dv); p.v.x += dv.x; p.v.z += dv.z; return; } this._rim(); this._deck(dt, ground, was); }

  /** Season 1's floor. You walk up a raised plate as if it were a kerb, step down one the same way, and burn in a sunk one. */
  _deck(dt, ground, was) {
    const p = this.p, f = p.feet, D = this.disc, h = D.floor(f.x, f.z), burning = D.burning(f.x, f.z);
    if (ground && !burning && Math.abs(was - h) < PLATE.stair) { if (h !== was) p.step = clamp(p.step + was - h, -1, 1); f.y = h; p.vy = 0; return; }
    f.y += p.vy * dt; if (burning && f.y < PLATE.lava + 0.1) { this._burn(); return; }
    if (f.y < h) { if (h - f.y > 0.15) p.step = clamp(f.y - h, -1, 1); f.y = h; if (was > h + 0.001) { p.landed = 0; this.emit('land', { v: -p.vy }); } p.vy = 0; }
  }
  /** In the lava: it costs a hit, and throws you back towards the hub, which never sinks. */
  _burn() {
    const p = this.p, f = p.feet, n = norm(V3(-f.x, 0, -f.z)), r = M.hypot(f.x, f.z); this.emit('burn', { p: V3(f.x, PLATE.lava, f.z) }); this.stats.burns++; if (p.mercy <= 0) this._hurt(V3(f.x - n.x, 0, f.z - n.z), 'lava'); if (this.over) return;
    f.y = Math.max(f.y, PLATE.lava + 0.15); const out = clamp((r - 2.5) * 1.35, 5, 14); p.v = V3(n.x * out, 0, n.z * out); p.vy = 10.5; p.jumps = 1; p.dashT = 0; p.slam = null; p.landed = 9;
  }

  // ------------------------------------------------------------ season 2's ground: one height for every point
  /** Put the season where the script says it is by now: how high the sea is, and what it has already eaten. */
  _ashore(from) {
    const sea = this.sea, S = this.S; Object.assign(this.stats, { waves: 0, doors: 0, parted: 0, dreads: 0 }); sea.reset(); this.night = clamp(from / 300, 0, 1);
    for (let i = 0; i < this.next; i++) { const [, kind, , o] = this.script(i); if (kind === 'tide') sea.level = sea.goal = o.to; else if (o?.side !== undefined) sea.wear(kind, o.side); } while (sea.land.jobs.length) sea.land.work(256);
    const [x, z] = S.start; this.p.feet = V3(x, sea.floor(x, z), z);
  }
  /** Where a step ends: on stone, up a stair, against a wall, held at the shore, or in the sea. */
  _stand(dt, x0, z0, ground) {
    const p = this.p, f = p.feet, sea = this.sea, L = sea.land; let g = sea.floor(f.x, f.z); const was = f.y, deep = h => sea.level - h > SEA.deep, wet = deep(sea.floor(x0, z0));
    // on foot the shore holds you, as the rim of the disc does; from the top of a jump you can go out over the water
    const slide = k => { const n = L.out(x0, z0, k), dx = f.x - x0, dz = f.z - z0, o = dx * n.x + dz * n.z, a = p.v.x * n.x + p.v.z * n.z; f.x = dx - n.x * o + x0; f.z = dz - n.z * o + z0; if (a * o > 0) { p.v.x -= n.x * a; p.v.z -= n.z * a; } g = sea.floor(f.x, f.z); };
    if (deep(g) && !wet && was < Math.max(sea.level, sea.floor(x0, z0)) + 0.9) { slide(sea.shore()); if (deep(g)) { f.x = x0; f.z = z0; g = sea.floor(x0, z0); } }
    if (g - was > SEA.stair && !deep(g)) { let k = 0; while (k < 2 && LAND.top[k] < g - 0.3) k++; slide(k); if (g - was > SEA.stair) { f.x = x0; f.z = z0; g = sea.floor(x0, z0); } }
    const r = M.hypot(f.x, f.z); if (r > SEA.edge) { f.x *= SEA.edge / r; f.z *= SEA.edge / r; }
    if (ground && p.vy <= 0 && was - g < SEA.stair && !deep(g)) { p.step = clamp(p.step + was - g, -0.7, 0.7); f.y = g; p.vy = 0; return; }
    f.y += p.vy * dt; if (deep(g) && f.y < sea.level - 0.25) { this._splash(); return; }
    if (f.y < g && !deep(g)) { if (g - f.y > 0.15) p.step = clamp(f.y - g, -0.7, 0.7); f.y = g; if (-p.vy > 3) { p.landed = 0; this.emit('land', { v: -p.vy }); } p.vy = 0; }
  }
  /** In over your head: it costs a hit, and the sea throws you back onto the stone. */
  _splash() {
    const p = this.p, f = p.feet, n = norm(V3(-f.x, 0, -f.z)); this.emit('splash', { p: V3(f.x, this.sea.level, f.z), big: true }); if (p.mercy <= 0) this._hurt(V3(f.x - n.x, 0, f.z - n.z), 'sea'); if (this.over) return;
    f.y = Math.max(f.y, this.sea.level); const far = Math.max(0, M.hypot(f.x, f.z) - 3); p.v = V3(n.x * clamp(far * 1.5, 6, 16), 0, n.z * clamp(far * 1.5, 6, 16)); p.vy = 10.5; p.jumps = 1; p.dashT = 0; p.slam = null;
  }

  _rim() { if (this.sea || this.road) return; const f = this.p.feet, r = M.hypot(f.x, f.z), max = DISC - 0.7; if (r > max) { const nx = f.x / r, nz = f.z / r, out = this.p.v.x * nx + this.p.v.z * nz; f.x = nx * max; f.z = nz * max; if (out > 0) { this.p.v.x -= nx * out; this.p.v.z -= nz * out; } } }

  _land(from) {
    const p = this.p, g = this.sea ? p0(this) : p.feet.y, power = clamp(from / 3, 0.45, 1.4), R = 3 + 2.7 * power; let n = 0;
    for (const s of this.skulls) { const dx = s.p.x - p.feet.x, dz = s.p.z - p.feet.z, d = M.hypot(dx, dz); if (d < R && s.p.y - g < 4.2 && s.stun <= 0) { s.stun = 1.9; s.v = V3(dx / (d || 1) * 3, 9 + 3 * power, dz / (d || 1) * 3); s.spin = norm(V3(this.rnd() - .5, this.rnd() - .5, this.rnd() - .5)); n++; } }
    for (const b of this.spiders) if (M.hypot(b.p.x - p.feet.x, b.p.z - p.feet.z) < R && b.p.y < 2.5) { b.state = 'down'; b.clock = 2.4; b.vy = 7; n++; }
    for (const b of this.bigs) { const d = M.hypot(b.p.x - p.feet.x, b.p.z - p.feet.z); if (d < R + 1.5 && b.kind !== 'palm') { b.stun = Math.max(b.stun, 0.8); if (b.kind === 'brute') { b.state = 'stalk'; b.clock = 1.6; } else b.clock = Math.max(b.clock, 2); } }
    p.slamT = 0; p.vy = 0; p.mercy = Math.max(p.mercy, 0.25); this.stats.slams++; this.stats.thrown += n; if (n) this.gain(0.04 + 0.03 * n);
    this.emit('slam', { p: V3(p.feet.x, g, p.feet.z), R, power, n }); if (this.sea) this.sea.part(this, p.feet, power); if (this.road) this.road.tip(this, power);
  }

  // ------------------------------------------------------------ the hole, and the mouth
  /** What a dash would fly through right now: an open tunnel you are looking at, or a burning mouth. */
  wayThrough() {
    const e = this.eye, d = lookDir(this.p.yaw, this.p.pitch); let best = null, score = 9;
    const angle = v => M.acos(clamp(dot(norm(v), d), -1, 1));
    for (const b of this.bigs) if (b.hole && !b.dead) {
      const A = toWorld(b, b.hole.a), B = toWorld(b, b.hole.b), near = dist(A, e) < dist(B, e) ? [A, B] : [B, A];
      const to = sub(near[0], e), L = len(to); if (L > T.thread.reach) continue;
      const ang = L < 2.5 ? Math.min(0.2, angle(to)) : angle(to);
      // you must be on the hole's own side: from the flank there is only skull in the way
      const ax = norm(sub(near[1], near[0])); if (dot(ax, norm(sub(near[1], e))) < 0.55) continue;
      if (ang < T.thread.cone && ang < score) { score = ang; best = { b, a: near[0], c: near[1] }; }
    }
    for (const w of this.worms) if (w.gape > 0.5 && w.links.length > 1) {
      const h = w.links[0], z = V3(h.m[6], h.m[7], h.m[8]), a = mad(h.p, z, 0.55 * h.s), to = sub(a, e), L = len(to);
      if (L > T.worm.reach || dot(z, norm(to)) > -0.25) continue; const ang = angle(to);
      if (ang < T.worm.cone && ang < score) { score = ang; best = { w, a }; }
    }
    if (this.giant?.state === 'gasp' && this.giant.gape > 0.45) { const g = this.giant, a = mouth(g), to = sub(a, e), L = len(to), ang = angle(to); if (L < T.giant.home && ang < 0.45 && ang < score) { score = ang; best = { g, a }; } }
    return this.sea ? this.sea.way(e, d, { score, way: best }).way : this.road ? this.road.way(e, d, { score, way: best }).way : best;
  }
  _enter(h) {
    const p = this.p, e = this.eye; p.slam = null; p.dashT = 0; if (h.c?.K) { this.sea.enter(this, h); return; } if (h.truck) { this.road.into(this, h); return; }
    if (h.g) { p.thread = swallow(this, h.g); this.emit('swallow', { p: h.a, d: p.thread.ax, giant: true }); return; }
    if (h.w) {
      // down the throat: the path is the body itself, and it ends back over the disc
      const L = h.w.links, last = L[L.length - 1].p, prev = L[L.length - 2].p, d = norm(sub(last, prev)), out = mad(last, d, 2.4), r = M.hypot(out.x, out.z), max = DISC - 2.5;
      const path = [e, h.a, ...L.slice(1).map(l => ({ ...l.p })), out]; if (r > max) path.push(V3(out.x * max / r, clamp(out.y, 2.4, 4.5), out.z * max / r)); else out.y = clamp(out.y, 1.7, 6);
      p.thread = { path, i: 0, w: h.w, ax: norm(sub(h.a, e)), speed: T.thread.ride, last: L.length }; h.w.held = true; this.emit('swallow', { p: h.a, d: p.thread.ax, w: h.w.id }); return;
    }
    const ax = norm(sub(h.c, h.a)), out = mad(h.c, ax, 2.2), r = M.hypot(out.x, out.z), max = DISC - 0.8; if (r > max) { out.x *= max / r; out.z *= max / r; }
    p.thread = { path: [e, h.a, h.c, out], i: 0, b: h.b, ax, speed: T.thread.speed, cut: false }; h.b.held = true; this.emit('enter', { d: ax, kind: h.b.kind });
  }
  _threading(dt) {
    const p = this.p, th = p.thread, end = th.path.length - 1; let go = th.speed * dt, e = this.eye;
    p.mercy = Math.max(p.mercy, 0.35);
    while (go > 0 && th.i < end) {
      const to = sub(th.path[th.i + 1], e), L = len(to);
      if (L > go) { if ((th.w || th.giant) && L > 0.01) th.ax = mad(to, to, 1 / L - 1); e = mad(e, to, go / L); go = 0; break; }
      e = th.path[++th.i]; go -= L;
      if (th.b && th.i === 1 && !th.cut) { th.cut = true; this._split(th.b, th.ax); }
      if (th.giant && th.i === 2 && !th.cut) { th.cut = true; this._fell(th.giant, th.ax); }
      if (th.w && th.i <= th.last) this._burst(th.w, th.ax);
    }
    if (th.w || th.giant) th.ax = norm(th.ax);
    const g = this.sea ? this.sea.floor(e.x, e.z) : this.disc ? this.disc.top(e.x, e.z) : 0; p.feet = V3(e.x, Math.max(g, e.y - T.eye), e.z); p.duck = Math.max(0, T.eye - (e.y - g)); p.step = 0;   // the ride may dip under the rim: the eye goes where the path goes
    for (const s of this.skulls.slice()) if (!s.dead && dist(s.p, e) < 2) this._kill(s, th.ax, true);
    if (th.i >= end) {
      const h = norm(V3(th.ax.x, 0, th.ax.z)); const out = th.giant ? 7 : th.out || T.thread.out; p.v = V3(h.x * out, 0, h.z * out); p.vy = T.thread.lift; p.jumps = T.jumps; p.dashCd = 0; p.dashBuf = 0; p.thread = null; this._rim(); this.emit('through', { ride: !!th.w }); if (th.c) this.sea.paid(this, th.c, th.ax); if (th.truck) this.road.out(this, th.truck);
      if (th.w) { this.stats.rides++; this.gain(0.25); this._heal1(); this.emit('gutted', { p: { ...e } }); FOES.gone(this, th.w, e); }
    }
  }
  /** The head comes apart round you while you are still in it. */
  _fell(g, ax) {
    const side = norm(cross(ax, UP)), nl = dirLocal(g, side); this.giant = null; this.stats.giants++; this.hitStop = 0.5; this.gain(0.6); this._heal1();
    for (const k of [1, -1]) this.pieces.push({ kind: 'skull', p: { ...g.p }, m: g.m.slice(), s: g.s, cut: [nl.x * -k, nl.y * -k, nl.z * -k, 0], v: V3(side.x * 11 * k - g.in.x * 5, 7, side.z * 11 * k - g.in.z * 5), ax: norm(mad(g.in, UP, 0.5 * k)), w: 0.9 * k, life: 3.2, t: 0, giant: true });
    for (const s of this.skulls.slice()) this._kill(s, norm(sub(s.p, g.p)), true); for (let i = 0; i < T.giant.gems; i++) this._drop(V3((this.rnd() - 0.5) * 12, 6, -4 + (this.rnd() - 0.5) * 9), 1, g.in, 4);
    this.disc.level(this, 0.9); this.emit('felled', { p: { ...g.p }, d: ax, side });
  }
  /** One ring of the body bursts from the inside as you pass. */
  _burst(w, d) { const l = w.links.shift(); if (!l) return; l.dead = true; this.stats.links++; this._drop(l.p, 1, d, 5); this.emit('link', { p: { ...l.p }, d, ride: true }); if (!w.links.length) this.worms = this.worms.filter(x => x !== w); }
  _heal1() { if (this.p.hits < this.most) { this.p.hits++; this.stats.healed++; this.emit('heal', { left: this.p.hits }); } }
  _split(b, ax) {
    const K = T[b.kind]; this.stats.holes++; this.stats[b.kind + 's']++; this.gain(b.kind === 'brute' ? 0.34 : 0.24); this.hitStop = b.kind === 'brute' ? 0.22 : 0.14;
    // the brute parts to your left and right; the thin squid snaps, top from bottom
    const side = b.kind === 'brute' ? norm(cross(ax, UP)) : UP, nl = dirLocal(b, side), c = b.hole.a, w = dot(nl, c);
    for (const k of [1, -1]) this.pieces.push({ slot: b.slot, kind: b.kind, p: { ...b.p }, m: b.m.slice(), s: b.s, cut: [nl.x * -k, nl.y * -k, nl.z * -k, -w * k], v: b.kind === 'brute' ? V3(side.x * 6.5 * k + ax.x * 2, 4.5, side.z * 6.5 * k + ax.z * 2) : V3(ax.x * (k > 0 ? -3 : 4), k > 0 ? 8 : 0.5, ax.z * (k > 0 ? -3 : 4)), ax: b.kind === 'brute' ? norm(mad(ax, UP, 0.4 * k)) : norm(cross(ax, UP)), w: (b.kind === 'brute' ? 2.1 : -2.6) * k, life: 2.2, t: 0 });
    this._drop(b.p, K.gems, ax, 6); if (b.kind === 'brute') this._heal1();
    this.emit('split', { p: { ...b.p }, d: ax, side, kind: b.kind }); this._end(b, true);
  }
  /** A big body is gone. Its slot stays taken while the pieces still show it. */
  _end(b, pieces) { b.dead = true; if (!pieces) this.slots[b.slot].busy = false; this.bigs = this.bigs.filter(x => !x.dead); }

  // ------------------------------------------------------------ the gun
  _gun(dt, inp) {
    this.quiet = inp.fire ? 0 : this.quiet + dt; this.fireT -= dt; if (!inp.fire || this.p.thread) { this.fireT = Math.max(this.fireT, 0); return; }
    while (this.fireT <= 0) {
      this.fireT += 1 / (T.hand.rate[this.level] * (1 + T.flow.rate * this.flow)); const e = this.eye, d0 = lookDir(this.p.yaw, this.p.pitch), { at, big } = this._aim(e, d0, inp.assist);
      const x = V3(M.cos(this.p.yaw), 0, -M.sin(this.p.yaw)), y = cross(x, d0), q = T.gun.spread, a = this.rnd() * 6.283, r = Math.sqrt(this.rnd()) * q;
      const from = mad(mad(mad(e, x, 0.26), y, -0.2), d0, 0.7); let d = norm(sub(at, from)); d = norm(mad(mad(d, x, M.cos(a) * r), y, M.sin(a) * r));
      this.bolts.push({ p: from, q: { ...from }, d, life: T.gun.life, seen: null, to: T.hand.bend[this.level] && !big ? this._prey(e, d0) : null }); this.stats.shots++; this.emit('fire', { d });
    }
  }
  /** Where the eye's ray lands, so shots leave the hand and still arrive at the crosshair. */
  _aim(e, d, assist) {
    let t = 26, big = false;
    for (const b of this.bigs) { const h = this._ray(b, e, d, t); if (h > 0) { t = Math.min(t, h); big = true; } }
    if (this.giant) { const h = headRay(this.giant, e, d, 40); if (h > 0 && (!big || h < t)) { t = big ? Math.min(t, h) : h; } }
    if (assist && !big) { const to = this._prey(e, d, 0.11, 24); if (to) return { at: to.p, big }; }
    const near = (c, R) => { const x = c.x - e.x, y = c.y - e.y, z = c.z - e.z, b = x * d.x + y * d.y + z * d.z; if (b > 0 && x * x + y * y + z * z - b * b < R * R) t = Math.min(t, b); };
    for (const s of this.skulls) near(s.p, 1); for (const s of this.spiders) near(s.p, 1.2); for (const w of this.worms) for (const l of w.links) near(l.p, l.r);
    if (this.sea) t = this.sea.look(e, d, t); else if (d.y < -0.02) { t = Math.min(t, -e.y / d.y); if (this.disc?.moved) { const h = this.disc.top(e.x + d.x * t, e.z + d.z * t); t = Math.min(t, (h - e.y) / d.y); } } return { at: mad(e, d, Math.max(3, t)), big };
  }
  /** The small target nearest the crosshair, inside a narrow cone. */
  _prey(e, d, cone = 0.15, far = 26) {
    let best = cone, to = null; const look = b => { const v = sub(b.p, e), L = len(v); if (L > far || b.dead) return; const a = M.acos(clamp(dot(v, d) / L, -1, 1)) - Math.min(0.05, 0.5 / L); if (a < best) { best = a; to = b; } };
    this.skulls.forEach(look); this.spiders.forEach(look); for (const w of this.worms) w.links.forEach(look); return to;
  }
  _ray(b, o, d, tmax) { const q = toLocal(b, o); if (M.hypot(q.x, q.y, q.z) * b.s - b.r > tmax) return -1; const V = this.slots[b.slot].V, e = dirLocal(b, d), t = V.march(q.x, q.y, q.z, e.x, e.y, e.z, tmax / b.s, 0.004, 90); return t < 0 ? -1 : t * b.s; }

  _bolts(dt) {
    const step = T.gun.speed * dt, bend = T.hand.bend[this.level] * dt;
    for (const o of this.bolts) {
      o.life -= dt; o.q = { ...o.p }; if (o.to && !o.to.dead && bend) o.d = turnTo(o.d, norm(sub(o.to.p, o.p)), bend);
      const { x: px, y: py, z: pz } = o.p, { x: dx, y: dy, z: dz } = o.d; let hit = step, who = null, type = '';
      const ball = (c, R, w, k) => { const x = c.x - px, y = c.y - py, z = c.z - pz; let b = x * dx + y * dy + z * dz; b = b < 0 ? 0 : b > step ? step : b; if (b < hit && M.sq(x - dx * b) + M.sq(y - dy * b) + M.sq(z - dz * b) < R * R) { hit = b; who = w; type = k; } };
      for (const s of this.skulls) if (!s.dead) ball(s.p, T[s.kind].r + 0.12, s, 'skull');
      for (const w of this.worms) for (const l of w.links) if (!l.dead) ball(l.p, l.r, l, 'link');
      for (const s of this.spiders) ball(s.p, T.spider.r + 0.1, s, 'spider');
      for (const b of this.bigs) {
        const h = this._ray(b, o.p, o.d, step + 0.05); if (h >= 0 && h < hit) { hit = h; who = b; type = 'big'; }
        if (!b.hole && o.seen !== b.id && dist(b.p, o.p) < b.r + 1) { o.seen = b.id; this._through(b, o); }
      }
      if (this.giant) { const h = headRay(this.giant, o.p, o.d, step + 0.05); if (h >= 0 && h < hit) { hit = h; who = this.giant; type = 'giant'; } }
      if (this.sea) { const h = this.sea.hit(o.p, o.d, hit); if (h) { hit = h.t; who = h; type = h.type; } }
      else if (dy < 0 && py + dy * hit < this.disc.top(px + dx * hit, pz + dz * hit)) { const h = Math.max(0, (this.disc.top(px + dx * hit, pz + dz * hit) - py) / dy), r = M.hypot(px + dx * h, pz + dz * h); if (r < DISC) { hit = h; who = o; type = 'floor'; } }
      o.p = mad(o.p, o.d, hit); if (!who) continue; o.life = 0;
      if (this.sea && type !== 'skull') this.sea.shot(this, who, o); else if (type === 'floor') this.emit('chip', { p: { ...o.p }, d: o.d });
      else if (type === 'giant') { who.hot = Math.min(0.5, who.hot + 0.12); this.emit('chip', { p: { ...o.p }, d: { x: -o.d.x, y: 0, z: -o.d.z }, bone: true }); if (!who.told) { who.told = true; this.emit('stony', {}); } }
      // the back of the giant's hand is stone; only a palm it holds up to you gives way
      else if (type === 'big' && who.kind === 'palm' && who.state !== 'show' && who.state !== 'open') { this.emit('chip', { p: { ...o.p }, d: { x: -o.d.x, y: 0, z: -o.d.z }, bone: true }); if (!who.g.held) { who.g.held = true; this.emit('stony', { hand: true }); } }
      else if (type === 'big') this._carve(who, o);
      else if (type === 'skull') { if (who.slot >= 0) this._chipSkull(who, o); who.hp--; who.hot = 1; who.v = mad(who.v, o.d, 2.6); if (who.hp <= 0) this._kill(who, o.d); else this.emit('hit', { p: { ...o.p }, d: o.d }); }
      else if (type === 'link') FOES.hitLink(this, who, o);
      else FOES.hitSpider(this, who, o);
    }
    this.bolts = this.bolts.filter(o => o.life > 0);
  }

  /** Take a bite out of a body's own copy of the sculpt. Returns the cells removed. */
  bite(b, o, size = 1) {
    const slot = this.slots[b.slot], q = toLocal(b, o.p), d = dirLocal(b, o.d), r = T.gun.bite * size / b.s;
    const n = slot.V.cutSphere(q.x + d.x * r * 0.35, q.y + d.y * r * 0.35, q.z + d.z * r * 0.35, r, 0.16, this.stats.shots * 1.7);
    this._dirty(slot); b.lost += n; b.hot = 1; b.at = q; this.emit('carve', { p: { ...o.p }, d: o.d, n, kind: b.kind }); return n;
  }
  _carve(b, o) {
    this.bite(b, o, T[b.kind].soft); const q = b.at; if (b.kind === 'brute') b.p = mad(b.p, V3(o.d.x, 0, o.d.z), 0.02);
    if (!b.line) b.line = { p: q, n: 1 }; else { const l = b.line, k = Math.max(0.06, 1 / ++l.n); l.p = mad(l.p, sub(q, l.p), k); }
    if (b.lost / this.kinds[b.kind].solid > T[b.kind].crumble) { this.stats.crumbled++; this.stats[b.kind + 's']++; this.gain(0.08); this._drop(b.p, T[b.kind].scrap, o.d, 3); this.emit('crumble', { p: { ...b.p }, d: o.d, kind: b.kind }); this._end(b, false); }
  }
  _dirty(slot) { const t = slot.V.touched, d = slot.dirty; slot.dirty = d ? [Math.min(d[0], t[0]), Math.min(d[1], t[1]), Math.min(d[2], t[2]), Math.max(d[3], t[3]), Math.max(d[4], t[4]), Math.max(d[5], t[5])] : t.slice(); }
  /** A clean copy of the sculpt for a new body, or null when every copy is in use. */
  slot(kind) { const i = this.slots.findIndex(s => s.kind === kind && !s.busy); if (i < 0) return -1; const s = this.slots[i]; s.V = this.kinds[kind].V.clone(); s.dirty = null; s.busy = true; return i; }

  /** A shot that crosses the body and meets nothing, where the sculpt was solid: that IS the hole. */
  _through(b, o) {
    if (!b.line) return; const slot = this.slots[b.slot], C = T[b.kind], K = this.kinds[b.kind].V, q = toLocal(b, o.p), d = dirLocal(b, o.d), far = b.r * 2.2 / b.s;
    if (slot.V.march(q.x, q.y, q.z, d.x, d.y, d.z, far, 0.004, 96) >= 0) return;
    const st = K.cell; let chord = 0; for (let t = 0; t < far; t += st) if (K.sample(q.x + d.x * t, q.y + d.y * t, q.z + d.z * t) < 0) chord += st;
    if (chord * b.s < C.chord) return;
    // it has to be a hole and not a notch: the sculpt goes on past the tunnel's wall, on most sides
    const c = b.line.p, k = dot(sub(c, q), d), mid = mad(q, d, k), use = len(sub(c, mid)) * b.s < 0.9 * C.hole ? mad(mid, sub(c, mid), 0.7) : mid;
    const u = norm(Math.abs(d.y) > 0.9 ? cross(d, V3(1, 0, 0)) : cross(d, UP)), v = cross(d, u), R = C.hole / b.s; let ring = 0;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, w = mad(mad(use, u, M.cos(a) * R * 1.25), v, M.sin(a) * R * 1.25); let deep = 0; for (let t = -far / 2; t < far / 2; t += st * 2) if (K.sample(w.x + d.x * t, w.y + d.y * t, w.z + d.z * t) < 0) deep++; if (deep * st * 2 * b.s > 0.35) ring++; }
    if (ring < 7) return;
    let t0 = far, t1 = -far; for (let t = -far; t < far; t += st) if (K.sample(use.x + d.x * t, use.y + d.y * t, use.z + d.z * t) < R * 0.4) { t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    const a = mad(use, d, t0 - 0.25 / b.s), e = mad(use, d, t1 + 0.25 / b.s);
    slot.V.cutCapsule(a.x, a.y, a.z, e.x, e.y, e.z, R, 0.1, b.id); this._dirty(slot);
    b.hole = { a, b: e, r: C.hole, t: 0 }; b.stun = 1.3; if (b.kind === 'brute') { b.state = 'stalk'; b.clock = 2.4; } else if (b.kind === 'squid') { b.puff = 0; b.brood = 0; b.clock = Math.max(b.clock, 3); } this.stats.opened++; this.gain(0.1);
    this.emit('open', { p: toWorld(b, a), q: toWorld(b, e), d: o.d, kind: b.kind });
  }

  /** The horned one is too big for one shot: each takes a real bite out of its own copy of the sculpt. */
  _chipSkull(s, o) { const h = this._ray(s, o.p, o.d, 3); if (h >= 0) o.p = mad(o.p, o.d, h); this.bite(s, o, T[s.kind].soft); }
  /** Throw a skull up, helpless. A gem falls out of anything you hit while it flies. */
  toss(s, v, stun) { s.ride = null; s.stun = stun; s.v = v; s.spin = norm(V3(this.rnd() - .5, this.rnd() - .5, this.rnd() - .5)); this.stats.thrown++; this.emit('toss', { p: { ...s.p } }); }
  _kill(s, d, swept) {
    if (s.slot >= 0) { this.slots[s.slot].busy = false; this.stats.dreads++; this._drop(s.p, T.dread.gems, d, 5); this.gain(0.12); this.emit('crumble', { p: { ...s.p }, d, kind: 'dread' }); }
    s.dead = true; this.stats.skulls++; const air = s.stun > 0 || this.p.feet.y > 1.2; if (air) this.stats.air++;
    if (s.gem || (s.stun > 0 && !swept)) this._drop(s.p, 1, d, 3);
    this.gain(air ? T.flow.air : T.flow.kill); this.emit('kill', { p: { ...s.p }, d, air, swept }); this.skulls = this.skulls.filter(x => !x.dead); if (this.road && !swept) this.road.burst(this, s.p, s.slot >= 0);
  }

  // ------------------------------------------------------------ gems
  _drop(p, n, d, force) { if (this.road) return; for (let i = 0; i < n; i++) { const a = this.rnd() * 6.283, k = force * (0.4 + this.rnd() * 0.6); this.gems.push({ id: ++this.id, p: V3(p.x, this.sea ? p.y : Math.max(0.5, p.y), p.z), v: V3(M.cos(a) * k * 0.7 + d.x * k * 0.3, 4 + this.rnd() * 4, M.sin(a) * k * 0.7 + d.z * k * 0.3), t: 0 }); } }
  /** They lie where they fall, and come to you when you stop shooting. */
  _gems(dt) {
    const e = this.eye, c = V3(e.x, e.y - 0.6, e.z), calm = this.quiet > 0.16 || this.p.thread;
    for (const g of this.gems) {
      g.t += dt; const to = sub(c, g.p), L = len(to);
      if (g.t > 0.35 && (calm || L < T.gem.reach)) { const sp = Math.min(T.gem.pull, 7 + g.t * 2 + 26 / (1 + L * 0.3)); g.v = mad(g.v, sub(mad(V3(), to, sp / (L || 1)), g.v), Math.min(1, dt * 9)); g.p = mad(g.p, g.v, dt); g.fly = true; }
      else {
        g.fly = false; g.v.y -= 20 * dt; g.p = mad(g.p, g.v, dt); const low = (this.sea || this.disc)?.top(g.p.x, g.p.z) + 0.45; if (g.p.y < low) { g.p.y = low; g.v.y = Math.abs(g.v.y) * 0.4; if (g.v.y < 1) g.v.y = 0; g.v.x *= 0.82; g.v.z *= 0.82; }
        const r = M.hypot(g.p.x, g.p.z), m = DISC - 0.8; if (this.sea) this.sea.drift(g, r, dt); else if (r > m) { g.p.x *= m / r; g.p.z *= m / r; }
      }
      if (g.t > 0.3 && L < T.gem.take) { g.gone = true; this.gem++; this.stats.gems++; this.gain(0.015); this.emit('gem', { p: { ...g.p }, n: this.gem }); if (this.level < 4 && this.gem >= T.hand.gems[this.level + 1]) { this.level++; this.gain(0.2); this.emit('level', { n: this.level }); } }
      else if (g.t > T.gem.life) { g.gone = true; this.emit('fade', { p: { ...g.p } }); }
    }
    this.gems = this.gems.filter(g => !g.gone);
  }

  // ------------------------------------------------------------ what comes at you
  _director(dt) {
    this.clock += dt * (1 + T.flow.script * this.flow) * (this.giant ? T.giant.clock : 1);   // while the giant lives, it is the giant's turn
    while (this.script(this.next)[0] <= this.clock) { const [, kind, n, o] = this.script(this.next); if ((this.sea && this.sea.call(this, kind, o)) || (this.road && this.road.call(this, kind, n, o)) || (kind === 'shift' && this._shift(n))) this.next++; else this._call(kind, n, this.next++); }
    for (const o of this.omens) {
      o.t -= dt; if (o.t > 0) continue;
      // a crowd has a limit: small ones are let go, a big one waits for its place
      const live = this.sea || this.road ? this.skulls.reduce((n, s) => n + (s.kind === o.kind ? 1 : 0), 0) : o.kind === 'skull' ? this.skulls.length : o.kind === 'spider' ? this.spiders.length : o.kind === 'giant' ? (this.giant ? 1 : 0) : o.kind === 'worm' ? this.worms.reduce((n, w) => n + (w.whole ? 1 : 0), 0) : this.bigs.filter(b => b.kind === o.kind).length;
      if (live >= this.S.live[o.kind]) { if (o.kind === 'skull') o.done = true; else o.t = 0.5; continue; }
      if (arrive(this, o)) { o.done = true; if (!this.met[o.kind]) { this.met[o.kind] = true; this.emit('first', { kind: o.kind, p: o.p }); } } else o.t = 0.5;
    }
    this.omens = this.omens.filter(o => !o.done);
  }
  /** The floor rearranges itself, the same way for everybody: steps, a crown, or two plates gone. */
  _shift(n) {
    if (this.giant) return true; const D = this.disc, r = rng(4001 + n * 97), a = Math.floor(r() * 6), at = k => (a + k) % 6 + 1, how = n % 3; this.emit('shift', { how });
    if (how === 1) for (const k of [0, 2, 4]) D.send(this, at(k), PLATE.up, PLATE.warn + k * 0.12, 13); else if (how === 2) for (const k of [0, 3]) D.send(this, at(k), PLATE.sunk, PLATE.warn + 0.6, 10); else for (let k = 0; k < 6; k++) D.send(this, at(k), k === 2 ? PLATE.sunk : PLATE.up * (k % 2 ? 1 : 0.5), PLATE.warn + k * 0.16, 11); return true;
  }
  /** Say that something is coming, and from where. The place belongs to the script, not to chance. */
  _call(kind, n, index) {
    const r = rng(977 + index * 131), e = this.eye, ahead = M.atan2(-M.sin(this.p.yaw), -M.cos(this.p.yaw)), early = this.clock < this.S.ahead, camp = this.clock > 9 && this.p.still > 1.5, base = r() * 6.283;   // stand still and they come from the back
    for (let i = 0; i < n; i++) {
      const j = r() - 0.5, k = r(); let p;
      if (this.sea || this.road) p = (this.sea || this.road).place(this, { ahead, early, camp, base, i, n, j, k });
      else if (kind === 'skull') { const a = camp ? ahead + Math.PI + (i - (n - 1) / 2) * 0.5 : early ? ahead + (i - (n - 1) / 2) * 0.32 + j * 0.2 : base + (i - (n - 1) / 2) * 0.3, R = early ? 13 : DISC + 5; p = V3((early ? e.x : 0) + M.sin(a) * R, 1.8 + k * 2.4, (early ? e.z : 0) + M.cos(a) * R); }
      else {
        // a place on the ring: early the one you are looking at, later the script's own, or its far side if you stand there
        const ring = kind === 'giant' ? DISC : kind === 'worm' ? DISC + 13 : kind === 'brute' ? DISC + 4 : kind === 'squid' ? T.squid.ring : DISC - 1.5; let a = base + i * 2.6;
        if (early || !this.met[kind]) { let best = -9; for (let q = 0; q < 24; q++) { const b = q / 24 * 6.283, x = M.sin(b) * ring - e.x, z = M.cos(b) * ring - e.z, L = M.hypot(x, z), s = (x * M.sin(ahead) + z * M.cos(ahead)) / L - (L < 9 ? 2 : 0) + (this.bigs.some(g => M.hypot(g.p.x - M.sin(b) * ring, g.p.z - M.cos(b) * ring) < 4) ? -1 : 0); if (s > best) { best = s; a = b; } } }
        else if (M.hypot(M.sin(a) * ring - e.x, M.cos(a) * ring - e.z) < 8) a += Math.PI;
        if (kind === 'giant') a = Math.PI; p = V3(M.sin(a) * ring, 0, M.cos(a) * ring);
      }
      this.omens.push({ kind, p, t: 0.8 + i * 0.14, n: i }); this.emit('omen', { kind, p, n: i });
    }
  }
  skullAt(p, v = V3(), gem = null, kind = 'skull') { if (this.skulls.length >= this.S.live.skull) return null; const s = { id: ++this.id, kind, p, v, m: facing(sub(this.eye, p)), s: T[kind].scale, hp: T[kind].hp, hot: 0, stun: 0, t: this.rnd() * 9, born: 0, jaw: 0, gem: gem ?? ++this.skullN % T.skull.gemEvery === 0 }; this.skulls.push(s); this.emit('spawn', { p }); return s; }
  _skulls(dt) {
    const e = this.eye, S = this.road ? this.skulls.slice() : this.skulls, slow = 0.5 + 0.5 * Math.min(1, this.clock / 14);   // a slow first wave: time to find the trigger
    for (const s of S) {
      s.t += dt; s.born += dt; s.hot = Math.max(0, s.hot - dt * 5); if (s.ride) { this.sea.carry(this, s); continue; }
      const K = T[s.kind], low = this.sea ? this.sea.top(s.p.x, s.p.z) + K.r * 0.95 : this.disc ? this.disc.top(s.p.x, s.p.z) + 0.9 : 0;
      if (s.stun > 0) { s.stun -= dt; s.v.y += -15 * dt; s.p = mad(s.p, s.v, dt); const h = this.sea ? low : this.disc ? low - 0.1 : 0.8; if (s.p.y < h) { s.p.y = h; s.v.y = Math.abs(s.v.y) * 0.4; } s.m = spin(s.m, s.spin, dt * 9); if (this.road) this.road.skull(this, s, dt); continue; }
      const to = V3(e.x - s.p.x, e.y - 0.15 - s.p.y, e.z - s.p.z), L = len(to), sp = (K.speed + this.clock * (this.S.aged ?? K.aged)) * slow * (this.p.still > 1.5 ? K.hunt : 1);
      const side = norm(cross(to, UP)), w = M.sin(s.t * 1.7 + s.id) * clamp(L / 9, 0, 1) * 0.75, d = norm(mad(mad(norm(to), side, w), UP, M.sin(s.t * 2.3 + s.id * 2) * 0.25 * clamp(L / 8, 0, 1)));
      const k = Math.min(1, dt * (s.born < 0.8 ? 1.2 : 2.8)), v = s.v; v.x += (d.x * sp - v.x) * k; v.y += (d.y * sp - v.y) * k; v.z += (d.z * sp - v.z) * k;
      for (const o of S) if (o !== s) { const x = s.p.x - o.p.x, y = s.p.y - o.p.y, z = s.p.z - o.p.z, q = x * x + y * y + z * z, R = s.slot >= 0 || o.slot >= 0 ? 2.9 : 2; if (q < R * R && q > 1e-4) { const l = Math.sqrt(q), g = (R - l) / l * dt * 9; v.x += x * g; v.y += y * g; v.z += z * g; } }
      s.p = mad(s.p, v, dt); if (this.sea) { if (s.p.y < low) s.p.y = low; } else if (this.road) { if (this.road.skull(this, s, dt)) continue; } else if (s.p.y < low && M.hypot(s.p.x, s.p.z) < DISC) s.p.y = low; s.jaw += ((L < 5 ? 0.42 : 0.12) - s.jaw) * Math.min(1, dt * 6); s.m = facing(to, M.sin(s.t * 1.3) * 0.18 + w * 0.3);
    }
    if (this.road) this.skulls = this.skulls.filter(s => !s.dead);
  }
  _pieces(dt) {
    for (const q of this.pieces) { q.t += dt; q.life -= dt; q.v.y -= 13 * dt; q.p = mad(q.p, q.v, dt); if (!q.giant && q.p.y < 1.5 && M.hypot(q.p.x, q.p.z) < DISC) { q.p.y = 1.5; if (q.v.y < -3) this.emit('thud', { p: { ...q.p } }); q.v.y *= -0.25; q.v.x *= 0.7; q.v.z *= 0.7; q.w *= 0.6; } q.m = spin(q.m, q.ax, q.w * dt); }
    if (this.pieces.some(q => q.life <= 0)) { this.pieces = this.pieces.filter(q => q.life > 0); for (let i = 0; i < this.slots.length; i++) if (this.slots[i].busy && !this.pieces.some(q => q.slot === i) && !this.bigs.some(b => b.slot === i) && !this.spiders.some(b => b.slot === i)) this.slots[i].busy = false; }
  }

  // ------------------------------------------------------------ what touches you
  _touch() {
    if (this.road && !this.over) { this.road.touch(this); if (this.over) return; } const p = this.p; if (p.thread || p.mercy > 0) return; const e = this.eye, chest = V3(e.x, e.y - 0.7, e.z), near = q => Math.min(dist(q, e), dist(q, chest));
    for (const s of this.skulls) if (s.stun <= 0 && near(s.p) < (s.slot >= 0 ? 1.4 : 0.98)) { this._hurt(s.p, s.kind); if (s.slot >= 0) return; this._kill(s, norm(sub(s.p, e)), true); return; }
    for (const s of this.spiders) if (s.state !== 'down' && near(s.p) < 1.3) { this._hurt(s.p, 'spider'); return; }
    for (const w of this.worms) for (const l of w.links) if (near(l.p) < l.r + 0.12) { this._hurt(l.p, 'centipede'); return; }
    if (this.giant && (this.giant.state === 'bite')) for (const c of [e, chest]) if (headNear(this.giant, c) < 0.4) { this._hurt(this.giant.p, 'giant', V3(this.giant.in.x, 0, this.giant.in.z)); return; }
    for (const b of this.bigs) if (dist(b.p, e) < b.r + 0.6 && (b.kind !== 'palm' || b.fell)) { /* a hand hurts only while it strikes */ const V = this.slots[b.slot].V; for (const c of [e, chest]) { const q = toLocal(b, c); if (V.sample(q.x, q.y, q.z) * b.s < 0.34) { this._hurt(b.p, b.kind); return; } } }
  }
  _hurt(from, by, push) {
    // a hit throws the crowd off you: one mistake costs one hit, never two
    for (const s of this.skulls) { const d = sub(s.p, this.eye), L = len(d) || 1; if (L < T.shove) { const k = 5 + 7 * (1 - L / T.shove); s.stun = 0.9; s.v = V3(d.x / L * k, 4 + 3 * this.rnd(), d.z / L * k); s.spin = norm(V3(this.rnd() - .5, this.rnd() - .5, this.rnd() - .5)); } }
    const p = this.p, d = V3(p.feet.x - from.x, 0, p.feet.z - from.z), n = push || norm(d); p.hits--; p.mercy = T.mercy; p.v = V3(n.x * 13, 0, n.z * 13); p.vy = 4.5; p.dashT = 0; p.slam = null; this.flow *= 0.35; this.wounds.push([+this.t.toFixed(1), by]);
    this.emit('hurt', { d: V3(-n.x, 0, -n.z), by, left: p.hits }); if (p.hits <= 0) { this.over = 'dead'; this.by = by; this.emit('dead', { by }); }
  }

  /** What is close and outside your view, for the red at the edge: bearing from ahead, and how near. */
  behind(half = 0.8) {
    const e = this.eye, d = lookDir(this.p.yaw, 0), r = V3(M.cos(this.p.yaw), 0, -M.sin(this.p.yaw)), out = [];
    if (this.sea) for (const c of this.sea.crests) { const s = e.x * c.d.x + e.z * c.d.z - c.front, k = 1 - s / c.K.speed / 1.8; if (s < 0 || k <= 0) continue; const a = M.atan2(-c.d.x * r.x - c.d.z * r.z, -c.d.x * d.x - c.d.z * d.z); if (Math.abs(a) > half) out.push({ a, k, big: true, wave: true }); }
    for (const b of this.foes()) { if (b.stun > 0 || (b.kind === 'palm' && !b.mark && b.state !== 'draw' && !b.fell)) continue; const x = b.p.x - e.x, z = b.p.z - e.z, L = Math.max(0.1, M.hypot(x, b.p.y - e.y, z) - (b.kind === 'palm' ? 3 : b.r || 0.5)); if (L > 11) continue; const a = M.atan2(x * r.x + z * r.z, x * d.x + z * d.z); if (Math.abs(a) > half) out.push({ a, k: clamp(1 - L / 11, 0, 1), big: b.kind !== 'skull' }); }
    // one mark for each side of you, not one for every link of a centipede
    out.sort((x, y) => y.k - x.k); const keep = []; for (const o of out) if (keep.length < 4 && !keep.some(q => Math.abs(q.a - o.a) < 0.4)) keep.push(o); return keep;
  }
}
