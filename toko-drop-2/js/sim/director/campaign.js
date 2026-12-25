// campaign.js — a CAMPAIGN room (1.x v237 playLevel, v263-v265 campaign): an
// authored level played on its own clock. Its bodies arrive at the times and
// places the level gives them; the room ends on its clock, or the moment its
// goal is met (a quota) or broken (a hit in a flawless room), and is graded.
//
// The room comes in as createWorld's `room`: { id, goal, kills, level } with
// `level` the parsed levels/<id>.json and `turn` true when a portrait screen
// lays it along its length (x and z swap; sim/shape.js levelShape does the
// same to its region). It ends with
//   roomEnd  { id, outcome: 'clear' | 'dead' | 'fail', grade, kills, hits, time, score, value, why }
// `why` says what an F was: 'died', 'hit' (a no-hits room), 'heart', 'clock', 'score' (cleared under C).
// and w.over, as a death does. What the room ASKS — its goal and its mods —
// is sim/challenge.js (CAMPAIGN_PLAN.md); `fail` is a room whose clock ran
// out on a goal it did not meet. Every number is TUNING.campaign.
import { kindOf } from '../species/bosskit.js?v=199';
import { BOSS_KINDS } from '../../tuning/bosskinds.js?v=199';
import { holdRoom } from '../bossfight.js?v=199';
import { fairPoint } from '../fairspawn.js?v=199';
import { TUNING } from '../../tuning.js?v=199';
import * as challenge from '../challenge.js?v=199';
import * as heat from '../heat.js?v=199';

const T = TUNING, C = T.campaign, ORDER = ['F', 'D', 'C', 'B', 'A', 'S'];   // v157: D, a clear under C

// the bodies a room offers (pickups are not bodies)
export const roomBodies = (level) => level.spawns.filter((s) => s.kind !== 'pickup').length;

// the grade (v51): a room is graded on its SCORE. Anything but a clear is F
// (dying, the heart, the orbs, the clock on a goal); a clear is graded
// against the room's score lines. v157 (owner, 19 Nov: "F likely for first 2 or so tries, the D and C.. only after
// really great runs should get B, A, and really practice gets you an S"): a clear under C is a D, where it was an F
// (2026-10-27's "F is a small but still challenging score"), so F is the tries that did not get through, D is
// getting through, and the lines above it are the climb.
export function grade(room, level, result) {
  if (result.outcome !== 'clear') return 'F';
  const L = tiersFor(room, level), s = result.score ?? 0;
  return s >= L.S ? 'S' : s >= L.A ? 'A' : s >= L.B ? 'B' : s >= L.C ? 'C' : 'D';
}

// the lines a room is graded against, in points (the room card shows them):
// its level's tiers from bot play (a HARD room its own), else lines at
// TUNING.campaign.scoreRate points a second of its clock
export function tiersFor(room, level) {
  if (room?.hard && level.tiersHard) return level.tiersHard;   // a HARD room's own lines (v49)
  if (level.tiers?.C != null) return level.tiers;
  const D = level.duration, R = C.scoreRate;
  return { S: D * R.S, A: D * R.A, B: D * R.B, C: D * R.C };
}
// The grade a room's score stands at while it runs, and the next line up with
// the points still to find for it (the HUD reads it)
export function onCourse(w) {
  const R = w.room;
  if (!R || !w.dir) return null;
  const H = tiersFor(R, R.level), s = w.score + (w.pot || 0);
  // (under C a run still going is on course for a D: through the room is a D, v157)
  const at = ['S', 'A', 'B', 'C'].find((g) => s >= H[g]) ?? 'D';
  const up = { D: 'C', C: 'B', B: 'A', A: 'S' }[at];
  return { grade: at, next: up ?? null, need: up ? H[up] - s : 0 };
}

export const better = (a, b) => ORDER.indexOf(a) > ORDER.indexOf(b);

// the rooms in play order, which is also the order they open in
export function rooms() {
  const out = [];
  C.worlds.forEach((wd, wi) => wd.rooms.forEach((r, ri) => out.push({ ...r, goal: r.goal ?? 'survive', world: wi, index: out.length, first: ri === 0 })));
  return out;
}
// a room is open when the one before it has a grade above F. A HARD room
// (v49) also needs its own room cleared on the normal route (`normal`, that
// route's progress): you play a room before you play it hard.
// v199: and it is open when it has ever been (`_open`, below) or a room past it has been cleared, so a list that
// changes never shuts one; and a world's last room, its boss, opens the next world after `door.fails` F's
const passed = (progress, id) => { const g = progress?.[id]?.grade; return !!g && g !== 'F'; };
export const doorOpen = (progress, r) => !!r?.finale && !passed(progress, r.id) && (progress?.[r.id]?.fails ?? 0) >= C.door.fails;
export function isOpen(i, progress, normal = null) {
  const all = rooms(), r = all[i], was = all[i - 1];
  if (!r || (normal && !passed(normal, r.id))) return false;
  return i === 0 || passed(progress, was.id) || doorOpen(progress, was)
    || !!progress?._open?.includes(r.id) || all.slice(i).some((x) => passed(progress, x.id));
}
// is a world all S (its crown), or was it ever (a crown is not lost when a world gets a new room)
export const crowned = (world, progress) => !!progress?._crown?.includes(world)
  || rooms().filter((r) => r.world === world).every((r) => progress?.[r.id]?.grade === 'S');

// A save as it is kept (v199): beside its grades, every room it has open and every world it has crowned. `progress`
// from before v199 has neither, so what the list of that day had open and crowned is worked out first. The same
// object back when there is nothing to keep
export function keep(progress, normal = null) {
  if (!Object.keys(progress ?? {}).some((k) => k[0] !== '_')) return progress;
  const p = { ...progress }, open = new Set(p._open ?? []), crown = new Set(p._crown ?? []);
  if (!p._open) {
    const flat = C.was.flat();
    flat.forEach((id, i) => { if ((i === 0 || passed(p, flat[i - 1])) && (!normal || passed(normal, id))) open.add(id); });
    C.was.forEach((ids, k) => { if (ids.every((id) => p[id]?.grade === 'S')) crown.add(k); });
  }
  p._open = [...open];
  rooms().forEach((r, i) => { if (isOpen(i, p, normal)) open.add(r.id); });
  C.worlds.forEach((_, k) => { if (crowned(k, p)) crown.add(k); });
  p._open = [...open]; p._crown = [...crown].sort((a, b) => a - b);
  return p;
}

export default {
  create(w, api) {
    const R = w.room, L = R.level;
    const queue = L.spawns.filter((s) => s.kind !== 'pickup' && challenge.speciesOf(s.type))
      .map((s, i) => ({ t: s.t, kind: challenge.speciesOf(s.type), x: R.turn ? s.pz : s.px, z: R.turn ? s.px : s.pz, speedMult: s.speedMult ?? 1, intervalMult: s.intervalMult ?? 1, boss: !!s.boss, elite: !!s.elite, order: s.order, hp: s.hp, size: s.size, i }))
      .sort((a, b) => a.t - b.t || a.i - b.i);
    const d = { queue, t: 0, duration: L.duration, ended: false, endT: 0, childCap: 0 };
    challenge.create(w);
    if (w.ch) w.ch.onGate = challenge.onGate;
    return d;
  },
  step(w, dt, api) {
    const d = w.dir;
    if (d.ended) return;
    d.t += dt;
    w.wave = 1;
    while (d.queue.length && d.queue[0].t <= d.t + 1e-9) {
      const s = d.queue.shift();
      const o = { speedMult: s.speedMult, intervalMult: s.intervalMult, variant: s.elite ? 'elite' : 'normal' };
      if (s.boss) { o.isBoss = true; const S = T.species[s.kind]; o.hp = S.bossHp ?? (S.noHpMult ? S.hp : Math.ceil(S.hp * T.waves.boss.hpMult)); }
      if (s.size) o.size = s.size;   // v192: a room's BIG body (TUNING.sizes.classes: 3 a brute, 4 a tank, 5 a giant)
      if (s.hp) o.hp = s.hp;   // a room's own number for a body (a boss sized for the room)
      // v159: a STRATEGIC boss is hurt only in its window, so its room gives it its own health (tuning/bosskinds.js)
      const rid = w.room.level?.plan?.base ?? w.room.id;   // v167: a twisted room's boss is its campaign room's
      if (s.boss && kindOf(w, s.kind) === 'read' && BOSS_KINDS.rooms?.[rid]?.hp) o.hp = BOSS_KINDS.rooms[rid].hp;
      // v157: not on top of the hero, nor just ahead of where it is going (sim/fairspawn.js); a boss as its room put it
      const p = s.boss ? s : fairPoint(w, s.x, s.z);
      const g = api.spawn(w, s.kind, p.x, p.z, o);
      api.clamp(w, g);
      challenge.onSpawn(w, g, s);
    }
    // v159: an ENDURANCE boss's clock (sim/bossfight.js holdRoom): empty, the boss breaks and the room's boss is down
    holdRoom(w, dt, api);
    // the goal and the clock (1.x main.js:11344-11356; sim/challenge.js)
    const outcome = challenge.step(w, dt, api);
    if (outcome) end(w, outcome);
  },
  onKill(w, g) { challenge.onKill(w, g); },
  // the hero died in the room
  onOver(w) { end(w, 'dead'); },
};

// v160, an ENDURANCE room (tuning/bosskinds.js `rooms`; owner, 21 Nov: "Score and time, and hits taken", then "A":
// one number). The boss's clock sets how long the fight is, so the room's seconds left paid nearly all of its score
// whatever was played (room 9: 10,750 for every bot). Instead: the score, plus `endure.cut` for every second the
// fight was cut short of its hold (hitting hard takes up to 30% off it), less `endure.hit` of it for every hit taken
// in the room. The parts ride on the result for the results card
function endure(w, H, P, hard) {
  const E = P.endure, play = w.score, cut = Math.max(0, H.hold - H.t), hits = w.hits || 0;
  const time = Math.round(cut * E.cut * hard);
  const keep = Math.pow(1 - E.hit, hits);
  w.score = Math.round((play + time) * keep);
  w.endureParts = { play, time, cut: Math.round(cut * 10) / 10, hits, lost: play + time - w.score };
}
// v199: the rooms whose boss is READ are graded the same way: the seconds left on the clock, and `endure.hit` of it all
// for every hit taken. They paid the seconds alone, so a run that scraped through on its last life scored what a clean
// one did, and an S said nothing
function readRoom(w, left, P, hard) {
  const play = w.score, hits = w.hits || 0, time = Math.round(left * P.timeLeft * hard);
  w.score = Math.round((play + time) * Math.pow(1 - P.endure.hit, hits));
  w.endureParts = { play, time, left, hits, lost: play + time - w.score };
}

export function end(w, outcome) {
  const d = w.dir, R = w.room;
  if (d.ended) return;
  d.ended = true;
  // a room won early pays its seconds left; a heart, the share of it kept;
  // and under BANK the pot is banked (a room lost loses it)
  if (outcome === 'clear') {
    const P = C.points, hard = !!R.hard ? T.revenge.scoreMult : 1;
    const H = w.hold?.endure ? w.hold : null;
    if (H) endure(w, H, P, hard);
    else if (w.ch?.goal?.type === 'boss') readRoom(w, Math.max(0, Math.floor(d.duration - d.t)), P, hard);
    else if (d.duration - d.t > 1e-6 && challenge.TIMED.has(w.ch?.goal?.type)) w.score += Math.round(Math.floor(d.duration - d.t) * P.timeLeft * hard);
    if (w.ch?.heart) w.score += Math.round(P.heart * Math.max(0, w.ch.heart.hp) / w.ch.heart.max * hard);
    heat.bank(w);
  } else if (w.pot > 0) { w.events.push({ type: 'potLost', n: w.pot }); w.pot = 0; }
  const result = { outcome, kills: w.kills, hits: w.hits || 0, time: Math.round(d.t * 10) / 10, score: w.score };
  if (w.endureParts) result.parts = w.endureParts;
  result.value = w.score;
  result.why = outcome === 'clear' ? null : w.ch?.why ?? (outcome === 'fail' ? 'clock' : 'died');
  const g = grade(R, R.level, result);
  w.roomResult = { id: R.id, grade: g, ...result };
  w.events.push({ type: 'roomEnd', id: R.id, grade: g, ...result });
  w.over = true;
}
