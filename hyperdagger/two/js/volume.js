// two/volume.js — the CPU half. Pure data and arithmetic: no DOM, no GPU.
// One byte per cell. The SAME bytes are uploaded to the GPU, so both sides read one field.
//   dist byte b -> signed distance in CELLS: (b/255*2-1)*band ; negative = solid
//   all positions are in body units (world units with the body at the origin, scale 1)
import * as M from './exact.js';
export class Volume {
  constructor(nx, ny, nz, cell, band, data) {
    this.nx = nx; this.ny = ny; this.nz = nz; this.cell = cell; this.band = band;
    this.data = data || new Uint8Array(nx * ny * nz).fill(255);
    this.hx = nx * cell / 2; this.hy = ny * cell / 2; this.hz = nz * cell / 2;
    this.K = 2 * band * cell / 255; this.O = band * cell;     // byte -> units: b*K - O
    this.version = 0; this.evals = 0;
  }
  clone() { return new Volume(this.nx, this.ny, this.nz, this.cell, this.band, this.data.slice()); }
  get bytes() { return this.data.length; }
  enc(dCells) { const v = Math.round((dCells / this.band * 0.5 + 0.5) * 255); return v < 0 ? 0 : v > 255 ? 255 : v; }

  /** Trilinear, clamp-to-edge: the arithmetic the texture unit does. */
  sample(x, y, z) {
    const { nx, ny, nz, cell, hx, hy, hz, data } = this;
    const h = cell * 0.5; let ox = 0, oy = 0, oz = 0;
    if (x > hx - h) { ox = x - hx + h; x = hx - h; } else if (x < h - hx) { ox = x + hx - h; x = h - hx; }
    if (y > hy - h) { oy = y - hy + h; y = hy - h; } else if (y < h - hy) { oy = y + hy - h; y = h - hy; }
    if (z > hz - h) { oz = z - hz + h; z = hz - h; } else if (z < h - hz) { oz = z + hz - h; z = h - hz; }
    const fx = (x + hx) / cell - 0.5, fy = (y + hy) / cell - 0.5, fz = (z + hz) / cell - 0.5;
    let i = fx | 0, j = fy | 0, k = fz | 0;
    const a = fx - i, b = fy - j, c = fz - k;
    const di = i < nx - 1 ? 1 : 0, dj = j < ny - 1 ? nx : 0, dk = k < nz - 1 ? nx * ny : 0;
    const q = i + nx * (j + ny * k);
    const x00 = data[q] + (data[q + di] - data[q]) * a;
    const x10 = data[q + dj] + (data[q + dj + di] - data[q + dj]) * a;
    const x01 = data[q + dk] + (data[q + dk + di] - data[q + dk]) * a;
    const x11 = data[q + dk + dj] + (data[q + dk + dj + di] - data[q + dk + dj]) * a;
    const y0 = x00 + (x10 - x00) * b, y1 = x01 + (x11 - x01) * b;
    const d = (y0 + (y1 - y0) * c) * this.K - this.O;
    if (ox === 0 && oy === 0 && oz === 0) return d;
    const m = d > 0 ? d : 0; return Math.sqrt(ox * ox + oy * oy + oz * oz + m * m);   // a true lower bound outside the box
  }

  /** Sphere-trace a ray. Returns t of the first surface (d < skin), or -1. */
  march(ox, oy, oz, dx, dy, dz, tmax = 1e9, skin = 0.002, maxSteps = 64) {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
    const { hx, hy, hz } = this;
    let a = (-hx - skin - ox) * ix, b = (hx + skin - ox) * ix, t0 = Math.min(a, b), t1 = Math.max(a, b);
    a = (-hy - skin - oy) * iy; b = (hy + skin - oy) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    a = (-hz - skin - oz) * iz; b = (hz + skin - oz) * iz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    let t = Math.max(0, t0); const end = Math.min(t1, tmax);
    const minStep = this.cell * 0.05;
    for (let i = 0; i < maxSteps && t <= end; i++) {
      const d = this.sample(ox + dx * t, oy + dy * t, oz + dz * t); this.evals++;
      if (d < skin) return t;
      const s = d - skin; t += s > minStep ? s : minStep;
    }
    return -1;
  }

  /** Subtract a (lumpy) sphere. O(cells near it), independent of how many cuts came before.
   *  Returns how many solid cells it removed. */
  cutSphere(cx, cy, cz, r, lump = 0, seed = 0) { return this.cutCapsule(cx, cy, cz, cx, cy, cz, r, lump, seed); }
  cutCapsule(ax, ay, az, bx, by, bz, r, lump = 0, seed = 0) {
    const { nx, ny, nz, cell, data, band } = this, inv = 1 / cell;
    const X0 = (ax + this.hx) * inv - 0.5, Y0 = (ay + this.hy) * inv - 0.5, Z0 = (az + this.hz) * inv - 0.5;
    const vx = (bx - ax) * inv, vy = (by - ay) * inv, vz = (bz - az) * inv, vv = vx * vx + vy * vy + vz * vz;
    const R = r * inv, reach = R * (1 + lump) + band;
    const lo = (p, v) => Math.floor(Math.min(p, p + v) - reach), hi = (p, v) => Math.ceil(Math.max(p, p + v) + reach);
    const x0 = Math.max(0, lo(X0, vx)), x1 = Math.min(nx - 1, hi(X0, vx)), y0 = Math.max(0, lo(Y0, vy)), y1 = Math.min(ny - 1, hi(Y0, vy)), z0 = Math.max(0, lo(Z0, vz)), z1 = Math.min(nz - 1, hi(Z0, vz));
    const S = 255 / (2 * band); let removed = 0;
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) {
      let q = x0 + nx * (y + ny * z);
      for (let x = x0; x <= x1; x++, q++) {
        let px = x - X0, py = y - Y0, pz = z - Z0;
        if (vv > 0) { let h = (px * vx + py * vy + pz * vz) / vv; h = h < 0 ? 0 : h > 1 ? 1 : h; px -= vx * h; py -= vy * h; pz -= vz * h; }
        const was = data[q]; if (was === 255) continue;
        let c = Math.sqrt(px * px + py * py + pz * pz) - R; if ((127.5 - (c - R * lump) * S) <= was) continue;
        if (lump > 0 && c < 3 && c > -3) c += R * lump * M.sin(x * 0.9 + seed) * M.sin(y * 1.1 + seed * 1.7) * M.sin(z * 0.8 + seed * 2.3);
        const v = (0.5 * 255 - c * S) | 0;                   // byte of -c
        if (v > was) { data[q] = v > 255 ? 255 : v; if (was < 128 && v >= 128) removed++; }
      }
    }
    this.version++; this.touched = [x0, y0, z0, x1, y1, z1];
    return removed;
  }

  solidCount() { let n = 0; const d = this.data; for (let i = 0; i < d.length; i++) if (d[i] < 128) n++; return n; }

}
