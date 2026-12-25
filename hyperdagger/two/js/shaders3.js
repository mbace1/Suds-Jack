// two/shaders3.js — Season 3's world: a road on legs over a sea of cloud, hovering trucks of
// cut steel, bridges, a tunnel, and a sky that goes from sunset through a storm to morning.
// The steel is the rules' own bytes: what you see torn is torn, for your feet and your missiles.
import { HEAD, HAND, TILE } from './shaders.js';
import { STEEL, PLATES } from './steel.js';
import { ROAD } from './road.js';

export const MAXG = 6, MAXH3 = 4, MAXD = 4;
/** The square of road that things throw shadows on: metres to each side, and from behind you to ahead. */
export const LOT = { x: 14, back: 12, ahead: 54 };
const f = x => (Number.isInteger(x) ? x + '.' : String(x)), G = ROAD.gate, NK = 7 + PLATES.length;

export const ROAD_FS = HEAD(LOT.x, NK) + `
#define hue(i) B[i*7+6].w
uniform vec4 uRoad,uAir,uMid,uTun;uniform vec3 uHour[7];uniform vec4 uGate[${MAXG}],uGap[${MAXH3}],uDoor[${MAXD}],uMark[3];
${PLATES.map((k, i) => `#define ${k.toUpperCase()} ${7 + i}`).join('\n')}
const vec3 HF[${PLATES.length}]=vec3[${PLATES.length}](${PLATES.map(k => `vec3(${STEEL[k].half.map(f)})`).join()});
vec3 ZEN,HOR,GLOW,CLOUD;float SHADE=1.;
int rowRoad(vec2 p){ivec2 c=clamp(ivec2((p-uMid.xy)/uMid.zw*${TILE.floor}.),ivec2(0),ivec2(${TILE.floor - 1}));return ROW_FLOOR+c.y*${TILE.floor}+c.x;}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
bool inT(float z){return uTun.z>.5&&z>uTun.x&&z<uTun.y;}

// ---------------------------------------------------------------- the sky, and what is under the road
vec3 dome(vec3 d){float s=max(dot(d,L),0.);return mix(HOR,ZEN,1.-exp(-max(d.y,0.)*5.4))+GLOW*(pow(s,11.)*.16+pow(s,90.)*.5);}
/** Flat-topped hills, a long way off. */
float ridge(float a){float n=textureLod(tNoise,vec2(a*.33,.31),0.).r,m=textureLod(tNoise,vec2(a*1.3,.77),0.).g;return .006+.060*smoothstep(.47,.495,n)+.052*smoothstep(.56,.58,n)+.016*(m-.4);}
vec3 sky(vec3 o,vec3 d){
 float s=max(dot(d,L),0.),y=max(d.y,0.),cov=uAir.w;vec3 c=dome(d);float cl=0.;
 if(d.y>-.02){vec2 u=d.xz/(y+.17);float n=textureLod(tNoise,vec2(u.x*.105,u.y*.024)+uTime*.0011,0.).r,m=textureLod(tNoise,vec2(u.x*.33+.4,u.y*.065)-uTime*.0021,0.).g,w=textureLod(tNoise,vec2(u.x*.9,u.y*.16)+.2,0.).b;
  float q=n*.58+m*.30+w*.14;cl=smoothstep(mix(.45,.20,cov),mix(.68,.46,cov),q)*smoothstep(.0,.10,y);vec3 lit=mix(CLOUD*.42,CLOUD*1.25+GLOW*.16,smoothstep(.35,.75,w)*(.35+.65*s))+GLOW*pow(s,26.)*.6;c=mix(c,lit,cl*mix(.86,.98,cov));
  c+=vec3(.55,.66,1.)*uRoad.w*(.10+1.5*smoothstep(.45,.75,q)*(.4+.6*m));
  if(uAir.z>.01){vec2 g=d.xz/(d.y+.55)*46.,i=floor(g),r=g-i-.5;float h=h1(i);c+=vec3(.75,.85,1.1)*step(.955,h)*smoothstep(.16,.0,length(r-(vec2(h1(i+7.),h1(i+3.))-.5)*.6))*(.5+.5*sin(uTime*(1.+h*4.)+h*90.))*uAir.z*(1.-cl)*smoothstep(.02,.2,y);}
  c+=mix(uHour[0]*1.9,vec3(1.6,2.,2.5),step(uHour[0].x,uHour[0].z))*uAir.y*smoothstep(.9966,.9975,s)*(1.-cl*.55);}
 float a=atan(d.x,-d.z),e=d.y/max(length(d.xz),.01),k=ridge(a+3.)-e;
 if(e<.13&&k>0.&&e>-.02)c=mix(c,mix(HOR*.46,ZEN*1.1+CLOUD*.20,.55+.45*smoothstep(.0,.07,ridge(a+3.))),.78-.30*smoothstep(.05,.0,e));
 // far below: a sea of cloud. The sun is ahead, so every fold is dark towards you and burns along its top
 if(d.y<.0){float t=(-20.-o.y)/min(d.y,-.0022);vec2 p=(o+d*t).xz;p.y-=uRoad.x*.75;p*=.0021;float l=clamp(t*.0012,0.,3.);vec2 e2=vec2(-.002,.012);p+=(textureLod(tNoise,p*.45+uTime*.0007,l).rg-.5)*.14;
  float x=textureLod(tNoise,p,l).r*.70+textureLod(tNoise,p*2.3+.3,l).g*.24+textureLod(tNoise,p*6.1,l).b*.06,z=textureLod(tNoise,p-e2,l).r*.70+textureLod(tNoise,(p-e2)*2.3+.3,l).g*.24+textureLod(tNoise,(p-e2)*6.1,l).b*.06,r=clamp((x-z)*13.+.18,0.,1.),h=smoothstep(.34,.62,x);
  vec3 b=mix(ZEN*.45+CLOUD*.10,CLOUD*.55+HOR*.10,h);b=mix(b,HOR*.62+GLOW*(.10+.75*pow(s,5.)),r*(.20+.80*h));b+=vec3(.5,.6,.95)*uRoad.w*h*.3;c=mix(b,HOR*.74+GLOW*pow(s,7.)*.20,1.-exp(-max(t-60.,0.)*.00125));}
 return c;}
/** Air between here and there. In the tunnel it is dark, and a little amber. */
vec3 haze(vec3 c,vec3 d,float t){float s=max(dot(d,L),0.);vec3 a=HOR*.80+GLOW*pow(s,7.)*.24+vec3(.3,.36,.5)*uRoad.w*.3;a=mix(a,vec3(.030,.017,.010),uRoad.z);return mix(c,a,1.-exp(-max(t-mix(30.,16.,uRoad.z),0.)*mix(.0125,.016,uAir.w)));}

// ---------------------------------------------------------------- what does not drive: road, bridges, tunnel
bool paved(vec3 p){if(abs(p.x)>13.)return false;for(int i=0;i<${MAXH3};i++){vec4 g=uGap[i];if(p.x>g.x&&p.x<g.y&&p.z>g.z&&p.z<g.w)return false;}return true;}
float rb(vec3 o,vec3 d,vec3 c,vec3 h,out vec3 n){vec3 m=1./(d+step(abs(d),vec3(1e-6))*1e-6),k=m*(o-c),a=abs(m)*h,x=-k-a,y=-k+a;float N=max(max(x.x,x.y),x.z),F=min(min(y.x,y.y),y.z);n=-sign(d)*step(x.yzx,x.xyz)*step(x.zxy,x.xyz);return N>F||N<0.?1e5:N;}
const float TW=12.7,TH=9.6,TC=19.4;
bool bore(vec2 p){return abs(p.x)<TW&&p.y<TH&&abs(p.x)+p.y<TC;}
/** what: 1 road, 2 the broken edge of it, 3 a bridge, 4 the tunnel's skin, 5 the rock it goes into */
float still(vec3 o,vec3 d,float far,out int what,out vec3 n){
 what=0;n=vec3(0,1,0);float best=far;
 if(d.y<-1e-4){float t=-o.y/d.y;vec3 p=o+d*t;if(t<best&&paved(p)){best=t;what=1;}
  for(int i=0;i<${MAXH3};i++){vec4 g=uGap[i];if(g.y<=g.x)continue;if(d.z<0.){float u=(g.z-o.z)/d.z;vec3 q=o+d*u;if(u>0.&&u<best&&q.y<.0&&q.y>-1.7&&q.x>g.x&&q.x<g.y){best=u;what=2;n=vec3(0,0,1);}}
   float X=d.x>0.?g.y:g.x,u=(X-o.x)/d.x;vec3 q=o+d*u;if(u>0.&&u<best&&q.y<0.&&q.y>-1.7&&q.z>g.z&&q.z<g.w&&abs(X)<13.){best=u;what=2;n=vec3(-sign(d.x),0,0);}}}
 for(int i=0;i<${MAXG};i++){vec4 g=uGate[i];if(g.z<.5)continue;vec3 m;float t=rb(o,d,vec3(0.,(g.y+${f(G.h)})*.5,g.x),vec3(13.6,(g.y+${f(G.h)})*.5,.55),m);if(t>best&&o.z>g.x+.55)continue;
  t=rb(o,d,vec3(0.,g.y+${f(G.h / 2)},g.x),vec3(13.6,${f(G.h / 2)},.45),m);if(t<best){best=t;what=3;n=m;}float x=d.x*(g.x-o.z)/d.z+o.x>0.?1.:-1.;t=rb(o,d,vec3(x*12.85,g.y*.5,g.x),vec3(.45,g.y*.5,.45),m);if(t<best){best=t;what=3;n=m;}}
 if(uTun.z>.5){float a=0.;bool in_=inT(o.z);if(!in_){float z=o.z>uTun.y?uTun.y:uTun.x;a=(z-o.z)/d.z;vec3 p=o+d*a;if(a<=0.||a>best)return best;
   if(!bore(p.xy)){float r=textureLod(tNoise,vec2(p.x*.021,.2),0.).r*13.+textureLod(tNoise,vec2(p.x*.09,.6),0.).g*4.;if(p.y>-40.&&p.y<21.-max(abs(p.x)-26.,0.)*.42+r*.7-5.){what=5;n=vec3(0,0,sign(o.z-z));return a;}return best;}}
  float out_=d.z<0.?(uTun.x-o.z)/d.z:(uTun.y-o.z)/max(d.z,1e-5),t=1e5;vec3 m;float u=(sign(d.x)*TW-o.x)/d.x;if(u<t){t=u;m=vec3(-sign(d.x),0,0);}if(d.y>1e-4){u=(TH-o.y)/d.y;if(u<t){t=u;m=vec3(0,-1,0);}}
  float k=abs(d.x)+d.y;if(k>1e-4){float sx=sign(d.x);u=(TC-sx*o.x-o.y)/k;if(u<t){t=u;m=vec3(-sx,-1,0)*.7071;}}
  if(t<out_&&t<best&&o.y+d.y*t>-.1){best=t;what=4;n=m;}}
 return best;}

/** Lamps in the roof: a bar of light every nine metres, on both sides. */
float bars(vec2 p){float s=uRoad.x-p.y;return smoothstep(.42,.34,abs(abs(p.x)-5.2))*smoothstep(.0,.03,fract(s/9.)-.05)*smoothstep(.55,.52,fract(s/9.));}
/** The light those lamps give at p, for a surface that looks along n. */
vec3 lamps(vec3 p,vec3 n){if(!inT(p.z))return vec3(0);float s=uRoad.x-p.z,k=.45+.55*cos((s/9.-.29)*6.2832);float h=max(TH-p.y,1.);vec3 v=normalize(vec3((p.x>0.?5.2:-5.2)-p.x,h,0.));return vec3(2.1,1.02,.34)*k*(max(dot(n,v),0.)+.16)*7./(h*h*.28+7.);}
vec3 near_(vec3 p){vec3 s=vec3(0);for(int i=0;i<4;i++){vec4 q=uGlow[i];if(q.w<=0.)continue;float l=length(p-q.xyz);s+=vec3(3.4,1.35,.34)*min(q.w,2.5)/(1.+l*l*.30);}for(int i=0;i<3;i++){vec4 m=uMark[i];if(m.w<=0.)continue;float l=length(p-m.xyz);s+=vec3(1.6,1.9,4.2)*m.w/(1.+l*l*.5);}return s;}

/** Steel, skulls: how much sun reaches p past them. Marched inside each one's own box, so a hole lets light through. */
float shade(vec3 p,int row){
 float r=1.;if(inT(p.z))r*=smoothstep(uTun.x+34.,uTun.x+4.,p.z);if(r<.01)return 0.;
 for(int n=0;n<${TILE.keep};n++){int i=ask(row,n);if(i>254)break;vec3 v=p-pos(i);float b=dot(v,L),R=rad(i);if(b>R||dot(v,v)-b*b>R*R)continue;int k=kind(i);
  if(k<FLAT){if(b<0.)r=min(r,smoothstep(R*.42,R*.78,sqrt(dot(v,v)-b*b)));continue;}
  mat3 M=axes(i);vec3 q=v*M,e=L*M,inv=1./(e+sign(e)*1e-6+step(abs(e),vec3(0))*1e-6),bx=uK1[k].xyz,x=(-bx-q)*inv,y=(bx-q)*inv,a=min(x,y),z=max(x,y);float t=max(.02,max(a.x,max(a.y,a.z))),end=min(z.x,min(z.y,z.z));
  for(int j=0;j<14;j++){if(t>end)break;float d=body(i,q+e*t).x;r=min(r,.10+d*5.);if(r<.02)return 0.;t+=max(d,.07);}}
 return clamp(r,0.,1.);}

// ---------------------------------------------------------------- the road
vec3 tar(vec3 p,vec3 rd,float t,out vec3 n,out float mir){
 float s=uRoad.x-p.z,px=t*uPix,lod=clamp(log2(px*60.),0.,5.),wet=uAir.x;vec2 w=vec2(p.x,s);
 vec3 a=textureLod(tNoise,w*vec2(.060,.017),lod*.4).rgb,b=textureLod(tNoise,w*vec2(.27,.12),lod*.8).rgb,g=textureLod(tNoise,w*.9,lod).rgb;n=normalize(vec3((g.r-.5)*.10,1.,(g.g-.5)*.10));
 vec3 alb=vec3(.040,.039,.046)*(.35+1.1*a.r)*(.62+.75*b.g)*(.75+.5*g.b);float lane=abs(fract(p.x/4.8+.5)-.5)*4.8;alb*=1.-.30*smoothstep(1.2,.2,lane)*(.4+b.r);
 float cr=textureLod(tCrack,w*.061,lod).r;alb*=1.-.6*cr*smoothstep(.45,.6,a.b);float jt=abs(fract(s/36.)-.5)*36.;alb*=1.-.7*smoothstep(.10+px,.04,abs(jt-18.));
 // paint: dashes between the lanes, a solid line at each edge
 float f=abs(fract((p.x+7.2)/4.8+.5)-.5)*4.8,ln=smoothstep(.095+px,.055-px*.3,f)*step(abs(p.x),9.)*smoothstep(.0,.02,.40-fract(s/11.)),ed=smoothstep(.10+px,.05,abs(abs(p.x)-12.05));float pa=max(ln,ed)*(.35+.75*smoothstep(.30,.55,b.b))*clamp(1.4-px*1.6,.3,1.);alb=mix(alb,vec3(.50,.48,.44),pa*.85);
 float pud=wet*smoothstep(.62-.35*wet,.72-.25*wet,a.g*.7+b.r*.4);alb*=1.-.45*wet;
 int row=rowRoad(p.xz);float ks=1.;vec3 cy=vec3(0);
 for(int j=0;j<${TILE.keep};j++){int i=ask(row,j);if(i>254)break;int k=kind(i);vec3 v=p-pos(i);if(k<FLAT){float R=rad(i)*.72,l=length(v.xz);ks*=1.-.5*smoothstep(R*1.5,R*.2,l)*smoothstep(4.,.3,-v.y-R*.4);continue;}
  // the pads: two long lamps under each side, and a soft dark box between them. The light on the road is their distance
  vec3 h=HF[k-7],q=v*axes(i);vec2 o=abs(q.xz)-h.xz;float dk=length(max(o,0.))+min(max(o.x,o.y),0.),up=clamp(1.-(pos(i).y-h.y-.9)*.35,0.,1.);ks*=1.-.80*smoothstep(1.1,-1.2,dk)*up;
  if(k==SIGN)continue;vec4 X=ext(i);float pz=h.z*.644,pd=length(vec2(abs(q.x)-h.x*.72,max(abs(abs(q.z)-pz)-h.z*.21,0.)));cy+=mix(vec3(.05,1.05,1.25),vec3(2.4,.22,.04),step(.01,X.y))*X.z*up*(exp(-pd*pd*3.2)*1.5+exp(-pd*1.25)*.55);}
 vec3 c=alb*(AMB*3.2+KEY*(.75*K.y+.12)*ks+SUN*L.y*SHADE*2.1+lamps(p,vec3(0,1,0))+near_(p+vec3(0,.2,0)));c+=cy*(alb*9.+.045*(.5+b.g)+.10*pud);
 vec3 r=reflect(rd,n);c+=SUN*pow(max(dot(r,L),0.),mix(26.,90.,wet))*SHADE*(.05+.40*wet)*(.4+g.b);
 for(int i=0;i<4;i++){vec4 q=uRing[i];if(q.w<=0.)continue;float l=length(p.xz-q.xy)-q.z;c+=vec3(3.4,1.9,.8)*q.w*exp(-l*l*9.);}
 // the lip of a hole in the road burns, so that you see it from far away
 for(int i=0;i<${MAXH3};i++){vec4 q=uGap[i];if(q.y<=q.x)continue;vec2 o=abs(p.xz-vec2(q.x+q.y,q.z+q.w)*.5)-vec2(q.y-q.x,q.w-q.z)*.5;float l=length(max(o,0.))+min(max(o.x,o.y),0.);c=mix(c,vec3(.02),smoothstep(1.4,.0,l+(b.r-.5)*1.6)*.7);c+=vec3(4.2,.95,.12)*(smoothstep(.26+px,.05,abs(l-.14))*(.6+.4*sin(uTime*7.+s*.8))+exp(-l*1.6)*.07);}
 mir=(.025+.90*pow(1.-max(-rd.y,0.),5.))*mix(.30,1.,wet)*(.35+.65*pud+.25*g.b)*(1.-pa*.6);mir=max(mir-.02,0.);return c;}

vec3 ends(vec3 p,vec3 n,float t){ // the slab, broken off: grey, with iron sticking out
 vec2 w=vec2(abs(n.x)>.5?p.z:p.x,p.y);vec3 a=textureLod(tNoise,w*.35,0.).rgb;float iron=smoothstep(.07,.03,length(vec2(fract(w.x*1.4)-.5,(p.y+.8)*1.4)));vec3 alb=vec3(.17,.16,.155)*(.4+.9*a.r);return alb*(AMB*3.+KEY*(max(dot(n,K),0.)+.2))+vec3(3.,.62,.08)*smoothstep(-.22,-.02,p.y)*.8+vec3(1.8,.4,.06)*iron;}

vec3 bridge(vec3 p,vec3 n,vec3 d,float t){ // hazard paint and lamps: low, and it does not move for you
 float gy=0.;for(int i=0;i<${MAXG};i++)if(uGate[i].z>.5&&abs(p.z-uGate[i].x)<.6)gy=uGate[i].y;float v=(p.y-gy)/${f(G.h)},px=t*uPix;vec2 w=abs(n.x)>.5?p.zy:abs(n.y)>.5?p.xz:p.xy;vec3 a=textureLod(tNoise,w*.23,0.).rgb,b=textureLod(tNoise,w*1.1,1.).rgb;
 vec3 alb=vec3(.105,.105,.115)*(.45+.9*a.r)*(.7+.6*b.g);float tr=smoothstep(.10+px,.05,abs(abs(fract(p.x*.45)-.5)*2.2-clamp(v*1.1,0.,1.)*1.1));if(v>0.)alb*=.55+.9*max(tr,step(.86,v));
 float st=step(.5,fract((p.x+p.y)*.62)),hz=max(step(0.,v)*step(v,.42)*step(.5,abs(n.z)),step(v,0.)*step(.5,abs(n.z))*step(p.y,2.6));alb=mix(alb,mix(vec3(.018),vec3(.62,.36,.03),st)*(.5+.7*a.g),hz*smoothstep(.25,.45,b.r+.25));
 vec3 c=alb*(AMB*2.6+KEY*(max(dot(n,K),0.)*1.1+.18)+SUN*max(dot(n,L),0.)+near_(p))+SUN*pow(1.-abs(dot(n,d)),4.)*.12;
 float l=length(vec2(abs(fract(p.x/2.7)-.5)*2.7,(v-.06)*${f(G.h)}));if(v>-.05)c+=vec3(7.,2.1,.22)*(smoothstep(.12+px,.05,l)+exp(-l*5.)*.22)*(.55+.45*sin(uTime*6.+floor(p.x/2.7)*1.6));return c;}

vec3 lining(vec3 p,vec3 n,float t){ // the tunnel: ribs, lamps, a white stripe that runs with you
 float s=uRoad.x-p.z,px=t*uPix;vec2 w=abs(n.x)>.9?vec2(s,p.y):vec2(s,p.x);vec3 a=textureLod(tNoise,w*vec2(.05,.11),0.).rgb,b=textureLod(tNoise,w*.37,1.).rgb;float rib=smoothstep(.36,.42+px*.05,abs(fract(s/6.)-.5));vec3 alb=vec3(.135,.125,.115)*(.35+.85*a.r)*(.7+.6*b.g)*mix(1.,.45,rib);
 float seam=smoothstep(.06+px,.02,abs(fract(s/2.)-.5)*2.);alb*=1.-.4*seam;float day=smoothstep(uTun.x+60.,uTun.x,p.z)+.6*smoothstep(uTun.y-26.,uTun.y,p.z);
 float y=p.y-1.5,ch=abs(n.x)>.9?step(abs(y),.42)*step(.5,fract(s/3.4+abs(y)*.55)):0.;alb=mix(alb,vec3(.62,.60,.54)*(.5+.6*b.r),ch*.8);
 vec3 c=alb*(AMB*.7+lamps(p,n)*2.2+near_(p)+(HOR+GLOW*.4)*day*1.4);if(n.y<-.9){float l=bars(vec2(p.x,p.z));c+=vec3(8.5,4.6,1.6)*l+vec3(.9,.42,.12)*exp(-abs(abs(p.x)-5.2)*1.1)*(.4+.6*cos((s/9.-.29)*6.2832));}
 return c;}
vec3 cliff(vec3 p,vec3 n,vec3 d,float t){
 vec3 a=textureLod(tNoise,p.xy*vec2(.016,.060),0.).rgb,b=textureLod(tNoise,p.xy*vec2(.07,.21),0.).rgb;float bed=fract(p.y*.42+a.r*1.4),q=max(max(abs(p.x)-TW,p.y-TH),(abs(p.x)+p.y-TC)*.7071);
 vec3 alb=mix(vec3(.20,.085,.055),vec3(.33,.165,.10),bed)*(.35+.9*b.r)*(1.-.5*smoothstep(.12,.0,bed));float rim=smoothstep(1.35,1.25,q);alb=mix(alb,vec3(.30,.29,.27)*(.6+.6*b.g),rim);
 vec3 c=alb*(AMB*3.+KEY*(max(dot(n,K),0.)*1.2+.15));c+=vec3(6.5,3.4,1.)*smoothstep(.16,.07,abs(q-.62))*step(.45,fract((atan(p.y-4.,p.x)+3.15)*5.));return c;}

// ---------------------------------------------------------------- steel
float seg3(float x,float c,float w,float px){return smoothstep(w+px,w-px*.5,abs(x-c));}
vec3 plate(int i,vec3 q,vec3 p,vec3 rd,float t,bool full){
 int kd=kind(i);vec3 h=HF[kd-7];float cell=uK0[kd].w,e=cell*(full?.72:1.4),px=t*uPix;vec2 k=vec2(1,-1);vec4 X=ext(i);mat3 M=axes(i);bool box=kd==BOX,sg=kd==SIGN;float open=step(1.,X.w)*step(X.w,1.9),dead=step(1.9,X.w),H=hue(i);
 vec3 v=body(i,q),n=normalize(k.xyy*body(i,q+k.xyy*e).x+k.yyx*body(i,q+k.yyx*e).x+k.yxy*body(i,q+k.yxy*e).x+k.xxx*body(i,q+k.xxx*e).x);
 float in_=smoothstep(.02,.085,-v.z),ao=clamp(.30+body(i,q+n*.22).x*3.3,0.,1.)*clamp(.45+body(i,q+n*.46).x*1.2,0.,1.),m=v.y,near=clamp(1.25-px*16.,0.,1.);vec3 g=n;
 vec3 u=q+vec3(H*31.,0.,H*77.),a=textureLod(tNoise,(abs(n.y)>.6?u.xz:abs(n.x)>.6?u.zy:u.xy)*.16,0.).rgb,b=textureLod(tNoise,(abs(n.y)>.6?u.xz:abs(n.x)>.6?u.zy:u.xy)*.71,clamp(log2(px*90.),0.,5.)).rgb;
 // the paint of each one: rust red, sea green, mustard, bone, slate
 vec3 coat=H<.24?vec3(.40,.066,.036):H<.46?vec3(.030,.190,.200):H<.64?vec3(.440,.250,.050):H<.82?vec3(.400,.375,.330):vec3(.070,.105,.200),alb;float gloss=.35,em=0.;vec3 glow=vec3(0);
 float inner=box&&abs(q.z-.9)<4.05&&q.y>-1.25?smoothstep(.45,.75,max(max(-sign(q.x)*n.x,-sign(q.z-.9)*n.z),q.y>.4?-n.y:q.y<.3?n.y:0.)):0.;
 float deck=smoothstep(.78,.92,m),paint=smoothstep(.45,.52,m)*(1.-deck),pod=smoothstep(.20,.12,m);
 if(sg){float f=max(abs(q.x)/h.x,abs(q.z)/h.z);alb=mix(vec3(.012,.105,.060),vec3(.62,.61,.56),max(step(.90,f)*step(f,.955),0.));vec2 z=q.xz*vec2(1.,-1.);float ar=max(step(abs(abs(z.x-1.6)-(.55-z.y)),.15)*step(-.35,z.y)*step(z.y,.55),step(abs(z.x-1.6),.12)*step(abs(z.y),.75));vec2 c=floor((z+vec2(2.5,.62))*vec2(3.2,3.2));float tx=step(.44,h1(c+floor(H*50.)))*step(z.x,.55)*step(-2.5,z.x)*step(abs(z.y),.62)*step(.12,fract((z.y+.62)*1.05));alb=mix(alb,vec3(.66,.65,.60),max(ar,tx)*step(.5,abs(n.y))*near);alb*=.6+.7*b.g;}
 else{
  vec3 bare=mix(vec3(.105,.104,.122),vec3(.235,.228,.250),clamp(a.r*1.5-.35+(b.g-.5)*.5,0.,1.))*(.75+.5*b.r);bare=mix(bare,vec3(.18,.070,.032)*(.6+.8*b.r),smoothstep(.60,.78,a.g*.8+b.b*.26)*.7);
  alb=mix(vec3(.030,.031,.038)*(.7+.7*b.g),bare,deck);
  if(deck>.5&&n.y>.5){ // a deck: plates, treads, wear, and a yellow edge
   float sm=max(seg3(abs(fract(q.z/1.5)-.5)*1.5,.75,.022,px),seg3(q.x,0.,.018,px));vec2 r=q.xz*8.5;float tr=smoothstep(.10,.03,abs(abs(fract(r.x)-.5)+abs(fract(r.y+step(1.,mod(r.x,2.))*.5)-.5)-.30))*near;alb*=1.+.22*tr;alb*=1.-.62*sm*clamp(1.2-px*5.,.2,1.);
   float ed=min(h.x-abs(q.x),h.z-abs(q.z)),hz=step(.30,ed)*step(ed,.48);alb=mix(alb,mix(vec3(.03),vec3(.55,.33,.04),step(.5,fract((q.x*sign(q.x)+q.z)*1.25))),hz*smoothstep(.34,.5,b.r+.10)*.85);}
  if(paint>.4&&box){ // a container: folded steel, rails, doors at the back, a number nobody reads
   bool side=abs(n.x)>.55,tp=n.y>.55;float w=side?q.z:q.x,fr=side?step(abs(q.z),3.72+.0)*step(abs(q.y-.2),1.34):tp?step(abs(q.x),1.42):0.,z=q.z-.9;if(side)fr=step(abs(z),3.85)*step(abs(q.y-.2),1.34);if(tp)fr*=step(abs(z),3.8);
   float ph=(tp?z:w)*11.4,sn=sin(ph),cs=cos(ph)*clamp(1.35-px*13.,0.,1.);float cut=smoothstep(.96,.35,abs(sn));vec3 along=side?vec3(0,0,1):vec3(0,0,1);if(side||tp)g=normalize(n-along*cs*cut*(tp?.34:.58)*fr);
   alb=coat*(.62+.62*a.r)*(.80+.4*b.g);alb*=mix(1.,.62+.38*smoothstep(-.7,.5,sn),fr*clamp(1.35-px*13.,0.,1.));
   if(n.z>.55){float dr=max(max(seg3(abs(q.x),.42,.035,px),seg3(abs(q.x),1.14,.035,px)),seg3(q.x,0.,.03,px)*.8);alb*=1.-.55*seg3(q.x,0.,.035,px);alb=mix(alb,vec3(.28),max(seg3(abs(q.x),.42,.035,px),seg3(abs(q.x),1.14,.035,px))*.8);alb=mix(alb,vec3(.5),step(abs(q.y+.35),.07)*step(abs(abs(q.x)-.6),.24)*.7);}
   if(side){vec2 c=vec2((q.z-2.1)*sign(n.x)*4.2+6.,(q.y-1.12)*7.);if(c.x>0.&&c.x<12.&&abs(c.y)<1.6){vec2 r=vec2(c.x*2.,c.y*1.5+2.4);float gl=step(.42,h1(floor(r)+floor(H*90.)))*step(.22,fract(c.x*.5));alb=mix(alb,vec3(.62,.60,.55),gl*near*.75);}}
   float ru=smoothstep(.55,.75,b.r*.45+a.b*.4+.30*smoothstep(-.6,-1.3,q.y-.2));alb=mix(alb,vec3(.13,.048,.022)*(.5+b.g),ru*.75);gloss=.5;}
  else if(paint>.4){alb=coat*(.6+.6*a.r)*(.8+.4*b.g);gloss=.5;if(abs(q.z)>h.z-1.4&&n.y<.6&&abs(n.z)>.5){float hl=seg3(abs(q.x),h.x*.62,.22,px)*seg3(q.y,-.42,.07,px);glow+=(q.z<0.?vec3(4.2,4.,3.4):vec3(3.4,1.5,.25))*hl*(1.-dead);}}
  alb=mix(alb,vec3(.060,.056,.060)*(.5+.8*a.r),inner);gloss*=1.-.8*inner;
  // a strip of light round the deck: cyan holds, amber is going, red is leaving
  if(n.y>.35&&(deck>.5||box&&paint>.4)&&in_<.3&&inner<.5){float ed=box?min(h.x-abs(q.x),4.1-abs(q.z-.9)):min(h.x-abs(q.x)-max(0.,-q.z-(h.z-1.2))*.52,h.z-abs(q.z)),st=smoothstep(.055+px*.6,.02,abs(ed-.15));vec3 lc=mix(mix(vec3(.10,1.9,2.2),vec3(3.6,1.75,.12),smoothstep(.38,.62,X.x)),vec3(5.2,.32,.06),smoothstep(.70,.86,X.x));if(X.y>.01)lc=vec3(7.5,.40,.08)*(.35+.65*step(.5,fract(X.y*5.5)));glow+=lc*(st*1.0+exp(-max(ed-.15,0.)*7.)*.10)*(1.-dead)*(.55+.45*min(X.z,2.));}
  if(pod>.4){alb=vec3(.020,.021,.026);gloss=1.;float un=smoothstep(-.35,-.85,n.y);glow+=mix(vec3(.25,3.9,4.6),vec3(6.,.6,.1),step(.01,X.y))*un*X.z*(.8+.2*sin(uTime*23.+q.z*5.));glow+=vec3(.05,.55,.65)*X.z*smoothstep(-.35,.25,-n.y)*.25;}
 }
 vec3 N=M*normalize(g+vec3(b.r-.5,0.,b.b-.5)*.10);float fc=max(dot(N,-rd),0.),fz=pow(1.-fc,5.),nl=max(dot(N,L),0.);vec3 lp=lamps(p,N)+near_(p);
 vec3 c=alb*(AMB*(1.3+.7*N.y)*2.1+KEY*(max(dot(N,K),0.)*1.15+.07)*(.3+.7*ao)+SUN*nl*SHADE*.90+lp);vec3 r=reflect(rd,N),env=r.y>0.?dome(r):mix(HOR*.55,vec3(.012,.013,.018),smoothstep(.0,-.25,r.y));env*=1.-uRoad.z*.92;c+=env*(.035+.55*fz)*gloss*(.25+.75*ao)*(.4+.9*b.g)*(1.-in_);
 c+=SUN*pow(max(dot(r,L),0.),mix(14.,46.,gloss))*SHADE*.30*gloss*ao;c+=KEY*pow(max(dot(N,normalize(K-rd)),0.),26.)*.28*gloss*ao;c+=SUN*fz*nl*SHADE*.25*clamp(1.3-px*18.,.15,1.);c*=(.22+.78*ao)*(1.-.45*inner);
 // light from the pads comes up between the trucks
 c+=alb*vec3(.10,1.25,1.45)*X.z*max(.30-N.y,0.)*exp(-max(p.y,0.)*.75)*(1.-dead)*1.4;c+=glow*(1.-in_);
 // torn steel: a bright lip that cools, dark inside; a wreck burns through its seams; an open container is the way on
 float w=.19;vec3 gg=body(i,q-n*w);float lip=smoothstep(.0,w,gg.x-gg.z)*(1.-in_),ht=max(hot(i),dead*.35),ed=exp(-max(-v.z-.02,0.)*9.);
 if(in_>0.){float z=textureLod(tNoise,q.xy*.8+q.z*.33,0.).r,y=textureLod(tNoise,q.zy*1.7-uTime*.03,0.).g;vec3 co=mix(vec3(.030,.022,.022),vec3(.075,.055,.050),y)*(AMB*4.+KEY*.8+lp),mo=mix(vec3(.9,.09,.01),vec3(7.,2.5,.45),smoothstep(.35,.68,z*.6+y*.45));vec3 ins=co+mo*(ed*(.30+.9*ht)+ht*.35*smoothstep(.4,.7,z));
  if(open>.5){float f=q.z*.9+uTime*5.,ru=.5+.5*sin(f);float rib=smoothstep(.30,.46,abs(fract(q.z*.62)-.5));ins=mix(vec3(.30,.055,.012),vec3(3.4,1.15,.22),smoothstep(.40,.95,z*.55+ru*.40))*(.25+.75*ao)*(1.-.72*rib)+vec3(4.6,2.3,.70)*exp(-max(5.-abs(q.z),0.)*2.6);}c=mix(c,ins,in_);}
 c+=vec3(5.2,1.45,.20)*lip*(.50+1.1*ht+open*.8)+vec3(1.5,.50,.10)*inner*(.25+a.r)*(.35+.65*ao)*(ht*.22+open*(.80*exp(-max(h.z-abs(q.z),0.)*1.15)+.045));
 if(dead>.5){float cr=textureLod(tNoise,q.xz*.55+q.y*.4,0.).g-.5;c*=.26;c+=vec3(5.4,1.0,.10)*(smoothstep(.013,.0,abs(cr))+.16*smoothstep(.055,.0,abs(cr)))*smoothstep(.40,.62,a.r+.12*b.g)*(.65+.35*sin(uTime*11.+q.z*2.));}
 return c;}

// ---------------------------------------------------------------- what flies at you
vec3 bone(int i,vec3 q,vec3 p,vec3 rd,float t,bool full){
 int kd=kind(i);bool dig=kd==DREAD;float cell=uK0[kd].w,e=cell*(full?.75:1.3),z=dig?.52:1.12;vec2 k=vec2(1,-1);vec4 X=ext(i);float gone=plane(i).w<90.?1.:0.;vec3 v=body(i,q),n=normalize(k.xyy*body(i,q+k.xyy*e).x+k.yyx*body(i,q+k.yyx*e).x+k.yxy*body(i,q+k.yxy*e).x+k.xxx*body(i,q+k.xxx*e).x);mat3 M=axes(i);
 float in_=smoothstep(.012,.075,-v.z)*(dig?1.:gone),val=v.y;vec3 w=q*z,tx=textureLod(tNoise,w.xy*1.3+w.z*.4,0.).rgb+textureLod(tNoise,w.zy*1.3+.4,0.).rgb-1.;n=normalize(n+tx*.16);vec3 N=M*n;float ao=clamp(.14+body(i,q+n*.10).x*8.,0.,1.)*clamp(.26+body(i,q+n*.26).x*3.,0.,1.);
 float b=smoothstep(.04,.72,val+tx.x*.06);vec3 alb=dig?mix(vec3(.012,.011,.016),vec3(.120,.112,.135),b)*(.8+.5*tx.z):mix(vec3(.060,.034,.030),vec3(.74,.65,.54),b)*(.85+.5*tx.z);
 float nl=max(dot(N,L),0.),fc=max(dot(N,-rd),0.),fz=pow(1.-fc,4.);vec3 lp=lamps(p,N)+near_(p)*.45;vec3 c=alb*(AMB*(1.3+N.y)*2.+KEY*(max(dot(N,K),0.)*1.25+.06)*(.3+.7*ao)+SUN*nl*SHADE*.85+lp);c*=.10+.90*ao;
 vec3 r=reflect(rd,N);c+=KEY*pow(max(dot(N,normalize(K-rd)),0.),dig?60.:26.)*(dig?1.3:.5)*ao+dome(vec3(r.x,abs(r.y),r.z))*(dig?.20+.5*fz:.10*fz)*ao*(1.-uRoad.z*.9);c+=SUN*fz*.5*max(dot(N,L)+.35,0.)*ao+vec3(1.2,.10,.04)*fz*uRoad.z*.7;
 if(in_>0.){float m=textureLod(tNoise,q.xy*.9+q.z*.4,0.).r;c=mix(c,mix(vec3(.9,.10,.02),vec3(6.5,2.2,.4),smoothstep(.35,.62,m))*(.35+.65*ao)*(dig?1.:mix(1.,X.z,gone)*.5),in_);}
 if(dig){float cr=textureLod(tNoise,w.xy*.55+w.z*.3,0.).g-.5;c+=vec3(5.,1.1,.15)*(smoothstep(.024,.0,abs(cr))+.3*smoothstep(.08,.0,abs(cr)))*X.w*(1.-in_);}c+=vec3(2.2,1.,.4)*hot(i)*.45;
 vec4 E=uK2[kd];vec3 ev=vec3(abs(q.x),q.yz)-E.xyz;float ey=smoothstep(.95,.35,length(ev)/max(E.w,.01));c+=vec3(9.,.55,.08)*ey*(1.-gone)*(1.+.8*uRoad.z);return c;}

/** Things so thin that they are drawn flat: the rail, the lamp posts, the masts far out. */
void sides(inout vec3 c,vec3 o,vec3 d,float far){
 for(int i=0;i<4;i++){float X=(i&1)==0?-1.:1.;bool mast=i<2;X*=mast?74.:12.75;float t=(X-o.x)/d.x;if(t<.05||t>min(far,mast?380.:210.))continue;vec3 p=o+d*t;if(p.y<-24.||p.y>(mast?26.:7.6)||inT(p.z))continue;float s=uRoad.x-p.z,px=t*uPix,a=0.,l=0.;vec3 k=vec3(0);
  if(uTun.z>.5&&mast&&p.z<uTun.y&&p.z>uTun.x)continue;
  if(mast){float u=abs(fract(s/92.)-.5)*92.,h=(p.y+24.)/46.,w=mix(3.6,.45,clamp(h,0.,1.));a=max(smoothstep(.22+px,.1,abs(u-w)),step(u,w)*smoothstep(.20+px,.08,abs(abs(fract(p.y*.16+.5)-.5)*6.-u*1.7)))*step(p.y,22.);a=max(a,smoothstep(.16+px,.05,abs(p.y-(16.+.0014*(46.-u)*(46.-u)*0.)-2.2*pow(1.-u/46.,2.)))*.55);k=vec3(5.,.35,.12)*smoothstep(.7+px,.2,length(vec2(u,p.y-22.4)))*(.3+.7*step(.5,fract(uTime*.8)));a*=.85;}
  else{if(!paved(vec3(X>0.?12.6:-12.6,0.,p.z)))continue;float u=abs(fract(s/3.)-.5)*3.,q=abs(fract(s/28.)-.5)*28.;a=max(max(smoothstep(.17+px,.12,abs(p.y-.72)),smoothstep(.07+px,.03,u)*step(p.y,.86)),smoothstep(.10+px,.05,q)*step(p.y,6.6))*step(0.,p.y);l=length(vec2(max(q-.5,0.),p.y-6.6));k=vec3(6.,4.2,2.2)*(smoothstep(.13+px,.05,l)+exp(-l*2.6)*.16)*(.30+.9*uAir.z+.5*uAir.w);}
  vec3 m=(ZEN*.5+AMB*.55+KEY*.05)*(mast?1.:1.5)+(mast?vec3(0):SUN*.05*step(.6,p.y)*step(p.y,.84));c=mix(c,haze(m,d,mast?t*.45:t),clamp(a,0.,1.))+k*exp(-t*.006);}}
/** The mouth of an open container, whatever is behind it. Bright means go. */
vec3 mouths(vec3 o,vec3 d,float far){vec3 s=vec3(0);for(int i=0;i<${MAXD};i++){vec4 m=uDoor[i];if(m.w<=0.)continue;vec3 v=m.xyz-o;float t=dot(v,d);if(t<.4||t>far+.6)continue;float q=length(v-d*t)/1.22;float away=smoothstep(7.,22.,t);s+=(vec3(1.3,.70,.22)*exp(-q*q*1.5)*(.05+.22*away)+vec3(7.5,4.3,1.4)*exp(-(q-1.)*(q-1.)*mix(420.,90.,away))*(.75+.25*sin(uTime*9.+q*4.))*(.10+.75*away))*m.w;}return s;}
/** Lightning is about to choose this truck: a thread of light stands on it, and gets surer. */
vec3 marks(vec3 o,vec3 d,float far){vec3 s=vec3(0);for(int i=0;i<3;i++){vec4 m=uMark[i];if(m.w<=0.)continue;vec2 v=m.xz-o.xz,e=normalize(d.xz);float a=dot(v,e),t=a/max(length(d.xz),.01);if(a<0.||t>far+3.)continue;float y=o.y+d.y*t-m.y;if(y<-.2)continue;float w=(textureLod(tNoise,vec2(y*.09,uTime*1.7+float(i)*.3),0.).r-.5)*1.6*min(y*.2,1.),l=abs(dot(v,vec2(-e.y,e.x))+w);s+=(vec3(3.2,3.8,8.)*exp(-l*l*mix(90.,18.,m.w))+vec3(.35,.45,1.3)*exp(-l*1.6))*m.w*m.w*(.7+.3*sin(uTime*47.))*exp(-y*.02);}return s;}

` + HAND + `void main(){
 SUN=uHour[0];KEY=uHour[1]+vec3(.75,.85,1.15)*uRoad.w*.8;AMB=uHour[2]+vec3(.10,.12,.17)*uRoad.w;ZEN=uHour[3];HOR=uHour[4];GLOW=uHour[5];CLOUD=uHour[6];KEY*=1.-.80*uRoad.z;AMB*=1.-.45*uRoad.z;
 ivec2 tc=ivec2(gl_FragCoord.xy/uRes*vec2(${TILE.x},${TILE.y}));int row=tc.y*${TILE.x}+tc.x;vec2 uv=(2.*gl_FragCoord.xy/uRes-1.)*vec2(uAspect,1.);vec3 c;oDep=vec4(0,0,0,1);
 if(uv.x>0.&&uv.y<.25&&handHit(uv,c)){oCol=vec4(c,.12);oDep=vec4(.05);return;}
 vec3 d=uCam*lensDir(uv),o=uEye,n,q,r=d;int what,id,m=-1;float far=still(o,d,400.,what,n),t=trace(o,d,min(far,170.),72,row,id,q),mir=0.,air=1.;if(id<0)t=far;vec3 p=o+d*t,mp=p;
 if(id>=0||what==1)SHADE=shade(id>=0?p-d*.06:p+vec3(0,.02,0),id>=0?ROW_BODY+id:rowRoad(p.xz));
 if(id>=0)c=vec3(0);
 else if(what==1){c=tar(p,d,t,n,mir);air=.35;if(mir>.0&&uQ>0){r=reflect(d,normalize(vec3(n.x*.35,1.,n.z*.35)));r.y=max(r.y,.004);float u=trace(p+vec3(0,.02,0),r,40.,22,${TILE.x * TILE.y}+row,m,q);mp=p+r*u;if(m<0){vec3 s=dome(r)*(1.-uAir.w*.3);if(inT(p.z)){float h=(TH-p.y)/max(r.y,.02);vec3 z=p+r*h;s=vec3(6.,3.2,1.1)*bars(z.xz)*step(abs(z.x),9.)+vec3(.03,.018,.01);}c+=min(s,vec3(3.))*mir;}}}
 else if(what==2)c=ends(p,n,t);else if(what==3)c=bridge(p,n,d,t);else if(what==4)c=lining(p,n,t);else if(what==5)c=cliff(p,n,d,t);
 else{c=sky(o,d);t=400.;}
 if(id>=0||m>=0){bool own=id>=0;int w=own?id:m;vec3 e=own?d:r,b;if(kind(w)>=FLAT)b=plate(w,q,mp,e,t,own);else b=bone(w,q,mp,e,t,own);if(own){c=b;air=.30;}else c+=min(b,vec3(3.))*mir;}
 if(t<399.)c=haze(c,d,t);sides(c,o,d,t);c+=mouths(o,d,t)+marks(o,d,t);
 if(!(c.x<1e4))c=vec3(0);oCol=vec4(c,t>399.?1.-.5*uAir.w:air*(1.-uRoad.z));oDep=vec4(t);}
`;

/** Bits of steel: bare, painted, or still burning. vG says which paint. */
export const SCRAP_FS = `#version 300 es
precision highp float;in vec3 vP;in vec3 vQ;in float vH;in float vG;out vec4 o;uniform sampler2D tDep;uniform vec2 uRes;uniform vec3 uEye;uniform vec3 uHour[7];uniform float uDark;
const vec3 L=normalize(vec3(.10,.27,-1.)),K=normalize(vec3(-.45,.85,.55));
void main(){float z=textureLod(tDep,gl_FragCoord.xy/uRes,0.).r;if(length(vP-uEye)>z+.02)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),r=normalize(vP-uEye);if(dot(n,r)>0.)n=-n;
 vec3 a=vG<1.5?vec3(.60,.52,.43):vG<2.5?vec3(.34,.33,.36):vG<3.5?vec3(.40,.066,.036):vG<4.5?vec3(.03,.19,.20):vG<5.5?vec3(.44,.25,.05):vG<6.5?vec3(.40,.375,.33):vec3(.07,.105,.20);
 vec3 c=a*(uHour[2]*3.+uHour[1]*(max(dot(n,K),0.)+.1)*(1.-.7*uDark)+uHour[0]*max(dot(n,L),0.)*.8*(1.-uDark))+uHour[1]*pow(max(dot(reflect(r,n),K),0.),18.)*(vG<1.5?.1:.7);float e=smoothstep(.05,.9,vH)*(.55+.45*vQ.y);c=mix(c,mix(vec3(2.2,.22,.02),vec3(7.,2.8,.5),vH),clamp(e*1.3,0.,1.));o=vec4(c,.3);}`;
