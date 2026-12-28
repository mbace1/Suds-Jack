// THE PACHINKO BOARDS: one for each vault, so the aim that opened the last door
// does not open the next. Every one keeps the machine's own rail, lane, valve
// and dividers, and asks a different question of the lever:
//
//   old    a soft pull finds START in the middle (classic/layout.js, untouched)
//   ribs   START is far to the right, the flap to the left
//   well   START is at the bottom of a well, and only the middle falls in
//   cart   START rides from side to side, and you follow it
//   hoard  a START on each side of a wide gold JACKPOT
//
// The rules of a board (see board.js): a gap is a PASS (FACE.CLEAR) or it is
// shut, never between; a fence of nails slopes 30 degrees or more.
import { Board, BOARD, seg, buildGrid } from '../board.js?v=11';
import { buildPajatso, FACE } from '../classic/layout.js?v=11';

const { C, R } = BOARD, { PIN_R, CLEAR, COIN_R } = FACE;
const PASS = CLEAR + 2 * PIN_R + 0.1, WALL = { kind: 'window', e: 0.25 };
// the housing of the screen, about its own middle: it sheds both ways
export const HOUSE = [[-7.6, -3.6], [-7.6, 3.0], [-3, 5.4], [0, 6.2], [3, 5.4], [7.6, 3.0], [7.6, -3.6], [0, -5.6]];

export const BOARDS = {
  ribs: {
    screen: [-3.5, 66.5], hint: ['<b>Hard</b> for START', '<b>Soft</b> for the flap'],
    start: [[17.5, 52.5]],
    cups: [['half', -16, 56], ['one', -8.5, 53], ['potti', 0.5, 51], ['half', 9, 52], ['x3', 25.8, 47]],
    flap: [-25, -9, 42],
    ways: [[28.8, 65, 25.2, 60.6]],
    plates: [[30, 41.4, 9, 33.5]], mills: [[11, 65]],
  },
  well: {
    screen: [-13.5, 58], hint: ['<b>Middle</b> for START', '<b>A bit harder</b> for the flap'],
    start: [[6, 41]],
    cups: [['half', -22.5, 47], ['one', -14, 47], ['one', -1.5, 60], ['one', 6, 58], ['potti', 13.5, 60], ['half', 19.5, 53]],
    flap: [13, 24, 41],
    ways: [[-5, 49.2, 4.2, 42.5]],
    plates: [[-27, 40.6, -12, 34.5]], mills: [[12.5, 52]],
  },
  cart: {
    screen: [1.5, 40.5], hint: ['<b>Aim ahead</b> of START as it rides', '<b>Hard</b> for the flap'], wobble: 0.9,
    start: [[1.5, 54]], ride: { x0: -16, x1: 13, period: 10 }, perLevel: 3,
    cups: [['potti', -20.5, 46], ['one', -13, 43], ['one', 14, 43]],
    flap: [22, 29.6, 41], ways: [], plates: [[-27, 38.8, -14, 32.5], [19.2, 48.5, 21, 41]], mills: [], top: 99,
  },
  hoard: {
    screen: [1.5, 69], hint: ['<b>Past the middle</b> for START', '<b>Middle</b> for the 20 and the flap'],
    start: [[-20.6, 51], [18.5, 54]],
    cups: [['potti', 1.5, 55, 3.1], ['one', -7, 52], ['x3', 11.5, 52], ['half', -14.2, 55], ['half', 25.8, 47]],
    flap: [3, 19, 41],
    ways: [[28.8, 65.5, 25.4, 61.2]],
    plates: [[-27, 41.7, -13, 35], [30, 42, 16, 35]], mills: [[-9, 60.5], [12, 60.5]],
  },
};

export function buildBoard(id, mods) {
  const S = BOARDS[id]; if (S.wobble) mods = { ...mods, wobble: S.wobble };
  const shell = buildPajatso({ nails: false }), pins = [], pockets = shell.pockets.filter(p => p.pot != null);
  const segs = shell.segs.filter(g => ['rail', 'wall', 'guide', 'lanefloor', 'valve', 'divider'].includes(g.kind));
  const pin = (x, y, tag) => pins.push({ x, y, r: PIN_R, e: 0.5, tag }), windmills = (S.mills ?? []).map(([x, y]) => ({ x, y, r: 1.7, w: 0, a: 0 }));
  const box = (x, y, w, d, to) => { to.push(seg(x - w / 2, y, x - w / 2, y - d, WALL), seg(x + w / 2, y, x + w / 2, y - d, WALL), seg(x - w / 2, y - d, x + w / 2, y - d, { ...WALL, e: 0.1 })); };
  const cup = (o, to = segs) => { const p = { kind: 'cup', depth: 2.6, chimney: 0, chute: 'C', open: true, flash: 0, hits: 0, ...o }; pockets.unshift(p); box(p.x, p.y, p.w, p.depth, to); return p; };

  const movers = [];
  S.start.forEach(([x, y], i) => {
    const p = cup({ id: i ? `start${i + 1}` : 'start', pay: 'start', x, y, w: S.ride ? 4.6 : 3 }, S.ride ? movers : segs);
    // the life nails, a pass apart over a still START; a riding one has none
    if (!S.ride) for (const s of [-1, 1]) pin(x + s * (CLEAR / 2 + PIN_R), y + 1.5, 'life');
    else p.ride = S.ride;
  });
  S.cups.forEach(([pay, x, y, w], i) => {
    cup({ id: `w${i}`, pay, x, y, w: w ?? (pay === 'potti' ? 2.7 : 2.9), depth: 3, window: i });
    if (pay === 'potti' && !w) pin(x, y + Math.sqrt((CLEAR + PIN_R + 0.1) ** 2 - 1.35 ** 2), 'guard');
  });
  { const [x0, x1, y] = S.flap; pockets.push({ id: 'attacker', kind: 'attacker', pay: 'attacker', x: (x0 + x1) / 2, y, w: x1 - x0, depth: 2.2, chimney: 0, chute: 'R', open: false, flash: 0, hits: 0 }); }
  const [hx, hy] = S.screen; HOUSE.forEach(([x, y], i) => { const [u, v] = HOUSE[(i + 1) % HOUSE.length]; segs.push(seg(hx + x, hy + y, hx + u, hy + v, { kind: 'frame', e: 0.3, mu: 0.05 })); });
  for (const [a, b, c, d] of S.plates) segs.push(seg(a, b, c, d, { kind: 'deflector', e: 0.25, mu: 0.08 }));
  for (const [a, b, c, d] of S.ways) { const n = Math.round(Math.hypot(c - a, d - b) / 1.25); for (let i = 0; i <= n; i++) pin(a + (c - a) * i / n, b + (d - b) * i / n, 'way'); }

  // the field: a staggered lattice, less every nail that would make a well
  const solid = segs.filter(g => g.kind !== 'rail' && g.kind !== 'guide'), far = (x, y, g) => { const dx = g.bx - g.ax, dy = g.by - g.ay, t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (y - g.ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - g.ax - dx * t, y - g.ay - dy * t); };
  const fixed = [...pins], Rin = shell.Rin, fl = S.flap; let row = 0;
  for (let y = 42; y < 77; y += 3.8, row++) for (let x = -24 + (row % 2 ? 2.6 : 0); x <= 28; x += 5.2) {
    if (y > C.y ? Math.hypot(x - C.x, y - C.y) > Rin - PASS : x < -Rin + PASS || x > R - PASS) continue;
    if (Math.abs(Math.sin(x * 12.9898 + y * 78.233 + id.length) * 43758.5453) % 1 < 0.1) continue;
    if (fixed.some(q => Math.hypot(q.x - x, q.y - y) < PASS) || solid.some(g => far(x, y, g) < CLEAR + PIN_R + 0.1)) continue;
    if (windmills.some(w => Math.hypot(w.x - x, w.y - y) < w.r + PIN_R + CLEAR + 0.1)) continue;
    if (Math.abs(x - hx) < 8 && y > hy - 6 && y < hy + 7) continue;
    if (x > fl[0] - 1 && x < fl[1] + 1 && y < fl[2] + PASS && y > fl[2] - 3) continue;
    if (S.ride && y < S.start[0][1] + CLEAR + 1 && y > S.start[0][1] - 2.6 - CLEAR - 1) continue;
    if (y < (S.top ?? 0)) continue;
    pin(x, y, 'field');
  }
  const byId = Object.fromEntries(pockets.map(p => [p.id, p])), L = { pins, segs, windmills, pockets, byId, movers, warp: shell.warp, tip: shell.tip, Rin, columns: shell.columns, mods, coinR: COIN_R, board: id, screen: S.screen, ride: S.ride, perLevel: S.perLevel, hint: S.hint };
  L.grid = buildGrid(L);
  return L;
}

// where a riding START is, and its walls with it
// (a steady ride with soft turns: a sine would dwell at the ends, and a stream
// held there would never have to follow it)
export const rideAt = (r, t) => { const u = -Math.cos(t / r.period * Math.PI * 2); return (r.x0 + r.x1) / 2 + (r.x1 - r.x0) / 2 * (0.75 * Math.asin(u) * 2 / Math.PI + 0.25 * u); };
export class RideBoard extends Board {
  step(dt) {
    const L = this.L; if (L.ride) { const p = L.byId.start, d = rideAt(L.ride, this.t) - p.x; p.x += d; for (const s of L.movers) { s.ax += d; s.bx += d; } }
    super.step(dt);
  }
  collideStatic(c) { super.collideStatic(c); if (this.L.ride && Math.abs(c.y - this.L.byId.start.y) < 6) for (const s of this.L.movers) this.hitSeg(c, s); }
}
