// gel.js — the gelatin: 1.x's satin gel material and its body shapes.
//
// A port of 1.x's WebGPU path (js/enemy.js at v268: makeSatinMat +
// applyGooNodes, the dome SDF and the rounded cube), which already ran as a
// TSL node graph on three's WebGPURenderer. The surface is a physical
// material — clearcoat, sheen, a little transmission — and everything that
// moves is in the vertex graph: three octaves of lumps that simmer at rest,
// a ripple that spreads from where a bullet landed, and the death thrash
// that inflates the body before it pops. A soft translucency glow (light
// bleeding through from behind, plus wrap lighting) rides on the emissive.
//
// The numbers are TUNING.material and TUNING.blob, which are 1.x's own.
import * as THREE from 'three/webgpu';
import {
  uniform, positionLocal, normalLocal, normalView, positionViewDirection, cameraViewMatrix,
  materialEmissive, modelScale, vec3, vec4, float, sin, cos, exp, dot, normalize, clamp, max, abs, smoothstep, length, materialColor, materialOpacity,
  materialReference, attribute, varying, mix, materialTransmission, modelWorldMatrix, modelWorldMatrixInverse, cameraPosition, refract, normalWorld } from 'three/tsl';
import { TUNING } from '../tuning.js?v=195';
import { styleName, styledBody } from './style.js?v=195';

const T = TUNING;

// One clock for every gel, written once a frame by main.js.
export const GEL_TIME = uniform(0);

// The light the translucency is computed against: 1.x's sun.
const SUN_DIR = new THREE.Vector3(...T.light.sun.position).normalize();
// v128 (the owner's golden-hour concept: "light source reflected in enemies"): ONE sun for every gel, the world's
// (main.js applyLight sets it from TUNING.worlds.light[…].at), where each body had 1.x's sun baked in at birth — and
// the GLINT, the sun's own highlight in the jelly in the sun's colour (`glint` × it; 0 where a world says none), a
// tight hot spot inside a broader sheen, so it reads at the floor's distance where a clearcoat's pinpoint does not
export const GEL_SUN = uniform(SUN_DIR.clone());
export const GEL_GLINT = uniform(new THREE.Color(0, 0, 0));
// v189: a soft light on the HERO alone, from over the camera's shoulder: where a world's sun stands behind the arena
// (the cistern, the boiler room) the side of him you see was all shade. rgb the world's (TUNING.worlds.light[…].heroKey),
// 0 through mercy so the hit's red stays red (render/actors.js). Shaded like a lamp: his underside stays dark
export const HERO_KEY = uniform(new THREE.Color(0, 0, 0));
export const heroKeyLight = () => HERO_KEY.mul(clamp(dot(normalize(normalView), normalize(vec3(0.2, 0.75, 0.62))).mul(0.8).add(0.2), 0.0, 1.0));
export const GEL_CORE = uniform(1);   // v128: × every gel's inner glow, the world's (TUNING.worlds.light[…].core)

// 1.x's contrast floor: a body darker than `minLum` gets a rim in its own hue,
// lifted toward white, so its silhouette reads against the floor.
const JELLY_FAMILIES = new Set(['blob', 'cube']);
const lumOf = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
function contrastRim(lum) {
  const C = T.material.contrast;
  return Math.max(0, Math.min(1, (C.minLum - lum) / C.minLum)) * C.rim;
}
function contrastLift(col) {
  const C = T.material.contrast, L = lumOf(col), want = C.minLum * C.lift;
  if (L >= want || L <= 0) return col;
  return col.multiplyScalar(Math.min(want / L, 6));
}

// fam: 'blob' or 'cube' (per-family overrides in TUNING.material.families).
// radius: the body's world radius, so every size gets the same lump count.
// `jelly`: 2.0's see-through jelly (TUNING.material.jelly) or 1.x's satin.
// The gel bodies are jelly (the blob and cube families) unless the tuning
// turns it off; the crystals, the wheel and the stalk keep their tuned satin
// (their looks set their own transmission), and the hero never is.
export function gelMaterial(hex, fam, radius, { wobble, jelly = T.material.jelly.on && JELLY_FAMILIES.has(fam), flesh = JELLY_FAMILIES.has(fam), style = styleName() } = {}) {
  const M = T.material, ov = M.families[fam] || {}, J = { ...M.jelly, ...(ov.jelly || {}) };
  const col = new THREE.Color(hex);
  const baseLum = lumOf(col);
  contrastLift(col);
  // the hue at full strength (brightest channel 1): what white light becomes
  // after `attenuation` radii of jelly
  const deep = col.clone().multiplyScalar(1 / Math.max(col.r, col.g, col.b, 1e-3));
  const m = new THREE.MeshPhysicalNodeMaterial({
    color: jelly ? col.clone().lerp(new THREE.Color(0xffffff), J.tintWhite) : col, metalness: 0,
    roughness: jelly ? J.roughness : ov.roughness ?? M.roughness,
    clearcoat: M.clearcoat, clearcoatRoughness: M.clearcoatRoughness,
    sheen: M.sheen, sheenColor: col.clone().lerp(new THREE.Color(0xffffff), 0.4), sheenRoughness: 0.35,
    transmission: jelly ? J.transmission : ov.transmission ?? M.transmission,
    thickness: jelly ? J.thickness : M.thickness, ior: jelly ? J.ior : M.ior,
    attenuationColor: jelly ? deep : col, attenuationDistance: 1.2,
    dispersion: jelly ? J.dispersion : 0,
  });
  const u = {
    phase: uniform(Math.random() * Math.PI * 2),
    wobble: uniform(wobble ?? (fam === 'blob' ? 1.0 : 0.35)),
    radius: uniform(radius),
    hit: uniform(0),                                // 1 at impact, decays to 0
    hitDir: uniform(new THREE.Vector2(0, 0)),       // object-space xz toward the impact
    tear: uniform(0),                               // 1 at death onset, decays
    stretch: uniform(0),
    stretchDir: uniform(new THREE.Vector2(0, 0)),
    contact: uniform(new THREE.Vector4(0, 0, 0, 0)),   // v82: object-space xz toward what presses on it, how deep (radii); v90: w, how deep on the far side
    sss: uniform(jelly ? J.sss : M.sss),
    sssColor: uniform(col.clone().lerp(new THREE.Color(0xffffff), 0.25)),
    lightDir: GEL_SUN,                              // v128: the world's sun, shared
    thick: uniform(jelly ? J.thickness : M.thickness),
    rim: uniform(contrastRim(baseLum)),
    rimPow: uniform(M.contrast.rimPow),
    rimColor: uniform(col.clone().lerp(new THREE.Color(0xffffff), M.contrast.rimWhite)),
    core: uniform(jelly ? J.core : 0),
    corePow: uniform(J.corePow),
    coreColor: uniform(deep.clone()),
    lean: uniform(new THREE.Vector2(0, 0)),         // v129: the top's lag (radii, local xz), render/actors.js wobble
  };
  // the graph: one a kind of gel, shared (see graphOf), reading this body's numbers off userData.u as it is drawn
  wear(m, graphOf(fam, jelly, style, flesh));
  // v92: a CEL-SHADED or WATERCOLOR body (render/style.js) paints itself with a fragment of its own, from the
  // same displaced body: the physical lighting and the transmission pass are skipped; the hit flash (emissive)
  // and the hero's blink (opacity) still read the material's own fields, and the colour is the lifted hue
  if (style !== 'physical') {
    m.transmission = 0;
    m.color.copy(col);
  }
  m.userData.style = style; m.userData.graph = [fam, jelly, style, flesh];
  m.gel = u;
  m.userData.jelly = jelly;
  // the real uniforms and the family, for the SDF bodies (sdf.js): a cube look
  // swaps `mat.gel` for stand-ins after build, and a custom look clears it
  m.userData.u = u; m.userData.fam = fam;
  return m;
}

function wear(m, G) {
  for (const k of ['attenuationDistanceNode', 'colorNode', 'transmissionNode', 'fragmentNode']) if (G[k]) m[k] = G[k];
  m.positionNode = G.positionNode; m.emissiveNode = G.emissiveNode; m.thicknessNode = G.thicknessNode;
}

// ── a MARK: a second tone set inside the jelly (v195) ──
// Some gels were the colour of their own floor (SKATA on the ice, GLOWA in the deep, SALMA in the river), and some were
// each other's twins. A mark is a shape INSIDE the body, seen along the bent line of sight as a real one would be, so it
// slides behind the skin as the body turns; never an outline. `mark` is the species' own (tuning/species/*.js):
//   core    a ball of `r` radii at height `y`          belly   everything under height `y`, more of it in front (`tilt`), with a slow `wave` to its edge
//   stripe  a band `w` half across, down the back from nose to tail
// `color` its tone, `soft` how blurred its edge is, `deep` how far in it lies (radii), `solid` how much of the
// see-through it stops. A look only
export function markGel(m, mark) {
  const g = m?.userData?.graph; if (!g || !mark) return m;
  m.userData.mark = mark; wear(m, graphOf(...g, mark)); return m;
}
// how much of the mark is seen at each point of the skin, 0…1. `p` the point in the mesh's own space
export function markAt(K, p, N = normalWorld) {
  const V = normalize(modelWorldMatrix.mul(vec4(p, 1)).xyz.sub(cameraPosition)), d = normalize(modelWorldMatrixInverse.mul(vec4(refract(V, normalize(N), 1 / T.material.jelly.ior), 0)).xyz);
  const s = K.soft, q = p.add(d.mul(K.deep ?? 0));
  if (K.kind === 'core') { const c = vec3(0, K.y, 0), near = p.add(d.mul(max(dot(c.sub(p), d), 0))); return smoothstep(K.r - s, K.r + s, length(near.sub(c))).oneMinus(); }
  if (K.kind === 'belly') return smoothstep(K.y - s, K.y + s, q.y.sub(q.z.mul(K.tilt ?? 0)).add(sin(q.x.mul(4).add(q.z.mul(3))).mul(K.wave ?? 0))).oneMinus();
  return smoothstep(K.w - s, K.w + s, abs(q.x)).oneMinus();   // stripe
}
export const markTone = (K) => { const c = new THREE.Color(K.color); return vec3(c.r, c.g, c.b); };

// v116: ONE GRAPH A KIND OF GEL, shared by every body's material. three keys a compiled graph by its nodes, so
// fresh nodes a body were a fresh shader build a body: a purp splitting into minis built every mini in that frame,
// and an arcade run builds a body for each of the most of a kind ever on the floor at once (purp's minis: 45),
// each a few ms here and tens on a phone, mid-fight. The graph is built once per family, jelly and style, and
// reads the body's own numbers off the material it is drawing (materialReference → material.userData.u, the
// uniforms each body has always had: mat.gel, the looks and the SDF bodies read and write them as before), so a
// new body is a material, not a build. The numbers and their types:
const U_TYPES = { phase: 'float', wobble: 'float', radius: 'float', hit: 'float', hitDir: 'vec2', tear: 'float', stretch: 'float',
  stretchDir: 'vec2', contact: 'vec4', sss: 'float', sssColor: 'color', lightDir: 'vec3', thick: 'float', rim: 'float',
  rimPow: 'float', rimColor: 'color', core: 'float', corePow: 'float', coreColor: 'color', lean: 'vec2' };
const GRAPHS = new Map();
export function graphOf(fam, jelly, style, flesh = JELLY_FAMILIES.has(fam), mark = null) {
  const key = `${fam}|${jelly ? 1 : 0}|${style}|${flesh}${mark ? '|' + JSON.stringify(mark) : ''}`;   // (a mark is a graph of its own: one a species, not one a body)
  let G = GRAPHS.get(key);
  if (G) return G;
  const r = {};
  for (const [k, type] of Object.entries(U_TYPES)) r[k] = materialReference(`userData.u.${k}.value`, type);
  const J = { ...T.material.jelly, ...(T.material.families[fam]?.jelly || {}) };
  // ── the vertex graph: lumps, hit ripple, death thrash, stretch ──
  // (the displacement is gelDisplacement, shared with the SDF field, sdf.js)
  let p = positionLocal.add(normalLocal.mul(gelDisplacement(positionLocal.div(r.radius), r).mul(r.radius)));
  // pressure before the pop: the death thrash inflates the body about its floor contact
  p = p.mul(float(1.0).add(r.tear.mul(DISP.inflate)));
  const sdir = vec3(r.stretchDir.x, 0.0, r.stretchDir.y);
  p = p.add(sdir.mul(dot(p, sdir)).mul(r.stretch));
  // v129 (the owner's jelly notes: a body that carries its motion): the top lags where the body is pushed and swings
  // back past rest when it stops — a shear, so it keeps its volume — more the higher up (`lean`, set each frame from
  // a damped spring on the body's acceleration, render/actors.js); 0 at rest
  p = p.add(vec3(r.lean.x, 0.0, r.lean.y).mul(clamp(p.y.mul(LEAN_H), 0.0, 1.0).pow(1.4)));
  // v190: where a shot has torn the skin off (render/flesh.js; `torn` is 0 all over a whole body): darker, wetter flesh, without the skin's glow: a hole reads as a hole from above
  const FL = T.death.flesh, torn = flesh ? varying(attribute('torn', 'float')) : null, pale = (c) => (torn ? c.max(1e-4).pow(vec3(float(1).add(torn.mul(FL.rich)))).mul(float(1).sub(torn.mul(FL.dark))) : c);   // (v192: `rich`, deeper in its own colour as well as darker: yellow goes to honey, not to mud)
  // v195: the mark's tone in place of the body's, in what the skin lets through, in what it reflects and in its inner glow
  const k = mark ? markAt(mark, positionLocal) : null, tone = mark ? markTone(mark) : null, skin = (c) => (mark ? mix(pale(c), tone, k) : pale(c)), glow = mark ? { ...r, coreColor: mix(r.coreColor, tone, k) } : r;
  G = {
    colorNode: (torn || mark) && style === 'physical' ? skin(materialColor) : null,
    transmissionNode: mark && style === 'physical' ? materialTransmission.mul(float(1).sub(k.mul(mark.solid))) : null,
    positionNode: vec3(p.x, p.y.mul(float(1.0).sub(r.stretch.mul(0.4))), p.z),
    // ── the glow and the dome's refraction depth ──
    emissiveNode: torn ? gelGlow(glow, materialEmissive).mul(float(1).sub(torn.mul(FL.shade))) : gelGlow(glow, materialEmissive),
    thicknessNode: gelThickness(r, positionLocal.y),
    // absorption scales with the body: the views are pooled at unit size and
    // scaled, so the distance is in radii of the mesh as it stands
    attenuationDistanceNode: jelly ? float(J.attenuation).mul(modelScale.x) : null,
    fragmentNode: style !== 'physical' ? vec4(styledBody(style, skin(materialColor), positionLocal.xz.div(r.radius), r.lightDir).add(materialEmissive), materialOpacity) : null,
  };
  GRAPHS.set(key, G);
  return G;
}

// ── the displacement law, shared by the mesh (above) and the SDF field ──
// The surface moves along its rest normal by gelDisplacement(q) radii, q the
// rest point in radii (positionLocal / radius): three octaves of lumps that
// simmer, a ripple from where a bullet landed, 2.0's dent, and the death
// thrash. DISP holds its amplitudes, so gelReach (the most it can move, which
// sizes the SDF proxy) cannot fall out of step with it.
export const DISP = { lump: 0.13, simmer: 0.028, simmerHit: 0.075, ripple: 0.11, thrash: 0.22, inflate: 0.2 };
const LEAN_H = 1 / (1 + T.blob.domeCut);   // v129: the lean's full height, in radii (a dome's top, 1 + its cut; a cube 1.8)

// v82's contact squash (TUNING.blob.contact): the body cut by a plane
// `depth` radii in from its rim on the side of what presses on it, over a
// belt from the floor to its widest, and bulging out at the sides to keep
// its volume. In radii along the rest normal: negative where it flattens.
function contactSquash(q, u) {
  const C = T.blob.contact, dF = u.contact.z, dB = u.contact.w, depth = dF.add(dB);
  const flat = length(q.xz);
  const cd = dot(q.xz.div(max(flat, 1e-4)), u.contact.xy);                     // how squarely this point faces the contact, round the body
  const belt = smoothstep(0.0, 0.3, q.y).mul(float(1.0).sub(smoothstep(C.belt[0], C.belt[1], q.y)));
  // onto the plane: the rim at angle φ from the contact must come in by (cos φ − (1 − depth)) / cos φ
  const plane = (c, d) => max(c.sub(float(1.0).sub(d)), 0.0).div(max(c, 0.5));
  const press = plane(cd, dF).add(plane(cd.negate(), dB));                     // v90: and the far side's plane, when pressed from both sides
  const bulge = max(float(1.0).sub(abs(cd)), 0.0).pow(2).mul(depth).mul(C.bulge);
  return bulge.sub(press).mul(belt).mul(smoothstep(0.0, 0.02, depth));
}

// 2.0's dent: pushed in where the shot landed, springing back through an
// overshoot (TUNING.blob.dent); the seconds since the hit come off `hit`,
// which runs from 1 to 0 over the ripple's life
function dentSpring(u) {
  const D = T.blob.dent, since = float(1.0).sub(u.hit).mul(T.blob.hitRipple);
  return cos(since.mul(D.freq)).mul(exp(since.mul(-D.damp))).mul(clamp(u.hit.mul(40.0), 0.0, 1.0));
}

export function gelDisplacement(q, u, t = GEL_TIME) {
  const D = T.blob.dent;
  const wave = sin(q.x.mul(3.6).add(t.mul(2.1)).add(u.phase))
    .add(sin(q.y.mul(4.2).add(t.mul(1.6)).add(u.phase.mul(1.3))))
    .add(sin(q.z.mul(4.8).add(t.mul(2.5)).add(u.phase.mul(0.7))))
    .mul(0.3333);
  const hd = dot(normalize(q), vec3(u.hitDir.x, 0.0, u.hitDir.y));
  const ripple = sin(hd.mul(9.0).sub(float(1.0).sub(u.hit).mul(16.0))).mul(u.hit).mul(DISP.ripple);
  const focus = exp(float(1.0).sub(hd).mul(-D.focus));
  const te = sin(q.x.mul(15.0).add(t.mul(34.0)))
    .add(sin(q.y.mul(17.0).sub(t.mul(29.0))))
    .add(sin(q.z.mul(13.0).add(t.mul(38.0))))
    .mul(0.3333);
  // a finer octave keeps the surface simmering, and seethes while a ripple is live
  const oct2 = sin(q.x.mul(8.3).add(t.mul(4.7)).add(u.phase.mul(2.1)))
    .add(sin(q.y.mul(9.1).sub(t.mul(3.9)).add(u.phase)))
    .add(sin(q.z.mul(7.7).add(t.mul(5.3))))
    .mul(0.3333);
  return wave.mul(u.wobble.mul(DISP.lump))
    .add(ripple)
    .sub(focus.mul(dentSpring(u)).mul(D.depth))
    .add(te.mul(u.tear.mul(DISP.thrash)))
    .add(oct2.mul(u.wobble.mul(float(DISP.simmer).add(u.hit.mul(DISP.simmerHit)))))
    .add(contactSquash(q, u));
}

// The most gelDisplacement can move the surface, in radii: every sum of
// three sines is at most 1, so this is the sum of the terms' amplitudes.
export function gelReach(u) {
  return u.wobble.mul(float(DISP.lump + DISP.simmer).add(u.hit.mul(DISP.simmerHit)))
    .add(u.hit.mul(DISP.ripple))
    .add(dentSpring(u).abs().mul(T.blob.dent.depth))
    .add(u.tear.mul(DISP.thrash))
    .add(u.contact.z.add(u.contact.w).mul(Math.max(T.blob.contact.bulge, 1)));   // v82: the flattening is inward, the bulge out (v90: both sides)
}

// The glow: translucency (light bleeding through from behind), wrap light,
// the death flare and the contrast rim, on top of `emissive` (the flash, the
// tell). Reads normalView, so it follows whatever normal the material shades.
export function gelGlow(u, emissive) {
  const V = positionViewDirection;
  const L = normalize(cameraViewMatrix.mul(vec4(u.lightDir, 0.0)).xyz);
  const N = normalize(normalView);
  const H = normalize(L.add(N.mul(0.45)));
  const sss = clamp(dot(V, H.negate()), 0.0, 1.0).pow(2.2).mul(u.sss);
  const wrap = clamp(dot(N, L).mul(0.5).add(0.5), 0.0, 1.0);
  const fres = float(1.0).sub(clamp(dot(N, V), 0.0, 1.0)).pow(3.0);
  const rimF = float(1.0).sub(clamp(dot(N, V), 0.0, 1.0)).pow(u.rimPow);
  // v128: the sun's glint, white-hot at its middle and a softer sheen round it (TUNING.material.glint)
  const G = T.material.glint, Hs = normalize(L.add(V)), nh = clamp(dot(N, Hs), 0.0, 1.0);
  const glint = GEL_GLINT.mul(nh.pow(G.pow).mul(G.hot).add(nh.pow(G.sheenPow).mul(G.sheen)));
  // and the light it lets THROUGH: the side away from the sun lit in the body's own hue, strongest at its thin edge
  const through = clamp(dot(N, L.negate()), 0.0, 1.0).pow(G.throughPow).mul(fres.mul(0.6).add(0.4)).mul(G.through).mul(GEL_GLINT.r.add(GEL_GLINT.g).add(GEL_GLINT.b).div(3));
  return emissive
    .add(glint)
    .add(u.coreColor.mul(through))
    .add(u.sssColor.mul(sss.add(wrap.mul(0.18).mul(u.sss)).add(u.tear.mul(fres.mul(1.1).add(0.7)))))
    .add(u.rimColor.mul(rimF).mul(u.rim))
    // the jelly's inner glow: the full hue where the body faces you
    .add(u.coreColor.mul(clamp(dot(N, V), 0.0, 1.0).pow(u.corePow)).mul(u.core).mul(GEL_CORE));
}

// dome refraction: thick at the belly, thin at the crown (y local)
export function gelThickness(u, y) {
  return u.thick.mul(clamp(float(1.25).sub(y.div(u.radius).mul(0.41)), 0.55, 1.25));
}

// ── shapes ─────────────────────────────────────────────────────────

function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
function smax(a, b, k) { return -smin(-a, -b, k); }

// Shrink-wrap a dense sphere onto an SDF's zero crossing; normals from the
// SDF gradient (1.x sdfGeometry).
function sdfGeometry(sdf, detail) {
  const geo = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.66));
  const pos = geo.attributes.position, nor = geo.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    let lo = 0.05, hi = 2.4;
    for (let it = 0; it < 24; it++) { const mid = (lo + hi) * 0.5; if (sdf(v.x * mid, v.y * mid, v.z * mid) < 0) lo = mid; else hi = mid; }
    const s = (lo + hi) * 0.5, qx = v.x * s, qy = v.y * s, qz = v.z * s, e = 0.003;
    pos.setXYZ(i, qx, qy, qz);
    const nx = sdf(qx + e, qy, qz) - sdf(qx - e, qy, qz),
          ny = sdf(qx, qy + e, qz) - sdf(qx, qy - e, qz),
          nz = sdf(qx, qy, qz + e) - sdf(qx, qy, qz - e);
    const inv = 1 / Math.hypot(nx, ny, nz);
    nor.setXYZ(i, nx * inv, ny * inv, nz * inv);
  }
  return geo;
}

// The gel dome every blob shares: most of a ball with a rounded-off flat
// bottom, origin at the floor contact so squash and breathe anchor to the
// ground. Unit radius; a body scales it by radius × its species' shape.
export function domeGeometry() {
  const { domeCut, domeRound } = T.blob;
  const g = sdfGeometry((x, y, z) => smax(Math.hypot(x, y, z) - 1, -y - domeCut, domeRound), 72);
  g.translate(0, domeCut, 0);
  g.userData.sdf = { shape: 'dome' };     // sdf.js draws it as a field
  return g;
}

// The cube family: a rounded box 1.8 radii on a side (1.x RoundedBoxGeometry,
// 4 segments, 0.18 corner), standing on y = 0. Unit radius.
export function cubeGeometry() {
  const side = 1.8, round = 0.18 / 0.75;          // 1.x's corner at a typical 0.75 radius
  const g = new THREE.BoxGeometry(side, side, side, 10, 10, 10);
  const p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), inner = side / 2 - round;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.copy(v).clampScalar(-inner, inner);
    const n = v.sub(c);
    if (n.lengthSq() > 1e-10) n.normalize().multiplyScalar(round);
    p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z);
  }
  g.translate(0, side / 2, 0);
  g.computeVertexNormals();
  return g;
}

// The hero: a plain sphere, r 1 (scaled), resting on the floor.
export function heroGeometry() {
  const g = new THREE.SphereGeometry(1, 40, 28);
  g.translate(0, 1, 0);
  return g;
}
