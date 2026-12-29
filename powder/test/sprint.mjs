// The 2.0 sprint's photographs and its sums.
//   node powder/test/sprint.mjs race [q]        a whole race, bots only: laps, heat, grains, time per frame
//   node powder/test/sprint.mjs sums [q]        does the sand add up, and is the line worth following?
//   node powder/test/sprint.mjs shots [q] [--size WxH] [--at lap:z:cam,...]
import { open, OUT } from './_browser.mjs';
const [what = 'shots', q = 'low'] = process.argv.slice(2), arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const [W, H] = arg('--size', what === 'race' ? '320x180' : '960x540').split('x').map(Number);
const { page: p, base, errors, close } = await open({ width: W, height: H, settle: 10, log: true, mobile: H > W });
p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/ReadPixels/.test(m.text())) console.log('[console]', m.text().slice(0, 1500)); });
await p.goto(`${base}/powder/${process.argv.includes('--lab') ? 'sprint' : 'canyon'}.html?px=1&q=${q}${what === 'sums' || process.argv.includes('--solo') ? '&solo&race' : ''}`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 40000 });
await p.evaluate(() => { __sprint.pause(true); });
if (what === 'race') {
  const t0 = Date.now();
  const r = await p.evaluate(() => {
    const S = __sprint, G = S.renderer; S.start(); S.tv.on = false;
    // draws nothing: the sums need the sand and the grains, not the picture
    const out = { laps: {}, blown: {}, hot: 0, t: 0 };
    const slow = {}; let n = 0; const heat = S.sleds.map(() => [0, 0]);
    while (n < 60 * 170 && S.mode !== 'over') {
      S.sim(1 / 60); S.live.update(S.player.pos.x, S.player.pos.z - 20, 1 / 60, false); S.grains.em.length = 0; n++;
      S.sleds.forEach((v, i) => { if (S.mode === 'race' && S.clock > 6 && v.speed < 12) { const k = Math.round(S.wrap(v.pos.z) / 40) * 40; slow[k] = (slow[k] || 0) + 1 / 60; } heat[i][0] = Math.max(heat[i][0], v.heat); if (v.lap > (out.laps[v.num]?.length || 0)) (out.laps[v.num] ||= []).push(+S.clock.toFixed(1)); });
    }
    out.t = S.clock; out.order = S.order().map(v => v.num); out.blown = S.sleds.map(v => v.blown); out.heat = heat.map(h => +h[0].toFixed(2)); out.packed = S.packed();
    for (const k in slow) slow[k] = +slow[k].toFixed(1); out.slow = slow; out.hull = S.sleds.map(v => +v.damage.toFixed(2));
    return out;
  });
  for (const k in r.laps) r.laps[k] = r.laps[k].map((t, i, a) => +(t - (a[i - 1] || 0)).toFixed(1)).join(' ');
  console.log(JSON.stringify(r, null, 1), `${((Date.now() - t0) / 1000).toFixed(0)} s`);
} else if (what === 'sums') {
  const r = await p.evaluate(rule => {
    const S = __sprint, G = S.grains, v = S.player, out = {};
    if (rule) Object.assign(S.RULE, rule);
    const read = () => {
      const L = S.live, b = new Uint16Array(L.N * L.N * 4), H = S.THREE.DataUtils.fromHalfFloat, c = new Float32Array(G.side * G.side * 4); let up = 0, dn = 0, fly = 0, n = 0;
      S.renderer.readRenderTargetPixels(L.rt[L.cur], 0, 0, L.N, L.N, b); for (let i = 0; i < b.length; i += 4) { const h = H(b[i]); if (h > 0) up += h; else dn -= h; }
      S.renderer.readRenderTargetPixels(G.st[G.cur], 0, 0, G.side, G.side, c); for (let i = 3; i < c.length; i += 4) if (c[i] > 0) { fly += c[i]; n++; }
      const a = L.dx * L.dx; return { dug: +(dn * a).toFixed(2), piled: +(up * a).toFixed(2), short: +((dn - up) * a).toFixed(2), flying: +fly.toFixed(2), n };
    };
    // 1. LEDGER: thirty metres of digging, then wait for it all to come down
    for (const [k, land] of [['sand', true], ['control: landing off', false]]) {
      const keep = G.landS.visible; G.landS.visible = land;
      S.start(); S.mode = 'race'; S.place(v, -300, 26); v.gx = v.gz = undefined; S.tv.on = false; let e = 0; const em = G.emit.bind(G); G.emit = (...a) => { const g = em(...a); e += g; return g; };
      S.advance(75); const mid = read(); G.emit = em;
      S.mode = 'ready'; v.odo += 40;              /* what it still owes the ground is cut now */ const up = v.update; v.update = () => { v.vel.set(0, 0, 0); }; S.advance(230); v.update = up; G.landS.visible = keep;
      out[k] = { lifted: +e.toFixed(2), mid, end: read() };
    }
    // 2. THE LINE: flat out over the open dunes, on fresh sand and on a packed line
    for (const [k, laps, tow] of [['fresh', 0, 0], ['packed once', 1, 0], ['packed four times', 4, 0], ['packed ten times', 10, 0], ['fresh, with a tow', 0, 1]]) {
      S.start(); S.mode = 'race'; let t = 0, on = 0, air = 0;
      for (let l = 0; l <= laps; l++) {
        S.place(v, -270 - l * S.PERIOD, 30); v.n1 = 0.8; v.heat = 0; t = 0; on = 0; air = 0; const end = -525 - l * S.PERIOD;
        while (v.pos.z > end && t < 30) { v.tow = tow; v.boosting = false; v.heat = 0.5; S.sim(1 / 60); G.em.length = 0; S.live.update(v.pos.x, v.pos.z - 20, 1 / 60, false); t += 1 / 60; if (!v.grounded) air++; else if (v.surf > 4) on++; }
      }
      out[k] = `${t.toFixed(2)} s, ${Math.round(on / t / 0.6)}% on packed sand, ${Math.round(air / t / 0.6)}% in the air, ends at ${v.kph.toFixed(0)}`;
    }
    return out;
  }, JSON.parse(arg('--rule', 'null')));
  console.log(JSON.stringify(r, null, 1));
} else {
  for (const s of arg('--at', '0:-20:tv,0:-330:chase').split(',')) {
    const [lap, z, view] = s.split(':');
    const r = await p.evaluate(async ([lap, z, view]) => {
      const S = __sprint; S.start(); await S.sunOf(lap); S.mode = 'race'; const want = -lap * S.PERIOD + +z;
      S.sleds.forEach((v, i) => { v.gx = v.gz = undefined; const k = i ? 6 - i : 0; S.place(v, want + 62 + (i ? -13 - (k * 9) + 9 : 0), 30); v.n1 = 0.9; v.lap = +lap; v.pos.x += i ? (i % 2 ? 2.2 : -2) : 0; });
      S.tv.on = view === 'tv'; S.tv.at = null; S.cam.snap = true;
      if (S.tv.on) { S.tv.v = S.sleds[3]; const zz = want - 8, x = S.lineX(zz) + 7; S.tv.at = { x, z: zz, y: S.base(x, zz) + 1.2 }; S.tv.t = 0; S.tv.l.copy(S.tv.v.pos); }
      let n = 0; while (n < 240 && S.sleds[S.tv.on ? 3 : 0].pos.z > want) { S.advance(6); n += 6; }
      S.auto(false); S.hud(0.01); if (S.tv.on) { S.auto(true); S.hud(0.01); } S.auto(true);
      const st = S.grains.st[S.grains.cur], N = S.grains.side, b = new Float32Array(N * N * 4);
      let fly = 0, bad = 0; if (S.grains.exact) { S.renderer.readRenderTargetPixels(st, 0, 0, N, N, b); for (let i = 3; i < b.length; i += 4) { if (b[i] > 0) fly++; if (!(b[i] <= 1)) bad++; } }
      document.getElementById('card').hidden = true;
      return { n, fly, bad, z: S.player.pos.z.toFixed(0), dust: S.sleds.map(v => +v.dust.toFixed(2)), rate: S.sleds.map(v => +v.rate.toFixed(1)), calls: S.renderer.info.render.calls, tris: S.renderer.info.render.triangles };
    }, [+lap, z, view]);
    await p.screenshot({ path: `${OUT}/sprint-${q}-${lap}-${-z}-${view}.png` });
    console.log(s, JSON.stringify(r));
  }
}
if (errors.length) console.log('PAGE ERRORS', errors);
await close();
