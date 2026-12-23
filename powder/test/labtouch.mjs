// The sand lab under a thumb: real touches, the whole RUN TEST, every pixel finite.
import { open, OUT } from './_browser.mjs';
const { page: p, base, errors, close } = await open({ width: 412, height: 860, settle: 10, mobile: true });
await p.goto(`${base}/powder/sandlab.html?px=0.15&lap=60`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 25000 });
const cdp = await p.context().newCDPSession(p);
const at = sel => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; }, sel);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const tap = async sel => { const [x, y] = await at(sel); await touch('touchStart', [{ x, y }]); await touch('touchEnd', []); await p.waitForTimeout(500); };
let bad = 0; const say = (n, ok, t = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, t); };
await p.screenshot({ path: `${OUT}/lab-touch-intro.png` });
await tap('#go');
say('Drive closes the card', await p.evaluate(() => document.getElementById('msg').hidden));
const small = await p.evaluate(() => [...document.querySelectorAll('button')].map(b => b.getBoundingClientRect()).filter(r => r.width && (r.height < 44 || r.right > innerWidth || r.left < 0)).length);
say('buttons are 44 px and on screen', small === 0, String(small));
await tap('[data-q=high]');
say('High switches', await p.evaluate(() => document.querySelector('[data-q=high]').getAttribute('aria-pressed') === 'true'));
await tap('[data-q=low]');
const z0 = await p.evaluate(() => { __lab.restart(); return __lab.player.pos.z; });
await touch('touchStart', [{ x: 100, y: 700 }]); await touch('touchMove', [{ x: 125, y: 640 }]);
await p.waitForTimeout(2500);
const d = await p.evaluate(() => ({ z: __lab.player.pos.z, x: __lab.player.pos.x, thr: __lab.player.n1 }));
say('left thumb drives and steers right', d.z < z0 - 15 && d.x > 1, JSON.stringify(d));
await p.screenshot({ path: `${OUT}/lab-touch-drive.png` });
await touch('touchEnd', []);
await tap('#test');
await p.waitForFunction(() => window.__result, null, { timeout: 45000 }).catch(() => {});
const r = await p.evaluate(() => window.__result);
say('Run test finishes three qualities', r?.length === 3, JSON.stringify(r?.map(q => [q.q, +q.fps.toFixed(1), q.n, q.px])));
await p.screenshot({ path: `${OUT}/lab-touch-result.png` });
// every tier, every place: read the picture back before it is squeezed to bytes
const nan = await p.evaluate(() => {
  const L = __lab, { THREE, renderer: R } = L, out = {}; L.pause(true);
  const N = 160, t = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType });
  for (const q of ['low', 'mid', 'high']) { L.setTier(q); let b = 0, dark = 0;
    for (const z of [10, -60, -95, -140, -200, -260]) for (const back of [0, 1]) {
      L.live.clear(); L.place(L.player, z, 25); L.place(L.leader, z - 20, 25); L.cam.snap = true; L.advance(24);
      if (back) { L.camera.rotateY(2.4); L.camera.updateMatrixWorld(); }
      R.setRenderTarget(t); R.render(L.scene, L.camera);
      const d = new Float32Array(N * N * 4); R.readRenderTargetPixels(t, 0, 0, N, N, d); R.setRenderTarget(null);
      for (let i = 0; i < d.length; i += 4) { if (!(d[i] >= 0 && d[i] < 1e4 && d[i + 1] >= 0 && d[i + 2] >= 0)) b++; else if (d[i] + d[i + 1] + d[i + 2] < 1e-4) dark++; }
    } out[q] = [b, dark]; } return out;
});
say('no pixel is NaN or negative', Object.values(nan).every(v => v[0] === 0), JSON.stringify(nan));
if (errors.length) { bad++; console.log('PAGE ERRORS', errors); }
await close(); process.exit(bad ? 1 : 0);
