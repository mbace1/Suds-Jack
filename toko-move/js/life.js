// Toko Move v6.14 — STREET LIFE (owner, 2026-12-28: "Add subtle street life, passing trams, pedestrians and weather
// animation"). Drawn in code, in the flat style of the paintings, and dressed for the sky: umbrellas in the rain, hats
// and long coats in the snow, few people and lit shelters after eleven. Three places for it:
//   · THE WINDOW of the car. The street goes by behind the glass: every real stop of the line (stops.js) with its name
//     on it, whoever waits there, people on the pavement, a tram the other way. It moves with the ride, not on its own.
//   · THE FRONT of a painting. Now and then somebody walks past, close to you and out of focus, never over the words.
//     A pasted figure in the middle of a painting has the wrong light and the wrong size; one this close has neither.
//   · THE TRAM THAT BROUGHT YOU draws off across the screen, and there the place is.
// Pure strings and numbers: no DOM, no clock. A hash decides who is where, so a ride looks the same twice.
export const hash = x => { let h = 2166136261; for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return (h ^ (h >>> 13)) >>> 0; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COATS = ['#c4523c', '#2f6f8f', '#d79a2b', '#3f7a52', '#7a4f86', '#33454f', '#b86b4b', '#4d6da8', '#8a8f55'], SKINS = ['#f2c9a5', '#e0a878', '#a86e4b', '#6f4631'], HAIR = ['#2c2420', '#6b4426', '#c99a4b', '#9aa0a2', '#a4472c'], NIGHTS = ['#26344a', '#2d3a4e', '#33303f', '#22403f'];

// Somebody, 100 tall, feet at 0,0, facing right. `sky` is clear, rain, snow, fog or night
export function person(seed, sky = 'clear', { still = false } = {}) {
  const h = k => hash(`${k}:${seed}`), of = (list, k) => list[h(k) % list.length], dark = sky === 'night', coat = dark ? of(NIGHTS, 'coat') : of(COATS, 'coat'), skin = dark ? '#7d6a62' : of(SKINS, 'skin'), hair = dark ? '#171b24' : of(HAIR, 'hair'), leg = dark ? '#141a24' : '#22303a';
  const long = sky === 'snow' || h('long') % 3 === 0, hem = long ? -30 : -42, tall = .92 + (h('tall') % 15) / 100, hat = sky === 'snow' || h('hat') % 5 === 0, brolly = sky === 'rain' && h('brolly') % 4 > 0, bag = h('bag') % 3 === 0, dog = !still && sky !== 'night' && h('dog') % 7 === 0;
  const hatc = dark ? '#3a4660' : of(['#d79a2b', '#f3f0e6', '#c4523c', '#2f6f8f'], 'hatc'), d = `${-(h('beat') % 90) / 100}s`;
  return `<g transform="scale(${tall.toFixed(2)})"><g class="${still ? 'pStand' : 'pWalk'}" style="animation-delay:${d}">`
    + `<g stroke="${leg}" stroke-width="7" stroke-linecap="round"><line class="lgA" style="animation-delay:${d}" x1="-1" y1="-42" x2="${still ? -3 : -9}" y2="-3"/><line class="lgB" style="animation-delay:${d}" x1="1" y1="-42" x2="${still ? 4 : 10}" y2="-3"/></g>`
    + `<path d="M-11 ${hem} Q-13 -66 -8 -79 Q0 -84 8 -79 Q13 -66 11 ${hem}Z" fill="${coat}"/><path d="M2 -76 Q7 -62 ${brolly ? 12 : 4} ${brolly ? -64 : -50}" stroke="${coat}" stroke-width="6" stroke-linecap="round" fill="none" style="filter:brightness(.86)"/>`
    + (bag ? `<rect x="-17" y="-52" width="11" height="13" rx="2.5" fill="${dark ? '#3c3430' : '#a9702f'}"/>` : '') + (sky === 'snow' ? `<path d="M-8 -80 Q0 -75 8 -80 L8 -75 Q0 -70 -8 -75Z" fill="${hatc}"/>` : '')
    + `<circle cx="1" cy="-88" r="8" fill="${skin}"/><path d="M-7.6 -86 A8.6 8.6 0 0 1 8 -92 Q2 -91 -2 -88 L-4 -82Z" fill="${hair}"/>${hat ? `<path d="M-7.8 -90 A8.6 8.6 0 0 1 9 -91Z" fill="${hatc}"/><rect x="-8.4" y="-92" width="18" height="3.4" rx="1.7" fill="${hatc}" style="filter:brightness(.88)"/>` : ''}`
    + (brolly ? `<line x1="12" y1="-62" x2="8" y2="-112" stroke="#22303a" stroke-width="1.8"/><path d="M-20 -106 Q6 -132 34 -104 Q26 -109 20 -104 Q13 -110 7 -105 Q-1 -111 -8 -106 Q-14 -110 -20 -106Z" fill="${of(['#c4523c', '#22303a', '#d79a2b', '#2f6f8f'], 'brollyc')}"/>` : '')
    + '</g>' + (dog ? `<g transform="translate(34 0)" fill="${of(['#8a5a34', '#2c2420', '#d8c7a4'], 'dogc')}"><ellipse cx="0" cy="-13" rx="12" ry="5.6"/><circle cx="12" cy="-18" r="5"/><rect x="-10" y="-10" width="3" height="10"/><rect x="6" y="-10" width="3" height="10"/><path d="M-11 -15 q-7 -3 -6 -9" stroke="currentColor" stroke-width="0" /></g>` : '') + '</g>';
}
// a tram from the side, 100 high, its front at the right, `n` windows long
export function tramSide({ n = 7, night = false, number = '', ink = '#52676d', seed = 1 } = {}) {
  const w = n * 34 + 26, glass = night ? '#ffdf9e' : '#cfe6ee';
  return `<g><rect x="0" y="6" width="${w}" height="84" rx="9" fill="${night ? '#1c4a38' : '#21714f'}"/><path d="M0 15 Q0 6 9 6 H${w - 14} Q${w - 3} 8 ${w} 34 H0Z" fill="${night ? '#a07a2c' : '#efb93c'}"/><rect x="0" y="66" width="${w}" height="4" fill="${night ? '#a07a2c' : '#efb93c'}"/>`
    + Array.from({ length: n }, (_, i) => { const x = 12 + i * 34, on = hash(`${seed}:${i}`) % 3; return `<rect x="${x}" y="19" width="27" height="33" rx="3" fill="${glass}"/>${on ? `<circle cx="${x + 9 + on * 3}" cy="37" r="5" fill="${night ? '#5b4630' : '#5f7680'}"/><path d="M${x + on * 3} 52 q9 -13 18 0Z" fill="${night ? '#4a3a2a' : '#4c626c'}"/>` : ''}`; }).join('')
    + `<rect x="${w - 14}" y="18" width="11" height="34" rx="3" fill="${glass}"/>${number ? `<rect x="${w / 2 - 12}" y="8.5" width="24" height="9" rx="2" fill="${ink}"/><text x="${w / 2}" y="15.6" text-anchor="middle" font-size="7.6" font-weight="800" fill="#fff">${esc(number)}</text>` : ''}<rect x="8" y="88" width="${w - 16}" height="8" fill="#15262b"/></g>`;
}
export const tramWidth = n => n * 34 + 26;

// ── the window ──  where the street stands behind each car's glass, in the picture's own pixels
// ground: the pavement (just under the sill); tall: how high a person is; mid: where the stop you call at stands
export const GLASS = {
  tram: { '916': { w: 1080, h: 1920, ground: 905, tall: 330, mid: 402 }, '169': { w: 1920, h: 1080, ground: 625, tall: 330, mid: 690 } },
  night: { '916': { w: 1080, h: 1920, ground: 1440, tall: 400, mid: 650 }, '169': { w: 1920, h: 1080, ground: 850, tall: 400, mid: 1180 } },
};
GLASS.metro = GLASS.tram;
export const SPACING = 1300;                        // from one stop to the next, whatever the map says: the ride is as long as its stops
const placeOf = (stops, t) => { let i = 0; while (i < stops.length - 2 && t > stops[i + 1].at) i++; const a = stops[i], b = stops[i + 1]; return i + (t - a.at) / Math.max(1e-6, b.at - a.at); };
// how far the street has gone by at t; the other tram comes towards you at twice that
export const slideOf = (stops, t) => -placeOf(stops, Math.max(0, Math.min(1, t))) * SPACING;
function shelter(name, { G, sky, metro, seed, ink, number }) {
  const night = sky === 'night', H = G.tall * 1.42, W = G.tall * 1.56, roof = -H, fs = Math.min(62, W * 1.62 / Math.max(6, name.length)), folk = metro ? 3 : night ? hash(`n${seed}`) % 2 : 1 + hash(`f${seed}`) % 3;
  const people = Array.from({ length: folk }, (_, i) => `<g transform="translate(${(-W * .3 + i * W * .27).toFixed(0)} 0) scale(${((hash(`l${seed}${i}`) % 2 ? -1 : 1) * G.tall / 100).toFixed(2)} ${(G.tall / 100).toFixed(2)})">${person(`${seed}-${i}`, metro ? 'clear' : sky, { still: true })}</g>`).join('');
  const plate = `<rect x="${-W / 2}" y="${roof - 84}" width="${W}" height="84" rx="10" fill="${metro ? '#e2531f' : '#15262b'}"/><text x="0" y="${roof - 42}" dominant-baseline="central" text-anchor="middle" font-size="${fs.toFixed(0)}" font-weight="800" letter-spacing="1" fill="#fff">${esc(name)}</text>`;
  if (metro) return `<rect x="${-SPACING * .36}" y="${roof - 300}" width="${SPACING * .72}" height="${H + 420}" fill="#efe6d4"/><rect x="${-SPACING * .36}" y="${roof - 104}" width="${SPACING * .72}" height="124" fill="#e2531f"/>${people}${plate}`;
  return `${night ? `<ellipse cx="0" cy="${-H * .45}" rx="${W * .95}" ry="${H * .9}" fill="url(#v3lamp)"/>` : ''}<rect x="${-W / 2 + 8}" y="${roof}" width="${W - 16}" height="${H}" fill="${night ? '#ffdf9e' : '#eaf5f7'}" opacity="${night ? .3 : .42}"/>${people}`
    + `<g fill="${night ? '#0e1420' : '#2b3f48'}"><rect x="${-W / 2}" y="${roof}" width="11" height="${H}"/><rect x="${W / 2 - 11}" y="${roof}" width="11" height="${H}"/><rect x="${-W / 2 - 20}" y="${roof - 10}" width="${W + 40}" height="20" rx="6"/></g>${sky === 'snow' ? `<path d="M${-W / 2 - 20} ${roof - 82} q${W * .1} -26 ${W * .28} -10 t${W * .3} -4 t${W * .42 + 40} 12 Z" fill="#fff"/>` : ''}${plate}`
    + (number ? `<rect x="${W / 2 + 26}" y="${roof - 60}" width="66" height="66" rx="12" fill="${ink}"/><text x="${W / 2 + 59}" y="${roof - 27}" dominant-baseline="central" text-anchor="middle" font-size="38" font-weight="800" fill="#fff">${esc(number)}</text><rect x="${W / 2 + 54}" y="${roof}" width="9" height="${H}" fill="${night ? '#0e1420' : '#2b3f48'}"/>` : '');
}
// One stop of the street and the way on to the next: three layers of it, each its own <g data-i>. A long line has thirty
// stops and a window shows one, so only the ones near the tram are ever in the page (NEAR; play.js slideWindow).
export const NEAR = [-1, 0, 1, 2];
export const stopAt = (stops, t) => Math.floor(placeOf(stops, Math.max(0, Math.min(1, t))));
export function windowPart({ car, fmt, stops, sky = 'clear', seed = 1, number = '', ink = '#52676d' }, i) {
  const G = GLASS[car][fmt], metro = car === 'metro', k = G.tall / 100, seen = metro || i >= stops.length - 1 ? 0 : sky === 'night' ? 1 : 3, on = s => `<g data-i="${i}">${s}</g>`;
  const walkers = Array.from({ length: seen }, (_, j) => { const h = hash(`w${seed}:${i}:${j}`), x = i * SPACING + SPACING * (.3 + .4 * (j + (h % 60) / 100) / seen), back = h % 2; return `<g transform="translate(${x.toFixed(0)} ${j % 2 ? -14 : 0})"><g class="stroll${back ? ' back' : ''}"><g transform="scale(${(back ? -k : k).toFixed(2)} ${k.toFixed(2)})">${person(h, sky)}</g></g></g>`; }).join('');
  const other = !seen || hash(`t${seed}:${i}`) % 3 ? '' : `<g transform="translate(${(i + .5) * SPACING * 2} ${-G.tall * 1.45}) scale(${(-G.tall / 66).toFixed(2)} ${(G.tall / 66).toFixed(2)})">${tramSide({ n: 8, night: sky === 'night', seed: `${seed}:${i}` })}</g>`;
  return [on(`<g transform="translate(${i * SPACING} 0)">${shelter(stops[i].name, { G, sky, metro, seed: `${seed}:${i}`, ink, number })}</g>`), on(other), on(walkers)];
}
export function windowSvg({ car, fmt, stops }) {
  const G = GLASS[car]?.[fmt]; if (!G || !(stops?.length > 1)) return '';
  return `<svg class="L life" id="v3life" viewBox="0 0 ${G.w} ${G.h}" preserveAspectRatio="none" aria-hidden="true" data-mid="${G.mid}"><defs><radialGradient id="v3lamp"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs><g transform="translate(0 ${G.ground})"><g data-go="1"></g><g data-go="2"></g><g data-go="1"></g></g></svg>`;
}
// ── the front of a painting: somebody close, on their way past. `k` is the how-manieth ──
export const passer = (k, sky, at) => { const h = hash(`p:${at}:${k}`); return { back: h % 2 === 1, ms: 5200 + h % 1800, svg: `<svg viewBox="-60 -128 120 132" aria-hidden="true">${person(h, sky)}</svg>` }; };
// how long until the next one: a square at noon, a street at four, a night
export const quietMs = (k, sky, at, busy = false) => (sky === 'night' ? 11000 : sky === 'rain' || sky === 'snow' ? 8500 : 6500) * (busy ? .7 : 1) + hash(`q:${at}:${k}`) % 4200;
// ── the tram that brought you, close enough to fill the screen ──
export function wipeSvg({ night = false, metro = false, number = '', ink = '#52676d' }) {
  const body = metro ? (night ? '#a63f17' : '#e2531f') : night ? '#1c4a38' : '#21714f', band = metro ? '#f4efe2' : night ? '#a07a2c' : '#efb93c', glass = night ? '#ffdf9e' : '#cfe6ee';
  return `<svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><rect width="300" height="100" fill="${body}"/><rect width="300" height="13" fill="${band}"/><rect y="66" width="300" height="3" fill="${band}"/><rect y="93" width="300" height="7" fill="#15262b"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${6 + i * 50}" y="19" width="${i % 3 === 1 ? 17 : 40}" height="${i % 3 === 1 ? 70 : 38}" rx="2.5" fill="${glass}"/>${i % 3 === 1 ? '' : [0, 1].map(j => hash(`h${number}${i}${j}`) % 4 ? `<ellipse cx="${17 + i * 50 + j * 18}" cy="40" rx="3.6" ry="4.6" fill="${night ? '#5b4630' : '#54707b'}"/><path d="M${8 + i * 50 + j * 18} 57 q9 -21 18 0Z" fill="${night ? '#43321f' : '#3f5963'}"/>` : '').join('')}${i % 3 === 1 ? `<rect x="${27 + i * 50}" y="19" width="17" height="70" rx="2.5" fill="${glass}"/>` : ''}`).join('')}</svg>${number ? `<b style="background:${ink}">${esc(number)}</b>` : ''}`;
}
