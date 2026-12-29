// The weather over the rim. Rays marched through a slab of cloud a kilometre
// up, lit by the same sun, but painted: a strip of the sky a frame, into a
// picture of the whole dome, and the last two pictures blend. Clouds that far
// off do not notice you moving, so nobody can tell, and it costs next to nothing.
import * as THREE from 'three';

const NOISE = `
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(h1(i), h1(i + e.yxx), f.x), mix(h1(i + e.xyx), h1(i + e.yyx), f.x), f.y), mix(mix(h1(i + e.xxy), h1(i + e.yxy), f.x), mix(h1(i + e.xyy), h1(i + 1.0), f.x), f.y), f.z); }`;
export { NOISE };

export class Clouds {
  /** @param g the ground's uniforms  @param dome the sky's material */
  constructor(renderer, tier, g, dome) {
    this.r = renderer; const N = this.N = { low: 192, mid: 320, high: 448 }[tier], step = { low: 14, mid: 24, high: 34 }[tier]; this.rows = 8; this.y = 0; this.k = 0; this.T = 0; this.full = 2;
    this.t = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    this.dome = dome.uniforms; this.dome.tCloud.value = this.t[1].texture; this.dome.tCloud2.value = this.t[2].texture;
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uSun: g.uSun, uFog: g.uFog, uFogSun: g.uFogSun, uSunCol: g.uSunCol, uSkyCol: g.uSkyCol, uT: { value: 0 }, uMuch: { value: 0.5 } },
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform vec3 uSun, uFog, uFogSun, uSunCol, uSkyCol; uniform float uT, uMuch; ${NOISE}
      float rho(vec3 p, int o) {
        p.xz += vec2(9.0, 22.0) * uT; float y = (p.y - 900.0) / 1100.0; if (y < 0.0 || y > 1.0) return 0.0;
        float a = n3(p * 0.00085), b = n3(p * 0.0026 + 7.0), d = a * 0.62 + b * 0.30; if (o > 2) d += (n3(p * 0.0079) - 0.5) * 0.17 + (n3(p * 0.021) - 0.5) * 0.07;
        // a front: heavy to one side of the sky, broken up on the other, flat underneath and piled on top
        float front = smoothstep(-5200.0, 2600.0, p.x * 0.75 - p.z * 0.45);
        return clamp((d - mix(0.60, 0.44, front * uMuch * 1.6) - 0.20 * y * y) * 5.0, 0.0, 1.0) * smoothstep(0.0, 0.10, y);
      }
      void main() {
        vec2 q = vU * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) { gl_FragColor = vec4(0.0); return; }
        vec3 d = vec3(q.x * sqrt(2.0 - r2), 1.0 - r2, q.y * sqrt(2.0 - r2)); float up = max(d.y, 0.045), a = 900.0 / up, b = min(2000.0 / up, a + 9000.0), dt = (b - a) / ${step}.0;
        float j = h1(vec3(gl_FragCoord.xy, 3.0)), left = 1.0, c = dot(d, uSun); vec3 sum = vec3(0.0);
        float ph = 0.34 + 0.5 * pow(max(c, 0.0), 6.0) + 2.2 * pow(max(c, 0.0), 60.0);
        for (int i = 0; i < ${step}; i++) {
          vec3 p = d * (a + dt * (float(i) + j)); float s = rho(p, 4); if (s <= 0.002) continue;
          float o = 0.0; for (int k = 1; k <= 4; k++) o += rho(p + uSun * float(k * k) * 34.0, 2) * float(2 * k - 1) * 34.0;
          float lit = exp(-o * 0.011) + 0.25 * exp(-o * 0.0025), pow1 = 1.0 - 0.7 * exp(-s * 5.0), t = exp(-s * dt * 0.0062);
          sum += left * (1.0 - t) * (uSunCol * lit * ph * pow1 * 0.62 + uSkyCol * (0.20 + 0.42 * (p.y - 900.0) / 1100.0) + uFog * 0.07); left *= t; if (left < 0.01) break;
        }
        // far ones melt into the haze like everything else
        float far = 1.0 - smoothstep(0.03, 0.24, d.y); vec3 haze = mix(uFog, uFogSun, 0.6 * pow(max(c, 0.0), 4.0)); float al = 1.0 - left; sum = mix(sum, haze * al, far * 0.8);
        gl_FragColor = vec4(clamp(sum, 0.0, 20.0), clamp(al, 0.0, 1.0));
      }` });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.cam = new THREE.Camera();
  }
  /** The hour has jumped: paint all of it, now. */
  again() { this.full = 2; }
  update(dt) {
    this.T += dt; const r = this.r, was = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false;
    do {
      const rows = this.full ? this.N : this.rows, t = this.t[this.k]; if (!this.y) this.m.uniforms.uT.value = this.T;
      t.scissorTest = true; t.scissor.set(0, this.y, this.N, rows); r.setRenderTarget(t); r.render(this.s, this.cam); this.y += rows;
      this.dome.uCloud.value = Math.min(1, this.y / this.N);
      if (this.y >= this.N) { this.y = 0; const a = (this.k + 2) % 3; this.dome.tCloud.value = this.t[a].texture; this.dome.tCloud2.value = t.texture; this.dome.uCloud.value = 0; this.k = (this.k + 1) % 3; if (this.full) this.full--; }
    } while (this.full);
    r.autoClear = ac; r.setRenderTarget(was);
  }
  dispose() { for (const t of this.t) t.dispose(); this.m.dispose(); this.q.geometry.dispose(); }
}
