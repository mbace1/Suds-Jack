// The music, as rules: which notes sound on each sixteenth. Knows nothing about sound, only about the run.
// Ronnie starts as one thin line of melody. Every pill colour is an instrument, so the band is the pills you took.
//   orange bass · yellow bells · green mallets · blue chords · purple lead
// The last enemy plays Ronnie's tune backwards, and takes the band with the colours.
import { actOf } from '../content/acts.js?v=19';
export const HUES = { bass: 28, bell: 50, mallet: 125, chord: 205, lead: 266 };
const SCALES = { dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 4, 5, 7, 8, 10], minor: [0, 2, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], harmonic: [0, 2, 3, 5, 7, 8, 11], major: [0, 2, 4, 5, 7, 9, 11] };
// Each path has its own key, so the way you choose is heard at once.
export const KEYS = { green: ['dorian', 38], dust: ['phrygian', 40], stone: ['minor', 36], tide: ['dorian', 43], peak: ['lydian', 41], storm: ['harmonic', 37], under: ['phrygian', 35], glass: ['lydian', 42], bloom: ['major', 38], dusk: ['harmonic', 39], wonder: ['lydian', 38], ride: ['major', 40], menu: ['dorian', 38] };
const TURNS = [[0, 5, 3, 4], [0, 3, 5, 6], [0, 6, 5, 4], [0, 2, 3, 6]], _ = null;
export const THEME = [0, _, 2, _, 4, _, _, 3, 2, _, 0, _, -1, _, _, _, 0, _, 2, _, 4, _, _, 6, 7, _, _, 4, _, _, _, _];
export const REVERSED = [...THEME].reverse();
const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + 11.7) * 43758.5453; return s - Math.floor(s); }, clamp = v => Math.max(0, Math.min(1, v));
const near = q => Object.keys(HUES).reduce((a, k) => { const d = v => Math.abs((v - q + 540) % 360 - 180); return d(HUES[k]) < d(HUES[a]) ? k : a; }, 'bass');
// Everything the music listens to, taken from the run.
export function mood(sim, mode = 'play') {
  const band = {}; if (mode !== 'menu') for (const q of sim.taken) if (q.hue != null) { const k = near(q.hue); band[k] = (band[k] || 0) + 1; }
  const boss = sim.enemies.find(e => e.moves), room = sim.here?.type, key = mode === 'menu' ? 'menu' : sim.ride ? 'ride' : room === 'wonder' ? 'wonder' : sim.floor?.path || 'green', keep = 1 - sim.stolen; for (const k in band) band[k] = (1 - 0.55 ** band[k]) * keep;
  return { key, seed: sim.seed || 1, n: sim.floor?.n || 1, act: Math.max(0, actOf(sim.floor?.n || 1)), pills: mode === 'menu' ? 0 : sim.taken.length * keep, band, wild: (sim.forms?.length || 0) * keep,
    heat: mode === 'menu' || room === 'wonder' ? 0 : boss ? 1 : clamp(sim.enemies.length / 6), boss: !!boss, other: boss?.type === 'other', quiet: ['shop', 'secret', 'treasure'].includes(room), low: mode === 'menu' ? 0 : clamp(1 - sim.p.hp / (sim.p.maxHp * 0.35)), dead: sim.state === 'dead' };
}
export const tempo = s => s.key === 'ride' ? 124 : s.key === 'wonder' ? 84 : 94 + s.act * 7 + (s.boss ? 10 : 0);
export function pitch(s, d) { const [n, root] = KEYS[s.key], S = SCALES[n]; return root + 12 * Math.floor(d / 7) + S[((d % 7) + 7) % 7]; }
// Notes on sixteenth k: { v voice, m midi pitch, d length in sixteenths, g loudness }.
export function notes(k, s) {
  const out = [], i = k % 16, bar = Math.floor(k / 16), ch = TURNS[Math.floor(h(s.seed, s.n) * TURNS.length)][bar % 4], R = (n, x = 0) => h(s.seed + n * 7.3, i + x * 16), fight = s.heat > 0, open = s.key === 'wonder' || s.key === 'ride', B = v => Math.max(s.band[v] || 0, open && v !== 'bass' && v !== 'lead' ? 0.6 : 0);
  const add = (v, deg, d, g) => { if (g > 0.012) out.push({ v, m: deg === null ? 0 : pitch(s, deg), d, g }); };
  if (i === 0) add('drone', ch, 17, s.dead ? 0.12 : 0.045 + s.heat * 0.03); if (s.dead) return out;
  // The tune: thin and white. It rests every other phrase, except in the last fight.
  const line = (s.other ? REVERSED : THEME)[k % 32], phrase = Math.floor(bar / 2) % (fight ? 4 : 2) === 0; if (line !== null && (s.other || phrase)) add(s.other ? 'glass' : 'line', line + ch + (fight && !s.other ? 7 : 14), 3, s.other ? 0.22 : fight ? 0.13 : 0.15);
  // Drums belong to fights. With enough pills they no longer stop.
  const beat = s.key === 'ride' ? 0.7 : s.key === 'wonder' || s.quiet ? 0 : fight ? 0.55 + s.heat * 0.45 : clamp((s.pills - 4) / 8) * 0.4;
  if (beat) { if (s.boss || s.key === 'ride' ? i % 4 === 0 : i === 0 || i === 8 || i === 10 && s.heat > 0.5 || R(1, bar % 2) < 0.12 * s.heat) add('kick', null, 2, 0.62 * beat); if (i % 8 === 4 && (s.heat > 0.3 || s.pills > 2)) add('snare', null, 1, 0.3 * beat); const every = s.pills > 6 ? 1 : s.pills > 2 ? 2 : 4; if (i % every === (every === 4 ? 2 : 0)) add('hat', null, 1, (i % 4 === 2 ? 0.075 : 0.04) * beat); if (bar % 4 === 3 && i > 11 && s.heat > 0.5) add('snare', null, 1, 0.05 * (i - 10) * beat); }
  // The band.
  const low = B('bass'); if (fight ? [0, 3, 6, 8, 11, 14].includes(i) && (i % 8 === 0 || R(2) < 0.35 + low) : i === 0 || i === 10) add('bass', ch + (i === 14 ? 4 : i === 11 ? 7 : 0), fight ? 2 : 5, fight ? 0.13 + low * 0.26 : low * 0.32);
  if (i % 2 === 0 && R(3, bar % 2) < 0.35 + B('mallet') * 0.45) add('mallet', ch + 7 + [0, 2, 4, 7, 4, 9, 7, 2][(i / 2 + (s.seed + bar) % 3) % 8], 2, B('mallet') * 0.3);
  if (R(4, bar % 4) < 0.2 && i % 2 === 0) add('bell', ch + 21 + [0, 4, 2, 7, 6][Math.floor(R(5, bar % 4) * 5)], 6, B('bell') * 0.24);
  if (i === 0) for (const t of s.wild ? [0, 2, 4, 6] : [0, 2, 4]) add('chord', ch + 7 + t, 16, B('chord') * 0.13);
  const top = B('lead'); if (fight ? R(6, bar % 2) < 0.55 : i === 0 || i === 6 && bar % 2) add('lead', ch + 14 + [0, 4, 2, 7, 4, 1, 2, 4][fight ? i % 8 : bar % 8], fight ? 1 : 7, top * (fight ? 0.17 : 0.13));
  return out;
}
