// THE BAG (v5.0, js/bag.js) in bare node: what the four runs of the day are made of. Same colour, more pay; the button's
// euros are the euros; every colour is a real plan; and none of it ever fails a careful courier.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { play, tally } from './bots.mjs';
globalThis.location = { search: '?lang=fi', pathname: '/' };   // the game in Finnish: what comes back in English is missing
const B = await import('../js/bag.js'), J = await import('../js/journey.js'), R = await import('../js/runs.js'), Art = await import('../js/bag-art.js'), { FI, tr } = await import('../js/lang.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const DAY = ['easy', 'medium', 'hard', 'evening'].map(id => R.withTrips(R.withKit(R.withDetours(R.BY_ID[id])))), mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem(k, v) { m[k] = v; } }; };

// ── the things, and the words ──
const PLAIN = ['walk', 'ride', 'people', 'nerve'];
ok(B.TOTAL === 23 && new Set([...B.START, ...B.LATER]).size === 23 && PLAIN.every(c => B.START.filter(id => B.ITEMS[id].c === c).length === 2), 'twenty-three things, two of every colour from the first run');
ok(B.ALL.every(id => B.START.includes(id) || B.LATER.includes(id) || B.ITEMS[id].met), 'every other one is opened by a finished run, or by an errand');
ok(B.ALL.every(id => Art.thingIcon(id, 34).includes('<svg')) && Object.keys(B.BOSSES).every(id => Art.bossIcon(id, 34).includes('<svg')), 'each has its picture, and so has every last job');
ok(B.BAG_LINES.every(([en, fi]) => en && fi && FI.has(en)), `every line is said in Finnish too (${B.BAG_LINES.length})`);
ok(B.ALL.every(id => { const i = B.ITEMS[id]; return i.name[0].length <= 26 && i.name[1].length <= 28 && i.line[0].length <= 60 && i.line[1].length <= 76; }), 'and is short enough for its button');

// ── the one rule ──
const s0 = bag => ({ bag, walks: 0, score: 0, strikes: 0 }), walk = { on: 'walk', door: true };
ok(B.total(B.pays(s0(['shoes']), walk)) === 8 && B.total(B.pays(s0(['shoes', 'dog']), walk)) === 38 && B.total(B.pays(s0(['shoes', 'dog', 'yard']), walk)) === 75, 'same colour, more pay: one green thing pays 8, two 38, three 75');
ok(B.total(B.pays(s0(['shoes', 'pass']), walk)) === 8 && B.total(B.pays(s0(['shoes', 'ticket']), walk)) === 16, 'two colours do not help each other; the golden ticket helps them all');
ok(B.total(B.pays(s0(['shoes', 'pass', 'buns', 'coin', 'set']), walk)) === 16 && B.total(B.pays(s0(['shoes', 'set']), walk)) === 8, 'the full set pays twice, and only when it is full');
ok(B.total(B.pays(s0(['shoes', 'twin']), walk)) === 16 && B.lineOf('dog', ['shoes']).includes('€22'), 'the second one pays the first thing twice; and a line says its euros as they would be in YOUR bag');

// ── played ── the button is the money, everything is reachable, and it ends well
{ const paid = new Set(), whys = new Set(), last = new Set(), done = new Set(), said = new Set(); let off = 0, broke = 0, thin = 0, runs = 0, kiosk = 0, coffee = 0, cash = 0, big = 0, same = 0;
  for (const run of DAY) for (const who of ['careful', 'planner', 'greedy', 'left', 'build-walk', 'build-ride', 'build-people', 'build-nerve']) for (let k = 0; k < 16; k++) { runs++; let was = null;
    const { s } = play(J, net, run, 3000 + k * 41, who, { memory: { runs: 4, bag: 15 }, watch: (c, st) => { was = { c, st, score: st.score };
      if (J.card(net, st).options.length !== c.options.length) same++;
      for (const x of [c.at, c.text, ...c.options.flatMap(o => [o.label, ...(o.thing ? [B.lineOf(o.thing, st.bag)] : [])])]) if (x) said.add(x);
      if (c.kind === 'bag') { whys.add(c.why); if (c.why === 'kiosk') kiosk++; if (c.options.length < 3 && c.why !== 'kiosk') thin++; } },
      after: (x, st) => { if (J.check(net, st).length) broke++;
        if (x.coffee) coffee++; if (x.cash) cash++; for (const b of [...(x.bag || []), ...(x.delivered?.pops || [])]) paid.add(b.id);
        if (x.hop) { const btn = was.c.options.find(q => q.hop === x.hop) || was.c.options.find(q => q.hop && q.hop.to === x.hop.to && q.hop.kind === x.hop.kind && q.hop.total === x.hop.total); if (btn && btn.bag > 0 && !x.late) { const got = B.total((x.bag || []).filter(b => { const i = B.ITEMS[b.id]; return ['walk', 'ride'].includes(i.c); })); if (got !== btn.bag) off++; } } } });
    last.add(s.boss.id); if (s.boss.beat) done.add(s.boss.id); big += s.results.length; }
  ok(broke === 0 && thin === 0 && same === 0, `${runs} runs, no broken state, never fewer than three things to choose from`);
  ok(off === 0, 'the euros on a way there are the euros it pays');
  ok([...whys].sort().join() === 'kiosk,pack', 'packed first, bought at the kiosk; the rest is what people give you at the door');
  ok(kiosk > 0 && coffee > 0 && cash > 0, `the kiosk (${kiosk}), a coffee for a strike (${coffee}) and the cash (${cash}) all get used`);
  ok(last.size === 5 && done.size === 5, `all five last jobs come, and all five can be done (${[...last].join(', ')})`);
  const quiet = [...B.START, ...B.LATER].filter(id => !paid.has(id) && !['ticket', 'set', 'twin'].includes(id)); ok(!quiet.length, `every thing has paid somebody${quiet.length ? `: not ${quiet}` : ''}`);
  const en = [...said].filter(x => { const f = tr(x); return f === x && /\b(the|for|every|and|you|your|with|goes|next)\b/i.test(x); }); ok(!en.length, `and all of it reads in Finnish (${said.size} lines)${en.length ? `: ${en.slice(0, 4).join(' | ')}` : ''}`); }

// ── the balance ── (100 seeds a cell; the par is where a plan gets you, not where care does)
{ const N = 100, row = (run, who, bag = 0, n = N) => { const o = []; for (let k = 0; k < n; k++) o.push(play(J, net, run, 1000 + k * 37, who, { memory: { runs: 4, bag } }).s); const t = tally(o); return { won: 100 * t.won / n, mid: t.scores[Math.floor(t.scores.length / 2)], own: o.reduce((a, s) => a + Object.values(s.bagEur).reduce((x, y) => x + y, 0), 0) / o.reduce((a, s) => a + s.score, 0) }; };
  for (const run of DAY) { const care = row(run, 'careful'), plans = PLAIN.map(c => row(run, `build-${c}`)), best = Math.max(...plans.map(p => p.mid)), least = Math.min(...plans.map(p => p.mid));
    console.log(`  ${run.name.padEnd(10)} careful €${care.mid} · ${PLAIN.map((c, i) => `${c} €${plans[i].mid}`).join(' · ')} · par ${run.par}`);
    ok(care.won >= 97 && plans.every(p => p.won >= 95), `${run.name}: neither care nor a plan loses the run`);
    ok(least > care.mid && best <= least * 1.35, `${run.name}: all four colours beat no plan at all, and none of them is the only one`);
    ok(run.par > care.mid && run.par <= best * 1.03, `${run.name}: the third star is a plan's (€${care.mid} < ${run.par} ≤ €${best})`); }
  const open = PLAIN.map(c => row(DAY[2], `build-${c}`, 15, 400));   // (v6.14) 400 seeds: 100 read 29.8 to 30.2 % on the closest one
  ok(open.every(p => p.own > .3), `with everything opened a plan earns its money from the bag (${open.map(p => `${Math.round(100 * p.own)}%`).join(', ')})`);
  ok(Math.max(...open.map(p => p.mid)) <= Math.min(...open.map(p => p.mid)) * 1.45, `and the colours are still near each other (${open.map(p => `€${p.mid}`).join(', ')})`); }

// ── what does not carry one ──
ok([R.LONG, { ...R.BY_ID.medium, id: 'daily' }].every(r => { const s = J.newRun(net, R.withKit(r), 5, { memory: { runs: 5 } }); return !s.boss && J.card(net, s).kind !== 'bag'; }), 'the long shift and the daily carry no bag');

// ── the save ──
{ const st = mem(); let k = B.keepRun({ done: false, boss: 'swan', beat: false }, st); ok(!k.opened.length && k.open === 0, 'a lost run opens nothing');
  k = B.keepRun({ done: true, boss: 'swan', beat: true }, st); ok(k.opened.join() === B.LATER.slice(0, 2).join() && k.beaten.swan === 1, 'a finished run opens one, the last job on time one more');
  for (let i = 0; i < 20; i++) k = B.keepRun({ done: true }, st); ok(k.open === B.LATER.length && !k.opened.length && B.openIds(99).length === B.TOTAL, 'and then there are no more');
  ok(B.loadBag({ getItem: () => '{"open":"lots","beaten":[1]}' }).open === 0 && B.loadBag({ getItem: () => '{oops' }).open === 0 && B.loadBag({ getItem() { throw 1; } }).open === 0, 'a broken save is a small bag, never a crash'); }
console.log(`bag: ${n} checks passed`);
