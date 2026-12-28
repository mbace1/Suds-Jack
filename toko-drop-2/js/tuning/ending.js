// ending.js — the campaign's ending in numbers (v199): js/ending.js plays it. THE CORE is got through, OMEGA comes apart
// (TUNING.bossDeath), and then every world's jelly runs out of where it stood, a world after another, while the camera
// draws back; the end screen lies over the floor it painted. One press skips it.
export const ENDING = {
  wait: 0.35,        // s after OMEGA's last burst before the first world's jelly
  each: 0.62,        // s from one world's jelly to the next
  run: 1.15,         // s one world's jelly takes to reach the wall
  hold: 1.7,         // s the painted floor is left alone before the end screen
  arms: 2,           // streams a world sends out, opposite each other
  curl: 0.9,         // how far a stream turns on its way out, in radians
  wander: 0.13,      // and how far it wanders off that line, in radians
  // a stream's jelly: its half-width and its volume (m³) from the middle out, laid every so many s, each lump's size
  // `lump` either way (even ones read as a painted fan), and now and then (`side`) a lump that ran off beside it
  pour: { rad: [0.4, 1.15], vol: [0.006, 0.075], every: 0.03, lump: 0.45, side: 0.16 },
  // a colour a world, in the campaign's order: its rail's, lifted where that is dim on a lit floor
  hues: [0x5a70ff, 0x2fd8b4, 0xff3b4e, 0xa35cff, 0xd8fbff, 0xff8a1e, 0xffe14a],
  drops: { n: 26, speed: [6, 15], up: [4, 9], cone: 0.5 },      // what is thrown up as a world's jelly starts
  back: 0.2,         // how far the camera draws back, a share of its distance
  calm: { each: 0.3, run: 0.5, back: 0, n: 0 },                 // REDUCE MOTION: the floor is painted quickly, and the camera stays
  shake: 0.16,
};
