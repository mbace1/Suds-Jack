// Toko Move v6.0 — THE BOX. Owner, 2026-12-26: "it's a mystery box delivery, parcels if you will. They have time
// limits and we need to make it a Roguelike. It's also a lot about what can happen while traveling the city,
// sometimes the recipients give things or tell you more." And: "The UI instructions aren't always that clear."
//
// So a job is four plain steps, and every card says which one it is:
//   1 PICK A BOX      three of them: near, normal, big. Where to, how long, how much, and one clue about the inside
//   2 GET THERE       which way, and how many minutes to spare
//   3 ON THE WAY      one thing happens, on every box
//   4 AT THE DOOR     on time, they open it in front of you. Take a thing for the bag, or the money, or ask:
//                     everybody has a story in three parts, and the last part opens a thing for good
// Late, and the door is shut again before you can say anything.
//
// This file is the written half: the kinds of box, the clue for each thing inside, and the twelve people at the
// doors (the same twelve the art order asks for, art/ART-REQUEST-LOCATIONS.md). The rules are journey.js's.
// Food is not here: that is HARD LIFE's (owner: "food delivery should be for the Hard Life mode").
// Pure: [English, Finnish] everywhere. test/boxes.mjs holds it.
const P = (en, fi) => [en, fi];

// the kinds of parcel every run but HARD LIFE carries, by the names deliveries.js gives them
export const KINDS = ['documents', 'parts', 'fragile', 'equipment', 'express'];
// `word` in a sentence, `short` on a button, `rule` what it will not do
export const BOX = {
  documents: { word: P('A flat box', 'Litteä laatikko'), short: P('Flat box', 'Litteä laatikko') },
  parts: { word: P('A box that rattles', 'Laatikko, joka kolisee'), short: P('Rattling box', 'Koliseva laatikko') },
  fragile: { word: P('A fragile box', 'Särkyvä laatikko'), short: P('Fragile box', 'Särkyvä laatikko'), rule: P('no metro', 'ei metroon') },
  equipment: { word: P('A heavy box', 'Painava laatikko'), short: P('Heavy box', 'Painava laatikko'), rule: P('no walking', 'ei kävellen') },
  express: { word: P('An urgent box', 'Kiireinen laatikko'), short: P('Urgent box', 'Kiireinen laatikko') },
};

// ── the clue on the outside, for what is inside (cards.js CONTENTS) ──
export const CLUES = {
  'a contract for a sauna, signed in pencil': P('It smells of birch.', 'Se tuoksuu koivulta.'),
  'three copies of the same apology': P('Somebody wrote SORRY on the tape.', 'Teippiin on kirjoitettu ANTEEKSI.'),
  'a love letter, laminated': P('It will not bend.', 'Se ei taivu.'),
  'a building permit, eleven years late': P('It has nine stamps, all of them red.', 'Siinä on yhdeksän leimaa, kaikki punaisia.'),
  'the minutes of a meeting about meetings': P('Holding it makes you sleepy.', 'Sen pitely väsyttää.'),
  'a map to a place that is now a car park': P('Something is folded nine times.', 'Jokin on taiteltu yhdeksään kertaan.'),
  'one page of a very long book': P('It weighs nothing at all.', 'Se ei paina mitään.'),
  'one sauna-stove knob': P('One small thing rolls about.', 'Jokin pieni pyörii sisällä.'),
  'a bolt the size of your fist': P('Something big slides to one side.', 'Jokin iso liukuu laidasta laitaan.'),
  'a spare piece of a tram': P('Green paint has come off on the tape.', 'Teippiin on tarttunut vihreää maalia.'),
  'forty identical keys to nothing': P('It jingles.', 'Se kilisee.'),
  'a doorbell that plays the national anthem': P('Tilt it, and it plays two notes.', 'Kallista sitä, niin kuuluu kaksi säveltä.'),
  'three left shoes': P('It sounds like somebody walking.', 'Kuulostaa siltä, kuin joku kävelisi.'),
  'a Moomin mug, first edition': P('Somebody drew a small tail on the lid.', 'Kanteen on piirretty pieni häntä.'),
  'a glass bird from Nuutajärvi': P('It rings when the tram brakes.', 'Se helähtää, kun ratikka jarruttaa.'),
  "someone's grandmother's vase, again": P('There is new tape on top of old tape.', 'Vanhan teipin päällä on uutta teippiä.'),
  'a snow globe of a snow globe': P('Something goes round inside, slowly.', 'Sisällä pyörii jokin, hitaasti.'),
  'a chandelier for a very low flat': P('It tinkles when you breathe.', 'Se helisee, kun hengität.'),
  'a karaoke machine': P('It hums a song you know.', 'Se hyräilee tuttua laulua.'),
  'an espresso machine for a ferry': P('It hissed, once.', 'Se sihahti, kerran.'),
  'a set of tuning forks': P('Put it down, and it goes on ringing.', 'Laske se maahan, niin se jää soimaan.'),
  'a very small sauna': P('It is warm.', 'Se on lämmin.'),
  'a bowling ball, and an apology to a floor': P('It wants to go downhill.', 'Se haluaisi alamäkeen.'),
  'a USB stick labelled DO NOT': P('It says DO NOT, and nothing else.', 'Siinä lukee ÄLÄ, eikä muuta.'),
  'two tickets for tonight': P('It says: before the doors open.', 'Siinä lukee: ennen kuin ovet aukeavat.'),
  'a passport that is not yours': P('Somebody has rung about it twice.', 'Joku on soittanut siitä kahdesti.'),
  'a watch that runs backwards': P('It ticks.', 'Se tikittää.'),
  "the spare key to somebody's flat": P('They are waiting on the stairs.', 'Joku odottaa jo rappusissa.'),
  // and after eleven (late.js)
  'a will, the ink still wet': P('Something black is leaking out.', 'Yhdestä kulmasta on tihkunut jotain mustaa.'),
  'a map of a cellar with no door': P('It smells of an old cellar.', 'Se haisee vanhalle kellarille.'),
  'somebody else\'s alibi, typed': P('It says: you did not see this.', 'Siinä lukee: et nähnyt tätä.'),
  'a guest list, one name crossed out': P('A name on the lid, crossed out.', 'Kannessa on nimi, vedetty yli.'),
  'a receipt for this very parcel': P('Your own name is on it.', 'Siinä on sinun nimesi.'),
  'a lock without a door': P('It clicks when you turn it.', 'Se naksahtaa, kun sitä kääntää.'),
  'eleven number plates, all the same': P('Thin metal, a lot of it.', 'Ohutta metallia, paljon.'),
  'the key to a lift that was taken out': P('Something small, on a chain.', 'Jotain pientä, ketjussa.'),
  'half a street sign': P('One corner is very sharp.', 'Yksi kulma on hyvin terävä.'),
  'a mirror, packed face down': P('It says: this side down, please.', 'Siinä lukee: tämä puoli alas, kiitos.'),
  'a jar of dark, the lid taped': P('It is cold on one side only.', 'Se on kylmä vain yhdeltä puolelta.'),
  'a doll with a return address': P('Something blinks when you tilt it.', 'Jokin räpäyttää, kun sitä kallistaa.'),
  'a chandelier, reported missing': P('The old label is torn off.', 'Vanha lappu on revitty pois.'),
  'a very quiet radio': P('It is listening, you would swear.', 'Voisit vannoa, että se kuuntelee.'),
  'a safe, already open': P('A heavy door swings about inside.', 'Sisällä heiluu painava ovi.'),
  'nine identical wigs': P('There is hair in the tape.', 'Teipissä on hiuksia.'),
  'a fog machine, still warm': P('It breathes out when you lift it.', 'Se huokaisee, kun sen nostaa.'),
  'a phone that will not stop ringing': P('It buzzes. Then it buzzes again.', 'Se värisee. Sitten se värisee taas.'),
  'an envelope marked NOT TONIGHT': P('Someone paid double for tonight.', 'Joku maksoi tuplat, että tänä yönä.'),
  'a painting, rolled up in a hurry': P('It smells of fresh paint.', 'Se haisee tuoreelta maalilta.'),
  'a silver spoon with a museum number': P('It has a number, half rubbed off.', 'Siinä on numero, puoliksi hangattu pois.'),
  'a fur coat that was here last night too': P('It is soft, and it was here yesterday.', 'Se on pehmeä, ja se oli täällä eilenkin.'),
  'candles for a whole stairwell': P('It smells of wax and matches.', 'Se tuoksuu vahalta ja tulitikuilta.'),
  'sunglasses, urgently': P('It says: before he wakes up.', 'Siinä lukee: ennen kuin hän herää.'),
};
// what cards.js did not have yet, said in Finnish here
export const MORE_INSIDE = {
  documents: [P('a map to a place that is now a car park', 'kartta paikkaan, joka on nykyään parkkipaikka'), P('one page of a very long book', 'yksi sivu hyvin pitkästä kirjasta')],
  parts: [P('a doorbell that plays the national anthem', 'ovikello, joka soittaa Maamme-laulua'), P('three left shoes', 'kolme vasemman jalan kenkää')],
  fragile: [P('a chandelier for a very low flat', 'kattokruunu hyvin matalaan asuntoon')],
  equipment: [P('a bowling ball, and an apology to a floor', 'keilapallo ja anteeksipyyntö lattialle')],
  express: [P("the spare key to somebody's flat", 'jonkun kodin vara-avain')],
};

// ── the twelve at the doors ── `at` is where you meet them; `story` is told one part a visit
export const DOORS = {
  shopkeeper: { name: 'Riikka', at: ['ruoholahti'], who: P('Riikka, who sells flowers', 'Riikka, joka myy kukkia'), story: [
    P('"A man comes in every day and looks at the tulips. He never buys one. I think he likes the bell on the door."', '"Yksi mies käy joka päivä katsomassa tulppaaneja. Koskaan hän ei osta. Taitaa pitää ovikellosta."'),
    P('"He bought one! One tulip. I gave him the wrong change, so that he has to come back."', '"Hän osti yhden! Yhden tulppaanin. Annoin väärin rahasta takaisin, jotta hänen on pakko palata."'),
    P('"We are closing early on Friday. Both of us. Take this from the shelf, before I change my mind."', '"Perjantaina suljetaan aikaisin. Me molemmat. Ota tämä hyllystä, ennen kuin muutan mieleni."')] },
  docker: { name: 'Mirja', at: ['olympiaterminaali', 'lansiterminaali'], who: P('Mirja, from the quay', 'Mirja, satamasta'), story: [
    P('"Thirty years of boxes, and nobody ever sent one to ME. So I sent one."', '"Kolmekymmentä vuotta laatikoita, eikä kukaan lähettänyt yhtään MINULLE. Joten lähetin itse."'),
    P('"I put a letter in, too. It was a good letter. I wrote back."', '"Panin mukaan kirjeenkin. Hyvä kirje. Vastasin siihen."'),
    P('"Today there was a letter I did not write. Take this. I have some reading to do."', '"Tänään tuli kirje, jota minä en ole kirjoittanut. Ota tämä. Minulla on lukemista."')] },
  student: { name: 'Oona', at: ['kamppi', 'pasila'], who: P('Oona, a student', 'Oona, opiskelija'), story: [
    P('"It is for my thesis. The thesis is about parcels. Please do not ask how it is going."', '"Tämä on gradua varten. Gradu kertoo paketeista. Älä kysy, miten se etenee."'),
    P('"You are in chapter two. It says: the courier sighs on the stairs. Is that all right?"', '"Sinä olet luvussa kaksi. Siinä lukee: lähetti huokaisee portaissa. Sopiiko?"'),
    P('"It passed! They said the courier was the best part. So this is half yours."', '"Se meni läpi! Lähetti oli kuulemma paras osa. Eli tämä on puoliksi sinun."')] },
  'new-parent': { name: 'Jari', at: ['eira', 'kapyla'], who: P('Jari, with a baby', 'Jari ja vauva'), story: [
    P('"Shh. She is asleep. Opening this is the first thing I have finished all week."', '"Hys. Hän nukkuu. Tämän avaaminen on ensimmäinen asia, jonka olen saanut valmiiksi koko viikolla."'),
    P('"She only sleeps on trams. We ride the 1, end to end, until one of us drops off."', '"Hän nukkuu vain ratikassa. Ajetaan ykköstä päästä päähän, kunnes jompikumpi nukahtaa."'),
    P('"Her first word was ding. I blame the trams, and you. This is from both of us."', '"Hänen ensimmäinen sanansa oli kling. Syytän ratikoita ja sinua. Tämä on meiltä molemmilta."')] },
  pensioner: { name: 'Anneli', at: ['rautatientori', 'kauppatori', 'katajanokka'], who: P('Anneli, in a good cardigan', 'Anneli, hyvässä villatakissa'), story: [
    P('"It is for my sister. We have not spoken since 1994. Today I will ring her bell."', '"Tämä on siskolleni. Emme ole puhuneet sitten vuoden 1994. Tänään soitan hänen ovikelloaan."'),
    P('"She opened. We sat for an hour and said nothing. It was lovely."', '"Hän avasi. Istuimme tunnin emmekä sanoneet mitään. Se oli ihanaa."'),
    P('"She has moved in. She hates my curtains. You had better have this, before she sees it."', '"Hän muutti luokseni. Hän inhoaa verhojani. Ota sinä tämä, ennen kuin hän näkee sen."')] },
  nurse: { name: 'Tuomas', at: ['kallionkirkko', 'meilahti'], who: P('Tuomas, after a night shift', 'Tuomas, yövuoron jälkeen'), story: [
    P('"I live at the hospital, if you ask my plants. They have not seen me since June."', '"Asun sairaalassa, jos kasveiltani kysytään. Ne eivät ole nähneet minua kesäkuun jälkeen."'),
    P('"A man on ward six folds his tram tickets into swans. We have four hundred swans."', '"Kuutososaston mies taittelee ratikkalipuista joutsenia. Niitä on jo neljäsataa."'),
    P('"He went home today, on the tram. He left the swans, and this, for whoever carries things."', '"Hän pääsi tänään kotiin, ratikalla. Hän jätti joutsenet, ja tämän, sille joka kantaa tavaroita."')] },
  musician: { name: 'Viljo', at: ['senaatintori', 'lasipalatsi'], who: P('Viljo, with an accordion', 'Viljo ja haitari'), story: [
    P('"A part for the accordion. Without it, it only plays sad songs. With it, too."', '"Varaosa haitariin. Ilman tätä se soittaa vain surullisia lauluja. Tämän kanssa myös."'),
    P('"I play at the same stop every day. The number 3 brakes a little flat. It hurts."', '"Soitan joka päivä samalla pysäkillä. Kolmonen jarruttaa vähän alavireisesti. Se sattuu."'),
    P('"The depot let me tune it! Listen for it: the 3 stops in G now. Here. You helped."', '"Varikko antoi minun virittää sen! Kuuntele: kolmonen pysähtyy nyt G-duurissa. Tässä. Sinä autoit."')] },
  office: { name: 'Seppo', at: ['hakaniemi', 'messukeskus'], who: P('Seppo, in a tie and no shoes', 'Seppo, solmio kaulassa ja sukkasillaan'), story: [
    P('"My shoes? We took them off at the office in 2019. Nobody dares to ask why."', '"Kengätkö? Ne riisuttiin toimistolla vuonna 2019. Kukaan ei uskalla kysyä, miksi."'),
    P('"I asked why. There will be a meeting about it in March."', '"Minä kysyin, miksi. Siitä pidetään kokous maaliskuussa."'),
    P('"It was the floor. It had been wet, for one day. Take this. I am going out for a walk."', '"Syy oli lattia. Se oli ollut märkä, yhden päivän. Ota tämä. Minä lähden kävelylle."')] },
  grandfather: { name: 'Urho', at: ['sornainen', 'laajasalo'], who: P('Urho, in a sauna towel', 'Urho, saunapyyhkeessä'), story: [
    P('"In or out, the steam is escaping. I order one small thing a week, so that somebody rings the bell."', '"Sisään tai ulos, lämpö karkaa. Tilaan viikossa yhden pienen jutun, jotta joku soittaisi kelloa."'),
    P('"The neighbours heard the bell, and came to look. Now we are four on the bench."', '"Naapurit kuulivat kellon ja tulivat katsomaan. Nyt meitä on lauteilla neljä."'),
    P('"The whole staircase comes on Saturdays now. You started that. This is yours."', '"Lauantaisin tulee nykyään koko rappu. Sinä sen aloitit. Tämä on sinun."')] },
  teenager: { name: 'Nella', at: ['kalasatama'], who: P('Nella, looking over your shoulder', 'Nella, joka vilkuilee olkasi yli'), story: [
    P('"Do not tell Mum. It is a present for her, so really, do not tell Mum."', '"Älä kerro äidille. Se on lahja äidille, eli oikeasti, älä kerro."'),
    P('"She knew. She always knows. She cried on the wrapping paper. The good kind."', '"Äiti tiesi. Äiti tietää aina. Hän itki paperin märäksi. Hyvällä tavalla."'),
    P('"Now she has ordered something for ME. So what is it? No? Fine. Have this. Now what is it?"', '"Nyt äiti on tilannut jotain MINULLE. Mitä se on? Etkö kerro? No, ota tämä. Entä nyt?"')] },
  artist: { name: 'Kaarlo', at: ['hietalahti', 'arabia'], who: P('Kaarlo, with paint on both hands', 'Kaarlo, kädet maalissa'), story: [
    P('"I always paint the box before I open it. What is inside is never as good."', '"Maalaan laatikon aina ennen kuin avaan sen. Sisältö ei ole koskaan yhtä hyvä."'),
    P('"One of them I never opened. It is in a gallery now. People stand very close to it."', '"Yhtä en avannut lainkaan. Se on nyt galleriassa. Ihmiset seisovat aivan sen vieressä."'),
    P('"It sold. Nobody knows what is in it. You carried it, so this is your share."', '"Se myytiin. Kukaan ei tiedä, mitä siinä on. Sinä kannoit sen, joten tämä on osuutesi."')] },
  twins: { name: 'Aku & Ilmari', at: ['ooppera', 'kruunuvuori'], who: P('Aku and Ilmari, who are twins', 'Aku ja Ilmari, kaksoset'), story: [
    P('"We ordered one each. One came. We will settle it like adults. Rock, paper, scissors."', '"Tilasimme kumpikin yhden. Yksi tuli. Ratkaisemme tämän kuin aikuiset. Kivi, paperi, sakset."'),
    P('"He won. Or I did. It is hard to say. We both had scissors."', '"Hän voitti. Tai minä. Vaikea sanoa. Meillä oli kummallakin sakset."'),
    P('"We share it now. A week each. This one we cannot share, so you have it."', '"Nyt se on yhteinen. Viikko kerrallaan. Tätä ei voi jakaa, joten ota sinä."')] },
};
export const PEOPLE = Object.keys(DOORS);
const HOME = Object.fromEntries(PEOPLE.flatMap(id => DOORS[id].at.map(at => [at, id])));
export const doorAt = stop => HOME[stop] || null;
export const PARTS = 3;
export const farthestStory = known => PEOPLE.filter(id => (known?.[id] | 0) >= PARTS).length;

// ── the numbers ── near pays less and leaves you room; big pays most, has less time, and they thank you better
export const SIZES = { near: { fee: 1, clock: 0.95 }, normal: { fee: 1.1, clock: 0.9 }, big: { fee: 2, clock: 0.8 } };
// the edge of the city is further than a box may go; once in a shift the big one goes there, on a fairer clock. The way
// there and back is the shift's, not yours: taking it, the shift closes `more` seconds later
export const EDGE = { stops: ['arabia', 'kapyla', 'kruunuvuori', 'laajasalo'], most: 3300, clock: 0.86, fee: 1, more: 2700, room: 1.12, tag: P('end of the line', 'linjan päähän') };
export const ASK_TIME = 180, TIP = { near: 5, normal: 8, big: 14 }, NOTHING_LEFT = 20;   // a story buys three minutes on the next box; the cash at a door; what a last part pays once every thing is open

// ── the words ── what each step is called, and the few lines it needs
export const STEPS = {
  pick: P('PICK A BOX', 'VALITSE LAATIKKO'), way: P('GET THERE', 'PERILLE'), event: P('ON THE WAY', 'MATKALLA'), stop: P('AT THE STOP', 'PYSÄKILLÄ'), door: P('AT THE DOOR', 'OVELLA'),
  favour: P('A FAVOUR · OPTIONAL', 'PALVELUS · VAPAAEHTOINEN'), errand: P('THE FAVOUR', 'PALVELUS'), halt: P('THE LINE HAS STOPPED', 'LINJA SEISOO'), pack: P('BEFORE YOU GO', 'ENNEN LÄHTÖÄ'), kiosk: P('THE KIOSK', 'KIOSKI'),
  last: P('THE LAST BOX', 'VIIMEINEN LAATIKKO'), perk: P('BETWEEN BOXES', 'LAATIKOIDEN VÄLISSÄ'),
};
export const DOOR_WORDS = {
  asks: P('What do you want for it?', 'Mitä haluat vaivanpalkaksi?'),
  ask: P('Ask about it', 'Kysy siitä'), again: P('Ask how it went', 'Kysy, miten kävi'),
  story: P('their story', 'tarina'), last: P('the end of the story, and a thing for good', 'tarinan loppu ja pysyvä tavara'), minutes: P('+3 min for the next box', '+3 min seuraavaan laatikkoon'),
  tip: P('Take the money', 'Ota rahat'), shut: P('Late. They take the box, and the door shuts.', 'Myöhässä. Laatikko otetaan ja ovi sulkeutuu.'),
  gift: P('a better thank-you', 'parempi kiitos'), more: P('has more to tell', 'kertoisi lisää'),
  which: P('Which box do you take?', 'Minkä laatikon otat?'), start: P('One of these comes with you.', 'Yksi näistä lähtee mukaan.'),
};
// ── what the buttons say ── (v6.0; owner: "It's hard to understand what I'm doing or choosing"): minutes against the
// clock, odds as numbers, and what a story does to the pay as euros
export const SAID = {
  usually: P('3 in 4', '3/4'), maybe: P('1 in 2', '1/2'), 'long shot': P('1 in 4', '1/4'), ifnot: P('if not', 'jos ei'),
  match: P('goes with your bag', 'sopii laukkuusi'), forgood: P('and something new for good', 'ja jotain uutta pysyvästi'), strike: P('a strike less', 'yksi virhe vähemmän'),
  ride: P('no address: ride and see', 'ei osoitetta: aja ja katso'), room: P('Each box has less time than the last.', 'Joka laatikossa on vähemmän aikaa kuin edellisessä.'),
  brief: P('Mystery boxes, all over Helsinki. Be on time, and see who opens the door.', 'Yllätyslaatikoita ympäri Helsinkiä. Ole ajoissa ja katso, kuka avaa oven.'),
  full: P('the first one is full', 'ensimmäinen on täynnä'),
  won: P('You beat the other courier.', 'Ehdit ennen toista lähettiä.'), lost: P('The other courier got there first.', 'Toinen lähetti ehti ensin.'),
};
export const SAID_PATTERNS = [P('To {x}', 'Kohde: {x}'), P('Race her to {x}', 'Kilpaile: {x}'), P('you have {n}', 'aikaa {n} min'), P('you have {n} min', 'aikaa {n} min'), P('you pass {x}', 'ohitat paikan {x}'), P('{n} min away', '{n} min päässä'), P('{n} min to get there', '{n} min aikaa'), P('{n} min to spare', '{n} min pelivaraa'), P('just in time', 'juuri ajoissa'), P('{n} min late', '{n} min myöhässä'), P('{n} on time in a row: +€{m}', '{n} ajoissa peräkkäin: +{m} €'),
  P('BOX {n} OF {m}', 'LAATIKKO {n}/{m}'), P('BOX {n}', 'LAATIKKO {n}'), P('How do you get to {x}?', 'Miten pääset perille: {x}?'), P('{x} again', 'Taas {x}'), P('Race her: {x}', 'Kilpaile: {x}')];
export const BOX_LINES = [...Object.values(SAID), ...Object.values(BOX).flatMap(b => [b.word, b.short, ...(b.rule ? [b.rule] : [])]), ...Object.values(CLUES), ...Object.values(MORE_INSIDE).flat(), EDGE.tag, ...Object.values(DOORS).flatMap(d => [d.who, ...d.story]), ...Object.values(STEPS), ...Object.values(DOOR_WORDS)];
