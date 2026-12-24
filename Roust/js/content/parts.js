// Pills. One pill grows and colours a body part and brings a skill; a second pill of the
// same part mutates it: new shape, stronger skill. `word` is all the text the player sees.
export const PARTS = {
  head: { paint: 'red', word: 'SPARKS' },        // finishing an enemy releases homing sparks
  rightHand: { paint: 'yellow', word: 'POWER' }, // harder shots, finishing heals more
  leftHand: { paint: 'blue', word: 'WARD' },     // soaks up one hit, then recharges
  body: { paint: 'silver', word: 'DASH +' },     // spare dashes
  rightFoot: { paint: 'purple', word: 'TRAIL' }, // the dash leaves burning ink
  leftFoot: { paint: 'green', word: 'SLAM' },    // landing sends out a shockwave
};
export const MAX_LEVEL = 2;
