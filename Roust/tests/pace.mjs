// Not a pass/fail: how runs go for bots of different skill.  node Roust/tests/pace.mjs [version] [skills] [runs] [seconds]
import { mapBot } from './bot.mjs';
const [, , v = 'simple', skills = '0.3,0.6,0.9', runs = 6, limit = 1500] = process.argv;
for (const skill of skills.split(',')) {
  const a = Array.from({ length: +runs }, (_, i) => mapBot(v, i + 1, +skill, +limit, 6)), avg = (f, d = 0) => (a.reduce((q, s) => q + f(s), 0) / a.length).toFixed(d), by = {}; for (const s of a) for (const k in s.stats.hurtBy) by[k] = (by[k] || 0) + s.stats.hurtBy[k] / a.length;
  console.log(`${v} skill ${skill}: ${a.map(s => (s.state === 'won' ? 'WON' : s.state === 'dead' ? 'd' : 't') + s.stats.floor).join(' ')} | ${avg(s => s.time / 60, 1)} min, ${avg(s => s.time / Math.max(1, s.stats.floor))} s/floor, ${avg(s => s.taken.length)} pills, hits/min ${avg(s => s.stats.hits / s.time * 60, 1)}, healed ${avg(s => s.stats.healed)}, ink earned ${avg(s => s.stats.earned)} spent ${avg(s => s.stats.spent)}\n   hurt by ${Object.entries(by).sort((p, q) => q[1] - p[1]).map(([k, n]) => `${k} ${n.toFixed(0)}`).join(', ')}`);
}
