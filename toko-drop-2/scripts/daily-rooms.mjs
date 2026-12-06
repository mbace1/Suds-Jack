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
import { dailySeed } from '../js/sim/rng.js?v=167';
import { dailyLevel } from '../js/sim/daily.js?v=167';
import { prng } from './bot.mjs';
import { POOL, BAND, twistsFor, lookFor, roomLines, strategyPays } from './room-play.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const FROM = opt('--from', new Date().toISOString().slice(0, 10)), DAYS = +opt('--days', 7);
const SEEDS = +opt('--seeds', 16), SSEEDS = +opt('--strategy-seeds', 12), DRY = args.includes('--dry');
const OUT = new URL('../levels/daily.json', import.meta.url);
// the week's shape: Monday and Tuesday the gentlest third, Wednesday and Thursday the middle, Friday and Saturday the
// hardest, Sunday the showcase (room-play.mjs BAND)
const bandOfDay = (wd) => (wd === 0 ? 'show' : wd <= 2 ? 'low' : wd <= 4 ? 'mid' : 'high');   // 0 Sunday … 6 Saturday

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
    const { tiers, pass } = roomLines(draft, b.world, SEEDS);
    const pc = `sharp ${Math.round(pass.sharp * 100)}% avg ${Math.round(pass.average * 100)}% rough ${Math.round(pass.rough * 100)}%`;
    if (!tiers) { console.log(`  ${day} ${b.id} + ${twist}: rejected, the average bot gets through under half the time one way (${pc})`); continue; }
    const s = strategyPays(dailyLevel(b.L, { ...e, tiers }), b.world, SSEEDS);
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
