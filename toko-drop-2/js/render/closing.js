// closing.js — v195: where the floor has closed off, what the view shows of it.
//
// Three things take floor away while you stand on it: a world's walls closing
// in for its challenge (sim/challenge.js `squeeze`), a world's floor that moves
// for a wave (sim/floorshift.js), and a campaign room whose floor moves
// (sim/shape.js). The wall that stops you moved, and the brightest line on the
// screen was still the set's own rail at the old size. This reads the sim (it
// never writes it) and says, for this frame:
//
//   sink   0 the floor past the walls is level with yours … 1 it is down
//   mark   how plainly the line of where the walls are GOING shows (0 none)
//   k      0 … 1 how far through its warning that is: the line's dashes fill in
//   old    how much of its light the set's own rail keeps (1 all of it)
//   next   the shape the floor is about to be, where it is not a plain box
//
// Drawn by render/floor.js, the set's rail by render/scenery.js `edgeK`. Every
// number is TUNING.closing.
import { shapeAt } from '../sim/floorshift.js?v=205';
import { levelShape, KIND } from '../sim/shape.js?v=205';

const cl = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k;
const out = { sink: 0, mark: 0, k: 0, old: 1, next: null };

// `w` the world, `full` the floor as it was built ({ hx, hz }), `T` the tuning
export function closing(w, full, T) {
  const C = T.closing, R = out;
  R.sink = R.mark = R.k = 0; R.old = 1; R.next = null;
  if (!w || !full) return R;

  // the walls closing in, and going back out
  const Z = w.squeeze, S = T.waves.trial.squeeze;
  if (Z) {
    const u = cl(Z.t / (Z.phase === 'warn' ? S.warn : S.move));
    if (Z.phase === 'hold') { R.sink = 1; R.old = C.old.left; }
    else if (!Z.back) {
      R.mark = Z.phase === 'warn' ? cl(Z.t / C.next.fade) : 1; R.k = Z.phase === 'warn' ? u : 1;
      if (Z.phase === 'move') { R.sink = 1 - (1 - u) * (1 - u); R.old = mix(1, C.old.left, cl(u * 3)); }
    } else if (Z.phase === 'warn') { R.sink = 1 - C.rise * u * u * (3 - 2 * u); R.old = mix(C.old.left, C.old.coming, u); }   // it is coming back: it lifts, and the rail it goes out to wakes
    else { R.sink = (1 - C.rise) * (1 - u); R.old = mix(C.old.coming, 1, u * u); }
  }

  // a world's floor that moves for a wave
  const M = w.shift;
  if (M) {
    const Q = T.worlds.shift;
    if (M.phase === 'warn') { R.mark = cl(M.t / C.next.fade); R.k = cl(M.t / Q.warn); R.next = shapeAt(M.box, M.spec, Q.close); }
    else {
      const u = cl(M.t / Q.close);
      if (u < 1) { R.mark = 1 - u; R.k = 1; R.next = shapeAt(M.box, M.spec, Q.close); }
      R.sink = Math.max(R.sink, cl(u * 1.5)); R.old = Math.min(R.old, mix(1, C.old.left, cl(u * 3)));
    }
  }

  // a room: its floor moves on the room's own clock. One that goes in JUMPS has no warning in the sim, but the
  // clock says when the next is: its line is drawn `lead` s ahead
  else if (w.room && w.region) {
    const sh = w.region.shape;
    if (w.ch?.moving) {
      R.sink = 1;
      if (sh.kind === KIND.RECT && (sh.halfX < full.hx - 0.05 || sh.halfZ < full.hz - 0.05)) R.old = C.old.left;   // (a round floor never reached the set's rail)
      const L = w.room.level, P = !w.ch.tide && L.arena.shapes.length === 1 ? L.arena.shapes[0].pulse : null;
      if (P?.steps && P.mode !== 'breathe') {
        const each = P.period / P.steps, n = Math.floor(w.ch.t / each + 1e-9), left = (n + 1) * each - w.ch.t;
        if (n < P.steps && left < C.next.lead) { R.k = 1 - left / C.next.lead; R.mark = cl((C.next.lead - left) / C.next.fade); R.next = levelShape(L, !!w.room.turn, (n + 1) * each + 1e-3); }
      }
    }
  }
  return R;
}

// how far past the floor's edge a point is, where the walls stand in from where the floor was built (null: they do not)
const _box = { hx: 0, hz: 0, sdf(x, z) { return Math.max(Math.abs(x) - this.hx, Math.abs(z) - this.hz); } };
export function closedBox(w, hx, hz) {
  if (w.hx > hx - 0.05 && w.hz > hz - 0.05) return null;
  _box.hx = w.hx; _box.hz = w.hz;
  return _box;
}

// what lies FLAT on the floor and is drawn on its own (a slime trail, a hazard's pool, the flotsam): 1 on the floor as
// it stands, down to TUNING.closing.lie past its edge, where the floor went down with it. `setUnder` once a frame; a
// box, and a disc for a round floor
export const under = { hx: 1e4, hz: 1e4, x: 0, z: 0, r: 1e4, lie: 1 };
export function setUnder(w, full, T) {
  const U = under, sh = w?.region?.shape, shut = w && closedBox(w, full.hx, full.hz);
  U.hx = shut ? w.hx : 1e4; U.hz = shut ? w.hz : 1e4; U.x = U.z = 0; U.r = 1e4; U.lie = T.closing.lie;
  if (sh?.kind === KIND.RECT) { U.hx = Math.min(U.hx, sh.halfX); U.hz = Math.min(U.hz, sh.halfZ); }
  else if (sh?.kind === KIND.CIRCLE) { U.x = sh.cx; U.z = sh.cz; U.r = sh.r; }
}
export function onFloor(x, z) {
  const U = under, d = Math.max(Math.abs(x) - U.hx, Math.abs(z) - U.hz, Math.hypot(x - U.x, z - U.z) - U.r);
  return d <= 0 ? 1 : mix(1, U.lie, cl(d / 0.4));
}
