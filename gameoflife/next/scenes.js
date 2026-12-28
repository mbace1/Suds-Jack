// Five places, each with one real thing to do. A scene is
//   step(dt, ptr, say)  ptr = {x, y, down} or null; say(name) reports a sound
//   draw(buf)           paints all 180x320 of it
//   done                true once the thing has been done
// Nothing here knows about the page, the clock or the trailer.
import { W, H, TOP, ROWS, at, Buf, hex, mix, mul, clamp, ease, span, bay, hash, noise, ramp, pick, stops, blend, far } from './buf.js';
const { sin, cos, PI, hypot, abs, min, max, round, floor } = Math;
const INK = hex('#1b1620');

// ── 1. under the blossoms: hold still and a petal lands ─────────────
export const DAY = stops([[0, '#5f9fc4'], [70, '#8fc3d6'], [140, '#cfe4dc'], [196, '#f6e3cf'], [215, '#f4cfc0']]);
const PINKS = ramp(['#8e3f63', '#b65c80', '#d9819f', '#eea5b9', '#f8c9d2', '#fff0ee']);
export class Blossoms {
  cap = 'petal'; wait = 0; done = false; t = 0; caught = 0; gust = 0; still = 0; hand = null;
  constructor() {
    this.base = new Buf(); this.crown = new Buf(); this.land(); this.tree();
    this.p = Array.from({ length: 70 }, (_, i) => ({ x: hash(i, 1) * 200 - 10, y: hash(i, 2) * 290, vx: 0, vy: 0, s: hash(i, 3), a: hash(i, 4) * 6 }));
  }
  land() {
    const b = this.base; b.sky(DAY);
    for (let k = 0; k < 3; k++) { // far hills, each nearer one deeper
      const c = [hex('#c9c6cf'), hex('#a3b3b6'), hex('#7a9a8e')][k], lit = mix(c, hex('#fff1dc'), .35);
      for (let x = 0; x < W; x++) { const h = 178 + k * 12 - 26 * noise(x / 34 + k * 9, k) - 9 * noise(x / 9 + k * 5, 3) + (k == 2 ? 6 : 0);
        for (let y = max(TOP, round(h)); y < 226; y++) b.d[at(x, y)] = pick([c, lit], (1 - (y - h) / 16) * .8, bay(x, y) * .9); } }
    const wood = hex('#5a3b35'), roof = hex('#3a3a4a');  // a pavilion across the water
    b.rect(20, 196, 34, 14, hex('#ead9bd')); for (let x = 20; x < 55; x += 8) b.rect(x, 196, 2, 16, wood); b.rect(18, 209, 38, 2, wood);
    for (let i = 0; i < 9; i++) b.rect(20 - i * .9 + (8 - i) * .3, 187 + i, 34 + i * 1.6 - (8 - i) * .4, 1, i < 2 ? hex('#55566a') : roof);
    b.px(12, 195, roof); b.px(61, 195, roof); b.rect(35, 183, 5, 4, roof);
    for (let y = 214; y < 232; y++) for (let x = 0; x < W; x++) b.d[at(x, y)] = pick(ramp(['#5f9aa8', '#8dbfc4', '#d8e4da', '#f3d5cb']), .75 - (y - 214) / 26 + (noise(x / 14, y * .9) - .5) * .7, bay(x, y));
    const G = ramp(['#22382f', '#325040', '#46704d', '#679058', '#96b266']);
    for (let x = 0; x < W; x++) { const h = 228 + 8 * sin(x / 45 + 2.4) + 3 * noise(x / 11, 7);
      for (let y = round(h); y < H; y++) { const shade = clamp(1 - hypot((x - 112) / 80, (y - 262) / 24)); b.d[at(x, y)] = pick(G, .92 - (y - h) / 105 - shade * .55 + (noise(x / 5, y / 2.4) - .5) * .45, bay(x, y)); }
      if (hash(x, 5) > .4) b.px(x, h - 1, G[3]); if (hash(x, 6) > .75) b.px(x, h - 2, G[4]); }
    for (let i = 0; i < 420; i++) { const a = hash(i, 11) * 6.3, r = Math.sqrt(hash(i, 12)); b.px(110 + cos(a) * r * 86, 264 + sin(a) * r * 24, PINKS[3 + floor(hash(i, 13) * 3)]); }
    const who = (x, y, robe, dark) => { b.poly([[x - 6, y], [x - 4, y - 8], [x, y - 11], [x + 4, y - 8], [x + 8, y]], (X) => X < x ? robe : dark); b.disc(x, y - 13, 2.6, hex('#e9c3a0')); b.disc(x - .6, y - 14.4, 2.4, INK); b.px(x - 3, y - 14, INK); };
    who(58, 256, hex('#7b5fa0'), hex('#4c3b70')); who(75, 259, hex('#d0694f'), hex('#8c3f3c'));
  }
  tree() {
    const b = this.crown, bark = ramp(['#251a22', '#3d2a2c', '#5d4038', '#84604d']);
    const limb = (p, w0, w1) => { for (let i = 0; i <= 160; i++) { const t = i / 160, u = 1 - t, q = k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]; const w = w0 + (w1 - w0) * t, X = q(0), Y = q(1);
      for (let d = -w; d <= w; d += .7) b.px(X + d, Y, pick(bark, .55 - d / w * .45 + (noise(X + d, Y / 5) - .5) * .6, bay(round(X + d), round(Y)))); } };
    limb([[134, 268], [118, 230], [140, 190], [112, 140]], 9, 5.5); limb([[118, 164], [90, 130], [60, 130], [26, 104]], 5, 1.6); limb([[116, 154], [130, 120], [160, 118], [176, 84]], 4.4, 1.6); limb([[112, 140], [104, 110], [84, 80], [90, 50]], 4, 1.4);
    limb([[128, 262], [120, 266], [108, 268], [98, 272]], 4, 1); limb([[134, 262], [144, 266], [152, 268], [160, 274]], 4, 1);
    const masses = [[92, 62, 40], [150, 78, 38], [40, 92, 34], [116, 104, 34], [8, 116, 22], [172, 122, 24], [66, 118, 20], [120, 36, 26], [60, 60, 22]], tufts = [];
    masses.forEach(([X, Y, R], m) => { for (let i = 0; i < R * 1.5; i++) { const a = hash(i, m + 20) * 6.283, r = Math.sqrt(hash(i, m + 40)) * R; tufts.push([X + cos(a) * r, Y + sin(a) * r * .72, 4 + hash(i, m + 60) * 6, -sin(a) * r / R * .26 - cos(a) * r / R * .12]); } });
    tufts.sort((p, q) => p[3] - q[3]);
    for (const [x, y, r, l] of tufts) b.ball(x, y, r, PINKS, l + .04);
  }
  // A thumb is never still, so stillness is measured against where the hand has
  // lately been, not against the last frame. Tapping a petal takes it as well.
  step(dt, ptr, say) {
    this.t += dt; this.gust = max(0, this.gust - dt * .4); this.wait -= dt; let quick = 0, tap = false;
    if (ptr?.down) {
      const h = this.hand ??= { x: ptr.x, y: ptr.y }; if (!this.on) { tap = true; this.near = { x: ptr.x, y: ptr.y }; } this.on = true; h.x += (ptr.x - h.x) * min(1, dt * 14); h.y += (ptr.y - h.y) * min(1, dt * 14);
      const n = this.near, away = hypot(h.x - n.x, h.y - n.y); n.x += (h.x - n.x) * min(1, dt * 3.5); n.y += (h.y - n.y) * min(1, dt * 3.5); quick = away > 22 ? 1 : 0; this.still = away < 11 ? this.still + dt : max(0, this.still - dt * 3);
    } else { this.on = false; this.still = 0; }
    const H0 = this.hand, calm = this.on && this.still > .25, g = 14 + 9 * sin(this.t * .7) + this.gust * 130; let close = 0;
    const take = p => { p.held = 1 + this.caught++; this.wait = .85; say('petal'); if (this.caught === 5) { this.gust = 1; this.done = true; say('gust'); for (let i = 0; i < 190; i++) this.p.push({ x: hash(i, 21) * 200, y: 30 + hash(i, 22) * 120, vx: -hash(i, 23) * 60, vy: 0, s: hash(i, 24), a: hash(i, 25) * 6 }); } };
    if (tap && !this.done) { const q = this.p.filter(p => !p.held).sort((a, b) => hypot(a.x - ptr.x, a.y - ptr.y) - hypot(b.x - ptr.x, b.y - ptr.y))[0]; if (hypot(q.x - ptr.x, q.y - ptr.y) < 18) take(q); }
    for (const p of this.p) {
      if (p.held && this.done && this.gust < .7) { p.held = 0; p.vy = -20; } // and then you let them go
      if (p.held) { const a = p.held * 1.257 + this.t * .5, k = min(1, dt * 8); p.x += (H0.x + cos(a) * 17 - p.x) * k; p.y += (H0.y + sin(a) * 17 - p.y) * k; continue; }
      let ax = (-g * (.5 + p.s * .8) + sin(this.t * 2 + p.a) * 16 - p.vx) * 2, ay = (13 + p.s * 15 + cos(this.t * 2.4 + p.a) * 9 - this.gust * 40 - p.vy) * 2;
      if (this.on && !this.done) { const dx = H0.x - p.x, dy = H0.y - p.y, d = hypot(dx, dy); if (d < 60) close++;
        if (quick && d < 30) { ax -= dx * 7; ay -= dy * 7; } // snatch at them and they go
        else if (calm && d < 60) { ax += dx * 7 - p.vx * 2; ay += dy * 7 - p.vy * 2; if (d < 12 && this.wait <= 0) take(p); } }
      p.vx += ax * dt; p.vy += ay * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > 292 || p.x < -14) { const seek = calm && close < 4 && !this.done; p.x = seek ? H0.x + 20 + 24 * p.s : 20 + hash(round(this.t * 60), round(p.a * 99)) * 190; p.y = seek ? max(TOP, H0.y - 46 - 10 * p.s) : 60 + hash(round(p.a * 77), round(this.t * 31)) * 70; p.vy = 0; if (seek) close++; }
    }
    if (calm && close < 2 && !this.done) { const p = this.p.find(q => !q.held && hypot(q.x - H0.x, q.y - H0.y) > 80); if (p) { p.x = H0.x + 34; p.y = max(TOP, H0.y - 44); p.vx = p.vy = 0; } } // one always finds an open hand
  }
  draw(b) {
    b.copy(this.base);
    for (let i = 0; i < 26; i++) { const y = 215 + i * .65; b.px((hash(i) * 200 + this.t * 5) % W, y, hex('#fff6ea')); }
    b.over(this.crown, y => y > 190 ? 0 : (190 - y) / 190 * (1.6 * sin(this.t * 1.1 + y * .035) - this.gust * 3));
    for (const p of this.p) if (p.held) { const f = sin(this.t * 2 + p.a), x = p.x, y = p.y; b.disc(x, y, 3.4, INK); b.disc(x, y, 2.6, PINKS[4]); b.px(x - 1, y - 1, PINKS[5]); b.px(x, y - 1, PINKS[5]); b.px(x + (f > 0 ? 1 : -1), y + 2, PINKS[2]); }
    for (const p of this.p) if (!p.held) { const f = sin(this.t * 5 + p.a * 9), big = p.s > .72 || p.held; const c = PINKS[f > .2 ? 5 : f > -.5 ? 4 : 3]; b.px(p.x, p.y, c); b.px(p.x + 1, p.y, c); if (f > -.2) b.px(p.x, p.y + 1, PINKS[3]); if (big) { b.px(p.x + 1, p.y + 1, PINKS[4]); b.px(p.x + 2, p.y + (f > 0 ? 0 : 1), PINKS[5]); } }
    for (let i = 0; i < 34; i++) { const x = hash(i, 70) * 190 - 5, h = 14 + hash(i, 71) * 30; for (let k = 0; k < h; k++) b.px(x + (k / h) ** 2 * 7 * sin(this.t * 1.4 + i) - (k / h) ** 2 * this.gust * 9, H - k, mix(hex('#14241f'), hex('#2f4f3c'), k / h)); }
  }
}

// ── 2. the tern: stay in the wind and the wings rest ────────────────
const EVE = stops([[0, '#4c8fb8'], [90, '#93bcc4'], [160, '#f1c79a'], [212, '#f59f72'], [236, '#d9776e']]);
export const SEA_TOP = ramp(['#123a4d', '#1f5868', '#3f7f88', '#8fae9f', '#ffd9a0']);
export class Tern {
  cap = 'wind'; done = false; t = 0; y = 150; x = 74; ride = 0; flap = 0; tilt = 0; trail = []; dive = 0;
  wind(x) { return 142 + 34 * sin(x / 58 - this.t * .9) + 12 * sin(x / 23 + this.t * .6); }
  step(dt, ptr, say) {
    this.t += dt; const w = this.wind(this.x);
    if (this.dive) { this.dive += dt; this.x += 26 * dt; this.y += this.dive * 190 * dt; this.tilt += (1.25 - this.tilt) * dt * 6; if (!this.splash && this.y > 330) { this.splash = true; say('splash'); } return; }
    const goal = ptr?.down ? ptr.y : 190 + 10 * sin(this.t); const was = this.y; this.y += (goal - this.y) * min(1, dt * 3.4); this.tilt += (clamp((this.y - was) / dt / 130, -.5, .5) - this.tilt) * dt * 7;
    const near = abs(this.y - w) < 17; this.flap = clamp(this.flap + (near ? -dt * 2.6 : dt * 3));
    if (near && ptr?.down) { this.ride += dt; if (floor(this.ride / .55) > floor((this.ride - dt) / .55)) say('wind'); }
    if (this.ride > 2.7 && !this.done) { this.done = true; say('ride'); }
    this.trail.unshift([this.x - 30, this.y + 1, near]); this.trail.length = min(this.trail.length, 60); for (const q of this.trail) q[0] -= 58 * dt;
  }
  leave() { this.dive = .01; }
  draw(b) {
    b.sky(EVE); const t = this.t;
    b.glow(128, 206, 74, hex('#ffe3a6'), .75); b.disc(128, 206, 14, hex('#fff3cf'));
    for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { // clouds, lit from below by the low sun
      const sp = 3 + k * 5, X = ((hash(i, k + 80) * 300 - t * sp) % 300 + 300) % 300 - 60, Y = [196, 88, 34][k] + hash(i, k + 90) * [12, 60, 34][k], w = [26, 40, 58][k] * (.6 + hash(i, k) * .6);
      const C = [ramp(['#d98a78', '#f7b98c', '#ffdfb0']), ramp(['#8fa8b4', '#dcc5b5', '#ffe6c4']), ramp(['#6f9db8', '#b9cfd0', '#f3e4d0'])][k];
      for (let x = -w; x < w; x++) { const h = (1 - (x / w) ** 2) * w * .3 * (.45 + noise((x + i * 99) / 7, k) * .9); for (let y = -h; y < h * .34; y++) if ((1 - abs(y) / (h + 1)) * 1.7 > hash(round(x + 99), round(y + 50)) * .55) b.px(X + x, Y + y, pick(C, .35 + y / h * .55 + noise((x + 200) / 5, y / 3 + 40) * .4, bay(round(x + 99), round(y + 99)))); } }
    for (let y = 236; y < H; y++) for (let x = 0; x < W; x++) { // sea, with the sun laid on it
      const f = (y - 236) / 84, wv = noise(x / (5 + f * 16) + t * (1 + f), y / (1.2 + f * 3.4) - t * .7), gl = clamp(1 - abs(x - 128 + (wv - .5) * 24) / (9 + f * 38)); b.d[at(x, y)] = pick(SEA_TOP, .56 - f * .5 + (wv - .5) * .55 + (wv > .52 ? gl * .7 : 0), bay(x, y)); }
    const lit = 1 - this.flap; // the wind itself
    for (let j = -3; j <= 3; j++) for (let x = 0; x < W; x++) { const on = noise(x / 15 + t * 4.6 + j * 9, j * 3) ; if (on > .52 && (x + j) % 2 == 0 || on > .68) b.tint(x, this.wind(x) + j * 5 + 3 * sin(x / 19 + j), hex('#fffbe6'), .34 + .4 * lit); }
    for (const [i, q] of this.trail.entries()) if (q[2] && i % 3 == 0) b.px(q[0], q[1] + sin(i) * 3, hex(i % 2 ? '#fff6d2' : '#ffd27a'));
    this.bird(b);
  }
  bird(b) {
    const s = 1.35, c = cos(this.tilt), z = sin(this.tilt);
    const P = a => a.map(([x, y]) => [this.x + (x * c - y * z) * s, this.y + (x * z + y * c) * s]), back = this.dive ? 24 : 0;
    const beat = this.flap * sin(this.t * 13), k = this.dive ? .25 : 1;
    const wing = (o, tip, w) => [[12 + o, -1], [10 + o - w * .3, tip * .42], [-6 + o - back, tip * .92], [-22 + o - back, tip * 1.04], [-9 + o, tip * .46], [-8 + o, 1]];
    const far = wing(4, (-37 - 9 * beat) * k, 0), near = wing(0, (23 - 47 * beat) * k, 0);
    const W1 = hex('#fffaf0'), S = hex('#a9b8c6'), D = hex('#8c9db0');
    const plume = (w, c) => { b.poly(P(w), c); const q = P(w); b.line(...q[2], ...q[3], INK); b.line(...q[4], ...q[3], S); b.line(...q[5], ...q[4], S); };
    plume(far, D);
    b.poly(P([[-10, -3], [-41, -7], [-24, -1], [-39, 4], [-9, 3]]), S);
    b.poly(P([[23, -1], [17, -5], [6, -6], [-14, -3], [-20, 0], [-10, 4], [6, 5], [17, 3]]), (x, y) => y > this.y + 2 + (x - this.x) * z ? S : W1);
    b.poly(P([[23, -1], [18, -5.4], [9, -6], [11, -3], [19, -1.6]]), INK); b.poly(P([[22, -2], [32, .8], [21, 2]]), hex('#e5482f'));
    plume(near, W1);
  }
}

// ── 3. the whale: your light, and fifty years ───────────────────────
const DEEP = stops([[0, '#1f5868'], [50, '#17495c'], [130, '#0f3249'], [230, '#0a2035'], [320, '#071524']]), BLACK = stops([[0, '#050c18'], [50, '#040a14'], [130, '#040811'], [230, '#03060d'], [320, '#02050a']]);
const SKIN = ramp(['#141a26', '#26303f', '#3d4b5b', '#5e707c', '#8c9ea4', '#c0cbc8']), BONE = ramp(['#3a3f46', '#6f7470', '#a9aa98', '#ddd9bd', '#fffbe3']), SILT = ramp(['#0c1220', '#1c2433', '#343b46', '#56594f', '#837d66']);
const LIFE = ['#35e8d8', '#ffd75a', '#ff7d9c', '#a6e85a', '#8d9bff'].map(hex);
export class Whale {
  cap = 'whale'; done = false; t = 0; d = 0; life = 0; lamp = { x: 90, y: 330, on: 0 }; silt = [];
  body = u => { const f = clamp(sin(PI * clamp(u * .95 + .008))) ** .5; return [23 * f * (1 - u * .72), 21 * f * (1 - u * .72)]; };
  step(dt, ptr, say) {
    this.t += dt; const L = this.lamp; L.on = clamp(L.on + (ptr?.down ? dt * 2 : -dt)); if (ptr?.down) { L.x += (ptr.x - L.x) * min(1, dt * 6); L.y += (ptr.y - L.y) * min(1, dt * 6); }
    if (ptr?.down && this.d < 1) { const was = this.d; this.d = min(1, this.d + dt * .34); if (was < .3 && this.d >= .3) say('whale'); if (this.d == 1) { this.cap = 'stay'; say('land'); for (let i = 0; i < 90; i++) this.silt.push({ x: 30 + hash(i, 1) * 124, y: 252, vx: (hash(i, 2) - .5) * 60, vy: -hash(i, 3) * 40, a: 1 + hash(i, 4) }); } }
    if (this.d == 1 && ptr?.down && this.life < 1) { const was = this.life; this.life = min(1, this.life + dt * .3); for (let i = 1; i < 7; i++) if (was < i / 7 && this.life >= i / 7) say('life' + i); if (this.life == 1) { this.done = true; say('town'); } }
    for (const s of this.silt) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt; s.vy *= 1 - 1.2 * dt; s.a -= dt * .5; } this.silt = this.silt.filter(s => s.a > 0);
  }
  draw(b) {
    const t = this.t, d = ease(this.d), k = ease(this.life); b.sky(blend(DEEP, BLACK, d));
    if (d < .9) for (let y = TOP; y < 210; y++) for (let x = 0; x < W; x++) { const s = noise((x + y * .34) / 13 + t * .15, 4) * noise((x + y * .3) / 5 - t * .1, 9); if (s > .3 + y / 480 + bay(x, y) * .16) b.tint(x, y, hex('#8fd0cc'), .3 * (1 - d) * (1 - y / 230)); } // shafts of day
    if (d < .3) for (let x = 0; x < W; x++) b.px(x, TOP + 1 + 2 * noise(x / 6 + t * 2, 1) - d * 40, hex('#b9d8cc'));
    const floorY = 330 - 90 * span(this.d, .55, 1), cx = 92, cy = 150 + 26 * sin(d * PI) * .6 + (floorY - 28 - 150) * ease(span(this.d, .6, 1)), tilt = .26 * (1 - d) + .1 * sin(t * .6) * (1 - d);
    for (let x = 0; x < W; x++) { const h = floorY + 3 * noise(x / 15, 2) + 2 * noise(x / 5, 8); for (let y = max(TOP, round(h)); y < H; y++) b.d[at(x, y)] = pick(SILT, .95 - (y - h) / 60 + (noise(x / 4, y / 2) - .5) * .5, bay(x, y)); }
    this.beast(b, cx, cy, tilt, k);
    // your light: everything outside it falls to the dark, in steps
    const L = this.lamp, amb = 1 - .7 * d;
    for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const r = far(x - L.x, y - L.y), f = clamp(1.16 - r / 92) * ease(L.on) * 1.25, v = min(1.3, amb * .9 + f * (1.1 - amb * .5)), i = at(x, y); b.d[i] = mul(b.d[i], floor(v * 7 + bay(x, y)) / 7); if (f > .5) b.d[i] = mix(b.d[i], hex('#ffe9b8'), (f - .5) * .12); }
    for (const s of this.silt) b.tint(s.x, s.y, SILT[4], min(1, s.a) * .8);
    for (let i = 0; i < 70; i++) { const sp = 5 + hash(i, 3) * 9 + (this.d < 1 && L.on ? 60 * (.4 + hash(i, 4)) : 0); this.off ??= []; this.off[i] = (this.off[i] ?? TOP + hash(i, 5) * ROWS) - sp / 30; if (this.off[i] < TOP) this.off[i] += ROWS; if (this.off[i] < floorY) b.tint(hash(i, 6) * W + 3 * sin(t + i), this.off[i], hex('#cfe5e0'), .25 + hash(i, 7) * .5); }
    this.town(b, cx, floorY, k);
  }
  beast(b, cx, cy, tilt, k) {
    const N = 132, rib = u => [cx - 74 + u * N, cy + (u - .42) * -N * tilt + 5 * u * u];
    const put = (x, y, c, u) => { if (hash(round(x * 1.7), round(y * 1.3) + 400) * .8 + abs(u - .4) * .3 > k * 1.35 - .12) b.px(x, y, c); };
    if (k > .06) { // bones, waiting inside
      for (let u = .24; u < .97; u += .034) { const [x, y] = rib(u); b.disc(x, y - 1, 2.3 - u, pick(BONE, .8, .4)); b.px(x, y - 4 + u * 2, BONE[3]); }
      for (let i = 0; i < 11; i++) { const u = .27 + i * .033, [x, y] = rib(u), r = 30 - abs(i - 4) * 2; for (let a = 0; a <= 1; a += .03) { const X = x - 5 + sin(a * PI) * 9 - a * 3, Y = y - 10 - 5 * sin(a * PI) + a * (r + 5); b.px(X, Y + 1, BONE[floor(3.9 - a * 2.5)]); b.px(X + 1, Y + 1, BONE[1]); } }
      if (k > .3) { const [hx, h0] = rib(0), hy = h0 + 16; b.poly([[hx, hy + 6], [hx + 16, hy - 3], [hx + 32, hy - 12], [hx + 38, hy - 3], [hx + 34, hy + 5], [hx + 16, hy + 6]], (x, y) => pick(BONE, .9 - (y - hy + 8) / 20, bay(x, y))); b.line(hx + 1, hy + 14, hx + 34, hy + 8, BONE[2], 2); b.disc(hx + 30, hy - 3, 2, INK); }
    }
    if (k > .95) return;
    const [tx, ty] = rib(.985); const fl = [[tx - 6, ty - 2], [tx + 9, ty - 15], [tx + 20, ty - 17], [tx + 13, ty - 3], [tx + 18, ty + 9], [tx + 8, ty + 7]]; b.poly(fl, (x, y) => hash(x, y + 9) > k * 1.2 ? pick(SKIN, .55 - (y - ty) / 50, bay(x, y)) : b.get(x, y));
    for (let i = 0; i <= N; i += .5) { const u = i / N, [x, y] = rib(u), [up, dn] = this.body(u), mouth = y + 5 - u * 22 + (u > .2 ? 9 : 0);
      for (let v = -up; v <= dn; v++) { const s = (v + up) / (up + dn); let q = .74 - s * .5 + (noise(x / 7, (y + v) / 5) - .5) * .2; if (s < .1) q += .24; if (u < .46 && s > .56) q = (floor(v) % 3 ? .82 : .3) - (s - .56) * .5; if (u < .25 && abs(y + v - mouth) < .8) q = .02; if (hash(round(x), round(v) + 77) > .975 && u < .4) q = 1; put(x, y + v, pick(SKIN, q, bay(round(x), round(y + v))), u); } }
    const [ex, ey] = rib(.215); if (k < .3) { b.px(ex, ey + 2, INK); b.px(ex + 1, ey + 2, INK); b.px(ex, ey + 1, SKIN[5]); }
    const [fx, fy] = rib(.33), w = 4 * sin(this.t * .8) * (this.d < 1); if (k < .5) b.poly([[fx - 5, fy + 9], [fx + 7, fy + 8], [fx + 22, fy + 25 + w], [fx + 20, fy + 30 + w], [fx + 7, fy + 22 + w / 2]], (x, y) => pick(SKIN, .52 - (y - fy - 8) / 60, bay(x, y)));
  }
  // what moves in: every light down here is alive
  spots() { return Array.from({ length: 46 }, (_, i) => [14 + hash(i, 31) * 154, 5 + hash(i, 32) ** 1.6 * 58, i]); }
  town(b, cx, fy, k) {
    const t = this.t; for (const [x, h, i] of this.spots()) { const g = ease(span(k, .12 + (i % 9) * .07, .4 + (i % 9) * .07)); if (!g) continue; const c = LIFE[i % 5], y = fy + 3 + (i % 5) * 9, n = h * g;
      for (let j = 0; j < n; j++) b.px(x + sin(t * 1.2 + i + j * .14) * j * .12, y - j, mul(c, .3 + .4 * j / n)); const X = x + sin(t * 1.2 + i + n * .14) * n * .12, Y = y - n; b.glow(X, Y, 8 * g, c, .55); if (i % 3) b.disc(X, Y, 1.4, c); else for (let a = -2; a <= 2; a++) b.line(X, Y, X + a * 1.8, Y - 4 + abs(a), c); b.px(X, Y - 1, hex('#fff8e0')); }
    for (let i = 0; i < 4; i++) { const g = ease(span(k, .45 + i * .1, .85 + i * .05)); if (!g) continue; const x = 26 + i * 43 + 5 * sin(t * .5 + i * 2), y = 74 + (i * 47) % 80 + 6 * sin(t * .9 + i) + 40 * (1 - g), c = LIFE[[0, 2, 4, 0][i]], r = 7 + i % 2 * 3, p = 1 + .12 * sin(t * 2.4 + i); b.glow(x, y, r * 2.8, c, .4 * g);
      for (let yy = -r; yy <= 1; yy++) for (let xx = -r * p; xx <= r * p; xx++) if ((xx / r / p) ** 2 + (yy / r) ** 2 < 1) b.tint(x + xx, y + yy, c, (.25 + .6 * floor(((xx / r) ** 2 + (yy / r) ** 2) * 3 + bay(round(xx + 50), round(yy + 50))) / 3) * g);
      for (let a = -2; a <= 2; a++) for (let j = 0; j < r * 2.2; j++) if ((j + a) % 3) b.tint(x + a * r * .36 + sin(t * 2 + j * .3 + a) * 1.6, y + 2 + j, c, .7 * g * (1 - j / r / 2.3)); }
  }
}

// ── 4. the stars: draw the dipper, and it points ────────────────────
export const NIGHT = stops([[0, '#070a1c'], [110, '#0d1233'], [210, '#1b1c4a'], [280, '#33275f'], [320, '#4a3170']]);
export class Stars {
  cap = 'north'; done = false; t = 0; got = 0; found = 0; seen = 0;
  constructor() { this.base = new Buf(); this.sky(this.base, NIGHT); }
  sky(b, st) { b.sky(st); for (let y = TOP; y < H; y++) for (let x = 0; x < W; x++) { const a = (x - 90) * .8 + (y - 150) * .42, m = clamp(1 - abs(a + 26 * (noise(x / 30, y / 30) - .5)) / 46), n = noise(x / 11, y / 11) * .6 + noise(x / 4, y / 4) * .4; const v = m * n * 1.5; if (v > .3) b.tint(x, y, v > .8 ? hex('#d9c0e6') : hex('#6d5aa8'), .42 * floor(clamp(v - .3) * 5 + bay(x, y)) / 4); if (hash(x, y) > .9962 - m * .012) b.px(x, y, mix(hex('#7f86c8'), hex('#fff4dc'), hash(y, x))); } }
  // the bowl's two pointers are the last two stars drawn
  static pts = [[20, 236], [44, 226], [64, 212], [84, 200], [90, 226], [126, 224], [120, 194]];
  step(dt, ptr, say) {
    this.t += dt; const P = Stars.pts; if (ptr?.down && this.got < 7) { const q = P[this.got]; if (hypot(ptr.x - q[0], ptr.y - q[1]) < 13) { this.got++; say('star' + this.got); } this.tip = ptr; } else this.tip = null;
    if (this.got == 7) { this.seen += dt; if (!this.found && this.seen > .5) { this.found = .001; say('north'); } }
    if (this.found) { this.found = min(1, this.found + dt * .8); if (this.found == 1) this.done = true; }
  }
  draw(b) {
    b.copy(this.base); const t = this.t, P = Stars.pts, G = hex('#ffd75a');
    for (let i = 0; i < 60; i++) if (sin(t * (1 + hash(i, 1) * 2) + i) > .5) b.px(hash(i, 2) * W, TOP + hash(i, 3) * ROWS, hex('#fff8e8'));
    const m = (t * .09) % 1; if (m < .12) for (let k = 0; k < 26; k++) b.tint(24 + m * 900 - k, 34 + m * 300 - k * .33, hex('#ffffff'), 1 - k / 26);
    for (let i = 1; i < this.got; i++) this.join(b, P[i - 1], P[i], G); if (this.got == 7) this.join(b, P[6], P[3], G); if (this.tip && this.got && this.got < 7) this.join(b, P[this.got - 1], [this.tip.x, this.tip.y], mul(G, .6));
    P.forEach(([x, y], i) => this.star(b, x, y, i < this.got ? 1 : .45 + .15 * sin(t * 3 + i), i < this.got ? G : hex('#c7d2ff')));
    const c = P[6], f = ease(this.found), N = this.north(); if (f) { const x = c[0] + (N[0] - c[0]) * f, y = c[1] + (N[1] - c[1]) * f; for (let k = 0; k < 1; k += .03) b.px(c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, hex('#8ff5e8')); }
    this.star(b, N[0], N[1], .7 + (this.found == 1 ? 1.5 + .2 * sin(t * 4) : 0), this.found == 1 ? hex('#8ff5e8') : hex('#c7d2ff'));
  }
  north() { const a = Stars.pts[5], c = Stars.pts[6]; return [c[0] + (c[0] - a[0]) * 4.4, c[1] + (c[1] - a[1]) * 4.4]; }
  join(b, p, q, c) { const n = hypot(q[0] - p[0], q[1] - p[1]); for (let i = 5; i < n - 5; i++) { b.tint(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, c, i % 2 ? .95 : .5); } }
  star(b, x, y, s, c) { b.glow(x, y, 6 + 9 * s, c, .5 * min(1, s)); const r = round(1 + 3 * s); for (let i = -r; i <= r; i++) { b.tint(x + i, y, hex('#ffffff'), 1 - abs(i) / (r + 1)); b.tint(x, y + i, hex('#ffffff'), 1 - abs(i) / (r + 1)); } b.rect(x - 1, y - 1, 2 + (s > .5), 2 + (s > .5), hex('#ffffff')); }
}

// ── 5. the cairn: find where it balances, and the morning comes ─────
const DARK = stops([[0, '#4a3170'], [70, '#5b3a78'], [130, '#7c4a7e'], [176, '#a75f7c'], [214, '#cf7f78']]), DAWN = stops([[0, '#4f86b0'], [70, '#8fb4c0'], [130, '#f0cfa4'], [176, '#ffbe82'], [214, '#fff0b8']]);
const ROCK = ramp(['#1d1a26', '#35313d', '#544d55', '#7b7170', '#a79b8c', '#d8cbb0']);
export class Cairn {
  cap = 'stone'; done = false; t = 0; sun = 0; held = null; fly = 0; wob = 0;
  stack = [[92, 266, 34, 13, 3], [90, 246, 27, 10, 8], [93, 230, 22, 9, 5], [91, 215, 17, 8, 11]]; // x, y, half width, half height, seed
  constructor(mem) { this.before = mem?.n || 0; this.last = { x: 30, y: 262, w: 12, h: 8, vy: 0, rest: true }; }
  keep() { return { n: this.before + 1 }; }
  step(dt, ptr, say) {
    this.t += dt; const s = this.last, top = 199;
    if (!s.set) {
      if (ptr?.down && (this.held || hypot(ptr.x - s.x, ptr.y - s.y) < 24)) { if (!this.held) say('lift'); this.held = true; s.rest = false; s.vy = 0; s.x += (ptr.x - s.x) * min(1, dt * 9); s.y += (min(ptr.y, abs(s.x - 91) < 34 ? 188 : 262) - s.y) * min(1, dt * 9); }
      else { this.held = false; if (!s.rest) { s.vy += 420 * dt; s.y += s.vy * dt; const off = s.x - 91;
        if (abs(off) < 9 && s.y >= top) { s.y = top; s.set = true; this.wob = 1; say('stone'); } else if (abs(off) < 36 && s.y >= top + abs(off) * .7) { s.x += Math.sign(off) * 90 * dt; s.vy = 30; } else if (s.y >= 262) { s.y = 262; s.rest = true; say('miss'); } } }
    } else { this.wob = max(0, this.wob - dt * 1.1); if (!this.wob) { if (!this.sun) say('dawn'); this.sun = min(1, this.sun + dt * .3); this.fly += dt; if (this.sun > .55) this.done = true; s.x += (91 - s.x) * dt; } }
  }
  draw(b) {
    const d = ease(this.sun), t = this.t; b.sky(blend(DARK, DAWN, d));
    if (d < 1) for (let i = 0; i < 90; i++) { const y = TOP + hash(i, 2) * (130 - TOP); if (hash(i, 4) > d && y / 150 < hash(i, 5)) b.tint(hash(i, 1) * W, y, hex('#fff4dc'), (.5 + .4 * sin(t * 2 + i)) * (1 - d)); }
    const sy = 216 - 62 * d; b.glow(91, sy, 40 + 90 * d, hex('#fff0b0'), .25 + .7 * d); if (d > .02) b.disc(91, sy, 21, hex('#fffbe0'));
    for (let k = 0; k < 4; k++) { const c = mix([hex('#8a5a80'), hex('#694a72'), hex('#4b3a5f'), hex('#33294a')][k], [hex('#e9b48f'), hex('#c08f86'), hex('#836e78'), hex('#4f5560')][k], d);
      for (let x = 0; x < W; x++) { const h = 206 + k * 9 - (22 - k * 3) * noise(x / (40 - k * 5) + k * 7, k + 3) - 4 * noise(x / 9, k); for (let y = round(h); y < 270; y++) b.d[at(x, y)] = pick([c, mix(c, hex('#ffe6bd'), .25 + .3 * d)], (y - h) / 22 - .1, bay(x, y)); } }
    for (let y = 226; y < 247; y++) for (let x = 0; x < W; x++) { const f = noise(x / 26 - t * .12, y / 5) - abs(y - 237) / 17; if (f > .12 + bay(x, y) * .3) b.tint(x, y, mix(hex('#a98aa8'), hex('#fff0cf'), d), .6); } // mist
    const G = [ramp(['#0f0d18', '#1c1826', '#2f2736', '#4a3c46']), ramp(['#251f22', '#4a3a30', '#7d5a38', '#d08f4c'])];
    for (let x = 0; x < W; x++) { const h = 262 - 5 * sin(x / 34 + .2) + 4 * noise(x / 9, 6); for (let y = round(h); y < H; y++) { const q = 1.02 - (y - h) / 46 + (noise(x / 5, y / 3) - .5) * .6; b.d[at(x, y)] = mix(pick(G[0], q, bay(x, y)), pick(G[1], q, bay(x, y)), d); } if (hash(x, 9) > .5) b.line(x, h, x + 2 * sin(t * 1.5 + x), h - 2 - hash(x, 10) * 5, mix(G[0][2], G[1][3], d)); }
    for (let i = 0; i < min(5, this.before); i++) { const x = [164, 14, 176, 126, 52][i], y = [252, 253, 256, 254, 252][i]; [[7, 3], [5, 3], [3.4, 2.4], [2.2, 1.8]].forEach(([w, h], j) => this.rock(b, x + sin(i * 3 + j * 2) * .8, y - [0, 5, 9.5, 13][j], w, h, i * 7 + j, d)); } // the ones you left
    this.person(b, 146, 263, d);
    const w = sin(t * 17) * this.wob * 1.6; this.stack.forEach(([x, y, a, h, s], i) => this.rock(b, x + w * i * .25, y, a, h, s, d)); const s = this.last; this.rock(b, s.x + w, s.y, s.w, s.h, 17, d);
    if (!s.set) for (let y = 150; y < 192; y += 4) b.tint(91, y, hex('#ffffff'), this.held ? .5 : .16);
    if (d > .15) for (let i = 0; i < 9; i++) { const u = this.fly, x = 150 - u * 34 + hash(i, 3) * 46, y = 196 - u * 11 - hash(i, 4) * 30, f = sin(t * 9 + i * 2) * 3; b.line(x - 4, y - f, x, y, INK); b.line(x, y, x + 4, y - f, INK); }
  }
  rock(b, cx, cy, a, h, s, d) {
    for (let y = -h; y <= h; y++) { const v = y / h, half = a * (1 - abs(v) ** 2.6) ** .5 * (1 + .1 * sin(s + y * .5)); for (let x = -half; x <= half; x++) { const u = x / a, crack = abs(noise((x + s * 9) / 9, (y + s * 5) / 4) - .5) < .025; let q = .5 - v * .42 - u * .12 * (1 - d) + (noise((x + s * 7) / 3, (y + s) / 2) - .5) * .36 - (crack ? .3 : 0); let c = mul(pick(ROCK, q, bay(round(cx + x), round(cy + y))), .62 + .38 * d); if (half - abs(x) < 1.6 && v < .5 || y < -h + 1.5) c = mix(c, hex('#ffe0a0'), .15 + .75 * d); if (hash(round(x + s * 31), round(y / 2)) > .93 && v < 0) c = mix(c, hex('#a7ab5e'), .6); b.px(cx + x, cy + y, c); } }
  }
  person(b, x, y, d) { const C = mix(hex('#1c1728'), hex('#8e3b34'), d * .8), rim = mix(hex('#8a5a80'), hex('#ffe0a0'), d); b.rect(x - 3, y - 10, 3, 11, INK); b.rect(x + 1, y - 10, 3, 11, INK); b.poly([[x - 5, y - 9], [x - 4, y - 21], [x + 4, y - 21], [x + 6, y - 9]], C); b.disc(x, y - 24, 3, mix(INK, hex('#d9a27e'), d * .8)); b.rect(x - 3, y - 28, 7, 3, mix(INK, hex('#4a7d88'), d)); b.line(x - 5, y - 9, x - 4, y - 21, rim); b.line(x - 3, y - 27, x - 3, y - 22, rim); b.rect(x + 4, y - 20, 4, 9, mix(INK, hex('#54705a'), d)); }
}
