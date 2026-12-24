// WHAT IS WITHIN REACH: the deck and its railing, a stump for a table, a mug
// with steam on it, a lantern, a pole, and two lines of flags that tell you what
// the wind is doing before you feel it.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './field.js?v=1';
import { C, S, lightAt, railShade, air, noise, uFlame } from './light.js?v=1';
import { board, boulder, kind } from '../../cove/js/solid.js?v=2';
const { attribute, varying, vertexColor, uv, positionGeometry, positionWorld, normalWorldGeometry, cameraPosition, vec2, vec3, float, mix, smoothstep, max, min, abs, dot, normalize, length, sin, cos, exp, frontFacing, step } = THREE.TSL;
const { rng, DECK, RAIL, POLE, PINE, LAMP, TABLE } = F, V = (x, y, z) => new THREE.Vector3(x, y, z);

export const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
// a round thing along a line of points; uv is metres along and round, for the grain
export function tube(pts, rad, sides, c, k = 1) {
  const P = [], Q = [], I = [], a = V(), b = V(), u = V(); let run = 0; pts.forEach((p, i) => { if (i) run += p.distanceTo(pts[i - 1]); a.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize(); u.set(0.31, 0.2, 1).cross(a).normalize(); b.crossVectors(a, u); const r = rad(i / (pts.length - 1)); for (let j = 0; j <= sides; j++) { const t = j / sides * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r; P.push(p.x + u.x * x + b.x * y, p.y + u.y * x + b.y * y, p.z + u.z * x + b.z * y); Q.push(run, t * r); if (i && j) { const e = i * (sides + 1) + j, f = e - sides - 1; I.push(f - 1, f, e - 1, e - 1, f, e); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals(); return tint(kind(g, k), c);
}
const lathe = (pts, n, c, k = 0) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); g.computeVertexNormals(); return tint(kind(g, k), c); };
export const merge = list => BGU.mergeGeometries(list.map(g => { const f = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(f.attributes)) if (!['position', 'normal', 'uv', 'color', 'aKind'].includes(k)) f.deleteAttribute(k); if (!f.attributes.uv) f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2)); return f; }));

// ---- the one material for all that is hard ----------------------------------------------------------
// aKind: 0 plain, 1 wood (uv in metres, u along the grain), 2 rock.
export function hard({ sway = null } = {}) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), P = positionWorld, base = vertexColor(), k = varying(attribute('aKind', 'float')), wood = smoothstep(0.5, 0.1, abs(k.sub(1))).toVar(), rock = smoothstep(0.5, 0.1, abs(k.sub(2))).toVar(), N0 = normalWorldGeometry.mul(frontFacing.select(1, -1)).toVar();
  if (sway) m.positionNode = positionGeometry.add(sway);
  const g = uv(), f1 = noise(vec2(g.x.mul(0.42), g.y.mul(7.5))).toVar(), f2 = noise(vec2(g.x.mul(1.3).add(0.4), g.y.mul(26))).toVar(), crack = smoothstep(0.30, 0.16, f1.g.mul(0.65).add(f2.g.mul(0.35)));
  const silver = N0.y.clamp().mul(0.55), woodC = mix(base, vec3(base.r.add(base.g).add(base.b).div(3)).mul(vec3(1.10, 1.06, 1.02)), silver).mul(f1.r.mul(0.38).add(f2.r.mul(0.34)).add(0.74)).mul(crack.mul(-0.45).add(1));
  const w = abs(N0).pow(4), ws = w.x.add(w.y).add(w.z), look = s => noise(P.zy.div(s)).mul(w.x).add(noise(P.xz.div(s)).mul(w.y)).add(noise(P.xy.div(s)).mul(w.z)).div(ws), a = look(1.9).toVar(), b = look(0.43).toVar();
  const moss = smoothstep(0.52, 0.70, a.g.add(N0.y.mul(0.18))).mul(N0.y.clamp()), lichen = smoothstep(0.60, 0.68, b.g.mul(0.7).add(a.r.mul(0.3))), rockC = mix(mix(base.mul(a.r.mul(0.6).add(b.r.mul(0.6)).add(0.45)), vec3(0.40, 0.36, 0.17), lichen.mul(0.55)), vec3(0.075, 0.090, 0.022), moss.mul(0.85));
  const T = normalize(vec3(0.0001).add(N0.yzx.cross(N0))), B = N0.cross(T), bump = a.ba.sub(0.5).mul(0.9).add(b.ba.sub(0.5).mul(0.6)).mul(rock).add(vec2(f1.a.sub(0.5).mul(0.30), f2.a.sub(0.5).mul(0.42)).mul(wood)), N = normalize(N0.add(T.mul(bump.x)).add(B.mul(bump.y)));
  // things that stand on the boards sit in a little dark of their own
  let kiss = float(1); for (const [x, z, r] of [[TABLE.x, TABLE.z, 0.22], [LAMP.x, LAMP.z, 0.085]]) kiss = kiss.mul(smoothstep(r * 0.7, r * 1.9, length(P.xz.sub(vec2(x, z)))).mul(0.55).add(0.45));
  const floor = smoothstep(0.03, 0.0, abs(P.y)).mul(N0.y.clamp()), shade = mix(float(1), railShade(P), step(float(RAIL.z + 0.06), P.z).mul(smoothstep(0.75, 0.6, P.y))), low = smoothstep(-0.35, 0.0, P.y).mul(0.6).add(0.4);
  // boards still a little wet from the night take the sky at a slant
  const Vw = normalize(cameraPosition.sub(P)), f = float(1).sub(max(dot(N, Vw), 0)).pow(4).mul(wood).mul(N0.y.clamp()), half = max(dot(N, normalize(S.add(Vw))), 0).pow(38).mul(wood.mul(0.30).add(rock.mul(0.06)));
  m.colorNode = air(mix(mix(base, woodC, wood), rockC, rock).mul(lightAt(P, N, { vis: shade, open: mix(float(1), kiss, floor).mul(low) })).add(C.warm.mul(f).mul(0.30)).add(C.sun.mul(half).mul(shade).mul(0.5)), P);
  return m;
}

// ---- the deck -----------------------------------------------------------------------------------------
function build() {
  const r = rng(12), L = [], put = (g, x, y, z, ry = 0, rz = 0, rx = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); L.push(g); return g; }, plank = () => { const k = 0.80 + 0.36 * r(); return [0.235 * k, 0.150 * k, 0.092 * k]; }, dark = [0.120, 0.078, 0.050];
  const W = DECK.x1 - DECK.x0, w = 0.146; for (let z = DECK.z0 + w / 2, i = 0; z < DECK.z1; z += w + 0.007, i++) { const cut = (i % 3 - 1) * 0.72 + 0.1, y = -0.021 + (r() - 0.5) * 0.003; for (const [a, b] of [[DECK.x0 - 0.02 * r(), cut - 0.003], [cut + 0.003, DECK.x1 + 0.02 * r()]]) put(tint(board(b - a, 0.042, w), plank()), (a + b) / 2, y, z, (r() - 0.5) * 0.002); }
  for (const z of [DECK.z0 + 0.03, DECK.z1 - 0.04]) put(tint(board(W, 0.17, 0.05), dark), 0, -0.13, z); for (const x of [DECK.x0 + 0.03, DECK.x1 - 0.03]) put(tint(board(0.05, 0.17, DECK.z1 - DECK.z0 - 0.1), dark), x, -0.13, (DECK.z0 + DECK.z1) / 2);
  const post = (x, z, top, foot) => put(tint(board(0.084, top - foot, 0.084, 0.010), plank()), x, (top + foot) / 2, z);
  for (const x of [-2.28, -0.76, 0.76, 2.28]) post(x, RAIL.z, RAIL.y + 0.01, F.land(x, RAIL.z - 0.1) - 0.5);
  put(tint(board(W + 0.16, 0.052, 0.125, 0.012), [0.250, 0.165, 0.104]), 0, RAIL.y + 0.034, RAIL.z);
  for (const s of [-1, 1]) { post(s * 2.28, -1.10, RAIL.y - 0.02, -0.4); put(tint(board(0.112, 0.05, 1.66, 0.012), plank()), s * 2.28, RAIL.y + 0.012, -1.80); }
  // a rope run through the posts, a hand lower than comfort needs
  const rope = (a, b, sag) => L.push(tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); return p; }), () => 0.0125, 6, [0.40, 0.31, 0.20], 1));
  for (const [a, b] of [[-2.28, -0.76], [-0.76, 0.76], [0.76, 2.28]]) rope(V(a, 0.44, RAIL.z), V(b, 0.44, RAIL.z), 0.035); for (const s of [-1, 1]) rope(V(s * 2.28, 0.44, RAIL.z), V(s * 2.28, 0.42, -1.10), 0.04);
  // the stump
  const st = lathe([[0, TABLE.y], [0.150, TABLE.y + 0.001], [0.176, TABLE.y - 0.008], [0.180, TABLE.y - 0.03], [0.172, 0.22], [0.190, 0.07], [0.214, 0]], 60, [0.150, 0.102, 0.068], 1), p = st.attributes.position, uvs = st.attributes.uv, col = st.attributes.color;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i), k = 1 + (0.030 * Math.sin(a * 5) + 0.014 * Math.sin(a * 11 + 1)) * F.smooth(0.05, 0.16, q); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); if (y > TABLE.y - 0.006) { uvs.setXY(i, a * 0.02, q * 1.6); col.setXYZ(i, 0.36, 0.25, 0.155); } else uvs.setXY(i, y, a * 0.19); } st.computeVertexNormals(); put(st, TABLE.x, 0, TABLE.z);
  // the mug, enamel, chipped nowhere yet
  const mug = lathe([[0, 0.006], [0.034, 0.006], [0.0355, 0.076], [0.0385, 0.080], [0.0405, 0.076], [0.040, 0.008], [0.036, 0.001], [0, 0]], 26, [0.62, 0.60, 0.54]), mc = mug.attributes.color, mp = mug.attributes.position; for (let i = 0; i < mp.count; i++) if (mp.getY(i) > 0.0755) mc.setXYZ(i, 0.05, 0.09, 0.16); put(mug, TABLE.x - 0.085, TABLE.y, TABLE.z + 0.075); put(tube(Array.from({ length: 9 }, (_, i) => { const a = -1.35 + i / 8 * 2.7; return V(0.036 + Math.cos(a) * 0.024, 0.042 + Math.sin(a) * 0.025, 0); }), () => 0.0045, 7, [0.62, 0.60, 0.54], 0), TABLE.x - 0.085, TABLE.y, TABLE.z + 0.075, 0.7);
  put(tint(kind(new THREE.CircleGeometry(0.0345, 20).rotateX(-Math.PI / 2), 0), [0.060, 0.024, 0.010]), TABLE.x - 0.085, TABLE.y + 0.064, TABLE.z + 0.075);
  // the lantern by your foot: tin and glass
  const tin = [0.085, 0.090, 0.095]; put(lathe([[0, 0.034], [0.052, 0.034], [0.062, 0.024], [0.064, 0.004], [0.060, 0], [0, 0]], 20, tin), LAMP.x, 0, LAMP.z); put(lathe([[0.012, 0.300], [0.020, 0.286], [0.030, 0.284], [0.036, 0.262], [0.058, 0.250], [0.060, 0.240], [0.0, 0.238]], 20, tin), LAMP.x, 0, LAMP.z); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; put(tint(kind(new THREE.CylinderGeometry(0.0028, 0.0028, 0.212, 6), 0), tin), LAMP.x + Math.cos(a) * 0.053, 0.137, LAMP.z + Math.sin(a) * 0.053); } put(tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return V(Math.cos(a) * 0.062, 0.246 + Math.sin(a) * 0.115, 0); }), () => 0.0022, 5, tin, 0), LAMP.x, 0, LAMP.z, 0.9);
  // the pole, and what is left of the ridge in the grass
  const gy = F.land(POLE.x, POLE.z); L.push(tube([V(POLE.x, gy - 0.3, POLE.z), V(POLE.x + 0.01, 1.2, POLE.z), V(POLE.x - 0.02, 2.4, POLE.z), V(POLE.x, POLE.h, POLE.z)], t => 0.042 - 0.014 * t, 10, [0.260, 0.190, 0.130])); put(lathe([[0, 0.07], [0.028, 0.05], [0.032, 0.02], [0.020, 0], [0, 0]], 12, [0.45, 0.30, 0.10]), POLE.x, POLE.h - 0.01, POLE.z);
  // stones: a few that came off each boulder, a scatter down the slope, and a
  // small cairn, because somebody always builds one
  const free = (x, z, m) => !(x > DECK.x0 - m && x < DECK.x1 + m && z > DECK.z0 - m && z < DECK.z1 + m) && Math.hypot(x - PINE.x, z - PINE.z) > 0.35, stone = (x, z, s, i) => free(x, z, s) && put(tint2(boulder(s, 200 + i, s > 0.11 ? 1 : 0, { sy: 0.7 + 0.4 * r() })), x, F.land(x, z) + s * 0.18, z, r() * 6.28);
  let k = 0; for (const q of F.ROCKS) for (let i = 0, n = 3 + (r() * 4 | 0); i < n; i++) { const a = r() * 6.28, d = q.r * (1.05 + 0.7 * r()); stone(q.x + Math.cos(a) * d, q.z + Math.sin(a) * d, 0.045 + 0.15 * r() * r() * (0.6 + q.r * 0.5), k++); }
  for (let i = 0; i < 74; i++) { const a = r() * 6.28, d = 2.7 + 8.5 * Math.pow(r(), 1.4), x = Math.sin(a) * d, z = -Math.cos(a) * d; stone(x, z, 0.035 + 0.17 * r() ** 3, k++); }
  { let y = F.land(3.05, -1.75) - 0.02; for (const [s, i] of [[0.19, 1], [0.15, 2], [0.115, 3], [0.085, 4], [0.055, 5]]) { put(tint2(boulder(s, 320 + i, 1, { sy: 0.62 })), 3.05 + (r() - 0.5) * 0.03, y + s * 0.42, -1.75 + (r() - 0.5) * 0.03, r() * 6.28); y += s * 0.80; } }
  F.ROCKS.forEach(q => put(tint2(boulder(q.r, 40 + q.s, q.r > 0.7 ? 3 : 2, { sy: 0.95 })), q.x, F.land(q.x, q.z) + q.r * 0.16, q.z, q.s)); for (let i = 0; i < 9; i++) { const a = r() * 6.28; put(tint2(boulder(0.10 + 0.09 * r(), 90 + i, 1)), POLE.x + Math.cos(a) * 0.17, gy + 0.06, POLE.z + Math.sin(a) * 0.17, r() * 6); }
  const mesh = new THREE.Mesh(merge(L), hard()); mesh.name = 'deck'; mesh.frustumCulled = false; return mesh;
}
const tint2 = g => { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.80, c.getY(i) * 0.86, c.getZ(i) * 0.98); return g; };

// ---- the flags ---------------------------------------------------------------------------------------------
// Plain cloth, five colours. Each hangs from the line and is lifted by the wind
// that is at that flag, not the wind in general.
export const LINES = [[V(POLE.x, POLE.h - 0.12, POLE.z), V(-2.72, 3.02, -3.62), 0.62], [V(POLE.x, POLE.h - 0.12, POLE.z), V(4.3, F.land(4.3, 0.9) + 0.62, 0.9), 0.30], [V(POLE.x, POLE.h - 0.12, POLE.z), V(6.2, F.land(6.2, -2.9) + 1.02, -2.9), 0.22]];
function flags() {
  const dye = [[0.030, 0.105, 0.340], [0.720, 0.690, 0.620], [0.560, 0.050, 0.034], [0.040, 0.215, 0.085], [0.760, 0.400, 0.040]], r = rng(33), P = [], K = [], Q = [], B = [], I = [], cords = [];
  const nx = 5, ny = 5; for (const [a, b, sag] of LINES) { const len = a.distanceTo(b), n = Math.floor((len - 0.5) / 0.335), at = t => { const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); return p; }; cords.push(tube(Array.from({ length: 23 }, (_, i) => at(i / 22)), () => 0.0035, 4, [0.30, 0.26, 0.20], 0));
    const flat = V(b.x - a.x, 0, b.z - a.z).normalize(), side = V(-flat.z, 0, flat.x); if (side.dot(F.WIND) < 0) side.negate(); const push = 0.35 + 0.65 * side.dot(F.WIND);
    for (let i = 0; i < n; i++) { const t0 = (0.32 + i * 0.335) / len, c = dye[i % 5], fade = 0.78 + 0.3 * r(), seed = r(), s = 0.235 / len, k0 = P.length / 3; for (let v = 0; v <= ny; v++) for (let u = 0; u <= nx; u++) { const p = at(t0 + s * u / nx); P.push(p.x, p.y, p.z); K.push(c[0] * fade, c[1] * fade, c[2] * fade); Q.push(u / nx, v / ny); B.push(side.x * push, side.z * push, seed, 0.215); if (u && v) { const e = k0 + v * (nx + 1) + u, f = e - nx - 1; I.push(f - 1, e - 1, f, f, e - 1, e); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aFlag', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I);
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), b = attribute('aFlag', 'vec4'), q = uv(), t = F.uTime, G = F.gustNode(positionGeometry.xz).toVar(), out = vec3(b.x, 0, b.y);
  // how far up it is lifted, and the ripple running down it
  const at = v => { const th = G.mul(1.45).add(sin(t.mul(2.1).add(b.z.mul(30))).mul(0.10)).min(1.45).mul(v.mul(0.35).add(0.75)), wave = sin(v.mul(5.2).add(q.x.mul(2.6)).sub(t.mul(G.mul(5).add(4.5))).add(b.z.mul(40))).mul(v).mul(G.mul(0.050).add(0.006)); return out.mul(sin(th).mul(v).mul(b.w)).add(vec3(0, -1, 0).mul(cos(th).mul(v).mul(b.w))).add(vec3(0, sin(th), 0).add(out.mul(cos(th))).mul(wave)); };
  const here = at(q.y), lean = at(q.y.add(0.12)).sub(at(q.y.sub(0.12))); m.positionNode = positionGeometry.add(here);
  const N = varying(normalize(vec3(b.y.negate(), 0, b.x).cross(lean))), Vw = normalize(cameraPosition.sub(positionWorld)), Nf = normalize(N).mul(dot(N, Vw).lessThan(0).select(-1, 1)), weave = noise(q.mul(vec2(0.9, 0.8))).r.mul(0.3).add(0.82), hem = smoothstep(0.0, 0.05, min(min(q.x, q.x.oneMinus()), q.y.oneMinus())).mul(0.22).add(0.78);
  m.colorNode = air(vertexColor().mul(weave).mul(hem).mul(lightAt(positionWorld, Nf, { wrap: 0.3, thin: 0.75 })), positionWorld);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'flags'; mesh.frustumCulled = false; const lines = new THREE.Mesh(merge(cords), hard()); lines.name = 'cords'; lines.frustumCulled = false; return [mesh, lines];
}

// ---- small lights: the flame, its glass, and the steam off the mug ---------------------------------------------
function flame() {
  const g = new THREE.Group(), glow = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), on = F.LOOK.u.mul(0.92).add(0.08);
  const fm = glow(), q = uv().sub(vec2(0.5, 0)), wide = q.y.mul(3.4).clamp().sqrt().mul(q.y.oneMinus().max(0).pow(0.9)).mul(0.30), body = smoothstep(wide, wide.mul(0.25), abs(q.x)).mul(smoothstep(0.02, 0.14, q.y)), halo = exp(length(vec2(q.x, q.y.sub(0.36))).mul(-8)).mul(smoothstep(0.5, 0.25, length(vec2(q.x, q.y.sub(0.5)))));
  fm.colorNode = mix(vec3(3.4, 1.35, 0.26), vec3(5.0, 3.3, 1.35), smoothstep(0.65, 0.15, q.y)).mul(body).add(vec3(1.2, 0.50, 0.12).mul(halo).mul(0.8)).mul(uFlame).mul(on); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.12).translate(0, 0.06, 0), fm); f.position.set(LAMP.x, 0.075, LAMP.z); f.renderOrder = 8; g.add(f);
  const gm = glow(), Vw = normalize(cameraPosition.sub(positionWorld)); gm.side = THREE.FrontSide; gm.colorNode = C.lamp.mul(0.10).mul(uFlame).add(hazeEdge(Vw)); const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.20, 20, 1, true).translate(LAMP.x, 0.137, LAMP.z), gm); glass.renderOrder = 9; g.add(glass);
  g.name = 'lantern'; return { g, f };
}
const hazeEdge = Vw => C.warm.mul(float(1).sub(abs(dot(normalWorldGeometry, Vw))).pow(3)).mul(0.22);
function steam() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), q = uv(), t = F.uTime, G = F.gustNode(vec2(TABLE.x, TABLE.z)), to = cameraPosition.xz.sub(vec2(TABLE.x, TABLE.z)).normalize(), rt = vec3(to.y, 0, to.x.negate());
  m.positionNode = vec3(TABLE.x - 0.085, TABLE.y + 0.07, TABLE.z + 0.075).add(rt.mul(q.x.sub(0.5)).mul(q.y.mul(0.13).add(0.05))).add(vec3(0, 1, 0).mul(q.y.mul(0.26))).add(vec3(F.WIND.x, 0, F.WIND.z).mul(q.y.mul(q.y)).mul(G.mul(0.30)));
  const a = noise(vec2(q.x.mul(0.16), q.y.mul(0.20).sub(t.mul(0.055)))).r, b = noise(vec2(q.x.mul(0.30).add(0.4), q.y.mul(0.34).sub(t.mul(0.085)))).g; m.opacityNode = smoothstep(0.42, 0.78, a.mul(0.6).add(b.mul(0.4))).mul(smoothstep(0.5, 0.12, abs(q.x.sub(0.5)))).mul(smoothstep(0, 0.12, q.y)).mul(q.y.oneMinus().pow(1.3)).mul(0.42).mul(G.mul(-0.5).add(1).clamp()); m.colorNode = C.shade.mul(0.9).add(C.lit.mul(0.45)).add(C.lamp.mul(0.10));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 8), m); mesh.name = 'steam'; mesh.frustumCulled = false; mesh.renderOrder = 7; return mesh;
}

export async function create({ scene, camera }) {
  const deck = build(), [cloth, cords] = flags(), lamp = flame(), mist = steam(), eye = V(); scene.add(deck, cloth, cords, lamp.g, mist);
  return { deck, cloth, lamp, update(dt, t) { camera.getWorldPosition(eye); lamp.f.rotation.y = Math.atan2(eye.x - LAMP.x, eye.z - LAMP.z); uFlame.value = 1 + (0.04 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 3.1 + 1.7) + 0.03 * Math.sin(t * 13.7)) * F.uWind.value; } };
}
