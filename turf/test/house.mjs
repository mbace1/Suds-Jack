// The house (v65): who can go out, what stays with them, and a whole house played
// night after night by a bot, because a rule about losing people can only be
// judged over all the people it loses.
//   node turf/test/house.mjs [--houses 6] [--nights 8]
import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as C from '../js/combat.js'; import { turn } from '../js/autoplay.js'; import { weaponSuits } from '../js/abilities.js';
import { PEOPLE, SCARS, EXTRAS, newRun, withCrew, extrasOf, afterFight, keepsakeOffer } from '../js/people.js';
import * as H from '../js/house.js'; import { castBodies, BODY_SHEETS } from '../js/bodies.js';
const J = f => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url))), U = J('units').units, W = J('weapons').weapons, E = J('enemies').enemies, ALL = J('encounters').encounters, HZ = J('hazards').hazards, T = J('trinkets').trinkets, A = J('abilities').abilities;
let n = 0; const ok = (t, f) => { f(); n++; console.log('  ok  ' + t); };
const dice = seed => { let k = seed * 7919 + 1; return () => ((k = (k * 48271) % 2147483647) / 2147483647); };
const skills = (arm, pick) => { const weapon = W.find(w => w.id === arm), pool = A.filter(a => a.line && a.id !== 'roll' && weaponSuits({ weapon }, a)).map(a => a.id), out = []; while (out.length < 2) out.push(pool.splice(Math.floor(pick() * pool.length), 1)[0]); return out; };
const fallen = ids => ids.map(id => ({ faction: 'player', defId: id, name: id, hp: 0 }));

ok('a scar comes home with them, a night in mends it, and the second fall in one night is the last', () => {
  const h = H.newHouse(3), run = newRun(['reed', 'vex', 'knuckle'], H.roll(h));
  let news = afterFight(run, fallen(['reed']), [], () => 0); H.settle(h, news, 'x'); assert.equal(H.find(h, 'reed').scars.length, 1);
  const later = newRun(['reed', 'vex', 'knuckle'], H.roll(H.readHouse(JSON.parse(JSON.stringify(h))))); assert.ok(extrasOf(later, 'reed').some(id => SCARS.some(s => s.id === id)), 'it is still there tomorrow');
  const rest = H.readHouse(JSON.parse(JSON.stringify(h))); H.nightOver(rest, ['reed']); assert.equal(H.find(rest, 'reed').scars.length, 1, 'going out again mends nothing'); assert.equal(H.nightOver(rest, ['vex']).mended.length, 1); assert.equal(H.find(rest, 'reed').scars.length, 0);
  assert.equal(extrasOf(run, 'reed').filter(id => SCARS.some(s => s.id === id)).length, 1, 'and it is counted once');
  news = afterFight(later, fallen(['reed']), [], () => 0); assert.ok(news[0].scar, 'a new night is a new chance');
  news = afterFight(run, fallen(['reed']), [], () => 0); H.settle(h, news, 'The Sewer'); assert.equal(H.find(h, 'reed').state, 'lost'); assert.equal(H.find(h, 'reed').at, 'The Sewer');
});
ok('nobody carries the same scar twice, and with every one of them they do not get up', () => {
  const h = H.newHouse(3), reed = H.find(h, 'reed');
  for (const _ of SCARS) afterFight(newRun(['reed'], H.roll(h)), fallen(['reed']), [], () => 0.99);
  assert.equal(new Set(reed.scars).size, SCARS.length); assert.ok(afterFight(newRun(['reed'], H.roll(h)), fallen(['reed']), [], () => 0)[0].out);
});
ok('somebody met tonight who steps in and goes down keeps the scar', () => {
  const h = H.newHouse(3), run = newRun(['reed', 'vex', 'knuckle'], H.roll(h)), id = H.meet(h); run.who[id] = H.find(h, id); run.crew[0] = id;
  afterFight(run, fallen([id]), [], () => 0); assert.equal(H.find(h, id).scars.length, 1);
});
ok('three nights and they stay in; fewer than three to send and somebody knocks', () => {
  const h = H.newHouse(3), crew = ['reed', 'vex', 'knuckle'], pick = dice(4); let done; assert.equal(H.startOf(H.find(h, 'reed')), null); for (let i = 0; i < H.NIGHTS_IN_THEM; i++) ({ done } = H.nightOver(h, crew, { reed: ['cleave', 'shove'] }));
  assert.deepEqual(H.startOf(H.find(h, 'reed')).abilities, ['cleave', 'shove'], 'what they learned, they keep');
  assert.equal(done.length, 3); assert.equal(H.free(h).length, 0); const came = H.fill(h, pick, skills); assert.equal(came.length, 3); assert.equal(H.free(h).length, 3); assert.equal(H.suggest(h, crew).length, 3);
  for (const p of came) { assert.ok(BODY_SHEETS.has(p.body)); assert.ok(!crew.includes(p.body)); assert.equal(new Set(p.skills).size, 2); assert.ok(p.name && !U.some(u => u.name === p.name)); }
});
const U1 = id => U.find(u => u.id === id).abilities, suits = (arm, s) => { const a = A.find(q => q.id === s); return !!a.line && a.id !== 'roll' && weaponSuits({ weapon: W.find(w => w.id === arm) }, a); }, spare = arm => A.filter(a => suits(arm, a.id)).map(a => a.id);
const raise = (h, by) => H.upbringing(h, by, id => { const p = H.find(h, id); return p.learned || p.skills || U1(id); }, suits, spare);
ok('two who stay in bring somebody up, and they are exactly who was shown', () => {
  const h = H.newHouse(5), [a, b] = ['reed', 'vex'].map(id => H.find(h, id)), crew = h.people.map(p => p.id).filter(id => !['reed', 'vex'].includes(id));
  a.state = 'old'; h.raising = raise(h, ['reed', 'vex']); const shown = JSON.parse(JSON.stringify(h.raising)); assert.deepEqual(H.readHouse(JSON.parse(JSON.stringify(h))), h);
  const { raised: p } = H.nightOver(h, crew, {}, dice(3)); assert.equal(h.raising, undefined); assert.equal(p.gift, a.gift); assert.equal(p.problem, b.problem); assert.equal(p.arm, a.arm); assert.deepEqual(p.from, ['reed', 'vex']);
  for (const k of ['arm', 'gift', 'problem', 'skills', 'body']) assert.deepEqual(p[k], shown[k], k); assert.deepEqual(H.readHouse(JSON.parse(JSON.stringify(h))), h); assert.equal(H.defsOf(h).at(-1).id, p.id);
});
ok('nobody teaches while they are out, nobody more than twice, and every pair teaches two skills those hands can use', () => {
  const h = H.newHouse(9); h.raising = raise(h, ['reed', 'vex']); assert.equal(H.nightOver(h, ['reed'], {}, dice(1)).raised, null, 'one of them went out after all'); assert.equal(H.find(h, 'vex').raised, undefined);
  { const g = H.newHouse(6), run = newRun(['knuckle', 'sledge', 'leopard'], H.roll(g)); run.scars.sledge = 'scar_leg'; g.raising = raise(g, ['reed', 'vex']); assert.equal(afterFight(run, fallen(['sledge']), H.standIns(g), () => 0)[0].next, 'otter', 'somebody who is free steps in before a teacher does'); }
  for (const p of h.people) for (const q of h.people) if (p !== q) { const r = raise(h, [p.id, q.id]); assert.equal(new Set(r.skills).size, 2, `${p.id} ${q.id}`); assert.ok(r.skills.every(s => suits(r.arm, s))); }
  for (let i = 0; i < H.CAN_RAISE; i++) { h.raising = raise(h, ['reed', 'vex']); assert.ok(H.nightOver(h, [], {}, dice(i + 2)).raised); } assert.ok(!H.canRaise(h, 'reed', []));
  h.raising = raise(h, ['reed', 'vex']); assert.equal(H.readHouse(JSON.parse(JSON.stringify(h))).raising, undefined);
});
ok('a house read back off the disk is the same house, and rubbish is a new one', () => {
  const h = H.newHouse(5); H.fill(h, dice(1), skills); H.knock(h, dice(2), skills); H.nightOver(h, ['reed']);
  assert.deepEqual(H.readHouse(JSON.parse(JSON.stringify(h))), h); for (const bad of [null, 7, {}, { v: 1 }, { v: 1, people: [{ id: 3 }, null] }]) assert.equal(H.readHouse(bad).people.length, 3);
  assert.equal(H.readHouse(null, 7).people.length, 7, 'whoever was met before there was a house lives in it');
});
ok('somebody who used to run with the others looks like themselves, and the rival does not look like them', () => {
  const units = [{ uid: 'p0', defId: 'h1', body: 'grunt_curt', faction: 'player' }, { uid: 'e0', defId: 'grunt_curt', faction: 'enemy' }, { uid: 'e1', defId: 'grunt_alfie', faction: 'enemy' }], c = castBodies(units, { enemySpawns: [{ enemy: 'grunt_curt' }, { enemy: 'grunt_alfie' }] });
  assert.equal(c.get('p0'), 'grunt_curt'); assert.notEqual(c.get('e0'), 'grunt_curt'); assert.equal(new Set(c.values()).size, 3); assert.equal(c.get('e1'), 'grunt_alfie');
});

// ── a house, night after night ──────────────────────────────────────
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; }, HOUSES = arg('--houses', 6), NIGHTS = arg('--nights', 8);
const RUN = ['rooftops', 'sewer', 'last-train', 'end-of-the-line'], tally = Array.from({ length: NIGHTS }, () => ({ won: 0, fights: 0, lost: 0, scars: 0 })); let knocked = 0, raised = 0;
const BEST = ['long_arms', 'heavy_hands', 'cold_blood', 'like_a_door', 'light_feet', 'never_tired', 'trained', 'good_eye', 'quick_temper'], MILD = ['proud', 'slow_to_see', 'wild', 'careless', 'thin_skin', 'bad_knee'];
for (let q = 1; q <= HOUSES; q++) {
  const pick = dice(q), h = H.newHouse(3); let crew = [];
  for (let night = 0; night < NIGHTS; night++) {
    crew = H.suggest(h, crew); assert.equal(crew.length, 3, 'the house ran dry');
    if (!process.argv.includes('--nobody-teaches')) { const can = h.people.filter(p => H.canRaise(h, p.id, crew)).map(p => p.id); if (can.length > 1) { const [a] = [...can].sort((p, q) => BEST.indexOf(H.find(h, p).gift) - BEST.indexOf(H.find(h, q).gift)), [b] = can.filter(q => q !== a).sort((p, q) => MILD.indexOf(H.find(h, p).problem) - MILD.indexOf(H.find(h, q).problem)); h.raising = raise(h, [a, b]); } }
    const run = newRun(crew, H.roll(h)), grown = Object.fromEntries(h.people.map(p => [p.id, H.startOf(p)]).filter(q => q[1])), t = tally[night], defs = [...U, ...H.defsOf(h)];
    for (const [i, id] of RUN.entries()) {
      const s = C.createEncounterState(withCrew(ALL.find(e => e.id === id), run), defs, W, E, q * 1000 + night * 10 + i, HZ, T);
      for (const u of s.units.filter(v => v.faction === 'player')) { const g = grown[u.defId]; if (g) { u.level = g.level; u.xp = g.xp; u.maxHp += (g.level - 1) * 2; u.hp = u.maxHp; if (g.abilities) u.abilities = [...g.abilities]; } C.applyTrinkets(u, extrasOf(run, u.defId), EXTRAS); assert.ok(u.hp > 0 && u.move > 0, `${u.name} cannot stand`); }
      C.planAllIntents(s); let r = 0; while (!s.result && r++ < 30) { turn(s, A); if (s.result) break; if (s.turn === 'player') C.endPlayerTurn(s); while (!s.result && s.turn === 'enemy') C.stepEnemyPhase(s); }
      const news = afterFight(run, s.units, H.standIns(h), pick); H.settle(h, news, id); t.lost += news.filter(v => v.out).length; t.scars += news.filter(v => v.scar).length;
      if (s.result !== 'win') break; t.fights++; if (i === RUN.length - 1) t.won++;
      C.awardXp(s); for (const u of s.units) if (u.faction === 'player') { while (u.slots > 0) { const o = C.skillOffer(s, u, A)[0]; if (!o || !C.learnSkill(s, u.uid, o, A).ok) break; } grown[u.defId] = { level: u.level, xp: u.xp, abilities: u.abilities }; }
      const m = H.meet(h); if (m) run.who[m] = H.find(h, m); const o = keepsakeOffer(run, pick)[0]; if (o) (run.extras[o.who] = run.extras[o.who] || []).push(o.id);
    }
    const was = h.people.filter(p => p.came === 'raised').length; H.nightOver(h, run.crew, Object.fromEntries(run.crew.filter(id => grown[id] && grown[id].abilities).map(id => [id, grown[id].abilities])), pick); raised += h.people.filter(p => p.came === 'raised').length - was; knocked += H.fill(h, pick, skills).length;
  }
}
console.log(`\n${HOUSES} houses\nnight  won   fights won  scars  lost`);
tally.forEach((t, i) => console.log(`${String(i + 1).padStart(5)}  ${String(Math.round(t.won / HOUSES * 100)).padStart(3)}%  ${(t.fights / HOUSES).toFixed(1).padStart(9)}  ${(t.scars / HOUSES).toFixed(1).padStart(5)}  ${(t.lost / HOUSES).toFixed(1)}`));
const half = (a, k) => a.reduce((x, t) => x + t[k], 0) / a.length / HOUSES, mid = NIGHTS >> 1;
console.log(`first half ${half(tally.slice(0, mid), 'fights').toFixed(2)} fights a night, second half ${half(tally.slice(mid), 'fights').toFixed(2)}; ${(knocked / HOUSES).toFixed(1)} knocked and ${(raised / HOUSES).toFixed(1)} brought up per house`);
console.log(`\n${n} checks passed`);
