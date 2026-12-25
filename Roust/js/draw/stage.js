// The space around the drawing: sky, glossy floor with paint and ripples, and the light pass.
// Everything here is quiet at amp 0 and driven by the colours the player has taken.
import * as THREE from 'three';
import { shared } from './pen.js?v=4';
const N = 6, PAINT_R = 34,  vecs = () => Array.from({ length: N }, () => new THREE.Vector3(1, 1, 1));
export class Stage {
  constructor(renderer, scene, calm) {
    this.r = renderer; this.calm = calm; this.u = { ...shared, pal: { value: vecs() }, pn: { value: 0 }, hero: { value: new THREE.Vector3() }, rip: { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 99, 0)) }, ripc: { value: vecs() }, R: { value: 25 }, sides: { value: 0 }, grid: { value: 0 } }; this.ri = 0;
    const PAL = `uniform vec3 pal[${N}]; uniform float pn,t,amp; vec3 pick(float x){ if(pn<.5)return vec3(1.); float q=mod(x,1.)*pn,i=floor(q),f=smoothstep(.2,.8,q-i); vec3 a=pal[0],b=pal[0]; for(int k=0;k<${N};k++){ if(float(k)==i)a=pal[k]; if(float(k)==mod(i+1.,pn))b=pal[k]; } return mix(a,b,f)*(1.-2.8*f*(1.-f)); }`; // dips dark between colours: a straight blend of red and purple would read as danger pink
    // sky: black, one hairline of light on the horizon, one ring. Pills set it moving.
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: PAL + `uniform float sides; varying vec3 d; void main(){ vec3 n=normalize(d); float h=n.y, a=atan(n.x,-n.z); vec3 c=vec3(.012,.013,.017)+vec3(.05,.053,.065)*exp(-abs(h)*9.);
        vec3 m=normalize(vec3(.32,.34,-1.)); float r=acos(clamp(dot(n,m),-1.,1.)); if(sides>2.5){ vec3 rt=normalize(cross(vec3(0.,1.,0.),m)),up=cross(m,rt); float an=atan(dot(n,rt),dot(n,up))+t*.03*(1.+amp),sg=6.28318/sides; r*=cos(mod(an,sg)-sg*.5)*1.18; } float w=.0035+amp*.004; c+=mix(vec3(.75),pick(r*3.+t*.05),min(1.,pn))*smoothstep(w,0.,abs(r-.21));
        for(int i=1;i<5;i++){ float fi=float(i); c+=pick(fi*.21+t*.06)*smoothstep(.006,0.,abs(r-.21-fi*(.05+.02*sin(t*.7+fi))*amp*2.))*smoothstep(fi*.18-.1,fi*.18+.1,amp)*.8; }
        float wave=sin(a*3.+t*.25+sin(h*7.-t*.3)*2.)*.5+.5, band=smoothstep(.55,.0,abs(h-.18-.12*sin(a*2.-t*.2)))*wave; c+=pick(a*.35+h*1.3+t*.04)*band*amp*amp*.38; gl_FragColor=vec4(c,1.); }` })); sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky); this.sky = sky;
    // paint that stays on the floor
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 1024; this.cx = this.cv.getContext('2d'); this.tex = new THREE.CanvasTexture(this.cv); this.tex.flipY = false; this.u.paint = { value: this.tex }; this.wipe();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: PAL + `uniform float R,grid; uniform sampler2D paint; uniform vec3 hero,ripc[${N}]; uniform vec4 rip[${N}]; varying vec3 w;
      void main(){ vec2 p=w.xz; float l=length(p), dist=length(w-cameraPosition), aa=fwidth(l)+.0001, in_=smoothstep(R,R-aa*1.5,l), hd=length(p-hero.xz); vec3 c=vec3(0.);
        vec2 g=abs(fract(p/2.)-.5)*2.; float fw=fwidth(p.x)+fwidth(p.y); float dot_=smoothstep(.035+fw*.8,.02,length(g)); if(grid>.5){ vec2 q=grid<1.5?p/2.:grid<2.5?vec2(l/2.,.5):grid<3.5?vec2((p.x+p.y)/2.8,(p.x-p.y)/2.8):vec2(p.x/1.6,.5); vec2 e=abs(fract(q)-.5)*2.; float w=.03+fw*.6; e=smoothstep(w,w*.3,1.-e); dot_=max(e.x,grid>1.5&&(grid<2.5||grid>3.5)?0.:e.y)*.42*smoothstep(1.2,.3,fw); } c+=vec3(.42)*dot_*in_*smoothstep(34.,6.,dist)*(1.-amp*.4);
        c+=vec3(.95)*smoothstep(.045+aa,.02,abs(l-R)); c+=vec3(.03)*in_*exp(-hd*.22);
        vec4 pt=texture2D(paint,p/68.+.5); float sheen=.75+.35*sin(p.x*2.1+p.y*1.7+t*1.4)*amp; c+=pt.rgb*in_*sheen*(.34+amp*.12);
        float q=hd*.55-t*.9, ring=smoothstep(.10,.0,abs(fract(q)-.5)-.02); c+=pick(hd*.09-t*.12)*ring*exp(-hd*.24)*amp*1.15*in_; float fl=sin(p.x*.35+t*.4)+sin(p.y*.31-t*.33+p.x*.12); c+=pick(fl*.2+t*.03)*smoothstep(.12,0.,abs(fract(fl*1.4)-.5))*amp*amp*.22*in_;
        for(int i=0;i<${N};i++){ vec4 r=rip[i]; float d=length(p-r.xy), k=r.z; if(k<1.2){ float s=r.w*(1.-pow(1.-min(1.,k*1.1),3.)); c+=ripc[i]*smoothstep(.12+k*.2,0.,abs(d-s))*(1.-k/1.2)*.9; } }
        c/=max(1.,max(c.r,max(c.g,c.b))/.62); gl_FragColor=vec4(c*smoothstep(80.,26.,dist),1.); }` })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.012; floor.renderOrder = 2; scene.add(floor);
    // light pass
    const quad = new THREE.PlaneGeometry(2, 2), mk = (f, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: f });
    this.ps = new THREE.Scene(); this.pq = new THREE.Mesh(quad); this.pq.frustumCulled = false; this.ps.add(this.pq); this.pc = new THREE.Camera(); const tx = () => ({ value: null });
    this.bright = mk(`uniform sampler2D a; varying vec2 v; void main(){ vec3 c=texture2D(a,v).rgb; float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.35,.9,m),1.); }`, { a: tx() });
    this.blur = mk(`uniform sampler2D a; uniform vec2 d; varying vec2 v; void main(){ vec3 c=texture2D(a,v).rgb*.227; c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316; c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { a: tx(), d: { value: new THREE.Vector2() } });
    // echoes: each frame leaves a dimmer, larger copy of itself behind. Danger is never echoed.
    this.echo = mk(PAL + `uniform sampler2D a,b; uniform vec2 c; varying vec2 v; void main(){ vec3 o=texture2D(b,(v-c)*.982+c).rgb, n=texture2D(a,v).rgb; float m=max(o.r,max(o.g,o.b)); o=mix(o,pick(m*.6+t*.15)*m,.05)*(.9+.05*amp)-.004; float pink=smoothstep(.35,.1,distance(n/max(.001,max(n.r,max(n.g,n.b))),vec3(1.,.18,.56))); gl_FragColor=vec4(max(max(o,0.),n*(1.-pink)*.8),1.); }`, { a: tx(), b: tx(), c: { value: new THREE.Vector2(.5, .5) }, pal: this.u.pal, pn: this.u.pn, t: shared.t, amp: shared.amp });
    this.comp = mk(`uniform sampler2D a,b1,b2,e; uniform float amp,slow,hit; varying vec2 v; void main(){ vec2 q=(v-.5)*(amp*.0035+hit*.012)*dot(v-.5,v-.5)*4.; vec3 s=vec3(texture2D(a,v+q).r,texture2D(a,v).g,texture2D(a,v-q).b); float l=max(s.r,max(s.g,s.b));
      vec3 c=s+texture2D(b1,v).rgb*(.16+amp*.55)+texture2D(b2,v).rgb*(.14+amp*.75)+texture2D(e,v).rgb*(1.-min(1.,l*1.4))*amp*.42; float top=max(c.r,max(c.g,c.b)); if(top>1.)c=mix(c/top,vec3(1.),min(.35,(top-1.)*.12)); float g=dot(c,vec3(.3,.5,.2)); c=mix(c,vec3(g*.75,g*.95,g*1.5),slow*.55); c*=1.-dot(v-.5,v-.5)*.55; gl_FragColor=vec4(c,1.); }`, { a: tx(), b1: tx(), b2: tx(), e: tx(), amp: shared.amp, slow: { value: 0 }, hit: { value: 0 } });
  }
  wipe() { this.cx.fillStyle = '#000'; this.cx.fillRect(0, 0, 1024, 1024); this.tex.needsUpdate = true; }
  paint(x, z, cols, dx = 0, dz = 0, big = 1) {
    const c = this.cx, k = 512 / PAINT_R, X = 512 + x * k, Z = 512 + z * k, css = q => `rgb(${q.map(v => Math.round(v * 255))})`; 
    for (let i = 0; i < 22 * big; i++) { const a = Math.random() * 6.283, far = Math.random() ** 2, r = (0.3 + far * 2.6) * k * big; c.globalAlpha = 0.85 - far * 0.35; c.fillStyle = css(cols[i % cols.length]); c.beginPath(); const s = (1 - far) * 20 * big + 2; c.ellipse(X + Math.cos(a) * r * 0.6 + dx * far * 95 * big, Z + Math.sin(a) * r * 0.6 + dz * far * 95 * big, s * (1 + far * 1.5), s * 0.6, Math.atan2(dz, dx) + (dx || dz ? 0 : a), 0, 6.283); c.fill(); }
    c.globalAlpha = 1; this.tex.needsUpdate = true;
  }
  // Old paint dries back, so the floor never fills up and danger marks stay readable.
  dry() { const c = this.cx; c.globalAlpha = 0.06; c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024); c.globalAlpha = 1; this.tex.needsUpdate = true; }
  ripple(x, z, size, col) { const i = this.ri++ % N; this.u.rip.value[i].set(x, z, 0, size); this.u.ripc.value[i].fromArray(col); }
  palette(cols) { this.u.pn.value = cols.length; cols.forEach((c, i) => this.u.pal.value[i].fromArray(c)); }
  // Each room pill leaves the sky a new shape and the floor a new pattern.
  room(sim) { const q = sim.taken.filter(v => v.scopes.includes('room')).at(-1); this.u.R.value = sim.room.radius; const n = (q?.seed || 0) + (sim.floor ? sim.floor.n - 1 : 0), special = { treasure: 2, shop: 1, secret: 3, boss: 2 }[sim.here?.type]; this.u.sides.value = [0, 3, 4, 5, 6, 8][n % 6]; this.u.grid.value = special ?? n % 5; }
  size(w, h) {
    for (const k of ['rt', 'h1', 'h2', 'q1', 'q2', 'e1', 'e2']) this[k]?.dispose(); const rt = (s, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w / s | 0), Math.max(2, h / s | 0), { depthBuffer: false, ...o });
    this.rt = rt(1, { depthBuffer: true, samples: 4 }); this.h1 = rt(4); this.h2 = rt(4); this.q1 = rt(12); this.q2 = rt(12); this.e1 = rt(3); this.e2 = rt(3);
  }
  pass(m, to, set = {}) { for (const k in set) m.uniforms[k].value = set[k]; this.pq.material = m; this.r.setRenderTarget(to); this.r.render(this.ps, this.pc); }
  render(scene, camera, dt, { slow = 0, hit = 0, centre = null } = {}) {
    for (const r of this.u.rip.value) r.z += dt; this.sky.position.copy(camera.position); const B = this.blur, d = B.uniforms.d.value, w = this.rt.width, h = this.rt.height;
    this.r.setRenderTarget(this.rt); this.r.render(scene, camera); this.pass(this.bright, this.h1, { a: this.rt.texture });
    const bl = (src, x, y, s) => { d.set(s / w, 0); this.pass(B, x, { a: src.texture }); d.set(0, s / h); this.pass(B, y, { a: x.texture }); }; bl(this.h1, this.h2, this.h1, 4); bl(this.h1, this.q2, this.q1, 12); bl(this.q1, this.q2, this.q1, 24);
    if (!this.calm && shared.amp.value > 0.01) { if (centre) this.echo.uniforms.c.value.copy(centre); this.pass(this.echo, this.e2, { a: this.h1.texture, b: this.e1.texture }); [this.e1, this.e2] = [this.e2, this.e1]; }
    this.pass(this.comp, null, { a: this.rt.texture, b1: this.h1.texture, b2: this.q1.texture, e: this.e1.texture, slow, hit });
  }
}
