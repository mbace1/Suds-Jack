// Plays machines of different speeds to js/pace.js: node sudz/test/pace.mjs
import { createPace, STEPS } from '../js/pace.js';
let bad = 0; const ok = (c, m) => { console.log(c ? '  ok  ' : ' FAIL ', m); if (!c) bad++; };
// cost: ms to draw at full sharpness; base: ms that sharpness does not change; hz: the screen
function play({ cost, base = 2, hz = 60, seconds = 60, cap = 0 }) {
  const p = createPace(), log = []; let t = 0, late = 0, tail = 0, light = false;
  while (t < seconds) {
    const need = (light ? cost * .25 : cost * p.scale ** 2) + base, slot = 1000 / hz, dt = Math.max(cap, Math.ceil(need / slot - 1e-6) * slot) / 1000;
    const s = p.frame(dt); if (s) { log.push(s === 'light' ? s : STEPS.indexOf(p.scale)); if (s === 'light') light = true; }
    t += dt; if (t > seconds - 15) { tail++; if (dt > .0195) late++; }
  }
  return { log, step: p.step, light, late: late / tail };
}
let r = play({ cost: 8 }); ok(r.log.length === 0, 'a fast machine is left at full sharpness');
r = play({ cost: 20 }); ok(!r.light && r.step > 0 && r.late < .1, `a slower one settles where it is smooth (step ${r.step}, ${r.log})`);
r = play({ cost: 20, seconds: 240 }); ok(r.log.length <= 8 && r.late < .1, `and does not keep changing its mind (${r.log.length} changes in four minutes)`);
r = play({ cost: 60 }); ok(!r.light && r.late < .1, `a weak phone goes to ${STEPS[r.step]} and is smooth`);
r = play({ cost: 200 }); ok(r.light, 'a very weak one drops the glow');
r = play({ cost: 6, cap: 33.4 }); ok(!r.light && r.step === 1, 'a phone saving its battery at 30 a second keeps its sharpness');
r = play({ cost: 5, hz: 120 }); ok(r.log.length === 0, 'a 120 a second screen is left alone');
{ const p = createPace(); for (let i = 0; i < 30; i++) p.frame(.05); for (let i = 0; i < 40; i++) p.frame(.03); const low = p.step; for (let i = 0; i < 1600; i++) p.frame(1 / 60); ok(low === 1 && p.step === 0, 'a slow start is forgiven'); for (let i = 0; i < 400; i++) p.frame(i % 30 ? 1 / 60 : 2); ok(p.step === 0, 'coming back to the tab is not a slow frame'); }
console.log(bad ? `${bad} failed` : 'pace: all passed'); process.exit(bad ? 1 : 0);
