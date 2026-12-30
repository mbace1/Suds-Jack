// The rules of the room. No three.js, no DOM: tests drive this through the same
// intent object the keyboard, pad and touch controls fill in.
import { WEAPONS } from '../content/weapons.js?v=19';
import { VERSIONS } from '../content/versions.js?v=19';
import { ENEMIES, OTHER, BOSS_SHOTS, BOSS_MOVES, PATTERNS, WAVES, ROOM } from '../content/enemies.js?v=19';
import { MAX_LEVEL } from '../content/parts.js?v=19';
import { EFFECTS, FAMILIES, FAMILY_SIZE, CHAMPIONS, baseMods } from '../content/effects.js?v=19';
import { makeFloor, neighbour, bossName, DIRS } from './floor.js?v=19';
import { Land, FLAT, PLACES } from './land.js?v=19';
import { KINDS } from './foes.js?v=19';
import { FLOORS, PATHS, GAINS, COSTS, actOf, baseFloor, makeExits, pathsOf } from '../content/acts.js?v=19';
import { Ride } from './ride.js?v=19';
import { Flight } from './flight.js?v=19';
import { makeGear, wear } from '../content/gear.js?v=19';
import { LOFT, makeLoft, stepLoft, inFall } from './loft.js?v=19';
import { makeClimb, stepClimb } from './climb.js?v=19';
import { KEEPS, freshHome, has, worth, costOf, forSale, buy, deepen, twistOf } from './keep.js?v=19';
import { stepBody, landBody, hurtBody } from './body.js?v=19';
import { morphOf } from './morph.js?v=19';
import { makeMoons, stepMoon } from './moon.js?v=19';
import { TIDE, hasTide, makeTide, tideAt, stepTide, stepWake } from './tide.js?v=19';
import { applyEffect, limit, makePill, makeRoom, makeWave } from './pills.js?v=19';

// Movement carried over from SKLTR, where it was already tuned.
export const MOVE = { speed: 8.8, sprint: 1.45, accel: 30, airAccel: 7, dashSpeed: 35, dashTime: 0.22, dashCD: 0.8,
  iframe: 0.3, jump: 11, gravUp: 24, gravDown: 34, apexBand: 2.5, apexHang: 0.55, coyote: 0.1, buffer: 0.12, stepUp: 0.35 };
export const BODY = { h: 1.8, r: 0.42, muzzle: 1.2 };
export const CAM = { back: 5.9, up: 2.45, side: 1.55 };
// How the run hardens, per floor. These numbers are the difficulty.
export const GROW = { hp0: 1.6, hp: 2.3, poise0: 1.9, poise: 1.8, hurt0: 1.45, hurt: 0.8, crowd: 1.9, gang0: 1, gang: 0.5, rest: 0.55, thin: 0.9, lead0: 0.45, lead: 0.09 };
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
  constructor(versionId = 'simple', { seed = 7, waves = WAVES, endless = false, map = false, home = null } = {}) {
    this.home = home || freshHome(); this.depth = map ? this.home.depth : 1; this.lives = map ? has(this.home, 'again') : 0;
    endless ||= map;
    this.seed = seed; this.endless = endless; this.m = baseMods(); this.taken = []; this.log = []; this.gear = {}; this.bird = null; this.egg = null; this.forms = []; this.pals = []; this.bombs = []; this.body = { ...BODY }; this.room = { radius: ROOM.radius, blocks: ROOM.blocks.map((b, i) => ({ ...b, h0: b.h, ph: i })), pads: [] }; this.roomKey = 0; this.beam = 0; this.beamOn = 0; this.offers = 0; this.spawned = 0; this.fxRand = rng(seed * 17 + 3);
    this.version = VERSIONS.find(v => v.id === versionId); this.waves = waves; this.rand = rng(seed);
    this.time = 0; this.state = 'playing'; this.events = []; this.enemies = []; this.shots = []; this.wave = -1; this.waveT = 0.8; this.slow = 0; this.nextId = 1; this.pills = []; this.pillT = 0; this.trail = []; this.wakes = []; this.offerRand = rng(seed * 31 + 5);
    this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, face: 0, hp: 100, maxHp: 100, ground: true, coyote: 0, jumpBuf: 0, airJump: 1,
      dash: 0, dashX: 0, dashZ: 0, dashCD: 0, iframe: 0, tagged: new Set(), fireT: 0, faceHold: 0, swing: null, chain: 0, chainT: 0, swingBuf: 0,
      guard: false, guardT: 0, hurtT: 0, weapon: 0, colour: 0, parts: {}, tints: {}, growths: [], spare: 0, spareT: 0, ward: 0, wardT: 0, inkT: 0, target: null, stride: 0 };
    this.stats = { version: versionId, time: 0, moving: 0, dashes: 0, dashDodges: 0, gunKills: 0, pillKills: 0, bodyKills: 0, meleeKills: 0, finishes: 0, hits: 0, hitsWhileSwinging: 0, parries: 0, flurries: 0, nearMisses: 0, waves: 0, won: false, pills: [], weaponTime: {}, rooms: 0, floor: 0, bosses: 0, hurtBy: {}, healed: 0, earned: 0, spent: 0, paths: [] };
    this.map = map; this.ink = map ? worth(this.home, 'purse') : 0; if (map && has(this.home, 'heart')) { this.fit(); this.p.hp = this.p.maxHp; } this.exits = []; this.soft = 1; if (map) this.newFloor(1);
  }
  get weapon() { return WEAPONS[this.version.weapons[this.p.weapon]]; }
  get weaponId() { return this.version.weapons[this.p.weapon]; }
  emit(t, o = {}) { this.events.push({ t, ...o }); }

  // ---- world ----
  // Height of the land itself. Everything else measures from it, so only sight, straight shots, jumps and running ask.
  get land() { return this.room.land || FLAT; }
  ground(x, z) { const t = this.room.tide, y = this.land.at(x, z); return t ? y + tideAt(t, x, z) : y; }
  get exit() { return this.exits[0] || null; }
  // How deep the run is, in floors, rising a little with every room cleared.
  get heat() { const f = this.floor, a = f.rooms.filter(q => q.type === 'fight'); return f.n - 1 + 0.6 * a.filter(q => q.cleared).length / Math.max(1, a.length); }
  // A straight look over the real land: hills hide things.
  sees(ax, ay, az, bx, by, bz) { ay += this.ground(ax, az); by += this.ground(bx, bz); const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5); for (let i = 1; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; { const y = ay + (by - ay) * t - this.ground(x, z); if (this.solid(x, y, z)) return false; } } return true; }
  pay(n) { n = Math.round(n * (this.floor?.mul.ink || 1)); this.ink += n; this.stats.earned += n; }
  // Gives a room its land and thins its blocks out: on real ground they are landmarks, not platforms.
  dress(a, seed, kind, high = false) { a.land = kind === 'flat' ? FLAT : new Land(kind, seed, a.radius); if (!a.land.flat) a.blocks = a.blocks.filter((b, i) => (seed + i * 7) % 5 < 2).map(b => { const w = Math.min(b.w, 3.6), d = Math.min(b.d, 3.6); return { ...b, w, d }; }); this.furnish(a, seed, kind, high); return a; }
  // What a room may hold besides its land.
  furnish(a, seed, kind, high) { delete a.isles; delete a.falls; delete a.tide; delete a.moons; const moons = this.m.moons + (high && seed % 7 < 3 ? 1 + seed % 2 : 0); if (moons) a.moons = makeMoons(rng(seed + 97), a.radius, Math.min(4, moons + (this.m.moons ? 1 : 0))); if (this.m.tide || hasTide(kind, seed)) a.tide = makeTide(rng(seed + 83), a.radius); const up = kind === 'isles' ? 7 : this.m.loft || high && seed % 5 < 3 ? 4 : 0; if (up) Object.assign(a, makeLoft(rng(seed + 61), a, a.land || this.land, DIRS, up)); }
  placeFor(room) { const f = this.floor, r = rng(f.seed + 77), P = PATHS[f.path], own = P.lands.map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]); return room.type === 'start' ? (f.n === 1 ? 'flat' : own[0]) : room.type === 'boss' ? (f.last ? 'flat' : P.boss) : room.type === 'treasure' ? 'sea' : room.type === 'secret' ? 'flat' : own[room.seed % 4]; } // four lands to a floor
  heightAt(x, z, pad = 0) { let h = 0; for (const b of this.room.blocks) if (Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad) h = Math.max(h, b.h); return h; }
  // The island whose top is under these feet, or close enough to step on. From below there is nothing there.
  isleAt(x, z, y) { const a = this.room.isles; if (!a) return null; const Y = this.ground(x, z) + y + MOVE.stepUp; let best = null; for (const q of a) if (q.y <= Y && (!best || q.y > best.y) && Math.hypot(x - q.x, z - q.z) < q.r) best = q; return best; }
  floorAt(x, z, y) { const h = this.heightAt(x, z), q = this.isleAt(x, z, y); return q ? Math.max(h, q.y - this.ground(x, z)) : h; }
  // Is this point inside something solid? Islands stop shots and sight only where they are.
  solid(x, y, z) { if (y < this.heightAt(x, z)) return true; const a = this.room.isles; if (!a) return false; const Y = y + this.ground(x, z); return a.some(q => Y < q.y && Y > q.y - LOFT.thick && Math.hypot(x - q.x, z - q.z) < q.r * (0.5 + 0.5 * (1 - (q.y - Y) / LOFT.thick))); }
  // Push a circle out of any block whose top is above its feet.
  pushOut(o, r, feet) {
    for (const b of this.room.blocks) {
      if (feet >= b.h - MOVE.stepUp) continue;
      const nx = clamp(o.x, b.x - b.w / 2, b.x + b.w / 2), nz = clamp(o.z, b.z - b.d / 2, b.z + b.d / 2), dx = o.x - nx, dz = o.z - nz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-5) { o.x = nx + dx / d * r; o.z = nz + dz / d * r; continue; }
      const px = b.w / 2 + r - Math.abs(o.x - b.x), pz = b.d / 2 + r - Math.abs(o.z - b.z);
      if (px < pz) o.x = b.x + Math.sign(o.x - b.x || 1) * (b.w / 2 + r); else o.z = b.z + Math.sign(o.z - b.z || 1) * (b.d / 2 + r);
    }
    const v = this.room.oval; if (v) { const k = Math.hypot(o.x / (v.w - r), o.z / (v.d - r)); if (k > 1) { o.x /= k; o.z /= k; } return; }
    const l = Math.hypot(o.x, o.z), m = this.room.radius - r; if (l > m) { o.x *= m / l; o.z *= m / l; }
  }
  blocked(ax, ay, az, bx, by, bz, view = false) { // the view looks through islands: they are drawn cut away
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4);
    for (let i = 1; i < n; i++) { const t = i / n; const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; if (view ? y < this.heightAt(x, z) : this.solid(x, y, z)) return true; }
    return false;
  }
  cameraRay(yaw, pitch) {
    const p = this.p, c = Math.cos(pitch), f = { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }, r = { x: Math.cos(yaw), z: -Math.sin(yaw) };
    const ox = p.x + r.x * CAM.side, big = this.m.size * (this.riding ? 1 : 1 + (this.morph.grow - 1) * 0.8), oy = p.y + CAM.up * (0.45 + 0.55 * big) + (this.riding ? 0.75 : 0), oz = p.z + r.z * CAM.side; const back = CAM.back * (0.6 + 0.4 * big) + (this.riding ? 0.9 : 0); let d = back;
    for (let t = 0.6; t <= back; t += 0.3) { const y = oy - f.y * t; if (y < this.heightAt(ox - f.x * t, oz - f.z * t, 0.25) + 0.25 || this.blocked(p.x, p.y + this.body.muzzle, p.z, ox - f.x * t, y, oz - f.z * t, true)) { d = Math.max(0.6, t - 0.3); break; } }
    const x = ox - f.x * d, z = oz - f.z * d, g = this.ground(p.x, p.z); return { x, y: Math.max(oy - f.y * d, this.ground(x, z) + 0.6 - g), z, f }; // y is from the player's ground; never under a hill
  }

  // ---- spawning ----
  spawn(type, x, z, child = false, champ = null) {
    const c = CHAMPIONS[champ] || {}, m = this.m, b = ENEMIES[type], late = this.endless ? Math.max(0, this.wave - 2) : 0, F = this.floor?.mul, heat = F ? this.heat : 0, sc = (type === 'other' ? 1 : m.foeSize) * (child ? 0.6 : 1) * (c.size || 1) * (type === 'boss' ? 1.3 : 1), hard = F ? (GROW.hurt0 + heat * GROW.hurt) * F.hurt : 1 + Math.min(3, late * 0.12), hp = Math.max(4, b.hp * m.foeHp * (F ? GROW.hp0 * GROW.hp ** heat : 1.13 ** Math.min(40, late)) * (child ? 0.35 : 1) * (c.hp || 1)), a = b.attack; this.spawned++;
    const plain = !champ && type !== 'boss' && sc === 1 && hard === 1 && hp === b.hp && m.foePoise === 1 && m.foeSpeed === 1 && !m.foeCross && (!F || F.speed === 1); // untouched runs keep the authored numbers exactly
    const d = plain ? b : { ...b, hp, poise: b.poise * m.foePoise * (F ? GROW.poise0 * GROW.poise ** heat : 1.08 ** Math.min(40, late)) * (child ? 0.5 : 1), r: b.r * sc, h: b.h * sc, speed: b.speed * m.foeSpeed * (F?.speed || 1) * (c.speed || 1), attack: { ...a, damage: (a.damage || 0) * hard, reach: (a.reach || 0) * (0.5 + 0.5 * sc), range: a.kind === 'slam' ? a.range * (0.5 + 0.5 * sc) : a.range, wind: a.wind / Math.sqrt(m.foeSpeed * (F?.speed || 1)) * (F ? Math.max(0.78, 1 - heat * 0.035) : 1), patterns: a.patterns && m.foeCross ? [...a.patterns, 'cross'] : a.patterns } }; const e = { sc, child, champ, cold: 0, id: this.nextId++, type, d, x, z, y: this.heightAt(x, z), hp: d.hp, poise: d.poise, open: 0, state: 'arrive', t: 0.9, wait: 0.4 + this.rand() * 0.9, yaw: yawOf(this.p.x - x, this.p.z - z), n: 0, side: this.rand() < 0.5 ? -1 : 1, reveal: 0, flash: 0, alive: true, kx: 0, kz: 0, stride: 0, hitDone: false };
    if (type === 'boss') { // its moves come from the floor, so every boss is its own
      const r = rng((this.floor?.seed || 1) + 3), two = list => { const l = [...list]; return [0, 1].map(() => l.splice(Math.floor(r() * l.length), 1)[0]); }, [s1, s2] = two(BOSS_SHOTS), [m1, m2] = two(BOSS_MOVES);
      e.moves = [s1, m1, s2, m2].map(q => ({ ...q, damage: (q.damage || 0) * hard })); e.move = 0; d.attack = e.moves[0]; e.look = Math.floor(r() * 1e6); e.t = 1.6; }
    if (type === 'other') { e.stages = OTHER.map(q => ({ ...q, moves: q.moves.map(v => ({ ...v, damage: (v.damage || 0) * hard })) })); e.hard = hard; e.phase = -1; this.stage(e, true); }
    this.enemies.push(e); return e;
  }
  // The last enemy changes shape, and the ground changes with it.
  stage(e, first) {
    const q = e.stages[++e.phase], b = ENEMIES.other; e.moves = q.moves; e.move = 0; e.sc = q.size; e.rides = !!q.rides; e.d = { ...e.d, r: b.r * q.size, h: b.h * q.size + (q.rides ? 0.9 : 0), attack: e.moves[0] }; e.open = 0; e.up = 0; e.poise = e.d.poise; if (first) { e.t = 2; return; }
    e.state = 'recover'; e.t = e.calm = 2; e.aim = null; this.shots = this.shots.filter(s => s.mine); this.bombs = []; const seed = e.phase * 977 + (this.floor?.seed || 1), a = makeRoom(rng(seed), this.m.radius, 0); this.clearWays(a, true); this.dress(a, seed, q.land); this.room = a; if (this.here) this.here.arena = a; this.roomKey++; this.pushOut(this.p, this.body.r, this.p.y); this.pushOut(e, e.d.r, 0); this.p.iframe = Math.max(this.p.iframe, 1); this.emit('stage', { n: e.phase, x: e.x, y: 0, z: e.z });
  }
  // In its last shape it wears your colours: 1 = all of them, 0 = you have beaten them back.
  get stolen() { const e = this.enemies.find(q => q.type === 'other' && q.phase === 2); return e ? clamp(e.hp / (e.d.hp / 3), 0, 1) : 0; }
  nextWave() {
    this.wave++; let list = this.waves[this.wave] || (this.endless ? makeWave(this.fxRand, this.wave) : null); if (!list) { this.state = 'won'; this.stats.won = true; this.emit('won'); return; }
    this.spawnList(list);
  }
  spawnList(list) {
    const m = this.m, n = Math.max(list.length && 1, Math.min(15, Math.round(list.length * m.foeCount * (this.floor?.mul.count || 1)))); list = Array.from({ length: n }, (_, i) => m.foeKind && (i % 5 < 3) ? m.foeKind : list[i % list.length]);
    this.beamOn = 0; list.forEach(type => {
      let x = 0, z = 0; for (let i = 0; i < 30; i++) { const a = this.rand() * Math.PI * 2, r = this.room.radius * (0.44 + this.rand() * 0.36); x = Math.cos(a) * r; z = Math.sin(a) * r; if (Math.hypot(x - this.p.x, z - this.p.z) > 9 && !this.heightAt(x, z, 1)) break; }
      const lucky = this.wave > 2 && this.fxRand() < Math.min(0.3, 0.06 + this.wave * (this.map ? 0.004 : 0.012)) + (this.floor?.mul.champ || 0), kinds = Object.keys(CHAMPIONS); this.spawn(type, x, z, false, lucky ? kinds[Math.floor(this.fxRand() * kinds.length)] : null);
    });
    this.emit('wave', { n: this.wave + 1 });
  }

  // ---- the map ----
  gate(i) { const q = neighbour(this.floor, this.here, i); if (!q || (this.here.type === 'secret' && !this.here.found)) return null; const R = this.room.radius - 0.7, hidden = (q.type === 'secret' || this.here.type === 'secret') && !(this.floor.rooms.find(o => o.type === 'secret').found); return { i, to: q, x: DIRS[i][0] * R, z: DIRS[i][1] * R, hidden, open: this.here.cleared && !hidden }; }
  get gates() { return [0, 1, 2, 3].map(i => this.gate(i)).filter(Boolean); }
  // `way` is the exit that was taken: a path, what it gives and what it asks.
  newFloor(n, way = null) {
    const r = rng(this.seed * 53 + n * 11), act = actOf(n), own = pathsOf(act, this.home.wins); way ||= { path: own[Math.floor(r() * own.length)] }; this.floor = makeFloor(rng(this.seed * 101 + n * 7), n); const F = this.floor; F.path = way.path; F.way = way; F.last = n === FLOORS && !this.stats.won; F.mul = deepen(baseFloor(), this.depth); if (way.gain) GAINS[way.gain].do(F.mul); if (way.cost) COSTS[way.cost].do(F.mul); this.stats.paths.push(way.path);
    this.stats.floor = n; this.exits = []; const p = this.p; p.vx = p.vz = 0; this.enter(this.floor.rooms[0], null); if (F.mul.gifts.length) { this.pills = this.here.items = this.lay(F.mul.gifts, 0, -4); } this.rest(true); const g = this.gates.find(q => !q.hidden), yaw = yawOf(g.x, g.z); p.yaw = p.face = yaw; if (n === 1 && !this.bird) { const f = dirOf(yaw); this.egg = { x: f.x * 5, z: f.z * 5, room: this.here }; } if (n === 1) this.welcome(); if (has(this.home, 'eye')) for (const q of this.floor.rooms) if (q.type !== 'secret') q.known = true; this.emit('floor', { n, yaw }); }
  // The first room is where what you kept is waiting: things to grow for good, a stone that sets the depth, a first pill.
  welcome() {
    const h = this.home, p = this.p, put = (a, d) => ({ x: -Math.sin(p.yaw + a) * d, z: -Math.cos(p.yaw + a) * d }), base = { scopes: [], effects: [], hue2: 46, seed: 1, cold: false }; let out = []; const n = worth(h, 'gift'); if (n) out = this.lay(['hero', 'gun', 'all'].slice(0, n), ...Object.values(put(0, 4.2)));
    if (h.runs) forSale(h).slice(0, 3).forEach((k, i) => out.push({ ...base, keep: k, name: k, scope: 'keep', hue: KEEPS[k].hue, price: costOf(h, k), ...put(1.0 + i * 0.5, 5.4) })); if (h.open > 1) out.push({ ...base, stone: true, name: 'Depth', scope: 'stone', hue: 0, ...put(-1.1, 5.4) }); this.pills = this.here.items = out; this.pillWait = 0.7;
    for (const q of out) this.pushOut(q, 1, 0);
  }
  // Up into the next world. `way` is the exit taken; the land below and the pieces above come from its seed.
  startClimb(way = null) {
    const n = this.floor.n + 1, r = rng(this.floor.seed * 7 + 19), P = PATHS[way?.path] || PATHS[this.floor.path], hard = clamp((actOf(n) - 1) * 0.4 + (this.depth - 1) * 0.12, 0, 1), kind = P.lands[Math.floor(r() * P.lands.length)], c = makeClimb(r, { kind: kind === 'sea' ? 'isles' : kind, seed: this.floor.seed + 31, hard }), p = this.p;
    this.here = { type: 'climb', cleared: true, seen: true, items: [], seed: this.floor.seed, arena: c.arena, way, top: c.top, order: c.order, hard, t: 0, best: 0, dark: -4, got: 0, falls: 0, door: 0, last: null, height: c.height, hue: P.hue }; this.room = c.arena; this.roomKey++; for (const k of ['shots', 'pills', 'exits', 'bombs', 'trail', 'wakes', 'enemies']) this[k] = []; Object.assign(p, { x: c.start.x, z: c.start.z, y: 0, vx: 0, vz: 0, vy: 0, dash: 0, swing: null, guard: false, ground: true }); this.here.best = this.ground(p.x, p.z); this.here.dark = this.here.best - 6; p.yaw = p.face = yawOf(c.arena.isles[0].x - p.x, c.arena.isles[0].z - p.z); this.pals.forEach(q => { q.x = p.x; q.z = p.z; }); this.stats.climbs = (this.stats.climbs || 0) + 1; this.emit('climb', { yaw: p.yaw });
  }
  enter(room, from) {
    if (this.here) this.here.items = this.pills; this.here = room; const first = !room.seen; room.seen = true; this.shots = []; this.trail = []; this.wakes = []; this.bombs = []; this.exits = room.exits || []; this.beamOn = 0;
    const m = this.m, p = this.p;
    if (!room.arena || room.arena.radius !== m.radius) { room.arena = room.type === 'start' && this.floor.n === 1 ? { radius: m.radius, blocks: ROOM.blocks.filter(b => Math.abs(b.x) > 3).map((b, i) => ({ ...b, h0: b.h, ph: i })), pads: [] } : makeRoom(rng(room.seed), m.radius, m.pads); this.clearWays(room.arena, room.type !== 'fight'); this.dress(room.arena, room.seed, this.placeFor(room), room.type === 'fight'); }
    this.room = room.arena; this.roomKey++;
    if (from !== null) { const R = m.radius - 3.4, d = DIRS[from]; p.x = -d[0] * R; p.z = -d[1] * R; p.y = 0; p.dash = 0; p.strike = false; p.iframe = Math.max(p.iframe, 0.5); this.pals.forEach(q => { q.x = p.x; q.z = p.z; }); } else { p.x = 0; p.z = 0; p.y = 0; }
    this.pushOut(p, this.body.r, 0); this.pills = room.items; this.pillWait = 0.7;
    this.hitsAt = this.stats.hits; if (first) { this.stats.rooms++; const r = rng(room.seed + 5), f = this.floor.n;
      if (room.type === 'fight' || room.type === 'boss') this.waveT = 0.5; else room.cleared = true;
      if (room.type === 'treasure') this.pills = this.lay(['hero', 'gun', ['foe', 'room', 'all'][Math.floor(r() * 3)], 'gear', ...Array(this.floor.mul.treasure).fill('all')], 0, 0);
      if (room.type === 'secret') { this.pills = this.lay(['deal', 'all'], 0, 0); this.pay(4); this.emit('ink'); }
      if (room.type === 'shop') this.stock();
    }
    this.emit('room', { type: room.type, first });
  }
  // A shop sells four things, a heart, and a die that brings new things in. Prices climb with the floors.
  stock(rolls = 0) {
    const r = this.offerRand, f = this.floor.n, m = this.floor.mul, tag = q => { q.price = Math.max(1, (q.heal ? 4 : q.gear ? 5 : q.scope === 'all' ? 8 : 6) + f + m.price); return q; }; this.pills = this.lay(['gun', 'hero', ['all', 'room', 'foe'][Math.floor(r() * 3)], 'gear', 'heal'], 0, 0).map(tag);
    const a = this.p.yaw, d = { name: 'Die', dice: true, rolls, scope: 'dice', scopes: [], effects: [], hue: 46, hue2: 46, seed: 3, x: -Math.sin(a) * 5, z: -Math.cos(a) * 5, price: Math.max(1, 2 + rolls * 2 + (f >> 1)) }; this.pushOut(d, 1.2, 0); d.cold = rolls > 0; this.pills.push(d); this.here.items = this.pills;
  }
  // ---- the big moments ----
  // A clean fight can leave a seed. Touch it and the world opens into a meadow: no enemies, six flowers to wake.
  enterWonder(kind = ['meadow', 'giant'][(this.stats.wonders || 0) % 2], home = false) {
    const big = kind === 'giant', back = this.here, r = rng(back.seed + 9), R = 72, land = new Land(kind, back.seed, R), blooms = [], from = { x: this.p.x, z: this.p.z }; back.bloom = null; back.items = this.pills; const a0 = r() * 6.283;
    if (big) [21, 9, -4, -18, -33].forEach((z, i) => blooms.push({ x: (i % 2 ? 1 : -1) * (5 + r() * 2) * (i === 4 ? 0 : 1), z, on: false, hue: [150, 190, 215, 262, 46][i] }));
    else for (let i = 0; i < 6; i++) { const a = a0 + i * 1.05 + r() * 0.4, d = 20 + i * 6 + r() * 5; blooms.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, on: false, hue: [46, 95, 150, 190, 262, 28][i] }); }
    this.here = { type: 'wonder', kind, home, cleared: true, seen: true, back, from, blooms, items: [], seed: back.seed, arena: { radius: R, blocks: big ? [[-8, 20], [8, 6], [-9, -8], [9, -22]].map(([x, z], i) => ({ x, z, w: 2.2, d: 2.2, h: 2.4, h0: 2.4, ph: i })) : [], pads: [], land, oval: big ? { w: 13.5, d: 39 } : null } }; this.room = this.here.arena; this.roomKey++; this.pills = []; this.shots = []; this.exits = []; const p = this.p; p.x = p.y = 0; p.z = big ? 31 : 0; this.pals.forEach(q => { q.x = 0; q.z = p.z; }); this.stats.wonders = (this.stats.wonders || 0) + 1; this.emit('wonder', { kind, home });
  }
  stepWonder() {
    const w = this.here, p = this.p, left = w.blooms.filter(b => !b.on); for (const b of left) if (Math.hypot(b.x - p.x, b.z - p.z) < 2.6) { b.on = true; this.addColour(0.6); w.woke = this.time; this.emit(w.kind === 'giant' ? 'lamp' : 'bloom', { x: b.x, y: 0, z: b.z, hue: b.hue, n: w.blooms.length - left.length + 1 }); }
    if (!w.door && w.blooms.every(b => b.on)) { const f = dirOf(p.yaw); w.door = { x: p.x * 0.85 + f.x * 7, z: p.z * 0.85 + f.z * 7, t: 1 }; this.pushOut(w.door, 2.5, 0); }
    if (w.door) { w.door.t -= 1 / 120; if (w.door.t <= 0 && Math.hypot(w.door.x - p.x, w.door.z - p.z) < 1.5) { if (w.home) { this.state = 'won'; this.stats.won = true; this.emit('won'); return; } p.hp = Math.min(p.maxHp, p.hp + 30); this.pay(5); this.enter(w.back, null); p.x = w.from.x; p.z = w.from.z; this.pushOut(p, this.body.r, 0); this.pills = this.lay(['all']); this.here.items = this.pills; this.emit('ink'); } }
  }
  startRide(kind = ['slide', 'clouds'][(this.stats.rides || 0) % 2], way = null) { if (kind === 'climb') return this.startClimb(way); this.way = way; this.ride = new (kind === 'clouds' ? Flight : Ride)(rng(this.floor.seed + 31)); this.shots = []; this.pills = []; this.exits = []; this.bombs = []; this.trail = []; this.p.dash = 0; this.p.swing = null; this.p.guard = false; this.roomKey++; this.stats.rides = (this.stats.rides || 0) + 1; this.emit('ride', { yaw: this.ride.at(4).yaw }); }
  stepRide(dt, it) {
    const R = this.ride, p = this.p, done = R.step(dt, it, (t, e) => this.emit(t === 'dash' ? 'swoosh' : t, e)), q = R.on(R.s, R.u, R.y), g = R.at(R.s); [p.x, p.y, p.z] = q; p.face = p.yaw = g.yaw - R.v * 0.35; p.vx = p.vz = 0; p.ground = !R.fly && R.y <= 0; p.stride = 0; p.target = null;
    if (done) { this.pay(Math.floor(R.got / 8)); this.ride = null; this.newFloor(this.floor.n + 1, this.way); }
  }
  // Puts another land under the room you are in: the title's shortcut, and tests.
  tour(kind) { const a = this.here?.arena || this.room; a.blocks = []; this.dress(a, a.seed_ = (a.seed_ || this.seed) + 7, kind, true); this.roomKey++; this.p.x = this.p.z = this.p.y = 0; this.egg = null; }
  // Keeps the way in from every side open, and the middle clear where things are laid out.
  // A way out is never inside a block: the block goes, not the way.
  openWays(ways) { const a = this.room, n = a.blocks.length; a.blocks = a.blocks.filter(b => !ways.some(q => Math.hypot(Math.max(0, Math.abs(q.x - b.x) - b.w / 2), Math.max(0, Math.abs(q.z - b.z) - b.d / 2)) < 1.6)); if (a.blocks.length < n) this.roomKey++; }
  clearWays(a, middle) { const R = a.radius; a.blocks = a.blocks.filter(b => { const hit = (x, z, r) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w / 2), Math.max(0, Math.abs(z - b.z) - b.d / 2)) < r; return !(middle && hit(0, 0, 8)) && !DIRS.some(([u, v]) => hit(u * (R - 2), v * (R - 2), 4.5)); }); a.pads = a.pads.filter(q => !DIRS.some(([u, v]) => Math.hypot(q.x - u * (R - 3), q.z - v * (R - 3)) < 4)); }
  // Lays pills in a row in front of the player, or around a point.
  lay(scopes, cx = null, cz = null) {
    const r = this.offerRand, p = this.p, l = Math.hypot(p.x, p.z) || 1, k = Math.min(6, l) / l * 0.5, f = dirOf(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw), spots = [], fixed = cx !== null, laid = [];
    return scopes.map((scope, i) => { const side = (i - (scopes.length - 1) / 2 + (fixed ? 0 : 0.55)) * 2.8, o = fixed ? { x: cx + rx * side, z: cz + rz * side } : { x: p.x * (1 - k) + f.x * 5.5 + rx * side, z: p.z * (1 - k) + f.z * 5.5 + rz * side };
      for (let n = 0; n < 8; n++) { for (const q of spots) { const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz) || 1; if (d < 2.6) { o.x = q.x + (dx || 1) / d * 2.7; o.z = q.z + dz / d * 2.7; } } this.pushOut(o, 1.2, 0); } spots.push(o);
      if (scope === 'gear') { const g = makeGear(r, !!this.bird, laid); laid.push(g.gear); return { ...g, ...o }; }
      return { ...(scope === 'heal' ? { name: 'Health', heal: 30, scope, scopes: [], effects: [], hue: 0, hue2: 0, seed: 1 } : makePill(r, this.m, p.parts, scope, this.taken.length)), ...o }; });
  }
  stepMap(dt) {
    const R = this.here, p = this.p; if (R.type === 'climb') { if (stepClimb(this, dt)) { this.mend(15); this.newFloor(this.floor.n + 1, R.way); } return; } if (R.type === 'wonder') return this.stepWonder(); if (R.bloom && Math.hypot(R.bloom.x - p.x, R.bloom.z - p.z) < 1.2) return this.enterWonder();
    if (!R.cleared) { if (this.enemies.length > (R.waves > 0 && R.type === 'fight' ? 1 : 0)) return; // the next wave does not wait for the last straggler
      this.waveT -= dt; if (this.waveT > 0) return;
      if (R.waves > 0) { R.waves--; this.waveT = 0.7; if (R.type === 'boss') { this.wave++; const far = p.x * p.x + p.z * p.z < 9 ? -8 : 0; const e = this.spawn(this.floor.last ? 'other' : 'boss', 0, far); e.name = this.floor.last ? e.d.name : bossName(this.floor.seed); this.emit('boss', { name: e.name }); } else { this.wave++; this.spawnList(makeWave(this.fxRand, this.heat * GROW.crowd, PATHS[this.floor.path].foes)); } } else this.clearRoom(); return; }
    if (this.pills.length) this.stepPills(dt);
    for (const q of this.exits) { q.t -= dt; if (q.t > 0 || Math.hypot(p.x - q.x, p.z - q.z) > 1.1 || p.y > 1) continue; if (q.home) { this.exits = []; return this.enterWonder('meadow', true); } this.mend(20); return q.ride ? this.startRide(q.ride, q) : this.newFloor(this.floor.n + 1, q); }
    for (const g of this.gates) { const d = Math.hypot(p.x - g.x, p.z - g.z);
      if (g.hidden) { if (p.dash > 0 && d < 2.6) { this.floor.rooms.find(o => o.type === 'secret').found = true; this.emit('secret', { x: g.x, y: 0, z: g.z }); } }
      else if (d < 1.35 && p.y < 2.5) return this.enter(g.to, g.i); }
  }
  clearRoom() {
    const R = this.here, boss = R.type === 'boss'; R.cleared = true; this.rest(boss); this.pay(boss ? 6 : this.stats.hits === this.hitsAt ? 2 : 1); this.shots = this.shots.filter(s => s.mine); this.emit('clear', { boss });
    if (!boss && this.stats.hits === this.hitsAt && (!this.stats.seeds || rng(R.seed + 21)() < 0.3)) { this.stats.seeds = (this.stats.seeds || 0) + 1; const f = dirOf(this.p.yaw), o = { x: this.p.x * 0.5 - f.x * 5, z: this.p.z * 0.5 - f.z * 5 }; this.pushOut(o, 1.5, 0); R.bloom = o; this.emit('seed', { ...o, y: 0 }); }
    if (boss && this.floor.last) { this.stats.bosses++; this.pills = []; this.exits = R.exits = [{ home: true, x: 0, z: 0, t: 2.5 }]; return; }
    if (boss) { this.stats.bosses++; this.pills = this.lay(['all', this.p.maxHp > 80 ? 'deal' : 'gun', 'hero']); this.pillWait = 0.7; const p = this.p, f = dirOf(p.yaw), ways = makeExits(rng(this.floor.seed + 41), this.floor.n + 1, this.floor.rooms.some(q => q.found), this.home.wins), l = Math.hypot(p.x, p.z), k = l > 9 ? 9 / l : 1; this.exits = R.exits = ways.map((q, i) => { const s = (i - (ways.length - 1) / 2) * 5.2, o = { ...q, x: p.x * k - f.x * 7 + Math.cos(p.yaw) * s, z: p.z * k - f.z * 7 - Math.sin(p.yaw) * s, t: 1.2, face: p.yaw }; const l = Math.hypot(o.x, o.z), m = this.room.radius - 1.6; if (l > m) { o.x *= m / l; o.z *= m / l; } return o; }); this.openWays(this.exits); }
    else if (R.reward === 'pill') { const bag = ['hero', 'gun', 'foe', 'room'], r = this.offerRand, a = bag.splice(Math.floor(r() * 2), 1)[0], b = r() < 0.2 ? 'all' : bag[Math.floor(r() * 3)]; this.pills = this.lay([a, b]); this.pillWait = 0.7; }
    else if (R.reward === 'gear') { this.pills = this.lay(['gear']); this.pillWait = 0.4; }
    else if (R.reward === 'heal') { this.pills = this.lay(['heal']); this.pillWait = 0.4; } else { this.pay(3); this.emit('ink'); }
  }

  // ---- pills ----
  // The body the pills have made. Asked for every frame, worked out only when something was taken.
  get morph() { const p = this.p, k = `${this.taken.length}/${p.growths.length}/${this.forms.length}/${Object.values(p.parts).join('')}`; if (k !== this.morphKey) { const f = this.forms.at(-1); this.morphKey = k; this.morph_ = morphOf(p, this.taken.length, f, f && FAMILIES[f].growths); } return this.morph_; }
  level(part) { return this.p.parts[part] || 0; }
  get mutation() { return this.taken.length; }
  // Three pills, each about something different. Every third time, one of them changes everything.
  offer() {
    const r = this.offerRand, bag = ['hero', 'gun', 'foe', 'room'], scopes = []; this.offers++;
    if (this.offers % 3 === 0 || r() < 0.12) scopes.push('all'); scopes.push(bag.splice(Math.floor(r() * 2), 1)[0]); if (scopes.length < 2 && this.taken.length > 1 && this.p.maxHp > 80 && r() < 0.3) scopes.push('deal'); while (scopes.length < 3) scopes.push(bag.splice(Math.floor(r() * bag.length), 1)[0]);
    this.pills = this.lay(scopes);
    this.pillT = 20; this.pillWait = 0.7; this.emit('offer');
  }
  stepPills(dt) {
    const p = this.p; this.pillT -= dt; this.pillWait -= dt; const got = this.pillWait <= 0 && this.pills.find(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.2 && p.y < 1.6 && !q.cold); for (const q of this.pills) if (q.cold && Math.hypot(q.x - p.x, q.z - p.z) > 1.9) q.cold = false;
    if (this.map) { // a room keeps what you leave; a shop sells one thing at a time
      if (!got) { this.short = null; return; }
      if (got.stone) { const h = this.home; h.depth = this.depth = h.depth % h.open + 1; got.cold = true; this.floor.mul = deepen(baseFloor(), this.depth); this.emit('depth', { n: this.depth, word: twistOf(this.depth)?.word || '', x: got.x, y: 0, z: got.z }); return; }
      if (got.keep) { if (!buy(this.home, got.keep)) { if (this.short !== got) { this.short = got; this.emit('short'); } return; } const k = got.keep, h = this.home; if (k === 'heart') { this.fit(); this.p.hp = this.p.maxHp; } if (k === 'purse') this.pay(KEEPS.purse.per); if (k === 'again') this.lives = 1; if (k === 'eye') for (const q of this.floor.rooms) if (q.type !== 'secret') q.known = true; this.emit('keep', { k, hue: got.hue, x: got.x, y: 0, z: got.z }); const left = has(h, k) < KEEPS[k].n; if (left) { got.price = costOf(h, k); got.cold = true; } else this.pills = this.pills.filter(q => q !== got); this.here.items = this.pills; return; }
      if (got.price) { if (this.ink < got.price) { if (this.short !== got) { this.short = got; this.emit('short'); } return; } this.ink -= got.price; this.stats.spent += got.price; }
      if (got.dice) { this.emit('roll', { x: p.x, y: p.y, z: p.z }); this.stock(got.rolls + 1); this.pillWait = 0.5; return; }
      if (got.gear) { const old = this.equip(got); this.pills = this.pills.filter(q => q !== got); if (old) this.pills.push(old); this.here.items = this.pills; return; }
      if (got.heal) { this.mend(got.heal); this.emit('heal', { x: p.x, y: p.y, z: p.z }); } else this.take(got); this.pills = this.pills.filter(q => q !== got && (got.price || q.gear || q.keep || q.stone)); this.here.items = this.pills; return; }
    if (got) this.take(got); if (got || this.pillT <= 0) { this.pills = []; this.waveT = 1.6; }
  }
  // Takes a pill, or one effect by name.
  take(pill) {
    if (typeof pill === 'string') pill = { name: pill, scope: EFFECTS[pill].scope, scopes: [EFFECTS[pill].scope], effects: [{ k: pill, a: 0.5 }], hue: null, hue2: null, seed: 1 };
    const p = this.p, m = this.m, old = m.hp, room = m.layout, pads = m.pads;
    for (const { k, a } of pill.effects) { this.log.push({ k, a }); if (EFFECTS[k].part) { p.parts[k] = Math.min(MAX_LEVEL, this.level(k) + 1); p.tints[k] = pill.hue; if (k === 'body') p.spare = p.parts.body; if (k === 'leftHand') p.ward = 1; } }
    this.remod(); this.fit(old); this.mend(4);
    if (pill.growth) { p.growths.push({ ...pill.growth, hue: pill.hue, seed: pill.seed, born: this.taken.length }); if (p.growths.length > 9) p.growths.shift(); }
    if (m.layout !== room || m.pads !== pads) { const next = makeRoom(rng(pill.seed), m.radius, m.pads); if (m.layout === room) next.blocks = this.room.blocks, next.pads = next.pads.filter(q => !this.heightAt(q.x, q.z, 1.2)); if (this.map) { this.clearWays(next, this.here.type !== 'fight'); this.here.arena = next; if (m.layout === room) next.land = this.land; else this.dress(next, pill.seed, this.floor.last ? 'flat' : PLACES[pill.seed % PLACES.length], this.here.type === 'fight'); } else if (m.layout !== room) this.furnish(next, pill.seed, 'flat', false); this.room = next; this.openWays([...this.exits, ...[this.here?.bloom, this.here?.door, this.egg?.room === this.here && this.egg].filter(Boolean)]); this.pushOut(p, this.body.r, p.y); }
    this.taken.push(pill); if (pill.scopes.includes('room')) this.roomKey++; this.stats.pills.push(pill.name); this.emit('pill', { pill, x: p.x, y: p.y, z: p.z });
    const F = pill.family; if (F && !this.forms.includes(F) && this.taken.filter(q => q.family === F).length >= FAMILY_SIZE) { this.forms.push(F); this.log.push({ form: F }); this.remod(); this.fit(); this.emit('form', { form: F, hue: pill.hue, x: p.x, y: p.y, z: p.z }); }
    while (this.pals.length < m.pals) this.pals.push({ x: p.x, y: p.y + 2, z: p.z, t: this.pals.length * 0.3 });
  }
  // Modifiers are always worked out from scratch: pills in the order taken, then whatever is worn. That is what lets gear come off.
  remod() { const m = Object.assign(this.m, baseMods()); if (this.bird) m.bird = 1; for (const q of this.log) if (q.form) { FAMILIES[q.form].do(m); limit(m); } else applyEffect(m, q.k, q.a); for (const k in this.gear) { wear(m, this.gear[k]); limit(m); } if (this.bird) this.bird.feathers = Math.min(this.bird.feathers, this.plumage); }
  // Puts gear on; what was there drops at your feet, so you can always change your mind.
  equip(q) {
    const p = this.p, old = this.m.hp, was = this.gear[q.gear], had = this.plumage, { price, x, z, cold, ...g } = q; this.gear[q.gear] = g; this.remod(); this.fit(old); if (this.bird && !this.bird.off) this.bird.feathers = clamp(this.bird.feathers + this.plumage - had, 1, this.plumage);
    this.emit('gear', { gear: g, x: p.x, y: p.y, z: p.z }); return was ? { ...was, x: q.x, z: q.z, cold: true } : null;
  }
  // ---- the bird ----
  get riding() { return !!this.bird && !this.bird.off; }
  get plumage() { return Math.max(1, 3 + this.m.feathers); }
  get flaps() { return 1 + this.m.air + (this.riding ? Math.max(0, 2 + this.m.flaps) : 0); }
  hatch() { this.egg = null; this.bird = { feathers: 3, off: false, t: 0, spitT: 0 }; this.remod(); this.fit(); this.emit('hatch', { x: this.p.x, y: this.p.y, z: this.p.z }); }
  bolt() { this.bird.off = true; this.bird.t = 16; this.bird.x = this.p.x; this.bird.z = this.p.z; this.fit(); this.emit('bolt', { x: this.p.x, y: this.p.y, z: this.p.z }); }
  rest(full) { const b = this.bird; if (!b) return; if (b.off) { b.off = false; b.feathers = Math.max(1, this.plumage - 1); this.fit(); this.emit('back', { x: this.p.x, y: this.p.y, z: this.p.z }); } b.feathers = full ? this.plumage : Math.min(this.plumage, b.feathers + 1); }
  stepBird(dt) {
    const p = this.p, b = this.bird; if (this.egg && this.here === this.egg.room && Math.hypot(this.egg.x - p.x, this.egg.z - p.z) < 1.4) this.hatch(); if (!b) return;
    if (b.off) { b.t -= dt; if (b.t <= 0) { this.rest(); b.feathers = 1; } return; }
    if (!p.ground && p.vy < -2.5) for (const e of this.enemies) { if (!e.alive || e.state === 'arrive' || Math.hypot(e.x - p.x, e.z - p.z) > e.d.r + this.body.r + 0.25 || p.y > e.y + e.d.h + 0.25 || p.y < e.y + e.d.h * 0.35) continue; // Joust's rule: whoever is higher wins
      p.vy = 10.5; p.iframe = Math.max(p.iframe, 0.25); p.airJump = this.flaps; this.stats.stomps = (this.stats.stomps || 0) + 1; this.emit('stomp', { x: e.x, y: e.y + e.d.h, z: e.z }); this.addColour(0.2); if (this.m.quake) this.blast(p.x, p.y, p.z, 2.2 + this.m.quake, 10 * this.m.quake, 16 * this.m.quake, e); if (e.open > 0) this.meleeHit(e, 20, 20, 0, 0, 'stomp'); else this.hurtEnemy(e, 16 * this.m.stomp, 26 * this.m.stomp, 'pill'); break; }
    if (this.m.spit) { b.spitT -= dt * (0.6 + this.m.spit * 0.4); if (b.spitT <= 0) { let g = null, d = 18; for (const e of this.enemies) { const l = Math.hypot(e.x - p.x, e.z - p.z); if (e.alive && e.state !== 'arrive' && l < d) { d = l; g = e; } } if (g) { b.spitT = 0.9; b.peck = 0.2; const y = p.y + 1.7, dx = g.x - p.x, dy = g.y + g.d.h * 0.5 - y, dz = g.z - p.z, l = Math.hypot(dx, dy, dz) || 1; this.shots.push({ mine: true, spark: true, x: p.x, y, z: p.z, vx: dx / l * 26, vy: dy / l * 26, vz: dz / l * 26, r: 0.2, damage: 7, poise: 6, home: true, pierce: false, bounce: 0, hit: new Set(), life: 1.4 }); } else b.spitT = 0.1; } }
  }
  fit(old = this.p.maxHp - 100) { const p = this.p, m = this.m, up = this.riding ? 0.95 * m.size : 0; this.body = { r: (BODY.r + (up ? 0.14 : 0)) * m.size, h: BODY.h * m.size + up, muzzle: BODY.muzzle * m.size + up * 0.8 }; p.maxHp = 100 + m.hp + (this.map ? worth(this.home, 'heart') : 0); p.hp = Math.min(p.maxHp, Math.max(1, p.hp + Math.max(0, m.hp - old))); }
  // Helpers trail behind and shoot whatever is nearest.
  stepPals(dt) {
    const p = this.p; this.pals.forEach((q, i) => { const a = this.time * 0.9 + i / this.pals.length * 6.283, tx = p.x + Math.cos(a) * 1.7, tz = p.z + Math.sin(a) * 1.7, ty = p.y + 1.7 + Math.sin(this.time * 3 + i) * 0.2, k = Math.min(1, dt * 6); q.x += (tx - q.x) * k; q.y += (ty - q.y) * k; q.z += (tz - q.z) * k; q.t -= dt; if (q.t > 0) return;
      let e = null, bd = 16; for (const g of this.enemies) { const d = Math.hypot(g.x - q.x, g.z - q.z); if (g.alive && g.state !== 'arrive' && d < bd) { bd = d; e = g; } } if (!e) return; q.t = 0.9; const dx = e.x - q.x, dy = e.y + e.d.h / 2 - q.y, dz = e.z - q.z, l = Math.hypot(dx, dy, dz) || 1; q.face = yawOf(dx, dz);
      this.shots.push({ mine: true, spark: true, home: true, x: q.x, y: q.y, z: q.z, vx: dx / l * 22, vy: dy / l * 22, vz: dz / l * 22, r: 0.18, damage: 6 * Math.max(1, this.m.dmg), poise: 6 * Math.max(1, this.m.dmg), hit: new Set(), life: 1.5 }); });
  }
  // Bombers leave a marked circle that goes off a moment later.
  stepBombs(dt) { for (const b of this.bombs) { b.t -= dt; if (b.t <= 0) { this.emit('slam', { x: b.x, z: b.z }); if (Math.hypot(b.x - this.p.x, b.z - this.p.z) < b.R && this.p.y < 1.4) this.hitPlayer(b.damage || 14, b.x, b.z, b.foe || 'bomb'); if (!b.foe) for (const e of [...this.enemies]) if (e.alive && e.state !== 'arrive' && Math.hypot(b.x - e.x, b.z - e.z) < b.R + e.d.r) this.hurtEnemy(e, 25, 30, 'pill'); } } this.bombs = this.bombs.filter(b => b.t > 0); }
  // Healing thins out as an endless run goes on, or good builds would never end.
  heal(n) { this.mend(n / (this.map ? 1 + this.heat * GROW.thin : this.endless ? 1 + Math.max(0, this.wave - 3) * 0.14 : 1)); }
  mend(n) { const p = this.p, was = p.hp; if (this.map) n *= 1 + worth(this.home, 'mend') / 100; p.hp = Math.min(p.maxHp, p.hp + n); this.stats.healed += p.hp - was; }
  // Hurts every enemy around a point.
  blast(x, y, z, R, damage, poise, skip = null) { this.emit('blast', { x, y, z, R }); for (const e of [...this.enemies]) { if (!e.alive || e === skip || e.state === 'arrive') continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1; if (d > R + e.d.r) continue; e.kx += dx / d * 5; e.kz += dz / d * 5; this.hurtEnemy(e, damage, poise, 'pill'); } }
  stepRoom(dt) {
    const m = this.m, p = this.p; if (m.piston) for (const b of this.room.blocks) b.h = b.h0 * (0.6 + 0.4 * Math.sin(this.time * 0.9 + b.ph));
    if (p.ground && p.dash <= 0) for (const q of this.room.pads) if (p.y < 0.2 && Math.hypot(q.x - p.x, q.z - p.z) < 1) { p.vy = 17; p.y += 0.05; p.ground = false; p.coyote = 0; p.airJump = 1 + m.air; this.emit('pad', { x: q.x, y: 0, z: q.z }); }
    stepLoft(this, dt); stepTide(this, dt); if (!m.beams) return; this.beam += dt * 0.55; this.beamOn = clamp(this.beamOn + (this.enemies.length ? dt * 0.6 : -dt * 3), 0, 1); if (this.beamOn < 1 || p.y > 0.6) return;
    for (let i = 0; i < m.beams; i++) { const a = this.beam + i / m.beams * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), along = p.x * c + p.z * q; if (along > 1.5 && Math.abs(-p.x * q + p.z * c) < this.body.r + 0.08) this.hitPlayer(12, p.x + q * 2, p.z - c * 2, 'sweeper'); }
  }

  // ---- step ----
  step(dt, it) {
    if (this.state !== 'playing') return;
    this.time += dt; this.stats.time = this.time; this.stats.weaponTime[this.weaponId] = (this.stats.weaponTime[this.weaponId] || 0) + dt; if (this.ride) return this.stepRide(dt, it);
    const wdt = (this.slow > 0 ? dt * FLURRY.slow : dt) * (this.m.still ? 0.3 + 0.7 * Math.min(1, Math.hypot(this.p.vx, this.p.vz) / 6) : 1); this.slow = Math.max(0, this.slow - dt);
    this.stepPlayer(dt, it); this.stepBird(dt); stepWake(this, dt, wdt); stepMoon(this, dt, wdt); this.stepRoom(wdt); if (this.state !== 'playing') return; this.stepTrail(dt); this.stepPals(dt); this.stepBombs(wdt); if (this.state !== 'playing') return; this.stepEnemies(wdt); if (this.state !== 'playing') return; stepBody(this, dt); this.stepShots(dt, wdt);
    this.enemies = this.enemies.filter(e => e.alive);
    if (this.map) { if (this.state === 'playing') this.stepMap(dt); return; }
    if (this.state === 'playing' && !this.enemies.length) { if (this.wave >= 0 && this.waveT <= 0) { this.waveT = 1.3; this.stats.waves = this.wave + 1; if (this.endless || this.wave + 1 < this.waves.length) this.offer(); } if (this.pills.length) this.stepPills(dt); else this.waveT -= dt; if (this.waveT <= 0) this.nextWave(); }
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
    if (p.ground) { p.coyote = MOVE.coyote; p.airJump = this.flaps; }
    if (p.jumpBuf > 0 && (p.coyote > 0 || p.airJump)) { const air = p.coyote <= 0; if (air) p.airJump--; if (this.riding) { this.bird.flap = 1; } p.vy = MOVE.jump * this.m.jump * (this.riding ? 1 : 1 + this.morph.legs * 0.35) * (air && this.riding ? 0.82 : 1) * (!air && p.surf > 0.5 ? TIDE.hop : 1); p.ground = false; p.coyote = 0; p.jumpBuf = 0; if (p.surf > 0.5 && this.room.tide && !air) { const t = this.room.tide; p.vx += t.x * TIDE.speed; p.vz += t.z * TIDE.speed; p.surf = 0; } this.emit('jump'); }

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
      const s = MOVE.speed * this.m.speed * (it.sprint && !p.guard ? MOVE.sprint : 1) * (p.guard ? 0.5 : p.swing ? 0.65 : 1) * this.slope(mx, mz) * (this.riding ? 1.18 * this.m.birdSpeed : 1) * (this.here?.type === 'wonder' ? 1.55 : 1), a = Math.min(1, dt * (p.ground ? MOVE.accel * this.m.grip : MOVE.airAccel));
      p.vx += (mx * s - p.vx) * a; p.vz += (mz * s - p.vz) * a;
    }
    this.stepSwing(dt, it, w, mx, mz);

    // integrate, then resolve blocks at the real height
    const ox = p.x, oz = p.z, g0 = this.ground(ox, oz); p.x += p.vx * dt; p.z += p.vz * dt; this.pushOut(p, this.body.r, p.y);
    if (!p.ground && p.dash <= 0) p.y = Math.max(this.floorAt(p.x, p.z, p.y), p.y + g0 - this.ground(p.x, p.z)); // a jump is a true arc over the land
    if (p.dash <= 0) { const g = (p.vy > 0 ? MOVE.gravUp : MOVE.gravDown) * (Math.abs(p.vy) < MOVE.apexBand ? MOVE.apexHang : 1); p.vy -= g * this.m.grav * (this.riding && p.vy < 0 ? 0.72 : 1) * dt; p.y += p.vy * dt; }
    const h = this.floorAt(p.x, p.z, p.y), was = p.ground; if (p.y <= h || (p.ground && p.y - h < MOVE.stepUp && p.vy <= 0)) { p.y = h; if (!was) { this.emit('land', { v: p.vy }); if (p.vy < -9 && this.level('leftFoot')) this.slamDown(); landBody(this, p.vy); } p.vy = 0; p.ground = true; } else p.ground = false;
    if (p.strike) this.dashContact(ox, oz); if (p.dash <= 0) p.strike = false;
    const sp = Math.hypot(p.x - ox, p.z - oz) / dt; p.stride += sp * dt; if (sp > 2) this.stats.moving += dt;

    // gun
    const locked = p.target && it.autoFire;
    if ((it.fire || locked) && p.fireT <= 0 && !p.swing && !p.guard) this.fire(it);
    // face the aim while fighting, the way you run otherwise
    const want = p.faceHold > 0 || p.guard || p.swing ? (p.swing ? p.swing.yaw : p.yaw) : p.dash > 0 ? yawOf(p.dashX, p.dashZ) : ml > 0.1 ? yawOf(mx, mz) : p.face;
    p.face += angDiff(want, p.face) * Math.min(1, dt * 18);
  }
  slope(mx, mz) { if (this.land.flat) return 1; const p = this.p; return 1 + clamp(this.ground(p.x, p.z) - this.ground(p.x + mx, p.z + mz), -0.4, 0.5) * 0.55; } // slower up, faster down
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
    const p = this.p, c = this.cameraRay(it.yaw, it.pitch); let best = null, bd = it.assist; const G = this.ground(p.x, p.z);
    for (const e of this.enemies) { if (!e.alive || e.state === 'arrive') continue; const ey = e.y + e.d.h * 0.55, dx = e.x - c.x, dy = ey + this.ground(e.x, e.z) - c.y - G, dz = e.z - c.z, l = Math.hypot(dx, dy, dz), dot = (dx * c.f.x + dy * c.f.y + dz * c.f.z) / l;
      if (dot > bd && !this.blocked(p.x, p.y + this.body.muzzle, p.z, e.x, ey, e.z)) { bd = dot; best = e; } }
    return best;
  }
  fire(it) {
    const p = this.p, g = this.weapon.gun, c = this.cameraRay(it.yaw, it.pitch), t = p.target, sx = p.x, sy = p.y + this.body.muzzle, sz = p.z;
    const tx = t ? t.x : c.x + c.f.x * 45, ty = t ? t.y + t.d.h * 0.55 : c.y + c.f.y * 45, tz = t ? t.z : c.z + c.f.z * 45, l = Math.hypot(tx - sx, ty - sy, tz - sz) || 1;
    const m = this.m, power = (1 + 0.2 * this.level('rightHand')) * m.dmg, n = Math.min(m.split, Math.max(1, 150 - this.shots.length)), yaw0 = yawOf(tx - sx, tz - sz), flat = Math.hypot(tx - sx, tz - sz) / l;
    p.fireT = g.interval / m.rate; p.faceHold = 0.5;
    for (let i = 0; i < n; i++) { const f = dirOf(yaw0 + (i - (n - 1) / 2) * 0.085), life = m.boom ? 1.3 : 1.6; this.shots.push({ mine: true, gun: true, x: sx, y: sy, z: sz, vx: f.x * flat * g.speed, vy: (ty - sy) / l * g.speed, vz: f.z * flat * g.speed, r: g.r * m.shotSize, free: !t && !this.land.flat, damage: g.damage * power, poise: g.poise * power, pierce: !!g.pierce || !!m.pierce || !!m.boom, home: m.home > 0, turn: m.home * 2.2, fast: g.speed, bounce: m.bounce, back: m.boom ? 0.5 : 0, age: 0, hit: new Set(), life }); }
    this.emit('fire', { weapon: this.weaponId });
  }

  startDash(dir, strike) {
    const p = this.p, w = this.weapon; let time = MOVE.dashTime * this.m.dash;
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
  // Where you will be, not where you are: running in one line is no longer a dodge, turning or dashing is.
  lead(e, speed, time = 0) { const p = this.p; if (!this.map) return [p.x, p.z]; const t = (time || Math.min(0.75, Math.hypot(p.x - e.x, p.z - e.z) / speed)) * Math.min(0.95, GROW.lead0 + this.heat * GROW.lead), c = p.dash > 0 ? 0.25 : 1; return [p.x + p.vx * t * c, p.z + p.vz * t * c]; }
  // Is an attack about to land right now?
  threatNear() {
    const p = this.p;
    for (const e of this.enemies) { const a = e.d.attack, d = Math.hypot(e.x - p.x, e.z - p.z); if (KINDS[a.kind]?.threat?.(this, e, d)) return e; if (a.kind === 'lunge' && ((e.state === 'wind' && e.t < 0.16 && d < a.range) || (e.state === 'strike' && d < 5))) return e; if (a.kind === 'slam' && e.state === 'wind' && e.t < 0.28 && d < a.reach + 0.6) return e; if (a.kind === 'leap' && e.state === 'strike' && e.t < 0.25 && Math.hypot(e.tx - p.x, e.tz - p.z) < a.reach + 0.6) return e; }
    for (const b of this.bombs) if (b.t < 0.22 && p.y < 1.4 && Math.hypot(b.x - p.x, b.z - p.z) < b.R + 0.3) return b;
    for (const s of this.shots) if (!s.mine) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz); if (d < 2.4 && dx * s.vx + dz * s.vz > 0 && s.y > p.y - 0.3 && s.y < p.y + this.body.h) return s; }
    return null;
  }
  dashContact(ox, oz) {
    const p = this.p, k = this.weapon.strike;
    for (const e of this.enemies) { if (!e.alive || e.state === 'arrive' || p.tagged.has(e)) continue; if (p.y > e.y + e.d.h + 0.3 || p.y + this.body.h < e.y) continue; if (segPoint(ox, 0, oz, p.x, 0, p.z, e.x, 0, e.z) > e.d.r + 0.75 * this.m.reach) continue; p.tagged.add(e); this.meleeHit(e, k.damage * this.m.melee, k.poise * this.m.melee, p.dashX, p.dashZ, 'dash'); }
  }
  spark(e, i) { const a = i * 2.4 + this.time; this.shots.push({ mine: true, home: true, spark: true, x: e.x, y: e.y + e.d.h, z: e.z, vx: Math.cos(a) * 9, vy: 7, vz: Math.sin(a) * 9, r: 0.25, damage: 14, poise: 16, hit: new Set([e]), life: 2.2 }); }
  meleeHit(e, damage, poise, dx, dz, how) {
    const p = this.p;
    if (e.open > 0 && e.moves) { // a boss is not finished in one go, and shakes it off at once
      this.stats.finishes++; this.heal(6); p.dashCD = 0; if (p.dash > 0) p.refund = true; this.addColour(1); e.open = 0; e.firm = 5; e.state = 'recover'; e.t = 0.6; this.emit('finish', { x: e.x, y: e.y, z: e.z, h: e.d.h, dx, dz, how, weapon: this.weaponId }); return this.hurtEnemy(e, e.d.hp * (this.map ? 0.12 : 0.2), 0, 'melee');
    }
    if (e.open > 0) { // the finish
      this.stats.finishes++; this.heal(6 + 3 * this.level('rightHand')); for (let i = 0; i < this.level('head') * 2; i++) this.spark(e, i); p.dashCD = 0; if (p.dash > 0) p.refund = true; this.addColour(1); this.emit('finish', { x: e.x, y: e.y, z: e.z, h: e.d.h, dx, dz, how, weapon: this.weaponId }); return this.kill(e, 'melee');
    }
    const mul = this.damageMul() * (this.slow > 0 ? FLURRY.bonus : 1), shielded = this.shielded(e, p.x, p.z);
    const through = shielded && how === 'dash'; // the lance goes past a shield and leaves the back exposed
    this.hurtEnemy(e, shielded ? 0 : damage * mul, poise * mul * (shielded && !through ? 0.6 : 1), 'melee'); if (through && e.open <= 0) { e.state = 'recover'; e.t = 1.1; } e.kx += dx * 6; e.kz += dz * 6;
    this.emit(shielded ? 'clang' : 'cut', { x: e.x, y: e.y + e.d.h * 0.6, z: e.z, how });
  }
  shielded(e, x, z) { return !!e.d.shield && !e.open && (e.state === 'move' || e.state === 'wind') && Math.abs(angDiff(yawOf(x - e.x, z - e.z), e.yaw)) < e.d.shield; }
  hurtEnemy(e, damage, poise, by) {
    if (e.calm > 0) return; e.hp -= damage; e.flash = 1; e.reveal = 1; if (e.open <= 0 && !(e.firm > 0)) { e.poise -= poise * (e.moves && (e.state === 'wind' || e.state === 'strike') ? 0.35 : 1); if (e.poise <= 0 && e.hp > 0) this.openUp(e); }
    if (e.stages && e.phase < 2 && e.hp <= e.d.hp * (2 - e.phase) / 3) { e.hp = e.d.hp * (2 - e.phase) / 3; this.stage(e); return; }
    if (e.hp <= 0) this.kill(e, by);
  }
  openUp(e) { if (!e.d.hover) e.up = 0; e.aim = null; e.opens = (e.opens || 0) + 1; e.open = e.d.openTime; e.poise = e.d.poise * (e.moves ? 1 + e.opens * 0.2 : 1); // a boss learns: each time is harder than the last
    e.state = 'open'; e.t = e.d.openTime; this.emit('open', { x: e.x, y: e.y, z: e.z }); }
  kill(e, by) { if (!e.alive) return; e.alive = false; this.stats[by + 'Kills']++; if (by !== 'melee') this.addColour(0.2); this.emit('kill', { x: e.x, y: e.y, z: e.z, h: e.d.h, by, type: e.type }); const m = this.m; if (m.leech) this.heal(m.leech); if (e.champ) { this.heal(12); if (CHAMPIONS[e.champ].bomb) this.bombs.push({ x: e.x, z: e.z, t: 0.9, max: 0.9, R: 3 }); } if ((m.foeSplit || CHAMPIONS[e.champ]?.split) && !e.child) for (const q of [-1, 1]) { const c = this.spawn('runner', e.x + q * 0.9, e.z, true); c.t = 0.45; this.pushOut(c, c.d.r, 0); } if (m.foeBlast) this.blast(e.x, 0.5, e.z, 1.8 + m.foeBlast * 0.8, 14 * m.foeBlast, 16 * m.foeBlast, e); }

  stepSwing(dt, it, w, mx, mz) {
    const p = this.p; if (w.melee !== 'swing') return; if (it.melee) p.swingBuf = 0.2;
    if (p.swing) {
      const s = p.swing, k = s.k; s.t += dt; if (s.t < k.hitAt + 0.05) { p.vx = s.x * k.lunge * s.go + mx * 3; p.vz = s.z * k.lunge * s.go + mz * 3; }
      if (!s.done && s.t >= k.hitAt) { s.done = true; let n = 0; for (const e of this.enemies) { if (!e.alive || e.state === 'arrive') continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d > k.reach * this.m.reach + e.d.r || p.y > e.y + e.d.h + 0.4 || p.y + this.body.h < e.y || (d > 0.9 && Math.abs(angDiff(yawOf(dx, dz), s.yaw)) > k.arc)) continue; n++; this.meleeHit(e, k.damage * this.m.melee, k.poise * this.m.melee, dx / (d || 1), dz / (d || 1), 'swing'); } this.emit('swing', { n, i: s.i }); }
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
  hitPlayer(damage, fx, fz, by = null) {
    const p = this.p; if (p.iframe > 0) return 'dodged'; damage *= this.soft * (this.weapon.take || 1);
    if (p.guard && Math.abs(angDiff(yawOf(fx - p.x, fz - p.z), p.yaw)) < GUARD_ARC) { if (p.guardT <= PARRY) { this.stats.parries++; this.addColour(0.5); p.iframe = 0.2; this.emit('parry', { x: p.x, y: p.y + 1.1, z: p.z }); return 'parried'; } damage *= 0.2; this.emit('block'); p.hp -= damage; if (p.hp <= 0) this.die(); return 'blocked'; }
    if (p.ward) { p.ward = 0; p.wardT = 11 - 3 * this.level('leftHand'); p.iframe = 0.5; this.emit('ward', { x: p.x, y: p.y + 1, z: p.z }); return 'blocked'; }
    if (this.riding) { damage *= 0.65; if (--this.bird.feathers <= 0) this.bolt(); }
    const who = by?.type || by || '?'; this.stats.hurtBy[who] = (this.stats.hurtBy[who] || 0) + damage; p.hp -= damage; p.iframe = 0.55; p.hurtT = 0.35; this.stats.hits++; if (p.swing) this.stats.hitsWhileSwinging++; p.colour = Math.max(0, Math.ceil(p.colour) - 1); this.emit('hurt'); hurtBody(this); if (p.hp <= 0) this.die(); else if (this.m.thorns) this.blast(p.x, p.y, p.z, 3 + this.m.thorns, 12 * this.m.thorns, 18 * this.m.thorns); return 'hit';
  }
  die() { if (this.lives > 0) { this.lives--; this.p.hp = this.p.maxHp * 0.5; this.p.iframe = 2.5; this.shots = this.shots.filter(q => q.mine); this.blast(this.p.x, this.p.y, this.p.z, 6, 20, 80); this.emit('again', { x: this.p.x, y: this.p.y, z: this.p.z }); return; } this.p.hp = 0; this.state = 'dead'; this.emit('dead'); }

  stepEnemies(whole) {
    const p = this.p, crowd = MAX_ATTACKERS + this.m.crowd + (this.map ? Math.floor(GROW.gang0 + this.heat * GROW.gang) : this.endless ? Math.min(6, Math.floor(this.wave / 3)) : 0); const far = e => this.map && !!e.d.keep, busy = [0, 0], gap = this.map ? GROW.rest : 1; for (const e of this.enemies) if (e.state === 'wind' || e.state === 'strike') busy[+far(e)]++; // on the map, those who shoot and those who charge take turns separately
    for (const e of this.enemies) {
      if (!e.alive) continue; e.cold = Math.max(0, e.cold - whole); const dt = e.cold > 0 ? whole * 0.55 : whole, d = e.d, a = d.attack, K = KINDS[a.kind]; e.calm = Math.max(0, (e.calm || 0) - dt); e.firm = Math.max(0, (e.firm || 0) - dt); if (e.beam && (e.beam.t -= dt) <= 0) e.beam = null; let dx = p.x - e.x, dz = p.z - e.z; const dist = Math.hypot(dx, dz) || 1; dx /= dist; dz /= dist;
      e.t -= dt; e.wait -= dt; e.flash = Math.max(0, e.flash - dt * 6); const ox = e.x, oz = e.z; let vx = 0, vz = 0;
      const show = e.state === 'wind' || e.state === 'strike' || e.open > 0 ? 1 : dist < 7 ? 0.75 : 0.28; e.reveal += (show - e.reveal) * Math.min(1, dt * (show > e.reveal ? 9 : 1.5));
      const turn = r => { e.yaw += clamp(angDiff(yawOf(dx, dz), e.yaw), -r * dt, r * dt); };
      if (e.state === 'arrive') { if (e.t <= 0) e.state = 'move'; }
      else if (e.state === 'open') { e.open = e.t; if (e.t <= 0) { e.open = 0; e.state = 'move'; e.wait = 0.5; if (e.moves) e.firm = 4; } }
      else if (e.state === 'recover') { if (e.t <= 0) { e.state = 'move'; e.wait = (0.5 + this.rand() * 0.9) * gap * (e.moves ? e.hp < d.hp / 2 ? 0.35 : 0.8 : 1); if (e.moves) this.nextMove(e); } }
      else if (e.state === 'move') {
        turn(d.shield ? 2.6 : 7); if (e.moves && e.wait < -3) { this.nextMove(e); e.wait = 0; continue; } // it never chases for long
        if (d.keep) { const k = dist > d.keep + 3 ? 1 : dist < d.keep - 4 ? -1 : 0; vx = dx * k - dz * e.side * 0.6; vz = dz * k + dx * e.side * 0.6; }
        else { const k = dist > (a.kind === 'lunge' ? 5.5 : a.range * 0.8) ? 1 : 0; vx = dx * k - dz * e.side * (a.kind === 'lunge' ? 0.55 : 0.1); vz = dz * k + dx * e.side * (a.kind === 'lunge' ? 0.55 : 0.1); }
        vx *= d.speed; vz *= d.speed; if (K?.move && !e.moves) [vx, vz] = K.move(this, e, dt);
        if (e.wait <= 0 && dist < a.range && busy[+far(e)] < crowd && (a.kind !== 'shoot' || !this.blocked(e.x, e.y + 1.2, e.z, p.x, p.y + 1.2, p.z)) && (!K?.ready || K.ready(this, e))) { e.state = 'wind'; e.t = a.wind; busy[+far(e)]++; e.pattern = a.patterns ? a.patterns[e.n++ % a.patterns.length] : null; if (p.y > 1.4 && a.patterns?.includes('fan')) e.pattern = 'fan'; e.aim = null; // a rider in the air is aimed at, not rung round
          this.emit('wind', { kind: e.pattern || a.kind, x: e.x, z: e.z }); }
      }
      else if (e.state === 'wind') { if (a.kind === 'leap' && e.t > 0.3) [e.tx, e.tz] = this.lead(e, 0, a.strike + 0.15); if (e.t > 0.16) { if (a.kind === 'lunge' && this.map) { const [lx, lz] = this.lead(e, a.speed); e.yaw += clamp(angDiff(yawOf(lx - e.x, lz - e.z), e.yaw), -7 * dt, 7 * dt); } else turn(a.kind === 'slam' ? 2.2 : 6); } if (e.t <= 0) { e.state = 'strike'; e.t = a.strike; e.hitDone = false; if (a.kind === 'slam') this.slam(e, dist); if (a.kind === 'shoot') this.shootPattern(e); if (a.kind === 'leap') { e.fx = e.x; e.fz = e.z; } K?.fire?.(this, e); } else K?.wind?.(this, e, dt); }
      else if (e.state === 'strike') {
        if (a.kind === 'lunge') { const f = dirOf(e.yaw); vx = f.x * a.speed; vz = f.z * a.speed; }
        if (a.kind === 'leap') { const u = clamp(1 - e.t / a.strike, 0, 1); e.x = e.fx + (e.tx - e.fx) * u; e.z = e.fz + (e.tz - e.fz) * u; e.up = Math.sin(u * Math.PI) * 4; if (e.t <= 0) { e.up = 0; this.emit('slam', { x: e.x, z: e.z }); if (Math.hypot(p.x - e.x, p.z - e.z) < a.reach && p.y < 1.2 && this.hitPlayer(a.damage, e.x, e.z, e) === 'parried') this.openUp(e); } }
        if (K?.strike) { const v = K.strike(this, e, dt); if (v) [vx, vz] = v; }
        if (e.t <= 0 && e.state === 'strike') { e.aim = null; e.state = 'recover'; e.t = a.recover; if (this.m.foeStar && a.kind === 'lunge') { e.pattern = 'star'; this.shootPattern(e); } }
      }
      e.x += (vx + e.kx) * dt; e.z += (vz + e.kz) * dt; const fr = Math.exp(-dt * 7); e.kx *= fr; e.kz *= fr;
      for (const o of this.enemies) if (o !== e && o.alive) { const sx = e.x - o.x, sz = e.z - o.z, l = Math.hypot(sx, sz), m = d.r + o.d.r + 0.2; if (l < m && l > 1e-4) { const q = (m - l) * 0.5; e.x += sx / l * q; e.z += sz / l * q; } }
      if (d.hover || (e.moves && a.kind === 'dive')) { const up = d.hover ? e.state === 'move' || e.state === 'wind' || e.state === 'arrive' : e.state === 'wind'; if (e.state !== 'strike') e.up = Math.max(0, (e.up || 0) + clamp((up ? (d.hover || 6) + Math.sin(this.time * 2.3 + e.id) * 0.25 : 0) - (e.up || 0), -10 * dt, (d.hover ? 5 : 9) * dt)); } else if (e.up > 0 && e.state !== 'strike') e.up = Math.max(0, e.up - 12 * dt);
      this.pushOut(e, d.r, e.up || 0); e.y = e.up || 0; e.stride += Math.hypot(e.x - ox, e.z - oz);
      if (e.state === 'strike' && a.kind === 'lunge' && !e.hitDone && p.y < e.y + d.h && segPoint(ox, 0, oz, e.x, 0, e.z, p.x, 0, p.z) < d.r + this.body.r + 0.1) { e.hitDone = true; if (this.hitPlayer(a.damage, e.x, e.z, e) === 'parried') this.openUp(e); }
    }
  }
  nextMove(e) { e.d.attack = e.moves[++e.move % e.moves.length]; if (!e.called && !e.stages && e.hp < e.d.hp / 2) { e.called = true; for (const q of [-1, 1]) { const c = this.spawn('runner', e.x + q * 3, e.z + 2, true); this.pushOut(c, c.d.r, 0); } this.emit('rage', { x: e.x, y: 0, z: e.z }); } }
  slam(e, dist) { const a = e.d.attack, p = this.p; this.emit('slam', { x: e.x, z: e.z }); if (this.map) { e.pattern = 'star'; this.shootPattern(e); } // the ground rings with it: jump
    if (dist > a.reach || p.y > e.y + a.high || Math.abs(angDiff(yawOf(p.x - e.x, p.z - e.z), e.yaw)) > a.arc) return; if (this.hitPlayer(a.damage, e.x, e.z, e) === 'parried') this.openUp(e); }
  get hard() { return this.floor?.mul ? (GROW.hurt0 + this.heat * GROW.hurt) * this.floor.mul.hurt : this.endless ? 1 + Math.min(3, Math.max(0, this.wave - 2) * 0.12) : 1; } // how much harder shots hit by now
  shootPattern(e) {
    const k = PATTERNS[e.pattern], [lx, lz] = this.lead(e, k.speed * this.m.bulletSpeed), base = k.aimed ? yawOf(lx - e.x, lz - e.z) : e.yaw, whole = k.spread > 6;
    const m = this.m, arms = k.arms || 0, count = arms ? k.count : Math.max(3, Math.round(k.count * m.bulletCount)), y = Math.min(k.y, e.d.h);
    for (let i = 0; i < count; i++) { const f = dirOf(base + (arms ? (i % arms + 0.5) / arms * k.spread : whole ? i / count * k.spread : (i / (count - 1) - 0.5) * k.spread)), speed = (k.speed + (arms ? Math.floor(i / arms) * k.step : 0) + (k.curl || 0) * i / count + (k.alt && i % 2 ? k.alt : 0)) * m.bulletSpeed; this.shots.push({ mine: false, x: e.x + f.x * 0.8, y: e.y + y, z: e.z + f.z * 0.8, vx: f.x * speed, vy: k.aimed ? (this.p.y + 0.9 - e.y - y) / Math.max(3, Math.hypot(this.p.x - e.x, this.p.z - e.z)) * speed : 0, vz: f.z * speed, r: k.r, damage: k.damage * this.hard, life: 5, from: e, near: false }); }
    this.emit('spit', { kind: e.pattern });
  }
  stepShots(dt, wdt) {
    const p = this.p, keep = [];
    for (const s of this.shots) {
      if (s.hang > 0 && (s.hang -= wdt) <= 0) { s.vx = s.wx; s.vz = s.wz; } if (s.drag) { const k = Math.exp(-s.drag * wdt); s.vx *= k; s.vz *= k; }
      if (s.home) { let g = null, gd = 1e9; for (const e of this.enemies) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (e.alive && e.state !== 'arrive' && !s.hit.has(e) && d < gd) { gd = d; g = e; } } if (g) { const dx = g.x - s.x, dy = g.y + g.d.h * 0.5 - s.y, dz = g.z - s.z, l = Math.hypot(dx, dy, dz) || 1, v = s.fast || 24, k = Math.min(1, dt * (s.turn || 6)); s.vx += (dx / l * v - s.vx) * k; s.vy += (dy / l * v - s.vy) * k; s.vz += (dz / l * v - s.vz) * k; } }
      if (s.gun) { s.age += dt; if (s.back && s.age > s.back) { s.back = 0; s.home = false; const dx = p.x - s.x, dy = p.y + this.body.muzzle - s.y, dz = p.z - s.z, l = Math.hypot(dx, dy, dz) || 1; s.vx = dx / l * s.fast; s.vy = dy / l * s.fast; s.vz = dz / l * s.fast; s.hit.clear(); } }
      const t = s.mine ? dt : wdt, ox = s.x, oy = s.y, oz = s.z; s.x += s.vx * t; s.y += s.vy * t; s.z += s.vz * t; s.life -= t; if (s.free) s.y += this.ground(ox, oz) - this.ground(s.x, s.z); // unaimed shots fly straight and hit hills; the rest follow the land
      let live = s.life > 0;
      if (s.bounce > 0) { const l = Math.hypot(s.x, s.z), low = s.y < this.heightAt(s.x, s.z); if (l > this.room.radius) { const nx = s.x / l, nz = s.z / l, d = s.vx * nx + s.vz * nz; if (d > 0) { s.vx -= 2 * d * nx; s.vz -= 2 * d * nz; s.bounce--; s.hit.clear(); } s.x = ox; s.z = oz; } else if (low) { if (oy >= this.heightAt(s.x, s.z) || s.y < 0) s.vy = Math.abs(s.vy) + 0.5; else if (this.heightAt(ox, s.z) < s.y) s.vx = -s.vx; else s.vz = -s.vz; s.x = ox; s.y = Math.max(0.05, oy); s.z = oz; s.bounce--; s.hit.clear(); } }
      if (Math.hypot(s.x, s.z) > this.room.radius + 2) live = false;
      if (s.mine) { for (const e of this.enemies) { if (!live) break; if (!e.alive || e.state === 'arrive' || s.hit.has(e)) continue; const cy = clamp(s.y, e.y + 0.3, e.y + e.d.h); if (segPoint(ox, oy, oz, s.x, s.y, s.z, e.x, cy, e.z) > e.d.r + s.r) continue; s.hit.add(e);
          if (!s.pierce && this.shielded(e, ox, oz)) { this.emit('clang', { x: s.x, y: s.y, z: s.z }); e.reveal = 1; live = false; break; }
          const far = s.gun ? 1 + this.m.grow * Math.min(1.5, s.age * 1.6) : 1; this.hurtEnemy(e, s.damage * far * this.damageMul(), s.poise * far * this.damageMul(), s.spark ? 'pill' : 'gun'); if (s.gun) { if (this.m.frost) e.cold = 0.7 + this.m.frost * 0.5; if (this.m.blast) this.blast(s.x, s.y, s.z, 1 + this.m.blast * 0.8, s.damage * 0.5, s.poise * 0.5, e); if (this.m.chain && this.fxRand() < this.m.chain) this.spark(e, Math.floor(this.fxRand() * 6)); } this.emit('hit', { x: s.x, y: s.y, z: s.z }); if (!s.pierce) live = false; } }
      else if (live) { const cy = clamp(s.y, p.y + 0.15, p.y + this.body.h), d = segPoint(ox, oy, oz, s.x, s.y, s.z, p.x, cy, p.z);
        if (d < this.body.r + s.r) { const r = this.hitPlayer(s.damage, ox, oz, s.from); if (r === 'parried') { const e = s.from && s.from.alive ? s.from : null, tx = e ? e.x - s.x : -s.vx, ty = e ? e.y + 0.8 - s.y : 0, tz = e ? e.z - s.z : -s.vz, l = Math.hypot(tx, ty, tz) || 1; Object.assign(s, { mine: true, vx: tx / l * 34, vy: ty / l * 34, vz: tz / l * 34, damage: 26, poise: 40, r: 0.3, hit: new Set(), life: 1.6, pierce: false }); } else if (r !== 'dodged') live = false; }
        else if (!s.near && d < 1.15 && Math.hypot(p.vx, p.vz) > 3) { s.near = true; this.stats.nearMisses++; if (this.m.gleam) p.glow = Math.min(1, (p.glow || 0) + 0.34); this.addColour(0.08); } }
      if (live && !s.mine && this.room.falls) { const f = this.room.falls.find(q => inFall(q, s.x, s.z)); if (f && s.y + this.ground(s.x, s.z) < f.top) { live = false; f.wet -= LOFT.sip; this.emit('sip', { x: s.x, y: s.y, z: s.z }); } }
      if (live && this.solid(s.x, s.y, s.z)) { live = false; this.emit('chip', { x: ox, y: oy, z: oz, mine: s.mine }); }
      if (live) keep.push(s);
    }
    this.shots = keep;
  }
}
