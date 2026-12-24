// WHAT YOU HOLD — a stub of driftwood with a warm end, and a short light out of
// it that reaches what you are pointing at. Bare hands get the light alone.
import * as THREE from 'three';
const { uv, vec3 } = THREE.TSL;
const wood = new THREE.MeshBasicNodeMaterial({ fog: false }), warm = new THREE.MeshBasicMaterial({ color: 0xffc988, fog: false });
wood.colorNode = vec3(0.115, 0.072, 0.043).mul(THREE.TSL.normalWorld.y.mul(0.45).add(0.75)).mul(THREE.TSL.sin(THREE.TSL.positionLocal.y.mul(460).add(THREE.TSL.sin(THREE.TSL.positionLocal.y.mul(90)).mul(2))).mul(0.12).add(1));
const line = new THREE.CylinderGeometry(0.0006, 0.0022, 1, 6, 1, true); line.translate(0, 0.5, 0); line.rotateX(-Math.PI / 2);
const glow = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
glow.colorNode = vec3(1, 0.72, 0.42); glow.opacityNode = uv().y.oneMinus().pow(1.6).mul(0.5);
const REST = 0.45;
export function wand(name = 'wand') {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.085, 4, 10), wood), tip = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 12, 8), warm), beam = new THREE.Mesh(line, glow);
  body.rotation.x = Math.PI / 2; body.position.z = 0.035; tip.position.z = -0.018; beam.position.z = -0.024; beam.scale.z = REST; beam.renderOrder = 6; g.add(body, tip, beam); g.name = name;
  // far: how far off the thing pointed at is, or 0
  g.userData.point = (dt, far, bare) => { body.visible = !bare; beam.scale.z += ((far ? Math.max(0.05, far - 0.02) : REST) - beam.scale.z) * Math.min(1, dt * 14); };
  return g;
}
