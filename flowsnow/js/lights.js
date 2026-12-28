// The lanterns: the thing to aim for. A string of paper lights hung down the
// best line of the mountain, eight to a phrase, each one the next note of a
// rising scale. Carve through one and it falls in behind you; gather eight and
// they let go and climb into the sky ahead. Missing one costs nothing.
//
// lightAt(i) is pure, like the mountain it hangs over, so the renderer, the
// chime and any test ask one function where a light is.
import * as THREE from 'three';
import { lineX, height, kickerAt, chapter, KICK_STEP } from './terrain.js?v=5';

export const STEP = 11;            // metres between lights: about half a second at a ride
export const PHRASE = 8;           // lights to a phrase, then a breath of three
const BAR = PHRASE + 3;
const REACH = 2.9;                 // how near counts as through it
const AHEAD = 26, TAIL = PHRASE;
const RISERS = 24;

// the line itself: a slow slalom down the gully, drawn in to meet the kickers
export function pathX(z) {
  const C = chapter(z), d = -z;
  const amp = Math.min(6.5, C.gully * 0.3) * Math.min(1, d / 90);
  let x = lineX(z) + Math.sin(d * 0.05) * amp;
  const k0 = Math.floor(d / KICK_STEP);
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    const K = kickerAt(k);
    if (!K || Math.abs(K.x - lineX(K.z)) > 15) continue;
    const w = Math.exp(-((z - K.z) ** 2) / (26 * 26));
    x += (K.x - x) * w;
  }
  return x;
}
export function lightAt(i) {
  if (i < 0 || i % BAR >= PHRASE) return null;
  const z = -(16 + i * STEP);
  if (z < -2380) return null;
  const x = pathX(z);
  // past the lip of a kicker the string rises: it is hung where you will be
  let lift = 0;
  const k0 = Math.floor(-z / KICK_STEP);
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    const K = kickerAt(k);
    if (!K || Math.abs(K.x - x) > 6) continue;
    const past = K.z - z;
    if (past > 0 && past < 34) lift = Math.max(lift, Math.sin(past / 34 * Math.PI) * 1.8);
  }
  return { x, z, y: height(x, z) + 1.25 + lift, note: i % BAR };
}

export const lampVert = /* glsl */`
  attribute vec2 aLamp;                     // size in metres, phase
  uniform vec3 uCam; uniform float uFogDensity, uScale, uTime;
  varying float vFog; varying float vPh;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    w.y += sin(uTime * 1.6 + aLamp.y) * 0.08;
    float d = length(uCam - w.xyz);
    vFog = 1.0 - exp(-uFogDensity * uFogDensity * d * d);
    vPh = aLamp.y;
    vec4 mv = viewMatrix * w;
    gl_PointSize = clamp(aLamp.x * uScale / max(0.8, -mv.z), 0.0, 260.0);
    if (gl_PointSize < 5.0 && aLamp.x > 0.0) gl_PointSize = 5.0;
    gl_Position = projectionMatrix * mv;
  }`;
export const lampFrag = /* glsl */`
  uniform vec3 uFog; uniform float uTime;
  varying float vFog; varying float vPh;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0; q.y = -q.y;
    float d = length(q);
    float halo = pow(max(0.0, 1.0 - d), 2.2);
    // a paper lantern: a soft barrel with a dark cap above and below
    vec2 b = abs(q) - vec2(0.10, 0.17);
    float body = 1.0 - smoothstep(0.10, 0.14, length(max(b, 0.0)));
    float cap = step(0.24, abs(q.y)) * body;
    float glow = 0.86 + 0.14 * sin(uTime * 7.0 + vPh * 5.0);
    vec3 paper = mix(vec3(1.0, 0.24, 0.03), vec3(1.0, 0.86, 0.42), smoothstep(0.24, 0.0, length(q * vec2(1.0, 0.8))) * glow);
    vec3 col = mix(vec3(1.0, 0.46, 0.10), paper, body);
    col = mix(col, vec3(0.35, 0.07, 0.06), cap * 0.8);
    col = mix(col, uFog, vFog * 0.55);
    float a = max(body, halo * 0.6 * glow);
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
  }`;

export class Lights {
  constructor(scene, u) {
    this.N = AHEAD + TAIL + RISERS;
    const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.N * 3); this.lamp = new Float32Array(this.N * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aLamp', new THREE.BufferAttribute(this.lamp, 2).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: lampVert, fragmentShader: lampFrag, transparent: true, depthWrite: false });
    const m = new THREE.Points(g, this.mat); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
    // the pool of light each one throws on the snow, which is what hangs it in the world
    const pg = new THREE.CircleGeometry(1.7, 20); pg.rotateX(-Math.PI / 2);
    this.pools = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`varying vec2 vUv; void main() { float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(1.0, 0.45, 0.12, pow(max(0.0, 1.0 - d), 1.4) * 0.62); }`,
    }), AHEAD);
    this.pools.frustumCulled = false; scene.add(this.pools);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    this._n = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0);
    this.cache = new Map();
    this.reset();
  }
  reset() {
    this.next = 0; this.taken = 0; this.chain = 0; this.tail = []; this.risers = []; this.hist = []; this.got = new Set(); this.dirty = true;
  }
  at(i) { let L = this.cache.get(i); if (L === undefined) { L = lightAt(i); this.cache.set(i, L); } return L; }
  // where to point: the next light still ahead of the rider
  aim(s) { for (let i = this.next; i < this.next + 8; i++) { const L = this.at(i); if (L && L.z < s.z - 3) return L; } return null; }

  // one physics step: did the rider go through one? ev: { light(note, chain, L), phrase() }
  step(s, ev) {
    for (;;) {
      const L = this.at(this.next);
      if (!L) { if (-(16 + this.next * STEP) < s.z) return; this.next++; continue; }
      const near = Math.hypot(s.x - L.x, s.z - L.z) < REACH;
      if (near && s.y < L.y + 3.2) {
        this.got.add(this.next); this.next++; this.taken++; this.chain++; this.dirty = true;
        this.tail.push({ x: L.x, y: L.y, z: L.z });
        ev.light?.(L.note, this.chain, L);
        if (this.tail.length >= PHRASE) {
          // let go: they climb ahead of the rider, spread, and are gone
          this.tail.forEach((p, k) => {
            const a = (k - 3.5) * 0.16;
            this.risers.push({ ...p, vx: s.vx * 1.12 + a * 7, vy: 1.6 + s.vy * 0.5 + (k % 3) * 0.7, vz: s.vz * 1.12 - 5 - (k % 4) * 1.6, t: 0 });
          });
          while (this.risers.length > RISERS) this.risers.shift();
          this.tail = []; ev.phrase?.();
        }
      } else if (s.z < L.z - REACH) { this.next++; this.chain = 0; this.dirty = true; } else return;
    }
  }
  update(s, dt, time) {
    // the gathered ones follow the way the rider came
    const H = this.hist;
    const h0 = H[0];
    if (!h0 || Math.hypot(s.x - h0[0], s.y - h0[1], s.z - h0[2]) > 0.35) { H.unshift([s.x, s.y + (s.sink || 0), s.z]); if (H.length > 60) H.pop(); }
    let n = 0;
    const put = (x, y, z, size, ph) => { this.pos[n * 3] = x; this.pos[n * 3 + 1] = y; this.pos[n * 3 + 2] = z; this.lamp[n * 2] = size; this.lamp[n * 2 + 1] = ph; n++; };
    let pn = 0;
    for (let i = Math.max(0, this.next - 1), c = 0; c < AHEAD && i < this.next + 36; i++) {
      const L = this.at(i); if (!L || this.got.has(i)) continue;
      // the next one to take is the biggest, so the eye always has one answer
      put(L.x, L.y, L.z, i === this.next ? 3.0 + Math.sin(time * 5) * 0.25 : 2.3, i * 1.7); c++;
      if (this.dirty) {
        const h = 0.7; this._n.set(height(L.x - h, L.z) - height(L.x + h, L.z), 2 * h, height(L.x, L.z - h) - height(L.x, L.z + h)).normalize();
        this._q.setFromUnitVectors(this._up, this._n);
        this._m.compose(this._p.set(L.x, height(L.x, L.z) + 0.06, L.z), this._q, this._s); this.pools.setMatrixAt(pn++, this._m);
      }
    }
    if (this.dirty) { this.pools.count = pn; this.pools.instanceMatrix.needsUpdate = true; this.dirty = false; }
    const k = 1 - Math.exp(-dt * 11);
    this.tail.forEach((p, j) => {
      const h = H[Math.min(H.length - 1, 1 + j)] || [s.x, s.y, s.z];
      // two strands either side of him, low, never over him
      const a = (j % 2 ? 1 : -1) * (0.85 + j * 0.05), y = 0.55 + Math.sin(time * 3 + j) * 0.16 + j * 0.05;
      const cx = Math.cos(s.yaw), sx = Math.sin(s.yaw);
      p.x += s.vx * dt; p.y += s.vy * dt; p.z += s.vz * dt;
      p.x += (h[0] + cx * a - p.x) * k; p.y += (h[1] + y - p.y) * k; p.z += (h[2] + sx * a - p.z) * k;
      put(p.x, p.y, p.z, 0.55, j);
    });
    for (let i = this.risers.length - 1; i >= 0; i--) {
      const r = this.risers[i]; r.t += dt;
      if (r.t > 7) { this.risers.splice(i, 1); continue; }
      r.vy += dt * 1.1; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt;
      put(r.x, r.y, r.z, (1.2 + Math.min(2.4, r.t * 1.6)) * Math.min(1, (7 - r.t) / 2), i);
    }
    this.geo.setDrawRange(0, n);
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aLamp.needsUpdate = true;
  }
}

// Wind you can see: thin streaks hung in the air that the rider goes through.
// They only appear with speed, and there are none at a crawl.
const WN = 70;
export class Wind {
  constructor(scene) {
    this.p = Array.from({ length: WN }, () => [0, 0, 1e9]);
    this.pos = new Float32Array(WN * 6); this.geo = new THREE.BufferGeometry();
    const col = new Float32Array(WN * 8); for (let i = 0; i < WN; i++) { col.set([1, 1, 1, 0.9, 1, 1, 1, 0], i * 8); }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    this.mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false });
    this.mesh = new THREE.LineSegments(this.geo, this.mat); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  update(s, cam) {
    const k = Math.max(0, Math.min(1, (s.speed - 11) / 13));
    this.mat.opacity = k * 0.45; this.mesh.visible = k > 0.01;
    if (!this.mesh.visible) return;
    const l = s.speed || 1, dx = s.vx / l, dy = s.vy / l, dz = s.vz / l, len = 0.5 + s.speed * 0.09;
    for (let i = 0; i < WN; i++) {
      const p = this.p[i];
      const ahead = (p[0] - cam.x) * dx + (p[1] - cam.y) * dy + (p[2] - cam.z) * dz;
      if (ahead < 0 || ahead > 60) {
        const a = Math.random() * Math.PI * 2, r = 5 + Math.random() * 10, f = 14 + Math.random() * 40;
        p[0] = cam.x + dx * f + Math.cos(a) * r * -dz; p[1] = cam.y + dy * f + Math.abs(Math.sin(a)) * r * 0.5 - 0.8; p[2] = cam.z + dz * f + Math.cos(a) * r * dx;
      }
      const o = i * 6;
      this.pos[o] = p[0]; this.pos[o + 1] = p[1]; this.pos[o + 2] = p[2];
      this.pos[o + 3] = p[0] + dx * len; this.pos[o + 4] = p[1] + dy * len; this.pos[o + 5] = p[2] + dz * len;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}
