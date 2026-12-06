// INPUT — two halves of one keyboard, up to four gamepads and one touch
// screen, each a DEVICE.
// A device is a seat on the couch; main.js decides which tuber it drives.
// Every pad is read here, not just the first: this is a couch.

const DEAD = 0.2;
const dz = v => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

const KB = {
  kb1: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'Space', hop: 'ShiftLeft', label: 'WASD', help: 'WASD paddle · SPACE use weapon · L-SHIFT hop' },
  kb2: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', fire: 'Enter', hop: 'ShiftRight', label: 'ARROWS', help: 'ARROWS paddle · ENTER use weapon · R-SHIFT hop' },
};
const BLOCK = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter']);

export class Input {
  constructor() {
    this.down = new Set(); this.hit = new Set();
    this.padPrev = [{}, {}, {}, {}]; this.padHit = [{}, {}, {}, {}]; this.pads = [null, null, null, null];
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (BLOCK.has(e.code)) e.preventDefault();
      if (!e.repeat) this.hit.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    this.touch = { seen: false, mx: 0, mz: 0, fire: false, hop: false, tap: false, pause: false, id: null, ox: 0, oy: 0 };
    addEventListener('touchstart', e => {
      const T = this.touch;
      if (!T.seen) { T.seen = true; if (this.onTouch) this.onTouch(); }
      if (!(e.target instanceof Element && e.target.closest('[data-act], .tbtn'))) T.tap = true;
    }, { passive: true });
  }
  // A floating stick on the left of the glass, two buttons on the right.
  // main.js owns the elements; this only reads fingers off them.
  attachTouch({ zone, base, knob, use, hop, pause }) {
    const T = this.touch, R0 = 56;
    const place = (x, y) => { knob.style.transform = `translate(${x}px, ${y}px)`; };
    const end = e => {
      for (const c of e.changedTouches) if (c.identifier === T.id) { T.id = null; T.mx = T.mz = 0; base.style.opacity = 0; place(0, 0); }
    };
    zone.addEventListener('touchstart', e => {
      e.preventDefault();
      if (T.id !== null) return;
      const c = e.changedTouches[0];
      T.id = c.identifier; T.ox = c.clientX; T.oy = c.clientY;
      base.style.left = c.clientX + 'px'; base.style.top = c.clientY + 'px'; base.style.opacity = 1;
    }, { passive: false });
    zone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const c of e.changedTouches) {
        if (c.identifier !== T.id) continue;
        let dx = (c.clientX - T.ox) / R0, dy = (c.clientY - T.oy) / R0;
        const l = Math.hypot(dx, dy);
        if (l > 1) { dx /= l; dy /= l; }
        T.mx = Math.abs(dx) < 0.15 ? 0 : dx; T.mz = Math.abs(dy) < 0.15 ? 0 : dy;
        place(dx * R0, dy * R0);
      }
    }, { passive: false });
    zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
    const hold = (el, on, off) => {
      el.addEventListener('touchstart', e => { e.preventDefault(); el.classList.add('on'); on(); }, { passive: false });
      const up = e => { e.preventDefault(); el.classList.remove('on'); if (off) off(); };
      el.addEventListener('touchend', up, { passive: false }); el.addEventListener('touchcancel', up, { passive: false });
    };
    hold(use, () => { T.fire = true; }, () => { T.fire = false; });
    hold(hop, () => { T.hop = true; });
    hold(pause, () => { T.pause = true; });
  }
  // a buzz in the hand of whoever it happened to
  rumble(dev, ms = 120, strong = 0.6) {
    try {
      if (dev === 'touch') { if (navigator.vibrate) navigator.vibrate(ms); return; }
      const p = dev && dev.startsWith('pad') ? this.pads[+dev.slice(3)] : null;
      if (p && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 });
    } catch { /* a pad without a motor is fine */ }
  }
  // once per frame, before anything asks
  poll() {
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 4; i++) {
      const p = list[i] && list[i].connected ? list[i] : null;
      this.pads[i] = p;
      const now = {}, hit = {};
      if (p) for (const b of [0, 1, 2, 3, 5, 7, 8, 9]) { now[b] = !!(p.buttons[b] && (p.buttons[b].pressed || p.buttons[b].value > 0.4)); hit[b] = now[b] && !this.padPrev[i][b]; }
      this.padPrev[i] = now; this.padHit[i] = hit;
    }
  }
  endFrame() { this.hit.clear(); const T = this.touch; T.tap = T.hop = T.pause = false; }
  devices() { const d = ['kb1', 'kb2']; this.pads.forEach((p, i) => p && d.push('pad' + i)); if (this.touch.seen) d.push('touch'); return d; }
  label(dev) { return KB[dev] ? KB[dev].label : dev === 'touch' ? 'TOUCH' : 'PAD ' + (+dev.slice(3) + 1); }
  help(dev) { return KB[dev] ? KB[dev].help : dev === 'touch' ? 'drag LEFT to paddle · USE · HOP' : 'L-STICK paddle · R-STICK aim · RT use weapon · A hop'; }
  // menu-level edges: 'join' | 'back' | 'bot' | 'pause'
  pressed(dev, what) {
    if (KB[dev]) {
      if (what === 'join') return this.hit.has(KB[dev].fire);
      if (what === 'back') return dev === 'kb1' ? this.hit.has('Backspace') : this.hit.has('Delete');
      if (what === 'bot') return dev === 'kb1' && this.hit.has('KeyB');
      if (what === 'pause') return dev === 'kb1' && this.hit.has('Escape');
      return false;
    }
    if (dev === 'touch') return what === 'join' ? this.touch.tap : what === 'pause' ? this.touch.pause : false;
    const h = this.padHit[+dev.slice(3)];
    return !!h[{ join: 0, back: 1, bot: 3, pause: 9 }[what]];
  }
  anyPressed(what) { return this.devices().some(d => this.pressed(d, what)); }
  // the control struct sim.js reads; `edge` is true on the first step of a frame
  read(dev, out, edge) {
    out.mx = out.mz = out.ax = out.az = 0; out.fire = out.hop = false;
    if (KB[dev]) {
      const k = KB[dev], d = this.down;
      out.mx = (d.has(k.right) ? 1 : 0) - (d.has(k.left) ? 1 : 0);
      out.mz = (d.has(k.down) ? 1 : 0) - (d.has(k.up) ? 1 : 0);
      out.fire = d.has(k.fire); out.hop = edge && this.hit.has(k.hop);
      out.aimMove = true; out.assist = 0.5;         // no aim stick: aim where you paddle, and get more help
      return out;
    }
    if (dev === 'touch') {
      const T = this.touch;
      out.mx = T.mx; out.mz = T.mz; out.fire = T.fire; out.hop = edge && T.hop;
      out.aimMove = true; out.assist = 0.55;
      return out;
    }
    const i = +dev.slice(3), p = this.pads[i];
    if (!p) return out;
    out.mx = dz(p.axes[0] || 0); out.mz = dz(p.axes[1] || 0);
    out.ax = dz(p.axes[2] || 0); out.az = dz(p.axes[3] || 0);
    out.fire = !!(this.padPrev[i][7] || this.padPrev[i][5] || this.padPrev[i][2]);
    out.hop = edge && !!this.padHit[i][0];
    out.aimMove = true; out.assist = 0.24;
    return out;
  }
}
