// The glow, the lens and the last word on colour, in as few steps as it can be done.
//
// The picture is drawn once into `scene`, shrunk five times (each step a small soft
// average), grown back up, and joined in ONE last step that also bends the picture where
// a big hit went through it, keeps bright colours their own colour instead of letting
// them go white, and hides the banding in the dark. Nothing here needs depth, so nothing
// here pays for it. The shrink and grow filters are the ones Jorge Jimenez showed for
// Call of Duty (2014) and pmndrs/postprocessing made common on the web; written again
// here, with fewer looks at the picture each, because the game needs forty lines of that and not
// the library.
import * as THREE from 'three';

const LEVELS = 5, RIPS = 4;
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, fragmentShader: 'varying vec2 v;\n' + fragmentShader, vertexShader: 'varying vec2 v; void main(){ v = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }' });
export function createGlow(renderer) {
  const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false });
  const scene = target(), down = [target(), target(), target(), target(), target()], up = [target(), target(), target()];   // up[i] is as big as down[i + 1]
  const V = (n, t) => ({ value: n ?? t }), px = () => ({ value: new THREE.Vector2() });
  const first = pass({ tIn: V(null), uTexel: px() }, `uniform sampler2D tIn; uniform vec2 uTexel; vec3 T(float x, float y){ return min(texture2D(tIn, v + vec2(x, y)*uTexel).rgb, vec3(6.)); }
    void main(){ vec3 c = (T(-1.,-1.) + T(1.,-1.) + T(-1.,1.) + T(1.,1.))*.25; float l = dot(c, vec3(.2126,.7152,.0722)), m = max(c.r, max(c.g, c.b)); c *= smoothstep(.3, .62, max(l, m*.6));
      gl_FragColor = vec4(c, 1.); }`);
  const less = pass({ tIn: V(null), uTexel: px() }, `uniform sampler2D tIn; uniform vec2 uTexel; vec3 T(float x, float y){ return texture2D(tIn, v + vec2(x, y)*uTexel).rgb; }
    void main(){ gl_FragColor = vec4(T(0.,0.)*.5 + (T(-1.,-1.) + T(1.,-1.) + T(-1.,1.) + T(1.,1.))*.125, 1.); }`);
  const more = pass({ tIn: V(null), tOwn: V(null), uTexel: px(), uWide: V(.72) }, `uniform sampler2D tIn, tOwn; uniform vec2 uTexel; uniform float uWide; vec3 T(float x, float y){ return texture2D(tIn, v + vec2(x, y)*uTexel).rgb; }
    void main(){ vec3 c = (T(-.5,-1.) + T(1.,-.5) + T(.5,1.) + T(-1.,.5))*.25; gl_FragColor = vec4(mix(texture2D(tOwn, v).rgb, c, uWide), 1.); }`);
  const last = pass({ tScene: V(scene.texture), tWide: V(up[0].texture), uGlow: V(.72), uSide: V(1), uSplit: V(0), uHits: V(0), uRip: { value: Array.from({ length: RIPS }, () => new THREE.Vector4()) } }, /* glsl */`
    uniform sampler2D tScene, tWide; uniform float uGlow, uSide, uSplit, uHits; uniform vec4 uRip[${RIPS}];
    void main(){
      vec2 p = v; float hit = uSplit;
      if (uHits > 0.) for (int i = 0; i < ${RIPS}; i++) { vec4 r = uRip[i]; if (r.w <= 0.) continue; vec2 d = (v - r.xy)*vec2(uSide, 1.); float l = length(d) + 1e-4, k = (l - r.z)/(.03 + r.z*.1), e = exp(-k*k)*r.w*smoothstep(.05, .16, l); p -= d/l*vec2(1./uSide, 1.)*e*.024; hit += e*.4; }      // never inside the first bit: that is where you are
      vec3 c;
      if (hit > .02) { vec2 s = (p - .5)*.009*min(hit, 1.4); c = vec3(texture2D(tScene, p + s).r, texture2D(tScene, p).g, texture2D(tScene, p - s).b); } else c = texture2D(tScene, p).rgb;
      vec3 wide = texture2D(tWide, p).rgb;
      c += wide*uGlow;
      // bright stays its own colour: half pressed down as it is, half left to burn out
      float m = max(c.r, max(c.g, c.b)); if (m > .7) { float n = .7 + .3*(1. - exp((.7 - m)/.3)); c = mix(c*n/m, min(c, 1.), .55); }
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5)/255.;
    }`);
  const cam = new THREE.Camera(), quad = new THREE.Mesh(tri, last), one = new THREE.Scene(); quad.frustumCulled = false; one.add(quad);
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(one, cam); };
  const rips = last.uniforms.uRip.value; let ri = 0;

  function resize(w, h, side) {
    scene.setSize(w, h); let a = w, b = h; for (let i = 0; i < LEVELS; i++) { a = Math.max(2, Math.ceil(a / 2)); b = Math.max(2, Math.ceil(b / 2)); down[i].setSize(a, b); if (i > 0 && i < LEVELS - 1) up[i - 1].setSize(a, b); }
    last.uniforms.uSide.value = side;
  }
  // a ring of bent glass from a place on the screen (0..1): how far a big hit was felt
  function ripple(x, y, k, speed = 1) { const r = rips[ri = (ri + 1) % RIPS]; r.set(x, y, .06, k); r.v = speed; }
  function render(world, camera, dt) {
    let hits = 0; for (const r of rips) if (r.w > 0) { hits++; r.z += (r.v || 1) * dt; r.w *= Math.exp(-3.4 * dt); if (r.w < .02) r.w = 0; } last.uniforms.uHits.value = hits;
    renderer.setRenderTarget(scene); renderer.render(world, camera);
    let u = first.uniforms; u.tIn.value = scene.texture; u.uTexel.value.set(1 / scene.width, 1 / scene.height); run(first, down[0]);
    u = less.uniforms; for (let i = 1; i < LEVELS; i++) { u.tIn.value = down[i - 1].texture; u.uTexel.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); run(less, down[i]); }
    u = more.uniforms; for (let i = LEVELS - 2; i > 0; i--) { const from = i === LEVELS - 2 ? down[i + 1] : up[i]; u.tIn.value = from.texture; u.tOwn.value = down[i].texture; u.uTexel.value.set(1 / from.width, 1 / from.height); run(more, up[i - 1]); }
     run(last, null);
  }
  return { resize, render, ripple, set split(k) { last.uniforms.uSplit.value = k; }, last, dispose() { for (const t of [scene, ...down, ...up]) t.dispose(); for (const m of [first, less, more, last]) m.dispose(); } };
}
