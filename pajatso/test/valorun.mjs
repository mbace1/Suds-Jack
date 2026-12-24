// THE INSTRUMENT for VALOMERKKI, never a gate: bots play whole runs.
//   node pajatso/test/valorun.mjs [runs] [policy]
// random   pulls anywhere, buys nothing            (someone who has just sat down)
// shopper  pulls anywhere, buys what it can afford (charms without aim)
// aimer    aims at the window worth most, buys nothing (aim without charms)
// regular  aims and buys                            (somebody who knows the place)
import { Valo, CHARM, DATA as D } from '../js/valo/run.js?v=11';
import { makeRng } from '../js/rng.js?v=11';

// where each window is on the lever, and how often a coin sent there arrives
export const AIM = { w1: [0.0, 0.66], w2: [0.1, 0.42], w3: [0.29, 0.52], w4: [0.34, 0.11], w5: [0.59, 0.43], w6: [0.72, 0.39], w7: [0.88, 0.46] };
const bestAim = g => Object.entries(AIM).map(([id, [p, k]]) => [p, k * g.worth(id)]).sort((a, b) => b[1] - a[1])[0][0];
const LIKE = ['steady', 'brass', 'elbow', 'cheap', 'round', 'roll', 'spare', 'pint', 'file', 'jar', 'red', 'book'];
const shop = g => { for (;;) { const id = g.offers.filter(o => o && g.canBuy(o)).sort((a, b) => LIKE.indexOf(a) - LIKE.indexOf(b))[0]; if (!id) return; g.buy(id); } };
export const POLICIES = {
  random: { power: (g, r) => r.next(), shop: null },
  shopper: { power: (g, r) => r.next(), shop },
  aimer: { power: bestAim, shop: null },
  regular: { power: bestAim, shop },
};
export function play(seed, pol, limit = 4000) {
  const g = new Valo({ seed }), r = makeRng(seed ^ 77);
  for (let i = 0; i < limit && !['won', 'fell'].includes(g.phase); i++) {
    g.drain();
    if (g.phase === 'idle') { g.pull(pol.power(g, r)); g.finish(); continue; }
    if (g.phase === 'phone') { g.takeDeal(g.calls.find(c => ['greed', 'overtime', 'tickets', 'rate'].includes(c)) ?? g.calls[0]); continue; }
    pol.shop?.(g);
    if (g.phase === 'due') { g.deposit(g.coins); if (!g.pay()) g.fall(); continue; }
    // pays early when it can and still afford a long hand; else keeps the stake and banks the rest
    if (g.till + g.coins >= g.tab + 14) { g.deposit(g.tab - g.till); g.pay(); continue; }
    if (g.coins > 14) g.deposit(g.coins - 14);
    g.buyHand(pol.shop && g.coins < 14 && g.coins >= 7 ? 'short' : g.coins >= 14 ? 'long' : g.coins >= 7 ? 'short' : 'pity');
  }
  return g;
}
if (process.argv[1].endsWith('valorun.mjs')) {
  const n = Number(process.argv[2] ?? 150), only = process.argv[3];
  for (const [name, pol] of Object.entries(POLICIES)) {
    if (only && only !== name) continue;
    const past = [0, 0, 0]; let shots = 0, won = 0, rounds = 0, big = 0;
    for (let s = 0; s < n; s++) { const g = play(1000 + s, pol); for (let k = 0; k < 3; k++) if (g.lock > k + 1) past[k]++; shots += g.run.shots; won += g.run.won; big += g.run.biggest; }
    console.log(`${name.padEnd(8)} opens lock 1/2/3: ${past.map(x => `${Math.round(100 * x / n)}%`.padStart(4)).join(' ')} · ${(won / shots).toFixed(2)} mk a coin · ${(shots / n).toFixed(0)} coins a run · biggest ${(big / n).toFixed(0)}`);
  }
}
