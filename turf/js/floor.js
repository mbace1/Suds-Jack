// FLOORS (v52): a board that is not flat, and does something when the round turns.
//
// An encounter's `floor`:
//   levels   [[x0,y0,x1,y1,z], ...]  how high those tiles stand, in tiles; later wins
//   gaps     [[x0,y0,x1,y1], ...]    nothing there: nobody walks in, whoever is sent in is gone
//   edges    'nesw' letters          the sides of the board that are open air
//   ladders  [[x,y, x,y], ...]       the only way between floors a wall apart
//   over     what going over is called
//   water    { tiles:[rects], dx, dy, by }   carries whoever is in it, every round
//   bridge   { first, every, above, dx, by, damage }  a low bridge, on a timetable:
//            whoever stands higher than `above`, or on `tiles` if it names them
//            (the beam that swings through on a crane), and then `name` is what it is called.
//            `run` [from, to, row, height, down by] is how its picture crosses the board.
// Pure. combat.js applies what this works out; the board draws the same answer.
import { key, inBounds, unitAt } from './grid.js?v=9';

const rects = (list, fn) => { for (const [x0, y0, x1, y1, z] of list || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y, z); };

export function buildFloor(encounter, hazards, defs) {
  const f = encounter.floor; if (!f) return null;
  const { cols, rows } = encounter.grid, edge = defs.find(h => h.id === 'edge'), z = new Map();
  const drop = edge && { ...edge, name: f.over || edge.name };
  rects(f.levels, (x, y, h) => z.set(key(x, y), h));
  if (drop) {
    rects(f.gaps, (x, y) => hazards.set(key(x, y), drop));
    // The ring of air round the board, one tile out, where the board is open.
    const E = f.edges || '';
    for (let x = 0; x < cols; x++) { if (E.includes('n')) hazards.set(key(x, -1), drop); if (E.includes('s')) hazards.set(key(x, rows), drop); }
    for (let y = 0; y < rows; y++) { if (E.includes('w')) hazards.set(key(-1, y), drop); if (E.includes('e')) hazards.set(key(cols, y), drop); }
  }
  const ladders = new Set();
  for (const [a, b, c, d] of f.ladders || []) { ladders.add(`${key(a, b)}|${key(c, d)}`); ladders.add(`${key(c, d)}|${key(a, b)}`); }
  let water = null;
  if (f.water) { const tiles = new Set(); rects(f.water.tiles, (x, y) => tiles.add(key(x, y))); water = { ...f.water, tiles, under: new Set((f.water.under || []).map(([x, y]) => key(x, y))) }; }
  let bridge = f.bridge || null;
  if (bridge && bridge.tiles) { const on = new Set(); rects(bridge.tiles, (x, y) => on.add(key(x, y))); bridge = { ...bridge, on }; }
  if (bridge) bridge = { run: [24, -8, 1, 1.7], ...bridge };
  return { z, ladders, water, bridge, ...(f.brake ? { brake: f.brake } : {}) };
}

/** Rounds until the low bridge: 0 is the end of this one. Null when there is none. */
export function bridgeDue(state, round = state.round) {
  return dueIn(state.floor && state.floor.bridge, round);
}
/** The same for the brake (v61), which only his hand can pull. */
export const brakeDue = (state, round = state.round) => { const b = state.floor && state.floor.brake; return b && state.units.some(u => u.defId === b.who && u.hp > 0) ? dueIn(b, round) : null; };
function dueIn(b, round) {
  if (!b) return null;
  return round <= b.first ? b.first - round : (b.every - (round - b.first) % b.every) % b.every;
}
export const upTop = (state, x, y) => { const b = state.floor && state.floor.bridge; return !!b && (b.on ? b.on.has(key(x, y)) : (state.floor.z.get(key(x, y)) || 0) > b.above); };
/** Every tile it takes, for the board to mark. */
export const sweptTiles = state => { const b = state.floor && state.floor.bridge; return !b ? [] : b.on ? [...b.on] : [...state.floor.z].filter(([, z]) => z > b.above).map(([k]) => k); };

// Along (dx,dy) for `by` tiles from here, stopping short of anything solid.
// Bridges over the water are passed under and never stopped on.
function along(state, u, { dx = 0, dy = 0, by }, wet, at) {
  let x = u.x, y = u.y, sx = x, sy = y;
  const taken = (a, b) => at.has(key(a, b)) || state.fullCover.has(key(a, b));
  for (let i = 0; i < by; i++) {
    x += dx; y += dy;
    const k = key(x, y), over = state.hazards.get(k)?.drop;
    if (over) return { x, y };
    if (!inBounds(state.grid, x, y)) break;
    if (wet && state.floor.water.under.has(k)) { i--; continue; }
    if (taken(x, y)) break;
    if (!wet && Math.abs((state.floor.z.get(k) || 0) - (state.floor.z.get(key(sx, sy)) || 0)) > 1.2) { sx = x; sy = y; break; }
    sx = x; sy = y;
  }
  return { x: sx, y: sy };
}

/** Everybody the place moves when this round ends: [{uid,why,name,from,x,y,damage}].
 *  Whoever is furthest along goes first, so nobody is stopped by somebody leaving. */
export function roundEnds(state) {
  const F = state.floor, out = [], at = new Set(state.units.filter(u => u.hp > 0).map(u => key(u.x, u.y)));
  const take = (list, how, extra, wet) => {
    list.sort((a, b) => (b.x - a.x) * (how.dx || 0) + (b.y - a.y) * (how.dy || 0) || (a.uid < b.uid ? -1 : 1));
    for (const u of list) {
      at.delete(key(u.x, u.y)); const to = along(state, u, how, wet, at); if (!state.hazards.get(key(to.x, to.y))?.drop) at.add(key(to.x, to.y));
      if (to.x === u.x && to.y === u.y && !extra.damage) continue;
      out.push({ uid: u.uid, ...extra, from: { x: u.x, y: u.y }, ...to });
    }
  };
  const standing = state.units.filter(u => u.hp > 0 && u.faction !== 'objective' && !u.rooted);
  if (F.water) take(standing.filter(u => F.water.tiles.has(key(u.x, u.y))), F.water, { why: 'water', name: 'The water', damage: 0 }, true);
  if (F.bridge && bridgeDue(state) === 0) take(standing.filter(u => upTop(state, u.x, u.y)), F.bridge, { why: 'bridge', name: F.bridge.name || 'The low bridge', damage: F.bridge.damage }, false);
  if (F.brake && brakeDue(state) === 0) take(standing.filter(u => u.defId !== F.brake.who), F.brake, { why: 'brake', name: 'The brake', damage: F.brake.damage || 0 }, false);
  return out;
}

/** What ending a turn on this tile costs a rival, in health. */
export function floorCost(state, unit, x, y) {
  const F = state.floor, k = key(x, y);
  const ends = how => { const t = along(state, { x, y }, how, how === F.water, new Set()); return state.hazards.get(key(t.x, t.y))?.drop ? unit.hp : 0; };
  if (F.water && F.water.tiles.has(k)) return Math.max(1.5, ends(F.water));
  if (F.bridge && bridgeDue(state) === 0 && upTop(state, x, y)) return Math.max(F.bridge.damage, ends(F.bridge));
  return 0;
}
