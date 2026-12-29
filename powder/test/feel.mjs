// How each machine rides, on flat deep powder, in simulated time. Prints a
// table for a person, and fails on the few things that would be plain broken.
import { open } from './_browser.mjs';
const { page: p, base, close } = await open({ width: 100, height: 60, settle: 10, log: true });
await p.goto(`${base}/powder/models/manifest.json`);
await p.evaluate(b => { const s = document.createElement('script'); s.type = 'importmap'; s.textContent = JSON.stringify({ imports: { three: 'https://cdn.jsdelivr.net/npm/three@0.167.0/build/three.module.js', 'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.167.0/examples/jsm/' } }); document.head.append(s); }, base);
const rows = await p.evaluate(async b => {
  const T = await import('three'), { Vehicle } = await import(`${b}/powder/js/vehicle.js?v=12`), { mount, ride, FEEL } = await import(`${b}/powder/lab/feel.js?v=1`);
  const flat = { scene: new T.Scene(), height: () => 0, groundUnder: (x, z, y, o) => { o.h = 0; o.surf = 1; o.deck = false; return o; }, normalAt: (x, z, n) => n.set(0, 1, 0), surfaceAt: () => 1, rocksNear: () => [] };
  const D = 180 / Math.PI, dt = 1 / 60, out = [];
  for (const kind of ['old', ...Object.keys(FEEL)]) {
    const mk = kph => { const v = new Vehicle(flat, {}); if (kind !== 'old') mount(v, kind); else v.drive = 'rear'; v.vel.set(0, 0, -kph / 3.6); v.n1 = 1; return v; };
    const go = (v, s, f) => { for (let i = 0; i < s * 60; i++) { const c = { steer: 0, throttle: 1, brake: false, overdrive: false, lean: 0, ...f(i * dt) }; ride(v, dt, c); } };
    const r = { kind };
    { const v = mk(20); r.slowSink = 0; v.n1 = .3; go(v, 1.5, () => ({ throttle: .22 })); r.slowSink = v.sink; go(v, 14, () => ({})); r.top = v.kph; r.fastSink = v.sink; }
    for (const [n, kph, st] of [['h90', 90, .5], ['f90', 90, 1], ['h170', 170, .5], ['f170', 170, 1]]) { const v = mk(kph); go(v, 1, () => ({ throttle: .8 })); const s0 = v.speed; let t = 0, lean = null; go(v, 1.6, () => { t += dt; if (lean === null && v.roll > 0.12) lean = t; return { steer: st, throttle: .8 }; }); r[n] = { lean: v.roll * D, g: v.gLat, yaw: v.yawRate * D, slip: v.slip, kept: v.speed / s0, bite: lean }; const a = v.speed; go(v, 1.2, () => ({})); r[n].exit = v.speed - a; r[n].drift = v.slip; }
    { const v = mk(0); v.n1 = .5; r.off = []; let t = 0; go(v, 6, () => { t += dt; for (const [i, k] of [50, 100, 150].entries()) if (!r.off[i] && v.kph > k) r.off[i] = t; return {}; }); }
    { const v = mk(110); let lo = 9, hi = -9, air = 0, n = 0, L = 0, mx = 0; go(v, 12, t => { n++; lo = Math.min(lo, v.pos.y); hi = Math.max(hi, v.pos.y); air += !v.grounded; L = Math.max(L, Math.abs(v.roll)); mx = Math.max(mx, Math.abs(v.slip)); return { steer: Math.sin(t * 2 * Math.PI / 2.4) > 0 ? .8 : -.8 }; }); r.link = { kph: v.kph, heave: hi - lo, air: air / n, lean: L * D, slip: mx }; }
    { const v = mk(90); r.trace = ''; let i = 0; go(v, 1, () => ({ throttle: .8 })); go(v, 2.6, t => { if (i++ % 12 === 0) r.trace += `\n    ${t.toFixed(1)} lean ${(v.roll * D).toFixed(0)} g ${v.gLat.toFixed(2)} yaw ${(v.yawRate * D).toFixed(0)} slip ${v.slip.toFixed(1)} edge ${v.edge.toFixed(2)} load ${(v.load / 9810 / 1.3).toFixed(2)} y ${v.pos.y.toFixed(2)} pads ${v.pads.map(p => (p.f / 1000).toFixed(1))} sink ${v.pads.map(p => p.sink.toFixed(2))}`; return { steer: t < 1.7 ? 1 : 0, throttle: .8 }; }); }
    out.push(r);
  }
  return out;
}, base);
const f = (v, d = 1) => (v ?? NaN).toFixed(d);
for (const r of rows) { console.log(`\n${r.kind}: sinks ${f(r.slowSink * 100, 0)} cm at a walk, ${f(r.fastSink * 100, 0)} cm flat out; top ${f(r.top, 0)} km/h; from a standstill to 50, 100, 150: ${r.off.map(t => f(t)).join(', ')} s`);
  for (const k of ['h90', 'f90', 'h170', 'f170']) { const a = r[k]; console.log(`  ${k.padEnd(5)} lean ${f(a.lean, 0)}  g ${f(a.g, 2)}  turn ${f(a.yaw, 0)}/s  slide ${f(a.slip)}  speed kept ${f(a.kept * 100, 0)}%  on edge in ${f(a.bite, 2)} s  out of it +${f(a.exit)} m/s, slide left ${f(a.drift)}`); }
  if (process.argv.includes('--trace')) console.log(r.trace);
  console.log(`  linked turns: ${f(r.link.kph, 0)} km/h, rises and falls ${f(r.link.heave, 2)} m, in the air ${f(r.link.air * 100, 0)}%, lean ${f(r.link.lean, 0)}, slide ${f(r.link.slip)}`); }
let bad = 0; for (const r of rows.slice(1)) { const say = (ok, t) => { if (!ok) { bad++; console.log('FAIL', r.kind, t); } };
  say(r.f90.lean > 22, 'does not lean'); say(r.f90.g > 1.1, 'does not bite'); say(Math.abs(r.f170.drift) < 5 && Math.abs(r.f90.drift) < 5, 'does not come out of a turn'); say(r.slowSink > 2 * r.fastSink, 'does not float up'); say(r.off[1] < 2.6, 'is slow off the line'); say(r.link.air < 0.35, 'lives in the air'); say(r.link.slip < 14, 'lets go in linked turns'); }
console.log(bad ? `\n${bad} FAILED` : '\nPASS'); await close(); process.exit(bad ? 1 : 0);
