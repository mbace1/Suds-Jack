// Kid Toko, rig v2 (2D cut-out) for the animation test reel.
// Face rules (BRAND.md 2, 2c, 7): the face is the traced master (tokoFace.ts), white on ONE Blue #1149A6 disc, flat, no outline/shadow/gradient,
// and the disc + face are NEVER rotated or squashed: the head only translates. Squash and stretch live on the body. Expressions are ONLY the
// approved set (EX in ../Toko.tsx: happy = canon resting face, curious, surprised, laughing, thinking, proud, plus the canon blink and breathing smile).
import React from 'react';
import {FACE} from '../tokoFace';
import {EX, Expr, TK, CARRIERS} from '../Toko';
export type Rig = {
  x: number; y: number; s: number;          // feet point on screen (px) and scale (screen px per rig unit)
  sq: number;                               // body stretch (>1 tall/thin, <1 squashed); volume kept
  crouch: number;                           // 0..1 knees bend, torso drops
  lean: number; headY: number;              // head offset (rig units), translation only
  hR: [number, number]; hL: [number, number]; // hand targets relative to each shoulder (rig units)
  expr: Expr; expr2?: Expr; ek?: number;    // expression and a short cross-blend to expr2 (no pops)
  blinks?: number[]; prop?: 'ruler' | 'brush' | null; propK?: number;
};
const blinkK = (t: number, at: number[]) => {
  let k = 1;
  for (const b of at) { const u = t - b; if (u > 0 && u < 0.65) k = Math.min(k, u < 0.17 ? 1 - 0.85 * Math.sin((u / 0.17) * Math.PI / 2) : u < 0.29 ? 0.15 : 0.15 + 0.85 * Math.sin(((u - 0.29) / 0.36) * Math.PI / 2)); }
  return k;
};
/** two-bone IK in 2D: shoulder -> target, returns elbow + hand (hand clamped to reach) */
const ik = (sx: number, sy: number, tx: number, ty: number, l1 = 60, l2 = 56, bend = 1) => {
  let dx = tx - sx, dy = ty - sy; let d = Math.hypot(dx, dy); const max = l1 + l2 - 0.5;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  if (d < 8) d = 8;
  const a = Math.atan2(dy, dx), c = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const ea = a + bend * c; const ex = sx + Math.cos(ea) * l1, ey = sy + Math.sin(ea) * l1;
  return {ex, ey, hx: sx + dx, hy: sy + dy};
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const Kid2: React.FC<{R: Rig; lagR: Rig; hist?: {x: number; y: number}[]; t: number}> = ({R, lagR, t}) => {
  const C = CARRIERS.blue.hex;
  const e1 = EX[R.expr], e2 = EX[R.expr2 ?? R.expr], k = R.ek ?? 0;
  const E = Object.fromEntries(Object.keys(e1).map((key) => [key, mix((e1 as any)[key], (e2 as any)[key], k)])) as typeof e1;
  const bl = blinkK(t, R.blinks ?? []), breathe = Math.sin(t * 2.6);
  const sq = R.sq * (1 + breathe * 0.008), sx = 1 / Math.sqrt(sq), cr = R.crouch * 46;
  const FY = 560; // feet line in rig units
  const yOf = (y: number) => FY - (FY - y) * sq + cr * (y < 455 ? 1 : (FY - y) / (FY - 455));
  const xOf = (x: number) => 200 + (x - 200) * sx;
  // shoulders follow the squashed torso; hands use the LAGGED rig (overlapping action / follow-through)
  const shR = {x: xOf(272), y: yOf(352)}, shL = {x: xOf(128), y: yOf(352)};
  const A = ik(shR.x, shR.y, shR.x + lagR.hR[0], shR.y + lagR.hR[1], 60, 56, -1);
  const B = ik(shL.x, shL.y, shL.x + lagR.hL[0], shL.y + lagR.hL[1], 60, 56, 1);
  const headDX = R.lean, headDY = yOf(262) - 262 + R.headY + Math.sin(t * 2.6) * 1.5;
  const s = 0.30, fx = 200 - 350 * s, fy = 152 - 374 * s;
  const eye = (d: string, cx: number, ll: number, sqE: number, tilt: number) => (
    <g transform={`translate(0 ${ll}) rotate(${tilt} ${cx} 300) translate(${cx} 320) scale(1 ${sqE * bl}) translate(${-cx} -320)`}><path d={d} fill={TK.white} /></g>
  );
  const arm = (sh: {x: number; y: number}, P: {ex: number; ey: number; hx: number; hy: number}, watch: boolean) => (
    <g>
      <polyline points={`${sh.x},${sh.y} ${P.ex},${P.ey} ${P.hx},${P.hy}`} fill="none" stroke={TK.black} strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
      {watch && <circle cx={mix(P.ex, P.hx, 0.72)} cy={mix(P.ey, P.hy, 0.72)} r="12" fill={C} stroke={TK.black} strokeWidth="3" />}
      <circle cx={P.hx} cy={P.hy} r="19" fill={C} />
    </g>
  );
  const W = 400 * R.s, H = 600 * R.s;
  return (
    <svg viewBox="0 0 400 600" width={W} height={H} style={{position: 'absolute', left: R.x - 200 * R.s, top: R.y - FY * R.s, overflow: 'visible'}}>
      {/* soft contact shadow on the ground (scene element, not on the mark) */}
      <ellipse cx="200" cy="566" rx={70 * (1 + R.crouch * 0.2) / Math.max(0.8, sq)} ry="12" fill="#000" opacity="0.18" />
      {/* legs + sneakers (legs shorten as he crouches) */}
      {[166, 234].map((lx, i) => (
        <g key={i}>
          <rect x={xOf(lx) - 20} y={yOf(455)} width="40" height={Math.max(30, FY - 12 - yOf(455))} rx="16" fill={TK.black} />
          <ellipse cx={lx + (i ? 6 : -6) * (1 - sx) * 8} cy="552" rx={36 / Math.sqrt(sx)} ry="17" fill={TK.white} stroke={TK.black} strokeWidth="4" />
          <rect x={lx - 34} y="560" width="68" height="5" rx="2.5" fill={C} />
        </g>
      ))}
      <ellipse cx={200 + headDX * 0.25} cy={yOf(322)} rx={92 * sx} ry="34" fill={TK.black} />
      {arm(shL, B, true)}
      {/* torso (squash/stretch here only) */}
      <g transform={`translate(200 ${FY}) scale(${sx} ${sq}) translate(-200 ${-FY}) translate(0 ${cr / sq})`}>
        <rect x="116" y="318" width="168" height="160" rx="46" fill={TK.black} />
        <path d="M126 336 H182 V472 H134 Q124 472 124 462 Z" fill={TK.yellow} /><path d="M274 336 H218 V472 H266 Q276 472 276 462 Z" fill={TK.yellow} />
        <rect x="140" y="418" width="30" height="8" rx="4" fill={TK.black} /><rect x="230" y="418" width="30" height="8" rx="4" fill={TK.black} />
        <circle cx="200" cy="390" r="19" fill={TK.white} /><circle cx="200" cy="390" r="15" fill={C} /><path d="M193 390 q7 -9 14 0" stroke={TK.white} strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      {/* neck */}
      <rect x={176 + headDX * 0.55} y={yOf(262)} width="48" height={yOf(328) - yOf(262)} rx="22" fill={C} />
      <ellipse cx={200 + headDX * 0.6} cy={yOf(300)} rx="40" ry="15" fill={TK.yellow} stroke={TK.black} strokeWidth="3" />
      {/* head: TRANSLATE ONLY. disc + face never rotate or squash */}
      <g transform={`translate(${headDX} ${headDY})`}>
        <circle cx="200" cy="146" r="128" fill={C} />
        <g transform={`translate(${fx} ${fy}) scale(${s})`}>
          {eye(FACE.eyeL, 200, E.ll, E.sqL, E.tiltL)}
          {eye(FACE.eyeR, 496, E.lr, E.sqR, E.tiltR)}
          <g transform={`rotate(${E.gRot} 350 350) translate(350 350) scale(${E.gx * (1 + breathe * 0.012)} ${E.gy}) translate(-350 -350)`}>
            <path d={FACE.mouthOuter} fill={TK.white} /><path d={FACE.mouthInner} fill={TK.white} />
          </g>
        </g>
      </g>
      {arm(shR, A, false)}
      {R.prop === 'brush' && (
        <g transform={`translate(${A.hx} ${A.hy}) rotate(${Math.atan2(A.hy - A.ey, A.hx - A.ex) * 57.3})`}>
          <rect x="6" y="-6" width="54" height="12" rx="5" fill="#8a5a32" /><rect x="56" y="-14" width="26" height="28" rx="6" fill="#d9b26a" stroke="#6b4421" strokeWidth="3" />
        </g>
      )}
      {R.prop === 'ruler' && (
        <g transform={`translate(${A.hx - 12} ${A.hy})`}>
          <rect x="-14" y={-300 * (R.propK ?? 1)} width="28" height={300 * (R.propK ?? 1)} rx="4" fill={TK.yellow} stroke={TK.black} strokeWidth="3" />
          {Array.from({length: Math.floor(10 * (R.propK ?? 1))}).map((_, i) => <rect key={i} x="-14" y={-30 * (i + 1)} width={i % 2 ? 10 : 18} height="3" fill={TK.black} />)}
        </g>
      )}
    </svg>
  );
};
