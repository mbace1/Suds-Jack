// weekly-rooms.mjs — chooses THE WEEK'S GAUNTLET for a run of weeks, offline, and writes levels/weekly.json (v167; the
// owner's "A", 6 Dec 2026; plan docs/CHALLENGES_AND_PROGRESSION.md §4). The game never draws a week: it reads it.
//
// A week is five rooms (js/sim/weekly.js): one campaign room from each of the daily room's four bands (room-play.mjs
// BAND: the gentlest third by `plan.d`, the middle, the hardest, and a showcase floor), played in order of `d`, then
// one of the five boss rooms. Each takes one twist (js/sim/daily.js TWISTS) it does not already have, no twist twice in
// the week. Last week's rooms and boss come after every other candidate, so they return only when the rest fail.
//
// A room is a CANDIDATE only where the daily room would keep it (scripts/daily-rooms.mjs's two checks: the average bot
// gets through half the time both ways round, and the room's strategy still pays); its own lines are kept for the HUD.
// The WEEK is kept only where the average bot gets through the whole chain, on one set of three hits, at least
// half the time both ways round. Its lines are drawn from the chain's total score (scripts/lines.mjs, each the lower of
// the two orientations). When the chain fails, the room that ended most of the average bot's chains gives way to the
// next candidate in its slot, and the chain is played again.
//
//   node scripts/weekly-rooms.mjs --from 2026-11-30 --weeks 18           write levels/weekly.json
//   node scripts/weekly-rooms.mjs --from 2026-11-30 --weeks 2 --dry      print, write nothing
//   options: --seeds 16 (a skill an orientation), --strategy-seeds 12, --keep (keep the weeks already in the file)
//   node scripts/weekly-rooms.mjs --from 2026-12-21 --relines orbit,breath  (v192) those rooms' spawns were edited: the weeks
//     from then on that hold one keep their rooms and twists and have their lines measured again (daily-rooms.mjs the same)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { TUNING as T } from '../js/tuning.js?v=199';
import { dailySeed } from '../js/sim/rng.js?v=199';
import { weekLevel, weekOf, WEEK_ROOMS } from '../js/sim/weekly.js?v=199';
import { SKILLS, LINE_SKILLS, prng } from './bot.mjs';
import { scoreLines } from './lines.mjs';
import { play, BAND, BOSSES, twistsFor, lookFor, roomLines, strategyPays } from './room-play.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const FROM = weekOf(opt('--from', new Date().toISOString().slice(0, 10))), WEEKS = +opt('--weeks', 2);
const SEEDS = +opt('--seeds', 16), SSEEDS = +opt('--strategy-seeds', 12), DRY = args.includes('--dry');
// (v199: --to and --out, so a long --relines can run as a few processes, each a stretch of weeks into a file of its own)
const OUT = opt('--out', null) ?? new URL('../levels/weekly.json', import.meta.url), TO = opt('--to', '9999-12-31');
const SLOTS = ['low', 'mid', 'high', 'show'];   // then the boss

// one chain, played through by one skill one way round: the five rooms with the lives carried; where it broke
function chain(levels, worlds, K, seed, turn) {
  let lives = T.hero.lives, sum = 0;
  for (let j = 0; j < levels.length; j++) {
    const e = play(levels[j], worlds[j], seed + j * 1000, K, turn, lives);
    if (e.outcome !== 'clear') return { clear: false, broke: j, score: sum };
    lives = e.lives; sum += e.score;
  }
  return { clear: true, broke: -1, score: sum, lives };
}
// the chain's lines, both orientations, each the lower; null when the average bot gets through under half the time
function chainLines(levels, worlds) {
  const one = (turn) => {
    const by = {};
    for (const k of LINE_SKILLS) {
      const rs = Array.from({ length: SEEDS }, (_, i) => chain(levels, worlds, SKILLS[k], 101 + i * 7, turn));
      by[k] = { pass: rs.filter((r) => r.clear).length / rs.length, vs: rs.filter((r) => r.clear).map((r) => r.score), broke: rs.map((r) => r.broke) };
    }
    return { by, tiers: by.average.pass >= 0.5 ? scoreLines({ sharp: by.sharp.vs, average: by.average.vs, rough: by.rough.vs }, { seeds: SEEDS }) : null };
  };
  const a = one(false), b = one(true);
  const pass = Object.fromEntries(LINE_SKILLS.map((k) => [k, Math.min(a.by[k].pass, b.by[k].pass)]));
  const broke = Array(levels.length).fill(0);
  for (const j of [...a.by.average.broke, ...b.by.average.broke]) if (j >= 0) broke[j]++;
  if (!a.tiers || !b.tiers) return { tiers: null, pass, broke };
  const lo = { S: Math.min(a.tiers.S, b.tiers.S), A: Math.min(a.tiers.A, b.tiers.A), B: Math.min(a.tiers.B, b.tiers.B), C: Math.min(a.tiers.C, b.tiers.C) };
  for (const [hi, l] of [['S', 'A'], ['A', 'B'], ['B', 'C']]) if (lo[l] >= lo[hi]) lo[l] = Math.round(lo[hi] * 0.9);
  return { tiers: lo, pass, broke };
}

const old = !existsSync(OUT) ? null : JSON.parse(readFileSync(OUT, 'utf8'));
const RE = opt('--relines', null)?.split(',');
if (RE) {
  const seen = new Map(), at = (id) => Object.values(BAND).flat().concat(BOSSES).find((b) => b.id === id); let n = 0;
  const say = (p) => `sharp ${Math.round(p.sharp * 100)}% avg ${Math.round(p.average * 100)}% rough ${Math.round(p.rough * 100)}%`;
  for (const e of old?.weeks ?? []) {
    if (e.week < FROM || e.week > TO || !e.rooms.some((r) => RE.includes(r.base))) continue;
    e.rooms.forEach((r, i) => {
      if (!RE.includes(r.base)) return;
      const b = at(r.base), key = `${r.base}+${r.twist}`;
      if (!seen.has(key)) seen.set(key, roomLines(weekLevel(b.L, e.week, i, { twist: r.twist, look: r.look }), b.world, SEEDS));
      const { tiers, pass } = seen.get(key);
      if (tiers) { r.tiers = tiers; r.d = b.d; } else console.log(`  ${e.week} ${key}: NOT MEASURED, under half the time one way (${say(pass)})`);
    });
    const run = () => chainLines(e.rooms.map((r, i) => weekLevel(at(r.base).L, e.week, i, r)), e.rooms.map((r) => at(r.base).world));
    let C = run();
    // too hard a chain now: the edited rooms in it try their other twists, one room at a time, until the week is one the average bot gets through
    for (const r of C.tiers ? [] : e.rooms.filter((x) => RE.includes(x.base))) {
      const b = at(r.base), was = { ...r };
      for (const twist of twistsFor(b).filter((k) => !e.rooms.some((x) => x.twist === k))) {
        const key = `${r.base}+${twist}`, look = lookFor(b, twist); if (!seen.has(key)) seen.set(key, roomLines(weekLevel(b.L, e.week, 0, { twist, look }), b.world, SEEDS));
        const m = seen.get(key); if (!m.tiers) continue;
        Object.assign(r, { twist, look, tiers: m.tiers, d: b.d }); C = run(); if (C.tiers) { console.log(`  ${e.week} ${r.base}: ${was.twist} → ${twist}`); break; }
      }
      if (C.tiers) break; Object.assign(r, was);
    }
    if (C.tiers) { e.tiers = { ...C.tiers, source: `scripts/weekly-rooms.mjs --relines: the whole chain on three hits, ${SEEDS} seeds a skill an orientation, each line the lower; got through ${say(C.pass)}` }; n++; }
    console.log(`${e.week} ${e.rooms.map((r) => r.base).join(' → ')}  ${C.tiers ? `S/A/B/C ${C.tiers.S}/${C.tiers.A}/${C.tiers.B}/${C.tiers.C}` : 'CHAIN NOT MEASURED'}  (${say(C.pass)})`);
  }
  writeFileSync(OUT, JSON.stringify(old, null, 1) + '\n');
  console.log(`\n✔ levels/weekly.json: ${n} weeks' lines measured again`);
  process.exit(0);
}
const kept = args.includes('--keep') && old && !DRY ? old.weeks.filter((e) => e.week < FROM) : [];
const weeks = [...kept];
// a room with a twist measures the same whatever the week (the sim reads neither the week nor the room's place in it),
// so each is measured once for the whole run
const measured = new Map();
const pc = (p) => `sharp ${Math.round(p.sharp * 100)}% avg ${Math.round(p.average * 100)}% rough ${Math.round(p.rough * 100)}%`;
for (let n = 0; n < WEEKS; n++) {
  const date = new Date(new Date(`${FROM}T00:00:00Z`).getTime() + n * 7 * 864e5), week = date.toISOString().slice(0, 10);
  const rnd = prng(dailySeed(date) ^ 0x77ee4b);   // the week's own order, apart from its Monday's room
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const lastRooms = new Set((weeks.at(-1)?.rooms ?? []).map((r) => r.base));
  const lastBoss = weeks.at(-1)?.rooms.at(-1).base;
  // each slot's candidates in the week's order, every room with its twists shuffled (two a room; a boss, of which there
  // are only five, all of its own); measured only when reached. Last week's rooms come after the rest, so a slot the
  // checks have emptied falls back on them rather than leave the week without a gauntlet
  const cands = (list, n) => shuffle(list).flatMap((b) => shuffle(twistsFor(b)).slice(0, n).map((twist) => ({ b, twist })));
  const order = [...SLOTS.map((s) => [...cands(BAND[s].filter((b) => !lastRooms.has(b.id)), 2), ...cands(BAND[s].filter((b) => lastRooms.has(b.id)), 2)]),
    [...cands(BOSSES.filter((b) => b.id !== lastBoss), 10), ...cands(BOSSES.filter((b) => b.id === lastBoss), 10)]];
  const at = order.map(() => 0), pick = Array(WEEK_ROOMS).fill(null);
  // the next candidate of slot s the daily room's checks keep, not clashing with the rooms and twists already picked
  const next = (s) => {
    for (; at[s] < order[s].length; at[s]++) {
      const { b, twist } = order[s][at[s]];
      if (pick.some((p, j) => p && j !== s && (p.b.id === b.id || p.twist === twist))) continue;
      const key = `${b.id}+${twist}`;
      if (!measured.has(key)) {
        const r = { twist, look: lookFor(b, twist) }, draft = weekLevel(b.L, week, s, r);
        const { tiers, pass } = roomLines(draft, b.world, SEEDS);
        let why = tiers ? null : `the average bot gets through under half the time one way (${pc(pass)})`;
        if (tiers) { const st = strategyPays(weekLevel(b.L, week, s, { ...r, tiers }), b.world, SSEEDS); if (!st.pays) why = 'its strategy pays neither player'; }
        measured.set(key, why ? null : { b, twist, look: r.look, tiers, pass });
        if (why) console.log(`  ${week} slot ${s + 1} ${key}: rejected, ${why}`);
      }
      const m = measured.get(key);
      if (m) return m;
    }
    return null;
  };
  let entry = null;
  for (let tries = 0; tries < 16; tries++) {
    for (let s = 0; s < WEEK_ROOMS; s++) if (!pick[s]) pick[s] = next(s);
    if (pick.some((p) => !p)) break;
    // the four climb in order of d (the slots' order breaks a tie); the boss ends it
    const four = pick.slice(0, 4).map((p, s) => ({ ...p, s })).sort((x, y) => x.b.d - y.b.d || x.s - y.s);
    const seq = [...four, { ...pick[4], s: 4 }];
    const levels = seq.map((p, i) => weekLevel(p.b.L, week, i, { twist: p.twist, look: p.look, tiers: p.tiers })), worlds = seq.map((p) => p.b.world);
    const C = chainLines(levels, worlds);
    const names = seq.map((p) => `${p.b.id}+${p.twist}`).join(' → ');
    if (C.tiers) {
      entry = { week, rooms: seq.map((p) => ({ base: p.b.id, twist: p.twist, look: p.look, d: p.b.d, tiers: { S: p.tiers.S, A: p.tiers.A, B: p.tiers.B, C: p.tiers.C } })),
        tiers: { ...C.tiers, source: `scripts/weekly-rooms.mjs: the whole chain on three hits, ${SEEDS} seeds a skill an orientation, each line the lower; got through ${pc(C.pass)}` } };
      break;
    }
    // the room that ended most of the average bot's chains gives way to its slot's next candidate
    const worst = C.broke.indexOf(Math.max(...C.broke)), s = seq[worst].s;
    console.log(`  ${week} chain ${names}: rejected, the average bot gets through ${Math.round(C.pass.average * 100)}% (broke most in ${seq[worst].b.id}); next in its slot`);
    pick[s] = null; at[s]++;
  }
  if (!entry) { console.log(`${week}: NO GAUNTLET KEPT — TODAY offers no week's row that week`); continue; }
  weeks.push(entry);
  console.log(`${week} ${entry.rooms.map((r) => `${r.base}+${r.twist}`).join(' → ')}  S/A/B/C ${entry.tiers.S}/${entry.tiers.A}/${entry.tiers.B}/${entry.tiers.C}  (${entry.tiers.source.split('; ')[1]})`);
}
if (!DRY) {
  writeFileSync(OUT, JSON.stringify({ format: 1, note: 'THE WEEK\'S GAUNTLET, a week each from its Monday (js/sim/weekly.js). Written by scripts/weekly-rooms.mjs; never edit by hand.', weeks }, null, 1) + '\n');
  console.log(`\n✔ levels/weekly.json: ${weeks.length} weeks, ${weeks[0]?.week} to ${weeks.at(-1)?.week}`);
}
