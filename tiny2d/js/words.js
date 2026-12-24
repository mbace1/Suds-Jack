// The few lines this game shows, in Finnish and Japanese. The English is the
// key, so a line with no translation shows in English and nothing breaks.
// The language: ?lang=, then the one chosen on the arcade, then the browser's.
const T = {
  'SKATE': ['SKEITTAAMAAN', 'すべる'], 'AGAIN': ['UUDESTAAN', 'もう一度'], 'MENU': ['VALIKKO', 'メニュー'],
  'Hold down the hill. Let go at the top. Land along the slope.': ['Pidä pohjassa alamäkeen. Päästä irti huipulla. Laskeudu rinteen suuntaan.', '下り坂で長押し。頂上ではなす。斜面に沿って着地。'],
  'best {n}': ['paras {n}', 'ベスト {n}'], 'new best': ['uusi ennätys', '新記録'],
  '{d}m · top {s} km/h': ['{d} m · huippu {s} km/h', '{d}m · 最高 {s} km/h'],
  '{p} perfect · {f} friends · {t} tricks': ['{p} täydellistä · {f} ystävää · {t} temppua', '完璧 {p} · 仲間 {f} · トリック {t}'],
  '♪ on': ['♪ päällä', '♪ オン'], '♪ off': ['♪ pois', '♪ オフ'],
};
const pick = l => { l = String(l || '').slice(0, 2).toLowerCase(); return ['en', 'fi', 'ja'].includes(l) ? l : ''; };
let saved = ''; try { saved = localStorage.getItem('sudsJackHubLang'); } catch { /* private mode */ }
export const lang = pick(new URLSearchParams(location.search).get('lang')) || pick(saved) || pick(navigator.language) || 'en';
const at = { fi: 0, ja: 1 }[lang];
export function tell(en, v = {}) {
  let s = at === undefined ? en : T[en]?.[at] ?? en;
  for (const k in v) s = s.replaceAll(`{${k}}`, v[k]);
  return s;
}
document.documentElement.lang = lang;
if (at !== undefined) for (const n of document.querySelectorAll('[data-say]')) n.textContent = tell(n.dataset.say);
