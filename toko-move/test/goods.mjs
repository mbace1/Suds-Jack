// WHAT ELSE IS IN THE BAG (v4.7, js/goods.js) in bare node: NIGHT finds out about the guns, the drugs and the rest
// one night at a time, the app and the customers know it too, and finding out never costs the courier the parcel: only the police do (v5.1).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { BOTS, play } from './bots.mjs';
const { FI } = await import('../js/lang.js'), J = await import('../js/journey.js'), X = await import('../js/secrets.js'), H = await import('../js/goods.js'), A = await import('../js/secret-art.js'), App = await import('../js/app.js'), Runs = await import('../js/runs.js'), { CONTENTS } = await import('../js/cards.js');
const out_ = s => !!s.failed; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')))), NIGHT = Runs.withDetours(Runs.BY_ID.night);
const mem = secrets => ({ runs: 6, ticket: 2, dispatch: 4, secrets }), all = H.GOODS_ALL, kinds = H.GOODS.map(g => g.id);

// ── the words ──
ok(H.GOODS_LINES.every(([en, fi]) => en && fi && en !== fi && FI.get(en) === fi), `every line is said in Finnish too (${H.GOODS_LINES.length})`);
{ const by = {}; for (const [en, fi] of [...H.GOODS_LINES, ...X.SECRET_LINES]) (by[en] ||= new Set()).add(fi); ok(Object.values(by).every(s => s.size === 1), 'and one English line is never two Finnish ones'); }
const cards = H.GOODS.map((_, i) => H.goodsCard(i));
{ const long = cards.flatMap(c => [[c.text, 112], ...c.options.flatMap(o => [[o.label, 34], [o.say, 104]])]).flatMap(([t, m]) => [[t, m], [FI.get(t), m + 8]]).concat([...Object.values(H.HOT_NOTES), ...Object.values(H.HOT_REVIEWS)].flat(2).map(t => [t, 62])).filter(([t, m]) => t.length > m); ok(!long.length, `short enough for the card (${long.map(x => `${x[0].length} ${x[0]}`).join(' | ')})`); }
ok(cards.every(c => c.options.length === 3 && !c.options[0].tier && !c.options[1].tier && c.options[2].tier && c.options.every(o => !o.risk && !o.sell && !o.lost && !(o.pay < 1))), 'three buttons, no dice, and none of them costs the parcel');
ok(!/\b(heroin|cocaine|fentanyl|amphetamine|needle|syringe|inject\w*|dose|shot dead|blood|heroiini|kokaiini|amfetamiini|neula|ruisku|annos|veri)\b/i.test(JSON.stringify(H.GOODS_LINES)), 'no drug by name, nobody takes any, nobody bleeds');
ok(Object.keys(CONTENTS).every(k => H.HOT[k]?.length >= 3) && kinds.every(k => Object.values(H.HOT).flat().filter(x => x.kind === k).length >= 3 && H.HOT_NOTES[k].length >= 2 && H.HOT_REVIEWS[k].length >= 2), 'every kind has its parcels, its word from the app and its customers');
ok(H.GOODS.every(g => /class="part"/.test(A.boxSvg(g.icon)) && /goods/.test(A.boxSvg(g.icon)) && H.kindOf(g.is[0]) === g.id), 'and its own picture, in its own brown box');

// ── who finds out, and when ──
const has = s => s.deck.filter(d => /^goods/.test(d.card.id));
ok(!has(J.newRun(net, NIGHT, 5)).length && !has(J.newRun(net, NIGHT, 5, { memory: mem({}) })).length, 'nothing on a first night');
ok([...Runs.RUNS, ...Runs.BESIDE].filter(r => r.skin !== 'night').every(r => { const s = J.newRun(net, Runs.withDetours(r), 5, { memory: mem({ order: 9, goods: all }) }); return !has(s).length && !H.kindOf(s.offer?.contents); }), 'and nothing on any other run, whatever you know');
{ let secrets = {}; const told = [], order = []; for (let k = 0; k < 12; k++) { const { s } = play(J, net, NIGHT, 640 + k, BOTS.careful, { memory: mem(secrets), watch: c => { if (/^goods/.test(c.id || '') && !told.some(t => t[0] === c.id)) told.push([c.id, k + 1]); } }); secrets = { ...secrets, ...(s.keep.secrets || {}) }; order.push(secrets.order | 0); }
  ok(told.map(t => t[0]).join() === cards.map(c => c.id).join() && secrets.goods === all, `one a night, in order: nights ${told.map(t => t[1]).join(', ')}`);
  ok(told[1][1] <= X.REVEALED && told[2][1] > X.REVEALED - 1, 'the guns and the drugs before the lid opens, the rest after it');
  ok(X.knownOf({ goods: 2 }) === 2 && X.knownOf({ goods: 99 }) === all, 'and each one counts in the drawer'); }
{ const st = { getItem: () => JSON.stringify({ secrets: { goods: 99 } }), setItem() {} }; ok(Runs.loadMemory(st).secrets.goods === all, 'a save in the wrong shape is no crash'); }

// ── what it does to the night ──
const share = goods => { let hot = 0, sum = 0; const seen = new Set(); for (let k = 0; k < 80; k++) { const { s } = play(J, net, NIGHT, 100 + k, BOTS.careful, { memory: mem({ order: goods ? 9 : 0, goods }) }); for (const x of s.seen) { sum++; const h = H.kindOf(x.contents); if (h) { hot++; seen.add(h); } } } return { p: hot / sum, seen }; };
{ const none = share(0), full = share(all); ok(none.p === 0 && full.p > .2 && full.p < .5 && full.seen.size === all, `not one parcel before; ${Math.round(full.p * 100)} in 100 after, of every kind: some, not all`); }
{ let notes = 0, wrong = 0, says = 0; const words = Object.values(H.HOT_NOTES).flat().map(x => x[0]);
  for (let k = 0; k < 40; k++) { const { s } = play(J, net, NIGHT, 300 + k, BOTS.careful, { memory: mem({ order: 9, goods: all }), watch: (c, s) => { const l = App.noteFor(s, c); if (!l || c.fork || c.at) return; const kind = !s.offer?.sealed && H.kindOf(s.offer?.contents); if (kind) { notes++; if (!H.HOT_NOTES[kind].some(x => x[0] === l)) wrong++; } else if (words.includes(l)) wrong++; } });
    s.reviews.forEach((r, i) => { const kind = H.kindOf(s.seen[i].contents); if (kind && r.stars >= 4 && !r.how) { says++; if (!H.HOT_REVIEWS[kind].some(x => x[0] === App.reviewLine(s, r, i))) wrong++; } }); }
  ok(notes > 25 && says > 25 && !wrong, `the app's word for it is on the job card before you take it (${notes}), and the customer agrees (${says})`); }
{ let held = 0; for (let k = 0; k < 30; k++) { let id = null, job = 0; const { s } = play(J, net, NIGHT, 700 + k, BOTS.careful, { memory: mem({ order: 1 }), watch: (c, s) => { if (/^goods/.test(c.id || '')) { id = 'guns'; job = s.seen.length; } } }); if (id && s.seen[job]) { held++; assert.equal(H.kindOf(s.seen[job].contents), id); } } ok(held > 20, 'and the parcel that split is the one you hand over'); }
// ── nothing impossible, and the police (v5.1; owner: "weird, but not too unbelievable ... it could be the cops busting you") ──
ok(!/\b(breath\w*|blink\w*|suitcase|alive|asks if|waving|hums?|tomorrow)\b/i.test(JSON.stringify([H.GOODS_LINES, X.ORGANS, X.ORDER.slice(X.REVEALED)]).replace(/hold your breath/g, '')), 'nothing in a parcel breathes, blinks or talks');
{ const hot = H.policeCard(true), clean = H.policeCard(false), risk = hot.options[1].risk;
  ok(hot.options[0].lost && risk.lose.lost && !risk.win.lost && !hot.options[2].lost && !hot.options[2].risk && hot.options[2].time >= 180, 'with goods in the bag: give it up, talk your way out, or pay in minutes: there is always a way to keep it');
  ok(clean.options.every(o => !o.lost && !o.risk), 'with a clean one they have nothing on you');
  ok([hot, clean].every(c => c.text.length <= 112 && FI.get(c.text).length <= 120 && c.options.every(o => o.label.length <= 34 && FI.get(o.label).length <= 42)), 'and it fits the card'); }
{ let nights = 0, met = 0, busted = 0, honest = 0, clean = 0, twice = 0;
  for (let k = 0; k < 120; k++) { const s = J.newRun(net, NIGHT, 900 + k, { memory: mem({ order: 9, goods: all }) }); let seen = 0; nights++;
    for (let i = 0; i < 300 && s.phase !== 'end'; i++) { const c = J.card(net, s); if (!c.options?.length) break;
      if (c.id === 'police') { seen++; const hot = J.shady(s.job), strikes = s.strikes, was = s.job.contents; if (!hot) clean++; if (!!c.options[0].stakes?.sure?.includes('parcel gone') === hot) honest++; const out = J.choose(net, s, 0); if (hot) { assert.ok(out.reveal.busted && s.strikes === strikes + 1 && s.seen.at(-1).how === 'lost' && s.seen.at(-1).contents === was); busted++; } else assert.ok(!out.reveal.lost && s.strikes === strikes); }
      else J.choose(net, s, 0); if (out_(s)) break; }
    if (seen) met++; if (seen > 1) twice++; }
  ok(met > nights * .25 && met < nights * .6 && !twice, `they stop you on some nights (${met} of ${nights}), never twice`);
  ok(busted > 20 && honest === busted + clean, `open the bag and it is a strike when it should be (${busted}), nothing when it is clean (${clean}), and the button says which`); }
{ let none = 0; for (let k = 0; k < 60; k++) for (const [r, m] of [[NIGHT, {}], [NIGHT, { order: 1 }], [Runs.withDetours(Runs.BY_ID.hard), { order: 9, goods: all }]]) none += J.newRun(net, r, k, { memory: mem(m) }).deck.filter(d => d.card.police).length; ok(!none, 'never before you know about the guns, and never by day'); }
console.log(`goods: ${n} checks passed`);
