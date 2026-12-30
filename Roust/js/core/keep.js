// What stays when a run ends. Light is earned by how far you got and spent before the next run, standing in its first room.
// A win opens one depth deeper: the same three worlds, new every time, each depth adding one more turn of the screw.
export const KEEPS = {
  heart: { word: 'health', n: 5, cost: 2, step: 2, hue: 345, per: 8 },
  gift: { word: 'first pill', n: 3, cost: 4, step: 4, hue: 280, per: 1 },
  purse: { word: 'ink to start', n: 4, cost: 2, step: 2, hue: 46, per: 3 },
  mend: { word: '% healing', n: 3, cost: 3, step: 3, hue: 125, per: 20 },
  eye: { word: 'whole map', n: 1, cost: 5, step: 0, hue: 200, per: 0 },
  again: { word: 'one more life', n: 1, cost: 12, step: 0, hue: 25, per: 0 },
};
export const DEEPEST = 10;
export const TWISTS = [null, { word: 'more foes', do: f => { f.count *= 1.15; } }, { word: 'harder hits', do: f => { f.hurt *= 1.15; } }, { word: 'champions', do: f => { f.champ += 0.1; } }, { word: 'fast foes', do: f => { f.speed *= 1.08; } }, { word: 'dear shop', do: f => { f.price += 1; } }];
export const twistOf = d => d < 2 ? null : TWISTS[1 + (d - 2) % (TWISTS.length - 1)];
export const deepen = (mul, depth) => { for (let d = 2; d <= depth; d++) twistOf(d).do(mul); return mul; };
export const freshHome = () => ({ light: 0, have: {}, depth: 1, open: 1, wins: 0, runs: 0 });
// Whatever was saved, by whatever version: only numbers that make sense come through.
export function readHome(o) { const h = freshHome(), int = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : a; if (!o || typeof o !== 'object') return h; h.light = int(o.light, 0, 9999); h.wins = int(o.wins, 0, 9999); h.runs = int(o.runs, 0, 99999); h.open = int(o.open, 1, DEEPEST); h.depth = int(o.depth, 1, h.open); for (const k in KEEPS) { const n = int(o.have?.[k], 0, KEEPS[k].n); if (n) h.have[k] = n; } return h; }
export const has = (home, k) => home.have[k] || 0, worth = (home, k) => has(home, k) * KEEPS[k].per;
export const costOf = (home, k) => KEEPS[k].cost + KEEPS[k].step * has(home, k);
export const forSale = home => Object.keys(KEEPS).filter(k => has(home, k) < KEEPS[k].n).sort((a, b) => costOf(home, a) - costOf(home, b));
export function buy(home, k) { const c = costOf(home, k); if (has(home, k) >= KEEPS[k].n || home.light < c) return false; home.light -= c; home.have[k] = has(home, k) + 1; return true; }
export const lightOf = (stats, depth) => Math.floor((stats.rooms / 3 + stats.bosses * 2 + (stats.won ? 6 : 0)) * (1 + 0.25 * (depth - 1)));
// Settles a run. `paid` is what this same run has already given: a won run can go on and end again.
export function settle(home, stats, depth, paid = 0, wonBefore = false) { const all = lightOf(stats, depth), got = Math.max(0, all - paid); home.light += got; if (!paid && !wonBefore) home.runs++; let deeper = false; if (stats.won && !wonBefore) { home.wins++; if (depth >= home.open && home.open < DEEPEST) { home.open++; home.depth = home.open; deeper = true; } } return { got, all: Math.max(all, paid), deeper }; }
