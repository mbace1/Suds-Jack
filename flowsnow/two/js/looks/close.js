// CLOSE AND PHYSICAL. A camera on the snow behind the board, near enough to be hit. The
// coat is woven, the lanterns are paper on ribs, the snow is lumps with light in them.
import * as THREE from 'three';
import { HEAD, DIG } from '../snowfield.js?v=1';
import { paint } from '../look.js?v=1';
import { height } from '../mountain.js?v=1';
import { HASH } from '../../../js/snowmat.js?v=5';
import { Post } from './post.js?v=1';

const N3 = /* glsl */`
  float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
// late, clear and cold: a hard gold sun and blue everywhere it is not
const AIR = /* glsl */`
  vec3 airAt(vec3 d) { float s = max(dot(d, uSun), 0.0), y = max(d.y, 0.0);
    vec3 c = mix(mix(vec3(0.10, 0.14, 0.27), vec3(0.70, 0.70, 0.72), uDay), mix(vec3(0.012, 0.02, 0.06), vec3(0.085, 0.20, 0.42), uDay), pow(smoothstep(0.0, 0.5, y), 0.6));
    return c + vec3(1.0, 0.62, 0.28) * (pow(s, 7.0) * 0.38 + pow(s, 60.0) * 0.5) * uDay; }
  float hazeAt(vec3 w) { float d = length(w - uCam); return 1.0 - exp(-d * 0.0042); }
  #define LIT mix(vec3(0.38, 0.47, 0.72), vec3(0.93, 0.845, 0.76), uDay)
  #define SHADE mix(vec3(0.05, 0.075, 0.16), vec3(0.20, 0.31, 0.50), uDay)
`;
const LAMP = HEAD.slice(HEAD.indexOf('uniform float uMoon;'), HEAD.indexOf('// how much of a capsule'));
const ground = HEAD + DIG + N3 + AIR + /* glsl */`
  void main() {
    vec3 n = normalize(vN), V = normalize(uCam - vW); float dist = length(uCam - vW), near = 1.0 - smoothstep(4.0, 16.0, dist);
    vec4 s1 = texture2D(uSkin, vec2(vW.x * 0.86 + vW.z * 0.5, vW.z * 0.86 - vW.x * 0.5) / 4.1), s2 = texture2D(uSkin, vec2(vW.x * 0.95 - vW.z * 0.3, vW.z * 0.95 + vW.x * 0.3) / 26.0);
    vec2 g; float dig = digAt(vW, vNear, g), torn = clamp(abs(dig) * 7.0 + length(g) * 0.7, 0.0, 1.0);
    vec2 bump = (s1.rg - 0.502) * 0.22 + (s2.rg - 0.502) * 0.26;
    // up close it is grains, and where the board has been it is broken
    if (near > 0.0) { vec3 q = vec3(vW.x, vW.y * 0.7, vW.z); float e = 0.02, k = 0.0;
      for (int o = 0; o < 2; o++) { float f = o == 0 ? 17.0 : 60.0, a = (o == 0 ? 0.050 * torn + 0.006 : 0.010 + 0.012 * torn) * near; float c = n3(q * f); bump -= vec2(n3((q + vec3(e, 0.0, 0.0)) * f) - c, n3((q + vec3(0.0, 0.0, e)) * f) - c) / e * a * 0.5; } }
    vec3 nd = normalize(n + vec3(bump.x - g.x * 0.95, 0.0, bump.y - g.y * 0.95));
    float sh = shadowMap(vW); if (dist < 40.0) sh *= 1.0 - 0.95 * max(stands(vW, uBodyA, uBodyB, 0.25), stands(vW, uTail, uNose, 0.13));
    sh *= smoothstep(0.30, 0.02, -dig) * 0.8 + 0.2;
    float ndl = dot(nd, uSun), sun = smoothstep(0.0, 0.50, ndl) * sh * uDay;
    float moon = moonOn(nd) * (1.0 - uDay) * 0.7;
    vec3 col = mix(SHADE * (0.55 + 0.62 * clamp(nd.y, 0.0, 1.0)), LIT, max(sun, moon));
    // thin edges of snow with the sun behind them glow through
    float thin = smoothstep(0.02, 0.16, dig) * pow(max(dot(-V, uSun), 0.0), 2.0) * uDay;
    col += vec3(1.0, 0.50, 0.20) * thin * (0.30 + 0.5 * n3(vW * 9.0)) * (1.0 - sun * 0.7);
    col = mix(col, SHADE * 0.55, smoothstep(0.03, 0.22, -dig) * 0.55);
    vec3 h = normalize(V + uSun); col += vec3(1.0, 0.80, 0.56) * pow(max(dot(nd, h), 0.0), 40.0) * 0.30 * sh * uDay;
    col += lampLight(vW, nd) * 1.3;
    float w = fract(s1.b * 7.0 + h31(floor(vW * 90.0)) + dot(V.xz, vec2(3.7, 5.1)));
    col += (vec3(1.0, 0.85, 0.6) * sh * uDay + 0.12) * smoothstep(0.975, 1.0, w) * 1.5 * (1.0 - smoothstep(3.0, 13.0, dist)) * step(0.45, s2.b);
    gl_FragColor = vec4(mix(col, airAt(-V), hazeAt(vW)), 1.0);
  }`;
// cloth, wool, leather, wood: one shader that knows which by the colour it was painted
const stuffVert = src => src.replace('attribute vec3 aPaint;', 'attribute vec3 aPaint; attribute vec3 aCloth; varying vec3 vO;').replace('void main() {', 'void main() { vO = dot(aCloth, aCloth) > 0.0 ? aCloth : position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));');
const stuff = /* glsl */`
  uniform vec3 uSun, uCam; uniform float uTime, uRim; varying vec3 vN, vW, vC, vO; varying float vGlow;
  ${HASH} ${N3} ${LAMP} ${AIR}
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(uCam - vW), base = vC; float lum = dot(vC, vec3(0.33));
    if (dot(base, vec3(0.33)) > 0.7) base *= 0.80;
    bool red = vC.r > vC.g * 2.0, wool = lum > 0.7, wood = !red && !wool && vC.r > vC.b * 1.6; float rough = 1.0, gloss = 0.0; vec3 p = vO;
    // creases, then the weave
    vec3 b = vec3(0.0); float e = 0.004, f = wool ? 30.0 : 15.0, amp = wood ? 0.0 : red ? 0.016 : 0.009; vec3 q = p * vec3(f, f * 0.45, f);
    float c0 = n3(q) + 0.45 * n3(q * 2.7 + 5.0); b = vec3(n3(q + vec3(e * f, 0, 0)) + 0.45 * n3(q * 2.7 + 5.0 + vec3(e * f * 2.7, 0, 0)), n3(q + vec3(0, e * f, 0)) + 0.45 * n3(q * 2.7 + 5.0 + vec3(0, e * f * 2.7, 0)), n3(q + vec3(0, 0, e * f)) + 0.45 * n3(q * 2.7 + 5.0 + vec3(0, 0, e * f * 2.7))) - c0;
    n = normalize(n - (b - n * dot(b, n)) / e * amp);
    float thread = 1.0; if (!wood) { float t = wool ? 240.0 : 430.0; thread = 0.92 + 0.08 * sin((p.x + p.z) * t) * sin((p.y + p.z * 0.4) * t) + 0.12 * (n3(p * t * 0.5) - 0.5); }
    if (red) base = mix(vec3(0.34, 0.040, 0.035), vec3(0.52, 0.075, 0.055), n3(p * 6.0)) * (vC.r < 0.55 ? 0.62 : 1.0);
    else if (wood) { float g = n3(vec3(p.x * 34.0, p.y * 9.0, p.z * 2.6)); base = mix(vec3(0.33, 0.17, 0.07), vec3(0.66, 0.40, 0.18), g); gloss = 0.7; }
    else if (!wool) { base = vC * vec3(0.55, 0.55, 0.62); gloss = 0.22; }
    base *= thread * (0.78 + 0.34 * c0);
    float ndl = dot(n, uSun), sun = smoothstep(-0.05, 0.7, ndl) * uDay;
    vec3 hemi = mix(SHADE * 1.05 + vec3(0.10, 0.07, 0.04) * uDay, airAt(vec3(0.0, 0.8, 0.0)) + SHADE * 0.55, n.y * 0.5 + 0.5);
    vec3 col = base * (hemi * 1.5 + vec3(1.0, 0.80, 0.55) * sun * 1.25 + moonOn(n) * vec3(0.3, 0.38, 0.6) * (1.0 - uDay) + lampLight(vW, n) * 2.2);
    float fz = pow(1.0 - max(dot(n, V), 0.0), 2.6), through = max(dot(-V, uSun), 0.0);
    col += vec3(1.0, 0.66, 0.34) * fz * uDay * (0.25 + through) * (red ? 0.55 : wool ? 0.40 : 0.40);              // nap, with the sun behind it
    if (red && !gl_FrontFacing) col += vec3(0.5, 0.06, 0.02) * uDay * 0.35;
    vec3 h = normalize(V + uSun); col += vec3(1.0, 0.86, 0.66) * pow(max(dot(n, h), 0.0), 60.0) * gloss * uDay;
    // snow that has stuck
    float stuck = smoothstep(0.66, 0.84, n3(p * 33.0) * 0.45 + n3(p * 120.0) * 0.45 + max(n.y, 0.0) * 0.14 + (red || wool ? -0.06 : wood ? 0.0 : 0.06)); col = mix(col, mix(SHADE * 1.7 + vec3(0.08, 0.06, 0.05) * uDay, LIT, sun), stuck * 0.85);
    gl_FragColor = vec4(mix(col, airAt(-V), hazeAt(vW)), 1.0);
  }`;
const plain = /* glsl */`
  uniform vec3 uSun, uCam; uniform float uTime, uRim; varying vec3 vN, vW, vC; varying float vGlow; ${HASH} ${LAMP} ${AIR}
  void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(uCam - vW); float sun = smoothstep(-0.05, 0.7, dot(n, uSun)) * uDay, fz = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    vec3 c = (dot(vC, vec3(0.33)) > 0.6 ? vC : vC * 0.62) * (SHADE * 1.35 + vec3(1.0, 0.80, 0.55) * sun * 1.3 + lampLight(vW, n) * 1.5) + vec3(1.0, 0.62, 0.3) * fz * max(dot(-V, uSun), 0.0) * 0.4 * uDay;
    gl_FragColor = vec4(mix(mix(c, vec3(1.0, 0.72, 0.34), vGlow), airAt(-V), hazeAt(vW) * (1.0 - vGlow * 0.6)), 1.0); }`;

const LAMPN = 90, LUMPS = 2200;
export function dress({ scene, camera, renderer, u, ground: G, dome, rider, lamps, glow, plume, deform, sim, wind, low }) {
  camera.near = 0.05; wind.mesh.scale.setScalar(0);
  for (const { m } of G.levels) m.material.fragmentShader = ground;
  scene.traverse(o => { if (o.material?.uniforms?.uRim) o.material.fragmentShader = plain; });
  dome.material.fragmentShader = /* glsl */`uniform vec3 uSun, uCam; uniform float uDay, uTime; varying vec3 vD; ${HASH} ${N3} ${AIR}
    float r1(float x) { float i = floor(x), f = fract(x); return mix(hash21(vec2(i, 3.7)), hash21(vec2(i + 1.0, 3.7)), f); }
    void main() { vec3 d = normalize(vD), c = airAt(d); float s = max(dot(d, uSun), 0.0), az = atan(d.x, -d.z); c += vec3(1.0, 0.85, 0.6) * smoothstep(0.9993, 0.9997, s) * 1.6 * uDay;
      float cl = n3(vec3(az * 3.0, d.y * 16.0, 1.0)) * 0.6 + n3(vec3(az * 9.0, d.y * 50.0, 4.0)) * 0.4; c = mix(c, vec3(1.0, 0.72, 0.52) * mix(0.15, 1.0, uDay), smoothstep(0.55, 0.8, cl) * 0.35 * smoothstep(0.02, 0.2, d.y));
      for (int k = 0; k < 2; k++) { float f = float(k), m = 0.03 - f * 0.02 + (0.13 - f * 0.05) * (r1(az * (4.0 + f * 3.0) + 9.0 + f * 7.0) * 0.6 + r1(az * 14.0 + f) * 0.28 + r1(az * 41.0) * 0.12), y = m - d.y; vec3 rock = mix(SHADE * 0.8, LIT, 0.55 * smoothstep(0.35, 0.7, n3(vec3(az * 22.0 + d.y * 40.0, d.y * 30.0, f)))); c = mix(c, mix(rock, airAt(vec3(d.x, 0.0, d.z)), 0.80 - f * 0.20), smoothstep(0.0, 0.003, y)); }
      vec2 q = vec2(az * 46.0, d.y * 70.0); float r = hash21(floor(q)); c += vec3(0.8, 0.86, 1.0) * step(0.88, r) * smoothstep(0.10, 0.0, length(fract(q) - 0.5)) * (1.0 - uDay); gl_FragColor = vec4(c, 1.0); }`;
  // ---- the rider, made of something ----
  for (const m of [rider.mat, rider.cloth]) { m.vertexShader = stuffVert(m.vertexShader); m.fragmentShader = stuff; }
  const flat = (mesh, cols, rows, du, dv) => { const a = new Float32Array(cols * rows * 3); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) a.set([i * du + 3, j * dv + 1, 0.2], (j * cols + i) * 3); mesh.geometry.setAttribute('aCloth', new THREE.BufferAttribute(a, 3)); };
  flat(rider.coat, 17, 7, 0.085, 0.105); flat(rider.scarf, 3, 10, 0.08, 0.15);
  const STRAP = 0x57341c, BUCKLE = 0x3a3440, CORD = 0x8a6238, ROLL = 0xf3dfba, BLACK = 0x201a26, on = (to, parts) => { const m = new THREE.Mesh(paint(parts), rider.mat); m.frustumCulled = false; to.add(m); return m; };
  const box = (w, h, d, x, y, z, hex, rx = 0) => [new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), hex], rod = (r, l, x, y, z, hex, ax = 'y') => { const g = new THREE.CylinderGeometry(r, r, l, 9); if (ax === 'x') g.rotateZ(Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); return [g.translate(x, y, z), hex]; };
  for (const boot of rider.boots) on(boot, [
    [new THREE.CylinderGeometry(0.105, 0.115, 0.014, 18).translate(0, 0.006, 0), BUCKLE], box(0.30, 0.028, 0.142, 0.02, 0.016, 0, BUCKLE),                    // plate and sole
    [new THREE.TorusGeometry(0.076, 0.012, 7, 18, Math.PI).rotateX(Math.PI / 2).rotateY(-Math.PI / 2).translate(-0.062, 0.235, 0), BUCKLE], [new THREE.CylinderGeometry(0.094, 0.088, 0.19, 14, 1, true, Math.PI * 0.95, Math.PI * 1.1).translate(-0.045, 0.15, 0), BUCKLE],   // the back of the binding
    box(0.045, 0.012, 0.155, 0.095, 0.117, 0, STRAP), box(0.014, 0.075, 0.150, 0.118, 0.075, 0, STRAP), box(0.05, 0.014, 0.165, 0.005, 0.16, 0, STRAP, 0.1), box(0.03, 0.03, 0.02, 0.005, 0.15, 0.088, BUCKLE),
    [new THREE.TorusGeometry(0.073, 0.016, 7, 16).rotateX(Math.PI / 2).translate(-0.05, 0.235, 0), ROLL], [new THREE.SphereGeometry(0.066, 12, 8).scale(1.1, 0.75, 0.95).translate(0.13, 0.055, 0), BLACK]]);
  // a carrying frame: this is somebody whose job it is to bring lanterns down
  on(rider.back, [
    rod(0.013, 0.74, -0.235, 0.30, -0.115, CORD), rod(0.013, 0.74, -0.235, 0.30, 0.115, CORD), ...[0.02, 0.26, 0.50, 0.65].map(y => rod(0.010, 0.27, -0.235, y, 0, CORD, 'z')),
    [new THREE.CylinderGeometry(0.082, 0.082, 0.40, 16).rotateX(Math.PI / 2).translate(-0.315, 0.10, 0), ROLL], ...[-0.11, 0.11].map(z => [new THREE.TorusGeometry(0.085, 0.009, 6, 18).translate(-0.315, 0.10, z), STRAP]),
    box(0.16, 0.24, 0.27, -0.315, 0.315, 0, STRAP), box(0.17, 0.02, 0.28, -0.315, 0.44, 0, CORD), box(0.012, 0.06, 0.05, -0.40, 0.32, 0, BUCKLE),
    ...[-0.105, 0.105].flatMap(z => [box(0.03, 0.42, 0.034, 0.165, 0.26, z, STRAP), box(0.36, 0.022, 0.034, -0.02, 0.485, z, STRAP)]), rod(0.009, 0.30, -0.36, 0.665, 0, CORD, 'x')]);
  on(rider.board, [box(0.225, 0.004, 1.02, 0, 0.0165, 0, 0x57341c), box(0.012, 0.005, 1.25, -0.06, 0.0175, 0, ROLL), box(0.012, 0.005, 1.25, 0.06, 0.0175, 0, ROLL)]);
  for (const h of rider.hand) on(h, [[new THREE.TorusGeometry(0.046, 0.017, 7, 14).rotateX(Math.PI / 2).translate(0, 0.05, 0), ROLL]]);
  on(rider.head, [[new THREE.TorusGeometry(0.112, 0.020, 8, 22).scale(1, 1.08, 1).translate(0, 0.115, -0.092), ROLL]]);

  // ---- lanterns you could hold: paper on hoops, a cap, a base, a tassel ----
  const prof = []; for (let k = 0; k <= 32; k++) { const y = k / 32, w = Math.pow(Math.sin((0.14 + y * 0.72) * Math.PI), 0.55); prof.push(new THREE.Vector2(0.30 * w * (1 + 0.045 * Math.abs(Math.sin(y * Math.PI * 8))) + 0.012, (y - 0.5) * 0.86)); }
  const lg0 = paint([[new THREE.LatheGeometry(prof, 22), 0xffffff], [new THREE.CylinderGeometry(0.175, 0.20, 0.07, 14).translate(0, 0.455, 0), 0x2a1a12], [new THREE.CylinderGeometry(0.19, 0.165, 0.06, 14).translate(0, -0.45, 0), 0x2a1a12], [new THREE.TorusGeometry(0.09, 0.012, 6, 16, Math.PI).translate(0, 0.49, 0), 0x2a1a12], [new THREE.CylinderGeometry(0.028, 0.045, 0.26, 8).translate(0, -0.62, 0), 0xa02018]]);
  const lm = new THREE.InstancedMesh(lg0, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aPaint; varying vec3 vC, vN, vW, vO; void main() { mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vW = w.xyz; vN = mat3(m) * normal; vC = aPaint; vO = position; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`uniform vec3 uSun, uCam; uniform float uDay, uTime; varying vec3 vC, vN, vW, vO; ${HASH} ${N3} ${AIR}
 void main() { vec3 n = normalize(vN), V = normalize(uCam - vW); float f = abs(dot(n, V)); vec3 c;
      if (vC.g > 0.5) { float core = pow(f, 1.5) * (1.0 - smoothstep(0.05, 0.46, abs(vO.y + 0.08))), rib = smoothstep(0.80, 0.98, abs(cos((vO.y / 0.86 + 0.5) * 3.14159 * 8.0))); c = mix(vec3(0.80, 0.16, 0.025), vec3(1.0, 0.56, 0.17), pow(f, 0.8)); c = mix(c, vec3(1.0, 0.90, 0.62), core * 0.95); c *= 1.0 - rib * 0.35; c *= 0.90 + 0.2 * n3(vO * 26.0); }
      else c = vC * (SHADE * 1.5 + vec3(1.0, 0.8, 0.55) * smoothstep(0.0, 0.8, dot(n, uSun)) * uDay * 1.5 + 0.1);
      gl_FragColor = vec4(mix(c, airAt(-V), hazeAt(vW) * 0.6), 1.0); }` }), LAMPN);
  lm.frustumCulled = false; scene.add(lm);
  glow.material.fragmentShader = 'uniform vec3 uFog; uniform float uTime, uDay; varying float vFog, vPh; void main() { float r = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(1.0, 0.45, 0.12, pow(r, 2.4) * mix(0.75, 0.42, uDay)); }'; glow.material.blending = THREE.AdditiveBlending;
  glow.material.vertexShader = glow.material.vertexShader.replace('0.0, 260.0)', '0.0, 700.0)');

  // ---- snow with weight: lumps, thrown off the edge, tumbling, lit through ----
  const ball = new THREE.SphereGeometry(1, 9, 7), bp = ball.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), k = 0.72 + 0.5 * vnoise(x * 2 + 3, y * 2 + z * 1.7); bp.setXYZ(i, x * k, y * k, z * k); } ball.computeVertexNormals();
  const lumps = new THREE.InstancedMesh(ball, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vN, vW; varying float vS; void main() { mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vS = length(m[0].xyz); vW = w.xyz; vN = normalize(mat3(m) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`uniform vec3 uSun, uCam; uniform float uTime; varying vec3 vN, vW; varying float vS; ${HASH} ${N3} ${LAMP} ${AIR}
 void main() { vec3 V = normalize(uCam - vW), n = normalize(vN + (n3(vW * 90.0) - 0.5) * 0.5); float sun = smoothstep(-0.1, 0.7, dot(n, uSun)) * uDay, thru = pow(max(dot(-V, uSun), 0.0), 2.0) * uDay * pow(1.0 - max(dot(n, V), 0.0), 1.3);
      vec3 c = mix(SHADE * (1.35 + 0.5 * n.y) + vec3(0.10, 0.08, 0.06) * uDay, LIT, sun) + vec3(1.0, 0.55, 0.24) * thru * 1.1 + lampLight(vW, n) * 1.2; gl_FragColor = vec4(mix(c, airAt(-V), hazeAt(vW)), 1.0); }` }), LUMPS);
  lumps.frustumCulled = false; scene.add(lumps); const L = Array.from({ length: LUMPS }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, r: 0, t: 9, a: 0, w: 0 })); let li = 0, owed = 0, haze = 0; const P = new THREE.Vector3(), E = new THREE.Vector3(), o3 = new THREE.Object3D();
  plume.material.vertexShader = plume.material.vertexShader.replace('smoothstep(1.2, 3.6, depth)', 'smoothstep(0.25, 1.1, depth)').replace('kind > 0.5 ? 0.125 : 0.036', 'kind > 0.5 ? 0.20 : 0.010');
  plume.material.fragmentShader = plume.material.fragmentShader.replace('(vKind > 1.5 ? 0.6 : 0.22) : 0.34)', '(vKind > 1.5 ? 0.6 : 0.34) : 0.62)').replace('float a = soft', 'col = mix(col, vec3(1.0, 0.90, 0.78), 0.55 * uDay); float a = soft').replace('uniform vec3 uLit', 'uniform float uDay; uniform vec3 uLit');
  plume.material.vertexShader = plume.material.vertexShader.replace('mix(own, 1.0, front)', 'mix(0.35 + 0.65 * own, 1.0, front)');

  // ---- glass: what is on the lens, what is out of focus, what is moving ----
  const post = new Post(renderer, scene, camera, { uDay: u.uDay, uFocus: { value: 3 }, uRush: { value: 0 }, uWet: { value: 0.7 }, uTime: u.uTime }, /* glsl */`
    uniform float uDay, uFocus, uRush, uWet, uTime;
    vec4 drops(vec2 p, float n, float seed) { vec2 c = floor(p * n), f = fract(p * n); float r = hash21(c + seed), k = hash21(c + seed + 7.0); vec2 at = 0.5 + (vec2(k, hash21(c + seed + 3.0)) - 0.5) * 0.24, d = f - at; d.y *= 0.8 + 0.2 * k; float a = atan(d.y, d.x), R = (0.10 + 0.22 * k * k) * (1.0 + 0.10 * sin(a * 3.0 + r * 40.0)), l = length(d); float on = step(1.0 - uWet * 0.10, r); return vec4(d / R, on * smoothstep(R, R * 0.86, l), l / R); }
    void main() {
      vec2 uv = vUv, p = vUv * vec2(uAspect, 1.0), q = vUv - 0.5; float edge = smoothstep(0.16, 0.62, length(q * vec2(0.85, 1.0)));
      vec4 a = drops(p, 6.0, 1.0), b = drops(p + 0.37, 15.0, 5.0), w = a.z * edge > 0.02 ? a : b; float wet = w.z * smoothstep(0.35, 0.7, edge);
      uv -= w.xy * wet * 0.060; float z = far(uv), blur = clamp(abs(z - uFocus) / z * 1.1 - 0.30, 0.0, 1.0); blur = max(blur, wet * 0.75);
      vec2 rush = q * uRush * edge * 0.085 * smoothstep(0.7, 2.2, abs(z - uFocus - 0.2)); vec3 col = vec3(0.0); float sum = 0.0;
      for (int i = 0; i < 20; i++) { float f = (float(i) + hash21(gl_FragCoord.xy * 0.317 + float(i) * 1.7)) / 20.0, t = float(i) * 2.399; vec2 o = vec2(cos(t) / uAspect, sin(t)) * sqrt(f) * blur * 0.0125 - rush * f; float zz = far(uv + o), ok = zz > z - 0.6 || blur > 0.5 ? 1.0 : 0.15; col += textureLod(tScene, uv + o, blur * 1.6 + length(rush) * 14.0).rgb * ok; sum += ok; }
      col /= sum;
      vec3 bloom = vec3(0.0); for (int i = 3; i < 7; i++) bloom += max(textureLod(tScene, uv, float(i)).rgb - 0.62, 0.0); col += bloom * vec3(1.0, 0.80, 0.62) * 0.13;
      col *= 1.0 - wet * smoothstep(0.55, 1.0, w.w) * 0.35; col += wet * smoothstep(0.35, 0.0, length(w.xy - vec2(-0.35, 0.45))) * 0.35;
      // and snow that has not melted yet, in the corners
      float clot = vnoise(p * 7.0 + 3.0) * 0.55 + vnoise(p * 23.0) * 0.3 + vnoise(p * 70.0) * 0.15, stuck = smoothstep(0.60, 0.74, clot * 0.62 + smoothstep(0.42, 0.80, length(q * vec2(1.0, 1.05))) * 0.62 * uWet); col = mix(col, mix(vec3(0.16, 0.22, 0.36), vec3(0.62, 0.62, 0.68), uDay) * (0.85 + 0.35 * clot), stuck * 0.88);
      col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.94); col = col * (1.0 + col * 0.16) / (1.0 + col * 0.36) * 1.18; col = pow(max(col, 0.0), vec3(1.06));
      col *= 1.0 - dot(q, q) * 0.62; col += (hash21(gl_FragCoord.xy * 0.731 + fract(uTime) * 9.0) - 0.5) * 0.035; gl_FragColor = vec4(col, 1.0);
    }`, { mips: true });

  const at = new THREE.Vector3(), to = new THREE.Vector3(); let hx = 0, hz = -1, side = 0, roll = 0, bounce = 0, fresh = true;
  return {
    draw: () => post.draw(),
    update(s, dt, time, mode) {
      if (mode === 'title') fresh = true;
      // lanterns
      const pos = glow.geometry.attributes.position.array, siz = glow.geometry.attributes.aLamp.array, all = glow.geometry.drawRange.count; let n = 0;
      const got = lamps.tail.length;
      for (let i = 0; i < all && n < LAMPN; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], d = Math.hypot(x - camera.position.x, z - camera.position.z); if (d > 170 || z > camera.position.z + 1 || siz[i * 2] <= 0) continue; const ph = siz[i * 2 + 1]; o3.position.set(x, y + Math.sin(time * 1.6 + ph) * 0.08, z); o3.rotation.set(Math.sin(time * 2.3 + ph) * 0.16 + (siz[i * 2] < 1 ? 0.35 : 0), ph, Math.sin(time * 1.9 + ph * 2) * 0.16); o3.scale.setScalar(siz[i * 2] < 1 ? 0.26 : 0.66); o3.updateMatrix(); lm.setMatrixAt(n++, o3.matrix); }
      // and one hung on the frame, as soon as you have one to hang: it swings on its own weight
      if (got && n < LAMPN) { o3.position.set(-0.50, 0.66, 0).applyMatrix4(rider.back.matrixWorld); o3.position.y -= 0.17; const w = 0.22 * Math.sin(time * 3.1) - s.edge * 0.35; o3.rotation.set(0.25 + 0.1 * Math.sin(time * 2.3), 0, w); o3.position.x += w * 0.12; o3.scale.setScalar(0.27); o3.updateMatrix(); lm.setMatrixAt(n++, o3.matrix); }
      lm.count = n; lm.instanceMatrix.needsUpdate = true;
      // lumps
      if (mode === 'play' && s.grounded && s.speed > 4) { rider.edge(s, P, E); owed += (Math.abs(s.edge) * 0.9 + s.spray * 0.8) * s.speed * 26 * dt; for (; owed > 1; owed--) { const q = L[li++ % LUMPS], along = (Math.random() - 0.55) * 1.1, big = Math.random() ** 6; q.x = P.x + Math.sin(s.yaw) * along; q.z = P.z - Math.cos(s.yaw) * along; q.y = height(q.x, q.z) + 0.05; const v = 1.2 + Math.random() * s.speed * 0.17; q.vx = E.x * v * 1.25 + s.vx * 0.66 + (Math.random() - 0.5) * 1.4; q.vy = 0.8 + Math.random() * Math.random() * 4.6; q.vz = E.z * v * 0.4 + s.vz * 0.66 + (Math.random() - 0.5) * 1.4; q.r = 0.003 + 0.007 * Math.random() + big * 0.016; q.t = 0; q.a = Math.random() * 6; q.w = (Math.random() - 0.5) * 24; }
        haze += (Math.abs(s.edge) * 0.9 + s.spray * 0.7) * s.speed * (low ? 8 : 22) * dt; for (; haze > 1; haze--) { const f = Math.random(), a = (f - 0.5) * 1.3, v = 0.8 + Math.random() * s.speed * 0.20, x = P.x + Math.sin(s.yaw) * a, z = P.z - Math.cos(s.yaw) * a, puff = Math.random() < 0.3; sim.emit(x, height(x, z) + 0.08, z, E.x * v * 1.3 + s.vx * 0.6, 0.8 + Math.random() * 4.8, E.z * v * 0.4 + s.vz * 0.6, puff ? 1.0 : 0.7, puff ? 0.26 + Math.random() * 0.42 : 0.024, puff ? 1 : 0); } } else owed = haze = 0;
      for (let i = 0; i < LUMPS; i++) { const q = L[i]; q.t += dt; if (q.t < 2.2) { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const g = height(q.x, q.z) + q.r * 0.3; if (q.y < g) { q.y = g; q.vy *= -0.2; const k = Math.exp(-dt * 7); q.vx *= k; q.vz *= k; q.w *= k; } q.a += q.w * dt; } else q.y = -999; o3.position.set(q.x, q.y, q.z); o3.rotation.set(q.a, q.a * 0.7, i); o3.scale.setScalar(q.r * Math.min(1, (2.2 - q.t) * 2) * Math.max(0, Math.min(1, (Math.hypot(q.x - camera.position.x, q.y - camera.position.y, q.z - camera.position.z) - 1.1) * 1.4))); o3.updateMatrix(); lumps.setMatrixAt(i, o3.matrix); }
      lumps.instanceMatrix.needsUpdate = true;
      // the seat: at the height of a knee, on the inside of the turn, where the snow is not going
      const l = Math.hypot(s.vx, s.vz) || 1, vx = s.speed > 1 ? s.vx / l : 0, vz = s.speed > 1 ? s.vz / l : -1, k = fresh ? 1 : 1 - Math.exp(-dt * 5); hx += (vx - hx) * k; hz += (vz - hz) * k; const m = Math.hypot(hx, hz) || 1, fx = hx / m, fz = hz / m; side += ((s.edge * 1.05) - side) * (fresh ? 1 : 1 - Math.exp(-dt * 2.2)); roll += (s.edge * -0.13 - roll) * (fresh ? 1 : 1 - Math.exp(-dt * 3)); fresh = false;
      const tall = camera.aspect < 0.8, back = tall ? 2.05 : 1.75, rx = -fz, rz = fx; at.set(s.x - fx * back + rx * side, 0, s.z - fz * back + rz * side); bounce += (Math.max(0, s.load - 1) - bounce) * (1 - Math.exp(-dt * 12)); const g = Math.max(height(at.x, at.z) + Math.max(0, deform.at(at.x, at.z)), s.y - 0.9); at.y = Math.max(g + 0.52, s.y + 0.58) - bounce * 0.03 + Math.sin(time * 37) * 0.006 * Math.min(1, s.speed / 20);
      to.set(s.x + fx * 1.6 + rx * side * 0.25, s.y + (tall ? 0.95 : 0.80), s.z + fz * 1.6 + rz * side * 0.25); camera.position.copy(at); camera.fov = (tall ? 66 : 62) + Math.min(10, s.speed * 0.3); camera.up.set(0, 1, 0); camera.lookAt(to); camera.rotateZ(roll); camera.updateProjectionMatrix();
      u.uCam.value.copy(at); dome.position.copy(at); post.u.uFocus.value = at.distanceTo(rider.top); post.u.uRush.value = Math.min(1, s.speed / 24);
    },
  };
}
function vnoise(x, y) { const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }
