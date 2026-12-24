// The trailer, frame by frame: the real world.js, played by a scripted thumb.
import { W, H, Buf, hex, mix, mul, clamp, ease, span, bay } from './buf.js';
import { World } from './world.js';
import { Stars } from './scenes.js';
import { WORDS, write } from './words.js';

const FPS = 30, PALE = hex('#fffaf0'), INK = hex('#1b1620'), VOID = hex('#07080b');
await document.fonts.load('16px DotGothic16', 'Aあ外'); await document.fonts.ready;

// 1.0, for the opening: its real hanami scene on a clock of our own
const queue = []; const real = window.requestAnimationFrame; window.requestAnimationFrame = f => (queue.push(f), queue.length);
const crt = await import('../js/crt.js?v=43'); crt.setEnabled(false);
const { hanami } = await import('../js/experiences/hanami.js?v=43');
const host = document.createElement('div'); document.body.append(host);
const old = hanami.start(host, { t: k => k, audio: {}, onComplete() {} }), pic = host.querySelector('canvas').getContext('2d');
const was = ms => { for (const f of queue.splice(0)) f(ms); return new Uint32Array(pic.getImageData(30, 14, 150, 100).data.buffer); };

const world = new World('en'); world.wait = 4;
const out = new Buf(), events = [];
let n = 0, end = 0, hand = { x: 210, y: 300 };
const to = (x, y, k = .16) => { hand.x += (x - hand.x) * k; hand.y += (y - hand.y) * k; };
// the thumb only knows what a player can see
function thumb() {
  const s = world.now, a = world.age, T = world.now.t; if (world.go) { hand = { x: 150, y: 300 }; return null; }
  if (world.i === 0) { if (a < 4.4) { hand = { x: 150, y: 250 }; return null; } if (s.done) return world.after < .25 ? { ...hand, down: true } : null; to(78, 212, .12); return { ...hand, down: true }; }
  if (world.i === 1) { if (a < .5) { hand = { x: 92, y: 205 }; return null; } if (s.done) return null; to(92, s.wind(s.x + 8), .2); return { ...hand, down: true }; }
  if (world.i === 2) { if (a < .5 && !s.d) { hand = { x: 84, y: 215 }; return null; } if (s.done) return null; const f = 240 - 45; s.d < .6 ? to(74 + 22 * Math.sin(T * 1.3), 158, .1) : to(80 + 34 * Math.sin(T * 1.5), f, .08); return { ...hand, down: true }; }
  if (world.i === 3) { if (a < .4) { hand = { x: 16, y: 262 }; return null; } if (s.got >= 7) return null; const p = Stars.pts[s.got]; const d = Math.hypot(p[0] - hand.x, p[1] - hand.y), v = Math.min(1, 3.1 / (d || 1)); hand.x += (p[0] - hand.x) * v; hand.y += (p[1] - hand.y) * v; return { ...hand, down: true }; }
  if (s.last.set) return null; if (a < .5) { hand = { x: 30, y: 262 }; return null; } if (a < .9) return { ...hand, down: true };
  if (a < 2.7) { to(a > 2.3 ? 91 : 91 + 13 * Math.sin((a - .9) * 3.4), 188, .13); return { ...hand, down: true }; } return null;
}
const line = (s, y, t, a, z, size) => { const k = Math.min(span(t, a, a + .6), 1 - span(t, z, z + .3)); if (k > 0) write(out, s, W / 2, y, PALE, INK, k, size); };
function step() {
  const t = n++ / FPS, say = name => events.push([+t.toFixed(3), name]);
  if (t > 2.6) world.step(1 / FPS, thumb(), say); if (n === 80) say('open');
  world.draw(out);
  // a small screen in the dark, that stops being one
  const e = ease(span(t, 2.7, 4.3)); if (e < 1) {
    const L = 15 * (1 - e), T = 96 * (1 - e), R = W - 15 * (1 - e), B = 196 + (H - 196) * e, v1 = was(t * 1000), melt = span(t, 2.5, 3.3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, inside = x >= L && x < R && y >= T && y < B;
      if (inside) { if (x >= 15 && x < 165 && y >= 96 && y < 196 && bay(x, y) >= melt) out.d[i] = mul(v1[(y - 96) * 150 + x - 15], (y % 2 ? .82 : 1) * span(t, .1, .7)); else if (melt <= 0) out.d[i] = VOID; }
      else { const f = Math.max(L - x, x - R + 1, T - y, y - B + 1); out.d[i] = f < 6 ? mix(hex('#2a3130'), hex('#12161a'), f / 6) : VOID; } }
    line('Most games want', 224, t, .5, 2.4); line('you to stay.', 242, t, .9, 2.4);
  }
  if (world.i === 0 && !world.go) { line('This one', 270, t, 4, 6.2); line('sends you outside.', 288, t, 4.3, 6.2); }
  if (world.over) { end += 1 / FPS;
    line(WORDS.out.en, 34, end, .3, 2.4); line(WORDS.out.fi, 56, end, .8, 2.4); line(WORDS.out.ja, 78, end, 1.3, 2.4);
    if (end > 2.75) { line('The Game', 24, end, 2.8, 99, 2); line('of Life', 58, end, 3.1, 99, 2); line('Small games that', 272, end, 3.9, 99); line('send you outside.', 290, end, 4.4, 99); if (Math.abs(end - 2.8) < .017) say('title'); }
  }
}
window.requestAnimationFrame = real;
export function frames(k) { const a = new Uint8Array(k * W * H * 4); let i = 0; for (; i < k && end < 7.4; i++) { step(); a.set(new Uint8Array(out.d.buffer), i * W * H * 4); } let s = ''; for (let j = 0; j < i * W * H * 4; j += 32768) s += String.fromCharCode.apply(null, a.subarray(j, Math.min(i * W * H * 4, j + 32768))); return { n: i, data: btoa(s), events }; }
window.frames_ = frames;
