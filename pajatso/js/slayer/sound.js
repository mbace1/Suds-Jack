// The room's sound: every voice synthesised, every voice TIMED. A voice takes
// the moment it should sound, so the same kit plays live (now) and renders a
// whole trailer offline (a list of moments) without a second copy of anything.

const hz = m => 440 * 2 ** ((m - 69) / 12);

export class Kit {
  constructor(ctx, dest = ctx.destination) {
    this.ctx = ctx; this.last = {};
    const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.004; c.release.value = 0.16;
    this.master = ctx.createGain(); this.master.gain.value = 0.72; this.master.connect(c); c.connect(dest);
    this.fx = ctx.createGain(); this.fx.connect(this.master);
    // the band goes through a filter (the wall it plays behind until the
    // doors open) and a gain the kick leans on
    this.band = ctx.createBiquadFilter(); this.band.type = 'lowpass'; this.band.frequency.value = 260; this.band.Q.value = 0.8;
    this.duck = ctx.createGain(); this.bandGain = ctx.createGain(); this.bandGain.gain.value = 0.85;
    this.duck.connect(this.band); this.drums = ctx.createGain(); this.drums.connect(this.band);
    this.band.connect(this.bandGain); this.bandGain.connect(this.master);
    // a small bright room: two seconds of shaped noise
    const n = Math.floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1;
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = rnd() * (1 - i / n) ** 3; }
    const rv = ctx.createConvolver(); rv.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.22;
    this.send = ctx.createGain(); this.send.connect(rv); rv.connect(wet); wet.connect(this.master);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd();
    this.noiseBuf = nb;
  }
  open(t, f = 16000, glide = 0.05) { this.band.frequency.cancelScheduledValues(t); this.band.frequency.setTargetAtTime(f, t, glide); }
  rare(key, t, gap) { if (t - (this.last[key] ?? -9) < gap) return false; this.last[key] = t; return true; }

  tone(t, f, { type = 'sine', dur = 0.12, vol = 0.2, slide = 0, a = 0.004, pan = 0, out = this.fx, wet = 0, lp = 0, det = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    let n = o;
    if (lp) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(lp, t); q.frequency.exponentialRampToValueAtTime(Math.max(80, lp * 0.3), t + dur); q.Q.value = 3; n.connect(q); n = q; }
    n.connect(g); n = g;
    if (pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n.connect(p); n = p; }
    n.connect(out); if (wet) { const w = c.createGain(); w.gain.value = wet; n.connect(w); w.connect(this.send); }
    o.start(t); o.stop(t + a + dur + 0.04);
  }
  noise(t, dur, { vol = 0.2, f = 2000, q = 1, type = 'bandpass', a = 0.002, to = 0, out = this.fx, wet = 0, pan = 0 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t + a + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    s.connect(fl); fl.connect(g); let n = g;
    if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; }
    n.connect(out); if (wet) { const w = c.createGain(); w.gain.value = wet; n.connect(w); w.connect(this.send); }
    s.start(t, (t * 7.3) % 1.7); s.stop(t + a + dur + 0.04);
  }
  play(name, t, ...a) { SFX[name]?.(this, t, ...a); }
}

const pent = [0, 2, 4, 7, 9];
const SFX = {
  launch(k, t) { k.noise(t, 0.06, { f: 900, vol: 0.2 }); k.tone(t, 150, { type: 'triangle', dur: 0.12, vol: 0.22, slide: 2.6 }); },
  tick(k, t, v = 10, x = 0) { if (k.rare('tick', t, 0.03)) k.tone(t, 2600 + ((x * 137 + v * 31) % 1800 + 1800) % 1800, { dur: 0.05, vol: Math.min(0.08, 0.02 + v / 800), pan: x / 32 }); },
  fire(k, t, n = 0) { if (k.rare('fire', t, 0.05)) k.tone(t, 190 + (n % 4) * 12, { type: 'triangle', dur: 0.05, vol: 0.07, slide: 1.8 }); },
  win(k, t, n = 1) { [0, 4, 7, 12].forEach((s, i) => k.tone(t + i * 0.055, hz(76 + s), { type: 'square', dur: 0.12, vol: 0.055, wet: 0.5 })); if (n > 5) SFX.win(k, t + 0.22, 1); },
  miss(k, t) { k.tone(t, 330, { type: 'triangle', dur: 0.14, vol: 0.06, slide: 0.7 }); },
  coin(k, t, x = 0) { if (!k.rare('coin', t, 0.03)) return; const f = 2500 + ((x * 91 + t * 7919) % 2600 + 2600) % 2600; k.tone(t, f, { dur: 0.09, vol: 0.055, pan: x / 26, wet: 0.2 }); k.noise(t, 0.04, { f: 6500, q: 2, vol: 0.05, pan: x / 26 }); },
  charge(k, t, lv = 1) { [0, 7, 12].forEach((s, i) => k.tone(t + i * 0.04, hz(52 + lv * 3 + s), { type: 'sawtooth', dur: 0.35, vol: 0.06, lp: 900 + lv * 600, wet: 0.6 })); k.noise(t, 0.4, { f: 400, to: 1200 + lv * 900, vol: 0.05, q: 3, a: 0.15 }); },
  // the machine wakes: the power sags, the latches go, the doors, the nails
  wake(k, t) {
    k.tone(t, 220, { type: 'sawtooth', dur: 0.8, vol: 0.12, slide: 0.18, lp: 1200 });
    for (const [at, f] of [[0.75, 90], [1.05, 100], [1.35, 112]]) { k.noise(t + at, 0.09, { f: 700, vol: 0.35, q: 0.6 }); k.tone(t + at, f, { type: 'square', dur: 0.12, vol: 0.12 }); }
    k.noise(t + 0.6, 1.65, { f: 250, to: 7000, vol: 0.16, q: 1.4, a: 1.5, wet: 0.4 });
    k.tone(t + 0.6, 70, { type: 'sawtooth', dur: 1.6, vol: 0.1, slide: 5, a: 0.4, lp: 1500 });
  },
  open(k, t) { SFX.boom(k, t); k.noise(t, 1.2, { f: 9000, to: 900, vol: 0.2, q: 0.5, wet: 0.6 }); [48, 60, 64, 67, 71, 76].forEach(m => k.tone(t, hz(m), { type: 'sawtooth', dur: 1.6, vol: 0.05, lp: 5000, wet: 0.7 })); },
  nails(k, t, n = 60, over = 1.3) { for (let i = 0; i < 34; i++) { const u = i / 34; k.tone(t + u * over, 900 + u * 2400, { type: 'square', dur: 0.03, vol: 0.045, pan: ((i * 5) % 11 - 5) / 6 }); } },
  clunk(k, t) { k.noise(t, 0.12, { f: 500, vol: 0.4, q: 0.5 }); k.tone(t, 80, { type: 'square', dur: 0.16, vol: 0.16, slide: 0.6 }); },
  boom(k, t) { k.tone(t, 120, { dur: 0.9, vol: 0.6, slide: 0.25 }); k.noise(t, 0.35, { f: 200, type: 'lowpass', vol: 0.35 }); },
  ball(k, t, kind, mult = 1, n = 0) {
    if (!k.rare('ball', t, 0.045)) return;
    const m = 72 + pent[n % 5] + 12 * (n % 10 >= 5) + Math.min(7, mult - 1);
    k.tone(t, hz(m), { type: 'square', dur: 0.08, vol: 0.05, wet: 0.35 }); k.tone(t, hz(m + 12), { dur: 0.14, vol: 0.04, wet: 0.35 });
  },
  start(k, t, mult = 1, up = false) { const b = 64 + mult * 2; (up ? [0, 4, 7, 12, 16] : [0, 7]).forEach((s, i) => k.tone(t + i * 0.05, hz(b + s), { type: 'sawtooth', dur: up ? 0.28 : 0.1, vol: 0.07, lp: 4500, wet: 0.7 })); if (up) k.noise(t, 0.5, { f: 3000, to: 9000, vol: 0.1, wet: 0.5 }); },
  shove(k, t) { SFX.clunk(k, t); k.noise(t + 0.03, 0.3, { f: 5200, vol: 0.12, q: 1.2 }); },
  // the token over the lip: everything stops but a heart
  hang(k, t) { for (const [at, v] of [[0, 0.5], [0.22, 0.35], [0.85, 0.55], [1.07, 0.4]]) k.tone(t + at, 62, { dur: 0.16, vol: v, slide: 0.6 }); k.tone(t, 1200, { dur: 1.5, vol: 0.03, slide: 1.5, a: 0.8, wet: 1 }); },
  avalanche(k, t) { SFX.boom(k, t); for (let i = 0; i < 4; i++) k.tone(t + i * 0.3, 620, { type: 'sawtooth', dur: 0.27, vol: 0.05, slide: 1.6, lp: 3000, wet: 0.4 }); k.noise(t + 0.3, 7, { f: 90, to: 320, type: 'lowpass', vol: 0.3, a: 2.5 }); },
  cheer(k, t, dur = 2.4, vol = 0.16) { for (const [f, q] of [[700, 1.2], [1200, 1.6], [2100, 2]]) k.noise(t, dur, { f, to: f * 1.25, q, vol: vol * 700 / f + 0.03, a: 0.25, wet: 0.5 }); for (let i = 0; i < 5; i++) k.tone(t + 0.1 + i * 0.21, 900 + (i * 331) % 700, { dur: 0.3, vol: 0.018, slide: 1.5, wet: 0.8 }); },
  // ── the run of vaults ──
  wheel(k, t) { SFX.clunk(k, t + 0.75); k.noise(t, 0.8, { f: 300, to: 2400, vol: 0.14, q: 1, a: 0.5 }); for (let i = 0; i < 9; i++) k.tone(t + i * 0.09, 700 + (i % 2) * 260, { type: 'square', dur: 0.04, vol: 0.04 }); },
  // a peg past the fang: lower and louder as it slows
  notch(k, t, v = 0.5) { if (k.rare('notch', t, 0.03)) { k.tone(t, 900 + 1500 * v, { type: 'square', dur: 0.03, vol: 0.1 - 0.06 * v }); k.noise(t, 0.03, { f: 2600, vol: 0.16 - 0.1 * v, q: 1.5 }); } },
  brake(k, t) { k.noise(t, 0.35, { f: 3800, to: 1500, vol: 0.12, q: 6 }); SFX.clunk(k, t); k.tone(t, 420, { dur: 2.4, vol: 0.035, slide: 2.4, a: 1.2, wet: 1 }); },
  prize(k, t, n = 2) { SFX.boom(k, t); for (let i = 0; i < 4 + n * 2; i++) k.tone(t + i * 0.07, hz(64 + [0, 4, 7, 12][i % 4] + 12 * Math.floor(i / 4)), { type: 'square', dur: 0.2, vol: 0.06, wet: 0.6 }); },
  skull(k, t) { [58, 57, 56, 55].forEach((m, i) => k.tone(t + i * 0.2, hz(m), { type: 'sawtooth', dur: i > 2 ? 0.8 : 0.18, vol: 0.09, lp: 1100, slide: i > 2 ? 0.8 : 1 })); },
  // the door: coins into the slot, the wheel of it, eight bolts, and the swing
  door(k, t) {
    for (let i = 0; i < 26; i++) { const f = 2300 + (i * 719) % 2400; k.tone(t + 0.95 + i * 0.03, f, { dur: 0.08, vol: 0.045, wet: 0.3 }); }
    for (let i = 0; i < 8; i++) k.tone(t + 1.5 + i * 0.13, 240 + i * 12, { type: 'square', dur: 0.04, vol: 0.07 });
    SFX.clunk(k, t + 2.5); SFX.boom(k, t + 2.55); k.noise(t + 2.5, 1.6, { f: 130, to: 420, type: 'lowpass', vol: 0.3, a: 0.5 }); k.tone(t + 2.6, 74, { type: 'sawtooth', dur: 1.3, vol: 0.07, slide: 1.35, lp: 420 });
    [60, 64, 67, 72, 76].forEach((m, i) => k.tone(t + 2.9 + i * 0.05, hz(m), { type: 'sawtooth', dur: 1.8, vol: 0.04, lp: 5000, wet: 0.9, a: 0.3 }));
  },
  relic(k, t) { [67, 74, 79, 86].forEach((m, i) => k.tone(t + i * 0.06, hz(m), { type: 'triangle', dur: 0.4, vol: 0.09, wet: 0.8 })); },
  shut(k, t) { SFX.clunk(k, t); SFX.clunk(k, t + 0.22); SFX.skull(k, t + 0.4); },
  final(k, t) { SFX.boom(k, t); [48, 55, 60, 64, 67, 71, 74, 79].forEach((m, i) => k.tone(t + i * 0.02, hz(m), { type: 'sawtooth', dur: 2.6, vol: 0.05, lp: 6000, wet: 0.8 })); SFX.cheer(k, t + 0.1, 3); },
};

// ── the band: 126 bpm, four chords round and round (F G Em Am, the one every
// good night in a game centre runs on), layers by what the room is doing ──
export const BPM = 126, STEP = 60 / BPM / 4;
const CH = [[53, [57, 60, 64, 67]], [55, [59, 62, 65, 69]], [52, [55, 59, 62, 67]], [57, [55, 60, 64, 67]]];
const LEAD = [76, 0, 0, 79, 0, 76, 0, 74, 0, 0, 72, 0, 74, 0, 76, 0, 79, 0, 0, 81, 0, 79, 0, 76, 0, 0, 74, 0, 71, 0, 74, 0,
  76, 0, 0, 79, 0, 83, 0, 81, 0, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 74, 0, 76, 0, 72, 0, 69, 0, 72, 74, 0, 76, 79];
export function band(k, step, t, mode) {
  if (mode === 'transform' || mode === 'off') return;
  const s = step % 16, bar = Math.floor(step / 16) % 4, up = mode === 'avalanche' ? 2 : 0;
  const [root, chord] = CH[bar], full = mode === 'fever' || mode === 'avalanche' || mode === 'wheel' || mode === 'done';
  const D = { out: k.drums }, M = { out: k.duck };
  if (s % 4 === 0) {
    k.tone(t, 150, { ...D, dur: 0.2, vol: mode === 'charge' ? 0.24 : 0.42, slide: 0.32 }); if (full) k.noise(t, 0.012, { ...D, f: 3200, q: 0.6, vol: 0.12 });
    if (full) { k.duck.gain.setValueAtTime(0.35, t); k.duck.gain.linearRampToValueAtTime(1, t + STEP * 3); }
  }
  if (mode === 'charge') {                              // heard through the wall
    if (s % 4 === 2) k.tone(t, hz(root - 12), { ...M, type: 'sawtooth', dur: 0.16, vol: 0.28, lp: 700 });
    return;
  }
  if (s % 8 === 4) { k.noise(t, 0.14, { ...D, f: 1700, q: 0.7, vol: 0.24, wet: 0.25 }); k.noise(t + 0.012, 0.1, { ...D, f: 2600, q: 0.8, vol: 0.16 }); }
  if (s % 4 === 2) k.noise(t, full ? 0.11 : 0.05, { ...D, f: 9000, type: 'highpass', vol: 0.1 });
  else if (full) k.noise(t, 0.025, { ...D, f: 10500, type: 'highpass', vol: 0.045 });
  // the bass jumps octaves
  if ([0, 2, 3, 6, 8, 10, 11, 14].includes(s)) k.tone(t, hz(root + up - (s % 4 === 2 ? 12 : 24)), { ...M, type: 'sawtooth', dur: 0.13, vol: 0.2, lp: full ? 2200 : 900 });
  if ((full ? [0, 3, 6, 11, 14] : [0, 6]).includes(s)) for (const m of chord) { k.tone(t, hz(m + up), { ...M, type: 'sawtooth', dur: 0.16, vol: 0.085, lp: 4600, wet: 0.35, det: -7 }); k.tone(t, hz(m + up), { ...M, type: 'sawtooth', dur: 0.16, vol: 0.085, lp: 4600, det: 7 }); }
  if (full) { const n = LEAD[step % 64]; if (n) k.tone(t, hz(n + up), { ...M, type: 'square', dur: 0.22, vol: 0.12, lp: 6500, wet: 0.6 }); }
  if (mode === 'avalanche') k.tone(t, hz(chord[s % 4] + 12 + up + (s % 8 >= 4 ? 12 : 0)), { ...M, type: 'triangle', dur: 0.09, vol: 0.13, wet: 0.5, pan: s % 2 ? 0.5 : -0.5 });
  if (mode === 'pour' && s % 2 === 0) k.tone(t, hz(chord[(s / 2) % 4] + 12), { ...M, type: 'triangle', dur: 0.14, vol: 0.15, wet: 0.6 });
}

// Plays the band against the game: called every frame with the audio clock,
// it lays down the steps that fall before `now + ahead`. The trailer calls it
// with its own clock and gets the same score.
export class Conductor {
  constructor(kit) { this.k = kit; this.step = 0; this.next = 0; this.mode = 'charge'; }
  restart(at) { this.step = 0; this.next = at; }
  tick(now, g, ahead = 0.14) {
    const st = g.stage, mode = g.slow < 1 || st === 'wheel' && g.braking && !g.prize ? 'off' : st === 'transform' ? (g.opened ? 'fever' : 'off') : st;
    if (mode !== this.mode) {
      const was = this.mode; this.mode = mode;
      if (st === 'charge') { this.k.open(now, 260, 0.2); this.restart(now + 0.05); }
      else if (was === 'off' || mode === 'avalanche') { this.k.open(now, mode === 'off' ? 260 : 15000, 0.03); if (mode !== 'off') this.restart(now + 0.01); }
      else if (mode === 'pour') this.k.open(now, 5200, 0.3); else if (mode !== 'off') this.k.open(now, 15000, 0.1);
      if (mode === 'off') this.k.bandGain.gain.setTargetAtTime(0.0001, now, 0.05); else this.k.bandGain.gain.setTargetAtTime(st === 'charge' ? 0.55 : 0.85, now, 0.01);
    }
    if (this.next < now - 0.25) this.next = now + 0.02;
    while (this.next < now + ahead) { band(this.k, this.step++, this.next, this.mode); this.next += STEP; }
  }
}
