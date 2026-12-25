#!/usr/bin/env node
// probe.mjs — what a wave is like to stand in (v195). A bot plays each arcade world from its door with lives to spare
// (`lives`, so a run never ends early and every world is measured whole), and every body's life is written down. It
// answers what curve.mjs cannot: not "is it hard" but "is anything there, where does it come from, and does it ever do
// its thing before it dies".
//
//   THE FLOOR    per world: how many are alive over time, the share of the time with two or fewer (`thin`; `none` of it
//                with nobody at all), how long a wave lasts, the hits it lands
//   THE SIDES    where each wave's first body comes in, and how often a wave's first four are from one side
//   THE GELS     per species: how long one lives, the shots it takes, its MOVE (what it is known by: MOVES below, else a
//                volley) — how many ever make it, and how often — and the hits it lands
//   THE WEAPONS  how long each is held, how long a wave takes with it, and how fast bodies go down
// Boss waves are left out of all four but the last hits (scripts/boss-tiers.mjs measures those).
//
//   node scripts/probe.mjs                             worlds 1-9, 6 seeds, the average bot: about a minute on two workers
//   node scripts/probe.mjs --worlds 5,6 --seeds 20 --skill sharp
//   node scripts/probe.mjs --shape portrait            on the upright floors
//   node scripts/probe.mjs --json out.json             the bodies and waves as well, to cut another way
// The same options give the same numbers, whatever the workers do: every run is its own seed, and none reads a clock.
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { createWorld, step } from '../js/sim/world.js?v=198';
import { TUNING as T } from '../js/tuning.js?v=198';
import { SKILLS, prng, think } from './bot.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const PER = T.waves.rhythm.bossEvery, PODS = T.pickups.pods, SIDES = ['right', 'near', 'left', 'far'];   // near: the camera's side

// what a gel is known by, read off its own state: a move is counted as this turns true (a number: as it goes up)
export const MOVES = {
  globbo: ['leap', (s) => s.pounce === 'leap'], hoppa: ['hop', (s) => s.state === 'hop'], toro: ['charge', (s) => s.state === 'dashing'],
  worma: ['come up', (s) => s.state === 'up'], steama: ['vent', (s) => s.venting], bubbla: ['bolt', (s) => s.bolt > 0], salma: ['dart', (s) => s.phase === 'dart'],
  skata: ['bounce', (s) => s.bounces], glowa: ['bite', (s) => s.state === 'bite'], cloaker: ['cloak', (s) => s.state === 'cloak'], siren: ['scream', (s) => s.screams],
  draper: ['curtain', (s) => s.curtains], magna: ['pull', (s) => s.held], bambu: ['lob', (s) => s.state === 'lobbing'],
};

// one world, one seed → { bodies, waves, hurts, holds }
export function run({ world, seed, skill, shape, cap, lives }) {
  const K = SKILLS[skill], dt = T.sim.dt, w = createWorld({ seed, mode: 'arcade', world, shape }), mem = { quarry: null, lineup: null, seen: new WeakMap(), rnd: prng(seed) };
  const bodies = [], waves = [], hurts = [], holds = [], live = new Map();
  if (world > 1) { w.hero.weapon = { fam: PODS[seed % PODS.length], level: 1 }; w.hero.dashLevel = 1; }   // a run comes to a later door with a pod: each seed another
  w.hero.lives = lives;
  let held = null, W = null, out = false, before = new Set(), gun = null, H = null;
  const armed = () => { const h = w.hero.weapon; return h ? h.fam : 'gun'; };
  for (let i = 0; i < cap / dt && !w.over && !out; i++) {
    held = i % K.every === 0 || !held ? think(w, mem, K) : { ...held, dash: false };
    step(w, held);
    if (w.wave !== W?.wave && w.dir.plan && w.dir.wave === w.wave) waves.push(W = { world, seed, wave: w.wave, slot: (w.wave - 1) % PER + 1, kind: w.dir.plan.kind, gun: armed(), t: 0, none: 0, thin: 0, alive: 0, peak: 0, hurt: 0, kills: 0, sides: [] });
    if (armed() !== gun) { gun = armed(); holds.push(H = { world, seed, gun, t: 0, kills: 0 }); }
    if (!w.trans) H.t += dt;
    for (const g of w.gels) {
      let b = live.get(g.id);
      if (!b) { b = { id: g.id, kind: g.kind, size: g.size ?? 2, child: !!g.child, boss: !!g.isBoss, world, slot: W?.slot ?? 0, boss8: W?.kind === 'boss', t0: w.time, hits: 0, blocks: 0, moves: 0, was: 0 }; live.set(g.id, b); bodies.push(b); }
      const M = MOVES[g.kind]; if (M && g.s) { const now = Number(M[1](g.s) || 0); if (now > b.was) b.moves += now - b.was; b.was = now; }
    }
    // a volley: what a gel with no move of its own fired; shots inside 0.3 s are one, and the nearest of its kind fired them
    for (const b of w.bullets) if (!b.hero && !before.has(b) && !b.revenge && b.src && !MOVES[b.src]) {
      let q = null, near = 3.5; for (const g of w.gels) if (g.kind === b.src) { const d = Math.hypot(g.x - b.px, g.z - b.pz); if (d < near) { near = d; q = live.get(g.id); } }
      if (q) { if (!(w.time - q.shotAt < 0.3)) q.moves++; q.shotAt = w.time; }
    }
    before = new Set(w.bullets);
    for (const e of w.events) {
      if (e.type === 'hit' || e.type === 'block') { const b = live.get(e.id); if (b) b[e.type + 's']++; }
      else if (e.type === 'kill') { const b = live.get(e.id); if (b) { b.t1 = w.time; if (W) W.kills++; H.kills++; } }
      else if (e.type === 'hurt') { hurts.push({ world, by: e.by ?? '?', boss: W?.kind === 'boss' }); if (W) W.hurt++; }
      else if (e.type === 'spawn' && W && !e.ping && !e.boss) { const g = w.gels.find((g) => g.id === e.id); if (g && !g.child && W.sides.length < 4) W.sides.push(Math.floor(((Math.atan2(e.z / w.hz, e.x / w.hx) * 180 / Math.PI + 360 + 45) % 360) / 90)); }
      else if (e.type === 'worldOut' || e.type === 'won') out = true;
    }
    if (W && !w.trans) { let n = 0; for (const g of w.gels) if (g.alive) n++; W.t += dt; if (!n) W.none += dt; if (n <= 2) W.thin += dt; W.alive += n * dt; W.peak = Math.max(W.peak, n); }
  }
  for (const b of bodies) { b.end = b.t1 ?? w.time; delete b.was; delete b.shotAt; }
  return { world, seed, cleared: out, time: w.time, bodies, waves, hurts, holds };
}

const sum = (a, f = (x) => x) => a.reduce((n, x) => n + f(x), 0), med = (a) => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : NaN), pc = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : '–');
const fix = (n, k = 1) => (Number.isFinite(n) ? n.toFixed(k) : '–');
function table(head, rows) {
  const W = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  return [head, ...rows].map((r) => '  ' + r.map((c, i) => (i ? String(c).padStart(W[i]) : String(c).padEnd(W[i]))).join('  ')).join('\n');
}
// ± is the standard error over the runs: two probes closer than it are the same
const err = (v) => { if (v.length < 2) return 0; const m = sum(v) / v.length; return Math.sqrt(sum(v, (x) => (x - m) ** 2) / (v.length - 1) / v.length); };

export function report(runs, O) {
  const out = [], waves = runs.flatMap((r) => r.waves).filter((q) => q.kind !== 'boss' && q.t > 1), bodies = runs.flatMap((r) => r.bodies).filter((b) => !b.boss && !b.boss8), hurts = runs.flatMap((r) => r.hurts), holds = runs.flatMap((r) => r.holds);
  const worlds = [...new Set(runs.map((r) => r.world))].sort((a, b) => a - b);
  out.push(`probe — ARCADE, ${O.shape}, the ${O.skill} bot, ${O.seeds} seeds a world, ${O.lives} lives; ${bodies.length} bodies in ${waves.length} waves (the bosses' left out)`);
  const row = (name, q) => { const t = sum(q, (x) => x.t), per = new Map(); for (const x of q) { const k = `${x.world}/${x.seed}`, o = per.get(k) ?? [0, 0]; o[0] += x.thin; o[1] += x.t; per.set(k, o); }
    return [name, fix(sum(q, (x) => x.alive) / t), fix(sum(q, (x) => x.peak) / q.length), pc(sum(q, (x) => x.thin), t), `±${Math.round(100 * err([...per.values()].map(([a, b]) => a / b)))}`, pc(sum(q, (x) => x.none), t), fix(med(q.map((x) => x.t))), fix(sum(q, (x) => x.kills) / q.length), fix(sum(q, (x) => x.hurt) / q.length, 2)]; };
  out.push('\nTHE FLOOR: bodies alive over time; `thin` is the share of the time with two or fewer, `none` of it with nobody');
  out.push(table(['world', 'alive', 'peak', 'thin', '', 'none', 'wave s', 'kills', 'hits taken'], [...worlds.map((n) => row(`${n} ${T.worlds.list[n - 1]?.id ?? ''}`, waves.filter((x) => x.world === n))), row('all', waves)]));
  out.push('\nthin, by the wave of the world');
  out.push(table(['world', ...Array.from({ length: PER - 1 }, (_, i) => String(i + 1))], worlds.map((n) => [n, ...Array.from({ length: PER - 1 }, (_, i) => { const q = waves.filter((x) => x.world === n && x.slot === i + 1); return pc(sum(q, (x) => x.thin), sum(q, (x) => x.t)); })])));
  const side = (name, q) => { const c = SIDES.map((_, k) => q.filter((x) => x.sides[0] === k).length), four = q.filter((x) => x.sides.length === 4); return [name, ...c, pc(four.filter((x) => new Set(x.sides).size === 1).length, four.length), fix(sum(four, (x) => new Set(x.sides).size) / four.length)]; };
  const sided = waves.filter((x) => x.sides.length);
  out.push('\nTHE SIDES: where a wave\'s first body comes in (near: the camera\'s side), how often its first four share one side, and how many sides they use');
  out.push(table(['world', ...SIDES, 'one side', 'sides'], [...worlds.map((n) => side(n, sided.filter((x) => x.world === n))), side('all', sided)]));
  out.push('\nTHE GELS: life s (the middle one, and the ninth in ten), shots to kill, the MOVE it is known by: how many made it before they died, and one every … s alive; the hits it landed');
  const kinds = [...new Set(bodies.map((b) => b.kind))].map((k) => { const b = bodies.filter((x) => x.kind === k), dead = b.filter((x) => x.t1 !== undefined), life = dead.map((x) => x.t1 - x.t0).sort((x, y) => x - y), hit = hurts.filter((h) => !h.boss && h.by === k).length, m = sum(b, (x) => x.moves);
    return [k.toUpperCase(), b.length, fix(med(life)), fix(life[Math.floor(life.length * 0.9)]), fix(sum(dead, (x) => x.hits) / dead.length), fix(sum(b, (x) => x.blocks) / b.length), m || MOVES[k] ? (MOVES[k]?.[0] ?? 'volley') : '–', m || MOVES[k] ? pc(b.filter((x) => x.moves > 0).length, b.length) : '–', m ? fix(sum(b, (x) => x.end - x.t0) / m) : '–', hit, fix((100 * hit) / b.length)]; }).sort((a, b) => b[1] - a[1]);
  out.push(table(['gel', 'bodies', 'life', '9 in 10', 'shots', 'blocked', 'move', 'made it', 'every s', 'hits', 'per 100'], kinds));
  const other = {}; for (const h of hurts) if (!h.boss && !kinds.some((k) => k[0] === h.by.toUpperCase())) other[h.by] = (other[h.by] ?? 0) + 1;
  out.push(`  and by what is no gel: ${Object.entries(other).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}; in boss waves: ${hurts.filter((h) => h.boss).length}`);
  out.push('\nTHE WEAPONS: how long one is held (s, each time), the share of all the time, how long a wave begun with it takes, and bodies a minute');
  const all = sum(holds, (h) => h.t);
  out.push(table(['weapon', 'times', 'held s', 'of all', 'waves', 'wave s', 'kills/min'], ['gun', ...PODS].map((g) => { const h = holds.filter((x) => x.gun === g), q = waves.filter((x) => x.gun === g), t = sum(h, (x) => x.t); return [g, h.length, fix(t / h.length), pc(t, all), q.length, fix(med(q.map((x) => x.t))), fix((60 * sum(h, (x) => x.kills)) / t)]; })));
  return out.join('\n');
}

if (!isMainThread && workerData?.probe) {
  parentPort.on('message', (job) => (job ? parentPort.postMessage(run(job)) : process.exit(0)));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const O = { worlds: opt('--worlds', '1,2,3,4,5,6,7,8,9').split(',').map(Number), seeds: +opt('--seeds', 6), skill: opt('--skill', 'average'), shape: opt('--shape', 'landscape'), cap: +opt('--cap', 240), lives: 99, workers: Math.min(2, Math.max(1, +opt('--workers', 2))) };
  if (!SKILLS[O.skill]) { console.error(`no such bot: ${O.skill} (${Object.keys(SKILLS).join(', ')})`); process.exit(1); }
  const jobs = [], done = [];
  // (36 a seed apart, so five seeds in a row come in with the five pods)
  for (let s = 0; s < O.seeds; s++) for (const world of O.worlds) jobs.push({ world, seed: 4001 + s * 36 + world * 11, skill: O.skill, shape: O.shape, cap: O.cap, lives: O.lives });
  const total = jobs.length;
  await Promise.all(Array.from({ length: O.workers }, () => new Promise((ok, no) => {
    const W = new Worker(fileURLToPath(import.meta.url), { workerData: { probe: true } }), next = () => { const j = jobs.shift(); W.postMessage(j ?? null); };
    W.on('message', (r) => { done.push(r); if (process.stderr.isTTY) process.stderr.write(`\r${done.length}/${total}`); next(); }); W.on('error', no); W.on('exit', ok); next();
  })));
  if (process.stderr.isTTY) process.stderr.write('\r');
  done.sort((a, b) => a.world - b.world || a.seed - b.seed);
  console.log(report(done, O));
  if (opt('--json', null)) writeFileSync(opt('--json'), JSON.stringify(done));
}
