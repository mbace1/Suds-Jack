// Two places for a hand that can wait: a pond that only sings when it has
// forgotten you, and a snowflake that has something to show.
import { W, H, TOP, ROWS, at, Buf, hex, mix, mul, clamp, ease, span, bay, hash, noise, ramp, pick, stops } from './buf.js';
const { sin, cos, PI, hypot, abs, min, max, round, floor } = Math;
const INK = hex('#0b1220');
// how settled a hand is, however much the thumb trembles
class Calm {
  still = 0; quick = false;
  step(dt, ptr) {
    if (!ptr?.down) { this.h = null; this.still = 0; this.quick = false; return; } const h = this.h ??= { x: ptr.x, y: ptr.y, nx: ptr.x, ny: ptr.y }, k = min(1, dt * 12), s = min(1, dt * 3.5);
    h.x += (ptr.x - h.x) * k; h.y += (ptr.y - h.y) * k; const d = hypot(h.x - h.nx, h.y - h.ny); h.nx += (h.x - h.nx) * s; h.ny += (h.y - h.ny) * s; this.quick = d > 13; this.still = this.quick ? 0 : this.still + dt;
  }
}

// ── the pond: be a lily pad ─────────────────────────────────────────
const FROGS = [[30, 214, 1], [150, 206, .9], [62, 192, .75], [122, 238, 1.15], [46, 252, 1.2], [143, 264, 1.3]], LEAF = ramp(['#0f2a2c', '#1d4a3e', '#2f6b4c', '#5b9460', '#a3c47e']), SKINF = ramp(['#1c3a22', '#3a6a2c', '#6d9a3a', '#b4cc62', '#ecf0a8']);
export class Pond {
  cap = 'pad'; note = null; done = false; t = 0; bold = 0; choir = 0; rings = []; hop = 0;
  constructor(mem) { this.known = !!mem; this.calm = new Calm(); this.base = new Buf(); this.front = new Buf(); this.land(); this.f = FROGS.map(([x, y, s], i) => ({ x, y, s, up: 0, puff: 0, next: 1 + i * .3, i })); this.little = { x: 104, y: 200, s: .82, up: 0, puff: 0, next: 0, i: 6 }; }
  keep() { return { friend: 1 }; }
  land() {
    const b = this.base; b.sky(stops([[-90, '#070d22'], [0, '#0e1a38'], [90, '#1b3552'], [160, '#3a6070'], [180, '#5f8580']]));
    for (let i = 0; i < 90; i++) b.tint(hash(i, 1) * W, TOP + hash(i, 2) * (120 - TOP), hex('#fff4dc'), .3 + .7 * hash(i, 3)); b.glow(126, 66, 62, hex('#ffeebf'), .5); b.disc(126, 66, 15, hex('#fff3d2')); for (const [x, y, r] of [[121, 62, 3], [130, 70, 4], [127, 58, 2]]) b.disc(x, y, r, hex('#ecdcb4'));
    for (let k = 0; k < 3; k++) { const c = ['#2c5058', '#1b3a44', '#0f2530'].map(hex)[k]; for (let i = 0; i < 26 - k * 4; i++) { const x = hash(i, k + 5) * 200 - 10, r = 9 + k * 4 + hash(i, k + 9) * 9, y = 168 + k * 4 - hash(i, k + 12) * (16 - k * 3); for (let a = -r; a <= r; a++) for (let e = -r * .8; e <= r; e++) if ((a / r) ** 2 + (e / r / .85) ** 2 < .75 + noise((x + a) / 3, (y + e) / 3) * .45) b.px(x + a, min(y + e, 183), k < 2 && e < -r * .3 && a > 0 && bay(round(a + 60), round(e + 60)) > .5 ? mix(c, hex('#d9e4b8'), .22) : c); } b.rect(0, 178, W, 6, c); }
    for (let y = 183; y < H; y++) for (let x = 0; x < W; x++) { const f = (y - 183) / 137, s = b.d[at(clamp(x + round((noise(x / 9, y / 2.2) - .5) * (4 + f * 14)), 0, W - 1), max(TOP, round(181 - (y - 183) * 1.05)))]; b.d[at(x, y)] = mix(s, hex('#0a1a2a'), floor((.18 + f * .5) * 8 + bay(x, y) * .99) / 8); }
    for (const [x, y, r] of [[30, 218, 15], [150, 210, 13], [62, 195, 10], [122, 243, 17], [46, 258, 18], [143, 270, 20], [96, 212, 9], [90, 300, 20], [30, 290, 15], [152, 304, 13]]) this.pad(b, x, y, r, x * 7);
    for (const [x, y] of [[80, 208], [112, 294]]) { for (let k = 0; k < 9; k++) { const a = k / 9 * PI; b.poly([[x, y], [x - cos(a) * 8 - 2, y - 3 - sin(a) * 8], [x - cos(a) * 9 + 2, y - 2 - sin(a) * 9]], pick([hex('#d98aa8'), hex('#f4bccb'), hex('#ffe9ec')], hash(k, x), .5)); } b.disc(x, y - 3, 2, hex('#ffd45e')); }
    const r = this.front; for (let i = 0; i < 44; i++) { const side = i % 2, x = side ? W - hash(i, 1) ** 2 * 34 : hash(i, 1) ** 2 * 30, h = 60 + hash(i, 2) * 90, l = (side ? -1 : 1) * hash(i, 3) * 16; for (let q = 0; q < h; q++) for (let e = 0; e < 2 - q / h; e++) r.px(x + e + l * (q / h) ** 2, H + 4 - q, mix(hex('#050d12'), hex('#1a3a36'), q / h)); if (hash(i, 4) > .72) for (let q = 0; q < 11; q++) for (let e = 0; e < 3; e++) r.px(x + e - 1 + l * ((h - 14 + q) / h) ** 2, H + 4 - h + 14 - q, hex(e === 2 ? '#7a5236' : '#4a3026')); }
  }
  pad(b, x, y, r, s, lift = 0) { for (let e = -r * .42; e <= r * .42; e++) { const w = r * Math.sqrt(1 - (e / r / .42) ** 2); for (let a = -w; a <= w; a++) { const g = Math.atan2(e / .42, a), cut = abs(((g - s % 6 + 9.42) % 6.283) - 3.14); if (cut < .2 && hypot(a, e / .42) > 2) continue; b.px(x + a, y + e - lift, pick(LEAF, .62 - e / r * .5 + a / r * .15 + (abs(sin(g * 5)) < .12 ? .2 : 0) + (hypot(a, e / .42) > r * .88 ? .2 : 0), bay(round(x + a), round(y + e)))); } if (e > 0) { b.px(x - w, y + e + 1, INK); b.px(x + w, y + e + 1, INK); } } }
  step(dt, ptr, say) {
    this.t += dt; const C = this.calm; if (!this.done) C.step(dt, ptr); const on = C.h;
    if (C.quick && !this.hush) { this.hush = 1.1; if (this.bold > .4) say('hush'); this.bold = max(0, this.bold - 1.6); this.rings.push([C.h.x, C.h.y, 0]); }
    this.hush = max(0, (this.hush || 0) - dt); if (on && !this.was) this.rings.push([ptr.x, ptr.y, 0]); this.was = !!on; for (const r of this.rings) r[2] += dt; this.rings = this.rings.filter(r => r[2] < 2.4);
    if (on && C.still > .3 && !this.hop) this.bold = min(6.4, this.bold + dt * .82); else if (!on && !this.hop) this.bold = max(0, this.bold - dt * .25);
    for (const q of this.f) { const up = this.bold > q.i + .2 && !this.hush; q.up = clamp(q.up + (up ? dt * 2.4 : -dt * 5)); this.sing(q, dt, say, this.hop > 1 ? .75 : 1); }
    if (this.known && !this.hop) { this.little.up = 1; if (!this.hush) this.sing(this.little, dt, say, 2.4); } // it has met you
    if (this.bold >= 6.4 && on && !this.hop) { this.hop = .001; say('hop'); }
    if (this.hop) { this.hop += dt; const L = this.little, k = ease(span(this.hop, 0, .75)), h = on || this.last; if (h) this.last = { x: h.x, y: h.y }; L.x = 104 + (this.last.x - 104) * k; L.y = 196 + (this.last.y - 11 - 196) * k - 46 * sin(k * PI); L.up = 1; if (this.hop > 1) this.sing(L, dt, say, .8); if (this.hop > 4.2) this.done = true; }
  }
  sing(q, dt, say, pace) { q.puff = max(0, q.puff - dt * 2.6); if (q.up < .9) { q.next = .25 + hash(q.i, 4) * .5; return; } q.next -= dt; if (q.next <= 0) { q.puff = 1; q.next = (1.15 + hash(q.i, 5) * .9) * pace; say('croak' + (q.i + 1)); } }
  draw(b) {
    b.copy(this.base); const t = this.t;
    for (let i = 0; i < 30; i++) { const y = 188 + i * 4.3, x = (hash(i, 2) * 230 + t * (1.5 + i * .1)) % 230 - 20; for (let k = 0; k < 5 + i * .4; k++) b.tint(x + k, y, abs(x - 126) < 24 ? hex('#fff0c8') : hex('#8fb6b4'), .3); }
    for (const [x, y, a] of this.rings) for (let k = 0; k < 2; k++) { const r = a * 26 - k * 9; if (r > 2) for (let q = 0; q < 70; q++) { const g = q / 70 * 6.283; if (y + sin(g) * r * .42 > 184) b.tint(x + cos(g) * r, y + sin(g) * r * .42, hex('#cfe6dc'), .7 * (1 - a / 2.4)); } }
    const h = this.calm.h || (this.hop && this.last); if (h) { for (let k = 0; k < 3; k++) for (let q = 0; q < 60; q++) { const g = q / 60 * 6.283, r = 22 + k * 5 + (t * 6) % 5; b.tint(h.x + cos(g) * r, h.y + 2 + sin(g) * r * .42, hex('#bcd8d0'), .28 - k * .08); } this.pad(b, h.x, h.y, 21, 4, 0); }
    for (const q of [...this.f, ...(this.hop || this.known ? [this.little] : [])].sort((a, c) => a.y - c.y)) if (q.up > 0) this.frog(b, q);
    for (let i = 0; i < 16; i++) { const a = sin(t * (.7 + hash(i, 1)) + i * 3), x = (hash(i, 2) * W + 14 * sin(t * .3 + i)) % W, y = 130 + hash(i, 3) * 130 + 8 * sin(t * .5 + i * 2); if (a > .2) { b.glow(x, y, 6, hex('#d8f07a'), a * .5); b.px(x, y, hex('#f6ffc0')); } }
    b.over(this.front, y => sin(t * .9 + y * .02) * clamp((H - y) / 120) * 2);
  }
  frog(b, q) {
    const s = q.s * 1.15, x = q.x, y = q.y + (1 - ease(q.up)) * 8, p = sin(q.puff * PI) , B = (cx, cy, rx, ry, l) => { for (let e = -ry; e <= ry; e++) { const w = rx * Math.sqrt(1 - (e / ry) ** 2); for (let a = -w; a <= w; a++) if (y + cy + e < q.y + 4 * s) b.px(x + cx + a, y + cy + e, pick(SKINF, l - e / ry * .28 + a / rx * .16, bay(round(x + cx + a), round(y + cy + e)))); } };
    B(-8 * s, 0, 5 * s, 3 * s, .3); B(8 * s, 0, 5 * s, 3 * s, .4); B(0, -4 * s, 9 * s, 6 * s, .5); if (p > .05) { const r = (3 + 6 * p) * s; for (let e = -r; e <= r; e++) for (let a = -r; a <= r; a++) if (a * a + e * e <= r * r) b.px(x + a, y - 1 * s + e, pick(ramp(['#a8a868', '#dcd79a', '#fff9d8']), .6 - e / r * .3 - a / r * .2, bay(round(a + 30), round(e + 30)))); }
    B(0, -9 * s, 7.5 * s, 4 * s, .55); for (const k of [-1, 1]) { b.disc(x + k * 5 * s, y - 13 * s, 2.7 * s, SKINF[3]); b.disc(x + k * 5 * s, y - 13 * s, 1.7 * s, sin(this.t * .8 + q.i * 2) > .97 ? SKINF[2] : hex('#1a1408')); b.px(x + k * 5 * s + 1, y - 14 * s, hex('#ffffff')); } b.line(x - 5 * s, y - 7.4 * s, x + 5 * s, y - 7.4 * s, SKINF[1]);
  }
}

// ── the snow: catch one, and look closer ────────────────────────────
const WOOL = ramp(['#4a1420', '#7c2230', '#b23a42', '#d96a62']), KNIT = hex('#f4e6d2');
export class Snow {
  cap = 'mitten'; note = null; done = false; t = 0; look = 0; got = 0; grown = 0;
  constructor() {
    this.calm = new Calm(); this.base = new Buf(); this.wool = new Buf(); this.land(); this.p = Array.from({ length: 150 }, (_, i) => ({ x: hash(i, 1) * W, y: TOP + hash(i, 2) * ROWS, s: hash(i, 3), a: hash(i, 4) * 6 }));
    const r = Math.random; this.arm = Array.from({ length: 5 + floor(r() * 3) }, (_, i, a) => ({ at: .2 + i * .12 + r() * .05, len: (.18 + r() * .3) * (1.15 - i * .1), w: r() > .6 ? 2 : 1, twig: r() > .5 })); this.core = .1 + r() * .13; this.tip = r(); // no two of these, either
  }
  land() {
    const b = this.base; b.sky(stops([[-90, '#1a2450'], [20, '#2f4478'], [110, '#6b78a6'], [170, '#b79ab4'], [205, '#e8bcb0']]));
    for (let k = 0; k < 3; k++) { const c = ['#8f94b6', '#5f6d96', '#37476f'].map(hex)[k]; for (let i = 0; i < 24 - k * 6; i++) { const x = hash(i, k + 5) * 200 - 10, h = 24 + k * 22 + hash(i, k + 8) * (18 + k * 16), y1 = 212 + k * 8; if (k === 2 && x > 40 && x < 128) continue; for (let y = 0; y < h; y++) { const w = y / h * (6 + k * 5) * (.55 + .45 * ((y % (7 + k * 3)) / (7 + k * 3))) + .4; for (let a = -w; a <= w; a++) b.px(x + a, y1 - h + y, y % (7 + k * 3) < 2 + k && hash(round(a + x), y) > .25 || a < -w + 1 ? mix(c, hex('#f4f2ff'), .72) : c); } } }
    const S = ramp(['#5f6fa0', '#8c97c0', '#bcc2dd', '#e2e0ee', '#fbf6f4']); for (let x = 0; x < W; x++) { const h = 216 + 6 * sin(x / 40) + 3 * noise(x / 15, 3); for (let y = round(h); y < H; y++) b.d[at(x, y)] = pick(S, .86 - (y - h) / 130 + (noise(x / 22, y / 7) - .5) * .5, bay(x, y)); }
    const X = 62, Y = 226, R = ramp(['#4a1c24', '#7a2c2e', '#a84038']); b.rect(X, Y - 26, 46, 27, R[1]); for (let i = 0; i < 46; i += 4) b.rect(X + i, Y - 26, 1, 27, R[0]); b.poly([[X - 5, Y - 25], [X + 9, Y - 44], [X + 38, Y - 44], [X + 51, Y - 25]], hex('#cfd3ea')); b.poly([[X - 5, Y - 25], [X + 9, Y - 44], [X + 20, Y - 44], [X + 8, Y - 25]], hex('#f6f3f8')); b.rect(X + 32, Y - 53, 6, 11, hex('#5a4a5a')); b.rect(X + 31, Y - 55, 8, 3, hex('#f6f3f8'));
    for (const x of [X + 7, X + 27]) { b.rect(x - 1, Y - 18, 11, 11, hex('#f4ead8')); b.rect(x, Y - 17, 9, 9, hex('#ffcf74')); b.rect(x + 4, Y - 17, 1, 9, hex('#f4ead8')); b.rect(x, Y - 13, 9, 1, hex('#f4ead8')); b.glow(x + 4, Y - 12, 22, hex('#ffc468'), .5); for (let j = 0; j < 20; j++) for (let i = -j * .4; i < 9 + j * .4; i++) if (bay(round(x + i), Y + j) < .6 - j * .03) b.tint(x + i, Y + 2 + j, hex('#ffd58a'), .55); }
    const w = this.wool; for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const c = floor(x / 18), u = (x % 18) / 18 * 2 - 1, v = ((y + 900 - abs(u) * 15) % 17) / 17, e = clamp((1 - abs(abs(u) - .5) * 1.9) * (1 - abs(v - .5) * 1.7)); w.d[at(x, y)] = mix(pick(WOOL, e * .95 - .06 + (noise(x / 2.2, y / 5 + c) - .5) * .35, bay(x, y)), hex('#1c0c1e'), clamp(hypot(x - 90, (y - 150) * .8) / 170) * .8); }
  }
  step(dt, ptr, say) {
    this.t += dt; const C = this.calm, t = this.t; if (!this.done) C.step(dt, ptr); if (C.h) this.m = { x: C.h.x, y: C.h.y };
    for (const p of this.p) { const v = 12 + p.s * 26; p.y += v * dt; p.x += (sin(t * .8 + p.a) * 7 - 4) * dt; if (p.y > H + 2) { p.y = TOP - 4; p.x = hash(p.a, floor(t * 9)) * 200; } if (p.x < -4) p.x += W + 8; }
    if (!this.got) { this.held = C.h ? (this.held || 0) + dt : 0; if (this.held > 1.1) { const X = C.h.x, Y = C.h.y - 30, near = this.p.filter(p => p.s > .3 && hypot(p.x - X, p.y - Y) < 46).sort((a, b) => hypot(a.x - X, a.y - Y) - hypot(b.x - X, b.y - Y))[0]; if (near) { near.x += (X - near.x) * min(1, dt * 1.9); if (hypot(near.x - X, near.y - Y) < 9) { this.got = 1; near.y = TOP - 20; this.cap = 'closer'; say('flake'); } } else { const p = this.p[floor(t * 20) % 150]; p.x = X + 14 * sin(t * 5); p.y = Y - 34; p.s = max(p.s, .5); } } return; }
    this.got += dt; const was = this.grown; if (ptr?.down || this.done || this.grown === 1) { if (this.got > 2) this.look = min(1, this.look + dt * .7); if (this.look === 1) this.grown = min(1, this.grown + dt * .2); } else if (this.grown < .05) this.look = max(0, this.look - dt * .5);
    for (let k = 1; k < 8; k++) if (was < k / 8 && this.grown >= k / 8) say('ice' + k); if (this.grown === 1) { if (!this.end) say('sky'); this.end = (this.end || 0) + dt; if (this.end > 1.3) this.done = true; }
  }
  draw(b) {
    const t = this.t, k = ease(this.look); b.copy(this.base); b.glow(72, 176, 5, hex('#c9c4d8'), 0);
    for (let i = 0; i < 9; i++) { const q = (t * .16 + i / 9) % 1; for (let e = 0; e < 14; e++) b.tint(97 - q * 26 + 6 * sin(t + q * 6) + cos(e * 2) * (2 + q * 9), 168 - q * 60 + sin(e * 3) * (2 + q * 6), hex('#d9cfdf'), .4 * (1 - q)); }
    for (const p of this.p) this.fall(b, p, 0); const m = this.m || { x: 90, y: 330 }; this.up = clamp((this.up || 0) + (this.calm.h || this.got ? .08 : -.05)); if (this.up > 0) this.mitten(b, m.x, m.y - 30 + (1 - ease(this.up)) * 120);
    if (this.got && this.look < 1) { const X = m.x, Y = m.y - 32; b.px(X, Y, hex('#ffffff')); for (const [i, j] of [[2, 0], [-2, 0], [1, 2], [-1, 2], [1, -2], [-1, -2]]) b.px(X + i, Y + j, hex('#eaf6ff')); b.glow(X, Y, 12, hex('#ffffff'), .5 + .3 * sin(t * 6)); }
    if (k > 0) { const X = m.x + (90 - m.x) * k, Y = m.y - 32 + (150 - m.y + 32) * k, r = k * k * 330; for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const d = hypot(x - X, y - Y); if (d < r - bay(x, y) * 14) b.d[at(x, y)] = this.wool.d[at(x, y)]; } if (this.look > .5) this.crystal(b, X, Y, 6 + 74 * ease(this.grown) + 4 * k, k); }
    if (this.look === 1) for (let i = 0; i < 12; i++) { const p = this.p[i]; b.disc((p.x * 1.3) % W, p.y, 2 + p.s * 2, hex('#cfd8f0')); }
  }
  fall(b, p) { const c = p.s > .6 ? hex('#ffffff') : p.s > .3 ? hex('#e6e6f6') : hex('#b9bedd'); b.px(p.x, p.y, c); if (p.s > .45) { b.px(p.x + 1, p.y, c); b.px(p.x, p.y + 1, c); if (p.s > .8) { b.px(p.x + 1, p.y + 1, c); b.px(p.x - 1, p.y, c); b.px(p.x, p.y - 1, c); } } }
  mitten(b, x, y) {
    const wide = q => q < 0 ? 0 : q < 9 ? 17 * Math.sqrt(1 - ((9 - q) / 9) ** 2) : q < 40 ? 17 : q < 50 ? 15 : 18; // tip up, palm to the sky, cuff below
    for (let j = 0; j < 14; j++) { const c = -16 - j * .75, w = 6.5 * Math.sqrt(1 - ((j - 7) / 7.5) ** 2); for (let a = -w; a <= w; a++) for (let e = 0; e < 2; e++) b.px(x + c + a + 8, y + 24 - j * 1.6 + e, pick(WOOL, .62 + a / w * .25 + ((j + round(a)) % 3 ? 0 : -.2), bay(round(a + 40), j))); }
    for (let q = 0; q < 130; q++) { const w = wide(q), Y = y - 14 + q; if (Y > H) break; for (let a = -w; a <= w; a++) { const u = a / (w || 1), cuff = q >= 50 && q < 66, star = q >= 16 && q < 37 && (abs(abs(a) - abs(q - 26)) < 1.5 || abs(a) < 1 || abs(q - 26) < 1) && abs(a) < 11, band = q > 40 && q < 47 && (round(a) + q) % 4 < 2; if (q >= 66) { b.px(x + a, Y, pick(ramp(['#1b2440', '#2d3b60', '#465a86']), .6 - u * .3, bay(round(a + 40), q))); continue; } const c = cuff ? pick([mul(KNIT, .7), KNIT], .55 - u * .3 + (round(a + 60) % 4 < 1 ? -.5 : 0), bay(round(a + 40), q)) : star || band ? mul(KNIT, .92 - max(0, -u) * .2) : pick(WOOL, .6 + u * .2 - abs(u) ** 6 * .5 + ((round(a + 60) + (q >> 1)) % 3 ? 0 : -.18), bay(round(a + 40), q)); b.px(x + a, Y, c); } }
  }
  crystal(b, X, Y, R, a) {
    const t = this.t, spin = .16 * sin(t * .22) + .26, m = this.m, light = Math.atan2(m.y - Y, m.x - X), g = this.grown, HI = hex('#ffffff'), MID = hex('#bfe4f7'), LO = hex('#6fa3d0'); b.glow(X, Y, R * 1.25, hex('#9fd4ff'), .5);
    const seg = (x0, y0, x1, y1, w, ang) => { const s = .5 + .5 * cos((ang - light) * 1), c = s > .72 ? HI : s > .3 ? MID : LO; b.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, hex('#1a2c50'), w + 1); b.line(x0, y0, x1, y1, c, w); };
    for (let n = 0; n < 6; n++) { const A = spin + n * PI / 3, cx = cos(A), sy = sin(A); seg(X, Y, X + cx * R, Y + sy * R, 2.4, A);
      for (const q of this.arm) { const f = clamp((g * 1.12 - q.at) * 3.2); if (f <= 0) continue; const x = X + cx * R * q.at, y = Y + sy * R * q.at, L = q.len * R * f; for (const s of [-1, 1]) { const B = A + s * PI / 3, x1 = x + cos(B) * L, y1 = y + sin(B) * L; seg(x, y, x1, y1, q.w, B); if (q.twig && L > 9) { const mx = x + cos(B) * L * .55, my = y + sin(B) * L * .55; seg(mx, my, mx + cx * L * .32, my + sy * L * .32, 1, A); } } }
      if (this.tip > .4 && g > .8) { const f = (g - .8) * 5 * 5, x = X + cx * R, y = Y + sy * R; b.poly([[x + cx * f, y + sy * f], [x + cos(A + 1.57) * f * .6, y + sin(A + 1.57) * f * .6], [x - cx * f * .6, y - sy * f * .6], [x - cos(A + 1.57) * f * .6, y - sin(A + 1.57) * f * .6]], MID); } }
    const hexa = (r, c) => b.poly(Array.from({ length: 6 }, (_, n) => [X + cos(spin + n * PI / 3) * r, Y + sin(spin + n * PI / 3) * r]), c); hexa(R * this.core + 3, hex('#1a2c50')); hexa(R * this.core + 2, HI); hexa(R * this.core, MID); hexa(R * this.core * .62, LO);
    for (let i = 0; i < 7; i++) { const s = sin(t * (1.4 + hash(i, 2)) + i * 9); if (s > .85) { const n = i % 6, A = spin + n * PI / 3, r = R * (.3 + hash(i, 3) * .65), x = X + cos(A) * r, y = Y + sin(A) * r; for (let k = -3; k <= 3; k++) { b.tint(x + k, y, HI, 1 - abs(k) / 4); b.tint(x, y + k, HI, 1 - abs(k) / 4); } } }
  }
}
