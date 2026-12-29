// THE SKY HAS A RULE (v6.14, js/sky.js) and THE STREET HAS PEOPLE (js/life.js). Bare node.
//   node toko-move/test/sky.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
const K = await import('../js/sky.js'), L = await import('../js/life.js'), J = await import('../js/journey.js'), R = await import('../js/runs.js'), W = await import('../js/walkpath.js'), { play } = await import('./bots.mjs');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const pack = JSON.parse(readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')), net = J.network(buildRealHelsinki(pack));
const s = (weather, more = {}) => ({ run: { trips: true, kit: true, skin: 'day', ...more.run }, weather, mods: more.mods || {} }), walk = [{ kind: 'walk' }], ride = [{ kind: 'ride' }], both = [{ kind: 'walk' }, { kind: 'ride' }];
ok(K.skyFor(s('clear'), walk) === null && K.skyFor(s('fog'), walk) === null, 'dry streets ask nothing');
ok(K.skyFor(s('rain'), ride).eur > 0 && K.skyFor(s('rain'), walk).eur < 0 && K.skyFor(s('rain'), both).eur < 0, 'rain: a box that rides all the way is dry, one that is walked is not');
ok(K.skyFor(s('snow'), walk).eur > 0 && K.skyFor(s('snow'), walk).slip && K.skyFor(s('snow'), ride) === null, 'snow pays whoever walks, at a risk');
ok(K.skyFor(s('rain', { run: { skin: 'night' } }), walk).chip === K.RULES.night.chip.walk[0], 'after eleven the dark is the rule, whatever falls');
ok(K.skyFor(s('rain', { mods: { dry: true } }), walk) === null && !K.skyFor(s('snow', { mods: { dry: true } }), walk).slip, 'wool socks: no wet box, no slip');
ok(K.skyFor({ run: {}, weather: 'rain', mods: {} }, walk) === null, 'only on the runs with a bag');
let slips = 0; for (let i = 0; i < 4000; i++) { const y = K.skyComes(s('snow'), walk, L.hash(`x${i}`)); if (y.slip) { slips++; assert.equal(y.eur, 0); assert.equal(y.time, 120); } } ok(Math.abs(slips / 4000 - .25) < .03, `1 in 4 is 1 in 4 (${(slips / 40).toFixed(1)}%)`);
// what the button said is what happens: the fee and the clock move by it, once a trip
let seen = 0, wrong = []; for (const id of ['medium', 'hard', 'evening', 'night']) for (let seed = 1; seed <= 25; seed++) for (const o of play(J, net, R.withTrips(R.withKit(R.withDetours(R.RUNS.find(r => r.id === id)))), seed, 'planner').outs || []) for (const y of o.sky || []) { seen++; if (!(y.slip ? y.time === 120 && !y.eur : y.eur && !y.time)) wrong.push(y); }
ok(seen > 40 && !wrong.length, `it happens in play, and does what it said (${seen} times in 100 shifts)`);
ok(K.SKY_LINES.every(([en, fi]) => en && fi && en.length <= 122 && fi.length <= 122), 'every line in both languages');
// the window: the ride's own stops, by name, and it stands at each when the ride does
const stops = [{ name: 'A', at: 0 }, { name: 'B <1>', at: .2 }, { name: 'C', at: 1 }];
ok([0, .2, 1].map(t => Math.abs(L.slideOf(stops, t))).join() === `0,${L.SPACING},${2 * L.SPACING}`, 'the window stands at a stop exactly when the tram does');
for (const car of ['tram', 'metro', 'night']) for (const fmt of ['916', '169']) { const at = { car, fmt, stops, sky: car === 'night' ? 'night' : 'rain', seed: 1, number: '7' }, v = L.windowSvg(at) + stops.map((_, i) => L.windowPart(at, i).join('')).join(''); assert.ok(v.includes('>A<') && v.includes('B &lt;1&gt;') && !v.includes('NaN') && !v.includes('undefined'), `${car} ${fmt}`); }
const again = () => L.windowPart({ car: 'tram', fmt: '916', stops, seed: 1 }, 1).join(''); ok(again() === again(), 'the same ride looks the same twice, in every car');
const crowd = sky => Array.from({ length: 60 }, (_, i) => L.person(i, sky)).join(''), count = (t, x) => t.split(x).length; ok(count(crowd('rain'), 'Q6 -132') > 20 && count(crowd('clear'), 'Q6 -132') === 1, 'umbrellas in the rain, and only then');
// a walk follows streets, and beyond the street map the tram's
const roads = JSON.parse(readFileSync(new URL('../cities/ground/helsinki-streets.json', import.meta.url), 'utf8')).roads, g = W.buildGraph(W.withTrams(roads, pack.lines.filter(l => l.mode === 'TRAM' && l.path?.length > 1).map(l => l.path))), drawn = net.walks.filter(w => W.walkPath(g, net.nodes.get(w.a), net.nodes.get(w.b))).length;
ok(drawn >= 28, `${drawn} of ${net.walks.length} walks follow real streets`);
console.log(`sky: ${n} checks passed`);
