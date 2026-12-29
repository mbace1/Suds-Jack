// The canyon's lights and everything in it that moves: lamps along the track,
// light-arrows on the bends, a hub's gate, beams over the landing pads, the
// train on a bridge, freighters overhead, dust hanging in the air. Lamps and
// arrows are laid for a whole leg at once, one draw each.
import * as THREE from 'three';
import { canyon, base, PERIOD } from './field.js?v=4';
import { gate, built, CYAN, AMBER, RED } from './parts.js?v=3';

const { midX, halfW, lineX, TILES, FIRST } = canyon;
const EVERY = Array.from({ length: TILES }, (_, i) => i + FIRST), Z0 = 320 - FIRST * PERIOD, Z1 = Z0 - TILES * PERIOD;
// nothing shines from beyond the last rock that is drawn
const REACH = 'float reach(float z) { float d = abs(z - cameraPosition.z); return 1.0 - smoothstep(430.0, 560.0, d); }';
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export class Works {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g);
    this.u = { uT: { value: 0 }, uDusk: { value: 0 }, uH: { value: 800 }, uOn: { value: 0 }, uSunCol: { value: new THREE.Color() } };
    this.leg = null; this._gate(); this._beams(); this._ships(); this._motes(); this.lay();
    this.g.traverse(o => { o.frustumCulled = false; });
  }
  /** A new leg: its lamps, its arrows, its pads and bridges. */
  lay() {
    if (this.leg) { this.g.remove(this.leg); this.leg.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
    this.leg = new THREE.Group(); this.g.add(this.leg); const all = EVERY.map(built); this.masts = all.flatMap(b => b.masts); this.pads = all.flatMap(b => b.pads); this.spans = all.flatMap(b => b.bridges); this.gates = EVERY.filter(n => canyon.placeAt(canyon.stretch(n)) === 'hub').map(gate);
    this._lamps(); this._arrows(); this.leg.traverse(o => { o.frustumCulled = false; });
  }
  /** Every small light on the leg as one cloud of points: a hard core and a glow. */
  _lamps() {
    const P = [], C = [], K = [], lamp = (x, y, z, c, size, blink = 0) => { P.push(x, y, z); C.push(...c); K.push(size, blink); };
    for (let z = Z0 - 8; z > Z1; z -= 16) {
      const w = halfW(z) * 0.98;
      for (const s of [-1, 1]) { const x = midX(z) + s * w; lamp(x, base(x, z) + 1.5, z, s < 0 ? CYAN : AMBER, 0.55, 0); }
    }
    for (const m of this.masts) lamp(...m, RED, 1.6, 0.5 + Math.random() * 0.3);
    for (const [x, y, z, r] of this.pads) for (let i = 0; i < 6; i++) lamp(x + Math.cos(i * 1.047) * r, y + 0.4, z + Math.sin(i * 1.047) * r, i % 2 ? CYAN : AMBER, 0.6, 0.15);
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); A('position', P, 3); A('aC', C, 3); A('aK', K, 2);
    this.leg.add(new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: this.u,
      vertexShader: `attribute vec3 aC; attribute vec2 aK; varying vec3 vC; uniform float uT, uH, uDusk; ${REACH}
        void main() { vec4 p = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p;
          float on = aK.y > 0.0 ? step(0.5, fract(uT * aK.y + position.x * 0.13)) : 1.0;
          vC = aC * on * (0.8 + 1.6 * uDusk) * exp(p.z / 330.0) * reach(position.z);
          gl_PointSize = clamp(uH * projectionMatrix[1][1] * aK.x * 1.7 / max(-p.z, 0.5), 2.0, 90.0); }`,
      fragmentShader: `varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float g = 1.0 - r; gl_FragColor = vec4(vC * (0.55 * g * g * g + 5.0 * smoothstep(0.10, 0.02, r)), 1.0); ${END} }` })));
  }
  /** Arrows of light standing on the outside of the bends. */
  _arrows() {
    const P = [], U = [], I = []; let n = 0;
    for (let z = Z0 - 36; z > Z1 + 36; z -= 9) {
      const bend = (midX(z - 34) - 2 * midX(z - 14) + midX(z + 6)) / 400; if (Math.abs(bend) < 0.0036) continue;
      const s = bend > 0 ? -1 : 1, w = halfW(z) * 1.02, x = midX(z) + s * w, y = base(x, z) + 1.7, h = 2.0, l = 3.6;
      // turned half toward the driver
      const a = Math.atan2(midX(z - 5) - midX(z + 5), 10) - s * 0.55, dx = Math.sin(a) * l, dz = -Math.cos(a) * l;
      P.push(x, y, z, x + dx, y, z + dz, x, y + h, z, x + dx, y + h, z + dz);
      U.push(0, 0, z, n, 1, 0, z, n, 0, 1, z, n, 1, 1, z, n); I.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 1, n * 4 + 3, n * 4 + 2); n++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 4)); g.setIndex(I);
    this.leg.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, uniforms: this.u,
      vertexShader: `attribute vec4 aU; varying vec3 vU; varying float vF; ${REACH} void main() { vU = aU.xyw; vec3 p = position; vF = exp(-distance(p, cameraPosition) / 200.0) * reach(aU.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying vec3 vU; varying float vF; uniform float uT, uDusk; void main() {
        float a = vU.x * 1.8 + abs(vU.y - 0.5) * 1.5, s = fract(a), px = fwidth(a);
        float arrow = smoothstep(0.42, 0.42 + px, s) * smoothstep(0.92, 0.92 - px, s) * step(0.45, a) * step(a, 2.0);
        float run = 0.25 + 0.75 * pow(1.0 - fract(uT * 1.6 - vU.z * 0.22), 3.0), scan = 0.72 + 0.28 * sin(vU.y * 60.0 + uT * 7.0);
        gl_FragColor = vec4(vec3(1.0, 0.36, 0.08) * (arrow * 2.4 * run * scan + 0.05) * vF * (0.75 + 0.7 * uDusk), 1.0); ${END} }` })));
  }
  /** The start gate's five lamps, its sign, and the sheet of light you cross. */
  _gate() {
    const G = this.gate = new THREE.Group(); this.g.add(G);
    this.lamps = [];
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.05, 24), new THREE.MeshBasicMaterial({ color: 0x180404 })); m.position.set((i - 2) * 2.8, 18.4, 0.95); G.add(m); this.lamps.push(m); }
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96; this.sign = c;
    const t = this.signT = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(34, 3.2), new THREE.MeshBasicMaterial({ ...add, map: t, color: new THREE.Color(0.7, 2.6, 2.4) })); s.position.set(0, 22.6, 2.1); G.add(s);
    this.write('POWDER 2.0');
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(47, 17), new THREE.ShaderMaterial({ ...add, uniforms: this.u, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform float uT, uOn; void main() { float s = pow(0.5 + 0.5 * sin(vU.y * 210.0 - uT * 5.0), 8.0) * (0.3 + 0.7 * vU.y); float e = smoothstep(0.06, 0.0, vU.x) + smoothstep(0.94, 1.0, vU.x); gl_FragColor = vec4(vec3(0.25, 0.95, 0.88) * (s * 0.10 + e * 0.5) * uOn, 1.0); ${END} }` }));
    sheet.position.set(0, 9.6, 0); G.add(sheet); this.sheet = sheet;
  }
  write(text) {
    if (this.said === text) return; this.said = text;
    const c = this.sign.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 96); c.fillStyle = '#fff'; c.font = '700 74px ui-monospace, Menlo, Consolas, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 512, 52, 1000);
    c.fillStyle = 'rgba(0,0,0,.45)'; for (let y = 0; y < 96; y += 6) c.fillRect(0, y, 1024, 2);
    this.signT.needsUpdate = true;
  }
  /** Searchlights standing over the dock. */
  _beams() {
    const geo = new THREE.CylinderGeometry(9, 0.5, 90, 20, 1, true); geo.translate(0, 45, 0);
    const mat = new THREE.ShaderMaterial({ ...add, uniforms: this.u, vertexShader: 'varying float vY; varying vec3 vN, vV; void main() { vY = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying float vY; varying vec3 vN, vV; uniform float uDusk; void main() { float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.55, 0.85, 1.0) * f * f * pow(1.0 - vY, 1.8) * (0.05 + 0.34 * uDusk), 1.0); ${END} }` });
    this.beams = [0, 1, 2].map(() => { const m = new THREE.Mesh(geo, mat); this.g.add(m); return m; });
  }
  /** A train on the bridge, and freighters crossing overhead. */
  _ships() {
    const hull = new THREE.MeshLambertMaterial({ color: 0xa89a80 }), dark = new THREE.MeshLambertMaterial({ color: 0x2c2a34 }), hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 4.5, 5.0) }), warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.0, 2.2, 0.9) });
    const box = (G, w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); G.add(q); };
    const cyl = (G, r0, r1, l, x, y, z, m) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, 14), m); q.rotation.x = Math.PI / 2; q.position.set(x, y, z); G.add(q); };
    this.train = new THREE.Group();
    for (let i = 0; i < 5; i++) { box(this.train, 13, 3.4, 3, i * 14, 0, 0, i ? hull : dark); box(this.train, 11.5, 0.7, 3.1, i * 14, 0.6, 0, warm); }
    this.g.add(this.train);
    this.fly = [[-70, 118, 5.5, 1.5, 0], [55, 92, -4, 1, 210], [12, 150, 8, 2.4, 420]].map(([x, y, v, s, off]) => {
      const G = new THREE.Group();
      cyl(G, 3.2, 1.0, 11, 0, 0, -20, hull); cyl(G, 3.2, 3.2, 20, 0, 0, -5, hull); box(G, 9, 2.4, 18, 0, -2.4, 0, dark); box(G, 14, 0.8, 8, 0, 0, 7, hull); box(G, 2.4, 5, 6, 0, 4, 4, dark); box(G, 2.6, 0.5, 4, 0, 5.2, 3.2, warm);
      for (const s2 of [-1, 1]) { cyl(G, 2.1, 1.7, 13, s2 * 5.4, 0.4, 8, hull); cyl(G, 1.5, 1.5, 0.6, s2 * 5.4, 0.4, 14.7, hot); }
      G.scale.setScalar(s); G.userData = { x, y, v, off }; this.g.add(G); return G;
    });
  }
  /** Dust in the air close by: what makes speed show. */
  _motes() {
    const N = 700, P = new Float32Array(N * 3); for (let i = 0; i < P.length; i++) P[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    this.g.add(new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: this.u,
      vertexShader: `varying float vA; uniform float uT, uH; void main() { vec3 S = vec3(54.0, 22.0, 70.0), q = position * S + vec3(uT * 1.1, sin(uT * 0.4 + position.x * 40.0), 0.0);
        vec3 p = cameraPosition + mod(q - cameraPosition, S) - S * 0.5; vec4 v = viewMatrix * vec4(p, 1.0); vA = smoothstep(35.0, 12.0, -v.z) * smoothstep(0.6, 3.0, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uH * 0.055 / max(-v.z, 0.5), 1.0, 7.0); }`,
      fragmentShader: `varying float vA; uniform vec3 uSunCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; gl_FragColor = vec4(uSunCol * 0.42 * vA * max(1.0 - dot(q, q), 0.0), 1.0); ${END} }` })));
  }
  /** @param o { camera, height px, dusk 0..1, sun, lights 0..5, live, sign } */
  update(dt, o) {
    const U = this.u, z = o.camera.position.z, at = z + (o.back ? 160 : -160), close = (a, f) => a.reduce((b, q) => !b || Math.abs(f(q) - at) < Math.abs(f(b) - at) ? q : b, null); U.uT.value += dt;
    const t = U.uT.value; U.uDusk.value = o.dusk; U.uH.value = o.height / 2; U.uOn.value = o.live ? 1 : 0.35; U.uSunCol.value.copy(o.sun);
    const Q = close(this.gates, g => g.z); this.gate.visible = !!Q && Math.abs(Q.z - z) < 590; if (Q) { this.gate.position.set(Q.x, 0, Q.z); this.gate.rotation.y = -Q.yaw; }
    this.lamps.forEach((m, i) => m.material.color.setRGB(...(i < o.lights ? [7, 0.5, 0.25] : [0.05, 0.012, 0.012]))); this.write(o.sign); this.sheet.visible = !o.hub;
    const P = this.pads.filter(p => Math.abs(p[2] - z) < 560).sort((a, b) => Math.abs(a[2] - at) - Math.abs(b[2] - at));
    this.beams.forEach((m, i) => { const p = P[i]; m.visible = !!p; if (p) m.position.set(p[0], p[1], p[2]); m.rotation.set(0.22 + 0.24 * Math.sin(t * 0.31 + i * 2), 0, -0.30 + 0.26 * Math.sin(t * 0.23 + i)); });
    const B = close(this.spans, b => b.z), k = ((t * 0.045) % 1) * 300 - 150; this.train.visible = !!B && Math.abs(B.z - z) < 560; if (B) { this.train.position.set(B.x + k * Math.cos(B.yaw), B.y + 4.2, B.z + k * Math.sin(B.yaw)); this.train.rotation.y = -B.yaw; }
    for (const G of this.fly) { const D = G.userData, L = 900; let q = (D.off - t * D.v * 2.2) % L; G.position.set(D.x + 14 * Math.sin(t * 0.1 + D.off), D.y, z - 330 + q - L * Math.round((q - 0) / L)); G.rotation.set(0, D.v < 0 ? Math.PI : 0, 0.05 * Math.sin(t * 0.3 + D.off)); }
  }
}
export { lineX };
