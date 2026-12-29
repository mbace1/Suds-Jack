// Toko Trip — the sky's gate: node toko-trip/test/sky.cjs [siteRoot] [stars,flat,headset,cove,rest]
// And the two quiet ways to use a place: eyes closed, and the window.
// Are they the real stars, the right way up, at the hour it is? Does lying back put them
// in front of you whatever your head was doing, and does sitting up undo all of it?
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
let pass = 0, fail = 0; const report = {}, checker = name => { const out = report[name] = []; return (l, ok) => { out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${l}`); ok ? pass++ : fail++; }; };
(async () => {
  const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/toko-trip/`, browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'] });
  const open = async (where, vr) => { const page = await browser.newPage({ viewport: { width: 480, height: 270 }, ...(vr ? { userAgent: QUEST } : {}) }), errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    if (vr) { await page.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') }); await page.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true }); window.__xrd = d; d.stereoEnabled = true; d.position.set(0.4, 1.18, 0.3); d.quaternion.set(0, Math.sin(0.3), 0, Math.cos(0.3)); }); }
    await page.goto(base + where, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__place?.ready || window.__tt?.lieBack, null, { timeout: 60000 }); return { page, errors, until: (f, a, ms = 30000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false) }; };
  const enter = async o => { await o.until(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''), null, 10000); await o.page.evaluate(() => { const r = (window.__tt ?? window.__place).renderer; r.backend.state.currentDrawbuffers = new Map(); document.querySelector('#XRButton').click(); }); return o.until(() => (window.__tt ?? window.__place).renderer.xr.isPresenting); };

  async function stars() {
    const check = checker('stars'), { page, errors } = await open('ice/?at=off&look=night');
    const r = await page.evaluate(async () => {
      const url = [...performance.getEntriesByType('resource')].map(e => e.name).find(n => /heaven\.js/.test(n)), H = await import(url), D = Math.PI / 180, at = (ra, dec) => H.overV(H.equ(ra * 15 * D, dec * D)), alt = v => Math.asin(v.y) / D, gap = (a, b) => a.angleTo(b) / D, out = {};
      const list = H.catalogue(5044); out.n = list.length; out.first = list[0].mag; const near = (ra, dec) => list.reduce((a, s) => { const d = gap(s.p, H.equ(ra * 15 * D, dec * D)); return d < a.d ? { d, mag: s.mag, warm: s.warm } : a; }, { d: 9 });
      out.sirius = near(6.7525, -16.716); out.betelgeuse = near(5.9195, 7.407); out.rigel = near(5.2423, -8.2016);
      // facing north, on two latitudes: the pole star is ahead and as high as you are north
      out.pole = [60, 14].map(l => { H.turn(new Date(2026, 11, 14, 22), l, 0); const p = at(2.53, 89.26); return { alt: alt(p), z: p.z, x: p.x, l }; });
      // midnight by the sun in the middle of December, facing south: Orion's belt is due south, Betelgeuse up on the left, Rigel down on the right
      const mid = new Date(2026, 11, 14, 0, 0); mid.setTime(mid.getTime() + ((24 - (await import(url.replace(/heaven\.js.*/, performance.getEntriesByType('resource').map(e => e.name).find(n => /now\.js/.test(n)).split('/').pop()))).sunHour(mid)) % 24) * 36e5);
      H.turn(mid, 40, Math.PI); const belt = at(5.603, -1.2), b = at(5.9195, 7.407), g = at(5.2423, -8.2016); out.belt = { alt: alt(belt), ahead: -belt.z, off: Math.atan2(belt.x, -belt.z) / D }; out.left = b.x < belt.x && b.y > belt.y && g.x > belt.x && g.y < belt.y;
      // three hours on, they have gone west, which is to the right
      H.turn(new Date(mid.getTime() + 3 * 36e5), 40, Math.PI); out.west = Math.atan2(at(5.603, -1.2).x, -at(5.603, -1.2).z) / D;
      // the wandering ones, on days anybody can look up
      const planet = (n, d) => gap(H.wanderers(d).find(w => w.name === n).p, H.sunAt(d)); out.opp = { Jupiter: planet('Jupiter', new Date('2027-02-10T12:00Z')), Mars: planet('Mars', new Date('2027-02-19T12:00Z')), Saturn: planet('Saturn', new Date('2026-10-04T12:00Z')), Venus: planet('Venus', new Date('2026-10-24T12:00Z')) };
      const day = new Date(2026, 5, 21, 13), n = H.nightOf(day, 14); out.tonight = [n.getDate(), +(await import(url.replace(/heaven\.js.*/, performance.getEntriesByType('resource').map(e => e.name).find(n => /now\.js/.test(n)).split('/').pop()))).sunHour(n).toFixed(2)];
      out.drawn = __ice.parts.sky.stars.userData.count; out.basis = [H.X, H.Y, H.Z].map(u => u.value.length()).concat(new H.X.value.constructor().crossVectors(H.X.value, H.Y.value).dot(H.Z.value)); return out; });
    check(`the ${r.n} stars the eye can see, Sirius first (${r.first.toFixed(1)}), each where it is (${Math.max(r.sirius.d, r.betelgeuse.d, r.rigel.d).toFixed(3)}° off)`, r.n > 5000 && r.first < -1.3 && r.sirius.d < 0.02 && r.betelgeuse.d < 0.02 && r.rigel.d < 0.02);
    check('Betelgeuse is red and Rigel is blue', r.betelgeuse.warm > 0.8 && r.rigel.warm < 0.25);
    check(`the pole star is north and as high as the place is (${r.pole.map(p => `${p.alt.toFixed(1)}° at ${p.l}°`)})`, r.pole.every(p => Math.abs(p.alt - p.l) < 1.2 && p.z < 0 && Math.abs(p.x) < 0.03));
    check(`at midnight in December Orion is due south (${r.belt.off.toFixed(1)}° off, ${r.belt.alt.toFixed(1)}° up), and not in a mirror`, Math.abs(r.belt.off) < 5 && Math.abs(r.belt.alt - 48.8) < 0.6 && r.left);
    check(`and the sky turns the right way (${r.west.toFixed(0)}° west three hours later)`, r.west > 40 && r.west < 75);
    check(`Jupiter, Mars and Saturn stand opposite the sun on the days they did or will (${r.opp.Jupiter.toFixed(0)}, ${r.opp.Mars.toFixed(0)}, ${r.opp.Saturn.toFixed(0)}°), and Venus in front of it (${r.opp.Venus.toFixed(0)}°)`, r.opp.Jupiter > 176 && r.opp.Mars > 173 && r.opp.Saturn > 175 && r.opp.Venus < 9);
    check(`asked for by day, it is tonight's at eleven (${r.tonight.join(', ')})`, r.tonight[0] === 21 && Math.abs(r.tonight[1] - 23) < 0.05);
    check('three square axes, not turned inside out', r.basis.every(v => Math.abs(v - 1) < 1e-6)); check(`no page errors${errors[0] ? ' — ' + errors[0].slice(0, 200) : ''}`, !errors.length); await page.close();
  }

  async function flat() {
    const check = checker('flat'); for (const place of ['ice', 'dunes', 'lake', 'wood', 'ridge']) {
      const { page, errors } = await open(`${place}/?at=off&look=night`);
      const r = await page.evaluate(() => { const W = __place, go = (s, dt = 0.05) => { for (let i = 0; i < s / dt; i++) W.step(dt, 0) || W.move.update(dt, null); }, see = () => { for (let i = 0; i < 40; i++) W.lines.update(0.1, { eye: W.camera, look: W.move.look(new W.THREE.Vector3()), dark: W.field.LOOK.v, lying: W.move.lying }); return W.lines.state(); };
        W.pause(); const sat = see(); W.move.lieBack(); go(1.5); const s = W.move.state(), up = W.move.look(new W.THREE.Vector3()).y, saw = see(), open = (() => { const T = W.THREE, ray = new T.Raycaster(W.camera.position.clone(), W.move.look(new T.Vector3())); ray.camera = W.camera; ray.far = 40; const l = []; W.scene.traverse(o => { if (o.isMesh && o.visible && !o.isInstancedMesh && o.frustumCulled !== false) l.push(o); }); return ray.intersectObjects(l, false).length; })();
        W.lines.drop(); W.lines.update(0.05, { eye: W.camera, look: W.move.look(new W.THREE.Vector3()), dark: 1, lying: true }); const fell = W.lines.fall.visible; for (let i = 0; i < 40; i++) W.lines.update(0.05, { eye: W.camera, look: W.move.look(new W.THREE.Vector3()), dark: 1, lying: true }); const over = !W.lines.fall.visible || W.lines.state().fell > 1;
        const btn = document.getElementById('lie'); W.step(0.01, 1); const says = btn.textContent; W.move.keys.KeyW = true; go(0.6); W.move.keys.KeyW = false; const w = W.move.state(); go(0.5); const gone = (() => { for (let i = 0; i < 40; i++) W.lines.update(0.1, { eye: W.camera, look: W.move.look(new W.THREE.Vector3()), dark: 1, lying: W.move.lying }); return W.lines.mesh.visible; })();
        return { sat: sat.name, name: saw.name, v: saw.v, up, eye: s.eye[1], lying: s.lying, open, fell, over, says, walked: w.lying, gone, stars: W.scene.getObjectByName('stars')?.userData.count, e: W.errors }; });
      check(`${place}: you lie back to the sky (${(Math.asin(r.up) * 57.3).toFixed(0)}° up, eye at ${r.eye.toFixed(2)} m), nothing in the way but treetops`, r.lying && r.up > 0.8 && r.eye < 0.6 && (r.open === 0 || place === 'wood'));
      check(`${place}: a figure comes up with its name (${r.name}), and only then; something falls, and is gone`, r.sat === null && !!r.name && r.v === 1 && r.fell && r.over);
      check(`${place}: the button says so, and walking gets you up`, r.says === 'sit up' && !r.walked && !r.gone && r.stars > 1500 && !r.e.length && !errors.length); if (errors[0]) console.log(errors[0].slice(0, 300)); await page.close(); }
  }

  // the same in a headset: upright in a chair, then flat on your back in bed
  async function headset() {
    const check = checker('headset'), o = await open('ice/?at=off&look=night', true), { page, until, errors } = o; check('ENTER VR presents', await enter(o)); check('sat', await until(() => { const s = __place.move.state(); return s.sat && s.veil === 0; }));
    const key = async id => { await page.evaluate(id => __xrd.controllers.right.updateButtonValue(id, 1), id); await until(f => __place.renderer.info.frame > f + 2, await page.evaluate(() => __place.renderer.info.frame)); await page.evaluate(id => __xrd.controllers.right.updateButtonValue(id, 0), id); };
    await key('b-button'); check('B brings the cards, and a plate that says LIE BACK', await until(() => __place.deck.open && __place.deck.plates[0].userData.said === 'LIE BACK'));
    await page.evaluate(() => { __place.deck.plates[0].userData.go(); }); const down = () => { const s = __place.move.state(); return s.lying && s.veil < 0.02 && Math.abs(Math.asin(s.up) * 57.3 - 58.4) < 1.5 && Math.abs(s.head[1] - 0.5) < 0.03; };
    check('head level: what was ahead is the sky, and you are half a metre off the ice', await until(down)); check('and the figure there comes up', await until(() => __place.lines.state().v === 1));
    const cam = await page.evaluate(() => { const c = __place.renderer.xr.getCamera(), T = __place.THREE, p = new T.Vector3().setFromMatrixPosition(c.matrixWorld), d = c.getWorldDirection(new T.Vector3()); return { y: p.y, up: d.y }; }); check(`the eyes themselves agree (${cam.y.toFixed(2)} m, ${(Math.asin(cam.up) * 57.3).toFixed(0)}°)`, Math.abs(cam.y - 0.5) < 0.05 && cam.up > 0.8);
    await key('b-button'); check('the cards come where you are looking', await until(() => { const W = __place, T = W.THREE; if (!W.deck.open || W.deck.plates[0].userData.said !== 'SIT UP') return false; W.deck.group.updateMatrixWorld(true); const s = W.move.state(), c = W.deck.group.localToWorld(new T.Vector3(0, -0.13, -0.78)).sub(new T.Vector3(...s.head)).normalize(), l = W.move.look(new T.Vector3()); return c.dot(l) > 0.96; }));
    await page.evaluate(() => { __place.deck.plates[0].userData.go(); }); const level = () => { const s = __place.move.state(); return !s.lying && s.veil < 0.02 && Math.abs(s.up) < 0.03 && Math.abs(s.head[1] - 1.18) < 0.04 && s.xr.y === 0; }; check('SIT UP: level again, at your own height', await until(level));
    await page.evaluate(() => { __xrd.position.set(0.1, 0.62, 0.9); const a = 1.35 / 2; __xrd.quaternion.set(Math.sin(a), 0, 0, Math.cos(a)); __place.move.lieBack(true); }); check('in bed, looking at your own ceiling: the same sky, the same height', await until(down));
    await key('a-button'); check('A sits you back in the seat', await until(() => { const s = __place.move.state(); return !s.lying && s.veil < 0.02 && Math.hypot(s.head[0], s.head[2]) < 0.05; })); check(`nothing thrown${errors[0] ? ' — ' + errors[0].slice(0, 200) : ''}`, !errors.length); await page.close();
  }
  async function cove() {
    const check = checker('cove'), o = await open('?at=off', true), { page, until, errors } = o; await page.evaluate(() => { __tt.lieBack(); }); check('Z, or a tap on the chair: down in the deck chair', await until(() => __tt.lying() && __tt.camera.position.y < 1.1 && __tt.camera.rotation.x !== 0)); await page.evaluate(() => { __tt.lieBack(); });
    check('ENTER VR presents', await enter(o)); check('sat', await until(() => __tt.travel.dark.v < 0.02 && Math.hypot(__tt.xrAt().head[0] - __tt.chair.p[0], __tt.xrAt().head[2] - __tt.chair.p[2]) < 0.15));
    const was = await page.evaluate(() => __tt.xrAt()); await page.evaluate(() => __tt.lieBack(true));
    check('lying back: the sky ahead, from the same chair', await until(w => { const a = __tt.xrAt(); return __tt.lying() && __tt.travel.dark.v < 0.02 && Math.abs(Math.asin(a.look[1]) * 57.3 - 58.4) < 1.5 && Math.hypot(a.head[0] - w.head[0], a.head[2] - w.head[2]) < 0.03 && a.head[1] < w.head[1] - 0.3; }, was));
    await page.evaluate(() => __tt.lieBack(false)); check('and up again, as you were', await until(w => { const a = __tt.xrAt(); return !__tt.lying() && __tt.travel.dark.v < 0.02 && Math.abs(a.look[1]) < 0.03 && Math.hypot(a.head[0] - w.head[0], a.head[1] - w.head[1], a.head[2] - w.head[2]) < 0.05; }, was)); check(`nothing thrown${errors[0] ? ' — ' + errors[0].slice(0, 200) : ''}`, !errors.length); await page.close();
  }
  async function rest() {
    for (const [where, who] of [['ice/?at=off', '__place'], ['?at=off', '__tt']]) {
      const check = checker(who === '__tt' ? 'rest in the cove' : 'rest'), { page, until, errors } = await open(where), W = `window.${who}`, ev = s => page.evaluate(s);
      const pose = () => ev(`${W}.camera.getWorldPosition(new ${W}.camera.position.constructor()).toArray()`), lit = () => ev(`(async () => { await new Promise(r => requestAnimationFrame(r)); const W = ${W}, c = document.createElement('canvas'); c.width = 48; c.height = 27; const g = c.getContext('2d'); if (!W.shut.render(W.renderer)) W.renderer.render(W.scene, W.camera); g.drawImage(W.renderer.domElement, 0, 0, 48, 27); const d = g.getImageData(0, 0, 48, 27).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += (d[i] + d[i + 1] + d[i + 2]) / 3; return [m / (d.length / 4), d[0], d[2], W.renderer.info.render.triangles]; })()`);
      const a = await lit(); await page.click('#shut'); await ev(`(() => { for (let i = 0; i < 60; i++) ${W}.shut.update(0.1); })()`); const shutNow = await until(w => eval(w).shut.k === 1, W); await until(w => eval(w).shut.glow > 0.35, W); const b = await lit();
      check(`eyes closed: the picture goes (${a[0].toFixed(0)} to ${b[0].toFixed(1)}), a little red is left, and ${b[3]} triangles are drawn`, shutNow && a[0] > 25 && b[0] < 24 && b[0] > 0.3 && b[1] > b[2] && b[3] < 1000);
      const was = await pose(); await page.waitForTimeout(300); await page.mouse.click(300, 200); check('a touch opens them', await until(w => !eval(w).shut.on && eval(w).shut.k === 0, W)); const now = await pose(); check('and does nothing else', Math.hypot(...now.map((v, i) => v - was[i])) < 0.05);
      await page.click('#win'); const quiet = await until(() => ['#rest', '#hints', '#chrome', '#XRButton'].every(q => { const e = document.querySelector(q); if (!e) return true; const s = getComputedStyle(e); return s.display === 'none' || +s.opacity < 0.5; })); check('the window: nothing on the page, and it stays put', quiet && await ev(`${W}.win.open`));
      await page.keyboard.press('KeyP'); check('a key brings it all back, and is not a key for anything else', await until(w => !eval(w).win.open && !eval(w).deck.open, W)); check(`no page errors${errors[0] ? ' — ' + errors[0].slice(0, 200) : ''}`, !errors.length); await page.close();
    }
    const check = checker('rest in a headset'), o = await open('ice/?at=off', true), { page, until, errors } = o; check('ENTER VR presents', await enter(o)); await until(() => __place.move.state().sat && __place.move.state().veil === 0);
    await page.evaluate(() => __place.deck.plates[1].userData.go()); check('the plate closes your eyes', await until(() => __place.shut.k === 1)); await until(() => __place.t > 0, null, 500); await page.waitForTimeout(1500);
    const s0 = await page.evaluate(() => __place.move.state().head); await page.evaluate(() => { const c = __xrd.controllers.right; c.quaternion.set(-0.3, 0, 0, 0.954); c.updateButtonValue('trigger', 1); }); const woke = await until(() => !__place.shut.on); await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 0)); await until(() => __place.shut.k === 0);
    check('the trigger opens them, and takes you nowhere', woke && await page.evaluate(h => { const s = __place.move.state().head; return Math.hypot(s[0] - h[0], s[2] - h[2]) < 0.05; }, s0)); check(`nothing thrown${errors[0] ? ' — ' + errors[0].slice(0, 200) : ''}`, !errors.length); await page.close();
  }
  const all = { rest, stars, flat, headset, cove }, want = (process.argv[3] || Object.keys(all).join()).split(','), t0 = Date.now();
  for (let i = 0; i < want.length; i += 2) await Promise.all(want.slice(i, i + 2).map(n => all[n]().catch(e => checker(n + ' stopped')(String(e.message || e).slice(0, 300), false))));
  await browser.close(); server.close(); for (const k in report) for (const l of report[k]) console.log(l); console.log(fail ? `\n${fail} failed, ${pass} passed` : `\nall ${pass} checks passed`, `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(fail ? 1 : 0);
})();
