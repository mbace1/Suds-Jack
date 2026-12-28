// The instrument for the pachinko boards, never a gate: the lever swept across
// a whole fever on each. node test/boards.mjs [board|old] [seeds] [dump.json]
import { Slayer, T } from '../js/slayer/run.js?v=11';
import { BOARDS } from '../js/slayer/boards.js?v=11';
import { writeFileSync } from 'node:fs';
const [which, seeds = '4', dump] = process.argv.slice(2), at = []; // at: where each aim comes down, 58 bu up
for (const id of which ? [which] : ['old', ...Object.keys(BOARDS)]) {
  let best = [0, 0]; const jam = {}; const tr = []; console.log(`${id}   aim  START  flap  cups  jackpots  hopper  mult  rattles`);
  for (let a = 0; a <= 1.001; a += 0.1) { // a row is one aim, held for the whole fever
    const n = { start: 0, attacker: 0, cup: 0, potti: 0, hop: 0, mult: 0, rattle: 0 };
    for (let s = 1; s <= +seeds; s++) {
      const g = new Slayer({ seed: s, rules: { ...T, board: id } }); g.stage = 'transform'; g.t = 0; let k = 0;
      while (g.stage !== 'pour' && k++ < 2000) {
        g.aim = a; g.update(1 / 30); for (const c of g.board.coins) if (c.y < 60 && c.y > 56 && c.vy < 0 && c.x > -26.5) (at[Math.round(a * 10)] ??= []).push(c.x);
        for (const e of g.drain()) { if (e.t === 'start') n.start++; if (e.t === 'ball') n[e.kind === 'attacker' ? 'attacker' : e.kind === 'potti' ? 'potti' : 'cup']++; if (e.t === 'rattle') { n.rattle++; const k = `${Math.round(e.x)},${Math.round(e.y)}`; jam[k] = (jam[k] ?? 0) + 1; } }
        if (dump && s === 1) for (const c of g.board.coins) tr.push([+c.x.toFixed(1), +c.y.toFixed(1), +a.toFixed(1)]);
      }
      n.hop += g.poured; n.mult += g.mult; if (dump && a === 0 && s === 1) globalThis.L = g.L;
    }
    const q = v => (v / +seeds).toFixed(1).padStart(6); if (n.hop > best[1]) best = [a, n.hop];
    console.log(`      ${a.toFixed(1)} ${q(n.start)}${q(n.attacker)}${q(n.cup)}${q(n.potti)}   ${q(n.hop)}${q(n.mult)}${q(n.rattle)}   x ${Math.round((at[Math.round(a * 10)] ?? [0]).reduce((x, y) => x + y, 0) / (at[Math.round(a * 10)]?.length ?? 1))}`);
  }
  console.log(`   best aim ${best[0].toFixed(1)}; coins stood still at ${Object.entries(jam).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `(${k})×${v}`).join(' ')}`);
  if (dump) writeFileSync(dump, JSON.stringify({ pins: L.pins, segs: [...L.segs, ...(L.movers ?? [])], pockets: L.pockets, mills: L.windmills, tr }));
}
