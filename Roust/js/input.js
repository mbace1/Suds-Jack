// Keyboard + mouse, pad and touch all fill the same intent. Presses are latched so a
// tap between two frames is never lost.
import { emptyIntent } from './core/sim.js?v=8';
const LOOK = 0.0023, PITCH = [-1.2, 1.1], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STICK = 56;
export class Input {
  constructor(canvas, buttons) {
    this.canvas = canvas; this.k = {}; this.yaw = 0; this.pitch = -0.12; this.press = new Set(); this.held = new Set(); this.mouse = false; this.move = null; this.look = null; this.invert = false; this.sens = 1; this.touch = matchMedia('(pointer: coarse)').matches; this.pad = []; this.padOn = false; this.live = false; this.onPause = () => {}; this.onKey = () => {};
    const map = { Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyQ: 'dash', KeyE: 'melee', KeyR: 'swap' };
    addEventListener('keydown', e => { if (e.repeat) return; if (this.onKey(e)) { e.preventDefault(); return; } if (!this.live) return; if (map[e.code]) this.press.add(map[e.code]); if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); this.k[e.code] = true; });
    addEventListener('keyup', e => { this.k[e.code] = false; }); addEventListener('blur', () => { this.clear(); if (this.live) this.onPause(); });
    addEventListener('contextmenu', e => { if (this.live) e.preventDefault(); });
    this.shake = true; addEventListener('mousemove', e => { if (!this.live || (this.touch && !this.locked) || performance.now() < (this.quiet || 0) || Math.abs(e.movementX) + Math.abs(e.movementY) > 400) return; this.turn(e.movementX * LOOK, e.movementY * LOOK); });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; this.quiet = performance.now() + 100; if (this.locked) this.lockAt = performance.now(); else if (was && this.live && (this.lockAt > (this.since || 0) || performance.now() > this.since + 1500)) this.onPause(); }); // a lock from before this start may still be letting go: that is not the player leaving
    canvas.addEventListener('pointerdown', e => { if (!this.live) return; if (e.pointerType === 'mouse') { this.touch = false; this.lock(); if (e.button === 0) this.mouse = true; if (e.button === 2) this.press.add('melee'); return; } this.touch = true; const s = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY }; if (e.clientX < innerWidth * 0.45) { if (!this.move) this.move = s; } else if (!this.look) this.look = s; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (this.move?.id === e.pointerId) { this.move.x = e.clientX; this.move.y = e.clientY; } if (this.look?.id === e.pointerId) { this.turn((e.clientX - this.look.x) * 0.0062, (e.clientY - this.look.y) * 0.0045); this.look.x = e.clientX; this.look.y = e.clientY; } });
    const up = e => { if (e.pointerType === 'mouse' && e.button === 0) this.mouse = false; if (this.move?.id === e.pointerId) this.move = null; if (this.look?.id === e.pointerId) this.look = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('wheel', e => { if (this.live && Math.abs(e.deltaY) > 4 && performance.now() - (this.wt || 0) > 180) { this.wt = performance.now(); this.press.add(e.deltaY > 0 ? 'swap' : 'swapBack'); } }, { passive: true });
    for (const b of buttons) { const a = b.dataset.act; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); this.touch = true; b.classList.add('on'); this.press.add(a); this.held.add(a); }); const off = () => { b.classList.remove('on'); this.held.delete(a); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
  }
  // The first mouse events after a start or a pointer lock can carry a huge jump: ignore them.
  clear() { this.quiet = performance.now() + 100; this.since = performance.now(); this.k = {}; this.press.clear(); this.held.clear(); this.mouse = false; this.move = this.look = null; }
  lock() { if (this.locked || this.touch) return; try { this.canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* some frames refuse it; the mouse still turns the view */ } }
  turn(dx, dy) { const s = this.invert ? -1 : 1, k = this.sens; this.yaw -= dx * s * k; this.pitch = clamp(this.pitch - dy * k, ...PITCH); }
  // A small shake in the hands, where the pad can.
  rumble(strong, ms) { if (!this.padOn || !this.shake) return; try { const g = [...navigator.getGamepads()].find(p => p?.connected); g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: Math.min(1, strong * 1.3) })?.catch?.(() => {}); } catch { /* no motor */ } }
  // The pad in the menus: 'next', 'back', 'ok' or 'out', once per press.
  menuPad() {
    let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); } catch { /* not allowed in this frame */ } if (!g) return null; const b = n => !!g.buttons[n]?.pressed, y = (g.axes[1] || 0) + (g.axes[0] || 0), now = { next: b(13) || b(15) || y > 0.6, prev: b(12) || b(14) || y < -0.6, ok: b(0), out: b(1) || b(9) }, old = this.menuWas || now; this.menuWas = now;
    for (const n of [0, 9, 1]) this.pad[n] = b(n); for (const k in now) if (now[k] && !old[k]) { this.padOn = true; return k; } return null;
  }
  // Read once per frame.
  read(dt) {
    const i = emptyIntent(), k = this.k; let x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), z = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), sprint = !!(k.ShiftLeft || k.ShiftRight), fire = this.mouse || !!k.KeyF, guard = !!k.KeyC || this.held.has('guard');
    this.turn(((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * 2.4 * dt, ((k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0)) * 1.3 * dt);
    if (this.move) { x = (this.move.x - this.move.ox) / STICK; z = -(this.move.y - this.move.oy) / STICK; sprint = Math.hypot(x, z) > 1.15; }
    let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); } catch { /* not allowed in this frame */ }
    if (g) { const dz = v => Math.abs(v || 0) < 0.16 ? 0 : v, b = n => !!g.buttons[n] && (g.buttons[n].pressed || g.buttons[n].value > 0.35), edge = (n, a) => { if (b(n) && !this.pad[n]) { this.press.add(a); this.padOn = true; } this.pad[n] = b(n); };
      if (dz(g.axes[0]) || dz(g.axes[1])) { x = dz(g.axes[0]); z = -dz(g.axes[1]); sprint = Math.hypot(x, z) > 0.92; this.padOn = true; } this.turn(dz(g.axes[2]) * Math.abs(dz(g.axes[2])) * 3.6 * dt, dz(g.axes[3]) * Math.abs(dz(g.axes[3])) * 2.2 * dt); fire ||= b(7); guard ||= b(6); edge(0, 'jump'); edge(5, 'dash'); edge(1, 'dash'); edge(2, 'melee'); edge(3, 'swap'); edge(9, 'pause'); }
    if (this.press.has('pause')) { this.press.clear(); this.onPause(); return i; }
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
    Object.assign(i, { mx: x, mz: z, yaw: this.yaw, pitch: this.pitch, sprint, fire, guard, dash: this.press.has('dash'), jump: this.press.has('jump'), melee: this.press.has('melee'), swap: this.press.has('swap') ? 1 : this.press.has('swapBack') ? -1 : 0, assist: this.touch ? 0.93 : this.padOn ? 0.965 : 0.985, autoFire: this.touch }); this.press.clear(); return i;
  }
}
