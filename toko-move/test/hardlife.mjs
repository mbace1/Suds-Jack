// HARD LIFE (v4.3, js/hardlife.js) in bare node: the moped run beside the ladder. The rent is owed from the
// start, the button tells the whole price of a road (minutes and cold), a layer does what its line says, it
// is all in Finnish, and none of it is on any other run.
//
//   node toko-move/test/hardlife.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.location = { search: '?lang=fi', href: 'http://x/?lang=fi' };
const { tr } = await import('../js/lang.js'), H = await import('../js/hardlife.js'), J = await import('../js/journey.js'), { moped } = await import('../js/moped.js'), { roadHtml } = await import('../js/road.js'), { NOTE_MAX } = await import('../js/app.js');
const { RUNS, ORDER, BESIDE, HARDLIFE, LONG, BY_ID, loadRuns, unlocked, starsFor, record } = await import('../js/runs.js'), { PERKS, perkPool, MISSIONS, missionRun } = await import('../js/missions.js'), { BOTS } = await import('./bots.mjs'), { buildRealHelsinki } = await import('../js/real-helsinki.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; };

// ── beside the ladder, open after DAY
ok(ORDER.join() === 'easy,medium,hard,evening,night' && !RUNS.includes(HARDLIFE) && BESIDE.join() === String(LONG) && BY_ID.hardlife === HARDLIFE, 'the ladder is the day, morning to night; HARD LIFE is parked: in the code, not on the title');
{ const s = mem(); record('easy', { delivered: 3, target: 3, late: 0, score: 10 }, s); const r = record('medium', { delivered: 4, target: 4, late: 0, score: 10 }, s); ok(!r.opened.includes('hardlife'), 'and nothing announces it'); }
const st = (score, delivered = 6) => starsFor(HARDLIFE, { delivered, target: 6, late: 1, score });
ok(st(-3) === 1 && st(0) === 2 && st(HARDLIFE.par) === 3 && st(40, 5) === 0, 'its stars are about the money: delivered it all, paid the moped, and some left');

// ── played: 200 shifts by five players
const words = new Set(), stat = {}, layers = new Set(), seenWays = new Set();
const main = (c, s) => (c.kind === 'route' ? c.options.findIndex(o => o.hop.way === 'main' && !o.hop.warm) : BOTS.careful(c, s));
const warm = (c, s) => { if (c.kind !== 'route') return BOTS.careful(c, s); const L = J.timeLeft(s), all = c.options.map((o, i) => ({ o, i })), fit = all.filter(({ o }) => o.price <= L && !o.stakes?.odds); return (fit.length ? fit : all).sort((a, b) => a.o.hop.chill - b.o.hop.chill || a.o.price - b.o.price)[0].i; };
let rides = 0, indoors = 0, twice = 0, warmOffer = 0, warmAt = 0;
for (const [who, bot] of Object.entries({ warm, main, careful: BOTS.careful, left: BOTS.left, greedy: BOTS.greedy })) { const score = []; let done = 0, paid = 0, third = 0, clock = 0;
  for (let k = 1; k <= 200; k++) { const s = J.newRun(net, HARDLIFE, 700 + k * 13, { memory: { runs: 4 } }); let g = 0; const to = [];
    assert.equal(s.score, -HARDLIFE.rent);
    while (s.phase !== 'end' && g++ < 300) { const c = J.card(net, s); assert.deepEqual(J.check(net, s), []);
      for (const x of [c.at, c.text, ...c.options.flatMap(o => [o.label, ...[o.stakes?.sure, o.stakes?.win, o.stakes?.lose, o.stakes?.odds].flat()])]) if (x) words.add(x);
      if (!to.length && g === 1) assert.ok(c.at === `Moped rent −€${HARDLIFE.rent}`, c.at);
      if (c.kind === 'route') { const hops = c.options.map(o => o.hop); rides++;
        assert.ok(hops.length === 3 && hops.every(h => h.kind === 'moped') && new Set(hops.map(h => h.way + !!h.warm)).size === 3 && hops.some(h => h.way === 'main' && !h.warm), 'three roads, one of them the main road');
        hops.forEach(h => seenWays.add(h.way)); if (s.chill >= 2) { warmAt++; if (hops.some(h => h.warm && h.step < 0 || h.warm && s.mods.warmer !== undefined)) warmOffer++; } }
      if (c.kind === 'perk') assert.equal(new Set(c.options.map(o => o.perk || o.label)).size === 3 && c.options.every(o => H.LAYER_IDS.some(id => PERKS[id].name === o.label)), true, 'three layers, no cash');
      if (c.kind === 'perk') for (const o of c.options) for (const [id, p] of Object.entries(PERKS)) if (o.label === p.name) { assert.ok(p.layer, id); layers.add(id); }
      const i = bot(c, s), hop = c.options[i].hop, at = s.clock, was = s.chill, r = J.choose(net, s, i); assert.ok(!r.error, r.error); if (r.reveal?.say) words.add(r.reveal.say);
      if (hop) { indoors += hop.indoors ? 1 : 0; const slip = r.reveal?.how === 'lose';
        assert.ok(slip ? s.clock - at > hop.price : s.clock - at === hop.price, `the button said ${hop.price}, the clock moved ${s.clock - at}`);
        assert.equal(hop.indoors ? s.chill < was || s.chill <= H.COLD.after : s.chill === was + hop.step, true); }
      assert.ok(s.chill >= 0 && s.chill < s.coldMax, 'the meter never stands full'); if (r.delivered) to.push(s.at); }
    if (new Set(to).size < to.length) twice++;
    if (!s.failed && s.done === HARDLIFE.target) { done++; score.push(s.score); paid += s.score >= 0; third += s.score >= HARDLIFE.par; } clock += s.clock / 60 / 200; }
  score.sort((a, b) => a - b); stat[who] = { done: done / 2, mid: score[score.length >> 1], paid: paid / 2, third: third / 2, clock: Math.round(clock) }; }
console.log('    ', JSON.stringify(stat));
ok(rides > 5000 && indoors > 100, `every button told the truth: ${rides} road cards, minutes and cold to the letter, ${indoors} of the rides taken by way of a stairwell`);
ok(seenWays.size === Object.keys(H.WAYS).length && layers.size === H.LAYER_IDS.length, `all ${seenWays.size} roads and all ${layers.size} layers come up`);
ok(warmOffer === warmAt && warmAt > 500, `cold hands are always offered a warm wall (${warmAt} cards)`);
ok(twice === 0, 'no two drops of a shift are in the same place');
ok(stat.main.done >= 97 && stat.warm.done >= 97, `plain riding finishes: the main road ${stat.main.done}%, the warm one ${stat.warm.done}%`);
ok([stat.main, stat.warm, stat.careful].every(x => Math.abs(x.mid) <= 5) && stat.warm.paid > 35 && stat.warm.paid < 75, `and ends about where it began, at nothing: medians €${stat.main.mid}, €${stat.warm.mid}, €${stat.careful.mid}; the moped is paid ${stat.warm.paid}% of the time`);
ok(stat.greedy.mid >= HARDLIFE.par && stat.greedy.done < 80 && stat.greedy.done > 35, `the money is in the express jobs, and so is the risk: greedy earns €${stat.greedy.mid} and finishes ${stat.greedy.done}%`);
ok(stat.main.clock > 45 && stat.main.clock < 90, `a shift is ${stat.main.clock} minutes of its clock`);

// ── a layer does what its line says
const at = (perks, set = {}) => { const s = J.newRun(net, HARDLIFE, 5); Object.assign(s, set); for (const p of perks) H.LAYERS[p].apply(s); return s; };
const road = (s, way) => { for (let r = 0; r < 4000; r++) { const o = H.waysOf(s, 1000, 'pasila', r * 7).find(x => x.way === way && !x.warm); if (o) return o; } };
ok(road(at([]), 'main').step === 1 && road(at(['mittens']), 'main').step === 0 && road(at(['mittens']), 'shore').step === 2, 'mittens: every ride one step less cold');
ok(road(at([]), 'bike').step === 2 && road(at(['bags']), 'bike').step === 0 && road(at(['bags']), 'shore').step === 3, 'bread bags: slush is not cold, the sea still is');
ok(at(['puffer']).coldMax === H.COLD.max + 2 && road(at([], { chill: 3 }), 'main').indoors && !road(at(['puffer'], { chill: 3 }), 'main').indoors, 'a second coat: two steps colder before the stairwell');
ok(road(at([]), 'tracks').risk.lose.time === 300 && road(at(['trousers']), 'tracks').risk.lose.time === 150, 'padded trousers: a fall costs half');
{ const a = at([]), b = at(['vest']); ok(Math.abs((H.roadSeconds(5, b.run, 'snow') - H.MOPED.park) / (H.roadSeconds(5, a.run, 'snow') - H.MOPED.park) - 0.9) < 1e-9 && BY_ID.hardlife.walkFactor === undefined, 'a vest: a tenth quicker, for this shift only'); }
ok(at(['hat']).mods.luck > at([]).mods.luck && at(['scarf']).mods.tip === (at([]).mods.tip || 0) + 1, 'a hat for luck, a scarf for tips');

// ── only here
ok(MISSIONS.every(m => missionRun(BY_ID.medium, m, 3).perkPool.every(p => !PERKS[p].layer)) && [0, 3, 9].every(k => [0, 3].every(l => perkPool(k, l).every(p => !PERKS[p].layer))), 'no other run ever deals a layer');
for (const run of [...RUNS, LONG]) { const s = J.newRun(net, run, 9); assert.ok(s.chill === undefined && s.score === 0 && !s.deck.some(d => d.card.id.startsWith('h-'))); } ok(true, 'nor the cold, the rent or one of its cards');
const shift = seed => { const s = J.newRun(net, HARDLIFE, seed); let g = 0; while (s.phase !== 'end' && g++ < 300) J.choose(net, s, BOTS.left(J.card(net, s), s)); return JSON.stringify([s.log, s.score, s.perks]); };
ok(shift(77) === shift(77) && shift(77) !== shift(78), 'the same seed is the same shift');

// ── the words
const names = new Set([...net.nodes.keys()].map(id => net.name(id))), bad = [...words].filter(t => !names.has(t) && !/^[+−€\d :×.❄★]+$/.test(t) && tr(t) === t);
ok(words.size > 250 && !bad.length, `in Finnish, all of it: ${words.size} lines (${bad.slice(0, 6).join(' | ')})`);
const long = [...H.HARD_NOTES.flatMap(x => [x.en, x.fi]).filter(x => x.length > NOTE_MAX), ...H.HARD_CARDS.flatMap(c => [c._.en, c._.fi]).filter(x => x.length > 90), ...H.HARD_CARDS.flatMap(c => c.options.flatMap(o => [o._.en, o._.fi])).filter(x => x.length > 36)];
ok(!long.length && new Set(H.HARD_LINES.map(l => l[0])).size === H.HARD_LINES.length, `short, and nothing written twice (${long.join(' | ')})`);
ok(H.HARD_CARDS.every(c => c.options.length === 3 && c.options.some(o => !o.risk)), `${H.HARD_CARDS.length} cards, three answers each, one of them always sure`);

// ── the picture
ok(H.LAYER_IDS.every(id => moped({ layers: [id] }) !== moped({})) && moped({ layers: H.LAYER_IDS }).length > moped({}).length, 'every layer can be seen on him');
ok(['lasipalatsi', 'kallio', 'arabia'].every(p => ['rain', 'snow'].every(w => { const h = roadHtml({ at: p, weather: w }); return !/undefined|NaN/.test(h) && (h.match(/class="rband/g) || []).length === (w === 'snow' ? 5 : 4); })) && roadHtml({ at: 'kallio', weather: 'snow' }) !== roadHtml({ at: 'arabia', weather: 'snow' }), 'and the street behind him has the colours of the place');
console.log(`hardlife: ${n} checks`);
