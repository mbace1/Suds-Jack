// Toko Move — HARD LIFE (v4.3; owner, 2026-12-25: "a 'hard life' run … actual deliver with low pay,
// scootering in rain or slush. Using the moped scooters with fat wheels and tons of layers and handlebar
// mittens. It's an alt run kinda like Night mode, slightly differs from main runs").
//
// The same shift and the same cards (journey.js), with three things changed:
//   · THE RENT. The moped is hired, so the day starts below zero and the pay is small. The question the
//     run asks is whether you end it above nothing.
//   · THE ROAD. No trams: a job is one ride, and the card is which way to take it. The main road is sure
//     and slow. The others are quicker, and colder or slippery.
//   · THE COLD. Every way says how cold it makes you. At the top of the meter you have to go indoors, and
//     the button already counts those minutes.
// And in place of perks, LAYERS: after each job you put on one more thing (moped.js draws it on him).
//
// Pure: data and arithmetic, no DOM, no dice of its own. journey.js reads it only on a run with `moped`.
// All words are [English, Finnish]; lang.js takes them from HARD_LINES.
const P = (en, fi) => ({ en, fi });

export const MOPED = { kmh: 22, factor: 1.35, park: 90, weather: { rain: 1.08, snow: 1.22 } };
export const COLD = { max: 4, indoors: 360, after: 2 };     // full: this long in a stairwell, and you come out at `after`
export const WARM = { time: 210, cold: -3 };                // "warm your hands first"

// ── the layers, in the order they are drawn on ─────────────────────────────
// What a layer does is one line, and it is a rule the buttons already show.
export const LAYERS = {
  mittens:  { name: P('Handlebar mittens', 'Ohjaustankorukkaset'), line: P('every ride one step less cold', 'joka matka asteen lämpimämpi'), apply: s => { s.mods.warmer = 1; } },
  puffer:   { name: P('A second coat', 'Toinen takki'), line: P('you can get two steps colder', 'kestät kaksi astetta kylmempää'), apply: s => { s.coldMax += 2; } },
  trousers: { name: P('Padded trousers', 'Topatut housut'), line: P('a fall costs half the time', 'kaatuminen vie puolet ajasta'), apply: s => { s.mods.pad = true; } },
  vest:     { name: P('A hi-vis vest', 'Huomioliivi'), line: P('cars give way: rides a tenth quicker', 'autot väistävät: matkat kymmenyksen nopeammat'), apply: s => { s.run.walkFactor *= 0.9; } },
  hat:      { name: P('A hat under the hat', 'Pipo pipon alle'), line: P('a risk lands more often', 'riski onnistuu useammin'), apply: s => { s.mods.luck += 0.15; } },
  scarf:    { name: P('Grandmother’s scarf', 'Mummon kaulaliina'), line: P('customers feel sorry: +€1 every drop', 'asiakkaat säälivät: +€1 joka toimitus'), apply: s => { s.mods.tip += 1; } },
  bags:     { name: P('Bread bags in the boots', 'Leipäpussit kengissä'), line: P('slush is not cold any more', 'loska ei enää kylmää'), apply: s => { s.mods.dryFeet = true; } },
};
export const LAYER_IDS = Object.keys(LAYERS);

// ── the ways ───────────────────────────────────────────────────────────────
// `t`: of the main road's time. `cold`: steps colder. `wet`: slush, which the bread bags stop.
const slip = (odds, time, pay = null) => ({ odds, time, pay });
export const WAYS = {
  main:   { label: P('The main road', 'Päätie'), t: 1, cold: 1 },
  tracks: { label: P('Along the tram tracks', 'Ratikkakiskoja pitkin'), t: 0.68, cold: 1, slip: slip('maybe', 300, 0.7) },
  bike:   { label: P('The cycle path, unploughed', 'Auraamaton pyörätie'), t: 0.78, cold: 2, wet: true },
  shore:  { label: P('Along the shore', 'Rantaa pitkin'), t: 0.7, cold: 3 },
  park:   { label: P('Through the park', 'Puiston läpi'), t: 0.74, cold: 1, wet: true, slip: slip('usually', 300, 0.8) },
  yards:  { label: P('Through the courtyards', 'Sisäpihojen kautta'), t: 0.84, cold: 1, slip: slip('usually', 180) },
  tunnel: { label: P('The service tunnel', 'Huoltotunneli'), t: 1.18, cold: 0 },
};
const QUICK = ['tracks', 'bike', 'shore', 'park', 'yards'];
const SLIPS = [
  P('Down you go. The box lands better than you do.', 'Nurin meni. Laatikko laskeutuu sinua paremmin.'),
  P('You slide past the door, waving.', 'Liu’ut oven ohi vilkuttaen.'),
  P('A slow fall. Four people watch. Nobody claps.', 'Hidas kaatuminen. Neljä katsoo. Kukaan ei taputa.'),
  P('The moped lies down for a rest. So do you.', 'Mopo käy lepäämään. Sinä myös.'),
];
const HELD = [P('It holds. You breathe again at the next light.', 'Pito riittää. Hengität taas seuraavissa valoissa.'), P('Sideways, but in the right direction.', 'Sivuttain, mutta oikeaan suuntaan.'), P('Not a wobble. Nobody saw it.', 'Ei heilahdustakaan. Kukaan ei nähnyt.')];
export const INDOORS = P('You cannot feel the brakes. Six minutes in a stairwell.', 'Et tunne jarruja. Kuusi minuuttia rappukäytävässä.');
export const WARMS = { label: P('Warm your hands first', 'Lämmitä ensin kädet') };

// seconds by the main road, door to door
export const roadSeconds = (km, run, weather) => (km * MOPED.factor / MOPED.kmh * 3600 * (MOPED.weather[weather] || 1)) * (run?.walkFactor || 1) + MOPED.park;
const round10 = s => Math.max(0, Math.round(s / 10) * 10);
const chillOf = (s, w) => (w.wet && s.mods?.dryFeet ? 0 : Math.max(0, w.cold - (s.mods?.warmer || 0)));

// The three ways on a card: the main road, a quicker one, and a third, which is the warm one once you
// are cold. `best` is the main road's seconds; `roll` a number of this card's own.
export function waysOf(s, best, to, roll) {
  const quick = QUICK[roll % QUICK.length], rest = QUICK.filter(k => k !== quick), other = (roll >>> 5) % 3 === 0 ? 'tunnel' : rest[(roll >>> 8) % rest.length];
  const way = (id, { warm = false } = {}) => {
    const w = WAYS[id], left = warm ? Math.max(0, s.chill + WARM.cold) : s.chill, cold = chillOf(s, w), top = left + cold >= s.coldMax && cold > 0;
    const price = round10((best - MOPED.park) * w.t + MOPED.park + (warm ? WARM.time : 0) + (top ? COLD.indoors : 0));
    const o = { kind: 'moped', way: id, name: warm ? WARMS.label.en : w.label.en, to, price, rest: 0, total: price, km: null, chill: top ? Math.min(COLD.after, s.coldMax - 1) : left + cold, step: cold + (warm ? left - s.chill : 0), indoors: top, warm };
    if (warm) o.tier = 'special';
    if (w.slip && !warm) o.risk = { odds: w.slip.odds, win: { say: HELD[roll % HELD.length].en }, lose: { time: s.mods?.pad ? w.slip.time / 2 : w.slip.time, ...(w.slip.pay ? { pay: w.slip.pay } : {}), say: SLIPS[(roll >>> 3) % SLIPS.length].en } };
    return o; };
  const two = [way('main'), way(quick)].sort((a, b) => a.price - b.price);
  return [...two, s.chill >= 2 ? way('main', { warm: true }) : way(other)];
}

// ── the cards ──────────────────────────────────────────────────────────────
// One a job, as on every run: `stop` before you ride, `road` on the way. `cold` moves the meter.
const card = (id, where, mood, text, options) => ({ id, tone: ['hard'], where, mood, text: text.en, _: text, options });
const opt = (label, o = {}) => ({ label: label.en, time: 0, ...o, _: label });
const say = (en, fi, x = {}) => ({ ...x, say: en, _s: P(en, fi) });
export const HARD_CARDS = [
  card('h-plough', 'road', 'warning', P('A snowplough. It is going your way, at walking pace.', 'Aura-auto. Se menee samaan suuntaan, kävelyvauhtia.'), [
    opt(P('Follow it. It is doing the work', 'Aja perässä. Se tekee työt'), { time: 90, ...say('A clean road, and a warm orange light.', 'Puhdas tie ja lämmin oranssi valo.') }),
    opt(P('Pass it', 'Ohita se'), { risk: { odds: 'maybe', win: say('You pass. The driver salutes.', 'Pääset ohi. Kuljettaja tervehtii.'), lose: say('You are now part of the snowbank.', 'Olet nyt osa lumipenkkaa.', { time: 150, cold: 1 }) } }),
    opt(P('Wait for it to turn', 'Odota, että se kääntyy'), { time: 150, ...say('It does not turn. It was never going to turn.', 'Se ei käänny. Se ei ollut koskaan kääntymässä.') })]),
  card('h-puddle', 'road', 'warning', P('A puddle. No one has ever seen its bottom.', 'Lätäkkö. Kukaan ei ole nähnyt sen pohjaa.'), [
    opt(P('Go round it', 'Kierrä se'), { time: 60, ...say('A detour round a small lake.', 'Kierros pienen järven ympäri.') }),
    opt(P('Straight through', 'Suoraan läpi'), { risk: { odds: 'maybe', win: say('It was three centimetres deep. You feel like a hero.', 'Syvyyttä oli kolme senttiä. Olet sankari.'), lose: say('It has a bottom. You found it with your boots.', 'Pohja on. Löysit sen kengilläsi.', { cold: 2 }) } }),
    opt(P('Lift your feet and believe', 'Nosta jalat ja usko'), { time: 10, tier: 'special', ...say('One dry foot. That is above the average.', 'Yksi kuiva jalka. Se on yli keskiarvon.', { cold: 1 }) })]),
  card('h-bus', 'road', 'info', P('A bus passes. A wave of slush stands up behind it.', 'Bussi ajaa ohi. Sen perässä nousee loska-aalto.'), [
    opt(P('Take it like a Finn', 'Ota vastaan suomalaisittain'), { ...say('You say nothing. The bus says nothing.', 'Et sano mitään. Bussi ei sano mitään.', { cold: 1 }) }),
    opt(P('Behind a parked van', 'Pakettiauton taakse'), { time: 50, ...say('The van takes it. It has seen worse.', 'Pakettiauto ottaa osuman. Se on nähnyt pahempaakin.') }),
    opt(P('Ride faster than the wave', 'Aja aaltoa nopeammin'), { risk: { odds: 'long shot', win: say('Behind you, a cyclist. Poor cyclist.', 'Takanasi on pyöräilijä. Pyöräilijä parka.', { cash: 2 }), lose: say('Nobody is faster than the wave.', 'Aaltoa nopeampaa ei ole.', { cold: 2 }) } })]),
  card('h-van', 'road', 'opportunity', P('A van is stuck. The driver looks at your fat tyres with love.', 'Pakettiauto on jumissa. Kuski katsoo leveitä renkaitasi rakastuneesti.'), [
    opt(P('Wish them luck', 'Toivota onnea'), { ...say('They wish you the same.', 'Samoin, he sanovat.') }),
    opt(P('Push for five minutes', 'Työnnä viisi minuuttia'), { time: 150, ...say('Out it comes. A fiver, and warm arms.', 'Irti lähti. Viitonen ja lämpimät kädet.', { cash: 5, cold: -1 }) }),
    opt(P('Pull it with the moped', 'Vedä mopolla'), { time: 60, risk: { odds: 'maybe', win: say('It moves. The driver films it and pays.', 'Se liikkuu. Kuski kuvaa ja maksaa.', { cash: 8 }), lose: say('The moped moves. The van does not.', 'Mopo liikkuu. Auto ei.', { time: 180 }) } })]),
  card('h-soup', 'stop', 'opportunity', P('A grandmother at the kerb has a pot of soup and no questions.', 'Mummolla on kadunkulmassa kattila keittoa eikä kysymyksiä.'), [
    opt(P('A quick cup', 'Kuppi nopeasti'), { time: 70, ...say('Pea soup. You can feel your face again.', 'Hernekeittoa. Tunnet taas kasvosi.', { cold: -2 }) }),
    opt(P('Sit down with her', 'Istu hänen seuraansa'), { time: 200, tier: 'special', ...say('She puts something in your pocket. It is money.', 'Hän laittaa jotain taskuusi. Se on rahaa.', { cold: -4, cash: 3 }) }),
    opt(P('No time, thank you', 'Ei ehdi, kiitos'), { ...say('She shakes her head at the whole economy.', 'Hän pudistaa päätään koko taloudelle.') })]),
  card('h-lift', 'stop', 'warning', P('The restaurant says two minutes. The restaurant always says two minutes.', 'Ravintola sanoo: kaksi minuuttia. Ravintola sanoo aina niin.'), [
    opt(P('Wait inside', 'Odota sisällä'), { time: 150, ...say('Five minutes. But warm ones, by the oven.', 'Viisi minuuttia. Mutta lämmintä, uunin vieressä.', { cold: -2 }) }),
    opt(P('Stand where they can see you', 'Seiso näkyvillä'), { time: 50, risk: { odds: 'usually', win: say('It works. Nobody can cook under that look.', 'Toimii. Tuon katseen alla ei voi kokata.'), lose: say('They wave. They think you are a guest.', 'He vilkuttavat. Luulevat asiakkaaksi.', { time: 120 }) } }),
    opt(P('Offer to stir', 'Tarjoudu hämmentämään'), { time: 120, tier: 'special', ...say('You stirred well. They paid you in cash.', 'Hämmensit hyvin. Saat käteistä.', { cash: 3, cold: -1 }) })]),
  card('h-gull', 'stop', 'notice', P('A seagull is asleep on your warm box.', 'Lokki nukkuu lämpimän laatikkosi päällä.'), [
    opt(P('Wake it politely', 'Herätä kohteliaasti'), { time: 60, ...say('It leaves a comment. On the box.', 'Se jättää kommentin. Laatikkoon.') }),
    opt(P('Let it ride along', 'Ota kyytiin'), { risk: { odds: 'usually', win: say('It screams at every car. The road is yours.', 'Se huutaa jokaiselle autolle. Tie on sinun.', { cash: 2 }), lose: say('It has opened the box. It is a critic now.', 'Se avasi laatikon. Siitä tuli kriitikko.', { pay: 0.6 }) } }),
    opt(P('Put your hands under it', 'Laita kädet sen alle'), { time: 40, tier: 'special', ...say('Eight hundred grams of radiator.', 'Kahdeksansataa grammaa patteria.', { cold: -2 }) })]),
  card('h-stairs', 'stop', 'info', P('Your stairwell is taken. A courier from the other app is asleep in it.', 'Rappukäytäväsi on varattu. Siellä nukkuu toisen sovelluksen lähetti.'), [
    opt(P('Let them sleep', 'Anna nukkua'), { ...say('You close the door as if it were glass.', 'Suljet oven kuin se olisi lasia.') }),
    opt(P('Sit beside them', 'Istu viereen'), { time: 100, ...say('Two apps, one radiator. The best meeting this year.', 'Kaksi sovellusta, yksi patteri. Vuoden paras palaveri.', { cold: -3 }) }),
    opt(P('Leave them your coffee', 'Jätä kahvisi'), { cash: -2, tier: 'special', ...say('They wake up and give you their spare socks.', 'Hän herää ja antaa sinulle varasukkansa.', { cold: -3 }) })]),
  card('h-door', 'road', 'notice', P('The customer writes: “Which door is it?” It is their door.', 'Asiakas kirjoittaa: ”Mikä ovi?” Se on hänen ovensa.'), [
    opt(P('Write back, with gloves on', 'Vastaa hanskat kädessä'), { time: 60, ...say('You sent: “tge bluw obe”. They understood.', 'Lähetit: ”dw sinunen”. Viesti meni perille.') }),
    opt(P('Gloves off, properly', 'Hanskat pois, kunnolla'), { time: 20, ...say('Perfect spelling. Four white fingers.', 'Täydellinen oikeinkirjoitus. Neljä valkoista sormea.', { cold: 1 }) }),
    opt(P('Send a picture of a door', 'Lähetä kuva ovesta'), { risk: { odds: 'maybe', win: say('It was the right door. You get a tip and a heart.', 'Oikea ovi. Saat tippiä ja sydämen.', { cash: 3 }), lose: say('They are now waiting at that door.', 'He odottavat nyt sen oven luona.', { time: 180 }) } })]),
  card('h-battery', 'road', 'warning', P('The battery says 40 %. A minute ago it said 70.', 'Akku näyttää 40 %. Minuutti sitten se näytti 70.'), [
    opt(P('Ride gently', 'Aja nätisti'), { time: 100, ...say('An elderly runner overtakes you. Twice.', 'Iäkäs juoksija ohittaa sinut. Kahdesti.') }),
    opt(P('Warm it under your coat', 'Lämmitä sitä takin alla'), { time: 30, ...say('It feels better. You feel like a battery.', 'Akku voi paremmin. Sinä voit kuin akku.', { cold: 2 }) }),
    opt(P('Do not look at it', 'Älä katso sitä'), { risk: { odds: 'usually', win: say('It was only the number that was cold.', 'Vain numerolla oli kylmä.'), lose: say('It was right. You push for a while.', 'Se oli oikeassa. Työnnät hetken.', { time: 240, cold: -1 }) } })]),
];

// ── what the app says on this run (app.js draws from it as from its own) ───
export const HARD_NOTES = [
  P('The fee is small. We call it a base.', 'Palkkio on pieni. Kutsumme sitä pohjaksi.'),
  P('Weather bonus: you may mention the weather.', 'Sääbonus: saat mainita sään.'),
  P('We take our share first. It is warmer that way.', 'Otamme osuutemme ensin. Niin on lämpimämpää.'),
  P('You are your own boss. Ask yourself for a raise.', 'Olet oma pomosi. Pyydä itseltäsi palkankorotusta.'),
  P('Fourth floor, no lift, one onion.', 'Neljäs kerros, ei hissiä, yksi sipuli.'),
  P('They live 300 metres from the shop. In slippers.', 'He asuvat 300 metrin päässä kaupasta. Tohveleissa.'),
  P('Our office is closed today because of the weather.', 'Toimistomme on tänään suljettu sään takia.'),
  P('Moped rent went up. We are as surprised as you.', 'Mopon vuokra nousi. Yllätyimme yhtä paljon kuin sinä.'),
  P('Drive carefully. Drive quickly. Both.', 'Aja varovasti. Aja nopeasti. Molempia.'),
  P('Tip possible. So is spring.', 'Tippi mahdollinen. Niin on kevätkin.'),
  P('They ordered ice cream. Do not ask.', 'He tilasivat jäätelöä. Älä kysy.'),
  P('We planted a tree in your name. We bill the tree.', 'Istutimme puun nimissäsi. Laskutamme puusta.'),
];
export const HARD_VERDICTS = { short: P('You owe us. We are patient. Monthly.', 'Olet meille velkaa. Olemme kärsivällisiä. Kuukausittain.'), even: P('Above zero. We will look into it.', 'Plussan puolella. Selvitämme asiaa.') };

const words = x => (x && typeof x === 'object' ? (x.en && x.fi ? [x] : Object.values(x).flatMap(words)) : []);
export const HARD_LINES = [...Object.values(LAYERS).flatMap(l => [l.name, l.line]), ...Object.values(WAYS).map(w => w.label), ...SLIPS, ...HELD, INDOORS, WARMS.label, ...HARD_NOTES, ...Object.values(HARD_VERDICTS), ...HARD_CARDS.flatMap(words)].map(p => [p.en, p.fi]);
