// The six skills that grow a body part. A second dose mutates the part; more only strengthen it.
export const PARTS = {
  head: { paint: 'red' },        // finishing an enemy releases homing sparks
  rightHand: { paint: 'yellow' }, // harder shots, finishing heals more
  leftHand: { paint: 'blue' },   // soaks up one hit, then recharges
  body: { paint: 'silver' },     // spare dashes
  rightFoot: { paint: 'purple' }, // the dash leaves burning ink
  leftFoot: { paint: 'green' },  // landing sends out a shockwave
};
export const MAX_LEVEL = 3;
