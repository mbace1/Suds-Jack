// fi / en / ja. English is the fallback for each line, never for the whole page.
const S = {
  en: {
    title: 'CONSTRUCTION KARTS', tag: 'The road gets built while you race on it.', play: 'PLAY', press: 'Press any button',
    cup: 'The Cup', cupT: 'Four races, 24 karts, one podium', clock: 'Clock Out', clockT: 'One long road. At every gate the last four go home', trial: 'Time Trial', trialT: 'You, three juice boxes and your ghost', single: 'Single Race', singleT: 'Any track, any class', two: '2 Players', twoT: 'Split screen, side by side',
    options: 'Options', back: 'Back', next: 'Next', go: 'START', driver: 'Driver', machine: 'Machine', paint: 'Paint', p1: 'Player 1', p2: 'Player 2', cls: 'Class', track: 'Track', ready: 'Ready',
    speed: 'Speed', accel: 'Start', turn: 'Turning', weight: 'Weight', dirt: 'Dirt',
    small: 'Small Shift', day: 'Day Shift', rush: 'Rush Shift', mirror: 'Mirror', smallT: 'Gentle', dayT: 'Quick', rushT: 'Full speed', mirrorT: 'Full speed, turned around',
    groundworks: 'Groundworks', pipeworks: 'Pipeworks', grove: 'The Grove', nightshift: 'Night Shift', haul: 'The Long Haul', groundworksT: 'Down the pit, round the giant digger', pipeworksT: 'A water slide, a lake and a tower', groveT: 'Up round the giant tree, then fly', nightshiftT: 'A road of lights over the toy blocks', haulT: 'Morning to night, 4 km',
    lap: 'LAP', final: 'FINAL LAP!', start: 'GO!', built: 'NEW ROAD OPEN!', wrong: 'WRONG WAY', finish: 'FINISH!', out: 'CLOCKED OUT', left: 'left', gate: 'NEXT GATE: top', cut: 'karts left', best: 'BEST', newBest: 'NEW BEST!', incoming: 'LOOK UP!',
    pause: 'Paused', resume: 'Resume', restart: 'Start again', quit: 'Back to menu', replay: 'Watch replay', again: 'Race again', results: 'Results', points: 'points', nextRace: 'Next race', podium: 'The podium', time: 'Time', skip: 'Press to skip', replayT: 'REPLAY',
    music: 'Music', sound: 'Sound', assist: 'Hand on the wheel', autogas: 'Gas by itself', calm: 'Calm camera', quality: 'Picture', pad: 'Gas on', lang: 'Language', on: 'on', off: 'off', auto: 'auto', low: 'light', mid: 'medium', high: 'full', cross: 'Cross / A', trig: 'R2 / RT',
    how: 'How to drive', howL: ['Hold DRIFT and steer: blue, orange, violet sparks. Let go: whoosh.', 'Hold DRIFT going straight, let go: jump. Land on rails, ride arrow walls.', 'Tap DRIFT as you leave a ramp: trick, and a boost when you land.', 'Hold an item to drag it behind you: it stops what is thrown at you.', 'Alone on the road? Hold REWIND to take back your last few seconds.'],
    kGas: 'gas', kDrift: 'drift / trick', kItem: 'item', kBack: 'look back', kRew: 'rewind', kBrake: 'brake', DRIFT: 'DRIFT', ITEM: 'ITEM', REW: 'REWIND', place: ['ST', 'ND', 'RD', 'TH'], loading: 'Unpacking the boxes…', noGL: 'This game needs WebGL 2. Try another browser.',
  },
  fi: {
    tag: 'Tie rakentuu samalla kun ajat.', play: 'PELAA', press: 'Paina mitä vain', cup: 'Kuppi', cupT: 'Neljä kisaa, 24 autoa, yksi palkintokoroke', clock: 'Työpäivä päättyy', clockT: 'Yksi pitkä tie. Joka portilla neljä viimeistä lähtee kotiin', trial: 'Aika-ajo', trialT: 'Sinä, kolme mehua ja oma haamusi', single: 'Yksi kisa', singleT: 'Mikä rata vain', two: '2 pelaajaa', twoT: 'Jaettu ruutu, vierekkäin',
    options: 'Asetukset', back: 'Takaisin', next: 'Seuraava', go: 'KISAAN', driver: 'Kuski', machine: 'Kone', paint: 'Väri', p1: 'Pelaaja 1', p2: 'Pelaaja 2', cls: 'Vauhti', track: 'Rata', ready: 'Valmis', speed: 'Vauhti', accel: 'Lähtö', turn: 'Kääntyy', weight: 'Paino', dirt: 'Hiekka',
    small: 'Pikkuvuoro', day: 'Päivävuoro', rush: 'Kiirevuoro', mirror: 'Peili', smallT: 'Rauhallinen', dayT: 'Reipas', rushT: 'Täysi vauhti', mirrorT: 'Täysi vauhti, toisin päin', groundworks: 'Maansiirto', pipeworks: 'Putkityömaa', grove: 'Lehto', nightshift: 'Yövuoro', haul: 'Pitkä keikka', groundworksT: 'Alas monttuun, jättikaivurin ympäri', pipeworksT: 'Vesiliukumäki, järvi ja torni', groveT: 'Jättipuun ympäri ylös ja lentoon', nightshiftT: 'Valotie palikkakaupungin yllä', haulT: 'Aamusta yöhön, 4 km',
    lap: 'KIERROS', final: 'VIIMEINEN KIERROS!', start: 'NYT!', built: 'UUSI TIE AUKI!', wrong: 'VÄÄRÄ SUUNTA', finish: 'MAALISSA!', out: 'KOTIIN SIITÄ', left: 'jäljellä', gate: 'SEURAAVA PORTTI: parhaat', cut: 'autoa jäljellä', best: 'PARAS', newBest: 'UUSI ENNÄTYS!', incoming: 'KATSO YLÖS!', pause: 'Tauko', resume: 'Jatka', restart: 'Alusta', quit: 'Valikkoon', replay: 'Katso uusinta', again: 'Uudestaan', results: 'Tulokset', points: 'pistettä', nextRace: 'Seuraava kisa', podium: 'Palkintokoroke', time: 'Aika', skip: 'Ohita painamalla', replayT: 'UUSINTA',
    music: 'Musiikki', sound: 'Äänet', assist: 'Apukäsi rattiin', autogas: 'Kaasu itsestään', calm: 'Rauhallinen kamera', quality: 'Kuva', pad: 'Kaasu', lang: 'Kieli', on: 'päällä', off: 'pois', auto: 'auto', low: 'kevyt', mid: 'keski', high: 'täysi', cross: 'Risti / A', trig: 'R2 / RT', how: 'Näin ajetaan',
    howL: ['Pidä DRIFTI pohjassa ja käännä: siniset, oranssit, violetit kipinät. Päästä irti: vuuh.', 'Pidä DRIFTI suoraan ajaessa ja päästä: hyppy. Laskeudu kaiteelle tai nuoliseinälle.', 'Napauta DRIFTIÄ hyppyrin reunalla: temppu, ja lisävauhti alas tullessa.', 'Pidä esinettä perässäsi: se pysäyttää sinua kohti heitetyn.', 'Yksin tiellä? Pidä KELAA ja ota viime sekunnit takaisin.'],
    kGas: 'kaasu', kDrift: 'drifti / temppu', kItem: 'esine', kBack: 'katso taakse', kRew: 'kelaa', kBrake: 'jarru', DRIFT: 'DRIFTI', ITEM: 'ESINE', REW: 'KELAA', place: ['.', '.', '.', '.'], loading: 'Puretaan laatikoita…', noGL: 'Peli tarvitsee WebGL 2:n. Kokeile toista selainta.',
  },
  ja: {
    tag: '走っているあいだに、道ができていく。', play: 'あそぶ', press: 'どれかボタンをおしてね', cup: 'カップ', cupT: '4レース、24台、表彰台はひとつ', clock: 'おさきに!', clockT: '長い一本道。ゲートごとに最後の4台が帰る', trial: 'タイムアタック', trialT: 'きみとジュース3つと、じぶんのゴースト', single: '1レース', singleT: '好きなコースで', two: '2人で', twoT: '画面をわけて、となりどうし', options: 'せってい', back: 'もどる', next: 'つぎへ', go: 'スタート', driver: 'ドライバー', machine: 'マシン', paint: '色', p1: 'プレイヤー1', p2: 'プレイヤー2', cls: 'クラス', track: 'コース', ready: 'OK', speed: 'スピード', accel: 'かそく', turn: 'まがる', weight: 'おもさ', dirt: 'ダート',
    small: 'ちびシフト', day: '昼シフト', rush: 'ラッシュ', mirror: 'ミラー', smallT: 'ゆっくり', dayT: 'はやい', rushT: '全速力', mirrorT: '全速力、左右ぎゃく', groundworks: '土の現場', pipeworks: 'パイプ工場', grove: '森', nightshift: '夜の現場', haul: 'ロングロード', groundworksT: '大きな穴をぐるぐる下へ', pipeworksT: 'ウォータースライダーと湖と塔', groveT: '大きな木をのぼって、とぶ', nightshiftT: 'ブロックの街の上、光の道', haulT: '朝から夜まで4km',
    lap: 'ラップ', final: 'ファイナルラップ!', start: 'ゴー!', built: '新しい道が開通!', wrong: 'ぎゃくそう', finish: 'ゴール!', out: 'おつかれさま', left: 'のこり', gate: 'つぎのゲート: 上位', cut: '台のこり', best: 'ベスト', newBest: '新記録!', incoming: '上を見て!', pause: 'ポーズ', resume: 'つづける', restart: 'やりなおす', quit: 'メニューへ', replay: 'リプレイを見る', again: 'もう一度', results: 'けっか', points: 'ポイント', nextRace: 'つぎのレース', podium: '表彰台', time: 'タイム', skip: 'おしてスキップ', replayT: 'リプレイ',
    music: '音楽', sound: '音', assist: 'ハンドルアシスト', autogas: 'オートアクセル', calm: 'おだやかカメラ', quality: '画質', pad: 'アクセル', lang: 'ことば', on: 'オン', off: 'オフ', auto: '自動', low: '軽い', mid: '中', high: '最高', cross: '×/A', trig: 'R2/RT', how: 'あそびかた',
    howL: ['ドリフトをおしながらまがる:青、オレンジ、むらさき。はなすとダッシュ。', 'まっすぐでドリフトをためてはなす:ジャンプ。レールや矢印のかべにのれる。', 'ジャンプ台のはしでドリフトをポン:トリック。着地でダッシュ。', 'アイテムをおしっぱなしでうしろに:なげられた物をふせぐ。', 'ひとりのときは、まきもどしで数秒前へ。'],
    kGas: 'アクセル', kDrift: 'ドリフト/トリック', kItem: 'アイテム', kBack: 'うしろを見る', kRew: 'まきもどし', kBrake: 'ブレーキ', DRIFT: 'ドリフト', ITEM: 'アイテム', REW: 'もどす', place: ['位', '位', '位', '位'], loading: '箱をあけています…', noGL: 'WebGL 2が必要です。別のブラウザでためしてください。',
  },
};
export const LANGS = ['fi', 'en', 'ja'];
let cur = 'en';
export const setLang = (l) => { cur = S[l] ? l : 'en'; document.documentElement.lang = cur; };
export const lang = () => cur;
export const t = (k) => S[cur][k] ?? S.en[k] ?? k;
export const guess = () => { for (const l of navigator.languages ?? [navigator.language]) { const c = (l || '').slice(0, 2); if (S[c]) return c; } return 'en'; };
export const _S = S;
