// Three places about what cannot be hurried: an eel nobody has followed to the
// end, a bowl that broke, and a sea that goes out and comes back.
import { W, H, TOP, ROWS, at, Buf, hex, mix, mul, clamp, ease, span, bay, hash, noise, ramp, pick, stops, far, blend } from './buf.js';
const { sin, cos, PI, abs, min, max, round, floor } = Math, INK = hex('#12141c');
const blob = (b, cx, cy, rx, ry, R, l = .5, lx = -.2, ly = -.35) => { for (let e = -ry; e <= ry; e++) { const w = rx * Math.sqrt(max(0, 1 - (e / ry) ** 2)); for (let a = -w; a <= w; a++) b.px(cx + a, cy + e, pick(R, l + e / ry * ly + a / rx * lx, bay(round(cx + a), round(cy + e)))); } };

// ── the eel: keep a hand on it for as long as it lets you ───────────
const WATER = [['#2a2214', '#4a3a1e', '#6d562c', '#94783e', '#c0a05c'], ['#14281e', '#24452e', '#3f6a40', '#669458', '#a4bf7a'], ['#0a2436', '#123f56', '#1f6276', '#3f8f98', '#8ac6bc'], ['#050c1c', '#081630', '#0d2246', '#16325c', '#2a4d7c'], ['#010206', '#02040b', '#030711', '#050b19', '#0a1424']].map(ramp);
export class Eel {
  cap = 'eel'; note = null; done = false; t = 0; p = 0; scroll = 0; x = 90; y = 150; near = 0; gone = 0; zone = 0;
  constructor() { const n = this.bed = new Float32Array(W * 256), m = this.net = new Float32Array(W * 128); // both loop, so the river never runs out
    const wrap = (x, y, sx, sy, h, o) => { const f = y / h; return noise(x / sx + o, y / sy) * (1 - f) + noise(x / sx + o, (y - h) / sy) * f; };
    for (let y = 0; y < 256; y++) for (let x = 0; x < W; x++) n[y * W + x] = .2 + .4 * wrap(x, y, 17, 13, 256, 3) + .3 * wrap(x, y, 5, 4, 256, 40); for (let i = 0; i < 260; i++) { const X = hash(i, 1) * W, Y = floor(hash(i, 2) * 256), r = 1.5 + hash(i, 3) ** 3 * 9; for (let e = floor(-r * .8); e <= r * .8; e++) for (let a = -r; a <= r; a++) if ((a / r) ** 2 + (e / r / .8) ** 2 < 1 && X + a >= 0 && X + a < W) n[((Y + e + 256) % 256) * W + floor(X + a)] = .5 + hash(i, 4) * .22 - e / r * .3 - a / r * .16; }
    for (let y = 0; y < 128; y++) for (let x = 0; x < W; x++) m[y * W + x] = clamp(1 - abs(wrap(x, y, 22, 11, 128, 7) - .5) * 15) * .3;
    this.body = Array.from({ length: 46 }, (_, i) => ({ x: 90, y: 150 - i * 3 })); this.weed = Array.from({ length: 26 }, (_, i) => ({ side: i % 2, x: hash(i, 5) * 34, y: hash(i, 6) * 440, h: 26 + hash(i, 7) * 34 })); this.snow = Array.from({ length: 60 }, (_, i) => [hash(i, 1) * W, hash(i, 2), hash(i, 3)]); }
  step(dt, ptr, say) {
    this.t += dt; const on = ptr?.down && !this.gone && far(ptr.x - this.x, ptr.y - this.y) < 46; this.near = clamp(this.near + (on ? dt * 3 : -dt * 1.5)); this.hand = ptr?.down ? { x: ptr.x, y: ptr.y } : null;
    const v = this.gone ? 1 : .18 + .82 * this.near; if (!this.gone) this.p = min(1, this.p + dt * (.004 + .064 * this.near)); this.scroll += dt * (8 + 62 * v * (1 - .5 * this.p)) * (this.gone ? .4 : 1);
    const z = floor(this.p * 4 + .3); if (z > this.zone) { this.zone = z; say('depth' + z); } if (this.p === 1 && !this.gone) { this.gone = .001; say('hush'); } this.swim = (this.swim || 0) + dt * (.6 + v * .9);
    if (this.gone) { this.gone += dt; this.y += dt * 40 * min(2.4, this.gone); this.x += (90 - this.x) * dt * .4; if (this.gone > 5.4) this.done = true; } else { this.x = 90 + (50 - 10 * this.p) * sin(this.swim * .8); this.y = 158 + 16 * sin(this.swim * .53 + 1); }
    const B = this.body; B[0].x = this.x + 3.4 * sin(this.t * (3 + 3 * v)); B[0].y = this.y; const back = dt * (22 + 40 * v); for (let i = 1; i < B.length; i++) { const a = B[i - 1], q = B[i]; q.y -= back; let dx = q.x - a.x, dy = q.y - a.y; const d = far(dx, dy) || 1, k = 2.7 / d; q.x = a.x + dx * k; q.y = a.y + dy * k; }
  }
  draw(b) {
    const t = this.t, u = this.p * 4, i0 = min(3, floor(u)), f = ease(span(u - i0, .35, 1)), R = WATER[i0].map((c, j) => mix(c, WATER[i0 + 1][j], f)), s = floor(this.scroll), s2 = floor(this.scroll * 1.35 + t * 5), deep = clamp(this.p * 1.5 - .15), flat = .3 * deep, n = this.bed, m = this.net, bedK = 1 - deep; // one bed, seen through more and more water
    for (let y = TOP; y < H; y++) { const r = (((y + s) % 256 + 256) % 256) * W, q = (((y + s2) % 128 + 128) % 128) * W, w = floor(2 * sin(y / 9 + t * 1.6) + 40) ; for (let x = 0; x < W; x++) { const l = n[r + x] * bedK + flat + m[q + (x + w) % W] * (1 - deep * .55), k = l * 4 + bay(x, y); b.d[at(x, y)] = R[k > 4 ? 4 : k | 0]; } }
    if (this.p < .55) for (const g of this.weed) { const y = H + 40 - ((this.scroll * 1.02 + g.y) % 470), a = 1 - span(this.p, .3, .55); if (a > .1) for (let l = 0; l < 5; l++) { const X = g.side ? W - g.x + l * 5 : g.x - l * 5; for (let q = 0; q < g.h; q++) { const x = X + sin(q / 9 + t * 1.8 + l) * q * .12, e = 1 - q / g.h; if (bay(round(x + 200), q) < a) { b.px(x, y - q, pick(R, .72 - e * .5 + l * .05, .5)); if (e > .4) b.px(x + 1, y - q, R[0]); } } } }
    if (deep > .3) for (const [x, v, r] of this.snow) { const y = TOP + (((v * ROWS - this.scroll * (.4 + r * .7)) % ROWS) + ROWS) % ROWS; b.tint(x + sin(t + r * 9) * 3, y, hex('#b8d0e0'), (deep - .3) * (.25 + r * .5)); }
    const fade = this.gone ? 1 - span(this.gone, 1.2, 3.6) : 1; if (fade > 0) this.eel(b, fade); const h = this.hand;
    if (h && !this.gone) for (let k = 0; k < 3; k++) { const r = 12 + ((t * 13 + k * 9) % 27); for (let q = 0; q < 64; q++) { const a = q / 64 * 6.283; b.tint(h.x + cos(a) * r, h.y + sin(a) * r * .8, R[4], .55 * (1 - r / 40)); } }
    if (this.gone > 2.4) { const q = this.gone - 2.4; for (let k = 0; k < 2; k++) { const r = q * 24 - k * 13; if (r > 0) for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; b.tint(90 + cos(a) * r, 262 + sin(a) * r * .6, hex('#3a5a82'), .5 * max(0, 1 - q / 3)); } } }
  }
  eel(b, fade) { // mud-coloured for years; silver, and all eyes, once it has made up its mind
    const wave = (q, i) => { const s = min(1, i / 9) * (2.2 + i * .13) * sin(this.t * 7 - i * .3); return { x: q.x + s, y: q.y }; }, k = ease(span(this.p, .3, .75)), C = [['#2a2a1a', '#1a2636'], ['#4e4a28', '#52687c'], ['#7c7238', '#96b0bc'], ['#b0a052', '#dcecec']].map(([a, c]) => mix(hex(a), hex(c), k)), B = this.body.map(wave), n = B.length, dark = (1 - fade) + max(0, this.p - .8) * 1.1, sh = c => mix(c, hex('#04070f'), clamp(dark)), S = C.map(sh);
    for (let i = n - 1; i > 0; i--) { const w = 5.4 * Math.sqrt(1 - i / n) * (i < 4 ? .75 + i * .08 : 1); if (this.p < .6) b.disc(B[i].x + 5, B[i].y + 6, w, mix(b.get(B[i].x + 5, B[i].y + 6), INK, .35 * (1 - this.p))); }
    for (let i = n - 1; i > 0; i--) { const q = B[i], o = B[i - 1], w = 5.6 * Math.sqrt(1 - i / n) * (i < 4 ? .75 + i * .08 : 1), dx = o.x - q.x, dy = o.y - q.y, d = far(dx, dy) || 1, X = -dy / d, Y = dx / d; if (i > 10) for (const s of [-1, 1]) for (const m of [0, .34, .67]) for (let e = 0; e < 2.4; e += .5) b.px(q.x + dx * m + X * (w + e) * s, q.y + dy * m + Y * (w + e) * s, e > 1.6 ? S[2] : S[1]); for (let e = -w; e <= w; e += .5) for (const m of [0, .34, .67]) { const x = q.x + dx * m + X * e, y = q.y + dy * m + Y * e; b.px(x, y, pick(S, .55 + e / w * .34 * (X > 0 ? 1 : -1) + (abs(e) < 1 ? .12 : 0) + (noise(i * .8, e + 9) - .5) * .2, bay(round(x), round(y)))); } }
    const h = B[0], g = B[5], a = Math.atan2(h.y - g.y, h.x - g.x), c = cos(a), s = sin(a); for (let q = -3; q <= 8; q += .5) { const w = q < 0 ? 5 : 5 * Math.sqrt(1 - (q / 8.4) ** 2); for (let e = -w; e <= w; e += .5) b.px(h.x + c * q - s * e, h.y + s * q + c * e, pick(S, .6 - e / w * .22, bay(round(h.x + q), round(h.y + e)))); } for (const v of [-1, 1]) { const x = h.x + c * 3.5 - s * v * 3.6, y = h.y + s * 3.5 + c * v * 3.6; b.disc(x, y, 1.1 + k * 1.1, sh(hex('#0a0c12'))); if (k > .3) b.px(x, y, sh(hex('#8fc4ff'))); b.line(h.x - c * 3 - s * v * 5, h.y - s * 3 + c * v * 5, h.x - c * 8 - s * v * 9, h.y - s * 8 + c * v * 9, S[2]); }
  }
}

// ── the gold seam: bring it together, then honour the break ─────────
const GLAZE = ramp(['#0d1820', '#143240', '#20555e', '#458a84', '#a9d2b8']), CLAY = ramp(['#4a3a36', '#7c6250', '#b0906c', '#d8bc92']), GOLD = ramp(['#a8661a', '#e8a62c', '#ffd766', '#fff8d2']);
export class Seam {
  cap = 'shard'; note = null; done = false; t = 0; whole = 0; held = -1; gilt = 0; steam = 0;
  constructor(mem) {
    const CX = 90, CY = 180, r = Math.random; this.seed = mem?.seed ?? floor(r() * 1e6); const z = this.seed; this.own = new Int8Array(W * ROWS).fill(-1); this.bowl = new Buf(); this.base = new Buf();
    const cores = [[-34, -16], [32, -22], [-22, 26], [28, 22], [0, 0]].map(([x, y], i) => [x + (hash(z, i) - .5) * 16, y + (hash(z, i + 9) - .5) * 16]), wide = y => y < -40 || y > 47 ? 0 : 57 * (1 - span(y, -34, 47) ** 2.7 * .62) ** 1 * (y > 40 ? .92 : 1);
    for (let y = -49; y <= 47; y++) for (let x = -58; x <= 58; x++) { const lip = (x / 57) ** 2 + ((y + 36) / 11) ** 2 < 1, in_ = lip || y > -36 && abs(x) < wide(y); if (!in_) continue; const X = CX + x, Y = CY + y; let best = 0, bd = 1e9; cores.forEach(([a, e], i) => { const d = far(x - a + (noise(x / 7 + i, y / 7 + z % 90) - .5) * 11, y - e + (noise(x / 5 + 30, y / 5 + z % 90) - .5) * 11); if (d < bd) { bd = d; best = i; } }); this.own[at(X, Y)] = best;
      const hole = (x / 53) ** 2 + ((y + 36) / 8.4) ** 2 < 1, u = x / (wide(y) || 57), run = noise(x / 5, 4) * 15 + noise(x / 13, 9) * 11; this.bowl.px(X, Y, hole ? pick(GLAZE, .2 + (y + 44) / 34 + u * .12, bay(X, Y)) : lip && y < -36 ? pick(GLAZE, .9, bay(X, Y)) : y > 22 + run * .5 ? pick(CLAY, .72 - u * .3 - (y - 30) / 60 + (hash(X, Y) - .5) * .2, bay(X, Y)) : pick(GLAZE, .5 - u * .42 - y / 190 + (noise(x / 3, y / 9) - .5) * .5 + (abs(u + .5) < .07 && y > -24 && y < 4 ? .5 : 0), bay(X, Y))); }
    const O = this.own; this.crack = []; for (let Y = CY - 48; Y < CY + 48; Y++) for (let X = CX - 58; X < CX + 58; X++) { const o = O[at(X, Y)]; if (o < 0) continue; const a = O[at(X + 1, Y)], c = O[at(X, Y + 1)]; if (a >= 0 && a !== o || c >= 0 && c !== o) this.crack.push({ x: X, y: Y, l: 0 }); }
    this.p = [[-32, -78], [38, -84], [-46, 70], [44, 72], [2, 92]].map(([x, y], i) => ({ x: clamp(cores[i][0] + x, -58, 58) - cores[i][0], y, hx: cores[i][0], hy: cores[i][1], set: false, i })); this.sh = this.p.map(q => { const L = []; for (let Y = CY - 49; Y <= CY + 48; Y++) for (let X = CX - 58; X <= CX + 58; X++) if (O[at(X, Y)] === q.i) L.push([X, Y, this.bowl.d[at(X, Y)], O[at(X, Y + 1)] !== q.i || O[at(X + 1, Y)] !== q.i]); return L; });
    this.land(mem);
  }
  keep() { return { seed: this.seed }; }
  land(mem) { const b = this.base, D = ramp(['#0d0a10', '#1a1418', '#2c2022', '#46302a', '#6a4632']); for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const table = y > 214, l = 1 - far(x - 34, (y - 96) * .8) / 210; b.d[at(x, y)] = pick(D, table ? l * .9 + (noise(x / 40, y / 2.2) - .5) * .5 - .02 + (y < 217 ? .3 : 0) : l * .66 - .05 + (x % 45 < 2 ? .16 : 0) + ((y + 700) % 64 < 2 ? .16 : 0), bay(x, y)); }
    b.rect(110, 66, 62, 3, hex('#4a3228')); b.rect(110, 69, 62, 1, hex('#1a1216')); for (const [x, w, h, c] of [[118, 9, 15, '#3f5a60'], [134, 7, 21, '#6a4a3c'], [160, 8, 11, '#8a7a5a']]) for (let e = 0; e < h; e++) { const v = w * (.7 + .3 * sin(e / h * PI)); for (let a = -v; a <= v; a++) b.px(x + a, 65 - e, mul(hex(c), .9 - a / v * .35)); }
    if (mem) { for (let e = 0; e < 9; e++) for (let a = -9 + e * .5; a <= 9 - e * .5; a++) b.px(147 + a, 57 + e, pick(GLAZE, .6 - a / 18, bay(round(a + 90), e))); for (let e = 0; e < 9; e++) b.px(147 + round(3 * sin(e * .9 + mem.seed)), 57 + e, GOLD[2]); } // the last one you mended
    b.rect(28, 100, 12, 114, hex('#d8c8a8')); for (let y = 100; y < 214; y++) { b.px(28, y, hex('#f4e6c6')); b.px(38, y, hex('#a08c70')); b.px(39, y, hex('#806c58')); } b.rect(20, 212, 28, 5, hex('#7a5a34')); b.glow(34, 86, 74, hex('#ffb050'), .5); }
  album() { for (const q of this.p) { q.set = true; q.x = q.y = 0; } this.whole = 1; for (const q of this.crack) q.l = 1; this.gilt = 1; }
  aim() { if (!this.whole) { if (this.held >= 0) return [90 + this.p[this.held].hx, 180 + this.p[this.held].hy]; const q = this.p.find(p => !p.set); return q ? [90 + q.hx + q.x, 180 + q.hy + q.y] : null; } const c = this.crack.find(q => q.l < .5); return c ? [c.x, c.y] : null; } // for the robots that test this
  step(dt, ptr, say) {
    this.t += dt; const p = ptr?.down ? ptr : null;
    if (!this.whole) { if (!p) this.held = -1; else if (this.held < 0) { let d = 34; for (const q of this.p) if (!q.set) { const e = far(p.x - 90 - q.hx - q.x, p.y - 180 - q.hy - q.y); if (e < d) { d = e; this.held = q.i; } } if (this.held >= 0) say('lift'); }
      const q = this.p[this.held]; if (q) { const k = min(1, dt * 11); q.x += (p.x - 90 - q.hx - q.x) * k; q.y += (p.y - 180 - q.hy - q.y) * k; if (far(q.x, q.y) < 13) { q.set = true; this.held = -1; say('stone'); } } for (const q of this.p) if (q.set) { q.x *= 1 - min(1, dt * 14); q.y *= 1 - min(1, dt * 14); } if (this.p.every(q => q.set)) { this.whole = .001; this.cap = 'gold'; } return; }
    this.whole += dt; for (const q of this.p) q.x = q.y = 0; const C = this.crack, was = floor(this.gilt * 8); if (p) for (const q of C) if (far(q.x - p.x, q.y - p.y) < 13) q.l = min(1, q.l + dt * 6); this.gilt = C.reduce((a, q) => a + (q.l > .5), 0) / C.length; if (this.gilt > .86) for (const q of C) q.l = min(1, q.l + dt * 1.4 * (.4 + hash(q.x, q.y)));
    const m = floor(this.gilt * 8); if (m > was) say('gild' + m); if (this.gilt === 1) { if (!this.steam) say('sky'); this.steam += dt; if (this.steam > 2.6) this.done = true; }
  }
  draw(b) {
    const t = this.t; b.copy(this.base); const f = .5 + .5 * sin(t * 9) * sin(t * 3.7); for (let y = 0; y < 15; y++) { const w = 3.6 * sin((y + 1) / 16 * PI) * (1 - y / 26), s = sin(t * 5 + y * .4) * y * .1; for (let a = -w; a <= w; a++) b.px(34 + a + s, 99 - y, abs(a) < w * .5 && y < 10 ? hex('#fff6d0') : hex('#ffb648')); } b.glow(34, 90, 30 + f * 5, hex('#ffcf7a'), .45);
    for (let a = -60; a <= 60; a++) for (let e = -5; e <= 7; e++) if ((a / 60) ** 2 + (e / 7) ** 2 < 1) b.tint(96 + a, 226 + e, hex('#08060a'), .55 * clamp(this.p.filter(q => q.set).length / 4));
    for (const q of this.p) { const lift = q.set ? 0 : this.held === q.i ? 0 : 2 * sin(t * 1.6 + q.i * 2), dx = round(q.x), dy = round(q.y + lift); if (!q.set) for (const [x, y] of this.sh[q.i]) b.tint(x + dx + 4, y + dy + 6, hex('#08060a'), .5); for (const [x, y, c, edge] of this.sh[q.i]) b.px(x + dx, y + dy, edge ? q.set ? mix(c, hex('#0a080c'), .7) : CLAY[2] : c); }
    if (this.whole) { const li = floor(t * 26) % 130; for (const q of this.crack) if (q.l > .05) { const s = (q.x + q.y - 200 + 520) % 130, z = abs(s - li) < 5 ? 1 : 0; b.tint(q.x, q.y, GOLD[z ? 3 : hash(q.x, q.y) > .5 ? 2 : 1], q.l); if (q.l > .6) { b.tint(q.x + 1, q.y, GOLD[z ? 3 : 1], .8); b.tint(q.x, q.y + 1, GOLD[0], .8); } } if (this.gilt > .3) b.glow(90, 180, 78, hex('#ffc04a'), .16 * this.gilt); }
    if (this.steam) for (let i = 0; i < 26; i++) { const q = (t * .22 + i / 26) % 1, a = min(1, this.steam) * sin(q * PI) * .5; for (let e = 0; e < 9; e++) b.tint(90 + 15 * sin(q * 5 + (i % 3) * 2 + t * .4) + (i % 3 - 1) * 12 + cos(e * 2) * (2 + q * 6), 140 - q * 96 + sin(e * 3) * (2 + q * 5), hex('#efe0d0'), a); }
  }
}

// ── the tide: you are the Moon ──────────────────────────────────────
const ROCKS = ramp(['#161a2c', '#2e3450', '#565a76', '#8a8a9c', '#cfc8c4']), POOLS = [[42, 214, 15], [132, 208, 13], [88, 236, 20], [28, 262, 20], [148, 256, 22]];
export class Tide {
  cap = 'moon'; note = null; done = false; t = 0; level = 1; stage = 0; seen = 0;
  constructor() { this.mx = 90; this.my = 66; this.up = POOLS.map(() => 0); this.elev = new Float32Array(W * ROWS).fill(-9); this.base = new Buf(); this.land(); }
  land() {
    const b = this.base; b.sky(stops([[-90, '#080c22'], [20, '#10193c'], [110, '#24386a'], [184, '#5d7ba0']])); for (let i = 0; i < 80; i++) b.tint(hash(i, 1) * W, TOP + hash(i, 2) * (150 - TOP), hex('#fff4dc'), .25 + .6 * hash(i, 3));
    for (let x = 0; x < W; x++) { const h = 180 - 9 * max(0, sin(x / 38 + 4)) * noise(x / 13, 2) * 1.6; for (let y = round(h); y < 186; y++) b.px(x, y, hex('#1c2a4c')); }
    for (let y = 186; y < H; y++) for (let x = 0; x < W; x++) { const f = (y - 186) / 134, big = noise(x / (9 + f * 22), y / (4 + f * 11)), fine = noise(x / 3, y / 2.4), crag = abs(noise(x / 11 + 40, y / 6) - .5); let e = f * 1.02 + (big - .5) * .5, l = .2 + big * .5 + (fine - .5) * .4 - (crag < .04 ? .4 : 0) + f * .1; for (const [cx, cy, r] of POOLS) { const d = far((x - cx) / r, (y - cy) / r / .5) + (noise(x / 4, y / 3) - .5) * .24; if (d < 1) { e = -2 - d; } else if (d < 1.35) { l += (1.35 - d) * (y < cy ? -.9 : 1.1); } } this.elev[at(x, y)] = e; b.d[at(x, y)] = e < -1.9 ? pick(ramp(['#0c2436', '#174458', '#2c6c74', '#58998e']), .25 + (-2 - e + 1) * .3 + (fine - .5) * .5, bay(x, y)) : e > -1 && hash(x >> 1, y >> 1) > .8 && fine > .5 ? pick(ramp(['#1c3426', '#38583a', '#66804a']), fine, bay(x, y)) : pick(ROCKS, l, bay(x, y)); }
  }
  step(dt, ptr, say) {
    this.t += dt; if (ptr?.down && !this.done) { this.mx += (clamp(ptr.x, 6, 174) - this.mx) * min(1, dt * 4); this.my += (clamp(ptr.y - (ptr.y > 150 ? 120 : 0), 34, 130) - this.my) * min(1, dt * 4); } // the sea follows, late, as it does
    const want = 1 - clamp(abs(this.mx - 90) / 62), was = this.level; this.level += clamp(want - this.level, -dt * .34, dt * .34); if (abs(was - this.level) > .002 && (this.lap = (this.lap || 0) - dt) < 0) { this.lap = 1.5; say('lap'); }
    POOLS.forEach(([, y], i) => { const out = (y - 186) / 134 * 1.02 + .1 > this.level * 1.12 - .06; if (out && !this.up[i] && !this.stage) say('pool' + (i + 1)); if (out || this.up[i]) this.up[i] = min(1, this.up[i] + dt * .9); });
    if (!this.stage) { if (this.level < .06) { this.seen += dt; if (this.seen > 2.2) { this.stage = 1; this.cap = 'back'; } } } else if (this.level > .9 && !this.end) { this.end = .001; say('sky'); } if (this.end) { this.end += dt; if (this.end > 1.6) this.done = true; }
  }
  draw(b) {
    const t = this.t, X = this.mx, Y = this.my, L = this.level * 1.06 + .05; b.copy(this.base); b.glow(X, Y, 74, hex('#cfd8ff'), .55); b.disc(X, Y, 19, hex('#fff6de')); for (const [x, y, r] of [[-6, -5, 4], [5, 4, 5], [-3, 8, 2.5], [8, -7, 2.4], [-10, 3, 2]]) b.disc(X + x, Y + y, r, hex('#e6dcc4'));
    const E = this.elev, S = ramp(['#0a1a34', '#143256', '#26567c', '#4c86a4', '#a8d0d4']); for (const [i, [cx, cy, r]] of POOLS.entries()) if (this.up[i] > 0) this.life(b, i, cx, cy, r, ease(this.up[i]));
    for (let y = 186; y < H; y++) { const f = (y - 186) / 134, sw = .028 * sin(t * 1.3 + f * 5); for (let x = 0; x < W; x++) { const i = at(x, y), e0 = E[i], e = e0 < -1.9 ? f * 1.02 - .06 : e0, d = L + sw * noise(x / 14, t * .4) * 2 - e; if (d > 0) { const w = noise(x / (7 + f * 16) + t * .25, y / (1.6 + f * 4) - t * .5), mo = max(0, 1 - abs(x - X - (w - .5) * 26) / (7 + f * 22)), c = d < .035 ? hex('#e8f2ea') : pick(S, .2 + w * .42 + mo * .55 + f * .06, bay(x, y)); b.d[i] = d < .16 && d >= .035 ? mix(b.d[i], c, .55 + d * 2.4) : c; } else if (e0 < -1.9) { const g = noise(x / 6, y / 2 + t * .8); if (g > .72) b.tint(x, y, hex('#cfe6ea'), .4); } } }
    if (this.stage) for (const [cx, cy, r] of POOLS) b.glow(cx, cy, r * (1.3 + .15 * sin(t * 1.7 + cx)), hex('#7ff0d8'), .5 * clamp((L - .3) * 3)); // open again, down there
  }
  album() { this.level = .02; this.up.fill(1); this.mx = 150; }
  // who lives there; shut tight when the sea leaves them, and open again under it
  life(b, i, cx, cy, r, k) {
    const t = this.t, wet = clamp((this.level - .25) * 3) * this.stage; b.glow(cx, cy, r * 1.3, hex('#8fe0d0'), .3 * k);
    if (i === 0 || i === 3) for (const [dx, dy, s] of i ? [[-7, 1, 1], [6, 3, .8], [1, -4, .7]] : [[-4, 1, .8], [6, -1, .6]]) { const x = cx + dx, y = cy + dy, C = ramp(i ? ['#7a1e44', '#c83c6a', '#ff8fa8', '#ffd8d4'] : ['#2c6a3a', '#54a44c', '#a6e06a', '#eaffb0']), o = .55 + .35 * sin(t * .9 + dx) * .5 + wet * .5; blob(b, x, y + 2, 4 * s * k, 4 * s * k, C, .4); for (let q = 0; q < 11; q++) { const a = PI + q / 10 * PI, l = 8 * s * k * o; b.line(x + cos(a) * 2 * s, y, x + cos(a) * l + sin(t * 2 + q) * 1.2, y + sin(a) * l * .9, C[1 + q % 2]); b.px(x + cos(a) * l + sin(t * 2 + q) * 1.2, y + sin(a) * l * .9, C[3]); } }
    if (i === 1) { const R = 8 * k, rot = t * .12; for (let q = 0; q < 5; q++) { const a = rot + q / 5 * 6.283; for (let l = 0; l <= R; l += .5) b.disc(cx + cos(a) * l, cy + sin(a) * l * .62, 2.6 * (1 - l / R) + .7, l % 2 < 1 ? hex('#ffb04a') : hex('#e87030')); } b.disc(cx, cy, 2, hex('#ffd890')); }
    if (i === 2) { const x = cx + 11 * sin(t * .8), w = sin(t * 13) * (abs(cos(t * .8)) > .25 ? 1 : 0), y = cy + 1, C = ramp(['#7a2418', '#c84c28', '#f48a48']); for (const s of [-1, 1]) { for (let q = 0; q < 3; q++) b.line(x + s * 5, y, x + s * (10 + q) * k, y + 1 + q * 1.8 + w * (q % 2 ? 1 : -1), C[1]); b.line(x + s * 5, y - 2, x + s * 9 * k, y - 6, C[1], 2); b.disc(x + s * 9 * k, y - 7 - max(0, sin(t * 2.2 + s)) * 2, 2.4, C[2]); b.line(x + s * 2, y - 3, x + s * 2, y - 6, C[1]); b.px(x + s * 2, y - 7, INK); b.px(x + s * 2 + 1, y - 7, hex('#ffffff')); } blob(b, x, y, 6.4 * k, 4 * k, C, .6); }
    if (i === 4) for (let q = 0; q < 6; q++) { const a = t * (.7 + q * .09) + q * 1.1, x = cx + cos(a) * r * .6, y = cy + sin(a) * r * .22, d = -Math.sign(sin(a)) || 1; b.line(x, y, x + d * 4 * k, y, hex('#d8f4f0'), 1); b.px(x + d * 4, y, INK); b.px(x - d, y - 1, hex('#8fd0d8')); b.px(x - d, y + 1, hex('#8fd0d8')); }
  }
}
