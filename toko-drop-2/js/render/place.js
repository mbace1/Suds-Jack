// place.js — WHERE a gel is torn changes how its jelly behaves (v191: owner, 22 Dec 2026, "look into the enemies and the
// arenas. How can we tie all these features and feels in?"). The hero and every living gel feel their world's rule
// (sim/rules.js); what was cut out of them did not: pieces lay still in a river and stood soft on the ice. Now a piece
// drifts in the current, skids and shatters on the ice, sinks slowly in the deep and runs on the boiler's hot plates.
//
// One small table (TUNING.death.place) read by the two kinds of torn jelly: tear-sim.js (small gels' pieces) and flesh.js
// (the big ones'). A LOOK ONLY: it reads the world and never writes it.
//
// Pure JS: no three.js, no DOM, no clock.
import { TUNING } from '../tuning.js?v=198';

const ONE = { soft: 1, gravity: 1, drag: 0, friction: 1, life: 1, melt: 1, thread: 1, shatter: 1, chunk: 1, puddle: 1, pop: 1 };
// what holds now: the numbers above, and where the floor carries what lies on it: `cx, cz` m/s, and `out` m/s away from the middle
export const PLACE = { name: null, ...ONE, cx: 0, cz: 0, out: 0 };

// which place a world is, for its jelly: the place its rule comes from if it has one (a campaign room on the neon grid
// still plays by the ice's or the river's rule), or else the world it looks like
export function placeOf(w, look = null) {
  const P = TUNING.death.place; if (!P.on || !w) return null;
  const by = P.rule[w.rule?.kind]; if (by) return by;
  return look ?? (w.room ? null : TUNING.worlds.modes.includes(w.mode) ? TUNING.worlds.list[(w.world || 1) - 1]?.id ?? null : null);
}

export function setPlace(w, look = null) {
  const P = TUNING.death.place, name = placeOf(w, look), R = w?.rule;
  Object.assign(PLACE, ONE, P.on ? P.of[name] : null); PLACE.name = P.of[name] ? name : null; PLACE.cx = PLACE.cz = PLACE.out = 0;
  if (!P.on || !R) return PLACE;
  if (R.kind === 'current') { const v = TUNING.campaign.rules.current.speed * P.carry.current; PLACE.cx = Math.cos(R.angle) * v; PLACE.cz = Math.sin(R.angle) * v; }
  if (R.kind === 'updraft' && R.pushT > 0) { const U = TUNING.campaign.rules.updraft; PLACE.out = U.push * (R.pushT / U.dur) * P.carry.updraft; }
  return PLACE;
}

// how a thing lying at (x, z) is carried → [vx, vz], m/s
export function carried(x, z, o = [0, 0]) {
  o[0] = PLACE.cx; o[1] = PLACE.cz;
  if (PLACE.out) { const d = Math.hypot(x, z) || 1; o[0] += (x / d) * PLACE.out; o[1] += (z / d) * PLACE.out; }
  return o;
}
