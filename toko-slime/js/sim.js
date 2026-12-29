// sim.js — the jelly as a material: MLS-MPM on the GPU (WebGPU compute). Lengths are in cells of 0.1 m, seconds are seconds.
// A particle carries its velocity, its stretch F and its damage d: 0 is firm jelly, 1 is goo. Nothing about a body's shape
// is animated: a hop is a muscle pulling on the material, a cut is material taken out, a melt is damage going to 1.
export const NX = 148, NY = 48, NZ = 100, FLOOR = 3, RIM = 4;            // the grid; the pool's floor; how high its rim stands over it
export const POOL = { x0: 15, x1: 133, z0: 13, z1: 87 }, DRAIN = { x: 74, z: 50, r: 4.2 };
export const BODIES = 16, SHOTS = 48, TRACKS = 48;
const CELLS = NX * NY * NZ;

export const COMMON = /* wgsl */`
const NX=${NX}; const NY=${NY}; const NZ=${NZ}; const FLOOR=${FLOOR}.0; const DECK=${FLOOR + RIM}.0;
const X0=${POOL.x0}.0; const X1=${POOL.x1}.0; const Z0=${POOL.z0}.0; const Z1=${POOL.z1}.0;
const DRAIN=vec3f(${DRAIN.x}.0, ${DRAIN.z}.0, ${DRAIN.r});
struct P { x:vec3f, d:f32, v:vec3f, tag:u32, c0:vec3f, life:f32, c1:vec3f, skin:f32, c2:vec3f, inc:f32, f0:vec3f, body:u32, f1:vec3f, kind:u32, f2:vec3f, calm:f32 }
struct Body { com:vec3f, reach:f32, acc:vec3f, squeeze:f32, mu:f32, alive:f32, heal:f32, crawl:f32 }
struct Sim {
  dt:f32, time:f32, seed:f32, count:u32,
  gravity:f32, lambda:f32, eta:f32, gooEta:f32,
  hero:vec3f, heroR:f32, heroV:vec3f, dash:f32,
  tear:f32, friction:f32, drain:f32, shotR:f32,
  top:f32, weight:f32, pad0:f32, pad1:f32,
  body:array<Body,${BODIES}>,
}
struct Shot { x:vec3f, e:f32, v:vec3f, tick:u32 }
fn hash(p:vec3f)->f32{ var q=fract(p*vec3f(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.x+q.y)*q.z); }
fn hash3(n:u32,s:f32)->vec3f{ let a=f32(n)*.61803; return vec3f(hash(vec3f(a,s,1.7)),hash(vec3f(s,a+3.1,9.2)),hash(vec3f(a+7.7,2.3,s))); }
fn inPool(x:f32,z:f32)->bool{ return x>X0&&x<X1&&z>Z0&&z<Z1; }
`;

const WEIGHTS = /* wgsl */`
  let bx=floor(p.x-.5); let fx=p.x-bx;
  var w=array<vec3f,3>(.5*(1.5-fx)*(1.5-fx), .75-(fx-1.)*(fx-1.), .5*(fx-.5)*(fx-.5));
`;
const IDX = `fn cell(c:vec3i)->i32{ return c.x+NX*(c.z+NZ*c.y); }`;
const FP = '16384.0';

const p2g = COMMON + IDX + /* wgsl */`
@group(0)@binding(0) var<uniform> S:Sim;
@group(0)@binding(1) var<storage,read> ps:array<P>;
@group(0)@binding(2) var<storage,read_write> grid:array<atomic<i32>>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=S.count){return;} let p=ps[id.x]; if(p.life<=0.){return;}
  ${WEIGHTS}
  let B=S.body[p.body];
  let F=mat3x3f(p.f0,p.f1,p.f2); let J=clamp(determinant(F),.25,3.);
  let firm=(1.-p.d)*(1.-p.d); let mu=B.mu*firm;
  let b=F*transpose(F); let I=mat3x3f(1,0,0,0,1,0,0,0,1);
  let C=mat3x3f(p.c0,p.c1,p.c2);
  var lj=log(J);
  let soft=select(1.,.55,p.d>.8);
  var tau=(b-I)*mu + I*(S.lambda*soft*lj) + (C+transpose(C))*mix(S.eta,S.gooEta,p.d);
  let near=distance(p.x,B.com)<B.reach;
  if(near&&p.d<.5&&B.squeeze!=0.){ tau[1][1]+=B.squeeze; }     // the muscle: it pulls itself down before a hop
  let A=tau*(-4.*S.dt)+C;
  for(var i=0;i<3;i++){for(var j=0;j<3;j++){for(var k=0;k<3;k++){
    let o=vec3f(f32(i),f32(j),f32(k)); let ww=w[i].x*w[j].y*w[k].z;
    let c=cell(vec3i(bx)+vec3i(i,j,k))*4;
    let m=ww*(p.v+A*(o-fx+0.))*${FP};
    atomicAdd(&grid[c],i32(m.x)); atomicAdd(&grid[c+1],i32(m.y)); atomicAdd(&grid[c+2],i32(m.z)); atomicAdd(&grid[c+3],i32(ww*${FP}));
  }}}
}`;

const gridUpdate = COMMON + IDX + /* wgsl */`
@group(0)@binding(0) var<uniform> S:Sim;
@group(0)@binding(2) var<storage,read_write> grid:array<atomic<i32>>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
  let i=i32(id.x+id.y*${64 * 1024}u); if(i>=${CELLS}){return;}
  let m=atomicLoad(&grid[i*4+3]); if(m<=0){ atomicStore(&grid[i*4],0); atomicStore(&grid[i*4+1],0); atomicStore(&grid[i*4+2],0); return; }   // (a stray -1 read as a float is not a number)
  let mf=f32(m); var v=vec3f(f32(atomicLoad(&grid[i*4])),f32(atomicLoad(&grid[i*4+1])),f32(atomicLoad(&grid[i*4+2])))/mf;
  let c=vec3i(i%NX,i/(NX*NZ),(i/NX)%NZ); let x=vec3f(c);
  v.y-=S.gravity*S.dt;
  // the hero: a hard ball that pushes (a dash is a bigger, faster one)
  let r=x-S.hero; let rl=length(r); let R=S.heroR+.35+S.dash*.9;
  if(rl<R){ let n=r/max(rl,.01); var q=v-S.heroV; let vn=dot(q,n); if(vn<0.){ q-=n*vn; q*=.92; } if(rl<R-.8){ q+=n*18.; } v=S.heroV+q; }
  // what is solid: the pool's floor, its walls, the deck round it
  var n=vec3f(0); let pool=inPool(x.x,x.z);
  if(pool){ if(x.y<=FLOOR){ n=vec3f(0,1,0); } }
  else if(x.y<=DECK){
    let side=max(max(X0-x.x,x.x-X1),max(Z0-x.z,x.z-Z1)); let top=DECK-x.y;
    if(top<=side+.01||x.y<=FLOOR){ n=vec3f(0,1,0); }
    else if(side==X0-x.x){ n=vec3f(1,0,0); } else if(side==x.x-X1){ n=vec3f(-1,0,0); } else if(side==Z0-x.z){ n=vec3f(0,0,1); } else { n=vec3f(0,0,-1); }
  }
  if(any(n!=vec3f(0))){ let vn=dot(v,n); if(vn<0.){ v-=n*vn; let t=length(v); v*=max(0.,1.-(S.friction*-vn+1.2*S.dt*60.*.05)/max(t,.001)); } }
  if(c.x<3){v.x=max(v.x,0.);} if(c.x>NX-4){v.x=min(v.x,0.);} if(c.z<3){v.z=max(v.z,0.);} if(c.z>NZ-4){v.z=min(v.z,0.);} if(x.y>S.top-4.){v.y=min(v.y,0.);} if(c.y<2){v.y=max(v.y,0.);}
  // the drain pulls
  let dr=vec2f(x.x-DRAIN.x,x.z-DRAIN.y); let dl=length(dr);
  if(S.drain>0.&&pool&&x.y<FLOOR+5.&&dl<80.){ let u=dr/max(dl,.5); v+=(vec3f(-u.x,0,-u.y)+vec3f(-u.y,0,u.x)*.55)*S.drain*S.dt*(1.-dl/80.); }
  atomicStore(&grid[i*4],bitcast<i32>(v.x)); atomicStore(&grid[i*4+1],bitcast<i32>(v.y)); atomicStore(&grid[i*4+2],bitcast<i32>(v.z));
}`;

const clear = /* wgsl */`
@group(0)@binding(2) var<storage,read_write> grid:array<vec4<i32>>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){ let i=id.x+id.y*${64 * 1024}u; if(i<${CELLS}u){grid[i]=vec4i(0);} }`;

// the shots fly in the simulation's own steps and mark the cells they are in; a particle in a marked cell looks closer
const shots = COMMON + IDX + /* wgsl */`
@group(0)@binding(0) var<uniform> S:Sim;
@group(0)@binding(3) var<storage,read_write> sh:array<Shot>;
@group(0)@binding(4) var<storage,read_write> mark:array<atomic<u32>>;
@group(0)@binding(5) var<storage,read_write> st:array<atomic<i32>>;
@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id:vec3u){
  let k=id.x; var b=sh[k]; if(b.e<=0.){return;}
  let hits=atomicExchange(&st[k],0); b.e-=f32(hits); 
  for(var h=0;h<${BODIES};h++){ let o=${SHOTS + 8}+h*5; let hr=f32(atomicLoad(&st[o+3]))/64.; if(hr<=0.){continue;}
    let H=vec3f(f32(atomicLoad(&st[o])),f32(atomicLoad(&st[o+1])),f32(atomicLoad(&st[o+2])))/64.; if(distance(H,b.x)<hr+1.1){ atomicAdd(&st[o+4],1); b.e=0.; } }
  let slow=select(1.,.62,hits>0);
  b.x+=b.v*S.dt*slow; b.tick+=1u;
  if(b.x.x<4.||b.x.x>f32(NX)-5.||b.x.z<4.||b.x.z>f32(NZ)-5.||b.x.y<FLOOR){ b.e=0.; }
  if(!inPool(b.x.x,b.x.z)&&b.x.y<DECK){ b.e=0.; }
  sh[k]=b; if(b.e<=0.){return;}
  let c=vec3i(round(b.x));
  for(var i=-3;i<=3;i++){for(var j=-3;j<=3;j++){for(var l=-3;l<=3;l++){ let q=c+vec3i(i,j,l);
    if(i*i+j*j+l*l<=12&&all(q>=vec3i(0))&&all(q<vec3i(NX,NY,NZ))){ atomicStore(&mark[cell(q)],(b.tick<<6u)|k); } }}}
}`;

const g2p = COMMON + IDX + /* wgsl */`
@group(0)@binding(0) var<uniform> S:Sim;
@group(0)@binding(1) var<storage,read_write> ps:array<P>;
@group(0)@binding(2) var<storage,read> grid:array<vec4f>;
@group(0)@binding(3) var<storage,read> sh:array<Shot>;
@group(0)@binding(4) var<storage,read> mark:array<u32>;
@group(0)@binding(5) var<storage,read_write> st:array<atomic<i32>>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=S.count){return;} var p=ps[id.x]; if(p.life<=0.){return;}
  ${WEIGHTS}
  var v=vec3f(0); var rho=0.; var C=mat3x3f(0,0,0,0,0,0,0,0,0);
  for(var i=0;i<3;i++){for(var j=0;j<3;j++){for(var k=0;k<3;k++){
    let o=vec3f(f32(i),f32(j),f32(k))-fx; let ww=w[i].x*w[j].y*w[k].z; let gc=grid[cell(vec3i(bx)+vec3i(i,j,k))]; let g=gc.xyz*ww; rho+=ww*f32(bitcast<i32>(gc.w));
    v+=g; let t=g*4.; C[0]+=t*o.x; C[1]+=t*o.y; C[2]+=t*o.z;
  }}}
  let B=S.body[p.body]; let off=p.x-B.com; let dist=length(off);
  var F=mat3x3f(p.f0,p.f1,p.f2); let I=mat3x3f(1,0,0,0,1,0,0,0,1);
  F=(I+C*S.dt)*F;
  // torn: stretched past what it holds
  let b2=dot(F[0],F[0])+dot(F[1],F[1])+dot(F[2],F[2]);
  if(b2>S.tear){ p.d=min(1.,p.d+(b2-S.tear)*2.2*S.dt*4.); }
  // goo forgets its shape
  if(p.d>.8){ let q=rho*S.weight/(${FP}*8.); F=I*pow(clamp(1./max(q,.01),.62,1.),1./3.); }
  // the body's own will: a hop, a turn
  let live=B.alive>.5;
  if(live&&p.d<.5&&dist<B.reach){ v+=B.acc*S.dt; }
  // and what was cut off creeps home over the floor, climbs on, and sets again
  p.calm=select(0.,p.calm+S.dt,dot(v,v)<900.);
  if(live&&B.crawl>0.&&p.calm>.25&&(p.d>.5||dist>B.reach)){
    let flat=normalize(vec3f(-off.x,0.,-off.z)+vec3f(1e-3,0,0)); if(dist<70.&&dot(v,flat)<16.){ v+=flat*B.crawl*S.dt; }
    if(p.d>.5&&dist<B.reach*1.15&&p.calm>.7){ p.d=max(0.,p.d-B.heal*S.dt); if(p.d<=.5){p.d=0.; F=I; p.life=99.;} }
  }
  if(live&&p.d<=.5&&p.d>0.&&p.calm>.3){ p.d=max(0.,p.d-B.heal*.3*S.dt); }
  if(!live&&B.alive<0.){ let far=distance(p.x,B.com)/max(B.reach,1.); if(B.alive< -1.-far*4.){ p.d=min(1.,p.d+S.dt*7.); } if(p.life>50.&&p.d>.9){p.life=B.heal+B.heal*.5*p.inc;} }   // the heart is gone: it lets go
  // a shot through here?
  let mk=mark[cell(vec3i(round(p.x)))];
  if(mk!=0u){ let k=mk&63u; let b=sh[k];
    if(b.e>0.&&b.tick==(mk>>6u)){
      let u=normalize(b.v); let q=p.x-b.x; let al=clamp(dot(q,-u),0.,length(b.v)*S.dt); let rad=q+u*al; let r=length(rad);
      if(r<S.shotR){
        let h=hash3(id.x,S.time);
        if(p.d<.95){ atomicAdd(&st[k],1);
          if(h.x<.24){ p.life=0.; ps[id.x]=p; return; }
          p.d=1.; F=I; C=mat3x3f(0,0,0,0,0,0,0,0,0); p.life=min(p.life,7.+5.*h.z); p.calm=0.;
          let h2=hash3(id.x+77u,S.time);
          v=v*.3-u*(24.+110.*h.y*h.y)+(h2-.5)*vec3f(64.,44.,64.)+vec3f(0,34.*h.z,0);
        } else { v+=u*4.+(h-.5)*8.; }
      } else if(r<S.shotR*1.9){ let f=1.-(r-S.shotR)/(S.shotR*.9); v+=(u*1500.+rad/r*2300.)*f*f*S.dt; if(p.d<.8){p.d=min(.6,p.d+24.*f*f*S.dt);} }
    }
  }
  // a dash rips what it goes through
  if(S.dash>.5){ let q=p.x-S.hero; let r=length(q); if(r<S.heroR+1.9){ let h=hash3(id.x,S.time); if(p.d<.95&&h.x<.4){ p.d=1.;F=I;p.life=min(p.life,8.+4.*h.y);} v+=(S.heroV*.12+q/max(r,.1)*24.)*.5; } }
  let sp=length(v); if(sp>260.){v*=260./sp;}
  p.x+=v*S.dt; p.v=v; p.c0=C[0]; p.c1=C[1]; p.c2=C[2]; p.f0=F[0]; p.f1=F[1]; p.f2=F[2];
  if(p.life<50.){ p.life-=S.dt; }
  let dl=length(vec2f(p.x.x-DRAIN.x,p.x.z-DRAIN.y)); if(p.d>.8&&dl<DRAIN.z&&p.x.y<FLOOR+1.1){ if(hash3(id.x,S.time).y<S.dt*7.){p.life=0.;} }
  p.x=clamp(p.x,vec3f(2.6),vec3f(f32(NX),S.top,f32(NZ))-3.6);
  if(any(p.x!=p.x)){ p.life=0.; }
  ps[id.x]=p;
}`;

// once a frame: where each body is, where its eyes and heart are, how much jelly is round the hero
// st: [0..SHOTS) hits · then the hero's load, +1..3 push, +4 firm jelly touching · then per body its heart (x,y,z,r) and the heart's hits · bodies x8 · tracks x4
// st[load+5] is the highest bit of jelly
const HB = SHOTS + 8 + BODIES * 5;
export const ST = { load: SHOTS, top: SHOTS + 5, heart: SHOTS + 8, body: HB, track: HB + BODIES * 8, size: HB + BODIES * 8 + TRACKS * 4 };
const reduce = COMMON + /* wgsl */`
@group(0)@binding(0) var<uniform> S:Sim;
@group(0)@binding(1) var<storage,read> ps:array<P>;
@group(0)@binding(5) var<storage,read_write> st:array<atomic<i32>>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=S.count){return;} let p=ps[id.x]; if(p.life<=0.){return;}
  let q=p.x-S.hero; let r=length(q);
  if(r<S.heroR+2.2){ atomicAdd(&st[${ST.load}],1); let n=q/max(r,.1)*16.; atomicAdd(&st[${ST.load + 1}],i32(n.x)); atomicAdd(&st[${ST.load + 2}],i32(n.y)); atomicAdd(&st[${ST.load + 3}],i32(n.z)); if(p.d<.5&&r<S.heroR+1.1&&S.body[p.body].alive>.5){atomicAdd(&st[${ST.load + 4}],1);} }
  let B=S.body[p.body]; let o=${ST.body}+i32(p.body)*8;
  if(p.d<.5&&distance(p.x,B.com)<B.reach*1.3){ let e=(p.x-B.com)*64.; let u=p.v*8.;
    atomicAdd(&st[o],1); atomicAdd(&st[o+1],i32(e.x)); atomicAdd(&st[o+2],i32(e.y)); atomicAdd(&st[o+3],i32(e.z)); atomicAdd(&st[o+4],i32(u.x)); atomicAdd(&st[o+5],i32(u.y)); atomicAdd(&st[o+6],i32(u.z)); }
  if(p.life>50.||p.d>.5){ atomicAdd(&st[o+7],1); }
  atomicMax(&st[${ST.top}],i32(p.x.y*8.));
  if(p.tag>0u){ let t=${ST.track}+i32(p.tag-1u)*4; atomicAdd(&st[t],1); atomicAdd(&st[t+1],i32(p.x.x*256.)); atomicAdd(&st[t+2],i32(p.x.y*256.)); atomicAdd(&st[t+3],i32(p.x.z*256.)); }
}`;

export class Slime {
  constructor(dev, max, gap = 0.5) {
    this.gap = gap; this.weight = (gap / 0.5) ** 3; this.top = NY; this.high = NY;   // fewer, heavier particles on a lighter device
    this.dev = dev; this.max = max; this.count = 0;
    const B = (size, usage) => dev.createBuffer({ size, usage }), U = GPUBufferUsage;
    this.ps = B(max * 128, U.STORAGE | U.COPY_DST | U.COPY_SRC); this.grid = B(CELLS * 16, U.STORAGE); this.mark = B(CELLS * 4, U.STORAGE | U.COPY_DST);
    this.sh = B(SHOTS * 32, U.STORAGE | U.COPY_DST | U.COPY_SRC); this.st = B(ST.size * 4, U.STORAGE | U.COPY_DST | U.COPY_SRC);
    this.uni = B(112 + BODIES * 48, U.UNIFORM | U.COPY_DST); this.data = new ArrayBuffer(112 + BODIES * 48); this.f = new Float32Array(this.data); this.u = new Uint32Array(this.data);
    this.reads = [0, 1, 2].map(() => ({ buf: B(ST.size * 4 + SHOTS * 32, U.MAP_READ | U.COPY_DST), busy: false }));
    this.bodies = Array.from({ length: BODIES }, () => ({ com: [0, 0, 0], reach: 0, acc: [0, 0, 0], squeeze: 0, mu: 9000, alive: 0, heal: 0, crawl: 0 }));
    this.p = { gravity: 115, lambda: 14000, eta: 70, gooEta: 14, tear: 6.2, friction: 0.55, drain: 26, shotR: 1.7, heroR: 3, dash: 0, hero: [74, 6, 60], heroV: [0, 0, 0] };
    const mk = (code, name) => dev.createComputePipeline({ label: name, layout: 'auto', compute: { module: dev.createShaderModule({ code, label: name }), entryPoint: 'main' } });
    const bufs = { 0: this.uni, 1: this.ps, 2: this.grid, 3: this.sh, 4: this.mark, 5: this.st };
    const bg = (pl, ids) => dev.createBindGroup({ layout: pl.getBindGroupLayout(0), entries: ids.map((i) => ({ binding: i, resource: { buffer: bufs[i] } })) });
    const add = (code, name, ids) => { const pl = mk(code, name); return { pl, bg: bg(pl, ids) }; };
    this.clear = add(clear, 'clear', [2]); this.p2g = add(p2g, 'p2g', [0, 1, 2]); this.gu = add(gridUpdate, 'grid', [0, 2]);
    this.shotsP = add(shots, 'shots', [0, 3, 4, 5]); this.g2p = add(g2p, 'g2p', [0, 1, 2, 3, 4, 5]); this.reduce = add(reduce, 'reduce', [0, 1, 5]);
    this.nextShot = 0; this.time = 0;
  }
  // a body's particles, made once: shape(x,y,z) in cells from its middle says how deep inside a point is (>0)
  static make({ room, body, kind, half, shape, gap, tracks = [], noise }) {
    const out = new Float32Array(room * 32), ui = new Uint32Array(out.buffer); let n = 0;
    for (let y = -half[1] + gap / 2; y < half[1]; y += gap) for (let z = -half[2] + gap / 2; z < half[2]; z += gap) for (let x = -half[0] + gap / 2; x < half[0]; x += gap) {
      const j = () => (Math.random() - 0.5) * gap * 0.5, px = x + j(), py = y + j(), pz = z + j(), s = shape(px, py, pz); if (s <= 0 || n >= room) continue;
      const o = n * 32; out[o] = px; out[o + 1] = py; out[o + 2] = pz; let tag = 0; for (const t of tracks) if (Math.hypot(px - t.at[0], py - t.at[1], pz - t.at[2]) < t.r) tag = t.id + 1; ui[o + 7] = tag;
      out[o + 11] = 99; out[o + 15] = Math.min(1, s / 2.5); out[o + 19] = noise ? noise(px, py, pz) : Math.random(); out[o + 20] = 1; ui[o + 23] = body; out[o + 25] = 1; ui[o + 27] = kind; out[o + 30] = 1; n++;
    }
    return { data: out.subarray(0, n * 32), n, room };
  }
  place(tpl, at, centre, vel = [0, 0, 0]) {
    const a = new Float32Array(tpl.room * 32); a.set(tpl.data); for (let i = 0; i < tpl.n; i++) { const o = i * 32; for (let k = 0; k < 3; k++) { a[o + k] += centre[k]; a[o + 4 + k] = vel[k]; } }
    this.dev.queue.writeBuffer(this.ps, at * 128, a); this.count = Math.max(this.count, at + tpl.room);
  }
  shoot(x, v, e = 320) { e /= this.weight; const k = this.nextShot = (this.nextShot + 1) % SHOTS, a = new Float32Array(8); a.set(x, 0); a[3] = e; a.set(v, 4); new Uint32Array(a.buffer)[7] = ++this.tickBase || (this.tickBase = 1); this.tickBase += 4000; this.dev.queue.writeBuffer(this.sh, k * 32, a); return k; }
  uniforms(dt) {
    const f = this.f, u = this.u, p = this.p; f[0] = dt; f[1] = this.time; f[2] = Math.random(); u[3] = this.count; f[4] = p.gravity; f[5] = p.lambda; f[6] = p.eta; f[7] = p.gooEta;
    f.set(p.hero, 8); f[11] = p.heroR; f.set(p.heroV, 12); f[15] = p.dash; f[16] = p.tear; f[17] = p.friction; f[18] = p.drain; f[19] = p.shotR; f[20] = this.top; f[21] = this.weight; f[22] = 1 / 60;
    this.bodies.forEach((b, i) => { const o = 24 + i * 12; f.set(b.com, o); f[o + 3] = b.reach; f.set(b.acc, o + 4); f[o + 7] = b.squeeze; f[o + 8] = b.mu; f[o + 9] = b.alive; f[o + 10] = b.heal; f[o + 11] = b.crawl; });
    this.dev.queue.writeBuffer(this.uni, 0, this.data);
  }
  // the storeys to work on: over every body, over the highest splash seen, with room to rise
  roof() { let t = 14; for (const b of this.bodies) if (b.reach && b.com[1] > 0) t = Math.max(t, b.com[1] + b.reach * 0.8); this.top = Math.min(NY, Math.max(t, this.high + 5, this.top - 0.25)); }
  // one frame of simulation: `n` steps of dt
  step(enc, frame, n) {
    this.time += frame; this.roof(); this.uniforms(frame / n);
    const run = (c, k, x, y = 1) => { c.setPipeline(k.pl); c.setBindGroup(0, k.bg); c.dispatchWorkgroups(x, y); };
    const cells = NX * NZ * Math.ceil(this.top), cw = 1024, ch = Math.ceil(cells / 65536), pw = Math.ceil(this.count / 64); if (!pw) return;
    const c = enc.beginComputePass();
    for (let i = 0; i < n; i++) { run(c, this.clear, cw, ch); run(c, this.p2g, pw); run(c, this.gu, cw, ch); run(c, this.shotsP, SHOTS); run(c, this.g2p, pw); }
    c.end();
    // the tallies start again, the hits and the heart's place and wounds stay
    enc.clearBuffer(this.st, ST.load * 4, 32); enc.clearBuffer(this.st, ST.body * 4, (ST.size - ST.body) * 4);
    const r = enc.beginComputePass(); run(r, this.reduce, pw); r.end();
  }
  setHeart(i, x, r) { this.dev.queue.writeBuffer(this.st, (ST.heart + i * 5) * 4, new Int32Array(x ? [x[0] * 64, x[1] * 64, x[2] * 64, r * 64] : [0, 0, 0, 0, 0])); }
  readBegin(enc) { const r = this.reads.find((q) => !q.busy); if (!r) return null; r.busy = true; enc.copyBufferToBuffer(this.st, 0, r.buf, 0, ST.size * 4); enc.copyBufferToBuffer(this.sh, 0, r.buf, ST.size * 4, SHOTS * 32); r.com = this.bodies.map((b) => [...b.com]); r.time = this.time; return r; }
  async readEnd(r) { if (!r) return; await r.buf.mapAsync(GPUMapMode.READ); const raw = r.buf.getMappedRange().slice(0); this.high = new Int32Array(raw)[ST.top] / 8; r.buf.unmap(); r.busy = false; return { n: new Int32Array(raw, 0, ST.size), shots: new Float32Array(raw, ST.size * 4), com: r.com, time: r.time }; }
}
