// The pump. Pure, like the board it drives: this wraps the same board model as
// 1.0 (../../js/physics.js) and adds legs to it.
//
// Pressing extends the legs, letting go folds them. Pushing off the snow does
// work, and how much depends on how hard the snow is pushing back: in a hollow
// taken at speed that is several times your weight, over a crest it is nothing.
// So extend through the hollow and fold over the top, and the difference is
// yours to keep; do it the other way round and you pay it. That is the whole
// rule, and it is the real one - nothing here knows what "good timing" is.
import { createRider, stepRider, G } from '../../js/physics.js?v=4';
import { RUN } from './mountain.js?v=1';

export const STROKE = 0.62;            // metres of leg
export const PUSH_RATE = 2.6;          // strokes a second, out
export const FOLD_RATE = 4.4;          // and back
export const REST = 0.22;              // how extended the legs sit with nobody pressing
export const WORK = 5;              // a thumb is not a thigh: this much more than the real thing
export const SPOIL = 0.4;             // a badly timed press costs this share of what physics says
export const SOAK = 22;                // m/s^2 of falling-away ground that folded legs can follow
export const SPRING = 1.6;             // m/s off a lip you pressed through
export const FAST = 38;                // m/s past which pushing adds nothing

export function createRide(t, x, z) {
  const s = createRider(t, x, z);
  s.legs = REST; s.press = 0; s.gain = 0; s.load = 1; s.pumped = 0; s.bend = 0; s.home = false; s.since = 0;
  return s;
}

// input: { lean, press: 0..1, brake, up, down, jump }
// ev adds pump(gain) - called when a press comes to its end, with the m/s it earned
export function stepRide(s, input, dt, t, ev = {}) {
  const press = input.press ? 1 : 0, was = s.legs;
  const speed = Math.hypot(s.vx, s.vy, s.vz);
  const want = s.grounded ? (press ? 1 : REST) : press ? 0.35 : 0.6;
  const rate = want > s.legs ? PUSH_RATE : FOLD_RATE;
  s.legs += Math.max(-rate * dt, Math.min(rate * dt, want - s.legs));
  s.bend = 0;
  if (s.grounded && speed > 3 && s.tumble <= 0) {
    const h = Math.hypot(s.vx, s.vz) || 1;
    s.bend = t.bend(s.x, s.z, s.vx / h, s.vz / h);
    const pull = speed * speed * s.bend;                         // m/s^2 the curve adds to your weight
    s.load = 1 + pull / G;
    const work = Math.max(-1.2, s.load - 1) * G * (s.legs - was) * STROKE * WORK;
    const room = work > 0 ? Math.max(0, 1 - speed / FAST) * 1.6 : 1;
    const dv = Math.max(-0.25, Math.min(0.25, work * Math.min(1, room) * (work < 0 ? SPOIL : 1) / speed));
    const k = (speed + dv) / speed;
    s.vx *= k; s.vy *= k; s.vz *= k;
    s.gain += dv;
  } else s.load = s.grounded ? 1 : 0;
  if (s.press && !press) { if (s.grounded || s.gain) { if (s.gain > 0.12) s.pumped++; ev.pump?.(s.gain); } s.gain = 0; }
  if (press && !s.press) s.gain = 0;
  s.press = press; s.since = press ? s.since + dt : 0;

  const flying = !s.grounded;
  stepRider(s, {
    lean: input.lean, brake: flying ? (input.down ?? 0) : input.brake, tuck: flying ? (input.up ?? 0) : 0,
    jump: input.jump, grab: flying && !!press && s.air > 0.18,
    // folded legs follow the ground down; straight ones throw you off it
    stick: press ? 0 : SOAK,
  }, dt, t, ev);
  // legs still driving when the snow runs out are a jump; legs that were straight all along are not
  if (!flying && !s.grounded && press && !input.jump && s.since < 1.3) s.vy += SPRING;
  if (!s.home && -s.z >= RUN) { s.home = true; ev.done?.(); }
  return s;
}

// The timing, for a bot and for the first two lessons: is now a moment to press?
export function hollowAhead(s, t, lead = 0.07) {
  const h = Math.hypot(s.vx, s.vz) || 1, r = Math.max(1, Math.hypot(s.vx, s.vz)) * lead;
  return t.bend(s.x + s.vx / h * r, s.z + s.vz / h * r, s.vx / h, s.vz / h);
}
