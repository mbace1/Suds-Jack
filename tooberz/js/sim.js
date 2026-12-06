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
// two floppy arms. Pebbles, duck mines, barrels and logs are bodies too, and
// the water they all sit on is js/water.js — it bends round rocks, runs
// backwards under a drop and carries the ring of every splash.
//
// What is a rule: the race, what a crate hands you and what each weapon
// does, who is knocked overboard and when, remounting, rescue, the finish.

import RAPIER from '../vendor/rapier.mjs';
import * as R from './river.js?v=5';
import { Water } from './water.js?v=5';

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
  bump: 2.6, bumpHard: 5, bumpK: 4,   // closing speed that wobbles a tube / can flip it
  straggle: 60, airlift: 36, // metres behind the leader: when, and to where
  catchUp: 0.3,
  windup: 0.13,             // seconds between pressing and a paddle or noodle landing
  keelD: 4,                 // and how hard that is damped: at 1.5 the spring itself flipped tubes in waves
  keel: 10,                 // how hard a ridden tube rights itself
  slide: 0.8,               // how hard a floating thing slides down a wave face (1 = frictionless)
  heave: 0.75,              // how much of the water's climb up a standing wave it is carried by
};

// What a crate can hold. `uses` is shots, swings or (squirt) seconds of water.
// odds: [in the lead, at the back] — the back of the race gets the mean ones.
export const WEAPONS = {
  sling:   { name: 'Slingshot',     uses: 3,   charge: true, odds: [2, 2] },
  balloon: { name: 'Water balloon', uses: 2,   charge: true, odds: [1, 3] },
  paddle:  { name: 'Paddle',        uses: 4,   odds: [3, 0.5] },
  squirt:  { name: 'Squirt gun',    uses: 2.4, hold: true,   odds: [2, 1] },
  mine:    { name: 'Duck mine',     uses: 2,   odds: [4, 0.5] },
  noodle:  { name: 'Pool noodle',   uses: 3,   odds: [2, 1] },
  horn:    { name: 'Air horn',      uses: 2,   odds: [1, 2] },
  bubble:  { name: 'Bubble wand',   uses: 1,   odds: [0, 3] },
  homing:  { name: 'Homing duck',   uses: 1,   odds: [0, 4] },
};
export const WEAPON_IDS = Object.keys(WEAPONS);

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
const _a = { x: 0, y: 0, z: 0 }, _b = { x: 0, y: 0, z: 0 }, _f = { x: 0, z: 0 }, _g = { x: 0, z: 0 };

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
    this.water = new Water(this.rocks);
    this.mines = pop.mines.map((d, i) => ({ id: i, s: d.s, x: R.cx(d.s) + d.u, z: -d.s, wild: true, owner: null, armT: 0, fuse: -1, body: null, alive: true }));
    this.crates = pop.crates.map((c, i) => ({ id: i, s: c.s, u: c.u, x: R.cx(c.s) + c.u, z: -c.s, respawn: 0 }));
    this.shots = [];               // balloons, bubbles and homing ducks in flight
    this.tailS = R.START_S;
    this.floats = pop.floats.map((f, i) => ({ id: i, s: f.s, x: R.cx(f.s) + f.u, z: -f.s, kind: f.kind, yaw: f.yaw, body: null, alive: true }));
    this.lines = (pop.lines || []).map((l, i) => ({ id: i, s: l.s, x: R.cx(l.s) + l.u, z: -l.s, post: null, buoys: null, alive: true }));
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
    const tube = { id: i, body, rider: null, wet: 8, airT: 0, bumpT: 0, hitBy: null, hitT: -99 };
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
      item: null, wind: null, fireWas: false, squirting: false, swingT: 0, swingKind: '', soakT: 0, dizzyT: 0, bubbleT: 0,
      rank: i + 1, finished: false, place: 0, finishT: 0,
      stats: { dunks: 0, swims: 0, hits: 0, crates: 0, rescues: 0 },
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
    if (by && by !== t) by.stats.dunks++;
    const p = t.rider.translation();
    this.events.push({ t: 'dunk', id: t.id, by: by ? by.id : -1, why, x: p.x, y: p.y, z: p.z });
  }

  // ── forces ───────────────────────────────────────────────────────────────
  // Buoyancy and drag at one point of a body. `share` is the mass this point
  // carries; `r` its radius; `rest` how deep it sits when the weight is met.
  _float(body, px, py, pz, r, share, rest, dragH, dragV, flowK, still) {
    const wy = this.water.height(px, pz);
    const depth = wy - (py - r);
    if (depth <= 0) return 0;
    const c = body.translation(), v = body.linvel(), w = body.angvel();
    const rx = px - c.x, ry = py - c.y, rz = pz - c.z;
    const vx = v.x + w.y * rz - w.z * ry, vy = v.y + w.z * rx - w.x * rz, vz = v.z + w.x * ry - w.y * rx;
    const sub = clamp(depth / (r * 1.2), 0, 1);
    if (still) { _f.x = 0; _f.z = 0; } else this.water.flow(px, pz, _f);
    // The surface is not flat, and that is two forces. A floating thing slides
    // DOWN a face (buoyancy pushes along the surface's normal), and water
    // climbing a standing wave is moving UP, so it carries what sits in it:
    // that is what throws a tube off a crest.
    this.water.grad(px, pz, wy, _g);
    const heave = still ? 0 : clamp(_f.x * _g.x + _f.z * _g.z, -5, 5) * TUNE.heave;
    _a.x = share * (dragH * (_f.x * flowK - vx) - G * TUNE.slide * _g.x) * sub * DT;
    _a.y = share * (G * clamp(depth / rest, 0, 3) + dragV * (heave - vy) * sub) * DT;
    _a.z = share * (dragH * (_f.z * flowK - vz) - G * TUNE.slide * _g.z) * sub * DT;
    _b.x = px; _b.y = py; _b.z = pz;
    body.applyImpulseAtPoint(_a, _b, true);
    return sub;
  }

  _floatTube(tube, still) {
    const b = tube.body, p = b.translation(), q = b.rotation();
    const M = TUBE_M + (tube.rider ? RIDER_M : 0);
    // whoever is at the back gets a little more river
    const back = tube.rider && !tube.rider.finished ? clamp((this.leadS - tube.rider.s - 6) / 30, 0, 1) : 0;
    const flowK = 1 + TUNE.catchUp * back;
    let wet = 0;
    const o = {};
    for (const k of RING) {
      rot(q, k, o);
      if (this._float(b, p.x + o.x, p.y + o.y, p.z + o.z, TUBE_TUBE, M / 8, 0.22, 1.6, 3.5, flowK, still) > 0.15) wet++;
    }
    // a tube wants to lie flat (its weight is low); and it should not spin forever
    const up = rot(q, UP, o), w = b.angvel(), I = 3;
    const kl = tube.rider ? TUNE.keel : 10;             // someone sitting in it is ballast
    const kd = tube.rider && tube.bumpT < this.clock ? TUNE.keelD : 1.5;   // a rammed tube is allowed to go over
    b.applyTorqueImpulse({ x: I * (kl * up.z - kd * w.x) * DT, y: 0, z: I * (-kl * up.x - kd * w.z) * DT }, true);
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
    if (!live || t.bubbleT > 0) { mx = 0; mz = 0; }
    if (t.dizzyT > 0) {                      // the noodle: your paddle goes where the spin says
      const a = t.dizzyT * 5, c = Math.cos(a), sn = Math.sin(a), x = mx;
      mx = x * c - mz * sn; mz = x * sn + mz * c;
    }
    t.move.x = mx; t.move.z = mz;
    const al = Math.hypot(inp.ax, inp.az);
    if (al > 0.35) { t.aim.x = inp.ax / al; t.aim.z = inp.az / al; }
    else if (inp.aimMove && ml > 0.3) { t.aim.x = mx / ml; t.aim.z = mz / ml; }

    t.cool -= DT; t.hopCool -= DT; t.safeT -= DT; t.swingT -= DT; t.dizzyT -= DT;
    t.soakT = Math.max(0, t.soakT - 0.4 * DT);
    if (t.wind && (t.wind.T -= DT) <= 0) { const w = t.wind; t.wind = null; if (live && t.bubbleT <= 0) this._whack(t, w.kind, w.cone); }
    const def = t.item && WEAPONS[t.item.kind];
    const can = live && def && t.bubbleT <= 0 && t.cool <= 0 && !t.wind;
    const press = inp.fire && !t.fireWas;
    t.fireWas = !!inp.fire; t.squirting = false;
    if (def && def.charge) {
      if (can && inp.fire) { t.charging = true; t.charge = Math.min(1, t.charge + DT / TUNE.chargeTime); }
      else if (t.charging) { if (live && t.bubbleT <= 0) this._use(t, inp.assist ?? 0.2); t.charging = false; t.charge = 0; t.cool = 0.3; }
    } else {
      t.charging = false; t.charge = 0;
      if (can && def.hold) { if (inp.fire) this._squirt(t, inp.assist ?? 0.2); }
      else if (can && press) { this._use(t, inp.assist ?? 0.2); t.cool = 0.45; }
    }

    const rp = t.rider.translation();
    const moving = Math.min(1, ml);
    if (t.seated) {
      const tube = t.tube, wetK = tube.wet >= 3 ? 1 : 0.35;
      tube.body.applyImpulse({ x: mx * TUNE.paddle * wetK * DT, y: 0, z: mz * TUNE.paddle * wetK * DT }, true);
      if (live && inp.hop && t.hopCool <= 0 && tube.wet >= 2 && t.bubbleT <= 0) {
        t.hopCool = TUNE.hopCool;
        tube.body.applyImpulse({ x: mx * 14, y: (TUBE_M + RIDER_M) * TUNE.hop, z: mz * 14 }, true);
        this.events.push({ t: 'hop', id: t.id, x: rp.x, y: rp.y, z: rp.z });
      }
    } else {
      t.rider.applyImpulse({ x: mx * TUNE.swim * DT, y: 0, z: mz * TUNE.swim * DT }, true);
    }

    // sit up, face where you aim, lean into the paddle and back off the shot
    const wd = t.wind ? 0.45 : 0;
    const lx = mx * 0.42 - t.aim.x * (0.4 * t.charge + wd), lz = mz * 0.42 - t.aim.z * (0.4 * t.charge + wd);
    const ll = Math.hypot(lx, lz);
    let qd = qaxis(0, 1, 0, Math.atan2(t.aim.x, t.aim.z));
    if (ll > 0.01) qd = qmul(qaxis(lz / ll, 0, -lx / ll, ll), qd);
    if (t.seated) this._orient(t.rider, qd, 0.4, 140, 13);       // soft enough to flop, stiff enough to sit up
    else if (t.overT > 0.8) this._orient(t.rider, qd, 0.35, 14, 3);

    // arms: aim the slingshot, or paddle, or wave for help
    const sx = t.aim.z, sz = -t.aim.x;       // the rider's left, in world
    if (t.charging) {
      this._hand(t.arms[0], rp.x + t.aim.x * 0.7, rp.y + 0.3, rp.z + t.aim.z * 0.7, 160, 16);
      const back = 0.35 - 0.6 * t.charge;
      this._hand(t.arms[1], rp.x + t.aim.x * back - sx * 0.15, rp.y + 0.3, rp.z + t.aim.z * back - sz * 0.15, 160, 16);
    } else if (t.wind) {
      this._hand(t.arms[1], rp.x - t.aim.x * 0.55 - sx * 0.5, rp.y + 0.9, rp.z - t.aim.z * 0.55 - sz * 0.5, 240, 14);
    } else if (t.swingT > 0 || t.squirting) {
      // the weapon arm reaches out and sweeps across the aim
      const k = t.squirting ? 0 : (t.swingT / 0.3 - 0.5) * 2.2, reach = t.swingKind === 'horn' ? 0.5 : 0.95;
      this._hand(t.arms[1], rp.x + (t.aim.x - sx * k) * reach, rp.y + 0.35, rp.z + (t.aim.z - sz * k) * reach, 220, 14);
    } else if (!t.seated) {
      t.stroke += DT * 9;
      for (let k = 0; k < 2; k++) {
        const sg = k ? -1 : 1, wv = Math.sin(t.stroke + k * 3.14);
        this._hand(t.arms[k], rp.x + sx * sg * (0.5 + 0.2 * wv), rp.y + 0.75, rp.z + sz * sg * (0.5 + 0.2 * wv), 60, 6);
      }
    } else if (moving > 0.25) {
      t.stroke += DT * (5 + 5 * moving);
      const fx = mx / (ml || 1), fz = mz / (ml || 1);
      for (let k = t.item ? 1 : 2; k--;) {             // the weapon hand does not paddle
        const sg = k ? -1 : 1, ph = t.stroke + k * 3.14, c = Math.cos(ph), sn = Math.sin(ph);
        this._hand(t.arms[k], rp.x + sx * sg * 0.62 + fx * c * 0.45, rp.y - 0.05 + sn * 0.3, rp.z + sz * sg * 0.62 + fz * c * 0.45, 110, 10);
      }
    }
    // carry what the crate gave you where everybody can see it
    if (t.item && t.item.kind !== 'sling' && !t.charging && t.swingT <= 0 && !t.squirting && !t.wind) {
      this._hand(t.arms[1], rp.x - sx * 0.5 + t.aim.x * 0.35, rp.y + 0.75, rp.z - sz * 0.5 + t.aim.z * 0.35, 150, 14);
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
    for (const o of this.tubers) if (o !== t && !o.finished) tryAt(o.rider.translation(), o.rider.linvel());
    if (best === cone) for (const d of this.mines) if (d.body && d.owner !== t) tryAt(d.body.translation(), d.body.linvel());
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
    this.events.push({ t: 'twang', id: t.id, power, x: rp.x, y: rp.y, z: rp.z });
  }

  // ── the crate weapons ────────────────────────────────────────────────────
  _give(t, kind) {
    t.item = { kind, uses: WEAPONS[kind].uses, max: WEAPONS[kind].uses };
    t.charging = false; t.charge = 0; t.cool = 0.25;
    t.stats.crates++;
    const p = t.rider.translation();
    this.events.push({ t: 'pickup', id: t.id, kind, x: p.x, y: p.y, z: p.z });
  }
  // what a crate hands over depends on where you are in the race
  _roll(t) {
    const n = this.tubers.length, q = n > 1 ? (t.rank - 1) / (n - 1) : 0.5;
    let sum = 0;
    for (const k of WEAPON_IDS) sum += WEAPONS[k].odds[0] * (1 - q) + WEAPONS[k].odds[1] * q;
    let r = this.rnd() * sum;
    for (const k of WEAPON_IDS) { r -= WEAPONS[k].odds[0] * (1 - q) + WEAPONS[k].odds[1] * q; if (r <= 0) return k; }
    return 'sling';
  }
  _spend(t, n) {
    if (!t.item) return;
    t.item.uses -= n;
    if (t.item.uses <= 1e-6) { t.item = null; t.charging = false; t.charge = 0; }
  }
  _use(t, cone) {
    const kind = t.item.kind, rp = t.rider.translation(), rv = t.rider.linvel();
    if (kind === 'sling') this._fire(t, cone);
    else if (kind === 'balloon') {
      const sp = 2.5 + 12 * t.charge, dir = this._assist(t, cone, sp);    // the pull IS the range: 2.5 to 14 m
      this.shots.push({ kind, owner: t, age: 0, x: rp.x + dir.x * 0.6, y: rp.y + 0.7, z: rp.z + dir.z * 0.6, vx: dir.x * sp + rv.x, vy: 6.5, vz: dir.z * sp + rv.z });
      this.events.push({ t: 'throw', id: t.id, kind, x: rp.x, y: rp.y, z: rp.z });
    } else if (kind === 'paddle' || kind === 'noodle') {
      // a swing is wound up before it lands: long enough to read, short enough to mean it
      t.wind = { kind, T: TUNE.windup, cone }; t.swingKind = kind;
      this.events.push({ t: 'windup', id: t.id, kind, x: rp.x, y: rp.y, z: rp.z });
    }
    else if (kind === 'mine') {
      const v = (t.seated ? t.tube.body : t.rider).linvel(), l = Math.hypot(v.x, v.z);
      const bx = l > 0.8 ? -v.x / l : 0, bz = l > 0.8 ? -v.z / l : 1;      // behind you
      const m = { id: this.mines.length, s: -rp.z, x: rp.x + bx * 1.7, z: rp.z + bz * 1.7, wild: false, owner: t, armT: 0.9, fuse: -1, body: null, alive: true };
      this.mines.push(m); this._mineBody(m);
      this.events.push({ t: 'drop', id: t.id, x: m.x, y: rp.y, z: m.z });
    } else if (kind === 'horn') {
      t.swingT = 0.3; t.swingKind = 'horn';
      this._blast(rp.x, rp.y, rp.z, 6.5, 80, 0, t, 'horn', t);
    } else if (kind === 'bubble') {
      const dir = this._assist(t, 0.5, 10);
      this.shots.push({ kind, owner: t, age: 0, x: rp.x + dir.x * 0.9, y: rp.y + 0.5, z: rp.z + dir.z * 0.9, vx: dir.x * 10, vy: 0, vz: dir.z * 10 });
      this.events.push({ t: 'throw', id: t.id, kind, x: rp.x, y: rp.y, z: rp.z });
    } else if (kind === 'homing') {
      this.shots.push({ kind, owner: t, age: 0, x: rp.x + t.aim.x, y: rp.y, z: rp.z + t.aim.z, vx: t.aim.x, vy: 0, vz: t.aim.z, target: null });
      this.events.push({ t: 'throw', id: t.id, kind, x: rp.x, y: rp.y, z: rp.z });
    }
    this._spend(t, 1);
  }
  // paddle: a short hard bonk that dunks. noodle: a long sweep that spins.
  _whack(t, kind, cone = 0.2) {
    const rp = t.rider.translation(), pad = kind === 'paddle';
    const range = pad ? 2.2 : 3.4, arc = pad ? 0.3 : -0.15;
    // swing at whoever is in reach, not at thin air beside them
    let bd = range;
    for (const o of this.tubers) {
      if (o === t || o.finished) continue;
      const q = o.rider.translation(), dx = q.x - rp.x, dz = q.z - rp.z, d = Math.hypot(dx, dz);
      if (d < bd && d > 1e-3 && (dx * t.aim.x + dz * t.aim.z) / d > Math.cos(cone * 3 + 0.3)) { bd = d; t.aim.x = dx / d; t.aim.z = dz / d; }
    }
    t.swingT = 0.3; t.swingKind = kind;
    let hit = 0;
    for (const o of this.tubers) {
      if (o === t || o.finished) continue;
      const q = o.rider.translation(), dx = q.x - rp.x, dz = q.z - rp.z, d = Math.hypot(dx, dz);
      if (d > range || d < 1e-3 || Math.abs(q.y - rp.y) > 1.8 || (dx * t.aim.x + dz * t.aim.z) / d < arc) continue;
      hit++; t.stats.hits++;
      const body = o.seated ? o.tube.body : o.rider;
      if (o.seated) { o.tube.hitBy = t; o.tube.hitT = this.clock; }
      if (pad) {
        body.applyImpulse({ x: t.aim.x * 45, y: 6, z: t.aim.z * 45 }, true);
        if (o.bubbleT > 0) this._unbubble(o);
        else if (o.seated && o.safeT <= 0) this._unseat(o, { x: t.aim.x * 4, y: 1, z: t.aim.z * 4 }, t, 'paddle');
      } else {
        const side = Math.sign(t.aim.x * dz - t.aim.z * dx) || 1;
        body.applyImpulse({ x: dx / d * 30, y: 0, z: dz / d * 30 }, true);
        if (o.seated) body.applyTorqueImpulse({ x: 0, y: side * 34, z: 0 }, true);
        o.dizzyT = 1.8;
      }
      this.events.push({ t: 'bonk', id: o.id, by: t.id, x: q.x, y: q.y, z: q.z });
    }
    for (const m of this.mines) {                       // a mine can be batted away
      if (!m.body) continue;
      const q = m.body.translation(), dx = q.x - rp.x, dz = q.z - rp.z, d = Math.hypot(dx, dz);
      if (d < range && d > 1e-3 && (dx * t.aim.x + dz * t.aim.z) / d > arc) { m.body.applyImpulse({ x: t.aim.x * 3.5, y: 1.2, z: t.aim.z * 3.5 }, true); m.armT = Math.max(m.armT, 0.5); }
    }
    if (t.seated) t.tube.body.applyImpulse({ x: t.aim.x * 9, y: 0, z: t.aim.z * 9 }, true);
    this.events.push({ t: 'whack', id: t.id, kind, hit, x: rp.x, y: rp.y, z: rp.z });
  }
  // a stream that shoves whatever it touches, and soaks a rider off in time
  _squirt(t, cone) {
    const rp = t.rider.translation(), d0 = this._assist(t, cone, 60);
    t.aim.x = d0.x; t.aim.z = d0.z;
    t.squirting = true; t.swingKind = 'squirt';
    for (const o of this.tubers) {
      if (o === t || o.finished) continue;
      const q = o.rider.translation(), dx = q.x - rp.x, dz = q.z - rp.z, d = Math.hypot(dx, dz);
      if (d > 9.5 || d < 0.3 || (dx * t.aim.x + dz * t.aim.z) / d < 0.955) continue;
      const k = 1 - 0.6 * d / 9.5, body = o.seated ? o.tube.body : o.rider;
      body.applyImpulseAtPoint({ x: t.aim.x * 95 * k * DT, y: 0, z: t.aim.z * 95 * k * DT }, { x: q.x, y: q.y + 0.2, z: q.z }, true);
      o.soakT += 1.4 * DT;
      if (o.seated) { o.tube.hitBy = t; o.tube.hitT = this.clock; }
      if (o.soakT > 1.1 && o.seated && o.safeT <= 0 && o.bubbleT <= 0) { o.soakT = 0; t.stats.hits++; this._unseat(o, { x: t.aim.x * 4, y: 1, z: t.aim.z * 4 }, t, 'squirt'); }
    }
    for (const m of this.mines) {
      if (!m.body) continue;
      const q = m.body.translation(), dx = q.x - rp.x, dz = q.z - rp.z, d = Math.hypot(dx, dz);
      if (d < 9.5 && d > 0.3 && (dx * t.aim.x + dz * t.aim.z) / d > 0.955) m.body.applyImpulse({ x: t.aim.x * 4 * DT, y: 0, z: t.aim.z * 4 * DT }, true);
    }
    (t.seated ? t.tube.body : t.rider).applyImpulse({ x: -t.aim.x * 14 * DT, y: 0, z: -t.aim.z * 14 * DT }, true);
    this._spend(t, DT);
  }
  // Everything that goes bang: a ring wave, a shove that falls off with
  // distance, and a dunk for whoever was inside `dunkR`. `skip` is not shoved.
  _blast(x, y, z, r, power, dunkR, by, why, skip = null) {
    this.water.splash(x, z, Math.min(0.9, power / 85), why === 'horn' ? 7 : 5, 2.4);
    for (const tube of this.tubes) {
      const u = tube.rider;
      if (u && (u === skip || u.finished)) continue;
      const p = tube.body.translation(), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (d > r || Math.abs(p.y - y) > 3) continue;
      const k = 1 - d / r, nx = d > 0.05 ? dx / d : 0, nz = d > 0.05 ? dz / d : 0;
      tube.body.applyImpulse({ x: nx * power * k, y: power * 0.4 * k, z: nz * power * k }, true);
      tube.body.applyTorqueImpulse({ x: nz * 5 * k, y: 0, z: -nx * 5 * k }, true);
      tube.hitBy = by; tube.hitT = this.clock;
      if (!u) continue;
      u.rider.applyTorqueImpulse({ x: nz * 1.6 * k, y: 0, z: -nx * 1.6 * k }, true);     // everyone nearby is thrown back in their seat
      if (by && by !== u) by.stats.hits++;
      if (d < dunkR && u.safeT <= 0) {
        if (u.bubbleT > 0) this._unbubble(u);
        else this._unseat(u, { x: nx * 4, y: 2, z: nz * 4 }, by, why);
      }
    }
    for (const u of this.tubers) {
      if (u.seated || u === skip) continue;
      const p = u.rider.translation(), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (d < r) { const k = (1 - d / r) * power * 0.3; u.rider.applyImpulse({ x: dx / (d || 1) * k, y: k * 0.5, z: dz / (d || 1) * k }, true); }
    }
    for (const m of this.mines) {
      if (!m.body) continue;
      const p = m.body.translation(), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (d > r || d < 0.05) continue;
      if (why === 'horn') { const k = (1 - d / r) * 3; m.body.applyImpulse({ x: dx / d * k, y: k * 0.4, z: dz / d * k }, true); }
      else if (m.fuse < 0) { m.fuse = 0.12 + 0.05 * d; if (by) m.owner = by; }       // chain reaction
    }
    for (const f of this.floats) {
      if (!f.body) continue;
      const p = f.body.translation(), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (d < r && d > 0.05) { const k = (1 - d / r) * power * 0.5; f.body.applyImpulse({ x: dx / d * k, y: k * 0.4, z: dz / d * k }, true); }
    }
    if (why === 'horn') for (let i = this.shots.length - 1; i >= 0; i--) {
      const sh = this.shots[i];
      if (sh.owner !== by && Math.hypot(sh.x - x, sh.z - z) < r) { this.events.push({ t: 'plop', x: sh.x, y: sh.y, z: sh.z }); this.shots.splice(i, 1); }
    }
    this.events.push({ t: why === 'horn' ? 'honk' : 'boom', why, id: by ? by.id : -1, x, y, z, r });
  }
  _bubble(u, by) {
    if (u.finished || u.safeT > 0 || u.bubbleT > 0) return;
    u.bubbleT = 3.2; u.charging = false; u.charge = 0;
    if (by) by.stats.hits++;
    const p = u.rider.translation();
    this.events.push({ t: 'bubbled', id: u.id, by: by ? by.id : -1, x: p.x, y: p.y, z: p.z });
  }
  _unbubble(u) {
    if (u.bubbleT <= 0) return;
    u.bubbleT = 0; u.safeT = Math.max(u.safeT, 0.4);
    const p = u.rider.translation();
    this.events.push({ t: 'unbubble', id: u.id, x: p.x, y: p.y, z: p.z });
  }
  // balloons fall, bubbles drift, homing ducks swim the river after someone
  _shots() {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const sh = this.shots[i];
      sh.age += DT;
      let gone = false;
      const wy = this.water.height(sh.x, sh.z);
      if (sh.kind === 'balloon') {
        sh.vy -= G * DT;
        sh.x += sh.vx * DT; sh.y += sh.vy * DT; sh.z += sh.vz * DT;
        let hit = sh.y < wy + 0.1 || sh.y < R.ground(sh.x, sh.z) + 0.15;
        for (const u of this.tubers) {
          if (hit || (u === sh.owner && sh.age < 0.5)) continue;
          const c = u.rider.translation();
          if ((c.x - sh.x) ** 2 + (c.y - sh.y) ** 2 + (c.z - sh.z) ** 2 < 0.8 * 0.8) hit = true;
        }
        if (hit) { this._blast(sh.x, Math.max(sh.y, wy), sh.z, 3.1, 58, 1.55, sh.owner, 'balloon'); gone = true; }
      } else if (sh.kind === 'bubble') {
        let tgt = null, bd = 9;
        for (const u of this.tubers) {
          if (u === sh.owner || u.finished) continue;
          const c = u.rider.translation(), d = Math.hypot(c.x - sh.x, c.z - sh.z);
          if (d < 1.2 && Math.abs(c.y - sh.y) < 1.6) { this._bubble(u, sh.owner); gone = true; break; }
          if (d < bd && (c.x - sh.x) * sh.vx + (c.z - sh.z) * sh.vz > 0) { bd = d; tgt = c; }
        }
        if (tgt) { sh.vx += (tgt.x - sh.x) / bd * 16 * DT; sh.vz += (tgt.z - sh.z) / bd * 16 * DT; }
        const l = Math.hypot(sh.vx, sh.vz), k = l > 10 ? 10 / l : 1;
        sh.vx *= k; sh.vz *= k;
        sh.x += sh.vx * DT; sh.z += sh.vz * DT;
        sh.y += (wy + 0.95 + 0.15 * Math.sin(sh.age * 7) - sh.y) * 0.2;
        if (!gone && (sh.age > 3.5 || R.ground(sh.x, sh.z) > sh.y - 0.3 || this.rocks.some(k2 => Math.hypot(k2.x - sh.x, k2.z - sh.z) < k2.r + 0.3))) { gone = true; this.events.push({ t: 'unbubble', id: -1, x: sh.x, y: sh.y, z: sh.z }); }
      } else {                                           // homing duck
        const o = sh.owner;
        let tgt = null;
        if (o.rank > 1) tgt = this.tubers.find(u => u.rank === o.rank - 1 && !u.finished) || null;
        if (!tgt) { let bd = 30; for (const u of this.tubers) { if (u === o || u.finished) continue; const c = u.rider.translation(), d = Math.hypot(c.x - sh.x, c.z - sh.z); if (d < bd) { bd = d; tgt = u; } } }
        let wx = sh.vx, wz = sh.vz;
        if (tgt) { const c = tgt.rider.translation(), d = Math.hypot(c.x - sh.x, c.z - sh.z) || 1; wx = (c.x - sh.x) / d; wz = (c.z - sh.z) / d; }
        else { wx = R.dcx(-sh.z); wz = -1; const l = Math.hypot(wx, wz); wx /= l; wz /= l; }
        for (const k2 of this.rocks) {                   // swim round rocks
          const dx = sh.x - k2.x, dz = sh.z - k2.z, d = Math.hypot(dx, dz);
          if (d < k2.r + 2.2 && d > 1e-3) { const q = (1 - (d - k2.r) / 2.2) * 2.5; wx += dx / d * q; wz += dz / d * q; }
        }
        const cur = Math.atan2(sh.vx, sh.vz), want = Math.atan2(wx, wz);
        let da = want - cur; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        const a = cur + clamp(da, -3.2 * DT, 3.2 * DT), sp = 15.5;
        sh.vx = Math.sin(a); sh.vz = Math.cos(a);
        sh.x += sh.vx * sp * DT; sh.z += sh.vz * sp * DT;
        const s = -sh.z, c0 = R.cx(s), hw = R.halfW(s) - 0.7;
        sh.x = clamp(sh.x, c0 - hw, c0 + hw);            // it is a duck: it stays in the river
        sh.y = this.water.height(sh.x, sh.z) + 0.12;
        let hit = false;
        for (const u of this.tubers) {
          if (u.finished || (u === o && sh.age < 1.2)) continue;
          const c = (u.seated ? u.tube.body : u.rider).translation();
          if (Math.hypot(c.x - sh.x, c.z - sh.z) < 1.25 && Math.abs(c.y - sh.y) < 1.6) hit = true;
        }
        if (hit) { this._blast(sh.x, sh.y, sh.z, 2.8, 62, 1.7, o, 'homing'); gone = true; }
        else if (sh.age > 9 || s > R.LENGTH + 30) { gone = true; this.events.push({ t: 'plop', x: sh.x, y: sh.y, z: sh.z }); }
      }
      if (gone) this.shots.splice(i, 1);
    }
  }
  // "fast hits wobble the other tube and can flip it"
  _bumps() {
    const T = this.tubes;
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
      const a = T[i], b = T[j];
      if (a.bumpT > this.clock || b.bumpT > this.clock) continue;
      const pa = a.body.translation(), pb = b.body.translation();
      const dx = pb.x - pa.x, dz = pb.z - pa.z, d = Math.hypot(dx, dz);
      if (d > 2.2 || d < 0.2 || Math.abs(pb.y - pa.y) > 0.8) continue;
      const nx = dx / d, nz = dz / d;
      const sa = a.v0.x * nx + a.v0.z * nz, sb = -(b.v0.x * nx + b.v0.z * nz), rel = sa + sb;
      if (rel < TUNE.bump) continue;
      const ram = sa >= sb ? a : b, vic = ram === a ? b : a, sg = vic === b ? 1 : -1;
      const hard = rel >= TUNE.bumpHard;
      const w = hard ? 5 + (rel - TUNE.bumpHard) * 0.5 : Math.min(3.6, 1.5 + (rel - TUNE.bump) * 1.4);
      // tip the top of the victim away from the hit
      vic.body.applyTorqueImpulse({ x: sg * nz * TUNE.bumpK * w, y: (this.rnd() - 0.5) * 6, z: -sg * nx * TUNE.bumpK * w }, true);
      if (vic.rider) vic.rider.rider.applyTorqueImpulse({ x: sg * nz * 0.5 * w, y: 0, z: -sg * nx * 0.5 * w }, true);
      a.bumpT = b.bumpT = this.clock + 0.6;
      if (ram.rider) { vic.hitBy = ram.rider; vic.hitT = this.clock; if (vic.rider) ram.rider.stats.hits++; }
      this.water.splash((pa.x + pb.x) / 2, (pa.z + pb.z) / 2, hard ? 0.35 : 0.18, 4, 1.4);
      this.events.push({ t: 'bump', hard, id: vic.rider ? vic.rider.id : -1, by: ram.rider ? ram.rider.id : -1, x: (pa.x + pb.x) / 2, y: pa.y, z: (pa.z + pb.z) / 2 });
    }
  }

  _pebbles() {
    const up = {};
    for (let i = this.pebbles.length - 1; i >= 0; i--) {
      const pb = this.pebbles[i], p = pb.body.translation(), v = pb.body.linvel();
      pb.age += DT;
      let gone = pb.age > 4;
      if (!gone && p.y < this.water.height(p.x, p.z) && R.ground(p.x, p.z) < p.y + 0.2) {
        const hs = Math.hypot(v.x, v.z);
        if (pb.skips < 2 && hs > 9 && -v.y < 0.4 * hs) {       // a flat fast stone skips
          pb.skips++;
          pb.body.setLinvel({ x: v.x * 0.75, y: Math.abs(v.y) * 0.6 + 1.2, z: v.z * 0.75 }, true);
          this.events.push({ t: 'skip', x: p.x, y: p.y, z: p.z });
        } else { gone = true; this.events.push({ t: 'plop', x: p.x, y: p.y, z: p.z }); }
      }
      if (!gone && !pb.spent) {
        for (const d of this.mines) {                     // a pebble sets a mine off from a safe distance
          if (!d.body || d.fuse >= 0) continue;
          const q = d.body.translation();
          if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2 < 0.62 * 0.62) { d.fuse = 0.02; d.owner = pb.owner; pb.spent = true; break; }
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
    by.stats.hits++;
    const p = u.rider.translation();
    if (u.bubbleT > 0) { this._unbubble(u); return; }
    const again = this.clock - u.lastBonk < 3.5;
    u.lastBonk = this.clock;
    this.events.push({ t: 'bonk', id: u.id, by: by.id, x: p.x, y: p.y, z: p.z });
    if (u.seated && u.safeT <= 0 && !u.finished && (pb.power >= TUNE.dunkPower || again)) {
      this._unseat(u, { x: v.x * 0.12, y: 1, z: v.z * 0.12 }, by, 'shot');
    }
  }

  _mineBody(m) {
    m.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(m.x, this.water.height(m.x, m.z) + 0.15, m.z).setAngularDamping(3).setCanSleep(false));
    this.world.createCollider(RAPIER.ColliderDesc.ball(0.32).setMass(0.35).setRestitution(0.6).setCollisionGroups(G_PROP), m.body);
  }
  // Mines, barrels and logs only become bodies when the pack gets near.
  _props(still) {
    const lead = this.leadS, tail = this.tailS;
    for (const d of this.mines) {
      if (!d.alive) continue;
      if (!d.body) {
        if (d.s - lead < 50 && this.phase === 'run') this._mineBody(d);
        continue;
      }
      const p = d.body.translation();
      if (-p.z < tail - 30 || -p.z > R.LENGTH + 45 || p.y < R.surfY(-p.z) - 8) { this.world.removeRigidBody(d.body); d.body = null; d.alive = false; continue; }
      this._float(d.body, p.x, p.y, p.z, 0.32, 0.35, 0.2, 1.4, 4, d.wild ? 0.1 : 0.35, still);    // a mine dawdles: the river brings you to it
      this._orient(d.body, ID, 0.02, 20, 4);
      d.armT -= DT;
      let bang = false;
      if (d.fuse >= 0) bang = (d.fuse -= DT) <= 0;
      else if (d.armT <= 0) {
        for (const u of this.tubers) {
          if (u.finished) continue;
          const c = (u.seated ? u.tube.body : u.rider).translation();
          if (Math.hypot(c.x - p.x, c.z - p.z) < (u.seated ? 1.5 : 0.8) && Math.abs(c.y - p.y) < 1.4) { bang = true; break; }
        }
      }
      if (bang) {
        this.world.removeRigidBody(d.body); d.body = null; d.alive = false;
        this._blast(p.x, p.y, p.z, 3.3, 66, 1.9, d.owner, 'mine');
      }
    }
    const o = {};
    for (const f of this.floats) {
      if (!f.alive) continue;
      if (!f.body) {
        if (f.s - lead < 55 && this.phase === 'run') {
          if (f.kind === 'ball') {
            f.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
              .setTranslation(f.x, this.water.height(f.x, f.z) + 0.3, f.z).setAngularDamping(0.6).setCanSleep(false));
            this.world.createCollider(RAPIER.ColliderDesc.ball(0.4).setMass(0.5).setRestitution(0.85).setFriction(0.3).setCollisionGroups(G_PROP), f.body);
            continue;
          }
          const log = f.kind === 'log';
          const q = log ? qmul(qaxis(0, 1, 0, f.yaw), qaxis(0, 0, 1, Math.PI / 2)) : ID;
          f.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(f.x, this.water.height(f.x, f.z) + 0.2, f.z).setRotation(q).setAngularDamping(1.2).setCanSleep(false));
          this.world.createCollider((log ? RAPIER.ColliderDesc.capsule(1.3, 0.28).setMass(9) : RAPIER.ColliderDesc.cylinder(0.45, 0.42).setMass(5))
            .setRestitution(0.4).setFriction(0.3).setCollisionGroups(G_PROP), f.body);
        }
        continue;
      }
      const p = f.body.translation();
      if (-p.z < tail - 30 || -p.z > R.LENGTH + 45 || p.y < R.surfY(-p.z) - 8) { this.world.removeRigidBody(f.body); f.body = null; f.alive = false; continue; }
      if (f.kind === 'ball') this._float(f.body, p.x, p.y, p.z, 0.4, 0.5, 0.1, 1.8, 3.5, 1, still);
      else if (f.kind === 'log') {
        rot(f.body.rotation(), { x: 0, y: 1.0, z: 0 }, o);
        this._float(f.body, p.x + o.x, p.y + o.y, p.z + o.z, 0.28, 4.5, 0.2, 1.3, 3.5, 0.85, still);
        this._float(f.body, p.x - o.x, p.y - o.y, p.z - o.z, 0.28, 4.5, 0.2, 1.3, 3.5, 0.85, still);
      } else {
        rot(f.body.rotation(), { x: 0, y: 0.25, z: 0 }, o);     // floats on a point above centre → rights itself
        this._float(f.body, p.x + o.x, p.y + o.y, p.z + o.z, 0.42, 5, 0.3, 1.3, 3.5, 0.85, still);
      }
    }    // buoy lines: six buoys on a rope from a post, streaming wherever the water runs
    for (const l of this.lines) {
      if (!l.alive) continue;
      if (!l.buoys) {
        if (l.s - lead > 55 || this.phase !== 'run') continue;
        const y = this.water.height(l.x, l.z);
        l.post = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(l.x, y + 0.2, l.z));
        this.world.createCollider(RAPIER.ColliderDesc.cylinder(0.9, 0.16).setCollisionGroups(G_PROP), l.post);
        l.buoys = [];
        let prev = l.post;
        for (let i = 0; i < 6; i++) {
          const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(l.x, y + 0.15, l.z - 0.9 * (i + 1)).setLinearDamping(0.2).setAngularDamping(2).setCanSleep(false));
          this.world.createCollider(RAPIER.ColliderDesc.ball(0.3).setMass(1.4).setRestitution(0.5).setFriction(0.2).setCollisionGroups(G_PROP), b);
          this.world.createImpulseJoint(RAPIER.JointData.spherical({ x: 0, y: 0, z: -0.45 }, { x: 0, y: 0, z: 0.45 }), prev, b, true);
          l.buoys.push(b); prev = b;
        }
        continue;
      }
      if (l.s < tail - 40) { for (const b of l.buoys) this.world.removeRigidBody(b); this.world.removeRigidBody(l.post); l.buoys = null; l.alive = false; continue; }
      for (const b of l.buoys) { const p = b.translation(); this._float(b, p.x, p.y, p.z, 0.3, 1.4, 0.14, 2.2, 4, 1, still); }
    }
  }

  // ── rescue: nobody is left behind, and nobody stays stuck ────────────────
  _rescue(t, s, why = '') {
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
    t.bubbleT = 0; t.dizzyT = 0; t.soakT = 0;
    this._seat(t, tube);
    t.safeT = 2; t.stallT = 0; t.dryT = 0; t.bestS = s; t.stats.rescues++;
    this.events.push({ t: 'rescue', id: t.id, why, x, y: R.surfY(s) + 3.2, z });
  }

  // Put a tuber, seated, at (x, z) on the water. For tests and the trailer:
  // moving one body of a jointed set by hand tears the joints.
  teleport(t, x, z, vel = null) {
    const tube = t.tube || this.tubes.find(k => !k.rider), b = tube.body;
    if (t.seated) { this.world.removeImpulseJoint(t.joint, true); t.tube.rider = null; t.seated = false; }
    b.setTranslation({ x, y: this.water.height(x, z) + 0.12, z }, true);
    b.setRotation(ID, true); b.setLinvel(vel || { x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    t.bubbleT = 0; t.dizzyT = 0; t.soakT = 0;
    this._seat(t, tube);
    t.s = -z; t.bestS = Math.max(t.bestS, -z); t.stallT = 0; t.dryT = 0;
    this.leadS = Math.max(this.leadS, -z);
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
    if (!t.item) {                                        // empty-handed: go and get a crate
      let bd = 26;
      for (const c of this.crates) { const ds = c.s - s; if (c.respawn <= 0 && ds > 1.5 && ds < bd) { bd = ds; want = c.u; } }
    }
    for (const m of this.mines) {
      if (!m.body) continue;
      const q = m.body.translation(), ds = -q.z - s, mu = q.x - R.cx(-q.z);
      if (ds > -1 && ds < 9 && Math.abs(mu - u) < 2.3) { want = mu + (u >= mu ? 1 : -1) * 3.2; break; }
    }
    for (const k of this.rocks) {
      const ds = k.s - s;
      if (ds > -1 && ds < 10 && Math.abs(k.u - u) < k.r + 1.5) { want = k.u + (u >= k.u ? 1 : -1) * (k.r + 2.4); break; }
    }
    for (const f of R.LEDGES) {                          // a ledge has one gap: go for it early
      const ds = f.s - s;
      if (ds > -2 && ds < 26) want = f.gu;
    }
    for (const f of R.HOLES) {                           // take the tongue, not the hole
      const ds = f.s - s;
      if (ds > -3 && ds < 16 && Math.abs(f.u - u) < f.w + 1.4) want = f.u + (u >= f.u ? 1 : -1) * (f.w + 2.8);
    }
    for (const w of R.WHIRLPOOLS) {
      const ds = w.s - s;
      if (ds > -3 && ds < 14 && Math.abs(w.u - u) < w.r) want = w.u + (u >= w.u ? 1 : -1) * (w.r + 1.5);
    }
    want = clamp(want, -(hw - 1.6), hw - 1.6);
    inp.mx = clamp((want - u) * 0.6 + R.dcx(s), -1, 1);
    inp.mz = -0.85;
    if (t.tube.wet === 0 && t.dryT > 0.6) inp.hop = true;
    if (!t.item || t.bubbleT > 0) { b.hold = 0; return inp; }

    // use what the crate gave you
    const kind = t.item.kind;
    let near = null, nd = 1e9, chased = false;
    for (const o of this.tubers) {
      if (o === t || o.finished) continue;
      const q = o.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < nd) { nd = d; near = q; }
      if (o.s < s && s - o.s < 12 && Math.abs(q.x - p.x) < 3.5) chased = true;
    }
    const aimAt = (q, jit) => { const a = Math.atan2(q.x - p.x, q.z - p.z) + (this.rnd() - 0.5) * jit; b.ax = Math.sin(a); b.az = Math.cos(a); };
    if (b.hold > 0) {
      b.hold -= DT; inp.fire = b.hold > 0;
      if (kind === 'squirt' && near) aimAt(near, 0);
      inp.ax = b.ax; inp.az = b.az;
    } else if ((b.cool -= DT) <= 0) {
      b.cool = 0.5 + this.rnd() * 1.3;
      const tap = 0.05;
      if (kind === 'sling') { if (near && nd < 14) { aimAt(near, 0.3); b.hold = 0.3 + this.rnd() * 0.65; } }
      else if (kind === 'balloon') { if (near && nd < 12 && nd > 2.5) { aimAt(near, 0.2); b.hold = clamp((nd - 2.5) / 12, 0.03, 1) * TUNE.chargeTime; } }
      else if (kind === 'bubble') { if (near && nd < 10) { aimAt(near, 0.1); b.hold = tap; } }
      else if (kind === 'paddle') { if (near && nd < 2) { aimAt(near, 0); b.hold = tap; b.cool = 0.5; } else b.cool = 0.12; }
      else if (kind === 'noodle') { if (near && nd < 3.1) { aimAt(near, 0); b.hold = tap; b.cool = 0.5; } else b.cool = 0.12; }
      else if (kind === 'squirt') { if (near && nd < 8) { aimAt(near, 0); b.hold = 0.9; } }
      else if (kind === 'horn') { if (near && nd < 4.5) b.hold = tap; else b.cool = 0.15; }
      else if (kind === 'mine') { if (chased || this.rnd() < 0.12) b.hold = tap; }
      else if (kind === 'homing') { if (t.rank > 1 || (near && nd < 12)) { if (near) aimAt(near, 0); b.hold = tap; } }
    }
    return inp;
  }

  // ── one sixtieth of a second ─────────────────────────────────────────────
  step(inputs = []) {
    const run = this.phase === 'run', still = this.phase === 'count';
    this.clock += DT;
    this.water.step(DT);
    if (still) { this.countT -= DT; if (this.countT <= 0) { this.phase = 'run'; this.events.push({ t: 'go' }); } }
    if (run) this.time += DT;

    for (const t of this.tubers) {
      const live = this.phase !== 'count' && !t.finished;
      this._control(t, t.bot ? this._bot(t) : (inputs[t.id] || noInput()), live);
    }
    for (const tube of this.tubes) {
      const was = tube.wet;
      this._floatTube(tube, still);
      // a tube moving THROUGH the water (not with it) leaves a wake others ride over
      if ((tube.wakeT = (tube.wakeT || 0) - DT) <= 0 && tube.wet > 3 && !still) {
        const p = tube.body.translation(), v = tube.body.linvel();
        this.water.flow(p.x, p.z, _f);
        const rel = Math.hypot(v.x - _f.x, v.z - _f.z);
        if (rel > 1.4) { this.water.splash(p.x, p.z, Math.min(0.14, 0.035 * rel), 2.6, 0.9); tube.wakeT = 0.28; }
      }
      if (tube.wet === 0) tube.airT += DT;
      else {
        if (was === 0 && tube.airT > 0.3) { const p = tube.body.translation(); this.events.push({ t: 'splash', big: tube.airT > 0.6, x: p.x, y: p.y, z: p.z }); }
        tube.airT = 0;
      }
    }
    for (const t of this.tubers) {
      if (t.bubbleT > 0) {
        // in a bubble: lifted clear of the water and going nowhere much
        const body = t.seated ? t.tube.body : t.rider, M = t.seated ? TUBE_M + RIDER_M + 0.5 : RIDER_M + 0.5;
        const p = body.translation(), v = body.linvel();
        const lift = G + 9 * (this.water.height(p.x, p.z) + 1.6 - p.y) - 4 * v.y;
        body.applyImpulse({ x: -1.6 * v.x * M * DT, y: M * Math.max(0, lift) * DT, z: -1.6 * v.z * M * DT }, true);
        if ((t.bubbleT -= DT) <= 0) { t.bubbleT = 1e-9; this._unbubble(t); }
      }
      if (t.seated) continue;
      const p = t.rider.translation(), up = rot(t.rider.rotation(), { x: 0, y: 0.2, z: 0 }, {});
      this._float(t.rider, p.x + up.x, p.y + up.y, p.z + up.z, 0.34, RIDER_M, 0.5, 2, 4, 1, still);
    }
    this._props(still);
    this._pebbles();
    this._shots();

    for (const tube of this.tubes) tube.v0 = tube.body.linvel();
    this.world.step();
    if (run) this._bumps();

    // after the solver: who hit something hard, who went over, who made it
    let lead = -1e9;
    for (const t of this.tubers) {
      const p = t.rider.translation();
      t.s = -p.z;
      if (t.seated) {
        const tube = t.tube, v = tube.body.linvel();
        const dv = Math.hypot(v.x - tube.v0.x, v.y - tube.v0.y, v.z - tube.v0.z);
        if (run && t.safeT <= 0 && !t.finished) {
          const by = this.clock - tube.hitT < 2 ? tube.hitBy : null;
          if (t.bubbleT > 0) tube.flipT = 0;
          else if (dv > TUNE.crash) this._unseat(t, { x: v.x * 0.5, y: 2, z: v.z * 0.5 }, by, 'crash');
          else if ((tube.flipT = tube.upY < 0.1 ? (tube.flipT || 0) + DT : 0) > 0.2) this._unseat(t, { x: 0, y: 0, z: 0 }, by, by ? 'bump' : 'flip');
        }
      } else {
        t.overT += DT;
        if (t.overT > 0.9 && t.bubbleT <= 0) {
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
        t.bubbleT = 0; t.item = null;
        if (this.firstFinishT < 0) this.firstFinishT = this.time;
        this.events.push({ t: 'finish', id: t.id, place: t.place, x: p.x, y: p.y, z: p.z });
      }
      if (!t.finished) lead = Math.max(lead, t.s);
    }
    if (lead > -1e8) this.leadS = Math.max(this.leadS, lead);
    let tail = 1e9;
    for (const t of this.tubers) if (!t.finished) tail = Math.min(tail, t.s);
    if (tail < 1e8) this.tailS = tail;
    const order = this.standings();
    for (let i = 0; i < order.length; i++) order[i].rank = i + 1;

    // crates: drift over one empty-handed and it is yours; it comes back for the next tuber
    for (const c of this.crates) {
      if (c.respawn > 0) { c.respawn -= DT; continue; }
      if (!run) continue;
      for (const t of this.tubers) {
        if (t.item || t.finished || t.bubbleT > 0) continue;
        const p = (t.seated ? t.tube.body : t.rider).translation();
        if (Math.hypot(p.x - c.x, p.z - c.z) < 1.4 && Math.abs(p.y - R.surfY(c.s)) < 2.5) { c.respawn = 7; this._give(t, this._roll(t)); break; }
      }
    }

    if (run) {
      for (const t of this.tubers) {
        if (t.finished) continue;
        const p = t.rider.translation();
        if (t.s > t.bestS + 1) { t.bestS = t.s; t.stallT = 0; } else t.stallT += DT;
        const dry = t.seated && t.bubbleT <= 0 && t.tube.wet === 0 && Math.hypot(t.rider.linvel().x, t.rider.linvel().z) < 0.5;
        t.dryT = dry ? t.dryT + DT : 0;
        const lost = p.y < R.surfY(t.s) - 6 || Math.abs(p.x - R.cx(t.s)) > R.halfW(t.s) + 30;
        if (t.s < this.leadS - TUNE.straggle) this._rescue(t, this.leadS - TUNE.airlift - this.rnd() * 4, 'behind');
        else if (lost || t.dryT > 3.5 || t.stallT > 12 || (!t.seated && t.overT > TUNE.overboardMax)) this._rescue(t, Math.max(t.s, t.bestS) + 3, lost ? 'lost' : t.dryT > 3.5 ? 'dry' : t.stallT > 12 ? 'stall' : 'swim');
      }
      const all = this.finished === this.tubers.length;
      if (all || (this.firstFinishT >= 0 && this.time - this.firstFinishT > 20) || this.time > 300) {
        for (const t of this.standings()) if (!t.finished) t.place = ++this.finished;     // the rest, in river order
        this.phase = 'done';
        this.events.push({ t: 'done' });
      }
    }
  }

  // the race order: finishers by place, then whoever is furthest down the river
  standings() {
    return [...this.tubers].sort((a, b) => (a.place || 99) - (b.place || 99) || b.s - a.s || a.id - b.id);
  }
  minePos(d, out = {}) {
    if (d.body) return d.body.translation();
    out.x = d.x; out.z = d.z; out.y = this.water.height(d.x, d.z) + 0.1;
    return out;
  }
  free() { this.world.free(); }
}
