// room-play.mjs — one campaign room played to its end by a bot, and the parts the daily room and the week's
// gauntlet are both built from (the pool of rooms, their bands, the twists a room can take, the lines and the strategy
// check). Each room is played (scripts/bot.mjs), the way room-tiers, the daily
// rooms (v166) and the week's gauntlet (v167) all measure a room. Shared so the three draw their lines from the same
// play: `lives`, when given, is what the hero walks in with (the gauntlet's three hits for the whole chain); the
// result carries what it walks out with.
import { createWorld, step } from '../js/sim/world.js?v=196';
import { TUNING as T } from '../js/tuning.js?v=196';
import { readFileSync } from 'node:fs';
import { rooms } from '../js/sim/director/campaign.js?v=196';
import { TWISTS, shaped } from '../js/sim/daily.js?v=196';
import { SKILLS, LINE_SKILLS, prng, think } from './bot.mjs';
import { scoreLines } from './lines.mjs';

const dt = T.sim.dt;
export const level = (id) => JSON.parse(readFileSync(new URL(`../levels/${id}.json`, import.meta.url), 'utf8'));
export function play(L, world, seed, K, turn, lives = null) {
  const w = createWorld({ seed, mode: 'campaign', room: { id: L.id, world, level: L, turn } });
  if (lives != null) w.hero.lives = lives;
  const mem = { quarry: null, lineup: null, seen: new WeakMap(), rnd: prng(seed * 31 + 7) };
  if (L.goal?.kind) mem.quarry = T.campaign.kinds[L.goal.kind] ?? L.goal.kind;
  let end = null, held = null;
  for (let i = 0; i < (L.duration + 3) / dt && !end; i++) {
    if (i % K.every === 0 || !held) held = think(w, mem, K); else held = { ...held, dash: false };
    step(w, held);
    end = w.events.find((e) => e.type === 'roomEnd') ?? null;
  }
  return { ...(end ?? { outcome: 'stuck', score: 0 }), lives: w.hero.alive ? w.hero.lives : 0 };
}
export const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };

// the rooms a day may be built on, with their campaign world's rule and look
export const POOL = rooms().map((r) => {
  const L = level(r.id), WD = T.campaign.worlds[r.world];
  return { id: r.id, world: r.world, L, d: L.plan.d, rule: WD.rule, look: r.look ?? WD.look, shaped: shaped(L) };
}).filter((b) => b.L.goal.type !== 'boss' && b.L.goal.type !== 'gauntlet');
const byD = [...POOL].sort((a, b) => a.d - b.d || a.id.localeCompare(b.id)), third = Math.ceil(byD.length / 3);
export const BAND = { low: byD.slice(0, third), mid: byD.slice(third, 2 * third), high: byD.slice(2 * third), show: POOL.filter((b) => b.shaped) };

// the twists a room can take: not the rule it already has, no second mutator or mod of its own kind
export function twistsFor(b) {
  return Object.keys(TWISTS).filter((k) => {
    const X = TWISTS[k];
    if (X.rule) return X.rule !== b.rule;
    if (X.mutator) return !(b.L.score?.mutators?.length);
    if (X.mods) return !b.L.mods;
    return false;
  });
}
export const lookFor = (b, twist) => { const X = TWISTS[twist]; return X.rule ? (b.shaped ? 'grid' : X.look) : b.look; };

// room-tiers' lines, both orientations, each the lower; null when the average bot gets through under half the time
export function roomLines(L, world, SEEDS = 16) {
  const one = (turn) => {
    const by = {};
    for (const k of LINE_SKILLS) { const rs = Array.from({ length: SEEDS }, (_, i) => play(L, world, 101 + i * 7, SKILLS[k], turn)); by[k] = { pass: rs.filter((e) => e.outcome === 'clear').length / rs.length, vs: rs.filter((e) => e.outcome === 'clear').map((e) => e.score) }; }
    return { by, tiers: by.average.pass >= 0.5 ? scoreLines({ sharp: by.sharp.vs, average: by.average.vs, rough: by.rough.vs }, { seeds: SEEDS, bank: (L.score?.mutators ?? []).includes('bank') }) : null };
  };
  const a = one(false), b = one(true);
  const pass = Object.fromEntries(LINE_SKILLS.map((k) => [k, Math.min(a.by[k].pass, b.by[k].pass)]));
  if (!a.tiers || !b.tiers) return { tiers: null, pass };
  const lo = { S: Math.min(a.tiers.S, b.tiers.S), A: Math.min(a.tiers.A, b.tiers.A), B: Math.min(a.tiers.B, b.tiers.B), C: Math.min(a.tiers.C, b.tiers.C) };
  for (const [hi, l] of [['S', 'A'], ['A', 'B'], ['B', 'C']]) if (lo[l] >= lo[hi]) lo[l] = Math.round(lo[hi] * 0.9);
  return { tiers: lo, pass };
}
// strategy.mjs's verdict: the strategy pays the sharp or the average player
export function strategyPays(L, world, SSEEDS = 12) {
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

// the boss rooms, for the gauntlet's fifth (v167): the campaign's five, each with its world's rule and look
export const BOSSES = rooms().map((r) => {
  const L = level(r.id), WD = T.campaign.worlds[r.world];
  return { id: r.id, world: r.world, L, d: L.plan.d, rule: WD.rule, look: r.look ?? WD.look, shaped: shaped(L) };
}).filter((b) => b.L.goal.type === 'boss');
