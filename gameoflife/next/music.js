// The live score: a chord for each place, a few plucked notes that wander
// inside it, some weather, and a small sound for each thing that happens.
// Nothing is a recording. Everything goes through one master, so off is off.
const PLACE = { // chord, the notes that may be plucked, how busy, and the weather (loudness, brightness)
  petal: [[38, 50, 57, 61, 66], [62, 66, 69, 73, 74, 78], .5, .02, 900], wind: [[43, 50, 59, 62, 69], [62, 67, 69, 71, 74, 78], .6, .06, 1300],
  whale: [[31, 43, 50, 57, 59], [55, 59, 62, 66, 69], .3, .09, 170], stars: [[40, 52, 59, 62, 67], [64, 66, 71, 74, 76, 79], .3, .012, 700],
  cairn: [[33, 45, 52, 57, 64], [57, 59, 64, 69, 71], .35, .035, 700], mist: [[41, 53, 60, 64, 67], [60, 65, 67, 72, 76], .22, .03, 500],
  berry: [[43, 50, 55, 59, 66], [62, 67, 71, 74, 79, 83], .55, .018, 2400], ice: [[36, 48, 55, 62, 63], [60, 63, 67, 70, 74], .25, .05, 420],
  murmur: [[38, 45, 53, 57, 60], [57, 60, 62, 65, 69, 72], .4, .04, 1100],
};
const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = Math.random;
let c = null, master, room, noise, wind, tone, pads = [], place = null, beat = 0, step = 2, off = false, timer = 0, count = {};

export function start() {
  if (c) { if (c.state === 'suspended') c.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; c = new AC();
  master = c.createGain(); master.gain.value = off ? 0 : 1; const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; master.connect(lim).connect(c.destination);
  const n = c.sampleRate * 3, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += ((rnd() * 2 - 1) - l) * (.5 - .4 * i / n); d[i] = l * (1 - i / n) ** 2.6; } }
  room = c.createConvolver(); room.buffer = ir; const wet = c.createGain(); wet.gain.value = .55; room.connect(wet).connect(master);
  noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = noise; s.loop = true; tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 600; wind = c.createGain(); wind.gain.value = 0; s.connect(tone).connect(wind).connect(master); s.start();
  const lfo = c.createOscillator(), dep = c.createGain(); lfo.frequency.value = .13; dep.gain.value = 180; lfo.connect(dep).connect(tone.frequency); lfo.start();
  timer = setInterval(tick, 120); if (place) { const p = place; place = null; go(p); }
}
export function mute(b) { off = b; if (c) master.gain.setTargetAtTime(b ? 0 : 1, c.currentTime, .06); }
// asleep in a pocket means silent in a pocket
export function sleep(b) { if (c) b ? c.suspend() : c.resume(); }
export function go(id) {
  if (id === place) return; place = id; if (!c) return; const t = c.currentTime;
  for (const g of pads) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 1.1); setTimeout(() => g.stop(), 7000); } pads = []; count = {};
  const P = PLACE[id]; wind.gain.setTargetAtTime(P ? P[3] : .008, t, 1); if (!P) return; tone.frequency.setTargetAtTime(P[4], t, 1);
  P[0].forEach((m, i) => { const g = c.createGain(), pan = c.createStereoPanner(), os = [1, 1.004, 2.003].map((k, j) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = hz(m) * k; a.gain.value = [1, .5, .25][j]; o.connect(a).connect(g); o.start(); return o; }); pan.pan.value = (i - 2) * .3; g.gain.value = 0; g.gain.setTargetAtTime(.02, t + .2, 1.4); g.connect(pan); pan.connect(master); pan.connect(room); g.stop = () => { os.forEach(o => o.stop()); pan.disconnect(); }; pads.push(g); });
}
function note(m, v, t = c.currentTime, dec = 1.6, bell = false) { const g = c.createGain(), f = hz(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dec); for (const [k, a] of bell ? [[1, 1], [2.76, .35]] : [[1, 1], [2, .3], [3.93, .1]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f * k; q.gain.setValueAtTime(a, t); q.gain.exponentialRampToValueAtTime(a * .02, t + dec / k); o.connect(q).connect(g); o.start(t); o.stop(t + dec + .05); } g.connect(master); g.connect(room); }
function hiss(v, f0, f1, d) { const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .18); g.gain.linearRampToValueAtTime(0, t + d); s.connect(f).connect(g); g.connect(master); g.connect(room); s.start(t, rnd() * 2); s.stop(t + d); }
function thud(f, v, d) { const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(master); g.connect(room); o.start(t); o.stop(t + d); }
function call() { const t = c.currentTime; for (const [o, a, b, d] of [[0, 150, 235, 1.7], [1.35, 260, 118, 1.6]]) { const s = c.createOscillator(), g = c.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(a, t + o); s.frequency.exponentialRampToValueAtTime(b, t + o + d); g.gain.setValueAtTime(0, t + o); g.gain.linearRampToValueAtTime(.1, t + o + d * .5); g.gain.linearRampToValueAtTime(0, t + o + d); s.connect(g).connect(room); g.connect(master); s.start(t + o); s.stop(t + o + d); } }
function tick() { const P = PLACE[place]; if (!P || c.state !== 'running') return; if (beat < c.currentTime) beat = c.currentTime + .1; while (beat < c.currentTime + .3) { if (rnd() < P[2] * .62) { step = Math.max(0, Math.min(P[1].length - 1, step + Math.round((rnd() - .48) * 3.4))); note(P[1][step], .035 + rnd() * .025, beat); } beat += .42; } }
// what happened, as the places name it
export function say(n, to) {
  if (n.startsWith('move')) { go(to); if (c) hiss(.12, 500, 2200, 1.6); return; } if (!c) return;
  const kind = n.replace(/\d+$/, ''), k = count[kind] = (count[kind] ?? -1) + 1, P = PLACE[place]?.[1] || [62, 66, 69], up = P[k % P.length] + 12 * Math.floor(k / P.length);
  if (/^(petal|wind|star|life|berry|turn|clear)$/.test(kind)) note(Math.min(up + (kind === 'life' ? 12 : 0), 90), .1, undefined, 1.9, /star|life/.test(kind));
  else if (/^(ride|town|north|dawn|air|still|roost)$/.test(kind)) [0, 2, 4].forEach((j, i) => note(P[j % P.length] + 12, .075, c.currentTime + i * .13, 2.6, true));
  else if (kind === 'gust') hiss(.2, 500, 2600, 2.4); else if (kind === 'splash') { hiss(.4, 5000, 180, 1.4); thud(48, .4, .8); } else if (kind === 'whale') call(); else if (kind === 'land') thud(38, .6, 1.4);
  else if (kind === 'stone' || kind === 'miss') { thud(170, .3, .12); thud(74, .4, .3); } else if (kind === 'drill') hiss(.05, 1600, 700, .2); else if (/^(stop|mark)$/.test(kind)) note(P[0] - 12, .14, undefined, 2.4); else if (kind === 'hush') hiss(.07, 700, 200, 1); else if (/^(bird|moose|lift|peck)$/.test(kind)) note(P[1], .05);
}
