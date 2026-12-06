// AUDIO — synthesised, nothing sampled, every voice through one master gain
// so mute really mutes. Off until the first key or button, as browsers insist.

export class Audio {
  constructor() { this.ctx = null; this.muted = localStorage.getItem('tooberzMute') === '1'; this.river = null; }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.5; this.master.connect(c.destination);
    // one second of noise, reused by every splash and by the river bed
    const buf = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = this.riverF = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const g = this.river = c.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(this.master); src.start();
  }
  toggle() { this.muted = !this.muted; localStorage.setItem('tooberzMute', this.muted ? '1' : '0'); if (this.master) this.master.gain.value = this.muted ? 0 : 0.5; return this.muted; }
  setRiver(rapid) {
    if (!this.river) return;
    const t = this.ctx.currentTime;
    this.river.gain.setTargetAtTime(0.05 + 0.22 * rapid, t, 0.4);
    this.riverF.frequency.setTargetAtTime(450 + 1800 * rapid, t, 0.4);
  }
  tone(type, f0, f1, dur, vol = 0.3, delay = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  hiss(freq, dur, vol = 0.3) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.35, t + dur); f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  event(e) {
    switch (e.t) {
      case 'twang': this.tone('triangle', 520 + 500 * e.power, 130, 0.16, 0.22); break;
      case 'plop': this.tone('sine', 620, 160, 0.09, 0.14); break;
      case 'skip': this.tone('sine', 900, 500, 0.05, 0.1); break;
      case 'bonk': this.tone('square', 240, 90, 0.12, 0.2); this.tone('sine', 880, 440, 0.1, 0.12); break;
      case 'pickup': [660, 880, 1320].forEach((f, i) => this.tone('triangle', f, f, 0.1, 0.18, i * 0.06)); break;
      case 'boom': this.hiss(500, 0.7, 0.7); this.tone('sine', 160, 40, 0.5, 0.45); if (e.why !== 'balloon') this.tone('sawtooth', 700, 350, 0.12, 0.14); break;
      case 'honk': this.tone('sawtooth', 311, 300, 0.45, 0.28); this.tone('sawtooth', 392, 380, 0.45, 0.24); break;
      case 'whack': this.hiss(e.kind === 'paddle' ? 2400 : 1500, 0.14, 0.3); if (e.hit) this.tone('square', e.kind === 'paddle' ? 180 : 320, 80, 0.14, 0.24); break;
      case 'bump': this.tone('sine', e.hard ? 150 : 210, 60, e.hard ? 0.25 : 0.14, e.hard ? 0.4 : 0.2); this.tone('triangle', 420, 200, 0.08, 0.12); break;
      case 'windup': this.tone('sine', 260, 520, 0.11, 0.1); break;
      case 'bubbled': this.tone('sine', 300, 1200, 0.3, 0.22); break;
      case 'unbubble': this.tone('sine', 1400, 500, 0.06, 0.2); break;
      case 'throw': this.tone('sine', 400, 700, 0.12, 0.14); if (e.kind === 'homing') this.tone('sawtooth', 500, 900, 0.3, 0.12, 0.05); break;
      case 'drop': this.tone('sawtooth', 620, 480, 0.1, 0.14); this.tone('sawtooth', 480, 380, 0.1, 0.12, 0.1); break;
      case 'dunk': this.hiss(1400, 0.5, 0.5); this.tone('sine', 500, 90, 0.35, 0.25); break;
      case 'splash': this.hiss(e.big ? 1100 : 1800, e.big ? 0.45 : 0.22, e.big ? 0.45 : 0.22); break;
      case 'mount': this.tone('triangle', 330, 660, 0.12, 0.18); break;
      case 'hop': this.tone('sine', 260, 520, 0.12, 0.15); break;
      case 'rescue': this.tone('triangle', 440, 880, 0.18, 0.18); this.tone('triangle', 660, 1320, 0.18, 0.14, 0.12); break;
      case 'go': this.tone('square', 880, 880, 0.35, 0.2); break;
      case 'tick': this.tone('square', 440, 440, 0.12, 0.16); break;
      case 'join': this.tone('triangle', 500, 1000, 0.12, 0.2); break;
      case 'finish': [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, 0.22, 0.2, i * 0.1)); break;
    }
  }
}
