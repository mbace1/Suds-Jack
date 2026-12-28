// COIN SLAYER: sixty seconds in which one coin sets off the
// room. Pure: no DOM, no three.js, no clock, seeded.
//
//   charge     the bare Pajatso. Every coin charges it, a paying one twice.
//   transform  the dome opens, nails punch out, the pot pours into the hopper.
//   fever      it is a pachinko machine: a stream of balls you steer. The
//              START pocket in the middle raises the MULTIPLIER, the flap low
//              on the right pays most often; you choose which to feed.
//   pour       everything won drops onto the coin pusher, where you point it.
//              A big token lies near the edge.
//   avalanche  the token went over: the bed tips and all of it comes.
//   wheel      (in a run of vaults) Toko's wheel: tap, it brakes, it pays.
//
// The machines are the old ones unchanged: board.js, pusher.js, the Pajatso.
import { BOARD } from '../board.js?v=11';
import { Pusher, PUSHER } from '../pusher.js?v=11';
import { makeRng } from '../rng.js?v=11';
import { Pajatso, BASE_FACE } from '../classic/game.js?v=11';
import { buildBoard, RideBoard } from './boards.js?v=11';
import { buildPajatso, FACE, JACKPOT, PAYS } from '../classic/layout.js?v=11';

export const T = {
  full: 5,                       // charge: blue, green, red, gold, rainbow
  transform: 5.2, open: 2.3,     // seconds; the doors part at `open`
  fever: 22, gap: 0.15,          // seconds of balls, and between two of them
  perLevel: 2, maxMult: 8,       // START balls to a level of the multiplier
  attacker: 3,                   // what a ball in the flap pays
  pourMax: 54, pourGap: 0.15, pourWait: 6,
  shoves: 3, avalanche: 8, avalancheX: 2,       // at least; the fever's multiplier if it is higher
  rainGap: 0.07,
  token: { r: 2.7, z: 23.4 },
  startMult: 1, payPlus: 0, coinX: 1,
  board: 'old',                  // which pachinko board it opens into (boards.js)
  wheel: null,                   // Toko's wheel, for a machine that has one
};
export const PARTS = ['chucker', 'tulips', 'windmills', 'fever', 'multiplier'];
const CHARGE_FACE = { ...BASE_FACE, wobble: 1.5 };
const FEVER_FACE = { parts: PARTS, wobble: 2.2, vMin: 103, vMax: 122, vFloor: 102.4 };
const COINS = [50, 10, 5, 1], KIND = { 50: 'ruby', 10: 'gold', 5: 'silver', 1: 'copper' };

// Toko's wheel, clockwise from the top: k is what is painted there, n what the
// haul is multiplied by, w how wide the slice is
const X = (n, w = 1) => ({ k: 'x', n, w }), SKULL = () => ({ k: 'skull', n: 1, w: 0.8 });
export const WHEEL = [X(2), SKULL(), X(3), SKULL(), X(2), X(1.5), SKULL(), X(5, 0.5), SKULL(), X(1.5), X(2), SKULL(), X(3), X(1.5)];
export const SPIN = { drop: 1.2, speed: 0.62, brake: 2.6, auto: 9, hold: 2.4 };   // seconds, turns a second

export class Slayer extends Pajatso {
  constructor({ seed = 1, rules = {} } = {}) {
    super({ seed, coins: 0, mods: CHARGE_FACE });
    this.R = { ...T, ...rules };
    this.prng = makeRng((this.seed ^ 0x5bd1e995) >>> 0);
    this.stage = 'charge'; this.t = 0; this.phase = 'idle';
    this.charge = 0; this.won = 0;
    this.hopper = 0; this.poured = 0; this.mult = this.R.startMult; this.starts = 0; this.balls = 0; this.caught = 0;
    this.aim = 0.5; this.fireT = 0;
    this.chute = 0; this.chuteTo = 0; this.steered = false;
    this.queue = []; this.pourT = 0; this.waitT = 0; this.shoves = this.R.shoves; this.shoveT = 0;
    this.total = 0; this.slow = 1; this.slowT = 0; this.tokenOut = false;
    this.pusher = new Pusher(this.prng, { guards: 1, stroke: 1.5, period: 2.1 });
    this.pusher.fill({ stacked: 46, value: () => { const r = this.prng.next(); return r < 0.05 ? { value: 10, kind: 'gold' } : r < 0.18 ? { value: 5, kind: 'silver' } : {}; } });
    this.layToken();
    this.pacc = 0;
  }
  // the token takes its place in a packed bed: what lay there is taken out
  layToken() {
    const { r, z } = this.R.token, x = this.prng.range(-11, 11), P = this.pusher;
    P.coins = P.coins.filter(c => c.shelf || Math.hypot(c.x - x, c.z - z) > r + c.r * 0.7);
    this.token = P.make(x, z, 0, false, { scale: r / PUSHER.COIN_R, value: 100, kind: 'token' });
    P.coins.push(this.token);
    for (let k = 0; k < 40; k++) { P.settle(0); P.settle(1); }
  }

  get canSpend() { return this.stage === 'charge'; }
  spend() {}
  get canPull() { return this.stage === 'charge' && this.phase === 'idle' && !this.inFlight; }
  get feverLeft() { return this.stage === 'fever' ? Math.max(0, this.R.fever - this.t) : 0; }
  // what a coin over the lip is worth now: the fever's multiplier comes back
  get payX() { return this.stage === 'avalanche' ? Math.max(this.R.avalancheX, this.mult) + this.R.payPlus : 1; }
  go(stage) { this.stage = stage; this.t = 0; this.events.push({ t: 'stage', stage }); }

  // ── what a coin or a ball did ──
  window(p) {
    if (this.stage === 'charge') {
      let pay = PAYS[p.pay] ?? 0;
      if (p.pay === JACKPOT) { pay += this.pot[6]; this.pot[6] = 0; }
      this.hopper += pay;
      this.events.push({ t: 'win', pay, column: 0, cup: p.id, kind: p.pay, x: p.x, y: p.y });
      this.addCharge(p.pay === JACKPOT ? this.R.full : p.pay === 'R' ? 1 : 2);
      return;
    }
    if (p.pay === 'start') {
      this.starts++;
      const m = Math.min(this.R.maxMult, this.R.startMult + Math.floor(this.starts / (this.L.perLevel ?? this.R.perLevel)));
      const up = m > this.mult; this.mult = m;
      this.events.push({ t: 'start', x: p.x, y: p.y, mult: m, up, cup: p.id });
      return;
    }
    const base = p.pay === 'x3' ? 3 : p.pay === 'attacker' ? this.R.attacker : p.pay === JACKPOT ? 20 : Math.ceil(PAYS[p.pay] ?? 1);
    const pay = base * this.mult;
    this.hopper += pay; this.caught++;
    this.events.push({ t: 'ball', pay, cup: p.id, kind: p.pay, x: p.x, y: p.y });
  }
  addCharge(n) {
    this.charge = Math.min(this.R.full, this.charge + n);
    this.events.push({ t: 'charge', level: this.charge });
  }
  intoPot(k, x) {
    if (this.stage !== 'charge') { this.events.push({ t: 'miss', x }); return; }
    super.intoPot(k, x);
    this.addCharge(1);
  }
  credit() {}
  settle() {
    this.phase = 'idle';
    if (this.stage === 'charge') { if (this.charge >= this.R.full) this.go('transform'); else this.events.push({ t: 'ready' }); }
  }

  steer(x) { this.steered = true; this.chuteTo = Math.max(-1, Math.min(1, x)); }
  // bang on the cabinet: the bed jumps a little toward you
  shove() {
    if (this.stage !== 'pour' || this.shoves <= 0 || this.shoveT > 0) return false;
    this.shoves--; this.shoveT = 0.22;
    this.events.push({ t: 'shove', left: this.shoves });
    return true;
  }

  // hammering the glass while it all comes down: the machine throws in more
  tap() {
    if (this.stage === 'wheel') return this.brake();
    if (this.stage !== 'avalanche' || this.t > this.R.avalanche * 0.8 || (this.taps ?? 0) >= 60) return false;
    this.taps = (this.taps ?? 0) + 1;
    for (let i = 0; i < 2; i++) this.pusher.drop(this.prng.range(-20, 20), 8 + this.prng.next() * 12, { value: 5, kind: 'silver', fall: 0.4 });
    this.events.push({ t: 'tap', n: this.taps });
    return true;
  }

  update(dt) {
    dt = Math.min(dt, 0.1);
    // the token hanging over the lip holds the whole room's breath
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slow = 1; }
    dt *= this.slow;
    this.t += dt;
    if (this.stage === 'charge') super.update(dt);
    else if (this.stage === 'transform') this.transform();
    else if (this.stage === 'fever') this.fever(dt);
    else if (this.inFlight) super.update(dt);
    if (this.stage !== 'transform') this.bed(dt);
    if (this.stage === 'pour') this.pour(dt);
    if (this.stage === 'wheel') this.spinning(dt);
    if (this.stage === 'avalanche') {
      // it starts as a creep and ends as a slide, and the machine throws its own
      // coins on top for most of it
      const u = this.t / this.R.avalanche;
      this.pusher.tilt = this.t < 0.7 ? 0 : 1.4 + 9 * u * u;
      this.rainT = (this.rainT ?? 0.8) - dt;
      if (this.rainT <= 0 && u < 0.7) {
        this.rainT += this.R.rainGap;
        const v = this.prng.next() < 0.14 ? 10 : this.prng.next() < 0.3 ? 5 : 1;
        this.pusher.drop(this.prng.range(-20, 20), 4 + this.prng.next() * 13, { value: v, kind: v === 10 ? 'gold' : v === 5 ? 'silver' : 'copper', fall: 0.5 });
        this.events.push({ t: 'rain' });
      }
      if (this.t > this.R.avalanche && !this.pusher.coins.some(c => !c.shelf) || this.t > this.R.avalanche + 1.5) this.finishRun();
    }
  }
  transform() {
    if (!this.opened && this.t >= this.R.open) {
      this.opened = true;
      const poured = this.pot.reduce((a, b) => a + b, 0);
      this.hopper += poured; this.pot.fill(0);
      if (this.R.board === 'old') { this.L = buildPajatso(FEVER_FACE); this.board.setLayout(this.L); this.board.coins.length = 0; }
      else { this.L = buildBoard(this.R.board, { ...FEVER_FACE }); this.board = new RideBoard(this.L, this.board.rng); }
      this.events.push({ t: 'open', poured });
    }
    if (this.t >= this.R.transform) { this.board.setAttacker(true); this.board.drain(); this.go('fever'); }
  }
  fever(dt) {
    this.fireT -= dt;
    if (this.fireT <= 0 && this.t < this.R.fever) {
      this.fireT += this.R.gap; this.balls++;
      const m = this.L.mods;
      this.board.launch(this.aim, { scale: FACE.SCALE, vMin: m.vMin, vMax: m.vMax, vFloor: m.vFloor, wobble: m.wobble, lane: FACE.LANE, y: 7.2 });
      this.events.push({ t: 'fire' });
    }
    this.phase = 'flight';
    super.update(dt);
    this.phase = 'idle';
    if (this.t >= this.R.fever && !this.inFlight || this.t > this.R.fever + 5) {
      this.board.coins.length = 0; this.board.setAttacker(false); this.board.drain();
      this.loadHopper(); this.go('pour');
    }
  }
  // what was won, in as few coins as make a good pour
  loadHopper() {
    let v = Math.round(this.hopper); const q = [];
    this.poured = v;
    for (const c of COINS) {
      const room = this.R.pourMax - q.length, ones = c === 1;
      let n = Math.floor(v / c);
      if (!ones && c > 5 && v / c < 6) n = 0;
      // leave enough behind for the pour to be a pour, not three big coins
      if (!ones) n = Math.min(n, Math.max(0, Math.floor((v - room) / (c - 1))));
      n = Math.max(0, Math.min(n, room)); v -= n * c;
      for (let i = 0; i < n; i++) q.push(c);
    }
    if (v > 0 && q.length) q[0] += v;                // never lose a markka to rounding
    while (q.length < 40) q.push(0);                 // the house tops up a thin pour with blanks
    this.queue = this.prng.shuffle(q);
  }
  pour(dt) {
    // until you take the chute it sweeps by itself
    if (!this.steered) this.chuteTo = Math.sin(this.t * 1.5) * 0.85;
    this.chute += (this.chuteTo - this.chute) * Math.min(1, dt * 9);
    this.pourT -= dt;
    if (this.t > 1.3 && this.pourT <= 0 && this.queue.length) {
      this.pourT += this.R.pourGap; if (this.pourT < 0) this.pourT = 0;
      const v = this.queue.pop(), kind = v >= 50 ? KIND[50] : v >= 10 ? 'gold' : v >= 5 ? 'silver' : 'copper';
      const c = this.pusher.drop(this.chute * 20 + this.prng.wobble(1.6), 3.2 + this.prng.next() * 3, { value: v || 1, kind, fall: 0.4 });
      this.events.push({ t: 'pour', left: this.queue.length, x: c.x });
    }
    if (this.shoveT > 0) { this.shoveT -= dt; this.pusher.tilt = 9; } else this.pusher.tilt = 0;
    if (!this.queue.length) {
      this.waitT += dt;
      if (this.waitT > this.R.pourWait && this.shoves === 0 || this.waitT > this.R.pourWait * 2) this.finishRun();
    }
  }
  bed(dt) {
    this.pacc += dt;
    while (this.pacc >= PUSHER.DT) {
      this.pacc -= PUSHER.DT; this.pusher.step();
      const k = this.token;
      if (!this.tokenOut && this.stage === 'pour' && k.z > PUSHER.D - 1.5 && !this.hung) { this.hung = true; this.slow = 0.22; this.slowT = 1.5; this.events.push({ t: 'hang', x: k.x }); }
      for (const ev of this.pusher.drain()) {
        if (ev.t === 'stroke') this.events.push({ t: 'stroke' });
        if (ev.t !== 'collect' && ev.t !== 'gutter') continue;
        const c = ev.coin;
        // the idle bed of the first act pays nobody: its coins go round again
        if (this.stage === 'charge' || this.stage === 'fever') { if (c === this.token) { c.z = this.R.token.z; this.pusher.coins.push(c); } else this.pusher.drop(this.prng.range(-20, 20), 3, { value: c.value, kind: c.kind }); continue; }
        if (this.stage === 'done' || this.stage === 'wheel') continue;
        const pay = c.value * this.payX * this.R.coinX;
        this.total += pay;
        this.events.push({ t: 'collect', pay, x: c.x, z: c.z, kind: c.kind, r: c.r });
        if (c === this.token) { this.tokenOut = true; this.slow = 1; this.slowT = 0; this.pusher.tilt = 0; this.queue.length && this.dumpQueue(); this.go('avalanche'); }
      }
    }
  }
  // the token went early: what is still in the hopper comes down at once
  dumpQueue() { for (const v of this.queue) this.pusher.drop(this.prng.range(-20, 20), 3 + this.prng.next() * 8, { value: v || 1, kind: v >= 50 ? 'ruby' : v >= 10 ? 'gold' : v >= 5 ? 'silver' : 'copper', fall: 0.5 }); this.queue.length = 0; }
  // no avalanche: the machine buys back half of what is still lying on the bed
  finishRun() { this.pusher.tilt = 0; if (!this.tokenOut) this.total += this.poured / 2 * this.R.coinX; this.total = Math.round(this.total);
    if (this.R.wheel && this.tokenOut) { this.spin = this.prng.next(); this.speed = 0; this.go('wheel'); } else this.go('done');
  }
  // ── Toko's wheel ──
  // which slice stands at the top when the wheel has turned `r` turns clockwise
  sliceAt(r) {
    const W = this.R.wheel, sum = W.reduce((a, s) => a + s.w, 0); let f = (1 - (r % 1 + 1) % 1) % 1 * sum;
    for (let i = 0; i < W.length; i++) { f -= W[i].w; if (f < 0) return i; }
    return W.length - 1;
  }
  // your tap picks the moment. The brake is an old one, so it can be read but
  // not relied on: the same tap stops within a slice or so of the same place
  brake() {
    if (this.stage !== 'wheel' || this.braking || this.t < SPIN.drop) return false;
    this.braking = SPIN.brake * this.prng.range(0.93, 1.07); this.v0 = this.speed;
    this.events.push({ t: 'brake' }); return true;
  }
  spinning(dt) {
    if (this.prize) { if ((this.held += dt) > SPIN.hold) this.go('done'); return; }
    if (this.t > SPIN.auto) this.brake();
    const was = this.sliceAt(this.spin);
    this.speed = this.braking ? Math.max(0, this.speed - this.v0 / this.braking * dt) : SPIN.speed * Math.min(1, this.t / SPIN.drop);
    this.spin += this.speed * dt;
    const now = this.sliceAt(this.spin); if (now !== was) this.events.push({ t: 'notch', v: this.speed });
    if (this.braking && this.speed <= 0) {
      this.prize = this.R.wheel[now]; this.held = 0; this.before = this.total; this.total = Math.round(this.total * this.prize.n);
      this.events.push({ t: 'prize', k: this.prize.k, n: this.prize.n, gain: this.total - this.before });
    }
  }

  // bumping the machine is only for the one coin of the first act
  nudge(dx, dy) { return this.stage === 'charge' ? super.nudge(dx, dy) : false; }
}
