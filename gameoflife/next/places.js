// Every place in 2.0: how high it stands, what it is true about, and which of
// the 1.0 pieces tell the longer story. `sky` follows your own hour, and `air` is
// the weather that may pass. Adding a place is one entry here.
import { Blossoms, Tern, Whale, Stars, Cairn } from './scenes.js';
import { Pond, Snow } from './scenes-quiet.js';
import { City } from './scenes-city.js';
import { Mist, Berry, Ice, Murmur } from './scenes-north.js';
import { Goose, Tree, Storm } from './scenes-farm.js';
import { Eel, Seam, Tide } from './scenes-slow.js';
import { Balloon, Beetle } from './scenes-road.js';
import { Flies, Sauna } from './scenes-warm.js';
import { Web, Moss } from './scenes-small.js';
import { Moons, Letter } from './scenes-far.js';

export const PLACES = [
  { id: 'petal', at: Blossoms, high: 1, when: ['spring'], sky: 2, air: ['rain'], old: ['hanami', 'maple'],
    name: { en: 'Blossoms', fi: 'Kirsikankukat', ja: '花見' }, true: { en: 'Full bloom lasts|barely a week.', fi: 'Täysi kukinta kestää|vain noin viikon.', ja: '満開は、|一週間ほど。' } },
  { id: 'wind', at: Tern, high: 2, when: ['summer', 'autumn'], old: ['tern'],
    name: { en: 'The wind', fi: 'Tuuli', ja: '風' }, true: { en: 'Arctic to Antarctic|and back, every year.', fi: 'Joka vuosi pohjoisen|jäiltä etelän jäille.', ja: '毎年、北の果てから|南の果てまで。' } },
  { id: 'whale', at: Whale, high: 0, when: [], old: ['whale'],
    name: { en: 'The whale', fi: 'Valas', ja: '鯨' }, true: { en: 'One whale feeds|the deep for decades.', fi: 'Yksi valas ruokkii|pohjaa vuosikymmeniä.', ja: '一頭が何十年も、|海の底を養う。' } },
  { id: 'stars', at: Stars, high: 2, when: ['winter'], old: ['stars', 'trace', 'gears'],
    name: { en: 'North', fi: 'Pohjoinen', ja: '北' }, true: { en: 'It guided ships|for centuries.', fi: 'Se ohjasi laivoja|vuosisatojen ajan.', ja: '何百年も、|船をみちびいた。' } },
  { id: 'cairn', at: Cairn, high: 1, when: ['autumn'], air: ['snow', 'fog', 'rain'], old: ['cairn', 'aqueduct'],
    name: { en: 'The cairn', fi: 'Kivikasa', ja: '積み石' }, true: { en: 'Only balance|holds it up.', fi: 'Vain tasapaino|pitää sen pystyssä.', ja: '支えているのは、|つりあいだけ。' } },
  { id: 'mist', at: Mist, high: 1, when: ['autumn', 'spring'], old: ['wait', 'seed'],
    name: { en: 'The mist', fi: 'Sumu', ja: '霧' }, true: { en: 'You did nothing.|It was enough.', fi: 'Et tehnyt mitään.|Se riitti.', ja: '何もしなかった。|それでよかった。' } },
  { id: 'berry', at: Berry, high: 1, when: ['summer'], sky: 1, air: ['rain'], old: ['berry', 'cloud', 'hedge'],
    name: { en: 'Blueberries', fi: 'Mustikat', ja: 'ブルーベリー' }, true: { en: 'Some for you,|some for the thrush.', fi: 'Osa sinulle,|osa rastaalle.', ja: 'あなたの分と、|ツグミの分。' } },
  { id: 'ice', at: Ice, high: 0, when: ['winter'], old: ['ice'],
    name: { en: 'The ice', fi: 'Jää', ja: '氷' }, true: { en: 'The ice kept|every winter.', fi: 'Jää säilytti|joka talven.', ja: '氷は、すべての|冬をおぼえている。' } },
  { id: 'murmur', at: Murmur, high: 1, when: ['winter', 'autumn'], air: ['fog'], old: ['murmur', 'glass'],
    name: { en: 'Starlings', fi: 'Kottaraiset', ja: 'ムクドリ' }, true: { en: 'No one leads. Each|watches six or seven.', fi: 'Ei johtajaa. Kukin|seuraa 6–7 lähintä.', ja: '先頭はいない。|見るのは六、七羽。' } },
  { id: 'city', at: City, high: 1, when: ['winter', 'autumn'], old: ['plate'],
    name: { en: 'City lights', fi: 'Kaupungin valot', ja: '街あかり' }, true: { en: 'They were there|all along.', fi: 'Ne olivat siellä|koko ajan.', ja: 'ずっと、|そこにあった。' } },
  { id: 'pond', at: Pond, high: 1, when: ['spring', 'summer'], air: ['rain'], old: ['forest'],
    name: { en: 'Frog pond', fi: 'Sammakkolampi', ja: '蛙の池' }, true: { en: 'It was only waiting|for you to stop.', fi: 'Se vain odotti,|että pysähdyt.', ja: '止まるのを、|待っていた。' } },
  { id: 'snow', at: Snow, high: 1, when: ['winter'], old: ['lichen'],
    name: { en: 'First snow', fi: 'Ensilumi', ja: '初雪' }, true: { en: 'It grew|as it fell.', fi: 'Se kasvoi|pudotessaan.', ja: '落ちながら、|育っていた。' } },
  { id: 'goose', at: Goose, high: 1, when: ['spring', 'summer'], sky: 2, air: ['rain'], old: [],
    name: { en: 'The goose', fi: 'Hanhi', ja: 'ガチョウ' }, true: { en: 'It was only|guarding them.', fi: 'Se vain|vartioi niitä.', ja: '守っていた|だけだった。' } },
  { id: 'tree', at: Tree, high: 1, when: ['autumn'], air: ['snow', 'rain'], ground: 176, old: ['pando'],
    name: { en: 'One tree', fi: 'Yksi puu', ja: '一本の木' }, true: { en: '47,000 trunks.|One tree.', fi: '47 000 runkoa.|Yksi puu.', ja: '幹は四万七千。|木は、一本。' } },
  { id: 'storm', at: Storm, high: 1, when: ['summer'], old: ['lightning'],
    name: { en: 'The storm', fi: 'Ukkonen', ja: '雷' }, true: { en: 'Three seconds|for each kilometre.', fi: 'Kolme sekuntia|kilometriä kohti.', ja: '三秒で、|一キロ。' } },
  { id: 'eel', at: Eel, high: 0, when: ['autumn'], old: ['eel'],
    name: { en: 'The eel', fi: 'Ankerias', ja: 'うなぎ' }, true: { en: 'No one has seen|them spawn at sea.', fi: 'Kukaan ei ole nähnyt|niiden kutevan.', ja: '海での産卵を、|だれも見ていない。' } },
  { id: 'seam', at: Seam, high: 3, when: ['winter'], old: ['seam', 'cup'],
    name: { en: 'The gold seam', fi: 'Kultasauma', ja: '金継ぎ' }, true: { en: 'The break is part|of the bowl now.', fi: 'Särö on nyt|osa kulhoa.', ja: '割れたことも、|器のうち。' } },
  { id: 'tide', at: Tide, high: 1, when: [], air: ['rain', 'fog'], old: ['downhill'],
    name: { en: 'The tide', fi: 'Vuorovesi', ja: '潮' }, true: { en: 'On most shores,|twice a day.', fi: 'Useimmilla rannoilla|kahdesti päivässä.', ja: 'たいていの岸で、|一日に二度。' } },
  { id: 'balloon', at: Balloon, high: 1, when: ['autumn', 'summer'], old: ['tether'],
    name: { en: 'The balloon', fi: 'Kuumailmapallo', ja: '気球' }, true: { en: 'First to fly: a sheep,|a duck, a rooster.', fi: 'Ensilento: lammas,|ankka ja kukko.', ja: '最初に飛んだのは、|羊と鴨と雄鶏。' } },
  { id: 'beetle', at: Beetle, high: 1, when: [], old: [],
    name: { en: 'The beetle', fi: 'Lantakuoriainen', ja: 'フンコロガシ' }, true: { en: 'It keeps straight|by the Milky Way.', fi: 'Linnunrata pitää|sen suunnassa.', ja: '天の川を見て、|まっすぐ進む。' } },
  { id: 'flies', at: Flies, high: 1, when: ['summer'], old: [],
    name: { en: 'Fireflies', fi: 'Tulikärpäset', ja: 'ホタル' }, true: { en: 'Each only watches|the lights nearby.', fi: 'Kukin katsoo vain|lähimpiä valoja.', ja: 'それぞれが、近くの|光を見ているだけ。' } },
  { id: 'sauna', at: Sauna, high: 1, when: ['winter', 'autumn'], old: [],
    name: { en: 'Sauna', fi: 'Sauna', ja: 'サウナ' }, true: { en: 'Löyly, the steam,|once meant spirit.', fi: 'Löyly tarkoitti|ennen henkeä.', ja: '湯気「ロウリュ」は、|昔は魂のこと。' } },
  { id: 'web', at: Web, high: 1, when: ['autumn', 'summer'], old: [],
    name: { en: 'The web', fi: 'Seitti', ja: 'クモの巣' }, true: { en: 'Many spiders eat|the old web first.', fi: 'Moni hämähäkki syö|ensin vanhan verkon.', ja: '古い巣を食べてから、|張り直すクモも多い。' } },
  { id: 'moons', at: Moons, high: 0, when: ['winter'], old: ['dots'],
    name: { en: 'Four moons', fi: 'Neljä kuuta', ja: '四つの月' }, true: { en: 'Galileo saw this|in January 1610.', fi: 'Galilei näki tämän|tammikuussa 1610.', ja: 'ガリレオが見た、|1610年1月の空。' } },
  { id: 'moss', at: Moss, high: 1, when: ['spring', 'autumn'], old: [],
    name: { en: 'In the moss', fi: 'Sammalessa', ja: '苔のなか' }, true: { en: 'A water bear can wait|years for the rain.', fi: 'Karhukainen odottaa|sadetta vuosiakin.', ja: 'クマムシは何年でも、|雨を待てる。' } },
  { id: 'letter', at: Letter, high: 1, when: [], old: [],
    name: { en: 'The letter', fi: 'Pulloposti', ja: '瓶の手紙' }, true: { en: 'One was found|after 131 years.', fi: 'Yksi löytyi vasta|131 vuoden päästä.', ja: '131年後に、|見つかった瓶もある。' } },
];
const DARK = ['stars', 'city', 'pond', 'murmur', 'tide', 'storm', 'beetle', 'flies', 'sauna', 'moons']; // these belong to the evening, and lean towards it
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
