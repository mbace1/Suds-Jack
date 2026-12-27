// WITHOUT SIDE TRACKS, NOTHING MOVED (v4.0). A run that has no `detours` (MORNING, the long
// shift, the missions, the daily and the week) deals the same cards for the same money
// as v3.31 did: two thousand shifts, down to one number.
//
// The number changes when the base game is changed ON PURPOSE (a clock, a fee, a card,
// the weekday network): then run this with --print, and say so in VERSIONS.md.
//   node toko-move/test/detours-off.mjs [--print] [root of another tree]
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { play } from './bots.mjs';
const root = process.argv.slice(2).find(a => !a.startsWith('--')), here = f => root ? pathToFileURL(path.resolve(root, 'toko-move', f)).href : new URL(`../${f}`, import.meta.url).href;
const J = await import(here('js/journey.js')), { RUNS, LONG, BY_ID } = await import(here('js/runs.js')), M = await import(here('js/missions.js')), { buildRealHelsinki } = await import(here('js/real-helsinki.js'));
const net = J.network(buildRealHelsinki(JSON.parse(readFileSync(new URL(here('cities/helsinki.json')), 'utf8'))));
// NIGHT has its own number since v4.3: its people, parcels and stories are its own (late.js), so its shifts moved
// on purpose. Both moved again in v6.0: a parcel is a mystery box, and food is HARD LIFE's.
const PIN = { day: '37b391ed874bdc3a', night: '006bc2df89dc904e' };
const hs = { day: createHash('sha256'), night: createHash('sha256') }; let n = 0;
for (const run of [...RUNS.filter(r => r.id !== 'evening'), LONG, ...M.MISSIONS.map(m => M.missionRun(BY_ID[m.base || 'medium'], m, 3))]) for (let k = 1; k <= 45; k++) for (const who of ['careful', 'greedy', 'nosy', 'left']) {
  const { s } = play(J, net, run, 500 + k * 29, who); n++;
  hs[run.skin === 'night' ? 'night' : 'day'].update(JSON.stringify([run.id, s.log.map(e => [e.at, e.kind, e.label, e.price]), s.results, s.score, s.done, s.late, s.strikes, s.sold, s.perks, s.clock, !!s.failed])); }
for (const k of ['day', 'night']) { const got = hs[k].digest('hex').slice(0, 16);
  if (process.argv.includes('--print')) console.log(k, got); else if (got !== PIN[k]) { console.log(`  FAIL a ${k} shift without side tracks moved (${got}, expected ${PIN[k]})`); process.exitCode = 1; } else console.log(`  ok   a ${k} shift without side tracks is the one it was`); }
if (!process.argv.includes('--print')) console.log(`  ${n} shifts`);
