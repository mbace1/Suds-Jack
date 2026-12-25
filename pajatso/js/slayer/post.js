// The glow. The scene is drawn into a half-float target, its brightest light is
// blurred at a quarter and an eighth, and laid back over it; tone mapping, the
// colour split, the flash and the vignette live in the last pass. `q=low` or a
// GPU without half-float targets draws straight to the canvas instead.
import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class Post {
  constructor(renderer, on = true) {
    this.r = renderer; this.on = on && !!renderer.getContext().getExtension('EXT_color_buffer_float');
    if (!this.on) return;
    const rt = (samples = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer: samples > 0 });
    this.main = rt(4); this.a = [rt(), rt()]; this.b = [rt(), rt()];
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const mat = (fragmentShader, uniforms, toneMapped = false) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped });
    this.bright = mat('uniform sampler2D t; uniform vec2 px; varying vec2 v; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.); c += min(texture2D(t, v + o * px).rgb, vec3(9.)); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.75, 1.7, l), 1.); }', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.blur = mat('uniform sampler2D t; uniform vec2 d; varying vec2 v; void main(){ vec3 c = texture2D(t, v).rgb * .204; c += (texture2D(t, v + d * 1.407).rgb + texture2D(t, v - d * 1.407).rgb) * .304; c += (texture2D(t, v + d * 3.294).rgb + texture2D(t, v - d * 3.294).rgb) * .094; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.out = mat(`uniform sampler2D t, a, b; uniform float split, flash, glow, fade; uniform vec3 tint; varying vec2 v;
      void main(){ vec2 q = v - .5; vec2 s = q * split * .02;
        vec3 c = split > .01 ? vec3(texture2D(t, v + s).r, texture2D(t, v).g, texture2D(t, v - s).b) : texture2D(t, v).rgb;
        c += (texture2D(a, v).rgb * .55 + texture2D(b, v).rgb * .75) * glow;
        c *= 1. - dot(q, q) * .75; c += tint * flash; c *= fade;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, { t: { value: null }, a: { value: null }, b: { value: null }, split: { value: 0 }, flash: { value: 0 }, glow: { value: 1 }, fade: { value: 1 }, tint: { value: new THREE.Color(1, 0.95, 0.9) } }, true);
  }
  size(w, h) { if (!this.on) return; this.w = w; this.h = h; this.main.setSize(w, h); for (const x of this.a) x.setSize(w >> 2, h >> 2); for (const x of this.b) x.setSize(w >> 3, h >> 3); }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  soften(src, pair) { const [x, y] = pair, u = this.blur.uniforms; for (let i = 0; i < 2; i++) { u.t.value = i ? x.texture : src.texture; u.d.value.set((1 + i) / x.width, 0); this.pass(this.blur, y); u.t.value = y.texture; u.d.value.set(0, (1 + i) / x.height); this.pass(this.blur, x); } }
  render(scene, camera, { split = 0, flash = 0, fade = 1 } = {}) {
    if (!this.on) { this.r.setRenderTarget(null); this.r.render(scene, camera); return; }
    this.r.setRenderTarget(this.main); this.r.render(scene, camera);
    this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.a[1]);
    // a[1] is both the bright pass and the blur's scratch: hand it on through b first
    this.soften(this.a[1], this.b); this.pass(this.bright, this.a[1]);
    const u = this.blur.uniforms; u.t.value = this.a[1].texture; u.d.value.set(1 / this.a[0].width, 0); this.pass(this.blur, this.a[0]); u.t.value = this.a[0].texture; u.d.value.set(0, 1 / this.a[0].height); this.pass(this.blur, this.a[1]);
    const o = this.out.uniforms; o.t.value = this.main.texture; o.a.value = this.a[1].texture; o.b.value = this.b[0].texture; o.split.value = split; o.flash.value = flash; o.fade.value = fade;
    this.pass(this.out, null);
  }
}
