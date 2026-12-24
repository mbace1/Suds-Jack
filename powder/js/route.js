// Route — the race line, and the reason to go down into the rift.
//
// Gates are laid alternately ON the canyon floor and OUT on the flats. That is
// the whole design: the salt pan is the fastest surface in the game and the
// canyon is where the salt is, so a run is a sequence of decisions about when
// to drop in and when to climb out. You cannot climb a 60-degree wall, so the
// exits are the breaches the terrain already generates — finding the next one
// in time IS the game.
//
// A gate is a plane you cross, not a hoop you thread: catching it needs you
// within `RADIUS` of the post line. Threading would be a different, meaner
// game, and this one is already asking you to read a canyon at 300 km/h.
import * as THREE from 'three';
import { PAL } from './palette.js?v=11';

// Half the terrain's breach cycle, so gates land alternately on the deepest
// part of the rift and on a breach — which guarantees a way in and a way out
// exists between every pair of them. Decoupling these two numbers means a
// gate can sit on a canyon floor with no reachable entrance for 400 m.
export const SPACING = 470;
const FIRST = 940;
export const RADIUS = 46;

export class Route {
  constructor(terrain, scene) {
    this.terrain = terrain;
    this.scene = scene;
    this.index = 0;
    this._built = -1;
    this.t = 0;
    this.lights = new WayLights(scene);
    // the arrows are a promise: nothing you can hit stands on the way
    this._ways = new Map();
    terrain.clearOf = (x, z, room = 21) => z < -40 && Math.abs(x - this.wayX(z)) < room;
  }

  /** Where the way runs at this z — what the arrows stand on. */
  wayX(z) {
    const i = Math.max(0, Math.ceil((-z - FIRST) / SPACING));
    let w = this._ways.get(i);
    if (!w) this._ways.set(i, w = this.way(i).pts);
    let k = 1;
    while (k < w.length - 1 && z < w[k].z) k++;
    const a = w[k - 1], b = w[k], t = Math.min(1, Math.max(0, (a.z - z) / (a.z - b.z)));
    // follow the canyon's own bends between two corners
    const T = this.terrain, ca = T.canyonX(a.z), cb = T.canyonX(b.z);
    return a.x + (b.x - a.x) * t + (t < 1 && t > 0 ? T.canyonX(z) - (ca + (cb - ca) * t) : 0);
  }

  /** Where gate `i` stands. Even gates in the rift, odd gates out on the flats. */
  at(i, out = {}) {
    const z = -FIRST - i * SPACING;
    const cx = this.terrain.canyonX(z);
    if (i % 2 === 0) {
      // even gates land on the deepest part of the rift: to take one you have
      // to actually be down there
      out.x = cx; out.z = z; out.rift = true;
    } else {
      // odd gates land beside a breach, out on the open ground — the climb
      // out, and the leg of the run that is flatland rather than canyon
      const side = (i % 4 === 1) ? 1 : -1;
      out.x = cx + side * 150; out.z = z; out.rift = false;
    }
    out.y = this.terrain.height(out.x, out.z);
    out.i = i;
    return out;
  }

  get current() { return this.at(this.index, this._cur || (this._cur = {})); }

  /** Did this position take the gate? Advances if so. */
  check(x, z) {
    const g = this.current;
    if (Math.hypot(x - g.x, z - g.z) < RADIUS) { this.index++; return true; }
    // never let a missed gate strand the run — once you are well past it, it
    // counts as blown and the route moves on rather than sending you back
    if (z < g.z - 140) { this.index++; return false; }
    return false;
  }

  /**
   * v13: the way from the last gate to gate `i`, as corners on the ground.
   * Every leg crosses the canyon rim, and the walls cannot be climbed, so every
   * leg goes through a breach: `from`..`to` is that stretch.
   */
  way(i) {
    const T = this.terrain, g = this.at(i, {}), out = [];
    const add = (off, z) => out.push({ x: T.canyonX(z) + off, z });
    if (i === 0) {
      add(95, -70); add(84, -290); add(24, -470); add(0, -600); add(0, g.z);
      return { pts: out, from: -300, to: -560, door: { off: 42, z: -415 }, rift: true };
    }
    const p = this.at(i - 1, {});
    if (g.rift) {
      const s = p.x - T.canyonX(p.z), b = p.z;
      add(s, b); add(s * 0.76, b - 70); add(s * 0.22, b - 165); add(0, b - 235); add(0, g.z);
      return { pts: out, from: b - 20, to: b - 210, door: { off: s * 0.53, z: b - 110 }, rift: true };
    }
    const s = g.x - T.canyonX(g.z), b = g.z;
    add(0, p.z); add(0, b + 235); add(s * 0.22, b + 165); add(s * 0.76, b + 70); add(s, b);
    return { pts: out, from: b + 210, to: b + 30, door: { off: s * 0.53, z: b + 110 }, rift: false };
  }

  /** Move the lights when the target changes, and keep them alive. */
  update(dt = 0, eye = null) {
    this.t += dt;
    if (this._built !== this.index) {
      this._built = this.index;
      this.lights.place(this.terrain, this.at(this.index, {}), this.at(this.index + 1, {}), this.way(this.index));
    }
    this.lights.animate(this.t, dt, eye);
  }

  /** The gate was taken: its ring bursts outward where it stood. */
  taken(i) { this.lights.burst(this.at(i, {})); }
}

// ------------------------------------------------------------ the way, in light
// v13. "The speed reads instantly, the goal does not." So the goal is IN THE
// WORLD now, and it is one sentence: follow the arrows to the light.
//   the COLUMN   cold light over the next gate, seen from anywhere; the one
//                after it is thinner and fainter
//   the RING     stands in the gate, opens as you near it, and you drive through
//   the ARROWS   stand along the ground from where you are to the ring. Cold
//                in the open, ORANGE where the way goes through a breach
//   the DOOR     two orange posts of light where the canyon wall opens
// Seven draw calls, none of them in the fog, the shadow map or the prepass.
// They paint over the haze in deep colour rather than adding light to it:
// added light on a pale sky is a pale sky.
const L_FX = 2;
const RING_R = 34;
const N_ARROW = 48;
const COLD = new THREE.Color(0x00b8a8), HOT = new THREE.Color(0xff5a00);

const BEAM_VERT = `
  uniform float uWide; varying float vUp; varying float vFace;
  void main() {
    vUp = position.y;
    vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float far = distance(o.xz, cameraPosition.xz);
    vec4 w = modelMatrix * vec4(position, 1.0);
    // never thinner than a few pixels, however far off it is
    w.xz = o.xz + normal.xz * max(uWide, far * 0.013 * uWide / 9.0);
    vFace = abs(dot(normalize(normal.xz), normalize(cameraPosition.xz - o.xz)));
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const BEAM_FRAG = `
  uniform vec3 uColor; uniform float uAlpha, uTime, uWhite; varying float vUp; varying float vFace;
  void main() {
    float core = smoothstep(0.72, 1.0, vFace);
    float run = 0.82 + 0.18 * sin(vUp * 34.0 - uTime * 5.0);
    float a = smoothstep(0.0, 0.55, vFace) * (1.0 - smoothstep(0.35, 1.0, vUp)) * uAlpha * run;
    gl_FragColor = vec4(mix(uColor, vec3(1.5), core * uWhite), a);
  }`;

class WayLights {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    const add = (m, order) => {
      m.frustumCulled = false; m.layers.set(L_FX); m.renderOrder = order; this.group.add(m); return m;
    };
    const tube = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true); tube.translate(0, 0.5, 0);
    const beam = (color, wide, alpha, white = 0.85) => add(new THREE.Mesh(tube, new THREE.ShaderMaterial({
      uniforms: { uColor: { value: color }, uWide: { value: wide }, uAlpha: { value: alpha }, uWhite: { value: white }, uTime: { value: 0 } },
      vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false,
    })), 6);
    this.next = beam(COLD, 9, 0.95);
    this.after = beam(COLD, 4, 0.34);
    this.door = [beam(HOT, 5, 1, 0.25), beam(HOT, 5, 1, 0.25)];
    const flat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const torus = new THREE.TorusGeometry(RING_R, 2.3, 6, 48);
    this.ring = add(new THREE.Mesh(torus, flat()), 7);
    this.ring.material.color.setRGB(0.02, 1.25, 1.12);
    this.blast = add(new THREE.Mesh(torus, flat()), 7);
    this.blast.material.color.setRGB(1.6, 2.2, 2.1);
    this.blast.visible = false; this.blastT = 1;

    // one fat arrowhead, standing, leaning away from you: a road sign, because
    // paint on the ground cannot be read from two metres up
    const sh = new THREE.Shape();
    sh.moveTo(0, 3.4); sh.lineTo(4.2, -0.6); sh.lineTo(4.2, -3.2); sh.lineTo(0, 0.6);
    sh.lineTo(-4.2, -3.2); sh.lineTo(-4.2, -0.6); sh.closePath();
    const g = new THREE.ShapeGeometry(sh);
    g.rotateX(-0.62); g.scale(1.15, 1.15, 1.15); g.translate(0, 6.2, 0);
    this.uArrow = { uTime: { value: 0 } };
    this.arrows = add(new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      uniforms: this.uArrow, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `
        attribute float aStep; uniform float uTime; varying vec3 vC; varying float vA;
        void main() {
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
          float far = distance(w.xyz, cameraPosition);
          // a pulse runs along them, toward the gate
          float p = pow(0.5 + 0.5 * cos(aStep * 0.7 - uTime * 6.0), 4.0);
          vC = instanceColor * (0.8 + p * 0.9) + p * 0.25;
          vA = smoothstep(16.0, 42.0, far) * (1.0 - smoothstep(300.0, 460.0, far)) * (0.72 + 0.28 * p);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main() { gl_FragColor = vec4(vC, vA); }`,
    }), N_ARROW), 5);
    const st = new Float32Array(N_ARROW); for (let i = 0; i < N_ARROW; i++) st[i] = i;
    g.setAttribute('aStep', new THREE.InstancedBufferAttribute(st, 1));
    this.arrows.setColorAt(0, COLD);
    this.o = new THREE.Object3D();
  }

  place(T, g, after, way) {
    this.g = g;
    this.next.position.set(g.x, g.y - 4, g.z); this.next.scale.y = 420;
    this.after.position.set(after.x, after.y - 4, after.z); this.after.scale.y = 300;
    this.ring.position.set(g.x, g.y + 15, g.z);
    // the door stands across the way, its posts either side of the arrows
    const d = way.door, cx = T.canyonX(d.z) + d.off;
    this.door.forEach((m, i) => {
      const x = cx + (i ? 21 : -21);
      m.position.set(x, T.height(x, d.z) - 3, d.z); m.scale.y = 74;
    });
    this.doorAt = { x: cx, z: d.z, rift: way.rift };
    // walk the corners, one arrow every so many metres
    const P = way.pts; let total = 0;
    for (let i = 1; i < P.length; i++) total += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    const gap = Math.max(26, total / (N_ARROW - 1)), o = this.o;
    let n = 0, carry = gap;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z);
      for (; carry < L && n < N_ARROW; carry += gap) {
        const k = carry / L, z = a.z + (b.z - a.z) * k;
        // follow the canyon's own bends between two corners
        const x = a.x + (b.x - a.x) * k + T.canyonX(z) - (T.canyonX(a.z) + (T.canyonX(b.z) - T.canyonX(a.z)) * k);
        if (g.z + 24 > z) continue;                       // the ring itself takes over
        o.position.set(x, T.height(x, z), z);
        o.rotation.y = Math.atan2(a.x - b.x, a.z - b.z);
        o.updateMatrix();
        this.arrows.setMatrixAt(n, o.matrix);
        this.arrows.setColorAt(n, z < way.from && z > way.to ? HOT : COLD);
        n++;
      }
      carry -= L;
    }
    this.arrows.count = n;
    this.arrows.instanceMatrix.needsUpdate = true; this.arrows.instanceColor.needsUpdate = true;
  }

  burst(g) { this.blast.position.set(g.x, g.y + 15, g.z); this.blastT = 0; this.blast.visible = true; }

  animate(t, dt, eye) {
    this.uArrow.uTime.value = t;
    for (const m of [this.next, this.after, ...this.door]) m.material.uniforms.uTime.value = t;
    if (this.g) {
      // it opens as you come: a coin at half a kilometre, a gateway up close
      const far = eye ? Math.hypot(eye.x - this.g.x, eye.z - this.g.z) : 300;
      const k = Math.min(1, Math.max(0, 1 - (far - 60) / 420));
      this.ring.scale.setScalar((0.4 + 0.6 * k * k * (3 - 2 * k)) * (1 + 0.025 * Math.sin(t * 5)));
      // stand clear of the glass when it fills the frame
      this.next.material.uniforms.uAlpha.value = 0.95 * Math.min(1, Math.max(0.12, (far - 25) / 120));
    }
    for (const m of this.door) {
      const near = eye ? Math.hypot(eye.x - m.position.x, eye.z - m.position.z) : 300;
      m.material.uniforms.uAlpha.value = Math.min(1, Math.max(0.10, (near - 18) / 90));
    }
    if (this.blast.visible) {
      this.blastT += dt * 1.6;
      this.blast.scale.setScalar(1 + this.blastT * 2.4);
      this.blast.material.opacity = Math.max(0, 1 - this.blastT);
      if (this.blastT >= 1) this.blast.visible = false;
    }
  }
}
