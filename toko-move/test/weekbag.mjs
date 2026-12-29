// THE DAILY'S BAG AND THE WEEK'S (v6.18, v6.19) in bare node:
//   · the daily is the same shift whatever this device has opened or heard, and every thing there is can come up
//   · on the week the bag you kept last night is in your hands in the morning, the days get tighter, and the rent can
//     be missed: careful play that takes what comes pays it less than half the time, a bag with a plan most weeks
//   node toko-move/test/weekbag.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as J from '../js/journey.js';
import * as R from '../js/runs.js';
import * as Bag from '../js/bag.js';
import * as W from '../js/week.js';
import { resolveMode, dailyShare } from '../js/modes.js';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { play } from './bots.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };

const d = resolveMode(new URLSearchParams('daily&date=2026-12-24'), new Date(), mem()), s = J.newRun(net, d.run, d.seed, { memory: { runs: 1 } });
ok(d.run.id === 'daily' && J.card(net, s).kind === 'bag' && s.bagOpen.length === Bag.TOTAL, `the daily packs a thing first, out of all ${Bag.TOTAL}`);
ok(R.daily({}).kit.open.length === Bag.TOTAL && R.BY_ID.medium.kit === undefined, 'and DAY is not changed by it');
ok(/★★☆\n🟩🟩🟨🟩 · €120\nA lucky coin/.test(dailyShare(d, ['ok', 'ok', 'late', 'ok'], 4, 120, '', { stars: 2, bag: ['A lucky coin'] })), 'the line to send has the stars and the bag');

const st = mem(), w = resolveMode(new URLSearchParams('week'), new Date(), st);
ok(w.run.id === 'week' && w.week.rent === W.BAG_RENT && Array.isArray(w.week.bag) && W.verdict(w.week).rent === W.BAG_RENT, `a new week has a bag and its own rent, €${W.BAG_RENT}`);
ok(W.verdict({ shifts: [] }).rent === W.RENT, 'the real-time week keeps its old rent');
ok([0, 1, 2, 3].every(i => R.weekday(i + 1, {}).deadline < R.weekday(i, {}).deadline), 'every day has a little less time than the one before');
const kept = J.newRun(net, R.weekday(2, {}), 5, { memory: { runs: 4, carry: ['pass', 'coin'].filter(id => Bag.ITEMS[id]) } });
ok(kept.bag.length >= 1 && kept.bag.every(id => Bag.ITEMS[id]), 'what stayed overnight is in the bag in the morning');

const N = 40, paid = bot => { let k = 0; for (let i = 0; i < N; i++) { let carry = [], t = 0;
  for (let day = 0; day < 5; day++) { const { s } = play(J, net, R.weekday(day, {}), 1e6 + i * 977 + day * 31, bot, { memory: { runs: 4, bag: 10, carry } }); assert.equal(J.check(net, s).length, 0);
    carry = [...s.bag].sort((a, b) => (s.bagEur[b] || 0) - (s.bagEur[a] || 0)).slice(0, 3); t += Math.max(0, s.score); } if (t >= W.BAG_RENT) k++; } return k / N; };
const careful = paid('careful'), plan = (paid('build-walk') + paid('build-ride')) / 2, pc = x => `${Math.round(100 * x)}%`;
ok(careful > 0.08 && careful < 0.5 && plan > 0.8, `the rent can be missed: careful pays it ${pc(careful)} of weeks, a bag with a plan ${pc(plan)}`);
console.log(`weekbag: ${n} checks passed`);
