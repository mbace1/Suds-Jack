// THE FIGHTERS THAT MOVE (v46): which frame of a baked sheet is on screen.
//
// Pure — no DOM, no clock — so a bare-node gate holds every timing. The sheets
// are baked by tools/bodies/bake.cjs, which imports ORDER from here, so the
// picture and the table that reads it cannot fall out of step.
//
// One sheet per fighter: a row per facing (toward the camera, away from it),
// a column per frame. Both rows face RIGHT; left is the same row mirrored.

export const CELL_W = 128, CELL_H = 104;
// Where the feet stand inside a cell, and how tall a standing fighter is.
export const FOOT_X = 64, FOOT_Y = 78, STAND = 56;

// m/t name the pose and how far through it; the bake reads those. ms is how
// long it holds; the board reads that.
const strike = (t, ms, extra) => ({ m: 'strike', t, ms, ...extra });
export const CLIPS = {
  idle: [0, 0.25, 0.5, 0.75].map(t => ({ m: 'idle', t, ms: 240 })),
  run: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ m: 'walk', t: i / 8, ms: 48 })),
  // Gather, HOLD, then the blow in one frame and a long finish. The hold is
  // what makes it read: a swing with no wait before it is only a blur.
  strike: [
    strike(0.12, 40), strike(0.24, 50), strike(0.34, 130),
    strike(0.44, 90, { contact: true, smear: [0.35, 0.44] }), strike(0.52, 60, { smear: [0.41, 0.52] }),
    strike(0.58, 110), strike(0.72, 80), strike(0.86, 80),
  ],
  hit: [[0.10, 50], [0.18, 70], [0.40, 110], [0.62, 80], [0.82, 70]].map(([t, ms]) => ({ m: 'hit', t, ms })),
  down: [[0.10, 50], [0.24, 80], [0.40, 80], [0.52, 60], [0.68, 60], [1, Infinity]].map(([t, ms]) => ({ m: 'down', t, ms })),
};
export const ORDER = Object.values(CLIPS).flat();
const START = {};
{ let n = 0; for (const [k, v] of Object.entries(CLIPS)) { START[k] = n; n += v.length; } }

export const LOOPS = new Set(['idle', 'run']);
const sum = list => list.reduce((n, f) => n + f.ms, 0);
/** How long one pass of a clip takes. */
export const clipMs = name => sum(CLIPS[name]);
/** When the blow lands, measured from the start of the swing. */
export const CONTACT_MS = sum(CLIPS.strike.slice(0, CLIPS.strike.findIndex(f => f.contact)));

/** The sheet column for a clip at `ms`, or null once a one-shot has ended. */
export function frameAt(name, ms) {
  const list = CLIPS[name];
  if (!list) return null;
  let t = Math.max(0, ms);
  if (LOOPS.has(name)) t %= clipMs(name);
  for (let i = 0; i < list.length; i++) {
    if (t < list[i].ms) return START[name] + i;
    t -= list[i].ms;
  }
  return null;
}
