// The picture: a web of light on black that bends, rolls and shuts into a ring as you
// go (space.js), rings to take, blades to miss, a spark in arcs that is you, and a
// figure made of points at the end of the road. None of it is a picture of anything.
// Reads S (DESIGN.md) once a frame and never changes it.
import * as THREE from 'three';
import { LANES, MID, LANE_W, K, RISE, PLAYER_DEPTH, WAVES, river, big, web, wide, bendAt, heightAt, zOf, place, shapeWeb, table, N, ROWS, Z0, DZ, roadTitle, roadStart, roadNext } from './space.js?v=5';
import { Lines, Fills, Sparks, lineMaterial } from './lines.js?v=2';
import { createGlow } from './glow.js?v=1';
import { createForms } from './forms.js?v=1';

const TAU = Math.PI * 2, MAXROWS = 40, SHOCKS = 12, WELLS = 10;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = (rate, dt) => 1 - Math.exp(-rate * dt), rnd = (a, b) => a + Math.random() * (b - a);
const C = h => new THREE.Color(h);
// These never change from wave to wave: round and cold or gold is yours, sharp and hot is not. You are the only white.
const INK = { bomb: C('#25d6ff'), lit: C('#ffd21f'), fuse: C('#ff9a2e'), spin: C('#ff2fd0'), spike: C('#ff5a14'), dart: C('#5dff3a'), hunt: C('#ff2a3c'), you: C('#eaf4ff'), white: C('#ffffff') };

const RIM = '1.7';
const GRID = /* glsl */`
  uniform sampler2D uRows, uWeb; uniform vec3 uRow, uGrid, uHot; uniform float uWall, uLow, uShut, uBeat, uKick, uRim; uniform vec4 uS[${SHOCKS}], uW[${WELLS}];
  float cell(int l, int r){ l = uShut > .5 ? (l + 9) % 9 : clamp(l,0,8); return texelFetch(uRows, ivec2(l, clamp(r,0,int(uRow.z)-1)), 0).r; }
  float ht(float l, float u){ u = clamp(u,0.,uRow.z-1.); int a = int(floor(l)), b = int(floor(u)); vec2 f = vec2(l-float(a), u-float(b));
    return mix(mix(cell(a,b),cell(a+1,b),f.x), mix(cell(a,b+1),cell(a+1,b+1),f.x), f.y); }
  vec4 web(float l, float z){ float c = clamp((l+.5)*4., 0., ${N - 1}.), r = clamp((z-(${Z0}.))/${DZ}, 0., ${ROWS - 1}.); int i = min(int(c), ${N - 2}), j = min(int(r), ${ROWS - 2}); vec2 f = vec2(c-float(i), r-float(j));
    return mix(mix(texelFetch(uWeb,ivec2(i,j),0), texelFetch(uWeb,ivec2(i+1,j),0), f.x), mix(texelFetch(uWeb,ivec2(i,j+1),0), texelFetch(uWeb,ivec2(i+1,j+1),0), f.x), f.y); }
  float round_(float d){ return uShut > .5 ? mod(d + ${LANE_W * 13.5}, ${LANE_W * 9}) - ${LANE_W * 4.5} : d; }
  // g: lane, -, row. Out: where that is, with the ramps, the wall, the dents and the rings running through it
  vec3 grid(vec3 g, out float heat){
    if (g.y > 0.) g.z = (${RIM}/${K.toFixed(4)} + ${PLAYER_DEPTH} - uRow.x)/uRow.y;       // the rim stays with you
    float h = ht(g.x, g.z), z = (uRow.x + g.z*uRow.y - ${PLAYER_DEPTH})*${K.toFixed(4)}, a = (g.x-4.)*${LANE_W}, up = h*${RISE}, side = 0., along = 0.; heat = smoothstep(.34, .62, h);
    float w = (z-uWall)/3.4; if (uWall < 0.) { float e = exp(-w*w)*smoothstep(-64.,-40.,uWall); up += e*3.4; heat = max(heat, e*1.2); }
    float b = (z-uBeat)/2.2; b = exp(-b*b)*uKick; up += b*.16; heat += b*.5;
    for (int i = 0; i < ${SHOCKS}; i++) { vec4 s = uS[i]; if (s.w <= 0.) continue; vec2 d = vec2(round_(a-s.x), z-s.y); float r = length(d)+.001, k = (r-s.z)/(1.1+s.z*.09), e = exp(-k*k)*s.w; up += min(e*.8, 1.2)*smoothstep(6., -1., z); side += d.x/r*min(e*1.05, .62); along += d.y/r*min(e*1.05, .62); heat += e*.62; }
    for (int i = 0; i < ${WELLS}; i++) { vec4 s = uW[i]; if (s.z == 0.) continue; vec2 d = vec2(round_(a-s.x), z-s.y); float e = exp(-dot(d,d)/(s.w*s.w)); up -= e*s.z*.8; side -= d.x*e*.32*sign(s.z); heat += e*abs(s.z)*.42; }
    vec4 p = web(g.x, z); vec2 n = normalize(p.zw); return vec3(p.xy + n*up + vec2(n.y,-n.x)*side, z + along);
  }`;
// Every crossing of the grid is worked out ONCE a frame, into a small table (bake), and the
// lines look themselves up in it. Each line used to work both its ends out four times over:
// 35,000 sums a frame for 3,000 places. LINES is the old way, for a machine that cannot draw the table.
const COLS = 37, ROWS_ = 80, BACK = 8;       // a quarter of a lane apart, half a row apart, and the last row is the rim
const LINES = 'float ha, hb; vec3 a = grid(iA.xyz, ha), b = grid(iB.xyz, hb);';
const LOOKUP = `ivec2 ia = ivec2(int((iA.x + .5)*4. + .5), iA.y > 0. ? ${ROWS_ - 1} : int((iA.z + ${BACK}.)*2. + .5)), ib = ivec2(int((iB.x + .5)*4. + .5), iB.y > 0. ? ${ROWS_ - 1} : int((iB.z + ${BACK}.)*2. + .5));
  vec4 ta = texelFetch(uBake, ia, 0), tb = texelFetch(uBake, ib, 0); vec3 a = ta.xyz, b = tb.xyz; float ha = ta.w, hb = tb.w;`;
const GRID_AT = /* glsl */`
  vec3 me = position.x < 0. ? a : b; float hh = position.x < 0. ? ha : hb;
  float far = smoothstep(-80., -34., me.z);
  col = mix(uGrid*iC.a, uHot*(.35 + iC.a), clamp(hh + iC.r*.45*(1. - .8*uShut), 0., 1.))*(iA.y > 0. ? uRim : 1.)*(1. - iC.r*.55*uShut*(iA.y > 0. ? 0. : 1.)) * (.12 + .88*far) * (1. + max(hh-1., 0.)*.6) * (1. - uRim*(iA.y > 0. ? 0. : smoothstep(1.7, 2.4, max(a.z, b.z))));`;

export function createNeon({ canvas, quality = 'high' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, .3, 900);
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 960, H = 540, low = quality === 'low', glow = null, sharp = 1, since = 0;
  renderer.setClearColor(0x000000, 1);

  const rowData = new Float32Array(LANES * MAXROWS), rowTex = new THREE.DataTexture(rowData, LANES, MAXROWS, THREE.RedFormat, THREE.FloatType); rowTex.needsUpdate = true;
  const webTex = new THREE.DataTexture(table, N, ROWS, THREE.RGBAFormat, THREE.FloatType); webTex.needsUpdate = true;
  const V4 = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), col = () => ({ value: new THREE.Color() });
  const U = {
    uRes: { value: new THREE.Vector2(960, 540) }, uPx: { value: 1 }, uRows: { value: rowTex }, uRow: { value: new THREE.Vector3(0, .036, 31) }, uGrid: col(), uHot: col(), uFar: col(), uFar2: col(), uHaze: col(),
    uWeb: { value: webTex }, uShut: { value: 0 }, uBeat: { value: 99 }, uKick: { value: 0 }, uRim: { value: 0 }, uWall: { value: 1 }, uMove: { value: 0 }, uClock: { value: 0 }, uPulse: { value: 0 }, uFly: { value: 0 }, uForm: { value: new THREE.Vector4(0, 0, 0, 0) }, uS: V4(SHOCKS), uW: V4(WELLS), uPlace: { value: new THREE.Vector4(0, 0, 1, -92) }, uUp: { value: .7 },
  };
  const inks = [['uGrid', 'grid'], ['uHot', 'hot'], ['uFar', 'far'], ['uFar2', 'far2'], ['uHaze', 'haze']].map(([u, k]) => ({ v: U[u].value, by: WAVES.map(w => C(w[k])) }));
  const palette = (n, k) => { const i = (Math.max(1, n) - 1) % WAVES.length; for (const c of inks) c.v.lerp(c.by[i], k); };
  const put = (m, order) => { m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m; };

  // ---- a little colour over the horizon, or black is only black
  const haze = put(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 uHaze; uniform float uUp; void main(){ float y = v.y - uUp; float g = exp(-abs(y)*(y > 0. ? 3.4 : 7.)) * (1. - .45*v.x*v.x); gl_FragColor = vec4(uHaze*g*.4, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })), -10);

  // ---- the grid
  const bake = renderer.extensions.has('EXT_color_buffer_float') ? new THREE.WebGLRenderTarget(COLS, ROWS_, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false }) : null, bakes = new THREE.Scene(), flat_ = new THREE.Camera();
  if (bake) { U.uBake = { value: bake.texture }; const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `precision highp sampler2D; ${GRID} void main(){ ivec2 at = ivec2(gl_FragCoord.xy); float h; vec3 p = grid(vec3(float(at.x)*.25 - .5, at.y == ${ROWS_ - 1} ? 1. : 0., float(at.y)*.5 - ${BACK}.), h); gl_FragColor = vec4(p, h); }` })); m.frustumCulled = false; bakes.add(m); }
  let floor = null, forms = null, placed = -1;
  function buildFloor() {
    if (floor) { scene.remove(floor.mesh); floor.dispose(); floor.mesh.material.dispose(); }
    const back = -8, front = 31, c = { r: 0, g: 0, b: 0 }, rim = { r: 1, g: 0, b: 0 }, step = low ? .5 : .25, half = low ? 1 : 2;
    floor = new Lines((19 + 1) * (front - back) * 2 + (front - back) * half * Math.ceil(9 / step) + 40, lineMaterial(U, bake ? { head: 'uniform highp sampler2D uBake; uniform vec3 uGrid, uHot; uniform float uShut, uRim;', where: LOOKUP + GRID_AT } : { head: GRID, where: LINES + GRID_AT }));
    for (let i = 0; i <= 18; i++) { const l = i / 2 - .5, main = i % 2 === 0, end = i === 0 || i === 18; if (low && !main) continue; for (let u = back; u < front; u += .5) floor.add(l, 0, u, l, 0, u + .5, end ? rim : c, end ? 1 : main ? .8 : .17, end ? 1.5 : main ? 1 : .7, end ? 9 : main ? 6 : 3); }
    for (let j = back * half; j < front * half; j++) { const main = j % half === 0; for (let l = -.5; l < 8.5; l += step) floor.add(l, 0, j / half, l + step, 0, j / half, c, main ? .62 : .17, main ? 1 : .7, main ? 6 : 3); }
    for (let l = -.5; l < 8.5; l += .25) floor.add(l, 1, 0, l + .25, 1, 0, rim, 1.2, 1.9, 12);
    floor.send(); put(floor.mesh, 0);
    if (forms) { scene.remove(forms.mesh); forms.dispose(); } forms = createForms(U, low); put(forms.mesh, -8); placed = -1;
  }

  // ---- frames that stand round the road and go by: how fast you are is told by them
  const HOOPS = 6, hoop = new Lines(HOOPS * 24, lineMaterial(U, { head: `uniform vec4 uHoop; uniform vec3 uFar, uFar2; uniform float uMove; ${GRID}`,
    where: `float hz = mod(iA.x*${(144 / HOOPS).toFixed(1)} + uMove, 144.) - 132., turn = uHoop.y + iA.x*.35; vec4 m = web(4., hz); vec2 mid = m.xy + vec2(0., uHoop.w); float R = uHoop.z*(1. + uKick*.03);
      vec3 a = vec3(mid + vec2(cos(iA.y + turn), sin(iA.y + turn))*R*iA.z, hz), b = vec3(mid + vec2(cos(iB.y + turn), sin(iB.y + turn))*R*iB.z, hz); if (iA.x >= uHoop.x) { a = b = vec3(0., 0., 99.); }
      col = mix(uFar, uFar2, mod(iA.x, 2.))*smoothstep(-128., -70., hz)*(.2 + .35*uKick*smoothstep(-60., 0., hz));` }));
  U.uHoop = { value: new THREE.Vector4(HOOPS, 0, 12, 2.4) }; put(hoop.mesh, -7); let sides = 0;
  function hoops(n) { if (n === sides) return; sides = n; hoop.clear(); const seg_ = n > 8 ? 1 : 3; for (let h = 0; h < HOOPS; h++) for (let i = 0; i < Math.min(24, n * seg_); i++) { const at = q => { const k = q / seg_, i0 = Math.floor(k), f = k - i0, a = i0 / n * TAU, b = (i0 + 1) / n * TAU, x = Math.cos(a) * (1 - f) + Math.cos(b) * f, y = Math.sin(a) * (1 - f) + Math.sin(b) * f; return [Math.atan2(y, x), Math.hypot(x, y)]; }, p = at(i), q = at(i + 1); hoop.add(h, p[0], p[1], h, q[0], q[1], { r: 1, g: 1, b: 1 }, 1, 1.2, 7); } hoop.send(); }

  // ---- stars, and the place on the horizon, which draws itself in at the start of its wave
  const stars = new Lines(260, lineMaterial(U)); { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const x = (r() * 2 - 1) * 210, y = 3 + r() * 120, w = r(); stars.add(x, y, -110, x + .12, y, -110, { r: .6 + r() * .4, g: .7, b: 1 }, .15 + w * w * .8, .5 + w * .4, 3); } stars.send(); put(stars.mesh, -9); }
  // the figure: gathers when its wave begins, comes apart when you are thrown
  const F4 = U.uForm.value; let leaving = 0, nextForm = 0;
  function figure(wave, dt) {
    if (placed < 0) { placed = wave; forms.set(wave); hoops([5, 24, 4, 24, 3, 6, 8][(wave - 1) % 7]); F4.x = still ? 1 : 0; }
    if (wave !== placed && !leaving) { leaving = 1e-3; nextForm = wave; }
    if (leaving) { leaving += dt / 1.9; F4.y = leaving; if (leaving >= 1) { leaving = 0; F4.y = 0; F4.x = 0; placed = nextForm; forms.set(placed); hoops([5, 24, 4, 24, 3, 6, 8][(placed - 1) % 7]); } }
    else F4.x = Math.min(1, F4.x + dt / 2.6); F4.z += dt * .32;
  }

  // things, then the trail, then you over it: each a layer of dark shapes with lines on it
  const lay = [[1600, 5200], [8, 260], [80, 260]].map(([f, l], i) => { const o = { fill: new Fills(f), ink: new Lines(l, lineMaterial(U)) }; put(o.fill.mesh, 2 + i * 2); put(o.ink.mesh, 3 + i * 2); return o; });
  let { fill, ink } = lay[0]; const onto = i => { ({ fill, ink } = lay[i]); };
  const seg = (a, b, c, k, w, s) => ink.add(a[0], a[1], a[2], b[0], b[1], b[2], c, k, w, s);
  const path = (P, c, k, w, s, shut) => { for (let i = 1; i < P.length; i++) seg(P[i - 1], P[i], c, k, w, s); if (shut) seg(P[P.length - 1], P[0], c, k, w, s); };

  // ---- sparks: every one is a line as long as it is fast (lines.js flies them).
  // Some of what you take comes to you: `pull` is how much of its life a spark spends on that.
  const sparks = new Sparks(low ? 2500 : 14000, U); put(sparks.mesh, 3.5);
  const spark = (x, y, z, vx, vy, vz, c, life, g = 0, w = .9, pull = 0, spin = 0) => sparks.add(x, y, z, vx, vy, vz, c, life, g, w, pull, spin);
  function boom(x, y, z, n, v, cs, life = .8, up = .35, pull = 0) { n *= low ? .45 : 2.6; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.acos(rnd(-.55, 1)), s = v * (.2 + Math.random() ** 1.9 * 1.15), c = cs[i % cs.length], X = Math.cos(a) * Math.sin(e), Y = Math.cos(e) * .8, Z = Math.sin(a) * Math.sin(e), o = rnd(.4, .8), mine = Math.random() < pull; spark(x + X * o, y + Y * o, z + Z * o, X * s, Y * s + v * up * .3, Z * s, c, life * rnd(.45, 1.35), 0, low ? rnd(.6, 1.1) : rnd(.35, .95), mine ? 1 : 0, mine || Math.random() < .5 ? rnd(-1, 1) : 0); } }
  const rings = []; const ring = (x, y, z, r, v, c, life, flat = true) => { rings.push({ x, y, z, r, v, c, life, max: life, flat }); if (rings.length > 14) rings.shift(); };
  // a big hit bends the picture itself, in a ring from where it was
  const at_ = new THREE.Vector3(); function feel(x, y, z, k, speed = 1.1) { if (!glow || still) return; at_.set(x, y, z).project(camera); if (at_.z < 1) glow.ripple(at_.x * .5 + .5, at_.y * .5 + .5, k, speed); }
  let sh = 0; function shock(lane, z, amp, speed = 17) { const s = U.uS.value[sh = (sh + 1) % SHOCKS]; s.set((lane - MID) * LANE_W, z, .2, amp * (still ? .4 : 1) * (web.shut && amp > 1 ? .5 : 1));      // in a ring every line is near you, and a big one was a white screen
    s.v = speed; s.d = speed > 30 ? .7 : 1.7; }
  // YOU ARE NEVER LOST IN IT: whatever flies between you and the eye, or right behind you, goes dim
  // round where you are. Measured as an angle from the camera, so it is the same on a phone.
  const eye = { x: 0, y: 0, z: 9, u: 0, v: 0, r: .1 };
  function pocket() { const c = camera.position, d = Math.max(1, c.z); eye.x = c.x; eye.y = c.y; eye.z = c.z; eye.u = (J.x - c.x) / d; eye.v = (J.y + J.ny * .7 - c.y) / d; eye.r = 1.5 / d; }
  const clear = (x, y, z) => { const d = eye.z - z; if (d < .3) return 0; const q = Math.hypot((x - eye.x) / d - eye.u, (y - eye.y) / d - eye.v) / eye.r; return q > 1.5 ? 1 : q < .5 ? .1 : .1 + .9 * (q - .5); };
  function drawSparks(dt, move) {
    pocket(); U.uEye.value.set(eye.x, eye.y, eye.z); U.uEyeAt.value.set(eye.u, eye.v, eye.r); U.uMe.value.set(J.x + J.nx * .7, J.y + J.ny * .7, 0); sparks.send(dt, move);
    for (const r of rings) { if (r.life <= 0) continue; r.life -= dt; r.r += r.v * dt; r.v *= Math.exp(-2.2 * dt); r.z += move * .8; const k = Math.max(0, r.life / r.max), n = 30; let q; for (let i = 0; i <= n; i++) { const a = TAU * i / n, c = Math.cos(a) * r.r, s = Math.sin(a) * r.r, p = r.flat ? [r.x + c, r.y, r.z + s] : [r.x + c, r.y + s, r.z]; if (q) seg(q, p, r.c, k * clear(p[0], p[1], p[2]), 1.3, 8); q = p; } }
  }

  // ---- the things on the grid
  const seen = new Map(), P3 = (x, y, z) => [x, y, z];
  function orb(x, y, z, lit, t, ph, dt) {     // a ring in a ring. The lit one burns: a light runs round its rim
    const near = z > -34, n = near ? 24 : 12, c = lit ? INK.lit : INK.bomb, r = lit ? .58 + .05 * Math.sin(t * 13) : .45, k = lit ? 1.15 : .95, P = [];
    for (let i = 0; i < n; i++) { const a = TAU * i / n; P.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); }
    fill.fan(P, c, lit ? .16 : .06, .88); path(P, c, k, lit ? 1.7 : 1.25, lit ? 12 : 7, true); if (!near && !lit) return;
    const arc = (R, a0, a1, m, c_, k_, w, s) => { let q; for (let i = 0; i <= m; i++) { const a = a0 + (a1 - a0) * i / m, p = [x + Math.cos(a) * R, y + Math.sin(a) * R, z]; if (q) seg(q, p, c_, k_, w, s); q = p; } };
    if (!lit) { const a = t * 1.3 + ph; arc(r * .62, a, a + 2.2, 7, c, .55, 1, 4); arc(r * .62, a + Math.PI, a + Math.PI + 2.2, 7, c, .55, 1, 4); arc(r * .8, 1.9, 2.7, 4, INK.white, .5, 1, 4); return; }
    const a = -t * 7; arc(r * .56, 0, TAU, 14, c, .7, 1.1, 5); arc(r, a, a + 1.5, 8, INK.white, 1.2, 1.8, 8);
    for (let i = 0; i < 8; i++) { const b = i * TAU / 8 + t * .9, l = 1.28 + .22 * Math.sin(t * 9 + i * 2.4), u = Math.cos(b) * r, v = Math.sin(b) * r; seg([x + u * 1.18, y + v * 1.18, z], [x + u * l * 1.12, y + v * l * 1.12, z], i & 1 ? INK.fuse : INK.lit, 1, 1.1, 5); }
    if (Math.random() < dt * 34) spark(x + Math.cos(a) * r, y + Math.sin(a) * r, z, Math.sin(a) * 4 + rnd(-1, 1), -Math.cos(a) * 4 + rnd(-1, 1), rnd(-1, 2), INK.lit, .45, 2, .8);
  }
  function halo(x, y, z, r, c, k, turn = 0) { let q; const ct = Math.cos(turn), st = Math.sin(turn); for (let i = 0; i <= 22; i++) { const a = TAU * i / 22, p = [x + Math.cos(a) * r * ct, y + Math.cos(a) * r * st, z + Math.sin(a) * r]; if (q) seg(q, p, c, k, 1.1, 7); q = p; } }
  function spinner(x, y, z, t, ph) {          // four blades and a hub: land on it
    const a0 = t * 5.2 + ph, r = .62, c = INK.spin; for (let i = 0; i < 4; i++) { const a = a0 + i * TAU / 4, p0 = [x, y, z], p1 = [x + Math.cos(a) * r, y + Math.sin(a) * r, z], p2 = [x + Math.cos(a + .78) * r * .78, y + Math.sin(a + .78) * r * .78, z]; fill.tri(p0, p1, p2, c, .22, .8); path([p0, p1, p2], c, 1.1, 1.4, 8, true); }
  }
  function spike(x, y, z, t, ph, turn) {      // a tall one that turns: go round it, or well over it
    const ct = Math.cos(turn), st = Math.sin(turn), at = (a, b, d) => [x + a * ct - b * st, y + a * st + b * ct, z + d];
    const a0 = t * 2.4 + ph, c = INK.spike, top = at(0, 1.35, 0), B = []; for (let i = 0; i < 4; i++) { const a = a0 + i * TAU / 4; B.push(at(Math.cos(a) * .46, .34, Math.sin(a) * .46)); }
    const low_ = at(0, .02, 0); for (let i = 0; i < 4; i++) { fill.tri(B[i], B[(i + 1) % 4], top, c, .12, .7); seg(B[i], top, c, 1.15, 1.4, 8); seg(B[i], low_, c, .8, 1.1, 6); seg(B[i], B[(i + 1) % 4], c, 1, 1.2, 7); }
  }
  function dart(x, y, z, t, ph, turn) {             // two arrowheads, one behind the other, at head height
    const c = INK.dart, r = Math.sin(t * 3 + ph) * .3 + turn, cr = Math.cos(r), sr = Math.sin(r), at = (a, b, d) => [x + a * cr - b * sr, y + a * sr + b * cr, z + d];
    const n = at(0, 0, .8), l = at(-.98, .06, -.4), e = at(.98, .06, -.4), b = at(0, .2, -.12); fill.tri(n, l, b, c, .18, .75); fill.tri(n, e, b, c, .12, .75); path([n, l, b, e, n], c, 1.15, 1.4, 8);
    const d = -.55 - .18 * Math.sin(t * 9 + ph); path([at(-.7, .05, d - .36), at(0, .14, d + .16), at(.7, .05, d - .36)], c, .75, 1.1, 6);
  }
  function gold(x, y, z, t, ph, kind) {       // turned: a coin, tumbling, with what it used to be inside
    const w = Math.cos(t * 4.4 + ph), r = .6, P = [], c = INK.lit; for (let i = 0; i < 18; i++) { const a = TAU * i / 18; P.push([x + Math.cos(a) * r * w, y + Math.sin(a) * r, z + Math.cos(a) * r * Math.sin(t * 4.4 + ph)]); }
    fill.fan(P, c, .34, .9); path(P, c, 1.15, 1.7, 10, true);
    const n = kind === 'crawler' ? 4 : 3, I = []; for (let i = 0; i < n; i++) { const a = TAU * i / n + 1.57; I.push([x + Math.cos(a) * r * .5 * w, y + Math.sin(a) * r * .5, z + .02]); } path(I, INK.white, .7, 1, 4, true);
  }
  function hunter(x, y, z, t, ph, turn, set) { // a barb that points at you. It shivers while it steers and goes still when it has chosen
    const c = INK.hunt, r = turn + (set ? 0 : Math.sin(t * 17 + ph) * .16), cr = Math.cos(r), sr = Math.sin(r), at = (a, b, d) => [x + a * cr - b * sr, y + a * sr + b * cr, z + d], n = at(0, 0, set ? 1.25 : .8), R = [at(.62, 0, -.3), at(0, .62, -.3), at(-.62, 0, -.3), at(0, -.62, -.3)], b = at(0, 0, -.05);
    for (let i = 0; i < 4; i++) { const p = R[i], q = R[(i + 1) % 4]; fill.tri(n, p, b, c, .24, .85); seg(n, p, c, set ? 1.5 : 1.1, 1.5, 8); seg(p, b, c, .8, 1.1, 5); seg(R[i], [(p[0] + q[0]) / 2 + (x - (p[0] + q[0]) / 2) * .45, (p[1] + q[1]) / 2 + (y - (p[1] + q[1]) / 2) * .45, z - .2], c, .7, 1, 5); }
    if (set) seg(n, at(0, 0, 5), INK.white, .5, .9, 4);
  }
  const cyc = C('#fff');
  function coin(x, y, z, t, turn) {                 // every colour at once, and it points up, which is where it throws you
    const r = .62, ct = Math.cos(turn), st = Math.sin(turn), at = (a, b) => [x + a * ct - b * st, y + a * st + b * ct, z]; let q; for (let i = 0; i <= 28; i++) { const a = TAU * i / 28, p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; cyc.setHSL((i / 28 + t * .6) % 1, 1, .6); if (q) seg(q, p, cyc, 1.2, 1.8, 11); q = p; }
    for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3) % 1, h = -.42 + u * .72, w = .26 * Math.sin(Math.PI * Math.min(1, u * 1.1 + .1)); path([at(-w, h - .13), at(0, h + .1), at(w, h - .13)], INK.white, Math.sin(Math.PI * u) * 1.1, 1.4, 6); }
  }

  // ---- you: a splinter of light held in two arcs, and the line you leave behind.
  // The arcs say what you can do: shut on the grid, flung open when you glide,
  // turning over in a jump, and they fill with gold as the charge does.
  const q3 = new THREE.Vector3(), Q = { x: 0, y: 0, z: 0 }, TRAIL = 34, J = { x: 0, y: 0, nx: 0, ny: 1, turned: 0, more: 0, roll: 0, pitch: 0, spin: 0, air: 0, spread: 0, turn: 0, full: 0, was: true, trail: Array.from({ length: TRAIL }, () => ({ x: 0, y: 0, z: 99, k: 0 })), n: 0, step: 0 };
  const turnTo = (a, b) => { const d = (a - b) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };      // the short way from b to a
  function you(S, dt, gy, move) {
    const p = S.player, t = S.t, F = big.fly, title = S.mode === 'title' ? 1 : 0, o = place(Q, p.lane, PLAYER_DEPTH, gy + p.up * big.up), off_ = .62 * o.near, x = o.x + o.nx * off_, turn = J.t = J.t === undefined || F > .5 ? o.turn : J.t + turnTo(o.turn, J.t) * ease(13, dt); J.x = x; J.y = o.y; J.nx = o.nx; J.ny = o.ny; J.turned = turn;
    const air = p.onGround ? 0 : 1; J.air += (air - J.air) * ease(14, dt); J.spread += ((p.diving ? -.35 : p.floating ? .55 + .6 * (p.air ?? 1) : air && p.vz < 0 ? .5 : 0) - J.spread) * ease(9, dt); J.full += ((S.suds || 0) - J.full) * ease(6, dt);
    if (air && J.was) J.spin = TAU; J.was = !air; J.spin *= Math.exp(-(p.floating ? 9 : 4.2) * dt);
    J.roll += (-(p.input || 0) * (.42 + F * .35) - J.roll) * ease(10, dt); J.pitch += ((air ? clamp(p.vz * .05, -.5, .5) : 0) + F * .25 - J.pitch) * ease(8, dt); J.turn += (title - J.turn) * ease(title ? 30 : 7, dt);
    const s = 1.2 + J.turn * .15, cy = J.y + o.ny * off_ + Math.sin(t * 3.1) * .05, roll = turn * (1 - F * .6) + J.roll + J.turn * Math.sin(t * .7) * .35, pit = J.pitch + J.turn * .55, yaw_ = J.turn * t * .6, ct = Math.cos(yaw_), st = Math.sin(yaw_), cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pit), sp_ = Math.sin(pit);
    const at = (a, b, c) => { const a0 = a; a = (a0 * ct + c * st) * s; c = (c * ct - a0 * st) * s; b *= s; const y1 = b * cp - c * sp_, z1 = c * cp + b * sp_; return [x + a * cr - y1 * sr, cy + a * sr + y1 * cr, z1]; };

    // the line behind you rides back with the grid, so a jump leaves its own arc standing in the air
    for (const q of J.trail) q.z += move; J.step += move; if (J.step > .16) { J.step = 0; const q = J.trail[J.n = (J.n + 1) % TRAIL]; q.x = x; q.y = cy - .04; q.t = turn; q.z = .5; q.k = S.mode === 'play' ? 1 : .5; }
    if (S.mode === 'over') { for (const q of J.trail) q.k *= Math.exp(-6 * dt); return; }
    onto(1); let a = [x, cy - .04, .42 * s], at_ = turn; for (let i = 0; i < TRAIL; i++) { const q = J.trail[(J.n - i + TRAIL) % TRAIL]; if (q.z > 5.6 || q.z < .3) break; const b = [q.x, q.y, q.z], k = q.k * (1 - i / TRAIL) ** 1.4; for (const d of [-1, 1]) { const w = d * (.05 + .2 * J.spread + .1 * F) * s; const c1 = Math.cos(at_) * w, s1 = Math.sin(at_) * w, c2 = Math.cos(q.t) * w, s2 = Math.sin(q.t) * w; seg([a[0] + c1, a[1] + s1, a[2]], [b[0] + c2, b[1] + s2, b[2]], U.uHot.value, k * .7, 1, 6); } a = b; at_ = q.t; }
    if (p.invuln > 0 && Math.floor(t * 14) % 2 === 0 && S.mode === 'play') { onto(0); return; }

    // the splinter: six points, eight faces
    onto(2); const c = INK.you, sp0 = J.spin * (J.roll > 0 ? 1 : -1) + t * .8 * (1 - F), g = (r, a, d) => at(Math.cos(a + sp0) * r, Math.sin(a + sp0) * r, d), long = 1 + F * .5 + (p.boosting ? .3 : 0);
    const nose = at(0, 0, -.72 * long), tail = at(0, 0, .42 * long), M = [0, 1, 2, 3].map(i => g(i & 1 ? .16 : .3, i * TAU / 4, .02));
    for (let i = 0; i < 4; i++) { const m = M[i], n = M[(i + 1) % 4]; fill.tri(nose, m, n, c, .18 + .14 * (i & 1), .95); fill.tri(tail, m, n, c, .1 + .1 * (i & 1), .95); }
    for (const m of M) { seg(nose, m, c, .7, .9, 2.6); seg(tail, m, c, .5, .8, 2.2); } path(M, U.uHot.value, .8, .9, 3, true);
    // the arcs, one a side
    const R = .66 + .2 * J.spread + .05 * Math.sin(t * 5) * (J.full > .98 ? 1 : 0), half = 1.06 - .22 * J.spread, tip = J.spin * .5, n = 9;
    for (const d of [-1, 1]) {
      let q, q1; const sweep = d * (.34 * J.spread + .3 * F), lift = d * Math.sin(tip) * .9;
      for (let i = 0; i <= n; i++) {
        const u = i / n * 2 - 1, an = (d > 0 ? 0 : Math.PI) + u * half * -d + sweep, X = Math.cos(an) * R, Z = Math.sin(an) * R * 1.12 - .04, e = .19 * (1 - Math.abs(u) ** 1.8), y0 = lift * Math.abs(X) + .1 * J.spread * Math.abs(X), o = at(X, y0, Z), o1 = at(X * (1 - e * 1.9), y0, Z * (1 - e * 1.1));
        if (q) { const gold = i / n <= J.full; const w = gold ? INK.lit : c; seg(q, o, w, gold ? 1.05 : .8, 1.05, 3.4); seg(q1, o1, w, .42, .75, 2); fill.tri(q, o, o1, w, .16, .95); fill.tri(q, o1, q1, w, .16, .95); }
        q = o; q1 = o1;
      }
    }
    // and more of them as the chain grows: hoops that turn round you, one every second step
    J.more += ((S.mode === 'play' ? (S.mult || 1) - 1 : 2) - J.more) * ease(5, dt);
    for (let h = 0; h < 4; h++) { const k = clamp(J.more / 1.75 - h, 0, 1); if (k < .02) continue; const R2 = (.98 + h * .17) * (.7 + .3 * k), a0 = t * (1.7 - h * .28) * (h & 1 ? -1 : 1) + h, tilt = .5 + h * .55 + t * .23, len = TAU * (.2 + .13 * h) * k, m = 7; for (let part = 0; part < 2; part++) { let q_; for (let i = 0; i <= m; i++) { const an = a0 + part * Math.PI + len * i / m, X = Math.cos(an) * R2, Z = Math.sin(an) * R2, o_ = at(X, Z * Math.sin(tilt) * .55, Z * Math.cos(tilt) * .8); if (q_) seg(q_, o_, h & 1 ? U.uHot.value : c, k * .55 * (.3 + .7 * i / m), .85, 3); q_ = o_; } } }
    onto(0);
    // where you will land, and round it how much air you have left
    if (p.up > .3 && F < .3) {
      const g_ = place(v, p.lane, PLAYER_DEPTH, gy + .05), A = p.air ?? 1, ct_ = Math.cos(g_.turn), st_ = Math.sin(g_.turn), n_ = Math.max(1, Math.round(20 * A)); halo(g_.x, g_.y, 0, .3 + .05 * Math.sin(t * 9), c, .75, g_.turn);
      let q; for (let i = 0; i <= n_; i++) { const a_ = -Math.PI / 2 + TAU * i / 20, X = Math.cos(a_) * .72, o_ = [g_.x + X * ct_, g_.y + X * st_, Math.sin(a_) * .72]; if (q) seg(q, o_, A > .3 ? U.uHot.value : INK.spin, .9, 1, 3); q = o_; }
      for (let d = 0; d < 5; d++) { const a_ = d / 5, b_ = a_ + .1; ink.add(mix(g_.x, x, a_), mix(g_.y, cy, a_), 0, mix(g_.x, x, b_), mix(g_.y, cy, b_), 0, c, .4, .8, 3); }
    }
    if (p.diving) for (let i = 0; i < 3; i++) spark(x + rnd(-.3, .3), cy, rnd(-.3, .3), J.nx * rnd(6, 13), J.ny * rnd(6, 13), 0, i ? INK.white : U.uHot.value, .3);
    if (p.boosting && Math.random() < dt * 60) spark(x + rnd(-.4, .4), cy + rnd(-.3, .3), .3, rnd(-1, 1), rnd(-2, 0), rnd(4, 9), INK.lit, .5);
  }

  // ---------------------------------------------------------------- each frame
  const AXIS = new THREE.Vector3(0, 0, 1), q4 = new THREE.Quaternion(); let R = 0, Rv = 0;
  let road = '', camY = 0, fitW = 5, midY = 0, lowY = 0, tip = 0, open_ = 1, camX = 0, lean = 0, lift = 0, fov = 60, shake = 0, kick = 0, dip = 0, waveNow = 0, ground = 0, yaw = 0, warm = 0, lastTravel = null, face = -1, air = 0, waveWas = 0;
  function punch(kind) {
    if (kind === 'hurt' || kind === 'over') shake = 1; else if (kind === 'lit') { kick = Math.max(kick, .8); shake = Math.max(shake, .16); } else if (kind === 'collect') kick = Math.max(kick, .3);
    else if (kind === 'boost' || kind === 'peakjump') kick = 1.3; else if (kind === 'land') dip = Math.max(dip, .45); else if (kind === 'gold') kick = Math.max(kick, .55); else if (kind === 'stomp') { dip = 1; shake = Math.max(shake, .35); } else if (kind === 'wash') { dip = 1; shake = Math.max(shake, .75); }
  }
  const COLD = [INK.bomb, INK.white, INK.bomb], GOLD = [INK.lit, INK.fuse, INK.white, INK.lit], PINK = [INK.spin, INK.white, INK.spin], byKind = { crawler: INK.spin, spike: INK.spike, dart: INK.dart, hunter: INK.hunt, boost: INK.lit, orb: INK.bomb };
  const v = { x: 0, y: 0, z: 0 };
  const where = (S, lane, depth, up = 0, more = 0) => place(v, lane, depth, heightAt(S.rows, lane, depth) + (up || 0) * ((up || 0) > .6 ? big.up : 1) + more);
  function events(S) {
    for (const e of S.events) {
      const { x, y, z } = where(S, e.lane, e.depth, e.up, .5), L = e.lane; punch(e.type);
      if (e.type === 'collect') { boom(x, y, z, 46, 10, COLD, .6, .35, .45); shock(L, z, .55); }
      else if (e.type === 'lit') { boom(x, y, z, 170, 16, GOLD, .95, .35, .5); shock(L, z, 1.25); feel(x, y, z, .35); ring(x, y, z, .3, 9, INK.lit, .5, false); }
      else if (e.type === 'stomp') { boom(x, y, z, 190, 16, PINK, .9, 1); shock(L, z, 1.7); feel(x, y, z, .8); ring(x, y, z, .3, 13, INK.spin, .6); }
      else if (e.type === 'boost') { for (let i = 0; i < 60; i++) { const c = C('#fff').setHSL(i / 60, 1, .6); spark(x, y, z, Math.cos(i) * rnd(3, 11), rnd(2, 12), Math.sin(i) * rnd(2, 8), c, rnd(.5, 1.1)); } shock(L, z, 1.4); }
      else if (e.type === 'land') { shock(L, z, e.big ? 1.9 : e.slam ? 1.8 : .6); if (e.slam) { feel(x, y, z, .5); boom(x, y, z, 70, 13, [INK.white, U.uHot.value], .5, 1); ring(x, y, z, .3, 11, INK.white, .4, false); } }
      else if (e.type === 'hover') { ring(J.x, J.y, 0, .3, 4.5, INK.you, .3, false); for (let i = 0; i < 10; i++) spark(J.x + rnd(-.5, .5), J.y + rnd(-.2, .2), .1, -J.nx * rnd(3, 8) + rnd(-2, 2), -J.ny * rnd(3, 8) + rnd(-1, 1), rnd(0, 3), U.uHot.value, .3); }
      else if (e.type === 'cross') { boom(J.x, J.y, 0, 80, 13, [U.uHot.value, INK.lit], .7, 0); ring(J.x, J.y, 0, .3, 16, INK.lit, .5, false); shock(L, z, 1.2); shock(L + 4.5, z, 1.2); feel(J.x, J.y, 0, .7); } else if (e.type === 'jump') shock(L, z, .35);
      else if (e.type === 'peakjump') { shock(L, z, e.big ? 2 : .9); if (e.big) { feel(x, y, z, 1); boom(x, y, z, 90, 16, [INK.white, U.uHot.value], .9, 2); } }
      else if (e.type === 'near') { const s = Math.sign(x - J.x) || 1; for (let i = 0; i < 9; i++) spark(J.x + s * .5, J.y + rnd(.3, 1.2), 0, s * rnd(0, 2), rnd(-1, 2), rnd(4, 9), INK.white, .35); }
      else if (e.type === 'hurt' || e.type === 'over') { boom(J.x, J.y + J.ny * .8, 0, e.type === 'over' ? 420 : 170, e.type === 'over' ? 24 : 18, [INK.you, INK.white, U.uHot.value, INK.lit], e.type === 'over' ? 1.7 : 1.1); feel(J.x, J.y, 0, 1.3, .9); shock(L, 0, 2.4, 22); shock(L, 0, 1.4, 12); ring(J.x, J.y + J.ny * .8, 0, .3, 17, INK.white, .7, false); }
      else if (e.type === 'wash') { feel(x, y, z, 1.5, 1.3); feel(x, y, z, .8, .7); shock(L, z, 3, 62); shock(L, z, 2, 40); ring(x, y, z, .4, 60, INK.white, 1); ring(x, y, z, .4, 44, U.uHot.value, 1.1); for (const o of seen.values()) if (o.now && o.kind !== 'orb' && o.kind !== 'boost') boom(o.x, o.y, o.z, 26, 10, [byKind[o.kind], INK.lit, INK.lit], .8); }
      else if (e.type === 'gold') { boom(x, y, z, 60 + Math.min(8, e.n) * 9, 12, GOLD, .75, .35, .7); shock(L, z, .9); feel(x, y, z, .3 + Math.min(8, e.n) * .06); ring(x, y, z, .3, 7 + Math.min(8, e.n), INK.lit, .4, false); }
      else if (e.type === 'lock') ring(x, y, z, .4, 5, INK.hunt, .3, false);
      else if (e.type === 'start') { shock(MID, -4, 2, 46); }
    }
  }

  function update(S) {
    const dt = since = Math.min(S.dt || 0, .05), p = S.player, t = S.t || 0, tall = camera.aspect < 1;
    if (!waveNow) { palette(S.wave, 1); waveNow = S.wave; } else if (waveNow !== S.wave) { waveNow = S.wave; warm = 1.6; }
    if (warm > 0) { warm -= dt; palette(waveNow, warm <= 0 ? 1 : ease(3.4, dt)); } figure(S.wave, dt);
    // the great wave: where it stands, and whether it has thrown you
    if (S.mode !== 'play' || p.onGround) air = 0; else if (S.wave !== waveWas) air = 1; waveWas = S.wave;
    big.fly += (air - big.fly) * ease(air ? 3.2 : 6, dt); big.up = 1 + 1.25 * big.fly; big.wall = 1;
    if (S.mode === 'play' && !air) for (const r of S.rows) { let m = 1; for (let l = 0; l < LANES; l++) m = Math.min(m, r.heights[l]); if (m > .5) { big.wall = (r.depth - PLAYER_DEPTH) * K; break; } } U.uWall.value = big.wall;
    const n = Math.min(S.rows.length, MAXROWS); for (let r = 0; r < n; r++) for (let l = 0; l < LANES; l++) rowData[r * LANES + l] = S.rows[r].heights[l]; if (n > 1) U.uRow.value.set(S.rows[0].depth, (S.rows[n - 1].depth - S.rows[0].depth) / (n - 1), n); rowTex.needsUpdate = true;
    const travel = S.travel || 0, move = lastTravel === null ? 0 : clamp((travel - lastTravel) * K, 0, 6); lastTravel = travel;
    const run = travel * K; river.bend += (Math.sin(run * .0062) * .7 + Math.sin(run * .0137 + 1) * .3 - river.bend) * ease(.8, dt); river.rise += (Math.sin(run * .0049 + 2) * .35 - river.rise) * ease(.8, dt); 
    // lay the road ahead: the next wave's shapes begin where its great wave stands
    if (S.mode === 'title') { if (road !== 'title') { road = 'title'; roadTitle(run); } } else if (road === 'title' || S.events.some(e => e.type === 'start')) { roadStart(run + 62, S.wave); road = S.wave; }
    else if (big.wall < 0 && road === S.wave) { road = S.wave + 1; roadNext(run - big.wall, road, S.speed * K * 3.4); } else if (typeof road === 'number' && road < S.wave) { road = S.wave; roadNext(run + 1, road, 10); }
    web.shut = !!S.shut; U.uShut.value = S.shut ? 1 : 0; shapeWeb(run, t, still ? .3 : 1); webTex.needsUpdate = true; U.uMove.value = run; U.uClock.value = t; U.uFly.value = big.fly;
    const beat = S.beat || { kick: 0, since: 9 }; U.uKick.value = beat.kick * (still ? .3 : 1); U.uBeat.value = -66 + beat.since * 150; F4.w = beat.kick; U.uHoop.value.y = t * .09;
    for (const s of U.uS.value) if (s.w > 0) { s.z += (s.v || 17) * dt; s.w *= Math.exp(-(s.d || 1.7) * dt); s.y += move * .8; if (s.w < .02) s.w = 0; }

    const gy = heightAt(S.rows, p.lane, PLAYER_DEPTH); ground += (gy - ground) * ease(7, dt);
    // camera: on a tall screen it stands back until all nine lanes fit beside you
    const k = still ? 0 : 1, F = big.fly, up_ = p.up * big.up, loom = big.wall < 0 ? clamp((big.wall + 46) / 40, 0, 1) : 0; shake = Math.max(0, shake - dt * 1.7); kick *= Math.exp(-7 * dt); dip *= Math.exp(-6 * dt);
    const show = S.mode === 'title' ? 1 : S.mode === 'over' ? .4 : 0; face = face < 0 ? show : face + (show - face) * ease(2.6, dt);
    const want = (tall ? 66 : 60) + (p.boosting ? 9 : 0) + kick * 1.6 * k + F * 7 * (still ? .3 : 1) - face * 6; fov += (want - fov) * ease(9, dt); camera.fov = fov;
    // It stands in the middle of whatever the web is just now: over a floor, inside a pipe, behind a ring.
    const me = place(Q, p.lane, PLAYER_DEPTH, ground + up_ * F), title = S.mode === 'title' ? 1 : 0, high_ = clamp((wide.top - 1) / 4, 0, 1); open_ += (1 - high_ - open_) * ease(3, dt); fitW += (Math.max(3, wide.half) - fitW) * ease(2.5, dt); midY += ((wide.top + Math.min(0, wide.low)) / 2 - midY) * ease(3, dt); lowY += (wide.low - lowY) * ease(3, dt);
    // on a ring the world turns with you, a little late: whatever you stand on comes round to be the floor
    const rolls = k && S.mode === 'play' && wide.shut > .5 && !title, dR = turnTo(rolls ? me.turn : 0, R), pull = rolls ? Math.sign(dR) * Math.max(0, Math.abs(dR) - .5) : dR; Rv += (pull * 46 - Rv * 12.5) * dt; R += Rv * dt;
    const cR = Math.cos(R), sR = Math.sin(R), mX = me.x * cR + (me.y - midY) * sR, mY = midY - me.x * sR + (me.y - midY) * cR, mUp = me.ny * cR - me.nx * sR;
    const half = Math.tan(33 * Math.PI / 180) * camera.aspect, back = tall ? clamp((fitW + .55) / half * .86, 7.4, 18) : 7.6 + .6 * (1 - open_), high = tall ? mix(midY + 1.6, back * .42 + .5, open_) : mix(midY + 1.1, 4.35 + clamp(wide.top, 0, 1), open_);
    camX += (mX * mix(mix(tall ? .4 : .42, tall ? .76 : .55, open_), .92, F) + title * (tall ? 0 : -1.7) - camX) * ease(7, dt); camY += (clamp(mY - ground * mUp, -4, 7) * mix(.28, .62, open_) - camY) * ease(5, dt); lean += ((p.input || 0) - lean) * ease(6, dt); lift += (Math.min(p.up, 6) * Math.max(0, mUp) - lift) * ease(p.up > lift ? 7 : 5, dt); yaw += (river.bend * .075 - yaw) * ease(1.5, dt); tip += (Math.sin(turnTo(me.turn, R)) * .34 * k * (1 - F) - tip) * ease(4, dt);
    const s2 = shake * shake * k, sx = (Math.sin(t * 71) + Math.sin(t * 43 + 1)) * .24 * s2, sy = (Math.sin(t * 59 + 2) + Math.sin(t * 37)) * .2 * s2;
    const cX = camX + sx, cY = mix(high + camY * (1 - F) - loom * 1.1 + ground * .45 + lift * .42, mY + (tall ? 2.1 : 1.7), F) - dip * .28 * k + sy - midY; camera.position.set(cX * cR - cY * sR, midY + cX * sR + cY * cR, mix(back, tall ? back * .8 : 5.4, F) - kick * .22 * k + title * 1.4);
    const pitch = mix(mix(.05, tall ? .165 : .19, open_), tall ? .25 : .17, F) - loom * (tall ? .07 : .05) - face * .03; camera.rotation.set(-pitch - lift * .012 * (1 - F) + dip * .008 * k, -yaw * (tall ? .3 : 1) - lean * .018, tip - lean * (.035 + F * .07) * k + sx * .05, 'YXZ'); if (R) camera.quaternion.premultiply(q4.setFromAxisAngle(AXIS, R)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // the horizon, and the place standing on it
    const hb = bendAt(-84), halfW = 98 * Math.tan(fov * Math.PI / 360) * camera.aspect, sc = (tall ? clamp(halfW * .62, 9, 20) : clamp(halfW * .3, 14, 25)) * (.82 + .3 * Math.min(1, F4.x)); U.uPlace.value.set(camera.position.x * .9 + hb.x + title * (tall ? 0 : 14), hb.y * .8 + camera.position.y * .55 + mix(1, 11, open_), sc, -98); stars.mesh.position.set(camera.position.x, hb.y * .4, 0); U.uRim.value = 1 - clamp(open_ * 1.6 - .1, 0, 1); U.uHoop.value.z = fitW + 6.5; U.uHoop.value.w = mix(2.7, 1.5, open_);
    q3.set(camera.position.x, camera.position.y * .9 + hb.y, -92).project(camera); U.uUp.value = q3.y;

    // everything that moves is drawn again from nothing
    onto(0); for (const l of lay) { l.fill.clear(); l.ink.clear(); } const wells = U.uW.value; let w = 0; for (const o of seen.values()) o.now = false;
    wells[w++].set((p.lane - MID) * LANE_W, 0, S.mode === 'over' ? 0 : .5 * Math.max(0, 1 - p.up * .5), 1.5);
    const T = S.things; for (let i = 0; i < T.length; i++) {       // far to near is how they were laid, near enough
      const o = T[i]; if (!o.alive || o.depth < -.02) continue; const { x, y, z, nx, ny, near, turn } = where(S, o.lane, o.depth, o.up), q = seen.get(o.id) || {}, on = m => [x + nx * m * near, y + ny * m * near, z], ax = (o.lane - MID) * LANE_W; q.kind = o.kind; q.x = x + nx * .5; q.y = y + ny * .5; q.z = z; q.now = true; seen.set(o.id, q); if (z > 6) continue;
      const flat = o.up > .4 || o.lit ? place({}, o.lane, o.depth, heightAt(S.rows, o.lane, o.depth) + .05) : null;
      if (o.up > .4 && !o.fly && z > -48) { for (let d = 0; d < 4; d++) { const a = d / 4, b_ = a + .12; ink.add(mix(flat.x, x, a), mix(flat.y, y, a), z, mix(flat.x, x, b_), mix(flat.y, y, b_), z, o.gold ? INK.lit : byKind[o.kind], .35, .8, 3); } halo(flat.x, flat.y, z, .26, o.gold ? INK.lit : byKind[o.kind], .35, turn); }
      if (o.gold) { gold(...on(o.up > .4 ? 0 : .7), t, o.phase, o.kind); if (w < WELLS && z > -40) wells[w++].set(ax, z, -.4, 1.3); }
      else if (o.kind === 'orb') { orb(...on(.55), o.lit, t, o.phase, dt); if (o.lit) { halo(flat.x, flat.y, z, .75 + ((t * 1.7) % 1) * .7, INK.lit, 1 - (t * 1.7) % 1, turn); if (w < WELLS) wells[w++].set(ax, z, -.55, 1.9); } }
      else if (o.kind === 'boost') { coin(...on(.75), t, turn); if (w < WELLS) wells[w++].set(ax, z, -.4, 1.6); }
      else if (o.kind === 'crawler') { spinner(...on(.6), t, o.phase); if (w < WELLS && z > -40) wells[w++].set(ax, z, .75, 1.4); }
      else if (o.kind === 'spike') { spike(x, y, z, t, o.phase, turn); if (w < WELLS && z > -30) wells[w++].set(ax, z, .6, 1.1); }
      else if (o.kind === 'hunter') { hunter(...on(.1), t, o.phase, turn, o.set); if (w < WELLS && z > -40) wells[w++].set(ax, z, .5, 1.2); }
      else dart(...on(.1), t, o.phase, turn);
    }
    while (w < WELLS) wells[w++].z = 0;
    events(S); for (const [id, o] of seen) if (!o.now) seen.delete(id);
    if (F > .1 && !still) for (let i = 0; i < 3; i++) if (Math.random() < dt * 40 * F) spark(J.x + rnd(-9, 9), J.y + rnd(-4, 5), -26, 0, 0, 34, INK.white, .9, 0, .7);
    you(S, dt, gy, move); drawSparks(dt, move); for (const l of lay) { l.fill.send(); l.ink.send(); }
  }

  // sharp: what share of full sharpness to draw at (pace.js). The page's own size never changes, so nothing jumps.
  const MOST = 3.7e6;        // more dots than this and nobody can see them
  function resize(w, h, share = sharp) {
    sharp = share;
    W = Math.max(1, w); H = Math.max(1, h); const dpr = Math.min(globalThis.devicePixelRatio || 1, low ? 1.25 : 2);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); const s = glow ? sharp * Math.min(1, Math.sqrt(MOST / (W * H * dpr * dpr))) : 1, a = Math.max(2, Math.round(W * dpr * s)), b = Math.max(2, Math.round(H * dpr * s)); U.uRes.value.set(a, b); U.uPx.value = dpr * s * clamp(Math.min(H, W * 1.1) / 640, .62, 1.7);
    if (glow) glow.resize(a, b, W / H);
  }
  function setQuality(q) {
    low = q === 'low'; if (low && glow) { glow.dispose(); glow = null; }
    if (!low && !glow) glow = createGlow(renderer);
    buildFloor(); resize(W, H);
  }
  function render() { if (bake) { renderer.setRenderTarget(bake); renderer.render(bakes, flat_); renderer.setRenderTarget(null); } if (!glow) return renderer.render(scene, camera); glow.split = still ? 0 : big.fly * .5 + shake * .8; glow.render(scene, camera, since); }
  function dispose() { if (glow) glow.dispose(); sparks.dispose(); bake?.dispose(); for (const x of [floor, stars, hoop, ...lay.map(l => l.ink)]) { x.dispose(); x.mesh.material.dispose(); } for (const l of lay) l.fill.dispose(); haze.geometry.dispose(); haze.material.dispose(); rowTex.dispose(); webTex.dispose(); forms.dispose(); renderer.dispose(); }
  setQuality(quality);
  return { scene, camera, renderer, update, render, resize, setQuality, punch, dispose, debug: { shock, boom, U, lay, sparks } };
}
