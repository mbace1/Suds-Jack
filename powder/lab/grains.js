// Grains — the sand while it is in the air. WebGL2 only: no compute shaders.
//
// The rule of the whole world: THE GROUND IS GRAINS AT REST. A sled cutting a
// groove lifts part of the cut out of the surface (live.js leaves that share
// out of the berm). It flies from here as real particles, each carrying its
// own few hundred cubic centimetres, and where one comes down its volume is
// added back to the surface. What is drawn is what was dug.
//
// In the air they are not alone. Two small top-down grids, a metre a cell,
// follow the pack:
//   CROWD  every grain adds its momentum; every grain is pulled toward what
//          its cell is doing. A thick sheet flies as a sheet, a thin one
//          scatters, and the inside of a cloud feels less wind.
//   AIR    a fluid. Every sled drags the air it passes through; the pressure is
//          solved so none of it is made or lost, so it has to go round things
//          and roll up behind them. It carries the grains, and a cloud of the
//          finest powder (air.js lights it). Drive through a rival's wake and
//          you see it curl round you.
//
// State is two float textures updated by one pass; a frame is that pass, the
// two grids, and three draws of the same points (crowd, landing, picture).
import * as THREE from 'three';
import { glsl, canyon, COURSE } from './field.js?v=5';
import { LIVE_GLSL, SPAN } from './live.js?v=6';
import { AIR, LIGHT_UV } from './ground.js?v=8';

const E = 24, G = 128;                       // emitters a frame, grid cells a side (1 m)
const FULL = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HASH = `
vec4 hash4(float n) { vec4 p = fract(vec4(n) * vec4(0.1031, 0.1030, 0.0973, 0.1099)); p += dot(p, p.wzxy + 33.33); return fract((p.xxyz + p.yzzw) * p.zywx); }`;

export class Grains {
  /** @param side the state texture: side*side grains */
  constructor(renderer, scene, live, ground, side, sleds = 6) {
    this.r = renderer; this.live = live; this.scene = scene; this.ground = ground;
    this.N = side * side; this.side = side; this.head = 0; this.em = []; this.frame = 0;
    // each carries this much sand, m3: fewer grains, bigger ones, the same dune
    this.vol = 0.00060 * Math.min(4, 65536 / this.N);
    const full = renderer.extensions.has('EXT_color_buffer_float');
    const st = () => new THREE.WebGLRenderTarget(side, side, { count: 2, type: full ? THREE.FloatType : THREE.HalfFloatType, format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.st = [st(), st()]; this.cur = 0; this.exact = full;
    const gr = () => new THREE.WebGLRenderTarget(G, G, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false });
    this.crowd = gr(); this.air = [gr(), gr()]; this.ai = 0;
    this.cam = new THREE.Camera();
    const tri = this.tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const V4 = n => Array.from({ length: n }, () => new THREE.Vector4());
    const S = this.shared = { tP: { value: null }, tV: { value: null }, tCrowd: { value: this.crowd.texture }, tAir: { value: null }, ...live.u };
    const pass = m => { const s = new THREE.Scene(), q = new THREE.Mesh(tri, m); q.frustumCulled = false; s.add(q); return s; };
    const quad = { vertexShader: FULL, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending };

    // ------------------------------------------------------------- the step
    this.move = new THREE.ShaderMaterial({ ...quad, glslVersion: THREE.GLSL3,
      uniforms: { ...S, uDt: { value: 0 }, uT: { value: 0 }, uShift: { value: new THREE.Vector2() }, uE: { value: 0 }, eA: { value: V4(E) }, eB: { value: V4(E) }, eC: { value: V4(E) }, eD: { value: V4(E) } },
      fragmentShader: `
layout(location = 0) out vec4 oP;            // xz from the patch's middle, y world; w volume: + flying, - landing now, 0 none
layout(location = 1) out vec4 oV;            // velocity, age
uniform highp sampler2D tP, tV, tCrowd, tAir;
uniform float uDt, uT; uniform vec2 uShift; uniform int uE;
uniform vec4 eA[${E}], eB[${E}], eC[${E}], eD[${E}];
${glsl('baseH')}
${LIVE_GLSL}
${HASH}
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  float id = float(q.y * ${side} + q.x);
  for (int i = 0; i < uE; i++) {
    float k = id - eA[i].w; if (k < 0.0) k += ${this.N}.0;
    if (k >= eB[i].w) continue;
    vec4 h = hash4(id * 1.37 + uT * 61.7), j = hash4(id * 0.71 + uT * 23.1 + 7.0);
    vec3 p = mix(eA[i].xyz, eB[i].xyz, h.x);
    p.xz += (j.xy - 0.5) * eD[i].z - uWin;
    p.y += h.y * 0.12;
    // most leave low and with the crowd; a few are flung
    vec3 v = eC[i].xyz * (0.55 + 0.6 * h.z) + (vec3(j.z, h.w, j.w) - 0.5) * eC[i].w;
    v.y += eD[i].y * h.w * h.w;
    oP = vec4(p, eD[i].x); oV = vec4(v, 0.0); return;
  }
  vec4 P = texelFetch(tP, q, 0), V = texelFetch(tV, q, 0);
  if (P.w <= 0.0) { oP = vec4(0.0, -99.0, 0.0, 0.0); oV = vec4(0.0); return; }
  P.xz -= uShift;
  vec2 w = P.xz + uWin, uv = w / ${SPAN.toFixed(1)};
  vec4 c = textureLod(tCrowd, uv, 0.0), a = textureLod(tAir, uv, 0.0);
  float n = c.w;                             // how much company, 1 = a thick sheet
  float low = exp(-max(P.y - baseH(w.x, w.y), 0.0) * 0.35);
  // the wind reaches a grain on its own, and hardly the middle of a cloud
  // most of it is fine: it falls slowly and goes where the air goes
  float fine = step(0.17, hash4(float(q.x) * 1.7 + float(q.y) * 311.0).w);
  vec3 wind = vec3(a.x, a.z * 3.0, a.y) * low;
  V.xyz += (wind - V.xyz) * (1.0 - exp(-uDt * (1.1 + 1.5 * fine) / (1.0 + 2.5 * n)));
  if (n > 0.02) V.xyz += (c.xyz / n - V.xyz) * (1.0 - exp(-uDt * 5.0 * min(n, 1.5)));
  V.y -= mix(9.8, 4.2, fine) * uDt;
  P.xyz += V.xyz * uDt; V.w += uDt;
  w = P.xz + uWin;
  float g = baseH(w.x, w.y) + liveAt(w).r;
  if (P.y < g || V.w > 6.0) {
    vec4 h = hash4(id + uT * 97.0);
    float s = length(V.xz);
    // saltation: a fast shallow grain skips, and loses most of itself doing it
    if (V.w < 6.0 && s > 5.0 && h.x < 0.55) { P.y = g + 0.01; V.xz *= 0.45 + 0.2 * h.y; V.y = abs(V.y) * 0.25 + s * 0.10 * h.z; }
    else { P.y = g; P.w = -P.w; }
  }
  vec2 rim = abs(P.xz);
  if (max(rim.x, rim.y) > 60.0 || !(abs(P.y) < 500.0)) P = vec4(0.0, -99.0, 0.0, 0.0);
  oP = P; oV = V;
}` });
    this.moveS = pass(this.move);

    // ---------------------------------------------------------- the points
    const g = this.pts = new THREE.BufferGeometry(), id = new Float32Array(this.N * 3);
    for (let i = 0; i < this.N; i++) { id[i * 3] = i % side; id[i * 3 + 1] = Math.floor(i / side); }
    g.setAttribute('position', new THREE.BufferAttribute(id, 3));
    const points = (m, s) => { const p = new THREE.Points(g, m); p.frustumCulled = false; s.add(p); return p; };
    const add = { depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
    const GET = `uniform highp sampler2D tP, tV; uniform vec2 uWin;
#define FETCH vec4 P = texelFetch(tP, ivec2(position.xy), 0); vec4 V = texelFetch(tV, ivec2(position.xy), 0)
const vec4 AWAY = vec4(2.0, 2.0, 2.0, 1.0);`;
    this.crowdM = new THREE.ShaderMaterial({ ...add, uniforms: S,
      vertexShader: `${GET} varying vec4 v; void main() { FETCH; gl_PointSize = 2.0;
        v = vec4(V.xyz, 1.0) * abs(P.w) * 22.0; gl_Position = P.w > 0.0 ? vec4(fract((P.xz + uWin) / ${SPAN.toFixed(1)}) * 2.0 - 1.0, 0.0, 1.0) : AWAY; }`,
      fragmentShader: 'varying vec4 v; void main() { gl_FragColor = v; }' });
    this.crowdS = new THREE.Scene(); points(this.crowdM, this.crowdS);
    // landing: a square of whole texels, so what is added is exactly the volume
    const px = Math.max(3, Math.round(0.6 / live.dx)) | 1;
    this.landM = new THREE.ShaderMaterial({ ...add, uniforms: S,
      vertexShader: `${GET} varying float v; void main() { FETCH; gl_PointSize = ${px}.0; v = -P.w / ${(px * px * live.dx * live.dx).toFixed(6)};
        vec2 t = (floor(fract((P.xz + uWin) / ${SPAN.toFixed(1)}) * ${live.N}.0) + 0.5) / ${live.N}.0;
        gl_Position = P.w < 0.0 ? vec4(t * 2.0 - 1.0, 0.0, 1.0) : AWAY; }`,
      fragmentShader: 'varying float v; void main() { gl_FragColor = vec4(v, 0.0, 0.10, 0.0); }' });
    this.landS = new THREE.Scene(); points(this.landM, this.landS);

    // ------------------------------------------------------------- the air
    this.airM = new THREE.ShaderMaterial({ ...quad, uniforms: { tPrev: { value: null }, tFlow: { value: null }, uWin: live.u.uWin, uOld: { value: new THREE.Vector2() }, uDt: this.move.uniforms.uDt, uT: this.move.uniforms.uT,
      sP: { value: V4(sleds) }, sV: { value: V4(sleds) } },
      fragmentShader: `
varying vec2 vUv; uniform highp sampler2D tPrev, tFlow; uniform vec2 uWin, uOld; uniform float uDt, uT; uniform vec4 sP[${sleds}], sV[${sleds}];
const float S = ${SPAN.toFixed(1)};
void main() {
  vec2 q = vUv * S, w = q + S * floor((uWin - q) / S + 0.5), o = q + S * floor((uOld - q) / S + 0.5);
  vec2 k = abs(w - o);
  vec4 a = max(k.x, k.y) > 1.0 ? vec4(0.0) : textureLod(tPrev, vUv, 0.0);
  a = textureLod(tPrev, vUv - a.xy * uDt / S, 0.0) * step(max(k.x, k.y), 1.0);
  // the grid smooths small eddies away: push them round again (vorticity confinement)
  float h = 1.0 / S; vec4 E = textureLod(tFlow, vUv + vec2(h, 0.0), 0.0), W = textureLod(tFlow, vUv - vec2(h, 0.0), 0.0), N = textureLod(tFlow, vUv + vec2(0.0, h), 0.0), Z = textureLod(tFlow, vUv - vec2(0.0, h), 0.0);
  vec2 g = vec2(abs(E.z) - abs(W.z), abs(N.z) - abs(Z.z)); g /= length(g) + 0.02; a.xy += clamp(vec2(g.y, -g.x) * textureLod(tFlow, vUv, 0.0).z * 9.0, -34.0, 34.0) * uDt;
  a.xy *= exp(-uDt * 0.55); a.z *= exp(-uDt * 1.6); a.w *= exp(-uDt * 0.42);
  for (int i = 0; i < ${sleds}; i++) {
    float v = length(sV[i].xy); if (v < 3.0) continue;
    vec2 d = w - sP[i].xy, f = sV[i].xy / v, r = vec2(-f.y, f.x);
    float al = dot(d, f), ac = dot(d, r);
    float body = exp(-ac * ac / 4.0) * smoothstep(-9.0, -3.0, al) * (1.0 - smoothstep(1.0, 4.0, al));
    // dragged along behind, shouldered aside at the bow, lifted by the jets
    a.xy = mix(a.xy, sV[i].xy * 0.55, body * min(1.0, uDt * 9.0));
    a.xy += r * sign(ac) * exp(-(ac * ac) / 9.0) * smoothstep(0.0, 2.0, al) * (1.0 - smoothstep(3.0, 7.0, al)) * v * uDt * 1.4;
    // a blunt thing sheds its wake to one side, then the other
    a.xy += r * sin(uT * 6.2832 * floor(v * 7.0 + 0.5) * 0.01 + float(i) * 2.1) * exp(-ac * ac / 5.0) * smoothstep(-11.0, -7.0, al) * (1.0 - smoothstep(-5.0, -2.0, al)) * v * uDt * 7.0;
    a.z = max(a.z, body * sV[i].z);
    a.w += sP[i].z * exp(-ac * ac / 2.2) * smoothstep(-6.0, -3.0, al) * (1.0 - smoothstep(-1.0, 1.0, al)) * uDt * 9.0 * min(v / 22.0, 1.6);
  }
  gl_FragColor = vec4(clamp(a.xyz, -60.0, 60.0), clamp(a.w, 0.0, 3.0));
}` });
    this.airS = pass(this.airM);
    // pressure: r what it is, g how much flows out of the cell, b how it spins
    this.flow = [gr(), gr()]; this.fi = 0; this.turns = side > 200 ? 18 : side > 150 ? 14 : 10;
    const px1 = (1 / G).toFixed(8), four = t => `vec4 E = textureLod(${t}, vUv + vec2(${px1}, 0.0), 0.0), W = textureLod(${t}, vUv - vec2(${px1}, 0.0), 0.0), N = textureLod(${t}, vUv + vec2(0.0, ${px1}), 0.0), Z = textureLod(${t}, vUv - vec2(0.0, ${px1}), 0.0);`, mk = (u, f) => new THREE.ShaderMaterial({ ...quad, uniforms: { tA: { value: null }, tF: { value: null }, ...u }, fragmentShader: `varying vec2 vUv; uniform highp sampler2D tA, tF; ${f}` });
    this.divM = mk({}, `void main() { ${four('tA')} gl_FragColor = vec4(textureLod(tF, vUv, 0.0).r * 0.8, 0.5 * (E.x - W.x + N.y - Z.y), 0.5 * (E.y - W.y - N.x + Z.x), 1.0); }`);
    this.jacM = mk({}, `void main() { ${four('tF')} vec4 c = textureLod(tF, vUv, 0.0); gl_FragColor = vec4((E.r + W.r + N.r + Z.r - c.g) * 0.25, c.gba); }`);
    // and nothing blows through a wall or a pillar
    const CAN = COURSE === 'canyon'; this.posts = V4(6);
    this.gradM = mk({ uWin: live.u.uWin, uPost: { value: this.posts }, ...(CAN ? { tTrack: live.u.tTrack } : {}) }, `uniform vec2 uWin; uniform vec4 uPost[6]; ${CAN ? canyon.TRACK_GLSL : ''}
void main() { ${four('tF')} vec4 a = textureLod(tA, vUv, 0.0); a.xy -= 0.5 * vec2(E.r - W.r, N.r - Z.r); vec2 q = vUv * ${SPAN.toFixed(1)}, w = q + ${SPAN.toFixed(1)} * floor((uWin - q) / ${SPAN.toFixed(1)} + 0.5);
${CAN ? `  vec4 k = track(w.y, 0); float d = k.y + 1.5 - abs(w.x - k.x); a.xyw *= smoothstep(-1.0, 1.5, d);
  for (int i = 0; i < 6; i++) { if (uPost[i].z <= 0.0) continue; vec2 r = w - uPost[i].xy; float l = length(r), t = 1.0 - smoothstep(uPost[i].z, uPost[i].z + 1.5, l); r /= max(l, 0.1); a.xy -= r * min(dot(a.xy, r), 0.0) * t; a.w *= 1.0 - t * step(l, uPost[i].z); }` : ''}
  gl_FragColor = a; }`);
    this.fluid = [this.divM, this.jacM, this.gradM].map(pass);

    // ---------------------------------------------------------- the picture
    const U = ground.u;
    U.tCrowd.value = this.crowd.texture;                    // and the cloud shades the ground
    this.drawM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { ...S, uSun: U.uSun, uSunCol: U.uSunCol, uSkyCol: U.uSkyCol, uBounce: U.uBounce, uFog: U.uFog, uFogSun: U.uFogSun, tLight: U.tLight, uMix: U.uMix, uPx: { value: 500 }, uR: { value: 0.017 * Math.cbrt(this.vol / 0.0003) } },
      vertexShader: `${GET}
uniform highp sampler2D tCrowd, tLight; uniform float uMix; uniform vec3 uSun, uSunCol, uSkyCol, uBounce; uniform float uPx, uR;
${AIR}
${HASH}
${LIGHT_UV}
varying vec4 vC; varying float vS;
void main() {
  FETCH;
  vec3 w = vec3(P.x + uWin.x, P.y, P.z + uWin.y);
  vec4 m = viewMatrix * vec4(w, 1.0); float d = -m.z;
  if (P.w == 0.0 || d < 0.6) { gl_Position = AWAY; gl_PointSize = 1.0; vC = vec4(0.0); return; }
  gl_Position = projectionMatrix * m;
  vec4 h = hash4(position.x * 1.7 + position.y * 311.0);
  // one in six is a grain you can see. The rest stand for the fine sand round
  // it: a soft puff that spreads as it flies
  float puff = step(0.17, h.w), age = V.w;
  float s = uPx * uR / d * mix(0.5 + 1.3 * h.x * h.x * h.x, (3.2 + 4.5 * h.x) * (1.0 + 2.2 * min(age, 1.6)), puff);
  gl_PointSize = clamp(s, 1.0, uPx * mix(0.007, 0.075, puff));
  float n = textureLod(tCrowd, (w.xz + uSun.xz * 1.5) / ${SPAN.toFixed(1)}, 0.0).w;
  // in a wall's shade the dust is in the shade too
  vec2 at = lightUV(w.xz); bool in_ = at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0;
  vec3 lit = textureLod(tLight, at, 0.0).rgb; float sunny = in_ ? 0.10 + 0.90 * mix(lit.r, lit.b, uMix) : 1.0;
  vec3 V3 = normalize(cameraPosition - w);
  float back = clamp(-dot(V3, uSun), 0.0, 1.0); back *= back;
  // a cloud lit from behind glows at its edge and is dark at its heart
  vec3 c = vec3(0.80, 0.755, 0.73) * (0.75 + 0.35 * h.y) * (uSunCol * (0.42 + 0.95 * back) * sunny * exp(-n * 1.1) + mix(uBounce, uSkyCol, 0.55) * 0.95 + uSunCol * vec3(0.07, 0.045, 0.035));
  float f = 1.0 - exp(-pow(d / 520.0, 1.5));
  // smaller than a pixel: draw the pixel, thinner. Close to the lens: gone.
  float al = min(1.0, s * s) * mix(0.9, 0.30 / (1.0 + 0.9 * age), puff);
  vC = vec4(mix(c, airAt(-V3), f), al * smoothstep(1.0, mix(5.0, 9.0, puff), d) * smoothstep(6.0, 4.5, age)); vS = puff;
}`,
      fragmentShader: `varying vec4 vC; varying float vS; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard;
  gl_FragColor = vec4(vC.rgb, vC.a * mix(1.0 - r * r * 0.7, (1.0 - r) * (1.0 - r), vS));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.mesh = points(this.drawM, scene); this.mesh.renderOrder = 5;
    this.clear();
  }

  /**
   * Lift a volume of sand off a line on the ground. Returns the m3 that really
   * left, which is what the cut must not put in its berm.
   * @param v mean velocity {x,y,z}  jitter m/s  up extra m/s for the few  wide m
   */
  emit(x0, y0, z0, x1, y1, z1, v, jitter, up, wide, volume) {
    const n = Math.min(Math.round(volume / this.vol + Math.random() - 0.5), this.N >> 4);
    if (n < 1 || this.em.length >= E) return 0;
    this.em.push([x0, y0, z0, this.head, x1, y1, z1, n, v.x, v.y, v.z, jitter, this.vol, up, wide, 0]);
    this.head = (this.head + n) % this.N;
    return n * this.vol;
  }

  /** @param sleds [{pos, vel, n1}] ; call after live.update */
  update(dt, sleds) {
    const r = this.r, ac = r.autoClear, rt = r.getRenderTarget(), U = this.move.uniforms, w = this.live.u.uWin.value; r.autoClear = false;
    dt = Math.min(dt, 1 / 30);
    U.uT.value = (U.uT.value + dt) % 100; U.uDt.value = dt;
    if (this.first) { this.old = w.clone(); }
    // the air first: grains fly in this frame's wind
    const A = this.airM.uniforms; A.uOld.value.copy(this.old); A.tPrev.value = this.air[this.ai].texture;
    A.sP.value.forEach((p, i) => { const s = sleds[i]; if (s) { p.set(s.pos.x, s.pos.z, Math.min(1.4, 0.12 + (s.rate || 0) / 2.4), 0); A.sV.value[i].set(s.vel.x, s.vel.z, 1.2 * s.n1, 0); } else A.sV.value[i].set(0, 0, 0, 0); });
    A.tFlow.value = this.flow[this.fi].texture; this.ai ^= 1; r.setRenderTarget(this.air[this.ai]); r.render(this.airS, this.cam);
    const run = (i, to) => { r.setRenderTarget(to); r.render(this.fluid[i], this.cam); }, swap = i => { const m = [this.divM, this.jacM][i].uniforms; m.tA.value = this.air[this.ai].texture; m.tF.value = this.flow[this.fi].texture; this.fi ^= 1; run(i, this.flow[this.fi]); };
    swap(0); for (let i = 0; i < this.turns; i++) swap(1);
    if (COURSE === 'canyon') { const L = [0, 1].flatMap(k => canyon.standing(canyon.tileAt(w.y - 30) + k)).filter(p => p.t !== 'arch' && Math.abs(p.z - w.y) < 66); this.posts.forEach((v, i) => { const p = L[i]; if (p) v.set(canyon.midX(p.z) + p.off, p.z, p.r * 0.85, 0); else v.z = 0; }); }
    this.gradM.uniforms.tA.value = this.air[this.ai].texture; this.gradM.uniforms.tF.value = this.flow[this.fi].texture; this.ai ^= 1; run(2, this.air[this.ai]);
    if (this.ground.u.tSmoke) this.ground.u.tSmoke.value = this.air[this.ai].texture;
    this.shared.tAir.value = this.air[this.ai].texture;
    // the step
    U.uShift.value.copy(w).sub(this.old); this.old.copy(w);
    U.uE.value = this.em.length;
    this.em.forEach((e, i) => { ['eA', 'eB', 'eC', 'eD'].forEach((k, j) => U[k].value[i].fromArray(e, j * 4)); });
    this.em.length = 0;
    this._bind(this.st[this.cur]); this.cur ^= 1;
    if (this.first) { this.first = false; r.setClearColor(0, 0); for (const t of this.st) { r.setRenderTarget(t); r.clear(true, false, false); } }
    r.setRenderTarget(this.st[this.cur]); r.render(this.moveS, this.cam);
    this._bind(this.st[this.cur]);
    // what the crowd is doing, for the next step
    r.setClearColor(0, 0); r.setRenderTarget(this.crowd); r.clear(true, false, false); r.render(this.crowdS, this.cam);
    // and home
    this.live.into(cam => r.render(this.landS, cam));
    r.setRenderTarget(rt); r.autoClear = ac;
  }
  _bind(t) { this.shared.tP.value = t.textures[0]; this.shared.tV.value = t.textures[1]; }
  view(h, fov) { this.drawM.uniforms.uPx.value = h / Math.tan(fov * Math.PI / 360); }
  clear() { this.first = true; this.em.length = 0; const r = this.r, t0 = r.getRenderTarget(); r.setClearColor(0, 0); for (const t of [...this.st, ...this.air, ...this.flow, this.crowd]) { r.setRenderTarget(t); r.clear(true, false, false); } r.setRenderTarget(t0); this._bind(this.st[this.cur]); this.shared.tAir.value = this.air[0].texture; }
  dispose() { this.scene.remove(this.mesh); for (const t of [...this.st, ...this.air, ...this.flow, this.crowd]) t.dispose(); for (const m of [this.move, this.crowdM, this.landM, this.airM, this.divM, this.jacM, this.gradM, this.drawM]) m.dispose(); this.pts.dispose(); this.tri.dispose(); }
}
