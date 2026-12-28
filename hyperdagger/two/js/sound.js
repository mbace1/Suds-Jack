// two/sound.js — the first game's kit, with a desk behind it.
//   what lives and dies ─► master ─┐
//   what can kill you   ─► front  ─┼─► volume ─► limiter ─► your ears
//   the season's music  ─► music ──┘        (and a last soft edge, so nothing ever clips)
// When something on `front` speaks, the other two step back for a moment, so a warning is never under a crowd.
import { AudioKit } from '../../js/audio.js?v=85';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hz = (root, semi) => root * 2 ** (semi / 12);
/** Three songs, each a table: four bars of chords, and which steps each voice plays. Every layer has the flow it waits for. */
export const SONGS = {
  // the disc: A with a flat second, a limping bass, dry
  ember: { level: 2.5, music: .38, root: 55, bpm: 132, steps: 16, drone: 0, bars: [[0, 7, 12], [0, 7, 13], [1, 8, 13], [-2, 5, 10]], bass: { on: [0, 3, 6, 10], wave: 'sawtooth', cut: 420, long: 2.6, loud: .12 }, arp: { from: .42, on: [0, 2, 4, 6, 8, 10, 12, 14], up: 24, wave: 'square', cut: 1500, long: 1.3, loud: .036 }, kick: { from: .55, on: [0, 4, 8, 12] }, hat: { from: .7, on: [2, 6, 10, 14], hz: 6500 }, lead: { from: .84, notes: { 0: 36, 6: 37, 10: 31, 14: 34 }, wave: 'sawtooth', cut: 2600, long: 3, loud: .030 } },
  // the island: six to the bar, D, bells over a long low note, nothing hits hard
  sea: { level: 1.6, music: .42, root: 73.42, bpm: 92, steps: 12, drone: 500, bars: [[0, 3, 7], [5, 9, 12], [-2, 2, 5], [3, 7, 10]], bass: { on: [0, 7], wave: 'triangle', cut: 700, long: 6, loud: .17 }, arp: { from: .40, on: [0, 2, 4, 5, 7, 9, 11], up: 24, wave: 'sine', cut: 6000, long: 5, loud: .050 }, kick: { from: .62, on: [0] }, hat: { from: .72, on: [3, 9], hz: 3800 }, lead: { from: .82, notes: { 0: 31, 4: 34, 8: 36 }, wave: 'triangle', cut: 4000, long: 6, loud: .045 } },
  // the road: E, eight to the bar and never off the pedal: its bass and drum do not wait for you, the rest does
  road: { level: 2.1, music: .62, root: 41.2, bpm: 150, steps: 16, drone: -500, always: .45, bars: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], bass: { on: [0, 2, 4, 6, 8, 10, 12, 14], up: 12, wave: 'sawtooth', cut: 620, long: 1.5, loud: .10 }, arp: { from: .22, on: [0, 1, 3, 4, 6, 7, 9, 10, 12, 13, 15], up: 36, wave: 'square', cut: 2100, long: 1, loud: .030 }, kick: { on: [0, 4, 8, 12] }, hat: { from: .10, on: [2, 6, 10, 14], hz: 7500 }, clap: { from: .40, on: [4, 12] }, lead: { from: .60, notes: { 0: 48, 3: 46, 6: 43, 10: 41, 13: 43 }, wave: 'sawtooth', cut: 3200, long: 3.4, loud: .032 } },
};
export class Sound extends AudioKit {
  constructor(opt = { sound: 1, music: 1 }) { super(); this.opt = opt; this.song = SONGS.ember; }
  ensure() {
    super.ensure(); if (this.vol) return; const c = this.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    this.wall = c.createDynamicsCompressor(); this.wall.threshold.value = -9; this.wall.knee.value = 6; this.wall.ratio.value = 14; this.wall.attack.value = .002; this.wall.release.value = .14;
    const edge = c.createWaveShaper(), n = 1025, to = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, a = Math.abs(x); to[i] = Math.sign(x) * (a < .7 ? a : .7 + .26 * Math.tanh((a - .7) / .26)); } edge.curve = to; this.wall.connect(edge).connect(c.destination);
    this.vol = g(0, this.wall); this.step = g(1, this.vol); this.master.disconnect(); this.master.connect(this.step); this.front = g(.62, this.vol); this.mus = g(0, this.step); this.levels(this.opt);
  }
  /** Sound is everything; music is its own switch under it. Halves are halves to the ear, not to the number. */
  levels(o) { this.opt = o; if (!this.vol) return; const t = this.ctx.currentTime, k = v => (v >= 1 ? 1 : v > 0 ? .4 : 0); this.vol.gain.setTargetAtTime(this.song.level * k(o.sound), t, .03); this.mus.gain.setTargetAtTime(this.song.music * k(o.music), t, .05); }
  /** Play this in front: whatever `f` plays goes past the crowd, and the crowd steps back for as long as it takes to hear it. */
  loudly(f, long = .45) { if (!this.ctx || !this.front) { f(); return; } const was = this.master, t = this.ctx.currentTime, g = this.step.gain; this.master = this.front; try { f(); } finally { this.master = was; } g.cancelScheduledValues(t); g.setTargetAtTime(.42, t, .015); g.setTargetAtTime(1, t + long, .16); }
  begin(id) { this.song = SONGS[id] || SONGS.ember; this.levels(this.opt); if (this._drone) for (const o of this._drone.oscs) o.detune.setTargetAtTime(this.song.drone, this.ctx.currentTime, .2); }
  musicStart() { if (!this.ctx || this._music) return; const bus = this.ctx.createGain(); bus.gain.value = 0; bus.connect(this.mus); this._music = { bus, next: this.ctx.currentTime + .1, n: 0, f: 0, was: this.ctx.currentTime }; }
  /** Once a frame: the disc is quiet and what lives on it is loud. The music is something you earn, and lose with the flow. */
  play(sim) {
    const m = this._music, S = this.song; if (!this.ctx || !m) return; const now = this.ctx.currentTime, tick = 60 / S.bpm / (S.steps === 12 ? 3 : 4); m.f += (sim.flow - m.f) * (1 - Math.exp(-(now - m.was) * 3)); m.was = now;
    m.bus.gain.setTargetAtTime(Math.max(S.always || 0, clamp((sim.flow - .22) * 2.2, 0, 1)), now, .5); this._drone?.g.gain.setTargetAtTime(.055 * (1 - .5 * m.f), now, .4); if (m.next < now - .25) m.next = now + .02;
    while (m.next < now + .15) { this._bar(S, m, m.next, tick); m.n++; m.next += tick; }
  }
  _bar(S, m, t, tick) {
    const i = m.n % S.steps, bar = S.bars[Math.floor(m.n / S.steps) % S.bars.length], f = m.f, on = v => v && f >= (v.from || 0) && v.on.includes(i);
    if (on(S.bass)) { const B = S.bass, h = hz(S.root, bar[0] + (B.up || 0)); this._note(B, h, tick, t, m.bus); this._note({ ...B, wave: 'sine', loud: B.loud * .7 }, h, tick, t, m.bus); }
    if (on(S.arp)) this._note(S.arp, hz(S.root, bar[S.arp.on.indexOf(i) % bar.length] + S.arp.up + (S.arp.on.indexOf(i) % 6 > 2 ? 12 : 0)), tick, t, m.bus);
    if (S.lead && f >= S.lead.from && i in S.lead.notes) this._note(S.lead, hz(S.root, S.lead.notes[i] + (bar[0] > 0 ? 0 : bar[0] === 0 ? 0 : -2)), tick, t, m.bus);
    if (on(S.kick)) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); g.gain.setValueAtTime(.26, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(g).connect(m.bus); o.start(t); o.stop(t + .2); }
    if (on(S.hat)) this._puff(S.hat.hz, 'highpass', .035, .07, t, m.bus); if (on(S.clap)) this._puff(1700, 'bandpass', .12, .13, t, m.bus);
  }
  _note(V, f, tick, t, to) { const c = this.ctx, o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(), end = t + tick * V.long; o.type = V.wave; o.frequency.value = f; l.type = 'lowpass'; l.frequency.setValueAtTime(V.cut * 1.8, t); l.frequency.exponentialRampToValueAtTime(V.cut, t + tick); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(V.loud, t + .006); g.gain.exponentialRampToValueAtTime(.0008, end); o.connect(l).connect(g).connect(to); o.start(t); o.stop(end + .02); this.onnote?.(f, t); }
  _puff(f, type, long, loud, t, to) { const c = this.ctx, n = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noiseBuf; n.loop = true; l.type = type; l.frequency.value = f; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.001, t + long); n.connect(l).connect(g).connect(to); n.start(t, Math.random() * .3); n.stop(t + long + .02); }
}
