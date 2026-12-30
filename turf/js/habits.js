// WHAT YOUR CREW LEARNED FROM YOU (v51, CONCEPT.md step one). No DOM, no clock,
// no dice: `decide` names ONE command for ONE person, off the same previews the
// board draws, and whoever called it shows that command before giving it.
//
// A habit is a sentence: when this, do that. Nobody is ever handed one. It is
// recognised in something the player did by hand (`spot`), offered after the
// fight (`offerFrom`), and written in that person's notebook, three at most, in
// order: the first one that applies is what they do. With an empty notebook
// they walk at the nearest rival and swing, which is what balance.mjs's bot does.
import {
  getUnit, firingOptions, endings, movableTiles, previewAbility, previewCommand, incomingThreats,
} from './combat.js?v=26';
import { abilitiesFor, abilityTargets, canAfford, findAbility } from './abilities.js?v=7';
import { needsReload } from './ammo.js?v=3';
import { manhattan, key } from './grid.js?v=9';

export const MAX_HABITS = 3;
// `rare` is how much one sighting is worth when picking which to offer.
export const HABITS = [
  { id: 'pass', rare: 4, text: 'When somebody can send them on, knock them that way.', saw: 'knock somebody to a friend who sent them on', why: 'sending them over' },
  { id: 'shove', rare: 3, text: 'When a shove would hurt, shove them into it.', saw: 'shove somebody into something that hurt', why: 'shoving them into it' },
  { id: 'guard', rare: 3, text: 'When a friend is about to go down, stop whoever would do it.', saw: 'go for whoever was about to put a friend down', why: 'saving a friend' },
  { id: 'hurt', rare: 2.5, text: 'When about to go down, get out of it.', saw: 'pull somebody out before they went down', why: 'getting out alive' },
  { id: 'wait', rare: 2, text: 'When nobody is in reach, let them come to you.', saw: 'hang back and let them come', why: 'letting them come' },
  { id: 'run', rare: 1.5, text: 'When there is room, take a run at it first.', saw: 'take a run before the blow', why: 'taking a run at it' },
  { id: 'finish', rare: 1, text: 'When a blow would put somebody down, land it.', saw: 'finish somebody off', why: 'finishing them' },
];
export const habit = id => HABITS.find(h => h.id === id) || null;

// One word to the whole crew, for one round. It sits on top of the notebook.
export const CALLS = [
  { id: 'push', name: 'Push', text: 'Everybody forward. Nobody hangs back.' },
  { id: 'hold', name: 'Hold', text: 'Nobody moves. Hit what comes.' },
  { id: 'out', name: 'Get out', text: 'Everybody to where they are safest.' },
  { id: 'that', name: 'That one', text: 'Everybody on the same rival.' },
];

const foesOf = (s, u) => s.units.filter(f => f.hp > 0 && f.faction !== u.faction);
const harm = f => ((f.shots || 1) * f.damage + (f.extra || 0)) * f.chance;
const onFire = (s, x, y) => !!(s.hazards && s.hazards.has(key(x, y)));
const least = (list, score) => {
  let best = null, at = Infinity;
  for (const o of list) { const v = score(o); if (v < at) { at = v; best = o; } }
  return best;
};
// The engine wants the ability itself; a command carries its id.
export const forEngine = (state, cmd, defs) => {
  if (cmd.type !== 'ability') return cmd;
  const ability = findAbility(defs, cmd.id), u = getUnit(state, cmd.uid);
  const t = abilityTargets(state, u, ability).find(q => (q.all ? q.all.includes(cmd.target) : q.uid === cmd.target));
  return { type: 'ability', uid: cmd.uid, ability, targets: t && t.all ? t.all : [cmd.target], shots: ability.shape === 'single' ? ability.shots || 1 : undefined };
};

/** Every blow this person could land now: the strike from each tile, and the skills they can pay for. */
function blows(state, u, defs, still) {
  const out = [];
  if (u.actedAction) return out;
  for (const foe of foesOf(state, u)) for (const o of firingOptions(state, u.uid, foe.uid)) {
    if (still && (o.x !== u.x || o.y !== u.y)) continue;
    // Walking over a dropped weapon changes what is in their hand.
    if ((o.x !== u.x || o.y !== u.y) && state.drops.some(d => d.x === o.x && d.y === o.y)) continue;
    if (onFire(state, o.x, o.y) && (o.x !== u.x || o.y !== u.y)) continue;
    // Every way a friend could send them on from here (New York only).
    if (state.rules && state.rules.pass) for (const w of endings(state, u.uid, foe.uid, o, 3)) if (w.forecast.passes) out.push({ foe, f: w.forecast, score: o.score, cmd: { type: 'attack', uid: u.uid, targetUid: foe.uid, from: { x: o.x, y: o.y }, pass: w.dirs } });
    out.push({ foe, f: o.forecast, score: o.score, cmd: { type: 'attack', uid: u.uid, targetUid: foe.uid, from: { x: o.x, y: o.y } } });
  }
  for (const a of abilitiesFor(u, defs)) {
    if (!canAfford(u, a)) continue;
    for (const [uid, f] of previewAbility(state, u.uid, a)) {
      out.push({ foe: getUnit(state, uid), f, skill: a.id, score: 0, cmd: { type: 'ability', uid: u.uid, id: a.id, target: uid } });
    }
  }
  return out;
}
const hardest = list => least(list, b => -(harm(b.f) * 10 + b.score));

const threatTo = (threats, uid) => (threats.get(uid) || { total: 0 }).total;
/** The tile where the fewest blows can land on them, by the rivals' own answer to it. */
function safest(state, u, toward) {
  const tiles = [{ x: u.x, y: u.y }, ...movableTiles(state, u).values()].filter(t => !onFire(state, t.x, t.y));
  let best = null;
  for (const t of tiles) {
    const stay = t.x === u.x && t.y === u.y;
    const threats = stay ? incomingThreats(state) : previewCommand(state, { type: 'move', uid: u.uid, x: t.x, y: t.y }).branches[0].threats;
    let all = 0; for (const e of threats.values()) all += e.total;
    // Their own skin first, then the crew's, then not running further than needed.
    const near = Math.min(...foesOf(state, u).map(f => manhattan(t, f)));
    const v = threatTo(threats, u.uid) * 100 + all * 10 + (toward ? near : -near) * 0.5 + manhattan(t, u) * 0.01;
    if (!best || v < best.v) best = { ...t, v, stay, threat: threatTo(threats, u.uid) };
  }
  return best;
}
const step = (u, t) => (t && !t.stay && !(t.x === u.x && t.y === u.y) ? { type: 'move', uid: u.uid, x: t.x, y: t.y } : { type: 'done', uid: u.uid });

const lethalFriends = (state, u) => [...incomingThreats(state)].filter(([uid, t]) => t.lethal && uid !== u.uid);
const RULES = {
  pass: (s, u, list) => { const b = hardest(list.filter(q => q.f.passes > 0)); return b && b.cmd; },
  shove: (s, u, list) => { const b = hardest(list.filter(q => q.f.extra > 0)); return b && b.cmd; },
  finish: (s, u, list) => { const b = least(list.filter(q => q.f.lethal), q => -q.f.chance * 10 - q.score); return b && b.cmd; },
  run: (s, u, list) => { const b = least(list.filter(q => q.f.bonus > 0 && !q.skill), q => manhattan(u, q.foe) - q.score * 0.1 - (q.f.lethal ? 5 : 0)); return b && b.cmd; },
  guard: (s, u, list, defs) => {
    const at = lethalFriends(s, u); if (!at.length) return null;
    const by = new Set(at.flatMap(([, t]) => t.sources.map(q => q.uid)));
    // Only a blow that really changes it: the rivals are asked again afterwards.
    const saves = list.filter(q => by.has(q.foe.uid)).sort((a, b) => harm(b.f) - harm(a.f)).slice(0, 8)
      .filter(q => { const t = previewCommand(s, forEngine(s, q.cmd, defs)).branches[0].threats; return at.some(([uid]) => !t.get(uid)?.lethal); });
    const b = hardest(saves); return b && b.cmd;
  },
  hurt: (s, u, list, defs) => {
    if (!incomingThreats(s).get(u.uid)?.lethal) return null;
    // Hitting first is getting out of it too, when it leaves nobody to do it.
    const best = list.map(q => ({ q, left: threatTo(previewCommand(s, forEngine(s, q.cmd, defs)).branches[0].threats, u.uid) }))
      .filter(o => o.left < u.hp).sort((a, b) => a.left - b.left || harm(b.q.f) - harm(a.q.f))[0];
    if (best) return best.q.cmd;
    if (u.actedMove) return null;
    const t = safest(s, u); return t && !t.stay && t.threat < u.hp ? step(u, t) : null;
  },
  wait: (s, u, list) => {
    if (list.length || u.actedMove || u.actedAction || needsReload(u)) return null;
    const t = safest(s, u, true); return t && t.threat === 0 ? step(u, t) : null;
  },
};

/**
 * What `u` does next: { cmd, by, why }. Always answers; `done` when there is
 * nothing left. Call it again after the command to get their second half.
 */
export function decide(state, u, { habits = [], call = null, target = null, defs = [] } = {}) {
  const done = why => ({ cmd: { type: 'done', uid: u.uid }, by: null, why });
  const still = call === 'hold' || u.actedMove, foes = foesOf(state, u);
  if (!foes.length) return done('nobody left');
  let list = blows(state, u, defs, still);
  const mark = call === 'that' && target ? foes.find(f => f.uid === target) : null;
  if (mark && list.some(b => b.foe === mark)) list = list.filter(b => b.foe === mark);

  if (call === 'out' && !u.actedMove) return { cmd: step(u, safest(state, u)), by: 'out', why: 'getting out' };
  const skip = call === 'push' ? ['wait', 'hurt'] : call === 'hold' ? ['wait', 'hurt'] : mark ? ['wait'] : [];
  for (const id of habits) {
    if (skip.includes(id) || !RULES[id]) continue;
    const cmd = RULES[id](state, u, list, defs);
    if (cmd) return { cmd, by: id, why: habit(id).why };
  }
  if (!u.actedAction) {
    if (mark && list.length && list[0].foe === mark) return { cmd: hardest(list).cmd, by: 'that', why: `on ${mark.name}, as you said` };
    // Nothing they were taught applies: the nearest one they can reach.
    const plain = list.filter(b => !b.skill), near = least(plain, b => manhattan(u, b.foe) * 1000 + manhattan(u, b.cmd.from) * 10);
    if (near) return { cmd: near.cmd, by: null, why: call === 'push' ? 'pushing' : 'going for the nearest' };
    if (needsReload(u)) return { cmd: { type: 'reload', uid: u.uid }, by: null, why: 'empty' };
    if (!still) {
      const foe = mark || least(foes, f => manhattan(u, f));
      const t = least([...movableTiles(state, u).values()].filter(q => !onFire(state, q.x, q.y)), q => manhattan(q, foe) * 10 + manhattan(q, u) * 0.01);
      if (t && manhattan(t, foe) < manhattan(u, foe)) return { cmd: step(u, t), by: mark ? 'that' : null, why: mark ? `after ${mark.name}` : call === 'push' ? 'pushing' : 'closing in' };
    }
  }
  return done(call === 'hold' ? 'holding' : 'done');
}

/**
 * Which habits a command given by hand shows. Read BEFORE it is given, off the
 * same preview the player was looking at; `cmd` is in this file's shape.
 */
export function spot(state, cmd, defs) {
  const u = getUnit(state, cmd.uid), out = []; if (!u) return out;
  if (cmd.type === 'attack' || cmd.type === 'ability') {
    const foe = getUnit(state, cmd.targetUid || cmd.target); if (!foe || foe.faction === u.faction) return out;
    const after = previewCommand(state, forEngine(state, cmd, defs)).branches[0];
    const blow = after.effects.find(e => e.type === 'attack' && e.attackerUid === u.uid && e.targetUid === foe.uid);
    if (!blow) return out;
    if (blow.forecast.passes) out.push('pass'); else if (blow.forecast.extra > 0) out.push('shove');
    if (blow.forecast.lethal) out.push('finish');
    if (blow.forecast.bonus > 0) out.push('run');
    if (incomingThreats(state).get(u.uid)?.lethal && !after.threats.get(u.uid)?.lethal) out.push('hurt');
    if (lethalFriends(state, u).some(([uid, t]) => t.sources.some(q => q.uid === foe.uid) && !after.threats.get(uid)?.lethal)) out.push('guard');
  } else if (cmd.type === 'move' || cmd.type === 'done') {
    const before = incomingThreats(state).get(u.uid), left = t => (t ? t.total : 0) < u.hp;
    const after = cmd.type === 'done' ? before : previewCommand(state, { type: 'move', uid: u.uid, x: cmd.x, y: cmd.y }).branches[0].threats.get(u.uid);
    if (cmd.type === 'move' && before && before.lethal && left(after)) out.push('hurt');
    if (!after && !u.actedAction && !(cmd.type === 'done' && u.actedMove) && !foesOf(state, u).some(f => firingOptions(state, u.uid, f.uid).length)) out.push('wait');
  }
  return out;
}

/** The one thing worth offering after a fight. `seen`: { defId: { habitId: times } }. */
export function offerFrom(seen, notebook) {
  let best = null;
  for (const who of Object.keys(seen)) for (const h of HABITS) {
    const n = seen[who][h.id] || 0;
    if (!n || (notebook[who] || []).includes(h.id)) continue;
    const worth = h.rare * Math.min(n, 3) - (notebook[who] || []).length;
    if (!best || worth > best.worth) best = { who, id: h.id, times: n, worth };
  }
  return best;
}

/** Newest first: what was just taught is what was just meant. A full page loses its last line. */
export function teach(notebook, who, id) {
  if (!habit(id)) return notebook;
  return { ...notebook, [who]: [id, ...(notebook[who] || []).filter(h => h !== id)].slice(0, MAX_HABITS) };
}
export const forget = (notebook, who, id) => ({ ...notebook, [who]: (notebook[who] || []).filter(h => h !== id) });
/** A notebook read back off a disk, with anything it should not hold dropped. */
export function readNotebook(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const who of Object.keys(raw)) {
    if (Array.isArray(raw[who])) out[who] = [...new Set(raw[who])].filter(habit).slice(0, MAX_HABITS);
  }
  return out;
}

// THE SAME BLOCK, ANOTHER NIGHT. A crew that sat still can win the first fight,
// so what teaching is worth shows on the nights after it: whoever wants the
// Yard back brings more people each time. Two more a night, told a round ahead
// like every arrival, all of them drawn.
const MORE = ['grunt_track', 'grunt_beard', 'grunt_tanner', 'grunt_runt', 'grunt_sable', 'grunt_ragged', 'grunt_curt', 'grunt_barfly', 'grunt_alfie', 'grunt_hollow'];
export const LAST_NIGHT = 1 + MORE.length / 2;
export function nightOf(encounter, night) {
  const n = Math.max(0, Math.min(MORE.length, (night - 1) * 2)); if (!n) return encounter;
  const out = structuredClone(encounter), at = [3, 9, 6, 1, 11];
  out.reinforcements = [...(out.reinforcements || []), ...MORE.slice(0, n).map((enemy, i) => ({ round: 2 + (i >> 1), enemy, x: at[i % at.length], y: 0 }))];
  return out;
}
