// Toko Move v3 — THE JOURNEY (owner, 2026-11-02: "more of the new design,
// less of the old map with visible trams on a realistic schedule … less actual
// schedule, more curated narrative roguelike with fun choices and minimalistic
// visuals"). Signed off as: turn-based card hops, the illustrated scenes as the
// main view with the board between moments, and a slim job strip.
//
// A run is a shift of jobs and a clock. Every step is ONE card (the art bible's
// grammar: a Toko face, one line, two buttons priced in seconds):
//   · THE APP   "Documents for Kamppi." — take it, or skip it (v4.2, app.js; the
//               state is still called `dispatch`)
//   · THE STOP  where to go from here: "4 to Lasipalatsi · +360 s" or
//               "Walk to Kamppi · +540 s". The price is THIS hop's, so the
//               choice is where it leaves you, read off the board — the
//               cheaper hop is not always the better one
//   · A STORY   Act 1's deck (cards.js): Helsinki, funny, and since v3.1
//               RISKY — a button can carry stakes, the odds as a word
//   · A HALT    on HARD, a family stops; route round it or wait it out
// The clock moves only by the prices you pick, so nothing happens while you
// think. The network is REAL — 23 named places, the 33 line variants HSL runs
// between them, the walks between neighbours — and the times are PLAUSIBLE
// (distance on the line at a tram's or a metro's pace, a wait drawn from the
// line's headway), never a timetable: "occasionally you should feel like the
// trams have some realism".
//
// Since v3.1 (ACT1.md, signed off 2026-11-03) a job pays a FEE in euros, and
// what happens to it multiplies it; the shift has a WEATHER (snow is slow
// walking and full trams, rain is wet paper); a buyer can take the parcel off
// your hands for big money and the job with it; every parcel has CONTENTS,
// named by a buyer, by the rain, or by the drop.
//
// Pure: no DOM, no clock, deterministic from a seed (one integer of rng state),
// which is what lets test/journey.mjs play hundreds of runs in bare node.
import { CARDS, CONTENTS, TRAMS, ODDS, SLIPS, SOAKS, CALLBACKS, ARCS, SEALED_CARD } from './cards.js?v=10';
import { LATE_CONTENTS } from './late.js?v=2';
import { tonight, lookCard, truthCard, knownOf, ORGANS, REVEALED } from './secrets.js?v=5';
import { hotFor, kindOf, policeCard, policeDue } from './goods.js?v=2';
import { mobFor, aim, walked, waits, whoNow, lose } from './zombies.js?v=4';
import * as Bag from './bag.js?v=2';
import * as Box from './boxes.js?v=3';
import { ASKS, NIGHT_DOORS, nightKey } from './before.js?v=1';
import { SHARE, boxCards, friendCard } from './onway.js?v=1';
import { skyFor, skyComes } from './sky.js?v=1';
import { DETOURS, FOUND } from './detours.js?v=2';
import { regularAt, standingOf, tipFor, MAX_STANDING } from './regulars.js?v=4';
import { haltFamily, haltMinutes } from './mutators.js?v=2';
import { payFor } from './parcels.js?v=1';
import { makeCard } from './modules.js?v=8';
import { DAYS, dayFor, dayLine, AREAS, areaFor, pullOf, perksFor } from './days.js?v=3';
import { lineFamily } from './board.js?v=8';
import { starsOf } from './app.js?v=12';
import { CARGO } from './deliveries.js?v=28';
import { HARD_CARDS, LAYER_IDS, COLD, INDOORS, roadSeconds, waysOf } from './hardlife.js?v=1';
import { MISSION_CARDS, MISSION_CALLBACKS, PERKS, STRIKES, perkPool } from './missions.js?v=10';

export const SHIFT_SECONDS = 75 * 60;            // 07:00–08:15, or 23:00–00:15
// a run may name its own length (the long shift, v3.26: three hours)
export const shiftSecondsOf = s => (s?.run?.shiftMin ? s.run.shiftMin * 60 : SHIFT_SECONDS) + (s?.longer || 0);
export const SPEED_KMH = { tram: 14, metro: 34, walk: 4.8 };
export const HEADWAY_MIN = { tram: 7.5, metro: 4 };
export const ROUTE_FACTOR = 1.25;                // track is longer than the crow flies
export const DWELL_S = 20;                       // a stop, door to door
export const WALK_KM = 1.3;                      // the furthest walk a card offers
export const GRACE = 1.35;                       // a deadline is the best route × this × the run's own
export const REROLL_S = 60;                      // "Skip it"
export const STUCK_S = 300;                      // "Wait for the next one"
// The weather a shift is dealt (runs.js `skies`): walks and the wait for a tram.
export const WEATHER = { clear: { walk: 1, wait: 1 }, rain: { walk: 1.1, wait: 1 }, snow: { walk: 1.4, wait: 1.3 }, fog: { walk: 1.2, wait: 1 } };
// The fee (ACT1.md §2): €8 plus about €1.10 a minute of the best route, times
// the parcel's size pay; a streak adds a quarter a job up to ×2; late halves it.
export function feeOf(job) { return Math.round((8 + (job.best / 60) * 1.1) * payFor(job.cargo)); }
// what a run pays for a job: HARD LIFE names its own small wage (`pay`), every other run the fee above
const wageOf = (s, o) => (s.run.pay ? Math.round(s.run.pay.base + (o.best / 60) * s.run.pay.perMin) : feeOf(o));
// money never goes below nothing, but on a run that starts below it (`rent`)
const owed = (s, v) => (s.run.rent ? v : Math.max(0, v));
const PAPER = new Set(['documents', 'express']);
export const SALE_TRUST = 0.85;

// ── the network ───────────────────────────────────────────────────────────
const RAD = Math.PI / 180;
export function km(a, b) { const dLat = (b.lat - a.lat) * RAD, dLon = (b.lon - a.lon) * RAD, la = a.lat * RAD, lb = b.lat * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(dLon / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); }

export function network(city) {
  const nodes = new Map(city.nodes.map(n => [n.id, { id: n.id, name: n.name, lat: n.lat, lon: n.lon, tags: n.tags || [] }]));
  const lines = city.lines.filter(l => l.nodes?.length >= 2 && l.nodes.every(id => nodes.has(id)))
    .map(l => ({ id: l.id, label: l.label, mode: l.mode === 'metro' ? 'metro' : 'tram', family: lineFamily(l.label), nodes: l.nodes, sourceId: l.sourceId }));
  const at = new Map([...nodes.keys()].map(id => [id, []]));
  for (const l of lines) for (const id of new Set(l.nodes)) at.get(id).push(l);
  const walks = [];
  const ids = [...nodes.keys()];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const d = km(nodes.get(ids[i]), nodes.get(ids[j])); if (d <= WALK_KM) walks.push({ a: ids[i], b: ids[j], km: d });
  }
  return { nodes, lines, at, walks, name: id => nodes.get(id)?.name || id };
}

export function rideSeconds(net, line, i, j) {
  const step = i < j ? 1 : -1; let s = 0;
  for (let k = i; k !== j; k += step) s += km(net.nodes.get(line.nodes[k]), net.nodes.get(line.nodes[k + step])) * ROUTE_FACTOR / SPEED_KMH[line.mode] * 3600 + DWELL_S;
  return s;
}
export const walkSeconds = (d, run) => d / (SPEED_KMH.walk / (run?.walkFactor || 1)) * 3600;
const headwayS = (line, run) => HEADWAY_MIN[line.mode] * (run?.headway || 1) * 60;

// THE WAIT FOR A LINE, written once (v3.31): a minute at least, up to its
// headway, and now and then (HARD's rush, snow) the first one comes full and
// the next is a whole headway more. A card draws from these numbers and a clock
// is set from what they come to on average, so the two cannot drift.
export function waitOf(line, run = {}, weather = 'clear') {
  const h = headwayS(line, run);
  return { min: 60, spread: Math.max(60, h - 60), next: h, full: (run.rush === 'max' ? 0.25 : 0) + (weather === 'snow' ? 0.15 : 0) };
}
export const expectedWait = (line, run, weather) => { const w = waitOf(line, run, weather); return w.min + w.spread / 2 + w.full * w.next; };
// What a parcel may ride, and whether it may be walked (deliveries.js CARGO).
export const mayRide = (cargo, line) => { const m = CARGO[cargo]?.modes; return !m || m.includes(line.mode); };
export const mayWalk = cargo => !CARGO[cargo]?.heavy;

// The best door-to-door time between every pair, at the waits a card draws on
// average, for a parcel of that kind (`cargo`: a fragile one is not timed on
// the metro) and without a line that is held (`without`): what a route is ranked
// by and a deadline is set from. Infinity where the parcel cannot go. 23 places,
// so every pair through every other (Floyd–Warshall) is quick enough to do when
// asked; the rides themselves never change, and are measured once a network.
const RIDES = new WeakMap();
function ridesOf(net) {
  if (!RIDES.has(net)) { const at = new Map([...net.nodes.keys()].map((id, i) => [id, i]));
    RIDES.set(net, { at, lines: net.lines.map(line => ({ line, legs: line.nodes.flatMap((a, i) => line.nodes.map((b, j) => [at.get(a), at.get(b), a === b ? 0 : rideSeconds(net, line, i, j)])).filter(([a, b]) => a !== b) })) }); }
  return RIDES.get(net);
}
export function bestTable(net, run = {}, { cargo = null, weather = 'clear', without = null } = {}) {
  const { at, lines } = ridesOf(net), n = at.size, d = new Float64Array(n * n).fill(Infinity);
  const edge = (a, b, s) => { if (s < d[a * n + b]) d[a * n + b] = s; };
  for (let i = 0; i < n; i++) edge(i, i, 0);
  for (const { line, legs } of lines) { if (!mayRide(cargo, line) || (without && line.family === without)) continue;
    const wait = expectedWait(line, run, weather); for (const [a, b, s] of legs) edge(a, b, wait + s); }
  if (mayWalk(cargo)) for (const w of net.walks) { const s = walkSeconds(w.km, run), a = at.get(w.a), b = at.get(w.b); edge(a, b, s); edge(b, a, s); }
  for (let k = 0; k < n; k++) for (let a = 0; a < n; a++) { const to = d[a * n + k]; if (to !== Infinity) for (let b = 0; b < n; b++) edge(a, b, to + d[k * n + b]); }
  const ids = [...at.keys()]; return Object.fromEntries(ids.map((a, i) => [a, Object.fromEntries(ids.map((b, j) => [b, d[i * n + j]]))]));
}
// The run's tables, made when first asked for and kept beside the run, out of
// its JSON: one for each rule a parcel can have, on the city as it was dealt
// (the clock's) or as the perks have made it (`now`: the route's), and with a
// held line left out.
function tableOf(net, s, cargo, { now = false, without = null } = {}) {
  if (!s.tables) Object.defineProperty(s, 'tables', { value: new Map(), enumerable: false });
  const run = now ? s.run : { ...s.run, ...s.dealt };
  if (s.run.moped) { const key = `moped|${run.walkFactor}`; if (!s.tables.has(key)) s.tables.set(key, mopedTable(net, run, s.weather)); return s.tables.get(key); }
  const key = [mayRide(cargo, { mode: 'metro' }), mayWalk(cargo), run.walkFactor, run.headway, without].join('|');
  if (!s.tables.has(key)) s.tables.set(key, bestTable(net, run, { cargo, weather: s.weather, without }));
  return s.tables.get(key);
}

// HARD LIFE rides door to door on the moped: the table is the main road's (hardlife.js)
function mopedTable(net, run, weather) { const ns = [...net.nodes.values()]; return Object.fromEntries(ns.map(a => [a.id, Object.fromEntries(ns.map(b => [b.id, a === b ? 0 : roadSeconds(km(a, b), run, weather)]))])); }

// ── the run ───────────────────────────────────────────────────────────────
// mulberry32 with its state in the run, so a run is one serialisable value
const rand = s => { s.rng = (s.rng + 0x6D2B79F5) >>> 0; let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const round10 = s => Math.max(0, Math.round(s / 10) * 10);
const pickOf = (s, list) => list[Math.floor(rand(s) * list.length)];

// what a parcel of a kind may hold: the night has its own (v4.3, late.js), one draw either way
// (v4.4) and once the courier knows what the cold box is for, some of it is that (secrets.js)
const MORE = { equipment: 'hot food', fragile: 'fresh food', parts: 'market goods' };   // (v6.0) no food after eleven either: what was hidden in it is hidden in the other boxes
const all = (table, cargo) => [...(table[cargo] || []), ...(table[MORE[cargo]] || [])];
const lateIn = cargo => [...(LATE_CONTENTS[cargo] || []), ...(cargo === 'parts' ? LATE_CONTENTS['market goods'] : [])];
const inside = (s, cargo) => (s.run.skin === 'night' && LATE_CONTENTS[cargo] && [...lateIn(cargo), ...((s.secrets?.order | 0) >= REVEALED ? all(ORGANS, cargo) : []), ...hotFor(s.secrets, cargo), ...(MORE[cargo] ? hotFor(s.secrets, MORE[cargo]) : [])].map(x => x[0])) || CONTENTS[cargo] || ['something'];
// The deck a run deals (ACT1.md §5): one card a job, from the run's own tones,
// places and weather — a card that needs a weather the shift has not got is
// not in it, and one that has it is twice as likely; one buyer a shift.
// (v3.19) a card aboard is played in the car, the view the owner wants more of: half again as likely
export const ABOARD = 1.5;
export function dealDeck(s, run, weather) {
  const tones = run.tones || { fun: 1 }, places = run.places || null;
  const weight = c => (c.weather && !c.weather.includes(weather)) || (places && !places.includes(c.where) && c.where !== 'any') ? 0
    : Math.max(...c.tone.map(t => tones[t] || 0)) * (c.weather ? 2 : 1) * (c.where === 'aboard' ? ABOARD : 1);
  const out = [];
  for (let i = 0; i < (run.cards ?? 3); i++) {
    const pool = (run.moped ? HARD_CARDS : CARDS).filter(c => !out.some(d => d.card.id === c.id) && !(c.sale && out.some(d => d.card.sale)) && weight(c) > 0);
    if (!pool.length) break;
    const total = pool.reduce((a, c) => a + weight(c), 0); let r = rand(s) * total, pick = pool[pool.length - 1];
    for (const c of pool) { r -= weight(c); if (r < 0) { pick = c; break; } }
    out.push({ card: pick, job: i });
  }
  // (v3.22) about half the slots are made from modules instead (modules.js):
  // the written card is still drawn, so the run's rng and the rest of its deck
  // are exactly what they were, and the slot is then given to a made one by a
  // hash of the seed — the same seed deals the same cards
  const share = run.modules ?? MODULE_SHARE;
  if (share > 0) { const ctx = { places, weather, night: run.skin === 'night', tones, boost: DAYS[s.day]?.boost }, wants = [];
    for (const d of out) if (hashOf(`mix:${s.seed}:${d.job}`) % 100 < share * 100) {
      const m = makeCard(`${s.seed}:${d.job}`, ctx, wants); if (m) { d.card = m; wants.push(m.module.want); } }
    // (v3.26) a run with more jobs than written cards to fit (the long shift)
    // fills the rest from modules; no run before it ever runs out
    for (let i = out.length; i < (run.cards ?? 3); i++) { const m = makeCard(`${s.seed}:${i}`, ctx, wants.length >= 20 ? [] : wants); if (!m) break; out.push({ card: m, job: i }); wants.push(m.module.want); } }
  return out;
}
// the share of a deck made from modules (owner: "100x content so it never feels stale")
export const MODULE_SHARE = 0.5;

// A mission's cards (missions.js) are the journey's own, by id: the deck's,
// a callback, or one made for a mission (the wallet)
const CARD_BY_ID = id => CARDS.find(c => c.id === id) || Object.values(CALLBACKS).find(c => c.id === id) || MISSION_CARDS[id] || (id === SEALED_CARD.id ? SEALED_CARD : null);
const cardsOf = (st, s) => (st.cards || []).map(CARD_BY_ID).filter(c => c && (!c.weather || c.weather.includes(s.weather)));
const callbackOf = flag => CALLBACKS[flag] || MISSION_CALLBACKS[flag] || null;

// The arc step a run deals (ACT1.md §10): none on a first run, at most one,
// and only the one the memory says is next. No rng: a run without a memory
// deals exactly the deck it always did.
export function arcStep(memory = {}, run = {}) {
  if (!((memory.runs | 0) >= 1) || run.moped) return null;
  return ['ticket', 'dispatch'].map(arc => ARCS.find(a => a.arc === arc && (memory[arc] | 0) === a.at && (!a.runs || a.runs.includes(run.id)))).find(Boolean) || null;
}
const hashOf = x => { let h = 2166136261; for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// A card takes a job's card slot: the one already dealt for it, or a new one.
function slot(s, card, job) {
  const d = s.deck.find(x => x.job === job && !s.used.has(x.card.id));
  if (d) d.card = card; else s.deck.push({ card, job });
}

export function newRun(net, run = {}, seed = 1, { start = 'lasipalatsi', memory = null, standing = null } = {}) {
  const s = { v: 5, seed, rng: seed >>> 0, run, clock: 0, at: net.nodes.has(start) ? start : [...net.nodes.keys()][0],
    target: run.target || 3, done: 0, late: 0, sold: 0, trust: 1, score: 0, streak: 0, bestStreak: 0, job: null, offer: null, weather: 'clear',
    phase: 'dispatch', deck: [], used: new Set(), halt: null, haltSeen: false, log: [], hop: null, pending: null, results: [], seen: [], reviews: [], skips: 0,   // reviews, skips: the app's (app.js); nothing here reads them back
    memory: { ...(memory || {}) }, flags: new Set(), keep: {}, standing: { ...(standing || {}) }, sealedJob: -1, rivalJob: -1, yielded: false };
  // a mission (missions.js): where it starts, its perks and strikes
  if (run.mission) { s.at = net.nodes.has(run.mission.start) ? run.mission.start : s.at; s.picks = []; }
  // the roguelike levers (v3.14 for missions; v3.16 for every run that asks —
  // owner: "yes to all runs, modifiers, perks"): a perk drafted between jobs,
  // strikes (late drops that end it), forks (two jobs on one card)
  s.perks = []; s.strikes = 0; s.mods = { deadline: 1, luck: 0, tip: 0, dry: false }; s.perkOffer = null;
  // the shift's weather, and the run as the weather makes it: slower walks,
  // fuller trams — the deadlines are set from THIS, so snow is slow, not unfair
  s.weather = run.skies?.length ? pickOf(s, run.skies) : 'clear';
  const W = WEATHER[s.weather] || WEATHER.clear;
  // (v3.23) the kind of day it is (days.js): drawn by a hash of the seed, on its
  // weather and its hour; a mission is its own day
  s.day = run.mission || run.days === false ? 'ordinary' : dayFor(seed, { weather: s.weather, night: run.skin === 'night' });
  const D = DAYS[s.day];
  s.mods.deadline *= D.deadline || 1; s.mods.tip += D.tip || 0; s.mods.luck += D.luck || 0; s.dayFee = D.fee || 1;
  // (v3.24) where the drops lean, and the perks the draft can offer: drawn the same way
  const drawn = !run.mission && run.days !== false;
  s.area = drawn ? areaFor(seed) : null;
  s.perksToday = drawn && run.perks ? perksFor(seed, run.perkPool || perkPool(0), Object.keys(PERKS).filter(p => !PERKS[p].detour && !PERKS[p].layer)).drawn : [];
  s.run = { ...run, walkFactor: (run.walkFactor || 1) * W.walk * (D.walk || 1), headway: (run.headway || 1) * W.wait * (D.wait || 1) };
  // the clocks are set from the city as dealt, so a perk that quickens it buys time
  s.dealt = { walkFactor: s.run.walkFactor, headway: s.run.headway };
  Object.defineProperty(s, 'best', { value: tableOf(net, s, null), enumerable: false });   // any parcel's: a parcel's own is tableOf
  s.deck = dealDeck(s, run, s.weather);
  // a mission deals its own: one event a step, drawn from the step's few — and
  // the drop each step sends you to, drawn now, so a seed IS a version of it
  // (a FORK — two errands to choose between — draws its drops when it is reached,
  // and its event when one is chosen)
  if (run.mission) run.mission.steps.forEach((st, i) => { if (st.fork) { s.picks.push(null); return; }
    const ok = cardsOf(st, s); if (ok.length) slot(s, pickOf(s, ok), i); s.picks.push(pickOf(s, st.to)); });
  const step = run.mission ? null : arcStep(s.memory, run); if (step) slot(s, step, step.job);
  // the run-modifiers (ACT1.md §11), placed by a hash of the seed — no rng, so
  // the deck is the one it always was: the sealed parcel from a fourth run (the
  // second job, or the third when an arc step holds the second's card slot;
  // never on EASY), the race (`race`, MEDIUM and HARD) on another middle job
  if (run.sealed !== false && (s.memory.runs | 0) >= 3) { s.sealedJob = s.deck.some(d => d.job === 1 && d.card.arc) ? 2 : 1; slot(s, SEALED_CARD, s.sealedJob); }
  if (run.race) { const js = [1, 2].filter(j => j !== s.sealedJob); s.rivalJob = js[hashOf(`rival:${seed}`) % js.length]; }
  // HARD's halted family (runs.js halt): seeded, a tram, from its minute
  if (run.halt) { const fams = [...new Set(net.lines.filter(l => l.mode === 'tram').map(l => l.family))];
    const fam = haltFamily(seed, fams); if (fam) s.halt = { family: fam, from: run.halt.atMin * 60, until: run.halt.atMin * 60 + haltMinutes(seed, run) * 60, recoverJobs: run.halt.recoverJobs, startDone: null, lifted: false };
    if (fam && marchFamilies(net).includes(fam)) s.halt.cause = 'march'; }   // a central line held: it is the march
  // THE MARCH (v3.16, `march`): on every n-th shift a march on Mannerheimintie
  // holds one of the lines that run along it, from its minute
  else if (run.march && hashOf(`march:${seed}`) % (run.march.every || 1) === 0) { const fams = marchFamilies(net);
    if (fams.length) { const fam = fams[hashOf(`marchline:${seed}`) % fams.length], from = run.march.atMin * 60;
      s.halt = { family: fam, from, until: from + haltMinutes(seed, { halt: run.march }) * 60, recoverJobs: run.march.recoverJobs, startDone: null, lifted: false, cause: 'march' }; } }
  // the side tracks (v4.0): how many errands this shift has left to offer
  if (run.detours) { s.lost = 0; s.detour = null; s.errands = run.detours.n; s.met = { ...(s.memory.met || {}) }; s.cold = [...(s.memory.cold || [])]; }
  // NIGHT'S SECRETS (v4.4, secrets.js): the next step of the long one on the third job, beside whatever that job
  // was dealt; something to look into on the second (or the first, when the second's card is spoken for). They go to
  // the front of the deck, so a job's own card waits for them
  const night = tonight(s.memory, run, seed); s.secrets = { ...(s.memory.secrets || {}) };
  if (night) { const free = [1, 0].find(j => s.deck.some(d => d.job === j && !d.card.arc && !d.card.sealed)), look = night.goods || (night.small && lookCard(night.small));   // (v4.7) or a parcel that gives itself away
    if (look) { if (free != null) s.deck = s.deck.filter(d => !(d.job === free && !d.card.arc && !d.card.sealed)); s.deck.unshift({ card: look, job: free ?? 1 }); }
    if (night.order) s.deck.unshift({ card: night.order, job: 2 });
    if (run.detours && policeDue(s.secrets, hashOf(`police:${seed}`))) s.deck.push({ card: policeCard(true), job: 1 }); }   // (v5.1) the police: the first parcel from the second on that is not clean, or else the last one
  s.mob = mobFor(net, s);   // (v4.5, zombies.js) once the box has been opened, they are out
  // HARD LIFE: the cold, and the moped's rent, owed before the first job
  if (run.moped) { s.chill = 0; s.coldMax = COLD.max; s.score = -(run.rent || 0); s.run.perkPool = LAYER_IDS; }
  // THE BAG (v5.0, bag.js): on a run with `kit`, a thing is packed before the first job, and the last job is known from the start
  if (run.kit) { s.bag = []; s.bagEur = {}; s.walks = 0; s.bagOpen = [...(run.kit.open || Bag.openIds(s.memory.bag))]; s.run.forks = null; s.run.perks = false;
    const last = run.kit.last || Object.keys(Bag.BOSSES); s.boss = run.endless ? null : { id: last[hashOf(`last:${seed}`) % last.length], gone: false };
    if (s.rivalJob === s.target - 1) s.rivalJob = -1; if (s.sealedJob === s.target - 1) s.sealedJob = -1;
    for (const id of s.memory.carry || []) take(s, {}, id);   // (v6.19) on the week, what was in the bag last night still is
    // (v6.0) who you know at the doors; a thing to pack once you have finished a shift, and on the very first one straight to the boxes
    s.known = { ...(s.memory.doors || {}) }; s.extra = 0; s.doors = [];
    if (!((s.memory.runs | 0) >= 1 && openBag(s, 'pack'))) boxes(net, s); return s; }
  dispatch(net, s);
  return s;
}

// ── THE BOXES (v6.0, boxes.js; only on a run with `kit`) ──
// `plan` is PICK A BOX, `door` is AT THE DOOR, and `bag` is the two places a thing comes from besides: what you pack
// before you go, and the kiosk.
const dice = s => () => rand(s);
const bagPool = s => [...s.bagOpen, ...openedPerks(s.met || {})];
function openBag(s, why) {
  const kiosk = why === 'kiosk', ids = Bag.offer(s.bag, bagPool(s), dice(s), { why, n: 2, detours: !!s.run.detours, gold: kiosk ? 0.4 : 0.12 });
  if (ids.length < (why === 'pack' ? 3 : 2) && !(kiosk && s.run.endless && s.strikes > 0)) return false;
  s.bagOffer = { why, ids, prices: kiosk ? ids.map(id => (Bag.ITEMS[id].c === 'gold' ? Bag.KIOSK.gold : Bag.KIOSK.thing)) : null }; s.phase = 'bag'; return true;
}
// Three boxes: one near, one further, and a big one a long way off. Three places and three kinds, so it is always a
// choice; the race and the sealed box take the big one's place on their own job. The last job is one box, known from the start.
// Somebody halfway through their story orders again, so it can be finished; and somebody with one stop of their own
// orders a little more than the rest, or nobody would ever meet them.
// (v6.8) after eleven the same twelve tell another story, kept apart from the one they tell by day (before.js)
const storyKey = (s, who) => (who && s.run.skin === 'night' ? nightKey(who) : who), knownAt = (s, who) => s.known[storyKey(s, who)] | 0;
const callOf = (s, stop) => { const who = Box.doorAt(stop), known = knownAt(s, who); return known > 0 && known < Box.PARTS ? 3 : Box.DOORS[who]?.at.length === 1 ? 1.8 : 1; };
// which job it is: one that is neither the race nor the sealed box, and never in somebody's first shift
const edgeJob = s => { const js = Array.from({ length: Math.max(0, Math.min(s.target, 6) - 1) }, (_, j) => j).filter(j => j !== s.rivalJob && j !== s.sealedJob); return (s.memory.runs | 0) && js.length ? js[hashOf(`edge:${s.seed}`) % js.length] : -1; };
function boxes(net, s) {
  if (s.phase === 'end') return;
  if (s.done >= s.target - 1) return lastJob(net, s);
  const from = s.at, keys = kindsOf(s), own = keys.map(c => tableOf(net, s, c)[from]), best = Object.fromEntries([...net.nodes.keys()].map(id => [id, Math.min(...own.map(o => o[id]))]));
  const all = [...net.nodes.keys()].filter(id => id !== from && Number.isFinite(best[id])).sort((a, b) => best[a] - best[b]), shut = s.run.endless ? s.doors.slice(-9) : s.doors, fresh = all.filter(id => !shut.includes(id)), reach = (s.run.reach || 20) * 60;
  const near = s.run.board === 'short' ? fresh.slice(0, Math.max(6, Math.ceil(fresh.length / 2))) : fresh.filter(id => best[id] <= reach), pool = near.length >= 6 ? near : fresh.slice(0, 6), n = Math.floor(pool.length / 3);
  const idx = jobIndex(s), left = [...keys];
  const edge = s.run.trips && s.run.board !== 'short' && idx === edgeJob(s) ? fresh.filter(id => Box.EDGE.stops.includes(id) && best[id] <= Box.EDGE.most) : [];
  s.plan = [['near', pool.slice(0, n)], ['normal', pool.slice(n, pool.length - n)], ['big', edge.length ? edge : pool.slice(-n)]].map(([size, list]) => {
    const to = weighted(s, list, id => pullOf(s.area, id) * callOf(s, id)), p = parcelTo(net, s, to, left.length ? left : keys, rand(s), Math.max(reach, best[to]));
    if (left.includes(p.cargo)) left.splice(left.indexOf(p.cargo), 1);
    const o = { to, cargo: p.cargo, best: p.best, contents: pickOf(s, inside(s, p.cargo)), size, ...(size === 'big' && edge.length ? { edge: true } : {}) }, reg = regularAt(to), base = wageOf(s, o) * s.trust * (s.dayFee || 1); if (reg) o.regular = { id: reg.id, name: reg.name };
    if (size === 'big' && idx === s.rivalJob && !s.yielded) o.rival = { eta: round10(o.best * (s.run.race?.pace || 1.2)) };
    const fams = size === 'big' && idx === s.sealedJob ? [...new Set((net.at.get(to) || []).filter(l => l.mode === 'tram').map(l => l.family))].sort() : [];
    if (fams.length) o.sealed = { family: fams[hashOf(`sealed:${s.seed}`) % fams.length], revealed: false };
    o.fee = Math.round(base * (o.rival || o.sealed ? 1.5 : o.edge ? Box.EDGE.fee : Box.SIZES[size].fee)); return o; });
  s.shop = !s.run.trips && kioskOpen(s); s.offer = null; s.trip = null; s.phase = 'plan';
}
// the kiosk stands in for the box in the middle: once in the middle of the shift, and any time there is a strike to talk off
// (v6.17) on the long shift he comes round every third box, and whenever there is a strike to talk off that you can pay
// for; each coffee costs twice the one before, so what the bag brings in is how much further you get
const coffeeOf = s => (s.run.kit?.coffee ? s.run.kit.coffee * 2 ** (s.coffees || 0) : Bag.KIOSK.coffee);
const kioskAgain = s => !!s.bag && s.done > (s.shopAt || 0) && (s.strikes > 0 && s.score >= coffeeOf(s)
  || s.done >= 2 && s.done % s.run.kit.every === 2 && s.score >= Bag.KIOSK.thing && bagPool(s).filter(id => !s.bag.includes(id)).length >= 3);
const kioskOpen = s => s.run.kit?.every ? kioskAgain(s) : (!s.run.trips || !s.shops && s.done >= 1 || s.strikes > (s.shopStrikes || 0)) && !!s.bag && s.done < s.target - 1 && s.score >= Bag.KIOSK.thing && bagPool(s).filter(id => !s.bag.includes(id)).length >= 3 && (s.done === 2 || (s.done > 0 && s.strikes > 0));
// a box's clock: its size's, unless it is a race or a sealed one, and whatever a story has bought
// (`kit.press`: each box of the shift has that much less time than the one before)
const pressOf = s => 1 - (s.run.kit.press || 0) * jobIndex(s);
const clockFor = (s, o) => Math.max(limitOf(s, o, (o.rival || o.sealed ? 1 : o.edge ? Box.EDGE.clock : Box.SIZES[o.size].clock) * pressOf(s)), o.edge ? Math.round(o.best * Box.EDGE.room) : 0) + s.extra;
function bagCard(s) {
  const { why, ids, prices } = s.bagOffer, thing = (id, k) => ({ label: Bag.ITEMS[id].name[0], price: 0, thing: id, colour: Bag.ITEMS[id].c, ...(prices ? { cost: prices[k] } : {}), ...(Bag.ITEMS[id].c === 'gold' ? { tier: 'very' } : {}), stakes: { sure: [...(prices ? [`−€${prices[k]}`] : []), Bag.lineOf(id, s.bag)] } });
  const own = why === 'kiosk' ? ids.filter((id, k) => prices[k] <= s.score) : ids, opts = why === 'kiosk' ? ids.map(thing).filter(o => own.includes(o.thing)) : ids.map(thing);
  if (why === 'kiosk') { const cup = coffeeOf(s); if (s.strikes > 0 && s.score >= cup) opts.splice(1, opts.length - 1, { label: 'A coffee, and a deep breath', price: 0, coffee: true, cost: cup, stakes: { sure: [`−€${cup}`, 'a strike less'] } });
    opts.push({ label: 'Nothing today', price: 0 }); }
  return { kind: 'bag', why, step: why, mood: why === 'kiosk' ? 'info' : 'opportunity', text: Bag.WORDS[why][0], options: opts };
}
function planCard(net, s) {
  const box = o => { const limit = clockFor(s, o), total = o.sealed ? null : goingTo(net, s, o.to, o.cargo).toGo(s.at), who = o.sealed ? null : Box.doorAt(o.to), kind = Box.BOX[o.cargo], known = who ? knownAt(s, who) : 0;
    const name = o.sealed ? 'A box with no address' : s.run.trips ? `To ${net.name(o.to)}` : `${kind.short[0]} → ${net.name(o.to)}`;
    return { label: o.rival && s.run.trips ? `Race her to ${net.name(o.to)}` : o.rival ? `Race her: ${name.replace(/^./, c => c.toLowerCase())}` : name, price: 0, size: o.size, cargo: o.cargo, way: o.sealed ? null : { total, late: overBy(total, limit), direct: false, limit }, limit,
      clue: Box.CLUES[o.contents]?.[0] || null, rule: kind.rule?.[0] || null, ...(o.edge ? { far: Box.EDGE.tag[0] } : {}), who: known ? { id: who, name: Box.DOORS[who].name, more: known < Box.PARTS } : null, ...(o.size === 'big' ? { tier: 'special' } : {}),
      stakes: o.rival ? { odds: `beat ${clockAt(s, s.clock + o.rival.eta)}`, win: [`€${o.fee} ×1.3`], lose: ['×0.6'] } : { sure: [`€${o.fee}`] } }; };
  const opts = s.plan.map(box); if (s.shop) opts[1] = { label: 'The kiosk first', price: 0, kiosk: true, stakes: { sure: ['buy a thing'] } };
  return { kind: 'plan', step: 'pick', mood: 'info', text: (s.done ? Box.DOOR_WORDS.which : Box.DOOR_WORDS.start)[0], options: opts };
}
// ── AT THE DOOR ── on time, they open it. A near box: a thing, or money. A further one: two things. A big one: two, and gold more often. And always: ask
function openDoor(net, s, { size, stop, contents }) {
  if (s.done >= s.target) { const who = Box.doorAt(stop); s.doorstep = { who, stop, size: 'big', contents, told: knownAt(s, who), ids: [], cash: Box.TIP.big }; s.phase = 'door'; return; }   // the last door: nothing more for the bag, but they still open it
  const who = Box.doorAt(stop), told = knownAt(s, who), n = (size === 'near' ? 1 : 2) + (told >= Box.PARTS ? 1 : 0);
  const ids = Bag.offer(s.bag, bagPool(s), dice(s), { why: 'draft', n, detours: !!s.run.detours, gold: size === 'big' ? 0.45 : size === 'near' ? 0 : 0.12 });
  s.doorstep = { who, stop, size, contents, told, ids, cash: Box.TIP[size] }; s.phase = 'door';
}
function doorCard(s) {
  const d = s.doorstep, D = Box.DOORS[d.who], dark = s.run.skin === 'night' ? NIGHT_DOORS[d.who] : null, W = dark ? { ...Box.DOOR_WORDS, ...ASKS } : Box.DOOR_WORDS, last = d.told === Box.PARTS - 1;
  const opts = d.ids.map(id => ({ label: Bag.ITEMS[id].name[0], price: 0, thing: id, colour: Bag.ITEMS[id].c, ...(Bag.ITEMS[id].c === 'gold' ? { tier: 'very' } : {}), stakes: { sure: [Bag.lineOf(id, s.bag)] } }));
  const need = s.done >= s.target ? (d.told >= Box.PARTS ? 2 : 1) : d.told >= Box.PARTS ? 3 : 2; if (opts.length < need) opts.push({ label: W.tip[0], price: 0, cash: d.cash, stakes: { sure: [`+€${d.cash}`] } });
  if (opts.length < need) opts.push({ label: 'Nothing, thank you', price: 0, stakes: null });
  if (d.told < Box.PARTS) opts.push({ label: (d.told ? W.again : W.ask)[0], price: 0, ask: true, part: d.told + 1, tier: 'special', stakes: { sure: [last ? W.last[0] : W.minutes[0]] } });
  return { kind: 'door', step: 'door', who: d.who, mood: 'opportunity', at: null, text: `${d.told ? D.name : (dark || D).who[0]}. Inside: ${d.contents}.`, options: opts };
}
function atTheDoor(net, s, out, opt) {
  const d = s.doorstep;
  if (opt.thing) take(s, out, opt.thing);
  else if (opt.cash) { s.score += opt.cash; out.cash = opt.cash; }
  else if (opt.ask) { const part = d.told + 1, W = Box.DOOR_WORDS, chips = [];
    const key = storyKey(s, d.who); s.known[key] = part; s.keep.doors = { ...(s.keep.doors || {}), [key]: part }; out.told = { who: d.who, part };
    if (part < Box.PARTS) { s.extra = Box.ASK_TIME; chips.push(W.minutes[0]); }
    else { const id = Bag.LATER.find(x => !s.bagOpen.includes(x)); if (id) { s.bagOpen.push(id); out.opened = { thing: id, name: Bag.ITEMS[id].name[0] }; if (!s.bag.includes(id)) take(s, out, id); } else { s.score += Box.NOTHING_LEFT; chips.push(`+€${Box.NOTHING_LEFT}`); } }
    earn(s, out, { on: 'people' });
    out.reveal = { say: (key === d.who ? Box.DOORS : NIGHT_DOORS)[d.who].story[part - 1][0], chips, how: 'sure', odds: null }; }
  s.doorstep = null; if (s.done >= s.target) { s.phase = 'end'; out.end = true; return out; } boxes(net, s); return out;
}
const take = (s, out, id) => { s.bag.push(id); Bag.ITEMS[id].apply?.(s); if (Bag.ITEMS[id].met) PERKS[id].apply(s); out.thing = id; };
// what the bag pays for a thing that was done: on the run's money, on the item's own count, and on what the screen shows
function earn(s, out, ev) {
  if (!s.bag?.length) return 0; const list = Bag.pays(s, ev); if (ev.on === 'walk') s.walks++;
  for (const { id, eur } of list) { s.bagEur[id] = (s.bagEur[id] || 0) + eur; s.score += eur; }
  if (list.length) (out.bag ||= []).push(...list); return Bag.total(list);
}
// a way there, as the bag sees it
const wayEvent = (s, o) => o.kind === 'walk' ? { on: 'walk', door: !s.detour?.on && o.to === s.job?.to } : o.kind === 'ride' ? { on: 'ride', mode: o.line.mode, sec: o.ride ?? o.sec ?? 0, nth: s.job?.rides || 0 } : null;
const layer = (s, o) => (s.job?.boss === 'swan' && (s.job.hops || 0) > 0 && (o.kind === 'walk' || o.kind === 'ride') ? Math.min(Bag.BOSSES.swan.change, s.job.fee) : 0);
export const bagFor = (s, o) => { const e = s.bag && s.job && o ? wayEvent(s, o) : null; return e ? Bag.total(Bag.pays(s, e)) - layer(s, o) : 0; };

// ── A SIDE TRACK IS A PLACE ON THE MAP (v4.0; only on a run with `detours`) ──
// Take a job and, on some of them, somebody at the stop has an errand somewhere
// else: a second pin, and money for you there. Four rules, and no more:
//   1. The offer says both times, straight and by way of the pin, and what is on
//      the clock. No is free.
//   2. Say yes and the cards ride to the PIN, on the same network, with the parcel
//      in the bag and its clock running. The third button is always "Turn back".
//   3. At the pin the money is always there. Leave with it, stay for more (time),
//      or risk the parcel for more still (the odds as a word).
//   4. A late drop, a lost parcel and a sold one are each ONE strike, and a job
//      ends with its first: one side track can never cost two.
//   5. Go there once, however it ends, and they know you: what the errand `opens`
//      is yours for good (a perk in the draft, or another errand), and next time
//      they have their own line and asking for all of it `usually` works.
// One at a time (`s.detour`): { id, to, cut, fits, known, on }; who you have met is
// `s.met` { id: times }, kept across runs (`s.keep.met`, runs.js `remember`).
export const DETOUR = { base: 12, perMin: 2, gamble: 1.3, least: 120, raise: 1.5 };   // the cut, €: base + a minute of extra way; how far over the clock a gamble may be; the shortest extra way worth asking for
const detourOf = s => DETOURS.find(d => d.id === s.detour?.id) || null;
// the job in hand, counted with the ones that never arrived
const jobIndex = s => s.done + s.sold + (s.lost || 0);
// where the cards ride to: the pin, or the drop
const headedTo = s => (s.detour?.on ? s.detour.to : s.job.to);
// from the pin on to the drop
const onwardOf = (net, s, pin = s.detour?.to) => goingTo(net, s, s.job.to).toGo(pin);
// an errand that has to be opened first (`shut`) is, once whoever opens it has met you
const isOpen = (s, d) => !d.shut || DETOURS.some(x => x.opens?.detour === d.id && s.met[x.id]);
// the perks the people you have met put in the draft, for good
export const openedPerks = met => DETOURS.filter(d => d.opens?.perk && met?.[d.id]).map(d => d.opens.perk);
// is there anything behind this door you do not have yet? (a perk may have come from a mission or the long shift)
const opensNew = (s, d) => !!d.opens && !s.met[d.id] && !(d.opens.perk && (s.run.perkPool || perkPool(0)).includes(d.opens.perk));
export const errandName = id => DETOURS.find(d => d.id === id)?.short || null;
export function detourOffer(net, s) {
  const cfg = s.run.detours, idx = jobIndex(s); if (!cfg || !s.errands || !s.job || idx === s.rivalJob || idx === s.sealedJob || s.job.express) return null;
  const drop = goingTo(net, s, s.job.to), straight = drop.toGo(s.at), left = timeLeft(s), all = [];
  for (const d of DETOURS) { if (!isOpen(s, d)) continue; const w = s.used.has(d.id) ? 0 : Math.max(...d.tone.map(x => (s.run.tones || { fun: 1 })[x] || 0)) * d.rare; if (!(w > 0)) continue;
    for (const to of d.at) { if (to === s.at || to === s.job.to || !net.nodes.has(to)) continue;
      const out = goingTo(net, s, to).toGo(s.at), via = out + drop.toGo(to);
      // a real way round, no further than a gamble, and not a place past the drop
      if (!(via - straight >= DETOUR.least && via <= left * DETOUR.gamble) || straight + goingTo(net, s, to).toGo(s.job.to) - out < 60) continue;
      all.push({ d, w, to, via, fits: !overBy(via, left) }); } }
  const h = k => hashOf(`detour:${k}:${s.seed}:${idx}`), want = h('fit') % 100 < cfg.fit * 100;
  const some = all.filter(o => o.fits === want);
  // none of the kind drawn: another job may have one; when there are no jobs to spare, the other kind will do
  if (!some.length && s.target - s.done > s.errands) return null;
  const pool = some.length ? some : all; if (!pool.length) return null;
  const cards = [...new Set(pool.map(o => o.d))], w = d => pool.find(o => o.d === d).w; let r = h('who') % cards.reduce((a, d) => a + w(d), 0), card = cards[0];
  for (const d of cards) { r -= w(d); if (r < 0) { card = d; break; } }
  const places = pool.filter(o => o.d === card), o = places[h('where') % places.length];
  return { id: card.id, to: o.to, toName: net.name(o.to), cut: 5 * Math.max(2, Math.round((DETOUR.base + (o.via - straight) / 60 * DETOUR.perMin) * (cfg.pay || 1) / 5)), fits: o.fits, known: !!s.met[card.id], cold: s.cold.includes(card.id), hops: 0, word: false, on: false };
}
// The three buttons of an offer, and of the place, with the euros worked out
// from the cut: `cut: 2` is twice what was agreed.
const inEuros = (s, e) => { if (!e || (e.cut ?? e.sellCut) == null) return e; const { cut, sellCut, ...x } = e; return { ...x, [sellCut ? 'sell' : 'cash']: 5 * Math.round((sellCut || cut) * s.detour.cut / 5) }; };
const placeOptions = s => detourOf(s).place.options.map(o => ({ ...o, time: round10(o.time * (s.mods?.stay || 1)) })).map(o => (o.risk ? { ...o, risk: { ...o.risk, win: inEuros(s, o.risk.win), lose: inEuros(s, o.risk.lose) } } : inEuros(s, o)));
const mins = sec => `${Math.ceil(sec / 60)} min`, minsLeft = s => `${Math.max(0, Math.floor(timeLeft(s) / 60))} min on the clock`;
// late as the card's own whole minutes say it (up for the way, down for the clock),
// so "26 min" beside "25 min on the clock" is never called on time
const overBy = (total, left) => Math.ceil(total / 60) > Math.floor(left / 60);
const wayTotal = (s, total) => ({ total, late: overBy(total, timeLeft(s)), direct: false });
function detourCard(net, s, st) {
  const d = detourOf(s), t = s.detour, base = { kind: 'story', id: d.id, mood: st === 'place' ? d.place.mood || 'opportunity' : d.mood || 'opportunity', where: 'stop', tram: null, sale: false, detour: { to: t.to, cut: t.cut, fits: t.fits, known: t.known, left: timeLeft(s) }, at: minsLeft(s) };
  if (st === 'place') { const rest = onwardOf(net, s, s.at);
    return { ...base, text: fill(s, d.place.text), options: placeOptions(s).map(o => ({ label: fill(s, o.label), price: o.time || 0, tier: o.tier || null, way: wayTotal(s, rest + (o.time || 0)), stakes: stakesOf(o, true) })) }; }
  const straight = onwardOf(net, s, s.at), via = goingTo(net, s, t.to).toGo(s.at) + onwardOf(net, s), all = 2 * t.cut;
  return { ...base, text: fill(s, t.cold ? d.cold : t.known ? d.again : d.text), options: [
    { label: d.no.label, price: 0, tier: null, way: wayTotal(s, straight), stakes: { sure: [`${mins(straight)} to the drop`] } },
    { label: `Go to ${t.toName}`, price: 0, tier: null, way: wayTotal(s, via), stakes: { sure: [`+€${t.cut}`, `${mins(via)} that way`, ...(opensNew(s, d) ? ['opens something'] : [])] } },
    { label: fill(s, d.ask.label), price: 0, tier: 'special', way: wayTotal(s, via), stakes: { odds: askOdds(t), win: [`+€${all}`, `${mins(via)} that way`], lose: ['no errand'] } }] };
}
const askOdds = t => (t.known && !t.cold ? 'usually' : 'maybe');
// The one message (v4.0): when every way on is late and turning back is still in
// time, they write, once, and there is half as much again in it. So a message
// always means the same thing: this is the last stop where you can still turn back.
function lastWord(s) { const t = s.detour; if (t) t.fresh = false; if (!t?.on || t.word || !t.hops) return;
  const late = s.options.map(o => !!wayOf(s, o)?.late), b = s.options.findIndex(o => o.kind === 'back');
  t.fresh = b > 0 && !late[b] && late.every((l, i) => l || i === b); if (t.fresh) { t.word = true; t.cut = 5 * Math.round(t.cut * DETOUR.raise / 5); } }
const turnCold = s => { if (!s.cold.includes(s.detour.id)) s.cold.push(s.detour.id); s.keep.cold = [...s.cold]; };
// An answer to an offer: no, yes, or all of it (which is maybe yes, maybe no)
function answerOffer(net, s, out, i) {
  const d = detourOf(s), won = i === 2 ? roll(s, { risk: { odds: askOdds(s.detour), win: true, lose: false } }, s.mods?.ask || 0).e : i === 1;
  const say = fill(s, i === 0 ? d.no.say : i === 1 ? d.yes : won ? d.ask.win : d.ask.lose);
  if (i === 2 && won) s.detour.cut *= 2;
  out.reveal = { say, chips: [], how: i < 2 ? 'sure' : won ? 'win' : 'lose', odds: i === 2 ? askOdds(s.detour) : null };
  out.detour = won ? 'yes' : 'no';
  if (won) s.detour.on = true; else s.detour = null;
  if (s.run.trips) { s.phase = 'stop'; return won ? onward(net, s, out, s.detour.to) : travel(net, s, out); }
  return nextMoment(net, s, out, 'stop', true);
}
// a strike, whatever it was for; the last one ends the run
function strike(s) { const max = strikesOf(s.run); if (!max) return; if (++s.strikes >= max) { s.phase = 'end'; s.failed = true; } }

// THE MARCH (v3.16; owner, 2026-11-08: "For central lines, especially around
// Mannerheimintie. The congress building area"): a peaceful march on
// Mannerheimintie, by the Parliament House, between Lasipalatsi and the Opera.
// It holds every tram family that runs that stretch (the 1, 2, 4 and 10), read
// off the network rather than typed, and is routed round like any halt.
export const MARCH_STRETCH = ['lasipalatsi', 'ooppera'];
export function marchFamilies(net) {
  const [a, b] = MARCH_STRETCH, along = l => l.nodes.some((id, i) => (id === a && l.nodes[i + 1] === b) || (id === b && l.nodes[i + 1] === a));
  return [...new Set(net.lines.filter(l => l.mode === 'tram' && along(l)).map(l => l.family))].sort((x, y) => (parseInt(x) || 99) - (parseInt(y) || 99));
}
export const strikesOf = run => run?.mission ? STRIKES : (run?.strikes || 0);
export const halted = (s, fam) => !!s.halt && !s.halt.lifted && s.halt.family === fam && s.clock >= s.halt.from && s.clock < s.halt.until;

// what a run carries: its own list (HARD LIFE's is food), else every kind of box
const kindsOf = s => (s.run.cargo?.length ? s.run.cargo : Box.KINDS);
// A job offer from where the courier stands: a destination a run can carry
// (EASY: one of the nearer ones), a parcel from the run's pool, and what is
// inside it, which nobody tells you.
// one draw from a list, as often as \`w\` says (one call to the rng, as a plain pick was)
function weighted(s, list, w) {
  const total = list.reduce((a, x) => a + w(x), 0); let r = rand(s) * total;
  for (const x of list) { r -= w(x); if (r < 0) return x; }
  return list[list.length - 1];
}
// The parcel for a drop (v3.31): the one drawn, unless it cannot get there by its
// own rules (or not within the run's reach) — then one of the kinds that can, any
// as likely as another. `r` is one draw in [0,1): what is left of it after the first
// pick chooses the second, so no more dice are rolled.
function parcelTo(net, s, to, keys, r, reach = Infinity) {
  const all = keys.map(cargo => ({ cargo, best: tableOf(net, s, cargo)[s.at][to] })), x = r * keys.length, i = Math.min(keys.length - 1, Math.floor(x));
  const from = list => list[Math.min(list.length - 1, Math.floor((x - i) * list.length))];
  return all[i].best <= reach ? all[i] : from(all.filter(p => p.best <= reach)) || from(all.filter(p => Number.isFinite(p.best))) || all[i];
}
// THE LAST JOB (v5.0, bag.js BOSSES): its own parcel, its own drop, its own rule
function lastJob(net, s) {
  const B = Bag.BOSSES[s.boss.id], from = s.at, own = tableOf(net, s, B.cargo)[from], reach = (s.run.reach || 14) * 60 * (B.far ? 1.7 : 1);
  const all = [...net.nodes.keys()].filter(id => id !== from && Number.isFinite(own[id])).sort((a, b) => own[a] - own[b]), near = all.filter(id => own[id] <= reach && own[id] >= 420), pool = near.length ? near : all.slice(0, 4);
  const to = B.far ? pool.at(-1) : pickOf(s, pool), o = { to, cargo: B.cargo, best: own[to], contents: B.inside[0], boss: s.boss.id };
  o.fee = Math.round(wageOf(s, o) * s.trust * (s.dayFee || 1) * B.x); if (B.race) o.rival = { eta: round10(o.best * (s.run.race?.pace || 1.1)) };
  s.offer = o; s.phase = 'dispatch';
}
function dispatch(net, s, notTo = null, plain = false) {
  if (s.boss && !s.boss.gone && s.done === s.target - 1) return lastJob(net, s);
  if (s.run.mission) return missionDispatch(net, s);
  const from = s.at, keys = kindsOf(s), reach = s.run.board === 'short' ? Infinity : (s.run.reach || 20) * 60;
  // how far a drop is: the best any of the run's parcels can do
  const own = keys.map(c => tableOf(net, s, c)[from]), best = Object.fromEntries([...net.nodes.keys()].map(id => [id, Math.min(...own.map(o => o[id]))]));
  const cands = [...net.nodes.keys()].filter(id => id !== from && id !== notTo && Number.isFinite(best[id]) && !s.been?.includes(id));   // `been`: HARD LIFE never sends you to a door twice
  cands.sort((a, b) => best[a] - best[b]);
  const near = s.run.board === 'short' ? cands.slice(0, Math.max(3, Math.ceil(cands.length / 3))) : cands.filter(id => best[id] <= reach);
  const pool = near.length ? near : cands.slice(0, 3);             // nothing within reach (a far stop, at night): the nearest few
  const pick = weighted(s, pool, id => pullOf(s.area, id));
  const p = parcelTo(net, s, pick, keys, rand(s), Math.max(reach, best[pick])), cargo = p.cargo;
  s.offer = { to: pick, cargo, best: p.best, contents: pickOf(s, inside(s, cargo)) };
  s.offer.fee = Math.round(wageOf(s, s.offer) * s.trust * (s.dayFee || 1));   // a sold parcel costs every fee after it (dispatch hears)
  const idx = jobIndex(s), reg = regularAt(pick);
  // a fork (v3.16, `forks`: the jobs it falls on): a second job comes in with
  // the first, somewhere else, and the card asks which — never on the race's or
  // the sealed parcel's job, which have their own card
  if (s.run.forks?.includes(idx) && idx !== s.rivalJob && idx !== s.sealedJob) {
    let rest = pool.filter(id => id !== pick); if (!rest.length) rest = cands.filter(id => id !== pick).slice(0, 3);   // only one in reach: the next nearest
    const other = rest.length ? weighted(s, rest, id => pullOf(s.area, id)) : null;
    if (other) { const q = parcelTo(net, s, other, keys, rand(s), Math.max(reach, best[other])), cg = q.cargo, b = { to: other, cargo: cg, best: q.best, contents: pickOf(s, inside(s, cg)) };
      b.fee = Math.round(wageOf(s, b) * s.trust * (s.dayFee || 1)); const rb = regularAt(other); if (rb) b.regular = { id: rb.id, name: rb.name };
      const ra = regularAt(pick); if (ra) s.offer.regular = { id: ra.id, name: ra.name };
      s.fork = [s.offer, b]; s.phase = 'dispatch'; return; } }
  if (reg) s.offer.regular = { id: reg.id, name: reg.name };
  if (plain) { s.phase = 'dispatch'; return; }
  if (idx === s.rivalJob && !s.yielded) s.offer.rival = { eta: round10(s.offer.best * (s.run.race?.pace || 1.2)) };
  if (idx === s.sealedJob) { const fams = [...new Set((net.at.get(pick) || []).filter(l => l.mode === 'tram').map(l => l.family))].sort();
    if (fams.length) { s.offer.sealed = { family: fams[hashOf(`sealed:${s.seed}`) % fams.length], revealed: false }; s.offer.fee = Math.round(s.offer.fee * 1.5); } }
  s.phase = 'dispatch';
}

// A mission's job: the step's own drop (drawn at the start), parcel and brief.
// There is no "ask for another": an errand is the errand.
function missionDispatch(net, s) {
  const st = s.run.mission.steps[s.done + s.sold], from = s.at;
  if (!st) { s.phase = 'end'; s.offer = null; return; }            // a parcel sold to a buyer used its step: the errand is over
  s.phase = 'dispatch';
  // a fork: two errands, each a whole offer, and the card asks which
  if (st.fork) { s.fork = st.fork.map(b => missionOffer(net, s, b, pickOf(s, b.to), from)); s.offer = s.fork[0]; return; }
  s.offer = missionOffer(net, s, st, s.picks[s.done + s.sold], from);
}
function missionOffer(net, s, st, to, from) {
  if (!to || to === from) to = st.to.find(t => t !== from) || [...net.nodes.keys()].find(t => t !== from);
  // its parcel must be able to get there: another of the step's drops, else another parcel
  if (!Number.isFinite(tableOf(net, s, st.cargo)[from][to])) to = st.to.find(t => t !== from && Number.isFinite(tableOf(net, s, st.cargo)[from][t])) || to;
  const kinds = Box.KINDS, { cargo, best } = parcelTo(net, s, to, kinds, (kinds.indexOf(st.cargo) + 0.5) / kinds.length);
  const o = { to, cargo, best, contents: pickOf(s, inside(s, cargo)), brief: st.brief.replace('{stop}', net.name(to)), step: st };
  o.fee = Math.round(feeOf(o) * s.trust * (s.dayFee || 1));
  const reg = regularAt(to); if (reg) o.regular = { id: reg.id, name: reg.name };
  // the run's own modifiers, on a step that asks for them: the rival races you
  // for it, or the label is only a sticker and the line tells you where
  if (st.rival) o.rival = { eta: round10(best * (s.run.race?.pace || 1.2)) };
  if (st.sealed) { const fams = [...new Set((net.at.get(to) || []).filter(l => l.mode === 'tram').map(l => l.family))].sort();
    if (fams.length) { o.sealed = { family: fams[hashOf(`sealed:${s.seed}:${to}`) % fams.length], revealed: false }; o.fee = Math.round(o.fee * 1.5); } }
  return o;
}

// ── what the card says ─────────────────────────────────────────────────────
// Route options from where the courier stands: every line through here, each
// way, to the stop along it that leaves the shortest way on; and the walks.
// Two are offered — the best, and the best that differs in kind or in where it
// leaves you — and the cheaper HOP is the left button, so tapping left is not
// always the right answer. The weather puts stakes on a walk: snow can slip
// you, rain can soak a paper parcel (ACT1.md §4).
export function routeOptions(net, s) {
  if (s.run.moped) return waysOf(s, tableOf(net, s, null, { now: true })[s.at][s.job.to], s.job.to, hashOf(`road:${s.seed}:${s.log.length}`));
  const to = headedTo(s), here = s.at, cands = [], { toGo, after } = goingTo(net, s, to), side = !!s.detour?.on;
  for (const line of net.at.get(here) || []) {
    if (!mayRide(s.job.cargo, line)) continue;
    if (halted(s, line.family)) continue;
    const idx = line.nodes.map((id, i) => id === here ? i : -1).filter(i => i >= 0);
    for (const i of idx) for (const dir of [1, -1]) {
      let pick = null;
      for (let k = i + dir; k >= 0 && k < line.nodes.length; k += dir) {
        const node = line.nodes[k], ride = rideSeconds(net, line, i, k), rest = toGo(node);
        if (!pick || ride + rest < pick.ride + pick.rest) pick = { node, ride, rest, k };
        if (node === to) break;
      }
      if (!pick) continue;
      cands.push({ kind: 'ride', line, i, k: pick.k, to: pick.node, ride: pick.ride, rest: pick.rest });
    }
  }
  if (mayWalk(s.job.cargo)) for (const w of net.walks) { const other = w.a === here ? w.b : w.b === here ? w.a : null; if (!other) continue;
    cands.push({ kind: 'walk', to: other, walk: walkSeconds(w.km, s.run), rest: toGo(other), km: w.km }); }
  // only ways that leave less to go, for THIS parcel: there always is one, but
  // where a held line is the only way on, and then the card is the wait
  for (let i = cands.length - 1; i >= 0; i--) if (!(cands[i].rest < toGo(here))) cands.splice(i, 1);
  // on a side track the drop is not a stop on the way, while there is another way
  if (side && cands.some(c => c.to !== s.job.to)) for (let i = cands.length - 1; i >= 0; i--) if (cands[i].to === s.job.to) cands.splice(i, 1);
  // price each: a ride waits for its line (drawn from the headway; HARD's rush
  // and the snow fill the first one now and then), a walk is its length
  for (const c of cands) {
    if (c.kind === 'ride') { const w = waitOf(c.line, s.run, s.weather); let wait = w.min + rand(s) * w.spread; const here = c.line.mode === 'tram' && !s.job.rides && s.bag?.includes('driver');
      if (w.full && rand(s) < w.full && !here) { wait += w.next; c.full = true; }
      if (here) wait = 0;
      c.wait = wait; c.price = round10(wait + c.ride); }
    else c.price = round10(c.walk);
    c.rest = after(c.to, c.price); c.total = c.price + c.rest;
  }
  // dedupe: one option for each thing a button can say (two metros to Kamppi
  // are one button, the one that comes first)
  const seen = new Set(), uniq = [], wait = { kind: 'wait', to: null, price: STUCK_S, rest: after(here, STUCK_S), total: STUCK_S + after(here, STUCK_S) };
  for (const c of cands.sort((a, b) => a.total - b.total)) { const key = optionLabel(net, c); if (seen.has(key)) continue; seen.add(key); uniq.push(c); }
  // nothing this parcel can ride until the held line runs: wait, or (if there is an address) a lift
  if (side) { const on = onwardOf(net, s), two = uniq.length ? [uniq[0], uniq.find(c => c !== uniq[0] && (c.kind !== uniq[0].kind || c.to !== uniq[0].to)) || uniq[1] || wait] : [wait, lift(net, s, 'taxi')], rest = onwardOf(net, s, here);
    for (const c of two) { c.onward = on; stakeWalk(s, c); }
    return [...(uniq.length > 1 ? two.sort((a, b) => a.price - b.price) : two), { kind: 'back', to: null, price: 0, rest, total: rest }]; }
  if (!uniq.length) return isSealed(s) ? [wait] : [wait, lift(net, s, 'taxi'), lift(net, s, 'bike')];
  // the second is the best that leaves you somewhere else or another way; else
  // another line to the same stop (two lines, two waits, is still a choice)
  const first = uniq[0], second = uniq.find(c => c !== first && (c.kind !== first.kind || c.to !== first.to)) || uniq.find(c => c !== first) || null;
  const out = (second ? [first, second] : [first]).sort((a, b) => a.price - b.price);
  // THE THIRD WAY (v3.18; owner: "3 options at every choice. 2 regular and 3rd
  // can sometimes be special or very special"): another route when there is
  // one; sometimes a taxi straight to the drop, for cash (special); now and
  // then a cargo bike's lift, free (very special). Drawn from a hash, not the
  // rng, so the rest of the shift is the shift it always was.
  const roll = hashOf(`way:${s.seed}:${s.log.length}:${here}`) % 100, third = uniq.find(c => !out.includes(c));
  const blind = isSealed(s);                       // a sticker is not an address: no lift until the label makes sense
  const special = blind ? null : roll < WAY.bike ? lift(net, s, 'bike') : roll < WAY.taxi || !third ? lift(net, s, 'taxi') : null;
  // the two regular ways stay where they were (the cheaper on the left); then the third:
  // a special one, else another way, else waiting — and with only one way, waiting is second
  // (a sticker's card may be two buttons rather than the same wait twice)
  if (out.length < 2) out.push(wait);
  if (special || third || !out.includes(wait)) out.push(special || third || wait);
  for (const c of out) stakeWalk(s, c);
  return out;
}
// the weather's stakes on a walk
function stakeWalk(s, c) {
  if (c.kind === 'walk') {
    if (s.weather === 'snow') c.risk = { odds: 'usually', win: { say: 'Not a single slip. You are basically a local.' }, lose: { time: 90, say: '@slip' } };
    else if (s.weather === 'rain' && PAPER.has(s.job.cargo)) c.risk = { odds: 'maybe', win: { say: 'The bag holds. The paper stays paper.' }, lose: { pay: 0.7, say: '@soak' } };
  }
}

// What is left to go from a place, for the parcel in the bag, as the city runs
// now: with a line held, by the ways round it (so nobody is sent back to wait for
// it) — or, where there is none, the hold and then the way. `after` is the same
// `t` seconds from now, when the line may be running again.
function goingTo(net, s, to = headedTo(s), cargo = s.job.cargo) {
  const open = tableOf(net, s, cargo, { now: true }), held = s.halt && halted(s, s.halt.family);
  if (!held) return { toGo: id => open[id][to], after: id => open[id][to] };
  const round = tableOf(net, s, cargo, { now: true, without: s.halt.family }), left = s.halt.until - s.clock;
  const toGo = id => (Number.isFinite(round[id][to]) ? round[id][to] : open[id][to]);
  return { toGo, after: (id, t) => (t >= left ? open[id][to] : Number.isFinite(round[id][to]) ? round[id][to] : left - t + open[id][to]) };
}
// THE TIME TO THE DROP by an option (v3.31), not only this hop's: what it should
// take from now to the door, whether that is past the deadline, and whether it
// goes there directly (then it is exact). A sticker has none: it would be the address.
// `ends`: the shift is over before you get there, whatever the job's clock says.
// `her`: on a race, she is there first. A sealed parcel keeps its address, but not
// this: a hop longer than its clock is late wherever the label turns out to point.
export function wayOf(s, o) {
  if (!s.job) return null;
  const left = timeLeft(s), day = shiftSecondsOf(s) - s.clock, sealed = isSealed(s), t = sealed ? o.price : o.total + (o.onward || 0);   // by way of the pin, on a side track
  const late = o.onward != null ? overBy(t, left) : t > left, ends = t >= day;
  if (sealed) return late || ends ? { late: true, ends: ends && !late, her: false, direct: false } : null;
  return { total: t, late: late || ends, ends: ends && !late, her: !late && !ends && raceLeft(s) != null && t > raceLeft(s), direct: o.to === s.job.to };
}
// seconds until the other courier is there, while the race is still on
export const raceLeft = s => s.job?.rival && s.clock <= s.job.rival.until ? s.job.rival.until - s.clock : null;

// A lift straight to the drop (v3.18): a taxi, priced in time and euros (snow
// slows it), or a cargo bike courier going your way, free and quick.
export const TAXI = { kmh: 24, wait: 240, base: 8, perKm: 3 }, BIKE = { kmh: 18 }, WAY = { bike: 4, taxi: 20 };   // WAY: how often (of 100) the third is a bike, else a taxi
export function lift(net, s, kind) {
  const goal = headedTo(s), side = s.detour?.on ? { onward: onwardOf(net, s) } : null, a = net.nodes.get(s.at), b = net.nodes.get(goal), d = km(a, b) * ROUTE_FACTOR;
  if (kind === 'bike') { const walk = round10(d / BIKE.kmh * 3600 * (s.weather === 'snow' ? 1.3 : 1)); return { kind: 'bike', to: goal, price: walk, rest: 0, total: walk, tier: 'very', ...side }; }
  const t = round10(TAXI.wait + d / TAXI.kmh * 3600 * (s.weather === 'snow' ? 1.25 : 1)), cash = -Math.round(TAXI.base + TAXI.perKm * d);
  return { kind: 'taxi', to: goal, price: t, rest: 0, total: t, cash, tier: 'special', ...side };
}
export function optionLabel(net, o) {
  if (o.hops) return o.label;
  if (o.kind === 'moped') return o.name;
  if (o.kind === 'wait') return 'Wait for the next one';
  if (o.kind === 'back') return 'Turn back';
  if (o.kind === 'taxi') return `Taxi to ${net.name(o.to)}`;
  if (o.kind === 'bike') return `A cargo bike's lift to ${net.name(o.to)}`;
  if (o.kind === 'walk') return `Walk to ${net.name(o.to)}`;
  // the family ("4"), not the variant HSL runs under it ("4H", "4T")
  return `${o.line.mode === 'metro' ? 'Metro' : `Tram ${o.line.family || o.line.label}`} to ${net.name(o.to)}`;
}

// ── THE TRIP (v6.0; owner's plan: "pick a box, choose the way, something happens, the place and the door") ──
// On a run with `trips` a way is the WHOLE way, changes and all, chosen once on the map; and on every trip exactly one
// thing happens, never two and never none. So every box is the same four steps in the same order. A trip is its hops
// (each a ride, a walk or a lift, as a hop always was); the bag, the glass swan and the zombies still see every one.
// The first wait is drawn, as it was; the ones at the changes are what they come to on average, so the minutes on the
// button are the minutes it takes.
// `known`: the ways round a line that has stopped, once you have seen it stand.
const stopped = s => (s.halt && s.haltSeen && halted(s, s.halt.family) ? s.halt.family : null);
function edgesFrom(net, s, at, wait) {
  const out = [], fam = stopped(s);
  for (const line of net.at.get(at) || []) { if (!mayRide(s.job.cargo, line) || line.family === fam) continue; const w = wait(line);
    line.nodes.forEach((id, i) => { if (id !== at) return; for (let k = 0; k < line.nodes.length; k++) if (line.nodes[k] !== at) { const ride = rideSeconds(net, line, i, k); out.push({ kind: 'ride', line, i, k, to: line.nodes[k], ride, wait: w, price: round10(w + ride) }); } }); }
  if (mayWalk(s.job.cargo)) for (const w of net.walks) { const to = w.a === at ? w.b : w.b === at ? w.a : null; if (to) out.push({ kind: 'walk', to, walk: walkSeconds(w.km, s.run), km: w.km, price: round10(walkSeconds(w.km, s.run)) }); }
  return out;
}
// the best hops from a place to another; null where this parcel cannot go
function legsTo(net, s, from, to) {
  const table = tableOf(net, s, s.job.cargo, { now: true, without: stopped(s) }), legs = []; let at = from;
  while (at !== to) { if (!Number.isFinite(table[at][to])) return null;
    const best = edgesFrom(net, s, at, l => expectedWait(l, s.run, s.weather)).filter(e => table[e.to][to] < table[at][to]).map(e => [e.price + table[e.to][to], e]).sort((a, b) => a[0] - b[0])[0];
    if (!best) return null; legs.push(best[1]); at = best[1].to; }
  return legs;
}
// on foot the whole way
function footTo(net, s, from, to) {
  if (!mayWalk(s.job.cargo)) return null; const d = new Map([[from, 0]]), by = new Map(), left = new Set(net.nodes.keys());
  while (left.size) { let at = null; for (const id of left) if (d.has(id) && (at == null || d.get(id) < d.get(at))) at = id; if (at == null || at === to) break; left.delete(at);
    for (const w of net.walks) { const o = w.a === at ? w.b : w.b === at ? w.a : null, x = o && d.get(at) + walkSeconds(w.km, s.run); if (o && !(d.get(o) <= x)) { d.set(o, x); by.set(o, [at, w.km]); } } }
  if (!by.has(to)) return null; const legs = []; for (let at = to; at !== from; at = by.get(at)[0]) legs.unshift({ kind: 'walk', to: at, walk: walkSeconds(by.get(at)[1], s.run), km: by.get(at)[1], price: round10(walkSeconds(by.get(at)[1], s.run)) });
  return legs;
}
export const wordOf = h => h.kind === 'walk' ? 'walk' : h.kind === 'taxi' ? 'Taxi' : h.kind === 'bike' ? "A cargo bike's lift" : h.line.mode === 'metro' ? 'Metro' : `Tram ${h.line.family || h.line.label}`;
// what the button says: "Tram 4 + Tram 6 + walk", each change once
export const tripWords = hops => hops.map(wordOf).filter((w, i, a) => w !== a[i - 1]);
const tripLabel = hops => tripWords(hops).join(' + ').replace(/^walk/, 'Walk');
function tripOf(s, hops, more = {}) { const price = hops.reduce((a, h) => a + h.price, 0);
  return { kind: 'trip', to: hops.at(-1).to, hops, price, total: price, rest: 0, label: tripLabel(hops), via: hops.slice(0, -1).map(h => h.to), foot: hops.every(h => h.kind === 'walk'), ...(hops[0].full ? { full: true } : {}), ...more }; }
export function tripOptions(net, s) {
  const here = s.at, to = s.job.to, table = tableOf(net, s, s.job.cargo, { now: true, without: stopped(s) }), blind = isSealed(s), waits_ = new Map();
  const wait = l => { if (!waits_.has(l.id)) { const w = waitOf(l, s.run, s.weather), here_ = l.mode === 'tram' && !s.job.rides && s.bag?.includes('driver'); let x = w.min + rand(s) * w.spread, full = false; if (w.full && rand(s) < w.full) { x += w.next; full = true; } waits_.set(l.id, here_ ? { x: 0 } : { x, full }); } return waits_.get(l.id).x; };
  // every line from here, each way, to the stop along it that leaves least to go; every walk; and then the best way on
  const firsts = new Map(); for (const e of edgesFrom(net, s, here, wait)) { if (!Number.isFinite(table[e.to][to])) continue; if (waits_.get(e.line?.id)?.full) e.full = true;
    const key = e.kind === 'ride' ? `${e.line.id}:${e.k > e.i}` : `w:${e.to}`, x = e.price + table[e.to][to], was = firsts.get(key); if (!was || x < was[0]) firsts.set(key, [x, e]); }
  const all = []; for (const [, e] of firsts.values()) { const rest = legsTo(net, s, e.to, to); if (!rest) continue; const hops = [e, ...rest], seen = [here, ...hops.map(h => h.to)];
    if (new Set(seen).size === seen.length && !hops.some((h, i) => h.line && hops.findIndex(x => x.line?.family === h.line.family) !== i)) all.push(tripOf(s, hops)); }
  const foot = footTo(net, s, here, to); if (foot) all.push(tripOf(s, foot));
  const seen = new Set(), uniq = all.sort((a, b) => a.total - b.total || a.hops.length - b.hops.length).filter(t => !seen.has(t.label) && seen.add(t.label)), left = timeLeft(s);
  if (blind) { const fam = s.job.sealed.family, own = uniq.filter(t => t.hops.some(h => h.line?.family === fam)), last = lineTo(net, s, fam, to); return (own.length ? own.slice(0, 2) : last ? [last] : uniq.slice(0, 1)); }
  const best = uniq[0], out = best ? [best] : [], sane = t => t.total <= Math.max(best.total * 1.7, Math.min(left, best.total * 2.4)) && t.hops.length <= best.hops.length + 2;
  const other = best && (uniq.find(t => t.foot !== best.foot && sane(t)) || uniq.find(t => t !== best && t.hops[0].to !== best.hops[0].to && sane(t)) || uniq.find(t => t !== best && sane(t))); if (other) out.push(other);
  // the third (v3.18): now and then a cargo bike's lift, free; else a taxi, for money you have; or one more way there
  const r = hashOf(`way:${s.seed}:${s.log.length}:${here}`) % 100, taxi = lift(net, s, 'taxi'), third = best && uniq.find(t => !out.includes(t) && sane(t)), pay = s.score >= -taxi.cash;
  const lifted = kind => { const h = kind === 'taxi' ? taxi : lift(net, s, kind); return tripOf(s, [h], { kind, tier: h.tier, ...(h.cash ? { cash: h.cash } : {}) }); };
  if (r < WAY.bike) out.push(lifted('bike')); else if (pay && (r < 45 || !third)) out.push(lifted('taxi')); else if (third) out.push(third); else if (!out.length) out.push(lifted('taxi'));
  if (!best && s.halt) { const w = round10(Math.max(60, s.halt.until - s.clock)); out.unshift({ kind: 'wait', to: null, label: 'Wait it out', price: w, total: w, hops: [] }); }
  return out;
}
// a sticker names a line: the way to it, and along it to a door you do not know yet
function lineTo(net, s, fam, to) { let best = null; for (const l of net.lines.filter(x => x.family === fam)) { const k = l.nodes.indexOf(to); if (k < 0) continue;
  l.nodes.forEach((a, i) => { if (i === k) return; const legs = a === s.at ? [] : legsTo(net, s, s.at, a); if (!legs || legs.some(h => h.to === to)) return; const w = expectedWait(l, s.run, s.weather), ride = rideSeconds(net, l, i, k), t = tripOf(s, [...legs, { kind: 'ride', line: l, i, k, to, ride, wait: w, price: round10(w + ride) }]); if (!best || t.total < best.total) best = t; }); } return best; }
// what the bag would pay for the whole of it: the same sums, hop by hop, on a copy
export function bagForTrip(s, trip) { if (!s.bag || !s.job || !trip.hops?.length) return 0; const c = { ...s, job: { ...s.job } }; let eur = 0;
  for (const h of trip.hops) { const e = wayEvent(c, h); if (!e) continue; const cut = layer(c, h); eur += Bag.total(Bag.pays(c, e)) - cut; c.job.fee -= cut; if (e.on === 'walk') c.walks++; c.job.hops++; if (h.kind === 'ride') c.job.rides++; } return eur; }

// THE ONE THING. It is settled as you set off, and each kind has its turn: the zombies if you cross them, a line that
// stops under you, a story of its own (an arc, a secret, the police), the kiosk, somebody with a favour to ask, the
// job's own card, and else one made for the place. `k` is the hop, `at` where on it: at the stop, aboard or on foot.
const mixed = k => { let x = hashOf(k); x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return (x ^ (x >>> 15)) >>> 0; };   // a plain FNV's last bit follows the job's number
const big = d => owns(d) || !!d.card.secret || !!d.card.police;
function theThing(net, s, hops) {
  const h = k => mixed(`thing:${k}:${s.seed}:${jobIndex(s)}`), places = hops.flatMap((x, k) => [{ k, at: 'stop' }, ...(x.kind === 'ride' ? [{ k, at: 'aboard' }] : x.kind === 'walk' ? [{ k, at: 'walking' }] : [])]);
  const due = s.deck.filter(d => !s.used.has(d.card.id) && d.job <= jobIndex(s)), fits = (d, p) => (d.card.where === p.at || d.card.where === 'any') && (!d.card.sealed || isSealed(s))
    && (!d.card.police || (!isSealed(s) && !s.job.rival && (shady(s.job) || jobIndex(s) >= s.target - 1))) && (!d.card.cargo || d.card.cargo.includes(s.job.cargo));
  const first = list => { for (const d of list) { const ps = places.filter(p => fits(d, p)); if (ps.length) return { ...ps[h('where') % ps.length], card: d.card }; } return null; };
  const own = first(due.filter(big)); if (own?.card.secret) return own;
  if (s.mob) { let t = s.clock, m = s.mob; for (let k = 0; k <= hops.length; k++) { m = walked(net, m, t, aim(s)); if (m.at === (k ? hops[k - 1].to : s.at)) return { k, at: 'stop', mob: true }; if (hops[k]) t += hops[k].price; } }
  if (s.halt && !s.haltSeen && !s.halt.lifted) { let t = s.clock; for (let k = 0; k < hops.length; k++) { if (hops[k].line?.family === s.halt.family && t >= s.halt.from && t < s.halt.until) return { k, at: 'stop', halt: true }; t += hops[k].price; } }
  if (own) return own;
  if (kioskOpen(s) && (s.run.kit.every || s.strikes > (s.shopStrikes || 0) || h('kiosk') % Math.max(1, s.target - 1 - s.done) === 0)) return { k: 0, at: 'stop', kiosk: true };
  if (s.run.detours && !s.detour && s.errands && h('favour') % 100 < 100 * s.errands / Math.max(1, s.target - jobIndex(s))) { const d = detourOffer(net, s); if (d) return { k: 0, at: 'stop', favour: d }; }
  const at = places.filter(p => p.at !== 'stop'), way = at.length ? at[h('way') % at.length] : null, met = way && boxOrFriend(s, way.at, hops[way.k].line?.mode === 'metro'); if (met) return { ...way, card: met };
  const card = first(due); if (card) return card;
  const c = way && somethingAt(s, way.at); if (c) return { ...way, card: c };
  const here = places[0], m = somethingAt(s, 'stop'); return m ? { ...here, card: m } : null;
}
// (v6.9, onway.js) by day: somebody you have met, once a shift, or the box itself, each once
function boxOrFriend(s, place, metro) {
  if (!s.bag || s.run.moped || s.run.skin === 'night' || isSealed(s)) return null;
  const h = k => mixed(`onway:${k}:${s.seed}:${jobIndex(s)}`), fits = c => (c.where === place || c.where === 'any') && !(metro && c.tramOnly) && !s.used.has(c.id), x = h('what') % 100;
  const near = [Box.doorAt(s.at), Box.doorAt(s.job.to)], met = [...s.used].some(id => /^friend-/.test(id)) ? [] : Box.PEOPLE.filter(id => s.known[id] > 0 && !near.includes(id)).map(friendCard).filter(c => c && fits(c));
  if (met.length && x < SHARE.friend) return met[h('who') % met.length];
  const acts = boxCards(s.job.cargo).filter(fits); return acts.length && x < SHARE.friend + SHARE.box ? acts[h('box') % acts.length] : null;
}
// one of the written ones for the place, else one made up on the spot
function somethingAt(s, place) {
  const tones = s.run.tones || { fun: 1 }, x = mixed(`way:${s.seed}:${jobIndex(s)}`), fits = c => c.where === place && !c.sale && !c.arc && !s.used.has(c.id) && !s.deck.some(d => d.card.id === c.id) && (!c.weather || c.weather.includes(s.weather)) && (!c.cargo || c.cargo.includes(s.job.cargo)) && c.tone.some(t => tones[t]);
  const written = x % 2 ? CARDS.filter(fits) : []; if (written.length) return written[(x >>> 3) % written.length];
  for (let k = 0; k < 6; k++) { const m = makeCard(`${s.seed}:${jobIndex(s)}:way${k || ''}`, { places: [place], weather: s.weather, night: s.run.skin === 'night', tones, boost: DAYS[s.day]?.boost }, k > 3 ? [] : [...s.used].map(id => /^m:[^.]+\.([^.]+)/.exec(id)?.[1]).filter(Boolean)); if (m && !s.used.has(m.id)) return m; }
  return CARDS.filter(fits)[0] || null;
}
function depart(net, s, out, hops) { s.options = null; s.trip = { hops, i: 0, thing: s.job.met ? null : theThing(net, s, hops), sky: s.job.sky ? null : skyComes(s, hops, mixed(`sky:${s.seed}:${jobIndex(s)}`)) }; return travel(net, s, out); }
// THE SKY (v6.14, sky.js): on the first hop it is about, it does the one thing it said it would. The box pays it, so a late one halves it
function underSky(s, out, k) { const y = s.trip?.sky; if (!y || y.leg !== k) return; s.trip.sky = null; s.job.sky = y.how; s.job.fee = Math.max(1, s.job.fee + y.eur); if (y.time) advance(s, y.time);
  (out.sky ||= []).push({ ...y, hop: s.trip.hops[k] }); }
// On the way: hop after hop until the thing happens, or you are there. `out.legs` are the hops that were ridden to
// their end, `out.part` the one the thing happens on; the screen plays them in that order.
function travel(net, s, out) {
  const T = s.trip; out.legs ||= []; out.path ||= [];
  while (s.phase !== 'end') {
    if (s.halt && !s.halt.lifted && s.halt.startDone == null && s.clock >= s.halt.from) s.halt.startDone = s.done;
    const x = T.thing; if (x?.at === 'stop' && x.k === T.i) { T.thing = null; if (happens(net, s, out, x)) return out; }
    if (T.i >= T.hops.length) { s.trip = null; return arrive(net, s, out); }
    const hop = T.hops[T.i++]; goHop(net, s, out, hop); if (s.phase !== 'end') underSky(s, out, T.i - 1); if (s.phase === 'end') { out.legs.push(hop); return out; } out.path.push(s.at);
    if (x && x.at !== 'stop' && x.k === T.i - 1) { T.thing = null; s.job.met = true; s.used.add(x.card.id); s.pending = { card: x.card, thenArrive: true }; s.phase = 'stop'; out.part = hop; out.story = true; return out; }
    out.legs.push(hop);
  }
  return out;
}
function happens(net, s, out, x) {
  s.job.met = true;
  if (x.mob) { among(s, out, false); return true; }
  if (x.halt) { s.phase = 'halt'; return true; }
  if (x.kiosk) { if (!openBag(s, 'kiosk')) return false; s.shops = (s.shops || 0) + 1; s.shopStrikes = s.strikes; s.shopAt = s.done; return true; }
  if (x.favour) { s.detour = x.favour; s.errands--; s.used.add(s.detour.id); s.phase = 'detour'; return true; }
  s.used.add(x.card.id); s.pending = { card: x.card.police ? policeCard(shady(s.job)) : x.card }; s.phase = 'stop'; return true;
}
// one hop, ridden: the model of the tram, the sticker that makes sense aboard, the fare, the bag, the clock
function goHop(net, s, out, hop) {
  const model = hop.kind === 'ride' && hop.line.mode === 'tram' ? (() => { let r = rand(s) * 100; for (const t of TRAMS) { r -= t.w; if (r < 0) return t.id; } return TRAMS[0].id; })() : hop.kind === 'ride' ? 'metro' : null;
  Object.assign(hop, { from: s.at, model, ...(hop.line ? { line: { ...hop.line, i: hop.i, k: hop.k } } : {}) });
  s.hop = { kind: hop.kind, from: s.at, to: hop.to, model, line: hop.line ? { id: hop.line.id, label: hop.line.label, mode: hop.line.mode, family: hop.line.family, sourceId: hop.line.sourceId, nodes: hop.line.nodes, i: hop.i, k: hop.k } : null, price: hop.price, full: !!hop.full };
  if (isSealed(s) && (hop.line?.family === s.job.sealed.family || hop.to === s.job.to)) { s.job.sealed.revealed = true; out.unsealed = { family: s.job.sealed.family, stop: s.job.toName, leg: out.legs.length }; }
  if (hop.cash) s.score = Math.max(0, s.score + hop.cash);
  if (s.bag) { const e = wayEvent(s, hop), cut = layer(s, hop); if (e) { earn(s, out, e); s.job.hops++; if (hop.kind === 'ride') s.job.rides++; } if (cut) { s.job.fee -= cut; out.layer = (out.layer || 0) + cut; } }
  advance(s, hop.price); if (s.phase === 'end') return;
  if (s.mob) s.mob = { ...walked(net, s.mob, s.clock, aim(s)), here: false };
  s.at = hop.to; if (s.detour?.on) s.detour.hops++;
}

// ── the stakes, as the button shows them (ACT1.md §3) ─────────────────────
const clockOf = sec => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
export function chips(e = {}, strikes = false) {
  const out = [];
  if (e.sell != null) out.push(e.sell > 0 ? `+€${e.sell}` : '€0', 'job gone', strikes ? 'a strike' : `fees ×${SALE_TRUST}`);
  if (e.pay != null && e.pay !== 1) out.push(`×${+e.pay.toFixed(2)}`);
  if (e.cash) out.push(e.cash > 0 ? `+€${e.cash}` : `−€${-e.cash}`);
  if (e.time) out.push(`+${clockOf(e.time)}`);
  if (e.cold) out.push(e.cold > 0 ? `❄ +${e.cold}` : `❄ −${-e.cold}`);
  if (e.lost) out.push('parcel gone', 'a strike');
  return out;
}
// Arrays of chips, one word-group each, so the screen can set (and translate) them one by one.
export function stakesOf(o, strikes = false) {
  if (o.risk) { const w = chips(o.risk.win, strikes), l = chips(o.risk.lose, strikes); return { odds: o.risk.odds, win: w.length ? w : ['fine'], lose: l.length ? l : ['nothing'] }; }
  const sure = chips({ ...o, time: 0 }, strikes); return sure.length ? { sure } : null;   // a sure option's time IS its price
}

// ── THE MACHINE (v3.20) ─────────────────────────────────────────────────────
// A run was always a state machine, but an implicit one: `phase` (dispatch,
// stop, halt, perk, end) plus the flags beside it (`fork`, `offer.brief`,
// `pending`), read in a precedence chain inside card(). It is named here, once:
// the eight states a card can be, what must be true in each, and where each may
// go next. card() switches on stateOf(); test/journey.mjs plays thousands of
// runs and holds every step to this table (and every state and transition in it
// to having been seen). Nothing here changes a rule: the same seed plays the
// same run, byte for byte, as before the table existed.
export const STATES = {
  dispatch: { card: 'a job is offered: take it, ask for another, or take it express',
    holds: s => !s.job && !!s.offer && !s.fork && !s.offer.brief, next: ['dispatch', 'detour', 'story', 'route', 'halt', 'end'] },
  fork:     { card: 'two jobs (or errands) at once, and a coin',
    holds: s => !s.job && s.fork?.length === 2, next: ['detour', 'story', 'route', 'halt', 'end'] },
  errand:   { card: "a mission's job: take it, slow, or express (or race her)",
    holds: s => !s.job && !!s.offer?.brief, next: ['story', 'route', 'halt', 'end'] },
  story:    { card: 'a story card at the stop, aboard or on foot',
    holds: s => !!s.job && !!s.pending?.card, next: ['route', 'halt', 'story', 'place', 'perk', 'dispatch', 'fork', 'errand', 'bag', 'plan', 'door', 'end'] },
  halt:     { card: 'a line is halted here: find another way, wait it out, or a taxi',
    holds: s => !!s.job && !!s.halt, next: ['route', 'story', 'place', 'perk', 'dispatch', 'fork', 'errand', 'bag', 'plan', 'door', 'end'] },
  route:    { card: 'where to go from this stop: two ways and a third',
    holds: s => !!s.job && Array.isArray(s.options), next: ['route', 'story', 'halt', 'detour', 'place', 'perk', 'dispatch', 'fork', 'errand', 'bag', 'plan', 'door', 'end'] },
  detour:   { card: 'an errand somewhere else, for money: no, yes, or all of it',
    holds: s => !!s.job && !!s.run.detours && !!s.detour && !s.detour.on && s.detour.to !== s.at, next: ['route', 'halt', 'story', 'place', 'plan', 'door', 'dispatch', 'perk', 'fork', 'errand', 'end'] },
  place:    { card: 'at the pin: take the money and go, stay for more, or risk the parcel',
    holds: s => !!s.job && !!s.detour?.on && s.at === s.detour.to, next: ['route', 'halt', 'dispatch', 'fork', 'plan', 'door', 'perk', 'errand', 'end'] },
  perk:     { card: 'between jobs: one of two perks, or the cash',
    holds: s => !s.job && s.perkOffer?.length === 2, next: ['dispatch', 'fork', 'errand', 'end'] },
  // (v5.0) a run with a bag: `perk`, `fork` and most of `dispatch` give way to these two
  bag:      { card: 'a thing for the bag: packed, drafted, won or bought',
    holds: s => !!s.bag && (!s.job || !!s.trip) && (s.bagOffer?.ids.length >= 2 || !!s.bagOffer && !!s.run.endless && s.strikes > 0), next: ['dispatch', 'plan', 'door', 'end'] },
  plan:     { card: 'pick a box: one near, one ordinary (or the kiosk), one that pays most and has least time',
    holds: s => !!s.bag && !s.job && s.plan?.length === 3, next: ['bag', 'plan', 'detour', 'story', 'route', 'halt', 'end'] },
  door:     { card: 'they open it: a thing, the money, or their story',
    holds: s => !!s.bag && !s.job && !!Box.DOORS[s.doorstep?.who], next: ['plan', 'dispatch', 'end'] },
  end:      { card: null, holds: () => true, next: [] },
};
// Which state a run is in: the precedence card() always had, written once.
export function stateOf(s) {
  if (s.phase === 'end') return 'end';
  if (['perk', 'detour', 'place', 'bag', 'plan', 'door'].includes(s.phase)) return s.phase;
  if (s.phase === 'dispatch') return s.fork ? 'fork' : s.offer?.brief ? 'errand' : 'dispatch';
  if (s.pending) return 'story';
  return s.phase === 'halt' ? 'halt' : 'route';
}
// What is wrong with a run, if anything: its state's own conditions, and the
// ones every state keeps (the clock, the counts, three buttons a card).
export function check(net, s) {
  const st = stateOf(s), bad = [];
  if (!STATES[st].holds(s)) bad.push(`${st}: its conditions do not hold`);
  if (!(s.clock >= 0 && s.clock <= shiftSecondsOf(s))) bad.push(`the clock is off the shift (${s.clock})`);
  if (jobIndex(s) > s.target + (s.run.detours ? 2 : 1) || s.late > s.done || s.strikes > s.late + (s.run.detours ? s.sold + s.lost : 0)) bad.push('the counts disagree');
  if ((s.phase === 'end') !== (st === 'end')) bad.push('end is not the end');
  const c = st === 'end' ? null : card(net, s);
  if (c && !(c.options.length === 3 || (st === 'route' && (isSealed(s) || c.options.length === 1 || s.run.trips)) || (st === 'door' && s.done >= s.target && c.options.length === 2) || (c.why === 'kiosk' && c.options.length === 2))) bad.push(`${st}: ${c.options.length} buttons`);
  if (c && c.options.some(o => !Number.isFinite(o.price) || (o.way && !isSealed(s) && !Number.isFinite(o.way.total)) || /Infinity|NaN/.test(`${o.label} ${JSON.stringify(o.stakes)}`))) bad.push(`${st}: a number that is not one`);
  if (c && new Set(c.options.map(o => o.label)).size !== c.options.length) bad.push(`${st}: the same button twice`);
  return bad;
}
const MOODS_FOR = { dispatch: 'info', halt: 'warning', route: 'info' };
// the third of a dispatch (v3.18): express — more money, less clock (special);
// with the rival, buy her a coffee and she lets it go (special)
export const EXPRESS = { fee: 1.5, clock: 0.7 }, SLOW = { fee: 0.8, clock: 1.3 }, COFFEE = 3, PERK_CASH = 8, COIN_CASH = 3;
const expressOf = s => s.run.express || EXPRESS;
// a job's clock: its best route, with the run's own room in it
const limitOf = (s, o, clock = 1) => Math.round(o.best * GRACE * (s.run.deadline || 1) * (s.mods?.deadline || 1) * clock * (s.run.ramp || 1) ** s.done);
// express with side tracks says both its numbers, as an errand does: the clock you
// would get, and the time to the drop as the city runs now
const expressWay = (net, s, o) => { if (!s.run.detours || o.sealed) return null; const limit = limitOf(s, o, expressOf(s).clock), total = goingTo(net, s, o.to, o.cargo).toGo(s.at); return { total, late: overBy(total, limit), direct: false, limit }; };
const thirdDispatch = (o, s, net) => o.rival ? { label: 'Buy her a coffee', price: 30, tier: 'special', stakes: { sure: [`−€${COFFEE}`, 'no race'] } }
  : (w => ({ label: 'Promise it faster', price: 0, tier: 'special', ...(w ? { way: w } : {}), stakes: { sure: [`€${Math.round(o.fee * expressOf(s).fee)}${s.run.detours ? ' or nothing' : ''}`, ...(w ? [`${Math.floor(w.limit / 60)} min clock`, `${mins(w.total)} to the drop`] : [`clock ×${expressOf(s).clock}`])] } }))(expressWay(net, s, o));
const eligible = (c, s) => c.options.filter(o => !o.needs || o.needs === s.job?.cargo).slice(0, 3);
// The card the run is showing now. Every card is the same shape: a mood, one
// line, and up to two buttons, each with its price in time and its stakes.
export function card(net, s) { const st = stateOf(s), c = cardFor(net, s, st); if (!c) return c; c.state = st;
  // (v6.0) which step of the job this is, in words (boxes.js STEPS), and which box: every card says both
  c.step ||= c.boss ? 'last' : ({ dispatch: 'pick', fork: 'pick', errand: 'pick', detour: 'favour', place: 'errand', halt: 'halt', perk: 'perk', story: s.pending?.thenArrive ? 'event' : 'stop', route: s.detour?.on ? 'errand' : 'way' })[st];
  c.nth = Math.min(s.target, jobIndex(s) + (st === 'door' ? 0 : 1)); c.of = s.run.endless ? null : s.target;
  if (c.kind === 'dispatch' && !c.fork) timed(net, s, c);
  // the shift's first job carries the kind of day it is (v3.23), above its line
  if ((st === 'dispatch' || st === 'fork' || st === 'plan') && s.done + s.sold + s.skips === 0 && !c.at) { const l = [dayLine(s.day), AREAS[s.area]?.line].filter(Boolean).join(' · ');
    if (l) { c.at = l; c.day = s.day; c.area = s.area; }
    if (s.run.rent) { c.at = `Moped rent −€${s.run.rent}`; c.day = 'moped'; } }
  return c; }
// an offer's buttons say how far it is and how long there is: the same two numbers whichever way you take it
function timed(net, s, c) { const o = s.offer, total = o.sealed ? null : goingTo(net, s, o.to, o.cargo).toGo(s.at);
  for (const x of c.options) { if (x.skip) continue; const k = /more time/.test(x.label) ? SLOW.clock : /faster/.test(x.label) ? expressOf(s).clock : 1, limit = Math.round(limitOf(s, o, k) * (o.boss === 'mayor' ? Bag.BOSSES.mayor.clock : 1));
    x.limit = limit; if (total != null) x.way = { total, late: overBy(total, limit), direct: false, limit }; } }
// The draft's third button (v3.24): a perk drawn for this shift, as a special,
// while one is left to take; else the cash
function perkThird(s) {
  // HARD LIFE has no cash to keep: the third is one more layer (seven of them, five choices: there is always a third)
  if (s.run.moped) { const left = LAYER_IDS.filter(p => !s.perks.includes(p) && !s.perkOffer.includes(p)), id = left[hashOf(`layer:${s.seed}:${s.done}`) % left.length]; return { label: PERKS[id].name, price: 0, perk: id, stakes: { sure: [PERKS[id].line] } }; }
  const id = (s.perksToday || []).find(p => !s.perks.includes(p) && !s.perkOffer?.includes(p));
  return id ? { label: PERKS[id].name, price: 0, perk: id, tier: 'special', stakes: { sure: [PERKS[id].line] } } : { label: 'Keep the cash', price: 0, stakes: { sure: [`+€${PERK_CASH}`] } };
}
function cardFor(net, s, st) {
  if (st === 'end') return null;
  if (st === 'bag') return bagCard(s);
  if (st === 'plan') return planCard(net, s);
  if (st === 'door') return doorCard(s);
  if (st === 'perk') return { kind: 'perk', mood: 'opportunity', text: s.run.moped ? `Job ${s.done} of ${s.target} done. Put something on.` : s.run.endless ? `Box ${s.done} delivered. Pick one for the rest of the shift.` : `Box ${s.done} of ${s.target} delivered. Pick one for the rest of the ${s.run.mission ? 'errand' : 'shift'}.`,
    options: [...s.perkOffer.map(id => ({ label: PERKS[id].name, price: 0, perk: id, stakes: { sure: [PERKS[id].line] } })), perkThird(s)] };
  if (st === 'fork') return { kind: 'dispatch', mood: MOODS_FOR.dispatch, text: s.run.mission ? 'Two errands for the next job. Pick one.' : 'Two boxes come in at once. Pick one.', mission: !!s.run.mission, fork: true,
    options: [...s.fork.map(o => ({ label: `${cargoWord(o.cargo)} → ${net.name(o.to)}`, price: 0, stakes: { sure: [`€${o.fee}`] } })), { label: 'Toss a coin', price: 0, tier: 'special', stakes: { sure: [`+€${COIN_CASH}`] } }] };
  if (st === 'errand') { const o = s.offer;
    return { kind: 'dispatch', mood: o.rival ? 'warning' : MOODS_FOR.dispatch, text: o.rival ? `${o.brief} The other courier wants it too.` : o.brief, fee: o.fee, mission: true, sealed: !!o.sealed, rival: !!o.rival,
      options: [{ label: o.rival ? 'Race her' : 'Take it', price: 0, stakes: o.rival ? { odds: `beat ${clockAt(s, s.clock + o.rival.eta)}`, win: [`€${o.fee} ×1.3`], lose: ['×0.6'] } : { sure: [`€${o.fee}`] } },
        { label: 'Ask for more time', price: 0, stakes: { sure: [`€${Math.round(o.fee * SLOW.fee)}`, `clock ×${SLOW.clock}`] } }, thirdDispatch(o, s, net)] }; }
  if (st === 'dispatch') { const o = s.offer;
    if (o.boss) { const B = Bag.BOSSES[o.boss], express = thirdDispatch(o, s, net);
      return { kind: 'dispatch', mood: 'warning', boss: o.boss, at: 'The last job', text: `${B.name[0]}, for ${net.name(o.to)}. ${B.rule[0]}`, fee: o.fee, rival: !!o.rival, options: o.rival
        ? [{ label: 'Race her', price: 0, stakes: { odds: `beat ${clockAt(s, s.clock + o.rival.eta)}`, win: [`€${o.fee} ×${Bag.RACE.won}`], lose: [`×${Bag.RACE.lost}`] } }, { label: 'Let her go first', price: 0, stakes: { sure: [`€${Math.round(o.fee * 0.6)}`] } }, express]
        : [{ label: 'Take it', price: 0, stakes: { sure: [`€${o.fee}`] } }, { label: 'Ask for more time', price: 0, stakes: { sure: [`€${Math.round(o.fee * SLOW.fee)}`, `clock ×${SLOW.clock}`] } }, express] }; }
    const base = o.sealed ? 'A box with no address, only a sticker.' : o.regular ? `${cargoWord(o.cargo)} for ${o.regular.name} at ${net.name(o.to)}.` : `${cargoWord(o.cargo)} for ${net.name(o.to)}.`;
    if (o.rival) return { kind: 'dispatch', mood: 'warning', text: `${base} The other courier wants it too.`, fee: o.fee, rival: true,
      options: [{ label: 'Race her', price: 0, stakes: { odds: `beat ${clockAt(s, s.clock + o.rival.eta)}`, win: [`€${o.fee} ×1.3`], lose: ['×0.6'] } }, { label: 'Let her have it', price: REROLL_S, skip: true, stakes: { sure: ['−0.1 ★'] } }, thirdDispatch(o, s, net)] };
    return { kind: 'dispatch', mood: MOODS_FOR.dispatch, text: base, fee: o.fee, sealed: !!o.sealed,
      options: [{ label: 'Take it', price: 0, stakes: { sure: [`€${o.fee}`] } }, { label: 'Ask for another', price: REROLL_S, skip: true, stakes: { sure: ['−0.1 ★'] } }, thirdDispatch(o, s, net)] }; }
  if (st === 'detour' || st === 'place') return detourCard(net, s, st);
  if (st === 'story') { const c = s.pending.card;
    return { kind: 'story', id: c.id, mood: c.mood || 'info', text: fill(s, c.text), where: c.where, tram: c.tram || null, sale: !!c.sale, ...(c.secret ? { secret: c.secret } : {}), ...(c.icon ? { icon: c.icon } : {}), ...(c.who ? { who: c.who } : {}), ...(c.box ? { box: c.box } : {}), ...(c.mob ? { mob: true } : {}), ...(c.police ? { police: true } : {}),
      options: eligible(c, s).map(o => ({ label: fill(s, o.label), price: o.time || 0, tier: o.tier || null, stakes: stakesOf(o, !!s.run.detours) })) }; }
  if (st === 'halt') { const h = s.halt;
    return { kind: 'halt', mood: MOODS_FOR.halt, cause: h.cause || null, text: h.cause === 'march' ? `A march on Mannerheimintie, by the Parliament House. The ${h.family} is halted.` : `The ${h.family} is halted.`, options: [{ label: 'Find another way', price: 0, stakes: null }, { label: 'Wait it out', price: round10(Math.max(0, h.until - s.clock)), stakes: null },
      ...(isSealed(s) ? [{ label: 'Walk to the next stop', price: 300, stakes: null }] : [(t => ({ label: optionLabel(net, t), price: t.price, hop: t, ...(waits(net, s, t) ? { mob: true } : {}), way: wayOf(s, t), tier: 'special', stakes: { sure: chips({ cash: t.cash }) } }))(lift(net, s, 'taxi'))])] }; }
  const opts = s.options || [];
  // nowhere this parcel may go from here (a dead end for its rules): the next
  // one is always a way on, so the card never strands the courier
  const options = opts.length ? opts.map(o => ({ label: optionLabel(net, o), price: o.price, hop: o, ...(waits(net, s, o) ? { mob: true } : {}), way: wayOf(s, o), ...(s.bag ? { bag: o.hops ? bagForTrip(s, o) : bagFor(s, o) } : {}), ...(o.hops ? { sky: skyFor(s, o.hops) } : {}), tier: o.tier || null, stakes: o.risk ? stakesOf(o) : o.cash ? { sure: chips({ cash: o.cash }) } : o.kind === 'moped' ? null : o.kind === 'bike' ? { sure: ['free'] } : o.kind === 'back' ? { sure: [`${mins(o.total)} to the drop`, `no €${s.detour.cut}`] } : null }))
    : [{ label: 'Wait for the next one', price: STUCK_S, way: wayOf(s, { to: null, total: STUCK_S + goingTo(net, s).after(s.at, STUCK_S) }), stakes: null }];
  const text = s.detour?.on && s.detour.fresh ? fill(s, detourOf(s).word) : s.detour?.on ? `${detourOf(s).short}: ${s.detour.toName}. Then ${s.job.toName}.` : s.job.sealed && !s.job.sealed.revealed ? `No address, only a sticker. Ride the ${s.job.sealed.family}.` : `How do you get to ${net.name(s.job.to)}?`;
  return { kind: 'route', mood: MOODS_FOR.route, at: net.name(s.at), text, options };
}
export const shady = job => !!job && (!!kindOf(job.contents) || ORGAN_SET.has(job.contents));   // what the police would keep
const ORGAN_SET = new Set(Object.values(ORGANS).flat().map(x => x[0]));
export const cargoWord = c => Box.BOX[c]?.word[0] || ({ 'hot food': 'Hot food', 'fresh food': 'Fresh food', 'market goods': 'Market goods' })[c] || 'A parcel';

// ── what a choice does ─────────────────────────────────────────────────────
// Returns what happened, for the screen to act out: a hop to ride or walk, a
// reveal (the line and its chips), a sale, a delivery, the end. The state is
// advanced in place.
// a card's words, filled in: what is inside, where it goes, which line
const fill = (s, t) => String(t || '').replace('{contents}', s.job?.contents || 'something').replace('{stop}', s.job?.toName || '').replace('{fam}', s.job?.sealed?.family || '')
  .replace('{place}', s.detour?.toName || '').replace('{cut}', s.detour?.cut ?? '').replace('{owe}', 2 * (s.detour?.cut || 0));
function say(s, line) {
  return fill(s, line === '@slip' ? pickOf(s, SLIPS) : line === '@soak' ? pickOf(s, SOAKS) : line || '');
}
export const isSealed = s => !!(s?.job?.sealed && !s.job.sealed.revealed);
// Apply an outcome; returns the reveal for the screen.
function apply(net, s, e, how, odds = null) {
  const r = { say: say(s, e.say), chips: chips(e, !!s.run.detours), how, odds }, had = s.score, at = s.clock;
  const did = lost => { r.did = { eur: s.score - had, secs: s.clock - at, lost }; return r; };   // what it came to, before the road goes on (v6.15)
  if (e.reveal && s.job) s.job.known = true;
  if (e.unseal && s.job?.sealed) s.job.sealed.revealed = true;
  if (e.pay != null && s.job) s.job.mult = Math.round(s.job.mult * e.pay * 1000) / 1000;
  if (e.cash) s.score = owed(s, s.score + e.cash);
  if (e.cold) s.chill = Math.max(0, Math.min(s.coldMax - 1, s.chill + e.cold));   // a card never sends you indoors: only a ride does, and its button says so
  if (e.time) { s.log.push({ at: s.clock, kind: 'outcome', label: r.say, price: e.time }); advance(s, e.time); }   // the log stays the whole clock
  if (e.sell != null && s.job) {
    // the job is gone, and DISPATCH HEARS: every fee after this one is ×0.85 —
    // without it a sale was free money on any clock with room in it
    s.score += e.sell; s.sold++; s.streak = 0; if (s.run.detours) strike(s); else s.trust = Math.round(s.trust * SALE_TRUST * 1000) / 1000;   // on a run with side tracks a sold parcel is a strike instead
    s.seen.push({ contents: s.job.contents, how: 'sold' }); r.sold = { contents: s.job.contents, cash: e.sell, trust: s.trust };
    s.job = null; s.options = null; if (s.run.detours) s.detour = null; if (s.phase !== 'end') (s.bag ? boxes : dispatch)(net, s);
  }
  if (e.lost && s.job && s.mods.found) { s.mods.found = 0; r.say = FOUND; r.chips = ['parcel back']; r.found = true; return did(false); }   // the dog's nose, once
  if (e.lost && s.job) {                                   // the parcel is gone, and the job with it
    s.lost++; s.streak = 0; s.seen.push({ contents: s.job.contents, how: 'lost' }); r.lost = { contents: s.job.contents };
    s.job = null; s.detour = null; s.options = null; if (s.phase !== 'end') { strike(s); if (s.phase !== 'end') (s.bag ? boxes : dispatch)(net, s); }
  }
  return did(!!r.lost);
}
const roll = (s, o, more = 0) => { const win = rand(s) < Math.min(0.95, (ODDS[o.risk.odds] ?? 0.5) + (s.mods?.luck || 0) + more); return { e: win ? o.risk.win : o.risk.lose, how: win ? 'win' : 'lose' }; };

// Every step says where it was (v4.0): `node`, `to` when it moved, and on the few
// steps where something happened a `mark`, which is what THE SHIFT AS A LINE draws
// (lineOf). Nothing in the run reads them back.
export function choose(net, s, i) {
  const node = s.at, n = s.log.length, was = s.detour, had = s.score, out = step(net, s, i), e = s.log[n], opt0 = e?.price, fell = out.delivered || (out.reveal?.lost && { how: 'lost' }) || (out.reveal?.sold && { how: 'sold' });
  // (v4.2) a job over is a review: the stars are for what the customer could see
  if (fell) { out.review = { ...fell, stars: starsOf(fell) }; s.reviews.push({ stars: out.review.stars, ...(fell.late ? { late: true } : {}), ...(fell.how ? { how: fell.how } : {}) }); }
  if (e && out.reveal?.did) { const d = out.reveal.did; e.did = { eur: d.eur, secs: d.secs + (opt0 || 0), lost: d.lost }; }
  if (e) { e.node = node; if (s.at !== node) e.to = s.at; if (out.path?.length > 1) e.path = out.path;
    const d = out.delivered, r = out.reveal, side = was && out.detour, mark = d ? { how: d.late ? 'late' : 'ok', eur: d.pay } : r?.lost ? { how: 'lost' } : r?.sold ? { how: 'sold', eur: r.sold.cash }
      : side === 'there' ? { how: 'there', eur: s.score - had } : side === 'back' ? { how: 'back' } : side === 'no' && was.fits ? { how: 'missed' } : null;
    if (mark) e.mark = { ...mark, ...(side ? { id: was.id, place: was.to } : {}) }; }
  return out;
}
// The shift as a line: the stops in order, each hop once, and the marks on it. A
// `missed` mark is off the line, at the place that would have fitted the clock.
export function lineOf(s) {
  const stops = [], marks = [];
  for (const e of s.log) { if (!e.node) continue; if (stops.at(-1) !== e.node) stops.push(e.node); if (e.path) stops.push(...e.path); else if (e.to) stops.push(e.to);
    if (e.mark) marks.push({ ...e.mark, at: e.at, node: e.mark.how === 'missed' ? e.mark.place : e.to || e.node }); }
  return { stops, marks };
}
// WHAT YOUR CHOICES CAME TO (v6.15; owner: "more clear goals and impacts"): the one that paid best, a thing you chose for
// the bag as much as an answer you gave; and the one that cost most: a lost box, a late one, then euros, then minutes
// (a minute and a half or more, or it is not worth a line)
export function callsOf(s, name = id => id) {
  const said = s.log.filter(e => e.did).map(e => ({ label: e.label, ...e.did }));
  const things = (s.bag || []).map(id => ({ label: Bag.ITEMS[id].name[0], eur: s.bagEur?.[id] || 0, secs: 0, thing: id }));
  const late = s.log.filter(e => e.mark?.how === 'late').map(e => ({ late: name(e.to || e.node), eur: 0, secs: 0, none: !e.mark.eur }));
  const weigh = d => (d.lost ? 1000 : d.late ? 500 : 0) + Math.max(0, -d.eur) * 6 + (d.eur > 0 ? 0 : d.secs / 10);
  const best = [...said, ...things].reduce((a, d) => (d.eur > 0 && !d.lost && d.eur > (a?.eur || 0) ? d : a), null);
  const worst = [...said, ...late].filter(d => d.lost || d.late || d.eur < 0 || (d.secs >= 90 && d.eur <= 0)).reduce((a, d) => (!a || weigh(d) > weigh(a) ? d : a), null);
  return { best, worst };
}
// a job taken: its fee, its clock, and the first moment of it
function takeJob(net, s, out, { fee = 1, clock = 1, all = false, limit = null } = {}) {
  s.job = { ...s.offer, fee: Math.round(s.offer.fee * fee), startedAt: s.clock, limit: limit ?? limitOf(s, s.offer, clock), mult: 1, known: false, toName: net.name(s.offer.to), ...(all ? { express: true } : {}) }; s.offer = null;
  if (!s.job.rival) delete s.job.rival;
  if (s.job.rival) s.job.rival.until = s.clock + s.job.rival.eta;
  if (s.bag) { s.job.rides = 0; s.job.hops = 0; if (out.express) s.job.hot = true; if (s.job.boss) s.boss.gone = true; if (s.job.boss === 'mayor') s.job.limit = Math.round(s.job.limit * Bag.BOSSES.mayor.clock); }
  return nextMoment(net, s, out, 'stop');
}
function step(net, s, i) {
  const c = card(net, s); if (!c) return { error: 'the run is over' };
  const opt = c.options[i]; if (!opt) return { error: 'no such option' };
  const out = { kind: c.kind, price: opt.price, label: opt.label };
  s.log.push({ at: s.clock, kind: c.kind, label: opt.label, price: opt.price });
  if (c.kind === 'bag') { const why = s.bagOffer.why;
    if (opt.cost) { s.score -= opt.cost; out.cost = opt.cost; }
    if (opt.thing) take(s, out, opt.thing);
    else if (opt.coffee) { s.strikes--; s.coffees = (s.coffees || 0) + 1; out.coffee = true; }
    out.why = why; s.bagOffer = null;
    if (s.trip) return travel(net, s, out);
    if (why === 'kiosk') { s.phase = 'plan'; s.shop = false; } else boxes(net, s);
    return out; }
  if (c.kind === 'plan') {
    if (opt.kiosk) { out.kiosk = true; if (!openBag(s, 'kiosk')) s.shop = false; return out; }
    const o = s.plan[i], limit = clockFor(s, o); s.offer = o; s.plan = null; s.extra = 0; if (o.edge) s.longer = (s.longer || 0) + Box.EDGE.more; out.kind = 'dispatch'; out.box = o.size; return takeJob(net, s, out, { limit }); }
  if (c.kind === 'door') return atTheDoor(net, s, out, opt);
  if (c.kind === 'dispatch') {
    // a fork chosen: that errand is the job, and its event takes the job's card slot
    let fee = 1, clock = 1;
    if (c.fork) { const k = i === 2 ? Math.floor(rand(s) * 2) : i;   // a coin tossed: one of the two, and a coin's worth
      if (i === 2) { s.score += COIN_CASH; out.coin = k; }
      s.offer = s.fork[k]; s.fork = null; if (s.offer.step) { const ok = cardsOf(s.offer.step, s); if (ok.length) slot(s, pickOf(s, ok), s.done + s.sold); } i = 0; }
    if (c.boss && i === 1) { if (s.offer.rival) { fee = 0.6; s.offer = { ...s.offer, rival: null }; } else { fee = SLOW.fee; clock = SLOW.clock; out.slow = true; } }   // the last job is not skipped
    else if (i === 1 && !c.mission) { s.skips++; s.log.at(-1).skip = true; if (s.offer.rival) s.yielded = true;   // (v3.31) she has it: no more race this shift
      advance(s, REROLL_S); if (s.phase !== 'end') dispatch(net, s, s.offer.to); return out; }
    if (i === 1 && !c.boss) { fee = SLOW.fee; clock = SLOW.clock; out.slow = true; }   // a mission's errand, taken slow
    if (i === 2 && s.offer.rival) { advance(s, opt.price); s.score = Math.max(0, s.score - COFFEE); s.offer = { ...s.offer, rival: null }; out.coffee = true; if (s.phase === 'end') return out; }
    else if (i === 2) { fee = expressOf(s).fee; clock = expressOf(s).clock; out.express = true; }
    return takeJob(net, s, out, { fee, clock, all: !!(s.run.detours && out.express) });
  }
  if (c.state === 'detour') return answerOffer(net, s, out, i);
  if (c.state === 'place') { const o = placeOptions(s)[i];
    advance(s, opt.price); if (s.phase === 'end') return out;
    const { e, how } = o.risk ? roll(s, o) : { e: { ...o, time: 0 }, how: 'sure' }, d = detourOf(s);
    // they know you now, however it goes; the first time, what they open is yours
    if (opensNew(s, d)) out.opened = d.opens.perk ? { perk: d.opens.perk, name: PERKS[d.opens.perk].name } : { detour: d.opens.detour, name: errandName(d.opens.detour) };
    s.met[d.id] = (s.met[d.id] || 0) + 1; s.keep.met = { ...s.met }; s.cold = s.cold.filter(x => x !== d.id); s.keep.cold = [...s.cold];
    out.reveal = apply(net, s, e, how, o.risk?.odds || null); out.detour = 'there'; earn(s, out, { on: 'errand' }); if (o.risk && how === 'win') earn(s, out, { on: 'win' });
    s.detour = null;                                       // the pin goes out; the drop is next
    if (s.failed) { out.end = true; out.failed = true; }
    if (s.job && s.run.trips) { s.phase = 'stop'; return onward(net, s, out, s.job.to); }
    return s.job ? nextMoment(net, s, out, 'stop', true) : out; }
  if (c.kind === 'story') { const p = s.pending, o = eligible(p.card, s)[i];
    s.pending = null; if (p.card.is && s.job) s.job.contents = p.card.is; advance(s, opt.price);
    const { e, how } = o.risk ? roll(s, o) : { e: { ...o, time: 0 }, how: 'sure' };
    out.reveal = apply(net, s, e, how, o.risk?.odds || null); if (!s.failed) { earn(s, out, { on: 'people' }); if (o.risk && how === 'win') earn(s, out, { on: 'win' }); }
    // what the city remembers: across runs (`keep`), and for the rest of this
    // one (`set`: its callback takes the next job's card slot)
    Object.assign(s.keep, p.card.keep || {}, o.keep || {});
    if (o.set && callbackOf(o.set) && !s.flags.has(o.set)) { s.flags.add(o.set); const j = jobIndex(s) + 1;
      if (j < s.target && !s.deck.some(d => d.job === j && d.card.arc && !s.used.has(d.card.id))) slot(s, callbackOf(o.set), j); }   // an arc step keeps its slot
    // a secret (v4.4): looked into, it is told on the fourth job, clear of the long one; told, it is known for good
    if (o.looks) s.deck.unshift({ card: truthCard(o.looks), job: Math.min(Math.max(3, jobIndex(s) + 1), s.target - 1) });
    if (p.card.secret?.step) { const { id, step } = p.card.secret, was = knownOf(s.secrets); s.secrets[id] = Math.max(s.secrets[id] | 0, step); s.keep.secrets = { ...s.secrets };
      if (knownOf(s.secrets) > was) out.secret = { id, known: knownOf(s.secrets) }; }
    if (p.card.police && out.reveal.lost) out.reveal.busted = true;
    if (p.card.mob && s.mob) lose(net, s);
    if (s.failed) { out.end = true; out.failed = true; }
    if (s.phase === 'end') return out;
    if (out.reveal.sold || out.reveal.lost) return out;    // the job went with the buyer, or with the police: the next dispatch is up
    if (s.run.trips) return s.trip ? travel(net, s, out) : arrive(net, s, out);
    if (p.thenArrive) return arrive(net, s, out);
    return nextMoment(net, s, out, 'stop', true); }
  if (c.kind === 'perk') { const id = opt.perk; if (id) { s.perks.push(id); PERKS[id].apply(s); out.perk = id; } else { out.cash = PERK_CASH; s.score += out.cash; }
    s.perkOffer = null; dispatch(net, s); return out; }
  if (c.kind === 'halt' && s.run.trips) { s.haltSeen = true; s.phase = 'stop';
    if (i === 1) { advance(s, opt.price); s.halt.lifted = true; return travel(net, s, out); }
    if (i === 2) { s.trip = { hops: opt.hop ? [opt.hop] : legsTo(net, s, s.at, s.job.to) || [lift(net, s, 'taxi')], i: 0, thing: null }; return travel(net, s, out); }
    s.trip = null; return nextMoment(net, s, out, 'stop', true); }
  if (c.kind === 'halt') { s.haltSeen = true; if (i === 1) { advance(s, opt.price); s.halt.lifted = true; }
    if (i === 2 && !opt.hop) advance(s, opt.price);
    if (i !== 2 || !opt.hop) return nextMoment(net, s, out, 'stop', true); }
  if (s.run.trips) { if (opt.hop?.hops?.length) return depart(net, s, out, opt.hop.hops); advance(s, opt.price); if (s.halt) s.halt.lifted = true; return nextMoment(net, s, out, 'stop', true); }
  // a hop (or, with nowhere to go, the wait for one)
  const hop = opt.hop, mob = !!s.mob && waits(net, s, hop || { price: opt.price });
  if (hop?.kind === 'back') { turnCold(s); out.reveal = { say: fill(s, detourOf(s).back), chips: [], how: 'sure', odds: null }; s.detour = null; out.detour = 'back'; return nextMoment(net, s, out, 'stop', true); }
  if (!hop || hop.kind === 'wait') { advance(s, opt.price); if (s.phase !== 'end' && mob) return among(s, out, false); return nextMoment(net, s, out, 'stop', true); }
  // a tram ride is drawn a model — LOOK ONLY (signed off): it rides the same
  const model = hop.kind === 'ride' && hop.line.mode === 'tram' ? (() => { let r = rand(s) * 100; for (const t of TRAMS) { r -= t.w; if (r < 0) return t.id; } return TRAMS[0].id; })() : hop.kind === 'ride' ? 'metro' : null;
  s.hop = { kind: hop.kind, from: s.at, to: hop.to, model, line: hop.line ? { id: hop.line.id, label: hop.line.label, mode: hop.line.mode, family: hop.line.family, sourceId: hop.line.sourceId, nodes: hop.line.nodes, i: hop.i, k: hop.k } : null, price: hop.price, full: !!hop.full };
  out.hop = s.hop;
  // the sealed label makes sense aboard the right line (ACT1.md §11)
  if (isSealed(s) && hop.line?.family === s.job.sealed.family) { s.job.sealed.revealed = true; out.unsealed = { family: hop.line.family, stop: s.job.toName }; }
  if (hop.kind === 'moped') { s.chill = hop.chill; Object.assign(s.hop, { way: hop.way, warm: hop.warm, indoors: hop.indoors }); if (hop.indoors) out.indoors = INDOORS.en; }
  if (hop.cash) s.score = Math.max(0, s.score + hop.cash);   // a taxi is paid for
  if (s.bag) { const e = wayEvent(s, hop), cut = layer(s, hop); if (e) { earn(s, out, e); s.job.hops++; if (hop.kind === 'ride') s.job.rides++; } if (cut) { s.job.fee -= cut; out.layer = cut; } }
  advance(s, hop.price); if (s.phase === 'end') return out;
  if (s.mob) s.mob = { ...walked(net, s.mob, s.clock, aim(s)), here: mob };
  s.at = hop.to; if (s.detour?.on) s.detour.hops++;
  // the weather's stakes on a walk land on the way
  if (hop.risk && !s.mods?.dry) { const { e, how } = roll(s, hop); out.reveal = apply(net, s, e, how, hop.risk.odds); if (how === 'win') earn(s, out, { on: 'win' }); if (s.phase === 'end') return out; }
  // a card that happens aboard (or on foot) plays out before the doors open
  const where = hop.kind === 'walk' ? 'walking' : 'aboard', due = hop.kind === 'moped' ? dueCard(s, 'road') : hop.kind === 'walk' || hop.kind === 'ride' ? dueCard(s, where) || onTheWay(s, where) : null;   // a lift is too quick for a story
  if (due) { s.pending = { card: due.card, thenArrive: true }; s.used.add(due.card.id); s.job.met = true; out.story = true; return out; }
  return arrive(net, s, out);
}

// The zombies (v4.5): they are met before anything else that waits at the stop, the drop too
function among(s, out, thenArrive) {
  const card = whoNow(s); s.mob = { ...s.mob, at: s.at, here: false }; s.pending = { card, thenArrive }; s.used.add(card.id); s.phase = 'stop'; out.mob = true;
  const d = s.deck.find(x => x.job >= jobIndex(s) && !s.used.has(x.card.id) && !x.card.arc && !x.card.sealed && !Object.values(CALLBACKS).includes(x.card)); if (d) s.used.add(d.card.id);   // and they are the job's card: a night is as long as it was
  return out;
}
// from here to somewhere else by the best way, nothing asked: to the pin of a favour, and on from it
function onward(net, s, out, to) { s.trip = { hops: legsTo(net, s, s.at, to) || [{ ...lift(net, s, 'taxi'), to, cash: 0 }], i: 0, thing: null }; return travel(net, s, out); }
function arrive(net, s, out) {
  if (s.phase === 'end') return out;
  if (s.mob?.here) return among(s, out, true);
  if (s.detour?.on && s.at === s.detour.to) { s.phase = 'place'; return out; }
  if (s.at === s.job.to) { if (s.detour) s.detour = null;
    const took = s.clock - s.job.startedAt, late = took > s.job.limit;
    let pay = s.job.fee;
    if (late) { s.late++; s.streak = 0; pay *= s.job.express ? 0 : 0.5; }   // express on a run with detours is all or nothing
    else { s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); if (!s.run.pay) pay *= 1 + 0.25 * Math.min(4, s.streak - 1); }
    pay = pay * s.job.mult; const row = !late && !s.run.pay && s.streak > 1 ? { n: s.streak, eur: Math.round(pay - s.job.fee * s.job.mult) } : null;
    // the race (the rival), the regular's tip and standing, the sealed note
    let race = null, tip = 0;
    if (s.job.rival) { race = s.clock <= s.job.rival.until ? 'won' : 'lost'; pay *= s.job.boss ? Bag.RACE[race] : race === 'won' ? 1.3 : 0.6; }
    if (s.job.regular) { const id = s.job.regular.id, st = standingOf(s.standing, id); tip = late ? 0 : tipFor(s.job.fee, st);
      s.standing[id] = Math.max(0, Math.min(MAX_STANDING, st + (late ? -1 : 1))); s.keep.regulars = { ...(s.keep.regulars || {}), [id]: s.standing[id] }; }
    if (s.job.sealed) s.keep.notes = (s.keep.notes || 0) + 1;
    if (s.mods?.tip) tip += s.mods.tip;
    pay = Math.max(0, Math.round(pay)) + tip;
    if (s.run.moped) s.been = [...(s.been || []), s.at];
    s.score += pay; s.done++; s.results.push(late ? 'late' : 'ok'); s.seen.push({ contents: s.job.contents, how: 'delivered' });
    out.delivered = { to: s.job.to, late, over: Math.max(0, took - s.job.limit), took, pay, contents: s.job.contents, mult: s.job.mult, race, eta: s.job.rival?.eta ?? null, tip, regular: s.job.regular?.name || null, sealed: !!s.job.sealed, row };
    const { size, boss } = s.job, big = size === 'big', won = !late && race !== 'lost';
    if (s.bag) { const e = { on: 'drop', late, left: s.job.limit - took, hot: !!(s.job.hot || big || race), nth: s.done, strikes: s.strikes, stars: starsOf(out.delivered) }, at = out.bag?.length || 0, n = earn(s, out, e); if (n) { out.delivered.bag = n; out.delivered.pops = out.bag.splice(at); }
      if (boss) { s.boss.beat = won; out.delivered.boss = boss; out.delivered.beat = won; } }
    if (s.halt && s.halt.startDone != null && s.done >= s.halt.startDone + s.halt.recoverJobs) s.halt.lifted = true;
    s.job = null;
    // strikes: an errand someone waits on is lost on the second late drop (a run
    // that names `strikes` keeps its own count)
    const maxStrikes = strikesOf(s.run);
    if (maxStrikes && late && ++s.strikes >= maxStrikes) { s.phase = 'end'; s.failed = true; out.end = true; out.failed = true; out.delivered.strike = s.strikes; return out; }
    if (maxStrikes && late) out.delivered.strike = s.strikes;
    if (s.bag && (s.done < s.target || s.run.trips)) out.delivered.door = !late;
    if (s.done >= s.target && !(s.bag && s.run.trips && !late)) { s.phase = 'end'; out.end = true; return out; }
    if (s.bag) { s.doors.push(s.at); if (late) boxes(net, s); else openDoor(net, s, { size: size || 'normal', stop: s.at, contents: out.delivered.contents }); return out; }
    // between a mission's jobs, the draft: two of the pool you do not have yet
    if (s.run.mission || s.run.perks) { const pool = [...new Set([...(s.run.perkPool || perkPool(0)), ...openedPerks(s.met)])].filter(p => !s.perks.includes(p));
      // (v3.30) a trade-off the long shift opened is never the first button beside a plain perk:
      // whoever taps the first thing takes the plain one (the sort is stable, so two of a kind keep their order)
      if (pool.length >= 2) { const a = pickOf(s, pool), b = pickOf(s, pool.filter(p => p !== a)); s.perkOffer = [a, b].sort((x, y) => (PERKS[x].drawn ? 1 : 0) - (PERKS[y].drawn ? 1 : 0)); s.phase = 'perk'; return out; } }
    dispatch(net, s); return out;
  }
  return nextMoment(net, s, out, 'stop');
}

// What the courier meets next at a stop: a halt, a story card, or the choice.
function nextMoment(net, s, out, phase, skipStory = false) {
  if (s.phase === 'end') return out;
  s.phase = phase;
  if (s.run.trips) { s.options = tripOptions(net, s); return out; }
  // they catch up with you where you stand, unless a secret is about to be told
  if (s.mob && s.job) { const m = walked(net, s.mob, s.clock, aim(s)); if (m.at !== s.at) s.mob = m; else if (!skipStory && !dueCard(s, 'stop')?.card.secret) return among(s, out, false); }
  // a job taken: is there somebody with an errand? They take the card slot of the job.
  // (v4.4: not on the job where a secret is told; that comes first)
  if (s.run.detours && !s.detour && out.kind === 'dispatch' && !/^truth-/.test(dueCard(s, 'stop')?.card.id)) { s.detour = detourOffer(net, s);
    if (s.detour) { s.errands--; s.used.add(s.detour.id); const d = s.deck.find(x => x.job === jobIndex(s) && !s.used.has(x.card.id) && !x.card.arc && !Object.values(CALLBACKS).includes(x.card)); if (d) s.used.add(d.card.id);
      s.phase = 'detour'; return out; } }
  if (s.halt && !s.halt.lifted && s.halt.startDone == null && s.clock >= s.halt.from) s.halt.startDone = s.done;
  if (s.halt && !s.haltSeen && halted(s, s.halt.family) && (net.at.get(s.at) || []).some(l => l.family === s.halt.family)) { s.phase = 'halt'; return out; }
  if (!skipStory && !(s.bag && out.kind === 'dispatch' && !owns(dueCard(s, 'stop')))) { const due = dueCard(s, 'stop'); if (due) { if (s.bag) s.job.met = true; s.pending = { card: due.card.police ? policeCard(shady(s.job)) : due.card }; s.used.add(due.card.id); return out; } }
  s.options = routeOptions(net, s); lastWord(s);
  return out;
}

// The n-th story card belongs to the n-th job and happens at the first moment
// of that job whose place is its own (a stop, aboard, on foot) and whose
// parcel it wants; a card that needs a job waits until there is one.
// (v6.0; owner: "it's also a lot about what can happen while traveling the city") on a run of boxes something happens on
// the way of every one of them, and once: the job's own card if this is its place, or if it waits at the change ahead,
// else one of the written ones for a ride or a walk, else one made up on the spot. Only what is a story of its own
// (a step of an arc, a sealed box, somebody you helped) still stops you before you have left.
const owns = d => !!d && !!(d.card.arc || d.card.sealed || CALLBACK_CARDS.has(d.card));
const CALLBACK_CARDS = new Set([...Object.values(CALLBACKS), ...Object.values(MISSION_CALLBACKS)]);
function onTheWay(s, place) {
  if (!s.bag || !s.job || s.job.met || (s.at !== s.job.to && dueCard(s, 'stop'))) return null;
  const tones = s.run.tones || { fun: 1 }, h = hashOf(`way:${s.seed}:${jobIndex(s)}`), fits = c => c.where === place && !c.sale && !c.arc && !s.used.has(c.id) && !s.deck.some(d => d.card.id === c.id) && (!c.weather || c.weather.includes(s.weather)) && (!c.cargo || c.cargo.includes(s.job.cargo)) && c.tone.some(t => tones[t]);
  const written = h % 2 ? CARDS.filter(fits) : [], made = () => makeCard(`${s.seed}:${jobIndex(s)}:way`, { places: [place], weather: s.weather, tones, boost: DAYS[s.day]?.boost }, [...s.used].map(id => /^m:[^.]+\.([^.]+)/.exec(id)?.[1]).filter(Boolean));
  const card = written.length ? written[(h >>> 3) % written.length] : made(); return card && !s.used.has(card.id) ? { card } : null;
}
function dueCard(s, place) {
  if (s.bag && s.job?.met) return s.deck.find(d => !s.used.has(d.card.id) && d.job <= jobIndex(s) && owns(d) && (d.card.where === place || d.card.where === 'any') && (!d.card.sealed || isSealed(s))) || null;
  return s.deck.find(d => !s.used.has(d.card.id) && d.job <= jobIndex(s) && s.job && (d.card.where === place || d.card.where === 'any') && (!d.card.sealed || isSealed(s))
    && (!d.card.police || (!isSealed(s) && !s.job.rival && (shady(s.job) || jobIndex(s) >= s.target - 1)))
    && (!d.card.cargo || d.card.cargo.includes(s.job.cargo))) || null;
}

function advance(s, sec) { const end = shiftSecondsOf(s); s.clock += sec; if (s.clock >= end) { s.clock = end; s.phase = 'end'; } }

// ── reading the run ────────────────────────────────────────────────────────
// struck out is not complete, even when the strike was the last drop
export const complete = s => s.done >= s.target && !s.failed;
export const timeLeft = s => s.job ? s.job.limit - (s.clock - s.job.startedAt) : null;
export function clockAt(s, sec) { const m = (s.run.startHour ?? 7) * 60 + Math.floor(sec / 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
export function clockLabel(s) { const m = (s.run.startHour ?? 7) * 60 + Math.floor(s.clock / 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
// Where a line goes from a stop, for the sign over the door: its last stop that way.
export function terminus(net, hop) { const l = hop.line; if (!l) return null; return net.name(l.nodes[hop.line.k > hop.line.i ? l.nodes.length - 1 : 0]); }
