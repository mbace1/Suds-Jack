#!/usr/bin/env node
// probe.mjs — scripts/probe.mjs (v195), in bare node: it measures what it says, and the same thing twice.
//
// Usage: node test/probe.mjs           (exit 1 on any failure)
import { TUNING as T } from '../js/tuning.js?v=199';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MOVES, run, report } from '../scripts/probe.mjs';

let failed = 0, passed = 0;
const check = (claim, ok, detail = '') => { if (ok) { passed++; return; } failed++; console.log(`  ✗ ${claim}${detail ? ` — ${detail}` : ''}`); };
const O = { world: 5, seed: 4096, skill: 'average', shape: 'landscape', cap: 45, lives: 99 }, a = run(O), b = run(O);
check('the same run twice is the same to the last number', JSON.stringify(a) === JSON.stringify(b));
check('bodies come, and most have a life with an end', a.bodies.length > 10 && a.bodies.filter((x) => x.t1 > x.t0).length > a.bodies.length / 2, `${a.bodies.length}`);
check('a wave\'s times are of its own length', a.waves.length > 1 && a.waves.every((q) => q.none <= q.thin + 1e-9 && q.thin <= q.t + 1e-9 && q.peak * q.t >= q.alive - 1e-6), JSON.stringify(a.waves[0]));
check('weapons are held for all of the time', Math.abs(a.holds.reduce((s, h) => s + h.t, 0) - 45) < 1.5, String(a.holds.reduce((s, h) => s + h.t, 0)));
check('every move named is a gel\'s', Object.keys(MOVES).every((k) => T.species[k]));
const text = report([a], { ...O, seeds: 1 });
check('its report has the four tables and no hole in it', ['THE FLOOR', 'THE SIDES', 'THE GELS', 'THE WEAPONS'].every((h) => text.includes(h)) && !/NaN|undefined|Infinity/.test(text), text.match(/.*(NaN|undefined|Infinity).*/)?.[0]);
{ const at = (n) => spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/probe.mjs', import.meta.url)), '--worlds', '1,2', '--seeds', '1', '--cap', '20', '--workers', n], { encoding: 'utf8' }).stdout;
  const one = at('1'), two = at('2'); check('one worker or two, the numbers are the same', one.length > 500 && one === two, `${one.length} and ${two.length}`); }
console.log(failed ? `✗ probe: ${failed} of ${failed + passed} checks failed` : `✔ probe: ${passed} checks`);
process.exit(failed ? 1 : 0);
