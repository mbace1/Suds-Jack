// Toko Move v6.14 — THE SKY HAS A RULE (owner, 2026-12-28: "Make day, night and winter affect the experience, not just
// the backgrounds"). The weather always changed the numbers (snow walks slowly and fills the trams), but it asked
// nothing of you. Now each sky has one rule about HOW YOU GO, said when the shift starts and on the button itself:
//
//   sun     dry streets: a walk costs you nothing but the minutes
//   rain    a box that rides stays dry and pays more; a box that is walked gets wet and pays less
//   snow    whoever walks in it is paid for it, and now and then you slip and lose two minutes
//   night   walking pays more still, and now and then something walks behind you, so you take the long way round
//
// One rule a trip, whatever its hops, on the runs with a bag. The chance is a hash of the seed, so no other dice move.
// Wool socks (`mods.dry`) mean the weather leaves you alone: no wet box, no slip. Pure. [English, Finnish]
const P = (en, fi) => [en, fi];
export const RULES = {
  clear: { say: P('Dry streets. Walk as much as you like.', 'Kadut ovat kuivat. Kävele niin paljon kuin haluat.') },
  fog: { say: P('The city is hiding. Walks take a little longer.', 'Kaupunki on piilossa. Kävely vie vähän kauemmin.') },
  rain: { ride: 3, walk: -3, say: P('A dry box pays €3 more. Walk with it, and it pays €3 less.', 'Kuiva laatikko tuo 3 € lisää. Jos kävelet sen kanssa, 3 € vähemmän.'), chip: { ride: P('the box stays dry', 'laatikko pysyy kuivana'), walk: P('the box gets wet', 'laatikko kastuu') } },
  snow: { walk: 5, slip: { odds: .25, time: 120 }, say: P('Trams are full and walks are slow. Walk anyway for €5, if you can stay on your feet.', 'Raitiovaunut ovat täynnä ja kävely hidasta. Kävelystä saa silti 5 €, jos pysyt pystyssä.'), chip: { walk: P('snow pay', 'lumilisä'), slip: P('1 in 4: you slip, −2 min', '1/4: liukastut, −2 min') } },
  night: { walk: 6, slip: { odds: .25, time: 120 }, say: P('Walking in the dark pays €6. You may not be walking alone.', 'Pimeässä kävelystä saa 6 €. Et ehkä kävele yksin.'), chip: { walk: P('night pay', 'yölisä'), slip: P('1 in 4: followed, −2 min', '1/4: joku seuraa, −2 min') } },
};
// what is said on the way, once a trip
export const SAID = {
  rain: { ride: [P('Rain on the roof. The box is dry.', 'Sade ropisee kattoon. Laatikko on kuiva.')], walk: [P('The box is going soft at the corners.', 'Laatikon kulmat alkavat pehmetä.'), P('It rains sideways. The box takes most of it.', 'Sataa vaakatasossa. Laatikko saa siitä eniten.')] },
  snow: { walk: [P('Snow in your shoes, money in your pocket.', 'Lunta kengissä, rahaa taskussa.'), P('Yours are the only footprints.', 'Kadulla on vain sinun jälkesi.')], slip: [P('Your feet go one way and you go the other.', 'Jalat menevät yhteen suuntaan ja sinä toiseen.'), P('You slide past a woman with a pram. She says good morning.', 'Liu\'ut lastenvaunujen ohi. Työntäjä toivottaa huomenta.')] },
  night: { walk: [P('Only the traffic lights are awake.', 'Vain liikennevalot ovat hereillä.'), P('Your steps sound like somebody else\'s.', 'Askeleesi kuulostavat jonkun toisen askelilta.')], slip: [P('Footsteps. They stop when you stop. You go the long way round.', 'Askelia. Ne pysähtyvät, kun sinä pysähdyt. Kierrät pidemmän kautta.'), P('Somebody says your name. You go the long way round.', 'Joku sanoo nimesi. Kierrät pidemmän kautta.')] },
};
export const skyOf = s => (s?.run?.skin === 'night' ? 'night' : s?.weather || 'clear');
export const ruleOf = s => (s?.run?.trips && s.run.kit ? RULES[skyOf(s)] || null : null);
// What the sky does to a way there, before you take it: { how, eur, chip, slip } or null. A taxi is a ride and a cargo
// bike is neither.
export function skyFor(s, hops) {
  const r = ruleOf(s); if (!r || !r.chip || !hops?.length) return null; const dry = !!s.mods?.dry, foot = hops.some(h => h.kind === 'walk');
  if (foot) { if (!r.walk || (dry && r.walk < 0)) return null; return { how: 'walk', eur: r.walk, chip: r.chip.walk[0], slip: !dry && r.slip ? { chip: r.chip.slip[0], ...r.slip } : null }; }
  return r.ride && hops.every(h => h.kind === 'ride' || h.kind === 'taxi') ? { how: 'ride', eur: r.ride, chip: r.chip.ride[0], slip: null } : null;
}
// and as it turns out. `x` is a hash of this trip, 0…2³²−1
export function skyComes(s, hops, x) {
  const k = skyFor(s, hops); if (!k) return null; const slip = !!k.slip && (x % 1000) / 1000 < k.slip.odds, lines = SAID[skyOf(s)][slip ? 'slip' : k.how];
  return { how: k.how, slip, eur: slip ? 0 : k.eur, time: slip ? k.slip.time : 0, say: lines[(x >>> 12) % lines.length][0], leg: Math.max(0, hops.findIndex(h => h.kind === (k.how === 'walk' ? 'walk' : 'ride'))) };
}
export const SKY_LINES = [...Object.values(RULES).flatMap(r => [r.say, ...Object.values(r.chip || {})]), ...Object.values(SAID).flatMap(o => Object.values(o).flat())];
