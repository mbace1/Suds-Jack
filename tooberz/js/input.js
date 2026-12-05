// INPUT — two halves of one keyboard and up to four gamepads, each a DEVICE.
// A device is a seat on the couch; main.js decides which tuber it drives.
// hub/pad.js reads only the first pad, which is right for a menu and wrong
// for a couch, so this reads them all itself.

const DEAD = 0.2;
const dz = v => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

const KB = {
  kb1: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'Space', hop: 'ShiftLeft', label: 'WASD', help: 'WASD paddle · SPACE sling · L-SHIFT hop' },
  kb2: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', fire: 'Enter', hop: 'ShiftRight', label: 'ARROWS', help: 'ARROWS paddle · ENTER sling · R-SHIFT hop' },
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
  endFrame() { this.hit.clear(); }
  devices() { const d = ['kb1', 'kb2']; this.pads.forEach((p, i) => p && d.push('pad' + i)); return d; }
  label(dev) { return KB[dev] ? KB[dev].label : 'PAD ' + (+dev.slice(3) + 1); }
  help(dev) { return KB[dev] ? KB[dev].help : 'L-STICK paddle · R-STICK aim · RT sling · A hop'; }
  // menu-level edges: 'join' | 'back' | 'bot' | 'pause'
  pressed(dev, what) {
    if (KB[dev]) {
      if (what === 'join') return this.hit.has(KB[dev].fire);
      if (what === 'back') return dev === 'kb1' ? this.hit.has('Backspace') : this.hit.has('Delete');
      if (what === 'bot') return dev === 'kb1' && this.hit.has('KeyB');
      if (what === 'pause') return dev === 'kb1' && this.hit.has('Escape');
      return false;
    }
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
