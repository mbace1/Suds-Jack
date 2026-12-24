// The river, the bar on both banks, the sky, the camera and the bloom.
// Reads S (DESIGN.md) once a frame and never changes it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANES, MID, LANE_W, K, RISE, PLAYER_DEPTH, WAVES, river, big, heightAt } from './space.js?v=1';

const MAXROWS = 40, BINS = 16, BIN = 8.5, Z_NEAR = 18, Z_FAR = -118, TILE = 12;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// ---------------------------------------------------------------- shared shader text

const SKY = /* glsl */`
uniform vec3 uSky0, uSky1, uSky2, uMoon;
vec3 skyCol(vec3 d){
  float y = d.y;
  vec3 c = mix(uSky2, uSky1, smoothstep(-.03, .15, y));
  c = mix(c, uSky0, smoothstep(.09, .42, y));
  float s = max(dot(normalize(d*vec3(1.,1.6,1.)), normalize(uMoon*vec3(1.,1.6,1.))), 0.);
  c += uSky2 * (pow(s, 22.)*.42 + pow(s, 5.)*.12);
  return c;
}
float hazeAt(float dist){ float f = max(dist-20., 0.)/74.; return 1. - exp(-f*f*1.35); }
`;
const BEND = /* glsl */`
uniform vec2 uBend;
vec2 bendAt(float z){ float d = max(0., -z-8.)/54.; return vec2(uBend.x*15.*d*d, uBend.y*7.*d*d); }
`;
const OUT = /* glsl */`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

// ---------------------------------------------------------------- one tiling noise picture, made once
// r soft clouds, g bubble cells (0 at a cell's middle), b walls between bubbles, a fine grain
function noiseTexture() {
  const N = 256, px = new Uint8Array(N * N * 4);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lattice = {}; const lat = n => lattice[n] ||= Float32Array.from({ length: n * n }, rnd);
  const val = (x, y, n) => {
    const l = lat(n), fx = x * n / N, fy = y * n / N, x0 = fx | 0, y0 = fy | 0; let u = fx - x0, v = fy - y0;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
    return (l[y0 * n + x0] * (1 - u) + l[y0 * n + x1] * u) * (1 - v) + (l[y1 * n + x0] * (1 - u) + l[y1 * n + x1] * u) * v;
  };
  const C = 11, jx = Float32Array.from({ length: C * C }, () => .12 + rnd() * .76), jy = Float32Array.from({ length: C * C }, () => .12 + rnd() * .76);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = x * C / N, cy = y * C / N, ix = cx | 0, iy = cy | 0; let f1 = 9, f2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const q = ((iy + j + C) % C) * C + (ix + i + C) % C, dx = ix + i + jx[q] - cx, dy = iy + j + jy[q] - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    const o = (y * N + x) * 4;
    px[o] = 255 * clamp((val(x, y, 6) * .5 + val(x, y, 13) * .3 + val(x, y, 27) * .2 - .5) * 1.7 + .5, 0, 1);
    px[o + 1] = 255 * clamp(f1 * 1.05, 0, 1); px[o + 2] = 255 * clamp((f2 - f1) * 1.6, 0, 1);
    px[o + 3] = 255 * (val(x, y, 32) * .5 + val(x, y, 64) * .5);
  }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- the bar, in geometry
// Every piece carries its own colour and what it is made of, so one shader and
// one draw call does a whole bottle: m = (own light, glass, takes the tint, running liquid)
function paint(g, col, m) {
  if (g.index) g = g.toNonIndexed();
  const n = g.attributes.position.count, c = new THREE.Color(col), a = new Float32Array(n * 3), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; b.set(m, i * 4); }
  g.setAttribute('aCol', new THREE.BufferAttribute(a, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(b, 4));
  g.deleteAttribute('uv'); return g;
}
const GLASS = [0, 1, 1, 0], SOLID = [0, 0, 0, 0], TINT = [.12, 0, 1, 0], LIT = [.55, 0, 0, 0], NEON = [3, 0, 1, 0], FLOW = [.5, .5, 0, 1];
const lathe = (pts, col, m, seg = 20) => paint(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), col, m);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); return g.translate(x, y, z); };
const ball = (r, x, y, z, col, m, d = 8) => paint(new THREE.SphereGeometry(r, d + 2, d).translate(x, y, z), col, m);
const tube = (pts, r, col, m, closed = false, n = 26) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0)), closed, 'centripetal'), n, r, 6, closed), col, m);
const ring = (r, x, y, w, col = '#fff', m = NEON) => paint(new THREE.TorusGeometry(r, w, 6, 26).translate(x, y, 0), col, m);

function bottleA() {        // long neck
  return mergeGeometries([
    lathe([[0, 0], [2.2, 0], [2.45, .3], [2.5, 1], [2.5, 3.2]], '#fff', GLASS), lathe([[2.56, 3.2], [2.56, 3.7]], '#ff4fa3', LIT),
    lathe([[2.55, 3.7], [2.55, 7.6]], '#fff3dc', [.36, 0, 0, 0]), lathe([[2.56, 7.6], [2.56, 8.1]], '#ff4fa3', LIT),
    lathe([[2.5, 8.1], [2.5, 9.4], [2.3, 10.5], [1.6, 11.9], [1.05, 13], [.92, 14.2]], '#fff', GLASS),
    lathe([[.96, 14.2], [.93, 16]], '#fff3dc', [.36, 0, 0, 0]), lathe([[.9, 16], [.9, 17.2], [1.05, 17.25], [1.05, 17.6]], '#fff', GLASS),
    lathe([[1.22, 17.5], [1.18, 18], [.9, 18.25], [0, 18.3]], '#ffd166', [.25, 0, 0, 0]),
    at(paint(new THREE.CircleGeometry(1.35, 20), '#ff4fa3', LIT), 0, 5.65, 2.62), at(paint(new THREE.CircleGeometry(.95, 20), '#eafcff', LIT), 0, 5.65, 2.66),
    at(paint(new THREE.CircleGeometry(.3, 12), '#0e7fb0', LIT), -.3, 5.9, 2.7),
  ]);
}
function bottleB() {        // broad shoulders, cork
  return mergeGeometries([
    lathe([[0, 0], [2.9, 0], [3.1, .3], [3.15, 2]], '#fff', GLASS), lathe([[3.2, 2], [3.2, 6]], '#1b1038', [.1, 0, 0, 0]),
    lathe([[3.22, 2.3], [3.22, 2.6]], '#ffd166', LIT), lathe([[3.22, 5.4], [3.22, 5.7]], '#ffd166', LIT),
    lathe([[3.15, 6], [3.15, 7.8], [2.9, 8.9], [2, 9.7], [1.1, 10.1], [.95, 10.6], [.95, 12.6], [1.25, 12.7], [1.25, 13.1], [.9, 13.1]], '#fff', GLASS),
    lathe([[.85, 13], [1.02, 14.3], [0, 14.3]], '#d9a066', [.1, 0, 0, 0]),
    at(paint(new THREE.CircleGeometry(1.15, 5), '#ffd166', LIT), 0, 4, 3.27),
  ]);
}
function pint() {
  const foam = [.62, 0, 0, 0], p = [
    lathe([[0, 0], [2.1, 0], [2.2, .7]], '#bfeaff', [.12, 1, 0, 0], 22), lathe([[2.14, .7], [2.6, 4], [2.95, 7.4]], '#ffb52e', [.42, 1, 0, .5], 22),
    lathe([[2.98, 7.3], [3.12, 8.3], [3.3, 9], [3.05, 9.7], [2, 10.1], [0, 10.3]], '#fff6e0', foam, 22),
    tube([[2.5, 2.2], [4.3, 2.5], [4.6, 4.4], [4.2, 6.2], [2.9, 6.6]], .36, '#cfefff', [.15, 1, 0, 0], false, 16)];
  for (let i = 0; i < 9; i++) { const a = i * .7, r = 2.5 + (i % 3) * .25; p.push(ball(.75 + (i % 4) * .17, Math.cos(a) * r, 9.2 + (i % 2) * .35, Math.sin(a) * r, '#fff6e0', foam, 6)); }
  p.push(ball(.5, 1.6, 7.6, 2.6, '#fff6e0', foam, 6), ball(.42, 1.65, 6.7, 2.5, '#fff6e0', foam, 6));
  return mergeGeometries(p);
}
function cocktail() {
  const um = new THREE.ConeGeometry(2, .95, 10, 1, true), p = [
    lathe([[0, 0], [1.9, 0], [1.8, .16], [.3, .4], [.17, 1], [.17, 4.6]], '#dff6ff', [.18, 1, 0, 0], 18),
    lathe([[.2, 4.6], [3.05, 8]], '#fff', [.62, 1, 1, .5], 20), lathe([[3.05, 8], [0, 8.02]], '#fff', [.9, 0, 1, 0], 20),
    lathe([[3.05, 8], [3.7, 8.8], [3.76, 8.8]], '#dff6ff', [.3, 1, 0, 0], 20),
    tube([[-1, 5.8, .3], [.9, 9, .3], [1.9, 11.4, .3], [3.3, 11.9, .3]], .2, '#ff4fa3', [.6, 0, 0, 0], false, 10),
    tube([[.8, 6.6, 0], [-1.7, 10.6, 0]], .07, '#d9a066', SOLID, false, 3), at(paint(um, '#ff7a59', [.45, 0, 0, 0]), -1.75, 10.6, 0, 0, 0, .5),
    ball(.62, 1.5, 8.2, .9, '#ff3b5c', [.4, 0, 0, 0], 8)];
  return mergeGeometries(p);
}
function tap() {            // pours to its own -x; stands 10.4 from the middle, so the beer lands on the lip
  const chrome = [.05, .75, 0, 0], p = [
    lathe([[0, 0], [1.7, 0], [1.6, .5], [.95, .9], [.85, 7.2], [1.15, 7.5], [1.15, 9.6], [.8, 10.2], [0, 10.3]], '#cfd8ee', chrome, 16),
    tube([[0, 8.6], [-1.8, 8.8], [-3, 8.5], [-3.35, 7.6], [-3.35, 6.9]], .46, '#cfd8ee', chrome, false, 14),
    at(paint(new THREE.CylinderGeometry(.42, .2, 3.4, 10), '#fff', TINT), -1.9, 11, 0, 0, 0, .18), ball(.62, -2.2, 12.8, 0, '#fff', [.5, 0, 1, 0], 8),
    lathe([[1.2, 8], [1.2, 9.1]], '#fff', [.8, 0, 1, 0], 16),
    lathe([[.62, 0], [.42, 3], [.36, 7]], '#ffb52e', FLOW, 10).translate(-3.35, 0, 0)];
  for (let i = 0; i < 7; i++) { const a = i * .9; p.push(ball(.55 + (i % 3) * .2, -3.35 + Math.cos(a) * .95, .3 + (i % 2) * .22, Math.sin(a) * .95, '#fffaf0', [.45, 0, 0, 0], 6)); }
  return mergeGeometries(p);
}
function cap() {            // a crown cap lying about, big as a car
  const g = new THREE.CylinderGeometry(1.75, 2.15, .8, 42, 1, true), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + .075 * Math.sign(Math.cos(a * 21)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); }
  g.computeVertexNormals();
  return mergeGeometries([paint(g, '#fff', TINT), lathe([[1.75, .4], [1.5, .58], [0, .62]], '#fff', [.2, 0, 1, 0], 24), lathe([[1.15, .63], [0, .68]], '#fff6e0', [.35, 0, 0, 0], 20), lathe([[.6, .7], [0, .72]], '#160a3a', SOLID, 5)]);
}
const post = x => paint(new THREE.CylinderGeometry(.16, .2, 7.4, 6).translate(x, 3.7, -.3), '#2a1c4a', SOLID);
function signSuds() {
  const S = x => [[1.05, 3.1], [.2, 3.5], [-.75, 3.2], [-.8, 2.3], [0, 1.85], [.8, 1.4], [.8, .45], [-.1, .02], [-1.05, .5]].map(p => [p[0] + x, p[1] + 7.6]);
  const y = 7.6, W = .19;
  return mergeGeometries([post(-3.2), post(3.2), paint(new THREE.BoxGeometry(11.6, 5.2, .25).translate(0, 9.35, -.55), '#140a2c', SOLID),
    tube(S(-4.05), W, '#fff', NEON), tube([[-2.3, y + 3.5], [-2.3, y + 1], [-1.35, y], [-.4, y + 1], [-.4, y + 3.5]], W, '#fff', NEON),
    tube([[.55, y + 3.4], [.55, y + .1], [1.7, y + .35], [2.4, y + 1.75], [1.7, y + 3.15], [.6, y + 3.4]], W, '#fff', NEON), tube(S(4.15), W, '#fff', NEON),
    ring(.5, 5.9, 12.3, .1, '#8ff3ff', [1.9, 0, 0, 0]), ring(.3, 5.2, 13.3, .08, '#8ff3ff', [1.9, 0, 0, 0]), ring(.75, -5.7, 12.4, .1, '#8ff3ff', [1.9, 0, 0, 0])]);
}
function signGlass() {
  const c = [1.9, 0, 0, 0];
  return mergeGeometries([post(0), tube([[-2.6, 13.4], [2.6, 13.4]], .18, '#fff', NEON, false, 2), tube([[-2.6, 13.4], [0, 10.2]], .18, '#fff', NEON, false, 2), tube([[2.6, 13.4], [0, 10.2]], .18, '#fff', NEON, false, 2),
    tube([[0, 10.2], [0, 7.6]], .18, '#fff', NEON, false, 2), tube([[-1.5, 7.6], [1.5, 7.6]], .18, '#fff', NEON, false, 2),
    ring(.55, -.3, 14.9, .13, '#8ff3ff', c), ring(.85, 1.5, 16, .13, '#8ff3ff', c), ring(.38, -1.5, 16.1, .11, '#8ff3ff', c)]);
}
function signArrows() {     // three chevrons, pointing the way you are going
  const p = [post(0)];
  for (let i = 0; i < 3; i++) p.push(tube([[-1.9, 7 + i * 1.7], [0, 8.7 + i * 1.7]], .2, '#fff', NEON, false, 2), tube([[1.9, 7 + i * 1.7], [0, 8.7 + i * 1.7]], .2, '#fff', NEON, false, 2));
  return mergeGeometries(p);
}
const HANG = 13.5, sag = x => 9.4 + 4.4 * (x / HANG) * (x / HANG), BULBS = 15;
function bulbs() {          // a string right across the river, always above your head
  const pts = [], p = []; for (let i = 0; i <= 12; i++) { const x = -HANG + i * HANG / 6; pts.push([x, sag(x)]); }
  p.push(tube(pts, .05, '#2a1c4a', SOLID, false, 24));
  for (let i = 0; i < BULBS; i++) { const x = (i / (BULBS - 1) * 2 - 1) * HANG * .97; p.push(ball(.3, x, sag(x) - .42, 0, i % 3 == 0 ? '#ffd166' : i % 3 == 1 ? '#ffffff' : '#8ff3ff', i % 3 == 1 ? [1.7, 0, 1, 0] : [1.7, 0, 0, 0], 6)); }
  p.push(paint(new THREE.CylinderGeometry(.16, .26, 13.9, 6).translate(-HANG, 6.95, 0), '#2a1c4a', SOLID), paint(new THREE.CylinderGeometry(.16, .26, 13.9, 6).translate(HANG, 6.95, 0), '#2a1c4a', SOLID));
  return mergeGeometries(p);
}

// kind: [make, halo height, halo size, halo strength]
const KINDS = { bottleA: [bottleA, 7, 9, .16], bottleB: [bottleB, 6, 8, .16], pint: [pint, 6, 9, .5], cocktail: [cocktail, 7.4, 7, .5], tap: [tap, 5, 6, .22], cap: [cap, 0, 0, 0],
  suds: [signSuds, 9.4, 11, .75], glass: [signGlass, 12, 8, .6], arrows: [signArrows, 10, 7, .6], bulbs: [bulbs, 0, 0, 0] };
const NEAR = ['pint', 'bottleA', 'tap', 'cap', 'suds', 'cocktail', 'bottleB', 'cap', 'arrows', 'pint', 'tap', 'bottleA', 'cap', 'glass', 'cocktail'];
const BACK = ['bottleA', 'bottleB', 'pint', 'bottleA', 'bottleB', 'cocktail'];
const GLASSES = ['#12b886', '#1f8fff', '#ff5a36', '#9b5cff', '#ff9f1c', '#19c9d6', '#e0315e'], AMBER = '#ffa62b';

// ----------------------------------------------------------------

export function createWorld({ canvas, quality = 'high' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, .3, 900);
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 960, H = 540, low = quality === 'low', composer = null, bloom = null;

  const noise = noiseTexture();
  const rowData = new Float32Array(LANES * MAXROWS), rowTex = new THREE.DataTexture(rowData, LANES, MAXROWS, THREE.RedFormat, THREE.FloatType);
  rowTex.minFilter = rowTex.magFilter = THREE.NearestFilter; rowTex.needsUpdate = true;
  const C = () => ({ value: new THREE.Color() });
  // one set of uniforms, shared by every material
  const U = {
    uSky0: C(), uSky1: C(), uSky2: C(), uDeep: C(), uWater: C(), uFoam: C(), uLine: C(), uGlow: C(), uBubble: C(),
    uMoon: { value: new THREE.Vector3(.2, .15, -1).normalize() }, uBend: { value: new THREE.Vector2() },
    uT: { value: 0 }, uScroll: { value: 0 }, uNoise: { value: noise }, uRows: { value: rowTex }, uRow: { value: new THREE.Vector3(0, .036, 31) },
    uJack: { value: new THREE.Vector4(0, 0, 1, 4) }, uWave: { value: new THREE.Vector2(99, 0) }, uWash: { value: new THREE.Vector3(0, 0, 0) },
    uBank: { value: Array.from({ length: BINS * 2 }, () => new THREE.Vector3()) }, uPx: { value: 1 }, uHalo: { value: 1 }, uBoost: { value: 0 },
  };
  const COLS = [['uSky0', w => w.sky[0]], ['uSky1', w => w.sky[1]], ['uSky2', w => w.sky[2]], ['uDeep', w => w.water[0]], ['uWater', w => w.water[1]], ['uFoam', w => w.foam], ['uLine', w => w.line], ['uGlow', w => w.glow], ['uBubble', w => w.bubble]]
    .map(([k, f]) => ({ v: U[k].value, by: WAVES.map(w => new THREE.Color(f(w))) }));
  const paletteTo = (n, k) => { const i = (Math.max(1, n) - 1) % WAVES.length; for (const c of COLS) c.v.lerp(c.by[i], k); };
  paletteTo(1, 1);
  const mat = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, ...more });
  const add = (m, order = 0) => { m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };

  // ---- sky
  const sky = add(new THREE.Mesh(new THREE.SphereGeometry(700, 32, 24), mat(`varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    `${SKY} varying vec3 vD; uniform sampler2D uNoise; uniform float uT;
    void main(){ vec3 d = normalize(vD), c = skyCol(d);
      vec2 q = vec2(atan(d.x,-d.z)*1.1, d.y*3.2);
      float n = texture2D(uNoise, q*.35+vec2(uT*.0016,0.)).r;
      c += (uSky2*.6+uSky1*.4)*smoothstep(.55,.85,n)*.28*smoothstep(.02,.1,d.y)*(1.-smoothstep(.2,.5,d.y));
      gl_FragColor = vec4(c,1.); ${OUT} }`, { side: THREE.BackSide, depthWrite: false })), -10);

  // ---- lamps far behind: the back bar, out of focus
  {
    const n = 190, p = new Float32Array(n * 3), k = new Float32Array(n * 4); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const shelf = i < 120, a = (r() * 2 - 1) * 1.5, y = shelf ? [.045, .1, .155][i % 3] + r() * .01 : .16 + r() * .5;
      p.set([Math.sin(a) * 600, y * 600, -Math.cos(a) * 600], i * 3); k.set([shelf ? 7 + r() * 17 : 1.5 + r() * 3, r(), r() * 6.3, shelf ? .2 : .8], i * 4);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 4));
    sky.add(add(new THREE.Points(g, mat(`attribute vec4 k; varying vec4 vK; uniform float uPx, uT, uHalo; void main(){ vK = k; vK.w *= (.35+.8*uHalo)*(.75+.25*sin(uT*(.6+k.y)+k.z)); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize = k.x*uPx; }`,
      `varying vec4 vK; uniform vec3 uGlow, uLine, uSky2; void main(){ float r = length(gl_PointCoord-.5)*2.; float a = (1.-smoothstep(.82,1.,r))*(.5+.5*smoothstep(.3,.95,r));
        vec3 c = vK.y<.4 ? uGlow : vK.y<.65 ? uLine : vec3(1.,.72,.3); gl_FragColor = vec4(c*a*vK.w,1.); ${OUT} }`, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), -9));
  }

  // ---- the moon is a soap bubble; so are the little ones adrift over the banks
  const NB = 23, bub = new THREE.InstancedBufferGeometry(), bPos = new Float32Array(NB * 4), bSeed = new Float32Array(NB * 2);
  bub.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); bub.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < NB; i++) { bSeed[i * 2] = i ? Math.random() * 7 : 1.7; bSeed[i * 2 + 1] = i ? 0 : 1; bPos.set([(i & 1 ? 1 : -1) * (9 + Math.random() * 16), 3 + Math.random() * 14, Z_NEAR - Math.random() * 100, .35 + Math.random() * .75], i * 4); }
  const bAttr = new THREE.InstancedBufferAttribute(bPos, 4).setUsage(THREE.DynamicDrawUsage); bub.setAttribute('iP', bAttr); bub.setAttribute('iS', new THREE.InstancedBufferAttribute(bSeed, 2)); bub.instanceCount = NB;
  const bubbles = add(new THREE.Mesh(bub, mat(`attribute vec4 iP; attribute vec2 iS; varying vec2 vP, vS; varying float vF; uniform float uT; ${SKY}
    void main(){ vP = position.xy; vS = iS; float wob = 1.+.03*sin(uT*2.+iS.x*5.)*(1.-iS.y); vec4 m = viewMatrix*vec4(iP.xyz,1.); vF = mix(hazeAt(length(m.xyz)), 0., iS.y); m.xy += position.xy*iP.w*vec2(wob,2.-wob); gl_Position = projectionMatrix*m; }`,
    `varying vec2 vP, vS; varying float vF; uniform sampler2D uNoise; uniform float uT; uniform vec3 uBubble, uGlow, uLine, uFoam, uSky2;
    void main(){ float r = length(vP); if (r > 1.) discard; float z = sqrt(1.-r*r), aa = 1.-smoothstep(.985,1.,r), rim = pow(r,4.5);
      vec2 q = vP/(1.+z); float n = texture2D(uNoise, q*.42+vec2(uT*.006, uT*.011+vS.x)).r;
      float ph = n*7.5 + r*r*4.2 + vP.y*1.6 + uT*.12 + vS.x;
      vec3 film = .56+.44*cos(ph+vec3(0.,2.1,4.2)); film = mix(film, uBubble, .42);
      vec3 c = mix(film, uFoam, .22); float a = rim*.85 + .05 + .16*smoothstep(.5,.8,n)*r;
      float hl = smoothstep(.17,.1,abs(length(vP-vec2(.08,-.06))-.78))*smoothstep(.35,.75,dot(normalize(vP+1e-4),normalize(vec2(-.75,.8))));
      float dot2 = smoothstep(.13,.07,length((vP-vec2(.5,-.52))*vec2(1.,1.2)));
      if (vS.y > .5) { // the moon: a pale body, brightest at the skin
        float bands = smoothstep(.35,.75,n); c = mix(uBubble*.8+.12, film, .5+.2*bands) * (.72+.55*rim); c = mix(c, uSky2, (1.-smoothstep(-1.,-.1,vP.y))*.5); a = .55+.42*rim+.1*bands; hl *= .8; dot2 *= .6; }
      c += (hl+dot2)*1.1*uFoam; a = clamp(a+hl+dot2,0.,1.)*aa*(1.-vF);
      gl_FragColor = vec4(c, a); ${OUT} }`, { transparent: true, depthWrite: false })), -5);
  bubbles.renderOrder = -5;

  // ---- the river: one sheet, its rows locked to the rules' rows so a crest never swims
  const riverMesh = add(new THREE.Mesh(new THREE.BufferGeometry(), mat(`
    ${BEND} ${SKY}
    uniform sampler2D uRows, uNoise; uniform vec3 uRow; uniform float uScroll;
    varying vec3 vW, vN; varying vec4 vL;                 // lane, height 0..1, lip, unbent z
    float cell(int l, int r){ return texelFetch(uRows, ivec2(clamp(l,0,8), clamp(r,0,int(uRow.z)-1)), 0).r; }
    float ht(float l, float u){ l = clamp(l,0.,8.); u = clamp(u,0.,uRow.z-1.); int a = int(floor(l)), b = int(floor(u)); vec2 f = vec2(l-float(a), u-float(b));
      return mix(mix(cell(a,b),cell(a+1,b),f.x), mix(cell(a,b+1),cell(a+1,b+1),f.x), f.y); }
    void main(){ float l = position.x, u = position.z, h = ht(l,u), z = (uRow.x+u*uRow.y-${PLAYER_DEPTH})*${K.toFixed(4)};
      float e = clamp((abs(l-4.)-4.5)/.95, 0., 1.), x = (l-4.)*${LANE_W};
      float n = texture2D(uNoise, vec2(sign(x)*.3, (z-uScroll)/${TILE}.)).r, n2 = texture2D(uNoise, vec2(e*.12+.6, (z-uScroll)*3./${TILE}.)).a;
      float y = mix(h*${RISE}, .18, smoothstep(0.,1.,e)) + sin(3.1416*pow(e,.8))*(.3+.55*n+.35*n2);
      x += sign(x)*e*(n-.4)*.9;
      vec2 b = bendAt(z);
      float dx = (ht(l+.55,u)-ht(l-.55,u))*${RISE}/(1.1*${LANE_W}), dz = (ht(l,u+.55)-ht(l,u-.55))*${RISE}/(1.1*uRow.y*${K.toFixed(4)});
      vN = vec3(-dx - sign(x)*cos(3.1416*e)*step(.001,e)*.8*-1., 1., -dz); vL = vec4(l, h/.64, e, z);
      vW = vec3(x+b.x, y+b.y, z); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`, `
    ${SKY}
    uniform sampler2D uNoise; uniform float uScroll, uT, uBoost; uniform vec3 uDeep, uWater, uFoam, uLine, uGlow; uniform vec4 uJack; uniform vec2 uWave; uniform vec3 uWash; uniform vec3 uBank[${BINS * 2}];
    varying vec3 vW, vN; varying vec4 vL;
    vec3 bank(float side, float z){ float i = clamp((${Z_NEAR}.-z)/${BIN}, 0., ${BINS - 1}.); int a = int(i); int o = side>0. ? ${BINS} : 0; return mix(uBank[o+a], uBank[o+min(a+1,${BINS - 1})], smoothstep(0.,1.,fract(i))); }
    void main(){
      float lane = vL.x, h = vL.y, z = vL.w, wz = (z-uScroll)/${TILE}., wx = (lane-4.)*${LANE_W}/${TILE}.;
      vec3 V = cameraPosition-vW; float dist = length(V); V /= dist;
      vec4 a = texture2D(uNoise, vec2(wx, wz)+vec2(uT*.012,0.)), b = texture2D(uNoise, vec2(wx*2.+.37, wz*2.)+vec2(-uT*.02,uT*.015));
      vec4 st = texture2D(uNoise, vec2(wx*1.7, wz*.33+uT*.01));
      float calm = 1./(1.+dist*.035);
      vec3 N = normalize(vN + vec3((a.r-.5)*.55+(b.r-.5)*.5, 0., (b.a-.5)*.5+(a.r-.5)*.35)*calm);
      float ndv = max(dot(N,V),0.), fr = pow(1.-ndv, 3.);
      // body: deep in the troughs, bright where the water stands up and light comes through
      float up = smoothstep(.05,.75,h), crest = smoothstep(.52,.63,h), inn = smoothstep(.63,.72,h);
      vec3 c = mix(uDeep, uWater, .22+.78*up); c += uWater*(.55*up*up + .25*max(dot(N, normalize(vec3(0.,.35,1.))),0.));
      // what it mirrors: the sky, the neon on both banks, the moon's path
      vec3 R = reflect(-V,N); R.y = abs(R.y)+.015; vec3 rc = skyCol(normalize(R))*.85;
      float sd = R.x>0. ? 1. : -1., tt = (sd*9.-(lane-4.)*${LANE_W})/(R.x+sd*.02), hy = R.y*tt;
      vec3 nb = bank(sd, z+R.z*tt); nb = mix(nb, dot(nb, vec3(.35))*(uWater*1.5+uLine*.35), .72)*exp(-hy*.13)*smoothstep(0.,.10,abs(R.x));
      c = mix(c, uWater*1.42+uLine*.07, crest*.85); c = mix(c, rc, clamp(.05+.75*fr,0.,.66)*(1.-.55*crest)); c += nb*(.18+1.1*fr);
      float gl = (1.-crest*.7)*pow(max(dot(normalize(R*vec3(1.,.45,1.)), normalize(uMoon*vec3(1.,.45,1.))),0.), 90.); c += (uSky2*.6+uFoam*.4)*gl*(.35+1.6*smoothstep(.5,.8,b.a));
      // the web: a line between every two lanes, a fainter one across each row
      float fl = fwidth(lane), dl = abs(fract(lane)-.5), ln = (1.-smoothstep(.018, .018+fl*1.6, dl))*min(1., .07/fl)*step(vL.z,.0);
      float mine = 1.-smoothstep(.40,.56,abs(lane-uJack.w)); float edge = 1.-smoothstep(.03,.03+fl*1.6, abs(abs(lane-uJack.w)-.5));
      float ahead = smoothstep(3.,-2.,z)*exp(min(z,0.)*.045);
      // foam: each source asks for an amount, the bubble cells decide where it shows
      float cells = a.g*.62+b.g*.38;
      float rimw = crest*(1.-inn), slope = clamp(length(vN.xz)*1.3,0.,1.);
      float amt = crest*(.40+.55*rimw) + smoothstep(.36,.6,h)*.22;
      amt = max(amt, smoothstep(.0,.35,vL.z)*1.3 + smoothstep(.55,.0,4.5-abs(lane-4.))*.42*step(vL.z,0.));
      float web = (1.-smoothstep(.05,.20,a.b))*smoothstep(.34,.7,st.r)*.85;
      float streak = smoothstep(.70,.80,st.r+.10*uBoost)*.55;
      amt = max(amt, streak);
      float w1 = exp(-pow((z-uWave.x)/5.,2.))*uWave.y; vec2 jd = vec2((lane-4.)*${LANE_W}-uJack.x, z-uJack.y); float rr = length(jd);
      amt += w1*1.4 + exp(-pow((rr-uWash.x)/1.7,2.))*uWash.y*1.5 + smoothstep(uWash.x,uWash.x-14.,rr)*uWash.y*.35;
      float wk = abs(abs(jd.x)-(.32+max(jd.y,0.)*.27)); amt += (1.-smoothstep(.08,.42+jd.y*.05,wk))*smoothstep(-.35,.25,jd.y)*exp(-max(jd.y,0.)*.2)*.95*uJack.z;
      float foam = smoothstep(cells-.10, cells+.13, amt*1.08-.08);
      foam = max(foam, web*(.30+.45*up)*(1.-smoothstep(18.,46.,dist)));
      float lit = .74+.26*max(dot(N, normalize(vec3(uMoon.x,.9,.35))),0.) - .26*smoothstep(.2,.7,cells)*foam;
      vec3 fc = mix(uWater*1.5+uFoam*.30, uFoam*1.0, smoothstep(.50,.86,lit)) + uSky2*.03; fc = mix(fc, uWater*1.3+.1, .30*(1.-crest)*(1.-smoothstep(0.,.3,vL.z)));
      float ringed = smoothstep(.44,.54,h)*(1.-smoothstep(.56,.66,h));
      c += uLine*ringed*.55;
      c = mix(c, fc, foam*(1.-.80*inn*(1.-clamp(w1+uWash.y,0.,1.))));
      // chevrons on the ramps: up here, and you fly
      float lx = abs(fract(lane+.5)-.5), cv = fract(-(z-uScroll)*.17 + lx*.95 - uT*.7), chev = smoothstep(.0,.03,cv)*(1.-smoothstep(.17,.20,cv))*(1.-smoothstep(.30,.34,lx))*smoothstep(.66,.72,h)*(1.-smoothstep(26.,50.,dist))*step(vL.z,0.);
      c = mix(c, uFoam*1.08, chev*.92);
      c = mix(c, uLine*1.25, ln*.5*(1.-.55*foam)); c = mix(c, uLine*1.1, (mine*.30+edge*.95)*ahead);
      c = mix(c, skyCol(normalize(-V*vec3(1.,0.,1.)+vec3(0.,.055,0.))), hazeAt(dist)*.96);
      gl_FragColor = vec4(c,1.); ${OUT} }`, { side: THREE.DoubleSide })));
  function buildRiver() {
    const ls = [], us = [-22, -15, -10, -6, -4, -2.5, -1.2], sx = low ? 2 : 3, sz = low ? 2 : 3;
    for (const e of [0, .25, .5, .75, 1]) ls.push(-.5 - .95 * (1 - e)); ls.push(-.25);
    for (let i = 0; i <= 8 * sx; i++) ls.push(i / sx); ls.push(8.25); for (const e of [0, .25, .5, .75, 1]) ls.push(8.5 + .95 * e);
    for (let i = 0; i <= 30 * sz; i++) us.push(i / sz); us.push(31.5, 33, 35);
    const p = new Float32Array(ls.length * us.length * 3), ix = []; let o = 0;
    for (const u of us) for (const l of ls) { p[o++] = l; p[o++] = 0; p[o++] = u; }
    for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < ls.length - 1; i++) { const a = j * ls.length + i, b = a + ls.length; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    riverMesh.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); riverMesh.geometry = g;
  }

  // ---- the counter the river runs along: dark varnish with the lights lying in it
  {
    const p = [], ix = [], xs = [6.6, 9, 12, 18, 30, 60, 130], zs = []; for (let i = 0; i <= 26; i++) zs.push(20 - i * 6.2);
    for (const s of [-1, 1]) for (const z of zs) for (const x of xs) p.push(s * x, 0, z);
    const n = xs.length; for (let s = 0; s < 2; s++) for (let j = 0; j < 26; j++) for (let i = 0; i < n - 1; i++) { const a = s * n * 27 + j * n + i; ix.push(a, a + n, a + 1, a + n, a + n + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    add(new THREE.Mesh(g, mat(`${BEND} varying vec3 vW; varying vec2 vQ; void main(){ vQ = position.xz; vec2 b = bendAt(position.z); vW = vec3(position.x+b.x, .16+b.y, position.z); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      `${SKY} varying vec3 vW; varying vec2 vQ; uniform sampler2D uNoise; uniform float uScroll; uniform vec3 uDeep, uGlow, uFoam; uniform vec3 uBank[${BINS * 2}];
      void main(){ vec3 V = cameraPosition-vW; float dist = length(V); V /= dist; float wz = vQ.y-uScroll, ax = abs(vQ.x);
        float pl = floor((ax+.6)/2.4), g = texture2D(uNoise, vec2(ax*.11, wz/${TILE * 4}.+pl*.37)).r, seam = smoothstep(.0,.03+dist*.0015,abs(fract((ax+.6)/2.4)-.5)*-1.+.5);
        vec3 wood = mix(uSky0*.7+vec3(.05,.012,.02), uSky1*.32+vec3(.10,.03,.03), g*.8)*(.35+.65*seam);
        float fr = pow(1.-max(V.y,0.), 4.); vec3 R = normalize(vec3(-V.x+(g-.5)*.12, V.y, -V.z));
        float i = clamp((${Z_NEAR}.-vQ.y)/${BIN}, 0., ${BINS - 1}.); int a = int(i), o = vQ.x>0. ? ${BINS} : 0; vec3 nb = mix(uBank[o+a], uBank[o+min(a+1,${BINS - 1})], smoothstep(0.,1.,fract(i)));
        vec3 c = wood + skyCol(R)*fr*.5 + nb*(.55*exp(-abs(ax-10.)*.16))*(.6+.6*g);
        float sud = texture2D(uNoise, vec2(ax, wz)/${TILE}.).g; c = mix(c, uFoam*.8, smoothstep(.09,.0,sud-.34*smoothstep(9.4,6.6,ax)+.04)*.8*smoothstep(10.,8.,ax));
        c = mix(c, skyCol(normalize(-V*vec3(1.,0.,1.)+vec3(0.,.055,0.))), hazeAt(dist)*.96);
        gl_FragColor = vec4(c,1.); ${OUT} }`, { side: THREE.DoubleSide })));
  }

  // ---- everything standing on it
  const propMat = mat(`attribute vec3 aCol; attribute vec4 aMat; varying vec3 vC, vN, vW, vO; varying vec4 vM; varying vec3 vI;
    void main(){ vC = aCol; vM = aMat; vO = position; vI = instanceColor; vec4 w = instanceMatrix*vec4(position,1.); vW = w.xyz; vN = mat3(instanceMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*w; }`,
    `${SKY} varying vec3 vC, vN, vW, vO; varying vec4 vM; varying vec3 vI; uniform sampler2D uNoise; uniform float uT; uniform vec3 uLine, uGlow, uFoam;
    void main(){ vec3 V = cameraPosition-vW; float dist = length(V); V /= dist; vec3 N = normalize(vN); if (dot(N,V)<0.) N = -N; float ndv = dot(N,V);
      float dim = min(1., max(vI.r,max(vI.g,vI.b))*4.); vec3 base = mix(vC*dim, vC*vI, vM.z); float an = atan(vO.x,vO.z);
      vec3 key = normalize(vec3(uMoon.x, .55, -.55)); float dif = .5+.5*dot(N,key), low = exp(-max(vW.y,0.)*.22), side = max(-N.x*sign(vW.x),0.);
      vec3 solid = base*(.16+.42*dif) + base*uSky2*.35*dif + (uGlow*.22+uLine*.16)*low*side*dim;
      // glass: the light is inside it, so it is brightest where you look straight through
      float th = pow(ndv, 1.4), foot = .62+.62*exp(-vO.y*.17); vec3 glass = mix(base*base*.22+uSky0*.25*dim, base*(.66+.34*th), th)*foot + uGlow*.16*low*side*dim;
      float bb = texture2D(uNoise, vec2(an*.95, vO.y*.16-uT*.16)).g; glass += base*step(.4,vM.w)*(1.-smoothstep(.10,.17,bb))*.9;
      vec3 c = mix(solid, glass, vM.y);
      if (vM.w > .9) { float f = texture2D(uNoise, vec2(an*.6, vO.y*.07+uT*.55)).r; c = base*(.65+.75*f) + uFoam*smoothstep(.62,.8,f)*.7; }
      c += base*vM.x*(vM.x>1. ? .75+.5*ndv*ndv : .9); if (vM.x > 1.) c += vec3(.5)*pow(ndv,4.);
      // two hard shines and a lit edge, which is what says glass from across a room
      vec3 vr = normalize(cross(vec3(0.,1.,0.),V)); float s = dot(N,vr); float sh = smoothstep(.09,.05,abs(s+.62))+.5*smoothstep(.04,.02,abs(s+.42)); sh *= .35+.65*step(.001,abs(vM.y));
      float rim = pow(1.-ndv, 3.2); c += (mix(uSky2, uLine, step(0.,s))*rim*(.35+.75*vM.y) + uFoam*sh*.55*vM.y + uFoam*sh*.10)*dim*(1.-step(1.,vM.x));
      c = mix(c, skyCol(normalize(-V*vec3(1.,step(0.,-V.y),1.)+vec3(0.,.055,0.))), hazeAt(dist)*.93);
      gl_FragColor = vec4(c,1.); ${OUT} }`, { side: THREE.DoubleSide });
  const CAP = 64, meshes = {}; const names = Object.keys(KINDS);
  for (const k of names) {
    const m = new THREE.InstancedMesh(KINDS[k][0](), propMat, CAP); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3).setUsage(THREE.DynamicDrawUsage); m.count = 0; meshes[k] = add(m, 1);
  }
  const HALOS = 90, haloG = new THREE.InstancedBufferGeometry(), hP = new Float32Array(HALOS * 4), hC = new Float32Array(HALOS * 3);
  haloG.setAttribute('position', bub.attributes.position); haloG.setIndex(bub.index);
  const hPA = new THREE.InstancedBufferAttribute(hP, 4).setUsage(THREE.DynamicDrawUsage), hCA = new THREE.InstancedBufferAttribute(hC, 3).setUsage(THREE.DynamicDrawUsage); haloG.setAttribute('iP', hPA); haloG.setAttribute('iC', hCA); haloG.instanceCount = 0;
  add(new THREE.Mesh(haloG, mat(`attribute vec4 iP; attribute vec3 iC; varying vec3 vC; varying vec2 vP; ${SKY} void main(){ vP = position.xy; vec4 m = viewMatrix*vec4(iP.xyz,1.); vC = iC*(1.-hazeAt(length(m.xyz)))*smoothstep(4.,14.,-m.z); m.xy += position.xy*iP.w; gl_Position = projectionMatrix*m; }`,
    `varying vec3 vC; varying vec2 vP; uniform float uHalo; void main(){ float r = max(1.-length(vP),0.); gl_FragColor = vec4(vC*r*r*uHalo,1.); ${OUT} }`, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 5);

  // a slot is one thing standing on the bar; when it has gone past it comes back as something else
  const slots = [], tmpC = new THREE.Color();
  let deal = [0, 7];
  function dress(s) {
    const r = Math.random;
    if (s.row === 0) { const i = s.side > 0 ? 1 : 0; s.kind = NEAR[(deal[i]++) % NEAR.length]; }
    else if (s.row < 3) s.kind = BACK[(r() * BACK.length) | 0]; else s.kind = 'bulbs';
    s.rot = r() * 6.28; s.y = .1; s.tilt = 0;
    const neon = s.kind === 'suds' || s.kind === 'glass' || s.kind === 'arrows';
    if (s.row === 0) {
      s.size = .8 + r() * .35; s.x = s.side * (10.4 + r() * 1.2);
      if (s.kind === 'cap') { s.size = .85 + r() * .3; s.x = s.side * (9.5 + r()); s.tilt = -s.side * (.25 + r() * .5); s.y = .95; }
      if (s.kind === 'tap') { s.size = 1; s.x = s.side * 10.5; s.rot = s.side > 0 ? 0 : Math.PI; }
      if (s.kind === 'cocktail') s.size = .95 + r() * .25;
      if (neon) { s.size = s.kind === 'suds' ? 1.05 : .95; s.x = s.side * (s.kind === 'suds' ? 13.4 : 10.8); s.rot = -s.side * .36; }
      if (s.kind === 'pint') s.rot = s.side > 0 ? -.6 : Math.PI + .6;
    } else if (s.row === 1) { s.size = 1.05 + r() * .5; s.x = s.side * (18 + r() * 5); }
    else if (s.row === 2) { s.size = 1.7 + r() * 1.3; s.x = s.side * (32 + r() * 26); }
    else { s.size = 1; s.x = 0; s.rot = 0; }
    if ((s.kind === 'bottleA' || s.kind === 'bottleB') && s.row < 2) s.rot = -s.side * (.25 + r() * .4);
    tmpC.set(GLASSES[(r() * GLASSES.length) | 0]); if (s.kind === 'pint') tmpC.set(AMBER); s.neon = neon ? 1 + ((r() * 2) | 0) : s.kind === 'bulbs' ? 1 : 0;
    const k = s.row === 1 ? .62 : s.row === 2 ? .14 : 1; s.r = tmpC.r * k; s.g = tmpC.g * k; s.b = tmpC.b * k;
  }
  function buildSlots() {
    slots.length = 0; const span = Z_NEAR - Z_FAR;
    for (const [row, gap] of low ? [[0, 9.7], [1, 17], [2, 27], [3, 34]] : [[0, 9.7], [1, 11.3], [2, 15.1], [3, 34]])
      for (const side of row === 3 ? [1] : [-1, 1]) { const n = Math.round(span / gap); for (let i = 0; i < n; i++) { const s = { row, side, z: Z_NEAR - (i + (side > 0 ? .5 : 0) + (row ? Math.random() * .35 : 0)) * span / n }; dress(s); slots.push(s); } }
  }
  const bends = z => { const d = Math.max(0, -z - 8) / 54; return d * d; };
  function fillProps(move, dt, t) {
    for (const k of names) meshes[k].count = 0;
    const banks = U.uBank.value; for (let i = 0; i < banks.length; i++) banks[i].set(0, 0, 0);
    let h = 0; const g = U.uGlow.value, l = U.uLine.value, span = Z_NEAR - Z_FAR;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i]; if (s.row === 3) s.size = camera.aspect < 1 ? 1.75 : 1; s.z += move; if (s.z > Z_NEAR) { s.z -= span; dress(s); }
      const m = meshes[s.kind], n = m.count; if (n >= CAP || (s.row === 3 && s.z > -14 && camera.aspect < 1)) continue; // on a phone the last string would cross the score
      m.count++;
      const b = bends(s.z), near = clamp((s.z + 15) / 12, 0, 1), x = s.x + s.side * (s.row === 3 ? 0 : 3.4 * near * near) + river.bend * 15 * b, y = s.y + river.rise * 7 * b + (s.row === 3 ? big.fly * 9 : 0), a = m.instanceMatrix.array, o = n * 16, c = Math.cos(s.rot) * s.size, q = Math.sin(s.rot) * s.size, ct = Math.cos(s.tilt), st = Math.sin(s.tilt);
      a[o] = ct * c; a[o + 1] = st * c; a[o + 2] = -q; a[o + 3] = 0; a[o + 4] = -st * s.size; a[o + 5] = ct * s.size; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = ct * q; a[o + 9] = st * q; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = s.z; a[o + 15] = 1;
      let r = s.r, gg = s.g, bb = s.b; if (s.neon) { const p = s.neon === 1 ? g : l; r = p.r; gg = p.g; bb = p.b; if (s.row === 0 && Math.sin(t * 17 + i * 9) * Math.sin(t * 2.3 + i) > .93) { r *= .35; gg *= .35; bb *= .35; } }
      const ca = m.instanceColor.array; ca[n * 3] = r; ca[n * 3 + 1] = gg; ca[n * 3 + 2] = bb;
      const K_ = KINDS[s.kind], hs = K_[3] * (s.row === 1 ? .5 : 1); if (hs && s.row < 2 && h < HALOS) { const j = h * 4; hP[j] = x; hP[j + 1] = y + K_[1] * s.size; hP[j + 2] = s.z - 2.4; hP[j + 3] = K_[2] * s.size; hC[h * 3] = r * hs; hC[h * 3 + 1] = gg * hs; hC[h * 3 + 2] = bb * hs; h++; }
      if (s.row === 0) { const f = clamp((Z_NEAR - s.z) / BIN, 0, BINS - 1.001), i0 = f | 0, w = f - i0, e = .25 + hs * 1.3, o2 = s.side > 0 ? BINS : 0; const A = banks[o2 + i0], B = banks[o2 + i0 + 1]; A.x += r * e * (1 - w); A.y += gg * e * (1 - w); A.z += bb * e * (1 - w); B.x += r * e * w; B.y += gg * e * w; B.z += bb * e * w; }
    }
    for (const k of names) { meshes[k].instanceMatrix.needsUpdate = true; meshes[k].instanceColor.needsUpdate = true; meshes[k].visible = meshes[k].count > 0; }
    haloG.instanceCount = h; hPA.needsUpdate = hCA.needsUpdate = true;
  }

  // ---- lights, for whatever in the cast wants them
  const hemi = new THREE.HemisphereLight(0xffffff, 0x223355, 1.5), key = new THREE.DirectionalLight(0xffffff, 2.2), back = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(-3, 7, 6); back.position.set(4, 5, -9); scene.add(hemi, key, back, key.target, back.target);
  scene.fog = new THREE.Fog(0xffffff, 26, 105);

  // ---------------------------------------------------------------- each frame

  let camX = 0, lean = 0, lift = 0, fov = 60, shake = 0, kick = 0, dip = 0, waveNow = 0, flash = 0, washR = 0, washA = 0, ground = 0, yaw = 0, warm = 0, lastTravel = null, flashZ = 0, face = -1, air = 0, waveWas = 0;

  // Asking twice for the same punch in one frame is the same as asking once.
  function punch(kind) {
    if (kind === 'hurt' || kind === 'over') shake = 1;
    else if (kind === 'collect' || kind === 'lit' || kind === 'near') kick = Math.max(kick, kind === 'lit' ? .8 : .4);
    else if (kind === 'boost' || kind === 'peakjump') kick = 1.3;
    else if (kind === 'land') dip = Math.max(dip, .45); else if (kind === 'stomp') { dip = 1; shake = Math.max(shake, .3); }
    else if (kind === 'wash') { washR = 0; washA = 1; dip = 1; shake = Math.max(shake, .35); }
    else if (kind === 'wave' || kind === 'start') { flash = 1; flashZ = -80; }
  }

  function update(S) {
    const dt = Math.min(S.dt || 0, .05), p = S.player, t = S.t || 0, tall = camera.aspect < 1;
    if (S.events) for (let i = 0; i < S.events.length; i++) punch(S.events[i].type);
    // colours
    if (!waveNow) { paletteTo(S.wave, 1); waveNow = S.wave; } else if (waveNow !== S.wave) { waveNow = S.wave; warm = 1.6; punch('wave'); }
    if (warm > 0) { warm -= dt; paletteTo(waveNow, warm <= 0 ? 1 : ease(3.4, dt)); }
    scene.fog.color.copy(U.uSky2.value).lerp(U.uSky1.value, .25); hemi.color.copy(U.uSky2.value).lerp(U.uFoam.value, .6); hemi.groundColor.copy(U.uWater.value); key.color.copy(U.uFoam.value); back.color.copy(U.uSky2.value).lerp(U.uFoam.value, .3);
    // the big one: where the wall stands, and whether it has thrown him
    if (S.mode !== 'play' || p.onGround) air = 0; else if (S.wave !== waveWas) air = 1; waveWas = S.wave;
    big.fly += (air - big.fly) * ease(air ? 3.2 : 6, dt); big.up = 1 + 1.25 * big.fly; big.wall = 1;
    if (S.mode === 'play' && !air) for (let r = 0; r < S.rows.length; r++) { const hs = S.rows[r].heights; let m = 1; for (let l = 0; l < LANES; l++) m = Math.min(m, hs[l]); if (m > .5) { big.wall = (S.rows[r].depth - PLAYER_DEPTH) * K; break; } }
    // water rows
    const n = Math.min(S.rows.length, MAXROWS);
    for (let r = 0; r < n; r++) { const hs = S.rows[r].heights; for (let l = 0; l < LANES; l++) rowData[r * LANES + l] = hs[l]; }
    if (n > 1) U.uRow.value.set(S.rows[0].depth, (S.rows[n - 1].depth - S.rows[0].depth) / (n - 1), n); rowTex.needsUpdate = true;
    const travel = S.travel || 0, move = lastTravel === null ? 0 : clamp((travel - lastTravel) * K, 0, 6); lastTravel = travel;
    U.uT.value = t % 3600; U.uScroll.value = (travel * K) % (TILE * 100);
    // the river winds, slowly, and never at your feet
    const run = travel * K; river.bend += (Math.sin(run * .0062) * .85 + Math.sin(run * .0137 + 1) * .4 - river.bend) * ease(.8, dt); river.rise += (Math.sin(run * .0049 + 2) * .45 - .1 - river.rise) * ease(.8, dt);
    U.uBend.value.set(river.bend, river.rise);
    flashZ += dt * 78; flash = Math.max(0, flash - dt * .75); U.uWave.value.set(flashZ, flash > 0 ? 1 : 0);
    washR += dt * 46; washA = Math.max(0, washA - dt * .85); U.uWash.value.set(washR, washA, 0);
    fillProps(move, dt, t);
    // Jack, as far as the water knows
    const px = (p.lane - MID) * LANE_W, gy = heightAt(S.rows, p.lane, PLAYER_DEPTH); ground += (gy - ground) * ease(7, dt);
    U.uJack.value.set(px, 0, p.up > .15 ? 0 : 1, p.lane); U.uBoost.value += ((p.boosting ? 1 : 0) - U.uBoost.value) * ease(5, dt);
    // camera: on a tall screen it stands back until all nine lanes fit beside him
    const k = still ? 0 : 1; shake = Math.max(0, shake - dt * 1.7); kick *= Math.exp(-7 * dt); dip *= Math.exp(-6 * dt);
    const F = big.fly, up_ = p.up * big.up, loom = big.wall < 0 ? clamp((big.wall + 46) / 40, 0, 1) : 0, mix = (a, b, k) => a + (b - a) * k;
    // on the title and at the end the camera comes down to look him in the face
    const show = S.mode === 'title' ? 1 : S.mode === 'over' ? .9 : 0; face = face < 0 ? show : face + (show - face) * ease(2.6, dt);
    const want = (tall ? 66 : 60) + U.uBoost.value * 13 + kick * 1.6 * k + F * 7 * (still ? .3 : 1) - face * 8; fov += (want - fov) * ease(9, dt); camera.fov = fov;
    const half = Math.tan(33 * Math.PI / 180) * camera.aspect, back_ = tall ? clamp(3.75 / half, 7.6, 18) : 7.6, high = tall ? back_ * .42 + .5 : 4.35;
    const title = S.mode === 'title' ? 1 : 0; camX += (px * mix(tall ? .76 : .55, .92, F) + title * ((tall ? 0 : -1.35) + Math.sin(t * .22) * .3) + (S.mode === 'over' && !tall ? -1.2 : 0) - camX) * ease(7, dt);
    lean += ((p.input || 0) - lean) * ease(6, dt); lift += (Math.min(p.up, 6) - lift) * ease(p.up > lift ? 7 : 5, dt); yaw += (river.bend * .075 - yaw) * ease(1.5, dt);
    const s2 = shake * shake * k; const sx = (Math.sin(t * 71) + Math.sin(t * 43 + 1)) * .24 * s2, sy = (Math.sin(t * 59 + 2) + Math.sin(t * 37)) * .2 * s2;
    const cy = mix(mix(high - loom * 1.1 + ground * .45 + lift * .42, ground + up_ + (tall ? 2.1 : 1.5), F), tall ? 2.7 : 2.05, face), cz = mix(mix(back_, tall ? back_ * .8 : 5.1, F), tall ? 8.4 : 4.7, face);
    camera.position.set(camX + sx, cy - dip * .28 * k + sy, cz - kick * .22 * k);
    const pitch = mix(mix(tall ? .165 : .205, tall ? .27 : .2, F) - loom * (tall ? .07 : .05), tall ? .27 : .12, face); camera.rotation.set(-pitch - lift * .012 * (1 - F) + dip * .008 * k, -yaw * (tall ? .3 : 1) - lean * .018, -lean * (.035 + F * .07) * k + Math.sin(t * 1.9) * .05 * F * k + sx * .05, 'YXZ'); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // sky things travel with you
    sky.position.copy(camera.position); const M = U.uMoon.value; bPos[0] = camera.position.x + M.x * 520; bPos[1] = camera.position.y + M.y * 520; bPos[2] = camera.position.z + M.z * 520; bPos[3] = tall ? 74 : 92;
    for (let i = 1; i < NB; i++) { const o = i * 4; bPos[o + 2] += move * .8 + dt * .6; bPos[o + 1] += dt * (.25 + bPos[o + 3] * .3); bPos[o] += Math.sin(t * .7 + i) * dt * .3; if (bPos[o + 2] > 4 || bPos[o + 1] > 24) { bPos[o + 2] = -70 - Math.random() * 30; bPos[o + 1] = 2 + Math.random() * 10; } }
    bAttr.needsUpdate = true;
  }

  function makeComposer() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .24, .55, 1.12); composer.addPass(bloom); composer.addPass(new OutputPass());
  }
  function resize(w, h) {
    W = Math.max(1, w); H = Math.max(1, h); const dpr = Math.min(globalThis.devicePixelRatio || 1, low ? 1 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); U.uPx.value = dpr * H / 540;
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(W, H); }
  }
  function setQuality(q) {
    low = q === 'low'; if (low && composer) { composer.dispose(); bloom.dispose(); composer = bloom = null; } if (!low && !composer) makeComposer();
    U.uHalo.value = low ? .3 : .8; buildRiver(); buildSlots(); resize(W, H);
  }
  function render() { if (composer) composer.render(); else renderer.render(scene, camera); }
  function dispose() {
    if (composer) { composer.dispose(); bloom.dispose(); }
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); });
    noise.dispose(); rowTex.dispose(); renderer.dispose();
  }
  setQuality(quality); resize(canvas.clientWidth || W, canvas.clientHeight || H);
  return { scene, camera, renderer, update, render, resize, setQuality, punch, dispose };
}
