// Every line the game shows, in Finnish and Japanese. The English is the key and
// lives where it is used, so a line with no translation shows in English and
// nothing breaks. A plain script, before game.js, which imports nothing.
// The language: ?lang=, then the one chosen on the arcade, then the browser's.
(() => {
  const T = {
    'Take the gold ring. Dodge anything sharp.': ['Nappaa kultainen rengas. Väistä terävät.', '金の輪を取れ。とがったものはよけろ'],
    'steer': ['ohjaa', '左右'], 'jump': ['hyppää', 'ジャンプ'],
    'Drag to steer. Flick up to jump.': ['Ohjaa vetämällä. Hyppää pyyhkäisemällä ylös.', 'なぞって左右、上にはじいてジャンプ'],
    'The {lit} ring builds your chain': ['{lit} rengas kasvattaa ketjua', '{lit}輪でチェインが伸びる'], 'gold': ['Kultainen', '金の'],
    'Land on pinwheels. Jump off the peaks.': ['Hyppää väkkäröiden päälle. Ponnista huipuilta.', '風車は踏む。山の上から跳ぶ'],
    'PLAY': ['PELAA', 'プレイ'], 'PLAY AGAIN': ['UUDESTAAN', 'もう一度'],
    'BEST': ['PARAS', 'ベスト'], 'best {n}': ['paras {n}', 'ベスト {n}'],
    'WAVE {n}': ['AALTO {n}', 'ウェーブ{n}'], 'wave {n}': ['aalto {n}', 'ウェーブ{n}'],
    'A NEW BEST, WAVE {n}': ['UUSI ENNÄTYS, AALTO {n}', '新記録、ウェーブ{n}'],
    'DOWN ON WAVE {n}': ['PELI PÄÄTTYI, AALTO {n}', 'ウェーブ{n}でダウン'],
    '♪ on': ['♪ päällä', '♪ オン'], '♪ off': ['♪ pois', '♪ オフ'], 'Sound': ['Ääni', 'サウンド'], 'Pause': ['Tauko', '一時停止'],
    'close!': ['läheltä!', 'ギリギリ！'], 'chain lost': ['ketju katkesi', 'チェイン切れ'],
    'FLICK UP!': ['PYYHKÄISE YLÖS!', '上にはじけ！'], 'A!': ['A!', 'A！'], 'SPACE!': ['VÄLILYÖNTI!', 'スペース！'],
    'drag to the gold ring': ['vedä kultaiseen renkaaseen', 'なぞって金の輪へ'],
    'steer to the gold ring': ['ohjaa kultaiseen renkaaseen', '金の輪へ'],
    '← → to the gold ring': ['← → kultaiseen renkaaseen', '← → で金の輪へ'],
    'HOLD ON': ['PIDÄ KIINNI', 'つかまれ'], 'PERFECT FLIGHT': ['TÄYDELLINEN LENTO', '完璧な飛行'],
    'FULL CHARGE': ['TÄYSI LATAUS', 'チャージ満タン'], 'jump: landing clears the grid': ['hyppää: lasku tyhjentää ruudukon', 'ジャンプの着地で全部吹き飛ばす'],
    'BOOM!': ['PAM!', 'ドカン！'],
    'PRISM': ['PRISMA', 'プリズム'], 'SPIRAL': ['SPIRAALI', 'らせん'], 'LATTICE': ['HILA', '格子'], 'SUN': ['AURINKO', '太陽'],
    'ARC': ['KAARI', '弧'], 'STAR': ['TÄHTI', '星'], 'ORBIT': ['KIERTORATA', '軌道'],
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
  if (lit) { const [a, b] = tell('The {lit} ring builds your chain').split('{lit}'), m = document.createElement('b'); m.textContent = tell('gold'); lit.replaceChildren(a, m, b); }
})();
