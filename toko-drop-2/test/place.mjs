#!/usr/bin/env node
// place.mjs — where a gel is torn changes how its jelly behaves (v191: render/place.js). Bare node.
//   every arcade world and rule gives its own numbers and nothing leaks from the last one; the current carries what lies on
//   the floor as far as it says and nothing in the air; pieces skate on ice and stop on stone, sink slowly in the deep and
//   melt sooner on the boiler; ice holds no thread; and the world is never written
import { TUNING } from '../js/tuning.js?v=194';
import { PLACE, setPlace, placeOf, carried } from '../js/render/place.js?v=194';
import { TearSim } from '../js/render/tear-sim.js?v=194';
import { Flesh } from '../js/render/flesh.js?v=194';
import { fracture, BREAKS } from '../js/render/fracture.js?v=194';

let bad = 0, n = 0; const check = (what, ok, more = '') => { n++; if (!ok) { bad++; console.log(`✘ ${what} ${more}`); } };
const P = TUNING.death.place, L = TUNING.worlds.list, arcade = (id, rule = null) => ({ mode: 'arcade', world: L.findIndex((x) => x.id === id) + 1, rule });
for (const id of Object.keys(P.of)) check(`${id} is a world`, L.some((x) => x.id === id));
for (const r of Object.values(TUNING.campaign.worlds).map((x) => x.rule).filter(Boolean)) check(`the rule ${r} has its jelly`, !!P.of[P.rule[r]]);
setPlace(arcade('ice', { kind: 'slip' })); check('the ice is stiff and slick', PLACE.name === 'ice' && PLACE.soft > 2 && PLACE.friction < 0.1);
setPlace(arcade('grid')); check('and nothing of it is left on the grid', PLACE.name === null && PLACE.soft === 1 && PLACE.friction === 1 && PLACE.cx === 0 && PLACE.thread === 1);
check('a campaign room on the neon grid plays by its rule', placeOf({ room: {}, rule: { kind: 'slip' } }, 'grid') === 'ice'); check('and one with no rule by its look', placeOf({ room: {}, rule: null }, 'sewer') === 'sewer'); check('THE CORE by the rule it is in', placeOf(arcade('core', { kind: 'dark', cycle: true })) === 'deep');
const w = Object.freeze({ mode: 'arcade', world: 6, rule: Object.freeze({ kind: 'current', angle: 0.7 }) }); let wrote = false; try { setPlace(w); } catch { wrote = true; } check('the world is only read', !wrote);
check('the current carries', Math.abs(Math.hypot(...carried(3, 3)) - TUNING.campaign.rules.current.speed * P.carry.current) < 1e-9);
setPlace(arcade('boiler', { kind: 'updraft', pushT: 0 })); check('the updraft only while it blows', carried(3, 0)[0] === 0); setPlace(arcade('boiler', { kind: 'updraft', pushT: 0.4 })); check('and then outward', carried(3, 0)[0] > 1 && carried(-3, 0)[0] < -1);

// one kill at the origin, shot along +x: where its pieces are, and how they went
const shapes = new Map(), F = (way) => { if (!shapes.has(way)) shapes.set(way, fracture('cube', way, 1)); return shapes.get(way); };
const kill = (world, s = 1.2, r = 0.7) => { let far = 0, high = 0, gone = 0, held = 0, melted = 0, m = 0, fine = true; for (let t = 0; t < 30; t++) { setPlace(world); const S = new TearSim(); S.add(F(1), 'cube:1', { x: 0, z: 0, scale: [r, r, r], yaw: 0, dir: [1, 0], hex: 0xffffff, r }); const all = S.pieces.slice(); held += S.bonds.length; for (let i = 0; i < s * 60; i++) { S.step(1 / 60, 30, 30); if (i === 36) for (const p of all) melted += S.melt(p); } for (const p of all) { m++; far += Math.hypot(p.c[0], p.c[2]); high += p.c[1]; if (p.gone) gone++; fine &&= p.X.every(Number.isFinite); } } return { far: far / m, high: high / m, gone: gone / m, held, melted: melted / m, fine }; };
const stone = kill(arcade('grid')), ice = kill(arcade('ice', { kind: 'slip' })), deep = kill(arcade('deep', { kind: 'dark' }), 0.5), stone5 = kill(arcade('grid'), 0.5), hot = kill(arcade('boiler', { kind: 'updraft', pushT: 0 })), river = kill(arcade('river', { kind: 'current', angle: 0 }));
check('nothing blows up anywhere', [stone, ice, deep, hot, river].every((q) => q.fine)); check('pieces skate on the ice', ice.far > stone.far * 1.3, `${ice.far.toFixed(2)} ${stone.far.toFixed(2)}`); check('no thread holds frozen jelly', ice.held === 0 && stone.held > 0);
check('they hang in the deep', deep.high > stone5.high * 1.3, `${deep.high.toFixed(2)} ${stone5.high.toFixed(2)}`); check('they run sooner on the hot plates', hot.melted > stone.melted + 0.15, `${hot.melted.toFixed(2)} ${stone.melted.toFixed(2)}`); check('the river takes them', river.far > stone.far + 0.8, `${river.far.toFixed(2)} ${stone.far.toFixed(2)}`);
// the big ones' flesh takes the same
const fall = (world) => { setPlace(world); const f = new Flesh('cube'); f.end(); f.release((x, y, z, O) => { O[0] = x; O[1] = y; O[2] = z; }); f.soft = TUNING.death.flesh.die.stiff; for (let i = 0; i < 60; i++) f.step(1 / 60, 1); let x = 0, m = 0; for (let q = 0; q < f.X.length; q += 3) { x += f.X[q]; m++; } return { x: x / m, fine: f.X.every(Number.isFinite) }; };
const a = fall(arcade('grid')), b = fall(arcade('river', { kind: 'current', angle: 0 })), c = fall(arcade('ice', { kind: 'slip' })), d = fall(arcade('boiler', { kind: 'updraft', pushT: 0 })); check('the big ones too', b.x > a.x + 1 && [a, b, c, d].every((q) => q.fine), `${a.x.toFixed(2)} ${b.x.toFixed(2)}`);
P.on = false; setPlace(arcade('ice', { kind: 'slip' })); check('off, it is v190 everywhere', PLACE.soft === 1 && PLACE.friction === 1 && PLACE.thread === 1); P.on = true;
console.log(bad ? `place: ${bad} of ${n} FAILED` : `✔ place: ${n} checks passed`); process.exit(bad ? 1 : 0);
