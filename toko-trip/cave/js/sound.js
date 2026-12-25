// THE SOUND OF THE CAVE: a drop, and how long the place takes to let go of it.
// Everything is computed here, so there is no file and no licence. One master
// gain; setLevel(0) silences it all. Nothing plays before a gesture.
import * as THREE from 'three';
import * as F from './field.js?v=4';
const RATE = 24000, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function make(ac, sec, fill, rate = RATE, ch = 1) { const n = Math.ceil(sec * rate), b = ac.createBuffer(ch, n, rate); for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); fill(d, n, rate, c); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); if (p) for (let i = 0; i < n; i++) d[i] *= 0.9 / p; } return b; }
// A drop is a bubble: the note is the air it takes under, rising as it closes.
const plip = (ac, R) => make(ac, 0.5, (d, n, r) => { const f0 = 560 + R() * 520, up = 1.25 + R() * 0.5, tau = 0.035 + R() * 0.03, at = 0.012 + R() * 0.01; let ph = 0; for (let i = 0; i < n; i++) { const t = i / r; if (t < 0.004) d[i] += (R() - 0.5) * 0.25 * (1 - t / 0.004); const u = t - at; if (u > 0) { ph += 6.2832 * f0 * (1 + (up - 1) * Math.min(1, u / 0.09)) / r; d[i] += Math.sin(ph) * Math.exp(-u / tau) * Math.min(1, u / 0.0015); } } });
const plop = (ac, R) => make(ac, 0.9, (d, n, r) => { let y = 0; for (const [f0, at, a] of [[240, 0.010, 1], [420, 0.05, 0.45], [610, 0.11, 0.25], [350, 0.16, 0.2]]) { let ph = 0; const f = f0 * (0.85 + 0.3 * R()); for (let i = Math.floor(at * r); i < n; i++) { const u = i / r - at; ph += 6.2832 * f * (1 + 0.5 * Math.min(1, u / 0.1)) / r; d[i] += Math.sin(ph) * Math.exp(-u / 0.05) * a * Math.min(1, u / 0.002); } } for (let i = 0; i < n; i++) { const t = i / r; y += ((R() - 0.5) - y) * 0.35; d[i] += y * Math.exp(-t / 0.05) * 0.5; } });
const stepOn = (ac, R) => make(ac, 0.22, (d, n, r) => { let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / r, e = Math.exp(-t / 0.022) + 0.35 * Math.exp(-Math.abs(t - 0.07) / 0.014); y += ((R() - 0.5) - y) * 0.16; z += (y - z) * 0.5; d[i] = z * e; } });
const glass = ac => make(ac, 6, (d, n, r) => { for (const [k, a, tau] of [[1, 1, 1.9], [2.002, 0.22, 1.1], [3.01, 0.06, 0.5]]) for (let i = 0; i < n; i++) { const t = i / r; d[i] += Math.sin(6.2832 * 261.6 * k * t) * a * Math.exp(-t / tau) * Math.min(1, t / 0.05); } });
const hush = (ac, sec, seed) => make(ac, sec, (d, n, r) => { const R = F.rng(seed), f = r, x = new Float32Array(n + f); let y = 0; for (let i = 0; i < x.length; i++) x[i] = y = y * 0.99 + (R() * 2 - 1) * 0.08; for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; d[i] = x[i] * Math.sqrt(k) + (i < f ? x[n + i] * Math.sqrt(1 - k) : 0); } }, 12000);
const room = ac => { const R = F.rng(9); return make(ac, 4.2, (d, n, r, c) => { let y = 0; for (const [at, a] of [[0.021, 0.6], [0.034, 0.5], [0.047, 0.42], [0.071, 0.3]]) d[Math.floor((at + c * 0.004) * r)] += a * 3; for (let i = 0; i < n; i++) { const t = i / r, k = (0.55 * Math.exp(-t / 0.9) + 0.06) * 24000 / r; y += ((R() * 2 - 1) - y) * k; d[i] += y * Math.exp(-t / 0.95) * Math.min(1, t / 0.03); } }, ac.sampleRate, 2); };       // a convolver takes the context's own rate and no other

// a switch thrown in a stone room, and a tube catching
const relay = ac => make(ac, 0.5, (d, n, r) => { const R = F.rng(41); let y = 0; for (let i = 0; i < n; i++) { const t = i / r; y += ((R() * 2 - 1) - y) * 0.35; d[i] = y * (Math.exp(-t / 0.006) + 0.6 * Math.exp(-Math.abs(t - 0.045) / 0.005)) + Math.sin(6.2832 * 128 * t) * Math.exp(-t / 0.05) * 0.5; } });
const tink = ac => make(ac, 0.7, (d, n, r) => { for (const [f, a, k] of [[2310, 1, 0.09], [3890, 0.6, 0.05], [5230, 0.3, 0.03]]) for (let i = 0; i < n; i++) { const t = i / r; d[i] += Math.sin(6.2832 * f * t) * a * Math.exp(-t / k); } });
// what a transformer says, kept so low that you hear it only beside the glass
const hum = ac => make(ac, 1, (d, n, r) => { for (const [f, a] of [[100, 1], [200, 0.5], [300, 0.22], [500, 0.07]]) for (let i = 0; i < n; i++) d[i] += Math.sin(6.2832 * f * i / r) * a; });

const FAR = F.LINE.at(F.LINE.n * 0.55);
let live = null;
export const heard = (x, z, i) => live?.drop(x, z, i), splash = (x, z) => live?.splash(x, z), footstep = () => live?.step(), relayed = on => live?.relay(on);
export { relayed as relay };
export async function create({ camera }) {
  let ac = null, m = null, level = 1, lit = 0, clock = 0, next = 8; const R = F.rng((Date.now() & 0xffff) + 1), pos = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3(), up = new THREE.Vector3(), rnd = (a, b) => a + (b - a) * R();
  function build() {
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.connect(ac.destination); const out = ac.createGain(); out.gain.value = 0; out.connect(lim); const conv = ac.createConvolver(); conv.buffer = room(ac); const wet = ac.createGain(); wet.gain.value = 0.55; conv.connect(wet); wet.connect(out);
    const kit = { plip: Array.from({ length: 9 }, () => plip(ac, R)), plop: [plop(ac, R), plop(ac, R)], step: Array.from({ length: 4 }, () => stepOn(ac, R)), glass: [glass(ac)], relay: relay(ac), tink: tink(ac) };
    // the air in it, so low you notice only when it stops
    const s = ac.createBufferSource(); s.buffer = hush(ac, 11, 4); s.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 150; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 45; const g = ac.createGain(); g.gain.value = 0.05; s.connect(lp); lp.connect(hp); hp.connect(g); g.connect(out); s.start();
    const b = ac.createBufferSource(), bg = ac.createGain(), bp = ac.createPanner(); b.buffer = hum(ac); b.loop = true; bg.gain.value = 0; bp.refDistance = 0.6; bp.rolloffFactor = 1.6; bp.positionX.value = FAR.x; bp.positionY.value = FAR.y; bp.positionZ.value = FAR.z; b.connect(bg); bg.connect(bp); bp.connect(out); b.start(); bg.gain.setTargetAtTime(lit * 0.10, ac.currentTime + 0.5, 0.5);
    return { out, conv, kit, bg };
  }
  function play(b, [x, y, z], gain, { rate = 1, send = 0.6, when = 0 } = {}) { if (!m || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createPanner(), w = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; w.gain.value = send; p.panningModel = 'HRTF'; p.refDistance = 2.5; p.rolloffFactor = 0.8; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; s.connect(g); g.connect(p); p.connect(m.out); g.connect(w); w.connect(m.conv); s.start(ac.currentTime + when); s.onended = () => { p.disconnect(); w.disconnect(); }; }
  const api = {
    async start() { if (!ac) { ac = new AudioContext({ latencyHint: 'playback' }); m = build(); } if (ac.state !== 'running') await ac.resume(); m.out.gain.setTargetAtTime(level * 0.9, ac.currentTime, 1.5); return ac; },
    setLevel(v) { level = clamp(v); m?.out.gain.setTargetAtTime(level * 0.9, ac.currentTime, 0.15); }, pause(v) { if (ac) v ? ac.suspend() : ac.resume(); }, close() { ac?.close(); ac = m = null; },
    drop(x, z, i = 0) { if (m) play(m.kit.plip[i % 9], [x, F.WATER, z], rnd(0.10, 0.17), { rate: rnd(0.94, 1.06), send: 0.9 }); }, splash(x, z) { if (m) play(m.kit.plop[R() * 2 | 0], [x, F.WATER, z], 0.26, { rate: rnd(0.9, 1.15), send: 0.7 }); }, step() { if (m) play(m.kit.step[R() * 4 | 0], [pos.x, 0, pos.z], rnd(0.10, 0.15), { rate: rnd(0.9, 1.1), send: 0.35 }); },
    relay(on) { lit = on ? 1 : 0; if (!m) return; const { x, y, z } = F.SWITCH; play(m.kit.relay, [x, y, z], 0.30, { rate: on ? 1 : 0.86, send: 0.8 }); if (on) for (const [w, g] of [[0.22, 0.020], [0.62, 0.030], [1.05, 0.024]]) play(m.kit.tink, [FAR.x, FAR.y, FAR.z], g, { rate: rnd(0.92, 1.08), send: 1, when: w }); m.bg.gain.setTargetAtTime(lit * 0.10, ac.currentTime + 0.4 * lit, on ? 0.5 : 0.03); },
    update(dt, t) { if (!m || ac.state !== 'running') return; clock += dt; camera.getWorldPosition(pos); camera.getWorldQuaternion(q); const L = ac.listener; f.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q); if (L.positionX) { L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; } else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(f.x, f.y, f.z, up.x, up.y, up.z); }
      if (F.LOOK.v > 0.5 && clock > next) { next = clock + rnd(16, 34); let s = 0; const n = 2 + (R() * 3 | 0), sc = [0, 3, 5, 7, 10, 12, 15]; let k = R() * 4 | 0; for (let i = 0; i < n; i++) { play(m.kit.glass[0], [rnd(-6, 6), 5, rnd(-13, -4)], 0.035 * F.LOOK.v, { rate: Math.pow(2, (sc[k] - 5) / 12), send: 1, when: s }); k = clamp(k + (R() * 5 | 0) - 2, 0, 6); s += rnd(0.8, 2.2); } } },
    get state() { return ac ? ac.state : 'not started'; } };
  live = api; return api;
}
