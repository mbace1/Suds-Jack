// waves.js — ARCADE's wave director as data: 1.x's TUNING.waves (1.x
// tuning.js:342-476) plus the numbers 1.x wrote inline in getEnemySchedule,
// spawnWave, the round loop and the round end (1.x main.js:92-389,
// 7200-7313, 8135-8148, 9318-9437, 11318-11441). The algorithm is
// js/sim/director/arcade.js; the spec it is held to is
// docs/port-1x/arcade-mode.md §2 and §10. 1.x's own arena, so every number
// ports as written. Contract: docs/SIM_CONTRACT.md.
//
// SURVIVAL (sim/director/survival.js) reads `pool` and `scale` too: keep
// their shapes.
export default {
  // [key, minWave, cost] — ORDER IS DRAW ORDER: a seeded index rolls into
  // this list, so append, never reorder (1.x tuning.js:328-330, 357-380)
  pool: [
    ['globbo', 1, 1], ['yela', 1, 1], ['spittor', 1, 2], ['fanner', 1, 2],
    ['orange', 2, 2], ['weeva', 2, 3],
    ['sludge', 3, 2], ['bambu', 3, 3], ['splitta', 3, 3],
    ['redd', 4, 3],
    ['purp', 5, 3], ['pyra', 5, 4], ['botfly', 5, 4],
    ['toro', 6, 5],
    ['warden', 7, 5],
    ['bulwark', 6, 4],
    ['siren', 8, 5],
    ['cloaker', 9, 4],
    ['magna', 10, 5],
    ['draper', 7, 5],
    ['shepherd', 4, 4],
    ['ribbon', 2, 3],
    ['slug', 2, 3],
  ],
  // the ranged types: placed deliberately (capped, spread) instead of
  // flooded (1.x tuning.js:393-394)
  shooters: ['spittor', 'fanner', 'weeva', 'orange', 'purp', 'bambu', 'pyra', 'botfly', 'cloaker', 'draper'],
  // elite behaviour modifiers — order is draw order (1.x tuning.js:395)
  affixes: ['volatile', 'swift', 'anchored'],
  // an empty draw becomes one of these at t = 0 (1.x main.js:388)
  empty: 'globbo',

  // 1.x waveScaleFor (main.js:92-105; tuning.js:344-349): speed and fire
  // clocks climb to a knee at wave 10, then creep; waves 1-5 shave a little speed
  scale: { knee: 10,
    speed: { base: 1.1, ramp: 0.09, post: 0.02, max: 2.4, easeUntil: 6, ease: 0.012 },
    interval: { base: 1.0, ramp: 0.055, post: 0.010, min: 0.35 } },

  // v54 (owner, 2026-10-27: "gentler ramp"): in the worlds, from wave `from`
  // the bodies press as wave from + (wave − from) × slope, so the 72 waves can
  // be lived through. HARDCADE presses on `hard` (v55, owner: "Hardcade should
  // be harder"): a quarter STEEPER than 1.x's own curve, where ARCADE is half.
  // Measured with the expert bot (scripts/reach.mjs, 12 seeds, v59): ARCADE's
  // runs reach wave 49 on average (two of twelve won), HARDCADE's wave 35
  // (v62, with a life back per world; 31 with none).
  // sim/director/arcade.js pressure()
  // v162 `plateau`: ARCADE's worlds past it press at its height (sim/director/arcade.js pressure)
  gentle: { from: 4, slope: 0.5, hard: 1.25, plateau: 6,
    // v59, the curve on purpose (scripts/curve.mjs, docs/CURVE.md): a world's first two
    // waves press 2 and 1 waves lower, a breather after the fall. `world` is each world's
    // own offset in waves of pressure, all 0: a weak knob (two waves easier everywhere moved
    // a world's clears by 2-3 points), kept for curve.mjs --offsets trials
    entry: [2, 1], world: [0, 0, 0, 0, 0, 0, 0, 0, 0] },

  // 1.x waveKind (main.js:129-136; tuning.js:355). Precedence
  // boss > spike > curtain > swarm; a normal wave after any other is a breather
  rhythm: { bossEvery: 8, spikeEvery: 4, curtainEvery: 6, curtainFrom: 6, swarmEvery: 3, swarmFrom: 3 },

  // 1.x waveBudgetBase (main.js:110-120; tuning.js:397-401). A curtain wave
  // budgets as normal (1.x main.js:178-179: its `curtain` and `prize` rows are
  // never read on a classic round, so they are not ported)
  budget: { base: 5, ramp: 1.8, post: 0.8, knee: 10, slack: 3, min: 6,
            kind: { boss: 2.0, spike: 1.4, swarm: 1.25, breather: 0.6, normal: 1.0 },
            early: { until: 6, base: 0.85, step: 0.03 } },

  // entry caps count list ENTRIES, not bodies (1.x main.js:228-235;
  // tuning.js:408-410); the live floor is the entry cap × liveMult, at least
  // liveMin (1.x main.js:7252-7259; tuning.js:421); children stop at the
  // live cap × childMult (1.x main.js:10608-10620; tuning.js:428)
  caps: { swarm: { base: 5, per: 1.4, max: 22 }, normal: { base: 4, per: 1, max: 14 },
          liveMult: 1.5, liveMin: 6, childMult: 2 },

  // the deliberate shooters (1.x main.js:279-297; tuning.js:431-433)
  shooterPlan: { capBase: 1, capPerWaves: 3, capMax: 5, swarmCap: 1, bossCap: 2,
                 budgetShare: 0.35, slack: 2, first: 0.8, gap: 2.5, gapRand: 1.5,
                 curtainShare: 0.6, curtainCapBonus: 2, curtainGap: 1.2 },

  // the mob's variant draw (odds = repetition) and pricing (1.x
  // tuning.js:435-444); the group fan, its stagger and push, and the twin's
  // offset (1.x main.js:7285-7304). The core applies elite hp × 2 /
  // radius × 1.2 and elitelite hp × 1.5 (TUNING.variants); the elitelite's
  // 50% affix roll is TUNING.variants.elitelite.affixChance (1.x main.js:315)
  variants: {
    normal: ['normal', 'normal', 'normal', 'elite', 'elitelite', 'twin', 'group'],
    swarm: ['group', 'group', 'twin', 'normal'],
    eliteCost: 1.6, eliteliteCost: 1.25, twinCost: 1.6,
    swarmCostMax: 2,                                  // swarm waves (and groups) draw bodies this cheap
    group: { base: 3, rand: 2, min: 3, spread: 1.5, stagger: 0.12, speedMult: 1.2 },
    twinOffset: 3,                                    // the twin lands (rng − 0.5) × 3 off, per axis
  },

  // v188 (owner, 18 Nov: "a world's own species take a bigger share of its swarm waves, with the rest of the roster
  // still in them"; 22 Dec: go): past world 1 the world's own kind has `share` of a swarm's mob spend, in packs of
  // base..base+rand-1, each body priced at `cost`. on: false is 1.x's swarm, cost 2 and under only. `worlds`: a
  // world's own numbers. The driveway's HOPPA cost a little more; the sewer keeps its swarm as it was, which is two
  // thirds SLUDGE, its favoured kind (v163), already: one or two WORMA in it cost the average bot half a life a wave
  // where the swarm cost 0.08 (scripts/swarms.mjs)
  signature: { on: true, share: 0.5, cost: 3, most: 8, takes: 3, pack: { base: 2, rand: 2 },
               worlds: { 2: { cost: 4, pack: { base: 2, rand: 1 } }, 3: { on: false }, 9: { takes: 4 } } },

  // v197: a wave's SHAPE and the side it comes from (sim/director/shapes.js). `turn` how far round the ring the next wave
  // opens from the last (shares of a turn), `first` world 1's own waves, `waves` those that draw one past it, `keep` the
  // share of the ordinary mob that stays, `kinds` the most kinds at once, `ease` a young world's share of the numbers. Each shape: `n` its small bodies (base + per ×
  // the pressure, to max), of one of `kinds`, from `at` s in, `over` s. on: false is v196
  shapes: { on: true, turn: [0.3, 0.7], first: { 3: 'flood', 4: 'pincer', 6: 'line' }, waves: [2, 3, 4, 6, 7], keep: 0.45, kinds: 3, ease: { 2: 0.7 },
            of: { flood: { n: { base: 16, per: 0.8, max: 26 }, kinds: ['yela', 'globbo', 'sludge'], at: 0.6, over: 4 },
                  pincer: { n: { base: 14, per: 0.8, max: 26 }, kinds: ['yela', 'sludge'], at: 0.6, over: 2.2, wide: 0.7 },
                  line: { n: { base: 8, per: 0.5, max: 16 }, kinds: ['globbo', 'yela'], at: 0.6, over: 2.4, after: 1.2,
                          guns: { kinds: ['spittor', 'fanner', 'orange', 'weeva'], base: 3, per: 12, max: 4, gap: 0.22, inset: 1.6 } } } },

  // a classic round is a clock, by kind (1.x tuning.js:460; the breather and
  // prize rows are never read, main.js:7248 — a breather runs 14 s)
  round: { normal: 14, swarm: 12, spike: 15, boss: 16, curtain: 15 },

  // the mob arrives as fronts across the round (1.x main.js:341-359;
  // tuning.js:462-470): front k of `count` lands at
  // (from + k/(count−1) × span) × round, its entries `stagger` apart. A front
  // PULLS IN when ≤ pullIn bodies stand, no sooner than pullGap after the last
  // front landed. `landedInit` is 1.x's "no front yet" (main.js:7250).
  // `evenFronts` is the spec's fix (arcade-mode.md §2.7 trap): 1.x's
  // per = ceil(n / count) leaves the last fronts EMPTY when n is just over a
  // multiple of count (n = 5 of 4: fronts 0,0,1,1,2 and the pour ends at 7 s
  // of 14); true spreads them k = floor(i × count / n). false = 1.x as written.
  pulses: { count: 4, span: 0.75, from: 0, stagger: 0.25, swarmStagger: 0.12,
            byKind: { swarm: { count: 5, span: 0.78 }, spike: { count: 3, span: 0.60 },
                      boss: { count: 3, span: 0.50, from: 0.28 }, curtain: { count: 3, span: 0.70 } },
            pullIn: 2, pullGap: 1.5, landedInit: -99, evenFronts: true },

  // where a body lands: 1.x's ellipse at 0.85 of the arena (1.x main.js:9359,
  // arena.js:56-60), shooters maximally separated from a seeded base angle
  // (main.js:7276-7284), everything else at i / total of the circle. 1.x has
  // NO keep-out around the hero (clearOfHero 0) and pops a body in at full
  // size the frame it is due. 2.0's body is dangerous from that frame too
  // (arcade-mode.md §10.6 #10, owner 2026-10-22: "c or less"); only its look
  // swells in, over TUNING.gel.swell.
  placement: { ring: 0.85, clearOfHero: 0 },

  // besides the shooters, these get the entrance ping (1.x main.js:9376-9380)
  ping: ['warden', 'siren', 'magna'],

  // the boss wave (1.x main.js:239-277, 9382-9400): the headliner alternates
  // per boss cycle floor(w / 8), the seed picking who opens — the TWIN PRISMS
  // (two entries) or OMEGA; WARDEN escorts min(2, floor(w / 8) − 1). Boss hp
  // is the species' `bossHp` if it has one, else 1.x's hp × 3 (BAMBU and
  // PYRA, `noHpMult`, never multiply); the core makes the radius × 1.5.
  boss: { cycle: 8, cost: 10,                              // ceil(4 × 2.5), main.js:262
          prism: { kind: 'prism', t: [0, 0.4] },            // main.js:257-258
          omega: { kind: 'omega', t: [0] },                 // main.js:260
          // 2.0 (v45): in ARCADE and HARDCADE every world ends on a boss of its
          // own — the TWIN PRISMS open the run, OMEGA closes it, and the worlds
          // between have theirs, each its world's gel grown up. null: 1.x's
          // alternation by seed, as the oracle and a run with no world have it
          worlds: ['prism', 'curbking', 'maw', 'blister', 'kettle', 'pike', 'berg', 'angler', 'omega'],
          // and there 1.x's two get the health a fight on the clock needs (v45):
          // at 1.x's 9 and 15 a player who fires all the time has them down in
          // three seconds. The worlds' own bosses carry theirs in bossHp
          worldHp: { prism: 4, omega: 12 },
          hpMult: 3,                                        // main.js:9384 (the gauntlet's 5 is cabinet-only)
          // 1.x's escort t = 2.0 + 1.5k is overwritten by the fronts (they carry
          // no boss flag, main.js:269 vs 344), so it is not ported
          escort: { kind: 'warden', max: 2, cycleOffset: 1, cost: 5 } },   // main.js:267-271

  // a CLEAR (every body dead and done dying, nothing queued): 500 × wave,
  // then a 1.5 s breather (1.x main.js:11384-11440). 1.x's clear waits for
  // the last death (`_dying`, 0.28 s: enemy.js:3006-3007, 2970-2993); 2.0
  // removes a body the step it dies, so the director holds that beat itself.
  // The white flash is 0.4 s (main.js:11393), the "WAVE N CLEAR" banner
  // 1.0 s in #66ffcc (main.js:11438-11440).
  // a boss wave fought on the clock (v42, sim/bossfight.js): the grade pays
  // its share of perWave × the wave (a wave-8 S is 8000, a clear's 4000 on
  // top); the lines are measured (tuning/bossfights.js, scripts/boss-tiers.mjs)
  // `on: false` is 1.x's boss wave (the 1.x oracle in test/director.mjs runs it so)
  bossFight: { on: true, perWave: 1000, share: { S: 1, A: 0.6, B: 0.35, C: 0.15 } },

  clear: { perWave: 500, breather: 1.5, dying: 0.28, banner: 1.0, color: 0x66ffcc, flash: 0.4 },
  // v109 (owner: "I finished world 1 quite abruptly"): a world's boss down, the floor holds `hold` s before it
  // opens — the WORLD CLEAR card, the boss's grade, the prize it dropped there to be picked up — where it used to
  // swallow the hero the same moment
  worldClear: { hold: 2.6 },

  // CHALLENGE WAVES (v36, sim/challenge.js): the campaign's goals asked of an
  // arcade wave — from wave `from`, every `every`th, never a boss wave (those
  // fall on multiples of 8, these on 5, 9, 13…). Met pays `bonus` × the wave
  // and a pod; missed pays nothing. Each kind's numbers, and `limit` its seconds.
  trial: {
    on: true, from: 5, every: 4, bonus: 500,
    gates: { count: 3, limit: 22 },
    hold: { need: 6, r: 2.6, limit: 22 },
    collect: { count: 5, every: 2.5, limit: 22 },
    combo: { streak: 8, perWave: 0.25, limit: 25 },
    protect: { hp: 6, r: 1.4, limit: 20 },
    squeeze: { warn: 1.2, move: 0.8 },   // a world's walls closing in for its challenge (TUNING.worlds.list `squeeze`)
  },

  // the wave banner, by kind (1.x WAVE_BANNER, main.js:6996-7001; 2.0 s for a
  // boss, else 1.4: main.js:8323). A curtain wave has no row and shows as normal.
  banner: { normal: { label: null, color: 0xffdd44, dur: 1.4 },
            swarm: { label: 'SWARM', color: 0x66ffcc, dur: 1.4 },
            spike: { label: 'HEAVY', color: 0xffaa44, dur: 1.4 },
            boss: { label: 'BOSS!', color: 0xff5566, dur: 2.0 } },
  // the current's call from wave 2 (1.x main.js:7226-7237, FLUID_ARCHS
  // main.js:2806 — the same order crowd.js reads); a curtain wave calls the curtain
  calls: { from: 2, archs: ['stream', 'ring', 'pincer'] },

  // the ARENA CURTAIN (v171/v177; 1.x main.js:2633-2670, 8135-8148,
  // 11318-11342; bullets-graze.md §5.6): armed on 55% of the classic waves
  // from 6, never a boss wave; a 1.1 s warning at 5–11 s into the round, then
  // a wall of slow bullets marches from one wall to the other through two
  // 3-slot gaps. `diag` shears it 0.6 off the normal; `cross` sends a second
  // wall from the next side 1.1 s later. 1.x rolled the side, the shear and
  // the gaps with Math.random; 2.0 rolls them from the run's seed.
  arenaCurtain: { from: 6, chance: 0.55,                      // main.js:8138-8142
                  cross: { from: 10, chance: 0.35 },         // main.js:8143
                  diag: { from: 8, chance: 0.45 },           // main.js:8144
                  at: { min: 5, rand: 6 },                   // main.js:8146
                  warn: 1.1, crossDelay: 1.1,                // main.js:11320, 11331
                  spacing: 0.9, inset: 0.5,                  // main.js:2659, 2665
                  gap: { width: 3, from: 2, trim: 10, apart: 5, wrapTrim: 4 },   // main.js:2660-2664
                  diagLat: 0.6, speedMult: 0.62, color: 0xff66aa },             // main.js:2654, 2668, 8145
};
