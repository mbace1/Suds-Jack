#!/usr/bin/env node
// challenge.mjs — what a CAMPAIGN room asks (sim/challenge.js), in bare node:
// every goal ends its room the way it says, every mod takes away what it says,
// a moving floor moves and holds what stands on it, and the grade reads the
// room's own number against its tiers.
import { createWorld, step, api } from '../js/sim/world.js?v=206';
import { TUNING as T } from '../js/tuning.js?v=206';
import { grade, onCourse } from '../js/sim/director/campaign.js?v=206';
import { levelShape, levelEnvelope } from '../js/sim/shape.js?v=206';
import { equipWeapon } from '../js/sim/hero.js?v=206';
import * as fire from '../js/sim/fire.js?v=206';

let failed = 0, passed = 0;
const check = (c, ok, d = '') => { if (ok) { passed++; return; } failed++; console.log(`  ✗ ${c}${d ? ` — ${d}` : ''}`); };
const dt = T.sim.dt, IDLE = { mx: 0, mz: 0, ax: 1, az: 0, aim: false, fire: false, dash: false };
const BOX = { combine: 'union', shapes: [{ kind: 'rect', hx: 14, hz: 9 }] };

// a room from a level written here; `world` 0 is THE SURFACE (no rule)
function room(level, { seed = 3, world = 0 } = {}) {
  const L = { format: 2, id: 't', name: 'T', arena: BOX, duration: 30, spawns: [], ...level };
  const w = createWorld({ seed, mode: 'campaign', room: { id: 't', world, level: L } });
  w.hero.invinc = level.mortal ? 0 : 1e9;
  return w;
}
// step until the room ends (or `max` s); the roomEnd event
function run(w, input = IDLE, max = 40, each = null) {
  for (let i = 0; i < max / dt; i++) {
    step(w, typeof input === 'function' ? input(w, i) : input);
    each?.(w, i);
    const e = w.events.find((x) => x.type === 'roomEnd');
    if (e) return e;
  }
  return null;
}
const killAll = (w, pred = () => true) => { for (const g of w.gels.slice()) if (g.alive && pred(g)) api.kill(w, g); };

// ── SURVIVE: runs its clock, graded on the share ──
{
  const w = room({ duration: 2, spawns: [{ t: 0, type: 'GLOBBO', px: 8, pz: 0 }] });
  const e = run(w);
  check('survive: the clock ends it, a clear', e?.outcome === 'clear' && Math.abs(e.time - 2) < 0.11, JSON.stringify(e));
  // v157 (owner: "F likely for first 2 or so tries, the D and C"): through the room under C is a D, not an F
  check('survive (v157): through the clock with no score is under its C line: D', e?.grade === 'D' && e.why == null, JSON.stringify(e));
}
// ── QUOTA with tiers: graded on the time against them ──
{
  const L = { goal: { type: 'quota', kills: 2 }, tiers: { S: 400, A: 300, B: 200, C: 100 }, spawns: [0, 0, 0].map((t, i) => ({ t, type: 'GLOBBO', px: 8, pz: -4 + i * 4 })) };
  const w = room(L);
  const e = run(w, IDLE, 5, (w, i) => { if (i === 30) killAll(w); });
  check('quota: met ends it at once', e?.outcome === 'clear' && e.time < 0.7, JSON.stringify(e));
  check('quota (v51): two kills and the seconds left past its S line is S', e?.grade === 'S', JSON.stringify(e));
  const w2 = room(L);
  const e2 = run(w2, IDLE, 40);
  check('quota: the clock running out first is a fail, F', e2?.outcome === 'fail' && e2.grade === 'F', JSON.stringify(e2));
}
// ── CLEAR: every body, then it ends ──
{
  const w = room({ goal: { type: 'clear' }, spawns: [{ t: 0, type: 'GLOBBO', px: 8, pz: 0 }, { t: 1, type: 'GLOBBO', px: -8, pz: 0 }] });
  const e = run(w, IDLE, 5, (w, i) => { if (i === 10 || i === 80) killAll(w); });
  check('clear: not before the last body has come and gone', e?.outcome === 'clear' && e.time > 1, JSON.stringify(e));
}
// ── GATES: the room's own gates, dashed through ──
{
  const w = room({ goal: { type: 'gates' }, gates: [{ t: 0, x: 3, z: 0, angle: 0 }, { t: 0, x: 3, z: 6, angle: 0 }] });
  let gates = 0;
  const e = run(w, (w, i) => (i < 30 ? { ...IDLE, mx: 1, dash: i === 2 } : i < 120 ? { ...IDLE, mz: 1 } : { ...IDLE, mx: -1, dash: i === 140 }), 6,
    (w) => { gates = Math.max(gates, w.pk.gates.length); });
  check('gates: the room places them', gates === 2, `${gates}`);
  check('gates: one dashed through counts', (w.ch.n ?? 0) >= 1, `${w.ch.n}`);
  void e;
}
// ── NO GUN / AMMO ──
{
  const fire = { ...IDLE, aim: true, fire: true };
  const w = room({ mods: { noGun: true } });
  for (let i = 0; i < 60; i++) step(w, fire);
  check('noGun: holding the trigger fires nothing', w.bullets.filter((b) => b.hero).length === 0);
  const w2 = room({ mods: { ammo: 3 } });
  let shots = 0, dry = 0;
  for (let i = 0; i < 120; i++) { step(w2, fire); shots += w2.events.filter((e) => e.type === 'shot' && !e.round).length; dry += w2.events.filter((e) => e.type === 'dry').length; }
  check('ammo: three shots and no more', shots === 3 && w2.gun.ammo === 0 && dry === 1, `${shots} ${dry}`);
  const w3 = room({ mods: { dash: 'cut' } });
  check('a room can ask for the CUT dash', w3.dashMode === 'cut');
}
// ── ORDER: only the lit body can be hurt ──
{
  const w = room({ goal: { type: 'order' }, spawns: [{ t: 0, type: 'GLOBBO', px: 6, pz: 0, order: 2 }, { t: 0, type: 'GLOBBO', px: 6, pz: 4, order: 1 }] });
  for (let i = 0; i < 40; i++) step(w, IDLE);
  const [a, b] = [w.gels.find((g) => g.order === 2), w.gels.find((g) => g.order === 1)];
  check('order: the lowest number is lit, the rest locked', a?.locked && b && !b.locked);
  const hp = a.hp;
  api.heroBullet(w, a.x - 1.2, a.z, 0);
  let blocked = false;
  for (let i = 0; i < 10; i++) { step(w, IDLE); if (w.events.some((e) => e.type === 'block' && e.by === 'locked')) blocked = true; }
  check('order: a shot at a locked body is spent and does nothing', blocked && a.hp === hp, `${blocked} ${a.hp}/${hp}`);
  api.kill(w, b); step(w, IDLE);
  check('order: the next one lights when the lit one goes', !a.locked);
}
// ── HOLD: stand in the ring ──
{
  const w = room({ goal: { type: 'hold', need: 1, zone: { x: 0, z: 0, r: 3 } } });
  const e = run(w, IDLE, 3);
  check('hold: standing in the ring fills it and ends the room', e?.outcome === 'clear' && Math.abs(e.time - 1) < 0.1, JSON.stringify(e));
  const w2 = room({ goal: { type: 'hold', need: 1, zone: { x: 10, z: 0, r: 2, orbit: { r: 2, period: 4 } } } });
  const z0 = { ...w2.ch.zone };
  for (let i = 0; i < 60; i++) step(w2, IDLE);
  check('hold: away from it nothing fills; an orbiting ring moves', w2.ch.zone.fill === 0 && Math.hypot(w2.ch.zone.x - z0.x, w2.ch.zone.z - z0.z) > 1);
}
// ── PROTECT: the heart ──
{
  const w = room({ goal: { type: 'protect', heart: { x: 1, z: 0, r: 1.4, hp: 3 } }, spawns: [{ t: 0, type: 'GLOBBO', px: 6, pz: 0 }] });   // it chases you, and you stand by the heart
  const hurt = [];
  const e = run(w, IDLE, 10, (w) => { for (const x of w.events) if (x.type === 'heart') hurt.push(x.hp); });
  check('protect: a body on the heart bites it, and a dead heart ends the room in an F', hurt.length === 3 && e?.outcome === 'dead' && e.grade === 'F', `${hurt} ${JSON.stringify(e)}`);
  const w2 = room({ duration: 1, goal: { type: 'protect', heart: { x: -6, z: 0, hp: 4 } } });
  const e2 = run(w2);
  check('protect (v51): a whole heart at the end pays TUNING.campaign.points.heart', e2?.outcome === 'clear' && e2.score === T.campaign.points.heart, JSON.stringify(e2));
  // v117: a gel's bullet that reaches the heart lands; corpse fire (aimed at you, v103) passes through it
  const w3 = room({ goal: { type: 'protect', heart: { x: 0, z: 0, r: 1.4, hp: 5 } } });
  w3.hero.x = w3.hero.px = 0; w3.hero.z = w3.hero.pz = 7;
  const shot = fire.emit(w3, -5, 0, 0, { src: 'globbo' }), bite = fire.emit(w3, -5, 0.6, 0, { src: 'globbo', revenge: true });
  let past = -Infinity;
  run(w3, IDLE, 2, () => { if (!bite.dead) past = Math.max(past, bite.x); });
  check('protect (v117): a gel\'s bullet on the heart lands, corpse fire passes through it', w3.ch.heart.hp === 4 && shot.dead && past > 2, JSON.stringify({ hp: w3.ch.heart.hp, shot: shot.dead, past }));
}
// ── HUNT, COMBO, BOSS ──
{
  const w = room({ goal: { type: 'hunt', kind: 'CLOAKER' }, spawns: [{ t: 0, type: 'GLOBBO', px: 6, pz: 0 }, { t: 0, type: 'CLOAKER', px: -6, pz: 0 }] });
  const e = run(w, IDLE, 3, (w, i) => { if (i === 30) killAll(w, (g) => g.kind === 'globbo'); if (i === 60) killAll(w, (g) => g.kind === 'cloaker'); });
  check('hunt: a decoy does not count; the quarry does', e?.outcome === 'clear' && e.time > 0.9, JSON.stringify(e));
  const w2 = room({ goal: { type: 'combo', streak: 3 }, spawns: [0, 1, 2, 3].map((i) => ({ t: 0, type: 'GLOBBO', px: 8, pz: -6 + i * 4 })) });
  const e2 = run(w2, IDLE, 3, (w, i) => { if (i === 20) { const gs = w.gels.filter((g) => g.alive); api.kill(w, gs[0]); api.kill(w, gs[1]); } if (i === 40) api.kill(w, w.gels.find((g) => g.alive)); });
  check('combo: reaching the streak ends it', e2?.outcome === 'clear' && e2.time > 0.6, JSON.stringify(e2));
  const w3 = room({ goal: { type: 'boss' }, spawns: [{ t: 0, type: 'GLOBBO', px: 8, pz: 0, boss: true }, { t: 0, type: 'GLOBBO', px: -8, pz: 0 }] });
  const e3 = run(w3, IDLE, 3, (w, i) => { if (i === 30) killAll(w, (g) => g.isBoss); });
  check('boss: the boss down ends it, its adds or not', e3?.outcome === 'clear' && e3.time < 0.7, JSON.stringify(e3));
}
// ── COLLECT ──
{
  const w = room({ goal: { type: 'collect', orbs: [{ t: 0.5, x: 0, z: 0 }, { t: 1, x: 0.3, z: 0 }] } });
  const e = run(w, IDLE, 3);
  check('collect: an orb under you is taken when it comes out; all of them clears', e?.outcome === 'clear' && Math.abs(e.time - 1) < 0.1, JSON.stringify(e));
}
// ── FLAWLESS as a mod ──
{
  const w = room({ mortal: true, mods: { flawless: true }, spawns: [{ t: 0, type: 'GLOBBO', px: 0.5, pz: 0 }] });
  const e = run(w, IDLE, 5);
  check('flawless: the first hit ends the room, F', e?.outcome === 'dead' && e.grade === 'F', JSON.stringify(e));
}
// ── ESCALATE ──
{
  const w = room({ mods: { escalate: { every: 1, speed: 0.5 } }, spawns: [{ t: 0, type: 'GLOBBO', px: 8, pz: 0 }, { t: 1.5, type: 'GLOBBO', px: -8, pz: 0 }] });
  for (let i = 0; i < 1.7 / dt; i++) step(w, IDLE);
  const [a, b] = w.gels, a1 = a.speedMult, b1 = b.speedMult;
  for (let i = 0; i < 0.5 / dt; i++) step(w, IDLE);
  check('escalate: what arrives arrives at the pace so far', Math.abs(a1 - 1.5) < 1e-6 && Math.abs(b1 - 1.5) < 1e-6, `${a1} ${b1}`);
  check('escalate: and everything standing speeds up at the next step', Math.abs(a.speedMult - 2) < 1e-6 && Math.abs(b.speedMult - 2) < 1e-6, `${a.speedMult} ${b.speedMult}`);
}
// ── GAUNTLET: the rule changes on the room's clock ──
{
  const w = room({ duration: 4, goal: { type: 'gauntlet', stages: [{ at: 0, rule: null }, { at: 1, rule: 'current' }, { at: 2, rule: 'slip' }, { at: 3, rule: 'dark' }] } });
  const seen = [];
  run(w, IDLE, 5, (w) => { for (const e of w.events) if (e.type === 'ruleTurn') seen.push(e.kind); });
  check('gauntlet: the rule turns at each stage', seen.join() === 'current,slip,dark', seen.join());
  const w2 = room({ rule: 'current' });
  check('a room may carry its own rule over its world\'s', w2.rule?.kind === 'current');
}
// ── MOVING FLOORS ──
{
  const orbit = { combine: 'intersect', shapes: [{ kind: 'circle', c: [0, 0], r: 9, orbit: { r: 3, period: 4 } }, { kind: 'circle', c: [0, 0], r: 9, orbit: { r: 3, period: 4, phase: Math.PI } }] };
  const L = { arena: orbit, duration: 8 };
  const s0 = levelShape(L, false, 0), s1 = levelShape(L, false, 1);
  check('orbit: the region at a later time is another shape', s0.sdf(0, 6) !== s1.sdf(0, 6));
  const env = levelEnvelope(L);
  check('the walls hold the room at every moment', env.hx >= 12 - 1e-6 && env.hz >= 12 - 1e-6, JSON.stringify(env));
  const shrink = { combine: 'union', shapes: [{ kind: 'rect', hx: 14, hz: 9, pulse: { from: 1, to: 0.4, period: 4, mode: 'shrink', steps: 2 } }] };
  const w = room({ arena: shrink, duration: 6 });
  w.hero.x = 13; w.hero.z = 8;
  for (let i = 0; i < 4.5 / dt; i++) step(w, IDLE);
  check('shrink: the floor closes in and carries you in with it', Math.abs(w.hero.x) <= 14 * 0.4 && Math.abs(w.hero.z) <= 9 * 0.4, `${w.hero.x.toFixed(2)}, ${w.hero.z.toFixed(2)}`);
  check('shrink: in steps, not a slide', Math.abs(levelShape({ arena: shrink }, false, 1.9).halfX - 14) < 1e-9 && Math.abs(levelShape({ arena: shrink }, false, 2.1).halfX - 14 * 0.7) < 1e-9);
  const a = room({ arena: orbit, duration: 8, spawns: [{ t: 0, type: 'YELA_CUBE', px: 2, pz: 2 }] }), b = room({ arena: orbit, duration: 8, spawns: [{ t: 0, type: 'YELA_CUBE', px: 2, pz: 2 }] });
  for (let i = 0; i < 300; i++) { step(a, { ...IDLE, mx: 1 }); step(b, { ...IDLE, mx: 1 }); }
  check('a moving room replays from its seed', a.hero.x === b.hero.x && a.gels[0]?.x === b.gels[0]?.x);
}
// ── ON COURSE, and why an F ──
{
  // v51: the grade a room's score stands at, and the next line up with the points still to find
  const w = room({ duration: 5, tiers: { S: 400, A: 300, B: 200, C: 100 }, spawns: [{ t: 0, type: 'GLOBBO', px: 8, pz: 0 }] });
  step(w, IDLE);
  const a = onCourse(w); w.score = 250; const b = onCourse(w); w.score = 450; const c = onCourse(w);
  check('on course (v157): D with C 100 to find, then B with A 50 to find, then S', a.grade === 'D' && a.next === 'C' && a.need === 100 && b.grade === 'B' && b.next === 'A' && b.need === 50 && c.grade === 'S' && c.next == null, JSON.stringify([a, b, c]));
  w.score = 50; w.pot = 60;
  check('on course: BANK\'s pot counts toward the line', onCourse(w).grade === 'C');
  const e1 = run(room({ duration: 1, goal: { type: 'quota', kills: 3 } }));
  check('why: a clock that ran out says so', e1?.why === 'clock', JSON.stringify(e1));
  const e2 = run(room({ mortal: true, mods: { flawless: true }, spawns: [{ t: 0, type: 'GLOBBO', px: 0.5, pz: 0 }] }), IDLE, 5);
  check('why: a hit in a no-hits room says so', e2?.why === 'hit', JSON.stringify(e2));
}
// ── GRADES from tiers ──
{
  const room0 = { goal: 'survive' }, L = { duration: 30, spawns: [{ t: 0, type: 'GLOBBO' }], goal: { type: 'clear' }, tiers: { S: 1000, A: 700, B: 400, C: 200 } };
  const g = (score) => grade(room0, L, { outcome: 'clear', kills: 1, hits: 0, time: 9, score });
  check('score lines (v157): at S is S, then A, B, C, and through under C a D', g(1000) === 'S' && g(800) === 'A' && g(400) === 'B' && g(250) === 'C' && g(199) === 'D');
  check('anything but a clear is F', grade(room0, L, { outcome: 'fail', kills: 1, time: 5, score: 5000 }) === 'F');
}

// ── ESCORT (v46): the heart walks its path; it ends when it gets there ──
{
  const level = { duration: 20, goal: { type: 'escort', heart: { x: -6, z: 0, r: 1.2, hp: 6 }, path: [[0, 0], [6, 0]], speed: 3 } };
  const w = room(level);
  let legs = 0, mid = null;
  const e = run(w, IDLE, 20, (w, i) => { legs += w.events.filter((x) => x.type === 'chStep' && x.what === 'leg').length; if (i === 60) mid = w.ch.heart.x; });
  check('escort: the heart walks its path at its speed, leg by leg', legs === 2 && Math.abs(mid - (-3)) < 0.1, JSON.stringify({ legs, mid }));
  check('escort: it ends when the heart gets there, a clear paid for what it kept', e?.outcome === 'clear' && Math.abs(e.time - 4) < 0.1 && e.score >= T.campaign.points.heart, JSON.stringify(e));
  // a body on the walking heart bites it, and the room is lost with it
  const w2 = room({ ...level, goal: { ...level.goal, heart: { x: -6, z: 0, r: 1.2, hp: 2 }, speed: 0.5 }, spawns: [{ t: 0, type: 'GLOBBO', px: -6, pz: 0, speedMult: 0 }] });
  const e2 = run(w2, IDLE, 20);
  check('escort: a body in its way bites it; the heart lost is an F', e2?.outcome === 'dead' && e2.why === 'heart' && e2.grade === 'F', JSON.stringify(e2));
  // the clock before the end of the path is a fail
  const w3 = room({ ...level, duration: 3, goal: { ...level.goal, speed: 1 } });
  const e3 = run(w3, IDLE, 5);
  check('escort: the clock out before it arrives is an F', e3?.outcome === 'fail' && e3.why === 'clock', JSON.stringify(e3));
}

// ── HILLS (v46): the rings in turn; a full one gives way to the next ──
{
  const zones = [{ x: 0, z: 0, r: 2 }, { x: 6, z: 0, r: 2 }];
  const w = room({ duration: 20, goal: { type: 'hills', zones, need: 1 } });
  w.hero.x = 0; w.hero.z = 0;
  let hills = [];
  const e = run(w, (w) => ({ ...IDLE, mx: w.ch.zone ? Math.sign(w.ch.zone.x - w.hero.x) * (Math.abs(w.ch.zone.x - w.hero.x) > 0.3 ? 1 : 0) : 0 }), 20,
    (w) => { for (const x of w.events) if (x.type === 'chStep' && x.what === 'hill') hills.push(x.n); });
  check('hills: the first ring fills, the next comes up, and the last one ends the room', hills.join() === '1,2' && e?.outcome === 'clear', JSON.stringify({ hills, e }));
  check('hills: graded on time', e && e.time > 2 && e.time < 6, JSON.stringify(e));
  // drain: out of the ring it empties
  const w2 = room({ duration: 6, goal: { type: 'hills', zones, need: 3, drain: 1 } });
  w2.hero.x = 0; w2.hero.z = 0;
  for (let i = 0; i < 1 / dt; i++) step(w2, IDLE);
  const full = w2.ch.zone.fill;
  w2.hero.x = 10;
  for (let i = 0; i < 0.5 / dt; i++) step(w2, IDLE);
  check('hills: outside the ring it drains at `drain` a second', Math.abs(full - 1) < 0.05 && Math.abs(w2.ch.zone.fill - 0.5) < 0.05, JSON.stringify({ full, now: w2.ch.zone.fill }));
}

// ── COLLECT with a life (v46): an orb not taken in time goes out; too many out is a fail ──
{
  const orbs = [{ t: 0, x: 0, z: 0 }, { t: 0, x: 10, z: 6 }, { t: 0, x: -10, z: -6 }];
  const w = room({ duration: 20, goal: { type: 'collect', orbs, life: 2, need: 2 } });
  w.hero.x = 0; w.hero.z = 0;
  const e = run(w, IDLE, 20);
  check('collect: an orb not taken in its life goes out, and once too few are left the room fails', w.ch.lost === 2 && e?.outcome === 'fail' && e.why === 'orbs' && Math.abs(e.time - 2) < 0.1, JSON.stringify({ lost: w.ch.lost, e }));
  const w2 = room({ duration: 20, goal: { type: 'collect', orbs: [{ t: 0, x: 0, z: 0 }, { t: 0, x: 3, z: 0 }, { t: 0, x: -10, z: -6 }], life: 3, need: 2 } });
  w2.hero.x = 0; w2.hero.z = 0;
  const e2 = run(w2, (w) => ({ ...IDLE, mx: 1 }), 20);
  check('collect: `need` of them taken is the clear, the rest may go out', e2?.outcome === 'clear' && w2.ch.n === 2, JSON.stringify({ n: w2.ch.n, e2 }));
}

// ── v201: a WEAPON of the room's own: from the first step, through a hit, whatever is picked up ──
{
  const w = room({ duration: 5, mortal: true, goal: { type: 'survive' }, mods: { weapon: { fam: 'spread', level: 2 } } });
  check('weapon: in hand from the start', w.hero.weapon?.fam === 'spread' && w.hero.weapon.level === 2);
  step(w, { ...IDLE, aim: true, fire: true });
  check('weapon: and it is what fires', w.events.some((e) => e.type === 'shot' && e.fam === 'spread'));
  api.hurt(w, 'test');
  check('weapon: a hit does not take it, nor its level', w.hits === 1 && w.hero.weapon.fam === 'spread' && w.hero.weapon.level === 2, JSON.stringify(w.hero.weapon));
  equipWeapon(w, 'laser');
  check('weapon: and a pod does not change it', w.hero.weapon.fam === 'spread' && w.hero.weapon.level === 2);
  const v = room({ duration: 5, goal: { type: 'survive' } });
  check('weapon: a room that names none starts with the bare gun', v.hero.weapon == null);
}

// ── v202 DEMOLISH: a nest stands still, pours on its beat, stops when broken, and the last one ends the room ──
{
  const nests = [{ x: -8, z: 0, hp: 6, wake: 0, pours: ['yela', 'globbo'], every: 2, n: 2, lot: 5 }, { x: 8, z: 0, hp: 4, wake: 5, pours: ['yela'], every: 2 }];
  for (const turn of [false, true]) {
    const L = { format: 2, id: 't', name: 'T', arena: BOX, duration: 30, goal: { type: 'demolish' }, nests, spawns: [] }, tag = turn ? ' (upright)' : '';
    const w = createWorld({ seed: 3, mode: 'campaign', room: { id: 't', world: 0, level: L, turn } }); w.hero.invinc = 1e9;
    const poured = [];
    for (let i = 0; i < 4.8 / dt; i++) { step(w, IDLE); if (w.events.some((e) => e.type === 'nestPour')) poured.push(w.ch.t); }
    const [a, b] = w.ch.nests;
    check(`demolish${tag}: it stands where the room put it, and never moves`, a.body.x === (turn ? 0 : -8) && a.body.z === (turn ? -8 : 0));
    check(`demolish${tag}: awake it pours on its beat, first after its swell`, poured.length === 3 && Math.abs(poured[0] - 0.5) < 0.06 && Math.abs(poured[1] - 2.5) < 0.06, poured.map((x) => x.toFixed(2)).join());
    check(`demolish${tag}: it is empty after its lot`, a.out === 5, String(a.out));
    check(`demolish${tag}: asleep it pours nothing, and can be hurt`, b.out === 0 && !b.awake && !b.body.shield);
    api.kill(w, b.body, 'hero'); step(w, IDLE);
    check(`demolish${tag}: one broken counts, and the room goes on`, w.ch.n === 1 && !w.over);
    api.kill(w, a.body, 'hero'); step(w, IDLE);
    check(`demolish${tag}: the last one is the clear, whatever still walks`, w.roomResult?.outcome === 'clear' || w.events.some((e) => e.type === 'roomEnd' && e.outcome === 'clear'), JSON.stringify(w.roomResult ?? null));
  }
  // a shutter: shut, neither a shot nor a dash gets in; open, they do
  const w = room({ duration: 30, goal: { type: 'demolish' }, nests: [{ x: 4, z: 0, hp: 30, wake: 0, pours: ['yela'], every: 50, door: { open: 1, shut: 1, first: 1, jam: true } }] });
  const g = () => w.ch.nests[0].body, shoot = { ...IDLE, aim: true, fire: true };
  for (let i = 0; i < 0.9 / dt; i++) step(w, shoot);
  check('demolish: shut, shots clink off', g().hp === 30 && g().shield === true, String(g().hp));
  for (let i = 0; i < 1 / dt; i++) step(w, shoot);
  const open = g().hp; check('demolish: open, they go in', open < 30, String(open));
  g().hp = 14; for (let i = 0; i < 3 / dt; i++) { step(w, IDLE); if (g().shield) break; }
  check('demolish: at half its health the shutter sticks open', !g().shield);
  const w2 = room({ duration: 2, goal: { type: 'demolish' }, nests: [{ x: 8, z: 0, hp: 99, wake: 0, pours: ['yela'], every: 50 }] });
  check('demolish: the clock running out is the fail', run(w2, IDLE, 4)?.outcome === 'fail');
}

// ── v202 LURE: only what the floor takes counts ──
{
  const w = room({ duration: 20, goal: { type: 'lure', need: 2 }, floor: [{ kind: 'drain', x: 6, z: 0, r: 2 }] });
  w.hero.x = -8; w.hero.z = 0;
  const shot = api.spawn(w, 'yela', -2, 6, {}); api.kill(w, shot, 'hero'); step(w, IDLE);
  check('lure: a body you shot does not count', w.ch.n === 0);
  api.spawn(w, 'yela', 6.4, 0, {}); step(w, IDLE); step(w, IDLE);
  check('lure: one in the drain does', w.ch.n === 1);
  fire.emit(w, 6, 0, 0, {}); step(w, IDLE); check('lure: and it swallows bullets', !w.bullets.some((b) => !b.dead));
  w.hero.x = 6; w.hero.z = 0; for (let i = 0; i < 0.5 / dt; i++) step(w, IDLE);
  const d = Math.hypot(w.hero.x - 6, w.hero.z); check('lure: you cannot stand in it, and it never hurts you', d > 1.2 && w.hits === 0, `${d.toFixed(2)} ${w.hits}`);
  api.spawn(w, 'yela', 6, 0.3, {}); let e = null; for (let i = 0; i < 1 / dt && !e; i++) { step(w, IDLE); e = w.events.find((x) => x.type === 'roomEnd'); }
  check('lure: enough of them is the clear', e?.outcome === 'clear', JSON.stringify(e));
  // the grate: a warning, then steam that takes them and hurts you
  const v = room({ duration: 20, mortal: true, goal: { type: 'lure', need: 9 }, floor: [{ kind: 'vent', x: 0, z: 0, r: 2.5, beats: [2, 6] }] }), V = T.campaign.floorTraps.vent;
  v.hero.x = 0; v.hero.z = 0; let warned = 0; const b = api.spawn(v, 'yela', 2, 0, {}); b.anchored = true;
  for (let i = 0; i < 1.95 / dt; i++) { step(v, IDLE); b.x = 2; b.z = 0; v.hero.mercy = 0.5; if (v.ch.traps[0].phase === 'warn') warned += dt; }
  check('lure: a grate warns before it blows', Math.abs(warned - (V.warn - 0.05)) < 0.05 && v.ch.n === 0, warned.toFixed(2));
  v.hero.mercy = 0; v.hero.invinc = 0; for (let i = 0; i < 0.3 / dt; i++) step(v, IDLE);
  check('lure: then it takes what stands on it, and hurts you', v.ch.n === 1 && v.hits === 1, `${v.ch.n} ${v.hits}`);
}

// ── v204 CARRY: strays follow, fall off and come home; a block goes where it is leaned ──
{
  const K = T.campaign.carry, far = { x: 12, z: 8 };
  for (const turn of [false, true]) {
    const tag = turn ? ' (upright)' : '', L = { format: 2, id: 't', name: 'T', arena: BOX, duration: 60, goal: { type: 'carry', what: 'stray', need: 2 }, loads: [{ x: 4, z: 0 }, { x: 6, z: 0 }, { x: -9, z: 0, t: 30 }], pads: [{ x: -4, z: 0, r: 2 }], spawns: [] };
    const w = createWorld({ seed: 3, mode: 'campaign', room: { id: 't', world: 0, level: L, turn } }), Y = w.ch.carry, at = (x, z) => { w.hero.x = turn ? z : x; w.hero.z = turn ? x : z; };
    w.hero.invinc = 1e9; at(0, 0); step(w, IDLE); check(`carry${tag}: lying where the room put it`, Y.loads[0].x === (turn ? 0 : 4) && Y.loads[0].z === (turn ? 4 : 0) && w.ch.of === 2);
    at(4, 0); step(w, IDLE); at(6, 0); step(w, IDLE); check(`carry${tag}: touched, it follows`, Y.tail.length === 2);
    at(-9, 0); step(w, IDLE); check(`carry${tag}: one not out yet cannot be taken`, Y.loads[2].state === 'lost' && !Y.loads[2].seen);
    for (let i = 0; i < 1 / dt; i++) { at(0, 5); step(w, IDLE); }
    check(`carry${tag}: the tail keeps its distance and stays close`, Y.tail.every((q) => Math.hypot(q.x - w.hero.x, q.z - w.hero.z) < 2 * K.stray.gap + 1), Y.tail.map((q) => Math.hypot(q.x - w.hero.x, q.z - w.hero.z).toFixed(2)).join());
    const last = Y.tail[1]; const b = api.spawn(w, 'yela', last.x, last.z, {}); step(w, IDLE); step(w, IDLE);
    check(`carry${tag}: a body on the tail knocks the last one off, and only that one`, Y.tail.length === 1 && last.state === 'lost');
    api.kill(w, b, 'hero'); let e = null;
    for (let i = 0; i < 0.5 / dt; i++) { at(-4, 0); step(w, IDLE); }
    check(`carry${tag}: home, it counts once`, w.ch.n === 1 && Y.tail.length === 0);
    for (let i = 0; i < 1 / dt; i++) { at(0, 6); step(w, IDLE); }
    at(turn ? last.z : last.x, turn ? last.x : last.z); step(w, IDLE); check(`carry${tag}: one dropped can be taken again`, last.state === 'tail');
    for (let i = 0; i < 1 / dt && !e; i++) { at(-4, 0); step(w, IDLE); e = w.events.find((x) => x.type === 'roomEnd'); }
    check(`carry${tag}: enough home is the clear`, e?.outcome === 'clear', JSON.stringify(e));
  }
  const w = room({ duration: 60, goal: { type: 'carry', what: 'block' }, loads: [{ x: 0, z: 0 }], pads: [{ x: 6, z: 0, r: 2 }, { x: -20, z: 0, r: 0.1 }] }), Y = w.ch.carry, q = Y.loads[0];
  w.hero.x = -K.block.r - 0.3; w.hero.z = 0; const push = { ...IDLE, mx: 1 };
  for (let i = 0; i < 0.6 / dt; i++) step(w, push);
  check('carry: leaned on, the block goes, and you never walk into it', q.x > 0.5 && Math.hypot(q.x - w.hero.x, q.z - w.hero.z) > K.block.r + T.hero.radius - 0.2, `${q.x.toFixed(2)} ${w.hero.x.toFixed(2)}`);
  const g = api.spawn(w, 'yela', q.x + q.r + 0.6, 0, {}); for (let i = 0; i < 0.5 / dt; i++) step(w, push); check('carry: what it meets at speed is flattened', !g.alive);
  for (let i = 0; i < 6 / dt && w.ch.n < 1; i++) step(w, push); check('carry: through the lit pad, the next one lights', w.ch.n === 1 && Y.pad === 1);
  for (let i = 0; i < 5 / dt; i++) step(w, push); w.hero.x = 0; w.hero.z = 9; for (let i = 0; i < 3 / dt; i++) { w.hero.x = 0; w.hero.z = 9; step(w, IDLE); }
  check('carry: pushed to a wall, it comes back off it far enough to get behind', Math.abs(q.x) < w.hx - q.r - 2 * T.hero.radius, `${q.x.toFixed(2)} of ${w.hx}`);
}

// ── v205 the CHEESE WIRE: as wide as it is drawn, through everything it can cut, once each; a plate stops it ──
{
  const fire = { ...IDLE, aim: true, fire: true, ax: 1, az: 0 }, W = T.hero.weapons.wire.l1;
  const set = (rows) => { const w = room({ duration: 60, goal: { type: 'clear' }, mods: { weapon: { fam: 'wire', level: 1 } } }); w.hero.invinc = 1e9; w.hero.x = -6; w.hero.z = 0; const gs = rows.map(([k, x, z]) => { const g = api.spawn(w, k, x, z, {}); g.state = 'active'; g.hp = g.maxHp = 5; return g; }); return { w, gs }; };
  const cut = ({ w, gs }) => { const seen = { hit: [], row: 0, shots: 0 }; for (let i = 0; i < 0.7 / dt; i++) { step(w, i ? IDLE : fire); w.hero.x = -6; w.hero.z = 0; for (const g of gs) if (g.alive) { g.x = g.px = g.x0 ??= g.x; g.z = g.pz = g.z0 ??= g.z; } for (const e of w.events) { if (e.type === 'hit') seen.hit.push(e.id); if (e.type === 'row') { seen.row++; seen.pay = e.pay; } } } return seen; };
  const A = set([['yela', 2, -W.wide], ['yela', 2, 0], ['yela', 2, W.wide], ['yela', 2, W.wide + 2.2]]), a = cut(A);
  check('wire: one throw cuts the whole row, each once, and not what is past its end', a.hit.length === 3 && new Set(a.hit).size === 3 && A.gs[3].alive && A.gs.slice(0, 3).every((g) => !g.alive), JSON.stringify([a.hit.length, A.gs.map((g) => g.alive)]));
  check('wire: the third body of one throw pays as a row', a.row === 1 && a.pay >= T.campaign.points.row, String([a.row, a.pay]));
  check('wire: no pod ever drops it', !T.pickups.pods.includes('wire'));
}

// ── v204: TOROs shut until they crash; without the room's switch they are the arcade's ──
{
  const w = room({ duration: 60, goal: { type: 'hunt', kind: 'TORO', kills: 2 }, mods: { crash: true } }); w.hero.invinc = 1e9; w.hero.x = 0; w.hero.z = 9;
  const a = api.spawn(w, 'toro', -6, 0, {}), b = api.spawn(w, 'toro', 4, 0, {}); for (let i = 0; i < 40; i++) step(w, IDLE);
  check('crash: a TORO is shut', a.closed && a.shield && b.closed);
  Object.assign(a.s, { state: 'dashing', dirX: 1, dirZ: 0, speed: 22 }); a.z = b.z = 0; let hit = null; for (let i = 0; i < 1 / dt && !hit; i++) { step(w, IDLE); hit = w.events.find((e) => e.type === 'toroCrash'); }
  check('crash: a charge that meets another opens both', !!hit && !a.closed && !b.closed && !a.shield);
  for (let i = 0; i < (T.campaign.crash.open + 0.2) / dt; i++) { step(w, IDLE); w.hero.x = 0; w.hero.z = 9; } check('crash: they shut again', a.closed && b.closed);
  const v = room({ duration: 60, goal: { type: 'hunt', kind: 'TORO', kills: 2 } }), c = api.spawn(v, 'toro', -6, 0, {}); for (let i = 0; i < 40; i++) step(v, IDLE);
  check('crash: without the switch a TORO is as it always was', !c.closed && !c.shield);
}

// ── v203: a hunt for several kinds, and a LURE only a gate's beam counts for ──
{
  const w = room({ duration: 20, goal: { type: 'hunt', kinds: ['SPITTOR', 'fanner'] }, spawns: [{ t: 0, type: 'SPITTOR', px: 8, pz: 0 }, { t: 0, type: 'FANNER', px: -8, pz: 0 }, { t: 0, type: 'YELA_CUBE', px: 0, pz: 6 }] });
  check('hunt: several kinds, all of them asked for', w.ch.of === 2, String(w.ch.of));
  const y = api.spawn(w, 'yela', 0, 6, {}); api.kill(w, y, 'hero'); step(w, IDLE); check('hunt: a kind it did not name does not count', w.ch.n === 0);
  for (const k of ['spittor', 'fanner']) { const g = api.spawn(w, k, 5, 5, {}); api.kill(w, g, 'hero'); }
  check('hunt: each kind it named does', w.ch.n === 2, String(w.ch.n));
  const v = room({ duration: 20, goal: { type: 'lure', by: 'gates', need: 2 }, mods: { noGun: true }, gates: [{ t: 0, x: 5, z: 0, angle: 0 }] });
  v.hero.x = -9; step(v, IDLE); step(v, IDLE);
  const s = api.spawn(v, 'globbo', 0, 6, {}); api.kill(v, s, 'hero'); check('lure by gates: any other kill does not count', v.ch.n === 0);
  const b = api.spawn(v, 'globbo', 5, 0, {}); b.hp = 0.01; for (let i = 0; i < 1.5 / dt && v.ch.n < 1; i++) { if (b.alive) { b.x = 5; b.z = 0; } step(v, IDLE); }
  check('lure by gates: a body in the beam does', v.ch.n === 1, `${v.ch.n} ${b.alive}`);
}

// ── v201 THE TIDE: the walls creep in, a kill pushes them back, and they stop at `min` ──
for (const turn of [false, true]) {
  const L = { format: 2, id: 't', name: 'T', arena: { shapes: [{ kind: 'rect', hx: 16, hz: 9 }], tide: { in: 0.1, back: 0.05, min: 0.5 } }, duration: 20, goal: { type: 'survive' }, spawns: [] };
  const w = createWorld({ seed: 3, mode: 'campaign', room: { id: 't', world: 0, level: L, turn } }); w.hero.invinc = 1e9;
  const wide = () => w.region.shape.halfX, full = turn ? 9 : 16, tag = turn ? ' (upright)' : '';
  check(`tide${tag}: it starts whole`, Math.abs(wide() - full) < 1e-6);
  w.hero.x = turn ? 8 : 15; for (let i = 0; i < 2 / dt; i++) step(w, IDLE);
  check(`tide${tag}: two seconds in, a fifth of it is gone, and the hero with the wall`, Math.abs(wide() - full * 0.8) < 0.1 && w.hero.x < full * 0.8, `${wide()} ${w.hero.x}`);
  const small = (size) => { const g = api.spawn(w, 'yela', 0, 0, { hp: 1, size }); g.state = 'active'; const k = w.ch.tide.k; api.kill(w, g, 'hero'); for (let i = 0; i < 0.6 / dt; i++) step(w, IDLE); return w.ch.tide.k - k; };
  const one = small(), big = small(4);
  check(`tide${tag}: a kill pushes the walls back, and a big body further`, one > -0.06 && big > one + 0.1, `${one.toFixed(3)} then ${big.toFixed(3)}`);
  for (let i = 0; i < 12 / dt; i++) step(w, IDLE);
  check(`tide${tag}: it never closes past its least`, Math.abs(w.ch.tide.k - 0.5) < 1e-9 && Math.abs(wide() - full / 2) < 1e-6, String(w.ch.tide.k));
}

console.log(failed ? `\n✗ challenge: ${failed} failed, ${passed} passed` : `✔ challenge: ${passed} checks`);
process.exit(failed ? 1 : 0);
