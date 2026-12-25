// Toko Move v4.4 — the pictures NIGHT's secrets need (secrets.js): a small one for the card, in the place of the
// face that is talking, and THE DRAWING, the sheet two people at a stop compared your bag to, ticked off night by
// night. Drawn in code, flat, in the street's own ink. A part is odd, never gory: no blood, no wounds.
import { PARTS, partsDone } from './secrets.js?v=4';
const INK = '#1a1f33', PINK = '#f4a3a8', DEEP = '#d9737f', ICE = '#c9ebf4', W = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const HAND = `<path d="M8 40V27c-3-4-5-7-3-9 2-1 3 1 5 3V10c0-3 4-3 4 0v8-10c0-3 4-3 4 0v10-8c0-3 4-3 4 0v17c0 5-2 8-3 13Z" fill="${PINK}" ${W}/>`;
// each in a 48 box, on nothing
export const PART = {
  zombie: `<path d="M13 44c-2-9-2-17 1-23 3-7 11-10 19-7l3 5-8 4c-4 4-4 12-2 21Z" fill="#5a4636" ${W}/><path d="M29 20c6-3 12-1 13 4 1 6-3 10-8 10-4 0-7-3-7-7Z" fill="#ced0b2" ${W}/><path d="M31 15c5-3 12 0 12 8-5 0-9-1-12-8Z" fill="#4a2e1c" ${W}/><path d="M30 26c2 0 4 1 5 2-1 2-2 4-4 4-2-1-2-4-1-6Z" fill="#7d7f66"/><path d="M35 25l4 1M34 30l3 1" ${W}/><path d="M14 38l3 1-1 3 3 2" fill="none" ${W}/><path d="M24 24c0 6 1 10 3 15" fill="none" ${W}/>`,
  heart: `${[[INK, 8.6], [PINK, 4.4]].map(([c, w]) => `<path d="M20 17c-1-6 0-9 4-12M26 17c0-6 4-9 10-9M31 16c3-3 6-3 9-2" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('')}<path d="M24 41C9 31 7 22 9 16c2-6 10-7 15 0 5-7 13-6 15 0 2 6 0 15-15 25Z" fill="${DEEP}" ${W}/><path d="M14 19c0-3 2-4 4-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`,
  hands: HAND + `<path d="M40 40V27c3-4 5-7 3-9-2-1-3 1-5 3V10c0-3-4-3-4 0v8-10c0-3-4-3-4 0v10-8c0-3-4-3-4 0v17c0 5 2 8 3 13Z" fill="${PINK}" ${W}/>`,
  ear: `<path d="M17 38c-6-5-9-15-6-23C14 7 25 4 32 9c7 6 5 15 0 20-3 3-3 6-5 10-2 4-7 3-10-1Z" fill="${PINK}" ${W}/><path d="M18 18c2-6 10-6 11 0 0 5-6 5-6 10M18 24c1 3 0 5 1 7" fill="none" ${W}/>`,
  stomach: `<path d="M17 5c0 8 1 11 7 12 9-3 17 3 16 12-1 10-13 15-24 11-4-1-6 2-6 4H5c0-6 3-9 8-9 6 0 6-4 3-9-4-6-6-13-5-21Z" fill="${PINK}" ${W}/><path d="M27 23c5 0 8 4 7 8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M21 31q4 4 8 1" fill="none" ${W}/>`,
  legs: `<path d="M12 5h11l-1 17-3 15h-7l1-15Z" fill="${PINK}" ${W}/><path d="M25 5h11l1 17 3 12-7 3-6-15Z" fill="${PINK}" ${W}/><path d="M9 37h12v6H6c0-3 1-5 3-6ZM33 36l8-3c2 2 5 3 6 6l-13 4Z" fill="#31466f" ${W}/>`,
  face: `<circle cx="24" cy="24" r="17" fill="none" ${W} stroke-dasharray="4 4"/><path d="M17 20v3M31 20v3M16 29q8 7 16 0" fill="none" ${W} opacity=".55"/>`,
};
// (v4.7) the rest of the bag (goods.js), each in the same 48 box
Object.assign(PART, {
  guns: `<g ${W}><path d="M5 17h33v-4h3v4h2v8H25l-2 4h-5l-3 13H6l3-14c-3-1-4-3-4-6Z" fill="#3b4256"/><path d="M5 17h38v4H5Z" fill="#59627c"/><path d="M23 25c0 5-2 6-6 6" fill="none"/></g><path d="M10 13h4M9 19h14" stroke="#8d97b3" stroke-width="1.8" stroke-linecap="round"/><path d="M9 33l5 1M8 37l5 1" stroke="#59627c" stroke-width="1.8"/>`,
  flour: `<path d="M12 13c-5 10-7 20-4 29h32c3-9 1-19-4-29Z" fill="#f4efe2" ${W}/><path d="M11 5h26l-2 8H13Z" fill="#fffaf0" ${W}/><path d="M17 25h14M24 20v14" stroke="#c9bfa6" stroke-width="2.6" stroke-linecap="round"/><path d="M33 34l6 2-2 5 7 2" fill="none" ${W}/><g fill="#fffaf0" stroke="${INK}" stroke-width="1.4"><circle cx="42" cy="33" r="1.8"/><circle cx="45" cy="38" r="1.4"/><circle cx="43" cy="28" r="1.2"/></g>`,
  cash: `<g ${W}><path d="M6 21 30 13l13 8-24 9Z" fill="#e9a35c"/><path d="M6 21v13l13 9V30Z" fill="#c9803f"/><path d="M19 30v13l24-9V21Z" fill="#f0c491"/></g><path d="M19 34.500l24-9M19 38.800l24-9" stroke="#b06f36" stroke-width="1.4"/><path d="M16 17.600l13 8.600v4l-3 1-13-9Z" fill="#fff6e4" ${W}/><g fill="#7fb7e8" stroke="${INK}" stroke-width="1.4"><path d="M34 41c2 3 1 5-1 5s-3-2 1-5ZM12 41c2 3 1 5-1 5s-3-2 1-5Z"/></g>`,
  names: `<g ${W}><path d="M17 7 38 5l3 32-21 2Z" fill="#6d2230"/><path d="M12 9h21v33H12Z" fill="#8f2f3f"/><path d="M8 12h21v33H8Z" fill="#a83c4c"/></g><circle cx="18.5" cy="24" r="6" fill="none" stroke="#f2cd7a" stroke-width="2"/><path d="M13 35h11M14.5 39h8" stroke="#f2cd7a" stroke-width="2" stroke-linecap="round"/>`,
  chain: `<path d="M8 6c0 17 6 25 16 25S40 23 40 6" fill="none" stroke="${INK}" stroke-width="8.400" stroke-linecap="round"/><path d="M8 6c0 17 6 25 16 25S40 23 40 6" fill="none" stroke="#f2b632" stroke-width="4.200" stroke-linecap="round" stroke-dasharray="3.600 4.600"/><circle cx="24" cy="35" r="8.500" fill="#f2b632" ${W}/><path d="M24 30.500v9M20.500 33h7M20.500 37h7" stroke="${INK}" stroke-width="1.800" stroke-linecap="round"/>`,
  // the police (v5.1): the lamp on the roof
  police: `<path d="M8 38h32v6H8Z" fill="#3b4256" ${W}/><path d="M12 38V24c0-7 5-11 12-11s12 4 12 11v14Z" fill="#2f6bff" ${W}/><path d="M18 33v-9c0-3 2-5 5-5" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><path d="M24 3v5M8 8l4 4M40 8l-4 4" stroke="#2f6bff" stroke-width="3" stroke-linecap="round"/>`,
  glove: `<path d="M8 5h32v38H8Z" fill="#dfeaf0" fill-opacity=".9" ${W}/><path d="M8 5h32v7H8Z" fill="#c2412d" ${W}/><g transform="translate(9 11) scale(.72)">${HAND.replaceAll(PINK, '#2a2f45').replace(/<\/?g[^>]*>/g, '')}</g><path d="M28 34h9M28 38h6" stroke="#7b8792" stroke-width="1.8" stroke-linecap="round"/>`,
});
const box = `<path d="M7 19h34v22H7Z" fill="#e9f4f7" ${W}/><path d="M5 12h38v7H5Z" fill="#7cc4dc" ${W}/><path d="M17 12V7h14v5" fill="none" ${W}/><path d="M24 24v12M18.8 27l10.4 6M29.2 27l-10.4 6" stroke="#4f9fbd" stroke-width="2.4" stroke-linecap="round"/>`;
const key = `<circle cx="24" cy="20" r="6.5" fill="#fff3d6"/><path d="M21 23h6l3 13H18Z" fill="#fff3d6"/>`;
const GOODS_ICONS = ['guns', 'flour', 'cash', 'names', 'chain', 'glove'];
export const secretIcon = (id, px = 44) => { const part = PART[id];
  return `<svg class="evFace secretIcon" data-icon="${part ? id : id === 'box' ? 'box' : 'key'}" width="${px}" height="${px}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="${GOODS_ICONS.includes(id) ? '#f0b98a' : part || id === 'box' ? ICE : '#6b4bb0'}"/><g transform="translate(24 24) scale(.7) translate(-24 -24)">${part || (id === 'box' ? box : '')}</g>${part || id === 'box' ? '' : key}</svg>`; };

// where each part sits on the sheet: x, y, scale
const ON = { face: [40, 6, .84], ear: [77, 22, .3], heart: [62, 62, .42], stomach: [47, 84, .5], hands: null, legs: [41, 122, .82] };
const tick = (x, y) => `<path d="M${x} ${y}l4 5 8-10" fill="none" stroke="#2f7a4a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
export function drawingSvg(n, face = '') {
  const have = partsDone(n), has = id => have.includes(id), at = (id, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${PART[id]}</g>`;
  const ghost = `<g fill="none" stroke="#7b7566" stroke-width="1.8" stroke-dasharray="4 4" stroke-linecap="round"><circle cx="60" cy="27" r="16"/><path d="M52 44v7c-13 2-17 6-19 16l-6 32M68 44v7c13 2 17 6 19 16l6 32M42 68v50M78 68v50M42 118l3 45M78 118l-3 45M60 122v38"/></g>`;
  const marks = { face: [96, 24], ear: [96, 44], heart: [96, 74], stomach: [14, 88], hands: [10, 128], legs: [94, 146] };
  return `<svg class="theDrawing" viewBox="0 0 120 176" role="img" aria-label="the drawing: ${have.length} of ${PARTS.length} delivered"><rect x="1" y="1" width="118" height="174" rx="3" fill="#f3ead3" stroke="#cbbf9f"/><path d="M1 58h118M1 116h118" stroke="#e2d6b8"/>${ghost}`
    + PARTS.filter(has).map(id => id === 'hands' ? `<g transform="translate(12 98) scale(.42)">${half(0)}</g><g transform="translate(88 98) scale(.42)">${half(1)}</g>` : id === 'face' && face ? `<image href="${face}" x="42" y="9" width="36" height="36"/>` : at(id, ...ON[id])).join('')
    + have.map(id => tick(...marks[id])).join('') + '</svg>';
}
// one hand of the pair, and its mirror
const one = PART.hands.split('</g>')[0].replace('', '');
const half = m => (m ? `<g transform="translate(48 0) scale(-1 1)">${one}</g>` : one);

// THE COLD BOX, large, in front of the street while its card is up: shut and ticking for the three hints, then
// open, with what is in it standing in its own light
const lidded = `<path d="M34 92h132v78H34Z" fill="#dceff4" ${W}/><path d="M34 92h132v14H34Z" fill="#b9dbe6"/><path d="M100 118v36M84.4 127l31.2 18M115.6 127l-31.2 18" stroke="#4f9fbd" stroke-width="5" stroke-linecap="round"/><path d="M34 170h132" ${W}/>`;
// what the goods come in (v4.7): a brown parcel, split along the top, in a light that is not a good one
const brown = icon => `<svg class="coldBox open goods" data-icon="${icon}" viewBox="0 0 200 190" aria-hidden="true"><defs><radialGradient id="hotGlow"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".9"/><stop offset=".45" stop-color="#ff7a3c" stop-opacity=".34"/><stop offset="1" stop-color="#ff3c2a" stop-opacity="0"/></radialGradient></defs><circle class="glow" cx="100" cy="66" r="92" fill="url(#hotGlow)"/>`
  + `<path d="M40 92 22 70l26-14 20 12 18-8 16 9 20-10 14 9 20-6 22 16-18 14Z" fill="#8a6238" ${W}/><path d="M42 90 56 70h88l14 20Z" fill="#1a1010"/><g class="part"><g transform="translate(55 2) scale(1.9)">${PART[icon]}</g></g><path d="M34 90l14 7 12-6 15 7 13-8 14 8 16-7 12 6 15-7 21 4v76H34Z" fill="#b98a55" ${W}/><path d="M92 97h18v73H92Z" fill="#d9b98a" opacity=".75"/><path d="M34 170h132" ${W}/><g transform="rotate(-4 60 136)"><path d="M42 124h36v22H42Z" fill="#fff3d6" ${W}/><path d="M48 131h24M48 138h16" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g></svg>`;
export function boxSvg(icon) {
  if (GOODS_ICONS.includes(icon)) return brown(icon);
  const part = PART[icon];
  return `<svg class="coldBox${part ? ' open' : ''}" data-icon="${icon}" viewBox="0 0 200 190" aria-hidden="true"><defs><radialGradient id="coldGlow"><stop offset="0" stop-color="#d8fbff" stop-opacity=".95"/><stop offset=".45" stop-color="#8fe4f7" stop-opacity=".5"/><stop offset="1" stop-color="#8fe4f7" stop-opacity="0"/></radialGradient></defs>`
    + (part ? `<circle class="glow" cx="100" cy="66" r="92" fill="url(#coldGlow)"/><path d="M26 86 44 58h112l18 28Z" fill="#5fb0cc" ${W}/><path d="M40 84 51 66h98l11 18Z" fill="#20304f"/>` : `<g class="lid"><path d="M28 74h144v20H28Z" fill="#7cc4dc" ${W}/><path d="M78 74V60h44v14" fill="none" ${W}/></g>`)
    + (part ? `<g class="part"><g transform="translate(55 2) scale(1.9)">${part}</g></g>` : '') + lidded + (part ? `<g transform="rotate(-5 60 118)"><rect x="40" y="110" width="38" height="17" rx="2" fill="#fff3d6" ${W}/><path d="M59 124v-9M55 118l4-4 4 4" fill="none" ${W}/></g>` : '') + '</svg>';
}
