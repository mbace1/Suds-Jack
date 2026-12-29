// THE SKY, and under it the same sky again: the ice near you is clear, so what you
// see in it is the lower half of this dome, turned over.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, S, skyAt, mirrorAt, aurora, noise } from './light.js?v=1';
import { stars } from '../../place/stars.js?v=1';
const { positionWorld, cameraPosition, screenCoordinate, vec2, vec3, float, mix, smoothstep, max, abs, dot, normalize, exp, fract, Fn, If } = THREE.TSL;
const G = new THREE.Vector3(0.66, 0.34, 0.67).normalize();
function dome() {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }), v = F.LOOK.u, t = F.uTime, q = F.TIER.density < 1;
  m.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)).toVar(), col = vec3(0).toVar();
    If(d.y.lessThan(0), () => { col.assign(mirrorAt(vec3(d.x, d.y.negate(), d.z), float(0), q ? 3 : 5)); }).Else(() => {
      const e = d.y, s = max(dot(d, S), 0).toVar(); col.assign(skyAt(d));
      const off = dot(d, vec3(G.x, G.y, G.z)).toVar(), g1 = noise(d.xy.mul(0.55).add(d.z.mul(0.3))), g2 = noise(d.zy.mul(1.6).add(d.x.mul(0.7)));
      col.addAssign(vec3(0.030, 0.036, 0.056).mul(exp(off.mul(off).mul(-16))).mul(g2.g.mul(0.9).add(0.2)).mul(smoothstep(0.42, 0.68, g1.g.mul(0.6).add(g2.r.mul(0.4))).mul(-0.75).add(1)).mul(smoothstep(0.03, 0.35, e)).mul(v));
      // long flat cloud over the fells, pink on its underside
      const p = d.xz.div(e.add(0.11)).toVar(), dr = t.mul(0.0009), n = noise(vec2(p.x.mul(0.050).add(p.y.mul(0.018)).sub(dr), p.y.mul(0.21))).r.mul(0.62).add(noise(vec2(p.x.mul(0.16).sub(dr.mul(1.7)), p.y.mul(0.62))).g.mul(0.38)), thin = smoothstep(0.52, 0.80, n).mul(smoothstep(0.02, 0.10, e)).mul(smoothstep(0.75, 0.25, e)).toVar();
      col.assign(mix(col, C.mid.mul(0.62).add(C.warm.mul(0.66).mul(dot(d, S).mul(0.5).add(0.5))).add(C.glow.mul(s.pow(6)).mul(0.5)), thin.mul(mix(float(0.66), float(0.10), v))));
      const low = normalize(vec3(F.SUN.x, float(F.SUN.y).sub(v.mul(0.24)), F.SUN.z)), k = dot(d, low);
      col.addAssign(vec3(64, 40, 20).mul(smoothstep(0.999955, 0.999985, k)).mul(v.oneMinus()).add(C.glow.mul(max(k, 0).pow(900)).mul(1.4)));
      // ice in the air stands a pillar of light on the sun
      const side = d.x.mul(F.SUN.z).sub(d.z.mul(F.SUN.x)); col.addAssign(C.glow.mul(exp(side.mul(side).mul(-2600))).mul(exp(e.mul(-6.5))).mul(smoothstep(0, 0.2, s)).mul(0.20));
      col.addAssign(aurora(d, q ? 7 : 13));
    });
    const grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5); return col.mul(grain.mul(0.03).add(1));
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), m); mesh.name = 'sky'; mesh.frustumCulled = false; mesh.renderOrder = -10; return mesh;
}
export async function create({ scene, camera }) {
  const d = dome(), s = stars({ n: Math.round(1500 + 2300 * F.TIER.density), pole: G, dark: F.LOOK.u, time: F.uTime }), eye = new THREE.Vector3(); scene.add(d, s);
  return { dome: d, stars: s, update() { camera.getWorldPosition(eye); d.position.copy(eye); s.visible = F.LOOK.v > 0.5; } };
}
