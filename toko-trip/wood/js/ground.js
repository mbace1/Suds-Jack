// THE GROUND AND THE GRANITE. One polar mesh laid on groundHeight(), its
// materials mixed by place in one shader, and everything small that lies on it:
// moss, leaves, dry grass, twigs, fallen trunks. And the standing stone.
//
// Heights come from field.js. This file only adds relief of a few centimetres,
// and says how much through surfaceHeight().
import * as THREE from 'three';
import { rng, vnoise, rockness, pathDist, PATH_W, meadow, groundHeight, groundNormal, STONE, TREES, SPRUCES,
  windNode, WIND, uTime, LOOK, WINTER, SUN, TIER } from './field.js?v=4';
const { attribute, cameraPosition, cameraViewMatrix, color, cross, diffuseColor, faceDirection, float, max, mix,
  normalView, positionLocal, positionViewDirection, positionWorld, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } = THREE.TSL;

const QUEST = TIER.name === 'quest', TEX = QUEST ? 512 : 1024, TAU = Math.PI * 2;
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- shared: snow and tracks
export const SNOW_DEPTH = 0.075;
// winter.js writes the footprints: r = how deeply the snow (or moss) is pressed.
// The texture covers size x size metres centred on the seat: u = x/size + 0.5, v = z/size + 0.5.
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
export const TRACKS = { tex: texture(black), u: uniform(0), size: 12 };
const trackAt = (p, level) => {
  const t = TRACKS.tex.sample(p.div(TRACKS.size).add(0.5));
  const inside = smoothstep(TRACKS.size / 2, TRACKS.size / 2 - 0.4, max(p.x.abs(), p.y.abs()));
  return (level === undefined ? t : t.level(level)).r.mul(inside).mul(TRACKS.u);
};
// Everything lying on the ground is under this much snow, in metres.
export const snowHeight = (x, z) => SNOW_DEPTH * smooth(0.1, 0.95, WINTER.v) * (0.35 + 0.65 * smooth(0.3, 1.1, Math.hypot(x, z)));
const snowUp = smoothstep(0.1, 0.95, WINTER.u);

// ---------------------------------------------------------------- light
// Cheaper than the physical model, and it does the two things this place is
// made of: light coming THROUGH a blade or a moss tip, and the grazing sheen of
// a wet leaf. The sun colour that arrives here already carries its shadow.
class WoodLight extends THREE.LightingModel {
  constructor(o) { super(); this.o = o; }
  direct({ lightDirection: L, lightColor, reflectedLight }) {
    const { wrap = 0, thin, spec, shine = 24 } = this.o, V = positionViewDirection;
    const nl = normalView.dot(L);
    const front = nl.add(wrap).div(float(wrap).add(1)).clamp();
    reflectedLight.directDiffuse.addAssign(lightColor.mul(front).mul(diffuseColor.rgb).mul(1 / Math.PI));
    if (thin) {
      const f = V.dot(L).negate().clamp(), glow = f.mul(f).mul(f).mul(f);
      reflectedLight.directDiffuse.addAssign(lightColor.mul(thin).mul(nl.negate().clamp().mul(0.45).add(glow.mul(0.75)).add(0.06)).mul(1 / Math.PI));
    }
    if (spec) {
      const h = normalView.dot(L.add(V).normalize()).clamp();
      reflectedLight.directSpecular.addAssign(lightColor.mul(spec).mul(h.pow(shine)).mul(nl.clamp().sqrt()));
    }
  }
  indirect(builder) {
    const { irradiance, reflectedLight } = builder.context, { ao, spec } = this.o;
    const e = ao ? irradiance.mul(ao) : irradiance;
    reflectedLight.indirectDiffuse.addAssign(e.mul(diffuseColor.rgb).mul(1 / Math.PI));
    if (spec) {                                             // the sky, seen in the wet at a low angle
      const f = normalView.dot(positionViewDirection).clamp().oneMinus(), f2 = f.mul(f);
      reflectedLight.indirectSpecular.addAssign(e.mul(spec).mul(f2.mul(f2).mul(0.5).add(0.03)));
    }
  }
}
class WoodMaterial extends THREE.NodeMaterial {
  static get type() { return 'WoodMaterial'; }
  constructor(o) { super(); this.lights = true; this.fog = true; this.model = o; }
  setupLightingModel() { return new WoodLight(this.model); }
}
const toView = n => n.transformDirection(cameraViewMatrix);

// ---------------------------------------------------------------- textures, all drawn here
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function dataTex(data, w, srgb) {
  const t = new THREE.DataTexture(data, w, data.length / 4 / w, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = QUEST ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// slopes of a wrapping height field, as bytes around 128
function slopes(h, w, k, put) {
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = y * w + x;
    const dx = h[y * w + (x + 1) % w] - h[y * w + (x + w - 1) % w], dy = h[((y + 1) % w) * w + x] - h[((y + w - 1) % w) * w + x];
    put(i, Math.max(0, Math.min(255, 128 - dx * k)), Math.max(0, Math.min(255, 128 - dy * k))); }
}
// draw something so that it continues over the edges of the tile
function tiled(g, S, x, y, r, fn) {
  for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy;
    if (X < -r || Y < -r || X > S + r || Y > S + r) continue; g.save(); g.translate(X, Y); fn(g); g.restore(); }
}
// R, G two unrelated soft noises, B, A the slopes of R
function noiseTex() {
  const S = 256, d = new Uint8Array(S * S * 4), h = new Float32Array(S * S);
  const wrapN = (seed, per) => { const r = rng(seed), t = Float32Array.from({ length: per * per }, r);
    return (x, y) => { x = x / S * per; y = y / S * per; const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const q = (a, b) => t[(b % per) * per + a % per]; return lerp(lerp(q(ix, iy), q(ix + 1, iy), u), lerp(q(ix, iy + 1), q(ix + 1, iy + 1), u), v); }; };
  const oct = seed => { const f = [5, 11, 23, 47, 97].map((p, i) => wrapN(seed + i, p)); return (x, y) => f[0](x, y) * 0.40 + f[1](x, y) * 0.27 + f[2](x, y) * 0.17 + f[3](x, y) * 0.10 + f[4](x, y) * 0.06; };
  const a = oct(5), b = oct(77);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { h[i] = smooth(0.2, 0.8, a(x, y)); d[i * 4] = h[i] * 255; d[i * 4 + 1] = smooth(0.2, 0.8, b(x, y)) * 255; }
  slopes(h, S, 900, (i, x, y) => { d[i * 4 + 2] = x; d[i * 4 + 3] = y; });
  return dataTex(d, S);
}
// Feather moss, drawn frond over frond from the dark bottom up to the lit tips.
// R height, G B slopes, A a tint per frond.
function mossTex() {
  const S = TEX, r = rng(3), c = canvas(S), g = c.getContext('2d', { willReadFrequently: true }), k = S / 1024;
  g.fillStyle = 'rgb(18,90,0)'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const N = 15000;
  for (let i = 0; i < N; i++) {
    const lv = i / N, x = r() * S, y = r() * S, len = (13 + r() * 17) * k, rot = r() * TAU, bend = (r() - 0.5) * 0.9, hue = 60 + r() * 150 | 0;
    const clump = 0.72 + 0.4 * vnoise(x / S * 9, y / S * 9), top = Math.min(255, (40 + 190 * Math.pow(lv, 1.25)) * clump + r() * 26);
    const r1 = Array.from({ length: 14 }, r);
    tiled(g, S, x, y, len * 1.2, () => { g.rotate(rot); g.lineWidth = 2.1 * k;
      for (let s = 0; s < 7; s++) { const q = s / 6, px = q * len, py = bend * q * q * len, w = len * (0.24 + r1[s] * 0.3) * (1 - q * 0.8), e = len * (0.2 + r1[s + 7] * 0.5), v = top * (0.45 + 0.55 * q) * (0.75 + 0.25 * r1[s + 3]) | 0;
        g.strokeStyle = `rgb(${v},${hue},0)`; g.beginPath(); g.moveTo(px + e * 0.5, py - w); g.lineTo(px, py); g.lineTo(px + w * 0.55, py + w); g.stroke(); } }); }
  const p = g.getImageData(0, 0, S, S).data, h = new Float32Array(S * S), d = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { h[i] = p[i * 4] / 255; d[i * 4] = p[i * 4]; d[i * 4 + 3] = p[i * 4 + 1]; }
  slopes(h, S, 150, (i, x, y) => { d[i * 4 + 1] = x; d[i * 4 + 2] = y; });
  return dataTex(d, S);
}
// Coarse pink-grey granite: big feldspar, smoky quartz, black mica between.
// RGB colour, A height.
function graniteTex() {
  const S = TEX, r = rng(8), d = new Uint8Array(S * S * 4), n = S / 8 | 0, C = S / n;
  const px = new Float32Array(n * n), py = new Float32Array(n * n), kind = new Uint8Array(n * n), sh = new Float32Array(n * n), rad = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) { px[i] = r(); py[i] = r(); const m = vnoise((i % n) * 0.21, (i / n | 0) * 0.21), q = r();
    kind[i] = q < 0.13 + 0.2 * (m > 0.62) ? 2 : q < 0.44 ? 1 : 0; sh[i] = r(); rad[i] = kind[i] === 0 ? 0.32 * r() : 0; }
  const pal = [[186, 140, 122], [158, 150, 144], [52, 47, 48]];
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const wob = (vnoise(x * 0.31, y * 0.31) - 0.5) * 0.7, gx = x / C + wob, gy = y / C - wob, ix = Math.floor(gx), iy = Math.floor(gy);
    let b = 9, b2 = 9, k = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = ((iy + dy + n) % n) * n + (ix + dx + n) % n;
      const q = Math.hypot(ix + dx + px[j] - gx, iy + dy + py[j] - gy) - rad[j]; if (q < b) { b2 = b; b = q; k = j; } else if (q < b2) b2 = q; }
    const P = pal[kind[k]], edge = 0.80 + 0.2 * smooth(0, 0.16, b2 - b), v = edge * (0.80 + 0.36 * sh[k]) * (0.95 + 0.1 * r());
    d[i * 4] = Math.min(255, P[0] * v); d[i * 4 + 1] = Math.min(255, P[1] * v * (0.97 + 0.06 * sh[k])); d[i * 4 + 2] = Math.min(255, P[2] * v);
    d[i * 4 + 3] = 255 * edge * (kind[k] === 2 ? 0.4 : 0.55 + 0.45 * sh[k]);
  }
  return dataTex(d, S, true);
}
// Broken rock: R G slopes, B height. Facets, not bumps.
function roughTex() {
  const S = TEX / 2, r = rng(21), h = new Float32Array(S * S), d = new Uint8Array(S * S * 4).fill(255);
  for (const [n, amp] of [[7, 0.5], [17, 0.3], [43, 0.16], [90, 0.09]]) {
    const cx = [], cy = [], sx = [], sy = [], hh = []; for (let i = 0; i < n * n; i++) { cx.push(r()); cy.push(r()); sx.push((r() - 0.5) * 1.6); sy.push((r() - 0.5) * 1.6); hh.push(r()); }
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const gx = x / S * n, gy = y / S * n, ix = Math.floor(gx), iy = Math.floor(gy); let b = -9;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = ((iy + dy + n) % n) * n + (ix + dx + n) % n, ox = gx - ix - dx - cx[j], oy = gy - iy - dy - cy[j];
        b = Math.max(b, hh[j] * 0.5 + ox * sx[j] + oy * sy[j] - (ox * ox + oy * oy) * 0.9); }
      h[i] += b * amp; } }
  slopes(h, S, S * 0.75, (i, x, y) => { d[i * 4] = x; d[i * 4 + 1] = y; });
  for (let i = 0; i < S * S; i++) d[i * 4 + 2] = Math.max(0, Math.min(255, (h[i] + 0.25) * 230));
  return dataTex(d, S);
}
const LEAF_COLS = ['#6d3a22', '#8a5a2c', '#5a3a30', '#74545a', '#8f7a72', '#7c4a24', '#4a322a', '#9a7440', '#63494c', '#82452a'];
// the outline of a leaf, tip at +y, as [x, y] around the middle
const roundLeaf = (n = 10, w = 0.40) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); return [s * w * (1 - 0.28 * c), 0.5 * c + 0.03 * Math.cos(2 * a)]; });
const mapleLeaf = () => { const out = [], tips = [[0, 0.56], [0.95, 0.52], [1.95, 0.33]];
  const half = [[0, 0.56, 1], [0.20, 0.36, 0.6], [0.30, 0.40, 0.7], [0.50, 0.20, 0], [0.76, 0.36, 0.6], [0.95, 0.54, 1], [1.12, 0.38, 0.6], [1.42, 0.21, 0], [1.66, 0.30, 0.6], [1.95, 0.37, 1], [2.35, 0.24, 0.4]];
  for (const [a, r, v] of half) out.push([Math.sin(a) * r, Math.cos(a) * r, v]); out.push([0, -0.15, 0.4]);
  for (const [a, r, v] of half.slice(1).reverse()) out.push([-Math.sin(a) * r, Math.cos(a) * r, v]); return out; };
// Leaf litter: brown needles, crumbs, and leaves pressed flat, one layer over another.
// First texture RGB colour + A height; second R G slopes, B wet.
function litterTex() {
  const S = TEX, k = S / 1024, r = rng(14), C = canvas(S), H = canvas(S), c = C.getContext('2d', { willReadFrequently: true }), h = H.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#433621'; c.fillRect(0, 0, S, S); h.fillStyle = 'rgb(30,0,0)'; h.fillRect(0, 0, S, S);
  const maple = mapleLeaf(), birch = roundLeaf(12);
  const needles = (n, lv) => { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, a = r() * TAU, l = (10 + r() * 16) * k, b = (r() - 0.5) * 6 * k, q = r();
    const col = `hsl(${24 + r() * 20},${28 + r() * 26}%,${17 + r() * 28}%)`, w = (q < 0.05 ? 3.2 : 1.3) * k;
    const pen = g => { g.rotate(a); g.lineWidth = w; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, b, l, 0); g.stroke(); };
    tiled(c, S, x, y, l, g => { g.strokeStyle = col; pen(g); }); tiled(h, S, x, y, l, g => { g.strokeStyle = `rgb(${lv + r() * 40 | 0},0,0)`; pen(g); }); } };
  const leaves = (n, lv) => { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, a = r() * TAU, big = r() < 0.14, s = (big ? 50 + r() * 34 : 16 + r() * 22) * k, P = big ? maple : birch, sq = 0.65 + r() * 0.35;
    const path = g => { g.beginPath(); P.forEach(([u, v], j) => g[j ? 'lineTo' : 'moveTo'](u * s * sq, v * s)); g.closePath(); };
    const col = LEAF_COLS[r() * LEAF_COLS.length | 0], dim = 0.08 + r() * 0.32, t = r() * TAU, top = Math.min(250, lv + 40 + r() * 50);
    tiled(c, S, x, y, s, g => { g.rotate(a); g.save(); g.translate(2.5 * k, 3 * k); path(g); g.fillStyle = 'rgba(8,5,3,.55)'; g.fill(); g.restore();
      path(g); g.fillStyle = col; g.fill(); const q = g.createLinearGradient(Math.cos(t) * s * 0.5, Math.sin(t) * s * 0.5, -Math.cos(t) * s * 0.5, -Math.sin(t) * s * 0.5);
      q.addColorStop(0, `rgba(12,7,4,${dim})`); q.addColorStop(1, 'rgba(255,220,180,.06)'); g.fillStyle = q; g.fill();
      g.strokeStyle = 'rgba(30,16,8,.55)'; g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(0, -s * 0.62); g.lineTo(0, s * 0.5);
      for (const m of [-0.2, 0.02, 0.2]) { g.moveTo(-s * 0.26 * sq, s * (m + 0.2)); g.lineTo(0, s * m); g.lineTo(s * 0.26 * sq, s * (m + 0.2)); } g.stroke(); });
    tiled(h, S, x, y, s, g => { g.rotate(a); path(g); const q = g.createLinearGradient(-s * 0.4, 0, s * 0.4, 0), e = top, m = top * 0.72; const px = (v, w) => `rgb(${v | 0},${w | 0},0)`;
      q.addColorStop(0, px(e, 220)); q.addColorStop(0.5, px(m, 190)); q.addColorStop(1, px(e, 220)); g.fillStyle = q; g.fill(); }); } };
  needles(1500, 30); leaves(200, 40); needles(2600, 60); leaves(230, 95); needles(2200, 110); leaves(150, 140); needles(1500, 165);
  const p = c.getImageData(0, 0, S, S).data, q = h.getImageData(0, 0, S, S).data, A = new Uint8Array(S * S * 4), B = new Uint8Array(S * S * 4).fill(255), hh = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) { A[i * 4] = p[i * 4]; A[i * 4 + 1] = p[i * 4 + 1]; A[i * 4 + 2] = p[i * 4 + 2]; A[i * 4 + 3] = q[i * 4]; hh[i] = q[i * 4] / 255; B[i * 4 + 2] = q[i * 4 + 1]; }
  slopes(hh, S, 210, (i, x, y) => { B[i * 4] = x; B[i * 4 + 1] = y; });
  return [dataTex(A, S, true), dataTex(B, S)];
}

// ---------------------------------------------------------------- where things are
// how thick the moss is on the bedrock: 0 bare granite, 1 a full cushion
const mossOn = (x, z) => smooth(0.20, 0.44, vnoise(x * 0.85 + 31, z * 0.85) * 0.6 + vnoise(x * 2.7, z * 2.7 + 17) * 0.4);
function domes(x, z) {                                    // rounded cushions, each its own size
  const ix = Math.floor(x), iz = Math.floor(z); let b = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = ix + i, v = iz + j;
    const px = u + vnoise(u * 7.13 + 0.5, v * 3.7 + 0.5), pz = v + vnoise(u * 2.9 + 50.5, v * 9.1 + 0.5), s = 0.55 + 0.5 * vnoise(u * 5.1 + 9.5, v * 5.3 + 0.5);
    b = Math.max(b, s * (1 - ((x - px) ** 2 + (z - pz) ** 2) / (s * s))); }
  return b;
}
const ridgeAt = (x, z) => smooth(25.5, 29, -z) * smooth(0.02, 0.35, 0.55 + 0.45 * Math.cos(Math.max(-3.14, Math.min(3.14, (x - 3) * 0.075))));
// what this file adds to groundHeight()
function relief(x, z) {
  const r = Math.hypot(x, z), k = rockness(x, z), p = smooth(PATH_W * 0.7, PATH_W * 1.8, pathDist(x, z));
  let h = k * mossOn(x, z) * (0.008 + 0.034 * domes(x * 3.4, z * 3.4) + 0.020 * domes(x * 8.5 + 3, z * 8.5));
  h += (1 - k) * p * ((vnoise(x * 1.7, z * 1.7) - 0.5) * 0.07 + 0.03 * domes(x * 2.1, z * 2.1));
  const g = ridgeAt(x, z);                                // split bedrock: ledges and blocks, only ever added
  if (g > 0) h += g * (0.55 * Math.max(0, domes(x * 0.42, z * 0.6 + 5)) + 0.30 * Math.abs(vnoise(x * 0.9, z * 0.5) - 0.5) + 0.12 * vnoise(x * 2.2, z * 2.2));
  return h * smooth(0.45, 1.25, r);
}
// where the ground you see really is, a few centimetres above groundHeight()
export const surfaceHeight = (x, z) => groundHeight(x, z) + relief(x, z);

const nearTrees = TREES.filter(t => t.r > 0.04);
function contact(x, z) {                                  // the dark at the foot of a trunk and of the stone
  let a = 1; for (const t of nearTrees) { const d = Math.hypot(t.x - x, t.z - z); if (d < 1.1) a *= lerp(0.45, 1, smooth(t.r * 0.7, 0.35 + t.r * 3, d)); }
  for (const t of SPRUCES) { const d = Math.hypot(t.x - x, t.z - z), R = 0.35 + t.h * 0.24; if (d < R) a *= lerp(0.38, 1, smooth(R * 0.35, R, d)); }
  return a * lerp(0.30, 1, smooth(0.55, 1.5, Math.hypot((STONE.x - x), (STONE.z - z) * 1.15)));
}

// ---------------------------------------------------------------- the ground mesh
// Rings that grow with distance, so a triangle is about the same size on the eye
// from the seat wherever it lies.
function groundGeometry() {
  const A = QUEST ? 120 : 154, rad = [0]; let r = 0.22;
  while (r < 40) { rad.push(r); r *= 1 + TAU / A * 1.05; } while (r < 125) { rad.push(r); r *= 1.16; } rad.push(130);
  const n = 1 + (rad.length - 1) * A, P = new Float32Array(n * 3), N = new Float32Array(n * 3), M = new Float32Array(n * 4), Q = new Float32Array(n * 3), idx = [], nn = V3();
  for (let i = 0, v = 0; i < rad.length; i++) for (let j = 0; j < (i ? A : 1); j++, v++) {
    const a = (j + (i % 2) * 0.5) / A * TAU, x = Math.cos(a) * rad[i], z = Math.sin(a) * rad[i], R = rad[i], far = 1 - smooth(38, 70, R);
    P[v * 3] = x; P[v * 3 + 1] = surfaceHeight(x, z) * lerp(0.6, 1, far); P[v * 3 + 2] = z;
    const e = Math.max(0.02, R * 0.012); nn.set(surfaceHeight(x - e, z) - surfaceHeight(x + e, z), 2 * e, surfaceHeight(x, z - e) - surfaceHeight(x, z + e)).normalize(); nn.toArray(N, v * 3);
    M[v * 4] = rockness(x, z); M[v * 4 + 1] = 1 - smooth(PATH_W * 0.7, PATH_W * 1.9, pathDist(x, z)); M[v * 4 + 2] = meadow(x, z); M[v * 4 + 3] = R < 40 ? contact(x, z) : 1;
    Q[v * 3] = mossOn(x, z); Q[v * 3 + 1] = ridgeAt(x, z); Q[v * 3 + 2] = R < 7 ? smooth(-0.1, 0.75, domes(x * 8.5 + 3, z * 8.5)) * 0.6 + 0.4 * smooth(-0.1, 0.7, domes(x * 3.4, z * 3.4)) : 0.7;
  }
  const id = (i, j) => i ? 1 + (i - 1) * A + (j + A) % A : 0;
  for (let i = 0; i < rad.length - 1; i++) for (let j = 0; j < A; j++) {
    if (!i) { idx.push(0, id(1, j + 1), id(1, j)); continue; }
    const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j), d = id(i + 1, j + 1);
    if (i % 2) idx.push(a, d, c, a, b, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('place', new THREE.BufferAttribute(M, 4)); g.setAttribute('extra', new THREE.BufferAttribute(Q, 3)); g.setIndex(idx); return g;
}

const MOSS_LOW = color(0x1d1c0b), MOSS_MID = color(0x55541f), MOSS_TIP = color(0x98943c), MOSS_BROWN = color(0x7d6735);
const SNOW = color(0xd3dae8);
const slope = v => v.sub(0.5).mul(2);

function groundMaterial(T) {
  const P = positionWorld.xz, place = attribute('place', 'vec4'), extra = attribute('extra', 'vec3');
  const N = varying(attribute('normal', 'vec3')).normalize(), dist = positionWorld.distance(cameraPosition);
  const rock = place.x, path = place.y, mead = place.z, ridge = extra.y;
  const nA = texture(T.noise, P.mul(0.041)), nB = texture(T.noise, P.mul(0.31).add(0.37));
  const mT = texture(T.moss, P.div(0.92)), gT = texture(T.granite, P.div(0.8)), lT = texture(T.litter, P.div(2.3)), lN = texture(T.litterN, P.div(2.3));

  const onRock = smoothstep(0.34, 0.62, max(rock.add(nB.r.sub(0.5).mul(0.4)), ridge));
  const fine = texture(T.noise, P.mul(1.7));
  const bare = extra.x.add(mT.r.sub(0.4).mul(0.7)).add(nB.g.sub(0.5).mul(0.6)).add(fine.g.sub(0.5).mul(0.75));
  const mossRock = smoothstep(0.33, 0.45, bare).mul(ridge.mul(0.75).oneMinus());
  const mossSoil = smoothstep(0.55, 0.72, nA.g.mul(0.55).add(nB.g.mul(0.35)).add(mT.r.mul(0.25)).add(rock.mul(0.35))).mul(path.oneMinus()).mul(mead.mul(0.6).oneMinus());
  const moss = mix(mossSoil, mossRock, onRock);
  // crumbs and needles collect in the hollows of the rock
  const crumbs = onRock.oneMinus().max(smoothstep(0.62, 0.80, nB.r.add(lT.a.mul(0.22))).mul(ridge.oneMinus()));

  // moss: dark between the fronds, yellow-green at the tips, browner in patches
  const mh = mT.r.mul(extra.z.mul(0.65).add(0.52)), tint = mT.a.mul(0.7).add(nA.r.mul(0.5)).add(nB.g.mul(0.3));
  const mossTip = mix(MOSS_TIP, MOSS_BROWN, smoothstep(0.58, 0.95, tint)).mul(nB.r.mul(0.5).add(0.72));
  const mossCol = mix(MOSS_LOW, mix(MOSS_MID, mossTip, smoothstep(0.35, 0.85, mh)), smoothstep(0.08, 0.5, mh));
  // granite under weather: grey-green lichen film, dark in the wet
  const lichen = smoothstep(0.42, 0.75, nB.g.add(gT.a.mul(0.2)));
  const rockCol = mix(mix(gT.rgb, vec3(gT.g), 0.6).mul(0.55), color(0x6a6a5c).mul(gT.a.mul(0.6).add(0.5)), lichen.mul(0.5).add(0.15)).mul(mix(float(1), nA.r.mul(0.8).add(0.35), ridge));
  // soil: leaves in the wood, reddish trodden crumbs on the path, straw in the clearing
  const straw = mix(color(0x3a2c18), color(0xa98f5e), mh.mul(0.8).add(lT.a.mul(0.3)));
  const farK = smoothstep(3, 14, dist).mul(0.75), leafCol = mix(mix(lT.rgb, vec3(lT.g), 0.3).mul(fine.g.mul(0.7).add(0.55)), color(0x75623f).mul(nB.g.mul(0.5).add(0.75)), farK);
  const trod = mix(leafCol.mul(0.8), color(0x58452f).mul(gT.a.mul(0.5).add(0.45)).mul(fine.r.mul(0.6).add(0.7)), smoothstep(0.35, 0.65, nB.r.add(fine.r.mul(0.3))).mul(0.45).add(0.45));
  const soilCol = mix(mix(leafCol.mul(nA.r.mul(0.5).add(0.85)), trod, path), straw, smoothstep(0.15, 0.5, mead.add(nB.r.sub(0.5).mul(0.4))).mul(0.85));
  const bareCol = mix(mix(rockCol, soilCol, crumbs), mossCol, moss);

  const lit = crumbs.mul(moss.oneMinus());
  const nMoss = slope(mT.yz).mul(1.15), nLit = slope(lN.xy).mul(farK.mul(-0.6).add(1)).mul(mix(float(0.75), float(0.35), path)), nRock = slope(nB.zw).mul(0.55);
  const bump = mix(mix(nRock, nLit, crumbs), nMoss, moss);
  const cavity = mix(mix(float(0.95), lT.a.mul(0.75).add(0.35), crumbs), mh.mul(0.95).add(0.22), moss);

  // snow settles on what faces up, first in the hollows
  const press = trackAt(P), e = 0.02;
  const pn = vec2(trackAt(P.add(vec2(e, 0))).sub(press), trackAt(P.add(vec2(0, e))).sub(press)).mul(SNOW_DEPTH * 0.8 / e);
  const S = smoothstep(0.25, 0.6, WINTER.u.mul(1.45).sub(cavity.mul(0.35)).add(nB.r.sub(0.5).mul(0.35)).sub(N.y.oneMinus().mul(1.6))).mul(press.mul(0.25).oneMinus());
  const nSnow = slope(nA.zw).mul(0.10).add(slope(nB.zw).mul(0.12)).add(slope(fine.zw).mul(0.13)).add(slope(mT.yz).mul(smoothstep(5, 1.5, dist)).mul(0.26)).add(pn);
  const flat = press.mul(0.6).oneMinus(), under = bump.mul(flat).add(pn.mul(0.45));
  const n = N.add(vec3(mix(under.x, nSnow.x, S), 0, mix(under.y, nSnow.y, S))).normalize();
  // one crystal in a cell, lit only from its own few angles
  const cell = P.mul(70), id = cell.floor(), h1 = id.dot(vec2(12.9898, 78.233)).sin().mul(43758.5453).fract(), look = positionWorld.sub(cameraPosition).normalize();
  const spot = cell.fract().sub(vec2(h1.mul(0.6).add(0.2), h1.mul(7.3).fract().mul(0.6).add(0.2))).length();
  const glint = smoothstep(0.18, 0.05, spot).mul(smoothstep(0.93, 0.99, h1.mul(17).add(look.dot(vec3(13, 9, 11))).fract())).mul(smoothstep(6, 1.5, dist)).mul(S);

  const m = new WoodMaterial({
    wrap: mix(mix(float(0.07), float(0.24), crumbs.max(moss.mul(0.6))), float(0.06), S),
    thin: mossCol.mul(moss).mul(mh).mul(flat).mul(2.4).mul(S.oneMinus()).add(SNOW.mul(S).mul(0.10)),
    spec: mix(lit.mul(lN.z).mul(farK.mul(-0.8).add(1)).mul(path.mul(-0.8).add(1)).mul(0.13).add(onRock.mul(0.05)), glint.mul(6), S), shine: 26,
    ao: place.w.mul(mix(cavity, press.mul(0.45).oneMinus(), S)),
  });
  m.colorNode = mix(bareCol.mul(cavity.mul(0.5).add(0.5)).mul(flat), SNOW.mul(press.mul(0.12).oneMinus()), S).mul(place.w.mul(0.6).add(0.4));
  m.normalNode = toView(n);
  const pv = positionLocal.xz, up = snowUp.mul(SNOW_DEPTH).mul(smoothstep(0.3, 1.1, pv.length()).mul(0.65).add(0.35));
  m.positionNode = positionLocal.add(vec3(0, up.sub(trackAt(pv, 0).mul(max(up.mul(0.8), 0.012))), 0));
  return m;
}

// ---------------------------------------------------------------- things that lie on it
// Instances by hand: 16 bytes of place, 16 of turn, 16 of colour. No matrices.
function instanced(geo, list, fields) {
  const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.instanceCount = list.length;
  for (const [name, n] of fields) { const a = new Float32Array(list.length * n); list.forEach((o, i) => a.set(o[name], i * n)); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, n)); }
  g.boundingSphere = new THREE.Sphere(V3(0, 0, 0), 45); return g;
}
const qrot = (q, v) => { const t = cross(q.xyz, v).mul(2); return v.add(t.mul(q.w)).add(cross(q.xyz, t)); };

// one leaf, a fan about its middle rib, curled. `rib` is 1 along the veins.
function leafGeometry(outline, curl) {
  const pos = [0, 0, 0], rib = [1], idx = [], r = rng(outline.length), y = (u, v) => curl * (u * u * 1.9 + v * v * 0.7) + 0.05 * Math.sin(u * 9 + v * 5) * (Math.abs(u) + Math.abs(v)) + r() * 0.03;
  outline.forEach(([u, v, w]) => { pos.push(u, y(u, v), -v); rib.push(w ?? (Math.abs(u) < 0.02 ? 1 : 0)); });
  const n = outline.length; for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + (i + 1) % n);
  const s = pos.length / 3, tail = outline.reduce((a, b) => Math.min(a, b[1]), 0);          // the stalk
  pos.push(-0.012, 0.01, -tail * 0.7, 0.012, 0.01, -tail * 0.7, 0.05, 0.09, -tail + 0.42); rib.push(0.5, 0.5, 0.5); idx.push(s, s + 1, s + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('rib', new THREE.Float32BufferAttribute(rib, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function twigGeometry(seed) {
  const r = rng(seed), pos = [], rib = [], idx = [], tube = (p, d, len, rad, segs, fork) => { const b = pos.length / 3, q = p.clone(), dir = d.clone().normalize();
    for (let i = 0; i <= segs; i++) { const u = V3(0, 1, 0).cross(dir).normalize(), w = dir.clone().cross(u), R = rad * (1 - 0.75 * i / segs);
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; pos.push(q.x + (u.x * Math.cos(a) + w.x * Math.sin(a)) * R, q.y + (u.y * Math.cos(a) + w.y * Math.sin(a)) * R, q.z + (u.z * Math.cos(a) + w.z * Math.sin(a)) * R); rib.push(0.3); }
      if (i < segs) for (let k = 0; k < 3; k++) { const a = b + i * 3 + k, c = b + i * 3 + (k + 1) % 3; idx.push(a, c, a + 3, c, c + 3, a + 3); }
      if (fork && i && i < segs) tube(q, dir.clone().add(V3((r() - 0.5) * 2, r() * 0.25, (r() - 0.5) * 2)), len * (0.25 + r() * 0.3), rad * 0.55, 2, false);
      q.addScaledVector(dir, len / segs); dir.add(V3((r() - 0.5) * 0.5, (r() - 0.45) * 0.12, (r() - 0.5) * 0.5)).normalize(); } };
  tube(V3(-0.5, 0.01, 0), V3(1, 0.03, 0), 1, 0.014, 5, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('rib', new THREE.Float32BufferAttribute(rib, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// shared by leaves and twigs. col.w is the curl.
function litterMaterial(T, wet) {
  const at = attribute('at', 'vec4'), turn = attribute('turn', 'vec4'), col = attribute('col', 'vec4'), rib = attribute('rib', 'float');
  const p = positionLocal.mul(vec3(1, col.w.mul(snowUp.mul(-0.85).add(1)), 1)), n = attribute('normal', 'vec3').mul(vec3(col.w, 1, col.w));
  const N = varying(qrot(turn, n)).normalize(), side = N.mul(faceDirection), back = faceDirection.mul(0.5).add(0.5);
  const tone = texture(T.noise, varying(positionLocal.xz.mul(0.6).add(at.xz.mul(3.1))));
  const vein = smoothstep(0.86, 0.985, varying(rib)), c = varying(col.rgb);
  const base = mix(c.mul(0.95).add(0.008), c.mul(0.85), back).mul(tone.r.mul(0.8).add(0.55)).mul(mix(float(1), float(0.62), vein));
  const snow = smoothstep(0.35, 0.9, WINTER.u.add(side.y.sub(0.8)));
  const m = new WoodMaterial({ thin: c.mul(wet * 1.3).mul(snow.oneMinus()), spec: float(0.06 * wet).mul(tone.g.add(0.3)).mul(snow.oneMinus()), shine: 22, wrap: 0.05 });
  m.side = THREE.DoubleSide; m.colorNode = mix(base, SNOW, snow); m.normalNode = toView(side);
  m.positionNode = qrot(turn, p.mul(at.w)).add(at.xyz).sub(vec3(0, snowUp.mul(0.035), 0));
  return m;
}
const UP = V3(0, 1, 0);
function lay(x, z, r, scale, lift, tilt, col, curl) {
  const n = groundNormal(x, z); n.x += (r() - 0.5) * tilt; n.z += (r() - 0.5) * tilt; n.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, r() * TAU));
  return { at: [x, surfaceHeight(x, z) + lift, z, scale], turn: [q.x, q.y, q.z, q.w], col: [...col, curl] };
}
const offStone = (x, z, m = 0) => Math.hypot(x - STONE.x, (z - STONE.z) * 1.3) > 0.85 + m;
function scatterLeaves(kind, count, seed) {
  const r = rng(seed), out = [], c = new THREE.Color();
  const pal = kind === 'maple' ? ['#5e2c1a', '#6f3f20', '#4a2820', '#54424a', '#7a5630', '#3c2b2c'] : ['#4f4146', '#584b4e', '#6b5134', '#4c3428', '#74603c', '#43363a', '#62545a', '#5a3a24', '#6a4426'];
  for (let tries = 0; out.length < count && tries < count * 30; tries++) {
    const a = r() * TAU, d = 0.75 + 15 * Math.pow(r(), 1.7), x = Math.cos(a) * d, z = Math.sin(a) * d;
    // they lie in drifts, more to the right where the wind left them, few in the clearing
    const drift = vnoise(x * 0.55 + 70, z * 0.55), want = smooth(0.30, 0.75, drift) * lerp(0.35, 1, smooth(-2.5, 2.5, x + z * 0.15)) * (1 - 0.8 * meadow(x, z)) + 0.07;
    if (r() > want || !offStone(x, z)) continue;
    c.set(pal[r() * pal.length | 0]).multiplyScalar(0.6 + r() * 0.5);
    const maple = kind === 'maple', s = maple ? 0.08 + r() * 0.07 : 0.036 + r() * 0.034;
    out.push(lay(x, z, r, s, -0.004 + r() * 0.010, r() < 0.15 ? 1.7 : 0.6, [c.r, c.g, c.b], (r() < 0.25 ? -1 : 1) * (0.35 + r() * 1.1)));
  }
  return out;
}
// moss that stands up from the surface where you can lean down to it
function sprigGeometry() {
  const r = rng(9), pos = [], tip = [], nor = [];
  for (let i = 0; i < 7; i++) { const a = r() * TAU, d = r() * 0.55, x = Math.cos(a) * d, z = Math.sin(a) * d, b = r() * TAU, w = 0.10 + r() * 0.07, h = 0.5 + r() * 0.6, l = 0.35 + r() * 0.5, c = a + (r() - 0.5);
    pos.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + Math.cos(c) * l, h, z + Math.sin(c) * l); tip.push(0, 0, 1);
    for (let k = 0; k < 3; k++) nor.push(Math.cos(c) * 0.5, 0.8, Math.sin(c) * 0.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('rib', new THREE.Float32BufferAttribute(tip, 1));
  g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i)); return g;
}
function sprigs(count) {
  const r = rng(61), out = [];
  for (let tries = 0; out.length < count && tries < count * 12; tries++) {
    const a = r() * TAU, d = 0.5 + 3.4 * Math.pow(r(), 0.8), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (rockness(x, z) < 0.5 || mossOn(x, z) < 0.35 + r() * 0.4) continue;
    out.push({ at: [x, surfaceHeight(x, z) - 0.004, z, 0.013 + r() * 0.014], turn: [r() * TAU, r()] });
  }
  return out;
}
const spinY = (a, v) => { const c = a.cos(), s = a.sin(); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };
function sprigMaterial() {
  const at = attribute('at', 'vec4'), turn = attribute('turn', 'vec2'), k = varying(attribute('rib', 'float')), hue = varying(turn.y);
  const c = mix(MOSS_LOW, mix(MOSS_TIP, MOSS_BROWN, smoothstep(0.45, 1.1, hue)).mul(hue.mul(0.4).add(0.8)), k.mul(0.9).add(0.1));
  const m = new WoodMaterial({ thin: c.mul(k).mul(1.8), wrap: 0.3, ao: k.mul(0.7).add(0.3) });
  m.side = THREE.DoubleSide; m.colorNode = c; m.normalNode = toView(varying(spinY(turn.x, attribute('normal', 'vec3'))).normalize());
  const p = at.xyz.add(spinY(turn.x, positionLocal).mul(at.w));
  m.positionNode = p.sub(vec3(0, trackAt(at.xz, 0).mul(0.02).add(snowUp.mul(0.02)), 0));
  return m;
}

// ---------------------------------------------------------------- grass
// A tussock is a handful of real blades. Each vertex carries the middle of the
// blade and its half width apart, so the shader can keep a far blade wide enough
// not to shimmer.
function tussock(seed, o) {
  const r = rng(seed), pos = [], side = [], nor = [], aux = [], idx = [], p = V3(), d = V3(), s = V3(), n = V3();
  for (let b = 0; b < o.blades; b++) {
    const a = r() * TAU, rad = Math.sqrt(r()) * o.base, len = lerp(o.len[0], o.len[1], r()), segs = o.segs, tw = r() * TAU, stalk = r() < (o.stalks || 0);
    let pitch = stalk ? 0.06 + r() * 0.18 : 0.12 + r() * r() * 0.9, yaw = a + (r() - 0.5) * 1.6; const droop = stalk ? 0.15 + r() * 0.35 : lerp(o.droop[0], o.droop[1], r()), W = o.w * (0.6 + r() * 0.8) * (stalk ? 0.7 : 1), kink = r() < 0.22 ? 1 + (r() * (segs - 1) | 0) : -1;
    p.set(Math.cos(a) * rad, -0.03, Math.sin(a) * rad); const v0 = pos.length / 3, tone = r();
    for (let i = 0; i <= segs; i++) {
      d.set(Math.cos(yaw) * Math.sin(pitch), Math.cos(pitch), Math.sin(yaw) * Math.sin(pitch));
      s.set(-Math.sin(yaw + tw * 0.15), 0, Math.cos(yaw + tw * 0.15)).applyAxisAngle(d, Math.sin(tw) * 0.9); n.crossVectors(s, d).normalize(); if (n.y < 0) n.negate();
      const q = i / segs, w = i === segs ? 0 : W * (1 - 0.65 * q * q) * (stalk && q > 0.7 ? 2.8 : 1);
      for (const g of i === segs ? [0] : [-1, 1]) { pos.push(p.x, Math.max(p.y, -0.03), p.z); side.push(s.x * w * g, s.y * w * g, s.z * w * g); nor.push(n.x, n.y, n.z); aux.push(q, tone); }
      const L = len * (stalk ? 1.45 : 1) / segs; p.addScaledVector(d, L); pitch = Math.min(2.5, pitch + droop / segs * (0.4 + 1.3 * q) + (i === kink ? 0.7 + r() * 0.7 : 0)); yaw += (r() - 0.5) * 0.35;
      if (p.y < 0.01 && i > 1) { p.y = 0.01 + r() * 0.02; pitch = 1.45; }
    }
    for (let i = 0; i < segs; i++) { const k = v0 + i * 2; idx.push(k, k + 1, k + 2); if (i < segs - 1) idx.push(k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, c] of [['position', pos, 3], ['side', side, 3], ['normal', nor, 3], ['aux', aux, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, c));
  g.setIndex(idx); return g;
}
function grassMaterial() {
  const at = attribute('at', 'vec4'), turn = attribute('turn', 'vec4'), aux = attribute('aux', 'vec2');   // turn: yaw, height, green, tone
  const q = aux.x, flex = q.mul(q);
  const low = mix(float(1), mix(float(0.72), float(0.2), turn.z), snowUp), h = turn.y.mul(low);           // snow bends it, and buries the green
  const c = spinY(turn.x, positionLocal).mul(vec3(at.w, at.w.mul(h), at.w)).toVar();
  const w = windNode(at.x, at.z), sway = w.mul(flex).mul(at.w).mul(0.13), flutter = sin(uTime.mul(3.1).add(turn.x.mul(7)).add(aux.y.mul(21))).mul(sway).mul(0.35);
  const mid = at.xyz.add(c).add(vec3(sway.mul(WIND.dx).add(flutter.mul(WIND.dz)), sway.mul(-0.25), sway.mul(WIND.dz).sub(flutter.mul(WIND.dx))));
  const sd = spinY(turn.x, attribute('side', 'vec3')), len = sd.length().max(1e-5), px = mid.distance(cameraPosition).mul(0.00085);
  const m0 = varying(aux.x), tone = varying(aux.y), green = varying(turn.z), clump = varying(turn.w);
  const dry = mix(mix(color(0x6e4f2a), color(0xc2a878), tone), color(0x8d7a5c), clump.mul(0.6)), live = mix(color(0x3f4f1a), color(0x7f8a34), tone);
  const col = mix(dry, live, green.mul(m0.mul(-0.35).add(1))).mul(m0.mul(0.75).add(0.32).min(1));
  const N = varying(spinY(turn.x, attribute('normal', 'vec3'))).normalize();
  const seen = mix(col, vec3(col.dot(vec3(0.3, 0.6, 0.1))), LOOK.u.mul(0.6));
  const snow = smoothstep(0.55, 1.0, WINTER.u.mul(0.95).add(tone.sub(0.5).mul(0.5)).add(N.y.sub(0.55).mul(0.5))).mul(0.85);
  const m = new WoodMaterial({ thin: seen.mul(m0.mul(1.6).add(0.2)).mul(snow.mul(0.7).oneMinus()), wrap: 0.1, ao: m0.mul(0.8).add(0.25).min(1), spec: float(0.05), shine: 12 });
  m.side = THREE.DoubleSide; m.colorNode = mix(seen, SNOW, snow); m.normalNode = toView(N.mul(faceDirection).add(vec3(0, 0.35, 0)).normalize());
  m.positionNode = mid.add(sd.div(len).mul(len.mul(at.w).max(px.mul(smoothstep(1e-5, 2e-4, len)))));
  return m;
}
function scatterGrass() {
  const r = rng(404), near = [], far = [], low = [];
  const free = (x, z, m) => Math.hypot(x, z) > 1.7 && pathDist(x, z) > PATH_W + 0.15 && offStone(x, z, m) && nearTrees.every(t => Math.hypot(t.x - x, t.z - z) > t.r + 0.06);
  const put = (x, z, s, h, green) => { const o = { at: [x, surfaceHeight(x, z), z, s], turn: [r() * TAU, h, green, r()] }; (green > 0.6 ? low : Math.hypot(x, z) < 7.6 ? near : far).push(o); };
  const D = TIER.density;
  for (let i = 0; i < 1500 * D; i++) {                                     // the clearing
    const x = -24 + r() * 24, z = -21 + r() * 20, k = meadow(x, z); if (r() > smooth(0.05, 0.55, k) * lerp(0.25, 1, smooth(0.25, 0.6, vnoise(x * 0.5, z * 0.5 + 40))) || rockness(x, z) > 0.4 || !free(x, z, 0)) continue;
    put(x, z, 0.7 + r() * 0.6, 0.75 + r() * 0.5, r() * 0.25);
  }
  for (let i = 0; i < 1300 * D; i++) {                                     // the fringe where the bedrock goes under
    const a = r() * TAU, x = -0.6 + Math.cos(a) * (4 + r() * 6), z = -1.2 + Math.sin(a) * (3 + r() * 5.4), k = rockness(x, z);
    if (k > 0.55 || r() > 0.44 * smooth(0.36, 0.62, vnoise(x * 0.6 + 5, z * 0.6)) || !free(x, z, 0.1)) continue;
    put(x, z, 0.42 + r() * 0.45, 0.6 + r() * 0.5, r() * 0.5);
  }
  for (let i = 0; i < 1100 * D; i++) {                                      // thin, everywhere in the wood
    const a = r() * TAU, d = 5 + r() * 24, x = Math.cos(a) * d, z = Math.sin(a) * d; if (r() > smooth(0.42, 0.75, vnoise(x * 0.35 + 90, z * 0.35)) || rockness(x, z) > 0.3 || !free(x, z, 0)) continue;
    put(x, z, 0.45 + r() * 0.5, 0.6 + r() * 0.5, r() * 0.4);
  }
  for (let i = 0; i < 700 * D; i++) {                                      // short green tufts in the moss
    const a = r() * TAU, d = 1.8 + r() * 8, x = Math.cos(a) * d, z = Math.sin(a) * d, k = rockness(x, z), edge = 4 * k * (1 - k);
    if (r() > 0.10 + 0.75 * edge * smooth(0.4, 0.7, vnoise(x * 0.9 + 33, z * 0.9)) || !free(x, z, 0)) continue;
    put(x, z, 0.5 + r() * 0.6, 0.7 + r() * 0.5, 0.75 + r() * 0.25);
  }
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r() * 0.2, x = STONE.x + Math.cos(a) * (0.95 + r() * 0.2), z = STONE.z + Math.sin(a) * (0.72 + r() * 0.2); put(x, z, 0.4 + r() * 0.5, 0.7 + r() * 0.5, r() < 0.5 ? 0.9 : 0.3); }
  return { near, far, low };
}

// ---------------------------------------------------------------- the stone
// Outlines read off by eye from the photograph: left and right edge, half depth, at each height.
const PROFILE = [[0, -0.66, 0.90, 0.46], [0.3, -0.68, 0.76, 0.45], [0.7, -0.82, 0.66, 0.44], [1.3, -0.80, 0.59, 0.41], [1.75, -0.70, 0.61, 0.38], [2.05, -0.57, 0.66, 0.34], [2.35, -0.38, 0.59, 0.28], [2.55, -0.20, 0.45, 0.20], [2.66, 0.0, 0.34, 0.10], [2.7, 0.18, 0.20, 0.01]];
function profile(y, k) { let i = 1; while (i < PROFILE.length - 1 && PROFILE[i][0] < y) i++; const a = PROFILE[i - 1], b = PROFILE[i], q = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return lerp(a[k], b[k], q); }
export const DRILL = [V3(0.06, 1.02, 0), V3(0.17, 2.36, 0)];               // the two old drill holes, on the face
const facets = (x, y, z, f) => { const a = Math.abs(vnoise(x * f + z * f * 0.6, y * f + 7) - 0.5), b = Math.abs(vnoise(x * f * 2.3 + 19, y * f * 2.1 - z * f * 2) - 0.5); return a * 1.3 + b * 0.7; };
// flat chips meeting at edges, the way granite breaks
function chips(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y); let b = -9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = ix + i, v = iy + j, h = k => vnoise(u * 7.31 + k * 13.7 + 0.5, v * 5.17 + k * 3.1 + 0.5) - 0.5;
    const dx = x - u - 0.5 - h(1), dy = y - v - 0.5 - h(2); b = Math.max(b, h(3) * 0.5 + dx * h(4) * 1.5 + dy * h(5) * 1.5 - (dx * dx + dy * dy) * 0.5); }
  return b;
}
// where it was split from its bed: planes that shear the body off flat, [normal, distance]
const SPLITS = [[0.10, 0.06, -1, 0.35], [0.62, 0.10, -0.80, 0.63], [-0.72, 0.16, -0.68, 0.76], [0.25, 0.62, -0.76, 1.78], [-0.70, 0.70, -0.12, 2.02], [0.86, 0.50, 0.02, 1.68], [0.93, -0.12, 0.36, 0.52], [-0.80, 0.02, 0.60, 0.80]]
  .map(([x, y, z, d]) => { const n = V3(x, y, z), l = n.length(); return [n.divideScalar(l), d / l]; });
function stoneGeometry() {
  const A = QUEST ? 72 : 92, B = QUEST ? 68 : 84, P = [], N = [], M = [], idx = [];
  const at = (u, t) => {
    const y = 2.7 * Math.sin(t * Math.PI / 2) ** 0.92, L = profile(y, 1), R = profile(y, 2), D = profile(y, 3), a = u * TAU, c = Math.cos(a), s = Math.sin(a);
    const pw = v => Math.sign(v) * Math.abs(v) ** 0.62;
    let x = (L + R) / 2 + (R - L) / 2 * pw(c), z = D * pw(s) - 0.10 * (y / 2.7) + 0.05 * Math.sin(y * 1.7), rough = 0.25;
    if (s > 0) {                                                            // the face: a smooth old skin, and below the ledge a broken bowl
      const ledge = 1.80 + 0.74 * (x + 0.26) + 0.06 * (vnoise(x * 3.1, 3) - 0.5), under = smooth(-0.03, 0.09, ledge - y), right = smooth(-0.52, -0.10, x + 0.16 * (1.8 - y)), fade = lerp(0.25, 1, smooth(0.1, 1.5, y));
      const cut = under * right; z -= s * cut * fade * (0.20 + 0.04 * smooth(0.9, 0, ledge - y)); rough = lerp(0.18, 1, cut);
      z += s * 0.05 * smooth(0.5, 0, Math.abs(x + 0.55)) * (1 - cut);
    } else { rough = 0.75; z += 0.07 * -s * smooth(0.7, 0, Math.hypot(x - 0.1, (y - 1.5) * 0.7)); }
    const f = facets(x, y, z, 5.5) - 0.28, g = facets(x + 3, y * 1.2, z + 1, 13) - 0.28; let ox = c, oz = s; const q = Math.hypot(ox, oz); const amp = rough * smooth(2.7, 2.35, y) + 0.08, side = x * 0.8 + z * 1.3 * Math.sign(c);
    const ch = (chips(side * 2.6 + (s > 0 ? 0 : 40), y * 2.2) * 0.15 + chips(side * 6 + 9, y * 5.2) * 0.055) * amp * (1 - 0.55 * c * c); x += ox / q * ch; z += oz / q * ch;
    x += ox / q * (f * 0.030 + g * 0.022) * amp; z += oz / q * (f * 0.030 + g * 0.022) * amp;
    for (const [n, d] of SPLITS) { const over = x * n.x + y * n.y + z * n.z - d - 0.02 * (vnoise(x * 5 + n.x * 9, y * 5) - 0.5) - 0.012 * (chips(side * 9, y * 8) + 0.2); if (over > 0) { x -= n.x * over; z -= n.z * over; } }
    return [x, y, z, rough];
  };
  const a = V3(), b = V3(), c = V3(), d = V3();
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
    const u = (i % A) / A, t = j / B, p = at(u, t), e = 0.004;
    a.fromArray(at(u + e, t)); b.fromArray(at(u - e, t)); c.fromArray(at(u, Math.min(1, t + e))); d.fromArray(at(u, Math.max(0, t - e)));
    a.sub(b); c.sub(d); c.cross(a); if (c.lengthSq() < 1e-14 || t > 0.995) c.set(0, 1, 0); c.normalize();
    P.push(p[0], p[1] - (j ? 0.12 : 0.6), p[2]); N.push(c.x, c.y, c.z); M.push(p[3], 1 - 0.5 * smooth(-0.1, -0.8, c.y) , smooth(0.6, 0, p[1]));
  }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; idx.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['skin', M, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(idx); return g;
}
function stoneMaterial(T) {
  const p = varying(attribute('position', 'vec3')), G = varying(attribute('normal', 'vec3')).normalize(), skin = attribute('skin', 'vec3');
  // each face takes the planar look that suits it, with a narrow seam
  const w = G.abs().pow(9).toVar(), ws = w.x.add(w.y).add(w.z), pick = (t, k) => texture(t, p.xy.mul(k)).mul(w.z).add(texture(t, p.zy.mul(k).add(0.31)).mul(w.x)).add(texture(t, p.xz.mul(k).add(0.7)).mul(w.y)).div(ws);
  const gT = pick(T.granite, 1.45), rT = pick(T.rough, 1.05), nz = texture(T.noise, p.xy.add(p.z.mul(0.7)).mul(0.62)), nf = texture(T.noise, p.xy.sub(p.z).mul(1.5).add(0.2));
  const rough = skin.x;
  const tang = vec3(slope(rT.x), slope(rT.y), 0).mul(rough.mul(1.9).add(0.25)), grain = gT.a.sub(0.6);
  const bx = vec3(tang.x.mul(w.z).add(tang.y.mul(w.y)), tang.y.mul(w.z.add(w.x)), tang.x.mul(w.x).add(tang.y.mul(w.y)));
  // the old skin has browned; the break is still pink. Dark water stain at the foot.
  const patina = smoothstep(0.7, 0.15, rough.add(nz.r.sub(0.5).mul(0.5)));
  const gr = mix(gT.rgb, vec3(gT.g), 0.35), deep = gr.mul(gr.mul(0.9).add(0.62));
  let col = mix(deep.mul(1.05), mix(deep, color(0x86664a), 0.4), patina);
  col = mix(col, col.mul(vec3(0.42, 0.38, 0.38)), smoothstep(0.55, 0.9, skin.z.add(nz.g.mul(0.55))).mul(0.8));
  // lichen: pale rosettes with an edge, and a few mustard ones
  const ro = nf.r.mul(0.65).add(nz.g.mul(0.5)), ring = smoothstep(0.70, 0.76, ro.add(gT.a.mul(0.06))), rim = ring.mul(smoothstep(0.86, 0.76, ro));
  col = mix(col, mix(color(0x85806c), color(0xa9a68e), rim).mul(gT.a.mul(0.6).add(0.55)), ring.mul(0.55));
  col = mix(col, color(0x9a7a28), smoothstep(0.80, 0.86, nf.g.mul(0.7).add(nz.r.mul(0.35)).add(gT.a.mul(0.05))).mul(0.4));
  // moss where water sits: the foot and the top
  const mossy = smoothstep(0.62, 0.85, skin.z.mul(0.55).add(G.y.clamp().mul(0.35)).add(nf.g.mul(0.35))), mCol = mix(MOSS_LOW, MOSS_TIP, nf.r.mul(gT.a));
  col = mix(col, mCol, mossy.mul(0.85)).mul(rT.z.mul(0.55).add(0.62)).mul(smoothstep(-0.12, 0.28, p.y).mul(0.55).add(0.45));
  // drill holes: march the eye ray to the inside wall of a real cylinder, so they stay holes from any side
  const inv = uniform(new THREE.Matrix4()), eye = inv.mul(vec4(cameraPosition, 1)).xyz, v = p.sub(varying(eye)).normalize();
  let hole = float(0), edge = float(0);
  for (const h of DRILL) { const R = 0.021, o = p.xy.sub(vec2(h.x, h.y - 0.12)), face = smoothstep(0.2, 0.4, G.z), a = v.xy.dot(v.xy).max(1e-4), b = o.dot(v.xy), cc = o.dot(o).sub(R * R);
    const t = b.negate().add(b.mul(b).sub(a.mul(cc)).max(0).sqrt()).div(a), deep = t.mul(v.z.abs()).div(R * 1.6), k = smoothstep(R, R * 0.93, o.length()).mul(face);
    hole = max(hole, k.mul(smoothstep(0, 1, deep).mul(0.62).add(0.36))); edge = max(edge, smoothstep(R * 1.9, R, o.length()).mul(face).mul(k.oneMinus())); }
  col = col.mul(hole.oneMinus()).mul(edge.mul(0.45).add(1));
  const snow = smoothstep(0.30, 0.55, WINTER.u.mul(0.35).sub(0.35).add(G.y).add(rT.z.sub(0.5).mul(0.55)).add(nf.r.sub(0.5).mul(0.35))).mul(smoothstep(0.1, 0.6, WINTER.u)).mul(hole.oneMinus());
  const m = new WoodMaterial({ spec: gT.a.mul(gT.a).mul(0.16).mul(snow.oneMinus()), shine: 40, ao: skin.y.mul(rT.z.mul(0.6).add(0.55)).mul(hole.oneMinus()), wrap: 0.04 });
  const n = G.add(bx.mul(snow.mul(0.8).oneMinus())).add(vec3(grain.mul(0.25), 0, 0)).normalize(), nW = uniform(new THREE.Matrix3());
  m.colorNode = mix(col, SNOW, snow); m.normalNode = toView(nW.mul(n)); m.userData.set = o => { o.updateMatrixWorld(true); inv.value.copy(o.matrixWorld).invert(); nW.value.setFromMatrix4(o.matrixWorld); };
  return m;
}

// ---------------------------------------------------------------- fallen trunks
// [x, z, yaw, length, radius]: pine that came down years ago
const LOGS = [[-3.6, -6.9, 0.22, 4.6, 0.10], [-2.1, -7.6, -0.35, 3.4, 0.07], [-8.6, 1.6, 1.2, 4.2, 0.13], [9.6, 2.2, 1.9, 5.0, 0.12], [4.2, -10.4, 0.5, 4.4, 0.10], [-1.5, 8.6, 0.1, 3.8, 0.12]];
function logGeometry() {
  const P = [], N = [], U = [], idx = [], r = rng(77);
  const limb = (x, y0, z, yaw, rise, len, rad, segs, around, bend) => { const b = P.length / 3; let a = yaw, px = x, pz = z, py = y0;
    for (let i = 0; i <= segs; i++) { const q = i / segs, dx = Math.cos(a), dz = Math.sin(a), R = rad * (1 - 0.45 * q) * (i === segs ? 0.35 : 1);
      if (rise === null) py = Math.max(py - 0.02, surfaceHeight(px, pz) + rad * 0.55);
      for (let k = 0; k <= around; k++) { const t = k / around * TAU, w = R * (1 + 0.22 * (vnoise(i * 1.7, (k % around) * 1.3 + x * 9) - 0.5)), s = Math.sin(t), c = Math.cos(t);
        P.push(px - dz * c * w, py + s * w, pz + dx * c * w); N.push(-dz * c, s, dx * c); U.push(k / around, q * len, rad); }
      if (i < segs) for (let k = 0; k < around; k++) { const v = b + i * (around + 1) + k; idx.push(v, v + around + 1, v + 1, v + 1, v + around + 1, v + around + 2); }
      px += dx * len / segs; pz += dz * len / segs; if (rise !== null) py += rise * len / segs; a += (r() - 0.5) * bend; } };
  for (const [x, z, yaw, len, rad] of LOGS) { limb(x - Math.cos(yaw) * len / 2, surfaceHeight(x - Math.cos(yaw) * len / 2, z - Math.sin(yaw) * len / 2) + rad * 0.55, z - Math.sin(yaw) * len / 2, yaw, null, len, rad, 14, 9, 0.10);
    for (let i = 0; i < 7; i++) { const q = 0.2 + r() * 0.75 - 0.5, bx = x + Math.cos(yaw) * q * len, bz = z + Math.sin(yaw) * q * len; limb(bx, surfaceHeight(bx, bz) + rad * 0.8, bz, yaw + (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.6), 0.25 + r() * 0.8, 0.25 + r() * 0.7, 0.012 + r() * 0.014, 4, 4, 0.7); } }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['bark', U, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(idx); return g;
}
function logMaterial(T) {
  const u = varying(attribute('bark', 'vec3')), G = varying(attribute('normal', 'vec3')).normalize();
  const b = texture(T.noise, vec2(u.x, u.y.mul(0.22))), f = texture(T.noise, vec2(u.x.mul(3), u.y.mul(1.4))), mT = texture(T.moss, positionWorld.xz.mul(1.3));
  const wood = mix(color(0x2a211b), color(0x7d6d5c), b.r.mul(0.6).add(f.r.mul(0.5))), mossy = smoothstep(0.55, 0.85, G.y.mul(0.55).add(f.g.mul(0.45)).add(mT.r.mul(0.2))).mul(smoothstep(0.03, 0.06, u.z));
  const col = mix(wood, mix(MOSS_LOW, MOSS_TIP, mT.r), mossy), snow = smoothstep(0.3, 0.6, WINTER.u.mul(1.1).sub(0.55).add(G.y.mul(0.6)).add(f.r.sub(0.5).mul(0.3))).mul(smoothstep(0.1, 0.5, WINTER.u));
  const m = new WoodMaterial({ thin: mix(MOSS_LOW, MOSS_TIP, mT.r).mul(mossy).mul(snow.oneMinus()), spec: float(0.12).mul(snow.oneMinus()), shine: 18, ao: G.y.mul(0.35).add(0.65) });
  m.colorNode = mix(col, SNOW, snow); m.normalNode = toView(G.add(vec3(slope(b.z).mul(0.5).add(slope(f.z).mul(0.3)), slope(f.w).mul(0.35), slope(b.w).mul(0.4)).mul(snow.mul(0.8).oneMinus())).normalize()); return m;
}

// ---------------------------------------------------------------- all of it
export async function create({ scene }) {
  const group = new THREE.Group(); group.name = 'ground'; scene.add(group);
  const [litter, litterN] = litterTex(), T = { noise: noiseTex(), moss: mossTex(), granite: graniteTex(), rough: roughTex(), litter, litterN };
  const add = (name, geo, mat, cast = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = true; m.castShadow = cast; m.matrixAutoUpdate = false; group.add(m); return m; };
  add('ground', groundGeometry(), groundMaterial(T));

  const D = TIER.density, lie = [['at', 4], ['turn', 4], ['col', 4]], leafM = litterMaterial(T, 1), twigM = litterMaterial(T, 0.15);
  add('maple', instanced(leafGeometry(mapleLeaf(), 0.55), scatterLeaves('maple', 380 * D | 0, 5), lie), leafM);
  add('leaves', instanced(leafGeometry(roundLeaf(11), 0.7), scatterLeaves('round', 1650 * D | 0, 6), lie), leafM);
  { const r = rng(31); for (const [k, n] of [[1, 70], [2, 70]]) { const list = [];
    while (list.length < n * D) { const a = r() * TAU, d = 0.8 + 13 * Math.pow(r(), 1.3), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!offStone(x, z)) continue; const g = 0.05 + r() * 0.10;
      list.push(lay(x, z, r, 0.12 + r() * r() * 0.75, 0.008, 0.10, [g * 1.25, g, g * 0.8], 1)); }
    add('twigs' + k, instanced(twigGeometry(k * 13), list, lie), twigM); } }
  add('sprigs', instanced(sprigGeometry(), sprigs(2600 * D | 0), [['at', 4], ['turn', 2]]), sprigMaterial());

  const grass = scatterGrass(), gm = grassMaterial(), gf = [['at', 4], ['turn', 4]], half = (l, k) => l.filter((_, i) => i % 2 === k);
  const NEAR = { blades: 27, segs: 4, base: 0.22, len: [0.45, 1.0], droop: [0.9, 3.0], w: 0.0027, stalks: 0.12 }, FAR = { ...NEAR, blades: 14, segs: 3, base: 0.34, w: 0.0058 };
  const LOW = { blades: 18, segs: 3, base: 0.05, len: [0.10, 0.24], droop: [0.3, 1.4], w: 0.0021 };
  add('grass0', instanced(tussock(1, NEAR), half(grass.near, 0), gf), gm); add('grass1', instanced(tussock(2, NEAR), half(grass.near, 1), gf), gm);
  // the far grass in four quarters, so what is behind you is not drawn
  for (let k = 0; k < 4; k++) {
    const l = grass.far.filter(o => Math.floor((Math.atan2(o.at[0], -o.at[2]) + 5 * Math.PI / 4) / (Math.PI / 2)) % 4 === k); if (!l.length) continue;
    const g = instanced(tussock(3 + k % 2, FAR), l, gf), box = new THREE.Box3(); l.forEach(o => box.expandByPoint(V3(...o.at.slice(0, 3)))); g.boundingSphere = box.expandByScalar(1.6).getBoundingSphere(new THREE.Sphere());
    add('far grass ' + k, g, gm);
  }
  add('tufts', instanced(tussock(5, LOW), grass.low, gf), gm);

  add('logs', logGeometry(), logMaterial(T), true);
  const stone = add('stone', stoneGeometry(), stoneMaterial(T), true); stone.position.set(STONE.x, groundHeight(STONE.x, STONE.z), STONE.z); stone.rotation.y = STONE.ry; stone.updateMatrix(); stone.material.userData.set(stone);
  return { group, debug: { tris: Object.fromEntries(group.children.map(m => [m.name, m.geometry.index.count / 3 * (m.geometry.instanceCount || 1) | 0])), counts: { near: grass.near.length, far: grass.far.length, low: grass.low.length }, textures: T, stone } };
}
