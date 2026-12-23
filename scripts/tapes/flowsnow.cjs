// FLOWSNOW: down the mountain through the lanterns, dusk and then day. The
// game's own camera and its own physics; a small rider steers for the next
// light. Between the cuts he is set further down the hill.
const install = (p) => p.eval(() => {
  const F = window.__fs, T = F.terrain;
  window.ride = () => { const s = F.state, A = F.lights.aim(s), want = A ? Math.atan2(A.x - s.x, s.z - A.z) : Math.atan2(T.lineX(s.z - 14) - s.x, 14); F.debug.setInput({ lean: Math.max(-1, Math.min(1, (want - s.yaw) * 2.2)) }); return [s.z | 0, s.speed * 3.6 | 0, F.lights.taken, s.tumble ? 'FELL' : ''].join(' '); };
  window.from = (d, lead) => {
    F.debug.start(); const s = F.state;
    if (d) { s.z = -d; s.x = T.lineX(-d); s.y = T.height(s.x, s.z); s.vz = -18; s.dist = d; F.debug.flush(); }
    for (let i = 0; i < lead * 30; i++) { window.ride(); window.__tape.step(1000 / 30); }
  };
});
const cut = (d, lead, frames) => ({ frames, setup: (p) => p.eval(([d, lead]) => window.from(d, lead), [d, lead]), async frame(p, i) { const s = await p.eval(() => window.ride()); if (process.env.LOG && i % 9 === 0) console.log(i, s); } });
const CUTS = (process.env.CUTS || '0:2.7:112,900:3:58').split(',').map((c) => c.split(':').map(Number));

module.exports = {
  async ready(p) {
    await p.page.waitForFunction(() => window.__fs, null, { timeout: 60000 });
    await p.hide('.ui, .arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
    await install(p);
  },
  async start(p) { await p.eval(() => window.__fs.debug.start()); },
  shots: CUTS.map((c) => cut(...c)),
  still: 104,
};
