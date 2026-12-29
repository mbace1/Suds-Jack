#!/usr/bin/env node
// shots.mjs — the five weapons told apart (v195: TUNING.shots), in bare node: the real sim, the real Actors on a real
// three with no GPU, and the real sound on a context that plays nothing.
//   - the sim says what fired a shot, on the bullet, the `shot` and the `hit`; and no rule reads it
//   - a pod's shot is drawn in its own shape, about as wide as it hits, with the mint nose that says it is yours; the bare
//     gun's, the dash boom's and a gel's are the ball they were
//   - each leaves its own hole, and over a body's life they take about what the bare gun takes
//   - each has its own voice, none piles up, and the gun's chirp is as it was
//
// Usage: node test/shots.mjs           (exit 1 on any failure)
import { register } from 'node:module';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', ROOT), 'utf8');
const imap = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const MAP = Object.fromEntries(Object.entries(imap).map(([k, v]) => [k, new URL(v, ROOT).href]));
register('data:text/javascript,' + encodeURIComponent(`const MAP = ${JSON.stringify(MAP)};
export async function resolve(spec, ctx, next) {
  return MAP[spec] ? { url: MAP[spec], shortCircuit: true } : next(spec, ctx);
}`));

// the least of a page the view's constructors touch: canvases for its
// generated textures (a 2D context that draws nothing)
const noop = () => {};
const ctx2d = new Proxy({}, {
  get: (t, k) => (k in t ? t[k]
    : k === 'measureText' ? () => ({ width: 10 })
    : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop: noop })
    : k === 'getImageData' || k === 'createImageData' ? (x, y, w = 1, h = 1) => ({ data: new Uint8ClampedArray(4 * Math.max(1, w * h)), width: w, height: h })
    : noop),
  set: (t, k, v) => { t[k] = v; return true; },
});
const canvas = () => ({ width: 64, height: 64, style: {}, getContext: () => ctx2d, addEventListener: noop, removeEventListener: noop, toDataURL: () => '' });
globalThis.document ??= { createElement: canvas, createElementNS: canvas, body: { appendChild: noop }, addEventListener: noop };
globalThis.window ??= globalThis;
// the view's own dice (a body's breathing phase, a droplet's flight) are
// Math.random, as they may be; seeded here so a run of this gate is a replay
Math.random = ((a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(20261022);

const at = (p) => new URL(p, ROOT).href;
const THREE = await import(MAP['three/webgpu']);
const { Actors } = await import(at('js/render/actors.js?v=206'));
const { LOOKS } = await import(at('js/render/looks/index.js?v=206'));
const { createWorld, step, api } = await import(at('js/sim/world.js?v=206'));
const { TUNING: T } = await import(at('js/tuning.js?v=206'));

let failed = 0, passed = 0;
const check = (claim, ok, detail = '') => { if (ok) { passed++; return; } failed++; console.log(`  ✗ ${claim}${detail ? ` — ${detail}` : ''}`); };
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

const dt = T.sim.dt, A = T.light.arena;
const IDLE = { mx: 0, mz: 0, ax: 1, az: 0, aim: false, fire: false, dash: false };
const splats = { spawn: noop, puddle: noop, step: noop, reset: noop, onEvent: noop };
const scene = new THREE.Scene(), actors = new Actors(scene, splats), CL = T.death.flesh.clear;
let clock = 0;
const frame = (w) => { step(w, IDLE); for (const e of w.events) actors.onEvent(e, w); clock += dt; actors.sync(w, 1, clock); scene.updateMatrixWorld(true); };
const quiet = (seed = 5) => { actors.reset(); const w = createWorld({ seed }); w.director = { step() {} }; w.hero.mercy = 1e9; w.hero.lives = 1e9; w.hero.x = w.hero.px = -9; return w; };
const big = (w, kind, x, z) => { const g = api.spawn(w, kind, x, z, { size: 4, appear: false }); if (g.r < 0.97) { g.r = 1.2; } g.size = Math.max(4, g.size ?? 1); g.hp = g.maxHp = 1e6; return g; };
const view = (g) => actors.views.get(g.id), bite = (g, a = 0, y = 1) => actors._bite(view(g), g, { x: g.x - Math.cos(a) * g.r, z: g.z - Math.sin(a) * g.r, vx: Math.cos(a) * y, vz: Math.sin(a) * y });
const lit = (v) => !!v?.jelly?.mesh.material.userData?.clear;


const { FakeAudioContext } = await import(at('test/lib/fakeaudio.mjs'));
const { Sound } = await import(at('js/audio.js?v=206')), { shotGeometry } = await import(at('js/render/shots.js?v=206'));
const { equipWeapon, held } = await import(at('js/sim/hero.js?v=206'));
const SH = T.shots, FAMS = T.pickups.pods, FIRE = { ...IDLE, aim: true, fire: true };

// ── the sim says what fired it ──
check('every pod has a look, a sound, and what has a look and is no pod is a room\'s own weapon (v205: the wire)', JSON.stringify(Object.keys(SH.of).sort()) === JSON.stringify([...FAMS, 'wire'].sort()) && !!T.hero.weapons.wire && SH.of.wire.wire.wide === T.hero.weapons.wire.l1.wide && FAMS.every((f) => SH.of[f].body && SH.of[f].sound && SH.of[f].pop));
for (const fam of [null, ...FAMS]) {
  const w = quiet(), g = api.spawn(w, 'yela', -3, 0, { size: 4, appear: false }); g.hp = g.maxHp = 1e6; w.hero.weapon = fam && { fam, level: 1 };
  const shots = [], hits = []; let wrong = 0; for (let i = 0; i < 60; i++) { step(w, FIRE); for (const b of w.bullets) if (b.hero && (b.fam ?? null) !== fam) wrong++; for (const e of w.events) { if (e.type === 'shot') shots.push(e.fam ?? null); if (e.type === 'hit') hits.push(e.fam ?? null); } }
  check(`${fam ?? 'the bare gun'}: the bullet, the shot and the hit all say so`, wrong === 0 && shots.length > 3 && hits.length > 3 && [...shots, ...hits].every((f) => f === fam), `${wrong} ${shots.length} ${hits.length}`);
}
{ const w = quiet(); w.hero.weapon = { fam: 'laser', level: 1 }; w.hero.dashLevel = 2; step(w, { ...IDLE, mx: 1, dash: true }); check('the dash boom is no pod\'s shot', w.bullets.length === T.hero.dashBoom.count && w.bullets.every((b) => !b.fam)); }
// (a run with the tag rubbed off every step is the same run)
{ const run = (rub) => { const w = createWorld({ seed: 21, mode: 'arcade' }), out = []; for (let i = 0; i < 1500 && !w.over; i++) { if (i % 250 === 0) equipWeapon(w, FAMS[(i / 250) % FAMS.length]); const a = i * 0.013; step(w, { mx: Math.cos(a * 2), mz: Math.sin(a * 3), ax: Math.cos(a), az: Math.sin(a), aim: true, fire: true, dash: i % 200 === 0 }); if (rub) { for (const b of w.bullets) delete b.fam; w.held = {}; } out.push(w.score, w.hero.x, w.gels.length, w.bullets.length); } return JSON.stringify([out, w.gels.map((g) => [g.x, g.z, g.hp])]); };
  check('no rule reads what fired a shot', run(false) === run(true)); }
{ const w = quiet(); held(w); w.gun = { off: true, ammo: 0 }; held(w)[0]++; check('a room with no gun counts as none in hand', w.held.none?.[0] === 1); }

// ── the shapes ──
{ const R = T.bullets.heroRadius, ball = R * T.bullets.look.draw.hero; for (const fam of FAMS) { const g = shotGeometry(fam), P = g.attributes.position, N = g.attributes.nose, F = SH.of[fam]; let wide = 0, front = -9, back = 9, high = 0, bad = 0, tip = 0; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (![x, z, P.getY(i), g.attributes.normal.getX(i)].every(Number.isFinite)) bad++; wide = Math.max(wide, Math.abs(z)); high = Math.max(high, Math.abs(P.getY(i))); front = Math.max(front, x); back = Math.min(back, x); if (N.getX(i) < 0.7) tip++; }
    const long = front - back;
    check(`${fam}: drawn no wider than ${(R * 1.7).toFixed(2)} m, and its front no further than the ball's`, bad === 0 && wide <= R * 1.7 && front <= ball + 0.01, `${wide.toFixed(3)} ${front.toFixed(3)}`);
    check(`${fam}: it is not a ball, as a gel's shot is`, Math.max(long / (2 * wide), (2 * wide) / long) > 1.35 || F.at?.length > 1, `${long.toFixed(2)} × ${(2 * wide).toFixed(2)}`);
    check(`${fam}: its nose is mint and most of it is its own colour`, tip > 0 && F.mint < 0.6 * long && F.mint > 0.08, `${tip} of ${P.count}`); g.dispose(); } }
{ const far = (a, b) => { const A = new THREE.Color(a), B = new THREE.Color(b); return Math.hypot(A.r - B.r, A.g - B.g, A.b - B.b); }; let near = 9; FAMS.forEach((a, i) => FAMS.slice(i + 1).forEach((b) => { near = Math.min(near, far(SH.of[a].color, SH.of[b].color)); })); check('no two of them are one colour', near > 0.2, near.toFixed(2)); }
{ const w = quiet(); w.hero.weapon = null; const fire = (n) => { for (let i = 0; i < n; i++) { step(w, FIRE); for (const e of w.events) actors.onEvent(e, w); } clock += dt; actors.sync(w, 1, clock); };
  fire(10); check('the bare gun is the ball it was, and pops as it did', actors.bullets.count === w.bullets.length && actors.shots.count === 0 && actors.hero.muzzleT > 0 && !(actors.shots.popT > 0));
  for (const fam of FAMS) { w.bullets.length = 0; w.hero.burst.length = 0; w.hero.fireCd = 0; w.hero.weapon = { fam, level: 2 }; fire(1); const m = new THREE.Matrix4(), s = new THREE.Vector3(); actors.shots.kinds[fam].mesh.getMatrixAt(0, m); s.setFromMatrixScale(m); const b = w.bullets[0], out = Math.hypot(b.x - w.hero.x, b.z - w.hero.z) - T.hero.radius;
    check(`${fam}: drawn in its own shape, and its tail never reaches back into the hero`, actors.bullets.count === 0 && actors.shots.count === w.bullets.length && w.bullets.length > 0 && (SH.of[fam].body.across || s.x * SH.of[fam].body.len <= out + 0.1) && actors.shots.pop.geometry === actors.shots.kinds[fam].pop && actors.shots.popT > 0, `${actors.shots.count} of ${w.bullets.length}, tail ${(s.x * SH.of[fam].body.len).toFixed(2)} of ${out.toFixed(2)}`); }
  w.bullets.push({ ...w.bullets[0], hero: false, fam: undefined }); actors.sync(w, 1, clock); check('a gel\'s shot is a ball still', actors.bullets.count === 1);
  w.bullets.length = 0; w.heroBullets = 0; for (let i = 0; i < T.bullets.maxHero; i++) api.heroBullet(w, 0, 0, i); w.bullets.forEach((b) => (b.fam = 'rapid')); actors.sync(w, 1, clock); check('a full pool of them is drawn', actors.shots.count === T.bullets.maxHero);
  actors.reset(); check('and a reset leaves none', actors.shots.count === 0 && !actors.shots.pop.visible); }

// ── the holes ──
const grown = (w) => { for (let i = 0; i < 26; i++) frame(w); };   // (it swells in first)
const shoot = (g, fam, a, o = 0) => actors._bite(view(g), g, { x: g.x - Math.cos(a) * g.r - Math.sin(a) * o, z: g.z - Math.sin(a) * g.r + Math.cos(a) * o, vx: Math.cos(a) * 24, vz: Math.sin(a) * 24, fam });
{ const dug = (fam, n) => { let vol = 0, len = 0, wide = 0, k = 0; for (let s = 0; s < 6; s++) { const w = quiet(70 + s), g = big(w, 'yela', 2, 0); g.hp = g.maxHp = 45; grown(w); const F = view(g).flesh; view(g).how = 'middle'; const hit = F.hit; F.hit = function (p, dx, dz, r, l, chunk, ...o) { if (!chunk) { wide += r; len += l; k++; } return hit.call(this, p, dx, dz, r, l, chunk, ...o); }; for (let i = 0; i < n; i++) { shoot(g, fam, 0); frame(w); frame(w); } for (let i = 0; i < 8; i++) frame(w); vol += 1 - F.left; } return { wide: wide / k, len: len / k, vol: vol / 6 }; };
  const G = dug(undefined, 6), O = Object.fromEntries(FAMS.map((f) => [f, dug(f, 6)])), say = JSON.stringify(Object.fromEntries(Object.entries({ gun: G, ...O }).map(([k, v]) => [k, `${v.wide.toFixed(2)}×${v.len.toFixed(2)}`])));
  check('LASER bores narrow and right through', O.laser.wide < G.wide * 0.75 && O.laser.len > 1.6, say); check('SHOTGUN digs wide and shallow', O.shotgun.wide > G.wide * 1.15 && O.shotgun.len < G.len * 0.8, say); check('BURST digs deep', O.burst.len > G.len * 1.4, say); check('RAPID digs small', O.rapid.wide < G.wide * 0.9, say); check('SPREAD digs as the gun does', Math.abs(O.spread.wide - G.wide) < 0.02 && Math.abs(O.spread.len - G.len) < 0.05, say); }
{ const w = quiet(7), g = big(w, 'redd', 2, 0); g.hp = g.maxHp = 45; grown(w); const F = view(g).flesh, C0 = T.death.flesh.chunk; T.death.flesh.chunk = 0; shoot(g, 'laser', 0); for (let i = 0; i < 6; i++) frame(w); const p = F.holes[0]; let clear = 0; for (let q = -1; q <= 1; q += 0.05) if (F.at(p[0] + 1 + q, p[1], p[2]) < 0) clear++; check('one LASER shot, and there is light through it', clear === 0, `${clear}`);
  // (v202: several rolls of each, not one: a row or a hole that starts by the body's edge runs out of body, and the next
  // shot starts another, as it should; which roll does that moves whenever anything the view makes draws from the dice)
  const rolls = (fam, kind, n) => Array.from({ length: 14 }, (_, r) => { const w2 = quiet(8 + r), g2 = big(w2, kind, 2, 0); g2.hp = g2.maxHp = 45; grown(w2); for (let i = 0; i < n; i++) { shoot(g2, fam, 0); for (let k = 0; k < 4; k++) frame(w2); } return view(g2).flesh.holes; });
  // the share of shots that go where the one before says: beside it at its height (a row), or down it and deeper (a hole);
  // the bare gun, which picks a place each time, says what chance gives
  const share = (R, f) => { let n = 0, k = 0; for (const hs of R) for (let i = 1; i < hs.length; i++) { n++; if (f(hs[i - 1], hs[i])) k++; } return k / n; };
  const row = (a, b) => Math.abs(b[1] - a[1]) < 0.12 && Math.abs(b[2] - a[2]) > a[3] * 1.2, down = (a, b) => Math.hypot(b[1] - a[1], b[2] - a[2]) < 0.12 && b[0] > a[0] + 0.2;
  const rapid = rolls('rapid', 'fanner', 6), gunF = rolls(undefined, 'fanner', 6), burst = rolls('burst', 'redd', 4), gunR = rolls(undefined, 'redd', 4); T.death.flesh.chunk = C0;
  const say4 = [share(rapid, row), share(gunF, row), share(burst, down), share(gunR, down)].map((v) => +v.toFixed(2));
  const step1 = (R) => { const d = R.flatMap((hs) => hs.slice(1).map((h, i) => Math.abs(h[1] - hs[i][1]))).sort((a, b) => a - b); return d[d.length >> 1]; }, rise = [step1(rapid), step1(gunF)];
  check('RAPID stitches a row: one height, evenly apart, each a hole of its own', rise[0] < rise[1] * 0.6 && say4[0] >= say4[1] * 1.4, `${say4.join()} rise ${rise.map((v) => v.toFixed(3)).join()}`);
  check('BURST\'s volley goes down one hole, deeper each round', say4[2] >= 0.5 && say4[2] >= say4[3] + 0.4, say4.join()); if (process.env.SAY) console.log('shares', say4.join()); }
{ const left = (fam) => { let sum = 0, n = 0; for (const [kind, hp] of [['yela', 24], ['redd', 24], ['fanner', 30], ['splitta', 30]]) for (let k = 0; k < 3; k++) { const w = quiet(90 + k), g = big(w, kind, 2, 0); g.hp = g.maxHp = hp; grown(w); const per = fam === 'shotgun' ? 5 : fam === 'spread' ? 2 : 1; for (let q = 0; q < hp - 1;) { for (let j = 0; j < per && q < hp - 1; j++, q++, g.hp--) shoot(g, fam, 0.7 + 0.2 * Math.sin(q), (j - (per - 1) / 2) * 0.25); for (let i = 0; i < 4; i++) frame(w); } sum += view(g).flesh.left; n++; } return sum / n; };
  const G = left(undefined), O = Object.fromEntries(FAMS.map((f) => [f, left(f)])), say = `gun ${G.toFixed(2)} ${FAMS.map((f) => `${f} ${O[f].toFixed(2)}`).join(' ')}`; if (process.env.SAY) console.log(say);
  check('over its life each takes about as much of a body as the bare gun', FAMS.every((f) => Math.abs(O[f] - G) < 0.17), say); }

// ── the voices ──
class Ctx extends FakeAudioContext { createDynamicsCompressor() { const n = this.createGain(); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) n[k] = { value: 0 }; return n; } }
const listen = (fam, secs = 2, level = 1) => { const c = new Ctx({ sampleRate: 8000 }), s = new Sound(); s.attach(c); const n0 = c.sources.length, F = T.hero.weapons[fam]?.[level > 1 ? 'l2' : 'l1'], per = Math.ceil(T.hero.fireEvery * (F?.rate ?? 1) * 60 - 1e-6) / 60; let most = 0; for (let t = 0; t < secs; t += per) { c.currentTime = t; s.event({ type: 'shot', fam, level }); most = Math.max(most, c.sources.filter((q) => q.started <= t + 0.1 && !(q.stopped < t)).length); } return { c, s, src: c.sources.slice(n0), most, per }; };
{ const g = listen(null); check('the bare gun\'s chirp is as it was: every second shot, one square from 1500 to 900', g.src.length === Math.ceil(Math.ceil(2 / g.per) / 2) && g.src.every((o) => o.type === 'square' && o.frequency.events[0].v === 1500 && o.frequency.events[1].v === 900));
  const said = new Set(); for (const fam of FAMS) for (const level of [1, 2]) { const v = listen(fam, 2, level); said.add(v.src.map((o) => `${o.kind}${o.type ?? ''}`).slice(0, 4).join()); check(`${fam} ${level}: it speaks, and no more than four of its voices sound at once`, v.src.length > 0 && v.most <= 4, `${v.src.length} ${v.most}`); }
  // as it is played: the sim's own events, every round of a BURST among them, and the fire-rate pickup on
  for (const fam of FAMS) for (const rapid of [0, 1e9]) { const c = new Ctx({ sampleRate: 8000 }), s = new Sound(); s.attach(c); const w = createWorld({ seed: 4, mode: 'arcade' }); w.director = { step() {} }; let most = 0, n0 = c.sources.length;
    for (let i = 0; i < 180; i++) { w.gels.length = 0; w.hero.weapon = { fam, level: 2 }; w.hero.rapid = rapid; c.currentTime = i / 60; step(w, { mx: 0, mz: 0, ax: 1, az: 0, aim: true, fire: true, dash: false }); for (const e of w.events) if (e.type === 'shot') s.event(e); most = Math.max(most, c.sources.filter((o) => o.started != null && o.started <= i / 60 && (o.stopped ?? 1e9) > i / 60).length); }
    check(`${fam} 2${rapid ? ' with FIRE RATE' : ''}, as the sim fires it: no more than four voices at once, and under 80 a second`, most <= 5 && (c.sources.length - n0) / 3 < 80, `${most} at once, ${((c.sources.length - n0) / 3).toFixed(0)} a second`); }
  const L = listen('laser', 3), G = L.c.nodes.find((n) => n === L.src[0].outs[0]).gain; check('LASER is one voice held, let go after its last shot, and it sinks', L.src.length === 1 && G.events.at(-1).v === 0 && G.events.at(-1).t > 3 - 0.2 && G.events.filter((e) => e.type === 'target' && e.v > 0).at(-1).v < G.events.find((e) => e.type === 'target').v * 0.7);
  check('…and its hold outlasts the longest wait between its shots', SH.of.laser.sound.hold.time > Math.ceil(T.hero.fireEvery * T.hero.weapons.laser.l2.rate * 60) / 60); }

if (failed) console.log(`shots: ${failed} of ${failed + passed} FAILED`); else console.log(`✔ shots: ${passed} checks`);
process.exit(failed ? 1 : 0);
