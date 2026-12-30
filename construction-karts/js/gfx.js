// The materials of a cardboard model, and the thing that batches it.
// One shader draws the whole world: a colour per vertex, and which paper it is
// made of (packed earth, felt, card, corrugated edge, balsa). Greyscale detail
// × colour is Eeri's own rule, so the two games sit on one table.
import * as THREE from '../vendor/three.module.min.js?v=185';
export { THREE };
export const M = { PACK: 0, FELT: 1, CARD: 2, FLUTE: 3, WOOD: 4, PLAIN: 5 };

export const U = {                                   // shared by every material
  tDetail: { value: null }, tFlute: { value: null }, tBalsa: { value: null },
  tLamp: { value: null }, uLampRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uLampK: { value: 0 },
  uTime: { value: 0 }, uWet: { value: 0 }, uBump: { value: 1 },
  tPrev: { value: null }, uRefl: { value: 0 }, uProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(1, 1) },
};
export async function loadTextures(aniso = 4) {
  const L = new THREE.TextureLoader();
  await Promise.all([['tDetail', 'detail'], ['tFlute', 'flute'], ['tBalsa', 'balsa']].map(async ([u, f]) => {
    const t = await L.loadAsync(new URL(`../assets/2d/${f}.webp?v=1`, import.meta.url).href);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; U[u].value = t;
  }));
}

const NOISE = `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`;
export const LAMP_GLSL = `
uniform sampler2D tLamp; uniform vec4 uLampRect; uniform float uLampK;
vec3 lampAt(vec3 w){ vec2 q=(w.xz-uLampRect.xy)/uLampRect.zw; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return vec3(0.); return texture2D(tLamp,q).rgb*uLampK; }`;
// reflections read last frame's picture: colour in rgb, distance in a
const REFL = `
uniform sampler2D tPrev; uniform float uRefl; uniform mat4 uProj;
vec4 lookUp(vec3 p, vec3 r, float j){
  if(uRefl<.5) return vec4(0.);
  float st=.7; vec3 q=p+r*(.35+j*st);
  for(int i=0;i<18;i++){
    vec4 c=uProj*vec4(q,1.); vec2 uv=c.xy/c.w*.5+.5; if(uv.x<0.||uv.x>1.||uv.y>1.||uv.y<0.||c.w<.1) return vec4(0.);
    float z=texture2D(tPrev,uv).a; float d=-q.z-z;
    if(d>0.&&d<st*2.2+.6){ vec2 e=smoothstep(vec2(0.),vec2(.12),uv)*smoothstep(vec2(0.),vec2(.12),1.-uv); return vec4(texture2D(tPrev,uv).rgb, e.x*e.y*(1.-float(i)/18.)); }
    st*=1.22; q+=r*st;
  }
  return vec4(0.);
}`;

// patch a MeshStandardMaterial so it knows about paper, lamps and wet
export function paper(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, side: o.side ?? THREE.FrontSide, ...(o.mat ?? {}) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, o.uniforms ?? {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aux; ${o.road ? 'attribute vec4 lane; varying vec4 vLane;' : ''} varying vec3 vAux; varying vec3 vW; varying vec3 vWN; ${o.vhead ?? ''} uniform float uTime;`)
      .replace('#include <project_vertex>', `${o.vert ?? ''}
      #include <project_vertex>
      { vec4 w4=vec4(transformed,1.); vec3 n3=objectNormal;
      #ifdef USE_INSTANCING
        w4=instanceMatrix*w4; n3=mat3(instanceMatrix)*n3;
      #endif
      w4=modelMatrix*w4; vW=w4.xyz; vWN=normalize(mat3(modelMatrix)*n3); vAux=aux; ${o.road ? 'vLane=lane;' : ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tDetail,tFlute,tBalsa; uniform float uTime,uWet,uBump; varying vec3 vAux,vW,vWN; ${o.road ? 'varying vec4 vLane;' : ''} float gH; float gWet; float gGlow;
      ${NOISE} ${LAMP_GLSL} ${o.road || o.wet ? REFL : ''} ${o.fhead ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an=abs(vWN); int mt=int(vAux.x+.5); bool top=an.y>.55; vec2 uv=top?vW.xz:(an.x>an.z?vW.zy:vW.xy);
        vec3 dt=texture2D(tDetail,uv*.17).rgb; float fl=texture2D(tFlute,uv*vec2(.42,.42)).r; float bl=texture2D(tBalsa,uv.yx*.23).r;
        float d=mt==0?dt.r*.6+.4*texture2D(tDetail,uv*.043).b:mt==1?dt.g:mt==2?mix(dt.b,1.,.35):mt==3?(top?dt.b:fl):mt==4?bl:1.;
        if(mt==3&&!top) diffuseColor.rgb*=mix(.42,1.08,fl); else if(mt<5) diffuseColor.rgb*=mix(1.,d,mt==1?.75:.6)*1.06;
        diffuseColor.rgb*=.93+.14*vn(vW.xz*.09+vW.y*.2);
        gH=d; gWet=0.; gGlow=vAux.y; { ${o.frag ?? ''} } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness; roughnessFactor=mix(roughnessFactor,.28,vAux.z); roughnessFactor=mix(roughnessFactor,.07,gWet);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float fade=uBump*(1.-gWet)*clamp(1.-length(vViewPosition)/55.,0.,1.); vec2 dH=vec2(dFdx(gH),dFdy(gH))*.035*fade;
        vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection;
        vec3 g=sign(dt)*(dH.x*r1+dH.y*r2); normal=normalize(abs(dt)*normal-g); ${o.norm ?? ''} }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*gGlow; { float up=.35+.65*clamp(vWN.y,0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vW)*up; }`)
      .replace('#include <opaque_fragment>', `${o.out ?? ''}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => o.key ?? 'paper';
  return m;
}

// ---- the batch: everything still goes in here and comes out as a few meshes
const _c = new THREE.Color(), cols = new Map();
export const lin = (hex) => { let c = cols.get(hex); if (!c) { _c.set(hex); c = [_c.r, _c.g, _c.b]; cols.set(hex, c); } return c; };
export const shade = (hex, k) => { const c = lin(hex); return [c[0] * k, c[1] * k, c[2] * k]; };
const col = (c) => typeof c === 'string' ? lin(c) : c;
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
class Chunk { constructor() { this.p = []; this.n = []; this.c = []; this.a = []; } }
export class Batch {
  constructor(cell = 80) { this.cell = cell; this.map = new Map(); this.mx = null; }
  at(x, z) { const k = Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell); let c = this.map.get(k); if (!c) this.map.set(k, c = new Chunk()); return c; }
  tri(a, b, c, cl, mat = 2, em = 0, gl = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const q = this.at(a[0], a[2]), k = col(cl);
    q.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (let i = 0; i < 3; i++) { q.n.push(nx, ny, nz); q.c.push(k[0], k[1], k[2]); q.a.push(mat, em, gl); }
  }
  quad(a, b, c, d, cl, mat, em, gl) { this.tri(a, b, c, cl, mat, em, gl); this.tri(a, c, d, cl, mat, em, gl); }
  geo(g, mx, cl, mat = 2, em = 0, gl = 0) {
    const s = g.index ? g.toNonIndexed() : g, P = s.attributes.position, N = s.attributes.normal, q = this.at(mx.elements[12], mx.elements[14]), k = col(cl); _nm.getNormalMatrix(mx);
    for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(mx); q.p.push(_v.x, _v.y, _v.z); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); q.n.push(_n.x, _n.y, _n.z); q.c.push(k[0], k[1], k[2]); q.a.push(mat, em, gl); }
    if (s !== g) s.dispose();
  }
  build(mat, o = {}) {
    const out = new THREE.Group();
    for (const q of this.map.values()) {
      if (!q.p.length) continue; const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(q.a, 3));
      const m = new THREE.Mesh(g, mat); m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; m.matrixAutoUpdate = false; out.add(m);
    }
    return out;
  }
}

// little shapes, always in the same units: 1 m, sitting on the ground
const G = {};
const once = (k, f) => G[k] ?? (G[k] = f());
export const S = {
  box: () => once('box', () => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; }),
  cyl: (n = 12) => once('cyl' + n, () => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, n); g.translate(0, 0.5, 0); return g; }),
  tube: (n = 14) => once('tube' + n, () => new THREE.CylinderGeometry(0.5, 0.5, 1, n, 1, true)),
  cone: (n = 8) => once('cone' + n, () => { const g = new THREE.ConeGeometry(0.5, 1, n); g.translate(0, 0.5, 0); return g; }),
  cap: () => once('cap', () => new THREE.SphereGeometry(0.5, 20, 8, 0, 6.2832, 0, Math.PI / 2)), ball: () => once('ball', () => new THREE.IcosahedronGeometry(0.5, 2)), rock: () => once('rock', () => new THREE.DodecahedronGeometry(0.5, 0)),
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const xf = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
export const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const disposeTree = (o) => o.traverse((c) => { c.geometry?.dispose?.(); });
