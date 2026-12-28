// THE RUN: five vaults, one machine in each. What a machine pays goes in the
// bank, the bank pays the door, and behind every door but the last there is a
// relic to choose. Pure: seeded, and small enough to be saved as five numbers.
//
// A relic never adds a rule. It bends a number the machine already has, so a
// card can say in one line exactly what it does.
import { makeRng } from '../rng.js?v=11';
import { Slayer, T, WHEEL } from './run.js?v=11';

export const VAULTS = [
  { name: 'THE OLD VAULT', rule: 'One machine still has power.', price: 2000, set() {} },
  { name: 'THE BONE VAULT', rule: 'START is far over on the right.', price: 8000, set(R) { R.board = 'ribs'; } },
  { name: 'THE DEEP VAULT', rule: 'START is at the bottom of a well.', price: 18000, set(R) { R.board = 'well'; } },
  { name: 'THE BLACK VAULT', rule: 'START will not stand still. Follow it.', price: 36000, set(R) { R.board = 'cart'; } },
  { name: 'THE HOARD', rule: 'Two STARTs, one jackpot, and every coin worth double.', price: 90000, set(R) { R.board = 'hoard'; R.coinX = 2; } },
];
export const RELICS = {
  fuse: { name: 'LONG FUSE', text: 'Fever lasts 6 seconds longer', set(R) { R.fever += 6; } },
  hot: { name: 'HOT START', text: 'Every fever begins at ×3', set(R) { R.startMult = 3; } },
  high: { name: 'NO CEILING', text: 'The multiplier can reach ×12', set(R) { R.maxMult = 12; } },
  jaw: { name: 'WIDE JAW', text: 'The flap pays 6 instead of 3', set(R) { R.attacker = 6; } },
  barrel: { name: 'TWIN BARREL', text: 'Balls come a third faster', set(R) { R.gap *= 0.75; } },
  fist: { name: 'IRON FIST', text: '3 more bangs on the machine', set(R) { R.shoves += 3; } },
  tooth: { name: 'LOOSE TOOTH', text: 'The token starts nearer the edge', set(R) { R.token.z += 2.2; } },
  vein: { name: 'GOLD VEIN', text: 'Avalanche coins pay ×3 more', set(R) { R.payPlus += 3; } },
  rain: { name: 'RAINMAKER', text: 'The avalanche throws in twice as many coins', set(R) { R.rainGap /= 2; } },
  magnet: { wheel: true, name: 'LOADED WHEEL', text: 'The ×5 on Toko’s wheel is three times as wide', set(R) { R.wheel = R.wheel.map(s => s.n === 5 ? { ...s, w: s.w * 3 } : s); } },
  charm: { wheel: true, name: 'KIND SKULL', text: 'Skulls on the wheel pay ×2', set(R) { R.wheel = R.wheel.map(s => s.k === 'skull' ? { ...s, n: 2 } : s); } },
  key: { name: 'BENT KEY', text: 'Doors cost a quarter less', set() {} },
};

// a run can be played without Toko's wheel, and its doors then ask for less
export const NO_WHEEL = 0.55;

export class Vaults {
  constructor({ seed = 1, depth = 0, bank = 0, won = 0, relics = [], wheel = true } = {}) {
    Object.assign(this, { seed: seed >>> 0, depth, bank, won, wheel, relics: relics.filter(r => RELICS[r]) });
  }
  save() { const { seed, depth, bank, won, relics, wheel } = this; return { seed, depth, bank, won, wheel, relics: [...relics] }; }
  get vault() { return VAULTS[this.depth]; }
  get last() { return this.depth === VAULTS.length - 1; }
  get price() { return Math.round(this.vault.price * (this.wheel ? 1 : NO_WHEEL) * (this.relics.includes('key') ? 0.75 : 1) / 50) * 50; }
  get canPay() { return this.bank >= this.price; }
  rules() {
    const R = { ...T, token: { ...T.token }, wheel: WHEEL };
    this.vault.set(R); for (const r of this.relics) RELICS[r].set(R);
    if (!this.wheel) R.wheel = null;
    return R;
  }
  rngFor(what) { return makeRng((this.seed ^ Math.imul(this.depth + 1, 0x9e3779b1) ^ what) >>> 0); }
  machine() { return new Slayer({ seed: this.depth ? Math.floor(this.rngFor(0x51a7).next() * 1e9) : this.seed, rules: this.rules() }); }
  take(total) { this.bank += total; this.won += total; }
  pay() { if (!this.canPay) return false; this.bank -= this.price; return true; }
  // three you do not have, the same three however often you look
  offer() { return this.rngFor(0x0ff3).shuffle(Object.keys(RELICS).filter(r => !this.relics.includes(r) && (this.wheel || !RELICS[r].wheel))).slice(0, 3); }
  // through the door, with what you took from behind it
  enter(relic) { if (relic && RELICS[relic] && !this.relics.includes(relic)) this.relics.push(relic); this.depth++; }
}
