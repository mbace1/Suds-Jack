// node sound.mjs events.json out.wav: the score, synthesised to what happened.
import fs from 'fs';
const [, , src, dst] = process.argv, { length: LEN, events } = JSON.parse(fs.readFileSync(src)), R = 48000, N = Math.ceil(LEN * R);
const L = new Float32Array(N), Q = new Float32Array(N), wL = new Float32Array(N), wR = new Float32Array(N); // dry, and what goes to the room
const at = n => events.find(e => e[1] === n)?.[0] ?? LEN, hz = m => 440 * 2 ** ((m - 69) / 12), TAU = Math.PI * 2;
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function add(i, v, pan, wet) { if (i < 0 || i >= N) return; const l = v * Math.cos((pan + 1) * Math.PI / 4), r = v * Math.sin((pan + 1) * Math.PI / 4); L[i] += l; Q[i] += r; wL[i] += l * wet; wR[i] += r * wet; }
// a plucked, wooden note
function pluck(t, m, v = .16, pan = 0, dec = 1.5, wet = .5) { const f = hz(m), s = Math.round(t * R); for (let i = 0; i < dec * 3 * R; i++) { const x = i / R, e = Math.min(1, x / .004) * Math.exp(-x / dec * 3.2); add(s + i, v * e * (Math.sin(TAU * f * x) + .35 * Math.sin(TAU * f * 2 * x) * Math.exp(-x * 5) + .16 * Math.sin(TAU * f * 3.93 * x) * Math.exp(-x * 13)), pan, wet); } }
function bell(t, m, v = .1, pan = 0) { const f = hz(m), s = Math.round(t * R); for (let i = 0; i < 3 * R; i++) { const x = i / R; add(s + i, v * Math.min(1, x / .006) * (Math.exp(-x * 1.7) * Math.sin(TAU * f * x) + .4 * Math.exp(-x * 3) * Math.sin(TAU * f * 2.76 * x)), pan, .9); } }
// held notes, slightly apart in tuning so they breathe
function pad(a, b, notes, v = .035, soft = 1.6) { notes.forEach((m, k) => { const f = hz(m), pan = (k / (notes.length - 1 || 1) - .5) * 1.2; for (let i = Math.floor(a * R); i < Math.min(N, (b + soft) * R); i++) { const x = i / R, e = Math.min(1, (x - a) / soft) * Math.min(1, (b + soft - x) / soft); const w = 1 + .2 * Math.sin(x * .9 + k * 2); add(i, v * e * w * (Math.sin(TAU * f * x) + .5 * Math.sin(TAU * f * 1.004 * x + 1) + .28 * Math.sin(TAU * f * 2.003 * x) + .1 * Math.sin(TAU * f * 3 * x)), pan, .6); } }); }
// weather: noise through a moving low-pass
function air(a, b, v, cut, soft = 1.2) { let l = 0, r = 0, l2 = 0, r2 = 0; for (let i = Math.floor(a * R); i < Math.min(N, b * R); i++) { const x = i / R, e = Math.min(1, (x - a) / soft, (b - x) / soft), c = cut(x), k = 1 - Math.exp(-TAU * c / R); l += (rnd() * 2 - 1 - l) * k; r += (rnd() * 2 - 1 - r) * k; l2 += (l - l2) * k; r2 += (r - r2) * k; const g = v * e * Math.sqrt(3000 / c); L[i] += l2 * g; Q[i] += r2 * g; wL[i] += l2 * g * .2; wR[i] += r2 * g * .2; } }
function thud(t, f, v, d = .4) { const s = Math.round(t * R); let p = 0; for (let i = 0; i < d * 4 * R; i++) { const x = i / R; p += TAU * f * (1 + 1.6 * Math.exp(-x * 30)) / R; add(s + i, v * Math.exp(-x / d * 2.4) * Math.sin(p), 0, .35); } }

const cuts = events.filter(e => e[1].startsWith('cut:')).map(([t, n]) => [t, n.slice(4)]);
if (cuts.length) await twelve(); else one();
// twelve places on one pulse: each brings its own chord and scale, and what
// happens in the picture is played in that scale
function honk(t, v) { let p = 0; const s = Math.round(t * R); for (let i = 0; i < .26 * R; i++) { const x = i / R, f = x < .05 ? 330 + 2800 * x : 470 - 520 * (x - .05); p += TAU * f / R; add(s + i, v * Math.min(1, x / .02, (.26 - x) / .08) * (Math.sin(p) * .5 + Math.sin(2 * p) * .35 + Math.sin(3 * p) * .4 + Math.sin(4.1 * p) * .15), 0, .3); } }
async function twelve() {
  const { PLACE } = await import('./music.js'), title = at('title'); let j = 3;
  cuts.forEach(([a, id], n) => {
    const b = cuts[n + 1]?.[0] ?? LEN, [ch, sc, busy, blow, cut] = PLACE[id], few = new Map(); pad(a, b, ch, .036, .7); air(Math.max(0, a - .3), b + .3, blow * 1.1, x => cut * (1 + .35 * Math.sin(x * 1.3)), .5);
    for (let k = 0, t = a; t < b - .05; k++, t = a + k * .3) { if (k % 4 === 0) { pluck(t, ch[1] - (ch[1] > 45 ? 12 : 0), .15, 0, 1.4, .3); if (t < title) thud(t, 62, .16, .18); } j = Math.max(0, Math.min(sc.length - 1, j + Math.round((rnd() - .47) * 3.4))); if (t < title + 1.5 && (k % 2 === 0 || rnd() < .35 + busy * .6)) pluck(t + rnd() * .008, sc[j], k % 4 === 0 ? .11 : .075, (rnd() - .5) * .9, 1.3); }
    if (n) thud(a, 92, .2, .3);
    for (const [t, name] of events.filter(e => e[0] >= a && e[0] < b)) { const kind = name.replace(/\d+$/, ''), c = few.get(kind) ?? 0, m = sc[c % sc.length] + 12 * Math.floor(c / sc.length); few.set(kind, c + 1); const hi = Math.min(m + 12, 91);
      if (/^(petal|wind|berry|clear)$/.test(kind)) pluck(t, hi, .15, .2, 2); else if (/^(star|life|ice|flake|stem|gild|pool)$/.test(kind)) bell(t, hi, .1, rnd() - .5); else if (kind === 'click') { if (c % 2 === 0) pluck(t, sc[(c / 2) % sc.length], .06, rnd() - .5, .7); }
      else if (kind === 'croak') for (let r = 0; r < 7; r++) thud(t + r * .036, [0, 180, 240, 300, 135, 360, 120, 600][+name.slice(5)] || 200, .09 * Math.sin((r + 1) / 8 * Math.PI), .025);
      else if (/^(ride|town|north|dawn|air|sky|still|roost|hop)$/.test(kind)) [0, 2, 4].forEach((o, r) => bell(t + r * .12, sc[o % sc.length] + 12, .07, r * .5 - .5)); else if (kind === 'gust') air(t, t + 2.4, .2, x => 500 + 2400 * Math.sin(Math.min(1, (x - t) / 2.4) * Math.PI), .7);
      else if (kind === 'goose' || kind === 'honk') { for (const o of kind === 'goose' ? [0, .2, .42] : [0]) honk(t + o, .2); if (kind === 'goose') air(t, t + .9, .12, () => 4200, .1); } else if (kind === 'peep') [0, .13, .3].forEach((o, r) => bell(t + o, 98 + r * 2, .025, .3)); else if (kind === 'tick') pluck(t, sc[0], .12); else if (kind === 'thunder') { air(t, t + 5, .9, x => 320 * Math.exp(-(x - t)) + 60, .15); thud(t, 41, .6, 1.4); } else if (kind === 'depth') pad(t, t + 1.5, [sc[0] - 12 - c * 3, sc[2] - 12 - c * 3], .06, 1); else if (kind === 'lap') air(t, t + 2.6, .09, x => 500 + 800 * Math.sin((x - t) / 2.6 * Math.PI), 1);
      else if (kind === 'land') thud(t, 40, .75, 1); else if (kind === 'stone') { thud(t, 170, .5, .09); thud(t, 74, .55, .22); } else if (kind === 'stop') thud(t, 120, .3, .12); else if (kind === 'drill') air(t, t + .2, .05, () => 1500, .05);
      else if (kind === 'whale') { let p = 0; const s0 = Math.round(t * R); for (let i = 0; i < 1.7 * R; i++) { const x = i / R / 1.7; p += TAU * (150 + 85 * x * x) / R; add(s0 + i, .15 * Math.sin(Math.PI * x) * (Math.sin(p) + .3 * Math.sin(2 * p)), 0, .8); } } }
  });
  thud(title, 73.4, .32, 1.4); [72, 76, 79, 84].forEach((m, i) => bell(title + i * .1, m, .085, i * .4 - .6));
}
function one() {
const open = at('open'), up = at('move0'), dive = at('move1'), deep = at('splash'), land = at('land'), rise = at('move2'), fell = at('move3'), dawn = at('dawn'), title = at('title');
pad(.1, open - .4, [38, 45], .03, 1); air(0, open + .3, .012, () => 5200, .4);                        // a small screen's hiss
pad(open, up, [38, 50, 57, 61, 64, 66], .032, 1.4); pad(up, dive, [43, 50, 59, 62, 66, 69], .034); pad(dive, land, [35, 47, 54, 57, 62], .036); pad(land, rise, [31, 43, 50, 57, 59, 66], .036); pad(rise + .5, fell, [40, 52, 59, 62, 66, 67], .03); pad(fell, dawn, [33, 45, 52, 57, 59, 64], .032); pad(dawn, title, [38, 50, 57, 62, 66, 69], .042, 1.4); pad(title, LEN - 1.6, [38, 45, 50, 57, 61, 64, 66, 73], .042, 1.5);
air(open, up + 1.5, .05, x => 700 + 350 * Math.sin(x * 1.1)); air(up, deep + .4, .085, x => 900 + 500 * Math.sin(x * 1.7) + 200 * Math.sin(x * 4.1)); air(deep - .1, rise + 1.5, .12, () => 150, .7); air(fell, LEN - .2, .05, x => 600 + 260 * Math.sin(x * .9), 2);
// a slow walk of notes, its scale following the place
const BEAT = .4, walk = [[open, up, [62, 66, 69, 73, 74, 78], .8], [up, dive, [62, 67, 69, 71, 74, 78], 1], [land, rise, [55, 59, 62, 66, 69], .5], [rise + 1, fell, [64, 66, 71, 74, 76], .4], [fell + .4, dawn, [57, 59, 64, 69], .45], [dawn, title, [62, 66, 69, 74, 78, 81], .95], [title, LEN - 2.4, [62, 66, 69, 73, 78, 81], .75]];
for (const [a, b, sc, dens] of walk) { let j = 2; for (let k = 0, t = a + .2; t < b - .1; t += BEAT, k++) { j = Math.max(0, Math.min(sc.length - 1, j + Math.round((rnd() - .47) * 3.4))); if (k % 4 === 0 || rnd() < dens * .62) pluck(t + rnd() * .012, sc[j], k % 4 ? .055 : .085, (rnd() - .5) * 1.2); if (k % 8 === 0) pluck(t, sc[0] - 12, .075, 0, 2.2); } }
const LIFE = [66, 69, 71, 74, 78, 81], STAR = [64, 67, 69, 71, 74, 76, 79]; let pet = 0, gale = 0;
for (const [t, n] of events) {
  if (n === 'open') { thud(t, 55, .4, .9); air(t, t + 2, .13, x => 300 + 2600 * Math.max(0, Math.min(1, (x - t) / 1.4)), .8); }
  if (n === 'petal') pluck(t, [74, 78, 81][pet++ % 3], .17, .2, 2); if (n === 'gust') { air(t, t + 3, .2, x => 500 + 2400 * Math.sin(Math.min(1, (x - t) / 3) * Math.PI), .9); bell(t + .1, 86, .06); }
  if (n === 'wind') pluck(t, [67, 71, 74, 78, 81][gale++ % 5], .13, -.2, 1.8); if (n === 'ride') { bell(t, 83, .09); bell(t + .12, 78, .07); } if (n === 'move1') air(t, t + 1.5, .2, x => 700 + 2400 * (x - t), .5);
  if (n === 'splash') { air(t, t + 1.4, .55, x => Math.max(160, 5200 * Math.exp(-(x - t) * 3.4)), .05); thud(t, 48, .5, .7); }
  if (n === 'whale') for (const [o, f0, f1, d, v] of [[.0, 150, 235, 1.7, .15], [1.35, 260, 118, 1.5, .11]]) { let p = 0; const s = Math.round((t + o) * R); for (let i = 0; i < d * R; i++) { const x = i / R / d, f = f0 + (f1 - f0) * x * x + 5 * Math.sin(i / R * 32); p += TAU * f / R; add(s + i, v * Math.sin(Math.PI * x) ** 1.5 * (Math.sin(p) + .3 * Math.sin(p * 2) + .12 * Math.sin(p * 3)), .1, 1.4); } }
  if (n === 'land') thud(t, 38, .8, 1.1); if (n.startsWith('life')) bell(t, LIFE[n[4] - 1], .1, rnd() - .5); if (n === 'town') [66, 71, 74].forEach((m, i) => bell(t + i * .08, m + 12, .06, i - 1));
  if (n.startsWith('star')) { bell(t, STAR[n[4] - 1], .12, -.6 + n[4] * .17); } if (n === 'north') [76, 83, 88, 95].forEach((m, i) => bell(t + .35 + i * .16, m, .085, .3));
  if (n === 'lift') pluck(t, 57, .1); if (n === 'stone') { thud(t, 170, .5, .09); thud(t, 74, .55, .22); thud(t + .14, 210, .12, .05); }
  if (n === 'dawn') { [62, 69, 74, 78].forEach((m, i) => bell(t + i * .2, m, .08, i * .4 - .6)); } if (n === 'title') { thud(t, 73.4, .3, 1.4); [74, 78, 81, 86].forEach((m, i) => bell(t + i * .09, m, .08, i * .4 - .6)); }
}
}
// the room: six combs and two all-passes a side
function room(inp, off) { const o = new Float32Array(N); for (const d of [1687, 1601, 1911, 2053, 2251, 2399]) { const D = Math.round((d + off) * 1.6), b = new Float32Array(D); let j = 0, lp = 0; for (let i = 0; i < N; i++) { const y = b[j]; lp = y * .66 + lp * .34; b[j] = inp[i] + lp * .84; o[i] += y; if (++j === D) j = 0; } } for (const D of [556 + off, 225 + off]) { const b = new Float32Array(D); let j = 0; for (let i = 0; i < N; i++) { const y = b[j], x = o[i]; b[j] = x + y * .5; o[i] = y - x * .5; if (++j === D) j = 0; } } return o; }
const rl = room(wL, 0), rr = room(wR, 37); let peak = 0;
for (let i = 0; i < N; i++) { L[i] = Math.tanh((L[i] + rl[i] * .11) * 1.25); Q[i] = Math.tanh((Q[i] + rr[i] * .11) * 1.25); const f = Math.min(1, (N - i) / R / 1.8); L[i] *= f; Q[i] *= f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(Q[i])); }
const o = Buffer.alloc(44 + N * 4); o.write('RIFF', 0); o.writeUInt32LE(36 + N * 4, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(2, 22); o.writeUInt32LE(R, 24); o.writeUInt32LE(R * 4, 28); o.writeUInt16LE(4, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { o.writeInt16LE(L[i] / peak * 27800, 44 + i * 4); o.writeInt16LE(Q[i] / peak * 27800, 46 + i * 4); } fs.writeFileSync(dst, o); console.log('peak before level', peak.toFixed(2));
