// look.js — the picture: every pixel is a traced ray. The jelly is a density field (from the particles, every frame): a ray
// bends in, is tinted by how much jelly it crosses, bends out and sees what is behind. The sun is traced too: photons go
// through the same field and land on the floor, so a body throws coloured light. No textures, no models.
import { NX, NY, NZ, COMMON, FLOOR, RIM, TRACKS } from './sim.js?v=1';
export const BALLS = 72;
const RS = 1.5, VX = NX * RS, VY = 60, VZ = NZ * RS, OB = 6, CX = 3 * NX, CZ = 3 * NZ;   // field resolution · its empty-space blocks · the floor's light map
const wg = (n, k) => Math.ceil(n / k);

const V = /* wgsl */`
const RS=${RS}; const VD=vec3f(${VX}.,${VY}.,${VZ}.); const VI=vec3i(${VX},${VY},${VZ});
const FY=${FLOOR}.35; const DY=${FLOOR + RIM}.35;
const SUN=vec3f(-.473,.600,-.645); const SUNC=vec3f(1.0,.80,.56)*9.;
const FD=vec3i(${wg(VX, 4)},${wg(VY, 4)},${wg(VZ, 4)});
fn vi(c:vec3i)->i32{ return (c.x+VI.x*(c.z+VI.z*c.y))*8; }
fn uvw(p:vec3f)->vec3f{ return (p*RS+.5)/VD; }
`;

const splat = COMMON + V + /* wgsl */`
@group(0)@binding(0) var<uniform> S:Sim;
@group(0)@binding(1) var<storage,read> ps:array<P>;
@group(0)@binding(2) var<storage,read_write> vox:array<atomic<i32>>;
@group(0)@binding(7) var<storage,read_write> flag:array<atomic<u32>>;
const TINT=array<vec3f,6>(vec3f(.150,.022,.36), vec3f(.014,.30,.14), vec3f(.010,.060,.30), vec3f(.26,.075,.014), vec3f(.13,.21,.018), vec3f(.02,.30,.34));
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=S.count){return;} let p=ps[id.x]; if(p.life<=0.){return;}
  let x=p.x*RS; let bx=floor(x-.5); let fx=x-bx;
  var w=array<vec3f,3>(.5*(1.5-fx)*(1.5-fx), .75-(fx-1.)*(fx-1.), .5*(fx-.5)*(fx-.5));
  { let a=(vec3i(bx)-1)/4; let b=(vec3i(bx)+3)/4; for(var k=a.z;k<=b.z;k++){for(var j=a.y;j<=b.y;j++){for(var i=a.x;i<=b.x;i++){ let q=clamp(vec3i(i,j,k),vec3i(0),FD-1); let u=q.x+FD.x*(q.z+FD.z*q.y); if(atomicLoad(&flag[u])==0u){atomicStore(&flag[u],1u);} }}} }
  let m=4096.*min(1.,p.life*1.2)*S.weight; let a=TINT[p.kind]*4.;
  for(var k=0;k<3;k++){for(var j=0;j<3;j++){for(var i=0;i<3;i++){
    let c=vec3i(bx)+vec3i(i,j,k); if(any(c<vec3i(0))||any(c>=VI)){continue;}
    let ww=w[i].x*w[j].y*w[k].z*m; let o=vi(c);
    atomicAdd(&vox[o],i32(ww)); atomicAdd(&vox[o+1],i32(ww*p.d)); atomicAdd(&vox[o+2],i32(ww*p.skin)); atomicAdd(&vox[o+3],i32(ww*p.inc));
    atomicAdd(&vox[o+4],i32(ww*a.x)); atomicAdd(&vox[o+5],i32(ww*a.y)); atomicAdd(&vox[o+6],i32(ww*a.z));
  }}}
}`;

const resolve = V + /* wgsl */`
@group(0)@binding(2) var<storage,read> vox:array<i32>;
@group(0)@binding(7) var<storage,read> flag:array<u32>;
@group(0)@binding(3) var A:texture_storage_3d<rgba16float,write>;
@group(0)@binding(4) var B:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){
  let c=vec3i(id); if(any(c>=VI)){return;} let fq=c/4; if(flag[fq.x+FD.x*(fq.z+FD.z*fq.y)]==0u){ textureStore(A,c,vec4f(0)); textureStore(B,c,vec4f(0)); return; }
  var m=0.; var s=vec3f(0); var t=vec3f(0); const w=array<f32,3>(.25,.5,.25);
  for(var k=-1;k<=1;k++){for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){
    var q=c+vec3i(i,j,k); if(any(q<vec3i(0))||any(q>=VI)){continue;}
    let o=vi(q); let d=vox[o]; if(d==0){continue;} let ww=w[i+1]*w[j+1]*w[k+1];
    m+=ww*f32(d); s+=ww*vec3f(f32(vox[o+1]),f32(vox[o+2]),f32(vox[o+3])); t+=ww*vec3f(f32(vox[o+4]),f32(vox[o+5]),f32(vox[o+6]));
  }}}
  let inv=1./max(m,1.); textureStore(A,c,vec4f(min(m/4096./2.37,1.6),s*inv)); textureStore(B,c,vec4f(t*inv*.25,0.));
}`;

const occ = V + /* wgsl */`
@group(0)@binding(3) var A:texture_3d<f32>;
@group(0)@binding(4) var O:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){
  let b=vec3i(id)*${OB}; var m=0.;
  for(var k=-1;k<=${OB};k++){for(var j=-1;j<=${OB};j++){for(var i=-1;i<=${OB};i++){ m=max(m,textureLoad(A,clamp(b+vec3i(i,j,k),vec3i(0),VI-1),0).x); }}}
  textureStore(O,vec3i(id),vec4f(m));
}`;

// how much jelly stands between a place and the sun (rgb), and over it (a)
const lightVol = COMMON + V + /* wgsl */`
@group(0)@binding(3) var A:texture_3d<f32>;
@group(0)@binding(4) var L:texture_storage_3d<rgba16float,write>;
@group(0)@binding(5) var B:texture_3d<f32>;
@group(0)@binding(6) var sm:sampler;
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){
  let p=(vec3f(id)+.5)*2.; if(p.x>f32(NX)||p.z>f32(NZ)){return;}
  var t=vec3f(0); var up=0.; let j=hash(vec3f(id))*.6;
  for(var i=0;i<20;i++){ let q=p+SUN*(1.+j+f32(i)*2.); if(q.y>40.){break;} let d=textureSampleLevel(A,sm,uvw(q),0.).x; if(d>.05){ t+=smoothstep(.15,.6,d)*2.*(textureSampleLevel(B,sm,uvw(q),0.).rgb+.02); } }
  for(var i=0;i<9;i++){ let q=p+vec3f(.2,1.,.25)*(1.5+f32(i)*3.); up+=smoothstep(.15,.6,textureSampleLevel(A,sm,uvw(q),0.).x)*3.; }
  textureStore(L,vec3i(id),vec4f(t,up));
}`;

const MARCH = /* wgsl */`
fn dens(p:vec3f)->f32{ return textureSampleLevel(A,sm,uvw(p),0.).x; }
fn grad(p:vec3f,e:f32)->vec3f{ return vec3f(dens(p-vec3f(e,0,0))-dens(p+vec3f(e,0,0)),dens(p-vec3f(0,e,0))-dens(p+vec3f(0,e,0)),dens(p-vec3f(0,0,e))-dens(p+vec3f(0,0,e))); }
const ISO=.42;
fn box(ro:vec3f,rd:vec3f,a:vec3f,b:vec3f)->vec2f{ let i=1./rd; let t0=(a-ro)*i; let t1=(b-ro)*i; let n=min(t0,t1); let f=max(t0,t1); return vec2f(max(max(n.x,n.y),n.z),min(min(f.x,f.y),f.z)); }
// the first surface of jelly along a ray, or -1; whole empty blocks are stepped over
fn march(ro:vec3f,rd0:vec3f,tmin:f32,tmax:f32,st:f32)->f32{
  let rd=rd0+vec3f(1e-5); let bb=box(ro,rd,vec3f(3.,2.,3.),vec3f(f32(NX)-3.,39.,f32(NZ)-3.)); var t=max(bb.x,tmin); let te=min(bb.y,tmax); if(t>=te){return -1.;}
  let bs=${OB}./RS; var last=t; 
  for(var i=0;i<150;i++){
    if(t>=te){return -1.;} let p=ro+rd*t;
    let cell=floor((p*RS+.5)/${OB}.); let o=textureLoad(O,vec3i(cell),0).x;
    if(o<ISO){ let lo=(cell*${OB}.-.5)/RS; let far=(select(lo,lo+bs,rd>vec3f(0))-p)/rd; last=t; t+=max(min(min(far.x,far.y),far.z),0.)+.04; continue; }
    if(dens(p)>ISO){ var a=last; var b=t; for(var k=0;k<5;k++){ let m=(a+b)*.5; if(dens(ro+rd*m)>ISO){b=m;}else{a=m;} } return b; }
    last=t; t+=st;
  } return -1.;
}`;

const photons = COMMON + V + /* wgsl */`
struct Fr { eye:vec3f, t:f32, right:vec3f, fov:f32, up:vec3f, asp:f32, fwd:vec3f, spp:f32, hero:vec3f, heroR:f32, face:vec3f, goo:f32, jit:vec2f, blend:f32, st:f32, ex:f32, n:f32, dof:f32, focus:f32 }
@group(0)@binding(0) var<uniform> R:Fr;
@group(0)@binding(1) var<storage,read_write> ph:array<atomic<u32>>;
@group(0)@binding(3) var A:texture_3d<f32>;
@group(0)@binding(4) var O:texture_3d<f32>;
@group(0)@binding(5) var B:texture_3d<f32>;
@group(0)@binding(6) var sm:sampler;
${MARCH}
fn land(x:vec2f,c:vec3f){ let q=x*3.-.5; let b=floor(q); let f=q-b; 
  for(var j=0;j<2;j++){for(var i=0;i<2;i++){ let u=vec2i(b)+vec2i(i,j); if(u.x<0||u.y<0||u.x>=${CX}||u.y>=${CZ}){continue;}
    let w=select(1.-f.x,f.x,i==1)*select(1.-f.y,f.y,j==1); let o=(u.x+u.y*${CX})*4; let v=vec3u(c*w*2048.); atomicAdd(&ph[o],v.x); atomicAdd(&ph[o+1],v.y); atomicAdd(&ph[o+2],v.z); }} }
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
  let h=vec2f(hash(vec3f(vec2f(id.xy),1.3)),hash(vec3f(vec2f(id.xy),7.7)));
  let g=(vec2f(id.xy)+.25+.5*h)/6.; if(g.x>f32(NX)||g.y>f32(NZ)){return;}
  let fl=select(DY,FY,inPool(g.x,g.y)); let land0=vec3f(g.x,fl,g.y); let D=-SUN; let far=70.; var o=land0-D*far; var c=vec3f(1.); var d=D;
  // the hero stands in the way
  let oc=o-R.hero; let b=dot(oc,d); if(b*b-dot(oc,oc)+R.heroR*R.heroR>0.){ return; }
  let t=march(o,d,0.,far,.7); if(t<0.){ land(g,vec3f(.25)); return; }
  var p=o+d*t; let n=normalize(grad(p,1.)+vec3f(1e-6)); let cs=max(dot(-d,n),0.); c*=1.-(.02+.98*pow(1.-cs,5.)); 
  let r=refract(d,n,1./1.34); if(dot(r,r)>.1){d=r;} p+=d*.5; var tau=vec3f(0); var out=0;
  for(var i=0;i<64;i++){
    let q=dens(p); if(q<ISO*.9){ if(out==0){ let m=normalize(-grad(p-d*.3,1.)+vec3f(1e-6)); let e=refract(d,m,1.34); if(dot(e,e)>.1){ d=e; } else { tau+=1.2; } } out=1; let tt=march(p,d,.4,far,.8); if(tt<0.){ break; } p+=d*(tt+.3); out=0; continue; }
    tau+=(textureSampleLevel(B,sm,uvw(p),0.).rgb+.018)*.8*min(q*1.4,1.); p+=d*.8; if(p.y<fl){break;}
  }
  if(d.y<-.05){ p+=d*((p.y-fl)/-d.y); } land(p.xz,c*exp(-tau)*.25);
}`;

const caust = V + COMMON + /* wgsl */`
@group(0)@binding(1) var<storage,read_write> ph:array<u32>;
@group(0)@binding(2) var K:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
  let c=vec2i(id.xy); if(c.x>=${CX}||c.y>=${CZ}){return;} var s=vec3f(0); var w=0.;
  for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){ let q=c+vec2i(i,j); if(q.x<0||q.y<0||q.x>=${CX}||q.y>=${CZ}){continue;} let k=f32((2-abs(i))*(2-abs(j))); let o=(q.x+q.y*${CX})*4; s+=k*vec3f(f32(ph[o]),f32(ph[o+1]),f32(ph[o+2])); w+=k; }}
  textureStore(K,c,vec4f(s/w/2048.,1.));
}`;
const trail = COMMON + V + /* wgsl */`
@group(0)@binding(0) var<uniform> S:Sim;
@group(0)@binding(1) var<storage,read_write> tr:array<vec4f>;
@group(0)@binding(2) var TR:texture_storage_2d<rgba16float,write>;
@group(0)@binding(3) var A:texture_3d<f32>;
@group(0)@binding(5) var B:texture_3d<f32>;
@group(0)@binding(6) var sm:sampler;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
  let c=vec2i(id.xy); if(c.x>=${CX}||c.y>=${CZ}){return;} let i=c.x+c.y*${CX}; let x=(vec2f(c)+.5)/3.; let y=select(${FLOOR + RIM}.,${FLOOR}.,inPool(x.x,x.y))+.9;
  let p=uvw(vec3f(x.x,y,x.y)); let a=textureSampleLevel(A,sm,p,0.); var t=tr[i]; let on=smoothstep(.16,.42,a.x); let h=hash(vec3f(vec2f(c),3.));
  if(on>0.){ let b=textureSampleLevel(B,sm,p,0.).rgb; t=vec4f(mix(t.rgb,b,on*.35),max(t.a,on*(.72+.28*h))); }
  t.a=max(0.,t.a-S.pad0*(.05+.10*h*h)-S.pad0*.05*(1.-t.a)); tr[i]=t; textureStore(TR,c,t);
}`;
const phClear = /* wgsl */`@group(0)@binding(1) var<storage,read_write> ph:array<vec4u>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){ if(id.x<${CX * CZ}u){ph[id.x]=vec4u(0);} }`;
const voxClear = /* wgsl */`@group(0)@binding(2) var<storage,read_write> vox:array<vec4i>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){ let i=id.x+id.y*65536u; if(i<${VX * VY * VZ * 2}u){vox[i]=vec4i(0);} }`;

const FR = /* wgsl */`struct Fr { eye:vec3f, t:f32, right:vec3f, fov:f32, up:vec3f, asp:f32, fwd:vec3f, spp:f32, hero:vec3f, heroR:f32, face:vec3f, goo:f32, jit:vec2f, blend:f32, st:f32, ex:f32, n:f32, dof:f32, focus:f32 }`;

const trace = COMMON + V + FR + /* wgsl */`
struct Ball { x:vec3f, r:f32, look:vec3f, kind:f32 }
struct Balls { b:array<Ball,${BALLS}> }
@group(0)@binding(0) var<uniform> R:Fr;
@group(0)@binding(1) var<uniform> Q:Balls;
@group(0)@binding(2) var OUT:texture_storage_2d<rgba16float,write>;
@group(0)@binding(3) var A:texture_3d<f32>;
@group(0)@binding(4) var O:texture_3d<f32>;
@group(0)@binding(5) var B:texture_3d<f32>;
@group(0)@binding(6) var sm:sampler;
@group(0)@binding(7) var L:texture_3d<f32>;
@group(0)@binding(8) var K:texture_2d<f32>;
@group(0)@binding(9) var TR:texture_2d<f32>;
${MARCH}
fn n2(p:vec2f)->f32{ let i=floor(p); let f=p-i; let u=f*f*(3.-2.*f); return mix(mix(hash(vec3f(i,1.)),hash(vec3f(i+vec2f(1,0),1.)),u.x),mix(hash(vec3f(i+vec2f(0,1),1.)),hash(vec3f(i+vec2f(1,1),1.)),u.x),u.y); }
fn n3(p:vec3f)->f32{ let i=floor(p); let f=p-i; let u=f*f*(3.-2.*f); 
  let a=mix(mix(hash(i),hash(i+vec3f(1,0,0)),u.x),mix(hash(i+vec3f(0,1,0)),hash(i+vec3f(1,1,0)),u.x),u.y); let k=i+vec3f(0,0,1);
  let b=mix(mix(hash(k),hash(k+vec3f(1,0,0)),u.x),mix(hash(k+vec3f(0,1,0)),hash(k+vec3f(1,1,0)),u.x),u.y); return mix(a,b,u.z); }
fn fbm(p:vec2f)->f32{ return n2(p)*.5+n2(p*2.03+7.)*.25+n2(p*4.1+3.)*.125+n2(p*8.3)*.0625; }
// the sun comes through tall windows: broad bands of light with soft edges
fn windows(p:vec3f)->f32{ let s=p+SUN*((-45.-p.z)/SUN.z); let u=abs(fract(s.x/46.+.18)-.5)*46.; let e=8.; let a=1.-smoothstep(17.-e,17.+e,u); let bar=smoothstep(.1,2.2,abs(u-0.)); let sill=smoothstep(6.,12.,s.y); return mix(.34,1.,a)*sill; }
fn sky(d:vec3f)->vec3f{ return mix(vec3f(2.6,2.2,1.75),vec3f(1.0,1.5,2.3),clamp(d.y*1.6,0.,1.))*.52; }
// what a reflection or a missed ray sees: the bathhouse hall
fn hall(ro:vec3f,rd0:vec3f)->vec3f{
  let rd=rd0+vec3f(1e-5); let a=vec3f(-70.,FY,-45.); let b=vec3f(218.,118.,190.); let i=1./rd; let f=max((a-ro)*i,(b-ro)*i); let t=min(min(f.x,f.y),f.z); let p=ro+rd*t;
  var c=vec3f(.150,.122,.105)*(.55+.45*n2(p.xz*.07+p.yy*.05));
  if(t==f.y){ if(rd.y>0.){ let g=abs(fract(p.xz/36.)-.5); let r=max(g.x,g.y); c=mix(vec3f(.16,.13,.115),vec3f(.07,.06,.055),step(.40,r)); let sk=length((p.xz-vec2f(74.,60.))/vec2f(52.,22.)); c=mix(c,sky(rd)*.8,1.-smoothstep(.97,1.,sk)); } else { c=vec3f(.13,.115,.10); } }
  else if(t==f.z&&rd.z<0.){ let u=abs(fract(p.x/46.+.18)-.5)*46.; let h=p.y-FY; let arch=select(u,length(vec2f(u,h-70.)),h>70.); let win=(1.-smoothstep(16.4,17.,arch))*smoothstep(7.,7.6,h); let mull=max(1.-smoothstep(.3,.6,abs(u)),1.-smoothstep(.3,.6,abs(fract(h/16.)*16.-8.))); c=mix(c*1.3,sky(rd)*1.15,win*(1.-mull)); }
  else if(t==f.x&&rd.x<0.){ let u=abs(fract(p.z/52.)-.5)*52.; let win=(1.-smoothstep(12.,12.6,u))*smoothstep(16.,17.,p.y)*(1.-smoothstep(80.,81.,p.y)); c=mix(c,sky(rd)*.75,win); }
  return c;
}
struct Hit { t:f32, n:vec3f, id:f32, k:i32 }
fn sph(ro:vec3f,rd:vec3f,c:vec3f,r:f32)->f32{ let o=ro-c; let b=dot(o,rd); let h=b*b-dot(o,o)+r*r; if(h<0.){return -1.;} return -b-sqrt(h); }
fn cap(ro:vec3f,rd:vec3f,pa:vec3f,pb:vec3f,r:f32)->f32{ let ba=pb-pa; let oa=ro-pa; let bb=dot(ba,ba); let bd=dot(ba,rd); let bo=dot(ba,oa); let ro2=dot(rd,oa); let oo=dot(oa,oa); let a=bb-bd*bd; let b=bb*ro2-bo*bd; let c=bb*oo-bo*bo-r*r*bb; var h=b*b-a*c; if(h<0.){return -1.;} let t=(-b-sqrt(h))/a; let y=bo+t*bd; if(y>0.&&y<bb){return t;} let oc=select(ro-pb,oa,y<=0.); let k=dot(rd,oc); h=k*k-dot(oc,oc)+r*r; if(h>0.){return -k-sqrt(h);} return -1.; }
// what is hard: floor 1, pool wall 2, deck 3, column 4, hero 5, balls 6 (eyes, heart, shots), hall 0
fn solid(ro:vec3f,rd:vec3f,tm:f32)->Hit{
  var h=Hit(1e5,vec3f(0,1,0),0.,0);
  if(rd.y<-1e-4){ let td=(DY-ro.y)/rd.y; let pd=ro+rd*td;
    if(ro.y>DY&&!inPool(pd.x,pd.z)){ if(td>tm){ h=Hit(td,vec3f(0,1,0),3.,0); } }
    else { let tf=(FY-ro.y)/rd.y; let pf=ro+rd*tf; if(inPool(pf.x,pf.z)&&tf>tm){ h=Hit(tf,vec3f(0,1,0),1.,0); } } }
  // the pool's four walls, from inside
  if(h.id==0.){ let tx=(select(X0,X1,rd.x>0.)-ro.x)/rd.x; let tz=(select(Z0,Z1,rd.z>0.)-ro.z)/rd.z; let t=min(tx,tz); let y=ro.y+rd.y*t; if(t>tm&&y<DY&&y>FY-1.&&(inPool(ro.x,ro.z)||rd.y<0.)){ h=Hit(t,select(vec3f(0,0,-sign(rd.z)),vec3f(-sign(rd.x),0,0),tx<tz),2.,0); } }
  for(var i=0;i<6;i++){ let c=vec2f(select(19.,129.,i%2==1)+0.*f32(i),-3.+f32(i/2)*51.); let o=ro.xz-c; let a=dot(rd.xz,rd.xz); let b=dot(o,rd.xz); 
    let rr=select(3.1,4.3,false); let q=b*b-a*(dot(o,o)-rr*rr); if(i/2==0&&q>0.){ let t=(-b-sqrt(q))/a; let y=ro.y+rd.y*t; if(t>tm&&t<h.t&&y>DY){ h=Hit(t,normalize(vec3f(o.x+rd.x*t,0.,o.y+rd.z*t)),4.,i); } } }
  let th=sph(ro,rd,R.hero,R.heroR); if(th>tm&&th<h.t){ h=Hit(th,(ro+rd*th-R.hero)/R.heroR,5.,0); }
  for(var i=0;i<i32(R.n);i++){ let q=Q.b[i]; if(q.kind>1.5){ let e=cap(ro,rd,q.x-q.look*3.6,q.x,q.r); if(e>tm&&e<h.t){ h=Hit(e,-rd,6.,i); } continue; } let t=sph(ro,rd,q.x,q.r); if(t>tm&&t<h.t){ h=Hit(t,(ro+rd*t-q.x)/q.r,6.,i); } }
  return h;
}
fn sunAt(p:vec3f,n:vec3f)->vec3f{ // through whatever jelly is in the way, and past the hero
  let c=max(dot(n,SUN),0.); if(c<=0.){return vec3f(0);} let l=textureSampleLevel(L,sm,(p+n*1.2)/2./vec3f(textureDimensions(L)),0.);
  var v=windows(p); if(sph(p+n*.05,SUN,R.hero,R.heroR)>0.){v=0.;} return SUNC*c*v*exp(-l.rgb*1.1); }
fn amb(p:vec3f,n:vec3f)->vec3f{ let l=textureSampleLevel(L,sm,(p+n*1.)/2./vec3f(textureDimensions(L)),0.); let o=.35+.65*exp(-l.a*.16); let hr=p-R.hero; let hd=length(hr); let ho=1.-.55*clamp(dot(-hr/hd,n),0.,1.)*pow(R.heroR/max(hd,R.heroR),2.);
  return mix(vec3f(.42,.36,.32),vec3f(.92,1.02,1.16),.5+.5*n.y)*o*ho*exp(-l.rgb*.35); }
fn tiles(q:vec2f,s:f32,g:f32)->vec4f{ let c=floor(q/s); let f=(q/s-c-.5)*s; let e=s*.5-abs(f); let m=min(e.x,e.y); let r=hash(vec3f(c,s)); // x,y tilt · z grout · w tile's own
  let b=smoothstep(g,g+.22,m); let k=(1.-b)*select(vec2f(0,sign(f.y)),vec2f(sign(f.x),0),e.x<e.y); return vec4f(k*.55+(vec2f(hash(vec3f(c,3.)),hash(vec3f(c,5.)))-.5)*.035,1.-b,r); }
fn ggx(n:vec3f,v:vec3f,l:vec3f,a:f32)->f32{ let h=normalize(v+l); let d=max(dot(n,h),0.); let q=d*d*(a*a-1.)+1.; return a*a/(3.1416*q*q)*.25/max(.1,dot(l,h)*dot(l,h)); }
fn shade(ro:vec3f,rd:vec3f,h:Hit,deep:bool)->vec3f{
  if(h.id==0.){return hall(ro,rd);} let p=ro+rd*h.t; var n=h.n; var alb=vec3f(.5); var ro_=.4; var f0=.04; var direct=vec3f(0); var spec=1.; var wet=0.; var hot=vec3f(0); let px=h.t*R.fov/520.;
  let fade=1.-smoothstep(.12,.5,px);
  if(h.id==1.||h.id==2.){
    var q=p.xz; if(h.id==2.){ q=select(vec2f(p.x,p.y-FY),vec2f(p.z,p.y-FY),abs(h.n.x)>.5); }
    let t=tiles(q,7.4,.16); let big=fbm(q*.045+3.); alb=mix(vec3f(.070,.150,.158),vec3f(.096,.188,.190),t.w)*(.74+.55*big); var gr=t.z*fade; var tl=t.xy*fade*.24;
    var mos=false; let edge=min(min(p.x-X0,X1-p.x),min(p.z-Z0,Z1-p.z)); if(h.id==1.){ let dr=length(p.xz-DRAIN.xy); mos=(dr>9.&&dr<15.6)||(edge>3.7&&edge<7.4); } else { mos=p.y-FY>1.4; }
    if(mos){ var m=q; if(h.id==1.&&edge>8.){ let a=atan2(p.x-DRAIN.x,p.z-DRAIN.y)*12.41; m=vec2f(a*.995,length(p.xz-DRAIN.xy)); } let k=tiles(m,1.1,.07); let row=i32(floor(m.x/1.1))+i32(floor(m.y/1.1))*2; let sel=((row%5)+5)%5;
      alb=select(select(vec3f(.44,.39,.30),vec3f(.045,.095,.115),sel<3),vec3f(.40,.145,.065),sel==3)*(.8+.4*k.w); gr=k.z*fade*fade; tl=k.xy*fade*.4; }
    alb=mix(alb,alb*.42,gr); wet=smoothstep(.52,.64,fbm(q*.026+11.))*.7; ro_=mix(.20,.055,wet); tl*=1.-wet*.8;
    let tx=p.xz/vec2f(f32(NX),f32(NZ)); let sl=textureSampleLevel(TR,sm,tx,0.); if(h.id==1.&&sl.a>.02){ let e=vec2f(1./f32(NX),1./f32(NZ))*.5; let gx=textureSampleLevel(TR,sm,tx+vec2f(e.x,0),0.).a-textureSampleLevel(TR,sm,tx-vec2f(e.x,0),0.).a; let gz=textureSampleLevel(TR,sm,tx+vec2f(0,e.y),0.).a-textureSampleLevel(TR,sm,tx-vec2f(0,e.y),0.).a;
      let k=smoothstep(.12,.34,sl.a); let ink=exp(-sl.rgb*9.); alb=mix(alb,alb*ink*1.25+ink*ink*.085,k*min(1.,sl.a*1.4)); ro_=mix(ro_,.05,k); tl=mix(tl,vec2f(-gx,-gz)*.42+(vec2f(n2(p.xz*1.6),n2(p.xz*1.6+9.))-.5)*.10,k); f0=mix(f0,.055,k); }
    if(h.id==1.){ n=normalize(vec3f(tl.x,1.,tl.y)); }
    if(h.id==1.){ let dr=length(p.xz-DRAIN.xy); if(dr<DRAIN.z+1.){ let ring=smoothstep(DRAIN.z,DRAIN.z+.25,dr); let sb=smoothstep(.20,.34,abs(fract(p.x*.62)-.5)); alb=mix(mix(vec3f(.004),vec3f(.19,.145,.075),sb),vec3f(.20,.155,.085),ring); ro_=.25; f0=mix(mix(.0,.35,sb),.4,ring); }
      direct=SUNC*max(dot(n,SUN),0.)*textureSampleLevel(K,sm,p.xz/vec2f(f32(NX),f32(NZ)),0.).rgb*windows(p); }
    else { direct=sunAt(p,n); }
  } else if(h.id==3.){ let edge=max(max(X0-p.x,p.x-X1),max(Z0-p.z,p.z-Z1)); let cop=edge<5.; let t=select(tiles(p.xz,14.,.08),vec4f(0,0,1.-smoothstep(0.,.12,abs(fract((p.x+p.z)/20.)-.5)*20.),.5),cop);
    let v=fbm(p.xz*.06); let vein=1.-smoothstep(0.,.03,abs(fbm(p.xz*.09+v*2.)-.45)); alb=mix(vec3f(.40,.36,.31),vec3f(.31,.27,.235),v)*(.9+.2*t.w); alb=mix(alb,alb*.72,vein*.6); if(cop){alb=vec3f(.50,.46,.40)*(.86+.28*v);} alb*=1.-.35*t.z*fade; ro_=.62; 
    if(cop&&edge<.7){ let k=1.-edge/.7; let o=select(vec3f(0,0,select(1.,-1.,p.z>Z1)),vec3f(select(1.,-1.,p.x>X1),0,0),p.x<X0||p.x>X1); n=normalize(n+o*k*.9); }
    direct=SUNC*max(dot(n,SUN),0.)*textureSampleLevel(K,sm,p.xz/vec2f(f32(NX),f32(NZ)),0.).rgb*windows(p); if(p.x<1.||p.z<1.||p.x>f32(NX)-1.||p.z>f32(NZ)-1.){direct=SUNC*n.y*.6*windows(p);}
  } else if(h.id==4.){ let a=atan2(n.x,n.z); let fl=cos(a*16.); n=normalize(n+vec3f(n.z,0,-n.x)*sin(a*16.)*.22); alb=vec3f(.46,.41,.35)*(.8+.2*fl)*(.85+.3*n2(vec2f(a*4.,p.y*.2))); direct=sunAt(p,n); ro_=.45;
  } else if(h.id==5.){ alb=vec3f(.86,.85,.82); ro_=.13; let f=R.face; let r=normalize(cross(vec3f(0,1,0),f)); let u=cross(f,r); let q=vec3f(dot(n,r),dot(n,u),dot(n,f)); 
    if(q.z>0.){ let e=length((vec2f(abs(q.x)-.33,q.y-.20))/vec2f(.155,.27)); alb=mix(vec3f(.012),alb,smoothstep(.95,1.05,e)); }
    let g=1.-smoothstep(-.35,.15,n.y+.25*n3(p*1.4)-R.goo*.9+.35); alb=mix(alb,alb*exp(-vec3f(1.6,.12,2.6)*1.),g*min(R.goo*2.,1.)); direct=sunAt(p,n);
  } else { let q=Q.b[h.k]; 
    if(q.kind<.5){ let c=dot(n,q.look); alb=mix(vec3f(.90,.89,.85),vec3f(.10,.065,.02),smoothstep(.80,.815,c)); alb=mix(alb,vec3f(.006),smoothstep(.90,.91,c)); ro_=.06; }
    else if(q.kind<1.5){ alb=vec3f(.62,.035,.045)*(.7+.5*n3(n*3.+R.t*.2)); let v=1.-smoothstep(0.,.10,abs(n3(n*2.3+4.)-.5)); alb=mix(alb,vec3f(.23,.0,.03),v); ro_=.12; hot=vec3f(3.4,1.9,.8)*(.6+.4*q.look.x)*(1.-.55*v); }
    else { return vec3f(1.,.86,.58)*3.4; }
    direct=sunAt(p,n);
  }
  let v=-rd; let fr=f0+(1.-f0)*pow(1.-max(dot(n,v),0.),5.)*(1.-ro_*.7);
  var c=hot+alb*(direct*.3183+amb(p,n)*.62);
  if(h.id==3.){f0=.02;} var rf=reflect(rd,n); if(h.id==1.&&rf.y<.02){rf.y=.02;rf=normalize(rf);}
  var e=vec3f(0); if(deep){ e=hall(p,rf); if(h.id==1.||h.id==5.||h.id==3.){ let tj=march(p,rf,.8,60.,1.2); if(tj>0.){ let k=p+rf*tj; let g=normalize(grad(k,1.2)+vec3f(1e-6)); let a=textureSampleLevel(B,sm,uvw(k-g),0.).rgb; let l=textureSampleLevel(L,sm,k/2./vec3f(textureDimensions(L)),0.);
        e=exp(-a*7.)*(SUNC*windows(k)*exp(-l.rgb*.6)*.16+amb(k,g)*.7); }
      let hs=solid(p,rf,.3); if(hs.id>4.5&&(tj<0.||hs.t<tj)){ e=vec3f(.5,.49,.46)*(amb(p+rf*hs.t,hs.n)+direct*.05); } } }
  else { e=hall(p,rf)*.7; }
  let rough=mix(1.,.55,smoothstep(.05,.45,ro_)); c+=e*fr*rough*select(1.,.35,h.id==3.); c+=direct*ggx(n,v,SUN,max(ro_*ro_,.012))*fr/max(f0,.02)*.05*step(.01,f0);
  return c;
}
fn jelly(ro:vec3f,rd:vec3f,t:f32,s:Hit)->vec3f{
  var p=ro+rd*t; let a0=textureSampleLevel(A,sm,uvw(p-0.*rd),0.); var n=normalize(grad(p,1.1)*.5+grad(p,2.3)*.5+vec3f(1e-6));
  let inn=textureSampleLevel(A,sm,uvw(p-n*.6),0.); let goo=inn.y; let flesh=smoothstep(.72,.98,inn.z)*(1.-goo);   // a face that was inside before it was cut
  let mn=vec3f(n3(p*1.7),n3(p*1.7+9.),n3(p*1.7+17.))-.5; let mf=vec3f(n3(p*4.3),n3(p*4.3+9.),n3(p*4.3+17.))-.5; n=normalize(n+mn*(.05+.16*flesh)+mf*.16*flesh);
  let v=-rd; if(dot(n,v)<.02){ n=normalize(n+v*(.03-dot(n,v))); }
  let c0=max(dot(n,v),0.); let fr=.022+.978*pow(1.-c0,5.); let ro_=mix(.05,.17,flesh);
  let win=windows(p); let ls=textureSampleLevel(L,sm,(p+n*2.4)/2./vec3f(textureDimensions(L)),0.);
  var c=hall(p,reflect(rd,n))*fr*mix(1.,.55,flesh); c+=SUNC*win*exp(-ls.rgb*1.4)*ggx(n,v,SUN,ro_*ro_+.004)*.045*step(0.,dot(n,SUN));
  // torn flesh scatters at once: pale and dull beside the clear skin, so a wound reads from across the pool
  let body0=textureSampleLevel(B,sm,uvw(p-n*1.2),0.).rgb; let raw=flesh*(1.-fr); let pale=exp(-body0*2.6); let torn=pale*(SUNC*win*(max(dot(n,SUN)*.5+.5,0.)*exp(-ls.rgb*.8))*.20+amb(p,n)*.42)*(.62+.6*n3(p*1.1));
  // inside
  var d=refract(rd,n,1./1.34); if(dot(d,d)<.1){d=rd;} let h=solid(p,d,.02); var T=vec3f(1); var S=vec3f(0); var x=p+d*.35; var gone=.35; var left=h.t; var o=0;
  let st=R.st; let j=hash(vec3f(p.xy*13.7,R.jit.x*91.+p.z));
  x+=d*st*j*.8; gone+=st*j*.8; T*=exp(-textureSampleLevel(B,sm,uvw(x),0.).rgb*st*j);
  for(var i=0;i<60;i++){
    if(gone>=h.t){ o=2; break; } let q=textureSampleLevel(A,sm,uvw(x),0.); if(q.x<ISO*.85){ o=1; break; }
    let ab=textureSampleLevel(B,sm,uvw(x),0.).rgb*(1.-.25*q.y); let l=textureSampleLevel(L,sm,x/2./vec3f(textureDimensions(L)),0.);
    let milk=.026+.05*smoothstep(.62,.95,q.w)*(1.-q.y); let lit=SUNC*windows(x)*(exp(-l.rgb*1.05)*.75+exp(-l.rgb*.35)*.13)*.115+vec3f(.95,1.,1.05)*.40*exp(-l.a*.05)*exp(-ab*3.);
    S+=T*lit*milk*st*2.1; T*=exp(-(ab+milk*.55)*st); x+=d*st; gone+=st; if(T.x+T.y+T.z<.02){break;}
  }
  var back=vec3f(0);
  if(o==2){ back=shade(p,d,h,false); }
  else if(o==1){ var lo=-st; var hi=0.; for(var k=0;k<4;k++){ let q=(lo+hi)*.5; if(dens(x+d*q)<ISO){hi=q;}else{lo=q;} } x+=d*hi; let m=normalize(-grad(x-d*.5,2.2)+vec3f(1e-6)); var e=refract(d,m,1.34); if(dot(e,e)<.1){ e=reflect(d,m); T*=.8; }
    let h2=solid(x,e,.02); let t2=march(x,e,.9,h2.t,1.1); 
    if(t2>0.){ var y=x+e*(t2+.6); var tau=vec3f(0); for(var i=0;i<14;i++){ let q=dens(y); if(q<ISO){break;} tau+=textureSampleLevel(B,sm,uvw(y),0.).rgb*1.6+.03; y+=e*1.6; } let l=textureSampleLevel(L,sm,y/2./vec3f(textureDimensions(L)),0.); let h3=solid(y,e,.02); back=shade(y,e,h3,false)*exp(-tau)+(SUNC*windows(y)*exp(-l.rgb)*.055+.10)*(1.-exp(-tau.yyy))*exp(-tau*.6); }
    else { back=shade(x,e,h2,false); } }
  return c+mix((S+T*back)*(1.-fr),torn,raw*.62);
}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
  let sz=vec2f(textureDimensions(OUT)); if(f32(id.x)>=sz.x||f32(id.y)>=sz.y){return;}
  let uv=((vec2f(id.xy)+.5+R.jit)/sz*2.-1.)*vec2f(R.asp,-1.)*R.fov; var ro=R.eye; var rd=normalize(R.fwd+R.right*uv.x+R.up*uv.y);
  if(R.dof>0.){ let f=ro+rd*(R.focus/dot(rd,R.fwd)); let h=vec2f(hash(vec3f(vec2f(id.xy),R.jit.x*37.+1.)),hash(vec3f(vec2f(id.xy),R.jit.y*53.+2.))); let r=sqrt(h.x)*R.dof; let a=h.y*6.283; ro+=(R.right*cos(a)+R.up*sin(a))*r; rd=normalize(f-ro); }
  let h=solid(ro,rd,.5); let t=march(ro,rd,1.,h.t,.55); var c:vec3f; var z=h.t; if(t>0.){ c=jelly(ro,rd,t,h); z=t; } else { c=shade(ro,rd,h,true); }
  textureStore(OUT,vec2i(id.xy),vec4f(min(c,vec3f(24.)),z));
}`;

const taa = FR + /* wgsl */`
@group(0)@binding(0) var<uniform> R:Fr;
@group(0)@binding(1) var cur:texture_2d<f32>;
@group(0)@binding(2) var OUT:texture_storage_2d<rgba16float,write>;
@group(0)@binding(3) var old:texture_2d<f32>;
@group(0)@binding(4) var<uniform> W:Fr;
@group(0)@binding(6) var sm:sampler;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
  let sz=vec2f(textureDimensions(OUT)); let c=vec2i(id.xy); if(f32(id.x)>=sz.x||f32(id.y)>=sz.y){return;}
  let now=textureLoad(cur,c,0); if(R.blend>=1.){ textureStore(OUT,c,now); return; }
  if(R.spp>.5){ textureStore(OUT,c,mix(textureLoad(old,c,0),now,R.blend)); return; }   // several samples of one moment
  let uv=((vec2f(c)+.5)/sz*2.-1.)*vec2f(R.asp,-1.)*R.fov; let p=R.eye+normalize(R.fwd+R.right*uv.x+R.up*uv.y)*min(now.w,400.); let q=p-W.eye; let z=dot(q,W.fwd);
  let u=(vec2f(dot(q,W.right)/W.asp,-dot(q,W.up))/(z*W.fov))*.5+.5; if(z<=0.||any(u<vec2f(0))||any(u>vec2f(1))){ textureStore(OUT,c,now); return; }
  var lo=now.rgb; var hi=now.rgb; for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){ let s=textureLoad(cur,clamp(c+vec2i(i,j),vec2i(0),vec2i(sz)-1),0).rgb; lo=min(lo,s); hi=max(hi,s); }}
  let h=clamp(textureSampleLevel(old,sm,u,0.).rgb,lo,hi); textureStore(OUT,c,vec4f(mix(h,now.rgb,R.blend),now.w));
}`;

const post = FR + /* wgsl */`
@group(0)@binding(0) var<uniform> R:Fr;
@group(0)@binding(1) var src:texture_2d<f32>;
@group(0)@binding(6) var sm:sampler;
struct VO { @builtin(position) p:vec4f, @location(0) uv:vec2f }
@vertex fn vs(@builtin(vertex_index) i:u32)->VO{ let q=vec2f(f32((i<<1u)&2u),f32(i&2u)); return VO(vec4f(q*2.-1.,0.,1.),vec2f(q.x,1.-q.y)); }
fn film(x:vec3f)->vec3f{ let a=x*(2.51*x+.03); let b=x*(2.43*x+.59)+.14; return clamp(a/b,vec3f(0),vec3f(1)); }
@fragment fn fs(v:VO)->@location(0) vec4f{
  let px=1./vec2f(textureDimensions(src)); let c=textureSampleLevel(src,sm,v.uv,0.).rgb;
  let b=(textureSampleLevel(src,sm,v.uv+vec2f(px.x,0),0.).rgb+textureSampleLevel(src,sm,v.uv-vec2f(px.x,0),0.).rgb+textureSampleLevel(src,sm,v.uv+vec2f(0,px.y),0.).rgb+textureSampleLevel(src,sm,v.uv-vec2f(0,px.y),0.).rgb)*.25;
  var x=max(c+(c-b)*.35,vec3f(0)); let q=(v.uv-.5)*vec2f(1.,.9); x*=1.-dot(q,q)*.62; x*=R.ex; x=mat3x3f(.87,.05,.03, .10,.88,.09, .03,.07,.88)*x; x=film(x);
  return vec4f(pow(x,vec3f(1./2.2))+(fract(sin(dot(v.p.xy,vec2f(12.98,78.23))+R.t)*43758.5)-.5)*.012,1.);
}`;

export class Look {
  constructor(dev, ctx, format, slime) {
    this.dev = dev; this.ctx = ctx; this.slime = slime; const U = GPUBufferUsage, X = GPUTextureUsage;
    const B = (size, usage) => dev.createBuffer({ size, usage }), T3 = (x, y, z) => dev.createTexture({ size: [x, y, z], dimension: '3d', format: 'rgba16float', usage: X.STORAGE_BINDING | X.TEXTURE_BINDING });
    this.vox = B(VX * VY * VZ * 32, U.STORAGE); this.ph = B(CX * CZ * 16, U.STORAGE); this.flag = B(wg(VX, 4) * wg(VY, 4) * wg(VZ, 4) * 4, U.STORAGE | U.COPY_DST); this.fr = B(144, U.UNIFORM | U.COPY_DST); this.fw = B(144, U.UNIFORM | U.COPY_DST); this.balls = B(BALLS * 32, U.UNIFORM | U.COPY_DST);
    this.A = T3(VX, VY, VZ); this.B = T3(VX, VY, VZ); this.O = T3(wg(VX, OB), wg(VY, OB), wg(VZ, OB)); this.L = T3(NX / 2, 20, NZ / 2);
    this.trb = B(CX * CZ * 16, U.STORAGE | U.COPY_DST); this.TR = dev.createTexture({ size: [CX, CZ], format: 'rgba16float', usage: X.STORAGE_BINDING | X.TEXTURE_BINDING });
    this.K = dev.createTexture({ size: [CX, CZ], format: 'rgba16float', usage: X.STORAGE_BINDING | X.TEXTURE_BINDING });
    this.sm = dev.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' });
    const mod = (code, label) => dev.createShaderModule({ code, label }), mk = (code, label) => dev.createComputePipeline({ label, layout: 'auto', compute: { module: mod(code, label), entryPoint: 'main' } });
    this.P = { splat: mk(splat, 'splat'), resolve: mk(resolve, 'resolve'), occ: mk(occ, 'occ'), light: mk(lightVol, 'light'), photons: mk(photons, 'photons'), caust: mk(caust, 'caust'), trail: mk(trail, 'trail'), phClear: mk(phClear, 'phClear'), voxClear: mk(voxClear, 'voxClear'), trace: mk(trace, 'trace'), taa: mk(taa, 'taa') };
    const pm = mod(post, 'post'); this.postP = dev.createRenderPipeline({ layout: 'auto', vertex: { module: pm, entryPoint: 'vs' }, fragment: { module: pm, entryPoint: 'fs', targets: [{ format }] }, primitive: { topology: 'triangle-list' } });
    const g = (pl, o) => dev.createBindGroup({ layout: pl.getBindGroupLayout(0), entries: Object.entries(o).map(([b, r]) => ({ binding: +b, resource: r.createView ? r.createView() : r.size !== undefined && r.usage !== undefined ? { buffer: r } : r })) }); this.g = g;
    const p = this.P, { A, B: BB, O, L, K, sm } = this;
    this.G = { splat: g(p.splat, { 0: slime.uni, 1: slime.ps, 2: this.vox, 7: this.flag }), resolve: g(p.resolve, { 2: this.vox, 3: A, 4: BB, 7: this.flag }), occ: g(p.occ, { 3: A, 4: O }), light: g(p.light, { 3: A, 4: L, 5: BB, 6: sm }), photons: g(p.photons, { 0: this.fr, 1: this.ph, 3: A, 4: O, 5: BB, 6: sm }), caust: g(p.caust, { 1: this.ph, 2: K }), trail: g(p.trail, { 0: slime.uni, 1: this.trb, 2: this.TR, 3: A, 5: BB, 6: sm }), phClear: g(p.phClear, { 1: this.ph }), voxClear: g(p.voxClear, { 2: this.vox }) };
    this.f = new Float32Array(36); this.prev = new Float32Array(36); this.first = true; this.n = 0;
  }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; const X = GPUTextureUsage; for (const t of this.tex ?? []) t.destroy();
    const T = () => this.dev.createTexture({ size: [w, h], format: 'rgba16float', usage: X.STORAGE_BINDING | X.TEXTURE_BINDING }); this.tex = [T(), T(), T()]; const [C, H0, H1] = this.tex, p = this.P, s = this.sm;
    this.gTrace = this.g(p.trace, { 0: this.fr, 1: this.balls, 2: C, 3: this.A, 4: this.O, 5: this.B, 6: s, 7: this.L, 8: this.K, 9: this.TR });
    this.gTaa = [this.g(p.taa, { 0: this.fr, 1: C, 2: H0, 3: H1, 4: this.fw, 6: s }), this.g(p.taa, { 0: this.fr, 1: C, 2: H1, 3: H0, 4: this.fw, 6: s })];
    this.gPost = [H0, H1].map((t) => this.g(this.postP, { 0: this.fr, 1: t, 6: s })); this.first = true;
  }
  field(enc) {
    const top = Math.min(VY, Math.ceil(this.slime.top * RS) + 3), hy = Math.max(top, this.wasTop ?? VY); this.wasTop = top; enc.clearBuffer(this.flag); const c = enc.beginComputePass(), run = (n, x, y = 1, z = 1) => { c.setPipeline(this.P[n]); c.setBindGroup(0, this.G[n]); c.dispatchWorkgroups(x, y, z); };
    const vc = wg(VX * hy * VZ * 2, 64); run('voxClear', Math.min(1024, vc), wg(vc, 1024)); run('splat', wg(this.slime.count, 64)); run('resolve', wg(VX, 4), wg(hy, 4), wg(VZ, 4)); run('occ', wg(wg(VX, OB), 4), wg(wg(hy, OB), 4), wg(wg(VZ, OB), 4)); run('light', wg(NX / 2, 4), 5, wg(NZ / 2, 4));
    run('phClear', wg(CX * CZ, 64)); run('photons', wg(NX * 6, 8), wg(NZ * 6, 8)); run('caust', wg(CX, 8), wg(CZ, 8)); run('trail', wg(CX, 8), wg(CZ, 8)); c.end();
  }
  // cam { eye, at, fov, dof, focus } · s { hero, heroR, face, goo, balls: Float32Array, n, time }
  frame(cam, s, spp = 0) {
    const f = this.f, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const fw = nm(sub(cam.at, cam.eye)), ri = nm(cr(fw, [0, 1, 0])), up = cr(ri, fw); this.prev.set(f);
    f.set(cam.eye, 0); f[3] = s.time; f.set(ri, 4); f[7] = Math.tan(cam.fov * Math.PI / 360); f.set(up, 8); f[11] = this.w / this.h; f.set(fw, 12); f[15] = spp ? 1 : 0; f.set(s.hero, 16); f[19] = s.heroR; f.set(s.face, 20); f[23] = s.goo; f[27] = this.fine ?? 0.85; f[28] = cam.ex ?? 0.62; f[29] = s.n; f[30] = cam.dof ?? 0; f[31] = cam.focus ?? 100;
    this.dev.queue.writeBuffer(this.balls, 0, s.balls); this.dev.queue.writeBuffer(this.fw, 0, this.first ? f : this.prev);
    let enc = this.dev.createCommandEncoder(); this.dev.queue.writeBuffer(this.fr, 0, f); this.field(enc); const N = spp || 1, ha = (i, b) => { let r = 0, q = 1; while (i) { q /= b; r += q * (i % b); i = Math.floor(i / b); } return r; };
    for (let i = 0; i < N; i++) {
      const k = spp ? i + 1 : (this.n % 16) + 1; f[24] = ha(k, 2) - 0.5; f[25] = ha(k, 3) - 0.5; f[26] = spp ? 1 / (i + 1) : this.first ? 1 : 0.14;
      if (i) { this.dev.queue.submit([enc.finish()]); enc = this.dev.createCommandEncoder(); } this.dev.queue.writeBuffer(this.fr, 0, f);
      const c = enc.beginComputePass(); c.setPipeline(this.P.trace); c.setBindGroup(0, this.gTrace); c.dispatchWorkgroups(wg(this.w, 8), wg(this.h, 8)); c.setPipeline(this.P.taa); c.setBindGroup(0, this.gTaa[this.n & 1]); c.dispatchWorkgroups(wg(this.w, 8), wg(this.h, 8)); c.end(); this.last = this.n & 1; this.n++;
    }
    const r = enc.beginRenderPass({ colorAttachments: [{ view: (this.target ?? this.ctx.getCurrentTexture()).createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] }); r.setPipeline(this.postP); r.setBindGroup(0, this.gPost[this.last]); r.draw(3); r.end(); this.dev.queue.submit([enc.finish()]); this.first = false;
  }
}
