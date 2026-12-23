// The sand lab's photographs and its sums.
//   NODE_PATH=... node powder/test/sandlab.mjs [--shots low,high] [--size WxH]
import { open, OUT } from './_browser.mjs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const [W, H] = arg('--size', '960x540').split('x').map(Number);
const { page: p, base, errors, close } = await open({ width: W, height: H, settle: 10, log: true, mobile: H > W });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.text().slice(0, 900)); });
await p.goto(`${base}/powder/sandlab.html?px=1&q=low`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 25000 });
console.log('built', await p.evaluate(() => ({ ms: __lab.built.ms, worker: __lab.built.worker, tris: __lab.built.idx.length / 3 })));
await p.evaluate(() => { __lab.pause(true); document.getElementById('msg').hidden = true; __lab.toggleAuto(true); });
for (const q of arg('--shots', 'high').split(',')) {
  const s = await p.evaluate(q => { __lab.setTier(q); __lab.restart(); return 1; }, q);
  for (const [name, z] of arg('--at', 'start:-14,tunnel:-88,after:-150,wave:-196,open:-290').split(',').map(s => s.split(':'))) {
    const r = await p.evaluate(z => {
      const L = __lab; let n = 0, worst = 0;
      // run in from 60 m out, so a shot needs a couple of seconds of driving
      L.live.clear(); L.place(L.player, z + 60, 26); L.place(L.leader, z + 34, 26); L.cam.snap = true;
      while (L.player.pos.z > z && n < 400) { L.advance(20); n += 20; }
      const v = L.player, i = L.renderer.info.render;
      return { n, z: +v.pos.z.toFixed(0), off: +(v.pos.x - L.lineX(v.pos.z)).toFixed(1), kph: Math.round(v.kph), sink: +v.sink.toFixed(2), slip: +v.slip.toFixed(1), hull: +v.damage.toFixed(2), gap: +(v.pos.z - L.leader.pos.z).toFixed(0), calls: i.calls, tris: i.triangles };
    }, Number(z));
    await p.evaluate(() => new Promise(r => { __lab.advance(1); requestAnimationFrame(r); }));
    await p.screenshot({ path: `${OUT}/lab-${q}-${name}.png` });
    if (process.argv.includes('--close')) {
      // the sand itself: from beside the sled's tail, looking back along its groove
      await p.evaluate(() => {
        const L = __lab, v = L.player, c = L.camera, s = Math.sin(v.yaw), k = -Math.cos(v.yaw);
        c.position.set(v.pos.x - s * 9 - k * 5, 0, v.pos.z - k * 9 + s * 5);
        c.position.y = L.base(c.position.x, c.position.z) + 2.2;
        c.lookAt(v.pos.x - s * 19, L.base(v.pos.x - s * 19, v.pos.z - k * 19), v.pos.z - k * 19);
        c.updateMatrixWorld(); L.ground.update(c.position); L.renderer.render(L.scene, c);
      });
      await p.screenshot({ path: `${OUT}/lab-${q}-${name}-close.png` });
    }
    console.log(q, name, JSON.stringify(r));
  }
}
if (errors.length) console.log('PAGE ERRORS', errors);
await close();
