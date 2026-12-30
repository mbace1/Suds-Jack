// What keeps a room from looking like a place. Four choices per room, from its seed; the rules never see any of them.
//   curl     past the arena the ground bends up and closes over you, like the inside of a shell
//   pattern  which way the lines run: 0 the land's own, 1 squares, 2 chevrons, 3 a spiral, 4 two poles, 5 broken arcs
//   sky      0 waves, 1 rings round the sun, 2 rays, 3 chevrons, 4 torn columns
//   tint     how far the sky's colour stands from the ground's
const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }; // kept here so a test can ask without three.js
export const OWN = { folds: 2, spiral: 3, steps: 1 }; // lands that only make sense with one pattern
export function lookOf(land, seed, plain) {
  const h = i => hash(seed % 9973 * 0.731 + i * 5.17 + land.index), k = land.kind; if (plain) return { curl: 0, pattern: 0, sky: 0, tint: 0, bands: 0 };
  const pattern = OWN[k] || (k === 'flat' || h(1) < 0.55 ? 1 + Math.floor(h(2) * 5) % 5 : 0); return { curl: k !== 'isles' && h(3) < (k === 'flat' ? 0.8 : 0.45) ? 1 / (44 + h(4) * 22) : 0, pattern, sky: Math.floor(h(5) * 5) % 5, tint: [0, 0.55, 0.95, -0.6][Math.floor(h(6) * 4) % 4], bands: pattern && h(7) < 0.7 ? 1 : 0 };
}
// Shared by every shader. `ab`: curl, pattern, sky, tint.
export const ABSTRACT = `uniform vec4 ab; uniform float bands;
vec3 curl_(vec3 w){ float d=length(w.xz),e=d-36.; if(ab.x<.001||e<=0.)return w; float a=min(e*ab.x,3.),r=1./ab.x; return vec3(w.x/d*(36.+(r-w.y)*sin(a)),r-(r-w.y)*cos(a),w.z/d*(36.+(r-w.y)*sin(a))); }
vec3 curln(vec3 n,vec2 p){ float d=length(p),e=d-36.; if(ab.x<.001||e<=0.)return n; float a=min(e*ab.x,3.),c=cos(a),s=sin(a); vec2 o=p/d; float r=dot(n.xz,o); vec2 k=n.xz-o*r; return vec3(k.x+o.x*(r*c-n.y*s),r*s+n.y*c,k.y+o.y*(r*c-n.y*s)); }
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float pattern(float u,float v,float h){ float l=length(vec2(u,v)); if(ab.y<1.5)return max(abs(u),abs(v))*1.15+h*1.3; if(ab.y<2.5)return (v+abs(mod(u,14.)-7.)*.9)*.95+h*1.2; if(ab.y<3.5)return l*.8+atan(v,u)*10.1859164+h*1.2;
  if(ab.y<4.5)return (length(vec2(u-15.,v))-length(vec2(u+15.,v)))*1.3+h*1.3; vec2 q=vec2(u,v)/12.,f=fract(q); if(h21(floor(q))>.5)f.x=1.-f.x; return min(length(f),length(1.-f))*13.+h*1.2; }
`;
