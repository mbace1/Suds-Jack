// THE SIX BOXES (v6.0): the picture beside each one on PICK A BOX. The painted ones (PR #769, tools/cut_places.py) wait
// on the same yes as the places and are switched on with them (places.js); until then they are drawn here, in the app's
// own flat colours. Pure: no DOM.
import { showing } from './places.js?v=4';
export const PAINTED = new Set(['flat', 'rattling', 'fragile', 'heavy', 'urgent', 'noaddress']);   // scenes/boxes/<id>.webp
export const BOX_IDS = ['flat', 'rattling', 'fragile', 'heavy', 'urgent', 'noaddress'];
export const BOX_OF = { documents: 'flat', parts: 'rattling', fragile: 'fragile', equipment: 'heavy', express: 'urgent' };
const C = { top: '#f1cf98', left: '#dcae6d', right: '#c1904f', tape: '#fff3d6', ink: '#5d3d1c' };
// a box standing on its corner: w along the right-hand edge, d along the left, h up; the foot of its near corner at (x, y)
const pt = (x, y, a, b, h) => `${(x + (a - b) * .866).toFixed(1)} ${(y - (a + b) * .5 - h).toFixed(1)}`;
function crate(x, y, w, d, h, c = C, mark = '') { const p = (a, b, z) => pt(x, y, a, b, z), poly = (pts, f) => `<path d="M${pts.join('L')}Z" fill="${f}"/>`, m = .42, n = .58;
  return `<ellipse cx="${x + (w - d) * .43}" cy="${y - (w + d) * .22}" rx="${(w + d) * .56}" ry="${(w + d) * .24}" fill="#000" opacity=".28"/>`
    + poly([p(0, 0, 0), p(0, d, 0), p(0, d, h), p(0, 0, h)], c.left) + poly([p(0, 0, 0), p(w, 0, 0), p(w, 0, h), p(0, 0, h)], c.right) + poly([p(0, 0, h), p(w, 0, h), p(w, d, h), p(0, d, h)], c.top)
    + poly([p(w * m, 0, h), p(w * n, 0, h), p(w * n, d, h), p(w * m, d, h)], c.tape) + poly([p(w * m, 0, h), p(w * n, 0, h), p(w * n, 0, h * .66), p(w * m, 0, h * .66)], '#e6d3a8') + mark; }
// something printed on the left-hand side: drawn flat, leaned onto it
const on = (x, y, k, inner) => `<g transform="translate(${x} ${y}) matrix(${.866 * k} ${.5 * k} 0 ${k} 0 0)">${inner}</g>`;
const DRAWN = {
  flat: () => crate(56, 78, 46, 46, 9) + on(26, 65.5, 1, '<path d="M0 0h15v2.200H0zM0 3.600h9v1.800H0z" fill="#5d3d1c"/>'),
  rattling: () => `<g transform="rotate(-7 48 60)">${crate(48, 84, 34, 34, 34)}${on(25, 45, 1, '<circle cx="9" cy="10" r="7" fill="none" stroke="#5d3d1c" stroke-width="3"/><circle cx="9" cy="10" r="2.4" fill="#5d3d1c"/>')}</g><path d="M13 36q-4 8 0 16M7 32q-6 12 0 24M83 42q4 8 0 16M89 38q6 12 0 24" stroke="#c8ff3e" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  fragile: () => crate(48, 86, 33, 33, 40, { ...C, tape: '#e2683c' }) + on(25, 36, 1.05, '<path d="M3 2h12q1 9-4.4 10.600V19h3.400v2.400H4V19h3.400v-6.400Q2 11 3 2Z" fill="#a13d1d"/><path d="M9 2l-2 4 3 2-2 4" stroke="#dcae6d" stroke-width="1.300" fill="none"/>'),
  heavy: () => crate(48, 90, 40, 40, 38, { top: '#c9a06a', left: '#b18246', right: '#8f6431', tape: '#4a5a62' }) + on(20, 45, 1.1, '<path d="M5 8h12l3 13H2Z" fill="#33251a"/><path d="M8 8a3 3 0 1 1 6 0" fill="none" stroke="#33251a" stroke-width="2.400"/>'),
  urgent: () => crate(50, 82, 32, 40, 24, { top: '#ffb199', left: '#e8623c', right: '#c0462a', tape: '#fff6e0' }) + on(22, 52, 1, '<circle cx="9" cy="8" r="7.500" fill="#fff6e0"/><path d="M9 3.500V8l3.500 2" stroke="#8a230b" stroke-width="2" fill="none" stroke-linecap="round"/>') + '<path d="M6 40h12M2 49h13M7 58h9" stroke="#c8ff3e" stroke-width="3" stroke-linecap="round"/>',
  noaddress: () => crate(48, 86, 34, 34, 34, { top: '#d9d4c6', left: '#bdb7a6', right: '#9a9483', tape: '#f4f0e4' }) + on(24, 44, 1.1, '<rect width="18" height="19" rx="2" fill="#15262b"/><path d="M5.500 7a3.600 3.600 0 1 1 5 3.200q-1.500.700-1.500 2.300" stroke="#c8ff3e" stroke-width="2.400" fill="none" stroke-linecap="round"/><circle cx="9" cy="15.700" r="1.500" fill="#c8ff3e"/>'),
};
export function boxPicture(id, px = 84, base = '') {
  if (showing() && PAINTED.has(id)) return `<img class="boxPic" src="${base}scenes/boxes/${id}.webp" alt="" width="${px}" height="${px}">`;
  return `<svg class="boxPic" width="${px}" height="${px}" viewBox="0 0 96 96" style="overflow:visible" aria-hidden="true">${(DRAWN[id] || DRAWN.flat)()}</svg>`;
}
