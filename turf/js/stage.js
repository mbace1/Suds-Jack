// STAGING: when things happen on screen (v46). Pure: no DOM, no clock.
//
// combat.js resolves a whole order in one call: the step, the swing, the
// shove, the death. Drawn as they arrive in the log, all of it lands on the
// same frame, so the number and the bang came before the arm had moved. This
// gives each log entry a time instead: a step takes as long as its path, a
// swing gathers before it lands, and everything the blow DOES waits for the
// contact.

import { climbs } from './grid.js?v=9';
import { crossesEdge } from './rules.js?v=3';

/** Per tile walked. Slow enough to see legs, quick enough not to wait for. */
export const STEP_MS = 115;
export const STEP_MIN_MS = 190;
/** A body thrown by a blow is quick, and stops short. */
export const SHOVE_MS = 210;
/** After contact, before that fighter can start something else. */
export const SETTLE = { attacker: 170, target: 210, fallen: 420 };

/**
 * The tiles a step crossed, both ends included. combat.js logs only where it
 * ended, and drawing a straight line there slides the figure through a wall.
 * Shortest first; falls back to the straight line when nothing connects.
 */
export function walkPath(state, uid, from, to) {
  const k = (x, y) => `${x},${y}`, goal = k(to.x, to.y);
  const cols = state.grid?.cols ?? Infinity, rows = state.grid?.rows ?? Infinity;
  const taken = new Set((state.units || []).filter(u => u.hp > 0 && u.uid !== uid).map(u => k(u.x, u.y)));
  const came = new Map([[k(from.x, from.y), null]]);
  let frontier = [from];
  while (frontier.length && !came.has(goal)) {
    const next = [];
    for (const p of frontier) {
      // Toward the goal first, so of two equal paths the plainer one is drawn.
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort((a, b) =>
        (Math.abs(to.x - p.x - a[0]) + Math.abs(to.y - p.y - a[1])) - (Math.abs(to.x - p.x - b[0]) + Math.abs(to.y - p.y - b[1])));
      for (const [dx, dy] of dirs) {
        const x = p.x + dx, y = p.y + dy, id = k(x, y);
        if (x < 0 || y < 0 || x >= cols || y >= rows || came.has(id)) continue;
        if (state.fullCover?.has(id) || (taken.has(id) && id !== goal)) continue;
        // The same three refusals as moveRange: thin air, a height without a ladder, a low wall.
        if (state.floor && (state.hazards?.get(id)?.drop || !climbs(state, p, { x, y }))) continue;
        if (state.partialEdges && crossesEdge(state.partialEdges, p, { x, y })) continue;
        came.set(id, p); next.push({ x, y });
      }
    }
    if (came.size > 600) break;
    frontier = next;
  }
  if (!came.has(goal)) return [{ ...from }, { ...to }];
  const out = [{ x: to.x, y: to.y }];
  for (let p = came.get(goal); p; p = came.get(k(p.x, p.y))) out.unshift({ x: p.x, y: p.y });
  return out;
}

export const pathTiles = path => path.slice(1).reduce((n, p, i) => n + Math.abs(p.x - path[i].x) + Math.abs(p.y - path[i].y), 0);
export const walkMs = path => Math.max(STEP_MIN_MS, pathTiles(path) * STEP_MS);

/** Where along a path you are, 0..1, at an even pace. */
export function alongPath(path, k) {
  const total = pathTiles(path);
  if (k >= 1 || !total) return { ...path[path.length - 1] };
  let left = Math.max(0, k) * total;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], d = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    if (left <= d) return { x: a.x + (b.x - a.x) * left / d, y: a.y + (b.y - a.y) * left / d };
    left -= d;
  }
  return { ...path[path.length - 1] };
}

/** The turns in a walk: when each straight run starts, and which way it goes. */
export function legsOf(path) {
  const total = pathTiles(path) || 1, legs = [];
  let done = 0;
  for (let i = 1; i < path.length; i++) {
    const dx = Math.sign(path[i].x - path[i - 1].x), dy = Math.sign(path[i].y - path[i - 1].y), last = legs[legs.length - 1];
    if (!last || last.dx !== dx || last.dy !== dy) legs.push({ at: done / total, dx, dy });
    done += Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y);
  }
  return legs;
}
