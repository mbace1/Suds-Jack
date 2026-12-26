// Kid Toko: cut-out rig. The face is the owner's master artwork (traced outlines in tokoFace.ts), worn as WHITE ON ONE CARRIER COLOUR on a perfectly
// circular head (canon: 'the circle (the face on a disc) fits as well as the egg-and-neck head', toko/master/README.md; the badge carrier, BRAND.md 2).
// Canon rule: the master face has no pupils; it acts only by squashing/lifting the eyes and breathing the smile. No lip-sync.
import React from 'react';
import {FACE} from './tokoFace';
// Carrier colours: exact hex values from the Toko guide (toko/master/README.md measured references, toko/js/palette.js STICKER). Option names are the guide's.
export const CARRIERS = {
  sky: {name: 'Sky (cyan)', hex: '#33B2D2'},      // owner's measured reference (README: 'the owner's files win'); palette.js STICKER.SKY is the older #4cb7e2
  blue: {name: 'Blue', hex: '#1149A6'},           // palette.js STICKER.BLUE
  purple: {name: 'Purple', hex: '#7C1D96'},       // palette.js STICKER.PURPLE
  green: {name: 'Green', hex: '#12783A'},         // palette.js STICKER.GREEN
  magenta: {name: 'Magenta (the original)', hex: '#F0027F'},
} as const;
export type Carrier = keyof typeof CARRIERS;
export const DEFAULT_CARRIER: Carrier = 'sky';
export const TK = {white: '#FFFFFF', black: '#000000', yellow: '#FFCC00'};
export type Expr = 'happy' | 'curious' | 'surprised' | 'laughing' | 'thinking' | 'proud';
export type Pose = 'idle' | 'wave' | 'point' | 'curious' | 'hips';
export type E = {lr: number; ll: number; sqL: number; sqR: number; tiltL: number; tiltR: number; gx: number; gy: number; gRot: number; headTilt: number};
export const EX: Record<Expr, E> = {
  happy: {ll: 0, lr: 0, sqL: 1, sqR: 1, tiltL: 0, tiltR: 0, gx: 1, gy: 1, gRot: 0, headTilt: 0},
  curious: {ll: -26, lr: 4, sqL: 1.12, sqR: 0.85, tiltL: -9, tiltR: 3, gx: 0.8, gy: 0.75, gRot: -7, headTilt: -6},
  surprised: {ll: -34, lr: -34, sqL: 1.2, sqR: 1.2, tiltL: 0, tiltR: 0, gx: 0.58, gy: 0.9, gRot: 0, headTilt: 0},
  laughing: {ll: 8, lr: 8, sqL: 0.55, sqR: 0.55, tiltL: 6, tiltR: -6, gx: 1.14, gy: 1.35, gRot: 0, headTilt: 4},
  // thinking = a curious, puzzled SMILE: one eye lifted and wide, the smile kept full size and cocked up on one side, head tilted
  thinking: {ll: -24, lr: 2, sqL: 1.18, sqR: 0.92, tiltL: -6, tiltR: 4, gx: 1.0, gy: 1.0, gRot: -9, headTilt: 8},
  // proud = a confident BIG smile: eyes soft, chin up, smile widened and deepened
  proud: {ll: -6, lr: -6, sqL: 0.72, sqR: 0.72, tiltL: 0, tiltR: 0, gx: 1.22, gy: 1.3, gRot: 0, headTilt: -5},
};
// Canon tempo (BRAND.md 5c): the blink closes (0.17 s), DWELLS shut (0.12 s) and opens slower than it closed (0.36 s). Beats are short, so blinks are scheduled inside them.
const blink = (t: number, at: number[]) => {
  let k = 1;
  for (const b of at) {
    const u = t - b;
    if (u > 0 && u < 0.65) k = Math.min(k, u < 0.17 ? 1 - 0.85 * Math.sin((u / 0.17) * Math.PI / 2) : u < 0.29 ? 0.15 : 0.15 + 0.85 * Math.sin(((u - 0.29) / 0.36) * Math.PI / 2));
  }
  return k;
};
const rad = (d: number) => (d * Math.PI) / 180;
// two-bone arm: angles in degrees, 0 = +x (screen right), 90 = down
const arm = (sx: number, sy: number, a1: number, a2: number, l1 = 58, l2 = 52) => {
  const ex = sx + Math.cos(rad(a1)) * l1, ey = sy + Math.sin(rad(a1)) * l1;
  return {ex, ey, hx: ex + Math.cos(rad(a2)) * l2, hy: ey + Math.sin(rad(a2)) * l2};
};
export const Toko: React.FC<{expr?: Expr; pose?: Pose; t: number; seed?: number; carrier?: Carrier; blinks?: number[]; inverted?: boolean}> = ({expr = 'happy', pose = 'idle', t, seed = 0, carrier = DEFAULT_CARRIER, blinks = [0.7], inverted = false}) => {
  const C = CARRIERS[carrier].hex, FACEC = inverted ? C : TK.white, DISC = inverted ? TK.white : C;
  const e = EX[expr], bl = blink(t, blinks), breathe = 1 + Math.sin(t * 2.6) * 0.012, bob = Math.sin(t * 2.6) * 2;
  // right arm (screen right) and left arm (with watch)
  let rA: [number, number] = [74 + Math.sin(t * 2.6) * 2, 86];
  let lA: [number, number] = [106 - Math.sin(t * 2.6) * 2, 94];
  if (pose === 'wave') rA = [-52, -95 + Math.sin(t * 11) * 24];
  if (pose === 'point') { rA = [-4 + Math.sin(t * 3) * 2, 2]; }
  if (pose === 'hips') { rA = [35, 135]; lA = [145, 45]; }
  if (pose === 'curious') lA = [150, -70 + Math.sin(t * 3) * 3];
  const R = arm(272, 352, rA[0], rA[1]), L = arm(128, 352, lA[0], lA[1]);
  const s = 0.30, fx = 200 - 350 * s, fy = 152 - 374 * s;
  const eye = (d: string, cx: number, ll: number, sq: number, tilt: number) => (
    <g transform={`translate(0 ${ll}) rotate(${tilt} ${cx} 300) translate(${cx} 320) scale(1 ${sq * bl}) translate(${-cx} -320)`}><path d={d} fill={FACEC} /></g>
  );
  return (
    <svg viewBox="0 0 400 600" width="100%" height="100%" style={{overflow: 'visible'}}>
      <g transform={`translate(0 ${bob})`}>
        {/* legs + sneakers */}
        <rect x="152" y="455" width="40" height="86" rx="16" fill={TK.black} />
        <rect x="208" y="455" width="40" height="86" rx="16" fill={TK.black} />
        <ellipse cx="166" cy="552" rx="36" ry="17" fill={TK.white} stroke={TK.black} strokeWidth="4" /><ellipse cx="234" cy="552" rx="36" ry="17" fill={TK.white} stroke={TK.black} strokeWidth="4" />
        <rect x="132" y="560" width="68" height="5" rx="2.5" fill={C} /><rect x="200" y="560" width="68" height="5" rx="2.5" fill={C} />
        {/* hood behind neck */}
        <ellipse cx="200" cy="322" rx="92" ry="34" fill={TK.black} />
        {/* back arm (left) first, then torso so sleeves tuck under the vest */}
        {[['l', L, 128, 352]].map(([k, A, sx, sy]: any) => (
          <g key={k}>
            <polyline points={`${sx},${sy} ${A.ex},${A.ey} ${A.hx},${A.hy}`} fill="none" stroke={TK.black} strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
            {/* Club Watch on the wrist */}
            <g transform={`translate(${A.hx - Math.cos(rad(lA[1])) * 22} ${A.hy - Math.sin(rad(lA[1])) * 22}) rotate(${lA[1]})`}>
              <rect x="-9" y="-22" width="18" height="44" rx="8" fill={C} /><circle r="15" fill={C} stroke={TK.black} strokeWidth="3" /><circle r="10.5" fill={TK.white} />
              <path d={`M0 0 L${6 * Math.cos(t * 2)} ${6 * Math.sin(t * 2)}`} stroke={TK.black} strokeWidth="2.4" strokeLinecap="round" /><path d={`M0 0 L${0} -8`} stroke={C} strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="14" cy="-12" r="3.4" fill={C} />
            </g>
            <circle cx={A.hx} cy={A.hy} r="19" fill={C} />
          </g>
        ))}
        <g transform={`translate(200 470) scale(1 ${breathe}) translate(-200 -470)`}>
          <rect x="116" y="318" width="168" height="160" rx="46" fill={TK.black} />
          <path d="M126 336 H182 V472 H134 Q124 472 124 462 Z" fill={TK.yellow} /><path d="M274 336 H218 V472 H266 Q276 472 276 462 Z" fill={TK.yellow} />
          <rect x="140" y="418" width="30" height="8" rx="4" fill={TK.black} /><rect x="230" y="418" width="30" height="8" rx="4" fill={TK.black} />
          <circle cx="200" cy="390" r="19" fill={TK.white} /><circle cx="200" cy="390" r="15" fill={C} /><path d="M193 390 q7 -9 14 0" stroke={TK.white} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        <rect x="176" y="262" width="48" height="66" rx="22" fill={C} />
        {/* head */}
        <g transform={`rotate(${e.headTilt + Math.sin(t * 1.7) * 1.2} 200 270)`}>
          <circle cx="200" cy="146" r="128" fill={DISC} />
          <g transform={`translate(${fx} ${fy}) scale(${s})`}>
            {eye(FACE.eyeL, 200, e.ll, e.sqL, e.tiltL)}
            {eye(FACE.eyeR, 496, e.lr, e.sqR, e.tiltR)}
            <g transform={`rotate(${e.gRot} 350 350) translate(350 350) scale(${e.gx * (1 + Math.sin(t * 2.6) * 0.012)} ${e.gy}) translate(-350 -350)`}>
              <path d={FACE.mouthOuter} fill={FACEC} /><path d={FACE.mouthInner} fill={FACEC} />
            </g>
          </g>
        </g>
        {/* front arm (right) */}
        <polyline points={`272,352 ${R.ex},${R.ey} ${R.hx},${R.hy}`} fill="none" stroke={TK.black} strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={R.hx} cy={R.hy} r="19" fill={C} />
        {pose === 'point' && <ellipse cx={R.hx + 14} cy={R.hy - 2} rx="15" ry="6.5" fill={C} />}
      </g>
    </svg>
  );
};
