// Not a pass/fail: how far a bot gets on the map.  node Roust/tests/pace.mjs [version] [skill]
import { mapBot } from './bot.mjs';
const [, , v = 'simple', skill = 0.6] = process.argv, a = [1, 2, 3, 4, 5, 6].map(i => mapBot(v, i, +skill, 420)), avg = f => Math.round(a.reduce((q, s) => q + f(s), 0) / a.length);
console.log(`${v} at skill ${skill}: floors ${a.map(s => s.floor.n).join(' ')}, ${a.filter(s => s.state === 'dead').length}/6 died, ${avg(s => s.time)} s, ${avg(s => s.time / Math.max(1, s.stats.bosses))} s a floor, ${avg(s => s.taken.length)} pills, ${avg(s => s.stats.hits)} hits, ink left ${avg(s => s.ink)}`);
