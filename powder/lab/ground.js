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
import { BEAM_GLSL } from './air.js?v=3';
import { glsl, PERIOD, COURSE, canyon } from './field.js?v=5';
import { LIVE_GLSL } from './live.js?v=6';
import { LIGHT, BEAM, GI } from './builder.js?v=7';

export const TIERS = {
  //       texels, ring cells, inner cell, live-shadow steps, relief steps, glints, pixels on the short side
  low:  { sim: 512,  N: 64,  cell: 0.5,   shadow: 0, relief: 0,  glint: 0, short: 720 },
  mid:  { sim: 1024, N: 96,  cell: 0.375, shadow: 6, relief: 0,  glint: 1, short: 900 },
  high: { sim: 1024, N: 128, cell: 0.25,  shadow: 9, relief: 10, glint: 1, short: 1080 },
};
const CANYON = COURSE === 'canyon', LEVELS = CANYON ? 6 : 7;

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

/** Rock, tileable: RG the slope of its face, B how pale it is, A cracks and hollows. */
function rockTexture() {
  const N = 512, H = new Float32Array(N * N), T = 2 * Math.PI;
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // value noise on lattices that all divide the tile, so it wraps
  const oct = (nx, ny, amp, f) => {
    const L = Float32Array.from({ length: nx * ny }, rnd), q = t => t * t * (3 - 2 * t);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / N * nx, v = j / N * ny, a = Math.floor(u), b = Math.floor(v), x = q(u - a), y = q(v - b), g = (p, r) => L[(r % ny) * nx + p % nx];
      const n = (g(a, b) * (1 - x) + g(a + 1, b) * x) * (1 - y) + (g(a, b + 1) * (1 - x) + g(a + 1, b + 1) * x) * y;
      H[j * N + i] += amp * f(n);
    }
  };
  const ridge = n => 1 - Math.abs(2 * n - 1), plain = n => n - 0.5;
  oct(6, 10, 1.0, plain); oct(5, 28, 0.6, plain); oct(14, 20, 0.6, plain); oct(9, 13, 0.35, ridge); oct(12, 90, 0.26, plain); oct(48, 60, 0.24, ridge); oct(128, 140, 0.13, plain);
  const d = new Uint8Array(N * N * 4), at = (i, j) => H[(j & (N - 1)) * N + (i & (N - 1))];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = (j * N + i) * 4, c = at(i, j), wide = (at(i + 9, j) + at(i - 9, j) + at(i, j + 9) + at(i, j - 9)) / 4, k = v => Math.max(0, Math.min(255, v));
    d[o] = k(127.5 + 420 * (at(i + 1, j) - at(i - 1, j))); d[o + 1] = k(127.5 + 420 * (at(i, j + 1) - at(i, j - 1)));
    d[o + 2] = k(118 + 95 * (c - 0.35)); d[o + 3] = k(200 + 460 * (c - wide));
  }
  return tile(d, N);
}
function tile(d, N) {
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
/** The beds, bottom to top, as colour: ox-red, ochre, bone, plum and coal, each finely laminated. */
function bedTexture() {
  const N = 1024, d = new Uint8Array(N * 4), pal = [[104, 40, 30], [150, 66, 38], [186, 104, 60], [214, 168, 124], [84, 34, 44], [48, 28, 38], [168, 82, 48], [226, 196, 160]];
  let s = 4242, y = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, order = [5, 0, 1, 4, 2, 0, 3, 1, 5, 6, 7, 0, 2, 4, 1, 3, 0, 6, 2, 7];
  for (let b = 0; y < N; b++) {
    const h = Math.round(18 + rnd() * rnd() * 110), c = pal[order[b % order.length]];
    for (let i = 0; i < h && y < N; i++, y++) { const l = 0.94 + 0.12 * rnd() * (rnd() > 0.8 ? 1 : 0.3) - (i < 4 ? 0.30 : 0); for (let k = 0; k < 3; k++) d[y * 4 + k] = Math.min(255, c[k] * l); d[y * 4 + 3] = 255; }
  }
  const t = new THREE.DataTexture(d, 1, N, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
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
const HELP = CANYON ? canyon.TRACK_GLSL : '';
/** Where in the light picture: three stretches stand in it, one after another, round and round. */
export const LIGHT_UV = CANYON
  ? `vec2 lightUV(vec2 w) { return vec2((w.x - ${LIGHT.x0.toFixed(1)}) / ${LIGHT.w.toFixed(1)}, fract((w.y + 320.0) / ${(3 * PERIOD).toFixed(1)})); }`
  : `vec2 lightUV(vec2 xz) { vec2 w = xz - ${PERIOD.toFixed(1)} * floor(xz / ${PERIOD.toFixed(1)} + 0.5); return (w - vec2(${LIGHT.x0.toFixed(1)}, ${LIGHT.z0.toFixed(1)})) / vec2(${LIGHT.w.toFixed(1)}, ${LIGHT.d.toFixed(1)}); }`;
const SHADE = `
uniform vec3 uSun, uSunCol, uSkyCol, uBounce;
${AIR}
uniform sampler2D tRip, tLight, tGlow, tSmoke;
uniform float uGlow;
uniform mat4 uShip[SHIPS];
uniform sampler2D tCast; uniform mat4 uCast; uniform vec3 uCastOn;       // the sleds as the sun sees them: on, texel, metres across
uniform vec4 uHeadP[6], uHeadD[6];           // each sled's lamps: where and how strong, which way and how hot the burner
uniform sampler2D tCrowd;                    // the flying sand, seen from above (grains.js), or nothing
uniform float uMix;                          // between this sun's shade and the next one's
uniform vec4 uShipBox;                       // xz of the middle of the sleds, reach, on
varying vec3 vP;
${LIVE_GLSL}

vec3 gGlow = vec3(0.0);                      // the light its neighbours throw on it
float gRough = 1.0; vec3 gF0 = vec3(0.04);   // how the surface shines: 1 is chalk, 0 is glass
vec3 gRock = vec3(0.3);                      // the colour of the stone here, when it is stone
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// The sleds' shadows, worked out rather than rendered: each is two ellipsoids
// and a ray to the sun. No shadow map, sharp at the runner and soft far off.

#ifdef CANYON
uniform float uDusk;
${HELP}
// the lamps along both sides, one every sixteen metres, on whatever is near them
vec3 lamps(vec3 P, vec3 N) {
  float zc = floor(P.z / 16.0) * 16.0 + 8.0; vec4 k = track(zc, 0); float m = k.x, w = k.y * 0.98; vec3 sum = vec3(0.0);
  for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; vec3 d = vec3(m + s * w, 0.0, zc) - P; d.y = 5.6 - P.y; float r = dot(d, d);
    sum += (i == 0 ? vec3(0.10, 0.85, 0.80) : vec3(1.0, 0.42, 0.10)) * (0.35 + 0.65 * max(dot(N, d) / sqrt(r), 0.0)) * 5.0 / (4.0 + r); }
  return sum * uDusk * 3.4;
}
#endif
float unDepth(vec4 v) { return dot(v, vec4(255.0 / 256.0 / 16777216.0, 255.0 / 256.0 / 65536.0, 255.0 / 256.0 / 256.0, 255.0 / 256.0)); }
/** Their true outline on the sand: soft where it has fallen a long way. Negative where the map does not reach. */
float castShade(vec3 P) {
  if (uCastOn.x < 0.5) return -1.0;
  vec3 c = (uCast * vec4(P, 1.0)).xyz; vec2 e = abs(c.xy - 0.5); if (max(e.x, e.y) > 0.49 || c.z > 1.0) return -1.0;
  float a = 6.2832 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))), gap = 0.0, n = 0.0;
  mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a));
  for (int i = 0; i < 4; i++) { float d = unDepth(textureLod(tCast, c.xy + R * vec2(i < 2 ? 1.0 : -1.0, i % 2 == 0 ? 1.0 : -1.0) * uCastOn.y * 3.0, 0.0)); if (d < c.z - 0.0006) { gap += c.z - d; n += 1.0; } }
  float r = max(uCastOn.y * 0.9, (n > 0.0 ? gap / n : 0.0) * 120.0 * 0.014 / uCastOn.z), s = 0.0;
  for (int i = 0; i < 9; i++) { float t = (float(i) + 0.5) / 9.0, b = float(i) * 2.39996; s += step(c.z - 0.0006, unDepth(textureLod(tCast, c.xy + R * vec2(cos(b), sin(b)) * sqrt(t) * r, 0.0))); }
  return s / 9.0;
}
/** Headlamps thrown forward over the ripples, and the burner on the sand behind. */
vec3 heads(vec3 P, vec3 N) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec4 H = uHeadP[i], D = uHeadD[i]; if (H.w <= 0.0 && D.w <= 0.0) continue; vec3 d = H.xyz + D.xyz * 4.2 - P; float r2 = dot(d, d); if (r2 > 4900.0) continue;
    float r = sqrt(r2); vec3 l = d / r; float k = dot(-l, D.xyz), beam = smoothstep(0.90, 0.985, k) + 0.25 * smoothstep(0.70, 0.95, k);
    sum += vec3(1.0, 0.86, 0.66) * H.w * beam * (0.12 + 0.88 * max(dot(N, l), 0.0)) * 60.0 / (14.0 + r2);
    d = H.xyz - D.xyz * 4.6 - P; r2 = dot(d, d); sum += vec3(1.0, 0.42, 0.13) * D.w * (0.25 + 0.75 * max(dot(N, d) / sqrt(max(r2, 1e-4)), 0.0)) * 1.6 / (0.7 + r2);
  }
  return sum;
}
float shipShade(vec3 P) {
  vec2 dd = P.xz - uShipBox.xy;
  if (uShipBox.w < 0.5 || dot(dd, dd) > uShipBox.z * uShipBox.z) return 1.0;
  float s = 1.0, c = castShade(P);
  for (int i = 0; i < SHIPS; i++) {
    vec3 o = (uShip[i] * vec4(P, 1.0)).xyz, d = (uShip[i] * vec4(uSun, 0.0)).xyz;
    float a = dot(d, d), t = -dot(o, d) / max(a, 1e-5);
    if (t > 0.0 && c < 0.0) s = min(s, smoothstep(0.80, 1.22 + t * 0.03, length(o + d * t)));
    s = min(s, 0.45 + 0.55 * smoothstep(0.7, 1.9, length(o)));             // pressed close, it loses sky too
  }
  return c < 0.0 ? s : s * c;
}

${LIGHT_UV}
vec2 bakedLight(vec2 xz) {                   // sun, sky, round the set pieces
  vec2 uv = lightUV(xz);
  if (uv.x <= 0.0 || uv.x >= 1.0 || (uv.y <= 0.0 || uv.y >= 1.0) ${CANYON ? '&& false' : ''}) return vec2(1.0);
  vec3 l = textureLod(tLight, uv, 0.0).rgb;
  return vec2(mix(l.r, l.b, uMix), l.g);
}

vec3 hazed(vec3 c, vec3 P, vec3 V, float dist) {
#ifdef CANYON
  // dust hangs low in here: thick along the floor, clear up at the rim
  float low = exp(-max(P.y, 0.0) / 34.0);
  float f = 1.0 - exp(-pow(max(dist, 0.0) / mix(620.0, 270.0, low), 1.35));
#else
  float f = 1.0 - exp(-pow(max(dist, 0.0) / 520.0, 1.5));
#endif
  return mix(c, airAt(-V), clamp(f, 0.0, 1.0));
}

#ifdef CANYON
/** One light for every material: the sun's own highlight, and what the surface mirrors of the sky, the haze and the sand. */
vec3 shine(vec3 N, vec3 V, float sun, float sky) {
  if (gRough > 0.97) return vec3(0.0);
  vec3 H = normalize(V + uSun), R = reflect(-V, N); float a = max(gRough * gRough, 0.004), nh = max(dot(N, H), 0.0), lh = max(dot(uSun, H), 0.1), nl = max(dot(N, uSun), 0.0), nv = clamp(dot(N, V), 0.0, 1.0);
  float d = nh * nh * (a * a - 1.0) + 1.0001, D = a * a / (d * d * max(lh * lh, 0.1) * (gRough + 0.5) * 4.0);
  vec3 env = mix(airAt(R), uSkyCol * 1.25, smoothstep(0.05, 0.75, R.y)); env = mix(gGlow * uSunCol + uBounce * 0.35, env, smoothstep(-0.25 - 0.4 * gRough, 0.12 + 0.3 * gRough, R.y));
  float f = 1.0 - nv; f *= f * f * f * f; vec3 F = gF0 + (max(vec3(1.0 - gRough), gF0) - gF0) * f;
  return uSunCol * gF0 * min(D, 60.0) * nl * sun + env * F * sky;
}
#endif

// sand: x across, y sun reaching it, z sky it sees; kind: packed, fresh, rock
vec3 shade(vec3 P, vec3 N, vec3 V, float dist, vec2 light, vec3 kind, vec4 rip) {
  light = clamp(light, 0.0, 1.0);            // at a silhouette the baked light runs on past the triangle
  float ndl = dot(N, uSun);
  float sun = light.x * shipShade(P);
  if (dist < 90.0) sun *= exp(-1.1 * textureLod(tCrowd, (P.xz + uSun.xz * 2.5) / 128.0, 0.0).w - 0.55 * textureLod(tSmoke, (P.xz + uSun.xz * 2.5) / 128.0, 0.0).w);
#ifdef CANYON
  vec3 sand = vec3(0.64, 0.615, 0.60);
#else
  vec3 sand = vec3(0.79, 0.745, 0.725);
#endif
  sand *= 0.93 + 0.14 * (rip.b - 0.4);
  sand = mix(sand, sand * vec3(0.90, 0.885, 0.90), kind.x);        // packed: a little darker, cooler
  sand = mix(sand, sand * 1.05, kind.y * 0.6);
#ifndef CANYON
  float band = 0.5 + 0.5 * sin(P.y * 2.3 + sin(P.x * 0.7) * 0.8 + rip.b * 1.5);
  gRock = mix(vec3(0.17, 0.10, 0.115), vec3(0.36, 0.215, 0.19), band) * (0.7 + 0.5 * rip.b);
#endif
  vec3 alb = mix(sand, gRock, kind.z);
  // sand is not a wall: light gets a little way round it
  float diff = max(mix(max((ndl + 0.16) / 1.16, 0.0), max(ndl, 0.0), kind.z), 0.0);
  vec3 amb = mix(uBounce, uSkyCol, clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * light.y;
  // the bright quarter of the sky round the sun
  amb += uFogSun * 0.16 * light.y * max(dot(N, normalize(vec3(uSun.x, 0.25, uSun.z))), 0.0);
#ifdef CANYON
  // light that came off the lit sand and the red walls before it got here
  amb += uSunCol * gGlow * (0.35 + 0.65 * light.y);
  amb += lamps(P, N) + (dist < 130.0 ? heads(P, N) : vec3(0.0));
#endif
  vec3 c = alb * (uSunCol * diff * sun + amb);
#ifdef CANYON
  if (kind.z < 0.5) { gRough = 1.0 - 0.52 * kind.x * (0.6 + 0.4 * rip.b); gF0 = vec3(0.035); }     // packed snow is half way to ice
  c += shine(N, V, sun, light.y);
#endif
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
  return hazed(c, P, V, dist);
}
`;
// Ice is a mirror, and what is in it is looked for: a ray from the ice through
// the distance to the walls and the arches, until it meets one or the sky.
const ICE = CANYON ? `
${glsl('baseH').replace(canyon.TRACK_GLSL, '')}
${BEAM_GLSL}
uniform vec4 uArch[4], uArchB[4];            // middle and big radius; small radius, yaw, tilt, 1 (cyan) or 4 (amber) when it is a gate with lights
float gGate = 0.0;
float wallD(vec3 P) {
  vec4 a = track(P.z, 0), b = track(P.z, 1); float u = P.x - a.x, s = u < 0.0 ? -1.0 : 1.0, w = a.y, t = max(P.y, 0.0) / ${canyon.DEEP.toFixed(1)}, k = 0.009817477 * P.z + a.w * 0.31, p = s * 1.7 + a.w;
  float o = 3.4 * sin(k * 9.0 + p) + 2.2 * sin(k * 17.0 + p * 2.0 + t * 2.1) + 1.1 * sin(k * 38.0 + p + t * 5.0), c = sin(k * 13.0 + p * 3.0); o += max(c - 0.72, 0.0) * 16.0;
  o -= (4.5 + 5.5 * (1.0 - smoothstep(13.0, 24.0, w))) * smoothstep(0.12, 0.42, t) * (1.0 - smoothstep(0.55, 0.85, t));
  o += 24.0 * b.w * smoothstep(0.44 - 0.12 * min(1.0, b.w - 1.0), 1.0, t) * t + 1.5 * t;
  float d = P.y > ${canyon.DEEP.toFixed(1)} ? 20.0 : max(6.5, w + 1.5 + max(o, -w * 0.45) * smoothstep(-0.05, 0.10, t) + 0.8 + 0.8 * sin(P.y * 1.1)) - abs(u);
  gGate = 0.0; for (int i = 0; i < 4; i++) { if (uArch[i].w <= 0.0) continue; vec2 q = P.xz - uArch[i].xz; if (abs(q.y) > 40.0) continue; float C = cos(uArchB[i].y), S = sin(uArchB[i].y); vec3 r = vec3(q.x * C + q.y * S, P.y - uArch[i].y, -q.x * S + q.y * C); float ct = cos(uArchB[i].z), st = sin(uArchB[i].z); r.yz = vec2(r.y * ct + r.z * st, r.z * ct - r.y * st); vec2 m = vec2(length(r.xy) - uArch[i].w, r.z); float e = length(m) - uArchB[i].x; if (e < d) { d = e; gGate = uArchB[i].w * (m.x < -0.6 * uArchB[i].x ? 1.0 : 0.5); } }
  return d;
}
vec3 stone(vec3 Q) { float T = track(Q.z, 1).z, b = 0.75 + 0.35 * sin(Q.y * 0.9 + 2.0 * sin(Q.y * 0.23)); return mix(mix(vec3(0.42, 0.17, 0.11), vec3(0.37, 0.27, 0.38), clamp(T, 0.0, 1.0)), vec3(0.09, 0.075, 0.12), clamp(T - 1.0, 0.0, 1.0)) * b; }
vec3 mirrored(vec3 P, vec3 R, float sky) {
  float t = 0.4, d = 1.0; vec3 Q = P; bool hit = false; float gate = 0.0;
#if MIRROR > 0
  for (int i = 0; i < MIRROR; i++) { Q = P + R * t; d = wallD(Q); if (d < 0.12 + t * 0.006) { hit = true; gate = gGate; break; } t += max(d * 0.72, 0.25 + t * 0.015); if (t > 320.0 || Q.y > 75.0) break; }
#endif
  vec3 c;
  if (hit) {
    float e = 0.4 + t * 0.01; vec3 n = -normalize(vec3(wallD(Q + vec3(e, 0.0, 0.0)) - d, wallD(Q + vec3(0.0, e, 0.0)) - d, wallD(Q + vec3(0.0, 0.0, e)) - d) + 1e-5); n = -n; 
    c = (gate > 0.0 ? vec3(0.62, 0.56, 0.46) : stone(Q)) * (uSunCol * max(dot(n, uSun), 0.0) * beam(Q + n * 1.2) + mix(uBounce, uSkyCol, n.y * 0.5 + 0.5) * 0.8 + uSunCol * 0.10); if (gate == 1.0) c += vec3(0.25, 1.5, 1.5) * (1.6 + uDusk); else if (gate == 4.0) c += vec3(2.2, 0.9, 0.2) * (1.6 + uDusk); c = hazed(c, Q, -R, t);
  } else { float h = max(R.y, 0.0); c = mix(airAt(R), uSkyCol * 1.3, smoothstep(0.05, 0.75, h)); c += uFogSun * (0.5 * pow(max(dot(R, uSun), 0.0), 40.0) + 14.0 * smoothstep(0.9985, 0.9997, dot(R, uSun))); t = 320.0; }
  // the lamps along the walls hang in it too, and the sleds and their fire
  if (uDusk > 0.02) for (int i = -1; i < 6; i++) { float zc = (floor(P.z / 16.0) + float(R.z < 0.0 ? -i : i)) * 16.0 + 8.0; vec4 k = track(zc, 0); for (int s = -1; s < 2; s += 2) { vec3 l = vec3(k.x + float(s) * k.y * 0.98, 1.6, zc) - P; float al = dot(l, R); if (al < 0.0) continue; float q = length(l - R * al) / (0.16 + al * 0.012); c += (s < 0 ? vec3(0.10, 0.85, 0.80) : vec3(1.0, 0.42, 0.10)) * exp(-q * q) * 5.0 * uDusk; } }
  for (int i = 0; i < SHIPS; i++) { vec3 o = (uShip[i] * vec4(P, 1.0)).xyz, v = (uShip[i] * vec4(R, 0.0)).xyz; float q = -dot(o, v) / max(dot(v, v), 1e-5); if (q > 0.0 && q < t) c = mix(vec3(0.05, 0.045, 0.06), c, smoothstep(0.75, 1.0, length(o + v * q))); }
  for (int i = 0; i < 6; i++) { if (uHeadP[i].w <= 0.0) continue; vec3 l = uHeadP[i].xyz - uHeadD[i].xyz * 3.0 - P; float al = dot(l, R); if (al < 0.0) continue; float q = length(l - R * al) / (0.35 + al * 0.01); c += vec3(1.0, 0.45, 0.12) * exp(-q * q) * uHeadD[i].w * 3.0; }
  return c;
}
float patch2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
float vein(vec2 p) { vec2 i = floor(p), f = p - i; float a = 9.0, b = 9.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(hash(i + g), hash(i + g + 17.3)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else b = min(b, d); } return b - a; }
/** Black ice: deep where the water was, milky where it was not, cracked, and dusted where the wind has been. */
vec4 ice(vec3 P, vec3 V, float dist, float deep, vec2 light, vec4 rip, float snow) {
  float dust = patch2(P.xz * vec2(0.11, 0.05)) * 0.6 + patch2(P.xz * vec2(0.45, 0.16) + 9.0) * 0.3 + 0.12 * rip.b, cover = smoothstep(0.70, 0.98, dust + 0.5 * exp(-deep * 45.0) + snow * 20.0);
  vec2 wp = P.xz + 5.0 * vec2(patch2(P.xz * 0.16), patch2(P.zx * 0.16 + 3.0)) + 0.9 * vec2(patch2(P.xz * 0.9), patch2(P.zx * 0.9)); float px = dist * 0.002, cr = smoothstep(0.035 + px, 0.0, vein(wp * vec2(0.13, 0.08))) * smoothstep(0.25, 0.65, patch2(P.xz * 0.07 + 20.0)) * 0.8 + smoothstep(0.03 + px * 2.0, 0.0, vein(wp * 0.5 + 4.0)) * 0.3 * smoothstep(0.45, 0.8, patch2(P.xz * 0.11 + 50.0)); cr *= 1.0 - smoothstep(60.0, 160.0, dist);
  float still = 0.022 / (1.0 + dist * 0.12); vec3 N = normalize(vec3((rip.r - 0.5) * still + 0.004 * (patch2(P.xz * 0.35) - 0.5), 1.0, (rip.g - 0.5) * still + 0.004 * (patch2(P.zx * 0.35 + 7.0) - 0.5))), R = reflect(-V, N); R.y = abs(R.y) + 0.002;
  float sun = light.x * shipShade(P), f = 1.0 - clamp(dot(N, V), 0.0, 1.0); f = 0.10 + 0.90 * f * f * sqrt(f);
  vec3 body = mix(vec3(0.16, 0.27, 0.32), vec3(0.012, 0.035, 0.055), smoothstep(0.0, 0.35, deep)); body = mix(body, vec3(0.42, 0.52, 0.56), cr * 0.6);
  vec3 c = body * (uSunCol * max(uSun.y, 0.0) * sun + mix(uBounce, uSkyCol, 0.9) * light.y + uSunCol * gGlow + lamps(P, N) + heads(P, N));
  vec3 H = normalize(V + uSun); c += uSunCol * sun * pow(max(dot(N, H), 0.0), 420.0) * 9.0;
  return vec4(hazed(mix(c, mirrored(P, R, light.y), f * (1.0 - 0.6 * cr)), P, V, dist), 1.0 - cover);
}
` : '';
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
  // the dunes' own long shadows (in the canyon the bake has them)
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
${ICE}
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
#ifdef CANYON
  gGlow = textureLod(tGlow, lightUV(P.xz), 0.0).rgb * uGlow;
#endif
  // a groove's floor sees less sky than the open dune
  lit.y *= 1.0 - 0.45 * clamp(-L.r * 2.2, 0.0, 1.0);
  gl_FragColor = vec4(shade(P, N, V, dist, vec2(sun * lit.x, lit.y), vec3(clamp(L.g, 0.0, 1.0), clamp(L.b, 0.0, 1.0), 0.0), rip), 1.0);
#ifdef CANYON
  float deep = iceAt(P.xz); if (deep > 0.004 && L.r < 0.06) { vec4 i = ice(P, V, dist, deep, vec2(sun * lit.x, lit.y), rip, max(L.r, 0.0)); gl_FragColor.rgb = mix(gl_FragColor.rgb, i.rgb, i.a * smoothstep(0.004, 0.03, deep)); }
#endif
  ${OUT}
}`;

// ---------------------------------------------------------- the set pieces
const PIECE_VERT = `
attribute vec4 aInfo, aGlow; varying vec3 vGlow;
uniform float uMix;
varying vec3 vP, vN, vInfo; varying float vTone;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz; vN = normal; vTone = aInfo.w; vGlow = aGlow.rgb;
#ifdef CANYON
  vInfo = aInfo.xyz;
#else
  vInfo = vec3(mix(aInfo.x, aInfo.w, uMix), aInfo.yz);
#endif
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

// ------------------------------------------------------- the canyon's rock
const ROCK_FRAG = `
varying vec3 vN, vInfo, vGlow; varying float vTone;
uniform sampler2D tRock, tBeds;
${SHADE}
void main() {
  vec3 toCam = cameraPosition - vP;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 1e-3), N = normalize(vN);
  // the face, from its two upright sides, at the size of a house and of a door
  vec2 w = abs(N.xz); w = w * w; w /= w.x + w.y + 1e-4;
  vec2 A = vec2(vP.z, vInfo.z), B = vec2(vP.x, vInfo.z);
  vec4 big = texture2D(tRock, A / 21.0) * w.x + texture2D(tRock, B / 21.0 + 0.3) * w.y;
  vec4 fine = texture2D(tRock, A / 4.6 + 0.17) * w.x + texture2D(tRock, B / 4.6) * w.y;
  float near = 1.0 - smoothstep(30.0, 190.0, dist);
  vec2 r = (big.rg - 0.5) * 1.5 + (fine.rg - 0.5) * 1.35 * near;
  vec3 side = normalize(vec3(-N.z, 0.0, N.x) + 1e-4);
  N = normalize(N + (vec3(0.0, 0.0, 1.0) * w.x + vec3(1.0, 0.0, 0.0) * w.y) * -r.x - vec3(0.0, r.y, 0.0));
  // the beds, wavering a little, with dark varnish run down over them
  vec3 bed = texture2D(tBeds, vec2(0.5, (vInfo.z + 7.0 + 0.55 * sin(vP.z * 0.21 + vP.x * 0.17) + 0.2 * sin(vP.z * 0.71 - vP.x * 0.5)) / 92.0)).rgb;
  float run = texture2D(tRock, vec2(A.x, vInfo.z * 0.09) / 13.0).b * w.x + texture2D(tRock, vec2(B.x, vInfo.z * 0.09) / 13.0).b * w.y;
  bed = mix(vec3(dot(bed, vec3(0.3, 0.6, 0.1))), bed, 0.70);
  // the stone changes as you go: sandstone, then pale beds with violet in them, then black glass
  float lum = dot(bed, vec3(0.3, 0.6, 0.1)), pale = clamp(vTone, 0.0, 1.0) * clamp(2.0 - vTone, 0.0, 1.0), dark = clamp(vTone - 1.0, 0.0, 1.0);
  bed = mix(bed, mix(vec3(0.27, 0.20, 0.36), vec3(0.62, 0.56, 0.60), smoothstep(0.08, 0.42, lum)), pale);
  bed = mix(bed, mix(vec3(0.030, 0.030, 0.050), vec3(0.17, 0.15, 0.22), smoothstep(0.10, 0.45, lum)), dark);
  gGlow = max(vGlow, 0.0) * uGlow;
  gRock = bed * (0.50 + 1.0 * big.b) * (0.62 + 0.80 * fine.b);
  gRock = mix(gRock, vec3(0.055, 0.032, 0.045), 0.72 * smoothstep(0.52, 0.72, run) * (1.0 - smoothstep(0.35, 0.6, vN.y)));
  // dry stone is chalk; varnish has a skin on it, and the black beds are glass
  gRough = mix(0.92 - 0.25 * big.a, 0.42, 0.8 * smoothstep(0.52, 0.72, run)); gRough = mix(gRough, 0.20 + 0.25 * fine.b, dark * smoothstep(0.42, 0.10, lum)); gF0 = vec3(mix(0.03, 0.06, dark));
  float ao = vInfo.y * mix(1.0, 0.35 + 0.65 * clamp(big.a * 0.6 + fine.a * 0.6, 0.0, 1.0), 0.9) * 0.85 + 0.10;
  // sand lies on every ledge
  float top = smoothstep(0.42, 0.70, vN.y + (fine.b - 0.45) * 0.5);
  vec3 c = shade(vP, normalize(mix(N, vN, top)), V, dist, vec2(vInfo.x, ao), vec3(0.0, 0.0, 1.0 - top), vec4(0.5, 0.5, 0.5 + 0.3 * fine.b, 0.5));
  gl_FragColor = vec4(c, 1.0);
  ${OUT}
}`;

// --------------------------------------------------------- what they built
const WORKS_VERT = `
attribute vec4 aInfo, aGlow; varying vec3 vGlow; attribute vec3 aCol; attribute vec2 aUv;
uniform float uMix;
varying vec3 vP, vN, vInfo, vCol; varying vec2 vU;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz; vN = normal; vInfo = aInfo.xyz; vGlow = aGlow.rgb; vCol = aCol; vU = aUv;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const WORKS_FRAG = `
varying vec3 vN, vInfo, vCol, vGlow; varying vec2 vU;
uniform sampler2D tRock; uniform float uT;
${SHADE}
// plates: how far into a seam, and a number for the plate
vec3 plate(vec2 u, vec2 size) {
  // no two alike: some cut across, some cut down, some left whole
  vec2 q = u / size, id = floor(q), f = fract(q); float h = hash(id + 3.1);
  vec2 cut = h < 0.30 ? vec2(3.0, 1.0) : h < 0.52 ? vec2(1.0, 2.0) : h < 0.68 ? vec2(2.0, 4.0) : vec2(1.0);
  f *= cut; id += floor(f) * 0.13; f = fract(f);
  vec2 e = min(f, 1.0 - f) * size / cut;
  return vec3(min(e.x, e.y), hash(id + 7.7), f.y);
}
void main() {
  vec3 toCam = cameraPosition - vP;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 1e-3), N = normalize(vN), glow = vec3(0.0);
  gGlow = max(vGlow, 0.0) * uGlow; float px = max(length(fwidth(vU)), 1e-3), k = vInfo.z;
  if (k > 1.5 && k < 2.5) { gl_FragColor = vec4(hazed(vCol * (2.6 + 3.4 * uDusk), vP, V, dist * 0.45), 1.0); ${OUT} return; }
  vec4 rk = texture2D(tRock, vU / 11.0), fine = texture2D(tRock, vU / 2.7);
  vec3 a = plate(vU, k > 2.5 ? vec2(1.9, 1.3) : vec2(6.4, 4.2)), b = plate(vU + 17.0, k > 2.5 ? vec2(0.6, 0.5) : vec2(1.8, 1.2));
  float line = (1.0 - smoothstep(0.018, 0.018 + px * 1.2, a.x)) * clamp(0.09 / px, 0.0, 1.0);
  float small = (1.0 - smoothstep(0.015, 0.015 + px * 1.3, b.x)) * step(0.55, a.y) * clamp(0.05 / px, 0.0, 1.0);
  vec3 alb = max(vCol, 0.0) * mix(vec3(1.0), vec3(0.46, 0.48, 0.56), step(0.86, a.y)) * (0.84 + 0.26 * a.y) * (1.0 - 0.16 * step(0.8, b.y) * clamp(0.1 / px, 0.0, 1.0));
  // paint gone at the edges, and streaks under everything that sheds water
  float chip = smoothstep(0.66, 0.73, rk.b + 0.10 * (fine.b - 0.5) + 0.10 * (1.0 - smoothstep(0.0, 0.5, a.x)));
  float streak = smoothstep(0.52, 0.80, texture2D(tRock, vec2(vU.x / 3.0, vU.y / 37.0)).b) * (1.0 - abs(N.y));
  alb = mix(alb, vec3(0.17, 0.12, 0.11) * (0.6 + 0.8 * fine.b), chip * 0.8);
  alb *= 1.0 - 0.45 * streak;
  alb *= 1.0 - 0.58 * line - 0.3 * small;
  float bare = step(0.86, a.y) * (1.0 - chip); gRough = mix(mix(0.52, 0.34, bare) + 0.18 * (fine.b - 0.5) + 0.2 * streak, 0.92, chip); gF0 = mix(vec3(0.045), vec3(0.42, 0.42, 0.45), bare); alb *= 1.0 - 0.55 * bare;
  if (k > 0.5 && k < 1.5 && abs(N.y) < 0.6) {
    // floors of windows: some lit, some gone, and more of them as it gets dark
    vec2 q = vU / vec2(1.15, 1.9), id = floor(q), f = fract(q); float h = hash(id + 11.0), room = hash(floor(id / vec2(5.0, 1.0)) + 5.0);
    float win = smoothstep(0.12, 0.2, f.x) * smoothstep(0.88, 0.8, f.x) * smoothstep(0.30, 0.38, f.y) * smoothstep(0.82, 0.74, f.y) * step(0.24, room);
    float far = clamp(px * 0.9, 0.0, 1.0); win = mix(win, 0.26, far);
    float lit2 = step(0.62 - 0.30 * uDusk, h); lit2 = mix(lit2, 0.38 + 0.3 * uDusk, far);
    alb = mix(alb, vec3(0.03, 0.035, 0.05), win); gRough = mix(gRough, 0.07, win); gF0 = mix(gF0, vec3(0.07), win);
    glow += win * lit2 * mix(vec3(1.0, 0.56, 0.22), vec3(0.45, 0.95, 1.0), step(0.86, hash(id + 2.0))) * (0.55 + 2.1 * uDusk);
  }
  float ndl = max(dot(N, uSun), 0.0), sun = clamp(vInfo.x, 0.0, 1.0), sky = clamp(vInfo.y, 0.0, 1.0);
  vec3 amb = mix(uBounce, uSkyCol, N.y * 0.5 + 0.5) * sky + uSunCol * gGlow * (0.35 + 0.65 * sky);
  vec3 c = alb * (uSunCol * ndl * sun + amb) + shine(N, V, sun, sky);
  gl_FragColor = vec4(hazed(c + glow, vP, V, dist), 1.0);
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
      tLight: { value: null }, tBeam: { value: null }, tGlow: { value: null }, uGlow: { value: 1.25 }, tSmoke: { value: Ground.none || (Ground.none = blank()) }, tCrowd: { value: Ground.none || (Ground.none = blank()) },
      uShip: { value: Array.from({ length: ships }, () => new THREE.Matrix4()) },
      uShipBox: { value: new THREE.Vector4(0, 0, 40, 0) },
      tCast: { value: null }, uCast: { value: new THREE.Matrix4() }, uCastOn: { value: new THREE.Vector3(0, 1 / 1024, 32) },
      uHeadP: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uHeadD: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
      uTexel: { value: live.dx }, uMix: { value: 0 }, uT: { value: 0 }, uDusk: { value: 0 }, uDeg: { value: CANYON ? canyon.HEIGHT : [] }, uArch: { value: [0, 0, 0, 0].map(() => new THREE.Vector4()) }, uArchB: { value: [0, 0, 0, 0].map(() => new THREE.Vector4()) },
      ...(CANYON ? { tRock: { value: Ground.rock || (Ground.rock = rockTexture()) }, tBeds: { value: Ground.beds || (Ground.beds = bedTexture()) } } : {}),
    };
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    this.u.tLight.value = Ground.light || white;
    this.defines = {
      MIRROR: { low: 0, mid: 22, high: 40 }[tier] ?? 22, SHIPS: ships, GLINT: T.glint, RELIEF: T.relief, SHADOW: T.shadow, SHADOW_GROW: T.shadow > 6 ? '1.48' : '1.8',
      DUNE_STEPS: CANYON ? 0 : tier === 'low' ? 6 : 9, ...(CANYON ? { CANYON: 1 } : {}),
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
    this.pieceMat = new THREE.ShaderMaterial({ uniforms: this.u, defines: this.defines, vertexShader: PIECE_VERT, fragmentShader: CANYON ? ROCK_FRAG : PIECE_FRAG });
    if (CANYON) this.worksMat = new THREE.ShaderMaterial({ uniforms: this.u, defines: this.defines, vertexShader: WORKS_VERT, fragmentShader: WORKS_FRAG });
    this.pieces = [];
    if (CANYON) for (const t of Ground.tiles.values()) this._hang(t); else if (Ground.piece) this._pieces();
  }

  /** The set pieces, once the builder has made them. */
  setPieces(b) {
    const geo = (o, info, extra = {}) => {
      const g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k));
      at('position', o.pos, 3); at('normal', o.nor, 3); at('aInfo', info.slice(), 4);
      for (const n in extra) at(n, extra[n][0], extra[n][1]);
      return g.setIndex(new THREE.BufferAttribute(o.idx, 1));
    };
    for (const g of Ground.piece || []) g.dispose(); Ground.light?.dispose();
    const g = geo(b, b.info); g.computeBoundingSphere(); Ground.piece = [g]; Ground.pos = g.attributes.position;
    const t = new THREE.DataTexture(b.light.slice(), b.W, b.D, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    Ground.light = t; Ground.mix = 0;
    this._pieces();
  }
  /** The next sun, to be mixed in with uMix. What was next becomes now, if it had arrived. */
  setNext(b) {
    const put = (a, n) => { for (let i = 0; i < a.array.length; i += 4) { if (Ground.mix > 0.5) a.array[i] = a.array[i + 3]; a.array[i + 3] = n[i]; } a.needsUpdate = true; };
    const L = Ground.light.image.data; for (let i = 0; i < L.length; i += 4) { if (Ground.mix > 0.5) L[i] = L[i + 2]; L[i + 2] = b.light[i]; } Ground.light.needsUpdate = true;
    put(Ground.piece[0].attributes.aInfo, b.info);
    this.mix(0);
  }
  mix(m) { Ground.mix = this.u.uMix.value = m; }
  _pieces() {
    this.u.tLight.value = Ground.light; this.u.uMix.value = Ground.mix;
    for (const m of this.pieces) this.scene.remove(m);
    this.pieces = [];
    for (let i = 0; i < 2; i++) for (const g of Ground.piece) { const m = new THREE.Mesh(g, this.pieceMat); m.lap = i; this.scene.add(m); this.pieces.push(m); }
  }

  // ------------------------------------------------ the canyon's stretches
  // Three stand at once: the one you are in and one either side. Kept on the
  // class, because another quality is another Ground on the same rock.
  /** Put a finished stretch where it belongs. */
  putTile(b) {
    const old = Ground.tiles.get(b.n); if (old?.b === b) return; if (old) this.dropTile(b.n);
    const put = (o, len, extra) => {
      const at = { position: [o.pos, 3], normal: [o.nor, 3], aInfo: [o.info, 4], aGlow: [o.glow, 4, true], ...extra }; for (const k in at) at[k] = new THREE.BufferAttribute(...at[k]);
      return o.bins.map(([s, c, m, r]) => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(o.idx.subarray(s, s + c), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...m), r); g.works = !!extra; return g; });
    };
    const t = { b, geos: [...put(b, 40), ...put(b.w, 80, { aCol: [b.w.col, 3], aUv: [b.w.uv, 2] })] }; Ground.tiles.set(b.n, t);
    if (!Ground.light) { const T = Ground.light = new THREE.DataTexture(new Uint8Array(b.W * b.D * 3 * 4).fill(255), b.W, b.D * 3, THREE.RGBAFormat); T.minFilter = T.magFilter = THREE.LinearFilter; T.wrapT = THREE.RepeatWrapping; }
    Ground.light.image.data.set(b.light, (((-b.n % 3) + 3) % 3) * b.D * b.W * 4); Ground.light.needsUpdate = true; this.u.tLight.value = Ground.light;
    const bw = BEAM.w / BEAM.cell, bd = BEAM.d / BEAM.cell; if (!Ground.beam) { const T = Ground.beam = new THREE.DataTexture(new Uint8Array(bw * bd * 3), bw, bd * 3, THREE.RedFormat); T.minFilter = T.magFilter = THREE.LinearFilter; T.wrapT = THREE.RepeatWrapping; }
    if (!Ground.glow) { const T = Ground.glow = new THREE.DataTexture(new Uint8Array(GI.w * GI.d * 3 * 4), GI.w, GI.d * 3, THREE.RGBAFormat); T.minFilter = T.magFilter = THREE.LinearFilter; T.wrapT = THREE.RepeatWrapping; }
    Ground.glow.image.data.set(b.floor, (((-b.n % 3) + 3) % 3) * GI.w * GI.d * 4); Ground.glow.needsUpdate = true; this.u.tGlow.value = Ground.glow;
    Ground.beam.image.data.set(b.beam, (((-b.n % 3) + 3) % 3) * bw * bd); Ground.beam.needsUpdate = true; this.u.tBeam.value = Ground.beam; this._hang(t);
  }
  dropTile(n) { const t = Ground.tiles.get(n); if (!t) return; Ground.tiles.delete(n); this.pieces = this.pieces.filter(m => { if (m.tile !== t) return true; this.scene.remove(m); return false; }); for (const g of t.geos) g.dispose(); }
  _hang(t) { for (const g of t.geos) { const m = new THREE.Mesh(g, g.works ? this.worksMat : this.pieceMat); m.tile = t; m.matrixAutoUpdate = false; this.scene.add(m); this.pieces.push(m); } }

  /** @param back true when the camera looks back down the canyon */
  update(eye, back = false) {
    let prev = null;
    for (let l = 0; l < LEVELS; l++) {
      const U = this.rings[l].material.uniforms, s = U.uCell.value * 2;
      U.uC.value.set(Math.round(eye.x / s) * s, Math.round(eye.z / s) * s);
      if (prev) U.uIn.value.copy(prev);
      prev = U.uC.value;
    }
    // each piece only where it can be seen: a little behind you, and as far on as the dust lets you look
    if (CANYON) { for (const m of this.pieces) { const g = m.geometry.boundingSphere, d = (eye.z - g.center.z) * (back ? -1 : 1); m.visible = d > -90 - g.radius * 0.5 && d < 590; } return; }
    // the lab repeats: the set you are at, and the next one along
    const kx = Math.round(eye.x / PERIOD) * PERIOD, kz = Math.round((eye.z + 60) / PERIOD) * PERIOD;
    for (const m of this.pieces) { m.position.set(kx, 0, kz - m.lap * PERIOD); m.updateMatrixWorld(); }
  }

  dispose() {
    for (const m of [...this.rings, ...this.pieces]) this.scene.remove(m);
    for (const m of this.rings) m.material.dispose();
    this.pieceMat.dispose(); this.worksMat?.dispose(); this.full.dispose(); this.ring.dispose();
  }
}

Ground.tiles = new Map();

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
