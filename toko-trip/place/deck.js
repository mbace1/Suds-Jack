// THE CARDS IN A PLACE — how you leave it. One stands on a stake at your hand,
// the cove, always there; the rest come when you call (B or Y, or P on a
// keyboard) and hang in front of you until you pick one or call again.
import * as THREE from 'three';
import { PLACES, PLAYS, picture } from './cards.js?v=3';

const plane = new THREE.PlaneGeometry(1, 0.668);
export function card(name, call, w, go) {
  const tone = THREE.TSL.uniform(0.86), m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide });
  m.colorNode = THREE.TSL.texture(picture(THREE, name, call)).rgb.mul(tone);
  const c = new THREE.Mesh(plane, m); c.scale.set(w, w, 1); c.name = 'card ' + name; let on = false;
  c.userData = { go, on: () => on, place: name, noMirror: true, tone, lit(v) { if (v === on) return; on = v; c.scale.set(w * (v ? 1.07 : 1), w * (v ? 1.07 : 1), 1); tone.value = c.userData.dim * (v ? 1.22 : 1); }, dim: 0.86, w };
  return c;
}

// the cove, on a stake pushed into the ground: at a sitter's hand, not their foot
export function stake(F, [x, z], go) {
  const g = new THREE.Group(), y = F.groundHeight(x, z), C = card('cove', 'GO BACK', 0.27, go), k = THREE.TSL.uniform(1);
  const wood = new THREE.MeshBasicNodeMaterial({ fog: false }); { const { positionLocal, normalWorld, vec3, sin } = THREE.TSL; wood.colorNode = vec3(0.23, 0.155, 0.09).mul(normalWorld.y.mul(0.35).add(normalWorld.x.mul(0.2)).add(0.75)).mul(sin(positionLocal.y.mul(210).add(sin(positionLocal.y.mul(37)).mul(3))).mul(0.10).add(0.95)).mul(k); }
  const bit = (w, h, d, px, py, pz, rx = 0, rz = 0) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.86, w, h, 7), wood); b.scale.z = d; b.position.set(px, py, pz); b.rotation.set(rx, 0, rz); g.add(b); };
  C.position.set(0, 0.66, 0.004); C.rotation.x = -0.42; g.add(C);
  bit(0.0105, 0.80, 0.8, 0, 0.36, -0.032, -0.03); bit(0.007, 0.25, 0.9, 0, 0.565, 0.046, 0, Math.PI / 2);
  g.position.set(x, y, z); g.rotation.y = Math.atan2(-x, -z); g.name = 'the way back'; g.traverse(o => { o.userData.noMirror = true; });
  g.userData.look = v => { k.value = 1 - 0.72 * v; C.userData.dim = 0.86 - 0.40 * v; C.userData.tone.value = C.userData.dim * (C.userData.on() ? 1.22 : 1); };
  g.userData.card = C; return g;
}

export function rack(here, go) {
  const g = new THREE.Group(), names = [...PLACES.filter(p => p !== here), ...(here === 'cove' ? PLAYS : [])], cards = names.map(n => card(n, n === 'cove' ? 'GO BACK' : PLAYS.includes(n) ? 'PLAY IT' : 'GO THERE', 0.25, () => go(n)));
  g.name = 'the cards'; g.visible = false; g.add(...cards); let k = 0, open = false; const n = cards.length;
  return { group: g, cards, get open() { return open; },
    // head: where it is; yaw: the way it faces. They stay where they came.
    call(head, yaw) {
      open = !open; if (!open) return;
      k = 0; g.visible = true; g.position.set(head.x, head.y - 0.13, head.z); g.rotation.y = yaw;
      cards.forEach((c, i) => { const a = (i - (n - 1) / 2) * Math.min(0.375, 1.72 / (n - 1)); c.position.set(Math.sin(a) * 0.78, 0, -Math.cos(a) * 0.78); c.rotation.set(-0.10, -a, 0, 'YXZ'); });
    },
    close() { open = false; },
    update(dt) { if (!g.visible) return; k = Math.min(1, Math.max(0, k + (open ? dt : -dt) * 4)); const e = k * k * (3 - 2 * k); g.scale.setScalar(0.82 + 0.18 * e); for (const c of cards) c.userData.tone.value = c.userData.dim * e * (c.userData.on() ? 1.22 : 1); if (!open && k === 0) g.visible = false; } };
}
