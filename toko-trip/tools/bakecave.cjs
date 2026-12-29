// bakecave.cjs [RAYS=128] : the light the cave's own stone passes on → cave/light/cave.bin
// Opens the cave, takes its rock, works out what each source puts straight on every triangle (the
// same formulas as cave/js/light.js, plus shadows), then lets it go round four times. Run it again
// whenever the rock or a lamp moves (test/cave.cjs says when the file is stale).
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const RAYS = +(process.argv[2] || 128), ROOT = path.resolve(__dirname, '..', '..'), OUT = path.join(__dirname, '..', 'cave', 'light', 'cave.bin'), M = { '.html': 'text/html', '.js': 'text/javascript' };
async function work(RAYS) {
  const W = __cave, F = W.field, THREE = W.THREE, { MeshBVH } = await import('three-mesh-bvh'), { GRID } = await import(new URL('./js/bounce.js?v=1', document.baseURI)); W.pause();
  const pos = []; for (const m of [W.parts.rock.rock, W.parts.rock.bed]) { const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count; for (let k = 0; k < n; k++) { const i = I ? I.getX(k) : k; pos.push(P.getX(i), P.getY(i), P.getZ(i)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); const N = pos.length / 9; g.setIndex(new THREE.BufferAttribute(new Uint32Array(N * 3).map((_, i) => i), 1)); const bvh = new MeshBVH(g), idx = g.index.array;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), ray = new THREE.Ray(), S = F.SUN, HO = V(F.HOLE.x, F.HOLE.y, F.HOLE.z), sm = F.smooth, ALB = 0.27, [NX, NY, NZ] = GRID.n, C = NX * NY * NZ, t0 = performance.now();
  const seen = (o, to) => { const d = to.clone().sub(o), l = d.length(); ray.origin.copy(o); ray.direction.copy(d.divideScalar(l)); return !bvh.raycastFirst(ray, THREE.DoubleSide, 0, l - 0.3); };
  // straight light on a point facing n: day, blue glass, pink glass, floods (1 is the source's own colour)
  function direct(p, n) {
    const o = p.clone().addScaledVector(n, 0.05), out = [0, 0, 0, 0], sunk = Math.exp(-0.16 * Math.max(0, F.WATER - p.y));
    const ns = n.dot(S), off = F.offHole(p.x, p.y, p.z); if (ns > 0 && off < 0.1 && p.y < F.HOLE.y) out[0] += ns * sm(0.1, -0.42, off);
    const a = HO.clone().sub(p), a2 = a.lengthSq(), an = a.clone().divideScalar(Math.sqrt(a2)), k = Math.max(0, n.dot(an)) * Math.max(0, an.y) / (a2 + 7); if (k > 1e-4 && seen(o, HO.clone().addScaledVector(an, -0.6))) out[0] += k * 3.9;
    const u = Math.atan2(p.x - F.MID.x, F.MID.z - p.z);
    for (const du of [-0.35, 0, 0.35]) { const v = Math.min(F.LINE.u1, Math.max(F.LINE.u0, u + du)), q = F.LINE.at((v - F.LINE.u0) / (F.LINE.u1 - F.LINE.u0) * (F.LINE.n - 1)), d = q.clone().sub(p), l = Math.max(0.05, d.length()), f = Math.max(0, n.dot(d) / l) / (l * (0.3 * l + 1) + 0.42) * sm(3, 1.7, Math.abs(u)) / 3; if (f < 1e-4 || !seen(o, q)) continue; const h = sm(-0.95, 1.05, v); out[1] += f * (1 - h); out[2] += f * h; }
    for (const h of F.HALOS) { const e = h.at.clone().sub(p), e2 = e.lengthSq(), en = e.clone().divideScalar(Math.sqrt(e2)), aim = h.to.clone().sub(h.at).normalize(), f = sm(0.52, 0.93, -en.dot(aim)) * Math.max(0, n.dot(en)) / (e2 * 0.8 + 0.55); if (f > 1e-4 && seen(o, h.at.clone().addScaledVector(aim, 0.1))) out[3] += f; }
    return out.map(v => v * sunk);
  }
  const A = V(0, 0, 0), B = V(0, 0, 0), D = V(0, 0, 0), ids = new Map(), P3 = [], N3 = [], E0 = [];
  const face = (i, dir) => { let k = ids.get(i); if (k !== undefined) return k; A.fromArray(pos, i * 9); B.fromArray(pos, i * 9 + 3); D.fromArray(pos, i * 9 + 6); const c = A.clone().add(B).add(D).divideScalar(3), n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(); if (n.dot(dir) > 0) n.negate(); k = P3.length; ids.set(i, k); P3.push(c); N3.push(n); E0.push(direct(c, n)); return k; };
  const dirs = Array.from({ length: RAYS }, (_, i) => { const y = 1 - 2 * (i + 0.5) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.399963; return V(r * Math.cos(a), y, r * Math.sin(a)); });
  const hits = new Int32Array(C * RAYS).fill(-1), bad = new Uint8Array(C); let live = 0;
  for (let z = 0, c = 0; z < NZ; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, c++) {
    const o = V(...[x, y, z].map((q, i) => GRID.min[i] + (q + 0.5) / GRID.n[i] * GRID.size[i]));
    if (!F.inside(o.x, o.y, o.z) || o.y < F.bedHeight(o.x, o.z) || F.COLUMNS.some(k => Math.hypot(o.x - k.x, o.z - k.z) < k.r * 1.15)) { bad[c] = 1; continue; } live++;
    dirs.forEach((d, i) => { ray.origin.copy(o); ray.direction.copy(d); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 40); if (!h || (o.y > F.WATER && h.point.y < F.WATER)) return; hits[c * RAYS + i] = face(idx[h.faceIndex * 3] / 3 | 0, d); }); }
  let L = E0.map(e => e.slice()), E = new Float32Array(C * 4);
  const fill = () => { const b = bad.slice(); for (let pass = 0; pass < 5; pass++) { const was = b.slice(); for (let z = 0, c = 0; z < NZ; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, c++) { if (!was[c]) continue; let n = 0; const s = [0, 0, 0, 0];
    for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + i, Y = y + j, Z = z + k; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= NY || Z >= NZ) continue; const q = (Z * NY + Y) * NX + X; if (was[q]) continue; n++; for (let v = 0; v < 4; v++) s[v] += E[q * 4 + v]; } if (n) { for (let v = 0; v < 4; v++) E[c * 4 + v] = s[v] / n; b[c] = 0; } } } };
  const at = (p, n) => { const f = [p.x + n.x * 0.55, p.y + n.y * 0.55, p.z + n.z * 0.55].map((q, i) => Math.min(GRID.n[i] - 1, Math.max(0, Math.floor((q - GRID.min[i]) / GRID.size[i] * GRID.n[i])))), c = (f[2] * NY + f[1]) * NX + f[0]; return E.subarray(c * 4, c * 4 + 4); };
  for (let pass = 0; pass < 4; pass++) { E.fill(0); for (let c = 0; c < C; c++) { if (bad[c]) continue; for (let i = 0; i < RAYS; i++) { const h = hits[c * RAYS + i]; if (h < 0) continue; for (let v = 0; v < 4; v++) E[c * 4 + v] += L[h][v] * ALB / RAYS; } } fill(); if (pass < 3) L = E0.map((e, k) => { const s = at(P3[k], N3[k]); return e.map((q, v) => q + s[v]); }); }
  const top = [0, 0, 0, 0], sum = [0, 0, 0, 0]; for (let i = 0; i < E.length; i++) { top[i % 4] = Math.max(top[i % 4], E[i]); if (!bad[i >> 2]) sum[i % 4] += E[i] / live; }
  return { bytes: Array.from(E, v => Math.min(255, Math.round(Math.sqrt(v / GRID.top) * 255))), live, tris: N, faces: P3.length, top, mean: sum, secs: Math.round((performance.now() - t0) / 1000) };
}
(async () => {
  const s = http.createServer((q, r) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': M[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 64, height: 64 } }); p.on('pageerror', e => { console.log('ERR', e.stack); process.exit(1); });
  await p.goto(`http://127.0.0.1:${s.address().port}/toko-trip/cave/`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__cave?.ready, null, { timeout: 60000 });
  const { bytes, ...r } = await p.evaluate(work, RAYS); fs.writeFileSync(OUT, Buffer.from(bytes)); fs.writeFileSync(OUT.replace('.bin', '.from'), await p.evaluate(`(${require('./print.cjs')})([__cave.parts.rock.rock, __cave.parts.rock.bed])`)); console.log(JSON.stringify(r), bytes.length >> 10, 'KB,', require('zlib').gzipSync(Buffer.from(bytes)).length >> 10, 'KB packed'); await b.close(); s.close();
})();
