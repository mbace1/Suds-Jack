// weekly.js — THE WEEK'S GAUNTLET (v167; owner, 6 Dec 2026: "A", DESIGN.md decision log; the plan is
// docs/CHALLENGES_AND_PROGRESSION.md §4). Five rooms in a row, the same for everyone all week: four campaign rooms that
// climb (one from each of the daily room's bands: the gentlest, the middle, the hardest and a showcase floor, played in
// order of how hard they are) and a boss room to end on, each with ONE twist the day's rooms are built with
// (js/sim/daily.js TWISTS), no twist twice in a week. ONE set of three hits for the whole chain: the hero walks into
// each room with the lives it walked out of the last one with. Anything but a clear ends the chain. The chain's score
// is the five rooms' scores added, graded against lines the bots drew by playing the whole chain (scripts/weekly-rooms.mjs,
// levels/weekly.json). RETRY starts again from the first room; there is no saving between rooms.
// The week is Monday 00:00 UTC to the next Monday, the same week for everyone. Nothing here reads a clock.
import { dailyLevel } from './daily.js?v=167';

export const WEEK_ROOMS = 5;
// the Monday (UTC) of the week a day (YYYY-MM-DD) falls in: the week's key
export function weekOf(day) {
  const d = new Date(`${day}T00:00:00Z`), back = (d.getUTCDay() + 6) % 7;   // 0 Monday … 6 Sunday
  return new Date(d.getTime() - back * 864e5).toISOString().slice(0, 10);
}
// when the week ends, in ms (the next Monday 00:00 UTC)
export const weekEnds = (week) => new Date(`${week}T00:00:00Z`).getTime() + 7 * 864e5;
export const weekEntry = (cal, week) => cal?.weeks?.find((e) => e.week === week) ?? null;
// the week's room `i` (0-based): its campaign room `base` with its twist and look, and the lines the bots drew for that
// room alone (the HUD's course reads them while it runs; the chain is graded on the week's own lines)
export function weekLevel(base, week, i, r) {
  const L = dailyLevel(base, { day: week, twist: r.twist, look: r.look, tiers: r.tiers });
  L.id = `week-${week}-${i + 1}`;
  L.plan = { ...L.plan, week, n: i + 1 };
  delete L.plan.today;
  return L;
}
// the chain's grade: a chain not got through is F; through, it stands on the week's lines (as a room's, D under C)
export function weekGrade(tiers, cleared, score) {
  if (!cleared) return 'F';
  if (!tiers) return 'C';
  return score >= tiers.S ? 'S' : score >= tiers.A ? 'A' : score >= tiers.B ? 'B' : score >= tiers.C ? 'C' : 'D';
}
