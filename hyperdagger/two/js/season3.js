// two/season3.js — the convoy: ten beats, what the road does in each, and what flies at you.
// Data and two small functions, no rules.
const sorted = a => a.sort((x, y) => x[0] - y[0]), every = (from, to, step, f) => { const o = []; let i = 0; for (let t = from; t < to - 1e-6; t += typeof step === 'function' ? step(i) : step) o.push(f(+t.toFixed(2), i++)); return o; };
/** V: speed of the road. gap: from deck to deck. hold: seconds a deck lasts under you. side: how full the other lanes are.
 *  sway, surge: how far trucks wander, sideways and along. path, other: which trucks, on the way and beside it. */
const beat = (V, gap, hold, side, sway, surge, path, other, o = {}) => ({ V, gap, hold, side, sway, surge, path, other, lean: 0, ...o });
const FLAT = { flat: .8, wide: .2 }, MIX = { flat: .55, tug: .15, box: .3 }, NPC = { flat: .45, box: .35, tug: .2 };

export const S3 = {
  id: 'road', rules: 1, end: 300, name: 'Season 3', road: true, hits: 1, sculpts: ['skull', 'dread'], start: [0, 0],
  grades: [[300, 'Crown'], [180, 'S'], [90, 'A'], [49, 'B'], [25, 'C'], [0, 'D']],
  live: { skull: 26, dread: 2 }, ahead: 24, aged: .012,
  beats: [
    [0, 'Close convoy', beat(16, [2.2, 3.4], 7.5, .55, .25, .3, FLAT, { flat: .8, tug: .2 })],
    [30, 'Cross traffic', beat(18, [2.8, 4.2], 6, .5, .5, .6, MIX, NPC, { say: 'they come from the side' })],
    [60, 'Low bridges', beat(19, [2.8, 4.4], 5.6, .5, .5, .6, { flat: .45, box: .45, tug: .1 }, NPC, { say: 'stay low when it passes' })],
    [90, 'Headwind', beat(19, [3, 4.6], 5.4, .5, .5, 1.3, MIX, NPC, { say: 'jump between the gusts' })],
    [120, 'Falling signs', beat(20, [3, 4.8], 5.2, .5, .6, .8, MIX, NPC, { say: 'look up' })],
    [150, 'The tunnel', beat(21, [3, 4.8], 5, .45, .5, .8, MIX, NPC, { say: 'eyes in the dark', tunnel: 560 })],
    [180, 'The broken bridge', beat(21, [3, 4.8], 4.9, .55, .4, .8, MIX, NPC, { say: 'half the road is gone' })],
    [210, 'The storm', beat(22, [3.2, 5], 4.6, .5, .8, 1, MIX, NPC, { say: 'a glowing truck is about to be hit', wet: 1 })],
    [240, 'The pile-up', beat(5, [2.4, 4], 3.2, .7, .3, .5, { flat: .6, box: .4 }, NPC, { say: 'everybody stops. Do not', brake: 6, wet: .5, mess: 6 })],
    [265, 'The fast lane', beat(31, [3.6, 5.4], 3.4, .4, .9, 1.2, { tug: .75, flat: .25 }, { tug: .8, flat: .2 }, { say: 'nothing lasts', lean: .13 })],
  ],
  first: sorted([
    // close convoy: a deck, a jump, a look
    [6, 'skull', 1], [10.5, 'skull', 1], [15, 'skull', 1], [18.5, 'skull', 2], [22, 'skull', 3], [26, 'skull', 3], [27, 'burn', 1],
    // cross traffic
    [31, 'cut', 1], [32, 'skull', 4], [36, 'ram', 1], [37, 'skull', 5], [40, 'cut', 2], [42, 'skull', 5], [46, 'ram', 1], [48, 'skull', 5], [50, 'cut', 2], [53, 'dread', 1], [55, 'skull', 4],
    // low bridges
    ...every(57, 86, 6.4, t => [t, 'gate', 1]), [60, 'skull', 4], [65, 'skull', 5], [69, 'ram', 1], [71, 'skull', 5], [75, 'dread', 1], [78, 'skull', 6], [83, 'skull', 5], [86, 'ram', 1],
    // headwind
    ...every(91, 118, 5.6, t => [t, 'gust', 1]), [92, 'skull', 5], [96, 'burn', 1], [98, 'skull', 6], [102, 'skull', 7], [105, 'ram', 2], [107, 'dread', 1], [110, 'skull', 7], [112, 'gate', 1], [115, 'skull', 8],   // what you have learned comes back
    // falling signs
    ...every(120, 146, 4.4, t => [t, 'sign', 1]), [122, 'skull', 7], [126, 'skull', 7], [130, 'dread', 1], [132, 'skull', 8], [137, 'cut', 1], [139, 'skull', 8], [144, 'dread', 1], [146, 'skull', 7],
    // the tunnel
    [152, 'skull', 5], [156, 'skull', 6], [159, 'ram', 1], [161, 'dread', 1], [164, 'skull', 7], [167, 'burn', 1], [169, 'skull', 7], [172, 'dread', 1], [175, 'skull', 7], [178, 'ram', 1],
    // the broken bridge
    ...every(177, 206, 6.6, (t, i) => [t, 'gap', 1, { lanes: [[0, 1], [3, 4], [1, 3], [0, 2], [2, 4]][i % 5], long: 30 + i * 3 }]), [181, 'skull', 6], [186, 'skull', 7], [190, 'dread', 1], [194, 'skull', 7], [199, 'cut', 1], [201, 'skull', 7], [206, 'dread', 2],
    // the storm
    ...every(211, 238, 3.6, (t, i) => [t, 'strike', i % 3 === 2 ? 2 : 1, { mine: i % 3 === 1 }]), [212, 'skull', 7], [217, 'skull', 7], [221, 'gust', 1], [223, 'dread', 2], [227, 'skull', 8], [229, 'gate', 1], [232, 'gust', 1], [234, 'skull', 7],
    // the pile-up
    [240.5, 'ram', 3], [242, 'burn', 2], [244, 'skull', 6], [246, 'ram', 2], [249, 'dread', 2], [251, 'burn', 2], [253, 'skull', 7], [257, 'ram', 2], [260, 'skull', 7],
    // the fast lane
    ...every(266, 299, 3.4, (t, i) => [t, 'skull', 6 + (i >> 1)]), [268, 'cut', 1], [272, 'dread', 2], [276, 'ram', 1], [280, 'gust', 1], [284, 'dread', 2], [287, 'cut', 2], [291, 'ram', 2], [295, 'dread', 2],
  ]),
  laps: 300,
  /** The clock can run ahead of the run; past the last line the fast lane simply goes on. */
  lap(n) { const t = this.laps + n * 9; return [[t, 'skull', 9], [t + 2, 'ram', 1], [t + 3.5, 'skull', 9], [t + 5, 'dread', 2], [t + 6, 'cut', 1], [t + 7.5, 'skull', 9]]; },
  parts: [['Start', 0, 0], ['Cross traffic', 30, 0], ['Low bridges', 57, 0], ['Headwind', 90, 0], ['Signs', 119, 0], ['Tunnel', 150, 0], ['Broken bridge', 177, 0], ['Storm', 210, 0], ['Pile-up', 239, 0], ['Fast lane', 265, 0]],
};
