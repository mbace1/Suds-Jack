// Toko Move v4.7 — WHAT ELSE IS IN THE BAG. Owner, 2026-12-25: "night shift you discover you are moving organs,
// guns, drugs, etc / Overall darker."
//
// The cold box (secrets.js) is the organs. This is the rest: six kinds of goods, each found out once, on the night a
// parcel gives itself away, and the last of them is why nobody hands in their notice. Found out, a kind turns up in
// the parcels for good; the app has its own word for it, so a courier who knows can tell from the job card.
//
// The rules are the secrets' (secrets.js): NIGHT only, never on a first shift, no dice, no way out, and none of it
// costs the parcel. Nobody is shot, nobody takes anything, and nothing here says how anything is done.
//
// Pure: no DOM, no imports. [English, Finnish] everywhere.
const P = (en, fi) => [en, fi];
const o = (label, say, more = {}) => ({ label, say, time: 0, ...more }), sp = { tier: 'special' }, very = { tier: 'very' };

// `after`: how many nights of the cold box come first. Guns and drugs before the lid opens, the rest after it
export const GOODS = [
  { id: 'guns', is: P('curtain rods, eleven of them, oiled', 'verhotankoja, yksitoista, öljyttyjä'), icon: 'guns', after: 1, name: P('The curtain rods', 'Verhotangot'), line: P('The curtain rods are guns. There are eleven. There were twelve.', 'Verhotangot ovat aseita. Niitä on yksitoista. Niitä oli kaksitoista.'),
    text: P('The box marked CURTAIN RODS has split. They are not curtain rods. They are oiled, and there are eleven.', 'Laatikko, jossa lukee VERHOTANKOJA, on haljennut. Ne eivät ole verhotankoja. Ne on öljytty, ja niitä on yksitoista.'), opts: [
      o(P('Tape it shut', 'Teippaa se kiinni'), P('"Good," writes the app. "Ten people know now. It was eleven this morning."', '"Hyvä", sovellus kirjoittaa. "Nyt asian tietää kymmenen ihmistä. Aamulla heitä oli yksitoista."')),
      o(P('Count them again', 'Laske ne uudestaan'), P('Eleven. The order says twelve. Somebody near you is standing very straight.', 'Yksitoista. Tilauksessa lukee kaksitoista. Joku lähelläsi seisoo hyvin suorana.')),
      o(P('Ask what the curtains are for', 'Kysy, mihin verhot tulevat'), P('"So that nobody sees in." You get ten euros for looking the other way.', '"Ettei kukaan näe sisään." Saat kympin siitä, että katsot muualle.'), { cash: 10, ...sp })] },
  { id: 'drugs', is: P('flour, a little less than there was', 'jauhoja, vähän vähemmän kuin lähtiessä'), icon: 'flour', after: 2, name: P('The flour', 'Jauhot'), line: P('The flour is drugs. The bakery has never baked. The pigeon is a regular.', 'Jauhot ovat huumeita. Leipomo ei ole koskaan leiponut. Pulu on kanta-asiakas.'),
    text: P('Your bag is leaking flour. A pigeon has tried some. It has walked in a circle since, very proudly.', 'Laukustasi valuu jauhoja. Pulu maistoi niitä. Siitä asti se on kävellyt ympyrää, hyvin ylpeänä.'), opts: [
      o(P('Brush it off', 'Pyyhi ne pois'), P('The wind takes it. Down the street the windows light up, one after another.', 'Tuuli vie ne. Kadun varrella syttyvät ikkunat, yksi toisensa jälkeen.')),
      o(P('Say it is for a bakery', 'Sano, että ne menevät leipomoon'), P('"It is always for a bakery," writes the app. "The bakery has never baked."', '"Aina ne menevät leipomoon", sovellus kirjoittaa. "Leipomo ei ole koskaan leiponut."')),
      o(P('Follow the pigeon', 'Seuraa pulua'), P('It knows the door. It has been before. It says you are with it, and you are paid.', 'Se tietää oven. Se on käynyt siellä ennenkin. Se sanoo, että olet sen seurassa, ja saat rahaa.'), { time: 20, cash: 12, ...sp })] },
  { id: 'cash', is: P('a brick of fifties, still wet', 'tiili viisikymppisiä, yhä märkiä'), icon: 'cash', after: 4, name: P('The wet money', 'Märät rahat'), line: P('The app prints its own money. It pays you in it.', 'Sovellus painaa omat rahansa. Niillä se maksaa sinulle.'),
    text: P('Fifties, a whole brick of them, still wet. They all have the same number. So do the ones in your pocket.', 'Viisikymppisiä, tiilen verran, yhä märkiä. Kaikissa on sama numero. Niin on niissäkin, jotka ovat taskussasi.'), opts: [
      o(P('Blow on them', 'Puhalla niihin'), P('The bridge on the top one comes off on your thumb. It is a nice bridge.', 'Ylimmän silta tarttuu peukaloosi. Se on hieno silta.')),
      o(P('Ask to be paid in something else', 'Pyydä palkka jossain muussa'), P('"We also have coupons," writes the app. "Also printed today."', '"Meillä on myös kuponkeja", sovellus kirjoittaa. "Nekin on painettu tänään."')),
      o(P('Keep one for luck', 'Pidä yksi onnen vuoksi'), P('"Fine. It is a fifty," writes the app. Seven euros are taken as real.', '"Selvä. Se on viisikymppinen", sovellus kirjoittaa. Siitä seitsemän euroa menee täydestä.'), { cash: 7, ...sp })] },
  { id: 'names', is: P('nine passports, one of them yours', 'yhdeksän passia, yksi niistä sinun'), icon: 'names', after: 5, name: P('The nine passports', 'Yhdeksän passia'), line: P('One of the passports is yours. It has both dates in it.', 'Yksi passeista on sinun. Siihen on merkitty molemmat päivät.'),
    text: P('Nine passports, nine names, nine birthdays. The ninth is yours. Somebody has filled in the other date.', 'Yhdeksän passia, yhdeksän nimeä, yhdeksän syntymäpäivää. Yhdeksäs on sinun. Joku on täyttänyt toisenkin päivän.'), opts: [
      o(P('Look at the date', 'Katso päivää'), P('It is a Tuesday. You have never liked Tuesdays.', 'Se on tiistai. Et ole koskaan pitänyt tiistaista.')),
      o(P('Look at the photo', 'Katso kuvaa'), P('You are smiling. You do not know the wall behind you.', 'Hymyilet. Et tunnista seinää takanasi.')),
      o(P('Cross the date out', 'Vedä päivä yli'), P('The app thanks you for the correction. It is a Monday now.', 'Sovellus kiittää korjauksesta. Nyt se on maanantai.'), { pay: 1.25, ...sp })] },
  { id: 'person', is: P('a suitcase, breathing', 'matkalaukku, joka hengittää'), icon: 'suitcase', after: 6, name: P('The suitcase', 'Matkalaukku'), line: P('There is a witness in the suitcase. He saw everything. He saw you.', 'Matkalaukussa on todistaja. Hän näki kaiken. Hän näki sinut.'),
    text: P('The suitcase asks if you could please stop swinging it.', 'Matkalaukku kysyy, voisitko ystävällisesti olla heiluttamatta sitä.'), opts: [
      o(P('Say sorry', 'Pyydä anteeksi'), P('"Never mind," it says. "Everybody thinks I am dead. Walk normally."', '"Ei se mitään", se sanoo. "Kaikki luulevat, että olen kuollut. Kävele normaalisti."')),
      o(P('Ask who is in there', 'Kysy, kuka siellä on'), P('"Nobody," says the suitcase, with feeling.', '"Ei kukaan", matkalaukku sanoo tunteella.')),
      o(P('Buy it a coffee', 'Osta sille kahvi'), P('A hand comes out, takes the cup and gives you eleven euros. The zip closes.', 'Käsi tulee ulos, ottaa mukin ja antaa sinulle yksitoista euroa. Vetoketju sulkeutuu.'), { time: 20, cash: 11, ...sp })] },
  { id: 'proof', is: P('one glove, dated tomorrow', 'yksi hanska, päivätty huomiselle'), icon: 'glove', after: 7, name: P('The glove', 'Hanska'), line: P('The evidence is dated tomorrow. It is your glove. That is why nobody leaves.', 'Todiste on päivätty huomiselle. Se on sinun hanskasi. Siksi kukaan ei lähde.'),
    text: P('A police evidence bag, dated tomorrow. In it there is one glove. You look at your hands.', 'Poliisin todistepussi, päivätty huomiselle. Sisällä on yksi hanska. Katsot käsiäsi.'), opts: [
      o(P('Count your gloves', 'Laske hanskasi'), P('One.', 'Yksi.')),
      o(P('Ask what happens tomorrow', 'Kysy, mitä huomenna tapahtuu'), P('"A night like any other," writes the app. "Somebody will have seen you."', '"Yö kuten muutkin", sovellus kirjoittaa. "Joku on nähnyt sinut."')),
      o(P('Put the other one in too', 'Pane toinenkin pussiin'), P('"Tidy," it writes. "That is why we chose you."', '"Siistiä", se kirjoittaa. "Siksi valitsimme sinut."'), { pay: 1.5, ...very })] },
];
export const GOODS_ALL = GOODS.length;

// ── what a parcel turns out to be, once its kind is known ── [the kind, English, Finnish]
const G = (kind, en, fi) => ({ kind, line: P(en, fi) });
export const HOT = {
  documents: [G('guns', 'the manual for a rifle, coffee on page one', 'kiväärin käyttöohje, kahvia ensimmäisellä sivulla'), G('cash', 'forty payslips, still wet', 'neljäkymmentä palkkakuittia, yhä märkiä'), G('names', 'a birth certificate for a man of fifty, dated today', 'viisikymppisen miehen syntymätodistus, päivätty tänään'), G('proof', 'a confession, signed, the crime left blank', 'allekirjoitettu tunnustus, rikoksen kohta tyhjä')],
  'hot food': [G('guns', 'a loaf of bread with a trigger', 'leipä, jossa on liipaisin'), G('drugs', 'a pizza, extra flour, no pizza', 'pizza, reilusti jauhoja, ei pizzaa'), G('person', 'soup for one suitcase', 'keitto yhdelle matkalaukulle')],
  parts: [G('guns', 'a silencer, gift-wrapped', 'äänenvaimennin lahjapaperissa'), G('drugs', 'a spare tyre full of flour', 'vararengas täynnä jauhoja'), G('cash', 'a printing plate, for twenties', 'painolaatta kahdenkympin seteleille'), G('names', 'two number plates, in your name', 'kaksi rekisterikilpeä, sinun nimissäsi')],
  fragile: [G('guns', 'a grenade, marked FRAGILE twice', 'käsikranaatti, kahdesti merkitty SÄRKYVÄKSI'), G('drugs', 'a snow globe, and that is not snow', 'lumisadepallo, eikä se ole lunta'), G('proof', 'a wine glass with your fingerprints on it', 'viinilasi, jossa on sinun sormenjälkesi')],
  equipment: [G('guns', 'curtain rods, eleven of them, oiled', 'verhotankoja, yksitoista, öljyttyjä'), G('drugs', 'a chemistry set, used all week', 'kemian kokeilupakkaus, koko viikon käytössä'), G('person', 'a suitcase with air holes', 'matkalaukku, jossa on ilmareikiä')],
  express: [G('guns', 'one bullet, first class', 'yksi luoti, ensimmäisessä luokassa'), G('drugs', 'a very small bag, and nine missed calls', 'hyvin pieni pussi ja yhdeksän vastaamatonta puhelua'), G('names', 'a passport, the paint still wet', 'passi, maali yhä märkää')],
  'fresh food': [G('guns', 'a salmon, heavier than a salmon', 'lohi, painavampi kuin lohi'), G('drugs', 'mushrooms that hum', 'sieniä, jotka hyräilevät'), G('cash', 'a cabbage made of fifties', 'viisikymppisistä tehty kaali')],
  'market goods': [G('drugs', 'a teddy bear, full of flour', 'nalle täynnä jauhoja'), G('cash', 'a mattress that rustles', 'patja, joka rapisee'), G('person', 'a coat, with somebody in it', 'takki, jossa on joku'), G('proof', 'a rolled-up carpet, just the right length', 'rullalle kääritty matto, juuri sopivan pituinen')],
};
const KIND = new Map([...Object.values(HOT).flat().map(x => [x.line[0], x.kind]), ...GOODS.map(d => [d.is[0], d.id])]);
export const kindOf = contents => KIND.get(contents) || null;
export const foundOut = secrets => GOODS.slice(0, Math.max(0, secrets?.goods | 0)).map(g => g.id);
export const hotFor = (secrets, cargo) => { const k = foundOut(secrets); return k.length ? (HOT[cargo] || []).filter(x => k.includes(x.kind)).map(x => x.line) : []; };

// ── the app's own word for it, on the job card ──
export const HOT_NOTES = {
  guns: [P('Say curtain rods. If they ask twice, say it slowly.', 'Sano verhotankoja. Jos he kysyvät uudestaan, sano hitaasti.'), P('Do not drop it. Do not point it.', 'Älä pudota sitä. Älä osoita sillä.')],
  drugs: [P('It is flour. The dog at the station does not agree.', 'Se on jauhoja. Aseman koira on eri mieltä.'), P('If it spills, hold your breath until Thursday.', 'Jos se leviää, pidätä hengitystä torstaihin.')],
  cash: [P('Keep it dry. Drier.', 'Pidä se kuivana. Kuivempana.'), P('Your pay is in there as well. Do not count it.', 'Siellä on palkkasikin. Älä laske sitä.')],
  names: [P('He is called Raimo now. Be patient with him.', 'Hän on nykyään Raimo. Ole kärsivällinen.'), P('The name on the door is new. So is the door.', 'Oven nimi on uusi. Niin on ovikin.')],
  person: [P('If it knocks, knock back. Once.', 'Jos se koputtaa, koputa takaisin. Kerran.'), P('Air holes up. We had one the other way.', 'Ilmareiät ylöspäin. Yksi meni toisin päin.')],
  proof: [P('Gloves on. We have your other pair.', 'Hanskat käteen. Toinen parisi on meillä.'), P('You were at home all evening. Practise that.', 'Olit koko illan kotona. Harjoittele sitä.')],
};
// ── and the customer's, when it came in time ──
export const HOT_REVIEWS = {
  guns: [P('It works. So I am told.', 'Se toimii. Niin minulle kerrottiin.'), P('I ordered twelve. Stay where you are.', 'Tilasin kaksitoista. Pysy siinä.')],
  drugs: [P('I cleaned the flat. And next door. And yours.', 'Siivosin asunnon. Ja naapurin. Ja sinun.'), P('Nobody here has slept since. Lovely.', 'Täällä ei ole nukuttu sen jälkeen. Ihanaa.')],
  cash: [P('I dried it on the radiator. The radiator is rich.', 'Kuivasin sen patterilla. Patteri on rikas.'), P('The bank laughed. Then the bank rang somebody.', 'Pankissa naurettiin. Sitten pankki soitti jollekulle.')],
  names: [P('I have always been called Raimo.', 'Nimeni on aina ollut Raimo.'), P('Good photo. Who is it?', 'Hyvä kuva. Kuka siinä on?')],
  person: [P('He got out. He says hello. Forget his face.', 'Hän pääsi ulos. Hän lähettää terveisiä. Unohda kasvot.'), P('You were never here. Nor was he.', 'Et käynyt täällä. Ei käynyt hänkään.')],
  proof: [P('They found it. Exactly where we put it.', 'He löysivät sen. Juuri sieltä, minne panimme.'), P('See you on the news.', 'Nähdään uutisissa.')],
};

// ── the cards, in cards.js's own shape ── (`is`: what that parcel held all along)
export const goodsCard = n => { const d = GOODS[n]; return d ? { id: `goods${n + 1}`, arc: 'secret', tone: ['scary'], where: 'any', mood: 'notice', icon: d.icon, secret: { id: 'goods', step: n + 1 }, is: d.is[0], text: d.text[0],
  options: d.opts.map(({ label, say, ...x }) => ({ label: label[0], say: say[0], ...x })) } : null; };
// the kind this night gives away, if any: one a night, each after its night of the cold box
export const goodsDue = (secrets = {}) => { const n = secrets.goods | 0, d = GOODS[n]; return d && (secrets.order | 0) >= d.after ? goodsCard(n) : null; };

export const GOODS_LINES = [...GOODS.flatMap(d => [d.name, d.line, d.is, d.text, ...d.opts.flatMap(x => [x.label, x.say])]), ...Object.values(HOT).flat().map(x => x.line), ...Object.values(HOT_NOTES).flat(), ...Object.values(HOT_REVIEWS).flat()];
