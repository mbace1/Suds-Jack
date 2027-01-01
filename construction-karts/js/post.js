// The lens. The scene is drawn into a high range buffer; from that come the
// glow, the soft near and far of a macro shot, the streaks of a boost, and the
// picture the wet road reflects next frame.
import { THREE, U } from './gfx.js?v=6';
const V = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
export class Post {
  constructor(r, q) {
    this.r = r; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const t = () => ({ value: null }), px = () => ({ value: new THREE.Vector2() });
    this.mHalf = mat('uniform sampler2D t,tD; uniform vec2 px; uniform vec2 nf; void main(){ vec3 c=min(texture2D(t,v+px*vec2(.5,.5)).rgb,30.)+min(texture2D(t,v+px*vec2(-.5,.5)).rgb,30.)+min(texture2D(t,v+px*vec2(.5,-.5)).rgb,30.)+min(texture2D(t,v+px*vec2(-.5,-.5)).rgb,30.); c*=.25; if(!(c.r>=0.&&c.g>=0.&&c.b>=0.)) c=vec3(0.); float d=texture2D(tD,v).r; float z=nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); gl_FragColor=vec4(c,z); }', { t: t(), tD: t(), px: px(), nf: px() });
    this.mDown = mat('uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=texture2D(t,v).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(t,v+o*px).rgb*2.+texture2D(t,v+o*px*vec2(2.,0.)).rgb*.5+texture2D(t,v+o*px*vec2(0.,2.)).rgb*.5; } c/=16.; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th*2.2,l); c=min(c,vec3(8.)); } gl_FragColor=vec4(c,1.); }', { t: t(), px: px(), th: { value: 0 } });
    this.mUp = mat('uniform sampler2D t,t2; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture2D(t,v+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(c/16.*.9+texture2D(t2,v).rgb,1.); }', { t: t(), t2: t(), px: px() });
    this.mDof = mat('uniform sampler2D t; uniform vec2 px; uniform vec4 F; float coc(float z){ return clamp(max((F.x-z)/F.y,(z-F.z)/F.w),0.,1.); } void main(){ vec4 a=texture2D(t,v); float c0=coc(a.a); vec3 s=a.rgb; float w=1.; for(int i=1;i<22;i++){ float r=sqrt(float(i)/22.); float an=float(i)*2.39996; vec2 o=vec2(cos(an),sin(an))*r*px*5.5; vec4 q=texture2D(t,v+o*max(c0,.35)); float k=coc(q.a); float m=q.a>a.a?c0:k; m=max(m,.0)*(1.+max(q.r,max(q.g,q.b))*.35); s+=min(q.rgb,12.)*m; w+=m; } gl_FragColor=vec4(s/w,c0); }', { t: t(), px: px(), F: { value: new THREE.Vector4(3.4, 2.4, 60, 170) } });
    this.mOut = mat(`uniform sampler2D t,tB,tF; uniform float uB,uDof,uSp,uT,uEx,uVig,uFlash,uSat; uniform vec3 uG; uniform vec2 uC,uAsp;
      float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      vec3 neu(vec3 c){ float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.72) return c; float d=1.-.72; float np=1.-d*d/(p+d-.72); c*=np/p; float g=1.-1./(.15*(p-np)+1.); return mix(c,vec3(np),g); }
      vec3 pic(vec2 q){ vec3 a=min(texture2D(t,q).rgb,40.); if(!(a.r>=0.&&a.g>=0.&&a.b>=0.)) a=vec3(0.); if(uDof>.5){ vec4 b=texture2D(tF,q); a=mix(a,b.rgb,smoothstep(.02,.45,b.a)); } return a; }
      void main(){ vec2 d=v-uC; float R=length(d*uAsp); vec3 c; if(uSp>.02){ c=vec3(0.); float j=h21(gl_FragCoord.xy+uT); float w=0.; float am=uSp*.05*smoothstep(.2,.85,R); for(int i=0;i<9;i++){ float f=(float(i)+j)/9.; float k=1.-f*.4; c+=pic(v-d*am*f)*k; w+=k; } c/=w; } else c=pic(v);
      c+=texture2D(tB,v).rgb*uB; 
      if(uSp>.05){ float a=atan(d.y*uAsp.y,d.x*uAsp.x); float n=h21(vec2(floor(a*70.),floor(uT*19.))); float l=step(.93,n)*smoothstep(.52,1.05,R+.16*h21(vec2(n,3.)))*(1.-abs(fract(a*70.)-.5)*2.); c+=vec3(1.,.97,.9)*l*uSp*.5; }
      c*=uEx*(1.-uVig*smoothstep(.35,1.15,R)); c+=uFlash; c=neu(max(c,0.)); float L=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(L),c,uSat); c=pow(max(c,0.),1./uG)*1.; c=mix(c,c*c*(3.-2.*c),.18);
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(uT)*91.)-.5)*.018; gl_FragColor=vec4(c,1.); }`,
      { t: t(), tB: t(), tF: t(), uB: { value: 0.5 }, uDof: { value: 1 }, uSp: { value: 0 }, uT: { value: 0 }, uEx: { value: 1 }, uVig: { value: 0.34 }, uFlash: { value: 0 }, uSat: { value: 1.1 }, uG: { value: new THREE.Vector3(1, 1, 1) }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uAsp: { value: new THREE.Vector2(1, 1) } });
  }
  size(w, h, views = 1) {
    const k = `${w}x${h}x${views}${this.q.msaa}`; if (k === this.k) return; this.k = k; this.free(); this.w = w; this.h = h;
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.main = new THREE.WebGLRenderTarget(w, h, { ...HF, depthBuffer: true, depthTexture: depth, samples: this.q.msaa });
    const H = (n) => new THREE.WebGLRenderTarget(Math.max(2, w >> n), Math.max(2, h >> n), HF); this.half = Array.from({ length: views }, () => [H(1), H(1)]); this.flip = Array(views).fill(0); this.dn = [H(2), H(3), H(4), H(5), H(6)]; this.up = [H(2), H(3), H(4), H(5)]; this.dof = H(1);
  }
  free() { for (const t of [this.main, ...(this.half ?? []).flat(), ...(this.dn ?? []), ...(this.up ?? []), this.dof]) { t?.depthTexture?.dispose(); t?.dispose(); } }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  // vp: where on the canvas this view goes, in canvas pixels
  render(scene, cam, o, vp, n = 0) {
    const r = this.r, q = this.q, f = this.flip[n], prev = this.half[n][f], cur = this.half[n][1 - f]; this.flip[n] = 1 - f;
    U.tPrev.value = prev.texture; U.uRefl.value = q.refl && this.primed?.[n] ? 1 : 0; U.uProj.value.copy(cam.projectionMatrix); (this.primed ??= [])[n] = 1;
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    const h = this.mHalf.uniforms; h.t.value = this.main.texture; h.tD.value = this.main.depthTexture; h.px.value.set(1 / this.w, 1 / this.h); h.nf.value.set(cam.near, cam.far); this.pass(this.mHalf, cur);
    let src = cur; const d = this.mDown.uniforms; for (let i = 0; i < this.dn.length; i++) { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.th.value = i ? 0 : 1.0; this.pass(this.mDown, this.dn[i]); src = this.dn[i]; }
    const u = this.mUp.uniforms; for (let i = this.up.length - 1; i >= 0; i--) { u.t.value = src.texture; u.t2.value = this.dn[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    if (q.dof) { const D = this.mDof.uniforms; D.t.value = cur.texture; D.px.value.set(1 / this.dof.width, 1 / this.dof.height).multiplyScalar(this.h / 900 * 1.15); D.F.value.set(...(o.focus ?? [3.4, 2.4, 60, 170])); this.pass(this.mDof, this.dof); }
    const x = this.mOut.uniforms; x.t.value = this.main.texture; x.tB.value = src.texture; x.tF.value = this.dof.texture; x.uDof.value = q.dof ? 1 : 0; x.uB.value = o.bloom ?? 0.3; x.uSp.value = o.speed ?? 0; x.uT.value = o.t % 100; x.uEx.value = o.exposure ?? 1; x.uFlash.value = o.flash ?? 0; x.uG.value.set(...(o.grade ?? [1, 1, 1])); x.uC.value.set(0.5, o.vy ?? 0.52); x.uSat.value = o.sat ?? 1.1; const a = this.w / this.h; x.uAsp.value.set(Math.min(1.6, Math.max(1, a)), Math.max(1, 1 / a));
    r.setRenderTarget(null); r.setViewport(vp[0], vp[1], vp[2], vp[3]); r.setScissor(vp[0], vp[1], vp[2], vp[3]); r.setScissorTest(true); this.quad.material = this.mOut; r.render(this.sc, this.cam); r.setScissorTest(false);
  }
}
