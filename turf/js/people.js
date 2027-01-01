// WHO THEY ARE (v60). Everybody has one thing they are better at than anyone and
// one thing wrong with them, and both are true in every fight. Gifts, problems,
// scars and keepsakes are all the same kind of thing: an effect with a name, put
// on a person through combat.js's applyTrinkets, so the board quotes them.
// Pure: no DOM, no clock; what is kept between visits is main.js's to store.

import { JACKETS } from './jackets.js?v=1';

/** id -> what they carry in New York, their gift and their problem. First three start. */
export const PEOPLE = [
  { id: 'reed', arm: 'pipe', gift: 'light_feet', problem: 'thin_skin' },
  { id: 'vex', arm: 'knife', gift: 'quick_temper', problem: 'wild' },
  { id: 'knuckle', arm: 'flail', gift: 'heavy_hands', problem: 'bad_knee' },
  { id: 'sledge', arm: 'hammer', gift: 'like_a_door', problem: 'slow_to_see' },
  { id: 'leopard', arm: 'sword', gift: 'trained', problem: 'proud' },
  { id: 'otter', arm: 'stars', gift: 'never_tired', problem: 'thin_skin' },
  { id: 'deuce', arm: 'revolver', gift: 'good_eye', problem: 'bad_knee' },
  { id: 'rook', arm: 'crowbar', gift: 'long_arms', problem: 'careless' },
  { id: 'cleaver', arm: 'machete', gift: 'cold_blood', problem: 'slow_to_see' },
];
export const START = 3;
const T = (id, name, blurb, effect) => ({ id, name, blurb, effect });
export const TRAITS = [
  T('light_feet', 'Light feet', '15% harder to hit', { dodge: 0.15 }),
  T('quick_temper', 'Quick temper', 'Hits back 35% more often', { counter: 0.35 }),
  T('heavy_hands', 'Heavy hands', 'One more damage', { damage: 1 }),
  T('like_a_door', 'Built like a door', 'Four more health', { maxHp: 4 }),
  T('trained', 'Trained', 'Hits back 20% more, 5% truer', { counter: 0.2, hitChance: 0.05 }),
  T('never_tired', 'Never tired', 'One tile further', { move: 1 }),
  T('good_eye', 'Good eye', '10% truer', { hitChance: 0.1 }),
  T('long_arms', 'Long arms', 'Sends people on 2 harder', { sends: 2 }),
  T('cold_blood', 'Cold blood', 'One more damage', { damage: 1 }),
  T('thin_skin', 'Thin skin', 'Two less health', { maxHp: -2 }),
  T('wild', 'Wild', '7% wider of the mark', { hitChance: -0.07 }),
  T('bad_knee', 'Bad knee', 'One tile less', { move: -1 }),
  T('slow_to_see', 'Slow to see it', 'Never dodges', { dodge: -0.08 }),
  T('proud', 'Proud', 'Never dodges', { dodge: -0.08 }),
  T('careless', 'Careless', 'Never hits back', { counter: -0.3 }),
];
// Went down and got up again. A second time in one night, they do not.
export const SCARS = [
  T('scar_ribs', 'Cracked ribs', 'Two less health', { maxHp: -2 }),
  T('scar_leg', 'A limp', 'One tile less', { move: -1 }),
  T('scar_eye', 'One good eye', '8% wider of the mark', { hitChance: -0.08 }),
  T('scar_grudge', 'A grudge', 'One less health, hits back 25% more often', { maxHp: -1, counter: 0.25 }),
];
// One is picked after every fight, and given to somebody for the night.
export const KEEPSAKES = [
  T('leather', 'Leather jacket', 'Three more health', { maxHp: 3 }),
  T('hightops', 'High tops', 'One tile further', { move: 1 }),
  T('shades', 'Mirror shades', '12% harder to hit', { dodge: 0.12 }),
  T('tape', 'Hockey tape', '10% truer', { hitChance: 0.1 }),
  T('rings', 'Big rings', 'One more damage', { damage: 1 }),
  T('mouthguard', 'Mouthguard', 'Hits back 25% more often', { counter: 0.25 }),
  T('gloves', "Catcher's glove", 'Sends people on 3 harder', { sends: 3 }),
];
export const EXTRAS = [...TRAITS, ...SCARS, ...KEEPSAKES, ...JACKETS];
export const person = id => PEOPLE.find(p => p.id === id) || null;
export const trait = id => EXTRAS.find(t => t.id === id) || null;

/** `who`: id -> the person as the house knows them (house.js). Without it, the nine as written. */
export const newRun = (crew, who = null) => ({ crew: [...crew], arms: {}, extras: {}, scars: {}, out: [], ...(who ? { who } : {}) });
export const known = (run, id) => (run.who && run.who[id]) || person(id);
export const readCrew = (raw, known) => { const ok = (Array.isArray(raw) ? raw : []).filter((id, i, a) => known.includes(id) && a.indexOf(id) === i).slice(0, START); return ok.length === START ? ok : PEOPLE.slice(0, START).map(p => p.id); };

/** The encounter with this run's people standing in it, holding what they hold. */
export function withCrew(encounter, run) {
  return { ...encounter, playerSpawns: encounter.playerSpawns.slice(0, run.crew.length).map((s, i) => ({ ...s, unit: run.crew[i], weapon: run.arms[run.crew[i]] || known(run, run.crew[i])?.arm })) };
}
/** Every named effect on one person, in the order they came by them. */
export const extrasOf = (run, id) => { const p = known(run, id); return [...(p ? [p.gift, p.problem] : []), ...(p && p.scars ? p.scars : run.scars[id] ? [run.scars[id]] : []), ...(run.worn && run.worn[id] ? [run.worn[id]] : []), ...(run.extras[id] || [])]; };

/** After a won fight: what they hold is theirs, whoever went down is marked.
 *  With a house behind them the mark is for good, and so is the second fall. Returns news. */
export function afterFight(run, units, around, pick) {
  const news = [];
  for (const u of units) {
    if (u.faction !== 'player') continue;
    if (u.hp > 0) { if (u.baseWeapon && !u.baseWeapon.bare) run.arms[u.defId] = u.baseWeapon.id; continue; }
    const p = run.who && run.who[u.defId], can = p ? SCARS.filter(s => !p.scars.includes(s.id)) : SCARS;
    if (!run.scars[u.defId] && can.length) { const s = can[Math.floor(pick() * can.length)]; run.scars[u.defId] = s.id; if (p) p.scars.push(s.id); news.push({ who: u.defId, name: u.name, scar: s }); continue; }
    run.out.push(u.defId);
    const next = around.find(id => !run.crew.includes(id) && !run.out.includes(id));
    run.crew = run.crew.flatMap(id => (id === u.defId ? (next ? [next] : []) : [id]));
    news.push({ who: u.defId, name: u.name, out: true, next });
  }
  return news;
}
/** Three things, each for one person: never the same thing twice in a night. */
export function keepsakeOffer(run, pick) {
  const had = new Set(Object.values(run.extras).flat()), pool = KEEPSAKES.filter(k => !had.has(k.id)), out = [];
  while (out.length < 3 && pool.length) out.push({ ...pool.splice(Math.floor(pick() * pool.length), 1)[0], who: run.crew[out.length % run.crew.length] });
  return out;
}
