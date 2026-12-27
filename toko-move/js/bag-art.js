// Toko Move v5.0 — the bag's pictures (bag.js): one flat white shape on a disc of its colour, read at 22 px and at 44.
// Drawn in code. `thingIcon(id)` is a thing, `bossIcon(id)` the last job's, square, so the two are never mixed up.
import { ITEMS, COLOURS } from './bag.js?v=2';
const L = (d, w = 3.4) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, F = (d, f = '#fff') => `<path d="${d}" fill="${f}"/>`, C = (x, y, r, f = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
// k: the disc's own colour, for what is cut out of the white
const ART = {
  shoes: k => F('M12 17h9l2 6c4 3 13 2 14 8v3H12Z') + L('M12 34h25', 3) + `<path d="M22 24l3-2M26 26l3-2" stroke="${k}" stroke-width="2" stroke-linecap="round"/>`,
  dog: k => F('M13 12l7 4h8l7-4 1 11c0 8-5 13-12 13s-12-5-12-13Z') + C(19.500, 23, 2, k) + C(28.500, 23, 2, k) + F('M21 28h6l-3 4Z', k),
  socks: k => F('M18 11h12v14c0 3 6 4 6 8 0 4-5 5-9 4-6-2-9-5-9-10Z') + `<path d="M18 16h12M18 21h12" stroke="${k}" stroke-width="2.4"/>`,
  yard: k => C(17, 18, 7) + C(17, 18, 2.8, k) + L('M22 23l12 12M30 31l4-4M26.500 27.500l3-3', 3.6),
  steps: k => F('M11 14h26v20H11Z') + `<text x="24" y="29.500" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="800" font-size="13" fill="${k}">003</text>`,
  pass: k => F('M10 15h28v18H10Z') + `<path d="M10 20h28" stroke="${k}" stroke-width="3"/>` + C(17, 27, 2.600, k) + `<path d="M23 27h10" stroke="${k}" stroke-width="2.4" stroke-linecap="round"/>`,
  window: k => F('M12 11h24v26H12Z') + F('M15.500 14.500h17v10h-17Z', k) + C(28, 18.500, 2.200) + `<path d="M15.500 31h17" stroke="${k}" stroke-width="2.600"/>`,
  change: () => L('M12 18h20M26 12l6 6-6 6M36 30H16M22 24l-6 6 6 6', 3.6),
  driver: k => F('M13 17c2-7 20-7 22 0l1 5H12Z') + F('M15 24h18c0 9-4 13-9 13s-9-4-9-13Z') + `<path d="M12 22h24" stroke="${k}" stroke-width="2.200"/>` + C(20.500, 28, 1.500, k) + C(27.500, 28, 1.500, k),
  orange: k => F('M13 12h22c2 0 3 2 3 4v14c0 3-2 5-5 5H15c-3 0-5-2-5-5V16c0-2 1-4 3-4Z') + `<text x="24" y="30" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="17" fill="${k}">M</text>`,
  smile: k => C(24, 24, 13.500) + C(19, 21, 2, k) + C(29, 21, 2, k) + `<path d="M17 27q7 8 14 0" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round"/>`,
  buns: k => F('M10 28c0-8 6-13 14-13s14 5 14 13c0 5-28 5-28 0Z') + `<path d="M17 25c0-4 4-6 7-5 4 1 4 6 0 6-2 0-3-2-1-3" fill="none" stroke="${k}" stroke-width="2.400" stroke-linecap="round"/>`,
  guest: k => F('M10 13c5-2 10-1 14 2 4-3 9-4 14-2v21c-5-2-10-1-14 2-4-3-9-4-14-2Z') + `<path d="M24 16v19M14 19l6 1M14 24l6 1M28 20l6-1M28 25l6-1" stroke="${k}" stroke-width="2" stroke-linecap="round"/>`,
  word: k => F('M10 12h20v13H19l-5 5v-5h-4Z') + F('M33 19h5v13h-3v5l-5-5h-9v-4h12Z') + C(16, 18.500, 1.600, k) + C(20.500, 18.500, 1.600, k) + C(25, 18.500, 1.600, k),
  towel: k => F('M14 11h20v26H14Z') + `<path d="M14 30h20M14 33.500h20" stroke="${k}" stroke-width="2"/>` + L('M10 11h28', 3),
  bouquet: k => C(18, 17, 5) + C(29, 16, 5.500) + C(24, 22, 5) + F('M17 26h14l-6 12h-2Z') + C(18, 17, 1.800, k) + C(29, 16, 1.800, k) + C(24, 22, 1.800, k),
  nose: k => F('M24 34c-9-1-13-8-10-13 3-4 17-4 20 0 3 5-1 12-10 13Z') + C(19, 25, 2.300, k) + C(29, 25, 2.300, k) + L('M24 34v4', 2.800),
  lawyer: k => F('M9 27c5 0 7-10 15-10 3-4 9-3 10 1l5 2-5 2c-1 8-7 12-14 11-5 0-9-3-11-6Z') + C(30, 19.500, 1.500, k) + F('M27 27l5 2-1 3-4-2-4 2 1-4Z', k),
  coin: k => C(24, 24, 13.500) + `<circle cx="24" cy="24" r="9.500" fill="none" stroke="${k}" stroke-width="2"/>` + `<path d="M24 18.500l1.700 3.600 3.900.5-2.900 2.700.8 3.900-3.500-1.900-3.500 1.900.8-3.900-2.900-2.700 3.900-.5Z" fill="${k}"/>`,
  red: k => F('M11 19h26l-2 18H13Z') + L('M18 19c0-10 12-10 12 0', 3) + `<path d="M26 22l-6 7h5l-3 6 7-8h-5Z" fill="${k}"/>`,
  last: () => F('M14 10h20v3H14ZM14 35h20v3H14ZM16 14h16c0 6-5 7-5 10s5 4 5 10H16c0-6 5-7 5-10s-5-4-5-10Z'),
  watch: k => C(24, 26, 11.500) + F('M21 9h6v5h-6Z') + `<path d="M24 26v-7M24 26l5 3" stroke="${k}" stroke-width="2.800" stroke-linecap="round"/>` + L('M35 14l3 3', 3),
  grudge: k => C(24, 25, 13) + `<path d="M15 19l6 3M33 19l-6 3M18 33q6-5 12 0" fill="none" stroke="${k}" stroke-width="2.800" stroke-linecap="round"/>` + C(19.500, 25, 1.800, k) + C(28.500, 25, 1.800, k),
  ticket: k => F('M8 17h32v5c-3 0-3 5 0 5v5H8v-5c3 0 3-5 0-5Z') + `<path d="M24 19.500l1.400 3 3.200.4-2.300 2.200.6 3.200-2.900-1.600-2.900 1.600.6-3.200-2.300-2.200 3.200-.4Z" fill="${k}"/>`,
  set: () => C(17.500, 17.500, 6.500, '#7fdca6') + C(30.500, 17.500, 6.500, '#8fc3ff') + C(17.500, 30.500, 6.500, '#ffd75e') + C(30.500, 30.500, 6.500, '#ff9a86'),
  twin: k => F('M9 15h18v18H9Z') + `<path d="M20 20h20v20H20Z" fill="#fff" stroke="${k}" stroke-width="2.500"/>` + `<text x="30" y="34.500" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="13" fill="${k}">2</text>`,
  piggy: k => F('M10 25c0-7 6-11 13-11 4 0 6 1 8 3l5-2-1 5 3 4v5h-3l-3 3v4h-5v-3h-7v3h-5v-5c-3-1-5-3-5-6Z') + C(31, 22, 1.500, k) + `<path d="M19 18h7" stroke="${k}" stroke-width="2.400" stroke-linecap="round"/>`,
};
const BOSS = {
  piano: k => F('M9 12h30v13H9Z') + F('M9 27h30v6H9ZM11 33h4v5h-4ZM33 33h4v5h-4Z') + `<path d="M15 27v4M21 27v4M27 27v4M33 27v4" stroke="${k}" stroke-width="2.400"/>`,
  swan: k => F('M10 30c2 7 25 8 29-4-5 2-8-2-13-2-4 0-6 3-9 3-2 0-3-1-3-3 0-4 5-6 5-10 0-3-2-5-5-5-3 0-5 2-5 4l-4 2 6 1c1 3-3 6-3 10 0 2 1 3 2 4Z') + C(14.500, 13.500, 1.300, k) + `<path d="M21 30c5 2 10 1 14-3" fill="none" stroke="${k}" stroke-width="2" stroke-linecap="round"/>`,
  race: k => C(24, 16, 6) + F('M11 38c0-9 6-14 13-14s13 5 13 14Z') + F('M30 27h9v9h-9Z') + `<path d="M30 30.500h9M34.500 27v9" stroke="${k}" stroke-width="1.600"/>` + F('M17 14c1-7 13-7 14 0l4 1H17Z'),
  mayor: k => F('M13 9h22v24H13Z') + `<path d="M17 15h14M17 20h14M17 25h8" stroke="${k}" stroke-width="2.200" stroke-linecap="round"/>` + F('M20 35h8v5h-8Z') + C(24, 34, 3.600),
  across: k => C(12, 34, 4.500) + `<path d="M34 9c5 0 8 3 8 8 0 5-8 12-8 12s-8-7-8-12c0-5 3-8 8-8Z" fill="#fff"/>` + C(34, 17, 2.800, k) + `<path d="M17 34h8c6 0 9-1 9-4" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 5.500" stroke-linecap="round"/>`,
};
export const colourOfThing = id => COLOURS[ITEMS[id]?.c]?.hex || '#59627c';
export const thingIcon = (id, px = 40, cls = '') => { const k = colourOfThing(id); return `<svg class="thing ${cls}" data-thing="${id}" width="${px}" height="${px}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="${k}"/>${ART[id]?.(k) || ''}</svg>`; };
export const bossIcon = (id, px = 40) => `<svg class="thing boss" data-boss="${id}" width="${px}" height="${px}" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#15262b"/>${BOSS[id]?.('#15262b') || ''}</svg>`;
export const DRAWN = Object.keys(ART), BOSSES_DRAWN = Object.keys(BOSS);
