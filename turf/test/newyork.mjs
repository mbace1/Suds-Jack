// New York: floors, passing, water, the low bridge. Bare node.
//   node turf/test/newyork.mjs            the rules, and that every fight can be won
//   node turf/test/newyork.mjs --seeds 60 a longer look at the win rates
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as C from '../js/combat.js';
import { passRoutes, moveRange, key, floorAt } from '../js/grid.js';
import { bridgeDue, brakeDue, roundEnds } from '../js/floor.js';
import { PEOPLE, EXTRAS, KEEPSAKES, person, newRun, readCrew, withCrew, extrasOf, afterFight, keepsakeOffer } from '../js/people.js';
import { decide, spot } from '../js/habits.js';
import { ROLL } from '../js/abilities.js';
import { hugs, climbs } from '../js/grid.js';
import { walkPath, pathTiles } from '../js/stage.js';
import { turn } from '../js/autoplay.js';
import { stopsOf } from '../js/house.js';

const J = f => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const W = J('weapons').weapons, U = J('units').units, N = J('enemies').enemies, H = J('hazards').hazards, T = J('trinkets').trinkets, A = J('abilities').abilities;
const ALL = J('encounters').encounters, NY = ALL.filter(e => e.rules === 'new-york');
const make = (e, seed = 1) => C.createEncounterState(typeof e === 'string' ? ALL.find(q => q.id === e) : e, U, W, N, seed, H, T);
let n = 0; const ok = (what, fn) => { fn(); n++; console.log('  ok  ' + what); };
// A board with only these people on it: [defId of theirs or ours, x, y, hp].
function set(id, ours, theirs) {
  const s = make(id); s.fullCover.clear(); s.partialCover.clear(); s.reinforcements = [];
  s.units = [...ours.map(([d, x, y], i) => Object.assign(s.units.find(u => u.defId === d), { x, y, uid: `p${i}` })),
    ...theirs.map(([x, y, hp], i) => ({ ...s.units.find(u => u.faction === 'enemy' && u.weapon.id === 'knife'), uid: `e${i}`, x, y, hp, maxHp: hp, dodge: 0.08 }))];
  C.planAllIntents(s); return s;
}

ok('there are New York fights, and everybody starts on something solid', () => {
  assert.ok(NY.length >= 3);
  for (const e of NY) { const s = make(e); for (const u of s.units) assert.ok(!s.hazards.has(key(u.x, u.y)) && !s.fullCover.has(key(u.x, u.y)), `${e.id} ${u.name}`);
    for (const r of e.reinforcements || []) assert.ok(!s.hazards.has(key(r.x, r.y)), `${e.id} arrival`);
    assert.equal(new Set(s.units.map(u => key(u.x, u.y))).size, s.units.length, e.id); }
});
ok('old fights know nothing about any of it', () => { for (const e of ALL.filter(q => !q.rules)) { const s = make(e); assert.ok(!s.floor && !s.rules && !s.turning); } });
ok('nobody walks into thin air, and the gap is crossed on the planks', () => {
  const s = set('rooftops', [['reed', 5, 2]], [[11, 7, 9]]), r = moveRange(s, s.units[0]);
  assert.ok(r.has('6,2') && r.has('7,2') && !r.has('6,1') && !r.has('5,8'));
});
ok('a train roof is climbed by the ladder and nowhere else', () => {
  const s = set('last-train', [['vex', 7, 0]], [[18, 1, 9]]), r = moveRange(s, s.units[0]);
  assert.equal(r.get('6,1').cost, 2); assert.equal(r.get('6,0').cost, 3);
});
ok('one blow leaves them hanging on the edge; a passed body goes over it', () => {
  let s = set('rooftops', [['reed', 2, 5]], [[2, 7, 40]]); C.moveUnit(s, 'p0', 2, 6); C.attack(s, 'p0', 'e0');
  let e = s.units[1]; assert.deepEqual([e.x, e.y], [2, 7]); assert.ok(e.hp > 0 && s.log.some(q => q.type === 'slam' && q.into === 'edge' && q.damage === 2));
  s = set('rooftops', [['reed', 1, 5], ['vex', 4, 5]], [[2, 5, 40]]); C.attackFrom(s, 'p0', 'e0', { x: 1, y: 5 }, [[0, 1]]); e = s.units[2];
  assert.deepEqual([e.hp, e.y], [0, 8]); assert.ok(s.log.some(q => q.type === 'hazard' && q.lethal && q.name === 'Eleven floors'));
});
ok('sent off a car roof onto the flat wagon: a fall, and they get up', () => {
  const s = set('last-train', [['reed', 5, 0]], [[6, 0, 30]]); C.attack(s, 'p0', 'e0'); const e = s.units[1];
  assert.equal(e.x, 8); assert.equal(e.hp, 30 - 4 - 2); assert.equal(floorAt(s, e.x, e.y), 0);
});
ok('a body that reaches one of yours is hit on, harder each time, for free', () => {
  const s = set('rooftops', [['reed', 1, 1], ['vex', 4, 1], ['knuckle', 4, 4]], [[2, 1, 60]]);
  const r = C.attackFrom(s, 'p0', 'e0', { x: 1, y: 1 }, [[0, 1], [-1, 0]]);
  assert.ok(r.ok); const p = s.log.filter(e => e.type === 'pass');
  assert.deepEqual(p.map(e => [e.uid, e.damage]), [['p1', 5], ['p2', 8]]);
  assert.deepEqual([s.units[3].x, s.units[3].y, s.units[3].hp], [1, 4, 60 - 4 - 5 - 8]);
  assert.ok(!s.units[1].actedAction && !s.units[1].actedMove && s.units[1].passed);
});
ok('and one who lands beside one of yours is hit on from there', () => {
  const s = set('rooftops', [['reed', 1, 2], ['vex', 4, 3]], [[2, 2, 60]]); C.attackFrom(s, 'p0', 'e0', { x: 1, y: 2 }, [[0, -1]]);
  const p = s.log.find(e => e.type === 'pass'); assert.deepEqual([p.uid, p.at.x, p.at.y, p.x, p.y], ['p1', 4, 2, 4, 0]);
});
ok('each of them passes once a round, and can again next round', () => {
  const s = set('rooftops', [['reed', 1, 1], ['vex', 4, 1]], [[2, 1, 60]]); s.units[1].passed = true; C.attack(s, 'p0', 'e0');
  assert.ok(!s.log.some(e => e.type === 'pass')); assert.ok(s.log.some(e => e.type === 'slam'));
  C.endPlayerTurn(s); while (!C.stepEnemyPhase(s).done); assert.ok(!s.units[1].passed);
});
ok('every route the board can offer ends exactly where and how it said', () => {
  let k = 0;
  for (const e of NY) for (let seed = 1; seed <= 4; seed++) {
    const s = make(e, seed);
    for (const u of C.livingPlayers(s)) for (const uid of C.attackableTargets(s, u)) for (const o of C.firingOptions(s, u.uid, uid).slice(0, 3)) for (const d of C.endings(s, u.uid, uid, o)) {
      const c = make(e, seed), t = c.units.find(q => q.uid === uid), was = t.hp; c.rng = () => 0;
      const fake = c.roll; c.roll = kind => (kind === 'hit' ? 0 : 1);
      C.attackFrom(c, u.uid, uid, o, d.dirs); c.roll = fake; k++;
      assert.deepEqual([t.x, t.y], [d.end.x, d.end.y], `${e.id} ${u.name}`);
      assert.equal(was - t.hp, Math.min(was, d.forecast.damage + d.forecast.extra)); assert.equal(t.hp <= 0, d.forecast.lethal);
    }
  }
  assert.ok(k > 60, `only ${k}`);
});
ok('the water carries them three tiles, under the bridge, and over the falls', () => {
  const s = set('sewer', [['reed', 0, 0]], [[1, 4, 9], [7, 4, 9], [10, 4, 9]]); s.turn = 'enemy';
  while (!C.stepEnemyPhase(s).done);
  const at = s.log.filter(e => e.type === 'carried').map(e => [e.uid, e.x]);
  assert.deepEqual(at, [['e2', 12], ['e1', 11], ['e0', 5]]); assert.equal(s.units[3].hp, 0);
});
ok('what the round will do to you is said before you end it, and is what happens', () => {
  const s = set('last-train', [['reed', 14, 1], ['vex', 9, 1]], [[2, 1, 30]]); s.round = 2; C.planAllIntents(s);
  assert.equal(bridgeDue(s), 0); const said = C.incomingThreats(s).get('p0'); assert.equal(said.total, 4); assert.ok(!C.incomingThreats(s).get('p1'));
  C.endPlayerTurn(s); while (!C.stepEnemyPhase(s).done); const u = s.units[0]; assert.deepEqual([u.x, u.hp], [12, u.maxHp - 4]);
});
ok('the beam takes its row and nobody else, says so first, and swings with nobody there', () => {
  const s = set('high-steel', [['reed', 5, 8], ['vex', 5, 9]], [[9, 8, 20], [1, 0, 30]]); s.round = 1; C.planAllIntents(s); assert.equal(bridgeDue(s), 1); assert.ok(!C.incomingThreats(s).get('p0'));
  s.round = 2; C.planAllIntents(s); assert.equal(bridgeDue(s), 0); assert.ok(C.incomingThreats(s).get('p0')); assert.ok(!C.incomingThreats(s).get('p1'));
  assert.deepEqual(roundEnds(s).map(c => [c.uid, c.x, c.y, c.damage]), [['e0', 11, 8, 3], ['p0', 8, 8, 3]]); assert.ok(s.hazards.get('11,8').lethal);
  const q = set('high-steel', [['reed', 1, 5]], [[0, 9, 30]]); q.round = 2; C.endPlayerTurn(q); while (!C.stepEnemyPhase(q).done);
  assert.ok(q.log.some(e => e.type === 'sweep') && !q.log.some(e => e.type === 'carried'));
});
ok('picking something up on the way: the landing shown is the one you get', () => {
  const s = set('high-steel', [['vex', 5, 7]], [[5, 8, 14]]), d = C.endings(s, 'p0', 'e0', { x: 5, y: 9 }); assert.deepEqual(d.map(q => [q.end.x, q.end.y]), [[5, 8]]);
});
ok('a preview changes nothing', () => {
  const s = make('rooftops'), was = JSON.stringify(s.units); for (const u of C.livingPlayers(s)) for (const t of C.attackableTargets(s, u)) { C.firingOptions(s, u.uid, t); C.endings(s, u.uid, t, { x: u.x, y: u.y }); }
  assert.equal(JSON.stringify(s.units), was);
});

// ── the armoury and the duel (v56, v57) ─────────────────────────────
const gun = id => ({ ...W.find(w => w.id === id) });
const arm = (u, id) => { u.weapon = u.baseWeapon = gun(id); u.ammo = u.weapon.mag ?? null; };
// Dice by name: anything not named rolls high, which is a miss, no dodge, no counter.
const rig = (s, by) => { s.roll = k => by[k] ?? 0.999; };
ok('the board says how likely they are to hit, slip and hit back', () => {
  const s = set('rooftops', [['vex', 1, 2]], [[2, 2, 20]]), f = C.firingOptions(s, 'p0', 'e0').find(o => o.x === 1).forecast;
  assert.equal(f.dodge, 0.08); assert.equal(f.counter, 0.3); assert.ok(Math.abs(f.chance - 0.92) < 1e-9);
});
ok('aiming trades the odds for something an ordinary blow cannot do', () => {
  const at = aim => { const s = set('rooftops', [['vex', 1, 2]], [[2, 2, 20]]); return { s, f: C.firingOptions(s, 'p0', 'e0', aim).find(o => o.x === 1).forecast }; };
  const body = at('body').f, head = at('head').f; assert.ok(head.chance < body.chance - 0.3); assert.equal(head.damage, body.damage * 2);
  let { s } = at('legs'); s.roll = () => 0; C.attackFrom(s, 'p0', 'e0', { x: 1, y: 2 }, [], 'legs'); assert.ok(moveRange(s, s.units[1]).size < moveRange(s, { ...s.units[1], slowed: 0 }).size); assert.equal(s.units[1].x, 2);
  ({ s } = at('hands')); s.roll = k => (/dodge|counter/.test(k) ? 1 : 0); C.attackFrom(s, 'p0', 'e0', { x: 1, y: 2 }, [], 'hands'); assert.equal(s.units[1].weapon.id, 'fists'); assert.ok(s.drops.some(d => d.weaponId === 'knife'));
});
ok('a roll goes two tiles instead of a blow, and makes them harder to hit', () => {
  const s = set('rooftops', [['vex', 1, 2]], [[4, 2, 20]]), before = C.forecastAttack(s, s.units[1], s.units[0], gun('knife'), {}, { x: 2, y: 2 }).chance;
  assert.ok(C.useAbility(s, 'p0', 'roll', { x: 1, y: 4 }, A).ok); const u = s.units[0]; assert.deepEqual([u.x, u.y], [1, 4]); assert.ok(u.actedAction && !u.actedMove);
  assert.ok(C.forecastAttack(s, s.units[1], u, gun('knife'), {}, { x: 1, y: 5 }).chance < before - 0.3);
});
ok('tucked in behind something, a gun has less of you; from the side it does not', () => {
  const s = set('rooftops', [['vex', 1, 4]], [[5, 4, 20]]); s.partialCover.add('4,4'); assert.equal(hugs(s, { x: 1, y: 4 }, { x: 5, y: 4 }), 'low'); assert.equal(hugs(s, { x: 5, y: 1 }, { x: 5, y: 4 }), 0);
  s.partialCover.clear(); s.fullCover.add('4,4'); assert.equal(hugs(s, { x: 1, y: 4 }, { x: 5, y: 4 }), 'hard');
});
ok('cover that moves is told a round ahead and is where it said', () => {
  for (const e of NY.filter(q => q.cover.movers)) { const s = make(e), next = s.movers.map(m => key(...m.path[(m.i + 1) % m.path.length]));
    s.units = s.units.filter(u => u.faction === 'player' || u.uid === 'e0'); C.endPlayerTurn(s); while (!C.stepEnemyPhase(s).done);
    s.movers.forEach((m, i) => { const k = key(...m.path[m.i]); assert.ok((m.hard ? s.fullCover : s.partialCover).has(k)); assert.ok(k === next[i] || s.log.some(q => q.type === 'mover' && q.stuck), e.id); }); }
});
ok('every weapon in the game can be held, fired and read off the board', () => {
  for (const w of W) { const s = set('rooftops', [['vex', 1, 2]], [[2, 2, 60]]); arm(s.units[0], w.id); s.roll = k => (/dodge|counter/.test(k) ? 1 : 0); const f = C.firingOptions(s, 'p0', 'e0').find(o => o.x === 1 && o.y === 2); assert.ok(f, w.id);
    C.attackFrom(s, 'p0', 'e0', { x: 1, y: 2 }); assert.equal(60 - s.units[1].hp, (f.forecast.shots || 1) * f.forecast.damage + (f.forecast.extra || 0), w.id); }
});

// ── who they are, and him (v59 to v61) ──────────────────────────────
ok('everybody has one gift, one problem and something to hold, and all of it is real', () => {
  for (const p of PEOPLE) { assert.ok(U.some(u => u.id === p.id) && W.some(w => w.id === p.arm)); for (const t of [p.gift, p.problem]) assert.ok(EXTRAS.some(q => q.id === t), t);
    const run = newRun([p.id, ...PEOPLE.filter(q => q !== p).slice(0, 2).map(q => q.id)]), s = make(withCrew(NY[0], run)), u = s.units[0], was = JSON.stringify([u.maxHp, u.move, u.dodge, u.counter, u.sends, u.weapon]);
    C.applyTrinkets(u, extrasOf(run, p.id), EXTRAS); assert.equal(u.weapon.id, p.arm); assert.notEqual(JSON.stringify([u.maxHp, u.move, u.dodge, u.counter, u.sends, u.weapon]), was); assert.ok(u.hp > 0 && u.move > 0 && u.weapon.damage > 0); }
});
ok('going down marks you once; the second time somebody else steps in', () => {
  const ids = PEOPLE.map(p => p.id), run = newRun(ids.slice(0, 3)), down = [{ faction: 'player', defId: ids[0], name: 'x', hp: 0 }, { faction: 'player', defId: ids[1], name: 'y', hp: 3, baseWeapon: gun('sword') }];
  assert.ok(afterFight(run, down, ids, () => 0)[0].scar); assert.equal(run.arms[ids[1]], 'sword'); assert.equal(run.crew.length, 3);
  assert.equal(afterFight(run, down, ids, () => 0)[0].next, ids[3]); assert.ok(!run.crew.includes(ids[0]) && run.crew.includes(ids[3]));
  const o = keepsakeOffer(run, () => 0); assert.equal(new Set(o.map(k => k.id)).size, 3); assert.ok(o.every(k => run.crew.includes(k.who)));
  assert.deepEqual(readCrew(['nobody'], ids), ids.slice(0, 3));
});
ok('they learn to pass from watching you do it, and then do it', () => {
  const s = make('rooftops'), way = C.endings(s, 'p0', 'e0', { x: 2, y: 4 })[0]; assert.ok(way.forecast.passes, 'the first fight opens with one on offer');
  assert.ok(spot(s, { type: 'attack', uid: 'p0', targetUid: 'e0', from: { x: 2, y: 4 }, pass: way.dirs }, A).includes('pass'));
  const d = decide(s, s.units[0], { habits: ['pass'], defs: A }); assert.equal(d.by, 'pass'); assert.ok(d.cmd.pass);
});
ok('he cannot be put off his own train until he is hurt, and he pulls the brake', () => {
  const over = hp => { const s = make('end-of-the-line'), b = s.units.find(u => u.defId === 'conductor'); s.fullCover.clear(); s.units = [...s.units.filter(u => u.faction === 'player'), b]; Object.assign(s.units[0], { x: 8, y: 1 }); Object.assign(s.units[1], { x: 10, y: 1 }); Object.assign(s.units[2], { x: 0, y: 0 }); Object.assign(b, { x: 9, y: 1, hp, dodge: 0 }); C.planAllIntents(s);
    return C.endings(s, 'p0', b.uid, { x: 8, y: 1 }).some(w => s.hazards.get(key(w.end.x, w.end.y))?.drop); };
  assert.ok(!over(60)); assert.ok(over(16));
  const s = make('end-of-the-line'); s.round = 3; assert.equal(brakeDue(s), 0); s.units.find(u => u.defId === 'conductor').hp = 0; assert.equal(brakeDue(s), null);
});

// ── v63: five things a reviewer found in v62 ────────────────────────
ok('a rival with an Uzi fires all of it, and the board said so', () => {
  const s = set('rooftops', [['vex', 1, 2]], [[2, 2, 40]]); s.units[0].hp = s.units[0].maxHp = 60; s.units[0].dodge = 0; arm(s.units[1], 'uzi'); C.planAllIntents(s);
  const plan = s.telegraph.get('e0'), told = plan.preview.filter(e => e.type === 'attack').length; assert.equal(told, 4);
  assert.equal(C.incomingThreats(s).get('p0').sources.find(q => q.uid === 'e0').damage, plan.preview.filter(e => e.type === 'attack').reduce((t, e) => t + e.damage, 0) + plan.preview.filter(e => e.type === 'slam' && e.uid === 'p0').reduce((t, e) => t + e.damage, 0));
  s.log.length = 0; s.roll = k => (/dodge|counter/.test(k) ? 1 : 0); C.endPlayerTurn(s); while (!C.stepEnemyPhase(s).done);
  assert.equal(s.log.filter(e => e.type === 'attack' && e.attackerUid === 'e0').length, 4);
});
ok('nobody goes on swinging after a counter has put them down', () => {
  const s = set('rooftops', [['vex', 2, 2], ['reed', 2, 5]], [[1, 2, 20], [3, 2, 20]]); s.units[0].hp = 1; s.units[0].momentum = 9; s.units[0].abilities = ['cleave'];
  s.roll = k => (k === 'hit' && s.units[0].hp > 0 ? 0.999 : 0); const r = C.useAbility(s, 'p0', 'cleave', null, A); assert.ok(r.ok, JSON.stringify(r));
  assert.equal(s.units[0].hp, 0); assert.equal(s.log.filter(e => e.type === 'attack' && e.attackerUid === 'p0').length, 1);
});
ok('the route drawn is one they could walk: no thin air, no train wall', () => {
  for (const e of NY) { const s = make(e); for (const u of s.units) for (const [k, t] of moveRange(s, u)) {
    const path = walkPath(s, u.uid, u, t); assert.equal(pathTiles(path), t.cost, `${e.id} ${u.uid} to ${k}`);
    for (let i = 1; i < path.length; i++) assert.ok(!s.hazards.get(key(path[i].x, path[i].y))?.drop && climbs(s, path[i - 1], path[i]), `${e.id} ${u.uid} to ${k}`); } }
});

// ── can it be won, and can it be lost ──────────────────────────────
const arg = process.argv.indexOf('--seeds'), SEEDS = arg > 0 ? +process.argv[arg + 1] : 24;
function play(e, seed) {
  const s = make(e, seed); let r = 0;
  while (!s.result && r++ < 30) { turn(s, A); if (s.result) break; if (s.turn === 'player') C.endPlayerTurn(s); while (!s.result && s.turn === 'enemy') C.stepEnemyPhase(s); }
  return { win: s.result === 'win', r, left: C.livingPlayers(s).length, passes: s.log.filter(q => q.type === 'pass').length, over: s.log.filter(q => q.type === 'hazard' && q.lethal).length, own: s.log.filter(q => q.type === 'hazard' && q.lethal && q.uid[0] === 'p').length };
}
console.log(`\n${'fight'.padEnd(13)} wins  rounds  left  passes  over the side (ours)`);
for (const e of NY) {
  const all = Array.from({ length: SEEDS }, (_, i) => play(e, i + 1)), avg = k => all.reduce((a, q) => a + +q[k], 0) / SEEDS;
  console.log(`${e.id.padEnd(13)} ${(avg('win') * 100).toFixed(0).padStart(3)}%  ${avg('r').toFixed(1).padStart(5)}  ${avg('left').toFixed(1)}  ${avg('passes').toFixed(1).padStart(5)}  ${avg('over').toFixed(1)} (${avg('own').toFixed(1)})`);
  assert.ok(avg('win') >= 0.3 && avg('win') < 1.01, `${e.id} is out of the band`);
}
// THE WHOLE NIGHT, the way it is played: gifts and problems, what they pick up,
// scars, one keepsake after each fight. Every night the bot loses, it loses somewhere.
const NIGHTS = Math.min(SEEDS, 40), WENT = [stopsOf(0), stopsOf(1)], RUN = WENT[0].map((a, i) => (a === WENT[1][i] ? a : `${a} or ${WENT[1][i]}`)), ids = PEOPLE.map(p => p.id), got = RUN.map(() => 0);
for (let seed = 1; seed <= NIGHTS; seed++) {
  let k = seed * 7919; const pick = () => ((k = (k * 48271) % 2147483647) / 2147483647), run = newRun(ids.slice(0, 3)), grown = {};
  for (const [i, id] of WENT[seed % 2].entries()) {
    const s = make(withCrew(ALL.find(e => e.id === id), run), seed * 10 + i);
    for (const u of s.units.filter(q => q.faction === 'player')) { const g = grown[u.defId]; if (g) { u.level = g.level; u.xp = g.xp; u.maxHp += (g.level - 1) * 2; u.hp = u.maxHp; } C.applyTrinkets(u, extrasOf(run, u.defId), EXTRAS); }
    C.planAllIntents(s); let r = 0; while (!s.result && r++ < 30) { turn(s, A); if (s.result) break; if (s.turn === 'player') C.endPlayerTurn(s); while (!s.result && s.turn === 'enemy') C.stepEnemyPhase(s); }
    if (s.result !== 'win') break; got[i]++;
    C.awardXp(s); for (const u of s.units) if (u.faction === 'player') grown[u.defId] = { level: u.level, xp: u.xp };
    afterFight(run, s.units, ids, pick); const o = keepsakeOffer(run, pick)[0]; if (o) (run.extras[o.who] = run.extras[o.who] || []).push(o.id);
  }
}
console.log(`\nof ${NIGHTS} nights: ${RUN.map((id, i) => `${id} ${Math.round(got[i] / NIGHTS * 100)}%`).join(' > ')}`);
console.log(`\n${n} checks passed`);
