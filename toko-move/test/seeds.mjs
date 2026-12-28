// THE SHIFTS THE BROWSER GATE PLAYS (v3.31), found rather than remembered.
//
// play.cjs needs a shift that rides the museum tram, one that is halted, one the
// night tram comes to, and so on. Each used to be a seed typed into the gate, and
// every change of the network, a clock or a par moved them all at once: the gate
// went red over a scenario that was no longer in the shift, not over a fault.
// So a scenario is written down as what it NEEDS, and the first seed that has it
// is played. Same tree, same seed: this is still a pinned shift.
//
// Pure: no DOM.  node toko-move/test/seeds.mjs  prints them.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as J from '../js/journey.js';
import { BY_ID, withDetours, withKit, withTrips } from '../js/runs.js';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import { perkPool } from '../js/missions.js';
import { play } from './bots.mjs';

const net = J.network(buildRealHelsinki(JSON.parse(readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8'))));
const first = () => 0;
const boarding = c => { if (c.kind !== 'route') return 0; const i = c.options.findIndex(o => !/^Walk/.test(o.label)); return i < 0 ? 0 : i; };
const legs = t => t.flatMap(x => x.legs?.length ? x.legs : x.hop ? [x.hop] : []);      // (v6.0) a trip is every hop of it
const riding = (h, mode) => h?.kind === 'ride' && h.line.mode === mode;

// what a shift needs: `is` reads its steps, [{ card, hop, out }]
export const NEEDS = {
  // three jobs on time: a walk, a tram and a metro, a story with a risk in it
  first: { run: 'easy', from: 1000, plays: 0, is: (t, s) => s.done === 3 && !s.late && t[0].at === 'lasipalatsi' && legs(t).some(h => riding(h, 'tram')) && legs(t).some(h => h.kind === 'walk') && t.some(x => x.card.options[0].stakes?.odds) && t.some(x => x.card.kind === 'story') && t.some(x => x.card.kind === 'plan') && t.some(x => x.legs?.length && x.out?.bag?.length) },
  // a line down, met after a ride and early enough to look at
  halt: { run: 'hard', from: 1, plays: 2, is: t => { const i = t.findIndex(x => x.card.kind === 'halt'); return i > 1 && i < 22 && !/march/.test(t[i].card.text) && t.slice(0, i).some(x => x.hop?.kind === 'ride'); } },
  // the tram with no number, early
  ghost: { run: 'night', from: 1, plays: 3, pick: boarding, is: t => { const i = t.findIndex(x => /no number/.test(x.card.text)); return i > 0 && i < 14 && t.some(x => x.hop?.kind === 'ride'); } },
  // the museum tram and an old one, both ridden
  oldTrams: { run: 'easy', from: 1000, plays: 0, written: true, is: t => t.some(x => x.hop?.model === 'museum') && t.some(x => ['nr1', 'nr2'].includes(x.hop?.model)) },
  // a clear day that boards trams, and the metro at Kalasatama's open platform
  moments: { run: 'easy', from: 1000, plays: 0, written: true, is: (t, s) => s.weather === 'clear' && s.done === 3 && legs(t).some(h => riding(h, 'tram')) && legs(t).some(h => riding(h, 'metro') && h.from === 'kalasatama') },
  // the first walk (a ride stays inside the car) is along the south shore, with the sea in the picture
  shore: { run: 'easy', from: 1000, plays: 0, is: t => ['eira', 'kauppatori', 'olympiaterminaali', 'katajanokka'].includes(t.find(x => x.hop?.kind === 'walk')?.hop.to) },
  // the long shift, struck out at five jobs: one star
  longOne: { run: 'long', from: 1, plays: 1, pick: c => ['plan', 'fork'].includes(c.kind) || c.kind === 'route' ? c.options.length - 1 : 0, is: (t, s) => s.failed && s.done === 5 },
  // (v4.0) an errand asked for early, with somewhere to turn back from
  errand: { run: 'medium', from: 1, plays: 1, pick: c => c.state === 'detour' ? 1 : 0, is: (t, s) => { const i = t.findIndex(x => x.card.state === 'detour'); return i > 0 && i < 9 && !t[i].card.options[1].way?.late && t.some(x => x.out?.detour === 'there') && !s.strikes; } },
  // a parcel lost at the first errand, on a shift that ends soon, with something opened
  lost: { run: 'hard', from: 1, plays: 2, pick: c => c.state === 'detour' ? 1 : c.state === 'place' ? 2 : 0, is: (t, s) => { const at = t.filter(x => x.out?.detour === 'there'); return t.length < 34 && !!at[0]?.out.reveal?.lost && at.some(x => x.out.opened) && s.failed; } },
  // a way that is too slow, on offer, on a shift that takes the last of everything
  lateWay: { run: 'easy', from: 1, plays: 0, pick: c => c.options.length - 1, is: t => t.filter(x => x.card.kind === 'route').some(x => x.card.options.some(o => o.way?.late)) && t.filter(x => x.card.kind === 'route').length >= 3 },
  // the march, by the Parliament House
  march: { run: 'medium', from: 1, plays: 1, is: t => t.some(x => x.card.kind === 'halt' && /^A march on Mannerheimintie/.test(x.card.text)) },
};
export function trace(run, seed, { pick = first, written = false, plays = 0 } = {}) {
  const base = written ? BY_ID[run] : withTrips(withKit(withDetours(BY_ID[run]))), steps = [];
  const { s } = play(J, net, { ...base, perkPool: perkPool(0, 0), ...(written ? { modules: 0, days: false } : {}) }, seed, pick,
    { memory: { runs: plays }, watch: (c, st) => steps.push({ card: c, at: st.at, hop: null }), after: (r, st) => { const x = steps[steps.length - 1]; x.out = r; if (r.hop) x.hop = st.hop; x.legs = [...(r.legs || []), ...(r.part ? [r.part] : [])]; if (x.legs.length) x.hop = x.legs[0]; } });
  return { steps, s };
}
const known = {};
export function seedFor(name, max = 6000) {
  if (known[name]) return known[name];
  const n = NEEDS[name]; for (let k = n.from; k < n.from + max; k++) { const { steps, s } = trace(n.run, k, n); if (n.is(steps, s)) return (known[name] = k); }
  throw new Error(`no ${n.run} shift in ${max} has what "${name}" needs`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const name of Object.keys(NEEDS)) console.log(`${name}: ${NEEDS[name].run} ${seedFor(name)}`);
