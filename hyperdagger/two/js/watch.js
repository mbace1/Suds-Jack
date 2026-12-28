// two/watch.js — the player for a run: stop it, jump ten seconds, or go straight to the end.
// It plays the season's own rules from the tape. Going back means starting over and running ahead without drawing.
import { Reel, TICK } from './reel.js';
const JUMP = 10 * TICK, LAST = 8 * TICK, SLOW = .9 * TICK;
export class Watch {
  /** api: sim(), draw(dt) after steps were played, clean() after a jump, closed(). w turns English into the reader's language. */
  constructor(el, api, w) {
    this.el = el; this.api = api; this.w = w; this.reel = null; this.q = n => el.querySelector(`[data-do=${n}]`);
    for (const [n, f] of Object.entries({ back: () => this.jump(-JUMP), play: () => this.toggle(), on: () => this.jump(JUMP), end: () => this.go(this.total - LAST), close: () => this.close() })) this.q(n).onclick = f;
    this.line = el.querySelector('#wline'); this.line.onclick = e => { const r = this.line.getBoundingClientRect(); this.go((e.clientX - r.left) / r.width * this.total); };
  }
  open(run) {
    this.reel = new Reel(run); this.reel.start(this.api.sim()); this.api.clean(); this.total = run.ticks; this.acc = 0; this.held = false; this.goal = null; this.after = 0; this.lie = false; this.el.hidden = false;
    this.line.replaceChildren(document.createElement('i'), ...(run.hits || []).filter(([t]) => t > 0 && t * TICK <= this.total + 1).map(([t]) => { const s = document.createElement('s'); s.style.left = (100 * t * TICK / this.total).toFixed(2) + '%'; return s; })); this.label();
  }
  get busy() { return this.goal !== null; }
  toggle() { if (!this.reel) return; if (this.reel.over) { this.go(0); return; } this.held = !this.held; this.label(); }
  hold() { if (this.reel && !this.reel.over && !this.held) { this.held = true; this.label(); } }
  jump(d) { if (this.reel) this.go((this.goal ?? this.reel.at) + d); }
  go(to) { if (!this.reel) return; this.goal = Math.max(0, Math.min(this.total, to)); this.after = 0; this.held = false; if (this.goal < this.reel.at || this.reel.over) this.reel.start(this.api.sim()); this.label(); }
  label() { this.q('play').textContent = this.w(this.reel?.over ? 'Again' : this.held ? 'Play' : 'Pause'); const b = this.el.querySelector('#wsay'); b.textContent = this.lie ? this.w('This run does not come out the way it says.') : this.busy ? this.w('Running ahead') : ''; }
  /** One frame. While it runs ahead it plays as many steps as fit in a frame and draws nothing but the line. */
  frame(dt, budget = 26) {
    const R = this.reel, sim = this.api.sim(); if (!R) return false; let drew = 0;
    if (this.busy) { const stop = performance.now() + budget; for (let i = 0; R.at < this.goal && !R.over; i++) { R.next(sim); sim.events.length = 0; if (i % 32 === 31 && performance.now() > stop) break; } if (R.at >= this.goal || R.over) { this.goal = null; this.acc = 0; this.api.clean(); this.finish(sim); this.label(); this.api.draw(1e-3); drew = 1; } }
    else if (R.over) { if (this.after < 1.2) { this.after += dt; sim.step(dt * .35, { yaw: sim.p.yaw, pitch: sim.p.pitch }); this.api.draw(dt * .35); drew = 1; } }
    else if (!this.held) { const pace = R.run.over === 'dead' && this.total - R.at < SLOW ? .3 : 1; this.acc += dt * TICK * pace; while (!R.over && this.acc >= R.peek * .5) this.acc -= R.next(sim); this.api.draw(dt * pace); drew = 1; if (R.over) { this.finish(sim); this.label(); } }
    this.line.firstChild.style.transform = `scaleX(${(R.at / this.total).toFixed(4)})`; return !!drew;
  }
  finish(sim) { if (this.reel.over) this.lie = !this.reel.honest(sim); }
  close() { if (!this.reel) return; this.reel = null; this.goal = null; this.el.hidden = true; this.api.closed(); }
}
