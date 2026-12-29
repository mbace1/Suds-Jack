// Toko Move — LANGUAGE (v2.66, roadmap M5: "Finnish and English at least, the
// arcade's house convention (fi/en/ja) as the target").
//
// The game's words live where they are drawn — in ~20 modules' templates and
// data tables — and a rewrite of every one of them into t('key') calls would be
// the largest diff this game has had, for a change no player can see in
// English. So translation happens at the one place every word passes through:
// the DOM. English stays the SOURCE, written inline as it always was; this
// module watches the page and swaps each text node (and every aria-label,
// title and placeholder) for its Finnish, with English as the per-string
// fallback — the house convention (eeri's lang.js, toko's dialogue packs).
//
// How a string is found, in order:
//   1. EXACT — the whole trimmed text is a key in FI;
//   2. SEGMENTS — this game joins facts with " · ", so a line like
//      "from Lasipalatsi · 8 min left · tram network only" is three lookups;
//   3. PATTERNS — a regexp with the place names and numbers captured, for the
//      lines that carry them ("in 5 min", "BOARD ONE OF 3", "to Kamppi").
// Place names are Finnish already and are never inflected: a pattern puts a
// name where Finnish needs no case ending ("→ Kamppi", "vaihto: Eira"), because
// a wrong ending on a stop's name is worse than an arrow.
//
// What is NOT translated, and why it is safe: anything inside [translate="no"]
// (the language switch itself), <script>/<style>/<canvas>, and text that is
// already an output of this table (so a node rewritten by the game every tick
// is never translated twice). Canvas text (the map's TAP · GET OFF, the
// rival's countdown, the poster, the floaters) has no DOM node; those call
// tr() where they draw.
//
// The Finnish is a DRAFT written to the game's register, not a native read —
// the same caveat toko/'s packs carry. test/lang.cjs plays real shifts in
// Finnish and fails on any English left on screen, which is what keeps a new
// English line from shipping silently untranslated.
import { WHO, WANT, TWIST } from './modules.js?v=8';
import { LINES, IN } from './detours.js?v=2';
import { HARD_LINES } from './hardlife.js?v=1';
import { LATE_LINES } from './late.js?v=2';
import { GOODS_LINES } from './goods.js?v=2';
import { BAG_LINES, BAG_PATTERNS, BOSSES } from './bag.js?v=2';
import { BOX_LINES, SAID_PATTERNS, BOX, DOORS } from './boxes.js?v=3';
import { SECRET_LINES } from './secrets.js?v=5';
import { BEFORE_LINES } from './before.js?v=1';
import { ONWAY_LINES } from './onway.js?v=1';
import { ZOMBIE_LINES } from './zombies.js?v=4';
import { SKY_LINES } from './sky.js?v=1';
import { APP_LINES } from './app.js?v=12';
const KEY = 'tokoMoveLang';
export const LANGS = ['en', 'fi'];

function pick() {
  let q = null; try { q = new URLSearchParams(location.search).get('lang'); } catch {}
  let store = null; try { store = globalThis.localStorage; } catch {}
  if (q && LANGS.includes(q)) { try { store?.setItem(KEY, q); } catch {} return q; }
  try { const s = store?.getItem(KEY); if (LANGS.includes(s)) return s; } catch {}
  const nav = (globalThis.navigator?.languages || [globalThis.navigator?.language || '']).map(x => String(x).toLowerCase());
  return nav.some(x => x.startsWith('fi')) ? 'fi' : 'en';
}
export const LANG = typeof location === 'undefined' ? 'en' : pick();

// ── the table ────────────────────────────────────────────────────────────
// Keys are the English exactly as the game writes it, after trimming.
export const FI = new Map(Object.entries({
  // v4.1
  'After eleven the app has other customers. Do not ask what you carry.': 'Yhdentoista jälkeen sovelluksella on toisia asiakkaita. Älä kysy, mitä kannat.',
  'A courier in Helsinki. One card at a time: which way, and what to risk?': 'Lähetti Helsingissä. Yksi kortti kerrallaan: mitä kautta, ja mitä uskallat?',
  'MORE': 'LISÄÄ', 'MISSIONS AND MORE': 'TEHTÄVÄT JA MUUT', 'BEST CALL': 'PARAS VALINTA', 'WORST CALL': 'HUONOIN VALINTA', 'a box lost': 'laatikko katosi', 'Late to': 'Myöhässä:', 'half the pay': 'puolet palkasta', 'no pay': 'ei palkkaa', 'Controller ready.': 'Ohjain valmiina.', 'Controller not working? Try Safari.': 'Eikö ohjain toimi? Kokeile Safaria.', 'THE WHOLE SHIFT': 'KOKO VUORO',
  'too late': 'liian myöhään', 'less time': 'vähemmän aikaa', 'more time': 'enemmän aikaa', 'not without a strike': 'ei ilman virhettä',
  // title card
  'PLAYABLE BUILD': 'PELATTAVA VERSIO',
  'five minutes': 'viisi minuuttia',
  'A courier on the real Helsinki trams. Take a job, catch what is coming, get off where it says.': 'Lähetti oikeissa Helsingin ratikoissa. Ota keikka, nappaa se mikä on tulossa, jää pois oikealla pysäkillä.',
  'Three deliveries before 08:15. Drops on the way are extra.': 'Kolme toimitusta ennen kello 8.15. Matkan varrelta saa lisää.',
  'Three deliveries before 00:15. Drops on the way are extra.': 'Kolme toimitusta ennen kello 0.15. Matkan varrelta saa lisää.',
  // v2.73: the ladder (runs.js)
  'RUNS': 'TASOT', 'MORNING': 'AAMU', 'DAY': 'PÄIVÄ', 'AFTERNOON': 'ILTAPÄIVÄ', 'EVENING': 'ILTA',
  // the long shift (v3.26)
  'THE LONG SHIFT': 'PITKÄ VUORO', '∞ LONG': '∞ PITKÄ', 'Until you drop': 'Kunnes uuvut', 'no end': 'ei loppua', 'THE LONG SHIFT AGAIN': 'PITKÄ VUORO UUDELLEEN',
  'Jobs keep coming. Every clock a little shorter than the last. Three late drops and it is over.': 'Keikkoja tulee koko ajan. Jokainen kello hieman edellistä lyhyempi. Kolme myöhästymistä ja se on ohi.',
  'the clock ended it': 'kello päätti sen', 'three late drops ended it': 'kolme myöhästymistä päätti sen', "Ten o'clock. The shift is over.": 'Kello on kymmenen. Vuoro on ohi.',
  'First shift': 'Ensimmäinen vuoro', 'A morning': 'Aamu', 'The whole city': 'Koko kaupunki', 'Everybody is out': 'Kaikki ovat ulkona', 'Rush hour, one line down': 'Ruuhka-aika, yksi linja poikki', 'Last service': 'Viimeinen vuoro',
  'Three plain parcels, a generous clock, a quiet city.': 'Kolme tavallista pakettia, väljä aikataulu, hiljainen kaupunki.',
  'Four jobs, every kind of parcel, and the city happening to you.': 'Neljä keikkaa, kaikenlaisia paketteja, ja kaupunki, joka tapahtuu sinulle.',
  'Five jobs at the height of the rush, with one tram line halted.': 'Viisi keikkaa pahimpaan ruuhka-aikaan, ja yksi ratikkalinja on pysähdyksissä.',
  'Five jobs from 23:00, half the trams, the lines lit like neon.': 'Viisi keikkaa kello 23 alkaen, puolet ratikoista, ja linjat hehkuvat kuin neon.',
  'Four deliveries before 08:15. Drops on the way are extra.': 'Neljä toimitusta ennen kello 8.15. Matkan varrelta saa lisää.',
  'Four deliveries before 00:15. Drops on the way are extra.': 'Neljä toimitusta ennen kello 0.15. Matkan varrelta saa lisää.',
  'Five deliveries before 08:15. Drops on the way are extra.': 'Viisi toimitusta ennen kello 8.15. Matkan varrelta saa lisää.',
  'Five deliveries before 00:15. Drops on the way are extra.': 'Viisi toimitusta ennen kello 0.15. Matkan varrelta saa lisää.',
  'NOT YET': 'EI VIELÄ', 'NEXT': 'SEURAAVA', 'A NEW SHIFT': 'UUSI VUORO', 'a new best': 'uusi ennätys',
  'every box delivered': 'kaikki laatikot toimitettu', 'some late': 'osa myöhässä', 'every box on time': 'kaikki laatikot ajallaan',
  'every box on time, and good money': 'kaikki ajallaan, ja hyvät rahat',
  'THE DAILY AND THE WEEK ARE OPEN': 'PÄIVÄN VUORO JA VIIKKO OVAT AUKI',
  "OR TODAY'S DAILY": 'TAI PÄIVÄN VUORO', 'the same shift for everyone': 'sama vuoro kaikille',
  // v2.71: the sealed parcel and its notebook (sealed.js)
  'SEALED': 'SINETÖITY', 'NOTEBOOK': 'MUISTIKIRJA', 'Ask at the kiosk': 'Kysy kioskilta',
  "The label says: you'll know the stop.": 'Lapussa lukee: kyllä sinä pysäkin tunnistat.',
  'The sticker was warm.': 'Tarra oli lämmin.',
  'No name on the door. The door opened anyway.': 'Ovessa ei ollut nimeä. Ovi aukesi silti.',
  'She signed for it with a drawing of a face.': 'Hän kuittasi sen piirtämällä kasvot.',
  'It was lighter when I handed it over.': 'Se oli kevyempi, kun ojensin sen.',
  'The driver nodded as if he knew.': 'Kuljettaja nyökkäsi kuin olisi tiennyt.',
  'Someone had left a light on for it.': 'Joku oli jättänyt sille valon päälle.',
  'There was a second sticker under the first.': 'Ensimmäisen tarran alla oli toinen.',
  'They said: same time next week.': 'He sanoivat: sama aika ensi viikolla.',
  'The address was in pencil, and then it was not.': 'Osoite oli lyijykynällä, ja sitten ei ollut.',
  'I have delivered here before. I have not.': 'Olen tuonut tänne ennenkin. En ole.',
  'The tram waited a moment longer than it had to.': 'Ratikka odotti hetken pidempään kuin olisi tarvinnut.',
  'Nobody asked who sent it.': 'Kukaan ei kysynyt, kuka sen lähetti.',
  'NIGHT': 'YÖ',
  'START SHIFT': 'ALOITA VUORO',
  'LOADING HELSINKI…': 'LADATAAN HELSINKIÄ…',
  'MAP LOAD FAILED': 'KARTAN LATAUS EPÄONNISTUI',
  'TAKE ONE FIRST': 'VALITSE ENSIN YKSI',
  'OR THE WEEK': 'TAI VIIKKO',
  'five shifts, rent due Friday': 'viisi vuoroa, vuokra perjantaina',
  'The same boxes and the same bag for everyone today. Your first finish stands.': 'Samat laatikot ja sama laukku kaikille tänään. Ensimmäinen suorituksesi jää voimaan.',
  'Rent on Friday': 'Vuokra perjantaina', 'THREE THINGS STAY WITH YOU': 'KOLME TAVARAA JÄÄ SINULLE', 'PEOPLE': 'IHMISET', 'AFTER ELEVEN': 'YHDENTOISTA JÄLKEEN', 
  'There is more. Be on time, and ask about it.': 'Tarina jatkuu. Tule ajoissa ja kysy siitä.', 'Somebody has a story here too. Be on time, and ask about it.': 'Täälläkin jollakulla on tarina. Tule ajoissa ja kysy siitä.',
  'Bring a box on time, and ask about it. Somebody has a story here:': 'Tuo laatikko ajoissa ja kysy siitä. Jollakulla on tarina täällä:',
  'OR LIVE': 'TAI LIVE',
  'the real trams, right now': 'oikeat ratikat, juuri nyt',
  'TRANSPORT BOARD': 'KULJETUSTAULU',
  'RUN THE DAY AGAIN': 'PELAA PÄIVÄ UUDELLEEN',
  'RUN THIS SHIFT AGAIN': 'PELAA VUORO UUDELLEEN',
  'ANOTHER LIVE SHIFT': 'UUSI LIVE-VUORO',
  'LIVE · THE REAL MORNING': 'LIVE · OIKEA AAMU',
  // HUD and map controls
  'MAP': 'KARTTA', 'STOP': 'LÄHI', 'ROUTE': 'REITTI', 'CITY': 'KOKO',  // the zoom rail is 44px wide
  'EXACT HSL LAYERS': 'HSL:N TARKAT LINJAT', 'TRAMS': 'RATIKAT', 'METRO': 'METRO', 'ALL': 'KAIKKI',
  'cargo': 'lasti', 'deliveries': 'toimitukset', 'bag': 'laukku', 'time left on this job': 'aikaa jäljellä tällä keikalla',
  'score': 'pisteet', 'on-time streak': 'ajallaan-putki', 'next': 'seuraava', 'back to the courier': 'takaisin lähettiin',
  'Helsinki HSL network with moving gameplay trams and metro': 'Helsingin HSL-verkko, ratikat ja metro liikkeessä',
  'HSL network': 'HSL-verkko', 'full Helsinki source pack': 'koko Helsingin lähdeaineisto',
  'LIVE · FEED LOST · TIMETABLE': 'LIVE · YHTEYS POIKKI · AIKATAULU', 'LIVE · NO FEED · TIMETABLE': 'LIVE · EI YHTEYTTÄ · AIKATAULU',
  'TAP · GET OFF': 'NAPAUTA · JÄÄ POIS',
  // the dispatch board
  'Pick a job. The badge is the tram that takes you.': 'Valitse keikka. Merkki kertoo, mikä ratikka vie perille.',
  'TAKE JOB': 'OTA KEIKKA', 'CARRY AS SECOND JOB': 'OTA TOISEKSI KEIKAKSI', '2nd': '2.',
  'change': 'vaihto', 'now': 'nyt', 'beat him': 'ehdi ensin', 'beat her': 'ehdi ensin',
  'no useful vehicle': 'ei sopivaa vuoroa', 'cannot get there': 'sinne ei pääse', 'nothing scheduled': 'ei vuoroja',
  'job offer expired': 'keikka ehti mennä', 'offer gone': 'keikka meni jo', 'the bag is full': 'laukku on täynnä',
  'TAKE ONE MORE?': 'OTATKO VIELÄ YHDEN?', 'Both clocks run at once.': 'Molemmat kellot käyvät yhtä aikaa.',
  'CARRYING 2': 'KANNAT KAHTA', 'SWAP DELIVERY ORDER': 'VAIHDA TOIMITUSJÄRJESTYS',
  'asks for you': 'kysyy sinua',
  // the catch board
  'CATCH': 'NAPPAA', 'WAIT': 'ODOTA', 'WAIT AT HUB': 'ODOTA SOLMUPYSÄKILLÄ',
  'Tap the ringed tram on the map, or here.': 'Napauta kartalta renkaalla merkittyä ratikkaa, tai tästä.',
  'Nothing to catch yet': 'Ei vielä mitään napattavaa',
  'the rest is in the fog': 'loput ovat sumussa', 'in the fog': 'sumussa',
  'full · wait for the next': 'täynnä · odota seuraavaa', 'full': 'täynnä', 'wait for the next': 'odota seuraavaa',
  'no service': 'ei liikennettä', 'that one is not catchable': 'sitä ei voi napata', 'not at your stop': 'ei sinun pysäkilläsi',
  'OR WALK': 'TAI KÄVELE', 'nothing to catch there yet': 'siellä ei vielä ole napattavaa',
  'ON YOUR WAY': 'MATKAN VARRELLA', 'drop on the way': 'jätä matkalla', 'no room in the bag': 'laukussa ei ole tilaa',
  'Nothing within reach of this stop right now.': 'Tältä pysäkiltä ei juuri nyt pääse mihinkään.',
  // riding
  'Get off here': 'Jää pois tästä', 'get off here': 'jää pois tästä',
  'GET OFF': 'JÄÄ POIS', 'not riding': 'et ole kyydissä', 'wait until the vehicle reaches another stop': 'odota, kunnes vaunu on seuraavalla pysäkillä',
  'not waiting to get off': 'et ole jäämässä pois', 'not at that stop': 'ei sillä pysäkillä',
  'full — wait for the next one': 'täynnä — odota seuraavaa', 'you are helping someone': 'autat jotakuta',
  'cannot walk now': 'nyt ei voi kävellä', 'that walking link is not available': 'sitä kävelyreittiä ei voi käyttää',
  'no service selected': 'vuoroa ei ole valittu', 'not waiting for a service': 'et odota vuoroa',
  'that service does not cover the selected leg': 'se vuoro ei kulje tätä osuutta',
  'drops are taken before boarding': 'lisäkeikat otetaan ennen kyytiin nousua', 'already carrying one for that stop': 'kannat jo yhtä sille pysäkille',
  'job order can only change before departure': 'järjestystä voi vaihtaa vain ennen lähtöä',
  'second job can only be collected before leaving this pickup hub': 'toisen keikan voi ottaa vain ennen kuin lähdet noutopaikalta',
  'TIGHT CONNECTION': 'TIUKKA VAIHTO', 'AT HUB': 'SOLMUPYSÄKILLÄ',
  'transfer hub. Wait for the next service.': 'vaihtopysäkki. Odota seuraavaa vuoroa.',
  'choose again from here.': 'valitse uudelleen tästä.', 're-plan from here.': 'suunnittele uudelleen tästä.',
  'choose transit or keep walking.': 'valitse kyyti tai jatka kävellen.',
  'choose a tram or metro to catch.': 'valitse ratikka tai metro.',
  'Choose which destination to tackle first.': 'Valitse, kumpi viedään ensin.',
  'ON TIME': 'AJALLAAN', 'FRESH BONUS': 'TUOREUSBONUS', 'FRAGILE SAFE': 'EHJÄNÄ PERILLÄ', 'EXPRESS BONUS': 'PIKABONUS',
  'shift complete': 'vuoro valmis',
  // cargo
  'documents': 'asiakirjat', 'hot food': 'lämmin ruoka', 'fresh food': 'tuoreruoka', 'market goods': 'torikamat', 'fragile': 'särkyvä', 'express': 'pika',
  'small': 'pieni', 'medium': 'keskikokoinen', 'large': 'iso', 'parcel': 'paketti',
  'Flexible routing': 'Vapaa reitti', 'Freshness falls fast': 'Tuoreus laskee nopeasti', 'No special restriction': 'Ei erityisrajoituksia',
  'Tram only — avoid transfers': 'Vain ratikka — vältä vaihtoja', 'Transit only; no walking shortcut': 'Vain joukkoliikenne; ei kävelyoikoteitä',
  'Priority courier — metro or tram': 'Kiirelähetti — metro tai ratikka', 'Freshness bonus for speed': 'tuoreusbonus nopeudesta',
  'freshness bonus for speed': 'tuoreusbonus nopeudesta', 'tram network only': 'vain ratikkaverkko', 'Tram network only': 'Vain ratikkaverkko',
  'tram only': 'vain ratikka', 'transit only': 'vain joukkoliikenne', 'priority courier': 'kiirelähetti', 'flexible routing': 'vapaa reitti',
  'freshness falls fast': 'tuoreus laskee nopeasti', 'no special restriction': 'ei erityisrajoituksia',
  // events
  'An old lady wants to cross Mannerheimintie. The lights are short.': 'Vanha rouva haluaa Mannerheimintien yli. Valot vaihtuvat nopeasti.',
  'Walk her across': 'Saata hänet yli', 'Walk on': 'Jatka matkaa',
  'A tourist with a paper map is looking for the cathedral. They have the whole city on it.': 'Turisti etsii paperikartan kanssa tuomiokirkkoa. Koko kaupunki on kartalla.',
  'Trade directions': 'Neuvo tie', 'Shrug': 'Kohauta olkiasi',
  'Ticket inspection. Everyone is looking for their phone.': 'Lipuntarkastus. Kaikki etsivät puhelintaan.',
  'Papers, please — waved through': 'Paperit, kiitos — pääset läpi', 'Show your ticket': 'Näytä lippusi', 'Look busy': 'Näytä kiireiseltä',
  'A wallet on the bench. Nobody around.': 'Lompakko penkillä. Ketään ei näy.',
  'Hand it in at the kiosk': 'Vie se kioskille', 'Pocket it': 'Pistä taskuun', 'Leave it': 'Jätä se',
  'A busker starts the one song you actually like.': 'Katusoittaja aloittaa sen yhden kappaleen, josta oikeasti pidät.',
  'Stay for the chorus': 'Jää kuuntelemaan kertosäe',
  'A stroller and three bags at the tram steps.': 'Lastenrattaat ja kolme kassia ratikan portailla.',
  'Lift it aboard': 'Nosta kyytiin', 'Look at your phone': 'Katso puhelintasi',
  'Someone from school gets on. It has been years.': 'Koulukaveri nousee kyytiin. Siitä on vuosia.',
  'Catch up': 'Vaihda kuulumiset', 'you nearly miss your stop': 'melkein ohitat pysäkkisi', 'Nod and look away': 'Nyökkää ja katso muualle',
  'A local points at a side street. It is shorter if you know it.': 'Paikallinen osoittaa sivukatua. Se on lyhyempi, jos sen tuntee.',
  'Take the tip': 'Ota vinkki', 'Stay on the main street': 'Pysy pääkadulla',
  'Someone is walking the other way with a small package. They will trade stops.': 'Joku kävelee vastaan pienen paketin kanssa. Hän vaihtaa pysäkkejä kanssasi.',
  'Swap packages': 'Vaihda paketit', 'Keep walking': 'Jatka kävelyä',
  'The fragile parcel is shifting. You can pad it or leave it.': 'Särkyvä paketti liikkuu laukussa. Voit pehmustaa sen tai jättää sen.',
  'Pad it properly': 'Pehmustä kunnolla', 'Helping…': 'Autat…',
  'Tap a job below. Then tap the lit tram to board.': 'Napauta keikkaa alta. Nouse sitten kyytiin napauttamalla valaistua ratikkaa.',
  'nothing to answer': 'ei mitään vastattavaa', 'no such option': 'ei sellaista vaihtoehtoa',
  // city days and weather
  'MATCH DAY': 'OTTELUPÄIVÄ', 'The stadium fills from nine and the Töölö trams crawl all morning.': 'Stadion täyttyy yhdeksästä alkaen, ja Töölön ratikat matelevat koko aamun.',
  'MARKET MORNING': 'TORIAAMU', 'Hakaniemi market is setting up. Everybody has something that needs carrying.': 'Hakaniemen tori aukeaa. Kaikilla on jotain kannettavaa.',
  'HELSINKI DAY': 'HELSINKI-PÄIVÄ', 'The whole city is out on the street. You will be stopped more than once.': 'Koko kaupunki on kaduilla. Sinut pysäytetään useammin kuin kerran.',
  'QUIET SUNDAY': 'HILJAINEN SUNNUNTAI', 'Sunday timetable. Half the trams, empty pavements — your legs are the fast option today.': 'Sunnuntaiaikataulu. Puolet ratikoista, tyhjät jalkakäytävät — omat jalat ovat tänään nopein vaihtoehto.',
  'RAIN': 'SADE', 'FOG': 'SUMU', 'FIRST SNOW': 'ENSILUMI', 'CLEAR': 'SELKEÄÄ', 'CLEAR AND COLD': 'SELKEÄÄ JA KYLMÄÄ',
  'Wet rails. Every service runs a tenth slower.': 'Märät kiskot. Kaikki vuorot kulkevat kymmenyksen hitaammin.',
  'You can see 400 m. Past that, a tram is a rumour.': 'Näkyvyys 400 m. Sen takana ratikka on pelkkä huhu.',
  'Everything slows: services by a fifth, your feet by more.': 'Kaikki hidastuu: vuorot viidenneksellä, jalat vielä enemmän.',
  'A clear, cold morning. The city is very sharp.': 'Kirkas, kylmä aamu. Kaupunki on hyvin terävä.',
  // regulars
  'the florist': 'kukkakauppa', 'Always the same order. Always in a hurry.': 'Aina sama tilaus. Aina kiire.',
  'the print shop': 'kirjapaino', 'Proofs before the machines start.': 'Vedokset ennen kuin koneet käynnistyvät.',
  'the harbour office': 'satamakonttori', 'The boat does not wait for paperwork.': 'Laiva ei odota papereita.',
  'the lab courier': 'laboratorion lähetti', 'Cold chain. He checks the time.': 'Kylmäketju. Hän tarkistaa kellon.',
  'the market café': 'torikahvila', 'She feeds the gulls and the couriers.': 'Hän ruokkii lokit ja lähetit.',
  'the ceramics works': 'keramiikkapaja', 'Everything he sends is breakable.': 'Kaikki, mitä hän lähettää, on särkyvää.',
  // the end of a shift
  'Every job delivered.': 'Jokainen keikka toimitettu.', 'every job delivered': 'kaikki keikat toimitettu', 'every job on time': 'kaikki keikat ajallaan', 'every job on time, at par': 'kaikki ajallaan, ja hyvät rahat', 'Three boxes, plenty of time, a quiet city.': 'Kolme laatikkoa, paljon aikaa, hiljainen kaupunki.',
  'Four boxes, of every kind, and the city happening to you.': 'Neljä laatikkoa, kaikenlaisia, ja koko kaupunki vastassa.', 'Five boxes at the height of the rush, with one tram line halted.': 'Viisi laatikkoa pahimmassa ruuhkassa, ja yksi raitiolinja seisoo.', 'Five boxes from 19:00. Fewer trams, and people with ideas.': 'Viisi laatikkoa kello 19.00 alkaen. Vähemmän ratikoita, enemmän ihmisten ideoita.', 'Five boxes from 23:00, half the trams, the lines lit like neon.': 'Viisi laatikkoa kello 23.00 alkaen, puolet ratikoista, ja linjat hehkuvat kuin neon.',
  'ALL DELIVERED': 'KAIKKI TOIMITETTU', 'DAY OVER': 'PÄIVÄ OHI', 'Every box delivered.': 'Jokainen laatikko toimitettu.', 'The shift ended.': 'Vuoro päättyi.',
  'best streak': 'paras putki', 'tips from regulars': 'tipit vakioasiakkailta', 'goodwill': 'hyvä maine',
  'drops on the way': 'lisäkeikat matkalla', 'stops you have been to': 'pysäkit, joilla olet käynyt',
  'cargo bonuses': 'lastibonukset', 'late jobs': 'myöhästyneet keikat',
  'THE SHIFT BACK': 'VUORO TAAKSEPÄIN', 'waiting': 'odotus', 'riding': 'kyyti', 'walking': 'kävely',
  "SHARE TODAY'S": 'JAA PÄIVÄN TULOS', 'A RANDOM SHIFT': 'SATUNNAINEN VUORO', "PLAY TODAY'S AGAIN": 'PELAA PÄIVÄN VUORO UUDELLEEN', 'PRACTICE': 'HARJOITUS',
  "today's result": 'päivän tulos', 'COPY THIS': 'KOPIOI TÄMÄ',
  // the week
  'The week is done, and so is the rent.': 'Viikko on ohi, ja vuokra maksettu.', 'The week is done. The rent is not.': 'Viikko on ohi. Vuokra ei ole maksettu.',
  'The week goes on. Your regulars remember today.': 'Viikko jatkuu. Vakioasiakkaasi muistavat tämän päivän.',
  'A BIGGER BAG': 'ISOMPI LAUKKU', 'Six units of room instead of five.': 'Kuusi yksikköä tilaa viiden sijaan.',
  'A BETTER CONTRACT': 'PAREMPI SOPIMUS', 'Every job pays a tenth more.': 'Jokainen keikka maksaa kymmenyksen enemmän.',
  'AN EASY DISPATCHER': 'LEPPOISA AJOJÄRJESTELIJÄ', 'Every deadline is 15% longer.': 'Jokainen määräaika on 15 % pidempi.',
  'BUSINESS CARDS': 'KÄYNTIKORTIT', 'Every regular knows you from the start: three pips.': 'Jokainen vakioasiakas tuntee sinut alusta asti: kolme pistettä.',
  'A GOOD NAME': 'HYVÄ MAINE', 'An on-time chain climbs ×0.3 a step, not ×0.25.': 'Ajallaan-putki nousee ×0,3 askeleelta, ei ×0,25.',
  'A COURIER APP': 'LÄHETTISOVELLUS', 'Drops on the way pay half again.': 'Lisäkeikat maksavat puolet enemmän.',
  'SAVE THE POSTER': 'TALLENNA JULISTE',
  // canvas: the floaters, the poster, the share lines
  'LATE': 'MYÖHÄSSÄ', 'MON–FRI': 'MA–PE', 'RENT PAID': 'VUOKRA MAKSETTU',
  // delivered, and how
  'COOLED': 'JÄÄHTYNYT', 'just in time': 'juuri ajoissa', 'today': 'tänään',
  'DOC': 'ASK', 'HOT': 'LÄM', 'PRT': 'OSA', 'FRG': 'SÄR', 'HVY': 'RAS', 'EXP': 'PIK', 'FRESH': 'TUORE', 'MRKT': 'TORI',
  'parts': 'osat', 'equipment': 'laitteet',
  'ALSO CALLING HERE': 'MYÖS TÄLLÄ PYSÄKILLÄ', 'not tappable': 'ei napautettavissa',
  'Press proofs to Central': 'Vedokset keskustaan', 'Hot lunch to Hietalahti': 'Lämmin lounas Hietalahteen',
  'Dock parts to West Harbour': 'Satamaosat Länsisatamaan', 'Fragile parcel to Töölö': 'Särkyvä paketti Töölöön',
  'Medical equipment to Meilahti': 'Hoitotarvikkeet Meilahteen', 'Expo courier to Messukeskus': 'Messulähetys Messukeskukseen',
  'Fresh food to Arabia': 'Tuoreruokaa Arabiaan', 'Express run to Kalasatama': 'Pikakeikka Kalasatamaan',
  'Harbour manifest south': 'Satamapaperit etelään', 'Final market run to Central': 'Viimeinen torikeikka keskustaan',
  // the stop panel, the bag, the replay
  'Everything at this stop, whether or not it is any use to you. Nothing here is tappable — board from the panel above.': 'Kaikki tämän pysäkin vuorot, oli niistä sinulle hyötyä tai ei. Näitä ei voi napauttaa — nouse kyytiin yläpuolen paneelista.',
  'tram': 'ratikka', 'metro': 'metro', 'bus': 'bussi', 'train': 'juna', 'ferry': 'lautta',
  'no job': 'ei keikkaa', 'NOT DELIVERED': 'EI TOIMITETTU', 'a moment': 'hetken',
  'handed to you here': 'tarjotaan sinulle tässä', 'change here': 'vaihda tässä', 'you have delivered here before': 'olet toimittanut tänne ennenkin',
  'is held': 'seisoo', 'crowded': 'ruuhkaa', 'crowded all morning': 'ruuhkaa koko aamun',
  'getoff': 'poistuminen', 'BUSY': 'VILKASTA', 'RUSH': 'RUUHKA',
  'Back to the arcade': 'Takaisin pelihalliin',
  'Every tram and metro train on the board is where HSL says it is right now. Real time: seventy-five minutes is seventy-five minutes. Nothing is recorded.': 'Jokainen ratikka ja metrojuna on kartalla siellä, missä HSL sanoo sen olevan juuri nyt. Oikea aika: seitsemänkymmentäviisi minuuttia on seitsemänkymmentäviisi minuuttia. Mitään ei tallenneta.',
  'FROST': 'PAKKANEN', 'COPIED': 'KOPIOITU', 'SAVED': 'TALLENNETTU', 'SHARED': 'JAETTU', 'REPLAN': 'SUUNNITTELE UUDELLEEN',
  'INTERCEPTED': 'KIINNI SAATU', 'AT THE STOP': 'PYSÄKILLÄ', 'TRAM': 'RATIKKA', 'SUBWAY': 'METRO', 'TRANSFER': 'VAIHTO', 'SOLO': 'YKSIN',
  'A NEW WEEK': 'UUSI VIIKKO', 'KIT': 'VARUSTEET', 'SECOND JOB ONBOARD': 'TOINEN KEIKKA MUKANA', 'SHARE THE WEEK AS TEXT': 'JAA VIIKKO TEKSTINÄ',
  'LIVE · CONNECTING': 'LIVE · YHDISTETÄÄN', 'LIVE · QUIET · TIMETABLE': 'LIVE · HILJAISTA · AIKATAULU', 'LIVE · UNAVAILABLE · TIMETABLE': 'LIVE · EI SAATAVILLA · AIKATAULU',
  'CONNECTING': 'YHDISTETÄÄN', 'QUIET': 'HILJAISTA', 'UNAVAILABLE': 'EI SAATAVILLA', 'TIMETABLE': 'AIKATAULU', 'FEED LOST': 'YHTEYS POIKKI', 'NO FEED': 'EI YHTEYTTÄ',
  'sound on': 'ääni päällä', 'sound off': 'ääni pois', 'PAUSED': 'TAUOLLA', 'RESUME': 'JATKA', 'The shift waits while the game is in the background.': 'Vuoro odottaa, kun peli on taustalla.',
  'Transit data: Helsinki Regional Transport Authority (HSL), CC BY 4.0': 'Liikennetiedot: Helsingin seudun liikenne (HSL), CC BY 4.0',
  'Map: © OpenStreetMap contributors, ODbL 1.0': 'Kartta: © OpenStreetMapin tekijät, ODbL 1.0', 'Districts: City of Helsinki': 'Kaupunginosat: Helsingin kaupunki',
  // the playtest card (the arcade build only)
  'Cross the Crown Bridge': 'Ylitä Kruunusillat', 'Deliver to Kruunuvuori': 'Toimita Kruunuvuoreen', 'Tap the tram': 'Napauta ratikkaa', 'Tell Toko': 'Kerro Tokolle',
  'A new stop across the bridge. No walk reaches it — only the tram.': 'Uusi pysäkki sillan takana. Sinne ei kävele — vain ratikalla.',
  'Board the ringed tram by tapping it on the MAP.': 'Nouse renkaalla merkittyyn ratikkaan napauttamalla sitä KARTALLA.',
  'The real trams, right now — the Crown Bridge ones included.': 'Oikeat ratikat, juuri nyt — myös Kruunusiltojen.',
  'One thing that felt wrong, or right. That is the whole test.': 'Yksi asia, joka tuntui väärältä, tai oikealta. Siinä koko testi.',
  'THANK YOU': 'KIITOS', 'TRY': 'KOKEILE',
  // missions card (arcade build only) and misc
  'Toko reads every note.': 'Toko lukee jokaisen viestin.', 'Each one ticks itself off when you actually do it.': 'Jokainen kuittaantuu itsestään, kun oikeasti teet sen.',
  // v3.0: the journey — cards, the strip, the stamp, the stage
  'A courier in Helsinki. At every stop, one card: which tram, which way, who to help. The clock only moves when you choose.': 'Lähetti Helsingissä. Jokaisella pysäkillä yksi kortti: mikä ratikka, mihin suuntaan, ketä autat. Kello liikkuu vain, kun valitset.',
  // v3.18: the third option at every choice
  "Take it, express": "Ota se, pikana",
  "Turn back": "Käänny takaisin",
  "EXPRESS · double or nothing": "PIKA · tuplat tai ei mitään", "LOST": "KADONNUT", "BUSTED": "JÄIT KIINNI", "LATE": "MYÖHÄSSÄ",
  "turned back": "käännyit takaisin", "would have fitted": "olisi ehtinyt", "STRUCK OUT": "VUORO PÄÄTTYI",
  "SAVE THE PICTURE": "TALLENNA KUVA", "SHARE": "JAA", "the shift as a line": "vuoro viivana",
  "Too many strikes.": "Liian monta virhettä.", "every box delivered · not without a strike": "kaikki laatikot toimitettu · ei ilman virhettä",
  "opens something": "avaa jotain",
  "no errand": "ei keikkaa",
  "parcel gone": "paketti menee",
  "parcel back": "paketti löytyi",
  "a strike": "yksi virhe",
  "Take it slow": "Ota se rauhassa",
  "Buy her a coffee": "Tarjoa hänelle kahvi",
  "Toss a coin": "Heitä kolikkoa",
  "Keep the cash": "Pidä rahat",
  "Taxi": "Taksi",
  "A cargo bike's lift": "Tavarapyörän kyyti",
  "Walk to the next stop": "Kävele seuraavalle pysäkille",
  "no race": "ei kisaa",
  "free": "ilmainen",
  "★ SPECIAL": "★ ERIKOINEN",
  "✦ VERY SPECIAL": "✦ ERITTÄIN ERIKOINEN",
  "You keep the cash.": "Pidät rahat.",
  "She takes the coffee, and the job is yours. No race.": "Hän ottaa kahvin, ja keikka on sinun. Ei kisaa.",
  "EXPRESS · the clock ×0.7": "PIKA · aika ×0.7",
  "SLOW · the clock ×1.3": "RAUHASSA · aika ×1.3",
  "Feed it a bit of pulla": "Syötä sille vähän pullaa",
  "Point her to the underpass": "Neuvo hänet alikulkuun",
  "Walk them to the shop": "Saata heidät kauppaan",
  "Join in": "Liity mukaan",
  "Help him off at his stop": "Auta hänet ulos hänen pysäkillään",
  "Buy three": "Osta kolme",
  "Ask about the cold plunge": "Kysy avannosta",
  "Read your phone": "Lue puhelintasi",
  "Walk them there yourself": "Saata heidät itse perille",
  "Hold the doors for them": "Pidä ovia heille",
  "Request it again": "Pyydä se uudestaan",
  "Buy a ticket from him": "Osta lippu häneltä",
  "Give it your scarf": "Anna sille huivisi",
  "Run between the drops": "Juokse pisaroiden välistä",
  "Join him": "Liity hänen seuraansa",
  "Buy ice studs at the kiosk": "Osta liukuesteet kioskilta",
  "Sell him a sticker instead": "Myy hänelle tarra sen sijaan",
  "Sell her your keyring": "Myy hänelle avaimenperäsi",
  "Help her find the crowns": "Auta häntä löytämään kruunut",
  "Race him for it instead": "Kisaa hänen kanssaan siitä",
  "Take the underpass": "Mene alikulun kautta",
  "Ask the man in hi-vis": "Kysy huomioliivimieheltä",
  "Pay a tall man to hold it": "Maksa pitkälle miehelle, että hän pitää sitä",
  "Ask the foreman": "Kysy työnjohtajalta",
  "Take your coat off and squeeze in": "Riisu takki ja ahtaudu sisään",
  "Buy a bin bag at the kiosk": "Osta jätesäkki kioskilta",
  "Ask the driver where it goes": "Kysy kuljettajalta, minne se menee",
  "Hum along": "Hyräile mukana",
  "Follow the foghorn": "Seuraa sumutorvea",
  "Talk to it": "Puhu sille",
  "Ask her who \"he\" is": "Kysy, kuka \"hän\" on",
  "Run for the night tram": "Juokse yöratikkaan",
  "Take the microphone": "Ota mikrofoni",
  "Just the fries": "Pelkät ranskalaiset",
  "Feed it your pulla": "Syötä sille pullasi",
  "Close your eyes too": "Sulje silmäsi sinäkin",
  "Buy her a coffee at the next stop": "Tarjoa hänelle kahvi seuraavalla pysäkillä",
  "Carry it together": "Kantakaa se yhdessä",
  "Buy them a fish at the market": "Osta niille kala torilta",
  "Which one is blue?": "Mikä niistä on sininen?",
  "Ask about Tuesday": "Kysy tiistaista",
  "Bring her flowers too": "Vie hänelle kukkiakin",
  "Ask for a map": "Pyydä karttaa",
  "Hand it to the driver": "Anna se kuljettajalle",
  "Pay the fine": "Maksa sakko",
  "Shake it gently": "Ravista sitä varovasti",
  "Find him from the library card": "Etsi hänet kirjastokortin avulla",
  "Buy him a coffee": "Tarjoa hänelle kahvi",
  "It eats the pulla and stands guard over your parcel. Nobody comes near.": "Se syö pullan ja vartioi pakettiasi. Kukaan ei tule lähelle.",
  "She takes the underpass. She has opinions about the underpass.": "Hän menee alikulun kautta. Hänellä on mielipiteitä alikulusta.",
  "The Moomin shop. They buy you a mug and fill it with a fifteen-euro note.": "Muumikauppa. He ostavat sinulle mukin ja täyttävät sen viidentoista euron setelillä.",
  "You know the words. The whole carriage turns. Somebody films it, and somebody tips.": "Osaat sanat. Koko vaunu kääntyy. Joku kuvaa, ja joku antaa tippiä.",
  "You and the spruce get off together. He gives you five euros and a branch.": "Sinä ja kuusi jäätte pois yhdessä. Hän antaa sinulle viisi euroa ja oksan.",
  "The third one wins forty. The cashier claps, twice.": "Kolmas voittaa neljäkymmentä. Myyjä taputtaa kahdesti.",
  "Three free coffees. You are holding one coffee.": "Kolme ilmaista kahvia. Kädessäsi on yksi kahvi.",
  "Ice water, then the steam. You leave faster than you came. Much faster.": "Jäävettä, sitten löylyä. Lähdet nopeammin kuin tulit. Paljon nopeammin.",
  "Your phone is on 2%. You read the battery icon very carefully.": "Puhelimessa on 2 %. Luet akkukuvaketta hyvin tarkkaan.",
  "They take your arm the whole way and tip you in euros and kronor.": "He pitävät sinua käsikynkässä koko matkan ja antavat tippiä euroina ja kruunuina.",
  "The sofa gets through. A cheer goes up from the overalls.": "Sohva mahtuu läpi. Haalarit hurraavat.",
  "He plays it twice as fast. So do you.": "Hän soittaa sen kaksi kertaa nopeammin. Niin teet sinäkin.",
  "He sells you one. He seems to enjoy it.": "Hän myy sinulle lipun. Hän näyttää nauttivan siitä.",
  "Its owner turns out to be a city councillor. A reward, a sticker and a letter of thanks.": "Omistaja on kaupunginvaltuutettu. Löytöpalkkio, tarra ja kiitoskirje.",
  "You are not wet. You are not sure how.": "Et ole märkä. Et tiedä miten.",
  "You are wet. So is the parcel, a little.": "Olet märkä. Niin on pakettikin, vähän.",
  "Thirty seconds in the sea. You have never been so awake. You run the rest.": "Kolmekymmentä sekuntia meressä. Et ole koskaan ollut näin hereillä. Juokset loppumatkan.",
  "Ice studs. You walk like a local now.": "Liukuesteet. Kävelet nyt kuin paikallinen.",
  "He sticks it on his cap. He seems happy with the trade.": "Hän liimaa sen lakkiinsa. Hän vaikuttaa tyytyväiseltä kauppaan.",
  "It is a Moomin keyring. You did not know that until now.": "Se on muumiavaimenperä. Et tiennyt sitä ennen tätä.",
  "They were in the next parcel along. She is very grateful.": "Ne olivat seuraavassa paketissa. Hän on hyvin kiitollinen.",
  "You beat him to the corner. He pays up, in real notes this time.": "Ehdit kulmaan ennen häntä. Hän maksaa, tällä kertaa oikeilla seteleillä.",
  "He wins, and takes ten euros for the trouble.": "Hän voittaa ja ottaa kymmenen euroa vaivanpalkaksi.",
  "Down, along, up. The tram is still there.": "Alas, eteenpäin, ylös. Ratikka on yhä siellä.",
  "He opens the gate for you. \"Just this once.\" It is always just this once.": "Hän avaa sinulle portin. \"Vain tämän kerran.\" Aina vain tämän kerran.",
  "He holds it above the crowd, like a trophy, but taller.": "Hän pitää sitä väkijoukon yllä kuin pokaalia, mutta korkeammalla.",
  "He walks you through, with commentary.": "Hän saattaa sinut läpi, selostuksen kera.",
  "You fit, and you are cold.": "Mahdut, ja sinulla on kylmä.",
  "Still a puffy coat too many. You wait.": "Yhä yksi toppatakki liikaa. Odotat.",
  "Dry. Fashionable? No. Dry.": "Kuiva. Tyylikäs? Ei. Kuiva.",
  "It goes exactly where you are going. He knew before you asked.": "Se menee juuri sinne, minne olet menossa. Hän tiesi ennen kuin kysyit.",
  "He does not answer. When you look up, you are alone at the stop.": "Hän ei vastaa. Kun katsot ylös, olet yksin pysäkillä.",
  "You harmonise. It is not bad, actually.": "Laulat stemmaa. Ei hassumpaa, oikeastaan.",
  "The horn knows the harbour. So do you now.": "Torvi tuntee sataman. Niin tunnet nyt sinäkin.",
  "It goes still, then warm. You deliver it very gently.": "Se rauhoittuu ja lämpenee. Toimitat sen hyvin hellästi.",
  "It does not answer. You carry it at arm's length.": "Se ei vastaa. Kannat sitä käsivarren mitan päässä.",
  "She tells you. You deliver the parcel with great care.": "Hän kertoo. Toimitat paketin hyvin huolellisesti.",
  "You catch it. The driver nods. You are both night people now.": "Ehdit siihen. Kuljettaja nyökkää. Olette nyt molemmat yön ihmisiä.",
  "It leaves as you arrive. Another one, eventually.": "Se lähtee juuri kun tulet. Toinen tulee aikanaan.",
  "Standing ovation. The tip jar is yours.": "Seisovat suosionosoitukset. Tippipurkki on sinun.",
  "Silence, then one person claps. You buy them a drink.": "Hiljaisuus, sitten yksi taputtaa. Tarjoat hänelle juoman.",
  "Fries. Enough courage for one more drop.": "Ranskalaisia. Rohkeutta riittää vielä yhteen toimitukseen.",
  "It eats it, bows, and is gone. Your feet feel lighter.": "Se syö sen, kumartaa ja on poissa. Jalkasi tuntuvat kevyemmiltä.",
  "When you open them, everyone is awake and nobody mentions it.": "Kun avaat ne, kaikki ovat hereillä eikä kukaan mainitse asiasta.",
  "She tells you the whole history of the 4. You arrive knowing everything.": "Hän kertoo sinulle nelosen koko historian. Saavut perille tietäen kaiken.",
  "Two men, one parcel. It has never been safer.": "Kaksi miestä, yksi paketti. Se ei ole koskaan ollut turvallisemmassa.",
  "They escort you to the drop. Nobody bothers you. Nobody.": "Ne saattavat sinut perille. Kukaan ei häiritse sinua. Ei kukaan.",
  "\"The blue one.\" The chat closes.": "\"Se sininen.\" Keskustelu sulkeutuu.",
  "\"Tuesday was fine.\" It was not fine.": "\"Tiistai meni hyvin.\" Ei mennyt hyvin.",
  "Aino cries a little. There is coffee, and a cake, and a story.": "Aino itkee vähän. On kahvia, ja kakkua, ja tarina.",
  "\"There is no map.\" The chat closes.": "\"Karttaa ei ole.\" Keskustelu sulkeutuu.",
  "He punches it and winks. \"Mind the stop that is not there.\"": "Hän leimaa sen ja iskee silmää. \"Varo pysäkkiä, jota ei ole.\"",
  "Ten euros. He gives you the ticket back, for the museum.": "Kymmenen euroa. Hän antaa lipun takaisin, museota varten.",
  "It rattles. Something inside is now in two pieces.": "Se kolisee. Jokin sisällä on nyt kahtena kappaleena.",
  "The library knows him. He is reading in the corner, and nearly cries.": "Kirjasto tuntee hänet. Hän lukee nurkassa ja melkein itkee.",
  "He insists on paying. You insist harder. You win, and he tips you anyway.": "Hän haluaa maksaa. Sinä vaadit kovemmin. Voitat, ja hän antaa silti tippiä.",
  'Take it': 'Ota se', 'Skip it': 'Ohita', 'WHAT THE APP SAYS': 'SOVELLUKSEN TUOMIO', 'Find another way': 'Etsi toinen reitti', 'Wait it out': 'Odota ohi', 'Wait for the next one': 'Odota seuraavaa',
  'Documents': 'Asiakirjat', 'Hot food': 'Lämmin ruoka', 'Parts': 'Osat', 'Something fragile': 'Jotain särkyvää', 'Equipment': 'Laitteet', 'An express parcel': 'Pikalähetys', 'Fresh food': 'Tuoreruoka', 'Market goods': 'Torikamat', 'A parcel': 'Paketti',
  'DELIVERED': 'TOIMITETTU', 'DELIVERED LATE': 'TOIMITETTU MYÖHÄSSÄ', 'PICKED UP': 'NOUDETTU', 'MISSIONS': 'TEHTÄVÄT', 'THE STICKER': 'TARRA', 'THE LAST TRAM': 'VIIMEINEN RATIKKA', 'A race, a sealed parcel, a choice': 'Kilpailu, sinetöity paketti, valinta', 'Three errands after eleven': 'Kolme asiaa yhdentoista jälkeen',
  'Two errands for the next job. Pick one.': 'Kaksi asiaa seuraavaksi keikaksi. Valitse yksi.',
  'Two boxes come in at once. Pick one.': 'Kaksi laatikkoa tulee yhtä aikaa. Valitse yksi.',
  'Too many late drops.': 'Liian monta myöhästymistä.',
  'THE SHIFT IS LOST': 'VUORO ON MENETETTY',
  'THE ERRAND IS LOST': 'REISSU ON MENETETTY',
  "A spare part for the market hall's lift at Sörnäinen.": 'Varaosa Sörnäisten kauppahallin hissiin.', 'A vase for the gallery at Arabia. Mind the corners.': 'Maljakko Arabian galleriaan. Varo kulmia.',
  'An express parcel for the station: a big fee, a tight clock.': 'Pikalähetys asemalle: iso palkkio, tiukka aikataulu.',
  'Something that hums, for a villa in Eira. Do not open it.': 'Jotain, joka hurisee, huvilaan Eiraan. Älä avaa sitä.', 'An envelope for the night ferry at Katajanokka.': 'Kirjekuori Katajanokan yölautalle.', "AINO'S MORNING": 'AINON AAMU', 'LOST AND FOUND': 'LÖYTÖTAVARAT', 'EAST OF THE BRIDGE': 'SILLAN ITÄPUOLI', 'THE HARBOUR ROUND': 'SATAMAKIERROS',
  'Three errands for one lady': 'Kolme asiaa yhdelle rouvalle', 'The harbour, the island, the station': 'Satama, saari, asema', 'Kalasatama, Arabia, and back': 'Kalasatama, Arabia ja takaisin', 'Quay to quay, and the canal': 'Laiturilta laiturille, ja kanava',
  'START THE ERRAND': 'ALOITA TEHTÄVÄ', 'MISSION COMPLETE': 'TEHTÄVÄ SUORITETTU', 'MISSION LOST': 'TEHTÄVÄ EPÄONNISTUI', '← the runs': '← vuorot', 'finish EASY to open': 'aukeaa, kun HELPPO on suoritettu',
  'A wallet on the bench by the shelter. A bus card, a library card, €40.': 'Lompakko penkillä katoksen vieressä. Matkakortti, kirjastokortti, 40 €.',
  'Hand it in at the kiosk': 'Vie se kioskille', 'Pocket it': 'Pistä taskuun',
  'The kiosk keeps a drawer for this. The drawer is full of gloves.': 'Kioskilla on tätä varten laatikko. Laatikko on täynnä hanskoja.',
  'Nobody saw. You feel it in your pocket all the way.': 'Kukaan ei nähnyt. Tunnet sen taskussasi koko matkan.', 'The owner saw. You give it back, and €20 for the fright.': 'Omistaja näki. Annat sen takaisin, ja 20 € säikähdyksestä.',
  'The man whose wallet you handed in is on this tram. He knows your bag.': 'Mies, jonka lompakon veit kioskille, on tässä ratikassa. Hän tunnistaa laukkusi.',
  'Say hello': 'Sano hei', 'Look out of the window': 'Katso ikkunasta', 'He runs the café at your next drop. "Your coffee is on the house. For a year."': 'Hän pitää kahvilaa seuraavassa kohteessasi. "Kahvisi on talon piikkiin. Vuoden."',
  'He nods at your reflection. That counts.': 'Hän nyökkää peilikuvallesi. Se lasketaan.',
  'Good shoes': 'Hyvät kengät', 'A season pass': 'Kausilippu', 'A paper map': 'Paperikartta', 'A lucky coin': 'Onnenkolikko', "A regular's number": 'Kanta-asiakkaan numero', 'An umbrella': 'Sateenvarjo',
  // the day (v3.23, days.js), on the shift's first card — shown in capitals, found by the shouted lookup
  'Helsinki Festival': 'Helsingin juhlaviikot', 'Payday': 'Palkkapäivä', 'A quiet Sunday': 'Hiljainen sunnuntai', 'A heatwave': 'Helleaalto',
  'The first snow': 'Ensilumi', 'Two cruise ships in': 'Kaksi risteilyalusta satamassa', 'Derby day': 'Derbypäivä', 'A full moon': 'Täysikuu',
  'tips +€2': 'tipit +2 €', 'tips +€1': 'tipit +1 €', 'fuller trams': 'täydemmät ratikat', 'fees ×1.15': 'palkkiot ×1,15', 'everyone wants it now': 'kaikki haluavat sen heti',
  'fees ×0.9': 'palkkiot ×0,9', 'clocks ×1.1': 'kellot ×1,1', 'walking slower': 'kävely hitaampaa', 'luck +5%': 'onni +5 %', 'luck −5%': 'onni −5 %',
  'fees ×1.05': 'palkkiot ×1,05', 'tourists everywhere': 'turisteja kaikkialla', 'fees ×1.1': 'palkkiot ×1,1',
  // the area and the trade-off perks (v3.24)
  'drops around the harbour': 'kohteet sataman tienoilla', 'drops around the centre': 'kohteet keskustan tienoilla', 'drops around Kallio': 'kohteet Kallion tienoilla',
  'drops east of the bridge': 'kohteet sillan itäpuolella', 'drops on the west side': 'kohteet länsipuolella',
  'Hustle': 'Kiire', 'fees ×1.25, every clock shorter': 'palkkiot ×1,25, joka kello lyhyempi', 'Take it easy': 'Rauhassa', 'every clock a third longer, fees ×0.85': 'joka kello kolmanneksen pidempi, palkkiot ×0,85',
  'A borrowed bike': 'Lainapyörä', 'walks a third quicker, trams later': 'kävely kolmanneksen nopeampaa, ratikat myöhemmin', 'Nerve': 'Rohkeus', 'a risk lands much more often, every clock shorter': 'riski onnistuu paljon useammin, joka kello lyhyempi',
  'Charm': 'Charmi', '+€3 every drop, a risk lands less often': '+3 € joka toimitus, riski onnistuu harvemmin', 'A thermos': 'Termospullo', '+€2 every drop, every deadline a tenth longer': '+2 € joka toimitus, joka määräaika kymmenyksen pidempi',
  'walks a fifth quicker': 'kävely viidenneksen nopeampaa', 'trams come sooner': 'ratikat tulevat aiemmin', 'every deadline a fifth longer': 'joka määräaika viidenneksen pidempi', 'a risk lands more often': 'riski onnistuu useammin', '+€4 every drop': '+4 € joka toimitus', 'the weather leaves the parcel alone': 'sää jättää paketin rauhaan',
  'Flowers from Lasipalatsi, for a friend at the Opera.': 'Kukkia Lasipalatsista, ystävälle Oopperaan.', 'The last errand: a cake for the station café.': 'Viimeinen asia: kakku aseman kahvilaan.',
  'A box of programmes from the market quay to Katajanokka.': 'Laatikollinen käsiohjelmia torin laiturilta Katajanokalle.', "The harbour master's post, up to the station.": 'Satamakapteenin posti, ylös asemalle.',
  'Tools for the site at Kalasatama. Transit only: it is heavy.': 'Työkaluja Kalasataman työmaalle. Vain joukkoliikenteellä: se on painava.',
  'Fish for the market hall, from the ferry.': 'Kalaa kauppahalliin, lautalta.', 'Drawings for the office by the canal at Ruoholahti.': 'Piirustuksia toimistoon Ruoholahden kanavan varteen.', 'TAP TO CLOSE': 'SULJE NAPAUTTAMALLA', 'on time': 'ajallaan', 'jobs': 'keikat',
  'the board': 'kartta', 'the board: where you are going': 'kartta: minne olet menossa',
  // v3.1: Act 1 — the deck, its stakes and reveals, the weather, the contents (cards.js)
  "Act 1": "Osa 1",
  "ACT 1 COMPLETE": "OSA 1 SUORITETTU",
  "A courier in Helsinki. At every stop, one card: which tram, which way, who to help, and what to risk. The clock only moves when you choose.": "Lähetti Helsingissä. Jokaisella pysäkillä yksi kortti: mikä ratikka, mihin suuntaan, ketä autat ja mitä uskallat. Kello liikkuu vain, kun valitset.",
  "Clear": "Selkeää",
  "Rain": "Sade",
  "Snow": "Lunta",
  "Fog": "Sumu",
  "SNOW": "LUNTA",
  "FOG": "SUMU",
  "A quiet city.": "Hiljainen kaupunki.",
  "Paper gets wet. Bring a bag.": "Paperi kastuu. Ota kassi mukaan.",
  "Walks are slow and the trams are full.": "Kävely on hidasta ja ratikat täynnä.",
  "You can hear the city better than you can see it.": "Kaupungin kuulee paremmin kuin näkee.",
  "The last trams are running. Mostly.": "Viimeiset ratikat kulkevat. Enimmäkseen.",
  "usually": "yleensä",
  "maybe": "ehkä",
  "long shot": "tuskin",
  "or": "tai",
  "fine": "hyvä",
  "nothing": "ei mitään",
  "job gone": "keikka menee",
  "SOLD": "MYYTY",
  "SWINDLED": "HUIJATTU",
  "IT WORKED": "ONNISTUI",
  "IT DID NOT": "EI ONNISTUNUT",
  "MUSEUM TRAM": "MUSEORATIKKA",
  "It runs on the same rails. It is just older than everyone aboard.": "Samoja kiskoja pitkin. Se on vain vanhempi kuin kukaan kyydissä.",
  "Signed for:": "Kuitattu:",
  "earned": "ansaittu",
  "sold": "myyty",
  "delivered": "toimitettu",
  "straight there": "suoraan perille", "too late": "liian myöhään", "the shift ends first": "vuoro päättyy ensin", "she gets there first": "hän ehtii ensin",
  "WHAT YOU CARRIED": "MITÄ KANNOIT",
  "A seagull lands on your parcel and looks at you like you owe it money.": "Lokki laskeutuu pakettisi päälle ja katsoo sinua kuin olisit sille velkaa.",
  "Shoo it": "Hätistä se",
  "It leaves. It will remember this.": "Se lähtee. Se muistaa tämän.",
  "Let it pose for a photo": "Anna sen poseerata kuvaan",
  "A tourist pays €10 for the photo. The gull takes a cut.": "Turisti maksaa kuvasta 10 €. Lokki ottaa siivunsa.",
  "Nobody wants the photo. The gull keeps posing anyway.": "Kukaan ei halua kuvaa. Lokki poseeraa silti.",
  "An old lady wants to cross Mannerheimintie. The lights are short, and so is she.": "Vanha rouva haluaa Mannerheimintien yli. Valot ovat lyhyet, ja niin on rouvakin.",
  "She gives you a pulla. Morale is a multiplier.": "Hän antaa sinulle pullan. Mieliala on kerroin.",
  "Walk on": "Jatka matkaa",
  "Someone else helps her. You feel it for the rest of the shift.": "Joku muu auttaa häntä. Tunnet sen koko loppuvuoron.",
  "A tourist is looking for the Moomin shop. Their paper map is of Stockholm.": "Turisti etsii Muumikauppaa. Hänen paperikarttansa on Tukholmasta.",
  "Show them the way": "Näytä tie",
  "They tip you five euros, in kronor. It counts.": "Hän antaa viiden euron tipin kruunuina. Se lasketaan.",
  "Point vaguely east": "Osoita epämääräisesti itään",
  "They thank you warmly and set off west.": "Hän kiittää lämpimästi ja lähtee länteen.",
  "A men's choir gets on and starts Finlandia. Quietly. Then not quietly.": "Mieskuoro nousee kyytiin ja aloittaa Finlandian. Hiljaa. Sitten ei hiljaa.",
  "Stand and listen": "Seiso ja kuuntele",
  "Goosebumps. Worth every second.": "Kylmiä väreitä. Joka sekunnin arvoista.",
  "Change carriages": "Vaihda vaunua",
  "The next carriage is also singing.": "Seuraavassakin vaunussa lauletaan.",
  "A man gets on with a whole spruce. It takes three seats and most of yours.": "Mies nousee kyytiin kokonaisen kuusen kanssa. Se vie kolme paikkaa ja suurimman osan sinun paikastasi.",
  "Hold the top for him": "Pidä latvasta kiinni",
  "He thanks you with a ten and a very firm handshake.": "Hän kiittää kympillä ja hyvin lujalla kädenpuristuksella.",
  "Needles in the parcel. Festive, though.": "Neulasia paketissa. Juhlavaa kuitenkin.",
  "Stand by the door": "Seiso oven vieressä",
  "You and the spruce make eye contact all the way.": "Sinä ja kuusi katsotte toisianne silmiin koko matkan.",
  "The R-kioski sells you a scratch card with your coffee.": "R-kioski myy sinulle raaputusarvan kahvin kanssa.",
  "Scratch it": "Raaputa",
  "Fifty euros! The cashier claps, once.": "Viisikymmentä euroa! Myyjä taputtaa kerran.",
  "You win a free coffee. You are holding a coffee.": "Voitat ilmaisen kahvin. Pidät kädessäsi kahvia.",
  "Just the coffee": "Pelkkä kahvi",
  "Good coffee. Faster legs.": "Hyvää kahvia. Nopeammat jalat.",
  "Someone in a towel invites you into the public sauna. It is quarter to eight in the morning.": "Pyyhkeeseen kääriytynyt kutsuu sinut yleiseen saunaan. Kello on varttia vaille kahdeksan aamulla.",
  "Decline politely": "Kieltäydy kohteliaasti",
  "He respects it, and stays steaming in the doorway.": "Hän kunnioittaa sitä ja jää höyryämään ovelle.",
  "Five minutes, then": "No, viisi minuuttia",
  "You come out a new person. A faster person.": "Tulet ulos uutena ihmisenä. Nopeampana ihmisenä.",
  "You come out the same person, damp. So is the parcel.": "Tulet ulos samana ihmisenä, kosteana. Samoin paketti.",
  "Two people at the window are having the quietest argument you have ever seen.": "Kaksi ihmistä ikkunan vieressä riitelee hiljaisimmin, mitä olet koskaan nähnyt.",
  "Look out of the window": "Katso ulos ikkunasta",
  "Very Finnish of you.": "Hyvin suomalaista.",
  "Offer them a pulla each": "Tarjoa kummallekin pulla",
  "They make up. They each nod at you. Twice.": "He sopivat. Kumpikin nyökkää sinulle. Kahdesti.",
  "Now three people are not talking.": "Nyt kolme ihmistä on puhumatta.",
  "Someone asks you for directions in Swedish. You know three words of Swedish.": "Joku kysyy tietä ruotsiksi. Osaat kolme sanaa ruotsia.",
  "Smile and point at the map": "Hymyile ja osoita karttaa",
  "The universal language. It works.": "Universaali kieli. Toimii.",
  "Use all three words": "Käytä kaikki kolme sanaa",
  "\"Tack, tack!\" They tip you. Now you know four words.": "\"Tack, tack!\" Saat tipin. Nyt osaat neljä sanaa.",
  "You have sent them to Turku. You go after them to apologise.": "Lähetit hänet Turkuun. Juokset perään pyytämään anteeksi.",
  "Students in overalls are carrying a sofa down Aleksanterinkatu. They need one more pair of hands.": "Haalaripukuiset opiskelijat kantavat sohvaa pitkin Aleksanterinkatua. He tarvitsevat yhdet kädet lisää.",
  "Lift": "Nosta",
  "They pay you in sima and fifteen euros.": "He maksavat simalla ja viidellätoista eurolla.",
  "The sofa wins. The sofa always wins.": "Sohva voittaa. Sohva voittaa aina.",
  "Wish them luck": "Toivota onnea",
  "They sing you a song about the sofa.": "He laulavat sinulle laulun sohvasta.",
  "A busker at the station starts the one song you actually like.": "Asemalla katusoittaja aloittaa sen yhden laulun, josta oikeasti pidät.",
  "You hum it for the rest of the shift.": "Hyräilet sitä koko loppuvuoron.",
  "Drop a coin and go": "Pudota kolikko ja jatka",
  "Two euros. Cheaper than therapy.": "Kaksi euroa. Halvempaa kuin terapia.",
  "Ticket inspection. Your phone is on 2%.": "Lipuntarkastus. Puhelimessasi on 2 % akkua.",
  "Wave the documents": "Heiluta asiakirjoja",
  "The documents look terribly official. You are waved through.": "Asiakirjat näyttävät hirvittävän virallisilta. Sinut viitataan läpi.",
  "Show the app": "Näytä sovellus",
  "It opens. Barely. Waved on.": "Se aukeaa. Juuri ja juuri. Saat jatkaa.",
  "The phone dies. An €80 fine. The inspector is sorry. Not very.": "Puhelin sammuu. 80 euron sakko. Tarkastajaa harmittaa. Ei kovin paljon.",
  "Get off before they reach you": "Jää pois ennen kuin he ehtivät luoksesi",
  "You walk the last stop with great dignity.": "Kävelet viimeisen välin suurella arvokkuudella.",
  "A dog in a tiny yellow raincoat is walking itself to work.": "Koira pienessä keltaisessa sadetakissa kävelee itse töihin.",
  "Walk it home": "Saata se kotiin",
  "Its owner pays a reward, and a sticker.": "Omistaja maksaa löytöpalkkion ja antaa tarran.",
  "Nod at the dog": "Nyökkää koiralle",
  "The dog nods back. Professional respect.": "Koira nyökkää takaisin. Ammatillista kunnioitusta.",
  "Eleven people under one shelter. The rain is horizontal. Welcome to the coast.": "Yksitoista ihmistä yhden katoksen alla. Sade tulee vaakatasossa. Tervetuloa rannikolle.",
  "Share your umbrella": "Jaa sateenvarjosi",
  "You make a friend. The friend has a better umbrella.": "Saat ystävän. Ystävällä on parempi sateenvarjo.",
  "Squeeze in with the eleven": "Ahtaudu niiden yhdentoista joukkoon",
  "Warm, at least.": "Lämmintä sentään.",
  "A man climbs out of a hole in the ice, steaming, and asks you the time.": "Mies nousee avannosta höyryten ja kysyy, paljonko kello on.",
  "Tell him": "Kerro",
  "He thanks you and walks home in a towel. Respect.": "Hän kiittää ja kävelee kotiin pyyhkeessä. Kunnioitusta.",
  "Ask if he's cold": "Kysy, onko hänellä kylmä",
  "He looks at you as if you had asked whether water is wet.": "Hän katsoo sinua kuin olisit kysynyt, onko vesi märkää.",
  "Black ice at the Stockmann corner. A pensioner is crossing it like it is nothing.": "Mustaa jäätä Stockmannin kulmalla. Eläkeläinen ylittää sen kuin ei mitään.",
  "Copy her steps exactly": "Matki hänen askeleitaan tarkasti",
  "The penguin walk. It works. She nods at your form.": "Pingviinikävely. Toimii. Hän nyökkää tyylillesi.",
  "Walk normally": "Kävele normaalisti",
  "Fine. You were fine all along.": "Hyvin meni. Koko ajan meni hyvin.",
  "You slip. The pensioner lifts you up with one hand and keeps walking.": "Liukastut. Eläkeläinen nostaa sinut yhdellä kädellä ja jatkaa matkaa.",
  "A student in a white cap offers €40 for \"whatever is in the box\". It is for vappu.": "Valkolakkinen opiskelija tarjoaa 40 € siitä, \"mitä ikinä laatikossa onkaan\". Se on vappua varten.",
  "Sell it": "Myy se",
  "Not for sale": "Ei myytävänä",
  "He salutes and goes to ask the seagulls.": "Hän tekee kunniaa ja menee kysymään lokeilta.",
  "A tourist asks if your parcel is a Moomin mug. She is holding a lot of cash.": "Turisti kysyy, onko pakettisi muumimuki. Hänellä on kädessään paljon käteistä.",
  "Sell it to her": "Myy se hänelle",
  "It's not a mug": "Se ei ole muki",
  "She looks heartbroken, then buys an actual mug.": "Hän näyttää murtuneelta ja ostaa sitten oikean mukin.",
  "A dentist in a hurry asks if that is the crowns. \"It is the crowns,\" she decides, and offers €70.": "Kiireinen hammaslääkäri kysyy, ovatko nuo kruunut. \"Ne ovat kruunut\", hän päättää ja tarjoaa 70 €.",
  "It is not the crowns": "Ne eivät ole kruunut",
  "She runs off to find the crowns.": "Hän juoksee etsimään kruunuja.",
  "The other courier offers €120 cash for your parcel. \"Easier than delivering it,\" he grins.": "Kilpaileva lähetti tarjoaa paketistasi 120 € käteisellä. \"Helpompaa kuin toimittaa\", hän virnistää.",
  "He shrugs. He thinks he will beat you anyway.": "Hän kohauttaa olkiaan. Hän luulee voittavansa sinut kuitenkin.",
  "A tram is pulling in across the road. The lights are red. The lights are always red.": "Ratikka kaartaa pysäkille tien toisella puolella. Valot ovat punaiset. Valot ovat aina punaiset.",
  "Run for it": "Juokse",
  "Made it. The driver waited a second longer. Respect.": "Ehdit. Kuljettaja odotti sekunnin pidempään. Kunnioitusta.",
  "The doors close on your nose. Politely.": "Ovet sulkeutuvat nenäsi edestä. Kohteliaasti.",
  "Wait for the green": "Odota vihreää",
  "The green man arrives. So does the next tram.": "Vihreä ukko tulee. Niin tulee seuraava ratikkakin.",
  "There is a gap in the fence by the rail yard. Everyone uses it. Nobody admits it.": "Ratapihan aidassa on aukko. Kaikki käyttävät sitä. Kukaan ei myönnä sitä.",
  "Through the gap": "Aukosta läpi",
  "Two minutes saved. The client will notice.": "Kaksi minuuttia säästetty. Asiakas huomaa.",
  "A man in hi-vis has been waiting all morning for you.": "Huomioliivimies on odottanut sinua koko aamun.",
  "The long way round": "Pitkä kierros",
  "Long, legal and very scenic.": "Pitkä, laillinen ja hyvin maisemallinen.",
  "Rush hour. You are holding the parcel above your head like a trophy.": "Ruuhka-aika. Pidät pakettia pääsi yllä kuin pokaalia.",
  "Hold on": "Pidä kiinni",
  "It survives. You lift it at the stop like you won something.": "Se selviää. Nostat sen pysäkillä kuin olisit voittanut jotain.",
  "It slips. Someone catches it. Someone else steps on it.": "Se lipsahtaa. Joku nappaa sen. Joku muu astuu sen päälle.",
  "Get off and walk the last bit": "Jää pois ja kävele loppumatka",
  "Fresh air. Arms finally down.": "Raitista ilmaa. Kädet vihdoin alas.",
  "The street is dug up. It has been dug up since 2019.": "Katu on kaivettu auki. Se on ollut auki vuodesta 2019.",
  "Climb the barrier": "Kiipeä aidan yli",
  "Over. Nobody saw.": "Yli. Kukaan ei nähnyt.",
  "The foreman saw. A €40 fine and a talk about safety, in that order.": "Työnjohtaja näki. 40 euron sakko ja puhe turvallisuudesta, tässä järjestyksessä.",
  "Go round": "Kierrä",
  "Round it is. You count four more dug-up streets.": "Kierretään. Lasket neljä muuta auki kaivettua katua.",
  "The tram is full of puffy coats. One more puffy coat is you.": "Ratikka on täynnä toppatakkeja. Yksi toppatakki lisää olet sinä.",
  "Squeeze in": "Ahtaudu sisään",
  "You fit. Mostly.": "Mahdut. Enimmäkseen.",
  "The parcel is now a slightly different shape.": "Paketti on nyt vähän erimuotoinen.",
  "The next one is also full of puffy coats, but fewer.": "Seuraavakin on täynnä toppatakkeja, mutta vähemmän.",
  "Rain finds the gap in your bag. The paper is getting ideas.": "Sade löytää raon laukustasi. Paperi saa ajatuksia.",
  "Dry it under the hand dryer": "Kuivaa se käsienkuivaajalla",
  "Warm, dry, and smelling of hand soap.": "Lämmin, kuiva ja käsisaippuan tuoksuinen.",
  "Keep going": "Jatka eteenpäin",
  "It holds. Good bag.": "Kestää. Hyvä laukku.",
  "A tram with no number pulls in. The windows are warm. The driver doesn't look up.": "Pysäkille tulee ratikka ilman numeroa. Ikkunoista hehkuu lämpö. Kuljettaja ei nosta katsettaan.",
  "Get on": "Nouse kyytiin",
  "It takes you exactly where you were going. It was never on any timetable.": "Se vie sinut juuri sinne, minne olit menossa. Sitä ei ollut missään aikataulussa.",
  "It goes to the depot. The depot is closed. You walk back.": "Se ajaa varikolle. Varikko on kiinni. Kävelet takaisin.",
  "Wait for a real one": "Odota oikeaa",
  "When you look again, it is gone.": "Kun katsot uudelleen, se on poissa.",
  "Someone at the back of the empty car is humming your ringtone.": "Joku tyhjän vaunun perällä hyräilee soittoääntäsi.",
  "Move to the front": "Siirry eteen",
  "The humming follows. Slightly.": "Hyräily seuraa. Hieman.",
  "Ask how they know it": "Kysy, mistä hän sen tuntee",
  "They built the app. They are sorry. They tip.": "Hän teki sovelluksen. Hän on pahoillaan. Hän antaa tippiä.",
  "They stop humming. That is worse.": "Hän lakkaa hyräilemästä. Se on pahempaa.",
  "Fog off the sea. You can hear the harbour cranes but not see them.": "Sumua mereltä. Sataman nosturit kuulee, mutta niitä ei näe.",
  "Follow the tram wire": "Seuraa ratikan ajolankaa",
  "The wire knows the way. It always has.": "Ajolanka tietää tien. Aina on tiennyt.",
  "Cut across the quay": "Oikaise laiturin poikki",
  "Out of the fog, right on time.": "Ulos sumusta, juuri ajallaan.",
  "You find the sea. You did not want the sea.": "Löydät meren. Et halunnut merta.",
  "The parcel moved. Just slightly. Just once.": "Paketti liikahti. Vain vähän. Vain kerran.",
  "Hold it tighter": "Pidä tiukemmin",
  "It settles. Good. Good.": "Se rauhoittuu. Hyvä. Hyvä.",
  "Open it a crack": "Raota sitä",
  "A woman in a long coat knows your name. She offers €200 for the parcel.": "Pitkätakkinen nainen tietää nimesi. Hän tarjoaa paketista 200 €.",
  "Keep it": "Pidä se",
  "She smiles as if she knew you would.": "Hän hymyilee kuin olisi tiennyt sen.",
  "The last metro is leaving. The doors are closing slowly. Very slowly.": "Viimeinen metro lähtee. Ovet sulkeutuvat hitaasti. Hyvin hitaasti.",
  "Dive in": "Sukella sisään",
  "In. The doors close on your bag strap and let go, kindly.": "Sisällä. Ovet nappaavat laukun hihnasta ja päästävät irti, ystävällisesti.",
  "The doors win. The platform is very quiet now.": "Ovet voittavat. Laituri on nyt hyvin hiljainen.",
  "Let it go": "Anna mennä",
  "A night bus. It smells of kebab and courage.": "Yöbussi. Se tuoksuu kebabilta ja rohkeudelta.",
  "A karaoke bar door opens. Someone is singing Eppu Normaali directly at you.": "Karaokebaarin ovi aukeaa. Joku laulaa Eppu Normaalia suoraan sinulle.",
  "Sing the chorus": "Laula kertosäe",
  "Applause. A tip jar. Your tip jar.": "Aplodit. Tippipurkki. Sinun tippipurkkisi.",
  "Keep walking": "Jatka kävelyä",
  "The chorus follows you for a whole block.": "Kertosäe seuraa sinua kokonaisen korttelin.",
  "The kebab place is open. It is always open.": "Kebabpaikka on auki. Se on aina auki.",
  "One kebab": "Yksi kebab",
  "Courage restored.": "Rohkeus palautettu.",
  "Not tonight": "Ei tänään",
  "The kebab place will wait. It always does.": "Kebabpaikka odottaa. Aina odottaa.",
  "A reindeer is standing in the middle of Mannerheimintie. Nobody else seems to see it.": "Poro seisoo keskellä Mannerheimintietä. Kukaan muu ei näytä näkevän sitä.",
  "Walk around it": "Kierrä se",
  "It watches you go.": "Se katsoo, kun menet.",
  "Ask it the way": "Kysy siltä tietä",
  "It nods towards a shortcut. It was right.": "Se nyökkää oikotien suuntaan. Se oli oikeassa.",
  "It wanders off. You follow it. Why did you follow it?": "Se vaeltaa pois. Seuraat sitä. Miksi seurasit sitä?",
  "The lights flicker. Every passenger is suddenly asleep, except one, who is looking at your parcel.": "Valot välkkyvät. Kaikki matkustajat nukkuvat yhtäkkiä, paitsi yksi, joka katsoo pakettiasi.",
  "Look back": "Katso takaisin",
  "They look away first. You win.": "Hän katsoo ensin pois. Voitit.",
  "You look away first. Somehow the parcel is lighter.": "Sinä katsot ensin pois. Jotenkin paketti on kevyempi.",
  "The next carriage is awake. Mostly.": "Seuraava vaunu on hereillä. Enimmäkseen.",
  "Not a single slip. You are basically a local.": "Ei yhtään liukastumista. Olet käytännössä paikallinen.",
  "You slip. A pensioner lifts you up with one hand and keeps walking.": "Liukastut. Eläkeläinen nostaa sinut yhdellä kädellä ja jatkaa matkaa.",
  "You slip. Three strangers catch you without a word, then pretend it never happened.": "Liukastut. Kolme tuntematonta ottaa sinut kiinni sanaakaan sanomatta ja teeskentelee, ettei mitään tapahtunut.",
  "You slip, spin, and land standing. Nobody saw. Everybody saw.": "Liukastut, pyörähdät ja laskeudut seisaalleen. Kukaan ei nähnyt. Kaikki näkivät.",
  "You slip into a snowdrift. A child asks if you are a snowman.": "Liukastut kinokseen. Lapsi kysyy, oletko lumiukko.",
  "The bag holds. The paper stays paper.": "Laukku kestää. Paperi pysyy paperina.",
  "Rain gets into the bag. The paper is now papier-mâché.": "Sade pääsee laukkuun. Paperi on nyt paperimassaa.",
  "A bus drives through a puddle at you. Personally.": "Bussi ajaa lätäkön läpi suoraan sinua kohti. Henkilökohtaisesti.",
  "The rain wins this round. The label is running.": "Sade voittaa tämän erän. Osoitetarra valuu.",
  "a contract for a sauna, signed in pencil": "saunan kauppakirja lyijykynällä allekirjoitettuna",
  "three copies of the same apology": "kolme kopiota samasta anteeksipyynnöstä",
  "a love letter, laminated": "laminoitu rakkauskirje",
  "a building permit, eleven years late": "rakennuslupa, yksitoista vuotta myöhässä",
  "the minutes of a meeting about meetings": "pöytäkirja kokouksesta, jossa käsiteltiin kokouksia",
  "salmon soup for one very specific grandmother": "lohikeittoa yhdelle hyvin tietylle mummolle",
  "karjalanpiirakka, still warm": "karjalanpiirakka, vielä lämmin",
  "a pizza with pineapple and reindeer": "pizza ananaksella ja porolla",
  "a single meatball, gift-wrapped": "yksi lihapulla lahjapaketissa",
  "one sauna-stove knob": "yksi kiukaan nuppi",
  "a bolt the size of your fist": "nyrkin kokoinen pultti",
  "a spare piece of a tram": "ratikan varaosa",
  "forty identical keys to nothing": "neljäkymmentä samanlaista avainta ei mihinkään",
  "a Moomin mug, first edition": "muumimuki, ensipainos",
  "a glass bird from Nuutajärvi": "Nuutajärven lasilintu",
  "someone's grandmother's vase, again": "jonkun mummon maljakko, taas",
  "a snow globe of a snow globe": "lumisadepallo, jonka sisällä on lumisadepallo",
  "a karaoke machine": "karaokekone",
  "an espresso machine for a ferry": "espressokone lautalle",
  "a set of tuning forks": "sarja äänirautoja",
  "a very small sauna": "hyvin pieni sauna",
  "a USB stick labelled DO NOT": "muistitikku, jossa lukee ÄLÄ",
  "two tickets for tonight": "kaksi lippua tälle illalle",
  "a passport that is not yours": "passi, joka ei ole sinun",
  "a watch that runs backwards": "kello, joka käy takaperin",
  "a whole salmon, looking at you": "kokonainen lohi, joka katsoo sinua",
  "forty grams of saffron": "neljäkymmentä grammaa sahramia",
  "a bucket of lingonberries": "ämpärillinen puolukoita",
  "new potatoes, very new": "uusia perunoita, hyvin uusia",
  "a reindeer pelt": "poronnahka",
  "a hat made of felt and regret": "hattu huovasta ja katumuksesta",
  "a sack of rye flour": "säkki ruisjauhoja",
  "a hand-knitted tram cosy": "käsin neulottu ratikkapipo",
  // v3.6 — the daily and the week on the journey (ACT1.md §12)
  "This finish is the day's result.": "Tämä tulos jää päivän tulokseksi.",
  "COPY THE RESULT": "KOPIOI TULOS", "COPIED": "KOPIOITU", "SELECT AND COPY": "VALITSE JA KOPIOI",
  "PLAY IT AGAIN · PRACTICE": "PELAA UUDESTAAN · HARJOITUS",
  "A new daily tomorrow.": "Huomenna uusi päivän vuoro.",
  "A new errand tomorrow.": "Huomenna uusi päivän asia.",
  "COPY THE LOG": "KOPIOI LOKI", "Kept on this device only. Paste it to the developer to tune the game.": "Säilytetään vain tällä laitteella. Liitä se kehittäjälle pelin hiomiseksi.",
  "Today's result already stands. This one was practice.": "Tämän päivän tulos on jo voimassa. Tämä oli harjoitus.",
  "the same errand for everyone": "sama asia kaikille", "DONE": "TEHTY",
  "TODAY'S STANDS": "TÄMÄN PÄIVÄN TULOS",
  "Play it again for practice; it will not count.": "Pelaa uudestaan harjoitukseksi; se ei lasketa.",
  "THE WEEK": "VIIKKO",
  "the same shift for everyone": "sama vuoro kaikille", "over": "ohi",
  "Friday night. The week is done.": "Perjantai-ilta. Viikko on ohi.",
  // v3.5 — the rival, the regulars and the sealed parcel (ACT1.md §11)
  "A sealed parcel. No address, only a sticker.": "Sinetöity paketti. Ei osoitetta, vain tarra.",
  "The label says: you'll know the stop.": "Tarrassa lukee: tiedät kyllä pysäkin.",
  "You watch every stop go by. One of them will look right.": "Katsot jokaisen pysäkin ohi. Yksi niistä näyttää oikealta.",
  "Ask at the kiosk": "Kysy kioskilta",
  "Race her": "Kisaa hänen kanssaan",
  "Let her have it": "Anna hänen ottaa se",
  "You beat the other courier. ×1.3": "Ehdit ennen toista lähettiä. ×1.3",
  "She got there first. ×0.6": "Hän ehti ensin. ×0.6",
  // v3.4 — the story arcs (ACT1.md §10)
  "The lady from Mannerheimintie is on this tram. She has saved you the seat by the door.": "Mannerheimintien rouva on samassa ratikassa. Hän on pitänyt sinulle paikan oven vieressä.",
  "Sit with her": "Istu hänen viereensä",
  "She knows the person you are delivering to. \"Tell her Aino says hello.\"": "Hän tuntee vastaanottajan. \"Sano hänelle, että Aino lähettää terveisiä.\"",
  "Wave from the door": "Vilkuta ovelta",
  "She waves back the whole way, with the pulla bag.": "Hän vilkuttaa takaisin koko matkan pullapussin kanssa.",
  "The spruce man is back, without the spruce. He insists on carrying your parcel.": "Kuusimies on taas täällä, ilman kuusta. Hän vaatii saada kantaa pakettisi.",
  "Let him": "Anna hänen kantaa",
  "He carries it like a newborn. The parcel has never been safer.": "Hän kantaa sitä kuin vastasyntynyttä. Paketti ei ole koskaan ollut turvallisemmassa.",
  "He takes the scenic route. The parcel enjoys it.": "Hän valitsee maisemareitin. Paketti nauttii.",
  "I've got it": "Pärjään kyllä",
  "He salutes, and goes to buy another spruce.": "Hän tekee kunniaa ja lähtee ostamaan uuden kuusen.",
  "The same seagull. It has brought a friend. They both look at the parcel.": "Sama lokki. Se on tuonut kaverin. Molemmat katsovat pakettia.",
  "Run": "Juokse",
  "You run. They walk. They are somehow faster.": "Sinä juokset. Ne kävelevät. Ne ovat jotenkin nopeampia.",
  "Stand your ground": "Pidä pintasi",
  "They leave. Respect has been earned.": "Ne lähtevät. Kunnioitus on ansaittu.",
  "One of them takes your pulla. The other takes notes.": "Toinen vie pullasi. Toinen tekee muistiinpanoja.",
  // the missions, as their title tells them (v3.31)
  "Flowers to the Opera, a reply across town, and a cake for the station. She will remember who helped.": "Kukkia Oopperalle, vastaus kaupungin toiselle laidalle ja kakku asemalle. Hän muistaa kyllä, kuka auttoi.",
  "Programmes to Katajanokka, post for the ferries, and something on a bench that is not yours.": "Käsiohjelmia Katajanokalle, postia laivoille ja penkillä jotain, mikä ei ole sinun.",
  "Tools for the towers, a parcel for the gallery, and the market before it shuts.": "Työkaluja tornitaloille, paketti galleriaan ja tori ennen kuin se sulkeutuu.",
  "The ferries' post, a crate along the shore, and a delivery to the canal.": "Laivojen posti, laatikko rantaa pitkin ja toimitus kanavalle.",
  "The other courier wants the first one. The second has no address, only a sticker. The third is yours to pick.": "Toinen lähetti haluaa ensimmäisen. Toisessa ei ole osoitetta, vain tarra. Kolmannen saat valita itse.",
  "Kebabs for Kallio, a contract before midnight, and something that hums. Half the trams, and one with no number.": "Kebabia Kallioon, sopimus ennen keskiyötä ja jotain, mikä hyrisee. Puolet ratikoista, ja yksi ilman numeroa.",
  "Full bag today. Don't shake the blue one.": "Laukku on tänään täynnä. Älä ravista sinistä.",
  "Noted": "Selvä",
  "The chat closes before you can ask which one is blue.": "Keskustelu sulkeutuu ennen kuin ehdit kysyä, mikä niistä on sininen.",
  "What's in it?": "Mitä siinä on?",
  "\"Not relevant.\" The chat closes.": "\"Ei oleellista.\" Keskustelu sulkeutuu.",
  "Letters today. Same sender as Tuesday.": "Tänään kirjeitä. Sama lähettäjä kuin tiistaina.",
  "Deliver them": "Vie ne perille",
  "The app sends a thumbs up. It never does that.": "Sovellus lähettää peukun. Se ei tee niin koskaan.",
  "Read the return address": "Lue lähettäjän osoite",
  "Aino, in Kallio. The same hand every week.": "Aino, Kalliossa. Sama käsiala joka viikko.",
  "Just one today, by hand. She asked for you.": "Tänään vain yksi, käsin. Hän pyysi sinua.",
  "Aino was expecting you. There is coffee.": "Aino odotti sinua. Kahvi on keitetty.",
  "Send the other courier": "Lähetä se toinen lähetti",
  "The app types for a long time. \"She will be disappointed.\"": "Sovellus kirjoittaa pitkään. \"Hän pettyy.\"",
  "Full bag today. And one for the east, if you ever find it.": "Laukku on tänään täynnä. Ja yksi itään, jos joskus löydät sen.",
  "It is typing. It stops. It is typing. It stops.": "Se kirjoittaa. Se lopettaa. Se kirjoittaa. Se lopettaa.",
  "East of where?": "Minkä itäpuolelle?",
  "\"No line goes there.\" The chat closes.": "\"Sinne ei mene mikään linja.\" Keskustelu sulkeutuu.",
  "A tram ticket from 1987 on the seat. Still warm.": "Penkillä on ratikkalippu vuodelta 1987. Vielä lämmin.",
  "It is stamped for a line that does not run any more.": "Se on leimattu linjalle, jota ei enää ajeta.",
  "When you look back, the seat is empty.": "Kun katsot taaksesi, penkki on tyhjä.",
  "Tickets, please. That one is from 1987. Where did you get it?": "Liput, kiitos. Tuo on vuodelta 1987. Mistä sait sen?",
  "The tram with no number": "Ratikka ilman numeroa",
  "He punches it anyway. \"Long time no see.\"": "Hän leimaa sen silti. \"Pitkästä aikaa.\"",
  "He keeps it, for the museum, and walks you off at the next stop.": "Hän pitää sen museota varten ja saattaa sinut ulos seuraavalla pysäkillä.",
  "Lost and found": "Löytötavaroista",
  "He nods like he has heard that before.": "Hän nyökkää kuin olisi kuullut sen ennenkin.",
}));

// Lines that carry names and numbers. Each is [regexp, replacement] and is
// tried on one " · " segment at a time.
// (v3.22) the cards made from modules (modules.js) carry their own Finnish: every
// button and what it says goes in the table, and a card's line — somebody,
// what they want, the day around it — is found part by part (moduleLine)
for (const w of Object.values(WANT)) for (const o of [...w.opts, ...w.thirds]) {
  FI.set(o.label, o.fi); if (o.say) FI.set(o.say, o.sayFi);
  if (o.risk) { FI.set(o.risk.win.say, o.risk.winFi); FI.set(o.risk.lose.say, o.risk.loseFi); } }
const WANTS = Object.values(WANT), WHOS = new Map(Object.values(WHO).map(x => [x.en, x.fi])), TWISTS = new Map(Object.values(TWIST).map(x => [x.en, x.fi]));
export function moduleLine(s) {
  for (const w of WANTS) { if (s.endsWith(` ${w.en}`)) { const who = WHOS.get(s.slice(0, -w.en.length - 1)); if (who != null) return `${who} ${w.fi}`; }   // v4.1: the day around it is left out where there is no room
    const i = s.indexOf(` ${w.en} `); if (i < 0) continue;
    const who = WHOS.get(s.slice(0, i)), tw = TWISTS.get(s.slice(i + w.en.length + 2)); if (who != null && tw != null) return `${who} ${w.fi} ${tw}`; }
  return null;
}
const NUM = { Three: 'Kolme', Four: 'Neljä', Five: 'Viisi' }, MISS = { Two: 'Kaksi', Three: 'Kolme' };
const PATTERNS = [
  [/^(Three|Four|Five) boxes before (\d\d):(\d\d)\. (Two|Three) (strikes|late drops) and it is over\.$/, (m, n, h, mm, k, w) => `${NUM[n]} laatikkoa ennen kello ${Number(h)}.${mm}. ${MISS[k]} ${w === 'strikes' ? 'virhettä' : 'myöhästymistä'}, ja se on siinä.`],
  [/^(Three|Four|Five) boxes before (\d\d):(\d\d)\. (Two|Three) (strikes|late drops) and it is over\. Each box has less time than the last\.$/, (m, n, h, mm, k, w) => `${NUM[n]} laatikkoa ennen kello ${Number(h)}.${mm}. ${MISS[k]} ${w === 'strikes' ? 'virhettä' : 'myöhästymistä'}, ja se on siinä. Joka laatikossa on vähemmän aikaa kuin edellisessä.`],
  [/^(Three|Four|Five) boxes before (\d\d):(\d\d)\.$/, (m, n, h, mm) => `${NUM[n]} laatikkoa ennen kello ${Number(h)}.${mm}.`],
  [/^(\d+) boxes: (★+)$/, (m, n, st) => `${n} laatikkoa: ${st}`],
  [/^Boxes keep coming until (\d\d):(\d\d)\. (Two|Three) late ones and it is over\. Stars at (\d+), (\d+), (\d+) boxes\.$/, (m, h, mm, k, a, b, c) => `Laatikoita tulee kello ${Number(h)}.${mm} asti. ${MISS[k]} myöhästymistä, ja se on siinä. Tähdet: ${a}, ${b} ja ${c} laatikkoa.`],
  // v4.1: one line, one number
  [/^(Three|Four|Five) deliveries before (\d\d):(\d\d)\. (Two|Three) (strikes|late drops) and it is over\.$/, (m, n, h, mm, k, w) => `${NUM[n]} toimitusta ennen kello ${Number(h)}.${mm}. ${MISS[k]} ${w === 'strikes' ? 'virhettä' : 'myöhästymistä'}, ja se on siinä.`],
  [/^Jobs keep coming until (\d\d):(\d\d)\. (Two|Three) late drops and it is over\. Stars at (\d+), (\d+), (\d+) jobs\.$/, (m, h, mm, k, a, b, c) => `Keikkoja tulee kello ${Number(h)}.${mm} asti. ${MISS[k]} myöhästymistä, ja se on siinä. Tähdet: ${a}, ${b}, ${c} keikkaa.`],
  [/^(.+[.]) (Three|Four|Five) jobs\. Two late drops and it is lost\.$/, (m, a, n) => `${FI.get(a) || a} ${NUM[n]} keikkaa. Kaksi myöhästymistä, ja se on menetetty.`],
  [/^The same errand for everyone today\. (.+) Two late drops and it is lost\. Your first finish stands\.$/, (m, a) => `Sama asia kaikille tänään. ${FI.get(a) || a} Kaksi myöhästymistä, ja se on menetetty. Ensimmäinen tuloksesi jää voimaan.`],
  [/^(\d+)% of the pay$/, '$1 % palkasta'],
  // v4.0: the detours' buttons and chips
  [/^OPENED FOR GOOD: (.+)$/, (m, a) => `AVATTU PYSYVÄSTI: ${FI.get(a) ?? a}`], [/^PEOPLE MET (\d+)\/(\d+)$/, 'TAVATUT IHMISET $1/$2'], [/^Helsinki · shift (\d+)$/, 'Helsinki · vuoro $1'],
  [/^(two|three) strikes: the shift is lost$/, (m, k) => `${({ two: 'kaksi', three: 'kolme' })[k]} virhettä: vuoro on menetetty`],
  [/^(Three|Four|Five) deliveries before (\d\d):(\d\d)\. (Two|Three) strikes and the shift is lost; between jobs, pick a perk\.$/, (m, n, h, mm, k) => `${({ Three: 'Kolme', Four: 'Neljä', Five: 'Viisi' })[n]} toimitusta ennen kello ${Number(h)}.${mm}. ${({ Two: 'Kaksi', Three: 'Kolme' })[k]} virhettä ja vuoro on menetetty; keikkojen välissä valitse etu.`],
  [/^Go to (.+)$/, 'Mene: $1'], [/^(\d+) min to the drop$/, '$1 min perille'], [/^(\d+) min that way$/, '$1 min tätä kautta'], [/^(\d+) min on the clock$/, 'aikaa $1 min'], [/^(\d+) MIN ON THE CLOCK$/, 'AIKAA $1 MIN'],
  [/^no €(\d+)$/, 'ei €$1'], [/^or nothing$/, 'tai ei mitään'], [/^A regular tips €(\d+)$/, 'Vakioasiakas antaa $1 € tippiä'], [/^€(\d+) or nothing$/, '€$1 tai ei mitään'], [/^(\d+) min clock$/, 'aikaa $1 min'],
  [/^(.+): ([^.:]+)\. Then ([^.]+)\.$/, (m, a, b, c) => `${FI.get(a) ?? a}: ${b}. Sitten ${c}.`],
  // v3.6 — the daily and the week on the journey (ACT1.md §12)
  [/^The same shift for everyone today\. (Three|Four|Five) deliveries before (\d\d:\d\d)\. Your first finish stands\.$/, (m, n, t) => `Sama vuoro kaikille tänään. ${({ Three: 'Kolme', Four: 'Neljä', Five: 'Viisi' })[n]} toimitusta ennen kello ${t}. Ensimmäinen tuloksesi jää voimaan.`],
  [/^Today's result already stands: €(\d+)\. This one was practice\.$/, 'Tämän päivän tulos on jo voimassa: €$1. Tämä oli harjoitus.'],
  [/^(\d+) day streak$/, '$1 päivän putki'],
  [/^YOUR PLAY LOG · (\d+)$/, 'PELILOKISI · $1'],
  [/^TODAY'S ERRAND$/, 'PÄIVÄN ASIA'],
  [/^Errand (\d+)$/, 'Päivän asia $1'],
  [/^ERRAND (\d+) (DONE|LOST)$/, (m, n, w) => `PÄIVÄN ASIA ${n} ${w === 'DONE' ? 'HOIDETTU' : 'MENETETTY'}`],
  [/^The same errand for everyone today\. (.+) Two late drops and it is lost; every perk is in the pool\. Your first finish stands\.$/, (m, b) => `Sama asia kaikille tänään. ${FI.get(b) || b} Kaksi myöhästymistä ja se on menetetty; kaikki edut ovat tarjolla. Ensimmäinen tuloksesi jää voimaan.`],
  // a line with ' · ' is translated part by part: each part has its own
  [/^Daily (\d+)$/, 'Päivän vuoro $1'], [/^Week (\d+)$/, 'Viikko $1'],
  [/^DAILY (\d+) COMPLETE$/, 'PÄIVÄN VUORO $1 SUORITETTU'],
  [/^(Monday|Tuesday|Wednesday|Thursday|Friday) of five\. €(\d+) of the €(\d+) rent(, about €(\d+) a shift to go|, and the rent is covered)?\.$/, (m, d, a, b, rest, per) => `${DAYS_UP[d.toUpperCase()].trim().toLowerCase().replace(/^./, c => c.toUpperCase())}, viidestä. €${a} / €${b} vuokrasta${rest ? (per ? `, noin €${per} vuorolta loppuun` : ', ja vuokra on katettu') : ''}.`],
  [/^The rent is paid, with €(\d+) over\.$/, 'Vuokra on maksettu, ja €$1 jäi yli.'],
  [/^The week came up €(\d+) short of the rent\.$/, 'Viikosta puuttui vuokraan €$1.'],
  [/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY) (DONE|OVER)$/, (m, d, k) => `${DAYS_UP[d].trim()} ${k === 'DONE' ? 'VALMIS' : 'OHI'}`],
  [/^NEXT · (MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY)$/, (m, d) => `SEURAAVA · ${DAYS_UP[d].trim()}`],
  [/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY) is next\.$/, (m, d) => `Seuraavaksi ${DAYS_UP[d].trim().toLowerCase()}.`],
  [/^€(\d+) over$/, '€$1 yli'], [/^€(\d+) of €(\d+)$/, '€$1 / €$2'],
  // v3.5 — the rival, the regulars and the sealed parcel on the journey (ACT1.md §11)
  [/^(.+?\.) The other courier wants it too\.$/, (m, a) => `${tr(a)} Toinen lähetti haluaa sen myös.`],
  [/^(Documents|Hot food|Parts|Something fragile|Equipment|An express parcel|Fresh food|Market goods|A parcel) for (Riikka|Seppo|Mirja|Tuomas|Anneli|Kaarlo) at ([^.]+)\.$/, (m, a, b, c) => `${FI.get(a)} → ${b}, ${c}.`],
  [/^A sealed parcel\. Ride the (\S+)\.$/, 'Sinetöity paketti. Aja linjalla $1.'],
  [/^Ride the (\S+) and watch$/, 'Aja linjalla $1 ja katso'],
  [/^The kiosk knows\. It is (.+)\.$/, 'Kioski tietää. Se on $1.'],
  [/^(.+[.]) (Three|Four|Five) jobs\. Two late drops and the errand is lost; between jobs, pick a perk\.$/, (m, a, n) => `${FI.get(a) || a} ${{ Three: 'Kolme', Four: 'Neljä', Five: 'Viisi' }[n]} keikkaa. Kaksi myöhästynyttä toimitusta ja tehtävä on menetetty; keikkojen välissä valitse etu.`],
  [/^The same errand for everyone today\. (.+) Two late drops and it is lost; every perk is in the pool\. Your first finish stands\.$/, (m, a) => `Sama tehtävä kaikille tänään. ${FI.get(a) || a} Kaksi myöhästynyttä toimitusta ja se on menetetty; kaikki edut ovat mukana. Ensimmäinen suorituksesi jää voimaan.`],
  [/^beat (\d\d:\d\d)$/, 'ehdi ennen $1'], [/^beat her (\d+:\d\d)$/, 'ehdi ensin $1'], [/^FEES (×[\d.]+)$/, 'PALKKIOT $1'], [/^CLOCKS (×[\d.]+)$/, 'KELLOT $1'],
  [/^Aboard the (\S+), the label makes sense: (.+)\.$/, 'Linjalla $1 tarra alkaa tehdä järkeä: $2.'],
  [/^(Riikka|Seppo|Mirja|Tuomas|Anneli|Kaarlo) tips €(\d+)$/, '$1 antaa $2 € tippiä'],
  [/^SEALED · (\S+)$/, 'SINETÖITY · $1'],
  // v3.1: Act 1's stakes and the third star in euros
  [/^fees ×([\d.]+)$/, 'palkkiot ×$1'],
  [/^€(\d+) for the third star$/, '€$1 kolmanteen tähteen'],
  // v3.0: the journey's lines — a cargo for a place, a line or a walk to a place
  [/^(Documents|Hot food|Parts|Something fragile|Equipment|An express parcel|Fresh food|Market goods|A parcel) for (.+?)\.?$/, (m, a, b) => `${FI.get(a)} → ${b}.`],
  [/^Walk to (.+)$/, 'Kävele → $1'],
  [/^Taxi to (.+)$/, 'Taksi → $1'],
  [/^A cargo bike's lift to (.+)$/, 'Tavarapyöräkyyti → $1'],
  [/^clock ×([\d.]+)$/, 'aika ×$1'],
  [/^It rattles a name: (.+)\.$/, 'Se kolisee nimen: $1.'],
  [/^The coin says: (.+) for (.+)\.$/, (m, a, b) => `Kolikko sanoo: ${(FI.get(a[0].toUpperCase() + a.slice(1)) || a).toLowerCase()} → ${b}.`],
  [/^Metro to (.+)$/, 'Metro → $1'], [/^Tram (\S+) to (.+)$/, 'Ratikka $1 → $2'],
  [/^(\d{1,2}[A-Z]{0,2}|H\d*) to (.+)$/, '$1 → $2'],
  [/^The (\S+) is halted\.?$/, 'Linja $1 on pysäytetty.'],
  [/^A march on Mannerheimintie, by the Parliament House\. The (\S+) is halted\.$/, 'Mielenosoitus Mannerheimintiellä, eduskuntatalon kohdalla. Linja $1 on pysäytetty.'],
  [/^(\d+) min left$/, '$1 min jäljellä'], [/^(\d+) stops$/, '$1 pysäkkiä'], [/^€(\d+) and never late: ★★★$/, '$1 € ja aina ajoissa: ★★★'],
  [/^late by (\d+) min$/, 'myöhässä $1 min'],
  // the journey's clock, to the second, and where a route button leaves you
  [/^(\d+:\d\d) left$/, '$1 jäljellä'],
  [/^late by (\d+:\d\d)$/, 'myöhässä $1'],
  [/^about (\d+) min to the drop$/, 'noin $1 min perille'],
  [/^then (.+)$/, 'sitten $1'],
  [/^(Three|Four|Five) deliveries before (\d\d):(\d\d)\. (Two|Three) late drops and the shift is lost; between jobs, pick a perk\.$/, (m, n, h, mm, k) => `${({ Three: 'Kolme', Four: 'Neljä', Five: 'Viisi' })[n]} toimitusta ennen kello ${Number(h)}.${mm}. ${({ Two: 'Kaksi', Three: 'Kolme' })[k]} myöhästymistä ja vuoro on menetetty; keikkojen välissä valitse etu.`],
  [/^(Three|Four|Five) deliveries before (\d\d):(\d\d)\. Between jobs, pick a perk\.$/, (m, n, h, mm) => `${({ Three: 'Kolme', Four: 'Neljä', Five: 'Viisi' })[n]} toimitusta ennen kello ${Number(h)}.${mm}. Keikkojen välissä valitse etu.`],
  [/^(Three|Four|Five) deliveries before (\d\d):(\d\d)\.?$/, (m, n, h, mm) => `${({ Three: 'Kolme', Four: 'Neljä', Five: 'Viisi' })[n]} toimitusta ennen kello ${Number(h)}.${mm}.`],
  // v2.73: the ladder — a run's name inside a line is translated with it
  [/^(\d+) jobs$/, '$1 keikkaa'],
  [/^(DAY|AFTERNOON|EVENING|NIGHT) opens when (MORNING|DAY|AFTERNOON|EVENING) is done$/, (m, a, b) => `${FI.get(a)} aukeaa, kun ${FI.get(b)} on suoritettu`],
  [/^finish (MORNING|DAY|AFTERNOON|EVENING|NIGHT) to open$/, (m, a) => `aukeaa, kun ${FI.get(a)} on suoritettu`],
  // v3.14 — missions (missions.js): a locked one, its jobs, a strike, the draft
  [/^finish (AINO'S MORNING|LOST AND FOUND|EAST OF THE BRIDGE|THE HARBOUR ROUND|THE STICKER) to open$/, (m, a) => `aukeaa, kun ${FI.get(a)} on suoritettu`],
  [/^Moped rent −€(\d+)$/i, (m, n) => (m === m.toUpperCase() ? `MOPON VUOKRA −€${n}` : `Mopon vuokra −€${n}`)], [/^cold (\d) of (\d)$/, 'kylmyys $1/$2'],
  [/^The moped costs €(\d+)\. Six deliveries to earn it back\. Three late drops and it is over\.$/, 'Mopo maksaa €$1. Kuusi toimitusta, niin se on ansaittu takaisin. Kolme myöhästymistä, ja se on siinä.'],
  [/^Job (\d+) of (\d+) done\. Put something on\.$/, 'Keikka $1/$2 tehty. Pue jotain päälle.'], [/^(.+)\. On it goes\.$/, (m, a) => `${FI.get(a) || a}. Päälle vain.`], [/^the moped is paid · €(\d+) for the third star$/, 'mopo on maksettu · €$1 kolmanteen tähteen'], [/^wearing: (.+)$/, (m, a) => `päällä: ${a.split(' · ').map(x => FI.get(x) || x).join(' · ')}`],
  [/^deliver all (\d+) to complete HARD LIFE$/, 'toimita kaikki $1, niin KOVAA ELÄMÄÄ on suoritettu'],
  [/^Box (\d+) of (\d+) delivered\. Pick one for the rest of the errand\.$/, 'Laatikko $1/$2 perillä. Valitse yksi loppureissun ajaksi.'],
  [/^Box (\d+) of (\d+) delivered\. Pick one for the rest of the shift\.$/, 'Laatikko $1/$2 perillä. Valitse yksi loppuvuoron ajaksi.'],
  [/^(Documents|Hot food|Parts|Something fragile|Equipment|An express parcel|Fresh food|Market goods|A parcel) → (.+)$/, (m, a, b) => `${FI.get(a)} → ${b}`],
  [/^A plain envelope for (.+)\. Somebody is waiting\.$/, 'Tavallinen kirjekuori kohteeseen $1. Joku odottaa.'],
  [/^A box of parts for the market at (.+)\. No hurry\.$/, 'Laatikko osia torille, $1. Ei kiirettä.'],
  [/^Late kebabs for a flat in (.+)\. They are getting cold\.$/, 'Myöhäiset kebabit asuntoon, $1. Ne jäähtyvät.'],
  [/^A contract that must be signed before midnight, at (.+)\.$/, 'Sopimus, joka on allekirjoitettava ennen puoltayötä, $1.'],
  [/^(.+) The other courier wants it too\.$/, (m, a) => `${tr(a)} Toinen lähetti haluaa sen myös.`],
  [/^STRIKE (\d+) OF (\d+)$/, 'VIRHE $1/$2'],
  [/^rating ([\d.,]+)$/, 'arvosana $1'], [/^([\d.,]+) of 5 stars$/, '$1/5 tähteä'],
  [/^Her friend writes back\. A letter for (.+)\.$/, 'Ystävä vastaa. Kirje kohteeseen $1.'],
  [/^A spare part for the ferry at (.+)\.$/, 'Varaosa lautalle, $1.'],
  [/^A vase for the gallery at (.+)\. Mind the corners\.$/, 'Maljakko galleriaan, $1. Varo kulmia.'],
  [/^Back to (.+) before the market shuts\.$/, 'Takaisin kohteeseen $1 ennen kuin tori sulkeutuu.'],
  [/^A crate along the shore to (.+)\.$/, 'Laatikko rantaa pitkin kohteeseen $1.'],
  [/^(.+), for the rest of the errand\.$/, (m, a) => `${FI.get(a) || a}, loppureissun ajan.`],
  [/^(.+), for the rest of the shift\.$/, (m, a) => `${FI.get(a) || a}, loppuvuoron ajan.`],
  [/^STRIKE (\d+) OF (\d+) · THE (ERRAND|SHIFT) IS LOST$/, (m, a, b, w) => `VIRHE ${a}/${b} · ${w === 'SHIFT' ? 'VUORO' : 'REISSU'} ON MENETETTY`],
  [/^(two|three) late drops: the shift is lost$/, (m, k) => `${({ two: 'kaksi', three: 'kolme' })[k]} myöhästymistä: vuoro on menetetty`],
  [/^your build: (.+)$/, (m, a) => `kokoonpanosi: ${a.split(' · ').map(x => FI.get(x) || x).join(' · ')}`],
  [/^Mission · (.+) · (\d\d:\d\d)$/, (m, a, t) => `Tehtävä · ${FI.get(a) || a} · ${t}`],
  [/^(MORNING|DAY|AFTERNOON|EVENING|NIGHT) COMPLETE$/, (m, a) => `${FI.get(a)} SUORITETTU`],
  [/^(MORNING|DAY|AFTERNOON|EVENING|NIGHT|THE LONG SHIFT) IS OPEN$/, (m, a) => `${FI.get(a)} ON AUKI`],
  [/^Box (\d+) delivered\. Pick one for the rest of the shift\.$/, 'Laatikko $1 perillä. Valitse yksi loppuvuoron ajaksi.'],
  [/^Jobs keep coming until (\d\d):(\d\d), each clock a little shorter than the last\. (Two|Three) late drops and it is over; between jobs, pick a perk\. Stars at ([\d, ]+) jobs\.$/,
    (m, h, mm, k, st) => `Keikkoja tulee kello ${+h}.${mm} asti, jokainen kello hieman edellistä lyhyempi. ${({ Two: 'Kaksi', Three: 'Kolme' })[k]} myöhästymistä ja se on ohi; keikkojen välissä valitse etu. Tähdet ${st} keikasta.`],
  [/^(\d+) jobs$/, '$1 keikkaa'], [/^(\d+) JOBS$/, '$1 KEIKKAA'], [/^best (\d+) jobs$/, 'ennätys $1 keikkaa'], [/^best (\d+)$/, 'ennätys $1'], [/^(\d+) for the next star$/, '$1 seuraavaan tähteen'],
  [/^(AINO'S MORNING|LOST AND FOUND|EAST OF THE BRIDGE|THE HARBOUR ROUND|THE STICKER|THE LAST TRAM) IS OPEN$/, (m, a) => `${FI.get(a)} ON AUKI`],
  [/^NEXT · (AINO'S MORNING|LOST AND FOUND|EAST OF THE BRIDGE|THE HARBOUR ROUND|THE STICKER|THE LAST TRAM)$/, (m, a) => `SEURAAVA · ${FI.get(a)}`],
  [/^A NEW PERK: (.+)$/, (m, a) => { const k = shouted().get(a); return `UUSI ETU: ${k ? FI.get(k).toUpperCase() : a}`; }],
  [/^(MORNING|DAY|AFTERNOON|EVENING|NIGHT) AGAIN$/, (m, a) => `${FI.get(a)} UUDESTAAN`],
  [/^TRY (MORNING|DAY|AFTERNOON|EVENING|NIGHT) AGAIN$/, (m, a) => `YRITÄ UUDESTAAN · ${FI.get(a)}`],
  [/^deliver all (\d+) to complete (MORNING|DAY|AFTERNOON|EVENING|NIGHT)$/, (m, n, a) => `toimita kaikki ${n}, niin ${FI.get(a)} on suoritettu`],
  [/^([\d,]+) for the third star$/, '$1 pistettä kolmanteen tähteen'],
  [/^(\d) of 3 stars$/, '$1/3 tähteä'],
  [/^(\d) stars$/, '$1 tähteä'],
  [/^in (\d+) min$/, '$1 min päästä'],
  [/^in (\d+) s$/, '$1 s päästä'],
  [/^(~?\d+) min left$/, '$1 min jäljellä'],
  [/^about (\d+ min)$/, 'noin $1'],
  [/^(\d+) min ago$/, '$1 min sitten'],
  [/^about (\d+) min ago$/, 'noin $1 min sitten'],
  [/^first in (\d+) min$/, 'ensimmäinen $1 min päästä'],
  [/^first now$/, 'ensimmäinen nyt'],
  [/^BOARD ONE OF (\d+)$/, 'VALITSE KYYTI ($1)'],
  [/^to (.+)$/, 'kohde $1'],
  [/^from (.+)$/, 'lähtö $1'],
  [/^change at (.+)$/, 'vaihto: $1'],
  [/^saves (.+)$/, 'säästää $1'],
  [/^\+(\d+) min change$/, '+$1 min vaihto'],
  [/^DISPATCH$/, 'KEIKAT'],
  [/^ON (TRAM|METRO|TRANSIT|BUS|TRAIN) (\S*) → (.+)$/, (m, mode, line, to) => `${({ TRAM: 'RATIKASSA', METRO: 'METROSSA', TRANSIT: 'KYYDISSÄ', BUS: 'BUSSISSA', TRAIN: 'JUNASSA' })[mode]} ${line} → ${to}`],
  [/^GET OFF lights at (.+)\.$/, 'JÄÄ POIS syttyy pysäkillä $1.'],
  [/^(\S+) is coming for it$/, '$1 tulee hakemaan sen'],
  [/^(\S+) took the (.+) job\.$/, '$1 vei keikan: $2.'],
  [/^([^\s·]\S*) delivered$/, '$1 toimitti'],   // a name; "· delivered" on the end card is the parcel
  [/^took (.+)$/, 'vei $1'],
  [/^(\d+) days running$/, '$1 päivää putkeen'],
  [/^practice — today's result stands at (.+)$/, 'harjoitus — päivän tulos on $1'],
  [/^ONE OF (\d+)$/, 'YKSI $1:STÄ'],
  [/^DAILY (\d+)$/, 'PÄIVÄN VUORO $1'],
  [/^SHIFT (\d+)$/, 'VUORO $1'],
  [/^(\d+) of (\d+)$/, '$1 / $2'],
  [/^€(\d+) banked$/, '€$1 kasassa'],
  [/^rent €(\d+) on Friday$/, 'vuokra €$1 perjantaina'],
  [/^€(\d+) of €(\d+)$/, '€$1 / €$2'],
  [/^about €(\d+) a shift to go$/, 'noin €$1 vuorolta loppuun'],
  [/^rent paid$/, 'vuokra maksettu'],
  [/^€(\d+) over$/, '€$1 yli'],
  [/^short €(\d+) on the rent$/, 'vuokrasta puuttuu €$1'],
  [/^CONTINUE THE WEEK$/, 'JATKA VIIKKOA'],
  [/^TONIGHT, TAKE ONE FOR (\w+)$/, 'TÄNÄ ILTANA: VALITSE YKSI HUOMISEEN'],
  [/^(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY)$/, (m, d) => DAYS_UP[d].replace(/ $/, '')],
  [/^(MON|TUE|WED|THU|FRI)$/, (m, d) => ({ MON: 'MA', TUE: 'TI', WED: 'KE', THU: 'TO', FRI: 'PE' })[d]],
  [/^(\d+) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/, (m, n, mo) => `${n}.${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(mo) + 1}.`],
  [/^\+(\d+) drops$/, '+$1 lisäkeikkaa'],
  [/^(\d+)% ([a-z].*)$/, (m, n, rest) => `${n} % ${tr(rest)}`],
  [/^ARRIVED$/, 'PERILLÄ'], [/^ARRIVED ON FOOT$/, 'KÄVELLEN PERILLÄ'],
  [/^OFF EARLY$/, 'POIS ETUAJASSA'], [/^EARLY GET OFF$/, 'POIS ETUAJASSA'],
  [/^WAITING$/, 'ODOTUS'],
  [/^DROP ON THE WAY$/, 'LISÄKEIKKA MATKALLA'],
  [/^SECOND JOB$/, 'TOINEN KEIKKA'],
  [/^CARRY 2$/, 'KANNAT KAHTA'],
  [/^STRAIGHT ON$/, 'SUORAAN'],
  [/^ORDER CHANGED$/, 'JÄRJESTYS VAIHDETTU'],
  [/^FIRST TIME AT (.+)$/, 'ENSI KERTAA: $1'],
  [/^SHOWN THE WAY$/, 'TIE NÄYTETTY'],
  [/^(.+) is walkable from here$/, '$1 on kävelymatkan päässä'],
  [/^(.+) queued\. Choose which destination to tackle first\.$/, '$1 jonossa. Valitse, kumpi viedään ensin.'],
  [/^\+(\d+)% for taking it at the door\.$/, '+$1 % kun otat sen ovelta.'],
  [/^deliver (.+) first, then (.+)\.$/, 'vie ensin $1, sitten $2.'],
  [/^still carrying (.+)\. Deliver to (.+)\.$/, (m, c, to) => `kannat yhä: ${tr(c)}. Vie: ${to}.`],
  [/^(.+) cannot use that service$/, (m, c) => `${tr(c)} ei voi käyttää sitä vuoroa`],
  [/^(.+) must stay on transit$/, (m, c) => `${tr(c)} pysyy joukkoliikenteessä`],
  [/^(\S+) is not running on the gameplay network$/, '$1 ei kulje pelin verkossa'],
  [/^(\d+) jobs available at (.+)\.$/, '$1 keikkaa tarjolla: $2.'],
  [/^Early exit at (.+)$/, 'Poistuminen etuajassa: $1'],
  [/^(\S+) is halted — the network routes around it\.$/, '$1 on pysähdyksissä — verkko kiertää sen.'],
  [/^(\S+) is running again\.$/, '$1 kulkee taas.'],
  [/^ride the (\S+)$/, 'aja linjalla $1'],
  [/^Ride the (\S+) and watch$/, 'Aja linjalla $1 ja katso'],
  [/^SEALED · ride the (\S+) and watch$/, 'SINETÖITY · aja linjalla $1 ja katso'],
  [/^The label makes sense now: (.+)\.$/, 'Lappu aukeaa nyt: $1.'],
  [/^The kiosk knows the stop: (.+)\.$/, 'Kioski tietää pysäkin: $1.'],
  [/^A car is parked on the rails — (\S+) is held for a few minutes\.$/, 'Auto parkissa kiskoilla — $1 seisoo muutaman minuutin.'],
  [/^Points failure — (\S+) is standing at the next stop\.$/, 'Vaihdevika — $1 seisoo seuraavalla pysäkillä.'],
  [/^A passenger is unwell — (\S+) waits for the ambulance\.$/, 'Matkustaja on sairastunut — $1 odottaa ambulanssia.'],
  [/^(.+) after walking$/, '$1 kävelyn jälkeen'],
  [/^(\d+ s) margin$/, '$1 marginaali'],
  [/^at (.+) you boarded a (.+) plan$/, (m, a, b) => `${a}: nousit ${tr(b)} reitille`],
  [/^a (.+) one was on the board$/, (m, b) => `${tr(b)} reitti oli tarjolla`],
  [/^Walking to (.+)$/, 'Kävelet: $1'],
  [/^(\d+) services call here$/, '$1 vuoroa pysähtyy tässä'],
  [/^TESTED$/, 'TESTATTU'],
  [/^Ride tram (\d+) or (\d+) — the new lines over the water, on the board since this morning’s HSL feed\.$/, 'Aja ratikalla $1 tai $2 — uudet linjat veden yli, kartalla tämän aamun HSL-datasta.'],
  [/^ALL (\d+)$/, 'KAIKKI $1'], [/^TEST v([\d.]+)$/, 'TESTI v$1'], [/^(\d+)\/(\d+) TRIED$/, '$1/$2 KOKEILTU'],
  [/^shift #?(\d+)$/, 'vuoro $1'], [/^covered$/, 'katettu'],
  [/^BEAT (\S+)$/, 'VOITA $1'], [/^beat (?:him|her|them)( .*)?$/, (m, rest) => `ehdi ensin${rest || ''}`],
  [/^WALK (.+?) → (\S+) (in \d+ min|now)$/, (m, a, l, w) => `KÄVELE ${tr(a)} → ${l} ${tr(w)}`],
  [/^WALK$/, 'KÄVELY'],
  [/^LIVE · HELSINKI ([\d:.]+)$/, 'LIVE · HELSINKI $1'],
  [/^HSL pack (.+)$/, 'HSL-aineisto $1'],
  [/^bag (\d+) of (\d+)$/, 'laukku $1/$2'],
  [/^MISSED (\S+)$/, 'MENI OHI $1'],
  [/^~(\d+) min ago$/, '~$1 min sitten'],
  [/^(waiting|riding|walking|getoff) (now|\d+ min|\d+%)$/, (m, k, t) => `${FI.get(k)} ${t === 'now' ? 'hetki' : t}`],
  [/^(now|~?\d+ min) left$/, (m, t) => `${t === 'now' ? 'nyt' : t} jäljellä`],
  [/^\+(now|\d+ min) change$/, (m, t) => `+${t === 'now' ? 'heti' : t} vaihto`],
  [/^([A-Z][A-Z ]+) (×[\d.,]+)$/, (m, a, x) => `${tr(a)} ${x}`],
  [/^\+(\d+) \(\+(\d+) tip\)$/, '+$1 (+$2 tippi)'],
  [/^LATE by (.+)$/, (m, t) => `MYÖHÄSSÄ ${tr(t)}`],
  [/^(\d+ min) to spare$/, '$1 aikaa jäi'],
  [/^Walk exits: (.+)$/, (m, x) => `Kävellen: ${x.replace(/ now\b/g, ' nyt')}`],
  [/^START (MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY)$/, (m, d) => `ALOITA ${DAYS_UP[d].trim()}`],
  [/^([A-Z][A-Z ]+[A-Z]): (.+)$/, (m, a, b) => `${tr(a)}: ${tr(b)}`],
  [/^(\d+)\/(\d+)$/, '$1/$2'],
  [/^WEEK (\d+)$/, 'VIIKKO $1'], [/^week (\d+)$/, 'viikko $1'],
  [/^€(\d+) OVER$/, '€$1 YLI'], [/^SHORT €(\d+) ON THE RENT$/, 'VUOKRASTA PUUTTUU €$1'],
  [/^rent €(\d+)$/, 'vuokra €$1'], [/^€(\d+) earned$/, '€$1 ansaittu'],
  [/^(MON|TUE|WED|THU|FRI) (.+?)( \(left\))?$/, (m, d, rest, left) => `${({ MON: 'MA', TUE: 'TI', WED: 'KE', THU: 'TO', FRI: 'PE' })[d]} ${rest}${left ? ' (kesken)' : ''}`],
  [/^kit (.+)$/, 'varusteet $1'],
  [/^SECRETS (\d+\/\d+)$/, 'SALAISUUDET $1'], [/^(\d+) still shut$/, '$1 yhä lukossa'], [/^the drawing: (\d+) of (\d+) delivered$/, 'piirros: $1/$2 toimitettu'],
];
const DAYS_UP = { MONDAY: 'MAANANTAI ', TUESDAY: 'TIISTAI ', WEDNESDAY: 'KESKIVIIKKO ', THURSDAY: 'TORSTAI ', FRIDAY: 'PERJANTAI ' };

// What still reads as English after the table has had its go — the gate's
// test, and the record a session keeps of what this table is missing.
const ENGLISH = /\b(beat|him|her|his|she|try|the|an|and|or|of|to|in|at|from|for|with|by|is|are|was|be|it|you|your|this|that|one|two|three|more|less|now|left|off|get|catch|wait|take|job|jobs|shift|day|week|rent|score|streak|late|bag|room|drops?|walk|walking|change|first|next|nothing|tap|here|board|trams?|train|stops?|route|city|map|delivered|delivery|deliveries|start|run|again|share|today|play|random|bonus|time|minutes|seconds|ago|missed|all|only|not|yes|back|pause|speed|parcel|food|fresh|hot|fragile|express|documents|small|medium|large|courier|tips?|goodwill|regulars?|loading|failed|ended|over|paid|short|banked|earned|practice|best|saves?|ready|soon|rain|snow|wet|clear|quiet|market|match|harbour|layers|exact|copy|save|poster|continue|tonight|friday|monday|tuesday|wednesday|thursday|days|running|contract|dispatcher|bigger|better|easy|good|lights|there|which|what|when|where|before|after|every|until|while|has|have|will|can|cannot|must)\b/i;

// v3.1: Act 1's lines that NAME a parcel's contents (cards.js `{contents}`): one
// template each, and the contents are translated inside the sentence rather
// than left in English in the middle of a Finnish one.
const CONTENT_LINES = [
  ["He opens it on the spot: {contents}. \"Perfect,\" he says, worryingly.", "Hän avaa sen saman tien: {contents}. \"Täydellistä\", hän sanoo huolestuttavasti."],
  ["She opens it. It is {contents}. She buys it anyway.", "Hän avaa sen. Se on {contents}. Hän ostaa sen silti."],
  ["She opens it: {contents}. \"Close enough,\" she says.", "Hän avaa sen: {contents}. \"Melkein sama\", hän sanoo."],
  ["Real notes. He peeks inside: {contents}. He looks less sure.", "Oikeita seteleitä. Hän kurkistaa sisään: {contents}. Hän näyttää epävarmemmalta."],
  ["Monopoly money. He waves from the tram with your {contents}.", "Monopoli-rahaa. Hän vilkuttaa ratikasta, mukanaan {contents}."],
  ["Soggy. You can read it now: {contents}.", "Märkä. Nyt sen voi lukea: {contents}."],
  ["It is {contents}. Of course it moved.", "Se on {contents}. Tietysti se liikkui."],
  ["Whatever it was is out now. It was {contents}.", "Mikä se olikin, se on nyt ulkona. Se oli {contents}."],
  ["She does not open it. She knows it is {contents}. \"He will understand,\" she says.", "Hän ei avaa sitä. Hän tietää, että se on {contents}. \"Hän kyllä ymmärtää\", nainen sanoo."],
];
const reEsc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const [en, fi] of CONTENT_LINES) PATTERNS.push([new RegExp('^' + reEsc(en).replace('\\{contents\\}', '(.+?)') + '$'), (m, c) => fi.replace('{contents}', FI.get(c) ?? c)]);

// v4.2: the app's lines, both languages side by side (app.js)
for (const [en, fi] of [...APP_LINES, ...HARD_LINES, ...LATE_LINES, ...SECRET_LINES, ...BEFORE_LINES, ...ONWAY_LINES, ...ZOMBIE_LINES, ...GOODS_LINES, ...SKY_LINES, ['NEXT STOP', 'SEURAAVA PYSÄKKI'], ['YOU GET OFF AT', 'JÄÄT POIS TÄSSÄ'], ['more stop', 'jäljellä'], ['more stops', 'jäljellä'], ['1 stop', '1 pysäkki'], ['from your bag', 'laukusta'], ['costs nothing', 'ei maksa mitään'], ['What do you do?', 'Mitä teet?'],
  ['One came late: the third star is gone', 'Yksi myöhästyi: kolmas tähti meni'], ['Enough for ★★★. Stay on time.', 'Riittää: ★★★. Pysy aikataulussa.'], ['late now', 'nyt myöhässä'], ['less than a minute left', 'alle minuutti jäljellä'], ['A SECRET', 'SALAISUUS']]) { FI.set(en, fi); }
for (const [en, fi] of Object.entries({ 'HARD LIFE': 'KOVAA ELÄMÄÄ', '❄ HARD LIFE': '❄ KOVAA ELÄMÄÄ', 'A moped, and weather': 'Mopo ja sää', 'Slush': 'Loska', 'SLUSH': 'LOSKA', 'Fat tyres. Thin gloves.': 'Leveät renkaat. Ohuet hanskat.', 'no colder': 'ei kylmempää', 'too cold: 6 min indoors': 'liian kylmä: 6 min sisällä',
  'HARD LIFE AGAIN': 'KOVAA ELÄMÄÄ UUDELLEEN', 'HARD LIFE AGAIN · A NEW SHIFT': 'KOVAA ELÄMÄÄ UUDELLEEN · UUSI VUORO', 'TRY HARD LIFE AGAIN': 'YRITÄ UUDELLEEN: KOVAA ELÄMÄÄ', 'HARD LIFE COMPLETE': 'KOVAA ELÄMÄÄ: SUORITETTU', 'HARD LIFE IS OPEN': 'KOVAA ELÄMÄÄ ON AUKI', 'HARD LIFE opens when MEDIUM is done': 'KOVAA ELÄMÄÄ aukeaa, kun KESKITASO on suoritettu',
  'every box delivered · and you still owe the moped': 'kaikki toimitettu · ja mopo on yhä maksamatta', 'the moped is paid': 'mopo on maksettu', 'moped rent': 'mopon vuokra', 'the moped is paid, and there is some left': 'mopo on maksettu, ja jotain jäi yli', 'A hired moped, small pay, slush. You start below zero. Put on another layer.': 'Vuokramopo, pieni palkka, loska. Aloitat miinukselta. Pue lisää päälle.' })) FI.set(en, fi);
for (const [en, fi] of HARD_LINES.filter(([en]) => /road|tracks|path|shore|park|yards|tunnel/i.test(en) && en.length < 32)) FI.set(en.toUpperCase(), fi.toUpperCase());

// v5.0: the bag (bag.js), both languages side by side; a line with euros in it is a pattern
for (const [en, fi] of BAG_LINES) { FI.set(en, fi); FI.set(en.toUpperCase(), fi.toUpperCase()); }
for (const [en, fi] of BAG_PATTERNS) PATTERNS.unshift([new RegExp('^' + reEsc(en).replace('\\{n\\}', '(\\d+)') + '$'), (m, n) => fi.replace('{n}', n)]);
for (const B of Object.values(BOSSES)) PATTERNS.unshift([new RegExp('^' + reEsc(B.name[0]) + ', for (.+)\\. ' + reEsc(B.rule[0]) + '$'), (m, p) => `${B.name[1]} → ${p}. ${B.rule[1]}`]);
PATTERNS.unshift([/^LAST JOB: (.+)$/, (m, a) => `VIIMEINEN KEIKKA: ${FI.get(a) || a}`], [/^BAG (\d+)\/(\d+)$/, 'LAUKKU $1/$2'], [/^THE BAG (\d+)\/(\d+)$/, 'LAUKKU $1/$2'], [/^Race her: (.+)$/, (m, a) => `Kisa: ${tr(a)}`]);
for (const [en, fi] of Object.entries({ 'THE LAST JOB': 'VIIMEINEN KEIKKA', 'The last job': 'Viimeinen keikka', 'The last job, done right': 'Viimeinen keikka, hienosti hoidettu', 'NEW IN THE BAG': 'UUTTA LAUKKUUN', 'the bag': 'laukku', 'A sealed parcel': 'Sinetöity paketti', 'You beat the other courier. ×1.6': 'Ehdit ennen toista lähettiä. ×1.6', 'She got there first. ×0.5': 'Hän ehti ensin. ×0.5' })) FI.set(en, fi);

// THE BOX (v6.0, boxes.js): its lines, and the patterns a button is said with
for (const [en, fi] of [...BOX_LINES, ['RIDE THE', 'KYYTIIN:'], ['THE LAST BOX', 'VIIMEINEN LAATIKKO'], ['The last box', 'Viimeinen laatikko'], ['The last box, done right', 'Viimeinen laatikko, hienosti hoidettu'], ['AT THE DOOR', 'OVELLA'],
  ['Ask for another', 'Pyydä toinen'], ['Ask for more time', 'Pyydä lisäaikaa'], ['Promise it faster', 'Lupaa nopeammin'], ['Nothing, thank you', 'Ei kiitos'], ['then change', 'sitten vaihto'], ['double or nothing', 'tuplat tai ei mitään'], ['or nothing', 'tai ei mitään'], ['A box with no address, only a sticker.', 'Laatikko ilman osoitetta, pelkkä tarra.'],
  ['A box with no address', 'Laatikko ilman osoitetta'], ['Wave the flat box', 'Heiluta litteää laatikkoa'], ['A flat box looks terribly official. You are waved through.', 'Litteä laatikko näyttää hirveän viralliselta. Pääset läpi.']]) { FI.set(en, fi); }
for (const [en, fi] of SAID_PATTERNS) { const keys = [...en.matchAll(/\{(\w)\}/g)].map(m => m[1]);
  PATTERNS.unshift([new RegExp('^' + reEsc(en).replace(/\\\{(\w)\\\}/g, (_, k) => (k === 'x' ? '(.+?)' : '(\\d+)')) + '$'), (m, ...v) => fi.replace(/\{(\w)\}/g, (_, k) => { const x = v[keys.indexOf(k)]; return k === 'x' ? tr(x) : x; })]); }
{ const kinds = Object.values(BOX).flatMap(b => [b.word, b.short]), low = x => x[0].toLowerCase() + x.slice(1);
  for (const [en, fi] of kinds) PATTERNS.unshift([new RegExp(`^${reEsc(en)} (?:→|for) (.+?)\\.?$`), (m, to) => `${fi} → ${to}`], [new RegExp(`^${reEsc(low(en))} → (.+)$`), (m, to) => `${low(fi)} → ${to}`]);
  PATTERNS.unshift([/^(?:Tram \S+|Metro|Walk|walk)(?: \+ (?:Tram \S+|Metro|walk))*$/, m => m.split(' + ').map((w, i) => w.replace(/^Tram /, i ? 'ratikka ' : 'Ratikka ').replace(/^Metro$/, i ? 'metro' : 'Metro').replace(/^Walk$/, 'Kävele').replace(/^walk$/, 'kävele')).join(' + ')]);
  PATTERNS.unshift([/^(.+)\. Inside: (.+)\.$/, (m, who, what) => `${tr(who)}. Sisällä: ${tr(what)}.`], [/^No address, only a sticker\. Ride the (.+)\.$/, 'Ei osoitetta, pelkkä tarra. Nouse linjalle $1.'], [/^−(\d+) min$/, '−$1 min'], [/^−(\d+) s$/, '−$1 s']);
  for (const d of Object.values(DOORS)) FI.set(d.name, d.name.replace('&', 'ja')); }

// v4.0: the detours are written in both languages side by side (detours.js). A
// line with blanks is a pattern; {in} is the place with its ending ("Kalliossa").
{ const id = new Map(Object.entries({ Kallio: 'kallionkirkko' })), inPlace = p => IN[id.get(p)] || Object.values(IN).find((_, i) => placeKey(Object.keys(IN)[i]) === placeKey(p)) || p;
  for (const [en, fi] of LINES) { if (!/\{\w+\}/.test(en)) { FI.set(en, fi); continue; }
    const names = [...en.matchAll(/\{(\w+)\}/g)].map(m => m[1]);
    PATTERNS.push([new RegExp('^' + reEsc(en).replace(/\\\{(\w+)\\\}/g, (_, k) => (k === 'cut' || k === 'owe' ? '(\\d+)' : '(.+?)')) + '$'), (m, ...v) => fi.replace(/\{(\w+)\}/g, (_, k) => { const x = v[names.indexOf(k === 'in' ? 'place' : k)]; return k === 'in' ? inPlace(x) : k === 'contents' ? FI.get(x) ?? x : x; })]); } }
function placeKey(x) { return x.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/[^a-z]/g, ''); }

// Finnish that happens to spell an English word (TO is torstai) is output, not a miss.
const OUT = new Set([...FI.values(), 'MA', 'TI', 'KE', 'TO', 'PE']);
const cache = new Map();
export const misses = new Set();

function seg(s) {
  if (FI.has(s)) return FI.get(s);
  { const m = moduleLine(s); if (m != null) return m; }
  if (OUT.has(s)) return s;
  for (const [re, rep] of PATTERNS) if (re.test(s)) { const r = s.replace(re, rep); OUT.add(r); return r; }
  // a line the table knows, SHOUTED: the test card's toast uppercases its
  // mission ("✓ TESTED · CROSS THE CROWN BRIDGE · 1/5") and only some draws
  // ever show it, so the Finnish gate caught it once in three runs
  if (/[A-Z]/.test(s) && s === s.toUpperCase()) { const k = shouted().get(s); if (k != null) return FI.get(k).toUpperCase(); }
  return null;
}
let SHOUT = null;
const shouted = () => SHOUT || (SHOUT = new Map([...FI.keys()].filter(k => k !== k.toUpperCase()).map(k => [k.toUpperCase(), k]).reverse()));
// One fact: the table, then the same without its trailing full stop, colon or
// dangling separator, then without a leading glyph (an event card's emoji).
function one(p) {
  let r = seg(p); if (r != null) return r;
  const lead = /^(·\s*)(.+)$/.exec(p);
  if (lead) { r = one(lead[2]); if (r != null) return lead[1] + r; }
  const tail = /^(.*?)([.:]|\s·)$/.exec(p);
  if (tail && tail[1]) { r = one(tail[1]); if (r != null) return r + tail[2]; }
  const glyph = /^((?:\p{Extended_Pictographic}|️|‍)+\s*)(.+)$/u.exec(p);
  if (glyph) { r = one(glyph[2]); if (r != null) return glyph[1] + r; }
  return null;
}
const norm = s => s.replace(/\d+/g, '#');
// Translate one string. English in, Finnish out; anything the table does not
// know comes back as it went in, and is noted if it reads as English.
export function tr(s) {
  if (LANG === 'en' || s == null) return s;
  s = String(s);
  const hit = cache.get(s); if (hit !== undefined) return hit;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
  let out;
  if (!core || OUT.has(core) || !/[A-Za-z]/.test(core)) out = core;
  else {
    // a whole line the table knows, else fact by fact, else one pattern
    out = FI.has(core) ? FI.get(core) : null;
    if (out == null && core.includes(' · ')) out = core.split(' · ').map(p => { const r = one(p); if (r == null && ENGLISH.test(p)) misses.add(norm(p)); return r ?? p; }).join(' · ');
    if (out == null) out = one(core);
    if (out == null) { if (ENGLISH.test(core)) misses.add(norm(core)); out = core; }
    OUT.add(out);
  }
  const res = m[1] + out + m[3];
  if (cache.size > 4000) cache.clear();
  cache.set(s, res);
  return res;
}

// ── the page ─────────────────────────────────────────────────────────────
const SKIP = new Set(['SCRIPT', 'STYLE', 'CANVAS', 'TEXTAREA', 'CODE']);
const ATTRS = ['aria-label', 'title', 'placeholder'];
const quiet = el => !el || SKIP.has(el.nodeName) || !!el.closest?.('[translate="no"]');
function textNode(n) { if (quiet(n.parentElement)) return; const t = tr(n.data); if (t !== n.data) n.data = t; }
function attrs(el) { if (quiet(el)) return; for (const a of ATTRS) { const v = el.getAttribute?.(a); if (v) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } } }
function walk(root) {
  if (root.nodeType === 3) return textNode(root);
  if (root.nodeType !== 1 || quiet(root)) return;
  attrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? textNode(n) : attrs(n);
}
// The switch, on the title card: one link, to the other language, keeping the
// rest of the address (a shift, a week) as it was.
function mountSwitch() {
  const card = document.querySelector('#title .card'); if (!card || document.getElementById('langLink')) return;
  const other = LANG === 'fi' ? 'en' : 'fi', u = new URL(location.href); u.searchParams.set('lang', other);
  const a = document.createElement('a');
  a.id = 'langLink'; a.className = 'btn ghost wide'; a.setAttribute('translate', 'no'); a.lang = other;
  a.href = u.pathname + u.search + u.hash; a.textContent = other === 'fi' ? 'SUOMEKSI' : 'IN ENGLISH';
  (document.getElementById('titleBtns') || card).append(a);
}
export function mountLang() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = LANG;
  mountSwitch();
  if (LANG === 'en') return;
  document.title = tr(document.title);
  walk(document.body);
  new MutationObserver(list => {
    for (const r of list) {
      if (r.type === 'characterData') textNode(r.target);
      else if (r.type === 'attributes') attrs(r.target);
      else for (const n of r.addedNodes) walk(n);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
if (typeof document !== 'undefined') {
  if (document.body) mountLang(); else document.addEventListener('DOMContentLoaded', mountLang, { once: true });
  globalThis.__tmLang = { LANG, tr, misses, FI };
}
