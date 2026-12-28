// THE BOX (v6.0, js/boxes.js) in bare node. Owner, 2026-12-26: a run is mystery boxes with time limits; food belongs to
// HARD LIFE; something happens on the way; the people at the door give things or tell you more. This holds the promises.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { play } from './bots.mjs';
globalThis.location = { search: '?lang=fi', pathname: '/' };
const X = await import('../js/boxes.js'), J = await import('../js/journey.js'), R = await import('../js/runs.js'), M = await import('../js/missions.js');
const { CONTENTS } = await import('../js/cards.js'), { CARGO } = await import('../js/deliveries.js'), { FI, tr } = await import('../js/lang.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')))), stops = [...net.at.keys()];
const DAY = ['easy', 'medium', 'hard', 'evening'].map(id => R.withKit(R.withDetours(R.BY_ID[id])));
const FOOD = Object.keys(CARGO).filter(k => !X.KINDS.includes(k));

// ── what is written ──
const inside = X.KINDS.flatMap(k => CONTENTS[k].map(c => Array.isArray(c) ? c[0] : c));
ok(inside.length >= 28 && inside.every(c => X.CLUES[c]?.length === 2), `everything that can be in a box has a clue on the outside (${inside.length})`);
ok(new Set(Object.values(X.CLUES).map(c => c[0])).size === Object.keys(X.CLUES).length && Object.values(X.CLUES).every(([en, fi]) => en.length <= 40 && fi.length <= 48), 'no two clues are the same, and each fits one line of a phone');
ok(Object.entries(X.DOORS).length === 12 && Object.values(X.DOORS).every(d => d.story.length === X.PARTS && d.name && d.who && d.at.every(a => stops.includes(a))), 'twelve people, each with a story in three parts, at real stops');
ok(stops.every(a => X.doorAt(a)), 'somebody opens at every stop');
ok(X.BOX_LINES.every(([en, fi]) => en && fi && en !== fi && FI.has(en) || en === fi), `every line is said in Finnish too (${X.BOX_LINES.length})`);

// ── played ──
{ let food = 0, broke = 0, boxes = 0, met = 0, doors = 0, late = 0, near = 0, plans = 0, order = 0, noStep = 0, badTime = 0; const parts = {}, said = new Set(), who = new Set(), steps = new Set();
  for (const run of DAY) for (const bot of ['careful', 'talker', 'greedy', 'left']) for (let k = 0; k < 25; k++) {
    const { s, outs } = play(J, net, run, 5000 + k * 31, bot, { memory: { runs: k % 6, bag: 6 }, watch: (c, st) => {
      if (J.check(net, st).length) broke++; if (!X.STEPS[c.step]) noStep++; steps.add(c.step);
      if (st.job && FOOD.includes(st.job.cargo)) food++;
      for (const t of [c.text, ...c.options.flatMap(o => [o.label, o.clue])]) if (t) said.add(t);
      if (c.kind === 'plan') { plans++; const b = c.options.filter(o => !o.kiosk); if (b.some(o => !o.clue || !(o.limit > 0))) badTime++;
        const [a, z] = [b[0], b.at(-1)], fee = o => Number(/€(\d+)/.exec((o.stakes.sure || o.stakes.win)[0])[1]); if (fee(z) > fee(a)) near++; if (new Set(b.map(o => o.label)).size === b.length) order++; }
      if (c.kind === 'door') { doors++; who.add(st.doorstep.who); const l = st.doorstep.part | 0; parts[l] = (parts[l] || 0) + 1; if (st.results.at(-1) === 'late') late++; } } });
    boxes += outs.filter(o => o.delivered).length; met += s.met ?? 0; }
  ok(broke === 0 && noStep === 0, `every card says which step it is (${[...steps].join(', ')}), and no state is broken`);
  ok(food === 0, 'and nobody carries food by day: that is HARD LIFE');
  ok(badTime === 0 && order === plans, `each box on offer has its clue, its time and a name of its own (${plans} offers)`);
  ok(near / plans > .95, `the third box pays the most (${Math.round(near / plans * 100)} in 100)`);
  ok(doors > boxes * .55 && who.size === 12, `the door opens for most boxes, and all twelve are met (${doors} of ${boxes}; ${[...who].join(", ")})`);
  ok(late === 0, 'but never when you are late');
  const en = [...said].filter(x => tr(x) === x && /\b(the|for|every|and|you|your|with|box|how|do)\b/i.test(x)); ok(!en.length, `all of it reads in Finnish (${said.size} lines)${en.length ? `: ${en.slice(0, 5).join(' | ')}` : ''}`); }

// ── one thing on the way, on every box ──
{ let boxes = 0, events = 0, two = 0; for (const run of DAY) for (let k = 0; k < 40; k++) { let here = 0;
    play(J, net, run, 9000 + k * 17, 'careful', { memory: { runs: 3 }, watch: c => { if (c.kind === 'story') here++; }, after: r => { if (r.delivered) { boxes++; events += here > 0; if (here > 2) two++; here = 0; } } }); }
  ok(events && two === 0, `never three things on one box (${boxes} boxes)`); }
// (v6.0) THE FOUR STEPS: a box, the way, one thing, the door. Exactly one thing on every trip, and the way you chose reaches the door
// (a parcel sold or handed over on the way ends its trip there)
{ const EV = new Set(['event', 'stop', 'favour', 'halt', 'kiosk']); let boxes = 0, one = 0, ways = 0, far = 0, bad = 0, opts = [0, 0, 0, 0, 0], order = 0, off = 0;
  for (const run of DAY) for (const bot of ['careful', 'greedy', 'left', 'nosy']) for (let k = 0; k < 25; k++) { let log = [], kinds = 0;
    play(J, net, run, 21000 + k * 53, bot, { memory: { runs: k % 6, bag: 6 }, watch: (c, st) => { const kind = c.kind === 'route' ? 'route' : c.step; if (EV.has(kind) && c.why !== 'pack') kinds++; log.push(kind); if (c.kind === 'route' && c.options[0].label.startsWith('Wait')) log.push('stopped'); if (c.kind === 'route') { ways++; opts[c.options.length] = (opts[c.options.length] || 0) + 1; } },
      after: r => { if (r.path && !r.path.every(id => net.nodes.has(id))) bad++; if (r.delivered || r.reveal?.lost || r.reveal?.sold) { boxes++; if (kinds === 1) one++; const i = log.indexOf('route'), e = log.findIndex(x => EV.has(x)); if (i < 0 || e < i) order++; if (log.filter(x => x === 'route').length !== 1 && !log.includes('halt') && !log.includes('stopped')) far++; log = []; kinds = 0; } } }); }
  ok(one === boxes, `exactly one thing happens on every trip (${one} of ${boxes})`);
  ok(order === 0 && far === 0, 'the way is chosen once, before it, and goes all the way to the door (only a stopped line asks again)');
  ok(bad === 0 && ways > 0 && opts[2] + opts[3] > ways * .85, `there is nearly always more than one way (${opts.slice(1).join(' / ')} trips with one, two, three)`); }

// ── (v6.7) the far box: once a shift from DAY on, never in somebody's first; the shift closes later for it ──
{ const seen = {}; let twice = 0, first = 0, morning = 0, plain = 0, shifts = 0, over = 0; for (const run of DAY) for (let k = 0; k < 40; k++) for (const runs of [0, 4]) { let n = 0, last = null;
    const { s } = play(J, net, run, 1000 + k * 37, 'build-walk', { memory: { runs, bag: 6 }, watch: (c, st) => { if (c.kind !== 'plan' || last === st.done) return; const i = st.plan.findIndex(o => o.edge); if (i < 0) return; last = st.done; n++; const o = st.plan[i]; seen[o.to] = (seen[o.to] | 0) + 1; if (c.options[i].far !== X.EDGE.tag[0] || c.options[i].way.late) plain++; } });
    if (n > 1) twice++; if (!runs && n) first++; if (run.id === 'easy' && n) morning++; if (runs && run.id !== 'easy') { shifts += n > 0; if (!s.failed && s.done < s.target) over++; } }
  ok(!twice && !first && !morning && shifts > 100, `the far box comes once a shift from DAY on (${shifts} of 120), never in MORNING or a first shift`);
  ok(X.EDGE.stops.every(id => seen[id] > 2) && !plain, `to all four ends of the line, says so, and can be made in time (${JSON.stringify(seen)})`);
  ok(over <= 1, `and nobody runs out of shift for it (${over} of 120)`); }

// ── a story told to the end stays told ──
{ let opened = 0, keep = null, last = 0; for (let k = 0; k < 12; k++) { const { s, outs } = play(J, net, DAY[1], 700 + k, 'talker', { memory: { runs: 4 + k, ...(keep || {}) } }); keep = { doors: { ...(keep?.doors || {}), ...(s.keep?.doors || {}) } }; opened += outs.filter(o => o.told?.last || o.thing && o.told).length; last = Math.max(last, ...Object.values(keep.doors)); }
  ok(last === X.PARTS && Object.values(keep.doors).every(v => v <= X.PARTS), `asking goes on where it was left, up to the third part (${JSON.stringify(keep.doors)})`); }

// ── and the missions carry none either ──
ok(M.MISSIONS.every(m => m.steps.every(st => !FOOD.includes(st.cargo))), 'no mission carries food');
console.log(`boxes: ${n} checks passed`);
