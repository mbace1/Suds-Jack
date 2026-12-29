// One tall world, joined end to end. Finishing one thing carries you to the
// next: up through a cloud, down through the sea, or one light becoming another.
import { W, H, TOP, ROWS, at, Buf, hex, mix, clamp, ease, span, bay, hash, noise, pick, ramp } from './buf.js';
import { TRAILER, join } from './places.js';
import { WORDS, write, say as lines } from './words.js';
import { grade, air } from './living.js';

const LINGER = { petal: 1.5, wind: .5, whale: 1.3, stars: 1.5 }, TAKES = { up: 1.7, land: 1.7, down: 1.75, fade: 2.2 };
const PALE = hex('#fffaf0'), INK = hex('#1b1620'), PUFF = ramp(['#9cc0d4', '#cfdcdc', '#fff4e6']), READ = 3.8;
const lum = c => (c & 255) + (c >> 8 & 255) + (c >> 16 & 255);

export class World {
  i = 0; t = 0; age = 0; after = 0; go = 0; a = new Buf(); b = new Buf(); tap = null; tapped = 0; read = 0; calm = false;
  // `truths`: say the true thing before moving on. The trailer does not.
  // `out`: what gets in from outside. { mem: what each place kept, light, air: place => weather }
  constructor(lang = 'en', walk = TRAILER, truths = false, out = {}) { this.lang = lang; this.walk = walk; this.truths = truths; this.out = out; this.now = this.make(walk[0]); this.next = null; }
  make(p) { return new p.at(this.out.mem?.[p.id]); }
  paint(scene, p, b) { scene.draw(b); if (p.sky) grade(b, this.out.light, p.sky === 2, this.t); const a = this.out.air?.(p); if (a) air(b, a, this.t, p.ground); }
  get place() { return this.walk[this.i]; }
  get end() { return this.i === this.walk.length - 1; }
  get over() { return this.end && this.now.done && (!this.truths || this.read >= READ); }
  // the line on screen right now, for anyone who cannot see the picture
  get line() { if (this.go) return ''; if (this.now.note && !(this.truths && this.read > 0)) return WORDS[this.now.note][this.lang]; if (this.truths && this.read > 0) return this.place.true[this.lang]; return this.now.done ? '' : WORDS[this.now.cap][this.lang]; }
  step(dt, ptr, say = () => {}) {
    if (!(dt > 0)) return; // no time, no motion: a speed over zero seconds is not a number
    this.t += dt; this.age += dt; this.tapped = clamp(this.tapped + (ptr?.down ? dt * 6 : -dt * 4)); if (ptr) this.tap = ptr;
    if (this.go) {
      this.go += dt / TAKES[this.how]; this.now.step(dt, null, say); this.next.step(dt, null, say);
      if (this.go >= 1) { this.now = this.next; this.next = null; this.i++; this.go = this.after = this.age = this.wait = this.read = 0; }
      return;
    }
    const { cap, note } = this.now; this.now.step(dt, ptr, say); if (this.now.cap !== cap) this.age = 0; if (this.now.note !== note) this.noted = 0; this.noted = (this.noted || 0) + dt;
    if (this.now.done || this.now.last?.set) {
      this.after += dt; let on = this.after > (LINGER[this.place.id] ?? 1);
      if (this.truths && this.now.done && on) { // a tap turns the page, but only a fresh one
        if (!ptr?.down) this.free = true; else if (this.free && this.read > .9) this.read = READ; this.read += dt; on = this.read >= READ; } else this.free = false;
      if (on && !this.end && this.now.done) { this.how = this.calm ? 'fade' : join(this.place, this.walk[this.i + 1]); this.next = this.make(this.walk[this.i + 1]); this.go = .0001; if (this.how === 'down') this.now.leave?.(); say('move' + this.i, this.walk[this.i + 1].id); }
    }
  }
  draw(o) {
    if (!this.go) this.paint(this.now, this.place, o);
    else {
      this.paint(this.now, this.place, this.a); this.paint(this.next, this.walk[this.i + 1], this.b); const A = this.a.d, B = this.b.d, e = ease(this.go);
      if (this.how === 'fade') for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const i = at(x, y), h = hash(x, y) * .55, l = lum(A[i]); o.d[i] = l > 260 && l < 700 && e < .7 && this.place.id === 'whale' ? A[i] : mix(A[i], B[i], ease(span(e, h, h + .45))); }
      else {
        const s = Math.round(e * ROWS), up = this.how === 'up', row = (F, Y, y) => o.d.set(F.subarray(Y * W, Y * W + W), y * W);
        for (let y = 0; y < ROWS; y++) up ? y < s ? row(B, ROWS - s + y, y) : row(A, y - s, y) : y < ROWS - s ? row(A, y + s, y) : row(B, y - ROWS + s, y);
        const m = up ? s : ROWS - s; if (this.how !== 'down') for (let y = Math.max(0, m - 62); y < Math.min(ROWS, m + 62); y++) for (let x = 0; x < W; x++) { // through the cloud
          const d = 1 - Math.abs(y - m) / 62, n = noise(x / 24 + this.t * .3, (y - m) / 13 + 50) * .65 + noise(x / 7, (y - m) / 5 + 9) * .35; if (d * 1.75 + n > 1.25) o.d[y * W + x] = pick(PUFF, .1 + n * .9 - (y - m) / 150, bay(x, y)); }
      }
    }
    // what to do, said once, gone when it is done; then what was true about it
    if (!this.go && !this.mute) {
      if (this.now.note && !(this.truths && this.read > 0)) lines(o, WORDS[this.now.note][this.lang], W / 2, 288, PALE, INK, span(this.noted, .1, .9));
      else if (this.truths && this.read > 0) lines(o, this.place.true[this.lang], W / 2, 288, PALE, INK, Math.min(span(this.read, 0, 1.1), 1 - span(this.read, READ - .3, READ)));
      else { const show = Math.min(span(this.age - (this.wait || 0), .15, .85), 1 - span(this.after, .2, .7)); if (show > 0) write(o, WORDS[this.now.cap][this.lang], W / 2, 288, PALE, INK, show); }
    }
    if (this.tap && this.tapped > 0 && !['hawk', 'pad', 'mitten', 'closer', 'eel', 'shutter', 'moon', 'back'].includes(this.now.cap)) { const { x, y } = this.tap, r = 13 - 4 * ease(this.tapped); o.ring(x, y, r + 1, INK); o.ring(x, y, r, PALE); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 17) o.tint(x + i, y + j, PALE, .55 * this.tapped); }
  }
}
