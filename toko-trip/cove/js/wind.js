// ONE WIND. It is still here, mostly. Now and then a breeze comes in off the
// bay: you see it on the water first, a dark ruffled patch with torn edges, then
// it is on the beach and the dry sand runs, the grass lies over, the palms lean,
// and last the jungle behind you hears it. Everything asks the same sum when it
// gets there: gustAt() for the ear and the palms, gustNode() for the shaders.
import * as THREE from 'three';
import { noise, rng, CoveMaterial } from './shade.js?v=2';
const { uniform, float, vec2, vec3, dot, smoothstep, vertexColor, Fn, If } = THREE.TSL;

const L = Math.hypot(0.32, 0.95);
export const WIND = { x: -0.32 / L, z: -0.95 / L }, SPEED = 6.2, LEAD = 11, RISE = 1.5, HOLD = 1.9, FALL = 4.6, LONG = RISE + HOLD + FALL + 6;
const age = uniform(-1e3), force = uniform(1);      // seconds since it reached the chair; how strong this one is
export const blow = { get age() { return age.value; }, set age(v) { age.value = v; }, get force() { return force.value; }, set force(v) { force.value = v; } };
const ease = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export function gustAt(x, z) { const u = age.value - (x * WIND.x + z * WIND.z) / SPEED; return ease(u / RISE) * (1 - ease((u - RISE - HOLD) / FALL)) * force.value; }
export const gustNode = p => { const u = age.sub(dot(p, vec2(WIND.x, WIND.z)).div(SPEED)).toVar(); return smoothstep(0, RISE, u).mul(smoothstep(RISE + HOLD, RISE + HOLD + FALL, u).oneMinus()).mul(force); };
// along the wind and across it
// most of the time there is none, and then none of this is worked out
const onlyThen = f => Fn(() => { const v = float(0).toVar(); If(age.greaterThan(-50), () => { v.assign(f()); }); return v; })();
const lane = p => vec2(dot(p, vec2(WIND.x, WIND.z)), dot(p, vec2(-WIND.z, WIND.x)));
/** how ruffled the water is: the breeze touches down in patches, long the way it blows */
export const paws = (p, t) => onlyThen(() => { const q = lane(p).toVar(), n = noise(vec2(q.x.sub(t.mul(4.4)).div(41), q.y.div(13))).r, m = noise(vec2(q.x.sub(t.mul(5.4)).div(11), q.y.div(3.1))).g; return gustNode(p).mul(smoothstep(0.34, 0.60, n.mul(0.78).add(m.mul(0.22))).mul(0.85).add(0.15)); });
/** dry sand running over the beach, ankle high: thin veils, never the same two */
export const veils = (p, t) => onlyThen(() => { const q = lane(p).toVar(), y = q.y.add(noise(vec2(q.x.sub(t.mul(2.4)).div(31), q.y.div(23))).r.mul(1.0)).toVar();
  const n = noise(vec2(q.x.sub(t.mul(5.2)).div(46), y.div(4.6))).r, m = noise(vec2(q.x.sub(t.mul(6.8)).div(30), y.div(1.7).add(0.4))).r;
  return gustNode(p).mul(smoothstep(0.40, 0.66, n.mul(0.5).add(m.mul(0.5)))); });

/** A few dry leaves with nothing to do until it blows. */
export function createLeaves({ ground, sea, jungleAt, onSand }) {
  const N = 34, r = rng(77), P = [], K = [], M = [], I = [], c = new THREE.Color();
  // a curled leaf: five ribs across, folded along the middle, up at the end
  for (let i = 0; i <= 4; i++) { const t = i / 4, w = 0.032 * Math.sin(Math.PI * (0.10 + 0.86 * t)) ** 0.8, y = 0.026 * (t - 0.35) ** 2 * 3; for (const s of [-1, 0, 1]) { P.push(s * w, y + Math.abs(s) * w * 0.55, (t - 0.5) * 0.115); M.push(s * 0.45, 0.88, 0); const k = s ? 1 : 0.72; K.push(0.34 * k, 0.205 * k, 0.085 * k); } if (i) for (const s of [0, 1]) { const a = (i - 1) * 3 + s, b = a + 1, d = a + 3, e = b + 3; I.push(a, d, b, b, d, e); } }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', M], ['color', K]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(I);
  const mat = new CoveMaterial({ wrap: 0.4, thin: vertexColor().mul(vec3(1.5, 1.2, 0.6)) }, { side: THREE.DoubleSide }); mat.colorNode = vertexColor();
  const mesh = new THREE.InstancedMesh(g, mat, N); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.raycast = () => {};
  const D = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const lay = d => { for (let i = 0; i < 60; i++) { const a = r() * 6.283, l = 2.4 + 9 * Math.sqrt(r()), x = Math.sin(a) * l, z = Math.cos(a) * l - 2; if (ground(x, z) > 0.42 && jungleAt(x, z) < 0.5 && onSand(x, z)) { d.x = x; d.z = z; return true; } } return false; };
  for (let i = 0; i < N; i++) { const d = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, yaw: r() * 6.283, roll: 0, spin: 0, size: 0.75 + r() * 0.7, big: 1, light: 0.7 + r() * 0.6 }; if (!lay(d)) d.big = 0; D.push(d); mesh.setColorAt(i, c.setRGB(0.8 + r() * 0.5, 0.7 + r() * 0.5, 0.7 + r() * 0.3)); }
  const put = (d, i) => { mesh.setMatrixAt(i, m.compose(v.set(d.x, ground(d.x, d.z) + d.y + 0.006 + Math.abs(Math.sin(d.roll)) * 0.03, d.z), q.setFromEuler(e.set(d.roll, d.yaw, 0, 'YXZ')), s.setScalar(d.size * d.big))); };
  D.forEach(put);
  return { mesh, list: D, update(dt) {
    let any = false;
    for (let i = 0; i < N; i++) { const d = D[i], g = gustAt(d.x, d.z), up = d.y > 0.002; if (g < 0.02 && !up && Math.abs(d.vx) + Math.abs(d.vz) < 0.01 && d.big === 1) continue; any = true;
      const push = Math.max(0, g - 0.32 * d.light) * 5.5, grip = up ? 0.8 : 3.4; d.vx += (WIND.x * push * 1.6 - d.vx * grip) * dt; d.vz += (WIND.z * push * 1.6 - d.vz * grip) * dt;
      const sp = Math.hypot(d.vx, d.vz); if (!up && sp > 0.45 && r() < dt * 5) { d.vy = 0.5 + r() * 1.1 * g; d.spin = (r() - 0.3) * 13; }
      d.vy -= 2.6 * dt; d.y += d.vy * dt; if (d.y <= 0) { d.y = 0; d.vy = 0; d.spin = sp * 9; } d.x += d.vx * dt; d.z += d.vz * dt; d.roll += d.spin * dt; if (sp > 0.1) d.yaw += Math.sin(d.roll + i) * dt * 2; if (sp < 0.05 && !up) { d.spin = 0; d.roll -= Math.sin(d.roll) * Math.min(1, dt * 4); }
      // into the trees with it, or out to sea: another comes to rest somewhere else
      const lost = jungleAt(d.x, d.z) > 0.9 || ground(d.x, d.z) < sea() + 0.03; d.big = Math.max(0, Math.min(1, d.big + (lost ? -dt * 1.6 : dt * 0.7))); if (lost && d.big === 0) { d.vx = d.vz = d.vy = d.y = 0; lay(d); }
      put(d, i); }
    if (any) mesh.instanceMatrix.needsUpdate = true;
  } };
}
