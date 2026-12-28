// MORE ON THE WAY (v6.9, js/onway.js): the box does something, and somebody you have met turns up. Bare node.
//   node toko-move/test/onway.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { play } from './bots.mjs';
const W = await import('../js/onway.js'), X = await import('../js/boxes.js'), J = await import('../js/journey.js'), R = await import('../js/runs.js'), { CARDS, ODDS } = await import('../js/cards.js'), { FI } = await import('../js/lang.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const kit = id => R.withKit(R.withDetours(R.BY_ID[id])), met = Object.fromEntries(X.PEOPLE.map(id => [id, 1]));

// ── what is written ──
const boxes = X.KINDS.flatMap(W.boxCards), friends = X.PEOPLE.map(W.friendCard), all = [...boxes, ...friends];
ok(X.KINDS.every(k => W.boxCards(k).length === 3) && friends.every(Boolean), `three for every kind of box, and one for each of the twelve (${all.length})`);
ok(new Set([...all, ...CARDS].map(c => c.id)).size === all.length + CARDS.length, 'no name is used twice');
ok(W.ONWAY_LINES.every(([en, fi]) => en && fi && en !== fi && FI.get(en) === fi), `every line is said in Finnish too (${W.ONWAY_LINES.length})`);
ok(W.ONWAY_LINES.every(([en, fi]) => en.length <= 122 && fi.length <= 122), 'none is longer than a phone has room for');
const outs = all.flatMap(c => c.options.flatMap(o => o.risk ? [o.risk.win, o.risk.lose] : [o]));
ok(all.every(c => c.options.length === 3 && c.options.filter(o => o.tier).length < 2 && c.options.some(o => !o.risk && !(o.pay < 1) && !(o.cash < 0))), 'three buttons, no two of them special, and one never costs you');
ok(outs.every(o => !o.lost && o.sell == null && (o.pay ?? 1) >= .85 && (o.pay ?? 1) <= 1.25 && Math.abs(o.cash || 0) <= 15 && (o.time || 0) <= 45) && all.flatMap(c => c.options).every(o => !o.risk || ODDS[o.risk.odds]), 'the box is never lost, and nothing is worth more than a drop');
ok(all.filter(c => /tram|carriage|seat\b/i.test(c.text) && c.where !== 'aboard').length === 0, 'one that needs a tram is only dealt aboard');

// ── played ──
{ const seen = {}, per = [], kinds = new Set(), who = new Set(); let wrong = 0, near = 0, under = 0; const tram = new Set(all.filter(c => c.tramOnly).map(c => c.id));
  for (const id of ['medium', 'hard', 'evening']) for (let k = 0; k < 70; k++) { let f = 0; const ids = [];
    play(J, net, kit(id), 6000 + k, 'careful', { memory: { runs: 5, doors: met }, watch: (c, s) => { if (c.kind !== 'story') return; if (tram.has(c.id) && s.hop?.model === 'metro') under++; ids.push(c.id); seen[c.id] = 1;
      if (c.box) { kinds.add(c.box); if (c.box !== s.job.cargo || J.isSealed(s)) wrong++; } if (c.who) { f++; who.add(c.who); if (X.doorAt(s.job.to) === c.who) near++; } } });
    per.push(f); assert.ok(new Set(ids).size === ids.length, 'a card twice'); }
  ok(!under, 'nothing about a tram in the metro'); ok(!wrong && kinds.size === 5, 'what the box does is what that kind of box does');
  ok(Math.max(...per) === 1 && !near && who.size >= 10, `at most one of them a shift, never the one you are on your way to (${who.size} met, in ${per.filter(Boolean).length} of ${per.length} shifts)`);
  ok(boxes.filter(c => seen[c.id]).length === boxes.length, 'every box card is seen'); }
{ let f = 0, b = 0; for (let k = 0; k < 40; k++) { play(J, net, kit('hard'), 100 + k, 'careful', { memory: { runs: 5 }, watch: c => { if (c.who && c.kind === 'story') f++; } }); play(J, net, kit('night'), 100 + k, 'careful', { memory: { runs: 5, doors: met }, watch: c => { if (c.kind === 'story' && (c.who || c.box)) b++; } }); }
  ok(!f, 'nobody you have not met'); ok(!b, 'and none of it at night'); }
ok(X.PEOPLE.filter(id => !existsSync(new URL(`../scenes/people/${id}.webp`, import.meta.url))).every(id => ['shopkeeper', 'teenager'].includes(id)), 'a face for each, but for the two still to be painted');
console.log(`onway: ${n} checks passed`);
