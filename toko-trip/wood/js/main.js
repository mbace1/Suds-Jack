// THE WOOD: its ground, and the parts it is made of. The frame they hang in is
// place/place.js, which every postcard's place shares.
import * as THREE from 'three';
import * as F from './field.js?v=4';
import { openPlace } from '../../place/place.js?v=6';

await openPlace({
  name: 'the wood', handle: '__wood', field: F,
  parts: ['light', 'ground', 'trees', 'near', 'winter', 'sound'],
  load: p => import(`./${p}.js?v=4`),
  // winter.js stamps the prints itself; here a step only has to be heard
  onStep(parts, x, z) { parts.sound?.footstep?.(F.WINTER.v > 0.5 ? 'snow' : F.rockness(x, z) > 0.5 ? 'moss' : 'leaves'); },
  lights(scene) {
    scene.background = new THREE.Color(0x9bb4d0); scene.add(new THREE.HemisphereLight(0xbcd0f0, 0x6a5a3a, 1.2));
    const s = new THREE.DirectionalLight(0xffd9a0, 3); s.position.copy(F.SUN.dir).multiplyScalar(40); scene.add(s);
  },
});
