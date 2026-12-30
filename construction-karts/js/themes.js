// One hour per place. Colours only: everything drawn reads these tables, and
// the Long Haul blends the light from one to the next as you drive.
export const THEMES = [
  { // 0 groundworks — morning
    name: 'groundworks', zenith: '#5fb4ea', horizon: '#ffe3bd', haze: '#f7dcb8', sun: '#ffdca6', sunI: 3.5, sunDir: [0.62, 0.5, 0.42], hemi: ['#cfe6ff', '#d6a873', 1.15], env: 0.55,
    fog: [170, 760], tops: ['#dba35a', '#e3b06a', '#d3984f', '#e8bb78'], grass: ['#86b548', '#95c151', '#78a740'], grassAt: 0.1, wall: '#c99a60', road: '#a89f92', kerb: ['#ff7a1f', '#fff4df'], bar: ['#f4e7cd', '#ff8a2a'], dirt: '#c58d4c',
    amp: 9, trees: 0.35, lamp: 0, wet: 0, exposure: 0.98, grade: [1.03, 1.0, 0.95], cloud: '#fffaf0', water: '#3fb3c9' },
  { // 1 pipeworks — noon
    name: 'pipeworks', zenith: '#239fe6', horizon: '#d8f4ff', haze: '#d3eef4', sun: '#fff4dc', sunI: 3.7, sunDir: [0.3, 0.85, 0.35], hemi: ['#d5f0ff', '#9fbcb4', 1.2], env: 0.6,
    fog: [180, 800], tops: ['#bfcac5', '#cdd6cf', '#b1bfbb', '#d9dfd4'], grass: ['#5fb0a2', '#6fbcaa', '#54a294'], grassAt: 0.2, wall: '#b69b74', road: '#93a4ac', kerb: ['#1f8fe0', '#f5fbff'], bar: ['#e9efe9', '#1f8fe0'], dirt: '#a9b3a7',
    amp: 7, trees: 0.12, lamp: 0, wet: 0.12, exposure: 0.93, grade: [0.97, 1.01, 1.04], cloud: '#ffffff', water: '#16b3bf' },
  { // 2 grove — golden hour
    name: 'grove', zenith: '#5a97d6', horizon: '#ffcf8a', haze: '#f0c48e', sun: '#ffa94a', sunI: 4.0, sunDir: [0.78, 0.3, -0.38], hemi: ['#d9e2ff', '#8d8d4a', 1.05], env: 0.55,
    fog: [150, 760], tops: ['#78a03a', '#88ae43', '#6a9334', '#98b84e'], grass: ['#5d8a30', '#a4b04a', '#8a9c3a'], grassAt: 0.05, wall: '#a9763e', road: '#bfa382', kerb: ['#d9402c', '#fff0d2'], bar: ['#8f5f36', '#f2d9a6'], dirt: '#9a6c3d',
    amp: 13, trees: 1, lamp: 0, wet: 0, exposure: 1.0, grade: [1.03, 1.0, 0.97], cloud: '#ffe6c4', water: '#4aa7a5' },
  { // 3 night shift
    name: 'nightshift', zenith: '#0a1030', horizon: '#4a4a8e', haze: '#2a3060', sun: '#8fa9ff', sunI: 1.3, sunDir: [-0.42, 0.66, 0.4], hemi: ['#7f8ed8', '#4a3c5c', 1.05], env: 0.4,
    fog: [90, 480], tops: ['#4a5677', '#53608a', '#424d6c', '#5d6a92'], grass: ['#3f5a6b', '#486579', '#39505f'], grassAt: 0.4, wall: '#6f5c56', road: '#5a6178', kerb: ['#ffc21f', '#2a2c38'], bar: ['#6d7590', '#ffc21f'], dirt: '#4d5168',
    amp: 5, trees: 0.08, lamp: 1, wet: 1, exposure: 1.15, grade: [0.98, 0.99, 1.08], cloud: '#5a66a8', water: '#2a5f9c' },
];
const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const mix = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : a[0] === '#' ? mixHex(a, b, t) : a;
const LIGHT = ['zenith', 'horizon', 'haze', 'sun', 'sunI', 'sunDir', 'hemi', 'env', 'fog', 'lamp', 'wet', 'exposure', 'grade', 'cloud'];
// q = 1.4 is 40% of the way from pipeworks to grove
export function lightAt(q) {
  const a = Math.max(0, Math.min(3, Math.floor(q))), b = Math.min(3, a + 1), t = Math.max(0, Math.min(1, q - a)), o = {};
  for (const k of LIGHT) o[k] = mix(THEMES[a][k], THEMES[b][k], t);
  return o;
}
// what each road skin is cut from: the paper under it, and the slab's own edge.
// The pattern itself is in the road shader (world.js). Order = SKINS in track.js.
export const SKIN = [
  { mat: 0, side: '#b07a45', sm: 0 }, { mat: 4, side: '#a9713f', sm: 4 }, { mat: 2, side: '#c99a60', sm: 3 }, { mat: 5, side: '#e8b01f', sm: 2 },
  { mat: 5, side: '#8a6cff', sm: 5 }, { mat: 5, side: '#f5fbff', sm: 5 }, { mat: 1, side: '#9a6c3d', sm: 0 }, { mat: 5, side: '#2f7fd0', sm: 5 },
];
