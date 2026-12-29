// THE SAND. One sheet, cut along the crests, so a crest is a line of the mesh and
// stays a knife-edge at any distance. Everything finer is in the surface:
// ripples, sand running low over them in a gust, and the marks of a slide.
import * as THREE from 'three';
import * as F from './field.js?v=5';
import { C, S, lightAt, air, noise } from './light.js?v=5';
import { createTouch } from '../../cove/js/touch.js?v=1';
const { attribute, varying, positionWorld, cameraPosition, vec2, vec3, float, mix, smoothstep, max, min, abs, dot, normalize, length, exp, sin, cos, fract, fwidth, floor, Fn, If, select } = THREE.TSL;

const grade = (near, far, first, k) => { const L = [0]; for (let x = 0, d = first; x < far; d = x < near ? first : d * k) { x += d; L.push(x); } return L; };
function sheet() {
  const q = F.TIER.density < 1, ahead = grade(9, 1150, q ? 0.8 : 0.5, q ? 1.095 : 1.06), behind = grade(5, 620, q ? 0.95 : 0.6, q ? 1.15 : 1.10), Vs = [...behind.slice(1).reverse().map(v => -v), ...ahead];
  // across: every crest is a line, and the places near the seat get more of them
  const Ts = []; for (let k = -8; k <= 9; k++) { const n = k === 0 ? 0 : Math.abs(k - 0.5) < 2 ? (q ? 18 : 30) : Math.abs(k) < 5 ? (q ? 12 : 18) : 9; if (n) for (let i = 0; i < n; i++) { const t = i / n; Ts.push([k, t < 0.5 ? t * (0.7 + 0.6 * t) : t]); if (n) Ts.push([k, 1]); }
    else { const s = 0.522, L = grade(0.10, 0.5, q ? 0.0085 : 0.0055, q ? 1.13 : 1.09).slice(1), T = [0, s, ...L.map(d => s + d), ...L.map(d => s - d)].filter(t => t >= 0 && t < 0.996).sort((a, b) => a - b); for (let i = 0; i < T.length; i++) if (!i || T[i] - T[i - 1] > 0.002) Ts.push([0, T[i]]); Ts.push([0, 1]); } }
  const W = Ts.length, H = Vs.length, P = new Float32Array(W * H * 3), N = new Float32Array(W * H * 3), A = new Float32Array(W * H * 2), I = [], n = new THREE.Vector3(); let i = 0;
  for (const v of Vs) { const c = {}, a = {}; for (let k = -8; k <= 10; k++) { c[k] = F.crest(k, v); a[k] = F.tall(k, v); }
    for (const [k, t] of Ts) { const u = c[k] + (c[k + 1] - c[k]) * t, [x, z] = F.xz(u, v), at = uu => { const [X, Z] = F.xz(uu, v); return F.level(X, Z, F.inCell(k, uu, v, c[k], c[k + 1], a[k], a[k + 1])); }, y = at(u);
      P.set([x, y, z], i * 3); const e = 0.4, hu = t === 0 || t === 1 ? 0 : (at(u + e) - at(u - e)) / (2 * e), g2 = vv => { const [X, Z] = F.xz(u, vv); return F.level(X, Z, F.inCell(k, u, vv)); }, hv = (g2(v + 1) - g2(v - 1)) / 2;
      const hU = t === 0 ? (at(u + 0.8) - y) / 0.8 : t === 1 ? (y - at(u - 0.8)) / 0.8 : hu; n.set(-(hU * F.WIND.x + hv * F.WIND.z), 1, -(hU * F.WIND.z - hv * F.WIND.x)).normalize(); N.set([n.x, n.y, n.z], i * 3);
      A.set([t === 0 ? 0 : F.sunlit(x, y + 0.02, z, k), u - c[k]], i * 2); i++; } }
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const a = y * W + x, b = a + 1, c = a + W, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aSun', new THREE.BufferAttribute(A, 2)); g.setIndex(I); return g;
}

const APRICOT = vec3(0.640, 0.375, 0.205), PALE = vec3(0.760, 0.500, 0.300), RUST = vec3(0.560, 0.270, 0.130);
function sand(touch) {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), t = F.uTime;
  m.colorNode = Fn(() => {
    const P = positionWorld.toVar(), p = P.xz, u = dot(p, vec2(F.WIND.x, F.WIND.z)).toVar(), v = p.x.mul(F.WIND.z).sub(p.y.mul(F.WIND.x)).toVar(), q = vec2(u, v), dist = length(P.sub(cameraPosition)).toVar();
    const N0 = normalize(varying(attribute('normal', 'vec3'))).toVar(), sun = varying(attribute('aSun', 'vec2')), px = max(length(fwidth(p)), 0.0006).toVar();
    // the lee face: steep, smooth, and marked only by what has run down it
    const lee = smoothstep(0.20, 0.42, N0.x.mul(F.WIND.x).add(N0.z.mul(F.WIND.z))).toVar(), g = F.gustNode(p).toVar();
    const big = noise(p.div(41)).toVar(), mid = noise(p.div(9.3).add(0.37)).toVar();
    // ripples lie across the wind, wander, join and part; each scale is given up
    // before it is too small to draw, and never flickers
    const walk = t.mul(0.004), bend = noise(q.div(vec2(5.1, 3.4))).toVar(), wide = noise(q.div(vec2(17, 7.3)).add(0.21)).toVar();
    const wave = (len, ph, amp, k) => { const a = u.div(len).mul(6.2832).add(ph).toVar(), keep = smoothstep(0.42, 0.16, px.div(len)); return vec2(cos(a).add(cos(a.mul(2).add(0.9)).mul(0.42)).mul(amp).mul(keep), sin(a).mul(keep)).mul(k); };
    const calm = smoothstep(0.24, 0.52, mid.r.mul(0.6).add(wide.g.mul(0.4))).mul(0.65).add(0.35).mul(lee.oneMinus()).toVar();
    const w1 = wave(0.115, bend.r.sub(0.5).mul(4.6).add(wide.r.sub(0.5).mul(30)).sub(walk.mul(54)), 0.085, calm).toVar(), w2 = wave(0.62, wide.g.sub(0.5).mul(11).add(bend.g.sub(0.5).mul(1.5)), 0.055, mid.g), w3 = wave(5.2, big.r.sub(0.5).mul(7), 0.045, 1);
    const run = w1.x.add(w2.x).add(w3.x).toVar();
    // tongues of old slides down the lee face
    const old = noise(vec2(v.div(2.1).add(u.mul(0.02)), u.div(23))).toVar(), old2 = noise(vec2(v.div(0.55), u.div(11))), streak = old.b.sub(0.5).mul(0.9).add(old2.b.sub(0.5).mul(0.5).mul(smoothstep(0.5, 0.12, px))).mul(lee).toVar();
    // and the one you set off
    const fresh = float(0).toVar(), roil = vec2(0).toVar();
    If(lee.greaterThan(0.01), () => { for (let i = 0; i < F.SLIDES.length; i++) { const s = F.slides.element(i), age = t.sub(s.z).toVar(), d = u.sub(s.x).toVar(), front = age.mul(2.1).sub(age.mul(age).mul(0.045)).min(24), wob = noise(vec2(d.div(31), s.y.mul(0.31))).r.sub(0.5).mul(3.2).mul(smoothstep(0, 9, d)), half = s.w.mul(d.mul(0.075).add(0.35).min(2.1)), across = abs(v.sub(s.y).add(wob)).toVar();
      const on = smoothstep(half, half.mul(0.72), across).mul(smoothstep(-0.25, 0.25, d)).mul(smoothstep(front, front.sub(0.8), d)).mul(smoothstep(-0.01, 0.05, age)).toVar(), moving = exp(max(age.sub(7), 0).mul(-0.33)), stay = exp(age.mul(-0.011)), lip = smoothstep(front.sub(2.2), front.sub(0.2), d).mul(on), n = noise(vec2(d.sub(age.mul(2.4).min(26)).div(2.6), v.div(0.9))).sub(0.5);
      fresh.assign(max(fresh, on.mul(stay))); roil.addAssign(vec2(n.b.mul(1.1).sub(lip.mul(0.34)), n.a.mul(1.0).add(smoothstep(half.mul(0.6), half, across).mul(v.sub(s.y).sign()).mul(0.24))).mul(on).mul(moving.mul(0.85).add(stay.mul(0.22)))); } });
    // what you did to it yourself
    const mk = touch.sand(p).mul(smoothstep(8.9, 8.0, max(abs(p.x.sub(MID[0])), abs(p.y.sub(MID[1]))))).toVar();
    const tu = run.add(roil.x), tv = streak.add(roil.y), N = normalize(N0.add(vec3(F.WIND.x, 0, F.WIND.z).mul(tu)).add(vec3(F.WIND.z, 0, float(F.WIND.x).negate()).mul(tv)).add(vec3(mk.x, 0, mk.y).mul(0.95))).toVar();
    // sand: pale where it is coarse and lies on the ripples' backs, rust where it is fine
    const col = mix(mix(APRICOT, PALE, smoothstep(0.30, 0.68, big.g.mul(0.5).add(mid.b.mul(0.5)))), RUST, w1.y.mul(0.16).add(w2.y.mul(0.09)).add(lee.mul(0.14)).add(0.12).clamp()).toVar();
    col.mulAssign(noise(p.div(0.33)).r.mul(0.26).mul(smoothstep(0.12, 0.02, px)).add(0.87)); col.mulAssign(mix(float(1), float(0.62), smoothstep(0.1, -0.9, mk.z))); col.assign(mix(col, PALE.mul(1.12), fresh.mul(0.75))); col.mulAssign(length(roil).mul(0.55).min(0.5).oneMinus()); col.mulAssign(smoothstep(0.30, 0.95, length(p.sub(vec2(F.FIRE.x, F.FIRE.z))).add(mid.g.sub(0.5).mul(0.3))).mul(0.55).add(0.45));      // soot round the fire
    // wet round the water, and green where the water reaches
    const sh = varying(attribute('aWet', 'float')).toVar(); col.mulAssign(smoothstep(-0.2, 2.4, sh).mul(0.62).add(0.38));
    // streamers: sand running ankle-deep over the ripples, drawn in the sand's own
    // colour because a see-through layer over the whole view is what a headset pays most for
    const vis = sun.x.toVar(), stream = float(0).toVar();
    If(g.greaterThan(0.24), () => { const y = v.add(noise(vec2(u.sub(t.mul(3)).div(47), v.div(37))).r.mul(1.3)).toVar(), n = noise(vec2(u.sub(t.mul(8.4)).div(74), y.div(7.4))).r, k = noise(vec2(u.sub(t.mul(10.5)).div(52), y.div(2.9).add(0.4))).r; stream.assign(smoothstep(0.24, 0.85, g).mul(smoothstep(0.40, 0.74, n.mul(0.5).add(k.mul(0.5)))).mul(lee.mul(0.8).oneMinus())); });
    const V = normalize(cameraPosition.sub(P)), fr = length(p.sub(vec2(F.FIRE.x, F.FIRE.z))).toVar(), pile = length(p.sub(vec2(F.FIRE.x + 0.90, F.FIRE.z + 0.02)).div(vec2(0.20, 0.36))), post = F.POLES.reduce((k, [x, z]) => k.mul(smoothstep(0.02, 0.16, length(p.sub(vec2(x, z)))).mul(0.4).add(0.6)), float(1)), kiss = varying(attribute('aOpen', 'float')).mul(smoothstep(0.36, 0.62, fr).mul(0.50).add(0.50)).mul(smoothstep(0.55, 1.25, pile).mul(0.45).add(0.55)).mul(post), E = lightAt(P, N, { vis, open: mix(float(0.62), float(1), N0.y).mul(kiss) }).toVar();
    const toSun = max(dot(V.negate(), S), 0), lit = col.mul(E).toVar();
    // seen toward a low sun, grains pass light on: the crests burn at their edge
    lit.addAssign(col.mul(C.sun).mul(vis).mul(toSun.pow(6)).mul(0.16).mul(max(dot(N, V), 0).oneMinus().pow(3)));
    lit.addAssign(stream.mul(mix(C.sky.mul(0.5), C.sun.mul(0.24).add(C.noon.mul(0.20)).add(C.sun.mul(toSun.pow(5)).mul(0.4)), vis).add(C.sky.mul(0.35)).mul(PALE)).mul(0.62)); lit.mulAssign(stream.mul(-0.18).add(1));
    return air(lit, P);
  })();
  return m;
}
const MID = [0, -3];
export async function create({ scene, renderer }) {
  const touch = createTouch({ height: F.groundHeight, late: () => 0, middle: MID }), g = sheet(), n = g.attributes.position.count, wet = new Float32Array(n), open = new Float32Array(n), p = g.attributes.position;
  for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i); wet[i] = Math.hypot(x - F.POOL.x, z - F.POOL.z) < 30 ? F.shoreOf(x, z) : 9; open[i] = 1 - 0.30 * F.smooth(1.3, 0.2, Math.max(Math.abs(x) - F.RUG.x1, Math.abs(z - 0.04) - 1.2)); }
  g.setAttribute('aWet', new THREE.BufferAttribute(wet, 1)); g.setAttribute('aOpen', new THREE.BufferAttribute(open, 1));
  const mesh = new THREE.Mesh(g, sand(touch)); mesh.name = 'the sand'; mesh.frustumCulled = false; scene.add(mesh); let foot = 1;
  return { mesh, touch, step(x, z, yaw) { touch.step(x + Math.cos(yaw) * 0.09 * foot, z - Math.sin(yaw) * 0.09 * foot, yaw, foot); foot = -foot; }, update(dt) { touch.update(dt, renderer, -1000, () => 0); } };
}
