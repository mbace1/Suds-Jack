// The instrument behind the door prices, never a gate: bots of three skills
// play whole runs. node test/vaults.mjs sharp|casual|heavy [runs] [free]
// `free` opens every door, to see what each vault pays by itself.
import { Vaults, VAULTS } from '../js/slayer/vault.js?v=11';
import { makeRng } from '../js/rng.js?v=11';
const [who = 'casual', runs = '20', free] = process.argv.slice(2);
const AIM = { sharp: () => 0.3, casual: (t, r) => 0.42 + 0.26 * Math.sin(t * 0.9 + r), heavy: () => 0.75 }[who];
export function machine(g, r) {
  let n = 0; const ph = r.range(0, 6), tapAt = 1.3 + r.range(0, 2), off = who === 'sharp' ? 0.05 : 0.35;
  while (g.stage !== 'done' && n++ < 12000) {
    if (g.canPull) g.pull(r.range(0.2, 0.9));
    g.aim = AIM(g.t, ph);
    if (g.stage === 'pour') { g.steer(g.token.x / 20 + Math.sin(n * 0.05) * off); if (!g.queue.length && g.waitT > 1.5) g.shove(); }
    if (g.stage === 'avalanche' && n % (who === 'sharp' ? 6 : 10) === 0) g.tap();
    if (g.stage === 'wheel' && g.t > tapAt) g.tap();
    g.update(1 / 30); g.drain();
  }
  return { total: g.total, secs: n / 30, token: g.tokenOut, prize: g.prize?.n ?? 0 };
}
const pays = VAULTS.map(() => []), out = VAULTS.map(() => 0); let slain = 0, secs = 0;
for (let s = 1; s <= +runs; s++) {
  const V = new Vaults({ seed: s * 7919 }), r = makeRng(s);
  for (;;) {
    const m = machine(V.machine(), r); pays[V.depth].push(m.total); secs += m.secs; V.take(m.total);
    if (free) V.bank = 1e9;
    if (!V.pay()) { out[V.depth]++; break; }
    if (V.last) { slain++; break; }
    V.enter(r.pick(V.offer()));
  }
}
const q = (a, f) => a.length ? Math.round([...a].sort((x, y) => x - y)[Math.floor(f * (a.length - 1))]) : '-';
console.log(who, `slain ${slain}/${runs}`, 'fell at', out.join(' '), `${(secs / runs / 60).toFixed(1)} min a run`);
pays.forEach((a, i) => console.log(`  vault ${i + 1} price ${VAULTS[i].price}: 20% ${q(a, 0.2)} median ${q(a, 0.5)} 80% ${q(a, 0.8)} (${a.length})`));
