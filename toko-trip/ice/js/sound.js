// THE SOUND OF THE ICE. Mostly there is none. The ice takes up the cold with a
// note now and then, somewhere far down the lake: a crack sends every pitch at once,
// the high ones run through the sheet faster than the low, and what reaches you is a
// falling whistle. A stone does it too. Everything is computed here, so there is no
// file and no licence. setLevel(0) silences it all.
import * as THREE from 'three';
import * as F from './field.js?v=1';
const RATE = 24000, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function make(ac, sec, fill, rate = RATE) { const n = Math.ceil(sec * rate), b = ac.createBuffer(1, n, rate), d = b.getChannelData(0); fill(d, n, rate); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); if (p) for (let i = 0; i < n; i++) d[i] *= 0.9 / p; return b; }
// noise that joins its own end; `soft` is how much of the top is gone before it starts
const loop = (ac, sec, seed, soft, grain = 0) => make(ac, sec, (d, n, r) => { const R = F.rng(seed), f = r, x = new Float32Array(n + f); let y = 0, z = 0, e = 0; for (let i = 0; i < x.length; i++) { y += ((R() * 2 - 1) - y) * soft; z += (y - z) * soft; if (grain) { if (R() < grain) e = 0.5 + R(); e *= 0.9965; } x[i] = grain ? (y - z) * (0.25 + e) : z; } for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; d[i] = x[i] * Math.sqrt(k) + (i < f ? x[n + i] * Math.sqrt(1 - k) : 0); } });
// the whistle: from f0 down to f1, `fall` how quickly; and the lake's own answer after it
const whistle = (ac, R, f0, f1, fall, ring, sec) => make(ac, sec, (d, n, r) => { let a = 0, b = 0, y = 0; for (let i = 0; i < n; i++) { const t = i / r, f = f1 + (f0 - f1) * Math.exp(-t / fall) + f1 * 0.35 * Math.exp(-t / (ring * 0.6)); a += 6.2832 * f / r; b += 6.2832 * f * 1.506 / r; y += ((R() * 2 - 1) - y) * 0.4; d[i] = (Math.sin(a) + 0.34 * Math.sin(b) * Math.exp(-t / (ring * 0.4)) + 0.5 * y * Math.exp(-t / 0.004)) * Math.exp(-t / ring) * Math.min(1, t / 0.0008); }
  for (const [at, k] of [[0.113, 0.34], [0.247, 0.20], [0.431, 0.11]]) { const o = Math.floor(at * r); for (let i = n - 1; i >= o; i--) d[i] += d[i - o] * k; } });
const stepOn = (ac, R, snow) => make(ac, snow ? 0.34 : 0.12, (d, n, r) => { let y = 0, z = 0, a = 0; for (let i = 0; i < n; i++) { const t = i / r; y += ((R() * 2 - 1) - y) * 0.42; z += (y - z) * 0.25; a += 6.2832 * (520 + 260 * Math.sin(t * 21)) / r; d[i] = snow ? ((y - z) * (R() < 0.35 ? 1 : 0.35) + 0.10 * Math.sin(a) * Math.sin(a * 2.7)) * Math.exp(-(((t - 0.12) / 0.075) ** 2)) : z * Math.exp(-t / 0.012) + 0.25 * Math.sin(6.2832 * 210 * t) * Math.exp(-t / 0.02); } });

export async function create({ camera }) {
  let ac = null, m = null, level = 1, clock = 0, nSing = 6, said = 0; const R = F.rng((Date.now() & 0xffff) + 1), rnd = (a, b) => a + (b - a) * R(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3(), up = new THREE.Vector3();
  // four places on the ice, each listening to its own wind: that is why you hear a gust arrive
  const SPOTS = [[-10, 0, -2], [-2, 0, -8], [2, 0, 7], [11, 0, 1]];
  const pan = (x, y, z, ref = 3) => { const p = ac.createPanner(); p.panningModel = 'HRTF'; p.refDistance = ref; p.rolloffFactor = 0.9; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; return p; };
  function build() {
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 10; lim.connect(ac.destination); const out = ac.createGain(); out.gain.value = 0; out.connect(lim);
    const src = (b, rate = 1, at = 0) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.start(0, at); return s; };
    const hiss = loop(ac, 9, 8, 0.55, 0.0016), sand = SPOTS.map(([x, y, z], i) => { const g = ac.createGain(), lp = ac.createBiquadFilter(), p = pan(x, y, z); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 2400; src(hiss, 0.9 + i * 0.07, i * 1.7).connect(lp); lp.connect(g); g.connect(p); p.connect(out); return { g, lp }; });
    const kit = { pew: Array.from({ length: 6 }, (_, i) => whistle(ac, R, 6800, 620 + i * 130, 0.016, 0.075, 0.9)), far: Array.from({ length: 5 }, (_, i) => whistle(ac, R, 2600, 74 + i * 19, 0.050 + i * 0.008, 0.62, 2.6)), snow: [0, 1, 2].map(() => stepOn(ac, R, true)), ice: [0, 1, 2].map(() => stepOn(ac, R, false)) };
    return { out, sand, kit };
  }
  function play(b, [x, y, z], gain, { rate = 1, when = 0, ref = 3, low = 0 } = {}) { if (!m || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(), p = pan(x, y, z, ref), t = ac.currentTime + when; s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; let e = s; if (low) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = low; s.connect(l); e = l; } e.connect(g); g.connect(p); p.connect(m.out); s.start(t); s.onended = () => p.disconnect(); said++; }
  return {
    async start() { if (!ac) { ac = new AudioContext({ latencyHint: 'playback' }); m = build(); } if (ac.state !== 'running') await ac.resume(); m.out.gain.setTargetAtTime(level * 0.9, ac.currentTime, 1.5); return ac; },
    setLevel(v) { level = clamp(v); m?.out.gain.setTargetAtTime(level * 0.9, ac.currentTime, 0.15); }, pause(v) { if (ac) v ? ac.suspend() : ac.resume(); }, close() { ac?.close(); ac = m = null; },
    footstep(on) { if (m) play(m.kit[on][R() * 3 | 0], [pos.x, 0, pos.z], on === 'snow' ? 0.09 : 0.07, { rate: rnd(0.82, 1.05), low: on === 'snow' ? 4200 : 1400 }); },
    // each time it strikes; farther off it comes later, lower and longer
    chirp(at, k, thud) { if (!m) return; const d = pos.distanceTo(at); if (thud) return play(m.kit.snow[0], [at.x, 0.1, at.z], 0.10, { ref: 6, rate: 0.6, low: 900 }); play(m.kit.pew[R() * 6 | 0], [at.x, 0.1, at.z], 0.05 + 0.26 * k, { ref: 9, rate: rnd(0.92, 1.1) * (1 - 0.35 * F.smooth(5, 90, d)), when: d / 343 }); },
    sing() { if (!m) return; const a = rnd(-1.3, 1.3), d = rnd(45, 190), n = 1 + (R() * 3 | 0); for (let i = 0; i < n; i++) play(m.kit.far[R() * 5 | 0], [Math.sin(a + i * 0.12) * d, 0, -Math.cos(a + i * 0.12) * d], rnd(0.16, 0.36), { ref: 34, rate: rnd(0.75, 1.35), when: i * rnd(0.25, 0.9), low: 2400 }); },
    update(dt) {
      if (!m || ac.state !== 'running') return; clock += dt; camera.getWorldPosition(pos); camera.getWorldQuaternion(q); const L = ac.listener, now = ac.currentTime; f.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
      if (L.positionX) { L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; } else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(f.x, f.y, f.z, up.x, up.y, up.z); }
      // no wind, no hiss: there is no steady bed under this
      SPOTS.forEach(([x, , z], i) => { const g = clamp(F.gustAt(x, z) - 0.24), n = m.sand[i]; n.g.gain.setTargetAtTime(0.055 * g ** 1.4, now, 0.3); n.lp.frequency.setTargetAtTime(1400 + 3200 * g, now, 0.3); });
      if (clock > nSing) { nSing = clock + rnd(16, 46); this.sing(); }
    },
    get state() { return ac ? ac.state : 'not started'; }, get said() { return said; }, levels: () => m?.sand.map(n => n.g.gain.value), out: () => m?.out.gain.value };
}
