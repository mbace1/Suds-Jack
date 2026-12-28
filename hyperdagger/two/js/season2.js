// two/season2.js — the island: what comes, and when. Data and two small functions, no rules.
// A wave is written down by the moment it reaches the middle of the island, not by when it sets off.
import { WAVE } from './sea.js';
const PI = Math.PI, wave = (at, kind, side = 0, o = {}) => [at - WAVE[kind].start / WAVE[kind].speed, kind, 1, { side, ...o }], tide = (at, to, rate, say) => [at, 'tide', 1, { to, rate, say }];
const sorted = a => a.sort((x, y) => x[0] - y[0]);

export const S2 = {
  id: 'sea', rules: 1, end: 300, name: 'Season 2', sea: true, sculpts: ['skull', 'dread'], start: [0, 2.5],
  grades: [[300, 'Crown'], [180, 'S'], [90, 'A'], [49, 'B'], [25, 'C'], [0, 'D']],
  live: { skull: 36, dread: 3 }, ahead: 24, ring: 21, aged: 0.037,   // aged: how much faster a skull is for every second of the run
  // side 0 is out of the sun; a quarter turn is 1.57
  first: sorted([
    [2, 'skull', 1], [4.2, 'skull', 3], wave(8.5, 'swell'), [10, 'skull', 9], wave(16, 'swell'), [17.5, 'skull', 10], wave(23, 'swell', .4), [25, 'dread', 1],
    wave(31, 'wall'), [33, 'skull', 12], wave(39, 'swell', 1.7), [41, 'skull', 13], wave(46, 'swell', -1.7), [48, 'skull', 8], wave(53, 'wall', -.5),
    tide(56, .3, .12, 'The sea climbs'), [57, 'dread', 1], [58, 'skull', 12], wave(63, 'swell', 1.1), wave(64.6, 'swell', -1.1), [66, 'skull', 15], wave(72, 'wall', PI - .5), [74, 'skull', 10],
    wave(80, 'swell', 0, { riders: 6 }), [83, 'skull', 13], wave(88, 'wall', .3, { riders: 5 }), [91, 'dread', 2], wave(96, 'swell', 2.2), wave(97.4, 'swell', -.9), [99, 'skull', 16],
    wave(105, 'wall', 1.57), [108, 'skull', 13], wave(112, 'swell', -2, { riders: 7 }), wave(119, 'wall', -.2), wave(121.8, 'swell', 1.4), [123, 'skull', 17], [126, 'dread', 2], wave(129, 'wall', PI), wave(135, 'swell', 0, { riders: 8 }),
    tide(139, .9, .15, 'It climbs again'), [141, 'skull', 17], wave(146, 'wall', .8), wave(152, 'swell', -1.2), wave(153.3, 'swell', 1.9), [155, 'dread', 2], wave(160, 'wall', -1.57, { riders: 6 }), [163, 'skull', 19], wave(168, 'swell', .2), wave(170, 'wall', PI - .2), wave(175.5, 'swell', -2.6, { riders: 8 }),
    tide(180, -1.42, .34, 'The sea runs out'), [184, 'skull', 19], [187, 'dread', 3], wave(201, 'great'), [203, 'skull', 13],
    tide(209, 1.5, .30, 'The last stone'),
  ]),
  laps: 214, lapLong: 26, lapShort: 15, lapStep: 2.2,
  /** Lap n on the last stone: a swell, a wall and what floats between them, from a new side each time. */
  lap(n) {
    let t = this.laps; for (let i = 0; i < n; i++) t += Math.max(this.lapShort, this.lapLong - this.lapStep * i);
    const L = Math.max(this.lapShort, this.lapLong - this.lapStep * n), a = n * 2.4, more = Math.min(5, n);
    // everything in a lap sets off inside it, so the list stays in order
    return sorted([[t, 'skull', 15 + more], [t + .10 * L, 'swell', 1, { side: a }], [t + .16 * L, 'dread', n > 1 ? 2 : 1], [t + .36 * L, 'wall', 1, { side: a + 1.3, riders: 3 + more }], [t + .50 * L, 'skull', 12 + more], [t + .62 * L, 'swell', 1, { side: -a, riders: 4 }], [t + .70 * L, 'swell', 1, { side: PI - a }], [t + .86 * L, 'skull', 9 + more]]);
  },
  /** Where practice can start, and the gems you would have by then. */
  parts: [['Start', 0, 0], ['The wall', 23.6, 6], ['It climbs', 55, 16], ['Foam', 73, 24], ['The great wave', 179, 70], ['Last stone', 208, 90]],
};
