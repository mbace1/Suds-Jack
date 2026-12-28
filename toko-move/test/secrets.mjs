// NIGHT'S SECRETS (v4.4, js/secrets.js) in bare node: a step of the long one a night, a small one to look into,
// no way out of either, and nothing of it on any other run or on a courier with no past.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
const { FI, tr } = await import('../js/lang.js'), J = await import('../js/journey.js'), X = await import('../js/secrets.js'), A = await import('../js/secret-art.js'), App = await import('../js/app.js'), Runs = await import('../js/runs.js'), { CONTENTS: CARGO } = await import('../js/cards.js'), Street = await import('../js/street.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')))), NIGHT = Runs.withDetours(Runs.BY_ID.night);

// ── the words ──
ok(X.SECRET_LINES.every(([en, fi]) => en && fi && FI.get(en) === fi), `every line is said in Finnish too (${X.SECRET_LINES.length})`);
{ const by = {}; for (const [en, fi] of X.SECRET_LINES) (by[en] ||= new Set()).add(fi); ok(Object.values(by).every(s => s.size === 1), 'and one English line is never two Finnish ones'); }
const cards = [...X.ORDER.map((_, i) => X.orderCard(i)), ...X.SMALL_IDS.flatMap(id => [X.lookCard(id), X.truthCard(id)])];
{ const long = cards.flatMap(c => [[c.text, 112], ...c.options.flatMap(o => [[o.label, 34], [o.say, 104]])]).flatMap(([t, m]) => [[t, m], [FI.get(t), m + 8]]).filter(([t, m]) => t.length > m); ok(!long.length, `short enough for the card (${long.map(x => `${x[0].length} ${x[0]}`).join(' | ')})`); }
ok(cards.every(c => c.options.length === 3 && !c.options[0].tier && !c.options[1].tier && c.options[2].tier), 'three buttons, the third the special one');
ok(cards.every(c => c.options.every(o => !o.risk && !o.sell && !o.lost && !(o.pay < 1))), 'a secret never costs the parcel, a strike or the pay');
ok(new Set(cards.map(c => c.id)).size === cards.length && X.TOTAL === 18 && X.ORDER.length === 9, 'nine nights of the cold box, and ten small ones');
ok(X.ORDER.slice(0, X.REVEALED - 1).every(d => d.icon === 'box' && !d.truth) && X.ORDER.slice(X.REVEALED - 1).map(d => d.icon).join() === X.PARTS.join(), 'three nights of hints, then a part a night');
{ const early = JSON.stringify(X.ORDER.slice(0, X.REVEALED - 1)); ok(!/\b(heart|organ|hands?|kidney|sydän|elin|kädet)\b/i.test(early.replace(/käsivar\w+/g, '')), 'and no hint gives it away'); }
ok(Object.keys(CARGO).every(k => X.ORGANS[k]?.length >= 2) && X.AFTER_NOTES.flat().every(x => x.length <= 62), 'after it, every kind of parcel can be a part of somebody');

// ── who gets them ──
const mem = (secrets = {}, runs = 6) => ({ runs, ticket: 2, dispatch: 4, secrets }), has = s => s.deck.filter(d => d.card.secret);
ok(!has(J.newRun(net, NIGHT, 5)).length && !has(J.newRun(net, NIGHT, 5, { memory: mem({}, 0) })).length, 'a courier with no past has no secrets: the shift is the one it always was');
ok([...Runs.RUNS, ...Runs.BESIDE].filter(r => r.skin !== 'night').every(r => !has(J.newRun(net, Runs.withDetours(r), 5, { memory: mem({ order: 5 }) })).length), 'and no other run has any');
const seenSmall = new Set(); for (let k = 0; k < 120; k++) for (const d of has(J.newRun(net, NIGHT, 900 + k, { memory: mem() }))) if (d.card.secret.look) seenSmall.add(d.card.secret.id);
ok(seenSmall.size === X.SMALL_IDS.length, 'every small one comes up');
{ const all = Object.fromEntries(X.SMALL_IDS.map(id => [id, 1])); ok(!has(J.newRun(net, NIGHT, 7, { memory: mem({ ...all, order: X.WHOLE, goods: 6 }) })).length && X.knownOf({ ...all, order: X.WHOLE, zombies: X.TOLD, goods: 6 }) === X.TOTAL, 'and once all are known the night has none left'); }

// ── nights played, in a row, by somebody who looks ──
const play = (seed, memory, pick) => { const s = J.newRun(net, NIGHT, seed, { memory }); const met = []; let g = 0, told = [];
  while (s.phase !== 'end' && g++ < 200) { const c = J.card(net, s); if (c.secret) met.push({ id: c.id, job: s.done + s.sold + s.lost }); const w = c.kind === 'route' ? J.card(net, s).options.reduce((b, o, i, a) => ((o.way?.total ?? 1e9) < (a[b].way?.total ?? 1e9) ? i : b), 0) : pick(c); const r = J.choose(net, s, w); if (r.secret) told.push(r.secret.id); }
  return { s, met, told }; };
const store = (() => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; })();
let first = 0; const steps = [], counts = [];
for (let k = 1; k <= 32; k++) { const memory = { ...Runs.loadMemory(store), runs: 5 }, { s, met, told } = play(4000 + k * 7, memory, () => 0); Runs.remember(s.keep, store);
  const now = Runs.loadMemory(store).secrets || {}; steps.push(now.order | 0); counts.push(X.knownOf(now)); if (told.includes('order')) first = k; assert.ok(new Set(met.map(m => m.id)).size === met.length, 'no card twice'); }
ok(steps.every((x, i) => x - (steps[i - 1] || 0) <= 1) && first >= X.REVEALED && first <= X.REVEALED + 2, `one step of it a night, and the lid opens on night ${first}`);
ok(steps.at(-1) === X.WHOLE && counts.at(-1) === X.TOTAL, `everything is known after ${counts.indexOf(X.TOTAL) + 1} nights of looking`);
{ const never = []; let m2 = {}; for (let k = 1; k <= 12; k++) { const { s, met } = play(9000 + k * 3, mem(m2), c => (c.secret ? 1 : 0)); never.push(...met.filter(m => /^truth/.test(m.id))); m2 = { ...m2, ...(s.keep.secrets || {}) }; }
  ok(!never.length && !X.SMALL_IDS.some(id => m2[id]) && m2.order === X.WHOLE, 'look into nothing and the small ones stay shut; the cold box opens anyway: it is too late for that one'); }

// ── the save ──
{ const s2 = { getItem: () => JSON.stringify({ secrets: { order: 99, nine: 7, nonsense: 1, bar: -2, cage: 'x' } }), setItem() {} }, m = Runs.loadMemory(s2).secrets; ok(m.order === X.WHOLE && m.nine === 1 && Object.keys(m).length === 2, 'a save in the wrong shape is a night that has forgotten, never a crash'); }
{ const m = Runs.remember({ secrets: { order: 2 } }, store); ok(m.secrets.order === X.WHOLE, 'and nothing learned is unlearned'); }

// ── after the reveal ──
const share = order => { let p = 0, all = 0; const list = new Set(Object.values(X.ORGANS).flat().map(x => x[0])); for (let k = 0; k < 80; k++) { const { s } = play(100 + k, mem({ order }), () => 0); for (const x of s.seen) { all++; if (list.has(x.contents)) p++; } } return p / all; };
{ const before = share(X.REVEALED - 2), after = share(X.REVEALED); ok(before === 0 && after > .15 && after < .45, `before it no parcel is one; after it ${Math.round(after * 100)} in 100 are: some, not all`); }
{ let said = 0; for (let k = 0; k < 40; k++) { const s = J.newRun(net, NIGHT, 300 + k, { memory: mem({ order: 5 }) }); let g = 0; while (s.phase !== 'end' && g++ < 160) { const c = J.card(net, s), l = App.noteFor(s, c); if (X.AFTER_NOTES.some(x => x[0] === l)) said++; J.choose(net, s, 0); } } ok(said > 10, `and the app stops pretending (${said} remarks in 40 shifts)`); }

// ── the pictures ──
ok(X.PARTS.every(id => A.PART[id] && /class="part"/.test(A.boxSvg(id))) && /class="lid"/.test(A.boxSvg('box')) && !/class="part"/.test(A.boxSvg('box')), 'a box that is shut, and one for each part');
ok(!(A.drawingSvg(3).match(/2f7a4a/g) || []).length && A.drawingSvg(4).match(/2f7a4a/g).length === 1 && A.drawingSvg(9).match(/2f7a4a/g).length === 6, 'the drawing is ticked off a night at a time');
{ const boxes = JSON.parse(fs.readFileSync(new URL('../scenes/street/street.json', import.meta.url), 'utf8')); ok(/twin/.test(Street.streetHtml({ at: 'kamppi', boxes, night: true, twin: true })) && !/twin/.test(Street.streetHtml({ at: 'kamppi', boxes, night: true })) && !/twin/.test(Street.streetHtml({ at: 'kamppi', boxes, twin: true })), 'and then there are two of you, at night only'); }
console.log(`secrets: ${n} checks passed`);
