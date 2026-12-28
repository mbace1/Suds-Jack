// glowa.js — GLOWA, THE DEEP's gel (2.0's own, world 8): an anglerfish.
// Its body is nearly the colour of the dark; what you see is its lure, a
// light held out in front of it on a stalk. It noses the lure toward you,
// and when you are close to the light, it lunges. Behaviour:
// js/sim/species/glowa.js.
export default {
  name: 'GLOWA',
  family: 'blob',
  radius: 0.95,
  hp: 4,
  speed: 1.5,
  color: 0x22335a,        // near the dark
  // v195: a pale jaw and belly, as a deep fish has, on the side it bites from, so the dark has a body in it and not only a light (render/gel.js markGel)
  mark: { kind: 'belly', color: 0xbfe2ea, y: 0.55, tilt: 0.5, soft: 0.14, wave: 0.06, deep: 0.1, solid: 1 },
  bulletColor: null,
  fireInterval: null,
  contact: true,
  role: 'HUNTER',
  revenge: 'RING',

  lure: { reach: 1.9, glow: 0x9fe8ff },   // the light, this far in front (× radius), this colour
  bite: { range: 3.6, reach: 5.2, tell: 0.4, time: 0.32, speed: 13, rest: 1.6 },   // close to the lure: a tell, then the lunge (`reach`: v197, how close in ARCADE)
};
