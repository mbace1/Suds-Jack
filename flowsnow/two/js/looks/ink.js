// PAPER AND INK. A print with five inks: every colour is flat, every edge is cut, and
// the shape of the hill is drawn with lines instead of shaded.
import * as THREE from 'three';
import { HEAD, DIG } from '../snowfield.js?v=1';
import { FOG, HASH } from '../../../js/snowmat.js?v=5';
import { Post } from './post.js?v=1';

const c = h => `vec3(${[(h >> 16) & 255, (h >> 8) & 255, h & 255].map(v => (v / 255).toFixed(4))})`;
// by day, and by night: the same print pulled again in other inks
const INKS = /* glsl */`
  #define PAPER mix(${c(0xa9b6dc)}, ${c(0xf5ead0)}, uDay)
  #define WASH mix(${c(0x5f70b4)}, ${c(0xc3d0d6)}, uDay)
  #define BLUE mix(${c(0x232f6e)}, ${c(0x35508c)}, uDay)
  #define INK mix(${c(0x090c22)}, ${c(0x141a3a)}, uDay)
  #define SKYC mix(${c(0x10163e)}, ${c(0xebcf95)}, uDay)
  #define RED ${c(0xd9371f)}
  #define GOLD ${c(0xffbb33)}
  float cut(float t, float v) { float w = fwidth(v) * 0.7 + 1e-5; return smoothstep(t - w, t + w, v); }
  // distance is sheets of paper laid behind one another, not a fade
  float sheets(vec3 w) { float d = length(uCam - w); return cut(75.0, d) * 0.22 + cut(130.0, d) * 0.22 + cut(190.0, d) * 0.22 + cut(250.0, d) * 0.2; }
`;
const ground = HEAD + DIG + INKS + /* glsl */`
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    vec3 n = normalize(vN); float dist = length(uCam - vW), rough = vn(vW.xz * 1.7) - 0.5, slow = vn(vW.xz * 0.21) - 0.5;
    float ndl = dot(n, uSun) + slow * 0.05;
    vec3 col = mix(WASH, PAPER, cut(0.36, ndl));
    // the lines the block was cut with: level round the hill, so they gather where it steepens
    float h = vW.y * 1.25 + slow * 0.5, fw = fwidth(h), l = abs(fract(h) - 0.5) / max(fw, 1e-4);
    float line = (1.0 - smoothstep(0.55, 1.35, l)) * smoothstep(0.34, 0.12, fw) * step(0.36, vn(vec2(vW.x * 0.32, floor(h) * 3.1)));
    col = mix(col, BLUE, line * 0.62);
    // what the sun cannot see is one solid colour with a cut edge
    float sh = shadowMap(vW); if (dist < 40.0) sh *= 1.0 - max(stands(vW, uBodyA, uBodyB, 0.27), stands(vW, uTail, uNose, 0.13));
    float dark = max(1.0 - cut(0.52 + rough * 0.22, sh), 1.0 - cut(0.10, ndl));
    col = mix(col, BLUE, dark * mix(0.55, 1.0, uDay));
    vec2 g; float dig = digAt(vW, vNear, g);
    col = mix(col, BLUE, cut(0.055, -dig)); col = mix(col, INK, cut(0.62, length(g)) * 0.9); col = mix(col, PAPER, cut(0.05, dig) * (1.0 - cut(0.62, length(g))));
    float lamp = lampLight(vW, n).r * mix(1.0, 0.55, uDay); col = mix(col, mix(col, GOLD, 0.55), cut(0.24, lamp)); col = mix(col, GOLD, cut(0.62, lamp));
    gl_FragColor = vec4(mix(col, SKYC, sheets(vW)), 1.0);
  }`;
const solid = /* glsl */`
  uniform vec3 uSun, uCam; uniform float uDay, uTime, uRim, uFogDensity; varying vec3 vN, vW, vC; varying float vGlow;
  ${INKS}
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); float l = cut(0.20, dot(n, uSun)), lum = dot(vC, vec3(0.33));
    vec3 col = lum > 0.52 ? mix(WASH, PAPER, l) : vC.r > vC.g * 1.75 ? mix(RED * 0.62, RED, l) : mix(INK, mix(INK, BLUE, 0.35), l);
    col = mix(col, GOLD, step(0.5, vGlow));
    gl_FragColor = vec4(mix(col, SKYC, sheets(vW) * (1.0 - step(0.5, vGlow))), 1.0);
  }`;
const sky = /* glsl */`
  uniform vec3 uSun, uCam; uniform float uDay, uTime; varying vec3 vD; ${HASH} ${INKS}
  float n1(float x) { float i = floor(x), f = fract(x); return mix(hash21(vec2(i, 3.7)), hash21(vec2(i + 1.0, 3.7)), f); }
  float peaks(float a, float s) { return n1(a * 5.0 + s) * 0.62 + n1(a * 13.0 + s * 1.7) * 0.27 + n1(a * 37.0 + s) * 0.11; }
  void main() {
    vec3 d = normalize(vD); float az = atan(d.x, -d.z), sa = atan(uSun.x, -uSun.z) - 0.14; vec3 col = SKYC;
    col = mix(col, mix(SKYC, PAPER, 0.5), cut(-0.30, -d.y)); col = mix(col, mix(SKYC, BLUE, 0.30), cut(0.62, d.y));
    // one enormous sun, with strips of cloud pasted over it
    vec3 at = normalize(vec3(sin(sa), 0.150, -cos(sa))); float r = acos(clamp(dot(d, at), -1.0, 1.0));
    col = mix(col, mix(PAPER, RED, uDay), 1.0 - cut(mix(0.115, 0.20, uDay), r));
    for (int k = 0; k < 4; k++) { float f = float(k), y = 0.085 + f * 0.064, mid = sa + sin(f * 2.4) * 0.22, w = 0.012 * (1.0 - pow(abs(az - mid) / (0.20 + 0.05 * f), 2.0)); col = mix(col, mix(SKYC, PAPER, 0.85), cut(0.0, w - abs(d.y - y))); }
    col = mix(col, mix(SKYC, BLUE, 0.28), cut(0.0, 0.045 + 0.15 * peaks(az, 11.0) - d.y));
    col = mix(col, mix(SKYC, BLUE, 0.55), cut(0.0, 0.01 + 0.13 * peaks(az, 5.0) - d.y));
    col = mix(col, mix(SKYC, BLUE, 0.14), cut(0.0, 0.012 - d.y));
    gl_FragColor = vec4(col, 1.0);
  }`;
const lamp = /* glsl */`
  uniform vec3 uCam; uniform float uDay, uTime; varying float vFog, vPh; ${INKS}
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0; q.y = -q.y; float d = length(q);
    float body = 1.0 - cut(0.0, max(abs(q.x) - 0.17 + q.y * q.y * 0.6, abs(q.y) - 0.27)), in_ = 1.0 - cut(0.0, max(abs(q.x) - 0.125 + q.y * q.y * 0.6, abs(q.y) - 0.19));
    float ring = 1.0 - cut(0.022, abs(d - 0.50 - 0.02 * sin(vPh * 9.0))), rays = step(0.5, fract(atan(q.y, q.x) * 1.91 + vPh));
    vec3 col = mix(INK, GOLD, in_); float a = max(body, ring * rays); if (a < 0.35) discard;
    gl_FragColor = vec4(body > 0.5 ? col : GOLD, 1.0);
  }`;
const foam = colour => /* glsl */`
  uniform vec3 uCam; uniform float uDay, uTime; varying float vA, vKind, vFog, vSeed, vBack; varying vec2 vUv; ${INKS}
  void main() { if (length(vUv) > 0.5 || vA < 0.12 || vKind > 1.5) discard; gl_FragColor = vec4(${colour}, 1.0); }`;

export function dress({ scene, camera, renderer, u, ground: G, dome, glow, plume, wind }) {
  for (const { m } of G.levels) m.material.fragmentShader = ground;
  dome.material.fragmentShader = sky; glow.material.fragmentShader = lamp; glow.material.transparent = false; wind.mesh.scale.setScalar(0);
  scene.traverse(o => { if (o.material?.uniforms?.uRim) o.material.fragmentShader = solid; });
  // the spray is drawn twice: all of it a little too big in ink, then all of it in paper
  const vs = plume.material.vertexShader, blob = grow => vs.replace('float r = size * grow * 0.47;', `float iSeed = fract(float(gl_InstanceID) * 0.618); float r = (kind > 1.5 ? 0.0 : (kind > 0.5 ? size * 0.34 : 0.03 + size * (0.6 + 1.5 * iSeed * iSeed)) * max(0.0, 1.0 - t * 2.4)) ${grow};`)
    .replace('float stretch = 1.0 + min(sp * 0.42 * k, 3.0);', 'float stretch = 1.0 + min(sp * 0.05 * k, 0.5);').replace('float hi = kind > 1.5 ? 0.030 : kind > 0.5 ? 0.125 : 0.036;', `float hi = ${grow ? '0.058' : '0.050'};`);
  const back = plume.material.clone(); back.uniforms = plume.material.uniforms;
  plume.material.vertexShader = blob(''); back.vertexShader = blob('+ (kind < 1.5 && t < 0.38 ? 0.020 : 0.0)');
  plume.material.fragmentShader = foam('PAPER'); back.fragmentShader = foam('mix(BLUE, INK, 0.4)');
  plume.material.transparent = back.transparent = false;
  const under = new THREE.Mesh(plume.geometry, back); under.frustumCulled = false; under.renderOrder = 3.5; scene.add(under);
  const post = new Post(renderer, scene, camera, { uDay: u.uDay, uCam: u.uCam }, /* glsl */`
    uniform float uDay; uniform vec3 uCam; ${INKS}
    void main() {
      float z = far(vUv), e = 0.0; vec3 col = texture2D(tScene, vUv).rgb;
      if (z < 90.0) { vec2 o = uPx * max(1.0, 1.5 / (720.0 * uPx.y));
        float a = far(vUv + vec2(o.x, 0.0)) + far(vUv - vec2(o.x, 0.0)) - 2.0 * z, b = far(vUv + vec2(0.0, o.y)) + far(vUv - vec2(0.0, o.y)) - 2.0 * z;
        e = smoothstep(0.022, 0.05, max(a, b) / z); }
      col = mix(col, INK, e * smoothstep(90.0, 55.0, z));
      // hand-pressed: the solid inks are not quite solid, and the paper has a tooth
      vec2 p = vUv * vec2(uAspect, 1.0); float dark = 1.0 - dot(col, vec3(0.33));
      col += dark * 0.085 * (vnoise(p * vec2(26.0, 210.0)) * 0.6 + vnoise(p * 9.0) * 0.7 - 0.6);
      col *= 0.965 + 0.05 * vnoise(p * 420.0) + 0.02 * vnoise(p * vec2(900.0, 60.0));
      gl_FragColor = vec4(col, 1.0);
    }`);
  return { draw: () => post.draw(), update() {} };
}
