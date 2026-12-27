// Three more places, all from the north: a mist to leave alone, a forest to
// stop picking in, and ice to drill and read. Same contract as scenes.js, plus
//   note   a line the place wants read (a key into WORDS), or null
import { W, H, TOP, ROWS, at, Buf, hex, mix, mul, clamp, ease, span, bay, hash, noise, ramp, pick, stops, blend, far } from './buf.js';
const { sqrt, sin, cos, PI, hypot, abs, min, max, round, floor } = Math;
const INK = hex('#1b1620');

// ── the mist: touch it and it closes, leave it and it lifts ─────────
const MILK = stops([[0, '#8fa3b8'], [80, '#b4bcc6'], [150, '#e6cfc4'], [200, '#f3dcc0']]);
export class Mist {
  cap = 'mist'; note = null; done = false; t = 0; clear = 0; moose = 0; drink = 0;
  constructor() { this.base = new Buf(); this.land(); }
  land() {
    const b = this.base; b.sky(MILK); b.glow(118, 176, 70, hex('#fff0cc'), .8); b.disc(118, 172, 11, hex('#fffbe8'));
    for (let k = 0; k < 4; k++) { // spruce shores, each one nearer and darker
      const c = ['#a9b0b8', '#8a9aa2', '#647d83', '#3f5a5e'].map(hex)[k], base = 194 + k * 5;
      for (let i = 0; i < 46 - k * 6; i++) { const x = hash(i, k + 3) * 200 - 10, h = 10 + k * 6 + hash(i, k + 9) * (10 + k * 7); if (k === 3 && x > 74 && x < 150) continue;
        for (let y = 0; y < h; y++) { const w = y / h * (2.4 + k * .9) * (y % 4 < 2 ? 1 : .6) + .3; for (let d = -w; d <= w; d++) b.px(x + d, base - h + y, d < 0 ? mix(c, hex('#ffe9d0'), .16) : c); } }
      b.rect(0, base, W, 6, c); }
    for (let y = 214; y < H; y++) for (let x = 0; x < W; x++) { // the lake holds all of it upside down
      const my = 214 - (y - 214) * .82, wob = round((noise(x / 9, y / 2.2) - .5) * (y - 214) * .09), s = b.d[at(clamp(x + wob, 0, W - 1), max(TOP, round(my)))]; b.d[at(x, y)] = mix(mul(s, .9), hex('#38566a'), Math.floor(clamp((y - 214) / 150) * 6 + bay(x, y)) / 8); }
    const R = ramp(['#1c2228', '#31383c', '#525652', '#7b7a6c', '#a8a28a']); // the rock, and the pine that has it
    for (let x = 0; x < 92; x++) { const h = 262 + (x / 92) ** 3 * 48 + 5 * noise(x / 9, 5) - 4 * sin(x / 20); for (let y = round(h); y < H; y++) b.d[at(x, y)] = pick(R, .95 - (y - h) / 40 + (noise(x / 6, y / 3) - .5) * .55, bay(x, y)); if (hash(x, 4) > .3) { b.px(x, h, hex('#6f7f4a')); b.px(x, h - 1, hex('#8d9a55')); } }
    const B = ramp(['#2c1f22', '#54372f', '#8a5638', '#bd7c4b']), tr = [[34, 268], [40, 236], [24, 200], [38, 160], [30, 120], [44, 86]];
    const limb = (p, w0, w1) => { for (let i = 0; i < p.length - 1; i++) for (let q = 0; q < 1; q += .02) { const k = (i + q) / (p.length - 1), e = ease(q), x = p[i][0] + (p[i + 1][0] - p[i][0]) * e, y = p[i][1] + (p[i + 1][1] - p[i][1]) * q, w = w0 + (w1 - w0) * k; for (let d = -w; d <= w; d += .6) b.px(x + d, y, pick(B, .3 + d / w * .45 + (noise(x + d, y / 4) - .5) * .6 + k * .3, bay(round(x + d), round(y)))); } };
    limb(tr, 6.5, 2); limb([[27, 196], [52, 178], [70, 176]], 2.6, 1); limb([[34, 158], [12, 142], [-4, 146]], 2.4, 1); limb([[32, 128], [58, 112], [76, 116]], 2.2, .8);
    const N = ramp(['#182a2b', '#23413b', '#38604a', '#5f8357', '#9aa965']);
    for (const [X, Y, r] of [[44, 78, 25], [18, 96, 18], [70, 108, 19], [84, 116, 10], [4, 138, 17], [68, 170, 15], [32, 66, 14]]) for (let i = 0; i < r * 3; i++) { const a = hash(i, X) * 6.283, q = Math.sqrt(hash(i, Y)) * r, x = X + cos(a) * q, y = Y + sin(a) * q * .42, l = .55 - sin(a) * q / r * .3 + cos(a) * q / r * .18; for (let k = -4; k <= 4; k++) b.px(x + k, y - (4 - abs(k)) * .4 + hash(i, k + 9), pick(N, l + .1, hash(i, k))); }
  }
  step(dt, ptr, say) {
    this.t += dt; const was = this.clear;
    this.clear = ptr?.down ? max(0, this.clear - dt * .5) : min(1, this.clear + dt * (this.moose >= 1 ? .3 : .105));
    if (ptr?.down && !this.hushed) { this.hushed = true; say('hush'); } if (!ptr?.down) this.hushed = false;
    for (const k of [.25, .5, .75]) if (was < k && this.clear >= k) say('clear' + k * 4);
    if (this.clear > .62) { if (!this.moose) say('moose'); this.moose = min(1, this.moose + dt * .3); } else this.moose = max(0, this.moose - dt * .6);
    if (this.clear === 1 && this.moose === 1 && !this.done) { this.drink = min(1, this.drink + dt * .7); if (this.drink === 1) { this.done = true; say('still'); } }
    if (this.done) this.drink = 1;
  }
  draw(b) {
    b.copy(this.base); const t = this.t, c = ease(this.clear);
    for (let i = 0; i < 40; i++) { const y = 220 + i * 2.6, x = (hash(i, 2) * 240 + t * (2 + i * .12)) % 240 - 30; for (let k = 0; k < 6 + i * .5; k++) b.tint(x + k, y, hex('#fff4e2'), .35); }
    this.elk(b, 176 - 34 * ease(this.moose), 222, ease(this.drink));
    // the mist itself, in sheets that drift at different speeds
    const F = [hex('#c3c8d0'), hex('#dcd9d8'), hex('#f1e6dc')];
    for (let y = TOP; y < H; y++) { const band = 1 - clamp(abs(y - 205) / 230) * .5; for (let x = 0; x < W; x++) { const n = noise(x / 46 + t * .1, y / 17 + 20) * .55 + noise(x / 17 - t * .16, y / 8) * .3 + noise(x / 6 + t * .2, y / 4 + 70) * .15, m = (n + .62) * band - c * 1.12; if (m > .3) { const i = at(x, y), a = min(.94, floor(clamp((m - .3) * 2.6) * 6 + bay(x, y)) / 6); if (a > 0) b.d[i] = mix(b.d[i], pick(F, n * 1.1, bay(x, y)), a); } } }
  }
  elk(b, x, y, k) {
    if (this.moose <= 0) return; const C = hex('#2b2226'), D = hex('#46363a'), L = hex('#d9a888'), walk = this.moose < 1 ? sin(this.t * 5) * 3 : 0, S = 1.25, P = a => a.map(([X, Y]) => [x + X * S, y + Y * S]);
    for (const [lx, w] of [[-9, walk], [-5, -walk], [13, -walk], [17, walk]]) { b.line(x + lx * S, y - 16 * S, x + (lx + w * .5) * S, y - 8 * S, D, 2.4); b.line(x + (lx + w * .5) * S, y - 8 * S, x + lx * S + w, y, L === 0 ? C : hex('#8d7c78'), 1.6); }
    b.poly(P([[-13, -27], [-9, -33], [-2, -31], [12, -29], [20, -26], [20, -18], [12, -14], [-3, -13], [-11, -16]]), C);
    const hx = -20 - 3 * k, hy = -31 + 29 * k; b.poly(P([[-12, -32], [-2, -34], [-5, -15], [hx + 5, hy + 4], [hx + 2, hy - 4]]), C); b.poly(P([[-12, -31], [-6, -36], [1, -34], [6, -29], [-4, -26]]), C);
    b.poly(P([[hx + 4, hy - 4], [hx + 4, hy + 2], [hx - 7, hy + 5 + k], [hx - 10, hy + 3 + k], [hx - 9, hy], [hx - 3, hy - 4]]), D);
    for (const s of [0, 3]) { const ax = hx + 3 + s, ay = hy - 4; b.poly(P([[ax, ay], [ax - 5, ay - 5], [ax - 7, ay - 10], [ax - 3, ay - 8], [ax - 1, ay - 12], [ax + 2, ay - 8], [ax + 6, ay - 11], [ax + 5, ay - 5]]), s ? hex('#5d4a40') : hex('#8a6d58')); }
    for (let i = 0; i < 26; i++) b.px(x + (-12 + i) * S, y - (i < 8 ? 31 - abs(i - 5) * .6 : 30 - (i - 8) * .2) * S, L);
    if (k > .8) for (let r = 0; r < 3; r++) { const q = (this.t * 9 + r * 7) % 21; for (let a = 0; a < 26; a++) b.tint(x + (hx - 7) * S + cos(a / 26 * 6.283) * q, y + 6 + sin(a / 26 * 6.283) * q * .22, hex('#fff6e6'), .8 - q / 26); }
    for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) if (hash(i, j + floor(this.t * 3)) > .45) b.tint(x - 12 + i, y + 2 + j, C, .4 * (1 - j / 14));
  }
}

// ── blueberries: take some, and leave some ──────────────────────────
const BERRIES = [[36, 226], [52, 222], [74, 243], [98, 226], [120, 240], [146, 228], [64, 264], [98, 262], [130, 262], [160, 254]];
export class Berry {
  cap = 'berry'; wait = 0; note = null; done = false; t = 0; idle = 0; got = 0; bird = 0; gone = [];
  // what you left last time was carried off and sown; what you took was not
  constructor(mem) { this.base = new Buf(); this.front = new Buf(); this.land(); const B = !mem ? BERRIES : mem.left ? [...BERRIES, [70, 246], [118, 292]] : BERRIES.slice(0, 5); this.b = B.map(([x, y]) => ({ x, y, on: true })); this.cup = []; }
  keep() { return { left: this.b.filter(q => q.on).length }; }
  land() {
    const b = this.base; b.sky(stops([[0, '#5c8a6a'], [70, '#8fb274'], [150, '#dcd992'], [205, '#fbeeb8']]));
    for (let k = 0; k < 4; k++) { const c = [hex('#b9c88a'), hex('#87a56f'), hex('#4f7a5a'), hex('#2b4a42')][k], hi = [hex('#e6e2a4'), hex('#c3c583'), hex('#a5804f'), hex('#b0613a')][k];
      for (let i = 0; i < 13 - k * 2; i++) { const x = (i + .2 + hash(i, k + 1) * .7) * W / (12.4 - k * 2), w = 1.2 + k * 1.5 + hash(i, k + 6) * k; if (k === 3 && x > 48 && x < 140) continue; for (let y = TOP; y < 212 + k * 7; y++) for (let d = -w; d <= w; d++) { const u = d / w; b.px(x + d + sin(y / 40 + i) * k * .6, y, pick([c, mix(c, hi, .5), hi], .42 + u * .5 + (noise((x + d) / 2, y / 7) - .5) * .7 - (y < 70 ? .1 : 0), bay(round(x + d), y))); }
        for (let j = 0; j < 7 + k * 2; j++) { const y = TOP + 6 + hash(i * 9 + j, k) * (120 - TOP + k * 8), s = hash(j, i) > .5 ? 1 : -1, l = 7 + k * 5 + hash(i, j) * 9; for (let q = 0; q < l; q++) for (let e = 0; e < 2 + k * .8 * (1 - q / l) * 2; e++) if (hash(q + i * 7, j * 5 + e) > .25) b.px(x + s * (w + q), y + q * .28 + e, pick([mul(c, .8), c, mix(c, hex('#e9e79a'), .4)], .6 - e * .2 + s * .15, hash(q, e))); } }
      for (let x = 0; x < W; x++) { const h = 206 + k * 7 - 4 * noise(x / 16 + k * 5, k); for (let y = round(h); y < H; y++) b.d[at(x, y)] = pick([mul(c, .75), c, mix(c, hex('#f0e79a'), .35)], .7 - (y - h) / 30 + (noise(x / 5, y / 2) - .5) * .7, bay(x, y)); } }
    for (let y = TOP; y < 224; y++) for (let x = 0; x < W; x++) { const s = noise((x - y * .42) / 15 + 8, 3) * .7 + noise((x - y * .4) / 6, 6) * .3; if (s > .55) b.tint(x, y, hex('#fffbd2'), floor((s - .5) * 6 + bay(x, y)) * .16); }
    // the bushes stand over it all, leaf by leaf
    const f = this.front, G = ramp(['#12302c', '#1f4a3a', '#33694a', '#5a9155', '#9dbd66']);
    for (let i = 0; i < 1500; i++) { const q = i / 1500, x = hash(i, 31) * 192 - 6, y = 216 + q * 108 + hash(i, 32) * 9 - 8 * noise(x / 17, 8), a = hash(i, 33) * PI, l = clamp(.95 - hash(i, 34) * .5 - noise(x / 15, y / 10) * .5 + (y < 236 ? .12 : 0)), r = 2 + q * 2.2; for (let k = -r; k <= r; k += .5) { const w = (1 - (k / r) ** 2) * r * .5; for (let e = -w; e <= w; e += .5) f.px(x + cos(a) * k - sin(a) * e, y + sin(a) * k * .7 + cos(a) * e * .7, pick(G, l + (e < 0 ? .1 : -.08), hash(i, 35))); } }
  }
  step(dt, ptr, say) {
    this.t += dt;
    if (ptr?.down && !this.leaving) { this.idle = 0; for (const q of this.b) if (q.on && hypot(ptr.x - q.x, ptr.y - q.y) < 14 && !(this.wait > 0)) { q.on = false; this.got++; this.wait = .16; this.cup.push({ x: q.x, y: q.y, k: 0 }); say('berry' + min(8, this.got)); } }
    else if (this.got) this.idle += dt;
    this.wait -= dt; for (const c of this.cup) c.k = min(1, c.k + dt * 2.2);
    const left = this.b.filter(q => q.on).length;
    if (!left && !this.leaving) { this.leaving = 'none'; this.none = 0; } if (this.leaving === 'none' && !this.done) { this.none += dt; if (this.none > 1.4) { this.done = true; this.note = 'bare'; say('hush'); } }
    if (this.got >= 3 && left && this.idle > 1.7 && !this.leaving) { this.leaving = 'bird'; say('bird'); }
    if (this.leaving === 'bird') { this.bird += dt; const q = this.b.find(z => z.on); if (this.bird > 2.4 && q && !this.ate) { this.ate = true; q.on = false; say('peck'); } if (this.bird > 3.2 && !this.done) this.done = true; }
  }
  draw(b) {
    b.copy(this.base); const t = this.t; b.over(this.front, y => y < 230 ? sin(t * 1.3 + y * .2) * .7 : 0);
    for (let i = 0; i < 22; i++) b.tint((hash(i, 1) * W + 9 * sin(t * .5 + i)) % W, 60 + hash(i, 2) * 170 + 7 * sin(t * .8 + i * 2), hex('#fffcd8'), .4 + .4 * sin(t * 1.6 + i));
    for (const q of this.b) if (q.on) this.fruit(b, q.x, q.y + sin(t * 1.3 + q.x) * .6, 5, 1);
    // a birch cup, filling
    const x = 24, y = 254, W1 = ramp(['#5c3a28', '#94643e', '#c89558', '#ecc98a']);
    for (let j = 0; j < 14; j++) for (let d = -15 + j * .42; d <= 15 - j * .42; d++) b.px(x + d, y - 2 + j, pick(W1, .75 - d / 34 - j / 30 + (noise(d / 3, j) - .5) * .4, bay(round(d + 40), j))); b.line(x + 14, y, x + 25, y - 4, W1[2], 3); b.line(x + 15, y + 5, x + 25, y - 2, W1[1], 2);
    for (let d = -15; d <= 15; d++) for (let e = -4; e <= 3; e++) if ((d / 15.5) ** 2 + (e / 4) ** 2 < 1) b.px(x + d, y - 2 + e, hex('#3a241e'));
    this.cup.forEach((c, i) => { const tx = x - 9 + (i * 7) % 19, ty = y - 3 - floor(i / 3) * 2.4, k = ease(c.k); this.fruit(b, c.x + (tx - c.x) * k, c.y + (ty - c.y) * k - 40 * sin(k * PI), 3.4, .8); });
    for (let j = 0; j < 4; j++) for (let d = -14; d <= 14; d++) { const e = 4 * Math.sqrt(max(0, 1 - (d / 15) ** 2)); b.px(x + d, y - 2 + e + j * .9, pick(W1, .95 - d / 34 - j * .12, .5)); }
    if (this.leaving === 'bird') this.thrush(b);
  }
  fruit(b, x, y, r, a) { b.ball(x, y, r, ramp(['#1c1d4a', '#2c3576', '#4657a6', '#7f93d2', '#c6d2f2']), 0); b.px(x - 1, y - r * .5, hex('#eef2ff')); b.disc(x + .6, y + r * .35, 1, hex('#14143a')); }
  thrush(b) {
    const q = this.perch ??= (this.b.find(z => z.on) || this.b[0]), k = ease(span(this.bird, 0, 1.5)), x = min(q.x + 13, 156) + (1 - k) * 120, y = q.y - 7 - (1 - k) * 90, fly = k < 1, pk = this.bird > 2 && this.bird < 2.7 ? sin((this.bird - 2) / .7 * PI) : 0, B = hex('#6b4a36'), D = hex('#46302a');
    if (fly) { const f = sin(this.t * 24) * 13; b.poly([[x + 1, y - 2], [x + 8, y - 2], [x + 13, y - 6 - f], [x + 5, y - 8 - f]], D); }
    b.poly([[x + 8, y - 1], [x + 20, y + 4], [x + 19, y + 7], [x + 7, y + 4]], D); b.disc(x + 3, y + 1, 6, B); b.disc(x + 1, y + 3, 5, hex('#f0dcb8')); for (const [i, j] of [[-1, 2], [1, 4], [3, 6], [0, 6], [-2, 4]]) b.px(x + i, y + j, D);
    const hx = x - 4 - pk * 5, hy = y - 5 + pk * 7; b.disc(hx, hy, 4, B); b.poly([[hx - 3, hy - 1], [hx - 9, hy + 1], [hx - 3, hy + 2]], hex('#e0a030')); b.px(hx - 1, hy - 1, hex('#ffffff')); b.px(hx - 2, hy - 1, INK); if (!fly) { b.line(x + 2, y + 7, x + 1, y + 11, hex('#c08a50')); b.line(x + 5, y + 6, x + 5, y + 11, hex('#c08a50')); b.poly([[x, y - 2], [x + 9, y - 1], [x + 14, y + 4], [x + 5, y + 4]], D); }
  }
}

// ── the ice: hold to drill, let go to read ──────────────────────────
const DEPTHS = 1500, MARKS = [[.3, 'ice1'], [.62, 'ice2'], [1, 'ice3']];
const ICE = ['#eef6f7', '#cfe6ee', '#9fcadd', '#6aa6c8', '#3f7fae', '#27578a', '#183a66', '#0f264a'].map(hex);
const STRIP = new Uint32Array(W * (DEPTHS + 260)), DONE = new Uint8Array(DEPTHS + 260);
function layer(w) {
  if (DONE[w]) return; DONE[w] = 1;
  const k = w / (DEPTHS + 60), base = clamp(k) ** .7 * 6.6, thick = max(2.2, 13 - k * 13);
  for (let x = 0; x < W; x++) { const wv = w + 3 * sin(x / 40 + w / 90) + 2.4 * noise(x / 13, w / 30), yr = (wv / thick) % 1; let q = base + (yr < .28 ? -.55 : 0) + (noise(x / 10, w / 7) - .5) * 1.1, c = ICE[clamp(floor(q + bay(x, w)), 0, 7)];
    const l = [.3 * DEPTHS, .62 * DEPTHS].map(z => wv - z - 12); if (abs(l[0]) < 4) c = mix(c, hex('#5a6478'), .55 - abs(l[0]) * .1); if (abs(l[1]) < 16) c = mix(c, hex('#c08a62'), (.4 - abs(l[1]) * .02) * (hash(x, w) > .4)); if (k > .7 && hash(x, w) > .985) c = hex('#bfe9ff'); STRIP[w * W + x] = c; }
}
const NIGHT = ramp(['#0a1030', '#122049', '#1d3a63', '#2f5d78', '#5f8f93']);
export class Ice {
  cap = 'ice'; note = null; done = false; t = 0; d = 0; mark = 0; read = 0; spin = 0; air = 0; bub = [];
  step(dt, ptr, say) {
    this.t += dt; const M = MARKS[this.mark], stop = M?.[0] ?? 1;
    if (this.d >= stop && M) { // a layer worth reading: the drill waits for you to let go
      if (!ptr?.down) { if (!this.read) { this.note = M[1]; say(this.mark === 2 ? 'air' : 'mark'); if (this.mark === 2) for (let i = 0; i < 46; i++) this.bub.push([90 + (hash(i, 1) - .5) * 22, 176 + hash(i, 2) * 60, hash(i, 3)]); } this.read += dt; if (this.read > 3.2 && this.mark < 2) { this.mark++; this.read = 0; this.note = null; this.cap = 'ice'; } if (this.mark === 2 && this.read > 3.2) this.done = true; }
      else if (!this.read) this.cap = 'read';
    } else if (ptr?.down) { this.cap = 'ice'; this.d = min(stop, this.d + dt * .13); this.spin += dt * 14; this.grind = (this.grind || 0) + dt; if (this.grind > .22) { this.grind = 0; say('drill'); } if (this.d >= stop) say('stop'); }
    for (const q of this.bub) q[1] -= dt * (12 + q[2] * 22);
  }
  draw(b) {
    const cam = round(this.d * DEPTHS), t = this.t, top = 196; // where the snow surface sits on screen before drilling
    const curl = cam < top - TOP ? Array.from({ length: W }, (_, x) => noise(x / 26 + t * .16, 2) * .6 + noise(x / 9 - t * .1, 5) * .4) : null;
    for (let y = TOP; y < H; y++) { const w = y + cam - top; // metres below the snow, near enough
      if (w < 0) { for (let x = 0; x < W; x++) { const v = y + cam; let c = pick(NIGHT, clamp((v - TOP) / (top - TOP)) * 1.02, bay(x, y)); const a = curl[x], au = clamp(1 - abs(v - 62 - 46 * a) / (30 + 26 * a)); if (au > 0) c = mix(c, v < 62 + 46 * a ? hex('#7a5ec0') : hex('#5ef0a8'), floor(au * (.5 + a) * 5 + bay(x, y)) / 7); if (hash(x, round(v) + 3) > .9965) c = hex('#fff6e0'); b.d[at(x, y)] = c; } continue; }
      layer(w); b.d.set(STRIP.subarray(w * W, w * W + W), at(0, y)); }
    if (cam < 260) this.camp(b, top - cam);
    // the hole, and the bright core standing in it
    const y0 = max(TOP, round(top - cam)), bit = 214;
    for (let y = y0; y < bit; y++) for (let x = 78; x < 103; x++) { const u = (x - 90) / 12; if (abs(u) > .8) { b.d[at(x, y)] = mix(b.d[at(x, y)], hex('#04101f'), .72); continue; } b.d[at(x, y)] = mix(b.d[at(x, y)], hex('#ffffff'), floor(clamp(.62 - abs(u + .25) * .7) * 5 + bay(x, y)) / 6); }
    const M = ramp(['#20242e', '#4b5361', '#8b95a3', '#d6dde2']); if (this.d < 1 || this.read === 0) { for (let y = bit - 28; y < bit + 6; y++) for (let d = -13; d <= 13; d++) { const e = y > bit - 2 ? 13 - (y - bit + 2) * .6 : 13; if (abs(d) <= e) b.px(90 + d, y, (floor(y + d * .5 + this.spin * 3) % 9 < 3 && y > bit - 20) ? M[0] : pick(M, .62 - d / 26, bay(d + 40, y))); } for (let i = 0; i < 5; i++) b.rect(79 + i * 5 + sin(this.spin + i) * 1.2, bit + 5, 3, 4, hex('#ffd98a')); for (let y = y0; y < bit - 28; y++) b.px(90, y, M[1]); }
    if (this.note) b.glow(90, bit - 6, 60, hex('#fff2c4'), .5); b.glow(90, bit, 34, hex('#ffe9b0'), .3 + .1 * sin(t * 9) * (this.d < 1));
    const dk = clamp((this.d - .3) * 1.1); if (dk > 0) for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const r = far(x - 90, (y - 205) * .8), f = clamp(1 - dk * floor(clamp((r - 40) / 90) * 6 + bay(x, y)) / 7, .16); if (f < 1) { const i = at(x, y); b.d[i] = mul(b.d[i], f); } }
    for (const [x, y, s] of this.bub) if (y > TOP) { const X = x + 4 * sin(t * 2 + s * 9), r = 1.4 + s * 3.4; b.glow(X, y, r * 3, hex('#8ff5ee'), .4); b.ring(X, y, r, hex('#c9fffa')); b.px(X - r * .4, y - r * .4, hex('#ffffff')); }
    if (this.mark === 2 && this.d >= 1 && !this.read) for (let i = 0; i < 16; i++) b.ring(80 + hash(i, 1) * 20, 190 + hash(i, 2) * 20, 1.4, hex('#c9fffa'));
  }
  camp(b, y) { // one lit tent under all that sky
    const S = ramp(['#8fb7c8', '#c5dee4', '#f4fafa']); for (let x = 0; x < W; x++) for (let j = 0; j < 9; j++) b.px(x, y - 4 + j + 3 * sin(x / 31), pick(S, 1 - j / 11, bay(x, j)));
    b.poly([[118, y - 1], [136, y - 26], [156, y - 1]], (x, Y) => pick(ramp(['#a8432f', '#e07a3c', '#ffc873']), clamp((Y - y + 26) / 26) * .6 + (x < 138 ? .35 : 0), bay(x, Y))); b.poly([[131, y - 1], [136, y - 14], [141, y - 1]], hex('#fff0b8')); b.glow(136, y - 7, 34, hex('#ffc873'), .5);
    const M = hex('#1b2233'); b.line(76, y, 90, y - 52, M, 2); b.line(104, y, 90, y - 52, M, 2); b.line(82, y - 22, 98, y - 22, M); b.disc(90, y - 52, 2.5, hex('#ffd98a')); for (let q = y - 50; q < y; q++) b.px(90, q, hex('#8b95a3'));
    b.rect(52, y - 12, 3, 12, M); b.rect(56, y - 12, 3, 12, M); b.rect(51, y - 23, 9, 13, hex('#b5402f')); b.disc(55, y - 26, 3.4, hex('#f0c49a')); b.rect(51, y - 30, 9, 3, hex('#2f4a6a')); b.line(60, y - 19, 70, y - 14, hex('#b5402f'), 2);
  }
}

// ── the murmuration: you are the hawk, and nobody is in charge ──────
const FLOCK = 1150, CELL = 11;
export class Murmur {
  cap = 'hawk'; note = null; done = false; t = 0; turn = 0; rest = 0; down = 0; hand = null;
  constructor() {
    this.base = new Buf(); this.reeds = new Buf(); this.land();
    this.p = Array.from({ length: FLOCK }, (_, i) => ({ x: 92 + (hash(i, 1) - .5) * 80, y: 104 + (hash(i, 2) - .5) * 44, vx: 26, vy: 0, d: hash(i, 3), in: false }));
  }
  land() {
    const b = this.base; b.sky(stops([[-90, '#2b3358'], [0, '#4a4a78'], [70, '#8a5f86'], [130, '#d97b70'], [180, '#ffb26b'], [214, '#ffe0a0']])); b.glow(52, 206, 90, hex('#ffe9a8'), .8); b.disc(52, 204, 13, hex('#fff6d0'));
    for (let i = 0; i < 7; i++) { const y = 26 + i * 25, l = 50 + hash(i, 2) * 90, x0 = hash(i, 1) * 180 - 30; for (let k = 0; k < l; k++) { const h = (1 - (k / l * 2 - 1) ** 2) * (1.5 + i * .5) * (.5 + noise(k / 9, i)); for (let e = -h; e <= h * .4; e++) if (bay(round(x0 + k), round(y + e)) < .75) b.tint(x0 + k, y + e, e < 0 ? hex('#6a4a72') : hex('#ffc890'), .6); } }
    for (let k = 0; k < 2; k++) for (let x = 0; x < W; x++) { const h = 211 + k * 4 - 6 * noise(x / 22 + k * 9, 4); for (let y = round(h); y < 226; y++) b.px(x, y, k ? hex('#6b4a5e') : hex('#a8705f')); }
    for (let y = 224; y < H; y++) for (let x = 0; x < W; x++) { const s = b.d[at(clamp(x + round((noise(x / 8, y / 2) - .5) * (y - 220) * .2), 0, W - 1), max(TOP, round(222 - (y - 222) * 1.5)))]; b.d[at(x, y)] = mix(s, hex('#3a3454'), floor(clamp((y - 210) / 120) * 6 + bay(x, y)) / 8); }
    const r = this.reeds, C = [hex('#8f5f4a'), hex('#5e3f45'), hex('#33283a')]; // reeds in three rows, the last one black against the water
    for (let k = 0; k < 3; k++) for (let i = 0; i < 120; i++) { const x = hash(i, k + 40) * 190 - 5, y0 = 250 + k * 30, h = (26 + hash(i, k + 50) * 26) * (1 + k * .25), l = (hash(i, k + 60) - .5) * 14 - 3; for (let q = 0; q < h; q++) { const X = x + l * (q / h) ** 2; r.px(X, y0 + 40 - q, C[k]); if (q > h - 8) { r.px(X + 1, y0 + 40 - q, mix(C[k], hex('#ffc27a'), .3)); if (q < h - 2) r.px(X - 1, y0 + 40 - q, C[k]); } } if (hash(i, k + 70) > .5) for (let q = 0; q < 16; q++) r.px(x + l * .2 + q * .8, y0 + 34 - h * .5 + q * q * .06, C[k]); }
  }
  step(dt, ptr, say) {
    this.t += dt; const t = this.t, on = ptr?.down && this.turn < 1; this.hand = ptr?.down ? { x: ptr.x, y: ptr.y } : null;
    if (this.turn >= 1) { this.cap = 'roost'; if (!ptr?.down) { if (!this.rest) say('roost'); this.rest += dt; } else if (!this.rest) this.rest = 0; }
    const grid = new Map(), key = (x, y) => floor(x / CELL) * 512 + floor(y / CELL); for (const q of this.p) if (!q.in) { const k = key(q.x, q.y); (grid.get(k) || grid.set(k, []).get(k)).push(q); }
    const mx = 90 + 34 * sin(t * .43), my = 98 + 34 * sin(t * .61 + 1); let near = 0, landed = 0;
    for (const q of this.p) {
      if (q.in) { landed++; continue; }
      let n = 0, ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0; const gx = floor(q.x / CELL), gy = floor(q.y / CELL), o = floor(hash(round(q.d * 999), floor(t * 6)) * 9);
      for (let c = 0; c < 9 && n < 7; c++) { const e = (c + o) % 9, L = grid.get((gx + e % 3 - 1) * 512 + gy + floor(e / 3) - 1); if (L) for (const z of L) { if (z === q || n >= 7) continue; n++; ax += z.vx; ay += z.vy; cx += z.x; cy += z.y; const dx = q.x - z.x, dy = q.y - z.y, d = dx * dx + dy * dy + .3; if (d < 30) { sx += dx / d; sy += dy / d; } } }
      let fx = (mx - q.x) * 1.1, fy = (my - q.y) * 1.3; if (n) { fx += (ax / n - q.vx) * 3.4 + (cx / n - q.x) * 1.2 + sx * 62; fy += (ay / n - q.vy) * 3.4 + (cy / n - q.y) * 1.2 + sy * 62; }
      const w = noise(q.x / 38 + t * .5, q.y / 38) * 12.6; fx += cos(w) * 34; fy += sin(w) * 24;
      if (on) { const dx = q.x - ptr.x, dy = q.y - ptr.y, d = hypot(dx, dy) + .1; if (d < 52) { near++; const f = (1 - d / 52) * 560; fx += dx / d * f - dy / d * f * .5; fy += dy / d * f + dx / d * f * .5; } }
      if (this.rest > .3 + q.d * 3.4) { fx = (62 + q.d * 60 - q.x) * 3; fy = 190; if (q.y > 258) { q.in = true; continue; } }
      if (q.y > 196 && !this.rest) fy -= (q.y - 196) * 14; if (q.y < TOP + 30) fy += 90; if (q.x < 24) fx += (24 - q.x) * 22; if (q.x > 156) fx -= (q.x - 156) * 22;
      q.vx += fx * dt; q.vy += fy * dt; const v = hypot(q.vx, q.vy) || 1, k = clamp(v, 34, 96) / v; q.vx *= k; q.vy *= k; q.x += q.vx * dt; q.y += q.vy * dt;
    }
    if (near > 12) { const was = this.turn; this.turn = min(1, this.turn + dt * .19); for (let k = 1; k < 5; k++) if (was < k / 5 && this.turn >= k / 5) say('turn' + k); }
    if (landed > FLOCK * .93 && !this.done) { this.done = true; say('hush'); }
  }
  draw(b) {
    b.copy(this.base); const A = hex('#2a2038'), B = hex('#4a3550'); for (let i = 0; i < 14; i++) for (let k = 0; k < 8 + i; k++) b.tint((hash(i, 5) * 220 + this.t * (3 + i * .3)) % 220 - 20 + k, 232 + i * 5, hex('#ffd9a0'), .5);
    for (const q of this.p) { if (q.in) continue; const c = q.d > .4 ? A : B; b.px(q.x, q.y, c); b.px(q.x - Math.sign(q.vx), q.y - (sin(this.t * 22 + q.d * 40) > 0 ? 1 : 0), c); if (q.d > .8) b.px(q.x + Math.sign(q.vx), q.y, c); }
    b.over(this.reeds, y => (this.done || this.rest > 1 ? 1.4 : .8) * sin(this.t * 1.1 + y * .05) * clamp((300 - y) / 60));
    if (this.hand && this.turn < 1) { const { x, y } = this.hand, f = sin(this.t * 7) * 4, D = hex('#1d1424'); b.poly([[x - 2, y - 4], [x + 3, y - 4], [x + 4, y + 6], [x, y + 13], [x - 3, y + 6]], D); b.poly([[x - 1, y - 2], [x - 13, y - 7 - f], [x - 21, y + 2 - f], [x - 11, y + 1], [x - 1, y + 5]], D); b.poly([[x + 1, y - 2], [x + 13, y - 7 - f], [x + 21, y + 2 - f], [x + 11, y + 1], [x + 1, y + 5]], D); b.disc(x, y - 5, 2.4, hex('#5a3a34')); }
  }
}
