// DOES TEACHING A CREW MATTER? (v51.) The whole idea rests on two numbers in The
// Yard: a crew nobody taught must not win by itself, and a taught one must win
// clearly more, without winning everything. Taken over the 27 starts round the
// start, like balance.mjs, because a fight with few dice has one outcome each.
//
//   node turf/test/habits.mjs           the gate
//   node turf/test/habits.mjs --row "wait,hurt,run" 2,3,4     one crew, chosen nights
//   node turf/test/habits.mjs --row call:push                one shout, every round
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as C from '../js/combat.js';
import { decide, spot, teach, forget, offerFrom, readNotebook, HABITS, CALLS, nightOf, LAST_NIGHT } from '../js/habits.js';

const read = f => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const WEAPONS = read('weapons').weapons, UNITS = read('units').units, ENEMIES = read('enemies').enemies;
const HAZARDS = read('hazards').hazards, TRINKETS = read('trinkets').trinkets, DEFS = read('abilities').abilities;
const YARD = read('encounters').encounters.find(e => e.id === 'the-yard'), CREW = YARD.playerSpawns.map(p => p.unit);
const fresh = (enc = YARD, seed = 1) => C.createEncounterState(enc, UNITS, WEAPONS, ENEMIES, seed, HAZARDS, TRINKETS);

export function give(s, cmd) {
  if (cmd.type === 'move') return C.moveUnit(s, cmd.uid, cmd.x, cmd.y);
  if (cmd.type === 'attack') return C.attackFrom(s, cmd.uid, cmd.targetUid, cmd.from);
  if (cmd.type === 'ability') return C.useAbility(s, cmd.uid, cmd.id, cmd.target, DEFS);
  if (cmd.type === 'reload') return C.reloadUnit(s, cmd.uid);
  return C.endUnitTurn(s, cmd.uid);
}
function starts() {
  const out = [], wall = new Set(YARD.cover.full.map(String));
  for (let n = 0; n < 27; n++) {
    const e = structuredClone(YARD); e.playerSpawns.forEach((p, i) => { p.x += Math.floor(n / 3 ** i) % 3 - 1; });
    if (e.playerSpawns.every(p => p.x >= 0 && p.x < e.grid.cols && !wall.has(String([p.x, p.y])))) out.push(e);
  }
  return out;
}
const used = {};
function play(enc, seed, book, shout) {
  const s = fresh(enc, seed); let round = 0;
  while (!s.result && round < 40) {
    const call = shout ? shout(s) : {};
    for (const u of s.units.filter(q => q.faction === 'player')) for (let i = 0; i < 4 && u.hp > 0 && C.canUnitAct(u) && !s.result; i++) {
      const d = decide(s, u, { habits: book[u.defId] || [], defs: DEFS, ...call });
      if (d.by) used[d.by] = (used[d.by] || 0) + 1;
      const r = give(s, d.cmd); assert(r.ok, `an order the board refused: ${JSON.stringify(d)} ${r.reason}`);
    }
    if (s.result) break;
    C.endPlayerTurn(s); let q; do q = C.stepEnemyPhase(s); while (q && !q.done);
    round++;
  }
  return s.result === 'win';
}
const SEEDS = 2;
function rate(book, night, shout) {
  let w = 0, n = 0;
  for (const e of starts()) for (let k = 1; k <= SEEDS; k++) { w += play(nightOf(e, night), k, book, shout); n++; }
  return Math.round(100 * w / n);
}
const all = ids => Object.fromEntries(CREW.map(c => [c, ids]));
const at = process.argv.indexOf('--row');
if (at > 0) {   // one line of the table: --row "guard,wait" or --row "call:push", optional nights after it
  const what = process.argv[at + 1], nights = (process.argv[at + 2] || '1,2,3,4,5,6').split(',').map(Number);
  const shout = what.startsWith('call:') && (s => ({ call: what.slice(5), target: s.units.filter(u => u.faction === 'enemy' && u.hp > 0).sort((a, b) => a.hp - b.hp)[0]?.uid }));
  console.log((what || 'nobody taught').padEnd(26) + nights.map(n => `${rate(shout ? {} : all(what.split(',').filter(Boolean)), n, shout)}%`.padStart(6)).join(''));
  process.exit(0);
}

// ── the rules of a notebook ──
const book = teach(teach(teach(teach({}, 'vex', 'run'), 'vex', 'wait'), 'vex', 'finish'), 'vex', 'shove');
assert.deepEqual(book.vex, ['shove', 'finish', 'wait'], 'newest first, three at most, the last line goes');
assert.deepEqual(forget(book, 'vex', 'finish').vex, ['shove', 'wait']);
assert.deepEqual(readNotebook({ vex: ['run', 'nonsense', 'run'], x: 'broken' }), { vex: ['run'] }, 'a damaged save is mended, never thrown at the player');
assert.deepEqual(readNotebook(null), {});
assert.equal(offerFrom({}, {}), null, 'nothing done by hand, nothing to teach');
assert.equal(offerFrom({ vex: { finish: 2, shove: 1 } }, {}).id, 'shove', 'the rarer thing is the one worth offering');
assert.equal(offerFrom({ vex: { shove: 5 } }, { vex: ['shove'] }), null, 'and never one they already know');

// ── every habit can be seen, and does what its sentence says ──
const open = () => { const s = fresh(); s.hazards.clear(); s.fullCover.clear(); s.partialCover.clear(); s.units.forEach((u, i) => { if (u.faction === 'enemy') Object.assign(u, { x: 12, y: i % 5, hp: 9, maxHp: 9 }); }); return s; };
const put = (s, id, at) => Object.assign(s.units.find(u => u.defId === id), at);
const agree = (id, s, u) => {
  C.planAllIntents(s);
  const d = decide(s, u, { habits: [id], defs: DEFS });
  assert.equal(d.by, id, `${id}: applies where its sentence says`);
  assert(spot(s, d.cmd, DEFS).includes(id), `${id}: doing it by hand is seen as it`);
  const before = JSON.stringify(s.units); decide(s, u, { habits: [id], defs: DEFS }); assert.equal(JSON.stringify(s.units), before, 'deciding touches nothing');
  assert(give(s, d.cmd).ok);
  return d;
};
{ const s = open(), u = put(s, 'knuckle', { x: 5, y: 5 }); put(s, 'grunt_smoke', { x: 6, y: 5 }); s.fullCover.add('7,5'); s.fullCover.add('4,5'); agree('shove', s, u); }
{ const s = open(), u = put(s, 'vex', { x: 5, y: 5 }); put(s, 'grunt_smoke', { x: 6, y: 5, hp: 1 }); agree('finish', s, u); }
{ const s = open(), u = put(s, 'vex', { x: 5, y: 8 }); put(s, 'grunt_smoke', { x: 5, y: 3 }); agree('run', s, u); }
{ const s = open(), u = put(s, 'vex', { x: 1, y: 8 }); agree('wait', s, u); }
{ const s = open(), u = put(s, 'vex', { x: 5, y: 5, hp: 1 }); put(s, 'grunt_smoke', { x: 8, y: 5 }); const d = agree('hurt', s, u); assert(!C.incomingThreats(s).get(u.uid)?.lethal, `hurt: they are out of it (${d.cmd.type})`); }
{ const s = open(), u = put(s, 'vex', { x: 7, y: 6 }); put(s, 'reed', { x: 5, y: 5, hp: 1 }); put(s, 'grunt_smoke', { x: 7, y: 5, hp: 4 }); agree('guard', s, u); assert(!C.incomingThreats(s).get('p0')?.lethal, 'guard: the friend is safe'); }

// ── the shouts ──
{ const s = fresh(), u = s.units.find(q => q.defId === 'vex'); const d = decide(s, u, { habits: ['wait'], call: 'hold', defs: DEFS }); assert.equal(d.cmd.type, 'done', 'Hold: nobody walks');
  assert.equal(decide(s, u, { habits: ['wait'], defs: DEFS }).by, 'wait'); assert.notEqual(decide(s, u, { habits: ['wait'], call: 'push', defs: DEFS }).by, 'wait', 'Push: nobody hangs back');
  const far = s.units.find(q => q.defId === 'grunt_smoke'); assert.match(decide(s, u, { call: 'that', target: far.uid, defs: DEFS }).why, /Smoke/); }
assert.equal(nightOf(YARD, 1), YARD, 'the first night is the fight balance.mjs measures');
for (let n = 2; n <= LAST_NIGHT; n++) for (const r of nightOf(YARD, n).reinforcements) assert(r.round >= 2 && ENEMIES.some(e => e.id === r.enemy) && !YARD.cover.full.some(([x, y]) => x === r.x && y === r.y));

// ── and it is worth something ──
const nights = [2, 3, 4], crews = [['nobody taught', []], ['wait, hurt, run', ['wait', 'hurt', 'run']], ['wait, shove, finish', ['wait', 'shove', 'finish']]];
const got = crews.map(([name, ids]) => { const r = nights.map(n => rate(all(ids), n)); console.log(name.padEnd(22) + r.map((v, i) => `night ${nights[i]}: ${String(v).padStart(3)}%`).join('   ')); return r.reduce((a, b) => a + b) / r.length; });
assert(got[0] >= 20 && got[0] <= 65, `an untaught crew wins some and loses some (${got[0].toFixed(0)}%)`);
for (let i = 1; i < got.length; i++) assert(got[i] >= got[0] + 15, `teaching ${crews[i][0]} is worth it (${got[i].toFixed(0)}% against ${got[0].toFixed(0)}%)`);
console.log('PASS habits: seen, taught, followed, and worth it');
