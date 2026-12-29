// main.js — the page round the game: the graphics card, the loop, hands, menu, camera.
import { Slime, FLOOR } from './sim.js?v=1';
import { Look } from './look.js?v=1';
import { Game, MAX } from './game.js?v=1';
import { Sound } from './audio.js?v=1';
const $ = (i) => document.getElementById(i), q = new URLSearchParams(location.search), film = q.has('film');
const mem = { get(k) { try { return localStorage.getItem('toko-slime-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('toko-slime-' + k, v); } catch {} } };
const opt = { eyes: mem.get('eyes') !== 'off', sound: mem.get('sound') !== 'off', rumble: mem.get('rumble') !== 'off', quality: mem.get('quality') ?? 'auto', numbers: q.has('stats') || mem.get('numbers') === 'on' };

// three sizes of the same jelly: how fine its grains are, how many steps a frame, how finely a ray looks. A short test at the start picks one.
export const TIERS = { fine: { gap: 0.5, steps: 8, fine: 0.85 }, tablet: { gap: 0.6, steps: 5, fine: 1.15 }, light: { gap: 0.68, steps: 5, fine: 1.5 } };
export async function boot({ canvas = $('c'), offscreen = null, tier = q.get('tier') } = {}) {
  const ad = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); if (!ad) return null;
  const dev = await ad.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: Math.min(ad.limits.maxStorageBufferBindingSize, 512 << 20), maxBufferSize: Math.min(ad.limits.maxBufferSize, 512 << 20) } });
  let ctx = null, format = 'rgba8unorm'; if (!offscreen) { ctx = canvas.getContext('webgpu'); format = navigator.gpu.getPreferredCanvasFormat(); ctx.configure({ device: dev, format, alphaMode: 'opaque' }); }
  let name = tier, test = 0;
  if (!TIERS[name]) { // sixteen steps of a full-size jelly, twice; the second one is timed
    const s = new Slime(dev, MAX, 0.6); s.place(Slime.make({ gap: 0.6, room: 64000, body: 0, kind: 0, half: [11, 11, 11], shape: () => 1 }), 0, [74, 16, 50]); Object.assign(s.bodies[0], { com: [74, 16, 50], reach: 24, alive: 1 });
    for (let i = 0; i < 2; i++) { const t = performance.now(), e = dev.createCommandEncoder(); s.step(e, 1 / 30, 16); dev.queue.submit([e.finish()]); await dev.queue.onSubmittedWorkDone(); test = (performance.now() - t) / 16; }
    for (const b of [s.ps, s.grid, s.mark, s.sh, s.st, s.uni]) b.destroy(); name = test < 0.42 ? 'fine' : test < 1.5 ? 'tablet' : 'light'; }
  const tr = TIERS[name], sim = new Slime(dev, MAX, tr.gap), look = new Look(dev, ctx, format, sim), game = new Game(sim); look.fine = tr.fine; game.eyes = opt.eyes; return { dev, sim, look, game, tier: name, steps: tr.steps, test };
}
// the camera: close to the big one while the title is up, high over the pool in play, and in again when a heart goes
export class Cam {
  constructor() { this.eye = [40, 15, 92]; this.at = [82, 13, 42]; this.fov = 34; this.t = 0; this.close = 0; }
  update(g, dt, asp) {
    this.t += dt; const h = g.hero.x, tall = asp < 1, far = tall ? 1.5 : 1; let eye, at, fov = 32, k = 2.6;
    const big = g.b[0], bc = g.sim.bodies[0].com;
    if (g.beat === 'title') { const a = -0.62 + Math.sin(this.t * 0.16) * 0.2; eye = [bc[0] + Math.sin(a) * 58 * far, 14 + 2 * Math.sin(this.t * 0.2), 40 + Math.cos(a) * 58 * far]; at = [bc[0] - (tall ? 0 : 9), Math.max(11, bc[1] * 0.75) + (tall ? -6 : 0), 40]; k = 3; }
    else if (g.beat === 'drain') { const u = Math.min(1, g.beatT / 2.5); eye = [74 - 26 * u, 74 - 40 * u, 50 + 84 - 14 * u]; at = [74, 4, 50]; k = 1.3; }
    else { const m = big.on && !big.dying ? 0.3 : 0.12, tx = 74 + (h[0] - 74) * 0.42 + (big.on ? (bc[0] - h[0]) * m * 0.5 : 0), tz = 50 + (h[2] - 50) * 0.42; const z = big.on && !big.dying ? 1.02 : 0.92; eye = [tx, 74 * z * far, tz + 74 * z * far]; at = [tx, big.on && !big.dying ? 4 + bc[1] * 0.3 : 3, tz - 1]; k = this.t < 1 ? 9 : 2.8; }
    const f = 1 - Math.exp(-dt * k); this.eye = this.eye.map((v, i) => v + (eye[i] - v) * f); this.at = this.at.map((v, i) => v + (at[i] - v) * f); this.fov += (fov - this.fov) * f;
    const s = g.shake * 0.55, n = (a) => Math.sin(this.t * a) * s; return { eye: [this.eye[0] + n(41), this.eye[1] + n(53), this.eye[2]], at: [this.at[0] + n(47), this.at[1] + n(37), this.at[2]], fov: this.fov };
  }
}
if (!film) play();
async function play() {
  const G = await boot().catch((e) => (console.error(e), null));
  if (!G) { $('menuB').remove(); $('hud').remove(); const d = document.createElement('div'); d.className = 'no'; d.innerHTML = '<div><p>This one needs WebGPU: a recent Chrome or Edge on a computer or Android phone, or Safari 26 or later.</p><a class="out" href="../">Back to the arcade</a></div>'; document.body.append(d); return; }
  const { dev, sim, look, game } = G, cv = $('c'), cam = new Cam(); let snd = null, paused = false, scale = opt.quality === 'high' ? 1 : 0.6, slow = 0, quick = 0;
  G.dev.lost.then(() => location.reload()); game.ev = (n, d) => { feel(n, d); if (snd && opt.sound) snd.play(n, d); if (n === 'hurt') hud(); if (n === 'won') end(true); if (n === 'lost') end(false); };
  const hud = () => [...$('hud').children].forEach((e, i) => e.classList.toggle('off', i >= game.hero.hits)), card = (h, p, b) => { $('h').innerHTML = h; $('p').textContent = p; $('go').textContent = b; $('card').classList.remove('hide'); };
  const touch = matchMedia('(pointer:coarse)').matches; const how = touch ? 'Left thumb moves, right thumb shoots. A quick tap on the right dashes.' : 'WASD and the mouse, or a gamepad. Space dashes. Cut your way to the heart.';
  card('TOKO<br>SLIME', how, 'Play'); $('hud').style.opacity = 0;
  const end = (won) => { $('hud').style.opacity = 0; if (won) card('Down the<br>drain.', `The heart fell in ${Math.round(game.time)} seconds.`, 'Again'); else card('Swallowed.', 'Shoot a way through before it lands on you.', 'Try again'); };
  const go = () => { if (game.over) { const lost = game.over === 'lost', at = lost && game.b[0].on; game.reset(); hud(); at ? game.start(true) : game.start(); } else if (game.beat === 'title') { game.reset(); game.start(); } $('card').classList.add('hide'); $('hud').style.opacity = 1; hud(); if (!snd) { const C = window.AudioContext ?? window.webkitAudioContext; if (C) snd = new Sound(new C()); } snd?.c.resume(); };
  $('go').onclick = go;
  const labels = () => { for (const b of document.querySelectorAll('[data-k]')) b.lastChild.textContent = b.dataset.k === 'quality' ? { auto: 'Auto', high: 'High', low: 'Light' }[opt.quality] : opt[b.dataset.k] ? 'On' : 'Off'; }; labels();
  const menu = (on) => { paused = on; $('menu').hidden = !on; if (on) $('back').focus(); }; $('menuB').onclick = () => menu(true); $('back').onclick = () => menu(false); $('again').onclick = () => { menu(false); game.reset(); hud(); cam.t = 0; $('hud').style.opacity = 0; card('TOKO<br>SLIME', how, 'Play'); };
  document.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { const k = b.dataset.k; if (k === 'quality') { opt.quality = { auto: 'high', high: 'low', low: 'auto' }[opt.quality]; scale = { auto: 0.6, high: 1, low: 0.4 }[opt.quality]; mem.set(k, opt.quality); } else { opt[k] = !opt[k]; mem.set(k, opt[k] ? 'on' : 'off'); } game.eyes = opt.eyes; labels(); redraw = 2; });
  // hands
  const keys = new Set(), mouse = { x: 0, y: 0, down: false, seen: false }, L = { id: null }, R = { id: null }; let dash = false, padDash = false, redraw = 0;
  addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') { menu(!paused); return; } if (e.target.closest?.('button,a')) return; keys.add(e.code); if (e.code === 'Space') { dash = true; e.preventDefault(); } if (e.code === 'Enter' && !$('card').classList.contains('hide')) go(); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { if (e.button === 2) dash = true; else mouse.down = true; mouse.seen = true; return; } const s = e.clientX < innerWidth / 2 ? L : R; if (s.id === null) Object.assign(s, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now() }); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; return; } for (const s of [L, R]) if (s.id === e.pointerId) { s.x = e.clientX; s.y = e.clientY; } });
  const up = (e) => { if (e.pointerType === 'mouse') { mouse.down = false; return; } for (const s of [L, R]) if (s.id === e.pointerId) { if (s === R && performance.now() - s.t < 200 && Math.hypot(s.x - s.x0, s.y - s.y0) < 14) dash = true; s.id = null; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  const stick = (s) => { if (s.id === null) return null; const d = [(s.x - s.x0) / 46, (s.y - s.y0) / 46], l = Math.hypot(...d); return l < 0.18 ? [0, 0] : l > 1 ? [d[0] / l, d[1] / l] : d; };
  const input = () => {
    const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); let lean = false, move = [k('KeyD') - k('KeyA'), k('KeyS') - k('KeyW')], aim = [k('ArrowRight') - k('ArrowLeft'), k('ArrowDown') - k('ArrowUp')], fire = !!(aim[0] || aim[1]); const l = stick(L), r = stick(R); if (l) move = l; if (r) { aim = r; fire = Math.hypot(...r) > 0.2 || performance.now() - R.t > 200; }
    const p = pad(); if (p) {
      const dz = (x = 0, y = 0) => { const l = Math.hypot(x, y); if (l < 0.14) return null; const k = Math.min(1, (l - 0.14) / 0.78); return [x / l * k, y / l * k]; }, a = dz(p.axes[0], p.axes[1]), b = dz(p.axes[2], p.axes[3]), on = (i) => (p.buttons[i]?.value ?? 0) > 0.35 || p.buttons[i]?.pressed;
      if (a) move = a; else if (on(12) || on(13) || on(14) || on(15)) { move = [on(15) - on(14), on(13) - on(12)]; } if (b) { aim = b; fire = Math.hypot(...b) > 0.25; lean = true; }
      const d = [0, 4, 5, 6, 7].some(on); if (d && !padDash) dash = true; padDash = d; }
    if (mouse.down && !fire) { // the mouse points at a place on the floor
      const c = view, sub = (a, b) => a.map((v, i) => v - b[i]), nm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], f = nm(sub(c.at, c.eye)), rt = nm(cr(f, [0, 1, 0])), u = cr(rt, f), t = Math.tan(c.fov * Math.PI / 360), X = (mouse.x / innerWidth * 2 - 1) * t * innerWidth / innerHeight, Y = (1 - mouse.y / innerHeight * 2) * t, d = f.map((v, i) => v + rt[i] * X + u[i] * Y), w = (FLOOR + 3 - c.eye[1]) / d[1]; aim = [c.eye[0] + d[0] * w - game.hero.x[0], c.eye[2] + d[2] * w - game.hero.x[2]]; fire = true; }
    const o = { move, aim: fire ? aim : null, fire, dash, lean }; dash = false; return o; };
  // a pad: DualSense over Bluetooth or cable. Rumble only where the browser can (Safari on iPad may not): it is an extra, never a cue on its own
  const pad = () => { try { for (const g of navigator.getGamepads?.() ?? []) if (g?.connected) return g; } catch {} return null; };   // (inside a frame a browser may refuse pads outright)
  let rumT = 0, rumP = 0; const rumble = (ms, strong, weak, pr) => { if (!opt.rumble) return; const now = performance.now(); if (now < rumT && pr <= rumP) return; const v = pad()?.vibrationActuator; if (!v?.playEffect) return; rumT = now + ms; rumP = pr; try { v.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch {} };
  const feel = (n, d) => { const big = d === 0 || d?.i === 0; if (n === 'wet') rumble(45, 0.05, Math.min(0.5, 0.15 + d / 900), 0); else if (n === 'land') rumble(big ? 180 : 60, big ? 0.9 : 0.25, 0.2, big ? 3 : 1); else if (n === 'dash') rumble(80, 0.1, 0.6, 2); else if (n === 'heart') rumble(160, 0.5, 1, 4); else if (n === 'hurt') rumble(300, 1, 0.8, 6); else if (n === 'burst') rumble(big ? 900 : 140, big ? 1 : 0.5, big ? 0.6 : 0.4, 5); };
  let hadPad = false, padSaid = false; const padText = (g) => (/dualsense|054c|playstation|wireless controller/i.test(g.id) ? 'Left stick moves, right stick shoots, R2 or \u2715 dashes. Options opens the menu.' : 'Left stick moves, right stick shoots, right trigger dashes.');
  let view = cam.update(game, 0, innerWidth / innerHeight), last = performance.now(), acc = 0; document.addEventListener('visibilitychange', () => { if (document.hidden && game.beat !== 'title' && !game.over) menu(true); });
  // the pad works the cards and the menu too: cross chooses, circle goes back, options opens, the d-pad or the left stick walks
  let was = []; const padMenu = () => { const p = pad(); if (!p) { hadPad = false; return; } if (!hadPad) { hadPad = true; if (!padSaid && game.beat === 'title') { padSaid = true; $('p').textContent = padText(p); } $('rumB').hidden = !p.vibrationActuator?.playEffect; }
    const b = p.buttons.map((x) => x.pressed), y = p.axes[1] ?? 0; b[90] = y < -0.6 || b[12]; b[91] = y > 0.6 || b[13]; const hit = (i) => b[i] && !was[i], open = !$('menu').hidden, up = !$('card').classList.contains('hide');
    if (hit(9)) { if (up) go(); else menu(!open); } else if (open) { const L = [...$('menu').querySelectorAll('button:not([hidden]),a')]; let i = L.indexOf(document.activeElement); if (hit(90)) L[(i + L.length - 1) % L.length].focus(); if (hit(91)) L[(i + 1) % L.length].focus(); if (hit(0)) { L[Math.max(0, i)].click(); padDash = true; } if (hit(1)) menu(false); } else if (up && (hit(90) || hit(91))) (document.activeElement === $('home') ? $('go') : $('home')).focus(); else if (up && hit(0)) { if (document.activeElement === $('home')) $('home').click(); else { go(); padDash = true; } } was = b; };
  // ?stats: what this device manages, to read off a screen
  const st = Object.assign(document.createElement('pre'), { style: 'position:fixed;left:18px;top:48px;margin:0;font:600 13px/1.4 ui-monospace,monospace;text-shadow:0 1px 3px #000;pointer-events:none' }); $('hud').after(st); let fr = 0, frT = performance.now(), worst = 0, gpu = 0;
  let flying = 0;
  const frame = (now) => {
    requestAnimationFrame(frame); if (flying > 1) return;   // never more than two pictures waiting: what you see is what your hands just did
    const real = Math.min(0.1, (now - last) / 1000); worst = Math.max(worst, real); last = now; padMenu(); if (paused && redraw-- <= 0) return;
    if (opt.quality === 'auto') { if (real > 0.021 && real < 0.09) { slow++; quick = 0; } else if (real < 0.0178) { quick++; slow = Math.max(0, slow - 1); } if (slow > 20 && scale > 0.34) { scale = Math.max(0.34, scale * 0.85); slow = 0; } if (quick > 240 && scale < 0.85) { scale = Math.min(0.85, scale * 1.12); quick = 0; } }
    const dpr = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } look.size(Math.max(16, Math.round(W * scale / 8) * 8), Math.max(16, Math.round(H * scale / 8) * 8));
    if (!paused) { acc += real; let n = 0; while (acc >= 1 / 60 && n < 2) { acc -= 1 / 60; n++; game.step(1 / 60, input()); const e = dev.createCommandEncoder(); sim.step(e, 1 / 60, G.steps); const r = sim.readBegin(e); dev.queue.submit([e.finish()]); if (r) sim.readEnd(r).then((s) => game.read(s)); } if (acc > 0.05) acc = 0; if (!n) return; }   // a 120 Hz screen still draws 60 pictures: the second one would show nothing new
    view = cam.update(game, paused ? 0 : 1 / 60 * Math.max(1, Math.round(real * 60)), innerWidth / innerHeight); look.frame({ ...view, ex: 0.62 }, game.scene()); flying++; dev.queue.onSubmittedWorkDone().then(() => { flying--; }); window.__slime.frames++;
    st.hidden = !opt.numbers; { fr++; if (fr % 20 === 0) { const t = performance.now(); dev.queue.onSubmittedWorkDone().then(() => { gpu = performance.now() - t; }); } if (now - frT > 1000) { st.textContent = `${(fr * 1000 / (now - frT)).toFixed(0)} fps · worst ${(worst * 1000).toFixed(0)} ms · queue ${gpu.toFixed(0)} ms\n${G.tier} · test ${G.test.toFixed(2)} ms a step · ${G.steps} steps · picture ${look.w}×${look.h} · storeys ${sim.top.toFixed(0)}`; fr = 0; frT = now; worst = 0; } }
  };
  window.__slime = { game, sim, look, cam, frames: 0 }; requestAnimationFrame(frame);
}
