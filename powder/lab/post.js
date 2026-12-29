// The finish: the race is drawn in light, not in screen colours, then
//   bloom   what is brighter than paper spills, at three sizes
//   air     sun and lamps in the dust, stopped by the rock (air.js)
//   speed   the edges of the frame drag when you are quick
//   grade   cold in the shade, warm in the light, dark at the corners
// Every buffer after the first is a quarter of the frame or less.
import * as THREE from 'three';
import { Air } from './air.js?v=3';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class Post {
  constructor(renderer, tier, g) {
    this.air = new Air(tier, g); this.r = renderer; this.tier = tier;
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples: tier === 'low' ? 2 : 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.lv = [0, 1, 2].map(() => [new THREE.WebGLRenderTarget(4, 4, o), new THREE.WebGLRenderTarget(4, 4, o)]);
    const q = (uniforms, fragmentShader, extra = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra });
    this.bright = q({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vU; uniform sampler2D t; uniform vec2 px;
      // one broken pixel must not become the picture: written as comparisons, a driver may fold isnan() away
      vec3 ok(vec3 c) { return (c.r >= 0.0 && c.r < 6e4 && c.g >= 0.0 && c.g < 6e4 && c.b >= 0.0 && c.b < 6e4) ? min(c, vec3(24.0)) : vec3(0.0); }
      void main() { vec3 c = ok(texture2D(t, vU + px * vec2(-1.0, -1.0)).rgb) + ok(texture2D(t, vU + px * vec2(1.0, -1.0)).rgb) + ok(texture2D(t, vU + px * vec2(-1.0, 1.0)).rgb) + ok(texture2D(t, vU + px * vec2(1.0, 1.0)).rgb); c *= 0.25;
        float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.7, 3.4, l), 1.0); }`);
    this.blur = q({ t: { value: null }, d: { value: new THREE.Vector2() } }, `varying vec2 vU; uniform sampler2D t; uniform vec2 d;
      void main() { vec3 c = texture2D(t, vU).rgb * 0.227; c += (texture2D(t, vU + d * 1.385).rgb + texture2D(t, vU - d * 1.385).rgb) * 0.316; c += (texture2D(t, vU + d * 3.231).rgb + texture2D(t, vU - d * 3.231).rgb) * 0.070; gl_FragColor = vec4(c, 1.0); }`);
    this.out = q({ t: { value: null }, a: { value: this.lv[0][0].texture }, b: { value: this.lv[1][0].texture }, c: { value: this.lv[2][0].texture }, y: { value: this.air.a.texture }, tDepth: { value: this.main.depthTexture }, uNF: { value: new THREE.Vector2() }, uYs: { value: new THREE.Vector2() }, uRay: { value: 1 }, uStorm: { value: 0 }, tStorm: { value: null }, uFast: { value: 0 }, uT: { value: 0 }, uAsp: { value: 1 }, uBloom: { value: 1 } }, `varying vec2 vU; uniform float uStorm; uniform sampler2D tStorm; uniform sampler2D t, a, b, c; uniform highp sampler2D y, tDepth; uniform vec2 uNF, uYs; uniform float uRay, uFast, uT, uAsp, uBloom;
      vec3 ok(vec3 c) { return (c.r >= 0.0 && c.r < 6e4 && c.g >= 0.0 && c.g < 6e4 && c.b >= 0.0 && c.b < 6e4) ? c : vec3(0.0); }
      vec3 lo(vec3 c) { return min(ok(c), vec3(3.0)); }
      // the air is drawn small: take it from the neighbours that looked as far as this pixel does
      vec3 air() { float d = textureLod(tDepth, vU, 0.0).x, z = uNF.x * uNF.y / max(uNF.y - d * (uNF.y - uNF.x), 1e-4), n = 1e-4; vec2 p = vU * uYs - 0.5, f = fract(p), o = floor(p); vec3 s = vec3(0.0);
        for (int i = 0; i < 4; i++) { vec2 k = vec2(float(i & 1), float(i >> 1)); vec4 v = textureLod(y, (o + k + 0.5) / uYs, 0.0); vec2 g = mix(1.0 - f, f, k); float w = (g.x * g.y + 0.01) / (0.03 + abs(v.a - z) / z); s += v.rgb * w; n += w; } s /= n; return all(lessThan(abs(s), vec3(50.0))) ? s : vec3(0.0); }
      void main() {
        vec2 q = vU - 0.5; float r2 = dot(q * vec2(uAsp, 1.0), q * vec2(uAsp, 1.0)) / (0.25 * (uAsp * uAsp + 1.0));
        float k = uFast * smoothstep(0.28, 1.2, r2) * 0.012; vec3 h = ok(texture2D(t, vU).rgb);
#if DRAG > 0
        for (int i = 1; i <= DRAG; i++) { float f = 1.0 - k * float(i) / float(DRAG); vec2 e = 0.5 + q * f; h += vec3(lo(texture2D(t, 0.5 + q * f * (1.0 - k * 0.12)).rgb).r, lo(texture2D(t, e).rgb).g, lo(texture2D(t, 0.5 + q * f * (1.0 + k * 0.12)).rgb).b); }
        h /= float(DRAG) + 1.0;
#endif
        if (uRay > 0.0) h = max(h + max(air(), -h * 0.5) * uRay, 0.0);
        if (uStorm > 0.5) { vec4 s = texture2D(tStorm, vU); h = h * clamp(s.a, 0.0, 1.0) + ok(s.rgb); }
        h += (texture2D(a, vU).rgb * 0.55 + texture2D(b, vU).rgb * 0.40 + texture2D(c, vU).rgb * 0.36) * uBloom;
        // the grade, while it is still light
        float l = dot(h, vec3(0.25, 0.65, 0.10)); h = mix(h * vec3(0.90, 0.98, 1.17), h * vec3(1.07, 1.0, 0.90), smoothstep(0.02, 0.85, l));
        h = mix(vec3(l), h, 1.12); h = max(h, 0.0); h *= 1.0 - 0.42 * smoothstep(0.35, 1.15, r2);
        gl_FragColor = vec4(h, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(52.98 * fract(dot(gl_FragCoord.xy + uT, vec2(0.0671, 0.00584)))) - 0.5) * 0.014;
      }`, { defines: { DRAG: { low: 0, mid: 4, high: 7 }[tier] } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.out); this.quad.frustumCulled = false; this.cam = new THREE.Camera(); this.sc = new THREE.Scene(); this.sc.add(this.quad); this._s = new THREE.Vector2();
  }
  size() {
    const { x, y } = this.r.getDrawingBufferSize(this._s); if (x === this.w && y === this.h) return; this.w = x; this.h = y;
    this.main.setSize(x, y); this.lv.forEach((p, i) => p.forEach(t => t.setSize(Math.max(2, x >> i + 2), Math.max(2, y >> i + 2)))); this.air.size(x, y); this.out.uniforms.uYs.value.set(this.air.w, this.air.h);
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  /** @param o { fast 0..1, rays: strength of the light in the air } */
  render(scene, camera, o) {
    this.size(); const r = this.r, { w, h, lv } = this;
    r.setRenderTarget(this.main); r.render(scene, camera);
    this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / w, 1 / h); this.pass(this.bright, lv[0][0]);
    const B = this.blur.uniforms, run = (from, to, x, y) => { B.t.value = from.texture; B.d.value.set(x, y); this.pass(this.blur, to); };
    const O = this.out.uniforms; O.uRay.value = this.off ? 0 : o.rays; O.uNF.value.set(camera.near, camera.far); if (O.uRay.value > 0) this.air.render(this, this.main.depthTexture, camera); O.uStorm.value = O.uRay.value > 0 && this.air.near ? 1 : 0; O.tStorm.value = this.air.st?.texture || null;
    for (let i = 0; i < 3; i++) { const [p, q] = lv[i], src = i ? lv[i - 1][0] : p, tw = Math.max(2, w >> i + 2), th = Math.max(2, h >> i + 2); run(src, q, 1 / tw, 0); run(q, p, 0, 1 / th); }
    const U = this.out.uniforms; U.t.value = this.main.texture; U.uFast.value = o.fast; U.uT.value = (U.uT.value + 17.3) % 311; U.uAsp.value = w / h; this.pass(this.out, null);
  }
  dispose() { for (const t of [this.main, ...this.lv.flat()]) t.dispose(); for (const m of [this.bright, this.blur, this.out]) m.dispose(); this.main.depthTexture.dispose(); this.air.dispose(); }
}
