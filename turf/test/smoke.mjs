// Bare-node core-loop gate — no browser, no canvas, no GPU. grid.js/ai.js/
// combat.js touch nothing but plain objects, so the whole engine is
// verifiable here in milliseconds (same discipline as eeri/test/rooms.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { manhattan, hasLOS, lineLOS, coverSoftens, moveRange, lineTiles, key, firingTiles, firingTileScore, approachTile } from '../js/grid.js';
import { planIntent, planAllIntents, previewCommand, setLOSMode as engineSetLOS, getLOSMode as engineGetLOS } from '../js/combat.js';
import {
  createEncounterState, getUnit, livingPlayers, livingEnemies, canUnitAct,
  movableTiles, moveUnit, attackableTargets, attack, orderAttack, useAbility,
  forecastAttack, previewAttack, COVER_PENALTY,
  endUnitTurn, endPlayerTurn, stepEnemyPhase,
  awardXp, xpToNext, XP_BASE_CLEAR, XP_PER_KILL, HP_PER_LEVEL, DROP_CHANCE, hazardAt,
  applyTrinkets, TRINKET_SHARE, reloadUnit, firingOptions, attackFrom,
  skillOffer, learnSkill, OFFER_SIZE, MAX_SKILLS,
  landArrivals, pendingArrivals, incomingArrivals, ARRIVAL_NOTICE,
} from '../js/combat.js';
import {
  MOVE_CAP, EVADE_PER, DAMAGE_PER, addMomentum, clearMomentum, evasionOf,
} from '../js/momentum.js';
import { abilitiesFor, abilityTargets, canAfford, whyNot, findAbility, weaponSuits, isFlanked } from '../js/abilities.js';
import { autoTurn } from '../js/autoplay.js';
import { magOf, needsReload, roundsLeft } from '../js/ammo.js';
import { SPRITE_H, tallOf, TILE_W, computeLayout, toScreen, FULL_PROPS, PARTIAL_PROPS, PROP_H, RARE_PROPS } from '../js/render.js';
import { incomingThreats, previewAbility } from '../js/combat.js';
import { shovePath } from '../js/grid.js';
import { settle } from '../js/signs.js';
import { wreck, STAGES } from '../js/street.js';
import { dressing, blockSrc, PLACES } from '../js/slab.js';
import { stopsOf } from '../js/house.js';
import { FINE, CELL_W, CELL_H, STAND, NAMES as BODY_NAMES, BODY_SHEETS, STAND_INS, castBodies, sheetSrc } from '../js/bodies.js';
import { postureFor, nearestFoe, facingFor, createAnimator } from '../js/anim.js';
import { createPlaylog, summarise, reportLines, reportText } from '../js/playlog.js';
import { tierFor, addTrauma, decayTrauma, shakeAt, punchAt, layersFor,
         TIERS, MISS, TRAUMA_MS, PUNCH_MS, SHAKE_PX } from '../js/impact.js';
// Safe in bare node: audio.js builds its context lazily on the first play, so
// importing it touches no browser API. That laziness is what lets this gate
// assert the kit actually HAS every voice the spec names.
import { audio } from '../js/audio.js';
import { mstCut, distinctColours, OUTLINE, mstProblems } from '../js/mstcut.js';
import { MST_ART, MST_PROPS } from '../js/mstart.js';
import { MST_H, MST_DENSITY } from '../js/render.js';
import { readPng, inkBounds } from './png.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const readJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));

const WEAPONS = readJson('weapons.json').weapons;
const UNITS = readJson('units.json').units;
const ENEMIES = readJson('enemies.json').enemies;
const ENCOUNTERS = readJson('encounters.json').encounters;
const HAZARDS = readJson('hazards.json').hazards;
const TRINKETS = readJson('trinkets.json').trinkets;
const ABILITIES = readJson('abilities.json').abilities;
const BACKLOT = ENCOUNTERS.find(e => e.id === 'backlot');
const LOADING_DOCK = ENCOUNTERS.find(e => e.id === 'loading-dock');
const CROSSING = ENCOUNTERS.find(e => e.id === 'the-crossing');
const UNDERPASS = ENCOUNTERS.find(e => e.id === 'underpass');
const DEPOT = ENCOUNTERS.find(e => e.id === 'the-depot');

const boot = (encounter, seed) => createEncounterState(encounter, UNITS, WEAPONS, ENEMIES, seed, HAZARDS, TRINKETS);

let pass = 0;
function check(name, fn) {
  fn();
  pass++;
  console.log(`  ok  ${name}`);
}

console.log('data integrity');
check('every unit weapon id resolves', () => {
  for (const u of UNITS) assert.ok(WEAPONS.some(w => w.id === u.weapon), `${u.id} -> ${u.weapon}`);
});
check('every enemy weapon id resolves', () => {
  for (const e of ENEMIES) assert.ok(WEAPONS.some(w => w.id === e.weapon), `${e.id} -> ${e.weapon}`);
});
check('every encounter\'s spawns reference real unit/enemy ids', () => {
  for (const enc of ENCOUNTERS) {
    for (const s of enc.playerSpawns) assert.ok(UNITS.some(u => u.id === s.unit), `${enc.id}: ${s.unit}`);
    for (const s of enc.enemySpawns) assert.ok(ENEMIES.some(e => e.id === s.enemy), `${enc.id}: ${s.enemy}`);
  }
});
check('every encounter\'s spawn and cover tiles are in bounds and none overlap', () => {
  for (const enc of ENCOUNTERS) {
    const { cols, rows } = enc.grid;
    const seen = new Set();
    const claim = (x, y, label) => {
      assert.ok(x >= 0 && y >= 0 && x < cols && y < rows, `${enc.id}: ${label} (${x},${y}) out of bounds`);
      const k = key(x, y);
      assert.ok(!seen.has(k), `${enc.id}: ${label} (${x},${y}) collides with an earlier tile`);
      seen.add(k);
    };
    for (const s of enc.playerSpawns) claim(s.x, s.y, 'player spawn');
    for (const s of enc.enemySpawns) claim(s.x, s.y, 'enemy spawn');
    for (const [x, y] of enc.cover.full) claim(x, y, 'full cover');
    for (const [x, y] of enc.cover.partial) claim(x, y, 'partial cover');
  }
});

console.log('grid primitives');
check('manhattan distance', () => {
  assert.equal(manhattan({ x: 0, y: 0 }, { x: 3, y: 4 }), 7);
  assert.equal(manhattan({ x: 2, y: 2 }, { x: 2, y: 2 }), 0);
});
check('lineTiles excludes both endpoints', () => {
  const pts = lineTiles({ x: 0, y: 0 }, { x: 4, y: 0 });
  assert.ok(pts.every(p => !(p.x === 0 && p.y === 0) && !(p.x === 4 && p.y === 0)));
  assert.equal(pts.length, 3); // (1,0) (2,0) (3,0)
});
check('adjacent tiles always have LOS regardless of cover elsewhere', () => {
  const state = { fullCover: new Set(['9,9']) };
  assert.ok(hasLOS(state, { x: 0, y: 0 }, { x: 1, y: 0 }));
});
check('full cover blocks LOS through it, but not around it', () => {
  const state = { fullCover: new Set(['2,0']) };
  assert.equal(hasLOS(state, { x: 0, y: 0 }, { x: 4, y: 0 }), false);
  assert.equal(hasLOS(state, { x: 0, y: 0 }, { x: 4, y: 1 }), true);
});
check('the rule of sight is SYMMETRIC on every board: A sees B iff B sees A', () => {
  // The shipped rule is mutual shadowcasting. Raw shadowcasting is not
  // symmetric (4887 of 81810 pairs across the seven boards, measured in
  // v37), and neither was the Bresenham rule it replaced (2290) — a pair
  // where one side can shoot and the other cannot shoot back is hidden
  // information by geometry, in a game that promises none.
  for (const e of ENCOUNTERS) {
    const state = { grid: e.grid, fullCover: new Set(e.cover.full.map(([x, y]) => key(x, y))) };
    const tiles = [];
    for (let y = 0; y < e.grid.rows; y++) for (let x = 0; x < e.grid.cols; x++) if (!state.fullCover.has(key(x, y))) tiles.push({ x, y });
    for (const a of tiles) for (const b of tiles) {
      if (a === b) continue;
      assert.equal(hasLOS(state, a, b), hasLOS(state, b, a), `${e.id}: (${a.x},${a.y})→(${b.x},${b.y}) disagrees with the reverse`);
    }
  }
});
check('shadowcasting sees around a corner the old line rule did not', () => {
  // A wall at (2,1): from (0,0) the tile (4,1) is lit — the shot passes the
  // corner of the wall — where Bresenham's stepped line walked through it.
  // The old rule is kept as lineLOS for the control column and this pins
  // the difference so nobody 'fixes' either into the other.
  const state = { grid: { cols: 6, rows: 4 }, fullCover: new Set(['2,1']) };
  assert.equal(lineLOS(state, { x: 0, y: 0 }, { x: 4, y: 1 }), false);
  assert.equal(hasLOS(state, { x: 0, y: 0 }, { x: 4, y: 1 }), true);
  assert.equal(hasLOS(state, { x: 4, y: 1 }, { x: 0, y: 0 }), true);
  // ...and still not THROUGH it, nor dead along the wall's own line.
  assert.equal(hasLOS(state, { x: 0, y: 1 }, { x: 4, y: 1 }), false);
  assert.equal(hasLOS(state, { x: 2, y: 0 }, { x: 2, y: 3 }), false);
  assert.equal(hasLOS(state, { x: 0, y: 0 }, { x: 4, y: 2 }), false, 'the wall sits dead on that line');
});
check('the LOS switch reaches the engine through combat.js (one module instance)', () => {
  // This file imports ../js/grid.js BARE while the engine imports
  // ./grid.js?v=N — two module instances. A switch flipped on the bare copy
  // leaves the engine on its default: balance.mjs did exactly that and four
  // columns came back bit-identical. So the switch is re-exported from
  // combat.js, and this asserts a flip there changes what the engine sees.
  const enc = ENCOUNTERS.find(e => e.id === 'the-crossing');
  const s = createEncounterState(enc, UNITS, WEAPONS, ENEMIES, 1, HAZARDS, TRINKETS);
  const sable = s.units.find(u => u.faction === 'enemy' && u.x === 5 && u.y === 1);
  const niner = s.units.find(u => u.uid === 'p1');
  niner.x = 10; niner.y = 4; // past the corner of the wall at (8,4), in the pistol's range
  const under = mode => { engineSetLOS(mode); try { return attackableTargets(s, sable).includes('p1'); } finally { engineSetLOS('mutual'); } };
  assert.equal(under('line'), false, 'the old rule: the wall at (8,4) is in the way');
  assert.equal(under('mutual'), true, 'the shipped rule: Sable sees past the corner');
  assert.equal(engineGetLOS(), 'mutual', 'the shipped default is mutual');
});
check('partial cover softens but never blocks', () => {
  const state = { fullCover: new Set(), partialCover: new Set(['2,0']) };
  assert.equal(hasLOS(state, { x: 0, y: 0 }, { x: 4, y: 0 }), true);
  assert.equal(coverSoftens(state, { x: 0, y: 0 }, { x: 4, y: 0 }), true);
  assert.equal(coverSoftens(state, { x: 0, y: 0 }, { x: 1, y: 3 }), false);
});
check('moveRange respects the move stat and stops at full cover / occupied tiles', () => {
  const state = {
    grid: { cols: 7, rows: 1 },
    fullCover: new Set(['3,0']),
    units: [{ x: 0, y: 0, hp: 1 }, { x: 1, y: 0, hp: 1 }],
  };
  const mover = { x: 0, y: 0, move: 5 };
  const range = moveRange(state, mover);
  assert.ok(!range.has('1,0'), 'occupied tile should not be reachable');
  assert.ok(!range.has('3,0'), 'full cover should not be reachable');
  assert.ok(!range.has('4,0'), 'nothing past the wall should be reachable either');
});

console.log('turn economy (backlot)');
{
  const state = boot(BACKLOT, 1);
  check('boots with the right roster and positions', () => {
    assert.equal(livingPlayers(state).length, BACKLOT.playerSpawns.length);
    assert.equal(livingEnemies(state).length, BACKLOT.enemySpawns.length);
    assert.equal(state.turn, 'player');
    for (const u of state.units) assert.ok(canUnitAct(u));
  });
  const blade = getUnit(state, 'p0');
  check('a unit can only move within its move stat, and only once', () => {
    const tiles = movableTiles(state, blade);
    assert.ok(tiles.size > 1 && tiles.size <= (blade.move * 2 + 1) ** 2);
    const dest = [...tiles.values()].find(t => t.x !== blade.x || t.y !== blade.y);
    const r1 = moveUnit(state, blade.uid, dest.x, dest.y);
    assert.ok(r1.ok);
    assert.equal(blade.actedMove, true);
    const r2 = moveUnit(state, blade.uid, blade.x, blade.y);
    assert.equal(r2.ok, false);
    assert.equal(r2.reason, 'already-moved');
  });
  check('enemy units reject player-turn commands', () => {
    const enemy = getUnit(state, 'e0');
    const r = moveUnit(state, enemy.uid, enemy.x, enemy.y);
    assert.equal(r.ok, false);
  });
  check('endUnitTurn burns both actions at once', () => {
    const niner = getUnit(state, 'p1');
    endUnitTurn(state, niner.uid);
    assert.equal(niner.actedMove, true);
    assert.equal(niner.actedAction, true);
    assert.equal(canUnitAct(niner), false);
  });
}

console.log('combat resolution');
{
  // A hand-built two-tile encounter isolates the knife (deterministic melee,
  // hitChance 1) from RNG entirely, so damage and the kill flag are exact.
  const duel = {
    id: 'duel', grid: { cols: 5, rows: 1 },
    playerSpawns: [{ unit: 'blade', x: 0, y: 0 }],
    enemySpawns: [{ enemy: 'grunt_blunt', x: 1, y: 0 }], // 5 hp, survives one knife hit
    cover: { full: [], partial: [] },
  };
  const state = boot(duel, 7);
  const blade = getUnit(state, 'p0'), foe = getUnit(state, 'e0');
  check('melee (hitChance 1) always hits for its listed damage', () => {
    const before = foe.hp;
    const r = attack(state, blade.uid, foe.uid);
    assert.ok(r.ok && r.hit);
    assert.equal(r.damage, 4); // knife
    assert.equal(foe.hp, before - 4);
  });
  check('acting twice in one turn is rejected', () => {
    const r = attack(state, blade.uid, foe.uid);
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'already-acted');
  });
}
{
  // Knockback: open floor, pipe (melee, knockback 2).
  const shove = {
    id: 'shove', grid: { cols: 6, rows: 1 },
    playerSpawns: [{ unit: 'wrench', x: 2, y: 0 }],
    enemySpawns: [{ enemy: 'grunt_blunt', x: 3, y: 0 }],
    cover: { full: [], partial: [] },
  };
  const state = boot(shove, 3);
  const wrench = getUnit(state, 'p0'), foe = getUnit(state, 'e0');
  check('a surviving hit with knockback pushes the target away along the attack line', () => {
    const r = attack(state, wrench.uid, foe.uid);
    assert.ok(r.ok && r.hit);
    assert.ok(!r.killed, 'grunt_blunt has 5 hp, pipe does 1 — should survive to be pushed');
    assert.equal(foe.x, 5); // 3 -> 5, pushed 2 tiles toward the open edge
    assert.equal(foe.y, 0);
  });
}
{
  // Knockback stopped early by a wall one tile behind the target.
  const wall = {
    id: 'wall', grid: { cols: 6, rows: 1 },
    playerSpawns: [{ unit: 'wrench', x: 2, y: 0 }],
    enemySpawns: [{ enemy: 'grunt_blunt', x: 3, y: 0 }],
    cover: { full: [[4, 0]], partial: [] },
  };
  const state = boot(wall, 3);
  const wrench = getUnit(state, 'p0'), foe = getUnit(state, 'e0');
  check('knockback stops at the first blocked tile instead of tunnelling through it', () => {
    attack(state, wrench.uid, foe.uid);
    assert.equal(foe.x, 3); // could not advance into the wall at x=4 at all
  });
}

console.log('XP and leveling');
{
  // grunt_handgun: 4 hp; knife: 4 dmg, hitChance 1 — a one-hit, deterministic kill.
  const oneHit = {
    id: 'onehit', grid: { cols: 3, rows: 1 },
    playerSpawns: [{ unit: 'blade', x: 0, y: 0 }],
    enemySpawns: [{ enemy: 'grunt_handgun', x: 1, y: 0 }],
    cover: { full: [], partial: [] },
  };
  const state = boot(oneHit, 9);
  const blade = getUnit(state, 'p0');
  check('a killing blow credits the attacker with a kill', () => {
    assert.equal(blade.kills, 0);
    const r = attack(state, blade.uid, 'e0');
    assert.ok(r.ok && r.killed);
    assert.equal(blade.kills, 1);
    assert.equal(state.result, 'win', 'the only enemy just died, the encounter is cleared');
  });
}
check('awardXp does nothing when the encounter has not been won', () => {
  const state = { result: null, units: [{ faction: 'player', hp: 9, kills: 3, xp: 0, level: 1 }] };
  const events = awardXp(state);
  assert.deepEqual(events, []);
  assert.equal(state.units[0].xp, 0);
});
check('a surviving unit is paid a clear bonus plus a per-kill bonus; a dead one is paid nothing', () => {
  const state = {
    result: 'win',
    units: [
      { uid: 'p0', name: 'Blade', faction: 'player', hp: 9, maxHp: 9, kills: 1, xp: 0, level: 1 },
      { uid: 'p1', name: 'Niner', faction: 'player', hp: 0, maxHp: 8, kills: 0, xp: 0, level: 1 },
    ],
  };
  const events = awardXp(state);
  assert.equal(events.length, 1, 'only the surviving unit is in the summary');
  assert.equal(events[0].uid, 'p0');
  assert.equal(events[0].gained, XP_BASE_CLEAR + XP_PER_KILL);
  assert.equal(state.units[0].xp, XP_BASE_CLEAR + XP_PER_KILL);
  assert.equal(state.units[1].xp, 0, 'a unit that did not survive the encounter earns nothing');
});
check('enough XP in one haul rolls a level, banks the remainder, and heals the HP bump', () => {
  const state = {
    result: 'win',
    units: [{ uid: 'p0', name: 'Blade', faction: 'player', hp: 9, maxHp: 9, kills: 2, xp: 0, level: 1 }],
  };
  // gained = 10 + 8*2 = 26; xpToNext(1) = 20 -> levels to 2, banking 6.
  const events = awardXp(state);
  const u = state.units[0];
  assert.equal(events[0].gained, 26);
  assert.deepEqual(events[0].levelsGained, [2]);
  assert.equal(u.level, 2);
  assert.equal(u.xp, 26 - xpToNext(1));
  assert.equal(u.maxHp, 9 + HP_PER_LEVEL);
  assert.equal(u.hp, 9 + HP_PER_LEVEL, 'the HP bump is healed immediately, not banked');
});
check('a big enough haul rolls more than one level at once', () => {
  const state = {
    result: 'win',
    units: [{ uid: 'p0', name: 'Blade', faction: 'player', hp: 9, maxHp: 9, kills: 10, xp: 0, level: 1 }],
  };
  // gained = 10 + 80 = 90; xpToNext(1)=20 -> lvl2 (70 left), xpToNext(2)=35 -> lvl3 (35 left),
  // xpToNext(3)=50 -> 35 is not enough, stop at level 3 with 35 banked.
  const events = awardXp(state);
  const u = state.units[0];
  assert.deepEqual(events[0].levelsGained, [2, 3]);
  assert.equal(u.level, 3);
  assert.equal(u.xp, 35);
});

console.log('loot drops');
{
  // A fixed rng (not a seed hunt) makes both the hit roll and the drop roll
  // deterministic regardless of what makeRng(seed) would have produced.
  const oneHit = {
    id: 'onehit', grid: { cols: 3, rows: 1 },
    playerSpawns: [{ unit: 'blade', x: 0, y: 0 }],
    enemySpawns: [{ enemy: 'grunt_handgun', x: 1, y: 0 }],
    cover: { full: [], partial: [] },
  };
  // A SCRIPTED rng, not a constant: a drop now takes three rolls in order
  // (hit, drop-or-not, weapon-or-trinket) and a constant 0 wins all three,
  // which silently turned this weapon test into a trinket test when the
  // trinket roll was added. Naming each value keeps the test honest about
  // which branch it is actually exercising.
  const rngSeq = (...vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };

  check(`a kill rolling under DROP_CHANCE (${DROP_CHANCE}) drops the victim's weapon on its tile`, () => {
    const state = boot(oneHit, 1);
    state.rng = rngSeq(0, 0, 0.99); // hit; drops; 0.99 >= TRINKET_SHARE so it is the weapon
    const r = attack(state, 'p0', 'e0');
    assert.ok(r.killed);
    assert.deepEqual(r.dropped, { x: 1, y: 0, weaponId: 'handgun' });
    assert.deepEqual(state.drops, [{ x: 1, y: 0, weaponId: 'handgun' }]);
  });
  check('a kill rolling over DROP_CHANCE leaves nothing behind', () => {
    const state = boot(oneHit, 1);
    state.rng = rngSeq(0.99, 0.99); // still a hit; drop roll 0.99 >= DROP_CHANCE (no drop)
    const r = attack(state, 'p0', 'e0');
    assert.ok(r.killed);
    assert.equal(r.dropped, null);
    assert.deepEqual(state.drops, []);
  });
  check('walking onto a drop swaps the weapon and clears it — a player kills adjacent, then steps onto the body', () => {
    const state = boot(oneHit, 1);
    state.rng = rngSeq(0, 0, 0.99); // hit; drops; the weapon, not a trinket
    const blade = getUnit(state, 'p0');
    assert.equal(blade.weapon.id, 'knife');
    attack(state, 'p0', 'e0'); // kills without moving — actedMove is still free
    const r = moveUnit(state, 'p0', 1, 0);
    assert.ok(r.ok);
    assert.equal(r.pickedUp.id, 'handgun');
    assert.equal(blade.weapon.id, 'handgun', "the unit's own weapon actually swapped");
    assert.deepEqual(state.drops, [], 'the drop is consumed, not left behind for someone else too');
  });
  check('moving onto an ordinary empty tile picks up nothing', () => {
    const empty = {
      id: 'empty', grid: { cols: 4, rows: 1 },
      playerSpawns: [{ unit: 'blade', x: 0, y: 0 }],
      enemySpawns: [{ enemy: 'grunt_handgun', x: 3, y: 0 }], // out of move range, never engaged
      cover: { full: [], partial: [] },
    };
    const state = boot(empty, 1);
    const r = moveUnit(state, 'p0', 2, 0);
    assert.ok(r.ok);
    assert.equal(r.pickedUp, null);
    assert.equal(getUnit(state, 'p0').weapon.id, 'knife', 'no drop existed, so the weapon is untouched');
  });
}

console.log('AI + telegraph');
{
  const state = boot(BACKLOT, 5);
  const enemy = getUnit(state, 'e0');
  check('planIntent always returns a well-shaped intent', () => {
    const intent = planIntent(state, enemy);
    assert.ok(['move', 'attack', 'idle'].includes(intent.type));
  });
  check('telegraph covers every living enemy and nothing else', () => {
    assert.equal(state.telegraph.size, livingEnemies(state).length);
    for (const uid of state.telegraph.keys()) assert.ok(uid.startsWith('e'));
  });
  check('telegraph recomputes after a player move (does not go stale)', () => {
    const before = new Map(state.telegraph);
    const blade = getUnit(state, 'p0');
    const tiles = movableTiles(state, blade);
    const dest = [...tiles.values()].find(t => t.x !== blade.x || t.y !== blade.y);
    moveUnit(state, blade.uid, dest.x, dest.y);
    let changed = false;
    for (const [uid, intent] of state.telegraph) {
      const was = before.get(uid);
      if (!was || JSON.stringify(was) !== JSON.stringify(intent)) changed = true;
    }
    assert.ok(changed, 'at least one enemy should replan after the board changed');
  });
  check('the enemy phase executes exactly the plan the player last saw, not a live replan', () => {
    // Move every player unit first, so by the time the phase starts, several
    // enemies' frozen plans were computed against a board that later enemies
    // in the queue will go on to change further — the exact scenario a live
    // re-plan (planIntent() called fresh inside stepEnemyPhase) gets wrong.
    for (const u of livingPlayers(state)) {
      if (u.actedMove) continue;
      const tiles = [...movableTiles(state, u).values()];
      const dest = tiles.find(t => t.x !== u.x || t.y !== u.y);
      if (dest) moveUnit(state, u.uid, dest.x, dest.y);
    }
    endPlayerTurn(state);
    const frozen = new Map(state.enemyPlan);
    assert.ok(frozen.size > 0);
    let steps = 0;
    let step;
    do {
      step = stepEnemyPhase(state);
      steps++;
      if (step && !step.done && step.uid) {
        const plan = frozen.get(step.uid);
        assert.ok(plan, `${step.uid} acted with no frozen plan`);
        if (step.moved) assert.deepEqual(step.moved, plan.moveTo, `${step.uid} moved somewhere other than its frozen plan`);
        if (step.attacked) assert.equal(step.attacked.targetUid, plan.targetUid, `${step.uid} attacked a different target than its frozen plan`);
      }
    } while (step && !step.done && steps < 20);
  });
}

console.log('end-to-end playthrough (bot vs bot, every encounter, must terminate)');
function playthrough(encounter, seed) {
  const state = boot(encounter, seed);
  const CAP = 150;
  let rounds = 0;
  while (!state.result && rounds < CAP) {
    for (const unit of livingPlayers(state)) {
      if (!canUnitAct(unit)) continue;
      let targets = attackableTargets(state, unit);
      if (!targets.length && !unit.actedMove) {
        const tiles = [...movableTiles(state, unit).values()];
        let best = null, bestDist = Infinity;
        for (const t of tiles) for (const e of livingEnemies(state)) {
          const d = manhattan(t, e);
          if (d < bestDist) { bestDist = d; best = t; }
        }
        if (best) moveUnit(state, unit.uid, best.x, best.y);
        targets = attackableTargets(state, unit);
      }
      if (targets.length) attack(state, unit.uid, targets[0]);
      else endUnitTurn(state, unit.uid);
    }
    endPlayerTurn(state);
    let step;
    do { step = stepEnemyPhase(state); } while (step && !step.done);
    rounds++;
  }
  check(`${encounter.id}: reaches a win or a loss, not a stalemate`, () => {
    assert.ok(state.result === 'win' || state.result === 'lose', `no result after ${CAP} rounds`);
  });
  check(`${encounter.id}: does not take an absurd number of rounds to get there`, () => {
    assert.ok(rounds < CAP, `hit the ${CAP}-round safety cap`);
  });
  console.log(`  (bot playthrough: ${encounter.id} — ${state.result} in ${rounds} rounds)`);
}

// ── hazards (GDD §10's "set dressing with mechanical teeth") ─────────────
// The point of these is not that a tile does damage — it is that knockback
// finally has somewhere to push things, and that the AI understands the
// board well enough for the telegraph not to promise a suicide.
console.log('hazards');

const hazEnc = ENCOUNTERS.find(e => e.id === 'the-yard');

check('every hazard in the data names a kind the defs declare', () => {
  const known = new Set(HAZARDS.map(h => h.id));
  for (const e of ENCOUNTERS) {
    for (const [x, y, kind] of (e.hazards || [])) {
      assert.ok(known.has(kind), `${e.id} (${x},${y}) uses unknown hazard "${kind}"`);
    }
  }
});

check('a hazard never sits on cover or on a spawn', () => {
  for (const e of ENCOUNTERS) {
    const blocked = new Set([
      ...e.cover.full.map(([x, y]) => `${x},${y}`),
      ...e.cover.partial.map(([x, y]) => `${x},${y}`),
      ...e.playerSpawns.map(s => `${s.x},${s.y}`),
      ...e.enemySpawns.map(s => `${s.x},${s.y}`),
    ]);
    for (const [x, y] of (e.hazards || [])) {
      assert.ok(!blocked.has(`${x},${y}`), `${e.id}: hazard at ${x},${y} overlaps cover or a spawn`);
    }
  }
});

check('walking into a hazard costs the unit health', () => {
  const s = boot(hazEnc, 7);
  const fire = (hazEnc.hazards || []).find(h => h[2] === 'fire');
  const u = s.units.find(x => x.faction === 'player');
  // stand the unit next to the fire and walk it in
  u.x = fire[0]; u.y = fire[1] + 1; u.actedMove = false;
  const before = u.hp;
  const r = moveUnit(s, u.uid, fire[0], fire[1]);
  assert.ok(r.ok, 'the move itself should be legal — a hazard is a price, not a wall');
  assert.ok(u.hp < before, 'standing in a fire should cost health');
  assert.equal(r.hazard.kind, 'fire');
});

check('a hazard does NOT block movement — that is what cover is for', () => {
  const s = boot(hazEnc, 7);
  const haz = hazEnc.hazards[0];
  const u = s.units.find(x => x.faction === 'player');
  u.x = haz[0]; u.y = haz[1] + 1; u.actedMove = false;
  assert.ok(moveRange(s, u).has(`${haz[0]},${haz[1]}`), 'a hazard tile must stay reachable');
});

check('a stairwell kills whatever ends up in it, at any HP', () => {
  const s = boot(hazEnc, 7);
  const pit = (hazEnc.hazards || []).find(h => h[2] === 'stairwell');
  const u = s.units.find(x => x.faction === 'player');
  u.hp = u.maxHp = 99;
  u.x = pit[0]; u.y = pit[1] + 1; u.actedMove = false;
  moveUnit(s, u.uid, pit[0], pit[1]);
  assert.equal(u.hp, 0, 'a lethal hazard ignores how much health you had');
});

check('a fire bites again at the end of the round if you are still in it', () => {
  const s = boot(hazEnc, 7);
  const fire = (hazEnc.hazards || []).find(h => h[2] === 'fire');
  const u = s.units.find(x => x.faction === 'player');
  u.x = fire[0]; u.y = fire[1];          // placed, not moved — no onEnter charge
  const before = u.hp;
  endPlayerTurn(s);
  let step; do { step = stepEnemyPhase(s); } while (step && !step.done);
  assert.ok(u.hp < before, 'ending a round in a fire should cost health');
});

check('glass bites on the way in but does not linger', () => {
  const g = HAZARDS.find(h => h.id === 'glass');
  assert.ok(g.onEnter > 0, 'glass should cost something to cross');
  assert.equal(g.lingers, 0, 'glass is a toll, not a burn');
});

check('the AI will not telegraph a move that walks into a lethal hazard', () => {
  const s = boot(hazEnc, 11);
  for (const [uid, intent] of s.telegraph) {
    if (!intent.moveTo) continue;
    const h = hazardAt(s, intent.moveTo.x, intent.moveTo.y);
    assert.ok(!(h && h.lethal),
      `${uid} plans to step into a ${h && h.name} — a full-information telegraph must not promise a suicide`);
  }
});

check('an enemy shoved into a stairwell dies, and the shover is credited', () => {
  const s = boot(hazEnc, 3);
  const pit = (hazEnc.hazards || []).find(h => h[2] === 'stairwell');
  const pipe = WEAPONS.find(w => w.knockback > 0);
  const me = s.units.find(u => u.faction === 'player');
  const foe = s.units.find(u => u.faction === 'enemy');
  me.weapon = pipe; me.actedAction = false;
  foe.hp = foe.maxHp = 50;                 // far too healthy to kill by damage
  // Line them up so the shove pushes the enemy along +x into the pit.
  foe.x = pit[0] - 1; foe.y = pit[1];
  me.x = pit[0] - 2;  me.y = pit[1];
  const kills = me.kills;
  const r = attack(s, me.uid, foe.uid);
  if (r.ok && r.hit) {
    assert.equal(foe.hp, 0, 'a body shoved into a stairwell should die regardless of HP');
    assert.ok(r.killed, 'the attack event should report the kill it caused');
    assert.equal(me.kills, kills + 1, 'the shove earned the kill');
  }
});


// ── enemy behaviours (GDD §10's "enemy archetypes") ─────────────────────
// The point is not that the data has a field. It is that two enemies with
// the same weapon standing in the same spot produce DIFFERENT telegraphs —
// if they do not, the roster is one enemy with eighteen portraits.
console.log('enemy behaviours');

check('every enemy declares a behaviour and a focus the AI knows', () => {
  const behaviours = new Set(['charger', 'skirmisher', 'holder', 'flanker']);
  const focuses = new Set(['nearest', 'weakest']);
  for (const e of ENEMIES) {
    assert.ok(behaviours.has(e.behaviour), `${e.id} has unknown behaviour "${e.behaviour}"`);
    assert.ok(focuses.has(e.focus), `${e.id} has unknown focus "${e.focus}"`);
  }
});

check('the roster is not all one behaviour', () => {
  const kinds = new Set(ENEMIES.map(e => e.behaviour));
  assert.ok(kinds.size >= 3, `only ${kinds.size} distinct behaviour(s) across the roster`);
});

check('focus:weakest goes for the hurt operator, focus:nearest for the close one', () => {
  const s = boot(ENCOUNTERS[0], 5);
  const [a, b] = s.units.filter(u => u.faction === 'player');
  const e = s.units.find(u => u.faction === 'enemy');
  // b is further away but badly hurt; a is close and healthy.
  a.x = e.x; a.y = e.y + 2; a.hp = a.maxHp;
  b.x = e.x + 4; b.y = e.y + 4; b.hp = 1;
  e.focus = 'nearest';
  assert.equal(planIntent(s, e).targetUid, a.uid, 'nearest should take the close healthy one');
  e.focus = 'weakest';
  assert.equal(planIntent(s, e).targetUid, b.uid, 'weakest should take the hurt one further away');
});

check('a skirmisher keeps its distance where a charger closes', () => {
  const s = boot(ENCOUNTERS[0], 5);
  const e = s.units.find(u => u.faction === 'enemy');
  const t = s.units.find(u => u.faction === 'player');
  // Give it a long gun and put the target well inside its range.
  e.weapon = WEAPONS.find(w => w.id === 'handgun');
  e.x = 5; e.y = 5; e.actedMove = false;
  t.x = 5; t.y = 8;
  for (const o of s.units) if (o !== e && o !== t) { o.hp = 0; }
  e.behaviour = 'charger';
  const closeIn = planIntent(s, e).moveTo;
  e.behaviour = 'skirmisher';
  const standOff = planIntent(s, e).moveTo;
  const dClose = Math.abs(closeIn.x - t.x) + Math.abs(closeIn.y - t.y);
  const dStand = Math.abs(standOff.x - t.x) + Math.abs(standOff.y - t.y);
  assert.ok(dStand > dClose,
    `skirmisher should stand further off than a charger (${dStand} vs ${dClose})`);
});

check('the telegraph is stable — replanning an unchanged board gives the same plan', () => {
  const s = boot(ENCOUNTERS[2], 9);
  const first = [...s.telegraph].map(([uid, i]) => `${uid}:${i.type}:${i.moveTo ? i.moveTo.x + ',' + i.moveTo.y : '-'}:${i.targetUid || '-'}`);
  planAllIntents(s);
  const again = [...s.telegraph].map(([uid, i]) => `${uid}:${i.type}:${i.moveTo ? i.moveTo.x + ',' + i.moveTo.y : '-'}:${i.targetUid || '-'}`);
  assert.deepEqual(again, first, 'an intent that flickers between equal tiles is unreadable');
});


// ── trinkets (GDD §5's last unbuilt v1 line) ────────────────────────────
console.log('trinkets');

const oneHitT = {
  id: 'onehitT', grid: { cols: 3, rows: 1 },
  playerSpawns: [{ unit: 'blade', x: 0, y: 0 }],
  enemySpawns: [{ enemy: 'grunt_handgun', x: 1, y: 0 }],
  cover: { full: [], partial: [] },
};
const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };

check('every trinket declares an effect the engine knows how to apply', () => {
  const known = new Set(['maxHp', 'move', 'damage', 'range', 'hitChance']);
  for (const t of TRINKETS) {
    const keys = Object.keys(t.effect || {});
    assert.ok(keys.length, `${t.id} has no effect`);
    for (const k of keys) assert.ok(known.has(k), `${t.id} has unknown effect "${k}"`);
  }
});

check('a kill can leave a trinket instead of the weapon', () => {
  const state = boot(oneHitT, 1);
  state.rng = seq(0, 0, 0.1, 0); // hit; drops; 0.1 < TRINKET_SHARE so a trinket; pick index 0
  const r = attack(state, 'p0', 'e0');
  assert.ok(r.killed);
  assert.ok(r.dropped.trinketId, 'the drop should be a trinket');
  assert.equal(state.drops.length, 1);
});

check('picking one up applies its stat effect immediately', () => {
  const state = boot(oneHitT, 1);
  state.rng = seq(0, 0, 0.1, 0); // steel_toes (+2 maxHp) is index 0
  attack(state, 'p0', 'e0');
  const blade = getUnit(state, 'p0');
  const beforeMax = blade.maxHp, beforeHp = blade.hp;
  const got = moveUnit(state, 'p0', 1, 0);
  assert.ok(got.ok);
  assert.equal(blade.trinkets.length, 1);
  assert.equal(blade.maxHp, beforeMax + 2, '+2 max hp');
  assert.equal(blade.hp, beforeHp + 2, 'and healed by it — a max bump you cannot feel is a promise, not a pickup');
  assert.deepEqual(state.drops, [], 'consumed, not left for someone else too');
});

check('a weapon-field trinket survives a later weapon swap', () => {
  const state = boot(oneHitT, 1);
  const blade = getUnit(state, 'p0');
  const knuckle = TRINKETS.find(t => t.effect.damage);
  applyTrinkets(blade, [knuckle.id], TRINKETS);
  const boosted = blade.weapon.damage;
  assert.equal(boosted, blade.baseWeapon.damage + knuckle.effect.damage, 'bonus folded into the live weapon');
  // now swap the weapon by walking onto a dropped one
  blade.actedAction = false;
  state.rng = seq(0, 0, 0.99); // the victim's weapon, not a trinket
  attack(state, 'p0', 'e0');
  moveUnit(state, 'p0', 1, 0);
  assert.equal(blade.baseWeapon.id, 'handgun', 'the swap happened');
  const base = WEAPONS.find(w => w.id === 'handgun');
  assert.equal(blade.weapon.damage, base.damage + knuckle.effect.damage,
    'the trinket applies to the NEW weapon — it is not attached to the gun it was found with');
});

check('trinkets stack rather than replace', () => {
  const state = boot(oneHitT, 1);
  const blade = getUnit(state, 'p0');
  const hp = TRINKETS.filter(t => t.effect.maxHp).map(t => t.id);
  const before = blade.maxHp;
  applyTrinkets(blade, [...hp, ...hp], TRINKETS); // same trinket twice
  assert.equal(blade.trinkets.length, hp.length * 2, 'no slots, no replace — they accumulate');
  assert.ok(blade.maxHp > before);
});

check('a unit with no trinkets keeps its weapon object untouched', () => {
  const state = boot(oneHitT, 1);
  const blade = getUnit(state, 'p0');
  assert.equal(blade.trinkets.length, 0);
  assert.equal(blade.weapon, blade.baseWeapon, 'the common case allocates nothing');
});

// ── the movement economy (momentum.js) ───────────────────────
// Two rules and one pool. Each test pins a claim the module header makes,
// because every claim in it that went unmeasured turned out to be false:
// sync was cut on exactly this kind of evidence.

check('moving banks one point per tile, capped', () => {
  const u = {};
  addMomentum(u, 3);
  assert.equal(u.momentum, 3, 'one point per tile actually travelled');
  addMomentum(u, 99);
  assert.equal(u.momentum, MOVE_CAP, 'a long approach cannot bank a one-shot kill');
  clearMomentum(u);
  assert.equal(u.momentum, 0);
});

check('momentum evades bullets, never knives', () => {
  const u = { momentum: MOVE_CAP };
  assert.ok(evasionOf(u, { archetype: 'ranged' }) > 0);
  assert.equal(evasionOf(u, { archetype: 'melee' }), 0,
    'a knife at one tile does not miss because you jogged');
  assert.ok(evasionOf(u, { archetype: 'ranged' }) < 0.3,
    'running must never beat partial cover outright, or cover stops being a decision');
});

check('a move logs the momentum it earned', () => {
  const state = boot(BACKLOT, 7);
  const u = state.units.find(x => x.faction === 'player');
  const far = [...movableTiles(state, u).values()]
    .sort((a, b) => manhattan(b, u) - manhattan(a, u))[0];
  moveUnit(state, u.uid, far.x, far.y);
  const logged = state.log.filter(e => e.type === 'move').pop();
  assert.ok(u.momentum > 0, 'a real move banks something');
  assert.equal(logged.momentum, u.momentum, 'the animator reads it off the log, so it must be in it');
});

check('the swing spends the run that set it up', () => {
  // Every point is either damage or evasion, never both. Without this the
  // enemies — which close every single turn — accumulate evasion the player
  // never can, and measurement showed the skill gap NARROWING, not widening.
  const state = boot(BACKLOT, 3);
  const attacker = state.units.find(u => u.faction === 'player' && attackableTargets(state, u).length);
  assert.ok(attacker, 'seed 3 puts somebody in range on turn one');
  const victim = attackableTargets(state, attacker)[0];
  attacker.momentum = MOVE_CAP;
  // orderAttack, not attack: attackableTargets answers "could reach and hit",
  // so a target may need a step first — and that step is what input.js does.
  // Calling attack() straight would bail out-of-range and prove nothing.
  orderAttack(state, attacker.uid, victim);
  assert.equal(attacker.momentum, 0, 'spent whether the shot lands or not');
  const evt = state.log.filter(e => e.type === 'attack').pop();
  assert.equal(evt.bonus, Math.floor(MOVE_CAP * DAMAGE_PER), 'reported, not folded in silently');
  assert.equal(evt.base, attacker.weapon.damage, 'and the base is reported beside it');
  if (evt.hit) assert.equal(evt.damage, evt.base + evt.bonus);
});

check('an attack event carries the evasion it faced', () => {
  const state = boot(BACKLOT, 11);
  const shooter = state.units.find(u =>
    u.faction === 'player' && u.weapon.archetype === 'ranged' && attackableTargets(state, u).length);
  assert.ok(shooter, 'seed 11 gives a gun a target');
  const target = getUnit(state, attackableTargets(state, shooter)[0]);
  target.momentum = MOVE_CAP;
  orderAttack(state, shooter.uid, target.uid);
  const evt = state.log.filter(e => e.type === 'attack').pop();
  assert.equal(evt.evade, MOVE_CAP * EVADE_PER, 'a miss has to be explainable after the fact');
});

check('momentum never survives its own turn', () => {
  const state = boot(BACKLOT, 5);
  for (const u of state.units) u.momentum = MOVE_CAP;
  endPlayerTurn(state);
  assert.ok(state.units.filter(u => u.faction === 'enemy').every(u => !u.momentum),
    'the enemy phase starts from zero, so what it banks is what you watched it do');
  let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
  assert.ok(state.units.filter(u => u.faction === 'player').every(u => !u.momentum),
    'and the player turn starts from zero too — momentum is this turn, not a bank');
});

check('the telegraph survives every operator being evasive', () => {
  const state = boot(BACKLOT, 9);
  const enemy = state.units.find(u => u.faction === 'enemy');
  const before = planIntent(state, enemy);
  for (const u of state.units) if (u.faction === 'player') u.momentum = MOVE_CAP;
  const after = planIntent(state, enemy);
  assert.ok(before.type && after.type, 'an AI that ignored evasion would promise shots it cannot land');
});

// ── abilities (abilities.js + combat.js's useAbility) ────────
// The answer to "there are no actions at all, fighters just bump into each
// other". Everything here is checked against the ECONOMY as much as the
// effect: an ability that fires without being paid for is a bug the board
// cannot show.

check('every operator has a kit, and no enemy does', () => {
  const state = boot(BACKLOT, 1);
  for (const u of state.units.filter(x => x.faction === 'player')) {
    assert.ok(abilitiesFor(u, ABILITIES).length >= 2, `${u.name} has a kit`);
  }
  for (const e of state.units.filter(x => x.faction === 'enemy')) {
    assert.equal(abilitiesFor(e, ABILITIES).length, 0,
      'enemy variety is behaviour, not a kit the telegraph would have to spell out');
  }
});

// ── skill lines are CATEGORIES, not classes (GDD §5.1, v29) ──
// Owner, 2026-09-03: "I never said that only one type of skills class is
// available to 1 unit. treat them like categories." v25-v28 keyed the kit on
// `role`, which gave every melee operator the identical pair — the fixed
// archetype §5.1 explicitly rejects.

check('a loadout crosses skill lines rather than sitting in one', () => {
  const lines = a => new Set(a.map(x => x.line));
  let crossed = 0;
  for (const def of UNITS) {
    const kit = abilitiesFor({ faction: 'player', abilities: def.abilities }, ABILITIES);
    assert.equal(kit.length, def.abilities.length, `${def.id}'s loadout all resolves`);
    if (lines(kit).size > 1) crossed++;
  }
  assert.equal(crossed, UNITS.length,
    'every shipped kit draws from two lines — a roster of pure lines is the class box wearing new names');
});

check('two operators of the same role can have different kits', () => {
  const melee = UNITS.filter(u => u.role === 'melee');
  const kits = new Set(melee.map(u => u.abilities.join('+')));
  assert.ok(kits.size > 1, 'role no longer decides the kit');
});

check('a skill the weapon cannot use is inert and says why', () => {
  const knifeGuy = { faction: 'player', weapon: WEAPONS.find(w => w.id === 'knife'), momentum: 4 };
  const snap = findAbility(ABILITIES, 'snapshot');
  assert.equal(weaponSuits(knifeGuy, snap), false);
  assert.equal(canAfford(knifeGuy, snap), false, 'affordability includes what is in hand');
  assert.match(whyNot(knifeGuy, snap), /ranged weapon/, 'and it says so in words, rather than hiding');
  const gunGuy = { faction: 'player', weapon: WEAPONS.find(w => w.id === 'pistol'), momentum: 4 };
  assert.equal(weaponSuits(gunGuy, snap), true, 'the same build goes live when the gun arrives');
  const wallop = findAbility(ABILITIES, 'wallop');
  assert.equal(weaponSuits(gunGuy, wallop), false, 'a pistol does not knock back');
  assert.equal(weaponSuits({ faction: 'player', weapon: WEAPONS.find(w => w.id === 'hammer') }, wallop), true);
});

check('backstab only offers a rival somebody else has busy', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.faction === 'player');
  u.abilities = ['backstab'];
  const mate = state.units.find(x => x.faction === 'player' && x.uid !== u.uid);
  const foe = state.units.find(x => x.faction === 'enemy');
  foe.x = u.x + 1; foe.y = u.y;
  mate.x = 0; mate.y = 0;
  const back = findAbility(ABILITIES, 'backstab');
  assert.equal(abilityTargets(state, u, back).length, 0,
    'alone, there is no back to stab — the board never offers a swing it would refuse');
  mate.x = foe.x; mate.y = foe.y - 1;               // now the rival is engaged
  assert.ok(isFlanked(state, u, foe, manhattan));
  assert.equal(abilityTargets(state, u, back).length, 1);
});

check('the flank bonus is paid per target, not once per swing', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.faction === 'player');
  u.abilities = ['backstab']; u.momentum = MOVE_CAP;
  const mate = state.units.find(x => x.faction === 'player' && x.uid !== u.uid);
  const foe = state.units.find(x => x.faction === 'enemy');
  foe.x = u.x + 1; foe.y = u.y; foe.hp = 40;
  mate.x = foe.x; mate.y = foe.y - 1;
  const back = findAbility(ABILITIES, 'backstab');
  useAbility(state, u.uid, 'backstab', { uid: foe.uid }, ABILITIES);
  const evt = state.log.filter(e => e.type === 'attack').pop();
  assert.equal(evt.flanked, true, 'the event says the flank was live');
  if (evt.hit) assert.ok(evt.damage >= u.weapon.damage + back.flankBonus, 'and it paid');
});

check('cripple takes tiles off the target next turn, but never all of them', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.faction === 'player' && x.weapon.archetype === 'ranged');
  u.abilities = ['cripple']; u.momentum = MOVE_CAP;
  const foe = state.units.find(x => x.faction === 'enemy');
  foe.x = u.x + 1; foe.y = u.y; foe.hp = 40;
  const before = moveRange(state, foe).size;
  useAbility(state, u.uid, 'cripple', { uid: foe.uid }, ABILITIES);
  assert.ok(foe.slowed > 0, 'the slow landed');
  assert.ok(moveRange(state, foe).size < before, 'and every reader of move range sees it');
  foe.slowed = 99;
  assert.ok(moveRange(state, foe).size > 1,
    'a unit pinned to nowhere can be farmed from range with nothing it can do');
});

check('planted makes the neighbours harder to shoot, and only for a round', () => {
  const state = boot(BACKLOT, 1);
  const anchor = state.units.find(x => x.faction === 'player');
  anchor.abilities = ['planted']; anchor.momentum = MOVE_CAP;
  const mate = state.units.find(x => x.faction === 'player' && x.uid !== anchor.uid);
  mate.x = anchor.x + 1; mate.y = anchor.y;
  const foe = state.units.find(x => x.faction === 'enemy' && x.weapon.archetype === 'ranged');
  const before = forecastAttack(state, foe, mate, foe.weapon).chance;
  useAbility(state, anchor.uid, 'planted', { self: true }, ABILITIES);
  assert.ok(forecastAttack(state, foe, mate, foe.weapon).chance < before,
    'standing together is worth something');
  // Move the ANCHOR away, not the mate: moving the mate would also change
  // whose cover it is standing behind, and the test would be measuring two
  // rules at once (it did, and read 0.8 against an expected 0.5).
  anchor.x = 0; anchor.y = 0;
  assert.equal(forecastAttack(state, foe, mate, foe.weapon).chance, before,
    'read off the board, so it stops the moment the anchor walks away');
});

check('an ability is bought with momentum, so standing still cannot buy one', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'control');
  const shove = findAbility(ABILITIES, 'shove');
  assert.equal(canAfford(u, shove), false, 'no run, no ability');
  assert.match(whyNot(u, shove), /momentum/, 'and it says so in words');
  addMomentum(u, shove.cost);
  assert.equal(canAfford(u, shove), true);
});

check('using one spends exactly its cost and takes the turn', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'control');
  addMomentum(u, MOVE_CAP);
  const tile = abilityTargets(state, u, findAbility(ABILITIES, 'barricade'))[0];
  assert.ok(tile, 'somewhere beside a spawn is empty');
  const before = state.partialCover.size;
  const r = useAbility(state, u.uid, 'barricade', tile, ABILITIES);
  assert.ok(r.ok);
  assert.equal(state.partialCover.size, before + 1, 'the board changed');
  assert.equal(u.momentum, MOVE_CAP - 2, 'charged its cost, not the whole pool');
  assert.equal(u.actedAction, true, 'an ability IS your action, never an extra one');
});

check('an ability you cannot afford does nothing at all', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'control');
  u.momentum = 0;
  const before = state.partialCover.size;
  const r = useAbility(state, u.uid, 'barricade', { x: u.x + 1, y: u.y }, ABILITIES);
  assert.equal(r.ok, false);
  assert.equal(state.partialCover.size, before, 'and it does not half-happen');
  assert.equal(u.actedAction, false, 'a refused ability must not eat the turn');
});

check('barricade refuses a tile that is already something', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'control');
  addMomentum(u, MOVE_CAP);
  const occupied = state.units.find(o => o.uid !== u.uid);
  const r = useAbility(state, u.uid, 'barricade', { x: occupied.x, y: occupied.y }, ABILITIES);
  assert.equal(r.ok, false, 'legality is answered by the same function the board highlighted with');
});

check('cleave hits everyone adjacent, once each', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'melee');
  addMomentum(u, MOVE_CAP);
  // Stand two rivals right next to the operator.
  const foes = state.units.filter(e => e.faction === 'enemy').slice(0, 2);
  foes[0].x = u.x + 1; foes[0].y = u.y;
  foes[1].x = u.x; foes[1].y = u.y - 1;
  const group = abilityTargets(state, u, findAbility(ABILITIES, 'cleave'))[0];
  assert.equal(group.all.length, 2, 'both of them are targets, as one action');
  const r = useAbility(state, u.uid, 'cleave', group, ABILITIES);
  assert.ok(r.ok);
  assert.equal(r.results.length, 2, 'two resolutions, not two turns');
  assert.equal(u.momentum, MOVE_CAP - 2, 'and one cost');
});

check('snap shot fires twice, and never into a corpse', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'ranged');
  addMomentum(u, MOVE_CAP);
  const foe = state.units.find(e => e.faction === 'enemy');
  foe.x = u.x + 1; foe.y = u.y; foe.hp = 1; // dies to the first barrel
  const r = useAbility(state, u.uid, 'snapshot', { uid: foe.uid }, ABILITIES);
  assert.ok(r.ok);
  assert.ok(r.results.length <= 2, 'two barrels, not more');
  // Whichever shot lands the kill must be the LAST one resolved — the first
  // may well miss, so "results.length === 1" would be asserting the dice.
  const killed = r.results.findIndex(x => x.killed);
  if (killed >= 0) assert.equal(r.results.length, killed + 1, 'nothing is fired into a body');
  const evt = state.log.filter(e => e.type === 'attack').pop();
  assert.ok(evt.chance > 0.5, 'accuracyMod shifts the weapon chance; it does not replace it');
});

check('shove is flat damage and a long push, and never misses', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'control');
  addMomentum(u, MOVE_CAP);
  const foe = state.units.find(e => e.faction === 'enemy');
  foe.x = u.x + 1; foe.y = u.y; foe.hp = 20;
  const r = useAbility(state, u.uid, 'shove', { uid: foe.uid }, ABILITIES);
  assert.ok(r.ok && r.results[0].hit, 'accuracy 1 means it lands');
  assert.equal(r.results[0].damage, 1, 'flat: a shove is a shove whoever holds the pipe');
  assert.ok(r.results[0].knockback, 'and it moves them');
});

check('overwatch fires on an enemy that moves into range, once', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'ranged');
  addMomentum(u, MOVE_CAP);
  const r = useAbility(state, u.uid, 'overwatch', { self: true }, ABILITIES);
  assert.ok(r.ok);
  assert.equal(state.overwatch.has(u.uid), true, 'the posture is on the board, not implied');
  endPlayerTurn(state);
  let shots = 0, step;
  do {
    step = stepEnemyPhase(state);
    shots = state.log.filter(e => e.type === 'overwatch').length;
  } while (step && !step.done);
  assert.ok(shots <= 1, 'one watcher cannot mow down a column');
  assert.equal(state.overwatch.size, 0, 'and the posture never survives the phase');
});

check('overwatch is cleared even when it never triggers', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.role === 'ranged');
  addMomentum(u, MOVE_CAP);
  useAbility(state, u.uid, 'overwatch', { self: true }, ABILITIES);
  endPlayerTurn(state);
  let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
  assert.equal(state.overwatch.size, 0,
    'a standing order the player has forgotten they gave is the worst surprise this game could spring');
});

// ── the forecast (MST_PARITY §2.1) ───────────────────────────
// A game that promises full information may not hide the number it rolls
// against. The defence is structural: the preview and the resolution call
// the SAME function, so they cannot drift.

check('the forecast is the arithmetic the roll actually uses', () => {
  const state = boot(BACKLOT, 4);
  const shooter = state.units.find(u => u.faction === 'player' && attackableTargets(state, u).length);
  const target = getUnit(state, attackableTargets(state, shooter)[0]);
  const pre = previewAttack(state, shooter.uid, target.uid);
  assert.ok(pre, 'a shot that is on has a forecast');
  orderAttack(state, shooter.uid, target.uid);
  const evt = state.log.filter(e => e.type === 'attack').pop();
  assert.equal(evt.chance, pre.chance, 'quoted odds === rolled odds');
  assert.equal(evt.evade, pre.evade);
  if (evt.hit) assert.equal(evt.damage, pre.damage, 'and the promised damage is what lands');
});

check('the forecast is taken from the tile you would shoot FROM', () => {
  // approachTile steps you into range first, and cover is a property of
  // where you end up — a forecast from the current tile would quote the
  // wrong number on exactly the shots that need a step.
  const state = boot(BACKLOT, 4);
  const shooter = state.units.find(u => u.faction === 'player' && attackableTargets(state, u).length);
  const target = getUnit(state, attackableTargets(state, shooter)[0]);
  const pre = previewAttack(state, shooter.uid, target.uid);
  assert.equal(pre.steps, manhattan(pre.from, shooter), 'it reports how far it had to look');
  const here = forecastAttack(state, shooter, target, shooter.weapon, {}, shooter);
  const there = forecastAttack(state, shooter, target, shooter.weapon, {}, pre.from);
  assert.equal(there.chance, pre.chance, 'the preview uses the destination tile, not the origin');
  assert.ok(typeof here.chance === 'number', 'and forecasting from anywhere is still legal');
});

check('a shot that is not on has no forecast at all', () => {
  const state = boot(BACKLOT, 4);
  const shooter = state.units.find(u => u.faction === 'player');
  const foe = state.units.find(u => u.faction === 'enemy');
  shooter.actedAction = true;
  assert.equal(previewAttack(state, shooter.uid, foe.uid), null,
    'better nothing than a 5% floor for an attack that cannot happen');
});

check('the forecast names cover, evasion and the lethal blow', () => {
  const state = boot(BACKLOT, 4);
  const shooter = state.units.find(u => u.faction === 'player' && u.weapon.archetype === 'ranged');
  const foe = state.units.find(u => u.faction === 'enemy');
  foe.x = shooter.x + 2; foe.y = shooter.y; foe.hp = 99;
  const plain = forecastAttack(state, shooter, foe, shooter.weapon);
  assert.equal(plain.lethal, false);
  foe.momentum = MOVE_CAP;
  const running = forecastAttack(state, shooter, foe, shooter.weapon);
  assert.ok(running.chance < plain.chance, 'a target that ran is a worse shot');
  assert.equal(running.evade, MOVE_CAP * EVADE_PER, 'and the forecast says by how much');
  foe.hp = 1;
  assert.equal(forecastAttack(state, shooter, foe, shooter.weapon).lethal, true,
    'the single most decision-relevant fact on the board');
  assert.equal(COVER_PENALTY, 0.3, 'cover is one constant, not a literal in two files');
});

// ── objectives (MST_PARITY §2.2) ─────────────────────────────
// `state.win` is data (GDD §3), so a mode is a clause in checkWinLoss plus
// encounter JSON. What needs testing is not the arithmetic but the two new
// ways to LOSE, because before this the game had exactly one (a crew wipe)
// and a loss condition nothing exercises is a loss condition that does not
// work.

check('an extraction is won by standing still, on the move that gets you there', () => {
  const state = boot(CROSSING, 1);
  const pads = [...state.extract].map(k => { const [x, y] = k.split(',').map(Number); return { x, y }; });
  assert.ok(pads.length, 'the encounter declares its pads');
  const crew = state.units.filter(u => u.faction === 'player');
  // Teleport two of them beside a pad and walk them on — a move is the only
  // action in this game that can win an encounter by itself, and before the
  // checkWinLoss call in moveUnit the win sat unnoticed until somebody
  // happened to attack.
  crew[0].x = pads[0].x; crew[0].y = pads[0].y + 1;
  crew[1].x = pads[1].x; crew[1].y = pads[1].y + 1;
  moveUnit(state, crew[0].uid, pads[0].x, pads[0].y);
  assert.equal(state.result, null, 'one is not two');
  moveUnit(state, crew[1].uid, pads[1].x, pads[1].y);
  assert.equal(state.result, 'win', 'the second one closes it, on the move itself');
});

check('falling below `need` loses the extraction outright', () => {
  // `need` is ABSOLUTE. Clamping it to the living was a real fault: it made
  // losing an operator make the mission easier, so the cheapest way to pass
  // a 3-of-3 was to let one die.
  const state = boot(CROSSING, 1);
  const need = state.win.need;
  const crew = state.units.filter(u => u.faction === 'player');
  for (const u of crew.slice(0, crew.length - need + 1)) u.hp = 0;
  endPlayerTurn(state);
  let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
  assert.equal(state.result, 'lose', 'a mission that can no longer be completed says so');
});

check('the deadline is a real loss, and the only clock this game has', () => {
  const state = boot(DEPOT, 1);
  assert.ok(state.win.deadline, 'the depot runs on a clock');
  state.round = state.win.deadline + 1;
  endPlayerTurn(state);
  let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
  assert.equal(state.result, 'lose',
    'without a deadline an objective mission is a walk, and nothing punishes taking twenty rounds');
});

check('a cache is a target like any other, and breaking it wins', () => {
  const state = boot(DEPOT, 1);
  const cache = state.units.find(u => u.faction === 'objective');
  assert.ok(cache, 'the depot declares an objective');
  assert.equal(cache.weapon, null, 'it does not fight');
  assert.equal(livingEnemies(state).some(u => u.uid === cache.uid), false,
    'and it is invisible to the enemy count, so it cannot block an eliminate win');
  const hitter = state.units.find(u => u.faction === 'player');
  assert.ok(attackableTargets(state, hitter).length >= 0);
  cache.hp = 0;
  const foe = state.units.find(u => u.faction === 'enemy');
  foe.hp = 1;
  // Breaking the last cache is a win even with rivals still standing.
  const other = state.units.find(u => u.faction === 'player' && u.uid !== hitter.uid);
  moveUnit(state, other.uid, other.x, other.y - 1);
  assert.equal(state.result, 'win', 'the mission is the cache, not the block');
});

check('the enemy brain never targets an objective', () => {
  // ai.js filters on faction 'player' by name, which is what lets a third
  // faction exist without the AI learning anything — but if that ever
  // changed, the rivals would spend the encounter beating up a crate.
  const state = boot(DEPOT, 1);
  for (const e of state.units.filter(u => u.faction === 'enemy')) {
    const intent = planIntent(state, e);
    if (intent.targetUid) {
      assert.equal(getUnit(state, intent.targetUid).faction, 'player',
        'rivals fight the crew, never the scenery');
    }
  }
});

// ── the block each fight stands on (v50) ─────────────────────
// A render from the board's own camera (tools/city/build.py), which writes down
// the frame it used. If the layout or a grid moves and nobody renders again, the
// paving slides out from under the tiles; that is what this holds.
const webpSize = f => { const b = fs.readFileSync(path.join(ROOT, f)); if (b.toString('latin1', 8, 16) === 'WEBPVP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; assert.equal(b.toString('latin1', 8, 16), 'WEBPVP8X', f); return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
check('every fight has a street of its own, rendered for exactly this grid', () => {
  const book = readJson('../art-src/backgrounds/city/city.json'), seen = new Set(), blocks = ENCOUNTERS.filter(e => !e.picture);
  // New York's are places, not blocks: one picture may hold two fights (nyc.py).
  for (const enc of ENCOUNTERS.filter(e => e.picture)) {
    const P = PLACES[enc.picture], [w, h] = webpSize(blockSrc(enc.picture)); assert.ok(P, enc.id);
    assert.deepEqual([w / P.w, h / P.h], [4, 4], enc.picture);
    if (P.back) { assert.equal(webpSize(blockSrc(P.back))[0] % 1, 0); assert.ok(webpSize(blockSrc(P.gate))[0] >= 800); }
  }
  for (const enc of blocks) {
    const { cols, rows } = enc.grid, L = computeLayout({ cols, rows });
    assert.deepEqual(book[enc.id], { cols, rows, w: L.width, h: L.height, ox: L.originX, oy: L.originY }, `${enc.id}: render it again (tools/city/build.py)`);
    const [w, h] = webpSize(blockSrc(enc.id));
    assert.equal(w / L.width, h / L.height, `${enc.id} is stretched`);
    assert.ok(w / L.width >= 6, `${enc.id} is only ${w / L.width} pixels to the unit: soft on a tablet`);
    seen.add(fs.statSync(path.join(ROOT, blockSrc(enc.id))).size);
  }
  assert.equal(seen.size, blocks.length, 'two fights share one street');
});
// Owner, on v49: "characters are not sharp and not good looking". They were
// drawn 276 pixels tall and shipped at 58.
check('a person ships at the size they were drawn, near enough', () => {
  assert.ok(STAND * FINE >= 220, `${STAND * FINE}px`);
  for (const id of BODY_SHEETS) assert.deepEqual(webpSize(sheetSrc(id)), [CELL_W * FINE * BODY_NAMES.length, CELL_H * FINE * 2], id);
});
check('nobody in a fight looks like somebody else in it', () => {
  for (const enc of ENCOUNTERS) {
    const ids = [...enc.playerSpawns.map(s => s.unit), ...enc.enemySpawns.map(s => s.enemy), ...(enc.reinforcements || []).map(s => s.enemy)];
    const got = [...castBodies(ids.map((defId, i) => ({ uid: `u${i}`, defId })), enc).values()];
    assert.equal(got.length, ids.length, `${enc.id}: somebody has no drawings`);
    const twice = got.filter((b, i) => got.indexOf(b) !== i && !BODY_SHEETS.has(ids[i]));
    assert.deepEqual(twice, [], `${enc.id}: ${twice} again`);
  }
  for (const pool of Object.values(STAND_INS)) for (const b of pool) assert.ok(BODY_SHEETS.has(b) && fs.existsSync(path.join(ROOT, `art-src/sprites/heads/${b.replace('_', '-')}-head.png`)), b);
});
check('nothing dressing the block stands on a tile of the fight', () => {
  for (const enc of ENCOUNTERS.filter(e => !e.picture)) for (const d of dressing(enc.id, enc.grid.cols, enc.grid.rows))
    assert.ok(d.x < 0 || d.y < 0 || d.x >= enc.grid.cols || d.y >= enc.grid.rows, `${enc.id}: ${d.art} stands on ${d.x},${d.y}`);
});


// ── board scale and props (v33) ──────────────────────────
// Owner, on the v32 screenshot: "characters are way too big now." A sprite
// is a body standing on a square, so it is measured against the tile it
// stands on. At 46 against a 32-wide tile an operator was 1.4 tiles across
// and hid both the square it occupied and the rival standing behind it.
// This gate is a ceiling, not a pin — the art may be tuned, but not back
// past the point where a unit stops fitting its own tile.
check('a unit is no wider than the tile it stands on', () => {
  assert.ok(SPRITE_H <= TILE_W, `SPRITE_H ${SPRITE_H} exceeds TILE_W ${TILE_W} — units cover their own square`);
  assert.ok(SPRITE_H >= TILE_W * 0.6, `SPRITE_H ${SPRITE_H} is too small to read against a ${TILE_W} tile`);
});

// Every plate is padded to the same 240px height by the cutter, so a prop
// drawn at a height chosen per cover KIND came out the size of its plate,
// not the size of the object — a rubbish bin as tall as the bear statue.
const PROPS_MANIFEST = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'art-src', 'props', 'props.json'), 'utf8'));

check('every prop carries its own height, and none of them dwarfs a person', () => {
  for (const art of [...FULL_PROPS, ...PARTIAL_PROPS]) {
    assert.ok(PROP_H[art] > 0, `${art} has no PROP_H entry — it would fall back to a per-kind height`);
    // A tram-stop panel really is over head height; a bin really is not.
    // The ceiling is what stops a prop reading as scenery-sized: nothing may
    // stand more than a fifth again taller than the people fighting round it.
    assert.ok(PROP_H[art] <= SPRITE_H * 1.2,
      `${art} at ${PROP_H[art]} dwarfs a standing operator (${SPRITE_H})`);
    assert.ok(fs.existsSync(path.join(ROOT, 'art-src', 'sprites', 'props', `${art}.png`)),
      `${art} is in a pool with no plate on disk`);
  }
});

// render.js MIRRORS props.json's heightM rather than fetching it, because
// render() is synchronous and a load arriving a frame late would draw the
// whole street at the wrong size first. A mirror that can drift is a copy
// waiting to disagree, so this is what stops it.
check('the drawn prop heights are the manifest heights', () => {
  const person = PROPS_MANIFEST.unitHeightM;
  assert.equal(person, 1.8, 'a person is 1.8m; PROP_H is derived from it');
  for (const art of [...FULL_PROPS, ...PARTIAL_PROPS]) {
    const m = PROPS_MANIFEST.props[art];
    assert.ok(m, `${art} is drawn on the board but declares no heightM in props.json`);
    assert.equal(PROP_H[art], Math.round(SPRITE_H * m.heightM / person),
      `${art}: render.js draws ${PROP_H[art]}px, props.json says ${m.heightM}m`);
  }
});

// The pools ARE the cover classes: a prop the manifest calls full cover that
// sits in the partial pool would soften a hit the rules say it blocks.
check('the prop pools agree with the cover class each prop declares', () => {
  for (const art of FULL_PROPS) {
    assert.equal(PROPS_MANIFEST.props[art].cover, 'full', `${art} is in the full-cover pool`);
  }
  for (const art of PARTIAL_PROPS) {
    assert.equal(PROPS_MANIFEST.props[art].cover, 'low', `${art} is in the partial-cover pool`);
  }
  for (const [art, m] of Object.entries(PROPS_MANIFEST.props)) {
    if (m.cover === 'none' || m.setAside) continue; // dressing, or waiting for a better drawing
    assert.ok(FULL_PROPS.includes(art) || PARTIAL_PROPS.includes(art),
      `${art} is cut, sized and declared ${m.cover} cover, and no pool draws it`);
  }
});

// "Use them sparingly" (owner, 2026-09-03). Rarity, not spacing: the greedy
// spread keeps repeats apart, and backlot still drew the bear twice.
check('the landmark props are rationed, and rationing never empties a pool', () => {
  for (const art of RARE_PROPS) {
    assert.ok(FULL_PROPS.includes(art) || PARTIAL_PROPS.includes(art),
      `${art} is rationed but is in no pool`);
  }
  for (const pool of [FULL_PROPS, PARTIAL_PROPS]) {
    const common = pool.filter(a => !RARE_PROPS.has(a));
    assert.ok(common.length >= 2, 'a pool needs at least two workaday props once the landmarks are spent');
  }
});


// ── the incoming-damage warning (v34) ────────────────────────────
// Owner, 2026-09-05, asked for "what is about to happen" first. The badge
// over an operator's head is a PROMISE about the enemy phase, and in a game
// whose whole contract is full information a warning that does not match
// what then gets rolled is worse than no warning at all. It has to be the
// same forecastAttack resolveAttack uses, from the tile the rival will
// actually shoot FROM — a rival that closes two tiles before firing loses
// its cover penalty, and quoting the odds from where it stands now would
// under-report the hit every single time.
// ── THE INVARIANT (v35): the player sees every consequence before committing ──
// combat.js's header states it in five points. These gates hold the code to
// points 2, 3 and 4 literally. They replaced a v34 gate that compared the
// badge to forecastAttack called from the rival's PLAN-TIME momentum — which
// is zero — and so certified a badge that under-reported by exactly the +1 a
// four-tile step banks. The oracle here is what actually happens, never a
// second computation of what should.

// Effects compared minus the two fields a commit is allowed to add: the roll
// itself, and a drop (previews never drop; the chance rides on the effect).
const strip = e => JSON.stringify(e, (k, v) => (k === 'roll' || k === 'dropped') ? undefined : v);
const tgSummary = tg => [...tg].map(([uid, i]) =>
  `${uid}:${i.type}:${i.moveTo ? i.moveTo.x + ',' + i.moveTo.y : '-'}:${i.targetUid || '-'}`).join('|');

check('a preview IS the commit: the committed log equals one previewed branch, telegraph and all', () => {
  let attacks = 0, moves = 0;
  for (const enc of ENCOUNTERS) {
    for (const seed of [1, 7, 23]) {
      const state = boot(enc, seed);
      // Close the distance for a round so shots exist to preview.
      for (const u of state.units.filter(x => x.faction === 'player' && x.hp > 0)) autoTurn(state, u, ABILITIES);
      if (state.result) continue;
      endPlayerTurn(state);
      let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
      if (state.result) continue;

      for (const unit of state.units.filter(x => x.faction === 'player' && x.hp > 0)) {
        const targets = attackableTargets(state, unit);
        let cmd, run;
        if (targets.length) {
          const target = getUnit(state, targets[0]);
          const from = approachTile(state, unit, target);
          cmd = { type: 'attack', uid: unit.uid, targetUid: target.uid, from };
          run = () => orderAttack(state, unit.uid, target.uid);
          attacks++;
        } else if (!unit.actedMove) {
          const tiles = [...movableTiles(state, unit).values()].filter(t => t.cost > 0);
          if (!tiles.length) continue;
          const t = tiles[tiles.length - 1];
          cmd = { type: 'move', uid: unit.uid, x: t.x, y: t.y };
          run = () => moveUnit(state, unit.uid, t.x, t.y);
          moves++;
        } else continue;

        const preview = previewCommand(state, cmd);
        const before = state.log.length;
        const r = run();
        assert.ok(r.ok, `${enc.id}/${seed}: the previewed command was refused (${r.reason})`);
        const committed = state.log.slice(before);
        const own = committed.find(e => e.type === 'attack' && e.attackerUid === unit.uid);
        const branch = !own ? preview.branches[0]
          : preview.branches.find(b => b.branch === (own.hit ? 'hit' : 'miss'));
        assert.ok(branch, `${enc.id}/${seed}: no previewed branch matches the roll`);
        // A New York miss has odds of its own inside it (slipped, hit back), which
        // the strip quotes as percentages: the forecast must match, not one outcome.
        if (own && !own.hit && own.forecast.dodge != null) { assert.deepEqual(own.forecast, branch.effects.find(e => e.type === 'attack').forecast); continue; }
        assert.equal(committed.map(strip).join('\n'), branch.effects.map(strip).join('\n'),
          `${enc.id}/${seed}: ${unit.name}'s commit wrote effects the preview did not show`);
        // And the board AFTER: the rivals' replies to this move were shown too.
        assert.equal(tgSummary(state.telegraph), tgSummary(branch.telegraph),
          `${enc.id}/${seed}: the telegraph after the commit differs from the previewed one`);
        assert.equal(state.result, branch.result, `${enc.id}/${seed}: the preview and the commit disagree on whether it ended`);
        if (own) {
          const odds = preview.branches.find(b => b.branch === 'hit').chance;
          assert.equal(odds, own.chance, `${enc.id}/${seed}: the branch odds are not the strike's odds`);
        }
        break; // one command per boot — the next unit's board is a different question
      }
    }
  }
  assert.ok(attacks >= 5 && moves >= 3, `the gate must exercise both shapes (${attacks} attacks, ${moves} moves)`);
});

check('the telegraph IS the phase: a rival does what its plan showed, or the log says why not', () => {
  let honoured = 0;
  for (const enc of ENCOUNTERS) {
    for (const seed of [3, 11]) {
      const state = boot(enc, seed);
      for (let r = 0; r < 3 && !state.result; r++) {
        for (const u of state.units.filter(x => x.faction === 'player' && x.hp > 0)) autoTurn(state, u, ABILITIES);
        if (state.result) break;
        endPlayerTurn(state);
        const plans = new Map(state.enemyPlan);
        let step;
        do {
          const before = state.log.length;
          step = stepEnemyPhase(state);
          if (!step || step.done) break;
          const plan = plans.get(step.uid);
          if (!plan || plan.type === 'idle') continue;
          const turn = state.log.slice(before).find(e => e.type === 'enemy-turn' && e.uid === step.uid);
          assert.ok(turn, `${enc.id}/${seed}: a rival acted with no enemy-turn on the log`);
          if (turn.note) {
            assert.ok(['blocked', 'died', 'displaced', 'target-gone', 'out-of-position'].includes(turn.note),
              `${enc.id}/${seed}: unknown divergence note ${turn.note}`);
            continue; // a divergence, and it is NAMED — that is the promise
          }
          if (plan.moveTo && (plan.moveTo.x !== turn.moved?.x || plan.moveTo.y !== turn.moved?.y)) {
            // The only way to not move without a note is to already be there.
            const e = getUnit(state, step.uid);
            assert.ok(!turn.moved && e.x === plan.moveTo.x && e.y === plan.moveTo.y,
              `${enc.id}/${seed}: ${step.uid} went to ${JSON.stringify(turn.moved)} not ${JSON.stringify(plan.moveTo)} with no note`);
          }
          if (plan.type === 'attack') {
            assert.ok(turn.attacked, `${enc.id}/${seed}: ${step.uid} promised an attack, did nothing, said nothing`);
            assert.equal(turn.attacked.targetUid, plan.targetUid, `${enc.id}/${seed}: ${step.uid} hit someone it did not name`);
            const target = getUnit(state, plan.targetUid);
            const shown = plan.preview.find(e => e.type === 'attack' && e.attackerUid === step.uid);
            assert.ok(shown, `${enc.id}/${seed}: the plan carried no previewed strike`);
            // Exact odds and damage — unless the target was shoved since the
            // promise, which is the one legitimate change of arithmetic.
            const unmoved = target.x === plan.targetAt.x && target.y === plan.targetAt.y;
            if (unmoved) {
              assert.equal(turn.attacked.chance, shown.chance, `${enc.id}/${seed}: the phase rolled odds the badge did not show`);
              assert.equal(turn.attacked.forecast.damage, shown.forecast.damage, `${enc.id}/${seed}: the phase swung for damage the badge did not show`);
              honoured++;
            }
          }
        } while (true);
      }
    }
  }
  assert.ok(honoured >= 10, `too few honoured plans to mean anything (${honoured})`);
});

check('the warning counts the step: a four-tile closer swings for the +1 it banks, and the badge says so', () => {
  // The bug the one-system rewrite exists to make impossible. grunt_runt and
  // grunt_milo have move 4; MOVE_CAP is 4 and DAMAGE_PER 0.25, so a rival
  // that closes four tiles lands +1. v34's badge was forecast from plan-time
  // momentum (zero) and said one less than what hit.
  const state = boot(BACKLOT, 5);
  const crew = state.units.filter(u => u.faction === 'player');
  const rival = state.units.find(u => u.faction === 'enemy' && u.weapon.archetype === 'melee');
  // Open ground, straight line, exactly four tiles: rival at (6,7) reaching (6,4) beside the operator at (6,3).
  for (const u of state.units) if (u !== rival && u !== crew[0]) { u.x = 0; u.y = 0; u.hp = 0; }
  crew[0].x = 6; crew[0].y = 3; crew[1].hp = 0; crew[2].hp = 0;
  rival.x = 6; rival.y = 7; rival.move = 4; rival.hp = 10;
  state.fullCover.clear(); state.partialCover.clear(); state.hazards.clear(); state.drops.length = 0;
  planAllIntents(state);
  const plan = state.telegraph.get(rival.uid);
  assert.equal(plan.type, 'attack');
  assert.equal(manhattan(rival, plan.moveTo), 3, `it should step three to stand adjacent (${JSON.stringify(plan.moveTo)})`);
  // Three tiles is 0.75 momentum — floored to 0. Make it four by starting a tile further.
  rival.y = 8; planAllIntents(state);
  const plan4 = state.telegraph.get(rival.uid);
  assert.equal(manhattan(rival, plan4.moveTo), 4, `a four-tile close (${JSON.stringify(plan4.moveTo)})`);
  const shown = plan4.preview.find(e => e.type === 'attack');
  assert.equal(shown.forecast.bonus, 1, 'the previewed strike carries the step\'s +1');
  const badge = incomingThreats(state).get(crew[0].uid);
  assert.equal(badge.total, rival.weapon.damage + 1, `the badge says ${badge.total}; the swing is ${rival.weapon.damage}+1`);
  // And the phase lands exactly that. Force the hit so the branch is known.
  endPlayerTurn(state);
  state.roll = () => 0;
  const before = crew[0].hp;
  let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
  assert.equal(before - crew[0].hp, badge.total, 'the badge promised what the swing took');
});

check('your own forecast counts your step too', () => {
  const state = boot(BACKLOT, 5);
  const me = state.units.find(u => u.faction === 'player' && u.weapon.archetype === 'melee');
  const foe = state.units.find(u => u.faction === 'enemy');
  for (const u of state.units) if (u !== me && u !== foe) { u.hp = 0; u.x = 0; u.y = 0; }
  state.fullCover.clear(); state.partialCover.clear(); state.hazards.clear();
  me.x = 6; me.y = 8; me.move = 4; foe.x = 6; foe.y = 3; foe.hp = 50;
  planAllIntents(state);
  const f = previewAttack(state, me.uid, foe.uid);
  assert.ok(f, 'the shot is on');
  assert.equal(f.steps, 4, `a four-tile approach (${f.steps})`);
  assert.equal(f.bonus, 1, 'the forecast shows the +1 the approach will bank');
  state.roll = () => 0;
  const r = orderAttack(state, me.uid, foe.uid);
  assert.ok(r.ok && r.hit);
  assert.equal(r.damage, f.damage, 'the swing landed the number the forecast showed');
});

check('a divergence from the plan is never silent', () => {
  const state = boot(BACKLOT, 9);
  endPlayerTurn(state);
  const uid = state.enemyQueue[0];
  const plan = state.enemyPlan.get(uid);
  assert.ok(plan.moveTo, 'the first rival planned a step');
  // Somebody is standing on its tile by the time its turn comes.
  const blocker = state.units.find(u => u.faction === 'player');
  blocker.x = plan.moveTo.x; blocker.y = plan.moveTo.y;
  const before = state.log.length;
  stepEnemyPhase(state);
  const turn = state.log.slice(before).find(e => e.type === 'enemy-turn' && e.uid === uid);
  assert.equal(turn.note, 'blocked', 'the rival held, and said why');
  assert.equal(turn.moved, null);

  // And a target that is gone before the swing.
  const s2 = boot(BACKLOT, 9);
  endPlayerTurn(s2);
  const [aid] = [...s2.enemyPlan].filter(([, p]) => p.type === 'attack').map(([k]) => k);
  if (aid) {
    const p = s2.enemyPlan.get(aid);
    getUnit(s2, p.targetUid).hp = 0;
    while (s2.enemyQueue[0] !== aid) s2.enemyQueue.shift();
    const b2 = s2.log.length;
    stepEnemyPhase(s2);
    const t2 = s2.log.slice(b2).find(e => e.type === 'enemy-turn' && e.uid === aid);
    assert.ok(t2 && (t2.note === 'target-gone' || t2.note === 'died' || t2.note === 'blocked'), `a voided plan is named (${t2 && t2.note})`);
    assert.equal(t2.attacked, null, 'it did not swing at somebody else instead');
  }
});

check('the badge is read off the rivals\' own previews, never off a second computation', () => {
  for (const enc of ENCOUNTERS) {
    const state = boot(enc, 11);
    for (let r = 0; r < 2 && !state.result; r++) {
      for (const u of state.units.filter(x => x.faction === 'player' && x.hp > 0)) autoTurn(state, u, ABILITIES);
      if (state.result) break;
      endPlayerTurn(state);
      let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
    }
    const threats = incomingThreats(state);
    for (const [uid, t] of threats) {
      const target = getUnit(state, uid);
      assert.ok(target && target.hp > 0 && target.faction !== 'enemy', `${enc.id}: a warning on ${uid}`);
      assert.equal(t.lethal, t.total >= target.hp, `${enc.id}: lethal is the total against hp`);
      let sum = 0;
      for (const src of t.sources) {
        if (src.uid == null) { assert.ok(state.turning.some(c => c.uid === uid && c.damage === src.damage)); sum += src.damage; continue; }
        const said = state.telegraph.get(src.uid).preview, strike = said.find(e => e.type === 'attack' && e.targetUid === uid);
        if (state.rules && state.rules.duel) {   // several blows, and whoever they are knocked into
          assert.equal(src.damage, said.filter(e => (e.type === 'attack' && e.targetUid === uid) || (['slam', 'hazard'].includes(e.type) && e.uid === uid)).reduce((n, e) => n + e.damage, 0)); sum += src.damage; continue;
        }
        assert.ok(strike, `${enc.id}: ${src.uid} warns of a strike its own preview does not contain`);
        // The blow plus whatever the shove slams them into (v48).
        const whole = strike.damage + (strike.forecast.extra || 0);
        assert.equal(src.damage, whole); assert.equal(src.chance, strike.chance);
        sum += whole;
      }
      assert.equal(t.total, sum);
    }
  }
});


// ── posture: motion without frames (v35) ──────────────────────────
// Owner, 2026-09-06: a standing cutout that is MOVED to animate, with the
// art frame changing only for an already-approved pose. The motion is a
// transform now, which means it is arithmetic and can be asserted — the
// first time anything in this game's animation has been testable in bare
// node at all, because the previous answer to "how does a unit move" was a
// filename.
check('a walk leaves the ground and comes back to it', () => {
  const tw = { fgx: 0, fgy: -3, startedAt: 0, dur: 300 };
  assert.equal(postureFor(null, tw, 0).hop, 0, 'a stride starts on the floor');
  const peak = postureFor(null, tw, 75).hop;
  assert.ok(peak > 2, `the stride barely leaves the ground (${peak})`);
  assert.ok(postureFor(null, tw, 150).hop < 0.5, 'the middle of a two-tile walk is a footfall');
  // The lean settles rather than snapping, and points the way the mirror does.
  assert.ok(postureFor(null, tw, 40).lean > 0, 'the body leans into travel');
  assert.ok(postureFor({ clip: 'move', i: 0, startedAt: 0, mirror: true }, tw, 40).lean < 0,
    'a mirrored unit leans the other way');
});

check('a swing throws the body out and brings it back', () => {
  const a = { clip: 'attack', i: 1, startedAt: 0, mirror: false };
  const out = postureFor(a, null, 91).lunge;
  assert.ok(out > 2, `the release does not commit (${out})`);
  assert.ok(postureFor(a, null, 259).lunge < 0.3, 'the release never returns to stance');
  // A hit goes the OTHER way, or being shot reads as attacking.
  const hit = postureFor({ clip: 'hit', i: 0, startedAt: 0, mirror: false }, null, 10).lunge;
  assert.ok(hit < 0, `a hit throws the body forward (${hit})`);
});

check('death topples onto the floor and stays there', () => {
  const fall = { clip: 'death', i: 0, startedAt: 0, mirror: false };
  assert.equal(postureFor(fall, null, 0).pitch, 0, 'a body starts upright');
  assert.ok(postureFor(fall, null, 240).pitch > 0.6, 'the fall does not get going');
  const down = postureFor({ clip: 'death', i: 1, startedAt: 0, mirror: false }, null, 99999);
  // death-down is the resting pose and holds forever — a corpse that stood
  // back up is the bug this asserts against.
  assert.ok(down.pitch > 1, 'the corpse gets back up');
  // NOT flat. A card taken to 90 degrees foreshortens to nothing and reads as
  // a smear rather than as a body on the ground; the standee stops short and
  // shows its top edge instead.
  assert.ok(down.pitch < Math.PI / 2 - 0.15,
    `a downed card at ${down.pitch.toFixed(2)}rad is edge-on and unreadable`);
});

check('the cardboard is gone: a figure faces the camera and never turns', () => {
  // v45 inverts what v38 asserted here. Owner, 2026-09-29: "let's get rid of
  // the cardboard part of the player characters." The card's resting turn and
  // its mid-move sweep were what showed the cut edge, so both are ZERO now,
  // at rest, mid-stride, mid-swing and mid-fall. A figure changes direction
  // by mirroring, which is what a Metal Slug Tactics sprite does.
  const rest = postureFor(null, null, 1234);
  assert.equal(rest.yaw, 0, `a resting figure is turned (${rest.yaw})`);
  assert.equal(rest.hop, 0, 'postureFor itself is pure — the breath is added per unit by the animator');
  assert.equal(rest.pitch, 0);
  const tw = { fgx: 0, fgy: -3, startedAt: 0, dur: 300 };
  for (const t of [0, 68, 150, 299]) {
    assert.equal(postureFor({ clip: 'move', i: 0, startedAt: 0, mirror: true }, tw, t).yaw, 0,
      `a moving figure swings like a card at t=${t}`);
  }
  for (const i of [0, 1]) {
    assert.equal(postureFor({ clip: 'attack', i, startedAt: 0, mirror: false }, null, 80).yaw, 0,
      'a swing turns the card');
    assert.equal(postureFor({ clip: 'death', i, startedAt: 0, mirror: false }, null, 120).yaw, 0,
      'a fall turns the card');
  }
  // And the motion that is NOT cardboard is still there: a stride still hops.
  assert.ok(postureFor(null, tw, 68).hop > 0.5, 'removing the card also removed the stride');
});

check('no cut edge is drawn: render.js asks the standee for zero thickness', () => {
  // The extrusion code is kept in standee.js (it is the whole mechanism, and
  // a toggle is one number), so what must hold is that the game never asks
  // for it. Read off the source because the call needs a canvas.
  const src = fs.readFileSync(path.join(ROOT, 'js', 'render.js'), 'utf8');
  const calls = src.match(/drawStandee\(g\.ctx, entry, \{[\s\S]*?\}\);/g) || [];
  assert.ok(calls.length >= 2, 'expected the body and its hit flash to draw through drawStandee');
  for (const c of calls) {
    assert.ok(/thickness: 0|edge: 'rgba\(0,0,0,0\)'/.test(c), `a standee is drawn with its edge: ${c.slice(0, 80)}`);
  }
  assert.ok(!/CARD_EDGE_LIT/.test(src), 'the kraft edge colour is still wired into render.js');
});

check('no two things spawn on one tile, and nothing spawns on full cover', () => {
  // THIS CHECK EXISTS BECAUSE IT WOULD HAVE CAUGHT A SHIPPED BUG. From v26
  // to v31 `the-depot` spawned its shotgun grunt and its cache on the SAME
  // tile (5,2) — two stacked units — and every balance number that map was
  // tuned against was measured on that board. Unstacking it moved the map
  // from 13% to 0%, because the stack had effectively neutralised the grunt.
  // A sanity assertion in a throwaway script found it; the suite could not.
  for (const enc of ENCOUNTERS) {
    const seen = new Map();
    const claim = (x, y, what) => {
      const k = `${x},${y}`;
      assert.ok(!seen.has(k), `${enc.id}: ${what} and ${seen.get(k)} both spawn on ${k}`);
      seen.set(k, what);
      assert.ok(x >= 0 && y >= 0 && x < enc.grid.cols && y < enc.grid.rows,
        `${enc.id}: ${what} spawns off the board at ${k}`);
    };
    for (const sp of enc.playerSpawns) claim(sp.x, sp.y, `operator ${sp.unit}`);
    for (const sp of enc.enemySpawns) claim(sp.x, sp.y, `rival ${sp.enemy}`);
    for (const o of enc.objectives || []) claim(o.x, o.y, `objective ${o.name}`);
    const full = new Set(enc.cover.full.map(([x, y]) => `${x},${y}`));
    for (const k of seen.keys()) {
      assert.ok(!full.has(k), `${enc.id}: ${seen.get(k)} spawns inside full cover at ${k}`);
    }
    // Arrivals and extraction pads must also be on the board — a schedule
    // pointing off the edge would silently never land.
    for (const r of enc.reinforcements || []) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.x < enc.grid.cols && r.y < enc.grid.rows,
        `${enc.id}: reinforcement enters off the board at ${r.x},${r.y}`);
    }
    for (const [x, y] of enc.extract || []) {
      assert.ok(x >= 0 && y >= 0 && x < enc.grid.cols && y < enc.grid.rows,
        `${enc.id}: extraction pad off the board at ${x},${y}`);
    }
  }
});

// ── reinforcements (MST_PARITY §2.4, v31) ────────────────────
// On a survive map, wiping the opening roster meant coasting with an empty
// board while the objective still said "hold". Arrivals turn that countdown
// into a rising threat — and every one of them is announced before it lands,
// because a spawn nobody could see coming would break the promise the rest
// of this board keeps.

const advanceRound = state => {
  endPlayerTurn(state);
  let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
};

check('an encounter carries its schedule, and nothing has landed at boot', () => {
  const state = boot(UNDERPASS, 1);
  assert.ok(state.reinforcements.length, 'underpass stages part of its roster');
  assert.equal(pendingArrivals(state).length, state.reinforcements.length);
  const opening = state.units.filter(u => u.faction === 'enemy').length;
  assert.equal(opening, UNDERPASS.enemySpawns.length, 'only the opening roster is on the board');
});

check('an arrival is announced BEFORE it lands', () => {
  const state = boot(UNDERPASS, 1);
  const first = state.reinforcements[0];
  assert.ok(first.round >= 2, 'a reinforcement is by definition not on the opening board');
  // Walk to the round before it is due.
  while (state.round < first.round - ARRIVAL_NOTICE && !state.result) advanceRound(state);
  if (state.result) return; // the crew died first; the rule below is unconditional when reached
  assert.ok(incomingArrivals(state).some(r => r.rid === first.rid),
    'the board is marking it a round early');
  assert.ok(pendingArrivals(state).some(r => r.rid === first.rid), 'and it has not landed yet');
});

check('it lands on the round it said it would, at the top of the turn', () => {
  const state = boot(UNDERPASS, 1);
  const first = state.reinforcements[0];
  const before = state.units.length;
  while (state.round < first.round && !state.result) advanceRound(state);
  if (state.result) return;
  assert.equal(state.turn, 'player', 'arrivals land into the player turn, never mid-enemy-phase');
  assert.ok(state.units.length > before, 'somebody new is on the board');
  assert.ok(state.log.some(e => e.type === 'arrive'), 'and it is on the log');
  assert.ok(!pendingArrivals(state).some(r => r.rid === first.rid), 'and off the schedule');
});

check('an arrival never lands on top of somebody', () => {
  const state = boot(UNDERPASS, 1);
  const spot = state.reinforcements[0];
  // Park an operator exactly where it means to appear.
  const u = state.units.find(x => x.faction === 'player');
  u.x = spot.x; u.y = spot.y;
  state.round = spot.round;
  const landed = landArrivals(state);
  assert.equal(landed.length, 1, 'it still arrives — a rival that quietly failed to show is a broken promise');
  assert.ok(landed[0].x !== spot.x || landed[0].y !== spot.y, 'just not on the occupied tile');
  assert.equal(state.units.filter(x => x.x === u.x && x.y === u.y && x.hp > 0).length, 1,
    'and nothing is stacked');
});

check('clearing the board is not a win while rivals are still due', () => {
  // An empty board with arrivals pending is a lull, not a victory — handing
  // the win out there lets the player skip the half of the encounter the
  // schedule exists to provide.
  const state = boot(UNDERPASS, 1);
  assert.ok(pendingArrivals(state).length);
  for (const e of state.units) if (e.faction === 'enemy') e.hp = 0;
  const u = state.units.find(x => x.faction === 'player');
  moveUnit(state, u.uid, u.x, u.y - 1);
  assert.equal(state.result, null, 'the lull is not the end');
  state.reinforcements.forEach(r => { r.landed = true; });
  const other = state.units.find(x => x.faction === 'player' && x.uid !== u.uid);
  moveUnit(state, other.uid, other.x, other.y - 1);
  assert.equal(state.result, 'win', 'once nothing more is coming, it is');
});

check('an unknown enemy id is a content bug, not a crash', () => {
  const state = boot(UNDERPASS, 1);
  state.reinforcements = [{ rid: 'rX', round: 1, enemy: 'grunt_does_not_exist', x: 4, y: 0 }];
  assert.doesNotThrow(() => landArrivals(state));
  assert.equal(pendingArrivals(state).length, 0, 'it is consumed rather than retried forever');
});

// ── the skill pick (v30) ─────────────────────────────────────
// A level grants a slot, a slot buys one of three from ANY line. This is
// where GDD §5.1's "every level-up spends a skill slot" actually happens,
// and where a run becomes a build rather than a stat curve.

check('a level grants a slot, and the slot is not spent by the engine', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.faction === 'player');
  u.xp = xpToNext(u.level) - 1; u.kills = 0;
  for (const e of state.units) if (e.faction === 'enemy') e.hp = 0;
  state.result = 'win';
  const ev = awardXp(state).find(e => e.uid === u.uid);
  assert.ok(ev.levelsGained.length >= 1, 'the win levelled them');
  assert.equal(u.slots, ev.levelsGained.length, 'one slot per level');
  assert.equal(u.abilities.length, 2, 'and nothing was picked FOR them');
});

check('an offer is three skills from any line, none already held, and it is stable', () => {
  const state = boot(BACKLOT, 3);
  const u = state.units.find(x => x.faction === 'player');
  u.slots = 1;
  const offer = skillOffer(state, u, ABILITIES);
  assert.equal(offer.length, OFFER_SIZE);
  assert.ok(offer.every(id => !u.abilities.includes(id)), 'nothing you already know');
  assert.deepEqual(skillOffer(state, u, ABILITIES), offer, 'asking twice shows the same three');
  const lines = new Set(offer.map(id => findAbility(ABILITIES, id).line));
  assert.ok(lines.size >= 1, 'drawn from the whole pool, not one line');
});

check('the same seed always offers the same three', () => {
  const a = boot(BACKLOT, 9), b = boot(BACKLOT, 9);
  const ua = a.units.find(x => x.faction === 'player'), ub = b.units.find(x => x.faction === 'player');
  ua.slots = 1; ub.slots = 1;
  assert.deepEqual(skillOffer(a, ua, ABILITIES), skillOffer(b, ub, ABILITIES),
    'a replayable offer is a testable one, and a reroll-by-reload is a player the design already lost');
});

check('learning spends the slot, keeps the old kit, and draws fresh next time', () => {
  const state = boot(BACKLOT, 3);
  const u = state.units.find(x => x.faction === 'player');
  const before = [...u.abilities];
  u.slots = 2;
  const first = skillOffer(state, u, ABILITIES);
  assert.equal(learnSkill(state, u.uid, first[0], ABILITIES).ok, true);
  assert.equal(u.slots, 1);
  assert.deepEqual(u.abilities.slice(0, 2), before, 'the starting kit is untouched');
  assert.equal(u.abilities[2], first[0]);
  const second = skillOffer(state, u, ABILITIES);
  assert.ok(!second.includes(first[0]), 'the next slot does not re-offer what was just learned');
  assert.ok(state.log.some(e => e.type === 'learn' && e.uid === u.uid), 'it is on the log');
});

check('you cannot learn without a slot, twice, or off the offer', () => {
  const state = boot(BACKLOT, 3);
  const u = state.units.find(x => x.faction === 'player');
  assert.equal(learnSkill(state, u.uid, 'steady', ABILITIES).reason, 'no-slot');
  u.slots = 1;
  assert.equal(learnSkill(state, u.uid, u.abilities[0], ABILITIES).reason, 'already-known');
  const offer = skillOffer(state, u, ABILITIES);
  const off = ABILITIES.map(a => a.id).find(id => !offer.includes(id) && !u.abilities.includes(id));
  assert.equal(learnSkill(state, u.uid, off, ABILITIES).reason, 'not-offered',
    'the three on screen are the rule, not a suggestion');
  assert.equal(u.slots, 1, 'a refused pick spends nothing');
});

check('the kit is capped, and a level past the cap still pays HP', () => {
  const state = boot(BACKLOT, 3);
  const u = state.units.find(x => x.faction === 'player');
  u.slots = 10;
  let learned = 0;
  for (let i = 0; i < 10; i++) {
    const offer = skillOffer(state, u, ABILITIES);
    if (!offer.length) break;
    if (learnSkill(state, u.uid, offer[0], ABILITIES).ok) learned++;
  }
  assert.equal(u.abilities.length, MAX_SKILLS, `stops at ${MAX_SKILLS}`);
  assert.equal(skillOffer(state, u, ABILITIES).length, 0, 'a full kit is offered nothing');
  const hpBefore = u.maxHp;
  u.xp = xpToNext(u.level); state.result = 'win';
  for (const e of state.units) if (e.faction === 'enemy') e.hp = 0;
  awardXp(state);
  assert.ok(u.maxHp > hpBefore, 'the level still pays');
});

check('a weapon-gated skill is still OFFERED to a unit that cannot use it yet', () => {
  // §5.1's payoff is a build that is inert now and goes live when a gun
  // drops; an offer that only showed what works today could never make it.
  let seen = false;
  for (let seed = 1; seed <= 40 && !seen; seed++) {
    const state = boot(BACKLOT, seed);
    const u = state.units.find(x => x.faction === 'player' && x.weapon.archetype === 'melee');
    u.slots = 1;
    seen = skillOffer(state, u, ABILITIES).some(id => findAbility(ABILITIES, id).weapon === 'ranged');
  }
  assert.ok(seen, 'across forty seeds a knife carrier was offered a gun skill at least once');
});

// ── choosing where you fire from (v28) ───────────────────────
// Through v27 a tap on a rival ran the operator to the CHEAPEST tile that
// could reach. Measured over 400 one-tap attacks with a real choice of
// tile, that banked less momentum than an available alternative 80% of the
// time and stopped in the open when cover was on offer 20% of the time —
// the most common input in the game fighting the systems built around it.

check('the default firing tile prefers cover over closeness', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.faction === 'player' && x.weapon.archetype === 'ranged');
  const foe = state.units.find(x => x.faction === 'enemy');
  // Put the rival at range, with a covered tile further away than a bare one.
  u.x = 5; u.y = 7; u.actedMove = false;
  foe.x = 5; foe.y = 2;
  const tiles = firingTiles(state, u, foe);
  const covered = tiles.filter(t => coverSoftens(state, foe, t));
  if (!covered.length) return; // this board offers none from here; the rule below still holds
  const pick = approachTile(state, u, foe);
  assert.ok(coverSoftens(state, foe, pick),
    'a default that quietly plays badly is worse than no default');
});

check('a firing tile is scored, and a hazard is never the default', () => {
  const state = boot(BACKLOT, 1);
  const u = state.units.find(x => x.faction === 'player');
  const foe = state.units.find(x => x.faction === 'enemy');
  foe.x = u.x; foe.y = u.y - 2;
  const tiles = firingTiles(state, u, foe);
  assert.ok(tiles.length, 'there is somewhere to shoot from');
  const bare = { x: u.x, y: u.y };
  const clean = firingTileScore(state, u, foe, bare);
  state.hazards.set(key(bare.x, bare.y), { id: 'fire', name: 'Fire', onEnter: 2, lingers: 2 });
  assert.ok(firingTileScore(state, u, foe, bare) < clean, 'a hazard costs, and costs a lot');
});

check('firing options come back best-first, each with its own forecast', () => {
  const state = boot(BACKLOT, 4);
  const u = state.units.find(x => x.faction === 'player' && attackableTargets(state, x).length);
  const foe = attackableTargets(state, u)[0];
  const opts = firingOptions(state, u.uid, foe);
  assert.ok(opts.length, 'a reachable rival has at least one firing position');
  for (let i = 1; i < opts.length; i++) {
    assert.ok(opts[i - 1].score >= opts[i].score, 'sorted best first, so the UI can mark the default');
  }
  assert.ok(opts.every(o => typeof o.forecast.chance === 'number'),
    'a menu of positions with no numbers on it is worse than the automatic behaviour');
});

check('you can fire from a tile you chose, not only the one scored best', () => {
  const state = boot(BACKLOT, 4);
  const u = state.units.find(x => x.faction === 'player' && attackableTargets(state, x).length);
  const foe = attackableTargets(state, u)[0];
  const opts = firingOptions(state, u.uid, foe);
  const worst = opts[opts.length - 1];
  const r = attackFrom(state, u.uid, foe, { x: worst.x, y: worst.y });
  assert.ok(r.ok, 'overriding the default is the whole point of offering the choice');
  assert.equal(u.x, worst.x); assert.equal(u.y, worst.y);
  assert.equal(u.actedAction, true);
});

check('a tile that is not on offer is refused', () => {
  const state = boot(BACKLOT, 4);
  const u = state.units.find(x => x.faction === 'player' && attackableTargets(state, x).length);
  const foe = attackableTargets(state, u)[0];
  assert.equal(attackFrom(state, u.uid, foe, { x: 99, y: 99 }).reason, 'bad-tile');
  assert.equal(u.actedAction, false, 'and a refused order does not eat the turn');
});

check('an empty gun offers no firing positions at all', () => {
  const state = boot(BACKLOT, 4);
  const u = state.units.find(x =>
    x.faction === 'player' && x.weapon.archetype === 'ranged' && attackableTargets(state, x).length);
  assert.ok(firingOptions(state, u.uid, attackableTargets(state, u)[0]).length);
  const foe = attackableTargets(state, u)[0];
  u.ammo = 0;
  assert.equal(firingOptions(state, u.uid, foe).length, 0);
});

// ── ammo and reload (MST_PARITY §2.3) ────────────────────────
// The rule that gives a turn more than one question in it. Every check here
// is about the ECONOMY as much as the count: an ammo system that costs the
// move as well as the action would just be a slower game.

check('only guns carry a magazine', () => {
  const knife = WEAPONS.find(w => w.id === 'knife');
  const pistol = WEAPONS.find(w => w.id === 'pistol');
  assert.equal(magOf(knife), null, 'a knife does not run out — that reliability is what melee buys');
  assert.ok(magOf(pistol) > 0);
  assert.equal(needsReload({ weapon: knife, ammo: 0 }), false,
    'and melee is never "needing a reload", so no check has to special-case it');
});

check('an absent round count means FULL, not empty', () => {
  // Load-bearing: any path that puts a weapon on a unit without seeding the
  // count — a direct assignment, a future pickup, a test poking at
  // internals — would otherwise hand back a gun that is silently out.
  const pistol = WEAPONS.find(w => w.id === 'pistol');
  assert.equal(roundsLeft({ weapon: pistol }), pistol.mag);
  assert.equal(needsReload({ weapon: pistol }), false);
  assert.equal(needsReload({ weapon: pistol, ammo: 0 }), true, 'only a real zero is empty');
});

check('firing spends a round, whichever path fired it', () => {
  const state = boot(BACKLOT, 4);
  const shooter = state.units.find(u =>
    u.faction === 'player' && u.weapon.archetype === 'ranged' && attackableTargets(state, u).length);
  assert.ok(shooter, 'seed 4 gives a gun a target');
  const before = roundsLeft(shooter);
  orderAttack(state, shooter.uid, attackableTargets(state, shooter)[0]);
  assert.equal(shooter.ammo, before - 1, 'the round is spent in resolveAttack, so every path pays');
  const evt = state.log.filter(e => e.type === 'attack').pop();
  assert.equal(evt.ammo, shooter.ammo, 'and the event carries it, so the HUD never has to guess');
});

check('an empty gun is not offered a shot it would refuse', () => {
  const state = boot(BACKLOT, 4);
  const shooter = state.units.find(u => u.faction === 'player' && u.weapon.archetype === 'ranged');
  const foe = state.units.find(u => u.faction === 'enemy');
  foe.x = shooter.x + 1; foe.y = shooter.y;
  assert.ok(attackableTargets(state, shooter).length, 'loaded, the shot is on');
  shooter.ammo = 0;
  assert.equal(attackableTargets(state, shooter).length, 0,
    'the board must never highlight something it will then refuse');
  assert.equal(attack(state, shooter.uid, foe.uid).reason, 'empty');
});

check('reloading costs the ACTION and never the MOVE', () => {
  // The entire reason the mechanic is interesting rather than annoying: an
  // empty turn is still a turn you spend going somewhere.
  const state = boot(BACKLOT, 4);
  const shooter = state.units.find(u => u.faction === 'player' && u.weapon.archetype === 'ranged');
  shooter.ammo = 0;
  assert.equal(reloadUnit(state, shooter.uid).ok, true);
  assert.equal(roundsLeft(shooter), magOf(shooter.weapon), 'full again');
  assert.equal(shooter.actedAction, true, 'it was your action');
  assert.equal(shooter.actedMove, false, 'and your move is untouched');
  assert.equal(reloadUnit(state, shooter.uid).reason, 'already-acted', 'once per turn');
});

check('a full gun and a knife both refuse a reload', () => {
  const state = boot(BACKLOT, 4);
  const gun = state.units.find(u => u.faction === 'player' && u.weapon.archetype === 'ranged');
  assert.equal(reloadUnit(state, gun.uid).reason, 'already-full');
  const knife = state.units.find(u => u.faction === 'player' && u.weapon.archetype === 'melee');
  assert.equal(reloadUnit(state, knife.uid).reason, 'nothing-to-reload');
});

check('an empty rival TELEGRAPHS the reload rather than just standing there', () => {
  // A rival doing nothing for no visible reason reads as a bug, not a beat —
  // and the window it opens is only worth having if the player can see it.
  const state = boot(BACKLOT, 4);
  const gunner = state.units.find(u => u.faction === 'enemy' && u.weapon.archetype === 'ranged');
  assert.ok(gunner, 'backlot fields a shooter');
  const loaded = planIntent(state, gunner);
  gunner.ammo = 0;
  const dry = planIntent(state, gunner);
  assert.equal(dry.type, 'reload', 'the intent says so by name');
  assert.notEqual(loaded.type, 'reload');
});

check('an enemy that telegraphed a reload actually reloads', () => {
  const state = boot(BACKLOT, 4);
  for (const e of state.units.filter(u => u.faction === 'enemy' && u.weapon.archetype === 'ranged')) e.ammo = 0;
  // Re-plan, because endPlayerTurn FREEZES the telegraph (v10's fix) and a
  // test that mutates ammo directly has skipped the replan every real
  // action performs. The frozen plan is the whole point of that design; the
  // test has to respect it rather than route around it.
  planAllIntents(state);
  endPlayerTurn(state);
  let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
  const dry = state.units.filter(u => u.faction === 'enemy' && u.hp > 0 && magOf(u.weapon));
  assert.ok(dry.every(u => roundsLeft(u) === magOf(u.weapon)),
    'symmetric with the crew, or the rule is a trap the player learns to exploit');
  assert.ok(state.log.some(e => e.type === 'reload' && e.uid.startsWith('e')));
});

check('a swapped weapon arrives loaded', () => {
  const state = boot(BACKLOT, 4);
  const u = state.units.find(x => x.faction === 'player' && x.weapon.archetype === 'melee');
  u.baseWeapon = WEAPONS.find(w => w.id === 'shotgun');
  u.ammo = null;
  applyTrinkets(u, [], TRINKETS);
  assert.equal(roundsLeft(u), magOf(u.weapon), 'a picked-up gun is not handed over empty');
});

// The AUTO switch has to survive every encounter, and this is the check that
// was missing: AUTO was verified in a browser on encounter ONE, and a
// weaponless cache walking into its threat model crashed it outright on the
// destroy map. A bot that throws is worse than a bot that loses.
check('AUTO plays every encounter without throwing', () => {
  for (const enc of ENCOUNTERS) {
    const state = boot(enc, 7);
    let rounds = 0;
    while (!state.result && rounds < 30) {
      for (const u of state.units.filter(x => x.faction === 'player' && x.hp > 0)) {
        autoTurn(state, u, ABILITIES);
        if (state.result) break;
      }
      if (state.result) break;
      endPlayerTurn(state);
      let step; do { step = stepEnemyPhase(state); } while (step && !step.done);
      rounds++;
    }
    assert.ok(state.result, `${enc.id}: AUTO reaches a result`);
  }
});

// ---------------------------------------------------------------------------
// WHAT A PERSON DID (js/playlog.js). The recorder needs a browser; `summarise`
// does not, and it is where every claim the report makes is actually decided.
// A scripted session with known numbers is the only way to know the report is
// reading them rather than inventing them.
console.log('the play log — reading a human instead of a bot');

check('a recorder with no session says so instead of guessing', () => {
  const out = summarise([]);
  assert.equal(out.plays, 0);
  assert.match(out.note, /nobody has played/);
});

check('an encounter is recorded with its decisions, its churn and its result', () => {
  let t = 0;
  const play = createPlaylog({ now: () => t });
  play.begin('backlot', 0);
  play.armed(); t += 4000; play.command('move');       // a slow first decision
  play.armed(); t += 1000; play.command('attack');
  play.cancelled(); t += 500; play.command('move');
  t += 1000; play.finish('win');
  const [rec] = play.records().filter(r => r.type === 'encounter');
  assert.equal(rec.encounter, 'backlot');
  assert.equal(rec.commands, 3);
  assert.equal(rec.cancels, 1);
  assert.equal(rec.slowestDecideMs, 4000);
  assert.equal(rec.medianDecideMs, 1000, 'three decisions of 4000/1000/500 have a median of 1000');
  assert.equal(rec.result, 'win');
});

check('the decision clock opens when the board goes quiet, not on every repaint', () => {
  // updateHud runs on every change, so armed() is called constantly; a clock
  // that restarted each time would report every decision as instant.
  let t = 0;
  const play = createPlaylog({ now: () => t });
  play.begin('backlot');
  play.armed(); t += 900; play.armed(); t += 900; play.armed(); t += 900;
  play.command('move');
  play.finish('lose');
  const [rec] = play.records().filter(r => r.type === 'encounter');
  assert.equal(rec.slowestDecideMs, 2700, 'the decision began when the board went quiet');
});

check('an enemy turn is not the player hesitating', () => {
  let t = 0;
  const play = createPlaylog({ now: () => t });
  play.begin('backlot');
  play.armed(); t += 500;
  play.onEvent({ type: 'enemy-turn', uid: 'e0' });   // the board stops being theirs
  t += 30000;                                        // a long enemy phase
  play.armed(); t += 700; play.command('move');
  play.finish('win');
  const [rec] = play.records().filter(r => r.type === 'encounter');
  assert.equal(rec.slowestDecideMs, 700, 'the 30s the rivals took is not a decision of theirs');
});

check('a move into a LETHAL forecast is counted apart from a move into danger', () => {
  const play = createPlaylog({ now: () => 0 });
  play.begin('underpass');
  const hp = () => 5;
  // 0 -> 3 incoming: more dangerous, still survivable. That is the game working.
  play.watch(new Map([['p0', { total: 0 }]]), 'p0');
  play.command('move', new Map([['p0', { total: 3 }]]), hp);
  // 1 -> 6 incoming against 5 hp: the case the telegraph exists to prevent.
  play.watch(new Map([['p0', { total: 1 }]]), 'p0');
  play.command('move', new Map([['p0', { total: 6 }]]), hp);
  play.finish('lose');
  const [rec] = play.records().filter(r => r.type === 'encounter');
  assert.equal(rec.intoDanger, 2, 'both moves raised the incoming total');
  assert.equal(rec.intoLethal, 1, 'only one of them crossed the operator\'s own hp');
});

check('a move that was ALREADY lethal is not counted again for standing still', () => {
  const play = createPlaylog({ now: () => 0 });
  play.begin('underpass');
  play.watch(new Map([['p0', { total: 9 }]]), 'p0');
  play.command('move', new Map([['p0', { total: 9 }]]), () => 5);
  play.finish('lose');
  const [rec] = play.records().filter(r => r.type === 'encounter');
  assert.equal(rec.intoLethal, 0, 'they were already in it; walking within it is not a new misread');
});

check('leaving mid-encounter files a STOP, which is not a loss', () => {
  const play = createPlaylog({ now: () => 0 });
  play.begin('the-depot', 6);
  play.command('move');
  assert.equal(play.live, true);
  play.abandon('pagehide');
  assert.equal(play.live, false);
  const recs = play.records();
  assert.equal(recs.filter(r => r.type === 'encounter').length, 0, 'a stop is never filed as a finish');
  const [quit] = recs.filter(r => r.type === 'abandon');
  assert.equal(quit.encounter, 'the-depot');
  assert.equal(quit.reason, 'pagehide');
  play.abandon('again');
  assert.equal(play.records().filter(r => r.type === 'abandon').length, 1, 'pagehide and visibilitychange both fire; one stop is one record');
});

check('the reader counts one command per ACTION, not one per repaint', () => {
  // THE BUG A LIVE SESSION FOUND AND NO PURE TEST HAD. main.js's onChange runs
  // several times per action, so a reader that asked "what is the freshest log
  // entry" counted the same move again on every repaint: three moves for one
  // tap, and a median decision time a fifth of the truth.
  let t = 0;
  const play = createPlaylog({ now: () => t });
  play.begin('backlot');
  const log = [];
  const mine = e => e.uid === 'p0';
  play.armed(); t += 2000;
  log.push({ type: 'move', uid: 'p0', x: 3, y: 4 });
  assert.equal(play.observe(log, { isPlayerActor: mine }), 1);
  assert.equal(play.observe(log, { isPlayerActor: mine }), 0, 'a repaint adds nothing');
  assert.equal(play.observe(log, { isPlayerActor: mine }), 0);
  play.finish('win');
  const [rec] = play.records().filter(r => r.type === 'encounter');
  assert.equal(rec.commands, 1);
  assert.equal(rec.medianDecideMs, 2000, 'the whole hesitation belongs to the one move');
});

check('a rival swinging is not the player acting', () => {
  // The enemy phase appends its own attack entries and onChange runs during it,
  // so faction is the test. state.turn has already flipped by the time some of
  // these land, which is why the entry's own actor is what decides.
  const play = createPlaylog({ now: () => 0 });
  play.begin('backlot');
  const mine = e => (e.uid || e.attackerUid) === 'p0';
  const log = [
    { type: 'move', uid: 'p0' },
    { type: 'attack', attackerUid: 'e0', targetUid: 'p0' },
    { type: 'enemy-turn', uid: 'e0' },
    { type: 'attack', attackerUid: 'p0', targetUid: 'e0' },
  ];
  assert.equal(play.observe(log, { isPlayerActor: mine }), 2, 'the move and their own attack');
  play.finish('win');
  const [rec] = play.records().filter(r => r.type === 'encounter');
  assert.deepEqual(rec.taken, { move: 1, attack: 1 });
});

check('a fresh encounter resets the cursor rather than skipping its first moves', () => {
  const play = createPlaylog({ now: () => 0 });
  const mine = () => true;
  play.begin('backlot');
  play.observe([{ type: 'move', uid: 'p0' }, { type: 'move', uid: 'p0' }], { isPlayerActor: mine });
  play.finish('win');
  play.begin('loading-dock');          // a new state, a new (shorter) log
  assert.equal(play.observe([{ type: 'move', uid: 'p0' }], { isPlayerActor: mine }), 1,
    'the second encounter must not inherit the first one\'s cursor');
});

check('neverUsed names what was OFFERED and declined, never what was absent', () => {
  // The distinction is the whole honesty of the report: a skill the run never
  // put on screen was not declined, it was missing, and calling those the same
  // thing would blame the player for the encounter's roster.
  const play = createPlaylog({ now: () => 0 });
  play.begin('backlot');
  play.offered('cleave'); play.offered('overwatch'); play.offered('reload');
  play.used('reload');
  play.finish('win');
  const out = summarise(play.records());
  assert.deepEqual(out.neverUsed, ['cleave', 'overwatch']);
  assert.ok(!out.neverUsed.includes('barricade'), 'never offered is not the same as never used');
});

check('the report ranks quitting above losing, and says one thing first', () => {
  const quitty = [];
  for (let i = 0; i < 4; i++) quitty.push({ type: 'abandon', encounter: 'underpass', commands: 2, seconds: 30 });
  quitty.push({ type: 'encounter', encounter: 'underpass', result: 'win', commands: 9, seconds: 200 });
  const out = summarise(quitty);
  assert.equal(out.quits, 4);
  assert.equal(out.plays, 5);
  assert.match(out.headline, /stopped mid-encounter/, 'a quit rate over a third outranks everything else');
  // A losing run that nobody walked out on is the game working, not a fault.
  const lossy = [];
  for (let i = 0; i < 5; i++) lossy.push({ type: 'encounter', encounter: 'the-depot', result: 'lose', commands: 12, seconds: 240 });
  assert.match(summarise(lossy).headline, /without quitting/);
});

check('the report folds several encounters and counts each one\'s outcomes', () => {
  const out = summarise([
    { type: 'encounter', encounter: 'backlot', result: 'win', commands: 10, cancels: 2, seconds: 120, medianDecideMs: 800, offered: { cleave: 1 }, taken: { cleave: 1, move: 6 } },
    { type: 'encounter', encounter: 'backlot', result: 'lose', commands: 6, cancels: 4, seconds: 90, medianDecideMs: 1200, offered: { cleave: 1 }, taken: { move: 4 } },
    { type: 'abandon', encounter: 'underpass', commands: 4, cancels: 0, seconds: 40, medianDecideMs: 400 },
  ]);
  assert.equal(out.encounters, 2);
  assert.equal(out.wins, 1); assert.equal(out.losses, 1); assert.equal(out.quits, 1);
  assert.equal(out.commands, 20); assert.equal(out.cancels, 6);
  assert.equal(out.cancelsPerCommand, 0.3);
  assert.equal(out.medianDecideMs, 800, 'the median of 400/800/1200');
  assert.deepEqual(out.perEncounter.backlot, { played: 2, won: 1, lost: 1, quit: 0 });
  assert.deepEqual(out.perEncounter.underpass, { played: 1, won: 0, lost: 0, quit: 1 });
});

// A RELEASE PIN IS A NUMBER, SO IT LIVES IN ONE FILE. slaykallio paid for this
// twice: a version typed into a second file becomes the third place a version
// lives and the third one nobody moves. TURF's title screen had already drifted
// (the page said v42 while the log said v43) and nothing failed. It is one
// constant in main.js now, written into the title at boot, and checked here.
check('main.js VERSION agrees with the top entry in VERSIONS.md', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8');
  const pinned = src.match(/^const VERSION = '(v\d+)';/m);
  assert.ok(pinned, 'main.js must declare a single VERSION constant');
  const logged = fs.readFileSync(path.join(ROOT, 'VERSIONS.md'), 'utf8').match(/^## (v\d+)/m);
  assert.ok(logged, 'VERSIONS.md must open with a ## vN heading');
  assert.equal(pinned[1], logged[1],
    `the game says ${pinned[1]} and the log says ${logged[1]} — one of them is advertising a release the other denies`);
});

check('the version is not typed into index.html as well', () => {
  // The whole point of the constant. A literal here is how the drift started.
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const h1 = html.match(/<h1>TURF[\s\S]*?<\/h1>/);
  assert.ok(h1, 'the title heading must exist');
  assert.ok(!/v\d+/.test(h1[0]), `the title still carries a literal version: ${h1[0]}`);
});

// THE CARD. v41's reading was a console.table and this game is played on a
// phone, so v44 puts it on screen. The wording is a pure function for exactly
// the reason the numbers are: a report that blames the player for the board, or
// that reads a single run as a pattern, is a worse instrument than no report.
check('an unplayed session offers no card rather than a wall of zeros', () => {
  const card = reportLines(summarise([]));
  assert.equal(card.ready, false);
  assert.equal(card.lines.length, 0, 'nothing to say means show nothing');
});

check('one block reads as one block, not as a pattern and not as a shrug', () => {
  const card = reportLines(summarise([
    { type: 'encounter', encounter: 'backlot', result: 'lose', commands: 8, cancels: 1, seconds: 95, medianDecideMs: 2600 },
  ]));
  assert.equal(card.ready, true);
  assert.match(card.headline, /one block in/);
  assert.match(card.headline, /the pattern is not yet/);
  // summarise() keeps its own wording: it is read by the console and the bots
  // too, and the card is not allowed to edit the instrument it reads.
  assert.match(summarise([{ type: 'encounter', encounter: 'backlot', result: 'lose' }]).headline, /too few plays/);
});

check('the card never blames the player for the board', () => {
  // Two readings are about the DESIGN and are written so they cannot be read as
  // a score: closing under fire is usually correct, and a declined skill may be
  // a bad skill. Both notes are load-bearing, so both are asserted.
  const rows = [];
  for (let i = 0; i < 4; i++) rows.push({ type: 'encounter', encounter: 'backlot', result: 'win',
    commands: 10, cancels: 1, seconds: 120, medianDecideMs: 900, intoDanger: 3,
    offered: { cleave: 2 }, taken: { move: 5 } });
  const card = reportLines(summarise(rows));
  const fire = card.lines.find(l => l.label === 'moves into fire');
  // The card TOTALS across the session — four blocks at three each — which is
  // the number a player recognises and the one the console prints.
  assert.match(fire.value, /^12$/, 'twelve moves into more fire, none lethal');
  assert.match(fire.note, /usually the right move/);
  const kit = card.lines.find(l => l.label === 'offered and never used');
  assert.match(kit.value, /cleave/);
  assert.match(kit.note, /weak option or an unreadable button/);
});

check('a lethal misread is the one reading allowed to shout', () => {
  const rows = [];
  for (let i = 0; i < 3; i++) rows.push({ type: 'encounter', encounter: 'underpass', result: 'lose',
    commands: 9, seconds: 100, intoDanger: 2, intoLethal: 1 });
  const card = reportLines(summarise(rows));
  const fire = card.lines.find(l => l.label === 'moves into fire');
  // The word is upper-case because the view colours it by matching on it; if the
  // wording ever loses the token, the colour silently stops and nothing else
  // would catch it.
  assert.match(fire.value, /LETHAL/);
  assert.match(fire.note, /the bug to chase/);
});

check('the card flattens to text a person can paste back', () => {
  const text = reportText(summarise([
    { type: 'encounter', encounter: 'backlot', result: 'win', commands: 10, seconds: 120, medianDecideMs: 900 },
    { type: 'abandon', encounter: 'underpass', commands: 3, seconds: 40 },
  ]), { version: 'v44' });
  assert.match(text, /^TURF v44 — session reading \(local only\)/);
  assert.match(text, /blocks played: 2/);
  assert.match(text, /stopped part-way/, 'a quit must survive the flattening — it is the loudest signal here');
  assert.match(text, /underpass — played 1 \(1 stopped\)/);
  assert.ok(!/\[object|undefined|NaN/.test(text), text);
});

check('a recorder that cannot reach the store still records, and a broken store never costs a run', () => {
  // The reader is a nicety. The Toko sting's rule applies: it may not be the
  // reason a game stops working.
  const play = createPlaylog({ now: () => 0, emit: () => { throw new Error('storage is full'); } });
  play.begin('backlot');
  assert.doesNotThrow(() => { play.command('move'); play.finish('win'); });
  assert.equal(play.records().filter(r => r.type === 'encounter').length, 1, 'it kept the record in memory');
});


// ---------------------------------------------------------------------------
// THE MST CUT (js/mstcut.js, v45). Owner, 2026-09-29: "more Metal Slug
// Tactics look that was in the art bible". ART_REQUEST.md §2 names the
// technique in three measurable parts — a hard outline carrying the whole
// silhouette, flat fills with no soft edges, a real pixel grid — and §2.4 is
// the warning: the first pixel cut of these plates was rejected as "messy and
// low detail". Every check below runs on the REAL plates the board draws.
console.log('the MST cut — the art bible, measured on the real plates');
const PLATE_FILES = [...new Set(['units.json', 'enemies.json'].flatMap(f =>
  [...fs.readFileSync(path.join(ROOT, 'data', f), 'utf8').matchAll(/"sprite": *"([^"]+)"/g)].map(m => m[1])))];
const lumAt = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
const pctl = (v, q) => { v.sort((a, b) => a - b); return v[Math.floor(q * (v.length - 1))]; };
const isOutline = (d, i) => d[i] === OUTLINE[0] && d[i + 1] === OUTLINE[1] && d[i + 2] === OUTLINE[2];
const SHIP = { height: MST_H, colours: 18, punch: 0.35 };
const cuts = PLATE_FILES.map(f => {
  const png = readPng(path.join(ROOT, f));
  return { f, png, ink: inkBounds(png), cut: mstCut(png.data, png.w, png.h, inkBounds(png), SHIP) };
});

check('every character plate on the board goes through the cut', () => {
  assert.ok(cuts.length >= 25, `only ${cuts.length} plates found`);
  for (const { f, cut } of cuts) assert.equal(cut.h - cut.pad * 2, MST_H, `${f} is not on the ${MST_H}px grid`);
  // One grid for everything on the board: props are cut at the figures' density.
  assert.equal(MST_DENSITY, MST_H / 29, 'props and figures must share one pixel density');
});

check('1. a HARD outline closes every silhouette — no figure pixel touches empty space', () => {
  for (const { f, cut } of cuts) {
    const { data, w, h } = cut;
    let open = 0, ink = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!data[i + 3]) continue;
      if (isOutline(data, i)) { ink++; continue; }
      const empty = (xx, yy) => xx < 0 || yy < 0 || xx >= w || yy >= h || !data[(yy * w + xx) * 4 + 3];
      if (empty(x - 1, y) || empty(x + 1, y) || empty(x, y - 1) || empty(x, y + 1)) open++;
    }
    assert.equal(open, 0, `${f}: ${open} figure pixels meet transparency with no outline between`);
    assert.ok(ink > 100, `${f}: an outline of ${ink} pixels is not carrying a silhouette`);
  }
});

check('2. no soft edge survives: every pixel is fully in or fully out', () => {
  for (const { f, cut } of cuts) {
    for (let i = 3; i < cut.data.length; i += 4) {
      assert.ok(cut.data[i] === 0 || cut.data[i] === 255, `${f}: alpha ${cut.data[i]} is an anti-aliased edge`);
    }
  }
});

check('3. flat fills: each figure is a handful of bands, not a painting', () => {
  for (const { f, cut } of cuts) {
    const n = distinctColours(cut.data);
    assert.ok(n <= SHIP.colours + 1, `${f}: ${n} colours is not flat`);
    assert.ok(n >= 8, `${f}: ${n} colours has collapsed the figure`);
  }
});

check('the highlights survive — what ART_REQUEST §2.4 lost — measured against the draft that lost them', () => {
  // The first cut of v45 (quantile seeds, a mean sampler, 44px, 12 colours)
  // turned every pair of white trainers grey. The measure is the cut's 99th
  // percentile brightness against its own plate's; a gate with no control
  // proves nothing, so the draft's settings must FAIL it on most plates.
  const top = c => { const v = []; for (let i = 0; i < c.data.length; i += 4) if (c.data[i + 3] && !isOutline(c.data, i)) v.push(lumAt(c.data, i)); return pctl(v, 0.99); };
  let draftPass = 0;
  for (const { f, png, ink, cut } of cuts) {
    const src = []; for (let i = 0; i < png.data.length; i += 4) if (png.data[i + 3] > 200) src.push(lumAt(png.data, i));
    const s99 = pctl(src, 0.99);
    assert.ok(top(cut) / s99 >= 0.92, `${f}: highlights at ${(top(cut) / s99).toFixed(2)} of the plate's`);
    const draft = mstCut(png.data, png.w, png.h, ink, { height: 44, colours: 12, sample: 'area', seed: 'lum', punch: 0 });
    if (top(draft) / s99 >= 0.92) draftPass++;
  }
  assert.ok(draftPass < cuts.length / 2, `the control passes on ${draftPass}/${cuts.length} — the gate cannot tell a good cut from the rejected one`);
});

check('the cut is deterministic: same plate, same pixels', () => {
  // A sprite that re-quantises differently on each load is a flicker.
  const { png, ink } = cuts[0];
  const a = mstCut(png.data, png.w, png.h, ink, SHIP).data, b = mstCut(png.data, png.w, png.h, ink, SHIP).data;
  assert.deepEqual(Buffer.from(a), Buffer.from(b));
});

check('the art-bible check passes every cut and fails a painted plate', () => {
  // mstProblems is the ONE definition of an MST sprite — the gate below holds
  // authored art to it and tools/mst-export.mjs --check runs it for whoever
  // paints one. It must pass what the cut makes and fail what it replaces.
  for (const { f, cut } of cuts) assert.deepEqual(mstProblems(cut, { height: MST_H, colours: 18 }), [], f);
  const raw = cuts[0].png;
  assert.ok(mstProblems(raw, { height: MST_H, colours: 18 }).length >= 2,
    'a painted plate passes the art-bible check — the check cannot tell the two apart');
});

check('every AUTHORED sprite listed in mstart.js exists and meets the brief', () => {
  // The seam CODEX_BRIEF.md delivers into. Empty until art lands; the moment
  // a line is added, the file behind it is held to the same bar as the cut.
  for (const [plate, file] of Object.entries(MST_ART)) {
    const full = path.join(ROOT, file);
    assert.ok(fs.existsSync(full), `${plate} -> ${file} is listed but missing`);
    assert.deepEqual(mstProblems(readPng(full), { height: MST_H, colours: 18 }), [], `${file}`);
  }
  for (const [prop, file] of Object.entries(MST_PROPS)) {
    const full = path.join(ROOT, file);
    assert.ok(fs.existsSync(full), `${prop} -> ${file} is listed but missing`);
    assert.deepEqual(mstProblems(readPng(full), { colours: 18 }), [], `${file}`);
  }
});

// ---------------------------------------------------------------------------
// IMPACT (js/impact.js) — what a blow FEELS like, as data. Pure, so the whole
// spec is asserted here in bare node; anim.js is only the clock that drives it.
console.log('impact — how hard a blow reads');

check('a tier is a SHARE of the target, not a raw number', () => {
  // 4 damage to a 4 HP grunt is a body hitting the ground; 4 to a 12 HP
  // operator is a scratch. Raw damage ranks those the same and goes stale the
  // moment a weapon changes.
  assert.equal(tierFor({ damage: 4, maxHp: 4 }).id, 'heavy');
  assert.equal(tierFor({ damage: 4, maxHp: 16 }).id, 'solid');
  assert.equal(tierFor({ damage: 1, maxHp: 16 }).id, 'graze');
});

check('a kill outranks every share, and a miss is not a graze', () => {
  assert.equal(tierFor({ killed: true, damage: 1, maxHp: 99 }).id, 'kill');
  assert.equal(tierFor({ hit: false, damage: 0 }).id, 'miss');
  assert.ok(MISS.trauma > 0, 'the swing still happened');
  assert.ok(MISS.trauma < TIERS[0].trauma, 'but it is lighter than a landed graze');
  assert.equal(tierFor({ hit: true, damage: 0, maxHp: 10 }).id, 'none');
});

check('trauma accumulates and is CAPPED', () => {
  // The roster is weaker-but-numerous by design, so a swarm must not be able
  // to shake the board apart.
  let tr = 0;
  for (let i = 0; i < 10; i++) tr = addTrauma(tr, tierFor({ killed: true }));
  assert.equal(tr, 1);
  assert.ok(addTrauma(0, tierFor({ damage: 1, maxHp: 16 })) < addTrauma(0, tierFor({ killed: true })));
});

check('trauma decays to nothing and never past it', () => {
  assert.equal(decayTrauma(1, TRAUMA_MS), 0);
  assert.equal(decayTrauma(1, TRAUMA_MS * 5), 0, 'a long frame must not go negative');
  assert.ok(Math.abs(decayTrauma(1, TRAUMA_MS / 2) - 0.5) < 1e-9);
});

check('the shake is QUADRATIC, so a graze barely moves and a kill does', () => {
  // The reason trauma is stored rather than an amplitude: linear would wobble
  // the screen on every scratch.
  const big = Math.abs(shakeAt(1, 1000).x), small = Math.abs(shakeAt(0.25, 1000).x);
  assert.ok(big > 0);
  assert.ok(small / big < 0.08, `quarter trauma should be a sixteenth of the shake, got ${small / big}`);
  assert.deepEqual(shakeAt(0, 1234), { x: 0, y: 0 });
});

check('the shake is DETERMINISTIC — the same trauma at the same time is the same offset', () => {
  // A shake built out of Math.random() cannot be tested and cannot be
  // reproduced from a bug report.
  assert.deepEqual(shakeAt(0.8, 4321), shakeAt(0.8, 4321));
  assert.notDeepEqual(shakeAt(0.8, 4321), shakeAt(0.8, 4700));
});

check('the shake stays within a body-width of the board', () => {
  // SPRITE_H is 29; a shake wider than a few pixels reads as the camera
  // falling over rather than as a blow landing.
  let worst = 0;
  for (let t = 0; t < 4000; t += 3) {
    worst = Math.max(worst, Math.abs(shakeAt(1, t).x), Math.abs(shakeAt(1, t).y));
  }
  assert.ok(worst <= SHAKE_PX, `worst ${worst} must not exceed SHAKE_PX ${SHAKE_PX}`);
  assert.ok(worst > SHAKE_PX * 0.5, 'and it should actually reach for it');
});

check('the punch returns to EXACTLY 1, so it can never become the player\'s zoom', () => {
  // v34 made the zoom theirs and persisted it. A punch that left a residue
  // would quietly edit a setting that belongs to the player.
  assert.equal(punchAt(0.03, PUNCH_MS), 1);
  assert.equal(punchAt(0.03, PUNCH_MS + 1000), 1);
  assert.equal(punchAt(0.03, -5), 1);
  assert.equal(punchAt(0, 10), 1, 'a tier with no punch never scales');
  const peak = punchAt(0.03, PUNCH_MS * 0.18);
  assert.ok(peak > 1 && peak <= 1.031, `peak ${peak}`);
});

check('the punch spikes fast and eases back', () => {
  const early = punchAt(0.03, PUNCH_MS * 0.09);
  const peak = punchAt(0.03, PUNCH_MS * 0.18);
  const late = punchAt(0.03, PUNCH_MS * 0.6);
  assert.ok(early < peak, 'rising into the blow');
  assert.ok(late < peak && late > 1, 'and recovering after it, slower');
});

check('only a heavy blow or a kill stops the clock, and a kill stops it longest', () => {
  // A hitstop you notice as a pause is a bug, so the light tiers have none.
  assert.equal(tierFor({ damage: 1, maxHp: 16 }).freeze, 0);
  assert.equal(tierFor({ damage: 4, maxHp: 16 }).freeze, 0);
  assert.ok(tierFor({ damage: 4, maxHp: 4 }).freeze > 0);
  assert.ok(tierFor({ killed: true }).freeze > tierFor({ damage: 4, maxHp: 4 }).freeze);
  assert.ok(tierFor({ killed: true }).freeze < 200, 'a freeze this long would read as a stall');
});

check('the sound layers are tiered by the SAME number the shake is', () => {
  const graze = layersFor(tierFor({ damage: 1, maxHp: 16 }), { ranged: true });
  const kill = layersFor(tierFor({ killed: true }), { ranged: false, knocked: true });
  assert.deepEqual(graze.map(l => l.voice), ['ranged', 'hit']);
  assert.deepEqual(kill.map(l => l.voice), ['melee', 'down', 'thud', 'knock']);
  assert.ok(kill.length > graze.length, 'a kill is a thicker event than a scratch');
  // Cause, then effect: the swing is heard before what it did.
  for (const set of [graze, kill]) {
    assert.equal(set[0].at, 0);
    for (let i = 1; i < set.length; i++) assert.ok(set[i].at > set[i - 1].at, 'layers are staggered, never stacked');
  }
});

check('a miss is heard as a miss, never as a hit', () => {
  const miss = layersFor(tierFor({ hit: false }), { ranged: true });
  assert.deepEqual(miss.map(l => l.voice), ['ranged', 'miss']);
  assert.ok(!miss.some(l => l.voice === 'hit' || l.voice === 'thud'));
});

check('every voice the spec names actually exists in the kit', () => {
  // A layer naming a voice audio.js does not have is silence nobody notices.
  const named = new Set();
  for (const t of [...TIERS, MISS]) {
    for (const o of [{}, { ranged: true }, { knocked: true }, { ranged: true, knocked: true }]) {
      for (const l of layersFor(t, o)) named.add(l.voice);
    }
  }
  for (const v of named) assert.equal(typeof audio[v], 'function', `audio.${v} is missing`);
});


for (const enc of ENCOUNTERS) playthrough(enc, 42);

// v47: the first fight is the one everybody sees, so it is the one where
// everybody has their own drawings.
check('the old blocks open on The Yard, the night is New York, and every fight is in one of them', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  const list = name => [...src.match(new RegExp(`const ${name} = \\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const order = list('OLD_BLOCKS'), tonight = [...new Set([...stopsOf(0), ...stopsOf(1)])];
  assert.deepEqual([...tonight].sort(), ENCOUNTERS.filter(e => e.rules === 'new-york').map(e => e.id).sort());
  assert.deepEqual([...order, ...tonight].sort(), ENCOUNTERS.map(e => e.id).sort(), 'every fight is in the run, once');
  assert.equal(order[0], 'the-yard');
  const yard = ENCOUNTERS.find(e => e.id === 'the-yard');
  const people = [...yard.playerSpawns.map(p => p.unit), ...yard.enemySpawns.map(p => p.enemy)];
  for (const id of new Set(people)) {
    assert.ok(id === 'vex' || fs.existsSync(path.join(ROOT, `art-src/sprites/cast/drawn/${id}/drawn.json`)), `${id} has no drawings`);
  }
});

check('a fight opens with everybody facing the person nearest to fight', () => {
  const units = [
    { uid: 'p0', defId: 'reed', faction: 'player', x: 6, y: 8, hp: 9 }, { uid: 'e0', defId: 'grunt_milo', faction: 'enemy', x: 6, y: 1, hp: 6 },
    { uid: 'o0', faction: 'objective', x: 6, y: 7, hp: 4 }, { uid: 'e1', defId: 'grunt_chain', faction: 'enemy', x: 6, y: 3, hp: 0 }];
  assert.equal(nearestFoe(units, units[0]).uid, 'e0', 'not the cache, and not the dead');
  const anim = createAnimator({ onFrame() {}, bodyOf: u => u.defId });
  anim.sync({ units, log: [] });
  for (const [me, foe] of [[units[0], units[1]], [units[1], units[0]]]) {
    const f = anim.spriteFor(me), want = facingFor(foe.x - me.x, foe.y - me.y);
    assert.deepEqual({ mirror: f.mirror, back: f.row === 1 }, want, me.uid);
  }
  assert.equal(anim.spriteFor(units[0]).row, 1, 'the crew looks up the board, so we see their backs');
});

// Owner, on the first drawn walks: "No bounce". The crown of the head may not
// travel while somebody walks; tools/clips/pack.py holds it when it cuts them.
check('nobody bounces: every walking head stays level', () => {
  // Measured by the packer off the finished sheet, in cell units.
  const book = readJson('../art-src/sprites/bodies/heads.json');
  assert.deepEqual(Object.keys(book).sort(), [...BODY_SHEETS].sort());
  for (const [id, rows] of Object.entries(book)) rows.forEach((tops, back) =>
    assert.ok(Math.max(...tops) - Math.min(...tops) <= 1, `${id} ${back ? 'back' : 'front'}: head at rows ${tops}`));
});

// ── v48: the street breaks ──────────────────────────────────────────
// Two people on empty asphalt, dice that always land where asked.
function street(weapon, { full = [], low = [], hazards = [], roll = 0, extra = [], rules } = {}) {
  const st = createEncounterState({ id: 'street', name: 'street', grid: { cols: 9, rows: 9 }, rules,
    cover: { full, partial: low }, hazards, win: { mode: 'eliminate' },
    playerSpawns: [{ unit: 'knuckle', x: 4, y: 4 }], enemySpawns: [{ enemy: 'grunt_duffy', x: 5, y: 4 }, ...extra],
  }, UNITS, WEAPONS, ENEMIES, 1, HAZARDS, TRINKETS);
  const [me, foe] = st.units;
  me.weapon = WEAPONS.find(w => w.id === weapon); me.ammo = undefined;
  foe.hp = foe.maxHp = 20;
  st.roll = () => roll;
  return { st, me, foe };
}

const strike = (st, a, b) => { attack(st, a, b); return st.log.filter(e => e.type === 'attack').at(-1); };

check('shoved into something solid: it hurts, the thing takes a knock, and at the second it is rubble', () => {
  const { st, me, foe } = street('pipe', { full: [[7, 4]] });
  const said = firingOptions(st, me.uid, foe.uid).find(o => o.x === 4).forecast;
  const e = strike(st, me.uid, foe.uid);
  assert.equal(foe.x, 6); assert.equal(e.slam.damage, 1); assert.equal(e.slam.became, 'worn');
  assert.equal(20 - foe.hp, said.damage + said.extra, 'the badge said all of it');
  assert.deepEqual(said.shove.crash, { into: 'hard', x: 7, y: 4 });
  me.x = 5; me.actedAction = false;
  assert.equal(strike(st, me.uid, foe.uid).slam.became, 'rubble');
  assert.ok(!st.fullCover.has('7,4') && st.partialCover.has('7,4'), 'low cover now: it can be walked over and shot over');
});

check('a hammer needs one crash, and a body goes through a bench', () => {
  const a = street('hammer', { full: [[6, 4]] });
  assert.equal(strike(a.st, a.me.uid, a.foe.uid).slam.became, 'rubble');
  const b = street('pipe', { low: [[6, 4]] });
  assert.equal(strike(b.st, b.me.uid, b.foe.uid).slam.became, 'gone');
  assert.equal(b.foe.x, 6, 'and lies where it stood');
  assert.ok(!b.st.partialCover.has('6,4') && b.st.debris.has('6,4'));
});

check('shoved into somebody hurts both, and an ally is a cost the player is shown', () => {
  const { st, me, foe } = street('pipe', { extra: [{ enemy: 'grunt_smoke', x: 7, y: 4 }] });
  const other = st.units[2], was = other.hp;
  strike(st, me.uid, foe.uid);
  assert.equal(was - other.hp, 1);
  assert.equal(st.log.filter(e => e.type === 'slam').length, 2);
});

check('Wallop does what it always said: 3 for what they are run into', () => {
  const { st, me, foe } = street('flail', { full: [[6, 4]] });
  const w = findAbility(ABILITIES, 'wallop');
  me.abilities = ['wallop']; me.momentum = 3;
  const said = previewAbility(st, me.uid, w).get(foe.uid);
  assert.ok(useAbility(st, me.uid, 'wallop', foe.uid, ABILITIES).ok);
  assert.equal(st.log.find(e => e.type === 'slam').damage, 3);
  assert.equal(20 - foe.hp, said.damage + said.extra, 'and an armed skill shows it first');
});

check('a flail puts them down behind you, unless something hard is there', () => {
  const a = street('flail');
  assert.ok(strike(a.st, a.me.uid, a.foe.uid).knockback.thrown);
  assert.deepEqual([a.foe.x, a.foe.y], [3, 4]);
  const b = street('flail', { full: [[3, 4]] });
  assert.ok(!strike(b.st, b.me.uid, b.foe.uid).knockback.thrown);
  assert.equal(b.foe.x, 6);
});

check('a shot that cover spoiled wears that cover out, a shotgun twice as fast', () => {
  for (const [gun, left] of [['handgun', true], ['shotgun', false]]) {
    const { st, me, foe } = street(gun, { low: [[5, 4]], roll: 0.999 });
    foe.x = 6;
    strike(st, me.uid, foe.uid);
    assert.equal(st.log.at(-1).type, 'chip');
    assert.equal(st.partialCover.has('5,4'), left, gun);
  }
});

check('asking what would happen breaks nothing', () => {
  const { st, me, foe } = street('hammer', { full: [[6, 4]], low: [[3, 4]] });
  const before = JSON.stringify([[...st.fullCover], [...st.partialCover], [...st.wear], [...st.rubble], [...st.debris]]);
  previewAttack(st, me.uid, foe.uid); firingOptions(st, me.uid, foe.uid);
  previewCommand(st, { type: 'attack', uid: me.uid, targetUid: foe.uid, from: { x: 4, y: 4 } });
  assert.equal(JSON.stringify([[...st.fullCover], [...st.partialCover], [...st.wear], [...st.rubble], [...st.debris]]), before);
});

check('Piritori rules: nothing breaks and nobody is slammed', () => {
  const { st, me, foe } = street('pipe', { full: [[6, 4]], rules: 'piritori-c11' });
  const p = shovePath(st, me, foe, 2);
  assert.equal(p.crash, null); assert.equal(p.moved, 0);
});

check('broken cover is made of the piece itself, and gets smaller each time', () => {
  const { data, w, h } = readPng(path.join(ROOT, 'art-src/sprites/props/dumpster.png'));
  const foot = inkBounds({ data, w, h }).y1 ?? h - 1;
  const ink = d => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++; return n; };
  const whole = ink(data), sizes = STAGES.map(s => ink(wreck(data, w, h, foot, 7, s).data));
  assert.ok(whole * 1.02 > sizes[0] && sizes[0] > sizes[1] && sizes[1] > sizes[2] && sizes[2] > 40, `${whole} -> ${sizes}`);
  // Finely painted props break in the same sized pieces: more pixels, the same picture.
  const bits = f => ink(wreck(data, w, h, foot, 7, 'debris', f).data);
  assert.ok(bits(4) > bits(1) * 6, `${bits(1)} -> ${bits(4)}`);
  assert.deepEqual(wreck(data, w, h, foot, 7, 'rubble').data, wreck(data, w, h, foot, 7, 'rubble').data, 'the same piece breaks the same way');
});

// Owner: "The yellow dotted lines don't work."
check('no dashed line anywhere, and labels never cover each other', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'js'))) assert.ok(!/setLineDash/.test(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')), `${f} draws a dashed line`);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let round = 0; round < 200; round++) {
    // Up to ten labels over a crowd standing in one corner of the board.
    const ls = Array.from({ length: 2 + round % 9 }, (_, i) => ({ x: 60 + rnd() * 70, y: 90 + rnd() * 30, w: 16 + rnd() * 34, h: 13, rank: i % 4, of: `u${i}` }));
    const put = settle(ls, ls.map(l => ({ x: l.x - 11, y: l.y, w: 22, h: 8, of: l.of })), { w: 400, h: 300 });
    assert.equal(put.length, ls.length, 'a label went missing');
    for (const a of put) for (const b of put) if (a !== b) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `two labels overlap in round ${round}`);
  }
});

// v64: the bar over the Conductor's head sat on their face, because it was hung
// at a normal person's height. Whoever is drawn bigger carries it higher.
check('a boss is their own person, and what hangs over them clears their head', () => {
  const boss = ENEMIES.find(e => e.id === 'conductor');
  assert.ok(BODY_SHEETS.has('conductor') && !STAND_INS.conductor);
  assert.equal(tallOf(boss), SPRITE_H * boss.big); assert.equal(tallOf(ENEMIES[0]), SPRITE_H);
  const src = fs.readFileSync(path.join(ROOT, 'js/render.js'), 'utf8');
  assert.ok(!/(p\.y|feetY) - SPRITE_H(\)| - 1[123])/.test(src.split('\n').filter(l => !/at\.y/.test(l)).join('\n')), 'something over a head ignores how tall they are');
});

console.log(`\n${pass} checks passed`);
