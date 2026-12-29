// LYING BACK. Whatever your head is doing now (upright in a chair, or already on a
// pillow), what is straight ahead of it becomes the sky: the place is tipped about
// your head, once, in the dark of a blink, and then holds still like anything else.
import * as THREE from 'three';
export const SKYWARD = 1.02;             // how high "ahead" is then: 58 degrees up, treetops still in the corner of the eye
const UP = new THREE.Vector3(0, 1, 0), _r = new THREE.Vector3(), _f = new THREE.Vector3(), _y = new THREE.Quaternion(), _p = new THREE.Vector3(), _q = new THREE.Quaternion();
export function createLie() {
  const tilt = new THREE.Quaternion(); let on = false;
  return {
    get on() { return on; }, y: 0,
    down(hq) { _r.set(1, 0, 0).applyQuaternion(hq); _r.y = 0; if (_r.lengthSq() < 0.05) _r.set(1, 0, 0); _r.normalize(); _f.set(0, 0, -1).applyQuaternion(hq); tilt.setFromAxisAngle(_r, SKYWARD - Math.asin(Math.min(1, Math.max(-1, _f.y)))); on = true; },
    up() { tilt.identity(); on = false; },
    /** room to world, for a room turned by `yaw` */
    turn(yaw, out) { return out.setFromAxisAngle(UP, yaw).multiply(tilt); },
    /** the way somebody faces who is looking straight up: square to their ears */
    heading(hq, yaw) { _r.set(1, 0, 0).applyQuaternion(hq).applyQuaternion(this.turn(yaw, _y)); return Math.atan2(_r.z, _r.x) * -1; },
    /** what the reference space is offset by, for world = turn(yaw) * room + pos */
    offset(yaw, pos) { this.turn(yaw, _q).invert(); _p.copy(pos).negate().applyQuaternion(_q); return new XRRigidTransform({ x: _p.x, y: _p.y, z: _p.z }, { x: _q.x, y: _q.y, z: _q.z, w: _q.w }); },
  };
}
