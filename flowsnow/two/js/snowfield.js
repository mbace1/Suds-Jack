// The ground. Three nested grids that travel with the rider, all reading ONE
// height map on the GPU through the same cubic spline the physics uses, and the
// innermost - sixteen centimetres between points - pushed about by the board.
import * as THREE from 'three';
import { FOG, HASH, SKY, SHOULDER } from '../../js/snowmat.js?v=5';
import { LAMPLIGHT, SUN } from './look.js?v=1';
import { H, W, D, X0, Z0, height, trees, houses } from './mountain.js?v=1';
import { N, CELL } from './deform.js?v=1';

// ---- what the sun does not reach, worked out once -------------------------------
// The sun is fixed for the whole run, so every long shadow can be too.
const SW = W * 2, SD = D * 2;
function shadows() {
  const px = new Uint8Array(SW * SD).fill(255), [sx, sy, sz] = SUN, flat = Math.hypot(sx, sz), climb = sy / flat, ux = sx / flat, uz = sz / flat;
  // the hill's own, on a two-metre grid, softened by how near the horizon came
  const hw = W / 2, hd = D / 2, hill = new Float32Array(hw * hd);
  for (let j = 0; j < hd; j++) for (let i = 0; i < hw; i++) {
    const x = X0 + i * 2, z = Z0 - j * 2, y = height(x, z); let lit = 1;
    for (const r of [4, 8, 14, 22, 34, 50, 74]) lit = Math.min(lit, 1 - Math.max(0, Math.min(1, ((height(x + ux * r, z + uz * r) - y) / r - climb + 0.05) / 0.1)));
    hill[j * hw + i] = lit;
  }
  for (let j = 0; j < SD; j++) for (let i = 0; i < SW; i++) {
    const a = Math.min(hw - 2, i / 4), b = Math.min(hd - 2, j / 4), p = a | 0, q = b | 0, u = a - p, v = b - q, o = q * hw + p;
    px[j * SW + i] = 255 * ((hill[o] * (1 - u) + hill[o + 1] * u) * (1 - v) + (hill[o + hw] * (1 - u) + hill[o + hw + 1] * u) * v);
  }
  // and everything standing on it: walk away from the sun until the ground comes up
  const cast = (x0, y0, z0, tall, wide) => {
    for (let r = 0; r < 60; r += 0.4) {
      const x = x0 - ux * r, z = z0 - uz * r, up = y0 + tall - (height(x, z) + climb * r);
      if (up <= 0) break;                                       // `up`: how much of the thing is still above this ray
      const w = wide * Math.min(1, up / tall + 0.06), blur = 0.35 + r * 0.03;
      for (let c = -w - blur; c <= w + blur; c += 0.35) {
        const i = Math.round((x - uz * c - X0) * 2), j = Math.round((Z0 - (z + ux * c)) * 2);
        if (i < 0 || j < 0 || i >= SW || j >= SD) continue;
        const dark = Math.max(0, Math.min(1, (w + blur - Math.abs(c)) / (2 * blur)));
        px[j * SW + i] = Math.min(px[j * SW + i], 255 * (1 - dark * 0.92));
      }
    }
  };
  for (const t of trees) cast(t.x, t.y, t.z, t.h * 0.95, t.h * 0.25);
  for (const h of houses) cast(h.x, h.y, h.z, 5 * h.size, 2.6 * h.size);
  return px;
}

// The skin of the snow as a tiling normal map: wind ridges, long across the wind.
// Mip levels fade it out with distance by themselves, which is what a formula has
// to be told to do. B is a random per crystal, for the glints.
function skin(size = 256) {
  const hsh = (i, j, m, s) => { const a = Math.sin(((i % m) + m) % m * 127.1 + (((j % m) + m) % m) * 311.7 + s * 74.7) * 43758.5453; return a - Math.floor(a); };
  const ns = (x, y, m, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (hsh(i, j, m, s) * (1 - a) + hsh(i + 1, j, m, s) * a) * (1 - b) + (hsh(i, j + 1, m, s) * (1 - a) + hsh(i + 1, j + 1, m, s) * a) * b; };
  const h = new Float32Array(size * size), out = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size, v = j / size;
    const bow = ns(u * 4, v * 4, 4, 1) * 1.5 + ns(u * 8, v * 8, 8, 2) * 0.5;
    const r = 0.5 + 0.5 * Math.sin((v * 7 + bow) * Math.PI * 2);
    h[j * size + i] = r * r * (0.35 + 0.65 * ns(u * 8, v * 16, 8, 3)) * 1.0 + ns(u * 32, v * 32, 32, 4) * 0.16 + ns(u * 96, v * 96, 96, 5) * 0.07;
  }
  const at = (i, j) => h[((j + size) % size) * size + (i + size) % size];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const o = (j * size + i) * 4, k = 640;
    out[o] = Math.max(0, Math.min(255, 128 + (at(i - 1, j) - at(i + 1, j)) * k)); out[o + 1] = Math.max(0, Math.min(255, 128 + (at(i, j - 1) - at(i, j + 1)) * k));
    out[o + 2] = hsh(i, j, size, 9) * 255; out[o + 3] = 255;
  }
  return out;
}

const vert = /* glsl */`
  uniform sampler2D uH; uniform highp sampler2D uDeform;
  uniform vec2 uAt; uniform float uStep, uInner, uFine; uniform vec2 uInnerAt; uniform vec3 uRider;
  varying vec3 vW, vN; varying float vNear;
  vec4 wt(float t) { float s = 1.0 - t; return vec4(s * s * s, 3.0 * t * t * t - 6.0 * t * t + 4.0, -3.0 * t * t * t + 3.0 * t * t + 3.0 * t + 1.0, t * t * t) / 6.0; }
  vec4 dt(float t) { float s = 1.0 - t; return vec4(-0.5 * s * s, 1.5 * t * t - 2.0 * t, -1.5 * t * t + t + 0.5, 0.5 * t * t); }
  void main() {
    vec2 p = uAt + position.xz * uStep;
    vec2 g = clamp(vec2(p.x - (${X0}.0), ${Z0}.0 - p.y), vec2(1.0), vec2(${W - 3}.0, ${D - 3}.0));
    vec2 c = floor(g), f = g - c; ivec2 o = ivec2(c) - 1;
    vec4 wx = wt(f.x), wd = wt(f.y), sx = dt(f.x), sd = dt(f.y); vec3 a = vec3(0.0);
    for (int j = 0; j < 4; j++) {
      vec4 r = vec4(texelFetch(uH, o + ivec2(0, j), 0).r, texelFetch(uH, o + ivec2(1, j), 0).r, texelFetch(uH, o + ivec2(2, j), 0).r, texelFetch(uH, o + ivec2(3, j), 0).r);
      a += vec3(dot(r, wx) * wd[j], dot(r, sx) * wd[j], dot(r, wx) * sd[j]);
    }
    vN = normalize(vec3(-a.y, 1.0, a.z));
    float away = max(abs(p.x - uRider.x), abs(p.y - uRider.z));
    vNear = 1.0 - smoothstep(20.0, 24.5, away);
    float y = a.x;
    if (uFine > 0.5) y += textureLod(uDeform, p / ${(N * CELL).toFixed(1)}, 0.0).r * (1.0 - smoothstep(uFine - 2.0, uFine - 0.5, away));
    // a coarser grid ducks under the finer one that covers it
    vec2 q = abs(p - uInnerAt); if (max(q.x, q.y) < uInner) y -= 0.3;
    vW = vec3(p.x, y, p.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  }`;
// what every way of drawing the ground starts from: the inputs, and who stands in the sun
export const HEAD = /* glsl */`
  uniform highp sampler2D uDeform; uniform sampler2D uShadow, uSkin;
  uniform vec3 uSun, uSunCol, uLit, uShade, uZenith, uHorizon, uFog, uCam, uBodyA, uBodyB, uNose, uTail; uniform float uFogDensity, uTime;
  varying vec3 vW, vN; varying float vNear;
  ${FOG} ${HASH} ${SKY} ${SHOULDER} ${LAMPLIGHT}
  // how much of a capsule stands between this grain and the sun
  float stands(vec3 p, vec3 a, vec3 b, float r) {
    vec3 u = b - a, w = a - p; float uu = dot(u, u), us = dot(u, uSun), wu = dot(w, u), ws = dot(w, uSun);
    float k = clamp((us * ws - wu) / max(uu - us * us, 1e-4), 0.0, 1.0); vec3 q = w + u * k; float t = dot(q, uSun);
    if (t < 0.0) return 0.0;
    float d = length(q - uSun * t), soft = 0.05 + t * 0.045;
    return 1.0 - smoothstep(r - soft, r + soft, d);
  }
  float shadowMap(vec3 w) { return texture2D(uShadow, vec2((w.x - (${X0}.0)) / ${W}.0, (${Z0}.0 - w.z) / ${D}.0)).r; }`;
export const DIG = /* glsl */`
  float digAt(vec3 w, float near, out vec2 g) {
    g = vec2(0.0); if (near <= 0.0) return 0.0;
    vec2 q = w.xz / ${(N * CELL).toFixed(1)}; const float e = 1.0 / ${N}.0;
    g = vec2(texture2D(uDeform, q + vec2(e, 0.0)).r - texture2D(uDeform, q - vec2(e, 0.0)).r, texture2D(uDeform, q + vec2(0.0, e)).r - texture2D(uDeform, q - vec2(0.0, e)).r) * near / ${(2 * CELL).toFixed(1)};
    return texture2D(uDeform, q).r * near;
  }`;
const frag = HEAD + /* glsl */`
  void main() {
    vec3 n = normalize(vN), V = normalize(uCam - vW); float dist = length(uCam - vW);
    vec4 s1 = texture2D(uSkin, vec2(vW.x * 0.86 + vW.z * 0.5, vW.z * 0.86 - vW.x * 0.5) / 5.3);
    vec4 s2 = texture2D(uSkin, vec2(vW.x * 0.95 - vW.z * 0.3, vW.z * 0.95 + vW.x * 0.3) / 31.0);
    vec2 bump = (s1.rg - 0.502) * 0.15 + (s2.rg - 0.502) * 0.20;
    float dig = 0.0;
    if (vNear > 0.0) {
      vec2 q = vW.xz / ${(N * CELL).toFixed(1)}; const float e = 1.0 / ${N}.0;
      dig = texture2D(uDeform, q).r * vNear;
      vec2 g = vec2(texture2D(uDeform, q + vec2(e, 0.0)).r - texture2D(uDeform, q - vec2(e, 0.0)).r, texture2D(uDeform, q + vec2(0.0, e)).r - texture2D(uDeform, q - vec2(0.0, e)).r) * vNear;
      bump = bump * (1.0 - clamp(abs(dig) * 6.0, 0.0, 0.7)) - g / ${(2 * CELL).toFixed(1)} * 0.85;
    }
    vec3 nd = normalize(n + vec3(bump.x, 0.0, bump.y));
    float sh = shadowMap(vW);
    if (dist < 40.0) sh *= 1.0 - 0.9 * max(stands(vW, uBodyA, uBodyB, 0.27), stands(vW, uTail, uNose, 0.13));
    sh *= smoothstep(0.35, 0.0, -dig - 0.05) * 0.75 + 0.25;       // the floor of a groove is out of the sun
    float ndl = dot(nd, uSun);
    float sun = smoothstep(-0.04, 0.62, ndl) * sh * uDay;
    float wrapK = clamp(dot(nd, normalize(vec3(uSun.x, 0.9, uSun.z))) * 0.6 + 0.4, 0.0, 1.0);
    vec3 col = mix(uShade * (0.72 + 0.34 * wrapK), uLit, sun);
    col = mix(col, uShade * 0.74, clamp(-dig * 1.5, 0.0, 0.5) * (1.0 - sun * 0.6));
    col = mix(col, uLit * 0.92, moonOn(nd) * (1.0 - uDay) * 0.62 * (0.4 + 0.6 * smoothstep(-0.25, 0.0, dig)));
    col += lampLight(vW, nd) * mix(uLit, vec3(1.0), 0.5);
    vec3 h = normalize(V + uSun); float nh = max(dot(nd, h), 0.0);
    col += uSunCol * pow(nh, 30.0) * 0.20 * sun;
    col += uSunCol * pow(max(dot(-V, uSun), 0.0), 6.0) * 0.07 * uDay * (1.0 - 0.6 * sun);
    // crystals: each catches the light at one angle only, so they wink as you pass
    float w = fract(s1.b + dot(V.xz, vec2(3.7, 5.1)));
    col += (uSunCol * sun + vec3(0.10, 0.12, 0.2) * (1.0 - uDay)) * smoothstep(0.985, 1.0, w) * step(0.6, s2.b) * 0.9 * (1.0 - smoothstep(9.0, 26.0, dist));
    float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0); col = mix(col, mix(uHorizon, uZenith, 0.5), fres * 0.22);
    col = mix(shoulder(col), skyAt(normalize(vW - uCam)), fogAt(vW));
    gl_FragColor = vec4(col, 1.0);
  }`;

function grid(n, hole) {
  const pos = new Float32Array((n + 1) ** 2 * 3), idx = [];
  for (let j = 0, o = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos[o++] = i - n / 2; pos[o++] = 0; pos[o++] = j - n / 2; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (Math.max(Math.abs(i + 0.5 - n / 2), Math.abs(j + 0.5 - n / 2)) < hole) continue;
    const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}

export class Snowfield {
  constructor(scene, u, renderer, deform, low = false, far = false) {
    this.r = renderer; this.deform = deform;
    const tex = (data, w, h, format, type, filter) => { const t = new THREE.DataTexture(data, w, h, format, type); t.magFilter = filter; t.minFilter = filter; t.needsUpdate = true; return t; };
    const hmap = this.hmap = tex(H, W, D, THREE.RedFormat, THREE.FloatType, THREE.NearestFilter);
    // half floats, because every WebGL2 phone can filter those and not all can filter full ones
    this.tex = tex(deform.d, N, N, THREE.RedFormat, THREE.FloatType, THREE.LinearFilter); this.tex.internalFormat = 'R16F';
    this.tex.wrapS = this.tex.wrapT = THREE.RepeatWrapping;
    const shade = tex(shadows(), SW, SD, THREE.RedFormat, THREE.UnsignedByteType, THREE.LinearFilter); shade.unpackAlignment = 1;
    const sk = tex(skin(), 256, 256, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter);
    sk.wrapS = sk.wrapT = THREE.RepeatWrapping; sk.minFilter = THREE.LinearMipmapLinearFilter; sk.generateMipmaps = true; sk.anisotropy = 4;
    const plan = low ? [[0.24, 112], [0.96, 80], [3.84, 104]] : [[0.16, 176], [0.64, 112], [2.56, 160]]; if (far) plan.push([10.24, 128]);          // a camera that stands a long way off sees a long way too
    this.levels = plan.map(([step, n], k) => {
      const inner = k ? plan[k - 1][0] * plan[k - 1][1] / 2 : 0;
      const m = new THREE.Mesh(grid(n, k ? Math.floor(inner / step) - 3 : 0), new THREE.ShaderMaterial({
        uniforms: { ...u, uH: { value: hmap }, uDeform: { value: this.tex }, uShadow: { value: shade }, uSkin: { value: sk }, uAt: { value: new THREE.Vector2() }, uStep: { value: step },
          uInner: { value: k ? inner - step * 1.2 : 0 }, uInnerAt: { value: new THREE.Vector2() }, uFine: { value: k ? 0 : step * n / 2 } },
        vertexShader: vert, fragmentShader: frag }));
      m.frustumCulled = false; m.renderOrder = -1; scene.add(m); return { m, step };
    });
  }
  update(x, z) {
    let last = null;
    for (const { m, step } of this.levels) {                    // each in steps of its own, so the points never swim
      const q = step * 2, v = m.material.uniforms.uAt.value.set(Math.round(x / q) * q, Math.round(z / q) * q);
      if (last) m.material.uniforms.uInnerAt.value.copy(last); last = v;
    }
    this.upload();
  }
  // only what the board touched goes to the GPU
  upload() {
    const d = this.deform, p = this.r.properties.get(this.tex);
    if (d.all || !p.__webglTexture) { this.tex.needsUpdate = true; d.all = false; d.dirty = []; return; }
    if (!d.dirty.length) return;
    const gl = this.r.getContext();
    this.r.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, N);
    for (const [i, j, w, h] of d.dirty) {
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, i); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, j);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, i, j, w, h, gl.RED, gl.FLOAT, d.d);
    }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    d.dirty = [];
  }
}
