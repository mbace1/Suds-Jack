// Toko Move v5.0 — THE BAG. Owner, 2026-12-25: "make the first runs (morning, day, afternoon, evening) feel like a
// real fun roguelike, currently it's still not that deep."
//
// A run is a bag you fill. Every thing in it pays when you DO something: walk, ride, meet people, take a risk. And one
// rule makes a build of it: THINGS OF A COLOUR MAKE EACH OTHER PAY MORE. A thing pays its euros times how many of its
// colour are in the bag, so three green ones are nine times one, and the way there you would never have taken is
// suddenly the good one. The route card says it on the button, in euros.
//
//   green  walking      blue  riding      yellow  people      red  nerve      gold  counts as all of them, and breaks a rule
//
// The rest of the run is what makes the bag matter:
//   · you PACK one of three before the first job, and that is the start of a plan
//   · between jobs a thing or the cash; then WHERE NEXT: a plain job, a BIG one that pays with a thing, or the KIOSK
//   · THE LAST JOB is known from the first card, and it has a rule of its own (a piano does not walk)
//   · a finished run opens one more thing for every run after it, and the last job on time opens another
//
// Pure: no DOM, no dice of its own (journey.js draws). [English, Finnish] everywhere. test/bag.mjs holds it.
const P = (en, fi) => [en, fi];
export const COLOURS = {
  walk: { name: P('WALKING', 'KÄVELY'), hex: '#2f8f5b', deep: '#1d5c39' }, ride: { name: P('RIDING', 'KYYTI'), hex: '#2b6cb5', deep: '#1c477a' },
  people: { name: P('PEOPLE', 'IHMISET'), hex: '#e0a21b', deep: '#7a5200' }, nerve: { name: P('NERVE', 'HERMOT'), hex: '#cf4a34', deep: '#8f2c1b' }, gold: { name: P('GOLD', 'KULTA'), hex: '#8a5cc2', deep: '#5a3684' },
};
const PLAIN = ['walk', 'ride', 'people', 'nerve'];
// `on`: what it pays for, and `eur(ev, s)` what, before its colour; `apply` is what else it does, once, when it goes in.
// `each` is the number its line says (times the colour). Events: walk { door } · ride { mode, sec, nth } · people ·
// win (a risk that worked) · errand (at the pin) · drop { late, left, hot, stars, done, strikes }
export const ITEMS = {
  shoes: { c: 'walk', each: 5, name: P('Good shoes', 'Hyvät kengät'), line: P('€{n} for every walk', '{n} € jokaisesta kävelystä'), eur: e => e.on === 'walk' && 5 },
  dog: { c: 'walk', each: 7, name: P('A borrowed dog', 'Lainakoira'), line: P('€{n} when you walk to the door', '{n} €, kun kävelet ovelle asti'), eur: e => e.on === 'walk' && e.door && 7 },
  socks: { c: 'walk', each: 4, name: P('Wool socks', 'Villasukat'), line: P('€{n} for every walk, whatever the weather', '{n} € jokaisesta kävelystä, säällä kuin säällä'), eur: e => e.on === 'walk' && 4, apply: s => { s.mods.dry = true; } },
  yard: { c: 'walk', each: 3, name: P('The courtyard key', 'Sisäpihan avain'), line: P('€{n} for every walk, and walks are a third shorter', '{n} € jokaisesta kävelystä, ja kävelyt lyhenevät kolmanneksen'), eur: e => e.on === 'walk' && 3, apply: s => { s.run.walkFactor *= 0.67; } },
  steps: { c: 'walk', each: 14, name: P('The step counter', 'Askelmittari'), line: P('€{n} for every third walk', '{n} € joka kolmannesta kävelystä'), eur: (e, s) => e.on === 'walk' && (s.walks + 1) % 3 === 0 && 14 },
  pass: { c: 'ride', each: 4, name: P('The monthly pass', 'Kuukausilippu'), line: P('€{n} for every ride', '{n} € jokaisesta kyydistä'), eur: e => e.on === 'ride' && 4 },
  window: { c: 'ride', each: 6, name: P('The window seat', 'Ikkunapaikka'), line: P('€{n} for a ride of five minutes or more', '{n} € vähintään viiden minuutin kyydistä'), eur: e => e.on === 'ride' && e.sec >= 300 && 6 },
  change: { c: 'ride', each: 9, name: P('The transfer', 'Vaihtolippu'), line: P('€{n} for every change', '{n} € jokaisesta vaihdosta'), eur: e => e.on === 'ride' && e.nth > 0 && 9 },
  driver: { c: 'ride', each: 3, name: P("The driver's nod", 'Kuljettajan nyökkäys'), line: P('€{n} for every ride, and the first tram is already here', '{n} € jokaisesta kyydistä, ja ensimmäinen raitiovaunu on jo täällä'), eur: e => e.on === 'ride' && 3 },
  orange: { c: 'ride', each: 11, name: P('The orange line', 'Oranssi linja'), line: P('€{n} for every metro ride', '{n} € jokaisesta metromatkasta'), eur: e => e.on === 'ride' && e.mode === 'metro' && 11 },
  smile: { c: 'people', each: 6, name: P('A good smile', 'Hyvä hymy'), line: P('€{n} for everybody you meet', '{n} € jokaisesta, jonka kohtaat'), eur: e => e.on === 'people' && 6 },
  buns: { c: 'people', each: 5, name: P('A bag of buns', 'Pussillinen pullia'), line: P('€{n} for every drop on time', '{n} € jokaisesta ajoissa tuodusta'), eur: e => e.on === 'drop' && !e.late && 5 },
  guest: { c: 'people', each: 6, name: P('The guest book', 'Vieraskirja'), line: P('€{n} for every five stars', '{n} € jokaisesta viidestä tähdestä'), eur: e => e.on === 'drop' && e.stars === 5 && 6 },
  word: { c: 'people', each: 2, name: P('Word gets around', 'Sana kiertää'), line: P('€{n} for the first drop, twice that for the second, and on', '{n} € ensimmäisestä, toisesta kaksi kertaa sen, ja niin edelleen'), eur: e => e.on === 'drop' && 2 * (e.nth || 1) },
  // what an errand opens (detours.js): known the same way for good, and in the bag it is people
  towel: { c: 'people', each: 6, met: true, name: P('A towel of your own', 'Oma pyyhe'), line: P('€{n} for every errand, and staying takes half the time', '{n} € jokaisesta asiasta, ja jääminen vie puolet ajasta') , eur: e => e.on === 'errand' && 6 },
  bouquet: { c: 'people', each: 6, met: true, name: P('The bouquet', 'Hääkimppu'), line: P('€{n} for every errand, and one more will ask', '{n} € jokaisesta asiasta, ja yksi lisää pyytää'), eur: e => e.on === 'errand' && 6 },
  nose: { c: 'people', each: 6, met: true, name: P("The dog's nose", 'Koiran kuono'), line: P('€{n} for every errand, and the first lost parcel is found', '{n} € jokaisesta asiasta, ja ensimmäinen kadonnut paketti löytyy'), eur: e => e.on === 'errand' && 6 },
  lawyer: { c: 'people', each: 6, met: true, name: P('A gull for a lawyer', 'Lokki asianajajana'), line: P('€{n} for every errand, and all or nothing works more often', '{n} € jokaisesta asiasta, ja kaikki tai ei mitään onnistuu useammin'), eur: e => e.on === 'errand' && 6 },
  coin: { c: 'nerve', each: 8, name: P('A lucky coin', 'Onnenkolikko'), line: P('€{n} when a risk works, and more of them do', '{n} €, kun riski onnistuu, ja useampi onnistuu'), eur: e => e.on === 'win' && 8, apply: s => { s.mods.luck += 0.15; } },
  red: { c: 'nerve', each: 8, name: P('The red bag', 'Punainen laukku'), line: P('€{n} for a big job, a race or an express', '{n} € isosta keikasta, kilpailusta tai pikalähetyksestä'), eur: e => e.on === 'drop' && !e.late && e.hot && 8 },
  last: { c: 'nerve', each: 11, name: P('The last minute', 'Viime tippa'), line: P('€{n} for a drop with under 5 min left', '{n} €, kun aikaa jää alle 5 min'), eur: e => e.on === 'drop' && !e.late && e.left < 300 && 11 },
  watch: { c: 'nerve', each: 7, name: P('The fast watch', 'Edistävä kello'), line: P('€{n} for every drop on time, and every clock is shorter', '{n} € jokaisesta ajoissa tuodusta, ja kaikki ajat lyhenevät'), eur: e => e.on === 'drop' && !e.late && 7, apply: s => { s.mods.deadline *= 0.85; } },
  grudge: { c: 'nerve', each: 9, name: P('The grudge', 'Kauna'), line: P('€{n} a drop for every strike you have', '{n} € joka toimituksesta jokaista virhettä kohti'), eur: e => e.on === 'drop' && 9 * (e.strikes || 0) },
  ticket: { c: 'gold', name: P('The golden ticket', 'Kultainen lippu'), line: P('counts as every colour', 'on kaikkia värejä yhtä aikaa'), eur: () => 0 },
  set: { c: 'gold', name: P('The full set', 'Täysi sarja'), line: P('with four colours in the bag, everything pays twice', 'kun laukussa on neljä väriä, kaikki maksaa kahdesti'), eur: () => 0 },
  twin: { c: 'gold', name: P('The second one', 'Toinen samanlainen'), line: P('the first thing you packed pays twice', 'ensimmäinen pakkaamasi maksaa kahdesti'), eur: () => 0 },
  piggy: { c: 'gold', name: P('The piggy bank', 'Säästöpossu'), line: P('every drop pays €1 for each €15 you have', 'jokainen toimitus maksaa euron jokaista 15 euroa kohti'), eur: (e, s) => e.on === 'drop' && Math.min(12, Math.floor(s.score / 15)) },
};
export const ALL = Object.keys(ITEMS);
// what is in the city from the start, two of each colour; then one more at a time, in this order
export const START = ['shoes', 'dog', 'pass', 'window', 'smile', 'buns', 'coin', 'red'];
export const LATER = ['ticket', 'change', 'yard', 'guest', 'last', 'set', 'socks', 'driver', 'word', 'watch', 'piggy', 'steps', 'orange', 'grudge', 'twin'];
export const openIds = n => [...START, ...LATER.slice(0, Math.max(0, Math.min(LATER.length, n | 0)))];
export const TOTAL = START.length + LATER.length;

// how many of a colour are in the bag (gold counts as itself; the golden ticket as every one)
export const count = (bag, c) => c === 'gold' ? 1 : bag.filter(id => ITEMS[id].c === c).length + (bag.includes('ticket') ? 1 : 0);
export const fullSet = bag => PLAIN.every(c => count(bag, c) > 0);
const times = (bag, id) => count(bag, ITEMS[id].c) * (bag.includes('set') && fullSet(bag) ? 2 : 1) * (bag.includes('twin') && bag.find(x => ITEMS[x].c !== 'gold') === id ? 2 : 1);
// WHAT THE BAG PAYS for a thing you did, item by item. The button's preview and the money are this same call.
export function pays(s, ev) {
  if (!s.bag?.length) return [];
  return s.bag.map(id => ({ id, eur: Math.round((ITEMS[id].eur(ev, s) || 0) * times(s.bag, id)) })).filter(x => x.eur > 0);
}
export const total = list => list.reduce((a, x) => a + x.eur, 0);
// what a thing's line says: its euros as they would be in this bag
export function lineOf(id, bag = [], lang = 0) { const I = ITEMS[id], with_ = bag.includes(id) ? bag : [...bag, id]; return I.line[lang].replace('{n}', String((I.each || 0) * times(with_, id))); }

// ── the last job ── known from the first card. `x`: what it does to the fee; `clock`: to the time
export const BOSSES = {
  piano: { name: P('A piano', 'Piano'), rule: P('It does not walk.', 'Se ei kävele.'), cargo: 'equipment', x: 2, inside: P('a piano, two keys short', 'piano, kaksi kosketinta vajaa') },
  swan: { name: P('A glass swan', 'Lasijoutsen'), rule: P('Every change chips it: −€5.', 'Jokainen vaihto lohkaisee siitä palan: −5 €.'), cargo: 'fragile', x: 2, change: 5, inside: P('a glass swan, looking left', 'lasijoutsen, joka katsoo vasemmalle') },
  race: { name: P('The other courier', 'Toinen lähetti'), rule: P('She wants your last job. First one there takes the money.', 'Hän haluaa viimeisen keikkasi. Ensimmäinen perillä vie rahat.'), cargo: 'documents', x: 1.3, race: true, inside: P('a note: "next time"', 'lappu: "ensi kerralla"') },
  mayor: { name: P("The mayor's speech", 'Pormestarin puhe'), rule: P('It starts soon: a quarter less time.', 'Se alkaa pian: neljänneksen vähemmän aikaa.'), cargo: 'documents', x: 2.2, clock: 0.75, inside: P('one page, and it says hello', 'yksi sivu, ja siinä lukee hei') },
  across: { name: P('The far end of town', 'Kaupungin toinen laita'), rule: P('The longest way there is.', 'Pisin matka, mitä löytyy.'), cargo: 'parts', x: 1.6, far: true, inside: P('the last screw', 'viimeinen ruuvi') },
};
export const RACE = { won: 1.6, lost: 0.5 };
export const KIOSK = { thing: 9, gold: 15, coffee: 8 };

// ── what the draft shows ── `draw()` is the run's own dice, 0–1. A colour you hold comes up more, so a plan can come together
export function offer(bag, open, draw, { n = 2, why = 'draft', detours = false, gold = 0.15 } = {}) {
  const left = open.filter(id => !bag.includes(id) && ITEMS[id] && (!ITEMS[id].met || detours)), out = [];
  if (why === 'pack') { const cs = [...PLAIN]; while (out.length < 3 && cs.length) { const c = cs.splice(Math.floor(draw() * cs.length), 1)[0], pool = left.filter(id => ITEMS[id].c === c); if (pool.length) out.push(pool[Math.floor(draw() * pool.length)]); } return out; }
  const golds = left.filter(id => ITEMS[id].c === 'gold');
  const plain = () => { const pool = left.filter(id => !out.includes(id) && ITEMS[id].c !== 'gold'); if (!pool.length) return null;
    const w = id => 1 + 1.2 * count(bag, ITEMS[id].c); let r = draw() * pool.reduce((a, id) => a + w(id), 0); for (const id of pool) { r -= w(id); if (r < 0) return id; } return pool.at(-1); };
  while (out.length < n) { const id = plain(); if (!id) break; out.push(id); }
  if (golds.length && draw() < gold) { const g = golds[Math.floor(draw() * golds.length)]; if (out.length < n) out.push(g); else out[n - 1] = g; }
  return out;
}

// ── the words ──
export const WORDS = {
  pack: P('Take one thing. It pays every time you do what it says.', 'Ota yksi tavara. Se maksaa aina, kun teet mitä siinä lukee.'),
  kiosk: P('He has everything, and he knows it.', 'Miehellä on kaikkea, ja mies tietää sen.'),
};
export const BAG_LINES = [...Object.values(COLOURS).map(c => c.name), ...Object.values(ITEMS).flatMap(i => [i.name, ...(i.each ? [] : [i.line])]), ...Object.values(BOSSES).flatMap(b => [b.name, b.rule, b.inside]), ...Object.values(WORDS),
  P('The kiosk first', 'Ensin kioskille'), P('Nothing today', 'Ei tänään mitään'), P('A coffee, and a deep breath', 'Kahvi ja syvä hengitys'), P('a strike less', 'yksi virhe vähemmän'), P('buy a thing', 'osta tavara'),
  P('Let her go first', 'Päästä hänet edelle')];
// the lines with a number in them, for lang.js
export const BAG_PATTERNS = Object.values(ITEMS).filter(i => i.each).map(i => i.line);

// ── the save ── what a run opened: how many of LATER, and which last jobs were on time. A broken save is a small bag
const KEY = 'tokoMoveBag', store = () => { try { return globalThis.localStorage; } catch { return null; } };
export function loadBag(s = store()) { let r = {}; try { r = JSON.parse(s?.getItem(KEY) || '{}') || {}; } catch { r = {}; }
  const beaten = r && typeof r.beaten === 'object' && r.beaten && !Array.isArray(r.beaten) ? Object.fromEntries(Object.entries(r.beaten).filter(([k, n]) => BOSSES[k] && n > 0).map(([k, n]) => [k, Math.min(99, n | 0)])) : {};
  return { open: Math.max(0, Math.min(LATER.length, Number(r?.open) | 0)), beaten }; }
// a finished run opens one, the last job on time one more; returns what opened
export function keepRun({ done, boss = null, beat = false }, s = store()) {
  const b = loadBag(s), was = b.open; if (done) b.open = Math.min(LATER.length, b.open + 1 + (beat ? 1 : 0)); if (beat && BOSSES[boss]) b.beaten[boss] = (b.beaten[boss] || 0) + 1;
  try { s?.setItem(KEY, JSON.stringify(b)); } catch {}
  return { opened: LATER.slice(was, b.open), open: b.open, beaten: b.beaten };
}
// (v6.0) the end of somebody's story: one more, at once
export function openOne(s = store()) { const b = loadBag(s); b.open = Math.min(LATER.length, b.open + 1); try { s?.setItem(KEY, JSON.stringify({ open: b.open, beaten: b.beaten })); } catch {} return b.open; }
