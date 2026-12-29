// audio.js — every sound made on the spot: wet noise through a filter that opens and shuts, and round low tones for weight.
export class Sound {
  constructor(ctx, out) { this.c = ctx; this.out = ctx.createGain(); this.out.gain.value = 0.55; const l = ctx.createDynamicsCompressor(); this.out.connect(l); l.connect(out ?? ctx.destination); const n = ctx.sampleRate * 2, b = this.buf = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; 
    const r = this.hall = ctx.createConvolver(), ln = ctx.sampleRate * 1.6, ir = ctx.createBuffer(2, ln, ctx.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let y = 0; for (let i = 0; i < ln; i++) { y += (Math.random() * 2 - 1 - y) * 0.35; q[i] = y * Math.exp(-i / ln * 5); } } r.buffer = ir; const w = ctx.createGain(); w.gain.value = 0.5; r.connect(w); w.connect(this.out); this.last = -1; }
  g(t, a, len, v, wet = 0.4) { const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(this.out); const s = this.c.createGain(); s.gain.value = wet; g.connect(s); s.connect(this.hall); return g; }
  tone(t, f0, f1, len, v, type = 'sine', wet) { const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(this.g(t, 0.004, len, v, wet)); o.start(t); o.stop(t + len + 0.02); }
  wet(t, f0, f1, len, v, q = 5, rate = 1) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(); s.buffer = this.buf; s.playbackRate.value = rate; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); s.connect(f); f.connect(this.g(t, 0.006, len, v)); s.start(t, Math.random()); s.stop(t + len + 0.02); }
  play(n, d, t = this.c.currentTime) {
    const R = Math.random(), big = d === 0 || d?.i === 0;
    if (n === 'shot') { this.tone(t, 620 + R * 60, 210, 0.07, 0.13, 'triangle', 0.15); this.wet(t, 2600, 900, 0.05, 0.10, 1.2); }
    if (n === 'wet' && t - this.last > 0.045) { this.last = t; this.wet(t, 500 + R * 500, 1500 + R * 900, 0.09 + R * 0.05, 0.5, 6, 0.8); this.tone(t, 150 + R * 60, 80, 0.08, 0.18); }
    if (n === 'land') { this.tone(t, big ? 78 : 170, big ? 34 : 80, big ? 0.5 : 0.16, big ? 0.9 : 0.35); this.wet(t, big ? 260 : 600, big ? 900 : 1500, big ? 0.35 : 0.14, big ? 0.7 : 0.3, 3); }
    if (n === 'squeeze') this.wet(t, big ? 240 : 520, big ? 700 : 1300, big ? 0.4 : 0.22, big ? 0.35 : 0.12, 9);
    if (n === 'jump') this.tone(t, big ? 70 : 190, big ? 150 : 420, 0.16, big ? 0.3 : 0.12);
    if (n === 'dash') this.wet(t, 500, 3200, 0.22, 0.45, 1.5);
    if (n === 'hurt') { this.tone(t, 420, 110, 0.35, 0.4, 'triangle'); this.wet(t, 1200, 300, 0.3, 0.6, 3); }
    if (n === 'heart') { this.tone(t, 880, 440, 0.4, 0.28); this.tone(t, 1320, 660, 0.3, 0.12); this.wet(t, 300, 2200, 0.25, 0.8, 4); }
    if (n === 'burst') { this.wet(t, big ? 900 : 1400, big ? 160 : 420, big ? 1.6 : 0.4, big ? 1.1 : 0.6, 2); this.tone(t, big ? 120 : 260, big ? 30 : 90, big ? 1.2 : 0.3, big ? 0.9 : 0.35); }
    if (n === 'beat' && d === 'drain') for (let i = 0; i < 26; i++) { const u = t + 1.6 + i * 0.24 + Math.random() * 0.1; this.wet(u, 220 + i * 9, 420 + Math.random() * 300, 0.2, 0.28, 12); this.tone(u, 140 + Math.random() * 90, 260 + i * 6, 0.12, 0.12); }
    if (n === 'won') [523, 659, 784, 1047].forEach((f, i) => this.tone(t + i * 0.11, f, f * 0.995, 0.7, 0.16, 'triangle', 0.9));
  }
}
