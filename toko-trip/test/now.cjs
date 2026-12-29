// The real hour and season: the sums on their own, then the cove and the wood
// opened at pretended times. node toko-trip/test/now.cjs [sums,cove,wood,host]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}`); };
(async () => {
  const server = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => server.once('listening', r)); const base = `http://localhost:${server.address().port}/toko-trip/`;
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'] });
  const open = async (url, ready, before) => { const page = await browser.newPage({ viewport: { width: 480, height: 270 } }), errors = []; page.on('pageerror', e => errors.push(String(e))); if (before) await page.addInitScript(before); await page.goto(base + url, { waitUntil: 'commit' }); await page.waitForFunction(ready, null, { timeout: 100000 }); return { page, errors }; };
  const parts = {
    async sums() {
      globalThis.location = { search: '' }; globalThis.window = {};
      const N = await import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '..', 'place', 'now.js')).toString('base64')), at = s => new Date(s);
      check('noon is day and midnight is night on the lake, all year', ['03', '06', '09', '12'].every(m => N.nightAt(at(`2026-${m}-20T12:00`), 9) === 0 && N.nightAt(at(`2026-${m}-20T00:00`), 9) > 0.99));
      const w = N.nightAt(at('2026-12-21T16:30'), 60.2), c = N.nightAt(at('2026-12-21T16:30'), 9), j = N.nightAt(at('2026-06-21T00:00'), 60.2);
      check(`half past four in December is dark in the wood and light on the lake (${w.toFixed(2)}, ${c.toFixed(2)})`, w > 0.6 && c === 0);
      check(`midsummer midnight in the wood is dusk, never night (${j.toFixed(2)})`, j > 0.4 && j < 0.65);
      check('snow lies in January, not in July or November', N.snowAt(at('2026-01-20T12:00')) === 1 && N.snowAt(at('2026-07-20T12:00')) === 0 && N.snowAt(at('2026-11-20T12:00')) === 0);
      check('the cove is wet in August and dry in January', N.wetAt(at('2026-08-01T12:00')) === 1 && N.wetAt(at('2026-01-20T12:00')) === 0);
      let jump = 0, last = null; for (let m = 0; m < 1440; m += 2) { const v = N.nightAt(new Date(2026, 11, 20, 0, m), 60.2); if (last !== null) jump = Math.max(jump, Math.abs(v - last)); last = v; }
      check(`the light never steps (${jump.toFixed(3)} in two minutes at most)`, jump < 0.03);
    },
    async cove() {
      const { page, errors } = await open('?at=2026-12-29T23:00', () => window.__tt?.debug?.realHour, () => { if (!localStorage.getItem('tokoTrip.comfort')) localStorage.setItem('tokoTrip.comfort', JSON.stringify({ speed: 2, turn: 1, vig: 1, sound: 0, time: 1 })); });
      const get = () => page.evaluate(() => ({ ...__tt.debug.realHour(), mood: __tt.debug.day().mood, time: __tt.debug.comfort() }));
      await page.waitForTimeout(1500); const a = await get();
      check(`at eleven at night the cove opens in the dark (night ${a.night})`, a.on && a.night > 0.9 && a.mood === 1);
      check('settings saved before this keep everything but the clock', a.time.speed === 'brisk' && a.time.sound === 0 && a.time.time === 'real');
      const b = await page.evaluate(() => { __tt.debug.setDay(0.06); return { ...__tt.debug.realHour(), mood: __tt.debug.day().mood }; });
      check('turn the day and it is yours', !b.on && b.turned && b.mood === 2);
      await page.waitForTimeout(1500); check('and it stays turned', (await get()).mood === 2);
      await page.evaluate(() => __tt.debug.slateAct(5)); const back = await page.waitForFunction(() => { const r = __tt.debug.realHour(); return r.on && r.night > 0.9; }, null, { timeout: 30000 }).then(() => true, () => false);
      check('one tap on TIME gives the real hour back', back);
      const card = await page.evaluate(() => { const d = __tt.debug; d.feedbackOff(); d.setDay(0.06); const t = d.realHour().turned; d.resetNews(); d.postcardAct(); return { t, on: d.realHour().on }; });
      check('so does the card about it', card.t && card.on);
      const cyc = []; for (let i = 0; i < 4; i++) cyc.push(await page.evaluate(() => { __tt.debug.slateAct(5); return __tt.debug.comfort().time; }));
      check(`then the row goes round (${cyc.join(' ')})`, cyc.join() === 'still,slow,quick,real');
      check(`the cove throws nothing${errors.length ? ' — ' + errors[0] : ''}`, !errors.length); await page.close();
    },
    async wood() {
      const state = p => p.evaluate(() => ({ ...__wood.lookState(), winter: __wood.field.WINTER.v }));
      const one = await open('wood/?at=2027-01-20T12:00&only=light,ground', () => window.__wood?.ready), a = await state(one.page);
      check(`January at noon: daylight, and snow on the ground (${a.v.toFixed(2)}, ${a.winter.toFixed(2)})`, a.real && a.v < 0.05 && a.winter === 1);
      const n = await one.page.evaluate(() => { __wood.pause(); __wood.toggleLook(); __wood.step(0.1, 130); return { ...__wood.lookState(), winter: __wood.field.WINTER.v }; });
      check('L still turns the night on, and the clock lets go', n.v > 0.99 && !n.real && n.winter === 1); await one.page.close();
      const two = await open('wood/?at=2026-07-20T12:00&only=light,ground', () => window.__wood?.ready), s = await state(two.page);
      const t = await two.page.evaluate(() => { __wood.pause(); __wood.toggleLook(); __wood.step(0.1, 130); const on = __wood.field.WINTER.v; __wood.toggleLook(); __wood.step(0.1, 200); return { on, off: __wood.field.WINTER.v, v: __wood.field.LOOK.v }; });
      check(`July at noon is bare; the lantern night brings its snow and takes it away (${s.winter}, ${t.on.toFixed(2)}, ${t.off.toFixed(2)})`, s.winter === 0 && t.on > 0.99 && t.off < 0.01 && t.v < 0.01);
      check('the wood throws nothing', !one.errors.length && !two.errors.length); await two.page.close();
    },
    async noon() {
      const { page, errors } = await open('dunes/?at=2026-06-20T12:30', () => window.__dunes?.ready);
      const r = await page.evaluate(() => { const W = __dunes, F = W.field, out = { a: W.lookState(), said: document.querySelector('#look .a').textContent }; W.pause(); const go = () => { W.toggleLook(); W.step(0.1, 125); return +(F.LOOK.v - F.NOON.v).toFixed(2); }; out.round = [go(), go(), go(), go(), go()]; return out; });
      check(`half past twelve in the dunes is midday, and the button says so (${r.said})`, r.a.noon === 1 && r.a.v === 0 && r.said === 'midday');
      check(`L goes along the day and back (${r.round.join(' ')})`, r.round.join() === '0,1,0,-1,0');
      check('the dunes throw nothing', !errors.length); await page.close();
    },
    async cave() {
      const { page, errors } = await open('cave/?at=2026-12-29T22:00', () => window.__cave?.ready);
      const r = await page.evaluate(() => { __cave.pause(); __cave.step(0.05, 1); return { v: __cave.field.LOOK.v, lamps: __cave.parts.lamps.level }; });
      check(`at ten at night the cave is dark outside and its lamps already burn (${r.v.toFixed(2)}, ${r.lamps.toFixed(2)})`, r.v > 0.99 && r.lamps > 0.95);
      check('the cave throws nothing', !errors.length); await page.close();
    },
  };
  await Promise.all((process.argv[2] || Object.keys(parts).join()).split(',').map(n => parts[n]().catch(e => check(`${n} stopped: ${String(e.message || e).slice(0, 300)}`, false))));
  await browser.close(); server.close(); console.log(`${pass}/${pass + fail}`); process.exit(fail ? 1 : 0);
})();
