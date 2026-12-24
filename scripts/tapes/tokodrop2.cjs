// TOKO DROP 2.0 on the TV: three worlds. A giant bursts, a cube is shot to pieces, a dash goes through a crowd.
//
// Played through the game's own seam (window.__toko): `capPlay(think, seed)`
// hands the pad to a player of our own on a fixed seed, as the game's clip
// scripts do, and `start(mode, { resume })` opens a run at a later world.
// in the page: a player who weaves, shoots the nearest gel, and dashes at the
// thickest line of them (or, on the frames in `dash`, whether or not it is thick)
function player() {
  const d = window.__toko;
  window.__film = {
    dash: [], n: 0, want: null, log: [],
    think(w) {
      const F = window.__film, h = w.hero, gels = w.gels.filter((g) => g.alive && g.state === 'active');
      w.pk.bounty = { arm: false, id: null, t: 0 };   // no BOUNTY tag: words over the floor are noise at this size
      const near = gels.slice().sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - a.r - (Math.hypot(b.x - h.x, b.z - h.z) - b.r));
      const aimAt = near[0], want = F.want ?? { x: 0, z: 0 };
      let best = null, bs = -1e9;
      for (let i = 0; i < 17; i++) {
        const a = i / 16 * Math.PI * 2, k = i === 16 ? 0 : 1, mx = Math.cos(a) * k, mz = Math.sin(a) * k;
        let s = 0;
        for (const t of [0.08, 0.18, 0.32, 0.5]) {
          const x = h.x + mx * 9 * t, z = h.z + mz * 9 * t;
          for (const b of w.bullets) if (!b.hero && !b.dead) { const q = Math.hypot(b.x + b.vx * t - x, b.z + b.vz * t - z); if (q < 1.3) s -= (1.3 - q) * 14; }
          for (const g of gels) { const q = Math.hypot(g.x - x, g.z - z) - g.r; if (q < 2.2) s -= (2.2 - q) * 7; }
          s -= Math.max(0, Math.abs(x) - w.hx + 1.5) * 8 + Math.max(0, Math.abs(z) - w.hz + 1.5) * 8;
        }
        s -= Math.hypot(h.x + mx * 3 - want.x, h.z + mz * 3 - want.z) * 0.9;
        if (F.last) s += (mx * F.last[0] + mz * F.last[1]) * 1.2;
        if (s > bs) { bs = s; best = [mx, mz]; }
      }
      F.last = best;
      let [mx, mz] = best, dash = false;
      // from each frame in `dash` on: the first good line, or whatever there is 14 frames later
      if (F.n >= F.dash[0] && !(h.dash > 0) && !(h.dashCd > 0)) {
        let bc = -1, bx = 0, bz = 0;
        for (let i = 0; i < 48; i++) {
          const a = i / 48 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), ex = h.x + x * 5.2, ez = h.z + z * 5.2;
          let c = Math.abs(ex) > w.hx - 1 || Math.abs(ez) > w.hz - 1 ? -2 : 0;
          for (const g of gels) { const u = (g.x - h.x) * x + (g.z - h.z) * z, v = Math.abs((g.z - h.z) * x - (g.x - h.x) * z); if (u > 0 && u < 5.4 && v < g.r + 0.5) c++; }
          if (c > bc) { bc = c; bx = x; bz = z; }
        }
        if (bc >= 3 || F.n >= F.dash[0] + 14) { mx = bx; mz = bz; dash = true; F.log.push(`dash@${F.n} through ${bc}`); F.dash.shift(); F.quiet = false; }
      }
      if (F.hits !== undefined && w.hits > F.hits) F.log.push(`HIT@${F.n}`);
      F.hits = w.hits; F.n++;
      const ax = aimAt ? aimAt.x - h.x : 1, az = aimAt ? aimAt.z - h.z : 0, l = Math.hypot(ax, az) || 1;
      return { mx, mz, ax: ax / l, az: az / l, aim: true, fire: !F.quiet, dash };
    },
  };
}

// open a run at a world and let its crowd gather with the gun quiet
const open = (o) => async (p) => {
  const r = await p.eval((o) => {
    const d = window.__toko, F = window.__film;
    d.capPlay(F.think, o.seed);
    d.camera.zoom = 1; d.camera.clearViewOffset();   // as the game left it: start() fits its view to the camera it finds
    d.start(o.mode ?? 'arcade', { resume: { world: o.world, lives: 3, score: 41200, weapon: o.gun ? { fam: o.gun, level: o.level ?? 2 } : null, dashLevel: 2, heat: 3 } });
    const w = d.world, h = w.hero;
    if (o.boss) d.bossWave();
    else if (o.wave) { w.dir.wave = o.wave - 1; w.dir.gapT = 1e-9; }
    h.grace = 1e9; h.fireCd = 1e9;
    d.advance(o.gather);
    if (o.at) { h.x = h.px = o.at[0]; h.z = h.pz = o.at[1]; }
    const B = o.near && w.gels.find((g) => g.isBoss);
    if (B) { h.x = h.px = B.x + o.near[0]; h.z = h.pz = B.z + o.near[1]; }
    h.fireCd = 0; h.grace = o.grace ?? 0;
    Object.assign(F, { n: 0, dash: [...(o.dash ?? [])], want: o.want ? { x: o.want[0], z: o.want[1] } : null, last: null, log: [], hits: undefined, quiet: !!o.hush });
    // closer than a run is played from, and the hero right of the middle: the launcher's words are on the left
    d.camera.zoom = o.zoom ?? 1.35;
    d.camera.setViewOffset(innerWidth, innerHeight, -(o.right ?? 90), -(o.down ?? 0), innerWidth, innerHeight);
    return [w.wave, w.gels.map((g) => `${g.kind}${g.isBoss ? '*' + g.hp : ''}`).join(' '), w.over];
  }, o);
  console.log(`world ${o.world}:`, JSON.stringify(r));
  await p.run(o.pre ?? 100);
};
const tell = (n) => async (p, i) => { if (i === n - 1) console.log(await p.eval(() => { const w = __toko.world; return JSON.stringify({ log: __film.log, left: w.gels.map((g) => g.kind + (g.isBoss ? g.hp : '')).join(' '), kills: w.kills, state: __toko.state }); })); };

// One big jelly, close: the gun digs holes in it from the side, and it comes apart.
const carve = (n, o) => ({ frames: n, async setup(p) {
  await open({ gather: 5, gun: 'spread', near: null, grace: 9, dash: [], pre: 0, zoom: 2, right: 0, hush: 1, ...o })(p);
  console.log(await p.eval((o) => {
    const d = window.__toko, F = window.__film, w = d.world, h = w.hero, big = w.gels.filter((g) => g.kind === o.kind).sort((a, b) => b.r - a.r)[0];
    if (!big) throw new Error('no ' + o.kind);
    F.n = 0; F.big = big; h.x = h.px = big.x + o.from[0]; h.z = h.pz = big.z + o.from[1]; h.fireCd = 0;
    F.think = (w) => {
      const h = w.hero, n = F.n++, b = big.alive ? big : null; w.pk.bounty = { arm: false, id: null, t: 0 };
      if (b) F.at = [b.x, b.z]; else F.gone ??= n;
      const dx = F.at[0] - h.x, dz = F.at[1] - h.z, l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l, k = l > o.stand + 0.2 ? 0.8 : l < o.stand - 0.2 ? -0.8 : 0, turn = o.turn ?? 0.45;
      const dash = !!b && n === o.dashAt;
      return dash ? { mx: x, mz: z, ax: x, az: z, aim: true, fire: false, dash: true } : { mx: x * k - z * turn, mz: z * k + x * turn, ax: x, az: z, aim: true, fire: !!b && n > 1, dash: false };
    };
    d.capPlay(F.think);
    return big.kind + ' r ' + big.r.toFixed(2) + ' hp ' + big.hp + ' at ' + big.x.toFixed(1) + ',' + big.z.toFixed(1) + ' of ' + w.gels.map((g) => g.kind).join(' ');
  }, o));
  await p.run(o.warm ?? 100);
}, async frame(p, i) { if (i === n - 1) console.log(await p.eval(() => 'gone at ' + window.__film.gone + ' hp ' + window.__film.big.hp)); } });
const shots = [
  carve(62, { world: 5, wave: 36, seed: 2, kind: 'splitta', from: [-3.6, 1.6], stand: 3.6, zoom: 2.2, right: -80, down: 20 }),
  carve(58, { world: 1, wave: 2, seed: 17, gun: null, kind: 'yela', from: [-2.5, 0.9], stand: 2.7, turn: 0.3, zoom: 2.8, right: -60, down: 110 }),
  { frames: 62, setup: open({ world: 7, wave: 51, seed: 48, gather: 16, gun: 'spread', hush: 1, grace: 2.3, want: [2, 0], dash: [12, 40], zoom: 1.6 }), frame: tell(62) },
];

module.exports = {
  url: '?nointro',
  async ready(p) { await p.page.waitForFunction(() => window.__toko?.ready, null, { timeout: 60000 }); },
  async start(p) {
    await p.hide('#hud, #hudr, #scorebox, #pausebtn, #banner, #card, #ver, #backend, #sticks');
    await p.eval(() => localStorage.setItem('toko2.gateUsed', '1'));   // no DASH THROUGH! tag
    await p.eval(player);
  },
  shots: process.env.SHOT ? process.env.SHOT.split(',').map((k) => shots[k]) : shots,
  still: 10,   // the giant coming apart, the hero beside it
};
