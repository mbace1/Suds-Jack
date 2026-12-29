// THE CAVE'S SECOND-HAND LIGHT: what every lamp and the hole in the roof leave
// behind after the stone has passed it on, four times over. light.js knows what
// comes straight from each; this knows the rest. The air of the cave is cut into
// cells, and each holds four numbers: how much of the day, of the blue glass, of
// the pink glass and of the floods gets there by way of the rock. The four are
// kept apart because a switch and an hour work them, and light adds up.
// Worked out by tools/bakecave.cjs into cave/light/cave.bin; here it is only read.
import * as THREE from 'three';
const { texture3D, vec3, uniform } = THREE.TSL;

export const GRID = { n: [44, 22, 48], min: [-14, -4, -21.5], size: [28, 15.4, 32.6], top: 0.16 };      // a byte is the square root of its share of `top`
const [NX, NY, NZ] = GRID.n, CELLS = NX * NY * NZ, data = new Uint16Array(CELLS * 4);
const T = new THREE.Data3DTexture(data, NX, NY, NZ); T.format = THREE.RGBAFormat; T.type = THREE.HalfFloatType; T.minFilter = T.magFilter = THREE.LinearFilter; T.generateMipmaps = false; T.needsUpdate = true;
export const BOUNCE = { ready: false, data, on: uniform(0) };
export async function loadBounce() {
  try { const r = await fetch(new URL('../light/cave.bin?v=1', import.meta.url)); if (!r.ok) throw new Error(r.status); const b = new Uint8Array(await r.arrayBuffer()); if (b.length !== CELLS * 4) throw new Error('size ' + b.length);
    for (let i = 0; i < b.length; i++) data[i] = THREE.DataUtils.toHalfFloat((b[i] / 255) ** 2 * GRID.top); T.needsUpdate = true; BOUNCE.ready = true; BOUNCE.on.value = 1; }
  catch (e) { console.warn('no baked light:', e.message); }          // the cave as it was
}
const GAIN = 2.1;                             // more than life gives: an eye that has sat in the dark a while
const STONE = vec3(1.22, 1.0, 0.70);          // honey and lime: what it keeps is mostly blue
/** what the stone passes on to a point P facing N, in the colours the lamps have now */
export const secondHand = (P, N, C, E3) => {
  const b = texture3D(T, P.add(N.mul(0.55)).sub(vec3(...GRID.min)).div(vec3(...GRID.size))).level(0).toVar();
  return C.beam.add(C.sky.mul(0.26)).mul(0.5).mul(b.r).add(E3.tube.mul(b.g)).add(E3.neon.mul(b.b)).add(E3.halo.mul(b.a)).mul(STONE).mul(BOUNCE.on.mul(GAIN));
};
