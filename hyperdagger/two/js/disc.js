// two/disc.js — season 1's floor: one round stone that is really seven. A hub that never moves, and
// six plates round it that can rise, or go under the lava. Level, it is the flat disc it always was.
// The picture asks the same seven numbers (DISC_GLSL), so what you see is what you stand on.
import * as M from './exact.js';
import { clamp } from './vec.js';

export const PLATE = { hub: 5, n: 6, lava: -0.5, sunk: -1.7, up: 0.95, warn: 1.3, stair: 1.15, launch: 11.5 };
const TURN = 6.283185307179586;

export class Disc {
  constructor() { this.h = new Float64Array(7); this.goal = new Float64Array(7); this.warn = new Float64Array(7); this.next = new Float64Array(7); this.hold = new Float64Array(7); this.reset(); }
  reset() { for (const a of [this.h, this.goal, this.warn, this.next, this.hold]) a.fill(0); this.moved = false; }
  /** Which plate a point is on: 0 is the hub, 1 to 6 go round it. */
  plate(x, z) { if (x * x + z * z < PLATE.hub * PLATE.hub) return 0; const a = M.atan2(z, x); return 1 + Math.floor((a < 0 ? a + TURN : a) / TURN * PLATE.n) % PLATE.n; }
  /** The stone itself, which can be under the lava, and what a thing would lie on. */
  floor(x, z) { return this.moved ? this.h[this.plate(x, z)] : 0; }
  top(x, z) { return this.moved ? Math.max(PLATE.lava, this.h[this.plate(x, z)]) : 0; }
  burning(x, z) { return this.moved && this.h[this.plate(x, z)] < PLATE.lava - 0.05; }
  /** Send a plate somewhere, and bring it back after a while. It always says so first. */
  send(s, k, to, warn = PLATE.warn, hold = 7) { if (!k || (this.warn[k] > 0 && this.next[k] < 0)) return false; this.warn[k] = Math.max(warn, 0.01); this.next[k] = to; this.hold[k] = hold; this.moved = true; s.emit('seam', { k, p: this.mid(k), down: to < 0, up: to > 0, warn }); return true; }
  level(s, warn = 0.8) { for (let k = 1; k < 7; k++) if (this.goal[k] || this.next[k]) this.send(s, k, 0, warn, 0); }
  mid(k, r = 9) { const a = (k - 0.5) / PLATE.n * TURN; return { x: M.cos(a) * r, y: 0, z: M.sin(a) * r }; }
  get down() { let n = 0; for (let k = 1; k < 7; k++) if (this.goal[k] < 0 || (this.warn[k] > 0 && this.next[k] < 0)) n++; return n; }

  step(s, dt) {
    if (!this.moved) return; let still = true; const f = s.p.feet, on = this.plate(f.x, f.z);
    for (let k = 1; k < 7; k++) {
      if (this.warn[k] > 0) { still = false; this.warn[k] -= dt; if (this.warn[k] <= 0) { this.warn[k] = 0; const to = this.next[k], was = this.goal[k]; this.goal[k] = to; if (to !== was) s.emit(to < was ? 'sink' : 'kick', { k, p: this.mid(k), to }); } }
      else if (this.goal[k]) { still = false; this.hold[k] -= dt; if (this.hold[k] <= 0) this.send(s, k, 0, 0.9, 0); }
      const d = this.goal[k] - this.h[k]; if (d) {
        still = false; const was = this.h[k], v = d > 0 ? 13 : 4.2; this.h[k] = Math.abs(d) <= v * dt ? this.goal[k] : was + clamp(d, -v * dt, v * dt);
        // a plate that comes up under your feet throws you
        if (d > 0.3 && k === on && !s.p.thread && f.y <= this.h[k] + 0.05 && this.goal[k] > 0) { f.y = this.goal[k] + 0.02; s.p.vy = PLATE.launch; s.p.jumps = s.p.jumps < 1 ? 1 : s.p.jumps; s.p.coyote = 0; this.h[k] = this.goal[k]; s.emit('thrown', { p: { ...f } }); }
      }
    }
    if (still) this.moved = false;
  }
}

/** The floor as the shader reads it: uPlate[k] is how high, and how loudly it is about to move. */
export const DISC_GLSL = `
uniform vec4 uPlate[7];uniform vec4 uMark[3];uniform float uShift;
int plateOf(vec2 p){if(dot(p,p)<${(PLATE.hub * PLATE.hub).toFixed(1)})return 0;float a=atan(p.y,p.x);if(a<0.)a+=6.2831853;return 1+int(floor(a/6.2831853*6.))%6;}
float topOf(int k){return max(uPlate[k].x,${PLATE.lava.toFixed(2)});}
/** Nearest stone along a ray: seven lids, and the walls between them. n points at you. */
bool plates(vec3 o,vec3 d,out float T,out vec3 n,out int k){
 T=1e9;n=vec3(0,1,0);k=0;
 if(d.y<0.)for(int i=0;i<7;i++){float t=(topOf(i)-o.y)/d.y;if(t>0.&&t<T){vec2 p=o.xz+d.xz*t;if(dot(p,p)<DISC*DISC&&plateOf(p)==i){T=t;k=i;}}}
 float a=dot(d.xz,d.xz),b=dot(o.xz,d.xz),c=dot(o.xz,o.xz)-${(PLATE.hub * PLATE.hub).toFixed(1)},h=b*b-a*c;
 if(h>0.){h=sqrt(h);for(int j=0;j<2;j++){float t=(-b+(j==0?-h:h))/a;if(t<=.001||t>=T)continue;vec3 p=o+d*t;vec2 q=normalize(p.xz);int i=plateOf(q*${(PLATE.hub + .1).toFixed(1)});float x=topOf(0),y=topOf(i);if(p.y>min(x,y)&&p.y<max(x,y)){T=t;k=x>y?0:i;n=vec3(q*(x>y?1.:-1.),0).xzy;}}}
 for(int j=0;j<3;j++){float g=float(j)*1.0471976;vec2 m=vec2(-sin(g),cos(g));float e=dot(d.xz,m);if(abs(e)<1e-5)continue;float t=-dot(o.xz,m)/e;if(t<=.001||t>=T)continue;vec3 p=o+d*t;float r=length(p.xz);if(r<${PLATE.hub.toFixed(1)}||r>DISC)continue;
  int i=plateOf(p.xz+m*.02),l=plateOf(p.xz-m*.02);float x=topOf(i),y=topOf(l);if(p.y>min(x,y)&&p.y<max(x,y)){T=t;k=x>y?i:l;vec2 w=m*(x>y?-1.:1.);n=vec3(w.x,0,w.y);}}
 return T<1e8;}
`;
