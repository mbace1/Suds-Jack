// How each machine rides. The game is called Powder: every one of them is a
// board in deep snow first and a rocket second. They share four things:
//   it sinks when it is slow and floats up as it gets going,
//   it goes over on its edge to turn, and the edge bites,
//   the turn loads up under you, and
//   when you come off the edge that load throws you up and out of the corner.
// What differs is where the weight sits and how much of each you get.
//
// vehicle.js is shared with the game that is live, so nothing in it changes:
// its numbers are swapped for this machine's while this machine is stepped.
import { SPEC } from '../js/vehicle.js?v=12';

const POWDER = {
  rest: 1.10, padK: 21000, padC: 3900,          // softer than the hover car: it sinks into a turn and comes back
  rollArm: 0.30,
  bankSlowTo: 10, bankFastFrom: 48,
  edgeFull: 0.20, edgeDig: 0.62, plantFloat: 0.25,
  planeMin: 3, planeFull: 28, planeLift: 0.80,
  plow: 95, wallow: 0.16,
  slipK: 6600, weather: 380, spoolUp: 0.42,
};
export const FEEL = {
  board: { ...POWDER, name: 'Weight on the tail. Deepest lean, biggest kick out of a turn.',
    mass: 1300, front: 0.45, drive: 'rear', thrust: 18200, edge: 0.85,
    bankMax: 0.52, bankMaxSlow: 0.70, bankSteer: 0.30, bankSteerSlow: 0.50, bankLag: 0.17,
    steer: 64000, yawDamp: 36000, Izz: 8200, lockRef: 23, pop: 2.6, surge: 9.5, shove: 11 },
  runner: { ...POWDER, name: 'Weight on the nose. Quickest into a turn, holds the tightest line.',
    mass: 1240, front: 0.54, drive: 'front', thrust: 17400, edge: 1.0,
    bankMax: 0.38, bankMaxSlow: 0.54, bankSteer: 0.22, bankSteerSlow: 0.40, bankLag: 0.11,
    steer: 46000, yawDamp: 36000, Izz: 7200, lockRef: 25, pop: 1.6, surge: 7.5, shove: 12.5 },
  ray: { ...POWDER, name: 'Heavy and even. Floats highest, sweeps wide, strongest pull.',
    mass: 1560, front: 0.49, drive: 'rear', thrust: 20800, edge: 0.78,
    bankMax: 0.42, bankMaxSlow: 0.56, bankSteer: 0.24, bankSteerSlow: 0.38, bankLag: 0.24,
    padK: 23500, padC: 4400, planeFull: 24, planeLift: 0.84, slipK: 5600,
    steer: 78000, yawDamp: 39000, Izz: 9800, lockRef: 23, pop: 2.0, surge: 8.5, shove: 10 },
};
export const DROP = POWDER.rest - SPEC.rest;     // longer legs, same stance: how far the drawn body hangs below the old seat

const KEYS = Object.keys(FEEL.board).filter(k => k in SPEC), HOUSE = Object.fromEntries(KEYS.map(k => [k, SPEC[k]]));

/** Give this sled a machine's balance: the feet move, the weight stays. */
export function mount(v, kind, parts = []) {
  const F = v.feel = { ...FEEL[kind] }; for (const p of parts) p.feel?.(F); v.drive = F.drive; v.press = v.kick = 0; v.pressed = 0;
  v.pads.forEach((p, i) => { p.z = (i < 2 ? -1 : 1) * SPEC.hl + (0.5 - F.front) * -2 * SPEC.hl; });
}

/** One step of the sled, on its own numbers. */
export function ride(v, dt, c) {
  const F = v.feel; if (!F) { v.update(dt, c); return; }
  for (const k of KEYS) SPEC[k] = F[k];
  try { v.update(dt, c); } finally { Object.assign(SPEC, HOUSE); }
  // the turn loads up ...
  const side = Math.sign(c.steer) || 0, g = v.grounded ? v.edge * Math.min(1.4, Math.abs(v.gLat)) : 0;
  if (g > v.press) { v.press += (g - v.press) * Math.min(1, dt / 0.40); if (side) v.pressed = side; }
  // ... and lets go when you come off the edge, or roll over to the other one
  else if (v.press > 0.22 && v.grounded && (side !== v.pressed || v.edge < 0.35)) {
    v.vel.y += F.pop * v.press; v.kick = v.press; v.let = v.press; v.press = 0;
  } else v.press = Math.max(0, v.press - dt * 0.5);
  if (v.kick > 0.01) {
    const a = F.surge * v.kick * c.throttle * dt; v.vel.x += Math.sin(v.yaw) * a; v.vel.z -= Math.cos(v.yaw) * a; v.kick *= Math.exp(-dt / 0.45);
  }
  // a rocket shoves hardest when it is slow: off the line, and out of a tight one
  if (v.grounded && !v.tripped) { const a = F.shove * v.n1 * v.n1 * c.throttle * Math.max(0, 1 - v.speed / 42) * dt; v.vel.x += Math.sin(v.yaw) * a; v.vel.z -= Math.cos(v.yaw) * a; }
  // brake into a turn and the tail comes round: the slash
  if (c.brake && v.grounded && Math.abs(c.steer) > 0.25 && v.speed > 9) v.yawRate += c.steer * 2.4 * dt;
}
