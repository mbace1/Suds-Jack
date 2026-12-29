// game.js — the rules, on the CPU. No body has a health bar: a body is as strong as the jelly that is left round its heart.
import { Slime, ST, SHOTS, BODIES, POOL, FLOOR } from './sim.js?v=1';
import { BALLS } from './look.js?v=1';
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len: (a) => Math.hypot(...a), mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t) };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const BIG_AT = 48000, SMALL = 8, ROOM = 5600, MAX = BIG_AT + 114000, DECK_Y = 7;
export const T = {   // everything worth turning
  speed: 46, grip: 14, dashV: 150, dashT: 0.17, dashWait: 0.75, fire: 14, shotV: 280, shotE: 850, hits: 3, safe: 1.4, touch: 26,
  big: { mu: 12000, squeeze: 5200, jump: 23, run: 30, wait: 1.15, heal: 0.55, crawl: 260, heart: 6, r: 3.2 }, small: { mu: 6000, squeeze: 3400, jump: 36, run: 24, wait: 0.5, heal: 0.8, crawl: 200, heart: 3, r: 1.5 },
};
const box = (h, r) => (x, y, z) => { const a = Math.abs(x) - h[0] + r, b = Math.abs(y) - h[1] + r, c = Math.abs(z) - h[2] + r; return r - Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) - Math.min(Math.max(a, b, c), 0); };
const KINDS = [   // four small jellies: their colour, their shape, where the eyes and the heart sit
  { kind: 1, half: [6, 4.6, 6], shape: (x, y, z) => { const q = Math.hypot(x, (y + 4.6) * 0.66, z); return Math.min(6 - q, y + 4.6); }, eyes: [-2.1, 0.2, 4], heart: [0, -1.6, 0], run: 1.15 },
  { kind: 4, half: [4.4, 4.4, 4.4], shape: box([4.4, 4.4, 4.4], 1.3), eyes: [-1.8, 1.2, 3.6], heart: [0, -0.4, 0], run: 1 },
  { kind: 2, half: [4.6, 6.4, 4.6], shape: (x, y, z) => { const r = 4.5 - (y + 6.4) * 0.13 + Math.cos(Math.atan2(z, x) * 8) * 0.22; return Math.min(r - Math.hypot(x, z), y + 6.4, 6.4 - y); }, eyes: [-1.5, 2.6, 2.9], heart: [0, -1, 0], run: 0.7 },
  { kind: 3, half: [6.6, 6.6, 2.9], shape: (x, y, z) => 2.8 - Math.hypot(Math.hypot(x, y) - 3.8, z), eyes: [-1.6, 4, 2.2], heart: [0, -3.8, 0], run: 1.3 },
];
const H = 12, NESTS = [[0, -1.5, 0], [-5.5, -5, -4.5], [5.5, -4.5, -4], [5, 3.5, -4.5], [-5, 3.5, -4], [0, -5.5, 4.5], [0, 1, -6]];   // the places a heart can hide
export class Game {
  constructor(sim, ev = () => {}) {
    this.sim = sim; this.ev = ev; this.balls = new Float32Array(BALLS * 8); const t = (b, k, h) => { const [ex, ey, ez] = k.eyes, q = k.kind === 0 ? 2 : 1.1; return [{ id: b * 3, at: [ex, ey, ez], r: q }, { id: b * 3 + 1, at: [-ex, ey, ez], r: q }, { id: b * 3 + 2, at: k.heart, r: h }]; };
    this.bigK = { kind: 0, half: [H, H, H], shape: box([H, H, H], 2.6), eyes: [-5, 5, 10], heart: [0, -1.5, 0], run: 1 };
    const n3 = (x, y, z) => { const c = Math.sin(x * 1.31 + y * 0.7) * Math.sin(y * 1.13 - z * 0.9) * Math.sin(z * 1.27 + x * 0.6); return c > 0.55 ? 0.95 : Math.random() * 0.6; };   // small cloudy pockets
    this.tpl = []; for (let i = 0; i < SMALL; i++) { const k = KINDS[i % 4]; this.tpl[i + 1] = Slime.make({ gap: sim.gap, room: ROOM, body: i + 1, kind: k.kind, half: k.half, shape: k.shape, tracks: t(i + 1, k, 1.1) }); }
    const nests = NESTS.map((n, i) => ({ id: 30 + i, at: n, r: 1.6 })); this.tpl[0] = Slime.make({ gap: sim.gap, room: MAX - BIG_AT, body: 0, kind: 0, half: this.bigK.half, shape: this.bigK.shape, tracks: [...t(0, this.bigK, 1.6).slice(0, 2), ...nests], noise: n3 });
    this.reset();
  }
  reset() {
    this.b = Array.from({ length: BODIES }, (_, i) => ({ i, on: false, dying: 0, vel: [0, 0, 0], n: 0, n0: 1, t: 0, phase: 'wait', hearts: 0, seenHits: 0, flinch: 0, eyes: [], heart: null, yaw: 0, land: 0 }));
    this.sim.bodies.forEach((b) => Object.assign(b, { com: [0, -50, 0], reach: 0, acc: [0, 0, 0], squeeze: 0, alive: 0, heal: 0, crawl: 0 })); for (let i = 0; i < BODIES; i++) this.sim.setHeart(i, null);
    this.sim.dev.queue.writeBuffer(this.sim.ps, 0, new Float32Array(Math.max(1, this.sim.count) * 32)); this.sim.count = 0;
    this.hero = { x: [74, FLOOR + 3.4, 74], v: [0, 0, 0], face: [0, 0, -1], dash: 0, dashWait: 0, dashDir: [0, 0, -1], safe: 0, hits: T.hits, goo: 0, slow: 1, cool: 0, fired: 0 };
    this.shots = []; this.time = 0; this.beat = 'title'; this.beatT = 0; this.kills = 0; this.drained = 0; this.shake = 0; this.over = null; this.queue = []; this.calm = 0;
  }
  setBeat(b) { this.beat = b; this.beatT = 0; this.ev('beat', b); }
  spawn(i, x, z, y = i ? 34 : 31, vy = i ? -30 : -50) {
    const k = i ? KINDS[(i - 1) % 4] : this.bigK, p = i ? T.small : T.big, b = this.b[i], c = [x, y, z];
    this.sim.place(this.tpl[i], i ? (i - 1) * ROOM : BIG_AT, c, [0, vy, 0]); Object.assign(b, { on: true, dying: 0, n: this.tpl[i].n, n0: this.tpl[i].n, t: 0, phase: 'fall', hearts: p.heart, flinch: 0, slip: 0, nest: 0, from: null, seenHits: 0, born: this.sim.time, up: true, vel: [0, vy, 0], heart: [c[0] + k.heart[0], c[1] + k.heart[1], c[2]], eyes: [], k, p, h: k.half[1] });
    Object.assign(this.sim.bodies[i], { com: c, reach: Math.hypot(...k.half) * 1.12, acc: [0, 0, 0], squeeze: 0, mu: p.mu, alive: 1, heal: p.heal, crawl: p.crawl }); this.sim.setHeart(i, null); this.ev('spawn', { i, x, z });
  }
  // what the GPU tells us, a frame or two late
  read(st) {
    if (!st) return; const { n, com } = st, late = Math.min(0.1, this.sim.time - st.time);
    this.hero.load = n[ST.load] * this.sim.weight; this.hero.touch = n[ST.load + 4] * this.sim.weight; this.hero.push = [n[ST.load + 1], n[ST.load + 3]];
    for (const b of this.b) {
      if (!b.on) continue; const o = ST.body + b.i * 8, k = n[o]; b.all = n[o + 7]; if (this.sim.time - st.time < 0 || st.time < b.born) continue;
      if (k > 30 && !b.dying) { b.n = k; b.vel = [4, 5, 6].map((q) => n[o + q] / k / 8); this.sim.bodies[b.i].com = [0, 1, 2].map((q) => com[b.i][q] + n[o + 1 + q] / k / 64 + b.vel[q] * late); }
      const tr = (t) => { const a = ST.track + t * 4, m = n[a]; return m > 1 ? [n[a + 1] / m / 256 + b.vel[0] * late, n[a + 2] / m / 256 + b.vel[1] * late, n[a + 3] / m / 256 + b.vel[2] * late] : null; };
      const e0 = tr(b.i * 3), e1 = tr(b.i * 3 + 1); b.eyes = [e0 ?? (b.dying ? b.eyes[0] : null), e1 ?? (b.dying ? b.eyes[1] : null)]; let h;
      if (b.i) h = tr(b.i * 3 + 2); else { b.nests = NESTS.map((_, i) => { const a = ST.track + (30 + i) * 4; return n[a] * this.sim.weight > 34 ? tr(30 + i) : null; }); h = b.nests[b.nest ?? 0] ?? null; if (!h && !b.dying && b.slip <= 0) this.slip(b); if (h && b.slip > 0 && b.from) { const u = 1 - b.slip / 0.8, k = u * u * (3 - 2 * u); h = V.mix(b.from, h, k); } }
      if (h) b.heart = h; if (!b.dying && !b.up) this.sim.setHeart(b.i, b.heart, b.slip > 0 ? 0 : b.p.r);
      const hh = n[ST.heart + b.i * 5 + 4]; if (hh > b.seenHits && !b.dying) { this.heartHit(b, hh - b.seenHits); } b.seenHits = hh; if (!b.dying && k < b.n0 * 0.12 && !b.up) this.kill(b);
    }
    this.shots = []; for (let i = 0; i < SHOTS; i++) { const s = st.shots.subarray(i * 8, i * 8 + 8); if (s[3] > 0) this.shots.push({ x: [s[0] + s[4] * late, s[1] + s[5] * late, s[2] + s[6] * late], v: [s[4], s[5], s[6]], e: s[3] }); }
    let hit = 0; for (let i = 0; i < SHOTS; i++) hit += n[i]; if (hit) this.ev('wet', hit);
  }
  slip(b) { const h = this.hero.x; let best = -1, s = -1e9; (b.nests ?? []).forEach((x, i) => { if (!x || i === b.nest) return; const v = Math.hypot(x[0] - h[0], x[2] - h[2]) + Math.random() * 4; if (v > s) { s = v; best = i; } }); if (best < 0) return; b.from = b.heart; b.nest = best; b.slip = 0.8; this.sim.setHeart(b.i, b.heart, 0); this.ev('slip', b.i); }
  heartHit(b, k) { b.hearts -= b.i ? k : 1; if (!b.i && b.hearts > 0) this.slip(b); b.flinch = 0.28; this.shake = Math.max(this.shake, b.i ? 0.3 : 0.8); this.ev('heart', { i: b.i, left: b.hearts }); if (b.hearts <= 0) this.kill(b); }
  kill(b) {
    b.dying = 0.001; this.kills++; const s = this.sim.bodies[b.i]; s.alive = -1; s.heal = b.i ? 2.6 : 6; s.acc = [0, 0, 0]; s.squeeze = 0; this.sim.setHeart(b.i, null); this.shake = Math.max(this.shake, b.i ? 0.45 : 1.4); this.ev('burst', { i: b.i, x: s.com });
    if (!b.i) this.setBeat('drain');
  }
  brain(b, dt) {
    const s = this.sim.bodies[b.i], h = this.hero, p = b.p; b.t += dt; s.acc = [0, 0, 0]; s.squeeze = 0; b.flinch = Math.max(0, b.flinch - dt); b.slip = Math.max(0, (b.slip ?? 0) - dt);
    if (b.dying) { b.dying += dt; s.alive = -1 - b.dying * (b.i ? 18 : 6.5); if (b.dying > (b.i ? 5 : 9)) b.on = false; return; }
    const d = [h.x[0] - s.com[0], h.x[2] - s.com[2]], l = Math.hypot(...d) || 1, low = s.com[1] < FLOOR + b.h * 1.25, want = Math.atan2(d[0], d[1]);
    if (b.flinch > 0) { s.squeeze = p.squeeze * 1.5 * Math.sin(b.flinch * 22); return; }
    if (b.phase === 'fall') { if ((low && b.vel[1] > -6) || b.t > 1.8) { b.phase = 'wait'; b.t = 0; b.up = false; this.shake = Math.max(this.shake, b.i ? 0.12 : 0.7); this.ev('land', { i: b.i, x: s.com }); } }
    else if (b.phase === 'wait') { if (b.vel[1] > 4) s.acc = [-b.vel[0] * 5, -b.vel[1] * 9, -b.vel[2] * 5];   // it lands heavy: the wobble stays, the bounce goes
      if (b.t > p.wait * (this.beat === 'title' ? 99 : 1) * (0.8 + 0.4 * ((b.i * 7) % 5) / 4)) { b.phase = 'squeeze'; b.t = 0; this.ev('squeeze', b.i); } }
    else if (b.phase === 'squeeze') { s.squeeze = p.squeeze * Math.min(1, b.t / 0.18); if (b.t > (b.i ? 0.26 : 0.42)) { b.phase = 'jump'; b.t = 0; b.dir = [d[0] / l, d[1] / l]; b.go = Math.min(1, l / 26); this.ev('jump', b.i); } }
    else if (b.phase === 'jump') { const a = 0.09, u = p.run * b.k.run * b.go; s.acc = [b.dir[0] * u / a, p.jump / a, b.dir[1] * u / a]; if (b.t > a) { b.phase = 'fall'; b.t = 0; } }
    // it turns to look at you: a twist about its own middle is left to the material; only the eyes look
    b.yaw = want;
  }
  step(dt, input) {
    const h = this.hero, s = this.sim; this.time += dt; this.beatT += dt; this.shake *= Math.exp(-dt * 7); const free = this.beat !== 'title' && !this.over;
    // the hero
    let m = free ? input.move : [0, 0]; const ml = Math.hypot(...m); if (ml > 1) m = [m[0] / ml, m[1] / ml]; const load = h.load ?? 0; h.slow = 1 / (1 + Math.max(0, load - 60) / 420);
    h.dashWait = Math.max(0, h.dashWait - dt); h.safe = Math.max(0, h.safe - dt); h.cool -= dt;
    if (free && input.dash && h.dashWait <= 0) { h.dash = T.dashT; h.dashWait = T.dashWait; const a = ml > 0.2 ? m : [h.face[0], h.face[2]], l = Math.hypot(...a) || 1; h.dashDir = [a[0] / l, 0, a[1] / l]; this.ev('dash'); }
    if (h.dash > 0) { h.dash -= dt; h.v = [h.dashDir[0] * T.dashV, 0, h.dashDir[2] * T.dashV]; if (h.dash <= 0) h.v = h.v.map((v) => v * 0.35); h.safe = Math.max(h.safe, 0.12); }
    else { const g = 1 - Math.exp(-dt * T.grip); h.v[0] += (m[0] * T.speed * h.slow - h.v[0]) * g; h.v[2] += (m[1] * T.speed * h.slow - h.v[2]) * g; }
    for (const [k, a, b] of [[0, POOL.x0, POOL.x1], [2, POOL.z0, POOL.z1]]) { const q = h.x[k] + h.v[k] * dt, c = clamp(q, a + 3.4, b - 3.4); if (c !== q) h.v[k] = 0; h.x[k] = c; }
    h.goo = clamp(h.goo + (load > 60 ? dt * 1.5 : -dt * 0.25), 0, 0.75);
    // who to shoot at: the stick, or the nearest heart
    let aim = input.aim && Math.hypot(...input.aim) > 0.25 ? input.aim : null, tgt = null, best = 1e9; const look = aim ? Math.atan2(aim[0], aim[1]) : 0;
    for (const b of this.b) if (b.on && !b.dying && !b.up && b.heart) { const d = [b.heart[0] - h.x[0], b.heart[2] - h.x[2]], l = Math.hypot(...d), off = aim ? Math.abs(Math.atan2(Math.sin(Math.atan2(d[0], d[1]) - look), Math.cos(Math.atan2(d[0], d[1]) - look))) : 0; const c = l + off * 60; if ((!aim || off < 0.5) && c < best) { best = c; tgt = { b, d, l }; } }
    if (!aim && tgt && input.fire) aim = tgt.d; if (aim && tgt && input.lean) { const l = Math.hypot(...aim), a = Math.atan2(aim[0], aim[1]), w = Math.atan2(tgt.d[0], tgt.d[1]); let e = Math.atan2(Math.sin(w - a), Math.cos(w - a)); if (Math.abs(e) < 0.3) { const k = a + e * 0.6; aim = [Math.sin(k) * l, Math.cos(k) * l]; } }
    if (aim) { const l = Math.hypot(...aim); h.face = [aim[0] / l, 0, aim[1] / l]; } else if (ml > 0.2) h.face = [m[0] / ml, 0, m[1] / ml];
    if (free && aim && input.fire && h.cool <= 0 && h.dash <= 0) {
      h.cool = Math.max(0, h.cool) + 1 / T.fire; h.fired++; const from = [h.x[0] + h.face[0] * 3.8, h.x[1] + 1.2, h.x[2] + h.face[2] * 3.8], up = tgt ? clamp((tgt.b.heart[1] - from[1]) / Math.max(8, tgt.l - 4), -0.25, 0.5) : 0, sp = (Math.random() - 0.5) * 0.05;
      const d = [h.face[0] + h.face[2] * sp, up + (Math.random() - 0.5) * 0.03, h.face[2] - h.face[0] * sp], l = Math.hypot(...d); s.shoot(from, d.map((v) => v / l * T.shotV), T.shotE); this.ev('shot', h.x[0]);
    }
    // jelly that touches you
    if (free && (h.touch ?? 0) > T.touch && h.safe <= 0 && h.dash <= 0) { h.hits--; h.safe = T.safe; const p = h.push ?? [0, 0], l = Math.hypot(...p) || 1; h.v = [-p[0] / l * 90, 0, -p[1] / l * 90]; this.shake = 1; this.ev('hurt', h.hits); if (h.hits <= 0) { this.over = 'lost'; this.beatT = 0; this.ev('lost'); } }
    for (const b of this.b) if (b.on) { this.brain(b, dt); }
    this.script(dt);
    Object.assign(s.p, { hero: h.x, heroV: h.v, dash: h.dash > 0 ? 1 : 0, drain: this.beat === 'drain' ? 150 : 26 });
  }
  get alive() { let n = 0; for (const b of this.b) if (b.on && !b.dying) n++; return n; }
  script(dt) {
    if (this.over) return; const t = this.beatT, q = this.queue;
    if (this.beat === 'title') { if (!this.b[0].on && t > 0.15) this.spawn(0, 84, 40); return; }
    if (this.beat === 'small') { if (!q.length && !this.waves) { this.waves = 1; q.push([0.4, 1, 46, 34], [1.1, 2, 104, 34], [6, 3, 74, 28], [6.15, 4, 36, 60], [6.3, 5, 112, 58], [12, 6, 50, 28], [12.1, 7, 98, 28], [12.2, 8, 74, 26], [13.4, 1, 34, 62], [13.5, 2, 114, 62]); } }
    while (q.length && (t > q[0][0] || (this.alive === 0 && t > 1.2 && q[0][0] - t > 0.6))) { const [, i, x, z] = q[0]; if (this.b[i].on && this.b[i].dying < 2.5) break; q.shift(); if (this.alive === 0 && q.length) { const d = q[0][0] - t; if (d > 1) q.forEach((e) => e[0] -= d - 0.4); } this.spawn(i, x, z); }
    if (this.beat === 'small' && !q.length && this.alive === 0) { this.calm += dt; if (this.calm > 1.1) { this.setBeat('big'); this.waves = 0; this.calm = 0; this.spawn(0, 74, 38); } } else if (this.beat === 'small') this.calm = 0;
    if (this.beat === 'drain' && t > 8.5) { this.over = 'won'; this.beatT = 0; this.ev('won'); }
  }
  start(big) { const intro = this.b[0].on; this.time = 0; this.hero.safe = 1; if (big || intro) { if (!intro) this.spawn(0, 84, 40); this.setBeat('big'); } else this.setBeat('small'); }
  // everything round and hard, for the picture
  scene() {
    let n = 0; const a = this.balls, put = (x, r, l, k) => { if (n < BALLS && x) { a.set([x[0], x[1], x[2], r, l[0], l[1], l[2], k], n * 8); n++; } }, h = this.hero;
    for (const b of this.b) if (b.on && b.k) {
      const f = b.dying ? Math.max(0, 1 - b.dying / 2.4) : 1, r = (b.i ? 1.15 : 2.35) * Math.min(1, f * 3), blink = 1;
      if (this.eyes !== false) for (const e of b.eyes) if (e && f > 0) { const d = V.sub(h.x, e), l = V.len(d) || 1; let k = [d[0] / l * 0.8, d[1] / l * 0.6, d[2] / l * 0.8 + 0.35]; const q = V.len(k); k = k.map((v) => v / q); put([e[0] + k[0] * r * 0.25, Math.max(e[1], FLOOR + 0.4 + r), e[2] + k[2] * r * 0.25], r * blink, k, 0); }
      if (b.heart && f > 0) { const beat = 0.5 + 0.5 * Math.sin(this.time * (b.i ? 9 : 5 + (b.p.heart - b.hearts) * 1.3)); put(b.heart, (b.i ? 1.25 : 2.9) * (0.94 + 0.08 * beat) * (b.dying ? Math.max(0, 1 - b.dying * 2.2) : 1) || 0, [beat + b.flinch * 6, 0, 0], 1); }
    }
    for (const s of this.shots) { const l = V.len(s.v); put(s.x, 0.62, s.v.map((v) => v / l), 2); }
    return { hero: h.safe > 0 && h.dash <= 0 && this.beat !== 'title' && Math.floor(this.time * 14) % 2 && h.hits < T.hits && h.safe > 0.15 ? h.x : h.x, heroR: 3, face: h.face, goo: h.goo, balls: a, n, time: this.time };
  }
}
