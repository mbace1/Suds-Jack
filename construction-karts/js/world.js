// The place: a hill cut into sheets of corrugated card, a road laid on it, and
// everything a kid would stand along it. Built once from the track's numbers,
// so a corner that moves in tracks.js moves its walls, its trees and its lamps.
import { THREE, U, M as MAT, paper, Batch, S, xf, lin, shade, mulberry } from './gfx.js?v=2';
import { THEMES, lightAt } from './themes.js?v=2';
import { F, height, project } from './track.js?v=2';

const SHEET = 1.25;                                  // one layer of card
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j); return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g; };

// ---- how high is the ground? ---------------------------------------------
function field(T) {
  const R = T.main, step = T.closed ? 3 : 4, pad = T.closed ? 66 : 74;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const r of T.ribs) for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.x[i]); x1 = Math.max(x1, r.x[i]); z0 = Math.min(z0, r.z[i]); z1 = Math.max(z1, r.z[i]); }
  x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
  const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1, N = nx * nz;
  const H = new Float32Array(N), D = new Float32Array(N).fill(99), Y = new Float32Array(N), P = new Float32Array(N), C = new Float32Array(N).fill(1e6), TH = new Uint8Array(N);
  const splat = (x, z, rad, f) => { const a = Math.max(0, Math.ceil((x - rad - x0) / step)), b = Math.min(nx - 1, Math.floor((x + rad - x0) / step)), c = Math.max(0, Math.ceil((z - rad - z0) / step)), d = Math.min(nz - 1, Math.floor((z + rad - z0) / step)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f(j * nx + i, Math.hypot(x0 + i * step - x, z0 + j * step - z)); };
  const low = R.y.map((_, i) => { let y = 1e9; for (let k = -4; k <= 4; k++) y = Math.min(y, R.y[R.wrap(i + k)]); return y; }); // the ground stays under the lips
  for (let i = 0; i < R.n; i++) {
    const lim = R.half[i] + R.sh[i], fl = R.flags[i], deep = fl & F.GLIDE && fl & F.GAP ? 17 : fl & F.GAP ? 11 : fl & F.BRIDGE ? 7 : 0;
    splat(R.x[i], R.z[i], 58, (k, h) => {
      const d = h - lim; if (d < D[k]) { D[k] = d; Y[k] = low[i]; TH[k] = R.theme[i]; }
      if (deep) P[k] = Math.max(P[k], deep * sm(1 - d / (deep * 2.2))); if (fl & F.WATER && d < 1.5) P[k] = Math.max(P[k], 2.6);
    });
  }
  for (const r of T.ribs.slice(1)) for (let i = 0; i < r.n; i++) splat(r.x[i], r.z[i], r.half[i] + r.sh[i] + 5, (k) => { C[k] = Math.min(C[k], r.y[i] - 2.2); });
  const far = []; for (let i = 0; i < R.n; i += 14) far.push([R.x[i], R.z[i], R.y[i], R.theme[i]]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = x0 + i * step, z = z0 + j * step; let w = 0, y = 0, best = 1e9, th = TH[k];
    for (const q of far) { const dx = q[0] - x, dz = q[1] - z, dd = dx * dx + dz * dz; if (dd > 90000) continue; const a = 1 / (dd * dd + 4e5); w += a; y += a * q[2]; if (dd < best) { best = dd; if (D[k] > 50) th = q[3]; } }
    TH[k] = th; y /= w || 1; const A = THEMES[th].amp, d = D[k];
    const n = vn(x / 46 + 9, z / 46) * 0.7 + vn(x / 19, z / 19 + 4) * 0.3, edge = Math.min(1, Math.min(i, nx - 1 - i, j, nz - 1 - j) * step / 34);
    let h = y - 1.5 + (n - 0.32) * A * 2.1 * sm(d / 34) * (0.35 + 0.65 * edge);
    if (d < 16) h = Y[k] - 0.4 + (h - Y[k] + 0.4) * sm((d - 1.5) / 14.5);
    H[k] = Math.min(h - P[k], C[k]); if (d < 3.4) H[k] = Math.min(H[k], Y[k] - 0.4);
  }
  const base = Math.min(...[H.reduce((a, b) => Math.min(a, b), 1e9)]) - 3;
  const read = (A, x, z) => { const u = Math.max(0, Math.min(nx - 1.001, (x - x0) / step)), v = Math.max(0, Math.min(nz - 1.001, (z - z0) / step)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * nx + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + nx] * (1 - f) + A[k + nx + 1] * f) * g; };
  return {
    H, D, P, TH, nx, nz, x0, z0, x1: x0 + (nx - 1) * step, z1: z0 + (nz - 1) * step, step, base: Math.floor(base / SHEET) * SHEET,
    y: (x, z) => Math.floor(read(H, x, z) / SHEET) * SHEET, dist: (x, z) => read(D, x, z), pit: (x, z) => read(P, x, z), theme: (x, z) => { const i = Math.round((x - x0) / step), j = Math.round((z - z0) / step); return TH[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))]; },
  };
}

function terrain(B, fd) {
  const { H, TH, nx, nz, x0, z0, step } = fd, V = [0, 1, 2].map(() => [0, 0, 0, 0]);
  const top = (t, L) => { const q = THEMES[t], g = ((L * 7) % 5 + 5) % 5; return g < (t === 2 ? 4 : 2) ? [q.grass[(L % 3 + 3) % 3], MAT.FELT] : [q.tops[(L % 4 + 4) % 4], t === 0 || t === 2 ? MAT.PACK : MAT.CARD]; };
  const at = (a, b, y) => { const t = (y - a[3]) / (b[3] - a[3]); return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]; };
  const lay = (a, b, c, th) => {
    const lo = Math.floor(Math.min(a[3], b[3], c[3]) / SHEET), hi = Math.floor(Math.max(a[3], b[3], c[3]) / SHEET), wall = shade(THEMES[th].wall, 1);
    for (let L = lo; L <= hi; L++) {
      const y = L * SHEET, [cl, mt] = top(th, L), s = [a, b, c], up = s.map((q) => q[3] >= y), n = up[0] + up[1] + up[2], f = (q) => [q[0], y, q[2]];
      if (L === lo || n === 3) { B.tri(f(a), f(b), f(c), cl, mt); continue; }
      const o = n === 1 ? up.indexOf(true) : up.indexOf(false), p = s[o], q = s[(o + 1) % 3], r = s[(o + 2) % 3], pq = at(p, q, y), pr = at(p, r, y), dn = (v) => [v[0], y - SHEET, v[2]];
      if (n === 1) { B.tri(f(p), pq, pr, cl, mt); B.quad(pq, dn(pq), dn(pr), pr, wall, MAT.FLUTE); }
      else { B.tri(pq, f(q), f(r), cl, mt); B.tri(pq, f(r), pr, cl, mt); B.quad(pr, dn(pr), dn(pq), pq, wall, MAT.FLUTE); }
    }
  };
  const vert = (o, i, j) => { const k = j * nx + i; o[0] = x0 + i * step; o[2] = z0 + j * step; o[3] = H[k]; return o; };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = vert([], i, j), b = vert([], i, j + 1), c = vert([], i + 1, j + 1), d = vert([], i + 1, j), th = TH[j * nx + i];
    if ((i + j) & 1) { lay(a, b, c, th); lay(a, c, d, th); } else { lay(a, b, d, th); lay(b, c, d, th); }
  }
  // the sawn edge of the whole model
  const edge = (i0, j0, i1, j1) => { const a = vert([], i0, j0), b = vert([], i1, j1), y = Math.floor(Math.max(a[3], b[3]) / SHEET) * SHEET, w = THEMES[TH[j0 * nx + i0]].wall; B.quad([a[0], y, a[2]], [a[0], fd.base, a[2]], [b[0], fd.base, b[2]], [b[0], y, b[2]], w, MAT.FLUTE); };
  for (let i = 0; i < nx - 1; i++) { edge(i + 1, 0, i, 0); edge(i, nz - 1, i + 1, nz - 1); }
  for (let j = 0; j < nz - 1; j++) { edge(0, j, 0, j + 1); edge(nx - 1, j + 1, nx - 1, j); }
}

// ---- the road ------------------------------------------------------------
class Strip { constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.l = []; }
  v(p, n, c, a, l) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.a.push(...a); this.l.push(...l); }
  mesh(m, o = {}) { const g = new THREE.BufferGeometry(); for (const [k, q, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aux', this.a, 3], ['lane', this.l, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, s)); const x = new THREE.Mesh(g, m); x.receiveShadow = true; x.castShadow = !!o.cast; x.matrixAutoUpdate = false; return x; } }

export const roadMaterial = (T) => paper({
  key: 'road', road: true, uniforms: { uStart: { value: T.closed ? 0 : 62 }, uLen: { value: T.len } }, fhead: 'uniform float uStart,uLen;',
  frag: `
    float d=vLane.x, s=vLane.y; if(vLane.w>.5){
      float hf=vLane.z; float ln=1.-smoothstep(.1,.16,abs(abs(d)-(hf-1.5))); float da=(1.-smoothstep(.1,.15,abs(d)))*step(fract(s/7.),.46);
      float worn=.55+.45*vn(vec2(d*2.,s*.7)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.92,.84),clamp(ln+da,0.,1.)*worn*.8);
      float rub=vn(vec2(d*3.1,s*.035))*vn(vec2(d*9.,s*.08+7.)); diffuseColor.rgb*=1.-.42*smoothstep(.16,.5,rub);
      diffuseColor.rgb*=1.-.3*(1.-smoothstep(.02,.07,abs(fract(s/13.5)-.5)*13.5));
      float q=abs(s-uStart); q=min(q,abs(s-uLen-uStart)); if(q<2.4){ vec2 k=floor(vec2(d/1.2,(s-uStart+90.)/1.2)); diffuseColor.rgb=mod(k.x+k.y,2.)<.5?vec3(.03):vec3(.93); }
      float p=smoothstep(.4,.66,vn(vW.xz*.13)*.75+.25*vn(vW.xz*.5)); gWet=vAux.z*uWet*(.42+.58*p); diffuseColor.rgb*=1.-.5*gWet; }`,
  norm: 'if(gWet>.05){ vec2 rp=vec2(vn(vW.xz*7.+uTime*2.),vn(vW.zx*7.-uTime*2.))-.5; normal=normalize(normal+vec3(rp.x,0.,rp.y)*.05*gWet); }',
  out: `if(gWet>.05&&uRefl>.5){ vec3 V=normalize(vViewPosition); vec3 r=reflect(-V,normal); vec4 q=lookUp(-vViewPosition,r,h21(gl_FragCoord.xy+fract(uTime)*31.)); float fr=.05+.95*pow(1.-max(dot(V,normal),0.),4.); outgoingLight=mix(outgoingLight,q.rgb,q.a*gWet*clamp(fr*1.5+.1,0.,.8)); }`,
});
export const waterMaterial = (simT) => paper({
  key: 'water', road: true, wet: true, uniforms: { uSim: simT }, vhead: 'uniform float uSim;', fhead: 'uniform float uSim;', mat: { roughness: 0.2 },
  vert: `transformed.y+=.32*sin(position.x*.16+uSim*1.5)+.24*sin(position.z*.21-uSim*1.9);`,
  frag: `float wx=.0512*cos(vW.x*.16+uSim*1.5), wz=.0504*cos(vW.z*.21-uSim*1.9);
    float d=vLane.x,s=vLane.y,e=vLane.z-abs(d); float a=vn(vW.xz*.35+vec2(uSim*.5,0.)), b=vn(vW.xz*.8-vec2(0.,uSim*.7)); float h=.5+vW.y*0.+.8*(wx+wz)*5.;
    diffuseColor.rgb*=.62+.5*floor((a*.7+b*.3)*5.)/5.+.2*h; float fo=smoothstep(.62,.66,a*.6+b*.4+.09*sin(uSim+s*.2))*.55+smoothstep(1.1+a*1.3,.9+a*1.3,e); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,1.,1.),clamp(fo,0.,.9)); gWet=(1.-clamp(fo,0.,1.))*.92; gH=0.;`,
  norm: `{ vec3 wn=normalize(vec3(-.0512*cos(vW.x*.16+uSim*1.5)+.16*(vn(vW.xz*1.3+uSim)-.5),1.,-.0504*cos(vW.z*.21-uSim*1.9)+.16*(vn(vW.zx*1.3-uSim)-.5))); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`,
  out: `{ vec3 V=normalize(vViewPosition); vec3 r=reflect(-V,normal); vec4 q=lookUp(-vViewPosition,r,h21(gl_FragCoord.xy)); float fr=.06+.94*pow(1.-max(dot(V,normal),0.),4.); outgoingLight=mix(outgoingLight,q.rgb,q.a*gWet*clamp(fr*1.3,0.,.7)); }`,
});

export function buildWorld(T, o = {}) {
  const fd = field(T), rnd = mulberry(T.len | 0), group = new THREE.Group(), main = T.main, simT = { value: 0 };
  const mPaper = paper(), mRoad = roadMaterial(T), mWater = waterMaterial(simT), mBoth = paper({ side: THREE.DoubleSide });
  const B = new Batch(T.closed ? 90 : 130), lamps = [], stand = [], pieces = [];
  terrain(B, fd);

  // which other road (if any) runs through this point? decides where walls open
  const inside = (skip, x, z, pad = 0.4) => { for (let b = 0; b < T.ribs.length; b++) { if (b === skip) continue; const r = T.ribs[b], p = project(r, x, z, -1); if (!p[3] && Math.abs(p[2]) < r.half[p[0]] + r.sh[p[0]] - pad) return b; } return -1; };

  T.ribs.forEach((r, id) => {
    const parts = id ? { B: new Batch(400), road: new Strip(), water: null, both: new Batch(400) } : { B, road: new Strip(), water: new Strip(), both: new Batch(200) };
    const N = r.closed ? r.n : r.n - 1, kind = r.kind ?? 'road', hgt = (i, d) => height(T, r, i, 0, d, -1);
    const P = (i, d, up = 0) => { i = r.wrap(i); return [r.x[i] + r.rx[i] * d, hgt(i, d) + up, r.z[i] + r.rz[i] * d]; };
    const NN = (i) => { i = r.wrap(i); const b = r.bank[i], n = [-r.rx[i] * b, 1, -r.rz[i] * b], l = Math.hypot(...n); return n.map((q) => q / l); };
    let closedB = null;
    for (let i = 0; i < N; i++) {
      const j = r.wrap(i + 1), fl = r.flags[i], th = THEMES[r.theme[i]], s = i * r.ds, s2 = s + r.ds, X = parts.B;
      const h0 = r.half[i], h1 = r.half[j], l0 = h0 + r.sh[i], l1 = h1 + r.sh[j];
      if (!(fl & F.GAP)) {
        const n0 = NN(i), n1 = NN(j), stripe = th.kerb[(i >> 1) & 1], wet = r.theme[i] === 3 ? 1 : r.theme[i] === 1 ? 0.7 : 0;
        const q = (st, a0, a1, b0, b1, c, mt, em, gl, k) => { // a = left edge at i / j, b = right edge
          const [p0, p1, p2, p3] = [P(i, a0), P(j, a1), P(j, b1), P(i, b0)], A = [mt, em, gl], cl = typeof c === 'string' ? lin(c) : c;
          for (const [p, n, d, ss, hf] of [[p0, n0, a0, s, h0], [p2, n1, b1, s2, h1], [p1, n1, a1, s2, h1], [p0, n0, a0, s, h0], [p3, n0, b0, s, h0], [p2, n1, b1, s2, h1]]) st.v(p, n, cl, A, [d, ss, hf, k]);
        };
        if (fl & F.WATER) {
          for (const [a, b] of [[-1, -0.33], [-0.33, 0.33], [0.33, 1]]) q(parts.water, a * l0, a * l1, b * l0, b * l1, th.water, 5, 0, 0, l0);
          for (const [a, b] of [[-1, 1]]) X.quad(P(i, a * l0, -1.7), P(i, b * l0, -1.7), P(j, b * l1, -1.7), P(j, a * l1, -1.7), shade(th.water, 0.4), MAT.CARD);
        } else {
          const tar = kind === 'container' ? ['#c8472f', '#2f7fb8', '#d9a02a'][Math.floor(i / 8) % 3] : kind === 'girder' ? '#b9b2a6' : kind === 'pipe' ? '#8d9da5' : kind === 'rope' ? (i & 1 ? '#c79a62' : '#b48550')  : r.lip[i] ? (r.lip[i] & 1 ? '#ff7a1f' : '#fff1d6') : th.road, tm = kind === 'rope' ? MAT.WOOD : kind === 'road' && r.theme[i] === 2 ? MAT.PACK : MAT.CARD;
          const k0 = h0 - 0.75, k1 = h1 - 0.75, dirt = id ? tar : th.dirt;
          if (r.sh[i] > 0.4) { q(parts.road, -l0, -l1, -h0, -h1, dirt, tm === MAT.WOOD ? tm : MAT.PACK, 0, 0, 0); q(parts.road, h0, h1, l0, l1, dirt, tm === MAT.WOOD ? tm : MAT.PACK, 0, 0, 0); }
          q(parts.road, -h0, -h1, -k0, -k1, stripe, MAT.CARD, 0.05, 0.4, 0); q(parts.road, k0, k1, h0, h1, stripe, MAT.CARD, 0.05, 0.4, 0);
          q(parts.road, -k0, -k1, 0, 0, tar, tm, 0, id ? 0.3 : wet, id ? 0 : 1); q(parts.road, 0, 0, k0, k1, tar, tm, 0, id ? 0.3 : wet, id ? 0 : 1);
        }
        // the slab's own edge, and what holds it up
        const bridge = fl & F.BRIDGE, dep = kind === 'rope' ? 0.25 : bridge ? 1.0 : 3.2, wc = kind === 'container' ? '#8a3324' : kind === 'girder' ? '#d2452f' : th.wall, wm = kind === 'girder' ? MAT.CARD : kind === 'rope' ? MAT.WOOD : MAT.FLUTE;
        X.quad(P(i, -l0), P(i, -l0, -dep), P(j, -l1, -dep), P(j, -l1), wc, wm); X.quad(P(j, l1), P(j, l1, -dep), P(i, l0, -dep), P(i, l0), wc, wm);
        if (bridge) {
          X.quad(P(i, -l0, -dep), P(i, l0, -dep), P(j, l1, -dep), P(j, -l1, -dep), shade(wc, 0.7), wm);
          if (i % 9 === 4 && kind !== 'rope') { for (const d of [-l0 * 0.78, l0 * 0.78]) { const p = P(i, d, -dep), g = fd.y(p[0], p[2]); if (p[1] - g > 1 && inside(id, p[0], p[2], -1) < 0) { X.geo(S.box(), xf(p[0], g, p[2], 0.8, p[1] - g, 0.8, -Math.atan2(r.tz[i], r.tx[i])), kind === 'girder' ? '#d2452f' : '#b98a55', kind === 'girder' ? MAT.CARD : MAT.WOOD); } } }
          if (kind === 'girder' && i % 3 === 0) for (const sd of [-1, 1]) { const a = P(i, sd * l0, -1), b = P(r.wrap(i + 1), sd * l1, -2.6), c = P(r.wrap(i + 2), sd * l1, -1); X.quad(a, [a[0], a[1] - 0.35, a[2]], [b[0], b[1] - 0.35, b[2]], b, '#d2452f', 2); X.quad(b, [b[0], b[1] - 0.35, b[2]], [c[0], c[1] - 0.35, c[2]], c, '#d2452f', 2); X.quad(b, a, [a[0], a[1] - 0.35, a[2]], [b[0], b[1] - 0.35, b[2]], '#d2452f', 2); X.quad(c, b, [b[0], b[1] - 0.35, b[2]], [c[0], c[1] - 0.35, c[2]], '#d2452f', 2); }
          if (kind === 'container' && i % 8 === 0 && i + 8 < r.n) { const m = r.wrap(i + 4), p = P(m, 0, -dep), g = fd.y(p[0], p[2]), hh = -Math.atan2(r.tz[m], r.tx[m]); let y = p[1] - 2.7, n = 0; while (y > g - 2 && n < 4) { X.geo(S.box(), xf(p[0], y, p[2], 11.6, 2.6, l0 * 1.9, hh), ['#2f7fb8', '#c8472f', '#4d9b5a', '#d9a02a'][(i / 8 + n) % 4], MAT.FLUTE); y -= 2.7; n++; } }
        }
        for (const e of [[i, r.wrap(i - 1), -1], [j, j, 1]]) if (r.flags[e[1]] & F.GAP) X.quad(P(e[0], -l0 * e[2]), P(e[0], -l0 * e[2], -4), P(e[0], l0 * e[2], -4), P(e[0], l0 * e[2]), th.wall, MAT.FLUTE);

        // walls
        for (const sd of [-1, 1]) {
          const a = P(i, sd * (l0 + 0.05)), b = P(j, sd * (l1 + 0.05)), other = inside(id, (a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
          let W = X;
          if (id === 0 && other > 0) W = closedB ??= new Batch(400); else if (id && other === 0) continue;
          if (kind === 'rope') { for (const u of [0.55, 1.15]) { const p = P(i, sd * l0, u), q2 = P(j, sd * l1, u); rope(W, p, q2, 0.06, '#e9d3a0'); } if (i % 3 === 0) W.geo(S.cyl(6), xf(a[0], a[1] - 0.3, a[2], 0.22, 1.6, 0.22), '#8f5f36', MAT.WOOD); continue; }
          if (kind === 'pipe' && fl & F.TUNNEL) continue;
          const ride = !!(fl & (sd < 0 ? F.RIDE_L : F.RIDE_R)), gate = id === 0 && other > 0, hi = ride ? 4.6 : kind === 'road' ? 1.05 : 0.6, tk = 0.42;
          const c = gate ? ((i >> 1) & 1 ? '#ff8a2a' : '#fff4df') : ride ? '#fdf0d2' : th.bar[r.theme[i] === 3 ? 0 : (i >> 2) & 1];
          const ax = r.rx[i] * sd, az = r.rz[i] * sd, bx = r.rx[j] * sd, bz = r.rz[j] * sd, lean = ride ? 0.5 : 0.1, dn = fl & F.WATER ? 2.2 : 0.1;
          const A0 = [a[0], a[1] - dn, a[2]], B0 = [b[0], b[1] - dn, b[2]], A1 = [a[0] + ax * lean, a[1] + hi, a[2] + az * lean], B1 = [b[0] + bx * lean, b[1] + hi, b[2] + bz * lean];
          const A2 = [A1[0] + ax * tk, A1[1], A1[2] + az * tk], B2 = [B1[0] + bx * tk, B1[1], B1[2] + bz * tk], A3 = [A2[0], a[1] - 2, A2[2]], B3 = [B2[0], b[1] - 2, B2[2]];
          const face = (p, q2, u, v, cl, mt, em = 0, gl = 0) => sd < 0 ? W.quad(p, q2, u, v, cl, mt, em, gl) : W.quad(v, u, q2, p, cl, mt, em, gl);
          face(A0, B0, B1, A1, c, r.theme[i] === 2 && !ride ? MAT.WOOD : MAT.CARD, 0, 0.15); face(A1, B1, B2, A2, shade(th.wall, 1.1), MAT.FLUTE); face(A2, B2, B3, A3, th.wall, MAT.CARD);
          if (r.theme[i] === 3 && !ride && !gate) { const m = (p, q2, t) => p.map((v, n) => v + (q2[n] - v) * t), e = 0.03; const o1 = (p, nx2, nz2) => [p[0] - nx2 * e, p[1], p[2] - nz2 * e]; if ((i >> 1) & 1) face(o1(m(A0, A1, 0.55), ax, az), o1(m(B0, B1, 0.55), bx, bz), o1(m(B0, B1, 0.9), bx, bz), o1(m(A0, A1, 0.9), ax, az), '#ffc21f', MAT.CARD, 0.35); }
          if (ride) { // arrows you can read at speed
            const k = i % 4, m = (t, p, q2) => p.map((v, n) => v + (q2[n] - v) * t), e = 0.05, off = (p, x, z) => [p[0] - x * e, p[1], p[2] - z * e];
            if (k < 2) { const lo0 = off(m(0.12, A0, A1), ax, az), hi0 = off(m(0.92, A0, A1), ax, az), lo1 = off(m(0.12, B0, B1), bx, bz), hi1 = off(m(0.92, B0, B1), bx, bz), md0 = m(0.5, lo0, hi0), md1 = m(0.5, lo1, hi1); const cc = th.kerb[0]; if (k === 0) { face(m(0.0, lo0, lo1), m(0.6, lo0, lo1), md1, m(0.4, md0, md1), cc, MAT.CARD, 0.3); face(m(0.4, md0, md1), md1, m(0.6, hi0, hi1), hi0, cc, MAT.CARD, 0.3); } }
            if (i % 5 === 0) W.geo(S.box(), xf(A2[0] + ax * 1.0, a[1] - 1.5, A2[2] + az * 1.0, 0.3, 5.4, 0.3, 0, 0, 0), '#b98a55', MAT.WOOD);
          }
        }
      }
    }
    if (kind === 'pipe' || !id) { // things you drive through
      const R0 = 0.95, seg = 18;
      for (let i = 0; i < N; i++) if (r.flags[i] & F.TUNNEL) {
        const j = r.wrap(i + 1), rad = r.half[i] + r.sh[i] + R0, cy = id ? 1.6 : 0.2, th = r.theme[i], from = id ? 0 : 0.02, to = id ? 1 : 0.5, X = parts.both;
        const c0 = (q, t, k) => { const a = -t * Math.PI * 2 + (id ? 0 : Math.PI), p = P(q, Math.cos(a) * rad * k); const y0 = height(T, r, r.wrap(q), 0, 0, -1); return [p[0], y0 + cy + Math.sin(a) * rad * k * (id ? 1 : -1.05), p[2]]; };
        for (let k = 0; k < seg; k++) { const t0 = from + (to - from) * k / seg, t1 = from + (to - from) * (k + 1) / seg, up = id && k >= 10 && k <= 16; if (up && i % 7 < 3) continue; const cl = id ? (i % 14 < 2 ? '#1f8fe0' : i % 14 < 3 ? '#fff4df' : '#c9d3d4') : (k & 1 ? '#8a5c36' : '#7a4f2d'); X.quad(c0(i, t0, 1), c0(j, t0, 1), c0(j, t1, 1), c0(i, t1, 1), cl, id ? MAT.CARD : MAT.WOOD); if (!id) X.quad(c0(i, t1, 1.16), c0(j, t1, 1.16), c0(j, t0, 1.16), c0(i, t0, 1.16), THEMES[th].grass[k % 3], MAT.FELT); }
        if (!(r.flags[r.wrap(i - 1)] & F.TUNNEL) || !(r.flags[j] & F.TUNNEL)) for (let k = 0; k < seg; k++) { const t0 = from + (to - from) * k / seg, t1 = from + (to - from) * (k + 1) / seg; X.quad(c0(i, t0, 1), c0(i, t1, 1), c0(i, t1, 1.2), c0(i, t0, 1.2), id ? '#ff8a2a' : '#c9995c', id ? MAT.CARD : MAT.FLUTE, id ? 0.25 : 0); }
      }
    }
    const G = id ? new THREE.Group() : group;
    if (id) { for (const p of T.rails) if (p.rib === id) rail(parts.B, p, fd); G.add(parts.B.build(mPaper)); }
    G.add(parts.road.mesh(mRoad, { cast: !!id })); if (parts.water?.p.length) G.add(parts.water.mesh(mWater)); G.add(parts.both.build(mBoth));
    if (id) {
      // it waits on strings above its place until its lap comes round
      const st = new Batch(400); for (const u of [0.15, 0.5, 0.85]) for (const sd of [-1, 1]) { const i = Math.floor(r.n * u), p = P(i, sd * r.half[i]); st.geo(S.cyl(5), xf(p[0], p[1], p[2], 0.1, 130, 0.1), '#f5ead0', MAT.PLAIN); } const strings = st.build(mPaper, { cast: false }); G.add(strings);
      const shut = closedOf(r); group.add(G, shut); pieces.push({ g: G, shut, strings, r, lap: r.lapOpen, t: -1, h: 15 });
    }
    r._closed = closedB;
  });
  function closedOf() { const c = T.ribs[0]._closed, g = new THREE.Group(); if (c && !c.used) { g.add(c.build(mPaper)); c.used = true; } return g; }

  for (const L of T.rails) if (!L.rib) rail(B, L, fd);
  // ramps: a wedge with arrows on it
  for (const p of T.ramps) {
    const r = T.ribs[p.rib], X = B, H = (i, d, l) => height(T, r, i, 0, d, l), at = (i, d, y) => [r.x[i] + r.rx[i] * d, y, r.z[i] + r.rz[i] * d]; let prev = null;
    const a = Math.max(p.d0, -r.half[r.wrap(p.i0)] - 0.0), b = Math.min(p.d1, r.half[r.wrap(p.i0)]), c1 = p.glide ? '#2f8fe0' : '#ff7a1f', c2 = '#fff1d6', cut = 6;
    for (let i = p.i0; i <= p.i1; i++) {
      const w = r.wrap(i), t = (i - p.i0) / (p.i1 - p.i0), h = p.h * t * t * (1.6 - 0.6 * t) + 0.03, row = []; for (let k = 0; k <= cut; k++) { const d = a + (b - a) * k / cut; row.push(at(w, d, H(w, d, -1) + h)); } const lo = [at(w, a, H(w, a, -1)), at(w, b, H(w, b, -1))];
      if (prev) { for (let k = 0; k < cut; k++) { const v = Math.abs(k - (cut - 1) / 2), on = (i + Math.round(v)) % 4 < 2; X.quad(prev.row[k], prev.row[k + 1], row[k + 1], row[k], on ? c1 : c2, MAT.CARD, on ? 0.18 : 0.04, 0.2); } X.quad(prev.row[0], row[0], lo[0], prev.lo[0], '#c79a63', MAT.FLUTE); X.quad(prev.lo[1], lo[1], row[cut], prev.row[cut], '#c79a63', MAT.FLUTE); }
      prev = { row, lo };
    }
    X.quad(prev.lo[0], prev.row[0], prev.row[cut], prev.lo[1], '#c79a63', MAT.FLUTE);
  }
  dress({ T, fd, B, rnd, lamps, stand, main });
  if (T.main.flags.some((f) => f & F.GAP)) for (let i = 0; i < main.n; i++) if (main.flags[i] & F.GAP && !(main.flags[main.wrap(i - 1)] & F.GAP)) { // a stream at the bottom
    let j = i; while (main.flags[j] & F.GAP) j = main.wrap(j + 1); const m = main.wrap(i + ((j - i + main.n) % main.n >> 1)), y = fd.y(main.x[m], main.z[m]) + 0.35, st = new Strip(), rx = main.rx[m], rz = main.rz[m], tx = main.tx[m], tz = main.tz[m], w = main.flags[i] & F.GLIDE ? 26 : 9;
    const held = (k) => { let lo = 1e9; for (const u of [-w, 0, w]) lo = Math.min(lo, fd.y(main.x[m] + rx * k * 8 + tx * u, main.z[m] + rz * k * 8 + tz * u)); return lo > y - 1.6; };
    let k0 = 0, k1 = 0; while (k0 > -14 && held(k0 - 1)) k0--; while (k1 < 14 && held(k1 + 1)) k1++;    // it ends where its valley does, never in mid air
    for (let k = k0; k < k1; k++) { const q = (s, u) => [main.x[m] + rx * s * 8 + tx * u, y, main.z[m] + rz * s * 8 + tz * u], c = lin(THEMES[main.theme[m]].water); for (const [p, l] of [[q(k, -w), -w], [q(k, w), w], [q(k + 1, w), w], [q(k, -w), -w], [q(k + 1, w), w], [q(k + 1, -w), -w]]) st.v(p, [0, 1, 0], c, [5, 0, 0], [l, k * 8, w, 0]); } group.add(st.mesh(mWater));
  }
  group.add(B.build(mPaper));
  const lampTex = lampMap(lamps, fd);
  const standees = o.atlas ? buildStandees(stand, o.atlas, B) : null; if (standees) group.add(standees);
  const cones = lightCones(lamps); if (cones) group.add(cones);

  const W = {
    group, fd, lamps, lampTex, pieces, simT, theme: T.theme,
    lampRect: [fd.x0, fd.z0, fd.x1 - fd.x0, fd.z1 - fd.z0],
    themeAt(s) { if (T.closed) return T.theme; const u = main.u[Math.max(0, Math.min(main.n - 1, Math.floor(s / main.ds)))], e = 2.4; let q = 0; for (const b of [11.5, 22.5, 33.5]) q += sm((u - b + e) / (2 * e)); return q; },
    update(R, dt) {
      simT.value = R.tick / 60;
      for (const p of pieces) {
        const open = R.lead >= p.lap; if (open && p.t < 0) p.t = p.seen ? 0 : 9; p.seen = true; if (p.t >= 0) p.t += dt;
        const t = p.t < 0 ? 0 : Math.min(1, p.t / 2.4), e = t < 0.8 ? sm(t / 0.8) : 1; p.g.position.y = p.h * (1 - e) + (t >= 0.8 && t < 1 ? Math.sin((t - 0.8) / 0.2 * Math.PI) * 0.35 : 0);
        p.g.rotation.z = p.t < 0 ? Math.sin(simT.value * 0.5) * 0.004 : 0; p.g.updateMatrixWorld(true); p.strings.visible = t < 1; p.shut.visible = t < 0.75; p.down = t >= 0.8;
      }
    },
    dispose() { group.traverse((m) => m.geometry?.dispose()); for (const m of [mPaper, mRoad, mWater, mBoth]) m.dispose(); lampTex.dispose(); },
  };
  group.updateMatrixWorld(true);
  return W;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _mm = new THREE.Matrix4();
export function rope(B, p, q, r, c, mat = MAT.PLAIN, em = 0, n = 5) { _a.set(...p); _b.set(...q).sub(_a); const l = _b.length(); if (l < 1e-4) return; _q.setFromUnitVectors(_up, _b.normalize()); _mm.compose(_a, _q, new THREE.Vector3(r * 2, l, r * 2)); B.geo(S.cyl(n), _mm, c, mat, em, 0.5); }
function rail(B, L, fd) {
  const c = { pipe: ['#2f8fe0', '#fff4df'], log: ['#b07a45', '#d9b27a'], cable: ['#ffc21f', '#ff6fa8'] }[L.kind], mt = L.kind === 'log' ? MAT.WOOD : MAT.CARD;
  for (let i = 0; i < L.n - 1; i++) {
    rope(B, L.pts[i], L.pts[i + 1], 0.24, c[(i >> 1) & 1], mt, L.kind === 'cable' ? 0.9 : 0.08, 8);
    if (i % 7 === 3) { const p = L.pts[i], g = fd.y(p[0], p[2]) - 0.5; if (p[1] - g > 0.4) B.geo(S.box(), xf(p[0], g, p[2], 0.26, p[1] - g, 0.26), '#b98a55', MAT.WOOD); }
  }
  B.geo(S.ball(), xf(...L.pts[0], 0.8), c[1], mt); B.geo(S.ball(), xf(...L.pts[L.n - 1], 0.8), c[1], mt);
}

function lampMap(lamps, fd) {
  const w = fd.x1 - fd.x0, h = fd.z1 - fd.z0, k = Math.min(2048 / Math.max(w, h), 2.4), c = document.createElement('canvas'); c.width = Math.max(4, w * k | 0); c.height = Math.max(4, h * k | 0);
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter';
  for (const l of lamps) { const x = (l.x - fd.x0) * k, y = (l.z - fd.z0) * k, r = l.r * k, G = g.createRadialGradient(x, y, 0, x, y, r); const [a, b, d] = [1, 3, 5].map((i) => parseInt(l.c.slice(i, i + 2), 16)); for (const [t, v] of [[0, 0.95], [0.25, 0.6], [0.55, 0.2], [1, 0]]) G.addColorStop(t, `rgba(${a},${b},${d},${v * (l.k ?? 1)})`); g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
const coneMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uLampK: U.uLampK }, vertexShader: 'attribute vec4 tint; varying vec4 vT; varying float vF; void main(){ vT=tint; vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); vF=abs(dot(n,normalize(-p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float uLampK; varying vec4 vT; varying float vF; void main(){ gl_FragColor=vec4(vT.rgb*vT.a*vT.a*pow(vF,1.6)*uLampK*.32,1.); }' });
function lightCones(lamps) {
  const L = lamps.filter((l) => l.cone); if (!L.length) return null; const p = [], n = [], c = [];
  for (const l of L) { const N = 14, r1 = l.r * 0.42, y1 = l.y - l.cone; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, q = (t, r, y) => [l.x + Math.cos(t) * r, y, l.z + Math.sin(t) * r], v = [[q(a, 0.25, l.y), a, 1], [q(b, 0.25, l.y), b, 1], [q(b, r1, y1), b, 0], [q(a, 0.25, l.y), a, 1], [q(b, r1, y1), b, 0], [q(a, r1, y1), a, 0]]; const k = lin(l.c); for (const [P, t, al] of v) { p.push(...P); n.push(Math.cos(t), 0.2, Math.sin(t)); c.push(k[0], k[1], k[2], al); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(c, 4));
  const m = new THREE.Mesh(g, coneMat()); m.renderOrder = 5; m.frustumCulled = false; return m;
}

// ---- painted cut-outs on a wooden foot -----------------------------------
function buildStandees(list, atlas, B) {
  const g = new THREE.Group();
  for (const w of new Set(list.map((s) => s.w))) {
    const A = atlas[w]; if (!A) continue; const p = [], n = [], u = [];
    for (const s of list) if (s.w === w) {
      const [rx, ry, rw, rh] = A.rects[s.i], H = s.h, W = H * rw / rh / 2, c = Math.cos(s.a), t = Math.sin(s.a), e = 1.5, u0 = (rx + e) / A.w, u1 = (rx + rw - e) / A.w, v1 = 1 - (ry + e) / A.h, v0 = 1 - (ry + rh - e) / A.h, L = [s.x - t * -W, s.y, s.z + c * -W], R = [s.x - t * W, s.y, s.z + c * W];
      const a = s.flip ? u1 : u0, b = s.flip ? u0 : u1;
      for (const [q, h, uu, vv] of [[L, 0, a, v0], [R, 0, b, v0], [R, H, b, v1], [L, 0, a, v0], [R, H, b, v1], [L, H, a, v1]]) { p.push(q[0], q[1] + h, q[2]); n.push(c * 0.8, 0.6, t * 0.8); u.push(uu, vv); }
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    const m = new THREE.MeshStandardMaterial({ map: A.tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95, emissiveMap: A.tex, emissive: w === 'nightshift' ? 0x998877 : 0x000000 });
    const M = new THREE.Mesh(G, m); M.castShadow = true; M.receiveShadow = true; g.add(M);
  }
  return g;
}

// ---- everything along the road -------------------------------------------
export const tree = {
  pine(B, x, y, z, s, c, r) { B.geo(S.cyl(6), xf(x, y, z, 0.5 * s, 1.6 * s, 0.5 * s), '#8a5a34', MAT.WOOD); for (let k = 0; k < 4; k++) B.geo(S.cone(8), xf(x, y + (1.1 + k * 1.05) * s, z, (3.6 - k * 0.78) * s, 1.75 * s, (3.6 - k * 0.78) * s, r + k * 0.7), c[k % c.length], MAT.FELT); },
  round(B, x, y, z, s, c, r) { B.geo(S.cyl(6), xf(x, y, z, 0.45 * s, 2.6 * s, 0.45 * s), '#9a6a40', MAT.WOOD); B.geo(S.ball(), xf(x, y + 3.6 * s, z, 3.4 * s, 2.7 * s, 3.4 * s, r), c[0], MAT.FELT); B.geo(S.ball(), xf(x + Math.cos(r) * 1.2 * s, y + 3 * s, z + Math.sin(r) * 1.2 * s, 2.3 * s, 1.9 * s, 2.3 * s, r), c[1 % c.length], MAT.FELT); },
  birch(B, x, y, z, s, c, r) { B.geo(S.cyl(6), xf(x, y, z, 0.32 * s, 5 * s, 0.32 * s), '#f3eee2', MAT.CARD); for (let k = 0; k < 3; k++) B.geo(S.box(), xf(x, y + (1 + k * 1.2) * s, z, 0.34 * s, 0.12 * s, 0.34 * s, r + k), '#3b342e', MAT.PLAIN); B.geo(S.ball(), xf(x, y + 5 * s, z, 2.3 * s, 3.2 * s, 2.3 * s, r), c[1 % c.length], MAT.FELT); },
  bush(B, x, y, z, s, c, r) { B.geo(S.ball(), xf(x, y + 0.3 * s, z, 2 * s, 1.5 * s, 1.8 * s, r), c[0], MAT.FELT); },
};
const GREENS = [['#6f9d3c', '#86b548', '#5c8834'], ['#3f8f86', '#55a99b', '#347a73'], ['#4f7f2b', '#6b9a36', '#8aa93f'], ['#2f4d63', '#3a5c74', '#28425a']], AUTUMN = [['#d98a2b', '#e8a63a'], ['#c9622a', '#dd7f35'], ['#7f9a34', '#98b045']];

function crate(B, x, y, z, s, a, c) { B.geo(S.box(), xf(x, y, z, s, s, s, a), c, MAT.CARD); B.geo(S.box(), xf(x, y + s * 0.42, z, s * 1.01, s * 0.12, s * 1.01, a), '#f0dfb4', MAT.PLAIN); }
function container(B, x, y, z, a, c) { B.geo(S.box(), xf(x, y, z, 12, 5.2, 4.8, a), c, MAT.FLUTE); B.geo(S.box(), xf(x, y + 5.0, z, 12.2, 0.3, 5, a), shade(c, 0.7), MAT.CARD); for (const e of [-6, 6]) B.geo(S.box(), xf(x + Math.cos(a) * e, y, z - Math.sin(a) * e, 0.35, 5.3, 5, a), shade(c, 0.6), MAT.CARD); }
function cone(B, x, y, z, s = 1) { B.geo(S.box(), xf(x, y, z, 0.8 * s, 0.1, 0.8 * s), '#e2571a', MAT.CARD); B.geo(S.cone(10), xf(x, y, z, 0.6 * s, 1.2 * s, 0.6 * s), '#ff7a1f', MAT.CARD, 0.1); B.geo(S.cyl(10), xf(x, y + 0.45 * s, z, 0.42 * s, 0.22 * s, 0.42 * s), '#fff4df', MAT.CARD, 0.1); }
function lattice(B, x, y, z, w, h, c, n) { const st = h / n; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.geo(S.box(), xf(x + i * w / 2, y, z + j * w / 2, 0.45, h, 0.45), c, MAT.CARD); for (let k = 0; k < n; k++) for (const [a, b, d, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const f = k & 1; rope(B, [x + (f ? a : d) * w / 2, y + k * st, z + (f ? b : e) * w / 2], [x + (f ? d : a) * w / 2, y + (k + 1) * st, z + (f ? e : b) * w / 2], 0.14, c, MAT.CARD, 0, 4); } }
function towerCrane(B, x, y, z, h, a, c, lamps) {
  lattice(B, x, y, z, 3, h, c, Math.round(h / 3.4)); B.geo(S.box(), xf(x, y + h, z, 4.4, 3, 4, a), '#fff1d6', MAT.CARD); const L = h * 1.05, co = Math.cos(a), si = -Math.sin(a), Y = y + h + 3;
  for (let k = -6; k < L / 3; k++) { const p = (u, v, w) => [x + co * u - si * w, Y + v, z + si * u + co * w], u = k * 3; rope(B, p(u, 0, -1), p(u + 3, 0, -1), 0.2, c, MAT.CARD, 0, 4); rope(B, p(u, 0, 1), p(u + 3, 0, 1), 0.2, c, MAT.CARD, 0, 4); rope(B, p(u, 2.2, 0), p(u + 3, 2.2, 0), 0.2, c, MAT.CARD, 0, 4); rope(B, p(u, 0, -1), p(u + 1.5, 2.2, 0), 0.1, c, MAT.CARD, 0, 4); rope(B, p(u + 1.5, 2.2, 0), p(u + 3, 0, 1), 0.1, c, MAT.CARD, 0, 4); }
  B.geo(S.box(), xf(x - co * 15, Y - 3.4, z - si * 15, 5, 3.6, 3, a), '#b0a390', MAT.CARD); rope(B, [x, Y, z], [x, Y + 9, z], 0.5, c, MAT.CARD); rope(B, [x, Y + 9, z], [x + co * L * 0.75, Y + 2.2, z + si * L * 0.75], 0.09, '#5b5148'); rope(B, [x, Y + 9, z], [x - co * 15, Y, z - si * 15], 0.09, '#5b5148');
  const hx = x + co * L * 0.72, hz = z + si * L * 0.72; rope(B, [hx, Y, hz], [hx, Y - h * 0.5, hz], 0.07, '#5b5148'); B.geo(S.box(), xf(hx, Y - h * 0.5 - 1.6, hz, 2, 1.6, 2, a), '#ff8a2a', MAT.CARD); lamps.push({ x, z, y: Y + 9, r: 6, c: '#ff4030', dot: 1.6 }, { x: x + co * L, z: z + si * L, y: Y + 1, r: 6, c: '#ff4030', dot: 1.3 });
}
function house(B, x, y, z, a, s, rnd, lit) { // a frame going up
  const n = 3, w = 4 * s, c = Math.cos(a), t = -Math.sin(a), P = (i, k, j) => [x + c * i * w - t * j * w, y + k * 3.4 * s, z + t * i * w + c * j * w];
  for (let k = 0; k < 3; k++) for (let i = 0; i <= n; i++) for (let j = 0; j <= 1; j++) { if (k === 2 && i > 1) continue; rope(B, P(i, k, j), P(i, k + 1, j), 0.22 * s, '#d9ab6c', MAT.WOOD, 0, 4); if (i < n && !(k === 2 && i > 0)) rope(B, P(i, k + 1, j), P(i + 1, k + 1, j), 0.2 * s, '#e3bb80', MAT.WOOD, 0, 4); if (!j) rope(B, P(i, k + 1, 0), P(i, k + 1, 1), 0.2 * s, '#e3bb80', MAT.WOOD, 0, 4); if (i < n && rnd() < 0.55 - k * 0.15) { const q = [P(i, k, j), P(i + 1, k, j), P(i + 1, k + 1, j), P(i, k + 1, j)]; const cl = ['#f4e7cd', '#ffb45a', '#8fc4d8', '#e9d2a6'][rnd() * 4 | 0]; B.quad(...q, cl, MAT.CARD, lit && rnd() < 0.5 ? 0.9 : 0); B.quad(q[3], q[2], q[1], q[0], cl, MAT.CARD); } }
}
function pipes(B, x, y, z, a, r, c, len = 7) { const tx = Math.cos(a), tz = -Math.sin(a); for (let row = 0; row < 3; row++) for (let k = 0; k < 3 - row; k++) { const o = (k - (2 - row) / 2) * r * 2.05, yy = y + r + row * r * 1.75, px = x - tz * o, pz = z + tx * o, A = [px - tx * len / 2, yy, pz - tz * len / 2], E = [px + tx * len / 2, yy, pz + tz * len / 2]; rope(B, A, E, r, c, MAT.CARD, 0, 12); for (const [q, s] of [[A, -1], [E, 1]]) rope(B, q, [q[0] + tx * 0.06 * s, q[1], q[2] + tz * 0.06 * s], r * 0.78, '#2a2622', MAT.PLAIN, 0, 12); } }

function dress({ T, fd, B, rnd, lamps, stand, main }) {
  const ok = (x, z, r) => x > fd.x0 + r && x < fd.x1 - r && z > fd.z0 + r && z < fd.z1 - r && fd.dist(x, z) > r && fd.pit(x, z) < 1 && !T.ribs.slice(1).some((b) => { for (let i = 0; i < b.n; i += 3) if (Math.hypot(b.x[i] - x, b.z[i] - z) < b.half[i] + r + 3) return true; return false; });
  const put = (i, sd, gap) => { const l = main.half[i] + main.sh[i] + gap, x = main.x[i] + main.rx[i] * sd * l, z = main.z[i] + main.rz[i] * sd * l; return [x, fd.y(x, z), z]; };
  const w = fd.x1 - fd.x0, h = fd.z1 - fd.z0;
  // woods
  for (let n = 0; n < w * h / 95; n++) {
    const x = fd.x0 + rnd() * w, z = fd.z0 + rnd() * h, t = fd.theme(x, z), dn = THEMES[t].trees; if (rnd() > dn * (0.35 + 0.9 * vn(x / 30, z / 30)) || !ok(x, z, 3.2)) continue;
    const y = fd.y(x, z) - 0.15, s = 0.9 + rnd() * 0.9, c = t === 2 && rnd() < 0.3 ? AUTUMN[rnd() * 3 | 0] : GREENS[t], q = rnd(); if (q < 0.5) tree.pine(B, x, y, z, s * 1.25, c, rnd() * 6); else if (q < 0.72) tree.round(B, x, y, z, s * 1.1, c, rnd() * 6); else if (q < 0.84) tree.birch(B, x, y, z, s, c, rnd() * 6); else tree.bush(B, x, y, z, s, c, rnd() * 6);
  }
  // stones and mushrooms
  for (let n = 0; n < w * h / 420; n++) { const x = fd.x0 + rnd() * w, z = fd.z0 + rnd() * h, t = fd.theme(x, z); if (!ok(x, z, 2.2)) continue; const y = fd.y(x, z), s = 0.7 + rnd() * 1.8; if (t === 2 && rnd() < 0.45) { B.geo(S.cyl(8), xf(x, y, z, 0.35 * s, 0.9 * s, 0.35 * s), '#f6ead2', MAT.CARD); B.geo(S.cone(10), xf(x, y + 0.75 * s, z, 1.5 * s, 0.75 * s, 1.5 * s), '#d9402c', MAT.FELT, 0.05); } else B.geo(S.rock(), xf(x, y + 0.2, z, 2 * s, 1.3 * s, 1.7 * s, rnd() * 6), ['#b8a489', '#a9b7b8', '#8d8a72', '#5d6684'][t], MAT.CARD); }
  // hand-placed along the way
  const step = Math.round(15 / main.ds);
  for (let i = 10, n = 0; i < main.n - 6; i += step, n++) {
    const t = main.theme[i], fl = main.flags[i], h = Math.atan2(main.tz[i], main.tx[i]); if (fl & (F.GAP | F.TUNNEL)) continue;
    for (const sd of [-1, 1]) {
      if (rnd() < 0.3) continue; const g = 3.4 + rnd() * 5, p = put(i, sd, g), a = -h + (rnd() - 0.5) * 0.7, q = rnd(); if (!ok(p[0], p[2], 2.6)) continue; const [x, y, z] = p;
      const card = (w2, k, H) => stand.push({ w: w2, i: k, x, y: y - 0.1, z, h: H, a: h + Math.PI + sd * 0.5, flip: rnd() < 0.5 });
      if (t === 0) { if (q < 0.2) pipes(B, x, y, z, a, 0.85, '#bdb6aa'); else if (q < 0.34) { for (let k = 0; k < 4; k++) crate(B, x + (rnd() - 0.5) * 4, y, z + (rnd() - 0.5) * 4, 1.2 + rnd(), rnd() * 6, ['#d9a566', '#c98d4d', '#ff9a4a'][k % 3]); } else if (q < 0.5) for (let k = 0; k < 4; k++) cone(B, x + (rnd() - 0.5) * 6, y, z + (rnd() - 0.5) * 6, 1.3); else if (q < 0.62) card('groundworks', [14, 15, 10][rnd() * 3 | 0], 3.6); else if (q < 0.7) card('groundworks', 8, 6.5); else if (q < 0.78) card('groundworks', 6, 6); else if (q < 0.84) card('groundworks', [20, 23][rnd() * 2 | 0], 2.6); else B.geo(S.cone(9), xf(x, y - 0.2, z, 8, 3.8, 8, rnd() * 6), '#c98d4d', MAT.PACK); }
      else if (t === 1) { if (q < 0.25) pipes(B, x, y, z, a, 1, ['#2f8fe0', '#c9d3d4', '#ff8a2a'][rnd() * 3 | 0]); else if (q < 0.42) { B.geo(S.cyl(16), xf(x, y, z, 5, 5.5, 5), '#e4ebe6', MAT.CARD); B.geo(S.cyl(16), xf(x, y + 3.6, z, 5.1, 0.8, 5.1), '#1f8fe0', MAT.CARD); B.geo(S.cone(16), xf(x, y + 5.5, z, 5.4, 1.4, 5.4), '#ff8a2a', MAT.CARD); } else if (q < 0.55) card('pipeworks', 1, 6); else if (q < 0.66) card('pipeworks', 2, 6.5); else if (q < 0.78) card('pipeworks', 11, 4); else if (q < 0.9) card('pipeworks', 8, 5); else for (let k = 0; k < 3; k++) cone(B, x + rnd() * 4, y, z + rnd() * 4, 1.3); }
      else if (t === 2) { if (q < 0.16) card('grove', [12, 13][rnd() * 2 | 0], 4.2); else if (q < 0.27) card('grove', [6, 8][rnd() * 2 | 0], 5); else if (q < 0.33) card('grove', 11, 4.4); else if (q < 0.4) card('grove', [22, 23][rnd() * 2 | 0], 2.6); else if (q < 0.5) { const L = 5; rope(B, [x - 2, y + 0.7, z], [x - 2 + Math.cos(-a) * L, y + 0.7, z + Math.sin(-a) * L], 0.75, '#8a5a34', MAT.WOOD, 0, 9); } else tree[q < 0.8 ? 'pine' : 'birch'](B, x, y, z, 1.5 + rnd() * 0.6, rnd() < 0.3 ? AUTUMN[0] : GREENS[2], rnd() * 6); }
      else { if (q < 0.5) { const c = ['#c8472f', '#2f7fb8', '#d9a02a', '#4d9b5a', '#8a5cc0'], y2 = put(i, sd, g + 4); if (ok(y2[0], y2[2], 4)) { const n2 = 1 + (rnd() * 3 | 0); for (let k = 0; k < n2; k++) container(B, y2[0], y2[1] + k * 5.25, y2[2], -h + (k ? (rnd() - 0.5) * 0.15 : 0), c[rnd() * 5 | 0]); } } else if (q < 0.62) card('nightshift', [12, 13, 15][rnd() * 3 | 0], 2.6); else if (q < 0.7) card('nightshift', 3, 9); else if (q < 0.78) card('nightshift', 8, 4.5); else for (let k = 0; k < 4; k++) crate(B, x + (rnd() - 0.5) * 4, y, z + (rnd() - 0.5) * 4, 1.2 + rnd(), rnd() * 6, '#7d6a8c'); }
    }
  }
  // lamp posts at night, strings of bulbs on the last hours of the day
  for (let i = 6, n = 0; i < main.n; i += Math.round(24 / main.ds), n++) {
    if (main.theme[i] !== 3 || main.flags[i] & (F.GAP | F.TUNNEL)) continue; const sd = n & 1 ? 1 : -1, l = main.half[i] + main.sh[i] + 1.3, x = main.x[i] + main.rx[i] * sd * l, z = main.z[i] + main.rz[i] * sd * l; if (T.ribs.slice(1).some((b) => { for (let k = 0; k < b.n; k += 2) if (Math.hypot(b.x[k] - x, b.z[k] - z) < b.half[k] + 3) return true; return false; })) continue;
    const y = main.y[i], g = Math.min(y, fd.y(x, z)), c = ['#ffb45a', '#ffb45a', '#5fd8ff', '#ff7ac0'][n % 4], ix = main.x[i] + main.rx[i] * sd * (l - 4.6), iz = main.z[i] + main.rz[i] * sd * (l - 4.6);
    B.geo(S.cyl(7), xf(x, g, z, 0.34, y - g + 8.6, 0.34), '#39405a', MAT.CARD, 0, 0.5); rope(B, [x, y + 8.5, z], [ix, y + 9, iz], 0.13, '#39405a', MAT.CARD); B.geo(S.box(), xf(ix, y + 8.7, iz, 1.6, 0.28, 0.8, -Math.atan2(main.tz[i], main.tx[i])), c, MAT.PLAIN, 7); lamps.push({ x: ix, y: y + 8.7, z: iz, r: 17, c, cone: 8.4, dot: 2.2 });
  }
  for (const L of T.rails) if (L.kind === 'cable') for (let i = 0; i < L.n; i += 6) lamps.push({ x: L.pts[i][0], y: L.pts[i][1], z: L.pts[i][2], r: 7, c: '#ffd050', k: 0.5 });
  // the big things
  const hero = (n, r, f) => { for (let k = 0, m = 0; k < 400 && m < n; k++) { const x = fd.x0 + rnd() * w, z = fd.z0 + rnd() * h; if (!ok(x, z, r)) continue; f(x, fd.y(x, z), z, fd.theme(x, z), m); m++; } };
  const k = T.closed ? 1 : 4;
  hero(3 * k, 9, (x, y, z, t, m) => { if (t !== 2) towerCrane(B, x, y, z, 30 + rnd() * 16, rnd() * 6.28, ['#ffc21f', '#ff8a2a', '#e8483a', '#ffc21f'][t], lamps); });
  hero(7 * k, 9, (x, y, z, t) => { if (t === 0) house(B, x, y, z, rnd() * 6, 1.1, rnd, false); else if (t === 1) { const r = 5 + rnd() * 3; B.geo(S.cyl(20), xf(x, y, z, r * 2, 13, r * 2), '#dfe8e6', MAT.CARD); for (const q of [2, 6.5, 11]) B.geo(S.cyl(20), xf(x, y + q, z, r * 2.05, 0.7, r * 2.05), '#1f8fe0', MAT.CARD); B.geo(S.cone(20), xf(x, y + 13, z, r * 2.1, 3, r * 2.1), '#ff8a2a', MAT.CARD); } else if (t === 3) house(B, x, y, z, rnd() * 6, 1.5, rnd, true); });
  // a skyline around a night yard
  if (T.theme === 3 || !T.closed) for (let n = 0; n < 46; n++) { const side = n % 4, u = rnd(); let x = side < 2 ? fd.x0 + u * w : side === 2 ? fd.x0 + 12 : fd.x1 - 12, z = side < 2 ? (side ? fd.z1 - 12 : fd.z0 + 12) : fd.z0 + u * h; if (fd.theme(x, z) !== 3 || !ok(x, z, 7)) continue; const H = 12 + rnd() * 26, W = 6 + rnd() * 6, y = fd.y(x, z); B.geo(S.box(), xf(x, y, z, W, H, W), ['#3b3f6b', '#474a7c', '#33385f'][n % 3], MAT.CARD); for (let a = 2; a < H - 2; a += 2.4) for (let b = -W / 2 + 1; b < W / 2; b += 1.7) for (const [ox, oz, r] of [[b, W / 2 + 0.05, 0], [b, -W / 2 - 0.05, 0], [W / 2 + 0.05, b, 1], [-W / 2 - 0.05, b, 1]]) if (rnd() < 0.4) B.geo(S.box(), xf(x + ox, y + a, z + oz, r ? 0.08 : 0.9, 1.1, r ? 0.9 : 0.08), rnd() < 0.8 ? '#ffc56a' : '#7fd8ff', MAT.PLAIN, 1.6); }
  // the start: a gantry
  const i0 = T.closed ? 0 : Math.round(62 / main.ds), lm = main.half[i0] + main.sh[i0] + 1.2, H0 = 8.4, yy = main.y[i0], P0 = (d, u) => [main.x[i0] + main.rx[i0] * d, yy + u, main.z[i0] + main.rz[i0] * d], ha = -Math.atan2(main.tz[i0], main.tx[i0]);
  gantry(B, P0, lm, H0, ha, lamps);
  if (!T.closed) { const i1 = Math.round((T.len - 110) / main.ds), P1 = (d, u) => [main.x[i1] + main.rx[i1] * d, main.y[i1] + u, main.z[i1] + main.rz[i1] * d]; gantry(B, P1, main.half[i1] + main.sh[i1] + 1.2, H0, -Math.atan2(main.tz[i1], main.tx[i1]), lamps); }
  for (const g of T.gates) { const i = Math.round(g.s / main.ds), P = (d, u) => [main.x[i] + main.rx[i] * d, main.y[i] + u, main.z[i] + main.rz[i] * d], l = main.half[i] + main.sh[i] + 1; for (const s of [-1, 1]) { const p = P(s * l, -1); B.geo(S.box(), xf(p[0], p[1], p[2], 1.1, 9, 1.1), '#2b2f3f', MAT.CARD); for (let k2 = 0; k2 < 4; k2++) B.geo(S.box(), xf(p[0], p[1] + 1 + k2 * 2, p[2], 1.15, 1, 1.15), '#ffc21f', MAT.CARD, 0.5); } for (let d = -l; d < l; d += 1.5) { const p = P(d + 0.75, 7.2); B.geo(S.box(), xf(p[0], p[1], p[2], 0.5, 1.5, 1.5, -Math.atan2(main.tz[i], main.tx[i])), Math.round((d + l) / 1.5) & 1 ? '#ffc21f' : '#2b2f3f', MAT.CARD, 0.4); } }
}
function gantry(B, P, lm, H, a, lamps) {
  for (const s of [-1, 1]) { const p = P(s * lm, -1.5); lattice(B, p[0], p[1], p[2], 1.6, H + 1.5, '#ff7a1f', 5); }
  const n = 14; for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) { const p = P(-lm + (k + 0.5) * 2 * lm / n, H - 0.2 + r * 1.05); B.geo(S.box(), xf(p[0], p[1], p[2], 0.7, 1.05, 2 * lm / n, a), (k + r) & 1 ? '#22242e' : '#fff8e8', MAT.CARD, 0.12); }
  for (let k = 0; k < 9; k++) { const p = P(-lm + 1 + k * (2 * lm - 2) / 8, H + 2.1); B.geo(S.ball(), xf(p[0], p[1], p[2], 0.55), ['#ff6a4a', '#ffd050', '#5fd8ff'][k % 3], MAT.PLAIN, 1.8); }
}
