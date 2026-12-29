// THE APP (v4.2, js/app.js) in bare node: what it says is short, in both languages, never said twice in a
// shift and never changes the shift; its rating is the reviews', and a review is for what the customer saw.
//
//   node toko-move/test/app.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/app.js';
import * as J from '../js/journey.js';
import { RUNS, BY_ID, LONG, withDetours, withKit, record, loadRuns } from '../js/runs.js';
import { play } from './bots.mjs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { CARGO } from '../js/deliveries.js';
import { FI } from '../js/lang.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; };

// ── 1. the words: short, in both languages, no line written twice
{ const en = A.APP_LINES.map(l => l[0]), fi = A.APP_LINES.map(l => l[1]);
  ok(en.length > 110 && new Set(en).size === en.length && fi.every(Boolean), `${en.length} lines, each written once, each in Finnish too`);
  const notes = Object.values(A.NOTES).flat(), long = [...notes, ...Object.values(A.TIPS)].flat().filter(x => x.length > A.NOTE_MAX);
  ok(!long.length, `a remark or a rule is ${A.NOTE_MAX} letters at most: ${long.slice(0, 3).join(' | ')}`);
  ok(Object.values(A.REVIEWS).flat(2).every(x => x.length <= 48), 'a review is shorter still: it follows what was inside');
  ok(!en.concat(fi).some(x => /[Dd]ispatch|ajojärjest|lähettämö/i.test(x)), 'nobody called Dispatch works here any more');
  ok(Object.keys(CARGO).every(k => A.NOTES[k]?.length >= 2), 'every kind of parcel has remarks of its own');
  ok(A.APP_LINES.every(([e, f]) => FI.get(e) === f), 'and the page says each of them in Finnish'); }

// ── 2. the stars: for what the customer could see
{ const s = A.starsOf;
  ok(s({}) === 5 && s({ mult: 1.4 }) === 5 && s({ mult: .85 }) === 4, 'on time is five; on time and knocked about, four');
  ok(s({ late: true, over: 180 }) === 3 && s({ late: true, over: 181 }) === 2 && s({ race: 'lost' }) === 3, 'three minutes late or beaten to the door, three; later, two');
  ok(s({ how: 'lost' }) === 1 && s({ how: 'sold' }) === 1, 'no parcel, one');
  const R = (stars, skips = 0) => A.ratingOf({ reviews: stars.map(x => ({ stars: x })), skips });
  ok(R([]) === 5 && R([5, 3]) === 4 && Math.abs(R([5, 5], 3) - 4.7) < 1e-9 && R([1, 1], 30) === 1, 'you start on 5.0; the rating is the mean, less a tenth a skip, and never under 1');
  ok(A.showRating(4.666) === '4.7' && A.helloOf(null) === null && A.helloOf(5) !== A.helloOf(2) && A.verdictOf(5) !== A.verdictOf(4.6), 'it says it to one decimal, greets only who it knows, and has more than one opinion'); }

// ── 3. in play: every job over is one review; the app reads the run and never writes it
{ let jobs = 0, said = 0, twice = 0, wrote = 0, off = 0, chatty = 0; const heard = new Set(), tips = new Set(), tally = {};
  // (v6.17: every run has a bag; the missions' shape, a run without one, is where it still remarks)
  for (const run of [...[...RUNS, LONG].map(r => withKit(withDetours(r))), ...RUNS.slice(1).map(withDetours)]) for (const who of ['careful', 'nosy', 'left']) for (let k = 1; k <= 25; k++) { const mine = [], told = {}; let on = null;
    let s = null; const r = play(J, net, run, 42000 + k, who, { max: 500, watch: (c, st) => { s = st; const was = JSON.stringify([st.rng, st.clock, st.score, st.log.length, st.reviews]);
      const tip = A.tipFor(st, c, told), note = tip ? null : A.noteFor(st, c, new Set(mine)); if (tip) { told[tip.id] = 1; tips.add(tip.id); }
      if (was !== JSON.stringify([st.rng, st.clock, st.score, st.log.length, st.reviews])) wrote++;
      if (note && on !== st.log.length) { on = st.log.length; if (!A.isApp(c)) chatty++; mine.push(note); heard.add(note); said++; } } });
    s = r.s; const ends = r.outs.filter(o => o.delivered || o.reveal?.lost || o.reveal?.sold).length; jobs += ends;
    if (ends !== s.reviews.length || r.outs.some(o => !!o.review !== !!(o.delivered || o.reveal?.lost || o.reveal?.sold))) off++;
    for (const x of s.reviews) tally[x.stars] = (tally[x.stars] || 0) + 1;
    if (!run.endless && new Set(mine).size !== mine.length) twice++; }
  ok(jobs > 700 && off === 0, `every job that ends is one review (${jobs} jobs)`);
  ok(wrote === 0, 'what it says is read off the run and never changes it');
  ok(said > 700 && chatty === 0, `it speaks on its own cards only (${said} remarks, ${heard.size} different)`);
  ok(twice === 0, 'and never says the same thing twice in a shift');
  ok([5, 4, 3, 2, 1].every(k => tally[k] > 0) && tally[5] > tally[2], `every number of stars is given: ${[5, 4, 3, 2, 1].map(k => `${k}★ ${tally[k]}`).join(', ')}`);
  ok(Object.keys(A.TIPS).every(k => ['cold', 'zombies'].includes(k) || tips.has(k)), `every rule has its moment (the cold is HARD LIFE’s, parked; the zombies’ is below): ${[...tips].join(', ')}`); }
{ const said = [], told = {}; play(J, net, withDetours(BY_ID.night), 42001, 'careful', { memory: { runs: 6, ticket: 2, dispatch: 4, secrets: { order: 5 } }, watch: (c, st) => { const t = A.tipFor(st, c, told); if (t) { told[t.id] = 1; said.push(t.id); } } });
  ok(said.indexOf('zombies') > said.indexOf('way') && said.indexOf('way') >= 0, `NIGHT with the box open: the zombies are explained once, after how a way is read (${said.join(', ')})`); }
{ const s = J.newRun(net, BY_ID.medium, 77), c = J.card(net, s); ok(c.options[1].label === 'Ask for another' && c.options[1].stakes.sure[0] === '−0.1 ★', 'asking for another says what it costs');
  J.choose(net, s, 1); ok(s.skips === 1 && A.showRating(A.ratingOf(s)) === '4.9' && s.clock === J.REROLL_S, 'and costs that: a minute and a tenth of a star');
  ok(A.NOTES.skipped.some(([e]) => e === A.noteFor(s, J.card(net, s))) || J.card(net, s).fork, 'which it mentions'); }

// ── 4. what is kept: a rule told once, the last rating, a run's best one
{ const st = mem(); A.keepApp({ tips: { skip: 1 } }, st); A.keepApp({ last: 4.2 }, st); const a = A.loadApp(st);
  ok(a.tips.skip === 1 && a.last === 4.2, 'a rule told is told; the last shift is remembered');
  const bad = mem(); bad.setItem('tokoMoveApp', '{"tips":["x"],"last":99}'); ok(JSON.stringify(A.loadApp(bad)) === '{"tips":{},"last":null}', 'a save that is not one is nothing');
  const r = mem(); record('easy', { delivered: 3, target: 3, late: 0, score: 300, rating: 4.66 }, r); record('easy', { delivered: 3, target: 3, late: 2, score: 300, rating: 3 }, r); record('easy', { delivered: 1, target: 3, late: 0, score: 9, rating: 5 }, r);
  ok(loadRuns(r).easy.rating === 4.7, 'the best rating of a finished run is kept beside its euros'); }
console.log(`app: ${n} checks ok`);
