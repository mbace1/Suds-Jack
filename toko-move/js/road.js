// Toko Move — THE ROAD (v4.3, HARD LIFE). The street from the side, in the painted street's own grey light:
// far roofs, houses in the colours of the stop you are at (street.js), a snowbank, wet asphalt, and the moped
// (moped.js) in front of it all. Everything behind the moped scrolls, each layer at its own pace; standing
// still is the same picture at speed 0, so a ride starts and stops instead of cutting.
// Pure strings but for `pace()`, which runs the animations up and down.
import { wallsOf } from './street.js?v=16';
import { LAYER_IDS } from './hardlife.js?v=1';
import { moped } from './moped.js?v=1';

export const SPEC = { ratio: 1, face: { '916': [.487, .537], '169': [.637, .537] }, focus: { '916': [.5, .64], '169': [.5, .66] } };
const LIGHT = { snow: { sky: ['#b3c1cd', '#d5dde3'], far: '#a9b7c4', ground: '#8f9ba6', lane: '#a7b2bb', bank: '#eef2f6', bankD: '#cbd5de', tree: '#8b93a0', snow: true, mix: .16 },
  rain: { sky: ['#8f9ca8', '#b4bec6'], far: '#8d9aa7', ground: '#59626b', lane: '#6d7780', bank: '#a9b0b3', bankD: '#8a9296', tree: '#5a6458', snow: false, mix: .24 } };
const mixTo = (hex, to, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = p(hex), b = p(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const uri = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)}")`;
const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const seedOf = x => { let h = 7; for (const c of String(x)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const PLAIN = ['#e8dfc8', '#b4604a', '#d9c489'];

function farTile(L) { const r = rng(5); let x = 0, o = ''; while (x < 1400) { const w = 90 + r() * 120, h = 60 + r() * 90; o += `<path d="M${x} 300 V${220 - h} l${w * .5} ${-24 - r() * 20} l${w * .5} ${24} V300Z"/>`; x += w; }
  return uri(1400, 300, `<g fill="${L.far}">${o}<path d="M610 300 V60 l26 -52 l26 52 V300Z"/><path d="M1080 300 V96 q34 -56 68 0 V300Z"/></g>`); }
// four houses, their shops, and what stands on the pavement
function houseTile(at, L) {
  const r = rng(seedOf(at)), walls = [...wallsOf(at).map((c, i) => c || PLAIN[i]), '#cfd6d4'].map(c => mixTo(c, L.sky[1], L.mix)), W = [430, 360, 470, 340]; let x = 0, o = '';
  const shops = ['#33474f', '#6b4a2f', '#3d5a45', '#5b3a4a'];
  for (let i = 0; i < 4; i++) { const w = W[i], c = walls[i], top = 40 + r() * 90, dark = mixTo(c, '#1b2730', .22), glass = '#5a6d7c', cols = Math.round(w / 82), gap = w / cols;
    o += `<rect x="${x}" y="${top}" width="${w}" height="${640 - top}" fill="${c}"/><path d="M${x - 8} ${top} L${x + 16} ${top - 40} H${x + w - 16} L${x + w + 8} ${top}Z" fill="#3a444e"/>${L.snow ? `<path d="M${x + 12} ${top - 38} H${x + w - 12} L${x + w} ${top - 20} H${x}Z" fill="#f3f6f9"/>` : ''}<rect x="${x + w - 7}" y="${top}" width="7" height="${640 - top}" fill="${dark}" opacity=".45"/>`;
    for (let y = top + 34, k = 0; y < 440; y += 112, k++) for (let q = 0; q < cols; q++) { const wx = x + gap * q + gap / 2 - 21, lit = r() < .26; o += `<rect x="${wx - 4}" y="${y - 4}" width="50" height="74" fill="${mixTo(c, '#ffffff', .4)}"/><rect x="${wx}" y="${y}" width="42" height="66" fill="${lit ? '#f7d98a' : glass}"/><path d="M${wx + 21} ${y} v66 M${wx} ${y + 24} h42" stroke="${mixTo(c, '#ffffff', .4)}" stroke-width="4"/>${L.snow ? `<rect x="${wx - 6}" y="${y + 66}" width="54" height="7" rx="3" fill="#f3f6f9"/>` : ''}`; }
    const s = shops[(i + seedOf(at)) % 4]; o += `<rect x="${x + 22}" y="482" width="${w - 44}" height="158" fill="${dark}"/><rect x="${x + 34}" y="516" width="${w * .5}" height="108" fill="#f3d488"/><rect x="${x + 34}" y="516" width="${w * .5}" height="108" fill="none" stroke="${s}" stroke-width="7"/><path d="M${x + 34 + w * .17} 516 v108 M${x + 34 + w * .34} 516 v108" stroke="${s}" stroke-width="5"/><rect x="${x + w * .68}" y="512" width="64" height="128" fill="${s}"/><rect x="${x + w * .68 + 12}" y="526" width="40" height="52" fill="${glass}"/><path d="M${x + 22} 482 H${x + w - 22} l12 30 H${x + 10}Z" fill="${s}"/>`;
    x += w; }
  for (const [tx, k] of [[250, 1], [980, 1.1], [1420, .9]]) o += `<g transform="translate(${tx} 640) scale(${k})"><rect x="-7" y="-250" width="14" height="250" fill="#4a4038"/>${L.snow ? `<g fill="none" stroke="#6b625c" stroke-width="8" stroke-linecap="round"><path d="M0 -200 L-60 -300 M0 -210 L64 -316 M0 -230 L-14 -350 M-34 -258 L-86 -272 M36 -270 L88 -284"/></g><g fill="#eaf0f7"><path d="M-104 -280 q30 -60 84 -62 q30 -46 78 -14 q58 10 50 62 q-40 34 -100 22 q-70 26 -112 -8Z"/></g>` : `<path d="M-100 -260 q-10 -90 70 -100 q50 -50 96 6 q64 30 34 96 q-40 46 -104 30 q-70 14 -96 -32Z" fill="${L.tree}"/>`}</g>`;
  for (const lx of [620, 1230]) o += `<g><rect x="${lx}" y="250" width="9" height="390" fill="#2b353c"/><path d="M${lx + 4} 256 q4 -34 60 -34" fill="none" stroke="#2b353c" stroke-width="8"/><ellipse cx="${lx + 68}" cy="228" rx="26" ry="10" fill="#fff0bd"/></g>`;
  return uri(1600, 640, o); }
const kerbTile = L => { const r = rng(11); let d = 'M0 90 V46', x = 0; while (x < 1200) { const w = 60 + r() * 90; d += ` q${w / 2} ${-22 - r() * 34} ${w} 0`; x += w; if (x > 1140) { d += ` L1200 46`; break; } }
  return uri(1200, 120, `<rect y="70" width="1200" height="50" fill="${L.bankD}"/><path d="${d} V90Z" fill="${L.bank}"/><path d="M0 92 H1200" stroke="${mixTo(L.bankD, '#1b2730', .3)}" stroke-width="7"/><g fill="${L.bankD}"><ellipse cx="180" cy="66" rx="46" ry="7"/><ellipse cx="640" cy="60" rx="60" ry="7"/><ellipse cx="990" cy="68" rx="38" ry="6"/></g>`); };
const roadTile = L => { const r = rng(23); let o = `<rect width="1200" height="340" fill="${L.ground}"/><rect y="96" width="1200" height="58" fill="${mixTo(L.ground, '#1b2730', .22)}"/><rect y="196" width="1200" height="34" fill="${mixTo(L.ground, '#1b2730', .16)}"/>`;
  for (let i = 0; i < 26; i++) { const w = 60 + r() * 170; o += `<rect x="${r() * (1200 - w)}" y="${10 + r() * 310}" width="${w}" height="${5 + r() * 9}" rx="5" fill="${r() < .6 ? L.lane : L.bank}" opacity="${(.35 + r() * .4).toFixed(2)}"/>`; }
  for (const x of [40, 440, 840]) o += `<rect x="${x}" y="262" width="190" height="16" rx="3" fill="#f2f4f2" opacity=".75"/>`;
  return uri(1200, 340, o); };
const frontTile = L => { const r = rng(31); let o = ''; for (const x of [120, 900, 1500]) { const w = 190 + r() * 150; o += `<path d="M${x} 130 q${w * .2} ${-70 - r() * 40} ${w * .5} -60 q${w * .3} -10 ${w * .5} 60Z" fill="${L.bank}"/><path d="M${x + w * .3} 130 q${w * .2} -44 ${w * .6} -6Z" fill="${L.bankD}"/>`; } return uri(1900, 130, o); };

// where each layer stands (of the square picture's height), how tall, its tile's width over its height, and the
// seconds it takes to go by at full speed
const BANDS = [['rfar', .30, .22, 1400 / 300, 30], ['rhouse', .06, .63, 1600 / 640, 5.6], ['rkerb', .655, .085, 10, 3], ['rroad', .73, .29, 1200 / 340, 1.9]];
export const roadHtml = ({ at, weather, layers = [] }) => { const L = LIGHT[weather] || LIGHT.snow, tiles = { rfar: farTile(L), rhouse: houseTile(at, L), rkerb: kerbTile(L), rroad: roadTile(L), rfront: frontTile(L) };
  const band = ([id, y, h, ar, s]) => `<div class="rband ${id}" style="top:${y * 100}%;height:${h * 100}%;--w:${(ar * h).toFixed(4)};--s:${s}s;background-image:${tiles[id].replace(/"/g, "'")}"></div>`;
  return `<div class="road" style="background:linear-gradient(${L.sky[0]},${L.sky[1]} 60%)">${BANDS.map(band).join('')}<div class="rmoped" data-layers="${layers.join()}"><i class="rspray a"></i><i class="rspray b"></i>${moped({ layers })}</div>${L.snow ? band(['rfront', .9, .1, 1900 / 130, 1.35]) : ''}</div>`; };
export const dress = (el, layers) => { const m = el?.querySelector('.rmoped'); if (!m || m.dataset.layers === layers.join()) return false; m.dataset.layers = layers.join(); m.querySelector('svg').outerHTML = moped({ layers }); return true; };
// the title's picture: the same street, going by, with everything he owns on
export const titleRoad = (el, at) => { const t = document.createElement('div'); t.className = 'titleRoad'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = `<div>${roadHtml({ at, weather: 'snow', layers: LAYER_IDS })}</div>`; el.prepend(t); el.classList.add('hard'); pace(t, 0.8, 0); };
export const ROAD_CSS = `
.road{position:absolute;inset:0}#title.veil.hard{background:linear-gradient(#b3c1cd 40%,#8f9ba6 40%)!important;animation:none!important}.titleRoad{position:absolute;inset:0;overflow:hidden;z-index:-1}.titleRoad>div{position:absolute;width:var(--fh);height:var(--fh);--fh:max(100vw,51vh);left:calc(50vw - var(--fh)/2);top:calc(41vh - var(--fh)*.93)}
@media (orientation:landscape){.titleRoad>div{--fh:max(62vw,100vh);width:100vw;left:0;top:calc(96vh - var(--fh)*.96)}.titleRoad .road .rmoped{left:calc(var(--fh)*.2);width:calc(var(--fh)*.56)}}
.road .rband{position:absolute;left:0;width:calc(100% + var(--px));will-change:transform;background-repeat:repeat-x;background-size:auto 100%;animation:v3road var(--s) linear infinite;--px:calc(var(--fh,1000px) * var(--w))}
@keyframes v3road{to{transform:translate3d(calc(var(--px) * -1),0,0)}}
.road .rmoped{position:absolute;left:22%;width:56%;top:41%}@media (orientation:landscape){.road .rmoped{left:37%}}.road .rmoped{transform-origin:50% 96%}.road .rmoped .moped{display:block;width:100%;height:auto;overflow:visible}
.road .moped .mwheel{animation:v3wheel .62s linear infinite}@keyframes v3wheel{to{transform:rotate(360deg)}}
.road .moped .mbody{animation:v3buzz .23s ease-in-out infinite alternate}@keyframes v3buzz{from{transform:translateY(0)}to{transform:translateY(-3px)}}
.road .moped .mtail{animation:v3tail .5s ease-in-out infinite alternate}@keyframes v3tail{from{transform:rotate(-3deg)}to{transform:rotate(7deg) scaleX(1.06)}}
.road .rspray{position:absolute;bottom:4%;width:26%;height:26%;opacity:0;transition:opacity .4s;background:radial-gradient(circle at 93% 92%,#eef3f6 0 6%,transparent 7%),radial-gradient(circle at 86% 88%,#eef3f6 0 5%,transparent 6%),radial-gradient(circle at 84% 78%,#fff 0 5%,transparent 6%),radial-gradient(circle at 73% 80%,#fff 0 5%,transparent 6%),radial-gradient(circle at 65% 61%,#d9e2e8 0 5%,transparent 6%),radial-gradient(circle at 63% 72%,#eef3f6 0 5%,transparent 6%),radial-gradient(circle at 55% 52%,#eef3f6 0 3%,transparent 4%),radial-gradient(circle at 49% 59%,#eef3f6 0 4%,transparent 5%),radial-gradient(circle at 37% 49%,#fff 0 5%,transparent 6%),radial-gradient(circle at 29% 51%,#d9e2e8 0 5%,transparent 6%),radial-gradient(circle at 28% 36%,#eef3f6 0 6%,transparent 7%),radial-gradient(circle at 19% 35%,#fff 0 4%,transparent 5%),radial-gradient(circle at 10% 7%,#fff 0 3%,transparent 4%);animation:v3spray .34s linear infinite}
.road .rspray.a{left:-13%}.road .rspray.b{left:47%;width:20%;animation-delay:-.17s}
@keyframes v3spray{from{transform:translate(34%,18%) scale(.5)}to{transform:translate(-26%,-10%) scale(1.15)}}
.rolling .road .rspray{opacity:.95}
@media (prefers-reduced-motion:reduce){.road .rband,.road .moped *,.road .rspray{animation:none!important}}
`;
// it went wrong: a slide, nearly over, and up again
export const fall = frame => { const m = frame?.querySelector('.rmoped'); if (m?.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) m.animate([{ transform: 'none' }, { transform: 'translate(3%,1.5%) rotate(9deg)', offset: .18 }, { transform: 'translate(6%,3%) rotate(-13deg)', offset: .42 }, { transform: 'translate(3%,1%) rotate(4deg)', offset: .72 }, { transform: 'none' }], { duration: 1300, easing: 'ease-in-out' }); };
// 0 is standing, 1 is riding: every animation in the picture runs up or down to it over `ms`
// (at 0 it is paused, not run at rate 0: Chromium draws a rate of 0 at the animation's first frame)
export function pace(frame, to, ms = 700) { if (!frame) return; const all = frame.getAnimations?.({ subtree: true }).filter(a => /^v3(road|wheel|buzz|tail|spray)$/.test(a.animationName)) || [], from = frame.pace ?? 0, t0 = performance.now(), me = frame.paceId = (frame.paceId || 0) + 1;
  frame.classList.toggle('rolling', to > 0.2); if (!all.length) { frame.pace = to; return; }
  const still = a => (a.animationName === 'v3tail' ? 0.25 : 0);                 // the scarf moves in the wind when nothing else does
  const step = now => { if (frame.paceId !== me) return; const k = ms <= 0 ? 1 : Math.min(1, Math.max(0, (now - t0) / ms)), v = from + (to - from) * k * (2 - k); frame.pace = v; for (const a of all) { const r = Math.max(still(a), v); if (r < 0.01) a.pause(); else { a.playbackRate = r; if (a.playState === 'paused') a.play(); } } if (k < 1) requestAnimationFrame(step); };
  step(t0); }
