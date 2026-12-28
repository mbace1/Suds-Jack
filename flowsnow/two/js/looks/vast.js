// HUGE AND LONELY. The mountain is the main character. You are a coat and a thread of
// light a long way below the camera, and somebody hung lanterns here before you: stone
// ones, the size of cathedrals, all of them out.
import * as THREE from 'three';
import { HEAD, DIG } from '../snowfield.js?v=1';
import { height, lineOf } from '../mountain.js?v=1';
import { HASH } from '../../../js/snowmat.js?v=5';
import { Post } from './post.js?v=1';

// cold thin air, warm only where the sun is; and a sea of cloud lying in the valley
const AIR = /* glsl */`
  uniform float uSea;
  vec3 airAt(vec3 d) {
    float s = max(dot(d, uSun), 0.0), y = max(d.y, 0.0), day = uDay;
    vec3 low = mix(vec3(0.115, 0.165, 0.27), vec3(0.80, 0.845, 0.835), day), top = mix(vec3(0.02, 0.035, 0.085), vec3(0.20, 0.42, 0.55), day);
    vec3 c = mix(low, top, pow(smoothstep(0.0, 0.62, y), 0.72));
    vec3 gold = mix(vec3(0.30, 0.38, 0.55), vec3(1.0, 0.83, 0.57), day);
    c = mix(c, gold, (pow(s, 4.0) * 0.72 + pow(s, 40.0) * 0.35) * exp(-y * 1.6)); return c;
  }
  float hazeAt(vec3 w) {
    vec3 v = w - uCam; float d = length(v), t = d * 0.00115;
    // cloud lies below uSea: how much of it is between you and the thing
    float a = max(0.0, uSea - w.y), k = a / max(abs(v.y), 1.0);
    t += (1.0 - exp(-a * 0.020)) * min(1.0, k) * d * 0.0052;
    return 1.0 - exp(-t);
  }`;
const N2 = /* glsl */`
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }`;
const TONES = /* glsl */`
  #define LIT mix(vec3(0.42, 0.52, 0.74), vec3(1.0, 0.935, 0.83), uDay)
  #define SHADE mix(vec3(0.085, 0.13, 0.235), vec3(0.27, 0.445, 0.565), uDay)`;
const ground = HEAD + DIG + AIR + N2 + TONES + /* glsl */`
  void main() {
    vec3 n = normalize(vN), V = normalize(uCam - vW); float dist = length(uCam - vW);
    vec4 s2 = texture2D(uSkin, vec2(vW.x * 0.95 - vW.z * 0.3, vW.z * 0.95 + vW.x * 0.3) / 47.0), s1 = texture2D(uSkin, vec2(vW.x * 0.86 + vW.z * 0.5, vW.z * 0.86 - vW.x * 0.5) / 11.0);
    vec2 g; float dig = digAt(vW, vNear, g);
    vec2 bump = (s2.rg - 0.502) * 0.30 + (s1.rg - 0.502) * 0.14; vec3 nd = normalize(n + vec3(bump.x - g.x, 0.0, bump.y - g.y));
    float sh = shadowMap(vW); if (dist < 90.0) sh *= 1.0 - 0.95 * max(stands(vW, uBodyA, uBodyB, 0.27), stands(vW, uTail, uNose, 0.13));
    float sun = max(smoothstep(0.02, 0.52, dot(nd, uSun)) * sh * uDay, smoothstep(0.3, 1.0, dot(nd, vec3(-0.62, 0.70, 0.36))) * 0.7 * (1.0 - uDay));
    vec3 col = mix(SHADE * (0.80 + 0.32 * nd.y), LIT, sun);
    col = mix(col, SHADE * 0.62, smoothstep(0.02, 0.16, -dig) * 0.9);
    vec3 h = normalize(V + uSun); col += vec3(1.0, 0.80, 0.52) * pow(max(dot(nd, h), 0.0), 26.0) * 0.26 * sun * uDay;
    col += lampLight(vW, nd) * mix(1.5, 1.1, uDay);
    gl_FragColor = vec4(mix(shoulder(col), airAt(-V), hazeAt(vW)), 1.0);
  }`;
const solid = /* glsl */`
  uniform vec3 uSun, uCam; uniform float uTime, uRim; varying vec3 vN, vW, vC; varying float vGlow;
  ${HASH} GLSL_LAMP ${AIR} ${TONES}
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(uCam - vW); float sun = smoothstep(-0.1, 0.6, dot(n, uSun)) * uDay;
    vec3 col = vC * (SHADE * 1.15 + vec3(1.0, 0.85, 0.62) * sun * 1.15) + vC * lampLight(vW, n) * 1.4;
    if (vC.r > vC.g * 2.0) col = mix(col, vec3(0.80, 0.10, 0.06), 0.55);           // one red thing in the world
    col = mix(col, vec3(1.0, 0.72, 0.34), vGlow);
    gl_FragColor = vec4(mix(col, airAt(-V), hazeAt(vW)), 1.0);
  }`;
// rock and snow on everything too far away to ride
const rock = /* glsl */`
  uniform vec3 uSun, uCam; uniform float uDay, uTime, uFire; varying vec3 vN, vW; varying float vStone, vHot; ${HASH} ${N2} ${AIR} ${TONES}
  void main() {
    vec3 n = normalize(vN), V = normalize(uCam - vW); float sun = max(smoothstep(-0.05, 0.55, dot(n, uSun)) * uDay, smoothstep(0.2, 1.0, dot(n, vec3(-0.62, 0.70, 0.36))) * 0.6 * (1.0 - uDay)); float grain = vn(vW.xy * vec2(0.16, 0.05) + vW.z * 0.11), fine = vn(vW.xz * 0.35 + vW.y * 0.5);
    float lies = smoothstep(mix(0.60, 0.40, vStone), mix(0.78, 0.62, vStone), n.y + (grain - 0.5) * 0.34);
    vec3 stone = mix(vec3(0.17, 0.21, 0.25), vec3(0.30, 0.32, 0.33), grain * 0.7 + fine * 0.3) * mix(1.0, 0.80, vStone);
    if (vStone > 0.5) { float course = abs(fract(vW.y * 0.155) - 0.5); stone *= 1.0 - 0.22 * smoothstep(0.455, 0.49, course) - 0.10 * step(0.5, vn(vec2(vW.x + vW.z, floor(vW.y * 0.155) * 9.0) * 0.13)); }
    vec3 col = mix(stone * (SHADE * 1.5 + vec3(1.0, 0.84, 0.62) * sun * 1.5), mix(SHADE, LIT, sun), lies);
    col = mix(col, vHot > 0.5 ? vec3(1.0, 0.60, 0.22) : vec3(0.045, 0.07, 0.095), step(0.25, vHot));
    gl_FragColor = vec4(mix(shoulder(col), airAt(-V), hazeAt(vW) * (vHot > 0.5 ? 0.35 : 1.0)), 1.0);
  }`;
const rockVert = 'attribute float aStone, aHot; varying vec3 vN, vW; varying float vStone, vHot; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; vStone = aStone; vHot = aHot; gl_Position = projectionMatrix * viewMatrix * w; }';

// ---- the range: ridges to the horizon either side of the valley you are in ----
const fr = v => v - Math.floor(v), hs = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; };
const crag = (x, y) => { let h = 0, a = 1, w = 1; for (let k = 0; k < 6; k++) { let r = 1 - Math.abs(vn(x, y) * 2 - 1); r *= r * w; w = Math.min(1, Math.max(0, r * 1.7)); h += r * a; a *= 0.5; x = x * 2.03 + 17; y = y * 2.03 + 5; } return h; };
const fall = d => -0.265 * Math.min(d, 1500) - 0.06 * Math.max(0, d - 1500);
function range() {
  const nx = 220, nd = 200, pos = [], idx = [];
  for (let j = 0; j <= nd; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, d = -300 + 6300 * Math.pow(j / nd, 1.55), x = lineOf(Math.max(0, Math.min(1200, d))) + Math.sign(u) * (118 + 3600 * Math.pow(Math.abs(u), 1.9)), off = Math.abs(x);
    const up = 1 - Math.exp(-Math.max(0, off - 135 - 90 * Math.max(0, d - 900) / 900) / 560), away = Math.max(0, d - 2500) / 3500;
    let y = fall(d) - 26 + up * (70 + 560 * crag(x / 760 + 3.1, d / 820)) + away * 420 * crag(x / 900, d / 900 + 7) - (off < 125 ? 30 : 0);
    if (Math.abs(u) < 0.005) y -= 60; pos.push(x, y, -d);
  }
  for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = pos.length / 3; g.setAttribute('aStone', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aHot', new THREE.BufferAttribute(new Float32Array(n), 1)); return g;
}
// ---- a stone lantern, one unit tall ----
function colossus(broken) {
  const parts = [], add = (g, hot = 0) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); parts.push([q, hot]); };
  const hex = (r1, r0, y0, y1) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 6, 1).translate(0, (y0 + y1) / 2, 0);
  add(hex(0.235, 0.27, -0.12, 0.05)); add(hex(0.17, 0.225, 0.05, 0.095)); add(hex(0.088, 0.112, 0.095, 0.44)); add(hex(0.105, 0.105, 0.25, 0.285));
  add(hex(0.225, 0.115, 0.44, 0.505)); add(hex(0.235, 0.235, 0.505, 0.535));
  if (!broken) {
    add(hex(0.112, 0.112, 0.535, 0.70), 1);                                      // the chamber the light was in
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; add(new THREE.BoxGeometry(0.052, 0.165, 0.052).rotateY(-a).translate(Math.sin(a) * 0.145, 0.6175, Math.cos(a) * 0.145)); }
    add(hex(0.165, 0.165, 0.535, 0.555)); add(hex(0.17, 0.165, 0.68, 0.705));
    // the roof: six hips that sweep out and turn up at the corners
    const g = new THREE.CylinderGeometry(0.05, 0.335, 0.15, 6, 8).translate(0, 0.775, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); if (r < 1e-4) continue; const k = (r - 0.05) / 0.285; p.setY(i, 0.85 - 0.135 * Math.pow(Math.max(0, k), 0.62) + (k > 0.8 && r > 0.3 ? 0.03 : 0)); }
    add(g); add(hex(0.075, 0.05, 0.845, 0.875)); add(new THREE.SphereGeometry(0.052, 8, 6).scale(1, 1.25, 1).translate(0, 0.925, 0)); add(new THREE.ConeGeometry(0.03, 0.07, 6).translate(0, 0.99, 0));
  } else add(new THREE.CylinderGeometry(0.02, 0.15, 0.10, 6, 1).rotateZ(0.5).translate(0.05, 0.56, 0.02));
  const pos = [], nor = [], hot = []; for (const [g, h] of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) hot.push(h); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aHot', new THREE.Float32BufferAttribute(hot, 1)); g.setAttribute('aStone', new THREE.Float32BufferAttribute(hot.map(() => 1), 1)); return g;
}
//             down, across, tall, lit, broken, lean
const STONES = [[430, 66, 142, 1, 0, 0.02], [930, -70, 335, 0, 0, -0.025], [640, -112, 190, 0, 1, 0.09], [2400, 620, 760, 0, 0, 0.02]];

export function dress({ scene, camera, renderer, u, ground: G, dome, glow, plume, wind }) {
  const own = { uSea: { value: -9999 } }; camera.near = 0.5; camera.far = 9000; wind.mesh.scale.setScalar(0); dome.scale.setScalar(12);
  const AIRED = (m, frag) => { m.uniforms = { ...m.uniforms, ...own }; m.fragmentShader = frag; };
  for (const { m } of G.levels) AIRED(m.material, ground);
  const lampsGLSL = HEAD.slice(HEAD.indexOf('uniform float uMoon;'), HEAD.indexOf('// how much of a capsule'));
  scene.traverse(o => { if (o.material?.uniforms?.uRim) AIRED(o.material, solid.replace('GLSL_LAMP', lampsGLSL)); });
  AIRED(dome.material, /* glsl */`uniform vec3 uSun, uCam; uniform float uDay, uTime; varying vec3 vD; ${HASH} ${N2} ${AIR}
    void main() { vec3 d = normalize(vD), c = airAt(d); float s = max(dot(d, uSun), 0.0); c += vec3(1.0, 0.86, 0.6) * (smoothstep(0.99955, 0.9998, s) * 0.8 + pow(s, 420.0) * 0.45) * uDay;
      float hi = vn(vec2(atan(d.x, -d.z) * 5.0 + d.y * 9.0, d.y * 34.0)) * vn(vec2(atan(d.x, -d.z) * 13.0, d.y * 80.0) + 4.0); c = mix(c, vec3(1.0, 0.94, 0.84) * mix(0.25, 1.0, uDay), smoothstep(0.22, 0.75, hi) * smoothstep(0.05, 0.2, d.y) * 0.42);
      vec2 q = vec2(atan(d.x, -d.z) * 46.0, d.y * 70.0); float r = hash21(floor(q)); c += vec3(0.8, 0.86, 1.0) * step(0.88, r) * smoothstep(0.10, 0.0, length(fract(q) - 0.5)) * (1.0 - uDay); gl_FragColor = vec4(c, 1.0); }`);
  const shoulder = HEAD.slice(HEAD.indexOf('  vec3 shoulder('), HEAD.indexOf('uniform float uMoon;'));
  const stone = new THREE.ShaderMaterial({ uniforms: { ...u, ...own }, vertexShader: rockVert, fragmentShader: rock.replace('void main() {', shoulder + '\n  void main() {'), side: THREE.DoubleSide });
  const far = new THREE.Mesh(range(), stone); far.frustumCulled = false; scene.add(far);
  const whole = colossus(0), half = colossus(1);
  const stones = STONES.map(([d, off, tall, lit, broken, lean]) => {
    const g = (broken ? half : whole).clone(); if (!lit) g.setAttribute('aHot', new THREE.BufferAttribute(g.attributes.aHot.array.map(v => v * 0.4), 1));
    const m = new THREE.Mesh(g, stone), x = lineOf(Math.min(1170, d)) + off, y = d < 1200 && Math.abs(x) < 126 ? height(x, -d) : fall(d) - 40;
    m.position.set(x, y - tall * 0.02, -d); m.scale.setScalar(tall); m.rotation.set(lean, 0.35 + d, lean); m.frustumCulled = false; scene.add(m); return m;
  });
  // the light one of them throws, now that it has one
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main() { vUv = uv - 0.5; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * 190.0; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vUv; void main() { float r = max(0.0, 1.0 - length(vUv) * 2.0); gl_FragColor = vec4(vec3(1.0, 0.55, 0.2) * (pow(r, 3.0) * 0.36 + pow(r, 14.0) * 0.16), 1.0); }' }));
  halo.position.copy(stones[0].position); halo.position.y += STONES[0][2] * 0.62; halo.renderOrder = 2; halo.frustumCulled = false; scene.add(halo);

  // ---- the line you have drawn down it ----
  const M = 1600, tp = new Float32Array(M * 6), ta = new Float32Array(M * 4), tg = new THREE.BufferGeometry(), ti = []; let count = 0;
  for (let i = 0; i < M - 1; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('aCut', new THREE.BufferAttribute(ta, 2)); tg.setIndex(ti);
  const line = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: { ...u, ...own }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    vertexShader: 'attribute vec2 aCut; varying vec2 vC; varying vec3 vW; void main() { vC = aCut; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform vec3 uSun, uCam; uniform float uDay; varying vec2 vC; varying vec3 vW; ${AIR} ${TONES}
    void main() { float a = abs(vC.x); vec3 col = mix(SHADE * 0.60, LIT, smoothstep(0.55, 0.95, a) * step(0.0, vC.x)); gl_FragColor = vec4(mix(col, airAt(normalize(vW - uCam)), hazeAt(vW)), vC.y * smoothstep(1.0, 0.86, a)); }` }));
  line.frustumCulled = false; line.renderOrder = 0.5; scene.add(line); let lx = 1e9, lz = 0;
  function track(s) {
    if (-s.z < 4 && count > 40) { count = 0; lx = 1e9; } const step = Math.hypot(s.x - lx, s.z - lz); if (step < 0.45) return;
    if (count === M) { tp.copyWithin(0, 600); ta.copyWithin(0, 400); count -= 100; }
    const l = Math.hypot(s.vx, s.vz) || 1, sx = -s.vz / l, sz = s.vx / l, w = 0.30 + Math.abs(s.edge) * 0.34, on = s.grounded && step < 8 ? 1 : 0;
    for (const e of [-1, 1]) { const o = count * 2 + (e > 0 ? 1 : 0), x = s.x + sx * w * e, z = s.z + sz * w * e; tp[o * 3] = x; tp[o * 3 + 1] = height(x, z) + 0.05; tp[o * 3 + 2] = z; ta[o * 2] = e; ta[o * 2 + 1] = on; }
    count++; lx = s.x; lz = s.z; tg.setDrawRange(0, Math.max(0, count - 1) * 6); tg.attributes.position.needsUpdate = tg.attributes.aCut.needsUpdate = true;
  }
  plume.material.vertexShader = plume.material.vertexShader.replace('float r = size * grow * 0.47;', 'float r = size * grow * (kind > 0.5 ? 1.1 : 1.3);').replace('if (ndc < 0.0018) r *= 0.0018 / ndc;', '');
  glow.material.vertexShader = glow.material.vertexShader.replace('aLamp.x * uScale', 'aLamp.x * 1.7 * uScale');
  glow.material.fragmentShader = glow.material.fragmentShader.replace('halo * 0.6 * glow', 'halo * 0.85 * glow');
  const post = new Post(renderer, scene, camera, { uDay: u.uDay }, /* glsl */`uniform float uDay;
    void main() { vec2 q = vUv - 0.5; vec3 col = texture2D(tScene, vUv).rgb, glowed = vec3(0.0);
      for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = 0.004 + 0.0032 * float(i); vec3 t = texture2D(tScene, vUv + vec2(cos(a) / uAspect, sin(a)) * r).rgb; glowed += max(t - 0.80, 0.0); }
      col += glowed / 12.0 * 0.9; col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 1.06); col *= 1.0 - dot(q, q) * 0.34; col += (hash21(vUv * 913.0) - 0.5) * 0.018; gl_FragColor = vec4(col, 1.0); }`);
  const at = new THREE.Vector3(), to = new THREE.Vector3(); let hx = 0, hz = -1, fresh = true;
  return {
    draw: () => post.draw(),
    update(s, dt, time, mode) {
      track(s); if (mode === 'title') fresh = true;
      // a long way back and up, turning far slower than you do
      const k = fresh ? 1 : 1 - Math.exp(-dt * 0.5), tall = camera.aspect < 0.8, ahead = -s.z + 90, tx = lineOf(ahead) - s.x, l = Math.hypot(tx, 90); hx += (tx / l - hx) * k; hz += (-90 / l - hz) * k; fresh = false;
      const back = tall ? 40 : 37, up = tall ? 15 : 9.5; at.set(s.x - hx * back - hz * -2, 0, s.z - hz * back + hx * -2); at.y = Math.max(s.y + up + back * 0.24, height(at.x, at.z) + 6);
      to.set(s.x + hx * 60 + hz * -(tall ? 4 : 13), s.y - 60 * 0.265 + (tall ? 11 : 20), s.z + hz * 60 + hx * (tall ? 4 : 13)); camera.position.copy(at); camera.fov = tall ? 56 : 42; camera.lookAt(to); camera.updateProjectionMatrix();
      u.uCam.value.copy(at); dome.position.copy(at); own.uSea.value = s.y - 150; u.uFogDensity.value = 0.0012;
    },
  };
}
