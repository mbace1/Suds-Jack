// Everything that is only there for a moment: cotton dust, sparks, paper bits,
// splashes, skid marks. One draw call for all of the particles.
import { THREE, U } from './gfx.js?v=6';
const MAX = 1400;
export const P = { PUFF: 0, SPARK: 1, BIT: 2, RING: 3, STAR: 4, DROP: 5 };
export class Fx {
  constructor(scene) {
    this.p = []; this.free = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = { iPos: new Float32Array(MAX * 4), iCol: new Float32Array(MAX * 4), iVel: new Float32Array(MAX * 4) }; for (const k in this.a) { const at = new THREE.InstancedBufferAttribute(this.a[k], 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); }
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uLit: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `attribute vec4 iPos,iCol,iVel; varying vec4 vC; varying vec2 vU; varying float vT; void main(){ vU=position.xy; vC=iCol; float ty=floor(iVel.w); float r=fract(iVel.w)*62.83; vT=ty; vec4 c=viewMatrix*vec4(iPos.xyz,1.); vec2 q=position.xy;
        if(ty==1.){ vec3 vv=(viewMatrix*vec4(iVel.xyz,0.)).xyz; vec2 d=vv.xy; float l=length(d); d=l>.01?d/l:vec2(1.,0.); vec2 n=vec2(-d.y,d.x); c.xy+=(d*q.x*(1.+l*.05)+n*q.y*.3)*iPos.w*.62; }
        else if(ty==3.){ c=viewMatrix*vec4(iPos.xyz+vec3(q.x,0.,q.y)*iPos.w,1.); }
        else { float a=cos(r),b=sin(r); if(ty==2.) q.y*=cos(r*1.7); c.xy+=mat2(a,b,-b,a)*q*iPos.w; } vC.a*=smoothstep(2.2,6.5,-c.z); gl_Position=projectionMatrix*c; }`,
      fragmentShader: `uniform vec3 uLit; varying vec4 vC; varying vec2 vU; varying float vT; void main(){ float r=length(vU), a=1.; vec3 c=vC.rgb; float add=0.;
        if(vT<.5){ float k=atan(vU.y,vU.x); a=smoothstep(1.,.55,r+.07*sin(k*6.+c.g*40.)+.04*sin(k*9.)); c=mix(c,vec3(1.,.95,.86),.35)*uLit*(.88+.3*clamp(vU.y+.2,-1.,1.)); a*=.62; } else if(vT<1.5){ a=smoothstep(1.,.0,abs(vU.y))*smoothstep(1.,.2,abs(vU.x)); add=1.; c*=1.4+2.*smoothstep(.5,0.,abs(vU.y)); } else if(vT<2.5){ c*=uLit; a=step(max(abs(vU.x),abs(vU.y)),.8); } else if(vT<3.5){ a=smoothstep(1.,.93,r)*smoothstep(.62,.86,r); add=.7; } else if(vT<4.5){ float k=atan(vU.y,vU.x); float z=abs(fract(k/6.2832*5.)-.5)*2.; a=smoothstep(.0,.08,mix(.42,.98,z*z)-r); add=.35; c*=1.15; } else { a=smoothstep(1.,.6,r); c*=uLit*1.1; add=.15; }
        a*=vC.a; if(a<.01) discard; gl_FragColor=vec4(c*a,a*(1.-add)); }` });
    this.m = m; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; scene.add(this.mesh);
    // skid marks
    const N = this.N = 900; this.sp = new Float32Array(N * 18); this.sa = new Float32Array(N * 6); const s = new THREE.BufferGeometry(); this.spA = new THREE.BufferAttribute(this.sp, 3); this.saA = new THREE.BufferAttribute(this.sa, 1); s.setAttribute('position', this.spA); s.setAttribute('al', this.saA); this.si = 0; this.last = new Map();
    this.skid = new THREE.Mesh(s, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute float al; varying float a; void main(){ a=al; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(.05,.04,.035,a); }' })); this.skid.frustumCulled = false; this.skid.renderOrder = 1; scene.add(this.skid);
  }
  add(type, x, y, z, vx, vy, vz, size, life, c, o = {}) { if (this.p.length >= MAX) return; this.p.push({ type, x, y, z, vx, vy, vz, size, life, max: life, c, g: o.g ?? 0, grow: o.grow ?? 0, drag: o.drag ?? 1, a: o.a ?? 1, r: Math.random(), rv: o.rv ?? 0, floor: o.floor }); }
  burst(n, type, x, y, z, sp, up, size, life, cols, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.random() * sp; this.add(type, x, y, z, Math.cos(a) * r + (o?.vx ?? 0), up * (0.4 + Math.random()), Math.sin(a) * r + (o?.vz ?? 0), size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.7), cols[Math.random() * cols.length | 0], o); } }
  mark(id, x, y, z, rx, rz, w, al) { const p = this.last.get(id); if (al <= 0) { this.last.delete(id); return; } const q = [x - rx * w, y, z - rz * w, x + rx * w, y, z + rz * w, al]; if (p) { if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.45) return; if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 4) { const i = this.si++ % this.N, o = i * 18, V = [p[0], p[1], p[2], p[3], p[4], p[5], q[3], q[4], q[5], p[0], p[1], p[2], q[3], q[4], q[5], q[0], q[1], q[2]]; this.sp.set(V, o); this.sa.set([p[6], p[6], al, p[6], al, al], i * 6); this.dirty = true; } } this.last.set(id, q); }
  update(dt) {
    const { iPos, iCol, iVel } = this.a; let n = 0;
    for (let i = this.p.length - 1; i >= 0; i--) { const q = this.p[i]; q.life -= dt; if (q.life <= 0) { this.p[i] = this.p[this.p.length - 1]; this.p.pop(); continue; } const k = Math.exp(-q.drag * dt); q.vx *= k; q.vz *= k; q.vy = q.vy * k - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.floor !== undefined && q.y < q.floor) { q.y = q.floor; q.vy *= -0.35; q.vx *= 0.6; q.vz *= 0.6; } q.size += q.grow * dt; q.r = (q.r + q.rv * dt + 1) % 0.999; }
    for (const q of this.p) { const t = q.life / q.max, j = n * 4; iPos[j] = q.x; iPos[j + 1] = q.y; iPos[j + 2] = q.z; iPos[j + 3] = q.size; iCol[j] = q.c[0]; iCol[j + 1] = q.c[1]; iCol[j + 2] = q.c[2]; iCol[j + 3] = q.a * Math.min(1, t * 2.2); iVel[j] = q.vx; iVel[j + 1] = q.vy; iVel[j + 2] = q.vz; iVel[j + 3] = q.type + Math.min(0.998, q.r); n++; }
    const g = this.mesh.geometry; g.instanceCount = n; for (const k in this.a) { const A = g.attributes[k]; A.clearUpdateRanges(); A.addUpdateRange(0, n * 4); A.needsUpdate = true; } if (this.dirty) { this.spA.needsUpdate = this.saA.needsUpdate = true; this.dirty = false; }
  }
  clear() { this.p.length = 0; this.last.clear(); this.sa.fill(0); this.dirty = true; }
}
