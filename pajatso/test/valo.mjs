// VALOMERKKI's rules, in bare node:  node pajatso/test/valo.mjs
import { readFileSync } from 'node:fs';
import { Valo, DATA as D, CHARM } from '../js/valo/run.js?v=11';
import { FACE } from '../js/classic/layout.js?v=11';
import { Pajatso } from '../js/classic/game.js?v=11';
import { play, POLICIES } from './valorun.mjs?v=11';
let pass = 0, fail = 0;
const check = (n, ok, x = '') => { ok ? pass++ : fail++; if (!ok) console.log(`FAIL ${n} ${x}`); };
const sum = a => a.reduce((x, y) => x + y, 0);
const hit = (g, id) => { g.phase = 'flight'; const p = g.L.byId[id]; g.window(p); return g.drain().find(e => e.t === 'win'); };

const g = new Valo({ seed: 5 });
const owned = Object.values(g.own).flat().sort((a, b) => a - b);
check('every stack belongs to exactly one paying window', owned.length === 13 && owned.every((k, i) => k === i), owned.join());
check('the POTTI opens the middle stack alone', g.own.w4.join() === '6');
check('a run opens on the choice of hand, with nothing in play', g.phase === 'choose' && !g.canPull && g.hands().length === 2);
check('the long hand costs its coins and gives its tickets', g.buyHand('long') && g.coins === 2 && g.hand === 14 && g.tickets === 3 && g.phase === 'idle');
{ const w = g.worth('w3'), under = g.own.w3.reduce((a, k) => a + g.pot[k], 0), c = g.coins, ev = hit(g, 'w3');
  check('a window pays its number and its stacks', w === 1.5 + under && ev.pay === w && g.coins === c + w && g.own.w3.every(k => g.pot[k] === 0)); }
{ const h = g.hand, c = g.coins; hit(g, 'w8'); check('R gives the coin back to the hand, not a markka', g.hand === h + 1 && g.coins === c); }
{ const a = new Valo({ seed: 6 }); a.buyHand('long'); const h = a.hand, s = a.run.shots; a.onBoard({ t: 'foul' }); check('a foul gives the coin back', a.hand === h + 1 && a.run.shots === s - 1); }
{ const a = new Valo({ seed: 7 }); a.coins = 0; check('with no money the barman stands you a hand', a.hands().some(h => h.id === 'pity' && h.ok) && a.buyHand('pity') && a.hand === D.HANDS.pity.coins); }
{ const a = new Valo({ seed: 8 }); a.coins = 30; a.deposit(20); check('the till takes money and will not give it back', a.till === 20 && a.coins === 10 && a.deposit(-5) === 0 && a.till === 20);
  a.round = 1; a.hand = 0; a.settle(); check('interest is paid on the till at the end of a round', a.till === 22 && a.round === 2 && a.phase === 'choose'); }
{ const a = new Valo({ seed: 9 }); a.coins = 100; a.deposit(60); const t = a.tickets; a.pay();
  check('paying early pays tickets, opens the lock and rings the phone', a.lock === 2 && a.tickets === t + 6 && a.phase === 'phone' && a.calls.length === 3 && a.till === 60 - D.TABS[0]);
  check('nothing can be bought or dealt twice', a.takeDeal(a.calls[0]) && !a.takeDeal('tickets') && a.phase === 'choose'); }
{ const a = new Valo({ seed: 10 }); a.round = 3; a.hand = 0; a.till = 10; a.coins = 5; a.settle();
  check('the third round ends with the tab due', a.phase === 'due' && a.doomed && !a.pay()); check('short, the floor opens', a.fall() && a.phase === 'fell');
  const b = new Valo({ seed: 10 }); b.round = 3; b.till = b.tab - 2; b.coins = 5; b.settle(); check('money in the pocket still counts until you give up', !b.doomed && !b.fall()); }
for (const c of D.CHARMS) { const a = new Valo({ seed: 3 }); a.tickets = 20; a.offers = [c.id]; const before = JSON.stringify(a.rules); check(`${c.id} can be bought and bends a rule`, a.buy(c.id) && JSON.stringify(a.rules) !== before && a.sell(c.id) && JSON.stringify(a.rules) === before); }
// ── Toko's coin ──
const his = (o = {}) => { const a = new Valo({ seed: 12 }); a.round = 2; a.coins = 40; a.buyHand('long'); a.risk = 20; a.black = true; Object.assign(a, o); return a; };
{ let first = 0, later = 0, late = 0; for (let s = 0; s < 200; s++) { const a = new Valo({ seed: s }); a.buyHand('long'); if (a.blackAt != null) first++; a.phase = 'choose'; a.round = 3; a.coins = 20; a.buyHand('short'); if (a.blackAt != null) later++; if (a.blackAt > 5 || a.blackAt < 2) late++; }
  check('never in the first round, always met by the third', first === 0 && later === 200, `${first} ${later}`); check('it turns up after a third of the hand and before the last coin', late === 0); }
{ const a = his(); const pot = sum(a.pot); a.window(a.L.byId.w3); check('in a paying window it takes what is not banked, and pays nothing', a.coins === 40 - 14 - 20 && a.risk === 0 && !a.black && sum(a.pot) === pot && a.run.taken === 20); }
{ const a = his({ risk: 0 }); a.window(a.L.byId.w3); check('it cannot take what you brought with you', a.coins === 26); }
{ const a = his(), t = a.tickets, pot = sum(a.pot); a.intoPot(3, 0); check('a miss pays a ticket and his coin does not join the pot', a.tickets === t + 1 && a.coins === 26 && sum(a.pot) === pot && !a.black); }
{ const a = his(); a.window(a.L.byId.w8); check('R is safe', a.coins === 26 && a.run.dodged === 1); }
{ const a = his(); a.pull(0.5); for (let i = 0; i < 90 && a.board.inLane(a.board.coins[0]); i++) a.update(1 / 30); a.nudge(1, 0); a.nudge(1, 0); a.nudge(1, 0); check('a tilt is no way out', a.run.taken === 20 && !a.black); }
{ const a = his(); check('the till is shut while it is in the slot', a.deposit(10) === 0 && !a.tillOpen); a.black = false; a.blackAt = null; const h = a.hand; check('banking mid-round costs a coin and covers the winnings first', a.deposit(12) === 12 && a.hand === h - 1 && a.risk === 8 && a.atStake === 8); }
{ const a = his(); a.charms = ['sock', 'cat']; a.recompute(); const t = a.tickets; check('Money Sock halves it and Black Cat pays more', a.atStake === 10 && (a.intoPot(1, -20), a.tickets === t + 3)); }
{ const S = ['regular', 'careless'].map(k => { let n = 0; for (let s = 0; s < 40; s++) n += play(700 + s, POLICIES[k]).run.taken; return n; }); check('knowing how to miss is worth something', S[0] < S[1], S.join(' ')); }
{ const a = new Valo({ seed: 3 }); a.charms = ['elbow']; a.recompute(); check('Sharp Elbow takes the stack on each side', a.takes('w4').join() === '5,6,7'); }
{ const a = new Valo({ seed: 3 }); a.feed(500); check('house coins never overfill a stack', a.pot.every(n => n === FACE.COL_MAX)); }
{ const a = play(42, POLICIES.regular), b = play(42, POLICIES.regular); check('a run is its seed', a.run.won === b.run.won && a.lock === b.lock && sum(a.pot) === sum(b.pot)); }
check('the base machine is untouched', new Pajatso({ seed: 1 }).L.mods.wobble === 5 && new Pajatso({ seed: 1 }).pottiNow === 19);
const html = readFileSync(new URL('../valomerkki.html', import.meta.url), 'utf8'), base = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
check('the page asks for the token the base page does', html.match(/js\/valo\/main\.js(\?v=\d+)/)?.[1] === base.match(/js\/classic\/main\.js(\?v=\d+)/)?.[1]);
check('the live base page has no door to this one yet', !base.includes('valomerkki'));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
