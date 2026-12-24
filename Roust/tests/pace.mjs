// Not a pass/fail: how long an endless run lasts.  node Roust/tests/pace.mjs [version] [skill]
import { bot } from './bot.mjs';
const [, , v = 'simple', skill = 0.6] = process.argv, a = [1, 2, 3, 4, 5, 6].map(i => bot(v, i, +skill, true, 300)), n = a.map(s => s.wave + 1).sort((x, y) => x - y);
console.log(`${v} at skill ${skill}: waves ${n.join(' ')}, ${a.filter(s => s.state === 'dead').length}/6 died, ${Math.round(a.reduce((q, s) => q + s.time, 0) / 6)} s, hits ${Math.round(a.reduce((q, s) => q + s.stats.hits, 0) / 6)}, transformed ${a.filter(s => s.forms.length).length}/6`);
