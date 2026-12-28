// AFTER ELEVEN (v4.3, js/late.js) in bare node: the night has its own parcels,
// people, customers and pictures, in both languages; no other run ever shows one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
const { FI } = await import('../js/lang.js'), J = await import('../js/journey.js'), M = await import('../js/modules.js'), L = await import('../js/late.js'), { CONTENTS } = await import('../js/cards.js'), { RUNS, BESIDE, withDetours } = await import('../js/runs.js'), App = await import('../js/app.js'), Street = await import('../js/street.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));

ok(Object.keys(CONTENTS).every(k => L.LATE_CONTENTS[k]?.length >= 4) && Object.keys(L.LATE_CONTENTS).every(k => CONTENTS[k]), 'every kind of parcel has its own night contents');
ok([1, 2, 3, 4, 5].every(k => L.LATE_REVIEWS[k].length >= 3), 'and every star its own night customers');
ok(L.LATE_LINES.every(([en, fi]) => en && fi && en !== fi && FI.get(en) === fi), 'each line is said in Finnish too');
const long = [...Object.values(L.LATE_REVIEWS).flat(), ...L.LATE_NOTES].flat().filter(x => x.length > 62); ok(!long.length, `short enough for the card (${long.join(' | ')})`);
{ const all = JSON.stringify([L.LATE_LINES, L.LATE_WHO, L.LATE_TWIST, L.lateWants((...a) => a, (...a) => a)]); ok(!/\b(organs?|kidneys?|livers?|blood\w*|corpses?|zombies?|munuai\w*|maksa|ver(?:i|ta|inen)|ruumi\w*|zombi\w*|elime\w*|elin)\b/i.test(all), 'nothing in it is gore: that waits for its own brief'); }

const late = new Set(Object.values(L.LATE_CONTENTS).flat().map(x => x[0])), own = new Set(Object.values(CONTENTS).flat()), wants = Object.keys(L.lateWants(() => 0, () => 0)), whos = Object.keys(L.LATE_WHO), twists = Object.keys(L.LATE_TWIST);
const seen = {}; let nightWho = 0, nightCards = 0; const reached = new Set();
for (const r of [...RUNS, ...BESIDE]) for (let seed = 1; seed <= (r.endless ? 12 : 60); seed++) {
  const s = J.newRun(net, withDetours(r), seed * 17), c = seen[r.id] ||= { late: 0, day: 0, cards: 0, says: 0 };
  for (const d of s.deck.filter(d => d.card.module)) { const m = d.card.module, mine = wants.includes(m.want) || whos.includes(m.who) || twists.includes(m.twist); if (mine) c.cards++; if (r.skin === 'night') { nightCards++; nightWho += whos.includes(m.who); if (wants.includes(m.want)) reached.add(m.want); } }
  let g = 0; while (s.phase !== 'end' && g++ < 160) { if (s.offer?.contents) c[late.has(s.offer.contents) && !own.has(s.offer.contents) ? 'late' : 'day']++; J.choose(net, s, g % 2); }
  for (const x of s.reviews) if (Object.values(L.LATE_REVIEWS).flat().some(p => p[0] === App.reviewLine(s, x, s.reviews.indexOf(x)))) c.says++;
}
ok(Object.entries(seen).every(([id, c]) => id === 'night' || !(c.late + c.cards + c.says)), 'no other run carries a night parcel, meets a night stranger or hears a night customer');
ok(seen.night.late > 100 && seen.night.day < seen.night.late * .15 && seen.night.says > 50, `the night does (${seen.night.late} parcels, ${seen.night.says} reviews)`);
ok(reached.size === wants.length && nightWho / nightCards > .25 && nightWho / nightCards < .65, `all ${wants.length} of its stories are dealt, and ${Math.round(nightWho / nightCards * 100)} in 100 of its people are its own`);
for (let i = 0; i < 400; i++) { const c = M.makeCard(`late:${i}`, { night: true, tones: { scary: 3, risky: 1 } }); assert.ok(c.text && c.fi[c.text] && c.options.every(o => c.fi[o.label]), c.id); assert.ok(c.options.length === 3 && c.options.some(o => !o.risk), c.id); } n++; console.log('ok   400 night cards: three answers, one of them sure, all of it in Finnish');

// ── the picture ──
const boxes = JSON.parse(fs.readFileSync(new URL('../scenes/street/street.json', import.meta.url), 'utf8'));
for (const fmt of ['916', '169']) for (const model of ['artic', 'museum', undefined]) { const kind = busy => Street.standsIn({ at: 'kamppi', fmt, sky: 'night', model, busy }).kind; assert.equal(kind(false), 'place'); assert.equal(kind(true), 'street'); }   // v6.11: its own painting, and the street for snow, zombies and a halted tram
for (const at of [...net.at.keys()]) for (const weather of ['clear', 'rain', 'snow', 'fog']) for (const f of Street.files(at, weather, boxes, true)) assert.ok(fs.existsSync(new URL(`../${f}`, import.meta.url)), f);
const html = Street.streetHtml({ at: 'kamppi', weather: 'snow', boxes, night: true, moon: true });
ok(/street-night-snow/.test(html) && /tram-night/.test(html) && /courier-night/.test(html) && /moon/.test(html) && !/street-snow\.|\/tram\.webp|\/courier\.webp/.test(html), 'every stop is the night street, in every weather, and none of the day is left in it');
ok(!/-night/.test(Street.streetHtml({ at: 'kamppi', weather: 'snow', boxes })), 'and the day has none of the night');
console.log(`late: ${n} checks passed`);
