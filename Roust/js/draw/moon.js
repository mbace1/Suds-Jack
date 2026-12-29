// Moonbeams, all made of upright lines. The land inside one is lit by the same number the rules use.
import * as THREE from 'three';
import { WHITE, hueTones } from './pen.js?v=15';
const C = Math.cos, S = Math.sin; export const BEAMS = 4;
export class Moons {
  constructor(root, U, common) {
    this.v = U.ml.value; const g = new THREE.CylinderGeometry(1, 1, 1, 48, 24, true); g.translate(0, 0.5, 0);
    this.m = Array.from({ length: BEAMS }, (_, i) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, q: { value: new THREE.Vector4() }, lift: { value: 0 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: common + 'uniform vec4 q,moon; uniform float lift; varying vec3 w; varying vec2 k; void main(){ k=uv; float h=position.y*position.y*70.; vec3 d=normalize(vec3(moon.x*.6,1.,moon.z*.6)); w=vec3(q.x,lift-.6,q.y)+vec3(position.x,0.,position.z)*q.z*(1.+position.y*.5)+d*h; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: common + 'uniform vec4 q; varying vec3 w; varying vec2 k; void main(){ float D=length(eye-w),full=smoothstep(.22,.85,amp),f=k.x*44.,id=floor(f+.5),h=fract(sin(id*91.7)*4375.5); vec2 g=vec2(dFdx(f),dFdy(f)); if(length(g)>3.)g=vec2(.2,0.); float tone=(.16+.5*pow(.5+.5*sin(t*(.7+h)+h*40.),3.)+.35*pow(.5+.5*sin(w.y*.5-t*3.+h*30.),10.))*q.w*pow(1.-k.y,.8)*smoothstep(0.,.02,k.y); float a=eng(f,g,tone,px)*.75; vec3 b=hero+vec3(0.,1.,0.)-eye; float u=dot(w-eye,b)/dot(b,b); if(u<1.2&&length(w-eye-b*u)<1.5)a*=.3; a*=smoothstep(.5,2.5,D); if(a<.01)discard; gl_FragColor=vec4(mix(vec3(.96),mix(colour(k.y*.2+.1),vec3(1.,.98,.92),.72),full)*.95,a); }' })); m.frustumCulled = false; m.renderOrder = 6; root.add(m); return m; });
  }
  tick(sim, lift) { const L = !sim.ride && sim.room.moons || []; this.m.forEach((m, i) => { const q = L[i]; m.visible = !!q && q.light > 0.01; if (q) { this.v[i].set(q.x, q.z, q.r, q.light); m.material.uniforms.q.value.set(q.x, q.z, q.r, q.light); m.material.uniforms.lift.value = lift(q.x, q.z); } else this.v[i].set(0, 0, 0, 0); }); }
}
// What the pen adds: how full you are, the light you carry, and the path a dash of light leaves standing.
export function drawMoon(pen, sim, t, old) {
  if (sim.ride) return; const p = sim.p, g = p.glow || 0, tone = sim.mutation ? hueTones(52)[1] : WHITE;
  if (g > 0.02) { const y = sim.floorAt(p.x, p.z, p.y) + 0.06, n = 40, r = 0.95, m = Math.ceil(n * g), at = i => [p.x + C(i / n * 6.283 - 1.571) * r, y, p.z + S(i / n * 6.283 - 1.571) * r]; for (let i = 0; i < m; i++) pen.stroke(at(i), at(i + 1), g >= 1 ? 0.075 : 0.05, tone); }
  if (g >= 1) for (let i = 0; i < 12; i++) { const a = i * 0.5236 + t * 0.7, u = (t * 0.9 + i * 0.37) % 1, y = p.y + u * 2.2, r = 0.72 + 0.1 * S(i * 2.1), k = 0.045 * S(u * 3.14); pen.stroke([p.x + C(a) * r, y, p.z + S(a) * r], [p.x + C(a) * r, y + 0.75, p.z + S(a) * r], k, tone); }
  for (const [i, w] of sim.wakes.entries()) if (w.moon) { const k = w.t / 0.75, s = (i % 3 - 1) * 0.28; for (const o of [-1, 0, 1]) { const x = w.x - w.dz * (o * 0.55 + s * 0.4), z = w.z + w.dx * (o * 0.55 + s * 0.4); pen.stroke([x, w.y, z], [x, w.y + (3.4 - Math.abs(o)) * k * k, z], 0.06 * k, tone); } }
  if (old) for (const q of sim.room.moons || []) if (q.light > 0.02) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, x = q.x + C(a) * q.r, z = q.z + S(a) * q.r, k = q.light * (0.5 + 0.5 * S(t * 2 + i * 2.4)); pen.stroke([x, 0, z], [x, 14, z], 0.03, tone.map(v => v * (0.15 + 0.5 * k))); }
}
