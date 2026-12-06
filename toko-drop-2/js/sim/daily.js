// daily.js — TODAY'S ROOM (v166; owner, 2 Dec 2026: "A", DESIGN.md decision log; the plan is
// docs/CHALLENGES_AND_PROGRESSION.md §3.2). One room a day, the same for everyone: a campaign room
// with ONE twist it does not have — another world's rule, a score mutator or a mod — and the look
// that goes with it. The days are chosen OFFLINE (scripts/daily-rooms.mjs), each kept only where the
// bots pass it both ways round and its strategy still pays, and shipped with its measured lines in
// levels/daily.json. Nothing here draws a random number or reads a clock: the caller passes the day.
// Bots and the game build the same room from the same entry with dailyLevel(), so the lines the bots
// drew are the lines the player is graded on.

// the twists. A RULE is one of the campaign worlds' five, played in a room of another world, and the
// room wears the arcade world its rule comes from (TUNING.campaign.worlds[].look); a MUTATOR is a
// score rule (sim/heat.js); a MOD changes what the room allows (sim/challenge.js). `name` is the share line's
// (English, as the run's line is); the game shows each in the player's language (ui.js `tw_<key>`)
export const TWISTS = {
  current: { rule: 'current', look: 'river', name: 'THE CURRENT' },
  sweep: { rule: 'sweep', look: 'cistern', name: 'THE SWEEP' },
  dark: { rule: 'dark', look: 'deep', name: 'THE DARK' },
  slip: { rule: 'slip', look: 'ice', name: 'THE SLIP' },
  updraft: { rule: 'updraft', look: 'boiler', name: 'THE UPDRAFT' },
  bank: { mutator: 'bank', name: 'BANK' },
  coldgun: { mutator: 'coldgun', name: 'COLD GUN' },
  white: { mutator: 'white', name: 'WHITE HEAT' },
  escalate: { mods: { escalate: { every: 10, speed: 0.15 } }, name: 'FASTER' },
  flawless: { mods: { flawless: true }, name: 'NO HITS' },
};

// a floor that is a shape or moves (the rule test/campaign.mjs keeps for the campaign's rooms: it wears the grid)
export const shaped = (L) => { const sh = L.arena?.shapes ?? []; return sh.length !== 1 || sh[0].kind !== 'rect' || sh.some((s) => s.orbit || s.pulse || s.path || s.spin); };

// the day's room: `base` is the campaign room's level, `e` the day's entry in levels/daily.json
// ({ day, base, twist, look, tiers }). A copy: the base level is never changed
export function dailyLevel(base, e) {
  const X = TWISTS[e.twist];
  if (!X) throw new Error(`daily: no twist ${e.twist}`);
  const L = structuredClone(base);
  L.id = `today-${e.day}`;
  L.plan = { ...L.plan, today: e.day, base: base.id, twist: e.twist };
  if (X.rule) L.rule = X.rule;
  if (X.mutator) L.score = { ...(L.score ?? {}), mutators: [...(L.score?.mutators ?? []), X.mutator] };
  if (X.mods) L.mods = { ...(L.mods ?? {}), ...X.mods };
  L.look = e.look;
  if (e.tiers) L.tiers = e.tiers;
  delete L.tiersHard;   // the day's room is one room for everyone: the HARD switch does not change it
  return L;
}

// the day's entry, or null when the calendar has none (the file ran out): TODAY then offers the run alone
export const dayEntry = (cal, day) => cal?.days?.find((e) => e.day === day) ?? null;
