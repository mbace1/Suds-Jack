// All the sound there is: a surf band that learned on a games console, and the
// noises the river makes. Everything is synthesised. Plucks and drums are drawn
// into short buffers once (a string is a delay line, so it sounds like a string)
// and then only played back, which keeps a phone happy.
//
//   voice → its bus → duck → compressor → soft ceiling → master → out
//
// Nothing goes round the master, so mute is mute.

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(s) {                                   // 'F#5' → 78
  let n = NAMES[s[0]], i = 1;
  if (s[1] === '#') { n++; i++; } else if (s[1] === 'b') { n--; i++; }
  return n + 12 * (Number(s.slice(i)) + 1);
}
const clock = () => (typeof performance !== 'undefined' ? performance.now() : 0);
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// ---- The tunes -------------------------------------------------------------
// 'E5/3' is E5 for three sixteenths, '-' is a rest. Every bar adds up to 16.
// Bars 1-8 are the A part, 9-16 the B part. `*` on a chord bar splits it in two.
const KIND = { '': [0, 4, 7, 9], 7: [0, 4, 7, 10], m: [0, 3, 7, 10] };   // plain major takes a 6th: sunnier

export const TUNES = [
  { // E minor with a bright sixth, opening out into G
    name: 'Soap on the Rail',
    chords: ['Em', 'Em', 'A7', 'A7', 'Em', 'Em', 'C', 'B7',
             'G', 'B7', 'Em', 'C', 'G', 'A7', 'C*D', 'B7'],
    lead: [
      'E5/3 D5/3 B4/2 G4/2 A4/2 B4/4',
      '-/2 B4/1 B4/1 D5/2 B4/2 A4/2 G4/2 E4/4',
      'A4/3 C#5/3 E5/2 G5/2 F#5/2 E5/4',
      '-/2 E5/1 E5/1 F#5/2 E5/2 C#5/2 A4/2 B4/4',
      'E5/3 D5/3 B4/2 G4/2 A4/2 B4/4',
      '-/2 B4/1 B4/1 D5/2 E5/2 G5/2 A5/2 G5/4',
      'G5/3 E5/3 C5/2 E5/2 G5/2 E5/4',
      'F#5/2 D#5/2 B4/2 A4/2 F#4/2 A4/2 B4/4',
      'D5/6 B4/2 D5/2 G5/6',
      'F#5/6 D#5/2 F#5/2 B5/6',
      'B5/3 A5/3 G5/2 E5/2 B4/2 E5/4',
      'E5/6 G5/2 E5/2 C5/6',
      'D5/6 B4/2 D5/2 G5/6',
      'A5/3 G5/3 E5/2 C#5/2 E5/2 G5/4',
      'G5/2 E5/2 C5/2 E5/2 F#5/2 A5/2 F#5/2 D5/2',
      'D#5/2 F#5/2 A5/2 B5/2 A5/1 G5/1 F#5/2 D#5/2 B4/2',
    ],
  },
  { // G, bluesy and grinning; the C minor in bar 14 is the one sad look back
    name: 'Rubber Duck Boogaloo',
    chords: ['G7', 'G7', 'C7', 'G7', 'G7', 'F', 'C', 'D7',
             'Em', 'Em', 'A7', 'A7', 'C', 'Cm', 'G', 'D7'],
    lead: [
      '-/2 G4/2 B4/2 D5/2 F5/3 D5/3 B4/2',
      'D5/3 B4/3 G4/2 -/2 F4/2 G4/4',
      '-/2 C5/2 E5/2 G5/2 Bb5/3 G5/3 E5/2',
      'D5/3 B4/3 G4/2 A4/2 B4/2 D5/4',
      '-/2 G4/2 B4/2 D5/2 F5/3 G5/3 F5/2',
      'A5/3 F5/3 C5/2 F5/2 A5/2 F5/4',
      'E5/2 G5/2 C6/4 G5/2 E5/2 C5/4',
      'D5/2 F#5/2 A5/2 C6/2 A5/2 F#5/2 D5/4',
      'E5/4 G5/4 B5/6 G5/2',
      'A5/2 G5/2 E5/4 -/2 E5/2 G5/4',
      'A5/4 G5/4 E5/6 C#5/2',
      'E5/2 C#5/2 A4/4 -/2 A4/2 C#5/4',
      'E5/4 G5/4 C6/6 G5/2',
      'Eb5/4 G5/4 C6/6 G5/2',
      'B5/3 G5/3 D5/2 B4/2 D5/2 G5/4',
      'A5/2 F#5/2 C5/2 A4/2 F#4/2 A4/2 C5/2 D5/2',
    ],
  },
];

function chordOf(s) {
  const m = /^([A-G][#b]?)(.*)$/.exec(s);
  return { root: ((midi(m[1] + '0') - 12) + 12) % 12, iv: KIND[m[2]], name: s };
}
for (const t of TUNES) {
  t.at = new Int16Array(256); t.len = new Int8Array(256); t.harm = [];   // harm: a chord per half bar
  t.chords.forEach(c => { const p = c.split('*'); t.harm.push(chordOf(p[0]), chordOf(p[1] || p[0])); });
  t.lead.forEach((bar, b) => {
    let s = b * 16;
    for (const tok of bar.split(' ')) {
      const [n, l] = tok.split('/');
      if (n !== '-') { t.at[s] = midi(n); t.len[s] = +l; }
      s += +l;
    }
    if (s !== (b + 1) * 16) throw new Error(`${t.name} bar ${b + 1} is ${s - b * 16} sixteenths`);
  });
}

// ---- The band --------------------------------------------------------------
// x hit, o soft, . nothing
const GROOVE = {
  surf:  { k: 'x.......x.x.....', s: '....x.x.....x...', h: 'x.x.x.x.x.x.x.x.', o: '..............x.', swing: 0 },
  funk:  { k: 'x..x......x..x..', s: '....x..o.o..x..o', h: 'xoxoxoxoxoxoxoxo', o: '......x.........', swing: 0.09 },
  disco: { k: 'x...x...x...x..o', s: '....x.......x...', h: 'x..ox..ox..ox..o', o: '..x...x...x...x.', swing: 0 },
  stomp: { k: 'x.....x...x.....', s: '....x..o....x.o.', h: 'x.xox.x.x.xox.x.', o: '..........x.....', swing: 0.05 },
  lazy:  { k: 'x.........o.....', s: '........o.......', h: '....o.o.....o.o.', o: '................', swing: 0.17 },
};
// r root, 5 fifth, 3 third, 7 top of the chord, O octave slap, > steps into the next chord
const BASS = {
  surf:  'r.r.3.5.O.5.r.>.',
  funk:  'r..O..r.7.O.5.>O',
  disco: 'r.O.r.O.r.O.5.>.',
  stomp: 'r..r..5.O..5r.>.',
  lazy:  'r.....5.r.....>.',
};
const STAB = { surf: '..x...x...x...x.', funk: '...x..x....x..x.', disco: '..x..x..x..x..x.', stomp: '..x.....x..x....', lazy: '....x.......x...' };
const BUBBLE = { surf: '...x......x..x..', funk: '..x....x.....x..', disco: '...x..x....x..x.', stomp: '.x...x...x....x.', lazy: '......x.......x.' };

// key is semitones from the tune as written
const SETS = [
  { tune: 0, key: 0,  g: 'surf' },
  { tune: 1, key: 0,  g: 'funk' },
  { tune: 0, key: 3,  g: 'disco' },
  { tune: 1, key: 2,  g: 'surf' },
  { tune: 0, key: -2, g: 'stomp' },
  { tune: 1, key: -3, g: 'disco' },
  { tune: 0, key: 5,  g: 'funk' },
];
export const setOf = wave => SETS[(Math.max(1, wave | 0) - 1) % SETS.length];
export const bpmOf = wave => Math.min(150, 118 + (Math.max(1, wave | 0) - 1) * 3.5);
const LAZY = { tune: 0, key: 0, g: 'lazy' };

export function bassNote(tune, set, step) {
  const c = BASS[set.g][step % 16];
  if (c === '.') return 0;
  const half = step >> 3, ch = tune.harm[half], low = r => { const m = 24 + ((r + set.key + 24) % 12); return m < 31 ? m + 12 : m; };
  const r = low(ch.root);
  if (c === '>') {                                  // a semitone or tone under the next root, whichever the chord has
    const nx = tune.harm[(half + 1) % 32], t = low(nx.root);
    if (t === r) return r + 7;
    return t > r ? t - 1 : t + 2;
  }
  return c === 'O' ? r + 12 : c === '5' ? r + 7 : c === '3' ? r + ch.iv[1] : c === '7' ? r + ch.iv[3] : r;
}

// ---- Drawing sounds into buffers ------------------------------------------
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };

function draw(ctx, sec, fn, level = 0.9) {
  const sr = ctx.sampleRate, n = Math.max(1, Math.floor(sec * sr)), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
  fn(d, sr, n);
  let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i]));
  const k = p ? level / p : 0, tail = Math.min(n, Math.floor(sr * 0.012));
  for (let i = 0; i < n; i++) d[i] *= k * (i > n - tail ? (n - i) / tail : 1);
  return b;
}

// A plucked string: a burst going round a delay line, losing its top each trip.
function string(ctx, m, sec, o) {
  const b = draw(ctx, sec, (d, sr, n) => {
    const f = hz(m), D = sr / f - o.damp, g = Math.pow(10, -3 / (f * o.ring)), len = Math.floor(D), pick = Math.max(1, Math.floor(D * o.pick));
    const ex = new Float32Array(len + pick);
    let lp = 0;
    for (let i = 0; i < len; i++) { lp += (rnd() - lp) * o.bright; ex[i] += lp; ex[i + pick] -= lp; }
    let prev = 0;
    for (let i = 0; i < n; i++) {
      let v = 0; const p = i - D;
      if (p >= 1) { const j = Math.floor(p), k = p - j; v = d[j] * (1 - k) + d[j + 1] * k; }
      d[i] = (i < ex.length ? ex[i] : 0) + g * ((1 - o.damp) * v + o.damp * prev);
      prev = v;
    }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
    for (let i = 0; i < n; i++) {
      let v = d[i] / pk;
      if (o.sub) v = v * 0.55 + o.sub * Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-i / sr * 3.2) * Math.min(1, i / 200);
      d[i] = Math.tanh(v * o.drive);
    }
  });
  // short strings are all pick and no body, so high notes are brought up to the low ones
  const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(ctx.sampleRate * 0.2)); let e = 0;
  for (let i = 0; i < n; i++) e += d[i] * d[i];
  b.trim = Math.max(0.35, Math.min(1.9, o.rms / Math.sqrt(e / n + 1e-9)));
  return b;
}

function makeKit(ctx) {
  const T = 2 * Math.PI, k = {};
  // each is drawn the first time it is asked for, so the first tap does not stall a phone
  const later = (name, fn) => { let b = null; Object.defineProperty(k, name, { get: () => b || (b = fn()) }); };
  const metal = [2.0, 3.01, 4.16, 5.43, 6.79, 8.21];
  const cym = (sec, dec, tone, base) => draw(ctx, sec, (d, sr, n) => {
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; let s = 0;
      for (const m of metal) s += (base * m * t) % 1 < 0.5 ? 1 : -1;
      const x = s / 6 * tone + rnd() * (1 - tone);
      const y = x - a; a = x; const z = y - b; b = y;       // twice differenced: only the top is left
      d[i] = z * Math.exp(-t / dec) * Math.min(1, i / 20);
    }
  });
  later('hat', () => cym(0.07, 0.018, 0.45, 540)); later('open', () => cym(0.3, 0.085, 0.45, 540));
  later('ride', () => draw(ctx, 0.6, (d, sr, n) => { const c = cym(0.6, 0.2, 0.7, 410).getChannelData(0); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = c[i] * 0.6 + 0.22 * Math.sin(T * 3130 * t) * Math.exp(-t / 0.12); } }));
  later('crash', () => cym(1.6, 0.45, 0.3, 320));
  later('shake', () => draw(ctx, 0.09, (d, sr, n) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = rnd(); d[i] = (x - a) * Math.sin(Math.PI * Math.min(1, t / 0.075)) ** 2; a = x; } }));
  later('kick', () => draw(ctx, 0.34, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * (54 + 140 * Math.exp(-t / 0.024)) / sr; d[i] = Math.tanh(1.9 * Math.sin(ph) * Math.exp(-t / 0.1)) + rnd() * 0.25 * Math.exp(-t / 0.003); } }));
  later('snare', () => draw(ctx, 0.3, (d, sr, n) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = rnd(), hp = x - a * 0.75; a = x; d[i] = Math.tanh(1.3 * (hp * 0.62 * Math.exp(-t / 0.068) + 0.95 * Math.sin(T * (188 + 70 * Math.exp(-t / 0.012)) * t) * Math.exp(-t / 0.06) + 0.3 * Math.sin(T * 331 * t) * Math.exp(-t / 0.04))); } }));
  later('clap', () => draw(ctx, 0.22, (d, sr, n) => { let a = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = rnd(); l += (x - l) * 0.42; const y = l - a; a += (l - a) * 0.09; const e = t < 0.03 ? Math.exp(-(t % 0.01) / 0.004) : Math.exp(-(t - 0.03) / 0.05); d[i] = y * e; } }));
  later('tom', () => draw(ctx, 0.36, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * (130 + 90 * Math.exp(-t / 0.04)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.11) + rnd() * 0.12 * Math.exp(-t / 0.012); } }));
  // a bubble: a sine that rises as it lets go. Settles on 1046 Hz (C6) so it can be tuned
  later('bloop', () => draw(ctx, 0.12, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * 1046.5 * (1 - 0.55 * Math.exp(-t / 0.018)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.035) * Math.min(1, i / 60); } }));
  const pulse = (sec, dec, sus) => draw(ctx, sec, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (let h = 1; h <= 9; h++) v += Math.sin(Math.PI * h * 0.25) / h * Math.cos(T * 523.25 * h * t) * Math.exp(-h * t * 2.5); d[i] = v * (sus + (1 - sus) * Math.exp(-t / dec)) * Math.min(1, i / 50); } });
  later('chip', () => pulse(0.13, 0.04, 0)); later('chipLong', () => pulse(0.75, 0.22, 0.25));       // both at C5
  later('noise', () => draw(ctx, 2, (d, sr, n) => {
    for (let i = 0; i < n; i++) d[i] = rnd();
    for (let i = 0; i < 800; i++) d[n - 800 + i] = d[n - 800 + i] * (1 - i / 800) + d[0] * (i / 800);   // so the loop does not click
  }));
  later('water', () => draw(ctx, 4, (d, sr, n) => {            // pink-ish rush with little gulps in it, wrapped to loop
    let a = 0, b = 0; const x = new Float32Array(n + 4000);
    for (let i = 0; i < x.length; i++) { const r = rnd(); a += (r - a) * 0.035; b += (r - b) * 0.25; x[i] = a * 2.2 + b * 0.35; }
    for (let j = 0; j < 34; j++) { const s = Math.floor((rnd() * 0.5 + 0.5) * (n - 3000)), f = 260 + (rnd() + 1) * 260; let ph = 0; for (let i = 0; i < 3000; i++) { const t = i / sr; ph += T * f * (1 + t * 9) / sr; x[s + i] += 0.16 * Math.sin(ph) * Math.exp(-t / 0.018) * Math.min(1, i / 100); } }
    for (let i = 0; i < n; i++) { const w = Math.min(1, i / 4000); d[i] = x[i] * w + (i < 4000 ? x[n + i] * (1 - w) : 0); }
  }));
  return k;
}

// The tank on the back of the amp: a row of echoes that each arrive as a little
// falling chirp, which is what a spring does and a hall does not.
function spring(ctx) {
  const sr = ctx.sampleRate, n = Math.floor(sr * 1.5), b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0;
    for (let e = 1; e < 26; e++) {
      const at = Math.floor(sr * (e * (c ? 0.0413 : 0.0371) + 0.002 * rnd())), L = Math.floor(sr * (0.022 + e * 0.0016)); let ph = 0;
      const amp = Math.pow(0.8, e) * (e % 2 ? 1 : -1);
      for (let i = 0; i < L && at + i < n; i++) { const u = i / L; ph += 2 * Math.PI * (3600 * (1 - u) ** 2 + 260) / sr; d[at + i] += amp * Math.sin(ph) * Math.sin(Math.PI * u) * 0.5; }
    }
    for (let i = 0; i < n; i++) { lp += (rnd() - lp) * 0.3; d[i] += lp * 0.16 * Math.exp(-i / sr / 0.3); }
  }
  return b;
}

// ---- The thing itself ------------------------------------------------------
// context, log and solo ('music' | 'sfx') are for measuring it, not for the game.
export function createSound({ context = null, log = null, solo = '' } = {}) {
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  let ctx = null, kit = null, muted = false, ducked = false, dead = false;
  let master, comp, duckG, music, tone, drums, pluckBus, chipBus, verb, sfx, sfxVerb, waterG, waterF, bend, vib;
  const strings = new Map();

  let mode = 'title', set = LAZY, wave = 1, mult = 1;
  let step = 0, next = 0, fanfare = -1, wantWave = 0, wind = 0, quietUntil = 0, chord = TUNES[0].harm[0], key = 0, cycle = 0;
  let lastPop = 0, waterAt = 0, lastNear = 0, chores = [], hold = 0;

  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };

  function build() {
    kit = makeKit(ctx);
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
    const ceil = ctx.createWaveShaper(), curve = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.6, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.32 * Math.tanh((a - 0.6) / 0.32)); }
    ceil.curve = curve; ceil.connect(master);
    const into = G(0.5, ceil);
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -17; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.16;
    comp.connect(into);
    duckG = G(ducked ? 0.22 : 1, comp);
    tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 17000; tone.Q.value = 0.4; tone.connect(duckG);
    music = G(0.62, tone);
    drums = G(1, music); pluckBus = G(1, music); chipBus = G(1, music);
    const conv = ctx.createConvolver(), conv2 = ctx.createConvolver();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280; hp.connect(conv);
    conv.connect(G(1.5, music)); verb = G(1, hp);
    sfx = G(mode === 'title' ? 0.3 : 0.9, duckG);
    conv2.connect(G(0.9, sfx)); sfxVerb = G(1, conv2);
    waterG = G(0, duckG); waterF = ctx.createBiquadFilter(); waterF.type = 'lowpass'; waterF.frequency.value = 900; waterF.connect(waterG);
    chores = [
      () => kit.kick, () => kit.hat, () => kit.snare, () => kit.shake, () => kit.bloop, () => kit.crash, () => kit.noise,
      () => { conv.buffer = conv2.buffer = spring(ctx); }, () => kit.chip, () => kit.chipLong, () => kit.tom, () => kit.open,
    ];
    hold = chores.length;                            // the band waits for these; the water does not hold it up
    chores.push(() => { const w = ctx.createBufferSource(); w.buffer = kit.water; w.loop = true; w.connect(waterF); w.start(); }, () => kit.ride, () => kit.clap);
    bend = ctx.createConstantSource ? ctx.createConstantSource() : null;
    if (bend) { bend.offset.value = 0; bend.start(); }
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.6; vib = ctx.createGain(); vib.gain.value = 11; lfo.connect(vib); lfo.start();
    if (solo === 'music') sfx.disconnect(); if (solo === 'sfx') tone.disconnect();
    next = ctx.currentTime + 0.08;
  }

  // One buffer, once.
  function play(buf, t, vol, to, rate = 1, stop = 0, pan = 0) {
    if (buf.trim) vol *= buf.trim;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to);
    s.start(t);
    if (stop) { g.gain.setValueAtTime(vol, t + stop); g.gain.linearRampToValueAtTime(0, t + stop + 0.03); s.stop(t + stop + 0.04); }
    s.out = g; return s;
  }
  const bent = s => { if (bend && s.detune) bend.connect(s.detune); return s; };

  const VOICE = {
    lead: { ring: 3.2, damp: 0.17, bright: 0.75, pick: 0.17, drive: 2.4, sub: 0.12, sec: 1.2, rms: 0.23 },
    mute: { ring: 0.32, damp: 0.34, bright: 0.7, pick: 0.2, drive: 1.3, sec: 0.28, rms: 0.12 },
    bass: { ring: 1.3, damp: 0.42, bright: 0.6, pick: 0.18, drive: 2.4, sub: 0.42, sec: 0.9, rms: 0.42 },
    slap: { ring: 0.9, damp: 0.2, bright: 0.95, pick: 0.09, drive: 2.6, sub: 0.3, sec: 0.5, rms: 0.42 },
  };
  function str(kind, m) {
    const id = kind + m; let b = strings.get(id);
    if (!b) strings.set(id, b = string(ctx, m, VOICE[kind].sec, VOICE[kind]));
    return b;
  }

  // have a tune's strings ready before it is played
  function warm(st) {
    const t = TUNES[st.tune], want = new Set();
    for (let i = 0; i < 256; i++) { const b = bassNote(t, st, i); if (b) want.add((BASS[st.g][i % 16] === 'O' && st !== LAZY ? 'slap ' : 'bass ') + b); if (t.at[i]) want.add('lead ' + (t.at[i] + st.key)); }
    for (const w of want) { const [k, m] = w.split(' '); if (!strings.has(k + m)) chores.push(() => str(k, +m)); }
  }

  // chord tones from `from` upward, one per call index
  function rung(i, from) {
    const iv = chord.iv, r = chord.root + key;
    let m = from; for (let left = i; ; m++) if (iv.includes((((m - r) % 12) + 12) % 12) && left-- === 0) return m;
  }

  function leadNote(m, t, len, dur, vol) {
    const s = bent(play(str('lead', m), t, vol, pluckBus, 1, Math.min(1.35, len * dur * 1.02)));
    s.out.connect(verb);
    // picked slightly sharp, the way a hard pick stretches a string
    s.playbackRate.setValueAtTime(1.012, t); s.playbackRate.linearRampToValueAtTime(1, t + 0.05);
    if (len >= 4 && s.detune) vib.connect(s.detune);
  }

  function playStep(t, dur) {
    const tune = TUNES[set.tune], g = GROOVE[set.g], s16 = step % 16, bar = step >> 4, lazy = set === LAZY, m = lazy ? 1 : mult;
    key = set.key; chord = tune.harm[step >> 3];
    const partB = bar >= 8, fill = !lazy && (bar === 7 || bar === 15) && s16 >= 8;
    t += s16 % 2 ? g.swing * dur * 2 : 0;
    const vol = c => c === 'x' ? 1 : c === 'o' ? 0.32 : 0;
    const q = lazy ? 0.55 : 1;

    // drums
    if (fill) {
      const F = bar === 7 ? '..s.t.t.' : 's.ssTTuu', c = F[s16 - 8];
      if (c === 's') play(kit.snare, t, 0.62, drums);
      if (c === 't' || c === 'T' || c === 'u') play(kit.tom, t, 0.7, drums, c === 'u' ? 0.8 : c === 'T' ? 1.05 : s16 === 12 ? 1.25 : 0.95);
      if (s16 % 4 === 0) play(kit.kick, t, 0.5, drums);
    } else {
      const k = vol(g.k[s16]), s = vol(g.s[s16]);
      if (k) { play(kit.kick, t, 0.56 * k * q, drums); if (log) log.push({ t, v: 'kick', step }); }
      if (s) { const n = play(kit.snare, t, 0.72 * s * q, drums, s < 1 ? 1.08 : 1); if (s === 1) { const w = ctx.createGain(); w.gain.value = 0.18; n.connect(w); w.connect(verb); } if (log) log.push({ t, v: 'snare', step }); }
      if (s === 1 && m >= 5) play(kit.clap, t, 0.42, drums);
    }
    const h = vol(g.h[s16]);
    if (partB && m >= 3 && s16 % 2 === 0) play(kit.ride, t, s16 % 4 === 2 ? 0.3 : 0.2, drums, 1, 0, 0.25);
    else if (h) play(kit.hat, t, 0.3 * h * q, drums, 1, 0, 0.2);
    if (g.o[s16] === 'x' && !fill) play(kit.open, t, 0.24, drums, 1, dur * 1.7, 0.2);
    if (m >= 2) play(kit.shake, t, s16 % 4 === 2 ? 0.17 : 0.09, drums, 1, 0, -0.3);
    if (!lazy && (step === 0 || step === 128)) play(kit.crash, t, 0.3, drums, 1, 0, -0.15);
    if (BUBBLE[set.g][s16] === 'x') play(kit.bloop, t, lazy ? 0.2 : 0.26, drums, hz(rung((s16 + bar) % 3, 79)) / 1046.5, 0, s16 % 4 > 1 ? 0.45 : -0.45);

    // bass
    const b = bassNote(tune, set, step);
    if (b) {
      const c = BASS[set.g][s16], slap = c === 'O' && !lazy;
      bent(play(str(slap ? 'slap' : 'bass', b), t, (slap ? 0.44 : 0.44) * (lazy ? 0.8 : 1), pluckBus, 1, dur * (lazy ? 4.5 : slap ? 0.9 : 1.75)));
      if (log) log.push({ t, v: 'bass', m: b, step });
    }

    // rhythm guitar, on the off beats
    if ((m >= 2 || lazy || partB) && STAB[set.g][s16] === 'x') for (let i = 0; i < 3; i++) {
      const n = bent(play(str(lazy ? 'lead' : 'mute', rung(i, 57)), t + i * 0.007, lazy ? 0.2 : 0.36, pluckBus, 1, lazy ? dur * 5 : 0, -0.35));
      if (lazy) n.out.connect(verb);
    }

    // lead
    const n = tune.at[step], len = tune.len[step];
    if (n && !(lazy && len === 1)) {
      const mm = n + key, v = lazy ? 0.32 : 0.6;
      if (log) log.push({ t, v: 'lead', m: mm, step });
      if (cycle % 2 && !partB && !lazy) {           // second time round the console takes the tune, with an echo
        for (const [d, k] of [[0, 1], [3, 0.35]]) bent(play(kit.chipLong, t + d * dur, 0.5 * k, chipBus, hz(mm) / 523.25, Math.min(0.68, len * dur * 0.95), d ? 0.5 : 0));
      } else if (!lazy && len >= 6) for (let i = 0; i < len; i++) leadNote(mm, t + i * dur, i === len - 1 ? 1 : 1.2, dur, v * (i ? 0.62 + 0.05 * i : 1));   // surf picking: a held note is played over and over
      else leadNote(mm, t, len, dur, v);
      if (m >= 4) {                                 // the console joins in underneath, on the next chord tone down
        const iv = chord.iv; let u = mm - 3; while (!iv.includes((((u - chord.root - key) % 12) + 12) % 12)) u--;
        bent(play(kit.chipLong, t, 0.17, chipBus, hz(u) / 523.25, Math.min(0.68, len * dur * 0.9), 0.3));
      }
      if (m >= 6) bent(play(kit.chipLong, t, 0.12, chipBus, hz(mm + 12) / 523.25, Math.min(0.5, len * dur * 0.7), -0.3));
    }
    // arpeggio
    if (m >= 3) { const a = [0, 2, 1, 3, 2, 4, 3, 1][step % 8]; bent(play(kit.chip, t, s16 % 4 === 0 ? 0.13 : 0.085, chipBus, hz(rung(a, 72)) / 523.25, 0, step % 2 ? 0.5 : -0.5)); }
  }

  // One bar on the dominant of the new key, brass-band cheek on a chip, then the new tune.
  const LICK = [[0, 7, 2], [2, 7, 1], [3, 7, 1], [4, 12, 2], [6, 16, 2], [8, 19, 3], [11, 16, 1], [12, 19, 4]];
  function playFanfare(i, t, dur) {
    const tune = TUNES[set.tune]; key = set.key;
    const ton = ((tune.harm[set.tune ? 0 : 16].root + key) % 12 + 12) % 12;      // both tunes live in the major key
    chord = i < 12 ? { root: ton - key, iv: KIND[''], name: 'I' } : tune.harm[31];
    for (const [s, iv, l] of LICK) if (s === i) {
      const top = 60 + ton + iv + (ton > 7 ? -12 : 0);
      if (i >= 12) for (let j = 0; j < 3; j++) play(kit.chipLong, t, 0.3, chipBus, hz(rung(j + 1, 66)) / 523.25, l * dur);
      else { leadNote(top, t, l, dur, 0.55); play(kit.chipLong, t, 0.3, chipBus, hz(top) / 523.25, l * dur * 0.9, 0.25); play(kit.chipLong, t, 0.22, chipBus, hz(top - (iv === 16 ? 4 : iv === 12 ? 5 : 3)) / 523.25, l * dur * 0.9, -0.25); }
      if (log) log.push({ t, v: 'fanfare', m: top, step: i });
    }
    if (i % 4 === 0) { play(kit.kick, t, 0.56, drums); play(str('bass', 31 + ((chord.root + key - 7 + 24) % 12)), t, 0.46, pluckBus, 1, dur * 2.5); }
    if ('....s...s.ss.sss'[i] === 's') play(kit.snare, t, 0.35 + i * 0.025, drums);
    if (i === 0) play(kit.crash, t, 0.3, drums);
    if (i % 2 === 0) play(kit.hat, t, 0.28, drums);
  }

  function schedule(now, dt) {
    const ahead = Math.min(0.4, Math.max(0.15, dt * 2.5));   // a slow machine needs a longer look
    const bpm = set === LAZY ? 92 : bpmOf(wave);
    let dur = 15 / bpm;
    if (next < now - 0.02) {                          // we were away: step over what was missed, stay on the beat
      const miss = Math.ceil((now + 0.03 - next) / dur);
      next += miss * dur; if (fanfare < 0) step = (step + miss) % 256;
    }
    while (next < now + ahead) {
      if (next < quietUntil) { next += dur; continue; }
      let d = dur;
      if (wind) {
        const u = next - wind;
        if (u > 1.7) { set = LAZY; wind = 0; step = 128; quietUntil = next + 1.5; next = quietUntil; music.gain.cancelScheduledValues(quietUntil - 0.2); music.gain.setValueAtTime(0.42, quietUntil - 0.1); if (bend) { bend.offset.cancelScheduledValues(quietUntil - 0.2); bend.offset.setValueAtTime(0, quietUntil - 0.2); } tone.frequency.cancelScheduledValues(quietUntil - 0.2); tone.frequency.setValueAtTime(17000, quietUntil - 0.2); return; }
        d = dur * (1 + u * 1.3);
      }
      if (wantWave && step % 4 === 0 && fanfare < 0) { wave = wantWave; wantWave = 0; set = setOf(wave); fanfare = 0; cycle = 0; dur = d = 15 / bpmOf(wave); }
      if (fanfare >= 0) { playFanfare(fanfare, next, d); if (++fanfare === 16) { fanfare = -1; step = 0; } }
      else { playStep(next, d); step = (step + 1) % 256; if (!step) cycle++; }
      next += d;
    }
  }

  function begin(now, w) {
    wind = 0; quietUntil = 0; wantWave = 0; fanfare = -1; cycle = 0; wave = Math.max(1, w | 0); set = setOf(wave); warm(set); step = 0; lastPop = 0; next = now + 0.05;
    for (const p of [music.gain, tone.frequency]) p.cancelScheduledValues(now);
    music.gain.setValueAtTime(0.62, now); tone.frequency.setValueAtTime(17000, now);
    if (bend) { bend.offset.cancelScheduledValues(now); bend.offset.setValueAtTime(0, now); }
  }

  // ---- Effects ---------------------------------------------------------------
  const panOf = e => e && e.lane != null ? Math.max(-0.6, Math.min(0.6, (e.lane - 4) * 0.14)) : 0;
  function env(t, vol, a, d, to, pan = 0) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + a, d / 4);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to);
    return g;
  }
  // pts: [seconds, hz, seconds, hz, ...]
  function glide(type, pts, t, vol, a, d, pan = 0, to = sfx) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(pts[1], t);
    for (let i = 2; i < pts.length; i += 2) o.frequency.exponentialRampToValueAtTime(pts[i + 1], t + pts[i]);
    const g = env(t, vol, a, d, to, pan); o.connect(g); o.start(t); o.stop(t + a + d * 1.8); return g;
  }
  function hiss(type, pts, q, t, vol, a, d, pan = 0, to = sfx) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = kit.noise; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(pts[1], t); for (let i = 2; i < pts.length; i += 2) f.frequency.exponentialRampToValueAtTime(pts[i + 1], t + pts[i]);
    const g = env(t, vol, a, d, to, pan); s.connect(f); f.connect(g); s.start(t, (t * 0.73) % 1.5); s.stop(t + a + d * 1.8); return g;
  }
  function climb() {                                 // the next chord tone up; at the top, fall an octave and keep going
    if (lastPop >= 98) lastPop -= 13;
    return lastPop = rung(0, lastPop ? lastPop + 1 : 72);
  }
  const FX = {
    collect(e, t) {
      const m = climb(), f = hz(m), p = panOf(e);
      glide('sine', [0, f * 0.45, 0.035, f], t, 0.42, 0.004, 0.17, p);
      glide('triangle', [0, f, 0.05, f * 2], t + 0.03, 0.07, 0.004, 0.1, p);
      hiss('highpass', [0, 5000], 0.5, t, 0.1, 0.002, 0.025, p);
      if (log) log.push({ t, v: 'pop', m });
    },
    lit(e, t) {
      const m = climb(), p = panOf(e), up = rung(1, m + 1);
      glide('sine', [0, hz(m) * 0.45, 0.03, hz(m)], t, 0.28, 0.003, 0.1, p);
      for (const [n, d, v] of [[m, 0, 0.26], [up, 0.075, 0.3]]) {
        const f = hz(n), g = glide('sine', [0, f], t + d, v, 0.003, 0.6, p);
        g.connect(sfxVerb); glide('sine', [0, f * 2.756], t + d, v * 0.35, 0.002, 0.16, p); glide('triangle', [0, f * 2], t + d, v * 0.3, 0.002, 0.35, p);
      }
      if (log) log.push({ t, v: 'lit', m });
    },
    miss(e, t) { lastPop = 0; const a = hz(rung(1, 60)), b = hz(rung(0, 52)); glide('triangle', [0, a, 0.09, a * 0.94, 0.3, b], t, 0.3, 0.01, 0.4); glide('sine', [0, a * 2, 0.35, b], t, 0.12, 0.01, 0.3); },
    jump(e, t) { const r = hz(rung(0, 60)), p = panOf(e); glide('triangle', [0, r, 0.16, r * 2, 0.24, r * 1.9], t, 0.36, 0.01, 0.26, p); glide('sine', [0, r * 2, 0.16, r * 4], t, 0.08, 0.01, 0.18, p); hiss('bandpass', [0, 700, 0.18, 2600], 1.2, t, 0.24, 0.02, 0.18, p); },
    peakjump(e, t) {
      const r = hz(rung(0, 60)), p = panOf(e);
      glide('triangle', [0, r, 0.3, r * 4, 0.42, r * 3.8], t, 0.28, 0.01, 0.5, p).connect(sfxVerb);
      hiss('bandpass', [0, 500, 0.35, 5200], 1, t, 0.26, 0.05, 0.42, p);
      for (let i = 0; i < 4; i++) glide('sine', [0, hz(rung(i, 76)) * 0.6, 0.03, hz(rung(i, 76))], t + 0.1 + i * 0.05, 0.16, 0.003, 0.18, p);
    },
    land(e, t) { const k = e.big ? 1.6 : 1, p = panOf(e); hiss('bandpass', [0, 2600, 0.22, 620], 0.6, t, 0.3 * k, 0.006, 0.24 * k, p); glide('sine', [0, 170, 0.1, 62], t, 0.32 * k, 0.003, 0.14, p); hiss('highpass', [0, 4200], 0.4, t + 0.04, 0.07 * k, 0.03, 0.3 * k, p); },
    stomp(e, t) {
      const p = panOf(e), r = hz(rung(0, 48));
      hiss('bandpass', [0, 300, 0.05, 1500, 0.17, 260], 7, t, 1.1, 0.005, 0.2, p);
      glide('sine', [0, 330, 0.12, 58], t, 0.5, 0.003, 0.18, p); glide('square', [0, r, 0.07, r * 1.9, 0.16, r * 0.8], t + 0.02, 0.06, 0.005, 0.14, p);
      glide('sine', [0, hz(rung(2, 72)) * 0.5, 0.05, hz(rung(2, 72))], t + 0.09, 0.22, 0.004, 0.16, p);
    },
    duck(e, t) {                                    // squeeze, and let go
      const p = panOf(e), f = hz(rung(1, 79));
      for (const [d, k, v] of [[0, 1, 0.3], [0.13, 1.26, 0.36]]) { glide('triangle', [0, f * k * 0.7, 0.04, f * k * 1.12, 0.11, f * k * 0.86], t + d, v, 0.008, 0.12, p); glide('square', [0, f * k * 0.7, 0.04, f * k * 1.12, 0.11, f * k * 0.86], t + d, v * 0.18, 0.008, 0.1, p); }
    },
    boost(e, t) { FX.duck(e, t); hiss('bandpass', [0, 400, 0.45, 4800], 1.4, t + 0.08, 0.3, 0.2, 0.5, 0); for (let i = 0; i < 6; i++) play(kit.chip, t + 0.1 + i * 0.045, 0.2, sfx, hz(rung(i, 67)) / 523.25); },
    hurt(e, t) {
      lastPop = 0; const p = panOf(e);
      [1, 2.32, 4.25, 6.63].forEach((k, i) => glide('sine', [0, 560 * k], t, 0.36 / (1 + i * 0.7), 0.001, 0.34 / (1 + i * 0.6), p).connect(sfxVerb));
      glide('sine', [0, 150, 0.14, 44], t, 0.7, 0.002, 0.26); hiss('highpass', [0, 3500], 0.6, t, 0.22, 0.001, 0.07, p);
      const f = tone.frequency; f.cancelScheduledValues(t); f.setValueAtTime(330, t); f.setValueAtTime(330, t + 0.5); f.exponentialRampToValueAtTime(17000, t + 1.1);
    },
    wash(e, t) {
      hiss('lowpass', [0, 260, 0.75, 7500, 2.3, 420], 0.7, t, 0.62, 0.7, 1.5).connect(sfxVerb);
      hiss('highpass', [0, 5200], 0.4, t + 0.35, 0.16, 0.4, 1.5);
      glide('sine', [0, 52, 0.6, 96, 1.5, 48], t, 0.4, 0.35, 1.1);
      for (let i = 0; i < 6; i++) { const f = hz(rung(i, 60)); glide('triangle', [0, f], t + 0.3 + i * 0.055, 0.12, 0.04, 1.7, i % 2 ? 0.4 : -0.4).connect(sfxVerb); }
      for (let i = 0; i < 12; i++) play(kit.bloop, t + 0.5 + i * 0.085, 0.24 - i * 0.012, sfx, hz(rung(i % 7, 74)) / 1046.5, 0, Math.sin(i * 2.4) * 0.6);
    },
    near(e, t) { if (t - lastNear < 0.12) return; lastNear = t; hiss('bandpass', [0, 700, 0.09, 3400, 0.26, 700], 1.1, t, 0.95, 0.06, 0.24, panOf(e) * 1.4); },
    full(e, t) { for (let i = 0; i < 5; i++) { const f = hz(rung(i, 72)); glide('sine', [0, f * 0.6, 0.03, f], t + i * 0.055, 0.2, 0.004, 0.3, i % 2 ? 0.3 : -0.3).connect(sfxVerb); } hiss('bandpass', [0, 1500, 0.35, 6000], 1, t, 0.12, 0.2, 0.3); },
    wave(e, t, S) { wantWave = Math.max(1, S.wave | 0); warm(setOf(wantWave)); },
    start(e, t, S) { begin(t, S.wave); FX.jump(e, t); },
    over(e, t) {
      FX.hurt(e, t); wind = t; wantWave = 0; fanfare = -1;
      if (bend) { bend.offset.cancelScheduledValues(t); bend.offset.setValueAtTime(0, t); bend.offset.linearRampToValueAtTime(-2600, t + 2); }
      const f = tone.frequency; f.cancelScheduledValues(t); f.setValueAtTime(6000, t); f.exponentialRampToValueAtTime(300, t + 2);
      music.gain.cancelScheduledValues(t); music.gain.setValueAtTime(0.62, t); music.gain.setValueAtTime(0.62, t + 1.1); music.gain.linearRampToValueAtTime(0, t + 2.1);
    },
  };

  function update(S) {
    if (!ctx || dead || !kit || !S || (ctx.state === 'suspended' && !context)) return;
    const now = ctx.currentTime, ev = S.events || [];
    mult = S.mult || 1;
    let has = 0; for (const e of ev) { if (e.type === 'start') has |= 1; if (e.type === 'over') has |= 2; if (e.type === 'lit') has |= 4; if (e.type === 'peakjump') has |= 8; }
    if (S.mode !== mode) {
      if (S.mode === 'play' && !(has & 1)) begin(now, S.wave);
      else if (S.mode === 'over' && !(has & 2)) FX.over(null, now);
      else if (S.mode === 'title') { begin(now, 1); set = LAZY; }
      mode = S.mode; sfx.gain.setTargetAtTime(mode === 'title' ? 0.3 : 0.9, now, 0.05);
    } else if (mode === 'play' && S.wave !== wave && !wantWave && !(has & 1)) wantWave = S.wave;
    for (const e of ev) {
      if (e.type === 'collect' && (has & 4)) continue;          // the bell says it better
      if (e.type === 'jump' && (has & 8)) continue;
      const f = FX[e.type]; if (f) f(e, now, S);
    }
    // drawing sounds takes a moment, so it is spread over frames instead of stalling the first tap
    for (const t0 = clock(); chores.length && clock() - t0 < 5;) { chores.shift()(); if (hold) hold--; }
    if (hold) next = Math.max(next, now + 0.05); else schedule(now, S.dt || 0.016);
    // The water is told to stop a moment from now, and told again before it does:
    // when the page stops calling (paused, hidden) it goes quiet by itself.
    if (now > waterAt) {
      waterAt = now + 0.12; const sp = Math.max(0, Math.min(1, ((S.speed || 0.12) - 0.1) / 0.25)), p = S.player || {}, air = p.onGround === false ? 0.45 : 1;
      const v = S.mode === 'play' && p.boosting ? 0.16 + 0.14 * sp : 0;      // there is no river now: only the wind of a flight
      waterG.gain.cancelScheduledValues(now); waterG.gain.setTargetAtTime(v, now, 0.09); waterG.gain.setTargetAtTime(0, now + 0.7, 0.15);
      waterF.frequency.setTargetAtTime(650 + 2600 * sp * air, now, 0.12);
    }
  }

  function unlock() {
    if (dead) return;
    try {
      if (!ctx) { ctx = context || (AC ? new AC({ latencyHint: 'interactive' }) : null); if (!ctx) return; build(); }
      if (!context && ctx.state !== 'running' && ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { console.warn('sound off:', e); ctx = null; kit = null; }
  }
  function setMuted(b) {
    muted = !!b; if (!ctx || !master) return;
    const g = master.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(muted ? 0 : 1, t + 0.03);
  }
  function duck(b) { ducked = !!b; if (ctx && duckG) { duckG.gain.cancelScheduledValues(ctx.currentTime); duckG.gain.setTargetAtTime(ducked ? 0.22 : 1, ctx.currentTime, 0.08); } }
  function dispose() { dead = true; strings.clear(); if (ctx && !context && ctx.close) ctx.close().catch(() => {}); }

  return { unlock, update, setMuted, get muted() { return muted; }, duck, dispose };
}
