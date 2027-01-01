// TURF's sound: a small synthesised kit, no audio files.
//
// House convention across this repo (toko-drop, hyperdagger, dropcabal,
// paperboy, flashprince, gameoflife all ship one of these): every voice is
// built from oscillators and envelopes at runtime, and EVERY voice routes
// through one master gain rather than connecting to ctx.destination itself.
// That single rule is what makes a mute switch actually mute — including any
// sound added later, which inherits it for free.
//
// Register: this is a grim, rain-lit Nordic tactics game, not an arcade
// cabinet. Sounds are short, dry, low and unmusical — a click, a thud, a
// scrape. Nothing sparkles, nothing announces a combo. The loudest thing in
// the mix is a body hitting the ground.
//
// A browser will not let audio start before a gesture, so ctx is created
// lazily on the first play() and everything before that is a silent no-op
// rather than an error.

import { rumble } from '../../hub/rumble.js?v=1';
let ctx = null, master = null, muted = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;              // no WebAudio: every call below no-ops
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  return ctx;
}

// A tone with an envelope. `type` picks the oscillator; f0->f1 sweeps pitch,
// which is most of what separates these voices from each other.
function tone({ type = 'sine', f0 = 220, f1 = f0, dur = 0.12, gain = 0.2, delay = 0, curve = 'exp' }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) {
    if (curve === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    else osc.frequency.linearRampToValueAtTime(f1, t + dur);
  }
  // A tiny attack rather than an instant one: a hard gate on a low sine is a
  // click, and with several voices a turn it becomes a rattle.
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Filtered noise — the body of every impact here. Built from one short buffer
// of white noise, shaped by a bandpass whose frequency IS the character of
// the sound: high and tight reads as a shell casing, low and open as a thud.
function noise({ dur = 0.14, gain = 0.2, freq = 900, q = 1.1, delay = 0, sweepTo = null }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const n = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(freq, t);
  bp.Q.value = q;
  if (sweepTo) bp.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

// THE BAND (v58): four voices on a clock, a tune per place. Made here like every
// other sound, through the same master, so mute mutes it.
const TUNES = {
  roofs: { bpm: 104, bass: [33, 0, 33, 36, 0, 33, 31, 0, 28, 0, 28, 31, 0, 28, 31, 32], lead: [69, 0, 0, 72, 0, 74, 0, 0, 76, 0, 74, 72, 0, 0, 67, 0], wave: 'sawtooth' },
  'high-steel': { bpm: 112, bass: [31, 0, 0, 31, 34, 0, 36, 0, 29, 0, 0, 29, 31, 0, 34, 36], lead: [0, 67, 0, 70, 0, 0, 74, 72, 0, 70, 0, 67, 0, 65, 0, 0], wave: 'square' },
  train: { bpm: 126, bass: [28, 28, 40, 28, 28, 28, 38, 28, 31, 31, 43, 31, 33, 33, 45, 35], lead: [64, 0, 67, 0, 0, 71, 0, 69, 0, 67, 0, 0, 66, 0, 62, 0], wave: 'square' },
  sewer: { bpm: 92, bass: [26, 0, 0, 26, 0, 29, 0, 0, 26, 0, 0, 32, 31, 0, 29, 0], lead: [62, 0, 0, 0, 65, 0, 68, 0, 0, 0, 67, 0, 65, 0, 0, 0], wave: 'triangle' },
};
const hz = n => 440 * 2 ** ((n - 69) / 12);
const band = {
  on: true, tune: null, timer: 0, next: 0, step: 0, bus: null,
  play(where) { const t = TUNES[where] || null; if (t === this.tune && this.timer) return; this.stop(); this.tune = t; if (t && this.on && ensure()) this.start(); },
  set(on) { this.on = on; if (!on) this.stop(); else if (this.tune && ctx) this.start(); },
  start() {
    if (!this.bus) { this.bus = ctx.createGain(); this.bus.connect(master); }
    this.bus.gain.value = 0.34; this.next = ctx.currentTime + 0.1; this.step = 0;
    this.timer = setInterval(() => this.fill(), 60);
  },
  stop() { clearInterval(this.timer); this.timer = 0; if (this.bus) { this.bus.gain.value = 0; this.bus = null; } },
  note(type, f, t, dur, gain, cut) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(cut * 0.35, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(this.bus); o.start(t); o.stop(t + dur + 0.02);
  },
  hit(t, freq, dur, gain) {
    if (!this.white) { this.white = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate); const d = this.white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = this.white; f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.bus); s.start(t); s.stop(t + dur);
  },
  fill() {
    if (!this.tune || ctx.state !== 'running') return;
    if (this.next < ctx.currentTime - 0.3) this.next = ctx.currentTime + 0.05;   // the tab was asleep
    while (this.next < ctx.currentTime + 0.2) {
      const T = this.tune, i = this.step % 16, bar = this.step >> 4, t = this.next, d = 60 / T.bpm / 4;
      if (T.bass[i]) this.note('sawtooth', hz(T.bass[i] + 12), t, d * 1.7, 0.34, 700);
      if (bar % 4 > 1 && T.lead[i]) this.note(T.wave, hz(T.lead[i]), t, d * 3, 0.13, 2400);
      if (i % 8 === 0 || (i === 10 && bar % 2)) { this.note('sine', 62, t, 0.16, 0.7, 400); }
      if (i % 8 === 4) this.hit(t, 1500, 0.15, 0.42);
      if (i % 2 === 0) this.hit(t, 8000, 0.035, i % 4 ? 0.13 : 0.07);
      this.step++; this.next += d;
    }
  },
};

export const audio = {
  // Called from a real click, which is what unlocks the context.
  unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume();
  },
  setMuted(m) {
    muted = m;
    if (master) master.gain.value = m ? 0 : 0.9;
  },
  isMuted: () => muted,

  // ── UI ───────────────────────────────────────────────────────────────
  select() { tone({ type: 'triangle', f0: 420, f1: 560, dur: 0.06, gain: 0.10 }); },
  cancel() { tone({ type: 'triangle', f0: 380, f1: 260, dur: 0.07, gain: 0.09 }); },

  // ── movement ─────────────────────────────────────────────────────────
  // Two scuffs a beat apart: one footfall is a tap, two is a step taken.
  move() {
    noise({ dur: 0.09, gain: 0.10, freq: 1500, sweepTo: 500, q: 0.8 });
    noise({ dur: 0.10, gain: 0.08, freq: 1200, sweepTo: 420, q: 0.8, delay: 0.085 });
  },

  // ── combat ───────────────────────────────────────────────────────────
  // Melee: a short scrape into a dull knock. No ring — nothing here is a sword.
  melee() {
    noise({ dur: 0.07, gain: 0.16, freq: 2600, sweepTo: 900, q: 1.4 });
    tone({ type: 'square', f0: 150, f1: 70, dur: 0.10, gain: 0.13, delay: 0.03 });
  },
  // Ranged: a flat crack, more air than tone, with a low thump under it.
  ranged() {
    noise({ dur: 0.055, gain: 0.26, freq: 3200, sweepTo: 700, q: 0.7 });
    tone({ type: 'square', f0: 190, f1: 60, dur: 0.11, gain: 0.14 });
  },
  // A landed blow on a body: low, damped, no pitch to speak of.
  hit() {
    noise({ dur: 0.12, gain: 0.20, freq: 420, sweepTo: 160, q: 0.9 });
    tone({ type: 'sine', f0: 120, f1: 55, dur: 0.13, gain: 0.16 });
  },
  // A miss is a real event and needs its own sound, or a whiffed shot is
  // indistinguishable from an input that did not register.
  miss() { noise({ dur: 0.10, gain: 0.09, freq: 2200, sweepTo: 2600, q: 0.6 }); },
  // Something in the street giving way: a crack, then the pieces coming down.
  crash() {
    noise({ dur: 0.06, gain: 0.26, freq: 2400, sweepTo: 600, q: 0.8 });
    tone({ type: 'square', f0: 130, f1: 48, dur: 0.16, gain: 0.15 });
    [0.09, 0.15, 0.24].forEach((delay, i) => noise({ dur: 0.07, gain: 0.11 - i * 0.025, freq: 1700 - i * 350, sweepTo: 500, q: 2.2, delay }));
  },
  // It took a knock and held.
  chip() { noise({ dur: 0.06, gain: 0.14, freq: 1900, sweepTo: 800, q: 1.8 }); },
  // Knockback: the scrape of something shoved across concrete.
  knock() { noise({ dur: 0.17, gain: 0.15, freq: 700, sweepTo: 240, q: 0.5 }); },
  // A unit going down. The heaviest thing in the mix, on purpose.
  // The body under the blow. A second layer only a heavy hit or a kill
  // earns (impact.js's layersFor), sitting below `hit` in pitch so the two
  // stack into one weightier event instead of competing.
  thud() {
    noise({ dur: 0.22, gain: 0.17, freq: 260, sweepTo: 90, q: 0.9 });
    tone({ type: 'sine', f0: 92, f1: 44, dur: 0.20, gain: 0.13 });
  },
  down() {
    tone({ type: 'sine', f0: 100, f1: 38, dur: 0.34, gain: 0.24 });
    noise({ dur: 0.28, gain: 0.17, freq: 300, sweepTo: 90, q: 0.7, delay: 0.03 });
  },

  // ── New York (v58) ───────────────────────────────────────────────────
  whoosh() { noise({ dur: 0.2, gain: 0.13, freq: 500, sweepTo: 2600, q: 0.8 }); },
  // Eleven floors: a whistle going down, and nothing at the bottom.
  fall() { tone({ type: 'sine', f0: 1250, f1: 190, dur: 0.85, gain: 0.12, curve: 'lin' }); noise({ dur: 0.5, gain: 0.05, freq: 1500, sweepTo: 300, delay: 0.1 }); },
  water() { [0, 0.12, 0.26].forEach((delay, i) => noise({ dur: 0.34, gain: 0.13 - i * 0.03, freq: 900 - i * 180, sweepTo: 320, q: 0.6, delay })); },
  // The low bridge: a horn, then steel going over.
  train() {
    [311, 392].forEach(f0 => tone({ type: 'sawtooth', f0, f1: f0 * 0.94, dur: 0.5, gain: 0.06 }));
    [0, 0.13, 0.42, 0.55, 0.84].forEach(delay => noise({ dur: 0.1, gain: 0.2, freq: 240, sweepTo: 120, q: 1, delay }));
  },
  // The beam on the crane: chain running out, air moving, and steel.
  beam() {
    [0, 0.07, 0.14, 0.21, 0.28].forEach(delay => tone({ type: 'square', f0: 1400, f1: 900, dur: 0.03, gain: 0.03, delay }));
    noise({ dur: 0.9, gain: 0.16, freq: 180, sweepTo: 620, q: 0.8 }); tone({ type: 'triangle', f0: 210, f1: 150, dur: 0.6, gain: 0.08, delay: 0.5 });
  },
  brake() { tone({ type: 'sawtooth', f0: 1900, f1: 900, dur: 0.75, gain: 0.05 }); noise({ dur: 0.7, gain: 0.13, freq: 3400, sweepTo: 1500, q: 3 }); },
  tape() { noise({ dur: 0.16, gain: 0.1, freq: 3000, sweepTo: 900, q: 0.5 }); tone({ type: 'square', f0: 70, f1: 46, dur: 0.14, gain: 0.13, delay: 0.05 }); },
  music(where) { band.play(where); }, setMusic(on) { band.set(on); }, musicOn: () => band.on,

  // ── turn structure ───────────────────────────────────────────────────
  // Two dry notes, falling for the enemy's turn and rising for yours, so the
  // handover is audible without looking at the turn label.
  enemyTurn() {
    tone({ type: 'triangle', f0: 300, f1: 300, dur: 0.10, gain: 0.10 });
    tone({ type: 'triangle', f0: 225, f1: 225, dur: 0.16, gain: 0.10, delay: 0.10 });
  },
  playerTurn() {
    tone({ type: 'triangle', f0: 260, f1: 260, dur: 0.09, gain: 0.10 });
    tone({ type: 'triangle', f0: 350, f1: 350, dur: 0.15, gain: 0.10, delay: 0.09 });
  },

  // ── outcomes ─────────────────────────────────────────────────────────
  win() {
    [0, 0.11, 0.22].forEach((d, i) =>
      tone({ type: 'triangle', f0: [294, 370, 440][i], dur: 0.26, gain: 0.13, delay: d }));
  },
  lose() {
    [0, 0.14, 0.30].forEach((d, i) =>
      tone({ type: 'sine', f0: [240, 190, 130][i], dur: 0.42, gain: 0.15, delay: d }));
  },
  // A weapon left on the ground being picked up: small, bright, brief.
  pickup() {
    tone({ type: 'square', f0: 520, f1: 780, dur: 0.07, gain: 0.09 });
    tone({ type: 'square', f0: 780, f1: 940, dur: 0.06, gain: 0.07, delay: 0.06 });
  },
};

// in the hands (hub/rumble.js). Tactics: quiet while you think, heavy when it lands
rumble.follow(audio, {
  select: 'tick', cancel: ['tick', 0.7], move: ['soft', 0.6], melee: 'swish', ranged: 'click', hit: 'hit', miss: ['swish', 0.6], knock: 'thud', down: 'heavy',
  whoosh: ['swish', 0.8], fall: ['heavy', 0.7], train: 'heavy', brake: 'rails', water: 'soft',
  enemyTurn: 'heart', playerTurn: 'tap', win: 'win', lose: 'lose', pickup: 'coin',
});
