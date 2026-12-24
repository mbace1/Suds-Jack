// closing.mjs — v195: where the floor has closed off, what the view is told of it (js/render/closing.js), and that being
// told it changes nothing in the run.
import { TUNING as T } from '../js/tuning.js?v=197';
import { createWorld, step } from '../js/sim/world.js?v=197';
import { startTrial, endTrial, squeezeStep } from '../js/sim/challenge.js?v=197';
import { start as startShift, step as shiftStep } from '../js/sim/floorshift.js?v=197';
import { closing, closedBox } from '../js/render/closing.js?v=197';
import { readFileSync, readdirSync } from 'node:fs';
import { levelMoves } from '../js/sim/shape.js?v=197';

let passed = 0, failed = 0;
const check = (name, ok, more = '') => { if (ok) passed++; else { failed++; console.log(`✗ ${name}${more ? ` — ${more}` : ''}`); } };
const IDLE = { mx: 0, mz: 0, ax: 1, az: 0, aim: false, fire: false, dash: false }, dt = T.sim.dt, C = T.closing;
const quiet = (w) => { w.director = { step() {} }; w.gels.length = 0; w.hero.invinc = 1e9; w.hero.mercy = 1e9; return w; };

// the walls closing in and going back out, in each of the worlds that squeeze
const squeezers = T.worlds.list.map((W, i) => [W, i + 1]).filter(([W]) => W.squeeze);
check('three worlds squeeze', squeezers.length === 3, squeezers.map(([W]) => W.id).join());
for (const [W, n] of squeezers) {
  check(`${W.id} has an edge of its own`, !!C.styles[W.id] && !C.styles[W.id].cut);
  const w = quiet(createWorld({ seed: 3, world: n }));
  w.squeeze = null; w.ch = null;
  const full = { hx: w.hx, hz: w.hz }, S = T.waves.trial.squeeze;
  let c = closing(w, full, T);
  check(`${W.id}: at rest nothing shows and the rail is lit`, c.sink === 0 && c.mark === 0 && c.old === 1 && !closedBox(w, full.hx, full.hz));
  startTrial(w, 'combo', w.rng);
  const run = (each) => { let last = { ...closing(w, full, T) }, jump = 0; for (let i = 0; i < 600; i++) { squeezeStep(w, dt); const now = { ...closing(w, full, T) }; jump = Math.max(jump, Math.abs(now.sink - last.sink), Math.abs(now.old - last.old)); each(now, w.squeeze); last = now; if (!w.squeeze || w.squeeze.phase === 'hold') break; } return jump; };
  let warned = 0, early = 0, lastK = 0, back = false;
  const j1 = run((k, Z) => { if (Z?.phase === 'warn') { if (k.mark > 0.9) warned += dt; if (k.sink > 0 || k.old < 1) early++; if (k.k < lastK) back = true; lastK = k.k; } });
  check(`${W.id}: the coming line stands most of the warning`, warned > S.warn - C.next.fade - 0.1, `${warned.toFixed(2)} s`);
  check(`${W.id}: … its dashes only ever close up, and are closed as the walls set off`, !back && lastK > 0.97, `${lastK}`);
  check(`${W.id}: … and the old edge, still the wall, is not dimmed before they do`, early === 0);
  c = closing(w, full, T);
  check(`${W.id}: closed in, the floor past the walls is down and the old rail faint`, c.sink === 1 && c.old === C.old.left && c.mark === 0);
  check(`${W.id}: … and what lies out there has nothing under it`, closedBox(w, full.hx, full.hz)?.sdf(full.hx, 0) > 1 && closedBox(w, full.hx, full.hz).sdf(0, 0) < 0);
  endTrial(w, false);
  const j2 = run(() => {});
  c = closing(w, full, T);
  check(`${W.id}: open again, all of it is back`, !w.squeeze && c.sink === 0 && c.old === 1 && !closedBox(w, full.hx, full.hz));
  check(`${W.id}: nothing jumps on the way`, Math.max(j1, j2) < 0.12, `${j1.toFixed(3)} ${j2.toFixed(3)}`);
}

// a world's floor that moves for a wave: the line stands on the shape it will be
for (const [W, n] of T.worlds.list.map((x, i) => [x, i + 1]).filter(([x]) => x.shift)) {
  check(`${W.id} (a floor that moves) has an edge of its own`, !!C.styles[W.id]);
  const w = quiet(createWorld({ seed: 3, world: n })); w.squeeze = null; w.ch = null;
  const full = { hx: w.hx, hz: w.hz };
  startShift(w, W.shift);
  let next = null, warned = false;
  while (w.shift.phase === 'warn') { const c = closing(w, full, T); if (c.mark === 1) { warned = true; next = c.next; } shiftStep(w, dt); }
  while (w.shift.t < T.worlds.shift.close) shiftStep(w, dt);
  let off = 0;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, x = Math.cos(a) * full.hx * 0.6, z = Math.sin(a) * full.hz * 0.6; off = Math.max(off, Math.abs(next.sdf(x, z) - w.region.sdf(x, z))); }
  check(`${W.id}: warned, and the line stands where the floor's edge comes to`, warned && off < 0.1, off.toFixed(3));
  const c = closing(w, full, T);
  check(`${W.id}: then the old rail is faint and the floor down`, Math.abs(c.old - C.old.left) < 1e-9 && c.sink === 1 && c.mark === 0);
}

// the campaign's rooms: any whose floor moves has an edge to wear, and one that goes in jumps is marked ahead of each
const rooms = readdirSync(new URL('../levels/', import.meta.url)).filter((f) => f.endsWith('.json') && !/daily|weekly/.test(f)).map((f) => JSON.parse(readFileSync(new URL(`../levels/${f}`, import.meta.url)))), moving = rooms.filter((L) => levelMoves(L));
check('rooms whose floor moves are found', moving.length >= 3, moving.map((L) => L.id).join());
for (const L of moving) {
  const w = createWorld({ seed: 1, mode: 'campaign', room: { level: L, id: L.id, world: 0, turn: false } });
  const full = { hx: w.hx, hz: w.hz };
  check(`${L.id}: it has a region and an edge`, !!w.region && w.ch.moving && !!C.styles.grid);
  const P = L.arena.shapes[0].pulse, edge = () => w.region.sdf(full.hx, 0);
  let jumps = 0, told = 0, wrong = 0, was = edge(), said = null;
  for (let i = 0; i < 40 / dt && !w.over; i++) {
    const c = closing(w, full, T); said = c.mark >= 1 && c.k > 0.9 ? c.next.sdf(full.hx, 0) : null;
    step(w, IDLE); w.hero.lives = 9; w.hero.mercy = 9;
    const now = edge();
    if (now > was + 0.5) { jumps++; if (said != null) { told++; if (Math.abs(said - now) > 1e-6) wrong++; } }
    was = now;
  }
  if (P?.steps) check(`${L.id}: each of its jumps is marked first, where it lands`, jumps > 2 && told === jumps && !wrong, `${jumps} jumps, ${told} told, ${wrong} wrong`);
  else check(`${L.id}: it moves all the time, so nothing is marked`, said === null && jumps === 0);
}

// reading it changes nothing: two runs of one seed, one of them read every step
{
  const a = createWorld({ seed: 11, world: 4 }), b = createWorld({ seed: 11, world: 4 }), full = { hx: a.hx, hz: a.hz };
  for (let i = 0; i < 20 / dt; i++) { step(a, IDLE); step(b, IDLE); closing(b, full, T); closedBox(b, full.hx, full.hz); }
  const said = (w) => JSON.stringify([w.score, w.kills, w.hx, w.hz, w.hero.x, w.hero.z, w.gels.map((g) => [g.kind, g.x, g.z, g.hp]), w.bullets.length]);
  check('the view reads the run and never moves it', said(a) === said(b));
}

console.log(failed ? `\n✗ closing: ${failed} failed, ${passed} passed` : `✔ closing: ${passed} checks`);
process.exit(failed ? 1 : 0);
