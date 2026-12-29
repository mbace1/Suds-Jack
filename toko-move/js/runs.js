// Toko Move — THE RUNS (v2.73, played as cards since v3.0; owner, 2026-11-01: "a much more structured
// experience. Easy, medium, hard and night runs. Each unlocked after the easier
// is completed").
//
// The game is a ladder of four runs. Each attempt is a FRESH shift (owner: a
// new shift each attempt, not the same one), so a run is a set of rules, never
// a fixed puzzle. A run is COMPLETED by delivering every job before the shift
// ends — late is allowed and costs score — and completing one opens the next.
// Stars ride on top and never gate anything: ★ done, ★★ every job on time,
// ★★★ on time AND at par. The daily shift and the week open once NIGHT is
// cleared (owner: "ladder first, rest after"); the mutator chips are gone —
// Night is a run now, and the rush and the halted line are Medium's and Hard's.
//
// Every entry is a setting on a lever the game already has, read by the same
// code that read a mutator (mutators.js keeps those helpers): the skin, the
// clock's start, the headway, the rush, the weather, a held family, the card
// deck's size and moods — plus four of the shift's own: how many jobs, how
// long a deadline, which parcels, and whether the rival and the sealed parcel
// are in it.
//
// MEASURED, not guessed. The runs are played as the card journey (journey.js),
// and `node test/journey.mjs` holds these bands: four hundred fresh shifts of
// each run by the test players (test/bots.mjs). Completed, since v3.31:
//              careful  reader  beginner  left  greedy  nosy    before: left  greedy  nosy
//   EASY          100     100      100     100     100   100            100     100   100
//   MEDIUM        100     100       98      98      97    98             81      78    89
//   HARD           99     100       89      91      72    72             62      18    37
//   NIGHT          99      99       84      81      33    43             40      12    30
// v3.31 made the numbers honest: a clock is set from the parcel's OWN best route
// (a fragile one was timed on the metro it may not ride) and from the wait a card
// really draws, rush and snow included; a route knows both, and the line that is
// held. The same offer has 4 % more time on EASY and about a third more on the
// others: a tenth for a letter, close to double for market goods. Nothing was
// tightened back: the ruling (DESIGN.md §6) is that base pressure does not fail a
// careful courier. The shiny options do, and a tapper is still stopped higher up
// each rung. The other courier's pace came down with it (`race.pace`): a racer
// who taps the first button beats her 66 times in 100 on MEDIUM and 56 on HARD.
// The levers (v3.16): a perk drafted between jobs (`perks`), a job that comes in
// two at once (`forks`, the job index it falls on) and strikes (`strikes`: late
// drops that end the shift). `reach` is how far a job may send you (minutes of
// the best route its parcel can take); EASY's short board is the nearest third
// of the city. Par is the reader's 70th percentile of completed scores, so three
// stars ask for a good shift. (v2.73 measured the same ladder in the real-time
// game with test/shifts.cjs; ?classic still plays it, on these pars.)

// Pure apart from the save: test/runs.mjs holds it in bare node.

import * as Bag from './bag.js?v=2';
import { ALL_IDS, farthest } from './secrets.js?v=5';
import { DOORS, PARTS } from './boxes.js?v=3';
import { NIGHT_KEYS } from './before.js?v=1';
export const RUNS = [
  { id: 'easy', name: 'MORNING', title: 'First shift', glyph: '①',
    blurb: 'Three boxes, plenty of time, a quiet city.',
    target: 3, deadline: 1.5, cargo: ['documents', 'parts'], board: 'short', encounters: 1, places: ['stop', 'aboard'],
    moods: { opportunity: 3, info: 2, warning: 0, notice: 0 }, disruptions: 0,
    rush: 'off', weather: 'clear', cityDay: false, rival: false, sealed: false, par: 70,
    tones: { fun: 1 }, skies: ['clear'], cards: 3, perks: true, forks: [1] },
  { id: 'medium', name: 'DAY', title: 'The whole city', glyph: '②',
    blurb: 'Four boxes, of every kind, and the city happening to you.',
    target: 4, deadline: 1, cargo: null, encounters: 3, moods: null,
    rush: null, weather: null, cityDay: true, rival: true, sealed: true, reach: 16, par: 140, race: { pace: 1.05 },
    march: { every: 2, atMin: 12, minutes: [20, 32], recoverJobs: 2 }, perks: true, forks: [3], strikes: 3,
    tones: { fun: 3, risky: 1 }, skies: ['clear', 'rain', 'snow'], cards: 4 },
  { id: 'hard', name: 'AFTERNOON', title: 'Rush hour, one line down', glyph: '③',
    blurb: 'Five boxes at the height of the rush, with one tram line halted.',
    target: 5, deadline: 0.9, cargo: null, encounters: 3, moods: { warning: 2, notice: 2 },
    headway: 0.6, rush: 'max', weather: null, cityDay: false,
    halt: { atMin: 10, recoverJobs: 2, minutes: [28, 44] }, rival: true, sealed: true, reach: 14, par: 170, race: { pace: 0.95 },
    tones: { risky: 3, fun: 1 }, skies: ['snow', 'rain'], cards: 5, perks: true, forks: [3], strikes: 3 },
  // (v5.0; owner: "morning, day, afternoon, evening") the fourth of the day's runs: people are out, trams are fewer
  { id: 'evening', name: 'EVENING', title: 'Everybody is out', glyph: '④',
    blurb: 'Five boxes from 19:00. Fewer trams, and people with ideas.',
    target: 5, deadline: 0.95, cargo: null, encounters: 3, moods: null,
    startHour: 19, headway: 1.3, rush: 'off', weather: null, cityDay: false, rival: true, sealed: true, reach: 16, par: 180, race: { pace: 1 },
    march: { every: 3, atMin: 12, minutes: [20, 32], recoverJobs: 2 },
    tones: { fun: 2, risky: 2, scary: 0.5 }, skies: ['clear', 'rain', 'fog'], cards: 5, perks: true, forks: [3], strikes: 3 },
  { id: 'night', name: 'NIGHT', title: 'Last service', glyph: '☾',
    blurb: 'Five boxes from 23:00, half the trams, the lines lit like neon.',
    target: 5, deadline: 0.9, cargo: null, encounters: 3, moods: { info: 2, notice: 2, opportunity: 0.5 },
    skin: 'night', startHour: 23, headway: 2, rush: 'off', weather: 'clear', cityDay: false,
    rival: true, sealed: true, reach: 16, par: 180,
    tones: { scary: 3, risky: 1 }, skies: ['fog', 'rain', 'snow'], cards: 5, modules: .85,   // (v4.3) its strangers are most of its deck
    perks: true, forks: [3], strikes: 2 },
];
// THE LONG SHIFT (v3.26; owner: "the game actually becomes like a roguelike,
// and no strict missions are needed"). Not a rung: a run beside the ladder,
// open once EASY is done. Jobs keep coming until the strikes or the clock end
// it (three hours, 07:00–10:00), and every job's clock is a little shorter
// than the last (`ramp`). The day, the area, the perks and the deck are drawn
// as on any run. Its stars are for how far it went (`stars`: jobs), and its
// best is the most jobs in one shift.
export const LONG = { id: 'long', name: 'THE LONG SHIFT', short: '∞ LONG', title: 'Until you drop', glyph: '∞', endless: true,
  blurb: 'Jobs keep coming. Every clock a little shorter than the last. Three late drops and it is over.',
  target: 99, deadline: 1.1, ramp: 0.94, shiftMin: 180, cargo: null, encounters: 3, moods: null,
  rush: null, weather: null, cityDay: true, rival: true, sealed: false, reach: 16, race: { pace: 1 },
  perks: true, forks: [2, 5, 8, 11, 14, 17], strikes: 3, stars: [5, 11, 17], par: 0,
  tones: { fun: 2, risky: 2, scary: 1 }, skies: ['clear', 'clear', 'snow', 'rain'], cards: 24, opens: 'easy' };
// HARD LIFE (v4.3; owner: "a 'hard life' run … low pay, scootering in rain or slush"). Beside the ladder, as
// the long shift is: open once MEDIUM is done. The rules are hardlife.js's; these are its numbers.
// Its stars: ★ every job delivered · ★★ above zero when the rent is paid · ★★★ at par.
export const HARDLIFE = { id: 'hardlife', name: 'HARD LIFE', short: 'HARD LIFE', title: 'A moped, and weather', glyph: '❄', moped: true,
  blurb: 'A hired moped, small pay, slush. You start below zero. Put on another layer.',
  target: 6, deadline: 1.05, shiftMin: 150, cargo: ['hot food', 'fresh food', 'market goods', 'hot food', 'express'], encounters: 0, moods: null,
  rush: 'off', weather: null, cityDay: false, days: false, modules: 0, rival: false, sealed: false, reach: 20, par: 12,
  rent: 34, pay: { base: 2, perMin: 0.35 }, express: { fee: 1.4, clock: 0.7 },
  perks: true, forks: [2, 4], strikes: 3, tones: { hard: 1 }, skies: ['snow', 'snow', 'rain'], cards: 6, opens: 'medium' };
// THE SIDE TRACKS (v4.0, journey.js `detours`): a run opts in with withDetours(),
// so the ladder, the daily, the missions and a saved run are untouched until it
// does. A rung differs by how many errands come (`n`), how many of them fit the
// clock (`fit`, else a gamble) and how good they look (`pay`), never by a harsher
// clock: with side tracks every rung has the same one (`deadline`), with room for
// a short one, and a shift long enough that only the strikes can end it.
// Express is double or nothing on it: its clock (0.55 of that one) is just
// about the best route, and its button says both numbers before you press it.
const SIDE = { deadline: 1.2, shiftMin: 120, express: { fee: 2, clock: 0.55 } };
// `par` is set from the player who takes the errands that fit: about half of that
// player's clean shifts reach it (164 / 183 / 205 is the middle one).
export const DETOUR_RUNS = {
  medium: { ...SIDE, par: 160, detours: { n: 3, fit: 0.95, pay: 1 } },
  hard: { ...SIDE, par: 185, detours: { n: 3, fit: 0.6, pay: 1.15 } },
  evening: { ...SIDE, par: 195, detours: { n: 3, fit: 0.6, pay: 1.2 } },
  night: { ...SIDE, par: 205, detours: { n: 3, fit: 0.5, pay: 1.3 } },
};
export const withDetours = run => (DETOUR_RUNS[run?.id] ? { ...run, ...DETOUR_RUNS[run.id] } : run);
// THE DAY'S FOUR RUNS CARRY A BAG (v5.0, bag.js and journey.js `kit`): opted into with withKit(), as the side
// tracks are, so the daily, the week, the missions and NIGHT are what they were. `last` is which last jobs a run
// has; the hour it starts at is the run's name.
export const KIT_RUNS = {
  easy: { kit: { last: ['piano', 'swan'] }, startHour: 7, cargo: ['documents', 'parts', 'fragile'], par: 225 },
  medium: { kit: { last: ['piano', 'swan', 'race'], press: 0.07 }, startHour: 11, par: 310, detours: { n: 2, fit: 0.95, pay: 1 } },
  hard: { kit: { last: ['race', 'mayor', 'across', 'piano'], press: 0.1 }, startHour: 15, par: 335, detours: { n: 2, fit: 0.6, pay: 1.15 } },
  evening: { kit: { last: ['swan', 'mayor', 'race', 'across'], press: 0.1 }, startHour: 19, par: 360, detours: { n: 2, fit: 0.6, pay: 1.2 } },
  // (v6.17) the long shift has no last box: it ends on strikes or at ten o'clock, and its kiosk comes round again
  long: { kit: { last: [], every: 3, coffee: 40 }, detours: { n: 5, fit: 0.8, pay: 1.1 } },
  night: { kit: { last: ['race', 'across', 'swan'], press: 0.09 }, startHour: 23, par: 390, detours: { n: 2, fit: 0.5, pay: 1.3 } },
};
// (v6.0) NIGHT carries one too, and every box on all five is the same four steps (journey.js `trips`)
export const withKit = run => (KIT_RUNS[run?.id] ? { ...run, ...KIT_RUNS[run.id], trips: true } : run);
export const withTrips = run => (run?.moped ? run : { ...run, trips: true });   // every other shift: the same four steps without a bag
// THE DAILY (v6.18): DAY's boxes, with a bag, and every thing there is on offer, so it is the same shift on every phone.
export const daily = extra => ({ ...withTrips(withKit(withDetours(RUNS[1]))), kit: { ...KIT_RUNS.medium.kit, open: Bag.openIds(99) }, ...extra, id: 'daily' });
// THE WEEK (v6.19): one bag from Monday to Friday, and every day a little less time; Friday's last box is one of the hard ones.
export const WEEK_CLOCK = [1, 0.95, 0.9, 0.84, 0.78];
export const weekday = (day, extra) => { const run = withTrips(withKit(withDetours(RUNS[1]))), d = Math.max(0, Math.min(4, day));
  return { ...run, deadline: +(run.deadline * WEEK_CLOCK[d]).toFixed(3), kit: { ...run.kit, ...(d === 4 ? { last: ['mayor', 'across', 'race'] } : {}) }, ...extra, id: 'week' }; };
export const BY_ID = Object.fromEntries([...RUNS, LONG, HARDLIFE].map(r => [r.id, r]));
export const ORDER = RUNS.map(r => r.id);
// the runs beside the ladder, in the order the title lists them
// HARD LIFE is parked (owner, 2026-12-25: the main modes first). It plays at ?run=hardlife and nothing in the
// game leads there; it comes back by joining this list.
export const BESIDE = [LONG];
const SAVED = [...ORDER, ...BESIDE.map(r => r.id)];

// ── the save ───────────────────────────────────────────────────────────────
// { easy: { done, stars, best, plays }, ... } — kept on this device. A save in
// the wrong shape reads as a new player, never as a crash or a free unlock.
const KEY = 'tokoMoveRuns';
const store = () => { try { return globalThis.localStorage; } catch { return null; } };
const clean = r => (r && typeof r === 'object') ? { done: r.done === true, stars: Math.max(0, Math.min(3, r.stars | 0)), best: Math.max(0, Number(r.best) || 0), plays: Math.max(0, r.plays | 0), ...(r.rating >= 1 && r.rating <= 5 ? { rating: Number(r.rating) } : {}), ...(r.open === true ? { open: true } : {}) } : { done: false, stars: 0, best: 0, plays: 0 };
export function loadRuns(s = store()) {
  let raw = {}; try { raw = JSON.parse(s?.getItem(KEY) || '{}'); } catch { raw = {}; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = {};
  const all = Object.fromEntries(SAVED.map(id => [id, clean(raw[id])]));
  // (v5.0) EVENING came in between: whoever had NIGHT open before it keeps it open
  if (!raw.evening && (all.hard.done || all.night.plays > 0 || all.night.done)) all.night.open = true;
  return all;
}
function saveRuns(all, s = store()) { try { s?.setItem(KEY, JSON.stringify(all)); } catch {} }

// ── the memory (v3.4, ACT1.md §10): what the city remembers across runs —
// Dispatch's arc, the 1987 ticket. Its own key and an allow-list of counters,
// so a save in the wrong shape is a city that has forgotten you, never a crash.
const MKEY = 'tokoMoveMemory', MEM = ['dispatch', 'ticket', 'sentOther'];
export function loadMemory(s = store()) {
  let raw = {}; try { raw = JSON.parse(s?.getItem(MKEY) || '{}'); } catch { raw = {}; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = {};
  const m = Object.fromEntries(MEM.map(k => [k, Math.max(0, Math.min(9, Number(raw[k]) | 0))]));
  // who you have met on a side track (v4.0): { errand: times }, there once there is one
  if (raw.met && typeof raw.met === 'object' && !Array.isArray(raw.met)) m.met = Object.fromEntries(Object.entries(raw.met).filter(([k, n]) => /^d-[a-z]+$/.test(k) && n > 0).map(([k, n]) => [k, Math.min(99, n | 0)]));
  // (v4.4) NIGHT's secrets: { id: how far }, there once there is one
  if (raw.secrets && typeof raw.secrets === 'object' && !Array.isArray(raw.secrets)) { const k = Object.entries(raw.secrets).filter(([k, n]) => ALL_IDS.includes(k) && (n | 0) > 0).map(([k, n]) => [k, Math.min(farthest(k), n | 0)]); if (k.length) m.secrets = Object.fromEntries(k); }
  // (v6.0) whose story you have heard, and how far: { person: parts }
  if (raw.doors && typeof raw.doors === 'object' && !Array.isArray(raw.doors)) { const k = Object.entries(raw.doors).filter(([k, n]) => (DOORS[k] || NIGHT_KEYS.includes(k)) && (n | 0) > 0).map(([k, n]) => [k, Math.min(PARTS, n | 0)]); if (k.length) m.doors = Object.fromEntries(k); }
  if (Array.isArray(raw.cold)) m.cold = raw.cold.filter(k => /^d-[a-z]+$/.test(k)).slice(0, 40);   // who you last turned back on
  return m;
}
// what a run kept, merged in; a counter only ever moves forward
export function remember(keep, s = store()) {
  const m = loadMemory(s); for (const k of MEM) if (keep?.[k] != null) m[k] = Math.max(m[k], Number(keep[k]) | 0);
  if (keep?.met) { m.met = { ...(m.met || {}) }; for (const [k, n] of Object.entries(keep.met)) m.met[k] = Math.max(m.met[k] || 0, n | 0); }
  if (keep?.secrets) { m.secrets = { ...(m.secrets || {}) }; for (const [k, n] of Object.entries(keep.secrets)) m.secrets[k] = Math.max(m.secrets[k] || 0, n | 0); }
  if (keep?.doors) { m.doors = { ...(m.doors || {}) }; for (const [k, n] of Object.entries(keep.doors)) m.doors[k] = Math.max(m.doors[k] || 0, n | 0); }
  if (Array.isArray(keep?.cold)) m.cold = [...keep.cold];   // the last time is the one they remember
  try { s?.setItem(MKEY, JSON.stringify(m)); } catch {}
  return m;
}
// the memory a run starts with: what is kept, and how many runs came before
export function memoryFor(s = store()) { const all = loadRuns(s); return { ...loadMemory(s), runs: ORDER.reduce((n, id) => n + all[id].plays, 0) }; }

// Which runs are open: Easy always, each other once the one before is done.
export function unlocked(id, all = loadRuns()) {
  if (BY_ID[id]?.opens) return all[BY_ID[id].opens]?.done === true;
  const i = ORDER.indexOf(id); if (i < 0) return false; if (i === 0) return true;
  return all[ORDER[i - 1]]?.done === true || all[id]?.open === true;
}
// The daily and the week: once NIGHT is cleared.
export function extrasOpen(all = loadRuns()) { return all.night?.done === true; }
// The run the title card offers first: the lowest open run not yet done, or
// the last one once every run is.
export function nextRun(all = loadRuns()) { return ORDER.find(id => unlocked(id, all) && !all[id].done) || ORDER[ORDER.length - 1]; }

// Stars for a finished attempt. Never a gate.
export function starsFor(run, { delivered, target, late, score, failed = false }) {
  if (run?.endless) return run.stars.filter(n => delivered >= n).length;   // how far it went, struck out or not
  if (!(delivered >= target) || failed) return 0;   // struck out (v3.16) is not done
  if (run?.rent) return score >= run.par ? 3 : score >= 0 ? 2 : 1;   // HARD LIFE asks about the money only
  if (late > 0) return 1;
  return score >= (run?.par ?? Infinity) ? 3 : 2;
}

// Record a finished attempt; returns what changed, for the end card.
export function record(id, result, s = store()) {
  let run = BY_ID[id]; if (!run) return null; if (result.par != null) run = { ...run, par: result.par };   // (v6.21) the third star at the money the goal asked for
  const all = loadRuns(s), was = all[id], stars = starsFor(run, result), done = stars > 0;
  const openedBefore = SAVED.filter(x => unlocked(x, all)), extrasBefore = extrasOpen(all);
  // the long shift's best is jobs, not euros
  const best = run.endless ? Math.max(was.best, result.delivered | 0) : Math.max(was.best, done ? result.score : 0);
  all[id] = { done: was.done || done, stars: Math.max(was.stars, stars), best, plays: was.plays + 1 };
  // (v4.2) the app's rating is the other half of the score (DESIGN.md): the best one of a finished run is kept
  const rating = Math.max(was.rating || 0, done && result.rating >= 1 ? Math.min(5, result.rating) : 0); if (rating) all[id].rating = Math.round(rating * 10) / 10;
  saveRuns(all, s);
  const opened = SAVED.filter(x => unlocked(x, all) && !openedBefore.includes(x));
  const newBest = run.endless ? (result.delivered | 0) > was.best : done && result.score > was.best;
  return { stars, done, first: done && !was.done, newBest, opened, extrasOpened: !extrasBefore && extrasOpen(all), all, starsWas: was.stars };
}

// Which run this visit is. `?run=` names one, if it is open; with no run and
// no other mode named, the address IS the ladder and plays the next run. A run
// that is not open yet falls back to the next one rather than being played
// past the lock by a typed link.
export function resolveRun(params, { live = false, week = false, other = false } = {}, all = loadRuns()) {
  if (live || week) return null;
  const want = params?.get?.('run');
  if (want && BY_ID[want]) return unlocked(want, all) ? BY_ID[want] : BY_ID[nextRun(all)];
  if (other) return null;   // a pinned ?shift=, ?daily, ?shift=random: the classic rules
  return BY_ID[nextRun(all)];
}

// A link to a run: keeps a pinned shift (testers, the bot) and nothing else.
export function runHref(id, search = '') {
  const q = new URLSearchParams(search), out = new URLSearchParams();
  if (q.get('shift')) out.set('shift', q.get('shift'));
  for (const k of ['lang', 'q']) if (q.get(k)) out.set(k, q.get(k));
  if (q.has('classic')) out.set('classic', '');   // v3.0: the real-time ladder stays the real-time ladder
  out.set('run', id);
  return `./?${out}`;
}
