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
  // These open one by one as you win.
  glass: { act: 0, wins: 1, name: 'GLASS', hue: 178, lands: ['folds', 'steps', 'swell', 'spires', 'flat'], boss: 'spiral', foes: ['hopper', 'ray', 'runner'] },
  bloom: { act: 1, wins: 2, name: 'BLOOM', hue: 318, lands: ['hills', 'spiral', 'terraces', 'isles', 'dunes'], boss: 'terraces', foes: ['moth', 'hopper', 'roller', 'warden', 'spitter'] },
  dusk: { act: 2, wins: 3, name: 'DUSK', hue: 285, lands: ['ribs', 'dunes', 'columns', 'spiral', 'summit'], boss: 'steps', foes: ['diver', 'sniper', 'ray', 'warden', 'lobber'] },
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
export const pathsOf = (act, wins = 0) => Object.keys(PATHS).filter(k => PATHS[k].act === act && !(PATHS[k].wins > wins));
export function makeExits(r, n, secret, wins = 0) {
  const act = actOf(n), up = n > 1 && (n - 1) % PER_ACT === 0, own = pathsOf(act, wins).map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]), here = own.slice(0, 2), gains = Object.keys(GAINS), rides = ['slide', 'clouds'].sort(() => r() - 0.5), one = (path, i) => { const gain = gains.splice(Math.floor(r() * gains.length), 1)[0], cost = pick(r, Object.keys(COSTS).filter(c => !(gain === 'trade' && c === 'dear'))); const ride = r() < 0.6 ? rides[i % 2] : null; return { path, gain, cost, ride: up ? 'climb' : ride }; }; // a new world is always above you
  const out = here.map(one); if (secret) out.push({ ...one('under', 0), gain: 'feast', ride: up ? 'climb' : null }); return out;
}
export const exitWords = q => q.home ? [] : [GAINS[q.gain].word, COSTS[q.cost].word];
