// The rules of the room. No three.js, no DOM: tests drive this through the same
// intent object the keyboard, pad and touch controls fill in.
import { WEAPONS } from '../content/weapons.js?v=2';
import { VERSIONS } from '../content/versions.js?v=2';
import { ENEMIES, PATTERNS, WAVES, ROOM } from '../content/enemies.js?v=2';
import { PARTS, MAX_LEVEL } from '../content/parts.js?v=2';

// Movement carried over from SKLTR, where it was already tuned.
export const MOVE = { speed: 8.8, sprint: 1.45, accel: 30, airAccel: 7, dashSpeed: 35, dashTime: 0.22, dashCD: 0.8,
  iframe: 0.3, jump: 11, gravUp: 24, gravDown: 34, apexBand: 2.5, apexHang: 0.55, coyote: 0.1, buffer: 0.12, stepUp: 0.35 };
export const BODY = { h: 1.8, r: 0.42, muzzle: 1.2 };
export const CAM = { back: 5.9, up: 2.45, side: 1.55 };
const PARRY = 0.2, GUARD_ARC = 1.25, FLURRY = { time: 1.7, slow: 0.14, bonus: 2 }, MAX_ATTACKERS = 2;
export const COLOUR_MAX = 5;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
// yaw 0 looks to -z; positive yaw turns left.
export const dirOf = yaw => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });
export const yawOf = (x, z) => Math.atan2(-x, -z);
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Shortest distance between moving point p0->p1 and a fixed point.
function segPoint(ax, ay, az, bx, by, bz, x, y, z) {
  const vx = bx - ax, vy = by - ay, vz = bz - az, l = vx * vx + vy * vy + vz * vz;
  const t = l < 1e-9 ? 0 : clamp(((x - ax) * vx + (y - ay) * vy + (z - az) * vz) / l, 0, 1);
  return Math.hypot(ax + vx * t - x, ay + vy * t - y, az + vz * t - z);
}
export const emptyIntent = () => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, fire: false, guard: false, dash: false, jump: false, melee: false, swap: 0, assist: 0.985, autoFire: false });

export class Sim {
  constructor(versionId = 'simple', { seed = 7, waves = WAVES } = {}) {
    this.version = VERSIONS.find(v => v.id === versionId); this.waves = waves; this.rand = rng(seed);
    this.time = 0; this.state = 'playing'; this.events = []; this.enemies = []; this.shots = []; this.wave = -1; this.waveT = 0.8; this.slow = 0; this.nextId = 1; this.pills = []; this.pillT = 0; this.trail = []; this.offerRand = rng(seed * 31 + 5);
    this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, face: 0, hp: 100, maxHp: 100, ground: true, coyote: 0, jumpBuf: 0, airJump: true,
      dash: 0, dashX: 0, dashZ: 0, dashCD: 0, iframe: 0, tagged: new Set(), fireT: 0, faceHold: 0, swing: null, chain: 0, chainT: 0, swingBuf: 0,
      guard: false, guardT: 0, hurtT: 0, weapon: 0, colour: 0, parts: {}, spare: 0, spareT: 0, ward: 0, wardT: 0, inkT: 0, target: null, stride: 0 };
    this.stats = { version: versionId, time: 0, moving: 0, dashes: 0, dashDodges: 0, gunKills: 0, pillKills: 0, meleeKills: 0, finishes: 0, hits: 0, hitsWhileSwinging: 0, parries: 0, flurries: 0, nearMisses: 0, waves: 0, won: false, pills: [], weaponTime: {} };
  }
  get weapon() { return WEAPONS[this.version.weapons[this.p.weapon]]; }
  get weaponId() { return this.version.weapons[this.p.weapon]; }
  emit(t, o = {}) { this.events.push({ t, ...o }); }

  // ---- world ----
  heightAt(x, z, pad = 0) { let h = 0; for (const b of ROOM.blocks) if (Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad) h = Math.max(h, b.h); return h; }
  // Push a circle out of any block whose top is above its feet.
  pushOut(o, r, feet) {
    for (const b of ROOM.blocks) {
      if (feet >= b.h - MOVE.stepUp) continue;
      const nx = clamp(o.x, b.x - b.w / 2, b.x + b.w / 2), nz = clamp(o.z, b.z - b.d / 2, b.z + b.d / 2), dx = o.x - nx, dz = o.z - nz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-5) { o.x = nx + dx / d * r; o.z = nz + dz / d * r; continue; }
      const px = b.w / 2 + r - Math.abs(o.x - b.x), pz = b.d / 2 + r - Math.abs(o.z - b.z);
      if (px < pz) o.x = b.x + Math.sign(o.x - b.x || 1) * (b.w / 2 + r); else o.z = b.z + Math.sign(o.z - b.z || 1) * (b.d / 2 + r);
    }
    const l = Math.hypot(o.x, o.z), m = ROOM.radius - r; if (l > m) { o.x *= m / l; o.z *= m / l; }
  }
  blocked(ax, ay, az, bx, by, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4);
    for (let i = 1; i < n; i++) { const t = i / n; if (ay + (by - ay) * t < this.heightAt(ax + (bx - ax) * t, az + (bz - az) * t)) return true; }
    return false;
  }
  cameraRay(yaw, pitch) {
    const p = this.p, c = Math.cos(pitch), f = { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }, r = { x: Math.cos(yaw), z: -Math.sin(yaw) };
    const ox = p.x + r.x * CAM.side, oy = p.y + CAM.up, oz = p.z + r.z * CAM.side; let d = CAM.back;
    for (let t = 0.6; t <= CAM.back; t += 0.3) { const y = oy - f.y * t; if (y < this.heightAt(ox - f.x * t, oz - f.z * t, 0.25) + 0.25) { d = Math.max(0.6, t - 0.3); break; } }
    return { x: ox - f.x * d, y: oy - f.y * d, z: oz - f.z * d, f };
  }

  // ---- spawning ----
  spawn(type, x, z) {
    const d = ENEMIES[type]; const e = { id: this.nextId++, type, d, x, z, y: this.heightAt(x, z), hp: d.hp, poise: d.poise, open: 0, state: 'arrive', t: 0.9, wait: 0.4 + this.rand() * 0.9, yaw: yawOf(this.p.x - x, this.p.z - z), n: 0, side: this.rand() < 0.5 ? -1 : 1, reveal: 0, flash: 0, alive: true, kx: 0, kz: 0, stride: 0, hitDone: false };
    this.enemies.push(e); return e;
  }
  nextWave() {
    this.wave++; if (this.wave >= this.waves.length) { this.state = 'won'; this.stats.won = true; this.emit('won'); return; }
    this.waves[this.wave].forEach(type => {
      let x = 0, z = 0; for (let i = 0; i < 30; i++) { const a = this.rand() * Math.PI * 2, r = 11 + this.rand() * 9; x = Math.cos(a) * r; z = Math.sin(a) * r; if (Math.hypot(x - this.p.x, z - this.p.z) > 9 && !this.heightAt(x, z, 1)) break; }
      this.spawn(type, x, z);
    });
    this.emit('wave', { n: this.wave + 1 });
  }

  // ---- pills ----
  level(part) { return this.p.parts[part] || 0; }
  get mutation() { return Object.values(this.p.parts).reduce((a, b) => a + b, 0); }
  offer() {
    const open = Object.keys(PARTS).filter(k => this.level(k) < MAX_LEVEL), pick = list => list.splice(Math.floor(this.offerRand() * list.length), 1)[0];
    const owned = open.filter(k => this.level(k) > 0), fresh = open.filter(k => !this.level(k)), two = [];
    if (owned.length) two.push(pick(owned)); while (two.length < 2 && fresh.length) two.push(pick(fresh)); while (two.length < 2 && owned.length) two.push(pick(owned));
    // Set down towards the middle of the room, clear of the blocks, one either side of the way you face.
    const p = this.p, l = Math.hypot(p.x, p.z) || 1, cx = p.x - p.x / l * Math.min(6, l), cz = p.z - p.z / l * Math.min(6, l), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw), f = dirOf(p.yaw);
    this.pills = two.map((part, i) => { const o = { x: cx * 0.5 + p.x * 0.5 + f.x * 4 + rx * (i ? 1.9 : -1.9), z: cz * 0.5 + p.z * 0.5 + f.z * 4 + rz * (i ? 1.9 : -1.9) }; for (let n = 0; n < 3; n++) this.pushOut(o, 1.2, 0); return { part, ...o, level: this.level(part) + 1 }; });
    this.pillT = 14; this.emit('offer');
  }
  stepPills(dt) {
    const p = this.p; this.pillT -= dt; const got = this.pills.find(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.25 && p.y < 1.6);
    if (got) this.take(got.part); if (got || this.pillT <= 0) { this.pills = []; this.waveT = 1.1; }
  }
  take(part) { const p = this.p; p.parts[part] = Math.min(MAX_LEVEL, this.level(part) + 1); if (part === 'body') p.spare = p.parts.body; if (part === 'leftHand') p.ward = 1; this.stats.pills.push(part); this.emit('pill', { part, level: p.parts[part], x: p.x, y: p.y, z: p.z }); }

  // ---- step ----
  step(dt, it) {
    if (this.state !== 'playing') return;
    this.time += dt; this.stats.time = this.time; this.stats.weaponTime[this.weaponId] = (this.stats.weaponTime[this.weaponId] || 0) + dt;
    const wdt = this.slow > 0 ? dt * FLURRY.slow : dt; this.slow = Math.max(0, this.slow - dt);
    this.stepPlayer(dt, it); this.stepTrail(dt); this.stepEnemies(wdt); this.stepShots(dt, wdt);
    this.enemies = this.enemies.filter(e => e.alive);
    if (this.state === 'playing' && !this.enemies.length) { if (this.wave >= 0 && this.waveT <= 0) { this.waveT = 1.3; this.stats.waves = this.wave + 1; if (this.wave + 1 < this.waves.length) this.offer(); } if (this.pills.length) this.stepPills(dt); else this.waveT -= dt; if (this.waveT <= 0) this.nextWave(); }
  }

  stepPlayer(dt, it) {
    const p = this.p, w = this.weapon; p.yaw = it.yaw;
    for (const k of ['dashCD', 'iframe', 'fireT', 'faceHold', 'chainT', 'swingBuf', 'hurtT', 'jumpBuf', 'coyote']) p[k] = Math.max(0, p[k] - dt);
    if (it.swap && this.version.weapons.length > 1) { const n = this.version.weapons.length; p.weapon = (p.weapon + it.swap + n) % n; p.swing = null; p.chain = 0; p.strike = false; p.fireT = Math.max(p.fireT, 0.15); this.emit('swap', { weapon: this.weaponId }); return this.stepPlayer(dt, { ...it, swap: 0 }); }
    const f = dirOf(p.yaw), r = { x: Math.cos(p.yaw), z: -Math.sin(p.yaw) }; let mx = f.x * it.mz + r.x * it.mx, mz = f.z * it.mz + r.z * it.mx; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }

    // guard
    const wantGuard = w.guard && it.guard && p.dash <= 0; if (wantGuard && !p.guard) { p.guardT = 0; p.swing = null; } p.guard = wantGuard; p.guardT += dt;

    // jump, with coyote time and buffering
    if (it.jump) p.jumpBuf = MOVE.buffer;
    if (p.ground) { p.coyote = MOVE.coyote; p.airJump = true; }
    if (p.jumpBuf > 0 && (p.coyote > 0 || p.airJump)) { if (p.coyote <= 0) p.airJump = false; p.vy = MOVE.jump; p.ground = false; p.coyote = 0; p.jumpBuf = 0; this.emit('jump'); }

    // dash, or the dash strike
    p.target = this.pickTarget(it);
    if (this.level('body') && p.dashCD <= 0 && p.spare < this.level('body')) { p.spareT += dt; if (p.spareT > 1.3) { p.spareT = 0; p.spare++; } }
    if (this.level('leftHand') && !p.ward) { p.wardT -= dt; if (p.wardT <= 0) p.ward = 1; }
    const wants = it.dash || (it.melee && w.melee === 'dash'); if (wants && p.dashCD > 0 && p.spare > 0 && p.dash <= 0) { p.spare--; p.spareT = 0; p.dashCD = 0; }
    if (p.dashCD <= 0 && p.dash <= 0) {
      if (it.melee && w.melee === 'dash') this.startDash(null, true);
      else if (it.dash) this.startDash(ml > 0.1 ? { x: mx / (ml > 1 ? 1 : ml), z: mz / (ml > 1 ? 1 : ml) } : f, false);
    }

    // velocity
    if (p.dash > 0) { p.dash -= dt; p.vx = p.dashX * MOVE.dashSpeed; p.vz = p.dashZ * MOVE.dashSpeed; p.vy = 0;
      if (p.dash <= 0) { const cap = MOVE.speed * 1.15; p.vx = p.dashX * cap; p.vz = p.dashZ * cap; if (!p.refund) p.dashCD = MOVE.dashCD; p.refund = false; }
    } else {
      const s = MOVE.speed * (it.sprint && !p.guard ? MOVE.sprint : 1) * (p.guard ? 0.5 : p.swing ? 0.65 : 1), a = Math.min(1, dt * (p.ground ? MOVE.accel : MOVE.airAccel));
      p.vx += (mx * s - p.vx) * a; p.vz += (mz * s - p.vz) * a;
    }
    this.stepSwing(dt, it, w, mx, mz);

    // integrate, then resolve blocks at the real height
    const ox = p.x, oz = p.z; p.x += p.vx * dt; p.z += p.vz * dt; this.pushOut(p, BODY.r, p.y);
    if (p.dash <= 0) { const g = (p.vy > 0 ? MOVE.gravUp : MOVE.gravDown) * (Math.abs(p.vy) < MOVE.apexBand ? MOVE.apexHang : 1); p.vy -= g * dt; p.y += p.vy * dt; }
    const h = this.heightAt(p.x, p.z), was = p.ground; if (p.y <= h || (p.ground && p.y - h < MOVE.stepUp && p.vy <= 0)) { p.y = h; if (!was) { this.emit('land', { v: p.vy }); if (p.vy < -9 && this.level('leftFoot')) this.slamDown(); } p.vy = 0; p.ground = true; } else p.ground = false;
    if (p.strike) this.dashContact(ox, oz); if (p.dash <= 0) p.strike = false;
    const sp = Math.hypot(p.x - ox, p.z - oz) / dt; p.stride += sp * dt; if (sp > 2) this.stats.moving += dt;

    // gun
    const locked = p.target && it.autoFire;
    if ((it.fire || locked) && p.fireT <= 0 && !p.swing && !p.guard) this.fire(it);
    // face the aim while fighting, the way you run otherwise
    const want = p.faceHold > 0 || p.guard || p.swing ? (p.swing ? p.swing.yaw : p.yaw) : p.dash > 0 ? yawOf(p.dashX, p.dashZ) : ml > 0.1 ? yawOf(mx, mz) : p.face;
    p.face += angDiff(want, p.face) * Math.min(1, dt * 18);
  }
  slamDown() { const p = this.p, k = this.level('leftFoot'), R = 2.4 + k * 0.9; this.emit('shock', { x: p.x, y: p.y, z: p.z, R }); for (const e of this.enemies) { if (!e.alive || e.state === 'arrive') continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1; if (d > R + e.d.r) continue; e.kx += dx / d * 9; e.kz += dz / d * 9; this.hurtEnemy(e, 8 * k, 16 * k, 'pill'); } }
  stepTrail(dt) {
    const p = this.p, k = this.level('rightFoot'); if (k && p.dash > 0) { p.inkT -= dt; if (p.inkT <= 0) { p.inkT = 0.022; this.trail.push({ x: p.x, y: p.y, z: p.z, t: 0.9 + k * 0.7, max: 0.9 + k * 0.7 }); } }
    for (const s of this.trail) s.t -= dt; this.trail = this.trail.filter(s => s.t > 0);
    if (this.trail.length) for (const e of this.enemies) { e.burnT = (e.burnT || 0) - dt; if (e.burnT > 0 || !e.alive || e.state === 'arrive') continue; if (this.trail.some(s => Math.hypot(s.x - e.x, s.z - e.z) < e.d.r + 0.7)) { e.burnT = 0.2; this.hurtEnemy(e, 4 * k, 5 * k, 'pill'); } }
  }
  damageMul() { return 1 + this.p.colour * 0.06; }
  addColour(n) { this.p.colour = clamp(this.p.colour + n, 0, COLOUR_MAX); }

  // Enemy nearest the reticle, seen from the camera, with a clear line from the muzzle.
  pickTarget(it) {
    const p = this.p, c = this.cameraRay(it.yaw, it.pitch); let best = null, bd = it.assist;
    for (const e of this.enemies) { if (!e.alive || e.state === 'arrive') continue; const ey = e.y + e.d.h * 0.55, dx = e.x - c.x, dy = ey - c.y, dz = e.z - c.z, l = Math.hypot(dx, dy, dz), dot = (dx * c.f.x + dy * c.f.y + dz * c.f.z) / l;
      if (dot > bd && !this.blocked(p.x, p.y + BODY.muzzle, p.z, e.x, ey, e.z)) { bd = dot; best = e; } }
    return best;
  }
  fire(it) {
    const p = this.p, g = this.weapon.gun, c = this.cameraRay(it.yaw, it.pitch), t = p.target, sx = p.x, sy = p.y + BODY.muzzle, sz = p.z;
    const tx = t ? t.x : c.x + c.f.x * 45, ty = t ? t.y + t.d.h * 0.55 : c.y + c.f.y * 45, tz = t ? t.z : c.z + c.f.z * 45, l = Math.hypot(tx - sx, ty - sy, tz - sz) || 1;
    p.fireT = g.interval; p.faceHold = 0.5;
    this.shots.push({ mine: true, x: sx, y: sy, z: sz, vx: (tx - sx) / l * g.speed, vy: (ty - sy) / l * g.speed, vz: (tz - sz) / l * g.speed, r: g.r, damage: g.damage * (1 + 0.2 * this.level('rightHand')), poise: g.poise * (1 + 0.2 * this.level('rightHand')), pierce: !!g.pierce, hit: new Set(), life: 1.6 });
    this.emit('fire', { weapon: this.weaponId });
  }

  startDash(dir, strike) {
    const p = this.p, w = this.weapon; let time = MOVE.dashTime;
    if (w.melee === 'dash') {
      // The strike button aims for you; a plain dash only bends towards an opened enemy you were already heading at.
      let best = null, bs = 1e9; for (const e of this.enemies) { if (!e.alive || e.state === 'arrive') continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz), base = strike ? dirOf(p.yaw) : dir, dot = (dx * base.x + dz * base.z) / (d || 1); if (d > 11 || dot < (strike ? 0.5 : 0.8) || (!strike && !e.open)) continue; const s = d - (e.open ? 6 : 0) - dot * 5; if (s < bs) { bs = s; best = e; } }
      if (best) { const dx = best.x - p.x, dz = best.z - p.z, d = Math.hypot(dx, dz) || 1; dir = { x: dx / d, z: dz / d }; time = clamp((d + 2.2) / MOVE.dashSpeed, 0.14, 0.36); }
      p.strike = true;
    }
    dir = dir || dirOf(p.yaw); const late = this.threatNear(); p.dash = time; p.dashX = dir.x; p.dashZ = dir.z; p.iframe = Math.max(MOVE.iframe, time + 0.06); p.refund = false; p.swing = null; p.guard = false; p.tagged.clear(); this.stats.dashes++;
    if (late) { this.stats.dashDodges++; if (w.flurry) { this.slow = FLURRY.time; this.stats.flurries++; this.emit('flurry'); } this.addColour(0.25); }
    this.emit('dash', { x: p.x, y: p.y, z: p.z });
  }
  // Is an attack about to land right now?
  threatNear() {
    const p = this.p;
    for (const e of this.enemies) { const a = e.d.attack, d = Math.hypot(e.x - p.x, e.z - p.z); if (a.kind === 'lunge' && ((e.state === 'wind' && e.t < 0.16 && d < a.range) || (e.state === 'strike' && d < 5))) return e; if (a.kind === 'slam' && e.state === 'wind' && e.t < 0.28 && d < a.reach + 0.6) return e; }
    for (const s of this.shots) if (!s.mine) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz); if (d < 2.4 && dx * s.vx + dz * s.vz > 0 && s.y > p.y - 0.3 && s.y < p.y + BODY.h) return s; }
    return null;
  }
  dashContact(ox, oz) {
    const p = this.p, k = this.weapon.strike;
    for (const e of this.enemies) { if (!e.alive || e.state === 'arrive' || p.tagged.has(e)) continue; if (p.y > e.y + e.d.h + 0.3 || p.y + BODY.h < e.y) continue; if (segPoint(ox, 0, oz, p.x, 0, p.z, e.x, 0, e.z) > e.d.r + 0.75) continue; p.tagged.add(e); this.meleeHit(e, k.damage, k.poise, p.dashX, p.dashZ, 'dash'); }
  }
  spark(e, i) { const a = i * 2.4 + this.time; this.shots.push({ mine: true, home: true, spark: true, x: e.x, y: e.y + e.d.h, z: e.z, vx: Math.cos(a) * 9, vy: 7, vz: Math.sin(a) * 9, r: 0.25, damage: 14, poise: 16, hit: new Set([e]), life: 2.2 }); }
  meleeHit(e, damage, poise, dx, dz, how) {
    const p = this.p;
    if (e.open > 0) { // the finish
      this.stats.finishes++; p.hp = Math.min(p.maxHp, p.hp + 6 + 5 * this.level('rightHand')); for (let i = 0; i < this.level('head') * 2; i++) this.spark(e, i); p.dashCD = 0; if (p.dash > 0) p.refund = true; this.addColour(1); this.emit('finish', { x: e.x, y: e.y, z: e.z, h: e.d.h, dx, dz, how, weapon: this.weaponId }); return this.kill(e, 'melee');
    }
    const mul = this.damageMul() * (this.slow > 0 ? FLURRY.bonus : 1), shielded = this.shielded(e, p.x, p.z);
    const through = shielded && how === 'dash'; // the lance goes past a shield and leaves the back exposed
    this.hurtEnemy(e, shielded ? 0 : damage * mul, poise * mul * (shielded && !through ? 0.6 : 1), 'melee'); if (through && e.open <= 0) { e.state = 'recover'; e.t = 1.1; } e.kx += dx * 6; e.kz += dz * 6;
    this.emit(shielded ? 'clang' : 'cut', { x: e.x, y: e.y + e.d.h * 0.6, z: e.z, how });
  }
  shielded(e, x, z) { return !!e.d.shield && !e.open && (e.state === 'move' || e.state === 'wind') && Math.abs(angDiff(yawOf(x - e.x, z - e.z), e.yaw)) < e.d.shield; }
  hurtEnemy(e, damage, poise, by) {
    e.hp -= damage; e.flash = 1; e.reveal = 1; if (e.open <= 0) { e.poise -= poise; if (e.poise <= 0 && e.hp > 0) this.openUp(e); }
    if (e.hp <= 0) this.kill(e, by);
  }
  openUp(e) { e.open = e.d.openTime; e.poise = e.d.poise; e.state = 'open'; e.t = e.d.openTime; this.emit('open', { x: e.x, y: e.y, z: e.z }); }
  kill(e, by) { if (!e.alive) return; e.alive = false; this.stats[by + 'Kills']++; if (by !== 'melee') this.addColour(0.2); this.emit('kill', { x: e.x, y: e.y, z: e.z, h: e.d.h, by, type: e.type }); }

  stepSwing(dt, it, w, mx, mz) {
    const p = this.p; if (w.melee !== 'swing') return; if (it.melee) p.swingBuf = 0.2;
    if (p.swing) {
      const s = p.swing, k = s.k; s.t += dt; if (s.t < k.hitAt + 0.05) { p.vx = s.x * k.lunge * s.go + mx * 3; p.vz = s.z * k.lunge * s.go + mz * 3; }
      if (!s.done && s.t >= k.hitAt) { s.done = true; let n = 0; for (const e of this.enemies) { if (!e.alive || e.state === 'arrive') continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d > k.reach + e.d.r || p.y > e.y + e.d.h + 0.4 || p.y + BODY.h < e.y || (d > 0.9 && Math.abs(angDiff(yawOf(dx, dz), s.yaw)) > k.arc)) continue; n++; this.meleeHit(e, k.damage, k.poise, dx / (d || 1), dz / (d || 1), 'swing'); } this.emit('swing', { n, i: s.i }); }
      if (s.t >= k.time) { p.swing = null; p.chainT = 0.4; p.chain = (s.i + 1) % w.swings.length; }
    }
    if (!p.swing && p.swingBuf > 0 && p.dash <= 0) {
      p.swingBuf = 0; if (p.chainT <= 0) p.chain = 0; p.guard = false; const k = w.swings[p.chain];
      let yaw = Math.hypot(mx, mz) > 0.3 && !p.target ? yawOf(mx, mz) : p.yaw, go = 1, reach = this.slow > 0 ? 9 : 5, bd = reach; // step in towards whoever you face
      for (const e of this.enemies) { if (!e.alive || e.state === 'arrive') continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(angDiff(yawOf(dx, dz), p.yaw)) < 1.2) { bd = d; yaw = yawOf(dx, dz); go = clamp((d - e.d.r - 1.1) / (k.lunge * (k.hitAt + 0.05)), 0, this.slow > 0 ? 4 : 1.6); } }
      const f = dirOf(yaw); p.swing = { k, i: p.chain, t: 0, done: false, yaw, x: f.x, z: f.z, go }; this.emit('whoosh', { i: p.chain });
    }
  }

  // Everything that hits Ronnie goes through here: 'hit' | 'dodged' | 'blocked' | 'parried'
  hitPlayer(damage, fx, fz) {
    const p = this.p; if (p.iframe > 0) return 'dodged';
    if (p.guard && Math.abs(angDiff(yawOf(fx - p.x, fz - p.z), p.yaw)) < GUARD_ARC) { if (p.guardT <= PARRY) { this.stats.parries++; this.addColour(0.5); p.iframe = 0.2; this.emit('parry', { x: p.x, y: p.y + 1.1, z: p.z }); return 'parried'; } damage *= 0.2; this.emit('block'); p.hp -= damage; if (p.hp <= 0) this.die(); return 'blocked'; }
    if (p.ward) { p.ward = 0; p.wardT = 10 - 3 * this.level('leftHand'); p.iframe = 0.5; this.emit('ward', { x: p.x, y: p.y + 1, z: p.z }); return 'blocked'; }
    p.hp -= damage; p.iframe = 0.55; p.hurtT = 0.35; this.stats.hits++; if (p.swing) this.stats.hitsWhileSwinging++; p.colour = Math.max(0, Math.ceil(p.colour) - 1); this.emit('hurt'); if (p.hp <= 0) this.die(); return 'hit';
  }
  die() { this.p.hp = 0; this.state = 'dead'; this.emit('dead'); }

  stepEnemies(dt) {
    const p = this.p; let busy = this.enemies.filter(e => e.state === 'wind' || e.state === 'strike').length;
    for (const e of this.enemies) {
      if (!e.alive) continue; const d = e.d, a = d.attack; let dx = p.x - e.x, dz = p.z - e.z; const dist = Math.hypot(dx, dz) || 1; dx /= dist; dz /= dist;
      e.t -= dt; e.wait -= dt; e.flash = Math.max(0, e.flash - dt * 6); const ox = e.x, oz = e.z; let vx = 0, vz = 0;
      const show = e.state === 'wind' || e.state === 'strike' || e.open > 0 ? 1 : dist < 7 ? 0.75 : 0.28; e.reveal += (show - e.reveal) * Math.min(1, dt * (show > e.reveal ? 9 : 1.5));
      const turn = r => { e.yaw += clamp(angDiff(yawOf(dx, dz), e.yaw), -r * dt, r * dt); };
      if (e.state === 'arrive') { if (e.t <= 0) e.state = 'move'; }
      else if (e.state === 'open') { e.open = e.t; if (e.t <= 0) { e.open = 0; e.state = 'move'; e.wait = 0.5; } }
      else if (e.state === 'recover') { if (e.t <= 0) { e.state = 'move'; e.wait = 0.5 + this.rand() * 0.9; } }
      else if (e.state === 'move') {
        turn(d.shield ? 2.6 : 7);
        if (d.keep) { const k = dist > d.keep + 3 ? 1 : dist < d.keep - 4 ? -1 : 0; vx = dx * k - dz * e.side * 0.6; vz = dz * k + dx * e.side * 0.6; }
        else { const k = dist > (a.kind === 'lunge' ? 5.5 : a.range * 0.8) ? 1 : 0; vx = dx * k - dz * e.side * (a.kind === 'lunge' ? 0.55 : 0.1); vz = dz * k + dx * e.side * (a.kind === 'lunge' ? 0.55 : 0.1); }
        vx *= d.speed; vz *= d.speed;
        if (e.wait <= 0 && dist < a.range && busy < MAX_ATTACKERS && (a.kind !== 'shoot' || !this.blocked(e.x, e.y + 1.2, e.z, p.x, p.y + 1.2, p.z))) { e.state = 'wind'; e.t = a.wind; busy++; e.pattern = a.patterns ? a.patterns[e.n++ % a.patterns.length] : null; this.emit('wind', { kind: e.pattern || a.kind, x: e.x, z: e.z }); }
      }
      else if (e.state === 'wind') { if (e.t > 0.16) turn(a.kind === 'slam' ? 2.2 : 6); if (e.t <= 0) { e.state = 'strike'; e.t = a.strike; e.hitDone = false; if (a.kind === 'slam') this.slam(e, dist); if (a.kind === 'shoot') this.shootPattern(e); } }
      else if (e.state === 'strike') {
        if (a.kind === 'lunge') { const f = dirOf(e.yaw); vx = f.x * a.speed; vz = f.z * a.speed; }
        if (e.t <= 0) { e.state = 'recover'; e.t = a.recover; }
      }
      e.x += (vx + e.kx) * dt; e.z += (vz + e.kz) * dt; const fr = Math.exp(-dt * 7); e.kx *= fr; e.kz *= fr;
      for (const o of this.enemies) if (o !== e && o.alive) { const sx = e.x - o.x, sz = e.z - o.z, l = Math.hypot(sx, sz), m = d.r + o.d.r + 0.2; if (l < m && l > 1e-4) { const q = (m - l) * 0.5; e.x += sx / l * q; e.z += sz / l * q; } }
      this.pushOut(e, d.r, 0); e.y = 0; e.stride += Math.hypot(e.x - ox, e.z - oz);
      if (e.state === 'strike' && a.kind === 'lunge' && !e.hitDone && p.y < e.y + d.h && segPoint(ox, 0, oz, e.x, 0, e.z, p.x, 0, p.z) < d.r + BODY.r + 0.1) { e.hitDone = true; if (this.hitPlayer(a.damage, e.x, e.z) === 'parried') this.openUp(e); }
    }
  }
  slam(e, dist) { const a = e.d.attack, p = this.p; this.emit('slam', { x: e.x, z: e.z }); if (dist > a.reach || p.y > e.y + a.high || Math.abs(angDiff(yawOf(p.x - e.x, p.z - e.z), e.yaw)) > a.arc) return; if (this.hitPlayer(a.damage, e.x, e.z) === 'parried') this.openUp(e); }
  shootPattern(e) {
    const k = PATTERNS[e.pattern], base = k.aimed ? yawOf(this.p.x - e.x, this.p.z - e.z) : e.yaw, whole = k.spread > 6;
    for (let i = 0; i < k.count; i++) { const f = dirOf(base + (whole ? i / k.count * k.spread : (i / (k.count - 1) - 0.5) * k.spread)); this.shots.push({ mine: false, x: e.x + f.x * 0.8, y: e.y + k.y, z: e.z + f.z * 0.8, vx: f.x * k.speed, vy: k.aimed ? (this.p.y + 0.9 - e.y - k.y) / Math.max(3, Math.hypot(this.p.x - e.x, this.p.z - e.z)) * k.speed : 0, vz: f.z * k.speed, r: k.r, damage: k.damage, life: 5, from: e, near: false }); }
    this.emit('spit', { kind: e.pattern });
  }
  stepShots(dt, wdt) {
    const p = this.p, keep = [];
    for (const s of this.shots) {
      if (s.home) { let g = null, gd = 1e9; for (const e of this.enemies) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (e.alive && e.state !== 'arrive' && !s.hit.has(e) && d < gd) { gd = d; g = e; } } if (g) { const dx = g.x - s.x, dy = g.y + g.d.h * 0.5 - s.y, dz = g.z - s.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, dt * 6); s.vx += (dx / l * 24 - s.vx) * k; s.vy += (dy / l * 24 - s.vy) * k; s.vz += (dz / l * 24 - s.vz) * k; } }
      const t = s.mine ? dt : wdt, ox = s.x, oy = s.y, oz = s.z; s.x += s.vx * t; s.y += s.vy * t; s.z += s.vz * t; s.life -= t; let live = s.life > 0 && Math.hypot(s.x, s.z) < ROOM.radius + 2;
      if (s.mine) { for (const e of this.enemies) { if (!live) break; if (!e.alive || e.state === 'arrive' || s.hit.has(e)) continue; const cy = clamp(s.y, e.y + 0.3, e.y + e.d.h); if (segPoint(ox, oy, oz, s.x, s.y, s.z, e.x, cy, e.z) > e.d.r + s.r) continue; s.hit.add(e);
          if (!s.pierce && this.shielded(e, ox, oz)) { this.emit('clang', { x: s.x, y: s.y, z: s.z }); e.reveal = 1; live = false; break; }
          this.hurtEnemy(e, s.damage * this.damageMul(), s.poise * this.damageMul(), s.spark ? 'pill' : 'gun'); this.emit('hit', { x: s.x, y: s.y, z: s.z }); if (!s.pierce) live = false; } }
      else if (live) { const cy = clamp(s.y, p.y + 0.15, p.y + BODY.h), d = segPoint(ox, oy, oz, s.x, s.y, s.z, p.x, cy, p.z);
        if (d < BODY.r + s.r) { const r = this.hitPlayer(s.damage, ox, oz); if (r === 'parried') { const e = s.from && s.from.alive ? s.from : null, tx = e ? e.x - s.x : -s.vx, ty = e ? e.y + 0.8 - s.y : 0, tz = e ? e.z - s.z : -s.vz, l = Math.hypot(tx, ty, tz) || 1; Object.assign(s, { mine: true, vx: tx / l * 34, vy: ty / l * 34, vz: tz / l * 34, damage: 26, poise: 40, r: 0.3, hit: new Set(), life: 1.6, pierce: false }); } else if (r !== 'dodged') live = false; }
        else if (!s.near && d < 1.15 && Math.hypot(p.vx, p.vz) > 3) { s.near = true; this.stats.nearMisses++; this.addColour(0.08); } }
      if (live && s.y < this.heightAt(s.x, s.z)) { live = false; this.emit('chip', { x: ox, y: oy, z: oz, mine: s.mine }); }
      if (live) keep.push(s);
    }
    this.shots = keep;
  }
}
