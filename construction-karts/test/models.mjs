// The machines as files: node construction-karts/test/models.mjs
// A wheel is round about its own axle and stands on the floor. That is the one
// thing a picture of a parked machine cannot show and a race shows at once.
import fs from 'node:fs';
import { MACHINES, DRIVERS } from '../js/data.js?v=6';
let bad = 0, n = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('FAIL', s); } };
const read = (id) => { const b = fs.readFileSync(new URL(`../assets/3d/${id}.glb`, import.meta.url)), l = b.readUInt32LE(12); return { j: JSON.parse(b.subarray(20, 20 + l)), bin: b.subarray(28 + l) }; };
for (const m of MACHINES) {
  const { j, bin } = read(m.id), up = {}; j.nodes.forEach((q) => q.children?.forEach((c) => { up[c] = q; }));
  let wheels = 0, tris = 0; for (const q of j.meshes) for (const p of q.primitives) tris += j.accessors[p.indices].count / 3; ok(tris < 10500, `${m.id}: ${tris} triangles`);
  j.nodes.forEach((q, i) => {
    if (!/^(wheel[FMRL]|drum)$/.test(q.name)) return; wheels++; const [, y] = q.translation, mesh = j.nodes[q.children[0]], a = j.accessors[j.meshes[mesh.mesh].primitives[0].attributes.POSITION], v = j.bufferViews[a.bufferView];
    let r = 0; const edge = new Set(); const at = (k, c) => bin.readFloatLE(v.byteOffset + k * 12 + c * 4); for (let k = 0; k < a.count; k++) r = Math.max(r, Math.hypot(at(k, 0), at(k, 1))); for (let k = 0; k < a.count; k++) if (Math.hypot(at(k, 0), at(k, 1)) > r * 0.9) edge.add(Math.floor((Math.atan2(at(k, 1), at(k, 0)) + Math.PI) / 6.2832 * 12) % 12);
    ok(Math.abs(r - y) < y * 0.07, `${m.id} ${q.name}: reaches ${r.toFixed(3)} from an axle ${y.toFixed(3)} up`); ok(edge.size >= 11, `${m.id} ${q.name}: rim on ${edge.size} of 12 sides`); ok(up[i]?.name === 'body', `${m.id} ${q.name} hangs on the body`);
  });
  ok(wheels > 0 || m.wheels || ['excavator', 'crane', 'pipelayer'].includes(m.id), `${m.id} has wheels`);
}
for (const d of DRIVERS) ok(fs.existsSync(new URL(`../assets/3d/${d.as ?? d.id}.glb`, import.meta.url)) && (!d.as || d.tint), `rider ${d.id}`);
console.log(`${n - bad}/${n} ok`); process.exit(bad ? 1 : 0);
