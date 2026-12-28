// Gear: worn, not swallowed. One piece per slot, always one plus and one minus, and it comes off again.
// Pills are for the whole run; gear is a choice you can take back.
export const SLOTS = { hat: { name: 'Hat', bird: false }, saddle: { name: 'Saddle', bird: true }, claws: { name: 'Claws', bird: true } };
// `on` is the modifier it touches, so a plus never meets its own opposite.
export const GEAR = {
  hat: {
    plus: [{ on: 'rate', stem: 'Whirl', word: 'rapid', do: (m, a) => { m.rate *= 1.3 + a * 0.3; } }, { on: 'dmg', stem: 'Brute', word: 'power', do: (m, a) => { m.dmg *= 1.35 + a * 0.35; } }, { on: 'home', stem: 'Owl', word: 'homing', do: m => { m.home += 1; } }, { on: 'split', stem: 'Twin', word: 'split shot', do: m => { m.split += 1; } }, { on: 'hp', stem: 'Iron', word: 'health', do: (m, a) => { m.hp += 35 + Math.round(a * 25); } }, { on: 'blast', stem: 'Bang', word: 'blast', do: m => { m.blast += 1; } }],
    minus: [{ on: 'dmg', word: 'weaker shots', do: m => { m.dmg *= 0.78; } }, { on: 'rate', word: 'slow fire', do: m => { m.rate *= 0.78; } }, { on: 'hp', word: '25 health', do: m => { m.hp -= 25; } }, { on: 'speed', word: 'slower', do: m => { m.speed *= 0.88; } }, { on: 'foeSpeed', word: 'fast foes', do: m => { m.foeSpeed *= 1.12; } }],
  },
  saddle: {
    plus: [{ on: 'feathers', stem: 'Plush', word: 'feathers', do: m => { m.feathers += 2; } }, { on: 'birdSpeed', stem: 'Race', word: 'swift bird', do: (m, a) => { m.birdSpeed *= 1.16 + a * 0.14; } }, { on: 'leech', stem: 'Vamp', word: 'kills heal', do: m => { m.leech += 2; } }, { on: 'thorns', stem: 'Barb', word: 'thorns', do: m => { m.thorns += 2; } }, { on: 'spit', stem: 'Turret', word: 'bird shoots', do: m => { m.spit += 1; } }],
    minus: [{ on: 'flaps', word: 'fewer flaps', do: m => { m.flaps -= 1; } }, { on: 'birdSpeed', word: 'slow bird', do: m => { m.birdSpeed *= 0.86; } }, { on: 'feathers', word: 'a feather', do: m => { m.feathers -= 1; } }, { on: 'size', word: 'bigger target', do: m => { m.size *= 1.18; } }],
  },
  claws: {
    plus: [{ on: 'stomp', stem: 'Anvil', word: 'heavy stomp', do: (m, a) => { m.stomp *= 1.7 + a * 0.6; } }, { on: 'quake', stem: 'Quake', word: 'quake stomp', do: m => { m.quake += 1; } }, { on: 'flaps', stem: 'Feather', word: 'flaps', do: m => { m.flaps += 2; } }, { on: 'dash', stem: 'Spring', word: 'long dash', do: m => { m.dash *= 1.25; } }, { on: 'melee', stem: 'Talon', word: 'melee', do: (m, a) => { m.melee *= 1.4 + a * 0.3; } }],
    minus: [{ on: 'grav', word: 'heavy', do: m => { m.grav *= 1.22; } }, { on: 'grip', word: 'slippery', do: m => { m.grip *= 0.45; } }, { on: 'rate', word: 'slow fire', do: m => { m.rate *= 0.82; } }, { on: 'foePoise', word: 'tougher foes', do: m => { m.foePoise *= 1.2; } }],
  },
};
const int = (r, n) => Math.floor(r() * n) % n, ENDS = { hat: ['cap', 'horn', 'crown', 'hood'], saddle: ['seat', 'back', 'rug', 'sling'], claws: ['claw', 'spur', 'heel', 'hook'] };
export function makeGear(r, bird, not = []) {
  const can = Object.keys(SLOTS).filter(k => bird || !SLOTS[k].bird), list = can.filter(k => !not.includes(k)), slot = (list.length ? list : can)[int(r, (list.length ? list : can).length)], g = GEAR[slot], i = int(r, g.plus.length), p = g.plus[i], left = g.minus.map((q, j) => j).filter(j => g.minus[j].on !== p.on), j = left[int(r, left.length)], style = int(r, 4), hue = [16, 30, 50, 110, 150, 205, 262][int(r, 7)];
  return { gear: slot, name: p.stem + ENDS[slot][style], plus: i, minus: j, a: Math.round(r() * 100) / 100, style, hue, hue2: (hue + 90 + int(r, 90)) % 280, seed: int(r, 1e6), scopes: [], effects: [] };
}
export const gearWords = q => [GEAR[q.gear].plus[q.plus].word, GEAR[q.gear].minus[q.minus].word];
export function wear(m, q) { GEAR[q.gear].plus[q.plus].do(m, q.a); GEAR[q.gear].minus[q.minus].do(m, q.a); }
