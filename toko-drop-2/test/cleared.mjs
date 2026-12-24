// cleared.mjs — the card of a cleared campaign room (js/cleared.js): the points to the next grade, what a clear
// changed, and the stamp's drawing. No page: the card on a screen is test/itch.cjs's.
import { readFileSync } from 'node:fs';
import { nextGrade, clearNews, splat } from '../js/cleared.js?v=196';
import { rooms as campaignRooms } from '../js/sim/director/campaign.js?v=196';
import { TUNING as T } from '../js/tuning.js?v=196';

let failed = 0, passed = 0;
const check = (what, ok, got = '') => { if (ok) passed++; else { failed++; console.log(`✘ ${what}${got !== '' ? ` (${got})` : ''}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const level = { duration: 30, tiers: { S: 10000, A: 8000, B: 6000, C: 4000 } }, room = (grade, value, more = {}) => ({ level, grade, value, ...more });

// the points to the next grade
check('a B says the points to an A', same(nextGrade(room('B', 6800)), { grade: 'A', need: 1200 }));
check('a D says the points to a C', same(nextGrade(room('D', 3000)), { grade: 'C', need: 1000 }));
check('an S has nothing above it', nextGrade(room('S', 20000)) === null);
check('a HARD room is held to its own lines', same(nextGrade({ ...room('C', 9000), hard: true, level: { ...level, tiersHard: { S: 40000, A: 30000, B: 20000, C: 8000 } } }), { grade: 'B', need: 11000 }));
// an F: what getting through would have been worth
check('an F under every line: through for a D, and the points to a C', same(nextGrade(room('F', 900)), { grade: 'C', need: 3100, pass: 'D' }));
check('an F whose points stood at a B: through for that B', same(nextGrade(room('F', 6500)), { grade: 'A', need: 1500, pass: 'B' }));
check('an F over the S line: through for the S, and nothing more to find', same(nextGrade(room('F', 12000)), { grade: null, need: 0, pass: 'S' }));
check('the week\'s broken chain says nothing: its points are not all in', nextGrade(room('F', 900, { week: { key: 'x' } })) === null);
check('no level, nothing to say', nextGrade({ grade: 'C', value: 5 }) === null && nextGrade(null) === null);

// what a clear changed
const all = campaignRooms(), last = all.findIndex((r) => r.world === 1) - 1, G = (grade, pts = 1000) => ({ grade, pts });
const news = (id, grade, value, before, more = {}) => clearNews({ id, grade, value, rooms: all, before, after: { ...before, [id]: G(grade, value) }, ...more });
{
  const n = news(all[0].id, 'C', 500, {});
  check('a first clear opens the next room', n.first && n.next?.id === all[1].id && n.next.opened && !n.next.newWorld, JSON.stringify(n));
  check('…and is no new best: there was none to beat', !n.newBest && n.from === null && n.best === null);
}
{
  const n = news(all[0].id, 'C', 500, { [all[0].id]: { grade: 'F', pts: null } });
  check('a clear after an F is a first clear', n.first && n.from === null && !n.newBest && n.next?.opened);
}
{
  const p = Object.fromEntries(all.slice(0, last).map((r) => [r.id, G('B')])), n = news(all[last].id, 'A', 500, p);
  check('a world\'s last room opens the next world', n.next?.opened && n.next.newWorld && n.next.world === 1, JSON.stringify(n.next));
}
{
  const p = { [all[0].id]: G('C', 5000), [all[1].id]: G('D') };
  const up = news(all[0].id, 'A', 9000, p), low = news(all[0].id, 'D', 100, p), more = news(all[0].id, 'C', 5001, p);
  check('a better grade says what it was', up.from === 'C' && up.newBest && !up.next.opened, JSON.stringify(up));
  check('a worse clear is neither, and says the best it is held against', !low.from && !low.newBest && same(low.best, G('C', 5000)));
  check('more points on the same grade is a new best alone', more.newBest && !more.from);
}
{
  const w0 = all.filter((r) => r.world === 0), p = Object.fromEntries(w0.slice(1).map((r) => [r.id, G('S')]));
  check('the S that makes a world all S crowns it', news(w0[0].id, 'S', 9, p).crown && !news(w0[0].id, 'A', 9, p).crown && !news(w0[0].id, 'S', 9, { ...p, [w0[0].id]: G('S', 5) }).crown);
}
{
  const p = Object.fromEntries(all.slice(0, -1).map((r) => [r.id, G('C')]));
  check('the campaign\'s last room has no next', news(all.at(-1).id, 'S', 9, p).next === null);
  // HARD PAIN: the next room is open only if the normal route has it too
  check('HARD PAIN: no NEXT into a room the normal route has not cleared', news(all[0].id, 'C', 9, {}, { normal: { [all[0].id]: G('C') } }).next === null);
  check('…and NEXT where it has', news(all[0].id, 'C', 9, {}, { normal: { [all[0].id]: G('C'), [all[1].id]: G('C') } }).next?.opened === true);
  check('every room open (?unlock=all): NEXT, and nothing said to be new', (() => { const n = news(all[9].id, 'C', 9, {}, { all: true }); return n.next?.id === all[10].id && !n.next.opened && !n.next.newWorld; })());
}

// the stamp
const C = T.cleared, order = ['D', 'C', 'B', 'A', 'S'];
for (const g of order) {
  const a = splat(g), [w, h] = C.box;
  check(`${g}: the same splat every time`, same(a, splat(g)));
  check(`${g}: all of it inside its box`, [...a.beads, ...a.drops].every((d) => d.x - d.r > 0 && d.x + d.r < w && d.y - d.r > 0 && d.y + d.r < h) && !/NaN/.test(a.paths.join()));
}
const drops = order.map((g) => splat(g).drops.length), rises = (l) => l.every((v, i) => !i || v > l[i - 1]);
check('a better grade throws more goo, lands harder and plays more notes', rises(drops) && rises(order.map((g) => C.shake[g])) && rises(order.map((g) => C.sound.notes[g].length)), drops.join(' '));
check('the landing is over within half a second', C.drop + C.spread <= 0.5);
check('the room has let go before the card comes', C.release.after + C.release.over < T.flow.deathBeat);
// said in all three languages
const ui = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
for (const k of ['newRoom', 'newWorld', 'topGrade', 'partPlay', 'partTime', 'partHits', 'toPass']) check(`"${k}" is in the three languages`, (ui.match(new RegExp(`\\b${k}: '`, 'g')) ?? []).length === 3);

console.log(failed ? `\n✗ cleared: ${failed} failed, ${passed} passed` : `✔ cleared: ${passed} checks`);
process.exit(failed ? 1 : 0);
