// Every place in 2.0: how high it stands, what it is true about, and which of
// the 1.0 pieces tell the longer story. Adding a place is one entry here.
import { Blossoms, Tern, Whale, Stars, Cairn } from './scenes.js';
import { Pond, Snow } from './scenes-quiet.js';
import { City } from './scenes-city.js';
import { Mist, Berry, Ice, Murmur } from './scenes-north.js';

export const PLACES = [
  { id: 'petal', at: Blossoms, high: 1, when: ['spring'], old: ['hanami', 'maple', 'seam', 'cup'],
    name: { en: 'Blossoms', fi: 'Kirsikankukat', ja: '花見' }, true: { en: 'Full bloom lasts|barely a week.', fi: 'Täysi kukinta kestää|vain noin viikon.', ja: '満開は、|一週間ほど。' } },
  { id: 'wind', at: Tern, high: 2, when: ['summer', 'autumn'], old: ['tern', 'tether'],
    name: { en: 'The wind', fi: 'Tuuli', ja: '風' }, true: { en: 'Arctic to Antarctic|and back, every year.', fi: 'Joka vuosi pohjoisen|jäiltä etelän jäille.', ja: '毎年、北の果てから|南の果てまで。' } },
  { id: 'whale', at: Whale, high: 0, when: [], old: ['whale', 'eel'],
    name: { en: 'The whale', fi: 'Valas', ja: '鯨' }, true: { en: 'One whale feeds|the deep for decades.', fi: 'Yksi valas ruokkii|pohjaa vuosikymmeniä.', ja: '一頭が何十年も、|海の底を養う。' } },
  { id: 'stars', at: Stars, high: 2, when: ['winter'], old: ['stars', 'trace', 'gears'],
    name: { en: 'North', fi: 'Pohjoinen', ja: '北' }, true: { en: 'It guided ships|for centuries.', fi: 'Se ohjasi laivoja|vuosisatojen ajan.', ja: '何百年も、|船をみちびいた。' } },
  { id: 'cairn', at: Cairn, high: 1, when: ['autumn'], old: ['cairn', 'aqueduct'],
    name: { en: 'The cairn', fi: 'Kivikasa', ja: '積み石' }, true: { en: 'Only balance|holds it up.', fi: 'Vain tasapaino|pitää sen pystyssä.', ja: '支えているのは、|つりあいだけ。' } },
  { id: 'mist', at: Mist, high: 1, when: ['autumn', 'spring'], old: ['wait', 'seed', 'downhill'],
    name: { en: 'The mist', fi: 'Sumu', ja: '霧' }, true: { en: 'You did nothing.|It was enough.', fi: 'Et tehnyt mitään.|Se riitti.', ja: '何もしなかった。|それでよかった。' } },
  { id: 'berry', at: Berry, high: 1, when: ['summer'], old: ['berry', 'cloud', 'hedge', 'pando'],
    name: { en: 'Blueberries', fi: 'Mustikat', ja: 'ブルーベリー' }, true: { en: 'Some for you,|some for the thrush.', fi: 'Osa sinulle,|osa rastaalle.', ja: 'あなたの分と、|ツグミの分。' } },
  { id: 'ice', at: Ice, high: 0, when: ['winter'], old: ['ice', 'lightning'],
    name: { en: 'The ice', fi: 'Jää', ja: '氷' }, true: { en: 'The ice kept|every winter.', fi: 'Jää säilytti|joka talven.', ja: '氷は、すべての|冬をおぼえている。' } },
  { id: 'murmur', at: Murmur, high: 1, when: ['winter', 'autumn'], old: ['murmur', 'glass'],
    name: { en: 'Starlings', fi: 'Kottaraiset', ja: 'ムクドリ' }, true: { en: 'No one leads. Each|watches six or seven.', fi: 'Ei johtajaa. Kukin|seuraa 6–7 lähintä.', ja: '先頭はいない。|見るのは六、七羽。' } },
  { id: 'city', at: City, high: 1, when: ['winter', 'autumn'], old: ['plate', 'dots'],
    name: { en: 'City lights', fi: 'Kaupungin valot', ja: '街あかり' }, true: { en: 'They were there|all along.', fi: 'Ne olivat siellä|koko ajan.', ja: 'ずっと、|そこにあった。' } },
  { id: 'pond', at: Pond, high: 1, when: ['spring', 'summer'], old: ['forest'],
    name: { en: 'Frog pond', fi: 'Sammakkolampi', ja: '蛙の池' }, true: { en: 'It was only waiting|for you to stop.', fi: 'Se vain odotti,|että pysähdyt.', ja: '止まるのを、|待っていた。' } },
  { id: 'snow', at: Snow, high: 1, when: ['winter'], old: ['lichen'],
    name: { en: 'First snow', fi: 'Ensilumi', ja: '初雪' }, true: { en: 'It grew|as it fell.', fi: 'Se kasvoi|pudotessaan.', ja: '落ちながら、|育っていた。' } },
];
const DARK = ['stars', 'city', 'pond', 'murmur']; // these belong to the evening, and lean towards it
export const byId = id => PLACES.find(p => p.id === id);
export const TRAILER = ['petal', 'wind', 'whale', 'stars', 'cairn'].map(byId);

// A walk is three places: never met first, then longest ago, leaning to the
// season. The last one is always ground, because that is where you get off.
export function walk(met, season, rnd = Math.random, first = null, hour = new Date().getHours()) {
  const last = id => met.filter(m => m.id === id).pop()?.ts || 0;
  const rank = PLACES.map(p => ({ p, k: (last(p.id) ? 10 + last(p.id) / 1e12 * 8 : 0) - (p.when.includes(season) ? 2.5 : 0) + (DARK.includes(p.id) ? (hour >= 17 || hour < 5 ? -1.2 : 1.2) : 0) + rnd() * 3 })).sort((a, b) => a.k - b.k).map(r => r.p);
  const pick = first ? [first] : []; const end = rank.find(p => p.high === 1 && !pick.includes(p));
  for (const p of rank) if (pick.length < 2 && p !== end && !pick.includes(p)) pick.push(p);
  return [...pick, end];
}
// up and down when the world really goes that way, otherwise one becomes the other
export const join = (a, b) => a.id === 'wind' && b.id === 'whale' || a.id === 'stars' && b.id === 'cairn' ? 'down' : a.high === 1 && b.high === 2 ? 'up' : a.high === 2 && b.high === 1 ? 'land' : 'fade';
