// fi / en / ja for the words Powder says: the menu, the panel that names the
// next gate, the short messages in a race and the last screen. The instrument
// labels (N1, TGT, LAT G) are the same in every language and stay in the page.
// English is the fallback for a missing line. The language is the one chosen on
// the arcade, then the browser's; ?lang= overrides both.
const S = {
  en: {
    goal: 'FOLLOW THE ARROWS TO THE LIGHT', tap: 'TAP TO DROP IN', enter: 'ENTER TO DROP IN',
    touch: 'LEFT THUMB  STEER AND THROTTLE<br>RIGHT THUMB  PULL BACK TO BOOST',
    keys: 'W A S D  DRIVE  ·  SPACE  BOOST  ·  SHIFT  PRESS THE NOSE DOWN<br>Q E  LOOK  ·  C  CAMERA  ·  PAD  STICKS, A TO START<br>F  SWAP SLED  ·  ',
    front: 'NOSE ROCKETS: POWER PULLS YOU ROUND', rear: 'TAIL ROCKETS: POWER SWINGS THE TAIL',
    go: 'FOLLOW THE ARROWS', gate: 'GATE', wayIn: 'WAY IN', wayOut: 'WAY OUT',
    more: '+{n} SECONDS', missed: 'MISSED', impact: 'IMPACT', hot: 'TURBINE TOO HOT',
    camHigh: 'CAMERA: HIGH', camLow: 'CAMERA: LOW',
    paused: 'PAUSED', resume: 'ENTER TO RESUME', timeOut: 'TIME OUT', hull: 'HULL FAILURE',
    result: '{g} GATES  ·  {r} s IN THE RIFT  ·  {p} OF {n}', score: 'SCORE {s}  ·  BEST {b}', again: 'ENTER / TAP TO RUN AGAIN',
  },
  fi: {
    goal: 'SEURAA NUOLIA VALOLLE', tap: 'NAPAUTA JA LÄHDE', enter: 'ENTER JA LÄHDE',
    touch: 'VASEN PEUKALO  OHJAUS JA KAASU<br>OIKEA PEUKALO  VEDÄ TAAKSE: TEHOSTUS',
    keys: 'W A S D  AJA  ·  VÄLI  TEHOSTUS  ·  SHIFT  PAINA NOKKAA ALAS<br>Q E  KATSO  ·  C  KAMERA  ·  OHJAIN  TATIT, A ALOITTAA<br>F  VAIHDA KELKKA  ·  ',
    front: 'MOOTTORIT EDESSÄ: TEHO VETÄÄ KAARTEEN LÄPI', rear: 'MOOTTORIT TAKANA: TEHO HEITTÄÄ PERÄÄ',
    go: 'SEURAA NUOLIA', gate: 'PORTTI', wayIn: 'TIE ALAS', wayOut: 'TIE YLÖS',
    more: '+{n} SEKUNTIA', missed: 'MENI OHI', impact: 'TÖRMÄYS', hot: 'TURBIINI YLIKUUMENI',
    camHigh: 'KAMERA: YLHÄÄLLÄ', camLow: 'KAMERA: ALHAALLA',
    paused: 'TAUKO', resume: 'ENTER JATKAA', timeOut: 'AIKA LOPPUI', hull: 'RUNKO HAJOSI',
    result: 'PORTTEJA {g}  ·  KANJONISSA {r} s  ·  SIJA {p}/{n}', score: 'PISTEET {s}  ·  PARAS {b}', again: 'ENTER / NAPAUTA JA AJA UUDESTAAN',
  },
  ja: {
    goal: '矢印をたどって光へ', tap: 'タップでスタート', enter: 'ENTERでスタート',
    touch: '左の親指　操舵と加速<br>右の親指　引くとブースト',
    keys: 'W A S D　運転　·　スペース　ブースト　·　SHIFT　機首を下げる<br>Q E　見回す　·　C　カメラ　·　パッド　スティック、Aでスタート<br>F　そりを替える　·　',
    front: '前にエンジン：加速で曲がりこむ', rear: '後ろにエンジン：加速で尻が流れる',
    go: '矢印をたどれ', gate: 'ゲート', wayIn: '谷への入口', wayOut: '谷からの出口',
    more: '+{n}秒', missed: '通過失敗', impact: '衝突', hot: 'タービン過熱',
    camHigh: 'カメラ：高い', camLow: 'カメラ：低い',
    paused: '一時停止', resume: 'ENTERで再開', timeOut: '時間切れ', hull: '機体大破',
    result: 'ゲート {g}　·　谷の中 {r}秒　·　{n}台中{p}位', score: 'スコア {s}　·　ベスト {b}', again: 'ENTER／タップでもう一度',
  },
};
const pick = (l) => (l && S[String(l).slice(0, 2).toLowerCase()] ? String(l).slice(0, 2).toLowerCase() : '');
let saved = '';
try { saved = localStorage.getItem('sudsJackHubLang'); } catch { /* private mode */ }
export const lang = pick(new URLSearchParams(location.search).get('lang')) || pick(saved) || pick(navigator.language) || 'en';
document.documentElement.lang = lang;

export function t(key, vars = {}) {
  let v = S[lang][key] ?? S.en[key] ?? key;
  for (const k in vars) v = v.replaceAll(`{${k}}`, vars[k]);
  return v;
}
export const TABLES = S;     // for the gate: the three have to match key for key
