// THE SKY over the cove. A dome drawn in one shader: the gradient, a bank of
// cumulus standing along the horizon, two thin decks drifting overhead for
// anybody lying back in the chair, the sun, and after it the stars.
//
// skyColour() is the same sky without the fine parts, for the sea to reflect.
import * as THREE from 'three';
import { C, U, rng, noise } from './shade.js?v=4';
import { roof, veil, bow, flash, uHead } from './weather.js?v=1';
const { uv, vec2, vec3, vec4, float, texture, positionWorld, positionGeometry, cameraPosition, attribute, varying,
  mix, smoothstep, exp, sin, min, max, dot, cross, normalize, fract, screenCoordinate, Fn, If, uniform } = THREE.TSL;

const DOME_R = 380;
const SUN_U = Math.atan2(0.34, 0.93) / (Math.PI * 2);         // where round the circle the sun stands, always
const MASS = 0.13;                                                // turns the banks, so that the sun has a gap to go down in
const BANK_TOP = 0.62;                                          // the bank reaches this far up, as a slope (y over the ground)

// ---- the clouds, drawn once on the GPU -----------------------------------------
// bank: R density, G how much low sun reaches it, B how much light from above, A fine wisps.
// deck: R scraps, G their light, B fibres.  Both tile round the circle.
function bake(renderer, quest) {
  const rnd = rng(77), made = [];
  const lattice = (w, h) => { const d = new Uint8Array(w * h * 4); for (let i = 0; i < d.length; i++) d[i] = rnd() * 256;
    const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; made.push(t); return [w, h, t]; };
  const oct = ([w, h, t], p, ch) => { const q = p.mul(vec2(w, h)), i = q.floor(), f = q.sub(i), u = f.mul(f).mul(float(3).sub(f.mul(2))); return texture(t, i.add(u).add(0.5).div(vec2(w, h))).level(0)[ch]; };
  const fbm = (set, from, n, p, ch, gain = 0.52) => { let s = float(0), a = 0.5, w = 0; for (let k = 0; k < n; k++) { s = s.add(oct(set[from + k], p, ch).mul(a)); w += a; a *= gain; } return s.div(w); };
  const puff = (set, from, n, p, ch, gain = 0.5) => { let s = float(0), a = 0.5, w = 0; for (let k = 0; k < n; k++) { s = s.add(oct(set[from + k], p, ch).mul(2).sub(1).abs().oneMinus().mul(a)); w += a; a *= gain; } return s.div(w); };
  const target = (w, h) => new THREE.RenderTarget(w, h, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const run = (node, rt) => { const m = new THREE.NodeMaterial(), q = new THREE.QuadMesh(m); m.fragmentNode = node; const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(was); m.dispose(); };
  const mips = (rt, wrapT) => { rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter; rt.texture.anisotropy = 4; if (!wrapT) rt.texture.wrapT = THREE.ClampToEdgeWrapping; };

  // --- the bank. Eleven times wider than tall, so its lattices are too.
  const wide = [[12, 1], [23, 2], [46, 4], [91, 8], [182, 16], [364, 32], [728, 64]].map(([w, h]) => lattice(w, h));
  const W = quest ? 3072 : 4096, H = quest ? 384 : 512, raw = target(W, H), bank = target(W, H), ASP = 2 * Math.PI / BANK_TOP;
  // Round heads, small ones on big ones: that is the whole look of a cumulus.
  // `cells` is how many go round the circle, so they are as wide as they are tall.
  const heads = (p, cells, set) => { const q = p.mul(vec2(cells, cells / ASP)), i = q.floor(), f = q.sub(i); let near = float(9);
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const c = i.add(vec2(x, y)), r = texture(set[2], vec2(c.x.mod(cells), c.y).add(0.5).div(vec2(set[0], set[1]))).level(0), v = vec2(x, y).add(r.rg.mul(0.8).add(0.1)).sub(f); near = min(near, dot(v, v).mul(r.b.mul(0.7).add(0.75))); }
    return near.min(1).oneMinus(); };
  // the heaps they are piled into: domes on one flat floor
  const heap = (x, cells, set, row, odds) => { const q = x.mul(cells), i = q.floor(), f = q.sub(i); let top = float(0);
    for (let k = -1; k <= 1; k++) { const r = texture(set[2], vec2(i.add(k).mod(cells).add(0.5).div(set[0]), (row + 0.5) / set[1])).level(0), u = float(k).add(r.r.mul(0.6).add(0.2)).sub(f).div(r.g.mul(0.40).add(0.58)); top = max(top, u.mul(u).oneMinus().max(0).pow(1.25).mul(r.b.mul(0.6).add(0.4)).mul(smoothstep(odds, odds + 0.12, r.a))); }
    return top; };
  run(Fn(() => {
    const p = uv().toVar(), warp = vec2(fbm(wide, 2, 4, p, 'r'), fbm(wide, 2, 4, p, 'g')).sub(0.5).toVar();
    const q = p.add(vec2(warp.x.mul(0.22 / ASP), warp.y.mul(0.15))).toVar(), x = p.x.add(MASS).add(warp.x.mul(0.30 / ASP)).add(1).fract();
    const tall = max(heap(x, 11, wide[2], 1, 0.50).mul(0.50).add(heap(x, 41, wide[3], 5, 0.30).mul(0.09)), max(heap(x, 27, wide[3], 2, 0.45).mul(0.27).add(heap(x, 83, wide[5], 5, 0.30).mul(0.05)), heap(x, 64, wide[4], 3, 0.40).mul(0.12))).toVar();
    const body = heads(q, 31, wide[4]).mul(0.46).add(heads(q, 73, wide[5]).mul(0.29)).add(heads(q, 173, wide[5]).mul(0.16)).add(heads(q, 409, wide[6]).mul(0.09)).toVar();
    const y = p.y.sub(0.085), rise = y.div(tall.max(0.02)), d = rise.oneMinus().add(body.sub(0.52).mul(float(0.13).div(tall.max(0.05)).add(0.75)));
    const foot = smoothstep(-0.004, 0.018, y.add(warp.y.mul(0.02)));
    const dens = smoothstep(-0.02, 0.20, d).mul(foot).mul(smoothstep(0.02, 0.06, tall)).mul(smoothstep(1.0, 0.9, p.y));
    // a second, further, flatter bank behind the first
    const far = smoothstep(0.50, 0.66, fbm(wide, 2, 5, p.mul(vec2(1, 3.4)).add(vec2(0, 0.21)), 'g')).mul(smoothstep(0.02, 0.06, p.y)).mul(smoothstep(0.30, 0.12, p.y));
    return vec4(dens, far, body.mul(0.8).add(d.clamp(0, 1.4).mul(0.14)), 1);
  })(), raw);
  mips(bank, false);
  run(Fn(() => {
    const p = uv().toVar(), here = texture(raw.texture, p).toVar();
    const across = fract(float(SUN_U).sub(p.x).add(0.5)).sub(0.5).mul(ASP).toVar(), toSun = normalize(vec2(across, float(0.24).sub(p.y).add(across.abs().mul(0.12))));
    let low = float(0), high = float(0);
    for (let k = 1; k <= 12; k++) {
      const s = 0.010 * k * (1 + k * 0.10);
      low = low.add(texture(raw.texture, p.add(vec2(toSun.x.div(ASP), toSun.y).mul(s))).level(0).r);
      high = high.add(texture(raw.texture, p.add(vec2(toSun.x.mul(0.25).div(ASP), 0.97).mul(s))).level(0).r);
    }
    // every billow has a lit face and a dark one, at three sizes
    const face = (dir) => { let f = float(0); for (const [s, w] of [[0.008, 0.16], [0.022, 0.30], [0.060, 0.54]]) f = f.add(smoothstep(-0.11, 0.11, here.b.sub(texture(raw.texture, p.add(vec2(dir.x.div(ASP), dir.y).mul(s))).level(0).b)).mul(w)); return f; };
    return vec4(here.r, exp(low.mul(-0.17)).mul(0.60).add(face(toSun).mul(0.62)).sub(0.10).clamp(), exp(high.mul(-0.15)).mul(0.62).add(face(vec2(toSun.x.mul(0.3), 0.95)).mul(0.55)).sub(0.08).clamp(), here.g);
  })(), bank);

  // --- the deck, on a flat ceiling
  const N = 1024, square = [4, 8, 16, 32, 64, 128, 256].map(n => lattice(n, n)), fibre = [[3, 24], [6, 48], [12, 96], [24, 192], [48, 384]].map(([w, h]) => lattice(w, h));
  const raw2 = target(N, N), deck = target(N, N);
  run(Fn(() => {
    const p = uv().toVar(), warp = vec2(fbm(square, 0, 4, p, 'r'), fbm(square, 0, 4, p, 'g')).sub(0.5).toVar();
    const field = fbm(square, 0, 3, p.add(warp.mul(0.10)), 'b'), body = puff(square, 2, 5, p.add(warp.mul(0.10)), 'a', 0.55);
    const scrap = smoothstep(0.62, 0.82, field.mul(0.62).add(body.mul(0.42)));
    const q = p.add(vec2(warp.x.mul(0.10), warp.y.mul(0.085)));
    const comb = fbm(fibre, 0, 5, q, 'r', 0.66), patch = fbm(square, 0, 4, p.add(warp.mul(0.2)).add(0.37), 'g');
    return vec4(scrap, 1, smoothstep(0.50, 0.86, comb.mul(0.50).add(patch.mul(0.56))), 1);
  })(), raw2);
  mips(deck, true);
  run(Fn(() => {
    const p = uv().toVar(), here = texture(raw2.texture, p).toVar(), d = vec2(0.343, 0.939);
    let od = float(0); for (let k = 1; k <= 10; k++) od = od.add(texture(raw2.texture, p.add(d.mul(k * 0.0042))).level(0).r);
    return vec4(here.r, exp(od.mul(-0.33)), here.b, 1);
  })(), deck);
  raw.dispose(); raw2.dispose(); made.forEach(t => t.dispose());
  return { bank: bank.texture, deck: deck.texture };
}

// ---- the sky itself ----------------------------------------------------------------
const TEX = { bank: null, deck: null };
const sunward = d => max(dot(d, U.sun), 0);
export function skyBase(d, e) {
  const s = sunward(d).toVar(), s4 = s.mul(s).mul(s).mul(s).toVar(), s32 = s4.pow(8).toVar();
  const side = smoothstep(-0.45, 1.0, dot(d, U.air)).pow(1.5);
  const hor = mix(C.cool, C.warm, side.mul(exp(e.mul(-3.6))));
  return mix(C.zen, hor, exp(e.mul(-3.2))).add(C.glow.mul(s4.mul(0.06).add(s32.mul(0.24))));
}
const bankUV = (d, e) => {
  const w = d.xz.normalize(), ang = w.x.atan(w.y).div(Math.PI * 2).add(U.time.mul(0.000035));
  return vec2(ang, e.div(d.xz.length().max(0.05)).div(BANK_TOP));
};
const cloudLight = (t, sd) => {
  const l = mix(t.g, t.b, C.zen.b.mul(0.9).clamp()).mul(0.55).add(t.g.mul(t.b).mul(0.45));       // low sun from the side, high sun from above
  return mix(C.shade, C.lit, l).add(C.glow.mul(sd.pow(6)).mul(t.r.oneMinus().mul(0.55).add(0.10)));
};
// what the sea sees. `d` must point up.
export function skyColour(d, blur = 2) {
  const e = max(d.y, 0.0).toVar(), col = skyBase(d, e).toVar(), sd = sunward(d).toVar();
  const buv = bankUV(d, e).toVar(), b = texture(TEX.bank, buv).level(blur).toVar();
  const w = b.r.mul(smoothstep(1.0, 0.86, buv.y)).mul(0.92);
  return mix(col, cloudLight(b, sd), w).add(flash(d, b.r));
}
function skyNode() { return Fn(() => {
  const d = normalize(positionWorld.sub(cameraPosition)).toVar(), e = max(d.y, 0).toVar(), s = sunward(d).toVar();
  const col = skyBase(d, e).toVar(), s32 = s.pow(32).toVar(), s512 = s32.pow(16).toVar();
  col.addAssign(C.glow.mul(s512.mul(1.0).add(s512.pow(8).mul(3))));

  // the young moon, over where the sun went
  const M = new THREE.Vector3(0.62, 0.36, 0.86).normalize(), R = new THREE.Vector3(0, 1, 0).cross(M).negate().normalize(), Up = new THREE.Vector3().crossVectors(R, M).normalize();
  const m = vec2(dot(d, uniform(R)), dot(d, uniform(Up))).div(0.0125).toVar(), r = m.length().toVar(), z = max(float(1).sub(r.mul(r)), 0).sqrt();
  const phase = smoothstep(0.0, 0.5, dot(vec3(m, z), new THREE.Vector3(0.62, -0.60, -0.50).normalize()));
  const facing = smoothstep(0.9, 1, dot(d, uniform(M)));
  col.addAssign(vec3(1.5, 1.35, 1.05).mul(phase.add(0.012)).mul(smoothstep(1.04, 0.94, r)).mul(facing).mul(U.night));
  col.addAssign(vec3(0.5, 0.5, 0.62).mul(max(dot(d, uniform(M)), 0).pow(900)).mul(0.14).mul(U.night));

  // the thin decks overhead, moved by the wind
  const p = d.xz.div(e.add(0.17)).toVar(), drift = vec2(0.6, 0.8).mul(U.time);
  const lo = texture(TEX.deck, p.mul(0.40).sub(drift.mul(0.00075)).add(vec2(0.20, 0.55))).toVar();
  const hi = texture(TEX.deck, p.mul(0.26).sub(drift.mul(0.00028)).add(vec2(0.55, 0.12))).b;
  const fade = smoothstep(0.10, 0.30, e).toVar();
  col.assign(mix(col, mix(C.shade, C.lit, 0.72).add(C.glow.mul(s32).mul(0.5)), hi.mul(fade).mul(mix(0.62, 0.30, U.night))));
  col.assign(mix(col, mix(C.shade, C.lit, lo.g).add(C.glow.mul(s.pow(6)).mul(lo.r.oneMinus()).mul(0.4)), lo.r.mul(fade).mul(0.88)));

  // the disc, then the banks over it
  col.addAssign(C.disc.mul(smoothstep(0.99984, 0.99992, dot(d, U.sun))));
  const buv = bankUV(d, e).toVar(), b = texture(TEX.bank, buv).toVar(), top = smoothstep(1.0, 0.9, buv.y);
  const farCol = mix(skyBase(d, e), mix(C.shade, C.lit, 0.55), 0.55).add(C.glow.mul(s.pow(12)).mul(0.35));
  col.assign(mix(col, farCol, b.a.mul(top).mul(0.75)));
  const near = cloudLight(b, s).toVar();
  near.assign(mix(near, skyBase(d, e), exp(e.mul(-16)).mul(0.62)));                      // the foot of the bank is lost in haze
  col.assign(mix(col, near, b.r.mul(top)));
  col.addAssign(C.glow.mul(s512).mul(0.55));                                             // and the sun still burns through

  col.addAssign(flash(d, b.r.mul(top)));
  // the shower: its cloud, ragged underneath, and the water hanging from it
  If(uHead.greaterThan(-900), () => { const rag = noise(p.mul(0.23).add(U.time.mul(0.0012))).toVar(), n = rag.r.mul(0.65).add(noise(p.mul(0.71).sub(U.time.mul(0.002))).g.mul(0.35)).toVar();
    const over = roof(cameraPosition.xz.add(d.xz.mul(float(66).div(e.add(0.05)))), n).mul(smoothstep(0.02, 0.10, e)).toVar();
    col.assign(mix(col, mix(C.shade.mul(0.62), C.shade.add(C.cool).mul(0.58), smoothstep(0.25, 0.75, n)), over.mul(0.96)));
    const hang = veil(cameraPosition.xz.add(d.xz.normalize().mul(340))).mul(exp(e.mul(-5.5))).toVar(); col.assign(mix(col, C.haze.mul(0.36).add(C.shade.mul(0.52)), hang.mul(0.92))); });
    col.addAssign(bow(d, U.air).mul(C.warm.add(C.lit).mul(0.30)).mul(smoothstep(-0.01, 0.10, e)));

  // below the horizon: the far sea's own haze, so there is never a seam
  col.assign(mix(col, C.haze.add(C.inscat.mul(s.pow(8)).mul(0.45)), smoothstep(0.004, -0.006, d.y)));
  const grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5);
  return col.mul(grain.mul(0.03).add(1));
})(); }

function stars(n) {
  const list = [], rnd = rng(1122);
  for (let i = 0; i < n; i++) { const y = 0.06 + 0.94 * rnd(), q = rnd() * 6.283, r = Math.sqrt(1 - y * y);
    list.push([new THREE.Vector3(Math.cos(q) * r, y, Math.sin(q) * r), i < 26 ? 0.3 + 2.2 * rnd() : 2.6 + 2.3 * Math.pow(rnd(), 0.6), rnd()]); }
  const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  const A = new Float32Array(n * 4), B = new Float32Array(n * 2);
  list.forEach(([v, mag, warm], i) => { A.set([v.x, v.y, v.z, Math.pow(10, -0.4 * (mag - 2))], i * 4); B.set([warm, rnd() * 6.283], i * 2); });
  g.setAttribute('aStar', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(B, 2)); g.instanceCount = n;
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const S = attribute('aStar', 'vec4'), T = attribute('aTint', 'vec2'), dir = S.xyz, lum = S.w, side = normalize(cross(dir, vec3(0.02, 0.05, 1))), up = cross(side, dir);
  mat.positionNode = cameraPosition.add(dir.mul(DOME_R - 6)).add(side.mul(positionGeometry.x).add(up.mul(positionGeometry.y)).mul(lum.pow(0.22).mul(0.0021 * DOME_R)));
  // hidden by the same banks the dome draws, and by the afterglow low in the west
  const seen = texture(TEX.bank, bankUV(dir, dir.y)).level(2).r.mul(smoothstep(1.0, 0.9, bankUV(dir, dir.y).y)).oneMinus()
    .mul(smoothstep(0.05, 0.40, dir.y)).mul(smoothstep(0.98, 0.55, dot(dir, U.air)));
  const twinkle = sin(U.time.mul(T.y.mul(0.35).add(1.6)).add(T.y.mul(40))).mul(mix(0.30, 0.10, dir.y)).add(1);
  mat.colorNode = Fn(() => { const k = max(float(1).sub(uv().sub(0.5).mul(2).length()), 0);
    return mix(vec3(0.72, 0.84, 1.15), vec3(1.15, 0.86, 0.62), varying(T.x)).mul(k.mul(k).mul(k)).mul(varying(lum.pow(0.42).mul(2.3).mul(twinkle).mul(seen))).mul(U.night); })();
  return new THREE.Mesh(g, mat);
}

// ---- the far coast: headlands going away into the haze ---------------------------------
function coast(floorY) {
  const rnd = rng(31), P = [], N = [], K = [], idx = [];
  const wave = (seed) => { const r = rng(seed), a = Array.from({ length: 9 }, (_, i) => [2 + i * 1.7, r() * 7, 1 / (1.4 + i * 0.75)]); return x => a.reduce((s, [f, p, w]) => s + Math.sin(x * f * 3 + p) * w, 0) / 3; };
  // [bearing from the sun, half width in radians, distance, height, seed, haze]
  for (const [az, half, R, top, seed] of [[0.62, 0.40, 300, 34, 5, 0], [0.98, 0.42, 235, 46, 9, 0], [-0.17, 0.055, 330, 7.5, 21, 0], [-1.35, 0.34, 330, 17, 14, 0], [2.6, 0.5, 340, 20, 17, 0]]) {
    const n = 96, m = 7, base = P.length / 3, f = wave(seed), g = wave(seed + 50), a0 = SUN_U * Math.PI * 2 + az;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const u = i / n * 2 - 1, v = j / m, edge = Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.2), 0.8);
      const h = top * edge * (0.72 + 0.34 * f(u * 1.3)) * (seed === 9 ? 0.55 + 0.45 * smoothN(-1, 0.6, u) : 1);
      // it leans back as it rises, with gullies cut down the face
      const gully = (g(u * 5 + v * 0.35) + 0.5 * g(u * 13 + v)) * (1 - v) * v * 4, rr = R + v * top * 0.8 + gully * top * 0.10 + (rnd() - 0.5) * 0.6, a = a0 + u * half;
      P.push(Math.sin(a) * rr, floorY - 0.6 + Math.max(0, h) * Math.pow(v, 0.8), Math.cos(a) * rr); K.push(v + 0.12 * g(u * 9 + 3));
      if (i < n && j < m) { const q = base + i * (m + 1) + j; idx.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aUp', new THREE.Float32BufferAttribute(K, 1)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
  mat.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)).toVar(), Nw = normalize(attributeNormal()).toVar(), up = attribute('aUp', 'float');
    const n = Nw.mul(dot(Nw, d).sign().negate()).toVar(), sl = max(dot(n, U.air), 0);
    const rock = mix(vec3(0.20, 0.15, 0.11), vec3(0.10, 0.13, 0.06), smoothstep(0.25, 0.75, up));
    const lit = rock.mul(C.sun.mul(sl).mul(0.32).add(C.up.mul(0.30)).add(C.front.mul(max(dot(n, U.air), 0)).mul(0.2)));
    const dist = positionWorld.sub(cameraPosition).length(), s = sunward(d);
    const air = C.haze.add(C.inscat.mul(s.pow(6).mul(0.55))), thick = smoothstep(150, 420, dist).mul(0.42).add(0.40).add(exp(positionWorld.y.sub(floorY).max(0).mul(-0.16)).mul(0.22));
    return mix(mix(lit, air, thick.min(0.95)), C.haze.mul(0.36).add(C.shade.mul(0.52)), veil(positionWorld.xz).mul(0.95));
  })();
  return new THREE.Mesh(geo, mat);
}
const smoothN = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const attributeNormal = () => attribute('normal', 'vec3');

export function createSky({ scene, renderer, quest, floorY }) {
  Object.assign(TEX, bake(renderer, quest));
  const group = new THREE.Group(); group.name = 'sky'; scene.add(group);
  const add = (m, order) => { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.raycast = () => {}; m.renderOrder = order; group.add(m); return m; };
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }); mat.colorNode = skyNode();
  add(new THREE.Mesh(new THREE.SphereGeometry(DOME_R, 48, 24), mat), 900);       // last of the opaque: only fills what is open
  add(coast(floorY), 0);
  const star = add(stars(quest ? 420 : 900), -20);
  return { group, TEX, update() { star.visible = U.night.value > 0.01; } };
}
