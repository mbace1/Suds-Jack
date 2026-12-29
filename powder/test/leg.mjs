// The endless race: leave a hub, ride past the wrecks, lose a sled, find it
// again older, pull in at the next hub.
//   node powder/test/leg.mjs rules     the sand banks, the jump, the crash, what is remembered, the bays
//   node powder/test/leg.mjs ride [hub] a bot takes a whole leg, hub to hub, with the rivals
import { open, OUT } from './_browser.mjs';
const what = process.argv[2] || 'rules';
const { page: p, base, errors, close } = await open({ width: 480, height: 270, settle: 10 });
let bad = 0; const say = (n, ok, t = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, typeof t === 'string' ? t : JSON.stringify(t)); };
const load = async () => { await p.goto(`${base}/powder/canyon.html?px=0.5&q=low${what === 'rules' ? '&solo=1' : `&hub=${process.argv[3] || 1}`}`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0;
  // no picture: the sums need the sand, not the frame
  window.run = (n, f) => { const S = __sprint; for (let i = 0; i < n; i++) { S.sim(1 / 60); S.live.update(S.player.pos.x, S.player.pos.z - 20, 1 / 60, false); S.grains.em.length = 0; if (f?.(i) === false) return i; } return n; };
  window.go = z => { const S = __sprint, v = S.player; S.pause(true); S.mode = 'race'; v.gx = v.gz = undefined; S.place(v, z, 38); v.lap = Math.floor(-z / 640); v.n1 = 0.9; v.damage = 0; }; }); };
await load();
if (what === 'rules') {
  const r = await p.evaluate(() => {
    const S = __sprint, out = {}, v = S.player; S.lost.write([]); S.play(); const hands = (steer = 0, thr = 1) => { S.input.read = c => { Object.assign(c, { steer, throttle: thr, brake: false, overdrive: false, lean: 0, pan: 0 }); }; };
    out.first = { num: S.run.num, wrecks: S.leg.list.map(w => [w.stage, Math.round(w.z)]) };
    // the bank is sand under the pads, as high as it should be, and goes again
    const at = {}; out.bank = S.leg.list.map(w => { go(w.z + 200); S.auto(true); run(150); let h = 0; go(w.z + 30); S.live.update(v.pos.x, v.pos.z - 20, 1 / 60, false); for (let f = -16; f < 8; f += 0.5) h = Math.max(h, S.live.at(w.x + w.sy * f, w.z - w.cy * f, at).h); return +h.toFixed(2); });
    // straight at the ramp: up and off it
    const leap = () => { const R = S.leg.list.find(w => w.stage === 1); go(R.z + 190); run(2); S.auto(false); hands(); go(R.z + 45); v.pos.x = R.x - R.sy * 45; v.yaw = R.yaw; v.vel.set(R.sy * 42, 0, -R.cy * 42); let air = 0, top = 0; run(150, () => { v.steerT = 0; if (!v.grounded && v.pos.z < R.z + 6) air += 1 / 60; top = Math.max(top, v.pos.y - S.base(v.pos.x, v.pos.z)); }); return { air: +air.toFixed(2), top: +top.toFixed(1), hull: +v.damage.toFixed(2) }; };
    out.jump = leap();
    // straight at the fresh one: it hurts, and you do not go through
    const F = S.leg.list.find(w => w.stage === 0); go(F.z + 40); v.pos.x = F.x - F.sy * 40; v.yaw = F.yaw; v.vel.set(F.sy * 42, 0, -F.cy * 42); v.damage = 0; run(75); out.hit = { hull: +v.damage.toFixed(2), kph: Math.round(v.kph) };
    // and the last of the hull
    go(-1500); run(20); v.damage = 1; const n = run(400, () => S.mode !== 'over'); out.crash = { after: +(n / 60).toFixed(1), card: document.getElementById('card').innerText.split('\n')[0], kept: S.lost.read(), z: Math.round(v.pos.z) };
    const ages = []; for (let i = 0; i < 4; i++) { S.run.fresh = true; S.play(); ages.push(S.leg.list.find(w => w.mine)?.stage); } out.ages = ages; out.num = S.run.num;
    // touch it, and the part it carried is yours
    const L = S.lost.read(); L[0].part = 'cold'; S.lost.write(L); S.run.fresh = true; S.play(); const M = S.leg.list.find(w => w.mine); go(M.z + 160); run(3); go(M.z + 12); v.pos.x = M.x + 4; run(20); out.back = S.run.parts.slice();
    return out;
  });
  say('a new rider is 51, with three wrecks of three ages ahead', r.first.num === 51 && r.first.wrecks.length === 3 && new Set(r.first.wrecks.map(w => w[0])).size === 3, r.first);
  say('each bank is real sand under the runners', r.bank[0] > 0.3 && r.bank[1] > 1.2 && r.bank[2] > 1.7, r.bank);
  say('the ramp throws you, and you land it', r.jump.air > 0.5 && r.jump.top > 2.5 && r.jump.hull < 0.3, r.jump);
  say('hitting a fresh wreck costs a third of the hull, not the run', r.hit.hull > 0.15 && r.hit.hull < 0.75, r.hit);
  say('no hull: it slides, stops, and is written down', /stays out here/.test(r.crash.card) && r.crash.kept.length === 1 && r.crash.after > 1.5 && r.crash.after < 4, r.crash);
  say('it lies there fresh, then a ramp, then a dune', r.ages.join() === '0,1,2,2', r.ages); say('and you come back as somebody else', r.num > 51, String(r.num));
  say('touching yours gives its part back', r.back.includes('cold'), r.back);
  await load(); say('a reload remembers', await p.evaluate(() => __sprint.lost.read().length === 1 && /still out there/.test(document.getElementById('card').innerText)));
  const b = await p.evaluate(() => { const S = __sprint, v = S.player, out = []; for (const u of [-14, 0, 14]) { S.run.fresh = true; S.play(); S.input.read = c => { Object.assign(c, { steer: 0, throttle: 1, brake: false, overdrive: false, lean: 0, pan: 0 }); }; const want = S.leg.offer[u < 0 ? 0 : u > 0 ? 2 : 1]; go(-3185); v.pos.x += u + 4; v.damage = 0.5; run(200, () => S.mode !== 'over'); out.push([want, S.run.hub, S.run.parts.join(), S.run.damage]); } return out; });
  say('each bay gives what its sign says', b.every(([w, h, got, d]) => h === 2 && (w === 'fix' ? d === 0 && !got : got === w && d >= 0.5)) && new Set(b.map(x => x[0])).size === 3, b);
} else {
  const r = await p.evaluate(() => { const S = __sprint; S.pause(true); S.start(); S.tv.on = false; const first = S.order().indexOf(S.player); let slow = 0, stuck = {}, now = {}, worst = 0; const n = run(60 * 170, () => { if (S.mode === 'race' && S.clock > 6) for (const v of S.sleds) if (v.speed >= 12) now[v.num] = 0; else { slow++; worst = Math.max(worst, now[v.num] = (now[v.num] || 0) + 1 / 60); const k = Math.round(v.pos.z / 40) * 40; stuck[k] = (stuck[k] || 0) + 1; } return S.mode !== 'over'; });
    return { secs: +S.clock.toFixed(1), first, last: S.order().indexOf(S.player), slow: +(slow / 60).toFixed(1), worst: +worst.toFixed(1), stuck, hull: S.sleds.map(v => +v.damage.toFixed(2)), wrecks: S.leg.list.map(w => Math.round(w.z)) }; });
  console.log(JSON.stringify(r)); say('the bot reaches the next hub in about a minute and a half', r.secs > 70 && r.secs < 130); say('nobody is stuck anywhere: a bump, and on', r.worst < 3 && r.slow < 10, `longest ${r.worst} s, all six together ${r.slow} s`); const mean = r.hull.reduce((a, h) => a + h) / 6; say('and the six of them come through it', mean < 0.45 && r.hull[0] < 0.9, mean.toFixed(2));
}
if (errors.length) { bad++; console.log('PAGE ERRORS', errors.map(String).slice(0, 4)); }
await close(); process.exit(bad ? 1 : 0);
