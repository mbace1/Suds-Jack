#!/usr/bin/env node
// swarms.mjs — how hard an ARCADE world's SWARM waves are, each played on its own (v188). A whole world's run
// (scripts/curve.mjs) meets one or two of them among eight waves, so what a swarm does is lost in the rest; here a
// bot is put straight at the wave, with a pod and one DASH level (what most runs carry past world 3) and lives to
// spare, and the lives it costs are counted until the next wave begins. Mean lives lost a wave, ± its standard error.
//
//   node scripts/swarms.mjs                              worlds 2-9, sharp and average, 100 seeds
//   node scripts/swarms.mjs --signature off              the swarms as they were before v188
//   node scripts/swarms.mjs --worlds 3 --signature 0.35,4 --pack 1,2     a trial: share, price a body, pack base and spread
import { createWorld, step } from '../js/sim/world.js?v=195';
import { waveKind } from '../js/sim/director/arcade.js?v=195';
import { TUNING as T } from '../js/tuning.js?v=195';
import { SKILLS, prng, think } from './bot.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const WORLDS = opt('--worlds', '2,3,4,5,6,7,8,9').split(',').map(Number), SEEDS = +opt('--seeds', 100), MODE = opt('--mode', 'arcade'), SIG = opt('--signature', null);
const S = T.waves.signature, PER = T.waves.rhythm.bossEvery;
if (SIG === 'off') { S.on = false; S.worlds = {}; } else if (SIG) { const [a, b] = SIG.split(',').map(Number); S.share = a; if (b) S.cost = b; S.worlds = {}; }
if (opt('--most', null)) S.most = +opt('--most');
if (opt('--takes', null)) S.takes = +opt('--takes');
if (opt('--pack', null)) { const [a, b] = opt('--pack').split(',').map(Number); S.pack = { base: a, rand: b }; }

function play(world, wave, seed, K) {
  const w = createWorld({ seed, mode: MODE, world }), mem = { quarry: null, lineup: null, seen: new WeakMap(), rnd: prng(seed) };
  w.dir.wave = wave - 1; w.hero.weapon = { fam: ['spread', 'rapid', 'burst'][seed % 3], level: 1 }; w.hero.dashLevel = 1; w.hero.lives = 99;
  const by = {}; let lost = 0, bodies = 0, own = 0, held = null; const seen = new Set(), kind = T.worlds.list[world - 1].species?.[0]?.[0];
  for (let i = 0; i < 60 / T.sim.dt && w.wave <= wave && !w.over; i++) {
    if (i % K.every === 0 || !held) held = think(w, mem, K); else held = { ...held, dash: false };
    step(w, held);
    for (const e of w.events) if (e.type === 'hurt') { lost++; by[e.by ?? '?'] = (by[e.by ?? '?'] || 0) + 1; }
    for (const g of w.gels) if (!g.child && !seen.has(g.id)) { seen.add(g.id); bodies++; if (g.kind === kind) own++; }
  }
  return { lost, by, bodies, own };
}
for (const world of WORLDS) for (let k = 1; k <= PER; k++) {
  const wave = (world - 1) * PER + k; if (waveKind(wave) !== 'swarm') continue;
  const cells = ['sharp', 'average'].map((s) => {
    const r = Array.from({ length: SEEDS }, (_, i) => play(world, wave, 9000 + i * 17 + wave, SKILLS[s])), m = r.reduce((a, x) => a + x.lost, 0) / SEEDS, sd = Math.sqrt(r.reduce((a, x) => a + (x.lost - m) ** 2, 0) / (SEEDS - 1));
    const by = {}; for (const x of r) for (const [q, n] of Object.entries(x.by)) by[q] = (by[q] || 0) + n;
    return `${s} ${m.toFixed(2)} ±${(sd / Math.sqrt(SEEDS)).toFixed(2)} (${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([q, n]) => `${q} ${(n / SEEDS).toFixed(2)}`).join(', ')})  ${(r.reduce((a, x) => a + x.bodies, 0) / SEEDS).toFixed(0)} bodies, ${Math.round((100 * r.reduce((a, x) => a + x.own, 0)) / Math.max(1, r.reduce((a, x) => a + x.bodies, 0)))}% own`; });
  console.log(`world ${world} wave ${wave}: ${cells.join('  |  ')}`);
}
