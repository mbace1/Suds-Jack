// ── The bird ───────────────────────────────────────────────────────────────
// Somebody to root for. Flat round shapes with one ink line round the lot, a
// face you can read at sixty pixels, a crest that lags and a scarf that streams.
// It is drawn on LAYER 1, straight onto the canvas after the bloom and the
// smear, so it is the one thing on screen that is never blurred.

import * as THREE from 'three';
import { COL } from './palette.js?v=5';
import { clamp, lerp } from './rng.js?v=5';

export const BIRD_LAYER = 1;
export const BIRD_SCALE = 1.9;
const INK = 0.12;

const mats = new Map();
const mat = (c) => {
  if (!mats.has(c)) mats.set(c, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false }));
  return mats.get(c);
};
const unit = new THREE.CircleGeometry(1, 36);

function add(parent, geo, color, x, y, z, sx = 1, sy = 1, rot = 0) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z); m.scale.set(sx, sy, 1); m.rotation.z = rot;
  m.layers.set(BIRD_LAYER);
  parent.add(m);
  return m;
}
// a round thing, and the same thing a little bigger in ink far behind it: every
// ink copy shares one depth, so overlapping parts melt into a single outline
function blob(parent, color, x, y, z, rx, ry, rot = 0, inkZ = -0.4) {
  if (inkZ !== null) add(parent, unit, COL.ink, x, y, inkZ, rx + INK, ry + INK, rot);
  return add(parent, unit, color, x, y, z, rx, ry, rot);
}
function poly(pts) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ShapeGeometry(s);
}
const arc = (a, b, r = 1, w = 0.34) => new THREE.RingGeometry(r - w, r, 20, 1, a, b);

const SCARF = 9;

export class Bird {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.scale.setScalar(BIRD_SCALE);
    scene.add(this.group);
    const spin = this.spin = new THREE.Group();     // tricks turn about the belly, not the wheels
    spin.position.y = 1.6; this.group.add(spin);
    const rig = this.rig = new THREE.Group();
    rig.position.y = -1.6; spin.add(rig);

    // the board
    blob(rig, COL.wheels, 0.85, 0.12, 0.02, 0.2, 0.2);
    blob(rig, COL.wheels, -0.85, 0.12, 0.02, 0.2, 0.2);
    const deck = poly([[-1.62, 0.56], [-1.5, 0.66], [-1.15, 0.42], [1.15, 0.42], [1.5, 0.66], [1.62, 0.56], [1.25, 0.22], [-1.25, 0.22]]);
    add(rig, deck, COL.ink, 0, -0.05, -0.4, 1.07, 1.3);
    add(rig, deck, COL.board, 0, 0, 0.04);

    // everything soft stands on the board and squashes from it
    const body = this.body = new THREE.Group();
    body.position.y = 0.42; rig.add(body);
    blob(body, COL.beak, 0.42, 0.1, 0.05, 0.34, 0.15);
    blob(body, COL.beak, -0.34, 0.1, 0.05, 0.34, 0.15);
    const feather = poly([[0, -0.16], [0.7, -0.2], [0.95, 0], [0.7, 0.2], [0, 0.16]]);
    this.tail = new THREE.Group(); this.tail.position.set(-0.85, 1.05, 0); body.add(this.tail);
    for (const [r, c] of [[2.75, COL.wing], [2.45, COL.bird]]) {
      add(this.tail, feather, COL.ink, 0, 0, -0.4, 1.12, 1.6, r);
      add(this.tail, feather, c, 0, 0, -0.1, 1, 1.05, r);
    }
    blob(body, COL.bird, 0, 1.18, 0, 1.16, 1.08);
    blob(body, COL.belly, 0.42, 0.98, 0.06, 0.66, 0.78, 0.18, null);

    const head = this.head = new THREE.Group();
    head.position.set(0.36, 2.1, 0); body.add(head);
    this.crest = new THREE.Group(); this.crest.position.set(-0.12, 0.6, 0); head.add(this.crest);
    for (const [r, l] of [[2.35, 0.75], [1.95, 0.95], [1.5, 0.75]]) {
      add(this.crest, feather, COL.ink, 0, 0, -0.4, l * 1.15, 1.35, r);
      add(this.crest, feather, COL.beak, 0, 0, -0.06, l, 0.85, r);
    }
    blob(head, COL.bird, 0, 0, 0.08, 0.84, 0.8);
    blob(head, 0xff8f7a, 0.2, -0.3, 0.1, 0.2, 0.13, 0, null);
    const up = poly([[0, 0.24], [0.86, -0.04], [0, -0.06]]), lo = poly([[0, 0.04], [0.62, -0.06], [0, -0.2]]);
    this.beakLo = new THREE.Group(); this.beakLo.position.set(0.68, -0.06, 0); head.add(this.beakLo);
    add(this.beakLo, lo, COL.ink, -0.02, -0.03, -0.4, 1.2, 1.7); add(this.beakLo, lo, 0xe0a52c, 0, 0, 0.1);
    this.beakUp = new THREE.Group(); this.beakUp.position.set(0.68, 0, 0); head.add(this.beakUp);
    add(this.beakUp, up, COL.ink, -0.02, 0.02, -0.4, 1.18, 1.7); add(this.beakUp, up, COL.beak, 0, 0, 0.12);

    // the face: an open eye, a happy one and a shut one, one at a time
    this.eye = new THREE.Group(); this.eye.position.set(0.36, 0.16, 0.14); head.add(this.eye);
    add(this.eye, unit, COL.ink, 0, 0, 0, 0.4, 0.4); add(this.eye, unit, COL.eye, 0, 0, 0.01, 0.33, 0.33);
    this.pupil = new THREE.Group(); this.pupil.position.set(0.09, 0, 0.02); this.eye.add(this.pupil);
    add(this.pupil, unit, COL.ink, 0, 0, 0, 0.2, 0.22); add(this.pupil, unit, 0xffffff, 0.06, 0.08, 0.01, 0.075, 0.075);
    this.happy = add(head, arc(0.15, Math.PI - 0.3), COL.ink, 0.36, 0.04, 0.15, 0.38, 0.4);
    this.shut = add(head, arc(Math.PI + 0.15, Math.PI - 0.3), COL.ink, 0.36, 0.24, 0.15, 0.36, 0.3);

    const wing = poly([[0.2, 0.3], [-0.5, 0.36], [-1.25, 0.05], [-1.0, -0.12], [-1.05, -0.32], [-0.68, -0.34], [-0.55, -0.52], [-0.1, -0.42], [0.25, -0.1]]);
    this.wing = new THREE.Group(); this.wing.position.set(-0.05, 1.35, 0.2); body.add(this.wing);
    add(this.wing, wing, COL.ink, -0.02, 0, 0, 1.14, 1.24); add(this.wing, wing, COL.wing, 0, 0, 0.02);
    // the scarf's knot; its tail is loose in the world
    blob(body, COL.scarf, 0.2, 1.62, 0.17, 0.74, 0.17, -0.1, null);

    const g = new THREE.BufferGeometry();
    this.sp = new Float32Array(SCARF * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.sp, 3));
    const idx = [];
    for (let i = 0; i < SCARF - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    g.setIndex(idx);
    this.scarf = new THREE.Mesh(g, mat(COL.scarf));
    this.scarf.frustumCulled = false; this.scarf.layers.set(BIRD_LAYER); scene.add(this.scarf);
    this.nodes = null; this.neck = new THREE.Vector3();

    this.sq = 1; this.sqv = 0; this.t = 0; this.blink = 1.5; this.mood = ''; this.moodT = 0;
    this.lag = 0; this.lean = 0; this.flap = 0;
    this.pose(0, {});
  }

  // mood: 'happy' | 'shock' | 'sleep'
  feel(mood, secs) { if (mood === 'happy' && this.mood === 'shock' && this.moodT > 0.4) return; this.mood = mood; this.moodT = secs; }
  // a landing: down hard on the board, then the spring brings it back past tall
  land(power) { this.sqv = -9 * power; }

  update(dt, s, pressing) {
    this.t += dt;
    this.moodT -= dt; if (this.moodT <= 0) this.mood = '';
    // squash and stretch: one spring, asked for tall in the air and low in a tuck
    const want = pressing ? (s.air ? 0.92 : 0.8) : s.air ? 1.13 : 1;
    this.sqv += ((want - this.sq) * 210 - this.sqv * 13) * dt;
    this.sq = clamp(this.sq + this.sqv * dt, 0.5, 1.4);
    this.lean = lerp(this.lean, pressing ? -0.3 : s.air ? 0.12 : -0.05, 1 - Math.pow(0.002, dt));
    this.lag = lerp(this.lag, clamp(s.vy * 0.022, -0.6, 0.6), 1 - Math.pow(0.004, dt));
    this.flap += dt * (s.air && !pressing ? 21 : 8);
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.2 + Math.random() * 2.6;
    this.pose(dt, s, pressing);
  }

  pose(dt, s, pressing) {
    const w = 1 / Math.sqrt(this.sq);
    this.spin.rotation.z = s.trickSpin || 0;
    this.body.scale.set(w, this.sq, 1);
    this.body.rotation.z = this.lean + (s.bailT > 0 ? Math.sin(this.t * 30) * 0.16 : 0);
    this.head.rotation.z = -this.lean * 0.7 - this.lag * 0.25;
    this.head.position.x = 0.36 + (pressing ? 0.16 : 0);
    this.crest.rotation.z = 0.25 - this.lag + clamp((s.vx || 0) * 0.012, 0, 0.6) + Math.sin(this.t * 13) * 0.07;
    this.tail.rotation.z = this.lag * 0.8 + Math.sin(this.t * 9) * 0.05;
    // wings: out and beating in the air, swept back in a tuck
    this.wing.rotation.z = s.air && !pressing ? -0.75 + Math.sin(this.flap) * 0.75 : pressing ? 0.22 : 0.45 + Math.sin(this.t * 7) * 0.05;
    const shock = this.mood === 'shock', happy = this.mood === 'happy', asleep = this.mood === 'sleep';
    this.happy.visible = happy; this.shut.visible = asleep; this.eye.visible = !happy && !asleep;
    const lid = this.blink < 0 && !shock ? 0.12 : pressing && !shock ? 0.78 : 1, big = shock ? 1.34 : 1.08;
    this.eye.scale.set(big, big * lid, 1);
    this.pupil.scale.setScalar(shock ? 0.55 : 1.1);
    this.pupil.position.set(0.09, clamp(this.lag * 0.22, -0.1, 0.1), 0.02);
    const open = shock ? 0.75 : happy ? 0.5 : s.air ? 0.22 : 0;
    this.beakLo.rotation.z = -open; this.beakUp.rotation.z = open * 0.4;

    // the scarf hangs off the neck in WORLD space, so the wind and the turns do it
    this.group.updateMatrixWorld(true);
    this.neck.set(-0.42, 1.66, 0); this.body.localToWorld(this.neck);
    const n = this.nodes || (this.nodes = Array.from({ length: SCARF }, (_, i) => ({ x: this.neck.x - i * 0.7, y: this.neck.y, vy: 0 })));
    if (Math.abs(n[0].x - this.neck.x) > 30) n.forEach((q, i) => { q.x = this.neck.x - i * 0.7; q.y = this.neck.y; });
    n[0].x = this.neck.x; n[0].y = this.neck.y;
    const v = Math.hypot(s.vx || 0, s.vy || 0);
    for (let i = 1; i < SCARF; i++) {
      const p = n[i - 1], q = n[i];
      q.y += (Math.sin(this.t * 15 - i * 0.95) * (1.5 + v * 0.13) - 7 / (1 + v * 0.1)) * dt * (0.4 + i * 0.12);
      q.x -= 4 * dt;
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, L = 0.72;
      q.x = p.x + dx / d * L; q.y = p.y + dy / d * L;
    }
    for (let i = 0; i < SCARF; i++) {
      const a = n[Math.max(0, i - 1)], b = n[Math.min(SCARF - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const h = 0.3 + i * 0.045, o = i * 6;
      this.sp[o] = n[i].x - dy / d * h; this.sp[o + 1] = n[i].y + dx / d * h; this.sp[o + 2] = -0.9;
      this.sp[o + 3] = n[i].x + dy / d * h; this.sp[o + 4] = n[i].y - dx / d * h; this.sp[o + 5] = -0.9;
    }
    this.scarf.geometry.attributes.position.needsUpdate = true;
  }

  remove(scene) { scene.remove(this.group, this.scarf); this.scarf.geometry.dispose(); }
}
