// The space around the drawing: sky, glossy floor with paint and ripples, and the light pass.
// Everything here is quiet at amp 0 and driven by the colours the player has taken.
import * as THREE from 'three';
import { shared, LAND } from './pen.js?v=19';
import { Land } from '../core/land.js?v=19';
import { lookOf } from './abstract.js?v=19';
import { Nature, setLand } from './nature.js?v=19';
const N = 6, PAINT_R = 34,  vecs = () => Array.from({ length: N }, () => new THREE.Vector3(1, 1, 1));
export class Stage {
  constructor(renderer, scene, calm, few) {
    this.r = renderer; this.calm = calm; this.few = few; this.u = { ...shared, pal: { value: vecs() }, pn: { value: 0 }, hero: { value: new THREE.Vector3() }, rip: { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 99, 0)) }, ripc: { value: vecs() }, R: { value: 25 }, sides: { value: 0 }, grid: { value: 0 }, kind: { value: 0 }, cover: { value: 0 }, motes: { value: 0 }, form: { value: 0 }, grow: { value: 999 }, day: { value: 0 }, mood: { value: 0 }, look: { value: 0 }, rs: { value: -99 }, ab: { value: new THREE.Vector4() }, bands: { value: 0 } }; this.ri = 0;
    const PAL = `uniform vec3 pal[${N}]; uniform float pn,t,amp; vec3 pick(float x){ if(pn<.5)return vec3(1.); float q=mod(x,1.)*pn,i=floor(q),f=smoothstep(.2,.8,q-i); vec3 a=pal[0],b=pal[0]; for(int k=0;k<${N};k++){ if(float(k)==i)a=pal[k]; if(float(k)==mod(i+1.,pn))b=pal[k]; } return mix(a,b,f)*(1.-2.8*f*(1.-f)); }`; // dips dark between colours: a straight blend of red and purple would read as danger pink
    // sky: black, one hairline of light on the horizon, one ring. Pills set it moving.
    const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: PAL + `uniform float sides,day,mood; varying vec3 d; void main(){ vec3 n=normalize(d); float h=n.y, a=atan(n.x,-n.z); vec3 c=vec3(.012,.013,.017)+vec3(.05,.053,.065)*exp(-abs(h)*9.);
        vec3 m=normalize(vec3(.32,.34,-1.)); float r=acos(clamp(dot(n,m),-1.,1.)); if(sides>2.5){ vec3 rt=normalize(cross(vec3(0.,1.,0.),m)),up=cross(m,rt); float an=atan(dot(n,rt),dot(n,up))+t*.03*(1.+amp),sg=6.28318/sides; r*=cos(mod(an,sg)-sg*.5)*1.18; } float w=.0035+amp*.004; c+=mix(vec3(.75),pick(r*3.+t*.05),min(1.,pn))*smoothstep(w,0.,abs(r-.21));
        for(int i=1;i<5;i++){ float fi=float(i); c+=pick(fi*.21+t*.06)*smoothstep(.006,0.,abs(r-.21-fi*(.05+.02*sin(t*.7+fi))*amp*2.))*smoothstep(fi*.18-.1,fi*.18+.1,amp)*.8; }
        float wave=sin(a*3.+t*.25+sin(h*7.-t*.3)*2.)*.5+.5, band=smoothstep(.55,.0,abs(h-.18-.12*sin(a*2.-t*.2)))*wave; c+=pick(a*.3183099+h*1.3+t*.04)*band*amp*amp*.38;
        if(day>.01){ float up=max(0.,h); vec3 s=mix(vec3(.98,.55,.25),vec3(.16,.46,.62),smoothstep(0.,.32,up)); s=mix(s,vec3(.12,.10,.34),smoothstep(.22,.85,up)); if(mood>.5){ vec3 q=mood<1.5?mix(vec3(.95,.62,.42),mix(vec3(.45,.22,.62),vec3(.07,.06,.26),smoothstep(.25,.8,up)),smoothstep(0.,.3,up)):mix(vec3(.86,.50,.50),mix(vec3(.26,.40,.78),vec3(.07,.12,.44),smoothstep(.2,.8,up)),smoothstep(-.02,.24,up)); s=q; } float cl=sin(a*2.+t*.05+sin(h*9.+a*3.)*1.3)*.5+.5; s+=vec3(.9,.62,.42)*smoothstep(.55,1.,cl)*smoothstep(.42,.05,up)*smoothstep(.0,.06,up)*.3; s+=vec3(1.,.8,.5)*(smoothstep(.215,.205,r)*.75+exp(-r*4.5)*.55); c=mix(c,s*.82+c*.12,day); } gl_FragColor=vec4(c,1.); }` })); sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky); this.sky = sky;
    // paint that stays on the floor
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 1024; this.cx = this.cv.getContext('2d'); this.tex = new THREE.CanvasTexture(this.cv); this.tex.flipY = false; this.u.paint = { value: this.tex }; this.wipe();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260, 200, 200), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: LAND + 'varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.); p.y+=ground(p.xz); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: PAL + LAND + `uniform float R,grid,kind,grow,day,mood; uniform sampler2D paint; uniform vec3 hero,ripc[${N}]; uniform vec4 rip[${N}]; varying vec3 w;
      void main(){ vec2 p=w.xz; float l=length(p), dist=length(w-cameraPosition), aa=fwidth(l)+.0001, in_=smoothstep(R,R-aa*1.5,l), hd=length(p-hero.xz); vec3 c=vec3(0.);
        vec2 g=abs(fract(p/2.)-.5)*2.; float fw=fwidth(p.x)+fwidth(p.y); float dot_=smoothstep(.035+fw*.8,.02,length(g)); if(grid>.5){ vec2 q=grid<1.5?p/2.:grid<2.5?vec2(l/2.,.5):grid<3.5?vec2((p.x+p.y)/2.8,(p.x-p.y)/2.8):vec2(p.x/1.6,.5); vec2 e=abs(fract(q)-.5)*2.; float w=.03+fw*.6; e=smoothstep(w,w*.3,1.-e); dot_=max(e.x,grid>1.5&&(grid<2.5||grid>3.5)?0.:e.y)*.42*smoothstep(1.2,.3,fw); } c+=vec3(.42)*dot_*in_*smoothstep(34.,6.,dist)*(1.-amp*.4);
        c+=vec3(.95)*smoothstep(.045+aa,.02,abs(l-R)); c+=vec3(.03)*in_*exp(-hd*.22);
        vec4 pt=texture2D(paint,p/68.+.5); float sheen=.75+.35*sin(p.x*2.1+p.y*1.7+t*1.4)*amp; c+=pt.rgb*in_*sheen*(.34+amp*.12);
        float q=hd*.55-t*.9, ring=smoothstep(.10,.0,abs(fract(q)-.5)-.02); c+=pick(hd*.09-t*.12)*ring*exp(-hd*.24)*amp*1.15*in_; float fl=sin(p.x*.35+t*.4)+sin(p.y*.31-t*.33+p.x*.12); c+=pick(fl*.2+t*.03)*smoothstep(.12,0.,abs(fract(fl*1.4)-.5))*amp*amp*.22*in_;
        for(int i=0;i<${N};i++){ vec4 r=rip[i]; float d=length(p-r.xy), k=r.z; if(k<1.2){ float s=r.w*(1.-pow(1.-min(1.,k*1.1),3.)); c+=ripc[i]*smoothstep(.12+k*.2,0.,abs(d-s))*(1.-k/1.2)*.9; } }
        c/=max(1.,max(c.r,max(c.g,c.b))/.62); if(warp<.5){ gl_FragColor=vec4(c*smoothstep(80.,26.,dist),1.); return; }
        // land: soft light, colour by height, and glowing contour lines, the way a distance field looks
        float E=.9+smoothstep(20.,90.,dist)*1.1,h1=ground(p-vec2(E,0.)),h2=ground(p+vec2(E,0.)),h3=ground(p-vec2(0.,E)),h4=ground(p+vec2(0.,E)),hh=(h1+h2+h3+h4)*.25; vec3 n=normalize(vec3(h1-h2,2.*E,h3-h4)); float lit=max(0.,dot(n,normalize(vec3(-.5,.62,.4)))),on=min(1.,pn)*smoothstep(grow,grow-6.,l),slope=1.-n.y;
        vec3 tone=mix(vec3(.72),pick(hh*.045+p.x*.004+slope*.35+kind*.17),on),alt=mix(vec3(.62),pick(hh*.045+.33+kind*.17),on); float A=.45+amp*.55; vec3 b=vec3(.016,.017,.021)+tone*(lit*lit*(.2+.36*A*on+day*.3)+.025+day*.1);
        float cv=hh/.9,cw=fwidth(cv)+.001,iso=smoothstep(cw*1.5+.03,.0,abs(fract(cv-.5)-.5))*smoothstep(1.1,.25,cw); b+=alt*iso*(.10+.26*A*on)*(kind>6.5&&kind<7.5?.4:1.);
        if(kind>6.5&&kind<7.5){ float low=smoothstep(.12,.0,hh); vec2 q=p*.7; float s1=sin(q.x*1.3+t*.9+sin(q.y*1.7-t*.6)*1.4)+sin(q.y*1.1-t*.7+sin(q.x*.9+t*.4)*1.7); float gl=smoothstep(.13+fwidth(s1),.0,abs(s1)); b=mix(b,tone*.07+alt*gl*(.16+.4*A)*smoothstep(60.,12.,dist)+c*.0,low); float sh=smoothstep(.1,.0,abs(hh-.14-.05*sin(t*1.3+l)))*.5; b+=vec3(.6,.7,.75)*sh; }
        if(kind<1.5){ float rp=sin(dot(p,vec2(2.2,1.4))+sin(p.y*.7)*1.6+hh*5.); b+=tone*smoothstep(.75,1.,rp)*.10*smoothstep(26.,6.,dist); }
        if(kind>8.5&&kind<9.5){ float w=max(0.,dot(n,normalize(vec3(-.35,.75,.5)))); b=mix(vec3(.20,.15,.42),vec3(.86,.70,.68),smoothstep(.45,1.,w)*.6+smoothstep(6.,18.,hh)*.4); b+=vec3(.9,.40,.30)*pow(1.-abs(n.y),2.)*.2; c=vec3(0.); }
        if(kind>9.5&&kind<10.5&&hh<-24.){ vec2 q=p-vec2(0.,t*5.5); float g=sin(q.x*.05+sin(q.y*.04)*1.7)*2.+sin(q.y*.07+sin(q.x*.06)*1.3)*2.+sin(q.x*.17+q.y*.13)*.6,gw=fwidth(g*1.6)+.001; vec3 k=pick(g*.09+.1); b=k*(.10+.05*g*.2)+k*smoothstep(gw*1.6+.03,0.,abs(fract(g*1.6)-.5)-.44+.44)*.35; b+=k*smoothstep(.2,0.,abs(sin(q.x*.03+cos(q.y*.025)*2.))-.02)*.5; c=vec3(0.); }
        float edge=smoothstep(3.5,0.,abs(l-grow))*step(l,grow+2.); b+=mix(tone,vec3(1.),.5)*edge*.9; b/=max(1.,max(b.r,max(b.g,b.b))/(kind>8.5&&kind<9.5?.94:.6));
        vec3 fog=mix(vec3(.03,.032,.04)+tone*.05*A*on,mood<.5?vec3(.62,.38,.24):mood<1.5?vec3(.62,.40,.34):vec3(.70,.42,.52),day); gl_FragColor=vec4(mix(b+c*(1.-.5*min(1.,max(b.r,max(b.g,b.b)))),fog,max(smoothstep(45.,128.,dist),kind>9.5&&kind<10.5&&hh<-20.?smoothstep(52.,92.,l):0.)),1.); }` })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.012; floor.renderOrder = 2; floor.frustumCulled = false; scene.add(floor); this.floor = floor; this.nature = new Nature(scene, this.u, PAL, few);
    // light pass
    const quad = new THREE.PlaneGeometry(2, 2), mk = (f, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: f });
    this.ps = new THREE.Scene(); this.pq = new THREE.Mesh(quad); this.pq.frustumCulled = false; this.ps.add(this.pq); this.pc = new THREE.Camera(); const tx = () => ({ value: null });
    this.bright = mk(`uniform sampler2D a; uniform float lo; varying vec2 v; void main(){ vec3 c=texture2D(a,v).rgb; if(!(c.r<50.&&c.g<50.&&c.b<50.&&c.r>-1.&&c.g>-1.&&c.b>-1.))c=vec3(0.); float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(lo,max(.9,lo+.3),m),1.); }`, { a: tx(), lo: { value: .35 } });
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
  // Puts the right land under the room, or the slide above endless hills.
  setting(sim) {
    const N = this.nature, u = this.u, ride = sim.ride, L = ride?.fly ? (this.sea ||= new Land('clouds', 77, 72)) : ride ? (this.under ||= new Land('meadow', 4242, 72)) : sim.land, big = ride || sim.here?.type === 'wonder'; this.land = L; setLand(L); u.kind.value = L.index; u.cover.value = L.cover; u.motes.value = ride ? 6 : L.motes; u.mood.value = ride?.fly ? 2 : L.kind === 'giant' ? 1 : 0; u.look.value = 0; u.form.value = big ? L.form : 6; const A = this.abs = lookOf(L, sim.here?.seed || L.seed || 1, big); u.ab.value.set(A.curl, A.pattern, A.sky, A.tint); u.bands.value = A.bands; u.grow.value = sim.here?.type === 'wonder' ? 0 : 999; if (big || sim.here?.type === 'climb') u.R.value = 999; this.dawn = big ? 1 : 0;
    const m = this.floor.material, solid = !L.flat; m.transparent = !solid; m.depthWrite = solid; m.blending = solid ? THREE.NormalBlending : THREE.AdditiveBlending; N.grass.visible = L.cover > 0; N.motes.visible = L.motes > 0 || !!ride; N.forms.visible = this.forms !== false && !ride; N.ride(ride); if (!ride) N.place(L, sim.here?.seed || L.seed || 1, big, this.abs.curl);
  }
  // Each room pill leaves the sky a new shape and the floor a new pattern.
  room(sim) { const q = sim.taken.filter(v => v.scopes.includes('room')).at(-1); this.u.R.value = sim.room.radius; const n = (q?.seed || 0) + (sim.floor ? sim.floor.n - 1 : 0), special = { treasure: 2, shop: 1, secret: 3, boss: 2 }[sim.here?.type]; this.u.sides.value = [0, 3, 4, 5, 6, 8][n % 6]; this.u.grid.value = special ?? n % 5; this.setting(sim); }
  size(w, h) {
    for (const k of ['rt', 'h1', 'h2', 'q1', 'q2', 'e1', 'e2']) this[k]?.dispose(); const rt = (s, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w / s | 0), Math.max(2, h / s | 0), { depthBuffer: false, ...o });
    this.rt = rt(1, { depthBuffer: true, samples: this.few || this.quality < 0.8 ? 2 : 4 }); this.h1 = rt(4); this.h2 = rt(4); this.q1 = rt(12); this.q2 = rt(12); this.e1 = rt(3); this.e2 = rt(3);
  }
  pass(m, to, set = {}) { for (const k in set) m.uniforms[k].value = set[k]; this.pq.material = m; this.r.setRenderTarget(to); this.r.render(this.ps, this.pc); }
  // A slow device gives up the horizon shapes first, then grass.
  tick(camera, dt) {
    for (const r of this.u.rip.value) r.z += dt; this.u.grow.value += dt * (6 + this.u.grow.value * 0.75); const H = this.u.hero.value; this.floor.position.set(Math.round(H.x / 2.6) * 2.6, 0.012, Math.round(H.z / 2.6) * 2.6); this.u.day.value += ((this.dawn || 0) - this.u.day.value) * Math.min(1, dt * 1.1); if (!this.dawn && this.u.day.value > 0.3) this.u.day.value = 0; if (this.quality < (this.few ? 0.9 : 0.6)) this.nature.forms.visible = false; this.nature.grass.geometry.instanceCount = Math.floor(this.nature.N * Math.min(1, this.quality || 1)); this.sky.position.copy(camera.position); 
  }
  // What shines, spread twice, and the echoes. Both looks share it.
  light(dt, centre, lo) {
    const B = this.blur, d = B.uniforms.d.value, w = this.rt.width, h = this.rt.height; this.pass(this.bright, this.h1, { a: this.rt.texture, lo });
    const bl = (src, x, y, s) => { d.set(s / w, 0); this.pass(B, x, { a: src.texture }); d.set(0, s / h); this.pass(B, y, { a: x.texture }); }; bl(this.h1, this.h2, this.h1, 4); bl(this.h1, this.q2, this.q1, 12); bl(this.q1, this.q2, this.q1, 24);
    if (!this.calm && shared.amp.value > 0.01) { if (centre) this.echo.uniforms.c.value.copy(centre); this.pass(this.echo, this.e2, { a: this.h1.texture, b: this.e1.texture }); [this.e1, this.e2] = [this.e2, this.e1]; }
  }
  render(scene, camera, dt, { slow = 0, hit = 0, centre = null } = {}) {
    this.tick(camera, dt); this.r.setRenderTarget(this.rt); this.r.render(scene, camera); this.light(dt, centre, .35);
    this.pass(this.comp, null, { a: this.rt.texture, b1: this.h1.texture, b2: this.q1.texture, e: this.e1.texture, slow, hit });
  }
}
