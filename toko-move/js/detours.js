// THE DETOURS (v4.0): an errand is a PLACE. Somebody at the stop wants something
// done somewhere else (`at`: where it may be), for money that is waiting there.
// journey.js picks the place and works out the euros; this is the written half,
// English and Finnish side by side, so neither can drift from the other.
//   {place} the pin · {cut} what is promised · {owe} twice that · {contents}
//   {in} (Finnish only) the place with its ending: "Kalliossa" (IN below)
// Every errand has the same lines:
//   text · again · cold    the offer: to a stranger, to somebody who came, and to
//                          somebody who said yes and turned back
//   no · yes · ask         the three buttons and what is said to each; `ask` is
//                          all of it or nothing
//   word                   the one message, sent when every way on is late and
//                          turning back is still in time; the price goes up
//   back                   what is said when you turn back
//   place                  the card at the pin: the money and the door (free);
//                          more for more time; the parcel at risk, or sold
// `opens`: yours for good the first time you get there: another errand (`shut`
// until then) or a perk in the draft. `scary` alone is only dealt at NIGHT.
const TOWN = ['kallionkirkko', 'hakaniemi', 'sornainen', 'eira', 'hietalahti', 'kapyla', 'pasila', 'ooppera', 'kamppi', 'katajanokka'];
const HOMES = ['kallionkirkko', 'sornainen', 'eira', 'hietalahti', 'kapyla', 'meilahti', 'arabia', 'kruunuvuori', 'laajasalo', 'katajanokka', 'kalasatama', 'ruoholahti', 'pasila', 'hakaniemi'];
const HARBOUR = ['kauppatori', 'katajanokka', 'hietalahti', 'lansiterminaali', 'olympiaterminaali', 'ruoholahti', 'kruunuvuori', 'laajasalo', 'hakaniemi', 'kalasatama'];
const OFFICES = ['pasila', 'ruoholahti', 'kalasatama', 'kamppi', 'hakaniemi', 'sornainen', 'katajanokka', 'messukeskus', 'meilahti'];
const STAIRS = ['senaatintori', 'kauppatori', 'kallionkirkko', 'eira', 'hakaniemi', 'hietalahti', 'meilahti', 'kapyla'];
// the 23 stops, with "in" on the end; a gate holds this to the network
export const IN = { pasila: 'Pasilassa', kallionkirkko: 'Kalliossa', sornainen: 'Sörnäisissä', kalasatama: 'Kalasatamassa', hakaniemi: 'Hakaniemessä', kamppi: 'Kampissa', rautatientori: 'Rautatientorilla', senaatintori: 'Senaatintorilla', ruoholahti: 'Ruoholahdessa', kauppatori: 'Kauppatorilla', katajanokka: 'Katajanokalla', lasipalatsi: 'Lasipalatsilla', ooppera: 'Oopperalla', messukeskus: 'Messukeskuksessa', lansiterminaali: 'Länsiterminaalissa', eira: 'Eirassa', kapyla: 'Käpylässä', olympiaterminaali: 'Olympiaterminaalissa', hietalahti: 'Hietalahdessa', meilahti: 'Meilahdessa', arabia: 'Arabiassa', kruunuvuori: 'Kruunuvuoressa', laajasalo: 'Laajasalossa' };

const P = (en, fi) => ({ en, fi });
const DATA = [
  { id: 'd-sauna', tone: ['fun', 'risky'], at: TOWN, opens: { detour: 'd-tram' }, short: P("The brother's sauna", 'Veljen sauna'),
    text: P('My brother has a sauna in {place}. He owes me €{owe}. Bring it and half is yours.', 'Veljelläni on sauna {in}. Hän on minulle velkaa {owe} €. Tuo se, niin puolet on sinun.'),
    again: P('You! My brother says you were very polite. He owes me €{owe} again. {place}, this time.', 'Sinä! Veljeni mukaan olit oikein kohtelias. Hän on taas velkaa {owe} €. Nyt {in}.'),
    cold: P('You turned back last time. He had the towel out. He still owes me €{owe}. He is in {place} now.', 'Viimeksi käännyit takaisin. Hänellä oli jo pyyhe esillä. Velkaa on yhä {owe} €. Hän on nyt {in}.'),
    no: [P('Not today', 'Ei tänään'), P('He nods. "That is what my brother says."', 'Hän nyökkää. "Noin veljenikin aina sanoo."')],
    yes: P('He writes the address on your hand. He writes the sum under it, twice.', 'Hän kirjoittaa osoitteen käteesi. Sen alle hän kirjoittaa summan, kahdesti.'),
    ask: [P('All €{owe}, or no', 'Koko {owe} € tai ei mitään'), P('"Fine. It was never about the money." It was a bit about the money.', '"Olkoon. Ei tässä rahasta ollut kyse." Vähän oli.'), P('"Then I will go myself." He has been saying this since March.', '"Sitten menen itse." Näin hän on sanonut maaliskuusta asti.')],
    word: P('A message. "He has cleaned the sauna. He never cleans the sauna. €{cut}."', 'Viesti. "Hän on siivonnut saunan. Hän ei koskaan siivoa saunaa. {cut} €."'),
    back: P('A message. "Shame. He had it in his hand."', 'Viesti. "Harmi. Rahat olivat jo kädessä."'),
    place: { text: P('Top bench, 85 degrees. The brother has the money up there with him.', 'Ylälaude, 85 astetta. Veljellä on rahat siellä ylhäällä.'), options: [
      { label: P('Take it and go', 'Ota rahat ja mene'), say: P('The notes are warm and a little damp. So is the handshake.', 'Setelit ovat lämpimiä ja vähän kosteita. Niin on kädenpuristuskin.') },
      { label: P('One round of steam', 'Yhdet löylyt'), time: 300, say: P('You throw the water. He throws in a bit extra, for the company.', 'Sinä heität löylyä. Hän heittää vähän ylimääräistä, seurasta.') },
      { label: P('Swim, leave the parcel', 'Uimaan, paketti jää'), time: 60, odds: 'usually', win: P('He bet you would not go in. You went in. The parcel waited like a good dog.', 'Hän löi vetoa, ettet mene. Sinä menit. Paketti odotti kuin kiltti koira.'), lose: P('The parcel left with a man in a towel. They are all men in towels.', 'Paketti lähti pyyhkeisen miehen mukaan. Täällä kaikki ovat pyyhkeisiä miehiä.') }] } },

  { id: 'd-tram', shut: true, tone: ['fun', 'risky'], at: TOWN, opens: { perk: 'towel' }, short: P('The sauna tram', 'Saunaratikka'),
    text: P('The brother again. "The sauna is on a tram now. It is in {place}, and it is hot. €{cut} if you open a window."', 'Taas se veli. "Sauna on nyt ratikassa. Se on {in}, ja siellä on kuuma. {cut} €, jos avaat ikkunan."'),
    again: P('"It is a proper line now," says the brother. "Line 0. It is in {place}. €{cut} for the window."', '"Se on nyt ihan oikea linja", veli sanoo. "Linja 0. Se on {in}. Ikkunasta {cut} €."'),
    cold: P('"They are still in there," says the brother. "{place}. €{cut} for the window."', '"Ne ovat siellä yhä", veli sanoo. "{place}. Ikkunasta {cut} €."'),
    no: [P('Let them steam', 'Antaa heidän hautua'), P('"They have water," he says. Mostly to himself.', '"Onhan niillä vettä", hän sanoo. Lähinnä itselleen.')],
    yes: P('He gives you a window handle. It is warm.', 'Hän antaa sinulle ikkunankahvan. Se on lämmin.'),
    ask: [P('Hazard pay: €{owe}', 'Vaaralisä: {owe} €'), P('"Fine. The passengers had a whip-round. In towels."', '"Olkoon. Matkustajat keräsivät kolehdin. Pyyhkeisiin."'), P('"Then they stay warm," he says, and rings off.', '"Pysyvätpähän lämpiminä", hän sanoo ja sulkee puhelimen.')],
    word: P('A message. "€{cut}. They have started singing. It is not a good sign."', 'Viesti. "{cut} €. Ne ovat alkaneet laulaa. Se ei ole hyvä merkki."'),
    back: P('A message. "Somebody sat on the bell and the doors opened. They are sulking."', 'Viesti. "Joku istui kellon päälle ja ovet aukesivat. Nyt ne mököttävät."'),
    place: { text: P('A parked tram, steaming. Nine people in towels sit facing forward, tickets ready.', 'Pysäköity ratikka höyryää. Yhdeksän pyyhkeistä istuu kasvot menosuuntaan, liput valmiina.'), options: [
      { label: P('Open the window', 'Avaa ikkuna'), say: P('Nine people sigh. The nearest one stamps your ticket and pays you.', 'Yhdeksän huokausta. Lähin leimaa lippusi ja maksaa.') },
      { label: P('Ride one stop', 'Aja yksi pysäkinväli'), time: 300, say: P('Nobody speaks. The tram has not moved since 1959. At the stop, they all tip you.', 'Kukaan ei puhu. Ratikka ei ole liikkunut vuoden 1959 jälkeen. Pysäkillä kaikki antavat tippiä.') },
      { label: P('Parcel on the top bench', 'Paketti ylälauteelle'), time: 60, odds: 'usually', win: P('Lightly smoked. The whole bench tips you for the smell.', 'Kevyesti savustettu. Koko laude antaa tippiä tuoksusta.'), lose: P('It was cardboard. It is now a very good löyly.', 'Se oli pahvia. Nyt se on erittäin hyvät löylyt.') }] } },

  { id: 'd-clock', tone: ['fun', 'risky'], at: ['rautatientori', 'lasipalatsi', 'kamppi'], opens: { detour: 'd-wedding' }, short: P('The man under the clock', 'Mies kellon alla'),
    text: P('A woman, not looking at you. "There is a man with flowers under the clock at {place}. Tell him I am not coming. €{cut}."', 'Nainen, joka ei katso sinuun. "Kellon alla on mies ja kukat, {in}. Sano, etten tule. {cut} €."'),
    again: P('The woman, nearly looking at you. "He is under a clock again. {place}. Tell him I am only late. €{cut}."', 'Nainen, joka melkein katsoo sinuun. "Hän on taas kellon alla, {in}. Sano, että olen vain myöhässä. {cut} €."'),
    cold: P('"He is still there," says the woman. "{place}. I can see him from the tram. €{cut}."', '"Hän on siellä yhä", nainen sanoo. "{place}. Näen hänet ratikasta. {cut} €."'),
    no: [P('Not my message', 'Ei minun viestini'), P('"No," she says. "That is what I should have said. In 1994."', '"Ei", hän sanoo. "Noin minunkin olisi pitänyt sanoa. Vuonna 1994."')],
    yes: P('"Be kind," she says. "Or be quick."', '"Ole kiltti", hän sanoo. "Tai ole nopea."'),
    ask: [P('€{owe}, it is sad news', '{owe} €, uutinen on surullinen'), P('"It is," she says, and pays for the sadness.', '"Niin on", hän sanoo ja maksaa surustakin.'), P('"Then he can wait," she says. "He is good at it."', '"Sitten hän saa odottaa", nainen sanoo. "Sen hän osaa."')],
    word: P('She rings. "He has sat down. €{cut}. He never sits down."', 'Nainen soittaa. "Hän on istuutunut. {cut} €. Hän ei koskaan istu."'),
    back: P('She rings. "Leave it. I will be late myself."', 'Nainen soittaa. "Anna olla. Myöhästyn sitten itse."'),
    place: { text: P('Six people are waiting under the clock. One has flowers. They have been flowers for some time.', 'Kellon alla odottaa kuusi ihmistä. Yhdellä on kukat. Ne ovat olleet kukkia jo pitkään.'), options: [
      { label: P('Tell him', 'Kerro hänelle'), say: P('"She says that every year," says Olavi. He pays you, and goes on waiting.', '"Noin hän sanoo joka vuosi", Olavi sanoo. Hän maksaa ja jatkaa odottamista.') },
      { label: P('Wait with him a bit', 'Odota hetki hänen kanssaan'), time: 240, say: P('It is easier with two. "The clock is four minutes slow," he says. "I never told her."', 'Kaksin se on helpompaa. "Kello jätättää neljä minuuttia", hän sanoo. "En ole kertonut hänelle."') },
      { label: P('Hold the flowers for him', 'Pidä hänen kukkiaan'), time: 60, odds: 'maybe', win: P('She was at the corner, not leaving. He runs. The money was in the flower paper.', 'Nainen oli kulmalla eikä lähtenyt. Olavi juoksee. Rahat olivat kukkapaperissa.'), lose: P('You hold the flowers. He holds the parcel. He sees her, and runs: he is giving her {contents}.', 'Sinulla on kukat, hänellä paketti. Hän näkee naisen ja juoksee. Lahja on {contents}.') }] } },

  { id: 'd-wedding', shut: true, tone: ['fun', 'risky'], at: ['senaatintori', 'kauppatori'], rare: 2, opens: { perk: 'bouquet' }, short: P('The Cathedral steps', 'Tuomiokirkon portaat'),
    text: P('Olavi, in a suit from 1994. "She came. The Cathedral steps, by {place}. We have no witness. €{cut}?"', 'Olavi, puku vuodelta 1994. "Hän tuli. Tuomiokirkon portaat, pysäkki {place}. Todistaja puuttuu. {cut} €?"'),
    again: P('Olavi and Aino. "It went so well that we are doing it again. {place}. €{cut}?"', 'Olavi ja Aino. "Se meni niin hyvin, että menemme uudestaan. {place}. {cut} €?"'),
    cold: P('Olavi, the same suit. "The priest went for coffee. He is back now. {place}. €{cut}?"', 'Olavi, sama puku. "Pappi kävi kahvilla. Nyt hän on palannut. {place}. {cut} €?"'),
    no: [P('Wish them luck', 'Toivota onnea'), P('"We have had the luck," he says. "It is the witness we are short of."', '"Onnea meillä jo oli", hän sanoo. "Todistaja tässä puuttuu."')],
    yes: P('"You are the only person who knows us both," he says.', '"Olet ainoa, joka tuntee meidät molemmat", hän sanoo.'),
    ask: [P('€{owe}, and cake', '{owe} € ja kakkua'), P('"And cake," says Olavi. He had not thought of cake.', '"Ja kakkua", Olavi sanoo. Kakkua hän ei ollut ajatellut.'), P('"We will ask the tour group," he says. He looks at the tour group.', '"Kysymme turistiryhmältä", hän sanoo. Hän katsoo turistiryhmää.')],
    word: P('Olavi rings. "She has looked at her watch. €{cut}."', 'Olavi soittaa. "Hän vilkaisi kelloaan. {cut} €."'),
    back: P('Olavi rings. "A gull signed it. It is fine."', 'Olavi soittaa. "Lokki allekirjoitti. Ei hätää."'),
    place: { text: P('Forty-seven steps, one couple, and a tour group that thinks this is included. "Rings?" says the priest, to you.', '47 askelmaa, yksi pari ja turistiryhmä, joka luulee tämän kuuluvan hintaan. "Sormukset?" pappi kysyy sinulta.'), options: [
      { label: P('Sign and go', 'Allekirjoita ja mene'), say: P('Married, thirty years and four minutes late. Your name is on it.', 'Naimisissa, kolmekymmentä vuotta ja neljä minuuttia myöhässä. Paperissa on sinun nimesi.') },
      { label: P('Stay for the vows', 'Jää kuulemaan valat'), time: 300, say: P('"If anyone objects," says the priest. A gull objects. It goes on for some time.', '"Jos joku vastustaa", pappi sanoo. Lokki vastustaa. Siinä menee hetki.') },
      { label: P('Give them the parcel', 'Anna heille paketti'), sell: 3, say: P('Aino opens it: {contents}. "It is what we always wanted," she says, and looks at Olavi.', 'Aino avaa sen: {contents}. "Juuri tätä olemme aina halunneet", hän sanoo ja katsoo Olavia.') }] } },

  { id: 'd-dog', tone: ['fun', 'risky', 'scary'], at: HOMES, opens: { perk: 'nose' }, short: P('The dog', 'Koira'),
    text: P('A dog sits down next to you. Its collar says: "I live in {place}. €{cut} if I come home."', 'Koira istuu viereesi. Pannassa lukee: "Asun {in}. {cut} €, jos tulen kotiin."'),
    again: P('The dog. It has been waiting at this stop for you. It has moved to {place}. €{cut}, says the collar.', 'Koira. Se on odottanut sinua tällä pysäkillä. Se on muuttanut. "{place}, {cut} €", lukee pannassa.'),
    cold: P('The dog. It looks at you for a while. "{place}," says the collar. "€{cut}. All the way, this time."', 'Koira. Se katsoo sinua hetken. "{place}", lukee pannassa. "{cut} €. Tällä kertaa perille asti."'),
    no: [P('Leave it a ticket', 'Jätä sille lippu'), P('It takes the ticket and waits for the next tram. It has done this before.', 'Se ottaa lipun ja jää odottamaan seuraavaa ratikkaa. Se on tehnyt tämän ennenkin.')],
    yes: P('It gets up before you do.', 'Se nousee ennen sinua.'),
    ask: [P('Ring: €{owe}?', 'Soita: {owe} €?'), P('"Oh, all right," says the phone. "But it chooses the seat."', '"No, olkoon", puhelin sanoo. "Mutta se valitsee paikan."'), P('"Then it can walk," says the phone. The dog has heard, and walks.', '"Sitten se saa kävellä", puhelin sanoo. Koira kuuli ja kävelee.')],
    word: P('The dog looks at the clock, then at you. The phone rings: "€{cut}. It gets worried."', 'Koira katsoo kelloa ja sitten sinua. Puhelin soi: "{cut} €. Se alkaa huolestua."'),
    back: P('The dog stays on. It knows the way. It was only being polite.', 'Koira jää kyytiin. Se osaa kyllä. Se oli vain kohtelias.'),
    place: { text: P('The door opens before you ring. "Him again," says the woman, and looks for her purse.', 'Ovi aukeaa ennen kuin soitat. "Taas se", nainen sanoo ja etsii kukkaroa.'), options: [
      { label: P('Hand over the dog', 'Luovuta koira'), say: P('The dog goes in without looking back. Professionals never do.', 'Koira menee sisään katsomatta taakseen. Ammattilaiset eivät koskaan katso.') },
      { label: P('Tell her where it was', 'Kerro, missä se kävi'), time: 240, say: P('She wants every stop. She writes them down. She pays by the stop.', 'Hän haluaa joka pysäkin. Hän kirjoittaa ne ylös. Hän maksaa pysäkeittäin.') },
      { label: P('Let it carry the parcel', 'Anna sen kantaa paketti'), odds: 'usually', win: P('Three floors, both hands free. She has never seen it work before.', 'Kolme kerrosta, molemmat kädet vapaina. Nainen ei ole ennen nähnyt sen tekevän töitä.'), lose: P('It has buried it. It will not say where. It looks very pleased.', 'Se on haudannut paketin. Se ei kerro minne. Se on hyvin tyytyväinen.') }] } },

  { id: 'd-gull', tone: ['fun', 'risky'], at: HARBOUR, opens: { perk: 'lawyer' }, short: P('The gull', 'Lokki'),
    text: P('A man with one shoe. "The gull in {place} has the other one. It is about a sandwich, in 2019. €{cut}."', 'Mies, yksi kenkä. "Lokki vei toisen. Se on nyt {in}. Riita koskee voileipää vuodelta 2019. {cut} €."'),
    again: P('The man, two shoes, no hat. "It is the gull. {place}. €{cut}. It asked for you."', 'Sama mies, kaksi kenkää, ei hattua. "Se lokki. {place}. {cut} €. Se kysyi sinua."'),
    cold: P('The man with one shoe. "It saw you turn back. It told the others. {place}. €{cut}."', 'Yksikenkäinen mies. "Se näki, kun käännyit takaisin. Se kertoi muille. {place}. {cut} €."'),
    no: [P('Buy new shoes', 'Osta uudet kengät'), P('"It knows where I buy them," he says.', '"Se tietää, mistä ostan ne", hän sanoo.')],
    yes: P('"Let it speak first," he says.', '"Anna sen puhua ensin", hän sanoo.'),
    ask: [P('€{owe}, danger money', '{owe} €, vaararahaa'), P('"Yes," he says at once. That is when you begin to worry.', '"Sopii", hän sanoo heti. Siinä kohtaa alat huolestua.'), P('"The gull asked for less," he says.', '"Lokki pyysi vähemmän", hän sanoo.')],
    word: P('He rings. "There are two gulls now. €{cut}."', 'Mies soittaa. "Niitä on nyt kaksi. {cut} €."'),
    back: P('A feather lands on your bag. It does not feel like an accident.', 'Laukullesi laskeutuu sulka. Se ei tunnu vahingolta.'),
    place: { text: P('It is standing on a café table, on the shoe. Everybody has moved one table away. The waiter calls it sir.', 'Se seisoo kahvilan pöydällä, kengän päällä. Kaikki ovat siirtyneet pöydän verran. Tarjoilija teitittelee sitä.'), options: [
      { label: P('Swap it for a bun', 'Vaihda se pullaan'), say: P('One cinnamon bun, one shoe. The waiter asks you not to look back.', 'Yksi korvapuusti, yksi kenkä. Tarjoilija pyytää, ettet katso taaksesi.') },
      { label: P('Sit down opposite', 'Istu vastapäätä'), time: 240, say: P('It moves the shoe one centimetre. That is an opening offer. You settle over the second bun.', 'Se siirtää kenkää sentin. Se on avaustarjous. Sovitte toisen pullan kohdalla.') },
      { label: P('Gull guards the parcel', 'Lokki vahtii pakettia'), odds: 'maybe', win: P('Nobody goes near it. Three people pay you to be let past.', 'Kukaan ei mene lähelle. Kolme ihmistä maksaa päästäkseen ohi.'), lose: P('It has taken the parcel to Suomenlinna. That was the grudge.', 'Se vei paketin Suomenlinnaan. Siitä kaunasta oli kyse.') }] } },

  { id: 'd-redi', tone: ['fun', 'risky', 'scary'], at: ['kalasatama'], rare: 4, opens: { perk: 'coin' }, short: P('The Redi car park', 'Redin parkkihalli'),
    text: P('"My husband went into the Redi car park on Tuesday. {place}. Could you look? €{cut}." It is Thursday.', '"Mieheni meni tiistaina Redin parkkihalliin. {place}. Voisitko katsoa? {cut} €." Nyt on torstai.'),
    again: P('"Veikko went back for the car," she says. "Redi, {place}. €{cut}. He took sandwiches."', '"Veikko meni hakemaan autoa", nainen sanoo. "Redi, {place}. {cut} €. Hän otti eväät."'),
    cold: P('"He saw you turn back, from a window," she says. "There are no windows. Redi, {place}. €{cut}."', '"Hän näki ikkunasta, kun käännyit", nainen sanoo. "Siellä ei ole ikkunoita. Redi, {place}. {cut} €."'),
    no: [P('He will find a door', 'Kyllä hän oven löytää'), P('"That is what he said," she says.', '"Noin hänkin sanoi", nainen sanoo.')],
    yes: P('"A blue anorak," she says. "And, by now, a beard."', '"Sininen anorakki", nainen sanoo. "Ja tähän mennessä parta."'),
    ask: [P('€{owe}, I know P2', '{owe} €, tunnen P2:n'), P('"Nobody knows P2," she says. But she pays.', '"P2:ta ei tunne kukaan", nainen sanoo. Mutta hän maksaa.'), P('"Nobody knows P2," she says, and asks somebody else.', '"P2:ta ei tunne kukaan", nainen sanoo ja kysyy joltakulta muulta.')],
    word: P('She rings. "He has sent a photo of a wall. €{cut}. It is a new wall."', 'Nainen soittaa. "Hän lähetti kuvan seinästä. {cut} €. Se on uusi seinä."'),
    back: P('She rings. "He says he can hear a tram. It is a start."', 'Nainen soittaa. "Hän sanoo kuulevansa ratikan. Se on alku."'),
    place: { text: P('Level P2. Every door leads to P2. A man in a blue anorak sits on a trolley, quite calm. "Are you the exit?"', 'Taso P2. Joka ovi vie tasolle P2. Sinianorakkinen mies istuu ostoskärryssä, aivan rauhassa. "Oletko sinä uloskäynti?"'), options: [
      { label: P('Point at the green sign', 'Osoita vihreää kylttiä'), say: P('He pays you in parking coins and walks the other way. You did what you could.', 'Hän maksaa parkkikolikoilla ja lähtee toiseen suuntaan. Teit minkä voit.') },
      { label: P('Lead him out', 'Johdata hänet ulos'), time: 300, say: P('You follow the trolleys. The trolleys know. Outside, his wife asks him about the milk.', 'Seuraatte ostoskärryjä. Kärryt tietävät. Ulkona vaimo kysyy maidosta.') },
      { label: P('Go back in for his car', 'Palaa hakemaan auto'), time: 60, odds: 'maybe', win: P('It was on P2. He tips like a man who has seen daylight.', 'Se oli tasolla P2. Hän antaa tippiä kuin päivänvalon nähnyt mies.'), lose: P('You find the car. Now you cannot find the parcel. Somewhere on P2: {contents}.', 'Löydät auton. Nyt et löydä pakettia. Jossain tasolla P2: {contents}.') }] } },

  { id: 'd-cat', tone: ['scary'], at: STAIRS, opens: { perk: 'nerve' }, mood: 'notice', short: P('The fourth floor', 'Neljäs kerros'),
    text: P('A woman in front of you, without turning round. "Feed my cat. {place}, fourth floor. €{cut}. Do not take the lift."', 'Nainen edessäsi, kääntymättä. "Ruoki kissani. {place}, neljäs kerros. {cut} €. Älä mene hissillä."'),
    again: P('The same coat, the same back. "It liked you. {place}, fourth floor. €{cut}. Still not the lift."', 'Sama takki, sama selkä. "Se piti sinusta. {place}, neljäs kerros. {cut} €. Ei vieläkään hissillä."'),
    cold: P('The same coat, the same back. "It had set a plate for you. {place}, fourth floor. €{cut}."', 'Sama takki, sama selkä. "Se oli kattanut sinullekin. {place}, neljäs kerros. {cut} €."'),
    no: [P('I have a parcel', 'Minulla on paketti'), P('"So does the cat," she says.', '"Niin on kissallakin", nainen sanoo.')],
    yes: P('"What lift?" you ask. "There is no lift," she says. "That is why."', '"Mikä hissi?" kysyt. "Hissiä ei ole", nainen sanoo. "Siksi juuri."'),
    ask: [P('€{owe}, at this hour', '{owe} €, tähän aikaan'), P('"It said you would ask," she says.', '"Se sanoi, että kysyisit", nainen sanoo.'), P('"Then it will come down," she says. You would rather it did not.', '"Sitten se tulee alas", nainen sanoo. Mieluummin ei.')],
    word: P('Your phone lights up. A photo of a plate, getting cold. €{cut}.', 'Puhelimesi syttyy. Kuva lautasesta, joka jäähtyy. {cut} €.'),
    back: P('Somewhere above you, a small door closes.', 'Jossain yläpuolellasi sulkeutuu pieni ovi.'),
    place: { mood: 'notice', text: P('Fourth floor. The cat has eaten. It is sitting on one of the two chairs, and there is a plate for you.', 'Neljäs kerros. Kissa on syönyt. Se istuu toisella tuolilla. Toisen edessä on lautanen sinulle.'), options: [
      { label: P('Take the money and go', 'Ota rahat ja mene'), say: P('It was under the plate. The cat watches you count it, and you count it again, correctly.', 'Ne olivat lautasen alla. Kissa katsoo, kun lasket. Lasket uudestaan, oikein.') },
      { label: P('Sit down and eat', 'Istu ja syö'), time: 300, say: P('It is very good. You do not ask who made it. The cat looks modest.', 'Se on oikein hyvää. Et kysy, kuka sen teki. Kissa näyttää vaatimattomalta.') },
      { label: P('Take the lift down', 'Mene hissillä alas'), odds: 'maybe', win: P('Straight down. The doors say good night. The money on the floor is folded into a small cat.', 'Suoraan alas. Ovet toivottavat hyvää yötä. Lattialla on rahaa, taiteltuna pieneksi kissaksi.'), lose: P('It opens on the street. Your arms are empty. Up on four, somebody is unwrapping {contents}.', 'Ovi aukeaa kadulle. Sylisi on tyhjä. Neljännessä joku avaa pakettia: {contents}.') }] } },

  { id: 'd-office', tone: ['scary'], at: OFFICES, opens: { detour: 'd-screen' }, mood: 'notice', short: P('The office light', 'Toimiston valo'),
    text: P('The light is on in my office in {place}. I work alone. Turn it off. There is €{cut} on the desk.', 'Toimistossani palaa valo, {in}. Olen siellä ainoa työntekijä. Sammuta se. Pöydällä on {cut} €.'),
    again: P('The light is on again. It is a different office, in {place}. It is still mine. €{cut}, same desk.', 'Valo palaa taas. Se on eri toimisto, {in}. Se on silti minun. {cut} €, sama pöytä.'),
    cold: P('"You did not come," he says. "Somebody did." The light is on in {place}. €{cut}, same desk.', '"Sinä et tullut", hän sanoo. "Joku tuli." Valo palaa {in}. {cut} €, sama pöytä.'),
    no: [P('Leave it on', 'Jätä se päälle'), P('"That is what it wants," he says, and buttons his coat.', '"Sitä se haluaakin", hän sanoo ja napittaa takkinsa.')],
    yes: P('He gives you the key. He does not ask for it back.', 'Hän antaa sinulle avaimen. Hän ei pyydä sitä takaisin.'),
    ask: [P('€{owe}, at night', '{owe} €, yölisä'), P('"It is on the desk already," he says. You had not said a number yet.', '"Se on jo pöydällä", hän sanoo. Et ollut vielä sanonut summaa.'), P('"Never mind," he says, looking past you. "It is off now."', '"Ei sitten", hän sanoo ja katsoo ohitsesi. "Nyt se sammui."')],
    word: P('A message from his number. "€{cut}. It has found the kettle."', 'Viesti hänen numerostaan. "{cut} €. Se löysi vedenkeittimen."'),
    back: P('A message from his number. "It has gone home." He is still at the stop, without a phone.', 'Viesti hänen numerostaan. "Se lähti kotiin." Mies seisoo yhä pysäkillä, ilman puhelinta.'),
    place: { mood: 'notice', text: P('The light is off. The money is on the desk. The chair is warm.', 'Valo on sammunut. Rahat ovat pöydällä. Tuoli on lämmin.'), options: [
      { label: P('Take it and go', 'Ota rahat ja mene'), say: P('The light comes on behind you. You do not turn round. Good.', 'Valo syttyy takanasi. Et käänny. Hyvä.') },
      { label: P('Check the kitchen', 'Tarkista keittiö'), time: 240, say: P('A second envelope, with your name on it. The kettle has just boiled.', 'Toinen kirjekuori, ja siinä sinun nimesi. Vesi on juuri kiehunut.') },
      { label: P('Sit down for a minute', 'Istu hetkeksi'), time: 60, odds: 'maybe', win: P('The top drawer opens by itself. It is payday.', 'Ylälaatikko aukeaa itsestään. On palkkapäivä.'), lose: P('You get up. The parcel is on the other side of the glass, leaving.', 'Nouset. Paketti on lasin toisella puolella, lähdössä.') }] } },

  { id: 'd-screen', shut: true, tone: ['scary'], at: HARBOUR, opens: { perk: 'thermos' }, mood: 'notice', short: P('The man with the thermos', 'Termosmies'),
    text: P('The timetable screen says: "{place}. €{cut}. Come alone." Then it says the next tram is in two minutes.', 'Aikataulunäytöllä lukee: "{place}. {cut} €. Tule yksin." Sitten siinä lukee, että ratikka tulee kahden minuutin päästä.'),
    again: P('The timetable screen says your name. Then: "{place}. €{cut}. He has made more cocoa."', 'Aikataulunäytöllä lukee nimesi. Sitten: "{place}. {cut} €. Hän on keittänyt lisää kaakaota."'),
    cold: P('The timetable screen says: "{place}. €{cut}. The cocoa is cold. He is not angry."', 'Aikataulunäytöllä lukee: "{place}. {cut} €. Kaakao jäähtyi. Hän ei ole vihainen."'),
    no: [P('Read the timetable', 'Lue aikataulua'), P('It is only a timetable now. It looks disappointed.', 'Nyt se on pelkkä aikataulu. Se näyttää pettyneeltä.')],
    yes: P('The screen says: "Thank you." It has never said that to anybody.', 'Näytöllä lukee: "Kiitos." Sellaista siinä ei ole ennen lukenut.'),
    ask: [P('Tap it: €{owe}?', 'Napauta: {owe} €?'), P('It thinks. "OK," it says, in the font for delays.', 'Se miettii. "OK", siinä lukee, myöhästymisten fontilla.'), P('It says: "Cancelled."', 'Siinä lukee: "Peruttu."')],
    word: P('The screen at this stop knows you too. "€{cut}. He can see your tram."', 'Tämänkin pysäkin näyttö tuntee sinut. "{cut} €. Hän näkee ratikkasi."'),
    back: P('The screen says: "Cancelled." Then, smaller: "By you."', 'Näytöllä lukee: "Peruttu." Sitten pienemmällä: "Sinun toimestasi."'),
    place: { mood: 'notice', text: P('A man with a thermos. "You came," he says. He looks more surprised than you are.', 'Mies ja termospullo. "Sinä tulit", hän sanoo. Hän on yllättyneempi kuin sinä.'), options: [
      { label: P('Take it and leave', 'Ota rahat ja lähde'), say: P('He waves until you cannot see him. Then a little longer.', 'Hän vilkuttaa, kunnes et enää näe häntä. Sitten vielä hetken.') },
      { label: P('Share the thermos', 'Juo kupillinen'), time: 300, say: P('It is cocoa. It is very good cocoa. Somehow this is worse.', 'Se on kaakaota. Se on erittäin hyvää kaakaota. Jotenkin se on pahempaa.') },
      { label: P('Swap parcels with him', 'Vaihda paketteja'), odds: 'maybe', win: P('His is full of money. Then he gives you yours back. "I only wanted to hold it."', 'Hänen pakettinsa on täynnä rahaa. Sitten hän antaa omasi takaisin. "Halusin vain pitää sitä."'), lose: P('His is empty. He is on the last metro, with yours, waving.', 'Hänen pakettinsa on tyhjä. Hän on viimeisessä metrossa sinun pakettisi kanssa ja vilkuttaa.') }] } },
];
// What the first visit can open besides another errand: perks for the draft that
// bend the detours' own rules (the rest are missions.js PERKS that exist already).
export const DETOUR_PERKS = {
  towel:   { name: P('A towel of your own', 'Oma pyyhe'), line: P('staying for more takes half the time', 'lisäajan jääminen vie puolet ajasta'), apply: s => { s.mods.stay = 0.5; } },
  bouquet: { name: P('The bouquet', 'Hääkimppu'), line: P('one more stranger will ask', 'yksi tuntematon lisää pyytää palvelusta'), apply: s => { if (s.errands != null) s.errands++; } },
  nose:    { name: P("The dog's nose", 'Koiran kuono'), line: P('the first parcel you lose is found', 'ensimmäinen kadonnut paketti löytyy'), apply: s => { s.mods.found = 1; } },
  lawyer:  { name: P('A gull for a lawyer', 'Lokki asianajajana'), line: P('asking for all of it works more often', 'koko summan pyytäminen onnistuu useammin'), apply: s => { s.mods.ask = 0.2; } },
};
// THE MULTIPLES of the cut: the door, the stay, and the parcel at risk by its odds
export const TIMES = { stay: 1.5, usually: 2, maybe: 3 };

const en = x => (x && typeof x === 'object' && 'en' in x && 'fi' in x ? x.en : Array.isArray(x) ? x.map(en) : x);
const option = o => ({ label: en(o.label), time: o.time || 0, ...(o.odds ? { tier: 'special', risk: { odds: o.odds, win: { cut: TIMES[o.odds], say: en(o.win) }, lose: { lost: true, say: en(o.lose) } } }
  : o.sell ? { tier: 'special', sellCut: o.sell, say: en(o.say) } : { cut: o.time ? TIMES.stay : 1, say: en(o.say) }) });
// what journey.js reads: the English, in the deck's own shape
export const DETOURS = DATA.map(d => ({ id: d.id, shut: !!d.shut, tone: d.tone, at: d.at, rare: d.rare || 1, opens: d.opens, mood: d.mood || 'opportunity', short: en(d.short),
  text: en(d.text), again: en(d.again), cold: en(d.cold), no: { label: en(d.no[0]), say: en(d.no[1]) }, yes: en(d.yes), ask: { label: en(d.ask[0]), win: en(d.ask[1]), lose: en(d.ask[2]) }, word: en(d.word), back: en(d.back),
  place: { mood: d.place.mood || 'opportunity', text: en(d.place.text), options: d.place.options.map(option) } }));
// what lang.js reads: every pair, [english, finnish], placeholders and all
export const LINES = (() => { const out = [], walk = x => { if (!x || typeof x !== 'object') return; if ('en' in x && 'fi' in x) out.push([x.en, x.fi]); else Object.values(x).forEach(walk); }; walk(DATA); walk(DETOUR_PERKS); return out; })();
// what is said when the dog's nose finds a lost parcel
export const FOUND_LINE = P('Something wet touches your hand. The dog has your parcel. It always had it.', 'Jokin märkä koskettaa kättäsi. Koiralla on pakettisi. Sillä oli se koko ajan.');
export const FOUND = FOUND_LINE.en; LINES.push([FOUND_LINE.en, FOUND_LINE.fi]);
