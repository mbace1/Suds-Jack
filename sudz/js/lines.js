// Glowing lines, and nothing else. Every shape in the game is a list of these:
// each one is a flat quad laid along a segment on the screen, bright in the
// middle and soft at the edge, added to whatever is behind it.
import * as THREE from 'three';

const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);

// where(): GLSL that turns iA.xyz and iB.xyz into world points `a` and `b`, and
// may change `col`. The grid warps there; everything else stays as it is.
export function lineMaterial(U, { head = '', where = 'vec3 a = iA.xyz, b = iB.xyz;' } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */`
      attribute vec4 iA, iB, iC;              // from + width, to + softness, colour + strength
      uniform vec2 uRes; uniform float uPx;
      varying vec2 vP; varying vec4 vC; varying vec3 vL;   // place along and across in pixels; length, half width, reach
      ${head}
      void main(){
        vec3 col = iC.rgb * iC.a; float wd = iA.w, sf = iB.w; ${where}
        vec4 va = viewMatrix * vec4(a, 1.), vb = viewMatrix * vec4(b, 1.);
        const float N = -.35;                 // cut it where it passes the lens
        if (va.z > N && vb.z > N) { gl_Position = vec4(2., 2., 2., 1.); return; }
        if (va.z > N) va = mix(vb, va, (N - vb.z) / (va.z - vb.z)); else if (vb.z > N) vb = mix(va, vb, (N - va.z) / (vb.z - va.z));
        vec4 ca = projectionMatrix * va, cb = projectionMatrix * vb;
        vec2 pa = ca.xy / ca.w * uRes * .5, pb = cb.xy / cb.w * uRes * .5, d = pb - pa; float len = length(d);
        d = len > .01 ? d / len : vec2(1., 0.); vec2 n = vec2(-d.y, d.x);
        bool end = position.x > 0.; float z = end ? -vb.z : -va.z;
        float near = clamp(9. / z, .34, 2.2), w = max(wd * uPx * near, .55), r = w + sf * uPx * near + 1.;
        vec2 p = (end ? pb : pa) + d * position.x * r + n * position.y * r;
        vP = vec2(end ? len + r : -r, position.y * r); vL = vec3(len, w, r); vC = vec4(col, 1.);
        gl_Position = vec4(p / uRes * 2., 0., 1.);
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vP; varying vec4 vC; varying vec3 vL;
      void main(){
        float d = length(vec2(vP.x - clamp(vP.x, 0., vL.x), vP.y));
        float core = 1. - smoothstep(vL.y - .6, vL.y + .6, d), s = clamp(1. - d / vL.z, 0., 1.);
        vec3 c = vC.rgb * (core + s * s * s * .5) + vC.rgb * vC.rgb * core * .35;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export class Lines {
  constructor(cap, material) {
    const g = this.geo = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.cap = cap; this.n = 0; this.a = new Float32Array(cap * 4); this.b = new Float32Array(cap * 4); this.c = new Float32Array(cap * 4);
    this.at = [['iA', this.a], ['iB', this.b], ['iC', this.c]].map(([k, v]) => { const x = new THREE.InstancedBufferAttribute(v, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, x); return x; });
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; g.instanceCount = 0;
  }
  clear() { this.n = 0; }
  // c is { r, g, b }; k how bright; w half the width in pixels; soft how far the glow goes
  add(ax, ay, az, bx, by, bz, c, k = 1, w = 1.1, soft = 7) {
    if (this.n >= this.cap) return; const o = this.n++ * 4, A = this.a, B = this.b, C = this.c;
    A[o] = ax; A[o + 1] = ay; A[o + 2] = az; A[o + 3] = w; B[o] = bx; B[o + 1] = by; B[o + 2] = bz; B[o + 3] = soft; C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b; C[o + 3] = k;
  }
  send() { this.geo.instanceCount = this.n; for (const x of this.at) { x.clearUpdateRanges(); x.addUpdateRange(0, this.n * 4); x.needsUpdate = true; } }
  dispose() { this.geo.dispose(); }
}

// SPARKS. The graphics chip flies them: each is written down once, when it is born, and its
// whole life is worked out from that and the clock. Nothing is moved here, so there can be
// ten times as many as when each one was a small sum for the processor every frame.
// pull: how much of its life it spends coming to you (0: it only flies off)
export class Sparks {
  constructor(cap, U) {
    this.cap = cap; this.i = 0; this.high = 0; this.now = 0; this.ends = 0; this.from = -1; this.wrapped = false; this.U = U; U.uNow = { value: 0 }; U.uDrift = { value: 0 }; U.uEye = { value: new THREE.Vector3() }; U.uEyeAt = { value: new THREE.Vector3(0, 0, .1) }; U.uMe = { value: new THREE.Vector3() };
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.arr = [0, 1, 2, 3].map(() => new Float32Array(cap * 4)); this.at = ['iA', 'iB', 'iC', 'iD'].map((k, j) => { const x = new THREE.InstancedBufferAttribute(this.arr[j], 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, x); return x; });
    this.mesh = new THREE.Mesh(g, lineMaterial(U, { head: `attribute vec4 iD; uniform float uNow, uDrift; uniform vec3 uEye, uEyeAt, uMe;      // iA from + born, iB speed + life, iC colour + drift, iD width, fall, pull, spin
      vec3 fly(float t){ float e = 1. - exp(-2.5*t); vec3 p = iA.xyz + iB.xyz*(e/2.5); p.y -= iD.y/2.5*(t - e/2.5); p.z += (uDrift - iC.a)*.8;
        float q = t/iB.w, a = iD.w*q*6.; p.xy += vec2(cos(a), sin(a))*abs(iD.w)*.22*q; float k = smoothstep(.22, 1., q)*iD.z; return mix(p, uMe, k*k); }`,
      where: `float t = uNow - iA.w, q = t/iB.w; vec3 a = vec3(0., 0., 99.), b = a; sf = 3.4;
        if (t >= 0. && q < 1.) { a = fly(t); b = fly(max(0., t - mix(.075, .05, iD.z))); wd = iD.x*clamp(.8 - (a.z + 3.)*.09, .22, .8); float d = uEye.z - a.z, see = d < .3 ? 0. : clamp(length((a.xy - uEye.xy)/d - uEyeAt.xy)/uEyeAt.z - .4, .1, 1.);
          col = iC.rgb*min(min(1., (1. - q)*1.8), .25 + t*9.)*mix(see, max(see, .35), iD.z); if (a.z > 7.) a = b = vec3(0., 0., 99.); }` })); this.mesh.frustumCulled = false; g.instanceCount = 0;
  }
  add(x, y, z, vx, vy, vz, c, life, g = 0, w = .9, pull = 0, spin = 0) {
    const i = this.i, o = i * 4, [A, B, C, D] = this.arr; if (this.from < 0) this.from = i;
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = this.now; B[o] = vx; B[o + 1] = vy; B[o + 2] = vz; B[o + 3] = life; C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b; C[o + 3] = this.U.uDrift.value; D[o] = w; D[o + 1] = g; D[o + 2] = pull; D[o + 3] = spin;
    this.ends = Math.max(this.ends, this.now + life); this.high = Math.max(this.high, i + 1); this.i = i + 1; if (this.i >= this.cap) { this.i = 0; this.wrapped = true; }
  }
  // only what was born this frame goes to the graphics chip; when all have died it starts again from the front
  send(dt, move) {
    const U = this.U;
    if (this.from >= 0) { for (const x of this.at) { x.clearUpdateRanges(); if (this.wrapped) { x.addUpdateRange(this.from * 4, (this.cap - this.from) * 4); if (this.i) x.addUpdateRange(0, this.i * 4); } else x.addUpdateRange(this.from * 4, (this.i - this.from) * 4); x.needsUpdate = true; } this.from = -1; this.wrapped = false; }
    this.now += dt; U.uNow.value = this.now; U.uDrift.value += move; this.geo.instanceCount = this.high;
    if (this.now > this.ends) { this.i = this.high = 0; this.now = this.ends = U.uDrift.value = 0; this.geo.instanceCount = 0; }
  }
  dispose() { this.geo.dispose(); this.mesh.material.dispose(); }
}

// Flat dark shapes under the lines, so that the grid does not run through them.
export class Fills {
  constructor(cap) {
    this.cap = cap * 3; this.n = 0; this.p = new Float32Array(this.cap * 3); this.c = new Float32Array(this.cap * 4);
    const g = this.geo = new THREE.BufferGeometry(); this.at = [new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage), new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)];
    g.setAttribute('position', this.at[0]); g.setAttribute('color', this.at[1]);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.mesh.frustumCulled = false;
  }
  clear() { this.n = 0; }
  tri(a, b, d, c, k = .1, al = .85) { if (this.n + 3 > this.cap) return; for (const v of [a, b, d]) { const o = this.n * 3, q = this.n++ * 4; this.p[o] = v[0]; this.p[o + 1] = v[1]; this.p[o + 2] = v[2]; this.c[q] = c.r * k; this.c[q + 1] = c.g * k; this.c[q + 2] = c.b * k; this.c[q + 3] = al; } }
  fan(pts, c, k, al) { for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], c, k, al); }
  send() { this.geo.setDrawRange(0, this.n); for (const x of this.at) x.needsUpdate = true; }
  dispose() { this.geo.dispose(); this.mesh.material.dispose(); }
}
