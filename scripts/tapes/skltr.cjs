// SKLTR: the first pack, then the boss and the wasps a minute later. The run
// is really played from the start by a small autopilot (turn to the nearest
// enemy, strafe, dash, jump), but the waits are played without drawing, so
// they go by quickly. He cannot die on the way there.

const { cdn } = require('./powder.cjs');

const install = async (p) => {
  await p.eval(async () => {
    let s = 11; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const base = document.baseURI;
    const { Enemy } = await import(new URL('js/enemy.js?v=12', base).href), { Player } = await import(new URL('js/player.js?v=12', base).href);
    const B = window.__bot = { foes: new Set(), t: 0, side: 1, blind: false };
    const eu = Enemy.prototype.update; Enemy.prototype.update = function (...a) { B.foes.add(this); return eu.apply(this, a); };
    const pu = Player.prototype.update; Player.prototype.update = function (dt, input, ...a) { B.me = this; B.input = input; return pu.call(this, dt, input, ...a); };
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const o = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (!B.blind) return o.apply(this, a); };
    }
    B.think = (dt, o = {}) => {
      const me = B.me, inp = B.input; if (!me) return;
      B.t += dt; me.hp = me.maxHp;
      let best = null, bd = 1e9, near = 0;
      for (const e of B.foes) { if (!e.alive) { B.foes.delete(e); continue; } const d = Math.hypot(e.x - me.x, e.z - me.z); if (d < 14) near++; const w = d - (e === B.aim ? 5 : 0) - (e.boss ? (o.boss || 0) : 0); if (w < bd) { bd = w; best = e; } }
      B.aim = best; B.near = near; B.dist = bd;
      if (best) {
        const dx = best.x - me.x, dz = best.z - me.z, d = Math.hypot(dx, dz) || 1;
        let e = Math.atan2(-dx, -dz) - inp.yaw; e = Math.atan2(Math.sin(e), Math.cos(e));
        inp.yaw += Math.max(-3.2 * dt, Math.min(3.2 * dt, e * 8 * dt));
        const up = Math.max(-0.35, Math.min(0.5, Math.atan2(best.y - me.y - 1.2, d))); inp.pitch += (up - 0.05 - inp.pitch) * Math.min(1, 5 * dt);
        inp._mouseDown = !B.hold && Math.abs(e) < 0.35; me.autoAim = !B.hold; if (B.hold) me.fireT = 0.2;
        if (B.t > 1.6) { B.t = 0; B.side = -B.side; }
        const home = Math.hypot(me.x, me.z) > 30;
        inp.keys.KeyW = d > 9 || home; inp.keys.KeyS = d < (best.boss ? 7 : 4) && !home; inp.keys.KeyD = B.side > 0; inp.keys.KeyA = B.side < 0; inp.keys.ShiftLeft = true;
      }
      if (o.dash) inp.onDashKey(); if (o.jump) inp.onTap();
    };
    B.info = () => JSON.stringify({ near: B.near, n: B.foes.size, d: B.dist | 0, x: B.me.x | 0, y: +B.me.y.toFixed(1), z: B.me.z | 0, adr: B.me.adr, card: (window._skltrEncounter() || {}).card, i: (window._skltrEncounter() || {}).index, t: performance.now() / 1000 | 0, kinds: [...B.foes].map((e) => e.type).join() });
  });
};
// play on without drawing until the picture asked for is there: which pack, how many of them close, and in plain sight
const forward = (p, want) => p.eval((q) => {
  const B = window.__bot, clear = window._skltrBVH96.lineClear; B.blind = true;
  let t = 0, held = 0;
  for (; t < 110; t += 0.04) {
    const E = window._skltrEncounter(), there = E.card >= q.card; B.hold = there && held < (q.gather || 0); if (there) held += 0.04;
    B.think(0.04, { boss: q.boss, dash: Math.random() < 0.02, jump: Math.random() < 0.02 }); window.__tape.step(40);
    if (!there || !B.aim) continue;
    const me = B.me, y = B.input.yaw, fx = -Math.sin(y), fz = -Math.cos(y); let seen = 0;
    for (const e of B.foes) { if (!e.alive) continue; const x = e.x - me.x, z = e.z - me.z, d = Math.hypot(x, z); if (d < 22 && d > (e.boss ? 6 : 2.5) && (fx * x + fz * z) / d > 0.8 && clear(me.x, me.y + 1.5, me.z, e.x, e.y + 0.8, e.z, 1)) seen += e.boss ? 3 : 1; }
    const room = clear(me.x, me.y + 2, me.z, me.x - fx * 7, me.y + 3, me.z - fz * 7, 0) && clear(me.x, me.y + 1.5, me.z, me.x + fx * 14, me.y + 1.5, me.z + fz * 14, 0);
    if (room && me.y > -0.5 && seen >= (held > 14 ? 1 : q.seen)) break;                         // after a while, take what there is
  }
  B.blind = B.hold = false; return `${t.toFixed(0)} s  ` + B.info();
}, want).then((s) => process.env.LOG && console.log(s));
const play = (p, o) => p.eval((o) => { window.__bot.think(1 / 30, o); return window.__bot.info(); }, o || {});
// skip: play this many pictures off camera first
const shot = (frames, want, act, skip = 0) => ({
  frames,
  async setup(p) { await forward(p, want); for (let i = 0; i < skip; i++) { await play(p, { boss: want.boss, ...act(i) }); await p.run(1000 / 30); } },
  async frame(p, i) { i += skip; const s = await play(p, { boss: want.boss, ...act(i) }); if (process.env.LOG && i % 9 === 0) console.log(i, s); },
});

const shots = {
  hounds: shot(48, { card: 0, gather: 2.2, seen: 2 }, (i) => ({ dash: i === 24, jump: i === 12 })),     // the first pack, in the blue yard
  boss: shot(48, { card: 6, boss: 60, seen: 3 }, (i) => ({ dash: i === 40, jump: i === 16 || i === 26 || i === 58 }), 26),
  wasps: shot(54, { card: 7, boss: 4, gather: 1.5, seen: 2 }, (i) => ({ jump: i === 6 || i === 16, dash: i === 34 })),
};

module.exports = {
  async ready(p) {
    await cdn(p);
    if (process.env.FAST) await p.page.setViewportSize({ width: 480, height: 270 });   // quicker drafts
    await p.hide('body > div, #canvas-ui, .arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
    await p.page.addStyleTag({ content: '#canvas-game { transform: scale(1.45); transform-origin: 46% 58%; }' });
    await p.page.waitForTimeout(3000);
    await install(p);
  },
  async start(p) { await p.press('Enter', 60); await p.run(200); },
  shots: (process.env.SHOT || 'hounds,boss,wasps').split(',').map((k) => shots[k]),
  still: 66,
};
