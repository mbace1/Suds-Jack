// POWDER: the rocket sleds. Down the canyon with the pack, the lens swinging
// round the chrome cans; a carve on the dunes with the sand coming off it; and
// the rockets lit. The sleds are set down with speed on them and then driven:
// a small driver holds the stick, and the right stick pans the game's own
// camera round the sled the way a player can.
const path = require('node:path');
const VENDOR = process.env.THREE_DIR || path.resolve(__dirname, '../../powder/vendor/three');   // this game fetches three.js from a CDN

const at = process.argv.indexOf('--site'), SITE = at > 0 ? process.argv[at + 1] : path.resolve(__dirname, '../..');
const WAY = require('node:fs').existsSync(path.resolve(SITE, 'powder/js/lang.js'));   // v13 and on: there are arrows to follow

// where: metres off the canyon's middle at z, a heading, a speed, seconds driven before the cut
const put = (p, o) => p.eval((o) => {
  const G = window.__pw, t = G.terrain; if (G.state.mode !== 'race') G.debug.start();
  if (o.clean) t.rocksNear = (x, z, out) => { out.length = 0; return out; }; else delete t.rocksNear;
  G.state.cam = o.cam || 0;
  const x = t.canyonX(o.z) + (o.dx || 0), yaw = (o.yaw || 0) * Math.PI / 180; t.update(x, o.z);
  G.field.forEach((c, i) => {
    const r = i ? (o.pack || [])[i - 1] : [0, 0], cx = r ? x + r[0] : x + 900 + i * 40, cz = o.z - (r ? r[1] : 0);
    c.pos.set(cx, t.height(cx, cz) + 0.7, cz); c.yaw = yaw; c.pitch = c.roll = c.yawRate = c.pitchRate = c.rollRate = 0;
    c.vel.set(Math.sin(yaw) * o.v, 0, -Math.cos(yaw) * o.v); c.n1 = 0.95; c.damage = 0; c.heat = 0; c.hitT = 0;
  });
  if (G.trenches) G.trenches.clear();
  if (o.way != null) { G.route.index = o.way; G.route._built = -1; }
  // the driver: follow the canyon's middle, or a plain list of [from second, steer]
  window.T0 = 0; window.PLAN = o;
  window.OWN ||= G.input.read;
  G.input.read = (c) => {
    const v = G.player, P = window.PLAN, s = window.SEC ?? -1;
    let steer = 0; if (P.steer) for (const [at, k] of P.steer) if (s >= at) steer = k;
    if (P.way != null) { const L = 28 + v.speed * 0.7, e = Math.atan2(G.route.wayX(v.pos.z - L) - v.pos.x, L) - v.yaw; steer = Math.max(-1, Math.min(1, e * 2.2 - v.yawRate * 0.25)); }
    if (P.follow != null) { const L = 26 + v.speed * 0.6, e = Math.atan2(t.canyonX(v.pos.z - L) + P.follow - v.pos.x, L) - v.yaw; steer = Math.max(-1, Math.min(1, e * 2.4 - v.yawRate * 0.25)); }
    const pan = P.pan ? P.pan[0] + (P.pan[1] - P.pan[0]) * Math.max(0, Math.min(1, s / P.panFor)) : 0;
    c.steer = steer; c.throttle = 1; c.brake = false; c.pan = pan; c.lean = P.lean && s >= P.lean ? 1 : 0; c.overdrive = c.lean > 0.45; return c;
  };
  G.state.timer = 60; G.state.pan = o.pan ? o.pan[0] * 1.15 : 0; window.SEC = -1;
  G.debug.snapCamera(); G.debug.advance(Math.round((o.lead ?? 0.8) * 120)); G.state.timer = 60;
}, o);
const zoom = (p, k = 1, y = 60) => p.page.addStyleTag({ content: `#game { transform: scale(${k}); transform-origin: 50% ${y}%; }` });
const shot = (frames, o) => ({
  frames,
  async setup(p) { await zoom(p, o.zoom, o.zy); await put(p, o); await p.run(34); },
  async frame(p, i) {
    await p.eval((s) => { window.SEC = s; window.__pw.state.timer = 60; }, i / 30);
    if (process.env.LOG && i % 8 === 0) console.log(i, await p.eval(() => { const G = window.__pw, c = G.player; return JSON.stringify([c.speed | 0, 'slip', c.slip.toFixed(1), 'off', c.pos.x - G.terrain.canyonX(c.pos.z) | 0, 'z', c.pos.z | 0, 'hit', c.hitT, G.state.mode]); }));
  },
});

const shots = {
  // in the pack on the dunes, everyone's rockets on the sand
  pack: shot(50, { z: -500, dx: 170, v: 42, lead: 0.7, clean: 1, steer: [[-9, 0.2], [0.3, -0.7], [1, 0.8]], pan: [-0.6, -0.25], panFor: 1.5, pack: [[-7, 10], [6, 12], [-2, 25], [8, 4]], zoom: 1.3, zy: 66 }),
  // down off the dunes and in between the canyon's walls, under the bridge
  rift: shot(70, { z: -1590, v: 52, follow: 0, lead: 0.5, pan: [-0.75, 0.12], panFor: 1.7, pack: [[-6, 13], [8, 20], [1, 36], [11, 44]], zoom: 1.22, zy: 78 }),
  // v13: along the arrows, in through the canyon wall, and through the ring at the end of them
  way: shot(56, { z: -1400, dx: 130, yaw: -25, v: 38, way: 2, lead: 0.4, zoom: 1.12, zy: 60 }),
  ring: shot(80, { z: -1700, v: 46, way: 2, lead: 0.4, zoom: 1.12, zy: 60 }),
  // and all of it lit
  boost: shot(46, { z: -500, dx: 170, v: 46, lead: 0.6, clean: 1, lean: 0.1, pan: [-0.85, -0.1], panFor: 1.3, pack: [[-6, 14], [7, 19]], zoom: 1.3, zy: 72 }),
};

module.exports = {
  url: '?q=high',
  async before(page) {
    await page.route('https://cdn.jsdelivr.net/npm/three@*/**', (r) => {
      const u = new URL(r.request().url()).pathname;
      return r.fulfill({ contentType: 'text/javascript', path: u.includes('/examples/jsm/') ? path.join(VENDOR, 'jsm', u.split('/examples/jsm/')[1]) : path.join(VENDOR, 'three.module.min.js') });
    });
  },
  async ready(p) {
    if (process.env.FAST) await p.page.setViewportSize({ width: 480, height: 270 });   // quicker drafts
    await p.page.waitForFunction(() => window.__pw, null, { timeout: 90000 });
    if (process.env.CHASSIS) await p.eval((d) => window.__pw.debug.chassis(d), process.env.CHASSIS);
    await p.hide('.ui, #ui');
    await p.page.waitForTimeout(1500);
  },
  async start(p) { await p.eval(() => window.__pw.debug.start()); await p.run(100); },
  shots: (process.env.SHOT || (WAY ? 'pack,way,ring' : 'pack,rift,boost')).split(',').map((k) => shots[k]),
  still: 82,
};
