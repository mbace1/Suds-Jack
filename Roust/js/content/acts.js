// The shape of a run: three acts of two floors, a last boss at the bottom, and a choice of path after every boss.
// A path is a set of lands with its own enemies. Adding a line here is all it takes to add one.
export const FLOORS = 6, PER_ACT = 2;
export const actOf = n => Math.min(2, Math.floor((n - 1) / PER_ACT));
export const PATHS = {
  green: { act: 0, name: 'GREEN', hue: 125, lands: ['isles', 'hills', 'sea', 'terraces', 'flat'], boss: 'crater', foes: ['runner', 'hopper', 'spitter'] },
  dust: { act: 0, name: 'DUST', hue: 40, lands: ['folds', 'dunes', 'crater', 'canyon', 'flat'], boss: 'dunes', foes: ['runner', 'spitter', 'roller'] },
  stone: { act: 1, name: 'STONE', hue: 20, lands: ['steps', 'canyon', 'columns', 'crater', 'ribs'], boss: 'columns', foes: ['runner', 'warden', 'roller', 'lobber'] },
  tide: { act: 1, name: 'TIDE', hue: 200, lands: ['isles', 'sea', 'swell', 'terraces', 'hills'], boss: 'swell', foes: ['hopper', 'ray', 'spitter', 'moth', 'lobber'] },
  peak: { act: 2, name: 'PEAK', hue: 215, lands: ['isles', 'summit', 'spires', 'columns', 'canyon'], boss: 'summit', foes: ['warden', 'sniper', 'diver', 'moth', 'roller'] },
  storm: { act: 2, name: 'STORM', hue: 262, lands: ['spiral', 'swell', 'spires', 'summit', 'folds'], boss: 'spires', foes: ['hopper', 'ray', 'sniper', 'moth', 'spitter'] },
  // Only offered to those who found the hidden room.
  under: { act: -1, name: 'UNDER', hue: 58, lands: ['steps', 'spiral', 'isles', 'ribs', 'folds'], boss: 'ribs', foes: ['runner', 'hopper', 'warden', 'lobber', 'diver', 'roller', 'sniper', 'moth', 'ray'] },
};
// Every path gives something and asks for something. `do` bends the floor's own numbers.
export const baseFloor = () => ({ ink: 1, price: 0, count: 1, hurt: 1, speed: 1, champ: 0, gifts: [], treasure: 0 });
export const GAINS = {
  feast: { word: 'more pills', do: f => { f.treasure += 1; } }, trade: { word: 'cheap shop', do: f => { f.price -= 2; } }, rest: { word: 'health', do: f => { f.gifts.push('heal'); } },
  gift: { word: 'gear', do: f => { f.gifts.push('gear'); } }, drops: { word: 'more ink', do: f => { f.ink *= 2; } },
};
export const COSTS = {
  crowd: { word: 'more foes', do: f => { f.count *= 1.3; } }, champs: { word: 'champions', do: f => { f.champ += 0.22; } }, fierce: { word: 'harder hits', do: f => { f.hurt *= 1.25; } },
  haste: { word: 'fast foes', do: f => { f.speed *= 1.15; } }, dear: { word: 'dear shop', do: f => { f.price += 2; } },
};
const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];
// The ways on from floor n - 1 to floor n.
export function makeExits(r, n, secret) {
  const act = actOf(n), here = Object.keys(PATHS).filter(k => PATHS[k].act === act).sort(() => r() - 0.5), gains = Object.keys(GAINS), rides = ['slide', 'clouds'].sort(() => r() - 0.5), one = (path, i) => { const gain = gains.splice(Math.floor(r() * gains.length), 1)[0], cost = pick(r, Object.keys(COSTS).filter(c => !(gain === 'trade' && c === 'dear'))); return { path, gain, cost, ride: r() < 0.6 ? rides[i % 2] : null }; };
  const out = here.map(one); if (secret) out.push({ ...one('under', 0), gain: 'feast', ride: null }); return out;
}
export const exitWords = q => q.home ? [] : [GAINS[q.gain].word, COSTS[q.cost].word];
