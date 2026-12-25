// THE SOUND OF THE RIDGE. Mostly there is none. A gust comes through the grass
// from your left, the flags take it, the bell on the pole says one thing about
// it, and it is quiet again. Everything is computed here, so there is no file
// and no licence. One master gain; setLevel(0) silences it all.
import * as THREE from 'three';
import * as F from './field.js?v=3';
const RATE = 24000, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function make(ac, sec, fill, rate = RATE) { const n = Math.ceil(sec * rate), b = ac.createBuffer(1, n, rate), d = b.getChannelData(0); fill(d, n, rate); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); if (p) for (let i = 0; i < n; i++) d[i] *= 0.9 / p; return b; }
// noise that joins its own end; `soft` is how much of the top is gone before it starts
const loop = (ac, sec, seed, soft, grain = 0) => make(ac, sec, (d, n, r) => { const R = F.rng(seed), f = r, x = new Float32Array(n + f); let y = 0, z = 0, e = 0; for (let i = 0; i < x.length; i++) { y += ((R() * 2 - 1) - y) * soft; z += (y - z) * soft; if (grain) { if (R() < grain) e = 0.5 + R(); e *= 0.9965; } x[i] = grain ? (y - z) * (0.25 + e) : z; } for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; d[i] = x[i] * Math.sqrt(k) + (i < f ? x[n + i] * Math.sqrt(1 - k) : 0); } });
const bell = (ac, f0) => make(ac, 5, (d, n, r) => { for (const [k, a, tau] of [[1, 1, 1.7], [2.41, 0.38, 0.9], [3.9, 0.20, 0.45], [5.62, 0.10, 0.22]]) for (let i = 0; i < n; i++) { const t = i / r; d[i] += Math.sin(6.2832 * f0 * k * t) * a * Math.exp(-t / tau) * Math.min(1, t / 0.003); } });
const flap = (ac, R) => make(ac, 0.16, (d, n, r) => { let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / r; y += ((R() * 2 - 1) - y) * 0.30; z += (y - z) * 0.25; d[i] = z * Math.exp(-(((t - 0.035) / 0.028) ** 2)); } });
const stepOn = (ac, R, wood) => make(ac, 0.24, (d, n, r) => { let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / r; y += ((R() * 2 - 1) - y) * (wood ? 0.10 : 0.34); z += (y - z) * 0.4; d[i] = wood ? z * Math.exp(-t / 0.018) + 0.16 * Math.sin(6.2832 * 118 * t) * Math.exp(-t / 0.045) : (y - z) * Math.exp(-(((t - 0.07) / 0.045) ** 2)); } });
const chirp = (ac, R) => make(ac, 0.9, (d, n, r) => { let ph = 0; const f = 2500 + 900 * R(), k = 2 + (R() * 3 | 0); for (let q = 0; q < k; q++) { const at = q * (0.14 + 0.05 * R()), L = 0.07 + 0.05 * R(); for (let i = Math.floor(at * r); i < Math.min(n, (at + L) * r); i++) { const u = (i / r - at) / L; ph += 6.2832 * (f * (1 + 0.16 * Math.sin(u * 3.1) - 0.10 * q)) / r; d[i] += Math.sin(ph) * Math.sin(u * Math.PI) ** 2; } } });
const cricket = ac => make(ac, 1.4, (d, n, r) => { for (let q = 0; q < 3; q++) for (let i = 0; i < 0.035 * r; i++) { const at = Math.floor((0.05 + q * 0.055) * r) + i, u = i / (0.035 * r); d[at] += Math.sin(6.2832 * 4150 * i / r) * Math.sin(u * Math.PI); } });

export async function create({ camera }) {
  let ac = null, m = null, level = 1, clock = 0, nBell = 6, nFlap = 0, nBird = 5, nCrick = 2, said = 0; const R = F.rng((Date.now() & 0xffff) + 1), rnd = (a, b) => a + (b - a) * R(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3(), up = new THREE.Vector3();
  // five places in the grass, each listening to its own wind: that is why you hear a gust arrive
  const SPOTS = [[-9, -0.3, -1], [-3.5, -0.2, -5], [0.5, -0.4, 5], [5, -0.3, -4], [10, -0.4, 1]];
  const pan = (x, y, z, ref = 3) => { const p = ac.createPanner(); p.panningModel = 'HRTF'; p.refDistance = ref; p.rolloffFactor = 0.9; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; return p; };
  function build() {
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 10; lim.connect(ac.destination); const out = ac.createGain(); out.gain.value = 0; out.connect(lim);
    const bed = ac.createGain(); bed.gain.value = 0; const src = (b, rate = 1, at = 0) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.start(0, at); return s; }, low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 260; src(loop(ac, 13, 5, 0.05)).connect(low); low.connect(bed); bed.connect(out);
    const hiss = loop(ac, 9, 8, 0.42, 0.0016), grass = SPOTS.map(([x, y, z], i) => { const g = ac.createGain(), lp = ac.createBiquadFilter(), p = pan(x, y, z); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 1500; src(hiss, 0.86 + i * 0.07, i * 1.7).connect(lp); lp.connect(g); g.connect(p); p.connect(out); return { g, lp }; });
    const kit = { bell: [523.25, 587.33, 783.99].map(v => bell(ac, v)), flap: Array.from({ length: 5 }, () => flap(ac, R)), board: [0, 1, 2].map(() => stepOn(ac, R, true)), grass: [0, 1, 2].map(() => stepOn(ac, R, false)), bird: Array.from({ length: 5 }, () => chirp(ac, R)), crick: [cricket(ac)], fire: [loop(ac, 4, 15, 0.12)] };
    return { out, bed, grass, kit };
  }
  function play(b, [x, y, z], gain, { rate = 1, when = 0, ref = 3, low = 0, hold = 0 } = {}) { if (!m || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(), p = pan(x, y, z, ref), t = ac.currentTime + when; s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; if (hold) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.18); g.gain.setTargetAtTime(0, t + hold, 0.25); } let e = s; if (low) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = low; s.connect(l); e = l; } e.connect(g); g.connect(p); p.connect(m.out); s.start(t); if (hold) s.stop(t + hold + 1.4); s.onended = () => p.disconnect(); said++; }
  const P = F.POLE;
  return {
    async start() { if (!ac) { ac = new AudioContext({ latencyHint: 'playback' }); m = build(); } if (ac.state !== 'running') await ac.resume(); m.out.gain.setTargetAtTime(level * 0.9, ac.currentTime, 1.5); return ac; },
    setLevel(v) { level = clamp(v); m?.out.gain.setTargetAtTime(level * 0.9, ac.currentTime, 0.15); }, pause(v) { if (ac) v ? ac.suspend() : ac.resume(); }, close() { ac?.close(); ac = m = null; },
    footstep(on) { if (m) play(m.kit[on][R() * 3 | 0], [pos.x, 0, pos.z], on === 'board' ? 0.13 : 0.07, { rate: rnd(0.88, 1.1) }); },
    // a burner is a long way off: it is late, it is dull, and it is unmistakable
    burner(at, secs) { if (!m) return; const d = pos.distanceTo(at); play(m.kit.fire[0], [at.x, at.y - 10, at.z], 0.42, { hold: secs, when: d / 343, ref: 42, low: 900 }); }, paper(at) { if (m) play(m.kit.flap[0], [at.x, at.y, at.z], 0.09, { rate: 1.7 }); },
    update(dt) {
      if (!m || ac.state !== 'running') return; clock += dt; camera.getWorldPosition(pos); camera.getWorldQuaternion(q); const L = ac.listener, now = ac.currentTime; f.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
      if (L.positionX) { L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; } else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(f.x, f.y, f.z, up.x, up.y, up.z); }
      // below a breath of wind the grass is silent; it does not hiss at you all morning
      SPOTS.forEach(([x, , z], i) => { const g = clamp(F.gustAt(x, z) - 0.30), n = m.grass[i]; n.g.gain.setTargetAtTime(0.17 * g ** 1.3, now, 0.25); n.lp.frequency.setTargetAtTime(700 + 2300 * g, now, 0.3); });
      const here = F.gustAt(pos.x, pos.z), pole = F.gustAt(P.x, P.z); m.bed.gain.setTargetAtTime(0.020 + 0.085 * clamp(here - 0.25), now, 0.5);
      if (clock > nFlap) { nFlap = clock + rnd(0.10, 0.34) / Math.max(0.3, pole); if (pole > 0.45) play(m.kit.flap[R() * 5 | 0], [rnd(-1.5, 3.2), 2.8, rnd(-3.6, -2.9)], 0.055 * pole, { rate: rnd(0.8, 1.2) }); }
      if (clock > nBell && pole > 0.62) { nBell = clock + rnd(7, 16); const k = 1 + (R() * 3 | 0); for (let i = 0, s = 0; i < k; i++) { play(m.kit.bell[R() * 3 | 0], [P.x, P.h, P.z], 0.040 * rnd(0.6, 1), { when: s }); s += rnd(0.5, 1.3); } }
      if (F.LOOK.v < 0.35 && clock > nBird) { nBird = clock + rnd(5, 17); const a = rnd(-0.4, 1.3); play(m.kit.bird[R() * 5 | 0], [Math.sin(a) * 26, 9, -Math.cos(a) * 26], 0.055, { ref: 12, rate: rnd(0.85, 1.05), low: 5200 }); }
      if (F.LOOK.v > 0.65 && clock > nCrick) { nCrick = clock + rnd(1.1, 1.9); const s = SPOTS[R() * 5 | 0]; play(m.kit.crick[0], s, 0.022, { rate: rnd(0.96, 1.04) }); }
    },
    get state() { return ac ? ac.state : 'not started'; }, get said() { return said; }, levels: () => m?.grass.map(n => n.g.gain.value), out: () => m?.out.gain.value };
}
