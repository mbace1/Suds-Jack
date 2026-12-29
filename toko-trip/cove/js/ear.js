// WHAT THE WEATHER SOUNDS LIKE. A shower is a great many single drops, each in
// its own place: a hush far out that walks in over the water, then ticks on the
// sand, the boards and the leaves behind you, then only the leaves. A fire is
// silence with small cracks in it. Far thunder comes long after its light. All of
// it is worked out here, and all of it goes through the listener like the rest.
import * as THREE from 'three';
import { rng } from './shade.js?v=5';
import { RAIN, STORM, DIR, LONG } from './weather.js?v=2';
const TAU = 6.2832, SR = 24000;
function make(ac, sec, fill) { const n = Math.ceil(sec * SR), b = ac.createBuffer(1, n, SR), d = b.getChannelData(0); fill(d, n); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); if (p) for (let i = 0; i < n; i++) d[i] *= 0.9 / p; return b; }
// a loop that joins its own end
const loop = (ac, sec, gen) => make(ac, sec, (d, n) => { const f = SR, x = new Float32Array(n + f); gen(x); for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; d[i] = x[i] * Math.sqrt(k) + (i < f ? x[n + i] * Math.sqrt(1 - k) : 0); } });
const hush = (ac, seed) => loop(ac, 7, x => { const R = rng(seed); let a = 0, b = 0, c = 0; for (let i = 0; i < x.length; i++) { a += (R() * 2 - 1 - a) * 0.5; b += (a - b) * 0.5; c += (b - c) * 0.05; x[i] = b - c; } });
// kind 0 on water, 1 on leaf, 2 on sand and boards
const patter = (ac, sec, seed, rate, kind) => loop(ac, sec, x => { const R = rng(seed); for (let k = 0; k < rate * x.length / SR; k++) { const at = R() * x.length | 0, amp = 0.15 + 0.85 * R() ** 4, f = [900 + 2600 * R(), 260 + 900 * R() * R(), 130 + 420 * R()][kind], L = [0.016, 0.009, 0.006][kind] * (0.6 + R()) * SR; for (let i = 0; i < L * 4 && at + i < x.length; i++) x[at + i] += amp * Math.exp(-i / L) * (kind ? Math.sin(TAU * f * i / SR) * 0.6 + (R() - 0.5) * 0.7 * Math.exp(-i / (L * 0.2)) : Math.sin(TAU * f * (1 + 0.25 * i / (L * 4)) * i / SR)); } });
const thunder = ac => make(ac, 9, (d, n) => { let y = 0, z = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / SR; y += (Math.random() * 2 - 1 - y) * 0.018; z += (y - z) * 0.022; if (Math.random() < 1.6 / SR) e = 0.4 + 0.6 * Math.random(); e *= 0.99996; d[i] = z * (0.25 + e) * Math.min(1, t / 0.6) * Math.exp(-t / 3.4); } });
const pop = ac => make(ac, 0.09, (d, n) => { let y = 0; const f = 900 + 2600 * Math.random(), L = 0.004 + 0.004 * Math.random(); for (let i = 0; i < n; i++) { const t = i / SR; y += (Math.random() * 2 - 1 - y) * 0.6; d[i] = (y * 0.8 + 0.5 * Math.sin(TAU * f * t)) * Math.exp(-t / L); } });
const hiss = ac => make(ac, 1.6, (d, n) => { let y = 0; for (let i = 0; i < n; i++) { const u = i / n, v = Math.random() * 2 - 1; y += (v - y) * 0.25; d[i] = (v - y) * Math.min(1, u / 0.05) * (1 - u) ** 2; } });
const knock = ac => make(ac, 0.3, (d, n) => { for (const [f, a, q] of [[190, 1, 0.045], [430, 0.5, 0.020], [1100, 0.25, 0.008]]) for (let i = 0; i < n; i++) { const t = i / SR; d[i] += Math.sin(TAU * f * t) * a * Math.exp(-t / q); } });

export function createEar({ listener, scene, fire, boards }) {
  let ac = null, m = null, nPop = 1, stormy = 0, said = 0, hissed = false; const rnd = (a, b) => a + (b - a) * Math.random();
  const place = (x, y, z, ref, roll = 0.9) => { const h = new THREE.Object3D(), p = new THREE.PositionalAudio(listener); h.position.set(x, y, z); p.setRefDistance(ref); p.setRolloffFactor(roll); p.setDistanceModel('inverse'); h.add(p); scene.add(h); const g = ac.createGain(); g.gain.value = 0; p.setNodeSource(g); return { h, g }; };
  const voice = (b, at, ref, cut, rate = 1, from = 0) => { const v = place(...at, ref), l = ac.createBiquadFilter(), s = ac.createBufferSource(); l.type = 'lowpass'; l.frequency.value = cut; s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(l); l.connect(v.g); s.start(0, from); v.l = l; return v; };
  const once = (b, v, gain, rate = 1, cut = 0) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; let e = s; if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; s.connect(l); e = l; } e.connect(g); g.connect(v.g); s.start(); said++; };
  function build() {
    const leaf = patter(ac, 8, 9, 230, 1), wet = patter(ac, 7, 5, 380, 0), sand = patter(ac, 6, 21, 150, 2);
    m = { front: voice(hush(ac, 3), [0, -0.5, 60], 26, 900), water: [voice(wet, [3.5, -0.8, 6], 4, 5000), voice(wet, [-4.5, -0.8, 6], 4, 5000, 0.93, 3)], leaf: [voice(leaf, [-3, 3, -5], 3.2, 2300), voice(leaf, [3.5, 3, -5.5], 3.2, 2300, 0.9, 4)], sand: [voice(sand, [boards.x + 1.2, 0, boards.z + 0.6], 1.6, 3200), voice(sand, [boards.x - 1.2, 0, boards.z - 0.2], 1.6, 3200, 1.07, 2)],
      fire: place(fire.x, fire.y, fire.z, 1.2), sky: place(-150, 60, 200, 150, 0.6), kit: { pop: [0, 1, 2, 3, 4, 5].map(() => pop(ac)), thunder: thunder(ac), hiss: hiss(ac), knock: [0, 1].map(() => knock(ac)) } };
    m.fire.g.gain.value = 1; m.sky.g.gain.value = 1;
  }
  return {
    start(context) { if (!ac) { ac = context; build(); } },
    feed() { if (!m) return; once(m.kit.knock[Math.random() * 2 | 0], m.fire, 0.16, rnd(0.85, 1.1)); for (let i = 0; i < 6; i++) setTimeout(() => m && once(m.kit.pop[i], m.fire, rnd(0.03, 0.09), rnd(0.7, 1.3)), 90 + i * rnd(50, 130)); },
    update(dt, t, heat, storm) {
      if (!m || ac.state !== 'running') return; const now = ac.currentTime, set = (v, g, s = 0.4) => v.g.gain.setTargetAtTime(g, now, s), R = RAIN, here = R.here, ahead = R.head < 0, near = !R.live ? 0 : ahead ? Math.exp(R.head / 110) : R.head > LONG ? Math.exp((LONG - R.head) / 110) : 1, s = ahead ? Math.max(-110, R.head) : Math.min(110, Math.max(0, R.head - LONG));
      m.front.h.position.set(s * DIR.x, 0, s * DIR.z); m.front.l.frequency.setTargetAtTime(600 + 1900 * near, now, 0.5); set(m.front, 0.13 * near * (1 - 0.75 * here));
      for (const v of m.water) set(v, 0.12 * here); for (const v of m.sand) set(v, 0.11 * here); for (const v of m.leaf) set(v, 0.17 * Math.max(here, 0.22 * R.damp));       // the leaves drip on after it
      if (!hissed && here > 0.25) { hissed = true; if (heat > 0.25) once(m.kit.hiss, m.fire, 0.11); } if (!R.live) hissed = false;
      if ((nPop -= dt) <= 0) { nPop = rnd(0.12, 2.2) / (0.35 + heat); if (heat > 0.14) once(m.kit.pop[Math.random() * 6 | 0], m.fire, rnd(0.012, 0.065) * (0.4 + 0.6 * heat), rnd(0.7, 1.3)); }
      const S = STORM; if (S.heard !== null && t > S.heard) { S.heard = null; m.sky.h.position.set(storm.x * 220, 60, storm.z * 220); once(m.kit.thunder, m.sky, 0.20, rnd(0.8, 1), 240); }
      if (R.live && stormy !== R.count && R.head > -260) { stormy = R.count; m.sky.h.position.set(DIR.x * -220, 60, DIR.z * -220); once(m.kit.thunder, m.sky, 0.34, 1, 400); }
    },
    levels: () => m && { front: m.front.g.gain.value, water: m.water[0].g.gain.value, leaf: m.leaf[0].g.gain.value, sand: m.sand[0].g.gain.value }, get said() { return said; },
  };
}
