// WINTER: everything that falls, the lantern night, and the ground's memory of
// your feet. Afternoon has a few leaves, dust in the sun and two knots of
// gnats. The lantern night has snow, and strings of lights in the real trees.
import * as THREE from 'three';
import { rng, groundHeight, TREES, wind, windNode, WIND, uTime, LOOK, WINTER, SUN, TIER } from './field.js?v=5';
const { Fn, If, attribute, uniform, varying, texture, texture3D, float, vec2, vec3, vec4, sin, cos, fract, abs, min, max, mix, smoothstep,
  length, normalize, cross, dot, pow, exp, clamp, uv, positionGeometry, normalGeometry, cameraPosition, positionWorld, normalWorld, fwidth } = THREE.TSL;

const ss = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const lum = c => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;

// ------------------------------------------------------------ THE STRINGS
const AMBER = [1.0, 0.40, 0.07], HONEY = [1.0, 0.50, 0.13], ROSE = [1.0, 0.25, 0.27], TEAL = [0.10, 0.70, 0.60], VIOLET = [0.50, 0.30, 1.0];
// [tree near (x,z), tree near (x,z), paper every m, bulb every m, accent]
const PLAN = [
  [-7.2, -5.6, -1.7, -8.6, 2.1, 0.62, AMBER],      // across the hero view
  [-1.7, -8.6, 2.5, -7.6, 0, 0.56, TEAL],
  [4.4, -7.8, 8.3, -5.9, 2.0, 0.60, ROSE],        // the gate over the path
  [4.4, -7.8, 8.8, -9.7, 1.6, 0, AMBER],          // and down it, side to side
  [8.8, -9.7, 4.9, -14.2, 2.1, 0.7, TEAL],
  [4.9, -14.2, 9.6, -16.1, 1.8, 0, ROSE],
  [9.6, -16.1, 5.9, -17.1, 0, 0.6, VIOLET],
  [5.9, -17.1, 11.7, -19.3, 2.2, 0.8, AMBER],
  [11.7, -19.3, 5.8, -21.8, 2.4, 0, TEAL],
  [5.8, -21.8, 11.1, -24.2, 2.6, 0, AMBER],
  [8.3, -5.9, 9.4, -3.0, 0, 0.58, VIOLET],
  [0.75, -12.5, 2.9, -16.6, 0, 0.7, AMBER],       // a few, far back
  [2.9, -16.6, 4.4, -18.8, 0, 0.7, AMBER],
  [-7.2, -5.6, -6.0, 4.8, 3.3, 0.72, VIOLET],     // round behind the chair
  [-6.0, 4.8, 4.1, 7.5, 3.4, 0.72, TEAL],
  [4.1, 7.5, 13.2, 3.1, 3.2, 0.8, ROSE],
  [9.4, -3.0, 13.2, 3.1, 3.6, 0.7, AMBER],
];
const treeAt = (x, z) => TREES.reduce((b, t) => Math.hypot(t.x - x, t.z - z) < Math.hypot(b.x - x, b.z - z) ? t : b);
// where a trunk's centre is, h metres up
function trunkAt(t, h) { const s = Math.sin(t.lean) * h; return [t.x + Math.cos(t.dir) * s, t.y + h, t.z + Math.sin(t.dir) * s]; }

const STRINGS = [], LAMPS = [];                    // LAMPS: every light, big and small
export const LANTERNS = [];                        // the paper ones: { x, y, z, color, r }
{
  const rnd = rng(77), hang = new Map();
  const hook = t => { if (!hang.has(t)) hang.set(t, 3.3 + rnd() * 0.7); return hang.get(t) + (rnd() - 0.5) * 0.16; };
  for (const [ax, az, bx, bz, paper, bulb, accent] of PLAN) {
    const A = treeAt(ax, az), B = treeAt(bx, bz), a = trunkAt(A, hook(A)), b = trunkAt(B, hook(B));
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), sag = 0.10 * L * (0.8 + rnd() * 0.5) + 0.05;
    const S = { A, B, a, b, L, sag, mx: (a[0] + b[0]) / 2, mz: (a[2] + b[2]) / 2, ph: rnd() * 6.283,
      at: u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u] };
    STRINGS.push(S);
    const taken = [];
    const put = (u, big, color, size) => {
      const p = S.at(u), tall = big && rnd() < 0.3;
      const lamp = { big, S, u, p, color, size, tall, seed: rnd(), drop: big ? size * 1.34 * (tall ? 1.32 : 1) : 0.06 };
      LAMPS.push(lamp);
      if (big) LANTERNS.push(lamp.out = { x: p[0], y: p[1] - lamp.drop, z: p[2], color, r: size });
    };
    if (paper) { const n = Math.max(1, Math.round(L / paper) - 1), odd = (rnd() * n) | 0;
      for (let i = 0; i < n; i++) { const u = (i + 1 + (rnd() - 0.5) * 0.3) / (n + 1); taken.push(u);
        put(u, true, i === odd && (n > 1 || accent === ROSE) ? accent : (rnd() < 0.5 ? AMBER : HONEY), 0.165 + rnd() * 0.085); } }
    if (bulb) { const n = Math.floor((L - 0.7) / bulb), off = (rnd() * 5) | 0;
      for (let i = 0; i <= n; i++) { const u = (0.4 + i * bulb + (rnd() - 0.5) * 0.06) / L;
        if (u > 0.97 || taken.some(k => Math.abs(k - u) * L < 0.3)) continue;
        put(u, false, (i + off) % 5 === 0 ? accent : ((i + off) % 5 === 2 ? HONEY : AMBER), 0.031 + rnd() * 0.004); } }
  }
}

// trees.js bows its trunks a little off the line in field.js. Measure the bark
// that is really there, and tie each string to that.
function tie(scene) {
  const bark = []; scene.traverse(o => { if (o.isMesh && /^bark/.test(o.name)) bark.push(o.geometry.attributes.position.array); });
  if (!bark.length) return;
  const find = (t, e) => { let n = 0, sy = 0, sx = 0, sz = 0, yy = 0, xy = 0, zy = 0; const got = [];
    for (const p of bark) for (let i = 0; i < p.length; i += 3) { const y = p[i + 1] - e[1]; if (y < -1.4 || y > 1.4) continue;
      const x = p[i] - e[0], z = p[i + 2] - e[2]; if (x * x + z * z > (t.r + 0.2) ** 2) continue;
      got.push(x, y, z); n++; sy += y; sx += x; sz += z; yy += y * y; xy += x * y; zy += z * y; }
    if (n < 12) return;
    const q = n * yy - sy * sy || 1, bx = (n * xy - sx * sy) / q, bz = (n * zy - sz * sy) / q, ax = (sx - bx * sy) / n, az = (sz - bz * sy) / n;
    let R = 0; for (let i = 0; i < got.length; i += 3) R += Math.hypot(got[i] - ax - bx * got[i + 1], got[i + 2] - az - bz * got[i + 1]);
    e[0] += ax; e[2] += az; e.R = R / n; };
  for (const S of STRINGS) { find(S.A, S.a); find(S.B, S.b); }
  for (const l of LAMPS) { l.p = l.S.at(l.u); if (l.out) Object.assign(l.out, { x: l.p[0], y: l.p[1] - l.drop, z: l.p[2] }); }
}

// ------------------------------------------------------------ THE LIGHT THEY GIVE
// Baked once into two small volumes: how much light, and from where. One or
// two fetches per pixel however many lanterns there are.
const VOL = { x0: -13, z0: -28, y0: -1.6, w: 30, d: 39, h: 7.2, nx: 80, ny: 18, nz: 104, top: 9 };
function bakeLight() {
  const { nx, ny, nz } = VOL, N = nx * ny * nz, E = new Float32Array(N * 3), D = new Float32Array(N * 3);
  const sx = VOL.w / nx, sy = VOL.h / ny, sz = VOL.d / nz, R = 7;
  for (const l of LAMPS) {
    const lx = l.p[0], ly = l.p[1] - l.drop, lz = l.p[2], c = l.color, k = lum(c), I = (l.big ? 9.5 * (l.size / 0.2) : 0.7) * (c[2] > 0.5 ? 0.55 : 1);
    // a small light needs only a small box
    const r = l.big ? R : 3.2, lo = (v, v0, s) => Math.max(0, Math.floor((v - r - v0) / s)), hi = (v, v0, s, n) => Math.min(n - 1, Math.ceil((v + r - v0) / s));
    for (let k3 = lo(lz, VOL.z0, sz), z1 = hi(lz, VOL.z0, sz, nz); k3 <= z1; k3++)
      for (let j = lo(ly, VOL.y0, sy), y1 = hi(ly, VOL.y0, sy, ny); j <= y1; j++)
        for (let i = lo(lx, VOL.x0, sx), x1 = hi(lx, VOL.x0, sx, nx); i <= x1; i++) {
          const dx = lx - (VOL.x0 + (i + 0.5) * sx), dy = ly - (VOL.y0 + (j + 0.5) * sy), dz = lz - (VOL.z0 + (k3 + 0.5) * sz);
          const d2 = dx * dx + dy * dy + dz * dz; if (d2 > r * r) continue;
          const f = 1 - d2 / (r * r), e = I * f * f / (d2 + 0.3), q = (k3 * ny + j) * nx + i, d = Math.sqrt(d2) + 1e-3;
          E[q * 3] += e * c[0]; E[q * 3 + 1] += e * c[1]; E[q * 3 + 2] += e * c[2];
          const w = e * k / d; D[q * 3] += dx * w; D[q * 3 + 1] += dy * w; D[q * 3 + 2] += dz * w;
        }
  }
  const A = new Uint8Array(N * 4), B = new Uint8Array(N * 4), b8 = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let q = 0; q < N; q++) {
    const w = E[q * 3] * 0.3 + E[q * 3 + 1] * 0.55 + E[q * 3 + 2] * 0.15 + 1e-6;
    for (let c = 0; c < 3; c++) { A[q * 4 + c] = b8(Math.sqrt(E[q * 3 + c] / VOL.top)); B[q * 4 + c] = b8(D[q * 3 + c] / w * 0.5 + 0.5); }
    A[q * 4 + 3] = B[q * 4 + 3] = 255;
  }
  return [A, B].map(d => { const t = new THREE.Data3DTexture(d, nx, ny, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; });
}
const [volE, volD] = bakeLight();
const volUV = p => vec3(p.x.sub(VOL.x0).div(VOL.w), p.y.sub(VOL.y0).div(VOL.h), p.z.sub(VOL.z0).div(VOL.d));
const inVol = q => { const e = q.sub(0.5).abs(); return smoothstep(0.46, 0.5, max(e.x, max(e.y, e.z))).oneMinus(); };
// The lamps come on late in the change, and breathe as a gust goes by.
const uPower = uniform(0);
const breathe = (x, z) => windNode(x, z).mul(0.42).add(0.80).add(sin(uTime.mul(0.7).add(x.mul(0.5)).sub(z.mul(0.35))).mul(0.05));
const fieldAt = p => { const e = texture3D(volE, volUV(p)).level(0).rgb; return e.mul(e).mul(VOL.top); };

// Light from the lanterns at a point, ready to multiply by an albedo and add as
// emissive. Leave the normal out for thin things (grass, twigs, flakes).
// Anything lit by three.js lights already gets this from the light below.
export function lanternLight(p, n = null, breath = breathe(p.x, p.z)) {
  return Fn(() => {
    const out = vec3(0).toVar();
    If(uPower.greaterThan(0.002), () => {
      const e = fieldAt(p).mul(inVol(volUV(p))).mul(uPower).mul(breath);
      out.assign(n ? e.mul(dot(n, texture3D(volD, volUV(p)).level(0).xyz.mul(2).sub(1)).mul(0.85).add(0.15).max(0)) : e.mul(0.5));
    });
    return out.div(Math.PI);
  })();
}
// One light object for the whole lot, so every lit material in the wood
// receives the lanterns with nothing to wire up.
class LanternField extends THREE.Light { constructor() { super(0xffffff, 1); this.type = 'LanternField'; this.isLanternField = true; } }
class LanternFieldNode extends THREE.AnalyticLightNode {
  static get type() { return 'LanternFieldNode'; }
  // the breathing is slow across space, so once a vertex will do
  setup(builder) { builder.context.irradiance.addAssign(lanternLight(positionWorld, normalWorld, varying(breathe(positionWorld.x, positionWorld.z))).mul(Math.PI).mul(this.colorNode)); }
}
LanternField.registerNode(LanternFieldNode);

// ------------------------------------------------------------ LAMPS, CABLE, HALOS
// How far a string is pushed at u along it. The cable and what hangs on it share this.
const W2 = vec3(WIND.dx, 0, WIND.dz);
const push = B => { const w = windNode(B.x, B.y); return w.mul(0.16).add(sin(uTime.mul(1.15).add(B.w)).mul(w).mul(0.05)).mul(B.z); };
const uGrow = uniform(0);
// each comes on in its own time
const lampOn = smoothstep(attribute('iC', 'vec4').w.mul(0.6), attribute('iC', 'vec4').w.mul(0.6).add(0.4), uPower);
const grown = seed => smoothstep(seed.mul(0.5), seed.mul(0.5).add(0.5), uGrow);

function lathe(profile, seg, zone) {              // profile: [r, y, v?], outside from top to bottom
  const pos = [], nor = [], uvs = [], zon = [], idx = [], n = profile.length;
  for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
    const a = j / seg * 6.283185, [r, y, v = i / (n - 1)] = profile[i], p = profile[Math.max(0, i - 1)], q = profile[Math.min(n - 1, i + 1)];
    let nr = -(q[1] - p[1]), ny = q[0] - p[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
    pos.push(Math.cos(a) * r, y, Math.sin(a) * r); nor.push(Math.cos(a) * nr, ny, Math.sin(a) * nr); uvs.push(j / seg, v); zon.push(zone);
    if (i < n - 1 && j < seg) { const k = i * (seg + 1) + j; idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); }
  }
  return { pos, nor, uvs, zon, idx };
}
function join(list) {
  const g = new THREE.InstancedBufferGeometry(), o = { pos: [], nor: [], uvs: [], zon: [], idx: [] };
  for (const p of list) { const base = o.pos.length / 3; for (const k of ['pos', 'nor', 'uvs', 'zon']) o[k].push(...p[k]); o.idx.push(...p.idx.map(i => i + base)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uvs, 2)); g.setAttribute('zone', new THREE.Float32BufferAttribute(o.zon, 1)); g.setIndex(o.idx);
  return g;
}
// Unit lantern: hangs from y = 0, radius 1 at the belly. Top to bottom.
function paperGeo() {
  const seg = 14, ribs = 8, rows = ribs * 2, prof = [];
  for (let i = 0; i <= rows; i++) { const v = i / rows, a = (0.085 + v * 0.83) * Math.PI;
    prof.push([Math.pow(Math.sin(a), 0.72) * (i % 2 ? 0.985 : 1.012), -1.34 + Math.cos(a) * 0.92, v]); }
  const r0 = prof[0][0], y0 = prof[0][1], r1 = prof[rows][0], y1 = prof[rows][1];
  return join([
    lathe(prof, seg, 0),
    lathe([[r0 * 1.03, y0 - 0.02], [r0 * 1.06, y0 + 0.05], [r0 * 0.9, y0 + 0.06], [0.06, y0 + 0.08], [0.030, y0 + 0.12], [0.022, -0.02], [0.045, 0.0], [0.045, 0.05], [0.001, 0.06]].reverse(), 10, 1),
    lathe([[r0 * 1.30, y0 - 0.045], [r0 * 1.22, y0 + 0.035], [r0 * 0.95, y0 + 0.105], [r0 * 0.5, y0 + 0.135], [0.001, y0 + 0.14]].reverse(), 14, 2),
    lathe([[r1 * 0.86, y1 + 0.03], [r1 * 1.06, y1 + 0.02], [r1 * 1.05, y1 - 0.05], [r1 * 0.86, y1 - 0.05], [r1 * 0.84, y1 + 0.02]], 14, 1),
    lathe([[r1 * 0.86, y1 + 0.02], [0.001, y1 + 0.05]], 14, 3),         // the lit inside, seen from below
  ]);
}
function bulbGeo() {                               // pear glass, radius 1, under a black socket
  const prof = [[0.42, -0.95], [0.5, -1.15], [0.78, -1.5], [0.97, -1.95], [1, -2.3], [0.9, -2.72], [0.62, -3.05], [0.3, -3.2], [0.001, -3.24]];
  // on a headset there are a hundred of these, 3 cm wide and metres off
  if (TIER.name === 'quest') return join([lathe([prof[0], prof[2], prof[4], prof[6], prof[8]], 6, 0), lathe([[0.12, 0.3], [0.5, 0.0], [0.5, -0.95], [0.40, -1.1]], 5, 1), lathe([[0.50, 0.06], [0.001, 0.40]].reverse(), 5, 2)]);
  return join([lathe(prof, 7, 0),
    lathe([[0.12, 0.3], [0.44, 0.1], [0.5, -0.1], [0.5, -0.95], [0.40, -1.1]], 5, 1),
    lathe([[0.50, 0.06], [0.42, 0.26], [0.2, 0.38], [0.001, 0.40]].reverse(), 5, 2)]);
}
const inst = (g, name, arr, n) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(arr), n));
function hangers(g, lamps) {
  inst(g, 'iA', lamps.flatMap(l => [...l.p, l.size]), 4);
  inst(g, 'iB', lamps.flatMap(l => [l.S.mx, l.S.mz, Math.sin(Math.PI * l.u), l.S.ph]), 4);
  inst(g, 'iC', lamps.flatMap(l => [...l.color, l.seed]), 4);
  inst(g, 'iD', lamps.flatMap(l => [l.tall ? 0.78 : 1, l.tall ? 1.32 : (l.big ? 0.98 + l.seed * 0.14 : 1), l.drop, l.big ? 1 : 0]), 4);
  g.instanceCount = lamps.length; return g;
}
const iA = attribute('iA', 'vec4'), iB = attribute('iB', 'vec4'), iC = attribute('iC', 'vec4'), iD = attribute('iD', 'vec4');
const ambient = SUN.haze.mul(0.10).add(vec3(0.012, 0.016, 0.028));

function paperTexture() {                          // long mulberry fibres, r = density
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = rng(5);
  x.fillStyle = '#c4c4c4'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) { const px = r() * 256, py = r() * 256, a = r() * 6.28, l = 8 + r() * 34, s = r() < 0.5 ? 255 : 110;
    x.strokeStyle = `rgba(${s},${s},${s},${0.08 + r() * 0.2})`; x.lineWidth = 0.6 + r() * 1.1;
    for (const ox of [-256, 0, 256]) { x.beginPath(); x.moveTo(px + ox, py);
      x.quadraticCurveTo(px + ox + Math.cos(a) * l * 0.5 + r() * 8, py + Math.sin(a) * l * 0.5, px + ox + Math.cos(a + 0.4) * l, py + Math.sin(a + 0.4) * l); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// Hanging things lean with the push of their own string, about their hook.
const hangPos = () => { const g = grown(iC.w), tilt = push(iB).mul(1.1).add(sin(uTime.mul(1.9).add(iC.w.mul(40))).mul(0.02));
  const l = positionGeometry.mul(vec3(iD.x, iD.y, iD.x)).mul(iA.w).mul(g);
  return iA.xyz.add(l).add(W2.mul(push(iB).sub(l.y.mul(tilt)))); };

function lampMaterial(big) {
  const m = new THREE.MeshBasicNodeMaterial();
  m.positionNode = hangPos();
  const n = varying(normalGeometry), v = varying(cameraPosition.sub(hangPos())), zone = varying(attribute('zone', 'float'));
  const col = varying(iC.xyz), on = varying(breathe(iB.x, iB.y).mul(lampOn)), seed = varying(iC.w), wp = varying(hangPos());
  const tex = big ? texture(paperTexture(), vec2(uv().x.mul(2).add(seed.mul(7)), uv().y.mul(0.8).add(seed.mul(3)))).r : null;
  m.colorNode = Fn(() => {
    const N = normalize(n), V = normalize(v), f = clamp(dot(N, V), 0, 1), out = vec3(0).toVar();
    If(zone.lessThan(0.5), () => {
      if (big) {
        // light through paper: hot where the bulb is behind it, deep at the edges, a wire at every rib
        const y = uv().y, k = y.mul(13), w = fwidth(k).mul(1.2).add(0.09);
        const wire = smoothstep(0, w, abs(fract(k.add(0.5)).sub(0.5))).oneMinus().mul(float(0.42).div(w.mul(4).add(0.64)));
        const hot = pow(f, 3).mul(exp(y.sub(0.60).pow(2).mul(-9))), fibre = tex.sub(0.77).mul(1.5).add(1);
        const deep = col.mul(col).mul(0.20).add(col.mul(0.05)), body = col.mul(col.mul(0.6).add(0.4)).mul(0.46), warm = mix(col, vec3(1, 0.72, 0.38), 0.45);
        const lit = mix(deep, body, smoothstep(0, 0.9, f)).mul(mix(0.55, 1, smoothstep(0, 0.6, y))).add(warm.mul(hot).mul(0.85)).mul(fibre);
        out.assign(mix(col, vec3(0.8), 0.6).mul(ambient.add(SUN.haze.mul(0.5))).mul(N.y.mul(0.4).add(0.8)).add(lit.mul(on).mul(1.25)).mul(wire.oneMinus()));
      } else {
        // coloured glass with a hot thread in the middle, thicker and deeper at the rim
        const core = pow(f, 9), rim = pow(f.oneMinus(), 3);
        const glint = pow(max(dot(N, normalize(V.add(vec3(0.3, 0.9, 0.2)))), 0), 40);
        out.assign(col.mul(ambient).mul(0.7).add(col.mul(float(0.42).sub(rim.mul(0.30))).add(mix(col, vec3(1, 0.7, 0.35), 0.5).mul(core).mul(2.6)).mul(on)).add(glint.mul(ambient).mul(1.5)));
      }
    }).ElseIf(zone.lessThan(1.5), () => { out.assign(vec3(0.05, 0.045, 0.04).mul(ambient).mul(4).add(col.mul(on).mul(rimLight(f)).mul(0.05))); })
      .ElseIf(zone.lessThan(2.5), () => {          // a cap of snow, lit through from below at its edge
        out.assign(vec3(0.85, 0.9, 1).mul(ambient.mul(1.5).add(fieldAt(wp).mul(0.007).mul(uPower))).add(col.mul(on).mul(N.y.oneMinus().clamp(0, 1)).mul(0.22)));
      }).Else(() => { out.assign(mix(col, vec3(1, 0.86, 0.6), 0.6).mul(on).mul(smoothstep(0, 1, uv().y).mul(1.6).add(0.4))); });
    return out;
  })();
  return m;
}
const rimLight = f => f.oneMinus().mul(0.8).add(0.4);

function cableGeo() {
  const pos = [], nor = [], B = [], idx = [], v = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const run = (pts, S, us) => { const SID = us ? 4 : 3, base = pos.length / 3;
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); side.crossVectors(v, Y).normalize(); up.crossVectors(side, v);
      for (let k = 0; k < SID; k++) { const q = (k + 0.5) / SID * 6.283; pos.push(...p); nor.push(side.x * Math.cos(q) + up.x * Math.sin(q), side.y * Math.cos(q) + up.y * Math.sin(q), side.z * Math.cos(q) + up.z * Math.sin(q));
        B.push(S.mx, S.mz, us ? Math.sin(Math.PI * us[i]) : 0, S.ph);
        if (i < pts.length - 1) { const c = base + i * SID + k, d = base + i * SID + (k + 1) % SID; idx.push(c, c + SID, d, d, c + SID, d + SID); } } }); };
  for (const S of STRINGS) {
    const n = Math.max(8, Math.round(S.L / 0.28)), us = Array.from({ length: n + 1 }, (_, i) => i / n);
    run(us.map(S.at), S, us);
    // three turns round each trunk, so it is tied on and not stuck in
    for (const [t, e] of [[S.A, S.a], [S.B, S.b]]) { const pts = [], R = (e.R ?? t.r * 0.94) * 1.03 + 0.009;
      for (let i = 0; i <= 22; i++) { const q = i / 22 * 6.283 * 2.1; pts.push([e[0] + Math.cos(q) * R, e[1] - 0.02 + i * 0.0019 + Math.sin(q * 0.5) * 0.008, e[2] + Math.sin(q) * R]); }
      run(pts, S, null); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('iB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(idx); return g;
}
function cableMaterial() {
  const m = new THREE.MeshBasicNodeMaterial(), at = positionGeometry.add(W2.mul(push(iB)));
  // never thinner than about half a pixel, or it crawls
  const R = max(0.0036, length(cameraPosition.sub(at)).mul(0.00045)).mul(smoothstep(0.05, 0.6, uGrow));
  m.positionNode = at.add(normalGeometry.mul(R));
  const top = smoothstep(0.2, 0.7, varying(normalGeometry.y));
  m.colorNode = mix(vec3(0.03, 0.028, 0.026).mul(ambient.mul(4)), vec3(0.85, 0.9, 1).mul(ambient.mul(1.4)), top).add(varying(fieldAt(at)).mul(uPower).mul(mix(0.0015, 0.018, top)));
  return m;
}
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const ADD = { transparent: true, depthWrite: false, fog: false };
function haloMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ ...ADD, blending: THREE.AdditiveBlending });
  const c = iA.xyz.add(W2.mul(push(iB).mul(1.15))).sub(vec3(0, iD.z, 0)), to = cameraPosition.sub(c), d = length(to), f = to.div(d);
  const right = normalize(cross(vec3(0, 1, 0), f)), up = cross(f, right), R = mix(0.20, iA.w.mul(5.6), iD.w);
  m.positionNode = c.add(f.mul(iA.w.mul(1.1).min(d.mul(0.3)))).add(right.mul(positionGeometry.x).add(up.mul(positionGeometry.y)).mul(R));
  const near = smoothstep(0.3, 1.6, d), col = varying(iC.xyz.mul(breathe(iB.x, iB.y)).mul(lampOn).mul(near).mul(exp(d.mul(-0.018))).mul(mix(0.34, 0.26, iD.w)));
  const q = varying(positionGeometry.xy);
  m.colorNode = Fn(() => { const k = length(q).oneMinus().max(0); return col.mul(k.pow(2.6).mul(0.55).add(k.pow(7).mul(0.9))); })();
  return m;
}

// ------------------------------------------------------------ FALLING
const DAY = { leaf: 30, gnat: 64, mote: 520 }, NDAY = DAY.leaf + DAY.gnat + DAY.mote;
const FLAKES = Math.round(4200 * TIER.density);
const uCam = uniform(new THREE.Vector3()), uDrift = uniform(new THREE.Vector3()), uDay = uniform(1), uNight = uniform(0);
function fallingGeo() {
  const g = quad(), r = rng(11), n = Math.max(FLAKES, NDAY), A = new Float32Array(n * 4), K = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    A.set([r(), r(), r(), r()], i * 4);
    const kind = i < DAY.leaf ? 2 : i < DAY.leaf + DAY.gnat ? 1 : 0, layer = r();
    K.set([kind, layer < 0.13 ? 0 : layer < 0.45 ? 1 : 2, r(), r()], i * 4);
  }
  inst(g, 'aR', A, 4); inst(g, 'aK', K, 4); return g;
}
// A flake beside a lantern is lit, but never as bright as the lantern.
const glowOn = p => { const e = fieldAt(p).mul(inVol(volUV(p))).mul(uPower).mul(breathe(p.x, p.z)).mul(0.34); return e.div(e.add(1)); };
function fallingMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ ...ADD, side: THREE.DoubleSide });
  // premultiplied: snow and leaves cover, dust only adds
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  const aR = attribute('aR', 'vec4'), aK = attribute('aK', 'vec4'), sun = uniform(SUN.dir);
  const vC = THREE.TSL.varyingProperty('vec4', 'vFall'), vS = THREE.TSL.varyingProperty('vec2', 'vShape');
  m.positionNode = Fn(() => {
    const t = uTime, pos = vec3(0).toVar(), size = float(0).toVar(), ph = aK.z.mul(6.283), corner = positionGeometry.xy;
    const right = vec3(1, 0, 0).toVar(), up = vec3(0, 1, 0).toVar(), faced = float(1).toVar();
    // wrapped round the head; k fades it out before it jumps to the other side
    const wrap = (p, box) => fract(p.sub(uCam).div(box)).sub(0.5);
    const edge = q => { const e = abs(q); return smoothstep(0.40, 0.5, max(e.x, max(e.y, e.z))).oneMinus(); };
    const c = vec4(0).toVar();
    If(uNight.greaterThan(0.001), () => {
      const near = aK.y.lessThan(0.5), mid = aK.y.lessThan(1.5);
      const box = near.select(vec3(5, 4, 5), mid.select(vec3(13, 8, 13), vec3(34, 13, 34)));
      const sp = aK.w.mul(0.32).add(0.42), turn = t.mul(aK.w.mul(0.7).add(0.5)).add(ph);
      const p = aR.xyz.mul(box).add(uDrift.mul(aK.z.mul(0.35).add(0.75))).add(vec3(sin(turn).mul(0.10), sp.mul(t).negate(), cos(turn.mul(0.83)).mul(0.10)));
      const q = wrap(p, box).toVar(); q.y.addAssign(0);
      pos.assign(uCam.add(q.mul(box)).add(vec3(0, near.select(0, mid.select(1, 2.6)), 0)));
      pos.addAssign(W2.mul(windNode(pos.x, pos.z).mul(0.5)));
      const d = length(pos.sub(uCam)), s = near.select(0.0050, mid.select(0.0095, 0.0200)).mul(aR.w.mul(0.9).add(0.55)).mul(uNight);
      size.assign(max(s, d.mul(0.0013)));
      const a = edge(q).mul(smoothstep(0.42, 1.3, d)).mul(clamp(s.div(size).pow(2), 0.12, 1)).mul(uNight).mul(near.select(0.7, 0.95));
      size.mulAssign(smoothstep(0.35, 0.5, d));
      c.assign(vec4(vec3(0.98, 0.94, 0.86).mul(ambient.mul(7.5)).add(glowOn(pos)), a));
    }).ElseIf(aK.x.greaterThan(1.5), () => {       // a leaf: rocks, tips over, slides on the wind
      const box = vec3(17, 10, 17), sp = aK.w.mul(0.3).add(0.55), rock = sin(t.mul(aK.w.mul(0.8).add(1.3)).add(ph));
      const p = aR.xyz.mul(box).add(uDrift.mul(1.3)).add(vec3(cos(ph).mul(rock).mul(0.32), sp.mul(t).negate().add(rock.mul(rock).mul(0.12)), sin(ph).mul(rock).mul(0.32)));
      const q = wrap(p, box); pos.assign(uCam.add(q.mul(box)).add(vec3(0, 1.5, 0))); pos.addAssign(W2.mul(windNode(pos.x, pos.z).mul(0.8)));
      const yaw = ph.add(t.mul(aK.w.sub(0.5).mul(1.6))), tip = rock.mul(0.9).add(aR.w);
      right.assign(vec3(cos(yaw), 0, sin(yaw))); up.assign(vec3(sin(yaw).negate().mul(cos(tip)), sin(tip), cos(yaw).mul(cos(tip)))); faced.assign(0);
      const d = length(pos.sub(uCam)), N = cross(right, up), through = abs(dot(N, sun));
      size.assign(aR.w.mul(0.012).add(0.020).mul(uDay).mul(smoothstep(0.5, 1.1, d)));
      const tint = mix(vec3(0.50, 0.27, 0.06), vec3(0.62, 0.42, 0.10), aK.w);
      c.assign(vec4(tint.mul(SUN.haze.mul(0.45).add(SUN.color.mul(through).mul(0.9))), edge(q).mul(uDay)));
    }).Else(() => {
      const d = float(1).toVar(), a = float(1).toVar(), s = float(0.0022).toVar();
      If(aK.x.greaterThan(0.5), () => {            // gnats: two knots dancing up and down where the sun gets in
        const two = aR.w.greaterThan(0.5), o = two.select(vec3(1.1, 1.75, -5.2), vec3(-2.6, 1.25, -6.6)), w = t.mul(aK.w.mul(1.1).add(1.1));
        const bob = sin(w.mul(1.7).add(ph)), wx = windNode(o.x, o.z);
        pos.assign(o.add(vec3(sin(w.add(ph.mul(3))).mul(aR.x.mul(0.34).add(0.08)), bob.mul(aR.y.mul(0.30).add(0.12)).add(sin(t.mul(0.4)).mul(0.1)), cos(w.mul(0.83).add(ph.mul(2))).mul(aR.z.mul(0.34).add(0.08)))).add(W2.mul(wx.mul(0.7))));
        s.assign(0.0042); a.assign(1.3);
      }).Else(() => {                              // dust, lit only where a gap in the trees lets a beam through
        const box = vec3(11, 5, 11), p = aR.xyz.mul(box).add(uDrift.mul(0.35)).add(vec3(sin(t.mul(0.23).add(ph)).mul(0.3), sin(t.mul(0.17).add(ph.mul(2))).mul(0.25).sub(t.mul(0.02)), cos(t.mul(0.2).add(ph)).mul(0.3)));
        const q = wrap(p, box); pos.assign(uCam.add(q.mul(box)).add(vec3(0, 0.6, 0)));
        const x = pos.x.sub(pos.z.mul(-0.06)), beam = sin(x.mul(2.3)).mul(sin(x.mul(1.37).add(1.1))).mul(0.5).add(0.5);
        a.assign(edge(q).mul(smoothstep(0.35, 0.75, beam)).mul(smoothstep(0.35, 1.0, length(pos.sub(uCam)))));
      });
      d.assign(length(pos.sub(uCam))); size.assign(max(s, d.mul(0.0014)));
      const fwd = pow(max(dot(pos.sub(uCam).div(d), sun), 0), 6);
      c.assign(vec4(SUN.color.mul(fwd.mul(3.4).add(0.05)).mul(a).mul(clamp(s.div(size).pow(2), 0.2, 1)).mul(uDay), 0));
      size.mulAssign(smoothstep(0.35, 0.6, d));
    });
    If(faced.greaterThan(0.5), () => { const f = normalize(uCam.sub(pos)); right.assign(normalize(cross(vec3(0, 1, 0), f))); up.assign(cross(f, right)); });
    vC.assign(c); vS.assign(vec2(faced, ph));
    return pos.add(right.mul(corner.x).add(up.mul(corner.y)).mul(size));
  })();
  const out = Fn(() => {
    const q = varying(positionGeometry.xy), r = length(q);
    const f0 = clamp(r.mul(sin(q.x.mul(3.2).add(vS.y)).mul(q.y).mul(0.10).add(1)).oneMinus(), 0, 1), flake = f0.mul(f0).mul(float(3).sub(f0.mul(2)));
    // a small birch leaf: broad below, drawn to a point, a pale midrib
    const y = q.y.mul(0.5).add(0.5), w = y.mul(3.1).sin().mul(y.oneMinus().mul(0.55).add(0.42)).mul(0.86), ax = abs(q.x), aa = fwidth(ax).add(0.02);
    const leaf = smoothstep(w.sub(aa), w.add(aa), ax).oneMinus(), rib = smoothstep(0.02, 0.09, ax).mul(0.35).add(0.65);
    const shape = mix(leaf, flake, vS.x), a = vC.a.mul(shape), cover = max(vC.a, 0);
    // dust carries its brightness in rgb with no cover
    const rgb = vC.rgb.mul(mix(rib, 1, vS.x)).mul(cover.greaterThan(0).select(a, shape));
    return vec4(rgb, a);
  })();
  m.colorNode = out.rgb; m.opacityNode = out.a;
  return m;
}

// ------------------------------------------------------------ TRACKS
// 512² over the 12 m round the seat. r = how far it is pressed in, g = the rim
// thrown up beside it. A plain byte texture: nothing here touches a render
// target, so it cannot disturb an XR frame. Uploads at most ten times a second,
// and only when something changed.
const TN = 512, TSIZE = 12, field = new Uint8Array(TN * TN * 2), box = { x0: TN, x1: -1, z0: TN, z1: -1 };
const trackTex = new THREE.DataTexture(field, TN, TN, THREE.RGFormat); trackTex.minFilter = trackTex.magFilter = THREE.LinearFilter; trackTex.needsUpdate = true;
let dirty = false;
// angle: which way the foot points, 0 = −z, + turns left. r: half its length. depth 0..1.
export function press(x, z, angle = 0, r = 0.145, depth = 1) {
  const s = TN / TSIZE, cx = (x + TSIZE / 2) * s, cz = (z + TSIZE / 2) * s, R = r * 1.9 * s, ca = Math.cos(angle), sa = Math.sin(angle);
  const x0 = Math.max(2, Math.floor(cx - R)), x1 = Math.min(TN - 3, Math.ceil(cx + R)), z0 = Math.max(2, Math.floor(cz - R)), z1 = Math.min(TN - 3, Math.ceil(cz + R));
  if (x1 < x0 || z1 < z0) return;
  for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
    const wx = (i + 0.5 - cx) / s / r, wz = (j + 0.5 - cz) / s / r, u = wx * ca - wz * sa, v = -(wx * sa + wz * ca);   // v runs heel to toe
    // sole and heel, two rounded lobes with a waist between
    const sole = Math.hypot(u / 0.42, (v - 0.36) / 0.66), heel = Math.hypot(u / 0.36, (v + 0.62) / 0.40), waist = Math.hypot(u / 0.31, (v + 0.12) / 0.5), k = Math.min(sole, heel, waist);
    const q = (j * TN + i) * 2, down = (1 - ss(0.50, 1.32, k)) * depth * 255, rim = ss(1.05, 1.4, k) * (1 - ss(1.45, 2.05, k)) * depth * 150;
    if (down > field[q]) field[q] = down;
    field[q + 1] = Math.max(0, Math.max(field[q + 1], rim) - down);
  }
  box.x0 = Math.min(box.x0, x0); box.x1 = Math.max(box.x1, x1); box.z0 = Math.min(box.z0, z0); box.z1 = Math.max(box.z1, z1); dirty = true;
}
function heal(k) {                                 // k bytes off everything pressed; the box shrinks as it empties
  let a = TN, b = -1, c = TN, d = -1;
  for (let j = box.z0; j <= box.z1; j++) for (let i = box.x0; i <= box.x1; i++) {
    const q = (j * TN + i) * 2, v = field[q], w = field[q + 1]; if (!v && !w) continue;
    field[q] = v > k ? v - k : 0; field[q + 1] = w > k ? w - k : 0;
    if (i < a) a = i; if (i > b) b = i; if (j < c) c = j; if (j > d) d = j;
  }
  box.x0 = a; box.x1 = b; box.z0 = c; box.z1 = d; dirty = true;
}

// ------------------------------------------------------------
export async function create({ scene, camera }) {
  const group = new THREE.Group(), night = new THREE.Group(); group.name = 'winter'; group.add(night);
  const add = (g, m, order, to = night) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.matrixAutoUpdate = false; to.add(o); return o; };
  tie(scene);
  const big = LAMPS.filter(l => l.big), small = LAMPS.filter(l => !l.big);
  add(hangers(paperGeo(), big), lampMaterial(true), 0);
  add(hangers(bulbGeo(), small), lampMaterial(false), 0);
  add(cableGeo(), cableMaterial(), 0);
  add(hangers(quad(), LAMPS), haloMaterial(), 8);
  const fall = add(fallingGeo(), fallingMaterial(), 9, group);
  scene.add(group, new LanternField());

  try { const { TRACKS } = await import('./ground.js?v=5'); if (TRACKS?.tex) { TRACKS.tex.value = trackTex; TRACKS.u.value = 1; } } catch { /* no ground yet: the prints wait here */ }

  // Whoever walks leaves prints: left, right, a stride apart.
  const last = new THREE.Vector3(NaN), here = new THREE.Vector3(); let foot = 1, owed = 0, since = 0, frames = 0;
  function walk() {
    const dx = here.x - last.x, dz = here.z - last.z, d = Math.hypot(dx, dz);
    if (!(d < 1.6)) { last.copy(here); return; }    // first frame, or a teleport
    if (d < 0.62) return;
    const a = Math.atan2(-dx, -dz), ox = Math.cos(a) * 0.11 * foot, oz = -Math.sin(a) * 0.11 * foot;
    press(here.x + ox, here.z + oz, a - foot * 0.10, 0.145, 0.95); foot = -foot; last.copy(here);
  }
  return { group,
    update(dt, t) {
      const v = LOOK.v, s = WINTER.v;
      uGrow.value = ss(0.25, 0.62, v); uPower.value = ss(0.38, 0.95, v); uDay.value = (1 - ss(0.05, 0.38, v)) * (1 - ss(0.05, 0.38, s)); uNight.value = ss(0.40, 0.85, s);
      // drawn for the first frames even by day, so nothing compiles mid-change
      night.visible = uGrow.value > 0 || frames++ < 3;
      fall.geometry.instanceCount = s > 0.40 ? FLAKES : s < 0.38 ? NDAY : 0;
      here.setFromMatrixPosition(camera.matrixWorld); uCam.value.copy(here);
      // the gust you are standing in carries what falls; summed here so it never jumps back
      const w = wind(here.x, here.z, t) * dt; uDrift.value.x += WIND.dx * w * 1.15; uDrift.value.z += WIND.dz * w * 1.15;
      walk();
      if (box.x1 >= 0) { owed += dt * 255 / (55 + 365 * ss(0.3, 0.8, s)); if (owed >= 4) { heal(owed | 0); owed %= 1; } }   // moss 55 s, snow 7 min
      since += dt; if (dirty && since > 0.1) { trackTex.needsUpdate = true; dirty = false; since = 0; }
    },
    debug: { press, trackTex, field, STRINGS, LAMPS, volE, volD, counts: { paper: big.length, bulbs: small.length, flakes: FLAKES, strings: STRINGS.length } } };
}
