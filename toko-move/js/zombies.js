// Toko Move v4.5 — THE ZOMBIES. Owner, DESIGN.md §5: after the reveal it gets darker, "including addict-type
// zombies"; §12: "both" (cards and the board), and "the addicts are just an easy stereotype"; 2026-12-25:
// "Zombies are the drug addicts".
//
// So they are the addicts, and they are why the box ticks: they sold their parts to the app, for one good night.
// They would like them back. They are slow, tired and mostly polite; the joke is on the night and on the app,
// never on them for being ill. No drug is named, shown or taken, and nobody is hurt.
//
// ON THE BOARD: once the lid is open (secrets.js, REVEALED) a crowd stands at a stop, on the map from the first
// job. It walks to where the box is going, a stop at a time, slower than a tram: be there first, or meet them. Every way that would run into it says so
// before you choose, and it is worked out, never drawn: the same clock moves them for the button and for the shift.
// MET, they are a card, and then they lose the scent. Twice a night at the most.
//
// Pure: no DOM. [English, Finnish] everywhere.
import { REVEALED, TOLD } from './secrets.js?v=2';
const P = (en, fi) => [en, fi];
const o = (label, say, more = {}) => ({ label, say, time: 0, ...more }), sp = { tier: 'special' }, very = { tier: 'very' };
const risk = (odds, win, wsay, lose, lsay) => ({ risk: { odds, win: { ...win, say: wsay }, lose: { ...lose, say: lsay } } });
const Z = (id, en, fi, ...opts) => ({ id, text: P(en, fi), opts });

export const STEP_S = 9 * 60, REST_S = 12 * 60, MOST = 2;   // a stop's walk; how long they have lost you; meetings a night

// their own secret, a step a night: what they want, and why
export const STORY = [
  Z('zombie1', 'The stop is full of people who do not move. They all lean. One opens an eye. "Is it ticking?"', 'Pysäkki on täynnä ihmisiä, jotka eivät liiku. Kaikki ovat kallellaan. Yksi avaa silmän. "Tikittääkö se?"',
    o(P('Go round them', 'Kierrä heidät'), P('They turn their heads as you pass. Slowly. All of them, the same way.', 'He kääntävät päätään, kun kuljet ohi. Hitaasti. Kaikki samaan suuntaan.'), { time: 60 }),
    o(P('Walk straight through', 'Kävele suoraan läpi'), P('', ''), risk('usually', {}, P('Nobody wakes. Somebody says "bless you".', 'Kukaan ei herää. Joku sanoo "terveydeksi".'), { time: 150 }, P('Halfway in, they all wake up. They want to help you carry.', 'Puolivälissä kaikki heräävät. He haluavat auttaa kantamisessa.'))),
    o(P('Say it is a clock', 'Sano, että se on kello'), P('"Mine ticked like that," says a woman. She gives you five euros to look after it.', '"Minunkin tikitti noin", sanoo nainen. Hän antaa viisi euroa, jotta pidät siitä huolta.'), { time: 20, cash: 5, ...sp })),
  Z('zombie2', 'A man without shoes puts his ear to your bag. "That is Timo\'s," he says. "I would know it anywhere."', 'Kengätön mies painaa korvansa laukkuusi. "Tuo on Timon", hän sanoo. "Tunnistaisin sen missä vain."',
    o(P('Ask who Timo is', 'Kysy, kuka on Timo'), P('He points. Timo waves. Timo is a little pale, and very, very calm.', 'Hän osoittaa. Timo vilkuttaa. Timo on vähän kalpea ja hyvin, hyvin rauhallinen.'), { time: 50 }),
    o(P('Take your bag and run', 'Nappaa laukku ja juokse'), P('', ''), risk('usually', {}, P('They come after you. You could have walked.', 'He lähtevät perään. Olisit voinut kävellä.'), { time: 140 }, P('You run into nine more of them. They are pleased to have company.', 'Juokset päin yhdeksää muuta. He ilahtuvat seurasta.'))),
    o(P('Let Timo listen too', 'Anna Timonkin kuunnella'), P('Timo listens for a while. "It sounds happy," he says. He carries your bag to the kerb.', 'Timo kuuntelee hetken. "Se kuulostaa onnelliselta", hän sanoo. Hän kantaa laukkusi reunakivelle.'), { time: 40, pay: 1.3, ...sp })),
  Z('zombie3', '"We sold them," they say, more or less together. "One good night each. Can we have them back?"', '"Me myimme ne", he sanovat, suunnilleen yhtä aikaa. "Yhdestä hyvästä yöstä. Saisimmeko ne takaisin?"',
    o(P('Say it is too late', 'Sano, että on myöhäistä'), P('"The app said that too," they say. They walk you to the kerb anyway.', '"Niin sanoi sovelluskin", he sanovat. He saattavat sinut silti reunakivelle.'), { time: 30 }),
    o(P('Ask what they got for them', 'Kysy, mitä he saivat'), P('"Forty euros and a free ride." They all nod. "We walked home." They give you some of it.', '"Neljäkymppiä ja ilmaisen kyydin." Kaikki nyökkäävät. "Kävelimme kotiin." He antavat siitä sinullekin.'), { time: 50, cash: 6 }),
    o(P('Open the lid for a minute', 'Avaa kansi hetkeksi'), P('Nobody takes anything. They say hello, one at a time. Somebody tucks it in.', 'Kukaan ei ota mitään. He tervehtivät yksi kerrallaan. Joku peittelee sen.'), { time: 90, pay: 1.6, ...very })),
];
export const NAME = P('The zombies', 'Zombit');
export const zombieLine = n => n >= TOLD ? P('They sold their parts to the app, for one good night. They want them back.', 'He myivät osansa sovellukselle, yhdestä hyvästä yöstä. He haluavat ne takaisin.')
  : P('They always know where the box is going. They are slow, and many.', 'He tietävät aina, minne laatikko menee. He ovat hitaita, ja heitä on paljon.');

// and who else is awake, any night after
export const MET = [
  Z('zshoe', 'A zombie offers you a shoe for three euros. It is a good shoe. You look down.', 'Zombi myy sinulle kengän kolmella eurolla. Se on hyvä kenkä. Katsot alas.',
    o(P('Buy your shoe', 'Osta kenkäsi'), P('He thanks you for your custom. He has the other one as well.', 'Hän kiittää kaupoista. Hänellä on se toinenkin.'), { cash: -3 }),
    o(P('Run after him', 'Juokse perään'), P('', ''), risk('maybe', {}, P('He is not fast. Nobody here is fast.', 'Hän ei ole nopea. Kukaan täällä ei ole nopea.'), { time: 120 }, P('He is not fast. You have one shoe.', 'Hän ei ole nopea. Sinulla on yksi kenkä.'))),
    o(P('Offer him your sock', 'Tarjoa hänelle sukkaasi'), P('He looks at the sock for a long time. He gives you change.', 'Hän katsoo sukkaa pitkään. Hän antaa sinulle vaihtorahaa.'), { time: 20, cash: 4, ...sp })),
  Z('ztwo', '"Two euros for the tram," says a man. The tram is behind him. It has been there since Thursday.', '"Kaksi euroa ratikkaan", sanoo mies. Ratikka on hänen takanaan. Se on ollut siinä torstaista.',
    o(P('Give him two euros', 'Anna kaksi euroa'), P('He puts it in a tin marked TRAM. The tin is very heavy.', 'Hän panee sen purkkiin, jossa lukee RATIKKA. Purkki on hyvin painava.'), { cash: -2, pay: 1.1 }),
    o(P('Say you have no cash', 'Sano, ettei ole käteistä'), P('He takes out a card reader. "Contactless is fine," he says.', 'Hän ottaa esiin maksupäätteen. "Lähimaksu käy", hän sanoo.'), { time: 40 }),
    o(P('Ask where he is going', 'Kysy, minne hän on menossa'), P('"Nowhere. But I am saving for it." He tips you nine euros.', '"En minnekään. Mutta säästän siihen." Saat yhdeksän euroa tippiä.'), { time: 40, cash: 9, ...sp })),
  Z('zlean', 'A woman leans further than is possible. She has been falling over since ten o\'clock.', 'Nainen nojaa pidemmälle kuin on mahdollista. Hän on ollut kaatumassa kello kymmenestä.',
    o(P('Prop her up', 'Nosta hänet pystyyn'), P('"Thank you, Mother," she says, asleep, and starts to lean the other way.', '"Kiitos, äiti", hän sanoo unissaan ja alkaa kallistua toiseen suuntaan.'), { time: 50, pay: 1.05 }),
    o(P('Duck under her', 'Kumarru hänen alitseen'), P('', ''), risk('usually', {}, P('You get through. It is like a very low bridge.', 'Pääset läpi. Se on kuin hyvin matala silta.'), { time: 130 }, P('She arrives.', 'Hän on perillä.'))),
    o(P('Put a traffic cone beside her', 'Pane hänen viereensä liikennekartio'), P('A man from the city pays you six euros for the cone. He does not mention the woman.', 'Kaupungin mies maksaa kartiosta kuusi euroa. Naista hän ei mainitse.'), { time: 30, cash: 6, ...sp })),
  Z('zbike', 'A zombie wants ten euros for a bicycle. The owner is still on it.', 'Zombi myy polkupyörää kympillä. Omistaja istuu yhä sen selässä.',
    o(P('Say it is not his', 'Sano, ettei se ole hänen'), P('"Nothing is," he says. It is the wisest thing you hear all night.', '"Ei mikään ole", hän sanoo. Viisaampaa et kuule koko yönä.'), { time: 20 }),
    o(P('Buy it', 'Osta se'), P('The owner is delighted. He gives you a lift to the corner, and keeps the bicycle.', 'Omistaja ilahtuu. Hän heittää sinut kulmalle ja pitää pyörän.'), { cash: -10, pay: 1.5 }),
    o(P('Ask the owner', 'Kysy omistajalta'), P('"I have been sold four times tonight," he says. He gives you a share.', '"Minut on myyty tänään neljästi", hän sanoo. Hän antaa sinulle osuuden.'), { time: 20, cash: 8, ...sp })),
  Z('zbuy', 'Nine zombies have put their money together. "Thirty-one euros and a tooth. For the parcel."', 'Yhdeksän zombia on pannut rahansa yhteen. "Kolmekymmentäyksi euroa ja hammas. Siitä paketista."',
    o(P('Say no', 'Sano ei'), P('They count it again. It is still thirty-one. It is still a tooth.', 'He laskevat uudestaan. Se on yhä kolmekymmentäyksi. Se on yhä hammas.'), { time: 40 }),
    o(P('Sell it to them', 'Myy se heille'), P('They open it there and then. There is a small cheer. Then there is chewing.', 'He avaavat sen siinä paikassa. Kuuluu pieni hurraus. Sitten kuuluu pureskelua.'), { sell: 31 }),
    o(P('Take only the tooth', 'Ota vain hammas'), P('There is a van that buys those. Six euros.', 'Eräs pakettiauto ostaa niitä. Kuusi euroa.'), { time: 20, cash: 6, ...sp })),
  Z('zmint', 'They are all standing round something small on the ground, in silence. It is a mint.', 'Kaikki seisovat hiljaa jonkin pienen ympärillä. Se on pastilli.',
    o(P('Tiptoe past it', 'Hiivi sen ohi'), P('"Careful," they whisper. "It is asleep."', '"Varovasti", he kuiskaavat. "Se nukkuu."'), { time: 30 }),
    o(P('Say it is only a mint', 'Sano, että se on vain pastilli'), P('', ''), risk('maybe', { cash: 7 }, P('"We know," they say. "We had a bet on who would tell us."', '"Tiedämme", he sanovat. "Löimme vetoa siitä, kuka sen kertoo."'), { time: 130 }, P('There is a silence. Then nine people tell you about their childhoods.', 'Tulee hiljaista. Sitten yhdeksän ihmistä kertoo sinulle lapsuudestaan.'))),
    o(P('Eat the mint', 'Syö pastilli'), P('Nobody breathes. Then they clap. Your breath is fresh until morning.', 'Kukaan ei hengitä. Sitten he taputtavat. Hengityksesi on raikas aamuun asti.'), { time: 20, pay: 1.3, ...sp })),
  Z('zmum', 'A zombie holds out his phone. "It is my mum. Say I am at work."', 'Zombi ojentaa puhelimensa. "Äiti soittaa. Sano, että olen töissä."',
    o(P('Say he is at work', 'Sano, että hän on töissä'), P('"He was always a good boy," she says. He looks at his feet. He has one.', '"Hän on aina ollut kiltti poika", äiti sanoo. Poika katsoo jalkojaan. Niitä on yksi.'), { time: 60, pay: 1.15 }),
    o(P('Give it back', 'Anna puhelin takaisin'), P('"She heard you breathing," he says. "She says to wear a hat."', '"Hän kuuli hengityksesi", mies sanoo. "Hän käskee käyttää pipoa."'), { time: 20 }),
    o(P('Say you are his boss', 'Sano olevasi hänen pomonsa'), P('She asks for a raise. She is very good. You end up being paid eight euros.', 'Äiti pyytää palkankorotusta. Hän on hyvin taitava. Lopulta sinä saat kahdeksan euroa.'), { time: 50, cash: 8, ...sp })),
  Z('zqueue', 'They are all holding queue numbers, as if at the chemist\'s. Somebody hands you 45.', 'Kaikilla on kädessä vuoronumero, kuin apteekissa. Joku ojentaa sinulle numeron 45.',
    o(P('Wait for your turn', 'Odota vuoroasi'), P('"45!" You get a mug of hot blueberry soup. Nobody knows who runs this.', '"45!" Saat mukillisen kuumaa mustikkakeittoa. Kukaan ei tiedä, kuka tätä pyörittää.'), { time: 80, pay: 1.2 }),
    o(P('Push in', 'Etuile'), P('', ''), risk('maybe', {}, P('Nobody minds. Nobody has minded since 2009.', 'Ketään ei haittaa. Ketään ei ole haitannut sitten vuoden 2009.'), { time: 130 }, P('They all queue up behind you. You seem to be in charge now.', 'Kaikki asettuvat jonoon taaksesi. Näytät nyt olevan vastuussa.'))),
    o(P('Call out a number', 'Huuda jokin numero'), P('"300!" A man weeps for joy. He gives you seven euros.', '"300!" Mies itkee ilosta. Hän antaa sinulle seitsemän euroa.'), { time: 20, cash: 7, ...sp })),
];
// what the app calls them, with a job
export const ZOMBIE_NOTES = [
  P('Former suppliers in the area. Do not return items.', 'Entisiä tavarantoimittajia liikkeellä. Älä palauta mitään.'),
  P('We do not say zombie. We say “lapsed customer”.', 'Emme sano zombi. Sanomme ”passiivinen asiakas”.'),
  P('They are slower than you. Just.', 'He ovat hitaampia kuin sinä. Niukasti.'),
  P('If they cry, that is not in your job description.', 'Jos he itkevät, se ei kuulu toimenkuvaasi.'),
];
export const ZOMBIE_TIP = P('Zombies walk to where the box is going. See the map.', 'Zombit kävelevät sinne, minne laatikko menee. Katso karttaa.');

const cardOf = (d, secret = null) => ({ id: d.id, arc: 'mob', tone: ['scary'], where: 'stop', mood: 'warning', icon: 'zombie', mob: true, ...(secret ? { secret } : {}), ...(d.opts.some(x => x.sell) ? { sale: true } : {}), text: d.text[0],
  options: d.opts.map(({ label, say, risk: r, ...x }) => ({ label: label[0], ...(r ? { risk: { odds: r.odds, win: { ...r.win, say: r.win.say[0] }, lose: { ...r.lose, say: r.lose.say[0] } } } : { say: say[0] }), ...x })) });
export const storyCard = n => STORY[n] ? cardOf(STORY[n], { id: 'zombies', step: n + 1 }) : null;
export const metCards = () => MET.map(d => cardOf(d));

// ── where they are ──
const hash = x => { let h = 2166136261; for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const nextTo = new WeakMap();
// stops a walk or one length of track apart: they keep to the pavement and the rails
function around(net) { let m = nextTo.get(net); if (m) return m; m = new Map([...net.nodes.keys()].map(id => [id, new Set()])); const join = (a, b) => { m.get(a).add(b); m.get(b).add(a); };
  for (const l of net.lines) for (let i = 1; i < l.nodes.length; i++) join(l.nodes[i - 1], l.nodes[i]); for (const w of net.walks) join(w.a, w.b); nextTo.set(net, m); return m; }
export function stepsFrom(net, id) { const m = around(net), d = new Map([[id, 0]]), q = [id]; for (const a of q) for (const b of m.get(a)) if (!d.has(b)) { d.set(b, d.get(a) + 1); q.push(b); } return d; }
// the next stop of a shortest way there (the first by name, of two as short)
const towards = (net, a, b) => { const d = stepsFrom(net, b); return a === b ? a : [...around(net).get(a)].filter(x => d.get(x) === d.get(a) - 1).sort()[0] || a; };
const FAR = 3;
const farFrom = (net, at, key) => { const d = stepsFrom(net, at), top = Math.min(FAR, Math.max(...d.values())), l = [...d].filter(([, n]) => n === top).map(([id]) => id).sort(); return l[hash(key) % l.length]; };
// a night's crowd, or none: only once the box has been opened
export function mobFor(net, s) { return s.run.skin === 'night' && !s.run.mission && (s.secrets?.order | 0) >= REVEALED ? { at: farFrom(net, s.at, `mob:${s.seed}`), due: STEP_S, met: 0, here: false } : null; }
// where they stand `until` a moment of the shift, walking towards `to` all the way
export function walked(net, m, until, to) { let { at, due } = m; while (due <= until) { at = towards(net, at, to); due += STEP_S; } return { ...m, at, due }; }
// where the box is going, and they know the address; a sealed parcel's nobody knows, so they follow you
export const aim = s => (s.job && !(s.job.sealed && !s.job.sealed.revealed) ? s.job.to : s.at);
// is this way one that ends among them? Told before it is chosen, by the clock that will move them
export const waits = (net, s, o) => !!s.mob && !!o && o.kind !== 'back' && walked(net, s.mob, s.clock + o.price, aim(s)).at === (o.to || s.at);
// who they are this time: their own story first, a step a night, then anybody you have not met this shift
export function whoNow(s) { const n = s.secrets?.zombies | 0; if (!s.mob.met && n < TOLD) return storyCard(n); const l = metCards().filter(c => !s.used.has(c.id)); return l[hash(`met:${s.seed}:${s.mob.met}`) % l.length]; }
// and then they have lost you, for a while; the second time, for tonight
export function lose(net, s) { const met = s.mob.met + 1; s.mob = met >= MOST ? null : { at: farFrom(net, s.at, `lost:${s.seed}:${met}`), due: s.clock + REST_S, met, here: false }; }

export const ZOMBIE_LINES = [...[...STORY, ...MET].flatMap(d => [d.text, ...d.opts.flatMap(x => [x.label, ...(x.risk ? [x.risk.win.say, x.risk.lose.say] : [x.say])])]), NAME, zombieLine(0), zombieLine(TOLD), ...ZOMBIE_NOTES, ZOMBIE_TIP,
  P('zombies there', 'siellä on zombeja'), P('ZOMBIES', 'ZOMBIT')];
