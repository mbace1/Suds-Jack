#!/usr/bin/env node
// ending.mjs — the campaign's ending in bare node (js/ending.js, tuning/ending.js): what it lays on the floor, in what
// order and for how long, with a stand-in for the goo.
//
//   node test/ending.mjs
import { TUNING as T } from '../js/tuning.js?v=199';
import { ending } from '../js/ending.js?v=199';

let failed = 0, passed = 0;
const check = (claim, ok, detail = '') => { if (ok) { passed++; return; } failed++; console.log(`  ✗ ${claim}${detail ? ` — ${detail}` : ''}`); };
const E = T.ending, W = T.campaign.worlds, worlds = W.map((w, i) => ({ kind: w.rooms.at(-1).finale, hex: E.hues[i] })), box = { hx: 19, hz: 11 };
const run = (o = {}, dt = 1 / 60) => {
  const pours = [], sprays = [], bursts = [], goo = { pour: (x, z, rad, vol, hex) => pours.push({ x, z, rad, vol, hex }), spray: (x, y, z, n, hex) => sprays.push(hex) };
  const F = ending({ at: { x: 0, z: 0 }, box, worlds, goo, burst: (w, i) => bursts.push([w.kind, i, F2.t]), ...o }), F2 = F; let n = 0, back = 0, fell = false;
  while (!F.done && n++ < 9999) { F.step(dt); if (F.back < back - 1e-9) fell = true; back = F.back; }
  return { F, pours, sprays, bursts, back, fell };
};

check('a colour for every world, each its own', E.hues.length === W.length && new Set(E.hues).size === W.length, `${E.hues.length} for ${W.length}`);
const a = run();
check('it ends by itself, OMEGA\'s death and all, in about ten seconds', a.F.done && a.F.t + T.flow.wonBeat > 6 && a.F.t + T.flow.wonBeat < 11, (a.F.t + T.flow.wonBeat).toFixed(1));
check('every world bursts once, in the campaign\'s order, each as its own boss', a.bursts.map((b) => b[0]).join() === W.map((w) => w.rooms.at(-1).finale).join() && a.bursts.every((b, i) => !i || b[2] > a.bursts[i - 1][2]), JSON.stringify(a.bursts));
for (const at of [{ x: 0, z: 0 }, { x: 16, z: -8 }]) {
  const r = run({ at }), out = r.pours.filter((p) => Math.abs(p.x) > box.hx + 2.5 || Math.abs(p.z) > box.hz + 2.5);
  check(`from (${at.x}, ${at.z}): every world's jelly gets to the floor and stays on it`, worlds.every((w) => r.pours.filter((p) => p.hex === w.hex).length > 20) && !out.length && r.pours.every((p) => [p.x, p.z, p.rad, p.vol].every(Number.isFinite) && p.rad > 0 && p.vol > 0), `${out.length} off it`);
}
check('…and reaches the walls', worlds.every((w) => a.pours.some((p) => p.hex === w.hex && (Math.abs(p.x) > box.hx - 2 || Math.abs(p.z) > box.hz - 2))));
check('the camera draws back, and never forward again', Math.abs(a.back - E.back) < 1e-6 && !a.fell, String(a.back));
const slow = run({}, 0.1);
check('a slow phone sees the same jelly', Math.abs(slow.pours.length - a.pours.length) < a.pours.length * 0.12, `${slow.pours.length} against ${a.pours.length}`);
const c = run({ calm: true });
check('REDUCE MOTION: the camera stays, nothing is thrown, and it is shorter', c.back === 0 && !c.sprays.length && c.F.t < a.F.t && worlds.every((w) => c.pours.some((p) => p.hex === w.hex)));
const flat = []; run({ goo: null, splats: { puddle: (x, z, r, hex) => flat.push(hex) } });
check('with the goo off it paints 1.x\'s puddles', new Set(flat).size === W.length);

console.log(failed ? `\n✗ ending: ${failed} failed, ${passed} passed` : `✔ ending: ${passed} checks`);
process.exit(failed ? 1 : 0);
