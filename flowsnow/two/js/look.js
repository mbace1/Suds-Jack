// One evening, by how far down you are. The sun does not move - it goes: red and
// low at the top, setting as you leave the jump, a moon for the chase, and then not
// even that: in the wood the only light is the one you carry.
import * as THREE from 'three';
import { LIP, SLIDE, SLIDE_TO, DARK, RUN } from './mountain.js?v=1';
import { makeUniforms, FOG, HASH, SKY, SHOULDER } from '../../js/snowmat.js?v=5';

const hex = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
export const SUN = (() => { const e = 0.235, a = 0.62, c = Math.cos(e); return [Math.sin(a) * c, Math.sin(e), -Math.cos(a) * c]; })();
const KEYS = [
  { p: 0, moon: 1, zenith: 0x35508f, horizon: 0xffb27a, sun: 0xffcf9a, lit: 0xffe3c9, shade: 0x7583c4, day: 1.0, fog: 0.0050 },
  { p: 207, moon: 1, zenith: 0x33447f, horizon: 0xff8f63, sun: 0xffb27c, lit: 0xffcfae, shade: 0x6670b6, day: 1.0, fog: 0.0050 },
  { p: LIP - 24, moon: 1, zenith: 0x232c63, horizon: 0xd9607a, sun: 0xff8a6a, lit: 0xdca6b4, shade: 0x474f96, day: 0.62, fog: 0.0054 },
  { p: SLIDE - 14, moon: 1, zenith: 0x111a46, horizon: 0x5a4a88, sun: 0x9a5a86, lit: 0x7480bc, shade: 0x333f80, day: 0.08, fog: 0.0060 },
  { p: SLIDE + 70, moon: 1, zenith: 0x0d1638, horizon: 0x39437c, sun: 0x3a3f78, lit: 0x7d8dcb, shade: 0x2f3b7a, day: 0.0, fog: 0.0060 },
  { p: SLIDE_TO, moon: 1, zenith: 0x0a1130, horizon: 0x2b3468, sun: 0x3a3f78, lit: 0x6878b8, shade: 0x2b3775, day: 0.0, fog: 0.0062 },
  { p: DARK + 25, moon: 0.10, zenith: 0x03050f, horizon: 0x0a0f24, sun: 0x101428, lit: 0x39457a, shade: 0x0b1028, day: 0.0, fog: 0.0085 },
  { p: RUN - 40, moon: 0.10, zenith: 0x03050f, horizon: 0x0a0f24, sun: 0x101428, lit: 0x39457a, shade: 0x0b1028, day: 0.0, fog: 0.0085 },
  { p: RUN + 6, moon: 0.45, zenith: 0x060a20, horizon: 0x161d42, sun: 0x101428, lit: 0x56659f, shade: 0x1a2350, day: 0.0, fog: 0.0062 },
];
export function eveningAt(p) {
  p = Math.max(0, Math.min(KEYS.at(-1).p, p)); let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = (p - a.p) / (b.p - a.p), k = t * t * (3 - 2 * t), o = {};
  for (const f of ['zenith', 'horizon', 'sun', 'lit', 'shade']) { const A = hex(a[f]), B = hex(b[f]); o[f] = A.map((v, n) => v + (B[n] - v) * k); }
  o.day = a.day + (b.day - a.day) * k; o.fog = a.fog + (b.fog - a.fog) * k; o.moon = a.moon + (b.moon - a.moon) * k; return o;
}

export const LAMPS = 8;
export function uniforms() {
  const u = makeUniforms();
  u.uSun.value.set(...SUN);
  u.uDay = { value: 1 }; u.uMoon = { value: 1 }; u.uQuake = { value: new THREE.Vector2() };      // how far down the shaking is, how hard
  u.uLamp = { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -999, 0, 0)) };   // where, how strong
  u.uBodyA = { value: new THREE.Vector3() }; u.uBodyB = { value: new THREE.Vector3() };         // the rider, feet and head
  u.uNose = { value: new THREE.Vector3() }; u.uTail = { value: new THREE.Vector3() };
  return u;
}
export function setEvening(u, p, scene, renderer) {
  const h = eveningAt(p);
  u.uSunCol.value.setRGB(...h.sun.map(v => v * (0.25 + 0.75 * h.day))); u.uLit.value.setRGB(...h.lit); u.uShade.value.setRGB(...h.shade);
  u.uZenith.value.setRGB(...h.zenith); u.uHorizon.value.setRGB(...h.horizon); u.uFog.value.setRGB(...h.horizon);
  u.uFogDensity.value = h.fog; u.uDay.value = h.day; u.uMoon.value = h.moon;
  renderer.setClearColor(u.uFog.value);
}

// ...and a moon, high on the other side, so that night still has a shape
export const LAMPLIGHT = /* glsl */`
  uniform float uMoon;
  float moonOn(vec3 n) { return uMoon * smoothstep(0.30, 0.98, dot(n, vec3(-0.62, 0.70, 0.36))); }
  uniform vec4 uLamp[${LAMPS}];
  uniform float uDay;
  // paper lanterns: a short warm reach, and wrapped, because snow passes it on
  vec3 lampLight(vec3 p, vec3 n) {
    float sum = 0.0;
    for (int i = 0; i < ${LAMPS}; i++) {
      vec3 l = uLamp[i].xyz - p; float d2 = dot(l, l);
      sum += uLamp[i].w * clamp(dot(n, l) / sqrt(d2 + 0.01) * 0.75 + 0.25, 0.0, 1.0) / (1.0 + d2 * 0.42);
    }
    sum = sum / (1.0 + sum * 0.22);                             // many together are wider, not white
    return vec3(1.0, 0.50, 0.17) * sum * mix(0.95, 0.42, uDay);
  }`;

export function domeMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */`varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun, uSunCol, uZenith, uHorizon, uFog, uShade; uniform float uDay, uTime;
      varying vec3 vD; ${HASH} ${SKY}
      void main() {
        vec3 d = normalize(vD); vec3 col = skyAt(d);
        float s = max(dot(d, uSun), 0.0);
        col += uSunCol * (smoothstep(0.99935, 0.9996, s) * 0.9 + pow(s, 260.0) * 0.5) * uDay * smoothstep(-0.02, 0.05, d.y);
        // stars, once there is a night to hold them
        vec2 q = vec2(atan(d.x, -d.z) * 46.0, d.y * 70.0); vec2 c = floor(q);
        float r = hash21(c), at = length(fract(q) - 0.5 - 0.3 * (vec2(r, hash21(c + 9.0)) - 0.5));
        col += vec3(0.8, 0.86, 1.0) * step(0.90, r) * smoothstep(0.11, 0.0, at) * (0.55 + 0.45 * sin(uTime * (1.0 + r * 3.0) + r * 50.0)) * (1.0 - uDay) * smoothstep(0.12, 0.4, d.y);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// Everything that stands up: painted per vertex, lit by the same evening as the
// snow, and dissolving into the same sky. `aGlow` is 0..1 of its own light.
export function solidMaterial(u, { instanced = false, side = THREE.FrontSide, rim = 0.5 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, uClock: u.uTime, uRim: { value: rim } }, side,
    vertexShader: /* glsl */`
      attribute vec3 aPaint; uniform vec2 uQuake; uniform float uClock;
      ${instanced ? 'attribute vec2 aInst;' : ''}
      varying vec3 vN, vW, vC; varying float vGlow, vFlip;
      void main() {
        mat4 m = modelMatrix ${instanced ? '* instanceMatrix' : ''};
        vec4 w = m * vec4(position, 1.0);
        ${instanced ? 'float q = uQuake.y * position.y * smoothstep(110.0, 25.0, abs(-w.z - uQuake.x)); w.x += sin(uClock * 31.0 + aInst.x * 60.0) * q; w.z += cos(uClock * 27.0 + aInst.x * 90.0) * q;' : ''} vW = w.xyz; vN = normalize(mat3(m) * normal);
        vC = aPaint ${instanced ? '* (0.82 + 0.36 * aInst.x)' : ''}; vGlow = ${instanced ? 'aInst.y' : '0.0'};
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun, uSunCol, uLit, uShade, uZenith, uHorizon, uFog, uCam; uniform float uFogDensity, uTime, uRim;
      varying vec3 vN, vW, vC; varying float vGlow;
      ${FOG} ${HASH} ${SKY} ${SHOULDER} ${LAMPLIGHT}
      void main() {
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(uCam - vW);
        float sun = smoothstep(-0.15, 0.75, dot(n, uSun)) * uDay;
        vec3 sky = mix(uShade, mix(uZenith, uHorizon, 0.5), 0.35) * (0.62 + 0.38 * n.y);
        vec3 col = vC * (sky * 1.05 + vec3(0.34, 0.42, 0.72) * moonOn(n) * (1.0 - uDay) + uSunCol * sun * 1.05 + lampLight(vW, n) * 1.5);
        // the low sun is in front of you, so everything you look at has a lit edge
        float edge = pow(1.0 - max(dot(n, V), 0.0), 3.0);
        col += uSunCol * edge * uRim * uDay * max(0.0, dot(-V, uSun) * 0.6 + 0.4);
        col = mix(col, vec3(1.0, 0.72, 0.34), vGlow);
        float f = fogAt(vW); col = mix(shoulder(col), skyAt(normalize(vW - uCam)), f * (1.0 - vGlow * 0.55));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
// merge [geometry, 0xcolour] pairs into one painted geometry
export function paint(parts) {
  const pos = [], nor = [], col = [];
  for (const [g0, h] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, c = hex(h);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aPaint', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
