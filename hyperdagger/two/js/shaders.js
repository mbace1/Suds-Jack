// two/shaders.js — one world, one light. Every solid thing is a distance field:
// the sculpts are small 3D textures (the SAME bytes sim.js cuts), so a hole in
// the rules is a hole in the picture, in the reflection and in the shadow.
import { DISC_GLSL } from './disc.js';
export const MAXB = 64, ROWB = 7;
/** Who a pixel has to ask. Four sets of short lists, written by render.js each frame: by screen
 *  tile for the eye and for the mirror in the floor, by floor square and by body for the shadow. */
export const TILE = { x: 24, y: 14, floor: 26, keep: 24 };

/** Screen point <-> direction. s = 1 is an ordinary lens; s = 0.5 is the wide one, which
 *  bends straight lines instead of stretching the edges. */
export const LENS = `
uniform float uAspect,uK,uLens;
vec3 lensDir(vec2 uv){float r=length(uv);if(r<1e-5)return vec3(0,0,-1);float th=atan(r*uK*uLens)/uLens;return vec3(uv/r*sin(th),-cos(th));}
vec2 lensUv(vec3 v,out float ok){float l=length(v),q=length(v.xy);float th=atan(q,-v.z);ok=step(th*uLens,1.42);return q<1e-6?vec2(0):v.xy/q*tan(min(th*uLens,1.42))/(uLens*uK);}
`;

export const FULL_VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

/** What both seasons share: the bodies, the short lists, the march, the shadow. `disc` is half the width of the shadow map. */
const HEAD = (disc, kinds = 7) => `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
layout(location=0) out vec4 oCol;layout(location=1) out vec4 oDep;
${LENS}
uniform vec2 uRes;uniform vec3 uEye;uniform mat3 uCam;uniform float uTime,uPix,uFlow;uniform int uQ;
layout(std140) uniform Bodies{vec4 B[${MAXB * ROWB}];};uniform highp usampler2D tList;
uniform sampler3D tSolid;uniform sampler2D tNoise,tCrack;uniform vec3 uAtlas;
uniform vec4 uK0[${kinds}],uK1[${kinds}],uK2[${kinds}];uniform vec4 uJaw;uniform float uNight,uLevel,uGape;
uniform vec4 uRing[4];uniform vec4 uGlow[4];uniform vec4 uHand;
const vec3 L=normalize(vec3(.10,.27,-1.));const vec3 K=normalize(vec3(-.45,.85,.55));
vec3 SUN=vec3(5.2,1.75,.52),KEY=vec3(.95,.93,1.06),AMB=vec3(.060,.030,.034);
#define BRUTE 0
#define SKULL 1
#define SQUID 2
#define SPIDER 3
#define LINK 4
#define MAW 5
#define DREAD 6
#define PALM 12
#define ARM 13
#define pos(i) B[i*7].xyz
#define rad(i) B[i*7].w
#define axes(i) mat3(B[i*7+1].xyz,B[i*7+2].xyz,B[i*7+3].xyz)
#define size(i) B[i*7+1].w
#define kind(i) int(B[i*7+2].w)
#define hot(i) B[i*7+3].w
#define plane(i) B[i*7+4]
#define ext(i) B[i*7+5]
int ask(int row,int k){return int(texelFetch(tList,ivec2(k,row),0).r);}
#define DISC ${disc}.
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}

// uK0: half size, cell. uK1: hit box, reach of the stored distance. uK2: eye, its size
vec3 vol(int i,int k,vec3 p){vec4 a=uK0[k];float band=uK1[k].w;vec3 l=a.xyz-.5*a.w,q=clamp(p,-l,l);vec3 t=textureLod(tSolid,((q+a.xyz)/a.w+B[i*7+6].xyz)*uAtlas,0.).rgb;vec3 o=p-q;float oo=dot(o,o),d=(t.r*2.-1.)*band;if(oo>0.)d=sqrt(oo+max(d,0.)*max(d,0.));return vec3(d,t.g,(t.b*2.-1.)*band);}
vec3 body(int i,vec3 p){
 int k=kind(i);vec3 g=p;bool jaw=false;
 // a jaw that opens: the lower part of the field turns on its hinge
 if(k==SKULL){float a=ext(i).x;if(a>.01&&p.y<uJaw.x){jaw=true;float c=cos(a),n=sin(a);vec2 q=p.yz-uJaw.xy;g=vec3(p.x,uJaw.x+q.x*c+q.y*n,uJaw.y-q.x*n+q.y*c);}}
 vec3 r=vol(i,k,g);
 if(jaw){r.x=max(r.x,g.y-uJaw.x);float hd=uJaw.x-p.y;if(hd<r.x){vec3 h=vol(i,k,p);h.x=max(h.x,hd);if(h.x<r.x)r=h;}}
 // the giant's mouth is a way in: a throat behind the teeth, as wide as the jaw is open
 if(k==SKULL&&size(i)>4.&&ext(i).x>.12){vec3 u=vec3(0,-.50,1.0),w=vec3(0,-.34,-.12)-u,q=p-u;float h=clamp(dot(q,w)/dot(w,w),0.,1.),e=length((q-w*h)*vec3(1.,1.15,1.))-mix(.30,.20,h)*smoothstep(.12,.55,ext(i).x);if(-e>r.x){r.x=-e;r.y=.02;}}
 vec4 c=plane(i);if(c.w<90.){float e=dot(p,c.xyz)-c.w;if(e>r.x){r.x=e;r.z=min(r.z,-.2);}}
 return r;}
/** Nearest body along a ray. The list is sorted near to far, so most of it costs one sphere test. */
float trace(vec3 o,vec3 d,float best,int steps,int row,out int id,out vec3 lp){
 id=-1;lp=vec3(0);
 for(int n=0;n<${TILE.keep};n++){int i=ask(row,n);if(i>254)break;vec3 v=o-pos(i);float R=rad(i),b=dot(v,d),c=dot(v,v)-R*R,h=b*b-c;if(h<0.||(c>0.&&b>0.))continue;h=sqrt(h);if(-b-h>best)continue;
  float s=size(i);mat3 M=axes(i);vec3 q=v*M/s,e=d*M,inv=1./(e+sign(e)*1e-6+step(abs(e),vec3(0))*1e-6),bx=uK1[kind(i)].xyz+(s>10.?vec3(0,.5,0):vec3(0)),a1=(-bx-q)*inv,a2=(bx-q)*inv,mn=min(a1,a2),mx=max(a1,a2);
  float t=max(0.,max(mn.x,max(mn.y,mn.z))),end=min(best/s,min(mx.x,min(mx.y,mx.z)));
  for(int k=0;k<steps;k++){if(t>end)break;float r=body(i,q+e*t).x;if(r<max(.0022,t*uPix)){best=t*s;id=i;lp=q+e*t;break;}t+=max(r*.96,.006);}}
 return best;}
/** How much sun reaches p. The ones you can dig are marched, so light falls through the hole you made. */
float sunVis(vec3 p,int row){
 float r=1.;
 for(int n=0;n<${TILE.keep};n++){int i=ask(row,n);if(i>254)break;vec3 v=p-pos(i);float b=dot(v,L),R=rad(i),d2=dot(v,v)-b*b;if(b>0.||d2>R*R)continue;int k=kind(i);
  if(k==SKULL&&size(i)>4.){r=min(r,smoothstep(R*.34,R*.62,sqrt(d2)));continue;}
  if(k!=BRUTE&&k!=SQUID&&k!=PALM&&k!=ARM){r=min(r,smoothstep(R*.42,R*.78,sqrt(d2)));continue;}
  float s=size(i);mat3 M=axes(i);vec3 q=v*M/s,e=L*M;float t=max(0.,(-b-R)/s),end=(-b+R)/s;for(int k=0;k<16;k++){if(t>end)break;float d=body(i,q+e*t).x;r=min(r,.12+d*7.);if(r<.02)break;t+=max(d,.05);}}
 return clamp(r,0.,1.);}
#define ROW_MIRROR ${TILE.x * TILE.y}
#define ROW_FLOOR ${TILE.x * TILE.y * 2}
#define ROW_BODY ${TILE.x * TILE.y * 2 + TILE.floor * TILE.floor}
int rowFloor(vec2 p){ivec2 c=clamp(ivec2((p+DISC)/(2.*DISC)*${TILE.floor}.),ivec2(0),ivec2(${TILE.floor - 1}));return ROW_FLOOR+c.y*${TILE.floor}+c.x;}

`;
const HAND = `float seg(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 e=b-a;float h=clamp(dot(p-a,e)/dot(e,e),0.,1.);return length(p-a-e*h)-mix(ra,rb,h)-.0035*smoothstep(.16,.0,min(h,1.-h));}
float hand(vec3 p){ // your own bones: a palm, four fingers, a thumb, two bones of the arm
 float d=seg(p,vec3(.02,-.02,.12),vec3(.10,-.13,.52),.021,.026);d=min(d,seg(p,vec3(-.02,-.035,.12),vec3(.045,-.16,.52),.016,.021));
 float w=length((p-vec3(0,-.025,.085))/vec3(1.5,.8,1.))-.030;d=smin(d,w,.02);
 for(int i=0;i<4;i++){float f=float(i),x=(f-1.4)*.036,b=abs(f-1.3)*.012,fl=.02*sin(uTime*2.+f*1.7)-uHand.x*.05;vec3 k=vec3(x*1.05,-.002-b*.5,-.075+b),m=vec3(x*1.35,.020-b+fl*.5,-.145+b*1.6),q=vec3(x*1.55,-.004-b+fl,-.205+b*2.2),e=vec3(x*1.6,-.034-b+fl,-.240+b*2.4);
  d=min(d,seg(p,vec3(x*.55,-.022,.06),k,.0085,.0125));d=smin(d,seg(p,k,m,.0125,.0095),.006);d=smin(d,seg(p,m,q,.0100,.0080),.005);d=smin(d,seg(p,q,e,.0085,.0035),.004);}
 d=smin(d,seg(p,vec3(-.035,-.030,.06),vec3(-.085,-.022,-.015),.012,.0125),.012);d=smin(d,seg(p,vec3(-.085,-.022,-.015),vec3(-.092,.0,-.085),.0115,.0095),.006);d=smin(d,seg(p,vec3(-.092,.0,-.085),vec3(-.076,.004,-.130),.0090,.0035),.005);
 return d;}
bool handHit(vec2 uv,out vec3 c){
 vec3 d=normalize(vec3(uv*.62,-1.)),o=-vec3(.285+uHand.z,-.235+uHand.w,-.60+uHand.x*.07);float b=dot(o,d),h=b*b-dot(o,o)+.16;c=vec3(0);if(h<0.)return false;
 mat3 R=mat3(1,0,0,0,1,0,0,0,1);R[1].yz=vec2(cos(.16),sin(.16));R[2].yz=vec2(-sin(.16),cos(.16));mat3 Y=mat3(cos(.22),0,-sin(.22),0,1,0,sin(.22),0,cos(.22));mat3 M=Y*R;o=o*M;vec3 e=d*M;
 float t=max(0.,-b-sqrt(h)),end=-b+sqrt(h);for(int i=0;i<30;i++){vec3 p=o+e*t;float r=hand(p);if(r<.0009){vec2 k=vec2(1,-1)*.0016;vec3 n=normalize(k.xyy*hand(p+k.xyy)+k.yyx*hand(p+k.yyx)+k.yxy*hand(p+k.yxy)+k.xxx*hand(p+k.xxx));
   float ao=clamp(.3+hand(p+n*.014)*52.,0.,1.);vec3 l=L*uCam*M,kk=K*uCam*M;vec3 tx=textureLod(tNoise,p.xz*7.,0.).rgb-.5;n=normalize(n+tx*.35);vec3 alb=vec3(.40,.32,.25)*(.6+1.2*tx.x+.8*tx.y);alb*=mix(.35,1.,ao);float fr=pow(1.-max(dot(n,-e),0.),3.);
   c=alb*(AMB*3.+KEY*(max(dot(n,kk),0.)+.12)+SUN*max(dot(n,l),0.)*.75)*ao+SUN*fr*(.12+.3*max(dot(n,l)+.3,0.))*ao+mix(vec3(3.,1.4,.5),vec3(1.5,2.1,3.),clamp((uLevel-1.)*.4,0.,1.))*uHand.y*smoothstep(-.05,-.24,p.z)*(.3+.7*max(dot(n,vec3(0,.2,-1)),0.));
   // each level lights the bones a little further down, in the one cold colour on the disc
   {float w=clamp((uLevel-1.)/3.,0.,1.),z=smoothstep(.12*w-.20,-.24,p.z)*step(.01,w),v=smoothstep(.10,.0,abs(textureLod(tNoise,p.xz*2.6+p.y,0.).r-.5));c+=vec3(.35,.95,1.9)*z*(.10+v*1.2)*w*(1.+.3*sin(uTime*3.))+vec3(.5,1.2,2.2)*uHand.w*0.;}return true;}
  t+=max(r*.9,.0008);if(t>end)break;}
 return false;}

`;
export { HEAD, HAND };

export const WORLD_FS = HEAD(13, 14) + DISC_GLSL + `vec3 sky(vec3 d){
 float s=max(dot(d,L),0.),y=d.y;vec2 u=d.xz/(abs(y)+.32);
 vec3 c=mix(vec3(.125,.008,.006),vec3(.0022,.0010,.0034),smoothstep(-.03,.34,y));
 float n=textureLod(tNoise,u*.10+uTime*.0016,0.).r,m=textureLod(tNoise,vec2(u.x*.05+.3,y*1.6)+n*.05,0.).g;
 c+=vec3(.40,.034,.012)*smoothstep(.50,.80,m)*exp(-abs(y-.09)*8.)*(.45+.9*uFlow);c*=.45+.9*smoothstep(.25,.75,n);
 float N=uNight;c*=1.-.62*N;c+=(vec3(8.,3.4,1.1)*smoothstep(.9966,.9976,s)+vec3(2.2,.50,.09)*pow(s,110.)*.55+vec3(.72,.075,.018)*pow(s,14.)*.26)*(1.-.86*N);
 if(N>.01){ // something slides over the sun: a black hole in the sky with fire round it
  float a=acos(min(dot(d,normalize(L+vec3(-.150,.105,0.)*(1.-N)*(1.-N))),1.));vec2 w=vec2(d.x-L.x,d.y-L.y);float g=atan(w.y,w.x),f=textureLod(tNoise,vec2(g*.32,a*.35-uTime*.012),0.).g;
  float o=a-.088,near=smoothstep(.93,.985,s);c=mix(c,vec3(.0025,.0005,.0015),smoothstep(.003,-.003,o)*smoothstep(.0,.05,N)*mix(near,1.,N*N*N));c+=step(0.,o)*N*N*N*(vec3(9.,3.2,.9)*exp(-o*150.)*smoothstep(.0,.004,o)+vec3(2.4,.42,.07)*exp(-o*17.)*(.25+1.6*smoothstep(.35,.75,f))+vec3(.35,.02,.012)*exp(-o*4.));}
 if(y<.0){float g=textureLod(tNoise,d.xz/min(y,-.02)*.02,0.).r;c=mix(c,vec3(.012,.003,.004)+vec3(.55,.07,.014)*smoothstep(.5,.8,g)*exp(y*2.5)*.5,smoothstep(.0,-.10,y));}
 return c;}

vec3 molten(vec3 q,float heat){float n=textureLod(tNoise,q.xy*.55+q.z*.21,0.).r,m=textureLod(tNoise,q.zy*.9-uTime*.02,0.).g;float k=smoothstep(.34,.68,n*.62+m*.42);return mix(vec3(.50,.022,.004),vec3(5.2,1.18,.13),k*k)*(.35+.9*heat);}

vec3 bone(int i,vec3 q,vec3 p,vec3 rd,float t,bool full){
 int kd=kind(i);bool br=kd==BRUTE,huge=kd==SKULL&&size(i)>4.,hand=kd==PALM||kd==ARM,dig=br||kd==SQUID||kd==SPIDER||kd==PALM;float cell=uK0[kd].w,e=cell*(full?.75:1.3);vec2 k=vec2(1,-1);vec4 X=ext(i);float gone=plane(i).w<90.?1.:0.,fade=mix(1.,X.z,gone);
 vec3 v=body(i,q),n=normalize(k.xyy*body(i,q+k.xyy*e).x+k.yyx*body(i,q+k.yyx*e).x+k.yxy*body(i,q+k.yxy*e).x+k.xxx*body(i,q+k.xxx*e).x);mat3 M=axes(i);
 float in_=dig?smoothstep(.012,.075,-v.z):smoothstep(.012,.075,-v.z)*gone,cut=0.;
 vec3 qq=q*(br||hand?.42:kd==SQUID?.62:huge?3.1:1.);vec3 tx=textureLod(tNoise,qq.xy*1.3+qq.z*.4,0.).rgb+textureLod(tNoise,qq.zy*1.3+.4,0.).rgb-1.;
 if(dig){float w=br||hand?.20:.10;vec3 g=body(i,q-n*w);cut=smoothstep(.0,w,g.x-g.z);}
 n=normalize(n+tx*(br?.10+.22*in_:.16+.22*in_));vec3 N=M*n;
 float val=v.y,a1=br||hand?.20:.10,a2=br||hand?.52:.24,ao=clamp(.22+body(i,q+n*a1).x/a1*.80,0.,1.)*clamp(.38+body(i,q+n*a2).x/a2*.66,0.,1.);
 vec3 dark=vec3(.050,.026,.024),mid=vec3(.50,.41,.33),iv=vec3(.90,.80,.64);float lo=.04,md=.30,hi=.40,top=.75;
 if(br){dark=vec3(.050,.018,.017);mid=vec3(.20,.105,.090);lo=.055;md=.13;hi=.17;top=.55;}
 else if(kd==SQUID){dark=vec3(.022,.010,.012);mid=vec3(.095,.062,.060);iv=vec3(.27,.205,.170);lo=.08;md=.34;hi=.42;top=.86;}
 else if(kd==SPIDER){dark=vec3(.010,.004,.005);mid=vec3(.10,.056,.048);iv=vec3(.24,.165,.135);lo=.10;md=.40;hi=.5;top=.9;}
 else if(huge){dark=vec3(.010,.004,.005);mid=vec3(.085,.052,.044);iv=vec3(.300,.225,.170);lo=.10;md=.46;hi=.52;top=.95;}
 else if(hand){dark=vec3(.020,.009,.009);mid=vec3(.200,.145,.120);iv=vec3(.56,.47,.37);lo=.08;md=.34;hi=.42;top=.90;}
 else if(kd>=LINK){dark=vec3(.018,.006,.007);mid=vec3(.17,.105,.088);iv=vec3(.50,.405,.325);lo=.07;md=.36;hi=.46;top=.86;}
 vec3 alb=mix(mix(dark,mid,smoothstep(lo,md,val+tx.x*.05)),iv,smoothstep(hi,top,val));alb*=.82+.55*tx.z;
 float sh=full?sunVis(p+N*.05,ROW_BODY+i):1.;float nl=dot(N,L);float self=dig&&full?clamp(.5+body(i,q+n*.05+L*M*.22).x*6.,0.,1.):1.;
 float fr=pow(1.-max(dot(N,-rd),0.),4.5);vec3 H=normalize(K-rd);
 vec3 c=alb*(AMB*(1.4+N.y)*2.+KEY*(max(dot(N,K),0.)*1.15+.05)*(.35+.65*ao)+SUN*max(nl,0.)*sh*self*(br?.55:.8)+SUN*.05*max(-N.y,0.));
 c+=alb*vec3(.75,.16,.05)*max(.35-N.y,0.)*exp(-max(p.y,0.)*.28)*(1.3+1.2*uNight);c*=ao;c+=(alb*.45+.018)*KEY*pow(max(dot(N,H),0.),br?18.:30.)*.8*ao;c+=SUN*fr*.46*max(nl+.30,0.)*sh*ao;
 c+=vec3(1.7,.13,.05)*uNight*fr*(.35+.65*ao);
 // what was inside is molten; the lip of a cut is the hottest line on the body
 float open=X.y;
 if(in_>.0||cut>.0){float lip=exp(-abs(-v.z-.03)*26.);vec3 mo=molten(q,.45+.55*open)*(.45+.55*ao)+vec3(7.,2.5,.6)*lip*(.25+1.1*open);mo*=fade;if(!dig)mo=vec3(.05,.008,.006)+vec3(1.1,.12,.02)*pow(ao,3.);c=mix(c,mo,in_);c+=vec3(3.4,.62,.09)*cut*(1.-in_)*(.35+.5*open+hot(i)*.5)*fade;}
 // veins under the skin wake with damage
 if(dig){float v1=textureLod(tNoise,qq.xy*.33+qq.z*.2,0.).g-.5,w=(smoothstep(.022,.0,abs(v1))+.35*smoothstep(.07,.0,abs(v1)))*X.w*smoothstep(.0,.2,X.w);c+=vec3(3.6,.50,.06)*w*(1.-in_)*(.4+.6*ao);}
 // a breath, a fire in the ribs: what is baked dark is a hollow, and the hollows light up
 if(kd==SQUID)c+=vec3(6.5,.95,.12)*pow(X.x,1.5)*smoothstep(.20,.04,val)*(1.-in_)*(.35+.65*ao)*smoothstep(2.1,.3,abs(q.y));
 if(kd==LINK)c+=molten(q*1.7+X.z,.25)*smoothstep(.20,.03,val)*(.05+.30*X.x+.05*uNight)*(.45+.55*sin(uTime*7.-X.z*.9))*ao*ao;
 if(kd==MAW){ // a furnace seen past teeth: deep orange far in, white only at the very throat
  vec3 w=q-vec3(0,-.10,.02);float far=length(w*vec3(1.5,1.1,.62)),fl=textureLod(tNoise,vec2(q.x*1.4,q.z*.8+uTime*.9),0.).r;float th=smoothstep(.46,.06,far)*X.x*smoothstep(.62,.12,val+ao*.32);c=mix(c,vec3(2.6,.42,.05)*(.25+1.3*fl),clamp(th*1.6,0.,1.)*.85);c+=vec3(8.,3.6,1.1)*pow(th,3.)*(.6+.8*fl);}
 if(kd==PALM){ // the palm wakes when it is held up: the one place on the giant that wants a hole in it
  float m=smoothstep(1.75,.15,length((q.xy-vec2(0,-.95))*vec2(1.,.95)))*step(0.,n.z+.2),v2=textureLod(tNoise,q.xy*.42+.2,0.).g-.5;c+=(vec3(6.,1.05,.13)*smoothstep(.05,.0,abs(v2))+vec3(1.5,.16,.02))*m*X.x*X.x*(1.-in_)*(.65+.35*sin(uTime*6.));}
 if(huge&&gone<.5){ // cracked like old stone, with a fire a long way in: eyes, nose and throat
  float ck=textureLod(tCrack,q.xy*.55+q.z*.31,1.).r;c*=1.-.55*ck*(1.-smoothstep(.0,.2,abs(q.x)));float dp=smoothstep(.22,.02,val)*ao;c+=molten(q*2.2,.3)*dp*.10;
  float gp=smoothstep(.10,.5,X.x);if(gp>0.){vec3 w=q-vec3(0,-.40,.05);float in2=length(q.xy-vec2(0,-.44)),fw=textureLod(tNoise,vec2(atan(q.x,q.y+.42)*.5,q.z*.55-uTime*.55),0.).r,thr=smoothstep(.46,.26,in2)*smoothstep(1.02,.55,q.z);
   vec3 f=mix(vec3(.30,.018,.004),vec3(2.4,.50,.055),smoothstep(.95,.05,q.z+.35*(fw-.5)))*(.25+1.4*fw)+vec3(4.6,2.0,.55)*smoothstep(.16,-.22,q.z+.4*(fw-.5));c=mix(c,f,clamp(thr*gp*1.3,0.,1.));c+=vec3(.9,.13,.015)*smoothstep(.62,.30,in2)*smoothstep(.45,.95,q.z)*gp*(.35+.4*fw)*ao;}}
 if(huge&&gone>.5&&in_>.0)c=mix(c,molten(q*5.,1.)*.9*fade+vec3(5.,1.6,.3)*exp(-abs(-v.z-.02)*40.),in_);
 if(br)c=mix(c,c*vec3(1.5,.22,.12)+vec3(.55,.03,.015)*fr,X.x*(1.-in_)*.85);
 c+=vec3(1.6,.42,.10)*hot(i)*(br?.07:kd==SQUID?.12:.55);
 vec4 E=uK2[kd];if(E.w>0.){vec3 ev=vec3(abs(q.x),q.yz)-E.xyz;float ey=huge?smoothstep(.115,.03,length(ev*vec3(1.,1.15,.6)))*1.3+.10*smoothstep(.24,.1,length(ev)):smoothstep(E.w,E.w*.45,length(ev));if(kd==SPIDER){ey=max(ey,smoothstep(.052,.022,length(ev-vec3(.12,-.07,-.05))));ey=max(ey,smoothstep(.045,.02,length(ev-vec3(-.10,.05,.02))));}c+=vec3(7.,.85,.12)*ey*(br?1.+2.5*X.x:1.)*(1.-gone)*(1.+.6*uNight);}
 return c;}

vec3 lava(vec2 p,float t){float l=clamp(log2(t*uPix*70.),0.,5.);vec2 w=vec2(textureLod(tNoise,p*.09+uTime*.012,l*.6).r,textureLod(tNoise,p*.09-uTime*.010+.4,l*.6).g)-.5;float a=textureLod(tNoise,p*.13+w*.9+uTime*.008,l*.7).r,b=textureLod(tCrack,p*.085+w*.35,l).r,s=smoothstep(.30,.72,a);return mix(vec3(.10,.007,.002),vec3(3.6,.62,.06),s*s*.9)+vec3(6.5,1.7,.22)*pow(b,1.6)*(.25+s);}
/** The broken side of a plate: beds of stone, and the heat it was sitting in. */
vec3 wallCol(vec3 p,vec3 n,vec3 rd,float t){float u=abs(n.x)>abs(n.z)?p.z:p.x,l=clamp(log2(t*uPix*90.),0.,5.);vec3 a=textureLod(tNoise,vec2(u*.22,p.y*.9),l*.6).rgb;float bed=smoothstep(.35,.65,fract(p.y*3.1+a.r*1.4)),low=smoothstep(.75,-.45,p.y);vec3 alb=vec3(.060,.040,.040)*(.4+a.g*1.3)*(.55+.6*bed);
 vec3 c=alb*(AMB*4.+KEY*max(dot(n,K),0.)*1.1+SUN*max(dot(n,L),0.)*.9);float ck=textureLod(tCrack,vec2(u,p.y)*.16,l).r;return c+vec3(3.4,.42,.04)*(pow(ck,1.6)*(.25+low)+low*low*.55)+vec3(1.1,.12,.02)*low;}
vec3 floorCol(vec3 p,vec3 rd,float t,int pk,out float mir){
 float r=length(p.xz);mir=0.;vec4 PL=uPlate[pk];if(uShift>.5&&PL.x<-.5){vec3 c=lava(p.xz,t);float e=1e9;int me=pk;for(int j=0;j<6;j++){float g=float(j)*1.0471976;vec2 w=vec2(cos(g),sin(g));float al=dot(p.xz,w);if(al>4.9){float q=dot(p.xz,vec2(-w.y,w.x));int o=plateOf(p.xz-vec2(-w.y,w.x)*(q+sign(q)*.03));if(topOf(o)>-.45)e=min(e,abs(q));}}if(topOf(0)>-.45)e=min(e,r-5.);c=mix(c,vec3(.05,.004,.002),smoothstep(.5,.0,e)*.8)+vec3(5.,1.5,.25)*exp(-abs(e-.42)*14.)*.8;return c;}float lod=clamp(log2(t*uPix*90.),0.,5.);
 vec3 n=textureLod(tNoise,p.xz*.07,lod*.6).rgb,cr=textureLod(tCrack,p.xz*.105,lod).rgb;
 float ck=cr.r,cell=cr.g;float grit=textureLod(tNoise,p.xz*.41,lod).b;vec3 alb=vec3(.030,.021,.023)*(.15+1.3*n.r*grit*1.8)*(.55+.8*cell)*(1.-.6*smoothstep(.0,.35,ck));
 float near=exp(-max(r-2.,0.)*.0),pulse=.30+.14*sin(uTime*1.3+cell*6.28)+.55*uFlow;
 float vein=smoothstep(.36,.66,textureLod(tNoise,p.xz*.045+.37,0.).g+.10*sin(uTime*.35+cell*9.));vec3 em=(vec3(3.2,.34,.035)*pow(ck,mix(3.5,1.1,min(lod*.45,1.)))*mix(1.,.75,min(lod*.3,1.))+vec3(.50,.035,.006)*pow(ck,1.2))*pulse*(.10+1.25*vein);
 for(int i=0;i<4;i++){vec4 g=uRing[i];if(g.w<=0.)continue;float d=length(p.xz-g.xy)-g.z;em+=vec3(5.,1.5,.3)*g.w*exp(-d*d*11.)+vec3(4.,.55,.06)*g.w*ck*step(d,0.)*exp(d*.35)*2.+vec3(1.4,.22,.03)*g.w*exp(-abs(d)*1.2)*.6;}
 for(int i=0;i<4;i++){vec4 g=uGlow[i];if(g.w<=0.)continue;float d=length(p-g.xyz);em+=vec3(1.3,.28,.04)*g.w*(.25+ck*1.5+grit)/(1.+d*d*.5);}
 // seams: the disc is seven stones, and they say so before they move
 if(uShift>.5){float se=abs(r-5.);if(r>5.){float a=atan(p.z,p.x)/1.0471976;se=min(se,abs(a-floor(a+.5))*1.0471976*r);}else se=5.-r;int ot=plateOf(p.xz*(r<5.?5.2/max(r,.01):1.));float w=PL.y,dn=PL.z;if(r<5.)w=0.;float bl=.55+.45*sin(uTime*22.);
  em+=vec3(4.5,.75,.08)*exp(-se*9.)*(.18+w*2.2)+(dn<0.?vec3(2.6,.20,.02)*w*w*(.25+1.6*ck)*bl:vec3(1.5,.75,.30)*w*w*.16*bl);alb*=1.-.6*exp(-se*14.);}
 float dim=1.;for(int i=0;i<3;i++){vec4 m=uMark[i];if(m.w<.5)continue;
  if(m.w<1.5){vec2 w=p.xz-m.xy;float d=length(w*vec2(1.,.82)),R=mix(6.,3.4,m.z),z=smoothstep(R,R*.55,d);dim*=1.-.86*z*m.z;em=em*(1.-.8*z*m.z)+vec3(6.,.55,.05)*exp(-abs(d-R)*(9.+12.*m.z))*(.2+.8*m.z); if(d<R)alb*=1.-.8*m.z*z;}
  else{float d=abs(p.z-m.y),z=smoothstep(4.4,3.4,d);em=em*(1.-.5*z*m.z)+vec3(6.,.55,.05)*exp(-abs(d-4.1)*9.)*m.z*.9+vec3(2.6,.22,.02)*z*m.z*(.12+.5*smoothstep(.75,1.,sin(p.x*1.2+uTime*13.)));}}
 em*=1.+.9*uNight;float rim=smoothstep(.20,.0,abs(r-12.80));em+=vec3(4.6,.70,.08)*rim*(.45+.45*uFlow+.35*uNight)+vec3(.7,.07,.012)*smoothstep(2.0,.0,13.-r)*.25;
 int fr=rowFloor(p.xz);float sh=sunVis(p+vec3(0,.02,0),fr)*dim;if(uShift>.5){float T;vec3 wn;int wk;if(plates(p+vec3(0,.02,0),L,T,wn,wk))sh=0.;}float ks=dim;
 for(int n=0;n<${TILE.keep};n++){int i=ask(fr,n);if(i>254)break;vec3 v=p-pos(i);float R=rad(i)*.72,d=length(v.xz);ks*=1.-.62*smoothstep(R*1.5,R*.2,d)*smoothstep(5.,.3,-v.y-R*.4);}
 vec3 c=alb*(AMB*4.+KEY*K.y*ks*.8)+alb*SUN*L.y*sh*2.0*ks;
 vec3 h=normalize(L-rd);c+=SUN*pow(max(h.y,0.),160.)*sh*.55*(.3+.9*n.b)*(1.-uNight)*(1.-uNight);c+=SUN*.020*sh*pow(max(dot(rd,L),0.),3.);
 mir=(.07+.62*pow(1.-max(-rd.y,0.),5.))*(1.-.75*ck)*(.25+1.1*n.b*grit*1.9);return c+em;}

` + HAND + `void main(){
 SUN*=mix(1.,.13,uNight);KEY*=mix(vec3(1.),vec3(.62,.50,.56),uNight);AMB*=1.+.5*uNight;ivec2 tc=ivec2(gl_FragCoord.xy/uRes*vec2(${TILE.x},${TILE.y}));int row=tc.y*${TILE.x}+tc.x;
 vec2 uv=(2.*gl_FragCoord.xy/uRes-1.)*vec2(uAspect,1.);vec3 c;oDep=vec4(0,0,0,1);float air=1.;
 if(uv.x>0.&&uv.y<.25&&handHit(uv,c)){oCol=vec4(c,.12);oDep=vec4(.05);return;}
 vec3 d=uCam*lensDir(uv),o=uEye;float far=200.;bool fl=false;int pk=0;vec3 gn=vec3(0,1,0);
 if(uShift>.5){float T;if(plates(o,d,T,gn,pk)){far=T;fl=true;}}else if(d.y<-1e-4){float tf=-o.y/d.y;vec3 p=o+d*tf;if(dot(p.xz,p.xz)<DISC*DISC){far=tf;fl=true;}}
 // twice round at most: what the eye meets, and then, if that was the floor, what the floor shows
 float t=400.,m=0.;vec3 d0=d;c=vec3(0);
 for(int turn=0;turn<2;turn++){
  bool eye=turn==0;int id;vec3 q,col;float u=trace(o,d,eye?far:40.,eye?64:26,eye?row:ROW_MIRROR+row,id,q);vec3 p=o+d*u;bool ground=eye&&fl&&id<0;
  if(id>=0)col=bone(id,q,p,d,u,eye);else if(ground){if(gn.y<.5){col=wallCol(p,gn,d,u);m=0.;}else{col=floorCol(p,d,u,pk,m);if(uShift>.5)m*=exp(-abs(p.y)*4.);}}else{col=sky(eye?d:vec3(d.x,max(d.y,.01),d.z));if(!eye)col=min(col,vec3(3.));u=400.;}
  if(eye){c=col;t=u;}else c+=col*m;
  if(!ground)break;
  vec2 w=uQ>0?(textureLod(tNoise,p.xz*.35,0.).rg-.5)*.05:vec2(0);o=p+vec3(0,.02,0);d=normalize(reflect(d,normalize(vec3(w.x,1.,w.y))));if(uQ<1){c+=min(sky(d),vec3(2.))*m;break;}}
 d=d0;
 float hz=1.-exp(-max(min(t,40.)-13.,0.)*.016);if(t<399.)c=mix(c,(vec3(.16,.016,.010)+vec3(1.6,.34,.06)*pow(max(dot(d,L),0.),10.)*.7)*(1.-.72*uNight)*.62,hz);
 air=t>399.?1.:.18+.5*smoothstep(4.,26.,t);if(!(c.x<1e4))c=vec3(0);oCol=vec4(c,air);oDep=vec4(t);}
`;

// ---------------------------------------------------------------- small bright things and broken bone
export const SPARK_VS = `#version 300 es
precision highp float;${LENS}
layout(location=0) in vec4 a0;layout(location=1) in vec4 a1;layout(location=2) in vec4 aC;
uniform vec3 uEye;uniform mat3 uCam;out vec2 vU;out vec4 vC;out float vD;out vec2 vS;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 A=(a0.xyz-uEye)*uCam,B=(a1.xyz-uEye)*uCam;float ka,kb;vec2 pa=lensUv(A,ka),pb=lensUv(B,kb);
 float da=length(A),db=length(B),w=a0.w/(uK*max(.25,min(da,db)));vec2 dir=pb-pa;float l=length(dir);dir=l>1e-4?dir/l:vec2(1,0);vec2 nn=vec2(-dir.y,dir.x);
 vec2 p=q.x<0.?pa-dir*w:pb+dir*w;p+=nn*q.y*w;vU=vec2(q.x*(1.+l/(2.*w)),q.y);vS=vec2(l/(2.*w),0);vC=aC;vD=min(da,db);
 gl_Position=ka*kb<.5?vec4(3,3,0,1):vec4(p/vec2(uAspect,1.),0,1);}`;
export const SPARK_FS = `#version 300 es
precision highp float;in vec2 vU;in vec4 vC;in float vD;in vec2 vS;out vec4 o;uniform sampler2D tDep;uniform vec2 uRes;
void main(){float z=textureLod(tDep,gl_FragCoord.xy/uRes,0.).r;float x=max(abs(vU.x)-vS.x,0.);float d=length(vec2(x,vU.y));float g=exp(-d*d*4.5)-.011;float core=smoothstep(.34,.12,d);float s=smoothstep(-.05,.35,z-vD+.2);o=vec4(vC.rgb*max(g*.55+core*1.3*vC.a,0.)*s,0);}`;

export const SHARD_VS = `#version 300 es
precision highp float;${LENS}
layout(location=0) in vec4 aP;layout(location=1) in vec4 aA;layout(location=2) in vec4 aS;layout(location=3) in vec3 aV;
uniform vec3 uEye;uniform mat3 uCam;out vec3 vP;out vec3 vQ;out float vH;out float vG;
void main(){vG=aS.w;float c=cos(aA.w),s=sin(aA.w);vec3 v=aV*aS.xyz,k=aA.xyz;v=v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);vP=aP.xyz+v;vQ=aV;vH=aP.w;vec3 e=(vP-uEye)*uCam;float ok;vec2 p=lensUv(e,ok);float z=length(e);gl_Position=ok<.5?vec4(3,3,0,1):vec4(p/vec2(uAspect,1.),z/60.-1.,1);}`;
export const SHARD_FS = `#version 300 es
precision highp float;in vec3 vP;in vec3 vQ;in float vH;in float vG;out vec4 o;uniform float uNight,uSea;uniform sampler2D tDep;uniform vec2 uRes;uniform vec3 uEye;
const vec3 L=normalize(vec3(.10,.27,-1.)),K=normalize(vec3(-.45,.85,.55));
void main(){float z=textureLod(tDep,gl_FragCoord.xy/uRes,0.).r;float t=length(vP-uEye);if(t>z+.02)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,vP-uEye)>0.)n=-n;
 vec3 alb=vec3(.52,.42,.33);vec3 c=alb*(vec3(.10,.045,.045)+vec3(.95,.93,1.06)*max(dot(n,K),0.)*.9+vec3(5.2,1.75,.52)*max(dot(n,L),0.)*.35*(1.-.8*uNight));
 // season 2: gold, jade, stone, and a gem that is a drop of sunlight
 if(uSea>.5){vec3 r=normalize(vP-uEye),sk=mix(vec3(.12,.30,.55),vec3(.85,.72,.50),.5+.5*sin(uNight*3.1));float f=pow(1.-abs(dot(n,r)),2.);if(vG>4.5){o=vec4(vec3(1.9,.95,.20)*(.5+.5*abs(n.y))+vec3(4.6,3.2,1.3)*f+vec3(6.,5.,3.4)*pow(max(dot(reflect(r,n),K),0.),12.)+vec3(1.8,1.1,.3)*vH,.3);return;}
  vec3 a=vG>3.5?vec3(.27,.27,.24):vG>2.5?vec3(.03,.34,.29):vec3(.92,.56,.13);c=a*(vec3(.22,.26,.30)+vec3(.75,.78,.85)*max(dot(n,K),0.)+vec3(4.2,3.,1.7)*max(dot(n,L),0.)*.5)+(vG>3.5?vec3(0):sk*a*1.2*f+vec3(1.2)*pow(max(dot(reflect(r,n),K),0.),16.));c=mix(c,vec3(4.2,2.7,.9),smoothstep(.2,.95,vH)*.7);o=vec4(c,.3);return;}
 // a gem: the one cold thing on the disc, and it is yours
 if(vG>.5){vec3 r=normalize(vP-uEye);float f=pow(1.-abs(dot(n,r)),2.);vec3 g=vec3(.10,.55,1.5)*(.5+.5*abs(n.y))+vec3(1.1,2.6,4.6)*f+vec3(3.4,4.4,5.4)*pow(max(dot(reflect(r,n),K),0.),12.)+vec3(.3,.9,1.8)*vH;o=vec4(g,.3);return;}
 float e=smoothstep(.05,.9,vH)*smoothstep(-.3,.9,dot(n,normalize(vec3(.3,-.6,.5)))+vQ.y*.5);c=mix(c,vec3(3.4,.62,.06),e);o=vec4(c,.3);}`;

// ---------------------------------------------------------------- the lens and the film
export const DOWN_FS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D tA;uniform vec2 uTx;uniform float uTh;uniform vec2 uOut;
void main(){vec2 u=gl_FragCoord.xy/uOut;vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1)*2.-1.;vec3 s=min(textureLod(tA,u+k*uTx,0.).rgb,vec3(24.));if(uTh>0.){float l=max(s.r,max(s.g,s.b));s*=max(l-uTh,0.)/max(l,1e-4)/(1.+l*.06);}c+=s;}o=vec4(c*.25,1);}`;
export const UP_FS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D tA,tB;uniform vec2 uTx,uOut;uniform float uMix;
void main(){vec2 u=gl_FragCoord.xy/uOut;vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1)*2.-1.;c+=textureLod(tA,u+k*uTx,0.).rgb;}o=vec4(textureLod(tB,u,0.).rgb+c*.25*uMix,1);}`;
/** Light streaming out of the sun, past whatever is in the way: a hole in a brute lets a shaft through. */
export const RAYS_FS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D tA,tDep;uniform vec2 uSun,uOut;uniform float uAspect,uOn;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float j4(ivec2 p){int x=p.x&3,y=p.y&3,b=((x^y)&1)<<3|(y&1)<<2|((x^y)&2)|(y&2)>>1;return (float(b)+.5)/16.;}
void main(){vec2 u=gl_FragCoord.xy/uOut;vec3 c=vec3(0);if(uOn>0.){vec2 st=(uSun-u)*.92/28.;vec2 p=u+st*j4(ivec2(gl_FragCoord.xy));float w=1.;for(int i=0;i<28;i++){if(p.x>0.&&p.y>0.&&p.x<1.&&p.y<1.){float z=textureLod(tDep,p,0.).r;float r=length((p-uSun)*vec2(uAspect,1.));if(z>300.)c+=min(textureLod(tA,p,0.).rgb,vec3(5.))*exp(-r*r*34.)*w;}p+=st;w*=.955;}c*=uOn/28.;}o=vec4(c,1);}`;
export const FILM_FS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D tA,tBloom,tRays;uniform vec2 uOut,uSrc,uSun;uniform float uAspect,uSpeed,uHurt,uTime,uFlash,uFlow,uDead,uSea;uniform vec4 uWarn[4];
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/uOut,v=(u*2.-1.)*vec2(uAspect,1.);float r=length(v)/length(vec2(uAspect,1.));
 vec3 c=textureLod(tA,u,0.).rgb;vec2 px=1./uSrc;vec3 b=(textureLod(tA,u+vec2(px.x,0),0.).rgb+textureLod(tA,u-vec2(px.x,0),0.).rgb+textureLod(tA,u+vec2(0,px.y),0.).rgb+textureLod(tA,u-vec2(0,px.y),0.).rgb)*.25;c=max(c+(c-min(b,c*2.+.2))*.35,0.);
 float sp=uSpeed*smoothstep(.34,1.,r);if(sp>.01){vec3 s=vec3(0);float j=h(gl_FragCoord.xy);for(int i=0;i<9;i++)s+=textureLod(tA,.5+(u-.5)*(1.-(float(i)+j)/9.*.17*sp),0.).rgb;c=mix(c,s/9.,min(1.,sp*2.));}
 c+=textureLod(tBloom,u,0.).rgb*.30+textureLod(tRays,u,0.).rgb*.66*textureLod(tA,u,0.).a;c+=mix(vec3(1.,.28,.08),vec3(1.1,.95,.62),uSea)*uFlash*r*r;
 float g=dot(c,vec3(.3,.55,.15));c=mix(vec3(g),c,.92+.12*uFlow);c*=1.-mix(.42,.24,uSea)*r*r;c=mix(c,vec3(g*1.1,g*.16,g*.12),uDead*.8);
 c+=vec3(.9,.02,.01)*uHurt*smoothstep(.35,1.05,r);
 float mx=max(c.r,max(c.g,max(c.b,1e-4)));vec3 hp=c/mx*(1.-exp(-mx*1.15));hp=mix(hp,vec3(1.,.93,.80),smoothstep(3.5,13.,mx)*.9);c=mix(aces(c*.86),hp,.50);c=pow(max(c-.004,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.45);
 // what is behind you: a red shape on the edge nearest to it, larger as it closes
 for(int i=0;i<4;i++){vec4 w=uWarn[i];if(w.y<=0.)continue;vec2 d=vec2(sin(w.x),cos(w.x));vec2 e=d/max(abs(d.x)/uAspect,abs(d.y));vec2 q=v-e;float a=dot(q,-normalize(e)),s=dot(q,vec2(-normalize(e).y,normalize(e).x));float R=(.035+.085*w.y)*(1.+.3*w.z),W=R*(w.w>.5?9.:3.2+1.8*w.z);float k=(1.-s*s/(W*W))-a/R;float m=smoothstep(0.,1.1,k)*(.30+.65*w.y);c=mix(c,w.w>.5?vec3(.90,1.,1.):vec3(1.,.045,.03),m);c+=(w.w>.5?vec3(.02,.35,.36):vec3(.55,.012,.008))*smoothstep(-1.4,.6,k)*w.y*.4;}
 c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.022;o=vec4(c,1);}`;

/** The rays are drawn with a 4x4 pattern of offsets; a 4x4 average takes the pattern away again. */
export const SOFT_FS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D tA;uniform vec2 uOut;
void main(){vec2 u=gl_FragCoord.xy/uOut,t=1./uOut;vec3 c=vec3(0);for(int i=0;i<4;i++)c+=textureLod(tA,u+(vec2(i&1,i>>1)*2.-.5)*t,0.).rgb;o=vec4(c*.25,1);}`;
