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
  diver: { name: 'Diver', hp: 38, poise: 20, r: 0.55, h: 0.9, speed: 5.4, keep: 8, hover: 3.5, openTime: 3.2,
    attack: { kind: 'dive', range: 15, wind: 0.75, strike: 0.46, damage: 15, recover: 1.3 } },
  lobber: { name: 'Lobber', hp: 64, poise: 32, r: 0.8, h: 1.3, speed: 2.2, keep: 15, openTime: 3.6,
    attack: { kind: 'lob', range: 34, wind: 0.8, strike: 0.05, damage: 16, recover: 2.2 } },
  sniper: { name: 'Sniper', hp: 44, poise: 24, r: 0.5, h: 2.1, speed: 4, keep: 17, openTime: 3.4,
    attack: { kind: 'beam', range: 44, wind: 1.5, strike: 0.12, damage: 22, recover: 1.7 } },
  roller: { name: 'Roller', hp: 70, poise: 34, r: 0.8, h: 1.5, speed: 3.4, openTime: 3.4,
    attack: { kind: 'roll', range: 18, wind: 0.8, strike: 2.1, speed: 14, damage: 17, recover: 1.5 } },
  // Drinks moonlight. What it breathes out hangs in the air: dash through, and your current clears it.
  moth: { name: 'Moth', hp: 36, poise: 18, r: 0.55, h: 1.1, speed: 5, keep: 9, hover: 1.6, openTime: 3.2,
    attack: { kind: 'dust', range: 22, wind: 0.9, strike: 0.05, count: 7, damage: 10, recover: 2.0 } },
  // Glides past you in a straight line and leaves a row of shots that open like a zip.
  ray: { name: 'Ray', hp: 74, poise: 34, r: 0.85, h: 0.9, speed: 6.2, keep: 12, hover: 0.7, openTime: 3.4,
    attack: { kind: 'sweep', range: 26, wind: 0.85, strike: 1.15, speed: 21, damage: 16, recover: 1.7 } },
  // The last one. It moves like you, and in the end it takes what you earned.
  other: { name: 'EINNOR', hp: 620, poise: 95, r: 0.7, h: 2.3, speed: 6.6, openTime: 3.2, attack: { kind: 'lunge', range: 15, wind: 0.6, strike: 0.36, speed: 30, damage: 17, recover: 0.4 } },
  boss: { name: 'Boss', hp: 430, poise: 85, r: 1.35, h: 3, speed: 3.6, openTime: 4, attack: { kind: 'shoot', range: 40, wind: 0.9, strike: 0.05, recover: 1, patterns: ['ring'] } },
};
// A boss is built from these: two ways to shoot, two ways to come at you, picked per floor.
const shot = (p, wind = 0.95) => ({ kind: 'shoot', range: 40, wind, strike: 0.05, recover: 1.0, patterns: [p] });
export const BOSS_SHOTS = [shot('spiral'), shot('wall'), shot('bigcross'), shot('ring', 0.7), shot('double')];
export const BOSS_MOVES = [
  { kind: 'lunge', range: 16, wind: 0.8, strike: 0.5, speed: 27, damage: 18, recover: 1.1 },
  { kind: 'leap', range: 24, wind: 0.9, strike: 0.75, reach: 4.4, damage: 20, recover: 1.2 },
  { kind: 'slam', range: 5, wind: 0.9, strike: 0.06, reach: 5.6, arc: 1.25, high: 1.5, damage: 24, recover: 1.3 },
];
// Three stages for the last fight: on foot, on its bird, then huge and wearing your colours.
const rush = (wind, recover) => ({ kind: 'lunge', range: 18, wind, strike: 0.38, speed: 30, damage: 17, recover });
export const OTHER = [
  { size: 1.35, land: 'flat', moves: [rush(0.6, 0.25), rush(0.4, 0.25), rush(0.4, 1.1), shot('volley', 0.75), { kind: 'leap', range: 26, wind: 0.75, strike: 0.7, reach: 3.4, damage: 18, recover: 1 }, shot('ring', 0.6)] },
  { size: 1.7, land: 'swell', rides: true, moves: [{ kind: 'dive', range: 34, wind: 0.95, strike: 0.5, damage: 20, recover: 0.5 }, { kind: 'dive', range: 34, wind: 0.6, strike: 0.46, damage: 20, recover: 1.2 }, shot('double', 0.8), { kind: 'lob', count: 5, range: 40, wind: 0.8, strike: 0.05, damage: 17, recover: 0.9 }, shot('volley', 0.7)] },
  { size: 2.5, land: 'spires', moves: [shot('spiral', 0.9), { kind: 'beam', range: 60, wind: 1.3, strike: 0.12, damage: 24, recover: 0.6 }, { kind: 'slam', range: 7, wind: 0.95, strike: 0.06, reach: 7, arc: 1.4, high: 1.5, damage: 26, recover: 1.2 }, shot('bigcross', 0.8), { kind: 'leap', range: 40, wind: 0.95, strike: 0.8, reach: 5.2, damage: 24, recover: 1.2 }, rush(0.7, 0.8)] },
];
// Every pattern is authored to be fired whole. Nothing deletes bullets afterwards.
export const PATTERNS = {
  ring: { count: 16, spread: Math.PI * 2, speed: 7.5, y: 0.55, r: 0.24, damage: 11 },            // low: jump it
  fan: { count: 5, spread: 0.7, speed: 12, y: 1.15, r: 0.22, damage: 11, aimed: true },          // body height: sidestep or dash
  cross: { count: 16, spread: Math.PI * 2, speed: 5, y: 0.6, r: 0.24, damage: 11, arms: 4, step: 1.7 },  // four lines: stand between them
  star: { count: 10, spread: Math.PI * 2, speed: 6, y: 0.55, r: 0.22, damage: 9 },                   // low: jump it
  spiral: { count: 34, spread: Math.PI * 4, speed: 4, curl: 5.5, y: 0.6, r: 0.25, damage: 11 },      // two arms opening out: walk with the turn
  wall: { count: 11, spread: 1.7, speed: 8.5, y: 1.1, r: 0.26, damage: 11, aimed: true },             // wide: dash through
  bigcross: { count: 30, spread: Math.PI * 2, speed: 4.5, y: 0.6, r: 0.25, damage: 11, arms: 6, step: 1.5 },
  volley: { count: 7, spread: 0.9, speed: 13, y: 1.15, r: 0.24, damage: 12, aimed: true },          // its own gun, the way you fire yours
  double: { count: 28, spread: Math.PI * 2, speed: 5.2, y: 0.55, r: 0.25, damage: 11, alt: 3 },       // two low rings, one behind the other: jump twice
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
