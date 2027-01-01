// Kid Toko animation test reel v2 (round 5). Toko feedback: no yellow oval at the neck; the 3D scene is the main approach; "he is now everywhere"
// -> he appears in four brief beats only (time-slit arrival, point at the painting, startle-then-laugh at the coffin, peek + jar tap), and the scenes carry the video.
// Body: the 3D toon body (Kid3D) with the face as a flat, camera-facing disc billboard. Faces: only the approved set (happy, curious, surprised, laughing, proud).
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio, Video} from '@remotion/media';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {loadFont as loadLilita} from '@remotion/google-fonts/LilitaOne';
import {loadFont as loadAtk} from '@remotion/google-fonts/AtkinsonHyperlegible';
import {P, SAFE} from '../lib';
import {KidOverlay, TempleScene, R3, ow, blink3} from './Reel3D';
import {Cover, Caption, Wipe, DayBadge, Paper, TL} from './Reel';
import {sk, ek, imp, lerp, seg, springT, clamp01, inOutCubic} from './anim';
const {fontFamily: DISPLAY} = loadLilita(); const {fontFamily: BODY} = loadAtk();
// ---------- 3D rig helpers ----------
export const hop3 = (t: number, a: number, b: number, h: number) => {
  const p = seg(t, a, b), x = inOutCubic(p) * 0.35 + p * 0.65; const y = 4 * h * p * (1 - p);
  const vy = t > a && t < b ? Math.abs(4 * h * (1 - 2 * p)) / (b - a) : 0; return {p, x, y, stretch: Math.min(0.2, vy * 0.07)};
};
export const REST_R: [number, number, number] = [0.05, -0.34, 0.1], REST_L: [number, number, number] = [-0.05, -0.34, 0.1];
export const base = (): R3 => ({x: 0, y: 0, z: 0, sq: 1, crouch: 0, lean: 0, hR: REST_R, hL: REST_L, expr: 'happy', blink: 1});
export const GROUND = ow(0, 1360).y;
// ---------- beat 1: arrival through the time-slit, over the Giza plate (overlay) ----------
const ARR = 0.6;
export const rigArrive = (T: number): R3 | null => {
  const t = T - ARR; if (t < 0.7 || t > 2.55) return null;
  const j = hop3(t, 0.75, 1.35, 0.7), ex = hop3(t, 2.0, 2.5, 0.35);
  const land = imp(t, 1.35, -0.22, 0.3, 17), antic = -0.13 * Math.exp(-((t - 1.93) ** 2) / 0.003) - 0.1 * Math.exp(-((t - 0.68) ** 2) / 0.002);
  const wv = seg(t, 1.5, 1.62) * (1 - seg(t, 1.88, 1.98));
  const R = base(); const px = lerp(540, 600, j.x) + lerp(0, 760, ex.x);
  Object.assign(R, {x: ow(px, 0).x, y: GROUND + j.y + ex.y, s: lerp(0.5, 1.0, inOutCubic(seg(t, 0.7, 1.35))), sq: 1 + j.stretch + ex.stretch + land + antic,
    crouch: Math.max(0, -land * 2.5) + Math.max(0, -antic * 3), expr: wv > 0.1 ? 'laughing' : t < 1.5 ? 'curious' : 'happy', blink: blink3(t, [1.7]),
    hR: [0.05 + 0.2 * wv + Math.sin(t * 14) * 0.05 * wv, -0.34 + 0.62 * wv, 0.12]});
  if (t > 0.7 && t < 1.35) { const u = Math.sin(Math.PI * j.p); R.hR = [0.05 + 0.2 * u, -0.34 + 0.6 * u, 0.1]; R.hL = [-0.05 - 0.2 * u, -0.34 + 0.6 * u, 0.1]; }
  return R;
};
// ---------- beat 2: points at the painting, the glyph lights up (overlay) ----------
const GLYPH = {x: 395, y: 640};
export const rigPoint = (T: number, S: TL['sections'], B: TL['beats']): R3 | null => {
  const t = T - S.glyph, a = B.afterlife - S.glyph; if (t < a - 1.3 || t > a + 1.3) return null;
  const inn = hop3(t, a - 1.2, a - 0.75, 0.28), out = hop3(t, a + 0.8, a + 1.2, 0.3);
  const px = lerp(1250, 700, inn.x) + lerp(0, 650, out.x);
  const land = imp(t, a - 0.75, -0.14, 0.3, 17) + imp(t, a + 1.2, -0.1, 0.3, 17), antic = -0.1 * Math.exp(-((t - (a + 0.74)) ** 2) / 0.003);
  const pk = sk(t, [[0, 0], [a - 0.42, -0.3, 0.7, 16], [a - 0.22, 1, 0.4, 15]]) * (1 - seg(t, a + 0.55, a + 0.75));
  const sh = {x: px - 0.24 * 330, y: 1360 - 0.78 * 330}; const dx = GLYPH.x - sh.x, dy = -(GLYPH.y - sh.y), dl = Math.hypot(dx, dy);
  const R = base();
  Object.assign(R, {x: ow(px, 0).x, y: GROUND + inn.y + out.y, sq: 1 + inn.stretch + out.stretch + land + antic, crouch: Math.max(0, -land * 2.2) + Math.max(0, -antic * 3),
    lean: -0.05 * clamp01(pk), expr: t < a + 0.12 ? 'curious' : 'proud', blink: blink3(t, [a - 0.9, a + 0.7]),
    hL: [lerp(REST_L[0], (dx / dl) * 0.39, clamp01(pk)) - Math.max(0, pk - 1) * 0.06, lerp(REST_L[1], (dy / dl) * 0.39, clamp01(pk)), 0.1]});
  return R;
};
// ---------- beat 3: startled by the coffin, cowers, peeks, laughs it off (temple set, real depth) ----------
export const COFFIN_UP = 0.55, COFFIN_HIT = 0.78;
export const rigCoffin = (t: number): R3 | null => {
  if (t < 0.25 || t > 3.25) return null;
  const back = hop3(t, 0.9, 1.25, 0.2), ex = hop3(t, 2.8, 3.2, 0.3), land = imp(t, 1.25, -0.16, 0.3, 17), antic = -0.12 * Math.exp(-((t - 0.84) ** 2) / 0.002);
  const cower = seg(t, 1.22, 1.35) * (1 - seg(t, 1.75, 1.95)), tremble = cower * Math.sin(t * 42) * 0.012;
  const laugh = t > 2.15 && t < 2.8, lb = laugh ? Math.abs(Math.sin((t - 2.15) * 11)) * 0.06 : 0;
  const peek = sk(t, [[0, 0], [1.8, 0.12, 0.5, 9], [2.15, 0, 0.55, 12]]);
  const R = base();
  const x = -0.4 - 0.4 * back.x - 1.3 * ex.x;
  const up = (k: number, side: number): [number, number, number] => [side * 0.32 * k + side * 0.04, -0.34 + 0.64 * k, 0.12];
  let hR = REST_R, hL = REST_L;
  if (t > 0.9 && t < 2.1) { const k = seg(t, 0.9, 1.0) * (1 - seg(t, 1.95, 2.1)); hR = up(k, 1); hL = up(k, -1); }
  if (laugh) { const k = seg(t, 2.15, 2.3) * (1 - seg(t, 2.65, 2.8)); hR = [lerp(0.05, -0.18, k), lerp(-0.34, -0.22, k), 0.16 * k + 0.1]; hL = [lerp(-0.05, 0.18, k), lerp(-0.34, -0.22, k), 0.16 * k + 0.1]; }
  Object.assign(R, {x: x + tremble, z: 0.3 - 0.2 * back.x, y: back.y + ex.y, sq: 1 + back.stretch + ex.stretch + land + antic - lb, crouch: cower * 0.55 + Math.max(0, -land * 2) + Math.max(0, -antic * 3),
    lean: peek - cower * 0.03, hR, hL, expr: t < 0.88 ? 'curious' : t < 1.8 ? 'surprised' : laugh ? 'laughing' : t < 2.15 ? 'curious' : 'happy', blink: blink3(t, [0.5, 2.0])});
  return R;
};
// ---------- beat 4: peeks from behind the column, hops out, taps the jar (it wobbles) (temple set) ----------
export const camAng = (t: number, dur: number) => -0.16 + inOutSine01(t / dur) * 0.3;
export const inOutSine01 = (p: number) => -(Math.cos(Math.PI * clamp01(p)) - 1) / 2;
export const COL = {x: -0.75, z: 0.3};
export const rigJar = (t: number, dur: number, J: number): R3 | null => {
  const tap = J - 0.18; if (t < 0.15 || t > J + 0.9) return null;
  // hidden spot: on the camera-to-column line, behind the column
  const ca = camAng(t, dur), hx = COL.x - (6 * Math.sin(ca) - COL.x) * (0.8 / (6 - COL.z)) * 1.0;
  const peek = sk(t, [[0, 0], [0.2, 0.5, 0.5, 11], [0.7, 0.0, 0.6, 20], [0.95, 0.55, 0.45, 10], [1.45, 0.0, 0.6, 12]]);
  const inn = hop3(t, J - 0.85, J - 0.45, 0.22), out = hop3(t, J + 0.45, J + 0.85, 0.2);
  const land = imp(t, J - 0.45, -0.15, 0.3, 17), antic = -0.1 * Math.exp(-((t - (J - 0.9)) ** 2) / 0.003);
  const front = t > J - 0.9 ? 1 : 0;
  const hid = {x: hx, z: -0.5};
  // step out sideways first, then forward past the column's front plane (never through it); leave the same way in reverse
  const e = (a: number, b: number, p: number) => inOutCubic(seg(p, a, b)), FX = -0.1, FZ = 0.8;
  const leaving = t >= J + 0.45;
  const x = !front ? hid.x + peek * 0.3 : leaving ? lerp(FX, hid.x, e(0.4, 1, out.p)) : lerp(hid.x, FX, e(0, 0.6, inn.p));
  const z = !front ? hid.z : leaving ? lerp(FZ, hid.z, e(0, 0.6, out.p)) : lerp(hid.z, FZ, e(0.3, 1, inn.p));
  const reach = ek(t, 0, [[tap - 0.25, tap, 1], [tap + 0.15, tap + 0.5, 0.0]]);
  const bob = imp(t, tap, 0.05, 0.3, 30) + imp(t, tap + 0.14, 0.04, 0.3, 30);
  const R = base();
  Object.assign(R, {x, z, y: inn.y + out.y, sq: 1 + inn.stretch + out.stretch + land + antic, crouch: front ? Math.max(0, -land * 2.2) + Math.max(0, -antic * 3) : 0.25,
    lean: front ? 0 : peek * 0.25, hR: [lerp(0.05, 0.12, clamp01(reach)), lerp(-0.34, 0.17, clamp01(reach)) + bob, 0.1 * reach], hL: REST_L,
    expr: !front ? (t > 0.7 && t < 1.0 ? 'surprised' : t > 1.1 ? 'laughing' : 'curious') : t > tap + 0.1 ? 'laughing' : 'curious', blink: blink3(t, [0.5, 1.9, 3.6])});
  return R;
};
// ---------- scenes ----------
export const lag = (f: (T: number) => R3 | null, T: number): R3 | null => { const R = f(T), L = f(T - 0.055); return R ? {...R, hR: L ? L.hR : R.hR, hL: L ? L.hL : R.hL} : null; };
const OverlayBlur: React.FC<{f: (T: number) => R3 | null; T: number}> = ({f, T}) => {
  const a = f(T), b = f(T - 1 / 60); if (!a) return null;
  const v = b ? Math.hypot(a.x - b.x, a.y - b.y) * 330 : 0; const R = lag(f, T);
  return v > 9 ? <CameraMotionBlur shutterAngle={170} samples={6}><KidOverlay R={R} /></CameraMotionBlur> : <KidOverlay R={R} />;
};
const Giza: React.FC<{T: number; tl: TL}> = ({T, tl}) => {
  const t = T - ARR; const open = sk(t, [[0, 0], [0.35, 1, 0.5, 10], [1.45, 0, 0.7, 12]]); const w = Math.max(0, open) * 300;
  const N = 16, jag = (i: number, k: number) => Math.sin(i * 2.3 + k) * 14 + ((i * 29 + k * 7) % 11) - 5;
  const left = Array.from({length: N + 1}, (_, i) => `${540 - (w / 2) * Math.sin((i / N) * Math.PI) + jag(i, 1) * open},${600 + i * 50}`).join(' ');
  const right = Array.from({length: N + 1}, (_, i) => `${540 + (w / 2) * Math.sin((i / N) * Math.PI) + jag(i, 4) * open},${600 + i * 50}`).reverse().join(' ');
  const poly = `${left} ${right}`;
  return (
    <AbsoluteFill>
      <Video src={staticFile('media/pyramid_establishing.mp4')} muted style={{width: 1080, height: 1920, objectFit: 'cover'}} />
      <AbsoluteFill style={{background: 'linear-gradient(#00000000 62%, #00000055)'}} />
      {open > 0.01 && <svg width="1080" height="1920" style={{position: 'absolute'}}><polygon points={poly} fill={P.night} stroke={P.ink} strokeWidth="6" />
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={540 + Math.sin(i * 2.1 + t * 3) * w * 0.3} cy={700 + i * 120} r="5" fill={P.gold} opacity={open} />)}</svg>}
      {t < 0.95 ? <AbsoluteFill style={{clipPath: `polygon(${poly.split(' ').map((q) => q.replace(',', 'px ') + 'px').join(', ')})`}}><OverlayBlur f={rigArrive} T={T} /></AbsoluteFill> : <OverlayBlur f={rigArrive} T={T} />}
      <DayBadge T={T} tl={tl} />
      <Caption tl={tl} T={T} y={1010} />
    </AbsoluteFill>
  );
};
const Glyph: React.FC<{T: number; tl: TL}> = ({T, tl}) => {
  const a = tl.beats.afterlife; const k = clamp01(springT(T - a, 0.6, 10)); const glow = 0.5 + 0.5 * Math.sin((T - a) * 6); const R = 105;
  return (
    <AbsoluteFill>
      <Cover src="art/547713.jpg" z={1.6} x={160} y={200} />
      {T > a - 0.05 && <svg width="1080" height="1920" style={{position: 'absolute'}}>
        <circle cx={GLYPH.x} cy={GLYPH.y} r={R * (1.6 - 0.6 * k)} fill={P.gold} opacity={0.18 * k} />
        <circle cx={GLYPH.x} cy={GLYPH.y} r={R} fill="none" stroke={P.gold} strokeWidth={10} strokeDasharray={2 * Math.PI * R} strokeDashoffset={2 * Math.PI * R * (1 - k)} strokeLinecap="round" opacity={0.85 + 0.15 * glow} />
      </svg>}
      <OverlayBlur f={(x) => rigPoint(x, tl.sections, tl.beats)} T={T} />
      <Caption tl={tl} T={T} y={1430} />
    </AbsoluteFill>
  );
};
const Coffin: React.FC<{T: number; S: TL['sections']}> = ({T, S}) => {
  const t = T - S.mummy; const rise = 1 - springT(t - COFFIN_UP, 0.5, 11);
  return <TempleScene t={t} dur={3.3} mode="coffin" R={rigCoffin(t)} rise={Math.max(-0.03, rise)} />;
};
const Jar: React.FC<{T: number; tl: TL}> = ({T, tl}) => {
  const S = tl.sections, t = T - S.temple, J = tl.beats.jars - S.temple, dur = S.end - S.temple;
  const wob = imp(t, J - 0.18, 0.09, 0.22, 14) + imp(t, J - 0.04, 0.05, 0.22, 14);
  return (<AbsoluteFill><TempleScene t={t} dur={dur} mode="jar" R={rigJar(t, dur, J)} wobble={wob} /><Caption tl={tl} T={T} y={1400} /></AbsoluteFill>);
};
const End: React.FC = () => (
  <AbsoluteFill>
    <Paper />
    <div style={{position: 'absolute', top: 760, left: SAFE.left, right: SAFE.right, textAlign: 'center', fontFamily: DISPLAY, fontSize: 104, color: P.terracotta, WebkitTextStroke: `8px ${P.ink}`, paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>Time Machine Club</div>
    <div style={{position: 'absolute', top: 900, left: SAFE.left, right: SAFE.right, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 40, color: P.ink}}>kid Toko animation test v2 · internal</div>
  </AbsoluteFill>
);
export const KidReelV2: React.FC<{tl: TL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sections;
  const order: [number, React.ReactNode][] = [[S.giza, <Giza T={T} tl={tl} />], [S.glyph, <Glyph T={T} tl={tl} />], [S.mummy, <Coffin T={T} S={S} />], [S.temple, <Jar T={T} tl={tl} />], [S.end, <End />]];
  let cur = 0; order.forEach(([s], i) => { if (T >= s - 0.2) cur = i; });
  const prev = cur > 0 ? order[cur - 1][1] : null; const inWipe = T < order[cur][0] + 0.25 && cur > 0;
  return (
    <AbsoluteFill style={{background: P.ink}}>
      {inWipe && prev}
      {cur > 0 ? <Wipe T={T} at={order[cur][0]}>{order[cur][1]}</Wipe> : order[0][1]}
      <Audio src={staticFile('reel/mix_v2.wav')} />
    </AbsoluteFill>
  );
};
