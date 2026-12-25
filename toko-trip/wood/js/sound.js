// THE SOUND OF THE WOOD. Every sound is computed here, so there is no file and
// no licence. Nothing is heard until start() is called from a user gesture.
// Afternoon: a low wind in three real pines, a few far birds, a creak on a gust.
// Lantern night: snow closes in, the wind sinks, and now and then a phrase of
// glass comes from the lights. One master gain; setLevel(0) silences it all.
import * as THREE from 'three';
import { LOOK, TREES, STONE, wind, groundHeight, rng } from './field.js?v=3';

const RATE = 24000, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- which pines
// One ahead on the left, one on the right, one behind: air on every side.
const near = (x, z) => { let best = null, d = 1e9; for (const t of TREES) if (t.kind === 'pine') { const q = Math.hypot(t.x - x, t.z - z); if (q < d) { d = q; best = t; } } return best; };
const PINES = [near(-6, -9), near(8, -4), near(-2, 11)];
const ALL_PINES = TREES.filter(q => q.kind === 'pine');
const at = (t, up) => [t.x, t.y + t.h * up, t.z];
const LAMPS = [[0.85, 0.6, -0.35], [-3.2, 2.2, -6.5], [STONE.x - 1.5, 2.0, STONE.z - 1.5], [5.5, 2.3, 4.5]];

// ---------------------------------------------------------------- the instruments
// Each is worked out once into a short mono buffer.
function make(ac, sec, fill, rate = RATE) {
  const n = Math.ceil(sec * rate), b = ac.createBuffer(1, n, rate), d = b.getChannelData(0); fill(d, n, rate);
  let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); if (p) for (let i = 0; i < n; i++) d[i] *= 0.9 / p; return b;
}
const lowpass = (d, hz, r) => { const k = 1 - Math.exp(-2 * Math.PI * hz / r); let y = 0; for (let i = 0; i < d.length; i++) d[i] = y += (d[i] - y) * k; };
function ring(d, r, t0, hz, tau, amp) { const s = Math.floor(t0 * r), e = Math.min(d.length, s + Math.ceil(tau * 7 * r)); for (let i = Math.max(0, s); i < e; i++) { const t = (i - s) / r; d[i] += Math.sin(6.2832 * hz * t) * Math.exp(-t / tau) * amp * Math.min(1, t * 2500); } }
function resonate(src, out, hz, q, r, amp) { const w = 6.2832 * hz / r, a = Math.sin(w) / (2 * q), c = -2 * Math.cos(w), n = 1 / (1 + a); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < src.length; i++) { const x = src[i], y = (a * x - a * x2 - c * y1 - (1 - a) * y2) * n; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] += y * amp; } }

// Brown noise whose end folds into its start.
const air = (ac, sec, seed) => make(ac, sec, (d, n, r) => { const R = rng(seed), f = Math.floor(r * 1.5), x = new Float32Array(n + f); let y = 0;
  for (let i = 0; i < x.length; i++) x[i] = y = y * 0.985 + (R() * 2 - 1) * 0.1; for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; d[i] = x[i] * Math.sqrt(k) + (i < f ? x[n + i] * Math.sqrt(1 - k) : 0); } }, 12000);

const KIT = {
  tit: (ac, R) => make(ac, 2.4, (d, n, r) => {                       // "tea-cher, tea-cher, tea-cher"
    let t = 0.02; const pairs = 3 + (R() * 3 | 0), hi = 4300 + R() * 500, lo = hi * 0.74;
    for (let k = 0; k < pairs; k++) for (const [f, len, gap] of [[hi, 0.085, 0.045], [lo, 0.130, 0.125]]) { const s = Math.floor(t * r), m = Math.floor(len * r); let ph = 0;
      for (let i = 0; i < m && s + i < n; i++) { const u = i / m, env = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.4); ph += 6.2832 * f * (1 + 0.035 * Math.sin(u * 3.1) - 0.05 * u) / r; d[s + i] += (Math.sin(ph) + 0.07 * Math.sin(ph * 2)) * env * (0.75 + 0.25 * k / pairs); } t += len + gap; } }),
  crow: (ac, R) => make(ac, 2.2, (d, n, r) => { const x = new Float32Array(n); let t = 0.02;
    for (let k = 0, c = 2 + (R() * 2 | 0); k < c; k++) { const m = Math.floor((0.27 + R() * 0.08) * r), s = Math.floor(t * r), f0 = 430 + R() * 50; let ph = 0, no = 0;
      for (let i = 0; i < m && s + i < n; i++) { const u = i / m; no += ((R() * 2 - 1) - no) * 0.3; ph += f0 * (1.05 - 0.22 * u * u + no * 0.10) / r; x[s + i] = ((ph % 1) * 2 - 1 + no * 0.8) * Math.min(1, u * 9) * Math.pow(1 - u, 0.6) * (0.72 + 0.28 * Math.sin(i / r * 6.2832 * 74)); } t += m / r + 0.24 + R() * 0.12; }
    resonate(x, d, 1080, 3.2, r, 1); resonate(x, d, 1620, 4, r, 0.55); resonate(x, d, 620, 2, r, 0.3); lowpass(d, 1900, r); }),
  tap: (ac, R) => make(ac, 1.8, (d, n, r) => { let t = 0.02; for (let k = 0, c = 3 + (R() * 5 | 0); k < c; k++) { const a = 0.55 + R() * 0.45, f = 1 + (R() - 0.5) * 0.04;
      ring(d, r, t, 760 * f, 0.016, a); ring(d, r, t, 1240 * f, 0.009, a * 0.6); ring(d, r, t, 330, 0.022, a * 0.5); t += 0.13 + R() * 0.16; } lowpass(d, 1700, r); }),
  creak: (ac, R) => make(ac, 1.9, (d, n, r) => { const x = new Float32Array(n), T = 1.1 + R() * 0.5; let t = 0.05;        // stick and slip
    while (t < T) { const u = t / T; x[Math.floor(t * r)] = Math.sin(Math.PI * u) * (0.6 + 0.4 * R()); t += 1 / (30 + 34 * Math.sin(Math.PI * Math.pow(u, 0.8)) + R() * 8); }
    resonate(x, d, 290 + R() * 40, 9, r, 1); resonate(x, d, 520 + R() * 60, 11, r, 0.6); resonate(x, d, 840, 9, r, 0.18); lowpass(d, 900, r); }),
  tick: (ac, R) => make(ac, 0.06, (d, n, r) => { ring(d, r, 0.001, 1500 + R() * 900, 0.0035, 1); for (let i = 0; i < n; i++) d[i] += (R() * 2 - 1) * 0.35 * Math.exp(-i / r / 0.004); lowpass(d, 2200, r); }),
  glass: ac => make(ac, 4.5, (d, n, r) => { for (const [k, tau, a] of [[1, 1.15, 1], [1.004, 1.0, 0.35], [2.0, 0.5, 0.16], [2.76, 0.22, 0.12], [5.4, 0.05, 0.05]]) ring(d, r, 0.003, 523.25 * k, tau, a); const f = r * 0.5; for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f; }),
  pad: ac => make(ac, 11, (d, n, r) => { for (let i = 0; i < n; i++) { const t = i / r, e = Math.pow(Math.sin(Math.PI * i / n), 2); d[i] = e * (Math.sin(6.2832 * 146.83 * t) + 0.7 * Math.sin(6.2832 * 220.35 * t + 0.4 * Math.sin(t * 0.9)) + 0.22 * Math.sin(6.2832 * 293.2 * t) + 0.16 * Math.sin(6.2832 * 440.9 * t)); } }, 8000),
  // steps: many small grains, each kind with its own length, weight and pitch
  moss: (ac, R) => make(ac, 0.34, (d, n, r) => { ring(d, r, 0.004, 74, 0.035, 1); const x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / r; x[i] = (R() * 2 - 1) * Math.min(1, t * 60) * Math.exp(-t / 0.055); } lowpass(x, 420, r); lowpass(x, 700, r); for (let i = 0; i < n; i++) d[i] += x[i] * 2.4; }),
  leaves: (ac, R) => make(ac, 0.42, (d, n, r) => { ring(d, r, 0.004, 82, 0.028, 0.5); for (let k = 0; k < 26; k++) { const t = 0.01 + Math.pow(R(), 1.4) * 0.27, s = Math.floor(t * r), m = Math.floor((0.003 + R() * 0.012) * r), a = (0.2 + 0.6 * R()) * (1 - t * 2); let y = 0; const c = 0.25 + R() * 0.3; for (let i = 0; i < m && s + i < n; i++) { y += ((R() * 2 - 1) - y) * c; d[s + i] += y * a * Math.sin(Math.PI * i / m); } } lowpass(d, 3000, r); }),
  snow: (ac, R) => make(ac, 0.46, (d, n, r) => { const x = new Float32Array(n); for (let k = 0; k < 120; k++) { const t = 0.01 + 0.30 * k / 120 + R() * 0.01, i = Math.floor(t * r); x[i] += (R() * 2 - 1) * Math.sin(Math.PI * clamp(k / 120)) * (0.4 + R()); } resonate(x, d, 640, 1.6, r, 1); resonate(x, d, 1150, 2.4, r, 0.7); resonate(x, d, 240, 1.5, r, 0.7); lowpass(d, 1700, r); }),
};

// ---------------------------------------------------------------- the mix
// Works on a live or an offline context: every change is given its time.
function build(ac, out, seed = 5, only = null) {
  const R = rng(seed), rnd = (a, b) => a + R() * (b - a), yes = k => !only || only.includes(k), cache = {};
  const get = (k, n = 3) => { const v = cache[k] || (cache[k] = []); if (v.length < n) { v.push(KIT[k](ac, R)); return v[v.length - 1]; } return v[(R() * n) | 0]; };
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const pan = (to, ref, roll = 1) => { const p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; p.connect(to); return p; };
  const put = (p, [x, y, z], when = 0) => { p.positionX.setValueAtTime(x, when); p.positionY.setValueAtTime(y, when); p.positionZ.setValueAtTime(z, when); };
  const lp = (hz, to, q = 0.5) => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = q; f.connect(to); return f; };
  const go = (p, v, when, tc) => p.setTargetAtTime(v, when, tc);

  // the space: short, dark, and nearly gone under snow
  const conv = ac.createConvolver(), wet = G(0.5, out), sr = ac.sampleRate, ir = ac.createBuffer(2, Math.floor(sr * 1.5), sr);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (R() * 2 - 1) * Math.exp(-t / 0.28) * Math.min(1, t * 40); } lowpass(d, 1500, sr); lowpass(d, 2200, sr); }
  conv.buffer = ir; conv.connect(wet);

  // wind in three pines
  const winds = !yes('wind') ? [] : PINES.map((tree, i) => { const p = pan(out, 7, 0.8); put(p, at(tree, 0.55)); const g = G(0, p), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 115; hp.Q.value = 0.4; hp.connect(g);
    const f2 = lp(300, hp), f1 = lp(300, f2), s = ac.createBufferSource(); s.buffer = air(ac, 9 + i * 2.3, 40 + i); s.loop = true; s.playbackRate.value = 0.94 + i * 0.05; s.connect(f1); s.start(0, i * 1.7); return { tree, g, f1, f2, s }; });
  // the city, a long way off behind the left shoulder
  let city = null; if (yes('city')) { const p = pan(out, 1, 0); put(p, [-60, 6, 45]); const g = G(0, p), s = ac.createBufferSource(); s.buffer = air(ac, 13, 77); s.loop = true; s.playbackRate.value = 0.6; s.connect(lp(120, lp(150, g))); s.start(); city = { g, s }; }

  // eight places to put a passing sound
  const pool = Array.from({ length: 8 }, () => { const send = G(0, conv), p = pan(out, 6, 0.9), g = G(1, p); g.connect(send); const f = lp(8000, g); return { p, f, g, send, free: 0 }; });
  function play(buffer, pos, gain, when, { rate = 1, cut = 6000, send = 0.2 } = {}) {
    let v = pool[0]; for (const q of pool) if (q.free < v.free) v = q; if (v.free > when) return false; const len = buffer.duration / rate; v.free = when + len + 0.05;
    put(v.p, pos, when); v.f.frequency.setValueAtTime(cut, when); v.g.gain.setValueAtTime(gain, when); v.send.gain.setValueAtTime(send, when);
    const s = ac.createBufferSource(); s.buffer = buffer; s.playbackRate.value = rate; s.connect(v.f); s.start(when); s.onended = () => s.disconnect(); return true; }
  const around = (d0, d1, y0, y1) => { const a = R() * 6.283, d = rnd(d0, d1); return [Math.cos(a) * d, rnd(y0, y1), Math.sin(a) * d]; };

  const next = { tit: rnd(5, 12), crow: rnd(20, 45), tap: rnd(14, 34), creak: 6, tick: 1, song: rnd(7, 12) }, SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
  let last = 0;
  // t is the wood's own clock (it drives wind()), when is the audio clock.
  function tick(t, when, look, lx = 0, lz = 0) {
    const hush = 1 - 0.68 * ss(0.15, 0.95, look), day = 1 - ss(0.15, 0.6, look), night = ss(0.45, 0.9, look); let gust = 0, loud = null;
    for (const v of winds) { const w = wind(v.tree.x, v.tree.z, t); if (w > gust) { gust = w; loud = v; } const hz = lerp(230, 400, clamp(w)) * lerp(0.62, 1, hush);
      go(v.g.gain, (0.042 + 0.108 * w) * hush, when, 1.6); go(v.f1.frequency, hz, when, 2); go(v.f2.frequency, hz * 1.25, when, 2); }
    if (city) go(city.g.gain, 0.030 * lerp(0.3, 1, hush), when, 2);
    go(wet.gain, lerp(0.5, 0.28, night), when, 2);
    if (yes('birds') && day > 0.05) {
      if (t > next.tit) { next.tit = t + rnd(22, 55); const tr = TREES[(R() * TREES.length) | 0]; if (tr.kind !== 'sapling') play(get('tit'), at(tr, 0.7), 0.055 * day, when, { rate: rnd(0.95, 1.04), cut: 5200, send: 0.35 }); else next.tit = t + 0.2; }
      if (t > next.crow) { next.crow = t + rnd(55, 130); play(get('crow', 2), around(34, 48, 10, 18), 0.24 * day, when, { rate: rnd(0.93, 1.03), cut: 1700, send: 0.9 }); }
      if (t > next.tap) { next.tap = t + rnd(35, 90); play(get('tap', 4), at(ALL_PINES[(R() * ALL_PINES.length) | 0], 0.6), 0.10 * day, when, { rate: rnd(0.95, 1.05), cut: 2200, send: 0.6 }); }
    }
    if (yes('creak') && loud && gust > 0.62 && t > next.creak && gust < last) { next.creak = t + rnd(24, 60); play(get('creak'), at(loud.tree, 0.45), 0.13 * lerp(0.35, 1, hush), when, { rate: rnd(0.85, 1.1), cut: 1100, send: 0.25 }); }
    last = gust;
    if (yes('ticks') && night > 0.02 && t > next.tick) { next.tick = t + rnd(0.15, 0.9); const p = around(0.6, 2.2, 0, 0); p[0] += lx; p[2] += lz; p[1] = groundHeight(p[0], p[2]) + 0.1; play(get('tick', 6), p, 0.010 * night * rnd(0.3, 1), when + R() * 0.08, { rate: rnd(0.7, 1.2), cut: 2600, send: 0 }); }
    if (yes('music') && night > 0.2 && t > next.song) {           // three to six notes, then a long rest
      let s = when + 0.05, k = 2 + (R() * 4 | 0); const n = 3 + (R() * 4 | 0), lamp = LAMPS[(R() * LAMPS.length) | 0];
      for (let i = 0; i < n; i++) { play(get('glass', 1), i % 3 === 2 ? LAMPS[(R() * LAMPS.length) | 0] : lamp, 0.042 * night * rnd(0.6, 1) * (i === n - 1 ? 0.7 : 1), s, { rate: Math.pow(2, (SCALE[k] + 2 - (i === n - 1 && R() < 0.5 ? 12 : 0)) / 12), cut: 3200, send: 0.7 });
        k = clamp(k + [-2, -1, -1, 1, 1, 2, 3][(R() * 7) | 0], 0, SCALE.length - 1); s += [0.62, 0.62, 0.93, 1.24, 1.86][(R() * 5) | 0]; }
      if (R() < 0.6) play(get('pad', 1), [0, 5, -7], 0.028 * night, when + 0.4, { rate: R() < 0.5 ? 1 : 0.75, cut: 700, send: 0.3 });
      next.song = t + rnd(20, 38); }
  }
  function step(kind, pos, when) { const g = { moss: 0.10, leaves: 0.075, snow: 0.085 }[kind]; if (g) play(get(kind, 4), pos, g * rnd(0.75, 1), when, { rate: rnd(0.9, 1.1), cut: 3200, send: 0.03 }); }
  // Work the buffers out in the first moments, a few ms at a time.
  const warm = async () => { for (const [k, n] of [['tit', 3], ['crow', 2], ['tap', 4], ['creak', 3], ['tick', 6], ['glass', 1], ['pad', 1], ['moss', 4], ['leaves', 4], ['snow', 4]]) for (let i = 0; i < n; i++) { if ((cache[k]?.length || 0) < n) get(k, n); await new Promise(q => setTimeout(q, 0)); } };
  return { tick, step, warm, stop() { for (const v of winds) v.s.stop(); city?.s.stop(); } };
}

// ---------------------------------------------------------------- measuring
function measure(buf) {
  const n = 4096, a = buf.getChannelData(0), b = buf.getChannelData(1), pw = new Float64Array(n / 2); let sq = 0, peak = 0;
  for (let i = 0; i < a.length; i++) { sq += (a[i] * a[i] + b[i] * b[i]) / 2; peak = Math.max(peak, Math.abs(a[i]), Math.abs(b[i])); }
  const re = new Float64Array(n), im = new Float64Array(n);
  for (const ch of [a, b]) for (let s = 0; s + n <= ch.length; s += n / 2) { for (let i = 0; i < n; i++) { re[i] = ch[s + i] * (0.5 - 0.5 * Math.cos(6.283185 * i / n)); im[i] = 0; } fft(re, im); for (let i = 0; i < n / 2; i++) pw[i] += re[i] * re[i] + im[i] * im[i]; }
  let P = 0, F = 0, MA = 0, MF = 0, hiP = 0; for (let i = 1; i < n / 2; i++) { const f = i * buf.sampleRate / n, m = Math.sqrt(pw[i]); P += pw[i]; F += pw[i] * f; MA += m; MF += m * f; if (f > 1000) hiP += pw[i]; }
  const dB = v => Math.round(200 * Math.log10(v || 1e-9)) / 10; let quiet = 1e9, loudest = 0; const w = Math.floor(buf.sampleRate / 2);
  for (let s = 0; s + w <= a.length; s += w) { let e = 0; for (let i = s; i < s + w; i++) e += (a[i] * a[i] + b[i] * b[i]) / 2; e = Math.sqrt(e / w); if (s > w * 6) quiet = Math.min(quiet, e); loudest = Math.max(loudest, e); }
  return { rms: Math.sqrt(sq / a.length), rmsDb: dB(Math.sqrt(sq / a.length)), peak, peakDb: dB(peak), centroidHz: Math.round(F / (P || 1)), centroidMagHz: Math.round(MF / (MA || 1)), above1kDb: Math.round(100 * Math.log10((hiP || 1e-12) / (P || 1e-12))) / 10, quietestHalfSecDb: dB(quiet), loudestHalfSecDb: dB(loudest) };
}
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let L = 2; L <= n; L <<= 1) { const w = -6.283185307 / L; for (let i = 0; i < n; i += L) for (let k = 0; k < L / 2; k++) { const c = Math.cos(w * k), s = Math.sin(w * k), p = i + k, q = p + L / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } }

// ---------------------------------------------------------------- live
let live = null;
export function footstep(kind) { live?.footstep(kind); }        // 'moss', 'leaves', 'snow'

const MASTER = 0.9;
function output(ac) {                          // master gain, then a soft ceiling that normal levels never reach
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
  const g = ac.createGain(); g.connect(lim); return { g, lim }; }

export async function create(ctx) {
  let ac = null, mix = null, master = null, level = 1, side = 1, acc = 1, clock = 0;
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3(), up = new THREE.Vector3(), foot = [0, 0, 0];
  const api = {
    // Call from a tap or a click. Pass an AudioContext to share one.
    async start(shared) {
      if (!ac) { ac = shared && shared.createPanner ? shared : ctx.audio && ctx.audio.createPanner ? ctx.audio : new AudioContext({ latencyHint: 'playback' });
        const o = output(ac); o.lim.connect(ac.destination); master = o.g; master.gain.value = 0; mix = build(ac, master, (Date.now() & 0xffff) + 1); mix.warm(); }
      if (ac.state !== 'running') await ac.resume();
      master.gain.setTargetAtTime(level * MASTER, ac.currentTime, 1.5); return ac; },
    pause(v) { if (ac) v ? ac.suspend() : ac.resume(); }, close() { ac?.close(); ac = mix = master = null; },
    stop() { if (master) master.gain.setTargetAtTime(0, ac.currentTime, 0.3); },
    setLevel(v) { level = clamp(v); if (master) master.gain.setTargetAtTime(level * MASTER, ac.currentTime, 0.15); },
    footstep(kind) { if (!mix || ac.state !== 'running') return; side = -side; f.set(side * 0.12, 0, 0).applyQuaternion(q); foot[0] = pos.x + f.x; foot[1] = groundHeight(pos.x, pos.z); foot[2] = pos.z + f.z; mix.step(kind, foot, ac.currentTime); },
    update(dt, t) {
      if (!mix || ac.state !== 'running') return;
      ctx.camera.getWorldPosition(pos); ctx.camera.getWorldQuaternion(q); const L = ac.listener; f.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
      if (L.positionX) { L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; }
      else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(f.x, f.y, f.z, up.x, up.y, up.z); }
      acc += dt; clock = t; if (acc < 0.1) return; acc = 0; mix.tick(clock, ac.currentTime + 0.02, LOOK.v, pos.x, pos.z); },
    debug: {
      start: a => api.start(a), get state() { return ac ? ac.state : 'not started'; }, pines: PINES.map(p => [p.x, p.z]),
      // Renders the same mix offline and measures it. only: 'wind', 'birds', 'city', 'creak', 'ticks', 'music', or a list; steps: a kind of footstep.
      async render(seconds = 20, look = 0, { only = null, seed = 5, t0 = 0, steps = null, raw = false } = {}) {
        const oc = new OfflineAudioContext(2, Math.ceil(seconds * 44100), 44100), o = output(oc); o.lim.connect(oc.destination); o.g.gain.value = MASTER;
        if (oc.listener.positionY) oc.listener.positionY.value = 1.2;
        const m = build(oc, o.g, seed, steps ? ['none'] : only && [].concat(only)); for (let t = 0; t < seconds; t += 0.1) m.tick(t0 + t, t, look); if (steps) for (let t = 0.2; t < seconds - 0.5; t += 0.6) m.step(steps, [0.1, 0, 0], t);
        const b = await oc.startRendering(), r = measure(b); if (raw) r.buffer = b; return r; },
    },
  };
  live = api; return api;
}
