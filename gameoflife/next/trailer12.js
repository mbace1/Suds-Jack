// The later trailers, cut on the beat, each place at its best moment: `twelve`,
// `six` (the newest), or the id of one place for a short clip of its own.
// Same rule as the first: the real scenes, played by a scripted thumb.
import { W, H, Buf, hex, clamp, span } from './buf.js';
import { PLACES } from './places.js';
import { WORDS, write } from './words.js';
const FPS = 30, BEAT = .6, PALE = hex('#fffaf0'), INK = hex('#1b1620'), { sin, cos, hypot, min, abs } = Math, Q = new URLSearchParams(location.search), lang = Q.get('lang') || 'en', set = Q.get('set') || 'twelve';
const SAYS = { en: [set === 'six' ? 'Six new places.' : 'Twelve quiet places.', 'One thumb.', 'Small games that', 'send you outside.'], fi: [set === 'six' ? 'Kuusi uutta paikkaa.' : 'Kaksitoista paikkaa.', 'Yksi peukalo.', 'Pieniä pelejä, jotka', 'vievät ulos.'], ja: [set === 'six' ? '新しい場所が、六つ。' : '静かな場所が、十二。', '親指ひとつで。', '外へ送りだす、', '小さなゲーム。'] }[lang];
await document.fonts.load('16px Dot', 'Aあ外'); await document.fonts.ready;
const hold = (x, y) => () => [x, y], share = s => 1 - s.lamps.filter(q => q.on).length / s.all;
// beats on screen, where to come in, and where the thumb is (nothing = lifted)
const SETS = { six: [
  { id: 'goose', beats: 17, from: s => s.t > .3, hand: (s, t) => t < 1.5 || s.go ? null : t < 1.68 ? [90, 170] : t < 3.1 ? null : [90, min(256, 190 + (t - 3.1) * 44)] },
  { id: 'tree', beats: 12, from: s => s.t > .3, hand: (s, t) => t < .3 || s.all ? null : [-10 + t * 40, 222 + 14 * sin(t * 1.7)] },
  { id: 'storm', beats: 18, from: s => s.t > 1.7, hand: (s, t) => t < .3 ? null : [74, 160] },
  { id: 'eel', beats: 15, speed: 1.9, from: s => s.p > .06, hand: s => s.gone ? null : [s.x, s.y + 3] },
  { id: 'seam', beats: 14, from: s => s.p.filter(q => q.set).length >= 2, hand: s => s.aim() },
  { id: 'tide', beats: 21, from: s => s.t > .4, hand: (s, t) => t < .3 ? null : s.stage ? [90, 128] : [162, 100] } ], twelve: [

  { id: 'petal', beats: 9, from: s => s.t > .4, hand: (s, t) => t < .8 || s.done ? null : [78 + 3 * sin(t * 2), 206] },
  { id: 'wind', beats: 6, from: s => s.t > .3, hand: s => [92, s.wind(s.x + 8)] },
  { id: 'berry', beats: 5, from: s => s.got >= 1, hand: s => { const b = s.b.find(q => q.on); return s.got < 4 && b ? [b.x, b.y] : null; } },
  { id: 'cairn', beats: 6, from: s => s.t > .3, hand: (s, t) => s.last.set || t < .3 || t > 2.3 ? null : s.held ? [91, 186] : [s.last.x, s.last.y] },
  { id: 'murmur', beats: 7, from: s => s.t > 1.6, hand: (s, t) => [90 + 46 * sin(t * 1.5), 96 + 34 * cos(t * 1.9)] },
  { id: 'city', beats: 9, from: s => s.t > .2, hand: (s, t) => share(s) === 1 ? null : [90 + 84 * sin(t * 4.2), 226 - ((t * 19) % 100)] },
  { id: 'stars', beats: 5, from: s => s.got >= 2, hand: s => s.got < 7 ? s.constructor.pts[s.got] : null, slow: 4 },
  { id: 'pond', beats: 9, from: s => s.bold > 2.8, hand: hold(92, 262) },
  { id: 'whale', beats: 10, from: s => s.d > .3, hand: (s, t) => [84 + 30 * sin(t * 1.3), s.d < .7 ? 160 : 200] },
  { id: 'ice', beats: 6, from: s => s.d > .8, hand: s => s.note || s.d >= [.3, .62, 1][s.mark] ? null : [90, 200] },
  { id: 'snow', beats: 10, speed: 1.6, from: s => s.got > .5, hand: hold(104, 232) },
  { id: 'mist', beats: 15, from: s => s.clear > .25, hand: () => null },
] };
const ALL = [...SETS.twelve, ...SETS.six], SHOTS = SETS[set] || ALL.filter(q => q.id === set).map(q => ({ ...q, beats: q.beats + 7 })), LAST = SHOTS.at(-1), END = LAST.beats * BEAT - 9; // the last nine seconds say where to go
const out = new Buf(), events = [], quiet = () => {}; let n = 0, i = -1, s, q, t0 = 0, age = 0, m = { x: 90, y: 250, on: 0 }, last = 0;
function tick(dt, say) { const a = q.hand(s, age); if (a) { const k = q.slow ? min(1, q.slow / (hypot(a[0] - m.x, a[1] - m.y) || 1)) : .2; m.x += (a[0] - m.x) * k; m.y += (a[1] - m.y) * k; } m.on = clamp(m.on + (a ? .2 : -.15)); s.step(dt, a ? { x: m.x, y: m.y, down: true } : { x: m.x, y: m.y, down: false }, say); age += dt; }
function cut() { i++; q = SHOTS[i]; if (!q) return; s = new (PLACES.find(p => p.id === q.id).at)(); age = 0; m = { x: 90, y: 230, on: 0 }; for (let k = 0; k < 1200 && !q.from(s); k++) tick(1 / FPS, quiet); q.t0 = n; events.push([+(n / FPS).toFixed(3), 'cut:' + q.id]); if (q.id !== 'berry') age = q.id === 'city' || q.id === 'wind' ? age : 0; }
const line = (str, y, t, a, z, size) => { const k = min(span(t, a, a + .45), 1 - span(t, z, z + .2)); if (k > 0) write(out, str, W / 2, y, PALE, INK, k, size); };
cut();
function step() {
  if (n - q.t0 >= q.beats * BEAT * FPS) { cut(); if (!q) return false; }
  const t = (n - q.t0) / FPS, len = q.beats * BEAT; tick((q.speed || 1) / FPS, name => events.push([+(n / FPS).toFixed(3), name])); s.draw(out);
  if (m.on > 0 && !['murmur', 'pond', 'snow', 'eel', 'storm', 'tide'].includes(q.id)) { const r = 13 - 4 * m.on; out.ring(m.x, m.y, r + 1, INK); out.ring(m.x, m.y, r, PALE); }
  if (i === 0 && SETS[set]) { line(SAYS[0], 26, t, .3, 2.6); line(SAYS[1], 46, t, 1, 2.6); line(WORDS[s.cap][lang], 288, t, 2.9, len - .4); }
  else if (q !== LAST) line(s.note?.[0] === 'n' ? s.note.slice(1) : WORDS[s.cap in WORDS && !['read', 'roost'].includes(s.cap) ? s.cap : { ice: 'ice', murmur: 'hawk', whale: 'whale' }[q.id]][lang], 288, t, .1, len - .35);
  else { const e = t - END; line(s.note ? '' : WORDS[s.cap][lang], 288, t, .1, END + 2); if (e > 2.4) { line(WORDS.out.en, 34, e, 2.4, 4.5); line(WORDS.out.fi, 56, e, 2.8, 4.5); line(WORDS.out.ja, 78, e, 3.2, 4.5); } line('The Game', 24, e, 4.8, 99, 2); line('of Life', 58, e, 5.05, 99, 2); line(SAYS[2], 272, e, 5.7, 99); line(SAYS[3], 290, e, 6, 99); if (abs(e - 4.8) < .017) events.push([+(n / FPS).toFixed(3), 'title']); }
  n++; return true;
}
let over = false;
window.frames_ = k => { const a = new Uint8Array(k * W * H * 4); let j = 0; for (; j < k && !over; j++) { if (!step()) { over = true; break; } a.set(new Uint8Array(out.d.buffer), j * W * H * 4); } let r = ''; for (let o = 0; o < j * W * H * 4; o += 32768) r += String.fromCharCode.apply(null, a.subarray(o, min(j * W * H * 4, o + 32768))); return { n: j, data: btoa(r), events }; };
