// TOKO DROP on the arcade's screen: the gels come in from every side, the
// little one backs off firing, dashes through them and shoots its way out.
// The waves, the enemies and the bullets are the game's own; the two sticks are
// a fake pad held by a small bot. A few lines are appended to main.js as it is
// served (nothing on disk changes): they start the run on a later wave and sit
// the lens nearer than the whole-arena view, which is too far for a small screen.
const only = process.env.SHOT && process.env.SHOT.split(',').map(Number);

const SEAM = `
{ const real = renderer.render.bind(renderer), fwd = new THREE.Vector3(), foc = new THREE.Vector3(), keep = new THREE.Vector3(); let blind = false;
  const T = window.T = {
    get enemies() { return enemies; }, get player() { return player; }, get bullets() { return bullets; }, dist: 15, lead: 0.3, t: 0,
    hush(on) { blind = on; }, snap() { this.f = null; },
    /** a run on this wave, in this mode */
    wave(n, mode) { cabinetSel = mode === 'rush' ? 'rush' : 'none'; meleeOnlyMode = mode === 'melee'; startGame(); for (const e of enemies) { e.alive = false; e.removeFrom(scene); } enemies = []; pendingSpawns = []; wave = n - 1; spawnWave(); player.hit = () => {}; roomFadeT = 0; },
    put(kind, x, z) { const e = new Enemy(scene, EnemyType[kind], x, z, 1, 1); enemies.push(e); return e; },
    clear() { for (const e of enemies) { e.alive = false; e.removeFrom(scene); } enemies = []; bullets.clear(); },
    pend() { pendingSpawns = []; }, reseed(n) { window.__reseed(n); }, weapon(m) { player._weaponMode = m; },
  };
  renderer.render = (s, c) => {
    if (blind) return;
    if (c !== camera || !T.dist || gameState !== 'playing') return real(s, c);
    // the game's own angle, closer, on the player and a little toward the crowd
    let x = 0, z = 0, w = 0; for (const e of enemies) if (e.alive) { const d = Math.hypot(e.position.x - player.position.x, e.position.z - player.position.z), k = 1 / (1 + d * d * 0.02); x += (e.position.x - player.position.x) * k; z += (e.position.z - player.position.z) * k; w += k; }
    foc.set(player.position.x + (w ? x / w * T.lead : 0), 0.5, player.position.z + (w ? z / w * T.lead : 0));
    if (!T.f) T.f = foc.clone(); T.f.lerp(foc, 0.09);
    keep.copy(camera.position); camera.getWorldDirection(fwd); camera.position.copy(T.f).addScaledVector(fwd, -T.dist);
    camera.updateMatrixWorld(); real(s, c); camera.position.copy(keep); camera.updateMatrixWorld();
  };
}`;

const bot = (p, o = {}) => p.eval((o) => {
  const P = T.player.position, live = T.enemies.filter((e) => e.alive && !e._dying); let near = null, nd = 1e9, mx = 0, mz = 0;
  for (const e of live) { const dx = P.x - e.position.x, dz = P.z - e.position.z, d = Math.hypot(dx, dz) || 1; if (d < nd) { nd = d; near = e; } const k = Math.max(0, 5 - d) / d; mx += dx * k; mz += dz * k; }
  for (const b of T.bullets.active) if (!b.isPlayer) { const q = b.mesh.position, dx = P.x - q.x, dz = P.z - q.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0, 2.6 - d) * 2 / d; mx += dx * k; mz += dz * k; }
  mx -= P.x * 0.22; mz -= P.z * 0.3; T.t++; const a = T.t * 0.05; mx += Math.cos(a) * 1.1; mz += Math.sin(a) * 1.1;
  const l = Math.hypot(mx, mz) || 1; let ax = 0, az = 0;
  if (near) { ax = (near.position.x - P.x) / nd; az = (near.position.z - P.z) / nd; }
  const sm = T.aim || (T.aim = [ax, az]); sm[0] += (ax - sm[0]) * 0.3; sm[1] += (az - sm[1]) * 0.3; const L = Math.hypot(...sm) || 1;
  __pad({ a: o.dash ? 1 : 0, axes: [mx / l, mz / l, o.hold ? 0 : sm[0] / L, o.hold ? 0 : sm[1] / L] });
}, o);
const play = async (p, f) => { await p.eval(() => T.hush(true)); for (let i = 0; i < f; i++) { await bot(p); await p.eval(() => __tape.step(1000 / 30)); } await p.eval(() => { T.hush(false); T.snap(); }); };
/** ring: [kind, how many, from how far] on top of the wave's own bodies */
const shot = (wave, mode, warm, frames, o = {}) => ({
  frames,
  async setup(p) {
    await p.eval(([w, m, o]) => {
      T.reseed(o.seed || 1); T.wave(w, m); T.dist = o.dist || 8.4; T.lead = o.lead ?? 0.25; T.t = 0; T.aim = null; if (o.gun) T.weapon(o.gun); if (o.alone) T.pend();
      let k = 0; for (const [kind, n, r] of o.ring || []) for (let i = 0; i < n; i++, k++) { const a = k * 2.4; T.put(kind, Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.85); }
    }, [wave, mode, o]);
    await play(p, warm);
  },
  async frame(p, i) { await bot(p, { dash: (o.dash || []).some((d) => i >= d && i < d + 3) }); if (process.env.LOG && i % 15 === 0) console.log(i, await p.eval(() => JSON.stringify([T.enemies.length, T.bullets.active.length, T.player.position.x.toFixed(1), T.player.position.z.toFixed(1)]))); },
});

const shots = [
  shot(9, 'melee', 40, 54, { dash: [6, 38], ring: [['ORANGE_CUBE', 4, 7], ['GLOBBO', 5, 8]] }),
  shot(5, 'gun', 22, 50, { dash: [30], gun: 'SPREAD2', ring: [['GLOBBO', 5, 6.5], ['YELA_CUBE', 5, 7.5], ['SPLITTA', 2, 7.5], ['PURP_CUBE', 3, 8]] }),
  shot(18, 'gun', 24, 46, { dash: [22], gun: 'SHOTGUN2', seed: 4, ring: [['YELA_CUBE', 5, 6.5], ['GLOBBO', 5, 7.5], ['WEEVA', 3, 8], ['PYRA', 3, 8]] }),
];

module.exports = {
  async ready(p) {
    await p.page.evaluate(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); });
    await p.page.addInitScript(() => {
      navigator.serviceWorker.register = () => new Promise(() => {});
      let a = 11; window.__reseed = (n) => { a = n * 7919; }; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    });
    await p.page.route('**/toko-drop/js/main.js*', async (r) => { const q = await r.fetch(); await r.fulfill({ contentType: 'text/javascript', body: await q.text() + SEAM }); });
    await p.page.reload({ waitUntil: 'load' });
    await p.page.waitForFunction(() => window.T, null, { timeout: 60000 });
    await p.page.waitForTimeout(1000);
    await p.hide('#canvas-ui, #overlay, .arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
  },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 91,
};
