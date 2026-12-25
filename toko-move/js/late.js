// Toko Move v4.3 — AFTER ELEVEN: what the NIGHT shift carries, who stands about
// in it, and what they say when you have been. Owner, in DESIGN.md §12: "Some
// but shady packages in general", shady people as cards. Only NIGHT reads this:
// every other run deals and says exactly what it did.
//
// Shady, never gory: something is off and nobody explains it. What the night is
// really about waits for its own brief (DESIGN.md §14).
//
// Pure: no DOM, no imports. [English, Finnish] everywhere.
const P = (en, fi) => [en, fi];

// one list for each kind of parcel, in cards.js's CONTENTS' keys
export const LATE_CONTENTS = {
  documents: [P('a will, the ink still wet', 'testamentti, muste yhä märkä'), P('a map of a cellar with no door', 'kartta kellarista, jossa ei ole ovea'), P("somebody else's alibi, typed", 'jonkun toisen alibi, koneella kirjoitettuna'), P('a guest list, one name crossed out', 'vieraslista, yksi nimi vedetty yli'), P('a receipt for this very parcel', 'kuitti juuri tästä paketista')],
  'hot food': [P('soup for nine, ordered by one', 'keittoa yhdeksälle, tilaajia yksi'), P('a kebab with a note in it', 'kebab, jonka sisällä on viesti'), P('a birthday cake, the name scraped off', 'syntymäpäiväkakku, nimi raaputettu pois'), P('one hot dog, in a briefcase', 'yksi nakkisämpylä, salkussa')],
  parts: [P('a lock without a door', 'lukko ilman ovea'), P('eleven number plates, all the same', 'yksitoista rekisterikilpeä, kaikki samoja'), P('the key to a lift that was taken out', 'avain hissiin, joka on purettu'), P('half a street sign', 'puolikas katukyltti')],
  fragile: [P('a mirror, packed face down', 'peili, pakattu lasi alaspäin'), P('a jar of dark, the lid taped', 'purkillinen pimeää, kansi teipattu'), P('a doll with a return address', 'nukke, jolla on palautusosoite'), P('a chandelier, reported missing', 'kattokruunu, ilmoitettu kadonneeksi')],
  equipment: [P('a very quiet radio', 'hyvin hiljainen radio'), P('a safe, already open', 'kassakaappi, valmiiksi auki'), P('nine identical wigs', 'yhdeksän samanlaista peruukkia'), P('a fog machine, still warm', 'savukone, yhä lämmin')],
  express: [P('a phone that will not stop ringing', 'puhelin, joka ei lakkaa soimasta'), P('a passport that is not yours', 'passi, joka ei ole sinun'), P('an envelope marked NOT TONIGHT', 'kirjekuori, jossa lukee EI TÄNÄ YÖNÄ'), P('sunglasses, urgently', 'aurinkolasit, kiireellisesti')],
  'fresh food': [P("a fish in tomorrow's newspaper", 'kala huomisen lehdessä'), P('mushrooms from a man called Nobody', 'sieniä mieheltä nimeltä Ei-Kukaan'), P('one onion, paid for in cash', 'yksi sipuli, maksettu käteisellä'), P('ice, only ice', 'jäätä, pelkkää jäätä')],
  'market goods': [P('a fur coat that was here last night too', 'turkki, joka oli täällä viime yönäkin'), P('a painting, rolled up in a hurry', 'maalaus, kääritty rullalle kiireessä'), P('candles for a whole stairwell', 'kynttilöitä koko rappukäytävälle'), P('a silver spoon with a museum number', 'hopealusikka, jossa on museon numero')],
};

// what the customers write, by stars; none leans on what was inside
export const LATE_REVIEWS = {
  5: [P('You were never here.', 'Et ole koskaan käynyt täällä.'), P('We put a light on for you. Once.', 'Sytytimme sinulle valon. Kerran.'), P('The others are pleased.', 'Toiset ovat tyytyväisiä.'),
    P('He smiled. He does not do that.', 'Hän hymyili. Ei hän yleensä.'), P('Same time tomorrow. Bring gloves.', 'Samaan aikaan huomenna. Ota hanskat.'), P('It has stopped knocking. Thank you.', 'Se lakkasi koputtamasta. Kiitos.'),
    P('Five stars. Now delete this.', 'Viisi tähteä. Poista nyt tämä.'), P('You did not look inside. I checked.', 'Et katsonut sisään. Tarkistin.'), P('I told the police I never ordered it.', 'Sanoin poliisille, etten tilannut sitä.'),
    P('Good shoes. Very quiet.', 'Hyvät kengät. Hyvin hiljaiset.')],
  4: [P('You looked inside. Everyone does.', 'Katsoit sisään. Kaikki katsovat.'), P('A little damp. It prefers that.', 'Vähän kostea. Se pitää siitä.'), P('Somebody followed you here. Nice man.', 'Joku seurasi sinua tänne. Mukava mies.'), P('One is missing. Keep it.', 'Yksi puuttuu. Pidä se.')],
  3: [P('They had to start without it.', 'He joutuivat aloittamaan ilman sitä.'), P('The candles had burned down.', 'Kynttilät ehtivät palaa loppuun.'), P('He has left. He did not say where to.', 'Hän ehti lähteä. Ei sanonut minne.')],
  2: [P('I changed the locks while I waited.', 'Vaihdoin lukot odotellessa.'), P('We have moved it all to Tuesday.', 'Siirsimme koko jutun tiistaihin.'), P('The alibi has expired.', 'Alibi ehti vanhentua.')],
  1: [P('Somebody else has it now. He is happy.', 'Se on nyt jollakulla muulla. Hän on iloinen.'), P('I know who bought it. So does he.', 'Tiedän, kuka sen osti. Niin tietää hänkin.'), P('Do not come back to this door.', 'Älä tule enää tälle ovelle.')],
};

// what the app says with a job, after eleven
export const LATE_NOTES = [
  P('The building has no third floor. Deliver to the third floor.', 'Talossa ei ole kolmatta kerrosta. Vie kolmanteen kerrokseen.'),
  P('They asked for a courier who does not ask.', 'He pyysivät lähettiä, joka ei kysele.'),
  P('We looked them up. Then we stopped looking.', 'Etsimme heistä tietoja. Sitten lopetimme.'),
  P('Leave it with whoever is standing there.', 'Jätä se sille, joka siellä seisoo.'),
  P('Weight: yes.', 'Paino: kyllä.'),
  P('The sender paid twice, to be forgotten.', 'Lähettäjä maksoi kahdesti, jotta unohdamme.'),
  P('Do not ring. They will know.', 'Älä soita kelloa. He tietävät kyllä.'),
  P('If the door is open, close it. Do not look in.', 'Jos ovi on auki, sulje se. Älä katso sisään.'),
  P('Nobody has seen the last courier. Good shoes, though.', 'Edellistä lähettiä ei ole näkynyt. Hyvät kengät kyllä.'),
  P('Extra if you do not ask. Less if you do.', 'Saat enemmän, jos et kysy. Vähemmän, jos kysyt.'),
];

// ── the cards' parts (modules.js) ──
const W = (en, fi) => ({ en, fi, tags: ['night'] });
export const LATE_WHO = {
  watchman: W('A man in a very long coat', 'Mies hyvin pitkässä takissa'),
  shades: W('A woman in sunglasses', 'Aurinkolasipäinen nainen'),
  bouncer: W('A bouncer without a door', 'Portsari ilman ovea'),
  birdcage: W('A man with a covered birdcage', 'Mies peitetyn lintuhäkin kanssa'),
  accountant: W('An accountant in wet shoes', 'Kirjanpitäjä märissä kengissä'),
  notaxi: W('A taxi driver without a taxi', 'Taksikuski ilman taksia'),
  magician: W('A magician after the show', 'Taikuri näytöksen jälkeen'),
  glove: W('Somebody wearing one glove', 'Joku, jolla on vain yksi hanska,'),
};
export const LATE_TWIST = {
  curtains: W('The bar draws its curtains.', 'Baari vetää verhot kiinni.'),
  dark: W('Above you, a window goes dark.', 'Yläpuoleltasi sammuu ikkuna.'),
  phone: W('Somewhere a phone rings and rings.', 'Jossain puhelin soi ja soi.'),
  nobody: W('Nobody else looks up.', 'Kukaan muu ei nosta katsettaan.'),
};
// (O and R are modules.js's own makers of an option and of a risk)
export const lateWants = (O, R) => ({
  swap: { where: 'stop', mood: 'warning', tone: 'risky', night: true, en: 'has a parcel exactly like yours, and suggests a swap.', fi: 'kantaa täsmälleen samanlaista pakettia kuin sinulla ja ehdottaa vaihtoa.',
    opts: [O('Swap', 'Vaihda', { time: 10, risk: R('maybe', { e: { pay: 1.4 }, s: 'It was yours all along. The label says so. There is a tip inside.' }, 'Se oli sinun koko ajan. Niin lapussa lukee. Sisällä on tippi.', { e: { time: 90 }, s: 'Round the corner, it starts to meow. You run back and swap again.' }, 'Kulman takana se alkaa naukua. Juokset takaisin ja vaihdat uudestaan.') }, '', ''),
      O('Keep yours', 'Pidä omasi', { time: 0 }, '"That is what the last one said."', '"Niin se edellinenkin sanoi."')],
    thirds: [O('Compare the labels', 'Vertaa osoitelappuja', { time: 20, pay: 1.05 }, 'Same address. Same handwriting. You leave first.', 'Sama osoite. Sama käsiala. Lähdet ensin.'),
      O('Shake them both', 'Ravista molempia', { time: 20, cash: 12, tier: 'special' }, 'One rattles. They pay you to say which.', 'Toinen helisee. Saat rahaa siitä, että kerrot kumpi.'),
      O('Take both', 'Ota molemmat', { time: 30, pay: 1.6, tier: 'very' }, 'They look relieved. Both are for the same door, it turns out.', 'He näyttävät helpottuneilta. Molemmat menevätkin samalle ovelle.')] },
  watches: { where: 'stop', mood: 'opportunity', tone: 'risky', night: true, en: 'opens a coat full of watches and asks what time you need.', fi: 'avaa takin, joka on täynnä kelloja, ja kysyy, mitä aikaa tarvitset.',
    opts: [O('Buy the gold one, €5', 'Osta kultainen, 5 €', { time: 10, risk: R('maybe', { e: { cash: 18 }, s: 'It is real. The next person at the stop buys it off your wrist.' }, 'Se on aito. Seuraava pysäkillä ostaa sen ranteestasi.', { e: { cash: -5 }, s: 'It is chocolate. Good chocolate.' }, 'Se on suklaata. Hyvää suklaata.') }, '', ''),
      O('You have a phone', 'Sinulla on puhelin', { time: 0 }, '"And what does it say?" It says 00:00. Then it is fine again.', '"Ja mitä se näyttää?" Se näyttää 00:00. Sitten se on taas kunnossa.')],
    thirds: [O('Ask who wore them', 'Kysy, kenen ne olivat', { time: 10, pay: 1.05 }, '"People who were late."', '"Ihmisten, jotka myöhästyivät."'),
      O('Sell your own', 'Myy omasi', { time: 10, cash: 14, tier: 'special' }, 'Fourteen euros. Somebody will know what time you had.', 'Neljätoista euroa. Joku saa tietää, mitä kellosi oli.'),
      O('Ask for five to twelve', 'Pyydä viittä vaille kahtatoista', { time: 0, pay: 1.5, tier: 'very' }, 'You put it on. For a moment every light on the line is green.', 'Laitat sen ranteeseen. Hetken jokainen valo linjalla on vihreä.')] },
  tail: { where: 'walking', mood: 'warning', tone: 'risky', night: true, en: 'says you are being followed, and walks along to make sure.', fi: 'sanoo, että sinua seurataan, ja kävelee mukana varmistaakseen asian.',
    opts: [O('Cut through the back yards', 'Oikaise takapihojen kautta', { time: 0, risk: R('usually', { e: { pay: 1.15 }, s: 'Three gates, one cat, and you are ahead of everybody.' }, 'Kolme porttia, yksi kissa, ja olet kaikkien edellä.', { e: { time: 80 }, s: 'The third gate is locked. So, now, is the first.' }, 'Kolmas portti on lukossa. Nyt myös ensimmäinen.') }, '', ''),
      O('Keep to the lights', 'Pysy valoissa', { time: 20 }, 'Nobody behind you. When you turn back, nobody beside you either.', 'Takanasi ei ole ketään. Kun käännyt, ei vierelläsikään.')],
    thirds: [O('Ask who it is', 'Kysy, kuka se on', { time: 10, pay: 1.05 }, '"Me, until just now."', '"Minä, äskeiseen asti."'),
      O('Swap coats', 'Vaihtakaa takkeja', { time: 30, cash: 15, tier: 'special' }, 'There is money in the pocket, and a note: "Good idea."', 'Taskussa on rahaa ja lappu: "Hyvä ajatus."'),
      O('Follow the one following', 'Seuraa seuraajaa', { time: 30, pay: 1.6, tier: 'very' }, 'He was only looking for your door. He takes you there by a way with no name.', 'Hän etsi vain samaa ovea. Hän vie sinut sinne reittiä, jolla ei ole nimeä.')] },
  cellar: { where: 'walking', mood: 'notice', tone: 'scary', night: true, en: 'holds a cellar door open for you. There is music below.', fi: 'pitää sinulle kellarin ovea auki. Alhaalta kuuluu musiikkia.',
    opts: [O('Go down', 'Mene alas', { time: 20, risk: R('maybe', { e: { pay: 1.35 }, s: 'Nine people applaud. You were the last guest. They fill your pockets.' }, 'Yhdeksän ihmistä taputtaa. Olit viimeinen vieras. He täyttävät taskusi.', { e: { time: 100 }, s: 'The stairs go down for a long time. You come up on another street.' }, 'Portaat jatkuvat alas pitkään. Nouset ylös toisella kadulla.') }, '', ''),
      O('Say you are working', 'Sano olevasi töissä', { time: 0 }, '"So are they," and the door closes.', '"Niin hekin", ja ovi sulkeutuu.')],
    thirds: [O('Listen for a moment', 'Kuuntele hetki', { time: 20, pay: 1.05 }, 'A tango, played very slowly. You walk in time with it.', 'Tango, hyvin hitaasti soitettuna. Kävelet sen tahtiin.'),
      O('Send the music a request', 'Lähetä toivekappale', { time: 20, cash: 10, tier: 'special' }, 'They play it at once. They had been practising it. Ten euros come up the stairs.', 'He soittavat sen heti. He olivat harjoitelleet sitä. Portaita pitkin tulee kymppi.'),
      O('Hold the door for them', 'Pidä ovea heille', { time: 30, pay: 1.55, tier: 'very' }, 'One by one they come out, thank you, and go home. It took them years.', 'He tulevat yksitellen ulos, kiittävät ja lähtevät kotiin. Siihen meni vuosia.')] },
  briefcase: { where: 'aboard', mood: 'opportunity', tone: 'risky', night: true, en: 'asks you to hold a briefcase for exactly two stops.', fi: 'pyytää sinua pitämään salkkua tasan kahden pysäkin ajan.',
    opts: [O('Hold it', 'Pidä sitä', { time: 0, risk: R('usually', { e: { cash: 12 }, s: 'Two stops. They take it, count your fingers, and pay.' }, 'Kaksi pysäkkiä. He ottavat sen, laskevat sormesi ja maksavat.', { e: { time: 70 }, s: 'They do not come back. You leave it with the driver, who knows it.' }, 'He eivät palaa. Jätät sen kuljettajalle, joka tuntee salkun.') }, '', ''),
      O('Your hands are full', 'Sinulla on kädet täynnä', { time: 0 }, 'They look at the parcel. "Ah. You are already in this."', 'He katsovat pakettia. "Ahaa. Olet jo mukana tässä."')],
    thirds: [O('Put it on the seat', 'Laita se istuimelle', { time: 0, pay: 1.05 }, 'It has a seat. You stand. That seems to be the right way round.', 'Salkku istuu, sinä seisot. Niin kai sen kuuluukin mennä.'),
      O('Ask what is in it', 'Kysy, mitä siinä on', { time: 10, pay: 1.2, tier: 'special' }, '"Another briefcase." You are shown. It is true.', '"Toinen salkku." Saat katsoa. Se on totta.'),
      O('Hand them your parcel in return', 'Anna pakettisi vastineeksi', { time: 10, pay: 1.6, tier: 'very' }, 'Two stops of perfect trust. Both come back heavier.', 'Kaksi pysäkillistä täyttä luottamusta. Molemmat palaavat painavampina.')] },
  beside: { where: 'aboard', mood: 'notice', tone: 'scary', night: true, en: 'sits down beside you. The whole car is empty.', fi: 'istuu viereesi. Koko vaunu on tyhjä.',
    opts: [O('Move to another seat', 'Vaihda paikkaa', { time: 0, risk: R('maybe', { e: { pay: 1.2 }, s: 'There is a coat on your new seat, and a tenner in the coat.' }, 'Uudella paikallasi on takki, ja takissa kymppi.', { e: { time: 60 }, s: 'They are already sitting there. You get off a stop too soon.' }, 'He istuvat jo siinä. Jäät pois pysäkkiä liian aikaisin.') }, '', ''),
      O('Look out of the window', 'Katso ikkunasta', { time: 0 }, 'In the window, only you.', 'Ikkunassa näyt vain sinä.')],
    thirds: [O('Say it is a quiet night', 'Sano, että on hiljainen yö', { time: 0, pay: 1.05 }, '"It was."', '"Niin oli."'),
      O('Share your liquorice', 'Tarjoa salmiakkia', { time: 10, cash: 10, tier: 'special' }, 'They take one, for later, and leave ten euros in the bag.', 'He ottavat yhden myöhemmäksi ja jättävät pussiin kympin.'),
      O('Ask where they get off', 'Kysy, missä he jäävät pois', { time: 20, pay: 1.55, tier: 'very' }, '"Where you do." They hold every door open, all the way there.', '"Siellä missä sinäkin." He pitävät jokaista ovea auki perille asti.')] },
  name: { where: 'stop', mood: 'warning', tone: 'scary', night: true, en: 'reads out the name on your parcel. It is facing you.', fi: 'lukee ääneen nimen paketistasi. Se on sinuun päin.',
    opts: [O('Ask how they knew', 'Kysy, mistä he tiesivät', { time: 10, risk: R('maybe', { e: { pay: 1.3 }, s: '"I packed it." They sign for half of it here and now.' }, '"Minä pakkasin sen." He kuittaavat puolet siitä saman tien.', { e: { time: 70 }, s: 'They read the next name too. It is yours. You take a moment.' }, 'He lukevat seuraavankin nimen. Se on sinun. Tarvitset hetken.') }, '', ''),
      O('Turn the parcel round', 'Käännä paketti', { time: 0 }, 'The other side is blank. You are nearly sure it was not.', 'Toinen puoli on tyhjä. Olet melkein varma, ettei se ollut.')],
    thirds: [O('Say they are wrong', 'Sano, että he erehtyvät', { time: 0, pay: 1.05 }, '"Not yet."', '"En vielä."'),
      O('Ask them to spell it', 'Pyydä tavaamaan se', { time: 20, pay: 1.2, tier: 'special' }, 'They do. It is not how it is written, but it is how the doorbell is.', 'He tavaavat. Ei niin kuin lapussa, mutta niin kuin ovikellossa.'),
      O('Tell them your own', 'Kerro oma nimesi', { time: 10, pay: 1.55, tier: 'very' }, 'They write it down, thank you, and cross out another one.', 'He kirjoittavat sen ylös, kiittävät ja vetävät toisen yli.')] },
  patrol: { where: 'stop', mood: 'notice', tone: 'risky', night: true, en: 'would like to stand behind you until the police car has passed.', fi: 'haluaisi seistä takanasi, kunnes poliisiauto on mennyt ohi.',
    opts: [O('Stand wide', 'Seiso leveänä', { time: 20, risk: R('usually', { e: { cash: 12 }, s: 'It passes. Something is pushed into your pocket. It is twelve euros.' }, 'Se menee ohi. Taskuusi työnnetään jotain. Se on kaksitoista euroa.', { e: { time: 80 }, s: 'It stops. They ask what is in the parcel. You ask them the same.' }, 'Se pysähtyy. Kysytään, mitä paketissa on. Kysyt samaa.') }, '', ''),
      O('Step aside', 'Astu sivuun', { time: 0 }, 'The car passes. There is nobody there to see, on either side.', 'Auto menee ohi. Kummallakaan puolella ei ole ketään.')],
    thirds: [O('Wave at the car', 'Vilkuta autolle', { time: 10, pay: 1.05 }, 'They wave back. It was the ice cream van.', 'Autosta vilkutetaan takaisin. Se oli jäätelöauto.'),
      O('Lend them your cap', 'Lainaa lippistäsi', { time: 10, pay: 1.25, tier: 'special' }, 'Now there are two couriers. The other one gets a tip and splits it.', 'Nyt lähettejä on kaksi. Se toinen saa tippiä ja jakaa sen.'),
      O('Stop the car and ask the way', 'Pysäytä auto ja kysy tietä', { time: 0, pay: 1.6, tier: 'very' }, 'They drive you two blocks, lights and all. Behind you, somebody has gone home.', 'Saat kyydin kahden korttelin verran, valot päällä. Takanasi joku on lähtenyt kotiin.')] },
});

// every line, for lang.js and the gate (the cards carry their own Finnish)
export const LATE_LINES = [...Object.values(LATE_CONTENTS).flat(), ...Object.values(LATE_REVIEWS).flat(), ...LATE_NOTES];
