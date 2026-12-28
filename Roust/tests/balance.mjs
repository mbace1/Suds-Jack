// Many bot runs, spread over the machine's cores.
//   node Roust/tests/balance.mjs run <version> <skill> <runs> <out.json>     node Roust/tests/balance.mjs table <folder>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const [, , what, a, b, c, d] = process.argv, LIMIT = 1800;
if (what === 'part') {
  const { mapBot } = await import('./bot.mjs'); process.on('message', seed => { if (seed === null) process.exit(); let out; try { const s = mapBot(a, seed, +b, LIMIT, 6), by = s.stats.hurtBy; out = { seed, end: s.state === 'won' ? 'won' : s.state === 'dead' ? 'died' : 'time', floor: s.stats.floor, min: s.time / 60, pills: s.taken.length, hits: s.stats.hits, earned: s.stats.earned, spent: s.stats.spent, by }; } catch (e) { out = { seed, end: 'crash', floor: 0, error: String(e.stack).slice(0, 400) }; } process.send(out); }); process.send(null);
} else if (what === 'run') {
  const runs = Math.max(1, Math.min(2000, parseInt(c, 10) || 1)), out = [], me = fileURLToPath(import.meta.url); let next = 1;
  await Promise.all(Array.from({ length: Math.min(runs, os.availableParallelism()) }, () => new Promise((ok, no) => { const w = fork(me, ['part', a, b]); w.on('message', m => { if (m) out.push(m); w.send(next <= runs ? next++ : null); }); w.on('exit', n => n ? no(new Error(`a worker stopped with ${n}`)) : ok()); })));
  out.sort((p, q) => p.seed - q.seed); fs.writeFileSync(d, JSON.stringify({ version: a, skill: +b, runs: out })); console.log(line({ version: a, skill: +b, runs: out })); const bad = out.filter(r => r.end === 'crash'); for (const r of bad) console.error(`seed ${r.seed}: ${r.error}`); if (bad.length) process.exit(1);
} else {
  const files = fs.readdirSync(a, { recursive: true }).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(a, f)))).sort((p, q) => p.version.localeCompare(q.version) || p.skill - q.skill);
  console.log('## How bot runs go\n\nThe spread after a win rate is where the true rate most likely lies (95 in 100). Bots show whether it is fair, not whether it is fun.\n\n| Version | Skill | Runs | Wins | Out of time | Died on floor 1 · 2 · 3 · 4 · 5 · 6 | Minutes | Pills | Hits a minute | Worst enemies |\n|---|---|---|---|---|---|---|---|---|---|'); for (const f of files) console.log(line(f));
}
function line({ version, skill, runs }) {
  const ok = runs.filter(r => r.end !== 'crash'), n = ok.length || 1, w = ok.filter(r => r.end === 'won').length, avg = k => ok.reduce((s, r) => s + r[k], 0) / n, z = 1.96, p = w / n, m = (p + z * z / 2 / n) / (1 + z * z / n), e = z * Math.sqrt(p * (1 - p) / n + z * z / 4 / n / n) / (1 + z * z / n), pc = v => Math.round(Math.max(0, v) * 100), by = {};
  for (const r of ok) for (const k in r.by) by[k] = (by[k] || 0) + r.by[k]; const all = Object.values(by).reduce((s, v) => s + v, 0) || 1;
  return `| ${version} | ${skill} | ${runs.length} | ${pc(p)}% (${pc(m - e)}–${pc(m + e)}) | ${pc(ok.filter(r => r.end === 'time').length / n)}% | ${[1, 2, 3, 4, 5, 6].map(f => ok.filter(r => r.end === 'died' && r.floor === f).length).join(' · ')} | ${avg('min').toFixed(1)} | ${avg('pills').toFixed(0)} | ${(avg('hits') / Math.max(0.1, avg('min'))).toFixed(1)} | ${Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => `${k} ${pc(v / all)}%`).join(', ')} |`;
}
