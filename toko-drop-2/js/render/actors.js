// actors.js — the hero, the gels, their bullets and what is left of them.
//
// Reads the world, never writes it. Every body is 1.x's satin gel (gel.js):
//   root (position) → squash (1.x's squash spring: tall-thin ↔ flat-wide)
//                   → body (1.x's per-frame shape: species silhouette ×
//                     breath × the smear it drags along the floor)
// A species with its own look (render/looks/, docs/SIM_CONTRACT.md) builds
// its own body and moves it in its own update. A bullet sets off a ripple from where it landed. A kill is 1.x's:
// the body thrashes, glows and swells to 2.3x for 0.28 s while chunks of goo
// fly out, squash where they land and shrink away; a big body's death sends a
// shockwave through the gels around it. The goo itself is 2.0's (goo.js):
// droplets with volume that fly, ride the bodies they meet, splash, slide and
// pool on the floor, which dries to a stain. With the goo off (`?goo=off`)
// it is 1.x's again: droplets as chunks, and a puddle with its satellites
// that springs in and fades (splats.js). Views are pooled per species, so a
// gel's material is built once and reused, never compiled mid-fight.
import * as THREE from 'three/webgpu';
import { TUNING } from '../tuning.js?v=205';
import * as TSL from 'three/tsl';
import { gelMaterial, markGel, domeGeometry, cubeGeometry, heroGeometry, GEL_TIME, GEL_SUN, GEL_GLINT, GEL_CORE, HERO_KEY, heroKeyLight } from './gel.js?v=205';
import { LOOKS } from './looks/index.js?v=205';
import { styleName, setStyle as setStyleMode, styledBody } from './style.js?v=205';
import { JellyBody } from './jelly.js?v=205';
import { Juice } from './juice.js?v=205';
import { ArenaLight } from './light.js?v=205';
import { toSdf } from './sdf.js?v=205';
import { PickupView } from './pickups.js?v=205';
import { ChallengeView } from './challenge.js?v=205';
import { PostView } from './posts.js?v=205';
import { SlamView } from './slam.js?v=205';
import { HintView } from './hints.js?v=205';
import { Goo } from './goo.js?v=205';
import { closedBox, onFloor } from './closing.js?v=205';
import { clearAt } from './goo-sim.js?v=205';
import { Tear } from './tear.js?v=205';
import { PLACE, setPlace } from './place.js?v=205';
import { Flesh } from './flesh.js?v=205';
import { Shots } from './shots.js?v=205';
import { Clear, CLEAR_SUN, CLEAR_SKY, warmInside } from './clear.js?v=205';
import { Water } from './water.js?v=205';
import { mult as heatMult } from '../sim/heat.js?v=205';
import { CALM } from './kit.js?v=205';
import { strands as liveStrands } from '../sim/formation.js?v=205';

const T = TUNING;
const B = T.blob, D = T.death;
// v114: how much of itself a big body has lost — it draws a little smaller as its life goes (TUNING.sizes.wear)
const worn = (g) => (g.size >= 3 && g.maxHp > 0 ? 1 - T.sizes.wear.shrink * (1 - Math.max(0, g.hp) / g.maxHp) : 1);
const rand = (a, b) => a + Math.random() * (b - a);
const _fm = new THREE.Matrix4(), _fp = new THREE.Vector3(), _fq = new THREE.Vector3(), _fr = new THREE.Quaternion();
// v128: a chunk of a cube: a rounded cube `h` half a side, corners `round` round, centred (unit-ish, as the sphere was)
function roundedCube(h, round, seg) {
  const g = new THREE.BoxGeometry(2 * h, 2 * h, 2 * h, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), inner = h - round;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.copy(v).clampScalar(-inner, inner);
    const n = v.sub(c); if (n.lengthSq() > 1e-10) n.normalize().multiplyScalar(round);
    p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z);
  }
  g.computeVertexNormals();
  return g;
}
const BULLET_Y = 0.45;

// v192: how far past the floor a point is (over 0: nothing under it), where the floor has an end that is no wall: the
// edge of a shaped floor (sim/shape.js), the open wells of a plain one (sim/posts.js `pit`, whose rails still stand)
const _edge = { region: null, pits: [], box: null, walls: true, sdf(x, z) { let d = this.region ? this.region.sdf(x, z) : -99; if (this.box) d = Math.max(d, this.box.sdf(x, z)); for (const p of this.pits) d = Math.max(d, p.r - Math.hypot(x - p.x, z - p.z)); return d; } };
// v195: and the walls that have come in from where the floor was built (`hx`, `hz`): what lies past them has nothing under it
function edgeOf(w, hx, hz) {
  _edge.region = w.region ?? null; _edge.box = closedBox(w, hx, hz); _edge.walls = !w.region && !_edge.box; _edge.pits.length = 0; for (const p of w.posts ?? []) if (p.pit) _edge.pits.push(p);
  return _edge.region || _edge.box || _edge.pits.length ? _edge : null;
}

export class Actors {
  // `goo: false` keeps 1.x's droplets and puddles instead of the goo
  constructor(scene, splats, { goo = true } = {}) {
    this.scene = scene; this.splats = splats; this.hx = 19; this.hz = 11; this.heat = 0;
    this.geo = { blob: domeGeometry(), cube: cubeGeometry(), hero: heroGeometry(), eye: new THREE.SphereGeometry(1, 12, 8) };
    this.views = new Map();      // live gels by id
    this.gels = 'classic';       // how the gels are drawn: 'classic' meshes or 'sdf' fields (setGels)
    this.look = styleName();     // v92: how they are painted: 'physical', 'cel' or 'watercolor' (setStyle, render/style.js)
    this.pools = {};             // released views by species, per gels × look: a view keeps the style it was built in (_pool)
    this.dying = [];             // killed gels playing out their last beat
    this.throes = [];            // v154: big bosses playing out their death (TUNING.bossDeath, _throe)
    this.fx = null;              // v154: main.js's shake and sound, for the throes' bursts
    this.tear = new Tear(scene);   // v189: a killed gel's own pieces (TUNING.death.tear)
    this.jellies = [];           // big gels dying as jelly halves (jelly.js)
    this.jellyMats = new Map();  // their material, per species, built and warmed when it first appears
    // the cut's code, warmed while the game loads: cold, the first slice of a
    // run cost ~3x a warm one, a hitch on exactly the kill it decorates
    if (T.death.jelly.on) {
      const [a, b] = JellyBody.dome(1, 0.8).cut([0.1, 0, 0], [1, 0, 0]), buf = new Float32Array(a.vertexCount * 3);
      a.step(1 / 60); a.fill(buf, buf.slice()); void b;
    }

    if (T.death.flesh.on) Actors.warmFlesh();   // v190

    this.hero = this._makeHero();
    scene.add(this.hero.root);
    this.juice = new Juice(scene);   // bullet comets, hit sparks, kill flashes and rings
    this.light = new ArenaLight();   // the light and shadow the floor reads (main.js draws it)
    this.pickups = new PickupView(scene, this);   // 1.x's drops, gates, convoy and bounty (render/pickups.js)
    this.challenge = new ChallengeView(scene);    // a campaign room's ring, heart, orbs and lit body (render/challenge.js)
    this.posts = new PostView(scene);             // v108: what stands on a later world's floor (render/posts.js)
    this.slams = new SlamView(scene, this);       // v112: a giant gathering for its slam, and landing it (render/slam.js)
    this.hints = new HintView(scene);             // v115: STEP OUT! and CLEAR THE LANE!, until this browser has learned them (render/hints.js)
    // droplets and the floor's film (render/goo.js); main.js steps the film.
    // The kit is always built (the floor reads its film); `goo` is it while
    // the title's SPLATTER switch is on, and null while 1.x's puddles stand in
    this.gooKit = new Goo(scene);
    this.goo = goo ? this.gooKit : null;
    this.water = new Water();                     // v144: the water a world stands in, as a wave simulation (render/water.js); main.js steps it

    const sphere = new THREE.SphereGeometry(1, 10, 8);
    // v104 (owner: "No cheap effects like glow"): a bullet reads by its OWN shading — a white-hot core, its
    // colour, a dark rim at its edge — where an additive halo and trail used to carry it (render/juice.js, off).
    // Its colour rides its own attribute: an instance colour would multiply whatever the shader made of it
    {
      const cap = T.bullets.maxHero + T.bullets.maxGel, BL = T.bullets.look, geo = new THREE.SphereGeometry(1, 16, 12);
      this.bCol = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('bCol', this.bCol);
      const mat = new THREE.MeshBasicNodeMaterial(), nz = TSL.normalView.z.abs(), bc = TSL.attribute('bCol', 'vec3');
      const body = TSL.mix(bc.mul(BL.rim[2]), bc, TSL.smoothstep(BL.rim[0], BL.rim[1], nz));
      mat.colorNode = TSL.mix(body, TSL.vec3(1, 1, 1), TSL.smoothstep(BL.core[0], BL.core[1], nz).mul(BL.core[2]));
      this.bullets = new THREE.InstancedMesh(geo, mat, cap);
    }
    // v76: the caustics — light focused through each body onto the floor round its foot
    // (TUNING.light.arena.caustic): an additive quad per body in its colour, a core under
    // it, a shimmering ring of arcs at its edge and a faint glow out to the quad's rim
    {
      const C = T.light.arena.caustic, q = TSL.uv().sub(0.5).mul(2), d = TSL.length(q), ang = TSL.atan(q.y, q.x);
      const ph = TSL.fract(TSL.instanceIndex.toFloat().mul(0.618)).mul(6.2832);
      const core = TSL.pow(TSL.clamp(TSL.float(1).sub(d.div(C.core)), 0, 1), 2);
      const arcs = TSL.sin(ang.mul(C.lobes).add(GEL_TIME.mul(C.shimmer)).add(ph)).mul(0.5).add(0.5);
      // v128: `causticRing` × the ring (TUNING.worlds.light[…].caustic.ring; 1 where unsaid): in a low sun the light
      // through a body falls as a patch in its shadow, not a ring round its foot
      this.causticRing = TSL.uniform(1);
      const ring = TSL.float(1).sub(TSL.smoothstep(0, C.ring[1], TSL.abs(d.sub(C.ring[0])))).mul(C.ring[2]).mul(arcs.mul(0.7).add(0.3)).mul(this.causticRing);
      const glow = TSL.pow(TSL.clamp(TSL.float(1).sub(d), 0, 1), 3).mul(C.glow);
      const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      // v128: or a soft PATCH (`causticSoft` of the way, TUNING.worlds.light[…].caustic.soft): in a low sun the light
      // through a body lies in its shadow as one soft pool in its colour, brightest nearest the body
      this.causticSoft = TSL.uniform(0);
      const patch = TSL.pow(TSL.clamp(TSL.float(1).sub(d), 0, 1), 1.8).mul(TSL.float(1).sub(q.x.mul(0.35))).mul(C.patch ?? 0.9);
      mat.opacityNode = TSL.mix(core.add(ring).add(glow), patch, this.causticSoft).mul(C.k);
      this.caustics = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat, C.cap);
      this.caustics.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.caustics.setColorAt(0, new THREE.Color());
      this.caustics.count = 0; this.caustics.frustumCulled = false; this.caustics.renderOrder = 1;
      scene.add(this.caustics);
    }
    this.bullets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bullets.count = 0; this.bullets.frustumCulled = false;
    scene.add(this.bullets);
    this.shots = new Shots(scene);   // v195: what the pods fire, a shape each, and their pops at the muzzle
    // v103: a corpse that bites warns first (sim/world.js plantSeed): a SEED on the corpse, swelling and
    // blinking toward the shot, and a bar on the floor along every line a bullet will take, growing out —
    // solid, in the corpse fire's own colour, no glow
    {
      const V = T.revenge.view, inst = (geo, n) => {
        const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicNodeMaterial(), n);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color());
        m.count = 0; m.frustumCulled = false; scene.add(m); return m;
      };
      this.seeds = inst(sphere, V.maxSeeds);
      this.ticks = inst(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), V.maxTicks);   // a unit bar along +x from its foot
      // and an arrowhead at each bar's tip, flat on the floor and pointing out: the kill's goo strands radiate
      // from the same corpse in the same colour, and a line with a head is the one that says "a shot goes here"
      const head = new THREE.BufferGeometry();
      head.setAttribute('position', new THREE.Float32BufferAttribute([1, 0, 0, 0, 0, -0.5, 0, 0, 0.5], 3)); head.computeVertexNormals();
      this.heads = inst(head, V.maxTicks); this.heads.material.side = THREE.DoubleSide;
    }

    // chunks of the dead: smooth goo for blobs, angular for cubes (1.x v83)
    this.chunkMax = 300;
    this.chunks = [];
    const chunkMat = () => this._chunkMat();
    // v128: a chunk is a piece of the JELLY it came from — smooth, and a cube's a small rounded cube (it was a
    // 5 × 3 sphere, which read as a cut gem)
    this.chunkMesh = { blob: new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), chunkMat(), this.chunkMax),
                       cube: new THREE.InstancedMesh(roundedCube(0.82, 0.3, 3), chunkMat(), this.chunkMax) };
    for (const m of Object.values(this.chunkMesh)) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, new THREE.Color());
      m.count = 0; m.frustumCulled = false;
      scene.add(m);
    }
    // v83: the strands — a tube of goo from the burst to each chunk, thinning as it stretches, until it snaps
    this.strands = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0), chunkMat(), this.chunkMax);
    this.strands.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.strands.setColorAt(0, new THREE.Color());
    this.strands.count = 0; this.strands.frustumCulled = false; this.strandCount = 0;
    scene.add(this.strands);
    // v106: a linked PAIR's strand (sim/formation.js) — a cord of the pair's goo from one body to the other, in
    // `segs` pieces that wave a little across their line, thinner the further it is stretched; the same goo as a
    // burst's strands, so it reads as made of them, never as a beam
    {
      const C = T.forms.pair.view;
      this.cords = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7, 1, true).translate(0, 0.5, 0), chunkMat(), C.max * C.segs);
      this.cords.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.cords.setColorAt(0, new THREE.Color());
      this.cords.count = 0; this.cords.frustumCulled = false;
      scene.add(this.cords);
    }
    // lobs in flight and hazards on the floor
    this.lobMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalNodeMaterial({ roughness: 0.2, clearcoat: 1 }), 64);
    this.lobMesh.setColorAt(0, new THREE.Color()); this.lobMesh.count = 0; this.lobMesh.frustumCulled = false;
    this.hazMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0.45, depthWrite: false }), 96);
    this.hazMesh.setColorAt(0, new THREE.Color()); this.hazMesh.count = 0; this.hazMesh.frustumCulled = false; this.hazMesh.renderOrder = -1;
    scene.add(this.lobMesh, this.hazMesh);
    this._m = new THREE.Matrix4(); this._c = new THREE.Color();
    this.lookCtx = { THREE, TSL, gelMaterial, GEL_TIME, geo: this.geo, T, scene };
  }

  // The arena this run plays on.
  setArena(hx, hz) { this.hx = hx; this.hz = hz; this.light.setArena(hx, hz); this.gooKit.setArena(hx, hz); this.water.setArena(hx, hz); }
  // the SPLATTER switch: off clears what is thrown and laid, and 1.x's puddles take over
  setGoo(on) { if (!on) this.gooKit.clear(); this.gooKit.setOn(on); this.goo = on ? this.gooKit : null; }

  // the hero's material: 1.x's white satin (never jelly), in the style of the day (v92); the dash and mercy
  // blinks drive its opacity (1.x player.js:62-63)
  _heroMat() {
    const L = T.heroLook, mat = gelMaterial(T.hero.color, 'blob', 1, { wobble: L.wobble, jelly: false, flesh: false });
    mat.transparent = true; mat.opacity = L.opacity;
    mat.emissiveNode = mat.emissiveNode.add(heroKeyLight());   // v189: the world's own light on him alone
    return mat;
  }
  // a chunk's or a strand's material (v83): glossy physical goo, or the style's own paint over the instance's colour (v92)
  _chunkMat() {
    const m = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.45 });
    const look = styleName();
    if (look !== 'physical') m.fragmentNode = TSL.vec4(styledBody(look, TSL.instanceColor.mul(TSL.materialColor), TSL.positionLocal.xz, GEL_SUN), 1);
    else {
      // v128: lit through like the body it came from — its hue glowing where it faces you (× the world's core) and the
      // sun's glint in it (gel.js), so a chunk reads as jelly and not as painted plastic
      const N = TSL.normalize(TSL.normalView), V = TSL.positionViewDirection, L = TSL.normalize(TSL.cameraViewMatrix.mul(TSL.vec4(GEL_SUN, 0)).xyz);
      const C = T.goo.chunk, sunK = GEL_GLINT.r.add(GEL_GLINT.g).add(GEL_GLINT.b).div(3);
      const core = TSL.instanceColor.mul(TSL.clamp(TSL.dot(N, V), 0, 1).pow(1.6)).mul(C.core).mul(GEL_CORE);
      const glint = GEL_GLINT.mul(TSL.clamp(TSL.dot(N, TSL.normalize(L.add(V))), 0, 1).pow(C.pow).mul(C.glint));
      const through = TSL.instanceColor.mul(TSL.clamp(TSL.dot(N, L.negate()), 0, 1).pow(1.4)).mul(C.through).mul(sunK);
      m.emissiveNode = core.add(glint).add(through);
      m.roughness = C.roughness; m.clearcoatRoughness = C.coatRoughness;
    }
    return m;
  }

  _makeHero() {
    const L = T.heroLook, r = T.hero.radius;
    const root = new THREE.Group(), squash = new THREE.Group();
    const mat = this._heroMat();
    const body = new THREE.Mesh(this.geo.hero, mat);
    body.scale.setScalar(r);
    squash.add(body); root.add(squash);
    // 1.x's dash ghosts and muzzle pop (player.js:70-78, 99-108), pooled
    // v76: a ghost is lit at its rim (the fresnel × `rim` over its opacity), so it reads as
    // the body's outline left behind rather than a blue blot, and keeps the body's squash
    // v116: one graph for every ghost, reading its own fade off its material (a graph a ghost was a shader build
    // a ghost: the run's first dash built one, a later dash the next)
    const ghostMat = new THREE.MeshBasicNodeMaterial({ color: L.ghost.color, transparent: true, opacity: 0, depthWrite: false });
    const ghostOpacity = TSL.materialReference('userData.fade.value', 'float').mul(TSL.float(1).add(TSL.float(1).sub(TSL.normalView.z.abs()).pow(2).mul(L.ghost.rim)));
    const ghosts = Array.from({ length: L.ghost.count }, () => {
      const mat = ghostMat.clone(), fade = TSL.uniform(0);
      mat.userData.fade = fade; mat.opacityNode = ghostOpacity;
      const m = new THREE.Mesh(this.geo.hero, mat); m.visible = false; m.scale.setScalar(r); this.scene.add(m);
      return { mesh: m, life: 0, fade, sq: new THREE.Vector3(1, 1, 1) };
    });
    const muzzle = new THREE.Mesh(this.geo.eye, new THREE.MeshBasicNodeMaterial({ color: L.muzzle.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    muzzle.visible = false; this.scene.add(muzzle);
    // HEAT (v52): a soft halo on the floor under the hero, warmer and wider as the multiplier climbs
    // v104 (owner: "No cheap effects like glow"): a crisp RING on the floor, not an additive glow — the heat's
    // colour and width say the same as the glow did, and the floor shows through its middle
    const haloMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    {
      const R = T.heat.view.ring, d = TSL.length(TSL.uv().sub(TSL.vec2(0.5, 0.5))), aa = TSL.fwidth(d).mul(1.5);
      const band = TSL.smoothstep(TSL.float(R.inner).sub(aa), TSL.float(R.inner).add(aa), d).mul(TSL.float(1).sub(TSL.smoothstep(TSL.float(0.5).sub(aa).sub(0.005), TSL.float(0.5).sub(0.005), d)));
      haloMat.opacityNode = band.mul(TSL.materialOpacity);
    }
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), haloMat);
    halo.visible = false; halo.renderOrder = 1; this.scene.add(halo);
    // 1.x's black oval eyes, facing the last shot. 1.x sat them a little
    // inside the body, so they vanished whenever it stretched toward its aim;
    // these stand just proud of the surface, with the glint in front.
    const black = new THREE.MeshBasicNodeMaterial({ color: 0x111111 }), white = new THREE.MeshBasicNodeMaterial({ color: 0xffffff });
    const eyes = new THREE.Group();
    for (const s of [-1, 1]) {
      const eye = new THREE.Group();
      const ball = new THREE.Mesh(this.geo.eye, black);
      ball.scale.set(L.eye.r * L.eye.scale[0], L.eye.r * L.eye.scale[1], L.eye.r * L.eye.scale[2]);
      // v96 (the style sheet's eyes): a big white highlight in the upper part, a small dot lower right
      const front = L.eye.r * L.eye.scale[2] * 0.9, Hi = L.eye.hi, Dt = L.eye.dot;
      const glint = new THREE.Mesh(this.geo.eye, white);
      glint.scale.set(Hi.size[0], Hi.size[1], 0.012);
      glint.position.set(Hi.at[0], Hi.at[1], front);
      const dot = new THREE.Mesh(this.geo.eye, white);
      dot.scale.setScalar(Dt.r);
      dot.position.set(Dt.at[0], Dt.at[1], front);
      eye.add(ball, glint, dot);
      eye.position.set(s * L.eye.side, r + L.eye.up, L.eye.forward);
      eyes.add(eye);
    }
    root.add(eyes);
    return { root, squash, body, mat, eyes, ghosts, muzzle, halo, muzzleT: 0 };
  }

  _makeGel(kind) {
    const S = T.species[kind], L = LOOKS[kind] || {};
    const root = new THREE.Group(), squash = new THREE.Group();
    const v = { kind, S, L, root, squash, phase: Math.random() * Math.PI * 2, vx: 0, vz: 0, yaw: 0, hit: 0, dyingT: 0 };
    if (L.build) {
      Object.assign(v, L.build({ ...this.lookCtx, S, kind }));     // { body, mat, own?, ...parts }
    } else {
      const fam = S.family === 'cube' ? 'cube' : 'blob';
      v.mat = gelMaterial(S.color, fam, 1);
      v.body = new THREE.Mesh(this.geo[fam], v.mat);
    }
    if (S.mark) markGel(v.mat, S.mark);   // v195: its second tone, inside (gel.js)
    v.shape = !v.own && S.family !== 'cube' ? (B.shapes[kind] || B.shape) : null;
    squash.add(v.body); root.add(squash);
    v.style = this.gels; v.look = this.look;
    if (this.gels === 'sdf') v.sdf = toSdf(v);   // render/sdf.js: the dome and cube bodies as fields
    if (S.family === 'blob' && D.jelly.on && !this.jellyMats.has(kind)) this._jellyMat(kind);
    this._fleshOf(v);
    return v;
  }

  // A species' jelly-death material: its own colour as plain jelly, made when
  // the species first appears and drawn once out of sight so the pipeline is
  // compiled then, not at the first slice (a WebGPU compile mid-fight stalls)
  _jellyMat(kind) {
    const mat = gelMaterial(T.species[kind].color, 'blob', 1, { wobble: 0 }); if (T.species[kind].mark) markGel(mat, T.species[kind].mark);
    this.jellyMats.set(kind, mat);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.01, 0, 0, 0, 0, 0.01]), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.setAttribute('torn', new THREE.BufferAttribute(new Float32Array(3), 1));
    const warm = new THREE.Mesh(g, mat);
    warm.position.set(0, -50, 0); warm.frustumCulled = false;
    this.scene.add(warm);
    (this.warming ||= []).push({ mesh: warm, frames: 3 });
    return mat;
  }

  // A big blob dies as jelly (TUNING.death.jelly, jelly.js): a soft body of
  // its own size and shape, cut in two by a vertical blade along the line
  // from the hero through it, the halves pushed apart off the blade. False
  // when it does not qualify (or the cap is reached): then it pops as 1.x's.
  _sliceJelly(e, w, v) {
    const J = D.jelly, S = T.species[e.kind], mat = this.jellyMats.get(e.kind);
    if (!J.on || S?.family !== 'blob' || e.r < J.minRadius || !mat) return false;
    // a body you could not fully see (a CLOAKER cloaked or coming out of it)
    // dies its own way, fading: sliced, it would burst into solid jelly
    if (v?.mat && v.mat.opacity < 1) return false;
    if (new Set(this.jellies.map((j) => j.from)).size >= J.max) return false;
    const sh = B.shapes[e.kind] || B.shape, h = w?.hero;
    let dx = h ? e.x - h.x : 0, dz = h ? e.z - h.z : 1;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const nrm = [-dz, 0, dx];                                   // square to the shot line
    const halves = JellyBody.dome(e.r * sh.x, e.r * sh.y * (B.squat ?? 1)).cut([0, 0, 0], nrm);   // v131: as squat as the body was
    halves.forEach((body, i) => {
      if (!body) return;
      const sgn = i === 0 ? 1 : -1;
      body.kick(nrm[0] * J.push * sgn + dx * J.push * 0.35, J.up, nrm[2] * J.push * sgn + dz * J.push * 0.35);
      const n = body.vertexCount, geo = new THREE.BufferGeometry();
      const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
      pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('torn', new THREE.BufferAttribute(new Float32Array(n), 1));
      geo.setDrawRange(0, body.fill(pos.array, nor.array));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(e.x, 0, e.z); mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.jellies.push({ body, mesh, geo, from: e.id, age: 0 });
    });
    return true;
  }

  // A HEAVY body (sim/worlds.js, from world 2): the gel you know, bigger
  // (the sim's radius), and denser — a darker colour that light gets less
  // far into. A pooled view is put back to its own colour for the next body.
  // The SDF bodies share one material a species, so they are only bigger.
  // v105: and a SIZE CLASS (TUNING.sizes, sizeLook): a mite paler, a brute and a tank denser, a giant in its
  // own colour — the species' hue turned, deeper and more saturated — so a giant reads as another animal
  _heavy(v, on, size = on ? 3 : 2) {
    const m = v.mat;
    if (!m?.color || v.sdf) return;
    if (!v.base) v.base = { color: m.color.clone(), att: m.attenuationColor?.clone(), dist: m.attenuationDistance };
    const H = T.worlds.heavyLook, Z = T.sizes.look;
    m.color.copy(v.base.color);
    if (v.base.att) m.attenuationColor.copy(v.base.att);
    const dk = size === 3 ? Z.brute : size === 4 ? H.darken : 1;
    if (size === 1) { m.color.lerp(_white, Z.mite); if (m.attenuationColor) m.attenuationColor.lerp(_white, Z.mite); }
    else if (size === 5) {
      for (const c of [m.color, m.attenuationColor]) {
        if (!c) continue;
        c.getHSL(_hsl); c.setHSL((_hsl.h + Z.giant.hue + 1) % 1, Math.min(1, _hsl.s * Z.giant.sat), _hsl.l * Z.giant.light);
      }
    } else if (dk !== 1) { m.color.multiplyScalar(dk); if (m.attenuationColor) m.attenuationColor.multiplyScalar(dk); }
  }

  _take(kind) {
    const v = this._pool()[kind]?.pop() || this._makeGel(kind);
    v.vx = v.vz = 0; v.hit = 0; v.dyingT = 0; v.cd = v.cb = 0; v.press = null;
    v.jx = v.jz = v.jvx = v.jvz = 0; v.pvx = v.pvz = null; v.mat?.userData?.u?.lean?.value.set(0, 0);   // v129: no wobble carried over
    v.squat = T.species[kind]?.family === 'blob' ? (B.squat ?? 1) : 1;                                     // v131: a dome is drawn squat
    if (v.mat?.gel) { v.mat.gel.hit.value = 0; v.mat.gel.tear.value = 0; v.mat.gel.contact?.value.set(0, 0, 0, 0); }
    v.mat?.emissive?.setScalar(0);
    v.L.reset?.(v);
    this.scene.add(v.root);
    return v;
  }

  _release(v) { this._heal(v); this.scene.remove(v.root); v.root.scale.setScalar(1); (this._pool(v.style, v.look)[v.kind] ||= []).push(v); }
  _pool(gels = this.gels, look = this.look) { return (this.pools[`${gels}:${look}`] ||= {}); }

  // v74: every species' shaders compiled on the title, not on the frame its
  // first body is drawn mid-run. One kind a frame (a take is a build, and
  // forty at once would hold a frame): taken as a spawn takes it, drawn once
  // tiny and far under the floor — the pickups' and the jelly's older trick,
  // which compiles the pipeline in that frame's own draw (an async compile
  // would leave a pipeline three draws with before it resolves) — and put
  // back in its pool the frame after, where a run's first body of that kind
  // finds it with its materials, which is what keeps the pipeline cached.
  // After the species, the challenge's pieces and whatever `extra` steps the
  // game adds ({ on, off }: the drain). True while there is more to do
  warmStep(extra = []) {
    this._unholdWarm();
    if (!this.warmQueue) this.warmQueue = [...Object.keys(T.species).map((kind) => ({ kind })), { on: () => this.challenge.warm(true), off: () => this.challenge.warm(false) }, ...(D.tear.on ? this.tear.warmSteps() : []),
      ...(D.flesh.on && D.flesh.clear.on ? [{ on: () => this._warmClear(true), off: () => this._warmClear(false) }] : []),
      { on: () => this._warmFx(true), off: () => this._warmFx(false) }, ...extra];
    const step = this.warmQueue.shift();
    if (!step) return false;
    try {
      if (step.kind) {
        const v = this._take(step.kind);
        v.root.position.set(0, -50, 0); v.root.scale.setScalar(1e-4);
        v.root.traverse((o) => { o.userData.warmCull = o.frustumCulled; o.frustumCulled = false; });
        if (v.jelly && D.flesh.on && D.flesh.clear.on) warmInside(step.kind, v.jelly.fam);   // v194: and what is set in it, painted here and not on the frame it comes in
        this.warmHeld = { v };
      } else { step.on(); this.warmHeld = step; }
    } catch (e) { console.warn('warm-up step skipped:', e); this.warmHeld = null; }
    return true;
  }

  // the step the warm-up holds, let go: a body back to its pool, the challenge's pieces back where they are drawn.
  // v125 (the state audit): reset() does it too — a campaign room skips the intro, so a run could start while the
  // title's warm-up held a step, and the challenge's group stayed 50 m under the floor at 1/10000 of its size: a
  // HOLD ring, a heart, the orbs, invisible for the whole room
  _unholdWarm() {
    const held = this.warmHeld;
    if (!held) return;
    this.warmHeld = null;
    if (held.v) { held.v.root.traverse((o) => { if (o.userData.warmCull !== undefined) { o.frustumCulled = o.userData.warmCull; delete o.userData.warmCull; } }); this._release(held.v); }
    else held.off();
  }

  // v116: what a run's first seconds draw for the first time — the light map's first pool and shadow, the goo's
  // first stamp on the floor and the wall, the hero's heat ring, a dash ghost, the muzzle pop — drawn once on the
  // title at nothing's size or opacity, so their shaders compile here and not on the run's first shot, kill or dash
  // (measured: a first run compiled them in world 1's first second, and the first dash's ghost at its own)
  // v194: the big jellies' light, drawn once at nothing's size: its shader is a long one
  _warmClear(on) {
    if (!on) { const W = this._warmC; if (W) { this.scene.remove(W.mesh); W.mesh.dispatchEvent({ type: 'dispose' }); W.mesh.geometry.dispose(); this.clears.push(W.c); this._warmC = null; } return; }
    const F = new Flesh('cube'), c = this._clearOf().as('yela', T.species.yela.color, 'cube', 0), at = { s: new THREE.Vector3(1, 1, 1), o: new THREE.Vector3() }; c.set(F, [0, 1, 0], [0, 1, 0], 1);
    const mesh = new THREE.Mesh(this._skinGeo(null, F.skin(), at), c.mat); mesh.position.y = -50; mesh.scale.setScalar(1e-4); mesh.frustumCulled = false; mesh.castShadow = true; this.scene.add(mesh); this._warmC = { mesh, c };
  }
  _warmFx(on) {
    const hv = this.hero;
    this.light.warm(on); this.shots.warm(on);
    for (const m of [hv.halo, hv.muzzle, hv.ghosts[0].mesh]) m.visible = on;
    if (!on) return;
    hv.halo.material.opacity = 0; hv.muzzle.material.opacity = 0; hv.ghosts[0].fade.value = 0;
    this.goo?.warm();
  }

  // The title's GELS switch: every view on the floor goes back to its pool and
  // the next sync takes them again in the new style. Pools are kept, never
  // disposed: some looks hang scene objects off each view.
  setGels(style) {
    style = style === 'sdf' ? 'sdf' : 'classic';
    if (style === this.gels) return;
    for (const v of this.views.values()) this._release(v);
    for (const v of this.dying) this._release(v);
    for (const th of this.throes) this._release(th.v);
    this.throes.length = 0;
    this.views.clear(); this.dying.length = 0;
    this.gels = style;
  }

  // The STYLE switch (render/style.js, v92): the bodies are built in a style, so every view goes back to its
  // pool (kept per gels × look, as above) and the next sync takes them again; the hero's material is rebuilt
  // in place, the chunks' and the strands' too; the jelly-death materials are let go, to be made again in the
  // style when their species shows; and the title's warm-up runs again (main.js sets `warming`)
  setStyle(look) {
    look = setStyleMode(look);
    if (look === this.look) return;
    for (const v of this.views.values()) this._release(v);
    for (const v of this.dying) this._release(v);
    for (const th of this.throes) this._release(th.v);
    this.throes.length = 0;
    this.views.clear(); this.dying.length = 0;
    this.look = look;
    const hv = this.hero, old = hv.mat;
    hv.mat = this._heroMat(); hv.body.material = hv.mat; old.dispose();
    for (const m of [...Object.values(this.chunkMesh), this.strands, this.cords]) { const o = m.material; m.material = this._chunkMat(); o.dispose(); }
    this.tear.restyle();
    this.jellyMats.clear();
    this.warmQueue = null;
  }

  reset() {
    this._unholdWarm();
    for (const v of this.views.values()) this._release(v);
    for (const v of this.dying) this._release(v);
    for (const th of this.throes) this._release(th.v);
    this.throes.length = 0;
    this.views.clear(); this.dying.length = 0; this.chunks.length = 0; this.heat = 0;
    for (const m of Object.values(this.chunkMesh)) m.count = 0;   // v127: stepFx draws them, and nothing steps on the title
    this.strands.count = this.strandCount = 0; this.cords.count = 0;
    for (const j of this.jellies) { this.scene.remove(j.mesh); j.geo.dispose(); }
    this.jellies.length = 0; this.tear.clear(); this._clearGobs();
    for (const p of this.popEyes ?? []) { p.on = false; p.g.visible = false; }   // v189
    this.juice.reset();
    this.light.reset();
    this.caustics.count = 0;
    // v127: and what sync fills afresh every frame from the world — on the title nothing syncs, so these held the
    // run's last frame (its bullets in the air, the corpse fire's seeds and lines, the lobs and the puddles)
    this.bullets.count = 0; this.shots.reset(); this.seeds.count = this.ticks.count = this.heads.count = 0; this.lobMesh.count = this.hazMesh.count = 0;
    this.pickups.reset();
    this.challenge.reset();
    this.posts.reset();
    this.slams.reset();
    this.hints.reset();
    this.goo?.clear();
    for (const L of Object.values(LOOKS)) L.clear?.();   // v127: what a species keeps in a pool of its own (YELA's slime, PYRA's chunks)
    this._restHero();
  }

  // v127: the hero as the title first stands it — at the middle, whole and still, nothing of a run on it (a dash's
  // ghosts, the muzzle's pop, the HEAT halo). The title after a run kept the run's last pose of it: gone after a
  // death, shrunk mid-vortex, its halo burning where it last stood
  _restHero() {
    const hv = this.hero;
    hv.root.position.set(0, 0, 0); hv.root.scale.set(1, 1, 1); hv.squash.scale.set(1, 1, 1); hv.root.visible = true;
    hv.mat.opacity = T.heroLook.opacity;
    for (const g of hv.ghosts) { g.life = 0; g.mesh.visible = false; }
    hv.muzzleT = 0; hv.muzzle.visible = false; hv.halo.visible = false; this.shots.reset();
  }

  // the sim's events that only the view cares about
  // v189: the hero's own death (TUNING.heroLook.burst): goo, a puddle, and two eyes that hop out of it and settle
  _heroBurst(w) {
    const B = T.heroLook.burst, h = w.hero, hex = T.hero.color, y = T.hero.radius * 0.8;
    if (!B.on) return;
    if (D.tear.on) this.tear.kill('hero', T.hero.radius, { way: 1, x: h.x, z: h.z, yaw: Math.random() * 6.28, dir: [0, 0], hex, scale: [T.hero.radius, T.hero.radius, T.hero.radius], force: 1.1, life: 1.6 });
    else for (let i = 0; i < B.chunks && this.chunks.length < this.chunkMax; i++) {
      const a = ((i + Math.random()) / B.chunks) * Math.PI * 2, sp = rand(...B.speed), s = rand(...B.size);
      this.chunks.push({ fam: 'blob', x: h.x, y, z: h.z, vx: Math.cos(a) * sp, vy: rand(...B.up), vz: Math.sin(a) * sp, s, hex, life: D.burstLife ?? D.chunkLife, sq: 1, sqV: 0, ox: h.x, oy: y * 0.6, oz: h.z, age: 0, strand: true, bounces: 0, rest: false, vol: D.melt.vol * VOLC * s * s * s });
    }
    if (this.goo) { this.goo.spray(h.x, y, h.z, B.drops, hex, { speed: B.speed, up: B.up, size: D.tear.goo.size }); this.goo.puddle(h.x, h.z, B.puddle * T.hero.radius, B.vol, hex); }
    else this.splats?.puddle(h.x, h.z, B.puddle, hex);
    const E = B.eyes, src = this.hero.eyes;
    this.popEyes ||= src.children.map((c) => { const g = new THREE.Group(), o = c.clone(); g.add(o); o.position.set(0, 0, 0); this.scene.add(g); return { g, on: false }; });
    this.popEyes.forEach((p, i) => {
      const sg = i ? 1 : -1, fx = Math.sin(src.rotation.y), fz = Math.cos(src.rotation.y), out = rand(...E.out);
      Object.assign(p, { on: true, x: h.x + fz * sg * 0.14, y: T.hero.radius + 0.3, z: h.z - fx * sg * 0.14, vx: fz * sg * out + fx * 0.8, vy: rand(...E.up), vz: -fx * sg * out + fz * 0.8, spin: 0, w: sg * 9, yaw: src.rotation.y });
      p.g.visible = true; p.g.scale.setScalar(E.scale);
    });
  }

  _stepEyes(dt) {
    const E = T.heroLook.burst.eyes, lie = 0.1;
    for (const p of this.popEyes ?? []) {
      if (!p.on) continue;
      p.vy -= D.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.spin += p.w * dt;
      if (p.y < lie) { p.y = lie; p.vy = p.vy < -1.2 ? -p.vy * E.keep * (1 - 0.6 * CALM.value) : 0; p.vx *= 0.6; p.vz *= 0.6; p.w *= 0.5; if (!p.vy) { p.w = 0; p.spin += (Math.round(p.spin / (Math.PI * 2)) * Math.PI * 2 - p.spin) * Math.min(1, dt * 12); } }
      p.x = Math.max(-this.hx + 0.2, Math.min(this.hx - 0.2, p.x)); p.z = Math.max(-this.hz + 0.2, Math.min(this.hz - 0.2, p.z));
      p.g.position.set(p.x, p.y, p.z); p.g.rotation.set(-0.9, p.yaw * 0, p.spin);   // lying back, so it looks up at the camera
    }
  }

  onEvent(e, w) {
    if (e.type === 'over') { this._heroBurst(w); return; }
    if (e.type === 'kill' && !e.throeDone && this._throe(e, w)) return;   // v154: a big boss dies slowly (the rest of its kill comes at the end)
    this.juice.onEvent(e, w);
    this.light.onEvent(e);
    this.pickups.onEvent(e);
    if (this.goo) this._gooEvent(e, w);
    this.water.onEvent(e);
    if (e.type === 'ghost') {
      const G = T.heroLook.ghost, slot = this.hero.ghosts.reduce((a, b) => (a.life <= b.life ? a : b));
      slot.life = G.life; slot.mesh.position.set(e.x, 0, e.z); slot.mesh.visible = true;
      slot.sq.copy(this.hero.squash.scale);   // v76: the body's squash of the moment
      if (this.light.bursts.length < T.light.arena.burstCap) this.light.bursts.push({ x: e.x, z: e.z, r: G.streak.r, k: G.streak.k, life: G.streak.life, max: G.streak.life, hex: G.color });   // and light on the floor under it
    } else if (e.type === 'shot' && !e.round && this.shots.has(e.fam)) {
      this.shots.fire(e.fam, e.x, e.z, e.dx, e.dz);   // v195
    } else if (e.type === 'shot' && !e.round) {
      const M = T.heroLook.muzzle, hv = this.hero;
      hv.muzzle.position.set(e.x, M.y, e.z); hv.muzzleT = M.life; hv.muzzle.visible = true;
    } else if (e.type === 'lobLand' && !this.goo) {
      const S = D.lobSplash;
      this.splats?.puddle(e.x, e.z, S.puddle, e.color);
      this.spray(e.x, e.z, S.droplets, e.color, S.dropletSize);
    } else if (e.type === 'hit') {
      const v = this.views.get(e.id), g = v && w.gels.find((x) => x.id === e.id);
      if (!v || !g || !v.mat?.gel) return;
      // the ripple starts where the bullet landed, in the body's own frame
      const dx = e.x - g.x, dz = e.z - g.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw);
      const lx = dx * c - dz * s, lz = dx * s + dz * c, l = Math.hypot(lx, lz) || 1;
      v.hit = 1; v.mat.gel.hitDir.value.set(lx / l, lz / l);
      // v114: a big body hit sheds a little of its goo where the shot went in (a bullet sponge you can see soaking it up)
      if (this._bite(v, g, e)) return;   // v190: and its flesh torn out (render/flesh.js)
      const Wr = T.sizes.wear, every = Wr.every[g.size];
      if (every && ((v.shed = (v.shed ?? 0) + 1) % every === 0)) this.spray(e.x, e.z, Wr.n[g.size], T.species[g.kind].color, Wr.size);
    } else if (e.type === 'slam') {
      this.slams.onEvent(e);   // v112
    } else if (e.type === 'nestPour') {
      this.goo?.spray(e.x, 0.6, e.z, 8, T.species[e.kind].color, { dx: e.dx, dz: e.dz, cone: 0.7, speed: [2, 5], up: [1.5, 4], size: [0.1, 0.2] });   // v202: what it pours comes out wet
    } else if (e.type === 'toroCrash') {
      for (const s of [-1, 1]) this.goo?.spray(e.x, 0.9, e.z, 14, T.species.toro.color, { dx: s, dz: 0, cone: 1.4, speed: [3, 9], up: [2, 6], size: [0.1, 0.24] });   // v204
    } else if (e.type === 'postHit') {
      // v108: a bullet that dies on a post spits a little of its colour there
      if ((this._postHitN = (this._postHitN ?? 0) + 1) % 2 === 0) this.spray(e.x, e.z, 2, e.color ?? 0xffffff, [0.05, 0.09]);
    } else if (e.type === 'strandCut') {
      // v106: a strand snaps: a spit of the pair's goo where it parted
      const C = T.forms.pair.view, hex = T.species[e.kind]?.color ?? 0xffffff;
      this.spray(e.x, e.z, C.snap, hex, C.snapSize);
    } else if (e.type === 'kill') {
      this.burst(e, w);
      const v = this.views.get(e.id);
      // v189: a dash CUTS a big body clean in two (jelly.js); anything else is TORN, along the shot that did it (tear.js).
      // A body you could half see (a CLOAKER) still fades, and one with a body of its own pops as it always has, over its pieces
      const torn = D.tear.on && !(v?.mat && v.mat.opacity < 1);
      if (!v) { if (torn) this._tear(e, w, null); return; }
      this.views.delete(e.id);
      if ((!torn || (e.src === 'dash' && !v.flesh)) && this._sliceJelly(e, w, v)) { this._release(v); return; }
      if (torn) { this._tear(e, w, v); if (S0(e.kind) !== 'custom') { this._release(v); return; } }
      v.dyingT = B.death;
      v.mat?.emissive?.setHex(e.color).lerp(_white, D.whiten);
      this.dying.push(v);
    }
  }

  // ── v190: a big body's flesh (render/flesh.js) ──
  // which of a view's meshes is its jelly: the one dome or cube. Every such geometry says how torn each point is: not at all
  _fleshOf(v) {
    const own = []; v.root.traverse((o) => { const f = o.isMesh && o.material?.userData?.fam; if (f === 'blob' || f === 'cube') { const g = o.geometry; if (!g.attributes.torn) g.setAttribute('torn', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); own.push(o); } });
    if (own.length !== 1 || v.sdf) { v.jelly = null; return; }
    const geo = own[0].geometry, fam = own[0].material.userData.fam, b = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox), S = fam === 'cube' ? [0.9, 1.8, 0.9] : [1, 1 + B.domeCut, 1];
    // the field's space ↔ the mesh's: its solid laid on the mesh's own box
    v.jelly = { mesh: own[0], fam, geo, high: S[1], s: new THREE.Vector3((b.max.x - b.min.x) / 2 / S[0], (b.max.y - b.min.y) / S[1], (b.max.z - b.min.z) / 2 / S[2]), o: new THREE.Vector3((b.max.x + b.min.x) / 2, b.min.y, (b.max.z + b.min.z) / 2) };
  }
  // the flesh's code and its two solids, run once while the game loads: cold, the first shot at a big body cost ~5x a warm one
  static warmFlesh() { for (const fam of ['blob', 'cube']) { const f = new Flesh(fam); for (let i = 0; i < 12; i++) { const p = f.meet(0, 0.7, (i % 5 - 2) * 0.2, 1, 0); if (p) f.hit(p, 1, 0, 0.1, 0.25, i === 3); f.punch([0, 0.7, 0], 1, 0, 0, 0.5); for (let k = 0; k < 6; k++) f.step(1 / 60, 1); f.skin(); } f.split([0, 0, 0], 1, 0); f.end(); f.skin(); } }
  _heal(v) { v.how = v.side = v.faced = v.mark = null; if (v.flesh) { v.flesh = null; v.jelly.mesh.geometry = v.jelly.geo; } this._unclear(v); }
  // v194: a big body drawn as real gelatin (clear.js): its own material while it is one, out of a few kept for the next
  _clearOf() { return (this.clears ??= []).pop() ?? new Clear(); }
  _unclear(v) { if (v.clear) { v.jelly.mesh.material = v.skin; this.clears.push(v.clear); v.clear = v.skin = null; } }
  setClearLight(sun, I, sky, J) { const K = D.flesh.clear, W = (to, c, k) => { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; to.value.setRGB(l, l, l).lerp(c, 1 - K.white).multiplyScalar(k); }; W(CLEAR_SUN, sun, I * K.sun); W(CLEAR_SKY, sky, J * K.sky); const S = CLEAR_SKY.value, l = 0.2126 * S.r + 0.7152 * S.g + 0.0722 * S.b; if (l < K.least) { if (l > 1e-3) S.multiplyScalar(K.least / l); else S.setScalar(K.least); } }
  // where the sun and the sky stand, seen from inside a body: `F`'s own sides, in a space turned by `m` (none: the world's)
  _lightIn(F, m) { const o = F.sides(), e = m?.elements, S = GEL_SUN.value, w = o.map((t) => { if (!e) return t; const x = e[0] * t[0] + e[4] * t[1] + e[8] * t[2], y = e[1] * t[0] + e[5] * t[1] + e[9] * t[2], z = e[2] * t[0] + e[6] * t[1] + e[10] * t[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }), n = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }; return [n(w.map((t) => t[0] * S.x + t[1] * S.y + t[2] * S.z)), n(w.map((t) => t[1]))]; }
  _fleshy(v, g) { const C = D.flesh; return C.on && !!v?.jelly && (g.size >= C.from || (g.r ?? 0) >= C.r); }
  // its space to the world's, as it stands now; and how many metres one of its units is
  _toWorld(v) { const m = v.jelly.mesh.matrixWorld.clone(), J = v.jelly, p = new THREE.Vector3(); return (x, y, z, o) => { p.set(x, y, z).multiply(J.s).add(J.o).applyMatrix4(m); o[0] = p.x; o[1] = p.y; o[2] = p.z; }; }
  // the world's own lines, in a body's space as it stands (it may be mid-roll): `back` a point's, `d` the way (wx, wz) goes,
  // `up` the world's up, and `unit` the metres in one of its units that way
  _line(v, wx, wz) {
    const J = v.jelly, inv = _fm.copy(J.mesh.matrixWorld).invert().clone(), back = (x, y, z) => { const p = _fp.set(x, y, z).applyMatrix4(inv).sub(J.o).divide(J.s); return [p.x, p.y, p.z]; }, o = back(0, 0, 0), way = (x, y, z) => { const p = back(x, y, z).map((k, i) => k - o[i]), l = Math.hypot(...p) || 1; return [p.map((k) => k / l), 1 / l]; }, [d, unit] = way(wx, 0, wz);
    // (square to the way it flies, whatever the squash)
    let [up] = way(0, 1, 0); const k = up[0] * d[0] + up[1] * d[1] + up[2] * d[2]; up = up.map((u, i) => u - d[i] * k); const l = Math.hypot(...up) || 1; return { back, d, unit, up: up.map((u) => u / l) };
  }
  // v194: a cube has come down on another side, and its look has stood it upright: its flesh goes round instead (flesh.js roll)
  _roll(v) {
    const q = v.jelly.mesh.quaternion, was = v.faced ??= q.clone(); _fr.copy(q).invert().multiply(was); was.copy(q); if (!v.flesh || Math.abs(_fr.w) > 0.92) return;
    if (Math.abs(_fr.w) > 0.38) { const k = ['x', 'y', 'z'].sort((a, b) => Math.abs(_fr[b]) - Math.abs(_fr[a]))[0], s = Math.sign(_fr[k] * _fr.w) || 1; _fr.set(0, 0, 0, Math.SQRT1_2); _fr[k] = s * Math.SQRT1_2; }   // a quarter turn about a slanting line (ORANGE rolls any way it likes, and is stood square again) is one about the side nearest it
    const e = _fm.makeRotationFromQuaternion(_fr).elements, Q = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]].map((k) => Math.round(k)); if (Q.reduce((t, k) => t + Math.abs(k), 0) !== 3) return;
    if (Q[0] + Q[4] + Q[8] < 3) v.flesh.roll(Q);
  }
  // a shot landed: it cuts a channel where it lands, on its own line, and shoves the jelly there
  _bite(v, g, e) {
    if (!this._fleshy(v, g)) return false;
    const C = D.flesh, J = v.jelly, F = v.flesh ??= new Flesh(J.fam), vx = e.vx ?? g.x - e.x, vz = e.vz ?? g.z - e.z, vl = Math.hypot(vx, vz) || 1, wx = vx / vl, wz = vz / vl;
    const { back, d, unit } = this._line(v, wx, wz); v.unit = unit;
    // the shots pepper the face they hit: of a few heights on it, the one least dug already; now and then one takes a
    // chunk off the edge at the top. How wide a hole is goes by how much of it each of its shots takes
    // v195: a pod's shot leaves its own hole (TUNING.shots.of[…].hole), × the bare gun's; where each goes is `_mark`'s
    const H = T.shots.of[e.fam]?.hole, B = C.breaks, how = v.how = T.shots.of[e.fam]?.cut ?? v.how ?? this._how(), side = v.side ??= Math.random() < 0.5 ? 1 : -1, along = Math.random() < B.along ? B.line[how] : null, chunk = Math.random() < C.chunk * PLACE.chunk * (B.line[how] ? 0.4 : 1) * (H?.chunk ?? 1), aim = (h, o) => { const P = back(e.x - wz * o * unit, h * J.high * unit, e.z + wx * o * unit), q = F.meet(P[0], P[1], P[2], d[0], d[2], d[1]); return q && { q, far: q[0] * d[0] + q[1] * d[1] + q[2] * d[2] }; };
    const spot = () => { const o = along ? rand(...along.o) * side : rand(-C.wander, C.wander); return [along ? rand(...along.h) - (along.slope ?? 0) * o * side / J.high : rand(...C.high), o]; };
    const r0 = Math.max(C.cut[0] / unit, Math.min(C.cut[1] / unit, F.wide(C.share * F.n0 * F.d ** 3 * (e.dmg ?? 1) / Math.max(1, g.maxHp)))); let best = null;
    if (chunk) best = aim(C.edge, 0); else if (H?.same || H?.row) best = this._mark(v, e.fam, H, spot, aim, r0); else for (let i = 0; i < 4; i++) { const b = aim(...spot()); if (b && (!best || b.far < best.far)) best = b; }
    best ??= aim(0.5, 0) ?? aim(0.25, 0);
    const p = best?.q, r = r0 * (chunk ? C.big : H?.wide ?? 1), len = chunk || !H ? r * C.deep : H.through ? Math.min(H.through, g.r / unit * 2.4) : r0 * C.deep * H.deep, to = this._toWorld(v), at = [e.x, 0.5, e.z];
    if (p) { F.hit(p, d[0], d[2], r, len, chunk, d[1], !chunk && !!H?.through); F.punch(p, ...d.map((k) => k * C.punch / unit), C.reach / unit); to(...p, at); v.shot = [wx, wz]; }
    // what the shot dug out sprays back out of the hole
    const G = C.goo; this.goo?.spray(at[0], at[1], at[2], G.n, C.clear.kinds[v.kind]?.goo ?? v.S.color, { dx: -vx / vl, dz: -vz / vl, cone: G.cone, speed: G.speed, up: G.up, size: G.size });
    return true;
  }
  // v195: where the next hole goes for a pod that leaves a mark of its own: `same` shots down one hole before it starts
  // another (BURST), or a `row` of them stitched across the face, that many holes' widths apart, then the next row (RAPID)
  _mark(v, fam, H, spot, aim, r) {
    let M = v.mark; if (M?.fam !== fam) M = v.mark = { fam, n: 0, h: 0, o: 0, way: Math.random() < 0.5 ? 1 : -1 };
    for (let k = 0; k < 6; k++) {
      if (M.n <= 0) { const [h, o] = spot(); M.h = h; M.way = -M.way; M.o = H.row ? -M.way * H.half : o; M.n = H.same ?? Math.ceil(2 * H.half / (H.row * r)) + 1; }
      const b = aim(M.h, M.o); M.n--; if (H.row) M.o += M.way * H.row * r; if (b) return b;
      if (H.same) M.n = 0;   // (it is through: another hole)
    }
    return null;
  }
  // v193: a dying boss's flesh gives way on its own: one wide bite in from the rim at angle `a`, `cut` × its radius
  _biteAt(v, a, e, cut) {
    const C = D.flesh, J = v.jelly, F = v.flesh ??= new Flesh(J.fam), dx = -Math.cos(a), dz = -Math.sin(a), unit = v.unit ||= Math.max(0.1, e.r) / 1;
    let p = null; for (const h of [0.75, 0.5, 0.3]) for (const o of [0, 0.25, -0.25]) p ??= F.meet(-dx - dz * o, h * J.high, -dz + dx * o, dx, dz);
    if (p) { F.hit(p, dx, dz, cut, cut * C.deep, true); F.punch(p, -dx * C.punch / unit, 0.4 * C.punch / unit, -dz * C.punch / unit, C.reach / unit); }
  }
  // v194: how a body will come apart, dealt from a shuffled hand, so no two run on alike for long
  _how() { const B = D.flesh.breaks; if (!this._hand?.length) { this._hand = [...B.deal]; for (let i = this._hand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this._hand[i], this._hand[j]] = [this._hand[j], this._hand[i]]; } } return this._hand.pop(); }
  // a part cut free: a body of its own from here (or, a crumb, a drop of goo)
  _drop(part, v, free, to) {
    if (!part.flesh) { const o = [0, 0, 0]; to ? to(...part.at, o) : ([o[0], o[1], o[2]] = part.at); this.goo?.spray(o[0], o[1], o[2], 1, v.hex ?? v.S.color, { speed: [0.3, 1.5], up: [0, 1], size: D.flesh.goo.size }); return; }
    free?.(part.flesh); this._gob(part.flesh, v);
  }
  // `v`: the view it came off, or the free part it came off
  _gob(F, v) {
    const C = D.flesh, kind = v.kind, fam = v.fam ?? v.jelly.fam, as = v.skin ?? v.jelly?.mesh.material; let mat = v.mesh ? v.skin : null;
    if (!mat) {   // its own colour, as deep as its body's was (a bigger body is a deeper one)
      const key = `${kind}|${this.look}|${as.color.getHex()}`; mat = (this.gobMats ??= new Map()).get(key);
      if (!mat) { mat = gelMaterial(T.species[kind].color, fam, 1, { wobble: 0 }); if (T.species[kind].mark) markGel(mat, T.species[kind].mark); mat.color.copy(as.color); if (as.attenuationColor && mat.attenuationColor) { mat.attenuationColor.copy(as.attenuationColor); mat.attenuationDistance = as.attenuationDistance; } const U = as.userData.u, W = mat.userData.u; if (U && W) for (const k of ['core', 'coreColor']) if (U[k]) { if (U[k].value?.copy) W[k].value.copy(U[k].value); else W[k].value = U[k].value; } this.gobMats.set(key, mat); }
    }
    // drawn at its body's own scale: how deep light goes into a gel is told by its mesh's scale (gel.js)
    const u = v.at?.s.x ?? 1 / _fp.setFromMatrixScale(v.jelly.mesh.matrixWorld).x, at = { s: new THREE.Vector3(u, u, u), o: new THREE.Vector3() };
    const clear = D.flesh.clear.on && (v.clear || v.lit) ? this._clearOf().as(v.kind, v.S.color, fam, (v.clear ?? v.lit).way) : null; if (clear) { clear.mat.userData.u.glow.value.setScalar(0); clear.set(F, ...this._lightIn(F), F.metre ?? 1); }
    const mesh = new THREE.Mesh(this._skinGeo(null, F.skin(), at), clear?.mat ?? mat); mesh.scale.setScalar(1 / u); mesh.frustumCulled = false; mesh.castShadow = true; this.scene.add(mesh);
    const G = this.gobs ??= []; if (G.length >= C.max) G[0].life = Math.min(G[0].life, G[0].age + 0.15);
    G.push({ F, mesh, at, lit: clear, skin: mat, kind, fam, S: v.S, hex: v.S.color, age: 0, life: rand(...C.life) * PLACE.life, poured: 0, vol: F.n * F.d ** 3 });
  }
  _stepGobs(dt, hero = null) {
    const C = D.flesh, G = this.gobs; if (!G?.length) return;
    for (let i = G.length - 1; i >= 0; i--) {
      const b = G[i], F = b.F; b.age += dt; F.edge = D.tear.edge.on ? this.edge : null; if (hero && !b.off) F.clear(hero.x, hero.z, D.tear.hero);
      if (b.off ? b.low < -D.tear.edge.deep || b.age > b.life + 2 : b.age >= b.life) { this._gone(b); G.splice(i, 1); continue; }
      for (const part of F.step(dt, 1)) this._drop(part, b, (f) => { f.age = 0; });
      const t = b.age / b.life, m0 = Math.min(0.8, C.melt * PLACE.melt), k = b.off ? b.poured : t <= m0 ? 0 : (t - m0) / (1 - m0), S = F.skin(), p = S.pos;
      if (k > 0) {   // it sinks into its own puddle
        F.soft = Math.min(F.soft, 1 - 0.8 * k); let x = 0, z = 0; const n = p.length / 3; for (let q = 0; q < p.length; q += 3) { x += p[q] / n; z += p[q + 2] / n; }
        const sy = (1 - k) ** 1.4, sx = 1 + 0.35 * Math.sin(k * Math.PI / 2) - k ** 6 * 0.9; for (let q = 0; q < p.length; q += 3) { p[q] = x + (p[q] - x) * sx; p[q + 1] *= sy; p[q + 2] = z + (p[q + 2] - z) * sx; }
        if (!b.off) this.goo?.pour(x, z, 0.5, b.vol * 0.02 * PLACE.puddle * (k - b.poured), b.hex); b.poured = k;
      }
      const u = 1 / b.at.s.x; b.mesh.scale.setScalar(u); b.mesh.position.set(0, 0, 0);
      if (F.fell) this._over(b, p, u);
      b.mesh.geometry = this._skinGeo(b.mesh.geometry, S, b.at); b.lit?.set(F, ...this._lightIn(F), F.metre ?? 1);
    }
  }
  // v192: a half that hangs over the floor's edge, or has gone over it (F.fell): the void is a plane at the floor's own
  // height and would hide it, so it is drawn nearer, scaled about the camera's eye until its lowest point is on that plane:
  // the same picture. Falling, it shrinks away; behind the floor's far lip it is not seen
  _over(b, p, u) {
    const eye = this.camera?.position, n = p.length / 3; let x = 0, y = 0, z = 0, low = 9; for (let q = 0; q < p.length; q += 3) { x += p[q] / n; y += p[q + 1] / n; z += p[q + 2] / n; low = Math.min(low, p[q + 1]); }
    b.low = y; if (!eye || low >= 0) return;
    if (!b.off && (!this.edge || this.edge.sdf(x, z) > 0) && y < 0) b.off = true;
    if (b.off) {
      const c = (eye.y - 0.03) / (eye.y - y), d = this.edge ? this.edge.sdf(eye.x + (x - eye.x) * c, eye.z + (z - eye.z) * c) : -9, k = Math.exp(Math.min(0, y) * D.tear.edge.away) * Math.min(1, Math.max(0, d / 0.5 + 0.8));
      low = y + (low - y) * k; for (let q = 0; q < p.length; q += 3) { p[q] = x + (p[q] - x) * k; p[q + 1] = y + (p[q + 1] - y) * k; p[q + 2] = z + (p[q + 2] - z) * k; }
    }
    if (low >= 0) return;
    const t = (eye.y - 0.03) / (eye.y - low); b.mesh.scale.setScalar(u * t); b.mesh.position.copy(eye).multiplyScalar(1 - t);
  }
  // (three keeps what it made to draw a mesh till the mesh, or its material, says it is done with: the materials are pooled)
  _gone(b) { this.scene.remove(b.mesh); b.mesh.dispatchEvent({ type: 'dispose' }); b.mesh.geometry.dispose(); if (b.lit) { this.clears.push(b.lit); b.lit = null; } }
  _clearGobs() { for (const b of this.gobs ?? []) this._gone(b); if (this.gobs) this.gobs.length = 0; }
  // the big body dies: nothing holds it up any more, and it goes with the shot, opening to either side of it
  _collapse(v, e, dx, dz) {
    const F = v.flesh ??= new Flesh(v.jelly.fam), to = this._toWorld(v), { back, d, up } = this._line(v, dx, dz), P = back(e.x, 0.5, e.z);
    // where it was cut through it is apart already; the last shot takes it the rest of the way, its own way (v194)
    const how = e.src === 'dash' ? 'waist' : v.how ?? this._how(), side = v.side ?? (Math.random() < 0.5 ? 1 : -1), crumble = how === 'crumble';
    const all = F.end(), last = F.dents.at(-1)?.p ?? [P[0] + rand(-0.2, 0.2), P[1], P[2] + rand(-0.2, 0.2)], cut = F.split(last, d[0], d[2], crumble ? 'waist' : how, side, d[1], up); all.push(...cut);
    // (where that side of it was shot away already nothing comes off: then through the middle of what is left)
    if (!all.some((b) => b.flesh)) all.push(...F.split(F.heart(), d[0], d[2], 'middle', 1, d[1], up)); const plane = F.plane;
    // (a crumbling one: its top goes in two as well)
    if (crumble) { const tops = [F, ...cut.map((b) => b.flesh)].filter((f) => f && f.over(plane) > 0).sort((a, b) => b.n - a.n); if (tops[0]) all.push(...tops[0].split(last, d[0], d[2], 'middle', 1, d[1], up)); }
    for (const b of all) if (!b.flesh) this._drop(b, v, null, to);
    const n = [0, 0, 0], o = [0, 0, 0]; to(0, 0, 0, o); to(...plane.n, n); for (let i = 0; i < 3; i++) n[i] -= o[i]; const nl = Math.hypot(...n) || 1; for (let i = 0; i < 3; i++) n[i] /= nl;
    for (const b of [F, ...all.map((b) => b.flesh).filter(Boolean)]) { b.free = false; this._fall(b, v, e, dx, dz, to, how, n, b.over(plane)); }
    v.how = v.side = null;
    v.flesh = null; v.jelly.mesh.geometry = v.jelly.geo; this._unclear(v);
  }
  // a part of a dying one. Split down: it goes over sideways, its top the fastest, so it flops down on its side. Cut across
  // (v194): what stands `over` the cut slides off it, down its slope or along the shot, and turns over as it goes; what is
  // under it stays where it is, and shakes. `n` the cut's own normal
  _fall(F, v, e, dx, dz, to, how = 'middle', n = [0, 0, 0], over = 0) {
    const C = D.flesh.die, S = D.flesh.breaks.slide, across = n[1] > 0.4, foot = across && over <= 0; F.release(to, v.vx * (foot ? 0.2 : 0.5), v.vz * (foot ? 0.2 : 0.5)); F.soft = C.stiff; F.ripAt = foot ? C.rip * 1.6 : C.rip;
    let cx = 0, cy = 0, cz = 0, m = 0; for (let q = 0; q < F.X.length; q += 3) if (F.mass[q / 3] < 4) { cx += F.X[q]; cy += F.X[q + 1]; cz += F.X[q + 2]; m++; } if (m) { cx /= m; cy /= m; cz /= m; } else { cx = e.x; cy = e.r; cz = e.z; }   // (a sliver may hold no point of the lattice)
    if (foot) F.jolt(-S.shake / Math.max(0.5, e.r), cx, cz);
    else if (across) {
      const flat = Math.hypot(n[0], n[2]), k = Math.min(1, flat / 0.6); let sx = dx * (1 - k) + (flat ? n[0] / flat : 0) * k, sz = dz * (1 - k) + (flat ? n[2] / flat : 0) * k; const l = Math.hypot(sx, sz) || 1, w = rand(-1, 1) * 0.35; sx = sx / l - dz * w; sz = sz / l + dx * w;
      const part = how === 'crumble' ? ((cx - e.x) * -dz + (cz - e.z) * dx >= 0 ? 1 : -1) * S.apart : 0;
      for (let q = 0; q < F.X.length; q += 3) { const y = (F.X[q + 1] - cy) / e.r, f = ((F.X[q] - cx) * sx + (F.X[q + 2] - cz) * sz) / e.r; F.V[q] += sx * (S.go + S.turn * y) - dz * part; F.V[q + 2] += sz * (S.go + S.turn * y) + dx * part; F.V[q + 1] += S.up - S.turn * f; }
    } else {
      const side = (cx - e.x) * -dz + (cz - e.z) * dx >= 0 ? 1 : -1;
      for (let q = 0; q < F.X.length; q += 3) { const up = Math.min(2, F.X[q + 1] / e.r); F.V[q] += dx * C.push * up - dz * side * C.open * up; F.V[q + 2] += dz * C.push * up + dx * side * C.open * up; F.V[q + 1] += C.up; }
    }
    this._gob(F, v);
  }
  // a skin put into a geometry (`J`: the jelly whose space it is for, or none: the world's), made or made again when it
  // is too small
  _skinGeo(g, S, J) {
    const n = S.pos.length / 3;
    if (!g || g.userData.max < n || g.userData.maxI < S.idx.length) {
      g?.dispose(); g = new THREE.BufferGeometry(); const max = g.userData.max = Math.ceil(n * 1.4), maxI = g.userData.maxI = Math.ceil(S.idx.length * 1.4), at = (name, c) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(max * c), c).setUsage(THREE.DynamicDrawUsage));
      at('position', 3); at('normal', 3); at('uv', 2); at('torn', 1); if (D.flesh.clear.on) { at('at', 3); at('inA', 3); at('inB', 3); at('inC', 3); } g.setIndex(new THREE.BufferAttribute(new Uint16Array(maxI), 1).setUsage(THREE.DynamicDrawUsage)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 4); g.boundingBox = new THREE.Box3(new THREE.Vector3(-2, 0, -2), new THREE.Vector3(2, 3, 2));
    }
    const p = g.attributes.position;
    if (J) for (let i = 0; i < n; i++) { const o = i * 3; p.array[o] = S.pos[o] * J.s.x + J.o.x; p.array[o + 1] = S.pos[o + 1] * J.s.y + J.o.y; p.array[o + 2] = S.pos[o + 2] * J.s.z + J.o.z; } else p.array.set(S.pos);
    g.attributes.normal.array.set(S.nor); p.needsUpdate = g.attributes.normal.needsUpdate = true;
    if (g.userData.of !== S.idx) { g.userData.of = S.idx; g.attributes.torn.array.set(S.cut); g.index.array.set(S.idx); g.setDrawRange(0, S.idx.length); g.attributes.torn.needsUpdate = g.index.needsUpdate = true; if (g.attributes.at) { g.attributes.at.array.set(S.at); g.attributes.at.needsUpdate = true; } }
    if (g.attributes.inA && S.inv) { const A = g.attributes.inA, B = g.attributes.inB, E = g.attributes.inC, a = A.array, b = B.array, c = E.array, I = S.inv, x = J ? 1 / J.s.x : 1, y = J ? 1 / J.s.y : 1, z = J ? 1 / J.s.z : 1; for (let i = 0, q = 0; q < 3 * n; i += 9, q += 3) { a[q] = I[i] * x; a[q + 1] = I[i + 1] * y; a[q + 2] = I[i + 2] * z; b[q] = I[i + 3] * x; b[q + 1] = I[i + 4] * y; b[q + 2] = I[i + 5] * z; c[q] = I[i + 6] * x; c[q + 1] = I[i + 7] * y; c[q + 2] = I[i + 8] * z; } A.needsUpdate = B.needsUpdate = E.needsUpdate = true; }
    for (const k of ['position', 'normal', 'inA', 'inB', 'inC']) { const a = g.attributes[k]; if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, 3 * n); } }   // (only what is used of them is sent)
    return g;
  }
  // a frame of a living one: its lattice carried along with the body, and its skin set
  _stepFlesh(v, fdt) {
    // v192: at most three are worked out a frame; when more are cut at once they take turns, each with the time it is owed
    if (this._fleshAt !== this._frame) { this._fleshAt = this._frame; this._fleshN = this._fleshC ?? 0; this._fleshC = 0; }
    const turns = Math.ceil(this._fleshN / 3), mine = this._fleshC++; v.owed = Math.min(0.05, (v.owed ?? 0) + fdt);
    const F0 = v.flesh, known = v.fleshGeo && v.fleshOf === F0 && v.rolled === F0.rolls;   // (one new to its view, or just rolled over, does not wait: it would be drawn as another body, or with its holes where they were)
    if (known && (turns > 1 ? (this._frame + mine) % turns : F0.n === F0.n0 && !F0.dents.length && (this._frame + mine) % 2)) return;   // v194: a whole one only wobbles: every other frame will do
    fdt = v.owed; v.owed = 0; if (v.flesh.still && v.fleshGeo && v.fleshOf === v.flesh && !v.flesh.dirty && Math.abs(v.vx - (v.fvx ?? v.vx)) + Math.abs(v.vz - (v.fvz ?? v.vz)) < 2 * fdt) return;
    const F = v.flesh, c = Math.cos(v.yaw || 0), s = Math.sin(v.yaw || 0), ax = fdt > 0 ? Math.max(-30, Math.min(30, (v.vx - (v.fvx ?? v.vx)) / fdt)) : 0, az = fdt > 0 ? Math.max(-30, Math.min(30, (v.vz - (v.fvz ?? v.vz)) / fdt)) : 0; v.fvx = v.vx; v.fvz = v.vz;
    if (fdt > 0) { const to = this._toWorld(v); for (const part of F.step(fdt, v.unit ?? 1, ax * c - az * s, ax * s + az * c)) this._drop(part, v, (f) => { f.release(to, v.vx, v.vz); const [x, z] = v.shot ?? [0, 0], K = D.flesh.fling, w = rand(-1, 1) * K.side, b = rand(...K.back), y = part.chunk ? rand(...K.up) : 0.5; for (let q = 0; q < f.X.length; q += 3) { f.V[q] += -x * b - z * w; f.V[q + 1] += y; f.V[q + 2] += -z * b + x * w; } }, to); }
    v.fleshOf = F; v.rolled = F.rolls;
    v.jelly.mesh.geometry = v.fleshGeo = this._skinGeo(v.fleshGeo, F.skin(), v.jelly);
  }
  // the body as its look sees it: the same, but squashed only `squash` of the way; the rest goes into the flesh
  _soft(v, g) {
    const K = D.flesh, o = v.soft?.of === g ? v.soft : (v.soft = { of: g, g: Object.create(g, { sq: { value: 1, writable: true } }), v: g.sqV }), dv = g.sqV - o.v; o.v = g.sqV;
    o.g.sq = 1 + (g.sq - 1) * K.squash; if (Math.abs(dv) > 0.03) v.flesh.jolt(Math.max(-1, Math.min(1, dv / 0.4)) * K.jolt / (1 + (v.flesh.busy ?? 0) * 0.08));   // (one already shaking takes less: a burst would crush it flat)
    return o.g;
  }
  _stepClear(v) {
    if (!D.flesh.clear.on || v.mat?.userData?.style !== 'physical') return; const J = v.jelly;
    if (v.mat.opacity < 1) { this._unclear(v); return; }   // (one that fades, a CLOAKER, is its own gel while it does)
    if (!v.clear) { v.skin = J.mesh.material; v.clear = this._clearOf().as(v.kind, v.S.color, J.fam, v.way ??= (this._ways = (this._ways ?? 0) + 1)); J.mesh.material = v.clear.mat; }
    J.mesh.updateWorldMatrix(true, false); const m = J.mesh.matrixWorld, unit = _fp.setFromMatrixScale(m).x * J.s.x; v.clear.set(v.flesh, ...this._lightIn(v.flesh, m), unit);
    v.clear.mat.userData.u.glow.value.copy(v.skin.emissive);
  }

  // v189: the body torn into its own pieces, the way the shot (or the dash) went. A cube breaks along its own sides, the
  // way nearest the shot; a dome has none, so it breaks along the shot itself
  _tear(e, w, v) {
    const S = T.species[e.kind], h = w?.hero, cube = S?.family === 'cube' || (S?.family === 'custom' && S.deathSound === 'cube'), sh = v?.shape ?? (cube ? _one : B.shape);
    let dx = 1, dz = 0;
    if (h) { if (e.src === 'dash') { dx = h.dashX; dz = h.dashZ; } else { dx = e.x - h.x; dz = e.z - h.z; } }
    const l = Math.hypot(dx, dz); if (l < 1e-3) { dx = 1; dz = 0; } else { dx /= l; dz /= l; }
    let yaw = Math.atan2(-dz, dx);
    if (v && (v.flesh || this._fleshy(v, { size: e.size, r: e.r }))) { this._collapse(v, e, dx, dz); return; }   // v190: a big one comes apart where it was cut
    if (cube) { const y0 = v?.yaw || 0; yaw = y0 + Math.round((yaw - y0) / (Math.PI / 2)) * (Math.PI / 2); }
    this.tear.kill(cube ? 'cube' : 'blob', e.r, { x: e.x, z: e.z, yaw, dir: [dx, dz], hex: e.color, scale: [e.r * sh.x, e.r * sh.y * (v?.squat ?? 1), e.r * (sh.z ?? sh.x)], force: e.boss ? 1.5 : 1, life: e.boss ? 1.5 : 1 });
  }

  // The rest of a kill, all at the killing hit (1.x onKill): goo thrown out,
  // the puddle and its satellites, and — for a big body — a shockwave.
  burst(e, w) {
    const big = e.r >= D.big, fam = T.species[e.kind]?.family === 'cube' ? 'cube' : 'blob', y = e.r * 0.8;
    this.heat = Math.min(1, this.heat + D.heatPerKill);
    const throwOut = (n, size, speed, up) => {
      for (let i = 0; i < n && this.chunks.length < this.chunkMax; i++) {
        const a = Math.random() * Math.PI * 2, sp = rand(...speed), s = rand(...size);
        // v83: it trails a strand from where the body stood (ox, oy, oz), and melts into `vol` of goo at the end
        this.chunks.push({ fam, x: e.x, y, z: e.z, vx: Math.cos(a) * sp, vy: rand(...up), vz: Math.sin(a) * sp,
          s, hex: e.color, life: D.burstLife ?? D.chunkLife, sq: 1, sqV: 0, ox: e.x, oy: y * 0.6, oz: e.z, age: 0, strand: true, bounces: 0, rest: false, vol: D.melt.vol * VOLC * s * s * s });
      }
    };
    if (!D.tear.on) throwOut(Math.round(rand(D.chunks[0], D.chunks[1] + 0.99) - 0.49), [D.chunkSize, D.chunkSize], D.chunkSpeed, D.chunkUp);
    if (!this.goo) throwOut(Math.round((e.boss ? D.dropletsBoss : big ? D.dropletsBig : D.droplets) * (1 + this.heat)), D.dropletSize, [D.dropletSpeed, D.dropletSpeed + 4 * (1 + 0.5 * this.heat)], D.dropletUp);
    if (this.splats && !this.goo) {
      this.splats.puddle(e.x, e.z, e.r * D.puddle, e.color);
      const sats = big ? 3 : this.heat > 0.5 ? 2 : 1;
      for (let i = 0; i < sats; i++) {
        const a = Math.random() * Math.PI * 2, d = rand(...D.satellites);
        this.splats.puddle(e.x + Math.cos(a) * d, e.z + Math.sin(a) * d, e.r * rand(...D.satelliteSize), e.color);
      }
    }
    if (big && w) {
      for (const g of w.gels) {
        const v = this.views.get(g.id);
        if (!v || !v.mat?.gel || g.id === e.id || g.state === 'appear' || Math.hypot(g.x - e.x, g.z - e.z) > D.shockRadius) continue;
        v.hit = Math.max(v.hit, D.shockRipple);
        const dx = g.x - e.x, dz = g.z - e.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw), l = Math.hypot(dx, dz) || 1;
        v.mat.gel.hitDir.value.set(-(dx * c - dz * s) / l, -(dx * s + dz * c) / l);
      }
    }
    return big;
  }

  // What throws goo (TUNING.goo.emit). Every spray comes out of the body at
  // the height it would, the way the blow that made it went.
  _gooEvent(e, w) {
    const E = T.goo.emit, goo = this.goo, h = w?.hero;
    const color = (kind) => T.species[kind]?.color ?? 0xffffff;
    if (e.type === 'kill') {
      // all round, and `exit` of it on through, the way the shot or the dash went
      const K = E.kill, R = e.r;
      let dx = 0, dz = 0;
      if (e.src === 'dash' && h) { dx = h.dashX; dz = h.dashZ; } else if (h) { dx = e.x - h.x; dz = e.z - h.z; }
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const TG = D.tear.on ? D.tear.goo : null, size = TG?.size;   // v189: the body itself is the show, so few drops and fat ones
      const n = Math.round(TG ? TG.base + TG.perR * R : (K.base + K.perR * R) * (1 + K.heat * this.heat)), nx = Math.round(n * K.exit), y = R * 0.8;
      goo.spray(e.x, y, e.z, n - nx, e.color, { speed: K.speed, up: K.up, size });
      goo.spray(e.x + dx * R * 0.5, y, e.z + dz * R * 0.5, nx, e.color, { dx, dz, cone: K.exitCone, speed: K.speed.map((s) => s * K.exitBoost), up: K.up, size });
      goo.puddle(e.x, e.z, R * K.puddleR, K.puddle * R * R, e.color);
      // v128: the splash's crown, evenly round the rim, each drop thrown straight out from where it leaves
      const Cr = TG ? null : K.crown;
      if (Cr) {
        const m = Math.round(Cr.n + Cr.perR * R), a0 = Math.random() * Math.PI * 2;
        for (let i = 0; i < m; i++) {
          const a = a0 + (i / m) * Math.PI * 2 + (Math.random() - 0.5) * (Math.PI / m), cx = Math.cos(a), cz = Math.sin(a);
          goo.spray(e.x + cx * R * Cr.at, Cr.y, e.z + cz * R * Cr.at, 1, e.color, { dx: cx, dz: cz, cone: 0.05, speed: Cr.speed, up: Cr.up, size: Cr.size });
        }
      }
    } else if (e.type === 'hit') {
      // back out of the entry toward the gun, and a few out of the far side
      const H = E.hit, g = w?.gels.find((x) => x.id === e.id);
      if (!g) return;
      let ox = e.x - g.x, oz = e.z - g.z; const l = Math.hypot(ox, oz) || 1; ox /= l; oz /= l;
      if (this._fleshy(this.views.get(e.id), g)) return;   // v190: its own (_bite)
      goo.spray(e.x, BULLET_Y, e.z, H.count, color(e.kind), { dx: ox, dz: oz, cone: H.cone, speed: H.speed, up: H.up, size: H.size });
      goo.spray(g.x - ox * g.r, BULLET_Y, g.z - oz * g.r, H.through, color(e.kind), { dx: -ox, dz: -oz, cone: 0.35, speed: H.speed, up: H.up, size: H.size });
    } else if (e.type === 'lobLand') {
      const L = E.lob;
      goo.spray(e.x, 0.3, e.z, L.count, e.color, { speed: L.speed, up: L.up });
      goo.puddle(e.x, e.z, L.puddleR, L.puddle, e.color);
    } else if (e.type === 'shove') {
      // the dash shoves a body: it slops forward off the way it was knocked
      const S = E.shove, g = w?.gels.find((x) => x.id === e.id);
      if (!g || !h) return;
      let dx = g.x - h.x, dz = g.z - h.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      goo.spray(g.x, g.r * 0.7, g.z, S.count, color(g.kind), { dx, dz, cone: S.cone, speed: S.speed, up: S.up, inherit: [g.kx * S.inherit, g.kz * S.inherit] });
    } else if (e.type === 'dashCut') {
      // the CUT: two sheets out of the sides of the blade, a few on along it, and its streak
      const C = E.cut, g = w?.gels.find((x) => x.id === e.id);
      if (!g || !h) return;
      const hex = color(g.kind), l = Math.hypot(h.dashX, h.dashZ) || 1, dx = h.dashX / l, dz = h.dashZ / l;
      for (const s of [1, -1]) goo.spray(g.x, g.r * 0.6, g.z, Math.round(C.count / 2), hex, { dx: -dz * s, dz: dx * s, cone: C.cone, speed: C.speed, up: C.up });
      goo.spray(g.x, g.r * 0.6, g.z, C.along, hex, { dx, dz, cone: 0.3, speed: C.speed, up: C.up });
      goo.pour(g.x, g.z, g.r * 0.25, C.streak * g.r, hex, dx, dz, g.r * 2);
    } else if (e.type === 'hurt' && h) {
      // the hero hit: the goo that hit him, splashed onto him from all round
      // (fine drops, the only ones he wears)
      const by = String(e.by || '').replace(/^(revenge|strand):/, ''), c = _gooC.setHex(T.species[by]?.color ?? T.bullets.gelColor), rMax = T.goo.ride.heroMaxR;
      for (let i = 0; i < E.hurt.count && goo.left > 0; i++, goo.left--) {
        const a = Math.random() * Math.PI * 2, r = rMax * (0.4 + 0.6 * Math.random()), d = T.hero.radius * 1.25;
        goo.sim.emit(h.x + Math.cos(a) * d, 0.5 + Math.random() * 0.5, h.z + Math.sin(a) * d, -Math.cos(a) * 2, 0.5, -Math.sin(a) * 2, r, c.r, c.g, c.b);
      }
    }
  }

  sync(w, alpha, time) {
    this._frame = (this._frame ?? 0) + 1;
    this.edge = edgeOf(w, this.hx, this.hz);   // v192: a floor that is a shape has an edge, and an open well a rim, torn jelly falls off (render/tear-sim.js)
    // the hero
    const h = w.hero, hv = this.hero, L = T.heroLook;
    setPlace(w, this.placeLook);   // v191: how torn jelly behaves here
    const fdt = Math.min(0.1, Math.max(0, time - (this._syncT ?? time))); this._syncT = time;   // the frame's own step (v82's easing)
    // between worlds (sim/worlds.js): shrinking down the hole, then falling
    // into the next world from high above, drawn out long by the fall
    const sink = h.sink || 0, fall = h.fall || 0;
    hv.root.position.set(h.px + (h.x - h.px) * alpha, fall > 0 ? fall * fall * T.worlds.view.fallH : -sink * 0.5, h.pz + (h.z - h.pz) * alpha);
    const sk = 1 - 0.9 * sink;
    hv.root.scale.set(sk * (1 - 0.3 * fall), sk * (1 + 0.7 * fall), sk * (1 - 0.3 * fall));
    hv.squash.scale.set(1 / Math.sqrt(h.sq), h.sq, 1 / Math.sqrt(h.sq));
    hv.eyes.rotation.y = Math.atan2(h.aimX, h.aimZ);
    hv.root.visible = h.alive;
    // 1.x's feedback (player.js:266-282, 326-333): through mercy the body
    // blinks base + amp·|sin(rate·t)| and glows red; a dash blinks faster
    const blink = (B) => B.base + B.amp * Math.abs(Math.sin(time * B.rate));
    hv.mat.opacity = h.mercy > 0 ? blink(L.mercyBlink) : h.dash > 0 ? blink(L.dashBlink) : L.opacity;
    // HEAT (v52): the halo under you and a tint in the gel, warmer as the multiplier climbs.
    // Past ×8 (WHITE HEAT, v60) the halo holds its ×8 size and burns toward white instead
    const HV = T.heat.view, m = heatMult(w), hot = m > 1 && h.alive, top = T.heat.levels;
    const hk = Math.min(m, top), white = m > top ? HV.white * (m - top) / (T.heat.white.levels - top) : 0;
    hv.halo.visible = hot;
    if (hot) {
      const c = HV.colors[Math.min(HV.colors.length - 1, hk - 2)], into = m < top ? (w.heat || 0) - (m - 1) : 0, pulse = 0.85 + 0.15 * Math.sin(time * (4 + m));
      hv.halo.position.set(hv.root.position.x, 0.03, hv.root.position.z);
      hv.halo.scale.setScalar(HV.halo.r * 2 * (1 + HV.halo.per * (hk - 2 + into)));
      hv.halo.material.color.setHex(c).lerp(_white, white);
      hv.halo.material.opacity = Math.min(1, (HV.ring.alpha + HV.ring.perAlpha * (hk - 2)) * pulse);
    }
    if (h.mercy > 0) hv.mat.emissive.setHex(L.flashColor);
    else if (hot) hv.mat.emissive.setHex(HV.colors[Math.min(HV.colors.length - 1, hk - 2)]).lerp(_white, white).multiplyScalar(HV.tint * (hk - 1));
    else hv.mat.emissive.setScalar(0);
    // v189: the world's light on him alone; dark through mercy, so the hit's red stays red, and part the heat's own
    // colour while he is hot, so a climbing × still warms him
    {
      const HK = L.key.on && !(h.mercy > 0) ? this.heroKey : null, k = HERO_KEY.value;
      if (HK) { k.setRGB(HK[0], HK[1], HK[2]); if (hot) k.multiply(_heatC.setHex(HV.colors[Math.min(HV.colors.length - 1, hk - 2)]).lerp(_white, Math.max(white, 1 - L.key.heat))); } else k.setRGB(0, 0, 0);
    }
    // the lunge the sim keeps (hero.stretch), into the gel's stretch
    hv.mat.gel.stretch.value = h.stretch || 0;
    hv.mat.gel.stretchDir.value.set(h.stretchX || 0, h.stretchZ || 0);
    hv.press = h; hv.pressR = T.hero.radius;   // v82: the gels standing in him (sim/press.js)
    contactEase(hv, fdt, 0);

    // the gels
    const seen = new Set();
    for (const g of w.gels) {
      seen.add(g.id);
      let v = this.views.get(g.id);
      if (!v) { v = this._take(g.kind); this._heavy(v, g.heavy, g.size ?? (g.heavy ? 3 : 2)); this.views.set(g.id, v); }
      // v187: a run that is over is stepped no more, and a step is what counts a hit flash down, so a gel hit on the
      // last one stood white until the results. The rest of it is counted here, where every look reads it
      if (w.over && g.flash > 0) g.flash -= fdt;
      v.r = g.r;                                   // its real size: an elite is ×1.2, a boss ×1.5
      const x = g.px + (g.x - g.px) * alpha, z = g.pz + (g.z - g.pz) * alpha;
      v.root.position.set(x, 0, z);
      // velocity, smoothed the way 1.x smoothed it (0.3 a frame)
      v.vx += ((g.x - g.px) / T.sim.dt - v.vx) * 0.3;
      v.vz += ((g.z - g.pz) / T.sim.dt - v.vz) * 0.3;
      wobble(v, g, fdt);   // v129: the top carries the body's motion (a damped spring on its acceleration)
      // v194: a body of real flesh gives by itself, so the old squash of the whole of it (it halved a cube's height in a
      // frame) is mostly handed to its lattice as a jolt
      const sq = v.flesh && D.flesh.clear.on ? this._soft(v, g).sq : g.sq;
      v.squash.scale.set(1 / Math.sqrt(sq), sq * (v.squat ?? 1), 1 / Math.sqrt(sq));   // v131: a dome squats (TUNING.blob.squat)
      v.press = g; v.pressR = g.r;   // v82: what pressed on it this step (sim/press.js; eased below)
      // the swell is the view's alone (the body is live from its first step): a
      // child never swells, and a brood still waiting out its parent's pop is not drawn
      v.root.visible = g.state !== 'appear';
      const grow = (g.child || !(g.t < T.gel.swell) ? 1 : 0.15 + 0.85 * smooth(g.t / T.gel.swell)) * worn(g);
      if (!v.own) this._shape(v, time, grow, g.tell);
      // 1.x's glow order (enemy.js:2650-2690): the hit flash, then a VOLATILE
      // body's smoulder, then a tell in the body's colour
      if (v.mat?.emissive) {
        if (g.flash > 0) v.mat.emissive.setScalar((v.mat.userData?.jelly ? D.hitFlashJelly : D.hitFlash) * (v.flesh ? D.flesh.flash : 1));   // v190: a bitten body hardly whitens, or shots landing one on another would hide what they tear
        else if (g.affix === 'volatile') v.mat.emissive.setHex(T.variants.volatileGlow[Math.sin(time * T.variants.volatileHz) > 0 ? 0 : 1]);
        else if (g.tell > 0) v.mat.emissive.setHex(v.S.color).multiplyScalar(g.tell * (0.5 + 0.5 * Math.sin(time * 30)));
        else v.mat.emissive.setScalar(0);
      }
      v.L.update?.(v, v.flesh && D.flesh.clear.on && v.soft?.of === g ? v.soft.g : g, w, time, grow);
      if (!v.flesh && D.flesh.clear.on && v.mat?.userData?.style === 'physical' && !(v.mat.opacity < 1) && this._fleshy(v, g)) { v.flesh = new Flesh(v.jelly.fam); v.root.updateMatrixWorld(true); v.unit = _fp.setFromMatrixScale(v.jelly.mesh.matrixWorld).x * v.jelly.s.x; }   // v194: whole, it is lit as gelatin too
      if (v.jelly?.fam === 'cube') this._roll(v);   // v194
      if (v.flesh) { this._stepFlesh(v, fdt); this._stepClear(v); }   // v190
      contactEase(v, fdt, v.yaw);   // v82: eased here, on the frame clock, where the press is fresh
    }
    for (const [id, v] of this.views) if (!seen.has(id)) { this._release(v); this.views.delete(id); }

    // bullets
    const bm = this.bullets;
    let n = 0; this.shots.begin();
    const BD = T.bullets.look.draw, CL = T.goo.clear.on && this.camera ? T.goo.clear : null, cam = this.camera?.position;
    for (const bl of w.bullets) {
      const x = bl.px + (bl.x - bl.px) * alpha, z = bl.pz + (bl.z - bl.pz) * alpha;
      if (bl.hero && this.shots.has(bl.fam)) { this.shots.put(bl, x, BULLET_Y, z); continue; }   // v195: a pod's own shape
      const s = bl.r * (bl.hero ? BD.hero : BD.gel);   // drawn bigger than it hits: what you dodge is never smaller than what hurts
      // v189: a gel's shot is drawn nearer the camera along its own line to it, and smaller by as much: the same dot on
      // the screen, over whatever flies (TUNING.goo.clear.shots)
      if (CL && !bl.hero) {
        const dx = cam.x - x, dy = cam.y - BULLET_Y, dz = cam.z - z, k = CL.shots / Math.max(CL.shots * 2, Math.hypot(dx, dy, dz)), q = s * (1 - k);
        this._m.makeScale(q, q, q).setPosition(x + dx * k, BULLET_Y + dy * k, z + dz * k);
      } else this._m.makeScale(s, s, s).setPosition(x, BULLET_Y, z);
      bm.setMatrixAt(n, this._m);
      this._c.setHex(bl.color); this.bCol.setXYZ(n, this._c.r, this._c.g, this._c.b);
      n++;
    }
    bm.count = n; this.shots.end();
    bm.instanceMatrix.needsUpdate = true;
    this.bCol.needsUpdate = true;
    // v103: the corpse fire waiting to bite: its seed, and a bar along each line it will fire down
    {
      const V = T.revenge.view, sm = this.seeds, tm = this.ticks, hm = this.heads, M = this._m;
      let ns = 0, nt = 0;
      for (const sd of w.seeds ?? []) {
        if (ns >= V.maxSeeds) break;
        const k = Math.min(1, Math.max(0, 1 - sd.t / sd.tell)), blink = k > V.blinkFrom && Math.floor(k * V.blinks) % 2 === 0;
        const r = V.seed[0] + (V.seed[1] - V.seed[0]) * k;
        M.makeScale(r, r, r).setPosition(sd.x, BULLET_Y, sd.z); sm.setMatrixAt(ns, M);
        sm.setColorAt(ns, this._c.setHex(sd.opts.color).lerp(_white, blink ? V.blinkWhite : V.lift)); ns++;
        const len = V.tick.len * Math.min(1, k / V.tick.grow);
        for (const a of sd.angles) {
          if (nt >= V.maxTicks) break;
          M.makeRotationY(-a).scale(_tickS.set(Math.max(len, 1e-3), V.tick.h, V.tick.w))
            .setPosition(sd.x + Math.cos(a) * V.tick.from, V.tick.y, sd.z + Math.sin(a) * V.tick.from);
          tm.setMatrixAt(nt, M); tm.setColorAt(nt, this._c.setHex(sd.opts.color).lerp(_white, V.tick.lift));
          const H = V.tick.head, d = V.tick.from + len;
          M.makeRotationY(-a).scale(_tickS.set(H, 1, H)).setPosition(sd.x + Math.cos(a) * d, V.tick.y + 0.005, sd.z + Math.sin(a) * d);
          hm.setMatrixAt(nt, M); hm.setColorAt(nt, this._c); nt++;
        }
      }
      for (const [m, c] of [[sm, ns], [tm, nt], [hm, nt]]) { m.count = c; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    }
    this.juice.sync(w, alpha, BULLET_Y);
    this.light.sync(w, alpha, this.views);
    // v76: a caustic under every body, in its colour, slid away from the sun
    {
      const C = T.light.arena.caustic, O = this.light.sunOff, cm = this.caustics, M = this._cm ||= new THREE.Matrix4(), col = this._cc ||= new THREE.Color();
      let c = 0;
      for (const g of w.gels) {
        if (c >= C.cap) break;
        if (!g.alive || (g.state === 'appear' && g.t < 0)) continue;
        const v = this.views.get(g.id);
        if (!v || !v.root.visible) continue;
        const grow = (g.child || !(g.t < T.gel.swell) ? 1 : smooth(g.t / T.gel.swell)) * worn(g);
        const spread = Math.max(0.6, Math.min(1.6, v.squash.scale.x));
        const r = g.r * C.r * grow * spread * (v.shadow ?? 1);
        if (r < 0.1) continue;
        const LC = this.causticShape, thru = v.clear ? C.big : null;   // v194: a big jelly lets the sun through: its shadow is stained with it (`big`)
        if (LC) {
          // v128: thrown INTO the body's shadow (the world's sun, light.js sunDir). v132: a pool just past its foot —
          // `at` × its radius on, `long` × and `wide` × its radius in size — where v128's ran most of the shadow's
          // length and read as a glowing tail where the dark should be (the concept: dark, with a pool in it)
          const d = this.light.sunDir, R = g.r * grow * spread, off = R * (thru?.at ?? LC.at);
          this._cq ||= new THREE.Quaternion(); this._cs ||= new THREE.Vector3(); this._cp ||= new THREE.Vector3();
          this._cq.setFromAxisAngle(this._cy ||= new THREE.Vector3(0, 1, 0), Math.atan2(-d.dz, d.dx));
          M.compose(this._cp.set(g.px + (g.x - g.px) * alpha + d.dx * off, C.y, g.pz + (g.z - g.pz) * alpha + d.dz * off), this._cq, this._cs.set(R * (thru?.long ?? LC.long), 1, R * (thru?.wide ?? LC.wide)));
        } else M.makeScale(r, 1, r).setPosition(g.px + (g.x - g.px) * alpha + O.x * r, C.y, g.pz + (g.z - g.pz) * alpha + O.z * r);
        cm.setMatrixAt(c, M);
        col.setHex(T.species[g.kind]?.color ?? 0xffffff).multiplyScalar((g.isBoss ? C.boss : 1) * (g.heavy ? C.heavy : 1) / Math.sqrt(spread) * (LC?.k ?? 1) * (thru?.k ?? 1));
        cm.setColorAt(c++, col);
      }
      cm.count = c; cm.instanceMatrix.needsUpdate = true; if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
    }
    this.pickups.sync(w, alpha, time);
    this.challenge.sync(w, alpha, time);
    this.posts.sync(w, alpha, time);
    this.posts.sink(this.closed > 0 ? _edge.box : null, (this.closed ?? 0) * T.closing.depth, this.camera?.position);   // v195: what stands on the floor that closed off went down with it
    this.slams.sync(w, alpha, time);
    this.hints.sync(w, alpha, time, this.camera);
    this.goo?.setBodies(w, alpha);
    this.water.setBodies(w, alpha, T.sim.dt);

    // lobs in flight, hazards on the floor (a slow pulse, fading out at the end)
    let k = 0;
    for (const l of w.lobs) {
      if (k >= 64) break;
      const x = l.px + (l.x - l.px) * alpha, z = l.pz + (l.z - l.pz) * alpha;
      this._m.makeScale(l.size, l.size, l.size).setPosition(x, l.y, z);
      this.lobMesh.setMatrixAt(k, this._m); this.lobMesh.setColorAt(k, this._c.setHex(l.color)); k++;
    }
    this.lobMesh.count = k; this.lobMesh.instanceMatrix.needsUpdate = true;
    if (this.lobMesh.instanceColor) this.lobMesh.instanceColor.needsUpdate = true;
    k = 0;
    for (const z of w.hazards) {
      if (z.kind === 'poison') continue;          // 1.x's poison is invisible; the poured trail is the read
      if (k >= 96) break;
      const s = z.r * (0.94 + 0.06 * Math.sin(time * 5 + z.x)) * Math.min(1, z.life / 0.4, (z.max - z.life) / 0.15 + 0.2) * (onFloor(z.x, z.z) > 0.5 ? 1 : 0);   // (v195: none lies where the floor has gone)
      this._m.makeScale(s, 1, s).setPosition(z.x, 0.015, z.z);
      this.hazMesh.setMatrixAt(k, this._m); this.hazMesh.setColorAt(k, this._c.setHex(z.color)); k++;
    }
    this.hazMesh.count = k; this.hazMesh.instanceMatrix.needsUpdate = true;
    if (this.hazMesh.instanceColor) this.hazMesh.instanceColor.needsUpdate = true;
    this._cords(w, alpha, time);
  }

  // v106: the strands that stand, each a waving cord of goo between its two bodies (where they are drawn)
  _cords(w, alpha, time) {
    const P = T.forms.pair, C = P.view, m = this.cords, cap = C.max * C.segs, up = this._up ||= new THREE.Vector3(0, 1, 0);
    const dir = this._cdir ||= new THREE.Vector3(), q = this._cq ||= new THREE.Quaternion(), sc = this._csc ||= new THREE.Vector3(), at = this._cat ||= new THREE.Vector3();
    let n = 0;
    for (const { L, a, b } of liveStrands(w)) {
      if (n + C.segs > cap) break;
      const ax = a.px + (a.x - a.px) * alpha, az = a.pz + (a.z - a.pz) * alpha, bx = b.px + (b.x - b.px) * alpha, bz = b.pz + (b.z - b.pz) * alpha;
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1e-6, nx = -dz / len, nz = dx / len;
      const stretch = Math.min(1, Math.max(0, (len - P.min) / (P.max - P.min))), wid = C.w * (1 - stretch * C.thin), hex = T.species[L.kind]?.color ?? 0xffffff;
      let px = ax, py = C.y, pz = az;
      for (let k = 1; k <= C.segs; k++) {
        const t = k / C.segs, arc = Math.sin(t * Math.PI), wave = arc * Math.sin(time * C.hz + t * C.waves + L.id) * C.amp;
        const x = ax + dx * t + nx * wave, z = az + dz * t + nz * wave, y = C.y + arc * C.lift;
        dir.set(x - px, y - py, z - pz);
        const l = Math.max(dir.length(), 1e-6);
        q.setFromUnitVectors(up, dir.multiplyScalar(1 / l));
        m.setMatrixAt(n, this._m.compose(at.set(px, py, pz), q, sc.set(wid, l, wid))); m.setColorAt(n, this._c.setHex(hex)); n++;
        px = x; py = y; pz = z;
      }
    }
    m.count = n; m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  // 1.x's per-frame body: silhouette × breath × the smear it drags along the
  // floor (nose lifts, rear drags), all anchored at the floor contact.
  _shape(v, time, grow, tell) {
    const r = (v.r ?? v.S.radius) * grow;
    const breathe = (v.kind === 'splitta' ? B.breatheAmpSplitta : B.breatheAmp) * Math.sin(time * B.breatheHz + v.phase);
    const sp = Math.hypot(v.vx, v.vz);
    if (sp > 0.4) v.yaw = Math.atan2(v.vx, v.vz);
    if (v.shape) {
      const drag = Math.min(sp * B.dragStretchPerSpeed, B.dragMax);
      const inflate = tell > 0 ? 0.12 * tell : 0;
      v.body.rotation.set(-drag * B.rearDragTilt, v.yaw, 0);
      v.body.scale.set(
        r * v.shape.x * (1 - breathe * 0.5) * (1 + inflate),
        r * v.shape.y * (1 + breathe - drag * 0.25) * (1 + inflate),
        r * v.shape.z * (1 - breathe * 0.5 + drag) * (1 + inflate));
    } else {
      v.body.rotation.set(0, v.yaw, 0);
      v.body.scale.set(r * (1 - breathe * 0.25), r * (1 + breathe * 0.5), r * (1 - breathe * 0.25));
    }
  }

  // droplets of goo thrown from a point (a lob's splash)
  spray(x, z, n, hex, size) {
    for (let i = 0; i < n && this.chunks.length < this.chunkMax; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6, sp = rand(2.5, 5.5);
      const s = rand(...size);
      this.chunks.push({ fam: 'blob', x, y: 0.4, z, vx: Math.cos(a) * sp, vy: rand(2, 5), vz: Math.sin(a) * sp, s, hex, life: D.chunkLife, sq: 1, sqV: 0, age: 0, strand: false, bounces: 0, rest: false, vol: D.melt.vol * VOLC * s * s * s });
    }
  }

  // v154: a BIG BOSS's death (TUNING.bossDeath). Its view is taken out of the live ones and kept, shuddering,
  // flashing and cracking, for `dur` s; then the kill it came from is played out as any kill is, `final` × its size.
  // The view's alone: the sim, the score and the wave went on without it
  _throe(e, w) {
    const BD = T.bossDeath, v = this.views.get(e.id);
    if (!BD?.on || !e.boss || !BD.kinds.includes(e.kind) || !v) return false;
    this.views.delete(e.id);
    const p = v.root.position, a0 = Math.random() * Math.PI * 2;
    const cracks = Array.from({ length: BD.cracks }, (_, i) => ({ a: a0 + (i / BD.cracks) * Math.PI * 2 + (Math.random() - 0.5) * 0.5, d: e.r * 0.6 }));
    const scale = v.own ? v.root.scale.x : v.body.scale.x;
    this.throes.push({ v, e, w, flesh: BD.flesh.on && this._fleshy(v, { size: e.size, r: e.r }), t: 0, pop: 0, crackT: 0, x: p.x, y: p.y, z: p.z, scale, cracks, emissive: v.mat?.emissive?.getHex?.() ?? null });
    v.squash.scale.set(1, v.squat ?? 1, 1); if (v.auraRing) v.auraRing.visible = false;   // (v193: a dead boss is no danger, so its ring is gone)
    this.fx?.shake?.(BD.shake[0]);
    return true;
  }

  _stepThroes(dt) {
    const BD = T.bossDeath, LB = T.light.arena.burstCap;
    for (let i = this.throes.length - 1; i >= 0; i--) {
      const th = this.throes[i], { v, e } = th, hex = e.color ?? T.species[e.kind]?.color ?? 0xffffff;
      th.t += dt;
      const u = Math.min(1, th.t / BD.dur);
      // the body: a shudder that rises, a slow swell, a white flash that comes faster and faster
      const calm = CALM.value, sh = BD.shudder * u * (1 - calm) * e.r;
      v.root.position.set(th.x + (Math.random() - 0.5) * 2 * sh, th.y, th.z + (Math.random() - 0.5) * 2 * sh);
      const TF = th.flesh ? BD.flesh : null, k = th.scale * (1 + (TF ? TF.swell : BD.swell) * u * u);
      if (v.own) v.root.scale.setScalar(k); else v.body.scale.setScalar(k);
      const hz = BD.flash[0] + (BD.flash[1] - BD.flash[0]) * u * u;
      th.ph = (th.ph ?? 0) + dt * (calm ? Math.min(hz, BD.flashCalm) : hz);   // v180: REDUCE MOTION holds the flashing at a few a second
      const lit = Math.sin(th.ph * Math.PI * 2) > 0.2;
      if (v.mat?.emissive) v.mat.emissive.setHex(lit ? hex : 0x000000).multiplyScalar(TF ? TF.tint : 1).lerp(_white, lit ? (TF ? TF.whiten : BD.whiten) * (0.4 + 0.6 * u) : 0);
      if (TF) { v.root.updateMatrixWorld(true); if (v.flesh) { this._stepFlesh(v, dt); this._stepClear(v); } }
      // the cracks: light and dark goo run out along each line
      if (!TF && (th.crackT -= dt) <= 0) {
        th.crackT = BD.crackEvery;
        const C = BD.crackLight, G = BD.crackGoo, len = e.r * BD.crackLen;
        for (const c of th.cracks) {
          if (c.d >= len) continue;
          const step = (len / (BD.dur * 0.75)) * BD.crackEvery * (0.6 + Math.random() * 0.8);
          const cx = Math.cos(c.a), cz = Math.sin(c.a), x0 = th.x + cx * c.d, z0 = th.z + cz * c.d;
          c.d += step; c.a += (Math.random() - 0.5) * 0.25;   // a crack wanders a little
          if (this.goo) this.goo.pour(x0, z0, G.rad, G.vol, _dim.setHex(hex).multiplyScalar(0.3).getHex(), cx, cz, step);
          else this.splats?.puddle(x0 + cx * step, z0 + cz * step, G.rad * 2, hex);
          if (this.light.bursts.length < LB) this.light.bursts.push({ x: x0 + cx * step, z: z0 + cz * step, r: C.r, k: C.k, life: C.life, max: C.life, hex });
        }
      }
      // the pops: goo bursts out of it, a little shake each
      while (th.pop < BD.pops.length && th.t >= BD.pops[th.pop]) {
        th.pop++;
        const a = Math.random() * Math.PI * 2, px = th.x + Math.cos(a) * e.r * 0.8, pz = th.z + Math.sin(a) * e.r * 0.8, P = BD.popLight;
        if (this.goo) this.goo.spray(px, e.r * 0.8, pz, BD.popN, hex, { dx: Math.cos(a), dz: Math.sin(a), cone: 0.9, speed: [3, 8], up: [2, 6] });
        else this.spray(px, pz, BD.popN, hex, BD.popSize);
        if (!TF && this.light.bursts.length < LB) this.light.bursts.push({ x: px, z: pz, r: P.r, k: P.k, life: P.life, max: P.life, hex });
        if (TF) this._biteAt(v, a, e, TF.cut);
        this.fx?.shake?.(BD.shake[0]);
      }
      if (th.t < BD.dur) continue;
      // the end: the kill it came from, played out as any kill is, bigger
      this.throes.splice(i, 1);
      v.root.position.set(th.x, th.y, th.z);
      if (v.mat?.emissive && th.emissive != null) v.mat.emissive.setHex(th.emissive);
      this.views.set(e.id, v);
      const fin = { ...e, r: e.r * (th.flesh ? BD.flesh.final : BD.final), dim: th.flesh ? BD.flesh.light : 1, throeDone: true };
      this.onEvent(fin, th.w);
      this.fx?.shake?.(BD.shake[1]);
      this.fx?.sound?.({ type: 'kill', kind: e.kind, x: e.x, z: e.z, m: 1 });
    }
  }

  // Everything that runs on the frame clock rather than the sim's: ripples
  // dying out, the dying playing out their last beat, chunks in flight.
  stepFx(dt, time) {
    this.juice.step(dt);
    this.light.step(dt);
    this.pickups.stepFx(dt);
    this._stepEyes(dt);
    // v189: where he stands, and the camera, for what flies to keep clear of (TUNING.goo.clear)
    const hr = this.hero.root, keep = T.goo.clear.on && this.camera && hr.visible ? Object.assign(this._keep ||= {}, { x: hr.position.x, y: T.hero.radius, z: hr.position.z, cam: this.camera.position }) : null;
    this.tear.step(dt, this.hx, this.hz, w0(this, hr), this.goo, this.edge, this.camera?.position); for (const p of this.tear.sim.lands) this.water.land(p.c[0], p.c[2], p.r * 0.5);   // v191: a piece slaps down
    this._stepGobs(dt, w0(this, hr));   // v190
    if (this.goo) { this.goo.step(dt); this.goo.sync(keep); }   // the goo's drops fly, and what they lay down goes to the film
    this.water.step(dt);                                    // v144: and what moved in the water moves the water
    // jelly halves: step, redraw, and in their last part slump into the puddle
    const J = D.jelly;
    for (let i = this.jellies.length - 1; i >= 0; i--) {
      const j = this.jellies[i];
      j.age += dt;
      j.body.step(Math.min(dt, 1 / 30));
      const pos = j.geo.attributes.position, nor = j.geo.attributes.normal;
      j.geo.setDrawRange(0, j.body.fill(pos.array, nor.array));
      pos.needsUpdate = true; nor.needsUpdate = true;
      const t = j.age / J.life, k = t <= J.shrinkFrom ? 1 : Math.max(0, 1 - (t - J.shrinkFrom) / (1 - J.shrinkFrom));
      j.mesh.scale.set(0.55 + 0.45 * k, k * k, 0.55 + 0.45 * k);
      if (j.age >= J.life) { this.scene.remove(j.mesh); j.geo.dispose(); this.jellies.splice(i, 1); }
    }
    if (this.warming?.length) {
      for (let i = this.warming.length - 1; i >= 0; i--) if (--this.warming[i].frames <= 0) { this.scene.remove(this.warming[i].mesh); this.warming[i].mesh.geometry.dispose(); this.warming.splice(i, 1); }
    }
    // the hero's ghosts fade and shrink; the muzzle pop swells and fades
    const hv = this.hero, L = T.heroLook;
    for (const g of hv.ghosts) {
      if (g.life <= 0) continue;
      g.life -= dt;
      const t = Math.max(0, g.life / L.ghost.life), k = T.hero.radius * (L.ghost.scale + (1 - L.ghost.scale) * t);
      g.fade.value = L.ghost.opacity * t;
      g.mesh.scale.set(k * g.sq.x, k * g.sq.y, k * g.sq.z);
      g.mesh.visible = g.life > 0;
    }
    this.shots.step(dt);
    if (hv.muzzleT > 0) {
      hv.muzzleT -= dt;
      const t = Math.max(0, hv.muzzleT / L.muzzle.life);
      hv.muzzle.material.opacity = L.muzzle.opacity * t;
      hv.muzzle.scale.setScalar(L.muzzle.r * (L.muzzle.scale[1] - (L.muzzle.scale[1] - L.muzzle.scale[0]) * t));
      hv.muzzle.visible = hv.muzzleT > 0;
    }
    for (const v of this.views.values()) {
      if (v.hit > 0) { v.hit = Math.max(0, v.hit - dt / B.hitRipple); if (v.mat?.gel) v.mat.gel.hit.value = v.hit; }
    }
    this._stepThroes(dt);   // v154
    // the dying: 1.x updateDeath — swell to 2.3x and thrash out over 0.28 s
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const v = this.dying[i];
      v.dyingT -= dt;
      const t = Math.min(1, 1 - v.dyingT / B.death);
      // 1.x destroy(): the squash resets and the body pops as a uniform dome
      // of its own size × (1 + 1.3t) (enemy.js:2968-2984, 3013-3029)
      v.squash.scale.set(1, v.squat ?? 1, 1);   // (v131: still squat as it pops)
      if (v.own) v.root.scale.setScalar(1 + t * B.deathSwell);
      else v.body.scale.setScalar((v.r ?? v.S.radius) * (1 + t * B.deathSwell));
      if (v.mat?.gel) v.mat.gel.tear.value = Math.max(0, v.dyingT / B.death);
      if (v.dyingT <= 0) { this._release(v); this.dying.splice(i, 1); }
    }
    this.heat = Math.max(0, this.heat - D.heatDecay * dt);

    // goo in flight: 1.x's chunk physics — gravity, a squash and a skid where
    // it lands, its own wobble, and a shrink over its last moments; v83: a
    // strand trailing it out of the burst until it snaps, a bounce and a
    // jiggle where it lands, a slide to a stop, and a melt into the floor's film
    const HX = this.hx, HZ = this.hz, k = Math.min(3, dt * 60), Bn = D.bounce, Wb = D.wobble, St = D.strand, goo = this.goo;
    const fric = Math.exp(-D.friction * dt);
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const c = this.chunks[i];
      if ((c.life -= dt) <= 0) { this.chunks.splice(i, 1); continue; }
      c.age += dt;
      c.vy -= D.gravity * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      // v195: past the floor's edge there is nothing to land on (it lay on the void)
      if (c.off ||= !!this.edge && c.y < c.s * 0.5 && this.edge.sdf(c.x, c.z) > c.s * 0.5) { c.rest = false; if (c.y < -c.s) { this.chunks.splice(i, 1); continue; } }
      else if (c.y < c.s * 0.5) {
        c.y = c.s * 0.5;
        if (c.vy < 0) {
          const vin = -c.vy;
          if (vin > Bn.min && c.bounces < Bn.max) { c.vy = vin * Bn.e; c.bounces++; c.sqV -= Bn.squash * Math.min(1, vin / 6); }
          else { c.vy = 0; c.sqV -= 0.4 * vin * 0.25; c.rest = true; }
          c.vx *= D.floorKeep; c.vz *= D.floorKeep;
          c.strand = false;   // landed: it has torn free
        }
      }
      if (c.rest) { c.vx *= fric; c.vz *= fric; }
      c.sqV = (c.sqV - (c.sq - 1) * Wb.k * k) * Math.pow(Wb.damp, k);
      c.sq = Math.max(0.3, Math.min(1.7, c.sq + c.sqV * k));
      if (Math.abs(c.x) > HX - c.s) { c.x = Math.sign(c.x) * (HX - c.s); c.vx *= -0.4; }
      if (Math.abs(c.z) > HZ - c.s) { c.z = Math.sign(c.z) * (HZ - c.s); c.vz *= -0.4; }
      // its last moments: with the goo on it melts into the film under it, pouring
      // its goo as it shrinks (so the puddle grows as the chunk goes); without, it fades
      if (goo && c.vol > 0 && c.life < D.shrink) {
        const dv = Math.min(c.vol, c.vol * dt / Math.max(0.05, c.life + dt));
        goo.pour(c.x, c.z, Math.max(0.05, c.s * 0.8), dv, c.hex);
        c.vol -= dv;
      }
    }
    const n = { blob: 0, cube: 0 };
    let ns = 0;
    const sm = this.strands, up = this._up ||= new THREE.Vector3(0, 1, 0), dir = this._dir ||= new THREE.Vector3(), q = this._q ||= new THREE.Quaternion(), sc = this._sc ||= new THREE.Vector3(), at = this._at ||= new THREE.Vector3();
    for (const c of this.chunks) {
      const thin = keep ? clearAt(T.goo.clear, keep.x, keep.y, keep.z, keep.cam, c.x, c.y, c.z) : 1, fade = Math.min(1, c.life / D.shrink) * thin, s = c.s * fade, sx = s / Math.sqrt(c.sq);
      this._m.makeScale(sx, s * c.sq, sx).setPosition(c.x, c.y, c.z);
      const m = this.chunkMesh[c.fam];
      m.setMatrixAt(n[c.fam], this._m); m.setColorAt(n[c.fam], this._c.setHex(c.hex)); n[c.fam]++;
      // the strand: from the burst to the chunk, thinner the longer it is stretched, until it snaps
      if (c.strand && ns < this.chunkMax) {
        dir.set(c.x - c.ox, c.y - c.oy, c.z - c.oz);
        const len = dir.length(), mid = keep ? Math.min(thin, clearAt(T.goo.clear, keep.x, keep.y, keep.z, keep.cam, (c.x + c.ox) / 2, (c.y + c.oy) / 2, (c.z + c.oz) / 2)) : 1, w = mid * c.s * St.w * Math.pow(Math.max(0, 1 - len / St.max), 0.6) * Math.max(0, 1 - c.age / St.life);
        if (len < 1e-3 || w < 0.004) { c.strand = false; continue; }
        q.setFromUnitVectors(up, dir.multiplyScalar(1 / len));
        sm.setMatrixAt(ns, this._m.compose(at.set(c.ox, c.oy, c.oz), q, sc.set(w, len, w))); sm.setColorAt(ns, this._c.setHex(c.hex)); ns++;
      }
    }
    for (const [fam, m] of Object.entries(this.chunkMesh)) {
      m.count = n[fam];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    sm.count = this.strandCount = ns; sm.instanceMatrix.needsUpdate = true;
    if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
  }
}

const S0 = (kind) => T.species[kind]?.family;
const _heatC = new THREE.Color(), _one = { x: 1, y: 1, z: 1 };   // v189
const w0 = (A, hr) => (hr.visible ? { x: hr.position.x, z: hr.position.z } : null);   // v189: the hero as he stands, for the pieces he shoves
const _white = new THREE.Color(0xffffff), _dim = new THREE.Color(), _gooC = new THREE.Color(), _tickS = new THREE.Vector3(), _hsl = { h: 0, s: 0, l: 0 };
const VOLC = 4 / 3 * Math.PI;   // a chunk of radius s is drawn as VOLC s³ of goo

// v82: the press the sim reported (v.press, the body itself: sim/press.js's
// vector, total and axis, metres; pressR the body's radius) eased into the
// gel's contact uniform — a direction in the body's own frame (the mesh is
// yawed the way it moves, as hitDir is) and two depths in radii, quick to rise
// and slower to let go. v90: the side facing the push takes the vector's share
// plus the balance, the far side the balance alone — one body against you
// flattens one side, two either side flatten both. Before this the vector
// alone was read, and a squeeze from both sides read as nothing.
// v129 (the owner's jelly notes, docs/jelly-softbody-notes: "propagate an impact through the body as a damped wave",
// "wobble returns to a stable rest state"): the top of a body is a mass on a spring over its foot — pushed, it lags
// behind; stopped, it swings on past and settles (TUNING.blob.wobble: `hz` for a body `r0` m round, slower the bigger,
// `damp` of critical, `gain` radii of lean a m/s² of push, never past `max`). Drawn only: the sim never sees it, and
// the shear keeps the body's volume (gel.js). Sub-stepped, so a slow frame cannot blow it up
function wobble(v, g, dt) {
  const W = T.blob.wobble, u = v.mat?.userData?.u;
  if (!W || !u?.lean) return;
  if (v.pvx == null || !(dt > 0)) { v.pvx = v.vx; v.pvz = v.vz; return; }
  const ax = (v.vx - v.pvx) / dt, az = (v.vz - v.pvz) / dt;
  v.pvx = v.vx; v.pvz = v.vz;
  const w = 2 * Math.PI * W.hz / Math.sqrt(Math.max(1, (g.r || W.r0) / W.r0)), k = w * w, c = 2 * W.damp * w;
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++) {
    v.jvx += (-k * v.jx - c * v.jvx - ax * W.gain) * h; v.jvz += (-k * v.jz - c * v.jvz - az * W.gain) * h;
    v.jx += v.jvx * h; v.jz += v.jvz * h;
  }
  const m = Math.hypot(v.jx, v.jz);
  if (m > W.max) { v.jx *= W.max / m; v.jz *= W.max / m; v.jvx *= 0.5; v.jvz *= 0.5; }
  // into the body's own frame (it is turned to face where it goes)
  const cy = Math.cos(v.yaw || 0), sy = Math.sin(v.yaw || 0);
  u.lean.value.set(v.jx * cy - v.jz * sy, v.jx * sy + v.jz * cy);
}

function contactEase(v, dt, yaw) {
  const u = v.mat?.gel?.contact;
  if (!u) return;
  const C = B.contact, p = v.press, R = v.pressR || 1;
  const vx = p?.pressX || 0, vz = p?.pressZ || 0, pm = Math.hypot(vx, vz), tot = Math.max(p?.pressM || 0, pm);
  const wantF = Math.min(C.max, (((tot + pm) / 2) / R) * C.gain), wantB = Math.min(C.max, (((tot - pm) / 2) / R) * C.gain);
  const cd = v.cd || 0, cb = v.cb || 0;
  const kF = Math.min(1, (wantF > cd ? C.attack : C.release) * dt), kB = Math.min(1, (wantB > cb ? C.attack : C.release) * dt);
  v.cd = cd + (wantF - cd) * kF; v.cb = cb + (wantB - cb) * kB;
  // the direction: the vector's while it has one, else the folded axis (a squeeze from both sides has an axis and no net push)
  let dx = vx, dz = vz;
  if (pm < 1e-6) { dx = p?.pressAX || 0; dz = p?.pressAZ || 0; }
  const dl = Math.hypot(dx, dz);
  if (dl > 1e-6) {
    const c = Math.cos(yaw), s = Math.sin(yaw), wx = dx / dl, wz = dz / dl, k = Math.max(kF, kB);
    const lx = wx * c - wz * s, lz = wx * s + wz * c;
    v.cx = (v.cx || 0) + (lx - (v.cx || 0)) * k; v.cz = (v.cz || 0) + (lz - (v.cz || 0)) * k;
    const l = Math.hypot(v.cx, v.cz) || 1; v.cx /= l; v.cz /= l;
  }
  u.value.set(v.cx || 0, v.cz || 0, v.cd, v.cb);
}
const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
