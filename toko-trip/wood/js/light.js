// SKY, SUN, HAZE, SHADOWS. One set of palette uniforms drives the dome, the
// fog and the two fill lights, so the air and the sky can never disagree.
// Three keys on LOOK: 0 the November afternoon, 0.5 blue dusk, 1 the night.
//
// Colours here are linear light, chosen so ACES at exposure 1 lands on the
// tones of the afternoon photographs.
import * as THREE from 'three';
import { SUN, SUN_AZ, LOOK, WINTER, TIER, TREES, STONE, WIND, uTime, rng, groundHeight } from './field.js?v=4';
const { uniform, uv, vec2, vec3, vec4, float, texture, positionWorld, positionGeometry, cameraPosition, attribute, varying,
  mix, smoothstep, exp, sin, max, dot, cross, normalize, length, fract, screenCoordinate, fog, Fn, renderGroup } = THREE.TSL;

const DOME_R = 150;
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// az in radians right of −z, the way the sitter faces
const toward = (az, alt) => new THREE.Vector3(Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az));

// The evening of the photographs: Helsinki, 22 November 2020, 18:00. The moon
// was exactly half that night, and low in the south beside the dead pine.
const MOON_DIR = toward(-0.52, 0.31);
const CITY_AZ = -1.25, CITY_DIR = toward(CITY_AZ, 0.25);    // the glow of town, low on the left

// ---- palette keys -------------------------------------------------------
const KEYS = {
  zen:   [[0.108, 0.222, 0.600], [0.030, 0.056, 0.150], [0.0085, 0.0150, 0.0400]],
  cool:  [[0.390, 0.610, 0.980], [0.085, 0.125, 0.230], [0.0260, 0.0370, 0.0760]],   // horizon away from the sun
  warm:  [[1.350, 1.120, 0.540], [0.560, 0.245, 0.120], [0.0280, 0.0380, 0.0760]],   // horizon under it
  glow:  [[1.900, 1.050, 0.360], [0.300, 0.100, 0.040], [0, 0, 0]],
  disc:  [[60, 40, 18], [0, 0, 0], [0, 0, 0]],
  city:  [[0, 0, 0], [0.050, 0.030, 0.018], [0.1050, 0.0660, 0.0400]],
  haze:  [[0.330, 0.310, 0.290], [0.100, 0.105, 0.160], [0.0230, 0.0320, 0.0620]],   // the air itself
  inscat:[[1.150, 0.680, 0.270], [0.180, 0.070, 0.035], [0, 0, 0]],
  lit:   [[1.700, 1.450, 0.880], [0.330, 0.160, 0.130], [0.0300, 0.0360, 0.0600]],   // cloud, lit side
  shade: [[0.330, 0.440, 0.640], [0.060, 0.070, 0.120], [0.0130, 0.0190, 0.0420]],
  wood:  [[0.095, 0.078, 0.062], [0.016, 0.018, 0.028], [0.0040, 0.0060, 0.0120]],   // the far tree line, against the light
  woodlit:[[0.190, 0.130, 0.066], [0.026, 0.026, 0.038], [0.0060, 0.0085, 0.0160]],  //   and with the sun on it
  sky:   [[0.620, 0.790, 1.200], [0.160, 0.200, 0.360], [0.0900, 0.1250, 0.2350]],   // fill lights: up,
  earth: [[0.220, 0.165, 0.100], [0.050, 0.050, 0.070], [0.0480, 0.0620, 0.1050]],   //   down,
  front: [[0.900, 0.620, 0.310], [0.200, 0.110, 0.080], [0.0500, 0.0420, 0.0420]],   //   toward the light,
  back:  [[0.110, 0.140, 0.215], [0.035, 0.045, 0.080], [0.0100, 0.0160, 0.0340]],   //   away from it
};
// renderGroup: a plain material has no nodes of its own, so three.js skips its
// per-object uniforms and it would keep the old look's fog.
const shared = v => uniform(v).setGroup(renderGroup);
const C = {}; for (const k in KEYS) C[k] = shared(new THREE.Color());
const uDens = shared(0.012), uSunV = shared(new THREE.Vector3().copy(SUN.dir));       // the sun you see; it sets
const uSunAir = shared(new THREE.Vector3().copy(SUN.dir));                               // the same, held at the horizon
const uNight = shared(0), uShaft = shared(1), uRisen = shared(1);
const _a = new THREE.Color(), _b = new THREE.Color();
function key(name, v, out) {
  const K = KEYS[name], i = v < 0.5 ? 0 : 1, f = smooth(0, 1, (v - i * 0.5) * 2);
  _a.setRGB(...K[i], THREE.LinearSRGBColorSpace); _b.setRGB(...K[i + 1], THREE.LinearSRGBColorSpace);
  return out.copy(_a).lerp(_b, f);
}

// ---- clouds: density and their light, baked together ----------------------
// Drawn once on the GPU. R broken scraps, G how much sun reaches them, B high
// thin wisps, A a slow veil for the night. It tiles. The sun never moves across
// the sky, so its light can be baked. Noise lattices are little random textures
// whose own wrap is what makes every octave tile.
function cloudTexture(renderer, N = 1024) {
  const rnd = rng(77), made = [];
  const lattice = (w, h) => { const d = new Uint8Array(w * h * 4); for (let i = 0; i < d.length; i++) d[i] = rnd() * 256;
    const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; made.push(t); return t; };
  const square = [4, 8, 16, 32, 64, 128, 256].map(n => [n, n, lattice(n, n)]);
  const fibre = [[3, 24], [6, 48], [12, 96], [24, 192], [48, 384]].map(([w, h]) => [w, h, lattice(w, h)]);
  const oct = ([w, h, t], p, ch) => { const q = p.mul(vec2(w, h)), i = q.floor(), f = q.sub(i), u = f.mul(f).mul(float(3).sub(f.mul(2))); return texture(t, i.add(u).add(0.5).div(vec2(w, h))).level(0)[ch]; };
  const fbm = (set, from, n, p, ch, gain = 0.52) => { let s = float(0), a = 0.5, w = 0; for (let k = 0; k < n; k++) { s = s.add(oct(set[from + k], p, ch).mul(a)); w += a; a *= gain; } return s.div(w); };
  const target = () => new THREE.RenderTarget(N, N, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const run = (node, rt) => { const m = new THREE.NodeMaterial(), q = new THREE.QuadMesh(m); m.fragmentNode = node; const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(was); m.dispose(); };

  const raw = target(), rt = target();
  run(Fn(() => {
    const p = uv().toVar(), warp = vec2(fbm(square, 0, 4, p, 'r'), fbm(square, 0, 4, p, 'g')).sub(0.5).toVar();
    const field = fbm(square, 0, 3, p.add(warp.mul(0.10)), 'b');
    const body = fbm(square, 2, 5, p.add(warp.mul(0.13)), 'a', 0.60);
    const scrap = smoothstep(0.580, 0.83, field.mul(0.62).add(body.mul(0.44)));
    const q = p.add(vec2(warp.x.mul(0.10), warp.y.mul(0.085))).toVar();
    const comb = fbm(fibre, 0, 5, q, 'r', 0.66), patch = fbm(square, 0, 4, p.add(warp.mul(0.2)).add(0.37), 'g');
    const wisp = smoothstep(0.52, 0.86, comb.mul(0.50).add(patch.mul(0.56)));
    return vec4(scrap, 1, wisp, fbm(square, 0, 6, p.add(warp.mul(0.12)).add(0.61), 'b'));
  })(), raw);
  rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter; rt.texture.anisotropy = 4;
  run(Fn(() => {
    // march toward the sun (−z in the sky) through the density
    const p = uv().toVar(), here = texture(raw.texture, p).toVar(), d = vec2(Math.sin(SUN_AZ), -Math.cos(SUN_AZ));
    let od = float(0); for (let k = 1; k <= 10; k++) od = od.add(texture(raw.texture, p.add(d.mul(k * 0.0042))).level(0).r);
    return vec4(here.r, exp(od.mul(-0.36)), here.b, here.a);
  })(), rt);
  raw.dispose(); made.forEach(t => t.dispose());
  return rt.texture;
}

// ---- the wood beyond the last real tree ------------------------------------
// R a close, ragged mass of scrub and young pine, G single taller trees behind
// it, B the mottling of sun and shade on them. Half a turn long. The metres
// are the dome's: it stands 2.5 times further off than the wood it draws.
const LINE_LO = -5, LINE_HI = 37;
function treelineTexture() {
  const W = 2048, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }), rnd = rng(4242), out = new Uint8Array(W * H * 4), m = H / (LINE_HI - LINE_LO), y0 = H - (1.2 - LINE_LO) * m;
  const dab = (x, y, rx, ry, a) => { g.globalAlpha = a; for (const ox of [0, x < 80 ? W : -W]) { g.beginPath(); g.ellipse(x + ox, y, rx, ry, 0, 0, 7); g.fill(); } };
  const clear = v => { g.globalAlpha = 1; g.fillStyle = v; g.fillRect(0, 0, W, H); };
  const read = ch => { const d = g.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) out[i * 4 + ch] = d[i * 4]; };
  const swell = x => { const q = x / W * 6.2832; return 0.5 + 0.22 * Math.sin(q * 3 + 1) + 0.16 * Math.sin(q * 7 + 4) + 0.12 * Math.sin(q * 17); };

  clear('#000'); g.fillStyle = '#fff'; g.globalAlpha = 1; g.fillRect(0, y0 - 1.2 * m, W, H);
  for (let x = 0; x < W; x += 2) for (let k = 1; k <= 8; k++) { g.globalAlpha = 0.32; const h = (2 + 9 * swell(x) * (0.75 + 0.5 * rnd())) * m * k / 8; g.fillRect(x, y0 - h, 2, h); }
  for (let i = 0; i < 7000; i++) { const x = rnd() * W, top = (2.5 + 11 * swell(x)) * m * Math.pow(rnd(), 0.7); dab(x, y0 - top, 1.2 + rnd() * 3.4, 1 + rnd() * 2.6, 0.20 + rnd() * 0.40); }
  for (let i = 0; i < 700; i++) { const x = rnd() * W, h = (4 + rnd() * 16 * swell(x)) * m; g.globalAlpha = 0.30 + rnd() * 0.4; g.fillRect(x, y0 - h, 0.9, h); }
  read(0);
  clear('#000'); g.fillStyle = '#fff';
  for (let i = 0; i < 190; i++) {
    const x = rnd() * W, h = (15 + rnd() * 15) * m, top = y0 - h; g.globalAlpha = 0.8; g.fillRect(x - 0.6, top, 1.5, h + 6);
    const pine = rnd() < 0.7; for (let k = 0; k < (pine ? 60 : 22); k++) { const q = rnd(); pine
      ? dab(x + (rnd() - 0.5) * 34 * (0.35 + q) * (1.2 - q), top + q * h * 0.45, 1.5 + rnd() * 3.4, 0.8 + rnd() * 1.8, 0.20 + rnd() * 0.35)
      : dab(x + (rnd() - 0.5) * 22, top + q * h * 0.7, 4, 7, 0.07); }
  }
  read(1);
  clear('#808080');
  for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? '#fff' : '#000'; dab(rnd() * W, rnd() * H, 1 + rnd() * 4, 2 + rnd() * 9, 0.10 + rnd() * 0.18); }
  read(2);
  const t = new THREE.DataTexture(out, W, H); t.wrapS = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;     // no mips: the angle wraps behind you and would draw a seam
  return t;
}

// ---- the same air, for the sky and for everything in it --------------------
const sunward = d => max(dot(d, uSunV), 0);
const city = d => { const q = max(dot(normalize(d.xz), vec2(Math.sin(CITY_AZ), -Math.cos(CITY_AZ))), 0); return q.mul(q); };
const horizon = d => mix(C.cool, C.warm, smoothstep(-0.35, 1.0, dot(d, uSunV)).pow(1.6).mul(exp(max(d.y, 0).mul(-4.2))));   // warm only low down

function skyNode(clouds, line) { return Fn(() => {
  const d = normalize(positionWorld.sub(cameraPosition)).toVar(), e = max(d.y, 0).toVar(), s = sunward(d).toVar();
  const s4 = s.mul(s).mul(s).mul(s).toVar(), s32 = s4.pow(8).toVar(), s512 = s32.pow(16).toVar();
  const col = mix(C.zen, horizon(d), exp(e.mul(-3.1))).toVar();
  col.addAssign(C.glow.mul(vec3(0.75, 1.2, 1.2)).mul(s4.mul(0.07)));         // wide and pale, or it turns the blue lilac
  col.addAssign(C.glow.mul((s32.mul(0.30)).add(s512.mul(1.1)).add(s512.pow(8).mul(3))));
  col.addAssign(C.city.mul(city(d)).mul(exp(e.mul(-5.5))));

  // moon, behind the cloud
  const R = new THREE.Vector3(0, 1, 0).cross(MOON_DIR).negate().normalize(), U = new THREE.Vector3().crossVectors(R, MOON_DIR).normalize();
  const MR = 0.0105, m = vec2(dot(d, uniform(R)), dot(d, uniform(U))).div(MR).toVar(), mr = length(m).toVar();
  const facing = smoothstep(0.9, 1.0, dot(d, uniform(MOON_DIR))).toVar();
  const mz = max(float(1).sub(mr.mul(mr)), 0).sqrt();
  const phase = smoothstep(-0.05, 0.5, dot(vec3(m, mz), new THREE.Vector3(0.90, -0.40, 0.03).normalize()));
  const seas = texture(clouds, m.mul(0.055).add(vec2(0.31, 0.62))).level(1).a;
  const moon = vec3(1.0, 0.94, 0.80).mul(phase.mul(smoothstep(0.38, 0.62, seas).mul(0.45).add(0.6)).mul(1.25).add(0.012)).mul(smoothstep(1.03, 0.95, mr)).mul(facing).mul(uNight).toVar();
  const near = dot(d, uniform(MOON_DIR)).max(0).toVar(), halo = near.pow(700).mul(0.10).add(near.pow(60).mul(0.022)).mul(uNight).toVar();
  const moonlight = vec3(0.72, 0.82, 1.0);

  // two decks of cloud on a flat ceiling, moved by the one wind
  const p = d.xz.div(e.add(0.16)).toVar(), drift = vec2(WIND.dx, WIND.dz).mul(uTime);
  const lo = texture(clouds, p.mul(0.42).sub(drift.mul(0.00050)).add(vec2(0.20, 0.55))).toVar();
  const hi = texture(clouds, p.mul(0.30).sub(drift.mul(0.00018)).add(vec2(0.55, 0.12))).toVar();
  const fade = smoothstep(0.015, 0.13, e).toVar();
  const wisp = hi.b.mul(fade).mul(mix(0.72, 0.35, uNight)).toVar();
  const veil = smoothstep(0.44, 0.72, hi.a).mul(uNight).mul(0.60).mul(fade);
  const aHi = max(wisp, veil).toVar();
  const hiCol = mix(C.shade, C.lit, float(0.62).add(s4.mul(0.3))).add(C.glow.mul(s32).mul(0.6)).add(moonlight.mul(halo).mul(1.6));
  col.assign(mix(col.add(moon).add(moonlight.mul(halo).mul(0.35)), hiCol, aHi));
  const aLo = lo.r.mul(fade).mul(0.9).toVar();
  const loCol = mix(C.shade, C.lit, lo.g).add(C.glow.mul(s4.mul(0.12).add(s32.mul(0.9))).mul(lo.r.oneMinus())).add(moonlight.mul(halo).mul(lo.r.oneMinus().add(0.25)).mul(1.4))
    .add(C.city.mul(city(d).mul(0.35).add(0.03)));
  col.assign(mix(col, loCol, aLo));

  // the disc burns through everything
  const sd = dot(d, uSunV);
  col.addAssign(C.disc.mul(smoothstep(0.99987, 0.99994, sd)));

  // the far tree line stands on the dome itself, so it shifts as you walk
  const w = normalize(positionWorld.xz), ang = w.x.atan(w.y.negate()).div(Math.PI);
  const ty = positionWorld.y.sub(LINE_LO).div(LINE_HI - LINE_LO).toVar();
  const t1 = texture(line, vec2(ang, ty.oneMinus())).toVar(), l2 = texture(line, vec2(ang.add(0.37), ty.oneMinus())).g;
  const inside = smoothstep(1.0, 0.94, ty);
  const wood = mix(C.wood, C.woodlit, smoothstep(0.35, -0.65, sd)).mul(mix(1, t1.b.mul(1.3).add(0.35), smoothstep(0, 0.02, d.y))).toVar();
  const air = mix(C.haze, horizon(d).mul(0.75), 0.4).add(C.inscat.mul(s4.mul(0.25).add(s32.mul(0.5)))).add(C.city.mul(city(d)).mul(0.35)).toVar();
  const thick = mix(0.20, 0.62, smoothstep(-0.6, 0.9, sd)).toVar();
  col.assign(mix(col, mix(wood, air, thick.add(0.2)), l2.mul(inside).mul(0.85)));
  col.assign(mix(col, mix(wood, air, thick), t1.r.mul(inside)));
  col.assign(mix(col, mix(wood, air, thick), smoothstep(-0.006, -0.02, d.y)));

  // a grain of noise, or the night sky bands
  const grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5);
  return col.mul(grain.mul(0.035).add(1));
})(); }

function airFog() {
  const v = positionWorld.sub(cameraPosition), dist = max(length(v), 0.001).toVar(), d = v.div(dist).toVar();
  const s = max(dot(d, uSunAir), 0), s2 = s.mul(s), s8 = s2.mul(s2).mul(s2).mul(s2).toVar();
  const low = exp(max(positionWorld.y, 0).mul(-0.16));            // it lies in the hollows
  const f = float(1).sub(exp(dist.sub(3).max(0).mul(uDens).mul(low.mul(0.7).add(0.55)).mul(s8.mul(1.0).add(smoothstep(-0.7, 0.8, dot(d, uSunAir)).mul(0.55)).add(0.45)).negate()));
  const c = C.haze.add(C.inscat.mul(s2.mul(0.10).add(s8.mul(0.55)).add(s8.pow(8).mul(uRisen)))).add(C.city.mul(city(d)).mul(0.35));
  return fog(c, f);
}

// ---- stars ------------------------------------------------------------------
// [right ascension h, declination °, magnitude, warmth 0 blue … 1 orange]
const BRIGHT = [[18.616,38.78,0.03,.2],[20.690,45.28,1.25,.3],[19.846,8.87,.77,.3],[20.370,40.26,2.2,.4],[20.770,33.97,2.5,.7],[19.512,27.96,3.1,.8],[19.750,45.13,2.9,.2],
  [.675,56.54,2.24,.8],[.153,59.15,2.27,.4],[.945,60.72,2.2,.1],[1.430,60.24,2.68,.3],[1.907,63.67,3.3,.1],
  [11.062,61.75,1.8,.7],[11.031,56.38,2.37,.2],[11.897,53.69,2.44,.2],[12.257,57.03,3.3,.2],[12.900,55.96,1.77,.2],[13.399,54.93,2.2,.2],[13.792,49.31,1.86,.1],
  [2.530,89.26,1.98,.5],[14.845,74.16,2.08,.8],[15.345,71.83,3.0,.3],[23.079,15.21,2.49,.1],[23.063,28.08,2.42,.9],[.220,15.18,2.83,.1],[.140,29.09,2.06,.1],[21.736,9.88,2.4,.8],
  [1.162,35.62,2.05,.9],[2.065,42.33,2.1,.7],[3.405,49.86,1.8,.4],[3.136,40.96,2.1,.1],[3.902,31.88,2.85,.1],[5.278,46.0,.08,.6],[5.992,44.95,1.9,.2],[4.599,16.51,.85,.9],[5.438,28.61,1.65,.1],
  [3.791,24.10,2.87,.1],[3.747,24.11,3.7,.1],[3.819,24.05,3.6,.1],[3.763,24.37,3.9,.1],[3.772,23.95,4.1,.1],[2.120,23.46,2.0,.8],[1.911,20.81,2.64,.2],[21.310,62.59,2.5,.3],[17.943,51.49,2.23,.9],[17.507,52.30,2.8,.6],
  [1.02,5.5,-1.3,1]];                                       // the last is Mars, high and orange that month
function stars(clouds) {
  const LST = 21.8, LAT = 60.2 * Math.PI / 180, FACE = 199 * Math.PI / 180, list = [], rnd = rng(1122);
  for (const [ra, dec, mag, warm] of BRIGHT) {
    const H = (LST - ra) * Math.PI / 12, d = dec * Math.PI / 180, alt = Math.asin(Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H));
    if (alt < 0.05) continue;
    const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(LAT) - Math.cos(d) * Math.cos(H) * Math.sin(LAT));
    list.push([toward(az - FACE, alt), mag, warm]);
  }
  for (let i = 0, n = TIER.density < 1 ? 520 : 1000; i < n; i++) {
    const y = 0.08 + 0.92 * rnd(), q = rnd() * 6.283, r = Math.sqrt(1 - y * y);
    list.push([new THREE.Vector3(Math.cos(q) * r, y, Math.sin(q) * r), 3.3 + 1.9 * Math.pow(rnd(), 0.6), rnd()]);
  }
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  const A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 2);
  list.forEach(([v, mag, warm], i) => { A.set([v.x, v.y, v.z, Math.pow(10, -0.4 * (mag - 2))], i * 4); B.set([warm, rnd() * 6.283], i * 2); });
  g.setAttribute('aStar', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(B, 2)); g.instanceCount = list.length;
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const S = attribute('aStar', 'vec4'), T = attribute('aTint', 'vec2'), dir = S.xyz, lum = S.w;
  const side = normalize(cross(dir, vec3(0.02, 0.05, 1))), up = cross(side, dir);
  const rad = lum.pow(0.22).mul(0.0021).mul(DOME_R - 3);
  mat.positionNode = cameraPosition.add(dir.mul(DOME_R - 3)).add(side.mul(positionGeometry.x).add(up.mul(positionGeometry.y)).mul(rad));
  const p = dir.xz.div(dir.y.add(0.16)), drift = vec2(WIND.dx, WIND.dz).mul(uTime);        // the same decks as the dome
  const lo = texture(clouds, p.mul(0.42).sub(drift.mul(0.00050)).add(vec2(0.20, 0.55))).level(2).r;
  const hi = smoothstep(0.44, 0.72, texture(clouds, p.mul(0.30).sub(drift.mul(0.00018)).add(vec2(0.55, 0.12))).level(2).a);
  const seen = lo.oneMinus().mul(hi.mul(-0.75).add(1)).mul(smoothstep(0.05, 0.30, dir.y));
  const twinkle = sin(uTime.mul(T.y.mul(0.35).add(1.6)).add(T.y.mul(40))).mul(mix(0.30, 0.10, dir.y)).add(1);
  mat.colorNode = Fn(() => {
    const r2 = uv().sub(0.5).mul(2).length(), k = max(float(1).sub(r2), 0);
    return mix(vec3(0.72, 0.84, 1.15), vec3(1.15, 0.86, 0.62), varying(T.x)).mul(k.mul(k).mul(k)).mul(varying(lum.pow(0.42).mul(2.6).mul(twinkle).mul(seen))).mul(uNight);
  })();
  return new THREE.Mesh(g, mat);
}

// ---- shafts: long soft strips that lie along the sunlight ---------------------
function shafts() {
  const rnd = rng(909), list = [], a = SUN.dir, want = TIER.density < 1 ? 8 : 14;
  for (let tries = 0; list.length < want && tries < 4000; tries++) {
    const z = -4.2 - rnd() * 8.5, x = -z * Math.tan(SUN_AZ) + (rnd() - 0.5) * 13, w = 0.16 + rnd() * 0.42, len = 7 + rnd() * 6;
    // only through a gap: no trunk or stone may stand in the strip
    const blocked = (px, pz, r) => { const s = (pz - z) / a.z; return s > -len * 0.55 && s < 24 && Math.abs(px - (x + a.x * s)) < r + w * 0.55; };
    if (blocked(STONE.x, STONE.z, STONE.r) || TREES.some(t => t.r > 0.08 && blocked(t.x, t.z, t.r)) || list.some(l => Math.abs(l[0] - x) < 0.55)) continue;
    list.push([x, Math.max(groundHeight(x, z), -0.6) + 0.55 + rnd() * 1.5, z, w, len, rnd() * 6.283, 0.55 + rnd() * 0.6]);
  }
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2, 1, 1); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  const A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 3);
  list.forEach((l, i) => { A.set([l[0], l[1], l[2], l[3]], i * 4); B.set([l[4], l[5], l[6]], i * 3); });
  g.setAttribute('aShaft', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aLen', new THREE.InstancedBufferAttribute(B, 3)); g.instanceCount = list.length;
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const S = attribute('aShaft', 'vec4'), L = attribute('aLen', 'vec3'), ax = uniform(a), q = positionGeometry;
  const mid = S.xyz.add(ax.mul(q.y.mul(L.x).mul(0.5))), see = mid.sub(cameraPosition);
  const wide = normalize(cross(ax, see));
  mat.positionNode = mid.add(wide.mul(q.x).mul(S.w).mul(q.y.mul(-0.25).add(1)));
  const dist = length(see), ahead = max(dot(see.div(dist), ax), 0);
  // they only show when you look into the light, and never in your face
  const k = varying(ahead.pow(5).mul(smoothstep(1.6, 5.0, dist)).mul(L.z).mul(sin(uTime.mul(0.21).add(L.y)).mul(0.22).add(0.78)));
  mat.colorNode = Fn(() => {
    const p = uv().sub(0.5).mul(2), x = max(float(1).sub(p.x.mul(p.x)), 0), y = max(float(1).sub(p.y.mul(p.y)), 0);
    return C.inscat.mul(x.mul(x).mul(y.mul(y)).mul(k).mul(uShaft).mul(0.30));
  })();
  return new THREE.Mesh(g, mat);
}

// The glare that spills round the trunks in front of the sun.
function glare() {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  mat.colorNode = Fn(() => { const r = uv().sub(0.5).mul(2).length(), k = max(float(1).sub(r), 0).toVar();
    return C.glow.mul(k.mul(k).mul(0.055).add(k.pow(9).mul(0.50))).mul(uShaft); })();
  return new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), mat);
}

export async function create(ctx) {
  const { scene, camera, renderer } = ctx, group = new THREE.Group(); group.name = 'light';
  const bare = m => { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.raycast = () => {}; group.add(m); return m; };

  const clouds = cloudTexture(renderer);
  const skyMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  skyMat.colorNode = skyNode(clouds, treelineTexture());
  const dome = bare(new THREE.Mesh(new THREE.SphereGeometry(DOME_R, 48, 24), skyMat)); dome.renderOrder = 900;   // last of the opaque: only fills what is open
  const star = bare(stars(clouds)); star.renderOrder = -20;
  const shaft = bare(shafts()); shaft.renderOrder = 30;
  const halo = bare(glare()); halo.renderOrder = 31;
  scene.background = null; scene.fogNode = airFog();

  const up = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), along = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  group.add(up, along);

  // one light: it is the sun, and once the sun is out it is the moon
  const light = new THREE.DirectionalLight(0xffffff, 1), sh = light.shadow;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  light.castShadow = true; sh.autoUpdate = false; sh.mapSize.set(TIER.shadow, TIER.shadow); sh.radius = 1.6; sh.bias = -0.0006; sh.normalBias = 0.03;
  group.add(light, light.target); scene.add(group);
  let isMoon = null, dirty = 0;
  const refreshShadow = () => { sh.needsUpdate = true; };
  function aim(moon) {
    if (moon === isMoon) return; isMoon = moon;
    light.position.copy(moon ? MOON_DIR : SUN.dir).multiplyScalar(60);
    // The near plane sits 23 m out, so the ridge and the far trees, which
    // would put the whole clearing in shade, stay out of the map.
    Object.assign(sh.camera, { left: -24, right: 24, bottom: moon ? -9 : -4.5, top: moon ? 17 : 13.5, near: 37, far: 86 });
    sh.camera.updateProjectionMatrix(); light.updateMatrixWorld(); refreshShadow();
  }

  let shown = -1;
  function paint(v) {
    for (const k in C) key(k, v, C[k].value);
    const set = v * 2, a = SUN.dir.y - 0.34 * smooth(0, 1, set);                     // it sinks behind the ridge
    uSunV.value.set(SUN.dir.x, a, SUN.dir.z).normalize(); uSunAir.value.set(SUN.dir.x, Math.max(a, 0.09), SUN.dir.z).normalize();
    uRisen.value = 1 - smooth(0.05, 0.3, v); uNight.value = smooth(0.55, 0.95, v); star.visible = uNight.value > 0.01;
    uShaft.value = 1 - smooth(0.02, 0.28, v); shaft.visible = halo.visible = uShaft.value > 0.01;
    uDens.value = 0.0095 + 0.0085 * v;
    aim(v > 0.5);
    if (isMoon) { light.color.setRGB(0.55, 0.72, 1.0); light.intensity = 0.62 * smooth(0.55, 1, v); }
    else { light.color.setRGB(1.0, 0.70 - 0.25 * set, 0.40 - 0.25 * set); light.intensity = 9 * (1 - smooth(0.02, 0.28, v)); }
    up.color.copy(C.sky.value); up.groundColor.copy(C.earth.value);
    up.intensity = 1 + (3.4 * smooth(0.2, 0.5, v) - 1.8 * smooth(0.55, 1, v)) * (1 - smooth(0, 0.5, WINTER.v));            // bare ground at night gives nothing back: the sky has to
    along.color.copy(C.front.value); along.groundColor.copy(C.back.value);
    along.position.copy(isMoon ? CITY_DIR : SUN.dir);
    // for anyone who shades by hand: the sun's colour, gone by dusk, and the air
    SUN.color.value.setRGB(1, 0.8 - 0.2 * set, 0.52 - 0.3 * set).multiplyScalar(1 - smooth(0.02, 0.28, v));
    SUN.haze.value.copy(C.haze.value);
    renderer.toneMappingExposure = 1 + 0.15 * smooth(0.5, 1, v);
  }

  const eye = new THREE.Vector3(); let frame = 0, clock = 0, late = 0, lay = 0;
  paint(LOOK.v); shown = LOOK.v;
  return {
    group,
    update(dt) {
      if (Math.abs(LOOK.v - shown) > 1e-4) { shown = LOOK.v; paint(shown); dirty = 0.4; }
      else if (Math.abs(WINTER.v - lay) > 0.02) { lay = WINTER.v; paint(LOOK.v); dirty = 0.4; }
      else if (dirty > 0 && (dirty -= dt) <= 0) refreshShadow();      // settled: once more, for whatever snow moved
      if (frame < 4) { frame++; refreshShadow(); }
      clock += dt; if (late < 2 && clock > (late ? 6 : 1.5)) { late++; refreshShadow(); }
      if (halo.visible) { camera.getWorldPosition(eye); halo.position.copy(eye).addScaledVector(SUN.dir, 9.5); halo.lookAt(eye); }
    },
    debug: { refreshShadow, light, up, along, C, KEYS, MOON_DIR, repaint: () => paint(LOOK.v) },
  };
}
