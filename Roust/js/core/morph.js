// What the pills have made of Ronnie's body. Every number here bends the body itself; nothing is stuck on.
// Slight at first: each change starts small and swells with every pill after it. Three of one family and that family takes over.
//   ear curve taper earW spread   the ears: longer, curling out, pointed, thicker or thinner, further apart
//   belly chest waist hunch neck  the trunk
//   slab hem                      a machine comes apart in slices; a ghost loses its legs to a trailing edge
//   legs hock tail arms eyes      longer legs, knees that bend back, a real tail, more arms, more eyes
//   fistR fistL footR footL       what the six body skills do to the limb they live in
//   grow                          all of it, bigger. The rules keep the old size, so growing never makes you easier to hit
const LIMIT = { ear: 1.1, curve: 0.6, taper: 0.85, wide: 1, thin: 0.6, spread: 0.45, belly: 0.75, chest: 0.6, waist: 0.4, hunch: 0.6, neck: 0.45, slab: 1.3, hem: 1, legs: 0.36, hock: 1, tail: 1.5 };
const DO = {
  horns: { ear: 0.22, curve: 0.36, taper: 0.6 }, tail: { tail: 1, legs: 0.14, hock: 0.9 }, spines: { hunch: 0.5, chest: 0.2 },
  wings: { chest: 0.35, waist: 0.12, spread: 0.12 }, halo: { neck: 0.26, waist: 0.16 }, crest: { ear: 0.6, wide: 0.12 },
  arms: { arms: 1, waist: 0.16 }, feelers: { ear: 0.7, thin: 0.5, curve: 0.2 }, bulbs: { belly: 0.6 },
  shards: { slab: 0.9 }, fins: { wide: 0.6, spread: 0.15 }, plates: { chest: 0.45, slab: 0.3, legs: 0.08 },
  wisps: { hem: 0.6, neck: 0.08 }, eyes: { eyes: 1, chest: 0.12 }, shroud: { hem: 0.7 },
};
export const STUCK_ON = ['spines', 'wings', 'halo', 'fins']; // what still grows out of the body; the rest is the body
export const PLAIN = Object.freeze({ ear: 0, curve: 0, taper: 0, wide: 0, thin: 0, spread: 0, belly: 0, chest: 0, waist: 0, hunch: 0, neck: 0, slab: 0, hem: 0, legs: 0, hock: 0, tail: 0, arms: 0, eyes: 0, fistR: 0, fistL: 0, footR: 0, footL: 0, grow: 1 });
export const KEYS = Object.keys(PLAIN);
export function morphOf(p, count, form = null, family = null) {
  const m = { ...PLAIN }, L = k => p.parts?.[k] || 0;
  for (const g of p.growths || []) { const age = Math.max(0, count - (g.born ?? 0)), w = (0.6 + 0.4 * g.size) * Math.min(1.3, 0.55 + age * 0.15) * (form && family?.includes(g.type) ? 1.5 : 1); for (const k in DO[g.type]) m[k] += DO[g.type][k] * (k === 'arms' || k === 'eyes' ? 1 : w); }
  m.ear += L('head') * 0.14; m.spread += L('head') * 0.08; m.chest += L('body') * 0.16; m.belly += L('body') * 0.06;
  for (const k in LIMIT) m[k] = LIMIT[k] * (1 - Math.exp(-m[k] / LIMIT[k] * 1.15));
  m.arms = Math.min(2, m.arms); m.eyes = Math.min(3, m.eyes); m.fistR = L('rightHand'); m.fistL = L('leftHand'); m.footR = L('rightFoot'); m.footL = L('leftFoot');
  m.grow = 1 + 0.5 * (1 - Math.exp(-count / 9)); return m;
}
const bell = (t, c, w) => Math.exp(-(((t - c) / w) ** 2)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
// Where a point of the plain body goes. The shader has the same few lines (WARP below): change both.
export function warp(m, x, y, z, ears = true) {
  const t = cl((y - 0.5) / 1.3, 0, 1), u = ears ? cl((y - 1.78) / 0.58, 0, 1.1) : 0, a = m.belly * bell(t, 0.24, 0.28), b = m.chest * bell(t, 0.76, 0.26), c = m.waist * bell(t, 0.46, 0.17), h = m.hem * (1 - t) ** 2, W = 1 + a + b - c + h * 0.8;
  if (u > 0) { const s = x < 0 ? -1 : 1, k = 0.36 * s; x = k * (1 + m.spread * Math.min(1, u * 3)) + (x - k) * (1 + (m.wide - m.thin) * Math.min(1, u * 2)) * (1 - m.taper * u) + s * m.curve * u * u; z = z * (1 - m.taper * 0.6 * u) + m.curve * 0.5 * u * u; y += m.ear * u; }
  x *= W; z *= 1 + a * 2.2 + b * 0.9 - c * 0.5 + h * 1.6; z += m.hunch * (0.5 * bell(t, 0.62, 0.26) * (z > 0 ? 1 : 0.2) - 0.55 * t * t); y += m.neck * cl((t - 0.5) * 3, 0, 1) - m.hunch * 0.12 * t;
  const q = Math.floor(t * 4.99); x += m.slab * 0.13 * Math.sin(q * 2.4 + 0.6); z += m.slab * 0.10 * Math.cos(q * 3.1); return [x, y, z];
}
export const WARP = `uniform vec4 m1,m2,m3,m4; float bell_(float t,float c,float w){ t=(t-c)/w; return exp(-t*t); }
vec3 warp_(vec3 p){ if(m4.w<.5)return p; float t=clamp((p.y-.5)/1.3,0.,1.),u=clamp((p.y-1.78)/.58,0.,1.1),a=m2.y*bell_(t,.24,.28),b=m2.z*bell_(t,.76,.26),c=m2.w*bell_(t,.46,.17),e=1.-t,h=m3.w*e*e,W=1.+a+b-c+h*.8;
  if(u>0.){ float s=p.x<0.?-1.:1.,k=.36*s; p.x=k*(1.+m2.x*min(1.,u*3.))+(p.x-k)*(1.+m1.w*min(1.,u*2.))*(1.-m1.z*u)+s*m1.y*u*u; p.z=p.z*(1.-m1.z*.6*u)+m1.y*.5*u*u; p.y+=m1.x*u; }
  p.x*=W; p.z*=1.+a*2.2+b*.9-c*.5+h*1.6; p.z+=m3.x*(.5*bell_(t,.62,.26)*(p.z>0.?1.:.2)-.55*t*t); p.y+=m3.y*clamp((t-.5)*3.,0.,1.)-m3.x*.12*t;
  float q=floor(t*4.99); p.x+=m3.z*.13*sin(q*2.4+.6); p.z+=m3.z*.10*cos(q*3.1); p.y-=m3.w*e*e*e*(.22+.2*sin(atan(p.z,p.x)*5.+m4.x*3.)); return p; }`;
export const pack = (m, u, t) => { u.m1.value.set(m.ear, m.curve, m.taper, m.wide - m.thin); u.m2.value.set(m.spread, m.belly, m.chest, m.waist); u.m3.value.set(m.hunch, m.neck, m.slab, m.hem); u.m4.value.set(t, 0, 0, 1); };
// The body you see chases the one the pills ask for, and overshoots: a mutation is something that happens to you.
export class Spring { constructor() { this.m = { ...PLAIN }; this.v = Object.fromEntries(KEYS.map(k => [k, 0])); this.at = 0; }
  to(goal, dt, now = false) { if (now) { Object.assign(this.m, goal); for (const k of KEYS) this.v[k] = 0; return this.m; } const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) for (const k of KEYS) { this.v[k] += ((goal[k] - this.m[k]) * 130 - this.v[k] * 11) * h; this.m[k] += this.v[k] * h; } return this.m; } }
