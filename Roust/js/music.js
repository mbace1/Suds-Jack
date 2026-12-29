// The instruments. What they play is decided in core/score.js.
import { notes, tempo, mood } from './core/score.js?v=10';
const HZ = m => 440 * 2 ** ((m - 69) / 12), AHEAD = 0.28;
export class Music {
  constructor(c, out) {
    this.c = c; this.k = 0; this.at = 0; this.bpm = 94; const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    this.level = gain(0); this.dip = gain(1); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 12000; this.tone.Q.value = 0.4; this.in = gain(1); this.in.connect(this.tone).connect(this.dip).connect(this.level).connect(out);
    const d = this.echo = c.createDelay(2), f = gain(0.36), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2600; d.delayTime.value = 0.48; this.send = gain(0.32); this.send.connect(d); d.connect(l).connect(f).connect(d); l.connect(this.in);
    const n = c.sampleRate, b = this.noise = c.createBuffer(1, n, n), a = b.getChannelData(0); let s = 1; for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; a[i] = s / 1073741823.5 - 1; }
  }
  // One note: waves through a filter, shaped by a loudness curve.
  play(t, o) { const c = this.c, g = c.createGain(), end = t + o.a + o.d; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.g, t + o.a); if (o.hold) g.gain.setValueAtTime(o.g, t + o.a + Math.min(o.hold, o.d * 0.8)); g.gain.exponentialRampToValueAtTime(0.0001, end);
    let to = g; if (o.cut) { const f = c.createBiquadFilter(); f.type = o.kind || 'lowpass'; f.Q.value = o.q || 0.7; f.frequency.setValueAtTime(o.cut, t); if (o.cut2) f.frequency.exponentialRampToValueAtTime(o.cut2, end); f.connect(g); to = f; }
    for (const [type, f, v = 1, f2] of o.w) { const w = type === 'noise' ? c.createBufferSource() : c.createOscillator(); if (type === 'noise') { w.buffer = this.noise; w.loop = true; } else { w.type = type; w.frequency.setValueAtTime(f, t); if (f2) w.frequency.exponentialRampToValueAtTime(f2, t + Math.min(o.d, 0.09)); } if (v === 1) w.connect(to); else { const m = c.createGain(); m.gain.value = v; w.connect(m).connect(to); } w.start(t, type === 'noise' ? t * 7.3 % 0.9 : undefined); w.stop(end + 0.02); }
    g.connect(this.in); if (o.wet) { const m = c.createGain(); m.gain.value = o.wet; g.connect(m).connect(this.send); } }
  voice(t, q, len, s) {
    const f = HZ(q.m), d = q.d * len, g = q.g, wild = 1 + Math.min(3, s.wild) * 0.004;
    if (q.v === 'line') this.play(t, { a: 0.004, d: 0.5, g, w: [['triangle', f], ['sine', f * 2, 0.25]], wet: 0.7 });
    else if (q.v === 'glass') this.play(t, { a: 0.05, d: 0.7, g, w: [['sine', f], ['sine', f * 1.007, 0.8], ['sine', f * 2.76, 0.2]], wet: 0.9 });
    else if (q.v === 'drone') this.play(t, { a: 0.4, hold: d * 0.7, d, g, cut: 420, w: [['triangle', f], ['sine', f * 1.003]] });
    else if (q.v === 'kick') this.play(t, { a: 0.002, d: 0.24, g, w: [['sine', 128, 1, 44]] });
    else if (q.v === 'snare') this.play(t, { a: 0.001, d: 0.13, g, cut: 1700, q: 0.6, kind: 'bandpass', w: [['noise', 0], ['triangle', 185, 0.6, 140]] });
    else if (q.v === 'hat') this.play(t, { a: 0.001, d: 0.04, g, cut: 7500, kind: 'highpass', w: [['noise', 0]] });
    else if (q.v === 'bass') this.play(t, { a: 0.006, d: d + 0.08, g, cut: 260 + g * 3600, cut2: 140, q: 3, w: [['sawtooth', f, 0.7], ['square', f * 0.5 * wild, 0.35], ['sine', f, 0.6]] });
    else if (q.v === 'mallet') this.play(t, { a: 0.002, d: 0.26, g, w: [['sine', f], ['sine', f * 3.94, 0.22], ['triangle', f * wild, 0.35]], wet: 0.35 });
    else if (q.v === 'bell') this.play(t, { a: 0.002, d: 1.5, g, w: [['sine', f], ['sine', f * 2.41, 0.35], ...(f < 1500 ? [['sine', f * 5.2 * wild, 0.12]] : [])], wet: 0.8 });
    else if (q.v === 'chord') this.play(t, { a: 0.35, hold: d * 0.6, d: d * 0.9, g, cut: 700, cut2: 1900, w: [['sawtooth', f, 0.6], ['sawtooth', f * 1.006 * wild, 0.6]], wet: 0.3 });
    else if (q.v === 'lead') this.play(t, { a: 0.008, d: d + 0.1, g, cut: 3400, cut2: 700, q: 4, w: [['sawtooth', f], ['square', f * 1.004 * wild, 0.5]], wet: 0.5 });
  }
  // Writes the notes that start before `until`.
  fill(s, until) { let n = 0; while (this.at < until && n++ < 64) { if (this.k % 16 === 0) { this.bpm = tempo(s); this.echo.delayTime.setTargetAtTime(45 / this.bpm, this.at, 0.05); if (s.low > 0.2) for (const x of [0, 0.22]) this.play(this.at + x, { a: 0.005, d: 0.16, g: 0.3 * s.low, w: [['sine', 62, 1, 40]] }); } const len = 15 / this.bpm; for (const q of notes(this.k, s)) this.voice(this.at + (this.k % 2 ? len * 0.06 : 0), q, len, s); this.at += len; this.k++; } }
  // Called every frame. A hidden tab stops calling, and the music picks up at the next beat.
  tick(sim, mode, vol) {
    const c = this.c, t = c.currentTime, s = mood(sim, mode === 'menu' ? 'menu' : 'play'); if (this.at < t) { this.at = t + 0.06; this.k = Math.ceil(this.k / 4) * 4; }
    if (this.key !== s.key + s.boss) { this.key = s.key + s.boss; this.k = Math.ceil(this.k / 16) * 16; }
    this.level.gain.setTargetAtTime(vol * (mode === 'play' ? 0.62 : mode === 'menu' ? 0.5 : 0.3), t, 0.25); this.tone.frequency.setTargetAtTime(mode === 'pause' || mode === 'over' ? 480 : sim.slow > 0 ? 900 : 12000 * 0.12 ** s.low, t, 0.12); if (vol > 0) this.fill(s, t + AHEAD); else this.at = t;
  }
  // Steps aside for a moment so a big hit is heard.
  duck(depth = 0.35, back = 0.35) { const g = this.dip.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.012); g.setTargetAtTime(1, t + 0.09, back); }
}
