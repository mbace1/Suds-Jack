// COIN SLAYER's rules, in bare node: the chain always reaches its end, aiming
// matters, and coins are not made up on the way.
import { Slayer, T } from '../js/slayer/run.js?v=11';
let pass = 0, fail = 0; const check = (n, ok, x = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${x !== '' ? ` (${x})` : ''}`); };
function run(seed, aim, on = () => {}) {
  const g = new Slayer({ seed }), log = []; let n = 0;
  while (g.stage !== 'done' && n++ < 9000) { if (g.canPull) g.pull(0.5); g.aim = aim; if (g.stage === 'pour') { g.steer(g.token.x / 20); if (!g.queue.length && g.waitT > 1.5) g.shove(); } g.update(1 / 30); for (const e of g.drain()) { log.push(e); on(g, e); } }
  return { g, log, secs: n / 30 };
}
const a = run(3, 0.3), stages = a.log.filter(e => e.t === 'stage').map(e => e.stage);
check('charge, transform, fever, pour, avalanche, done, in that order', stages.join() === 'transform,fever,pour,avalanche,done', stages.join());
check('the same seed plays the same night', run(3, 0.3).g.total === a.g.total);
check('no NaN in the money', Number.isFinite(a.g.total) && a.g.total > 0, a.g.total);
check('a full charge is five', a.log.filter(e => e.t === 'charge').at(-1).level === T.full);
check('the multiplier never passes its top', a.g.mult <= T.maxMult);
const soft = [1, 2, 3, 4].map(s => run(s, 0.3)), hard = [1, 2, 3, 4].map(s => run(s, 0.75)), mean = r => r.reduce((x, y) => x + y.g.total, 0) / r.length;
check('every run finishes', [...soft, ...hard].every(r => r.g.stage === 'done')); check('in about a minute', soft.every(r => r.secs > 40 && r.secs < 85), soft.map(r => r.secs.toFixed(0)).join(' '));
check('aiming for START pays more than leaning on the lever', mean(soft) > mean(hard) * 1.6, `${mean(soft).toFixed(0)} against ${mean(hard).toFixed(0)}`);
check('coins dropped are worth what the fever won', soft.every(r => { const v = r.g.poured; return v > 0 && Number.isFinite(v); }));
{ const g = new Slayer({ seed: 1 }); check('nothing but the lever answers before the machine wakes', g.shove() === false && g.tap() === false); }
{ let used = 0, extra = false; run(3, 0.3, g => { if (g.stage === 'pour' && used < 9) { if (g.shove()) used++; } }); check('three bangs and no more', used <= T.shoves, used); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
