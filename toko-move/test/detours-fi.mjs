// The detours in Finnish, as a shift deals them: no line falls through to English,
// and no blank is left in one.   node toko-move/test/detours-fi.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.location = { search: '?lang=fi', href: 'http://x/?lang=fi' };
const { tr } = await import('../js/lang.js'), J = await import('../js/journey.js'), { RUNS, withDetours } = await import('../js/runs.js'), { DETOURS } = await import('../js/detours.js'), { play } = await import('./bots.mjs'), { buildRealHelsinki } = await import('../js/real-helsinki.js');
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')))), names = new Set([...net.nodes.keys()].map(id => net.name(id)));
const bad = new Set(), ok = new Set(), look = t => { if (!t || names.has(t) || /^[+−€\d :×.]+$/.test(t)) return; const f = tr(t); if (f === t || /\{\w+\}/.test(f)) bad.add(t); else ok.add(`${t}\n    ${f}`); };
for (const r of RUNS.slice(1)) for (let k = 1; k <= 120; k++) for (const who of ['yes', 'nosy', 'planner']) for (const memory of [null, { met: Object.fromEntries(DETOURS.map(d => [d.id, 1])), cold: DETOURS.filter((d, i) => i % 2 === k % 2).map(d => d.id) }])
  play(J, net, withDetours(r), k * 19, who, { memory, watch: (c, s) => { if (!(c.state === 'detour' || c.state === 'place' || s.detour?.on)) return; look(c.text); if (c.kind !== 'route') look(c.at);
    for (const o of c.options) { look(o.label); for (const x of [o.stakes?.sure, o.stakes?.win, o.stakes?.lose, o.stakes?.odds].flat()) look(x); } }, after: r => { if (r.detour) look(r.reveal?.say); } });
if (process.argv[2]) console.log([...ok].filter(x => x.length > 60).slice(0, +process.argv[2]).join('\n'));
assert.equal(bad.size, 0, [...bad].slice(0, 12).join('\n')); console.log(`detours-fi: ${ok.size} lines, all of them in Finnish`);
