// Toko Move — THE APP (v4.2; owner: "App … a bit snarky, humor is central", DESIGN.md §9). It gives the
// jobs, teaches each rule once, and rates you. No dispatcher any more. Pure: no DOM, no clock, no rng of
// the run's own — what it says is picked from the seed and the job, so a shift deals exactly what it dealt.
//
//   · THE RATING starts at 5.0 and can only go down: the mean of the customers' stars, less a tenth of a
//     star for every job you skip. It moves no money, no clock and no odds; it is half of the score.
//   · A REVIEW is stars for something you could see: 5 on time; 4 on time, the parcel knocked about; 3 a
//     little late, or beaten to the door; 2 later than that; 1 the parcel never came.
//   · A NOTE is one short remark on a job (NOTE_MAX), never a second paragraph.
//   · A TIP is a rule, said once on this device, at the moment it first matters.
//
// The name is a stand-in the owner may change: it is written here and nowhere else.
import { ZOMBIE_NOTES, ZOMBIE_TIP } from './zombies.js?v=4';
import { LATE_NOTES, LATE_REVIEWS } from './late.js?v=2';
import { HOT_NOTES, HOT_REVIEWS, kindOf } from './goods.js?v=2';
import { AFTER_NOTES, REVEALED } from './secrets.js?v=5';
import { ANSWER, BEFORE_NOTES, toldBefore } from './before.js?v=1';
import { HARD_NOTES } from './hardlife.js?v=1';
export const APP = { name: 'VIE', letter: 'V', dark: '#101418', lime: '#c8ff3e' };
export const NOTE_MAX = 64, SKIP_COST = 0.1, LATE_LITTLE = 180;

const P = (en, fi) => [en, fi];

// ── what it says about a job ───────────────────────────────────────────────
export const NOTES = {
  any: [
    P('Marked URGENT. So were their last nine.', 'Merkitty KIIREELLISEKSI. Niin oli yhdeksän edellistäkin.'),
    P('They said please. We took a screenshot.', 'He sanoivat ole hyvä. Otimme kuvakaappauksen.'),
    P('Third floor. The lift is a rumour.', 'Kolmas kerros. Hissi on huhu.'),
    P('Customer is home. Customer is always home.', 'Asiakas on kotona. Asiakas on aina kotona.'),
    P('Do not ask what it is. We asked.', 'Älä kysy, mikä se on. Me kysyimme.'),
    P('They tip in advice.', 'He antavat tippinä neuvoja.'),
    P('The dog is friendly. The cat is management.', 'Koira on kiltti. Kissa on johtoporrasta.'),
    P('Leave it with the neighbour. Not that one.', 'Jätä naapurille. Ei sille naapurille.'),
    P('We told them ten minutes. Good luck.', 'Lupasimme kymmenen minuuttia. Onnea.'),
    P('Ring twice. The first one is for the dog.', 'Soita kahdesti. Ensimmäinen on koiralle.'),
    P('They gave the sea three stars.', 'He antoivat merelle kolme tähteä.'),
    P('You were nearest. That is the whole reason.', 'Olit lähimpänä. Muuta syytä ei ole.'),
    P('An easy one. We say that to everybody.', 'Helppo nakki. Sanomme niin kaikille.'),
    P('We believe in you. Legal says: probably.', 'Uskomme sinuun. Lakiosasto lisää: luultavasti.'),
    P('It was you or a gull.', 'Vaihtoehdot olivat sinä ja lokki.'),
    P('Ordered at four in the morning. Do not judge.', 'Tilattu aamuneljältä. Älä tuomitse.'),
    P('You are a partner. It is not a job title.', 'Olet kumppani. Se ei ole tehtävänimike.'),
    P('Smile at the door. There is a camera.', 'Hymyile ovella. Siellä on kamera.'),
    P('They will say it is the wrong colour.', 'He sanovat, että se on väärän värinen.'),
    P('Nobody else wanted it. Congratulations.', 'Kukaan muu ei halunnut tätä. Onneksi olkoon.'),
    P('They are watching you on the map. Wave.', 'He katsovat sinua kartalta. Vilkuta.'),
    P('Customer writes in capitals. Customer is fine.', 'Asiakas kirjoittaa isoilla kirjaimilla. Kaikki hyvin.'),
    P('No small talk, please. This is Helsinki.', 'Ei rupattelua, kiitos. Ollaan Helsingissä.'),
    P('Our map says it is easy. Our map is a drawing.', 'Kartan mukaan tämä on helppo. Kartta on piirros.'),
  ],
  documents: [P('Boring and secret. The worst kind.', 'Tylsää ja salaista. Pahin yhdistelmä.'), P('Needs a signature. Any signature.', 'Tarvitsee allekirjoituksen. Minkä tahansa.'), P('Do not read it. You will only get sad.', 'Älä lue. Tulet vain surulliseksi.')],
  'hot food': [P('Keep it upright. It knows when you do not.', 'Pidä pystyssä. Se huomaa kyllä.'), P('It is lunch. Somewhere it is always lunch.', 'Se on lounas. Jossain on aina lounas.'), P('You may smell it. That is your bonus.', 'Saat haistaa. Se on bonuksesi.')],
  parts: [P('One of them matters. We forget which.', 'Yksi osista on tärkeä. Emme muista mikä.'), P('If it ticks, it is meant to.', 'Jos se tikittää, sen kuuluu tikittää.'), P('Somebody has a hole exactly this shape.', 'Jollakulla on täsmälleen tämän muotoinen reikä.')],
  fragile: [P('FRAGILE on five sides. Guess the sixth.', 'Viidellä sivulla lukee SÄRKYVÄÄ. Arvaa kuudes.'), P('Walk as if you were carrying an opinion.', 'Kävele kuin kantaisit mielipidettä.'), P('It was already like that. Agree with us.', 'Se oli jo tuollainen. Ole samaa mieltä.')],
  equipment: [P('We wrote “compact”. We are sorry.', 'Kirjoitimme ”kompakti”. Olemme pahoillamme.'), P('Lift with your knees. We do not cover knees.', 'Nosta jaloilla. Emme korvaa jalkoja.'), P('The manual is in Swedish. So is the problem.', 'Ohje on ruotsiksi. Ongelma myös.')],
  express: [P('They paid extra. You will not notice.', 'He maksoivat lisää. Et huomaa sitä.'), P('Fast, please. We have already said it was fast.', 'Nopeasti. Sanoimme jo, että se oli nopea.')],
  'fresh food': [P('It is fresh. For now it is your problem.', 'Se on tuoretta. Toistaiseksi se on ongelmasi.'), P('Do not make friends with it.', 'Älä ystävysty sen kanssa.')],
  'market goods': [P('Smells of dill. That is normal.', 'Tuoksuu tillille. Se on normaalia.'), P('Bought from a man who never blinked.', 'Ostettu mieheltä, joka ei räpäyttänyt silmiään.')],
  night: [
    P('Nobody orders at this hour. And yet.', 'Kukaan ei tilaa tähän aikaan. Ja silti.'),
    P('Paid in coins from 1987.', 'Maksettu kolikoilla vuodelta 1987.'),
    P('The address exists on weekdays.', 'Osoite on olemassa arkisin.'),
    P('They ordered this before you were hired.', 'Tämä tilattiin ennen kuin tulit taloon.'),
    P('The lights are off. They say they are home.', 'Valot ovat sammuksissa. He sanovat olevansa kotona.'),
    P('Knock. Then step back a little.', 'Koputa. Astu sitten vähän taaemmas.'),
    P('Support is asleep. So are most people.', 'Tuki nukkuu. Niin nukkuvat useimmat muutkin.'),
    P('Same customer as last night. Different door.', 'Sama asiakas kuin viime yönä. Eri ovi.'),
    ...LATE_NOTES,
  ],
  mob: ZOMBIE_NOTES, after: AFTER_NOTES, before: BEFORE_NOTES,   // (v4.4) NIGHT, once you know; (v6.8) and once you know who writes this

  hard: HARD_NOTES.map(x => [x.en, x.fi]),
  // what you just did, before anything about the next one
  late: [P('We told the last one it was the tram.', 'Sanoimme edelliselle, että syy oli ratikan.'), P('The last one was late. We are not angry. We log.', 'Edellinen myöhästyi. Emme suutu. Kirjaamme.')],
  gone: [P('We do not talk about the last parcel.', 'Edellisestä paketista ei puhuta.'), P('Try to finish with this one.', 'Yritä pitää tämä loppuun asti.')],
  skipped: [P('Skipped. We noticed. We notice everything.', 'Ohitettu. Huomasimme. Huomaamme kaiken.'), P('Fine. Another one, your majesty.', 'Selvä. Tässä toinen, teidän korkeutenne.'), P('We offered it to a gull instead. It took it.', 'Tarjosimme sitä lokille. Se otti sen.')],
  streak: [P('Three on time in a row. Do not ask for a raise.', 'Kolme ajallaan. Älä pyydä palkankorotusta.')],
  last: [P('Last one. Then you may sit down.', 'Viimeinen. Sitten saat istua.'), P('Last one today. No pressure. Some pressure.', 'Päivän viimeinen. Ei paineita. Vähän paineita.')],
  race: [P('She said yes in four seconds. Just so you know.', 'Hän vastasi neljässä sekunnissa. Ihan tiedoksi.'), P('We sent it to you both. It is called motivation.', 'Lähetimme tämän teille molemmille. Se on motivointia.')],
  sealed: [P('The customer says you will know. So there.', 'Asiakas sanoo, että tiedät kyllä. Siinä se.')],
  fork: [P('We call it flexibility.', 'Kutsumme tätä joustavuudeksi.'), P('Take one. The other one will remember.', 'Ota toinen. Se toinen muistaa kyllä.')],
  perk: [P('We call it a perk, so that it is not a salary.', 'Kutsumme tätä eduksi, jotta se ei ole palkkaa.'), P('A small thank you. Very small.', 'Pieni kiitos. Hyvin pieni.'), P('Yours for the shift. Then we want it back.', 'Sinun tämän vuoron ajan. Sitten se palautetaan.')],
};

// ── what the customers say ─────────────────────────────────────────────────
// It comes after what was inside ("A love letter, laminated. Finally."), so no line leans on what that was.
export const REVIEWS = {
  5: [
    P('Finally.', 'Vihdoin.'), P('The neighbour is furious.', 'Naapuri on raivoissaan.'), P('I ordered in 2019.', 'Tilasin vuonna 2019.'),
    P('Smelled faintly of tram.', 'Tuoksui hieman ratikalta.'), P('I will not say what for.', 'En kerro mihin tarkoitukseen.'), P('How do I give fewer stars?', 'Miten annetaan vähemmän tähtiä?'),
    P('We nodded. It was perfect.', 'Nyökkäsimme. Se oli täydellistä.'), P('The dog approves.', 'Koira hyväksyy.'), P('Exactly as described, sadly.', 'Juuri kuten kuvattu, valitettavasti.'),
    P('Nobody asked any questions.', 'Kukaan ei kysynyt mitään.'), P('I have ordered another.', 'Tilasin jo toisen.'), P('Grandmother cried. Happily.', 'Mummo itki. Ilosta.'),
    P('Now, where do I put it.', 'Mihinhän tämän nyt laittaisi.'), P('Faster than our lift.', 'Nopeampi kuin hissimme.'), P('Kind face. Very blue.', 'Ystävälliset kasvot. Kovin siniset.'),
    P('My life can begin.', 'Elämäni voi alkaa.'), P('I opened it on the stairs.', 'Avasin sen rappusissa.'), P('No small talk. Bliss.', 'Ei rupattelua. Autuutta.'),
  ],
  4: [P('One corner is different now.', 'Yksi kulma on nyt erilainen.'), P('A little damp. So am I.', 'Vähän kostea. Niin minäkin.'), P('It has seen things.', 'Se on nähnyt kaikenlaista.'),
    P('Rattles. It did not before.', 'Helisee. Ennen ei helissyt.'), P('Dented, like all of us.', 'Kolhuinen, kuten me kaikki.'), P('The fifth star fell off.', 'Viides tähti putosi matkalla.')],
  3: [P('I had time to regret it.', 'Ehdin katua.'), P('The coffee went cold. Both cups.', 'Kahvi jäähtyi. Molemmat kupit.'), P('It was the tram, was it.', 'Vai että ratikan syy.'),
    P('I watched you on the map. You stopped.', 'Katsoin sinua kartalta. Pysähdyit.'), P('I had already told everyone.', 'Ehdin jo kertoa kaikille.')],
  2: [P('I have grown a beard.', 'Minulle kasvoi parta.'), P('I moved out. Then back in.', 'Muutin pois. Sitten takaisin.'), P('My order is now vintage.', 'Tilaukseni on nyt vintagea.'),
    P('Courier smelled of sauna.', 'Lähetti tuoksui saunalta.'), P('The children have grown up.', 'Lapset ehtivät aikuistua.')],
  1: [P('No parcel. There was a story.', 'Ei pakettia. Tarina kyllä.'), P('My parcel, please, or a better lie.', 'Pakettini, kiitos, tai parempi valhe.'), P('I would give zero. I asked.', 'Antaisin nollan. Kysyin jo.'),
    P('I saw it for sale. It had my name on it.', 'Näin sen myynnissä. Siinä luki nimeni.')],
  her: [P('The other courier was already here.', 'Toinen lähetti oli jo täällä.'), P('Second. A respectable position.', 'Toinen sija. Kunniallinen sija.')],
};

// ── the rules, each said once ──────────────────────────────────────────────
export const TIPS = {
  // (v6.21) a first shift teaches itself: each of these once, on the first card where it matters
  first: P('Take a box, get there in time, see who opens the door.', 'Ota laatikko, ehdi ajoissa ja katso, kuka avaa oven.'),
  late: P('Red is late: half the pay, and a strike.', 'Punainen on myöhässä: puolet palkasta ja virhe.'),
  odds: P('1 in 2 works every other time. Red is what you lose.', '1/2 onnistuu joka toinen kerta. Punainen on tappiosi.'),
  price: P('The time on a button comes off your box.', 'Napin aika lähtee laatikkosi ajasta.'),
  last: P('The last box has its own rule. It also pays more.', 'Viimeisellä laatikolla on oma sääntö. Se maksaa enemmän.'),
  kiosk: P('You pay with the money you made. Coffee undoes a strike.', 'Maksat ansaitsemillasi rahoilla. Kahvi poistaa virheen.'),
  bag: P('Things of one colour make each other pay more.', 'Samanväriset saavat toisensa maksamaan enemmän.'),
  big: P('Pick one. The third pays most, and is the hardest.', 'Valitse yksi. Kolmas maksaa eniten, ja on niistä vaikein.'),
  door: P('On time, so you get to choose. A story has three parts.', 'Ajoissa, joten saat valita. Tarinassa on kolme osaa.'),
  zombies: ZOMBIE_TIP,
  cold: P('The flakes are the cold. Full means six minutes indoors.', 'Hiutaleet ovat kylmyys. Täynnä: kuusi minuuttia sisällä.'),
  way: P('The minutes go all the way to the door.', 'Minuutit ovat ovelle asti.'),
  skip: P('Asking for another costs a minute and a tenth of a star.', 'Toisen pyytäminen maksaa minuutin ja kymmenyksen tähteä.'),
  side: P('A favour is money on the side. Your box is still on the clock.', 'Palveluksesta saa lisärahaa. Laatikon aika juoksee silti.'),
  halt: P('One line has stopped. The others have not.', 'Yksi linja seisoo. Muut kulkevat.'),
  strike: P('That was a strike. The third one ends the shift.', 'Se oli virhe. Kolmas lopettaa vuoron.'),
  strike2: P('That was a strike. The second one ends the shift.', 'Se oli virhe. Toinen lopettaa vuoron.'),
};
// what it says while the shift starts, to somebody it knows
export const HELLOS = [
  [4.95, P('Back again. Perfect last time. Suspicious.', 'Taas täällä. Viimeksi täydellistä. Epäilyttävää.')],
  [4, P('Back again. Last time was fine. Do not get proud.', 'Taas täällä. Viimeksi meni hyvin. Älä ylpisty.')],
  [3, P('Back again. We have seen better.', 'Taas täällä. Olemme nähneet parempaakin.')],
  [0, P('Back again. We have seen worse. Once.', 'Taas täällä. Olemme nähneet huonompaakin. Kerran.')],
];
// what it makes of a shift, on the end card
export const VERDICTS = [
  [4.95, P('Perfect. We are checking for errors.', 'Täydellistä. Etsimme virhettä.')],
  [4.5, P('Very good. We have told nobody.', 'Oikein hyvä. Emme ole kertoneet kenellekään.')],
  [4, P('Good. Said no contract ever.', 'Hyvä. Tätä ei lue missään sopimuksessa.')],
  [3, P('Acceptable, says the form.', 'Hyväksyttävä, sanoo lomake.')],
  [2, P('We have muted your reviews.', 'Mykistimme arvostelusi.')],
  [0, P('Please hand in the bag. Joking. Mostly.', 'Palauta laukku. Vitsi. Melkein.')],
];

// ── the rating ─────────────────────────────────────────────────────────────
// The stars of one delivery: what the customer could see. `how` is 'lost' or 'sold' when it never came.
export function starsOf({ late = false, over = 0, mult = 1, race = null, how = null } = {}) {
  if (how) return 1;
  if (late) return over <= LATE_LITTLE ? 3 : 2;
  if (race === 'lost') return 3;
  return mult < 1 ? 4 : 5;
}
export function ratingOf(s) {
  const r = s?.reviews || [], mean = r.length ? r.reduce((n, x) => n + x.stars, 0) / r.length : 5;
  return Math.max(1, Math.min(5, mean - SKIP_COST * (s?.skips || 0)));
}
export const showRating = r => (Math.round(r * 10) / 10).toFixed(1);
const under = (table, r) => table.find(([min]) => r >= min)[1][0];
export const verdictOf = r => under(VERDICTS, Math.round(r * 10) / 10);
export const helloOf = last => (Number.isFinite(last) && last >= 1 ? under(HELLOS, last) : null);

// ── which line ─────────────────────────────────────────────────────────────
const hash = str => { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
// the n-th draw from a pool for this shift: a walk through all of it, so nothing is said twice in one shift
// before everything has been said once
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export function drawn(pool, seed, name, n) { const N = pool.length; let step = 1 + hash(`${name}:step:${seed}`) % Math.max(1, N - 1); while (gcd(step, N) !== 1) step++; return pool[(hash(`${name}:${seed}`) + n * step) % N]; }

// One remark for the card on the table, or none. `card` is journey.js card(), `s` the run, `heard` what it has
// said this shift: a small set (a skip, a lost parcel) that has run dry gives way to the ordinary remarks.
export function noteFor(s, card, heard = new Set()) {
  if (!card) return null;
  const seed = s.seed, n = s.reviews.length;
  const at = (k, i = n) => { const p = NOTES[k]; for (let j = 0; j < p.length; j++) { const l = drawn(p, seed, k, i + j)[0]; if (!heard.has(l)) return l; } return null; };
  if (card.kind === 'perk') return at('perk', n - 1);
  if (card.kind !== 'dispatch' || card.mission) return null;   // an errand's card has its own words
  if (card.at) return null;                                    // the day is news enough
  const o = s.offer, last = s.reviews.at(-1), own = NOTES[o?.cargo], i = n + s.skips, any = () => at('any', i) || drawn(NOTES.any, seed, 'any', i)[0];
  if (card.fork) return at('fork');
  // (v4.7) NIGHT, a parcel of a kind you have found out: the app's own word for it, before anything else it has to say
  const met = s.run.id === 'night' && toldBefore(s.known) >= ANSWER, first1 = BEFORE_NOTES[0][0];
  if (met && toldBefore(s.memory?.doors) < ANSWER && !heard.has(first1)) return first1;   // the job after you were told: it says so itself
  const kind = !o?.sealed && kindOf(o?.contents); if (kind) return drawn(HOT_NOTES[kind], seed, kind, n)[0];
  const first = o?.sealed ? 'sealed' : o?.rival ? 'race' : s.log.at(-1)?.skip ? 'skipped' : last?.how ? 'gone' : last?.late ? 'late'
    : !s.run.endless && n === s.target - 1 ? 'last' : s.streak === 3 ? 'streak' : s.run.id === 'night' ? (met && hash(`before:${seed}:${n}`) % 3 === 0 ? 'before' : s.mob && hash(`mob:${seed}:${n}`) % 4 === 0 ? 'mob' : (s.secrets?.order | 0) >= REVEALED && hash(`after:${seed}:${n}`) % 3 ? 'after' : 'night') : s.run.moped && hash(`hard:${seed}:${n}:${s.skips}`) % 4 ? 'hard' : own && hash(`own:${seed}:${n}:${s.skips}`) % 3 === 0 ? o.cargo : 'any';
  return at(first, i) || any();
}
export function reviewLine(s, r, n = s.reviews.length - 1) { const hot = r.stars >= 4 && !r.how && kindOf(s.seen[n]?.contents); if (hot) return drawn(HOT_REVIEWS[hot], s.seed, `hot${hot}`, n)[0];
  const k = r.race === 'lost' && !r.late ? 'her' : r.stars; return drawn((s.run.skin === 'night' && LATE_REVIEWS[k]) || REVIEWS[k], s.seed, `r${k}`, n)[0]; }

// Which rule this card is the moment for, of those not said yet: one at a time.
export function tipFor(s, card, said = {}) {
  if (!card) return null;
  const strikes = s.run.strikes || 0, c = [
    [!(s.memory?.runs | 0) && !s.run.skin && card.kind === 'plan' && !s.done && !card.boss, 'first'], [card.kind === 'bag' && card.why === 'kiosk', 'kiosk'],
    [!!card.boss, 'last'], [card.kind === 'route' && !!said.way && card.options.some(o => o.way?.late), 'late'],
    [card.kind === 'story' && card.options.some(o => o.stakes?.odds), 'odds'], [card.kind === 'story' && !!said.odds && card.options.some(o => o.price >= 20), 'price'],
    [card.kind === 'plan' && !card.boss, 'big'], [card.kind === 'door', 'door'], [(card.kind === 'bag' || card.kind === 'door') && s.bag.length > 0, 'bag'],
    [s.strikes === 1 && strikes === 3 && (card.kind === 'dispatch' || card.kind === 'plan'), 'strike'], [s.strikes === 1 && strikes === 2 && (card.kind === 'dispatch' || card.kind === 'plan'), 'strike2'],
    [!!s.run.moped && card.kind === 'route' && said.way, 'cold'], [!!s.mob && card.kind === 'route' && said.way, 'zombies'], [card.kind === 'route' && !s.detour?.on, 'way'], [card.kind === 'dispatch' && !card.boss && !card.mission && !card.fork && s.reviews.length > 0, 'skip'],
    [card.state === 'detour', 'side'], [card.kind === 'halt', 'halt']];
  const hit = c.find(([on, id]) => on && !said[id]); return hit ? { id: hit[1], text: TIPS[hit[1]][0] } : null;
}

// Aino's story (cards.js `dispatch1`–`4`): the only thing the app has ever meant.
export const isApp = card => !!card && (card.kind === 'dispatch' || card.kind === 'plan' || card.kind === 'perk' || /^dispatch\d$/.test(card.id || ''));

// ── what it keeps on this device ───────────────────────────────────────────
const KEY = 'tokoMoveApp', store = () => { try { return globalThis.localStorage; } catch { return null; } };
export function loadApp(st = store()) {
  let raw = {}; try { raw = JSON.parse(st?.getItem(KEY) || '{}'); } catch { raw = {}; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = {};
  const tips = raw.tips && typeof raw.tips === 'object' && !Array.isArray(raw.tips) ? Object.fromEntries(Object.keys(TIPS).filter(k => raw.tips[k]).map(k => [k, 1])) : {};
  return { tips, last: raw.last >= 1 && raw.last <= 5 ? Number(raw.last) : null };
}
export function keepApp(patch, st = store()) { const a = loadApp(st), b = { tips: { ...a.tips, ...(patch.tips || {}) }, last: patch.last ?? a.last }; try { st?.setItem(KEY, JSON.stringify(b)); } catch {} return b; }

// every line it can say, for lang.js and the gate
export const APP_LINES = [...Object.values(NOTES).flat(), ...Object.values(REVIEWS).flat(), ...Object.values(TIPS), ...HELLOS.map(x => x[1]), ...VERDICTS.map(x => x[1])];
