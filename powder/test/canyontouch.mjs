// The canyon under a thumb: real touches, buttons a thumb can hit, a sun that
// moves without a jump, and every pixel of every quality finite.
//   node powder/test/canyontouch.mjs [touch|pixels] [q]
import { open, OUT } from './_browser.mjs';
const [what = 'touch', q = 'low'] = process.argv.slice(2);
const { page: p, base, errors, close } = await open({ width: 412, height: 860, settle: 10, mobile: true });
let bad = 0; const say = (n, ok, t = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, t); };
await p.goto(`${base}/powder/canyon.html?px=0.2&q=${q}`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 50000 });
if (what === 'touch') {
  const cdp = await p.context().newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const tap = async s => { const [x, y] = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s); await touch('touchStart', [{ x, y }]); await touch('touchEnd', []); await p.waitForTimeout(400); };
  await p.screenshot({ path: `${OUT}/canyon-touch-title.png` });
  say('the card fits the screen', await p.evaluate(() => { const r = document.getElementById('card').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 60 && r.bottom <= innerHeight; }));
  await tap('#go');
  say('Race closes the card and starts the lights', await p.evaluate(() => document.getElementById('card').hidden && ['lights', 'race'].includes(__sprint.mode)));
  say('buttons are 44 px and on screen', await p.evaluate(() => [...document.querySelectorAll('button')].map(b => b.getBoundingClientRect()).filter(r => r.width && (r.height < 44 || r.right > innerWidth || r.left < 0)).length === 0));
  await p.waitForFunction(() => __sprint.mode === 'race', null, { timeout: 30000 });
  const z0 = await p.evaluate(() => __sprint.player.pos.z);
  await touch('touchStart', [{ x: 100, y: 640, id: 1 }]); await touch('touchMove', [{ x: 100, y: 575, id: 1 }]); await p.waitForFunction(() => __sprint.clock > 2.2, null, { timeout: 20000 });      // race seconds: a slow computer runs fewer of them
  const a = await p.evaluate(() => ({ z: __sprint.player.pos.z, n1: __sprint.player.n1, kph: __sprint.player.kph, clock: __sprint.clock }));
  say('left thumb drives', a.z < z0 - 5 && a.n1 > 0.5, JSON.stringify({ z0, ...a }));
  await touch('touchStart', [{ x: 100, y: 575, id: 1 }, { x: 320, y: 640, id: 2 }]); await touch('touchMove', [{ x: 100, y: 575, id: 1 }, { x: 320, y: 720, id: 2 }]); await p.waitForTimeout(1500);
  const h = await p.evaluate(() => __sprint.player.heat); say('right thumb pulled down boosts', h > 0.02, `heat ${h.toFixed(2)}`);
  await p.screenshot({ path: `${OUT}/canyon-touch-drive.png` }); await touch('touchEnd', []);
  await tap('#halt'); say('Pause stops the race', await p.evaluate(() => __sprint.halted)); const was = await p.evaluate(() => __sprint.tier); await tap('#pq'); say('Quality switches in the middle of a race', await p.evaluate(w => __sprint.tier !== w, was)); await tap('#go'); say('Ride on goes on', await p.evaluate(() => !__sprint.halted && __sprint.mode === 'race' && document.getElementById('card').hidden));
} else {
  const r = await p.evaluate(async () => {
    const S = __sprint, { THREE, renderer: R } = S, H = THREE.DataUtils.fromHalfFloat, out = { bad: 0, black: 0, all: 0, jump: 0 }; S.pause(true); S.tv.on = false; S.auto(true);
    const look = () => { const t = S.post.main, b = new Uint16Array(t.width * t.height * 4); R.readRenderTargetPixels(t, 0, 0, t.width, t.height, b); let sum = 0;
      for (let i = 0; i < b.length; i += 4) { const c = [H(b[i]), H(b[i + 1]), H(b[i + 2])]; out.all++; if (!c.every(v => v >= 0 && v < 6e4)) { out.bad++; if (!out.where) out.where = [i / 4 % t.width, Math.floor(i / 4 / t.width), t.width, t.height, Math.round(S.player.pos.z), ...c.map(String), S.renderer.info.render.frame]; } else { const l = c[0] + c[1] + c[2]; sum += Math.min(l, 6); if (l < 1e-4) out.black++; } } return sum / (b.length / 4); };
    for (const lap of [0, 2, 4]) { S.start(); await S.sunOf(lap); S.mode = 'race'; for (const z of [-20, -118, -240, -330, -440, -520, -600]) { S.sleds.forEach((v, i) => { v.gx = v.gz = undefined; S.place(v, z - lap * 640 + i * 9, 25); v.lap = lap; }); S.cam.snap = true; S.advance(8); look(); } }
    // the moment one stretch hands over to the next
    S.start(); await S.sunOf(1); S.mode = 'race'; const v = S.player; let last = null;
    S.sleds.forEach((v, i) => { v.gx = v.gz = undefined; S.place(v, -935 + i * 9, 25); }); S.advance(4); S.ground.moved = false;
    for (let i = 0; i < 40; i++) { S.advance(2); await new Promise(r => setTimeout(r, 60)); const l = look(); if (last !== null) out.jump = Math.max(out.jump, Math.abs(l - last) / last); last = l; }
    out.handed = S.ground.moved; return out;
  });
  say(`${q}: no pixel is NaN or negative`, r.bad === 0, JSON.stringify(r)); say('no big holes', r.black < r.all * 0.005); say('the next stretch arrives without a flash', r.handed && r.jump < 0.25, r.jump.toFixed(2));
}
if (errors.length) { bad++; console.log('PAGE ERRORS', errors); }
await close(); process.exit(bad ? 1 : 0);
