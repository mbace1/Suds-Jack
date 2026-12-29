// ONE SHOWER. Now and then it comes in off the sea, the way the wind does: a
// dark foot on the horizon, then the far water goes white, then it is here. It
// is a band with a front and a back, and the sky, the sea, the sand, the boards
// and the ear all ask it the same sum: rainAt() for the ear, rainNode() for the
// shaders. When it has gone over the jungle behind you and the sun is low in
// front, turn round: the bow stands where bows stand.
// After dark there is sometimes a storm so far off that it is only light.
import * as THREE from 'three';
const { uniform, renderGroup, float, vec2, vec3, dot, exp, length, max, sin, fract, floor, acos, smoothstep, cameraPosition, Fn, If } = THREE.TSL;

const L = Math.hypot(0.32, 0.95), shared = v => uniform(v).setGroup(renderGroup);
export const DIR = { x: -0.32 / L, z: -0.95 / L };          // off the sea and up the beach, for wind and rain alike
export const FROM = -340, LONG = 470, SOFT = 46, PACE = 7.5;
export const RAIN = { live: false, head: -5000, due: 170, here: 0, over: 0, damp: 0, bow: 0, count: 0, blown: false };
export const uHead = shared(-5000), uOver = shared(0), uWet = shared(0), uBow = shared(0), uFlash = shared(0), uWhere = shared(new THREE.Vector3(-0.5, 0.12, 0.85).normalize());
const ease = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const band = (h, s) => (1 - ease(h - SOFT, h, s)) * ease(h - LONG, h - LONG + 70, s);
export const rainAt = (x, z) => RAIN.live ? band(RAIN.head, x * DIR.x + z * DIR.z) : 0;
// most of the time there is none, and then none of this is worked out
export const whenLive = f => Fn(() => { const v = float(0).toVar(); If(uHead.greaterThan(-900), () => { v.assign(f()); }); return v; })();
const bandNode = (p, tail = 0) => { const s = dot(p, vec2(DIR.x, DIR.z)); return smoothstep(uHead.sub(SOFT), uHead, s).oneMinus().mul(smoothstep(uHead.sub(LONG + tail), uHead.sub(LONG + tail - 70), s)); };
export const rainNode = p => whenLive(() => bandNode(p));
/** how much falling water there is between you and `p`, 0 … 1 */
export const veil = p => whenLive(() => { const c = cameraPosition.xz, d = p.sub(c).toVar(), at = k => bandNode(c.add(d.mul(k))); return at(0.2).add(at(0.55)).add(at(0.92)).div(3).mul(length(d)).mul(-0.0085).exp().oneMinus(); });
/** the cloud it falls from, over the point `p` */
export const roof = (p, n) => whenLive(() => bandNode(p.sub(vec2(DIR.x, DIR.z).mul(n.mul(150).add(10))), 160));
export function callRain(near = false) {
  const R = RAIN; if (R.live && R.head < LONG) { if (near) R.head = Math.max(R.head, -120); return false; }
  R.live = true; R.count++; R.blown = false; R.head = near ? -120 : FROM; return true;
}

// rings where drops land: one to a cell, somewhere new each time. Slopes.
const hash = p => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
export const drops = (p, t, size, rate, seed) => {
  const q = p.div(size), id = floor(q).toVar(), k0 = t.mul(rate).add(hash(id.add(seed)).mul(7.3)), n = floor(k0).mod(97), k = fract(k0).toVar();
  const at = vec2(hash(id.add(n.mul(3.1)).add(seed + 5)), hash(id.add(n.mul(5.7)).add(seed + 9))).mul(0.5).add(0.25), v = fract(q).sub(at).toVar(), r = length(v).add(1e-4), w = r.sub(k.mul(0.25)).toVar();
  return v.div(r).mul(sin(w.mul(75)).mul(exp(w.mul(w).mul(-700)))).mul(k.oneMinus().pow(1.6)).mul(smoothstep(0, 0.06, k));
};

/** sand under the first of a shower: round spots that grow until they meet */
export const spots = (p, near) => Fn(() => { const all = float(0).toVar(); If(uWet.greaterThan(0.002), () => { const one = (size, seed) => { const q = p.div(size), id = floor(q).toVar(), at = vec2(hash(id.add(seed)), hash(id.add(seed + 7))).mul(0.6).add(0.2), born = hash(id.add(seed + 3)).mul(0.75), r = smoothstep(born, born.add(0.12), uWet).mul(0.20).add(1e-3); return smoothstep(r, r.mul(0.6), length(fract(q).sub(at))); };
  all.assign(max(max(one(0.052, 1), one(0.071, 20)).mul(near), smoothstep(near.mul(0.42), 1, uWet))); }); return all; })();

// ---- the bow: 42 degrees round your own shadow's head, red outside; a fainter one, turned over, at 51
export const bow = (d, sun) => Fn(() => {
  const c = vec3(0).toVar();
  If(uBow.greaterThan(0.002), () => {
    const a = acos(dot(d, sun).negate().clamp(-1, 1)).mul(57.29578).toVar(), line = (at, w) => { const q = a.sub(at).div(w); return exp(q.mul(q).negate()); };
    const one = vec3(line(42.2, 0.80), line(41.35, 0.78), line(40.4, 0.90)), two = vec3(line(50.6, 1.2), line(51.7, 1.2), line(52.9, 1.3));
    c.assign(one.mul(vec3(1.0, 0.80, 0.95)).add(two.mul(vec3(1.0, 0.80, 0.95)).mul(0.12)).add(smoothstep(41.4, 34, a).mul(smoothstep(12, 36, a)).mul(0.07)).mul(uBow));
  });
  return c;
})();
/** a far storm lights its cloud from inside. `t` is the cloud there. */
export const flash = (d, t) => { const q = max(dot(d, uWhere), 0); return vec3(0.62, 0.66, 1.0).mul(uFlash).mul(q.pow(70).mul(0.85).add(q.pow(9).mul(0.10))).mul(t.mul(0.9).add(0.1)); };

export const STORM = { next: 14, at: -1, beats: [], heard: null, count: 0 };
/** one far flash: two or three soft beats, never quicker than three a second */
export function strike(t, sun) {
  const S = STORM, az = Math.atan2(sun.x, sun.z) + (Math.random() < 0.6 ? -1 : 1) * (0.35 + 0.45 * Math.random()), up = 0.10 + 0.10 * Math.random(), n = 1 + (Math.random() * 3 | 0);
  uWhere.value.set(Math.sin(az), up, Math.cos(az)).normalize(); S.at = t; S.beats = Array.from({ length: n }, (_, i) => [i * (0.36 + 0.2 * Math.random()), (i ? 0.35 : 0.6) + 0.4 * Math.random()]); S.count++; S.heard = t + 7 + 5 * Math.random();
}
export function weather(dt, t, { sun, night, still = false }) {
  const R = RAIN, S = STORM;
  if (!R.live && !still && (R.due -= dt) <= 0) callRain();
  if (R.live) { R.head += PACE * dt; if (R.head > LONG + 260) { R.live = false; R.head = -5000; R.due = (260 + 220 * Math.random()) * (R.season == null ? 1 : 1.7 - R.season); } }      // the dry half of the year rains less often
  R.here = rainAt(0, 0);
  // the cloud's shadow is here before the rain is, and lifts before the last of it
  R.over = R.live ? ease(-130, 10, R.head) * (1 - ease(LONG - 110, LONG + 40, R.head)) : 0;
  R.damp = R.here > 0.03 ? Math.min(1, R.damp + dt * R.here / 9) : Math.max(0, R.damp - dt / 100);
  const low = 1 - ease(0.42, 0.62, sun.y);                    // a high sun throws no bow above the ground
  R.bow = R.live ? ease(LONG - 70, LONG + 30, R.head) * (1 - ease(LONG + 150, LONG + 255, R.head)) * Math.min(1, low) * (1 - night) : 0;
  let f = 0; if (S.at >= 0) for (const [b, a] of S.beats) { const k = t - S.at - b; if (k > 0) f += a * Math.min(1, k / 0.05) * Math.exp(-k * 6.5); }
  if (night > 0.6 && !still && (S.next -= dt) <= 0) { S.next = 11 + 22 * Math.random(); strike(t, sun); }
  uHead.value = R.head; uOver.value = R.over; uWet.value = R.damp; uBow.value = R.bow; uFlash.value = Math.min(1, f);
}
