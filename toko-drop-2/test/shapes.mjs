// shapes.mjs — v197: a wave has a shape and a side (sim/director/shapes.js), and the worlds' own gels act sooner.
import { TUNING as T } from '../js/tuning.js?v=199';
import { createWorld, step, api } from '../js/sim/world.js?v=199';
import { shapeFor, wallAt } from '../js/sim/director/shapes.js?v=199';
import { trialFor } from '../js/sim/challenge.js?v=199';
import { makeRng } from '../js/sim/rng.js?v=199';

let passed = 0, failed = 0;
const check = (name, ok, got = '') => { if (ok) passed++; else { failed++; console.log(`✗ ${name}${got !== '' ? ` (${got})` : ''}`); } };
const S = T.waves.shapes, IDLE = { mx: 0, mz: 0, ax: 1, az: 0, aim: false, fire: false, dash: false };
// every wave of a world as it is laid out: play stands still, everything that has landed is popped the next step
const waves = (world, seed, mode = 'arcade', shape) => {
  const w = createWorld({ seed, mode, world, shape }), out = []; let last = 0;
  for (let i = 0; i < 60 * 200 && w.world === world && out.length < 8; i++) {
    w.hero.invinc = 9; step(w, IDLE);
    if (w.wave !== last) { last = w.wave; const d = w.dir; out.push({ n: w.wave - (world - 1) * 8, wave: w.wave, kind: d.kind, shape: d.shape, side: d.lastSide, turn: d.turn, q: d.queue.map((s) => ({ ...s })), landed: w.gels.filter((g) => g.alive && g.t < 0.1).map((g) => [g.x, g.z]), big: w.gels.some((g) => g.size === 4 && g.maxHp === 18), trial: !!trialFor(w.wave, w.seed, world), shift: !!w.shift, cap: d.liveCap, hx: w.hx, hz: w.hz }); }
    for (const g of w.gels) if (g.alive && !g.isBoss) api.kill(w, g, 'env');
    if (w.wave - (world - 1) * 8 === 8) break;
  }
  return out;
};
const f = { cx: 0, cz: 0, hx: 10, hz: 6 };
check('the four walls', [0, 1, 2, 3].map((s) => wallAt(f, s, 0.5, 1).map((v) => +v.toFixed(2) + 0).join()).join(' ') === '9,0 0,5 -9,0 0,-5');
check('world 1 teaches flood, pincer and line on waves 3, 4 and 6, whatever the seed', [1, 2, 3].every((seed) => { const W = waves(1, seed); return W.map((w) => w.shape ?? '-').join() === '-,-,flood,pincer,-,line,-,-'; }), waves(1, 1).map((w) => w.shape ?? '-').join());
check('and its second wave still brings the big cube', waves(1, 4)[1].q.some((s) => s.kind === 'yela' && s.size === 4 && s.hp === 18) || waves(1, 4)[1].big);
{ let last = null, same = 0, r = makeRng(5), n = { flood: 0, pincer: 0, line: 0 }; for (let i = 0; i < 600; i++) { const s = shapeFor(4, 3, last, r); if (s === last) same++; n[s]++; last = s; } check('past world 1 no shape comes twice in a row, and each comes about as often', same === 0 && Object.values(n).every((v) => v > 150), JSON.stringify(n)); }
const all = []; for (const world of [2, 3, 4, 5, 6, 7, 8, 9]) for (const seed of [1, 2]) for (const shape of ['landscape', 'portrait']) all.push(...waves(world, seed, 'arcade', shape));
const shaped = all.filter((w) => w.shape);
check('most waves past the first have a shape', shaped.length > all.length * 0.4, `${shaped.length} of ${all.length}`);
check('never a boss wave, a wave with a goal of its own, or one whose floor moves', shaped.every((w) => w.kind !== 'boss' && !w.trial && !w.shift));
check('what a shape brings has a wall, a place along it and a step in from it', shaped.every((w) => w.q.filter((s) => s.at).every(({ at: [side, u, inset] }) => side >= 0 && side < 4 && u >= 0 && u <= 1 && inset >= 1 && inset < 4)));
check('a flood is one kind along one wall', shaped.filter((w) => w.shape === 'flood').every((w) => { const a = w.q.filter((s) => s.at); return new Set(a.map((s) => s.kind)).size === 1 && new Set(a.map((s) => s.at[0])).size === 1 && a.length >= 8; }));
check('a pincer is two walls across from each other', shaped.filter((w) => w.shape === 'pincer').every((w) => { const a = w.q.filter((s) => s.at), one = a.filter((s) => s.at[0] === w.side).length; return one * 2 === a.length && a.every((s) => (s.at[0] - w.side) % 2 === 0); }));
check('a line\'s shooters are all one kind, evenly along the wall, and the wave has no others', shaped.filter((w) => w.shape === 'line').every((w) => { const g = w.q.filter((s) => s.shooter && s.size !== 5); return g.length >= 2 && g.length <= 5 && new Set(g.map((s) => s.kind)).size === 1 && g.every((s) => s.at); }));
check('small bodies never fire', shaped.every((w) => w.q.filter((s) => s.at && !s.shooter).every((s) => s.size === 1 && T.sizes.mites.includes(s.kind))));
check('nothing in a shape splits into more', Object.values(S.of).every((z) => z.kinds.every((k) => !T.species[k].children)));
check('the queue stays in the order it is due', shaped.every((w) => { const a = w.q.filter((s) => s.at).map((s) => s.delay); return a.every((v, i) => !i || v >= a[i - 1]); }));
{ const turns = []; for (let i = 1; i < all.length; i++) if (all[i].n > 1 && all[i].n < 8) { const t = Math.abs(all[i].turn - all[i - 1].turn) / (Math.PI * 2), u = Math.min(t, 1 - t); turns.push(u); } check('every wave opens at least 0.3 of the way round from the last', turns.every((u) => u >= S.turn[0] - 1e-9), Math.min(...turns).toFixed(2)); }
{ const a = waves(4, 9), b = waves(4, 9); check('the same seed brings the same waves', JSON.stringify(a) === JSON.stringify(b)); }
{ S.on = false; const w = waves(4, 9); S.on = true; check('off, there is no shape and no turn', w.every((x) => !x.shape && x.turn === undefined && !x.q.some((s) => s.at))); }
// where they land: on that wall of the floor the hero can see, a stride from it, and never on top of the hero
{ const w = createWorld({ seed: 7, mode: 'arcade', world: 1 }); let far = 0, close = 99, n = 0, side = 0; const seen = new Set();
  for (let i = 0; i < 60 * 80 && w.wave < 5; i++) { w.hero.invinc = 9; step(w, IDLE); for (const g of w.gels) { if (!seen.has(g.id) && w.wave === 3 && g.size === 1) { n++; close = Math.min(close, Math.hypot(g.x - w.hero.x, g.z - w.hero.z)); side = w.dir.lastSide; const e = side % 2 ? w.hz - Math.abs(g.z) : w.hx - Math.abs(g.x); far = Math.max(far, e); } seen.add(g.id); } if (w.wave !== 3) for (const g of w.gels) if (g.alive) api.kill(w, g, 'env'); if (w.wave === 3 && w.dir.waveT > 6) for (const g of w.gels) if (g.alive) api.kill(w, g, 'env'); }
  check('a flood lands along its wall, clear of the hero', n >= 12 && far < 2.6 && close > T.fairSpawn.clear, `${n} bodies, ${far.toFixed(1)} m in at most, ${close.toFixed(1)} m from the hero`); }
// ── the gels ──
const one = (kind, mode = 'arcade') => { const w = createWorld({ seed: 3, mode: 'arcade', world: 5 }); w.director = { step() {} }; w.gels.length = 0; w.posts.length = 0; if (mode !== 'arcade') w.mode = mode; w.hero.invinc = 1e9; w.hero.x = w.hero.px = 8; const g = api.spawn(w, kind, -6, 0, { appear: false }); g.hp = g.maxHp = 1e6; return [w, g]; };
{ const first = (mode) => { const [w, g] = one('steama', mode); for (let i = 1; i < 600; i++) { step(w, IDLE); if (w.events.some((e) => e.type === 'vent' && e.id === g.id)) return i / 60; } return 99; }; const a = first('arcade'), c = first('campaign'); check('STEAMA vents within 2.7 s of landing in ARCADE, and as before in a room', a < 2.75 && c > 3.5, `${a} ${c}`); }
check('SKATA lines up on you every second bounce, GLOWA bites from further, PURP\'s brood stops at 8', T.species.skata.reaimArcade === 2 && T.species.glowa.bite.reach > T.species.glowa.bite.range && T.species.purp.children.cap === 8);
{ const w = createWorld({ seed: 3, mode: 'arcade', world: 6 }); w.director = { step() {} }; w.dir.childCap = 99; w.gels.length = 0; const g = api.spawn(w, 'purp', 0, 5, { appear: false, intervalMult: 0.4 }); api.kill(w, g, 'env'); const n = w.gels.filter((x) => x.kind === T.species.purp.children.kind).length; check('…and it does', n === 8, n); }
console.log(failed ? `✗ shapes: ${failed} failed, ${passed} passed` : `✔ shapes: ${passed} checks`);
process.exit(failed ? 1 : 0);
