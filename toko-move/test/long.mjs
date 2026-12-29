// THE LONG SHIFT (v3.26, runs.js LONG) in bare node: the endless run.
//   · it is not a rung: the ladder is the four it was, and the long shift opens
//     with MORNING done, beside DAY
//   · it keeps going: jobs come until the strikes or the three-hour clock end
//     it, and the deck never runs out (made cards fill what the written lack)
//   · every job's clock is a little shorter than the last (`ramp`)
//   · stars for how far it went (5, 11, 17 jobs), struck out or not; the best
//     is jobs, not euros
//   · measured: the players the ladder is measured with (bots.mjs), and a band
//
//   node toko-move/test/long.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as J from '../js/journey.js';
import { RUNS, LONG, BY_ID, ORDER, loadRuns, unlocked, starsFor, record, withTrips, withKit, withDetours } from '../js/runs.js';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { BOTS } from './bots.mjs';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));

// not a rung
ok(ORDER.join() === 'easy,medium,hard,evening,night' && !RUNS.includes(LONG) && BY_ID.long === LONG, 'the ladder is the day, morning to night; the long shift sits beside it');
{ const s = mem(); ok(!unlocked('long', loadRuns(s)), 'closed on a first visit');
  const r = record('easy', { delivered: 3, target: 3, late: 0, score: 10 }, s);
  ok(unlocked('long', loadRuns(s)) && r.opened.includes('long'), 'open once MORNING is done, and the end card says so');
  const a = record('long', { delivered: 7, target: 99, late: 3, score: 90, failed: true }, s), b = record('long', { delivered: 4, target: 99, late: 1, score: 40 }, s);
  ok(a.stars === 1 && a.newBest && loadRuns(s).long.best === 7 && b.stars === 0 && !b.newBest && loadRuns(s).long.best === 7 && loadRuns(s).long.plays === 2,
    'stars for how far it went, struck out or not; the best is jobs (7), and a shorter shift does not lower it'); }
ok(starsFor(LONG, { delivered: 4 }) === 0 && starsFor(LONG, { delivered: 5 }) === 1 && starsFor(LONG, { delivered: 12 }) === 2 && starsFor(LONG, { delivered: 17, failed: true }) === 3, 'one star at 5 jobs, two at 11, three at 17');

// it keeps going
const run = withTrips(withKit(withDetours(LONG))), memory = { runs: 4 };   // (v6.17) it carries a bag
const cups = [], shut = [];
const band = {}, limits = [];
for (const pol of ['reader', 'left', 'careful', 'greedy']) { const jobs = []; let struck = 0, timed = 0;
  for (let seed = 1; seed <= 60; seed++) { const s = J.newRun(net, run, 9000 + seed, { memory }); let st = 0, last = null, paid = 0;
    while (s.phase !== 'end' && st++ < 3000) { const c = J.card(net, s); if (!c) break;
      const pick = c.options[BOTS[pol](c, s)], was = s.strikes;
      const r = J.choose(net, s, BOTS[pol](c, s)); if (pick?.coffee) { cups.push([paid++, pick.cost, was - s.strikes]); } assert.ok(!r.error, r.error); assert.equal(J.check(net, s).length, 0, J.check(net, s).join());
      if (pol === 'reader' && s.job && s.job !== last) { last = s.job; limits.push([s.done, s.job.limit / s.job.best]); } }
    assert.equal(s.phase, 'end'); jobs.push(s.done); if (s.failed) struck++; else { timed++; assert.equal(s.clock, J.shiftSecondsOf(s)); } }
  jobs.sort((a, b) => a - b); band[pol] = { median: jobs[30], best: jobs[59], struck, timed }; }
ok(band.reader.struck > 40 && Object.values(band).some(b => b.timed > 0), `it ends both ways: the strikes (reader ${band.reader.struck}, tapper ${band.left.struck}) or the clock at 10:00 (reader ${band.reader.timed}, tapper ${band.left.timed})`);
ok(J.newRun(net, run, 3).deck.length === LONG.cards && J.newRun(net, run, 3).deck.every(d => d.card), `the deck never runs out: ${LONG.cards} cards, the written ones and made ones after`);
const early = limits.filter(([d]) => d <= 1).map(x => x[1]), late = limits.filter(([d]) => d >= 8).map(x => x[1]), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
ok(late.length && mean(late) < mean(early) * 0.85, `every clock a little shorter: ${mean(early).toFixed(2)}× the best route on the first jobs, ${mean(late).toFixed(2)}× from the ninth`);
// (v3.31: the clocks know the parcel, so everyone goes further: the reader was at 12, the tapper at 8)
ok(band.reader.median > band.left.median && band.reader.median >= 12 && band.reader.median <= 18 && band.left.median >= 8 && band.left.median <= 14, `measured, median jobs: reader ${band.reader.median} (best ${band.reader.best}), tapper ${band.left.median} (best ${band.left.best})`);
ok(band.careful.median >= band.greedy.median + 3, `and the careful go further than the greedy: ${band.careful.median} jobs against ${band.greedy.median}`);
ok(Math.max(...Object.values(band).map(b => b.best)) < 25, 'and nobody runs it forever');
ok(cups.length > 100 && cups.every(([k, cost, less]) => cost === run.kit.coffee * 2 ** k) && cups.every(c => c[2] === 1 || c[2] === 0), `(v6.17) a coffee takes a strike away, and each costs twice the one before; a box late on the same trip puts one back (${cups.length} bought)`);
{ const s = J.newRun(net, run, 9); ok(!s.boss && J.card(net, s).kind === 'plan' && J.card(net, J.newRun(net, run, 9, { memory })).kind === 'bag', 'no last box; a thing to pack first, and on a very first shift straight to the boxes'); }

// ── v3.30: its stars open the trade-offs for good, and the result is a line to send
// (v6.17: a star opens a thing for the bag now; these perks are the draft of runs without one)
import { PERKS, PERK_ORDER, LONG_PERKS, perkPool, MISSIONS, missionRun } from '../js/missions.js';
import { longShare } from '../js/modes.js';
ok(LONG_PERKS.length === LONG.stars.length && LONG_PERKS.flat().length === 6 && LONG_PERKS.flat().every(p => PERKS[p].drawn) && new Set(LONG_PERKS.flat()).size === 6, 'a star opens two trade-offs: six over three stars, each once');
ok(perkPool(0, 0).join() === 'shoes,pass,map' && perkPool(0, 1).join() === 'shoes,pass,map,thermos,charm' && perkPool(2, 3).length === 5 + 6 && perkPool(0, 9).length === 9, 'the pool: what the missions opened, then what the long shift opened (gentle ones first)');
ok(MISSIONS.every(m => missionRun(BY_ID.easy, m, 2).perkPool.every(p => PERK_ORDER.includes(p))), 'a mission\'s draft stays its own');
{ const st = mem(); record('easy', { delivered: 3, target: 3, late: 0, score: 10 }, st);
  const a = record('long', { delivered: 6, target: 99 }, st), b = record('long', { delivered: 11, target: 99 }, st), c = record('long', { delivered: 7, target: 99 }, st);
  ok(a.starsWas === 0 && a.stars === 1 && b.starsWas === 1 && b.stars === 2 && c.starsWas === 2 && c.stars === 1 && loadRuns(st).long.stars === 2, 'a finish says what it had before, so the end card names only what is new; stars are kept, never lost'); }
ok(longShare({ results: ['ok', 'ok', 'late', 'ok', 'ok'], score: 88, stars: 1, perks: ['Nerve'] }, 'https://x') === 'Toko Move · The Long Shift · 5 boxes ★☆☆\n🟩🟩🟨🟩🟩 · €88 · Nerve\nhttps://x', 'the line to send: how far, a square a job, the euros, the build');
{ let drafts = 0, bad = 0, mixed = 0;
  for (let seed = 1; seed <= 80; seed++) { const s = J.newRun(net, { ...BY_ID.hard, perkPool: perkPool(0, 3) }, seed); let st = 0;
    while (s.phase !== 'end' && st++ < 600) { const c = J.card(net, s); if (c.kind === 'perk') { drafts++; const [x, y] = c.options.slice(0, 2).map(o => !!PERKS[o.perk].drawn); if (x !== y) mixed++; if (x && !y) bad++; } J.choose(net, s, 0); } }
  ok(drafts > 100 && mixed > 20 && bad === 0, `with the trade-offs opened, one is never the first button beside a plain perk (${mixed} mixed drafts of ${drafts})`); }
{ const won = pool => { let n = 0; for (let seed = 1; seed <= 60; seed++) { const s = J.newRun(net, { ...BY_ID.medium, perkPool: pool }, 7000 + seed); let st = 0; while (s.phase !== 'end' && st++ < 600) { J.card(net, s); J.choose(net, s, 0); } if (J.complete(s)) n++; } return n; };
  const plain = won(perkPool(0, 0)), opened = won(perkPool(0, 3));
  ok(Math.abs(opened - plain) <= 5, `and tapping the first button is no worse off for having opened them: DAY ${plain}/60 before, ${opened}/60 with all six`); }
console.log(`  long: reader ${JSON.stringify(band.reader)} · tapper ${JSON.stringify(band.left)} · careful ${JSON.stringify(band.careful)} · greedy ${JSON.stringify(band.greedy)}`);
console.log(`long: ${n} checks passed`);
