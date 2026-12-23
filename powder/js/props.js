// Props — the set dressing, and where the surrealism actually lives. Placed
// deterministically per tile from a seeded RNG, so the world is the same every
// run. Nothing spawns on the canyon floor: the rift is the racing line.
//
// New this pass: the BRIDGES. Each road crossing is carried over the rift on
// a deck between the rims, with piers down to the floor. The deck is drivable
// (terrain.groundUnder knows about it) and the floor under it is runnable.
// The bridge is placed by the one tile that contains the canyon centreline at
// that crossing, so it is built exactly once.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, SUN_DIR } from './palette.js?v=13';

/** Knock a stock solid out of true, the same way at every shared corner. */
function rough(geo, amt, foot = false) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = (a, b, c) => { const s = Math.sin(Math.round(x * 50) * a + Math.round(y * 50) * b + Math.round(z * 50) * c) * 43758.5; return (s - Math.floor(s)) - 0.5; };
    const k = foot && Math.abs(y) > 0.49 ? 0.4 : 1;
    p.setXYZ(i, x + r(1.1, 2.7, 3.9) * 2 * amt * k, y + (foot ? r(5.3, 0.9, 2.2) * amt * k : r(5.3, 0.9, 2.2) * 2 * amt), z + r(2.3, 4.1, 0.7) * 2 * amt * k);
  }
  return geo;
}

// v12: the LIGHT ON THE ROCKS, painted into them. "Flat black shapes with no
// shading that read as holes": the route runs toward a low sun, so the face of
// every rock you drive at is its shadow side, and all a Lambert material had
// for that side was one flat fill at a tenth of the sand's brightness. Real
// stone on white sand is lit by the sand and the sky from every side. So: a
// warm key from the sun, a violet one over the driver's shoulder (the one that
// shapes the side you see), light coming up off the sand, and a cap of powder
// lying on whatever is flat enough to hold it. Static things under a fixed
// sun, so it is worked out once, when a tile is built, and costs nothing after.
const nrm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
const TO_SUN = nrm(-SUN_DIR[0], -SUN_DIR[1] + 0.12, -SUN_DIR[2]);
const TO_EYE = nrm(-0.75, 0.42, 0.62);
const _cap = new THREE.Color(PAL.dune);
function lit(g, base, cap) {
  g.computeVertexNormals();                               // unindexed: one normal a facet
  g.computeBoundingBox();
  const N = g.attributes.normal, P = g.attributes.position, n = N.count;
  const y0 = g.boundingBox.min.y, h = Math.max(0.01, g.boundingBox.max.y - y0);
  const own = g.attributes.color, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = N.getX(i), y = N.getY(i), z = N.getZ(i);
    const sun = Math.max(0, x * TO_SUN[0] + y * TO_SUN[1] + z * TO_SUN[2]);
    const eye = Math.max(0, x * TO_EYE[0] + y * TO_EYE[1] + z * TO_EYE[2]);
    const up = Math.max(0, y), k = (P.getY(i) - y0) / h;
    let r = own ? own.getX(i) : base.r, gg = own ? own.getY(i) : base.g, b = own ? own.getZ(i) : base.b;
    if (cap && y > 0.62) {
      const c = Math.min(1, (y - 0.62) * 5) * 0.62;
      r += (_cap.r - r) * c; gg += (_cap.g - gg) * c; b += (_cap.b - b) * c;
    }
    const foot = 0.72 + 0.28 * Math.min(1, k * 2.2);       // it sits IN the sand
    col[i * 3]     = r  * foot * (0.40 + sun * 1.05 + eye * 0.62 + up * 0.22);
    col[i * 3 + 1] = gg * foot * (0.36 + sun * 0.90 + eye * 0.54 + up * 0.21);
    col[i * 3 + 2] = b  * foot * (0.48 + sun * 0.72 + eye * 0.70 + up * 0.28);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

export function makePropKit() {
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  return {
    geo: {
      slab: new THREE.BoxGeometry(1, 1, 1),
      spire: rough(new THREE.CylinderGeometry(0.10, 1, 1, 6, 4), 0.16, true),
      rock: rough(new THREE.DodecahedronGeometry(1, 0), 0.22),
      shard: new THREE.OctahedronGeometry(1, 0),
      bar: new THREE.BoxGeometry(1, 1, 1),
      scrub: new THREE.ConeGeometry(1, 1, 4),
      pier: new THREE.CylinderGeometry(1, 1.3, 1, 8),
    },
    mat: {
      mono: lam(PAL.monolith), monoLit: lam(PAL.monoLit),
      arch: lam(PAL.stoneDark), rock: lam(PAL.stone), rockDark: lam(PAL.stoneDark),
      // it turns, so it cannot carry baked light; the lift is its sky
      floater: new THREE.MeshLambertMaterial({ color: PAL.stoneDark, emissive: 0x3c2e50, flatShading: true }),
      scrub: lam(PAL.scrub),
      bridge: lam(PAL.bridge), bridgeLit: lam(PAL.bridgeLit),
      glow: new THREE.MeshBasicMaterial({ color: PAL.glow }),
      // props are merged per tile, so their colour lives in a vertex attribute,
      // and since v12 their light does too (see `lit` below)
      baked: new THREE.MeshBasicMaterial({ vertexColors: true }),
    },
    // landmarks from the Blender pipeline: [{ name, geo, radius }], filled in
    // by main.js once models.js has loaded them. Empty means none.
    landmarks: [],
  };
}

export function populate(terrain, group, i, j, TILE) {
  const rnd = terrain.rng(i, j);
  const k = terrain.kit;
  const x0 = i * TILE - TILE / 2, z0 = j * TILE - TILE / 2;
  const _c = {}, _r = {};

  // v12: the line the arrows draw is kept clear (route.js); the random draws
  // still happen, so everything else stands where it always stood
  const onWay = (x, z, room) => !!terrain.clearOf && terrain.clearOf(x, z, room);
  const place = (mesh, x, z, lift = 0) => {
    mesh.position.set(x, terrain.height(x, z) + lift, z);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };

  const cMid = terrain.canyon(x0 + TILE / 2, z0 + TILE / 2, _c);
  const overRift = cMid.d < 1.25 && cMid.df > 0.4;

  // ---- the bridge, if a crossing runs through this tile over the rift -----
  const road = terrain.roadAt(z0 + TILE / 2, _r);
  if (road.z >= z0 && road.z < z0 + TILE) {
    const cx = terrain.canyonX(road.z);
    if (cx >= x0 && cx < x0 + TILE) {
      const c = terrain.canyon(cx, road.z, _c);
      if (c.df > 0.4) {
        const span = c.W * 1.12;
        const yl = terrain.plain(cx - span, road.z) + 1.2, yr = terrain.plain(cx + span, road.z) + 1.2;
        const deck = new THREE.Mesh(k.geo.slab, k.mat.bridgeLit);
        deck.scale.set(span * 2 + 6, 2.4, 15);
        deck.position.set(cx, (yl + yr) / 2 - 1.2, road.z);
        deck.rotation.z = Math.atan2(yr - yl, span * 2);
        deck.castShadow = true; deck.receiveShadow = true;
        group.add(deck);
        for (const side of [-1, 1]) {           // parapets
          const p = new THREE.Mesh(k.geo.slab, k.mat.bridge);
          p.scale.set(span * 2 + 6, 1.6, 0.8);
          p.position.set(cx, (yl + yr) / 2 + 0.9, road.z + side * 7.4);
          p.rotation.z = deck.rotation.z;
          group.add(p);
        }
        const n = Math.max(2, Math.round(span / 22));   // piers down to the floor
        for (let s = 1; s < n; s++) {
          const x = cx - span + (2 * span) * s / n;
          if (onWay(x, road.z, 11)) continue;             // no pier in the middle of the road under it
          const floor = terrain.height(x, road.z);
          const top = yl + (yr - yl) * s / n - 1.2;
          const pier = new THREE.Mesh(k.geo.pier, k.mat.bridge);
          const h = Math.max(4, top - floor + 2);
          pier.scale.set(2.2, h, 2.2);
          pier.position.set(x, floor + h / 2 - 2, road.z);
          pier.castShadow = true;
          group.add(pier);
          // a pier is a boulder as far as the sled is concerned
          (group.userData.rocks = group.userData.rocks || []).push({ x, z: road.z, r: 2.6 });
        }
      }
    }
  }

  // ---- monoliths: rows of slabs, too regular to be natural ---------------
  if (!overRift && rnd() < 0.16) {
    const n = 2 + Math.floor(rnd() * 4);
    const bx = x0 + rnd() * TILE, bz = z0 + rnd() * TILE;
    const ang = rnd() * Math.PI, h = 16 + rnd() * 26;
    for (let s = 0; s < n; s++) {
      const d = s * (9 + rnd() * 5);
      const x = bx + Math.cos(ang) * d, z = bz + Math.sin(ang) * d;
      if (terrain.roadAt(z, _r).on) continue;
      const m = new THREE.Mesh(k.geo.slab, s % 2 ? k.mat.monoLit : k.mat.mono);
      const hh = h * (1 - s * 0.13);
      m.scale.set(3.4 + rnd() * 2, hh, 1.4 + rnd());
      m.rotation.y = ang + (rnd() - 0.5) * 0.3;
      m.rotation.z = (rnd() - 0.5) * 0.06;
      if (!onWay(x, z)) place(m, x, z, hh / 2 - 1.5);
    }
  }

  // ---- a landmark from the pipeline, when any are registered -------------
  // The random draw happens ONLY when landmarks exist, so a world without
  // them lays out exactly as it did before they were possible.
  const L = k.landmarks;
  if (L && L.length && !overRift && rnd() < 0.06) {
    const x = x0 + rnd() * TILE, z = z0 + rnd() * TILE;
    if (!terrain.roadAt(z, _r).on && !onWay(x, z, 40)) {
      const l = L[Math.floor(rnd() * L.length) % L.length];
      const m = new THREE.Mesh(l.geo, k.mat.baked);
      m.rotation.y = rnd() * Math.PI * 2;
      place(m, x, z, 0);
      (group.userData.rocks = group.userData.rocks || []).push({ x, z, r: l.radius });
    }
  }

  // ---- an arch, with nothing holding it up -------------------------------
  if (!overRift && rnd() < 0.07) {
    const x = x0 + rnd() * TILE, z = z0 + rnd() * TILE;
    const span = 26 + rnd() * 30, rise = 18 + rnd() * 18;
    const g = new THREE.Group();
    const segs = 9;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, a = Math.PI * t;
      const m = new THREE.Mesh(k.geo.bar, k.mat.arch);
      m.position.set(-Math.cos(a) * span / 2, Math.sin(a) * rise, 0);
      m.scale.set(span / segs * 1.25, 4.5 + Math.sin(a) * 2.5, 5 + rnd() * 2);
      m.rotation.z = -a + Math.PI / 2;
      m.castShadow = true;
      g.add(m);
    }
    g.rotation.y = rnd() * Math.PI;
    g.position.set(x, terrain.height(x, z) - 2, z);
    if (!onWay(x, z, span / 2 + 10)) group.add(g);
  }

  // ---- floating rock ------------------------------------------------------
  if (rnd() < 0.12) {
    const x = x0 + rnd() * TILE, z = z0 + rnd() * TILE;
    const r = 3 + rnd() * 7;
    const m = new THREE.Mesh(k.geo.rock, k.mat.floater);
    m.scale.set(r, r * (0.5 + rnd() * 0.5), r * (0.8 + rnd() * 0.5));
    m.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3);
    place(m, x, z, 22 + rnd() * 46);
    m.userData.spin = (rnd() - 0.5) * 0.09;
    m.userData.bob = rnd() * 6.28;
    m.userData.y0 = m.position.y;
    (group.userData.floaters = group.userData.floaters || []).push(m);
    if (rnd() < 0.5) {
      const s = new THREE.Mesh(k.geo.shard, k.mat.floater);
      s.scale.setScalar(r * 0.3);
      s.position.set(m.position.x + r * 2.2, m.position.y - r * 0.6, m.position.z + r);
      s.castShadow = true;
      group.add(s);
    }
  }

  // ---- rock litter, off the floor and off the roads ----------------------
  const rocks = 3 + Math.floor(rnd() * 5);
  for (let s = 0; s < rocks; s++) {
    const x = x0 + rnd() * TILE, z = z0 + rnd() * TILE;
    const c = terrain.canyon(x, z, _c);
    if (c.d < 0.75 && c.df > 0.4) continue;
    if (terrain.roadAt(z, _r).off < 14) continue;
    const r = 1.1 + rnd() * 3.4;
    const m = new THREE.Mesh(k.geo.rock, rnd() < 0.5 ? k.mat.rock : k.mat.rockDark);
    m.scale.set(r, r * (0.5 + rnd() * 0.5), r * (0.7 + rnd() * 0.6));
    m.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3);
    if (onWay(x, z)) continue;
    place(m, x, z, -r * 0.35);
    (group.userData.rocks = group.userData.rocks || []).push({ x, z, r: r * 1.1 });
  }

  // ---- spires ------------------------------------------------------------
  if (!overRift && rnd() < 0.2) {
    const n = 1 + Math.floor(rnd() * 3);
    for (let s = 0; s < n; s++) {
      const x = x0 + rnd() * TILE, z = z0 + rnd() * TILE;
      if (terrain.roadAt(z, _r).off < 12) continue;
      const h = 14 + rnd() * 34;
      const m = new THREE.Mesh(k.geo.spire, k.mat.rockDark);
      m.scale.set(2.2 + rnd() * 2, h, 2.2 + rnd() * 2);
      m.rotation.y = rnd() * 3;
      if (!onWay(x, z)) place(m, x, z, h / 2 - 2);
    }
  }

  // ---- scrub -------------------------------------------------------------
  for (let s = 0; s < 6; s++) {
    const x = x0 + rnd() * TILE, z = z0 + rnd() * TILE;
    const c = terrain.canyon(x, z, _c);
    if (c.d < 0.6 && c.df > 0.4) continue;
    if (terrain.roadAt(z, _r).on) continue;
    const r = 0.5 + rnd() * 1.1;
    const m = new THREE.Mesh(k.geo.scrub, k.mat.scrub);
    m.scale.set(r, r * 1.6, r); m.rotation.y = rnd() * 3;
    m.position.set(x, terrain.height(x, z) + r * 0.6, z);
    if (!onWay(x, z, 8)) group.add(m);
  }
}

/**
 * Bake a tile's props down to ONE mesh.
 *
 * Measured before this existed: 1420 prop meshes across the 121 streamed
 * tiles for 30k triangles — about 21 triangles per draw call, and every one
 * of them drawn TWICE, once into the shadow map and once into the world pass.
 * The frame was call-bound, not geometry-bound, which is the one kind of cost
 * that hurts a real GPU as much as it hurts the software rasteriser here.
 *
 * Everything except the floaters is static once placed, and they all share a
 * handful of geometries and a flat Lambert colour, so the colour can move to
 * a vertex attribute and the lot merges. The floaters spin and bob, so they
 * stay real meshes. Culling granularity does not suffer: the merged mesh is
 * exactly one tile, the same unit the terrain mesh is already culled by.
 *
 * The set has to be unindexed before it merges — the boxes and cones are
 * indexed while DodecahedronGeometry and OctahedronGeometry are not, and
 * mergeGeometries refuses a mixed set. Note which call does that: see below.
 */
export function bakeProps(group, kit) {
  const floaters = new Set(group.userData.floaters || []);
  const parts = [];
  const keep = [];
  group.updateMatrixWorld(true);
  group.traverse(o => {
    if (!o.isMesh) return;
    if (floaters.has(o)) { keep.push(o); return; }
    // toNonIndexed() returns THIS when a geometry is already unindexed, and
    // DodecahedronGeometry and OctahedronGeometry both are — so the naive
    // version transformed, stripped and then DISPOSED the kit's shared rock
    // geometry, and every rock in the world went black.
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a);
    // a landmark arrives with its vertex colours already authored; a kit
    // prop gets its material's flat colour. Either way the light goes on top.
    const M = kit.mat;
    lit(g, o.material.color, o.material === M.rock || o.material === M.rockDark || o.material === M.arch || o.material === M.floater);
    parts.push(g);
  });
  group.clear();
  for (const m of keep) group.add(m);
  if (!parts.length) return null;
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, kit.mat.baked);
  mesh.castShadow = true;
  // NOT receiveShadow. The bridge deck alone used to receive, and switching
  // that on for the merged mesh means the props both cast into and sample the
  // same 1024 hard map — the self-shadow acne turned every rock and spire
  // black. Matching the old behaviour is worth more than the deck's shadow.
  mesh.receiveShadow = false;
  group.add(mesh);
  return merged;
}
