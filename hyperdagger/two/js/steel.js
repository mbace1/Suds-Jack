// two/steel.js — season 3's sculpts, made here instead of baked: a truck is a sum of
// boxes, written into the same byte volume the skulls use. So a bite out of a deck is
// a bite the picture, the shadow and your feet all read from one place.
// Local axes: x right, y up, z BACK (a truck drives towards -z).
import * as M from './exact.js';
import { Volume } from './volume.js';

/** half: the box physics sees. top: how high the deck is over its middle. slots: copies that can be on the road at once. */
export const STEEL = {
  flat: { half: [1.7, .6, 4.5], mass: 1, slots: 8, hold: 1 },
  box: { half: [1.7, 1.75, 5], mass: 1.7, slots: 6, hold: 1.1, tunnel: { y: .2, r: 1.22 } },
  wide: { half: [3.2, .6, 6.5], mass: 2.6, slots: 2, hold: 1.35 },
  tug: { half: [1.45, .6, 3.2], mass: .7, slots: 7, hold: .85 },
  sign: { half: [3.2, .2, 1.4], mass: .8, slots: 3, hold: 1 },
};
export const PLATES = Object.keys(STEEL);
const CELL = .125, BAND = 4;

const rbox = (x, y, z, a, b, c, r) => { x = Math.abs(x) - a + r; y = Math.abs(y) - b + r; z = Math.abs(z) - c + r; const X = Math.max(x, 0), Y = Math.max(y, 0), Z = Math.max(z, 0); return Math.sqrt(X * X + Y * Y + Z * Z) + Math.min(Math.max(x, y, z), 0) - r; };
const pod = (x, y, z, px, py, pz, l, r) => { x = Math.abs(x) - px; y -= py; z = Math.abs(z) - pz; z = Math.max(Math.abs(z) - l, 0); return Math.sqrt(x * x + y * y * 1.7 + z * z) - r; };
// each part answers with a distance; the last number is what it is made of: 1 deck, .62 paint, .30 frame, .08 pod
const SHAPE = {
  flat: (x, y, z) => [[rbox(Math.max(0, Math.abs(x) + Math.max(0, -z - 3.5) * .55), y - .44, z, 1.7, .16, 4.5, .05), 1], [rbox(x, y - .02, z - .15, 1.28, .30, 4.1, .12), .30], [pod(x, y, z, 1.22, -.40, 2.9, .95, .30), .08], [rbox(x, y - .66, z + 3.55, .62, .16, .5, .10), .62]],
  box: (x, y, z) => [[Math.max(rbox(x, y - .2, z - .9, 1.7, 1.55, 4.1, .04), -rbox(x, y - .2, z - .9, 1.53, 1.38, 3.93, .02)), .62], [rbox(x, y + .55 - Math.max(0, z + 4.6) * .15, z + 4.15, 1.5, .85, .85, .28), .30], [rbox(x, y + 1.5, z, 1.25, .17, 4.7, .06), .30], [pod(x, y, z, 1.28, -1.62, 3.2, 1.05, .32), .08]],
  wide: (x, y, z) => [[rbox(Math.max(0, Math.abs(x) + Math.max(0, -z - 5.3) * .8), y - .42, z, 3.2, .18, 6.5, .06), 1], [rbox(x, y - .0, z, 2.6, .32, 6.0, .14), .30], [pod(x, y, z, 2.55, -.38, 4.6, 1.2, .34), .08], [pod(x, y, z, 2.55, -.38, 0, 1.0, .34), .08], [rbox(Math.abs(x) - 2.2, y - .66, z + 5.0, .35, .16, .7, .1), .62]],
  tug: (x, y, z) => [[rbox(Math.max(0, Math.abs(x) + Math.max(0, -z - 1.9) * .5), y - .44, z, 1.45, .16, 3.2, .06), 1], [rbox(x, y - .0, z - .2, 1.05, .34, 2.8, .16), .30], [pod(x, y, z, 1.05, -.40, 1.95, .75, .32), .08], [rbox(x, y - .66, z - 2.75, 1.1, .16, .25, .08), .62]],
  sign: (x, y, z) => [[rbox(x, y - .03, z, 3.2, .13, 1.4, .03), .62], [rbox(Math.abs(x) - 1.9, y + .12, z, .12, .1, 1.35, .02), .30]],
};

/** One truck as {V, val, meta}, the shape kindFrom() gives a baked sculpt. */
export function steel(kind) {
  const S = STEEL[kind], f = SHAPE[kind], pad = kind === 'sign' ? .3 : .42, n = S.half.map((h, i) => 2 * Math.ceil((h + (i === 1 ? pad + (kind === 'box' ? .12 : .24) : pad * .75)) / CELL)), V = new Volume(n[0], n[1], n[2], CELL, BAND), val = new Uint8Array(V.data.length); let q = 0;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++, q++) {
    const parts = f((i + .5) * CELL - V.hx, (j + .5) * CELL - V.hy, (k + .5) * CELL - V.hz); let d = 9, what = 0; for (const [a, w] of parts) if (a < d) { d = a; what = w; } V.data[q] = V.enc(d / CELL); val[q] = what * 255;
  }
  const ext = [V.nx * CELL - .06, V.ny * CELL - .06, V.nz * CELL - .10]; return { V, val, meta: { ext, nx: V.nx, ny: V.ny, nz: V.nz, cell: CELL, band: BAND }, solid: V.solidCount(), r: M.hypot(...S.half) + .1, steel: true };
}
/** Add the trucks to a set of loaded sculpts, once. */
export function forge(kinds) { for (const k of PLATES) kinds[k] ||= steel(k); return kinds; }
