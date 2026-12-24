// One pen for everything. Each frame the figures push strokes and black fills; the
// whole drawing is two draw calls. Strokes are screen-space ribbons with worn, grainy
// edges, redrawn a few times a second so the page looks hand-made.
import * as THREE from 'three';
export const PAINT = { red: ['#e0263c', '#ff7a6b', '#a80f2c'], yellow: ['#f5c400', '#ff9d00', '#ffe36b'], blue: ['#2f9fe8', '#1c63c9', '#7fd0ff'], grey: ['#a9a9ad', '#77777d', '#dcdce0'], purple: ['#a45bd0', '#7a3bb8', '#e09ae0'], green: ['#4fc22f', '#a9d400', '#138a35'] };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const WHITE = [0.95, 0.94, 0.91], DANGER = [1, 0.31, 0.63], DIM = [0.42, 0.41, 0.38], BLACK = [0.012, 0.012, 0.014];
export const PAINTS = Object.fromEntries(Object.entries(PAINT).map(([k, v]) => [k, v.map(rgb)]));
const ALL = Object.values(PAINTS).flat();
export const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export class Pen {
  constructor(scene, maxStrokes, maxTris) {
    const g = this.sg = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0], 3));
    this.max = maxStrokes; const dyn = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(maxStrokes * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a = dyn('pa', 3); this.b = dyn('pb', 3); this.c = dyn('col', 3); this.d = dyn('dat', 4); // width, seedA, seedB, wear
    this.uni = { res: { value: new THREE.Vector2(1, 1) }, boil: { value: 0 }, wob: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.uni, side: THREE.DoubleSide, vertexShader: `
      attribute vec3 pa,pb,col; attribute vec4 dat; uniform vec2 res; uniform float boil,wob; varying vec3 vc; varying vec4 vd; varying float vlen;
      vec2 h2(float n){return fract(sin(vec2(n*12.9898,n*78.233)+boil*vec2(3.17,5.71))*43758.5453)-.5;}
      void main(){ vec4 A=modelViewMatrix*vec4(pa,1.),B=modelViewMatrix*vec4(pb,1.); float near=-.12;
        if(A.z>near&&B.z>near){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(A.z>near)A=mix(B,A,(near-B.z)/(A.z-B.z)); if(B.z>near)B=mix(A,B,(near-A.z)/(B.z-A.z));
        vec4 ca=projectionMatrix*A,cb=projectionMatrix*B; vec2 sa=ca.xy/ca.w*res*.5,sb=cb.xy/cb.w*res*.5;
        float k=projectionMatrix[1][1]*res.y*.5,px=res.y/900.,wa=clamp(dat.x*k/-A.z,1.3*px,16.*px),wb=clamp(dat.x*k/-B.z,1.3*px,16.*px);
        sa+=h2(dat.y)*wa*.75*wob; sb+=h2(dat.z)*wb*.75*wob; vec2 d=sb-sa; float l=length(d); d=l>.001?d/l:vec2(1.,0.);
        float e=position.x,w=mix(wa,wb,e)*.5; vec2 s=mix(sa,sb,e)+d*(e*2.-1.)*w*.7+vec2(-d.y,d.x)*position.y*w;
        vec4 c=mix(ca,cb,e),v=mix(A,B,e); v.xyz*=1.-min(.01,.07/-v.z); vec4 cz=projectionMatrix*v;
        gl_Position=vec4(s/(res*.5)*c.w,cz.z/cz.w*c.w,c.w); vc=col*smoothstep(75.,22.,-v.z); vd=vec4(e*(l/max(1.,w)),position.y,dat.y+floor(boil),dat.w); vlen=l/max(1.,w); }`,
      fragmentShader: `varying vec3 vc; varying vec4 vd; varying float vlen;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){ vec2 p=vec2(vd.x,vd.y*1.6)+vd.z*7.3; float rough=n(p*1.7)*.55+n(p*vec2(.35,5.))*.45; float edge=abs(vd.y)+(rough-.35)*.7; if(edge>.92||rough<.16+vd.w)discard; gl_FragColor=vec4(vc*(.8+rough*.3),1.); }` });
    this.strokes = new THREE.Mesh(g, m); this.strokes.frustumCulled = false; this.strokes.renderOrder = 1; scene.add(this.strokes);
    const f = this.fg = new THREE.BufferGeometry(); this.maxV = maxTris * 3; const fd = (n) => { const a = new THREE.BufferAttribute(new Float32Array(this.maxV * 3), 3); a.setUsage(THREE.DynamicDrawUsage); f.setAttribute(n, a); return a; };
    this.fp = fd('position'); this.fc = fd('color');
    const fm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, vertexShader: 'varying vec3 vc;void main(){vc=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vc;void main(){gl_FragColor=vec4(vc,1.);}' });
    this.fills = new THREE.Mesh(f, fm); this.fills.frustumCulled = false; scene.add(this.fills); this.begin();
  }
  begin() { this.n = 0; this.v = 0; this.level = 0; }
  stroke(a, b, w, c, s1, s2, wear = 0) {
    if (this.n >= this.max) return; const i = this.n++; this.a.setXYZ(i, a[0], a[1], a[2]); this.b.setXYZ(i, b[0], b[1], b[2]);
    // "evolve": the fuller Ronnie's colour, the more of the white line turns to paint.
    if (this.level && hash(s1 * 3.3) < this.level) c = ALL[Math.floor(hash(s1 * 7.7) * ALL.length)];
    this.c.setXYZ(i, c[0], c[1], c[2]); this.d.setXYZW(i, w, s1, s2, wear);
  }
  line(pts, w, c, seed = 0, closed = false, wear = 0) { const n = pts.length; for (let i = 0; i < n - 1; i++) this.stroke(pts[i], pts[i + 1], w, c, seed + i, seed + i + 1, wear); if (closed) this.stroke(pts[n - 1], pts[0], w, c, seed + n - 1, seed, wear); }
  tri(a, b, c, k) { if (this.v + 3 > this.maxV) return; for (const q of [a, b, c]) { this.fp.setXYZ(this.v, q[0], q[1], q[2]); this.fc.setXYZ(this.v, k[0], k[1], k[2]); this.v++; } }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  end() {
    const up = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
    for (const a of [this.a, this.b, this.c, this.d]) up(a, this.n); up(this.fp, this.v); up(this.fc, this.v); this.sg.instanceCount = this.n; this.fg.setDrawRange(0, this.v);
    this.strokes.visible = this.n > 0; this.fills.visible = this.v > 0;
  }
}
