// The trailer. One real run of the game, played by a small bot in fixed steps,
// and an edit list over it: which steps are on screen, how fast, from where,
// and what is written over them. Nothing here is staged that the game cannot
// do. `test/film.cjs` renders it to frames and a WAV.
import { Slayer } from './run.js?v=11';
import { SlayerView, BED } from './view.js?v=11';
import { Kit, Conductor } from './sound.js?v=11';
import { react } from './show.js?v=11';
import { PUSHER } from '../pusher.js?v=11';

export const STEP = 1 / 60, FPS = 30;
export const SEED = 2;

export class Bot {
  constructor(seed = SEED) { this.g = new Slayer({ seed }); this.n = 0; this.idle = 0; }
  step() {
    const g = this.g; this.n++;
    if (g.canPull) { if (++this.idle > 40) { this.idle = 0; g.pull(0.5); } }
    if (g.stage === 'fever') g.aim = 0.3 + 0.02 * Math.sin(this.n * 0.01);
    if (g.stage === 'pour') { g.steer(g.token.x / 20 + Math.sin(this.n * 0.03) * 0.25); if (!g.queue.length && g.waitT > 1.2 && this.n % 60 === 0) g.shove(); }
    if (g.stage === 'avalanche' && this.n % 14 === 0) g.tap();
    g.update(STEP); return g.drain();
  }
}
// where everything happens, in steps, before anything is drawn
export function scout(seed = SEED) {
  const b = new Bot(seed), log = []; let end = 0;
  while (b.n < 9000 && !(b.g.stage === 'done' && end++ > 60 * 9)) for (const e of b.step()) log.push({ n: b.n, ...e });
  const all = t => log.filter(e => e.t === t), stage = s => log.find(e => e.t === 'stage' && e.stage === s)?.n;
  return { log, all, stage, total: b.g.total, mult: b.g.mult, token: b.g.tokenOut };
}

const W = PUSHER.HW * BED.S, Z1 = BED.Z + PUSHER.D * BED.S;
const box = (x0, x1, y0, y1, z = 3) => [[x0, y0, z], [x1, y0, z], [x0, y1, z], [x1, y1, z]];
const mixBox = (a, b, u) => a.map((p, i) => p.map((v, k) => v + (b[i][k] - v) * u));

// ── the cut ── from: first step on screen · secs: film seconds · speed
export function edit(S = scout()) {
  const ins = S.all('charge').map(e => e.n), launch = S.all('launch').map(e => e.n), T = S.stage('transform'), F = S.stage('fever'), P = S.stage('pour'), A = S.stage('avalanche'), D = S.stage('done');
  const hang = S.all('hang')[0]?.n ?? A - 60, ups = S.all('start').filter(e => e.up && e.n > F + 200).map(e => e.n);
  const cuts = [
    { from: launch[0] - 78, secs: 2.5, speed: 1, cap: 'Everyone else went home.', at: 'low', fadeIn: 1.4, cam: (v, u) => v.frame(mixBox(box(-46, 50, -20, 112), box(-40, 44, -10, 104), u), 0, 0.22 - u * 0.14) },
    { from: null, secs: Math.max(1.2, (ins[0] - launch[0]) / 60 - 0.25), speed: 1, cap: 'One machine still has power.', at: 'low', cam: (v, u) => v.frame(box(-31, 34, 32, 88), 0, 0.08 - u * 0.05) },
  ];
  for (let i = 1; i < ins.length; i++) cuts.push({ from: ins[i] - 22, secs: i === ins.length - 1 ? 0.9 : 0.85, speed: 1, cap: i === 1 ? 'Feed it.' : null, at: 'low', cam: (v, u) => { const x = [0, -8, 7, 2, 0][i % 5]; return v.frame(box(x - 17 + u * 2, x + 19 - u * 2, 40, 66), 0.05, (i % 2 ? 1 : -1) * 0.16); } });
  cuts.push(
    { from: T + 12, secs: 4.95, speed: 1, cap: null, caps: [[0.15, 1.5, 'Wake it up.', 'low']] },
    { from: F + 30, secs: 1.9, speed: 1, cap: 'It was never just a coin machine.', at: 'low', cam: (v, u) => v.frame(mixBox(box(-33, 37, -50, 104), box(-31, 35, -42, 100), u), 0.02, -0.3 + u * 0.22) },
    { from: (ups[0] ?? F + 400) - 40, secs: 1.6, speed: 1, cap: null, cam: (v, u) => v.frame(box(-14 + u * 3, 17 - u * 3, 56, 82), 0, 0.12) },
    { from: (ups[3] ?? F + 700) - 34, secs: 1.4, speed: 1, cap: 'Raise the multiplier.', at: 'low', cam: (v, u) => v.frame(box(-15, 18, 54, 83), 0.02, -0.16 + u * 0.1) },
    { from: P - 175, secs: 2.5, speed: 1, cap: null, cam: (v, u) => v.frame(mixBox(box(-27, 30, 0, 72), box(-31, 34, -8, 104), u), 0, 0.2 - u * 0.3) },
    { from: P + 70, secs: 2.2, speed: 1.5, cap: 'Then it all pours out.', at: 'top', cam: (v, u) => v.frame([[BED.X - W, BED.Y, BED.Z], [BED.X + W, BED.Y, BED.Z], [BED.X - W, BED.Y, Z1], [BED.X + W, BED.Y, Z1], [BED.X, BED.Y + 25, BED.Z + 4], [BED.X, BED.Y - 14, Z1]], 0.66 - u * 0.1, 0.34 - u * 0.24) },
    { from: Math.max(P + 330, hang - 250), secs: 1.7, speed: 1.5, cap: null, cam: (v, u, g) => { const x = BED.X + g.token.x * BED.S; return v.frame([[x - 20, BED.Y, Z1 + 1], [x + 20, BED.Y, Z1 + 1], [x, BED.Y + 16, Z1 - 24], [x, BED.Y - 9, Z1]], 0.3, -0.42 + u * 0.12); } },
    { from: hang - 20, secs: (A - hang + 20) / 60 / 0.7 - 0.05, speed: 0.7, cap: null, caps: [[0.5, 9, 'Wait for it.', 'top']], cam: (v, u, g) => { const x = BED.X + g.token.x * BED.S, w = 13 - u * 4; return v.frame([[x - w, BED.Y, Z1], [x + w, BED.Y, Z1], [x, BED.Y + 9, Z1 - 5], [x, BED.Y - 8, Z1]], 0.36, 0.3 - u * 0.2); } },
    { from: A - 1, secs: 2.2, speed: 1, cap: null, cam: (v, u) => v.frame([[-33, BED.Y - 36, Z1 + 16], [38, BED.Y - 36, Z1 + 16], [-33, 40, 6], [38, 40, 6]], 0.26, -0.24 + u * 0.1) },
    { from: null, secs: 2.1, speed: 1, cap: 'Every jackpot sets off the next.', at: 'top', cam: (v, u) => v.frame([[BED.X - 24, BED.Y - 40, Z1 + 20], [BED.X + 24, BED.Y - 40, Z1 + 20], [BED.X - 24, BED.Y + 9, Z1], [BED.X + 24, BED.Y + 9, Z1]], 0.12, 0.42 - u * 0.2) },
    { from: D - 110, secs: 2.0, speed: 1, cap: null, cam: (v, u) => v.frame(box(-54, 58, -72, 126), 0.12, -0.2 + u * 0.12) },
    { from: D + 6, secs: 4.2, speed: 1, end: true, cam: (v, u) => v.frame(mixBox(box(-52, 56, -66, 128), box(-60, 64, -74, 134), u), 0.02, 0.06 - u * 0.1) },
  );
  // no cut may start before the one it follows has finished
  let f = 0, at = 0; for (const c of cuts) { c.frames = Math.round(c.secs * FPS); c.f0 = f; f += c.frames; c.from = Math.max(at, c.from ?? at); at = c.from + Math.ceil(c.frames * c.speed * 2); }
  return { cuts, frames: f, secs: f / FPS };
}

export class Film {
  constructor(canvas) {
    this.cut = edit(); this.bot = new Bot(); this.view = new SlayerView(canvas, this.bot.g.L); this.view.setInsets(0, 0, 0, 0);
    this.time = 0; this.f = 0; this.sound = null; this.carry = 0; this.i = -1;
  }
  step(on, t) {
    const b = this.bot, g = b.g; for (const e of b.step()) react(e, g, this.view, on && this.sound ? (n, ...a) => this.sound.play(n, t, ...a) : () => {});
    this.time += STEP; this.view.update(g, STEP, this.time);
  }
  // advance to the next film frame; true while there is one
  next() {
    const c = this.cut.cuts.find(k => this.f >= k.f0 && this.f < k.f0 + k.frames); if (!c) return false;
    const t = this.f / FPS, u = (this.f - c.f0) / Math.max(1, c.frames - 1), fresh = c !== this.now;
    if (fresh) { this.now = c; this.view.shot = null; while (this.bot.n < c.from) this.step(false); this.carry = 0; }
    this.view.shot = c.cam ? v => { v.snap = true; return c.cam(v, u, this.bot.g); } : null; if (fresh) this.view.snap = true;
    this.view.fade = c.fadeIn ? Math.min(1, (t - c.f0 / FPS) / c.fadeIn) : 1;
    this.carry += c.speed * 2; while (this.carry >= 1) { this.carry--; this.step(true, t); }
    this.words = null; const s = t - c.f0 / FPS;
    if (c.cap) this.words = { text: c.cap, at: c.at, s, left: c.secs - s };
    for (const [a, b, text, at] of c.caps ?? []) if (s >= a && s < b) this.words = { text, at, s: s - a, left: Math.min(b, c.secs) - s };
    this.card = c.end ? s : null; this.f++; return true;
  }
}

// the soundtrack: the same run, unseen, into an offline context
export async function soundtrack(canvas) {
  const film = new Film(canvas), rate = 44100, ctx = new OfflineAudioContext(2, Math.ceil((film.cut.secs + 0.1) * rate), rate), kit = new Kit(ctx), band = new Conductor(kit); film.sound = kit;
  while (film.next()) band.tick((film.f - 1) / FPS, film.bot.g);
  kit.master.gain.setValueAtTime(0.72, film.cut.secs - 0.9); kit.master.gain.linearRampToValueAtTime(0, film.cut.secs);
  const buf = await ctx.startRendering(), n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1), v = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
  let s = ''; const b = new Uint8Array(v.buffer); for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s);
}
