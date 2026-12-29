// Ice, the powder sea and the storm: do they do what they look like?
//   node powder/test/last.mjs [q]
import { open } from './_browser.mjs';
const q = process.argv[2] || 'low'; let bad = 0; const say = (t, ok, v = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, typeof v === 'string' ? v : JSON.stringify(v)); };
const { page: p, base, errors, close } = await open({ width: 320, height: 200, settle: 2 });
p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 600)); });
await p.goto(`${base}/powder/canyon.html?px=0.2&q=${q}&hub=2`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const r = await p.evaluate(async () => {
  const S = __sprint, C = S.canyon; window.requestAnimationFrame = () => 0; S.pause(true); S.start(); S.mode = 'race'; const o = {};
  // the ice: how much of it lies on the line, and what the sled gets there
  let on = 0, n = 0; for (let z = -1280 + 200; z > -1280 - 200; z--) { n++; if (C.ice(C.lineX(z), z) > 0.03) on++; } o.share = on / n;
  let zi = -1080; while (C.ice(C.lineX(zi - 6), zi - 6) < 0.05 && zi > -1500) zi--; const g = {}; S.player.terrain.groundUnder(C.lineX(zi - 6), zi - 6, 3, g); o.ice = g.surf; S.player.terrain.groundUnder(C.lineX(-700), -700, 3, g); o.sand = g.surf;
  // the sea: a point on it goes up and down, and the picture's table is what the pads read
  const z = -1920 + 40, x = C.midX(z), h = []; for (let i = 0; i < 240; i++) { C.blow(1 / 20); h.push(C.floor(x, z)); } o.low = Math.min(...h); o.high = Math.max(...h); o.jump = Math.max(...h.slice(1).map((v, i) => Math.abs(v - h[i]))) * 20;
  let steep = 0; for (let a = -40; a < 40; a += 1.3) for (let b = -60; b < 60; b += 1.3) steep = Math.max(steep, Math.abs(C.floor(x + a, z + b + 0.6) - C.floor(x + a, z + b - 0.6)) / 1.2); o.steep = steep;
  const t0 = performance.now(); for (let i = 0; i < 60; i++) C.blow(1 / 60); o.ms = (performance.now() - t0) / 60;
  const st = []; for (let l = 0; l < 30; l++) { C.set(l); const s = C.storm(); if (s) st.push(C.placeAt(C.stretch(C.tileAt((s[0] + s[1]) / 2)))); } o.storms = st.length; o.where = [...new Set(st)]; return o;
});
say('half the line or more over The Mirror is ice', r.share > 0.45, r.share.toFixed(2)); say('ice is a surface of its own', r.ice !== r.sand, [r.ice, r.sand]);
say('the sea heaves, and no pad is thrown by it', r.high - r.low > 1.2 && r.jump < 3, [r.low, r.high, r.jump].map(v => +v.toFixed(2))); say('no wave too steep to climb', r.steep < 0.95, r.steep.toFixed(2)); say('moving it costs under half a millisecond', r.ms < 0.5, `${r.ms.toFixed(2)} ms`);
say('storms are weather, not a rule', r.storms > 10 && r.storms < 27 && !r.where.some(k => ['sea', 'melt', 'slot'].includes(k)), [r.storms, ...r.where]);
if (errors.length) { bad++; console.log('PAGE ERRORS', errors.map(String).slice(0, 3)); } await close(); process.exit(bad ? 1 : 0);
