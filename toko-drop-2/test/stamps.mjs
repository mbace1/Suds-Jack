#!/usr/bin/env node
// stamps.mjs — THE CALENDAR's record (v179, js/sim/stamps.js), in bare node: a stamp says a day's room grade and
// whether its run was played and bettered; two accounts of a day never take anything away; a month's page is its
// weeks, Monday first, with the days of other months left out; and the months it can turn to have no gap.
import { readStamp, writeStamp, mergeStamp, monthOf, monthStep, monthPage, monthSpan } from '../js/sim/stamps.js?v=196';
import { weekOf } from '../js/sim/weekly.js?v=196';

let failed = 0, passed = 0;
const check = (c, ok, d = '') => { if (ok) { passed++; return; } failed++; console.log(`  ✗ ${c}${d ? ` — ${d}` : ''}`); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// a stamp
check('a room grade alone is its letter', writeStamp({ grade: 'A' }) === 'A' && same(readStamp('A'), { grade: 'A', run: false, up: false }));
check('a run alone is a day played with no grade', writeStamp({ run: true }) === '-r' && same(readStamp('-r'), { grade: null, run: true, up: false }));
check('a run bettered that day carries the dot', writeStamp({ grade: 'S', run: true, up: true }) === 'Sr+' && same(readStamp('Sr+'), { grade: 'S', run: true, up: true }));
check('a dot means the run was played, said or not', writeStamp({ up: true }) === '-r+' && readStamp('-+').run === true);
check('nothing to say of a day is no stamp', writeStamp({}) === null && readStamp('') === null && readStamp(undefined) === null && readStamp(null) === null);
check('a save that is not a stamp reads as none', readStamp('X') === null && readStamp(7) === null && readStamp({}) === null);
check('every grade the game gives is a stamp, and back', ['S', 'A', 'B', 'C', 'D', 'F'].every((g) => readStamp(writeStamp({ grade: g })).grade === g));

// two accounts of one day
check('the better grade stays, whichever comes first', mergeStamp('C', 'A') === 'A' && mergeStamp('A', 'C') === 'A' && mergeStamp('F', 'D') === 'D' && mergeStamp('S', 'S') === 'S');
check('a run played is never taken back by a room graded', mergeStamp('-r', 'B') === 'Br' && mergeStamp('B', '-r') === 'Br');
check('the dot is never taken back', mergeStamp('Ar+', 'A') === 'Ar+' && mergeStamp('S', '-r+') === 'Sr+');
check('one account and none is the one', mergeStamp('B', null) === 'B' && mergeStamp(undefined, '-r') === '-r' && mergeStamp(null, null) === null);
check('a grade is never lost to a day with only a run', mergeStamp('F', '-r') === 'Fr');

// months
check('the month of a day', monthOf('2026-12-18') === '2026-12');
check('a month back and on, across a year', monthStep('2026-12', 1) === '2027-01' && monthStep('2027-01', -1) === '2026-12' && monthStep('2026-03', -3) === '2025-12' && monthStep('2026-01', 12) === '2027-01' && monthStep('2026-06', 0) === '2026-06');

// a month's page
{
  const kept = { '2026-12-01': 'A', '2026-12-18': 'Sr+', '2026-11-30': 'C', '2027-01-01': 'B', '2026-12-31': '-r' };
  const page = monthPage('2026-12', (d) => kept[d], weekOf);
  check('December 2026 is five weeks, from the Monday 30 Nov', page.length === 5 && page[0].week === '2026-11-30' && page[4].week === '2026-12-28', page.map((w) => w.week).join(' '));
  check('every week is seven cells', page.every((w) => w.cells.length === 7));
  check('the days of the month before and after are left out', page[0].cells[0] === null && page[0].cells[1]?.day === '2026-12-01' && page[4].cells[3]?.day === '2026-12-31' && page[4].cells[4] === null && page[4].cells[6] === null);
  const days = page.flatMap((w) => w.cells).filter(Boolean);
  check('all 31 days are on the page once, in order', days.length === 31 && days.every((c, i) => c.n === i + 1 && c.day === `2026-12-${String(i + 1).padStart(2, '0')}`));
  check('a day\'s stamp is on its cell and nowhere else', same(days[0].stamp, { grade: 'A', run: false, up: false }) && same(days[17].stamp, { grade: 'S', run: true, up: true }) && same(days[30].stamp, { grade: null, run: true, up: false }) && days.filter((c) => c.stamp).length === 3);
  check('a cell is in the column of its weekday, Monday first', page.every((w) => w.cells.every((c, i) => !c || (new Date(`${c.day}T00:00:00Z`).getUTCDay() + 6) % 7 === i)));
  const feb = monthPage('2027-02', () => null, weekOf), aug = monthPage('2026-08', () => null, weekOf), feb28 = monthPage('2021-02', () => null, weekOf);
  check('February 2027 starts on a Monday: four weeks and no blank first row', feb.length === 4 && feb[0].cells[0]?.n === 1 && feb[3].cells[6]?.n === 28);
  check('a month that starts on a Saturday is six weeks', aug.length === 6 && aug[0].cells[5]?.n === 1 && aug[5].cells[0]?.n === 31);
  check('no month is more than six weeks or fewer than four', ['2026-01', '2026-05', '2026-08', '2027-02', '2028-02', '2030-06'].every((m) => { const n = monthPage(m, () => null, weekOf).length; return n >= 4 && n <= 6; }) && feb28.length === 4);
  check('a leap February has its 29th', monthPage('2028-02', () => null, weekOf).flatMap((w) => w.cells).filter(Boolean).length === 29);
}

// the months it can turn to
check('with nothing kept it is this month alone', same(monthSpan([], [], '2026-12-18'), { first: '2026-12', last: '2026-12' }));
check('it starts at the first day stamped and ends this month', same(monthSpan(['2026-10-03', '2026-12-01', '2026-09-30'], [], '2026-12-18'), { first: '2026-09', last: '2026-12' }));
check('a week played counts as its Monday\'s month', same(monthSpan(['2026-12-01'], ['2026-11-30'], '2026-12-18'), { first: '2026-11', last: '2026-12' }));
check('a day stamped after today does not move its end', same(monthSpan(['2027-03-01'], [], '2026-12-18'), { first: '2026-12', last: '2026-12' }));

console.log(failed ? `\n✗ stamps: ${failed} failed, ${passed} passed` : `✔ stamps: ${passed} checks`);
process.exit(failed ? 1 : 0);
