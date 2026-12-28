// Every weapon carries a gun AND a melee setting. The melee setting is the whole experiment:
//   none  — the dash only moves you
//   dash  — the dash itself strikes, and finishes opened enemies
//   swing — timed chains, optionally with a shield (guard) and a last-moment dodge (flurry)
export const WEAPONS = {
  lance: {
    name: 'Lance', paint: 'purple', melee: 'dash', guard: false, flurry: false,
    gun: { damage: 7, poise: 7, interval: 0.15, speed: 62, r: 0.12 },
    strike: { damage: 18, poise: 24 },
  },
  blade: {
    name: 'Blade', paint: 'blue', melee: 'swing', guard: true, flurry: true, take: 0.55, // it has to stand close, so hits cost less while it is held
    gun: { damage: 5, poise: 5, interval: 0.2, speed: 58, r: 0.12 },
    swings: [
      { damage: 13, poise: 11, time: 0.32, hitAt: 0.10, reach: 2.7, arc: 1.15, lunge: 9 },
      { damage: 13, poise: 11, time: 0.32, hitAt: 0.10, reach: 2.7, arc: 1.15, lunge: 9 },
      { damage: 24, poise: 22, time: 0.48, hitAt: 0.16, reach: 3.1, arc: 1.6, lunge: 13 },
    ],
  },
  plasma: {
    name: 'Plasma', paint: 'yellow', melee: 'none', guard: false, flurry: false,
    gun: { damage: 38, poise: 34, interval: 0.95, speed: 34, r: 0.5, pierce: true },
  },
};
