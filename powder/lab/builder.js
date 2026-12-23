// Builds the set pieces off the main thread: the mesh from the field, and the
// light on it and on the ground round it — how much sun reaches each point and
// how much sky it can see, both asked of the same field. In the game this is
// the streaming worker, and it runs again as the sun sinks.
import { BOX, base, meshPieces, normal, sunlit, open, rockiness } from './field.js?v=1';

export const LIGHT = { x0: -78, z0: -262, w: 132, d: 262, cell: 0.8 };

export function build(cell, sun) {
  const t0 = Date.now();
  const m = meshPieces(cell);
  const n = m.local.length, nor = new Float32Array(n * 3), info = new Float32Array(n * 3), o = {};
  for (let i = 0; i < n; i++) {
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
    normal(x, y, z, o, 0.18);
    nor[i * 3] = o.x; nor[i * 3 + 1] = o.y; nor[i * 3 + 2] = o.z;
    const ndl = o.x * sun.x + o.y * sun.y + o.z * sun.z;
    info[i * 3] = ndl > -0.05 ? sunlit(x + o.x * 0.15, y + o.y * 0.15, z + o.z * 0.15, sun) : 0;
    info[i * 3 + 1] = open(x, y, z, o);
    info[i * 3 + 2] = rockiness(x, m.local[i], z);
  }
  const W = Math.round(LIGHT.w / LIGHT.cell), D = Math.round(LIGHT.d / LIGHT.cell);
  const light = new Uint8Array(W * D * 4), up = { x: 0, y: 1, z: 0 };
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const x = LIGHT.x0 + (i + 0.5) * LIGHT.cell, z = LIGHT.z0 + (j + 0.5) * LIGHT.cell, y = base(x, z) + 0.12, q = (j * W + i) * 4;
    // outside the pieces' box the field is plain dune, which the ground mesh
    // already shades for itself
    light[q] = 255 * sunlit(x, y, z, sun);
    light[q + 1] = x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1 ? 255 * open(x, y, z, up) : 255;
    light[q + 3] = 255;
  }
  return { pos: m.pos, idx: m.idx, nor, info, light, W, D, ms: Date.now() - t0 };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const r = build(e.data.cell, e.data.sun);
    self.postMessage(r, [r.pos.buffer, r.idx.buffer, r.nor.buffer, r.info.buffer, r.light.buffer]);
  };
}

/** Off the main thread where the browser lets us, on it where it does not. */
export function buildAsync(cell, sun) {
  return new Promise(res => {
    const here = () => setTimeout(() => res({ ...build(cell, sun), worker: false }), 30);
    let w;
    try { w = new Worker(new URL('./builder.js?v=1', import.meta.url), { type: 'module' }); } catch { return here(); }
    w.onmessage = e => { res({ ...e.data, worker: true }); w.terminate(); };
    w.onerror = e => { e.preventDefault?.(); w.terminate(); here(); };
    w.postMessage({ cell, sun });
  });
}
