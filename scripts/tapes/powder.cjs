// POWDER: the way in through the canyon wall, the pack on the dunes, and the
// ring at the end of the arrows. The car is set down with some speed and then driven on a pad:
// left stick, trigger, and the right stick that pans the camera and leans.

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

// follow the arrows on the sand, from beside gate g
const follow = (g, dx, z, yaw, v, frames, lead = 0.4) => ({
  frames,
  setup: async (p) => {
    await zoom(p, 1.12, 60); await p.pad({ axes: [0, 0, 0, 0], rt: 0 });
    await p.eval(() => { const G = window.__pw, I = G.input; window.own ||= I.read; I.read = (c) => { const v = G.player, L = 28 + v.speed * 0.7, e = Math.atan2(G.route.wayX(v.pos.z - L) - v.pos.x, L) - v.yaw; c.steer = Math.max(-1, Math.min(1, e * 2.2 - v.yawRate * 0.25)); c.throttle = 0.95; c.brake = false; c.overdrive = false; c.lean = 0; c.pan = 0; }; if (G.state.mode !== 'race') G.debug.start(); });
    await p.eval((g) => { const G = window.__pw; G.route.index = g; G.route._built = -1; }, g);
    await put(p, z, dx, yaw * Math.PI / 180, v, lead, { axes: [0, 0, 0, 0], rt: 0 });
  },
  frame: (p, i) => say(p, i),
});
const shots = {
  way: follow(2, 130, -1400, -25, 38, 64),
  ring: follow(2, 0, -1700, 0, 46, 96),
  pack: {
    frames: 57,
    setup: async (p) => { await zoom(p, 1.25, 64); await p.eval(() => { if (window.own) window.__pw.input.read = window.own; }); await put(p, -500, 170, 0, 40, 0.8, drive(0.2, -0.5), [[-7, 12], [6, 16], [-2, 27], [9, 6]]); },
    frame: async (p, i) => { await p.pad(i < 30 ? drive(-0.5, -0.5) : drive(0.8, -0.3)); await say(p, i); },
  },
};

module.exports = {
  url: '?q=high',
  async ready(p) {
    if (process.env.FAST) await p.page.setViewportSize({ width: 480, height: 270 });   // quicker drafts
    await p.page.waitForFunction(() => window.__pw, null, { timeout: 90000 });
    await p.hide('.ui, #ui, .arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
    await p.page.waitForTimeout(1500);
  },
  async start(p) { await p.eval(() => window.__pw.debug.start()); await p.run(100); },
  shots: (process.env.SHOT || 'way,ring').split(',').map((k) => shots[k]),
  still: 110,
};
