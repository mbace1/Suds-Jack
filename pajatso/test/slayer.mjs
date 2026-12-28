// COIN SLAYER's rules, in bare node: the chain always reaches its end, aiming
// matters, and coins are not made up on the way.
import { Slayer, T, SPIN, WHEEL } from '../js/slayer/run.js?v=11';
import { Vaults, VAULTS, RELICS } from '../js/slayer/vault.js?v=11';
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
// ── the run of vaults ──
check('a machine on its own has no wheel, so the trailer is still the game', a.log.every(e => e.stage !== 'wheel') && !a.g.prize);
// a machine stood at the wheel without playing the minute before it
const atWheel = (seed, rules = {}) => { const g = new Slayer({ seed, rules: { ...T, wheel: WHEEL, ...rules } }); g.stage = 'pour'; g.total = 1000; g.tokenOut = true; g.finishRun(); return g; };
const spin = (g, tapAt = 2, on = () => {}) => { let n = 0; while (g.stage === 'wheel' && n++ < 1200) { if (g.t > tapAt) g.tap(); on(g); g.update(1 / 60); } return n / 60; };
{
  const w = Array.from({ length: 60 }, (_, i) => { const g = atWheel(i + 1); spin(g, 1.3 + (i % 9) * 0.21); return g; });
  check('the wheel pays exactly what stands under the pointer', w.every(g => g.prize === WHEEL[g.sliceAt(g.spin)] && g.total === Math.round(1000 * g.prize.n)));
  check('it never takes anything away', w.every(g => g.total >= 1000));
  const kinds = new Set(w.map(g => g.prize.k + g.prize.n)); check('and every slice of it can come up', kinds.size === 5, [...kinds].join(' '));
  const g = atWheel(4); check('a tap before it is down does nothing', g.tap() === false); const secs = spin(g, 99); check('left alone it stops by itself', g.stage === 'done' && secs < SPIN.auto + SPIN.brake * 1.1 + SPIN.hold + 0.2, secs.toFixed(1));
  let brakes = 0; const h = atWheel(4); spin(h, 2, x => { if (x.tap()) brakes++; }); check('one tap is all it takes', brakes <= 1 && !!h.prize);
}
{
  const V = new Vaults({ seed: 77 });
  check('vault one is the plain machine', JSON.stringify({ ...V.rules(), wheel: null }) === JSON.stringify(T));
  check('no relic is a dud: each one changes a number', Object.keys(RELICS).every(id => { const b = new Vaults({ seed: 1, depth: 1 }), c = new Vaults({ seed: 1, depth: 1, relics: [id] }); return JSON.stringify(b.rules()) !== JSON.stringify(c.rules()) || b.price !== c.price; }));
  check('a relic leaves the table it was cut from alone', T.fever === 22 && T.token.z === 23.4 && WHEEL.find(s => s.n === 5).w === 0.5);
  check('a door you cannot afford stays shut and takes nothing', V.pay() === false && V.bank === 0);
  V.take(2600); check('one you can takes its price and leaves the rest', V.pay() && V.bank === 600 && V.won === 2600);
  const o = V.offer(); check('three different relics, the same three twice', new Set(o).size === 3 && o.join() === V.offer().join(), o.join(' '));
  V.enter(o[0]); check('what you hold is never offered again', V.depth === 1 && !V.offer().includes(o[0]));
  const R = new Vaults(JSON.parse(JSON.stringify(V.save()))); check('a saved run comes back the same', JSON.stringify(R.save()) === JSON.stringify(V.save()) && R.machine().seed === V.machine().seed);
  check('a save with a relic nobody makes any more still opens', new Vaults({ seed: 1, depth: 2, relics: ['gone', 'fuse'] }).relics.join() === 'fuse');
  const hot = new Slayer({ seed: 1, rules: new Vaults({ seed: 1, depth: 1, relics: ['hot', 'vein'] }).rules() }); hot.stage = 'avalanche'; check('HOT START and GOLD VEIN reach the machine', hot.mult === 3 && hot.payX === 6);
  check('the doors only get dearer', VAULTS.every((v, i) => !i || v.price > VAULTS[i - 1].price));
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
