// HYPER DAGGER on the arcade's screen: skulls come in and are shot to cubes.
// A small bot looks at the nearest body and holds the trigger; the swarm, the
// hits and the clock are the game's own.
const only = process.env.SHOT && process.env.SHOT.split(',').map(Number);

const load = async (p) => {
  await p.page.waitForFunction(() => window.__hd && window.__hd.player, null, { timeout: 60000 });
  await p.page.waitForTimeout(2500);                        // the skins and voxel models
  await p.hide('#timer, #kills, #clockLabel, #goalCard, #runBar, #objective, #keysCard, #gems, #style, #toast, #combo, #pauseBtn, #crosshair, #threatRing, #msg');
};
const begin = (p, t) => p.eval((t) => {
  let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let q = s; q = Math.imul(q ^ (q >>> 15), q | 1); q ^= q + Math.imul(q ^ (q >>> 7), q | 61); return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
  const d = __hd.debug; d.setOpt('perf', 'high'); d.setOpt('fov', 70); d.startGame(); d.setInvulnerable(true); d.setTime(t); d.addGems(40);
  /** look toward the nearest body in front, k of the way */
  window.look = (k, min = 0) => {
    const P = __hd.player, c = { x: P.feet.x, y: P.feet.y + 1.6, z: P.feet.z };
    let best = null, bd = 1e9;
    for (const e of __hd.enemies) { if (!e.alive) continue; const dx = e.pos.x - c.x, dz = e.pos.z - c.z, D = Math.hypot(dx, dz); let a = Math.atan2(-dx, -dz) - P.yaw; a = Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); const w = D + a * 6; if (D > min && w < bd) { bd = w; best = e; } }
    if (!best) return;
    const dx = best.pos.x - c.x, dy = best.pos.y - c.y, dz = best.pos.z - c.z;
    P.yaw += (((Math.atan2(-dx, -dz) - P.yaw + Math.PI * 5) % (Math.PI * 2)) - Math.PI) * k;
    P.pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - P.pitch) * k; P._sync();
  };
  window.near = () => Math.min(99, ...__hd.enemies.filter((e) => e.alive).map((e) => Math.hypot(e.pos.x - __hd.player.feet.x, e.pos.z - __hd.player.feet.z)));
  window.fire = (on) => { d.inputObj().mouseDown = on; };
}, t);
const log = async (p, i) => { if (process.env.LOG && i % 15 === 0) console.log(i, await p.eval(() => JSON.stringify([__hd.debug.getState(), __hd.enemies.map((e) => [e.type, +e.pos.distanceTo(__hd.player.feet).toFixed(1)]).slice(0, 12)]))); };

// bodies ahead of the player: [kind, metres out, metres to the right, height]
const crowd = (p, list) => p.eval((list) => {
  const P = __hd.player, f = [-Math.sin(P.yaw), -Math.cos(P.yaw)], r = [-f[1], f[0]];
  for (const [kind, out, side, up] of list) {
    __hd.debug['spawn' + kind](); const e = __hd.enemies[__hd.enemies.length - 1];
    (e.group || e).position.set(P.feet.x + f[0] * out + r[0] * side, up, P.feet.z + f[1] * out + r[1] * side);
  }
}, list);
const season = async (p, name) => {
  const u = p.page.url(); if (!u.includes(name)) { await p.page.goto(u.replace(/season=\w+/, 'season=' + name), { waitUntil: 'load' }); await load(p); await p.hold(); }
};
const shot = (name, frames, list, warm, o = {}) => ({
  frames,
  async setup(p) {
    await season(p, name); await begin(p, 60);
    await p.eval(() => __hd.debug.freezeDirector(true));
    await p.run(300); await crowd(p, list); if (o.back) await p.down('KeyS'); await p.run(warm);
  },
  async frame(p, i) {
    await p.eval(([i, k, reach]) => { look(k); fire(near() < reach); }, [i, o.k || 0.12, o.reach || 4.6]);
    if (o.more && o.more[i]) await crowd(p, o.more[i]);
    if (o.back && i === frames - 1) await p.up('KeyS');
    await log(p, i);
  },
});

const shots = [
  shot('ember', 60, [['Skull', 5.5, -1.6, 1.5], ['Skull', 7, 1.4, 1.9], ['Skull', 9.5, -0.4, 1.4], ['Skull', 12, -4, 2.4]], 460, { more: { 14: [['Skull', 8, 1.5, 1.6], ['Skull', 9, -1.5, 2.1], ['Skull', 11, 0, 1.5]], 38: [['Skull', 8, -1.5, 1.6], ['Skull', 10, 1.2, 1.9]] } }),
  shot('inca', 60, [['Skull', 5.5, 1.7, 1.6], ['Skull', 7, -1.4, 1.5], ['Skull', 9.5, 0.6, 2], ['Skull', 12, -4, 2]], 400, { more: { 14: [['Skull', 8, -1.5, 1.6], ['Skull', 9, 1.5, 2.1], ['Skull', 11, 0, 1.5]], 36: [['Skull', 8, 1.5, 1.6], ['Skull', 10, -1.2, 1.9]] } }),
  // the convoy: its own director sends the swarm, because the road moves under it
  {
    frames: 60,
    async setup(p) { await season(p, 'haul'); await begin(p, 30); await p.run(5200); await p.eval(() => { __hd.player.yaw = 0; __hd.player.pitch = 0.04; __hd.player._sync(); }); await crowd(p, [['Skull', 34, -2.5, 3.2], ['Skull', 40, 4, 4]]); await p.eval(() => fire(true)); await p.run(500); },
    async frame(p, i) {
      if (i % 9 === 0) await crowd(p, [['Skull', 34, (i % 2 ? 3 : -2.5), 3.2], ['Skull', 40, (i % 2 ? -4 : 4), 4]]);
      await p.eval(() => { const P = __hd.player; look(0.16, 5); P.yaw = Math.max(-0.42, Math.min(0.42, P.yaw)); P.pitch = Math.max(-0.12, Math.min(0.18, P.pitch)); P._sync(); fire(true); }); await log(p, i);
    },
  },
];

module.exports = {
  url: '?season=ember',
  ready: load,
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 33,
};
