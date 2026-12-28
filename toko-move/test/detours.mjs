// THE SIDE TRACKS (v4.0, journey.js `detours`) in bare node: the errands as
// written, the four rules of one, what it opens for good, and the bands on the
// three rungs that have them, over four hundred shifts each (test/bots.mjs).
//
//   node toko-move/test/detours.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as J from '../js/journey.js';
import { RUNS as LADDER, withDetours, loadMemory, remember } from '../js/runs.js';
// (v5.0) the rules under the bag: the daily, the week, the long shift, the missions and NIGHT play these. EVENING was
// born with the bag; what the day's four runs are made of now is test/bag.mjs
const RUNS = LADDER.filter(r => r.id !== 'evening');
import { PERKS } from '../js/missions.js';
import { ODDS } from '../js/cards.js';
import { DETOURS, LINES, IN } from '../js/detours.js';
import { play, lossOf, BOTS } from './bots.mjs';
import { buildRealHelsinki } from '../js/real-helsinki.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`  ok  ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const RUNGS = RUNS.slice(1).map(withDetours);

// 1. the errands as written
{ const bad = [], ids = DETOURS.map(d => d.id), said = [];
  for (const d of DETOURS) { const p = d.place.options, all = [d.text, d.again, d.cold, d.word, d.back, d.place.text, d.no.say, d.yes, d.ask.win, d.ask.lose, ...p.flatMap(o => o.risk ? [o.risk.win.say, o.risk.lose.say] : [o.say])];
    if (all.some(t => !t || t.length > 130)) bad.push(`${d.id}: a line missing or too long`); said.push(...all);
    if ([d.no.label, d.ask.label, ...p.map(o => o.label)].some(l => !l || l.length > 26)) bad.push(`${d.id}: a label`);
    if (![d.text, d.again, d.cold].every(t => (t.includes('{place}') || /Redi/.test(t)) && /\{(cut|owe)\}/.test(t))) bad.push(`${d.id}: an offer says where and how much`);
    if (!d.at.every(id => net.nodes.has(id))) bad.push(`${d.id}: a place that is not one`);
    if (!(p.length === 3 && p[0].time === 0 && p[0].cut === 1 && !p[0].risk && !p[1].risk && p[1].time > 0 && (p[2].sellCut || ODDS[p[2].risk?.odds] && p[2].risk.lose.lost && p[2].risk.lose.cut == null))) bad.push(`${d.id}: money and the door, more for time, the parcel at risk`);
    if (d.opens.perk ? !PERKS[d.opens.perk] : !DETOURS.some(x => x.id === d.opens.detour && x.shut)) bad.push(`${d.id}: opens nothing there is`);
    if (d.shut && !DETOURS.some(x => x.opens.detour === d.id)) bad.push(`${d.id}: shut, and nobody opens it`); }
  ok(!bad.length && new Set(ids).size === ids.length && new Set(said).size === said.length, `${DETOURS.length} errands, each with its own words, places, and something it opens ${bad.join(' | ')}`);
  const ph = t => (t.match(/\{\w+\}/g) || []).map(x => x === '{in}' ? '{place}' : x).sort().join();
  ok(LINES.every(([en, fi]) => fi && fi !== en && fi.length <= 135 && ph(en) === ph(fi)) && [...net.nodes.keys()].filter(id => net.at.get(id)?.length).every(id => IN[id]), `every line is there in Finnish, with the same blanks (${LINES.length})`);
  ok(DETOURS.filter(d => d.tone.join() === 'scary').length >= 2 && RUNGS.slice(0, 2).every(r => !r.tones.scary), 'the strange ones are only for the night'); }

// 2. the rules, over every way of playing one
{ const bad = [], see = { yes: 0, back: 0, there: 0, lost: 0, opened: 0 };
  for (const run of RUNGS) for (let k = 1; k <= 120; k++) for (const who of ['careful', 'planner', 'nosy', 'greedy', 'yes']) { let on = false, cost = 0, before = 0;
    play(J, net, run, 300 + k * 13, who, { watch: (c, s) => { before = s.strikes;
      if (c.state === 'detour') { const [no, yes] = c.options; if (no.price || no.stakes.sure.length !== 1 || !(yes.way.total > no.way.total)) bad.push('no is free, and shows the shorter way');
        if (yes.way.late === c.detour.fits) bad.push('the button and the offer disagree on whether it fits'); if (s.at === s.job.to) bad.push('an offer at the drop'); }
      if (c.kind === 'route' && s.detour?.on && !(c.options.length === 3 && c.options[2].label === 'Turn back' && c.options[2].price === 0)) bad.push('the third button on the way is to turn back, free'); },
      after: (r, s, c) => { for (const x of ['yes', 'back', 'there']) if (r.detour === x) see[x]++; if (r.opened) see.opened++;
        if (r.detour === 'yes') { on = true; cost = 0; } if (on) cost += s.strikes - before; if (cost > 1) bad.push('one errand cost two strikes');
        if (r.reveal?.lost) { see.lost++; if (s.strikes !== before + 1) bad.push('a lost parcel is one strike'); }
        if (r.reveal?.sold && s.strikes !== before + 1) bad.push('a sold parcel is one strike');
        if (r.delivered || r.reveal?.lost || r.reveal?.sold) on = false;
        bad.push(...J.check(net, s)); } }); }
  ok(!bad.length && Object.values(see).every(x => x > 30), `a free no, a free way back, never two strikes for one errand (${JSON.stringify(see)}) ${[...new Set(bad)].slice(0, 3).join(' | ')}`); }

// 2b. the shift as a line: it starts at the start, breaks nowhere, ends where the shift did, one mark a job
{ const bad = [], seen = {}; let most = 0;
  for (const run of RUNGS) for (let k = 1; k <= 150; k++) for (const who of ['careful', 'planner', 'greedy', 'nosy']) { const { s } = play(J, net, run, 900 + k * 7, who), { stops, marks } = J.lineOf(s);
    if (stops[0] !== 'lasipalatsi' || stops.at(-1) !== s.at) bad.push('starts or ends elsewhere'); if (stops.some((x, i) => x === stops[i + 1])) bad.push('a stop twice running');
    if (marks.filter(m => ['ok', 'late', 'lost', 'sold'].includes(m.how)).length !== s.done + s.lost + s.sold) bad.push('a job without its mark'); if (marks.some(m => !net.nodes.has(m.node))) bad.push('a mark nowhere');
    for (const m of marks) seen[m.how] = (seen[m.how] || 0) + 1; most = Math.max(most, marks.length); }
  ok(!bad.length && ['ok', 'late', 'lost', 'there', 'back', 'missed'].every(h => seen[h]) && most <= 14, `the shift is one line with a mark for each thing that happened (${JSON.stringify(seen)}, ${most} at most) ${[...new Set(bad)].join(' | ')}`); }

// 2c. and it can be read: every mark has its words, no two over each other, on a card 330 px wide
{ const bad = [], N = [0, 0, 0]; const { placeTags, markText } = await import('../js/shiftline.js'), hit = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
  for (const run of RUNGS) for (let k = 1; k <= 100; k++) for (const who of ['yes', 'nosy', 'greedy']) { const { marks, stops } = J.lineOf(play(J, net, run, 60 + k * 11, who).s), ns = [...new Set([...stops, ...marks.map(m => m.node)])].map(id => net.nodes.get(id));
    const la = ns.map(n => n.lat), lo = ns.map(n => n.lon), a = Math.min(...la), b = Math.min(...lo), sc = Math.min(206 / 1.45 / Math.max(0.007, Math.max(...la) - a), 330 / 1.75 / Math.max(0.014, Math.max(...lo) - b) * 2) , seen = {};
    const at = marks.map(m => { const p = net.nodes.get(m.node), i = seen[m.node] = (seen[m.node] || 0) + 1; return { how: m.how, r: 9, x: 50 + (p.lon - b) * sc / 2 + i * 9, y: 32 + 142 - (p.lat - a) * sc, texts: markText(m, p.name, J.errandName(m.id)) }; });
    const tags = placeTags(at, t => t.length * 6.6 + 11, { x: 6, y: 6, w: 318, h: 194 }, 19); N[0]++; N[1] += tags.length; N[2] += tags.filter(t => t.listed).length;
    if (tags.length !== marks.length) bad.push('a mark without its words'); if (tags.some((t, i) => tags.some((u, j) => j > i && hit(t, u)))) bad.push('two over each other'); }
  ok(!bad.length && N[2] < N[1] * 0.05, `${N[1]} marks on ${N[0]} lines named without one over another; ${N[2]} had to be a number ${[...new Set(bad)].join(' | ')}`); }

// 3. the same seed is the same shift; and what is opened stays open
{ const run = RUNGS[0], one = k => JSON.stringify(play(J, net, run, k, 'yes').outs);
  ok([1, 2, 3, 4, 5].every(k => one(k) === one(k)), 'seeded: the same shift twice');
  const mem = {}, store = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  ok(!('met' in loadMemory(store)), 'a device that has met nobody remembers as it always did');
  remember({ met: { 'd-sauna': 1, 'd-tram': 2 }, cold: ['d-dog'] }, store); remember({ met: { 'd-sauna': 1 }, cold: [] }, store);
  const met = loadMemory(store).met; ok(met['d-sauna'] === 1 && met['d-tram'] === 2 && J.openedPerks(met).join() === 'towel' && !loadMemory(store).cold.length, 'who you met is kept, and the towel with it; and the last time is what they remember');
  const offered = memory => { const ids = new Set(), again = new Set(); for (const r of RUNGS) for (let k = 1; k <= 150; k++) play(J, net, r, k * 17, 'careful', { memory, watch: c => { if (c.state === 'detour') { ids.add(c.id); if (c.detour.known) again.add(c.text); } } }); return { ids, again }; };
  const fresh = offered(null), old = offered({ met: Object.fromEntries(DETOURS.map(d => [d.id, 1])) });
  ok(DETOURS.every(d => fresh.ids.has(d.id) === !d.shut) && !fresh.again.size, `a first shift meets the ${fresh.ids.size} that are open`);
  ok(old.ids.size === DETOURS.length && old.again.size > 50, 'and somebody who has been everywhere meets them all, and is known'); }

// 4. the bands: careful clears it, a planner earns more, always-yes and greedy fail more on each rung up
{ const N = 400, at = {}, eur = {};
  for (const run of RUNGS) for (const who of ['careful', 'planner', 'greedy', 'yes']) { let won = 0, e = 0; for (let k = 1; k <= N; k++) { const { s } = play(J, net, run, 1000 + k * 37, who); if (!lossOf(s)) won++; e += s.score; } (at[who] ||= []).push(100 * won / N); (eur[who] ||= []).push(e / N); }
  const line = who => at[who].map(x => x.toFixed(0)).join('/');
  ok(at.careful.every(x => x >= 99) && at.planner.every(x => x >= 98), `no to everything clears DAY/AFTERNOON/NIGHT ${line('careful')}, a planner ${line('planner')}`);
  ok(eur.planner.every((e, i) => e > eur.careful[i] * 1.12), `and a planner earns more (€${eur.planner.map(Math.round)} against €${eur.careful.map(Math.round)})`);
  ok([at.greedy, at.yes].every(a => a[0] - a[1] >= 10 && a[1] - a[2] >= 15), `greedy fails more on each rung up (${line('greedy')}), and so do the errands alone (${line('yes')})`); }
// 5. express is double or nothing, and says so honestly; who is asked, how often, and when they write
{ const bad = [], N = 250, blind = [], read = [], per = [], clock = {}; const isX = o => o.label === 'Promise it faster';
  const plain = run => (c, s) => c.kind === 'dispatch' && !c.fork && !c.rival && !c.sealed ? c.options.findIndex(isX) : -1;
  for (const run of RUNGS) { const at = { blind: [0, 0], read: [0, 0] }; let offers = 0, shifts = 0, words = 0;
    const bot = kind => (c, s) => { const i = plain(run)(c, s); return i >= 0 && (kind === 'blind' || !c.options[i].way.late) ? i : BOTS.careful(c, s); };
    for (const kind of ['blind', 'read']) for (let k = 1; k <= N; k++) { let x = false;
      play(J, net, run, 700 + k * 23, bot(kind), { after: (r, s, c) => { if (r.delivered && x) { at[kind][0] += r.delivered.late ? 0 : 1; at[kind][1]++; if (r.delivered.late && r.delivered.pay - (r.delivered.tip || 0) !== 0) bad.push('a late express paid'); } if (r.delivered) x = false; if (s.job?.express) x = true; } }); }
    for (const who of ['careful', 'yes']) for (let k = 1; k <= N; k++) { let told = 0; const { s } = play(J, net, run, 700 + k * 23, who, { watch: (c, st) => {
      if (c.state === 'detour') { if (who === 'careful') offers++; told = 0; if (st.job.express || st.job.rival || st.job.sealed) bad.push('an errand on an express, a race or a sealed job'); }
      if (st.detour?.fresh && c.kind === 'route') { told++; words++; if (told > 1) bad.push('two messages for one errand'); if (!c.options.slice(0, -1).every(o => o.way.late) || c.options.at(-1).way.late) bad.push('a message that is not the last chance to turn back'); } } });
      if (who === 'careful') shifts++; const why = lossOf(s); if (why === 'clock') clock[run.id] = (clock[run.id] || 0) + 1; }
    blind.push(at.blind[0] / at.blind[1]); read.push(at.read[0] / at.read[1]); per.push(offers / shifts); if (run.id !== 'medium' && !words) bad.push('nobody ever wrote'); }
  const pc = a => a.map(x => Math.round(x * 100)).join('/');
  ok(!bad.length, `no errand on a race, a sealed or an express job, and one message at most, only as the last chance ${[...new Set(bad)].join(' | ')}`);
  ok(blind.every(x => x >= 0.6 && x <= 0.8) && read.every(x => x >= 0.85), `express taken blind is on time ${pc(blind)}%, taken when its button does not say late ${pc(read)}%`);
  ok(per.every((x, i) => x >= [1.8, 2.3, 2.5][i] && x <= 3), `somebody asks ${per.map(x => x.toFixed(1)).join('/')} times a shift`);
  ok(Object.values(clock).every(x => x <= N * 2 * 0.02), `and the strikes end a shift, not the clock (${JSON.stringify(clock)})`); }
console.log(`detours: ${n} checks`);
