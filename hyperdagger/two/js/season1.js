// two/season1.js — the disc: what comes, and when. Data and one small function, no rules.
// The order is Mikael's: skull, spider, squid, brute, centipede, then all of them again, faster.
// After the first lap: the giant, and from then on a floor that does not stay where it is.
// `at` is read on the season's own clock, which runs a little ahead of time when you play well.

export const S1 = {
  id: 'ember', rules: 2, end: 300, name: 'Season 1', sculpts: ['brute', 'skull', 'squid', 'spider', 'link', 'maw'], giant: true,
  grades: [[300, 'Crown'], [180, 'S'], [90, 'A'], [49, 'B'], [25, 'C'], [0, 'D']],
  live: { skull: 36, spider: 2, squid: 3, brute: 2, worm: 2, giant: 1 },
  ahead: 25,                                   // until here everything opens in front of you
  // skulls die in one hit and come as a crowd: the disc is never empty, and never one skull's fault
  first: [
    [2, 'skull', 1], [4, 'skull', 3], [6.5, 'skull', 5], [9.5, 'skull', 8],
    [12.5, 'spider', 1], [15.5, 'skull', 8],
    [19, 'squid', 1], [24.5, 'skull', 8],
    [29, 'brute', 1], [35, 'skull', 10],
    [39, 'spider', 1], [41.5, 'squid', 1], [46, 'brute', 1], [51, 'skull', 8],
    [57, 'worm', 1], [62, 'skull', 8], [69, 'skull', 12],
  ],
  laps: 76, pack: 12, lapLong: 32, lapShort: 15, lapStep: 2.4,
  boss: 0,                                     // the giant comes at the end of this lap, and of every fourth one after it
  /** Where practice can start, and the gems you would have by then. */
  parts: [['Start', 0, 0], ['Squid', 18, 4], ['Brute', 28, 8], ['Centipede', 56, 20], ['Laps', 75, 40], ['Giant', 105.5, 70]],
};

/** Lap n, as [time, kind, count]. Each lap is shorter and holds more. */
export function lap(n, S = S1) {
  let t = S.laps; for (let i = 0; i < n; i++) t += Math.max(S.lapShort, S.lapLong - S.lapStep * i);
  const L = Math.max(S.lapShort, S.lapLong - S.lapStep * n), more = Math.min(4, n);
  return [[0, 'squid', 2], [.18, 'spider', n > 1 ? 2 : 1], [.30, 'brute', n > 0 ? 2 : 1], [.46, 'skull', S.pack + more], [.60, 'worm', n > 2 ? 2 : 1], [.82, 'skull', S.pack + more], ...(n % 4 === S.boss ? [[.94, 'giant', 1]] : []), ...(n ? [[.10, 'shift', n]] : [])].sort((a, b) => a[0] - b[0]).map(([f, k, c]) => [t + f * L, k, c]);
}

/** The whole season as one endless list; the simulation keeps a pointer into it. */
export function schedule(S = S1) { const list = S.first.slice(); let n = 0; return i => { while (i >= list.length) list.push(...(S.lap ? S.lap(n++) : lap(n++, S))); return list[i]; }; }
export const grade = (t, S = S1) => S.grades.find(g => t >= g[0])[1];
