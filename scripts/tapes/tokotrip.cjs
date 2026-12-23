// TOKO TRIP on the big screen: the island, the sun going down behind the chair,
// the lanterns and the cave.
//
// Nothing is acted: the island's own clock (window.__tt.debug.setDay) turns the
// evening faster than it does for a visitor, and the lens is walked by hand.

const only = process.env.SHOT && process.env.SHOT.split(',');

const E = (u) => u * u * (3 - 2 * u);
const mix = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);
// eye and target are [x, y, z] in metres; day is [from, to] on the island's clock
const view = (o) => ({
  frames: o.n,
  async setup(p) {
    await p.eval((o) => { __tt.debug.setTide(o.tide ?? 0.2); __tt.debug.setDay(o.day[0]); __see(o.eye[0], o.at[0]); }, o);
    // the sea takes a fresh picture of the sky every two seconds: let it, unseen
    await p.eval(() => { __tt.scene.visible = false; });
    await p.run(2300);
    await p.eval((d) => { __tt.debug.setDay(d); __tt.scene.visible = true; }, o.day[0]);
    await p.run(100);
  },
  async frame(p, i) {
    const u = i / Math.max(1, o.n - 1);
    await p.eval(([e, a, d, still]) => { if (!still) __tt.debug.setDay(d); __see(e, a); }, [mix(o.eye[0], o.eye[1] || o.eye[0], u), mix(o.at[0], o.at[1] || o.at[0], u), o.day[0] + ((o.day[1] ?? o.day[0]) - o.day[0]) * E(u), o.day.length < 2]);
  },
});
const shots = [
  // the island, from a gull's height
  view({ n: 46, day: [0.06], eye: [[9, 4.6, 16.5], [3.2, 2.3, 12]], at: [[0.3, 1, 1], [-0.2, 1.2, 0]] }),
  // from behind the chair: the sun goes down
  view({ n: 60, day: [0.375, 0.445], eye: [[-1.9, 1.15, -2.1], [0.5, 1.5, -2.6]], at: [[1.2, 1.2, 5], [1.1, 1.3, 5]] }),
  // and what is lit after dark
  view({ n: 50, day: [0.55], tide: 0.5, eye: [[12.2, 1.7, 7.4], [18.1, 1.0, 12.7]], at: [[20.4, 1.5, 14.6], [20.6, 1.3, 14.6]] }),
];

module.exports = {
  async ready(p) {
    await p.page.waitForFunction(() => window.__tt, null, { timeout: 90000 });
    await p.page.waitForTimeout(5000);
    await p.eval(() => {
      __tt.renderer.domElement.id = 'isle';
      // put the eye at a height in the world, wherever the ground is under it
      window.__see = (e, a) => {
        const D = __tt.debug, g = __tt.groundHeight(e[0], e[2]) - 0.92, foot = D.standY(e[0], e[2], g + 2) ?? g;
        const dx = a[0] - e[0], dy = a[1] - e[1], dz = a[2] - e[2];
        D.stand(e[0], e[2], Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)), e[1] - foot);
      };
    });
    await p.page.addStyleTag({ content: 'body > *:not(#isle), body > * *:not(#isle) { visibility: hidden !important; } #isle { visibility: visible !important; }' });
  },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 60,
};
