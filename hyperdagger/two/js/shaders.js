// two/shaders.js — one world, one light. Every solid thing is a distance field:
// the sculpts are small 3D textures (the SAME bytes sim.js cuts), so a hole in
// the rules is a hole in the picture, in the reflection and in the shadow.
export const MAXB = 22;

/** Screen point <-> direction. s = 1 is an ordinary lens; s = 0.5 is the wide one, which
 *  bends straight lines instead of stretching the edges. */
export const LENS = `
uniform float uAspect,uK,uLens;
vec3 lensDir(vec2 uv){float r=length(uv);if(r<1e-5)return vec3(0,0,-1);float th=atan(r*uK*uLens)/uLens;return vec3(uv/r*sin(th),-cos(th));}
vec2 lensUv(vec3 v,out float ok){float l=length(v),q=length(v.xy);float th=atan(q,-v.z);ok=step(th*uLens,1.42);return q<1e-6?vec2(0):v.xy/q*tan(min(th*uLens,1.42))/(uLens*uK);}
`;

export const FULL_VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

export const WORLD_FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
layout(location=0) out vec4 oCol;layout(location=1) out vec4 oDep;
${LENS}
uniform vec2 uRes;uniform vec3 uEye;uniform mat3 uCam;uniform float uTime,uPix,uFlow;uniform int uQ;
uniform int uN;uniform vec4 uBp[${MAXB}];uniform mat3 uBm[${MAXB}];uniform vec4 uBs[${MAXB}];uniform vec4 uBc[${MAXB}];uniform vec4 uBx[${MAXB}];
uniform sampler3D tSkull,tBrute;uniform sampler2D tNoise,tCrack;
uniform vec3 uHS,uHB,uES,uEB;uniform vec2 uCS,uCB;uniform vec4 uJaw;uniform vec4 uEyeS,uEyeB;
uniform vec4 uRing[4];uniform vec4 uGlow[4];uniform vec4 uHand;
const vec3 L=normalize(vec3(.10,.27,-1.));const vec3 K=normalize(vec3(-.45,.85,.55));
const vec3 SUN=vec3(5.2,1.75,.52),KEY=vec3(.95,.93,1.06),AMB=vec3(.060,.030,.034);
#define DISC 13.
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}

vec3 volB(float slot,vec3 p){vec3 l=uHB-.5*uCB.x,q=clamp(p,-l,l),u=q/(2.*uHB)+.5;u.z=(u.z+slot)/3.;vec3 t=textureLod(tBrute,u,0.).rgb;vec3 o=p-q;float oo=dot(o,o),d=(t.r*2.-1.)*uCB.y;if(oo>0.)d=sqrt(oo+max(d,0.)*max(d,0.));return vec3(d,t.g,(t.b*2.-1.)*uCB.y);}
vec3 volS(vec3 p){vec3 l=uHS-.5*uCS.x,q=clamp(p,-l,l),u=q/(2.*uHS)+.5;vec3 t=textureLod(tSkull,u,0.).rgb;vec3 o=p-q;float oo=dot(o,o),d=(t.r*2.-1.)*uCS.y;if(oo>0.)d=sqrt(oo+max(d,0.)*max(d,0.));return vec3(d,t.g,d);}
vec3 body(int i,vec3 p){
 vec4 s=uBs[i];vec3 r;
 if(s.y>.5)r=volB(s.y-1.,p);
 else{ // a jaw that opens: the lower part of the field turns on its hinge
  float a=uBx[i].x;if(a<.01||p.y>uJaw.x)r=volS(p);
  else{float c=cos(a),n=sin(a);vec2 q=p.yz-uJaw.xy;vec3 g=vec3(p.x,uJaw.x+q.x*c+q.y*n,uJaw.y-q.x*n+q.y*c);r=volS(g);r.x=max(r.x,g.y-uJaw.x);float hd=uJaw.x-p.y;if(hd<r.x){vec3 h=volS(p);h.x=max(h.x,hd);if(h.x<r.x)r=h;}}
 }
 vec4 c=uBc[i];if(c.w<90.){float e=dot(p,c.xyz)-c.w;if(e>r.x){r.x=e;r.z=min(r.z,-.2);}}
 return r;}
vec3 boxOf(int i){return uBs[i].y>.5?uEB:uES;}
/** Nearest body along a ray. Bodies arrive sorted near to far, so most of them cost one sphere test. */
float trace(vec3 o,vec3 d,float best,int steps,out int id,out vec3 lp){
 id=-1;lp=vec3(0);
 for(int i=0;i<uN;i++){vec3 v=o-uBp[i].xyz;float b=dot(v,d),c=dot(v,v)-uBp[i].w*uBp[i].w,h=b*b-c;if(h<0.||(c>0.&&b>0.))continue;h=sqrt(h);if(-b-h>best)continue;
  float s=uBs[i].x;vec3 q=v*uBm[i]/s,e=d*uBm[i],inv=1./(e+sign(e)*1e-6+step(abs(e),vec3(0))*1e-6),bx=boxOf(i),a1=(-bx-q)*inv,a2=(bx-q)*inv,mn=min(a1,a2),mx=max(a1,a2);
  float t=max(0.,max(mn.x,max(mn.y,mn.z))),end=min(best/s,min(mx.x,min(mx.y,mx.z)));
  for(int k=0;k<steps;k++){if(t>end)break;float r=body(i,q+e*t).x;if(r<max(.0022,t*uPix)){best=t*s;id=i;lp=q+e*t;break;}t+=max(r*.96,.006);}}
 return best;}
/** How much sun reaches p. A brute is marched, so light falls through the hole you made. */
float sunVis(vec3 p,int skip){
 float r=1.;
 for(int i=0;i<uN;i++){if(i==skip)continue;vec3 v=p-uBp[i].xyz;float b=dot(v,L),R=uBp[i].w,d2=dot(v,v)-b*b;if(b>0.||d2>R*R)continue;
  if(uBs[i].y<.5){r=min(r,smoothstep(R*.42,R*.78,sqrt(d2)));continue;}
  float s=uBs[i].x;vec3 q=v*uBm[i]/s,e=L*uBm[i];float t=max(0.,(-b-R)/s),end=(-b+R)/s;for(int k=0;k<16;k++){if(t>end)break;float d=body(i,q+e*t).x;r=min(r,.12+d*7.);if(r<.02)break;t+=max(d,.05);}}
 return clamp(r,0.,1.);}

vec3 sky(vec3 d){
 float s=max(dot(d,L),0.),y=d.y;vec2 u=d.xz/(abs(y)+.32);
 vec3 c=mix(vec3(.20,.014,.010),vec3(.010,.004,.012),smoothstep(-.03,.5,y));
 float n=textureLod(tNoise,u*.10+uTime*.0016,0.).r,m=textureLod(tNoise,vec2(u.x*.05+.3,y*1.6)+n*.05,0.).g;
 c+=vec3(.62,.060,.018)*smoothstep(.46,.78,m)*exp(-abs(y-.12)*5.)*(.7+.6*uFlow);c*=.55+.8*smoothstep(.25,.75,n);
 c+=vec3(8.,3.4,1.1)*smoothstep(.9966,.9976,s)+vec3(2.2,.50,.09)*pow(s,90.)*.7+vec3(.72,.075,.018)*pow(s,11.)*.42;
 if(y<.0){float g=textureLod(tNoise,d.xz/min(y,-.02)*.02,0.).r;c=mix(c,vec3(.012,.003,.004)+vec3(.55,.07,.014)*smoothstep(.5,.8,g)*exp(y*2.5)*.5,smoothstep(.0,-.10,y));}
 return c;}

vec3 molten(vec3 q,float heat){float n=textureLod(tNoise,q.xy*.55+q.z*.21,0.).r,m=textureLod(tNoise,q.zy*.9-uTime*.02,0.).g;float k=smoothstep(.34,.68,n*.62+m*.42);return mix(vec3(.50,.022,.004),vec3(5.2,1.18,.13),k*k)*(.35+.9*heat);}

vec3 bone(int i,vec3 q,vec3 p,vec3 rd,float t,bool full){
 bool br=uBs[i].y>.5;float e=(br?uCB.x:uCS.x)*(full?.75:1.3);vec2 k=vec2(1,-1);
 vec3 v=body(i,q),n=normalize(k.xyy*body(i,q+k.xyy*e).x+k.yyx*body(i,q+k.yyx*e).x+k.yxy*body(i,q+k.yxy*e).x+k.xxx*body(i,q+k.xxx*e).x);
 float in_=smoothstep(.012,.075,-v.z),cut=0.;
 vec3 qq=q*(br?.42:1.);vec3 tx=textureLod(tNoise,qq.xy*1.3+qq.z*.4,0.).rgb+textureLod(tNoise,qq.zy*1.3+.4,0.).rgb-1.;
 if(br){vec3 w=q-n*.20;vec3 g=body(i,w);cut=smoothstep(.0,.20,g.x-g.z);}
 n=normalize(n+tx*(br?.10+.22*in_:.16+.22*in_));vec3 N=uBm[i]*n;
 float val=v.y,a1=br?.20:.10,a2=br?.52:.24,ao=clamp(.22+body(i,q+n*a1).x/a1*.80,0.,1.)*clamp(.38+body(i,q+n*a2).x/a2*.66,0.,1.);
 vec3 dark=br?vec3(.050,.018,.017):vec3(.050,.026,.024),mid=br?vec3(.20,.105,.090):vec3(.50,.41,.33),iv=vec3(.90,.80,.64);
 vec3 alb=mix(mix(dark,mid,br?smoothstep(.055,.13,val+tx.x*.045):smoothstep(.04,.30,val+tx.x*.05)),iv,br?smoothstep(.17,.55,val):smoothstep(.40,.75,val));alb*=.82+.55*tx.z;
 float sh=full?sunVis(p+N*.05,i):1.;float nl=dot(N,L);float self=br&&full?clamp(.5+body(i,q+n*.05+L*uBm[i]*.22).x*6.,0.,1.):1.;
 float fr=pow(1.-max(dot(N,-rd),0.),4.5);vec3 H=normalize(K-rd);
 vec3 c=alb*(AMB*(1.4+N.y)*2.+KEY*(max(dot(N,K),0.)*1.15+.05)*(.35+.65*ao)+SUN*max(nl,0.)*sh*self*.95+SUN*.05*max(-N.y,0.));
 c+=alb*vec3(.75,.16,.05)*max(.35-N.y,0.)*exp(-max(p.y,0.)*.28)*1.3;c*=ao;c+=(alb*.45+.018)*KEY*pow(max(dot(N,H),0.),br?18.:30.)*.8*ao;c+=SUN*fr*.46*max(nl+.30,0.)*sh*ao;
 // what was inside is molten; the lip of a cut is the hottest line on the body
 float open=uBx[i].y;
 if(in_>.0||cut>.0){float lip=exp(-abs(-v.z-.03)*26.);vec3 mo=molten(q,.45+.55*open)*(.45+.55*ao)+vec3(7.,2.5,.6)*lip*(.25+1.1*open);if(uBc[i].w<90.)mo*=uBx[i].z;if(!br)mo=vec3(.05,.008,.006)+vec3(1.1,.12,.02)*pow(ao,3.);c=mix(c,mo,in_);c+=vec3(3.4,.62,.09)*cut*(1.-in_)*(.35+.5*open+uBs[i].z*.5)*(uBc[i].w<90.?uBx[i].z:1.);}
 // veins under the skin wake with damage
 if(br){float v1=textureLod(tNoise,qq.xy*.33+qq.z*.2,0.).g-.5,w=(smoothstep(.022,.0,abs(v1))+.35*smoothstep(.07,.0,abs(v1)))*uBx[i].w*smoothstep(.0,.2,uBx[i].w);c+=vec3(3.6,.50,.06)*w*(1.-in_)*(.4+.6*ao);}
 c+=vec3(1.6,.42,.10)*uBs[i].z*(br?.10:.55);
 vec4 E=br?uEyeB:uEyeS;vec3 ev=vec3(abs(q.x),q.yz)-E.xyz;float ey=smoothstep(E.w,E.w*.45,length(ev));c+=vec3(7.,.85,.12)*ey*(br?1.+2.5*uBx[i].x:1.)*step(uBc[i].w<90.?1.:0.,.5);
 return c;}

vec3 floorCol(vec3 p,vec3 rd,float t,out float mir){
 float r=length(p.xz);float lod=clamp(log2(t*uPix*90.),0.,5.);
 vec3 n=textureLod(tNoise,p.xz*.07,lod*.6).rgb,cr=textureLod(tCrack,p.xz*.105,lod).rgb;
 float ck=cr.r,cell=cr.g;float grit=textureLod(tNoise,p.xz*.41,lod).b;vec3 alb=vec3(.030,.021,.023)*(.15+1.3*n.r*grit*1.8)*(.55+.8*cell)*(1.-.6*smoothstep(.0,.35,ck));
 float near=exp(-max(r-2.,0.)*.0),pulse=.55+.25*sin(uTime*1.3+cell*6.28)+.35*uFlow;
 float vein=smoothstep(.36,.66,textureLod(tNoise,p.xz*.045+.37,0.).g+.10*sin(uTime*.35+cell*9.));vec3 em=(vec3(3.2,.34,.035)*pow(ck,mix(3.5,1.1,min(lod*.45,1.)))*mix(1.,.75,min(lod*.3,1.))+vec3(.50,.035,.006)*pow(ck,1.2))*pulse*(.10+1.25*vein);
 for(int i=0;i<4;i++){vec4 g=uRing[i];if(g.w<=0.)continue;float d=length(p.xz-g.xy)-g.z;em+=vec3(5.,1.5,.3)*g.w*exp(-d*d*11.)+vec3(4.,.55,.06)*g.w*ck*step(d,0.)*exp(d*.35)*2.+vec3(1.4,.22,.03)*g.w*exp(-abs(d)*1.2)*.6;}
 for(int i=0;i<4;i++){vec4 g=uGlow[i];if(g.w<=0.)continue;float d=length(p-g.xyz);em+=vec3(1.3,.28,.04)*g.w*(.25+ck*1.5+grit)/(1.+d*d*.5);}
 float rim=smoothstep(.20,.0,abs(r-12.80));em+=vec3(4.6,.70,.08)*rim*(.45+.45*uFlow)+vec3(.7,.07,.012)*smoothstep(2.0,.0,13.-r)*.25;
 float sh=sunVis(p+vec3(0,.02,0),-1);float ks=1.;
 for(int i=0;i<uN;i++){vec3 v=p-uBp[i].xyz;float R=uBp[i].w*.72,d=length(v.xz-K.xz/K.y*-v.y*0.);ks*=1.-.62*smoothstep(R*1.5,R*.2,d)*smoothstep(5.,.3,-v.y-R*.4);}
 vec3 c=alb*(AMB*4.+KEY*K.y*ks*.8)+alb*SUN*L.y*sh*2.0*ks;
 vec3 h=normalize(L-rd);c+=SUN*pow(max(h.y,0.),160.)*sh*.55*(.3+.9*n.b);c+=SUN*.020*sh*pow(max(dot(rd,L),0.),3.);
 mir=(.07+.62*pow(1.-max(-rd.y,0.),5.))*(1.-.75*ck)*(.25+1.1*n.b*grit*1.9);return c+em;}

float seg(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 e=b-a;float h=clamp(dot(p-a,e)/dot(e,e),0.,1.);return length(p-a-e*h)-mix(ra,rb,h)-.0035*smoothstep(.16,.0,min(h,1.-h));}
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
   c=alb*(AMB*3.+KEY*(max(dot(n,kk),0.)+.12)+SUN*max(dot(n,l),0.)*.75)*ao+SUN*fr*(.12+.3*max(dot(n,l)+.3,0.))*ao+vec3(3.,1.4,.5)*uHand.y*smoothstep(-.05,-.24,p.z)*(.3+.7*max(dot(n,vec3(0,.2,-1)),0.));return true;}
  t+=max(r*.9,.0008);if(t>end)break;}
 return false;}

void main(){
 vec2 uv=(2.*gl_FragCoord.xy/uRes-1.)*vec2(uAspect,1.);vec3 c;oDep=vec4(0,0,0,1);float air=1.;
 if(uv.x>0.&&uv.y<.25&&handHit(uv,c)){oCol=vec4(c,.12);oDep=vec4(.05);return;}
 vec3 d=uCam*lensDir(uv),o=uEye;float far=200.;bool fl=false;
 if(d.y<-1e-4){float tf=-o.y/d.y;vec3 p=o+d*tf;if(dot(p.xz,p.xz)<DISC*DISC){far=tf;fl=true;}}
 int id;vec3 q;float t=trace(o,d,far,64,id,q);
 if(id>=0){vec3 p=o+d*t;c=bone(id,q,p,d,t,true);}
 else if(fl){vec3 p=o+d*t;float m;c=floorCol(p,d,t,m);
  if(uQ>0){vec2 w=(textureLod(tNoise,p.xz*.35,0.).rg-.5)*.05;vec3 r=normalize(reflect(d,normalize(vec3(w.x,1.,w.y))));int j;vec3 g;float u=trace(p+vec3(0,.02,0),r,40.,26,j,g);vec3 rc=j>=0?bone(j,g,p+r*u,r,u,false):min(sky(vec3(r.x,max(r.y,.01),r.z)),vec3(3.));c+=rc*m;}
  else c+=min(sky(reflect(d,vec3(0,1,0))),vec3(2.))*m;}
 else{c=sky(d);t=400.;}
 float hz=1.-exp(-max(min(t,40.)-13.,0.)*.016);if(t<399.)c=mix(c,vec3(.16,.016,.010)+vec3(1.6,.34,.06)*pow(max(dot(d,L),0.),10.)*.7,hz);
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
uniform vec3 uEye;uniform mat3 uCam;out vec3 vP;out vec3 vQ;out float vH;
void main(){float c=cos(aA.w),s=sin(aA.w);vec3 v=aV*aS.xyz,k=aA.xyz;v=v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);vP=aP.xyz+v;vQ=aV;vH=aP.w;vec3 e=(vP-uEye)*uCam;float ok;vec2 p=lensUv(e,ok);float z=length(e);gl_Position=ok<.5?vec4(3,3,0,1):vec4(p/vec2(uAspect,1.),z/60.-1.,1);}`;
export const SHARD_FS = `#version 300 es
precision highp float;in vec3 vP;in vec3 vQ;in float vH;out vec4 o;uniform sampler2D tDep;uniform vec2 uRes;uniform vec3 uEye;
const vec3 L=normalize(vec3(.10,.27,-1.)),K=normalize(vec3(-.45,.85,.55));
void main(){float z=textureLod(tDep,gl_FragCoord.xy/uRes,0.).r;float t=length(vP-uEye);if(t>z+.02)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,vP-uEye)>0.)n=-n;
 vec3 alb=vec3(.52,.42,.33);vec3 c=alb*(vec3(.10,.045,.045)+vec3(.95,.93,1.06)*max(dot(n,K),0.)*.9+vec3(5.2,1.75,.52)*max(dot(n,L),0.)*.35);float e=smoothstep(.05,.9,vH)*smoothstep(-.3,.9,dot(n,normalize(vec3(.3,-.6,.5)))+vQ.y*.5);c=mix(c,vec3(3.4,.62,.06),e);o=vec4(c,.3);}`;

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
precision highp float;out vec4 o;uniform sampler2D tA,tBloom,tRays;uniform vec2 uOut,uSrc,uSun;uniform float uAspect,uSpeed,uHurt,uTime,uFlash,uFlow,uDead;uniform vec4 uWarn[4];
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/uOut,v=(u*2.-1.)*vec2(uAspect,1.);float r=length(v)/length(vec2(uAspect,1.));
 vec3 c=textureLod(tA,u,0.).rgb;vec2 px=1./uSrc;vec3 b=(textureLod(tA,u+vec2(px.x,0),0.).rgb+textureLod(tA,u-vec2(px.x,0),0.).rgb+textureLod(tA,u+vec2(0,px.y),0.).rgb+textureLod(tA,u-vec2(0,px.y),0.).rgb)*.25;c=max(c+(c-min(b,c*2.+.2))*.35,0.);
 float sp=uSpeed*smoothstep(.34,1.,r);if(sp>.01){vec3 s=vec3(0);float j=h(gl_FragCoord.xy);for(int i=0;i<9;i++)s+=textureLod(tA,.5+(u-.5)*(1.-(float(i)+j)/9.*.17*sp),0.).rgb;c=mix(c,s/9.,min(1.,sp*2.));}
 c+=textureLod(tBloom,u,0.).rgb*.30+textureLod(tRays,u,0.).rgb*.66*textureLod(tA,u,0.).a;c+=vec3(1.,.45,.16)*uFlash*r*r;
 float g=dot(c,vec3(.3,.55,.15));c=mix(vec3(g),c,.92+.12*uFlow);c*=1.-.42*r*r;c=mix(c,vec3(g*1.1,g*.16,g*.12),uDead*.8);
 c+=vec3(.9,.02,.01)*uHurt*smoothstep(.35,1.05,r);
 float mx=max(c.r,max(c.g,max(c.b,1e-4)));vec3 hp=c/mx*(1.-exp(-mx*1.15));hp=mix(hp,vec3(1.,.93,.80),smoothstep(3.5,13.,mx)*.9);c=mix(aces(c*.86),hp,.50);c=pow(max(c-.004,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.45);
 // what is behind you: a red shape on the edge nearest to it, larger as it closes
 for(int i=0;i<4;i++){vec4 w=uWarn[i];if(w.y<=0.)continue;vec2 d=vec2(sin(w.x),cos(w.x));vec2 e=d/max(abs(d.x)/uAspect,abs(d.y));vec2 q=v-e;float a=dot(q,-normalize(e)),s=dot(q,vec2(-normalize(e).y,normalize(e).x));float R=(.030+.062*w.y)*(1.+.7*w.z),W=R*(3.4+1.6*w.z);float k=R*(1.-s*s/(W*W))-a;float m=smoothstep(.0,.007,k);c=mix(c,vec3(.95,.05,.04),m*(.45+.5*w.y));c+=vec3(.70,.02,.01)*exp(-max(-k,0.)*16.)*w.y*.5*(1.-m)*smoothstep(W*2.,0.,abs(s));}
 c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.022;o=vec4(c,1);}`;

/** The rays are drawn with a 4x4 pattern of offsets; a 4x4 average takes the pattern away again. */
export const SOFT_FS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D tA;uniform vec2 uOut;
void main(){vec2 u=gl_FragCoord.xy/uOut,t=1./uOut;vec3 c=vec3(0);for(int i=0;i<4;i++)c+=textureLod(tA,u+(vec2(i&1,i>>1)*2.-.5)*t,0.).rgb;o=vec4(c*.25,1);}`;
