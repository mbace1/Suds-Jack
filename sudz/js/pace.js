// How sharp the picture is, chosen by how fast this machine draws it. Watches the time
// between frames and says what share of full sharpness to draw at. No clock and no
// page in here, so test/pace.mjs can play a slow phone to it.
//
// Down quickly, up slowly, and never twice to a step that was too much. If drawing less
// does not help at all, the frames are slow for some other reason (a phone saving its
// battery shows 30 a second whatever you draw), and it stops giving sharpness away.
export const STEPS = [1, .85, .7, .55, .42];

export function createPace() {
  const failed = STEPS.map(() => 0);
  let at = 0, n = 0, late = 0, sum = 0, good = 0, first = 0, from = 0, wait = 30, fixed = false;
  const go = to => { at = to; wait = 12; good = 0; return 'scale'; };
  return {
    get scale() { return STEPS[at]; }, get step() { return at; },
    // dt in seconds. Answers null, 'scale' (read .scale again) or 'light' (drop the glow)
    frame(dt) {
      if (fixed) return null;
      if (!(dt > 0) || dt > .25) { n = late = sum = 0; wait = Math.max(wait, 12); return null; }      // a hidden tab, or a stall
      if (wait-- > 0) return null;
      n++; sum += dt; if (dt > .0195) late++;
      if (n < 40 && (sum < .9 || n < 12)) return null;              // a second is enough to judge a slow one
      const share = late / n, mean = sum / n; n = late = sum = 0;
      if (share > .3) {
        if (!first) { first = mean; from = at; } failed[at]++;
        if (at >= from + 2 && mean > first * .93) { fixed = true; return mean > .045 ? 'light' : go(1); }     // it is not the drawing
        if (at < STEPS.length - 1) return go(Math.min(STEPS.length - 1, at + (mean > .036 ? 2 : 1)));
        fixed = true; return 'light';
      }
      if (share > .03) { good = 0; return null; }
      first = 0;
      if (++good >= 16 && at > 0 && failed[at - 1] < 2) return go(at - 1);                              // about ten seconds without a late frame
      return null;
    },
  };
}
