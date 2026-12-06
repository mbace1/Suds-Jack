// THE VIEW — three.js. Reads the sim, never writes it.
//
// The look is soft toys on a candy river: fat round shapes, pastel colour,
// one warm key light with a real shadow under everything, glossy vinyl.
//
// The water is a sheet rebuilt every frame from the sim's own Water — the
// same height() the tubes float on and the same flow() that drags them — so
// a pillow on a rock, the boil under a drop and the ring off a splash are
// drawn exactly where they push. Its shader only adds what a height cannot
// show: foam and glints carried along the current, and a pale rim at a
// grazing angle.

import * as THREE from '../vendor/three.module.min.js';
import * as R from './river.js?v=5';
import { TUBE_R, TUBE_TUBE, WEAPON_IDS } from './sim.js?v=5';

export const COLORS = ['#ff5fa2', '#35b6ff', '#ffd23f', '#5fe08a', '#b28dff', '#ff9a4d'];

const tmp = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpM = new THREE.Matrix4(), tmpC = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// merge a few primitives into one vertex-coloured geometry (one draw call)
function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [g0, color, m] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (m) g.applyMatrix4(m);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    tmpC.set(color);
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(tmpC.r, tmpC.g, tmpC.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz));

const W_ROWS = 176, W_COLS = 47, W_STEP = 0.85;
const _fl = { x: 0, z: 0 };
const softDot = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

export class View {
  constructor(host) {
    this.host = host;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.08;
    host.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.5, 400);
    this.camera.position.set(0, 16, 14);
    this.focus = new THREE.Vector3(0, 0, -R.START_S);
    this.shake = 0; this.kick = 0; this.fov0 = 45; this.winT = 0; this.confT = 0;

    // sky: a vertical ramp, pale at the horizon
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#6ecbff'); grad.addColorStop(0.55, '#bfeaff'); grad.addColorStop(1, '#fff2e0');
    g.fillStyle = grad; g.fillRect(0, 0, 4, 128);
    const sky = new THREE.CanvasTexture(c); sky.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog('#d6f1f6', 80, 260);
    // the same ramp, wrapped round the scene, is what the vinyl and the water reflect
    const env = new THREE.CanvasTexture(c); env.colorSpace = THREE.SRGBColorSpace; env.mapping = THREE.EquirectangularReflectionMapping;
    this.scene.environment = env; this.scene.environmentIntensity = 0.55;

    this.scene.add(new THREE.HemisphereLight('#d8f3ff', '#8fd08a', 1.15));
    const sun = this.sun = new THREE.DirectionalLight('#fff1d2', 2.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    this.scene.add(sun, sun.target);

    this.course = new THREE.Group();     // rebuilt per sim
    this.scene.add(this.course);
    this._water();
    this._particles();
    this._fx();
    this.resize();
  }

  resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = this.fov0 = w < h ? 62 : 45;
    this.camera.updateProjectionMatrix();
  }

  // ── water ────────────────────────────────────────────────────────────────
  _water() {
    const n = W_ROWS * W_COLS;
    const geo = new THREE.BufferGeometry();
    this.wPos = new Float32Array(n * 3); this.wCol = new Float32Array(n * 3); this.wNor = new Float32Array(n * 3);
    this.wFoam = new Float32Array(n); this.wFlow = new Float32Array(n * 2); this.wLean = new Float32Array(n * 2);
    geo.setAttribute('position', new THREE.BufferAttribute(this.wPos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(this.wNor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.wCol, 3));
    geo.setAttribute('aFoam', new THREE.BufferAttribute(this.wFoam, 1));
    geo.setAttribute('aFlow', new THREE.BufferAttribute(this.wFlow, 2));
    const idx = [];
    for (let r = 0; r < W_ROWS - 1; r++) for (let c = 0; c < W_COLS - 1; c++) {
      const a = r * W_COLS + c, b = a + 1, e = a + W_COLS, f = e + 1;
      idx.push(a, b, e, b, f, e);
    }
    geo.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.86, roughness: 0.12, metalness: 0.0 });
    const uTime = this.wTime = { value: 0 };
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aFoam;\nattribute vec2 aFlow;\nvarying float vFoam;\nvarying vec2 vFlow;\nvarying vec3 vWp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoam = aFoam; vFlow = aFlow; vWp = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform float uTime; varying float vFoam; varying vec2 vFlow; varying vec3 vWp;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .6 + vn(p * 2.13 + 3.1) * .3 + vn(p * 4.7 + 1.7) * .1; }
// a pattern CARRIED by the current: two copies, each reset before it smears, cross-faded
float flowN(vec2 uv, vec2 fl, vec2 sc){
  float p1 = fract(uTime * .3), p2 = fract(uTime * .3 + .5);
  float a = fbm((uv - fl * p1 * 1.8) * sc), b = fbm((uv - fl * p2 * 1.8) * sc + 5.7);
  return mix(a, b, abs(1. - 2. * p1));
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float wN = flowN(vWp.xz, vFlow, vec2(.9));
float wS = flowN(vWp.xz, vFlow, vec2(1.7, .42));
float wFoam = smoothstep(.74 - vFoam * .5, .86 - vFoam * .5, wN * .45 + wS * .55);
float wGlint = smoothstep(.7, .86, flowN(vWp.xz, vFlow, vec2(2.6, 1.1))) * (1. - wFoam);
float wDark = smoothstep(.25, .6, wS) * .1;
diffuseColor.rgb = mix(diffuseColor.rgb * (1. - wDark) + wGlint * .16, vec3(1.), wFoam);
diffuseColor.a = mix(diffuseColor.a, 1., wFoam);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float wFres = pow(1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), 3.);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88, .97, 1.), wFres * .5 * (1. - wFoam));
roughnessFactor = mix(roughnessFactor, .95, wFoam);`);
    };
    this.water = new THREE.Mesh(geo, mat);
    this.water.frustumCulled = false;
    this.water.receiveShadow = true;
    this.scene.add(this.water);
    this.cShallow = new THREE.Color('#5fe6d8'); this.cDeep = new THREE.Color('#1790c8');
  }

  _updateWater(t) {
    const W = this.sim.water;
    const s0 = Math.floor((-this.camera.position.z - 10) / W_STEP) * W_STEP;
    const P = this.wPos, C = this.wCol, N = this.wNor, F = this.wFoam, FL = this.wFlow, sh = this.cShallow, dp = this.cDeep;
    let k = 0, i = 0;
    for (let r = 0; r < W_ROWS; r++) {
      const s = s0 + r * W_STEP, c0 = R.cx(s), hw = R.halfW(s) + 1.5, rp = R.rapid(s), sl = R.slope(s), base = R.surfY(s);
      for (let c = 0; c < W_COLS; c++, i++, k += 3) {
        const f = c / (W_COLS - 1) * 2 - 1, x = c0 + f * hw, z = -s;
        const y = W.height(x, z), wv = y - base, calm = R.waterY(x, z, t);
        P[k] = x; P[k + 1] = y; P[k + 2] = z;
        W.flow(x, z, _fl);
        FL[i * 2] = _fl.x; FL[i * 2 + 1] = _fl.z;
        const edge = f * f;
        // white where it breaks: the top of a haystack, a chute, the bank
        let foam = rp * 0.12 + Math.max(0, wv - 0.22) * 1.5 + Math.max(0, wv) * 0.5 * rp + Math.max(0, sl - 0.1) * 1.6 + Math.max(0, edge - 0.8) * 1.4;
        foam += Math.max(0, -wv - 0.25) * 0.9;                  // the lip of a whirlpool
        foam += Math.abs(y - calm) * 1.5;                       // rock pillows, holes, the ring off a splash
        if (_fl.z > 0.2 && edge < 0.8) foam += 0.5;             // the pile of a hole: all of it white
        F[i] = Math.min(0.92, foam);
        // glassy green on a tongue and a crest's shoulder, dark in the trough behind it
        // and a pool — slack water behind a boulder or off the fast line — is deep and dark
        const slack = edge < 0.75 ? Math.max(0, 1 - Math.hypot(_fl.x, _fl.z) / (R.speed(s) * 0.45)) : 0;
        foam *= 1 - 0.6 * slack;
        const d = Math.max(0, Math.min(1.45, 1 - edge * 0.85 - wv * 0.55 + slack * 0.4));
        C[k] = sh.r + (dp.r - sh.r) * d; C[k + 1] = sh.g + (dp.g - sh.g) * d; C[k + 2] = sh.b + (dp.b - sh.b) * d;
      }
    }
    // Eddy lines: where fast water runs beside slow water it tears into foam.
    // And crests PINCH: a real wave is sharper than a sine because the water
    // gathers toward its top, so each vertex leans uphill — that lean is what
    // makes a haystack stand up instead of lying there like a blanket.
    for (let r = 1; r < W_ROWS - 1; r++) {
      const base = R.surfY(s0 + r * W_STEP);
      for (let c = 1; c < W_COLS - 1; c++) {
        const j = r * W_COLS + c, k3 = j * 3;
        const shear = Math.abs(FL[(j + 1) * 2 + 1] - FL[(j - 1) * 2 + 1]) + 0.5 * Math.abs(FL[(j + W_COLS) * 2 + 1] - FL[(j - W_COLS) * 2 + 1]);
        if (shear > 1.3) F[j] = Math.min(0.92, F[j] + (shear - 1.3) * 0.22);
        const up = P[k3 + 1] - base;
        if (up > -0.05) {
          const gx = (P[k3 + 4] - P[k3 - 2]) / ((P[k3 + 3] - P[k3 - 3]) || 1);
          const gz = (P[k3 - W_COLS * 3 + 1] - P[k3 + W_COLS * 3 + 1]) / (2 * W_STEP) + R.slope(s0 + r * W_STEP);
          const q = Math.min(1, up + 0.05) * 0.85;
          this.wLean[j * 2] = Math.max(-0.4, Math.min(0.4, gx * q));
          this.wLean[j * 2 + 1] = Math.max(-0.4, Math.min(0.4, gz * q)) - Math.max(0, up - 0.3) * 0.3;   // and the top is carried downstream
        } else this.wLean[j * 2] = this.wLean[j * 2 + 1] = 0;
      }
    }
    for (let j = 0, n = W_ROWS * W_COLS; j < n; j++) { P[j * 3] += this.wLean[j * 2]; P[j * 3 + 2] += this.wLean[j * 2 + 1]; }
    // smooth normals straight off the grid
    for (let r = 0; r < W_ROWS; r++) for (let c = 0; c < W_COLS; c++) {
      const j = (r * W_COLS + c) * 3;
      const a = (r * W_COLS + Math.max(0, c - 1)) * 3, b = (r * W_COLS + Math.min(W_COLS - 1, c + 1)) * 3;
      const u = (Math.max(0, r - 1) * W_COLS + c) * 3, d = (Math.min(W_ROWS - 1, r + 1) * W_COLS + c) * 3;
      const nx = -(P[b + 1] - P[a + 1]) / (P[b] - P[a] || 1), nz = -(P[d + 1] - P[u + 1]) / (P[d + 2] - P[u + 2] || -1);
      const l = 1 / Math.hypot(nx, 1, nz);
      N[j] = nx * l; N[j + 1] = l; N[j + 2] = nz * l;
    }
    const g = this.water.geometry.attributes;
    g.position.needsUpdate = g.color.needsUpdate = g.normal.needsUpdate = g.aFoam.needsUpdate = g.aFlow.needsUpdate = true;
    this.wTime.value = t;
  }

  // ── splash particles ─────────────────────────────────────────────────────
  _particles() {
    const N = this.pN = 520;
    this.pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
    this.pMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3);
    this.pMesh.frustumCulled = false;
    this.pData = Array.from({ length: N }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, size: 0 }));
    this.pNext = 0;
    this.scene.add(this.pMesh);
  }
  burst(x, y, z, n, speed, size, color = '#ffffff', up = 1) {
    tmpC.set(color);
    for (let i = 0; i < n; i++) {
      const j = this.pNext = (this.pNext + 1) % this.pN, p = this.pData[j];
      const a = Math.random() * 6.283, h = Math.random();
      p.x = x; p.y = y; p.z = z;
      p.vx = Math.cos(a) * speed * (0.3 + h); p.vz = Math.sin(a) * speed * (0.3 + h);
      p.vy = speed * (0.8 + Math.random()) * up;
      p.life = 0.5 + Math.random() * 0.5; p.size = size * (0.6 + Math.random() * 0.8);
      this.pMesh.setColorAt(j, tmpC);
    }
    this.pMesh.instanceColor.needsUpdate = true;
  }
  _updateParticles(dt) {
    for (let j = 0; j < this.pN; j++) {
      const p = this.pData[j];
      if (p.life > 0) {
        p.life -= dt; p.vy -= 20 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const s = p.life > 0 ? p.size * Math.min(1, p.life * 3) : 0;
        tmpM.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
      } else tmpM.makeScale(0, 0, 0);
      this.pMesh.setMatrixAt(j, tmpM);
    }
    this.pMesh.instanceMatrix.needsUpdate = true;
  }

  // ── mist, foam on the water, shock rings ─────────────────────────────────
  _fx() {
    const dot = softDot();
    const M = this.mN = 360, g = new THREE.BufferGeometry();
    this.mPos = new Float32Array(M * 3).fill(-999); this.mCol = new Float32Array(M * 4).fill(1);
    g.setAttribute('position', new THREE.BufferAttribute(this.mPos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.mCol, 4));
    this.mist = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size: 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, vertexColors: true }));
    this.mist.frustumCulled = false;
    this.mData = Array.from({ length: M }, () => ({ vx: 0, vy: 0, vz: 0, life: 0, max: 1, a: 0.5 }));
    this.mNext = 0;
    this.scene.add(this.mist);

    const F = this.fN = 260;
    const fg = new THREE.CircleGeometry(1, 10); fg.rotateX(-Math.PI / 2);
    this.foam = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), F);
    this.foam.frustumCulled = false;
    this.fData = Array.from({ length: F }, () => ({ x: 0, z: 0, vx: 0, vz: 0, life: 0, max: 1, size: 0 }));
    this.fNext = 0;
    this.scene.add(this.foam);

    this.rings = Array.from({ length: 8 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.userData = { life: 0, max: 1, r: 1 };
      this.scene.add(m);
      return m;
    });
    this.rNext = 0;
    this.emitT = 0;
  }
  puff(x, y, z, n, spread, rise, alpha = 0.5, life = 1.2) {
    for (let i = 0; i < n; i++) {
      const j = this.mNext = (this.mNext + 1) % this.mN, d = this.mData[j];
      this.mPos[j * 3] = x + (Math.random() - 0.5) * spread; this.mPos[j * 3 + 1] = y + Math.random() * 0.4; this.mPos[j * 3 + 2] = z + (Math.random() - 0.5) * spread;
      d.vx = (Math.random() - 0.5) * spread * 0.6; d.vz = (Math.random() - 0.5) * spread * 0.6; d.vy = rise * (0.5 + Math.random());
      d.life = d.max = life * (0.6 + Math.random() * 0.8); d.a = alpha;
    }
  }
  fleck(x, z, size, life = 1.1, vx = 0, vz = 0) {
    const j = this.fNext = (this.fNext + 1) % this.fN, d = this.fData[j];
    d.x = x; d.z = z; d.vx = vx; d.vz = vz; d.size = size; d.life = d.max = life;
  }
  ring(x, y, z, r, life = 0.6, color = '#ffffff') {
    const m = this.rings[this.rNext = (this.rNext + 1) % this.rings.length];
    m.position.set(x, y, z); m.material.color.set(color); m.visible = true;
    m.userData.life = m.userData.max = life; m.userData.r = r;
  }
  _updateFx(dt, t) {
    const W = this.sim.water;
    for (let j = 0; j < this.mN; j++) {
      const d = this.mData[j];
      if (d.life <= 0) { this.mCol[j * 4 + 3] = 0; continue; }
      d.life -= dt;
      this.mPos[j * 3] += d.vx * dt; this.mPos[j * 3 + 1] += d.vy * dt; this.mPos[j * 3 + 2] += d.vz * dt;
      d.vy *= 1 - dt * 0.8;
      const k = d.life / d.max;
      this.mCol[j * 4 + 3] = d.life > 0 ? d.a * Math.sin(Math.PI * Math.min(1, k * 1.25)) : 0;
    }
    this.mist.geometry.attributes.position.needsUpdate = this.mist.geometry.attributes.color.needsUpdate = true;
    for (let j = 0; j < this.fN; j++) {
      const d = this.fData[j];
      if (d.life > 0) {
        d.life -= dt;
        W.flow(d.x, d.z, _fl);
        d.x += (d.vx + _fl.x * 0.9) * dt; d.z += (d.vz + _fl.z * 0.9) * dt;
        d.vx *= 1 - dt * 2; d.vz *= 1 - dt * 2;
        const k = Math.max(0, d.life / d.max), sc = d.size * (0.35 + 0.65 * Math.sin(Math.PI * Math.sqrt(k)));
        tmpM.makeScale(sc, 1, sc).setPosition(d.x, W.height(d.x, d.z) + 0.07, d.z);
      } else tmpM.makeScale(0, 0, 0);
      this.foam.setMatrixAt(j, tmpM);
    }
    this.foam.instanceMatrix.needsUpdate = true;
    for (const m of this.rings) {
      const u = m.userData;
      if (u.life <= 0) { m.visible = false; continue; }
      u.life -= dt;
      const k = 1 - Math.max(0, u.life / u.max), r = u.r * (0.15 + 0.85 * Math.sqrt(k));
      m.scale.set(r, r, 1); m.material.opacity = 0.8 * (1 - k);
    }
    // standing spray: the foot of every drop, and the white water of a rapid
    this.emitT += dt;
    while (this.emitT > 0.033) {
      this.emitT -= 0.033;
      const fs = -this.focus.z;
      for (const [d, h] of R.DROPS) {
        if (d < fs - 30 || d > fs + 90) continue;
        const s = d + 2 + Math.random() * 3, u = (Math.random() * 2 - 1) * (R.halfW(s) - 0.5);
        this.puff(R.cx(s) + u, R.surfY(s) + 0.1, -s, 2, 1.8, 1.8 + h * 0.6, 0.45, 1.8);
        if (Math.random() < 0.5) this.burst(R.cx(s) + u, R.surfY(s) + 0.1, -s, 1, 1.8 + h * 0.4, 0.09);
        if (Math.random() < 0.6) this.fleck(R.cx(s + 2) + u, -(s + 2), 0.35 + Math.random() * 0.5, 2.2);
      }
      for (let n = 0; n < 2; n++) {
        const s = fs - 14 + Math.random() * 80, rp = R.rapid(s);
        if (Math.random() > rp * 0.8) continue;
        const u = (Math.random() * 2 - 1) * (R.halfW(s) - 0.6), x = R.cx(s) + u;
        if (Math.random() < 0.5) this.puff(x, W.height(x, -s) + 0.1, -s, 1, 0.8, 0.9, 0.22, 0.9);
        else this.fleck(x, -s, 0.25 + Math.random() * 0.4, 1.4);
      }
      for (const f of R.HOLES) {                              // a hole throws spray off its pile, all the time
        if (f.s < fs - 20 || f.s > fs + 80) continue;
        const u = f.u + (Math.random() * 2 - 1) * f.w * 0.9, s = f.s + 2 + Math.random() * 1.8, x = R.cx(s) + u, y = W.height(x, -s);
        this.puff(x, y + 0.1, -s, 1, 1.2, 1.3 * f.k, 0.4, 1.2);
        if (Math.random() < 0.7) this.burst(x, y + 0.15, -s, 1, 2.6 * f.k, 0.08);
        if (Math.random() < 0.5) this.fleck(x, -(s + 1.5), 0.3 + Math.random() * 0.4, 2);
      }
      for (const f of R.LEDGES) {                             // a ledge is white from bank to bank, except its gap
        if (f.s < fs - 20 || f.s > fs + 80) continue;
        for (let n = 0; n < 3; n++) {
          const hw = R.halfW(f.s), u = (Math.random() * 2 - 1) * hw * 0.85;
          if (Math.abs(u - f.gu) < f.gw) continue;
          const s = f.s + 2 + Math.random() * 1.8, x = R.cx(s) + u, y = W.height(x, -s);
          this.puff(x, y + 0.1, -s, 1, 1.1, 1.1 * f.k, 0.4, 1.2);
          if (Math.random() < 0.6) this.burst(x, y + 0.15, -s, 1, 2.2 * f.k, 0.08);
          if (Math.random() < 0.4) this.fleck(x, -(s + 1.5), 0.3 + Math.random() * 0.4, 2);
        }
      }
      for (const f of R.BOILS) {                              // a boil carries its foam outward in a ring
        if (f.s < fs - 20 || f.s > fs + 80 || Math.random() > 0.5) continue;
        const a = Math.random() * 6.283, d = f.r * (0.3 + Math.random() * 0.5);
        this.fleck(f.x + Math.cos(a) * d, -f.s + Math.sin(a) * d, 0.2 + Math.random() * 0.3, 1.8);
      }
      for (const f of R.TRAINS) {                             // and the tops of the haystacks blow off
        if (f.s < fs - 20 || f.s > fs + 80 || Math.random() > 0.8) continue;
        const i = Math.random() * f.n | 0, s = f.s + i * f.L + (Math.random() - 0.5) * 0.8, x = R.cx(s) + f.u + (Math.random() * 2 - 1) * f.w * 0.7, y = W.height(x, -s);
        if (y - R.surfY(s) < 0.3) continue;
        this.burst(x, y + 0.05, -s, 1, 1.6 + f.A, 0.07);
        if (Math.random() < 0.4) this.puff(x, y + 0.1, -s, 1, 0.8, 0.9, 0.25, 0.8);
      }
      for (const k of this.sim.rocks) {                       // every rock trails foam down its eddy line
        if (k.s < fs - 12 || k.s > fs + 70 || Math.random() > 0.12) continue;
        const sd = Math.random() < 0.5 ? -1 : 1;
        this.fleck(k.x + sd * k.r * 0.95, k.z - k.r * 0.4, 0.2 + Math.random() * 0.3, 1.6);
      }
    }
  }

  // ── the course: terrain, rocks, trees, arches, mines, crates, tubers ─────
  setSim(sim) {
    this.sim = sim;
    this.course.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.course.clear();
    const add = o => (this.course.add(o), o);

    // terrain, from the collider's own grid
    const G = sim.grid, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(G.pos, 3));
    geo.setIndex(new THREE.BufferAttribute(G.idx, 1));
    const col = new Float32Array(G.dist.length * 3);
    const bed = new THREE.Color('#c9b07a'), sand = new THREE.Color('#f6e2a6'), grass = new THREE.Color('#9be27c'), hill = new THREE.Color('#62c98b');
    for (let i = 0; i < G.dist.length; i++) {
      const d = G.dist[i], n = (Math.sin(G.pos[i * 3] * 1.7) * Math.cos(G.pos[i * 3 + 2] * 1.3)) * 0.05;
      if (d < -1) tmpC.copy(bed); else if (d < 0.8) tmpC.copy(bed).lerp(sand, (d + 1) / 1.8);
      else if (d < 2.5) tmpC.copy(sand).lerp(grass, (d - 0.8) / 1.7);
      else tmpC.copy(grass).lerp(hill, Math.min(1, (d - 2.5) / 22));
      col[i * 3] = tmpC.r + n; col[i * 3 + 1] = tmpC.g + n; col[i * 3 + 2] = tmpC.b + n;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const land = add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })));
    land.receiveShadow = true;

    // rocks
    const rocks = add(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: '#a9b0c4', flatShading: true, roughness: 0.8 }), Math.max(1, sim.rocks.length)));
    sim.rocks.forEach((k, i) => {
      tmpQ.setFromEuler(new THREE.Euler(k.spin, k.spin * 2, k.spin * 3));
      rocks.setMatrixAt(i, tmpM.compose(tmp.set(k.x, k.y, k.z), tmpQ, new THREE.Vector3(k.r * 1.04, k.r, k.r * 1.04)));
      rocks.setColorAt(i, tmpC.setHSL(0.63, 0.14, 0.62 + (k.spin % 1) * 0.16));
    });
    rocks.castShadow = rocks.receiveShadow = true;

    // lollipop trees along both banks
    const rnd = R.mulberry(sim.seed + 5);
    const treeGeo = merge([
      [new THREE.CylinderGeometry(0.16, 0.22, 1.6, 6), '#b7845a', at(0, 0.8, 0)],
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(0, 2.3, 0, 1.25, 1.15, 1.25)],
    ]);
    const spots = [];
    for (let s = -20; s < R.LENGTH + R.RUNOUT; s += 2.2) {
      for (const side of [-1, 1]) {
        if (rnd() > 0.55) continue;
        const d = 6 + rnd() * rnd() * 30, x = R.cx(s) + side * (R.halfW(s) + d);
        spots.push([x, R.ground(x, -s), -s, 0.7 + rnd() * 0.9, rnd()]);
      }
    }
    const trees = add(new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), spots.length));
    const leaf = ['#55cf7c', '#7be07a', '#3fbf8c', '#ff9ec4', '#ffd66e', '#62d6a5'];
    spots.forEach(([x, y, z, sc, h], i) => {
      trees.setMatrixAt(i, tmpM.compose(tmp.set(x, y - 0.1, z), tmpQ.identity(), new THREE.Vector3(sc, sc * (0.9 + h * 0.4), sc)));
      trees.setColorAt(i, tmpC.set(leaf[(h * 97 | 0) % leaf.length]));
    });
    trees.castShadow = true;

    // pines, bushes, reeds at the water's edge, flowers, bank stones
    const inst = (geo, list, mat, shadow = true) => {
      const m = add(new THREE.InstancedMesh(geo, mat || new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), Math.max(1, list.length)));
      list.forEach(([x, y, z, sx, sy, yaw, colr], i) => {
        m.setMatrixAt(i, tmpM.compose(tmp.set(x, y, z), tmpQ.setFromAxisAngle(UP, yaw || 0), new THREE.Vector3(sx, sy, sx)));
        if (colr) m.setColorAt(i, tmpC.set(colr));
      });
      m.castShadow = shadow; m.receiveShadow = !shadow;
      return m;
    };
    const pineGeo = merge([
      [new THREE.CylinderGeometry(0.14, 0.2, 1.0, 6), '#9a6b47', at(0, 0.5, 0)],
      [new THREE.ConeGeometry(1.0, 1.5, 7), '#ffffff', at(0, 1.6, 0)],
      [new THREE.ConeGeometry(0.78, 1.3, 7), '#ffffff', at(0, 2.4, 0)],
      [new THREE.ConeGeometry(0.52, 1.1, 7), '#ffffff', at(0, 3.15, 0)],
    ]);
    const bushGeo = merge([
      [new THREE.IcosahedronGeometry(0.6, 1), '#ffffff', at(0, 0.35, 0, 1, 0.8, 1)],
      [new THREE.IcosahedronGeometry(0.42, 1), '#ffffff', at(0.5, 0.28, 0.15)],
      [new THREE.IcosahedronGeometry(0.38, 1), '#ffffff', at(-0.45, 0.25, -0.1)],
    ]);
    const reedGeo = merge([
      [new THREE.CylinderGeometry(0.025, 0.035, 1.5, 5), '#7fbf5a', at(0, 0.75, 0)],
      [new THREE.CapsuleGeometry(0.07, 0.26, 3, 6), '#8a5a3a', at(0, 1.5, 0)],
      [new THREE.CylinderGeometry(0.02, 0.03, 1.1, 5), '#8fd06a', at(0.16, 0.55, 0.06, 1, 1, 1, 0, -0.18)],
      [new THREE.CapsuleGeometry(0.06, 0.2, 3, 6), '#8a5a3a', at(0.26, 1.1, 0.06, 1, 1, 1, 0, -0.18)],
      [new THREE.CylinderGeometry(0.02, 0.03, 0.9, 5), '#6fb352', at(-0.14, 0.45, -0.08, 1, 1, 1, 0, 0.22)],
    ]);
    const flowerGeo = merge([
      [new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), '#5fb85a', at(0, 0.15, 0)],
      [new THREE.IcosahedronGeometry(0.11, 0), '#ffffff', at(0, 0.34, 0)],
    ]);
    const pines = [], bushes = [], reeds = [], flowers = [], stones = [];
    const pineC = ['#2fa878', '#3dbb86', '#249a7a', '#4cc98f'], bushC = ['#6fd67a', '#8fe37c', '#58c98a', '#ff9ec4'], flC = ['#ff7ab0', '#ffd23f', '#ffffff', '#b28dff', '#ff9a4d', '#7ad7ff'];
    for (let s = -24; s < R.LENGTH + R.RUNOUT; s += 1.1) {
      for (const side of [-1, 1]) {
        const hw = R.halfW(s), c0 = R.cx(s), put = d => { const x = c0 + side * (hw + d); return [x, R.ground(x, -s), -s]; };
        if (rnd() < 0.2) { const [x, y, z] = put(6 + rnd() * 34); const sc = 0.8 + rnd() * 1.1; pines.push([x, y - 0.1, z, sc, sc * (0.9 + rnd() * 0.5), rnd() * 6, pineC[rnd() * 4 | 0]]); }
        if (rnd() < 0.22) { const [x, y, z] = put(2.2 + rnd() * 12); const sc = 0.6 + rnd() * 0.9; bushes.push([x, y - 0.05, z, sc, sc, rnd() * 6, bushC[rnd() * 4 | 0]]); }
        if (rnd() < 0.5 && !R.DROPS.some(([d]) => Math.abs(s - d) < 5)) { const [x, y, z] = put(-0.5 + rnd() * 1.0); const sc = 0.7 + rnd() * 0.7; reeds.push([x, Math.max(y, R.surfY(s) - 0.5) - 0.05, z, sc, sc, rnd() * 6]); }
        for (let n = 0; n < 2; n++) if (rnd() < 0.55) { const [x, y, z] = put(1.6 + rnd() * rnd() * 16); const sc = 0.8 + rnd() * 0.9; flowers.push([x, y - 0.02, z, sc, sc, 0, flC[rnd() * 6 | 0]]); }
        if (rnd() < 0.12) { const [x, y, z] = put(0.2 + rnd() * 3); const sc = 0.25 + rnd() * 0.5; stones.push([x, y, z, sc, sc * 0.7, rnd() * 6, '#b9bfd0']); }
      }
    }
    inst(pineGeo, pines); inst(bushGeo, bushes); inst(reedGeo, reeds, null, false); inst(flowerGeo, flowers, null, false);
    inst(new THREE.IcosahedronGeometry(1, 1), stones, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.85 }));

    // far hills with snow on them, and a few fat clouds
    const peakGeo = merge([
      [new THREE.ConeGeometry(1, 1, 7), '#ffffff', at(0, 0.5, 0)],
      [new THREE.ConeGeometry(0.34, 0.34, 7), '#f6fbff', at(0, 0.835, 0)],
    ]);
    const peaks = [], peakC = ['#8fb3e8', '#9fa8e6', '#7fc0dc', '#a9b8ef'];
    for (let s = -80; s < R.LENGTH + 220; s += 26) for (const side of [-1, 1]) {
      const d = 75 + rnd() * 70, h = 26 + rnd() * 40, x = R.cx(clamp(s, 0, R.LENGTH)) + side * d;
      peaks.push([x, R.surfY(clamp(s, 0, R.LENGTH + 50)) - 6, -s, h * (0.7 + rnd() * 0.5), h, rnd() * 6, peakC[rnd() * 4 | 0]]);
    }
    inst(peakGeo, peaks, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), false).receiveShadow = false;
    const cloudGeo = merge([
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(0, 0, 0, 2.2, 1.1, 1.4)],
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(1.9, -0.15, 0.2, 1.4, 0.85, 1.1)],
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(-1.8, -0.2, -0.1, 1.5, 0.8, 1.1)],
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(0.5, 0.55, 0, 1.3, 0.9, 1.0)],
    ]);
    this.clouds = [];
    const cMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#cfe6f5', emissiveIntensity: 0.55, fog: false });
    for (let s = -60; s < R.LENGTH + 260; s += 34) {
      const m = add(new THREE.Mesh(cloudGeo, cMat)), sc = 2.5 + rnd() * 3.5;
      m.position.set(R.cx(clamp(s, 0, R.LENGTH)) + (rnd() * 2 - 1) * 90, R.surfY(clamp(s, 0, R.LENGTH)) + 38 + rnd() * 26, -s);
      m.scale.setScalar(sc); m.userData.v = 0.4 + rnd() * 0.8;
      this.clouds.push(m);
    }

    // bunting across the river, and a warning sign before every drop
    const flagC = ['#ff5fa2', '#ffd23f', '#35b6ff', '#5fe08a', '#b28dff', '#ff9a4d'];
    const wood = new THREE.MeshStandardMaterial({ color: '#b7845a', roughness: 0.8 });
    for (let s = 60; s < R.LENGTH - 20; s += 75) {
      if (R.DROPS.some(([d]) => Math.abs(s - d) < 10)) continue;
      const hw = R.halfW(s) + 1.8, y0 = R.surfY(s), parts = [];
      for (const side of [-1, 1]) { const post = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 6, 6), wood)); post.position.set(R.cx(s) + side * hw, y0 + 2.6, -s); post.castShadow = true; }
      const nF = Math.floor(hw * 2 / 0.75);
      for (let i = 0; i < nF; i++) {
        const f = (i + 0.5) / nF, x = (f * 2 - 1) * hw, sag = 1.3 * (1 - (f * 2 - 1) ** 2);
        const g = new THREE.ConeGeometry(0.28, 0.6, 3); g.rotateX(Math.PI); g.scale(1, 1, 0.12);
        parts.push([g, flagC[i % 6], at(x, 5.3 - sag, 0)]);
      }
      const b = add(new THREE.Mesh(merge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })));
      b.position.set(R.cx(s), y0, -s);
    }
    const signGeo = merge([
      [new THREE.CylinderGeometry(0.07, 0.09, 2.4, 6), '#b7845a', at(0, 1.2, 0)],
      [new THREE.BoxGeometry(1.1, 1.1, 0.1), '#ffd23f', at(0, 2.5, 0, 1, 1, 1, 0, Math.PI / 4)],
      [new THREE.BoxGeometry(0.16, 0.5, 0.14), '#2a2030', at(0, 2.62, 0)],
      [new THREE.BoxGeometry(0.16, 0.16, 0.14), '#2a2030', at(0, 2.2, 0)],
    ]);
    const signs = [];
    for (const [d] of R.DROPS) for (const side of [-1, 1]) { const s = d - 12, x = R.cx(s) + side * (R.halfW(s) + 1.2); signs.push([x, R.ground(x, -s) - 0.1, -s, 1.2, 1.2, 0]); }
    inst(signGeo, signs, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));

    // waterfalls: a sheet of falling water laid over each drop, streaks running down it
    this.fallTime = { value: 0 };
    const fallMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this.fallTime }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float fall = vUv.y;                                   // 0 at the lip, 1 at the foot
  float a = vn(vec2(vUv.x * 46., fall * 3.2 - uTime * 3.4)), b = vn(vec2(vUv.x * 19. + 4., fall * 1.7 - uTime * 2.3));
  float st = smoothstep(.35, .8, a * .6 + b * .5);
  float lip = smoothstep(.16, .06, fall) * smoothstep(0., .05, fall), foot = smoothstep(.62, 1., fall);
  vec3 col = mix(vec3(.42, .82, .95), vec3(1.), clamp(st + lip * .8 + foot, 0., 1.));
  float al = smoothstep(0., .07, fall) * smoothstep(1., .9, fall) * smoothstep(0., .04, vUv.x) * smoothstep(1., .96, vUv.x);
  gl_FragColor = vec4(col, al * (.55 + .45 * clamp(st + foot + lip, 0., 1.)));
}`,
    });
    for (const [d, h] of R.DROPS) {
      const rows = 26, cols = 9, pos = [], uv = [], ix = [];
      for (let r = 0; r <= rows; r++) {
        const f = r / rows, sx = d - 2.4 + f * (5.4 + h * 0.5), hw = R.halfW(sx) + 0.9;
        for (let c = 0; c <= cols; c++) { const u = c / cols; pos.push(R.cx(sx) + (u * 2 - 1) * hw, R.surfY(sx) + 0.1 + 0.12 * Math.sin(f * 3.14), -sx); uv.push(u, f); }
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + 1, e = a + cols + 1; ix.push(a, b, e, b, e + 1, e); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const m = add(new THREE.Mesh(g, fallMat)); m.renderOrder = 2;
    }

    // the two inflatable arches
    const arch = (s, color, label) => {
      const hw = R.halfW(s) + 2.6, grp = add(new THREE.Group());
      grp.position.set(R.cx(s), R.surfY(s) - 0.4, -s);
      for (let i = 0; i < 12; i++) {
        const seg = new THREE.Mesh(new THREE.TorusGeometry(hw, 0.75, 10, 6, Math.PI / 12 + 0.01),
          new THREE.MeshStandardMaterial({ color: i % 2 ? '#ffffff' : color, roughness: 0.35 }));
        seg.rotation.z = i * Math.PI / 12; seg.castShadow = true;
        grp.add(seg);
      }
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
      const g = cv.getContext('2d');
      g.fillStyle = color; g.fillRect(0, 0, 512, 96);
      g.fillStyle = '#fff'; g.font = '900 72px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, 256, 52);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide }));
      ban.position.y = hw + 1.6; grp.add(ban);
    };
    arch(R.START_S + 9, '#35b6ff', 'TOOBERZ');
    arch(R.LENGTH, '#ff5fa2', 'FINISH');

    // duck mines (wild ones are in the table; dropped ones turn up later)
    const duckGeo = (c, extra = []) => merge([
      [new THREE.SphereGeometry(0.32, 12, 9), c, at(0, 0, 0, 1, 0.82, 1.15)],
      [new THREE.SphereGeometry(0.2, 10, 8), c, at(0, 0.3, 0.2)],
      [new THREE.ConeGeometry(0.09, 0.2, 6), '#ff8a2a', at(0, 0.27, 0.43, 1, 1, 1, Math.PI / 2)],
      [new THREE.SphereGeometry(0.035, 6, 5), '#20202a', at(0.09, 0.36, 0.36)],
      [new THREE.SphereGeometry(0.035, 6, 5), '#20202a', at(-0.09, 0.36, 0.36)],
      ...extra,
    ]);
    this.vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 });
    this.geo = {
      mine: duckGeo('#ffdf3a', [
        [new THREE.ConeGeometry(0.07, 0.2, 5), '#ff3b4e', at(0, 0.3, -0.12)],
        [new THREE.ConeGeometry(0.07, 0.2, 5), '#ff3b4e', at(0.2, 0.2, -0.05, 1, 1, 1, 0, -0.8)],
        [new THREE.ConeGeometry(0.07, 0.2, 5), '#ff3b4e', at(-0.2, 0.2, -0.05, 1, 1, 1, 0, 0.8)],
        [new THREE.CylinderGeometry(0.02, 0.02, 0.16, 5), '#2a2030', at(0, 0.56, 0.2)],
      ]),
      homing: duckGeo('#ff4d5e', [
        [new THREE.BoxGeometry(0.5, 0.05, 0.12), '#2a2030', at(0, 0.44, 0.2)],
        [new THREE.ConeGeometry(0.12, 0.3, 6), '#ffd23f', at(0, 0.02, -0.42, 1, 1, 1, -Math.PI / 2)],
      ]),
      balloon: merge([
        [new THREE.SphereGeometry(0.24, 14, 10), '#35d0ff', at(0, 0, 0, 1, 1.15, 1)],
        [new THREE.ConeGeometry(0.06, 0.1, 6), '#1aa6d6', at(0, 0.3, 0)],
      ]),
    };
    this.lampOn = new THREE.MeshBasicMaterial({ color: '#ff2d45' }); this.lampOff = new THREE.MeshBasicMaterial({ color: '#5a1a22' });
    this.lampGeo = new THREE.SphereGeometry(0.06, 8, 6);
    this.mineViews = new Map();

    // crates: the first thing anybody wants
    const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 128;
    const cg = cv2.getContext('2d');
    cg.fillStyle = '#e2a85e'; cg.fillRect(0, 0, 128, 128);
    cg.fillStyle = '#c88a42'; for (let i = 0; i < 4; i++) cg.fillRect(0, i * 32 + 29, 128, 3);
    cg.strokeStyle = '#a36a2e'; cg.lineWidth = 12; cg.strokeRect(6, 6, 116, 116);
    cg.fillStyle = '#ffffff'; cg.strokeStyle = '#ff5fa2'; cg.lineWidth = 8;
    cg.font = '900 92px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle';
    cg.strokeText('?', 64, 70); cg.fillText('?', 64, 70);
    const ctx2 = new THREE.CanvasTexture(cv2); ctx2.colorSpace = THREE.SRGBColorSpace;
    this.crates = add(new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ map: ctx2, roughness: 0.6 }), Math.max(1, sim.crates.length)));
    this.crates.castShadow = true; this.crates.frustumCulled = false;
    this.crateK = sim.crates.map(() => 1);

    // things in flight
    const bubMat = new THREE.MeshPhysicalMaterial({ color: '#dff6ff', roughness: 0.05, transparent: true, opacity: 0.32, metalness: 0, envMapIntensity: 2.5, depthWrite: false });
    this.bubMat = bubMat;
    const pool = (n, mk) => Array.from({ length: n }, () => { const m = add(mk()); m.visible = false; return m; });
    this.shotPool = {
      balloon: pool(5, () => { const m = new THREE.Mesh(this.geo.balloon, this.vcMat); m.castShadow = true; return m; }),
      bubble: pool(5, () => new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), bubMat)),
      homing: pool(5, () => { const m = new THREE.Mesh(this.geo.homing, this.vcMat); m.castShadow = true; return m; }),
    };

    // barrels and logs
    const barrel = merge([
      [new THREE.CylinderGeometry(0.42, 0.42, 0.9, 14), '#ff6b5a', null],
      [new THREE.CylinderGeometry(0.44, 0.44, 0.14, 14), '#ffffff', at(0, 0.24, 0)],
      [new THREE.CylinderGeometry(0.44, 0.44, 0.14, 14), '#ffffff', at(0, -0.24, 0)],
    ]);
    const log = merge([
      [new THREE.CapsuleGeometry(0.28, 2.6, 4, 9), '#a8704a', null],
      [new THREE.CylinderGeometry(0.285, 0.285, 0.1, 9), '#e6c79a', at(0, 1.25, 0)],
      [new THREE.CylinderGeometry(0.285, 0.285, 0.1, 9), '#e6c79a', at(0, -1.25, 0)],
    ]);
    const fMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
    const ball = new THREE.SphereGeometry(0.4, 18, 12);
    {
      const bp = ball.attributes.position, bc = new Float32Array(bp.count * 3), pal = ['#ff5d8f', '#ffffff', '#ffd23f', '#ffffff', '#3fa7ff', '#ffffff'];
      for (let i = 0; i < bp.count; i++) {
        const a = (Math.atan2(bp.getZ(i), bp.getX(i)) / 6.2832 + 0.5) * 6, c = tmpC.set(Math.abs(bp.getY(i)) > 0.37 ? '#ffffff' : pal[Math.min(5, a | 0)]);
        bc[i * 3] = c.r; bc[i * 3 + 1] = c.g; bc[i * 3 + 2] = c.b;
      }
      ball.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    }
    // buoy lines: a post, six buoys, and the rope between them
    const postG = merge([
      [new THREE.CylinderGeometry(0.16, 0.18, 1.8, 8), '#8a5a3a', null],
      [new THREE.BoxGeometry(0.5, 0.3, 0.04), '#ff5d8f', at(0.3, 0.7, 0)],
    ]);
    const buoyG = new THREE.SphereGeometry(0.3, 12, 9);
    const buoyM = [new THREE.MeshStandardMaterial({ color: '#ff5340', roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.45 })];
    this.lines = sim.lines.map(l => {
      const post = add(new THREE.Mesh(postG, fMat)); post.castShadow = true;
      const buoys = Array.from({ length: 6 }, (_, i) => { const m = add(new THREE.Mesh(buoyG, buoyM[i % 2])); m.castShadow = true; return m; });
      const rope = add(new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(21), 3)), new THREE.LineBasicMaterial({ color: '#f4ead0' })));
      rope.frustumCulled = false;
      return { post, buoys, rope };
    });
    this.floats = sim.floats.map(f => {
      const m = add(new THREE.Mesh(f.kind === 'log' ? log : f.kind === 'ball' ? ball : barrel, fMat));
      m.castShadow = true;
      return m;
    });

    // pebbles
    const pg = new THREE.IcosahedronGeometry(0.13, 1), pm = new THREE.MeshStandardMaterial({ color: '#4a4f66', flatShading: true });
    this.pebbles = Array.from({ length: 48 }, () => { const m = add(new THREE.Mesh(pg, pm)); m.castShadow = true; m.visible = false; return m; });

    // tubes and the beans in them
    this.tubes = sim.tubes.map((tb, i) => this._tube(add, COLORS[sim.tubers[i].color % COLORS.length]));
    this.riders = sim.tubers.map(t => this._rider(add, COLORS[t.color % COLORS.length]));
    this.winT = 0;
    this.spread = undefined;
    this.focus.set(R.cx(R.START_S), R.surfY(R.START_S), -R.START_S);
    this.camera.position.set(this.focus.x, this.focus.y + 15, this.focus.z + 14);
  }

  _tube(add, color) {
    const g = add(new THREE.Group());
    const ring = new THREE.Mesh(new THREE.TorusGeometry(TUBE_R, TUBE_TUBE, 14, 30), new THREE.MeshStandardMaterial({ color, roughness: 0.28 }));
    ring.rotation.x = Math.PI / 2; ring.castShadow = true; ring.receiveShadow = true;
    g.add(ring);
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
    for (let k = 0; k < 4; k++) {
      const p = new THREE.Mesh(new THREE.TorusGeometry(TUBE_R, TUBE_TUBE + 0.012, 10, 5, 0.42), white);
      p.rotation.x = Math.PI / 2; p.rotation.z = k * Math.PI / 2 + 0.3;
      g.add(p);
    }
    // the ripple the tube sits in — lives in the world, not on the tube
    const rip = add(new THREE.Mesh(new THREE.RingGeometry(0.95, 1.25, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })));
    rip.rotation.x = -Math.PI / 2;
    return { g, rip };
  }

  _rider(add, color) {
    const g = add(new THREE.Group());
    // the bean is a paler tint of its tube, under a white swim cap — so it
    // reads from behind, which is where a camera looking downstream sits
    const skin = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.3), roughness: 0.55, emissive: color, emissiveIntensity: 0.18 });
    const bean = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.64, 8, 18), skin);
    bean.castShadow = true;
    g.add(bean);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.392, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
    cap.position.y = 0.32; bean.add(cap);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.035, 6, 24), new THREE.MeshStandardMaterial({ color, roughness: 0.3 }));
    stripe.rotation.x = Math.PI / 2; stripe.position.y = 0.36; bean.add(stripe);
    const face = merge([
      [new THREE.SphereGeometry(0.1, 12, 10), '#ffffff', at(0.14, 0.2, 0.33, 1.1, 1.35, 0.6)],
      [new THREE.SphereGeometry(0.1, 12, 10), '#ffffff', at(-0.14, 0.2, 0.33, 1.1, 1.35, 0.6)],
      [new THREE.SphereGeometry(0.048, 8, 8), '#1b1b26', at(0.14, 0.21, 0.39, 1.1, 1.3, 0.5)],
      [new THREE.SphereGeometry(0.048, 8, 8), '#1b1b26', at(-0.14, 0.21, 0.39, 1.1, 1.3, 0.5)],
    ]);
    bean.add(new THREE.Mesh(face, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 })));
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#3a1420' }));
    mouth.position.set(0, 0.0, 0.37); mouth.scale.set(1.2, 0.5, 0.4);
    bean.add(mouth);
    // the slingshot, held out front
    const wood = new THREE.MeshStandardMaterial({ color: '#b7783f', roughness: 0.7 });
    const sling = new THREE.Group();
    const stick = (x, y, rz, len) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, len, 6), wood); m.position.set(x, y, 0); m.rotation.z = rz; sling.add(m); };
    stick(0, -0.12, 0, 0.26); stick(0.08, 0.1, -0.5, 0.26); stick(-0.08, 0.1, 0.5, 0.26);
    sling.position.set(0, 0.12, 0.62);
    g.add(sling);
    // whatever the crate gave you, in the weapon hand (origin at the hand, pointing along the arm)
    const held = {};
    const models = {
      paddle: [[new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), '#b7783f', at(0, -0.45, 0)], [new THREE.BoxGeometry(0.36, 0.52, 0.05), '#ff5a4d', at(0, -1.1, 0)], [new THREE.BoxGeometry(0.36, 0.1, 0.055), '#ffffff', at(0, -1.0, 0)]],
      noodle: [[new THREE.CapsuleGeometry(0.075, 2.3, 4, 8), '#ff7ad1', at(0, -1.2, 0)], [new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), '#ffffff', at(0, -0.4, 0)], [new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), '#ffffff', at(0, -2.0, 0)]],
      squirt: [[new THREE.BoxGeometry(0.13, 0.36, 0.13), '#5fe08a', at(0, -0.14, 0)], [new THREE.SphereGeometry(0.13, 10, 8), '#ff9a4d', at(0, -0.04, 0.15)], [new THREE.CylinderGeometry(0.035, 0.05, 0.22, 8), '#ff9a4d', at(0, -0.42, 0)]],
      horn: [[new THREE.CylinderGeometry(0.085, 0.085, 0.28, 10), '#ffffff', at(0, -0.02, 0)], [new THREE.ConeGeometry(0.24, 0.34, 12, 1, true), '#ff3b4e', at(0, -0.34, 0)]],
      bubble: [[new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), '#b28dff', at(0, -0.25, 0)], [new THREE.TorusGeometry(0.15, 0.03, 6, 16), '#ff7ad1', at(0, -0.64, 0)]],
    };
    const armHeld = new THREE.Group(); armHeld.position.y = -0.3;
    for (const k of WEAPON_IDS) {
      if (k === 'sling') { held[k] = sling; continue; }
      let m;
      if (models[k]) m = new THREE.Mesh(merge(models[k]), this.vcMat);
      else { m = new THREE.Mesh(this.geo[k], this.vcMat); m.position.y = -0.22; m.rotation.x = Math.PI / 2; m.scale.setScalar(k === 'balloon' ? 0.9 : 0.62); }
      m.castShadow = true; m.visible = false;
      if (k === 'horn') m.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, side: THREE.DoubleSide });
      held[k] = m; armHeld.add(m);
    }
    // the squirt gun's stream, a swing's swoosh, the bubble you are stuck in, the stars you see
    const stream = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.75, depthWrite: false })));
    stream.geometry.rotateX(Math.PI / 2); stream.geometry.translate(0, 0, 0.5); stream.visible = false;
    const swoosh = add(new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 24, 1, 0, 2.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
    swoosh.geometry.rotateX(-Math.PI / 2); swoosh.visible = false;
    const bubble = add(new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 16), this.bubMat)); bubble.visible = false;
    const stars = add(new THREE.Group()); stars.visible = false;
    const starMat = new THREE.MeshBasicMaterial({ color: '#ffe14d' });
    for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat); st.position.set(Math.cos(k * 2.09) * 0.5, 0, Math.sin(k * 2.09) * 0.5); stars.add(st); }
    const band = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: '#2a2030' }));
    band.frustumCulled = false;
    g.add(band);
    const pouch = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), new THREE.MeshStandardMaterial({ color: '#4a4f66' }));
    g.add(pouch);
    const arms = [0, 1].map(() => {
      const a = add(new THREE.Group());
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 4, 10), skin); m.castShadow = true;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skin); h.position.y = -0.3;
      a.add(m, h);
      return a;
    });
    arms[1].add(armHeld);
    // aim arrow on the water, in the player's colour
    const sh = new THREE.Shape();
    sh.moveTo(-0.14, 0); sh.lineTo(0.14, 0); sh.lineTo(0.14, 1); sh.lineTo(0.34, 1); sh.lineTo(0, 1.5); sh.lineTo(-0.34, 1); sh.lineTo(-0.14, 1); sh.closePath();
    const arrow = add(new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })));
    arrow.geometry.rotateX(Math.PI / 2);          // lie flat, pointing +z
    return { g, bean, mouth, band, pouch, arms, arrow, held, stream, swoosh, bubble, stars, squash: 0, swooshT: 0, wakeT: 0 };
  }

  // ── events from the sim → particles and shake ────────────────────────────
  event(e) {
    const W = this.sim.water, col = id => COLORS[(this.sim.tubers[id]?.color ?? 0) % COLORS.length];
    const jolt = (id, k) => { const tu = this.sim.tubers[id]; if (!tu) return; this.riders[id].squash = Math.max(this.riders[id].squash, k); if (tu.tube) this.tubes[tu.tube.id].sq = k; };
    switch (e.t) {
      case 'dunk': case 'bump': case 'mount': case 'hop': case 'bubbled': jolt(e.id, e.t === 'hop' ? 0.5 : 1); break;
      case 'boom': case 'honk': this.kick = Math.max(this.kick, e.t === 'boom' ? 1 : 0.5);
        for (const tu of this.sim.tubers) { const p = tu.rider.translation(); if (Math.hypot(p.x - e.x, p.z - e.z) < e.r * 1.3) jolt(tu.id, 0.8); }
        break;
    }
    switch (e.t) {
      case 'splash': this.burst(e.x, e.y, e.z, e.big ? 34 : 16, e.big ? 6 : 4, 0.2); this.puff(e.x, e.y, e.z, e.big ? 6 : 3, 1.2, 1.5, 0.4); this.ring(e.x, W.height(e.x, e.z) + 0.06, e.z, e.big ? 3 : 2); if (e.big) this.shake = Math.max(this.shake, 0.35); break;
      case 'plop': this.burst(e.x, e.y, e.z, 5, 2.2, 0.1); this.ring(e.x, W.height(e.x, e.z) + 0.06, e.z, 0.8, 0.4); break;
      case 'skip': this.burst(e.x, e.y, e.z, 4, 1.6, 0.08); this.ring(e.x, W.height(e.x, e.z) + 0.06, e.z, 0.6, 0.35); break;
      case 'dunk': this.kick = Math.max(this.kick, 0.6); this.burst(e.x, e.y, e.z, 30, 5.5, 0.2); this.puff(e.x, e.y, e.z, 5, 1.2, 1.6, 0.45); this.ring(e.x, W.height(e.x, e.z) + 0.06, e.z, 2.6); this.shake = Math.max(this.shake, 0.5); break;
      case 'bonk': this.burst(e.x, e.y + 0.4, e.z, 8, 3, 0.1, '#fff27a'); if (this.riders[e.id]) this.riders[e.id].squash = 1; break;
      case 'mount': this.burst(e.x, e.y, e.z, 12, 3, 0.14); break;
      case 'hop': this.burst(e.x, e.y - 0.4, e.z, 10, 3, 0.12); break;
      case 'finish': this.burst(e.x, e.y + 1, e.z, 50, 7, 0.16, col(e.id)); this.burst(e.x, e.y + 1, e.z, 30, 5, 0.14, '#ffffff'); break;
      case 'pickup': this.burst(e.x, e.y, e.z, 14, 3.5, 0.12, '#e2a85e'); this.burst(e.x, e.y + 0.6, e.z, 12, 3, 0.1, '#ffe14d'); if (this.riders[e.id]) this.riders[e.id].squash = 0.7; break;
      case 'boom': {
        const y = W.height(e.x, e.z), tint = e.why === 'balloon' ? '#7fdcff' : '#ffffff';
        this.burst(e.x, y, e.z, 60, 8, 0.24, tint, 1.5); this.burst(e.x, y, e.z, 26, 4, 0.16, e.why === 'balloon' ? '#35d0ff' : '#ffe14d');
        this.puff(e.x, y, e.z, 12, 2.2, 3, 0.6, 1.5);
        this.ring(e.x, y + 0.07, e.z, e.r * 1.25, 0.7); this.ring(e.x, y + 0.07, e.z, e.r * 0.7, 0.45, tint);
        for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28; this.fleck(e.x + Math.cos(a) * 0.6, e.z + Math.sin(a) * 0.6, 0.3 + Math.random() * 0.5, 1.6, Math.cos(a) * 4, Math.sin(a) * 4); }
        this.shake = Math.max(this.shake, 0.85);
        break;
      }
      case 'honk': { const y = W.height(e.x, e.z); this.ring(e.x, y + 0.5, e.z, e.r, 0.5, '#ffe14d'); this.ring(e.x, y + 0.08, e.z, e.r * 0.8, 0.7); this.shake = Math.max(this.shake, 0.4); break; }
      case 'whack': if (this.riders[e.id]) { this.riders[e.id].swooshT = 0.22; this.riders[e.id].swooshR = e.kind === 'paddle' ? 2.2 : 3.4; } break;
      case 'bump': this.burst(e.x, e.y + 0.2, e.z, e.hard ? 22 : 10, e.hard ? 5 : 3, 0.14); if (e.hard) this.burst(e.x, e.y + 0.6, e.z, 8, 3, 0.1, '#fff27a'); this.shake = Math.max(this.shake, e.hard ? 0.5 : 0.2); break;
      case 'bubbled': this.burst(e.x, e.y, e.z, 16, 3, 0.1, '#dff6ff'); break;
      case 'unbubble': this.burst(e.x, e.y, e.z, 22, 4.5, 0.09, '#dff6ff'); break;
      case 'drop': this.burst(e.x, e.y - 0.4, e.z, 6, 2, 0.1); break;
      case 'rescue': this.puff(e.x, e.y, e.z, 6, 1.5, 0.6, 0.5); break;
    }
  }

  toScreen(x, y, z, out) {
    tmp.set(x, y, z).project(this.camera);
    out.x = (tmp.x * 0.5 + 0.5) * this.renderer.domElement.clientWidth;
    out.y = (-tmp.y * 0.5 + 0.5) * this.renderer.domElement.clientHeight;
    out.on = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
    return out;
  }

  // ── every frame ──────────────────────────────────────────────────────────
  update(dt) {
    const sim = this.sim;
    if (!sim) return;
    const t = sim.clock;

    sim.tubes.forEach((tb, i) => {
      const v = this.tubes[i], p = tb.body.translation(), q = tb.body.rotation();
      v.g.position.set(p.x, p.y, p.z); v.g.quaternion.set(q.x, q.y, q.z, q.w);
      v.sq = Math.max(0, (v.sq || 0) - dt * 3.2);
      const tq = 0.22 * v.sq * Math.cos(v.sq * 11);
      v.g.scale.set(1 + tq, 1 - tq * 1.4, 1 + tq);
      const wy = sim.water.height(p.x, p.z);
      // a moving tube leaves foam behind it, carried off by the current
      const tv = tb.body.linvel();
      sim.water.flow(p.x, p.z, _fl);
      const rel = Math.hypot(tv.x - _fl.x, tv.z - _fl.z);
      if (tb.wet > 0 && (v.wakeT = (v.wakeT || 0) - dt * (0.5 + rel)) < 0) {
        v.wakeT = 0.22;
        const a = Math.random() * 6.28;
        this.fleck(p.x + Math.cos(a) * 0.8, p.z + Math.sin(a) * 0.8, 0.22 + Math.min(0.5, rel * 0.1) + Math.random() * 0.15, 1.1 + Math.random() * 0.6);
      }
      v.rip.visible = tb.wet > 0;
      v.rip.position.set(p.x, wy + 0.04, p.z);
      const pulse = 1 + 0.08 * Math.sin(t * 5 + i);
      v.rip.scale.set(pulse, pulse, 1);
    });

    let cx = 0, cy = 0, cz = 0, n = 0;
    const anyOut = sim.tubers.some(k => !k.finished), humansOut = sim.tubers.some(k => !k.finished && !k.bot);
    // the camera follows the people on the couch; bots may leave the frame
    const framed = tu => !anyOut || (!tu.finished && (!humansOut || !tu.bot));
    sim.tubers.forEach((tu, i) => {
      const v = this.riders[i], p = tu.rider.translation(), q = tu.rider.rotation();
      v.g.position.set(p.x, p.y, p.z); v.g.quaternion.set(q.x, q.y, q.z, q.w);
      v.squash = Math.max(0, v.squash - dt * 4);
      const sq = 1 - 0.3 * v.squash * Math.cos(v.squash * 9);
      v.bean.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      const open = !tu.seated || tu.bubbleT > 0 ? 2.6 : tu.charging || tu.dizzyT > 0 ? 1.6 : 1;
      v.mouth.scale.set(1.2, 0.5 * open, 0.4);
      tu.arms.forEach((a, k) => {
        const ap = a.translation(), aq = a.rotation();
        v.arms[k].position.set(ap.x, ap.y, ap.z); v.arms[k].quaternion.set(aq.x, aq.y, aq.z, aq.w);
      });
      // the band: fork tips to the pouch, pulled back by the charge
      const pull = 0.62 - 0.55 * tu.charge, bp = v.band.geometry.attributes.position.array;
      bp[0] = 0.14; bp[1] = 0.33; bp[2] = 0.62; bp[3] = 0; bp[4] = 0.3; bp[5] = pull; bp[6] = -0.14; bp[7] = 0.33; bp[8] = 0.62;
      v.band.geometry.attributes.position.needsUpdate = true;
      const kind = tu.item ? tu.item.kind : '';
      for (const k of WEAPON_IDS) v.held[k].visible = k === kind && !(tu.charging && k === 'balloon' && tu.charge > 0.98 && false);
      v.band.visible = kind === 'sling';
      v.pouch.position.set(0, 0.3, pull); v.pouch.visible = tu.charging && kind === 'sling';
      v.stream.visible = tu.squirting;
      if (tu.squirting) {
        v.stream.position.set(p.x + tu.aim.x * 0.9, p.y + 0.35, p.z + tu.aim.z * 0.9);
        v.stream.rotation.set(-0.06, Math.atan2(tu.aim.x, tu.aim.z), 0, 'YXZ');
        v.stream.scale.set(1 + 0.3 * Math.sin(t * 40), 1 + 0.3 * Math.cos(t * 33), 8.5);
        if (Math.random() < 0.6) { const d = 3 + Math.random() * 6; this.burst(p.x + tu.aim.x * d, p.y + 0.2, p.z + tu.aim.z * d, 1, 1.5, 0.07, '#bfefff'); }
      }
      v.swooshT -= dt;
      v.swoosh.visible = v.swooshT > 0;
      if (v.swoosh.visible) {
        const k = 1 - v.swooshT / 0.22;
        v.swoosh.position.set(p.x, p.y + 0.35, p.z);
        v.swoosh.rotation.y = Math.atan2(tu.aim.x, tu.aim.z) - Math.PI / 2 - 1.1 + (k - 0.5) * 1.6;
        v.swoosh.scale.setScalar(v.swooshR); v.swoosh.material.opacity = 0.75 * (1 - k);
      }
      v.bubble.visible = tu.bubbleT > 0;
      if (v.bubble.visible) {
        const c = tu.seated ? tu.tube.body.translation() : p;
        v.bubble.position.set(c.x, c.y + 0.45, c.z);
        v.bubble.scale.set(1 + 0.05 * Math.sin(t * 6), 1 + 0.05 * Math.sin(t * 7 + 1), 1 + 0.05 * Math.cos(t * 6));
      }
      v.stars.visible = tu.dizzyT > 0;
      if (v.stars.visible) { v.stars.position.set(p.x, p.y + 0.95, p.z); v.stars.rotation.y = t * 7; }
      // the aim arrow
      const base = tu.seated ? tu.tube.body.translation() : p;
      v.arrow.visible = !tu.finished && tu.bubbleT <= 0 && (tu.bot ? tu.charging : !!tu.item);
      v.arrow.position.set(base.x + tu.aim.x * 1.25, sim.water.height(base.x, base.z) + 0.12, base.z + tu.aim.z * 1.25);
      v.arrow.rotation.y = Math.atan2(tu.aim.x, tu.aim.z);
      const len = 0.8 + 1.6 * tu.charge;
      v.arrow.scale.set(1 + 0.5 * tu.charge, 1, len);
      v.arrow.material.opacity = tu.charging ? 0.95 : 0.4;
      if (framed(tu)) { cx += p.x; cy += p.y; cz += p.z; n++; }
    });

    // mines: wild ones and dropped ones, a red lamp blinking once they are live
    for (const d of sim.mines) {
      let m = this.mineViews.get(d);
      if (!d.alive) { if (m) m.visible = false; continue; }
      if (!m) {
        m = new THREE.Group();
        const duck = new THREE.Mesh(this.geo.mine, this.vcMat); duck.castShadow = true;
        const lamp = new THREE.Mesh(this.lampGeo, this.lampOff); lamp.position.set(0, 0.66, 0.2);
        m.add(duck, lamp); m.userData.lamp = lamp; m.rotation.y = d.id * 2.1;
        if (!d.wild && d.owner) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 14), new THREE.MeshStandardMaterial({ color: COLORS[d.owner.color % COLORS.length] })); band.rotation.x = Math.PI / 2; band.position.set(0, 0.2, 0.2); m.add(band); }
        this.course.add(m); this.mineViews.set(d, m);
      }
      m.visible = true;
      const p = sim.minePos(d, tmp);
      m.position.set(p.x, p.y, p.z);
      if (d.body) { const q = d.body.rotation(); m.quaternion.set(q.x, q.y, q.z, q.w); }
      else m.rotation.set(Math.sin(t * 2 + d.id) * 0.12, d.id * 2.1 + Math.sin(t * 0.6 + d.id) * 0.5, 0);
      const fast = d.fuse >= 0 ? 30 : 6;
      m.userData.lamp.material = d.armT <= 0 && Math.sin(t * fast + d.id) > 0 ? this.lampOn : this.lampOff;
      m.scale.setScalar(d.fuse >= 0 ? 1.25 : 1);
    }
    // crates bob and turn; a taken one pops back in when it returns
    sim.crates.forEach((c, i) => {
      const want = c.respawn > 0 ? 0 : 1;
      const k = this.crateK[i] += (want - this.crateK[i]) * Math.min(1, dt * (want ? 6 : 14));
      const near = Math.abs(c.s + this.focus.z) < 120;
      if (k < 0.02 || !near) tmpM.makeScale(0, 0, 0);
      else {
        tmpQ.setFromEuler(new THREE.Euler(Math.sin(t * 1.7 + i) * 0.12, t * 0.9 + i, Math.cos(t * 1.3 + i) * 0.12));
        tmpM.compose(tmp.set(c.x, sim.water.height(c.x, c.z) + 0.28 + 0.08 * Math.sin(t * 2.4 + i), c.z), tmpQ, new THREE.Vector3(k, k, k));
      }
      this.crates.setMatrixAt(i, tmpM);
    });
    this.crates.instanceMatrix.needsUpdate = true;
    // balloons, bubbles, homing ducks
    const used = { balloon: 0, bubble: 0, homing: 0 };
    for (const sh of sim.shots) {
      const m = this.shotPool[sh.kind][used[sh.kind]++];
      if (!m) continue;
      m.visible = true; m.position.set(sh.x, sh.y, sh.z);
      if (sh.kind === 'homing') {
        m.rotation.set(0, Math.atan2(sh.vx, sh.vz), Math.sin(t * 30) * 0.15); m.scale.setScalar(1.15);
        if (Math.random() < 0.7) this.fleck(sh.x - sh.vx * 0.4, sh.z - sh.vz * 0.4, 0.25 + Math.random() * 0.25, 0.8);
        if (Math.random() < 0.5) this.burst(sh.x - sh.vx * 0.5, sh.y, sh.z - sh.vz * 0.5, 1, 2, 0.08);
      } else if (sh.kind === 'balloon') { m.rotation.set(sh.age * 5, sh.age * 3, 0); m.scale.set(1 + 0.12 * Math.sin(sh.age * 22), 1 - 0.12 * Math.sin(sh.age * 22), 1); }
      else m.scale.setScalar(1 + 0.08 * Math.sin(sh.age * 14));
    }
    for (const k in used) for (let i = used[k]; i < this.shotPool[k].length; i++) this.shotPool[k][i].visible = false;
    for (const c of this.clouds) c.position.x += c.userData.v * dt;
    sim.lines.forEach((l, i) => {
      const v = this.lines[i], on = l.alive && Math.abs(l.s + this.focus.z) < 130;
      v.post.visible = v.rope.visible = on; for (const m of v.buoys) m.visible = on;
      if (!on) return;
      const y0 = sim.water.height(l.x, l.z), rp = v.rope.geometry.attributes.position;
      v.post.position.set(l.x, y0 + 0.2, l.z);
      rp.setXYZ(0, l.x, y0 + 0.25, l.z);
      v.buoys.forEach((m, j) => {
        if (l.buoys) { const p = l.buoys[j].translation(); m.position.set(p.x, p.y, p.z); }
        else { const z = l.z - 0.9 * (j + 1); m.position.set(l.x, sim.water.height(l.x, z) + 0.12, z); }
        rp.setXYZ(j + 1, m.position.x, m.position.y, m.position.z);
      });
      rp.needsUpdate = true;
    });
    sim.floats.forEach((f, i) => {
      const m = this.floats[i];
      m.visible = f.alive;
      if (!f.alive) return;
      if (f.body) { const p = f.body.translation(), q = f.body.rotation(); m.position.set(p.x, p.y, p.z); m.quaternion.set(q.x, q.y, q.z, q.w); }
      else {
        m.position.set(f.x, sim.water.height(f.x, f.z) + 0.1, f.z);
        if (f.kind === 'log') m.quaternion.setFromEuler(new THREE.Euler(0, f.yaw, Math.PI / 2, 'YXZ')); else m.quaternion.identity();
      }
    });
    this.pebbles.forEach((m, i) => {
      const pb = sim.pebbles[i];
      m.visible = !!pb;
      if (pb) { const p = pb.body.translation(); m.position.set(p.x, p.y, p.z); }
    });

    // the race is over: go and look at who won
    const win = sim.phase === 'done' ? sim.standings()[0] : null;
    if (win) {
      this.winT += dt;
      const p = win.rider.translation(), a = Math.PI + Math.sin(this.winT * 0.6) * 0.8,   // stay over the water, looking back up at their face
         ck = 1 - Math.exp(-dt * 3);
      this.focus.x += (p.x - this.focus.x) * ck; this.focus.y += (p.y - this.focus.y) * ck; this.focus.z += (p.z - this.focus.z) * ck;
      this.camera.position.x += (p.x + Math.sin(a) * 5.2 - this.camera.position.x) * ck;
      this.camera.position.y += (p.y + 2.8 - this.camera.position.y) * ck;
      this.camera.position.z += (p.z + Math.cos(a) * 5.2 - this.camera.position.z) * ck;
      this.camera.lookAt(this.focus.x, this.focus.y + 0.6, this.focus.z);
      if ((this.confT -= dt) < 0) {
        this.confT = 0.16;
        this.burst(p.x + (Math.random() - 0.5) * 5, p.y + 3 + Math.random() * 2, p.z + (Math.random() - 0.5) * 5, 7, 2.5, 0.11, COLORS[Math.random() * 6 | 0], 0.4);
        this.riders[win.id].squash = Math.max(this.riders[win.id].squash, 0.45);
      }
    } else if (n) {
      cx /= n; cy /= n; cz /= n;
      // The camera looks DOWN the river, so whoever is ahead is already in the
      // picture, further up it. Only the one at the back can fall off the
      // bottom: frame from them, and let distance ahead count for little.
      let rear = -1e9;
      for (const tu of sim.tubers) { if (framed(tu)) rear = Math.max(rear, tu.rider.translation().z); }
      cz += (rear - cz) * 0.45;
      let spread = 0;
      for (const tu of sim.tubers) { if (!framed(tu)) continue; const p = tu.rider.translation(), dz = p.z - cz; spread = Math.max(spread, Math.hypot(p.x - cx, dz > 0 ? dz * 1.3 : dz * 0.3)); }
      spread = Math.min(spread, 18);
      const k = 1 - Math.exp(-dt * 3.5);
      this.focus.x += (cx - this.focus.x) * k; this.focus.y += (cy - this.focus.y) * k * 0.6; this.focus.z += (cz - this.focus.z) * k;
      const sp = this.spread = (this.spread ?? spread) + (spread - (this.spread ?? spread)) * (1 - Math.exp(-dt * 2));
      const tall = this.camera.aspect < 1 ? 1.25 : 1;
      // low and close behind the pack: the river is the picture, the banks are its frame
      const h = (6.4 + sp * 0.5) * tall, back = (11.5 + sp * 1.0) * tall;
      const ck = 1 - Math.exp(-dt * 4);
      this.camera.position.x += (this.focus.x * 0.9 + R.cx(-this.focus.z) * 0.1 - this.camera.position.x) * ck;
      this.camera.position.y += (this.focus.y + h - this.camera.position.y) * ck;
      this.camera.position.z += (this.focus.z + back - this.camera.position.z) * ck;
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const s2 = this.shake * this.shake;
      this.camera.lookAt(this.focus.x + Math.sin(t * 61) * s2, this.focus.y + Math.cos(t * 47) * s2, this.focus.z - 5.5 - sp * 0.3);
    }
    this.kick = Math.max(0, this.kick - dt * 3.5);
    const fov = this.fov0 + this.kick * this.kick * 5;
    if (Math.abs(fov - this.camera.fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.fallTime.value = t;
    this.sun.target.position.copy(this.focus);
    this.sun.position.set(this.focus.x + 14, this.focus.y + 30, this.focus.z + 10);

    this._updateWater(t);
    this._updateParticles(dt);
    this._updateFx(dt, t);
    this.renderer.render(this.scene, this.camera);
  }
}
