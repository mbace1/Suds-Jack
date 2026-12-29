// audio.js — synthesised, never sampled. Every voice goes through one master
// gain, so mute really mutes and a sound added later inherits it. Browsers
// keep audio asleep until a gesture; unlock() is called from the first one.
import { TUNING } from './tuning.js?v=206';

const A = TUNING.audio;

export class Sound {
  // `volume` 0..1 scales the master (1.x's VOLUME, v81); 0 is silence
  constructor() { this.ctx = null; this.master = null; this.on = true; this.volume = 1; this._shot = 0; this._noise = null; }
  get level() { return this.on ? A.master * this.volume : 0; }

  // v125 (the state audit): the context's own state, for a test or an agent ('none' before the first gesture)
  get state() { return this.ctx ? this.ctx.state : 'none'; }
  unlock() {
    // anything but running is woken: 'suspended', and Safari's 'interrupted' (a call, the phone locked), which the
    // first cut ignored — the game then stayed silent for the rest of the run
    if (this.ctx) { if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.attach(new AC());
  }
  // the master on `ctx` (the live context, or an offline one for a render):
  // through a limiter (v58) that only a pile-up ever reaches
  attach(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.level;
    const L = A.limit, lim = ctx.createDynamicsCompressor();
    lim.threshold.value = L.threshold; lim.knee.value = 0; lim.ratio.value = L.ratio; lim.attack.value = L.attack; lim.release.value = L.release;
    this.master.connect(lim); lim.connect(ctx.destination);
    const n = ctx.sampleRate;
    this._noise = ctx.createBuffer(1, n, n);
    const d = this._noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  // many of one sound at once (a brood landing, a dash boom's kills): the
  // first few are heard and the rest would only pile up past full scale —
  // twenty-one arrivals' thuds in one instant clipped (v58, measured)
  _gate(type) {
    const max = A.gate[type];
    if (!max || !this.ctx) return true;
    const t = this.ctx.currentTime, g = (this._gates ??= {})[type] ??= { t: -1, n: 0 };
    if (t - g.t > A.gate.window) { g.t = t; g.n = 0; }
    return ++g.n <= max;
  }

  setOn(on) { this.on = on; this._apply(); }
  setVolume(v) { this.volume = Math.max(0, Math.min(1, v)); this.on = this.volume > 0; this._apply(); }
  _apply() { if (this.master) this.master.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.02); }

  _tone(type, f0, f1, dur, vol, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  _hiss(dur, vol, f0, f1, q = 1, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this._noise; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  // v195: a pod's shot (TUNING.shots.of[…].sound): every `every`th volley speaks, each a hair off the last (`vary`), so
  // twenty minutes of it is not one sample; a `hold` is a single voice kept sounding while the volleys come
  _weapon(V) {
    if (!this.ctx) return;
    if (V.hold) { this._hold(V.hold); return; }
    if (this._shot++ % (V.every ?? 1)) return;
    const k = 1 + (Math.random() * 2 - 1) * (V.vary ?? 0);
    for (const [type, f0, f1, dur, vol, when = 0] of V.tones ?? []) this._tone(type, f0 * k, f1 * k, dur, vol, when);
    if (V.hiss) { const [dur, vol, f0, f1, q] = V.hiss; this._hiss(dur, vol, f0 * k, f1 * k, q); }
  }
  // one voice, made at the first shot and let go `time` s after the last
  _hold({ type, f, vol, time, from, ease, sink }) {
    const t = this.ctx.currentTime; let H = this._held;
    if (H?.ctx !== this.ctx) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = 0; o.connect(g); g.connect(this.master); o.start(t); H = this._held = { ctx: this.ctx, o, g, end: -1 }; }
    if (t > H.end) { H.since = t; H.o.frequency.cancelScheduledValues(t); H.o.frequency.setValueAtTime(f * from, t); H.o.frequency.exponentialRampToValueAtTime(f, t + ease * 4); }   // (it starts a little sharp and settles)
    const v = vol * (1 - (1 - sink[1]) * Math.min(1, (t - H.since) / sink[0]));
    H.g.gain.cancelScheduledValues(t); H.g.gain.setTargetAtTime(v, t, ease); H.g.gain.setTargetAtTime(0, t + time, ease * 1.6); H.end = t + time + ease * 4;
  }

  // one call per sim event
  event(e) {
    if (!this._gate(e.type)) return;
    switch (e.type) {
      // v173: the menus answer. A tick as the ring moves, two notes up for a button pressed, two down for back —
      // short, the tick under a shot's level and the notes under a hit's (measured: 0.027, 0.057 and 0.048 at the
      // output against a shot's 0.032 and a hit's 0.071); on SOUND's volume like every other voice. A.ui scales them
      case 'uiMove': if (A.ui > 0) this._tone('triangle', 1320, 1320, 0.03, 0.03 * A.ui); break;
      case 'uiPick': if (A.ui > 0) { this._tone('triangle', 660, 660, 0.06, 0.06 * A.ui); this._tone('triangle', 990, 990, 0.09, 0.06 * A.ui, 0.05); } break;
      case 'uiBack': if (A.ui > 0) { this._tone('triangle', 660, 660, 0.06, 0.05 * A.ui); this._tone('triangle', 440, 440, 0.09, 0.05 * A.ui, 0.05); } break;
      case 'shot': {
        const V = TUNING.shots.of[e.fam]?.sound;   // v195: a pod has a voice of its own; the bare gun's chirp is as it was
        if (V && e.round && !V.hold) break;   // (a BURST's three knocks are the volley's, said once as it leaves: its other rounds are in them)
        if (V) this._weapon(V); else if ((this._shot++ & 1) === 0) this._tone('square', 1500, 900, 0.035, 0.035);
        break;
      }
      // 1.x's gels fire silently; a quiet tick is 2.0's, and a WEEVA's spiral
      // (6-15 a second) would turn it into a drone, so those stay silent
      case 'gelShot': if (!e.spiral) this._tone('triangle', 520, 300, 0.09, 0.04); break;
      case 'hit': this._tone('sine', 300, 160, 0.06, 0.08); break;
      case 'shove': this._tone('sine', 180, 90, 0.08, 0.12); break;   // v4's body-check thump
      // 1.x's death voices by family (main.js:4476-4480, audio.js:243-249): a
      // blob, a cube's crunch, and a species' own where it has one (TORO, BAMBU)
      case 'kill': {
        // HEAT (v52): every kill's voice rides up with the multiplier it was made at
        const S = TUNING.species[e.kind], d = S?.deathSound, k = 1 + TUNING.heat.sound.pitch * ((e.m || 1) - 1);
        if (d) { this._tone(d.wave, d.f0 * k, d.f1 * k, d.dur, d.vol); if (d.noiseVol) this._hiss(d.noiseDur, d.noiseVol, 1400 * k, 200, 1.2); }
        else if (S?.family === 'cube') { this._tone('square', 380 * k, 55 * k, 0.18, 0.22); this._hiss(0.13, 0.09, 1400 * k, 200, 1.2); }
        else this._tone('sine', 420 * k, 75 * k, 0.22, 0.22);
        break;
      }
      // a heat level crossed: a chime a step up the scale each level; thrown away by a hit, a fall
      case 'heat':
        if (e.up) { const f = 440 * 2 ** ((e.mult - 2) * 2 / 12); this._tone('triangle', f, f * 1.5, 0.12, 0.08); }
        else if (e.hit) this._tone('triangle', 900, 180, 0.35, 0.1);
        break;
      case 'heal': [523, 659, 784, 1047].forEach((f, i) => this._tone('sine', f, f, 0.14, 0.1, i * 0.07)); break;
      case 'bank': [659, 880, 1175].forEach((f, i) => this._tone('triangle', f, f, 0.1, 0.12, i * 0.05)); break;
      case 'potLost': this._tone('sawtooth', 500, 90, 0.4, 0.1); break;
      case 'scream': {   // 1.x sirenScream (audio.js:258-263), from the species' own tuning
        const s = TUNING.species[e.kind]?.sound;
        for (const v of s?.scream ?? []) this._tone(v.wave, v.from, v.to, v.dur, v.vol);
        if (s?.noise) this._hiss(s.noise.dur, s.noise.vol, 800, 2400, 0.8);
        break;
      }
      case 'lobLand': this._tone('sine', 150, 55, 0.28, 0.2); this._hiss(0.16, 0.12, 900, 300); break;   // 1.x lobSplash
      // v103: HARDCADE's corpse fire warns: a rising tick as the seed is laid, a dull puff where a corpse too close could not bite
      case 'revengeSeed': this._tone('triangle', 620, 1040, 0.1, 0.05); break;
      case 'revengeFizzle': this._hiss(0.12, 0.05, 1400, 500); break;
      // v106: a strand snaps (a wet twang, lower for a death than for a dash's cut); an escort scatters (a rising squeal)
      case 'strandCut': this._tone('triangle', e.by === 'dash' ? 880 : 520, e.by === 'dash' ? 260 : 180, 0.14, 0.12); this._hiss(0.1, 0.08, 2200, 700); break;
      case 'escortScatter': this._tone('sawtooth', 300, 700, 0.18, 0.06); break;   // one a window (TUNING.audio.gate)
      // a campaign room's goal moving on (v46): a step made chimes, an orb gone out falls, the heart hurt thumps
      case 'chStep':
        if (e.what === 'orbLost') this._tone('triangle', 520, 180, 0.22, 0.12);
        else if (['gate', 'orb', 'hill', 'leg', 'order', 'hunt', 'nest', 'lure', 'stray', 'pad'].includes(e.what)) { this._tone('sine', 660, 990, 0.12, 0.12); if (e.n >= e.of) this._tone('sine', 990, 1320, 0.18, 0.12, 0.1); }
        break;
      case 'heart': this._tone('sine', 140, 70, 0.18, 0.2); break;
      // v202: a nest pours (a wet cough), its shutter (iron, up or down); a grate about to blow (a rising hiss), and steam
      case 'nestPour': this._tone('sine', 170, 70, 0.16, 0.14); this._hiss(0.14, 0.1, 900, 300); break;
      case 'nestDoor': this._tone('square', e.shut ? 210 : 320, e.shut ? 120 : 420, 0.07, 0.07); this._hiss(0.08, 0.08, 2600, 1200); break;
      // v204 a CARRY room and a TORO crash
      case 'strayTaken': this._tone('sine', 520 + 70 * Math.min(6, e.n), 780 + 90 * Math.min(6, e.n), 0.09, 0.1); break;
      case 'strayLost': this._tone('triangle', 620, 260, 0.2, 0.12); break;
      case 'blockPush': this._hiss(0.18, 0.06, 1200, 500); break;
      case 'blockHit': this._tone('sine', 130, 60, 0.18, Math.min(0.24, 0.05 * e.v)); this._hiss(0.08, 0.07, 1800, 600); break;
      // v205 the wire through a third body: a taut string plucked, a step higher for each one more
      case 'row': { const f = 520 * 2 ** (2 * Math.min(4, e.n - 3) / 12); this._tone('triangle', f * 1.02, f, 0.28, 0.13); this._tone('sine', f * 2, f * 2, 0.16, 0.06, 0.02); break; }
      case 'toroCrash': this._tone('sine', 95, 34, 0.45, 0.34); this._hiss(0.3, 0.2, 2400, 300); this._tone('square', 240, 90, 0.12, 0.08); break;
      case 'ventWarn': this._hiss(0.7, 0.05, 900, 2600); break;
      case 'ventBlow': this._hiss(0.5, 0.2, 2600, 700); this._tone('sine', 110, 50, 0.3, 0.16); break;
      // the worlds' own bosses (v45): their big moments have a voice; the
      // world gels that share these events stay as quiet as they were
      case 'hopLand': if (e.big) { this._tone('sine', 120, 38, 0.4, 0.32); this._hiss(0.25, 0.14, 700, 120); } break;
      case 'wormUp': if (e.big) { this._tone('sawtooth', 70, 160, 0.35, 0.18); this._hiss(0.35, 0.12, 400, 1400); } break;
      case 'vent': if (e.big) this._hiss(0.8, 0.16, 2400, 900, 0.7); break;
      case 'stall': this._tone('square', 300, 90, 0.3, 0.14); this._tone('square', 240, 70, 0.3, 0.12, 0.12); break;
      case 'charge': this._tone('sawtooth', 220, 520, 0.25, 0.14); this._hiss(0.3, 0.1, 600, 2600); break;
      case 'bite': if (e.big) this._tone('square', 520, 120, 0.16, 0.18); break;
      case 'skid': if (e.big) { this._tone('triangle', 900, 300, 0.12, 0.12); this._hiss(0.12, 0.1, 3000, 1500); } break;
      case 'bubble': if (e.big) this._tone('sine', 700, 1400, 0.12, 0.2); break;
      case 'dashBoom': this._hiss(0.25, 0.3, 2200, 200, 1); this._tone('square', 220, 60, 0.2, 0.2); break;
      // 1.x's tinks: a WARDEN's aura (shieldTink, audio.js:255), else a plate (plateTink, audio.js:266)
      case 'block': if (e.by === 'aura') this._tone('triangle', 1900, 1400, 0.05, 0.10); else this._tone('square', 720, 480, 0.06, 0.15); break;
      // a boss's act change or a twin's rage: 1.x phaseShift (audio.js:270-273), two rising saws 0.13 s apart
      case 'phase': this._tone('sawtooth', 160, 230, 0.22, 0.32); this._tone('sawtooth', 210, 320, 0.26, 0.30, 0.13); break;
      case 'weapon': [0, 0.08, 0.16].forEach((w, i) => this._tone('square', 660 * [1, 1.25, 1.5][i], 660 * [1, 1.25, 1.5][i], 0.12, 0.06, w)); break;
      // a cleared room's grade stamped on its card (tuning/cleared.js): the thump and the wet of it as it lands, then its notes
      case 'stamp': {
        const C = TUNING.cleared, S = C.sound, at = e.still ? 0 : C.drop, notes = S.notes[e.grade] ?? S.notes.D, end = at + S.after + (notes.length - 1) * S.gap;
        this._tone('sine', 150, 42, 0.24, S.thump, at); this._tone('square', 95, 48, 0.07, S.thump * 0.35, at);
        this._hiss(0.2, S.wet, 1500, 260, 1, at);
        notes.forEach((f, i) => { const last = i === notes.length - 1; this._tone('triangle', f, f, last ? S.hold : 0.12, S.vol, last ? end : at + S.after + i * S.gap); });
        for (const f of S.chord[e.grade] ?? []) this._tone('triangle', f, f, S.hold, S.vol * 0.5, end);
        break;
      }
      case 'curtainWarn': this._tone('sawtooth', 300, 420, 0.25, 0.12); break;
      case 'clear': this._tone('triangle', 520, 780, 0.3, 0.1); break;
      // a world change (sim/worlds.js): the floor goes down the plughole —
      // a long falling gurgle — and the droplet lands in the next world with
      // a plop, and a rising three-note for the new place
      // SURVIVAL's floor (sim/reshape.js): three warning blips, then the slam
      case 'reshapeWarn': [0, 0.55, 1.1, 1.65].forEach((d, i) => this._tone('square', i === 3 ? 1320 : 880, i === 3 ? 1320 : 880, 0.07, 0.07, d)); break;
      case 'reshape': this._hiss(0.35, 0.3, 2400, 150, 1); this._tone('sine', 110, 38, 0.45, 0.3); break;
      case 'worldOut': this._hiss(2.4, 0.22, 1800, 90, 2); this._tone('sawtooth', 330, 38, 2.6, 0.1); this._tone('sine', 90, 30, 2.2, 0.16, 0.4); break;
      case 'worldLand':
        this._tone('sine', 640, 130, 0.2, 0.22); this._hiss(0.22, 0.14, 1400, 300);
        [392, 523, 659].forEach((f, i) => this._tone('triangle', f, f, 0.22, 0.09, 0.25 + i * 0.12)); break;
      case 'hurt': this._tone('sawtooth', 160, 45, 0.4, 0.2); this._hiss(0.3, 0.2, 600, 120); break;

      // the pickups' voices, as 1.x reused them (audio.js:242-292, 374-377):
      // pickup() on a take and a good gate, shieldTink() on a dud, milestone()
      // on a chain and a bounty paid, shooterPing() when a bounty is marked,
      // a moth's blob death; a DASH pod's level up rides the pod's own chime
      case 'pickup': case 'gateDash':
        if (e.dud) this._tone('triangle', 1900, 1400, 0.05, 0.10);
        else [392, 523, 659].forEach((f, i) => this._tone('sine', f, f, 0.13, 0.18, i * 0.06));
        break;
      // v107: a fuse bursts (a thump under a hiss); a slalom gate pings, higher the further down the line; a threading rings out
      case 'fuse': this._tone('sine', 140, 40, 0.45, 0.3); this._hiss(0.4, 0.22, 1800, 160, 1); break;
      case 'slalom': this._tone('triangle', 660 * [1, 1.26, 1.5][Math.min(2, (e.n || 1) - 1)], 660 * [1, 1.26, 1.5][Math.min(2, (e.n || 1) - 1)], 0.09, 0.12); break;
      case 'threaded': [784, 988, 1175, 1568].forEach((f, i) => this._tone('triangle', f, f, 0.12, 0.13, i * 0.06)); break;
      // v112: a giant gathers (a low groan rising to the slam) and slams (a heavy thud under a burst of noise)
      case 'slamWarn': this._tone('sawtooth', 55, 95, e.t || 0.9, 0.05); this._tone('sine', 70, 120, e.t || 0.9, 0.06); break;
      case 'slam': this._tone('sine', 110, 32, 0.5, 0.36); this._hiss(0.35, 0.16, 700, 120, 1); break;
      // v111: the driveway's ball comes off something — a hollow vinyl boing, louder the harder it came on
      case 'ballBounce': this._tone('sine', 230 + 120 * (e.k || 0), 150, 0.16, 0.05 + 0.12 * (e.k || 0)); this._tone('triangle', 460, 300, 0.07, 0.03); break;
      // v110: a sewer ram — steam hissing in its slot as it warns, a heavy iron thump as it punches
      case 'ramWarn': this._hiss(0.8, 0.07, 3200, 1400, 0.8); this._tone('sine', 90, 110, 0.7, 0.05); break;
      case 'ram': this._tone('sine', 120, 38, 0.35, 0.32); this._tone('square', 220, 60, 0.12, 0.06); this._hiss(0.25, 0.12, 900, 200, 1); break;
      // v109: a world cleared — a rising fanfare under the card, longer than a wave's
      case 'worldClear': [523, 659, 784, 1047, 1319].forEach((f, i) => this._tone('triangle', f, f, i === 4 ? 0.5 : 0.16, 0.13, i * 0.09)); break;
      case 'gateChain': case 'bountyPaid': [523, 659, 784].forEach((f, i) => this._tone('triangle', f, f, 0.14, 0.18, i * 0.07)); break;
      case 'bounty': this._tone('square', 1150, 1150, 0.06, 0.13); this._tone('square', 1550, 1550, 0.07, 0.11, 0.075); break;
      case 'mothShot': this._tone('sine', 420, 75, 0.22, 0.22); break;
      case 'dashLevel': if (e.up) [0, 0.08, 0.16].forEach((w, i) => this._tone('square', 660 * [1, 1.25, 1.5][i], 660 * [1, 1.25, 1.5][i], 0.12, 0.06, w)); break;
      case 'graze': this._tone('sine', 2400, 2600, 0.03, 0.04); break;
      case 'spawn': this._hiss(0.25, 0.05, 900, 500, 3); break;
      // an arrival's thud lands when its swell in has (TUNING.gel.swell), not
      // on top of the spawn hiss; a brood let out lands at once
      case 'land': this._tone('sine', 140, 70, 0.1, 0.1, e.arrive ? TUNING.gel.swell : 0); break;
      case 'wall': this._tone('sine', 120, 80, 0.06, 0.05 * e.hard); break;
      case 'over': this._tone('sawtooth', 220, 40, 1.2, 0.18); break;
    }
  }
}
