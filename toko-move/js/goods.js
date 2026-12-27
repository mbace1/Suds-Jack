// Toko Move v4.7 — WHAT ELSE IS IN THE BAG. Owner, 2026-12-25: "night shift you discover you are moving organs,
// guns, drugs, etc / Overall darker."
//
// The cold box (secrets.js) is the organs. This is the rest: six kinds of goods, each found out once, on the night a
// parcel gives itself away. Found out, a kind turns up in
// the parcels for good; the app has its own word for it, so a courier who knows can tell from the job card.
//
// (v5.1) Owner: "The suit case having a person in it is a bit too weird. These can be weird, but not too
// unbelievable. Sometimes it's just drugs or a weapon delivered to a gangster. Sometimes it could be the cops
// busting you." So nothing in a parcel is alive or impossible, one man in a tracksuit gets most of it, and THE
// POLICE (below) can take it off you.
//
// The rules are the secrets' (secrets.js): NIGHT only, never on a first shift, no dice, no way out, and finding out
// never costs the parcel. The police do, and only they. Nobody is shot, nobody takes anything, and nothing here says how anything is done.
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
      o(P('Brush it off', 'Pyyhi ne pois'), P('The wind takes it. A dog on a lead stops, sits down and looks at you.', 'Tuuli vie ne. Hihnassa kulkeva koira pysähtyy, istuu ja katsoo sinua.')),
      o(P('Say it is for a bakery', 'Sano, että ne menevät leipomoon'), P('"It is always for a bakery," writes the app. "The bakery has never baked."', '"Aina ne menevät leipomoon", sovellus kirjoittaa. "Leipomo ei ole koskaan leiponut."')),
      o(P('Follow the pigeon', 'Seuraa pulua'), P('It knows the door. Somebody pays you to take the pigeon away again.', 'Se tietää oven. Joku maksaa siitä, että viet pulun pois.'), { time: 20, cash: 12, ...sp })] },
  { id: 'cash', is: P('a brick of fifties, still wet', 'tiili viisikymppisiä, yhä märkiä'), icon: 'cash', after: 4, name: P('The wet money', 'Märät rahat'), line: P('The app prints its own money. It pays you in it.', 'Sovellus painaa omat rahansa. Niillä se maksaa sinulle.'),
    text: P('Fifties, a whole brick of them, still wet. They all have the same number. So do the ones in your pocket.', 'Viisikymppisiä, tiilen verran, yhä märkiä. Kaikissa on sama numero. Niin on niissäkin, jotka ovat taskussasi.'), opts: [
      o(P('Blow on them', 'Puhalla niihin'), P('The bridge on the top one comes off on your thumb. It is a nice bridge.', 'Ylimmän silta tarttuu peukaloosi. Se on hieno silta.')),
      o(P('Ask to be paid in something else', 'Pyydä palkka jossain muussa'), P('"We also have coupons," writes the app. "Also printed today."', '"Meillä on myös kuponkeja", sovellus kirjoittaa. "Nekin on painettu tänään."')),
      o(P('Keep one for luck', 'Pidä yksi onnen vuoksi'), P('"Fine. It is a fifty," writes the app. Seven euros are taken as real.', '"Selvä. Se on viisikymppinen", sovellus kirjoittaa. Siitä seitsemän euroa menee täydestä.'), { cash: 7, ...sp })] },
  { id: 'names', is: P('nine passports, the same man in all of them', 'yhdeksän passia, kaikissa sama mies'), icon: 'names', after: 5, name: P('The nine passports', 'Yhdeksän passia'), line: P('One man is leaving the country nine times. The app sells him the names.', 'Yksi mies lähtee maasta yhdeksän kertaa. Sovellus myy hänelle nimet.'),
    text: P('Nine passports, nine names, one man. He has tried nine moustaches.', 'Yhdeksän passia, yhdeksän nimeä, yksi mies. Hän on kokeillut yhdeksiä viiksiä.'), opts: [
      o(P('Pick the best moustache', 'Valitse parhaat viikset'), P('Number six. With number six he looks like an honest man.', 'Kuudennet. Niissä hän näyttää kunnon mieheltä.')),
      o(P('Look for your own name', 'Etsi omaa nimeäsi'), P('It is not there. Until now you had not thought it might be.', 'Sitä ei ole. Tähän asti et ollut ajatellutkaan, että voisi olla.')),
      o(P('Put them in order', 'Pane ne järjestykseen'), P('By moustache, the smallest first. The app calls that service.', 'Viiksien mukaan, pienimmästä alkaen. Sovelluksen mielestä se on palvelua.'), { pay: 1.25, ...sp })] },
  { id: 'boss', is: P('a gold chain, heavier than the label says', 'kultaketju, painavampi kuin lapussa lukee'), icon: 'chain', after: 6, where: 'stop', name: P('The man in the tracksuit', 'Verkkariasuinen mies'), line: P('It all goes to one man in a tracksuit. He tips well, and he has your name.', 'Kaikki menee yhdelle verkkariasuiselle miehelle. Hän maksaa hyvin, ja hänellä on nimesi.'),
    text: P('A black car stops. "That one is mine," says a man in a tracksuit. He uses your first name.', 'Musta auto pysähtyy. "Tuo on minun", sanoo verkkariasuinen mies. Hän sanoo sinua etunimeltä.'), opts: [
      o(P('Say you only do doors', 'Sano, että viet vain ovelle'), P('He laughs. A moment later so do the other three. "At the door, then."', 'Hän nauraa. Hetken päästä nauravat ne kolme muutakin. "No, ovelle sitten."')),
      o(P('Ask who he is', 'Kysy, kuka hän on'), P('"A customer," he says. "All of them, in fact."', '"Asiakas", hän sanoo. "Oikeastaan ne kaikki."')),
      o(P('Say good evening', 'Toivota hyvää iltaa'), P('He likes manners. He folds fifteen euros into your top pocket and pats it twice.', 'Hän pitää käytöstavoista. Hän taittelee rintataskuusi viisitoista euroa ja taputtaa kahdesti.'), { cash: 15, ...sp })] },
  { id: 'proof', is: P('one glove, in a police evidence bag', 'yksi hanska poliisin todistepussissa'), icon: 'glove', after: 7, name: P('The glove', 'Hanska'), line: P('Evidence leaves the police archive by tram. You are the tram.', 'Todisteet lähtevät poliisin arkistosta ratikalla. Sinä olet se ratikka.'),
    text: P('A police evidence bag with one glove in it. Somebody has carried it out of the archive.', 'Poliisin todistepussi, jossa on yksi hanska. Joku on kantanut sen ulos arkistosta.'), opts: [
      o(P('Read the label', 'Lue lappu'), P('"Not to leave the building." You are three stops from the building.', '"Ei saa viedä rakennuksesta." Olet kolmen pysäkin päässä rakennuksesta.')),
      o(P('Ask who wants it', 'Kysy, kuka sen haluaa'), P('"The owner of the other one," writes the app.', '"Toisen hanskan omistaja", sovellus kirjoittaa.')),
      o(P('Put your own gloves on first', 'Pane ensin omat hanskat käteen'), P('"Tidy," it writes. "That is why we chose you."', '"Siistiä", se kirjoittaa. "Siksi valitsimme sinut."'), { pay: 1.5, ...very })] },
];
export const GOODS_ALL = GOODS.length;

// ── what a parcel turns out to be, once its kind is known ── [the kind, English, Finnish]
const G = (kind, en, fi) => ({ kind, line: P(en, fi) });
export const HOT = {
  documents: [G('guns', 'the manual for a rifle, coffee on page one', 'kiväärin käyttöohje, kahvia ensimmäisellä sivulla'), G('cash', 'forty payslips, still wet', 'neljäkymmentä palkkakuittia, yhä märkiä'), G('names', 'a birth certificate for a man of fifty, dated today', 'viisikymppisen miehen syntymätodistus, päivätty tänään'), G('boss', 'a list of people who owe him money', 'lista ihmisistä, jotka ovat hänelle velkaa'), G('proof', 'a confession, signed, the crime left blank', 'allekirjoitettu tunnustus, rikoksen kohta tyhjä')],
  'hot food': [G('guns', 'a loaf of bread, with a pistol in it', 'leipä, jonka sisällä on pistooli'), G('drugs', 'a pizza, extra flour, no pizza', 'pizza, reilusti jauhoja, ei pizzaa'), G('boss', 'forty meatballs, for the man in the tracksuit', 'neljäkymmentä lihapullaa verkkariasuiselle miehelle')],
  parts: [G('guns', 'a pistol, in a shoe box', 'pistooli kenkälaatikossa'), G('drugs', 'a brick of white powder, taped', 'tiilen kokoinen teipattu paketti valkoista jauhetta'), G('cash', 'a printing plate, for twenties', 'painolaatta kahdenkympin seteleille'), G('names', 'two number plates, in your name', 'kaksi rekisterikilpeä, sinun nimissäsi')],
  fragile: [G('guns', 'a grenade, marked FRAGILE twice', 'käsikranaatti, kahdesti merkitty SÄRKYVÄKSI'), G('drugs', 'a snow globe, and that is not snow', 'lumisadepallo, eikä se ole lunta'), G('proof', 'a wine glass, dusted for fingerprints', 'viinilasi, josta on otettu sormenjäljet')],
  equipment: [G('guns', 'curtain rods, eleven of them, oiled', 'verhotankoja, yksitoista, öljyttyjä'), G('drugs', 'a chemistry set, used all week', 'kemian kokeilupakkaus, koko viikon käytössä'), G('boss', 'a baseball bat, and no ball', 'pesäpallomaila, ei palloa')],
  express: [G('guns', 'one bullet, first class', 'yksi luoti, ensimmäisessä luokassa'), G('drugs', 'a very small bag, and nine missed calls', 'hyvin pieni pussi ja yhdeksän vastaamatonta puhelua'), G('names', 'a passport, the paint still wet', 'passi, maali yhä märkää'), G('boss', 'a phone with one number in it', 'puhelin, jossa on yksi numero')],
  'fresh food': [G('guns', 'a salmon, heavier than a salmon', 'lohi, painavampi kuin lohi'), G('drugs', 'mushrooms, not for soup', 'sieniä, ei keittoon'), G('cash', 'a cabbage made of fifties', 'viisikymppisistä tehty kaali')],
  'market goods': [G('drugs', 'a teddy bear, full of flour', 'nalle täynnä jauhoja'), G('cash', 'a mattress that rustles', 'patja, joka rapisee'), G('boss', 'a shoe box of cash, for the man in the black car', 'kenkälaatikollinen rahaa mustan auton miehelle'), G('proof', 'a rolled-up carpet, just the right length', 'rullalle kääritty matto, juuri sopivan pituinen')],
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
  boss: [P('He is in the black car. Do not get in.', 'Hän on mustassa autossa. Älä mene kyytiin.'), P('Call him sir. Do not call him anything else.', 'Teitittele häntä. Älä sano mitään muuta.')],
  proof: [P('Gloves on. And keep them on.', 'Hanskat käteen. Ja pidä ne kädessä.'), P('You were at home all evening. Practise that.', 'Olit koko illan kotona. Harjoittele sitä.')],
};
// ── and the customer's, when it came in time ──
export const HOT_REVIEWS = {
  guns: [P('It works. So I am told.', 'Se toimii. Niin minulle kerrottiin.'), P('I ordered twelve. Stay where you are.', 'Tilasin kaksitoista. Pysy siinä.')],
  drugs: [P('I cleaned the flat. And next door. And yours.', 'Siivosin asunnon. Ja naapurin. Ja sinun.'), P('Nobody here has slept since. Lovely.', 'Täällä ei ole nukuttu sen jälkeen. Ihanaa.')],
  cash: [P('I dried it on the radiator. The radiator is rich.', 'Kuivasin sen patterilla. Patteri on rikas.'), P('The bank laughed. Then the bank rang somebody.', 'Pankissa naurettiin. Sitten pankki soitti jollekulle.')],
  names: [P('I have always been called Raimo.', 'Nimeni on aina ollut Raimo.'), P('Good photo. Who is it?', 'Hyvä kuva. Kuka siinä on?')],
  boss: [P('Good kid. Nobody touches the good kid.', 'Hyvä tyyppi. Hyvään tyyppiin ei kosketa.'), P('I know where you live. That is a compliment.', 'Tiedän, missä asut. Se on kohteliaisuus.')],
  proof: [P('They found it. Exactly where we put it.', 'He löysivät sen. Juuri sieltä, minne panimme.'), P('See you on the news.', 'Nähdään uutisissa.')],
};

// ── the cards, in cards.js's own shape ── (`is`: what that parcel held all along)
export const goodsCard = n => { const d = GOODS[n]; return d ? { id: `goods${n + 1}`, arc: 'secret', tone: ['scary'], where: d.where || 'any', mood: 'notice', icon: d.icon, secret: { id: 'goods', step: n + 1 }, is: d.is[0], text: d.text[0],
  options: d.opts.map(({ label, say, ...x }) => ({ label: label[0], say: say[0], ...x })) } : null; };
// the kind this night gives away, if any: one a night, each after its night of the cold box
export const goodsDue = (secrets = {}) => { const n = secrets.goods | 0, d = GOODS[n]; return d && (secrets.order | 0) >= d.after ? goodsCard(n) : null; };

// ── THE POLICE (v5.1) ── on every other night, once you know about the guns: a car pulls up while you carry something
// you should not. Open the bag and the parcel is gone, and that is a strike; talk, and it may be; or lose four
// minutes in the back yards and keep it. With a clean parcel (the last job only) they are just two tired people.
// Every button says what it does.
export const POLICE = {
  text: P('A police car pulls up. Two officers get out, slowly. "What is in the bag?"', 'Poliisiauto pysähtyy. Kaksi poliisia nousee autosta, hitaasti. "Mitä laukussa on?"'),
  hot: [
    o(P('Open the bag', 'Avaa laukku'), P('They look in. They look at you. "Busted," says the younger one, almost kindly.', 'He katsovat laukkuun. He katsovat sinua. "Jäit kiinni", sanoo nuorempi, melkein ystävällisesti.'), { lost: true }),
    { label: P('Say it is flour, for a bakery', 'Sano, että se on jauhoja leipomoon'), risk: { odds: 'maybe', win: { time: 20, say: P('It is late, and they want to go home. "Bake well," they say.', 'On myöhä, ja he haluavat kotiin. "Hyviä leivonnaisia", he sanovat.') },
      lose: { lost: true, say: P('"Which bakery?" asks the older one. You do not know a bakery.', '"Mihin leipomoon?" kysyy vanhempi. Et tiedä yhtään leipomoa.') } } },
    o(P('Leave through the back yards', 'Lähde takapihojen kautta'), P('Four yards, three fences, one dog. Behind you a torch goes the wrong way.', 'Neljä pihaa, kolme aitaa, yksi koira. Takanasi taskulamppu menee väärään suuntaan.'), { time: 240, ...sp })],
  clean: [
    o(P('Open the bag', 'Avaa laukku'), P('They look for a long time. It is only a parcel. They are a little disappointed.', 'He katsovat pitkään. Se on vain paketti. He ovat vähän pettyneitä.'), { time: 30 }),
    o(P('Ask what they are looking for', 'Kysy, mitä he etsivät'), P('"A courier," they say. They look at your jacket, and at the next courier.', '"Lähettiä", he sanovat. He katsovat takkiasi ja sitten seuraavaa lähettiä.'), { time: 20 }),
    o(P('Tell them about the black car', 'Kerro mustasta autosta'), P('They write it all down. You get ten euros, and a number to call.', 'He kirjoittavat kaiken ylös. Saat kympin ja numeron, johon soittaa.'), { time: 40, cash: 10, ...sp })],
};
const flat = x => ({ ...x, say: x.say[0] });
export const policeCard = hot => ({ id: 'police', arc: 'secret', police: true, tone: ['risky'], where: 'stop', mood: 'warning', icon: 'police', text: POLICE.text[0],
  options: POLICE[hot ? 'hot' : 'clean'].map(({ label, say, risk, ...x }) => ({ label: label[0], ...(risk ? { risk: { odds: risk.odds, win: flat(risk.win), lose: flat(risk.lose) } } : { say: say[0] }), ...x })) });
export const policeDue = (secrets = {}, dice = 0) => (secrets.goods | 0) >= 1 && dice % 2 === 0;
const POLICE_LINES = [POLICE.text, ...[...POLICE.hot, ...POLICE.clean].flatMap(x => [x.label, ...(x.risk ? [x.risk.win.say, x.risk.lose.say] : [x.say])])];

export const GOODS_LINES = [...POLICE_LINES, ...GOODS.flatMap(d => [d.name, d.line, d.is, d.text, ...d.opts.flatMap(x => [x.label, x.say])]), ...Object.values(HOT).flat().map(x => x.line), ...Object.values(HOT_NOTES).flat(), ...Object.values(HOT_REVIEWS).flat()];
