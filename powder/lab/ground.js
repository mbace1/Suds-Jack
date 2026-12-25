// Drawing the sand: rings of mesh that get coarser with distance, pushed into
// shape by base() plus the live sand, then finished per pixel. The set pieces
// (wave, tunnel, banked rocks) are meshes from the field in the same material,
// so the joint between the two does not show.
//
// Three tiers. They change ONLY the drawing; physics is the same on all:
//   low   the mesh and its slopes
//   mid   + the live sand shadows itself (a groove's wall darkens its floor)
//   high  + a short march per pixel, so a groove's near wall hides its floor
import * as THREE from 'three';
import { glsl, PERIOD } from './field.js?v=2';
import { LIVE_GLSL } from './live.js?v=2';
import { LIGHT } from './builder.js?v=2';

export const TIERS = {
  //       texels, ring cells, inner cell, live-shadow steps, relief steps, glints, pixels on the short side
  low:  { sim: 512,  N: 64,  cell: 0.5,   shadow: 0, relief: 0,  glint: 0, short: 720 },
  mid:  { sim: 1024, N: 96,  cell: 0.375, shadow: 6, relief: 0,  glint: 1, short: 900 },
  high: { sim: 1024, N: 128, cell: 0.25,  shadow: 9, relief: 10, glint: 1, short: 1080 },
};
const LEVELS = 7;

// ------------------------------------------------- the wind's fine pattern
/** Tileable: RG the slope of the ripples, B grain, A ripple height. */
function rippleTexture() {
  const N = 512, H = new Float32Array(N * N), T = 2 * Math.PI;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N;
    // integer waves only, or the tile would show its edges
    const bend = 0.55 * Math.sin(T * (u + 2 * v)) + 0.4 * Math.sin(T * (3 * u - v) + 1.7) + 0.22 * Math.sin(T * (5 * u + 4 * v) + 0.6);
    const ph = T * (4 * u - 17 * v) + 2.1 * bend;
    const amp = 0.62 + 0.38 * Math.sin(T * (2 * u + v) + 0.9 * bend);
    H[j * N + i] = amp * Math.sin(ph + 0.55 * Math.cos(ph)) + 0.25 * Math.sin(T * (9 * u + 31 * v) + 3 * bend);
  }
  const d = new Uint8Array(N * N * 4), at = (i, j) => H[(j & (N - 1)) * N + (i & (N - 1))];
  let s = 12345;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = (j * N + i) * 4;
    d[o] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (at(i + 1, j) - at(i - 1, j)) * 1.6));
    d[o + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (at(i, j + 1) - at(i, j - 1)) * 1.6));
    d[o + 2] = 70 + 185 * (rnd() * 0.6 + rnd() * 0.4);
    d[o + 3] = 127.5 + 80 * at(i, j);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };

// ------------------------------------------------------------- the horizon
/** The colour of the air along a direction. The sky and the fog both ask this. */
export const AIR = `
uniform vec3 uFog, uFogSun;
vec3 airAt(vec3 d) {
  float t = clamp(dot(d, uSun), 0.0, 1.0); t *= t; t *= t;
  return mix(uFog, uFogSun, 0.6 * t);
}`;
export const airUniforms = () => ({ uFog: { value: new THREE.Color(0.66, 0.40, 0.62) }, uFogSun: { value: new THREE.Color(1.25, 0.82, 0.66) } });

// ---------------------------------------------------------- shared shading
const SHADE = `
uniform vec3 uSun, uSunCol, uSkyCol, uBounce;
${AIR}
uniform sampler2D tRip, tLight;
uniform mat4 uShip[SHIPS];
uniform sampler2D tCrowd;                    // the flying sand, seen from above (grains.js), or nothing
uniform vec4 uShipBox;                       // xz of the middle of the sleds, reach, on
varying vec3 vP;
${LIVE_GLSL}

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// The sleds' shadows, worked out rather than rendered: each is two ellipsoids
// and a ray to the sun. No shadow map, sharp at the runner and soft far off.
float shipShade(vec3 P) {
  vec2 dd = P.xz - uShipBox.xy;
  if (uShipBox.w < 0.5 || dot(dd, dd) > uShipBox.z * uShipBox.z) return 1.0;
  float s = 1.0;
  for (int i = 0; i < SHIPS; i++) {
    vec3 o = (uShip[i] * vec4(P, 1.0)).xyz, d = (uShip[i] * vec4(uSun, 0.0)).xyz;
    float a = dot(d, d), t = -dot(o, d) / max(a, 1e-5);
    if (t > 0.0) s = min(s, smoothstep(0.80, 1.22 + t * 0.03, length(o + d * t)));
    s = min(s, 0.45 + 0.55 * smoothstep(0.7, 1.9, length(o)));             // pressed close, it loses sky too
  }
  return s;
}

vec2 bakedLight(vec2 xz) {                   // sun, sky, round the set pieces
  vec2 w = vec2(xz.x - ${PERIOD.toFixed(1)} * floor(xz.x / ${PERIOD.toFixed(1)} + 0.5), xz.y - ${PERIOD.toFixed(1)} * floor(xz.y / ${PERIOD.toFixed(1)} + 0.5));
  vec2 uv = (w - vec2(${LIGHT.x0.toFixed(1)}, ${LIGHT.z0.toFixed(1)})) / vec2(${LIGHT.w.toFixed(1)}, ${LIGHT.d.toFixed(1)});
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return vec2(1.0);
  return textureLod(tLight, uv, 0.0).rg;
}

// sand: x across, y sun reaching it, z sky it sees; kind: packed, fresh, rock
vec3 shade(vec3 P, vec3 N, vec3 V, float dist, vec2 light, vec3 kind, vec4 rip) {
  float ndl = dot(N, uSun);
  float sun = light.x * shipShade(P);
  if (dist < 90.0) sun *= exp(-1.1 * textureLod(tCrowd, (P.xz + uSun.xz * 2.5) / 128.0, 0.0).w);
  vec3 sand = vec3(0.79, 0.745, 0.725);
  sand *= 0.93 + 0.14 * (rip.b - 0.4);
  sand = mix(sand, sand * vec3(0.90, 0.885, 0.90), kind.x);        // packed: a little darker, cooler
  sand = mix(sand, sand * 1.05, kind.y * 0.6);
  float band = 0.5 + 0.5 * sin(P.y * 2.3 + sin(P.x * 0.7) * 0.8 + rip.b * 1.5);
  vec3 alb = mix(sand, mix(vec3(0.17, 0.10, 0.115), vec3(0.36, 0.215, 0.19), band) * (0.7 + 0.5 * rip.b), kind.z);
  // sand is not a wall: light gets a little way round it
  float diff = max(mix(max((ndl + 0.16) / 1.16, 0.0), max(ndl, 0.0), kind.z), 0.0);
  vec3 amb = mix(uBounce, uSkyCol, clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * light.y;
  // the bright quarter of the sky round the sun
  amb += uFogSun * 0.16 * light.y * max(dot(N, normalize(vec3(uSun.x, 0.25, uSun.z))), 0.0);
  vec3 c = alb * (uSunCol * diff * sun + amb);
  // looking toward the sun, grazing sand glows along its edges
  float ndv = clamp(dot(N, V), 0.0, 1.0), toward = clamp(-dot(V, uSun), 0.0, 1.0);
  float edge = (1.0 - ndv); edge = edge * edge * edge;
  c += uSunCol * sand * edge * (0.10 + 0.55 * toward * toward) * sun * step(0.0, ndl + 0.2) * (1.0 - kind.z);
#if GLINT > 0
  if (dist < 26.0 && kind.z < 0.5) {
    vec2 g = floor(P.xz * 46.0);
    float h = hash(g);
    float tw = fract(h * 91.7 + dot(V, vec3(7.0, 5.0, 9.0)));
    float sp = step(0.988, h) * smoothstep(0.90, 1.0, tw) * (1.0 - smoothstep(9.0, 26.0, dist));
    c += uSunCol * sp * 2.2 * sun * max(ndl, 0.0);
  }
#endif
  float f = 1.0 - exp(-pow(max(dist, 0.0) / 520.0, 1.5));
  return mix(c, airAt(-V), clamp(f, 0.0, 1.0));
}
`;
const OUT = `
#include <tonemapping_fragment>
#include <colorspace_fragment>`;

// --------------------------------------------------------------- the rings
const GROUND_VERT = `
${glsl('baseH')}
uniform vec2 uC, uIn;               // this ring's middle, and the next finer one's
uniform float uCell, uHalf, uInHalf;
uniform vec2 uLiveK;                // how much live sand this ring's vertices follow, and the next's
uniform vec3 uSun;
${LIVE_GLSL}
varying vec3 vP;
varying vec3 vB;                    // the dunes' slope, and their height
varying float vSh;
void main() {
  vec2 g = position.xz;
  vec2 w = uC + g * uCell;
  // toward the rim every odd vertex slides onto its even neighbour, so where
  // this ring ends its edge IS the next ring's edge: no cracks, no popping
  vec2 e = abs(w - uC) / uHalf;
  float m = clamp((max(e.x, e.y) - 0.72) / 0.22, 0.0, 1.0);
  w -= mod(g, 2.0) * uCell * m;
  float b = baseH(w.x, w.y);
  float h = b + liveAt(w).r * mix(uLiveK.x, uLiveK.y, m);
  // under the finer ring, duck: that one draws here
  vec2 q = abs(w - uIn);
  if (max(q.x, q.y) < uInHalf - uCell * 0.5) h -= 0.35 * uCell + 0.3;
  const float D = 0.6;
  vB = vec3((baseH(w.x + D, w.y) - baseH(w.x - D, w.y)) / (2.0 * D), (baseH(w.x, w.y + D) - baseH(w.x, w.y - D)) / (2.0 * D), b);
  // the dunes' own long shadows
  float s = 1.0, t = 2.5;
  for (int i = 0; i < DUNE_STEPS; i++) {
    float c = b + 0.15 + uSun.y * t - baseH(w.x + uSun.x * t, w.y + uSun.z * t);
    s = min(s, 0.5 + c / (0.05 * t + 0.25));
    t *= 1.55;
  }
  vSh = clamp(s, 0.0, 1.0);
  vP = vec3(w.x, h, w.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const GROUND_FRAG = `
varying vec3 vB;
varying float vSh;
uniform float uTexel;
${SHADE}
void main() {
  vec3 P = vP;
  vec3 toCam = cameraPosition - P;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 1e-3);
  vec2 g = vB.xy;
#if RELIEF > 0
  // Back the ray up to above the tallest berm, then walk it down onto the
  // live sand itself. Only near, and only where sand has moved.
  if (dist < 42.0) {
    float climb = max(V.y - dot(g, V.xz), 0.10);
    float h0 = P.y - vB.z;
    float t = min(max(0.42 - h0, 0.0) / climb, 2.8);
    float len = (t + 0.5 / climb * 0.6) / float(RELIEF);
    len = min(len, 0.36);
    float was = 1.0, tw = t;
    for (int i = 0; i < RELIEF; i++) {
      float gap = h0 + climb * t - liveAt(P.xz + V.xz * t).r;
      if (gap < 0.0) { t = mix(tw, t, clamp(was / max(was - gap, 1e-4), 0.0, 1.0)); was = 0.0; break; }
      was = gap; tw = t; t -= len;
    }
    // no hit: the mesh was right to begin with
    if (was == 0.0) P += V * t * (1.0 - smoothstep(30.0, 42.0, dist));
  }
#endif
  vec4 L = liveAt(P.xz);
  float e = clamp(dist * 0.004, uTexel, 0.8);
  float hx = liveAt(P.xz + vec2(e, 0.0)).r - liveAt(P.xz - vec2(e, 0.0)).r;
  float hz = liveAt(P.xz + vec2(0.0, e)).r - liveAt(P.xz - vec2(0.0, e)).r;
  vec2 gl = g + vec2(hx, hz) / (2.0 * e);
  // the wind's ripples: gone where a sled packed the sand or a slide buried them
  vec4 rip = texture2D(tRip, P.xz / 7.0);
  vec4 rip2 = texture2D(tRip, P.zx / 23.0 + 0.37);
  float keep = clamp(1.0 - L.g * 1.4 - L.b * 0.8, 0.0, 1.0);
  vec2 r = (rip.rg - 0.5) * 0.62 * keep * (0.55 + 0.9 * rip2.a) + (rip2.rg - 0.5) * 0.18;
  gl += r * (1.0 - smoothstep(40.0, 260.0, dist));
  vec3 N = normalize(vec3(-gl.x, 1.0, -gl.y));
  float sun = vSh;
#if SHADOW > 0
  if (dist < 60.0) {
    float up = uSun.y - dot(g, uSun.xz), s = 1.0, t = 0.10;
    for (int i = 0; i < SHADOW; i++) {
      float c = L.r + up * t + 0.015 - liveAt(P.xz + uSun.xz * t).r;
      s = min(s, 0.55 + c / (0.03 + 0.10 * t));
      t *= SHADOW_GROW;
    }
    sun *= mix(clamp(s, 0.0, 1.0), 1.0, smoothstep(40.0, 60.0, dist));
  }
#endif
  vec2 lit = bakedLight(P.xz);
  // a groove's floor sees less sky than the open dune
  lit.y *= 1.0 - 0.45 * clamp(-L.r * 2.2, 0.0, 1.0);
  gl_FragColor = vec4(shade(P, N, V, dist, vec2(sun * lit.x, lit.y), vec3(clamp(L.g, 0.0, 1.0), clamp(L.b, 0.0, 1.0), 0.0), rip), 1.0);
  ${OUT}
}`;

// ---------------------------------------------------------- the set pieces
const PIECE_VERT = `
attribute vec3 aInfo;
varying vec3 vP, vN, vInfo;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz; vN = normal; vInfo = aInfo;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const PIECE_FRAG = `
varying vec3 vN, vInfo;
${SHADE}
void main() {
  vec3 toCam = cameraPosition - vP;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 1e-3);
  vec3 N = normalize(vN);
  // ripples lie on top; a wall takes them from the side, so they never smear
  float top = smoothstep(0.35, 0.75, N.y);
  vec4 a = texture2D(tRip, vP.xz / 7.0), b = texture2D(tRip, vP.zy / 7.0);
  vec4 rip = mix(b, a, top);
  vec2 r = (rip.rg - 0.5) * (0.62 * top + 0.22) * (1.0 - smoothstep(40.0, 200.0, dist)) * (1.0 - 0.5 * vInfo.z);
  N = normalize(N - mix(vec3(0.0, r.y, r.x), vec3(r.x, 0.0, r.y), top));
  gl_FragColor = vec4(shade(vP, N, V, dist, vInfo.xy, vec3(0.0, 0.0, clamp(vInfo.z, 0.0, 1.0)), rip), 1.0);
  ${OUT}
}`;

export class Ground {
  /** @param o ships: shadow ellipsoids to allow for (two a sled); air: shared horizon colours */
  constructor(scene, live, sunV, tier, o = {}) {
    const ships = o.ships || 4;
    const T = this.tier = TIERS[tier];
    this.scene = scene;
    this.u = {
      ...live.u,
      uSun: { value: sunV },
      uSunCol: { value: new THREE.Color(1.0, 0.80, 0.60).multiplyScalar(1.6) },
      uSkyCol: { value: new THREE.Color(0.36, 0.27, 0.56).multiplyScalar(0.92) },
      uBounce: { value: new THREE.Color(0.50, 0.34, 0.42).multiplyScalar(0.62) },
      ...(o.air || airUniforms()),
      tRip: { value: Ground.rip || (Ground.rip = rippleTexture()) },
      tLight: { value: null }, tCrowd: { value: Ground.none || (Ground.none = blank()) },
      uShip: { value: Array.from({ length: ships }, () => new THREE.Matrix4()) },
      uShipBox: { value: new THREE.Vector4(0, 0, 40, 0) },
      uTexel: { value: live.dx },
    };
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    this.u.tLight.value = Ground.light || white;
    this.defines = {
      SHIPS: ships, GLINT: T.glint, RELIEF: T.relief, SHADOW: T.shadow, SHADOW_GROW: T.shadow > 6 ? '1.48' : '1.8',
      DUNE_STEPS: tier === 'low' ? 6 : 9,
    };
    const N = T.N;
    this.full = grid(N, 0);
    this.ring = grid(N, N / 4 - 4);
    this.rings = [];
    for (let l = 0; l < LEVELS; l++) {
      const cell = T.cell * 2 ** l;
      // coarse vertices cannot follow a groove, and trying makes them jump
      const k = c => c <= 0.5 ? 1 : c <= 1 ? 0.35 : 0;
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          ...this.u, uC: { value: new THREE.Vector2() }, uIn: { value: new THREE.Vector2() },
          uCell: { value: cell }, uHalf: { value: cell * N / 2 }, uInHalf: { value: l ? cell * N / 4 : 0 },
          uLiveK: { value: new THREE.Vector2(k(cell), k(cell * 2)) },
        },
        defines: this.defines, vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG,
      });
      const m = new THREE.Mesh(l ? this.ring : this.full, mat);
      m.frustumCulled = false;
      scene.add(m);
      this.rings.push(m);
    }
    this.pieceMat = new THREE.ShaderMaterial({ uniforms: this.u, defines: this.defines, vertexShader: PIECE_VERT, fragmentShader: PIECE_FRAG });
    this.pieces = [];
    if (Ground.piece) this._pieces();
  }

  /** The set pieces, once the builder has made them. */
  setPieces(b) {
    Ground.piece?.dispose(); Ground.light?.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
    g.setAttribute('aInfo', new THREE.BufferAttribute(b.info, 3));
    g.setIndex(new THREE.BufferAttribute(b.idx, 1));
    g.computeBoundingSphere();
    const t = new THREE.DataTexture(b.light, b.W, b.D, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    Ground.piece = g; Ground.light = t;
    this.u.tLight.value = t;
    this._pieces();
  }
  _pieces() {
    for (const m of this.pieces) this.scene.remove(m);
    this.pieces = [];
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(Ground.piece, this.pieceMat); this.scene.add(m); this.pieces.push(m); }
  }

  update(eye) {
    let prev = null;
    for (let l = 0; l < LEVELS; l++) {
      const U = this.rings[l].material.uniforms, s = U.uCell.value * 2;
      U.uC.value.set(Math.round(eye.x / s) * s, Math.round(eye.z / s) * s);
      if (prev) U.uIn.value.copy(prev);
      prev = U.uC.value;
    }
    // the world repeats: the set you are at, and the next one along
    const kx = Math.round(eye.x / PERIOD) * PERIOD, kz = Math.round((eye.z + 60) / PERIOD) * PERIOD;
    this.pieces.forEach((m, i) => { m.position.set(kx, 0, kz - i * PERIOD); m.updateMatrixWorld(); });
  }

  dispose() {
    for (const m of [...this.rings, ...this.pieces]) this.scene.remove(m);
    for (const m of this.rings) m.material.dispose();
    this.pieceMat.dispose(); this.full.dispose(); this.ring.dispose();
  }
}

/** An N x N grid centred on zero, without the middle `hole` cells each way. */
function grid(N, hole) {
  const h = N / 2, P = new Float32Array((N + 1) * (N + 1) * 3), I = [];
  for (let j = 0, o = 0; j <= N; j++) for (let i = 0; i <= N; i++, o += 3) { P[o] = i - h; P[o + 2] = j - h; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i - h, z = j - h;
    if (hole > 0 && x >= -hole && x < hole && z >= -hole && z < hole) continue;
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
    I.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
}
