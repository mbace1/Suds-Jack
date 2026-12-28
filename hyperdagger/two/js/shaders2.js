// two/shaders2.js — Season 2's world: an island of cut stone, an open sea, and waves you can
// see through where they are thin. The stone and the water are the rules' own (SEA_GLSL reads
// the bytes sea.js writes), so what you see is what you stand on and what hits you.
import { HEAD, HAND, TILE } from './shaders.js';
import { SEA_GLSL, MAXC, MAXH } from './sea.js';

/** Half the width of the floor that bodies throw shadows on. */
export const LAND_HALF = 18;

export const SEA_FS = HEAD(LAND_HALF) + SEA_GLSL + `
float DAY=0.;
/** White morning, gold by the time the walls come, violet on the last stone. */
vec3 hour(vec3 a,vec3 b,vec3 c){return mix(mix(a,b,smoothstep(.02,.34,DAY)),c,smoothstep(.52,.86,DAY));}
// everything heavy is worked out once a pixel and shared: a function that is called six times is built six times, and a player waits for that
vec3 ZEN,HOR,GLOW;float PAST=1.,SHADE=1.;

/** What stands on the horizon: old stepped towers, and one skull the size of a hill, up to its teeth in the sea. */
float tower(float x,float y,float w,float h){float a=abs(x)/w;return a>1.?0.:step(y,h*ceil((1.-a)*5.)/5.);}
vec2 skyline(float a,float y){
 float m=max(max(tower(a-.62,y,.085,.052),tower(a-.79,y,.055,.030)),max(tower(a+1.45,y,.13,.080),max(tower(a-2.3,y,.10,.060),tower(a+2.75,y,.085,.05))));
 vec2 q=vec2(a+.72,y-.050);float sk=step(length(q*vec2(1.,1.12)),.080);sk=max(sk,step(abs(q.x),.052)*step(y,.03));float dark=0.;
 if(sk>0.){vec2 e=vec2(abs(q.x)-.034,y-.045);dark=step(length(e*vec2(1.,1.1)),.020)+step(abs(q.x)*1.8+abs(y-.021),.013);dark=max(dark,step(y,.010)*step(.5,fract(q.x*70.)));}
 return vec2(max(m,sk),min(dark,1.));}
/** The sky as water, gold and wet stone see it: its colours and its glow, no clouds. */
vec3 dome(vec3 d){float s=max(dot(d,L),0.);return mix(HOR,ZEN,1.-exp(-max(d.y,0.)*(3.4+1.6*DAY)))+GLOW*(pow(s,10.)*.20+pow(s,90.)*.55);}
vec3 sky(vec3 d){
 float s=max(dot(d,L),0.),y=max(d.y,0.);vec3 c=dome(d);
 vec2 u=d.xz/(y+.24);float n=textureLod(tNoise,u*vec2(.030,.085)+uTime*.0006,0.).r,m=textureLod(tNoise,u*vec2(.09,.20)+.3-uTime*.0011,0.).g;
 float cl=smoothstep(.47,.74,n*.68+m*.34)*smoothstep(.02,.16,y);c=mix(c,hour(vec3(.80,.86,.90),vec3(1.02,.74,.50),vec3(.95,.34,.26))*(.72+.5*s)+GLOW*pow(s,90.)*.4,cl*.72);
 c+=hour(vec3(9.,8.,6.),vec3(9.5,6.4,3.),vec3(9.,3.6,1.3))*smoothstep(.9966,.9976,s);
 if(d.y<.12){vec2 k=skyline(atan(d.x,-d.z),y/max(length(d.xz),.01));c=mix(c,mix(HOR,ZEN,.42)*(.80-.22*k.y),k.x*.62);}
 return c;}
/** Air between here and there. */
vec3 haze(vec3 c,vec3 d,float t){float s=max(dot(d,L),0.);return mix(c,HOR*.94+GLOW*pow(s,10.)*.20,1.-exp(-max(t-26.,0.)*.0085));}

/** Something tall stands between p and the light at the end of d: how much gets by. A door lets a shaft through. */
float past(vec3 p,vec3 d,float soft){
 float r=1.;for(int i=0;i<${MAXC};i++){if(uCrest[i*3+2].x<.5)continue;vec4 A=uCrest[i*3];float ds=dot(d.xz,A.xy),t=-(dot(p.xz,A.xy)-A.z)/ds;if(abs(ds)<.02||t<.1||t>60.)continue;vec3 q=p+d*t;vec4 c=crest(i,q.xz,land(q.xz));float v=(q.y-c.z)/max(c.w,.05),k=smoothstep(1.+soft,1.-soft,v);
  for(int j=0;j<${MAXH};j++){vec4 h=uHole[i*${MAXH}+j];if(h.w>9.)k*=smoothstep(h.z*.7,h.z*1.1,length(vec2(c.y-h.x,q.y-(c.z+h.y*c.w))));}r*=1.-k*smoothstep(.05,.5,c.w);}
 return r;}

// ---------------------------------------------------------------- stone
#define edge(g,k) (k==2?g.z:k==1?g.y:g.x)
/** Three terraces with upright sides: exact in height, stepped sideways by their own distance. what: 1 a top, 2 a side. */
float stone(vec3 o,vec3 d,float far,int steps,out vec4 g,out int what,out int k){
 float hs=max(length(d.xz),1e-4),t=0.;what=0;g=vec4(9);k=o.y>=T1?2:o.y>=T0?1:0;bool lip=false;
 if(o.y>=T2){if(d.y>-1e-4)return far;t=(T2-o.y)/d.y;lip=true;}
 for(int i=0;i<steps;i++){if(t>far)return far;vec3 p=o+d*t;g=land(p.xz);float e=edge(g,k);
  if(lip&&e<0.){what=1;return t;}lip=false;if(e<.010+t*uPix){what=2;return t;}
  float lo=k==2?T1:k==1?T0:-9.,hi=k==2?T2:k==1?T1:T0,tv=d.y<0.?(lo-p.y)/d.y:(hi-p.y)/max(d.y,1e-6),th=e/hs*.97;
  if(th<tv)t+=max(th,.004);else{t+=tv+1e-4;if(d.y<0.){if(k==0)return far;k--;lip=true;}else{if(k==2)return far;k++;}}}
 return far;}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
/** Courses of cut slabs, no two the same length. x: how near a joint (0 is in it), y: which slab, zw: where on it, -1..1. */
vec4 slabs(vec2 p,vec2 z){float r=floor(p.y/z.y),o=h1(vec2(r,3.1)),u=p.x/z.x+o*7.3,i=floor(u),j=h1(vec2(i,r))*.44-.22,k=h1(vec2(i+1.,r))*.44-.22,f=u-i;if(f<j+.0){i-=1.;k=j;j=h1(vec2(i,r))*.44-.22;f+=1.;}else if(f>1.+k){i+=1.;j=k;k=h1(vec2(i+1.,r))*.44-.22;f-=1.;}
 float w=1.+k-j,x=(f-j)/w,y=fract(p.y/z.y);vec2 q=vec2(min(x,1.-x)*w*z.x,min(y,1.-y)*z.y);return vec4(min(q.x,q.y),h1(vec2(i,r)+.37),x*2.-1.,y*2.-1.);}
/** Old stone, cut square; a band of glazed tile runs along every edge, so you can see where the step is. */
vec3 rock(vec3 p,vec3 d,float t,vec4 g,int what,int k,out vec3 n,out float wet){
 float px=t*uPix,lod=clamp(log2(px*110.),0.,5.),h=.10;n=vec3(0,1,0);vec2 w;float e=edge(g,k);
 if(what==2){vec2 q=vec2(edge(land(p.xz+vec2(h,0)),k)-edge(land(p.xz-vec2(h,0)),k),edge(land(p.xz+vec2(0,h)),k)-edge(land(p.xz-vec2(0,h)),k));n=normalize(vec3(q.x,0.,q.y)+1e-5);w=vec2(abs(n.z)>abs(n.x)?p.x:p.z+31.,p.y+.75);}
 else{w=p.xz;if(g.w>.01)n=normalize(vec3(land(p.xz+vec2(h,0)).w-land(p.xz-vec2(h,0)).w,h*1.6,land(p.xz+vec2(0,h)).w-land(p.xz-vec2(0,h)).w));}
 vec3 a=textureLod(tNoise,w*.080,lod*.5).rgb,b=textureLod(tNoise,w*.46,lod).rgb,m=textureLod(tNoise,w*1.7,lod).rgb;vec2 q=w+(b.rg-.5)*.10;vec4 sl=slabs(q,what==1?vec2(1.75,1.18):vec2(.92,.30));
 float worn=smoothstep(.02,.16,g.w),jt=mix(.020,.012,float(what-1)),gap=(1.-smoothstep(jt-px,jt+px*1.3+.012,sl.x))*(1.-worn)*clamp(1.3-px*14.,.35,1.),bev=smoothstep(.13,.02,sl.x)*(1.-worn)*clamp(1.2-px*9.,0.,1.),cr=textureLod(tCrack,w*.13+sl.y,lod).r*step(.52,sl.y);
 vec3 alb=mix(vec3(.060,.068,.070),vec3(.185,.176,.150),clamp(sl.y*.62+(a.r-.5)*1.1+.18,0.,1.))*(.50+.95*b.g)*(.62+.76*m.r);alb=mix(alb,vec3(.045,.085,.062)*(.6+.9*m.g),smoothstep(.52,.70,a.b*.75+b.b*.28)*.62);
 alb*=1.-.28*cr;alb=mix(alb,vec3(.012,.018,.018),gap);alb=mix(alb,vec3(.30,.285,.245)*(.6+.8*m.r),worn*.85);
 if(bev>0.)n=normalize(n+(what==1?vec3(sl.z*sl.z*sl.z,0.,sl.w*sl.w*sl.w):vec3(0.,sl.w*sl.w*sl.w,0.))*bev*.55);
 float top=k==2?T2:k==1?T1:T0,rim=what==1?smoothstep(-.40-px,-.40+px,e)*smoothstep(-.20+px,-.20-px,e):smoothstep(.175+px,.175-px,top-p.y)*smoothstep(.055-px,.055+px,top-p.y);
 if(rim>0.){vec2 u=what==1?p.xz*5.2:vec2(w.x*5.2,p.y*8.4),f=abs(fract(u)-.5),i=floor(u);float z=h1(i);float gz=mix(step(.86,z),.14,clamp(px*14.-.2,0.,1.));z=mix(z,.55,clamp(px*14.-.2,0.,1.));vec3 tile=mix(vec3(.004,.105,.120),mix(vec3(.012,.205,.195),vec3(.46,.27,.05),gz),z)*(1.-.75*smoothstep(.40-px*3.,.47,max(f.x,f.y))*clamp(1.2-px*22.,0.,1.));alb=mix(alb,tile,rim*(1.-worn)*smoothstep(.20,.36,b.r));}
 // rounded by touch: the light catches the last hand's breadth of every edge
 n=normalize(n+vec3(b.r-.5,0.,b.b-.5)*.20+vec3(m.r-.5,0.,m.b-.5)*.26);
 wet=smoothstep(.42,.05,p.y-LEVEL+(a.g-.5)*.3);float slick=0.;for(int i=0;i<${MAXC};i++){vec4 A=uCrest[i*3];if(uCrest[i*3+2].x<.5)continue;float s=dot(p.xz,A.xy)-A.z;slick=max(slick,step(s,.5)*exp(s*.09));}wet=max(wet,slick*.85);alb*=1.-.48*wet;
 int fr=rowFloor(p.xz);float sh=SHADE*PAST;
 // a step throws its shadow over the one below
 {float hh=0.;vec3 q=p+n*.03;for(int i=0;i<7;i++){q+=L*(.16+float(i)*.12);if(q.y>T2)break;vec4 z=land(q.xz);float f=floorAt(z);hh=max(hh,smoothstep(-.02,.10,f-q.y));}sh*=1.-hh;}
 float ks=1.;for(int j=0;j<${TILE.keep};j++){int i=ask(fr,j);if(i>254)break;vec3 v=p-pos(i);float R=rad(i)*.72,l=length(v.xz);ks*=1.-.55*smoothstep(R*1.5,R*.2,l)*smoothstep(5.,.3,-v.y-R*.4);}
 float nook=what==1?(k==2?1.:.42+.58*smoothstep(.0,.75,edge(g,k+1))):.50+.50*smoothstep(-.1,.7,p.y-(k==2?T1:k==1?T0:LEVEL));if(what==1&&k<2)nook=mix(nook,1.,smoothstep(.75,.76,edge(g,k+1)));
 vec3 c=alb*(AMB*2.6*(1.+.6*n.y)+KEY*(max(dot(n,K),0.)*.95+.14)*ks)*nook+alb*SUN*max(dot(n,L)+.06,0.)*sh*1.25;
 vec3 r=reflect(d,n);float fz=pow(1.-max(dot(n,-d),0.),5.);c+=dome(normalize(vec3(r.x,abs(r.y)+.02,r.z)))*(.02+.55*fz)*wet*(.45+.55*sh);c+=SUN*pow(max(dot(r,L),0.),mix(18.,90.,wet))*sh*(.05+.50*wet)*(.4+1.2*m.b);
 for(int i=0;i<4;i++){vec4 q=uRing[i];if(q.w<=0.)continue;float l=length(p.xz-q.xy)-q.z;c+=vec3(3.4,2.7,1.5)*q.w*exp(-l*l*14.)+vec3(.9,.65,.3)*q.w*exp(-abs(l)*1.4)*.5;}
 for(int i=0;i<4;i++){vec4 q=uGlow[i];if(q.w<=0.)continue;float l=length(p-q.xyz);c+=alb*vec3(6.,4.4,2.2)*q.w/(1.+l*l*.5);}
 return c;}

// ---------------------------------------------------------------- the sea
vec3 WHITE=vec3(1);
vec2 chop(vec2 p,float t){float f=1./(1.+t*.035);vec2 a=textureLod(tNoise,p*.045+vec2(uTime*.007,uTime*.011),0.).rg-.5,b=textureLod(tNoise,p*.17-vec2(uTime*.016,-uTime*.012),clamp(t*.05,0.,4.)).gb-.5,c=textureLod(tNoise,p*.61+uTime*.03,clamp(t*.10,0.,5.)).br-.5;return (a*.55+b*.34*f+c*.26*f*f);}
vec3 ocean(vec3 p,vec3 d,float t,out vec3 n,out float mir){
 vec4 g=land(p.xz);vec2 w=chop(p.xz,t);n=normalize(vec3(w.x,1.,w.y));float deep=max(LEVEL-floorAt(g),0.),e=LEVEL<T0?g.x:LEVEL<T1?g.y:g.z;
 float sh=SHADE*PAST;if(max(abs(p.x),abs(p.z))>22.)deep=1.6;
 // shallow water is a window: the stone under it, a little moved by the light
 vec3 body=mix(vec3(.012,.150,.165),vec3(.006,.060,.085),smoothstep(.0,30.,t))*(AMB*3.+KEY*.9+SUN*.10*sh);
 if(deep<1.5){vec2 q=p.xz+d.xz*deep*.7+w*.5*deep;vec4 z=land(q);vec2 u=q*.150;vec4 cr=textureLod(tCrack,u,1.);vec3 a=textureLod(tNoise,u*.52,0.).rgb;float ca=textureLod(tNoise,q*.33+uTime*.03,0.).g+textureLod(tNoise,q*.29-uTime*.027,0.).r;
  vec3 bed=mix(vec3(.10,.13,.12),vec3(.26,.27,.23),cr.g*.7+.4*a.r)*(1.-.7*cr.r)*(AMB*3.+KEY*.7+SUN*sh*(.10+1.1*smoothstep(.20,.0,abs(ca-1.02))));body=mix(bed*mix(vec3(1),vec3(.35,.95,.90),min(deep*1.4,1.)),body*vec3(1.2,1.35,1.2),1.-exp(-deep*1.5));}
 float f=.02+.98*pow(1.-max(dot(n,-d),0.),5.);vec3 r=reflect(d,n);r.y=abs(r.y)+.01;r=normalize(r);float b=past(p,r,.10);vec3 c=body+mix(vec3(.010,.105,.110)*(KEY+AMB),dome(r),b)*f;
 c+=SUN*pow(max(dot(r,L),0.),220.)*sh*2.2+SUN*vec3(.02,.10,.09)*pow(max(dot(d,L),0.),6.)*sh*.35;
 float lap=e-.30-.28*sin(uTime*.7+p.x*.3+p.z*.2),x=textureLod(tNoise,p.xz*.31+uTime*.02,0.).g,y=textureLod(tNoise,p.xz*.93-uTime*.03,0.).r;float fo=smoothstep(.55,.0,lap-x*.55+.10)*smoothstep(.34,.62,x*.45+y*.62)+smoothstep(.10,.0,abs(lap-.55+x*.6))*.55*smoothstep(.40,.6,y);
 if(max(abs(p.x),abs(p.z))>22.)fo=0.;fo=max(fo,smoothstep(.66,.80,textureLod(tNoise,p.xz*vec2(.021,.05)+uTime*.004,0.).g*.6+y*.45)*.35*smoothstep(90.,20.,t));
 c=mix(c,WHITE*(.55+.45*sh),clamp(fo,0.,1.)*.90);mir=f*(1.-min(fo,1.))*b;
 for(int i=0;i<4;i++){vec4 q=uRing[i];if(q.w<=0.)continue;float l=length(p.xz-q.xy)-q.z;c+=WHITE*q.w*exp(-l*l*10.)*.9;}
 return c;}

// ---------------------------------------------------------------- waves
float swell(vec3 o,vec3 d,float far,out int id,out vec4 c){
 id=-1;float best=far;
 for(int i=0;i<${MAXC};i++){vec4 A=uCrest[i*3],B=uCrest[i*3+1];if(uCrest[i*3+2].x<.5)continue;float ds=dot(d.xz,A.xy),s0=dot(o.xz,A.xy)-A.z,lo=-B.z*2.3,hi=B.y*max(A.w,B.x)+.12,a=0.,b=best;
  if(abs(ds)<1e-4){if(s0<lo||s0>hi)continue;}else{float x=(lo-s0)/ds,y=(hi-s0)/ds;a=max(a,min(x,y));b=min(b,max(x,y));}
  float cap=max(LEVEL,min(s0,0.)<-40.||s0>40.?LEVEL:T2)+max(A.w,B.x)*1.06;if(d.y>1e-5)b=min(b,(cap-o.y)/d.y);else if(o.y>cap){if(d.y>-1e-5)continue;a=max(a,(cap-o.y)/d.y);}
  if(a>=b)continue;float t=a;for(int k=0;k<30;k++){vec3 p=o+d*t;vec4 q=crest(i,p.xz,land(p.xz));float r=water(i,p,q);if(r<max(.008,t*uPix*1.4)){best=t;id=i;c=q;break;}t+=max(r*1.15,.03+t*.0025);if(t>b)break;}}
 return best;}
vec3 surf(int i,vec4 c,vec3 p,vec3 d,float t,out float lit){
 vec4 A=uCrest[i*3],B=uCrest[i*3+1],C=uCrest[i*3+2];float H=max(c.w,.02),y=p.y-c.z,v=clamp(y/H,0.,1.),e=.09+t*.004;vec3 n=vec3(1e-5);for(int j=0;j<4;j++){vec3 k=vec3(((j+3)>>1)&1,(j>>1)&1,j&1)*2.-1.,q=p+k*e;n+=k*water(i,q,crest(i,q.xz,land(q.xz)));}n=normalize(n);
 float run=uTime*.30,lod=clamp(log2(t*uPix*150.),0.,6.);vec3 a=textureLod(tNoise,vec2(c.y*.085,y*.10-run*.5),lod*.5).rgb,b=textureLod(tNoise,vec2(c.y*.34,y*.26-run),lod).rgb,m=textureLod(tNoise,vec2(c.y*1.1,y*.8-run*2.2),lod+.8).rgb;float str=textureLod(tNoise,vec2(c.y*.95,y*.085-run*.35),lod+1.).r*.55+textureLod(tNoise,vec2(c.y*2.3,y*.20-run*.8),lod+2.).g*.5;
 n=normalize(n+vec3(a.r-.5,(b.g-.5)*.5,a.g-.5)*.34+vec3(b.r-.5,0.,m.r-.5)*.22);
 // how much water there is between this point and the far side: thin water is lit from inside
 float back=-B.z*sqrt(-log(clamp(v,.03,.999))),deep=max(c.x-back,0.),thin=exp(-deep*.80)*smoothstep(.0,.25,H),into=max(dot(d,L),0.);
 float sh=dot(vec3(A.x,0,A.y),L)<0.?1.:PAST;lit=thin;
 vec3 day=AMB*2.6+KEY*.85,c1=vec3(.003,.036,.052)*day*1.5+vec3(.006,.110,.112)*day*smoothstep(.05,1.,v+(a.g-.5)*.5)*.8;float glow=thin*smoothstep(.20,.95,v+(a.r-.5)*.35);
 c1+=vec3(.020,.420,.370)*day*glow*1.25+SUN*vec3(.022,.225,.175)*glow*(.30+1.25*into*into*into)+SUN*vec3(.17,.21,.07)*glow*glow*pow(into,14.)*1.9;
 float f=.02+.98*pow(1.-max(dot(n,-d),0.),5.);vec3 r=reflect(d,n);r.y=abs(r.y)+.01;c1+=dome(normalize(r))*f*.85+SUN*pow(max(dot(reflect(d,n),L),0.),60.)*sh*.8;
 // foam: a torn lip, threads drawn up the face, a skirt where it meets the ground
 float fr=smoothstep(.74,.97,v+(b.g-.5)*.42+(m.g-.5)*.26)*step(-1.2,c.x),th=smoothstep(.022,.0,abs(b.r*.62+a.b*.38-.5))*smoothstep(.42,.62,a.g+.2*v)*(.10+.60*v)*smoothstep(-.4,.2,c.x)+smoothstep(.56,.74,str+(a.g-.5)*.5+.12*v)*(.25+.55*v)*smoothstep(-.4,.1,c.x),sk=smoothstep(.62,.05,y+(m.r-.5)*.5+(b.b-.5)*.5)*step(-.3,c.x);
 float tr=c.x<0.?smoothstep(.50,.66,textureLod(tNoise,vec2(c.y*.21,c.x*.16),lod).g*.62+textureLod(tNoise,vec2(c.y*.8,c.x*.55),lod).r*.44)*exp(c.x*.16):0.;
 float fo=clamp(max(max(fr,th*.8),max(sk*.9,tr*.9)),0.,1.);vec3 wh=WHITE*(.40+.60*max(max(dot(n,L),0.)*sh,.55*v+.25*thin))+SUN*.14*thin;c1=mix(c1,wh,fo*.92);
 // the skin of a hole: everything you have loosened glows, and an open door burns like the thing behind it
 for(int j=0;j<${MAXH};j++){vec4 h=uHole[i*${MAXH}+j];if(h.z<=0.)continue;float q=length(vec2(c.y-h.x,p.y-(c.z+h.y*H)))-h.z,o=step(9.,h.w);c1+=mix(vec3(.10,.75,.65),vec3(5.5,3.9,1.7),o)*exp(-abs(q)*mix(5.,4.2,o))*mix(.35+.8*h.w,1.,o);}
 return c1;}
/** Spray torn off the lip: taller than the water, and only wet. */
vec3 drift(vec3 c,vec3 o,vec3 d,float far){
 for(int i=0;i<${MAXC};i++){vec4 A=uCrest[i*3],B=uCrest[i*3+1];if(uCrest[i*3+2].x<.5)continue;float ds=dot(d.xz,A.xy);if(abs(ds)<.03)continue;float t=(A.z+.1-dot(o.xz,A.xy))/ds;if(t<.2||t>far||t>110.)continue;vec3 p=o+d*t;if(p.y>LEVEL+4.8+A.w||p.y<LEVEL)continue;vec4 q=crest(i,p.xz,land(p.xz));float u=p.y-q.z-q.w,v=u/(.9+.42*q.w);if(u<-.2*q.w||v>1.)continue;
  float n=textureLod(tNoise,vec2(q.y*.10-uTime*.02,p.y*.16-uTime*.22),0.).r*.6+textureLod(tNoise,vec2(q.y*.37,p.y*.5-uTime*.55),0.).g*.5,a=smoothstep(.36,.74,n+.34-.42*max(v,0.))*smoothstep(-.2*q.w,.02,u)*smoothstep(1.,.1,v)*smoothstep(.5,1.6,q.w)*(1.-.8*smoothstep(.05,.6,q.w-B.x*1.05)*smoothstep(9.,1.,land(p.xz).x));c=mix(c,WHITE*.92+SUN*.10*pow(max(dot(d,L),0.),8.),a*.72*smoothstep(.2,2.5,t));}
 return c;}
/** Light standing in every open door, whatever is behind it. Bright means go. */
vec3 doors(vec3 o,vec3 d,float far){
 vec3 s=vec3(0);for(int i=0;i<${MAXC};i++){if(uCrest[i*3+2].x<.5)continue;vec4 A=uCrest[i*3];for(int j=0;j<${MAXH};j++){vec4 h=uHole[i*${MAXH}+j];if(h.w<9.)continue;float ds=dot(d.xz,A.xy),t=(A.z+.15-dot(o.xz,A.xy))/ds;if(t<0.||t>far+1.5)continue;vec3 p=o+d*t;vec4 c=crest(i,p.xz,land(p.xz));float q=length(vec2(c.y-h.x,p.y-(c.z+h.y*c.w)))/h.z,k=h.w-10.;
  s+=(vec3(1.5,1.12,.62)*exp(-q*q*1.5)+vec3(6.5,4.7,2.2)*exp(-(q-.98)*(q-.98)*70.)*(.75+.25*sin(uTime*9.+c.y*3.)))*k;}}
 return s;}

// ---------------------------------------------------------------- the skulls: gold and jade
vec3 idol(int i,vec3 q,vec3 p,vec3 rd,bool full){
 int kd=kind(i);bool dig=kd==DREAD;float cell=uK0[kd].w,e=cell*(full?.75:1.3),z=dig?.52:1.12;vec2 k=vec2(1,-1);vec4 X=ext(i);float gone=plane(i).w<90.?1.:0.;
 vec3 v=body(i,q),n=normalize(k.xyy*body(i,q+k.xyy*e).x+k.yyx*body(i,q+k.yyx*e).x+k.yxy*body(i,q+k.yxy*e).x+k.xxx*body(i,q+k.xxx*e).x);mat3 M=axes(i);
 float in_=smoothstep(.012,.075,-v.z)*(dig?1.:gone);vec3 w=q*z,tx=textureLod(tNoise,w.xy*1.3+w.z*.4,0.).rgb+textureLod(tNoise,w.zy*1.3+.4,0.).rgb-1.;n=normalize(n+tx*.10);vec3 N=M*n;
 float ao=clamp(.10+body(i,q+n*.10).x*9.,0.,1.)*clamp(.22+body(i,q+n*.26).x*3.,0.,1.),val=v.y;
 // a mask of small set stones, jade over the brow and the cheeks, on beaten gold; the joints and the hollows are black
 vec4 E=uK2[kd];vec3 ev=vec3(abs(q.x),q.yz)-E.xyz;float el=length(ev*vec3(1.,1.,.6))/max(E.w,.01),band=sin(w.y*10.5+1.1*sin(abs(w.x)*4.6)-w.z*2.2)+.35*(tx.x);
 float j=smoothstep(-.06,.06,band-.05);j=mix(j,1.,smoothstep(1.95,1.85,el)*step(1.45,el));float line=smoothstep(.16,.0,abs(band-.05));vec4 set=textureLod(tCrack,(abs(N.x)>.62?w.zy:w.xy)*.52+.13,full?.6:3.);
 float b=smoothstep(.02,.70,val);vec3 gold=vec3(.62,.300,.045)*(.75+.5*set.g),jade=mix(vec3(.004,.095,.088),vec3(.020,.270,.205),set.g*set.g)*(1.-.88*set.r),alb=mix(gold*(.06+.94*b),jade*(.18+.90*b),j);alb*=1.-.85*line;
 float sh=full?SHADE*PAST:1.,nl=max(dot(N,L),0.),fc=max(dot(N,-rd),0.),fz=pow(1.-fc,5.);
 vec3 c=alb*(AMB*(1.1+N.y)*1.9+KEY*(max(dot(N,K),0.)*1.25+.05)*(.25+.75*ao)+SUN*nl*sh*.85);
 vec3 r=reflect(rd,N),rs=r.y>0.?dome(r):mix(HOR*.8,vec3(.02,.09,.10),smoothstep(.0,-.22,r.y));c+=rs*mix(gold*.95,vec3(.030,.060,.055)+fz*.4,j)*(.15+.85*ao)*(.10+.90*b)*(1.-.8*line);c*=.12+.88*ao;
 c+=SUN*pow(max(dot(r,L),0.),mix(22.,70.,j))*.42*sh*ao*mix(gold*1.7,vec3(1.),j)+KEY*pow(max(dot(N,normalize(K-rd)),0.),mix(24.,70.,j))*ao*mix(vec3(1.1,.75,.32),vec3(.9),j)*(1.-.8*line);
 // light comes round and through the jade; a dark line keeps the shape against a bright sky
 c+=SUN*jade*j*pow(max(dot(rd,L),0.),3.)*.55*ao;c*=mix(.06,1.,smoothstep(.06,.40,fc));
 if(in_>0.){float m=textureLod(tNoise,q.xy*.9+q.z*.4,0.).r;vec3 mo=mix(vec3(1.6,.62,.10),vec3(6.5,4.4,1.7),smoothstep(.35,.62,m))*(.35+.65*ao)*(dig?1.:mix(1.,X.z,gone)*.4);c=mix(c,mo,in_);}
 if(dig){float cr=textureLod(tNoise,w.xy*.55+w.z*.3,0.).g-.5;c+=vec3(5.,3.2,1.1)*(smoothstep(.024,.0,abs(cr))+.3*smoothstep(.08,.0,abs(cr)))*X.w*(1.-in_);}
 c+=vec3(2.2,1.7,.9)*hot(i)*.45;
 float ey=smoothstep(.80,.30,length(ev)/max(E.w,.01));c=mix(c,vec3(.016,.003,.003),smoothstep(1.50,1.05,el)*(1.-gone)*.92);c+=vec3(9.,.50,.07)*ey*(1.-gone);
 return c;}

` + HAND + `void main(){
 DAY=uNight;ZEN=hour(vec3(.115,.300,.560),vec3(.070,.215,.430),vec3(.040,.045,.170));HOR=hour(vec3(.600,.740,.830),vec3(.930,.660,.340),vec3(.800,.260,.150));GLOW=hour(vec3(1.,.90,.72),vec3(1.1,.66,.26),vec3(1.1,.34,.12));SUN=hour(vec3(3.5,3.05,2.35),vec3(5.0,2.95,1.10),vec3(4.4,1.25,.42));KEY=hour(vec3(.62,.74,.88),vec3(.56,.56,.60),vec3(.36,.29,.44));AMB=hour(vec3(.115,.150,.185),vec3(.115,.105,.098),vec3(.070,.046,.082));WHITE=AMB*2.2+KEY*.95+SUN*.045;
 ivec2 tc=ivec2(gl_FragCoord.xy/uRes*vec2(${TILE.x},${TILE.y}));int row=tc.y*${TILE.x}+tc.x;vec2 uv=(2.*gl_FragCoord.xy/uRes-1.)*vec2(uAspect,1.);vec3 c;oDep=vec4(0,0,0,1);
 if(uv.x>0.&&uv.y<.25&&handHit(uv,c)){oCol=vec4(c,.12);oDep=vec4(.05);return;}
 vec3 d=uCam*lensDir(uv),o=uEye;float soak=0.;
 // under a wave for a moment: walk out of it first
 for(int i=0;i<${MAXC};i++){if(uCrest[i*3+2].x<.5)continue;for(int k=0;k<10;k++){vec3 p=o+d*soak;float r=water(i,p,crest(i,p.xz,land(p.xz)));if(r>0.)break;soak+=max(-r,.12);}}
 o+=d*soak;float far=d.y<-1e-4?max((LEVEL-o.y)/d.y,0.):400.;bool wat=far<399.;far=min(far,400.);
 int id,wv,what,k;vec3 q,n;vec4 g,cw;float t=trace(o,d,min(far,160.),64,row,id,q);float lim=id>=0?t:far;
 float ts=stone(o,d,lim,40,g,what,k);if(what>0){id=-1;lim=ts;}
 float tw=swell(o,d,lim,wv,cw);
 // the back of a wave runs out thin over the stone, and you see the stone through it
 vec3 wp=o+d*tw,wc=vec3(0);float wa=0.,li=0.;if(wv>=0)wa=cw.x<-.3?smoothstep(.02,.42,wp.y-cw.z):1.;
 if(wa<.99&&what==1&&g.w>.01){float t0=lim;for(int i=0;i<4;i++){lim=t0+min(land((o+d*lim).xz).w/max(-d.y,.18),.9);}g=land((o+d*lim).xz);}
 vec3 p=o+d*lim;float mir=0.,air=1.;t=lim;bool hit=id>=0||what>0||wat,lit=hit||wa>0.;int m=-1;vec3 r=d,mp=p;
 if(lit){vec3 q=wa>.99?wp:p;q+=what==2?vec3(0):vec3(0,.03,0);PAST=past(q,L,.11);if(wa<.99)SHADE=sunVis(what==2?q+normalize(vec3(L.x,0.,L.z))*.04:q,id>=0?ROW_BODY+id:rowFloor(p.xz));}
 if(wv>=0)wc=haze(surf(wv,cw,wp,d,tw,li),d,tw);
 if(wa>.99||id>=0)c=wc;
 else if(what>0){float wet;c=rock(p,d,t,g,what,k,n,wet);air=.35;}
 else if(wat){c=ocean(p,d,t,n,mir);air=.45;if(mir>.012&&uQ>0){r=reflect(d,normalize(mix(vec3(0,1,0),n,.35)));r.y=max(r.y,.004);float u=trace(p+vec3(0,.02,0),r,40.,22,${TILE.x * TILE.y}+row,m,q);mp=p+r*u;}}
 else{c=sky(d);t=400.;}
 // a body, or its picture in the water: the same sum
 if(wa<.99&&(id>=0||m>=0)){bool own=id>=0;vec3 b=idol(own?id:m,q,mp,own?d:r,own);if(own){c=b;air=.3;}else c=mix(c,c*.35,min(mir*2.,1.))+min(b,vec3(2.5))*mir;}
 if(wa<.99&&hit)c=haze(c,d,t);
 if(wa>0.){c=mix(c,wc,wa);air=mix(air,.25+.5*li,wa);if(wa>.4)t=tw;}
 c=drift(c,o,d,t);c+=doors(o,d,t);if(soak>0.){float a=1.-exp(-soak*.42);c=mix(c,(vec3(.010,.230,.225)+.30*WHITE*textureLod(tNoise,uv*.6+uTime*.4,0.).r)*(AMB*2.+KEY),a*.92);air*=1.-a;}
 if(!(c.x<1e4))c=vec3(0);oCol=vec4(c,air);oDep=vec4(t+soak);}
`;
