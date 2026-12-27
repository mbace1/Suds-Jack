// Three places in the open country: a goose with something to hide, a wood that
// is one tree, and a storm you can only photograph by waiting for it.
import { W, H, TOP, ROWS, at, Buf, hex, mix, mul, clamp, ease, span, bay, hash, noise, ramp, pick, stops, far } from './buf.js';
const { sin, cos, PI, abs, min, max, round, floor } = Math, INK = hex('#1c1a24');
const blob = (b, cx, cy, rx, ry, R, l = .5, lx = -.2, ly = -.35) => { for (let e = -ry; e <= ry; e++) { const w = rx * Math.sqrt(max(0, 1 - (e / ry) ** 2)); for (let a = -w; a <= w; a++) b.px(cx + a, cy + e, pick(R, l + e / ry * ly + a / rx * lx, bay(round(cx + a), round(cy + e)))); } };

// ── the goose: bow, and it may let you by ───────────────────────────
const FEATHER = ramp(['#7d86a0', '#b4bccb', '#e2e4e4', '#fffaf0']), BILL = ramp(['#a8481c', '#e07a2a', '#ffb052']), DOWN = ramp(['#9a7a2a', '#d9b23e', '#ffe07a']);
export class Goose {
  cap = 'goose'; note = null; done = false; t = 0; bow = 0; mad = 0; nod = 0; go = 0; blink = 0;
  // someone it has met before gets the benefit of the doubt
  constructor(mem) { this.known = !!mem; this.kids = Array.from({ length: 6 }, (_, i) => ({ i, s: .8 + hash(i, 3) * .3 + (mem ? .25 : 0) })); this.base = new Buf(); this.land(); }
  keep() { return { met: 1 }; }
  land() {
    const b = this.base; b.sky(stops([[-90, '#4f8fc0'], [20, '#7fb6d2'], [90, '#c4dcd2'], [140, '#f6ead0']]));
    for (const [cx, cy, s] of [[36, 34, 1], [138, 62, .8], [90, -30, 1.1], [20, 96, .6], [160, 110, .5]]) for (let k = 0; k < 7; k++) { const x = cx + (k - 3) * 9 * s, r = (12 - abs(k - 3) * 2.4 + hash(k, cx) * 4) * s; for (let e = -r; e <= r * .45; e++) { const w = Math.sqrt(r * r - e * e); for (let a = -w; a <= w; a++) b.px(x + a, cy + e, pick(ramp(['#b9d3da', '#e6eae2', '#fffaf0']), .55 - e / r * .5, bay(round(x + a), round(cy + e)))); } }
    for (let k = 0; k < 3; k++) for (let x = 0; x < W; x++) { const h = 136 + k * 9 - (15 - k * 4) * noise(x / (34 - k * 6) + k * 9, k + 2); for (let y = round(h); y < 172; y++) b.px(x, y, pick([['#8fb4a6', '#a9c6ac'], ['#6f9c76', '#8fb47e'], ['#4f8250', '#76a35a']][k].map(hex), .6 - (y - h) / 26, bay(x, y))); if (k === 1 && hash(x, 7) > .62) blob(b, x, h, 4, 5, ramp(['#41704c', '#5f8f58', '#87ae66']), .5); }
    const X = 122, Y = 156; b.rect(X, Y - 17, 34, 18, hex('#a63f34')); for (let i = 0; i < 34; i += 3) b.rect(X + i, Y - 17, 1, 18, hex('#8c3230')); b.poly([[X - 3, Y - 16], [X + 6, Y - 28], [X + 28, Y - 28], [X + 37, Y - 16]], hex('#59505e')); b.rect(X + 12, Y - 11, 10, 12, hex('#5a2226')); for (const w of [4, 26]) { b.rect(X + w - 1, Y - 12, 6, 6, hex('#fff2da')); b.rect(X + w, Y - 11, 4, 4, hex('#4a5c70')); }
    const G = ramp(['#2f5a38', '#467a3c', '#6b9c46', '#a0c05c']), P = ramp(['#8a6a4a', '#b8926a', '#dcbc8c', '#f2dcae']);
    for (let y = 157; y < H; y++) for (let x = 0; x < W; x++) { const f = (y - 157) / 163, mid = 78 + 10 * sin(f * 3.4), w = 5 + f * 62 + 4 * noise(y / 7, 3), d = abs(x - mid - 8 * f), n = noise(x / (4 + f * 8), y / (2 + f * 5)); b.d[at(x, y)] = d < w ? pick(P, .72 - f * .22 + (n - .5) * .5 - (abs(d - w * .55) < w * .1 ? .18 : 0), bay(x, y)) : pick(G, .7 - f * .3 + (n - .5) * .7, bay(x, y)); }
    for (let i = 0; i < 520; i++) { const f = hash(i, 1), y = 162 + f * f * 158, x = hash(i, 2) * W, k = (y - 157) / 163, mid = 78 + 10 * sin(k * 3.4) + 8 * k; if (abs(x - mid) < 6 + k * 62) continue; const h = 2 + k * 9 * hash(i, 3); b.line(x, y, x + (hash(i, 4) - .5) * h, y - h, G[1 + floor(hash(i, 5) * 3)]); if (hash(i, 6) > .8) { const c = [hex('#fff6e6'), hex('#ffd35a'), hex('#e88aa2')][i % 3]; b.disc(x, y - h, .6 + k * 1.6, c); } }
  }
  step(dt, ptr, say) {
    this.t += dt; const p = ptr?.down && !this.go ? ptr : null;
    if (p && !this.was) { this.y0 = p.y; this.px = p.x; this.py = p.y; this.age = 0; } this.age = (this.age || 0) + dt;
    if (p) { this.px += (p.x - this.px) * min(1, dt * 5); const rise = this.y0 - p.y; this.py += (p.y - this.py) * min(1, dt * 5); if (rise < 34) this.bow = min(1, this.bow + dt * (.3 + clamp((p.y - this.y0) / 40) * .45)); else { this.bow = max(0, this.bow - dt * 2); if (!this.mad) say('goose'); this.mad = 1.2; } }
    else if (!this.go) { if (this.was && this.age < .3) { if (this.mad < .3) say('goose'); this.mad = 1.1; } this.bow = max(0, this.bow - dt * (this.nod ? 0 : .7)); }
    this.was = !!p; this.mad = max(0, this.mad - dt); if (this.bow > .98 && !this.nod) { this.nod = .001; say('bow'); }
    if (this.nod && !this.go) { this.nod += dt; if (this.nod > 1.7) { this.go = .001; say('honk'); } }
    if (this.go) { const was = this.go; this.go += dt; this.bow = max(0, this.bow - dt * .7); for (let i = 0; i < 6; i++) if (was < 1.7 + i * .42 && this.go >= 1.7 + i * .42) say('peep' + i); if (this.go > 6.2) this.done = true; }
  }
  draw(b) {
    const t = this.t; b.copy(this.base);
    for (let i = 0; i < 5; i++) { const x = (hash(i, 1) * 240 + t * (9 + i * 2)) % 240 - 30, y = 190 + hash(i, 2) * 60 + 9 * sin(t * 2 + i * 2), f = abs(sin(t * 12 + i)); const c = i % 2 ? hex('#fff3b0') : hex('#ffffff'); b.poly([[x, y], [x - 4 * f, y - 4], [x - 3 * f, y + 2]], c); b.poly([[x, y], [x + 4 * f, y - 4], [x + 3 * f, y + 2]], c); }
    if (!this.go) { const peek = max(0, sin(t * .7) - .55) * 2.2, s = floor(t * .7 / 6.283) % 2 ? 1 : -1; if (peek > 0 && !this.mad) this.gosling(b, 84 + s * (24 + peek * 9), 236, 1, s, 0); this.front(b, 84, 244); }
    else this.parade(b);
    const k = ease(this.bow); if (k > .01) this.brim(b, TOP + (62 - TOP) * k - 26);
  }
  brim(b, y) { const S = ramp(['#7a5626', '#b88a3e', '#e6c06a', '#fbe3a0']); for (let x = 0; x < W; x++) { const u = (x - 90) / 105, h = y + 22 * Math.sqrt(max(0, 1 - u * u)); for (let Y = TOP; Y < h; Y++) { const d = h - Y; b.d[at(x, Y)] = pick(S, d < 3 ? .95 : .42 + .2 * sin(d * 1.1 + u * u * 6) + (hash(x >> 1, Y) - .5) * .4 - d / 260, bay(x, Y)); } } for (let x = 0; x < W; x++) { const u = (x - 90) / 105, h = round(y + 22 * Math.sqrt(max(0, 1 - u * u))); for (let e = 0; e < 5; e++) b.tint(x, h + e, INK, .5 - e * .1); } }
  front(b, x, y) {
    const t = this.t, m = ease(min(1, this.mad * 2.5)), n = ease(span(this.nod, 0, .8)), sw = sin(t * 1.4) * 2 * (1 - m), sh = m * sin(t * 40) * .8;
    for (let e = -3; e < 6; e++) for (let a = -34; a <= 34; a++) if ((a / 34) ** 2 + (e / 6) ** 2 < 1) b.tint(x + a, y + 2 + e, hex('#5a4030'), .4);
    for (const s of [-1, 1]) { const X = x + s * 10; b.line(X, y - 12, X, y, BILL[0], 3); b.poly([[X, y - 3], [X - 8, y + 5], [X - 3, y + 4], [X, y + 6], [X + 3, y + 4], [X + 8, y + 5]], BILL[1]); }
    for (const s of [-1, 1]) if (m > 0) { const q = m * (1 + .1 * sin(t * 26)); for (let k = 0; k < 7; k++) { const A = -.9 + k * .27, L = (52 - k * 4) * q; b.line(x + s * 14, y - 42 + k * 2, x + s * (14 + cos(A) * L), y - 42 + sin(A) * L, FEATHER[k % 2 ? 2 : 3], 5); } }
    blob(b, x, y - 34, 27 + m * 2, 27, FEATHER, .66); for (const s of [-1, 1]) blob(b, x + s * 21, y - 34, 8, 20, FEATHER, .5 - s * .08); for (let i = 0; i < 26; i++) { const a = hash(i, 1) * 36 - 18, e = hash(i, 2) * 34 - 14; if (a * a + e * e < 380) { b.px(x + a, y - 32 + e, FEATHER[1]); b.px(x + a + 1, y - 31 + e, FEATHER[1]); b.px(x + a + 2, y - 32 + e, FEATHER[1]); } }
    const hx = x + sw * 1.6 + sh, hy = y - 112 + m * 34 + n * 54, z = 1 + m * .5 + n * .12; // the head: up and suspicious, low and furious, or low and polite
    for (let q = 0; q <= 1; q += .015) { const X = x + (hx - x) * q * q + sw * sin(q * PI), Y = y - 52 + (hy + 5 - y + 52) * q + (n * 10) * sin(q * PI), w = 11 - 4.6 * q + 5 * (1 - q) ** 4; for (let a = -w; a <= w; a++) b.px(X + a, Y, pick(FEATHER, .64 - a / w * .3 - (n + m) * .06, bay(round(X + a), round(Y)))); }
    this.face(b, hx, hy, z, m, n);
  }
  face(b, x, y, z, m, n) {
    blob(b, x, y, 10 * z, 9.5 * z, FEATHER, .72); const shut = n > .7 || sin(this.t * 1.1) > .985, tilt = sin(this.t * .9) > .6 && !m && !n ? 2 : 0;
    for (const s of [-1, 1]) { const X = x + s * 7 * z, Y = y - 1.5 * z + s * tilt * .5; if (shut) b.line(X - 2 * z, Y, X + 2 * z, Y + (n ? 1 : 0), INK, 1); else { b.disc(X, Y, 2.3 * z, INK); b.px(X - 1, Y - 1, hex('#ffffff')); } if (m > .2) b.line(X - s * 4 * z, Y - 1 * z, X + s * 3 * z, Y - 4.5 * z, INK, 2); }
    const Y = y + 4 * z, w = 5.4 * z, o = m * 7 * z; if (m > .2) { b.poly([[x - w * .8, Y], [x + w * .8, Y], [x + w * .6, Y + o + 5 * z], [x - w * .6, Y + o + 5 * z]], hex('#7a2030')); b.poly([[x - 1.6 * z, Y + 3], [x + 1.6 * z, Y + 3], [x + z, Y + o + 5 * z], [x - z, Y + o + 5 * z]], hex('#f08a90')); blob(b, x, Y + o + 5 * z, w * .7, 2.4 * z, BILL, .4); }
    b.poly([[x - w * .75, Y - 5 * z], [x + w * .75, Y - 5 * z], [x + w, Y + 2 * z], [x + w * .5, Y + 5 * z], [x - w * .5, Y + 5 * z], [x - w, Y + 2 * z]], (a, e) => pick(BILL, .75 - (e - Y) / 14 - (a - x) / 26, bay(a, e))); b.px(x - 2, Y - 1, BILL[0]); b.px(x + 2, Y - 1, BILL[0]);
  }
  // side on, and off about its business, with everything it was hiding
  parade(b) {
    const g = this.go, X = 84 + min(44, max(0, g - 1) * 22), Y = 244 - min(6, max(0, g - 1) * 3); if (g < 1) { this.nod = 2 * (1 - g); this.front(b, 84, 244); for (const k of this.kids) this.gosling(b, 84 + (k.i - 2.5) * 13 * ease(g), 240, k.s, 1, 0); return; }
    this.side(b, X, Y); for (const k of this.kids) { const trip = k.i === 5 ? span(g, 2.6, 2.8) * (1 - span(g, 3.5, 3.7)) : 0, late = k.i === 5 ? 15 * span(g, 2.6, 3.6) * (1 - span(g, 3.7, 5)) : 0, x = X - 38 - k.i * 13 + min(0, (g - 1.6 - k.i * .1)) * -10 - late; this.gosling(b, x, Y + 2 + hash(k.i, 5) * 4, k.s, 1, trip); }
  }
  side(b, x, y) {
    const t = this.t, go = 1 - span(this.go, 2.9, 3.2), w = sin(t * 9) * go, r = w * 1.4; for (const s of [0, 1]) { const f = sin(t * 9 + s * PI) * 6 * go; b.line(x - 3 + s * 7, y - 13, x - 2 + s * 5 + f, y, BILL[s], 3); b.poly([[x - 3 + s * 5 + f, y - 2], [x + 6 + s * 5 + f, y + 2], [x - 4 + s * 5 + f, y + 2]], BILL[1]); }
    b.poly([[x - 28, y - 30 + r], [x - 40, y - 38 + r], [x - 20, y - 22 + r]], FEATHER[2]); blob(b, x - 3, y - 26 + r, 27, 16, FEATHER, .6); blob(b, x - 8, y - 27 + r, 19, 10, FEATHER, .42); for (let i = 0; i < 5; i++) b.line(x - 22 + i * 5, y - 22 + r, x - 12 + i * 5, y - 19 + r, FEATHER[0]);
    const hx = x + 27 + w, hy = y - 74 + r; for (let q = 0; q <= 1; q += .02) { const X = x + 18 + (hx - x - 18) * q + 6 * sin(q * PI), Y = y - 32 + r + (hy - y + 32 - r) * q, v = 8 - 3 * q; for (let a = -v; a <= v; a++) b.px(X + a, Y, pick(FEATHER, .64 - a / v * .25, bay(round(X + a), round(Y)))); }
    blob(b, hx + 1, hy, 9, 8, FEATHER, .7); b.poly([[hx + 7, hy - 5], [hx + 20, hy + 1], [hx + 19, hy + 4], [hx + 7, hy + 5]], (a, e) => pick(BILL, .6 - (e - hy) / 12, bay(a, e))); b.disc(hx + 3, hy - 2, 1.8, INK); b.px(hx + 2, hy - 3, hex('#ffffff'));
  }
  gosling(b, x, y, s, d, trip) { const t = this.t, h = abs(sin(t * 11 + x * .2)) * (this.go > 1 && this.go < 5.2 ? 2 : .5), Y = y - h + trip * 5; if (!trip) for (const q of [-2, 2]) b.line(x + q * s, Y - 3 * s, x + q * s + 1, y, BILL[0]); blob(b, x, Y - 6 * s, 6.4 * s, 5.4 * s, DOWN, .62); const hx = x + d * (4 + trip * 5) * s, hy = Y - (13 - trip * 9) * s; blob(b, hx, hy, 4.4 * s, 4 * s, DOWN, .74); b.rect(hx + (d > 0 ? 3 * s : -6 * s), hy, 3 * s, 2, BILL[1]); b.rect(hx + d * 1.4 - .5, hy - 1.5, 1.6, 1.6, INK); }
}

// ── one tree: follow the root ───────────────────────────────────────
const STEMS = [[14, 172, .9], [36, 164, .7], [58, 176, 1.15], [80, 166, .75], [103, 175, 1.05], [124, 164, .7], [146, 175, 1.1], [168, 167, .8]];
export class Tree {
  cap = 'root'; note = null; done = false; t = 0; all = 0;
  constructor() { this.dim = new Buf(); this.lit = new Buf(); this.own = new Uint8Array(W * ROWS); this.on = STEMS.map(() => 0); this.roots(); this.land(); this.leaves = Array.from({ length: 46 }, (_, i) => ({ x: hash(i, 1) * W, y: TOP + hash(i, 2) * (170 - TOP), s: hash(i, 3), a: hash(i, 4) * 6 })); }
  roots() { // points a few pixels apart, each knowing its neighbours
    const P = this.p = [], line = (from, x1, y1, w0, w1, bend) => { const [x0, y0] = [P[from].x, P[from].y], n = max(2, round(far(x1 - x0, y1 - y0) / 4)); let last = from; for (let i = 1; i <= n; i++) { const q = i / n, id = P.length; P.push({ x: x0 + (x1 - x0) * q + sin(q * 7 + bend) * 3 * sin(q * PI), y: y0 + (y1 - y0) * q + (bend % 5 - 2) * 4 * sin(q * PI), w: w0 + (w1 - w0) * q, l: 0, n: [last] }); P[last].n.push(id); last = id; } return last; };
    P.push({ x: -4, y: 226, w: 3.4, l: 0, n: [] }); let j = 0; const stop = [[22, 218], [50, 230], [80, 220], [108, 232], [140, 221], [184, 230]], A = stop.map(([x, y], i) => j = line(j, x, y, 3.6, 3.6, i + 1));
    const B = [[A[1], 30, 262], [A[1], 74, 256], [A[2], 102, 262], [A[3], 128, 258], [A[4], 156, 264]].map(([f, x, y], i) => line(f, x, y, 2.6, 2, i + 2)); [[B[0], 6, 284], [B[0], 44, 292], [B[1], 84, 288], [B[2], 110, 300], [B[3], 138, 290], [B[4], 176, 286]].forEach(([f, x, y], i) => line(f, x, y, 1.6, .6, i + 1));
    this.foot = STEMS.map(([x, y, s], i) => line(A[[0, 0, 1, 2, 3, 3, 4, 4][i]], x, y + 2, 2.6, 3.4 * s, i + 4));
  }
  land() {
    const paint = (b, lit) => {
      b.sky(lit ? stops([[-90, '#3a4a7c'], [20, '#7a7098'], [100, '#e09a7a'], [170, '#ffd9a0']]) : stops([[-90, '#141c3c'], [20, '#2c3560'], [100, '#5c567c'], [170, '#8a7488']]));
      const M = lit ? ['#b87f78', '#96645f'] : ['#4c4a70', '#3a3a5c']; for (let k = 0; k < 2; k++) for (let x = 0; x < W; x++) { const h = 128 + k * 18 - 26 * noise(x / 44 + k * 5, 4 + k); for (let y = round(h); y < 190; y++) b.px(x, y, hex(M[k])); if (k) for (let y = round(h) - 5; y < h + 26; y++) if (hash(x, y) > .3 + abs(y - h - 6) / 60) b.px(x, y, pick(lit ? ramp(['#b8703a', '#e8a040', '#ffd870']) : ramp(['#4a4258', '#6a5a5c', '#8a7460']), hash(x >> 1, y >> 1), .5)); }
      STEMS.forEach(([x, y, s], i) => { const mark = (X, Y) => { X = round(X); Y = round(Y); if (X >= 0 && X < W && Y >= TOP && Y < H) this.own[at(X, Y)] = i + 1; };
        const L = lit ? ramp(['#8a4a1c', '#d08426', '#f6b93a', '#ffe37a']) : ramp(['#3a3040', '#5c4a48', '#86694c', '#a88a5a']), T = lit ? ramp(['#9a7a68', '#dcc4a4', '#fff4dc']) : ramp(['#4c4c68', '#7c7c94', '#a8a6b4']), top = y - 118 * s;
        for (let Y = top; Y < y + 3; Y++) { const w = (2.2 + 2 * (Y - top) / (y - top)) * s + (Y > y - 4 ? 1.6 : 0), X = x + 2.5 * sin(Y / 26 + i * 2); for (let a = -w; a <= w; a++) { const eye = hash(floor(Y / 6), i + 40) > .62 && Y % 6 < 2 && abs(a - (hash(floor(Y / 6), i) - .5) * w) < w * .7; b.px(X + a, Y, eye ? hex(lit ? '#4a342c' : '#262640') : pick(T, .68 - a / w * .4, bay(round(X + a), round(Y)))); mark(X + a, Y); } }
        for (let q = 0; q < 34 * s; q++) { const a = hash(q, i + 5) * 6.283, r = Math.sqrt(hash(q, i + 6)), cx = x + cos(a) * r * 19 * s, cy = top + 10 * s + sin(a) * r * 48 * s, R = (6 + 5 * hash(q, i + 7)) * s; for (let e = -R; e <= R; e++) for (let c = -R; c <= R; c++) if (c * c + e * e < R * R && hash(round(cx + c), round(cy + e) + i * 99) > .34) { b.px(cx + c, cy + e, pick(L, .6 - sin(a) * r * .3 - e / R * .28 - c / R * .15 + (hash(round(cx + c) >> 1, round(cy + e)) - .5) * .4, .5)); mark(cx + c, cy + e); } } });
      const S = lit ? ramp(['#1c1420', '#2e2028', '#4a3230', '#6c4a3a']) : ramp(['#120e1a', '#1e1824', '#30262e', '#46363a']);
      for (let x = 0; x < W; x++) { const h = 172 + 5 * sin(x / 31 + 1) + 3 * noise(x / 9, 2); for (let y = round(h); y < H; y++) { const d = y - h, n = noise(x / 11, y / 5) * .6 + noise(x / 3, y / 3) * .4; b.d[at(x, y)] = d < 5 ? pick(lit ? ramp(['#8a5a2c', '#c8923c', '#f0c45c']) : ramp(['#3c3640', '#58504c', '#746a58']), hash(x, y), .5) : pick(S, .82 - d / 190 + (n - .5) * .7, bay(x, y)); } }
      for (let i = 0; i < 26; i++) { const x = hash(i, 11) * W, y = 194 + hash(i, 12) * 124, r = 2 + hash(i, 13) * 5; blob(b, x, y, r * 1.4, r, lit ? ramp(['#4a3c40', '#7a6660', '#a8917c']) : ramp(['#2a2430', '#423a46', '#5c525c']), .5); }
    };
    paint(this.dim, false); this.own.fill(0); paint(this.lit, true);
  }
  album() { for (const q of this.p) q.l = 1; this.on.fill(1); this.all = 1; }
  step(dt, ptr, say) {
    this.t += dt; const P = this.p, h = ptr?.down && !this.done ? ptr : null;
    if (h) { for (const q of P) if (far(q.x - h.x, q.y - h.y) < 17) q.l = min(1, q.l + dt * 5); }
    if (h || this.all) for (const q of P) if (q.l < 1) { let m = 0; for (const j of q.n) m = max(m, P[j].l); if (m > .72) q.l = min(1, q.l + dt * (this.all ? 12 : h && h.y > 178 ? 3.4 : 1.6)); }
    this.foot.forEach((f, i) => { if (P[f].l >= 1) { if (!this.on[i]) say('stem' + (i + 1)); this.on[i] = min(1, this.on[i] + dt * 1.3); } });
    if (this.on.every(v => v > .3)) { if (!this.all) say('sky'); this.all = min(1, this.all + dt * .35); if (this.all === 1) this.done = true; }
    for (const l of this.leaves) { l.y += (9 + l.s * 12) * dt; l.x += (sin(this.t * 1.6 + l.a) * 12 - 5) * dt; if (l.y > 176) { l.y = TOP - 4 + hash(l.a, floor(this.t * 7)) * 60; l.x = hash(l.a, floor(this.t * 5)) * 200; } }
  }
  draw(b) {
    const t = this.t, A = this.dim.d, B = this.lit.d, O = this.own, on = this.on.map(ease), sky = ease(this.all) * .999; // the wood answers trunk by trunk, and the evening last
    for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const i = at(x, y), o = O[i]; let k = o ? on[o - 1] : sky; if (o && k > .9 && hash(x, y + floor(t * 5 + x * .1) * 7) > .93) { b.d[i] = hex('#fff2b0'); continue; } k = k > 0 && k < 1 ? floor(k * 6 + bay(x, y)) / 6 : k; b.d[i] = k <= 0 ? A[i] : k >= 1 ? B[i] : mix(A[i], B[i], k); }
    const R = ramp(['#4a3a44', '#6a5254', '#8c6e62']), G = ramp(['#c8842c', '#ffc84e', '#fff4c0']); for (const q of this.p) b.disc(q.x + 1, q.y + 1.5, q.w, hex('#100c16')); for (const q of this.p) { const o = this.p[q.n[0]]; if (o && q.w < 2.4) b.line(o.x, o.y, q.x, q.y, R[1], q.w > 1 ? 2 : 1); b.disc(q.x, q.y, q.w, R[1]); b.px(q.x - q.w * .4, q.y - q.w * .5, R[2]); }
    this.p.forEach((q, i) => { if (q.l > .05) { const s = .75 + .25 * sin(t * 4 - i * .22); if (i % 3 === 0) b.glow(q.x, q.y, 9 + q.w * 2, hex('#ffb84a'), .34 * q.l * s); const o = this.p[q.n[0]]; if (o && o.l > .4 && q.w < 2.4) b.line(o.x, o.y, q.x, q.y, mix(G[0], G[1], s), q.w > 1 ? 2 : 1); b.disc(q.x, q.y, q.w * q.l, mix(G[0], G[1], s)); b.px(q.x, q.y - q.w * .3, G[2]); } });
    for (const l of this.leaves) { const c = mix(hex('#a88a5a'), hex('#ffd85a'), max(sky, .2)); b.px(l.x, l.y, c); b.px(l.x + (sin(t * 5 + l.a) > 0 ? 1 : -1), l.y, c); if (l.s > .5) b.px(l.x, l.y + 1, c); }
  }
}

// ── the storm: hold the shutter open, then count ────────────────────
export class Storm {
  cap = 'shutter'; note = null; done = false; t = 0; open = 0; flash = 0; wait = 2; count = 0; plate = 0; bolt = null; roll = 0;
  constructor() { this.base = new Buf(); this.land(); this.rain = Array.from({ length: 60 }, (_, i) => [hash(i, 1), hash(i, 2), hash(i, 3)]); this.hold = { x: 90, y: 160 }; }
  land() {
    const b = this.base; b.sky(stops([[-90, '#0c1024'], [0, '#161a38'], [90, '#2a2c54'], [170, '#584a72'], [222, '#a0707c']])); const C = ramp(['#0e1024', '#1c1e3c', '#343258', '#5a4c76', '#8a6c8c']);
    for (let i = 0; i < 210; i++) { const u = hash(i, 1), v = i / 210, x = 92 + (u - .5) * (214 - v * 50), y = -44 + v * 146 + abs(u - .5) * 26 + hash(i, 2) * 12, r = 7 + 17 * hash(i, 3) ** 2; for (let e = -r; e <= r; e++) for (let a = -r; a <= r; a++) { const X = round(x + a), Y = round(y + e), n = noise(X / 6 + 9, Y / 5 + 60); if (a * a + e * e < r * r * (.55 + .6 * n)) b.px(X, Y, pick(C, .5 - e / r * .24 - a / r * .12 - v * .24 + (n - .5) * .3 + .3 * max(0, noise(X / 38, Y / 30) - .45), bay(X + 90, Y + 90))); } }
    for (let x = 0; x < W; x++) { const h = 100 + 9 * noise(x / 15, 8); for (let y = round(h); y < h + 13; y++) b.tint(x, y, hex('#0c0e20'), .5 * (1 - (y - h) / 13)); }
    for (let i = 0; i < 260; i++) { const x = 30 + hash(i, 4) * 80, y = 106 + hash(i, 5) * 104; b.line(x, y, x - 3, y + 11, mix(b.get(x, y), hex('#a898b8'), .22)); }
    for (let k = 0; k < 2; k++) for (let x = 0; x < W; x++) { const h = 216 + k * 7 - (9 - k * 4) * noise(x / 26 + k * 4, k + 6); for (let y = round(h); y < H; y++) b.d[at(x, y)] = hex(k ? '#1a1c30' : '#2c2a48'); if (k === 0 && hash(x, 3) > .6) b.rect(x, h - 4 - hash(x, 5) * 5, 2, 9, hex('#24233e')); }
    const F = ramp(['#141422', '#29242e', '#4a3a38', '#7c5e44']); for (let y = 228; y < H; y++) for (let x = 0; x < W; x++) { const f = (y - 228) / 92, row = sin((x - 90) / (3 + f * 13) + f * 2); b.d[at(x, y)] = pick(F, .62 - f * .34 + row * .16 + (noise(x / 3, y / 4) - .5) * .5, bay(x, y)); }
    for (let i = 0; i < 300; i++) { const y = 236 + hash(i, 7) ** .7 * 84, f = (y - 228) / 92, x = hash(i, 8) * W, h = 4 + f * 18; b.line(x, y, x + 2 * f, y - h, F[1 + floor(hash(i, 9) * 2.4)]); b.line(x + 2 * f, y - h, x + 3 * f, y - h - 2 - f * 3, F[3]); }
    const X = 124, Y = 232; b.rect(X, Y - 14, 24, 15, hex('#24202e')); b.poly([[X - 3, Y - 13], [X + 5, Y - 24], [X + 19, Y - 24], [X + 27, Y - 13]], hex('#16141f')); b.rect(X + 20, Y - 29, 3, 8, hex('#16141f')); b.rect(X + 5, Y - 10, 5, 5, hex('#ffc864')); b.rect(X + 15, Y - 10, 5, 5, hex('#ffc864')); b.glow(X + 11, Y - 7, 20, hex('#ffb450'), .4);
  }
  album() { this.bolt = { l: this.strike(80), age: 0 }; this.plate = 3; }
  strike(x) { // from the cloud to the ground, and every way it nearly went
    const L = [], go = (x, y, a, w, n) => { const seg = [[x, y]]; while (n-- > 0 && y < 222) { a += (Math.random() - .5) * 1.1 - a * .16; x += sin(a) * 5; y += 3.4 + Math.random() * 2.6; seg.push([x, y]); if (w > 1 && Math.random() > .82) go(x, y, a + (Math.random() > .5 ? 1.1 : -1.1), 1, 5 + floor(Math.random() * 11)); } L.push([seg, w]); return x; };
    go(clamp(x, 26, 150) + (Math.random() - .5) * 22, 104, (Math.random() - .5) * .6, 2, 60); return L;
  }
  step(dt, ptr, say) {
    this.t += dt; const p = ptr?.down && !this.plate; if (p) { this.hold.x += (ptr.x - this.hold.x) * min(1, dt * 8); this.hold.y += (clamp(ptr.y, 60, 210) - this.hold.y) * min(1, dt * 8); if (!this.was) say('mark'); } this.was = !!p;
    this.open = p ? this.open + dt : 0; this.flash = max(0, this.flash - dt * 1.5); if (this.bolt && !this.plate) { this.bolt.age += dt; if (this.bolt.age > .9) this.bolt = null; }
    if (!this.plate) { this.wait -= dt; if (this.wait <= 0 && (this.open > 1.3 || !p)) { const got = this.open > 1.3; this.bolt = { l: this.strike(got ? this.hold.x : 30 + Math.random() * 120), age: 0 }; this.flash = got ? 1 : .55; this.wait = 2.6 + Math.random() * 1.6; if (got) { this.plate = .001; say('click1'); } } }
    else { const n = floor(this.plate); this.plate += dt; const m = floor(this.plate); if (m !== n && m <= 6) { this.note = 'n' + m; say('tick'); } if (this.plate > 6.7 && !this.roll) { this.roll = .001; this.note = null; say('thunder'); } if (this.roll) { this.roll += dt; if (this.roll > 2.3) this.done = true; } }
  }
  draw(b) {
    const t = this.t, sh = this.roll ? sin(t * 34) * 1.6 * max(0, 1 - this.roll / 1.6) : 0; b.copy(this.base);
    for (let i = 0; i < 3; i++) { const v = max(0, sin(t * (.9 + i * .37) + i * 2.4) - .82) * 4; if (v > 0) b.glow([48, 104, 140][i], [20, 58, 4][i], 46, hex('#b0a0dc'), v * .5); } // far off, inside the cloud
    if (this.bolt) { const a = this.plate ? .82 + .18 * (1 - span(this.plate, 0, 1.4)) : 1 - this.bolt.age / .9, far0 = this.bolt.l.at(-1)[0].at(-1); b.glow(far0[0], 218, 62, hex('#d8ccff'), .5 * a); for (const [seg, w] of this.bolt.l) for (let i = 1; i < seg.length; i++) { const [x0, y0] = seg[i - 1], [x1, y1] = seg[i]; if (w > 1 && i % 3 === 0) b.glow(x1, y1, 15, hex('#a898f0'), .42 * a); } for (const [seg, w] of this.bolt.l) for (let i = 1; i < seg.length; i++) { const [x0, y0] = seg[i - 1], [x1, y1] = seg[i], n = 6; for (let q = 0; q < n; q++) { const X = x0 + (x1 - x0) * q / n, Y = y0 + (y1 - y0) * q / n; b.tint(X, Y, hex(w > 1 ? '#ffffff' : '#d4c8ff'), a); if (w > 1) b.tint(X + 1, Y, hex('#f0eaff'), a); } } }
    for (const [u, v, s] of this.rain) { const y = TOP + ((v + t * (.9 + s * .5)) % 1) * ROWS, x = (u * 210 - (y - TOP) * .16 + 210) % 210; for (let k = 0; k < 7; k++) b.tint(x - k * .16, y + k, hex('#c4bcdc'), .3 + s * .2); }
    if (this.flash > 0) { const f = ease(this.flash) * .34, c = hex('#cfc4f4'); for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const i = at(x, y); b.d[i] = mix(b.d[i], c, floor(f * 10 + bay(x, y)) / 10); } } // one soft lift, never a strobe
    const k = this.plate ? 1 : clamp(this.open * 2); if (k > 0) { const X = 90 + sh, Y = 146, w = 74, h = 100, c = this.plate ? hex('#fffaf0') : mix(hex('#8c86a8'), hex('#fffaf0'), .5 + .5 * sin(t * 3)); // the frame the camera sees
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.rect(X + sx * w - (sx > 0 ? 14 * k : 0), Y + sy * h, 14 * k, 2, c); b.rect(X + sx * w, Y + sy * h - (sy > 0 ? 14 * k : 0), 2, 14 * k, c); } if (!this.plate) { const r = 11; for (let q = 0; q < 40; q++) if (q / 40 < min(1, this.open / 1.3)) b.disc(this.hold.x + sin(q / 40 * 6.283) * (r + 7), this.hold.y - cos(q / 40 * 6.283) * (r + 7), 1, hex('#fffaf0')); } }
  }
}
