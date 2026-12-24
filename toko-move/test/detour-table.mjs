// The numbers behind the detours, to read rather than to pass: a rung over many
// shifts for each test player, with the knobs of runs.js tried from the command
// line. Not a gate (detours.mjs is).
//   node toko-move/test/detour-table.mjs [shifts] [players] ['{"deadline":1.1,"express":{"fee":2,"clock":0.6}}'] ['{"n":3}'] [memory: new|known]
import fs from 'node:fs';
import * as J from '../js/journey.js';
import { RUNS, withDetours } from '../js/runs.js';
import { DETOURS } from '../js/detours.js';
import { play, lossOf, BOTS } from './bots.mjs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const [N = 200, who = 'careful,planner,yes,greedy,express', top = '{}', per = '{}', mem = 'new'] = process.argv.slice(2);
BOTS.express = (c, s) => c.kind === 'dispatch' && !c.fork && !c.rival && c.options[2]?.way ? 2 : BOTS.careful(c, s);
BOTS.canny = (c, s) => c.kind === 'dispatch' && !c.fork && !c.rival && c.options[2]?.way && !c.options[2].way.late ? 2 : BOTS.planner(c, s);
const memory = mem === 'known' ? { met: Object.fromEntries(DETOURS.map(d => [d.id, 1])) } : null;
for (const r of RUNS.slice(1)) { const w = withDetours(r), run = { ...w, ...JSON.parse(top), detours: { ...w.detours, ...JSON.parse(per) } };
  for (const b of who.split(',')) { const t = { won: 0, clock: 0, eur: 0, offers: 0, fit: 0, yes: 0, there: 0, back: 0, word: 0, lost: 0, xp: 0, xok: 0, taps: 0, min: 0, opened: 0 };
    for (let k = 1; k <= +N; k++) { let ex = false; const { s, steps } = play(J, net, run, 1000 + k * 37, b, { memory, watch: c => { if (c.state === 'detour') { t.offers++; if (c.detour.fits) t.fit++; } },
      after: (x, s) => { if (x.detour) t[x.detour] = (t[x.detour] || 0) + 1; if (s.detour?.fresh) { t.word++; } if (x.opened) t.opened++; if (x.reveal?.lost) t.lost++; if (x.express) t.xp++, ex = true; if (x.delivered) { if (ex && !x.delivered.late) t.xok++; ex = false; } if (x.reveal?.lost || x.reveal?.sold) ex = false; } });
      const l = lossOf(s); if (!l) t.won++; if (l === 'clock') t.clock++; t.eur += s.score; t.taps += steps; t.min += s.clock / 60; }
    const a = x => (x / N).toFixed(1); console.log(`${run.id.padEnd(6)} ${b.padEnd(8)} clears ${(100 * t.won / N).toFixed(0).padStart(3)}% clock-loss ${t.clock}  €${(t.eur / N).toFixed(0)}  offers ${a(t.offers)} (${(100 * t.fit / (t.offers || 1)).toFixed(0)}% fit)  there ${a(t.there)} back ${a(t.back)} word ${a(t.word)} lost ${a(t.lost)} opened ${a(t.opened)}  express ${a(t.xp)} on time ${t.xp ? (100 * t.xok / t.xp).toFixed(0) : '-'}%  taps ${a(t.taps)} min ${a(t.min)}`); } }
