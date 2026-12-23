// FLOWSNOW: carving deep snow at dusk, a grabbed spin off a kicker, and the
// gully by day. The rider is put on the slope with some speed, ridden to the
// spot by the game's own physics, and steered through the input seam. The lens
// is ours: from behind, his own spray covers him in a picture this small.

const install = (p) => p.eval(() => {
  const F = window.__fs, C = F.debug.camera, T = F.terrain, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let yaw = 0; window.lens = null;
  const own = C.updateProjectionMatrix;
  C.updateProjectionMatrix = function () {                      // the last thing the chase camera does
    const L = window.lens, s = F.state;
    if (L && F.mode() === 'play') {
      const want = Math.atan2(s.vx, -s.vz); yaw = L.fresh ? want : yaw + (want - yaw) * 0.05; L.fresh = 0;
      const f = [Math.sin(yaw), -Math.cos(yaw)], r = [-f[1], f[0]];
      const x = s.x + f[0] * L.ahead + r[0] * L.right, z = s.z + f[1] * L.ahead + r[1] * L.right;
      const top = T.height(s.x, s.z) + (s.y - T.height(s.x, s.z)) * 0.8;
      this.position.set(x, Math.max(T.height(x, z) + 0.5, top + L.up), z);
      this.lookAt(s.x - r[0] * (L.off || 0), top + (L.look || 0.8), s.z - r[1] * (L.off || 0)); this.fov = L.fov;
    }
    own.call(this);
  };
  // ride from z to (x1, z1), steering for it
  window.rideIn = (z, x1, z1, v) => {
    F.debug.start(); F.sim.count = 0; const s = F.state, x = x1 + (T.lineX(z) - T.lineX(z1)) * 0.6;
    Object.assign(s, { x, z, y: T.height(x, z), vx: 0, vz: -v, vy: -v * 0.3, speed: v, dist: -z, flow: 0.8 });
    for (let i = 0; i < 90 && s.z > z1; i++) F.debug.step(0.1, { lean: clamp((Math.atan2(x1 - s.x, s.z - z1 + 12) - s.yaw) * 2.5, -1, 1) });
    F.field.update(s.x, s.z); F.field.flush(); if (window.lens) window.lens.fresh = 1;
  };
});
const from = (p, z, x1, z1, v, lens) => p.eval(([z, x1, z1, v, lens]) => { window.lens = lens; rideIn(z, x1, z1, v); }, [z, x1, z1, v, lens]);
const ride = (p, inp) => p.eval((i) => { window.__fs.debug.setInput(i); const s = window.__fs.state; return { z: s.z, x: s.x, air: s.grounded ? 0 : s.air, spin: s.spin, v: s.speed, tumble: s.tumble, sink: s.sink }; }, inp);
const say = (i, s) => process.env.LOG && i % 9 === 0 && console.log(i, Object.entries(s).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  '));

const shots = {
  carve: {
    frames: 60,
    setup: (p) => from(p, -2020, -66, -2090, 17, { ahead: 6, right: 2.6, up: 0.7, fov: 34, look: 0.95 }),
    async frame(p, i) { say(i, await ride(p, { lean: i < 22 ? 1 : i < 46 ? -1 : 1 })); },
  },
  kicker: {
    frames: 54,
    async setup(p) { await from(p, -1790, -78, -1868, 18, { ahead: 4, right: 6, up: 0.3, fov: 33, look: 0.9 }); this.up = 0; this.last = {}; },
    async frame(p, i) {
      const s = await ride(p, this.last); say(i, s);
      this.last = s.air ? { lean: Math.abs(s.spin) < 5.6 ? 1 : 0, grab: s.air > 0.2 } : { jump: !this.up && s.z < -1877.5, lean: this.up ? -0.5 : 0 };
      if (s.air) this.up = 1;
    },
  },
  day: {
    frames: 54,
    setup: (p) => from(p, -980, 92, -1050, 20, { ahead: 5.5, right: -3.5, up: 0.7, fov: 35, look: 0.9 }),
    async frame(p, i) { say(i, await ride(p, { lean: i < 18 ? -1 : i < 40 ? 1 : -1 })); },
  },
};

module.exports = {
  async ready(p) {
    if (process.env.FAST) await p.page.setViewportSize({ width: 480, height: 270 });   // quicker drafts
    await p.page.waitForFunction(() => window.__fs, null, { timeout: 60000 });
    await p.hide('.ui');
    await install(p);
  },
  async start(p) { await p.eval(() => window.__fs.debug.start()); await p.run(700); },
  shots: (process.env.SHOT || 'carve,kicker,day').split(',').map((k) => shots[k]),
  still: 39,
};
