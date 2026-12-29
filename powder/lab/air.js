// The air in the canyon. The dust between you and the rock is lit where the sun
// reaches it and dark where something stands in the way, so an arch throws a
// shade you can ride through.
//
// Every ray of sun crosses the level PLANE metres up at one spot. For that spot
// the builder keeps one number: how high up the ray the last thing in its way
// is. A point in the air is lit if it is above that. It is exact, for the whole
// canyon, in one look at a texture: no shadow map, nothing drawn twice.
import * as THREE from 'three';
import { canyon, glsl } from './field.js?v=5';
import { BEAM } from './builder.js?v=7';

const VERT = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** float beam(vec3 P): 1 in the sun, 0 behind something. */
export const BEAM_GLSL = `
uniform sampler2D tBeam; uniform float uDeg[6];
float sunDeg(float z) { float d = max(0.0, -z), l = min(4.0, floor(d / ${canyon.PERIOD.toFixed(1)})); int i = int(l); return mix(uDeg[i], uDeg[i + 1], smoothstep(330.0, 610.0, d - l * ${canyon.PERIOD.toFixed(1)})); }
float beam(vec3 P) {
  vec2 q = P.xz; const vec2 to = vec2(${(-Math.sin(canyon.AZ)).toFixed(6)}, ${(-Math.cos(canyon.AZ)).toFixed(6)});
  for (int i = 0; i < 2; i++) q = P.xz - to * (P.y - ${BEAM.plane.toFixed(1)}) / tan(radians(sunDeg(q.y)));
  float h = textureLod(tBeam, vec2((q.x - ${BEAM.x0.toFixed(1)}) / ${BEAM.w.toFixed(1)}, fract((q.y + 320.0) / ${(3 * canyon.PERIOD).toFixed(1)})), 0.0).r * 128.0 - 6.0;
  return smoothstep(-0.9, 0.9, P.y - h);
}`;

export class Air {
  /** @param g the ground's uniforms (sun, colours, lamps, sleds)  @param track the canyon's table */
  constructor(tier, g) {
    const N = { low: 10, mid: 16, high: 24 }[tier]; this.div = tier === 'high' ? 3 : 4; this.on = true;
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, o);
    const q = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const v = () => ({ value: new THREE.Vector3() });
    this.march = q({ tBeam: g.tBeam, tTrack: g.tTrack, tCrowd: g.tCrowd, tSmoke: g.tSmoke, uSun: g.uSun, uFog: g.uFog, uFogSun: g.uFogSun, uDusk: g.uDusk, uHeadP: g.uHeadP, uHeadD: g.uHeadD, uT: g.uT, uDeg: { value: canyon.HEIGHT }, tDepth: { value: null }, uEye: v(), uR: v(), uUp: v(), uF: v(), uNF: { value: new THREE.Vector2() }, uFrame: { value: 0 } }, `
      varying vec2 vU; uniform highp sampler2D tDepth; uniform sampler2D tCrowd, tSmoke; uniform vec3 uEye, uR, uUp, uF, uSun, uFog, uFogSun; uniform vec2 uNF; uniform float uDusk, uT, uFrame; uniform vec4 uHeadP[6], uHeadD[6];
      ${glsl('baseH')}
      ${BEAM_GLSL}
      void main() {
        float d = textureLod(tDepth, vU, 0.0).x, z = uNF.x * uNF.y / max(uNF.y - d * (uNF.y - uNF.x), 1e-4);
        vec3 v = uF + uR * (vU.x * 2.0 - 1.0) + uUp * (vU.y * 2.0 - 1.0); float len = length(v), T = min(z, 270.0 / len);
        float j = fract(52.98 * fract(dot(gl_FragCoord.xy + uFrame, vec2(0.0671, 0.00584)))), t0 = 0.0, tau = 0.0; float lit = 0.0, dim = 0.0; vec3 own = vec3(0.0);
        for (int i = 0; i < ${N}; i++) {
          float e = (float(i) + 1.0) / ${N}.0, t1 = T * e * e, dt = (t1 - t0) * len; vec3 P = uEye + v * mix(t0, t1, j); t0 = t1;
          // it hangs low, in slow banks, and thicker where the sleds have been
          float w = sin(P.x * 0.09 + uT * 0.13 + 2.0 * sin(P.z * 0.031)) * sin(P.y * 0.16 - uT * 0.05 + P.z * 0.047), rho = exp(-max(P.y, 0.0) / 22.0) * (1.0 + 0.45 * w);
          float near = 1.0 - smoothstep(60.0, 100.0, t1 * len); if (near > 0.0) { float s = textureLod(tSmoke, P.xz / 128.0, 0.0).w * 14.0 + min(textureLod(tCrowd, P.xz / 128.0, 0.0).w, 3.0) * 1.6, up = 1.4 + 1.5 * min(s * 0.05, 1.0);
            if (s > 0.05) rho += near * s * exp(-pow(max(P.y - baseH(P.x, P.z), 0.0) / up, 2.0)); }
          float a = rho * dt * 0.0062, left = exp(-tau - a * 0.5); tau += a;
          float b = beam(P); lit += b * a * left; dim += (1.0 - b) * a * left;
          // the lamps along the walls, each in its own ball of dust
          if (uDusk > 0.02 && t1 * len < 170.0) { float zc = floor(P.z / 16.0) * 16.0 + 8.0; vec4 k = track(zc, 0); vec3 l = vec3(k.x - k.y * 0.98, 5.6, zc) - P, r = vec3(k.x + k.y * 0.98, 5.6, zc) - P;
            own += (vec3(0.10, 0.85, 0.80) / (6.0 + dot(l, l)) + vec3(1.0, 0.42, 0.10) / (6.0 + dot(r, r))) * a * left * uDusk * 34.0; }
#if HEADS > 0
          for (int h = 0; h < HEADS; h++) { vec4 H = uHeadP[h]; if (H.w <= 0.0) continue; vec3 q = P - H.xyz - uHeadD[h].xyz * 4.2; float r2 = dot(q, q); if (r2 > 4900.0) continue; own += vec3(1.0, 0.86, 0.66) * H.w * smoothstep(0.93, 0.995, dot(q, uHeadD[h].xyz) / sqrt(max(r2, 1e-3))) * a * left * 46.0 / (30.0 + r2); }
#endif
        }
        // dust throws light forward: strongest looking toward the sun, still there from the side
        float c = clamp(dot(v / len, uSun), -1.0, 1.0), g = 0.62, ph = 0.30 + 0.16 * (1.0 - g * g) / pow(max(1.0 + g * g - 2.0 * g * c, 0.02), 1.5);
        // the haze on everything (ground.js) takes all the air to be in the sun: so the lit part adds a
        // little and the shaded part takes away what never got there
        float s = max(c, 0.0); s *= s; s *= s; vec3 haze = mix(uFog, uFogSun, 0.6 * s);
        gl_FragColor = vec4(clamp(uFogSun * lit * (ph - 0.2) * mix(0.38, 3.0, uDusk) - mix(haze, vec3(dot(haze, vec3(0.3, 0.6, 0.1))), 0.6) * dim * 0.46 + own, vec3(-4.0), vec3(12.0)), min(z, 6e4));
      }`);
    this.march.defines = { HEADS: { low: 0, mid: 1, high: 3 }[tier] };
    this.soft = q({ t: { value: null }, d: { value: new THREE.Vector2() } }, `varying vec2 vU; uniform highp sampler2D t; uniform vec2 d;
      void main() { vec4 m = textureLod(t, vU, 0.0); vec3 c = m.rgb; float n = 1.0; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec4 s = textureLod(t, vU + d * float(i), 0.0); float w = exp(-float(i * i) * 0.14) * exp(-abs(s.a - m.a) / (0.06 * m.a + 0.2)); c += s.rgb * w; n += w; } gl_FragColor = vec4(c / n, m.a); }`);
  }
  size(w, h) { this.w = Math.max(2, Math.floor(w / this.div)); this.h = Math.max(2, Math.floor(h / this.div)); this.a.setSize(this.w, this.h); this.b.setSize(this.w, this.h); }
  /** Draws into this.a: the light in the air, and how far each point of it looked. */
  render(post, depth, cam) {
    const U = this.march.uniforms, m = cam.matrixWorld.elements, p = cam.projectionMatrix.elements; U.tDepth.value = depth; U.uEye.value.setFromMatrixPosition(cam.matrixWorld); U.uNF.value.set(cam.near, cam.far);
    // the projection may be shifted (the title's view is), so take its middle from the matrix
    U.uF.value.set(-m[8], -m[9], -m[10]).addScaledVector(U.uR.value.set(m[0], m[1], m[2]), p[8] / p[0]).addScaledVector(U.uUp.value.set(m[4], m[5], m[6]), p[9] / p[5]); U.uR.value.multiplyScalar(1 / p[0]); U.uUp.value.multiplyScalar(1 / p[5]);
    U.uFrame.value = (U.uFrame.value + 5.588) % 64; post.pass(this.march, this.a);
    const s = this.soft.uniforms; s.t.value = this.a.texture; s.d.value.set(1 / this.w, 0); post.pass(this.soft, this.b); s.t.value = this.b.texture; s.d.value.set(0, 1 / this.h); post.pass(this.soft, this.a);
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.march.dispose(); this.soft.dispose(); }
}
