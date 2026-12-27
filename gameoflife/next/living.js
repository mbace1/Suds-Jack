// The world outside gets in: your own hour, and weather passing through.
import { W, H, TOP, ROWS, hex, bay, hash, noise } from './buf.js';
const { sin, min, max, floor, round } = Math;
// the light, by the clock and the season
export function light(hour, season) {
  const [up, down] = { winter: [8, 16], spring: [6, 20], summer: [4, 22], autumn: [7, 18] }[season] || [6, 20];
  return hour < up - 1 || hour >= down + 1 ? 'night' : hour < up + 1 ? 'dawn' : hour >= down - 1 ? 'dusk' : 'day';
}
const GRADE = { dawn: [[.96, 12], [.86, 12], [.9, 26]], dusk: [[1, 14], [.8, 6], [.72, 24]], night: [[.36, 2], [.4, 6], [.5, 24]] }, tables = {};
export function grade(b, name, stars, t = 0) {
  const g = GRADE[name]; if (!g) return; const [R, G, L] = tables[name] ??= g.map(([k, a], j) => Uint32Array.from({ length: 256 }, (_, i) => min(255, round(i * k + a)) << 8 * j)), d = b.d;
  for (let i = 0; i < d.length; i++) { const c = d[i]; d[i] = 0xff000000 | R[c & 255] | G[c >> 8 & 255] | L[c >> 16 & 255]; }
  if (stars && name === 'night') for (let i = 0; i < 60; i++) { const y = TOP + hash(i, 71) ** 1.4 * (24 - TOP); b.tint(hash(i, 70) * W, y, hex('#fff4dc'), .3 + hash(i, 72) * .6 + .1 * sin(t * 2 + i)); }
}
// the same weather all day, and mostly none
export function weather(place, date, season) {
  const can = (place.air || []).filter(a => a !== 'snow' || season === 'winter').filter(a => a !== 'rain' || season !== 'winter'); if (!can.length) return null;
  const n = date.getFullYear() * 400 + date.getMonth() * 31 + date.getDate(), k = [...place.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7); return hash(n, k) < .4 ? can[floor(hash(n, k + 1) * can.length)] : null;
}
const WET = hex('#cfe0ee'), WHITE = hex('#ffffff'), MIST = hex('#dfe2e6');
export function air(b, kind, t, ground) { // `ground`: below here is earth, and nothing falls through it
  const low = ground || H, floorY = ground ? ground - 6 : 210;
  if (kind === 'rain') {
    for (let i = 0; i < 110; i++) { const s = hash(i, 3), y = TOP + ((hash(i, 2) + t * (.85 + s * .5)) % 1) * ROWS, x = ((hash(i, 1) * 220 - (y - TOP) * .1) % 220 + 220) % 220 - 10; for (let k = 0; k < 6 + s * 5; k++) if (y + k < low) b.tint(x - k * .1, y + k, WET, .22 + s * .22); }
    for (let i = 0; i < 26; i++) { const q = (t * 1.7 + hash(i, 5)) % 1, n = floor(t * 1.7 + hash(i, 5)), x = hash(i, n) * W, y = floorY + hash(n, i) * (low - floorY), r = q * (2 + (y - floorY) / 26); for (let a = 0; a < 12; a++) b.tint(x + Math.cos(a / 12 * 6.283) * r, y + sin(a / 12 * 6.283) * r * .4, WET, .5 * (1 - q)); }
  } else if (kind === 'snow') for (let i = 0; i < 130; i++) { const s = hash(i, 3), y = TOP + ((hash(i, 2) + t * (.05 + s * .07)) % 1) * ROWS, x = ((hash(i, 1) * W + 9 * sin(t * .7 + i) - t * 5) % W + W) % W, c = s > .4 ? WHITE : hex('#dfe4f4'); if (y > low) continue; b.px(x, y, c); if (s > .6) { b.px(x + 1, y, c); b.px(x, y + 1, c); b.px(x + 1, y + 1, c); } }
  else if (kind === 'fog') for (let y = 120; y < 300; y++) { const e = 1 - Math.abs(y - 212) / 90; for (let x = 0; x < W; x++) { const n = noise(x / 40 + t * .07, y / 13) * .65 + noise(x / 13 - t * .11, y / 6) * .35, k = (n + e * .5 - .76) * 1.7; if (k > 0) { const q = floor(min(.6, k) * 6 + bay(x, y)) / 6; if (q > 0) b.tint(x, y, MIST, min(.62, q)); } } }
}
