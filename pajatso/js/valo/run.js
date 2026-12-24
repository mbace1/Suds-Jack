// VALOMERKKI: the run. Pure: no DOM, no three.js, no clock; seeded, with the
// shelf and the phone on their own rng streams so neither depends on a bounce.
//
// It IS the base machine (a subclass of Pajatso on the bare face): `coins` is
// the money in your pocket, `hand` is the coins you bought for this round.
//
// phases: choose → idle ⇄ flight → choose | due → phone → choose … won | fell

import { Pajatso, BASE_FACE, NUDGE } from '../classic/game.js?v=11';
import { buildPajatso, FACE, PAYS, JACKPOT, WINDOWS } from '../classic/layout.js?v=11';
import { makeRng } from '../rng.js?v=11';
import * as D from './data.js?v=11';

const CHARM = Object.fromEntries(D.CHARMS.map(c => [c.id, c]));
const DEAL = Object.fromEntries(D.DEALS.map(d => [d.id, d]));
const half = n => Math.round(n * 2) / 2;      // the smallest coin is 50 p

// EVERY STACK BELONGS TO A WINDOW: the paying window nearest above it. So the
// 1:00s open the three low outer stacks, the POTTI the one tall middle one.
export function stacksOf(L) {
  const wins = WINDOWS.map((kind, i) => ({ kind, id: `w${i}`, x: L.byId[`w${i}`].x })).filter(w => w.kind !== 'R');
  const own = Object.fromEntries(wins.map(w => [w.id, []]));
  for (const c of L.columns) {
    const w = wins.reduce((a, b) => Math.abs(b.x - c.x) < Math.abs(a.x - c.x) ? b : a);
    own[w.id].push(c.k);
  }
  return own;
}

export class Valo extends Pajatso {
  constructor({ seed = 1 } = {}) {
    super({ seed, coins: D.START.pocket, mods: { ...BASE_FACE, wobble: D.WOBBLE }, pot: D.POT });
    this.shelfRng = makeRng((Math.imul(this.seed, 2654435761) ^ 0x51ed270b) >>> 0);
    this.phoneRng = makeRng((this.seed * 7 + 0x2545f491) >>> 0);
    this.tokoRng = makeRng((this.seed * 31 + 0x1b873593) >>> 0);
    this.tickets = D.START.tickets;
    this.till = 0;
    this.lock = 1; this.round = 1;
    this.extraTab = 0;
    this.hand = 0; this.handSize = 0;
    this.charms = []; this.deals = [];
    this.offers = []; this.calls = [];
    this.wins = 0; this.streak = 0; this.roundWon = 0;
    this.risk = 0;                 // won this round and not in the till: what Toko's coin can take
    this.black = false;            // the next coin (or the one in play) is his
    this.blackAt = null;           // how many coins are left when it turns up
    this.metToko = false;
    this.run = { dodged: 0, taken: 0, shots: 0, won: 0, biggest: 0, pottis: 0, paid: 0, interest: 0 };
    this.recompute();
    this.stock();
    this.phase = 'choose';
  }

  // ── what the charms and deals add up to ───────────────────────────────
  recompute() {
    const r = {};
    for (const [k, [, base]] of Object.entries(D.RULES)) r[k] = base;
    for (const src of [...this.charms.map(id => CHARM[id]), ...this.deals.map(id => DEAL[id])]) {
      for (const [k, v] of Object.entries(src.rules ?? {})) r[k] = D.RULES[k][0] === 'mul' ? r[k] * v : r[k] + v;
    }
    const wide = this.rules?.wide ?? 0;
    this.rules = r;
    this.extraNudges = r.nudges;
    if (r.wide !== wide) {
      this.L = buildPajatso({ ...BASE_FACE, winWiden: r.wide });
      this.board.setLayout(this.L);
      this.events.push({ t: 'layout' });
    }
    this.L.mods.wobble = D.WOBBLE * r.wobble;
    this.own = stacksOf(this.L);
  }

  get tab() { return D.TABS[this.lock - 1] + this.extraTab; }
  get roundsLeft() { return D.ROUNDS - this.round + 1; }
  get interestRate() { return Math.max(0, D.INTEREST + this.rules.interest); }
  get nextInterest() { return half(this.till * this.interestRate); }
  get canPay() { return this.till >= this.tab && (this.phase === 'choose' || this.phase === 'due'); }
  get doomed() { return this.phase === 'due' && this.till + this.coins < this.tab; }
  get canSpend() { return this.hand >= 1; }
  spend() { this.hand -= 1; this.run.shots++; }
  // what a window would pay right now, stacks and charms and all
  worth(id) {
    const kind = this.L.byId[id].pay;
    return kind === 'R' ? 0 : half((this.printed(kind) + this.takes(id).reduce((a, k) => a + this.pot[k], 0)) * this.mult());
  }
  printed(kind) { return PAYS[kind] + (this.rules[kind] ?? 0); }
  takes(id) {
    const own = this.own[id] ?? [];
    if (!this.rules.neighbours || !own.length) return own;
    const lo = own[0] - 1, hi = own[own.length - 1] + 1;
    return [...(lo >= 0 ? [lo] : []), ...own, ...(hi < this.pot.length ? [hi] : [])];
  }
  mult() {
    let m = this.rules.winMul;
    if (this.wins === 0 && this.rules.first) m *= this.rules.first;
    if (this.rules.streak && (this.streak + 1) % D.STREAK === 0) m *= this.rules.streak;
    return m;
  }

  // ── the round ─────────────────────────────────────────────────────────
  hands() {
    const list = ['long', 'short'].map(id => ({ id, ...D.HANDS[id], coins: D.HANDS[id].coins + this.rules.coins, ok: this.coins >= D.HANDS[id].cost }));
    if (!list.some(h => h.ok)) list.push({ id: 'pity', ...D.HANDS.pity, coins: D.HANDS.pity.coins + this.rules.coins, ok: true });
    return list;
  }
  buyHand(id) {
    const h = this.hands().find(x => x.id === id);
    if (this.phase !== 'choose' || !h?.ok) return false;
    this.coins -= h.cost; this.tickets += h.tickets;
    this.hand = this.handSize = h.coins;
    this.wins = 0; this.streak = 0; this.roundWon = 0;
    this.risk = 0; this.black = false; this.blackAt = this.drawBlack(h.coins);
    if (this.rules.feed) this.feed(this.rules.feed);
    this.phase = 'idle';
    this.events.push({ t: 'round', hand: id, coins: h.coins, tickets: h.tickets });
    return true;
  }
  // where in the hand his coin is, or nowhere. Never the first round of a run;
  // and by the third you have met him, so the first tab is never paid in ignorance
  drawBlack(n) {
    const roll = this.tokoRng.next(), spot = this.tokoRng.next();
    if (this.lock === 1 && this.round === 1) return null;
    const sure = this.lock === 1 && this.round === D.ROUNDS && !this.metToko;
    if (!sure && roll >= D.TOKO.chance[this.lock - 1] + this.rules.tokoOdds) return null;
    // not before a third of the hand is shot (nothing to lose yet), not the last coin
    const most = Math.max(2, Math.ceil(n * 0.67));
    return 2 + Math.floor(spot * (most - 1));
  }
  // what he would take right now
  get atStake() { return half(Math.min(this.coins, this.risk) * D.TOKO.takes * this.rules.takes); }
  // his coin is off the face: caught in a paying window (or tilted), or away
  tokoDone(caught, at) {
    this.black = false; this.blackAt = null;
    if (caught) {
      const n = this.atStake;
      this.coins -= n; this.risk = 0; this.run.taken += n;
      this.events.push({ t: 'taken', n, ...at });
    } else {
      const n = D.TOKO.nerve + this.rules.nerve;
      this.tickets += n; this.run.dodged++;
      this.events.push({ t: 'dodged', tickets: n, ...at });
    }
  }

  // the house's own coins, spread from the middle stack outward
  feed(n) {
    const order = this.pot.map((_, k) => k).sort((a, b) => Math.abs(a - 6) - Math.abs(b - 6));
    for (let i = 0, k = 0; i < n && k < 400; k++) {
      const c = order[k % order.length];
      if (this.pot[c] < FACE.COL_MAX) { this.pot[c]++; i++; }
    }
    this.events.push({ t: 'fed', n });
  }

  onBoard(ev) {
    // a coin that comes back is a coin of the round, not a markka
    if (ev.t === 'foul' || (ev.t === 'exit' && ev.via === 'rescued')) {
      this.hand++; this.run.shots--;
      this.events.push(ev.t === 'foul' ? { t: 'foul' } : { t: 'returned', x: ev.coin.x, y: ev.coin.y });
      return;
    }
    super.onBoard(ev);
  }
  window(p) {
    if (this.black) return this.tokoDone(p.pay !== 'R', { x: p.x, y: p.y, cup: p.id });
    if (p.pay === 'R') {
      this.hand += 1;
      this.events.push({ t: 'win', pay: 0, column: 0, cup: p.id, kind: 'R', x: p.x, y: p.y });
      return;
    }
    const mult = this.mult(), pay = this.worth(p.id);
    let column = 0;
    for (const k of this.takes(p.id)) { column += this.pot[k]; this.pot[k] = 0; }
    this.coins += pay; this.risk += pay;
    this.wins++; this.streak++;
    this.roundWon += pay;
    this.run.won += pay; this.run.biggest = Math.max(this.run.biggest, pay);
    if (p.pay === JACKPOT) this.run.pottis++;
    this.stats.hits[p.id] = (this.stats.hits[p.id] ?? 0) + 1;
    this.events.push({ t: 'win', pay, column, mult, cup: p.id, kind: p.pay, x: p.x, y: p.y });
  }
  intoPot(k, x) {
    // his coin never joins the pot; and shaking the machine at him is no way out
    if (this.black) return this.tokoDone(this.tilted, { x, y: 30 });
    this.streak = 0; super.intoPot(k, x);
  }
  nudge(dx, dy) {
    const c = this.board.coins[0];
    this.tilted = !!c && (c.nudges ?? 0) + 1 > this.nudgesFree;
    const ok = super.nudge(dx, dy);
    this.tilted = false;
    return ok;
  }
  arrive() {
    if (this.black || this.blackAt == null || this.hand > this.blackAt) return;
    this.black = true; this.metToko = true;
    this.events.push({ t: 'black', stake: this.atStake });
  }

  settle() {
    if (this.canSpend) { this.phase = 'idle'; this.events.push({ t: 'ready' }); this.arrive(); return; }
    this.risk = 0; this.black = false; this.blackAt = null;
    const interest = this.nextInterest;
    this.till += interest; this.run.interest += interest;
    const last = this.round === D.ROUNDS;
    this.events.push({ t: 'roundEnd', round: this.round, won: this.roundWon, interest });
    if (last) { this.phase = 'due'; this.events.push({ t: 'due', tab: this.tab }); }
    else { this.round++; this.phase = 'choose'; }
    this.stock();
  }

  // ── the till ──────────────────────────────────────────────────────────
  // money goes in and does not come out, except as the tab
  // Mid-round it costs a coin of the hand (the barman's trouble), and while
  // Toko's coin is in the slot the till is shut: bank before you see it.
  get tillOpen() { return !this.inFlight && !this.black && (['choose', 'due'].includes(this.phase) || (this.phase === 'idle' && this.hand > D.RUNNER)); }
  deposit(n) {
    const v = half(Math.min(n, this.coins));
    if (!this.tillOpen) return 0;
    if (v <= 0 || this.inFlight || ['won', 'fell', 'phone'].includes(this.phase)) return 0;
    if (this.phase === 'idle') this.hand -= D.RUNNER;
    this.coins -= v; this.till += v;
    this.risk = Math.max(0, this.risk - v);      // what you won goes in first
    this.events.push({ t: 'deposit', n: v });
    if (this.phase === 'idle') this.arrive();
    return v;
  }
  pay() {
    if (!this.canPay) return false;
    const spare = this.phase === 'due' ? 0 : this.roundsLeft;
    this.till -= this.tab; this.run.paid += this.tab;
    this.tickets += spare * D.EARLY_TICKETS;
    this.extraTab = 0;
    const lock = this.lock++;
    this.round = 1;
    this.events.push({ t: 'unlocked', lock, spare, tickets: spare * D.EARLY_TICKETS });
    if (lock >= D.LOCKS) { this.phase = 'won'; this.events.push({ t: 'won' }); return true; }
    this.pot = this.pot.map((n, k) => Math.max(n, D.POT[k]));
    this.phase = 'phone';
    const pool = [...D.DEALS];
    this.calls = Array.from({ length: 3 }, () => pool.splice(this.phoneRng.int(pool.length), 1)[0].id);
    this.stock();
    return true;
  }
  fall() {
    if (!this.doomed) return false;
    this.phase = 'fell'; this.events.push({ t: 'fell', short: this.tab - this.till - this.coins });
    return true;
  }
  takeDeal(id) {
    if (this.phase !== 'phone' || !this.calls.includes(id)) return false;
    const d = DEAL[id], now = d.now ?? {};
    if (d.rules) this.deals.push(id);
    this.tickets += now.tickets ?? 0; this.coins += now.cash ?? 0; this.extraTab += now.tab ?? 0;
    this.recompute();
    if (now.feed) this.feed(now.feed);
    this.calls = []; this.phase = 'choose';
    this.events.push({ t: 'deal', id });
    return true;
  }

  // ── the shelf ─────────────────────────────────────────────────────────
  stock() {
    const pool = D.CHARMS.filter(c => !this.charms.includes(c.id)).map(c => c.id);
    this.offers = Array.from({ length: Math.min(D.OFFERS, pool.length) }, () => pool.splice(this.shelfRng.int(pool.length), 1)[0]);
  }
  get shopOpen() { return !this.inFlight && ['choose', 'idle', 'due'].includes(this.phase); }
  canBuy(id) { return this.shopOpen && this.offers.includes(id) && this.tickets >= CHARM[id].price && this.charms.length < D.SLOTS; }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.tickets -= CHARM[id].price;
    this.charms.push(id);
    this.offers[this.offers.indexOf(id)] = null;
    this.recompute();
    this.events.push({ t: 'bought', id });
    return true;
  }
  sell(id) {
    const i = this.charms.indexOf(id);
    if (i < 0 || !this.shopOpen) return false;
    this.charms.splice(i, 1); this.tickets += 1;
    this.recompute();
    this.events.push({ t: 'sold', id });
    return true;
  }
  reroll() {
    if (!this.shopOpen || this.tickets < D.REROLL) return false;
    this.tickets -= D.REROLL; this.stock();
    this.events.push({ t: 'reroll' });
    return true;
  }
}
export { CHARM, DEAL, D as DATA, NUDGE };
