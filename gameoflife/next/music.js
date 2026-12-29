// The live score, made light enough for a phone. Every voice is played into a
// buffer once, echo and all, off the main thread. After that the sound card only
// plays back a few samples, however busy the picture is.
// Nothing is a recording. Everything goes through one master, so off is off.
export const PLACE = { // chord, the notes that may be plucked, how busy, and the weather (loudness, brightness)
  petal: [[38, 50, 57, 61, 66], [62, 66, 69, 73, 74, 78], .5, .02, 900], wind: [[43, 50, 59, 62, 69], [62, 67, 69, 71, 74, 78], .6, .06, 1300],
  whale: [[31, 43, 50, 57, 59], [55, 59, 62, 66, 69], .3, .09, 170], stars: [[40, 52, 59, 62, 67], [64, 66, 71, 74, 76, 79], .3, .012, 700],
  cairn: [[33, 45, 52, 57, 64], [57, 59, 64, 69, 71], .35, .035, 700], mist: [[41, 53, 60, 64, 67], [60, 65, 67, 72, 76], .22, .03, 500],
  berry: [[43, 50, 55, 59, 66], [62, 67, 71, 74, 79, 83], .55, .018, 2400], ice: [[36, 48, 55, 62, 63], [60, 63, 67, 70, 74], .25, .05, 420],
  pond: [[38, 45, 54, 57, 62], [62, 66, 69, 74], .08, .02, 1500], snow: [[41, 53, 57, 60, 67], [65, 69, 72, 76, 77, 81], .28, .012, 420],
  murmur: [[38, 45, 53, 57, 60], [57, 60, 62, 65, 69, 72], .4, .04, 1100], city: [[36, 48, 55, 59, 64], [60, 64, 67, 71, 74, 76], .2, .05, 330],
  own: [[41, 48, 55, 57, 60], [60, 62, 65, 67, 69, 72, 74], .4, .025, 700], goose: [[43, 50, 55, 59, 62], [67, 69, 71, 74, 76, 79], .6, .02, 1800], tree: [[38, 45, 50, 57, 61], [57, 62, 64, 66, 69, 74], .35, .03, 800],
  storm: [[33, 45, 52, 55, 60], [57, 60, 64, 67], .1, .07, 260], eel: [[36, 43, 50, 55, 58], [55, 58, 62, 65, 67], .25, .07, 220],
  seam: [[41, 48, 55, 57, 64], [60, 65, 67, 69, 72, 76], .3, .006, 500], tide: [[38, 45, 52, 57, 62], [62, 64, 69, 71, 74, 78], .22, .08, 480],
  balloon: [[43, 50, 55, 59, 67], [62, 67, 71, 74, 76, 79, 83], .6, .04, 1500], beetle: [[40, 47, 52, 59, 62], [59, 64, 66, 71, 74, 76], .34, .02, 420],
  flies: [[41, 48, 57, 60, 64], [65, 69, 72, 76, 77], .1, .015, 1600], sauna: [[38, 45, 53, 57, 64], [57, 62, 64, 65, 69], .16, .03, 300],
  web: [[42, 49, 57, 61, 64], [61, 64, 66, 69, 73, 76], .14, .018, 1500], moss: [[43, 50, 57, 59, 66], [62, 66, 69, 71, 74, 78], .3, .012, 900],
  moons: [[33, 45, 52, 59, 60], [57, 64, 67, 69, 71, 76], .22, .012, 420], letter: [[41, 48, 57, 60, 67], [60, 65, 67, 69, 72, 77], .34, .075, 620],
};
const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = Math.random, LOOP = 8, MOST = 12;
let c = null, master, wind, tone, pad = null, kit = null, place = null, beat = 0, step = 2, off = false, count = {}, voices = 0, bar = 0, drops = null, soaked = false; const pads = {}, live = [];

async function bake(secs, play, echo = 0) { // play into a buffer, with a room behind it
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, R = c.sampleRate, o = new O(2, Math.ceil(secs * R), R), dry = o.createGain(); dry.connect(o.destination);
  if (echo) { const n = R * 2, ir = o.createBuffer(2, n, R); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += ((rnd() * 2 - 1) - l) * (.5 - .4 * i / n); d[i] = l * (1 - i / n) ** 2.6; } } const r = o.createConvolver(), g = o.createGain(); r.buffer = ir; g.gain.value = echo; dry.connect(r).connect(g).connect(o.destination); }
  play(o, dry); return o.startRendering();
}
const osc = (o, to, f, v, t0, t1, up = .005, type = 'sine') => { const a = o.createOscillator(), g = o.createGain(); a.type = type; a.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + up); g.gain.exponentialRampToValueAtTime(.0001, t1); a.connect(g).connect(to); a.start(t0); a.stop(t1 + .02); return a; };
const chord = id => pads[id] ??= bake(LOOP, (o, to) => PLACE[id][0].forEach((m, i) => [1, 1.004, 2.003].forEach((k, j) => { // whole turns in the loop, so it has no seam
  const a = o.createOscillator(), g = o.createGain(), p = o.createStereoPanner(); a.frequency.value = Math.round(hz(m) * k * LOOP) / LOOP; g.gain.value = .02 * [1, .5, .25][j]; p.pan.value = (i - 2) * .3; a.connect(g).connect(p).connect(to); a.start(); })));

const sin9 = i => Math.sin((i + 1) / 10 * Math.PI);
export function start() {
  if (c) { if (c.state !== 'running') c.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; c = new AC({ latencyHint: .08 }); c.resume(); // room to breathe when the picture is busy
  master = c.createGain(); master.gain.value = off ? 0 : .8; master.connect(c.destination);
  const n = c.sampleRate * 4, noise = c.createBuffer(1, n, c.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = noise; s.loop = true; tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 600; wind = c.createGain(); wind.gain.value = 0; s.connect(tone).connect(wind).connect(master); { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2600; drops = c.createGain(); drops.gain.value = soaked ? .035 : 0; s.connect(f).connect(drops).connect(master); } s.start();
  Promise.all([
    bake(3, (o, to) => { osc(o, to, 440, .7, 0, 1.6); osc(o, to, 880, .2, 0, .8); osc(o, to, 1729, .07, 0, .3); }, .4), bake(4, (o, to) => { osc(o, to, 440, .6, 0, 2.6); osc(o, to, 1214, .2, 0, 1); }, .45),
    bake(2, (o, to) => { const a = osc(o, to, 48, .8, 0, 1); a.frequency.setValueAtTime(115, 0); a.frequency.exponentialRampToValueAtTime(48, .06); }, .2), bake(.7, (o, to) => { osc(o, to, 170, .5, 0, .12); osc(o, to, 74, .6, 0, .4); }, .2),
    bake(5, (o, to) => { for (const [t, f, e, q] of [[0, 150, 235, 1.7], [1.35, 260, 118, 1.6]]) { const a = o.createOscillator(), g = o.createGain(); a.type = 'triangle'; a.frequency.setValueAtTime(f, t); a.frequency.exponentialRampToValueAtTime(e, t + q); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + q * .5); g.gain.linearRampToValueAtTime(0, t + q); a.connect(g).connect(to); a.start(t); a.stop(t + q); } }, .8),
    bake(1.6, (o, to) => { const g = o.createGain(), a = o.createOscillator(), n = o.createOscillator(); a.type = 'triangle'; a.frequency.setValueAtTime(400, 0); a.frequency.linearRampToValueAtTime(470, .3); n.frequency.value = 880; g.gain.value = 0; for (let i = 0; i < 9; i++) { const t = i * .036; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7 * sin9(i), t + .008); g.gain.linearRampToValueAtTime(0, t + .032); } const q = o.createGain(); q.gain.value = .25; a.connect(g); n.connect(q).connect(g); g.connect(to); a.start(); n.start(); a.stop(.4); n.stop(.4); }, .35),
    bake(1, (o, to) => { for (const [f, v] of [[1, .5], [2, .35], [3, .4], [4.1, .15]]) { const a = o.createOscillator(), g = o.createGain(); a.type = 'triangle'; a.frequency.setValueAtTime(330 * f, 0); a.frequency.linearRampToValueAtTime(470 * f, .05); a.frequency.linearRampToValueAtTime(360 * f, .22); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(v * .5, .02); g.gain.linearRampToValueAtTime(v * .4, .14); g.gain.linearRampToValueAtTime(0, .25); a.connect(g).connect(to); a.start(); a.stop(.26); } }, .25),
    bake(6, (o, to) => { const s = o.createBufferSource(), f = o.createBiquadFilter(), g = o.createGain(); s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(420, 0); f.frequency.exponentialRampToValueAtTime(60, 4.5); for (const [t, v] of [[0, 0], [.05, 2.2], [.4, .8], [.7, 1.7], [1.3, .6], [1.8, 1], [4.6, 0]]) g.gain.linearRampToValueAtTime(v, t + .001); s.connect(f).connect(g).connect(to); s.start(); s.stop(4.7); osc(o, to, 42, .7, 0, 3); }, .5),
    bake(5, (o, to) => { for (const [k, v] of [[1, .3], [1.003, .3], [2, .08], [.5, .2]]) { const a = o.createOscillator(), g = o.createGain(); a.type = 'triangle'; a.frequency.value = 440 * k; g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(v, 1.4); g.gain.linearRampToValueAtTime(0, 3.4); a.connect(g).connect(to); a.start(); a.stop(3.5); } }, .5),
    bake(1.4, (o, to) => { [[0, 2600, 3300], [.13, 3300, 2500], [.3, 2900, 3500], [.38, 3500, 3000]].forEach(([t, f, e]) => { const a = osc(o, to, f, .3, t, t + .09); a.frequency.setValueAtTime(f, t); a.frequency.exponentialRampToValueAtTime(e, t + .08); }); }, .6),
  ]).then(([pluck, bell, thud, stone, call, croak, honk, thunder, bow, bird]) => { kit = { pluck, bell, thud, stone, call, croak, honk, thunder, bow, bird, noise }; });
  setInterval(tick, 150); if (place) { const p = place; place = null; go(p); }
}
// going outside is what makes the music grow: a bass, an echo, a bow, a bird, a second hand
export function grow(n) { voices = n; }
export function wet(b) { soaked = b; if (drops) drops.gain.setTargetAtTime(b ? .035 : 0, c.currentTime, 1); }
export function mute(b) { off = b; if (c) master.gain.setTargetAtTime(b ? 0 : .8, c.currentTime, .06); }
// asleep in a pocket means silent in a pocket
export function sleep(b) { if (c) b ? c.suspend() : c.resume(); }
export async function go(id) {
  if (id === place) return; place = id; count = {}; if (!c) return; const P = PLACE[id], t = c.currentTime, was = pad; pad = null;
  if (was) { was.g.gain.setTargetAtTime(0, t, 1); was.s.stop(t + 6); } wind.gain.setTargetAtTime(P ? P[3] : 0, t, 1); if (!P) return; tone.frequency.setTargetAtTime(P[4], t, 1);
  const buffer = await chord(id); if (place !== id || pad) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = buffer; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, 1.3); s.connect(g).connect(master); s.start(); pad = { s, g };
}
// one sound, at a pitch; the oldest gives way when too many are ringing
function hit(name, v, m = 69, t = c.currentTime) {
  if (!kit || c.state !== 'running') return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = kit[name]; s.playbackRate.value = 2 ** ((m - 69) / 12); g.gain.value = v; s.connect(g).connect(master); s.start(t);
  const one = { s, g }; live.push(one); s.onended = () => { g.disconnect(); const i = live.indexOf(one); if (i >= 0) live.splice(i, 1); }; if (live.length > MOST) { const o = live.shift(), n = c.currentTime; o.g.gain.setTargetAtTime(0, n, .03); o.s.stop(n + .2); }
}
function hiss(v, f0, f1, d) { if (!kit || c.state !== 'running') return; const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = kit.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .18); g.gain.linearRampToValueAtTime(0, t + d); s.connect(f).connect(g).connect(master); s.onended = () => g.disconnect(); s.start(t, rnd() * 1.4); s.stop(t + d); }
function tick() { const P = PLACE[place]; if (!P || !kit || c.state !== 'running') return; if (beat < c.currentTime) beat = c.currentTime + .1; while (beat < c.currentTime + .4) { if (rnd() < P[2] * .62) { step = Math.max(0, Math.min(P[1].length - 1, step + Math.round((rnd() - .48) * 3.4))); const m = P[1][step]; hit('pluck', .05 + rnd() * .035, m, beat); if (voices > 1 && rnd() < .3) hit('bell', .022, m + 12, beat + .84); if (voices > 4 && rnd() < .35) hit('pluck', .03, P[1][Math.min(P[1].length - 1, step + 2)], beat + .21); }
  bar++; if (voices > 0 && bar % 8 === 0) hit('pluck', .11, P[0][1] > 47 ? P[0][1] - 12 : P[0][1], beat); if (voices > 2 && bar % 24 === 5) hit('bow', .06, P[0][2 + bar % 3], beat); if (voices > 3 && bar % 34 === 17) hit('bird', .035, 69 + (bar % 5), beat); beat += .42; } }
// what happened, as the places name it
export function say(n, to) {
  if (n.startsWith('move')) { go(to); if (c) hiss(.12, 500, 2200, 1.6); return; } if (!c) return;
  const kind = n.replace(/\d+$/, ''), k = count[kind] = (count[kind] ?? -1) + 1, P = PLACE[place]?.[1] || [62, 66, 69], up = P[k % P.length] + 12 * Math.floor(k / P.length);
  if (/^(petal|wind|star|life|berry|turn|clear)$/.test(kind)) hit(/star|life/.test(kind) ? 'bell' : 'pluck', .15, Math.min(up + (kind === 'life' ? 12 : 0), 90));
  else if (kind === 'croak') { const i = +n.slice(5); hit('croak', i === 7 ? .3 : .2, [0, 57, 62, 66, 52, 69, 50, 78][i]); }
  else if (kind === 'quack') { hit('honk', .16, 75); hit('honk', .13, 74, c.currentTime + .17); } else if (kind === 'baa') { for (let i = 0; i < 4; i++) hit('honk', .1, 63 - i * .4, c.currentTime + i * .075); } else if (kind === 'crow') [76, 80, 85, 81].forEach((m, i) => hit('honk', .09, m, c.currentTime + [0, .13, .26, .5][i]));
  else if (kind === 'weave') hit('pluck', .045, P[[0, 2, 1, 3, 2, 4, 3, 5][k % 8] % P.length] + 12); else if (kind === 'dot') hit('bell', .15, P[k % P.length] + 12); else if (kind === 'orbit') { hit('bell', .06, P[k % 4] + 12); if (k % 2) hit('bell', .045, P[4] + 12, c.currentTime + .2); }
  else if (kind === 'drop') { hit('pluck', .16, 84 + k % 3 * 2); hit('pluck', .08, 91, c.currentTime + .07); } else if (kind === 'cork') { hit('thud', .35, 88); hit('stone', .16, 86); } else if (kind === 'paper') hiss(.06, 3200, 1400, .6); else if (kind === 'scratch') hiss(.022, 3600, 2400, .12);
  else if (kind === 'straw') hiss(.05, 2600, 700, .4); else if (kind === 'sizzle') { hiss(.22, 5200, 900, 2.6); hiss(.09, 2400, 400, 3.4); } else if (kind === 'breath') hiss(.09, 900, 260, 2.6); else if (kind === 'step') hit('thud', .1, 74);
  else if (kind === 'spark') hit('pluck', .15, P[0]); else if (kind === 'fly') hit('pluck', .025, P[k % P.length] + 12); else if (kind === 'pulse') [0, 2, 4].forEach(j => hit('bell', .07, P[(j + k) % P.length]));
  else if (kind === 'goose') { hit('honk', .3, 66); hit('honk', .3, 64, c.currentTime + .2); hiss(.14, 5200, 2600, .7); } else if (kind === 'honk') hit('honk', .3); else if (kind === 'peep') hit('bird', .1, 60 + k); else if (kind === 'thunder') { hit('thunder', .8); hit('thud', .5, 60); } else if (kind === 'tick') hit('pluck', .1, P[0]); else if (kind === 'lap') hiss(.06, 500, 1500, 2.6);
  else if (/^(stem|gild|pool)$/.test(kind)) hit('bell', .13, Math.min(up, 88)); else if (kind === 'depth') hit('bow', .16, P[2] - 5 * k);
  else if (/^(ice|flake)$/.test(kind)) hit('bell', .1, Math.min(up + 12, 93));
  else if (kind === 'click') hit('pluck', .09, P[(P.length - 1 - k % P.length)] - 12 * (k % 12 > 5));
  else if (/^(ride|town|north|dawn|air|still|roost|sky)$/.test(kind)) [0, 2, 4].forEach((j, i) => hit('bell', .11, P[j % P.length] + 12, c.currentTime + i * .13));
  else if (kind === 'gust') hiss(.2, 500, 2600, 2.4); else if (kind === 'splash') { hiss(.35, 5000, 180, 1.4); hit('thud', .45); } else if (kind === 'whale') hit('call', .4); else if (kind === 'land') hit('thud', .7, 65);
  else if (kind === 'stone' || kind === 'miss') hit('stone', .5); else if (kind === 'drill') hiss(.05, 1600, 700, .2); else if (/^(stop|mark)$/.test(kind)) hit('pluck', .2, P[0] - 12); else if (kind === 'hush') hiss(.07, 700, 200, 1); else if (/^(bird|moose|lift|peck|hop|bow)$/.test(kind)) hit('pluck', .07, P[1]);
}
