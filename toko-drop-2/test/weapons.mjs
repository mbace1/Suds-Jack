// weapons.mjs — v196: LASER goes through, BURST thumps and waits, SHOTGUN is slow, heavy and short, and what each does to
// the bodies with a rule of their own for a shot (SLUG, PYRA, BUBBLA, BLISTER, BULWARK, WARDEN's aura, an armoured boss).
import { TUNING as T } from '../js/tuning.js?v=200';
import { createWorld, step, api } from '../js/sim/world.js?v=200';
import { equipWeapon, weaponRow } from '../js/sim/hero.js?v=200';
import * as pickups from '../js/sim/pickups.js?v=200';

let passed = 0, failed = 0;
const check = (name, ok, got = '') => { if (ok) passed++; else { failed++; console.log(`✗ ${name}${got !== '' ? ` (${got})` : ''}`); } };
const H = T.hero, FIRE = { mx: 0, mz: 0, ax: 1, az: 0, aim: true, fire: true, dash: false }, IDLE = { ...FIRE, fire: false };
const W = (fam, level = 1) => { const w = createWorld({ seed: 5, mode: 'arcade' }); w.director = { step() {} }; w.gels.length = 0; w.posts.length = 0; w.squeeze = null; w.hero.invinc = 1e9; w.hero.x = w.hero.px = -8; w.hero.z = w.hero.pz = 0; if (fam) for (let i = 0; i < level; i++) equipWeapon(w, fam); return w; };
const put = (w, kind, x, z = 0, o = {}) => { const g = api.spawn(w, kind, x, z, { appear: false, ...o }); g.maxHp = g.hp = o.hp ?? 100; return g; };
// `n` steps, every body held where it was put
const run = (w, n, input = IDLE, hold = []) => { const at = hold.map((g) => [g, g.x, g.z]), ev = []; for (let i = 0; i < n; i++) { for (const [g, x, z] of at) { g.x = g.px = x; g.z = g.pz = z; } step(w, input); ev.push(...w.events.map((e) => ({ ...e, step: i }))); } return ev; };
const one = (w, hold, n = 60) => { step(w, FIRE); const ev = [...w.events]; w.hero.burst.length = 0; return [...ev, ...run(w, n, IDLE, hold)]; };

// ── LASER: through what it hits, each body once ──────────────────────
for (const [fam, want] of [['laser', [2, 2, 2]], [null, [1, 0, 0]]]) {
  const w = W(fam), gs = [-5, -2, 1].map((x) => put(w, 'yela', x)); one(w, gs);
  check(`${fam ?? 'the bare gun'}: three in a line take ${want.join(', ')}`, gs.map((g) => 100 - g.hp).join() === want.join(), gs.map((g) => 100 - g.hp).join());
}
{
  const w = W('laser'), big = put(w, 'yela', -3, 0, { size: 4 }); one(w, [big]);
  check('a big body is hit once a shot, however long the shot is inside it', big.hp === 98, big.hp);
  const w2 = W('laser'), g = put(w2, 'yela', -4, 0, { hp: 1 }), b = put(w2, 'yela', 0); one(w2, [g, b]);
  check('it goes on through one it kills', !g.alive && b.hp === 98, `${g.alive} ${b.hp}`);
}
{
  const w = W('laser'), wall = put(w, 'bulwark', -4), b = put(w, 'yela', 0); wall.faceX = -1; wall.faceZ = 0;
  for (let i = 0; i < 1; i++) step(w, FIRE); for (let i = 0; i < 40; i++) { wall.faceX = -1; wall.faceZ = 0; wall.x = wall.px = -4; wall.z = wall.pz = 0; b.x = b.px = 0; b.z = b.pz = 0; step(w, IDLE); }
  check('a BULWARK\'s plate stops it: nothing behind is hurt', wall.hp === 100 && b.hp === 100, `${wall.hp} ${b.hp}`);
}
{
  const w = W('laser'), g = put(w, 'yela', -4), b = put(w, 'yela', 0); g.locked = true; one(w, [g, b]);
  check('a body whose turn it is not stops it', g.hp === 100 && b.hp === 100);
}

// ── the bodies with a rule of their own ──────────────────────────────
for (const fam of [null, 'laser', 'shotgun']) {
  const w = W(fam), s = api.spawn(w, 'slug', -5, 0, { appear: false }); for (let i = 0; i < 30; i++) step(w, IDLE);
  const n0 = s.s.chain.length, total = () => w.gels.filter((g) => g.kind === 'slug' && g.alive).reduce((a, g) => a + g.s.chain.length, 0);
  w.hero.x = w.hero.px = s.s.chain[0].x - 3; w.hero.z = w.hero.pz = s.s.chain[0].z; step(w, FIRE); w.hero.burst.length = 0; if (fam === 'shotgun') w.bullets = w.bullets.filter((b) => b.hero).slice(3, 4);
  run(w, 25); const lost = n0 - total(), hp = w.gels.filter((g) => g.kind === 'slug' && g.alive).map((g) => g.hp);
  check(`${fam ?? 'the bare gun'}: one shot at a SLUG follows its rule, and its hp stays whole`, lost >= 0 && lost <= 2 && hp.length > 0 && hp.every((h) => h >= 1), `${n0} → ${total()}, hp ${hp}`);
}
for (const kind of ['bubbla', 'blister']) {
  const S = T.species[kind].shell, shots = (fam, dmg) => { const w = W(fam), g = put(w, kind, -4); let n = 0; g.s.shell = S; while (g.s.shell > 0 && n < 50) { g.x = g.px = -4; g.z = g.pz = 0; g.state = 'active'; w.bullets.length = 0; api.heroBullet(w, g.x - g.r - 0.4, 0, 0); const b = w.bullets.at(-1); if (dmg) b.dmg = dmg; for (let k = 0; k < 6 && !b.dead; k++) { g.x = g.px = -4; g.z = g.pz = 0; step(w, IDLE); } n++; } return [n, g.hp]; };
  const [a] = shots(null), [b, hp] = shots(null, 2);
  check(`${kind}: a shot of 2 takes 2 of its bubble (${S})`, a === S && b === Math.ceil(S / 2) && hp === 100, `${a} ${b} ${hp}`);
}
{
  const holes = (fam) => { const w = W(fam), g = api.spawn(w, 'pyra', -4, 0, { appear: false }); const n = () => g.s.holes.filter((h) => h.alive).length, h0 = n(), hp0 = g.hp; g.s.spin = 0; let k = 0; while (g.alive && k++ < 400) { g.x = g.px = -4; g.z = g.pz = 0; step(w, FIRE); if (g.alive && n() < 1) return 'none left and alive'; } return `${h0}/${hp0}: dead ${!g.alive}`; };
  check('PYRA dies to heavy shots as it closes its last hole', /dead true/.test(holes('shotgun')) && /dead true/.test(holes('laser')), `${holes('shotgun')} ${holes('laser')}`);
}

// ── BURST: a thump, then a gap ───────────────────────────────────────
for (const level of [1, 2]) {
  const w = W('burst', level), F = weaponRow({ fam: 'burst', level }), at = []; for (let i = 1; i <= 72; i++) { step(w, FIRE); if (w.events.some((e) => e.type === 'shot')) at.push(i); }
  const gaps = at.slice(1).map((v, i) => v - at[i]), wait = Math.max(...gaps), inside = gaps.filter((g) => g < wait), cycle = Math.ceil(H.fireEvery * F.rate * 60 - 1e-6);
  check(`BURST L${level}: ${F.rounds} rounds close together, then a wait of a third of the cycle or more`, Math.max(...inside) <= 3 && wait >= cycle / 3, `${at.join()} cycle ${cycle}`);
}

// ── SHOTGUN: heavy, slow, and nothing past its reach ─────────────────
{
  const hurt = (x, fam, level = 1) => { const w = W(fam, level), g = put(w, 'yela', -8 + x, 0, { size: 4 }); one(w, [g], 90); return 100 - g.hp; };
  const near = hurt(2.2, 'shotgun'), far = hurt(9, 'shotgun'), past = hurt(13, 'shotgun');
  check('SHOTGUN close up lands most of its pellets, at 2 each', near >= 10, near);
  check('…less far off, and nothing past its reach', far < near && past === 0, `${near} ${far} ${past}`);
}
// a third pod of the weapon in your hands
{
  const w = W('rapid', 2), s0 = w.score; w.pk ??= pickups.create?.(w); if (w.pk) { w.pk.items.push({ id: 1e6, type: 'pod', fam: 'rapid', x: w.hero.x, z: w.hero.z, life: 9, vx: 0, vz: 0, t: 0 }); step(w, IDLE); }
  check('a third pod of the same kind keeps level 2 and pays', w.hero.weapon.level === 2 && w.score > s0, `L${w.hero.weapon.level} +${w.score - s0}`);
}
console.log(failed ? `✗ weapons: ${failed} failed, ${passed} passed` : `✔ weapons: ${passed} checks`);
process.exit(failed ? 1 : 0);
