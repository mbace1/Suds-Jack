// Every line the game shows, in Finnish and Japanese. The English is the key and
// lives where it is used, so a line with no translation shows in English and
// nothing breaks. A plain script, before game.js, which imports nothing.
// The language: ?lang=, then the one chosen on the arcade, then the browser's.
(() => {
  const T = {
    'Take the gold ring. Dodge anything sharp.': ['Nappaa kultainen rengas. Väistä terävät.', '金の輪を取れ。とがったものはよけろ'],
    'steer': ['ohjaa', '左右'], 'jump': ['hyppää', 'ジャンプ'],
    'hold to float': ['pidä pohjassa ja leiju', '長押しで浮く'], 'dive': ['syöksy', '急降下'],
    'Drag to steer. Flick up and hold to float. Tap to hang. Flick down to dive.': ['Ohjaa vetämällä. Pyyhkäise ylös ja pidä: leijut. Napauta: jäät ilmaan. Pyyhkäise alas: syöksyt.', 'なぞって左右、上にはじいて押さえると浮く。タップで空中停止、下にはじいて急降下'],
    'The {lit} ring builds your chain': ['{lit} rengas kasvattaa ketjua', '{lit}輪でチェインが伸びる'], 'gold': ['Kultainen', '金の'],
    'In a ring, jump right across to the other side.': ['Renkaassa voit hypätä suoraan vastapuolelle.', '輪の中では向こう側まで跳べる'],
    'PLAY': ['PELAA', 'プレイ'], 'PLAY AGAIN': ['UUDESTAAN', 'もう一度'],
    'BEST': ['PARAS', 'ベスト'], 'best {n}': ['paras {n}', 'ベスト {n}'],
    'WAVE {n}': ['AALTO {n}', 'ウェーブ{n}'], 'wave {n}': ['aalto {n}', 'ウェーブ{n}'],
    'A NEW BEST, WAVE {n}': ['UUSI ENNÄTYS, AALTO {n}', '新記録、ウェーブ{n}'],
    'DOWN ON WAVE {n}': ['PELI PÄÄTTYI, AALTO {n}', 'ウェーブ{n}でダウン'],
    '♪ on': ['♪ päällä', '♪ オン'], '♪ off': ['♪ pois', '♪ オフ'], 'Sound': ['Ääni', 'サウンド'], 'Pause': ['Tauko', '一時停止'],
    'close!': ['läheltä!', 'ギリギリ！'], 'half the chain': ['puolet ketjusta', 'チェイン半減'], 'ACROSS!': ['TOISELLE PUOLELLE!', '向こう側へ！'], 'Change the music': ['Vaihda musiikki', '音楽を変える'],
    'FLICK UP!': ['PYYHKÄISE YLÖS!', '上にはじけ！'], 'A!': ['A!', 'A！'], 'SPACE!': ['VÄLILYÖNTI!', 'スペース！'],
    'drag to the gold ring': ['vedä kultaiseen renkaaseen', 'なぞって金の輪へ'],
    'steer to the gold ring': ['ohjaa kultaiseen renkaaseen', '金の輪へ'],
    '← → to the gold ring': ['← → kultaiseen renkaaseen', '← → で金の輪へ'],
    'HOLD ON': ['PIDÄ KIINNI', 'つかまれ'], 'PERFECT FLIGHT': ['TÄYDELLINEN LENTO', '完璧な飛行'],
    'FULL CHARGE': ['TÄYSI LATAUS', 'チャージ満タン'], 'dive to turn them all to gold': ['syöksy muuttaa ne kaikki kullaksi', '急降下で敵が全部金に変わる'],
    'GOLD!': ['KULTAA!', 'ゴールド！'], 'catch them': ['nappaa ne', 'つかまえろ'], '{n} GOLD': ['{n} KULTAA', 'ゴールド{n}個'],
    'DOWN!': ['ALAS!', '下！'], 'FLICK DOWN!': ['PYYHKÄISE ALAS!', '下にはじけ！'], 'B!': ['B!', 'B！'],
    'Charge full? Dive, and everything sharp turns to gold.': ['Lataus täynnä? Syöksy, ja terävät muuttuvat kullaksi.', 'チャージ満タンで急降下すると、とがったものが金に変わる'],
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
