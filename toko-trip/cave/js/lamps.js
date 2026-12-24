// THE ELECTRIC LIGHTS: a neon arch in the water, a blue tube along the wall, two
// halogen floods, and the yellow box they are switched from. What they do to the
// stone is in light.js; here is the glass, the tin, and how each one wakes up.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './field.js?v=2';
import { E3, electric, lightAt, air } from './light.js?v=2';
const { smooth, WATER, TIER, ARCH, TUBE, HALOS, SWITCH } = F;
const { attribute, uniform, vertexColor, positionWorld, normalWorldGeometry, cameraPosition, vec3, float, mix, smoothstep, max, dot, normalize, pow } = THREE.TSL;
const V = (x, y, z) => new THREE.Vector3(x, y, z), still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// how lit each kind is, `t` seconds after the switch
const blink = (t, on) => on.reduce((v, [a, b, k]) => (t >= a && t < b ? k : v), 0);
const wake = {
  neon: t => still ? smooth(0, 2, t) : t < 1.05 ? blink(t, [[0.22, 0.30, 0.45], [0.62, 0.74, 0.7]]) : 0.72 + 0.28 * smooth(1.05, 3.2, t),
  tube: t => still ? smooth(0, 2, t) : t < 1.55 ? blink(t, [[1.12, 1.20, 0.4]]) : 0.65 + 0.35 * smooth(1.55, 4.0, t),
  halo: t => smooth(0.05, 1.7, t) ** 1.6,                       // a filament has to get hot
};

class Way extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(t, o = V(0, 0, 0)) { return o.copy(this.f(t)); } }
const paths = [
  [new Way(t => { const s = -0.06 + 1.12 * t, a = Math.PI * Math.min(1, Math.max(0, s)), dip = s < 0 ? s : s > 1 ? 1 - s : 0; return V(ARCH.x - Math.cos(a) * ARCH.r, WATER + Math.sin(a) * ARCH.r + dip * 7, ARCH.z); }), 88, 0],
  [new Way(t => { const k = t * 2, i = Math.min(1, Math.floor(k)); return TUBE[i].clone().lerp(TUBE[i + 1], k - i); }), 24, 1],
];
const mark = (g, name, v) => { g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
const strip = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aLit'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };

function glass() {
  const kind = attribute('aLit', 'float'), hue = mix(E3.neon, E3.tube, kind.clamp()).toVar(), power = max(hue.r, hue.b), P = positionWorld, N = normalWorldGeometry, face = dot(N, normalize(cameraPosition.sub(P))).abs().toVar();
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = hue.mul(1.25).add(vec3(1, 0.86, 0.95).mul(power).mul(smoothstep(0.55, 1, face)).mul(0.55)).add(vec3(0.30, 0.31, 0.32).mul(lightAt(P, N, float(0.8))).mul(0.6));
  // two pieces, because the pool works the arch's image out for itself (water.js)
  const [arch, blue] = paths.map(([c, n, k], i) => { const o = new THREE.Mesh(mark(strip(new THREE.TubeGeometry(c, n, 0.030, 8)), 'aLit', k), m); o.name = i ? 'blue tube' : 'neon arch'; o.frustumCulled = false; o.userData.noMirror = !i; return o; });
  // the air round the glass: a fat soft sleeve, brightest where you look straight through it
  const h = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), warm = smoothstep(1.5, 2, kind);
  h.colorNode = mix(hue, E3.halo.mul(0.05), warm).mul(pow(face, mix(float(2.6), float(4.5), warm))).mul(0.085);
  const halos = HALOS.map(q => { const g = new THREE.SphereGeometry(0.34, 16, 10); g.translate(q.at.x, q.at.y, q.at.z); return mark(strip(g), 'aLit', 2); });
  const haze = new THREE.Mesh(BGU.mergeGeometries([...paths.map(([c, n, k]) => mark(strip(new THREE.TubeGeometry(c, n, 0.26, 12)), 'aLit', k)), ...halos]), h); haze.name = 'neon air'; haze.frustumCulled = false; haze.renderOrder = 6; haze.userData.noMirror = true;
  return { arch, blue, haze };
}

// ---- tin, rubber, and the lever -----------------------------------------------------------
function kit() {
  const pile = [], add = (g, hex, lit = 0) => { const c = new THREE.Color(hex), n = g.attributes.position.count, K = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(K, i * 3); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); pile.push(strip(mark(g, 'aLit', lit))); return g; };
  const box = (w, h, d, x, y, z, hex, lit) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex, lit), at = pile.length;
  // a flood: tin body with fins, a yoke, and the hot glass
  for (const h of HALOS) { const from = pile.length; box(0.24, 0.17, 0.09, 0, 0, -0.05, '#c9a21c'); for (let i = 0; i < 6; i++) box(0.22, 0.010, 0.05, 0, -0.06 + i * 0.024, -0.115, '#1d1d1c'); box(0.26, 0.19, 0.018, 0, 0, 0.0, '#26241f'); box(0.21, 0.14, 0.006, 0, 0, 0.012, '#ffffff', 1); box(0.012, 0.03, 0.16, -0.137, 0, -0.05, '#26241f'); box(0.012, 0.03, 0.16, 0.137, 0, -0.05, '#26241f');
    const M = new THREE.Matrix4().lookAt(h.to, h.at, V(0, 1, 0)).setPosition(h.at); for (const g of pile.slice(from)) g.applyMatrix4(M);
    const foot = h.at.clone().setY(WATER - 1.6); add(new THREE.CylinderGeometry(0.018, 0.018, 1.62, 7).translate(foot.x, WATER - 0.72, foot.z), '#33312b'); }
  // where the arch goes into the water: a rubber boot on a post
  for (const e of [-1, 1]) { const x = ARCH.x + e * ARCH.r; add(new THREE.CylinderGeometry(0.055, 0.065, 0.24, 12).translate(x, WATER + 0.02, ARCH.z), '#161616'); add(new THREE.CylinderGeometry(0.030, 0.030, 3.2, 8).translate(x, WATER - 1.65, ARCH.z), '#3a3833'); }
  for (const p of TUBE) add(new THREE.SphereGeometry(0.055, 10, 8).translate(p.x, p.y, p.z), '#161616');
  // the box
  const y0 = F.groundHeight(SWITCH.x, SWITCH.z), from = pile.length, h = SWITCH.y - y0;
  box(0.30, 0.36, 0.17, 0, h, 0, '#a8780c'); box(0.33, 0.022, 0.20, 0, h + 0.19, 0, '#7a5806'); box(0.12, 0.17, 0.02, 0.055, h + 0.045, 0.09, '#24231f'); box(0.020, 0.115, 0.012, 0.055, h + 0.045, 0.099, '#0c0c0b');
  for (const [x, z] of [[-0.12, -0.06], [0.12, -0.06], [-0.12, 0.06], [0.12, 0.06]]) box(0.024, h + 0.16, 0.024, x, (h - 0.16) / 2 - 0.08, z, '#33312b');
  add(new THREE.SphereGeometry(0.014, 10, 8).translate(-0.085, h + 0.10, 0.088), '#ffffff', 2);
  const turn = Math.atan2(-SWITCH.x, -SWITCH.z), M = new THREE.Matrix4().makeRotationY(turn).setPosition(SWITCH.x, y0, SWITCH.z); for (const g of pile.slice(from)) g.applyMatrix4(M);
  // one cable over the shelf and in, one round to the wall
  const lay = pts => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, F.bedHeight(x, z) + 0.012, z))); add(new THREE.TubeGeometry(c, 40, 0.011, 6), '#121211'); };
  lay([[-1.56, -1.36], [-1.72, -1.60], [-1.80, -1.95], [-2.02, -2.25], [-2.16, -2.6], [-2.4, -3.1], [-2.7, -3.9]]); lay([[-1.60, -1.34], [-2.1, -1.42], [-2.7, -1.15], [-3.4, -1.32], [-4.2, -1.75], [-5.1, -1.70], [-6.2, -1.6]]);
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), P = positionWorld, K = vertexColor(), lit = attribute('aLit', 'float'), uPilot = uniform(0);
  const N = normalize(normalWorldGeometry), Vd = normalize(cameraPosition.sub(P)), pilot = mix(vec3(2.4, 0.10, 0.03), vec3(0.12, 1.9, 0.25), uPilot);
  const tin = K.mul(lightAt(P, N, float(0.85))).add(vec3(0.02).mul(pow(float(1).sub(dot(N, Vd).abs()), 4)).mul(E3.neon.add(E3.tube)));
  m.colorNode = air(mix(mix(tin, E3.halo.mul(0.42).add(K.mul(0.01)), smoothstep(0.4, 0.6, lit)), pilot, smoothstep(1.4, 1.6, lit)), P);
  const tinMesh = new THREE.Mesh(BGU.mergeGeometries(pile), m); tinMesh.name = 'kit'; tinMesh.frustumCulled = false; tinMesh.userData.noMirror = true;
  // the lever, and a word on the door
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.030, 0.085).translate(0, 0, 0.045), new THREE.MeshBasicNodeMaterial({ fog: false })); lever.material.colorNode = vec3(0.20, 0.012, 0.007).mul(lightAt(P, N, float(0.85)));
  lever.position.copy(V(0.055, h + 0.045, 0.095).applyMatrix4(M)); lever.rotation.y = turn; lever.rotation.order = 'YXZ';
  const c = document.createElement('canvas'); c.width = 192; c.height = 56; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 192, 56); g.fillStyle = '#000'; g.font = 'bold 40px ui-monospace, Menlo, Consolas, monospace'; g.textAlign = 'center'; g.fillText('LIGHTS', 96, 42);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const lm = new THREE.MeshBasicNodeMaterial({ fog: false }); lm.colorNode = THREE.TSL.texture(tex).rgb.mul(vec3(0.36, 0.21, 0.014)).add(0.004).mul(lightAt(P, N, float(0.85)));
  const word = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.058).translate(0, h - 0.115, 0.0865), lm); word.applyMatrix4(M);
  for (const o of [lever, word]) o.userData.noMirror = true;
  const grab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.50, 0.32), new THREE.MeshBasicMaterial()); grab.position.copy(SWITCH); grab.rotation.y = turn; grab.visible = false; grab.name = 'the lights'; grab.updateMatrixWorld();
  return { tinMesh, lever, word, grab, uPilot };
}

export async function create({ scene, said }) {
  const { arch, blue, haze } = glass(), K = kit(); scene.add(arch, blue, haze, K.tinMesh, K.lever, K.word, K.grab);
  let on = true, since = -1.4, cool = 0, dip = 38, level = 0; const now = { neon: 0, tube: 0, halo: 0 }, r = F.rng(77);
  const set = (v, t = 0) => { if (v === on && t === 0) return; on = v; since = t; cool = 0; said(on); };
  K.grab.userData.go = () => set(!on); K.grab.userData.lit = v => { K.lever.scale.setScalar(v ? 1.18 : 1); };
  return { box: K.grab, arch, blue, haze, now, get on() { return on; }, get level() { return level; }, toggle: () => set(!on), set(v) { set(v, 60); if (!v) for (const k in now) now[k] = 0; },
    update(dt) {
      since += dt; const nap = !still && (dip -= dt) < 0 ? 0.62 : 1; if (dip < -0.07) dip = 35 + 50 * r();   // an old tube, now and then
      for (const k in now) now[k] = on ? wake[k](since) * (k === 'neon' ? nap : 1) : k === 'halo' ? now[k] * Math.exp(-dt * 5) : now[k] * Math.exp(-dt * 30);
      electric(now.neon, now.tube, now.halo); level = (now.neon + now.tube + now.halo) / 3; K.uPilot.value = on ? 1 : 0;
      K.lever.rotation.x += ((on ? -0.6 : 0.6) - K.lever.rotation.x) * Math.min(1, dt * 18);
    } };
}
