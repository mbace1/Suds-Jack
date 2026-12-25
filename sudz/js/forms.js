// The figure at the end of the road, one a wave, and the dust you fly through.
// Both are points of light: the figure comes together out of the dust as its wave
// begins, stands there breathing with the music, and when the great wave throws
// you it comes apart and goes past you. It is a shape and never a thing.
import * as THREE from 'three';

const TAU = Math.PI * 2;
// each takes i of n and a die, and answers [x, y, z, second colour 0..1], about 1 in radius
const edge = (V, E) => (i, n, r) => { const [a, b] = E[i % E.length], k = r(), j = .012; return [0, 1, 2].map(c => V[a][c] * (1 - k) + V[b][c] * k + (r() - .5) * j).concat(i % E.length / E.length > .5 ? .8 : 0); };
const link = (V, d) => { const E = []; V.forEach((a, i) => V.forEach((b, j) => { if (j > i && Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - d) < .02) E.push([i, j]); })); return E; };
const onBall = (i, n) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y); return [Math.cos(a) * s, y, Math.sin(a) * s]; };
const P = (1 + Math.sqrt(5)) / 2, ico = [], q = 1 / Math.hypot(1, P); for (const a of [-1, 1]) for (const b of [-1, 1]) { ico.push([0, a * q, b * P * q], [a * q, b * P * q, 0], [b * P * q, 0, a * q]); }
const icoE = link(ico, 2 * q), oct = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], octE = link(oct, Math.SQRT2);
export const FORMS = [
  // a crystal in a crystal
  (i, n, r) => { const p = i % 3 ? edge(ico, icoE)(i, n, r) : edge(oct, octE)(i, n, r), k = i % 3 ? 1 : .52; return [p[0] * k, p[1] * k, p[2] * k, i % 3 ? 0 : 1]; },
  // two arms round an axis, winding
  (i, n, r) => { const k = i / n, arm = i % 3, a = k * TAU * 4 + arm * TAU / 3, s = .14 + .62 * Math.sin(k * Math.PI); return [Math.cos(a) * s + (r() - .5) * .03, (k * 2 - 1) * 1.15, Math.sin(a) * s + (r() - .5) * .03, arm === 2 ? 1 : k * .3]; },
  // a block of cells
  (i, n, r) => { const g = () => Math.floor(r() * 5) / 2 - 1, axis = i % 3, p = [g() * .68, g() * .68, g() * .68]; p[axis] = (r() * 2 - 1) * .68; return [...p, axis === 1 ? 1 : 0]; },
  // a sun with its fire standing off it
  (i, n, r) => { const p = onBall(i, n), flare = i % 4 === 0, k = flare ? .74 + .5 * r() ** 2 * (.5 + .5 * Math.sin(p[0] * 9) * Math.cos(p[1] * 8 + p[2] * 7)) * 1.6 : .7; return [p[0] * k, p[1] * k, p[2] * k, flare ? 1 : (Math.round(p[1] * 9) & 1) * .5]; },
  // a knot
  (i, n, r) => { const a = i / n * TAU, tube = r() * TAU, R = .6 + .24 * Math.cos(3 * a * 1), t = .075, x = R * Math.cos(2 * a), y = R * Math.sin(2 * a), z = .3 * Math.sin(3 * a); return [x + Math.cos(tube) * t * Math.cos(2 * a), y + Math.cos(tube) * t * Math.sin(2 * a), z + Math.sin(tube) * t, .5 + .5 * Math.sin(a * 6)]; },
  // a star with a spike on every face
  (i, n, r) => { const V = ico[i % 12], N = icoE.filter(e => e.includes(i % 12)), e = N[Math.floor(r() * N.length)], o = ico[e[0] === i % 12 ? e[1] : e[0]], k = r(), m = [0, 1, 2].map(c => (V[c] + o[c]) * .24); return [0, 1, 2].map(c => V[c] * 1.18 * (1 - k) + m[c] * k).concat(1 - k); },
  // a ball, and three things going round it
  (i, n, r) => { if (i % 2) { const p = onBall(i, n); return [p[0] * .4, p[1] * .4, p[2] * .4, 0]; } const ring = (i >> 1) % 3, a = r() * TAU, R = .72 + ring * .2, t = [.35, -.7, 1.2][ring], x = Math.cos(a) * R, z = Math.sin(a) * R; return [x, z * Math.sin(t), z * Math.cos(t), 1]; },
];

export function createForms(U, low) {
  const count = low ? 7000 : 26000, own = Math.floor(count * .72), g = new THREE.BufferGeometry();
  let s = 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const form = new Float32Array(count * 4), rnd = new Float32Array(count * 4); for (let i = 0; i < rnd.length; i++) rnd[i] = r();
  for (let i = own; i < count; i++) form[i * 4 + 3] = -1;                          // -1: dust, never part of a figure
  const A = new THREE.BufferAttribute(form, 4);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('aForm', A); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  const material = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */`
      attribute vec4 aForm, aRnd; varying vec3 vCol;
      uniform vec4 uPlace, uForm; uniform vec3 uFar, uFar2, uHot; uniform float uMove, uPx, uPulse, uClock, uFly;      // uForm: gathered, burst, turn, kick
      void main(){
        vec3 p; float k, size;
        if (aForm.w < 0.) {
          float a = aRnd.x*6.2832 + uClock*.02, R = 8. + 62.*aRnd.y*aRnd.y, z = mod(aRnd.z*150. + uMove*(.55 + .6*aRnd.w), 150.) - 138.;
          p = vec3(cos(a)*R + cameraPosition.x*.6, sin(a)*R + 2., z); k = (.16 + .5*aRnd.w*aRnd.w)*smoothstep(-138., -96., z)*(1. + uFly*1.6); size = .1; vCol = mix(uFar, uHot, aRnd.w);
        } else {
          float late = aRnd.x*.45, in_ = smoothstep(late, late + .55, uForm.x), out_ = clamp(uForm.y*1.5 - aRnd.y*.5, 0., 1.);
          vec3 f = aForm.xyz*(1. + .07*uForm.w + .02*sin(uClock*2.1 + aRnd.w*6.28)); float c = cos(uForm.z), s = sin(uForm.z); f = vec3(f.x*c + f.z*s, f.y, f.z*c - f.x*s); c = cos(.35); s = sin(.35); f = vec3(f.x, f.y*c - f.z*s, f.y*s + f.z*c);
          float a = aRnd.z*6.2832 + (1. - in_)*3.; vec3 far = vec3(cos(a)*(1.5 + 4.*aRnd.w), sin(a)*(1.5 + 4.*aRnd.w), (aRnd.y - .5)*5.);
          p = mix(far, f, in_)*uPlace.z + vec3(uPlace.xy, uPlace.w); p.z += out_*out_*(105. + 40.*aRnd.w); p.xy += (p.xy - cameraPosition.xy)*0. + normalize(far.xy)*out_*(4. + 14.*aRnd.z);
          k = (.12 + .6*in_)*(.55 + .9*uForm.w*aRnd.z)*(1. + out_*2.); size = .13 + .07*aRnd.w*aRnd.w; vCol = mix(uFar, uFar2, aForm.w);
        }
        vec4 v = viewMatrix*vec4(p, 1.); float d = -v.z; if (d < .8) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; return; }
        gl_Position = projectionMatrix*v; float px = size*uPx*620./d; vCol *= k*min(1., px*px*.6)*smoothstep(.8, 5., d); gl_PointSize = clamp(px*1.6, 1.6, 26.*uPx);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol; void main(){ float d = length(gl_PointCoord - .5)*2., k = max(0., 1. - d); gl_FragColor = vec4(vCol*k*k*2.2, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Points(g, material); mesh.frustumCulled = false; let now = -1;
  function set(wave) { const i = (Math.max(1, wave) - 1) % FORMS.length; if (i === now) return; now = i; const f = FORMS[i]; for (let j = 0; j < own; j++) form.set(f(j, own, r), j * 4); A.needsUpdate = true; }
  return { mesh, set, dispose() { g.dispose(); material.dispose(); } };
}
