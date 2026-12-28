// The three candidate looks (?look=ink|vast|close): each one compiles, rides and paints
// something the ordinary game does not. How they LOOK is for eyes: node flowsnow/two/test/looks.cjs
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
let bad = 0; const ok = (n, c, d = '') => { if (!c) bad++; console.log(`  ${c ? 'ok  ' : 'FAIL'} ${n}${d === '' ? '' : ' → ' + d}`); }, PORT = 8397;
(async () => {
  const sv = spawn('python3', ['-m', 'http.server', PORT], { cwd: path.resolve(__dirname, '..', '..', '..'), stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800)); const b = await chromium.launch(), pics = {};
  const one = async look => {
    const p = await b.newPage({ viewport: { width: 480, height: 270 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
    await p.goto(`http://localhost:${PORT}/flowsnow/two/?hold=1&carry=9${look ? '&look=' + look : ''}`); await p.waitForFunction(() => window.__f2, null, { timeout: 40000 });
    const r = await p.evaluate(async () => { const { Pilot } = await import('./test/pilot.mjs'), F = __f2, g = F.renderer.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, P = new Pilot('right'), out = []; F.halt(); F.start();
      for (const to of [170, 640, 1010]) { for (let n = 0; n < 6000 && F.mode === 'play' && -F.s.z < to; n++) { const c = P.read(F.s, F.lamps, 1 / 60); F.step(1 / 60, { lean: c.lean, tuck: c.press ? 1 : 0 }); } F.draw(); const px = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); const s = []; for (let i = 0; i < px.length; i += 4 * 37) s.push((px[i] + px[i + 1] + px[i + 2]) / 3); out.push(s); }
      return { out, z: -F.s.z, gl: g.getError() }; });
    pics[look] = r.out; const spread = r.out.map(s => { const m = s.reduce((a, v) => a + v, 0) / s.length; return Math.sqrt(s.reduce((a, v) => a + (v - m) ** 2, 0) / s.length); });
    ok(`${look || 'as it is'}: runs and paints, day, chase and dark`, !errs.length && !r.gl && r.z > 1000 && spread.every(v => v > 6), errs[0] ?? spread.map(v => v.toFixed(0)).join(' ')); await p.close();
  };
  await Promise.all(['', 'ink', 'vast', 'close'].map(one)).catch(e => ok('the harness got through', false, e.message.slice(0, 300)));
  for (const l of ['ink', 'vast', 'close']) { const d = pics[l] && pics[''] ? pics[l].map((s, k) => s.reduce((a, v, i) => a + Math.abs(v - pics[''][k][i]), 0) / s.length) : [0]; ok(`${l} is not the same picture`, d.every(v => v > 10), d.map(v => v.toFixed(0)).join(' ')); }
  await b.close(); sv.kill(); process.exit(bad ? 1 : 0);
})();
