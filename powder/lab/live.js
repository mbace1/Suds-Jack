// Live sand — the patch of the desert that remembers.
//
// SPAN metres square, following the sled. Every texel holds how far the sand
// there stands above or below the wind's dunes (R, metres), how packed it is
// (G) and how freshly it moved (B). Two small GPU passes a frame:
//
//   SLUMP   sand steeper than it can stand slides to its neighbours. What one
//           texel loses the next one gains, by the same sum, so nothing is
//           made or lost. Undisturbed texels leave on the first line.
//   STAMP   the sleds' grooves and landing craters, ADDED on top. A groove's
//           profile is a cut and two berms with the same area.
//
// The map does not scroll. It is a torus: a texel belongs to whichever repeat
// of itself is nearest the sled, and when that changes it is wiped. No copy
// pass, and a groove never blurs from being moved.
//
// PHYSICS NEVER WAITS FOR THE GPU. Reading a texture back stalls a phone for
// a frame or more, so the same stamps and the same slump also run on a plain
// array here, at 25 cm, and that is what the pads ride on.
import * as THREE from 'three';
import { base, glsl, PERIOD, COURSE, canyon } from './field.js?v=5';

/** The canyon's knots, as the shaders read them. One picture for the whole page. */
export const TRACK = COURSE === 'canyon' ? new THREE.DataTexture(canyon.table, canyon.NK, canyon.ROWS, THREE.RGBAFormat, THREE.FloatType) : null; if (TRACK) TRACK.needsUpdate = true;

export const SPAN = 128;
const FADE0 = 52, FADE1 = 61;        // the patch melts into the dunes at its rim
const MAXQ = 96;
const OUTER = 2.3;                   // a stamp's half-width, in groove half-widths
const LOOSE = 0.62, PACKED = 1.5;    // steepest slope that stands, tan

// The cut, and the berm on ONE side with half its area. x in half-widths.
const cutAt = a => a < 1 ? (1 - a * a) * (1 - a * a) : 0;
const bermAt = a => { const q = (a - 1.6) / 0.64, k = 1 - q * q; return k > 0 ? k * k / 1.28 : 0; };
// a crater: the bowl's volume, thrown out in a ring
const ringAt = r => { const q = (r - 1.38) / 0.42, k = 1 - q * q; return k > 0 ? k * k * 0.2697 : 0; };

/** GLSL for anything that wants to read the live sand. */
// What the track remembers beyond the patch (see Memory below): half a metre
// a texel, and it repeats with the world, so lap two arrives on lap one.
const MW = 256, ML = PERIOD * 2, MC = 0.5;
const MEM_GLSL = `
uniform highp sampler2D tMem;
uniform float uMem;
vec4 memAt(vec2 xz) {
  if (uMem < 0.5 || abs(xz.x) > ${(MW * MC / 2 - 1).toFixed(1)}) return vec4(0.0);
  vec2 h = textureLod(tMem, vec2(xz.x / ${(MW * MC).toFixed(1)} + 0.5, xz.y / ${PERIOD.toFixed(1)}), 0.0).rg;
  return vec4(h, 0.0, 0.0);
}
`;
export const LIVE_GLSL = MEM_GLSL + `
uniform highp sampler2D tLive;
uniform vec2 uWin;
vec4 liveAt(vec2 xz) {
  vec2 d = abs(xz - uWin);
  float m = max(d.x, d.y);
  if (m > ${FADE1.toFixed(1)}) return memAt(xz);
  vec4 c = textureLod(tLive, xz / ${SPAN.toFixed(1)}, 0.0);
  return m < ${FADE0.toFixed(1)} ? c : mix(c, memAt(xz), smoothstep(${FADE0.toFixed(1)}, ${FADE1.toFixed(1)}, m));
}
`;

const FULL_VERT = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const SLUMP_FRAG = `
uniform highp sampler2D tPrev;
uniform vec2 uOld, uNew;
uniform float uDx, uK, uDt;
varying vec2 vUv;
${glsl('baseH')}
${MEM_GLSL}
const float S = ${SPAN.toFixed(1)};
float moved = 0.0;
float flow(vec4 c, float bc, vec2 w, vec2 off, vec4 n) {
  float diff = c.r + bc - n.r - baseH(w.x + off.x, w.y + off.y);
  float lim = uDx * mix(${LOOSE.toFixed(2)}, ${PACKED.toFixed(2)}, clamp(0.5 * (c.g + n.g), 0.0, 1.0));
  float e = max(abs(diff) - lim, 0.0) * uK;
  moved += e;
  return diff > 0.0 ? e : -e;
}
void main() {
  vec2 q = vUv * S;
  vec2 w = q + S * floor((uNew - q) / S + 0.5);
  vec2 o = q + S * floor((uOld - q) / S + 0.5);
  vec2 dw = abs(w - o);
  if (max(dw.x, dw.y) > 1.0) { gl_FragColor = vec4(memAt(w).rg, 0.0, 1.0); return; }     // new ground: what was left here last lap
  float t = uDx / S;
  vec4 c = textureLod(tPrev, vUv, 0.0);
  vec4 r = textureLod(tPrev, vUv + vec2(t, 0.0), 0.0), l = textureLod(tPrev, vUv - vec2(t, 0.0), 0.0);
  vec4 u = textureLod(tPrev, vUv + vec2(0.0, t), 0.0), d = textureLod(tPrev, vUv - vec2(0.0, t), 0.0);
  if (abs(c.r) + abs(r.r) + abs(l.r) + abs(u.r) + abs(d.r) < 1e-4) { gl_FragColor = vec4(c.r, c.g, 0.0, 1.0); return; }
  vec2 rim = abs(w - uNew);
  if (max(rim.x, rim.y) > S * 0.5 - 2.0 * uDx) { gl_FragColor = c; return; }
  float bc = baseH(w.x, w.y);
  float H = c.r - flow(c, bc, w, vec2(uDx, 0.0), r) - flow(c, bc, w, vec2(-uDx, 0.0), l)
                - flow(c, bc, w, vec2(0.0, uDx), u) - flow(c, bc, w, vec2(0.0, -uDx), d);
  // comparisons, not isnan(): a NaN here would spread to its neighbours
  H = (H > -3.0 && H < 3.0) ? H : 0.0;
  float pack = clamp(c.g - moved * 5.0, 0.0, 1.0);
  float fresh = clamp(max(c.b - uDt * 0.05, min(1.0, moved * 30.0)), 0.0, 1.0);
  gl_FragColor = vec4(H, pack, fresh, 1.0);
}`;

const STAMP_VERT = `
attribute vec4 aA;      // across (half-widths), along (m), length (m), soft end (m)
attribute vec4 aB;      // depth (m), berm bias, pack, 1 = crater
varying vec4 vA; varying vec4 vB;
void main() { vA = aA; vB = aB; gl_Position = vec4(position.xy * 2.0 - 1.0, 0.0, 1.0); }`;

const STAMP_FRAG = `
varying vec4 vA; varying vec4 vB;
float cut(float a) { float k = max(1.0 - a * a, 0.0); return k * k; }
float berm(float a) { float q = (a - 1.6) / 0.64; float k = max(1.0 - q * q, 0.0); return k * k / 1.28; }
float ring(float r) { float q = (r - 1.38) / 0.42; float k = max(1.0 - q * q, 0.0); return k * k * 0.2697; }
void main() {
  // the fraction of w is the share of the cut that left as flying grains
  // (grains.js): it is not in the berm, and it comes back where it lands
  float lost = fract(vB.w) * 2.0;
  if (vB.w > 0.99) {
    float r = length(vA.xy);
    float h = ring(r) * (1.0 - lost) - cut(r);
    gl_FragColor = vec4(h * vB.x, cut(r) * vB.z, step(0.01, abs(h)), 0.0);
    return;
  }
  // each stretch of groove hands over to the next across its soft end, and
  // the two always sum to one: no gap at a joint and no double dip
  float w = clamp((vA.y + vA.w) / (2.0 * vA.w), 0.0, 1.0) - clamp((vA.y - vA.z + vA.w) / (2.0 * vA.w), 0.0, 1.0);
  float a = abs(vA.x), c = cut(a);
  float side = 1.0 + (vA.x > 0.0 ? vB.y : -vB.y);
  gl_FragColor = vec4((berm(a) * side * (1.0 - lost) - c) * vB.x * w, c * vB.z * w, (c + berm(a)) * w * step(1e-5, vB.x), 0.0);
}`;

export class LiveSand {
  /** @param size texels a side: 1024 is 12.5 cm, 512 is 25 cm */
  /** @param memory true: the track remembers from lap to lap */
  constructor(renderer, size, memory = false) {
    this.r = renderer;
    this.N = size; this.dx = SPAN / size;
    const opt = {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
      depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
    };
    this.rt = [new THREE.WebGLRenderTarget(size, size, opt), new THREE.WebGLRenderTarget(size, size, opt)];
    this.cur = 0;
    this.mem = memory ? new Uint16Array(MW * ML * 2) : new Uint16Array(2);
    this.memF = memory ? new Float32Array(MW * ML * 2) : null;
    this.memT = new THREE.DataTexture(this.mem, memory ? MW : 1, memory ? ML : 1, THREE.RGFormat, THREE.HalfFloatType);
    this.memT.minFilter = this.memT.magFilter = THREE.LinearFilter;
    this.memT.wrapT = THREE.RepeatWrapping; this.memT.needsUpdate = true;
    this.u = { tLive: { value: this.rt[0].texture }, uWin: { value: new THREE.Vector2() }, tMem: { value: this.memT }, uMem: { value: memory ? 1 : 0 }, tTrack: { value: TRACK } };
    this.top = null;                     // see follow()
    this.memDirty = 0;
    this.cam = new THREE.Camera();

    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.slump = new THREE.ShaderMaterial({
      uniforms: { tTrack: this.u.tTrack, tMem: this.u.tMem, uMem: this.u.uMem, tPrev: { value: null }, uOld: { value: new THREE.Vector2() }, uNew: { value: new THREE.Vector2() },
        uDx: { value: this.dx }, uK: { value: 0.18 }, uDt: { value: 0 } },
      vertexShader: FULL_VERT, fragmentShader: SLUMP_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
      blending: THREE.NoBlending,
    });
    this.slumpScene = new THREE.Scene();
    const m1 = new THREE.Mesh(tri, this.slump); m1.frustumCulled = false; this.slumpScene.add(m1);

    const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAXQ * 12); this.a = new Float32Array(MAXQ * 16); this.b = new Float32Array(MAXQ * 16);
    const idx = [];
    for (let q = 0; q < MAXQ; q++) idx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3);
    const dyn = (arr, k) => new THREE.BufferAttribute(arr, k).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', dyn(this.pos, 3)); g.setAttribute('aA', dyn(this.a, 4)); g.setAttribute('aB', dyn(this.b, 4));
    g.setIndex(idx);
    this.stamp = new THREE.ShaderMaterial({
      vertexShader: STAMP_VERT, fragmentShader: STAMP_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
      side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    });
    this.stampScene = new THREE.Scene();
    const m2 = new THREE.Mesh(g, this.stamp); m2.frustumCulled = false; this.stampScene.add(m2);
    this.q = 0; this.queue = [];

    // the physics' copy
    this.M = 512; this.c = SPAN / this.M;
    this.H = new Float32Array(this.M * this.M);
    this.P = new Float32Array(this.M * this.M);
    this.row = 0;
    this.cx = this.cz = 0;
    this.wipe = true;
  }

  // ------------------------------------------------------------- the stamps
  /** A stretch of groove. bias -1..1 throws the sand to one side: +1 is right of travel. */
  groove(x0, z0, x1, z1, w, depth, bias = 0, pack = 0.8, lost = 0) {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
    if (L < 1e-3 || depth < 1e-4) return;
    const ux = dx / L, uz = dz / L, e = Math.min(0.3, L * 0.5), W = w * OUTER;
    // right of travel is (-uz, ux) with x right and z toward you
    const rx = -uz, rz = ux;
    const c = [];
    for (const s of [-e, L + e]) for (const a of [-1, 1]) c.push([x0 + ux * s + rx * a * W, z0 + uz * s + rz * a * W, a * OUTER, s]);
    this._quad(c, L, e, depth, bias, pack, Math.min(lost, 0.9) / 2);
    this._mirror(c, (x, z) => {
      const px = x - x0, pz = z - z0, s = px * ux + pz * uz, a = (px * rx + pz * rz) / w, A = Math.abs(a);
      if (A > OUTER) return;
      const k = v => v < 0 ? 0 : v > 1 ? 1 : v;
      const t = k((s + e) / (2 * e)) - k((s - L + e) / (2 * e));
      if (t <= 0) return;
      const cu = cutAt(A);
      _h = (bermAt(A) * (1 + (a > 0 ? bias : -bias)) - cu) * depth * t; _p = cu * pack * t;
    });
  }

  /** The cushion's weight over the whole width: no groove, a little firmer every pass. */
  press(x0, z0, x1, z1, w, pack) {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
    if (L < 1e-3) return;
    const ux = dx / L, uz = dz / L, e = Math.min(0.3, L * 0.5), rx = -uz, rz = ux, c = [];
    for (const s of [-e, L + e]) for (const a of [-1, 1]) c.push([x0 + ux * s + rx * a * w, z0 + uz * s + rz * a * w, a, s]);
    this._quad(c, L, e, 0, 0, pack, 0);
    this._mirror(c, (x, z) => {
      const px = x - x0, pz = z - z0, s = px * ux + pz * uz, a = Math.abs(px * rx + pz * rz) / w;
      if (a > 1) return;
      const k = v => v < 0 ? 0 : v > 1 ? 1 : v;
      _p = cutAt(a) * pack * Math.max(0, k((s + e) / (2 * e)) - k((s - L + e) / (2 * e)));
    });
  }

  /** A landing: the bowl's sand goes into the rim. */
  crater(x, z, r, depth, lost = 0) {
    const R = r * OUTER, c = [];
    for (const j of [-1, 1]) for (const i of [-1, 1]) c.push([x + i * R, z + j * R, i * OUTER, j * OUTER]);
    this._quad(c, 0, 1, depth, 0, 0.7, 1 + Math.min(lost, 0.9) / 2);
    this._mirror(c, (X, Z) => {
      const q = Math.hypot(X - x, Z - z) / r;
      if (q > OUTER) return;
      const cu = cutAt(q); _h = (ringAt(q) - cu) * depth; _p = cu * 0.7;
    });
  }

  _quad(c, L, e, depth, bias, pack, kind) {
    // out of the patch it would land on whatever shares the torus there
    if (c.some(v => Math.max(Math.abs(v[0] - this.cx), Math.abs(v[1] - this.cz)) > SPAN / 2 - 0.5)) return;
    // where it lands on the torus, once more for each edge it hangs over
    const kx = Math.floor(c[0][0] / SPAN), kz = Math.floor(c[0][1] / SPAN);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
      const p = c.map(v => { const x = v[0] / SPAN - kx + i, z = v[1] / SPAN - kz + j;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); return [x, z]; });
      if (x1 < 0 || x0 > 1 || z1 < 0 || z0 > 1) continue;
      if (this.q >= MAXQ) return;
      const q = this.q++;
      for (let n = 0; n < 4; n++) {
        this.pos.set([p[n][0], p[n][1], 0], (q * 4 + n) * 3);
        this.a.set([c[n][2], c[n][3], L, e], (q * 4 + n) * 4);
        this.b.set([depth, bias, pack, kind], (q * 4 + n) * 4);
      }
    }
  }

  /** Run fn(x, z) over the mirror's cells under a quad; it leaves its answer in _h, _p. */
  _mirror(c, fn) {
    const M = this.M, d = this.c;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const v of c) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); }
    const lim = SPAN / 2 - 1;
    // a sled out of the patch still wears the track: straight into the memory
    if (this.memF && (z0 < this.cz - lim || z1 > this.cz + lim)) return this._memStamp(x0, x1, z0, z1, fn);
    x0 = Math.max(x0, this.cx - lim); x1 = Math.min(x1, this.cx + lim);
    z0 = Math.max(z0, this.cz - lim); z1 = Math.min(z1, this.cz + lim);
    for (let j = Math.floor(z0 / d); j <= z1 / d; j++) for (let i = Math.floor(x0 / d); i <= x1 / d; i++) {
      _h = _p = 0;
      fn((i + 0.5) * d, (j + 0.5) * d);
      if (_h === 0 && _p === 0) continue;
      const o = (j & (M - 1)) * M + (i & (M - 1));
      this.H[o] += _h; this.P[o] = Math.min(1, this.P[o] + _p);
    }
  }

  // ------------------------------------------------------------- the memory
  _mi(x, z) {                                        // the memory cell of a world point, or -1
    const i = Math.floor(x / MC) + MW / 2;
    if (i < 0 || i >= MW) return -1;
    const j = Math.floor(z / MC); return (((j % ML) + ML) % ML) * MW + i;
  }
  _memSet(o, h, p) {
    this.memF[o * 2] = h; this.memF[o * 2 + 1] = p;
    this.mem[o * 2] = THREE.DataUtils.toHalfFloat(h); this.mem[o * 2 + 1] = THREE.DataUtils.toHalfFloat(p);
    this.memDirty++;
  }
  _memStamp(x0, x1, z0, z1, fn) {
    if (!this.holds(z0) || !this.holds(z1)) return;
    for (let j = Math.floor(z0 / MC); j <= z1 / MC; j++) for (let i = Math.floor(x0 / MC); i <= x1 / MC; i++) {
      const o = this._mi((i + 0.5) * MC, (j + 0.5) * MC); if (o < 0) continue;
      let h = 0, p = 0;
      for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { _h = _p = 0; fn((i + a) * MC, (j + b) * MC); h += _h / 4; p += _p / 4; }
      if (h || p) this._memSet(o, Math.max(Math.min(-0.7, this.memF[o * 2]), Math.min(Math.max(0.6, this.memF[o * 2]), this.memF[o * 2] + h)), Math.min(1, this.memF[o * 2 + 1] + p));
    }
  }
  /**
   * The memory is one stretch long, and the canyon is not: it holds BACK metres
   * behind you and the rest ahead. As you move, the rows you leave become new
   * ground far in front. fresh(z0, z1): somebody may have been there already.
   */
  follow(z, fresh) {
    if (!this.memF) return; const BACK = 90, top = Math.floor((z + BACK) / MC); let d = this.top === null ? ML : this.top - top; this.top = top; if (!d) return;
    const jump = Math.abs(d) >= ML; if (jump) d = ML;
    // rows top-ML+1 .. top are held. Going on, the new ones are at the far end; going back, at the near one
    const a = d > 0 ? top - ML + 1 : top + d + 1, n = Math.abs(d);
    for (let j = a; j < a + n; j++) { const o = (((j % ML) + ML) % ML) * MW * 2; this.memF.fill(0, o, o + MW * 2); this.mem.fill(0, o, o + MW * 2); }
    fresh?.(a * MC, (a + n) * MC); this.memDirty++; return jump;
  }
  /** Is this row held just now? */
  holds(z) { if (this.top === null) return true; const j = Math.floor(z / MC); return j <= this.top && j > this.top - ML; }
  /** Two runners' worth of packed track at (x, z), put straight into the memory. */
  rut(x, z, h, p) { if (canyon.ice && COURSE === 'canyon' && canyon.ice(x, z) > 0.01) return; for (const s of [-1, 1]) { const o = this._mi(x + s * 0.95, z); if (o >= 0 && this.holds(z)) this._memSet(o, Math.max(-0.5, this.memF[o * 2] - h), Math.min(0.9, this.memF[o * 2 + 1] + p)); } }
  /** Bank sand here, out of sight ahead of the sled: fn(dx, dz) -> metres. No fn: the wind takes it away again. */
  pile(x, z, R, fn) {
    if (!this.memF) return;
    for (let j = Math.floor((z - R) / MC); j <= (z + R) / MC; j++) for (let i = Math.floor((x - R) / MC); i <= (x + R) / MC; i++) {
      const o = this._mi((i + 0.5) * MC, (j + 0.5) * MC), dx = (i + 0.5) * MC - x, dz = (j + 0.5) * MC - z; if (o < 0 || dx * dx + dz * dz > R * R) continue;
      const h = fn ? fn(dx, dz) : 0; if (fn && h < 0.01) continue;
      if (fn || this.memF[o * 2] > 0.3) this._memSet(o, fn ? Math.max(0, this.memF[o * 2]) * 0.3 + h : 0, fn ? 0.25 : this.memF[o * 2 + 1]);
    }
    this.memT.needsUpdate = true;
    if (Math.abs(x - this.cx) < SPAN / 2 + R && Math.abs(z - this.cz) < SPAN / 2 + R) this.again = true;          // it is in sight after all: read it now
  }
  /** Bilinear, the way the texture is read, so the two copies start equal. */
  _memRead(x, z) {
    const u = x / MC - 0.5, v = z / MC - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
    _h = _p = 0;
    for (const [a, b, w] of [[0, 0, (1 - f) * (1 - g)], [1, 0, f * (1 - g)], [0, 1, (1 - f) * g], [1, 1, f * g]]) {
      const o = this._mi((i + a + 0.5) * MC, (j + b + 0.5) * MC); if (o < 0) continue;
      _h += this.memF[o * 2] * w; _p += this.memF[o * 2 + 1] * w;
    }
  }

  /** How packed the memory is here (tests, the results card). */
  memAt(x, z) { this._memRead(x, z); return _p; }

  // -------------------------------------------------------------- reading it
  /** The physics' answer: height above the dunes and packing, bilinear. */
  at(x, z, out) {
    const m = Math.max(Math.abs(x - this.cx), Math.abs(z - this.cz));
    out.h = out.pack = 0;
    if (m > FADE1) return out;
    const M = this.M, u = x / this.c - 0.5, v = z / this.c - 0.5;
    const i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j;
    const i0 = i & (M - 1), i1 = (i + 1) & (M - 1), j0 = (j & (M - 1)) * M, j1 = ((j + 1) & (M - 1)) * M;
    const t = (m - FADE0) / (FADE1 - FADE0), k = t <= 0 ? 1 : 1 - t * t * (3 - 2 * t);
    const a = (1 - fx) * (1 - fz), b = fx * (1 - fz), c = (1 - fx) * fz, d = fx * fz;
    out.h = k * (this.H[j0 + i0] * a + this.H[j0 + i1] * b + this.H[j1 + i0] * c + this.H[j1 + i1] * d);
    out.pack = k * (this.P[j0 + i0] * a + this.P[j0 + i1] * b + this.P[j1 + i0] * c + this.P[j1 + i1] * d);
    return out;
  }

  // ------------------------------------------------------------- each frame
  /** @param draw false: move and slide the pads' copy only (tests) */
  update(x, z, dt, draw = true) {
    const r = this.r, ac = r.autoClear, rt0 = r.getRenderTarget();
    r.autoClear = false;
    const d = this.c, ox = this.cx, oz = this.cz;
    // both grids step their window by whole mirror cells
    const nx = Math.round(x / (2 * d)) * 2 * d, nz = Math.round(z / (2 * d)) * 2 * d;
    if (this.wipe || this.again || Math.abs(nx - ox) > SPAN * 0.4 || Math.abs(nz - oz) > SPAN * 0.4) {
      if (this.memF && !this.wipe && !this.again) this._whole(ox, oz, true);          // a jump: keep what was here
      this.H.fill(0); this.P.fill(0); this.q = this.wipe ? 0 : this.q;
      if (this.memF && this.wipe) { this.memF.fill(0); this.mem.fill(0); }
      if (this.memF) { this.memT.needsUpdate = true; if (!this.wipe) this._whole(nx, nz, false); }
      const col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha();
      r.setClearColor(0, 0);
      for (const t of this.rt) { r.setRenderTarget(t); r.clear(true, false, false); }
      r.setClearColor(col, al);
      // "came from far away": every texel then reads the memory for itself
      this.slump.uniforms.uOld.value.set(nx + (this.wipe ? 0 : SPAN * 3), nz);
      this.wipe = this.again = false;
    } else {
      this._strips(ox, oz, nx, nz);
      this.slump.uniforms.uOld.value.set(ox, oz);
    }
    this.cx = nx; this.cz = nz;
    this._slumpMirror();
    if (!draw) { this.q = 0; r.setRenderTarget(rt0); r.autoClear = ac; return; }

    const U = this.slump.uniforms;
    U.uNew.value.set(nx, nz); U.uDt.value = dt;
    U.tPrev.value = this.rt[this.cur].texture;
    this.cur ^= 1;
    r.setRenderTarget(this.rt[this.cur]);
    r.render(this.slumpScene, this.cam);
    if (this.q) {
      const a = this.geo.attributes;
      for (const [k, w] of [['position', 12], ['aA', 16], ['aB', 16]]) {
        a[k].clearUpdateRanges(); a[k].addUpdateRange(0, this.q * w); a[k].needsUpdate = true;
      }
      this.geo.setDrawRange(0, this.q * 6);
      r.render(this.stampScene, this.cam);
      this.q = 0;
    }
    this.u.tLive.value = this.rt[this.cur].texture;
    this.u.uWin.value.set(nx, nz);
    r.setRenderTarget(rt0);
    r.autoClear = ac;
  }

  /** All of the patch into the memory, or out of it. */
  _whole(cx, cz, save) {
    const M = this.M, d = this.c, h = M / 2, ci = Math.round(cx / d), cj = Math.round(cz / d), { H, P } = this, at = (i, j) => (j & (M - 1)) * M + (i & (M - 1));
    if (!save) { for (let j = cj - h; j < cj + h; j++) for (let i = ci - h; i < ci + h; i++) { this._memRead((i + 0.5) * d, (j + 0.5) * d); const o = at(i, j); H[o] = _h; P[o] = _p; } return; }
    for (let j = cj - h; j < cj + h; j += 2) for (let i = ci - h; i < ci + h; i += 2) {
      const m = this._mi((i + 1) * d, (j + 1) * d); if (m < 0 || !this.holds((j + 1) * d)) continue;
      const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), e = at(i + 1, j + 1);
      this._memSet(m, (H[a] + H[b] + H[c] + H[e]) / 4, (P[a] + P[b] + P[c] + P[e]) / 4);
    }
  }

  /**
   * The window moved. A column or row of the mirror now stands for ground on
   * the other side of the patch: what it held goes into the memory first, and
   * what the memory holds for its new place comes out.
   */
  _strips(ox, oz, nx, nz) {
    const M = this.M, d = this.c, h = M / 2, { H, P } = this;
    const i0 = Math.round(ox / d), i1 = Math.round(nx / d), j0 = Math.round(oz / d), j1 = Math.round(nz / d);
    // cell (i, j) of the old window, its place in the new one
    const go = (i, j, I, J) => {
      const o = (j & (M - 1)) * M + (i & (M - 1));
      if (this.memF) {
        if ((i & 1) === 0 && (j & 1) === 0) {
          const o1 = (j & (M - 1)) * M + ((i + 1) & (M - 1)), u = ((j + 1) & (M - 1)) * M, o2 = u + (i & (M - 1)), o3 = u + ((i + 1) & (M - 1));
          const m = this._mi((i + 1) * d, (j + 1) * d);
          if (m >= 0) { const a = (H[o] + H[o1] + H[o2] + H[o3]) / 4, b = (P[o] + P[o1] + P[o2] + P[o3]) / 4; if (a || b || this.memF[m * 2] || this.memF[m * 2 + 1]) this._memSet(m, a, b); }
        }
      } else { H[o] = P[o] = 0; }
    };
    const fill = (i, j) => { const o = (j & (M - 1)) * M + (i & (M - 1)); this._memRead((i + 0.5) * d, (j + 0.5) * d); H[o] = _h; P[o] = _p; };
    const di = i1 - i0, dj = j1 - j0;
    // columns first, over the old rows; then rows, over the new columns
    for (const pass of [go, this.memF ? fill : null]) {
      if (!pass) break;
      const s = pass === fill ? M : 0;
      if (di > 0) for (let i = i0 - h; i < i0 - h + di; i++) for (let j = j0 - h; j < j0 + h; j++) pass(i + s, j);
      if (di < 0) for (let i = i0 + h + di; i < i0 + h; i++) for (let j = j0 - h; j < j0 + h; j++) pass(i - s, j);
    }
    for (const pass of [go, this.memF ? fill : null]) {
      if (!pass) break;
      const s = pass === fill ? M : 0;
      if (dj > 0) for (let j = j0 - h; j < j0 - h + dj; j++) for (let i = i1 - h; i < i1 + h; i++) pass(i, j + s);
      if (dj < 0) for (let j = j0 + h + dj; j < j0 + h; j++) for (let i = i1 - h; i < i1 + h; i++) pass(i, j - s);
    }
    // the texture only has to be right by the time the patch comes round to it
    this.memWait = (this.memWait || 0) + Math.abs(dj);
    if (this.memDirty && this.memWait > 120) { this.memWait = 0; this.memDirty = 0; this.memT.needsUpdate = true; }
  }

  /** The same slides on the mirror, a sixteenth of it a frame. */
  _slumpMirror() {
    const { M, H, P, c: d } = this, rows = M >> 4;
    const ci = Math.round(this.cx / d), cj = Math.round(this.cz / d), h = M / 2;
    for (let n = 0; n < rows; n++) {
      const j = this.row; this.row = (this.row + 1) & (M - 1);
      const wj = j + M * Math.round((cj - j) / M);
      if (Math.abs(wj - cj) > h - 3) continue;
      const jo = j * M, ju = ((j + 1) & (M - 1)) * M;
      for (let i = 0; i < M; i++) {
        const o = jo + i, a = H[o], r = jo + ((i + 1) & (M - 1)), u = ju + i;
        if (a === 0 && H[r] === 0 && H[u] === 0) continue;
        const wi = i + M * Math.round((ci - i) / M);
        if (Math.abs(wi - ci) > h - 3) continue;
        const x = (wi + 0.5) * d, z = (wj + 0.5) * d, b = base(x, z);
        for (const [q, bn] of [[r, base(x + d, z)], [u, base(x, z + d)]]) {
          const diff = H[o] + b - H[q] - bn;
          const lim = d * (LOOSE + (PACKED - LOOSE) * Math.min(1, 0.5 * (P[o] + P[q])));
          const e = Math.abs(diff) - lim;
          if (e <= 0) continue;
          const f = Math.sign(diff) * e * 0.4;
          H[o] -= f; H[q] += f;
        }
      }
    }
  }

  clear() { this.wipe = true; this.top = null; }
  /** Add to the drawn sand: fn renders into it (grains coming to rest). */
  into(fn) { const r = this.r, t = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(this.rt[this.cur]); fn(this.cam); r.setRenderTarget(t); r.autoClear = ac; }

  dispose() { this.memT.dispose(); for (const t of this.rt) t.dispose(); this.slump.dispose(); this.stamp.dispose(); this.geo.dispose(); }
}
let _h = 0, _p = 0;
