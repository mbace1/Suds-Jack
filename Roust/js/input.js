// Keyboard + mouse, pad and touch all fill the same intent. Presses are latched so a
// tap between two frames is never lost.
import { emptyIntent } from './core/sim.js?v=18';
const LOOK = 0.0023, PITCH = [-1.2, 1.1], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STICK = 56;
export class Input {
  constructor(canvas, buttons) {
    this.canvas = canvas; this.k = {}; this.yaw = 0; this.pitch = -0.12; this.press = new Set(); this.held = new Set(); this.mouse = false; this.move = null; this.look = null; this.invert = false; this.sens = 1; this.touch = matchMedia('(pointer: coarse)').matches; this.pad = []; this.padOn = false; this.live = false; this.onPause = () => {}; this.onKey = () => {}; this.onGone = () => {}; this.slow = 1; this.ps = false; this.load = 0;
    addEventListener('gamepadconnected', e => this.name(e.gamepad)); addEventListener('gamepaddisconnected', () => { const was = this.padOn; this.padOn = false; if (was && this.live) this.onGone(); });
    const map = { Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyQ: 'dash', KeyE: 'melee', KeyR: 'swap' };
    addEventListener('keydown', e => { if (e.repeat) return; this.padOn = false; if (this.onKey(e)) { e.preventDefault(); return; } if (!this.live) return; if (map[e.code]) this.press.add(map[e.code]); if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); this.k[e.code] = true; });
    addEventListener('keyup', e => { this.k[e.code] = false; }); addEventListener('blur', () => { this.clear(); if (this.live) this.onPause(); });
    addEventListener('contextmenu', e => { if (this.live) e.preventDefault(); });
    this.shake = true; addEventListener('mousemove', e => { if (!this.live || (this.touch && !this.locked) || performance.now() < (this.quiet || 0) || Math.abs(e.movementX) + Math.abs(e.movementY) > 400) return; this.turn(e.movementX * LOOK, e.movementY * LOOK); });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; this.quiet = performance.now() + 100; if (this.locked) this.lockAt = performance.now(); else if (was && this.live && (this.lockAt > (this.since || 0) || performance.now() > this.since + 1500)) this.onPause(); }); // a lock from before this start may still be letting go: that is not the player leaving
    canvas.addEventListener('pointerdown', e => { if (!this.live) return; if (e.pointerType === 'mouse') { this.touch = false; this.lock(); if (e.button === 0) this.mouse = true; if (e.button === 2) this.press.add('melee'); return; } this.touch = true; this.padOn = false; const s = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY }; if (e.clientX < innerWidth * 0.45) { if (!this.move) this.move = s; } else if (!this.look) this.look = s; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (this.move?.id === e.pointerId) { this.move.x = e.clientX; this.move.y = e.clientY; } if (this.look?.id === e.pointerId) { this.turn((e.clientX - this.look.x) * 0.0062, (e.clientY - this.look.y) * 0.0045); this.look.x = e.clientX; this.look.y = e.clientY; } });
    const up = e => { if (e.pointerType === 'mouse' && e.button === 0) this.mouse = false; if (this.move?.id === e.pointerId) this.move = null; if (this.look?.id === e.pointerId) this.look = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('wheel', e => { if (this.live && Math.abs(e.deltaY) > 4 && performance.now() - (this.wt || 0) > 180) { this.wt = performance.now(); this.press.add(e.deltaY > 0 ? 'swap' : 'swapBack'); } }, { passive: true });
    for (const b of buttons) { const a = b.dataset.act; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); this.touch = true; b.classList.add('on'); this.padOn = false; this.press.add(a); this.held.add(a); }); const off = () => { b.classList.remove('on'); this.held.delete(a); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
  }
  // The first mouse events after a start or a pointer lock can carry a huge jump: ignore them.
  clear() { this.quiet = performance.now() + 100; this.since = performance.now(); this.k = {}; this.press.clear(); this.held.clear(); this.mouse = false; this.move = this.look = null; }
  lock() { if (this.locked || this.touch || this.padOn) return; try { this.canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* some frames refuse it; the mouse still turns the view */ } }
  turn(dx, dy) { const s = this.invert ? -1 : 1, k = this.sens; this.yaw -= dx * s * k; this.pitch = clamp(this.pitch - dy * k, ...PITCH); }
  // Whose buttons to draw. Apple names a DualSense differently from the rest.
  name(g) { const n = g?.id || ''; this.ps = /dualsense|dualshock|playstation|054c/i.test(n) || (/wireless controller/i.test(n) && !/xbox/i.test(n)); }
  pads() { let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected) || null; } catch { /* not allowed in this frame */ } if (g && g.id !== this.was) { this.was = g.id; this.name(g); } return g; }
  // A small shake in the hands, where the pad and the browser can. A light one never cuts off a strong one, and nothing is told by shake alone.
  rumble(strong, ms, weak = Math.min(1, strong * 1.3)) { if (!this.padOn || !this.shake) return; const now = performance.now(), k = strong + weak * 0.4; if (now < (this.busy || 0) && k < this.load) return; this.busy = now + ms; this.load = k; try { this.pads()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch { /* no motor */ } }
  // The pad in the menus: 'next', 'back', 'ok' or 'out', once per press.
  menuPad() {
    const g = this.pads(); if (!g) return null; const b = n => !!g.buttons[n]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, now = { next: b(13) || y > 0.6, prev: b(12) || y < -0.6, right: b(15) || (x > 0.6 && Math.abs(y) < 0.5), left: b(14) || (x < -0.6 && Math.abs(y) < 0.5), ok: b(0), out: b(1) || b(9) }, old = this.menuWas || now; this.menuWas = now;
    for (const n of [0, 9, 1]) this.pad[n] = b(n); for (const k in now) if (now[k] && !old[k]) { this.padOn = true; return k; } return null;
  }
  // Read once per frame.
  read(dt) {
    const i = emptyIntent(), k = this.k; let x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), z = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), sprint = !!(k.ShiftLeft || k.ShiftRight), fire = this.mouse || !!k.KeyF, guard = !!k.KeyC || this.held.has('guard');
    this.turn(((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 2.4 * dt, ((k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0)) * 1.3 * dt);
    if (this.move) { x = (this.move.x - this.move.ox) / STICK; z = -(this.move.y - this.move.oy) / STICK; sprint = Math.hypot(x, z) > 1.15; }
    const g = this.pads(); this.menuWas = null; // a button still held from play must not also press something in the menu
    if (g) { // round dead zones, so slow diagonal aim is smooth; fine near the middle, fast at the edge; heavier on a target
      const stick = (i, dead) => { const a = g.axes[i] || 0, c = g.axes[i + 1] || 0, l = Math.hypot(a, c); if (l < dead) return [0, 0, 0]; const k = Math.min(1, (l - dead) / (0.96 - dead)); return [a / l * k, c / l * k, k]; }, b = n => !!g.buttons[n] && (g.buttons[n].pressed || g.buttons[n].value > 0.3), edge = (n, a) => { if (b(n) && !this.pad[n]) { this.press.add(a); this.padOn = true; } this.pad[n] = b(n); };
      const [lx, ly, l] = stick(0, 0.14), [rx, ry, k] = stick(2, 0.11); if (l) { x = lx; z = -ly; sprint = l > 0.92; this.padOn = true; } if (k) this.padOn = true; this.whip = k > 0.96 ? Math.min(1, (this.whip || 0) + dt * 2.2) : 0; const v = k ? (0.25 + 0.75 * k * k) * this.slow * dt : 0; this.turn(rx * v * (3.7 + this.whip * 1.9), ry * v * 2.3); if (b(7) || b(6)) this.padOn = true; fire ||= b(7); guard ||= b(6); edge(0, 'jump'); edge(5, 'dash'); edge(1, 'dash'); edge(2, 'melee'); edge(3, 'swap'); edge(9, 'pause'); }
    if (this.press.has('pause')) { this.press.clear(); this.onPause(); return i; }
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
    Object.assign(i, { mx: x, mz: z, yaw: this.yaw, pitch: this.pitch, sprint, fire, guard, dash: this.press.has('dash'), jump: this.press.has('jump'), melee: this.press.has('melee'), swap: this.press.has('swap') ? 1 : this.press.has('swapBack') ? -1 : 0, assist: this.padOn ? 0.965 : this.touch ? 0.93 : 0.985, autoFire: this.touch && !this.padOn }); this.press.clear(); return i;
  }
}
