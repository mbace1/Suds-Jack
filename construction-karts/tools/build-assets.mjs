// Light copies of Eeri's models and paintings for the race. Run by hand:
//   npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
//   NODE_PATH=<that>/node_modules node tools/build-assets.mjs
// Reads ../eeri/assets, writes ./assets. It never writes to eeri/.
//
// 24 karts are on screen at once, so a 30k-triangle, 1024px machine becomes
// ~6k and 512px. Node names (wheels, boom, tipper…) are kept: karts.js moves them.
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const req = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { NodeIO } = await import(req.resolve('@gltf-transform/core'));
const { ALL_EXTENSIONS } = await import(req.resolve('@gltf-transform/extensions'));
const F = await import(req.resolve('@gltf-transform/functions'));
const { MeshoptSimplifier } = await import(req.resolve('meshoptimizer'));
const sharp = req('sharp');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, '../../eeri/assets'), OUT = path.join(HERE, '../assets');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;

// name → [source, triangles, texture px, clips to keep]
const MODELS = {
  dumptruck: ['dumptruck_v1', 6500, 512], forklift: ['forklift_v1', 6500, 512],
  roller: ['roller_v1', 6500, 512], excavator: ['excavator_v2', 6500, 512],
  crane: ['crane_v1', 7000, 512], pipelayer: ['pipelayer_v1', 6500, 512],
  cherrypicker: ['cherrypicker_v1', 6500, 512], floodlight: ['floodlight_v1', 6000, 512],
  compressor: ['compressor_v1', 5000, 512], generator: ['generator_v1', 4500, 512],
  wheelbarrow: ['wheelbarrow_v1', 4500, 512], rollerbot: ['rollerbot_v1', 4500, 512],
  vacbot: ['vacbot_v2', 3500, 256],
  eeri: ['eeri_v5', 7000, 512, ['sit']],
  workerbot: ['workerbot_v1', 5000, 512, []], boltbot: ['boltbot_v1', 2100, 512, []],
  hopper: ['hopper_v1', 2100, 512, []], bucket: ['bucket_v1', 2100, 512, []],
  cabledrum: ['cabledrum_v1', 2500, 256], gascart: ['gascart_v1', 2500, 256],
  jackhammer: ['jackhammer_v1', 2500, 256], goldbolt: ['token_bolt_v1', 1200, 256],
  toolbox: ['token_toolbox_v1', 1500, 256], flagbig: ['flag_big_v1', 3500, 512],
};
fs.mkdirSync(path.join(OUT, '3d'), { recursive: true });
fs.mkdirSync(path.join(OUT, '2d'), { recursive: true });

const triCount = (doc) => {
  let t = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    t += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
  }
  return t;
};

// smooth normals, but keep an edge an edge past 48 degrees
function creaseNormals(doc, prim) {
  F.unweldPrimitive(prim);
  const pos = prim.getAttribute('POSITION').getArray(), n = pos.length / 3, face = [], at = new Map();
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [i * 3, i * 3 + 3, i * 3 + 6];
    const u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[c + k] - pos[a + k]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...f) || 1; face.push([...f.map((q) => q / l), l]);
    for (let k = 0; k < 3; k++) {
      const key = [0, 1, 2].map((q) => Math.round(pos[(i + k) * 3 + q] * 4000)).join();
      (at.get(key) ?? at.set(key, []).get(key)).push(i / 3);
    }
  }
  const out = new Float32Array(pos.length), cos = Math.cos(48 * Math.PI / 180);
  for (let i = 0; i < n; i++) {
    const me = face[i / 3 | 0], key = [0, 1, 2].map((q) => Math.round(pos[i * 3 + q] * 4000)).join();
    let x = 0, y = 0, z = 0;
    for (const t of at.get(key)) { const f = face[t]; if (f[0] * me[0] + f[1] * me[1] + f[2] * me[2] > cos) { x += f[0] * f[3]; y += f[1] * f[3]; z += f[2] * f[3]; } }
    const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(out).setBuffer(doc.getRoot().listBuffers()[0]));
}

for (const [name, [src, want, px, clips]] of Object.entries(MODELS)) {
  const doc = await io.read(path.join(SRC, '3d', src + '.glb'));
  const root = doc.getRoot();
  if (name === 'vacbot') {            // state1 is the squashed one; the race has no use for it
    for (const n of root.listNodes()) if (n.getName() === 'state1') n.dispose();
  }
  for (const a of root.listAnimations()) if (!clips?.includes(a.getName())) a.dispose();
  for (const m of root.listMaterials()) {
    m.setMetallicRoughnessTexture(null).setNormalTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
    m.setMetallicFactor(0).setRoughnessFactor(0.6);
  }
  // The sliced machines ship flat per-triangle normals, so nothing shares a
  // vertex and nothing can be simplified. Drop them, weld, and rebuild after.
  const rebuild = !clips && root.listMeshes().length > 1;
  await doc.transform(F.dequantize());
  if (rebuild) for (const m of root.listMeshes()) for (const p of m.listPrimitives()) p.setAttribute('NORMAL', null).setAttribute('TANGENT', null);
  await doc.transform(F.prune(), F.weld());
  const before = triCount(doc);
  if (before > want) {
    await doc.transform(F.simplify({ simplifier: MeshoptSimplifier, ratio: want / before, error: 0.02 }));
  }
  if (rebuild) for (const m of root.listMeshes()) for (const p of m.listPrimitives()) creaseNormals(doc, p);
  if (rebuild) await doc.transform(F.weld());
  await doc.transform(
    F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [px, px], quality: 82 }),
    F.resample(), F.prune(), F.dedup(), F.quantize(),
  );
  const f = path.join(OUT, '3d', name + '.glb');
  await io.write(f, doc);
  console.log(name.padEnd(14), Math.round(before), '→', Math.round(triCount(doc)), (fs.statSync(f).size / 1024 | 0) + 'K');
}

// ---- standees: the things painted on Eeri's layers, cut out one by one ----
// Each layer is a strip with a ground band; what stands above the band and is
// separated by clear alpha is an object. They are packed into one atlas a world.
const WORLDS = {
  groundworks: ['groundworks_mid_a_v5', 'groundworks_mid_b_v5', 'groundworks_near_a_v5', 'groundworks_near_b_v5', 'groundworks_skyline_v5'],
  pipeworks: ['pipeworks_mid_a_v3', 'pipeworks_mid_b_v3', 'pipeworks_near_a_v3', 'pipeworks_far_v3'],
  grove: ['grove_mid_a_v2', 'grove_mid_b_v2', 'grove_near_a_v2', 'grove_near_b_v2', 'grove_far_v2'],
  nightshift: ['nightshift_mid_a_v2', 'nightshift_mid_b_v2', 'nightshift_near_a_v2', 'nightshift_near_b_v2', 'nightshift_far_v2'],
};
const atlas = {};
for (const [world, layers] of Object.entries(WORLDS)) {
  const cuts = [];
  for (const layer of layers) {
    const img = sharp(path.join(SRC, '2d', layer + '.webp')).ensureAlpha();
    const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = info, A = (x, y) => data[(y * W + x) * 4 + 3];
    // the ground: the first row from the top that is solid nearly all the way
    let gy = H;
    for (let y = 0; y < H; y++) { let c = 0; for (let x = 0; x < W; x += 8) if (A(x, y) > 200) c++; if (c > W / 8 * 0.93) { gy = y; break; } }
    const top = new Int32Array(W).fill(-1);
    for (let x = 0; x < W; x++) for (let y = 0; y < gy - 14; y++) if (A(x, y) > 120) { top[x] = y; break; }
    let a = -1, gap = 0;
    const flush = (b) => {
      if (a < 0) return;
      let y0 = gy; for (let x = a; x <= b; x++) if (top[x] >= 0 && top[x] < y0) y0 = top[x];
      const w = b - a + 1, h = gy - y0;
      if (w > 60 && h > 60 && a > 6 && b < W - 7 && w < 1400) cuts.push({ layer, x: a, y: y0, w, h });
      a = -1;
    };
    let last = -1;
    for (let x = 0; x < W; x++) {
      if (top[x] >= 0) { if (a < 0) a = x; last = x; gap = 0; } else if (a >= 0 && ++gap > 10) flush(last);
    }
    flush(last);
  }
  // drop repeats: the layers reuse their objects
  const keep = [];
  for (const c of cuts) if (!keep.some((k) => Math.abs(k.w - c.w) < 12 && Math.abs(k.h - c.h) < 12)) keep.push(c);
  keep.sort((p, q) => q.h - p.h);
  const S = 0.62, AW = 2048; let x = 4, y = 4, row = 0; const comps = [], rects = [];
  for (const c of keep.slice(0, 26)) {
    const w = Math.round(c.w * S), h = Math.round(c.h * S);
    if (x + w + 8 > AW) { x = 4; y += row + 8; row = 0; }
    const input = await sharp(path.join(SRC, '2d', c.layer + '.webp')).extract({ left: c.x, top: c.y, width: c.w, height: c.h }).resize(w, h).png().toBuffer();
    comps.push({ input, left: x, top: y }); rects.push([x, y, w, h, c.layer.split('_')[1]]);
    x += w + 8; row = Math.max(row, h);
  }
  const AH = Math.ceil((y + row + 4) / 4) * 4;
  await sharp({ create: { width: AW, height: AH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(comps).webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(OUT, '2d', `stand_${world}.webp`));
  atlas[world] = { w: AW, h: AH, rects };
  console.log(world, rects.length, 'standees', AW + 'x' + AH);
}
fs.writeFileSync(path.join(OUT, '2d', 'standees.json'), JSON.stringify(atlas));

// ---- four greyscale materials in one picture: R packed, G felt, B card, A gritty
const ch = await Promise.all(['packed', 'felt', 'card', 'gritty'].map((n) =>
  sharp(path.join(SRC, '2d', n + '_detail_v2.png')).greyscale().removeAlpha().extractChannel(0).raw().toBuffer()));
const px = Buffer.alloc(512 * 512 * 3), al = Buffer.alloc(512 * 512 * 3);
for (let i = 0; i < 512 * 512; i++) { px[i * 3] = ch[0][i]; px[i * 3 + 1] = ch[1][i]; px[i * 3 + 2] = ch[2][i]; al[i * 3] = al[i * 3 + 1] = al[i * 3 + 2] = ch[3][i]; }
await sharp(px, { raw: { width: 512, height: 512, channels: 3 } }).webp({ quality: 80 }).toFile(path.join(OUT, '2d', 'detail.webp'));
await sharp(path.join(SRC, '2d', 'flute_detail_v2.png')).greyscale().webp({ quality: 80 }).toFile(path.join(OUT, '2d', 'flute.webp'));
await sharp(path.join(SRC, '2d', 'balsa_detail_v2.png')).greyscale().webp({ quality: 80 }).toFile(path.join(OUT, '2d', 'balsa.webp'));
