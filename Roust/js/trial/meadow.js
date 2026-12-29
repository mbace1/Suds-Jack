// A trial, not part of the game: the meadow with the grass simulated on the graphics card.
// Rules, controls, Ronnie, the bird and the flowers are the game's own. What is new: every blade is a small
// spring with a memory. It bows to the wind, is trodden flat, stays down a while and swings back up.
import * as THREE from 'three';
import { Fn, If, uniform, uniformArray, instancedArray, instanceIndex, attribute, varyingProperty, vec2, vec3, vec4, float, texture, hash, mix, smoothstep, step, sin, cos, fract, floor, abs, max, min, length, normalize, dot, clamp, pow, select, positionGeometry, positionWorld, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, cross, dFdx, dFdy, Discard, pass, screenUV } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { Sim } from '../core/sim.js?v=10';
import { GRID } from '../core/land.js?v=10';
import { Input } from '../input.js?v=10';
import { Pen, hueTones, shared } from '../draw/pen.js?v=10';
import { drawRonnie, drawMoments } from '../draw/figures.js?v=10';
import { drawBird } from '../draw/bird.js?v=10';

const STEP = 1 / 120, $ = q => document.getElementById(q), touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, gl = new URLSearchParams(location.search).has('gl');
document.body.classList.toggle('touch', touch);
const canvas = $('view'), renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: gl });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; // the game mixes its colours by eye, so nothing converts them
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.1, 420);
await renderer.init();

// ---- the run ----
const sim = new Sim('simple', { seed: 77, map: true }); sim.hatch(); for (let k = 0; k < 3; k++) { sim.offer(); sim.take(sim.pills[k % 3]); sim.pills = []; } sim.m.size = 1; const enter = () => { sim.enterWonder('meadow'); sim.events.length = 0; }; enter();
const input = new Input(canvas, document.querySelectorAll('#pads button')); input.live = true; input.onPause = () => {}; input.pitch = -0.1; const land = sim.here.arena.land || sim.land;

// ---- shared by every shader ----
const half = new Uint16Array(land.grid.length); land.grid.forEach((v, i) => { half[i] = THREE.DataUtils.toHalfFloat(v); });
const map = new THREE.DataTexture(half, GRID.SIZE, GRID.SIZE, THREE.RedFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping; map.needsUpdate = true;
const T = uniform(0), dt = uniform(0.016), hero = uniform(new THREE.Vector3()), speed = uniform(new THREE.Vector2()), press = uniform(1), res = uniform(new THREE.Vector2(1, 1)), SUN = normalize(vec3(0.42, 0.26, -0.87));
const waves = uniformArray(Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)), 'vec4'), tints = uniformArray(sim.here.blooms.map(b => new THREE.Vector3(...hueTones(b.hue)[0])), 'vec3'); // where colour has been woken: x, z, how far it has spread
const ground = Fn(([p]) => texture(map, p.div(GRID.CELL).add(GRID.HALF / GRID.CELL + 0.5).div(GRID.SIZE)).level(0).r);
const wind = Fn(([p]) => sin(dot(p, vec2(0.16, 0.11)).sub(T.mul(1.7))).mul(0.6).add(sin(dot(p, vec2(-0.07, 0.31)).sub(T.mul(2.6))).mul(0.28)).add(sin(p.x.mul(0.9).add(p.y.mul(0.7)).sub(T.mul(4.2))).mul(0.12)));
const soft = Fn(([p]) => { const i = floor(p), f = fract(p), u = f.mul(f).mul(float(3).sub(f.mul(2))), n = q => fract(sin(dot(q, vec2(127.1, 311.7))).mul(43758.5)); return mix(mix(n(i), n(i.add(vec2(1, 0))), u.x), mix(n(i.add(vec2(0, 1))), n(i.add(vec2(1, 1))), u.x), u.y); });
// Pencil grey until a flower wakes it; then the colours of the flowers, melting into each other.
const field = Fn(([p, r]) => {
  const sum = vec3(0).toVar(), all = float(0.0001).toVar(), lit = float(0).toVar(), edge = float(0).toVar(), w = soft(p.mul(0.09)).mul(9);
  for (let i = 0; i < 6; i++) { const q = waves.element(i), d = length(p.sub(q.xy)).add(w), k = smoothstep(q.z, q.z.sub(9), d), near = k.div(d.mul(d).mul(0.004).add(1)); sum.addAssign(tints.element(i).mul(near)); all.addAssign(near); lit.assign(max(lit, k)); edge.assign(max(edge, smoothstep(3.5, 0, abs(d.sub(q.z.sub(2)))).mul(step(0, q.z)))); }
  const c = sum.div(all), warm = mix(c, vec3(1, 0.83, 0.42), soft(p.mul(0.21).add(7)).mul(0.35)); return vec4(mix(vec3(0.5, 0.5, 0.53).mul(r.mul(0.35).add(0.7)), warm.mul(r.mul(0.5).add(0.72)), lit), edge);
});
const haze = Fn(([dir]) => { const h = max(dir.y, 0), s = mix(vec3(0.98, 0.58, 0.30), vec3(0.20, 0.47, 0.62), smoothstep(0, 0.34, h)).toVar(); s.assign(mix(s, vec3(0.10, 0.10, 0.32), smoothstep(0.22, 0.9, h))); const a = max(dot(dir, SUN), 0); return s.mul(0.62).add(vec3(1, 0.62, 0.32).mul(pow(a, 7).mul(0.5))); });
const veil = Fn(([c, w]) => { const v = w.sub(cameraPosition), l = length(v); return mix(c, haze(normalize(v)), smoothstep(45, 190, l).mul(0.92)); });
const flat = o => { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, ...o }); m.toneMapped = false; return m; }, add = (g, m, order = 0) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; scene.add(q); return q; };
const project = w => cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(w, 1)));

// ---- sky and ground ----
{ const m = flat({ side: THREE.BackSide, depthWrite: false }), d = normalize(positionWorld.sub(cameraPosition)); m.colorNode = Fn(() => { const a = dot(d, SUN).acos(), c = haze(d).toVar(); c.addAssign(vec3(1, 0.86, 0.62).mul(smoothstep(0.125, 0.12, a).mul(0.42))); for (const [r, w, col] of [[0.155, 0.0022, [1, 0.8, 0.35]], [0.235, 0.0018, [0.95, 0.6, 0.35]], [0.262, 0.003, [0.55, 0.95, 0.4]]]) c.addAssign(vec3(...col).mul(smoothstep(w * 2.2, w * 0.4, abs(a.sub(r)))).mul(0.8)); const cl = soft(vec2(d.x.div(d.y.add(0.12)).mul(1.3).add(T.mul(0.02)), d.z.div(d.y.add(0.12)).mul(3.2))); return c.add(vec3(1, 0.7, 0.5).mul(smoothstep(0.55, 1, cl)).mul(smoothstep(0.02, 0.2, d.y)).mul(0.16)); })(); const s = add(new THREE.SphereGeometry(300, 40, 24), m, -2); s.onBeforeRender = () => {}; scene.userData.sky = s; }
{ const g = new THREE.PlaneGeometry(2, 2, 220, 220); g.rotateX(-Math.PI / 2); const vw = varyingProperty('vec3', 'gw'), m = flat({}); m.vertexNode = Fn(() => { const q = positionGeometry.xz, l = max(abs(q.x), abs(q.y)), p = q.mul(l.mul(l).mul(230).add(18)).add(hero.xz).toVar(); vw.assign(vec3(p.x, ground(p), p.y)); return project(vw); })(); m.colorNode = Fn(() => { const f = field(vw.xz, float(0.4)), y = vw.y.mul(0.8), line = smoothstep(0.09, 0.02, abs(fract(y).sub(0.5))).mul(0.10), far = smoothstep(10, 42, length(vw.sub(cameraPosition))); return veil(f.rgb.mul(mix(float(0.12), float(0.60).add(wind(vw.xz).mul(0.09)).add(soft(vw.xz.mul(0.8)).mul(0.14)), far)).add(line.mul(f.rgb)).add(f.rgb.mul(f.a.mul(0.5))), vw); })(); add(g, m, -1); }

// ---- grass ----
const NEAR = 0.3, MID = 0.35, SPAN = [24, 66, 190];
class Grass {
  constructor(N) {
    this.N = N; const a = Math.floor(N * NEAR), b = Math.floor(N * MID), place = instancedArray(N, 'vec4'), bend = instancedArray(N, 'vec4'), tone = instancedArray(N, 'vec4'); this.buffers = [place, bend, tone];
    // place: x, z, height, random. bend: lean x, z and its speed. tone: colour, trodden.
    this.step = Fn(() => {
      const P = place.element(instanceIndex), B = bend.element(instanceIndex), C = tone.element(instanceIndex), id = instanceIndex, span = select(id.lessThan(a), float(SPAN[0]), select(id.lessThan(a + b), float(SPAN[1]), float(SPAN[2])));
      const r1 = hash(id), r2 = hash(id.add(7919 * 131)), r3 = hash(id.add(104729 * 57)), q = fract(vec2(r1, r2).sub(hero.xz.div(span))).sub(0.5).mul(span), p = hero.xz.add(q).toVar(), old = P.xy.toVar(), moved = step(1, length(old.sub(p))), e = length(q).div(span.mul(0.5));
      const clump = soft(p.mul(0.55)).mul(0.55).add(soft(p.mul(0.13).add(31)).mul(0.65)), H = clump.mul(1.15).add(0.32).mul(r3.mul(0.6).add(0.62)).mul(smoothstep(1, 0.8, e)).mul(select(id.lessThan(a + b), float(1), smoothstep(17, 27, length(q)))).toVar(); // the wide far blades never grow up close
      const lean = B.xy.toVar(), v = B.zw.toVar(), trod = C.w.mul(moved.oneMinus()).toVar(), g = wind(p), gust = smoothstep(0.25, 0.95, wind(p.add(6))); lean.mulAssign(moved.oneMinus()); v.mulAssign(moved.oneMinus());
      const rest = vec2(0.8, 0.55).mul(g.mul(0.34).add(0.24).add(gust.mul(0.3))).add(vec2(r1, r2).sub(0.5).mul(0.55)), away = p.sub(hero.xz), d = length(away), dir = away.div(d.add(0.001)), hit = smoothstep(1.35, 0.35, d).mul(press);
      const go = dir.mul(0.9).add(speed.mul(0.09)), force = rest.sub(lean).mul(float(34).mul(trod.mul(0.93).oneMinus())).add(go.sub(lean).mul(hit.mul(260))).toVar();
      for (let i = 0; i < 6; i++) { const w = waves.element(i), o = p.sub(w.xy), l = length(o); force.addAssign(o.div(l.add(0.01)).mul(smoothstep(3, 0, abs(l.sub(w.z))).mul(step(0, w.z)).mul(w.w).mul(70))); }
      v.addAssign(force.mul(dt)); v.mulAssign(pow(float(0.018), dt)); lean.addAssign(v.mul(dt)); const big = length(lean); lean.mulAssign(min(1, float(0.97).div(max(big, 0.001)))); trod.assign(clamp(max(trod.sub(dt.mul(0.13)), hit), 0, 1));
      const f = field(p, r3); P.assign(vec4(p, H, r3)); B.assign(vec4(lean, v)); C.assign(vec4(f.rgb.add(f.rgb.mul(f.a.mul(1.6))), trod));
    })().compute(N);
    const blade = (n, from, count, wide) => { // a strip of n steps that narrows to a point
      const pos = [], idx = []; for (let i = 0; i < n; i++) pos.push(-1, i / n, 0, 1, i / n, 0); pos.push(0, 1, 0); for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); idx.push(n * 2 - 2, n * 2 - 1, n * 2); const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.instanceCount = count;
      const vc = varyingProperty('vec3', 'bc' + from), m = flat({}); m.vertexNode = Fn(() => {
        const i = instanceIndex.add(from), P = place.element(i), B = bend.element(i), C = tone.element(i), k = positionGeometry.y, H = P.z, L = B.xy, l2 = dot(L, L), base = vec3(P.x, ground(P.xy), P.y), up = H.mul(l2.mul(0.86).oneMinus().max(0.04).sqrt()), c = base.add(vec3(L.x.mul(H).mul(k).mul(k), up.mul(k).mul(k.mul(0.18).mul(l2).oneMinus()), L.y.mul(H).mul(k).mul(k)));
        const to = cameraPosition.sub(base), far = length(to), yaw = P.w.mul(43.7), own = vec3(cos(yaw), 0, sin(yaw)), face = normalize(vec3(to.z.negate(), 0, to.x)), side = normalize(mix(own, face, smoothstep(2, 14, far).mul(0.55).add(0.45))), w = max(float(wide).mul(P.w.mul(0.7).add(0.65)), far.mul(0.00125)).mul(pow(k.oneMinus(), 0.75)); // never thinner than a pixel, or it sparkles
        const see = normalize(base.sub(cameraPosition)), through = pow(max(dot(see, SUN), 0), 3).mul(k), sheen = smoothstep(0.35, 0.9, length(L)).mul(k).mul(0.4), dark = mix(float(0.13), float(1), k.mul(k)), col = C.rgb.mul(dark.mul(C.w.mul(0.35).oneMinus()).mul(0.66)).add(C.rgb.mul(vec3(1.1, 0.95, 0.6)).mul(through.mul(0.75))).add(vec3(1, 0.93, 0.78).mul(sheen.mul(0.3).add(pow(k, 7).mul(0.14))));
        const at = c.add(side.mul(positionGeometry.x.mul(w))); vc.assign(veil(col, at)); const v4 = project(at).toVar(); If(H.lessThan(0.03), () => { v4.assign(vec4(2, 2, 2, 1)); }); return v4; })(); m.colorNode = vc; return add(G, m, 1); };
    this.meshes = [blade(6, 0, a, 0.017), blade(3, a, b, 0.026), blade(1, a + b, N - a - b, 0.15)];
    // one blade in sixty carries a flower
    const F = Math.floor(a / 60), G = new THREE.InstancedBufferGeometry(), pos = [0, 0, 0], idx = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.66 : 1, w = i / 10 * 6.283; pos.push(Math.cos(w) * r, Math.sin(w) * r, 0); idx.push(0, 1 + i, 1 + (i + 1) % 10); } G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.instanceCount = F;
    const vc = varyingProperty('vec3', 'fc'), m = flat({}); m.vertexNode = Fn(() => { const i = instanceIndex.mul(60), P = place.element(i), B = bend.element(i), C = tone.element(i), H = P.z.mul(1.04), L = B.xy, l2 = dot(L, L), tip = vec3(P.x.add(L.x.mul(H)), ground(P.xy).add(H.mul(l2.mul(0.86).oneMinus().max(0.04).sqrt())), P.y.add(L.y.mul(H))), v = cameraViewMatrix.mul(vec4(tip, 1)), s = P.w.mul(0.045).add(0.05).mul(smoothstep(0.1, 0.5, P.z)), r = length(positionGeometry.xy); vc.assign(mix(vec3(1, 0.97, 0.85), C.rgb.mul(1.25).add(0.12), smoothstep(0, 0.6, r))); return cameraProjectionMatrix.mul(v.add(vec4(positionGeometry.xy.mul(s), 0, 0))); })(); m.colorNode = vc; this.meshes.push(add(G, m, 1));
  }
  drop() { for (const m of this.meshes) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } this.step.dispose?.(); for (const b of this.buffers) b.value.dispose?.(); }
}
// ---- petals: carried by the same wind, thrown up by a fast rider ----
const M = touch ? 6000 : 40000, petals = instancedArray(M, 'vec4'), drift = instancedArray(M, 'vec4');
const blow = Fn(() => { const P = petals.element(instanceIndex), V = drift.element(instanceIndex), id = instanceIndex, r = hash(id), r2 = hash(id.add(99991)), r3 = hash(id.add(77773)), span = float(80), q = fract(P.xz.sub(hero.xz).div(span).add(0.5)).sub(0.5).mul(span), p = vec3(hero.x.add(q.x), P.y, hero.z.add(q.y)).toVar(), v = V.xyz.toVar();
  If(V.w.lessThan(0.5), () => { p.assign(vec3(hero.x.add(r.sub(0.5).mul(span)), r3.mul(r3).mul(7), hero.z.add(r2.sub(0.5).mul(span)))); v.assign(vec3(0)); });
  const g = wind(p.xz), air = vec3(g.mul(2.2).add(2.6), sin(T.mul(r.add(0.7)).add(r2.mul(40))).mul(0.7).sub(0.35).add(smoothstep(0.4, 1, g).mul(1.3)), g.mul(1.5).add(1.4)), o = p.sub(vec3(hero.x, hero.y, hero.z)), d = length(o), fast = length(speed); v.addAssign(air.sub(v).mul(dt.mul(1.6))); v.addAssign(vec3(o.x, abs(o.y).mul(0.4).add(1.5), o.z).div(d.add(0.4)).add(vec3(speed.x, 0, speed.y).mul(0.05)).mul(smoothstep(3, 0.4, d).mul(fast).mul(dt).mul(5)));
  for (let i = 0; i < 6; i++) { const w = waves.element(i), l = length(p.xz.sub(w.xy)); v.y.addAssign(smoothstep(2.5, 0, abs(l.sub(w.z))).mul(step(0, w.z)).mul(w.w).mul(dt).mul(38)); }
  p.addAssign(v.mul(dt)); If(p.y.lessThan(0.05), () => { p.y.assign(0.05); v.y.assign(abs(v.y).mul(0.4).add(0.3)); }); If(p.y.greaterThan(11), () => { p.y.assign(r3.mul(2)); }); P.assign(vec4(p, r)); V.assign(vec4(v, 1)); })().compute(M);
{ const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, -0.55, 0, 1, 0, 0, 0, 0.55, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); G.instanceCount = M; const vc = varyingProperty('vec3', 'pc'), m = flat({}); m.vertexNode = Fn(() => { const P = petals.element(instanceIndex), r = P.w, a = T.mul(r.mul(4).add(1.5)).add(r.mul(90)), w = vec3(P.x, ground(P.xz).add(P.y), P.z), ax = vec3(cos(a), sin(a.mul(0.7)).mul(0.6), sin(a)), ay = vec3(sin(a.mul(1.3)).mul(0.5), cos(a.mul(0.9)), cos(a.mul(0.6)).mul(0.5)), s = r.mul(0.035).add(0.03), at = w.add(ax.mul(positionGeometry.x.mul(s))).add(ay.mul(positionGeometry.y.mul(s))), f = field(P.xz, r); vc.assign(veil(mix(f.rgb, vec3(1, 0.9, 0.75), 0.35).mul(sin(a.mul(1.7)).mul(0.25).add(0.95)), at)); return project(at); })(); m.colorNode = vc; add(G, m, 2); }

// ---- the game's own pen, drawn with new materials ----
const pen = new Pen({ add() {} }, 9000, 9000); { // only its lists are used
  const aspect = res.x.div(res.y), lift = p => vec3(p.x, p.y.add(ground(p.xz)), p.z), lc = varyingProperty('vec3', 'lc'), ld = varyingProperty('vec3', 'ld'), m = flat({}); m.vertexNode = Fn(() => {
    const A = cameraViewMatrix.mul(vec4(lift(attribute('pa', 'vec3')), 1)).toVar(), B = cameraViewMatrix.mul(vec4(lift(attribute('pb', 'vec3')), 1)).toVar(), D = attribute('dat', 'vec4'), n = float(-0.12), a0 = A.toVar(), b0 = B.toVar(); If(a0.z.greaterThan(n), () => { A.assign(mix(b0, a0, n.sub(b0.z).div(a0.z.sub(b0.z)))); }); If(b0.z.greaterThan(n), () => { B.assign(mix(a0, b0, n.sub(a0.z).div(b0.z.sub(a0.z)))); });
    const ca = cameraProjectionMatrix.mul(A), cb = cameraProjectionMatrix.mul(B), hr = res.mul(0.5), sa = ca.xy.div(ca.w).mul(hr), sb = cb.xy.div(cb.w).mul(hr), k = cameraProjectionMatrix.element(1).y.mul(res.y).mul(0.5), px = res.y.div(900), wa = clamp(D.x.mul(k).div(A.z.negate()), px.mul(1.5), px.mul(90)), wb = clamp(D.x.mul(k).div(B.z.negate()), px.mul(1.5), px.mul(90)), d0 = sb.sub(sa), l = length(d0), d = select(l.greaterThan(0.001), d0.div(max(l, 0.001)), vec2(1, 0)), e = positionGeometry.x, w = mix(wa, wb, e).mul(0.5), s = mix(sa, sb, e).add(d.mul(e.mul(2).sub(1).mul(w))).add(vec2(d.y.negate(), d.x).mul(positionGeometry.y.mul(w))), v = mix(A, B, e), near = v.xyz.mul(float(1).sub(min(0.01, float(0.07).div(v.z.negate())))), cz = cameraProjectionMatrix.mul(vec4(near, 1)), cw = mix(ca.w, cb.w, e);
    lc.assign(attribute('col', 'vec3')); ld.assign(vec3(e.mul(l.add(w.mul(2))).div(w).sub(1), positionGeometry.y, l.div(w).add(1))); const out = vec4(s.div(hr).mul(cw), cz.z.div(cz.w).mul(cw), cw).toVar(); If(a0.z.greaterThan(n).and(b0.z.greaterThan(n)), () => { out.assign(vec4(2, 2, 2, 1)); }); return out; })();
  m.colorNode = Fn(() => { const x = select(ld.x.lessThan(0), ld.x, max(0, ld.x.sub(ld.z).add(1))); Discard(x.mul(x).add(ld.y.mul(ld.y)).greaterThan(1)); return lc; })(); add(pen.sg, m, 4);
  const sc = varyingProperty('vec3', 'sc'), sp = varyingProperty('vec3', 'sp'), f = flat({}); f.vertexNode = Fn(() => { sc.assign(attribute('color', 'vec3')); const v = cameraViewMatrix.mul(vec4(lift(positionGeometry), 1)); sp.assign(v.xyz); return cameraProjectionMatrix.mul(v); })(); f.colorNode = Fn(() => { const n0 = normalize(cross(dFdx(sp), dFdy(sp))), n = select(dot(n0, sp).greaterThan(0), n0.negate(), n0), key = max(0, dot(n, normalize(vec3(-0.35, 0.8, 0.45)))), rim = pow(float(1).sub(abs(dot(n, normalize(sp.negate())))), 2.5); return sc.mul(key.mul(0.75).add(0.55)).add(vec3(0.05, 0.052, 0.062).mul(key)).add(vec3(0.1, 0.105, 0.125).mul(rim)); })(); add(pen.fg, f, 3); }

// ---- light that spills ----
const pipe = new THREE.RenderPipeline(renderer), shot = pass(scene, camera), image = shot.getTextureNode(), glow = bloom(image, 0.26, 0.55, 0.82); glow.setResolutionScale?.(0.5); { const v = screenUV.sub(0.5), dim = dot(v, v).mul(0.55).oneMinus(); pipe.outputNode = vec4(image.rgb.add(glow.rgb).mul(dim), 1); } pipe.outputColorTransform = false;

let grass = null, count = touch ? 50000 : 250000, last = performance.now(), t = 0, acc = 0, frames = 0, since = last, ready = false, busy = false;
function amount(n) { count = n; grass?.drop(); grass = new Grass(n); for (const b of document.querySelectorAll('[data-n]')) b.setAttribute('aria-pressed', +b.dataset.n === n); }
function size() { const r = Math.min(devicePixelRatio, touch ? 1.5 : 2); renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 78 : 62; camera.updateProjectionMatrix(); res.value.set(innerWidth * r, innerHeight * r); } addEventListener('resize', size); size();
const real = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL'; $('engine').textContent = real; $('engine').title = 'Switch engine'; $('engine').addEventListener('click', () => { location.search = gl ? '' : '?gl'; });
for (const b of document.querySelectorAll('[data-n]')) b.addEventListener('click', () => { if (!busy) amount(+b.dataset.n); canvas.focus(); });
// Times each amount for a few seconds, so different machines can be compared.
$('test').addEventListener('click', async () => { if (busy) return; busy = true; const was = count, out = [`${real} · ${Math.round(res.value.x)}×${Math.round(res.value.y)}`]; for (const n of [50000, 250000, 1000000]) { amount(n); await new Promise(r => setTimeout(r, 1500)); const a = [], end = performance.now() + 4000; let q = performance.now(); while (performance.now() < end) { await new Promise(requestAnimationFrame); const w = performance.now(); a.push(w - q); q = w; } a.sort((x, y) => x - y); out.push(`${n / 1000}k   ${Math.round(1000 / (a.reduce((x, y) => x + y, 0) / a.length))} fps   slowest ${Math.round(a[Math.floor(a.length * 0.99)])} ms`); } $('note').textContent = out.join('\n'); $('note').hidden = false; amount(was); busy = false; });
$('note').addEventListener('click', () => { $('note').hidden = true; });
amount(count); shared.amp.value = 0.75;

let want = null;
function frame(now) {
  const d = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += d; frames++; if (now - since > 500) { $('fps').textContent = `${Math.round(frames * 1000 / (now - since))} fps`; frames = 0; since = now; }
  const it = input.read(d); acc += d; let first = true; while (acc >= STEP) { sim.step(STEP, first ? it : { ...it, dash: false, jump: false, melee: false, swap: 0 }); first = false; acc -= STEP; } if (first) for (const k of ['dash', 'jump', 'melee']) if (it[k]) input.press.add(k);
  if (!sim.here || sim.here.type !== 'wonder') enter(); sim.events.length = 0; if (sim.here.door) sim.here.door.t = 9; // no way out of a trial
  const p = sim.p, W = sim.here.blooms, lift = land.at(p.x, p.z); W.forEach((b, i) => { const w = waves.array[i]; if (b.on) { if (w.z < 0) w.z = 0; w.set(b.x, b.z, w.z + d * (7 + w.z * 0.16), Math.max(0, 1 - w.z / 60)); if (w.z > 400) w.z = 400; } else w.set(b.x, b.z, -99, 0); });
  T.value = calm ? t * 0.35 : t; dt.value = Math.min(d, 0.033); if (d > 0) speed.value.set(p.vx, p.vz); hero.value.set(p.x, p.y, p.z); press.value = Math.max(0, 1 - p.y / 0.9);
  const c = sim.cameraRay(input.yaw, input.pitch), floor_ = land.at(c.x, c.z) + 0.35; camera.position.set(c.x, Math.max(c.y + lift, floor_), c.z); camera.rotation.set(input.pitch, input.yaw, 0, 'YXZ'); camera.updateMatrixWorld(); scene.userData.sky.position.copy(camera.position);
  pen.begin(); pen.time = t; if (sim.riding) drawBird(pen, sim, t); drawRonnie(pen, sim, t, false); drawMoments(pen, sim, t); pen.end();
  if (d > 0) { renderer.compute(grass.step); renderer.compute(blow); } pipe.render(); ready = true; if (want) { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); want(c.toDataURL('image/png')); want = null; }
}
renderer.setAnimationLoop(frame);
window.__meadow = { get sim() { return sim; }, input, renderer, amount, real, waves, get ready() { return ready; }, get count() { return count; }, grab: () => new Promise(r => { want = r; }) };
