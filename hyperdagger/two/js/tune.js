// two/tune.js — every number of the disc that a hand might want to turn.
export const DISC = 13;

export const T = {
  eye: 1.6, speed: 10.4, accel: 12, friction: 7, airAccel: 3.4, cap: 20,
  gravity: -24, jumpV: 8.6, jumps: 2, coyote: 0.09, buffer: 0.12, hopWindow: 0.14, hopBoost: 1.08,
  dash: { speed: 32, time: 0.17, cd: 0.9, buffer: 0.2 },
  thread: { speed: 44, ride: 30, reach: 15, cone: 0.5, out: 19, lift: 4 },
  slam: { speed: 42, pitch: -0.42, minY: 0.7, window: 0.35, jump: 1.38 },
  hits: 3, mercy: 1.7, shove: 7,
  // the hand: index is its level. Gems raise it; from level 3 the daggers bend towards small targets
  hand: { gems: [0, 0, 8, 40, 120], rate: [0, 22, 26, 30, 34], bend: [0, 0, 0, 5, 8] },
  gun: { speed: 66, life: 0.7, spread: 0.018, bite: 0.37 },
  gem: { reach: 3.4, take: 1.25, pull: 26, life: 16 },
  flow: { kill: 0.026, air: 0.05, rate: 0.15, speed: 0.08, script: 0.12 },         // what playing well gives, and what it costs: the next one comes sooner
  skull: { hp: 1, scale: 1.12, r: 0.86, speed: 8.1, aged: 0.02, hunt: 2, gemEvery: 6 },   // hunt: how much faster they come at somebody who stands still
  dread: { slots: 3, hp: 9, scale: 1.0, r: 1.42, speed: 7.2, aged: 0.02, hunt: 2, soft: 0.95, gems: 3 },   // season 2: the horned one, too big to die at once
  // big bodies: dig until a shot passes clean through, then dash. A hole you do not use heals shut.
  // soft: how much of a full bite a shot takes out of this one
  brute: { slots: 3, scale: 0.96, soft: 0.62, hole: 1.02, chord: 1.1, crumble: 0.42, open: 7, close: 1.4, gems: 5, scrap: 2, speed: 2.7, charge: 11.2 },
  squid: { slots: 4, scale: 1.55, soft: 0.8, hole: 0.62, chord: 0.75, crumble: 0.42, open: 5, close: 1.2, gems: 3, scrap: 1, ring: 9.8, drift: 0.07, turn: 0.3, first: 2.6, every: 7, brood: 8 },
  spider: { slots: 3, scale: 1.35, hp: 16, r: 1.15, speed: 7.6, leap: 5.2 },
  // the giant: how it is made is in palm.js, what it does in giant.js. Times are seconds, places are measured from the middle
  palm: { slots: 3, scale: 1.25, soft: 0.8, hole: 0.98, chord: 0.5, crumble: 0.5, open: 7, close: 1.4, gems: 4, scrap: 2 },
  giant: { scale: 15, home: 25.5, y: 7.2, up: 5, show: 9.6, jaw: 0.62, rise: 3.4, lift: 1.35, lock: 0.42, fall: 0.17, down: 0.75, draw: 1.35, sweep: 27, low: 0, open: 3.8, crack: 0.9, broken: 2, breath: 8, brood: 5, gasp: 2.6, pull: 11, bite: 0.42, reach: 7.5, daze: 1.3, bites: 3, ride: 28, gems: 14, clock: 0.3 },
  worm: { links: 9, maw: 2.3, link: 1.95, gap: 1.62, hpMaw: 20, hpLink: 9, short: 3, speed: 11, dive: 15.5, rest: 4.4, reach: 11, cone: 0.42 },
};
