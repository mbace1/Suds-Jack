// What the machines are made of. One material does the whole ship: worn paint
// over primer over metal, mirror chrome, castings, rubber, glow. A part says
// which with aMat (rough, metal, kind, how open it is to the sky); everything
// finer than a hand (panel seams, rivets, chips, scratches, dust, the edge of
// a bay cut into the hull) is worked out per pixel in the ship's own metres,
// so it stays sharp with your nose against it.
import * as THREE from 'three';

export const PLAIN = 0, PAINT = 1, CHROME = 2, GLOW = 3, SOFT = 4;

/** Four tiling noises, each spread evenly over 0..1, so a threshold IS a share of the surface. */
let _noise = null;
export function noiseTexture() {
  if (_noise) return _noise;
  const N = 256, out = new Uint8Array(N * N * 4); let s = 9;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) {
    const v = new Float32Array(N * N);
    for (let f = [4, 6, 3, 16][c], a = 1, o = 0; o < 5; o++, f *= 2, a *= [0.62, 0.5, 0.45, 0.8][c]) {
      const fx = c === 3 ? Math.max(1, f >> 3) : f, g = Float32Array.from({ length: f * f }, R);          // the fourth is streaks along x
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = i / N * fx, y = j / N * f, x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, w = y - y0, p = u * u * (3 - 2 * u), q = w * w * (3 - 2 * w);
        const G = (a, b) => g[(b % f) * f + a % fx]; v[j * N + i] += a * ((G(x0, y0) * (1 - p) + G(x0 + 1, y0) * p) * (1 - q) + (G(x0, y0 + 1) * (1 - p) + G(x0 + 1, y0 + 1) * p) * q);
      }
    }
    const I = Uint32Array.from(v, (_, i) => i).sort((a, b) => v[a] - v[b]);
    I.forEach((k, i) => { out[k * 4 + c] = i / (N * N) * 256; });
  }
  const t = _noise = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

const PARS = `
varying vec3 vO, vNo; varying vec4 vMat;
uniform sampler2D tN, tPaint; uniform vec4 uCut[3], uCutB[3]; uniform float uWear, uDust, uNose, uHot, uFlash; uniform vec3 uSand;
float ro = 0.5, me = 0.0, hh = 0.0, open1 = 1.0; vec3 em = vec3(0.0);
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
/** How far outside the bays cut in the skin: rounded boxes, seen from the side or from above. */
float bay(vec3 p, vec3 n) {
  float d = 1.0;
  for (int i = 0; i < 3; i++) { vec4 a = uCut[i], b = uCutB[i]; if (a.z <= 0.0) continue;
    bool top = b.y > 0.5; if (top ? p.y < b.z : abs(p.x) < b.z) continue;
    vec2 q = abs(vec2(p.z, top ? p.x : p.y) - a.xy) - a.zw + b.x; d = min(d, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - b.x); }
  return d;
}
float seam(float d, float w, float px) { return (1.0 - smoothstep(w, w + px, d)) * min(1.0, 2.0 * w / px); }
vec3 bumped(vec3 P, vec3 N, float h) {
  vec3 sx = dFdx(P), sy = dFdy(P), a = cross(sy, N), b = cross(N, sx); float det = dot(sx, a);
  vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b), r = abs(det) * N - g; float l = dot(r, r); return l > 1e-20 ? r * inversesqrt(l) : N;
}`;
const BODY = `
{
  vec3 P = vO, n = normalize(vNo); float k = floor(vMat.z + 0.5), up = n.y; vec3 c = vColor.rgb; ro = vMat.x; me = vMat.y; open1 = clamp(vMat.w, 0.0, 1.0);
  bool top = abs(n.y) > 0.70; vec2 q = top ? P.zx : P.zy; vec3 gx3 = dFdx(P), gy3 = dFdy(P); vec2 gx = top ? gx3.zx : gx3.zy, gy = top ? gy3.zx : gy3.zy; if (abs(n.z) > 0.8) { q = P.xy; gx = gx3.xy; gy = gy3.xy; }
  float px = max(length(gx3) + length(gy3), 1e-5) * 0.8, near = 1.0 - smoothstep(0.004, 0.012, px);
  vec4 A = textureGrad(tN, q * 0.31, gx * 0.31, gy * 0.31), B = textureGrad(tN, q * 1.35 + 0.37, gx * 1.35, gy * 1.35), D = textureGrad(tN, q * vec2(4.1, 5.3), gx * 4.7, gy * 4.7);
  vec3 sand = uSand; float dust = 0.0;
  if (k == 1.0) {
    float d = bay(P, n), fw = max(fwidth(d), 1e-5); diffuseColor.a = clamp(d / fw + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.02) discard;
    if (!gl_FrontFacing) { c = vec3(0.020, 0.018, 0.020); ro = 0.85; me = 0.0; open1 *= 0.35; }
    else {
      vec2 uv = top ? vec2(0.5 - P.z / 10.0, 0.25 - P.x / 10.0) : vec2(0.5 + (P.x > 0.0 ? -P.z : P.z) / 10.0, (P.x > 0.0 ? 0.875 : 0.625) + P.y / 10.0);
      c = textureGrad(tPaint, uv, gx * 0.1, gy * 0.1).rgb;
      // sheets of skin, no two rolled quite alike
      float W = 0.37, row = floor(q.y / W), cell = 0.95 + 0.5 * h1(row * 5.3 + 1.0), z = q.x + h1(row * 17.0 + 2.0) * 0.9, id = h1(floor(z / cell) * 7.1 + row * 3.7);
      float mx = mod(z, cell), my = mod(q.y, W), d1 = min(mx, cell - mx), d2 = min(my, W - my), line = max(seam(d1, 0.0028, px), seam(d2, 0.0028, px));
      line = max(line, seam(abs(d - 0.055), 0.0025, px));
      c *= 0.93 + 0.14 * id; ro = 0.33 + 0.12 * id + 0.12 * (B.g - 0.5);
      vec2 rv = d1 < d2 ? vec2(d1 - 0.022, mod(q.y, 0.062) - 0.031) : vec2(d2 - 0.022, mod(q.x, 0.062) - 0.031); if (d < 0.05) rv = vec2(d - 0.030, mod(P.z + P.y * 0.7, 0.062) - 0.031);
      float riv = (1.0 - smoothstep(0.0045, 0.0045 + px, length(rv))) * near;
      // paint goes first where the sand hits it: the nose, the edges, the seams
      float w = uWear * (0.45 + 1.5 * smoothstep(1.3, 0.0, P.z - uNose) + 2.2 * smoothstep(0.10, 0.0, d) + 0.45 * smoothstep(0.03, 0.0, min(d1, d2)));
      float f = A.r * 0.30 + B.r * 0.42 + D.r * 0.28, cut = 0.5 - 0.42 * (1.0 - 2.0 * w), e = f - cut, bare = 1.0 - smoothstep(-px * 1.5, px * 1.5, e + 0.004), prim = 1.0 - smoothstep(0.0, px * 2.0 + 0.012, e - 0.014);
      c = mix(c, vec3(0.30, 0.095, 0.035) * (0.7 + 0.6 * D.g), prim * 0.9); ro = mix(ro, 0.75, prim);
      vec3 mt = mix(vec3(0.55, 0.54, 0.53), vec3(0.30, 0.13, 0.055), smoothstep(0.62, 0.85, B.b)); c = mix(c, mt, bare); me = mix(0.0, 0.92, bare * smoothstep(0.9, 0.55, B.b)); ro = mix(ro, 0.34 + 0.3 * D.b, bare);
      float lip = 1.0 - smoothstep(0.013, 0.013 + fw, d); c = mix(c, vec3(0.72, 0.71, 0.69), lip); me = mix(me, 1.0, lip); ro = mix(ro, 0.22, lip);
      float run = texture2D(tN, vec2(P.y * 1.2 + P.x, P.z * 0.9) + 0.2).a; if (!top) c *= 1.0 - 0.30 * smoothstep(0.72, 1.0, run) * (1.0 - bare);           // rust and oil run down
      c *= 1.0 - 0.80 * line; c *= 1.0 - 0.35 * riv * step(0.35, length(rv) / 0.0045);
      hh = -0.0022 * line * near + 0.0011 * riv - 0.0006 * bare * near + 0.0045 * (A.b - 0.5) * 0.55;               // seams, rivets, and skin that is never quite flat
      dust = 0.9 * smoothstep(0.35, 1.0, A.g * 0.6 + D.r * 0.18 + 0.30 * up - 0.25 * P.y + 0.06 * P.z);
      c = mix(c, vec3(1.0), uFlash);
    }
  } else if (k == 2.0) {
    ro += 0.10 * smoothstep(0.55, 1.0, B.g) + 0.05 * D.a; c *= 0.94 + 0.08 * A.r; hh = 0.0022 * (A.b - 0.5);
    float smear = smoothstep(0.70, 1.0, A.g); c = mix(c, c * vec3(0.80, 0.70, 0.58), smear * 0.5); ro += smear * 0.12;
    dust = 0.35 * smoothstep(0.55, 1.0, A.g * 0.7 + 0.3 * up);
  } else if (k == 3.0) { em = c * uHot * (0.45 + 0.9 * B.r * B.r); c = vec3(0.02); }
  else if (k == 4.0) { c *= 0.75 + 0.5 * B.r; hh = 0.0012 * (D.g - 0.5) * near; dust = 0.5 * smoothstep(0.4, 1.0, A.g * 0.7 + 0.35 * up); }
  else { float oil = smoothstep(0.35, 0.95, B.r * 0.6 + A.b * 0.4); c *= 1.0 - 0.45 * oil; ro += 0.18 * (D.g - 0.5) + 0.10 * oil; hh = 0.0008 * (D.r - 0.5) * near; dust = 0.55 * smoothstep(0.45, 1.0, A.g * 0.6 + 0.3 * up + 0.1); }
  dust *= uDust; c = mix(c, sand, dust); ro = mix(ro, 0.92, dust); me *= 1.0 - dust;
  open1 *= mix(1.0, 0.55 + 0.45 * smoothstep(-0.6, 0.3, P.y), step(up, 0.2));                                      // it stands in its own shade
  diffuseColor.rgb = max(c, 0.0); ro = clamp(ro, 0.045, 1.0); me = clamp(me, 0.0, 1.0);
}`;
// the body gives: wings lift at the tips, a plank bends along its length
const VPARS = 'attribute vec4 aMat; varying vec3 vO, vNo; varying vec4 vMat; uniform vec4 uBend;';
const BEND = `
  vO = position; vNo = normal; vMat = aMat;
  { float s = position.x > 0.0 ? uBend.y : uBend.x, a = max(abs(position.x) - 0.55, 0.0), zz = position.z + 0.2; transformed.y += s * a * a * 0.5 + uBend.z * zz * zz * 0.05 + uBend.w * position.x * zz * 0.10; }`;

const box0 = () => [0, 1, 2].map(() => new THREE.Vector4());
export function shipUniforms(env) {
  return { tN: { value: noiseTexture() }, tPaint: { value: null }, uCut: { value: box0() }, uCutB: { value: box0() }, uWear: { value: 0.13 }, uDust: { value: 0.75 }, uNose: { value: -4 }, uHot: { value: 1 }, uFlash: { value: 0 }, uBend: { value: new THREE.Vector4() }, uSand: { value: new THREE.Color(0.50, 0.42, 0.35) } };
}
export function shipMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true });
  m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VPARS).replace('#include <begin_vertex>', '#include <begin_vertex>' + BEND);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <color_fragment>', BODY)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ro;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = me;')
      .replace('#include <normal_fragment_maps>', 'normal = bumped(-vViewPosition, normal, hh);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += em;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= open1; reflectedLight.indirectSpecular *= clamp(open1 * 1.15 - 0.08, 0.0, 1.0); reflectedLight.directDiffuse *= 0.45 + 0.55 * open1; reflectedLight.directSpecular *= smoothstep(0.1, 0.6, open1);');
  };
  m.customProgramCacheKey = () => 'powder-ship-1';
  return m;
}

/** Canopy glass: what it reflects is added, what is behind it is barely dimmed, and toward the sun every scratch lights up. */
export function glassMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0a0d10, roughness: 0.04, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const X = m.userData.u = { tN: U.tN, uSunV: { value: new THREE.Vector3(0, 0, -1) }, uSunC: { value: new THREE.Color() }, uIn: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, X);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform sampler2D tN; uniform vec3 uSunV, uSunC; uniform float uIn;')
      .replace('#include <opaque_fragment>', `
        vec2 g = vec2(vO.z, vO.x * 0.7 + vO.y); vec4 a = texture2D(tN, g * 0.9), b = texture2D(tN, g * 5.0), c = texture2D(tN, vec2(g.y * 2.0, g.x * 0.4));
        float film = 0.30 * a.g * a.g + 0.5 * smoothstep(0.86, 1.0, b.r) + 0.55 * smoothstep(0.93, 1.0, c.a) + 0.6 * smoothstep(0.35, 0.0, vO.y) * a.r;
        float to = max(dot(normalize(-vViewPosition), uSunV), 0.0); vec3 lit = uSunC * film * (0.006 + 0.05 * pow(to, 6.0) + 0.35 * pow(to, 90.0));
        gl_FragColor = vec4(totalSpecular * mix(1.0, 0.45, uIn) + lit, clamp(0.10 + 0.10 * film, 0.0, 0.5));`);
  };
  m.customProgramCacheKey = () => 'powder-glass-1';
  return m;
}

// ------------------------------------------------------------- the paint shop
// One sheet a ship, 10 m long: right flank, left flank, and the deck from above.
export const SCHEMES = [
  { name: 'cream', a: '#e6d9a6', b: '#22456e', c: '#a5401f', num: '#1f3f6b', style: 'deck' },
  { name: 'green', a: '#123c2c', b: '#d9d2bd', c: '#e2ddcf', num: '#eee8d8', style: 'flake' },
  { name: 'gold', a: '#dba53c', b: '#ece0b4', c: '#7c2c12', num: '#17130f', style: 'belly' },
  { name: 'violet', a: '#e9e0c4', b: '#3b2547', c: '#d98a2b', num: '#3b2547', style: 'half' },
  { name: 'maroon', a: '#dcd9d2', b: '#6a1420', c: '#22232a', num: '#6a1420', style: 'half' },
  { name: 'slate', a: '#4a6472', b: '#d8d3c4', c: '#d4581e', num: '#f0eadb', style: 'deck' },
];
export function livery(S, number, size = 2048) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), k = size / 1000, H = size;      // k: pixels a centimetre
  let s = number * 97 + 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = S.a; g.fillRect(0, 0, size, size);
  const views = [[H * 0.125, -1, 0], [H * 0.375, 1, 0], [H * 0.75, -1, 1]];
  const F = 'Arial Narrow, Helvetica Neue, Arial, sans-serif';
  for (const [cy, dir, top] of views) {
    // x is forward on the right flank (nose to the right) and aft on the left; y is up. Centimetres.
    g.save(); g.beginPath(); g.rect(0, cy - (top ? 250 : 125) * k, size, (top ? 500 : 250) * k); g.clip(); g.setTransform(k, 0, 0, k, size / 2, cy);
    const X = z => dir * z * 100;                                   // a z in metres, on this sheet
    const rag = (yb, h, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(-500, h); for (let x = -500; x <= 500; x += 3) g.lineTo(x, yb + (R() - 0.5) * 5 + (R() < 0.08 ? (R() - 0.3) * 26 : 0)); g.lineTo(500, h); g.fill(); for (let i = 0; i < 150; i++) { g.beginPath(); g.ellipse(-500 + R() * 1000, yb - R() * R() * 26, 1 + R() * 5, 1 + R() * 2.4, 0, 0, 7); g.fill(); } };
    if (S.style === 'half' && !top) rag(6, 200, S.b);
    if (S.style === 'belly' && !top) rag(-2, 200, S.c);
    if (S.style === 'flake') { g.fillStyle = S.b; for (let i = 0; i < 26; i++) { const x = -480 + R() * 960, y = (R() - 0.5) * (top ? 260 : 120), r = 5 + R() * 22; g.beginPath(); for (let a = 0; a < 6.28; a += 0.35) g.lineTo(x + Math.cos(a) * r * (0.6 + R() * 0.8), y + Math.sin(a) * r * 0.55 * (0.5 + R() * 0.8)); g.fill(); } }
    if (S.style === 'deck' && top) { g.fillStyle = S.b; g.fillRect(-500, -7, 1000, 14); g.fillRect(-500, -12, 1000, 1.6); g.fillRect(-500, 10.4, 1000, 1.6); }
    if (S.style === 'deck' && !top) { g.fillStyle = S.b; g.fillRect(-500, 14, 1000, 3); }
    // a coloured nose, worn back
    g.fillStyle = S.c; const n0 = X(-3.55); g.beginPath(); g.moveTo(n0, -250); for (let y = -250; y <= 250; y += 5) g.lineTo(n0 + (R() - 0.5) * 7, y); g.lineTo(X(-5), 250); g.lineTo(X(-5), -250); g.fill();
    // the number, in a disc on the flanks, and big on the deck, read from behind
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const disc = (x, y, r, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#efe9da'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.lineWidth = r * 0.10; g.strokeStyle = S.num === '#eee8d8' || S.num === '#f0eadb' ? S.c : S.num; g.stroke(); g.fillStyle = '#17130f'; g.font = `800 ${r * 1.25}px ${F}`; g.fillText(number, 0, r * 0.07); g.restore(); };
    if (top) { disc(X(-2.55), 0, 20, Math.PI / 2); g.save(); g.translate(X(0.55), 118); g.rotate(Math.PI / 2); g.fillStyle = S.num; g.font = `800 74px ${F}`; g.fillText(number, 0, 0); g.restore(); }
    else disc(X(-1.98), -4, 21, 0);
    // stencils: the crew's own small print
    g.fillStyle = 'rgba(20,16,18,.85)'; g.font = `700 4.4px ${F}`; g.textAlign = 'left';
    for (const [z, y, t] of top ? [[-1.95, 26, 'NO STEP'], [0.1, -34, 'NO STEP'], [0.9, 30, 'HOT']] : [[-0.55, -13, 'CUT HERE IN EMERGENCY'], [-2.9, 16, 'JACK'], [0.0, 17, 'DRAIN COLD'], [-1.2, 18, `SLED ${number}  EQUATOR CLASS`]]) g.fillText(t, X(z), y);
    g.fillStyle = '#c8231a'; for (const z of [-0.70, 0.35]) { g.beginPath(); g.moveTo(X(z), 10); g.lineTo(X(z) + 7, 10); g.lineTo(X(z) + 3.5, 16); g.fill(); }
    if (!top) { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#15120f' : '#d9a81e'; g.save(); g.translate(X(0.12) + i * 4, -20); g.transform(1, 0, -0.5, 1, 0, 0); g.fillRect(0, 0, 4, 5); g.restore(); } }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.ClampToEdgeWrapping; return t;
}
