// Builds the set pieces off the main thread: the mesh from the field, and the
// light on it and on the ground round it — how much sun reaches each point and
// how much sky it can see, both asked of the same field. In the game this is
// the streaming worker, and it runs again as the sun sinks.
import { BOX, COURSE, base, solid, canyon, meshPieces, normal, sunlit, open, rockiness } from './field.js?v=2';
import * as parts from './parts.js?v=1';

const CANYON = COURSE === 'canyon';
export const LIGHT = CANYON ? { x0: -70, z0: -320, w: 144, d: 640, cell: 1.6 } : { x0: -78, z0: -262, w: 132, d: 262, cell: 0.8 };

/** Toward the sun until the ray is clear of the towers. Long steps far out: a wall's edge is soft by then. */
function sunIn(x, y, z, s) {
  let t = 0.8, v = 1;
  while (t < 520) {
    const Y = y + s.y * t; if (Y > 175) break;
    const d = solid(x + s.x * t, Y, z + s.z * t);
    v = Math.min(v, 0.5 + d / (0.035 * t + 0.5)); if (v <= 0) return 0;
    t += Math.max(0.7 + t * 0.02, Math.min(16, d * 0.95));
  }
  return v;
}
let made = null;
/** The canyon: its rock, what is built in it, and the light on both. aInfo: sun, sky, height in the beds, the next sun. */
function buildCanyon(cell, sun) {
  const t0 = Date.now();
  if (!made || made.cell !== cell) {
    const rock = canyon.mesh(cell * 3.4, cell * 2.5), w = parts.mesh(), nor = canyon.normals(rock.pos, rock.idx), up = { x: 0, y: 1, z: 0 }, o = {};
    const W = Math.round(LIGHT.w / LIGHT.cell), D = Math.round(LIGHT.d / LIGHT.cell);
    const info = (P, N, third) => { const n = P.length / 3, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o.x = N[i * 3]; o.y = N[i * 3 + 1]; o.z = N[i * 3 + 2]; a[i * 4 + 1] = open(P[i * 3] + o.x * 0.1, P[i * 3 + 1] + o.y * 0.1, P[i * 3 + 2] + o.z * 0.1, o); a[i * 4 + 2] = third[i]; } return a; };
    const light = new Uint8Array(W * D * 4);
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = LIGHT.x0 + (i + 0.5) * LIGHT.cell, z = LIGHT.z0 + (j + 0.5) * LIGHT.cell; light[(j * W + i) * 4 + 1] = 255 * open(x, base(x, z) + 0.12, z, up); }
    made = { cell, W, D, rock, nor, w, info: info(rock.pos, nor, rock.local), winfo: info(w.pos, w.nor, w.kind), light };
  }
  const { W, D, rock, nor, w } = made, info = made.info.slice(), winfo = made.winfo.slice(), light = made.light.slice();
  const on = (P, N, a) => { for (let i = 0; i < a.length / 4; i++) { const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; a[i * 4] = a[i * 4 + 3] = nx * sun.x + ny * sun.y + nz * sun.z > -0.05 ? sunIn(P[i * 3] + nx * 0.4, P[i * 3 + 1] + ny * 0.4, P[i * 3 + 2] + nz * 0.4, sun) : 0; } };
  on(rock.pos, nor, info); on(w.pos, w.nor, winfo);
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const x = LIGHT.x0 + (i + 0.5) * LIGHT.cell, z = LIGHT.z0 + (j + 0.5) * LIGHT.cell, q = (j * W + i) * 4;
    light[q] = light[q + 2] = 255 * sunIn(x, base(x, z) + 0.2, z, sun); light[q + 3] = 255;
  }
  return { pos: rock.pos.slice(), idx: rock.idx.slice(), nor: nor.slice(), info, light, W, D, w: { pos: w.pos.slice(), nor: w.nor.slice(), col: w.col.slice(), uv: w.uv.slice(), idx: w.idx.slice(), info: winfo }, ms: Date.now() - t0 };
}

export function build(cell, sun) {
  if (CANYON) return buildCanyon(cell, sun);
  const t0 = Date.now();
  const m = meshPieces(cell);
  const n = m.local.length, nor = new Float32Array(n * 3), info = new Float32Array(n * 4), o = {};
  for (let i = 0; i < n; i++) {
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
    normal(x, y, z, o, 0.18);
    nor[i * 3] = o.x; nor[i * 3 + 1] = o.y; nor[i * 3 + 2] = o.z;
    const ndl = o.x * sun.x + o.y * sun.y + o.z * sun.z;
    info[i * 4] = info[i * 4 + 3] = ndl > -0.05 ? sunlit(x + o.x * 0.15, y + o.y * 0.15, z + o.z * 0.15, sun) : 0;
    info[i * 4 + 1] = open(x, y, z, o);
    info[i * 4 + 2] = rockiness(x, m.local[i], z);
  }
  const W = Math.round(LIGHT.w / LIGHT.cell), D = Math.round(LIGHT.d / LIGHT.cell);
  const light = new Uint8Array(W * D * 4), up = { x: 0, y: 1, z: 0 };
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const x = LIGHT.x0 + (i + 0.5) * LIGHT.cell, z = LIGHT.z0 + (j + 0.5) * LIGHT.cell, y = base(x, z) + 0.12, q = (j * W + i) * 4;
    // outside the pieces' box the field is plain dune, which the ground mesh
    // already shades for itself
    light[q] = light[q + 2] = 255 * sunlit(x, y, z, sun);
    light[q + 1] = x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1 ? 255 * open(x, y, z, up) : 255;
    light[q + 3] = 255;
  }
  return { pos: m.pos, idx: m.idx, nor, info, light, W, D, ms: Date.now() - t0 };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const r = build(e.data.cell, e.data.sun), all = o => Object.values(o).filter(v => v.buffer).map(v => v.buffer);
    self.postMessage(r, [...all(r), ...(r.w ? all(r.w) : [])]);
  };
}

let hand = null;                             // the canyon keeps its worker: it remembers the mesh, and only the sun changes
/** Off the main thread where the browser lets us, on it where it does not. */
export function buildAsync(cell, sun) {
  return new Promise(res => {
    const here = () => setTimeout(() => res({ ...build(cell, sun), worker: false }), 30);
    let w = hand;
    try { w ||= new Worker(new URL(`./builder.js?v=2&course=${COURSE}`, import.meta.url), { type: 'module' }); } catch { return here(); }
    if (CANYON) hand = w;
    w.onmessage = e => { res({ ...e.data, worker: true }); if (!CANYON) w.terminate(); };
    w.onerror = e => { e.preventDefault?.(); w.terminate(); hand = null; here(); };
    w.postMessage({ cell, sun });
  });
}
