#!/usr/bin/env node
// daily.mjs — DAILY (v118), in bare node: one seed for everyone all day (UTC) and a new one the next; and in a
// daily run (createWorld fixedWaves) two players who play the day differently meet the same waves — the same
// plan, the same bodies in the same places at the same sizes, the same curtains — where on the run's one
// stream (an ordinary run) how they played moves the waves after the first.
//
//   node test/daily.mjs
import { createWorld, step, api } from '../js/sim/world.js?v=166';
import { TUNING as T } from '../js/tuning.js?v=166';
import { dailySeed } from '../js/sim/rng.js?v=166';
import { readFileSync } from 'node:fs';
import { rooms } from '../js/sim/director/campaign.js?v=166';
import { TWISTS, shaped, dailyLevel, dayEntry } from '../js/sim/daily.js?v=166';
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

console.log(failed ? `\n✗ daily: ${failed} failed, ${passed} passed` : `✔ daily: ${passed} checks`);
process.exit(failed ? 1 : 0);
