// poise is the outline: guns wear it down, and at zero the enemy is OPEN for openTime.
export const ENEMIES = {
  runner: { name: 'Runner', hp: 46, poise: 24, r: 0.6, h: 1.1, speed: 6.4, openTime: 3.2,
    attack: { kind: 'lunge', range: 8.5, wind: 0.6, strike: 0.36, speed: 23, damage: 14, recover: 0.85 } },
  hopper: { name: 'Hopper', hp: 40, poise: 22, r: 0.55, h: 1.5, speed: 4.4, openTime: 3.2,
    attack: { kind: 'leap', range: 13, wind: 0.75, strike: 0.7, reach: 2.6, damage: 15, recover: 1.0 } },
  spitter: { name: 'Spitter', hp: 58, poise: 30, r: 0.75, h: 1.4, speed: 2.6, keep: 13, openTime: 3.6,
    attack: { kind: 'shoot', range: 30, wind: 0.95, strike: 0.05, recover: 1.7,
      patterns: ['ring', 'fan'] } },
  warden: { name: 'Warden', hp: 96, poise: 46, r: 0.85, h: 2.3, speed: 3.3, openTime: 3.6, shield: 1.05,
    attack: { kind: 'slam', range: 3.3, wind: 0.8, strike: 0.06, reach: 3.7, arc: 1.0, high: 1.5, damage: 24, recover: 1.25 } },
};
// Every pattern is authored to be fired whole. Nothing deletes bullets afterwards.
export const PATTERNS = {
  ring: { count: 16, spread: Math.PI * 2, speed: 7.5, y: 0.55, r: 0.24, damage: 11 },            // low: jump it
  fan: { count: 5, spread: 0.7, speed: 12, y: 1.15, r: 0.22, damage: 11, aimed: true },          // body height: sidestep or dash
  cross: { count: 16, spread: Math.PI * 2, speed: 5, y: 0.6, r: 0.24, damage: 11, arms: 4, step: 1.7 },  // four lines: stand between them
  star: { count: 10, spread: Math.PI * 2, speed: 6, y: 0.55, r: 0.22, damage: 9 },                   // low: jump it
};
export const WAVES = [
  ['runner', 'runner'],
  ['runner', 'runner', 'spitter'],
  ['warden', 'runner', 'runner'],
  ['spitter', 'spitter', 'runner', 'runner'],
  ['warden', 'spitter', 'runner', 'runner'],
  ['warden', 'warden', 'spitter', 'runner', 'runner', 'runner'],
];
// Axis-aligned blocks: x, z centre; w, d full size; h top height. All can be stood on.
export const ROOM = { radius: 25, blocks: [
  { x: -8, z: -7, w: 5.5, d: 5.5, h: 1.3 }, { x: 9, z: 6, w: 6.5, d: 4.5, h: 1.3 },
  { x: 8, z: -9, w: 1.4, d: 5, h: 2.1 }, { x: -9, z: 8, w: 5, d: 1.4, h: 2.1 },
  { x: 0, z: -15, w: 4.5, d: 1.4, h: 2.1 }, { x: 0, z: 16, w: 3, d: 3, h: 1.3 },
] };
