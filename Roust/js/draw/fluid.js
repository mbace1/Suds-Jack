// The ground as a thin fluid. Ronnie, enemies and blasts stir it; the lines are carried along and the
// grass leans with it. A small grid (Stam's stable fluids) that travels with Ronnie.
// xy: speed. zw: how far the ink there has been carried, which slowly settles back.
import * as THREE from 'three';
const N = 192, SPAN = 48, E = 12;
export const FLUID = `uniform sampler2D flu; uniform vec2 fluc; vec4 fluid(vec2 p){ vec2 q=(p-fluc)/${SPAN.toFixed(1)}; vec2 m=smoothstep(.5,.40,abs(q)); return texture2D(flu,q+.5)*m.x*m.y; }`;
export class Fluid {
  constructor(stage) {
    this.stage = stage; const rt = () => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }); this.a = rt(); this.b = rt(); this.p = rt(); this.q = rt(); this.d = rt();
    const tx = () => ({ value: null }), px = (1 / N).toFixed(8), mk = (f, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; const float e=${px};` + f });
    this.em = Array.from({ length: E }, () => new THREE.Vector4()); this.er = Array.from({ length: E }, () => new THREE.Vector4());
    this.move = mk(`uniform sampler2D a; uniform vec2 c,o; uniform float dt; uniform vec4 em[${E}],er[${E}]; void main(){ vec2 w=c+(v-.5)*${SPAN.toFixed(1)}; vec2 u=(w-o)/${SPAN.toFixed(1)}+.5; vec4 s=texture2D(a,u); vec2 b=u-s.xy*dt/${SPAN.toFixed(1)}; s=texture2D(a,b); if(b.x<0.||b.y<0.||b.x>1.||b.y>1.)s=vec4(0.); s.xy*=exp(-1.25*dt);
      for(int i=0;i<${E};i++){ vec4 r=er[i]; if(r.x<=0.)continue; vec2 d=w-em[i].xy; float l=length(d); if(r.y<.5)s.xy=mix(s.xy,em[i].zw,exp(-l*l/(r.x*r.x))*min(1.,dt*r.z)); else s.xy+=d/max(l,.05)*exp(-pow((l-r.x)/1.1,2.))*r.z*dt; } float m=length(s.xy); s.xy*=min(1.,26./max(m,.001)); s.zw=(s.zw+s.xy*dt*.55)*exp(-.75*dt); float k=length(s.zw); s.zw*=min(1.,2.2/max(k,.001)); vec2 g=smoothstep(.5,.44,abs(v-.5)); gl_FragColor=s*g.x*g.y; }`, { a: tx(), c: { value: new THREE.Vector2() }, o: { value: new THREE.Vector2() }, dt: { value: 0 }, em: { value: this.em }, er: { value: this.er } });
    this.div = mk('uniform sampler2D a; void main(){ gl_FragColor=vec4(.5*(texture2D(a,v+vec2(e,0.)).x-texture2D(a,v-vec2(e,0.)).x+texture2D(a,v+vec2(0.,e)).y-texture2D(a,v-vec2(0.,e)).y),0.,0.,1.); }', { a: tx() });
    this.jac = mk('uniform sampler2D a,d; void main(){ gl_FragColor=vec4((texture2D(a,v+vec2(e,0.)).x+texture2D(a,v-vec2(e,0.)).x+texture2D(a,v+vec2(0.,e)).x+texture2D(a,v-vec2(0.,e)).x-texture2D(d,v).x)*.25,0.,0.,1.); }', { a: tx(), d: tx() });
    this.sub = mk('uniform sampler2D a,d; void main(){ vec4 s=texture2D(a,v); s.xy-=.5*vec2(texture2D(d,v+vec2(e,0.)).x-texture2D(d,v-vec2(e,0.)).x,texture2D(d,v+vec2(0.,e)).x-texture2D(d,v-vec2(0.,e)).x); gl_FragColor=s; }', { a: tx(), d: tx() });
    this.u = { flu: { value: this.a.texture }, fluc: { value: new THREE.Vector2() } }; this.n = 0;
  }
  stir(x, z, vx, vz, r, k = 14) { if (this.n >= E || Math.hypot(vx, vz) < 0.4) return; this.em[this.n].set(x, z, vx, vz); this.er[this.n++].set(r, 0, k, 0); }
  ring(x, z, r, k) { if (this.n >= E) return; this.em[this.n].set(x, z, 0, 0); this.er[this.n++].set(Math.max(.05, r), 1, k, 0); }
  step(x, z, dt) { // whole grid steps only, so nothing blurs as the window follows
    for (let i = this.n; i < E; i++) this.er[i].x = 0; this.n = 0; if (!dt) return; const c = this.u.fluc.value, g = SPAN / N, o = c.clone(), S = this.stage; c.set(Math.round(x / g) * g, Math.round(z / g) * g);
    S.pass(this.move, this.b, { a: this.a.texture, c, o, dt: Math.min(dt, .04) }); S.pass(this.div, this.d, { a: this.b.texture }); for (let i = 0; i < (S.few ? 6 : 12); i++) { S.pass(this.jac, this.q, { a: this.p.texture, d: this.d.texture }); [this.p, this.q] = [this.q, this.p]; } S.pass(this.sub, this.a, { a: this.b.texture, d: this.p.texture }); this.u.flu.value = this.a.texture;
  }
}
