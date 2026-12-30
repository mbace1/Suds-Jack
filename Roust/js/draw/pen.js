// One pen for everything. Each frame the figures push strokes and faceted solids; the
// drawing is two draws, plus two more for its reflection in the floor.
// With no pills the ink is plain white. `amp` (0..1, from pills) is the only thing that
// lets colour, light and motion into the line.
import * as THREE from 'three';
import { GRID } from '../core/land.js?v=17';
import { TIDE } from '../core/tide.js?v=17';
export const PAINT = { red: ['#ff5a2b', '#ff9a5c', '#d92a12'], yellow: ['#ffd21f', '#fff08a', '#ffa400'], blue: ['#2b8cff', '#7cc4ff', '#1b4dff'], silver: ['#cfd6e4', '#ffffff', '#8d97ab'], purple: ['#9a5bff', '#c9a2ff', '#6a2bf0'], green: ['#35e07a', '#b4ff5c', '#00b98a'] };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const WHITE = [0.96, 0.96, 0.97], DANGER = [1, 0.18, 0.56], DIM = [0.3, 0.31, 0.34], BLACK = [0.035, 0.036, 0.042];
export const PAINTS = Object.fromEntries(Object.entries(PAINT).map(([k, v]) => [k, v.map(rgb)]));
// Three tones of any hue, for pills and what they grow.
const tones = new Map(); export function hueTones(h) { if (!tones.has(h)) { const f = (l, s = 0.95) => [0, 8, 4].map(n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }); tones.set(h, [f(0.58), f(0.76), f(0.42)]); } return tones.get(h); }
export const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const shared = { res: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, amp: { value: 0 }, land: { value: null }, warp: { value: 0 }, bend: { value: 0 }, ink: { value: 0 }, inkPx: { value: 7 }, wv: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, wr: { value: 25 } }; // warp: there is land. bend: the drawing sits on it (not during a ride)
// The height of the land under a point, for any shader. Everything drawn is lifted by it.
export const LAND = `uniform sampler2D land; uniform float warp; uniform vec4 wv[6]; uniform float wr; // wv: direction, how far along, height, sideways centre
float tide(vec2 p){ if(wv[0].z<=0.)return 0.; float y=0.,k=1.+${TIDE.outer.toFixed(2)}*smoothstep(wr+1.,wr+26.,length(p)); for(int i=0;i<6;i++){ vec4 w=wv[i]; if(w.z<=0.)break; vec2 u=vec2(cos(w.x),sin(w.x)); float d=dot(p,u)-w.y,o=(p.y*u.x-p.x*u.y-w.w)/${TIDE.wide.toFixed(1)},e=d/(d>0.?${TIDE.front.toFixed(1)}:${TIDE.back.toFixed(1)}); y+=w.z*k*exp(-e*e-o*o); } return y; }
float ground(vec2 p){ return tide(p)+(warp<.5?0.:texture2D(land,(p/${GRID.CELL.toFixed(1)}+${(GRID.HALF / GRID.CELL).toFixed(1)}+.5)/${GRID.SIZE.toFixed(1)}).r); }`;

// The engraving, for any shader: colours by land, and a line whose thickness is the light on it.
export const INK = `vec3 ramp(float x){ x=abs(fract(x*.5)*2.-1.)*4.; vec3 a=vec3(1.,.33,.12),b=vec3(1.,.78,.10),c=vec3(.12,.80,.46),d=vec3(.10,.46,1.),e=vec3(.42,.20,.95); return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):mix(d,e,x-3.); }
float base(){ return kind<.5?.10:kind<1.5?1.:kind<2.5?.52:kind<3.5?.92:kind<4.5?.12:kind<5.5?.36:kind<6.5?.72:kind<7.5?.24:kind<11.5?.86:kind<12.5?.16:kind<13.5?.04:kind<14.5?.60:kind<15.5?.46:kind<16.5?.30:kind<17.5?1.:.78; }
float eng(float f,vec2 g,float tone,float gap){ float A=max(length(g),1e-6),l=log2(A*gap),L=floor(l),k=l-L,u=exp2(L),q=f/u,id=floor(q+.5),d=abs(q-id)*u/A,w=clamp(tone,0.,1.)*gap*.36*(mod(id,2.)>.5?1.-k:1.); return clamp(w-d+.5,0.,1.)*smoothstep(0.,.55,w); }
`;

export class Pen {
  constructor(scene, maxStrokes, maxTris) {
    const g = this.sg = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0], 3));
    this.max = maxStrokes; const dyn = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(maxStrokes * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a = dyn('pa', 3); this.b = dyn('pb', 3); this.c = dyn('col', 3); this.d = dyn('dat', 4); // width, seedA, seedB, wear
    const f = this.fg = new THREE.BufferGeometry(); this.maxV = maxTris * 3; const fd = n => { const a = new THREE.BufferAttribute(new Float32Array(this.maxV * 3), 3); a.setUsage(THREE.DynamicDrawUsage); f.setAttribute(n, a); return a; };
    this.fp = fd('position'); this.fc = fd('color'); this.meshes = [];
    for (const mirror of [-1, 1]) {
      const uni = { ...shared, mir: { value: mirror } };
      const line = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: LAND + `uniform float bend;
        attribute vec3 pa,pb,col; attribute vec4 dat; uniform vec2 res; uniform float t,amp,mir; varying vec3 vc; varying vec3 vd; varying float vy;
        void main(){ vec3 p=pa,q=pb; p.y=p.y*mir+ground(p.xz)*bend; q.y=q.y*mir+ground(q.xz)*bend; vec4 A=modelViewMatrix*vec4(p,1.),B=modelViewMatrix*vec4(q,1.); float near=-.12;
          if(A.z>near&&B.z>near){gl_Position=vec4(2.,2.,2.,1.);return;}
          if(A.z>near)A=mix(B,A,(near-B.z)/(A.z-B.z)); if(B.z>near)B=mix(A,B,(near-A.z)/(B.z-A.z));
          vec4 ca=projectionMatrix*A,cb=projectionMatrix*B; vec2 sa=ca.xy/ca.w*res*.5,sb=cb.xy/cb.w*res*.5;
          float k=projectionMatrix[1][1]*res.y*.5,px=res.y/900.; vec2 w2=clamp(dat.x*k/-vec2(A.z,B.z),1.5*px,90.*px);
          vec2 d=sb-sa; float l=length(d); d=l>.001?d/l:vec2(1.,0.); float e=position.x,w=mix(w2.x,w2.y,e)*.5;
          vec2 s=mix(sa,sb,e)+d*(e*2.-1.)*w+vec2(-d.y,d.x)*position.y*w; vec4 v=mix(A,B,e); v.xyz*=1.-min(.01,.07/-v.z); vec4 cz=projectionMatrix*v; float cw=mix(ca.w,cb.w,e);
          gl_Position=vec4(s/(res*.5)*cw,cz.z/cz.w*cw,cw); vc=col*smoothstep(90.,18.,-v.z); vd=vec3(e*(l+2.*w)/w-1.,position.y,l/w+1.); vy=mix(pa.y,pb.y,e); if(dat.w>0.)vd.z=-vd.z*1.; }`,
        fragmentShader: `uniform float mir,t; varying vec3 vc; varying vec3 vd; varying float vy;
        void main(){ float L=abs(vd.z); vec2 p=vec2(vd.x<0.?vd.x:max(0.,vd.x-L+1.),vd.y); if(dot(p,p)>1.)discard; if(vd.z<0.&&fract(vd.x*.12-t*1.5)>.55)discard; gl_FragColor=vec4(mir<0.?vc*.34*exp(-vy*.75):vc,1.); }` });
      const solid = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexColors: true, vertexShader: LAND + 'uniform float bend,mir; varying vec3 bc,vc,vp,wp; varying float vy; void main(){vc=color; int k=gl_VertexID%3; bc=vec3(k==0,k==1,k==2); vec3 p=position; vy=p.y; p.y=p.y*mir+ground(p.xz)*bend; wp=p; vec4 v=modelViewMatrix*vec4(p,1.); vp=v.xyz; gl_Position=projectionMatrix*v;}',
        fragmentShader: `uniform float mir,amp,t,ink,inkPx; varying vec3 bc,vc,vp,wp; varying float vy;
        ${INK.slice(INK.indexOf('float eng'))}
        void main(){ if(ink>.5){ if(mir<0.)discard; vec3 N=normalize(cross(dFdx(wp),dFdy(wp))); if(dot(N,wp-cameraPosition)>0.)N=-N; float L=max(0.,dot(N,normalize(vec3(-.62,.46,-.34)))),flat_=step(.8,N.y),f=flat_>.5?(wp.x+wp.z)*2.:wp.y*3.+(wp.x-wp.z)*.35; vec2 g=vec2(dFdx(f),dFdy(f)); float s=max(vc.r,max(vc.g,vc.b)),a; if(ink>1.5&&s>.13){ a=eng(wp.y*9.+(wp.x+wp.z)*7.,vec2(dFdx(wp.y*9.+(wp.x+wp.z)*7.),dFdy(wp.y*9.+(wp.x+wp.z)*7.)),.75+.3*L,inkPx*.8); gl_FragColor=vec4(vc*a,1.); return; } if(s>=.13&&flat_<.5){ /* cut like a gem: dark inside, engraved, every edge lit */ vec3 e=bc/max(fwidth(bc),vec3(1e-5)); float ed=1.-smoothstep(inkPx*.16,inkPx*.16+1.3,min(e.x,min(e.y,e.z))); a=eng(f*1.6,g*1.6,.22+.6*L,inkPx*.7); vec3 c=mix(vc*vc*(.16+.4*L),vc,a*.9); gl_FragColor=vec4(mix(c,mix(vc,vec3(1.),.45),ed),1.); return; } a=eng(f,g,.04+.75*L*L,inkPx); gl_FragColor=vec4(mix(s<.13?vec3(.0):vc*(.78+.35*L),vec3(.96),a*(s<.13?1.:.4)),1.); return; } vec3 n=normalize(cross(dFdx(vp),dFdy(vp))); if(dot(n,vp)>0.)n=-n; float key=max(0.,dot(n,normalize(vec3(-.35,.8,.45)))),rim=pow(1.-abs(dot(n,normalize(-vp))),2.5),sat=max(vc.r,max(vc.g,vc.b))-min(vc.r,min(vc.g,vc.b));
          vec3 c=vc*(.55+key*.75)+vec3(.05,.052,.062)*key+vec3(.1,.105,.125)*rim; if(sat>.1)c+=vc*.35*smoothstep(.6,1.,sin(vy*7.-t*3.))*amp; c*=smoothstep(95.,20.,-vp.z); gl_FragColor=vec4(mir<0.?c*.3*exp(-vy*.75):c,1.); }` });
      const a = new THREE.Mesh(g, line), b = new THREE.Mesh(f, solid); a.renderOrder = mirror < 0 ? 1 : 4; b.renderOrder = mirror < 0 ? 0 : 3; for (const m of [a, b]) { m.frustumCulled = false; scene.add(m); this.meshes.push(m); }
    }
    this.flow = null; this.time = 0; this.begin();
  }
  begin() { this.n = 0; this.v = 0; this.flow = null; this.xf = null; }
  // While set, everything drawn is scaled about a point: k sideways, ky upwards.
  scaled(x, y, z, k, ky = k) { this.xf = k === 1 && ky === 1 ? null : { x, y, z, k, ky }; }
  at(q) { const f = this.xf; return f ? [f.x + (q[0] - f.x) * f.k, f.y + (q[1] - f.y) * f.ky, f.z + (q[2] - f.z) * f.k] : q; }
  stroke(a, b, w, c, s1 = 0, s2 = 0, wear = 0) {
    if (shared.bend.value && !this.xf) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l > 2.2) { const n = Math.ceil(l / 1.6), m = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; for (let i = 0; i < n; i++) this.stroke(m(i / n), m((i + 1) / n), w, c, s1, s2, wear); return; } } // long lines drape
    if (this.n >= this.max) return; if (this.xf) { a = this.at(a); b = this.at(b); w *= Math.max(0.7, this.xf.k); } const i = this.n++; this.a.setXYZ(i, a[0], a[1], a[2]); this.b.setXYZ(i, b[0], b[1], b[2]);
    if (this.flow) { // white ink running with the colours Ronnie has taken
      const f = this.flow, q = (s1 * 0.13 + this.time * 0.9) % f.cols.length, k = Math.floor(q), u = q - k, m = f.cols[k], n = f.cols[(k + 1) % f.cols.length]; c = [0, 1, 2].map(j => c[j] + (m[j] + (n[j] - m[j]) * u - c[j]) * f.mix);
    }
    this.c.setXYZ(i, c[0], c[1], c[2]); this.d.setXYZW(i, w, s1, s2, wear);
  }
  line(pts, w, c, seed = 0, closed = false, wear = 0) { const n = pts.length; for (let i = 0; i < n - 1; i++) this.stroke(pts[i], pts[i + 1], w, c, seed + i, seed + i + 1, wear); if (closed) this.stroke(pts[n - 1], pts[0], w, c, seed + n - 1, seed, wear); }
  tri(a, b, c, k) { if (this.v + 3 > this.maxV) return; for (let q of [a, b, c]) { q = this.at(q); this.fp.setXYZ(this.v, q[0], q[1], q[2]); this.fc.setXYZ(this.v, k[0], k[1], k[2]); this.v++; } }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  end() {
    const up = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
    for (const a of [this.a, this.b, this.c, this.d]) up(a, this.n); up(this.fp, this.v); up(this.fc, this.v); this.sg.instanceCount = this.n; this.fg.setDrawRange(0, this.v);
    this.meshes.forEach((m, i) => { m.visible = (i % 2 ? this.v : this.n) > 0; });
  }
}
