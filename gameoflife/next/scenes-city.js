// The city at night, seen from across the water: put the lights out and the
// sky that was behind them all along comes back.
import { W, H, TOP, ROWS, at, Buf, hex, mix, mul, clamp, ease, span, bay, hash, noise, ramp, pick, stops } from './buf.js';
const { sin, cos, hypot, abs, min, max, round, floor } = Math;
const SHORE = 232, WARM = ['#ffcf7a', '#ffb454', '#ffe6b0', '#ffd98a', '#bfe0ff'].map(hex);

export class City {
  cap = 'lights'; note = null; done = false; t = 0; dark = 0; click = 0; lamps = []; fall = 0;
  constructor(mem) { this.lit = new Buf(); this.night = new Buf(); this.town = new Buf(); this.air = new Buf(); this.sky(); this.build(); this.at = -1; if (mem) for (const [i, q] of this.lamps.entries()) if (i % 4 === 0) { q.on = 0; q.off = -9; } } // some of them have stayed off since
  keep() { return { off: 1 }; }
  sky() {
    this.lit.sky(stops([[-90, '#1d2140'], [0, '#2d2a4c'], [90, '#5a4058'], [160, '#94604f'], [SHORE, '#d08a55']])); const b = this.night; b.sky(stops([[-90, '#03050f'], [40, '#070b1e'], [140, '#0d1530'], [SHORE, '#182448']]));
    for (let y = TOP; y < SHORE; y++) for (let x = 0; x < W; x++) { const c = 128 - y * .42 + 14 * sin(y / 47), w = 34 + 10 * noise(y / 20, 3), d = clamp(1 - abs(x - c) / w) * clamp((SHORE - 22 - y) / 70), n = noise(x / 17, y / 17) * .6 + noise(x / 6, y / 6 + 30) * .4, rift = clamp(1 - abs(x - c - 5 * sin(y / 13)) / 7) * noise(x / 8, y / 11 + 9);
      const q = d * (.35 + n) - rift * .9; if (q > .18) b.d[at(x, y)] = mix(b.d[at(x, y)], pick([hex('#3a3a6e'), hex('#6a5a94'), hex('#a98ab4'), hex('#ecd2cf')], q * 1.1 - .1, bay(x, y)), min(.92, q * 1.3)); if (hash(x, y + 200) > .9965 - d * .03 * n) b.d[at(x, y)] = mix(b.d[at(x, y)], hex('#fff4df'), .35 + hash(y, x) * .65); }
    this.stars = Array.from({ length: 46 }, (_, i) => [hash(i, 1) * W, TOP + hash(i, 2) * (150 - TOP), hash(i, 3)]);
  }
  build() {
    const b = this.town, TONE = ['#4a3f58', '#2f2c44', '#1b1b2e'].map(hex); let n = 0;
    const house = (x, w, h, k, roof) => {
      const y = SHORE - h, c = TONE[k]; b.rect(x, y, w, h, c); for (let j = 0; j < h; j++) if (bay(x + w - 1, y + j) < .6) b.px(x + w - 1, y + j, mix(c, hex('#ffb070'), .16));
      if (roof === 1) b.poly([[x - 1, y], [x + w / 2, y - w * .32], [x + w + 1, y]], mul(c, .85)); if (roof === 2) { b.rect(x + 3, y - 5, 4, 5, c); b.rect(x + w - 8, y - 3, 5, 3, c); b.line(x + 5, y - 5, x + 5, y - 14, c); }
      const s = [4, 5, 6][k], u = [1, 2, 2][k], v = [2, 2, 3][k]; for (let j = y + 4; j < SHORE - 6; j += s + 1) for (let i = x + 3; i < x + w - u - 1; i += s) { const r = hash(++n, 7); if (r > .42) this.lamps.push({ x: i, y: j, w: u, h: v, c: WARM[floor(hash(n, 8) * 5)], on: 1, k }); else b.rect(i, j, u, v, mul(c, .72)); }
    };
    let x = -4; for (let i = 0; x < W; i++) { const w = 13 + hash(i, 21) * 13; house(round(x), round(w), round(48 + hash(i, 22) * 40), 0, hash(i, 23) > .7 ? 2 : 0); x += w + 1; }
    // a granite church on its hill, the one thing taller than the houses
    { const c = TONE[1], X = 122; b.rect(X, 122, 17, 90, c); b.poly([[X - 1, 122], [X + 8, 98], [X + 18, 122]], mul(c, .8)); b.line(X + 8, 99, X + 8, 90, c); b.px(X + 7, 93, c); b.px(X + 9, 93, c); b.rect(X - 15, 168, 48, 50, c); this.lamps.push({ x: X + 7, y: 130, w: 3, h: 6, c: WARM[1], on: 1, k: 1 }, { x: X + 4, y: 146, w: 2, h: 5, c: WARM[0], on: 1, k: 1 }, { x: X + 11, y: 146, w: 2, h: 5, c: WARM[0], on: 1, k: 1 }); }
    x = -8; for (let i = 0; x < W; i++) { const w = 17 + hash(i, 31) * 15; house(round(x), round(w), round(34 + hash(i, 32) * 30), 1, floor(hash(i, 33) * 3)); x += w + (hash(i, 34) > .6 ? 5 : 1); }
    { const c = TONE[1]; b.line(44, 190, 44, 108, c, 2); b.line(20, 114, 84, 114, c); b.line(44, 104, 80, 114, c); b.line(44, 104, 22, 114, c); b.line(70, 114, 70, 130, c); b.rect(20, 115, 6, 4, c); this.lamps.push({ x: 43, y: 102, w: 2, h: 2, c: hex('#ff5a4a'), on: 1, k: 1, red: 1 }); }
    x = -3; for (let i = 0; x < W; i++) { const w = 20 + hash(i, 41) * 16; house(round(x), round(w), round(15 + hash(i, 42) * 19), 2, floor(hash(i, 43) * 3)); x += w + 2; }
    b.rect(0, SHORE - 3, W, 4, hex('#12121f')); for (let i = 0; i < 9; i++) { const X = 10 + i * 20; b.line(X, SHORE - 3, X, SHORE - 14, hex('#12121f')); this.lamps.push({ x: X - 1, y: SHORE - 16, w: 3, h: 2, c: WARM[1], on: 1, k: 3, street: 1 }); }
    this.lamps = this.lamps.filter(q => q.x >= 0 && q.x + q.w <= W); // nothing burns where nobody can see it
    this.all = this.lamps.length; for (const [i, q] of this.lamps.entries()) q.f = hash(i, 50);
  }
  step(dt, ptr, say) {
    this.t += dt; this.click -= dt; let hit = 0; const left = this.lamps.reduce((a, q) => a + q.on, 0), share = 1 - left / this.all;
    if (ptr?.down) for (const q of this.lamps) if (q.on && hypot(q.x - ptr.x, q.y - ptr.y) < 20) { q.on = 0; q.off = this.t; hit++; }
    if (share > .74 && left) { this.fall += dt; if (this.fall > .035) { this.fall = 0; const L = this.lamps.filter(q => q.on), q = L[floor(hash(round(this.t * 50), 3) * L.length)]; if (q) { q.on = 0; q.off = this.t; hit++; } } } // the last few go by themselves
    if (hit && this.click <= 0) { say('click'); this.click = .11; } this.dark += (ease(share) - this.dark) * min(1, dt * 1.6);
    if (!left) { if (!this.end) say('sky'); this.end = (this.end || 0) + dt; if (this.end > 2.2) this.done = true; }
  }
  draw(b) {
    const t = this.t, lv = round(this.dark * 48) / 48; if (lv !== this.at) { this.at = lv; for (let y = TOP; y < SHORE; y++) for (let x = 0; x < W; x++) { const i = at(x, y), h = (y - TOP) / (SHORE - TOP) * .35; this.air.d[i] = mix(this.lit.d[i], this.night.d[i], floor(clamp(lv * 1.35 - h) * 8 + bay(x, y) * .99) / 8); } } // the glow drains from the top down
    b.copy(this.air); for (const [x, y, s] of this.stars) { const a = clamp(this.dark * 1.6 - .4 - s * .3) * (.55 + .45 * sin(t * (1 + s * 2) + s * 40)); if (a > .05) { b.tint(x, y, hex('#ffffff'), a); if (s > .75) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.tint(x + i, y + j, hex('#cfdcff'), a * .5); } }
    if (this.end) { const q = (this.end - .5) / .7; if (q > 0 && q < 1.5) for (let i = 0; i < 26; i++) { const k = q - i * .012; if (k > 0 && k < 1) b.tint(150 - k * 96, 4 + k * 46, hex('#fffbe8'), 1 - i / 26); } }
    b.over(this.town, () => 0); if (this.dark > .02) for (let y = 86; y < SHORE; y++) for (let x = 0; x < W; x++) { const i = at(x, y); if (this.town.d[i]) b.d[i] = mix(b.d[i], hex('#0a0d1c'), floor(this.dark * .72 * 8 + bay(x, y) * .99) / 8); }
    for (const q of this.lamps) { const a = q.on ? (q.red ? .5 + .5 * sin(t * 2.4) : q.f > .985 ? (sin(t * 9 + q.f * 99) > -.7 ? 1 : .3) : 1) : max(0, 1 - (t - q.off) * 5); if (a <= 0) continue; for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) b.tint(q.x + i, q.y + j, q.c, a); if (q.street) b.glow(q.x + 1, q.y, 13, hex('#ffb454'), .55 * a); }
    // the bay holds whatever is above it
    for (let y = SHORE + 1; y < H; y++) { const f = (y - SHORE) / (H - SHORE), src = SHORE - 2 - (y - SHORE) * 1.9; for (let x = 0; x < W; x++) { const w = noise(x / (5 + f * 10) + t * .5, y / (1.1 + f * 2.6) - t * .8) - .5, X = clamp(x + round(w * (3 + f * 16)), 0, W - 1), Y = max(TOP, round(src + w * (4 + f * 26))); b.d[at(x, y)] = mix(b.d[at(X, Y)], hex('#0a1024'), floor((.3 + f * .4) * 8 + bay(x, y) * .99) / 8); } }
    // someone on the near rocks, and the dog
    const R = hex('#07080f'), rim = mix(hex('#c98a58'), hex('#6f7fae'), this.dark); for (let x = 96; x < W; x++) { const h = H - 6 - 26 * ease((x - 96) / 60) - 4 * noise(x / 7, 4); for (let y = round(h); y < H; y++) b.px(x, y, R); b.px(x, h, mix(R, rim, .6)); }
    const X = 156, Y = 285, up = ease(clamp(this.dark * 1.6 - .5)); b.rect(X - 3, Y - 9, 3, 11, R); b.rect(X + 1, Y - 9, 3, 11, R); b.poly([[X - 5, Y - 8], [X - 4, Y - 21], [X + 4, Y - 21], [X + 5, Y - 8]], R); b.disc(X - up, Y - 24, 3.6, R); b.line(X - 5, Y - 20, X - 5, Y - 9, rim); b.line(X - 4 - up, Y - 26, X - 4 - up, Y - 23, rim);
    const g = sin(t * 9) * (1 + up); b.poly([[X - 23, Y + 1], [X - 22, Y - 6], [X - 17, Y - 9], [X - 13, Y - 4], [X - 13, Y + 1]], R); b.disc(X - 21, Y - 10 - up, 2.6, R); b.rect(X - 26, Y - 10 - up * 2, 4, 2, R); b.px(X - 20, Y - 13 - up, R); b.line(X - 13, Y - 1, X - 9, Y - 4 + g, R); b.line(X - 23, Y - 1, X - 23, Y - 6, rim);
  }
}
