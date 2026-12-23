// EERI on the big screen: the stomp, the digger, the night shift, the grove.
//
// The kid is driven by the game's own named inputs (window.__eeri.debug.press).
// Each shot opens its level, stands him just before the moment and lets go.
// The lens is the game's camera pulled in, so he reads at cover size.

const only = process.env.SHOT && process.env.SHOT.split(',');

// go to level n and stand at (x, y); `zoom` is on top of the game's framing
const DRAFT = process.argv.includes('--draft');
const blind = (p, on) => p.eval((v) => { __eeri.scene.visible = !v; }, on);   // nothing is drawn while a shot is being set up
const open = (o) => async (p) => {
  await blind(p, true);
  await p.eval((o) => { const E = __eeri; if (E.site() !== o.site) E.debug.goSite(o.site); }, o);
  for (let i = 0; i < 40; i++) { await p.run(200); await p.page.waitForTimeout(60); if (await p.eval((n) => __eeri.site() === n && !__eeri.debug.transitioning(), o.site)) break; }
  await p.eval((o) => {
    const E = __eeri, c = E.camera;
    for (const k of ['left', 'right', 'up', 'down', 'jump', 'action']) E.debug.release(k);
    E.debug.setPos(o.x, o.y ?? 5);
    E.debug.invincible(true);
    c.zoom = o.zoom; c.updateProjectionMatrix();
    // a level lens beside him: `dx` ahead of him, the ground low in the frame
    const look = Object.getPrototypeOf(c).lookAt, half = 6.6 / o.zoom;
    c.lookAt = function () {
      const q = E.mode() === 'foot' ? E.player : E.exc, x = q.x + o.dx, y = 4 + half * (o.low ?? 0.55) + Math.max(0, q.y - 4) * 0.45;
      this.position.set(x, y, 31); look.call(this, x, y, 0);
    };
  }, o);
  if (o.ride) {   // into the cab, and the machine up to its job
    await p.eval(() => { const E = __eeri; E.debug.tame(); E.debug.setPos(E.exc.x, 4); });
    await p.run(300);
    await p.eval(() => __eeri.debug.press('action')); await p.run(100); await p.eval(() => __eeri.debug.release('action'));
    for (let i = 0; i < 30 && await p.eval(() => __eeri.mode()) !== 'riding'; i++) await p.run(200);
    await p.eval((x) => { __eeri.exc.x = x; }, o.ride);
  }
  await p.run(o.settle ?? 1500);
  if (o.go) await p.eval((k) => k.forEach((n) => __eeri.debug.press(n)), o.go);
  if (o.lead) await p.run(o.lead);
  if (o.at) { await p.eval((x) => __eeri.debug.setPos(x, 4), o.at); await p.run(100); }   // on his mark, already running
  await blind(p, false);
};
// keys by frame: { 10: ['+jump'], 20: ['-jump'] }
let n = 0;
const keys = (map) => async (p, i) => {
  if (DRAFT) await blind(p, n++ % 3 !== 0);   // a draft keeps every third frame
  if (map[i]) await p.eval((l) => l.forEach((k) => __eeri.debug[k[0] === '+' ? 'press' : 'release'](k.slice(1))), map[i]);
};

const shots = [
  // the stomp, and the bounce it gives
  { frames: 42, setup: open({ site: 0, x: 11, zoom: 2.4, dx: 1.5, go: ['right'], lead: 520 }), frame: keys({ 2: ['+jump'], 14: ['-jump'] }) },
  // in the cab, digging the bank out of the way
  { frames: 40, setup: open({ site: 0, x: 60, zoom: 1.9, dx: 2.5, ride: 81, settle: 2500, go: ['down'], lead: 300 }), frame: keys({}) },
  // the night shift
  { frames: 40, setup: open({ site: 9, x: 42, at: 53.2, settle: 2700, zoom: 2.4, dx: 1.5, go: ['right'], lead: 300 }), frame: keys({ 3: ['+jump'], 15: ['-jump'] }) },
  // the grove: off the springy ground and over the roots
  { frames: 46, setup: open({ site: 6, x: 12.2, zoom: 2, dx: 1.3, go: ['right', 'jump'], lead: 300 }), frame: keys({ 8: ['-jump'] }) },
];

module.exports = {
  url: '?skip',
  async ready(p) {
    await p.page.waitForFunction(() => window.__eeri && __eeri.player.grounded, null, { timeout: 80000 });
    await p.page.waitForTimeout(1500);
    await p.hide('#hud, #hint, #pad, #touch, #banner');
  },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 53,
};
