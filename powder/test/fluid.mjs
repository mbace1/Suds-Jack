// The air is a fluid: does it stay whole, spin, and keep out of the rock?
//   node powder/test/fluid.mjs [q] [picture.png]
import { open } from './_browser.mjs';
import { writeFileSync } from 'node:fs';
const q = process.argv[2] || 'mid'; let bad = 0; const say = (t, ok, v = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, v); };
const { page: p, base, errors, close } = await open({ width: 320, height: 200, settle: 2 });
p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 700)); });
await p.goto(`${base}/powder/canyon.html?px=0.2&q=${q}`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const r = await p.evaluate(async () => {
  const S = __sprint, { THREE, renderer: R } = S, N = 128, H = THREE.DataUtils.fromHalfFloat; window.requestAnimationFrame = () => 0; S.pause(true); S.start(); await S.sunOf(2); S.mode = 'race'; S.auto(true);
  S.sleds.forEach((v, i) => { v.gx = v.gz = undefined; S.place(v, -640 * 2 + 60 - i * 9, 36); v.lap = 2; }); for (let i = 0; i < 150; i++) { S.sim(1 / 60); S.live.update(S.player.pos.x, S.player.pos.z - 20, 1 / 60); S.grains.update(1 / 60, S.sleds); }
  const G = S.grains, get = t => { const b = new Uint16Array(N * N * 4); R.readRenderTargetPixels(t, 0, 0, N, N, b); return Float32Array.from(b, H); }, a = get(G.air[G.ai]), was = get(G.air[G.ai ^ 1]), at = (f, i, j, k) => f[(((j + N) % N) * N + (i + N) % N) * 4 + k];
  const div = f => { let s = 0, m = 0, c = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { s += Math.abs(at(f, i + 1, j, 0) - at(f, i - 1, j, 0) + at(f, i, j + 1, 1) - at(f, i, j - 1, 1)); m += Math.hypot(at(f, i, j, 0), at(f, i, j, 1)); c += Math.abs(at(f, i + 1, j, 1) - at(f, i - 1, j, 1) - at(f, i, j + 1, 0) + at(f, i, j - 1, 0)); } return { div: s / m, spin: c / m, speed: m / N / N }; };
  let inRock = 0, out = 0, nan = 0; const w = S.live.u.uWin.value; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i + 0.5 + 128 * Math.floor((w.x - i - 0.5) / 128 + 0.5), z = j + 0.5 + 128 * Math.floor((w.y - j - 0.5) / 128 + 0.5), v = Math.hypot(at(a, i, j, 0), at(a, i, j, 1)); if (!(v < 1e4)) nan++; if (Math.abs(x - S.canyon.midX(z)) > S.canyon.halfW(z) + 3) inRock = Math.max(inRock, v); else out = Math.max(out, v); }
  return { before: div(was), after: div(a), inRock, out, nan, smoke: Array.from(a.filter((_, i) => i % 4 === 3)) };
});
say('every number is a number', r.nan === 0); say('solving the pressure takes squeeze out', r.after.div < r.before.div, `${r.before.div.toFixed(3)} to ${r.after.div.toFixed(3)}`); say('it spins far more than it squeezes', r.after.spin > r.after.div * 4, r.after.spin.toFixed(3)); say('nothing blows inside the rock', r.inRock < r.out * 0.02 && r.out > 5, `${r.inRock.toFixed(2)} against ${r.out.toFixed(1)} m/s`);
if (process.argv[3]) { const m = Math.max(...r.smoke); writeFileSync(process.argv[3], Buffer.concat([Buffer.from('P5 128 128 255\n'), Buffer.from(r.smoke.map(v => 255 * Math.sqrt(v / m)))])); }
if (errors.length) { bad++; console.log('PAGE ERRORS', errors.map(String).slice(0, 3)); } await close(); process.exit(bad ? 1 : 0);
