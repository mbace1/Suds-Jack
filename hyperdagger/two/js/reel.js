// two/reel.js — a run, kept as what the hands did, and played again by the same rules.
// The season's script and its dice start the same way every time (one seed), so nothing else has to be written down.
// Before a step is played it is rounded to what the tape can hold, so the run you played IS the run on the tape.
//
// One step on the tape: a byte of flags, then only what changed.
//   1 fire  2 jump  4 dash  8 flick  16 steady hand  32 the stick moved  64 the look moved  128 the step's length changed
export const TICK = 1e4, LONGEST = 175, VERSION = 1;   // a tick is a tenth of a millisecond; no step is longer than 17.5 ms
const TURN = 1e4, zig = v => (v < 0 ? -v * 2 - 1 : v * 2), zag = v => (v & 1 ? -(v + 1) / 2 : v / 2), seven = v => Math.round(Math.max(-1, Math.min(1, v || 0)) * 127);
/** What the end of a run looked like. Two machines that disagree about anything disagree about this. */
export const proof = s => [Math.round(s.t * TICK), s.over || '-', s.by || '-', Math.round(s.p.feet.x * 1e6), Math.round(s.p.feet.y * 1e6), Math.round(s.p.feet.z * 1e6), Math.round(s.flowSum * 1e6), s.stats.skulls].join(',');

export class Tape {
  constructor(season, seed = 7, at = 0, gems = 0) { this.head = { v: VERSION, s: season.id, r: season.rules, seed, at, gems }; this.b = new Uint8Array(1 << 15); this.n = 0; this.steps = 0; this.ticks = 0; this.rest = 0; this.x = this.y = this.yaw = this.pitch = 0; this.len = 0; }
  _put(v) { if (this.n + 1 > this.b.length) { const b = new Uint8Array(this.b.length * 2); b.set(this.b); this.b = b; } this.b[this.n++] = v; }
  _num(v) { let z = zig(v); while (z > 127) { this._put(z % 128 | 128); z = Math.floor(z / 128); } this._put(z); }
  /** One frame of your hands: cut into steps, each rounded, written down, and played. A press belongs to the first step only. */
  frame(sim, dt, inp) {
    this.rest += dt * TICK; const all = Math.floor(this.rest + 1e-6); this.rest = Math.max(0, this.rest - all); let left = all; for (let k = Math.ceil(all / LONGEST); k > 0; k--) { const n = Math.ceil(left / k); left -= n; this.step(sim, n, inp); inp = { ...inp, jump: false, dash: false, flick: null }; }
  }
  step(sim, n, inp) {
    if (sim.over) return; const x = seven(inp.move?.x), y = seven(inp.move?.y), yaw = Math.round(inp.yaw * TURN), pitch = Math.round(inp.pitch * TURN), f = inp.flick, fx = seven(f?.x), fy = seven(f?.y);
    this._put((inp.fire ? 1 : 0) | (inp.jump ? 2 : 0) | (inp.dash ? 4 : 0) | (f ? 8 : 0) | (inp.assist ? 16 : 0) | (x !== this.x || y !== this.y ? 32 : 0) | (yaw !== this.yaw || pitch !== this.pitch ? 64 : 0) | (n !== this.len ? 128 : 0));
    if (n !== this.len) this._put(this.len = n); if (x !== this.x || y !== this.y) { this._put((this.x = x) + 128); this._put((this.y = y) + 128); } if (yaw !== this.yaw || pitch !== this.pitch) { this._num(yaw - this.yaw); this._num(pitch - this.pitch); this.yaw = yaw; this.pitch = pitch; } if (f) { this._put(fx + 128); this._put(fy + 128); }
    this.steps++; this.ticks += n; sim.step(n / TICK, hands(this, inp.fire, inp.jump, inp.dash, f ? { x: fx / 127, y: fy / 127 } : null, inp.assist));
  }
  /** Close the tape. Null when the run was not played through it from start to end, so it could not be shown again. */
  end(sim) { return Math.abs(this.ticks / TICK - sim.t) > 1e-6 || !this.steps ? null : { ...this.head, t: Math.min(sim.S.end, +sim.t.toFixed(4)), ticks: this.ticks, hits: sim.wounds.map(([t, by]) => [+t.toFixed(2), by]), flow: mean(sim), over: sim.over || '', by: sim.by || '', steps: this.steps, end: proof(sim), b: this.b.slice(0, this.n) }; }
}
/** How well the whole run flowed, 0 to 1. It decides between two equal times. */
export const mean = s => +(s.flowSum / Math.max(.01, s.t)).toFixed(4);
const hands = (s, fire, jump, dash, flick, assist) => ({ yaw: s.yaw / TURN, pitch: s.pitch / TURN, move: { x: s.x / 127, y: s.y / 127 }, fire: !!fire, jump: !!jump, dash: !!dash, flick, assist: !!assist });

/** A closed tape in the player: `next` plays one step and says how many ticks it took. */
export class Reel {
  constructor(run) { this.run = run; this.rewind(); }
  rewind() { this.i = 0; this.at = 0; this.done = 0; this.x = this.y = this.yaw = this.pitch = 0; this.len = 0; }
  get over() { return this.i >= this.run.b.length; }
  /** The length of the step that comes next, without playing it. */
  get peek() { return this.over ? 0 : this.run.b[this.i] & 128 ? this.run.b[this.i + 1] : this.len; }
  _num() { let z = 0, m = 1, c; do { c = this.run.b[this.i++]; z += (c & 127) * m; m *= 128; } while (c & 128 && m < 2 ** 40); return zag(z); }
  next(sim) {
    const b = this.run.b, k = b[this.i++]; if (k & 128) this.len = b[this.i++]; if (k & 32) { this.x = b[this.i++] - 128; this.y = b[this.i++] - 128; } if (k & 64) { this.yaw += this._num(); this.pitch += this._num(); } let f = null; if (k & 8) f = { x: (b[this.i++] - 128) / 127, y: (b[this.i++] - 128) / 127 };
    this.at += this.len; this.done++; sim.step(this.len / TICK, hands(this, k & 1, k & 2, k & 4, f, k & 16)); return this.len;
  }
  start(sim) { const r = this.run; this.rewind(); sim.reset(r.seed, r.at, r.gems); }
  /** Did it come out as it says, and is what it says about itself true: its time, its flow, how it ended? Only asked at the end. */
  honest(sim) { const r = this.run; return proof(sim) === r.end && Math.abs(Math.min(sim.S.end, sim.t) - r.t) < 1e-3 && Math.abs(mean(sim) - r.flow) < 1e-3 && (r.over || '') === (sim.over || ''); }
}

// ------------------------------------------------------------ as text, for the shelf and the post
const pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
export async function pack(run) { let b = run.b, z = 0; try { const c = await pipe(b, new CompressionStream('deflate-raw')); if (c.length < b.length) { b = c; z = 1; } } catch {} let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return { ...run, b: btoa(s), z }; }
export async function unpackRun(o) { let b = Uint8Array.from(atob(o.b), c => c.charCodeAt(0)); if (o.z) b = await pipe(b, new DecompressionStream('deflate-raw')); return { ...o, b }; }
/** Is this something that can be put in the player at all? What comes from a board is a stranger's text. */
export const sound = (o, seasons) => !!o && typeof o.b === 'string' && o.b.length < 6e5 && o.v === VERSION && seasons.some(s => s.id === o.s && s.rules === o.r) && [o.seed, o.at, o.gems, o.t, o.ticks, o.flow, o.steps].every(Number.isFinite) && o.t > 0 && o.t <= 301 && Math.abs(o.ticks / TICK - o.t) < .1 && (!o.hits || Array.isArray(o.hits) && o.hits.length < 9 && o.hits.every(h => Array.isArray(h) && Number.isFinite(h[0]))) && o.flow >= 0 && o.flow <= 1 && typeof o.end === 'string';
