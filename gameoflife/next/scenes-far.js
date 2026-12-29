// Two things that take their time: five nights at a telescope in 1610, and a
// bottle that lands on another day's walk.
import { W, H, TOP, ROWS, at, Buf, hex, mix, mul, clamp, ease, span, bay, hash, noise, ramp, pick, stops, far } from './buf.js';
const { sin, cos, PI, abs, min, max, round, floor, sqrt, atan2 } = Math, TAU = PI * 2;

// ── four moons. Where they stood in the evening, Padua, January 1610, worked
// out from their orbits (distance from Jupiter in its own radii, west +). It
// agrees with the page: two so close on the 7th that he drew one, and the
// outermost off the edge on the 8th ─────────────────────────────────
const NIGHTS = [[7, [-5.9, -6, 14.2, -23.9]], [8, [5, 8.3, 12.7, -26.3]], [10, [1.2, -9.4, -10.2, -20.2]], [11, [1.2, 1, -15, -12.5]], [13, [5.1, -4.6, 3.7, 6.8]]];
const ORBIT = [[5.9, 1.769], [9.4, 3.551], [15, 7.155], [26.4, 16.69]], EX = 90, EY = 92, ER = 66, K = 2.3, DESK = 164;
const SEEN = NIGHTS.map(([, m]) => { const out = []; for (const x of m) if (abs(x) > 2 && abs(x) < 26 && !out.some(o => abs(o - x) < 1)) out.push(x); return out; });
const DIGIT = { 0: '111101101101111', 1: '010110010010111', 3: '111001011001111', 7: '111001010010010', 8: '111101111101111' }; // the nights, in his hand
export class Moons {
  cap = 'dots'; note = null; done = false; t = 0; n = 0; got = []; marks = []; turn = 0; wide = 0; tilt = 0; days = 0;
  constructor() { this.base = new Buf(); this.room(); this.fresh(); }
  fresh() { this.got = SEEN[this.n].map(() => 0); }
  room() {
    const b = this.base; b.sky(stops([[-90, '#060a1e'], [40, '#0e1636'], [140, '#24284e'], [170, '#3a3454']])); for (let i = 0; i < 150; i++) { const x = hash(i, 1) * W, y = TOP + hash(i, 2) * 240, v = hash(i, 3); b.px(x, y, hex(v > .9 ? '#fff4d8' : v > .5 ? '#8c94bc' : '#4a5078')); }
    for (let i = 0; i < 9; i++) { const x = i * 22 - 6, h = 8 + hash(i, 4) * 14; b.rect(x, DESK - h, 23, h + 4, hex('#12101e')); if (i % 3 === 1) { b.rect(x + 7, DESK - h - 13, 6, 14, hex('#12101e')); b.poly([[x + 6, DESK - h - 13], [x + 10, DESK - h - 22], [x + 14, DESK - h - 13]], hex('#12101e')); } else b.poly([[x - 1, DESK - h], [x + 11, DESK - h - 6], [x + 24, DESK - h]], hex('#181424')); if (hash(i, 6) > .5) b.rect(x + 14, DESK - h + 5, 2, 3, hex('#e8a04c')); }
    const G = ramp(['#1a0e0c', '#3c2018', '#6a3c24', '#a06838']); for (let y = DESK - 2; y < H; y++) for (let x = 0; x < W; x++) b.px(x, y, y < DESK ? G[3] : (y - DESK) % 37 === 30 ? G[0] : pick(G, .72 - far(x - 24, (y - 190) * .8) / 210 + (noise(x / 26 + floor((y - DESK) / 37) * 9, y / 1.7) - .5) * .4, bay(x, y)));
    // the page, foxed at the edges
    b.poly([[30, 172], [161, 170], [164, 262], [27, 264]], hex('#1a0e0c')); b.poly([[28, 169], [160, 167], [162, 258], [25, 260]], (x, y) => pick(ramp(['#b08a5c', '#dcbc88', '#f4e2b8', '#fff4d8']), .92 - far(x - 60, y - 200) / 190 - (noise(x / 9, y / 9) > .72 ? .16 : 0) - (min(x - 26, 161 - x, y - 168, 259 - y) < 3 ? .3 : 0), bay(x, y)));
    // brass
    const B = ramp(['#2a1810', '#6a4420', '#b07c34', '#ecc46c', '#fff0b8']); for (let y = EY - ER - 9; y <= EY + ER + 9; y++) for (let x = EX - ER - 9; x <= EX + ER + 9; x++) { const d = far(x - EX, y - EY); if (d > ER && d < ER + 8) { const v = (x - EX) / d * -.5 + (y - EY) / d * -.7, e = (d - ER) / 8; b.px(x, y, pick(B, .42 + (e < .5 ? -v : v) * .5 + (abs(e - .5) < .1 ? .2 : 0), bay(x, y))); } else if (d <= ER) b.px(x, y, pick(ramp(['#03050f', '#070c20', '#0e1734']), .9 - d / ER, bay(x, y))); }
    for (let i = 0; i < 26; i++) { const a = hash(i, 8) * TAU, r = 14 + sqrt(hash(i, 9)) * 50; if (abs(sin(a) * r) > 9) b.px(EX + cos(a) * r, EY + sin(a) * r, hex('#3c4670')); }
    b.rect(10, 214, 9, 26, hex('#f0e0c0')); b.rect(10, 214, 3, 26, hex('#c8ac84')); b.rect(17, 216, 2, 22, hex('#fff8e4')); b.disc(12, 219, 1.6, hex('#fff8e4')); for (let e = -4; e < 5; e++) for (let a = -11; a < 12; a++) if ((a / 11) ** 2 + (e / 4) ** 2 < 1) b.px(14 + a, 243 + e, B[e < -1 ? 3 : 2]);
  }
  // where a moon is on the eyepiece: sideways, and once the page is full, seen from above
  moon(i) { const [r, p] = ORBIT[i], x0 = NIGHTS[4][1][i] / r, a = PI / 2 - Math.acos(clamp(x0, -1, 1)) * (i % 2 ? 1 : -1) + this.days / p * TAU, s = this.wide; return [EX + sin(a) * r * K, EY - cos(a) * r * K * .52 * this.tilt * s, a, r]; }
  step(dt, ptr, say) {
    this.t += dt; const d = !!ptr?.down, tap = d && !this.was; this.was = d; for (const m of this.marks) m.t += dt;
    if (this.wide) { this.wide = min(1, this.wide + dt * .5); this.tilt = ease(this.wide); if (d && this.px !== undefined) this.push = (ptr.x - this.px) / max(dt, .008) * .02; this.px = d ? ptr.x : undefined; this.push = (this.push ?? 0) * Math.exp(-dt * (d ? 6 : 1)); const was = floor(this.days / 1.769); this.days += dt * (1.1 * this.tilt + clamp(this.push, -9, 9)); if (floor(this.days / 1.769) !== was) say('orbit'); this.end = (this.end || 0) + dt; if (this.end > 1.2 && !this.said) { this.said = 1; say('sky'); this.note = 'around'; } if (this.end > 5.1) this.note = null; if (this.end > 5.5) this.done = true; return; }
    if (this.turn) { const was = this.turn; this.turn += dt; if (was < .75 && this.turn >= .75) { if (this.n < 4) { this.n++; this.fresh(); if (this.n === 1) this.cap = 'moved'; } else { this.wide = .001; this.turn = 0; this.note = null; return; } } if (this.turn > 1.5) this.turn = 0; return; }
    if (d) { let k = -1, best = tap ? 36 : 9; SEEN[this.n].forEach((x, i) => { const e = far(EX + x * K - ptr.x, (EY - ptr.y) * (tap ? .5 : 1)); if (!this.got[i] && e < best) { best = e; k = i; } }); if (k >= 0 && (tap || this.t - (this.at || 0) > .16)) { this.at = this.t; this.got[k] = this.t; this.marks.push({ n: this.n, x: SEEN[this.n][k], t: 0 }); say('dot'); if (this.got.every(v => v)) { this.turn = .001; say('click'); } } }
  }
  aim() { const i = this.got.indexOf(0); return this.wide || this.turn || i < 0 ? null : [EX + SEEN[this.n][i] * K, EY]; }
  album() { this.wide = this.tilt = 1; this.days = 2; SEEN.forEach((q, n) => q.forEach(x => this.marks.push({ n, x, t: 9 }))); }
  draw(b) {
    const t = this.t; b.copy(this.base); const shut = this.turn ? 1 - abs(this.turn - .75) / .75 : 0, dim = ease(shut * 1.4), lit = v => 1 - dim * v;
    const dot = (x, y, r, a) => { if (a <= .03) return; b.glow(x, y, r * 4.4, hex('#bcd0ff'), a * .55); b.disc(x, y, r, mix(hex('#0a1028'), hex('#fffbe8'), a)); };
    const jup = () => { const R = 5.2 + 2.6 * this.tilt; b.glow(EX, EY, 26 + 8 * this.tilt, hex('#ffd89a'), .75 * lit(1)); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R) b.px(EX + x, EY + y, mix(hex('#0a1028'), pick(ramp(['#a8703c', '#d8a868', '#f8dca8', '#fff8e4']), .74 - x / R * .22 + (abs(y - R * .3) < R * .16 || abs(y + R * .35) < R * .14 ? -.35 : 0), bay(round(x + 20), round(y + 20))), lit(1))); };
    if (this.wide) { for (let i = 0; i < 4; i++) { const r = ORBIT[i][0] * K, [, , a] = this.moon(i); for (let q = 0; q < 240; q++) { const v = a - q / 240 * TAU, x = EX + sin(v) * r, y = EY - cos(v) * r * .52 * this.tilt; if (far(x - EX, y - EY) < ER) b.tint(x, y, hex(['#ffc060', '#9ad0ff', '#c8b0ff', '#8ae0c0'][i]), this.tilt * (.85 * (1 - q / 240) ** 1.4 + .16)); } }
      const M = [0, 1, 2, 3].map(i => this.moon(i)); for (const f of [0, 1]) { if (f) jup(); M.forEach(([x, y]) => { if ((y > EY) === !!f && far(x - EX, y - EY) < ER) dot(x, y, 1.7 + .5 * this.tilt, 1); }); } }
    else { jup(); SEEN[this.n].forEach((x, i) => { const X = EX + x * K, tw = .8 + .2 * sin(t * 3 + i * 2); dot(X, EY, 2, tw * lit(1)); if (this.got[i]) { const k = clamp((t - this.got[i]) * 3); b.ring(X, EY, 9 - 4 * k, mix(hex('#ffd98a'), hex('#0a1028'), dim)); } else if (!this.turn && t % 2.4 < 1.2 && this.t - (this.at || 0) > 1.6) for (let q = 0; q < 24; q++) if (q % 3) b.tint(X + cos(q / 24 * TAU + t) * (6 + 5 * (t % 2.4)), EY + sin(q / 24 * TAU + t) * (6 + 5 * (t % 2.4)), hex('#ffd98a'), .7 * (1 - (t % 2.4) / 1.2)); }); }
    if (dim) for (let y = EY - ER; y <= EY + ER; y++) for (let x = EX - ER; x <= EX + ER; x++) { const d = far(x - EX, y - EY); if (d < ER) { const n = noise(x / 15 - t * 1.4, y / 10); if (n * .6 + dim * .75 > .72 + bay(x, y) * .12) b.tint(x, y, hex('#343c62'), .85); } }
    // the page: a night to a row, a disc for Jupiter, a star for each he saw
    const I = hex('#4a2c1c'), F = hex('#a8865c'), k2 = 1.86; for (let n = 0; n <= (this.wide ? 4 : this.n); n++) { const y = 180 + n * 17; String(NIGHTS[n][0]).split('').forEach((c, j, a) => [...DIGIT[c]].forEach((q, i) => { if (q === '1') b.rect(38 - a.length * 4 + j * 8 + i % 3 * 2, y - 5 + floor(i / 3) * 2, 2, 2, I); })); for (let x = 50; x < 156; x += 3) b.px(x, y + 5, F); b.ring(103, y, 3.4, I); b.ring(103, y, 2.8, I); }
    for (const m of this.marks) { const y = 180 + m.n * 17, x = 103 + m.x * k2, k = clamp(m.t * 5), r = 1 + 2 * k; for (let q = 0; q < 3; q++) { const a = q * PI / 3 + .3; b.line(x - cos(a) * r, y - sin(a) * r, x + cos(a) * r, y + sin(a) * r, I); } if (k < 1) b.ring(x, y, 7 * (1 - k) + 2, I); }
    const fl = .85 + .1 * sin(t * 9) + .05 * sin(t * 23); b.glow(14, 208, 44, hex('#ffb050'), .4 * fl); for (let y = 0; y < 13; y++) { const w = 2.6 * sin((y / 13) ** .7 * PI) + .3, x = 14.5 + sin(t * 5 + y * .3) * (1 - y / 13) * 1.4; b.rect(x - w, 200 + y, w * 2, 1, hex(y > 8 ? '#5a80d0' : '#ffc860')); if (y > 3 && y < 9) b.rect(x - w * .4, 200 + y, max(1, w * .8), 1, hex('#fffbe0')); } b.rect(14, 211, 1, 3, hex('#2a1810'));
  }
}

// ── the letter: a mark, a cork, a throw. It keeps your mark, and the sea
// takes its time: it can only come in on another day ─────────────────
const PX = 34, PY = 70, PW = 112, PH = 118, HALF = 6 * 3600e3;
export class Letter {
  cap = 'letter'; note = null; done = false; t = 0; ink = []; stage = 'draw'; k = 0; quiet = 0; len = 0; was = false;
  constructor(mem) { this.base = new Buf(); this.shore(); const old = Array.isArray(mem?.m) ? mem.m.filter(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)) : []; if (old.length > 1) { if (mem.album) { this.ink = old; this.show = 1; } else if (Date.now() - mem.ts > HALF || mem.ts > Date.now()) { this.old = old; this.stage = 'come'; this.cap = 'came'; } else this.out = 1; } }
  keep() { return { m: this.ink.map(p => p.map(v => round(v))), ts: Date.now() }; }
  shore() {
    const b = this.base; b.sky(stops([[-90, '#31507e'], [0, '#6d86a8'], [60, '#c8b8b0'], [98, '#f6d8a8']]), TOP, 100); for (let i = 0; i < 5; i++) { const y0 = [-70, -34, -14, 38, 62][i], h = [9, 5, 13, 6, 9][i]; for (let x = 0; x < W; x++) { const v = noise(x / (22 + i * 9) + i * 7.37, i * 3.6) - .44; for (let y = -h * v * 2; y < h * v; y++) if (v > 0 && bay(x, round(y0 + y)) < .8) b.px(x, y0 + y, hex(y < 0 ? '#f8e4c8' : '#a89cae')); } }
    const G = ramp(['#8a6a4c', '#bc9468', '#e2c08c', '#f8e0b0']); for (let y = 150; y < H; y++) for (let x = 0; x < W; x++) b.px(x, y, pick(G, .84 - (y - 150) / 420 + (noise(x / 22, y / 5) - .5) * .5 + (hash(x, y) > .985 ? .3 : 0), bay(x, y)));
    for (let i = 0; i < 26; i++) { const x = hash(i, 11) * W, y = 214 + hash(i, 12) * 100, r = 1 + hash(i, 13) * 2.6; b.disc(x + 1, y + 1, r, G[0]); b.disc(x, y, r, hex(['#e8dcd0', '#9c8c88', '#d89c80'][i % 3])); b.px(x - r * .4, y - r * .4, hex('#fff8ec')); }
    for (let i = 0; i < 34; i++) { const l = i % 2, x = l ? W + 6 - hash(i, 14) * 26 : hash(i, 14) * 26 - 6, h = 44 + hash(i, 15) * 50, a = (hash(i, 16) - .5) * 26 + (l ? -12 : 12); for (let q = 0; q < 1; q += .012) b.disc(x + a * q * q, H - q * h, 1.1 * (1 - q) + .3, hex(hash(i, 17) > .5 ? '#7a8a50' : '#a8a860')); }
  }
  step(dt, ptr, say) {
    this.t += dt; this.k += dt; const d = !!ptr?.down, press = d && !this.was, lift = !d && this.was; this.was = d; const go = s => { this.stage = s; this.k = 0; }, s = this.stage;
    if (s === 'come') { if (press && this.k > 1.2) { go('open'); say('cork'); this.cap = 'yours'; } }
    else if (s === 'open') { if (this.k > 1.2 && !this.rung) { this.rung = 1; say('sky'); } if (this.k > 3 && press || this.k > 6.5) { go('draw'); this.cap = 'answer'; say('paper'); } }
    else if (s === 'draw') {
      if (d) { const x = clamp(ptr.x, PX + 6, PX + PW - 6) - PX, y = clamp(ptr.y, PY + 6, PY + PH - 6) - PY, l = this.ink[this.ink.length - 1], e = l ? far(x - l[0], y - l[1]) : 9; if ((press ? ptr.x > PX - 14 && ptr.x < PX + PW + 14 && ptr.y > PY - 14 && ptr.y < PY + PH + 14 : this.on) && this.ink.length < 420) { if (press) this.on = 1; if (press || e > 1.6) { if (!press) { this.len += e; if (floor(this.len / 16) !== floor((this.len - e) / 16)) say('scratch'); } this.ink.push([x, y, press ? 1 : 0]); this.k = 0; } } this.quiet = 0; } else { this.on = 0; this.quiet += dt; }
      if (this.len > 24 && this.quiet > 1.5 || this.ink.length >= 420) { go('roll'); this.note = null; say('paper'); } }
    else if (s === 'roll') { if (this.k > 1.5 && !this.corked) { this.corked = 1; say('cork'); } if (this.k > 2) { go('throw'); this.cap = 'throw'; } }
    else if (s === 'throw') { if (press) this.y0 = [ptr.x, ptr.y]; if (d && this.y0 && this.y0[1] - ptr.y > 26) { this.vx = clamp((ptr.x - this.y0[0]) * .5, -34, 34); go('fly'); say('gust'); } if (lift) this.y0 = null; }
    else if (s === 'fly') { if (this.k > 1.25) { go('sea'); say('splash'); this.fx = clamp(90 + this.vx, 40, 140); } }
    else if (s === 'sea') { if (this.k > 4.2) this.done = true; }
  }
  album() { this.stage = 'draw'; }
  sea(b) {
    const t = this.t, D = ramp(['#1c3e58', '#2f6a7c', '#5a9c9c', '#a8ccb4', '#fff0c8']); for (let y = 98; y < 196; y++) { const f = (y - 98) / 98; for (let x = 0; x < W; x++) { const e = 172 + 7 * sin(t * .55) + 5 * sin(x / 27 + t * .3) + 3 * noise(x / 9, 4); if (y > e) { if (y < e + 13 + 8 * cos(t * .55)) b.tint(x, y, hex('#7a6654'), .45); continue; } const n = noise(x / (5 + f * 22), y / (.9 + f * 5) - t * .7) , sun = max(0, 1 - abs(x - 128 + (n - .5) * 20) / (10 + f * 22)); b.px(x, y, y > e - 2.5 - 2 * n ? hex('#fffaf0') : pick(D, .24 + f * .26 + (n - .5) * .8 + sun * .5 * (1 - f * .6), bay(x, y))); if (f > .4 && (y + t * 6) % 26 < 1.4 && n > .45) b.px(x, y, hex('#f4f8ec')); } } b.disc(128, 84, 8, hex('#fff6d0')); b.glow(128, 84, 46, hex('#ffe8a8'), .55);
  }
  // green glass; `a` is how it leans, `s` how large, `n` how much letter is inside
  bottle(b, x, y, a, s, n, cork = 1, cut = 999) { const c = cos(a), q = sin(a), G = ramp(['#1c4a40', '#3c8468', '#7cc09c', '#d8f8dc']); for (let v = -24 * s; v <= 24 * s; v += .5) { const h = v / s, w = (h < -13 ? 3.4 : h < -6 ? 3.4 + (h + 13) * .9 : 9.8 - max(0, h - 21) * 1.3) * s; for (let u = -w; u <= w; u += .5) { const X = x + u * c - v * q, Y = y + u * q + v * c; if (Y > cut) continue; const e = u / w, roll = n && h > -8 && h < -8 + 27 * n && abs(u) < 5.4 * s; b.px(X, Y, roll ? mix(hex(abs(u) > 4.2 * s ? '#c8a878' : '#f8ecc8'), G[2], .3) : mix(b.get(X, Y), pick(G, .5 - e * .3 + (abs(e) > .78 ? -.25 : 0) + (abs(e + .5) < .12 ? .8 : 0), .5), .62)); } } if (cork) for (let v = -29 * s; v < -21 * s; v += .5) for (let u = -3 * s; u <= 3 * s; u += .5) { const X = x + u * c - v * q, Y = y + u * q + v * c; if (Y < cut) b.px(X, Y, hex(u < 0 ? '#e0b078' : '#a87848')); } }
  sheet(b, ink, k, old, x0 = PX, y0 = PY) { // k: 1 flat, 0 rolled up
    const h = PH * k, Y0 = y0 + (PH - h) * .5, P = old ? ['#a8865c', '#d0b080', '#e8d0a0', '#f4e4c0'] : ['#c0a47c', '#ecd8ac', '#fff4d4', '#fffcec']; b.rect(x0 + 3, Y0 + 4, PW, h, hex('#8a6a4c')); for (let y = 0; y < h; y++) for (let x = 0; x < PW; x++) { const e = min(x, PW - 1 - x, y, h - 1 - y), tear = 1.6 * hash(x >> 1, y >> 1); if (e < tear) continue; b.px(x0 + x, Y0 + y, pick(ramp(P), .86 - (x + y) / 700 - (old && noise(x / 8, y / 8) > .66 ? .2 : 0) - (abs(y - h / 3) < 1 || abs(y - h * 2 / 3) < 1 ? .14 : 0) - (e < 3 ? .2 : 0), bay(x, y))); }
    const I = hex(old ? '#8a6248' : '#22305c'); let l = null; for (const [x, y, up] of ink) { if (y > PH * .5 - h * .5 && y < PH * .5 + h * .5) { const Y = y0 + y; if (l && !up) { b.line(l[0], l[1], x0 + x, Y, I, 2.2); } else b.disc(x0 + x, Y, 1.1, I); l = [x0 + x, Y]; } else l = null; }
    if (k < .97) for (const Y of [Y0, Y0 + h]) for (let e = -5; e < 6; e++) b.rect(x0 - 2, Y + e, PW + 4, 1, hex(['#fff8e0', '#f4e4bc', '#d8bc8c', '#b0906a'][clamp(floor((e + 5) / 2.8), 0, 3)]));
  }
  draw(b) {
    b.copy(this.base); this.sea(b); const t = this.t, k = this.k, s = this.stage; if (this.out && s === 'draw') this.bottle(b, 40 + 4 * sin(t * .2), 112 + sin(t), .7, .16, 1, 1, 114);
    if (s === 'come') { const q = ease(k / 1.8), y = 172 + q * 46, a = 1.2 + (1 - q) * 1.6 + .06 * sin(t * 1.3) * (1 - q); for (let u = -24; u < 25; u++) for (let v = 0; v < 4; v++) b.tint(90 + u, y + 10 + v, hex('#5a4434'), .4); this.bottle(b, 90 - (1 - q) * 30, y, a, 1.1, 1); if (k > 1.8 && k % 2 < 1) b.ring(90, y, 26 + 12 * (k % 2), hex('#fff6d0')); }
    if (s === 'open') { this.bottle(b, 90, 224, 1.2, 1.1, 0, 0); const q = ease(span(k, .1, 1.3)); this.sheet(b, this.old, .1 + q * .9, 1, PX, 224 - 60 + (PY - 164) * q); }
    if (s === 'draw') { const q = this.show ? 1 : ease(this.k < 1 && !this.ink.length ? min(1, .15 + this.t * 1.4) : 1); this.sheet(b, this.ink, q, 0); if (!this.ink.length && !this.show) { const a = t * 1.5, X = PX + 56 + 24 * cos(a), Y = PY + 58 + 24 * sin(a); for (let i = 0; i < 26; i++) b.tint(PX + 56 + 24 * cos(a - i * .07), PY + 58 + 24 * sin(a - i * .07), hex('#22305c'), .5 * (1 - i / 26)); b.line(X, Y, X + 11, Y - 22, hex('#5a4a50'), 1.6); b.poly([[X + 5, Y - 9], [X + 9, Y - 34], [X + 20, Y - 42], [X + 15, Y - 20]], (x, y) => hex((x + y) % 5 ? '#f8f4ec' : '#c8c4cc')); } else if (this.on) { const [x, y] = this.ink[this.ink.length - 1], X = PX + x, Y = PY + y; b.line(X, Y, X + 11, Y - 22, hex('#5a4a50'), 1.6); b.poly([[X + 5, Y - 9], [X + 9, Y - 34], [X + 20, Y - 42], [X + 15, Y - 20]], (x, y) => hex((x + y) % 5 ? '#f8f4ec' : '#c8c4cc')); } }
    if (s === 'roll') { const q = ease(k / .8), w = ease(span(k, .8, 1.5)); this.bottle(b, 90, 206, 0, 1.5, w > .9 ? 1 : 0, k > 1.5); if (w < .9) { if (q < 1) this.sheet(b, this.ink, 1 - q * .92, 0); else { const y = PY + PH / 2 + (150 - PY - PH / 2) * w, l = 24 + (PW / 2 - 24) * (1 - w), a = w * PI / 2; for (let u = -l; u <= l; u += .5) for (let v = -5; v <= 5; v += .5) b.px(90 + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), hex(v < -2 ? '#fff8e0' : v < 2 ? '#f0dcb0' : '#b8986c')); } } }
    if (s === 'throw') { const l = this.was && this.y0 ? 1 : 0, y = 214 + 2 * sin(t * 2); for (let u = -20; u < 21; u++) b.tint(90 + u, 252, hex('#5a4434'), .5); this.bottle(b, 90, y - l * 4, l * -.12, 1.5, 1); if (!l) for (let i = 0; i < 3; i++) { const q = (t * .7 + i / 3) % 1, Y = 164 - q * 42; for (let u = 0; u < 7; u++) { b.tint(90 - u, Y + u * .8, hex('#fffaf0'), sin(q * PI)); b.tint(90 + u, Y + u * .8, hex('#fffaf0'), sin(q * PI)); } } }
    if (s === 'fly') { const q = k / 1.25, x = 90 + this.vx * q, y = 214 - q * 92 - sin(q * PI) * 92; this.bottle(b, x, y, q * 11, 1.5 - q * 1.05, 1); }
    if (s === 'sea') { const q = span(k, 0, 5), x = this.fx + q * 7 * (this.fx > 90 ? 1 : -1), y = 122 - q * 13 + sin(t * 1.7) * (1.6 - q), z = .45 - q * .24; if (k < .8) for (let i = 0; i < 34; i++) { const a = -PI * hash(i, 41), v = 20 + 46 * hash(i, 42); b.disc(this.fx + cos(a) * v * k, 122 + sin(a) * v * k * 1.7 + 90 * k * k, 1.3 * (1 - k), hex('#ffffff')); } for (let j = 0; j < 2; j++) { const r = (k * 9 + j * 9) % 26; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; b.tint(x + cos(a) * r, y + 3 + sin(a) * r * .24, hex('#f4fff4'), .7 * (1 - r / 26)); } } this.bottle(b, x, y, .5 + .22 * sin(t * 1.4), z, 1, 1, y + 6 * z * 2.2); }
  }
}
