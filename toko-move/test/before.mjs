// THE ONE BEFORE YOU (v6.8, js/before.js): after eleven the twelve tell another story than by day, kept apart
// from it, and enough of them make the answer. Bare node.
//   node toko-move/test/before.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { play } from './bots.mjs';
const B = await import('../js/before.js'), X = await import('../js/boxes.js'), J = await import('../js/journey.js'), R = await import('../js/runs.js'), A = await import('../js/app.js');
const { FI } = await import('../js/lang.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const kit = id => R.withKit(R.withDetours(R.BY_ID[id])), NIGHT = kit('night'), DAY = kit('medium');
const bag = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

// ── what is written ──
const ids = Object.keys(X.DOORS), D = B.NIGHT_DOORS;
ok(ids.length === 12 && ids.every(id => D[id]?.story.length === X.PARTS && D[id].who) && Object.keys(D).length === 12, 'the same twelve, each with a second story in three parts');
ok(B.BEFORE_LINES.every(([en, fi]) => en && fi && en !== fi && FI.get(en) === fi), `every line is said in Finnish too (${B.BEFORE_LINES.length})`);
ok(Object.values(D).every(d => d.story.every(([en, fi]) => en.length <= 118 && fi.length <= 122) && d.who.every(w => w.length <= 40)), 'none is longer than a phone has room for');
const all = B.BEFORE_LINES.flat().join(' ');
ok(!/\b(blood|knife|gun|corpse|dead|heroin|veri|puukko|ase|ruumis|kuollut)\b/i.test(all) && ids.every(id => D[id].who.every(w => w.split(/[ ,]/)[0] === X.DOORS[id].name.split(' ')[0])), 'creepy, never gory, and it is the same people');

// ── played: a night asks one story, a day the other ──
{ const s = play(J, net, NIGHT, 5, 'talker', { memory: { runs: 9, doors: { shopkeeper: 3, nurse: 2 } } }).s, d = play(J, net, DAY, 5, 'talker', { memory: { runs: 9, doors: { 'shopkeeper@night': 2 } } }).s;
  ok(Object.keys(s.keep.doors || {}).length && Object.keys(s.keep.doors).every(k => B.NIGHT_KEYS.includes(k)), `at night only the night's story moves on (${JSON.stringify(s.keep.doors)})`);
  ok(Object.keys(d.keep.doors || {}).length && Object.keys(d.keep.doors).every(k => X.PEOPLE.includes(k)), `and by day only the day's (${JSON.stringify(d.keep.doors)})`); }
{ const cards = [], says = []; for (let k = 0; k < 6; k++) { const { outs } = play(J, net, NIGHT, 40 + k, 'talker', { memory: { runs: 9 }, watch: c => { if (c.kind === 'door') cards.push(c); } }); says.push(...outs.filter(o => o.told).map(o => o.reveal.say)); }
  const who = new Set(ids.map(id => D[id].who[0])), lines = new Set(ids.flatMap(id => D[id].story.map(p => p[0])));
  ok(says.length > 8 && says.every(x => lines.has(x)), `what they say at night is the night's (${says.length})`);
  ok(cards.length > 8 && cards.some(c => [...who].some(w => c.text.startsWith(w))) && cards.flatMap(c => c.options).some(o => o.label === B.ASKS.ask[0]), 'and the card says who, and what there is to ask'); }
{ const st = bag(); R.remember({ doors: { 'nurse@night': 3, nurse: 1, 'nobody@night': 2 } }, st); const m = R.loadMemory(st);
  ok(m.doors['nurse@night'] === 3 && m.doors.nurse === 1 && !m.doors['nobody@night'], 'both are kept, and nobody else is'); }

// ── how long until you know ──
{ const nights = []; for (let t = 0; t < 8; t++) { const st = bag(); let k = 0; for (; k < 20 && B.toldBefore(R.loadMemory(st).doors) < B.ANSWER; k++) { const { s } = play(J, net, NIGHT, 9000 + t * 50 + k, 'talker', { memory: { ...R.loadMemory(st), runs: 5 + k } }); R.remember(s.keep, st); } nights.push(k); }
  nights.sort((a, b) => a - b); console.log(`     nights until the answer: ${nights.join(' ')}`);
  ok(nights[0] >= 3 && nights[4] <= 8, `you know after ${nights[4]} nights of asking, in the middle of eight tries`); }

// ── and then the app says so ──
{ const know = Object.fromEntries(B.NIGHT_KEYS.slice(0, B.ANSWER).map(k => [k, 3])), card = { kind: 'dispatch' };
  const at = (memory, extra = {}) => { const s = J.newRun(net, NIGHT, 77, { memory: { runs: 9, ...memory } }); s.known = { ...know }; s.offer = { cargo: 'parts', contents: 'three left shoes' }; return Object.assign(s, extra); };
  ok(A.noteFor(at({}), card) === B.BEFORE_NOTES[0][0], `the job after the fifth: "${B.BEFORE_NOTES[0][0]}"`);
  const later = Array.from({ length: 60 }, (_, k) => A.noteFor(at({ doors: know }, { seed: k }), card)), mine = later.filter(x => B.BEFORE_NOTES.some(b => b[0] === x)).length;
  ok(mine > 8 && mine < 35, `and on the nights after, now and then (${mine} of 60)`);
  const s = J.newRun(net, NIGHT, 77, { memory: { runs: 9 } }); s.offer = { cargo: 'parts', contents: 'three left shoes' }; ok(!B.BEFORE_NOTES.some(b => b[0] === A.noteFor(s, card)), 'never before you know'); }
ok(B.beforeLine(0)[0] !== B.beforeLine(1)[0] && B.beforeLine(4)[0] !== B.beforeLine(5)[0] && B.beforeLine(12)[0] === B.beforeLine(5)[0], 'the drawer knows no more than you do');
console.log(`before: ${n} checks passed`);
