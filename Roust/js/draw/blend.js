// How the styles live in one picture. Three weights share the ground and change from place to place:
//   lines  the engraving, always there
//   grass  the same lines, stood up: every blade is planted ON a line of the land
//   first  the 1.0 look: soft light, every pill's own colour side by side, glowing height lines. It has whole stretches to itself,
//          and each room holds a different share (`share`)
//   glow   the older look: lines bend into height rings and give off light
// A change is a wave that runs out from Ronnie and redraws the land behind it.
import * as THREE from 'three';
import { INK } from './pen.js?v=17';
// flat dunes hills crater summit canyon terraces sea meadow clouds giant columns swell spires ribs isles folds spiral steps : [grass, glow]
export const MIX = [[0, .1], [0, .08], [.72, .1], [0, .7], [.35, .2], [0, .25], [.45, .15], [0, .6], [1.05, .12], [0, .5], [.5, .2], [0, .75], [.15, .6], [.2, .5], [.1, .3], [.6, .2], [0, .1], [.1, .3], [0, .12]];
export const share = (seed, kind) => [.42, .62, .5, .78, .34][Math.abs(Math.floor(seed)) % 5] * (kind === 'meadow' || kind === 'clouds' ? .45 : 1);
export class Blend {
  constructor() { this.u = { sty: { value: new THREE.Vector4() }, fro: { value: new THREE.Vector4(0, 0, 999, 0) }, fight: { value: 0 }, one: { value: .5 } }; this.cur = [0, 0]; this.key = ''; }
  set(g, w, x, z, now) { // where the land should go, and where the wave starts
    const s = this.u.sty.value, f = this.u.fro.value; if (now) { s.set(g, w, g, w); f.z = 999; this.cur = [g, w]; return; } if (Math.abs(g - this.cur[0]) + Math.abs(w - this.cur[1]) < .04) return; this.cur = [g, w]; if (f.z > 45) { s.x = s.z; s.y = s.w; f.set(x, z, 0, 1); } s.z = g; s.w = w;
  }
  tick(dt, sim, x, z) {
    const L = sim.ride ? null : sim.land, m = MIX[L ? L.index : 8] || MIX[0], here = sim.here, calmRoom = !!here && (here.cleared || here.type === 'start' || here.type === 'wonder') && !sim.enemies.length, room = sim.taken.filter(q => q.scopes?.includes('room')).length; let [g, w] = m;
    w = Math.min(1, w + room * .14); if (calmRoom && here.type !== 'wonder' && !['clouds', 'sea'].includes(L?.kind)) { g = Math.min(1.1, g + (here.type === 'start' ? .35 : .95)); w = Math.min(1, w + .4); } // winning a room changes it: grass takes over
    { const go = L ? share(L.seed + L.index, L.kind) : .4; this.u.one.value += (go - this.u.one.value) * Math.min(1, dt * .9); }
    const key = `${sim.roomKey}/${L?.index}/${sim.here?.x},${sim.here?.z}/${!!sim.ride}`; this.set(g, w, x, z, key !== this.key); this.key = key; const f = this.u.fro.value; f.z = Math.min(999, f.z + dt * (14 + f.z * 1.1)); this.u.fight.value += ((sim.enemies.length ? 1 : 0) - this.u.fight.value) * Math.min(1, dt * 1.6); return f.z < 60;
  }
}
export const STYLE = `uniform vec4 sty,fro; uniform float fight;
  float front(vec2 p){ return length(p-fro.xy)-fro.z; }
  vec2 style(vec2 p){ vec2 s=mix(sty.xy,sty.zw,smoothstep(0.,-9.,front(p))); float n=.5+.27*sin(p.x*.071+t*.05+sin(p.y*.052)*1.7)+.23*sin(p.y*.083+1.-t*.04+sin(p.x*.061)*1.3),m=.5+.5*sin(p.x*.047-p.y*.058+sin(p.y*.09+t*.06)); return vec2(s.x*smoothstep(-.05,.5,n+s.x*.55-.28),clamp(s.y*(.35+1.1*m),0.,1.)); }`;
export const FIELD = `
  float own(vec2 p,float h){ float ca=cos(turn),sa=sin(turn),u=p.x*ca+p.y*sa,v=p.y*ca-p.x*sa,l=length(p); if(ab.y>.5)return pattern(u,v,h); float wob=2.6*sin(u*.09+v*.05+1.)+1.4*sin(v*.17-u*.06);
    if(kind<.5)return l*1.1+1.6*sin(atan(p.y,p.x)*3.+l*.10-t*.3); if(kind<2.5||(kind>7.5&&kind<8.5))return v*.9+h*1.25+wob; if(kind<3.5)return l*.9+h*.7+wob; if(kind<4.5||(kind>12.5&&kind<13.5))return atan(p.y,p.x)*40.7436654+l*.35+wob*.5; if(kind<5.5)return u*.95+h*.22+wob*.8; if(kind<6.5)return h*2.6+v*.25; if(kind<7.5)return v*.9+h*1.2+1.3*sin(u*.3-t*.7)+.7*sin(u*.7+v*.3+t*.9); if(kind<10.5)return h*1.1+v*.8+wob*.6; if(kind<11.5)return h*1.5+(u+v)*.5; if(kind<12.5)return l*.8-h*.5+wob; return u*.9+h*.9; }
  // The part that counts turns round the middle. It must never be scaled, or the lines stop meeting where the turn closes.
  float winds(vec2 p){ float ca=cos(turn),sa=sin(turn); if(ab.y>.5)return ab.y>2.5&&ab.y<3.5?atan(p.y*ca-p.x*sa,p.x*ca+p.y*sa)*10.1859164:0.; return (kind>3.5&&kind<4.5)||(kind>12.5&&kind<13.5)?atan(p.y,p.x)*40.7436654:0.; }
  float field(vec2 p,float h,float glow){ float a=winds(p); return a+mix(own(p,h)-a,h*3.1+(p.x-p.y)*.06,glow*.8); }`;
const WIND = 'float wind(vec2 p){ return sin(dot(p,vec2(.16,.11))-t*1.7)*.6+sin(dot(p,vec2(-.07,.31))-t*2.6)*.28+sin(p.x*.9+p.y*.7-t*4.2)*.12; }';
export function grass(U, few, common, height, zones) {
  const N = few ? 22000 : 74000, g = new THREE.InstancedBufferGeometry(), off = new Float32Array(N * 4); for (let i = 0; i < N; i++) { off[i * 4] = Math.random(); off[i * 4 + 1] = Math.random(); off[i * 4 + 2] = Math.random(); off[i * 4 + 3] = i % 5 < 2 ? 30 : i % 5 < 4 ? 62 : 120; }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.85, .35, 0, .85, .35, 0, -.55, .72, 0, .55, .72, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]); g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
  const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: common + height + STYLE + FIELD + WIND + zones + `attribute vec4 off; uniform vec2 res; varying vec3 vc;
    void main(){ gl_Position=vec4(2.,2.,2.,1.); float T=off.w,k=position.y; vec2 q=mod(off.xy*T-hero.xz,T)-.5*T,p=hero.xz+q; vec2 st=style(p); float c=st.x; if(c<.03||fract(off.z*7.31)>c*1.25+.05)return; float e=length(q)/(T*.5); if(e>1.)return;
      float h0=soft(p),hx=soft(p+vec2(.35,0.)),hz=soft(p+vec2(0.,.35)),f=field(p,h0,st.y); vec2 gr=vec2(field(p+vec2(.35,0.),hx,st.y)-f,field(p+vec2(0.,.35),hz,st.y)-f)/.35; float G=dot(gr,gr),sl=length(vec2(hx-h0,hz-h0))/.35; if(sl>1.7||h0<-20.)return; // cliffs stay bare, and so does the world far below
      float step_=T<40.?2.:1.; vec2 mv=G>1e-3?gr*(floor(f*step_+.5)/step_-f)/G:vec2(0.); float ml=length(mv); if(ml>1.2)mv*=1.2/ml; p+=mv; float l=length(p),D=length(eye-curl_(vec3(p.x,h0,p.y)));
      float H=(.34+.62*off.z)*min(1.,c)*smoothstep(1.,.75,e)*smoothstep(1.7,.9,sl); H*=mix(1.,mix(.42,1.,smoothstep(R-3.,R+5.,l)),fight); H*=.45+.55*smoothstep(1.2,3.4,length(p-hero.xz)); // shorter where you fight, so nothing hides in it
      vec2 push=vec2(0.); for(int i=0;i<8;i++){ vec2 d=p-trail[i].xy; float w=exp(-dot(d,d)*.9); push+=normalize(d+1e-3)*.4*w; H*=1.-.35*w; } for(int i=0;i<6;i++)if(rip[i].z<1.2){ vec2 d=p-rip[i].xy; float s=length(d)-ringAt(i); push+=normalize(d+1e-3)*exp(-s*s*.3)*(1.2-rip[i].z)*1.6; } H*=1.-.92*danger_(p); { vec4 q=fluid(p); push+=q.xy*.13+q.zw*.35; } float fr=front(p); push+=normalize(p-fro.xy+1e-3)*exp(-fr*fr*.05)*1.3; H*=1.+.7*exp(-pow(fr+4.,2.)*.06); if(H<.03)return;
      float w=wind(p),gust=smoothstep(.1,.95,wind(p+vec2(6.))); vec2 lean=vec2(.8,.55)*(w*.5+.34)*H+push*H; float ll=length(lean); lean*=min(1.,H*1.2/max(ll,1e-4)); float z=dot(curl_(vec3(p.x,h0,p.y))-eye,-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])); if(z<.3)return;
      float bw=max((.012+.016*off.z)*(T>40.?1.5:1.),.75*z/(projectionMatrix[1][1]*res.y*.5)); vec3 P=vec3(p.x,mix(ground(p),h0,smoothstep(26.,34.,l)),p.y)+vec3(viewMatrix[0][0],0.,viewMatrix[2][0])*position.x*bw; P.xz+=lean*k*k; P.y+=H*k*(1.-.38*min(1.,ll/max(H,.01))*k);
      float full=max(day,smoothstep(.22,.85,amp)),fl=step(length(p-hero.xz),pow(amp,1.25)*150.)*step(.004,amp); vec3 ik=colour(-h0*.018+.05*sin(p.y*.05+p.x*.03)+gust*.10*amp+off.z*.05); ik=mix(ik,pickp(p.x*.011+p.y*.007+off.z*.16+gust*.12),day); vec3 tip=mix(vec3(.95),mix(ik*1.15,vec3(1.,.97,.9),.25+.5*gust),fl),root=ik*ik*.10*full*fl; float lit=k*(.24+.45*off.z+1.05*gust)+st.y*k*k*.4; vc=mix(root,tip,min(1.,lit)); vc+=colour(fr*.05)*exp(-fr*fr*.06)*k*.8*step(fro.z,200.); vec3 haze=haze_(full); vc=mix(haze,vc,exp(-D*mix(.010,.013,full)));
      gl_Position=projectionMatrix*viewMatrix*vec4(curl_(P),1.); }`, fragmentShader: 'varying vec3 vc; void main(){ gl_FragColor=vec4(vc,1.); }' })); q.frustumCulled = false; q.renderOrder = 3; q.full = N; return q;
}
