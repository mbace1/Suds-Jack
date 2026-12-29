// bakecove.cjs [RAYS=96] : light that has touched something first, round the cove's seat → cove/light/nook.bin
// Opens the page, takes everything solid near the seat, and asks from the middle of every cell what
// can be seen: how much sky, and what stands in its way, how bright. Run it again whenever anything by
// the seat moves (test/smoke.cjs says when the file is stale). Four windows share the work.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const RAYS = +(process.argv[2] || 96), ROOT = path.resolve(__dirname, '..', '..'), OUT = path.join(__dirname, '..', 'cove', 'light', 'nook.bin'), PARTS = 4;
const M = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
function work([part, PARTS, RAYS]) {
  const T = window.__tt, d = T.debug, { GRID, BVH, THREE, terrain, jungleAt } = d.bake, yaw = T.chair.yaw + Math.PI, cs = Math.cos(yaw), sn = Math.sin(yaw), cx = T.chair.p[0], cz = T.chair.p[2];
  const SAND = [0.685, 0.560, 0.390], pos = [], alb = [], v = new THREE.Vector3(), box = new THREE.Box3();
  d.capture(true); T.scene.updateMatrixWorld(true);
  T.scene.traverse(m => {                                     // everything solid within nine metres
    if (!m.isMesh || m.isInstancedMesh || !m.visible || !['CoveMaterial', 'MeshStandardMaterial', 'MeshLambertMaterial'].includes(m.material.type) || m.geometry.attributes.aBend) return;
    for (let p = m; p; p = p.parent) if (!p.visible) return;
    const g = m.geometry, P = g.attributes.position, K = g.attributes.color, A = g.attributes.aKind, I = g.index, n = (I ? I.count : P.count) / 3, w = new THREE.Vector3(), tri = [0, 0, 0];
    for (let t = 0; t < n; t++) { let near = 0; const q = [], c = [0, 0, 0];
      for (let k = 0; k < 3; k++) { const i = I ? I.getX(t * 3 + k) : t * 3 + k; w.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (Math.hypot(w.x - cx, w.z - cz) < 9) near = 1; q.push(w.x, w.y, w.z);
        if (K) { c[0] += K.getX(i) / 3; c[1] += K.getY(i) / 3; c[2] += K.getZ(i) / 3; } }
      if (!near) continue; pos.push(...q);
      if (m === terrain) { const j = jungleAt(q[0], q[2]); alb.push(...SAND.map((s, i) => s * (1 - j) + [0.13, 0.13, 0.05][i] * j), 1); }
      else { const kind = A ? A.getX(I ? I.getX(t * 3) : t * 3) : 0, f = Math.abs(kind - 1) < 0.5 ? 0.85 : 1; if (!K) c.fill(0.25); alb.push(c[0] * f, c[1] * f, c[2] * f, 0); } }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); const N = pos.length / 9;
  const order = new Uint32Array(N * 3).map((_, i) => i); g.setIndex(new THREE.BufferAttribute(order, 1)); const bvh = new BVH(g), idx = g.index.array;
  const suns = [[0.34, 0.16, 0.93], [0.3, 0.055, 0.95], T.MOODS[2].sunDir.toArray?.() || T.MOODS[2].sunDir].map(s => new THREE.Vector3(...s).normalize()), F = d.fireSpot, fire = new THREE.Vector3(F[0], F[1] - 0.92 + 0.40, F[2]);
  const ray = new THREE.Ray(), hit = new THREE.Vector3(), nrm = new THREE.Vector3(), to = new THREE.Vector3(), [NX, NY, NZ] = GRID.n, out = [];
  const dirs = Array.from({ length: RAYS }, (_, i) => { const y = 1 - 2 * (i + 0.5) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.399963; return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)); });
  const blocked = (o, dir, far) => { ray.origin.copy(o); ray.direction.copy(dir); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, far); return !!h; };
  for (let z = 0, c = 0; z < NZ; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, c++) {
    if (c % PARTS !== part) continue;
    const l = [x, y, z].map((q, i) => GRID.min[i] + (q + 0.5) / GRID.n[i] * GRID.size[i]), o = new THREE.Vector3(cx + l[0] * cs + l[2] * sn, l[1], cz - l[0] * sn + l[2] * cs);
    let sky = 0, inside = 0, hits = 0, sx = 0, sy = 0, sz = 0, fr = 0, up = 0; const a = [0, 0, 0], lit = [0, 0, 0];
    for (const dir of dirs) { ray.origin.copy(o); ray.direction.copy(dir); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 12);
      if (!h && dir.y > -0.02) { sky++; sx += dir.x; sy += dir.y; sz += dir.z; continue; }
      if (!h) { hits++; a[0] += 0.55; a[1] += 0.75; a[2] += 0.9; up += 0.8; lit[0] += 0.8; lit[1] += 0.8; lit[2] += 0.8; continue; }        // the sea, or sand far off
      const t = h.faceIndex, i = idx[t * 3] / 3 | 0; nrm.copy(h.face.normal); if (nrm.dot(dir) > 0) { inside++; nrm.negate(); }
      hits++; for (let k = 0; k < 3; k++) a[k] += alb[i * 4 + k] / SAND[k];
      hit.copy(h.point).addScaledVector(nrm, 0.012);
      // sky on it: one look straight out and one up is enough for a second-hand light
      up += (blocked(hit, nrm, 6) ? 0.15 : 0.5 + 0.5 * Math.max(0, nrm.y)) * (blocked(hit, to.set(nrm.x * 0.5, 1, nrm.z * 0.5).normalize(), 6) ? 0.45 : 1);
      suns.forEach((s, k) => { const f = nrm.dot(s); if (f > 0.01 && !blocked(hit, s, 14)) lit[k] += Math.min(4, f / s.y); });
      to.copy(fire).sub(hit); const D = to.length(), f = nrm.dot(to) / D; if (f > 0 && D < 9 && !blocked(hit, to.divideScalar(D), D - 0.25)) fr += f / Math.max(0.12, D * D) * (alb[i * 4] + alb[i * 4 + 1]) * 0.5; }
    const n = RAYS, H = Math.max(1, hits), by = v => Math.max(0, Math.min(255, Math.round(v * 255)));
    out.push([c, inside / n > 0.22 ? 1 : 0, by(2 * sx / n + 128 / 255), by(2 * sy / n + 128 / 255), by(2 * sz / n + 128 / 255), by(sky / n), ...a.map(q => by((hits ? q / H : 1) / 1.6)), ...lit.map(q => by((hits ? q / H : 1) / 4)), by(hits ? up / H : 1), by(Math.sqrt(fr / H))]);
  }
  // directions are kept as you sit, not as the world lies
  for (const r of out) { const X = r[2] - 128, Z = r[4] - 128; r[2] = Math.round(X * cs - Z * sn) + 128; r[4] = Math.round(X * sn + Z * cs) + 128; }
  return { out, tris: N, n: GRID.n };
}
(async () => {
  const s = http.createServer((q, r) => { let p = new URL(q.url, 'http://x').pathname; if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': M[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const t0 = Date.now(), parts = await Promise.all(Array.from({ length: PARTS }, async (_, i) => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 64, height: 64 } }); p.on('pageerror', e => { console.log('ERR', e.message); process.exit(1); });
    await p.goto(`http://127.0.0.1:${s.address().port}/toko-trip/`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__tt?.debug?.sky?.(), null, { timeout: 60000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => window.__tt.renderer.setAnimationLoop(null)); const r = await p.evaluate(work, [i, PARTS, RAYS]); r.print = await p.evaluate(`(${require('./print.cjs')})([__tt.debug.bake.statics])`); await b.close(); return r; }));
  const [NX, NY, NZ] = parts[0].n, C = NX * NY * NZ, B = Buffer.alloc(C * 12), bad = new Uint8Array(C); let dead = 0;
  for (const p of parts) for (const r of p.out) { bad[r[0]] = r[1]; dead += r[1]; for (let k = 0; k < 12; k++) B[r[0] * 12 + k] = r[2 + k]; }
  // a cell inside a board or under the sand knows nothing: it takes its neighbours' word
  for (let pass = 0; pass < 8 && bad.some(Boolean); pass++) { const was = bad.slice();
    for (let z = 0, c = 0; z < NZ; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, c++) { if (!was[c]) continue; const sum = new Float64Array(12); let n = 0;
      for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + i, Y = y + j, Z = z + k; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= NY || Z >= NZ) continue; const q = (Z * NY + Y) * NX + X; if (was[q]) continue; n++; for (let b = 0; b < 12; b++) sum[b] += B[q * 12 + b]; }
      if (n) { for (let b = 0; b < 12; b++) B[c * 12 + b] = Math.round(sum[b] / n); bad[c] = 0; } } }
  fs.writeFileSync(OUT, B); fs.writeFileSync(OUT.replace('.bin', '.from'), parts[0].print); console.log(`${C} cells, ${RAYS} rays, ${parts[0].tris} triangles, ${dead} inside something, ${Math.round((Date.now() - t0) / 1000)} s, ${B.length >> 10} KB, ${require('zlib').gzipSync(B).length >> 10} KB packed`); s.close();
})();
