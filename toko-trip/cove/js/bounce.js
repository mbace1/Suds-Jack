// LIGHT THAT HAS TOUCHED SOMETHING FIRST. Round the seat the air is cut into
// small cells, and each knows two things: how much sky can be seen from it, and
// toward where; and what the things that hide the sky throw back instead: their
// colour, how much sun each hour puts on them, and how much of the fire.
// Worked out once by tools/bakecove.cjs into cove/light/nook.bin, because it
// takes millions of rays. Here it is only read: two looks at a picture.
//
// Out in the open it changes nothing: open sand under open sky comes out as
// exactly the fill light shade.js was tuned to.
import * as THREE from 'three';
const { uniform, renderGroup, texture3D, vec3, vec4, float, smoothstep, clamp, max, mix, abs, Fn, If } = THREE.TSL;

export const GRID = { n: [48, 16, 48], min: [-3.6, -0.35, -4.0], size: [7.2, 2.4, 7.2], bytes: 12 };   // metres, as you sit: x right to left, z behind you
const [NX, NY, NZ] = GRID.n, CELLS = NX * NY * NZ, shared = v => uniform(v).setGroup(renderGroup);
export const SAND = [0.685, 0.560, 0.390], TINT = 1.6, LIT = 4;       // how the file's bytes are scaled
const uAt = shared(new THREE.Vector4(0, 0, 1, 0)), uOn = shared(0), uEmber = shared(0);

const volume = (data, type) => { const t = new THREE.Data3DTexture(data, NX, NY, NZ); t.format = THREE.RGBAFormat; t.type = type; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const sky = new Uint8Array(CELLS * 4).fill(128), back = new Uint16Array(CELLS * 4), skyT = volume(sky, THREE.UnsignedByteType), backT = volume(back, THREE.HalfFloatType);
const RICH = Float32Array.from({ length: 768 }, (_, i) => Math.pow(i / 256, 1.9));
let file = null, last = '';
export const BOUNCE = { ready: false, mixes: 0, at: uAt.value, on: uOn, ember: uEmber, sky, back };

/** where the seat is and which way it is turned; the cells go with it */
export function seat(x, z, yaw) { uAt.value.set(x, z, Math.cos(yaw), Math.sin(yaw)); }
export async function loadBounce(url) {
  try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); const b = new Uint8Array(await r.arrayBuffer()); if (b.length !== CELLS * GRID.bytes) throw new Error('size ' + b.length);
    file = b; for (let i = 0; i < CELLS; i++) for (let k = 0; k < 4; k++) sky[i * 4 + k] = b[i * 12 + k];
    skyT.needsUpdate = true; BOUNCE.ready = true; last = ''; uOn.value = 1; }
  catch (e) { console.warn('no baked light:', e.message); }          // the cove as it was
}
let want = null, job = null;
/** the hour has moved: what comes back off things, in this hour's colours. g, d, m as in shade.paint */
export function mixBounce(C, g, d, m, over = 0) {
  if (!file) return;
  const c = C.down.value, key = [g, d, m, over].map(v => v.toFixed(2)).join(); if (key === last) return; last = key;
  const s0 = 0.30 * g + 0.65 * d + 0.35 * m, s = s0 + (0.92 - s0) * over;
  want = { g, d, m, s, k: (1 - s) * LIT / 255, rgb: [c.r, c.g, c.b] };
  if (!BOUNCE.mixes) tickBounce(1);
}
/** a frame's share of that work; a twelfth, or a headset would feel the hour change */
export function tickBounce(share = 1 / 12) {
  if (!job) { if (!want) return; job = { ...want, i: 0 }; want = null; }
  const { g, d, m, s, k, rgb } = job, half = THREE.DataUtils.toHalfFloat, end = Math.min(CELLS, job.i + Math.ceil(CELLS * share));
  for (let i = job.i, j = i * 12, o = i * 4; i < end; i++, j += 12, o += 4) {
    // a little more of itself than life gives it; bare lit sand is 1 in all of this and stays 1
    const l = Math.pow(file[j + 10] / 255 * s + (file[j + 7] * g + file[j + 8] * d + file[j + 9] * m) * k, 1.3);
    const a = file[j + 4], b = file[j + 5], e = file[j + 6], grey = (a * 0.3 + b * 0.55 + e * 0.15) || 1;
    for (let q = 0; q < 3; q++) back[o + q] = half(Math.min(8, grey / 255 * TINT * RICH[Math.min(767, Math.round(file[j + 4 + q] / grey * 256))] * rgb[q] * l));
    const f = file[j + 11] / 255; back[o + 3] = half(f * f);
  }
  job.i = end; if (end === CELLS) { job = null; backT.needsUpdate = true; BOUNCE.mixes++; }
}
/** fill light at a point P facing N. `fill` is what it would be out in the open, `ao` an older, coarser shade */
export const bounced = (P, N, fill, ao, C) => Fn(() => {
  const out = fill.mul(ao).toVar(), a = uAt, d = P.xz.sub(a.xy).toVar();
  const q = vec3(d.x.mul(a.z).sub(d.y.mul(a.w)), P.y, d.x.mul(a.w).add(d.y.mul(a.z))).toVar();
  const at = q.sub(vec3(...GRID.min)).div(vec3(...GRID.size)).toVar(), e = abs(at.sub(0.5)).toVar();
  const w = smoothstep(0.49, 0.40, max(e.x, e.z)).mul(smoothstep(1.0, 0.85, at.y)).mul(uOn).toVar();
  If(w.greaterThan(0.004), () => {
    const n = vec3(N.x.mul(a.z).sub(N.z.mul(a.w)), N.y, N.x.mul(a.w).add(N.z.mul(a.z))).toVar();
    // from half a cell out in front, or a board an inch thick would show its other side
    const u = at.add(n.mul(0.085).div(vec3(...GRID.size))).toVar(), s = texture3D(skyT, u).level(0).toVar(), b = texture3D(backT, u).level(0).toVar();
    const seen = clamp(s.a.add(s.rgb.sub(128 / 255).dot(n))).toVar(), open = N.y.mul(0.5).add(0.5).toVar();
    const side = fill.sub(mix(C.down, C.up, open)), k = clamp(seen.add(0.12).div(open.add(0.12))).mul(0.7).add(0.3);
    const e2 = C.up.mul(seen).add(b.rgb.mul(seen.oneMinus())).add(side.mul(k)).add(vec3(1, 0.42, 0.12).mul(b.a.mul(uEmber).mul(1.6)));
    out.assign(mix(out, e2.mul(ao), w));               // the old shade sees into the gaps between boards; the cells cannot
  });
  return out;
})();
