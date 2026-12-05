// THE SIM — Rapier rigid bodies on the river, and every rule of the game.
//
// No three.js, no DOM, no clock: `step(inputs)` advances exactly 1/60 s, so
// test/core.mjs runs whole river runs in bare node, and the browser only
// decides how many steps a frame owes.
//
// What is physical: a tube is a ring of eight balls that floats because each
// ball is pushed up by how deep it sits and dragged by the current where it
// is — so a tube tilts on a wave, spins on a shear and is thrown by a drop
// without anybody scripting it. A rider is a capsule on a ball joint with
// two floppy arms. Pebbles, ducks, barrels and logs are bodies too.
//
// What is a rule: who is knocked overboard and when, remounting, rescue,
// scoring, the finish.

import RAPIER from '../vendor/rapier.mjs';
import * as R from './river.js?v=1';

export const DT = 1 / 60;
export const G = 14;                       // heavier than Earth: chunky, snappy
export const MAX_TUBERS = 6;

let ready = null;
export const initPhysics = () => (ready ??= RAPIER.init());

// collision groups
const TERRAIN = 1, TUBE = 2, RIDER = 4, ARM = 8, PEBBLE = 16, PROP = 32;
const grp = (member, filter) => ((member << 16) | filter) >>> 0;
const G_TERRAIN = grp(TERRAIN, 0xffff);
const G_TUBE = grp(TUBE, TERRAIN | TUBE | PEBBLE | PROP);
const G_RIDER = grp(RIDER, TERRAIN | RIDER | PEBBLE | PROP);
const G_ARM = grp(ARM, TERRAIN);
const G_PEBBLE = grp(PEBBLE, TERRAIN | TUBE | RIDER | PROP);
const G_PROP = grp(PROP, TERRAIN | TUBE | RIDER | PEBBLE | PROP);

export const TUBE_R = 0.72, TUBE_TUBE = 0.3;
const TUBE_M = 6, RIDER_M = 3;
const RING = [];
for (let k = 0; k < 8; k++) RING.push({ x: Math.cos(k * Math.PI / 4) * TUBE_R, y: 0, z: Math.sin(k * Math.PI / 4) * TUBE_R });

export const TUNE = {
  paddle: 62,          // N on the tube
  swim: 19,            // N on a rider in the water
  hop: 5.5,            // m/s
  hopCool: 1.5,
  chargeTime: 0.85,
  shotMin: 13, shotGain: 19,
  crash: 7,            // m/s lost in one step that throws a rider out
  dunkPower: 0.6,      // a shot charged past this dunks on its own
  remount: 1.35,
  overboardMax: 9,
};

// ── tiny maths (Rapier hands back plain {x,y,z} / {x,y,z,w}) ───────────────
function rot(q, v, out) {
  const { x, y, z, w } = q, vx = v.x, vy = v.y, vz = v.z;
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  out.x = vx + w * tx + (y * tz - z * ty);
  out.y = vy + w * ty + (z * tx - x * tz);
  out.z = vz + w * tz + (x * ty - y * tx);
  return out;
}
const qmul = (a, b) => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
});
const qaxis = (x, y, z, a) => { const s = Math.sin(a / 2); return { x: x * s, y: y * s, z: z * s, w: Math.cos(a / 2) }; };
const ID = { x: 0, y: 0, z: 0, w: 1 };
const UP = { x: 0, y: 1, z: 0 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const _a = { x: 0, y: 0, z: 0 }, _b = { x: 0, y: 0, z: 0 }, _f = { x: 0, z: 0 };

export const noInput = () => ({ mx: 0, mz: 0, ax: 0, az: 0, fire: false, hop: false, assist: 0.2, aimMove: false });

export class Sim {
  // players: [{ name, color, bot }]
  constructor({ seed = 1, players = [{}], countdown = 3 } = {}) {
    this.seed = seed;
    this.rnd = R.mulberry(seed * 7919 + 77);
    this.world = new RAPIER.World({ x: 0, y: -G, z: 0 });
    this.world.timestep = DT;
    this.time = 0;                 // race clock
    this.clock = 0;                // sim clock (drives the waves)
    this.phase = 'count';
    this.countT = countdown;
    this.events = [];
    this.finished = 0;
    this.firstFinishT = -1;
    this.leadS = R.START_S;

    // the ground: one trimesh from the SAME grid the view draws
    this.grid = R.terrainGrid();
    const fixed = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.world.createCollider(RAPIER.ColliderDesc.trimesh(this.grid.pos, this.grid.idx)
      .setCollisionGroups(G_TERRAIN).setFriction(0.5), fixed);

    const pop = R.populate(seed);
    this.rocks = pop.rocks;
    for (const k of this.rocks) {
      this.world.createCollider(RAPIER.ColliderDesc.ball(k.r).setTranslation(k.x, k.y, k.z)
        .setCollisionGroups(G_TERRAIN).setRestitution(0.5).setFriction(0.3), fixed);
    }
    this.ducks = pop.ducks.map((d, i) => ({ id: i, s: d.s, x: R.cx(d.s) + d.u, z: -d.s, gold: d.gold, body: null, alive: true }));
    this.floats = pop.floats.map((f, i) => ({ id: i, s: f.s, x: R.cx(f.s) + f.u, z: -f.s, kind: f.kind, yaw: f.yaw, body: null, alive: true }));
    this.pebbles = [];

    this.tubes = [];
    this.tubers = [];
    const n = Math.min(MAX_TUBERS, players.length);
    for (let i = 0; i < n; i++) this._makeTuber(i, n, players[i]);
  }

  // ── construction ─────────────────────────────────────────────────────────
  _makeTuber(i, n, p) {
    const row = i >> 1, side = (i & 1) ? 1 : -1;
    const s = R.START_S + row * 2.8, u = side * (n === 1 ? 0 : 1.7) + (row & 1 ? 0.6 : 0);
    const x = R.cx(s) + u, z = -s, y = R.surfY(s) + 0.25;
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, y, z).setAngularDamping(1.6).setCanSleep(false));
    for (const k of RING) {
      this.world.createCollider(RAPIER.ColliderDesc.ball(TUBE_TUBE).setTranslation(k.x, 0, k.z)
        .setMass(TUBE_M / 8).setRestitution(0.55).setFriction(0.3).setCollisionGroups(G_TUBE), body);
    }
    const tube = { id: i, body, rider: null, wet: 8, airT: 0 };
    this.tubes.push(tube);

    const rider = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, y + 0.4, z).setAngularDamping(1.0).setCanSleep(false));
    this.world.createCollider(RAPIER.ColliderDesc.capsule(0.32, 0.38)
      .setMass(RIDER_M - 0.5).setRestitution(0.3).setFriction(0.4).setCollisionGroups(G_RIDER), rider);
    const arms = [];
    for (const sx of [-1, 1]) {
      const arm = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x + sx * 0.4, y + 0.36, z).setLinearDamping(0.6).setAngularDamping(2.5).setCanSleep(false));
      this.world.createCollider(RAPIER.ColliderDesc.capsule(0.2, 0.1)
        .setMass(0.25).setCollisionGroups(G_ARM), arm);
      this.world.createImpulseJoint(RAPIER.JointData.spherical(
        { x: sx * 0.44, y: 0.26, z: 0 }, { x: 0, y: 0.26, z: 0 }), rider, arm, true);
      arms.push(arm);
    }
    const t = {
      id: i, name: p.name || `P${i + 1}`, color: p.color ?? i, bot: p.bot ? { cool: 1 + this.rnd() * 2, hold: 0, lane: 0, laneT: 0, ax: 0, az: -1 } : null,
      rider, arms, tube: null, joint: null, seated: false,
      aim: { x: 0, z: -1 }, move: { x: 0, z: 0 }, charge: 0, charging: false, cool: 0, hopCool: 0,
      overT: 0, safeT: 0, lastBonk: -99, stroke: i * 1.7,
      s: s, bestS: s, stallT: 0, dryT: 0,
      score: 0, finished: false, place: 0, finishT: 0,
      stats: { ducks: 0, dunks: 0, swims: 0, bonks: 0, rescues: 0, shots: 0 },
    };
    this.tubers.push(t);
    this._seat(t, tube);
  }

  _seat(t, tube) {
    // a tube is the same both ways up, so one found upside down is simply
    // turned over — otherwise mounting it is an instant second dunk
    if ((tube.upY ?? 1) < 0.5) { tube.body.setRotation(ID, true); tube.body.setAngvel({ x: 0, y: 0, z: 0 }, true); tube.upY = 1; }
    tube.flipT = 0;
    const tp = tube.body.translation(), tq = tube.body.rotation(), tv = tube.body.linvel();
    const up = rot(tq, { x: 0, y: 0.45, z: 0 }, {});
    const p = { x: tp.x + up.x, y: tp.y + up.y, z: tp.z + up.z };
    const yaw = qaxis(0, 1, 0, Math.atan2(t.aim.x, t.aim.z));
    t.rider.setTranslation(p, true); t.rider.setRotation(yaw, true);
    t.rider.setLinvel(tv, true); t.rider.setAngvel({ x: 0, y: 0, z: 0 }, true);
    t.arms.forEach((arm, k) => {
      const o = rot(yaw, { x: (k ? 1 : -1) * 0.4, y: -0.04, z: 0 }, {});
      arm.setTranslation({ x: p.x + o.x, y: p.y + o.y, z: p.z + o.z }, true);
      arm.setRotation(yaw, true); arm.setLinvel(tv, true); arm.setAngvel({ x: 0, y: 0, z: 0 }, true);
    });
    t.joint = this.world.createImpulseJoint(RAPIER.JointData.spherical(
      { x: 0, y: 0.05, z: 0 }, { x: 0, y: -0.4, z: 0 }), tube.body, t.rider, true);
    t.tube = tube; tube.rider = t; t.seated = true; t.overT = 0;
  }

  _unseat(t, impulse, by, why) {
    if (!t.seated) return;
    this.world.removeImpulseJoint(t.joint, true);
    t.joint = null; t.tube.rider = null; t.tube = null; t.seated = false; t.overT = 0;
    t.charge = 0; t.charging = false;
    t.rider.applyImpulse({ x: impulse.x, y: RIDER_M * 4.5 + Math.abs(impulse.y), z: impulse.z }, true);
    t.rider.applyTorqueImpulse({ x: (this.rnd() - 0.5) * 3, y: (this.rnd() - 0.5), z: (this.rnd() - 0.5) * 3 }, true);
    t.stats.swims++;
    if (by && by !== t) { by.stats.dunks++; by.score += 50; }
    const p = t.rider.translation();
    this.events.push({ t: 'dunk', id: t.id, by: by ? by.id : -1, why, x: p.x, y: p.y, z: p.z });
  }

  // ── forces ───────────────────────────────────────────────────────────────
  // Buoyancy and drag at one point of a body. `share` is the mass this point
  // carries; `r` its radius; `rest` how deep it sits when the weight is met.
  _float(body, px, py, pz, r, share, rest, dragH, dragV, flowK, still) {
    const wy = R.waterY(px, pz, this.clock);
    const depth = wy - (py - r);
    if (depth <= 0) return 0;
    const c = body.translation(), v = body.linvel(), w = body.angvel();
    const rx = px - c.x, ry = py - c.y, rz = pz - c.z;
    const vx = v.x + w.y * rz - w.z * ry, vy = v.y + w.z * rx - w.x * rz, vz = v.z + w.x * ry - w.y * rx;
    const sub = clamp(depth / (r * 1.2), 0, 1);
    if (still) { _f.x = 0; _f.z = 0; } else R.flow(px, pz, _f);
    _a.x = share * dragH * (_f.x * flowK - vx) * sub * DT;
    _a.y = share * (G * clamp(depth / rest, 0, 3) - dragV * vy * sub) * DT;
    _a.z = share * dragH * (_f.z * flowK - vz) * sub * DT;
    _b.x = px; _b.y = py; _b.z = pz;
    body.applyImpulseAtPoint(_a, _b, true);
    return sub;
  }

  _floatTube(tube, still) {
    const b = tube.body, p = b.translation(), q = b.rotation();
    const M = TUBE_M + (tube.rider ? RIDER_M : 0);
    let wet = 0;
    const o = {};
    for (const k of RING) {
      rot(q, k, o);
      if (this._float(b, p.x + o.x, p.y + o.y, p.z + o.z, TUBE_TUBE, M / 8, 0.22, 1.6, 3.5, 1, still) > 0.15) wet++;
    }
    // a tube wants to lie flat (its weight is low); and it should not spin forever
    const up = rot(q, UP, o), w = b.angvel(), I = 3;
    b.applyTorqueImpulse({ x: I * (10 * up.z - 1.5 * w.x) * DT, y: 0, z: I * (-10 * up.x - 1.5 * w.z) * DT }, true);
    tube.wet = wet;
    tube.upY = up.y;
    return wet;
  }

  // Drive a body's orientation toward a target with a PD torque.
  _orient(body, qd, I, kp, kd) {
    const q = body.rotation();
    let e = qmul(qd, { x: -q.x, y: -q.y, z: -q.z, w: q.w });
    if (e.w < 0) e = { x: -e.x, y: -e.y, z: -e.z, w: -e.w };
    const sn = Math.hypot(e.x, e.y, e.z);
    let ex = 0, ey = 0, ez = 0;
    if (sn > 1e-5) { const ang = 2 * Math.atan2(sn, e.w) / sn; ex = e.x * ang; ey = e.y * ang; ez = e.z * ang; }
    const w = body.angvel();
    body.applyTorqueImpulse({ x: I * (kp * ex - kd * w.x) * DT, y: I * (kp * ey - kd * w.y) * DT, z: I * (kp * ez - kd * w.z) * DT }, true);
  }

  _hand(arm, tx, ty, tz, k, d) {
    const p = arm.translation(), v = arm.linvel(), m = 0.25;
    arm.applyImpulse({ x: m * (k * (tx - p.x) - d * v.x) * DT, y: m * (k * (ty - p.y) - d * v.y) * DT, z: m * (k * (tz - p.z) - d * v.z) * DT }, true);
  }

  // ── a player's turn ──────────────────────────────────────────────────────
  _control(t, inp, live) {
    let mx = inp.mx, mz = inp.mz;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    if (!live) { mx = 0; mz = 0; }
    t.move.x = mx; t.move.z = mz;
    const al = Math.hypot(inp.ax, inp.az);
    if (al > 0.35) { t.aim.x = inp.ax / al; t.aim.z = inp.az / al; }
    else if (inp.aimMove && ml > 0.3) { t.aim.x = mx / ml; t.aim.z = mz / ml; }

    t.cool -= DT; t.hopCool -= DT; t.safeT -= DT;
    if (live && inp.fire && t.cool <= 0) { t.charging = true; t.charge = Math.min(1, t.charge + DT / TUNE.chargeTime); }
    else if (t.charging) { if (live) this._fire(t, inp.assist ?? 0.2); t.charging = false; t.charge = 0; t.cool = 0.22; }

    const rp = t.rider.translation();
    const moving = Math.min(1, ml);
    if (t.seated) {
      const tube = t.tube, wetK = tube.wet >= 3 ? 1 : 0.35;
      tube.body.applyImpulse({ x: mx * TUNE.paddle * wetK * DT, y: 0, z: mz * TUNE.paddle * wetK * DT }, true);
      if (live && inp.hop && t.hopCool <= 0 && tube.wet >= 2) {
        t.hopCool = TUNE.hopCool;
        tube.body.applyImpulse({ x: mx * 14, y: (TUBE_M + RIDER_M) * TUNE.hop, z: mz * 14 }, true);
        this.events.push({ t: 'hop', id: t.id, x: rp.x, y: rp.y, z: rp.z });
      }
    } else {
      t.rider.applyImpulse({ x: mx * TUNE.swim * DT, y: 0, z: mz * TUNE.swim * DT }, true);
    }

    // sit up, face where you aim, lean into the paddle and back off the shot
    const lx = mx * 0.3 - t.aim.x * 0.4 * t.charge, lz = mz * 0.3 - t.aim.z * 0.4 * t.charge;
    const ll = Math.hypot(lx, lz);
    let qd = qaxis(0, 1, 0, Math.atan2(t.aim.x, t.aim.z));
    if (ll > 0.01) qd = qmul(qaxis(lz / ll, 0, -lx / ll, ll), qd);
    if (t.seated) this._orient(t.rider, qd, 0.4, 190, 20);
    else if (t.overT > 0.8) this._orient(t.rider, qd, 0.35, 14, 3);

    // arms: aim the slingshot, or paddle, or wave for help
    const sx = t.aim.z, sz = -t.aim.x;       // the rider's left, in world
    if (t.charging) {
      this._hand(t.arms[0], rp.x + t.aim.x * 0.7, rp.y + 0.3, rp.z + t.aim.z * 0.7, 160, 16);
      const back = 0.35 - 0.6 * t.charge;
      this._hand(t.arms[1], rp.x + t.aim.x * back - sx * 0.15, rp.y + 0.3, rp.z + t.aim.z * back - sz * 0.15, 160, 16);
    } else if (!t.seated) {
      t.stroke += DT * 9;
      for (let k = 0; k < 2; k++) {
        const sg = k ? -1 : 1, wv = Math.sin(t.stroke + k * 3.14);
        this._hand(t.arms[k], rp.x + sx * sg * (0.5 + 0.2 * wv), rp.y + 0.75, rp.z + sz * sg * (0.5 + 0.2 * wv), 60, 6);
      }
    } else if (moving > 0.25) {
      t.stroke += DT * (5 + 5 * moving);
      const fx = mx / (ml || 1), fz = mz / (ml || 1);
      for (let k = 0; k < 2; k++) {
        const sg = k ? -1 : 1, ph = t.stroke + k * 3.14, c = Math.cos(ph), sn = Math.sin(ph);
        this._hand(t.arms[k], rp.x + sx * sg * 0.62 + fx * c * 0.45, rp.y - 0.05 + sn * 0.3, rp.z + sz * sg * 0.62 + fz * c * 0.45, 110, 10);
      }
    }
  }

  // Bend an aim toward the nearest thing worth hitting, inside a cone.
  _assist(t, cone, speed) {
    const rp = t.rider.translation(), rv = t.rider.linvel();
    let best = cone, bx = t.aim.x, bz = t.aim.z;
    const tryAt = (p, v) => {
      let dx = p.x - rp.x, dz = p.z - rp.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.8 || d > 18) return;
      const lead = d / speed;
      dx += (v.x - rv.x) * lead; dz += (v.z - rv.z) * lead;
      const l = Math.hypot(dx, dz);
      const ang = Math.acos(clamp((dx * t.aim.x + dz * t.aim.z) / l, -1, 1));
      if (ang < best) { best = ang; bx = dx / l; bz = dz / l; }
    };
    for (const d of this.ducks) if (d.body) tryAt(d.body.translation(), d.body.linvel());
    for (const o of this.tubers) if (o !== t) tryAt(o.rider.translation(), o.rider.linvel());
    return { x: bx, z: bz };
  }

  _fire(t, cone) {
    const power = 0.25 + 0.75 * t.charge;
    const sp = TUNE.shotMin + TUNE.shotGain * power;
    const dir = this._assist(t, cone, sp);
    const rp = t.rider.translation(), rv = t.rider.linvel();
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(rp.x + dir.x * 0.8, rp.y + 0.45, rp.z + dir.z * 0.8)
      .setLinvel(dir.x * sp + rv.x, 2.5 + 2 * power, dir.z * sp + rv.z)
      .setCcdEnabled(true).setCanSleep(false));
    this.world.createCollider(RAPIER.ColliderDesc.ball(0.13).setMass(0.55)
      .setRestitution(0.45).setFriction(0.4).setCollisionGroups(G_PEBBLE), body);
    this.pebbles.push({ body, owner: t, age: 0, power, spent: false, skips: 0 });
    if (this.pebbles.length > 48) this.world.removeRigidBody(this.pebbles.shift().body);
    // every shot kicks back — a full pull shoves your own tube
    const kick = 0.55 * sp * 0.6;
    (t.seated ? t.tube.body : t.rider).applyImpulse({ x: -dir.x * kick, y: 0, z: -dir.z * kick }, true);
    t.stats.shots++;
    this.events.push({ t: 'twang', id: t.id, power, x: rp.x, y: rp.y, z: rp.z });
  }

  _pebbles() {
    const up = {};
    for (let i = this.pebbles.length - 1; i >= 0; i--) {
      const pb = this.pebbles[i], p = pb.body.translation(), v = pb.body.linvel();
      pb.age += DT;
      let gone = pb.age > 4;
      if (!gone && p.y < R.waterY(p.x, p.z, this.clock) && R.ground(p.x, p.z) < p.y + 0.2) {
        const hs = Math.hypot(v.x, v.z);
        if (pb.skips < 2 && hs > 9 && -v.y < 0.4 * hs) {       // a flat fast stone skips
          pb.skips++;
          pb.body.setLinvel({ x: v.x * 0.75, y: Math.abs(v.y) * 0.6 + 1.2, z: v.z * 0.75 }, true);
          this.events.push({ t: 'skip', x: p.x, y: p.y, z: p.z });
        } else { gone = true; this.events.push({ t: 'plop', x: p.x, y: p.y, z: p.z }); }
      }
      if (!gone && !pb.spent) {
        for (const d of this.ducks) {
          if (!d.body) continue;
          const q = d.body.translation();
          if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2 < 0.62 * 0.62) { this._pop(d, pb.owner); pb.spent = true; break; }
        }
      }
      if (!gone && !pb.spent) {
        for (const u of this.tubers) {
          if (u === pb.owner && pb.age < 0.35) continue;
          const c = u.rider.translation(), rv = u.rider.linvel();
          rot(u.rider.rotation(), UP, up);
          const k = clamp((p.x - c.x) * up.x + (p.y - c.y) * up.y + (p.z - c.z) * up.z, -0.32, 0.32);
          const dx = p.x - c.x - up.x * k, dy = p.y - c.y - up.y * k, dz = p.z - c.z - up.z * k;
          if (dx * dx + dy * dy + dz * dz > 0.64 * 0.64) continue;
          if (Math.hypot(v.x - rv.x, v.y - rv.y, v.z - rv.z) < 5) continue;
          pb.spent = true;
          this._bonk(u, pb, v);
          break;
        }
      }
      if (gone) { this.world.removeRigidBody(pb.body); this.pebbles.splice(i, 1); }
    }
  }

  _bonk(u, pb, v) {
    const by = pb.owner;
    by.stats.bonks++;
    const p = u.rider.translation();
    const again = this.clock - u.lastBonk < 3.5;
    u.lastBonk = this.clock;
    this.events.push({ t: 'bonk', id: u.id, by: by.id, x: p.x, y: p.y, z: p.z });
    if (u.seated && u.safeT <= 0 && !u.finished && (pb.power >= TUNE.dunkPower || again)) {
      this._unseat(u, { x: v.x * 0.12, y: 1, z: v.z * 0.12 }, by, 'shot');
    }
  }

  _pop(d, by) {
    const p = d.body.translation();
    this.world.removeRigidBody(d.body);
    d.body = null; d.alive = false;
    const pts = d.gold ? 500 : 100;
    by.score += pts; by.stats.ducks++;
    this.events.push({ t: 'pop', by: by.id, gold: d.gold, pts, x: p.x, y: p.y, z: p.z });
  }

  // Ducks, barrels and logs only become bodies when the pack gets near.
  _props(still) {
    const lead = this.leadS;
    for (const d of this.ducks) {
      if (!d.alive) continue;
      if (!d.body) {
        if (d.s - lead < 50 && this.phase === 'run') {
          d.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(d.x, R.waterY(d.x, d.z, this.clock) + 0.15, d.z).setAngularDamping(3).setCanSleep(false));
          this.world.createCollider(RAPIER.ColliderDesc.ball(0.32).setMass(0.35).setRestitution(0.6).setCollisionGroups(G_PROP), d.body);
        }
        continue;
      }
      const p = d.body.translation();
      if (-p.z < lead - 45 || -p.z > R.LENGTH + 45 || p.y < R.surfY(-p.z) - 8) { this.world.removeRigidBody(d.body); d.body = null; d.alive = false; continue; }
      this._float(d.body, p.x, p.y, p.z, 0.32, 0.35, 0.2, 1.4, 4, 0.5, still);    // ducks dawdle, so you can catch them
      this._orient(d.body, ID, 0.02, 20, 4);
    }
    const o = {};
    for (const f of this.floats) {
      if (!f.alive) continue;
      if (!f.body) {
        if (f.s - lead < 55 && this.phase === 'run') {
          const log = f.kind === 'log';
          const q = log ? qmul(qaxis(0, 1, 0, f.yaw), qaxis(0, 0, 1, Math.PI / 2)) : ID;
          f.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(f.x, R.waterY(f.x, f.z, this.clock) + 0.2, f.z).setRotation(q).setAngularDamping(1.2).setCanSleep(false));
          this.world.createCollider((log ? RAPIER.ColliderDesc.capsule(1.3, 0.28).setMass(9) : RAPIER.ColliderDesc.cylinder(0.45, 0.42).setMass(5))
            .setRestitution(0.4).setFriction(0.3).setCollisionGroups(G_PROP), f.body);
        }
        continue;
      }
      const p = f.body.translation();
      if (-p.z < lead - 45 || -p.z > R.LENGTH + 45 || p.y < R.surfY(-p.z) - 8) { this.world.removeRigidBody(f.body); f.body = null; f.alive = false; continue; }
      if (f.kind === 'log') {
        rot(f.body.rotation(), { x: 0, y: 1.0, z: 0 }, o);
        this._float(f.body, p.x + o.x, p.y + o.y, p.z + o.z, 0.28, 4.5, 0.2, 1.3, 3.5, 0.85, still);
        this._float(f.body, p.x - o.x, p.y - o.y, p.z - o.z, 0.28, 4.5, 0.2, 1.3, 3.5, 0.85, still);
      } else {
        rot(f.body.rotation(), { x: 0, y: 0.25, z: 0 }, o);     // floats on a point above centre → rights itself
        this._float(f.body, p.x + o.x, p.y + o.y, p.z + o.z, 0.42, 5, 0.3, 1.3, 3.5, 0.85, still);
      }
    }
  }

  // ── rescue: nobody is left behind, and nobody stays stuck ────────────────
  _rescue(t, s) {
    let tube = t.tube;
    if (!tube) tube = !this.tubes[t.id].rider ? this.tubes[t.id] : this.tubes.find(k => !k.rider);
    for (let n = 0; n < 6 && R.DROPS.some(([d]) => Math.abs(s - d) < 6); n++) s += 3;
    s = Math.min(s, R.LENGTH + 20);
    let x = 0, z = -s;
    for (let n = 0; n < 8; n++) {
      x = R.cx(s) + (this.rnd() - 0.5) * (R.halfW(s) - 2) * 1.2;
      if (!this.rocks.some(k => Math.hypot(k.x - x, k.z - z) < k.r + 1.3) &&
          !this.tubes.some(k => k !== tube && Math.hypot(k.body.translation().x - x, k.body.translation().z - z) < 1.8)) break;
    }
    const b = tube.body;
    b.setTranslation({ x, y: R.surfY(s) + 3.2, z }, true);
    b.setRotation(ID, true); b.setLinvel({ x: 0, y: 0, z: -2 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    if (t.seated) { this.world.removeImpulseJoint(t.joint, true); t.tube.rider = null; t.seated = false; }
    this._seat(t, tube);
    t.safeT = 2; t.stallT = 0; t.dryT = 0; t.bestS = s; t.stats.rescues++;
    this.events.push({ t: 'rescue', id: t.id, x, y: R.surfY(s) + 3.2, z });
  }

  // ── the bots ─────────────────────────────────────────────────────────────
  _bot(t) {
    const b = t.bot, inp = noInput();
    const p = t.rider.translation(), s = -p.z, u = p.x - R.cx(s), hw = R.halfW(s);
    inp.assist = 0.22;
    if (!t.seated) {
      let best = null, bd = 1e9;
      for (const k of this.tubes) { if (k.rider) continue; const q = k.body.translation(); const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
      if (best && bd > 0.01) { inp.mx = (best.x - p.x) / bd; inp.mz = (best.z - p.z) / bd; }
      return inp;
    }
    b.laneT -= DT;
    if (b.laneT <= 0) { b.laneT = 2 + this.rnd() * 4; b.lane = (this.rnd() * 2 - 1) * 0.55; }
    let want = b.lane * (hw - 2.2);
    for (const k of this.rocks) {
      const ds = k.s - s;
      if (ds > -1 && ds < 10 && Math.abs(k.u - u) < k.r + 1.5) { want = k.u + (u >= k.u ? 1 : -1) * (k.r + 2.4); break; }
    }
    for (const w of R.WHIRLPOOLS) {
      const ds = w.s - s;
      if (ds > -3 && ds < 14 && Math.abs(w.u - u) < w.r) want = w.u + (u >= w.u ? 1 : -1) * (w.r + 1.5);
    }
    want = clamp(want, -(hw - 1.6), hw - 1.6);
    inp.mx = clamp((want - u) * 0.6 + R.dcx(s), -1, 1);
    inp.mz = -0.85;
    if (t.tube.wet === 0 && t.dryT > 0.6) inp.hop = true;

    if (b.hold > 0) {
      b.hold -= DT; inp.fire = b.hold > 0;
      inp.ax = b.ax; inp.az = b.az;
    } else if ((b.cool -= DT) <= 0) {
      b.cool = 1.1 + this.rnd() * 2.2;
      let tgt = null, bd = 15;
      for (const d of this.ducks) { if (!d.body) continue; const q = d.body.translation(); const dd = Math.hypot(q.x - p.x, q.z - p.z); if (dd < bd) { bd = dd; tgt = q; } }
      if (!tgt && this.rnd() < 0.45) {
        bd = 11;
        for (const o of this.tubers) { if (o === t || o.finished) continue; const q = o.rider.translation(); const dd = Math.hypot(q.x - p.x, q.z - p.z); if (dd < bd) { bd = dd; tgt = q; } }
      }
      if (tgt) {
        const a = Math.atan2(tgt.x - p.x, tgt.z - p.z) + (this.rnd() - 0.5) * 0.3;
        b.ax = Math.sin(a); b.az = Math.cos(a);
        b.hold = 0.25 + this.rnd() * 0.7;
      }
    }
    return inp;
  }

  // ── one sixtieth of a second ─────────────────────────────────────────────
  step(inputs = []) {
    const run = this.phase === 'run', still = this.phase === 'count';
    this.clock += DT;
    if (still) { this.countT -= DT; if (this.countT <= 0) { this.phase = 'run'; this.events.push({ t: 'go' }); } }
    if (run) this.time += DT;

    for (const t of this.tubers) {
      const live = this.phase !== 'count' && !t.finished;
      this._control(t, t.bot ? this._bot(t) : (inputs[t.id] || noInput()), live);
    }
    for (const tube of this.tubes) {
      const was = tube.wet;
      this._floatTube(tube, still);
      if (tube.wet === 0) tube.airT += DT;
      else {
        if (was === 0 && tube.airT > 0.3) { const p = tube.body.translation(); this.events.push({ t: 'splash', big: tube.airT > 0.6, x: p.x, y: p.y, z: p.z }); }
        tube.airT = 0;
      }
    }
    for (const t of this.tubers) {
      if (t.seated) continue;
      const p = t.rider.translation(), up = rot(t.rider.rotation(), { x: 0, y: 0.2, z: 0 }, {});
      this._float(t.rider, p.x + up.x, p.y + up.y, p.z + up.z, 0.34, RIDER_M, 0.5, 2, 4, 1, still);
    }
    this._props(still);
    this._pebbles();

    for (const tube of this.tubes) tube.v0 = tube.body.linvel();
    this.world.step();

    // after the solver: who hit something hard, who went over, who made it
    let lead = -1e9;
    for (const t of this.tubers) {
      const p = t.rider.translation();
      t.s = -p.z;
      if (t.seated) {
        const tube = t.tube, v = tube.body.linvel();
        const dv = Math.hypot(v.x - tube.v0.x, v.y - tube.v0.y, v.z - tube.v0.z);
        if (run && t.safeT <= 0 && !t.finished) {
          if (dv > TUNE.crash) this._unseat(t, { x: v.x * 0.5, y: 2, z: v.z * 0.5 }, null, 'crash');
          else if ((tube.flipT = tube.upY < 0.1 ? (tube.flipT || 0) + DT : 0) > 0.2) this._unseat(t, { x: 0, y: 0, z: 0 }, null, 'flip');
        }
      } else {
        t.overT += DT;
        if (t.overT > 0.9) {
          for (const tube of this.tubes) {
            if (tube.rider) continue;
            const q = tube.body.translation();
            if (Math.hypot(q.x - p.x, q.z - p.z) < TUNE.remount && Math.abs(q.y - p.y) < 1.6) {
              this._seat(t, tube); t.safeT = 1.5;
              this.events.push({ t: 'mount', id: t.id, x: q.x, y: q.y, z: q.z });
              break;
            }
          }
        }
      }
      if (!run) continue;
      if (!t.finished && t.s >= R.LENGTH) {
        t.finished = true; t.place = ++this.finished; t.finishT = this.time;
        t.score += [300, 200, 150, 100, 75, 50][t.place - 1] || 0;
        if (this.firstFinishT < 0) this.firstFinishT = this.time;
        this.events.push({ t: 'finish', id: t.id, place: t.place, x: p.x, y: p.y, z: p.z });
      }
      if (!t.finished) lead = Math.max(lead, t.s);
    }
    if (lead > -1e8) this.leadS = Math.max(this.leadS, lead);

    if (run) {
      for (const t of this.tubers) {
        if (t.finished) continue;
        const p = t.rider.translation();
        if (t.s > t.bestS + 1) { t.bestS = t.s; t.stallT = 0; } else t.stallT += DT;
        const dry = t.seated && t.tube.wet === 0 && Math.hypot(t.rider.linvel().x, t.rider.linvel().z) < 0.5;
        t.dryT = dry ? t.dryT + DT : 0;
        const lost = p.y < R.surfY(t.s) - 6 || Math.abs(p.x - R.cx(t.s)) > R.halfW(t.s) + 30;
        if (t.s < this.leadS - 36) this._rescue(t, this.leadS - 5 - this.rnd() * 4);
        else if (lost || t.dryT > 3.5 || t.stallT > 12 || (!t.seated && t.overT > TUNE.overboardMax)) this._rescue(t, Math.max(t.s, t.bestS) + 3);
      }
      const all = this.finished === this.tubers.length;
      if (all || (this.firstFinishT >= 0 && this.time - this.firstFinishT > 25) || this.time > 360) {
        this.phase = 'done';
        this.events.push({ t: 'done' });
      }
    }
  }

  // sorted the way the results screen wants them
  standings() {
    return [...this.tubers].sort((a, b) => b.score - a.score || (a.place || 99) - (b.place || 99));
  }
  teamScore() { return this.tubers.reduce((n, t) => n + t.score, 0); }
  duckPos(d, out = {}) {
    if (d.body) return d.body.translation();
    out.x = d.x; out.z = d.z; out.y = R.waterY(d.x, d.z, this.clock) + 0.1;
    return out;
  }
  free() { this.world.free(); }
}
