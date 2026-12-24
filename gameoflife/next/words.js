// The few words 2.0 says, in its three languages.
export const WORDS = {
  petal: { en: 'Catch a petal.', fi: 'Ota terälehti.', ja: '花びらを受けて。' },
  wind: { en: 'Ride the wind.', fi: 'Lennä tuulella.', ja: '風にのって。' },
  whale: { en: 'Follow a whale down.', fi: 'Seuraa valasta.', ja: '鯨といっしょに沈む。' },
  stay: { en: 'Stay fifty years.', fi: 'Viivy 50 vuotta.', ja: '五十年、そばに。' },
  north: { en: 'Find north.', fi: 'Etsi pohjoinen.', ja: '北をさがして。' },
  stone: { en: 'Balance a stone.', fi: 'Tasapainota kivi.', ja: '石をつりあわせて。' },
  out: { en: 'Now go outside.', fi: 'Mene nyt ulos.', ja: 'さあ、外へ。' },
};
// lettering on the picture's own pixel grid: the dot typeface, cut hard at 16px
const kept = new Map();
export function letters(str) {
  if (kept.has(str)) return kept.get(str);
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); g.font = '16px DotGothic16';
  c.width = Math.ceil(g.measureText(str).width) + 2; c.height = 22; g.font = '16px DotGothic16'; g.textBaseline = 'top'; g.fillText(str, 1, 2);
  const d = g.getImageData(0, 0, c.width, 22).data, on = []; for (let i = 0; i < c.width * 22; i++) if (d[i * 4 + 3] > 120) on.push([i % c.width, Math.floor(i / c.width)]);
  const out = { w: c.width, on }; kept.set(str, out); return out;
}
// `show` 0..1 writes it on from the left; `size` is whole pixels
export function write(b, str, cx, y, ink, paper, show = 1, size = 1) {
  const { w, on } = letters(str), x0 = Math.round(cx - w * size / 2), upto = show * w;
  if (paper) for (const [x, Y] of on) if (x < upto) for (let j = -1; j <= size; j++) for (let i = -1; i <= size; i++) b.px(x0 + x * size + i, y + Y * size + j, paper);
  for (const [x, Y] of on) if (x < upto) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) b.px(x0 + x * size + i, y + Y * size + j, ink);
}
