// tuning/cleared.js — the card of a cleared campaign room (js/cleared.js, js/ui.js cleared()).
//
// The grade is a letter stamped on a splat of goo in the grade's own colour. A better grade is a bigger splat, more
// drops thrown further, a harder thump and a longer run of notes. It plays once, over the live card: no button waits
// for it. Lengths are in the stamp's own box, `box` wide and high; times in seconds; shake is trauma (T.shake).
export default {
  box: [320, 156],
  drop: 0.13,          // the letter falling; the thump, the splat and the shake come as it lands
  spread: 0.34,        // the splat and its drops spreading
  from: 2.3,           // the letter's size as it starts to fall
  tilt: -7,            // degrees
  letter: 1.7,         // its height, in splat radii
  ink: '#0b0b14', shade: 0.42, light: 0.62,   // the letter; the splat's under-edge toward black; its two glints' alpha
  // the splat, in radii: how far from round its body is, half an arm's width where it leaves the
  // body, the round end of it, and its neck as a share of that
  dice: 733, wobble: 0.09, root: [0.34, 0.56], bead: [0.06, 0.15], neck: 0.86,
  // r: the body's radius; arms and reach: how many run out of it, and how far past it; drops and fly: how many are
  // thrown clear, and how far from the middle; dot: their radius
  looks: {
    S: { r: 53, arms: 13, reach: [0.1, 1.15], drops: 30, fly: [1.5, 2.8], dot: [2, 7] },
    A: { r: 50, arms: 10, reach: [0.08, 0.85], drops: 18, fly: [1.45, 2.35], dot: [2, 6] },
    B: { r: 48, arms: 8, reach: [0.06, 0.6], drops: 9, fly: [1.4, 1.95], dot: [2, 5] },
    C: { r: 46, arms: 7, reach: [0.05, 0.45], drops: 6, fly: [1.4, 1.75], dot: [2, 4.5] },
    D: { r: 42, arms: 5, reach: [0.04, 0.3], drops: 2, fly: [1.35, 1.5], dot: [2, 3.5] },
  },
  // the room lets go as it is won: every shot goes at once, and what is still standing bursts, the nearest first, `over`
  // s for all of it, `after` s in, each a step higher (`pitch`, the kill's own heat pitch). For looks only: the run is
  // over, and nothing is paid. At most `most` burst; the rest are gone with the last
  release: { on: true, after: 0.16, over: 0.75, most: 36, pitch: 7, shake: 0.05 },
  shake: { S: 0.42, A: 0.34, B: 0.24, C: 0.2, D: 0.14 },
  // the thump, then a rising run of notes (Hz), `gap` s apart, the last held `hold` s. Every grade ends higher than it began
  sound: {
    thump: 0.26, wet: 0.13, vol: 0.12, gap: 0.075, after: 0.1, hold: 0.4,
    notes: { S: [523, 659, 784, 1047, 1319, 1568], A: [523, 659, 784, 1047, 1319], B: [523, 659, 784, 1047], C: [523, 659, 784], D: [523, 659] },
    chord: { S: [784, 1047, 1319], A: [659, 1047], B: [784], C: [523], D: [] },   // held under the last note
  },
};
