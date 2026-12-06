// daily-rooms.mjs — chooses TODAY'S ROOM for a run of days, offline, and writes levels/daily.json (v166; the
// owner's "A", 2 Dec 2026; plan docs/CHALLENGES_AND_PROGRESSION.md §3.2). The game never draws a day: it reads it.
//
// A day is a campaign room (not a boss room, not THE CORE's gauntlet) plus ONE twist it does not already have
// (js/sim/daily.js TWISTS: another world's rule, a score mutator, a mod), in the look that goes with the twist.
// The week has a shape (the plan's "roller coaster in small"): Monday and Tuesday draw from the gentlest third
// of the rooms by `plan.d`, Wednesday and Thursday the middle third, Friday and Saturday the hardest, and Sunday
// is the showcase, a room whose floor is a shape or moves. No room comes back within 14 days, and no twist two
// days running.
//
// A candidate is KEPT only where the bots pass it (scripts/room-tiers.mjs's play, both orientations):
//   - the average bot gets through at least half the time, sideways AND upright (room-tiers' rule for a room
//     that is tiered, not reported), and its lines are drawn from the three skills, each the lower of the two
//     orientations (v157);
//   - the room's strategy still pays (scripts/strategy.mjs's verdict, owner 20 Nov: "a strategy followed is
//     optimizing"): the sharp or the average bot does clearly worse with the room's strategies switched off.
// A rejected candidate is printed with why; the next one in the day's own order is tried.
//
//   node scripts/daily-rooms.mjs --from 2026-12-07 --days 120            write levels/daily.json
//   node scripts/daily-rooms.mjs --from 2026-12-07 --days 7 --dry        print, write nothing
//   options: --seeds 16 (a skill an orientation), --strategy-seeds 12, --keep (keep the days already in the file)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createWorld, step } from '../js/sim/world.js?v=166';
import { TUNING as T } from '../js/tuning.js?v=166';
import { rooms } from '../js/sim/director/campaign.js?v=166';
import { dailySeed } from '../js/sim/rng.js?v=166';
import { TWISTS, shaped, dailyLevel } from '../js/sim/daily.js?v=166';
import { SKILLS, LINE_SKILLS, prng, think } from './bot.mjs';
import { scoreLines } from './lines.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const FROM = opt('--from', new Date().toISOString().slice(0, 10)), DAYS = +opt('--days', 7);
const SEEDS = +opt('--seeds', 16), SSEEDS = +opt('--strategy-seeds', 12), DRY = args.includes('--dry');
const OUT = new URL('../levels/daily.json', import.meta.url);
const dt = T.sim.dt;
const level = (id) => JSON.parse(readFileSync(new URL(`../levels/${id}.json`, import.meta.url), 'utf8'));

// the rooms a day may be built on, with their campaign world's rule and look
const POOL = rooms().map((r) => {
  const L = level(r.id), WD = T.campaign.worlds[r.world];
  return { id: r.id, world: r.world, L, d: L.plan.d, rule: WD.rule, look: r.look ?? WD.look, shaped: shaped(L) };
}).filter((b) => b.L.goal.type !== 'boss' && b.L.goal.type !== 'gauntlet');
const byD = [...POOL].sort((a, b) => a.d - b.d || a.id.localeCompare(b.id)), third = Math.ceil(byD.length / 3);
const BAND = { low: byD.slice(0, third), mid: byD.slice(third, 2 * third), high: byD.slice(2 * third), show: POOL.filter((b) => b.shaped) };
const bandOfDay = (wd) => (wd === 0 ? 'show' : wd <= 2 ? 'low' : wd <= 4 ? 'mid' : 'high');   // 0 Sunday … 6 Saturday

// the twists a room can take: not the rule it already has, no second mutator or mod of its own kind
function twistsFor(b) {
  return Object.keys(TWISTS).filter((k) => {
    const X = TWISTS[k];
    if (X.rule) return X.rule !== b.rule;
    if (X.mutator) return !(b.L.score?.mutators?.length);
    if (X.mods) return !b.L.mods;
    return false;
  });
}
const lookFor = (b, twist) => { const X = TWISTS[twist]; return X.rule ? (b.shaped ? 'grid' : X.look) : b.look; };

function play(L, world, seed, K, turn) {
  const w = createWorld({ seed, mode: 'campaign', room: { id: L.id, world, level: L, turn } });
  const mem = { quarry: null, lineup: null, seen: new WeakMap(), rnd: prng(seed * 31 + 7) };
  if (L.goal?.kind) mem.quarry = T.campaign.kinds[L.goal.kind] ?? L.goal.kind;
  let end = null, held = null;
  for (let i = 0; i < (L.duration + 3) / dt && !end; i++) {
    if (i % K.every === 0 || !held) held = think(w, mem, K); else held = { ...held, dash: false };
    step(w, held);
    end = w.events.find((e) => e.type === 'roomEnd') ?? null;
  }
  return end ?? { outcome: 'stuck', score: 0 };
}
const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };

// room-tiers' lines, both orientations, each the lower; null when the average bot gets through under half the time
function lines(L, world) {
  const one = (turn) => {
    const by = {};
    for (const k of LINE_SKILLS) { const rs = Array.from({ length: SEEDS }, (_, i) => play(L, world, 101 + i * 7, SKILLS[k], turn)); by[k] = { pass: rs.filter((e) => e.outcome === 'clear').length / rs.length, vs: rs.filter((e) => e.outcome === 'clear').map((e) => e.score) }; }
    return { by, tiers: by.average.pass >= 0.5 ? scoreLines({ sharp: by.sharp.vs, average: by.average.vs, rough: by.rough.vs }, { seeds: SEEDS }) : null };
  };
  const a = one(false), b = one(true);
  const pass = Object.fromEntries(LINE_SKILLS.map((k) => [k, Math.min(a.by[k].pass, b.by[k].pass)]));
  if (!a.tiers || !b.tiers) return { tiers: null, pass };
  const lo = { S: Math.min(a.tiers.S, b.tiers.S), A: Math.min(a.tiers.A, b.tiers.A), B: Math.min(a.tiers.B, b.tiers.B), C: Math.min(a.tiers.C, b.tiers.C) };
  for (const [hi, l] of [['S', 'A'], ['A', 'B'], ['B', 'C']]) if (lo[l] >= lo[hi]) lo[l] = Math.round(lo[hi] * 0.9);
  return { tiers: lo, pass };
}
// strategy.mjs's verdict: the strategy pays the sharp or the average player
function strategyPays(L, world) {
  const S = L.plan?.strategy ?? [];
  if (!S.length) return { pays: true, why: 'no strategy' };
  const without = (skill) => { const K = { ...SKILLS[skill], off: new Set(S) }; if (K.off.has('priority')) K.reads = 0; if (K.off.has('risk')) K.greed = 0; if (K.off.has('aim')) K.noise = Math.max(K.noise, SKILLS.rough.noise); return K; };
  const run = (K) => { const rs = Array.from({ length: SSEEDS }, (_, i) => play(L, world, 101 + i * 7, K, false)); const ok = rs.filter((e) => e.outcome === 'clear'); return { pass: ok.length / rs.length, med: med(ok.map((e) => e.score)) }; };
  const a = run(SKILLS.sharp), b = run(without('sharp')), c = run(SKILLS.average), e = run(without('average'));
  const Sl = L.tiers?.S, Al = L.tiers?.A;
  const sharp = b.pass < a.pass - 0.1 || (Sl != null && (a.med ?? 0) >= Sl * 0.97 && (b.med ?? 0) < Sl * 0.97);
  const avg = e.pass < c.pass - 0.1 || (Al != null && (c.med ?? 0) >= Al * 0.97 && (e.med ?? 0) < Al * 0.97);
  return { pays: sharp || avg, why: sharp && avg ? 'pays both' : sharp ? 'pays sharp' : avg ? 'pays average' : 'pays neither' };
}

const dayStr = (d) => d.toISOString().slice(0, 10);
const old = DRY || !existsSync(OUT) ? null : JSON.parse(readFileSync(OUT, 'utf8'));
const kept = args.includes('--keep') && old ? old.days.filter((e) => e.day < FROM) : [];
const days = [...kept];
const start = new Date(`${FROM}T00:00:00Z`);
for (let n = 0; n < DAYS; n++) {
  const date = new Date(start.getTime() + n * 864e5), day = dayStr(date), band = bandOfDay(date.getUTCDay());
  const rnd = prng(dailySeed(date));
  const recent = new Set(days.slice(-14).map((e) => e.base)), lastTwist = days.at(-1)?.twist;
  // the day's own order of candidates: its band's rooms, shuffled by the day, each with its twists shuffled
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cands = shuffle(BAND[band].filter((b) => !recent.has(b.id))).flatMap((b) => shuffle(twistsFor(b)).filter((k) => k !== lastTwist).slice(0, 2).map((twist) => ({ b, twist })));
  let chosen = null;
  for (const { b, twist } of cands) {
    const e = { day, base: b.id, twist, look: lookFor(b, twist) };
    const draft = dailyLevel(b.L, e);
    const { tiers, pass } = lines(draft, b.world);
    const pc = `sharp ${Math.round(pass.sharp * 100)}% avg ${Math.round(pass.average * 100)}% rough ${Math.round(pass.rough * 100)}%`;
    if (!tiers) { console.log(`  ${day} ${b.id} + ${twist}: rejected, the average bot gets through under half the time one way (${pc})`); continue; }
    const s = strategyPays(dailyLevel(b.L, { ...e, tiers }), b.world);
    if (!s.pays) { console.log(`  ${day} ${b.id} + ${twist}: rejected, its strategy pays neither player`); continue; }
    chosen = { ...e, d: b.d, tiers: { ...tiers, source: `scripts/daily-rooms.mjs: ${SEEDS} seeds a skill an orientation, each line the lower; ${pc}; strategy ${s.why}` } };
    break;
  }
  if (!chosen) { console.log(`${day} (${band}): NO ROOM KEPT — TODAY offers the run alone that day`); continue; }
  days.push(chosen);
  console.log(`${day} ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getUTCDay()]} ${band.padEnd(4)} ${chosen.base.padEnd(13)} + ${chosen.twist.padEnd(9)} ${chosen.look.padEnd(9)} S/A/B/C ${chosen.tiers.S}/${chosen.tiers.A}/${chosen.tiers.B}/${chosen.tiers.C}`);
}
if (!DRY) {
  writeFileSync(OUT, JSON.stringify({ format: 1, note: 'TODAY\'S ROOM, a day each (js/sim/daily.js). Written by scripts/daily-rooms.mjs; never edit by hand.', days }, null, 1) + '\n');
  console.log(`\n✔ levels/daily.json: ${days.length} days, ${days[0]?.day} to ${days.at(-1)?.day}`);
}
