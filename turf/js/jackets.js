// JACKETS (v67). One each, off the rail in the house, for one night. A jacket is
// a class anybody can wear: it brings one skill with it, and while it is on, what
// they learn comes from its two lines and nowhere else. Every one is good for something and costs something.
// What they learned stays with them; the jacket's own skill goes back on the rail.
//
// `first` is the order its skill is picked in: the first they do not already know.
// Pure: no DOM, no clock, no storage.
const J = (id, name, ink, lines, first, gun, blurb, effect) => ({ id, name, ink, lines, first, gun, blurb, effect });
export const JACKETS = [
  J('butcher', "Butcher's coat", '#e9e2d4', ['slasher', 'bruiser'], ['cleave', 'shove', 'takedown', 'wallop'], false, 'One more damage. Never hits back', { damage: 1, counter: -0.3 }),
  J('track', 'Track jacket', '#3fa7ff', ['shiv', 'slasher'], ['openings', 'backstab', 'takedown', 'cleave'], false, 'One tile further. Two less health', { move: 1, maxHp: -2 }),
  J('doorman', "Doorman's coat", '#d64a4a', ['bruiser', 'anchor'], ['shove', 'planted', 'barricade', 'wallop'], false, 'Five more health. One tile less', { maxHp: 5, move: -1 }),
  J('bomber', 'Bomber jacket', '#7fa65a', ['marksman', 'enforcer'], ['steady', 'snapshot', 'overwatch', 'cripple'], true, '10% truer. Never dodges', { hitChance: 0.1, dodge: -0.08 }),
  J('denim', 'Patched denim', '#6f8fd8', ['shiv', 'anchor'], ['planted', 'openings', 'barricade', 'backstab'], false, 'Hits back 25% more often. One less health', { counter: 0.25, maxHp: -1 }),
  J('raincoat', 'Yellow raincoat', '#ffcf3f', ['enforcer', 'bruiser'], ['cripple', 'shove', 'overwatch', 'wallop'], true, '15% harder to hit. Two less health', { dodge: 0.15, maxHp: -2 }),
];
export const FIRST_RAIL = 3;
export const jacket = id => JACKETS.find(j => j.id === id) || null;
/** What is on the rail: three to start with, and one more for every night behind the house. */
export const rail = nights => JACKETS.slice(0, FIRST_RAIL + Math.max(0, nights | 0));
/** The skill it brings somebody who knows `kit` and has `suits(skillId)` hands: null if there is none they could use. */
export const brings = (j, kit, suits) => j.first.find(s => !kit.includes(s) && suits(s)) || null;
/** What was on disk, made sense of: only people going out, one jacket each, only from the rail. */
export function readWorn(raw, crew, nights) {
  const on = rail(nights).map(j => j.id), out = {};
  for (const id of crew) { const j = raw && typeof raw === 'object' ? raw[id] : null; if (on.includes(j) && !Object.values(out).includes(j)) out[id] = j; }
  return out;
}
/** The next one for this person: round the rail past whatever somebody else has on, and then none. */
export function nextFor(worn, id, nights) {
  const taken = Object.entries(worn).filter(([w]) => w !== id).map(([, j]) => j), list = [null, ...rail(nights).map(j => j.id).filter(j => !taken.includes(j))];
  const to = list[(list.indexOf(worn[id] || null) + 1) % list.length], out = { ...worn }; if (to) out[id] = to; else delete out[id]; return out;
}
/** Put on, at the top of a fight. Before the effects, which people.js's extrasOf hands over with the rest. */
export function wear(unit, j, suits) {
  if (!j) return; const skill = brings(j, unit.abilities || [], suits);
  unit.jacket = j.id; unit.drawsFrom = j.lines; unit.lent = skill; if (skill) unit.abilities = [...(unit.abilities || []), skill];
}
/** What is really theirs, without what the jacket lends them. */
export const ownSkills = unit => (unit.abilities || []).filter(a => a !== unit.lent);
