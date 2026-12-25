// THE EYE — how sharp a headset picture is, for the cove and every place.
//
// three.js draws a scene into a buffer of its own and then copies it to the
// lenses. Foveation asked of the session lands on that COPY: away from the
// middle it reads one finished pixel in four or sixteen and drops the rest, so
// every twig turns into a dotted line. So the copy is never foveated. If a
// headset cannot keep up, the DRAWING is, a step at a time (where the browser
// can), and the next session starts with fewer pixels.
import * as THREE from 'three';
export const uPx = THREE.TSL.uniform(0.0012);      // radians to one pixel, wherever we are

const KEY = 'tokoTrip.eye', SCALES = [1.15, 1.0, 0.9], STEPS = [0, 0.34, 0.67, 1];
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return Number.isInteger(v?.s) ? Math.min(SCALES.length - 1, Math.max(0, v.s)) : 0; } catch (e) { return 0; } };

export function createEye(renderer) {
  const xr = renderer.xr, can = typeof XRWebGLBinding !== 'undefined' && 'foveateBoundTexture' in XRWebGLBinding.prototype, size = new THREE.Vector2();
  let step = 0, frames = 0, late = 0, wait = 0, told = false;
  function foveate(i) {
    step = i; xr.setFoveation(STEPS[i]);
    if (xr._glProjLayer) xr._glProjLayer.fixedFoveation = 0;
    renderer._frameBufferTargets?.forEach?.(t => { t._xrFoveationTextureGPU = undefined; });      // ask again
  }
  xr.setFoveation(0); xr.setFramebufferScaleFactor(SCALES[read()]);
  xr.addEventListener('sessionstart', () => { told = false; frames = late = 0; wait = 8; foveate(0); });
  return {
    get state() { return { step, scale: SCALES[read()], can, px: uPx.value }; },
    settle(s = 8) { wait = s; frames = late = 0; },          // something heavy is being built: do not judge
    update(dt, camera) {
      if (!xr.isPresenting) { renderer.getDrawingBufferSize(size); uPx.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, size.y); return; }
      const c = xr.getCamera().cameras[0], h = c?.viewport?.w || c?.viewport?.height;
      if (h > 0 && c.projectionMatrix.elements[5] > 0) uPx.value = 2 / (c.projectionMatrix.elements[5] * h);
      if ((wait -= dt) > 0) return;
      frames++; if (dt > 1.5 / 72) late++;
      if (frames < 288) return;
      if (late > 40) {                                        // one frame in seven, for four seconds
        if (can && step < STEPS.length - 1) foveate(step + 1);
        else if (!told) { told = true; try { localStorage.setItem(KEY, JSON.stringify({ s: Math.min(SCALES.length - 1, read() + 1) })); } catch (e) { /* its own rules */ } xr.isPresenting || xr.setFramebufferScaleFactor(SCALES[read()]); }
        wait = 2;
      }
      frames = late = 0;
    },
  };
}
