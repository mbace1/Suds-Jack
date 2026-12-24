// The same world as the trailer, under your own thumb.
import { Buf, W, H, hex, span } from './buf.js';
import { World } from './world.js';
import { WORDS, write } from './words.js';
import * as audio from '../js/audio.js?v=43';

const lang = ['fi', 'ja'].includes(navigator.language.slice(0, 2)) ? navigator.language.slice(0, 2) : 'en'; document.documentElement.lang = lang;
await document.fonts.load('16px DotGothic16', 'Aあ外').catch(() => {});
const c = document.getElementById('c'), g = c.getContext('2d'), out = new Buf(), img = new ImageData(new Uint8ClampedArray(out.d.buffer), W, H);
let world = new World(lang), ptr = null, last = performance.now(), end = 0;
const say = n => /petal|star|life|wind/.test(n) ? audio.plink() : /splash|whale|gust/.test(n) ? audio.water() : /ride|town|north|dawn/.test(n) ? audio.chime() : audio.step();
const move = (e, down) => { const r = c.getBoundingClientRect(); ptr = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H, down }; };
c.onpointerdown = e => { audio.init(); try { c.setPointerCapture(e.pointerId); } catch { /* gone already */ } if (end > 4) { world = new World(lang); end = 0; } move(e, true); };
c.onpointermove = e => { if (ptr?.down) move(e, true); }; c.onpointerup = c.onpointercancel = () => { if (ptr) ptr.down = false; };
window.__next = { get world() { return world; } };
requestAnimationFrame(function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; world.step(dt, ptr, say); world.draw(out);
  if (world.over) { end += dt; write(out, WORDS.out[lang], W / 2, 44, hex('#fffaf0'), hex('#1b1620'), span(end, .4, 1.4)); }
  g.putImageData(img, 0, 0); requestAnimationFrame(tick);
});
