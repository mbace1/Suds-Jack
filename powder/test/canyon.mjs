// The generated canyon: is there always a way through, does it join up, is it
// the same every time, and does the graphics chip draw the ground the pads feel?
//   node powder/test/canyon.mjs [legs]
import { open } from './_browser.mjs';
globalThis.POWDER_COURSE = 'canyon';
const C = await import('../lab/canyon.js?v=4'), legs = Number(process.argv[2]) || 60;
let bad = 0; const say = (n, ok, t = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, typeof t === 'string' ? t : JSON.stringify(t)); };
const w = { clear: [99], slow: [999], reach: [0], step: [0], twice: 0 }, seen = {};
for (let l = 0; l < legs; l++) {
  C.set(l); const kinds = [1, 2, 3, 4].map(i => C.placeAt(l * 5 + i)); if (new Set(kinds).size < 4) w.twice++; for (const k of kinds) seen[k] = (seen[k] || 0) + 1;
  let px = C.lineX(302), ph = C.floor(px, 302);
  for (let z = 300; z > -3500; z -= 2) {
    const x = C.lineX(z), c = Math.min(C.rock(x, 1.2, z), C.rock(x, 2.5, z)), s = C.cornerSpeed(z) * 3.6, r = Math.abs(C.midX(z)) + C.halfW(z), h = C.floor(x, z);
    if (c < w.clear[0]) w.clear = [+c.toFixed(1), l, z]; if (s < w.slow[0]) w.slow = [Math.round(s), l, z]; if (r > w.reach[0]) w.reach = [Math.round(r), l, z]; if (Math.abs(h - ph) > w.step[0]) w.step = [+Math.abs(h - ph).toFixed(2), l, z]; ph = h;
  }
}
say(`${legs} legs: always 2.5 m clear on the line`, w.clear[0] >= 2.5, w.clear); say('no corner slower than 60 km/h', w.slow[0] >= 60, w.slow);
say('all of it fits the sand that remembers', w.reach[0] <= 66, w.reach); say('no step in the ground', w.step[0] < 1.6, w.step);
say('no leg has a place twice, and every place is dealt', !w.twice && Object.keys(seen).length === 10, seen);
const probe = () => [[3, -700], [-20, -1310], [8, -2900]].map(([x, z]) => C.floor(x, z) + C.rock(x, 6, z)); C.set(7); const a = probe(); C.set(2); C.set(7); say('hub 8 is hub 8 every time', probe().join() === a.join());
const hub = z => { const x = C.midX(z); return [x, C.halfW(z), C.floor(x + 9, z), C.rock(x + 5, 9, z)]; }; C.set(4); const end = [-3300, -3200, -3100].map(hub); C.set(5); const start = [-100, 0, 100].map(hub);
say('the hub you reach is the hub you leave', end.flat().every((v, i) => Math.abs(v - start.flat()[i]) < 0.02 || i % 4 === 2 && Math.abs(v - start.flat()[i]) < 0.3), [end[1], start[1]]);
const { page: p, base, errors, close } = await open({ width: 320, height: 200, settle: 2 });
await p.goto(`${base}/powder/canyon.html?px=0.2&q=low&solo=1&hub=2`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const d = await p.evaluate(async () => {
  const S = __sprint, { THREE, renderer: R, canyon } = S, { glsl } = await import('./lab/field.js?v=5'), N = 64; S.pause(true);
  const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType }), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { tTrack: S.live.u.tTrack }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `${glsl('baseH')} void main() { vec2 g = floor(gl_FragCoord.xy); float z = 300.0 - g.y * 60.0 - g.x; gl_FragColor = vec4(baseH((g.x - 32.0) * 1.3, z), 0.0, 0.0, 1.0); }` })); q.frustumCulled = false; sc.add(q);
  R.setRenderTarget(rt); R.render(sc, new THREE.Camera()); const b = new Float32Array(N * N * 4); R.readRenderTargetPixels(rt, 0, 0, N, N, b); R.setRenderTarget(null);
  let m = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(b[(j * N + i) * 4] - canyon.floor((i - 32) * 1.3, 300 - j * 60 - i))); return m;
});
say('the ground you see is the ground you feel, to 2 cm', d < 0.02, `${(d * 100).toFixed(2)} cm`);
if (errors.length) { bad++; console.log('PAGE ERRORS', errors.map(String).slice(0, 4)); }
await close(); process.exit(bad ? 1 : 0);
