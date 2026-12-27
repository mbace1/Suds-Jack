// THE TEST PLAYERS (v3.31): one set, used by every gate that plays a shift, so
// "a careful courier clears HARD" means the same courier everywhere. Each is a
// function of the card and the run — no state, no dice — and returns a button.
//
//   careful       says no to everything shiny: no risk, no special, no lift, no
//                 express, no coffee, no race; rides the way with the least time
//                 to the drop, as the button says it (`way.total`)
//   careful-lift  the same, but a lift is a ride like any other
//   beginner      as careful with people, and taps the first way on every stop
//   greedy        express, and whatever story option is worth most euros
//   nosy          the most special thing on every card
//   left          the first button, always
//   reader        reads the board, and the euros of a taxi (25 s each); takes the
//                 cheapest story button; the one par is set from
//   planner       careful, and says yes to an errand when the button's own time
//                 is inside the clock; turns back when it stops being; stays for
//                 more at the pin when that fits too. Never risks the parcel
//   yes           careful, but takes every errand and never turns back: what the
//                 side tracks do on their own, with no express and no story in it
//
// On a run with SIDE TRACKS (v4.0, `detours`) the others meet them too: careful,
// beginner, left and reader say no; greedy says yes, never turns back, and takes
// whatever is worth most at the pin; nosy says yes, turns back when the way is
// late, and presses the special button when it gets there.
//
// A bot reads what a person can: a sealed parcel has no time to its drop on the
// buttons, so the careful ones look for the line the sticker names.
import { ODDS } from '../js/cards.js';
import { ITEMS } from '../js/bag.js';

const least = (list, f) => list.map((x, i) => [f(x, i), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
const sells = o => /job gone/.test(`${o.stakes?.sure} ${o.stakes?.win} ${o.stakes?.lose}`);
const isLift = o => o.hop?.kind === 'taxi' || o.hop?.kind === 'bike';

// the plain sure option, the quickest of them; a card with none, the cheapest
const plain = c => least(c.options, o => (sells(o) ? 1e7 : 0) + (o.tier ? 1e6 : 0) + (o.stakes?.odds ? 1e6 : 0) + o.price + (/−€/.test(`${o.stakes?.sure}`) ? 1 : 0));

// the way with the least to go, by what the buttons say
const isBack = o => o.hop?.kind === 'back';
const quickest = (c, s, lifts) => {
  const ways = c.options.map((o, i) => ({ o, i })).filter(({ o }) => (lifts || !isLift(o)) && !isBack(o));
  if (ways.some(({ o }) => o.way?.total != null)) return ways[least(ways, ({ o }) => o.way?.total ?? 1e9)].i;
  const named = ways.find(({ o }) => o.hop?.line && o.hop.line.family === s.job?.sealed?.family);
  return (named || ways[0]).i;
};

// what a story option is worth in euros, on average (the deck's own numbers)
const dealt = s => s.pending.card.options.filter(o => !o.needs || o.needs === s.job?.cargo).slice(0, 3);
const euros = (e, s) => (e.sell || 0) + (e.cash || 0) + ((e.pay ?? 1) - 1) * (s.job?.fee || 0) * (s.job?.mult || 1);
const worth = (o, s) => { const p = o.risk ? Math.min(0.95, (ODDS[o.risk.odds] ?? 0.5) + (s.mods?.luck || 0)) : 0;
  return euros(o, s) + (o.risk ? p * euros(o.risk.win, s) + (1 - p) * euros(o.risk.lose, s) : 0); };

// the draft: the perks that buy time first (careful), or the euros (greedy)
const TIME = ['map', 'easy', 'thermos', 'pass', 'shoes', 'bike', 'umbrella', 'coin', 'number', 'charm',
  'mittens', 'vest', 'puffer', 'bags', 'trousers', 'hat', 'scarf'], CASH = ['number', 'hustle', 'charm', 'thermos', 'scarf', 'hat', 'mittens'];   // (v4.3) and HARD LIFE's layers
const draft = order => c => least(c.options, o => { const k = order.indexOf(o.perk); return k >= 0 ? k : o.perk ? 50 : 40; });

// a side track: the offer (no, yes, all of it), the way there, and the place
const side = { offer: c => c.state === 'detour', there: c => c.state === 'place', way: c => c.options.findIndex(isBack) };
const fitsNow = (c, s) => !c.options[quickest(c, s, false)].way?.late;
const planned = (c, s) => side.offer(c) ? (c.options[1].way.late ? 0 : 1)
  : side.there(c) ? (c.options[1].way.late ? 0 : 1)
    : c.kind === 'route' && side.way(c) >= 0 && !fitsNow(c, s) ? side.way(c) : null;
const pinWorth = (c, s) => { const p = o => ODDS[o.stakes?.odds] ?? 1, eur = xs => (xs || []).reduce((a, x) => a + (/^\+€(\d+)/.test(x) ? +x.slice(2) : /parcel gone/.test(x) ? -(s.job?.fee || 0) : 0), 0);
  return least(c.options, o => -(o.stakes?.odds ? p(o) * eur(o.stakes.win) + (1 - p(o)) * eur(o.stakes.lose) : eur(o.stakes?.sure))); };

// THE BAG (v5.0): the careful ones take the first thing, a plain job, and nothing from the kiosk but a coffee
const bagPlain = c => { const k = c.options.findIndex(o => o.coffee); return c.why === 'kiosk' ? (k >= 0 ? k : c.options.length - 1) : 0; };
// (v6.0) careful ones take the near box and the first thing at the door; greedy the big box and gold; the builders the biggest box
// that leaves them some room, and their colour at the door; the TALKER always asks
const roomy = c => { const fits = (o, k) => o?.way && !o.kiosk && o.way.total < k * o.limit; return fits(c.options[2], .85) ? 2 : fits(c.options[1], .92) ? 1 : 0; };
// a BUILDER has a colour: it takes things of it, takes the way that pays the bag while the clock allows, and says yes to a big job it can make
const wanted = colour => c => least(c.options, o => (o.thing ? (ITEMS[o.thing].c === colour ? 0 : ITEMS[o.thing].c === 'gold' ? 1 : 3) : o.coffee ? 0.5 : o.cash ? 2 : 4) + (o.cost || 0) / 100);
const payingWay = (c, s) => { const ways = c.options.map((o, i) => ({ o, i })).filter(({ o }) => !isLift(o) && !isBack(o) && !o.way?.late && (o.way?.total == null || o.way.total < 0.85 * Math.max(1, s.job.limit - (s.clock - s.job.startedAt)))), best = quickest(c, s, false);
  if (!ways.length || s.job?.sealed && !s.job.sealed.revealed) return best;
  return ways[least(ways, ({ o, i }) => -(o.bag || 0) * 60 + (o.way?.total ?? 1e6) / 60 + (i === best ? -1 : 0))].i; };

const careful = ({ lifts = false, route = null } = {}) => (c, s) =>
  c.kind === 'bag' ? bagPlain(c) : c.kind === 'plan' || c.kind === 'door' ? 0 :
  side.offer(c) || side.there(c) ? 0
    : c.kind === 'route' ? (route ? route(c, s) : quickest(c, s, lifts))
    : c.kind === 'perk' ? draft(TIME)(c)
    : c.fork ? least(s.fork, o => o.best)          // the nearer of the two
    : c.kind === 'halt' ? 0                         // find another way
    : plain(c);

export const BOTS = {
  careful: careful(),
  'careful-lift': careful({ lifts: true }),
  beginner: careful({ route: () => 0 }),
  planner: (c, s) => planned(c, s) ?? careful()(c, s),
  // careful with everything but the errands: always yes, never back, whatever is worth most at the pin
  yes: (c, s) => side.offer(c) ? 1 : side.there(c) ? pinWorth(c, s) : c.kind === 'route' ? quickest(c, s, false) : careful()(c, s),
  greedy: (c, s) => c.kind === 'bag' || c.kind === 'door' ? least(c.options, o => (o.tier === 'very' ? 0 : o.thing ? 1 : 2)) : c.kind === 'plan' ? 2 : side.offer(c) ? 1 : side.there(c) ? pinWorth(c, s) : c.kind === 'route' ? quickest(c, s, false)
    : c.kind === 'perk' ? draft(CASH)(c)
    : c.kind === 'story' ? least(dealt(s), o => -worth(o, s))
    : c.fork ? least(s.fork, o => -o.fee)
    : c.kind === 'halt' || c.rival ? 0 : 2,
  nosy: (c, s) => { if (c.kind === 'bag' && c.why === 'kiosk') return 0; if (side.offer(c)) return 1; if (side.there(c)) return 2; if (side.way(c) >= 0) return fitsNow(c, s) ? quickest(c, s, false) : side.way(c);
     const shiny = ['very', 'special'].map(t => c.options.findIndex(o => o.tier === t)).find(i => i >= 0);
    return shiny ?? (c.kind === 'route' ? quickest(c, s, false) : c.kind === 'halt' ? 0 : c.options.length - 1); },
  left: () => 0,
  talker: (c, s) => { const i = c.kind === 'door' ? c.options.findIndex(o => o.ask) : -1; return i >= 0 ? i : c.kind === 'plan' ? roomy(c) : careful()(c, s); },
  ...Object.fromEntries(['walk', 'ride', 'people', 'nerve'].map(k => [`build-${k}`, (c, s) => c.kind === 'bag' || c.kind === 'door' ? wanted(k)(c) : c.kind === 'plan' ? (c.options[1].kiosk && s.score > 25 ? 1 : roomy(c))
    : side.offer(c) || side.there(c) ? planned(c, s) : c.kind === 'route' ? (planned(c, s) ?? payingWay(c, s)) : k === 'nerve' && c.kind === 'story' ? least(dealt(s), o => -worth(o, s) - (o.risk ? 4 : 0)) : careful()(c, s)])),
  reader: c => c.kind === 'bag' ? bagPlain(c) : c.kind === 'plan' || c.kind === 'door' ? 0 : side.offer(c) || side.there(c) ? 0 : c.kind === 'route' && c.options[0].hop ? least(c.options, o => o.hop.total + Math.max(0, -(o.hop.cash || 0)) * 25)
    : c.kind === 'story' || c.kind === 'halt' ? least(c.options, o => o.price + (sells(o) ? 1e6 : 0)) : 0,
};

// One shift, played to its end. `J` is journey.js (so a gate can hand in the tree
// it measures); `watch` sees every card before the choice, `after` what it did.
export function play(J, net, run, seed, bot, { watch = null, after = null, max = 3000, ...opts } = {}) {
  const pick = typeof bot === 'function' ? bot : BOTS[bot], s = J.newRun(net, run, seed, opts), outs = []; let steps = 0;
  while (s.phase !== 'end' && steps++ < max) { const c = J.card(net, s); if (!c) break; watch?.(c, s); const i = pick(c, s), r = J.choose(net, s, i);
    if (r.error) throw new Error(`${run.id} ${seed}: ${r.error}`); outs.push(r); after?.(r, s, c, i); }
  return { s, steps, outs };
}
// Why a shift was lost: `strikes` (late drops) or `clock` (the shift ran out);
// null for one that was completed.
export const lossOf = s => s.failed ? 'strikes' : s.done >= s.target ? null : 'clock';
// a rung over many seeds: how many completed, how many lost to what
export function tally(shifts) { const t = { n: shifts.length, won: 0, clean: 0, strikes: 0, clock: 0, late: 0, drops: 0, scores: [] };
  for (const s of shifts) { const why = lossOf(s); if (why) t[why]++; else { t.won++; if (!s.late) t.clean++; t.scores.push(s.score); } t.late += s.late; t.drops += s.done; }
  t.scores.sort((a, b) => a - b); return t; }
