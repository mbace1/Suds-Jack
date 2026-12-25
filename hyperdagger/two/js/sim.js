// two/sim.js — the rules of the 2.0 slice. No DOM, no GPU, no clock of its own:
// step(dt, input) moves the world and pushes events; the page draws and sounds
// them. That is what lets test/sim.mjs play it with bots in bare Node.
import { Volume } from './volume.js';

export const DISC = 13;
export const RUN = 60;

export const T = {
  eye: 1.6, speed: 10.4, accel: 12, friction: 7, airAccel: 3.4, cap: 20,
  gravity: -24, jumpV: 8.6, jumps: 2, coyote: 0.09, buffer: 0.12, hopWindow: 0.14, hopBoost: 1.08,
  dash: { speed: 32, time: 0.17, cd: 0.9, buffer: 0.2 },
  thread: { speed: 44, reach: 15, cone: 0.5, out: 19, lift: 4 },
  slam: { speed: 42, pitch: -0.42, minY: 0.7, window: 0.35, jump: 1.38 },
  gun: { rate: 22, speed: 66, life: 0.7, spread: 0.018, bite: 0.37, hole: 1.02, chord: 1.1 },
  hits: 3, mercy: 1.4,
  skull: { hp: 2, scale: 1.12, r: 0.86, speed: 6.2 },
  brute: { scale: 0.96, speed: 2.7, charge: 12.5, crumble: 0.42, open: 6, close: 1.4 },   // a hole you do not use heals shut
};

const V3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
const sub = (a, b) => V3(a.x - b.x, a.y - b.y, a.z - b.z);
const len = a => Math.hypot(a.x, a.y, a.z);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = a => { const l = len(a) || 1; return V3(a.x / l, a.y / l, a.z / l); };
const cross = (a, b) => V3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const mad = (a, b, k) => V3(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lookDir = (yaw, pitch) => { const c = Math.cos(pitch); return V3(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c); };

/** Body axes in the world, as nine numbers: x axis, y axis, z axis (z is the face). */
export function facing(dir, roll = 0) {
  const z = norm(dir); let x = cross(V3(0, 1, 0), z); x = len(x) < 1e-4 ? V3(1, 0, 0) : norm(x);
  const y = cross(z, x), c = Math.cos(roll), s = Math.sin(roll);
  return [x.x * c + y.x * s, x.y * c + y.y * s, x.z * c + y.z * s, y.x * c - x.x * s, y.y * c - x.y * s, y.z * c - x.z * s, z.x, z.y, z.z];
}
function spin(m, ax, a) {
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c, { x, y, z } = ax, o = new Array(9);
  const r = [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = r[j] * m[i * 3] + r[3 + j] * m[i * 3 + 1] + r[6 + j] * m[i * 3 + 2];
  return o;
}
export const toLocal = (b, p) => { const x = p.x - b.p.x, y = p.y - b.p.y, z = p.z - b.p.z, m = b.m, s = 1 / b.s; return V3((x * m[0] + y * m[1] + z * m[2]) * s, (x * m[3] + y * m[4] + z * m[5]) * s, (x * m[6] + y * m[7] + z * m[8]) * s); };
export const dirLocal = (b, d) => { const m = b.m; return V3(d.x * m[0] + d.y * m[1] + d.z * m[2], d.x * m[3] + d.y * m[4] + d.z * m[5], d.x * m[6] + d.y * m[7] + d.z * m[8]); };
export const toWorld = (b, q) => { const m = b.m, s = b.s; return V3(b.p.x + (q.x * m[0] + q.y * m[3] + q.z * m[6]) * s, b.p.y + (q.x * m[1] + q.y * m[4] + q.z * m[7]) * s, b.p.z + (q.x * m[2] + q.y * m[5] + q.z * m[8]) * s); };
export const dirWorld = (b, d) => { const m = b.m; return V3(d.x * m[0] + d.y * m[3] + d.z * m[6], d.x * m[1] + d.y * m[4] + d.z * m[7], d.x * m[2] + d.y * m[5] + d.z * m[8]); };

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Split a baked file (distance, value, distance, value...) into a Volume and its colours. */
export function kindFrom(bytes, meta) {
  const n = meta.nx * meta.ny * meta.nz, dist = new Uint8Array(n), val = new Uint8Array(n);
  for (let i = 0; i < n; i++) { dist[i] = bytes[i * 2]; val[i] = bytes[i * 2 + 1]; }
  const V = new Volume(meta.nx, meta.ny, meta.nz, meta.cell, meta.band, dist);
  return { V, val, meta, solid: V.solidCount(), r: Math.hypot(...meta.ext) / 2 };
}

/** The sculpts travel as text: some hosts refuse to serve a bare binary file. */
export const unpack = file => Uint8Array.from(atob(file.bytes), c => c.charCodeAt(0));

export const SLOTS = 3;

export class Sim {
  constructor(kinds, seed = 7) { this.kinds = kinds; this.slots = []; for (let i = 0; i < SLOTS; i++) this.slots.push({ V: kinds.brute.V.clone(), dirty: null, whole: true, used: 0 }); this.reset(seed); }

  reset(seed = 7) {
    this.rnd = rng(seed); this.t = 0; this.over = null; this.events = [];
    this.p = { feet: V3(0, 0, 6), v: V3(), vy: 0, yaw: 0, pitch: 0, jumps: T.jumps, coyote: 0, buf: 0, landed: 9, dashT: 0, dashCd: 0, dashBuf: 0, dashDir: V3(0, 0, -1), thread: null, slam: null, slamT: 9, duck: 0, mercy: 0, hits: T.hits, still: 0, air: 0 };
    this.bolts = []; this.skulls = []; this.brutes = []; this.pieces = []; this.fireT = 0; this.flow = 0; this.peak = 0;
    this.nextSkull = 5; this.nextBrute = 7.5; this.bruteN = 0; this.firstWave = false; this.id = 0; this.hitStop = 0;
    this.stats = { holes: 0, opened: 0, skulls: 0, air: 0, slams: 0, thrown: 0, crumbled: 0, shots: 0 };
  }

  get eye() { const p = this.p; return V3(p.feet.x, p.feet.y + T.eye - p.duck, p.feet.z); }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  gain(k) { this.flow = clamp(this.flow + k, 0, 1); this.peak = Math.max(this.peak, this.flow); }

  step(dt, inp) {
    if (this.over) { this._pieces(dt); return; }
    // a breath of held time on the split, so the eye gets the picture; the clock still runs
    this.t += dt;
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.25; }
    const p = this.p; p.yaw = inp.yaw; p.pitch = inp.pitch;
    this._player(dt, inp); this._gun(dt, inp); this._bolts(dt); this._director(dt); this._skulls(dt); this._brutes(dt); this._pieces(dt); this._touch();
    const moving = Math.hypot(p.v.x, p.v.z) > 3 || p.dashT > 0 || p.thread; p.still = moving ? 0 : p.still + dt;
    this.flow = clamp(this.flow - dt * (p.still > 0.7 ? 0.2 : 0.034), 0, 1);
    if (this.t >= RUN && !this.over) { this.over = 'done'; this.emit('done'); }
  }

  // ------------------------------------------------------------ the body
  _player(dt, inp) {
    const p = this.p, f = p.feet;
    p.mercy = Math.max(0, p.mercy - dt); p.dashCd -= dt; p.slamT += dt; p.landed += dt; p.duck = Math.max(0, p.duck - dt * 5);
    if (inp.jump) p.buf = T.buffer; else p.buf = Math.max(0, p.buf - dt);
    if (inp.dash || inp.flick) { p.dashBuf = T.dash.buffer; p.flick = inp.flick || null; } else p.dashBuf = Math.max(0, p.dashBuf - dt);
    if (p.thread) { this._threading(dt); return; }

    const fwd = V3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), right = V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    const mv = inp.move || { x: 0, y: 0 }, ml = Math.min(1, Math.hypot(mv.x, mv.y));
    const wish = ml > 0.05 ? norm(mad(V3(right.x * mv.x, 0, right.z * mv.x), fwd, mv.y)) : null;

    if (p.dashBuf > 0 && (p.dashCd <= 0 || this._tunnelAhead())) {
      p.dashBuf = 0; const hole = this._tunnelAhead();
      if (hole) { this._enter(hole); return; }
      if (f.y > T.slam.minY && p.pitch < T.slam.pitch) { p.slam = { from: f.y }; p.dashT = 0; p.dashCd = 0.45; this.emit('dive'); }
      else {
        const d = p.flick ? norm(mad(V3(right.x * p.flick.x, 0, right.z * p.flick.x), fwd, -p.flick.y)) : wish || fwd;
        p.dashDir = d; p.dashT = T.dash.time; p.dashCd = T.dash.cd; p.vy = Math.max(p.vy, 0); this.emit('dash', { d });
      }
    }
    if (p.slam) {
      f.y -= T.slam.speed * dt; f.x += p.v.x * dt * 0.4; f.z += p.v.z * dt * 0.4;
      if (f.y <= 0) { f.y = 0; this._land(p.slam.from); p.slam = null; }
      this._rim(); return;
    }

    let ground = f.y <= 0.001 && p.vy <= 0;
    if (ground) { p.coyote = T.coyote; p.jumps = T.jumps; p.air = 0; } else { p.air += dt; const had = p.coyote > 0; p.coyote -= dt; if (had && p.coyote <= 0 && p.jumps === T.jumps) p.jumps--; }
    if (p.buf > 0 && p.jumps > 0) {
      const sp = Math.hypot(p.v.x, p.v.z), hop = ground && p.landed < T.hopWindow && sp > T.speed * 0.8;
      p.vy = T.jumpV * (p.slamT < T.slam.window ? T.slam.jump : 1); p.buf = 0; p.jumps--; p.coyote = 0; ground = false;
      if (hop) { const k = Math.min(T.cap, sp * T.hopBoost) / sp; p.v.x *= k; p.v.z *= k; this.gain(0.02); }
      this.emit('jump', { hop, big: p.slamT < T.slam.window });
    }
    if (ground) { const k = Math.max(0, 1 - T.friction * dt); p.v.x *= k; p.v.z *= k; }
    if (wish) { const w = T.speed * ml, add = w - dot(p.v, wish); if (add > 0) p.v = mad(p.v, wish, Math.min(add, (ground ? T.accel : T.airAccel) * dt * w)); }
    const sp = Math.hypot(p.v.x, p.v.z); if (sp > T.cap) { p.v.x *= T.cap / sp; p.v.z *= T.cap / sp; }
    if (p.dashT > 0) { p.dashT -= dt; f.x += p.dashDir.x * T.dash.speed * dt; f.z += p.dashDir.z * T.dash.speed * dt; }
    f.x += p.v.x * dt; f.z += p.v.z * dt;
    p.vy += T.gravity * dt * (p.dashT > 0 ? 0.2 : 1); const was = f.y; f.y += p.vy * dt;
    if (f.y < 0) { f.y = 0; if (was > 0.001) { p.landed = 0; this.emit('land', { v: -p.vy }); } p.vy = 0; }
    this._rim();
  }

  _rim() { const f = this.p.feet, r = Math.hypot(f.x, f.z), max = DISC - 0.7; if (r > max) { const nx = f.x / r, nz = f.z / r, out = this.p.v.x * nx + this.p.v.z * nz; f.x = nx * max; f.z = nz * max; if (out > 0) { this.p.v.x -= nx * out; this.p.v.z -= nz * out; } } }

  _land(from) {
    const p = this.p, power = clamp(from / 3, 0.45, 1.4), R = 3 + 2.7 * power; let n = 0;
    for (const s of this.skulls) { const dx = s.p.x - p.feet.x, dz = s.p.z - p.feet.z, d = Math.hypot(dx, dz); if (d < R && s.p.y < 4.2 && s.stun <= 0) { s.stun = 1.9; s.v = V3(dx / (d || 1) * 3, 9 + 3 * power, dz / (d || 1) * 3); s.spin = norm(V3(this.rnd() - .5, this.rnd() - .5, this.rnd() - .5)); n++; } }
    for (const b of this.brutes) { const d = Math.hypot(b.p.x - p.feet.x, b.p.z - p.feet.z); if (d < R + 1.5) { b.stun = Math.max(b.stun, 0.8); b.state = 'stalk'; b.clock = 1.6; } }
    p.slamT = 0; p.vy = 0; p.mercy = Math.max(p.mercy, 0.25); this.stats.slams++; this.stats.thrown += n; if (n) this.gain(0.04 + 0.03 * n);
    this.emit('slam', { p: V3(p.feet.x, 0, p.feet.z), R, power, n });
  }

  // ------------------------------------------------------------ the hole
  /** The open tunnel you are looking at, if a dash would take it. */
  _tunnelAhead() {
    const e = this.eye, d = lookDir(this.p.yaw, this.p.pitch); let best = null, score = T.thread.cone;
    for (const b of this.brutes) if (b.hole && !b.dead) {
      const A = toWorld(b, b.hole.a), B = toWorld(b, b.hole.b), near = len(sub(A, e)) < len(sub(B, e)) ? [A, B] : [B, A];
      const to = sub(near[0], e), L = len(to); if (L > T.thread.reach) continue;
      const ang = L < 2.5 ? Math.min(0.2, Math.acos(clamp(dot(norm(to), d), -1, 1))) : Math.acos(clamp(dot(norm(to), d), -1, 1));
      // you must be on the hole's own side: from the flank there is only skull in the way
      const ax = norm(sub(near[1], near[0])); if (dot(ax, norm(sub(near[1], e))) < 0.55) continue;
      if (ang < score) { score = ang; best = { b, a: near[0], c: near[1] }; }
    }
    return best;
  }
  _enter(h) {
    const p = this.p, e = this.eye, ax = norm(sub(h.c, h.a)); const out = mad(h.c, ax, 2.2), r = Math.hypot(out.x, out.z), max = DISC - 0.8; if (r > max) { out.x *= max / r; out.z *= max / r; }
    p.thread = { path: [e, h.a, h.c, out], i: 0, b: h.b, ax, cut: false }; p.slam = null; p.dashT = 0; this.emit('enter', { d: ax });
    h.b.held = true;
  }
  _threading(dt) {
    const p = this.p, th = p.thread; let go = T.thread.speed * dt, e = this.eye;
    p.mercy = Math.max(p.mercy, 0.35);
    while (go > 0 && th.i < 3) { const to = sub(th.path[th.i + 1], e), L = len(to); if (L <= go) { e = th.path[++th.i]; go -= L; if (th.i === 1 && !th.cut) { th.cut = true; this._split(th.b, th.ax); } } else { e = mad(e, to, go / L); go = 0; } }
    p.feet = V3(e.x, Math.max(0, e.y - T.eye), e.z); p.duck = clamp(T.eye - e.y, 0, 1.3);
    for (const s of this.skulls) if (!s.dead && len(sub(s.p, e)) < 2) this._kill(s, th.ax, true);
    if (th.i >= 3) { p.v = V3(th.ax.x * T.thread.out, 0, th.ax.z * T.thread.out); p.vy = T.thread.lift; p.jumps = T.jumps; p.dashCd = 0; p.dashBuf = 0; p.thread = null; this._rim(); this.emit('through'); }
  }
  _split(b, ax) {
    b.dead = true; this.stats.holes++; this.gain(0.34); this.hitStop = 0.22;
    const side = norm(cross(ax, V3(0, 1, 0))), nl = dirLocal(b, side), c = b.hole.a, w = dot(nl, c);
    for (const k of [1, -1]) this.pieces.push({ slot: b.slot, p: { ...b.p }, m: b.m.slice(), s: b.s, cut: [nl.x * -k, nl.y * -k, nl.z * -k, -w * k], v: V3(side.x * 6.5 * k + ax.x * 2, 4.5, side.z * 6.5 * k + ax.z * 2), ax: norm(mad(ax, V3(0, 1, 0), 0.4 * k)), w: 2.1 * k, life: 2.2, t: 0 });
    this.slots[b.slot].used = 2; this.emit('split', { p: { ...b.p }, d: ax, side }); this._after();
  }
  _after() { this.brutes = this.brutes.filter(b => !b.dead); this.nextBrute = this.t + Math.max(1.6, 4.6 - 3 * this.flow); }

  // ------------------------------------------------------------ the gun
  _gun(dt, inp) {
    this.fireT -= dt; if (!inp.fire || this.p.thread) { this.fireT = Math.max(this.fireT, 0); return; }
    while (this.fireT <= 0) {
      this.fireT += 1 / T.gun.rate; const e = this.eye, d0 = lookDir(this.p.yaw, this.p.pitch), aim = this._aim(e, d0, inp.assist);
      const x = V3(Math.cos(this.p.yaw), 0, -Math.sin(this.p.yaw)), y = cross(x, d0), q = T.gun.spread, a = this.rnd() * 6.283, r = Math.sqrt(this.rnd()) * q;
      const from = mad(mad(mad(e, x, 0.26), y, -0.2), d0, 0.7); let d = norm(sub(aim, from)); d = norm(mad(mad(d, x, Math.cos(a) * r), y, Math.sin(a) * r));
      this.bolts.push({ p: from, q: { ...from }, d, life: T.gun.life, seen: null }); this.stats.shots++; this.emit('fire', { d });
    }
  }
  /** Where the eye's ray lands, so shots leave the hand and still arrive at the crosshair. */
  _aim(e, d, assist) {
    let t = 26;
    if (assist) { let best = 0.11, to = null; for (const s of this.skulls) { const v = sub(s.p, e), L = len(v); if (L > 24) continue; const a = Math.acos(clamp(dot(v, d) / L, -1, 1)) - Math.min(0.05, 0.5 / L); if (a < best) { best = a; to = s.p; } } if (to) return to; }
    for (const s of this.skulls) { const v = sub(s.p, e), b = dot(v, d); if (b > 0 && dot(v, v) - b * b < 1) t = Math.min(t, b); }
    for (const b of this.brutes) { const h = this._ray(b, e, d, t); if (h > 0) t = Math.min(t, h); }
    if (d.y < -0.02) t = Math.min(t, -e.y / d.y); return mad(e, d, Math.max(3, t));
  }
  _ray(b, o, d, tmax) { const V = this.slots[b.slot].V, q = toLocal(b, o), e = dirLocal(b, d), t = V.march(q.x, q.y, q.z, e.x, e.y, e.z, tmax / b.s, 0.004, 90); return t < 0 ? -1 : t * b.s; }

  _bolts(dt) {
    for (const o of this.bolts) {
      o.life -= dt; o.q = { ...o.p }; const step = T.gun.speed * dt; let hit = step, who = null;
      for (const s of this.skulls) { const v = sub(s.p, o.p), b = clamp(dot(v, o.d), 0, step), q = mad(o.p, o.d, b), R = T.skull.r + 0.12; const d2 = len(sub(s.p, q)); if (d2 < R && b < hit) { hit = b; who = s; } }
      for (const b of this.brutes) {
        const h = this._ray(b, o.p, o.d, step + 0.05); if (h >= 0 && h < hit) { hit = h; who = b; }
        if (!b.hole && o.seen !== b.id && len(sub(b.p, o.p)) < b.r + 1) { o.seen = b.id; this._through(b, o); }
      }
      if (o.d.y < 0 && o.p.y + o.d.y * hit < 0) { hit = -o.p.y / o.d.y; who = 'floor'; }
      o.p = mad(o.p, o.d, hit);
      if (who === 'floor') { o.life = 0; this.emit('chip', { p: { ...o.p }, d: o.d }); }
      else if (who && who.kind === 'skull') { o.life = 0; who.hp--; who.hot = 1; who.v = mad(who.v, o.d, 2.6); if (who.hp <= 0) this._kill(who, o.d); else this.emit('hit', { p: { ...o.p }, d: o.d }); }
      else if (who) { o.life = 0; this._carve(who, o); }
    }
    this.bolts = this.bolts.filter(o => o.life > 0);
  }

  _carve(b, o) {
    const slot = this.slots[b.slot], q = toLocal(b, o.p), d = dirLocal(b, o.d), r = T.gun.bite / b.s;
    const n = slot.V.cutSphere(q.x + d.x * r * 0.35, q.y + d.y * r * 0.35, q.z + d.z * r * 0.35, r, 0.16, this.stats.shots * 1.7);
    this._dirty(slot); b.lost += n; b.hot = 1; b.at = q; b.p = mad(b.p, V3(o.d.x, 0, o.d.z), 0.02);
    if (!b.line) b.line = { p: q, n: 1 }; else { const l = b.line, k = Math.max(0.06, 1 / ++l.n); l.p = mad(l.p, sub(q, l.p), k); }
    this.emit('carve', { p: { ...o.p }, d: o.d, n });
    if (b.lost / this.kinds.brute.solid > T.brute.crumble) { b.dead = true; this.stats.crumbled++; this.gain(0.08); this.emit('crumble', { p: { ...b.p }, d: o.d }); this._after(); }
  }
  _dirty(slot) { const t = slot.V.touched, d = slot.dirty; slot.dirty = d ? [Math.min(d[0], t[0]), Math.min(d[1], t[1]), Math.min(d[2], t[2]), Math.max(d[3], t[3]), Math.max(d[4], t[4]), Math.max(d[5], t[5])] : t.slice(); }

  /** A shot that crosses the body and meets nothing, where the sculpt was solid: that IS the hole. */
  _through(b, o) {
    if (b.line === null) return; const slot = this.slots[b.slot], K = this.kinds.brute.V, q = toLocal(b, o.p), d = dirLocal(b, o.d), far = b.r * 2.2 / b.s;
    if (slot.V.march(q.x, q.y, q.z, d.x, d.y, d.z, far, 0.004, 96) >= 0) return;
    const st = K.cell; let chord = 0; for (let t = 0; t < far; t += st) if (K.sample(q.x + d.x * t, q.y + d.y * t, q.z + d.z * t) < 0) chord += st;
    if (chord * b.s < T.gun.chord) return;
    // it has to be a hole and not a notch: the sculpt goes on past the tunnel's wall, on most sides
    const c = b.line.p, k = dot(sub(c, q), d), mid = mad(q, d, k), use = len(sub(c, mid)) * b.s < 0.9 ? mad(mid, sub(c, mid), 0.7) : mid;
    const u = norm(Math.abs(d.y) > 0.9 ? cross(d, V3(1, 0, 0)) : cross(d, V3(0, 1, 0))), v = cross(d, u), R = T.gun.hole / b.s; let ring = 0;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, w = mad(mad(use, u, Math.cos(a) * R * 1.25), v, Math.sin(a) * R * 1.25); let deep = 0; for (let t = -far / 2; t < far / 2; t += st * 2) if (K.sample(w.x + d.x * t, w.y + d.y * t, w.z + d.z * t) < 0) deep++; if (deep * st * 2 * b.s > 0.35) ring++; }
    if (ring < 7) return;
    let t0 = far, t1 = -far; for (let t = -far; t < far; t += st) if (K.sample(use.x + d.x * t, use.y + d.y * t, use.z + d.z * t) < R * 0.4) { t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    const a = mad(use, d, t0 - 0.25 / b.s), e = mad(use, d, t1 + 0.25 / b.s);
    slot.V.cutCapsule(a.x, a.y, a.z, e.x, e.y, e.z, R, 0.1, b.id); this._dirty(slot);
    b.hole = { a, b: e, r: T.gun.hole, t: 0 }; b.stun = 1.3; b.state = 'stalk'; b.clock = 2.4; this.stats.opened++; this.gain(0.1);
    this.emit('open', { p: toWorld(b, a), q: toWorld(b, e), d: o.d });
  }

  _kill(s, d, swept) {
    s.dead = true; this.stats.skulls++; const air = s.stun > 0 || this.p.feet.y > 1.2; if (air) this.stats.air++;
    this.gain(air ? 0.075 : 0.045); this.emit('kill', { p: { ...s.p }, d, air, swept }); this.skulls = this.skulls.filter(x => !x.dead);
  }

  // ------------------------------------------------------------ what comes at you
  _place(front, dist, y) { const e = this.eye, base = Math.atan2(-Math.sin(this.p.yaw), -Math.cos(this.p.yaw)), a = base + (this.rnd() - .5) * front; let x = e.x + Math.sin(a) * dist, z = e.z + Math.cos(a) * dist; const r = Math.hypot(x, z), m = DISC + 5; if (r > m) { x *= m / r; z *= m / r; } return V3(x, y, z); }
  _skullAt(p) { this.skulls.push({ id: ++this.id, kind: 'skull', p, v: V3(0, 0, 0), m: facing(sub(this.eye, p)), s: T.skull.scale, hp: T.skull.hp, hot: 0, stun: 0, t: this.rnd() * 9, born: 0, jaw: 0 }); this.emit('spawn', { p }); }
  _director(dt) {
    const f = this.flow, cap = Math.min(12, 4 + f * 5 + this.t / 14);
    if (!this.firstWave) { this.firstWave = true; const e = this.eye; for (const x of [-4, 0, 4]) this._skullAt(V3(e.x + x, 2.2 + Math.abs(x) * 0.2, e.z - 15)); }
    // stand still and they come from the back
    if (this.t > this.nextSkull) { if (this.skulls.length < cap) { const behind = this.t > 14 && this.rnd() < (this.p.still > 2 ? 0.9 : 0.2 + 0.2 * f); this._skullAt(this._place(behind ? 6.28 : 2.2, 15, 1.4 + this.rnd() * 3)); } this.nextSkull = this.t + (2.1 - 1.25 * f - this.t * 0.008) * (0.8 + this.rnd() * 0.4) * (this.p.still > 2 ? 0.6 : 1); }
    const want = this.t > 40 ? 2 : 1;
    if (this.t > this.nextBrute && this.brutes.length < want) {
      const free = this.slots.findIndex((s, i) => !this.brutes.some(b => b.slot === i) && !this.pieces.some(q => q.slot === i)); if (free < 0) return;
      const slot = this.slots[free], K = this.kinds.brute; slot.V = K.V.clone(); slot.whole = true; slot.dirty = null;
      const p = this._place(this.bruteN ? 1.7 : 0.5, 15, 3.1); this.bruteN++; this.nextBrute = this.t + 6;
      this.brutes.push({ id: ++this.id, kind: 'brute', slot: free, p, m: facing(sub(this.eye, p)), s: T.brute.scale, r: K.r * T.brute.scale, state: 'stalk', clock: this.bruteN > 1 ? 3 : 4.2, stun: 0, lost: 0, hot: 0, hole: null, line: null, face: norm(sub(this.eye, p)), born: 0, flare: 0, at: V3() });
      this.emit('brute', { p, n: this.bruteN });
    }
  }
  _skulls(dt) {
    const e = this.eye;
    for (const s of this.skulls) {
      s.t += dt; s.born += dt; s.hot = Math.max(0, s.hot - dt * 5);
      if (s.stun > 0) { s.stun -= dt; s.v.y += -15 * dt; s.p = mad(s.p, s.v, dt); if (s.p.y < 0.8) { s.p.y = 0.8; s.v.y = Math.abs(s.v.y) * 0.4; } s.m = spin(s.m, s.spin, dt * 9); continue; }
      const to = sub(V3(e.x, e.y - 0.15, e.z), s.p), L = len(to), sp = (T.skull.speed + 2.4 * this.flow + this.t * 0.02) * (0.5 + 0.5 * Math.min(1, this.t / 14));   // a slow first wave: time to find the trigger
      const side = norm(cross(to, V3(0, 1, 0))), w = Math.sin(s.t * 1.7 + s.id) * clamp(L / 9, 0, 1) * 0.75; let d = norm(mad(mad(norm(to), side, w), V3(0, 1, 0), Math.sin(s.t * 2.3 + s.id * 2) * 0.25 * clamp(L / 8, 0, 1)));
      const want = V3(d.x * sp, d.y * sp, d.z * sp); s.v = mad(s.v, sub(want, s.v), Math.min(1, dt * 2.8));
      for (const o of this.skulls) if (o !== s) { const g = sub(s.p, o.p), q = len(g); if (q < 2 && q > 0.01) s.v = mad(s.v, g, (2 - q) / q * dt * 9); }
      s.p = mad(s.p, s.v, dt); if (s.p.y < 0.9) s.p.y = 0.9; s.jaw += ((L < 5 ? 0.42 : 0.12) - s.jaw) * Math.min(1, dt * 6); s.m = facing(to, Math.sin(s.t * 1.3) * 0.18 + w * 0.3);
    }
  }
  _brutes(dt) {
    const e = this.eye;
    for (const b of this.brutes) {
      b.born += dt; b.hot = Math.max(0, b.hot - dt * 3); if (b.hole && !b.held) this._heal(b, dt); b.flare += ((b.state === 'wind' ? 1 : b.state === 'charge' ? 0.8 : 0) - b.flare) * Math.min(1, dt * 7);
      if (b.held) continue; const to = sub(e, b.p), flat = Math.hypot(to.x, to.z), dir = V3(to.x / (flat || 1), 0, to.z / (flat || 1)); let sway = 0;
      if (b.stun > 0) { b.stun -= dt; sway = Math.sin(b.born * 22) * 0.05 * clamp(b.stun, 0, 1); }
      else {
        b.clock -= dt * (this.p.still > 1 ? 2.2 : 1); const pace = 1 + 0.35 * this.flow + (b.angry ? 0.25 : 0);
        if (b.state === 'stalk') { const go = flat > 5.5 ? T.brute.speed * pace * (flat > 14 ? 2.6 : 1) : flat < 4 ? -1.6 : 0.3; b.p = mad(b.p, dir, go * dt); if (b.clock <= 0 && flat < 13) { b.state = 'wind'; b.clock = this.bruteN > 1 ? 0.75 : 0.95; this.emit('wind', { p: { ...b.p } }); } }
        else if (b.state === 'wind') { b.p = mad(b.p, dir, -1.4 * dt); if (b.clock <= 0) { b.state = 'charge'; b.clock = 0.85; b.go = dir; this.emit('charge', { p: { ...b.p } }); } }
        else if (b.state === 'charge') { b.p = mad(b.p, b.go, T.brute.charge * pace * dt); if (b.clock <= 0 || Math.hypot(b.p.x, b.p.z) > DISC - 2.2) { b.state = 'stalk'; b.clock = (b.angry ? 1.5 : 2.6) - this.flow; } }
      }
      { const r = Math.hypot(b.p.x, b.p.z), max = Math.max(DISC - 2, DISC + 5 - b.born * 4); if (r > max) { b.p.x *= max / r; b.p.z *= max / r; } }
      b.p.y = 3.05 + Math.sin(b.born * 1.6) * 0.14 + clamp(1 - b.born, 0, 1) * -5;
      // it turns to face you, but slower than you can run round it; once it is open the hole stays yours to line up with
      const k = b.state === 'charge' ? 0.5 : b.stun > 0 ? 0.6 : 2.6; b.face = norm(mad(b.face, sub(V3(dir.x, 0, dir.z), b.face), Math.min(1, dt * k)));
      const lean = b.state === 'wind' ? 0.2 : b.state === 'charge' ? -0.28 : 0; b.m = facing(V3(b.face.x, lean, b.face.z), Math.sin(b.born * 1.1) * 0.05 + sway);
    }
  }
  /** An unused hole closes: the sculpt grows back round a tunnel that narrows, and the brute wakes angry. */
  _heal(b, dt) {
    const h = b.hole, slot = this.slots[b.slot], was = h.k; h.t += dt; const k = clamp((h.t - T.brute.open) / T.brute.close, 0, 1); if (k <= 0) return;
    if (Math.floor(k * 8) === Math.floor((was || 0) * 8) && k < 1) { h.k = k; return; } h.k = k; slot.V.data.set(this.kinds.brute.V.data); slot.V.version++;
    if (k < 1) { const R = h.r / b.s * Math.sqrt(1 - k); slot.V.cutCapsule(h.a.x, h.a.y, h.a.z, h.b.x, h.b.y, h.b.z, R, 0.1, b.id); h.r1 = R; }
    else { b.hole = null; b.lost = 0; b.line = null; b.angry = true; b.state = 'wind'; b.clock = 0.6; this.emit('shut', { p: { ...b.p } }); }
    slot.dirty = [0, 0, 0, slot.V.nx - 1, slot.V.ny - 1, slot.V.nz - 1];
  }
  _pieces(dt) {
    for (const q of this.pieces) { q.t += dt; q.life -= dt; q.v.y -= 13 * dt; q.p = mad(q.p, q.v, dt); if (q.p.y < 1.5 && Math.hypot(q.p.x, q.p.z) < DISC) { q.p.y = 1.5; if (q.v.y < -3) this.emit('thud', { p: { ...q.p } }); q.v.y *= -0.25; q.v.x *= 0.7; q.v.z *= 0.7; q.w *= 0.6; } q.m = spin(q.m, q.ax, q.w * dt); }
    this.pieces = this.pieces.filter(q => q.life > 0);
  }

  // ------------------------------------------------------------ what touches you
  _touch() {
    const p = this.p; if (p.thread || p.mercy > 0) return; const e = this.eye, chest = V3(e.x, e.y - 0.7, e.z);
    for (const s of this.skulls) if (s.stun <= 0 && Math.min(len(sub(s.p, e)), len(sub(s.p, chest))) < 0.98) { this._hurt(s.p, 'skull'); this._kill(s, norm(sub(s.p, e)), true); return; }
    for (const b of this.brutes) if (len(sub(b.p, e)) < b.r + 0.6) { const V = this.slots[b.slot].V; for (const c of [e, chest]) { const q = toLocal(b, c); if (V.sample(q.x, q.y, q.z) * b.s < 0.34) { this._hurt(b.p, 'brute'); return; } } }
  }
  _hurt(from, by) {
    const p = this.p, d = V3(p.feet.x - from.x, 0, p.feet.z - from.z), n = norm(d); p.hits--; p.mercy = T.mercy; p.v = V3(n.x * 13, 0, n.z * 13); p.vy = 4.5; p.dashT = 0; p.slam = null; this.flow *= 0.35;
    this.emit('hurt', { d: V3(-n.x, 0, -n.z), by, left: p.hits }); if (p.hits <= 0) { this.over = 'dead'; this.by = by; this.emit('dead', { by }); }
  }

  /** What is close and outside your view, for the red at the edge: bearing from ahead, and how near. */
  behind(half = 0.8) {
    const e = this.eye, d = lookDir(this.p.yaw, 0), r = V3(Math.cos(this.p.yaw), 0, -Math.sin(this.p.yaw)), out = [];
    for (const b of [...this.skulls, ...this.brutes]) { if (b.stun > 0) continue; const v = sub(b.p, e), L = Math.max(0.1, Math.hypot(v.x, v.z) - (b.r || 0.5)), a = Math.atan2(dot(v, r), dot(v, d)); if (Math.abs(a) > half && L < 11) out.push({ a, k: clamp(1 - L / 11, 0, 1), big: b.kind === 'brute' }); }
    return out.sort((x, y) => y.k - x.k).slice(0, 4);
  }
}
