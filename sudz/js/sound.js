// All the sound there is. One machine playing one long track, and you are in the
// band: nothing you do makes "a sound effect", it makes a note, in the key, on the
// next sixteenth. The track is built in LAYERS and your chain is what adds them;
// lose the chain and they fall away. A great wave is the break, landing is the drop.
//
//   voice → its bus → (pump, echo, hall) → duck → compressor → soft ceiling → master
//
// Nothing goes round the master, so mute is mute. Everything is synthesised.
const hz = m => 440 * Math.pow(2, (m - 69) / 12), TAU = Math.PI * 2;
const clock = () => (typeof performance !== 'undefined' ? performance.now() : 0), clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---- the track, one movement a wave: a key, four chords (as steps of the minor
// scale), a bass line, a running line and what your own notes sound like
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MOVES = [
  { key: 45, chords: [0, 5, 2, 6], bass: 'offbeat', run: '0.2.4.2.0.2.5.4.', arp: [0, 2, 4, 7, 4, 2], voice: 'glass' },
  { key: 43, chords: [0, 0, 5, 6], bass: 'roll',    run: '0..0.3..0.0.5.3.', arp: [0, 4, 2, 7, 4, 9], voice: 'pluck' },
  { key: 48, chords: [0, 3, 5, 4], bass: 'gallop',  run: '0.0.7.0.4.0.2.0.', arp: [0, 2, 4, 6, 4, 2], voice: 'square' },
  { key: 41, chords: [0, 2, 6, 5], bass: 'roll',    run: '00.0.7.00.4.0.6.', arp: [4, 7, 9, 7, 4, 2], voice: 'glass' },
  { key: 46, chords: [0, 6, 5, 6], bass: 'offbeat', run: '0.4.0.5.0.4.0.7.', arp: [0, 4, 7, 11, 7, 4], voice: 'pluck' },
  { key: 44, chords: [0, 5, 3, 6], bass: 'gallop',  run: '0..7..0.4..2..0.', arp: [7, 4, 2, 0, 2, 4], voice: 'glass' },
  { key: 50, chords: [0, 2, 5, 6], bass: 'roll',    run: '0.0.0.7.0.0.5.4.', arp: [0, 7, 4, 9, 7, 11], voice: 'square' },
];
// THE SURF BAND, on its own or sat in with the machines. One riff a wave, two bars long,
// as steps of the scale up from the chord; its own chords when it plays alone, and the
// raised seventh over the last one, which is what makes a surf tune a surf tune.
const SURF = [
  { chords: [0, 0, 3, 4], riff: '0.0.2.4.4.2.4.5.4.2.0.2.0.......' }, { chords: [0, 3, 0, 4], riff: '7777666655554444' + '5.4.2.4.0.......' },
  { chords: [0, 5, 3, 4], riff: '0.4.7.4.0.4.7.9.' + '7.5.4.5.4.2.0...' }, { chords: [0, 0, 5, 4], riff: '0022442200224455' + '7.7.5.5.4.4.2.1.' },
  { chords: [0, 3, 5, 4], riff: '4...2.4.5...4.2.' + '4.4.2.2.0.0.....' }, { chords: [0, 6, 5, 4], riff: '7.77.77.6.66.66.' + '5.55.55.4.4.2.0.' },
  { chords: [0, 3, 4, 0], riff: '0246420224686420' + '4.5.4.2.0...0...' },
];
export const STYLES = ['blend', 'electro', 'surf'];
const BASS = { offbeat: '..x...x...x...x.', roll: '.xxx.xxx.xxx.xxo', gallop: '..xx..xx..xx.oxx' };
export const moveOf = wave => MOVES[(Math.max(1, wave | 0) - 1) % MOVES.length];
export const bpmOf = wave => Math.min(142, 126 + (Math.max(1, wave | 0) - 1) * 2);
const note = (mv, degree) => mv.key + MINOR[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7);        // a step of the scale, as a key on a piano

// ---- drums, drawn once and then only played back, which keeps a phone happy
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
function draw(ctx, sec, fn, level = .9) {
  const sr = ctx.sampleRate, n = Math.max(1, Math.floor(sec * sr)), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); fn(d, sr, n);
  let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); const k = p ? level / p : 0, tail = Math.min(n, Math.floor(sr * .012));
  for (let i = 0; i < n; i++) d[i] *= k * (i > n - tail ? (n - i) / tail : 1); return b;
}
function makeKit(ctx) {
  const k = {}, later = (name, fn) => { let b = null; Object.defineProperty(k, name, { get: () => b || (b = fn()) }); }, metal = [2, 3.01, 4.16, 5.43, 6.79, 8.21];
  const cym = (sec, dec, tone, base) => draw(ctx, sec, (d, sr, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr; let s = 0; for (const m of metal) s += (base * m * t) % 1 < .5 ? 1 : -1; const x = s / 6 * tone + rnd() * (1 - tone), y = x - a; a = x; const z = y - b; b = y; d[i] = z * Math.exp(-t / dec) * Math.min(1, i / 20); } });
  later('kick', () => draw(ctx, .42, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (47 + 210 * Math.exp(-t / .016) + 60 * Math.exp(-t / .06)) / sr; d[i] = Math.tanh(2.6 * Math.sin(ph) * Math.exp(-t / .15)) + rnd() * .3 * Math.exp(-t / .002); } }));
  later('hat', () => cym(.06, .014, .5, 560)); later('open', () => cym(.24, .07, .5, 560)); later('ride', () => cym(.5, .16, .75, 430)); later('crash', () => cym(2, .55, .3, 320));
  later('clap', () => draw(ctx, .26, (d, sr, n) => { let a = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = rnd(); l += (x - l) * .5; const y = l - a; a += (l - a) * .12; d[i] = y * (t < .03 ? Math.exp(-(t % .01) / .004) : Math.exp(-(t - .03) / .065)); } }));
  later('snare', () => draw(ctx, .2, (d, sr, n) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = rnd(), h = x - a * .8; a = x; d[i] = h * Math.exp(-t / .05) + .8 * Math.sin(TAU * 205 * t) * Math.exp(-t / .04); } }));
  later('tom', () => draw(ctx, .34, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (92 + 130 * Math.exp(-t / .03)) / sr; d[i] = Math.tanh(1.5 * Math.sin(ph) * Math.exp(-t / .1)); } }));
  // a string: a burst of noise going round a loop as long as the note, losing its top as it goes, through a small amp
  for (let g = 0; g < 8; g++) later('gtr' + g, () => draw(ctx, 1.1, (d, sr, n) => { const f = hz(40 + g * 6), L = sr / f - .38, N_ = Math.floor(L), fr = L - N_, M = N_ + 1, z = new Float32Array(M); let l = 0; for (let i = 0; i < M; i++) { l += (rnd() - l) * .75; z[i] = l; } let i0 = 0, last = 0; for (let i = 0; i < n; i++) { const y = z[i0] * fr + z[(i0 + 1) % M] * (1 - fr), w = (y * .62 + last * .38) * .9965; last = y; z[i0] = w; i0 = (i0 + 1) % M; d[i] = Math.tanh(2.4 * (y - .35 * z[(i0 + (N_ >> 3)) % M])); } }));
  later('noise', () => draw(ctx, 2, (d, sr, n) => { for (let i = 0; i < n; i++) d[i] = rnd(); for (let i = 0; i < 800; i++) d[n - 800 + i] = d[n - 800 + i] * (1 - i / 800) + d[0] * i / 800; }));
  return k;
}
function hall(ctx) { const n = Math.floor(ctx.sampleRate * 2.1), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (rnd() - l) * (.7 - .55 * t); d[i] = l * Math.pow(1 - t, 3.2) * Math.min(1, i / 500); } } return b; }

// context, log and solo ('music' | 'you') are for measuring it, not for the game.
export function createSound({ context = null, log = null, solo = '' } = {}) {
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  let ctx = null, kit = null, muted = false, ducked = false, dead = false, master, duckG, tone, drums, pump, top, spring, style = 'blend', hall_, echo, echoTime, you, chores = [], hold = 0;
  let mode = 'title', wave = 1, wantWave = 0, mv = MOVES[0], step = 0, next = 0, bars = 0, heat = 0, mult = 1, hot = 0, quiet = 0, flying = false, wind = 0, rung = 0, lastNear = 0, dur = 15 / 126, surging = 0;
  const beats = [];                                  // [when, how hard]: what the picture moves to

  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  function build() {
    kit = makeKit(ctx); master = G(muted ? 0 : 1, ctx.destination);
    const ceil = ctx.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.6, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .6 ? a : .6 + .32 * Math.tanh((a - .6) / .32)); } ceil.curve = curve; ceil.connect(master);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = .008; comp.release.value = .14; comp.connect(G(.55, ceil));
    duckG = G(ducked ? .22 : 1, comp); tone = F('lowpass', 18000, .5, duckG);
    const band = G(1, tone); drums = G(1, band); pump = G(1, band); top = G(1.9, pump); you = G(1.3, duckG);
    const conv = ctx.createConvolver(); conv.connect(G(1.1, duckG)); hall_ = F('highpass', 260, .5, conv);
    echoTime = ctx.createDelay(1); echoTime.delayTime.value = dur * 3; const damp = F('lowpass', 3200, .5, echoTime), back = G(.46, damp); echoTime.connect(back); echoTime.connect(G(.8, duckG)); echoTime.connect(G(.25, hall_)); echo = damp;
    spring = ctx.createDelay(1); spring.delayTime.value = .115; const boing = F('bandpass', 1900, .7, G(.55, spring)); spring.connect(boing); spring.connect(G(.5, duckG)); spring.connect(G(.4, hall_));
    if (solo === 'music') you.disconnect(); if (solo === 'you') band.disconnect();
    chores = [() => kit.kick, () => kit.hat, () => kit.open, () => kit.clap, () => { conv.buffer = hall(ctx); }, () => kit.noise, () => kit.crash, () => kit.tom, () => kit.snare, () => kit.ride, ...[0, 1, 2, 3, 4, 5, 6, 7].map(g => () => kit['gtr' + g])]; hold = 5; next = ctx.currentTime + .08;
  }
  function pan(to, p) { if (!p || !ctx.createStereoPanner) return to; const n = ctx.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(to); return n; }
  function hit(buf, t, vol, to = drums, rate = 1, p = 0) { const s = ctx.createBufferSource(), g = G(vol, pan(to, p)); s.buffer = buf; s.playbackRate.value = rate; s.connect(g); s.start(Math.max(t, ctx.currentTime)); return g; }
  // one note: waves through a filter that opens and shuts, and out
  const reach = m => { while (m > 99) m -= 12; return m; };      // higher than that and it is only a squeak
  function synth(t, m, len, { type = 'sawtooth', vol = .2, cut = 900, open = 3, q = 6, to = top, a = .004, d = .12, det = 0, p = 0, send = 0, wet = 0 } = {}) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(), end = t + len; f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(Math.min(16000, cut * open), t); f.frequency.setTargetAtTime(cut, t + a, d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, Math.max(t + a, end - .02)); g.gain.setTargetAtTime(0, Math.max(t + a, end - .02), .03);
    f.connect(g); g.connect(pan(to, p)); if (send) g.connect(G(send, echo)); if (wet) g.connect(G(wet, hall_));
    for (const c of det ? [-det, det] : [0]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz(reach(m)); o.detune.value = c; o.connect(f); o.start(t); o.stop(end + .2); }
    return g;
  }
  // a bell: one sine bending another
  function bell(t, m, vol, { ratio = 3.5, bite = 2.2, d = .5, to = you, p = 0, send = .3, wet = .25 } = {}) {
    const f = hz(reach(m)), c = ctx.createOscillator(), o = ctx.createOscillator(), im = ctx.createGain(), g = ctx.createGain(); c.frequency.value = f; o.frequency.value = f * ratio; im.gain.setValueAtTime(f * bite, t); im.gain.setTargetAtTime(0, t, d * .16); o.connect(im); im.connect(c.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.setTargetAtTime(0, t + .003, d * .32); c.connect(g); g.connect(pan(to, p)); if (send) g.connect(G(send, echo)); if (wet) g.connect(G(wet, hall_)); for (const x of [c, o]) { x.start(t); x.stop(t + d * 2.2); }
  }
  function air(t, len, from, to_, vol, { q = 1.2, type = 'bandpass', rise = .5, to = you, p = 0, wet = 0 } = {}) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = kit.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to_, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * rise); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f); f.connect(g); g.connect(pan(to, p)); if (wet) g.connect(G(wet, hall_)); s.start(t, (t * .73) % 1.5); s.stop(t + len + .05);
  }
  // YOUR notes: the voice changes with the wave
  function mine(t, m, vol, p = 0, len = .16) {
    if (style === 'surf') guitar(t, m, vol * 1.5, { to: you, p, len: Math.max(.2, len) }); else if (mv.voice === 'glass') bell(t, m, vol, { p }); else if (mv.voice === 'pluck') synth(t, m, len, { vol: vol * .75, cut: 500, open: 9, q: 4, d: .06, det: 9, to: you, p, send: .4, wet: .25 }); else synth(t, m, len * .8, { type: 'square', vol: vol * .5, cut: 1800, open: 3, q: 2, d: .05, to: you, p, send: .4, wet: .2 });
    if (log) log.push({ t, v: 'you', m });
  }

  const chordNow = () => (style === 'surf' ? SURF[(wave - 1) % SURF.length].chords : mv.chords)[((bars % 4) + 4) % 4];
  const tones = (i, base = 0) => { const c = chordNow(); return note(mv, c + base + [0, 2, 4][((i % 3) + 3) % 3] + 7 * Math.floor(i / 3)); };      // i steps up the chord that is sounding

  function playStep(t) {
    const s = step % 16, q = s % 4 === 0, title = mode !== 'play', L = title ? 0 : hot > 0 ? 9 : heat, resting = t < quiet, c = chordNow();
    if (q) beats.push([t, title ? .35 : flying || resting ? .4 : 1]); if (beats.length > 40) beats.splice(0, 20);
    // the pad is what is left when everything else goes
    if (s === 0 && (title || flying || L >= 4.5)) for (let i = 0; i < 3; i++) synth(t, tones(i, 0) + 12, dur * 15.5, { vol: title ? .05 : flying ? .085 : .045, cut: flying ? 1500 : 600, open: flying ? .4 : 1.6, q: 1, a: .25, d: flying ? 1.2 : .5, det: 11, p: (i - 1) * .5, wet: .6 });
    if (title) { if (s % 2 === 0) { const i = (step >> 1) % 6; bell(t, note(mv, c + mv.arp[i]) + 24, .05 + .03 * (i === 0), { to: pump, ratio: 2, bite: 1, d: .5, send: .5, wet: .5, p: i % 2 ? .4 : -.4 }); } if (s === 0) synth(t, note(mv, c) - 12, dur * 12, { type: 'triangle', vol: .16, cut: 300, open: 1, q: 1, a: .05, to: pump }); return; }
    if (flying) {                                  // thrown: no floor, only the chords and a line that climbs with you
      const i = s % 6; bell(t, note(mv, c + mv.arp[i]) + 24 + (s >= 8 ? 12 : 0), .1, { to: pump, ratio: 2, bite: 1.4, d: .4, send: .5, wet: .4, p: s % 2 ? .5 : -.5 });
      if (landing > 0 && landing < 1.9 && (landing < .95 || s % 2 === 0)) hit(kit.snare, t, .16 + .3 * (1 - landing / 1.9), drums, 1 + .25 * (1 - landing / 1.9)); return;
    }
    if (style === 'surf') { if (!resting) surf(t, s, L, true); return; }
    if (q && !resting) {
      hit(kit.kick, t, .64); if (log) log.push({ t, v: 'kick', step });
      pump.gain.cancelScheduledValues(t); pump.gain.setValueAtTime(.28, t); pump.gain.linearRampToValueAtTime(1, t + dur * 2.6);
    }
    if (resting) return;
    if (style !== 'electro') surf(t, s, L, false);
    if (L >= 1 && s % 4 === 2) hit(kit.open, t, .42, drums, 1, .15);
    if (L >= 2 && s % 8 === 4) { const g = hit(kit.clap, t, .6); g.connect(G(.25, hall_)); }
    if (L >= 2.6) hit(kit.hat, t, [.3, .13, .22, .16][s % 4], drums, 1, s % 2 ? -.3 : .3);
    if (L >= 7 && s % 2 === 0) hit(kit.ride, t, .13, drums, 1, -.25);
    const b = BASS[mv.bass][s]; if (b !== '.') synth(t, note(mv, c) - 12 + (b === 'o' ? 12 : 0), dur * .8, { vol: .17, cut: 230 + 55 * Math.min(L, 7), open: 4, q: 5, d: .06, to: pump });
    if (b !== '.' && log) log.push({ t, v: 'bass', step });
    // the running line: the more you are worth, the wider its filter stands open
    const r = mv.run[s]; if (L >= (style === 'blend' ? 5 : 3) && r !== '.') synth(t, note(mv, c + +r), dur * .75, { vol: .14, cut: 260 + 340 * clamp(L - 3, 0, 5) + 240 * Math.sin(bars * .8), open: 5, q: 13, d: .055, p: -.2, send: .18 });
    if (L >= 4 && (s === 3 || s === 6 || s === 11)) for (let i = 0; i < 3; i++) synth(t, tones(i, 0) + 24, dur * .7, { vol: .06, cut: 1100, open: 4, q: 2, d: .05, det: 10, p: (i - 1) * .6, send: .25, wet: .2 });
    if (L >= (style === 'blend' ? 7 : 5.2)) { const i = step % 6; synth(t, note(mv, c + mv.arp[i]) + 24, dur * .55, { type: 'square', vol: .05, cut: 1500 + 350 * L, open: 2, q: 2, d: .04, p: step % 2 ? .55 : -.55, send: .3 }); }
    if (L >= 6.4 && s % 8 === 0) synth(t, note(mv, c + (s ? 4 : [7, 6, 8, 7][((bars % 4) + 4) % 4])) + 24, dur * 7, { vol: .07, cut: 2400, open: 1.6, q: 1, a: .02, d: .4, det: 14, wet: .5, send: .3 });
  }
  let landing = 0;

  // one picked note on the guitar, and into the spring it goes
  function guitar(t, m, vol, { to = top, p = -.12, len = .5, wet = .5, slap = .3 } = {}) {
    m = reach(m); const g = clamp(Math.round((m - 40) / 6), 0, 7), o = hit(kit['gtr' + g], t, vol, to, Math.pow(2, (m - 40 - g * 6) / 12), p); o.gain.setValueAtTime(vol, t); o.gain.setTargetAtTime(0, t + len, .05); o.connect(G(wet, hall_)); if (slap) o.connect(G(slap, spring)); if (log) log.push({ t, v: 'guitar', m });
  }
  const sharp = (m, c) => c === 4 && ((m - mv.key) % 12 + 12) % 12 === 10 ? m + 1 : m;
  // lead 0..1: how much of the band is in
  function surf(t, s, L, alone) {
    const w = SURF[(wave - 1) % SURF.length], c = chordNow(), bar = ((bars % 2) + 2) % 2, r = w.riff[bar * 16 + s], from = alone ? 1 : 2.2;
    if (r !== '.' && L >= from) { const again = s && w.riff[bar * 16 + s - 1] === r, m = sharp(note(mv, c + +r), c) + 12; guitar(t, m, (again ? .3 : .44) * (alone ? 1.1 : .85), { len: dur * (w.riff[(bar * 16 + s + 1) % 32] === '.' ? 3 : .9) }); if (L >= 6) guitar(t, m + 12, .16, { p: .4, len: dur }); }
    if (!alone) return;
    // boom, ba-ba, boom, ba
    if (s === 0 || s === 8 || s === 10 && L >= 2) { hit(kit.kick, t, .6); if (log && s % 4 === 0) log.push({ t, v: 'kick', step }); }
    if (L >= .8 && (s === 4 || s === 6 || s === 12)) hit(kit.snare, t, s === 6 ? .3 : .46).connect(G(.35, hall_));
    if (bars % 4 === 3 && s >= 12) hit(kit.tom, t, .5, drums, 1.5 - (s - 12) * .16, (s - 14) * .2);
    if (s % 2 === 0) hit(kit.ride, t, s % 4 ? .13 : .2, drums, 1.1, .3);
    if (s % 2 === 0) { const m = sharp(note(mv, c + [0, 0, 4, 4, 7, 7, 4, 2][s >> 1]), c) - 12; synth(t, m, dur * 1.7, { type: 'triangle', vol: .3, cut: 520, open: 2.4, q: 1, d: .08, to: pump }); if (log) log.push({ t, v: 'bass', step }); }
    if (L >= 3.4 && (s % 4 === 2)) for (let i = 0; i < 3; i++) guitar(t, sharp(tones(i), c) + 12, .13, { p: .45, len: dur * .5, slap: 0 });
    if (L >= 5) for (let i = 0; i < 2; i++) if (s === 0) synth(t, tones(i * 2) + 24, dur * 15, { type: 'square', vol: .028, cut: 1500, open: 1, q: 1, a: .05, det: 14, p: i ? .5 : -.5, wet: .4 });
  }

  function schedule(now, dt, S) {
    dur = 15 / (mode === 'play' ? bpmOf(wave) : 100); echoTime.delayTime.setTargetAtTime(dur * 3, now, .05);
    const ahead = Math.min(.4, Math.max(.12, dt * 2.5)); if (next < now - .02) { const miss = Math.ceil((now + .03 - next) / dur); next += miss * dur; step += miss; bars += Math.floor(miss / 16); }
    while (next < now + ahead) {
      if (wind) { if (next - wind > 2.6) { wind = 0; tone.frequency.cancelScheduledValues(now); tone.frequency.setTargetAtTime(18000, now, .4); mode = 'rest'; } else { next += dur; step++; continue; } }
      if (step % 16 === 0) { bars++; if (hot > 0) hot--; const want = clamp(.6 + bars * .32, 0, 3.2) + (mult - 1) * .85; heat += clamp(want - heat, -9, 1.6); }
      landing = flying ? (S.flight || 0) * 3.4 : 0; playStep(next); next += dur; step++;
    }
  }
  // the next sixteenth; if the last one has only just gone, now
  function onBeat(now) { const k = Math.ceil((next - now) / dur - 1e-6), t = next - (k - 1) * dur; const late = dur - (t - now) % dur; const g = t - Math.floor((t - now) / dur) * dur; return late < .03 ? now : g < now ? now : g; }
  function climb() { rung = rung >= 15 ? rung - 5 : rung + 1; return tones(rung, 0) + 12; }
  const panOf = e => e && e.lane != null ? clamp((e.lane - 4) * .15, -.65, .65) : 0;
  function begin(now, w) { wave = Math.max(1, w | 0); mv = moveOf(wave); bars = -1; step = 0; heat = 0; hot = 0; quiet = 0; flying = false; wind = 0; wantWave = 0; rung = 0; next = now + .05; tone.frequency.cancelScheduledValues(now); tone.frequency.setValueAtTime(18000, now); }

  const FX = {
    collect(e, now) { const t = onBeat(now); mine(t, climb(), .2, panOf(e)); air(now, .05, 6000, 9000, .06, { p: panOf(e), rise: .1 }); },
    lit(e, now) { const t = onBeat(now), p = panOf(e), m = climb(); mine(t, m, .26, p, .24); mine(t + dur, tones(rung + 1) + 12, .2, -p, .2); mine(t + dur * 2, tones(rung + 3) + 12, .17, p, .3); hit(kit.clap, t, .3, you, 1.2, p); },
    miss(e, now) { rung = 0; heat = Math.min(heat, 1.2); synth(now, tones(3), .3, { type: 'triangle', vol: .25, cut: 1200, open: 1, q: 1, to: you }); synth(now + dur, tones(0), .5, { type: 'triangle', vol: .25, cut: 700, open: 1, q: 1, to: you, wet: .3 }); },
    jump(e, now) { const p = panOf(e); air(now, .2, 700, 3800, .2, { p }); hit(kit.tom, onBeat(now), .32, you, 1.7, p); },
    peakjump(e, now) { const p = panOf(e), t = onBeat(now); air(now, .5, 500, 7000, .3, { p, wet: .4 }); for (let i = 0; i < 4; i++) mine(t + i * dur, tones(i + 3) + 12, .15, i % 2 ? .4 : -.4); if (e.big) { hit(kit.crash, now, .5, you); hit(kit.kick, now, 1, you, .8); } },
    land(e, now) { const p = panOf(e), t = e.big || e.slam ? now : onBeat(now); if (e.slam) { hit(kit.kick, now, .8, you, .8); hit(kit.clap, now, .3, you, .7, p); } hit(kit.tom, t, e.big ? .8 : .4, you, e.big ? .7 : 1, p); if (e.big) { flying = false; quiet = 0; heat = Math.max(heat, 3); bars = 3; hit(kit.crash, t, .6, you); hit(kit.kick, t, 1, you, .75); } },
    hover(e, now) { const t = onBeat(now), p = panOf(e); air(now, .16, 1200, 5200, .16, { p, rise: .3 }); mine(t, tones(rung + 2) + 12, .1, p, .08); },
    dive(e, now) { const p = panOf(e); air(now, .3, 6500, 260, .34, { p, rise: .1 }); if (style !== 'electro') for (let i = 0; i < 6; i++) guitar(now + i * .035, tones(5 - i) + 12, .2, { to: you, p, len: .04 }); },
    cross(e, now) { const t = onBeat(now); air(now, .7, 300, 8000, .3, { q: 1.6, rise: .4, wet: .5 }); for (let i = 0; i < 4; i++) mine(t + i * dur, tones(rung + [0, 2, 3, 5][i]) + 12, .17, .6 - i * .4, .2); },
    stomp(e, now) { const t = onBeat(now), p = panOf(e); hit(kit.clap, now, .5, you, .8, p); hit(kit.tom, now, .6, you, .8, p); for (let i = 0; i < 3; i++) synth(t, tones(i + 3) + 12, .2, { vol: .13, cut: 900, open: 7, q: 3, d: .07, det: 14, to: you, p: (i - 1) * .5, send: .4, wet: .3 }); climb(); },
    boost(e, now) { const t = onBeat(now); air(now, .6, 400, 7000, .3, { wet: .3 }); for (let i = 0; i < 6; i++) mine(t + i * dur * .5, tones(i + 2) + 12, .14, i % 2 ? .5 : -.5, .08); },
    hurt(e, now) { rung = 0; heat = 0; hot = 0; bars = 0; quiet = now + dur * 8; hit(kit.kick, now, 1, you, .55); hit(kit.crash, now, .3, you, .6); synth(now, note(mv, 0) - 12, .5, { vol: .5, cut: 300, open: 8, q: 8, d: .12, det: 30, to: you }); const f = tone.frequency; f.cancelScheduledValues(now); f.setValueAtTime(260, now); f.setValueAtTime(260, now + dur * 6); f.exponentialRampToValueAtTime(18000, now + dur * 12); },
    near(e, now) { if (now - lastNear < .12) return; lastNear = now; air(now, .26, 900, 4200, .55, { rise: .35, p: panOf(e) * 1.4 }); },
    full(e, now) { const t = onBeat(now); for (let i = 0; i < 5; i++) mine(t + i * dur, tones(i + 3) + 12, .16, i % 2 ? .4 : -.4); air(now, dur * 6, 600, 9000, .16, { rise: .9 }); },
    wash(e, now) { hot = 5; bars = Math.max(bars, 7); hit(kit.crash, now, .7, you); hit(kit.kick, now, 1, you, .5); air(now, 1.8, 9000, 240, .6, { type: 'lowpass', q: .7, rise: .03, wet: .5 }); for (let i = 0; i < 6; i++) synth(now, tones(i) + 12, 1.4, { vol: .06, cut: 500, open: 12, q: 1, d: .4, det: 16, to: you, p: (i - 2.5) * .3, wet: .6 }); },
    gold(e, now) { const t = onBeat(now), p = panOf(e), n = Math.min(12, e.n || 1); mine(t, tones(n) + 12, .26, p, .2); mine(t + dur, tones(n + 2) + 12, .18, -p, .22); hit(kit.clap, t, .26, you, 1.3, p); },
    lock(e, now) { synth(now, note(mv, 0) + 25, .16, { type: 'square', vol: .1, cut: 2600, open: 1, q: 3, to: you, p: panOf(e) }); },
    haul(e, now) { const t = onBeat(now); for (let i = 0; i < 6; i++) mine(t + i * dur * .5, tones(8 - i) + 12, .13, i % 2 ? .4 : -.4, .1); },
    surge(e, now) { surging = now; air(now, 2, 200, 9500, .42, { q: 2, rise: .97, wet: .2 }); for (let i = 0; i < 16; i++) hit(kit.snare, now + 2 * (i / 16) ** .82, .1 + .022 * i, you, 1 + i * .02); },
    wave(e, now, S) { wave = Math.max(1, S.wave | 0); mv = moveOf(wave); flying = true; bars = -1; rung = 0; },
    start(e, now, S) { begin(now, S.wave); hit(kit.crash, now, .35, you); air(now, .5, 400, 6000, .25); },
    over(e, now) { FX.hurt(e, now); wind = now; const f = tone.frequency; f.cancelScheduledValues(now); f.setValueAtTime(4000, now); f.exponentialRampToValueAtTime(90, now + 2.2); for (let i = 0; i < 3; i++) { const g = synth(now + .05, tones(i) + 12, 2.6, { vol: .08, cut: 900, open: 2, q: 1, d: .8, det: 18, to: you, wet: .6 }); void g; } },
  };

  function update(S) {
    if (!ctx || dead || !kit || !S || (ctx.state === 'suspended' && !context)) return;
    const now = ctx.currentTime, ev = S.events || []; mult = S.mult || 1; const has = new Set(ev.map(e => e.type));
    if (S.mode !== mode && !(mode === 'rest' && S.mode === 'over')) {
      if (S.mode === 'play' && !has.has('start')) begin(now, S.wave); else if (S.mode === 'title') begin(now, 1); mode = S.mode; if (mode === 'over' && !has.has('over')) FX.over(null, now);
    } else if (mode === 'play' && S.wave !== wave && !has.has('wave')) { wave = S.wave; mv = moveOf(wave); }
    if (flying && !S.flight && !has.has('wave')) flying = false;
    for (const e of ev) { if (e.type === 'land' && has.has('stomp')) continue; if (e.type === 'collect' && has.has('lit')) continue; if (e.type === 'jump' && has.has('peakjump')) continue; FX[e.type]?.(e, now, S); }
    // drawing sounds takes a moment, so it is spread over frames instead of stalling the first tap
    for (const t0 = clock(); chores.length && clock() - t0 < 5;) { chores.shift()(); if (hold) hold--; }
    if (hold) next = Math.max(next, now + .05); else schedule(now, S.dt || .016, S);
  }
  // for the picture: how hard the beat is hitting this instant, and how long ago it was
  function beat() {
    if (!ctx || dead || hold || ctx.state !== 'running' || !beats.length) return null;
    const now = ctx.currentTime - (ctx.outputLatency || 0); let b = null; for (const x of beats) if (x[0] <= now) b = x; if (!b || now - b[0] > 2) return { kick: 0, since: 9 };
    return { kick: Math.exp(-(now - b[0]) * 7) * b[1], since: now - b[0] };
  }

  function unlock() {
    if (dead) return;
    try { if (!ctx) { ctx = context || (AC ? new AC({ latencyHint: 'interactive' }) : null); if (!ctx) return; build(); } if (!context && ctx.state !== 'running' && ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } }
    catch (e) { console.warn('sound off:', e); ctx = null; kit = null; }
  }
  function setMuted(b) { muted = !!b; if (!ctx || !master) return; const g = master.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(muted ? 0 : 1, t + .03); }
  function duck(b) { ducked = !!b; if (ctx && duckG) { duckG.gain.cancelScheduledValues(ctx.currentTime); duckG.gain.setTargetAtTime(ducked ? .22 : 1, ctx.currentTime, .08); } }
  function dispose() { dead = true; if (ctx && !context && ctx.close) ctx.close().catch(() => {}); }
  return { unlock, update, setMuted, get muted() { return muted; }, duck, dispose, beat, get style() { return style; }, setStyle(s) { if (STYLES.includes(s)) style = s; }, debug: () => ({ heat, step, bars, flying, wave, dur, next, onBeat }) };
}
