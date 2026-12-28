// Toko Move v6.8 — THE ONE BEFORE YOU: what the twelve tell you after eleven.
//
// NIGHT has said it since v4.3 without ever explaining it: "Nobody has seen the last courier. Good shoes,
// though." After eleven the same twelve open the same doors, and each knew the courier who had this job
// before you. Three parts a person, like their stories by day, kept apart from those (`nightKey`). The third
// part is what they know, and ANSWER of them make the answer: the app IS the last courier.
//
// Any order, so no line leans on somebody else's. Creepy but funny, never gory (DESIGN.md §12), and nothing
// here refuses or costs the box. Pure: no DOM, no imports. [English, Finnish] everywhere.
const P = (en, fi) => [en, fi];
export const NIGHT_DOORS = {
  shopkeeper: { who: P('Riikka, sitting in the dark shop', 'Riikka, joka istuu pimeässä kaupassa'), story: [
    P('"The one before you bought one tulip every night. For the parcel, they said. So it has something to look at."', '"Se edellinen osti joka yö yhden tulppaanin. Paketille, hän sanoi. Jotta sillä olisi jotain katsottavaa."'),
    P('"One night nobody came. I kept the tulip for a week. Then you walked in, in the same jacket."', '"Yhtenä yönä ei tullut ketään. Säästin tulppaania viikon. Sitten sinä kävelit sisään samassa takissa."'),
    P('"I had an order on Monday. One tulip, to an office desk. The card said: from me, to me. I know that handwriting."', '"Maanantaina tuli tilaus. Yksi tulppaani toimiston pöydälle. Kortissa luki: minulta minulle. Tunnen sen käsialan."')] },
  docker: { who: P('Mirja, on the night watch', 'Mirja, yövahdissa'), story: [
    P('"You walk like the last one. Quietly. I used to think nobody was wearing the shoes."', '"Kävelet kuin se edellinen. Hiljaa. Luulin aina, ettei kengissä ollut ketään."'),
    P('"I got them a ticket to Tallinn. One way. They cried, and set an alarm so they would not be late."', '"Hankin hänelle lipun Tallinnaan. Menolipun. Hän itki ja pani herätyksen, ettei myöhästyisi."'),
    P('"The ship left without them. The money for the ticket was paid back, to an office. Sixth floor."', '"Laiva lähti ilman häntä. Lipun hinta palautettiin johonkin toimistoon. Kuudenteen kerrokseen."')] },
  student: { who: P('Oona, who has not slept', 'Oona, joka ei ole nukkunut'), story: [
    P('"I have every message the last courier ever sent me. For my thesis. Mostly for my thesis."', '"Minulla on tallessa joka viesti, jonka se edellinen lähetti. Gradua varten. Enimmäkseen."'),
    P('"They always wrote \'nearly there\'. Even from the stairs. Even from inside my flat, once."', '"Hän kirjoitti aina \'melkein perillä\'. Rappusistakin. Kerran jopa eteisestäni."'),
    P('"I compared them with your app. Same commas. Same \'nearly there\'. My professor has asked me to stop."', '"Vertasin viestejä sovellukseesi. Samat pilkut. Sama \'melkein perillä\'. Professori pyysi minua lopettamaan."')] },
  'new-parent': { who: P('Jari, walking the baby to sleep', 'Jari, joka kävelyttää vauvaa uneen'), story: [
    P('"She never cried when the last one came. She does not cry at you, either. She only stares at the jacket."', '"Hän ei koskaan itkenyt, kun se edellinen tuli. Ei hän itke sinuakaan. Hän vain tuijottaa takkia."'),
    P('"We walk all night, she and I. There is one lit window. She waves at it, every time."', '"Kävelemme yöt, hän ja minä. Yksi ikkuna on aina valaistu. Hän vilkuttaa sille joka kerta."'),
    P('"Tonight the window waved back. Sixth floor. Then the light went off, very politely."', '"Tänä yönä ikkuna vilkutti takaisin. Kuudes kerros. Sitten valo sammui, hyvin kohteliaasti."')] },
  pensioner: { who: P('Anneli, who sees it all from her window', 'Anneli, joka näkee ikkunastaan kaiken'), story: [
    P('"The last one looked so cold. I knitted them a cardigan. Yellow, so the trams would see it."', '"Se edellinen näytti aina palelevan. Neuloin hänelle villatakin. Keltaisen, jotta ratikat näkisivät."'),
    P('"They wore it under the jacket. You could see one yellow cuff. Show me yours. No. Good."', '"Hän piti sitä takin alla. Yksi keltainen hihansuu näkyi. Näytä omasi. Ei ole. Hyvä."'),
    P('"I saw that cuff again. Someone was closing a curtain, up on the sixth floor. I waved. I know my own knitting."', '"Näin sen hihansuun taas. Joku veti verhon kiinni kuudennessa kerroksessa. Tunnen kyllä omat silmukkani."')] },
  nurse: { who: P('Tuomas, on his break', 'Tuomas, tauolla'), story: [
    P('"The last courier had terrible knees. Stairs, all night, for years. How are yours?"', '"Sillä edellisellä lähetillä oli kamalat polvet. Portaita joka yö, vuosikausia. Miten omasi voivat?"'),
    P('"They asked if a knee can be handed back. As a joke. They laughed for much too long."', '"Hän kysyi, voiko polven palauttaa. Vitsillä. Hän nauroi aivan liian pitkään."'),
    P('"The knee doctor had a message. \'Much better, thank you. I sit down now. I sit down all the time.\'"', '"Polvilääkäri sai viestin. \'Paljon parempi, kiitos. Nykyään istun. Istun koko ajan.\'"')] },
  musician: { who: P('Viljo, who plays to an empty square', 'Viljo, joka soittaa tyhjälle aukiolle'), story: [
    P('"The one before you whistled. Always the same four notes. I have them in my left hand now."', '"Se edellinen vihelsi. Aina samat neljä säveltä. Nyt ne ovat jääneet vasempaan käteeni."'),
    P('"I asked what the song was. \'It is not a song,\' they said. \'It is what I hear when I try to sleep.\'"', '"Kysyin, mikä kappale se on. \'Ei se ole kappale\', hän sanoi. \'Sen minä kuulen, kun yritän nukkua.\'"'),
    P('"Your phone. Just now. Play that again? Four notes. They have only made it a little shorter."', '"Puhelimesi. Äsken. Soita se uudestaan? Neljä säveltä. Sitä on vain vähän lyhennetty."')] },
  office: { who: P('Seppo, still at work', 'Seppo, yhä töissä'), story: [
    P('"I am not here. If they ask, I went home at five. The last courier always said they had not seen me."', '"En ole täällä. Jos joku kysyy, lähdin viideltä. Se edellinen sanoi aina, ettei nähnyt minua."'),
    P('"Your app has the sixth floor. One desk. The lamp is never off. They take in a lot of soup."', '"Kuudes kerros on sinun sovelluksesi. Yksi pöytä. Lamppu ei sammu koskaan. Sinne menee paljon keittoa."'),
    P('"I went up. By the door there was a pair of shoes. Good ones, very quiet. Worn right through."', '"Kävin siellä. Oven vieressä oli kenkäpari. Hyvät kengät, hyvin hiljaiset. Puhki kuluneet."')] },
  grandfather: { who: P('Urho, in a towel, at this hour', 'Urho, pyyhkeessä, tähän aikaan'), story: [
    P('"I got the last one into the sauna once. They kept the jacket on. And the bag."', '"Sain sen edellisen kerran saunaan. Takki pysyi päällä. Ja laukku."'),
    P('"The phone rang on the top bench. They put it in the bucket. It rang in the bucket."', '"Puhelin soi ylälauteella. Hän pani sen kiuluun. Se soi kiulussa."'),
    P('"In the end they answered it. All forty of them. \'Somebody has to write back,\' they said, and got dressed."', '"Lopulta hän vastasi. Kaikkiin neljäänkymmeneen. \'Jonkun on vastattava\', hän sanoi ja lähti pukeutumaan."')] },
  teenager: { who: P('Nella, who should be asleep', 'Nella, jonka pitäisi jo nukkua'), story: [
    P('"The last courier never told Mum I was up. They just said: eat something warm. Every time."', '"Se edellinen ei ikinä kertonut äidille, että valvoin. Hän sanoi vain: syö jotain lämmintä. Joka kerta."'),
    P('"I wrote to your app at three in the morning. It is not a robot. A robot does not sigh in writing."', '"Kirjoitin sovelluksellesi aamukolmelta. Se ei ole robotti. Robotti ei huokaise kirjallisesti."'),
    P('"I asked who it was. It typed for ages. Then: \'Eat something warm.\' I did not sleep after that."', '"Kysyin, kuka siellä on. Se kirjoitti pitkään. Sitten tuli: \'Syö jotain lämmintä.\' En nukkunut sen jälkeen."')] },
  artist: { who: P('Kaarlo, painting with the lights off', 'Kaarlo, joka maalaa valot sammutettuina'), story: [
    P('"I painted the last courier. They could not stand still. So it is mostly a painting of a door."', '"Maalasin sen edellisen lähetin. Hän ei osannut seistä paikallaan. Siksi siinä on lähinnä ovi."'),
    P('"Then somebody bought it, through your app. No name. They paid in small change. Tips, I would say."', '"Sitten joku osti sen sovelluksesi kautta. Ilman nimeä. Pikkurahalla. Sanoisin, että tipeillä."'),
    P('"I have seen where it hangs. Sixth floor. The sign says: courier of the month. Every month."', '"Olen nähnyt, missä se roikkuu. Kuudennessa kerroksessa. Kyltissä lukee: kuukauden lähetti. Joka kuukausi."')] },
  twins: { who: P('Aku and Ilmari, whispering', 'Aku ja Ilmari, kuiskaten'), story: [
    P('"The last courier asked us how to be in two places at once. We said: easy. Have a brother."', '"Se edellinen kysyi, miten voi olla kahdessa paikassa yhtä aikaa. Sanoimme: helppoa. Hanki veli."'),
    P('"One of us did a shift for them. In the jacket. Nobody noticed. The app wrote: which one are you?"', '"Toinen meistä teki hänen vuoronsa. Siinä takissa. Kukaan ei huomannut. Sovellus kysyi: kumpi sinä olet?"'),
    P('"They showed us page nine. \'A courier who is never late will be taken indoors.\' How late are you, usually?"', '"Hän näytti meille sivun yhdeksän. \'Lähetti, joka ei koskaan myöhästy, otetaan sisälle.\' Kuinka usein sinä myöhästyt?"')] },
};
export const ANSWER = 5;   // this many have told you everything, and you know (measured: test/before.mjs)
export const nightKey = id => `${id}@night`;
export const NIGHT_KEYS = Object.keys(NIGHT_DOORS).map(nightKey);
// how many of the twelve have told you all of it, from what is kept
export const toldBefore = (doors, parts = 3) => NIGHT_KEYS.filter(k => (doors?.[k] | 0) >= parts).length;
export const ASKS = { ask: P('Ask who came before you', 'Kysy, kuka kävi ennen sinua'), again: P('Ask for the rest of it', 'Kysy loput'), last: P('the whole of it, and a thing for good', 'koko juttu ja pysyvä tavara') };
export const BEFORE_NAME = P('The one before you', 'Se edellinen');
export const beforeLine = n => n >= ANSWER ? P('The last courier was never late, so they were taken indoors. They write the app now. They still ask about your knees.', 'Edellinen lähetti ei koskaan myöhästynyt, joten hänet otettiin sisälle. Nyt hän kirjoittaa sovellusta. Hän kysyy yhä polvistasi.')
  : n ? P('The last courier never left town. There is a light on, up on the sixth floor.', 'Edellinen lähetti ei koskaan lähtenyt kaupungista. Kuudennessa kerroksessa palaa valo.') : P('Somebody had this job before you. Same jacket.', 'Jollakulla oli tämä työ ennen sinua. Samanlainen takki.');
// and once you know, the app stops pretending
export const BEFORE_NOTES = [
  P('It is only me. Wear something on your head.', 'Minä tässä vain. Pane jotain päähän.'),
  P('I did this one in eleven minutes once. Do not try.', 'Vein tämän kerran yhdessätoista minuutissa. Älä yritä.'),
  P('Be a little late tonight. Please. For your own sake.', 'Myöhästy tänään vähän. Ole kiltti. Itsesi takia.'),
  P('The third step creaks. It always did.', 'Kolmas porras narisee. Niin aina.'),
  P('Eat something warm.', 'Syö jotain lämmintä.'),
  P('I can see your tram from up here. Wave.', 'Näen ratikkasi täältä ylhäältä. Vilkuta.'),
];
export const BEFORE_LINES = [...Object.values(NIGHT_DOORS).flatMap(d => [d.who, ...d.story]), ...Object.values(ASKS), BEFORE_NAME, beforeLine(0), beforeLine(1), beforeLine(ANSWER), ...BEFORE_NOTES];
