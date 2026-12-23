// steama.js — how STEAMA looks (v194): the copper gel dome with a safety valve on its crown: a brass collar round a dark
// mouth, and a cap that sits in it. It was a GLOBBO in another colour, and its tell was a swelling alone; now the cap
// lifts and chatters as the steam builds, and stands open while it vents. Seen from above, the ring is its outline.
export default {
  build(ctx) {
    const { THREE, S } = ctx;
    const mat = ctx.gelMaterial(S.color, 'blob', 1);
    const body = new THREE.Mesh(ctx.geo.blob, mat);
    const brass = new THREE.MeshStandardNodeMaterial({ color: S.look.brass, metalness: 0.55, roughness: 0.42 });
    const dark = new THREE.MeshStandardNodeMaterial({ color: S.look.mouth, metalness: 0.1, roughness: 0.9 });
    const valve = new THREE.Group();
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 28).rotateX(Math.PI / 2), brass);
    const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 24), dark);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass);
    valve.add(collar, mouth, cap);
    return { body, mat, valve, cap, valveIn: false, top0: 1 + ctx.T.blob.domeCut };
  },

  update(v, g, w, time, grow) {
    if (!v.valveIn) { v.root.add(v.valve); v.valveIn = true; }
    const top = v.body.scale.y * v.top0 * v.squash.scale.y, k = g.tell > 0 ? 1 : 0;
    v.valve.position.y = top * 0.95; v.valve.scale.setScalar(g.r * grow);
    v.cap.position.y = 0.04 + k * (0.14 + 0.08 * Math.abs(Math.sin(time * 34 + g.id)));
    v.cap.rotation.z = k * 0.25 * Math.sin(time * 27 + g.id);
  },
};
