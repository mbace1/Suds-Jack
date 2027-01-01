// THE HOUSE (v65). The night is one trip out; this is who they come home to.
// Somebody who goes down comes home with a scar, and only a night in heals one.
// Going down twice in one night is the end of them. What a night taught them, they keep.
// Three nights is enough for anybody: then they stay in. And if there are fewer
// than three to send, a stranger knocks. Two who stay in can bring somebody up.
//
// Pure: no DOM, no clock, no storage. main.js keeps the JSON; every draw is a
// `pick` handed in, so a house can be played ten nights deep in bare node.
import { PEOPLE, START, TRAITS, SCARS, person } from './people.js?v=3';

export const NIGHTS_IN_THEM = 3;
export const CAN_RAISE = 2; // how many anybody brings up, ever
const GIFTS = [...new Set(PEOPLE.map(p => p.gift))], PROBLEMS = [...new Set(PEOPLE.map(p => p.problem))];
// Where a night goes (v67): the second stop is high up one night and deep down the next.
export const SECOND_STOPS = ['high-steel', 'sewer'];
export const stopsOf = nights => ['rooftops', SECOND_STOPS[nights % SECOND_STOPS.length], 'last-train', 'end-of-the-line'];
// Street names: nobody's in particular.
export const NAMES = ['Dime', 'Stoop', 'Juke', 'Socket', 'Pepper', 'Ferry', 'Latch', 'Quarter', 'Echo', 'Tin', 'Sparrow', 'Cricket', 'Lucky', 'Biscuit', 'Static', 'Nickel', 'Marble', 'Hydrant', 'Patch', 'Velcro', 'Domino', 'Radio', 'Payphone', 'Mustard', 'Token', 'Pigeon', 'Cable', 'Hopscotch', 'Rust', 'Half', 'Sunday', 'Button', 'Cinder', 'Gravy', 'Lefty', 'Motor', 'Penny', 'Wick', 'Shoes', 'Ditto'];
// What a stranger turns up holding.
export const HOLDS = ['knife', 'bat', 'pipe', 'crowbar', 'chain', 'nunchucks', 'machete', 'stars', 'revolver', 'throwing-knives'];
// The drawings, best first: the two nobody uses, then people who used to be on
// the other side. js/bodies.js gives a rival another one if theirs is taken.
export const BODIES = ['denny', 'gunner', 'grunt_ragged', 'grunt_barfly', 'grunt_track', 'grunt_milo', 'grunt_duffy', 'grunt_alfie', 'grunt_sable', 'grunt_chain', 'grunt_curt', 'grunt_beard', 'grunt_smoke', 'grunt_hollow', 'grunt_tanner', 'grunt_runt', 'grunt_spike'];

const regular = p => ({ id: p.id, body: p.id, arm: p.arm, gift: p.gift, problem: p.problem, scars: [], nights: 0, state: 'home' });
export const newHouse = (known = START) => ({ v: 1, nights: 0, met: known, made: 0, people: PEOPLE.slice(0, known).map(regular), });

/** Whatever was on disk, or a new house. A person who no longer makes sense is dropped, never guessed at. */
export function readHouse(raw, known = START) {
  if (!raw || raw.v !== 1 || !Array.isArray(raw.people)) return newHouse(known);
  const real = (id, list) => list.some(q => q.id === id), seen = new Set(), texts = a => (Array.isArray(a) ? a.filter(q => typeof q === 'string') : null);
  const people = raw.people.filter(p => p && typeof p.id === 'string' && !seen.has(p.id) && seen.add(p.id) && ['home', 'old', 'lost'].includes(p.state)
    && real(p.gift, TRAITS) && real(p.problem, TRAITS) && typeof p.arm === 'string' && (person(p.id) || (typeof p.name === 'string' && BODIES.concat(PEOPLE.map(q => q.id)).includes(p.body) && Array.isArray(p.skills))))
    .map(p => ({ ...p, scars: (Array.isArray(p.scars) ? p.scars : []).filter(s => real(s, SCARS)), nights: Math.max(0, p.nights | 0), ...(texts(p.learned) ? { learned: texts(p.learned) } : {}) }));
  if (!people.length) return newHouse(known);
  const r = raw.raising, by = r && texts(r.by), able = id => people.some(p => p.id === id && p.state !== 'lost' && (p.raised | 0) < CAN_RAISE);
  const raising = r && by && by.length === 2 && by[0] !== by[1] && by.every(able) && typeof r.arm === 'string' && real(r.gift, TRAITS) && real(r.problem, TRAITS) && texts(r.skills) && BODIES.concat(PEOPLE.map(q => q.id)).includes(r.body)
    ? { by, arm: r.arm, gift: r.gift, problem: r.problem, skills: texts(r.skills), body: r.body } : null;
  return { ...(raising ? { raising } : {}), v: 1, nights: Math.max(0, raw.nights | 0), met: Math.max(START, Math.min(PEOPLE.length, raw.met | 0)), made: Math.max(raw.made | 0, ...people.map(p => (/^h\d+$/.test(p.id) ? +p.id.slice(1) : 0))), people };
}
export const living = h => h.people.filter(p => p.state !== 'lost');
export const free = h => h.people.filter(p => p.state === 'home');
/** Who steps in for somebody lost, in order: whoever is teaching tonight goes last. */
export const standIns = h => { const busy = h.raising ? h.raising.by : []; return free(h).map(p => p.id).sort((a, b) => busy.includes(a) - busy.includes(b)); };
export const find = (h, id) => h.people.find(p => p.id === id) || null;
/** id -> person, for a run (people.js reads arms, gifts and scars off it). */
export const roll = h => Object.fromEntries(h.people.map(p => [p.id, p]));

/** The next of the nine who has not been met, or null. */
export function meet(h) {
  const p = PEOPLE[h.met]; if (!p) return null;
  h.met++; h.people.push(regular(p)); return p.id;
}
/** A drawing nobody living here is wearing. */
export function freshBody(h) {
  const worn = new Set(living(h).map(p => p.body)), coming = new Set(PEOPLE.slice(h.met).map(p => p.id));
  return BODIES.find(b => !worn.has(b)) || PEOPLE.map(p => p.id).find(b => !worn.has(b) && !coming.has(b)) || BODIES[h.made % BODIES.length];
}
export function freshName(h, pick) {
  const had = new Set(h.people.map(p => p.name)), pool = NAMES.filter(n => !had.has(n));
  return pool.length ? pool[Math.floor(pick() * pool.length)] : `${NAMES[Math.floor(pick() * NAMES.length)]} ${h.made + 1}`;
}
const one = (list, pick) => list[Math.floor(pick() * list.length)];
/** `skills`: (arm, pick) -> two ability ids that arm can use; main.js knows the weapons. */
export function knock(h, pick, skills) {
  const arm = one(HOLDS, pick), p = { id: `h${++h.made}`, name: freshName(h, pick), body: freshBody(h), arm, gift: one(GIFTS, pick), problem: one(PROBLEMS, pick), scars: [], nights: 0, state: 'home', skills: skills(arm, pick), came: 'knocked' };
  h.people.push(p); return p;
}
/** Who can bring somebody up tonight: anybody living who is not going out and has not done it twice. */
export const canRaise = (h, id, crew) => { const p = find(h, id); return !!p && p.state !== 'lost' && !crew.includes(id) && (p.raised | 0) < CAN_RAISE; };
/**
 * Who those two would bring up, exactly: this is shown before it is agreed to
 * and kept to the letter. The first gives their gift and what they hold, the
 * second their problem, and each the last skill they learned that those hands
 * can use. `kit(id)` -> their skills; `suits(arm, skill)`; `spare(arm)` -> skills
 * for somebody neither of them has anything to teach.
 */
export function upbringing(h, [a, b], kit, suits, spare) {
  const one = find(h, a), two = find(h, b), skills = [];
  const last = id => [...kit(id)].reverse().find(s => !skills.includes(s) && suits(one.arm, s));
  for (const id of [a, b]) { const s = last(id); if (s) skills.push(s); }
  for (const s of [...kit(a)].reverse().concat(spare(one.arm))) if (skills.length < 2 && !skills.includes(s) && suits(one.arm, s)) skills.push(s);
  return { by: [a, b], arm: one.arm, gift: one.gift, problem: two.problem, skills, body: freshBody(h) };
}
function grownUp(h, crew, pick) {
  const r = h.raising; delete h.raising;
  if (!r || !r.by.every(id => canRaise(h, id, crew))) return null;
  const p = { id: `h${++h.made}`, name: freshName(h, pick), body: r.body, arm: r.arm, gift: r.gift, problem: r.problem, scars: [], nights: 0, state: 'home', skills: r.skills, came: 'raised', from: r.by };
  for (const id of r.by) { const t = find(h, id); t.raised = (t.raised | 0) + 1; }
  h.people.push(p); return p;
}
/** Never fewer than three to send. Returns whoever knocked. */
export function fill(h, pick, skills) { const out = []; while (free(h).length < START) out.push(knock(h, pick, skills)); return out; }

/** What afterFight said about each of them, written down for good. */
export function settle(h, news, place) {
  for (const n of news) { const p = find(h, n.who); if (p && n.out) { p.state = 'lost'; p.at = place; p.on = h.nights + 1; } }
}
/** How somebody starts a night: a level for every one behind them, and every skill they came home with. */
export const startOf = p => (p.nights > 0 ? { level: 1 + p.nights, xp: 0, trinkets: [], slots: 0, abilities: p.learned || p.skills || null } : null);
/**
 * The night is over, won or lost. Whoever went out has one less in them and
 * keeps what they learned (`learned`: id -> skills); whoever stayed in mends one
 * scar, the oldest; and whoever two of them were bringing up is ready. Returns
 * { done, mended, raised }.
 */
export function nightOver(h, crew, learned = {}, pick = Math.random) {
  h.nights++;
  const done = [], mended = [];
  for (const p of free(h)) if (!crew.includes(p.id) && p.scars.length) mended.push({ who: p.id, scar: p.scars.shift() });
  for (const id of crew) { const p = find(h, id); if (!p || p.state !== 'home') continue; p.nights++; if (learned[id]) p.learned = [...learned[id]]; if (p.nights >= NIGHTS_IN_THEM) { p.state = 'old'; p.on = h.nights; done.push(p); } }
  return { done, mended, raised: grownUp(h, crew, pick) };
}
/** The three who go out next: whoever is least hurt, and of those, whoever went last time. */
export function suggest(h, last = []) {
  return free(h).map((p, i) => ({ id: p.id, at: p.scars.length * 100 + (last.includes(p.id) ? 0 : 50) + i })).sort((a, b) => a.at - b.at).slice(0, START).map(q => q.id);
}
/** Unit definitions for everybody who is not one of the nine. A plain, middling body: the gift and the problem are the person. */
export const defsOf = h => h.people.filter(p => !person(p.id)).map(p => ({ id: p.id, name: p.name, body: p.body, role: 'melee', weapon: p.arm, hp: 13, move: 4, abilities: [...p.skills],
  portrait: `art-src/sprites/heads/${p.body.replace('_', '-')}-head.png`, sprite: `art-src/sprites/${p.body.replace('_', '-')}-plate.png` }));
