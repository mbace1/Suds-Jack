// stamps.js — THE CALENDAR's record (v179; owner, 18 Dec 2026: "Go"; the plan is
// docs/CHALLENGES_AND_PROGRESSION.md §5.3). A month grid in RECORDS: each day played gets a stamp, the grade kept
// for that day's room, and a dot when that day's run beat the best it had that day; each week gets its gauntlet's
// grade. Purely a record (the plan's rule 4): no streak is counted, nothing is lost by a day missed, nothing resets.
//
// The day's own saves (`toko2.daily.*`) are kept 30 days. A stamp is what stays of a day after that: a string of
// one to three characters under the day, in one save (`toko2.stamps`, a JSON object):
//   its first character   the grade kept for the day's room, S A B C D F, or `-` when only the run was played
//   `r`                   the day's run was played
//   `+`                   and beat the best it had that day (a second try or a later one, bettering the day's best)
// Nothing here reads a clock or a save: the caller passes the days and what is kept for them.

const RANK = ['F', 'D', 'C', 'B', 'A', 'S'];   // worst to best
const rank = (g) => RANK.indexOf(g);

// a stamp read: { grade: 'S' … 'F' or null, run, up }; null for none
export function readStamp(s) {
  if (typeof s !== 'string' || !s) return null;
  const g = s[0];
  if (g !== '-' && rank(g) < 0) return null;
  return { grade: g === '-' ? null : g, run: s.includes('r') || s.includes('+'), up: s.includes('+') };
}
// a stamp written: null when there is nothing to say of the day
export function writeStamp({ grade = null, run = false, up = false }) {
  if (!grade && !run && !up) return null;
  return `${rank(grade) >= 0 ? grade : '-'}${up ? 'r+' : run ? 'r' : ''}`;
}
// two accounts of one day put together: the better grade, and what either says of the run. Never takes away
export function mergeStamp(a, b) {
  const x = readStamp(a), y = readStamp(b);
  if (!x || !y) return writeStamp(x ?? y ?? {});
  return writeStamp({ grade: rank(x.grade) >= rank(y.grade) ? x.grade : y.grade, run: x.run || y.run, up: x.up || y.up });
}

const DAY = 864e5, iso = (ms) => new Date(ms).toISOString().slice(0, 10), at = (day) => new Date(`${day}T00:00:00Z`).getTime();
export const monthOf = (day) => day.slice(0, 7);
// the month before (-1) or after (+1) a month 'YYYY-MM'
export function monthStep(month, by) {
  const [y, m] = month.split('-').map(Number), n = y * 12 + (m - 1) + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
}

// a month's page: its weeks, Monday first (UTC, as the week's gauntlet counts them), each seven cells. A cell is
// { day, n, stamp } for a day of the month (n its number, stamp read or null), or null for a day of the month
// before or after. `stampOf(day)` gives the stamp string kept for a day; `weekOf(day)` the week's key (its Monday)
export function monthPage(month, stampOf, weekOf) {
  const first = at(`${month}-01`), next = at(`${monthStep(month, 1)}-01`), weeks = [];
  for (let mon = at(weekOf(iso(first))); mon < next; mon += 7 * DAY) {
    const cells = Array.from({ length: 7 }, (_, i) => {
      const ms = mon + i * DAY, day = iso(ms);
      return ms >= first && ms < next ? { day, n: Number(day.slice(8)), stamp: readStamp(stampOf(day)) } : null;
    });
    weeks.push({ week: iso(mon), cells });
  }
  return weeks;
}

// the months the calendar can turn to: from the first month with a stamp or a week played to the month of today,
// with no month left out between them (a blank month is a blank page, not a missing one)
export function monthSpan(days, weeks, today) {
  const last = monthOf(today);
  let first = last;
  for (const d of days) if (monthOf(d) < first) first = monthOf(d);
  for (const w of weeks) if (monthOf(w) < first) first = monthOf(w);
  return { first, last };
}
