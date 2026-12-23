// POWDER: a hard carve down the canyon floor, the pack on the dunes, and a
// boosted slide. The car is set down with some speed and then driven on a pad:
// left stick, trigger, and the right stick that pans the camera and leans.
//
// The page takes three.js from a CDN. Where that is out of reach, the same
// version is served from any folder on NODE_PATH that holds it
// (npm i three@0.167.0 three-mesh-bvh@0.9.14).

const fs = require('node:fs'), path = require('node:path');
async function cdn(p) {
  const dirs = (process.env.NODE_PATH || '').split(':').filter(Boolean);
  await p.page.route('https://cdn.jsdelivr.net/npm/**', (r) => {
    const f = new URL(r.request().url()).pathname.replace(/^\/npm\//, '').replace(/@[\d.]+\//, '/');
    const hit = dirs.map((d) => path.join(d, f)).find((q) => fs.existsSync(q));
    return hit ? r.fulfill({ path: hit, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : r.continue();
  });
  await p.page.reload({ waitUntil: 'load' });
}

// dx is metres to the side of the canyon's middle, lead is seconds driven before the cut
const put = async (p, z, dx, yaw, v, lead, pad, rivals = []) => {
  await p.pad(pad); await p.run(34);
  await p.eval(([z, dx, yaw, v, lead, rivals]) => {
    const G = window.__pw, t = G.terrain; if (G.state.mode !== 'race') G.debug.start();
    const set = (c, x, z, k) => { c.pos.set(x, t.height(x, z) + 0.7, z); c.yaw = yaw; c.vel.set(Math.sin(yaw) * v * k, 0, -Math.cos(yaw) * v * k); c.n1 = 0.95; c.damage = 0; c.heat = 0; };
    const x = t.canyonX(z) + dx; t.update(x, z);
    G.field.forEach((c, i) => { const r = i ? rivals[i - 1] : [0, 0]; set(c, x + (r ? r[0] : 900 + i * 40), z - (r ? r[1] : 0), 1); });
    G.state.timer = 60; G.state.pan = 0; G.debug.snapCamera(); G.debug.advance(Math.round(lead * 120));
  }, [z, dx, yaw, v, lead, rivals]);
};
const drive = (steer, pan = 0, lean = 0, gas = 1) => ({ axes: [steer, 0, pan, lean], rt: gas });
const zoom = (p, k, y) => p.page.addStyleTag({ content: `#game { transform: scale(${k}); transform-origin: 50% ${y}%; }` });
const say = async (p, i) => process.env.LOG && i % 6 === 0 && console.log(i, await p.eval(() => { const c = window.__pw.player; return JSON.stringify([c.speed | 0, c.slip.toFixed(1), c.yaw.toFixed(2), c.sink.toFixed(2), c.grounded, c.pos.x - window.__pw.terrain.canyonX(c.pos.z) | 0, c.pos.z | 0, window.__pw.state.mode]); }));

const shots = {
  rift: {
    frames: 60,
    setup: async (p) => { await zoom(p, 1.25, 64); await put(p, -1150, 0, 0, 42, 0.9, drive(-0.6, 0.45)); },
    frame: async (p, i) => { await p.pad(i < 26 ? drive(0.9, 0.45) : drive(-0.9, 0.2)); await say(p, i); },
  },
  pack: {
    frames: 57,
    setup: async (p) => { await zoom(p, 1.25, 64); await put(p, -500, 170, 0, 40, 0.8, drive(0.2, -0.5), [[-7, 12], [6, 16], [-2, 27], [9, 6]]); },
    frame: async (p, i) => { await p.pad(i < 30 ? drive(-0.5, -0.5) : drive(0.8, -0.3)); await say(p, i); },
  },
  slide: {
    frames: 48,
    setup: async (p) => { await zoom(p, 1.25, 64); await put(p, -1500, -150, 0, 48, 0.7, drive(0.9, 1)); },
    frame: async (p, i) => { await p.pad(i < 22 ? drive(1, 1, i > 3 ? 1 : 0) : drive(-0.9, 0.7, i > 24 ? 1 : 0)); await say(p, i); },
  },
};

module.exports = {
  cdn,
  url: '?q=high',
  async ready(p) {
    await cdn(p);
    if (process.env.FAST) await p.page.setViewportSize({ width: 480, height: 270 });   // quicker drafts
    await p.page.waitForFunction(() => window.__pw, null, { timeout: 90000 });
    await p.hide('.ui, #ui, .arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
    await p.page.waitForTimeout(1500);
  },
  async start(p) { await p.eval(() => window.__pw.debug.start()); await p.run(100); },
  shots: (process.env.SHOT || 'rift,pack,slide').split(',').map((k) => shots[k]),
  still: 33,
};
