// One tall world, joined end to end: up from the blossoms into the wind, down
// through the sea to the whale, whose lights become the stars, and down again
// to a cairn at dawn. Finishing one thing carries you to the next.
import { W, H, Buf, hex, mix, clamp, ease, span, bay, hash, noise, pick, ramp } from './buf.js';
import { Blossoms, Tern, Whale, Stars, Cairn } from './scenes.js';
import { WORDS, write } from './words.js';

const ORDER = [Blossoms, Tern, Whale, Stars, Cairn];
const JOIN = ['up', 'down', 'fade', 'down'];       // how each place leads to the next
const LINGER = [1.5, .5, 1.3, 1.5, 0], TAKES = [1.7, 1.5, 2.2, 2];
const PALE = hex('#fffaf0'), INK = hex('#1b1620'), PUFF = ramp(['#9cc0d4', '#cfdcdc', '#fff4e6']);

export class World {
  i = 0; t = 0; age = 0; after = 0; go = 0; a = new Buf(); b = new Buf(); tap = null; tapped = 0;
  constructor(lang = 'en') { this.lang = lang; this.now = new Blossoms(); this.next = null; }
  get over() { return this.i === 4 && this.now.done; }
  step(dt, ptr, say = () => {}) {
    this.t += dt; this.age += dt; this.tapped = clamp(this.tapped + (ptr?.down ? dt * 6 : -dt * 4)); if (ptr) this.tap = ptr;
    if (this.go) {
      this.go += dt / TAKES[this.i]; this.now.step(dt, null, say); this.next.step(dt, null, say);
      if (this.go >= 1) { this.now = this.next; this.next = null; this.i++; this.go = this.after = this.age = this.wait = 0; }
      return;
    }
    const cap = this.now.cap; this.now.step(dt, ptr, say); if (this.now.cap !== cap) this.age = 0;
    if (this.now.done || this.now.last?.set) { this.after += dt; if (this.i < 4 && this.after > LINGER[this.i]) { this.next = new ORDER[this.i + 1](); this.go = .0001; this.now.leave?.(); say('move' + this.i); } }
  }
  draw(o) {
    if (!this.go) this.now.draw(o);
    else {
      this.now.draw(this.a); this.next.draw(this.b); const A = this.a.d, B = this.b.d, how = JOIN[this.i], e = ease(this.go);
      if (how === 'fade') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, lum = c => (c & 255) + (c >> 8 & 255) + (c >> 16 & 255); o.d[i] = mix(A[i], B[i], ease(span(e, hash(x, y) * .55, hash(x, y) * .55 + .45))); if (lum(A[i]) > 260 && e < .7) o.d[i] = A[i]; }
      else {
        const s = Math.round(e * H), up = how === 'up';
        for (let y = 0; y < H; y++) { const from = up ? (y < s ? B : A) : (y < H - s ? A : B), Y = up ? (y < s ? H - s + y : y - s) : (y < H - s ? y + s : y - H + s); o.d.set(from.subarray(Y * W, Y * W + W), y * W); }
        if (up) for (let y = Math.max(0, s - 62); y < Math.min(H, s + 62); y++) for (let x = 0; x < W; x++) { // through the cloud
          const d = 1 - Math.abs(y - s) / 62, n = noise(x / 24 + this.t * .3, (y - s) / 13 + 50) * .65 + noise(x / 7, (y - s) / 5 + 9) * .35; if (d * 1.75 + n > 1.25) o.d[y * W + x] = pick(PUFF, .1 + n * .9 - (y - s) / 150, bay(x, y)); }
      }
    }
    // what to do, said once, gone when it is done
    const show = this.go ? 0 : Math.min(span(this.age - (this.wait || 0), .15, .85), 1 - span(this.after, .2, .7));
    if (show > 0) { const s = WORDS[this.now.cap][this.lang]; write(o, s, W / 2, 288, PALE, INK, show); }
    if (this.tap && this.tapped > 0) { const { x, y } = this.tap, r = 13 - 4 * ease(this.tapped); o.ring(x, y, r + 1, INK); o.ring(x, y, r, PALE); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 17) o.tint(x + i, y + j, PALE, .55 * this.tapped); }
  }
}
