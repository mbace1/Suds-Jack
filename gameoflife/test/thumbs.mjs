// Clumsy thumbs.  node gameoflife/test/thumbs.mjs
// The browser gate has a robot's steady hand, and passed a place no person could
// finish. Here every place meets hands that shake, wander, miss and tap.
import { setTall } from '../next/buf.js';
import { PLACES } from '../next/places.js';
setTall(60); let bad = 0; const { sin, cos, hypot, floor, min } = Math;
const shake = { steady: () => [0, 0], shaky: t => [2.4 * sin(t * 19) + 1.4 * sin(t * 31), 2.4 * cos(t * 23) + 1.4 * cos(t * 37)], rough: t => [5 * sin(t * 11) + 2 * sin(t * 29), 5 * cos(t * 13) + 2 * cos(t * 27)] };
// where a person would aim, and whether the thumb is down
const aim = {
  petal: (s, t, k) => [[90, 200], [40, 120], [150, 270], [90, 60]][k], wind: s => [92, s.wind(s.x + 6)], whale: () => [84, 190], stars: s => s.constructor.pts[min(6, s.got)], mist: () => null,
  cairn: (s, t) => t % 3 < 1.8 ? (s.held ? [91, 180] : [s.last.x, s.last.y]) : null, berry: s => { const b = s.b.find(q => q.on); return s.got < 4 && b ? [b.x, b.y] : null; }, ice: s => s.note || s.d >= [.3, .62, 1][s.mark] ? null : [90, 200],
  murmur: (s, t) => s.turn >= 1 ? null : [90 + 40 * sin(t), 100 + 30 * cos(t * 1.3)], pond: () => [92, 262], snow: (s, t, k) => [[90, 230], [40, 150], [150, 290], [90, 90]][k], city: (s, t) => [90 + 84 * sin(t * 1.1), 165 + 62 * sin(t * .37)],
  goose: (s, t) => t < .6 ? null : [90, min(250, 190 + (t - .6) * 20)], tree: (s, t) => [90 + 84 * sin(t * .8), 226 + 16 * sin(t * 1.7)], storm: () => [80, 150], eel: s => s.gone ? null : [s.x, s.y], seam: s => s.aim(), tide: s => s.stage ? [90, 90] : [168, 90],
  balloon: s => s.fly || s.fill === 1 ? null : [90, 240], beetle: s => s.aim(), flies: (s, t) => t % 1.1 < .2 ? [90, 200] : null, sauna: (s, t) => t % 5.5 < 3.2 ? [90, 210] : null,
  web: (s, t) => s.hit || s.end ? null : [92 + 28 * Math.cos(t * 2.6), 146 + 28 * Math.sin(t * 2.6)], moss: (s, t) => { const w = s.who.find(w => w.wet < .55); return !w || s.fall || t % 2.6 > 1.4 ? null : [w.home, 150]; }, moons: (s, t) => t % .7 < .2 ? s.aim() : null,
  letter: (s, t) => s.stage === 'come' ? s.k > 1.5 ? [90, 220] : null : s.stage === 'draw' ? s.len > 120 ? null : [90 + 30 * Math.cos(t * 2.4), 128 + 28 * Math.sin(t * 2.4)] : s.stage === 'throw' ? s.k < 1 ? null : [100, 230 - (s.k - 1) * 70] : null,
};
for (const p of PLACES) for (const h in shake) { let worst = 0; for (let k = 0; k < 4; k++) { const s = new p.at(), m = { x: 90, y: 240, down: false }; let t = k * .7, n = 0; for (; n < 45 && !s.done; n += 1 / 60) { t += 1 / 60; const a = aim[p.id](s, n, k); if (a) { m.x += (a[0] - m.x) * .16; m.y += (a[1] - m.y) * .16; if (hypot(a[0] - m.x, a[1] - m.y) < 9) m.down = true; } else m.down = false; const [i, j] = shake[h](t); s.step(1 / 60, { x: m.x + i, y: m.y + j, down: m.down }, () => {}); } worst = Math.max(worst, n); }
  const ok = worst < 40; if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${p.id}, ${h}: ${worst.toFixed(0)}s`); }
{ const P = PLACES[0].at; let worst = 0; for (let k = 0; k < 6; k++) { const s = new P(); let n = 0; for (; n < 45 && !s.done; n += 1 / 60) { const q = s.p.filter(z => !z.held && z.y > 60)[floor(n * 2) % 9], down = n % .5 < .15; s.step(1 / 60, { x: q.x + 8 * sin(n * 7 + k), y: q.y + 8 * cos(n * 5 + k), down }, () => {}); } worst = Math.max(worst, n); } const ok = worst < 40; if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'} petal, tapping at them: ${worst.toFixed(0)}s`); }
{ // a place of your own: any three things, any season and hour, and everything touched
  const { Own, THINGS } = await import('../next/own.js'), { Buf } = await import('../next/buf.js'), K = Object.keys(THINGS), b = new Buf(), S = ['spring', 'summer', 'autumn', 'winter'], L = ['dawn', 'day', 'dusk', 'night']; let n = 0, wrong = '';
  for (let i = 0; i < K.length; i++) for (let d = 1; d <= 4; d++) { const t = [K[i], K[(i + d) % 18], K[(i + d * 5) % 18]], own = new Own({ things: [...new Set(t)], season: S[(i + d) % 4], light: L[(i >> 1) % 4], seed: i * 977 + d }); for (const k of own.has) { own.step(.02, null); const q = own.spots[k]; if (q) { own.step(.02, { x: own.flip ? 179 - q[0] : q[0], y: q[1], down: true }); if (k !== 'butterfly' && !Object.keys(own.hits).length) wrong += ` ${k} is silent`; } for (let j = 0; j < 30; j++) own.step(.1, null); } own.draw(b); if (b.d.some(c => c >>> 24 !== 255)) wrong += ` hole in ${t}`; n++; }
  if (wrong) bad++; console.log(`  ${wrong ? 'FAIL' : 'ok  '} a place of your own, ${n} ways${wrong}`); }
{ // the finger takes the last light on the very step the city would have put it out itself
  const s = new (PLACES.find(p => p.id === 'city').at)(), [k, ...rest] = s.lamps; for (const q of rest) { q.on = 0; q.off = 0; } s.fall = 1; let ok = true; try { s.step(.05, { x: k.x, y: k.y, down: true }, () => {}); } catch { ok = false; } ok &&= s.lamps.every(q => !q.on); if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'} city, the last light`); }
console.log(bad ? `${bad} FAILED` : 'thumbs: all passed'); process.exit(bad ? 1 : 0);
