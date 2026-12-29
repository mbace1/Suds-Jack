// The light in the air: does the picture know which points the sun reaches?
// It is asked at 4,096 points and held against a ray through the field itself.
//   node powder/test/air.mjs [hub] [stretch]
import { open } from './_browser.mjs';
globalThis.POWDER_COURSE = 'canyon';
const { canyon, solid } = await import('../lab/field.js?v=4'), hub = Number(process.argv[2]) || 2, n = Number(process.argv[3]) || 1;
let bad = 0; const say = (t, ok, v = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, v); };
const { page: p, base, errors, close } = await open({ width: 320, height: 200, settle: 2 });
await p.goto(`${base}/powder/canyon.html?px=0.2&q=low&solo=1&hub=${hub}`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const got = await p.evaluate(async n => {
  const S = __sprint, { THREE, renderer: R } = S, { BEAM_GLSL } = await import('./lab/air.js?v=2'), N = 64; S.pause(true); S.start(); await S.sunOf(n);
  const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType }), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { tBeam: S.ground.u.tBeam, uDeg: { value: S.canyon.HEIGHT } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `${BEAM_GLSL} void main() { vec2 g = floor(gl_FragCoord.xy); gl_FragColor = vec4(beam(vec3((g.x - 31.5) * 0.9, 2.0 + mod(g.x * 7.0 + g.y * 13.0, 40.0), ${(-640 * n).toFixed(1)} + 250.0 - g.y * 8.0))); }` })); q.frustumCulled = false; sc.add(q);
  R.setRenderTarget(rt); R.render(sc, new THREE.Camera()); const b = new Float32Array(N * N * 4); R.readRenderTargetPixels(rt, 0, 0, N, N, b); R.setRenderTarget(null); return Array.from(b.filter((_, i) => i % 4 === 0));
}, n);
canyon.set(hub - 1); const s = {}, clear = (x, y, z) => { canyon.sunDir(z, s); let m = 99; for (let t = 0; t < 520;) { const Y = y + s.y * t; if (Y > 125) break; const d = solid(x + s.x * t, Y, z + s.z * t); m = Math.min(m, d); if (d <= 0) return -1; t += Math.max(0.4, d * 0.8); } return m; };
let all = 0, wrong = 0, sun = 0; got.forEach((v, i) => { const gx = i % 64, gy = Math.floor(i / 64), x = (gx - 31.5) * 0.9, y = 2 + (gx * 7 + gy * 13) % 40, z = -640 * n + 250 - gy * 8; if (solid(x, y, z) < 1) return; const c = clear(x, y, z); if (c > 0 && c < 1.5) return; all++; if (c > 0) sun++; if ((v > 0.5) !== (c > 0)) wrong++; });
say('the air knows where the sun is', wrong / all < 0.06 && sun > all * 0.05 && sun < all * 0.98, `${all} points, ${sun} in the sun, ${(100 * wrong / all).toFixed(1)}% wrong`);
if (errors.length) { bad++; console.log('PAGE ERRORS', errors.map(String).slice(0, 3)); } await close(); process.exit(bad ? 1 : 0);
