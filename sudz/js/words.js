// Every line the game shows, in Finnish and Japanese. The English is the key and
// lives where it is used, so a line with no translation shows in English and
// nothing breaks. A plain script, before game.js, which imports nothing.
// The language: ?lang=, then the one chosen on the arcade, then the browser's.
(() => {
  const T = {
    'Surf the bar. Mind the grime.': ['Surffaa baaritiskillä. Varo likaa.', 'バーをサーフィン。汚れに注意'],
    'steer': ['ohjaa', '左右'], 'jump': ['hyppää', 'ジャンプ'],
    'Drag to steer. Flick up to jump.': ['Ohjaa vetämällä. Hyppää pyyhkäisemällä ylös.', 'なぞって左右、上にはじいてジャンプ'],
    'The {lit} bubble builds your chain': ['{lit} kupla kasvattaa ketjua', '{lit}泡でチェインが伸びる'], 'lit': ['Hohtava', '光る'],
    'Land on grime. Jump off the foam.': ['Hyppää lian päälle. Ponnista vaahdosta.', '汚れは踏む。泡の波で跳ぶ'],
    'PLAY': ['PELAA', 'プレイ'], 'PLAY AGAIN': ['UUDESTAAN', 'もう一度'],
    'BEST': ['PARAS', 'ベスト'], 'best {n}': ['paras {n}', 'ベスト {n}'],
    'WAVE {n}': ['AALTO {n}', 'ウェーブ{n}'], 'wave {n}': ['aalto {n}', 'ウェーブ{n}'],
    'A NEW BEST, WAVE {n}': ['UUSI ENNÄTYS, AALTO {n}', '新記録、ウェーブ{n}'],
    'WASHED UP ON WAVE {n}': ['HUUHTOUDUIT RANTAAN, AALTO {n}', 'ウェーブ{n}で流された'],
    '♪ on': ['♪ päällä', '♪ オン'], '♪ off': ['♪ pois', '♪ オフ'], 'Sound': ['Ääni', 'サウンド'], 'Pause': ['Tauko', '一時停止'],
    'close!': ['läheltä!', 'ギリギリ！'], 'chain lost': ['ketju katkesi', 'チェイン切れ'],
    'FLICK UP!': ['PYYHKÄISE YLÖS!', '上にはじけ！'], 'A!': ['A!', 'A！'], 'SPACE!': ['VÄLILYÖNTI!', 'スペース！'],
    'drag to the lit bubble': ['vedä hohtavaan kuplaan', 'なぞって光る泡へ'],
    'steer to the lit bubble': ['ohjaa hohtavaan kuplaan', '光る泡へ向かえ'],
    '← → to the lit bubble': ['← → hohtavaan kuplaan', '← → で光る泡へ'],
    'HOLD ON': ['PIDÄ KIINNI', 'つかまれ'], 'PERFECT FLIGHT': ['TÄYDELLINEN LENTO', '完璧な飛行'],
    'FULL OF SUDS': ['TÄYNNÄ VAAHTOA', '泡が満タン'], 'jump: landing washes the river': ['hyppää: lasku pesee joen', 'ジャンプの着地で川を洗う'],
    'WASH!': ['PESU!', '洗浄！'],
    'HAPPY HOUR': ['ILOINEN TUNTI', 'ハッピーアワー'], 'PINK SOAP': ['PINKKI SAIPPUA', 'ピンクの石けん'], 'LAST ORDERS': ['VIIMEISET TILAUKSET', 'ラストオーダー'],
    'GRAPEFRUIT': ['GREIPPI', 'グレープフルーツ'], 'BLUE MONDAY': ['SININEN MAANANTAI', 'ブルーマンデー'], 'ACID WASH': ['HAPPOPESU', 'アシッドウォッシュ'], 'LOCK-IN': ['OVET LUKKOON', '閉店後'],
  };
  const pick = l => { l = String(l || '').slice(0, 2).toLowerCase(); return ['en', 'fi', 'ja'].includes(l) ? l : ''; };
  let saved = ''; try { saved = localStorage.getItem('sudsJackHubLang'); } catch { /* private mode */ }
  const lang = pick(new URLSearchParams(location.search).get('lang')) || pick(saved) || pick(navigator.language) || 'en';
  const at = { fi: 0, ja: 1 }[lang];
  const tell = (en, v) => { let s = at === undefined ? en : T[en]?.[at] ?? en; for (const k in v) s = s.replaceAll(`{${k}}`, v[k]); return s; };
  window.__sudzWords = Object.assign(tell, { lang, table: T });
  document.documentElement.lang = lang;
  if (at === undefined) return;
  for (const n of document.querySelectorAll('[data-say]')) n.textContent = tell(n.dataset.say);
  for (const n of document.querySelectorAll('[data-label]')) n.setAttribute('aria-label', tell(n.dataset.label));
  const lit = document.getElementById('say-lit');
  if (lit) { const [a, b] = tell('The {lit} bubble builds your chain').split('{lit}'), m = document.createElement('b'); m.textContent = tell('lit'); lit.replaceChildren(a, m, b); }
})();
