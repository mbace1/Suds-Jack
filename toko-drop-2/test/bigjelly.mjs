#!/usr/bin/env node
// bigjelly.mjs — the big gels' own flesh as the view draws it (v194), in bare node: the real Actors on the real sim and
// a real three, with no GPU and no page. test/flesh.mjs holds the flesh by itself; this holds what the view does with it,
// each check a fault that once passed every other gate:
//   - a big CLOAKER fades: its own gel comes back while its look asks for less than solid
//   - no body is ever lit as real gelatin on a geometry that does not say where its flesh is, however many there are
//   - whatever way one comes apart, every part of it is somewhere (a sliver with no lattice point in it was nowhere)
//   - a cube that rolls takes its holes round, by its look's own turning, on any heading
//   - the light's shader and what is set inside each kind are made on the title, not in the fight
//   - a part that has melted leaves nothing behind
//
// Usage: node test/bigjelly.mjs           (exit 1 on any failure)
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
const { Actors } = await import(at('js/render/actors.js?v=200'));
const { LOOKS } = await import(at('js/render/looks/index.js?v=200'));
const { createWorld, step, api } = await import(at('js/sim/world.js?v=200'));
const { TUNING: T } = await import(at('js/tuning.js?v=200'));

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
const big = (w, kind, x, z) => { const g = api.spawn(w, kind, x, z, { size: 4 }); if (g.r < 0.97) { g.r = 1.2; } g.size = Math.max(4, g.size ?? 1); g.hp = g.maxHp = 1e6; return g; };
const view = (g) => actors.views.get(g.id), bite = (g, a = 0, y = 1) => actors._bite(view(g), g, { x: g.x - Math.cos(a) * g.r, z: g.z - Math.sin(a) * g.r, vx: Math.cos(a) * y, vz: Math.sin(a) * y });
const lit = (v) => !!v?.jelly?.mesh.material.userData?.clear;

// ── the title makes what the fight will need ──
{ let n = 0, seen = 0; while (actors.warmStep() && n < 300) { n++; if (actors._warmC) seen++; } check('the title draws the light once', seen === 1 && !actors._warmC && actors.clears?.length === 1, `${seen} ${actors.clears?.length}`); }

// ── one that fades ──
{ const w = quiet(), g = big(w, 'cloaker', 3, 0); let solid = 0, faded = 0, wrong = 0; for (let i = 0; i < 900; i++) { g.hp = 1e6; frame(w); const v = view(g); if (!v?.flesh) continue; if (v.mat.opacity < 1) { faded++; if (lit(v)) wrong++; } else if (lit(v)) solid++; }
  check('a big CLOAKER fades, and is lit as gelatin when it is solid', faded > 50 && solid > 20 && wrong === 0, `${faded} faded, ${wrong} of them drawn solid, ${solid} solid`); }

// ── many at once, again and again ──
{ let bare = 0, seen = 0, late = 0; for (let round = 0; round < 5; round++) { const w = quiet(10 + round), G = []; for (let i = 0; i < 7; i++) G.push(big(w, 'yela', -6 + i * 3, (i % 2) * 5 - 2)); for (let i = 0; i < 90; i++) { if (i === 40) for (const g of G) bite(g); frame(w); for (const g of G) { const v = view(g); if (!lit(v)) continue; seen++; const q = v.jelly.mesh.geometry; if (!q.attributes.inA || q !== v.fleshGeo) bare++; if (v.rolled !== v.flesh.rolls) late++; } } }
  check('every body lit as gelatin has its own flesh to be lit through', seen > 1000 && bare === 0, `${bare} of ${seen}`); check('and none is drawn a roll behind', late === 0, `${late}`); }

// ── coming apart, every way, however it was shot ──
{ let parts = 0, lost = 0, few = 0; for (let k = 0; k < 150; k++) { const w = quiet(50 + k), kind = ['yela', 'redd', 'splitta', 'fanner', 'purp'][k % 5], g = big(w, kind, 2, 0), how = ['waist', 'crumble', 'slant', 'third', 'middle'][Math.floor(k / 5) % 5]; frame(w); const v = view(g); v.how = how; const a = k * 0.7; for (let i = 0; i < 4 + k % 9; i++) { bite(g, a + 0.2 * Math.sin(i * 3)); frame(w); }
    actors._collapse(v, { x: g.x, z: g.z, r: g.r, src: k % 11 ? 'shot' : 'dash' }, Math.cos(a), Math.sin(a)); if (actors.gobs.length < 2) { few++; if (process.env.SAY) console.log(kind, how, k, actors.gobs.map((b) => (b.F.n / b.F.n0).toFixed(2)).join()); } for (let i = 0; i < 6; i++) actors._stepGobs(dt); for (const b of actors.gobs) { parts++; if (!b.F.X.every(Number.isFinite) || !b.F.V.every(Number.isFinite)) lost++; } actors._clearGobs(); }
  check('every part of one that comes apart is somewhere', parts > 300 && lost === 0, `${lost} of ${parts} nowhere`); check('and it is always in two or more', few === 0, `${few}`); }

// ── rolling, by its own look ──
for (const kind of ['yela', 'redd', 'orange']) { const w = quiet(3), g = big(w, kind, 6, 3); let rolls = 0, was = false, jumps = 0, last = null; w.hero.z = w.hero.pz = -4; for (let i = 0; i < 1200; i++) { g.hp = 1e6; frame(w); const v = view(g); if (!v?.flesh) continue; if (i === 30) bite(g);
    const now = !!g.s.tumble; if (was && !now) rolls++; was = now; const h = v.flesh.holes[0]; if (h) { const o = [0, 0, 0]; actors._toWorld(v)(h[0], h[1], h[2], o); if (last && Math.hypot(o[0] - last[0], o[1] - last[1], o[2] - last[2]) > g.r * 0.95) jumps++; last = o; } }
  check(`${kind}: a hole goes round with the cube and never jumps back`, rolls >= 3 && (view(g).flesh.rolls ?? 0) >= rolls && jumps === 0, `${rolls} rolls, the flesh ${view(g).flesh.rolls ?? 0}, ${jumps} jumps`); }
// (and on a slanting line, a quarter turn is still one)
{ const w = quiet(4), g = big(w, 'orange', 4, 0); frame(w); const v = view(g), q = v.jelly.mesh.quaternion; bite(g); let bad = 0; for (let a = 0; a < 24; a++) { const n0 = v.flesh.rolls ?? 0, t = a / 24 * Math.PI * 2; for (const k of [0.5, 1, 1.5]) { q.setFromAxisAngle(new THREE.Vector3(Math.cos(t), 0, Math.sin(t)), k); actors._roll(v); } q.identity(); actors._roll(v); if ((v.flesh.rolls ?? 0) !== n0 + 1) bad++; } check('a quarter turn about any line takes the holes round', bad === 0, `${bad} of 24 lost`); }

// ── what melts is gone ──
{ const w = quiet(8), g = big(w, 'yela', 0, 0); frame(w); const v = view(g); for (let i = 0; i < 4; i++) { bite(g); frame(w); } actors._collapse(v, { x: g.x, z: g.z, r: g.r }, 1, 0); const M = actors.gobs.map((b) => b.mesh); let told = 0; for (const m of M) m.addEventListener('dispose', () => told++); const inS = M.every((m) => m.parent === scene); for (let i = 0; i < 600 && actors.gobs.length; i++) actors._stepGobs(dt); check('a melted part is taken out of the scene, and three told', inS && M.length > 1 && told === M.length && M.every((m) => !m.parent) && !actors.gobs.length, `${told} of ${M.length}`); }
check('every kind named in the recipes is a kind', Object.keys(CL.kinds).every((k) => k === 'any' || T.species[k]));

if (failed) console.log(`bigjelly: ${failed} of ${failed + passed} FAILED`); else console.log(`✔ bigjelly: ${passed} checks`);
process.exit(failed ? 1 : 0);
