// THE POOL. Clear to the bottom, so most of what you see is the bed itself
// (light.js drowns it); what is drawn here is the skin: the cave mirrored in it,
// the shaft striking it, and the rings.
import * as THREE from 'three';
import * as F from './field.js?v=2';
import { C, web, lineAt, lineHue, roundPool, ringsAt, shaftAt, noise, air } from './light.js?v=2';
const { positionWorld, cameraPosition, cubeTexture, vec2, vec3, vec4, float, uniform, mix, smoothstep, normalize, reflect, dot, max, exp, length, abs, Fn } = THREE.TSL;

export async function create({ scene, renderer }) {
  // The cave as the water sees it, taken once by noon, once by night and once by
  // the electric light alone, which is then turned up and down live: nothing
  // big in here moves. Bent back onto the egg the hollow was cut from, so a
  // stalactite and its image meet where they should.
  const size = F.TIER.name === 'quest' ? 256 : 384, eye = new THREE.Vector3(-2.2, F.WATER + 0.05, -6.6);
  const shots = [0, 1, 2].map(() => { const rt = new THREE.CubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.1, 60, rt); cam.position.copy(eye); return { rt, cam }; });
  const H = vec3(F.HALF.x, F.HALF.y, F.HALF.z), M = vec3(F.MID.x, F.MID.y, F.MID.z), P = positionWorld;

  const uLit = uniform(0);
  // The line lies at the water's own edge, where a picture taken from the middle
  // is least to be trusted. So: the bent line of sight, how high is it over the
  // neon when it gets there?
  const neon = (P, R, D) => { const c0 = lineAt(roundPool(D)), l0 = length(c0.rg.sub(P.xz)), u = roundPool(P.add(R.mul(l0.div(max(length(R.xz), 0.05))))).toVar(), c = lineAt(u).toVar(), l = length(c.rg.sub(P.xz)), y = P.y.add(R.y.mul(l).div(max(length(R.xz), 0.05))).sub(F.LINE.y).abs();
    const near = smoothstep(F.LINE.u0 - 0.02, F.LINE.u0, u).mul(smoothstep(F.LINE.u1 + 0.02, F.LINE.u1, u)); return lineHue(u).mul(smoothstep(0.10, 0.015, y).mul(1.5).mul(c.b).add(exp(y.mul(-8)).mul(0.16))).mul(near); };

  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.FrontSide });
  const seen = Fn(() => {
    const p = P.xz, V = cameraPosition.sub(P).toVar(), dist = length(V).toVar(); V.divAssign(dist);
    const r = ringsAt(p).toVar(), calm = smoothstep(18, 2, dist);
    const t = F.uTime, n1 = noise(p.div(2.3).add(vec2(t.mul(0.011), t.mul(0.008)))), n2 = noise(p.div(0.83).sub(vec2(t.mul(0.017), t.mul(-0.012))));
    const s = n1.ba.sub(0.5).mul(0.026).add(n2.ba.sub(0.5).mul(0.024).mul(calm)).add(r.yz.mul(0.42)).toVar();
    const N = normalize(vec3(s.x, 1, s.y)).toVar(), f = float(1).sub(max(dot(N, V), 0.02)).pow(4.2).mul(0.90).add(F.LOOK.u.mul(0.42).add(0.055)).toVar();
    const R = reflect(V.negate(), N).toVar(); R.y.assign(abs(R.y).add(0.01));
    const o = P.sub(M).div(H), d = R.div(H), a = dot(d, d), b = dot(o, d), c = dot(o, o).sub(1), k = b.negate().add(max(b.mul(b).sub(a.mul(c)), 0).sqrt()).div(a), D = P.add(R.mul(k)).sub(vec3(eye.x, eye.y, eye.z)).toVar();
    const blur = smoothstep(4, 16, dist).mul(0.7);
    const far = mix(cubeTexture(shots[0].rt.texture, D).level(blur).rgb, cubeTexture(shots[1].rt.texture, D).level(blur).rgb.mul(1.7), F.LOOK.u).add(cubeTexture(shots[2].rt.texture, D).level(blur).rgb.mul(uLit)).add(neon(P, R, D.add(vec3(eye.x, eye.y, eye.z))));      // the small lights lose half of themselves in the cube; give it back
    // The rock in the light is too near the middle for that trick: its image
    // would land beside it. It is an egg of moss to the water, and that is a sum.
    const E = vec3(1.75, 0.80, 1.62), eo = P.sub(vec3(F.ISLE.x, F.WATER, F.ISLE.z)).div(E), ed = R.div(E), ea = dot(ed, ed), eb = dot(eo, ed), ec = dot(eo, eo).sub(1), eq = eb.mul(eb).sub(ea.mul(ec)).toVar(), et = eb.negate().sub(max(eq, 0).sqrt()).div(ea).toVar();
    const ep = P.add(R.mul(et)).toVar(), en = normalize(ep.sub(vec3(F.ISLE.x, F.WATER, F.ISLE.z)).div(E.mul(E))), moss = vec3(0.062, 0.095, 0.018).mul(noise(ep.xz.div(0.7).add(ep.y)).r.mul(1.1).add(0.35));
    const isle = moss.mul(C.beam.mul(shaftAt(ep).mul(max(dot(en, vec3(F.SUN.x, F.SUN.y, F.SUN.z)), 0))).add(C.sky.mul(0.012)).add(C.amb)).add(vec3(0));
    const sky = mix(far, isle, smoothstep(0, 0.05, eq).mul(et.greaterThan(0).select(1, 0)));
    // milk in the water where the shaft goes in, and at night whatever the rings wake
    const on = shaftAt(P).toVar(), milk = C.beam.mul(on).mul(0.020).mul(web(p.div(1.7), t).mul(2.2).add(0.7)).mul(vec3(0.35, 1, 0.92));
    const wake = vec3(0.10, 1.05, 1.15).mul(max(r.x.abs().sub(0.02), 0)).mul(F.LOOK.u).mul(1.5);
    const body = C.deep.mul(0.30).add(milk);
    const glint = C.beam.mul(on).mul(smoothstep(0.988, 1.0, dot(R, vec3(F.SUN.x, F.SUN.y, F.SUN.z)))).mul(0.8);
    const alpha = f.add(0.10).clamp();
    return vec4(sky.mul(f).add(body.mul(f.oneMinus())).add(glint).add(wake).div(alpha), alpha);
  })();
  mat.colorNode = air(seen.rgb, P); mat.opacityNode = seen.a;
  const g = new THREE.PlaneGeometry(27, 26, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, F.WATER, -8.4);
  const pool = new THREE.Mesh(g, mat); pool.name = 'pool'; pool.renderOrder = 2; pool.matrixAutoUpdate = false; scene.add(pool);
  return { pool, shots, eye, lit: v => { uLit.value = v; },
    // main.js calls this when everything else is standing
    look(i) { const hid = []; scene.traverse(o => { if (o.visible && (o === pool || o.userData.noMirror)) { hid.push(o); o.visible = false; } }); const x = renderer.xr.enabled; renderer.xr.enabled = false; shots[i].cam.update(renderer, scene); renderer.xr.enabled = x; for (const o of hid) o.visible = true; } };
}
