// The finished picture, handed to one more shader: what is in it (`tScene`), how far
// away (`far(uv)`, in metres), and a page-sized quad to draw the answer on.
import * as THREE from 'three';

export class Post {
  constructor(renderer, scene, camera, uniforms, body, { mips = false } = {}) {
    this.r = renderer; this.scene = scene; this.camera = camera;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
    this.u = { ...uniforms, tScene: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() }, uAspect: { value: 1 } };
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.page = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D tScene; uniform highp sampler2D tDepth; uniform vec2 uPx, uNF; uniform float uAspect; varying vec2 vUv;
        float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }
        float far(vec2 p) { float z = texture2D(tDepth, p).r * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - z * (uNF.y - uNF.x)); }
        ${body}` }));
    quad.frustumCulled = false; this.page.add(quad); this._s = new THREE.Vector2();
  }
  draw() {
    const s = this.r.getDrawingBufferSize(this._s); if (this.rt.width !== s.x || this.rt.height !== s.y) this.rt.setSize(s.x, s.y);
    this.u.uPx.value.set(1 / s.x, 1 / s.y); this.u.uNF.value.set(this.camera.near, this.camera.far); this.u.uAspect.value = s.x / s.y;
    this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.camera); this.r.setRenderTarget(null); this.r.render(this.page, this.cam);
  }
}
