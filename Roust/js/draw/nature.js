// Living things around the room: swaying grass, drifting particles, big soft forms, the water slide.
// All of it is placed by the graphics card and follows the player, so a field never ends.
import * as THREE from 'three';
import { GRID } from '../core/land.js?v=5';
import { PIPE } from '../core/ride.js?v=5';
import { shared, LAND } from './pen.js?v=5';
const blank = new THREE.DataTexture(new Uint16Array(1), 1, 1, THREE.RedFormat, THREE.HalfFloatType); blank.needsUpdate = true;
shared.land.value = blank;
export function setLand(land) {
  if (shared.land.value !== blank) shared.land.value.dispose(); shared.land.value = blank; shared.warp.value = land.flat ? 0 : 1; if (land.flat) return;
  const d = new Uint16Array(land.grid.length); for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(land.grid[i]);
  const x = new THREE.DataTexture(d, GRID.SIZE, GRID.SIZE, THREE.RedFormat, THREE.HalfFloatType); x.minFilter = x.magFilter = THREE.LinearFilter; x.wrapS = x.wrapT = THREE.MirroredRepeatWrapping; x.needsUpdate = true; shared.land.value = x;
}
const WIND = 'float wind(vec2 p){ return sin(dot(p,vec2(.16,.11))-t*1.7)*.6+sin(dot(p,vec2(-.07,.31))-t*2.6)*.28+sin(p.x*.9+p.y*.7-t*4.2)*.12; }';
export class Nature {
  constructor(scene, u, PAL, few) {
    this.u = u; const add = (g, m, o) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; q.visible = false; scene.add(q); return q; };
    // grass: a dense patch close by, a thin one further out
    const N = few ? 20000 : 52000, g = new THREE.InstancedBufferGeometry(), off = new Float32Array(N * 4); for (let i = 0; i < N; i++) { off[i * 4] = Math.random(); off[i * 4 + 1] = Math.random(); off[i * 4 + 2] = Math.random(); off[i * 4 + 3] = i % 2 ? 30 : 92; }
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.8, .4, 0, .8, .4, 0, -.45, .75, 0, .45, .75, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]); g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
    this.grass = add(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: PAL + LAND + `uniform vec3 hero; uniform float cover,grow,R,day; attribute vec4 off; varying vec3 vc; ` + WIND + `
      void main(){ float T=off.w,k=position.y; vec2 q=mod(off.xy*T-hero.xz,T)-.5*T; float e=length(q)/(T*.5); vec2 p=hero.xz+q; float G=length(p),born=smoothstep(grow,grow-7.,G),pop=1.+smoothstep(9.,2.,abs(grow-G-5.))*.8;
        float H=cover*(.55+off.z*.75)*smoothstep(1.,.8,e)*born*pop; vec2 a=p-hero.xz; float near=smoothstep(2.4,.3,length(a)); vec2 lean=vec2(.8,.55)*(wind(p)*.55+.35)*H+normalize(a+.001)*near*H*1.1;
        float w=(.02+.028*off.z)*(T>40.?2.3:1.)*(.6+cover*.5); vec3 rt=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]); vec3 P=vec3(p.x,ground(p),p.y)+rt*position.x*w; P.xz+=lean*k*k; P.y+=H*k*(1.-.3*near*k); 
        float gust=smoothstep(.15,.95,wind(p+vec2(6.))); vec3 c=pick(p.x*.011+p.y*.007+off.z*.16+gust*.12); c=mix(vec3(.42),c,min(1.,pn)); vc=c*(.08+day*.12+k*k*(.62+gust*.55+day*.3))+vec3(1.,.95,.8)*pow(k,6.)*gust*.25*min(1.,pn);
        vec4 v=viewMatrix*vec4(P,1.); vc=mix(vc*(smoothstep(62.,20.,-v.z)*.85+.15),vc+vec3(.28,.17,.08)*smoothstep(12.,60.,-v.z),day); gl_Position=H<.02?vec4(2.,2.,2.,1.):projectionMatrix*v; }`, fragmentShader: 'varying vec3 vc; void main(){ gl_FragColor=vec4(vc,1.); }' }), 3);
    // motes: sand, petals, embers, snow, bubbles. One cloud of points, five ways to move.
    const M = few ? 1500 : 3600, pg = new THREE.BufferGeometry(), s = new Float32Array(M * 3); for (let i = 0; i < s.length; i++) s[i] = Math.random(); pg.setAttribute('position', new THREE.BufferAttribute(s, 3));
    const mm = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: PAL + LAND + `uniform vec3 hero; uniform vec2 res; uniform float motes,grow,cover; varying vec3 vc; varying float soft;
      void main(){ vec3 q=position; float f=fract(q.x*91.7+q.y*37.3),T=52.,H=motes<1.5?3.5:15.; vec3 d=motes<1.5?vec3(9.,.0,5.):motes<2.5?vec3(2.4,-.35,1.6):motes<3.5?vec3(.4,1.5,.3):motes<4.5?vec3(-3.,-1.9,1.5):vec3(.3,.7,.2);
        vec3 p; p.xz=mod(q.xz*T+d.xz*t*(.6+f*.8)-hero.xz,T)-.5*T+hero.xz; float y=mod(q.y*H+d.y*t*(.6+f*.8),H); p.xz+=vec2(sin(t*(.7+f)+f*40.),cos(t*(.6+f)+f*23.))*.7; p.y=warp<.5&&motes>5.5?hero.y+(y-5.)*1.6:ground(p.xz)+y+.1;
        vec4 v=viewMatrix*vec4(p,1.); float z=-v.z; float tw=.55+.45*sin(t*(1.5+f*3.)+f*50.); vc=mix(vec3(.6),pick(f+t*.02),min(1.,pn))*tw*smoothstep(30.,12.,z)*smoothstep(1.,3.,z)*smoothstep(H,H*.7,y)*smoothstep(0.,.6,y)*(.35+amp*.6)*smoothstep(grow+2.,grow-8.,length(p.xz)); soft=motes<1.5?.2:.45;
        gl_Position=projectionMatrix*v; gl_PointSize=clamp((motes<1.5?.035:cover>.8?.13:.075)*(.5+f)*projectionMatrix[1][1]*res.y*.5/z,1.,26.); }`, fragmentShader: 'varying vec3 vc; varying float soft; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; gl_FragColor=vec4(vc*smoothstep(1.,soft,d),1.); }' });
    this.motes = new THREE.Points(pg, mm); this.motes.frustumCulled = false; this.motes.renderOrder = 6; this.motes.visible = false; scene.add(this.motes);
    // forms: solids with no polygons, only a distance. They melt, twist and breathe on the horizon.
    const fm = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, vertexShader: 'varying vec3 wp; varying vec3 o; varying float id,sc; attribute vec4 at; void main(){ wp=position*at.w+at.xyz; o=at.xyz; sc=at.w; id=float(gl_InstanceID); gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }',
      fragmentShader: PAL + `uniform mat4 projectionMatrix; uniform float form,grow,day; varying vec3 wp; varying vec3 o; varying float id,sc;
      float sm(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); } mat2 ro(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
      float map(vec3 p){ float T=t*.35+id*2.1; if(form<.5){ float d=length(p-vec3(0.,-.55,0.))-.36; for(int i=0;i<4;i++){ float f=float(i); d=sm(d,length(p-vec3(sin(f*2.4+T)*.3,-.35+f*.26+sin(T*1.3+f)*.05,cos(f*2.4+T)*.3))-(.27-f*.035),.22); } return d; }
        if(form<1.5){ vec3 q=p; q.y+=.75; q.xz=ro(id*1.3)*q.xz; float a=atan(q.y,q.x); float d=length(vec2(length(q.xy)-.72,q.z))-(.13+.05*sin(a*7.+id)); d=sm(d,length(q-vec3(.72,.05,0.))-.24,.2); return sm(d,length(q-vec3(-.7,.1,0.))-.28,.2); }
        if(form<2.5){ vec3 q=p; q.xz=ro(q.y*2.2+T*.4)*q.xz; vec2 b=abs(q.xz)-(.2+.07*sin(q.y*5.+id)); float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.05; d=max(d,abs(q.y)-.85); return d*.6; }
        if(form<3.5){ vec3 q=p-vec3(0.,.15,0.); float d=length(q)-.55; vec3 g=q*7.; g.xz=ro(T*.5)*g.xz; float y=abs(dot(sin(g),cos(g.yzx)))/7.-.035; d=max(d,y*.8); vec3 r=q; r.xy=ro(.5+id)*r.xy; return min(d,length(vec2(length(r.xz)-.82,r.y*2.5))-.035); }
        vec3 q=p; q.x+=sin(q.y*2.+T)*.05; float d=max(length(q.xz)-.05-.05*max(0.,-q.y),q.y-.2); for(int i=0;i<5;i++){ float f=float(i); d=sm(d,length(q-vec3(sin(f*1.9+id)*.34,.3+.13*sin(f*2.7),cos(f*1.9+id)*.34))-.27-.02*sin(T*2.+f),.16); } return d; }
      void main(){ vec3 ro_=(cameraPosition-o)/sc,rd=normalize(wp-cameraPosition),a=(-1.-ro_)/rd,b=(1.-ro_)/rd,m=min(a,b); float z=max(0.,max(m.x,max(m.y,m.z))),far=length((wp-cameraPosition)/sc),d=1.; vec3 p; int k=0; for(;k<44;k++){ p=ro_+rd*z; d=map(p); if(d<.004||z>far)break; z+=d*.85; } if(d>.02)discard;
        vec2 e=vec2(.006,0.); vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); float lit=max(0.,dot(n,normalize(vec3(-.35,.8,.45)))),rim=pow(1.-max(0.,dot(n,-rd)),2.5),band=abs(fract(p.y*7.-t*.12)-.5)*2.; float on=min(1.,pn);
        vec3 col=mix(vec3(.5),pick(p.y*.35+id*.27+n.x*.12+t*.02),on); vec3 c=col*(.05+lit*lit*(.16+amp*.5))+mix(vec3(.5),pick(p.y*.35+id*.27+.35),on)*rim*(.35+amp*.65)+col*smoothstep(.9,1.,band)*(.12+amp*.3); c+=vec3(.012,.013,.017);
        c+=col*(.1+lit*.35)*day; vec3 w=p*sc+o; float D=length(w-cameraPosition); c=mix(c*(smoothstep(125.,45.,D)*.8+.2),mix(c,vec3(.6,.4,.3),smoothstep(35.,130.,D)*.6),day); vec4 cl=projectionMatrix*viewMatrix*vec4(w,1.); gl_FragDepth=cl.z/cl.w*.5+.5; gl_FragColor=vec4(c,1.); }` });
    const bg = new THREE.InstancedBufferGeometry(), box = new THREE.BoxGeometry(2, 2, 2); bg.setIndex(box.index); bg.setAttribute('position', box.attributes.position); this.at = new THREE.InstancedBufferAttribute(new Float32Array(16), 4); bg.setAttribute('at', this.at); bg.instanceCount = 4; this.forms = add(bg, fm, 5);
    // the slide
    this.slideMat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'attribute vec2 su; varying vec2 v; varying vec3 n,vp; void main(){ v=su; n=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(position,1.); vp=q.xyz; gl_Position=projectionMatrix*q; }',
      fragmentShader: PAL + `uniform float rs; varying vec2 v; varying vec3 n,vp; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float s=v.x,a=v.y,f=s*.32-t*3.2; float w=ns(vec2(f,a*4.))*.6+ns(vec2(f*2.3,a*9.+3.))*.4,l=smoothstep(.05,.0,abs(w-.5)),l2=smoothstep(.03,.0,abs(fract(w*3.)-.5)-.02); vec3 N=normalize(n),V=normalize(-vp); float fr=pow(1.-abs(dot(N,V)),2.); float dp=.5+.5*sin(s*.021+a*.8+w*1.6); vec3 c=mix(vec3(.02,.30,.62),vec3(.08,.82,.78),dp); c=mix(c,vec3(.42,.30,.95),smoothstep(.55,1.,.5+.5*sin(s*.013+2.))*.55);
        float edge=smoothstep(1.36,1.5,abs(a)); vec3 o=c*(.16+w*w*.4)+mix(c,vec3(1.),.6)*l*.55+c*l2*.3+vec3(1.,.72,.42)*fr*.38+vec3(1.)*edge*(.45+.55*ns(vec2(s*1.7-t*9.,3.))); float wake=smoothstep(9.,0.,abs(s-rs+5.))*step(s,rs+.5); o+=vec3(.7,.9,1.)*wake*smoothstep(.62,.8,ns(vec2(s*2.,a*12.+t*5.)))*.6; float D=length(vp); gl_FragColor=vec4(o*smoothstep(120.,50.,D),(.93+edge*.07)*smoothstep(125.,85.,D)); }` });
    this.slide = null; this.scene = scene;
  }
  // Puts the forms round a room. Same seed, same place.
  place(land, seed, big) { const h = i => { const v = Math.sin(seed * 0.01 + i * 78.23) * 43758.5; return v - Math.floor(v); }; for (let i = 0; i < 4; i++) { const a = i * 1.57 + h(i) * 1.1, r = (big ? 74 : 58) + h(i + 9) * 16, s = 9 + h(i + 5) * 11, x = Math.cos(a) * r, z = Math.sin(a) * r; this.at.setXYZW(i, x, land.at(x, z) + s * (land.form === 3 ? 1.1 : 0.72), z, s); } this.at.needsUpdate = true; }
  ride(ride) {
    if (this.slide) { this.slide.geometry.dispose(); this.scene.remove(this.slide); this.slide = null; } if (!ride) return;
    const W = 17, n = ride.pts.length - 1, P = [], N = [], SU = [], I = []; for (let i = 0; i < n; i++) for (let j = 0; j < W; j++) { const u = (j / (W - 1) - 0.5) * 3, a = ride.on(i, u, 0), b = ride.on(i, u, 1); P.push(...a); N.push(b[0] - a[0], b[1] - a[1], b[2] - a[2]); SU.push(i, u); if (i && j) { const q = i * W + j; I.push(q, q - 1, q - W, q - 1, q - W - 1, q - W); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('su', new THREE.Float32BufferAttribute(SU, 2)); g.setIndex(I); this.slide = new THREE.Mesh(g, this.slideMat); this.slide.frustumCulled = false; this.slide.renderOrder = 2; this.scene.add(this.slide);
  }
}
