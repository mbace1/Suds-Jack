// THE SOUND OF THE DUNES. Between gusts there is the fire and nothing else. In
// one, sand hisses past you and the cloth overhead takes hold. And if you set a
// face sliding, the dune sings: grains rolling over each other in step, one low
// note near a hundred times a second, as some dunes really do. Everything is
// computed here, so there is no file and no licence. setLevel(0) silences it all.
import * as THREE from 'three';
import * as F from './field.js?v=3';
const RATE = 24000, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function make(ac, sec, fill, rate = RATE) { const n = Math.ceil(sec * rate), b = ac.createBuffer(1, n, rate), d = b.getChannelData(0); fill(d, n, rate); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); if (p) for (let i = 0; i < n; i++) d[i] *= 0.9 / p; return b; }
// noise that joins its own end; `soft` is how much of the top is gone before it starts
const loop = (ac, sec, seed, soft, grain = 0) => make(ac, sec, (d, n, r) => { const R = F.rng(seed), f = r, x = new Float32Array(n + f); let y = 0, z = 0, e = 0; for (let i = 0; i < x.length; i++) { y += ((R() * 2 - 1) - y) * soft; z += (y - z) * soft; if (grain) { if (R() < grain) e = 0.5 + R(); e *= 0.9965; } x[i] = grain ? (y - z) * (0.25 + e) : z; } for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; d[i] = x[i] * Math.sqrt(k) + (i < f ? x[n + i] * Math.sqrt(1 - k) : 0); } });
const pop = (ac, R) => make(ac, 0.09, (d, n, r) => { let y = 0; const f = 900 + 2600 * R(); for (let i = 0; i < n; i++) { const t = i / r; y += ((R() * 2 - 1) - y) * 0.6; d[i] = (y * 0.8 + 0.5 * Math.sin(6.2832 * f * t)) * Math.exp(-t / (0.004 + 0.010 * R() * 0.3)); } });
// the note wanders a little and beats against itself; the grains hiss on top of it
const song = ac => make(ac, 15, (d, n, r) => { const R = F.rng(98); let a = 0, b = 0, hiss = 0, low = 0; for (let i = 0; i < n; i++) { const t = i / r, f = 97 + 4 * Math.sin(t * 0.9) + 2 * Math.sin(t * 2.3) - 5 * Math.max(0, t - 6) / 9, swell = F.smooth(0.5, 3.2, t) * Math.exp(-Math.max(0, t - 5) / 2.6); a += 6.2832 * f / r; b += 6.2832 * (f * 1.012 + 0.6 * Math.sin(t * 1.7)) / r; const beat = 0.72 + 0.28 * Math.sin(t * 5.1 + 2 * Math.sin(t * 0.8));
  let v = 0; for (const [k, g] of [[1, 1], [2, 0.52], [3, 0.30], [4, 0.13], [5, 0.07]]) v += g * (Math.sin(a * k) + 0.7 * Math.sin(b * k + k)); hiss += ((R() * 2 - 1) - hiss) * 0.5; low += (hiss - low) * 0.08; d[i] = v * swell * beat * 0.36 + (hiss - low) * 0.30 * F.smooth(0, 0.7, t) * Math.exp(-Math.max(0, t - 4) / 2.8); } });
const flap = (ac, R) => make(ac, 0.16, (d, n, r) => { let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / r; y += ((R() * 2 - 1) - y) * 0.30; z += (y - z) * 0.25; d[i] = z * Math.exp(-(((t - 0.035) / 0.028) ** 2)); } });
const stepOn = (ac, R, wood) => make(ac, 0.24, (d, n, r) => { let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / r; y += ((R() * 2 - 1) - y) * (wood ? 0.10 : 0.34); z += (y - z) * 0.4; d[i] = wood ? z * Math.exp(-t / 0.018) + 0.16 * Math.sin(6.2832 * 118 * t) * Math.exp(-t / 0.045) : (y - z) * Math.exp(-(((t - 0.07) / 0.045) ** 2)); } });

export async function create({ camera }) {
  let ac = null, m = null, level = 1, clock = 0, nFlap = 0, nPop = 1, said = 0; const R = F.rng((Date.now() & 0xffff) + 1), rnd = (a, b) => a + (b - a) * R(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3(), up = new THREE.Vector3();
  // four places on the sand, each listening to its own wind: that is why you hear a gust arrive
  const SPOTS = [[-10, 0, -2], [-2, 0, -8], [2, 0, 7], [11, 0, 1]], Fi = F.FIRE;
  const pan = (x, y, z, ref = 3) => { const p = ac.createPanner(); p.panningModel = 'HRTF'; p.refDistance = ref; p.rolloffFactor = 0.9; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; return p; };
  function build() {
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 10; lim.connect(ac.destination); const out = ac.createGain(); out.gain.value = 0; out.connect(lim);
    const src = (b, rate = 1, at = 0) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.start(0, at); return s; };
    const hiss = loop(ac, 9, 8, 0.55, 0.0016), sand = SPOTS.map(([x, y, z], i) => { const g = ac.createGain(), lp = ac.createBiquadFilter(), p = pan(x, y, z); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 2400; src(hiss, 0.9 + i * 0.07, i * 1.7).connect(lp); lp.connect(g); g.connect(p); p.connect(out); return { g, lp }; });
    const burn = ac.createGain(), bp = pan(Fi.x, 0.3, Fi.z, 1.2); burn.gain.value = 0; src(loop(ac, 6, 15, 0.10)).connect(burn); burn.connect(bp); bp.connect(out);
    const kit = { flap: Array.from({ length: 5 }, () => flap(ac, R)), pop: Array.from({ length: 6 }, () => pop(ac, R)), sand: [0, 1, 2].map(() => stepOn(ac, R, false)), rug: [0, 1, 2].map(() => stepOn(ac, R, true)), song: song(ac) };
    return { out, sand, burn, kit };
  }
  function play(b, [x, y, z], gain, { rate = 1, when = 0, ref = 3, low = 0 } = {}) { if (!m || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(), p = pan(x, y, z, ref), t = ac.currentTime + when; s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; let e = s; if (low) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = low; s.connect(l); e = l; } e.connect(g); g.connect(p); p.connect(m.out); s.start(t); s.onended = () => p.disconnect(); said++; }
  return {
    async start() { if (!ac) { ac = new AudioContext({ latencyHint: 'playback' }); m = build(); } if (ac.state !== 'running') await ac.resume(); m.out.gain.setTargetAtTime(level * 0.9, ac.currentTime, 1.5); return ac; },
    setLevel(v) { level = clamp(v); m?.out.gain.setTargetAtTime(level * 0.9, ac.currentTime, 0.15); }, pause(v) { if (ac) v ? ac.suspend() : ac.resume(); }, close() { ac?.close(); ac = m = null; },
    footstep(on) { if (m) play(m.kit[on][R() * 3 | 0], [pos.x, 0, pos.z], on === 'rug' ? 0.06 : 0.09, { rate: rnd(0.72, 0.92), low: on === 'rug' ? 500 : 3200 }); },
    // the face is across the trough, so it reaches you a moment after you see it go
    hum(at) { if (m) play(m.kit.song, [at.x, at.y, at.z], 0.60, { ref: 22, rate: rnd(0.94, 1.06), when: 0.25 + pos.distanceTo(at) / 343 }); },
    update(dt) {
      if (!m || ac.state !== 'running') return; clock += dt; camera.getWorldPosition(pos); camera.getWorldQuaternion(q); const L = ac.listener, now = ac.currentTime; f.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
      if (L.positionX) { L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; } else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(f.x, f.y, f.z, up.x, up.y, up.z); }
      // no wind, no hiss: there is no steady bed under this
      SPOTS.forEach(([x, , z], i) => { const g = clamp(F.gustAt(x, z) - 0.24), n = m.sand[i]; n.g.gain.setTargetAtTime(0.10 * g ** 1.4, now, 0.3); n.lp.frequency.setTargetAtTime(1400 + 3200 * g, now, 0.3); });
      const here = F.gustAt(0, 0), night = F.LOOK.v; m.burn.gain.setTargetAtTime((0.030 + 0.045 * night) * (1 + here), now, 0.3);
      if (clock > nPop) { nPop = clock + rnd(0.12, 1.5) * (1.7 - night); play(m.kit.pop[R() * 6 | 0], [Fi.x + rnd(-0.2, 0.2), 0.2, Fi.z + rnd(-0.2, 0.2)], rnd(0.015, 0.075) * (0.6 + 0.4 * night), { ref: 1.2, rate: rnd(0.7, 1.3) }); }
      if (clock > nFlap) { nFlap = clock + rnd(0.12, 0.42) / Math.max(0.3, here); if (here > 0.42) play(m.kit.flap[R() * 5 | 0], [rnd(-2, 2), 2.2, rnd(-1.4, 1.9)], 0.050 * here, { rate: rnd(0.55, 0.85) }); }
    },
    get state() { return ac ? ac.state : 'not started'; }, get said() { return said; }, levels: () => m?.sand.map(n => n.g.gain.value), out: () => m?.out.gain.value };
}
