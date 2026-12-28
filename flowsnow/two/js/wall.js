// The slide, to look at: a horseshoe of boiling snow. Every ball is placed by the
// vertex shader from four random numbers and where the front is, so moving the
// whole thing costs a uniform. A horseshoe, because from the seat a thing directly
// behind you does not exist: its arms run down the sides of the valley ahead of you,
// and further ahead on a phone held upright, which can only see what is far off.
//  They are cut out rather than blended: no sorting,
// the near ones hide the far ones, and a phone only paints what you can see.
import * as THREE from 'three';
import { FOG, HASH, SKY, SHOULDER } from '../../js/snowmat.js?v=5';
import { LAMPLIGHT } from './look.js?v=1';
import { W, D, X0, Z0 } from './mountain.js?v=1';

export class Wall {
  constructor(scene, u, hmap, low = false) {
    const N = low ? 900 : 2200, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), a = new Float32Array(N * 4);
    g.index = q.index; g.setAttribute('position', q.attributes.position);
    let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const v = rnd() * 2 - 1; a.set([Math.sign(v) * Math.abs(v) ** 1.15, rnd() ** 1.5, rnd() ** 0.7, rnd()], i * 4); }   // across, back, up, itself
    g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4));
    this.u = { ...u, uH: { value: hmap }, uFront: { value: 0 }, uGrow: { value: 0 }, uArm: { value: 52 }, uInner: { value: 13 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, alphaToCoverage: !low,
      vertexShader: /* glsl */`
        attribute vec4 a; uniform sampler2D uH; uniform float uFront, uGrow, uArm, uInner, uTime; uniform vec3 uRider;
        varying vec2 vQ; varying vec3 vW, vWarm; varying float vR, vK, vD, vUp;
        ${LAMPLIGHT}
        float ground(vec2 p) { p = clamp(p, vec2(0.0), vec2(${W - 2}.0, ${D - 2}.0)); ivec2 i = ivec2(p); vec2 f = fract(p);
          return mix(mix(texelFetch(uH, i, 0).r, texelFetch(uH, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(uH, i + ivec2(0, 1), 0).r, texelFetch(uH, i + ivec2(1, 1), 0).r, f.x), f.y); }
        void main() {
          float off = a.x * 92.0, arm = smoothstep(uInner, uInner + 19.0, abs(off));
          float top = (2.6 + a.y * 21.0) * (0.75 + 0.25 * sin(off * 0.13 + 1.0 + uTime * 0.7) + 0.18 * sin(off * 0.34 - uTime * 1.3)) * (1.0 - 0.35 * arm) * uGrow;
          float roll = uTime * (1.6 + a.w * 1.8) + a.w * 40.0, rad = (0.9 + a.y * 5.0) * (0.45 + 1.1 * fract(a.w * 7.3) * fract(a.w * 13.7)) * mix(0.35, 1.0, uGrow);
          float up = a.z * top;
          // it leans on itself: the top is behind the foot, and the foot runs ragged
          float d = uFront + arm * uArm - a.y * 46.0 - up * 0.35 - rad * 0.8 + sin(off * 0.21 + uTime) * 2.0 + sin(off * 0.5) * 1.2 + cos(roll) * rad * 0.5;
          vec3 c = vec3(off, 0.0, -d); float floorY = ground(vec2(off - (${X0}.0), d + ${Z0}.0)); c.y = floorY + up + sin(roll) * rad * 0.35;
          vQ = position.xy; vR = a.w; vK = a.z;
          vec4 v = viewMatrix * vec4(c, 1.0); v.xy += position.xy * rad; vD = -v.z;
          vW = c + vec3(0.0, position.y * rad, 0.0); vUp = vW.y - floorY; vWarm = lampLight(vW, normalize(uRider + vec3(0.0, 1.0, 0.0) - c));
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uSun, uSunCol, uLit, uShade, uZenith, uHorizon, uFog, uCam; uniform float uFogDensity, uTime, uDay, uMoon;
        varying vec2 vQ; varying vec3 vW, vWarm; varying float vR, vK, vD;
        ${FOG} ${HASH} ${SKY} ${SHOULDER}
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + 1.0), f.x), f.y); }
        void main() {
          vec2 q = vQ + vR * 40.0; float w = n2(q * 1.5 + uTime * 0.3) * 0.62 + n2(q * 3.6 - uTime * 0.45) * 0.28 + n2(q * 8.0 + uTime * 0.6) * 0.10, r = length(vQ);
          float al = smoothstep(1.0, 0.62, r + (w - 0.5) * 1.15) * smoothstep(1.0, 0.86, r) * smoothstep(0.6, 2.6, vD);
          if (al < 0.35) discard;
          vec3 n = normalize(vec3(vQ * 0.75 + (vec2(n2(q * 2.2 + 0.4), n2(q * 2.2 + vec2(7.0, 0.4))) - 0.5) * 1.1, sqrt(max(0.05, 1.0 - r * r * 0.7))));
          float l = clamp(dot(n, normalize(vec3(-0.35, 0.8, 0.35))) * 0.85 + 0.12, 0.0, 1.0) * (0.35 + 0.65 * smoothstep(0.0, 0.9, vK + (w - 0.5) * 0.7));
          vec3 col = mix(uShade * 0.8, uLit * mix(uMoon, 1.0, uDay) + uSunCol * 0.1 * uDay, l) + vWarm * 0.8;
          col = mix(shoulder(col), skyAt(normalize(vW - uCam)), fogAt(vW));
          gl_FragColor = vec4(col, al);
        }` }));
    // and the powder that hangs round it: a few big soft ones, blended, so faint that their order does not show
    const M = low ? 150 : 340, h = new THREE.InstancedBufferGeometry(), b = new Float32Array(M * 4); h.index = q.index; h.setAttribute('position', q.attributes.position);
    for (let i = 0; i < M; i++) { const v = rnd() * 2 - 1; b.set([Math.sign(v) * Math.abs(v) ** 1.1, rnd() ** 1.6 * 0.6, rnd() * 1.15, rnd()], i * 4); } h.setAttribute('a', new THREE.InstancedBufferAttribute(b, 4));
    const m = this.mesh.material;
    this.haze = new THREE.Mesh(h, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: m.vertexShader.replace('* mix(0.35, 1.0, uGrow);', '* mix(0.35, 1.0, uGrow) * 1.7 + 3.6;'),
      fragmentShader: /* glsl */`uniform vec3 uLit, uShade, uFog; uniform float uDay, uMoon, uTime; varying vec2 vQ; varying vec3 vW, vWarm; varying float vR, vK, vD, vUp; ${HASH}
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + 1.0), f.x), f.y); }
        void main() { float r = length(vQ), w = n2(vQ * 1.6 + vR * 40.0 + uTime * 0.2) * 0.6 + n2(vQ * 3.7 + vR * 90.0 - uTime * 0.3) * 0.4;
          float al = smoothstep(1.0, 0.1, r + (w - 0.5) * 0.7) * smoothstep(1.0, 0.7, r) * 0.44 * smoothstep(3.0, 14.0, vD) * smoothstep(-0.5, 5.0, vUp);
          gl_FragColor = vec4(mix(uShade, uLit * mix(uMoon, 1.0, uDay), 0.5 + 0.35 * min(vK, 1.0) + (w - 0.5) * 0.5) + vWarm * 0.5, al); }` }));
    for (const [o, n] of [[this.mesh, 0], [this.haze, 2]]) { o.frustumCulled = false; o.renderOrder = n; o.visible = false; scene.add(o); }
  }
  update(slide, aspect = 1.6, off = 0) {
    const tall = aspect < 0.8; this.u.uArm.value = tall ? 88 : 62;
    // and they keep off you, wherever you have gone to
    const want = Math.max(tall ? 8 : 11, Math.abs(off) + 5); this.u.uInner.value += (want - this.u.uInner.value) * 0.05;
    this.mesh.visible = this.haze.visible = slide.on && slide.ended < 7; if (!this.mesh.visible) return;
    this.u.uFront.value = slide.d; this.u.uGrow.value = Math.min(1, slide.t / 1.3) * (1 - Math.min(1, slide.ended / 6)) ** 1.5;
  }
}
