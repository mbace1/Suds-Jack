// What it sounds like. No samples and no buzzing oscillators: every loop is
// worked out once from what makes the noise in a real machine (a burner is
// rough low noise, a fan at speed is a comb of shaft orders, sand is grains),
// then played faster and louder as the machine does more.
//
// Powder is QUIET. Up on the edge the snow is the loudest thing after the
// engine; in the air between two turns it stops, and you hear that it stopped.

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = 2 * Math.PI;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** Noise that closes on itself: the last stretch is folded over the first. */
function noise(sr, sec, seed, shape) {
  const n = Math.round(sr * sec), f = Math.round(sr * 0.25), r = rng(seed), a = new Float32Array(n + f), o = new Float32Array(n), step = shape(sr, r);
  for (let i = 0; i < n + f; i++) a[i] = step(r() * 2 - 1, i);
  for (let i = 0; i < n; i++) { const t = i / f; o[i] = t < 1 ? a[i] * Math.sin(t * Math.PI / 2) + a[n + i] * Math.cos(t * Math.PI / 2) : a[i]; }
  return o;
}
const lp = (sr, f) => { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; return x => y += (x - y) * k; };
const hp = (sr, f) => { const l = lp(sr, f); return x => x - l(x); };
/** Whole cycles in the loop, so it meets itself: [cycles per second, level] */
function tones(o, sr, sec, list, seed) {
  const n = o.length, r = rng(seed);
  for (const [f, g] of list) { const w = Math.round(f * sec) / sec * TAU / sr, c = 2 * Math.cos(w), p = r() * TAU; let a = Math.sin(p - w), b = Math.sin(p); for (let i = 0; i < n; i++) { o[i] += g * b; const q = c * b - a; a = b; b = q; } }
  return o;
}
/** Every loop to the same loudness, so the mix below is the mix. */
function level(o, want = 0.2) { let m = 0, e = 0; for (const v of o) m += v; m /= o.length; for (let i = 0; i < o.length; i++) { o[i] -= m; e += o[i] * o[i]; } const k = want / Math.sqrt(e / o.length); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k); return o; }

const MAKE = {
  /** The burner: a deep uneven roar, the pressure in the can surging a few times a second. */
  core: sr => { const S = 3, o = noise(sr, S, 11, () => { const a = lp(sr, 95), b = lp(sr, 130), h = hp(sr, 48), c = lp(sr, 420), d = hp(sr, 120); return x => h(b(a(x))) * 5 + d(c(x)) * 1.5; }); for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] *= 1 + 0.28 * Math.sin(TAU * t * 7 / 3) + 0.22 * Math.sin(TAU * t * 17 / 3 + 1) + 0.15 * Math.sin(TAU * t * 31 / 3); } return level(tones(o, sr, S, [[42, 0.06], [63, 0.04], [84, 0.035]], 3)); },
  /** The fan at speed: multiples of the shaft, no two blades quite alike. A snarl, not a note. */
  fan: sr => { const S = 2, r = rng(29), L = []; for (let k = 1; k <= 44; k++) { const f = 58 * k, g = (0.25 + r()) * Math.pow(k, -0.62) * (k % 11 === 0 ? 2.2 : 1) * (k < 3 ? 0.5 : 1); L.push([f, g], [f + 0.5 + r(), g * 0.55], [f - 1 - r(), g * 0.3]); } return level(tones(new Float32Array(Math.round(sr * S)), sr, S, L, 7)); },
  /** The compressor: far up, breathy, a cluster rather than a whistle. */
  whine: sr => { const S = 2, o = noise(sr, S, 5, () => { let a = 0, b = 0; const w = 2 * Math.cos(TAU * 2350 / sr) * 0.996; return x => { const y = x + w * a - 0.992 * b; b = a; a = y; return y * 0.06; }; }); return level(tones(o, sr, S, [[2320, 0.30], [2343, 0.24], [2371, 0.2], [3480, 0.10], [3513, 0.08]], 13)); },
  /** Air tearing past the nozzle. */
  jet: sr => level(noise(sr, 3, 17, () => { const a = lp(sr, 2600), b = hp(sr, 240), c = lp(sr, 700); return x => b(a(x)) + c(x) * 1.2; })),
  /** Fuel lighting behind the turbine: a tearing crackle. */
  burn: sr => level(noise(sr, 3, 41, (q, r) => { const a = lp(sr, 1500), b = lp(sr, 260); let e = 0, d = 0.99; return x => { if (r() < 95 / sr) { e = 0.3 + r() * r() * 2.4; d = Math.exp(-1 / (sr * (0.0015 + 0.006 * r()))); } e *= d; return a(x * (0.12 + e * 1.8)) + b(x) * 2.2; }; }), 0.16),
  /** Powder: grains by the thousand, all soft. High parts gone, like snow takes them. */
  powder: sr => level(noise(sr, 4, 53, (q, r) => { const a = lp(sr, 1900), h = hp(sr, 320), s = lp(sr, 9), g = lp(sr, 60); let t = 0; return (x, i) => { if (i % 240 === 0) t = r(); return h(a(x)) * (0.35 + 0.9 * g(t)) * (0.7 + 0.8 * s(t)); }; })),
  /** The edge cutting: closer, firmer, with a tone that runs along the steel. */
  edge: sr => level(noise(sr, 3, 71, (q, r) => { let a = 0, b = 0; const w = 2 * Math.cos(TAU * 640 / sr) * 0.975, l = lp(sr, 3200), h = hp(sr, 200); let e = 0.4; return x => { if (r() < 260 / sr) e = 0.3 + r(); e += (0.45 - e) * 0.002; const y = x * e + w * a - 0.951 * b; b = a; a = y; return h(l(x * e * 0.8 + y * 0.10)); }; })),
  wind: sr => { const o = noise(sr, 4, 83, () => { const a = lp(sr, 520), b = lp(sr, 900), h = hp(sr, 90); return x => h(b(a(x))); }); for (let i = 0; i < o.length; i++) { const t = i / sr / 4; o[i] *= 1 + 0.35 * Math.sin(TAU * t * 3) + 0.25 * Math.sin(TAU * t * 7 + 2); } return level(o); },
  /** Inside: the frame humming through the seat. */
  hum: sr => { const o = noise(sr, 2, 97, () => { const a = lp(sr, 160), h = hp(sr, 35); return x => h(a(x)) * 2; }); return level(tones(o, sr, 2, [[58, 0.10], [87, 0.05], [116, 0.06], [174, 0.03]], 19)); },
};
// what each machine adds: how high it sings, and how much is burner, fan, air
const VOICE = { board: { rate: 0.92, core: 1.15, fan: 0.85, whine: 0.8, jet: 1.0 }, runner: { rate: 1.14, core: 0.85, fan: 1.1, whine: 1.15, jet: 0.9 }, ray: { rate: 0.80, core: 1.4, fan: 0.9, whine: 0.6, jet: 1.25 } };

let made = null;                                 // worked out once, whoever asks first
export function loops(sr = 44100) { return made || (made = Object.fromEntries(Object.entries(MAKE).map(([k, f]) => [k, f(sr)]))); }

export class Sound {
  /** @param ctx only for listening tests: an OfflineAudioContext */
  constructor(ctx = null) { this.given = ctx; this.ctx = null; this.on = true; this.L = null; if (!ctx && typeof requestIdleCallback === 'function') requestIdleCallback(() => loops(), { timeout: 6000 }); }
  ensure() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC && !this.given) return;
      const c = this.ctx = this.given || new AC(), G = v => { const g = c.createGain(); g.gain.value = v; return g; };
      this.master = G(this.on ? 0.85 : 0);
      const clip = c.createWaveShaper(), curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 1.25) / Math.tanh(1.25) * 0.94; } clip.curve = curve;
      const press = c.createDynamicsCompressor(); press.threshold.value = -12; press.ratio.value = 3; press.attack.value = 0.006; press.release.value = 0.22; press.knee.value = 12;
      this.master.connect(press).connect(clip).connect(c.destination);
      // everything outside the glass goes through `air`: shut the canopy and it dulls
      this.air = c.createBiquadFilter(); this.air.type = 'lowpass'; this.air.frequency.value = 18000; this.air.Q.value = 0.4; this.air.connect(this.master);
      this.seat = G(1); this.seat.connect(this.master);
      // the canyon answers: a tail for the whole of it, and one slap off each wall
      const sr = c.sampleRate, n = Math.round(sr * 1.7), ir = c.createBuffer(2, n, sr);
      for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k), r = rng(101 + k * 7), l = lp(sr, 1500), h = hp(sr, 140); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = h(l(r() * 2 - 1)) * Math.min(1, t / 0.05) * Math.exp(-t * 3.4) * 0.6; } }
      this.send = G(1); this.room = c.createConvolver(); this.room.buffer = ir; this.wet = G(0.12); this.send.connect(this.room).connect(this.wet).connect(this.air);
      this.slap = [-0.9, 0.9].map(p => { const d = c.createDelay(0.5), g = G(0), f = c.createBiquadFilter(), P = c.createStereoPanner(); f.type = 'lowpass'; f.frequency.value = 1300; P.pan.value = p; this.send.connect(d).connect(f).connect(g).connect(P).connect(this.air); return { d, g }; });
      this.buf = {}; const src = loops(); for (const k in src) { const b = c.createBuffer(1, src[k].length, 44100); b.copyToChannel(src[k], 0); this.buf[k] = b; }
    }
    if (this.ctx.state === 'suspended' && !this.given) this.ctx.resume();
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.value = v ? 0.85 : 0; }
  _loop(k, to, filter) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[k]; s.loop = true; g.gain.value = 0; let f = null;
    if (filter) { f = c.createBiquadFilter(); f.type = filter; f.frequency.value = 900; f.Q.value = 0.5; s.connect(f).connect(g); } else s.connect(g);
    for (const t of to) g.connect(t); s.start(0, Math.random() * this.buf[k].duration * (this.given ? 0 : 1)); return { s, g: g.gain, r: s.playbackRate, f: f?.frequency, node: g };
  }
  startLoops() {
    this.ensure(); if (!this.ctx || this.L) return; const out = [this.air, this.send], L = this.L = {};
    for (const k of ['core', 'fan', 'whine', 'jet', 'burn']) L[k] = this._loop(k, out, k === 'fan' ? 'lowpass' : null);
    // the snow comes from the side the edge is on
    L.pan = this.ctx.createStereoPanner(); L.pan.connect(this.air); L.powder = this._loop('powder', [L.pan], 'lowpass'); L.edge = this._loop('edge', [L.pan], 'lowpass');
    L.wind = this._loop('wind', [this.air]); L.hum = this._loop('hum', [this.seat]);
    L.rival = [0, 1].map(() => { const p = this.ctx.createStereoPanner(); p.connect(this.air); p.connect(this.send); return { p, core: this._loop('core', [p]), fan: this._loop('fan', [p], 'lowpass') }; });
  }
  stopLoops() { if (!this.L) return; const t = this.ctx.currentTime, q = o => o.g.setTargetAtTime(0, t, 0.35); for (const k of ['core', 'fan', 'whine', 'jet', 'burn', 'powder', 'edge', 'wind', 'hum']) q(this.L[k]); for (const r of this.L.rival) { q(r.core); q(r.fan); } }
  /** @param e see hearing() in sprint.js  @param t when, for listening tests */
  drive(e, t = this.ctx?.currentTime) {
    const L = this.L; if (!L) return; const V = VOICE[e.kind] || VOICE.board, set = (p, v, k = 0.06) => p.setTargetAtTime(v, t, k), n = e.n1, n2 = n * n, od = e.od ? 1 : 0, red = e.red ? 1 : 0, v = clamp(e.speed / 65, 0, 1.2), on = e.dead ? 0.35 : 1;
    const load = 1 + 0.35 * Math.min(1, e.edge);                      // it works harder in a corner
    set(L.core.g, (0.15 + 0.24 * n + 0.16 * od) * V.core * on * load); set(L.core.r, V.rate * (0.62 + 0.62 * n + 0.10 * od));
    set(L.fan.g, (0.07 + 0.50 * n2 + 0.10 * red) * V.fan * on * load); set(L.fan.r, V.rate * (0.40 + 0.86 * n + 0.07 * od + 0.05 * red)); set(L.fan.f, 600 + 3000 * n2 + 1500 * od);
    set(L.whine.g, (0.014 + 0.075 * n) * V.whine * on); set(L.whine.r, V.rate * (0.36 + 0.92 * n + 0.05 * od));
    set(L.jet.g, 0.20 * n2 * V.jet * on + 0.16 * od); set(L.jet.r, 0.72 + 0.4 * n);
    set(L.burn.g, od * 0.50 + red * (0.50 + 0.50 * clamp((e.heat - 0.72) / 0.28, 0, 1)) + (e.dead ? 0.1 : 0), 0.04); set(L.burn.r, 0.85 + 0.25 * red);
    // the snow. Deep is low and wide, the edge is close; off the ground, nothing
    const g = e.ground ? 1 : 0, soft = e.packed ? 0.45 : 1, bite = clamp(e.edge * 0.75 + e.slip / 11, 0, 1.6);
    set(L.powder.g, g * soft * (0.08 + 0.26 * v + 0.75 * clamp(e.sink * 2.2, 0, 1) * Math.min(1, v * 2.5) + 0.62 * bite) * Math.min(1, e.speed / 5), g ? 0.05 : 0.025); set(L.powder.f, 480 + 1300 * v + 900 * bite); set(L.powder.r, 0.72 + 0.35 * v);
    set(L.edge.g, g * bite * (e.packed ? 0.70 : 0.56) * Math.min(1, e.speed / 12), g ? 0.045 : 0.02); set(L.edge.f, 900 + 1700 * v + (e.packed ? 1400 : 0)); set(L.edge.r, 0.70 + 0.45 * v); set(L.pan.pan, clamp(e.lean * 1.1, -0.7, 0.7), 0.1);
    set(L.wind.g, 0.50 * v * v * (g ? 0.8 : 1.2)); set(L.wind.r, 0.7 + 0.7 * v);
    set(L.hum.g, e.inside ? 0.16 + 0.30 * n : 0); set(L.hum.r, V.rate * (0.6 + 0.6 * n)); set(this.air.frequency, e.inside ? 1500 + 900 * v : 18000, 0.08);
    // the walls, each as late as it is far
    const W = [e.left ?? 60, e.right ?? 60]; this.slap.forEach((s, i) => { set(s.d.delayTime, clamp(2 * W[i] / 343, 0.012, 0.45), 0.25); set(s.g.gain, clamp(3.4 / (W[i] + 4), 0, 0.42), 0.12); }); set(this.wet.gain, clamp(0.30 - Math.min(W[0], W[1]) * 0.004, 0.08, 0.30), 0.3);
    L.rival.forEach((r, i) => { const o = e.rivals?.[i], q = o && o.d < 120 ? Math.min(1, 7 / (o.d + 3)) : 0; set(r.core.g, 0.55 * q); set(r.fan.g, 0.34 * q); if (!q) return; const R = (VOICE[o.kind] || V).rate * o.rate; set(r.core.r, R * (0.62 + 0.6 * o.n1), 0.05); set(r.fan.r, R * (0.40 + 0.84 * o.n1), 0.05); set(r.fan.f, 400 + 6000 / (1 + o.d * 0.12)); set(r.p.pan, o.pan, 0.05); });
  }
  // ------------------------------------------------------------- one at a time
  _shot(k, { t = this.ctx.currentTime, rate = 1, f0 = 1200, f1 = f0, type = 'lowpass', q = 0.6, peak = 0.4, up = 0.006, dur = 0.4, at = 0, to = [this.air, this.send] }) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf[k]; s.loop = true; s.playbackRate.value = rate; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + dur); s.connect(f).connect(g); for (const o of to) g.connect(o); s.start(t, at % this.buf[k].duration); s.stop(t + up + dur + 0.05);
  }
  _ping(f0, f1, peak, dur, t = this.ctx.currentTime, to = [this.air, this.send]) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); for (const x of to) g.connect(x); o.start(t); o.stop(t + dur + 0.02); }
  /** Off the edge: the snow lets go and the machine jumps forward. */
  release(k, t) { if (!this.L) return; t ??= this.ctx.currentTime; k = Math.min(1.3, k); this._shot('powder', { t, f0: 2600, f1: 380, peak: 0.55 * k, up: 0.03, dur: 0.38, at: k * 3 }); this._shot('jet', { t, f0: 300, f1: 2200, peak: 0.42 * k, up: 0.12, dur: 0.55, at: k }); }
  /** Down into the deep stuff: a soft thump, then what it threw up settling. */
  land(fall, t) { if (!this.L) return; t ??= this.ctx.currentTime; const k = clamp(fall / 9, 0.15, 1); this._ping(92, 38, 0.65 * k, 0.32, t, [this.master]); this._shot('core', { t, f0: 260, f1: 70, peak: 0.75 * k, dur: 0.3 }); this._shot('powder', { t: t + 0.03, f0: 1800, f1: 350, peak: 0.6 * k, up: 0.04, dur: 0.75, at: fall }); }
  impact(sev, t) { if (!this.ctx) return; t ??= this.ctx.currentTime; const k = clamp(sev / 20, 0.12, 1); this._ping(120, 34, 0.8 * k, 0.35, t, [this.master]); this._shot('burn', { t, f0: 3200, f1: 240, peak: 0.8 * k, dur: 0.28 }); for (const [f, g, d] of [[311, 0.16, 0.7], [523, 0.11, 0.5], [847, 0.09, 0.42], [1391, 0.06, 0.25], [2217, 0.04, 0.16]]) this._ping(f * (0.96 + 0.08 * (sev % 1)), f * 0.985, g * k, d, t); }
  /** The compressor stalls: bangs, each later than the last, while the whole thing runs down. */
  overheat(t) { if (!this.ctx) return; t ??= this.ctx.currentTime; let at = 0; for (let i = 0; i < 6; i++) { this._shot('burn', { t: t + at, f0: 2400 - i * 220, f1: 140, peak: 0.95 - i * 0.12, dur: 0.16 + i * 0.02, at: i * 0.4 }); this._ping(74, 30, 0.8 - i * 0.1, 0.2, t + at, [this.master, this.send]); at += 0.09 + i * 0.035; } this._shot('whine', { t, rate: 1.1, f0: 5200, f1: 300, peak: 0.22, dur: 1.5 }); }
  light(go, t) { this.ensure(); if (!this.ctx) return; t ??= this.ctx.currentTime; const f = go ? 988 : 494; this._ping(f, f * 0.998, go ? 0.30 : 0.20, go ? 0.9 : 0.28, t); this._ping(f * 2.01, f * 2, go ? 0.11 : 0.05, go ? 0.5 : 0.14, t); this._shot('burn', { t, f0: 1800, f1: 400, peak: 0.12, dur: 0.05 }); }
  gate(t) { if (!this.ctx) return; t ??= this.ctx.currentTime; for (const [i, f] of [659, 988].entries()) { this._ping(f, f * 0.999, 0.20, 0.7, t + i * 0.1); this._ping(f * 2.76, f * 2.75, 0.05, 0.25, t + i * 0.1); } }
  over(t) { if (!this.ctx) return; t ??= this.ctx.currentTime; this._shot('fan', { t, rate: 1, f0: 2200, f1: 90, peak: 0.35, up: 0.05, dur: 2.2 }); this._shot('whine', { t, rate: 0.9, f0: 4000, f1: 200, peak: 0.12, up: 0.05, dur: 2.4 }); }
}
