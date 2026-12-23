// The sun test: bots over it, and pictures of the sun's height.
//   node powder/test/suntest.mjs bots [seconds]  |  shots
import { open, OUT } from './_browser.mjs';
const what = process.argv[2] || 'bots';
const { page: p, errors, close } = await open(what === 'shots' ? { q: process.argv[3] || 'high', query: 'sun=1', width: 960, height: 540, settle: 1500 } : { q: 'low', query: 'sun=1', width: 200, height: 120, settle: 1200 });
p.on('console', m => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 700)); });
if (what === 'bots') {
  const drive = process.argv[3] || 'front';
  console.log(JSON.stringify(await p.evaluate(drive => {
    const g = __pw, T = g.terrain, out = {}; g.debug.chassis(drive); g.state.mode = 'held';
    // gates: the rivals' brain. rift: stays on the canyon floor. steady: rift, never boosts. slow: half throttle.
    for (const bot of ['gates', 'rift', 'steady', 'slow']) {
      const legs = [];
      g.sun.arrived = false;
      for (let leg = 0; leg < 6; leg++) {
        g.debug.start(); g.state.mode = 'held';
        const v = g.player, ctl = {}, S = g.sun; let end = null, t = 0, min = 99, chill = 0;
        while (!end && t < 240) {
          if (bot === 'gates') v.aiControl(1 / 60, g.route.current, ctl);
          else {
            const hub = S.hub, near = v.pos.z - hub.z < 560, z = v.pos.z - 55;
            v.seek(near ? hub.x : T.canyonX(z), near ? hub.z : z, ctl);
            ctl.throttle = bot === 'slow' ? 0.62 : 1; ctl.brake = false; ctl.lean = 0;
            ctl.overdrive = bot === 'rift' && v.heat < 0.85 && !v.tripped && Math.abs(ctl.steer) < 0.35;
          }
          v.update(1 / 60, ctl); t += 1 / 60;
          if (g.route.check(v.pos.x, v.pos.z)) v.heat = 0;
          if (Math.round(t * 60) % 12 === 0) T.update(v.pos.x, v.pos.z);
          v.damage = Math.min(v.damage, 0.9);               // these bots hit walls a person sees; keep the clock the question
          end = S.step(1 / 60); min = Math.min(min, S.deg); chill = Math.max(chill, S.ice);
        }
        legs.push(`${end || 'TIMEOUT'} ${t.toFixed(0)}s end ${S.deg.toFixed(1)} low ${min.toFixed(1)} shade ${S.stats.shade.toFixed(0)}s ice ${chill.toFixed(2)}`);
        if (end !== 'HUB REACHED') break;
      }
      out[bot] = legs;
    } return out;
  }, drive), null, 1));
} else {
  await p.evaluate(() => { __pw.debug.start(); });
  for (const [n, deg, z] of [['a10', 10, -700], ['b6', 6, -1500], ['c3', 3, -1650], ['d1', 1, -2100], ['e-1', -0.6, -2300], ['f-hub', 6, -3950]]) {
    const r = await p.evaluate(([deg, z]) => {
      const g = __pw, S = g.sun, T = g.terrain, v = g.player; g.state.mode = 'race';
      const hub = z < -3800 ? S.hub.x : null, x = hub ?? T.canyonX(z) + (z === -700 ? 95 : 0);
      g.debug.tp(x, z); v.pos.y = T.height(x, z) + 0.9; v.yaw = 0; v.vel.set(0, 0, -36); v.n1 = 0.9; v.damage = 0; v.ice = 0; S.ice = 0;
      T.update(x, z); S.lead = deg * 105; g.debug.snapCamera();
      g.debug.advance(50); S.lead = deg * 105; S.light(); S.sweep(v.pos.x, v.pos.z); g.debug.snapCamera(); g.state.mode = 'paused';
      return { lit: +S.lit.toFixed(2), ice: +S.ice.toFixed(2), y: +v.pos.y.toFixed(1) };
    }, [deg, z]);
    // 'held2' idles; draw one frame of the race view and take it
    await p.evaluate(() => { return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
    await p.screenshot({ path: `${OUT}/sun-${n}.png` }); console.log(n, JSON.stringify(r));
  }
}
if (errors.length) console.log('PAGE ERRORS', errors);
await close();
