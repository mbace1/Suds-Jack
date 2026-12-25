// The picture: a glowing grid on black that everything shakes, rings to take,
// blades to miss, a spark in two arcs that is you, and a figure on the horizon.
// All of it is lines, and none of it is a picture of anything.
// Reads S (DESIGN.md) once a frame and never changes it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LANES, MID, LANE_W, K, RISE, PLAYER_DEPTH, WAVES, river, big, bendAt, heightAt, zOf } from './space.js?v=3';
import { Lines, Fills, lineMaterial } from './lines.js?v=1';
import { PLACES } from './places.js?v=2';

const TAU = Math.PI * 2, MAXROWS = 40, SHOCKS = 12, WELLS = 10;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = (rate, dt) => 1 - Math.exp(-rate * dt), rnd = (a, b) => a + Math.random() * (b - a);
const C = h => new THREE.Color(h);
// These never change from wave to wave: round and cold or gold is yours, sharp and hot is not. You are the only white.
const INK = { bomb: C('#25d6ff'), lit: C('#ffd21f'), fuse: C('#ff9a2e'), spin: C('#ff2fd0'), spike: C('#ff5a14'), dart: C('#5dff3a'), you: C('#eaf4ff'), white: C('#ffffff') };

const GRID = /* glsl */`
  uniform sampler2D uRows; uniform vec3 uRow, uGrid, uHot; uniform vec2 uBend; uniform float uWall, uLow; uniform vec4 uS[${SHOCKS}], uW[${WELLS}];
  float cell(int l, int r){ return texelFetch(uRows, ivec2(clamp(l,0,8), clamp(r,0,int(uRow.z)-1)), 0).r; }
  float ht(float l, float u){ l = clamp(l,0.,8.); u = clamp(u,0.,uRow.z-1.); int a = int(floor(l)), b = int(floor(u)); vec2 f = vec2(l-float(a), u-float(b));
    return mix(mix(cell(a,b),cell(a+1,b),f.x), mix(cell(a,b+1),cell(a+1,b+1),f.x), f.y); }
  vec3 grid(vec3 g, out float heat){
    float l = g.x/${LANE_W} + 4., off = max(abs(l-4.)-4., 0.), h = ht(l, g.z), z = (uRow.x + g.z*uRow.y - ${PLAYER_DEPTH})*${K.toFixed(4)};
    vec3 p = vec3(g.x, h*${RISE}*mix(1., .3, min(off*.4, 1.)), z); heat = smoothstep(.34, .62, h)*(1.-min(off,1.));
    float w = (z-uWall)/3.4; if (uWall < 0.) { float e = exp(-w*w)*smoothstep(-64.,-40.,uWall); p.y += e*5.2; heat = max(heat, e*1.2); }
    for (int i = 0; i < ${SHOCKS}; i++) { vec4 s = uS[i]; if (s.w <= 0.) continue; vec2 d = p.xz - s.xy; float r = length(d)+.001, k = (r-s.z)/(1.1+s.z*.09), e = exp(-k*k)*s.w; p.y += min(e*.95, 1.7)*smoothstep(6., -1., p.z); p.xz += d/r*min(e*1.05, .62); heat += e*.62; }
    for (int i = 0; i < ${WELLS}; i++) { vec4 s = uW[i]; if (s.z == 0.) continue; vec2 d = p.xz - s.xy; float e = exp(-dot(d,d)/(s.w*s.w)); p.y -= e*s.z; p.xz -= d*e*.32*sign(s.z); heat += e*abs(s.z)*.42; }
    float b = max(0., -p.z-8.)/54.; p.xy += vec2(uBend.x*15., uBend.y*7.)*b*b; return p;
  }`;
const GRID_AT = /* glsl */`
  float ha, hb; vec3 a = grid(iA.xyz, ha), b = grid(iB.xyz, hb); vec3 me = position.x < 0. ? a : b; float hh = position.x < 0. ? ha : hb;
  float far = smoothstep(-78., -30., me.z), side = 1. - smoothstep(7., 25., abs(iA.x + iB.x)*.5);
  col = mix(uGrid*iC.a, uHot*(.35 + iC.a), clamp(hh, 0., 1.)) * (.1 + .9*far) * (.12 + .88*side) * (1. + max(hh-1., 0.)*.6);`;

export function createNeon({ canvas, quality = 'high' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, .3, 900);
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 960, H = 540, low = quality === 'low', composer = null, bloom = null;
  renderer.setClearColor(0x000000, 1);

  const rowData = new Float32Array(LANES * MAXROWS), rowTex = new THREE.DataTexture(rowData, LANES, MAXROWS, THREE.RedFormat, THREE.FloatType); rowTex.needsUpdate = true;
  const V4 = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), col = () => ({ value: new THREE.Color() });
  const U = {
    uRes: { value: new THREE.Vector2(960, 540) }, uPx: { value: 1 }, uRows: { value: rowTex }, uRow: { value: new THREE.Vector3(0, .036, 31) }, uGrid: col(), uHot: col(), uFar: col(), uFar2: col(), uHaze: col(),
    uBend: { value: new THREE.Vector2() }, uWall: { value: 1 }, uS: V4(SHOCKS), uW: V4(WELLS), uPlace: { value: new THREE.Vector4(0, 0, 1, -92) }, uDrawn: { value: 0 }, uUp: { value: .7 },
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
  let floor = null;
  function buildFloor() {
    if (floor) { scene.remove(floor.mesh); floor.dispose(); floor.mesh.material.dispose(); }
    const half = low ? 1 : 2, reach = low ? 14 : 20, back = -8, front = 31, c = { r: 1, g: 1, b: 1 };
    floor = new Lines((reach * 2 * half + 1) * (front - back) * 2 + (front - back) * half * (reach * 2 * half), lineMaterial(U, { head: GRID, where: GRID_AT }));
    for (let i = -reach * half; i <= reach * half; i++) { const main = i % half === 0, x = i / half * LANE_W; for (let u = back; u < front; u += .5) floor.add(x, 0, u, x, 0, u + .5, c, main ? .8 : .2, main ? 1 : .7, main ? 6 : 3); }
    for (let j = back * half; j < front * half; j++) { const main = j % half === 0; for (let i = -reach * half; i < reach * half; i++) floor.add(i / half * LANE_W, 0, j / half, (i + 1) / half * LANE_W, 0, j / half, c, main ? .62 : .2, main ? 1 : .7, main ? 6 : 3); }
    floor.send(); put(floor.mesh, 0);
  }

  // ---- stars, and the place on the horizon, which draws itself in at the start of its wave
  const stars = new Lines(260, lineMaterial(U)); { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const x = (r() * 2 - 1) * 210, y = 3 + r() * 120, w = r(); stars.add(x, y, -110, x + .12, y, -110, { r: .6 + r() * .4, g: .7, b: 1 }, .15 + w * w * .8, .5 + w * .4, 3); } stars.send(); put(stars.mesh, -9); }
  const place = new Lines(1100, lineMaterial(U, { head: 'uniform vec4 uPlace; uniform float uDrawn; uniform vec3 uFar, uFar2;',
    where: `vec3 a = vec3(iA.xy*uPlace.z + uPlace.xy, uPlace.w), b = vec3(iB.xy*uPlace.z + uPlace.xy, uPlace.w); b = mix(a, b, clamp((uDrawn - iC.g)*14., 0., 1.));
      col = mix(uFar, uFar2, iC.r) * iC.a * step(iC.g, uDrawn) * (1. + 3.*(1. - smoothstep(0., .12, uDrawn - iC.g)));` })); put(place.mesh, -8);
  let placed = -1;
  function setPlace(n) { const i = (Math.max(1, n) - 1) % PLACES.length; if (i === placed) return; placed = i; place.clear(); const L = PLACES[i]; L.forEach(([ax, ay, bx, by, k, hot], j) => place.add(ax, ay, 0, bx, by, 0, { r: hot, g: j / L.length, b: 0 }, k * .62, 1.5, 6)); place.send(); U.uDrawn.value = 0; }

  // things, then the trail, then you over it: each a layer of dark shapes with lines on it
  const lay = [[1600, 5200], [8, 260], [80, 260]].map(([f, l], i) => { const o = { fill: new Fills(f), ink: new Lines(l, lineMaterial(U)) }; put(o.fill.mesh, 2 + i * 2); put(o.ink.mesh, 3 + i * 2); return o; });
  let { fill, ink } = lay[0]; const onto = i => { ({ fill, ink } = lay[i]); };
  const seg = (a, b, c, k, w, s) => ink.add(a[0], a[1], a[2], b[0], b[1], b[2], c, k, w, s);
  const path = (P, c, k, w, s, shut) => { for (let i = 1; i < P.length; i++) seg(P[i - 1], P[i], c, k, w, s); if (shut) seg(P[P.length - 1], P[0], c, k, w, s); };

  // ---- sparks: every one is a line as long as it is fast
  const MAX = 1500, sp = Array.from({ length: MAX }, () => ({ life: 0 })); let si = 0;
  function spark(x, y, z, vx, vy, vz, c, life, g = 0, w = .9) { const p = sp[si = (si + 1) % (low ? 500 : MAX)]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.c = c; p.life = p.max = life; p.g = g; p.w = w; }
  function boom(x, y, z, n, v, cs, life = .8, up = .35) { if (low) n *= .45; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.acos(rnd(-.55, 1)), s = v * (.25 + Math.random() ** 1.6), c = cs[i % cs.length], X = Math.cos(a) * Math.sin(e), Y = Math.cos(e) * .8, Z = Math.sin(a) * Math.sin(e), o = rnd(.4, .8); spark(x + X * o, y + Y * o, z + Z * o, X * s, Y * s + v * up * .3, Z * s, c, life * rnd(.5, 1.25), 0, rnd(.6, 1.1)); } }
  const rings = []; const ring = (x, y, z, r, v, c, life, flat = true) => { rings.push({ x, y, z, r, v, c, life, max: life, flat }); if (rings.length > 14) rings.shift(); };
  let sh = 0; function shock(x, z, amp, speed = 17) { const s = U.uS.value[sh = (sh + 1) % SHOCKS]; s.set(x, z, .2, amp * (still ? .4 : 1)); s.v = speed; s.d = speed > 30 ? .7 : 1.7; }
  function drawSparks(dt, move) {
    for (const p of sp) {
      if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) continue;
      const d = Math.exp(-2.5 * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt + move * .8; if (p.y < .05 && p.vy < 0) { p.y = .05; p.vy *= -.7; }
      const k = p.life / p.max, l = .075; if (p.z > 7) continue; ink.add(p.x, p.y, p.z, p.x - p.vx * l, p.y - p.vy * l, p.z - p.vz * l, p.c, Math.min(1, k * 1.8, .25 + (p.max - p.life) * 9), p.w * clamp(.8 - (p.z + 3) * .09, .22, .8), 3.4);
    }
    for (const r of rings) { if (r.life <= 0) continue; r.life -= dt; r.r += r.v * dt; r.v *= Math.exp(-2.2 * dt); r.z += move * .8; const k = Math.max(0, r.life / r.max), n = 30; let q; for (let i = 0; i <= n; i++) { const a = TAU * i / n, c = Math.cos(a) * r.r, s = Math.sin(a) * r.r, p = r.flat ? [r.x + c, r.y, r.z + s] : [r.x + c, r.y + s, r.z]; if (q) seg(q, p, r.c, k, 1.3, 8); q = p; } }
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
  function halo(x, y, z, r, c, k) { let q; for (let i = 0; i <= 22; i++) { const a = TAU * i / 22, p = [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; if (q) seg(q, p, c, k, 1.1, 7); q = p; } }
  function spinner(x, y, z, t, ph) {          // four blades and a hub: land on it
    const a0 = t * 5.2 + ph, r = .62, c = INK.spin; for (let i = 0; i < 4; i++) { const a = a0 + i * TAU / 4, p0 = [x, y, z], p1 = [x + Math.cos(a) * r, y + Math.sin(a) * r, z], p2 = [x + Math.cos(a + .78) * r * .78, y + Math.sin(a + .78) * r * .78, z]; fill.tri(p0, p1, p2, c, .22, .8); path([p0, p1, p2], c, 1.1, 1.4, 8, true); }
  }
  function spike(x, y, z, t, ph) {            // a tall one that turns: go round it, or well over it
    const a0 = t * 2.4 + ph, c = INK.spike, top = [x, y + 1.35, z], B = []; for (let i = 0; i < 4; i++) { const a = a0 + i * TAU / 4; B.push([x + Math.cos(a) * .46, y + .34, z + Math.sin(a) * .46]); }
    const low_ = [x, y + .02, z]; for (let i = 0; i < 4; i++) { fill.tri(B[i], B[(i + 1) % 4], top, c, .12, .7); seg(B[i], top, c, 1.15, 1.4, 8); seg(B[i], low_, c, .8, 1.1, 6); seg(B[i], B[(i + 1) % 4], c, 1, 1.2, 7); }
  }
  function dart(x, y, z, t, ph) {             // two arrowheads, one behind the other, at head height
    const c = INK.dart, r = Math.sin(t * 3 + ph) * .3, cr = Math.cos(r), sr = Math.sin(r), at = (a, b, d) => [x + a * cr - b * sr, y + a * sr + b * cr, z + d];
    const n = at(0, 0, .8), l = at(-.98, .06, -.4), e = at(.98, .06, -.4), b = at(0, .2, -.12); fill.tri(n, l, b, c, .18, .75); fill.tri(n, e, b, c, .12, .75); path([n, l, b, e, n], c, 1.15, 1.4, 8);
    const d = -.55 - .18 * Math.sin(t * 9 + ph); path([at(-.7, .05, d - .36), at(0, .14, d + .16), at(.7, .05, d - .36)], c, .75, 1.1, 6);
  }
  const cyc = C('#fff');
  function coin(x, y, z, t) {                 // every colour at once, and it points up, which is where it throws you
    const r = .62; let q; for (let i = 0; i <= 28; i++) { const a = TAU * i / 28, p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; cyc.setHSL((i / 28 + t * .6) % 1, 1, .6); if (q) seg(q, p, cyc, 1.2, 1.8, 11); q = p; }
    for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3) % 1, h = -.42 + u * .72, w = .26 * Math.sin(Math.PI * Math.min(1, u * 1.1 + .1)); path([[x - w, y + h - .13, z], [x, y + h + .1, z], [x + w, y + h - .13, z]], INK.white, Math.sin(Math.PI * u) * 1.1, 1.4, 6); }
  }

  // ---- you: a splinter of light held in two arcs, and the line you leave behind.
  // The arcs say what you can do: shut on the grid, flung open when you glide,
  // turning over in a jump, and they fill with gold as the charge does.
  const q3 = new THREE.Vector3(), TRAIL = 34, J = { x: 0, y: 0, roll: 0, pitch: 0, spin: 0, air: 0, spread: 0, turn: 0, full: 0, was: true, trail: Array.from({ length: TRAIL }, () => ({ x: 0, y: 0, z: 99, k: 0 })), n: 0, step: 0 };
  function you(S, dt, gy, move) {
    const p = S.player, t = S.t, F = big.fly, up = p.up * big.up, x = (p.lane - MID) * LANE_W, title = S.mode === 'title' ? 1 : 0; J.x = x; J.y = gy + up;
    const air = p.onGround ? 0 : 1; J.air += (air - J.air) * ease(14, dt); J.spread += ((p.floating || (air && p.vz < 0) ? 1 : 0) - J.spread) * ease(9, dt); J.full += ((S.suds || 0) - J.full) * ease(6, dt);
    if (air && J.was) J.spin = TAU; J.was = !air; J.spin *= Math.exp(-(p.floating ? 9 : 4.2) * dt);
    J.roll += (-(p.input || 0) * (.42 + F * .35) - J.roll) * ease(10, dt); J.pitch += ((air ? clamp(p.vz * .05, -.5, .5) : 0) + F * .25 - J.pitch) * ease(8, dt); J.turn += (title - J.turn) * ease(title ? 30 : 7, dt);
    const s = 1.2 + J.turn * .15, cy = J.y + .62 + Math.sin(t * 3.1) * .05 + (camera.aspect < 1 ? J.turn * 1.5 : 0), roll = J.roll + J.turn * Math.sin(t * .7) * .35, pit = J.pitch + J.turn * .55, yaw_ = J.turn * t * .6, ct = Math.cos(yaw_), st = Math.sin(yaw_), cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pit), sp_ = Math.sin(pit);
    const at = (a, b, c) => { const a0 = a; a = (a0 * ct + c * st) * s; c = (c * ct - a0 * st) * s; b *= s; const y1 = b * cp - c * sp_, z1 = c * cp + b * sp_; return [x + a * cr - y1 * sr, cy + a * sr + y1 * cr, z1]; };

    // the line behind you rides back with the grid, so a jump leaves its own arc standing in the air
    for (const q of J.trail) q.z += move; J.step += move; if (J.step > .16) { J.step = 0; const q = J.trail[J.n = (J.n + 1) % TRAIL]; q.x = x; q.y = cy - .04; q.z = .5; q.k = S.mode === 'play' ? 1 : .5; }
    if (S.mode === 'over') { for (const q of J.trail) q.k *= Math.exp(-6 * dt); return; }
    onto(1); let a = [x, cy - .04, .42 * s]; for (let i = 0; i < TRAIL; i++) { const q = J.trail[(J.n - i + TRAIL) % TRAIL]; if (q.z > 5.6 || q.z < .3) break; const b = [q.x, q.y, q.z], k = q.k * (1 - i / TRAIL) ** 1.4; for (const d of [-1, 1]) { const w = d * (.05 + .2 * J.spread + .1 * F) * s; seg([a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], U.uHot.value, k * .7, 1, 6); } a = b; }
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
    onto(0);
    if (p.up > .3 && F < .3) halo(x, gy + .05, 0, .34 + .1 * Math.sin(t * 9), c, .4);
    if (p.boosting && Math.random() < dt * 60) spark(x + rnd(-.4, .4), cy + rnd(-.3, .3), .3, rnd(-1, 1), rnd(-2, 0), rnd(4, 9), INK.lit, .5);
  }

  // ---------------------------------------------------------------- each frame
  let camX = 0, lean = 0, lift = 0, fov = 60, shake = 0, kick = 0, dip = 0, waveNow = 0, ground = 0, yaw = 0, warm = 0, lastTravel = null, face = -1, air = 0, waveWas = 0;
  function punch(kind) {
    if (kind === 'hurt' || kind === 'over') shake = 1; else if (kind === 'lit') { kick = Math.max(kick, .8); shake = Math.max(shake, .16); } else if (kind === 'collect') kick = Math.max(kick, .3);
    else if (kind === 'boost' || kind === 'peakjump') kick = 1.3; else if (kind === 'land') dip = Math.max(dip, .45); else if (kind === 'stomp') { dip = 1; shake = Math.max(shake, .35); } else if (kind === 'wash') { dip = 1; shake = Math.max(shake, .75); }
  }
  const COLD = [INK.bomb, INK.white, INK.bomb], GOLD = [INK.lit, INK.fuse, INK.white, INK.lit], PINK = [INK.spin, INK.white, INK.spin], byKind = { crawler: INK.spin, spike: INK.spike, dart: INK.dart, boost: INK.lit, orb: INK.bomb };
  const v = { x: 0, y: 0, z: 0 };
  function where(S, lane, depth, up) { const z = zOf(depth), b = bendAt(z); v.x = (lane - MID) * LANE_W + b.x; v.y = heightAt(S.rows, lane, depth) + (up || 0) * ((up || 0) > .6 ? big.up : 1) + b.y; v.z = z; return v; }
  function events(S) {
    for (const e of S.events) {
      const { x, y, z } = where(S, e.lane, e.depth, e.up); punch(e.type);
      if (e.type === 'collect') { boom(x, y + .5, z, 46, 10, COLD, .6); shock(x, z, .55); }
      else if (e.type === 'lit') { boom(x, y + .5, z, 170, 16, GOLD, .95); shock(x, z, 1.25); ring(x, y + .5, z, .3, 9, INK.lit, .5, false); }
      else if (e.type === 'stomp') { boom(x, y + .4, z, 190, 16, PINK, .9, 1); shock(x, z, 1.7); ring(x, .3, z, .3, 13, INK.spin, .6); }
      else if (e.type === 'boost') { for (let i = 0; i < 60; i++) { const c = C('#fff').setHSL(i / 60, 1, .6); spark(x, y + .5, z, Math.cos(i) * rnd(3, 11), rnd(2, 12), Math.sin(i) * rnd(2, 8), c, rnd(.5, 1.1)); } shock(x, z, 1.4); }
      else if (e.type === 'land') shock(x, z, e.big ? 1.9 : .6); else if (e.type === 'jump') shock(x, z, .35);
      else if (e.type === 'peakjump') { shock(x, z, e.big ? 2 : .9); if (e.big) { boom(x, y + .3, z, 90, 16, [INK.white, U.uHot.value], .9, 2); } }
      else if (e.type === 'near') { const s = Math.sign(x - J.x) || 1; for (let i = 0; i < 9; i++) spark(J.x + s * .5, J.y + rnd(.3, 1.2), 0, s * rnd(0, 2), rnd(-1, 2), rnd(4, 9), INK.white, .35); }
      else if (e.type === 'hurt' || e.type === 'over') { boom(J.x, J.y + .8, 0, e.type === 'over' ? 420 : 170, e.type === 'over' ? 24 : 18, [INK.you, INK.white, U.uHot.value, INK.lit], e.type === 'over' ? 1.7 : 1.1); shock(J.x, 0, 2.4, 22); shock(J.x, 0, 1.4, 12); ring(J.x, J.y + .8, 0, .3, 17, INK.white, .7, false); }
      else if (e.type === 'wash') { shock(x, z, 3, 62); shock(x, z, 2, 40); ring(x, .4, z, .4, 60, INK.white, 1); ring(x, .4, z, .4, 44, U.uHot.value, 1.1); for (const o of seen.values()) if (o.kind !== 'orb' && o.kind !== 'boost' && !o.now) boom(o.x, o.y, o.z, 46, 13, [byKind[o.kind], INK.white, byKind[o.kind]], 1.1); }
      else if (e.type === 'start') { shock(0, -4, 2, 46); U.uDrawn.value = 0; }
    }
  }

  function update(S) {
    const dt = Math.min(S.dt || 0, .05), p = S.player, t = S.t || 0, tall = camera.aspect < 1;
    if (!waveNow) { palette(S.wave, 1); waveNow = S.wave; } else if (waveNow !== S.wave) { waveNow = S.wave; warm = 1.6; }
    if (warm > 0) { warm -= dt; palette(waveNow, warm <= 0 ? 1 : ease(3.4, dt)); } setPlace(S.wave); U.uDrawn.value = Math.min(2, U.uDrawn.value + dt * (still ? 9 : .55));
    // the great wave: where it stands, and whether it has thrown you
    if (S.mode !== 'play' || p.onGround) air = 0; else if (S.wave !== waveWas) air = 1; waveWas = S.wave;
    big.fly += (air - big.fly) * ease(air ? 3.2 : 6, dt); big.up = 1 + 1.25 * big.fly; big.wall = 1;
    if (S.mode === 'play' && !air) for (const r of S.rows) { let m = 1; for (let l = 0; l < LANES; l++) m = Math.min(m, r.heights[l]); if (m > .5) { big.wall = (r.depth - PLAYER_DEPTH) * K; break; } } U.uWall.value = big.wall;
    const n = Math.min(S.rows.length, MAXROWS); for (let r = 0; r < n; r++) for (let l = 0; l < LANES; l++) rowData[r * LANES + l] = S.rows[r].heights[l]; if (n > 1) U.uRow.value.set(S.rows[0].depth, (S.rows[n - 1].depth - S.rows[0].depth) / (n - 1), n); rowTex.needsUpdate = true;
    const travel = S.travel || 0, move = lastTravel === null ? 0 : clamp((travel - lastTravel) * K, 0, 6); lastTravel = travel;
    const run = travel * K; river.bend += (Math.sin(run * .0062) * .7 + Math.sin(run * .0137 + 1) * .3 - river.bend) * ease(.8, dt); river.rise += (Math.sin(run * .0049 + 2) * .35 - river.rise) * ease(.8, dt); U.uBend.value.set(river.bend, river.rise);
    for (const s of U.uS.value) if (s.w > 0) { s.z += (s.v || 17) * dt; s.w *= Math.exp(-(s.d || 1.7) * dt); s.y += move * .8; if (s.w < .02) s.w = 0; }

    const gy = heightAt(S.rows, p.lane, PLAYER_DEPTH); ground += (gy - ground) * ease(7, dt);
    // camera: on a tall screen it stands back until all nine lanes fit beside you
    const k = still ? 0 : 1, F = big.fly, up_ = p.up * big.up, loom = big.wall < 0 ? clamp((big.wall + 46) / 40, 0, 1) : 0; shake = Math.max(0, shake - dt * 1.7); kick *= Math.exp(-7 * dt); dip *= Math.exp(-6 * dt);
    const show = S.mode === 'title' ? 1 : S.mode === 'over' ? .4 : 0; face = face < 0 ? show : face + (show - face) * ease(2.6, dt);
    const want = (tall ? 66 : 60) + (p.boosting ? 9 : 0) + kick * 1.6 * k + F * 7 * (still ? .3 : 1) - face * 6; fov += (want - fov) * ease(9, dt); camera.fov = fov;
    const half = Math.tan(33 * Math.PI / 180) * camera.aspect, back = tall ? clamp(3.75 / half, 7.6, 18) : 7.6, high = tall ? back * .42 + .5 : 4.35, title = S.mode === 'title' ? 1 : 0;
    camX += ((p.lane - MID) * LANE_W * mix(tall ? .76 : .55, .92, F) + title * (tall ? 0 : -1.7) - camX) * ease(7, dt); lean += ((p.input || 0) - lean) * ease(6, dt); lift += (Math.min(p.up, 6) - lift) * ease(p.up > lift ? 7 : 5, dt); yaw += (river.bend * .075 - yaw) * ease(1.5, dt);
    const s2 = shake * shake * k, sx = (Math.sin(t * 71) + Math.sin(t * 43 + 1)) * .24 * s2, sy = (Math.sin(t * 59 + 2) + Math.sin(t * 37)) * .2 * s2;
    camera.position.set(camX + sx, mix(mix(high - loom * 1.1 + ground * .45 + lift * .42, ground + up_ + (tall ? 2.1 : 1.7), F), tall ? 3.4 : 2.5, face) - dip * .28 * k + sy, mix(mix(back, tall ? back * .8 : 5.4, F), tall ? 9.6 : 5.6, face) - kick * .22 * k);
    const pitch = mix(mix(tall ? .165 : .19, tall ? .25 : .17, F) - loom * (tall ? .07 : .05), tall ? .3 : .13, face); camera.rotation.set(-pitch - lift * .012 * (1 - F) + dip * .008 * k, -yaw * (tall ? .3 : 1) - lean * .018, -lean * (.035 + F * .07) * k + sx * .05, 'YXZ'); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // the horizon, and the place standing on it
    const hb = bendAt(-66), halfW = 98 * Math.tan(fov * Math.PI / 360) * camera.aspect, sc = tall ? clamp(halfW / 30, .5, 1.1) : clamp(halfW / 62, .7, 1.12); U.uPlace.value.set(camera.position.x + hb.x * .8 + title * (tall ? 0 : 14), hb.y + .6 + camera.position.y * .5, sc, -92); stars.mesh.position.set(camera.position.x, hb.y * .4, 0);
    q3.set(camera.position.x, U.uPlace.value.y, -92).project(camera); U.uUp.value = q3.y;

    // everything that moves is drawn again from nothing
    onto(0); for (const l of lay) { l.fill.clear(); l.ink.clear(); } const wells = U.uW.value; let w = 0; for (const o of seen.values()) o.now = false;
    wells[w++].set((p.lane - MID) * LANE_W, 0, S.mode === 'over' ? 0 : .5 * Math.max(0, 1 - p.up * .5), 1.5);
    const T = S.things; for (let i = 0; i < T.length; i++) {       // far to near is how they were laid, near enough
      const o = T[i]; if (!o.alive || o.depth < -.02) continue; const { x, y, z } = where(S, o.lane, o.depth, o.up), q = seen.get(o.id) || {}; q.kind = o.kind; q.x = x; q.y = y + .5; q.z = z; q.now = true; seen.set(o.id, q); if (z > 6) continue;
      const g = y - (o.up || 0) * ((o.up || 0) > .6 ? big.up : 1);
      if (o.up > .4 && !o.fly && z > -48) { for (let d = 0; d < 4; d++) { const a = g + (y + (o.kind === 'dart' ? 0 : .05) - g) * d / 4; ink.add(x, a, z, x, a + (y - g) * .12, z, byKind[o.kind], .35, .8, 3); } halo(x, g + .04, z, .26, byKind[o.kind], .35); }
      if (o.kind === 'orb') { orb(x, y + .55, z, o.lit, t, o.phase, dt); if (o.lit) { halo(x, g + .05, z, .75 + ((t * 1.7) % 1) * .7, INK.lit, 1 - (t * 1.7) % 1); if (w < WELLS) wells[w++].set(x, z, -.55, 1.9); } }
      else if (o.kind === 'boost') { coin(x, y + .75, z, t); if (w < WELLS) wells[w++].set(x, z, -.4, 1.6); }
      else if (o.kind === 'crawler') { spinner(x, y + .6, z, t, o.phase); if (w < WELLS && z > -40) wells[w++].set(x, z, .75, 1.4); }
      else if (o.kind === 'spike') { spike(x, y, z, t, o.phase); if (w < WELLS && z > -30) wells[w++].set(x, z, .6, 1.1); }
      else dart(x, y + .1, z, t, o.phase);
    }
    while (w < WELLS) wells[w++].z = 0;
    events(S); for (const [id, o] of seen) if (!o.now) seen.delete(id);
    if (F > .1 && !still) for (let i = 0; i < 3; i++) if (Math.random() < dt * 40 * F) spark(J.x + rnd(-9, 9), J.y + rnd(-4, 5), -26, 0, 0, 34, INK.white, .9, 0, .7);
    you(S, dt, gy, move); drawSparks(dt, move); for (const l of lay) { l.fill.send(); l.ink.send(); }
  }

  function resize(w, h) {
    W = Math.max(1, w); H = Math.max(1, h); const dpr = Math.min(globalThis.devicePixelRatio || 1, low ? 1.25 : 2);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); U.uRes.value.set(W * dpr, H * dpr); U.uPx.value = dpr * clamp(Math.min(H, W * 1.1) / 640, .62, 1.7);
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(W, H); }
  }
  function setQuality(q) {
    low = q === 'low'; if (low && composer) { composer.dispose(); bloom.dispose(); composer = bloom = null; }
    if (!low && !composer) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })); composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .4, .4, .42); composer.addPass(bloom); composer.addPass(new OutputPass()); }
    buildFloor(); resize(W, H);
  }
  function render() { if (composer) composer.render(); else renderer.render(scene, camera); }
  function dispose() { if (composer) { composer.dispose(); bloom.dispose(); } for (const x of [floor, stars, place, ...lay.map(l => l.ink)]) { x.dispose(); x.mesh.material.dispose(); } for (const l of lay) l.fill.dispose(); haze.geometry.dispose(); haze.material.dispose(); rowTex.dispose(); renderer.dispose(); }
  setQuality(quality);
  return { scene, camera, renderer, update, render, resize, setQuality, punch, dispose, debug: { shock, boom, U, lay, spark: () => sp } };
}
