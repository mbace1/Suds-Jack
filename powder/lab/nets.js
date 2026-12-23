// Surface nets — a mesh from a distance field.
//
// One vertex per cell the surface passes through, placed at the mean of its
// edge crossings, and a quad for every grid edge that changes sign. Smooth
// where marching cubes is faceted, a page of code, and quick enough to run
// while the world streams (PLAN.md section 4: "built from the field in a
// background worker as they stream in"; the lab builds its one set at load
// and prints how long it took).

/**
 * @param {object} o
 *   box   { x0, x1, y0, y1, z0, z1 }
 *   cell  metres a voxel
 *   f     (x, y, z) -> distance, negative inside
 *   keep  y -> whether a vertex at this height is worth drawing
 *   lift  (x, z) -> added to y at the end
 * @returns { pos, idx, local } positions, indices, and each vertex's y before lift
 */
export function meshField({ box, cell, f, keep, lift }) {
  const nx = Math.round((box.x1 - box.x0) / cell), ny = Math.round((box.y1 - box.y0) / cell), nz = Math.round((box.z1 - box.z0) / cell);
  const sx = nx + 1, sy = ny + 1, sz = nz + 1, sxy = sx * sy;
  const v = new Float32Array(sxy * sz);
  // The field is a distance, so a sample that reads d says everything within
  // d of it has the same sign: walk each column in steps of that instead of
  // asking at every voxel. Most of the box is air.
  for (let k = 0; k < sz; k++) for (let i = 0; i < sx; i++) {
    const x = box.x0 + i * cell, z = box.z0 + k * cell;
    for (let j = 0; j < sy;) {
      const d = f(x, box.y0 + j * cell, z);
      v[k * sxy + j * sx + i] = d;
      const skip = Math.min(sy - 1 - j, Math.floor((Math.abs(d) - 2 * cell) / cell));
      for (let s = 1; s <= skip; s++) v[k * sxy + (j + s) * sx + i] = d > 0 ? d - s * cell * 0.9 : d + s * cell * 0.9;
      j += Math.max(1, skip + 1);
    }
  }
  const at = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [], local = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const c = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const o = k * sxy + j * sx + i;
    let mask = 0;
    for (let q = 0; q < 8; q++) {
      c[q] = v[o + (q & 1) + (q >> 1 & 1) * sx + (q >> 2 & 1) * sxy];
      if (c[q] < 0) mask |= 1 << q;
    }
    if (mask === 0 || mask === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of E) {
      if ((mask >> a & 1) === (mask >> b & 1)) continue;
      const t = c[a] / (c[a] - c[b]);
      px += (a & 1) + ((b & 1) - (a & 1)) * t;
      py += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t;
      pz += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t;
      n++;
    }
    at[(k * ny + j) * nx + i] = local.length;
    const x = box.x0 + (i + px / n) * cell, y = box.y0 + (j + py / n) * cell, z = box.z0 + (k + pz / n) * cell;
    local.push(y);
    pos.push(x, y + lift(x, z), z);
  }
  const idx = [];
  const cellAt = (i, j, k) => at[(k * ny + j) * nx + i];
  const quad = (a, b, d, e, flip) => {
    if (a < 0 || b < 0 || d < 0 || e < 0) return;
    if (!keep(local[a]) && !keep(local[b]) && !keep(local[d]) && !keep(local[e])) return;
    if (flip) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
  };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const o = k * sxy + j * sx + i, s = v[o] < 0;
    if (s !== v[o + 1] < 0) quad(cellAt(i, j - 1, k - 1), cellAt(i, j, k - 1), cellAt(i, j - 1, k), cellAt(i, j, k), !s);
    if (s !== v[o + sx] < 0) quad(cellAt(i - 1, j, k - 1), cellAt(i, j, k - 1), cellAt(i - 1, j, k), cellAt(i, j, k), s);
    if (s !== v[o + sxy] < 0) quad(cellAt(i - 1, j - 1, k), cellAt(i, j - 1, k), cellAt(i - 1, j, k), cellAt(i, j, k), !s);
  }
  // drop the vertices nothing uses
  const map = new Int32Array(local.length).fill(-1), P = [], L = [];
  for (let i = 0; i < idx.length; i++) {
    const q = idx[i];
    if (map[q] < 0) { map[q] = L.length; L.push(local[q]); P.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); }
    idx[i] = map[q];
  }
  return { pos: new Float32Array(P), idx: new Uint32Array(idx), local: new Float32Array(L) };
}
