// Toko Move v4.4 — NIGHT IS A MODE ABOUT SECRETS (owner's brief, 2026-12-25, DESIGN.md §12):
//   "creepy but funny, sometimes too much" · too late to stop once you know · "it's a mode about secrets"
//
// THE ORDER is the long one, a step a night: three hints, the reveal, and then it gets worse. The rest are
// small, and each fits in one shift: something to look into, and a job or two later what it was. Look and you
// learn it, for good. Do not, and it stays shut, and comes round again some other night.
//
// The rules: only NIGHT, only on a courier who has worked before (`memory.runs`), so a shift with no memory
// deals exactly what it did. No dice: which secret is a hash of the shift. A secret never costs the parcel.
// There is no way out of one: no button refuses the job, and asking to stop is only asking.
//
// (v4.7) What else is in the bag, the guns and the drugs and the rest, is goods.js's: one a night, in the small
// one's place, from the second night on.
//
// Pure: no DOM. [English, Finnish] everywhere.
import { GOODS_ALL, goodsDue } from './goods.js?v=2';
const P = (en, fi) => [en, fi];
const o = (label, say, more = {}) => ({ label, say, time: 0, ...more }), sp = { tier: 'special' }, very = { tier: 'very' };

// text · the plain answer · the other one · the special one
export const ORDER = [
  { icon: 'box', text: P('Your bag is cold tonight. Something in it is keeping time.', 'Laukkusi on tänään kylmä. Jokin sen sisällä pitää tahtia.'), opts: [
    o(P('Listen', 'Kuuntele'), P('Tick. Tick. Then a pause, as if it had heard you.', 'Tik. Tik. Sitten tauko, kuin se olisi kuullut sinut.')),
    o(P('Walk on', 'Jatka matkaa'), P('It settles down. You notice you are walking in step with it.', 'Se rauhoittuu. Huomaat käveleväsi sen tahtiin.')),
    o(P('Hum along', 'Hyräile mukana'), P('It hums back. A little lower.', 'Se hyräilee takaisin. Vähän matalammalta.'), { time: 10, pay: 1.1, ...sp })] },
  { icon: 'box', text: P('Last night\'s customer writes: "Lovely. Do you have the left one too?"', 'Viime yön asiakas kirjoittaa: "Ihana. Onko sinulla myös vasen?"'), opts: [
    o(P('The left what?', 'Mikä vasen?'), P('"Ha ha," they write. Then: "The left one."', '"Hah hah", vastaus kuuluu. Ja sitten: "Se vasen."')),
    o(P('Wrong number', 'Väärä numero'), P('The app marks it as solved.', 'Sovellus merkitsee asian ratkaistuksi.')),
    o(P('Say yes', 'Vastaa kyllä'), P('Ten euros, paid at once. You have promised somebody a left one.', 'Kymmenen euroa saman tien. Lupasit juuri jollekulle vasemman.'), { cash: 10, ...sp })] },
  { icon: 'box', text: P('Two people compare your bag to a drawing. It is a drawing of a person, with ticks on it.', 'Kaksi ihmistä vertaa laukkuasi piirrokseen. Siinä on ihminen, johon on merkitty rasteja.'), opts: [
    o(P('Ask about the ticks', 'Kysy rasteista'), P('"Delivered," one says. "Delivered. Delivered. Not yet."', '"Toimitettu", toinen sanoo. "Toimitettu. Toimitettu. Ei vielä."')),
    o(P('Turn the bag away', 'Käännä laukku pois'), P('They look at your knees instead, and write something down.', 'He katsovat sen sijaan polviasi ja kirjoittavat jotain ylös.')),
    o(P('Hold still for them', 'Seiso hetki paikallasi'), P('They measure your arm. "Very close," they say, and pay you.', 'He mittaavat käsivartesi. "Hyvin lähellä", he sanovat ja maksavat.'), { time: 20, cash: 12, ...sp })] },
  // the reveal
  { icon: 'heart', truth: true, text: P('The lid has come open. It is a heart. The sticker says THIS WAY UP.', 'Kansi on auennut. Se on sydän. Tarrassa lukee TÄMÄ PUOLI YLÖS.'), opts: [
    o(P('Close the lid', 'Sulje kansi'), P('It ticks on. The app: "Thank you for your discretion. And for the last three."', 'Se tikittää yhä. Sovellus: "Kiitos hienotunteisuudesta. Ja kolmesta edellisestä."')),
    o(P('Say you want out', 'Sano, että haluat lopettaa'), P('"Page nine," it writes. You look up page nine. You have signed page nine.', '"Sivu yhdeksän", se kirjoittaa. Katsot sivun yhdeksän. Olet allekirjoittanut sen.')),
    o(P('Ask who it is for', 'Kysy, kenelle se on'), P('"Nobody yet. That is why we need the rest."', '"Ei vielä kenellekään. Siksi tarvitsemme loputkin."'), { cash: 10, ...sp })] },
  // (v5.1) weird, but it could happen: nothing in the box moves, talks or walks any more
  { icon: 'hands', truth: true, text: P('Tonight it is hands. A pair, on ice. One still has a watch on.', 'Tänään ne ovat kädet. Pari, jäillä. Toisessa on yhä rannekello.'), opts: [
    o(P('Zip it up', 'Vedä vetoketju kiinni'), P('At midnight the watch beeps. People look at your bag.', 'Keskiyöllä kello piippaa. Ihmiset katsovat laukkuasi.')),
    o(P('Read the back of the watch', 'Lue kellon takaa'), P('"To Pekka, for thirty years on time."', '"Pekalle, kolmestakymmenestä vuodesta ajallaan."')),
    o(P('Ask about the watch', 'Kysy kellosta'), P('"What watch?" writes the app. Your fee goes up.', '"Mikä kello?" sovellus kirjoittaa. Palkkiosi nousee.'), { pay: 1.2, ...sp })] },
  { icon: 'ear', truth: true, text: P('An ear, on ice. The app asks you to mind what you say near it.', 'Korva, jäillä. Sovellus pyytää miettimään, mitä sanot sen lähellä.'), opts: [
    o(P('Whisper sorry', 'Kuiskaa anteeksi'), P('The app answers. "Accepted." It was your phone that heard.', 'Sovellus vastaa: "Hyväksytty." Puhelimesi se kuuli.')),
    o(P('Say nothing', 'Ole hiljaa'), P('"We heard that," writes the app.', '"Kuulimme tuon", sovellus kirjoittaa.')),
    o(P('Praise the app, loudly', 'Kehu sovellusta ääneen'), P('Eight euros arrive at once. You try it again. Nothing.', 'Kahdeksan euroa tulee heti. Yrität uudestaan. Ei mitään.'), { cash: 8, ...sp })] },
  { icon: 'stomach', truth: true, text: P('A stomach. The label says: for a food critic, urgent.', 'Vatsalaukku. Lapussa lukee: ruokakriitikolle, kiireellinen.'), opts: [
    o(P('Read the small print', 'Lue pieni präntti'), P('"The old one is worn out. This one should like oysters."', '"Vanha on loppuun käytetty. Tämän pitäisi pitää ostereista."')),
    o(P('Keep it upright', 'Pidä se pystyssä'), P('You take the corners slowly. Nobody will thank you for it.', 'Otat kulmat hitaasti. Kukaan ei kiitä siitä.')),
    o(P('Wrap your scarf round the box', 'Kääri huivisi laatikon ympärille'), P('It is in better shape than the last one was. The app notices.', 'Se on paremmassa kunnossa kuin edellinen. Sovellus huomaa sen.'), { time: 10, pay: 1.25, ...sp })] },
  { icon: 'legs', truth: true, text: P('A pair of legs, in a ski bag. They used to be a runner\'s.', 'Jalat, suksipussissa. Ne olivat ennen juoksijan.'), opts: [
    o(P('Say they are skis', 'Sano, että ne ovat sukset'), P('"Short skis," says the woman beside you.', '"Lyhyet sukset", sanoo nainen vieressäsi.')),
    o(P('Carry them flat', 'Kanna ne vaakasuorassa'), P('They do not fit through the door. You try the other way round.', 'Ne eivät mahdu ovesta. Kokeilet toisin päin.')),
    o(P('Run a little', 'Juokse vähän'), P('It feels like the right thing to do. Somebody has bet on you. You get fifteen euros.', 'Se tuntuu oikealta. Joku on lyönyt sinusta vetoa. Saat viisitoista euroa.'), { time: 20, cash: 15, ...very })] },
  { icon: 'face', truth: true, text: P('The last order is filled in already. Your height, your shoe size, your blood group.', 'Viimeinen tilaus on jo täytetty. Sinun pituutesi, kengänkokosi ja veriryhmäsi.'), opts: [
    o(P('Look for the date', 'Etsi päivämäärä'), P('"When the courier starts to be late," it says.', '"Kun lähetti alkaa myöhästellä", siinä lukee.')),
    o(P('Say it is a mistake', 'Sano, että tämä on virhe'), P('"We took a photo on your first night," it writes. "You were smiling."', '"Otimme kuvan ensimmäisenä yönäsi", se kirjoittaa. "Hymyilit."')),
    o(P('Ask what happens to you', 'Kysy, mitä sinulle käy'), P('"Nothing! But your replacement has started. Same jacket."', '"Ei mitään! Mutta sijaisesi on jo aloittanut. Samanlainen takki."'), { cash: 20, ...very })] },
];
export const REVEALED = 4, WHOLE = ORDER.length;   // nights worked when you know, and when it is done
export const ORDER_NAME = P('The cold box', 'Kylmä laatikko');
// what the drawer says of it, by how far it has gone
export const orderLine = n => n >= WHOLE ? P('The last name on the list is yours. Your replacement has already started.', 'Listan viimeinen nimi on sinun. Sijaisesi on jo aloittanut.')
  : n >= REVEALED ? P('You are delivering a person, one night at a time.', 'Toimitat ihmistä, yö kerrallaan.') : P('Something in the bag is keeping time.', 'Jokin laukussa pitää tahtia.');
// the parts of the drawing, in the order they are ticked off (the end card)
export const PARTS = ['heart', 'hands', 'ear', 'stomach', 'legs', 'face'];
export const partsDone = n => PARTS.slice(0, Math.max(0, n - (REVEALED - 1)));

// ── the small ones ── look: what there is to look into (the first button looks, the second does not, the
// third looks harder and is paid for it); truth: a job or two later, what it was; line: what the drawer says
const T = (en, fi, yes, no, more) => ({ text: P(en, fi), opts: [yes, no, more] });
export const SMALL = {
  nine: { name: P('The nine wigs', 'Yhdeksän peruukkia'), line: P('Nine people share one marriage. She thinks he is moody.', 'Yhdeksän ihmistä jakaa yhden avioliiton. Vaimon mielestä mies on oikukas.'),
    look: T('A man takes off his hair, and hands it to a man who looks just like him.', 'Mies ottaa hiuksensa päästä ja antaa ne miehelle, joka on aivan hänen näköisensä.',
      o(P('Watch from the corner', 'Katso kulman takaa'), P('A third one comes. They swap shoes, too, and a wedding ring.', 'Tulee kolmas. He vaihtavat myös kengät. Ja vihkisormuksen.'), { time: 20 }), o(P('Mind your own business', 'Pidä huoli omista asioistasi'), P('"Good evening," they say, all of them, at once.', '"Hyvää iltaa", he sanovat. Kaikki yhtä aikaa.')),
      o(P('Hold the wig for them', 'Pidä peruukkia sillä aikaa'), P('It is warm. It is very warm. You get five euros.', 'Se on lämmin. Hyvin lämmin. Saat viisi euroa.'), { time: 20, cash: 5, ...sp })),
    truth: T('"There are nine of us," says the man. "I have Thursdays. She thinks I am moody."', '"Meitä on yhdeksän", mies sanoo. "Minulla on torstait. Vaimon mielestä olen oikukas."',
      o(P('Promise to say nothing', 'Lupaa olla hiljaa'), P('They pay you, one by one. It takes a while.', 'He maksavat sinulle, yksi kerrallaan. Siinä menee hetki.'), { time: 10, cash: 9 }), o(P('Ask if she knows', 'Kysy, tietääkö vaimo'), P('"She?" they say. "There are four of her."', '"Vaimo?" he sanovat. "Niitä on neljä."')),
      o(P('Ask about Fridays', 'Kysy perjantaista'), P('"Taken," they say. Then they look at your hair.', '"Varattu", he sanovat. Sitten he katsovat hiuksiasi.'), { pay: 1.3, ...sp })) },
  dance: { name: P('The cellar dance', 'Kellarin tanssit'), line: P('The dance has gone on since 1974. Whoever stops first pays the bill.', 'Tanssit ovat jatkuneet vuodesta 1974. Se, joka lopettaa ensin, maksaa laskun.'),
    look: T('Music comes up through a grating in the pavement. So does somebody\'s hand.', 'Katuritilästä kuuluu musiikkia. Sieltä nousee myös jonkun käsi.',
      o(P('Kneel and look down', 'Polvistu ja katso alas'), P('Couples, dancing. Their shoes are worn through. So is the floor.', 'Pareja tanssimassa. Kengät ovat kuluneet puhki. Niin lattiakin.'), { time: 20 }), o(P('Step over it', 'Astu yli'), P('The hand waves you on. It keeps the beat.', 'Käsi viittoo sinut eteenpäin. Se pysyy tahdissa.')),
      o(P('Shake the hand', 'Kättele kättä'), P('It leads. You dance eight bars on the pavement, and get six euros.', 'Se vie. Tanssitte kahdeksan tahtia, ja saat kuusi euroa.'), { time: 20, cash: 6, ...sp })),
    truth: T('A dancer gets out for air. "Since 1974," she says. "Whoever stops first pays the bill."', 'Tanssija tulee ulos hengittämään. "Vuodesta 1974", hän sanoo. "Joka lopettaa ensin, maksaa."',
      o(P('Ask how big the bill is', 'Kysy laskun suuruutta'), P('"Drinks for ninety, for fifty years." She goes back down, quickly.', '"Juomat yhdeksällekymmenelle, viideltäkymmeneltä vuodelta." Hän palaa alas. Nopeasti.')), o(P('Dance her back to the door', 'Tanssita hänet takaisin ovelle'), P('She slips you a tip. It is in markka, but it spends.', 'Hän ujuttaa sinulle tippiä. Se on markkoina, mutta kelpaa.'), { time: 10, cash: 9 }),
      o(P('Offer to pay it', 'Tarjoudu maksamaan'), P('Every light in the cellar goes out. Then they applaud. Then they start again.', 'Kellarin valot sammuvat. Sitten taputetaan. Sitten tanssi alkaa alusta.'), { pay: 1.3, ...sp })) },
  // (v5.2; owner: "some strangeness") these three could happen; the coat, the bar, the gulls and the window could not
  cage: { name: P('The covered birdcage', 'Peitetty lintuhäkki'), line: P('It is a parrot. It has learned his PIN, and it likes to talk.', 'Se on papukaija. Se on oppinut miehen tunnusluvun, ja se puhuu mielellään.'),
    look: T('A birdcage under a cloth. From inside, somebody orders a large chips.', 'Lintuhäkki, jonka päällä on liina. Sisältä joku tilaa isot ranskalaiset.',
      o(P('Lift the cloth', 'Nosta liinaa'), P('A parrot looks at you. "Card or cash?" it says.', 'Papukaija katsoo sinua. "Kortilla vai käteisellä?" se kysyy.'), { time: 20 }), o(P('Leave the cloth alone', 'Jätä liina rauhaan'), P('"Coward," says the cage.', '"Pelkuri", sanoo häkki.')),
      o(P('Take the order', 'Ota tilaus vastaan'), P('The man pays for it, in coins. He looks very tired.', 'Mies maksaa sen kolikoilla. Hän näyttää hyvin väsyneeltä.'), { time: 10, cash: 6, ...sp })),
    truth: T('The man with the cage is crying. "It is only a parrot," he says. "But it knows my PIN."', 'Häkkimies itkee. "Se on vain papukaija", hän sanoo. "Mutta se tietää tunnuslukuni."',
      o(P('Say you saw nothing', 'Sano, ettet nähnyt mitään'), P('"Nine euros," says the parrot. "And he saw nothing."', '"Yhdeksän euroa", sanoo papukaija. "Eikä hän nähnyt mitään."'), { cash: 9 }), o(P('Ask what else it knows', 'Kysy, mitä muuta se tietää'), P('"Nice jacket," says the parrot. "The last one had that jacket."', '"Hieno takki", sanoo papukaija. "Edellisellä oli tuo takki."')),
      o(P('Order it some salt', 'Tilaa sille suolaa'), P('It has never been so happy. It calls out the whole line for you, stop by stop.', 'Se ei ole koskaan ollut näin onnellinen. Se kuuluttaa sinulle koko linjan, pysäkki kerrallaan.'), { time: 10, pay: 1.3, ...sp })) },
  third: { name: P('The third floor', 'Kolmas kerros'), line: P('The third floor is rented to nobody. Nobody pays in cash, and on time.', 'Kolmannen kerroksen vuokralainen on Ei-Kukaan. Hän maksaa käteisellä ja ajallaan.'),
    look: T('A lift with buttons 1, 2, 4 and 5. Between 2 and 4 there is a keyhole.', 'Hissi, jossa on napit 1, 2, 4 ja 5. Kakkosen ja nelosen välissä on avaimenreikä.',
      o(P('Put your ear to it', 'Paina korva sitä vasten'), P('Somewhere behind the wall, somebody turns a radio down.', 'Jossain seinän takana joku hiljentää radion.'), { time: 20 }), o(P('Take the stairs', 'Mene portaita'), P('On the third landing there is a new wall, and in front of it a doormat.', 'Kolmannella tasanteella on uusi seinä, ja sen edessä kynnysmatto.')),
      o(P('Push a newspaper under the wall', 'Työnnä lehti seinän alta'), P('Six euros come out of the gap, and a list of groceries.', 'Raosta tulee kuusi euroa ja ostoslista.'), { time: 20, cash: 6, ...sp })),
    truth: T('The caretaker shows you a key. "The third floor? It is rented. To nobody. In cash, every month."', 'Talonmies näyttää avainta. "Kolmas kerros? Vuokralainen on Ei-Kukaan. Maksaa käteisellä, joka kuukausi."',
      o(P('Ask who lives there', 'Kysy, kuka siellä asuu'), P('"People who never take the lift," he says. He takes off his cap.', '"Ihmisiä, jotka eivät käytä hissiä", hän sanoo ja ottaa lakin päästään.')), o(P('Ask if they pay rent', 'Kysy, maksavatko he vuokraa'), P('"On time. That is the awful part." He gives you some of it.', '"Ajallaan. Se tässä on kamalaa." Hän antaa sinulle siitä osan.'), { cash: 9 }),
      o(P('Knock three times', 'Koputa kolmesti'), P('Three knocks come back. Then a note: "We told the app you are good."', 'Kolme koputusta takaisin. Sitten lappu: "Kerroimme sovellukselle, että olet hyvä."'), { pay: 1.3, ...sp })) },
  coat: { name: P('The last driver', 'Viimeinen kuljettaja'), line: P('Nobody drives the last tram. There is a coat. The coat has seniority.', 'Viimeistä ratikkaa ei aja kukaan. Siellä on takki. Takilla on eniten virkavuosia.'),
    look: T('A tram with no number pulls in. The driver has not moved for four stops. The tram has.', 'Pysäkille tulee numeroton ratikka. Kuljettaja ei ole liikkunut neljään pysäkkiin. Ratikka on.',
      o(P('Look into the cab', 'Kurkista ohjaamoon'), P('A coat, on a hook. The sleeve lifts, and closes the blind.', 'Takki naulakossa. Hiha nousee ja vetää verhon kiinni.'), { time: 20 }), o(P('Let it go', 'Anna sen mennä'), P('"Thank you," says the loudspeaker. It rustles.', '"Kiitos", sanoo kaiutin. Se kahisee.')),
      o(P('Say thank you to the driver', 'Kiitä kuljettajaa'), P('A sleeve waves. A pocket turns out, and there are five euros in it.', 'Hiha heilahtaa. Tasku kääntyy ympäri, ja siinä on viisi euroa.'), { time: 10, cash: 5, ...sp })),
    truth: T('An inspector sits down, tired. "The man retired in 2003. Nobody could get the coat to stop."', 'Tarkastaja istahtaa, väsyneenä. "Mies jäi eläkkeelle 2003. Takkia ei saatu lopettamaan."',
      o(P('Ask if it is any good', 'Kysy, onko se hyvä'), P('"Never late. It has applied for a summer cottage."', '"Ei koskaan myöhässä. Se on hakenut kesämökkiä."')), o(P('Sign the paper', 'Allekirjoita paperi'), P('It says you saw a man. It comes with nine euros.', 'Siinä lukee, että näit miehen. Mukana tulee yhdeksän euroa.'), { cash: 9 }),
      o(P('Button it up for the winter', 'Napita se talven varalle'), P('It puts a sleeve round you. It is a good, long hug.', 'Se laskee hihan harteillesi. Se on hyvä ja pitkä halaus.'), { time: 10, pay: 1.3, ...sp })) },
  bar: { name: P('The regulars', 'Kanta-asiakkaat'), line: P('Everyone in the bar died in 1998. The card machine still works.', 'Kaikki baarissa kuolivat vuonna 1998. Korttikone toimii yhä.'),
    look: T('The bar is full, and nobody inside has a drink, a shadow or a coat.', 'Baari on täynnä. Kellään sisällä ei ole juomaa, varjoa eikä takkia.',
      o(P('Press your face to the glass', 'Paina kasvot lasiin'), P('They all look up. They all move over, to make room for one.', 'Kaikki katsovat. Kaikki siirtyvät vähän ja tekevät yhdelle tilaa.'), { time: 20 }), o(P('Look at your phone', 'Katso puhelinta'), P('A new message: "We saved you a seat."', 'Uusi viesti: "Varasimme sinulle paikan."')),
      o(P('Go in and ask for the toilet', 'Käy kysymässä vessaa'), P('It is spotless. It has been spotless since 1998. You find six euros.', 'Se on tahraton. Se on ollut tahraton vuodesta 1998. Löydät kuusi euroa.'), { time: 20, cash: 6, ...sp })),
    truth: T('The barmaid steps out for a smoke that makes no smoke. "Gas," she says. "In 1998. Best night of the year."', 'Baarimikko tulee tupakalle, josta ei nouse savua. "Kaasu", hän sanoo. "Vuonna 1998. Vuoden paras ilta."',
      o(P('Say you are sorry', 'Ota osaa'), P('"Do not be. Nobody has been sick on the floor since."', '"Älä suotta. Kukaan ei ole sen jälkeen oksentanut lattialle."')), o(P('Ask who pays the rent', 'Kysy, kuka maksaa vuokran'), P('"We all do. To the living, it is tips." She gives you yours.', '"Me kaikki. Eläville se on tippiä." Saat omasi.'), { cash: 9 }),
      o(P('Sing one song with them', 'Laula yksi laulu mukana'), P('You know the words. You were not born when it was written. They cheer.', 'Osaat sanat. Et ollut syntynyt, kun laulu tehtiin. He hurraavat.'), { time: 20, pay: 1.35, ...very })) },
  gulls: { name: P('The gulls\' office', 'Lokkien toimisto'), line: P('The gulls own the harbour. They paid in herring. You are on their list.', 'Lokit omistavat sataman. Ne maksoivat silakoina. Olet niiden listalla.'),
    look: T('Forty gulls stand in rows on the quay. One of them is reading something out.', 'Neljäkymmentä lokkia seisoo laiturilla riveissä. Yksi niistä lukee jotain ääneen.',
      o(P('Creep closer', 'Hiivi lähemmäs'), P('It is a list of names. After each one, they all nod.', 'Se on nimilista. Jokaisen nimen kohdalla kaikki nyökkäävät.'), { time: 20 }), o(P('Go round', 'Kierrä kaukaa'), P('One of them walks you off the premises.', 'Yksi niistä saattaa sinut pois alueelta.')),
      o(P('Put your hand up', 'Viittaa'), P('They let you speak. You propose a break. It is carried. You are paid for the minutes.', 'Saat puheenvuoron. Ehdotat taukoa. Se hyväksytään. Saat pöytäkirjapalkkion.'), { time: 20, cash: 7, ...sp })),
    truth: T('A gull puts a paper at your feet. It is the deed to the harbour. It smells of herring.', 'Lokki laskee paperin jalkojesi juureen. Se on sataman kauppakirja. Se haisee silakalta.',
      o(P('Read the small print', 'Lue pieni präntti'), P('"Including all persons on it at night." You look up. It is night.', '"Mukaan lukien henkilöt, jotka ovat alueella yöllä." Katsot ylös. On yö.')), o(P('Sign as a witness', 'Allekirjoita todistajana'), P('A witness gets nine euros, and half a herring.', 'Todistaja saa yhdeksän euroa ja puolikkaan silakan.'), { cash: 9 }),
      o(P('Ask for a job', 'Kysy töitä'), P('They look at your feet and shake their heads. They do tip.', 'Ne katsovat jalkojasi ja pudistavat päätään. Tippiä ne kyllä antavat.'), { pay: 1.3, ...sp })) },
  teeth: { name: P('The white van', 'Valkoinen pakettiauto'), line: P('The tooth fairy is four men in a van. They have started on adults.', 'Hammaskeiju on neljä miestä pakettiautossa. He ovat siirtyneet aikuisiin.'),
    look: T('A white van, engine running. On the dashboard, a jar of teeth and a price list.', 'Valkoinen pakettiauto, moottori käy. Kojelaudalla on purkillinen hampaita ja hinnasto.',
      o(P('Read the price list', 'Lue hinnasto'), P('Milk: one euro. Wisdom: forty. Yours: "ask".', 'Maito: yksi euro. Viisaus: neljäkymmentä. Sinun: "kysy".'), { time: 20 }), o(P('Keep your mouth shut', 'Pidä suu kiinni'), P('"Shame," says the van.', '"Harmi", sanoo pakettiauto.')),
      o(P('Smile at them', 'Hymyile heille'), P('Four men write down four numbers. You get seven euros, as a deposit.', 'Neljä miestä kirjoittaa ylös neljä lukua. Saat seitsemän euroa käsirahaa.'), { time: 10, cash: 7, ...sp })),
    truth: T('"We are the tooth fairy," say four men in small wings. "Children are not enough any more."', '"Me olemme hammaskeiju", sanoo neljä miestä, joilla on pienet siivet. "Lapset eivät enää riitä."',
      o(P('Ask what the teeth are for', 'Kysy, mihin hampaat menevät'), P('They look at the ground. The ground looks chewed.', 'He katsovat maahan. Maassa on puremajälkiä.')), o(P('Say you floss', 'Sano, että käytät hammaslankaa'), P('They take their caps off. Nine euros, from their own pockets.', 'He ottavat lakit päästään. Yhdeksän euroa omista taskuista.'), { cash: 9 }),
      o(P('Help push the van', 'Auta työntämään autoa'), P('It rattles all the way down the hill. It sounds like applause.', 'Se helisee koko mäen alas. Se kuulostaa taputukselta.'), { time: 20, pay: 1.35, ...sp })) },
  minutes: { name: P('The watch seller', 'Kellokauppias'), line: P('Every watch left on a tram ends up in one coat. One of them was yours.', 'Kaikki ratikkaan unohtuneet kellot päätyvät samaan takkiin. Yksi niistä oli sinun.'),
    look: T('The man with the watches is asleep. All of his watches say five to twelve.', 'Kellomies nukkuu. Kaikki hänen kellonsa näyttävät viittä vaille kahtatoista.',
      o(P('Look inside his coat', 'Katso takin sisään'), P('Small paper bags. On each one, a name, and a tram stop.', 'Pieniä paperipusseja. Jokaisessa on nimi ja ratikkapysäkki.'), { time: 20 }), o(P('Let him sleep', 'Anna hänen nukkua'), P('He opens one eye. "Thank you. That was two minutes."', 'Hän avaa toisen silmänsä. "Kiitos. Se oli kaksi minuuttia."')),
      o(P('Wind one of them', 'Vedä yksi niistä'), P('It starts. So does he. You get five euros for never doing that again.', 'Se herää. Niin hänkin. Saat viisi euroa siitä, ettet tee tuota enää koskaan.'), { time: 10, cash: 5, ...sp })),
    truth: T('"People leave their watches on the tram," he says. "I look after them. This one is yours."', '"Ihmiset unohtavat kellonsa ratikkaan", hän sanoo. "Minä pidän niistä huolta. Tämä on sinun."',
      o(P('Buy it back', 'Osta se takaisin'), P('Four euros. You lost it in the second grade. It is still four minutes fast.', 'Neljä euroa. Hukkasit sen toisella luokalla. Se edistää yhä neljä minuuttia.'), { cash: -4, pay: 1.3 }), o(P('Ask who buys them', 'Kysy, kuka niitä ostaa'), P('"Hospitals. Lovers. One tram company." He pays you to forget that.', '"Sairaalat. Rakastavaiset. Yksi raitiotieyhtiö." Hän maksaa, jotta unohdat sen.'), { cash: 9 }),
      o(P('Sell him the one you have on', 'Myy hänelle se, joka on ranteessa'), P('Sixteen euros. "You will lose it sooner or later," he says. "This is quicker."', 'Kuusitoista euroa. "Hukkaat sen kuitenkin", hän sanoo. "Näin käy nopeammin."'), { time: 20, cash: 16, ...very })) },
  window: { name: P('The blue window', 'Sininen ikkuna'), line: P('That TV shows this street, four minutes from now. You are not in it.', 'Se televisio näyttää tämän kadun neljän minuutin päästä. Sinua ei näy.'),
    look: T('In the blue window there is a TV on. It is showing this street.', 'Sinisessä ikkunassa on televisio päällä. Se näyttää tätä katua.',
      o(P('Stay and watch', 'Jää katsomaan'), P('On the screen a cat crosses the road. You look. No cat. Then the cat.', 'Ruudussa kissa ylittää tien. Katsot. Ei kissaa. Sitten kissa.'), { time: 20 }), o(P('Turn your back', 'Käännä selkäsi'), P('Behind you, the volume goes up.', 'Selkäsi takana ääni kovenee.')),
      o(P('Look for the next tram', 'Etsi ruudusta seuraava ratikka'), P('It is there, on the screen. You tell people when it comes. They pay you six euros.', 'Se näkyy ruudussa. Kerrot ihmisille, milloin se tulee. Saat kuusi euroa.'), { time: 10, cash: 6, ...sp })),
    truth: T('The watcher opens the window. "It is four minutes ahead," they whisper. "You are not on it."', 'Katsoja avaa ikkunan. "Se on neljä minuuttia edellä", hän kuiskaa. "Sinä et näy siinä."',
      o(P('Leave at once', 'Lähde heti'), P('"Ah," says the window. "That explains it."', '"Ahaa", sanoo ikkuna. "Se selittää asian."')), o(P('Ask what is on later', 'Kysy, mitä sieltä tulee myöhemmin'), P('"Rain. Then you, with nine euros." It is right about the euros.', '"Sadetta. Sitten sinä ja yhdeksän euroa." Eurojen osalta se on oikeassa.'), { cash: 9 }),
      o(P('Stand there for four minutes', 'Seiso siinä neljä minuuttia'), P('You arrive on the screen. Everybody in the building claps.', 'Ilmestyt ruutuun. Koko talo taputtaa.'), { time: 240, pay: 1.8, ...very })) },
};
export const SMALL_IDS = Object.keys(SMALL), ALL_IDS = ['order', 'zombies', 'goods', ...SMALL_IDS], TOTAL = SMALL_IDS.length + 2 + GOODS_ALL;

// ── the cards ── in cards.js's own shape, so the journey deals them like any other
const cardOf = (id, d, secret, extra = {}) => ({ id, arc: 'secret', tone: ['scary'], where: 'any', mood: 'notice', icon: d.icon || 'key', secret, text: d.text[0],
  options: d.opts.map(({ label, say, ...x }, i) => ({ label: label[0], say: say[0], ...x, ...(extra.looks && i !== 1 ? { looks: secret.id } : {}) })) });
export const orderCard = n => ORDER[n] ? cardOf(`order${n + 1}`, ORDER[n], { id: 'order', step: n + 1 }) : null;
// (a small one is something in the street: at a stop; the last driver comes with the tram that has no number)
export const lookCard = id => ({ ...cardOf(`look-${id}`, SMALL[id].look, { id, look: true }, { looks: true }), where: 'stop', ...(id === 'coat' ? { tram: 'museum' } : {}) });
export const truthCard = id => ({ ...cardOf(`truth-${id}`, SMALL[id].truth, { id, step: 1 }), where: 'stop' });

const hash = x => { let h = 2166136261; for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// what a night has to tell a courier with this memory: the next step of the long one, and a small one still shut
export function tonight(memory = {}, run = {}, seed = 1) {
  if (run.skin !== 'night' || run.mission || !((memory.runs | 0) >= 1)) return null;
  const known = memory.secrets || {}, shut = SMALL_IDS.filter(id => !known[id]), goods = goodsDue(known);
  return { order: orderCard(known.order | 0), goods, small: !goods && shut.length ? shut[hash(`secret:${seed}`) % shut.length] : null };
}
// how many are known: the long one counts when it is told, not when it is over
// (and the zombies' own, v4.5, takes three meetings: zombies.js)
export const TOLD = 3;
export const knownOf = (m = {}) => SMALL_IDS.filter(id => m?.[id]).length + ((m?.order | 0) >= REVEALED ? 1 : 0) + ((m?.zombies | 0) >= TOLD ? 1 : 0) + Math.min(GOODS_ALL, m?.goods | 0);
// how far each one can go, for the save
export const farthest = id => (id === 'order' ? WHOLE : id === 'zombies' ? TOLD : id === 'goods' ? GOODS_ALL : 1);

// ── after the reveal ── some of what the night carries is not a secret any more (some, not all: DESIGN.md §12)
export const ORGANS = {
  documents: [P('a donor card, filled in by somebody else', 'elinluovutuskortti, jonka joku muu on täyttänyt'), P('a donor form, signed with the wrong hand', 'elinluovutuslomake, allekirjoitettu väärällä kädellä')],
  'hot food': [P('a liver, marked NOT FOOD', 'maksa, jossa lukee EI RUOKAA'), P('a stew, and a note: do not ask the butcher', 'pata ja lappu: älä kysy teurastajalta')],
  parts: [P('one kidney, in bubble wrap', 'yksi munuainen kuplamuovissa'), P('a knee, the good one', 'polvi, se parempi')],
  fragile: [P('two corneas, in a contact lens case', 'kaksi sarveiskalvoa piilolinssikotelossa'), P('a lung, a non-smoker\'s, it says', 'keuhko, lapun mukaan savuttoman')],
  equipment: [P('a set of ribs, flat-packed', 'kylkiluut, koottava itse'), P('a hip, nearly new', 'lonkka, lähes uusi')],
  express: [P('a heart, still in a hurry', 'sydän, jolla on yhä kiire'), P('a kidney, forty minutes left', 'munuainen, neljäkymmentä minuuttia jäljellä')],
  'fresh food': [P('something fresh, in a hospital lunch box', 'jotain tuoretta sairaalan eväsrasiassa'), P('intestines, sold by the metre', 'suolia metritavarana')],
  'market goods': [P('a thumb, for a phone that asks for one', 'peukalo puhelimeen, joka vaatii sellaisen'), P('a nose, the new one', 'nenä, se uusi')],
};
// and what the app says with a job, now that you both know
export const AFTER_NOTES = [
  P('You know. Good. That saves us both some time.', 'Tiedät siis. Hyvä. Säästämme molemmat aikaa.'),
  P('If anybody asks, it is fish.', 'Jos joku kysyy, se on kalaa.'),
  P('Keep it cold. Keep it level. Do not name it.', 'Pidä kylmänä. Pidä suorassa. Älä anna nimeä.'),
  P('Donors are customers too. Were.', 'Luovuttajatkin ovat asiakkaita. Olivat.'),
  P('HR has renamed it. It is now “hardware”.', 'Henkilöstöosasto nimesi sen uudelleen: ”laitteisto”.'),
  P('How are your knees? No reason.', 'Miten polvesi voivat? Muuten vain.'),
];

export const SECRET_LINES = [...[...ORDER, ...Object.values(SMALL).flatMap(x => [x.look, x.truth])].flatMap(d => [d.text, ...d.opts.flatMap(x => [x.label, x.say])]),
  ...Object.values(SMALL).flatMap(x => [x.name, x.line]), ORDER_NAME, orderLine(0), orderLine(REVEALED), orderLine(WHOLE), ...Object.values(ORGANS).flat(), ...AFTER_NOTES];
