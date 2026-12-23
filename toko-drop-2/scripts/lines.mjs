// lines.mjs — a room's score lines from bot play (v51: a room is graded on its
// score, js/sim/director/campaign.js). Shared by room-tiers.mjs, which writes
// them, and room-eval.mjs, which measures a room against them, so the two can
// never draw them differently.
//
//   S  the sharp bot's median score among its clears (where skill does not show in the score, v192: `flat` below)
//   A  the average bot's median
//   B  the average bot's weaker quarter
//   C  "a small but still challenging score" (owner, 2026-10-27): the rough
//      bot's median, or the average bot's weakest tenth if that is lower — a
//      clear that only just lived through the room is under it, and an F
// A HARD room the average bot rarely clears takes its lines from how the
// sharp bot spreads. Every line sits at least `gap` below the one above, and
// they are rounded to two figures, so they read as targets.
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : null; };
// (v192: a number that starts with a 1 rounds to half steps, 17,500: a tenth of 10,000 is a big step, and SIREN's S had
// been rounded out of the sharp bot's reach)
const nice = (v) => { if (!(v > 0)) return 0; const p = 10 ** Math.floor(Math.log10(v)), k = Math.max(1, v < 2 * p ? p / 20 : p / 10); return Math.round(v / k) * k; };

export function scoreLines({ sharp, average, rough }, { seeds, gap = 0.1, bank = false } = {}) {
  if (!sharp.length) return null;
  const enough = (a) => a.length >= Math.max(3, seeds * 0.25);
  const S = pct(sharp, 0.5);
  const A = enough(average) ? pct(average, 0.5) : pct(sharp, 0.25);
  const B = enough(average) ? pct(average, 0.25) : pct(sharp, 0.1);
  const lowAvg = enough(average) ? pct(average, 0.1) : pct(sharp, 0.02);
  const C = enough(rough) ? Math.min(pct(rough, 0.5), lowAvg) : lowAvg;
  // v192: where the bots' skill does not show in the score (HIGH GROUND: the rough one out-scored the sharp one, and an
  // S was anybody's), the lines come from how everybody's runs spread instead: S the best tenth, A over the middle, B
  // the lower third, C the weakest tenth
  if (flat({ sharp, average, rough }, enough)) return spread([...sharp, ...average, ...(enough(rough) ? rough : [])], gap);
  const L = { S: nice(S) };
  // v192: under BANK a run that lost its pot scores next to nothing, and the lines had followed it down (FORGE HARD's B
  // was 5,000 under an S of 57,000): each has a floor, a share of the S
  const least = bank ? { A: 0.6 * L.S, B: 0.45 * L.S, C: 0.3 * L.S } : { A: 0, B: 0, C: 0 };
  L.A = nice(Math.min(Math.max(A, least.A), L.S * (1 - gap)));
  L.B = nice(Math.min(Math.max(B, least.B), L.A * (1 - gap)));
  L.C = nice(Math.min(Math.max(C, least.C), L.B * (1 - gap)));
  // two figures can round two lines together: push the lower one down
  for (const [hi, lo] of [['S', 'A'], ['A', 'B'], ['B', 'C']]) if (L[lo] >= L[hi]) L[lo] = nice(L[hi] * (1 - gap));
  return L;
}

// the average bot's median within 3% of the sharp one's, or the rough bot's within 10%: the score is not telling them apart
function flat({ sharp, average, rough }, enough) {
  const m = pct(sharp, 0.5);
  return (enough(average) && pct(average, 0.5) >= m * 0.97) || (enough(rough) && pct(rough, 0.5) >= m * 0.9);
}
function spread(all, gap) {
  const L = { S: nice(pct(all, 0.9)) };
  for (const [hi, lo, p] of [['S', 'A', 0.6], ['A', 'B', 0.3], ['B', 'C', 0.1]]) {
    L[lo] = nice(Math.min(pct(all, p), L[hi] * (1 - gap)));
    if (L[lo] >= L[hi]) L[lo] = nice(L[hi] * (1 - gap));
  }
  return L;
}

// the grade a score stands at against lines (as campaign.js grade())
export const gradeOf = (L, score) => (score >= L.S ? 'S' : score >= L.A ? 'A' : score >= L.B ? 'B' : score >= L.C ? 'C' : 'F');

// what the curve should look like (CAMPAIGN_PLAN.md step 3): for each band of
// difficulty, the share of runs the average and the rough bot should get
// through. A room outside its band is reported (room-tiers.mjs, room-eval.mjs,
// lines-diff.mjs). Moved here in v56 from the two copies those scripts kept.
export const BANDS = [
  { d: [1, 3], average: [0.9, 1], rough: [0.6, 1] },
  { d: [4, 6], average: [0.75, 1], rough: [0.25, 0.95] },
  // the average bot aims almost perfectly, so past the middle of the curve a
  // room being too easy shows in the rough bot, not in it
  { d: [7, 8], average: [0.6, 1], rough: [0, 0.6] },
  { d: [9, 10], average: [0.4, 0.9], rough: [0, 0.3] },
];
export const bandOf = (d) => BANDS.find((b) => d >= b.d[0] && d <= b.d[1]);
