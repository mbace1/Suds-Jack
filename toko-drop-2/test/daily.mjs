#!/usr/bin/env node
// daily.mjs — DAILY (v118), TODAY'S ROOM (v166) and THE WEEK'S GAUNTLET (v167), in bare node: one seed for everyone all day (UTC) and a new one the next; and in a
// daily run (createWorld fixedWaves) two players who play the day differently meet the same waves — the same
// plan, the same bodies in the same places at the same sizes, the same curtains — where on the run's one
// stream (an ordinary run) how they played moves the waves after the first.
//
//   node test/daily.mjs
import { createWorld, step, api } from '../js/sim/world.js?v=192';
import { TUNING as T } from '../js/tuning.js?v=192';
import { dailySeed } from '../js/sim/rng.js?v=192';
import { readFileSync } from 'node:fs';
import { rooms } from '../js/sim/director/campaign.js?v=192';
import { TWISTS, shaped, dailyLevel, dayEntry, weekDays, stripSquare, weekStrip, roomLine } from '../js/sim/daily.js?v=192';
import { weekOf, weekEnds, weekEntry, weekLevel, weekGrade, WEEK_ROOMS } from '../js/sim/weekly.js?v=192';
import { SKILLS, prng, think } from '../scripts/bot.mjs';

let failed = 0, passed = 0;
const check = (claim, ok, detail = '') => {
  if (ok) { passed++; return; }
  failed++;
  console.log(`  ✗ ${claim}${detail ? ` — ${detail}` : ''}`);
};
const dt = T.sim.dt;

// ── the seed ─────────────────────────────────────────────────────────
{
  const a = dailySeed(new Date('2026-11-06T00:00:00Z')), b = dailySeed(new Date('2026-11-06T23:59:59Z'));
  const c = dailySeed(new Date('2026-11-07T00:00:00Z')), d = dailySeed(new Date('2027-11-06T12:00:00Z'));
  check('one seed all day (UTC), a new one the next day and the next year', a === b && a !== c && a !== d && c !== d, `${a} ${b} ${c} ${d}`);
  // a clock two hours ahead of UTC (Helsinki) still plays the UTC day it is in
  check('the day is the UTC day, wherever the phone is', dailySeed(new Date('2026-11-07T01:30:00+02:00')) === a);
}

// ── the waves ────────────────────────────────────────────────────────
// a run played one way: `move` steers the hero, the floor is cleared every `every` s (so the waves come at
// different times and after different fights); what each wave was, as it began
const WAVES = 7;
function play(fixedWaves, move, every) {
  const w = createWorld({ seed: dailySeed(new Date('2026-11-06T12:00:00Z')), mode: 'arcade', fixedWaves });
  w.hero.invinc = 1e9;
  const seen = [];
  for (let i = 0; i < 400 / dt && seen.length < WAVES; i++) {
    step(w, move(i));
    if (w.events.some((e) => e.type === 'wave')) {
      const d = w.dir;
      seen.push(JSON.stringify({ wave: d.wave, kind: d.kind, plan: d.plan, giant: d.giantDue,
        curtain: { armed: d.curtain.armed, style: d.curtain.style, at: +d.curtain.at.toFixed(6) },
        queue: d.queue.map((s) => [s.kind, s.size, +(s.angle ?? 0).toFixed(6), +(s.delay ?? 0).toFixed(6), s.shooter ? 1 : 0, s.affix ?? null]) }));
    }
    if (i % Math.round(every / dt) === 0) for (const g of w.gels.slice()) if (g.alive) api.kill(w, g);
  }
  return seen;
}
const still = () => ({ mx: 0, mz: 0, ax: 1, az: 0, aim: false, fire: false, dash: false });
const busy = (i) => { const a = i * dt * 1.7; return { mx: Math.cos(a), mz: Math.sin(a), ax: Math.cos(a * 3), az: Math.sin(a * 3), aim: true, fire: true, dash: i % 90 === 0 }; };
{
  const A = play(true, still, 2), B = play(true, busy, 3.1);
  const same = A.length === WAVES && B.length === WAVES && A.every((x, i) => x === B[i]);
  check(`a daily run: two players who play it differently meet the same ${WAVES} waves`, same, `${A.length}/${B.length} waves, first apart: ${A.findIndex((x, i) => x !== B[i])}`);
  // the control: on the run's one stream the same two players' waves come apart (or the check above proves nothing)
  const a = play(false, still, 2), b = play(false, busy, 3.1);
  check('…where an ordinary run\'s waves come apart with how it was played', a.length === WAVES && b.length === WAVES && a.some((x, i) => x !== b[i]), `${a.length}/${b.length}`);
  // and a daily run is still its own: the ordinary run on the same seed is not it
  check('…and the day\'s waves are not an ordinary run\'s on the same seed', A.some((x, i) => x !== a[i]));
}

// ── v166: TODAY'S ROOM (js/sim/daily.js, levels/daily.json from scripts/daily-rooms.mjs) ──
{
  const lv = (id) => JSON.parse(readFileSync(new URL(`../levels/${id}.json`, import.meta.url), 'utf8'));
  const cal = lv('daily'), days = cal.days ?? [], all = rooms(), LOOKS = [...T.worlds.list.map((x) => x.id), 'grid'];
  check('levels/daily.json is the calendar, format 1, with days in it', cal.format === 1 && days.length > 0);
  check('its days run forward, one entry a day', days.every((e, i) => /^\d{4}-\d{2}-\d{2}$/.test(e.day) && (i === 0 || e.day > days[i - 1].day)));
  const gaps = days.slice(1).map((e, i) => (Date.parse(e.day) - Date.parse(days[i].day)) / 864e5).filter((g) => g > 3);
  check('no stretch of more than two days without a room', gaps.length === 0, gaps.join(', '));
  const bad = [];
  for (const e of days) {
    const r = all.find((x) => x.id === e.base), X = TWISTS[e.twist];
    if (!r || !X) { bad.push(`${e.day}: ${e.base} + ${e.twist}`); continue; }
    const B = lv(e.base), WD = T.campaign.worlds[r.world], t = e.tiers ?? {};
    if (B.goal.type === 'boss' || B.goal.type === 'gauntlet') bad.push(`${e.day}: a ${B.goal.type} room`);
    if (X.rule && X.rule === WD.rule) bad.push(`${e.day}: ${e.twist} is ${e.base}'s own rule`);
    if (X.mutator && B.score?.mutators?.length) bad.push(`${e.day}: a second mutator`);
    if (X.mods && B.mods) bad.push(`${e.day}: a second mod`);
    if (!LOOKS.includes(e.look)) bad.push(`${e.day}: look ${e.look}`);
    if (X.rule && e.look !== (shaped(B) ? 'grid' : X.look)) bad.push(`${e.day}: a ${e.twist} room in ${e.look}`);
    if (!(t.S > t.A && t.A > t.B && t.B > t.C && t.C > 0)) bad.push(`${e.day}: lines ${JSON.stringify(t)}`);
  }
  check('every day is a campaign room (no boss, no gauntlet) with one twist it does not have, its look, and measured lines', bad.length === 0, bad.slice(0, 6).join('; '));
  const recent = days.flatMap((e, i) => days.slice(Math.max(0, i - 13), i).some((p) => p.base === e.base) ? [e.day] : []);
  check('no room comes back within 14 days', recent.length === 0, recent.join(', '));
  check('no twist two days running', days.every((e, i) => i === 0 || e.twist !== days[i - 1].twist || Date.parse(e.day) - Date.parse(days[i - 1].day) > 864e5));
  // the room the game builds: a copy with the twist on it, the base untouched
  const e = days[0], B = lv(e.base), before = JSON.stringify(B), L = dailyLevel(B, e), X = TWISTS[e.twist];
  check('dailyLevel builds the day\'s room and leaves the campaign room as it was', JSON.stringify(B) === before && L.id === `today-${e.day}` && L.look === e.look && L.tiers.S === e.tiers.S && !L.tiersHard
    && (X.rule ? L.rule === X.rule : X.mutator ? L.score.mutators.includes(X.mutator) : Object.keys(X.mods).every((k) => k in L.mods)));
  check('dayEntry finds the day, and null on a day the calendar does not have', dayEntry(cal, e.day) === e && dayEntry(cal, '1999-01-01') === null);
  // every day plays to its end in the sim, as the average bot plays it (the bots drew its lines on that room)
  const stuck = [];
  for (const d of days.filter((_, i) => i % 7 === 0)) {
    const r = all.find((x) => x.id === d.base), L2 = dailyLevel(lv(d.base), d);
    const w = createWorld({ seed: 101, mode: 'campaign', room: { id: L2.id, world: r.world, level: L2 } });
    const mem = { quarry: null, lineup: null, seen: new WeakMap(), rnd: prng(101 * 31 + 7) };
    let end = null;
    for (let i = 0; i < (L2.duration + 3) / dt && !end; i++) { step(w, think(w, mem, SKILLS.average)); end = w.events.find((x) => x.type === 'roomEnd') ?? null; }
    if (!end) stuck.push(d.day);
  }
  check('a day\'s room plays to its end (one day a week, the average bot)', stuck.length === 0, stuck.join(', '));
}

// v192: a room edited after its days were drawn leaves them with its old difficulty and its old lines: every day and week
// still to come says the `d` its room has now
{ const read = (f) => JSON.parse(readFileSync(new URL(`../levels/${f}.json`, import.meta.url), 'utf8')), d = {}, now = (id) => (d[id] ??= read(id).plan.d);
  const stale = [...read('daily').days.filter((e) => e.day >= '2026-12-23').filter((e) => e.d !== now(e.base)).map((e) => `${e.day} ${e.base}`), ...read('weekly').weeks.filter((e) => e.week >= '2026-12-21').flatMap((e) => e.rooms.filter((r) => r.d !== now(r.base)).map((r) => `${e.week} ${r.base}`))];
  check('v192: no day or week to come was measured on a room as it used to be', stale.length === 0, stale.slice(0, 6).join(', ')); }

// ── v167: THE WEEK'S GAUNTLET (js/sim/weekly.js, levels/weekly.json from scripts/weekly-rooms.mjs) ──
{
  const lv = (id) => JSON.parse(readFileSync(new URL(`../levels/${id}.json`, import.meta.url), 'utf8'));
  check('the week is Monday to Monday, UTC', weekOf('2026-12-06') === '2026-11-30' && weekOf('2026-11-30') === '2026-11-30' && weekOf('2026-12-07') === '2026-12-07' && weekOf('2027-01-01') === '2026-12-28'
    && weekEnds('2026-11-30') === Date.parse('2026-12-07T00:00:00Z'));
  check('the chain\'s grade: F not through, D under C, the lines above', weekGrade({ S: 40, A: 30, B: 20, C: 10 }, false, 99) === 'F' && weekGrade({ S: 40, A: 30, B: 20, C: 10 }, true, 5) === 'D'
    && weekGrade({ S: 40, A: 30, B: 20, C: 10 }, true, 10) === 'C' && weekGrade({ S: 40, A: 30, B: 20, C: 10 }, true, 41) === 'S');
  const cal = lv('weekly'), weeks = cal.weeks ?? [], all = rooms(), LOOKS = [...T.worlds.list.map((x) => x.id), 'grid'];
  check('levels/weekly.json is the weeks, format 1, with weeks in it', cal.format === 1 && weeks.length > 0);
  check('its weeks are Mondays, one after the other with no week missing', weeks.every((e, i) => weekOf(e.week) === e.week && (i === 0 || Date.parse(e.week) - Date.parse(weeks[i - 1].week) === 7 * 864e5)));
  const daily = lv('daily').days;
  check('the weeks reach as far as the days do', weeks.length && weekOf(daily.at(-1).day) <= weeks.at(-1).week, `${weeks.at(-1)?.week} vs ${daily.at(-1).day}`);
  const bad = [];
  for (const e of weeks) {
    const rs = e.rooms ?? [], t = e.tiers ?? {};
    if (rs.length !== WEEK_ROOMS) { bad.push(`${e.week}: ${rs.length} rooms`); continue; }
    if (new Set(rs.map((r) => r.base)).size !== rs.length) bad.push(`${e.week}: a room twice`);
    if (new Set(rs.map((r) => r.twist)).size !== rs.length) bad.push(`${e.week}: a twist twice`);
    rs.forEach((r, i) => {
      const c = all.find((x) => x.id === r.base), X = TWISTS[r.twist], B = c && lv(r.base), WD = c && T.campaign.worlds[c.world], rt = r.tiers ?? {};
      if (!c || !X) { bad.push(`${e.week} ${i + 1}: ${r.base} + ${r.twist}`); return; }
      if ((B.goal.type === 'boss') !== (i === rs.length - 1)) bad.push(`${e.week} ${i + 1}: ${B.goal.type} ${i === rs.length - 1 ? 'is not a boss' : 'before the end'}`);
      if (B.goal.type === 'gauntlet') bad.push(`${e.week}: THE CORE`);
      if (X.rule && X.rule === WD.rule) bad.push(`${e.week} ${r.base}: its own rule`);
      if (X.mutator && B.score?.mutators?.length) bad.push(`${e.week} ${r.base}: a second mutator`);
      if (X.mods && B.mods) bad.push(`${e.week} ${r.base}: a second mod`);
      if (!LOOKS.includes(r.look)) bad.push(`${e.week} ${r.base}: look ${r.look}`);
      if (!(rt.S > rt.A && rt.A > rt.B && rt.B > rt.C && rt.C > 0)) bad.push(`${e.week} ${r.base}: room lines ${JSON.stringify(rt)}`);
    });
    if (rs.slice(0, 4).some((r, i) => i > 0 && r.d < rs[i - 1].d)) bad.push(`${e.week}: the four do not climb`);
    if (!(t.S > t.A && t.A > t.B && t.B > t.C && t.C > 0)) bad.push(`${e.week}: lines ${JSON.stringify(t)}`);
  }
  check('every week is four rooms that climb and a boss to end on, each with its own twist, look and lines, and the chain\'s lines', bad.length === 0, bad.slice(0, 6).join('; '));
  // last week's rooms are the generator's last resort (scripts/weekly-rooms.mjs): one may come back when the checks emptied
  // its slot, never most of the week
  const again = weeks.flatMap((e, i) => i && e.rooms.filter((r) => weeks[i - 1].rooms.some((p) => p.base === r.base)).length > 1 ? [e.week] : []);
  check('at most one of last week\'s rooms comes back', again.length === 0, again.join(', '));
  // the rooms the game builds: copies with the twist on them, the base untouched
  const e = weeks[0], r0 = e.rooms[4], B = lv(r0.base), before = JSON.stringify(B), L = weekLevel(B, e.week, 4, r0);
  check('weekLevel builds the week\'s room and leaves the campaign room as it was', JSON.stringify(B) === before && L.id === `week-${e.week}-5` && L.plan.week === e.week && L.plan.n === 5 && L.look === r0.look && L.tiers.S === r0.tiers.S && !L.plan.today);
  check('weekEntry finds the week, and null on a week the file does not have', weekEntry(cal, e.week) === e && weekEntry(cal, '1999-01-04') === null);
  // the first week's chain plays through in the sim as the sharp bot plays it, the lives carried from room to room
  let lives = T.hero.lives, through = 0, sum = 0;
  for (const [i, r] of e.rooms.entries()) {
    const c = all.find((x) => x.id === r.base), L2 = weekLevel(lv(r.base), e.week, i, r);
    const w = createWorld({ seed: 101 + i * 1000, mode: 'campaign', room: { id: L2.id, world: c.world, level: L2 } });
    w.hero.lives = lives;
    const mem = { quarry: null, lineup: null, seen: new WeakMap(), rnd: prng((101 + i * 1000) * 31 + 7) };
    if (L2.goal?.kind) mem.quarry = T.campaign.kinds[L2.goal.kind] ?? L2.goal.kind;
    let end = null, held = null;
    for (let k = 0; k < (L2.duration + 3) / dt && !end; k++) { if (k % SKILLS.sharp.every === 0 || !held) held = think(w, mem, SKILLS.sharp); else held = { ...held, dash: false }; step(w, held); end = w.events.find((x) => x.type === 'roomEnd') ?? null; }
    if (end?.outcome !== 'clear') break;
    through++; sum += end.score; lives = w.hero.lives;
  }
  check('the first week\'s chain plays through for the sharp bot on one set of hits, above its C line', through === WEEK_ROOMS && sum > e.tiers.C, `${through}/${WEEK_ROOMS} rooms, ${sum} vs C ${e.tiers.C}`);
}

// v178: the share line's week strip
{
  const days = weekDays('2026-12-28');
  check('a week is seven days, Monday first, across a month and a year', days.length === 7 && days[0] === '2026-12-28' && days[3] === '2026-12-31' && days[4] === '2027-01-01' && days[6] === '2027-01-03', days.join(' '));
  check('every week in the calendar starts on the Monday its days are counted from', JSON.parse(readFileSync(new URL('../levels/weekly.json', import.meta.url), 'utf8')).weeks.every((e) => weekDays(e.week)[0] === e.week && weekOf(weekDays(e.week)[6]) === e.week));
  const sq = Object.fromEntries(['S', 'A', 'B', 'C', 'D', 'F', null, undefined].map((g) => [String(g), stripSquare(g)]));
  check('S and A are green, B, C and D yellow, F and a day not played black', sq.S === '🟩' && sq.A === '🟩' && sq.B === '🟨' && sq.C === '🟨' && sq.D === '🟨' && sq.F === '⬛' && sq.null === '⬛' && sq.undefined === '⬛', JSON.stringify(sq));
  const kept = { '2026-12-14': 'S', '2026-12-15': 'C', '2026-12-16': 'F', '2026-12-18': 'A', '2026-12-21': 'S' };   // the 21st is the next week's Monday
  const strip = weekStrip('2026-12-14', (d) => kept[d] ?? null);
  check('the strip is the week\'s seven squares in order, and no other week\'s', strip === '🟩🟨⬛⬛🟩⬛⬛', strip);
  const line = roomLine({ day: '2026-12-18', grade: 'A', score: 12345, name: 'NEEDLE', twist: 'THE UPDRAFT', tries: 2, strip, url: 'https://example.test/' });
  check('the room\'s share line: the day, the grade and score, the room and twist, the try, the week, the address', line === "TOKO DROP · TODAY'S ROOM 2026-12-18\nA 12,345 — NEEDLE + THE UPDRAFT · try 2\nWEEK 🟩🟨⬛⬛🟩⬛⬛\nhttps://example.test/", JSON.stringify(line));
}

console.log(failed ? `\n✗ daily: ${failed} failed, ${passed} passed` : `✔ daily: ${passed} checks`);
process.exit(failed ? 1 : 0);
