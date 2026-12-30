// Pad, thumbs, keys. All three end up as the same little record the rules
// read. In menus they end up as up/down/left/right/ok/back.
const DZ = 0.16, axis = (v) => Math.abs(v) < DZ ? 0 : Math.sign(v) * (Math.abs(v) - DZ) / (1 - DZ);
export class Input {
  constructor(opts) {
    this.o = opts; this.keys = new Set(); this.hit = new Set(); this.used = 'key'; this.pads = []; this.was = []; this.nav = []; this.rep = {}; this.touch = { on: false, steer: 0, drift: 0, item: 0, brake: 0, rewind: 0 };
    addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Arrow|Space|Tab)/.test(e.code) && this.grab) e.preventDefault(); if (!e.repeat) this.hit.add(e.code); if (!e.repeat || /Arrow/.test(e.code)) this.nav.push({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back' }[e.code]); this.keys.add(e.code); this.used = 'key'; });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); Object.assign(this.touch, { steer: 0, drift: 0, item: 0, brake: 0, rewind: 0 }); });
    addEventListener('touchstart', () => { this.used = 'touch'; this.touch.on = true; }, { passive: true, capture: true });
  }
  // once a frame
  poll(now) {
    this.pads = [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected && p.buttons.length > 9); this.start = this.hit.has('Escape') || this.hit.has('KeyP');
    this.pads.forEach((p, i) => {
      const w = this.was[i] ??= [], b = p.buttons.map((q) => q.pressed), edge = (n) => b[n] && !w[n]; if (b.some(Boolean) || p.axes.some((a) => Math.abs(a) > 0.5)) this.used = 'pad';
      if (edge(0)) this.nav.push('ok'); if (edge(1)) this.nav.push('back'); if (edge(9)) { this.start = true; this.nav.push('start'); }
      const x = axis(p.axes[0] ?? 0), y = axis(p.axes[1] ?? 0), d = b[12] || y < -0.5 ? 'up' : b[13] || y > 0.5 ? 'down' : b[14] || x < -0.5 ? 'left' : b[15] || x > 0.5 ? 'right' : ''; const r = this.rep[i] ??= { d: '', t: 0 }; if (d !== r.d) { r.d = d; r.t = now + 380; if (d) this.nav.push(d); } else if (d && now > r.t) { r.t = now + 130; this.nav.push(d); }
      this.was[i] = b;
    });
    const n = this.nav.filter(Boolean); this.nav = []; this.hit.clear(); return n;
  }
  drain() { this.nav = []; this.hit.clear(); this.hold = true; }            // the press that closed a menu is not the first hop
  fromPad(p) {
    const b = (n) => p.buttons[n]?.pressed ? 1 : 0, v = (n) => p.buttons[n]?.value ?? 0, x = axis(p.axes[0] ?? 0) || (b(15) - b(14)), y = axis(p.axes[1] ?? 0) || (b(13) - b(12)), tr = this.o.pad === 'trig';
    return tr ? { steer: x, gas: v(7) > 0.25 ? 1 : 0, brake: v(6) > 0.25 ? 1 : 0, drift: b(5) | b(0), item: b(4) | b(2), rear: b(1), rewind: b(3), back: y > 0.55 ? 1 : 0, fwd: y < -0.55 ? 1 : 0 }
      : { steer: x, gas: b(0), brake: b(1), drift: v(7) > 0.3 || b(5) ? 1 : 0, item: v(6) > 0.3 || b(4) ? 1 : 0, rear: b(2), rewind: b(3), back: y > 0.55 ? 1 : 0, fwd: y < -0.55 ? 1 : 0 };
  }
  fromKeys(set) {
    const k = (...c) => c.some((q) => this.keys.has(q)) ? 1 : 0, A = set !== 2, B = set !== 1;
    const w = { l: k(...(A ? ['KeyA'] : []), ...(B ? ['ArrowLeft'] : [])), r: k(...(A ? ['KeyD'] : []), ...(B ? ['ArrowRight'] : [])), u: k(...(A ? ['KeyW'] : []), ...(B ? ['ArrowUp'] : [])), d: k(...(A ? ['KeyS'] : []), ...(B ? ['ArrowDown'] : [])) };
    const dr = set === 0 ? k('Space', 'ShiftLeft', 'ShiftRight') : set === 1 ? k('Space', 'ShiftLeft') : k('ShiftRight', 'Slash'), it = set === 0 ? k('KeyE', 'KeyX', 'Enter') : set === 1 ? k('KeyE') : k('Enter', 'Period');
    const o = this.ks ??= {}, s = o[set] ?? 0, want = w.r - w.l; o[set] = s + Math.max(-0.14, Math.min(0.14, want - s)); if (want && Math.sign(want) !== Math.sign(o[set])) o[set] = want * 0.15;
    return { steer: o[set], gas: w.u, brake: w.d, drift: dr, item: it, rear: set === 2 ? k('Comma') : k('KeyQ'), rewind: set === 2 ? 0 : k('KeyR'), back: w.d, fwd: w.u && !w.d && k('KeyF') };
  }
  // the record for player n of `players`
  read(n, players) {
    const I = { steer: 0, gas: 0, brake: 0, drift: 0, item: 0, back: 0, fwd: 0, rewind: 0, rear: 0 }, mix = (q) => { for (const k in I) I[k] = k === 'steer' ? (Math.abs(q[k]) > Math.abs(I[k]) ? q[k] : I[k]) : I[k] || q[k] ? 1 : 0; };
    if (players === 1) { this.pads.forEach((p) => mix(this.fromPad(p))); mix(this.fromKeys(0)); if (this.touch.on) { mix({ ...this.touch, gas: 0, back: 0, fwd: 0, rear: 0 }); if (this.used === 'touch' && !this.touch.brake) I.gas = 1; } }
    else if (this.pads.length >= 2) mix(this.fromPad(this.pads[n])); else if (this.pads.length === 1) mix(n === 0 ? this.fromPad(this.pads[0]) : this.fromKeys(0)); else mix(this.fromKeys(n + 1));
    if (this.hold) { if (!I.drift && !I.item) this.hold = false; else { I.drift = 0; I.item = 0; } }
    return I;
  }
  rumble(n, s, w, ms) { const p = this.pads[n]; if (!p || this.used !== 'pad') return; try { p.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: w })?.catch?.(() => {}); } catch {} }
  // thumbs: left half steers from wherever it lands, the right hand has buttons
  bindTouch(area, btns) {
    let id = null, x0 = 0; const T = this.touch, k = document.createElement('i'); k.className = 'knob'; area.append(k);
    const mv = (x) => { const d = x - x0; T.steer = Math.max(-1, Math.min(1, Math.sign(d) * Math.max(0, Math.abs(d) - 5) / 52)); k.style.transform = `translate(${Math.max(-60, Math.min(60, d))}px,0)`; if (Math.abs(d) > 62) x0 = x - Math.sign(d) * 62; };
    area.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; x0 = e.clientX; area.setPointerCapture(id); const r = area.getBoundingClientRect(); k.style.left = e.clientX - r.left + 'px'; k.style.top = e.clientY - r.top + 'px'; k.classList.add('on'); mv(x0); });
    area.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e.clientX); }); const up = (e) => { if (e.pointerId === id) { id = null; T.steer = 0; k.classList.remove('on'); } }; area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
    for (const [n, b] of Object.entries(btns)) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); T[n] = 1; b.classList.add('on'); }); const off = () => { T[n] = 0; b.classList.remove('on'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
  }
}
