// Kid Toko animation test reel (round 4): approach A (upgraded 2D cut-out rig) through the content, then A vs B (3D body + flat face billboard)
// side by side, then the emotion tests built only from approved expressions. Timed to public/reel/timeline.json (written by pipeline/reel_audio.py).
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Audio, Video} from '@remotion/media';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {loadFont as loadLilita} from '@remotion/google-fonts/LilitaOne';
import {loadFont as loadAtk} from '@remotion/google-fonts/AtkinsonHyperlegible';
import {P, SAFE} from '../lib';
import {Expr} from '../Toko';
import {Kid2, Rig} from './Kid2';
import {TempleKid} from './Reel3D';
import {sk, ek, imp, hop, lerp, seg, inOutCubic, springT, clamp01} from './anim';
const {fontFamily: DISPLAY} = loadLilita(); const {fontFamily: BODY} = loadAtk();
export type TL = {sections: Record<string, number>; emo: string[]; emo_beat: number; total: number; frames: number; words: {w: string; s: number; e: number; hl: boolean}[]; beats: Record<string, number>; voice: Record<string, number>};
const BASE: Rig = {x: 540, y: 1360, s: 0.9, sq: 1, crouch: 0, lean: 0, headY: 0, hR: [10, 110], hL: [-10, 110], expr: 'happy', blinks: []};
const HANDS = {
  rest: {hR: [14, 108], hL: [-14, 108]}, wave: {hR: [50, -120], hL: [-14, 108]}, hips: {hR: [-30, 60], hL: [30, 60]},
  up: {hR: [70, -110], hL: [-70, -110]}, face: {hR: [-60, -70], hL: [60, -70]}, chin: {hR: [-62, -66], hL: [30, 60]},
  belly: {hR: [-50, 70], hL: [50, 70]}, brow: {hR: [14, 108], hL: [55, -112]}, out: {hR: [110, 10], hL: [-110, 10]},
} as const;
type HK = keyof typeof HANDS;
const hands = (a: HK, b: HK, k: number) => ({hR: [lerp(HANDS[a].hR[0], HANDS[b].hR[0], k), lerp(HANDS[a].hR[1], HANDS[b].hR[1], k)] as [number, number], hL: [lerp(HANDS[a].hL[0], HANDS[b].hL[0], k), lerp(HANDS[a].hL[1], HANDS[b].hL[1], k)] as [number, number]});
// ---------- section rigs (global time T) ----------
const rigArrive = (T: number, S: TL['sections']): Rig => {
  const t = T - S.arrive; const j = hop(t, 0.75, 1.35, 260), ex = hop(t, 2.5, 2.95, 180);
  const land = imp(t, 1.35, -0.22, 0.3, 17), antic = -0.14 * Math.exp(-((t - 2.42) ** 2) / 0.003) - 0.1 * Math.exp(-((t - 0.68) ** 2) / 0.002);
  const wv = seg(t, 1.6, 1.75) * (1 - seg(t, 2.2, 2.35));
  const H = hands('rest', wv > 0 ? 'wave' : 'rest', wv); H.hR[0] += Math.sin(t * 14) * 26 * wv;
  if (t > 0.7 && t < 1.35) Object.assign(H, hands('rest', 'up', Math.sin(Math.PI * j.p)));
  return {...BASE, ...H, x: lerp(540, 600, j.x) + lerp(0, 760, ex.x), y: 1360 + j.y + ex.y, s: lerp(0.5, 0.9, inOutCubic(seg(t, 0.7, 1.35))),
    sq: 1 + j.stretch * 2.2 + ex.stretch * 2.2 + land + antic, crouch: Math.max(0, -land * 2.5) + Math.max(0, -antic * 3), expr: wv > 0.1 ? 'laughing' : 'happy', expr2: 'happy', ek: 0, blinks: [1.9]};
};
const JAR = {x: 330, y: 1365, w: 262, h: 650};
const rigPeek = (T: number, S: TL['sections']): Rig => {
  const t = T - S.peek;
  // 1) from the right frame edge; 2) from behind the jar (duck, second peek); 3) step out
  const edgeX = sk(t, [[0, 1300], [0.3, 1095, 0.5, 11], [1.45, 1115, 0.5, 20], [1.55, 1320, 0.7, 22]]);
  const jarX = sk(t, [[0, JAR.x], [1.9, JAR.x + 205, 0.5, 11], [2.55, JAR.x, 0.7, 24], [3.05, JAR.x + 190, 0.45, 12]]);
  const h1 = hop(t, 3.65, 4.05, 70), h2 = hop(t, 4.1, 4.5, 50);
  const stepX = lerp(JAR.x + 190, 520, h1.x) + lerp(0, 160, h2.x);
  const phase = t < 1.75 ? 0 : t < 3.6 ? 1 : 2;
  const x = phase === 0 ? edgeX : phase === 1 ? jarX : stepX;
  const lean = phase === 0 ? sk(t, [[0, 0], [0.32, -78, 0.45, 9], [1.45, -92, 0.6, 20], [1.55, 0, 0.7, 18]]) : phase === 1 ? sk(t, [[0, 0], [1.9, 40, 0.45, 9], [2.55, -20, 0.6, 22], [3.05, 46, 0.45, 9], [3.6, 0, 0.6, 12]]) : 0;
  const land = imp(t, 4.05, -0.16, 0.3, 17) + imp(t, 4.5, -0.2, 0.3, 17);
  const expr: Expr = phase === 0 ? 'curious' : phase === 1 ? (t > 2.2 && t < 2.6 ? 'surprised' : t > 3.15 ? 'laughing' : 'curious') : 'happy';
  const H = phase === 0 ? hands('rest', 'out', 0.0) : phase === 1 ? hands('rest', 'face', t > 2.2 && t < 2.7 ? 0.6 : 0) : hands('rest', 'wave', seg(t, 4.6, 4.8) * (1 - seg(t, 5.2, 5.4)));
  if (phase === 0) H.hL = [-64, 30];
  return {...BASE, ...H, x, y: 1360 + (phase === 2 ? h1.y + h2.y : 0), lean, crouch: phase === 1 && t > 3.0 ? 0.35 : Math.max(0, -land * 2.5), sq: 1 + h1.stretch * 2 + h2.stretch * 2 + land, expr, blinks: [0.9, 2.0, 4.9]};
};
const rigCounter = (T: number, S: TL['sections'], B: TL['beats']): Rig => {
  const t = T - S.counter, f = B.forty - S.counter;
  const bounce = t < f ? Math.abs(Math.sin(t * 7.5)) * 0.18 * seg(t, 0.6, 0.9) : 0;
  const j = hop(t, f + 0.12, f + 0.62, 170), land = imp(t, f + 0.62, -0.22, 0.3, 16), antic = -0.15 * Math.exp(-((t - f + 0.0) ** 2) / 0.004);
  const after = seg(t, f + 0.75, f + 0.95);
  const H = t < f ? hands('rest', 'brow', seg(t, 0.4, 0.7)) : t < f + 0.7 ? hands('brow', 'up', seg(t, f, f + 0.15)) : hands('up', 'hips', after);
  return {...BASE, ...H, x: 800, y: 1440 + j.y, s: 0.82, lean: sk(t, [[0, 0], [0.5, -34, 0.5, 8]]) * (1 - after), crouch: bounce + Math.max(0, -antic * 3) + Math.max(0, -land * 2.5),
    sq: 1 + j.stretch * 2.3 + land + antic, expr: t < f ? 'curious' : t < f + 0.75 ? 'surprised' : 'proud', blinks: [1.2, 3.9]};
};
const GLYPH = {x: 395, y: 640, r: 105};
const rigGlyph = (T: number, S: TL['sections'], B: TL['beats']): Rig => {
  const t = T - S.glyph, a = B.afterlife - S.glyph, bl = B.believed - S.glyph;
  const walk1 = hop(t, bl, bl + 0.4, 50), walk2 = hop(t, bl + 0.45, bl + 0.85, 40);
  const x = 820 - 120 * walk1.x - 110 * walk2.x;
  // point: anticipation (pull back) -> thrust -> overshoot -> settle
  const pk = sk(t, [[0, 0], [a - 0.42, -0.3, 0.7, 16], [a - 0.22, 1, 0.4, 15]]);
  const sh = {x: x + (272 - 200) * 0.9, y: 1360 - (560 - 352) * 0.9};
  const tx = (GLYPH.x - sh.x) / 0.9, ty = (GLYPH.y - sh.y) / 0.9; const dl = Math.hypot(tx, ty);
  const ptR: [number, number] = [lerp(14, (tx / dl) * 116, clamp01(pk)) + (pk > 1 ? (pk - 1) * 20 : 0), lerp(108, (ty / dl) * 116, clamp01(pk))];
  const H = t < bl ? hands('rest', 'chin', seg(t, 0.1, 0.35) * (1 - seg(t, bl - 0.25, bl))) : {hR: ptR, hL: [-20, 100] as [number, number]};
  if (t >= bl && pk < 0.05) Object.assign(H, hands('rest', 'rest', 0));
  const land = imp(t, bl + 0.4, -0.12, 0.3, 17) + imp(t, bl + 0.85, -0.15, 0.3, 17);
  const tap = t < bl ? Math.max(0, Math.sin(t * 9)) * 0.04 : 0;
  return {...BASE, ...H, x, y: 1360 + walk1.y + walk2.y, sq: 1 + walk1.stretch * 2 + walk2.stretch * 2 + land, crouch: tap + Math.max(0, -land * 2), lean: t < bl ? 14 : -10 * clamp01(pk),
    expr: t < bl ? 'thinking' : t < a + 0.15 ? 'curious' : 'laughing', expr2: undefined, blinks: [0.8, 2.6]};
};
const BLOCK = {x: 600, y: 1100, w: 380, h: 250};
const rigBrush = (T: number, S: TL['sections']): Rig => {
  const t = T - S.brush; const strokes = [0.6, 1.2, 1.8];
  let sw = 0; for (const s of strokes) { const u = (t - s) / 0.45; if (u > -0.3 && u < 1) sw = u < 0 ? -0.4 * Math.sin((u / -0.3) * Math.PI / 2) : Math.sin(u * Math.PI / 2) * (1 - u * 0.2); }
  const j = hop(t, 2.65, 3.1, 140), land = imp(t, 3.1, -0.2, 0.3, 17);
  const brushing = t < 2.4;
  const hR: [number, number] = brushing ? [lerp(70, 165, (sw + 0.4) / 1.4), lerp(-20, 30, (sw + 0.4) / 1.4)] : t < 2.65 ? [40, 40] : [70, -110];
  return {...BASE, hR, hL: brushing ? [-30, 70] : t < 2.65 ? [-14, 108] : [-70, -110], x: 255, y: 1360 + j.y, lean: brushing ? 18 + sw * 10 : 0, sq: 1 + j.stretch * 2.3 + land - (brushing ? Math.abs(sw) * 0.03 : 0),
    crouch: brushing ? 0.25 : Math.max(0, -land * 2.5), expr: t < 2.45 ? 'curious' : 'laughing', prop: brushing || t < 2.6 ? 'brush' : null, blinks: [1.5]};
};
const rigMummy = (T: number, S: TL['sections']): Rig => {
  const t = T - S.mummy; const back = hop(t, 0.78, 1.08, 90), land = imp(t, 1.08, -0.18, 0.3, 17);
  const antic = -0.12 * Math.exp(-((t - 0.7) ** 2) / 0.002);
  const cower = seg(t, 1.05, 1.2) * (1 - seg(t, 1.85, 2.1)); const tremble = cower * Math.sin(t * 40) * 3;
  const peekL = sk(t, [[0, 0], [1.9, -38, 0.5, 9], [2.5, 0, 0.55, 12]]);
  const laugh = t > 2.5; const lb = laugh ? Math.abs(Math.sin((t - 2.5) * 11)) * 0.07 : 0;
  const H = t < 0.7 ? hands('rest', 'rest', 0) : t < 1.95 ? hands('rest', 'face', seg(t, 0.72, 0.85)) : laugh ? hands('face', 'belly', seg(t, 2.5, 2.65)) : hands('face', 'rest', seg(t, 1.9, 2.1));
  return {...BASE, ...H, x: 760 + 110 * back.x + tremble, y: 1380 + back.y, sq: 1 + back.stretch * 2 + land + antic - lb, crouch: cower * 0.55 + Math.max(0, -land * 2) + Math.max(0, -antic * 3), lean: peekL,
    headY: cower * 14, expr: t < 0.62 ? 'happy' : t < 1.9 ? 'surprised' : laugh ? 'laughing' : 'curious', blinks: [2.25]};
};
// split, top half (2D): same choreography as the 3D side
const JAR2 = {x: 470, y: 822, w: 165, h: 410};
const rigSplit2D = (T: number, S: TL['sections'], B: TL['beats']): Rig => {
  const t = T - S.split, jars = B.jars - S.split, th = B.this - S.split;
  const peekX = sk(t, [[0, JAR2.x - 20], [0.2, JAR2.x - 170, 0.5, 11], [0.7, JAR2.x - 20, 0.7, 22], [1.0, JAR2.x - 175, 0.45, 11]]);
  const out = hop(t, 1.35, 1.85, 80), land = imp(t, 1.85, -0.18, 0.3, 17), antic = -0.12 * Math.exp(-((t - 1.28) ** 2) / 0.002);
  const x = t < 1.35 ? peekX : lerp(JAR2.x - 175, JAR2.x - 210, out.x);
  const tap = jars - 0.18;
  const reach = ek(t, 0, [[tap - 0.25, tap, 1], [tap + 0.15, tap + 0.45, 0.3]]);
  const hR: [number, number] = t > th - 0.25 ? [lerp(60, 150, seg(t, th - 0.25, th)), lerp(40, 60, seg(t, th - 0.25, th))] : [lerp(14, 120, reach), lerp(108, -10, reach) + imp(t, tap, 10, 0.3, 30) + imp(t, tap + 0.14, 8, 0.3, 30)];
  return {...BASE, hR, hL: [-14, 108], x, y: 840 + out.y, s: 0.62, sq: 1 + out.stretch * 2.5 + land + antic, crouch: t < 1.35 ? 0.25 : Math.max(0, -land * 3),
    lean: t < 1.35 ? sk(t, [[0, 0], [0.2, -40, 0.5, 9], [0.7, 10, 0.6, 20], [1.0, -44, 0.45, 9], [1.35, 0, 0.6, 12]]) : 0,
    expr: t > 0.7 && t < 1.0 ? 'surprised' : t > th ? 'proud' : t < 1.35 ? 'curious' : 'happy', prop: t > th - 0.25 ? 'ruler' : null, propK: clamp01(springT(t - th + 0.2, 0.5, 12)), blinks: [0.5, 1.9, 3.9]};
};
// emotion tests: continuous body, one approved face per beat
const EMO_FACE: Record<string, Expr> = {happy: 'happy', curious: 'curious', surprised: 'surprised', uhoh: 'surprised', laughing: 'laughing', thinking: 'thinking', proud: 'proud', delighted: 'laughing'};
const EMO_LABEL: Record<string, [string, string]> = {
  happy: ['Happy', "canon resting face + blink (toko/master)"], curious: ['Curious', "approved rig expression 'Curious'"], surprised: ['Surprised', "approved rig expression 'Surprised'"],
  uhoh: ['Uh-oh (a bit scared)', "approved 'Surprised' face; the body does the fear"], laughing: ['Laughing', "approved rig expression 'Laughing'"],
  thinking: ['Thinking', "approved 'Thinking' (puzzled smile)"], proud: ['Proud', "approved 'Proud' (big grin)"], delighted: ['Delighted', "approved 'Laughing' face; the jump does the joy"]};
const rigEmo = (T: number, S: TL['sections'], tl: TL): Rig => {
  const t = T - S.emo, i = Math.max(0, Math.min(tl.emo.length - 1, Math.floor(t / tl.emo_beat))), u = t - i * tl.emo_beat, name = tl.emo[i];
  const prev = i > 0 ? EMO_FACE[tl.emo[i - 1]] : 'happy';
  const r: Rig = {...BASE, x: 540, y: 1330, s: 1.12, expr: prev, expr2: EMO_FACE[name], ek: clamp01(u / 0.12), blinks: [S.emo + i * tl.emo_beat + 0.85 - S.emo - i * tl.emo_beat + u - u]};
  r.blinks = [0.85 + i * tl.emo_beat]; const tb = (x: HK, y: HK, k: number) => Object.assign(r, hands(x, y, k));
  const settle = (k: number) => clamp01(springT(u, 0.5, k));
  if (name === 'happy') { const h = hop(u % 0.7, 0.05, 0.45, 40); r.y += h.y; r.sq = 1 + h.stretch * 2 + imp(u % 0.7, 0.45, -0.12, 0.3, 18); tb('rest', 'wave', settle(12)); r.hR[0] += Math.sin(u * 13) * 24; }
  if (name === 'curious') { r.lean = -55 * settle(8); r.crouch = 0.2 * settle(8); tb('rest', 'brow', settle(10)); r.x = 540 + 30 * settle(6); }
  if (name === 'surprised') { const b = hop(u, 0.12, 0.42, 90); r.x = 540 + 70 * b.x; r.y += b.y; r.sq = 1 + b.stretch * 2.5 + imp(u, 0.42, -0.2, 0.3, 17) - 0.15 * Math.exp(-((u - 0.08) ** 2) / 0.002); tb('rest', 'out', settle(18)); }
  if (name === 'uhoh') { const c = settle(9); r.x = 610 - 40 * c; r.crouch = 0.5 * c; r.headY = 16 * c; tb('out', 'face', c); r.x += Math.sin(u * 38) * 2.5 * c; r.lean = 12 * c; }
  if (name === 'laughing') { r.sq = 1 - Math.abs(Math.sin(u * 10)) * 0.08; r.lean = Math.sin(u * 5) * 12; r.y -= Math.abs(Math.sin(u * 10)) * 14; tb('rest', 'belly', settle(12)); }
  if (name === 'thinking') { tb('belly', 'chin', settle(9)); r.lean = 16 * settle(6) + Math.sin(u * 3) * 4; r.crouch = Math.max(0, Math.sin(u * 8)) * 0.03; }
  if (name === 'proud') { tb('chin', 'hips', settle(10)); r.sq = 1 + 0.07 * settle(7); r.y -= 12 * settle(7); }
  if (name === 'delighted') { const j = hop(u, 0.18, 0.7, 210); r.y += j.y; r.sq = 1 + j.stretch * 2.4 + imp(u, 0.7, -0.22, 0.3, 16) - 0.16 * Math.exp(-((u - 0.12) ** 2) / 0.002); tb('hips', 'up', settle(14)); r.crouch = Math.max(0, -imp(u, 0.7, -0.22, 0.3, 16) * 2.5); }
  return r;
};
const rigEnd = (T: number, S: TL['sections']): Rig => {
  const t = T - S.end; const H = hands('rest', 'wave', clamp01(springT(t - 0.3, 0.5, 12))); H.hR[0] += Math.sin(t * 13) * 24 * seg(t, 0.3, 0.5);
  const j = hop(t, 0.0, 0.45, 120);
  return {...BASE, ...H, x: 489, y: 1330 + j.y, s: 0.95, sq: 1 + j.stretch * 2 + imp(t, 0.45, -0.2, 0.3, 17), expr: 'happy', blinks: [1.4]};
};
// ---------- kid layer with follow-through + motion blur only while moving ----------
const KidLayer: React.FC<{rigAt: (T: number) => Rig; T0?: number}> = ({rigAt}) => {
  const T = useCurrentFrame() / 60; const R = rigAt(T), L = rigAt(T - 0.055);
  const hist = [0.035, 0.07, 0.105, 0.14, 0.175].map((d) => { const h = rigAt(T - d); return {x: h.x, y: h.y}; });
  return <AbsoluteFill><Kid2 R={R} lagR={L} hist={hist} t={T} /></AbsoluteFill>;
};
const Kid: React.FC<{rigAt: (T: number) => Rig; T: number}> = ({rigAt, T}) => {
  const a = rigAt(T), b = rigAt(T - 1 / 60); const v = Math.hypot(a.x - b.x, a.y - b.y) + Math.abs(a.lean - b.lean) * a.s;
  return v > 9 ? <CameraMotionBlur shutterAngle={170} samples={6}><KidLayer rigAt={rigAt} /></CameraMotionBlur> : <KidLayer rigAt={rigAt} />;
};
// ---------- scene bits ----------
export const Cover: React.FC<{src: string; x?: number; y?: number; z?: number; dim?: number; blur?: number}> = ({src, x = 0, y = 0, z = 1, dim = 0, blur = 0}) => (
  <AbsoluteFill style={{overflow: 'hidden'}}>
    <Img src={staticFile(src)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${x}px, ${y}px) scale(${z})`, filter: `brightness(${1 - dim}) blur(${blur}px)`}} />
  </AbsoluteFill>
);
export const Paper: React.FC = () => (<AbsoluteFill style={{background: P.papyrus}}><Img src={staticFile('paper.png')} style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.5, width: '100%', height: '100%'}} /></AbsoluteFill>);
const Chip: React.FC<{text: string; sub?: string; top?: number}> = ({text, sub, top = SAFE.top}) => (
  <div style={{position: 'absolute', left: SAFE.left + 8, top, padding: '12px 22px', background: P.ink, color: P.cream, borderRadius: 18, fontFamily: BODY, fontWeight: 700, fontSize: 30, maxWidth: 1080 - SAFE.left - SAFE.right - 16}}>
    {text}{sub && <div style={{fontSize: 22, opacity: 0.8, fontWeight: 400}}>{sub}</div>}
  </div>
);
export const Caption: React.FC<{tl: TL; T: number; y?: number}> = ({tl, T, y = 1230}) => {
  const w = tl.words.filter((x) => T >= x.s - 0.05 && T < x.e + 0.25).slice(-2); if (!w.length) return null;
  return <div style={{position: 'absolute', left: SAFE.left, right: SAFE.right, top: y, textAlign: 'center', fontFamily: DISPLAY, fontSize: 92, color: '#fff', WebkitTextStroke: `10px ${P.ink}`, paintOrder: 'stroke fill'}}>
    {w.map((x, i) => <span key={i} style={{background: x.hl ? P.gold : 'transparent', color: x.hl ? P.ink : '#fff', borderRadius: 18, padding: '0 14px', margin: '0 6px'}}>{x.w}</span>)}</div>;
};
/** torn-paper wipe: the next scene is revealed through a jagged edge sweeping left to right (motivated by the channel's paper look) */
const tornClip = (p: number) => { const pts: string[] = []; const X = -120 + p * 1320; for (let i = 0; i <= 24; i++) { const yy = (i / 24) * 1920; pts.push(`${(X + Math.sin(i * 2.7) * 28 + ((i * 37) % 23)).toFixed(0)}px ${yy.toFixed(0)}px`); } return `polygon(0px 0px, ${pts.join(', ')}, 0px 1920px)`; };
export const Wipe: React.FC<{T: number; at: number; children: React.ReactNode}> = ({T, at, children}) => {
  const p = inOutCubic(seg(T, at - 0.2, at + 0.25)); if (p <= 0) return null;
  return <AbsoluteFill style={{clipPath: p >= 1 ? undefined : tornClip(p)}}>{children}</AbsoluteFill>;
};
// ---------- sections ----------
const Arrive: React.FC<{T: number; S: TL['sections']}> = ({T, S}) => {
  const t = T - S.arrive; const open = sk(t, [[0, 0], [0.35, 1, 0.5, 10], [1.45, 0, 0.7, 12]]);
  const w = Math.max(0, open) * 300;
  const N = 16, jag = (i: number, k: number) => Math.sin(i * 2.3 + k) * 14 + ((i * 29 + k * 7) % 11) - 5;
  const left = Array.from({length: N + 1}, (_, i) => `${540 - (w / 2) * Math.sin((i / N) * Math.PI) + jag(i, 1) * open},${600 + i * 50}`).join(' ');
  const right = Array.from({length: N + 1}, (_, i) => `${540 + (w / 2) * Math.sin((i / N) * Math.PI) + jag(i, 4) * open},${600 + i * 50}`).reverse().join(' ');
  return (
    <AbsoluteFill>
      <Paper />
      {open > 0.01 && <svg width="1080" height="1920" style={{position: 'absolute'}}><polygon points={`${left} ${right}`} fill={P.night} stroke={P.ink} strokeWidth="6" />
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={540 + Math.sin(i * 2.1 + t * 3) * w * 0.3} cy={700 + i * 120} r="5" fill={P.gold} opacity={open} />)}</svg>}
      {t < 0.95 ? <AbsoluteFill style={{clipPath: `polygon(${(left + ' ' + right).split(' ').map((q) => q.replace(',', 'px ') + 'px').join(', ')})`}}><Kid rigAt={(x) => rigArrive(x, S)} T={T} /></AbsoluteFill> : <Kid rigAt={(x) => rigArrive(x, S)} T={T} />}
      <Chip text="Kid Toko · animation test reel" sub="A: 2D cut-out rig v2 · arrives on the time-jump" />
    </AbsoluteFill>
  );
};
export const JarImg: React.FC<{x: number; y: number; w: number; h: number; rot?: number}> = ({x, y, w, h, rot = 0}) => (
  <Img src={staticFile('reel/jar.png')} style={{position: 'absolute', left: x - w / 2, top: y - h, width: w, height: h, transformOrigin: '50% 96%', transform: `rotate(${rot}deg)`}} />
);
const Peek: React.FC<{T: number; S: TL['sections']}> = ({T, S}) => (
  <AbsoluteFill>
    <Cover src="art/547713.jpg" z={1.15} x={-40} dim={0.08} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 1340, height: 580, background: 'linear-gradient(#00000000, #2b1a10aa)'}} />
    <Kid rigAt={(x) => rigPeek(x, S)} T={T} />
    <JarImg {...JAR} />
    <Chip text="Peeks" sub="from the frame edge, then from behind the jar: lean, duck, second peek" />
  </AbsoluteFill>
);
export const DayBadge: React.FC<{T: number; tl: TL}> = ({T, tl}) => {
  const c0 = tl.voice['0'], fa = tl.beats.forty; const x = Math.min(1, Math.max(0, (T - c0 - 0.4) / (fa + 0.3 - c0 - 0.4)));
  const day = Math.max(1, Math.round(40 * (x >= 1 ? 1 : 1 - 2 ** (-10 * x)))); const pulse = 1 + imp(T, fa + 0.3, 0.12, 0.3, 14);
  return <div style={{position: 'absolute', left: SAFE.left + 12, top: SAFE.top + 130, padding: '18px 34px', borderRadius: 26, background: P.papyrus, border: `6px solid ${P.ink}`, boxShadow: `0 12px 0 ${P.ink}`, fontFamily: DISPLAY, color: P.ink, fontSize: 92, transform: `scale(${pulse})`, transformOrigin: 'left center'}}>
    <span style={{fontSize: 46, display: 'block', marginBottom: -10, color: P.terracotta}}>DAY</span>{day}</div>;
};
const Counter: React.FC<{T: number; tl: TL}> = ({T, tl}) => (
  <AbsoluteFill>
    <AbsoluteFill><Video src={staticFile('media/pyramid_establishing.mp4')} muted style={{width: 1080, height: 1920, objectFit: 'cover'}} /></AbsoluteFill>
    <DayBadge T={T} tl={tl} />
    <Kid rigAt={(x) => rigCounter(x, tl.sections, tl.beats)} T={T} />
    <Caption tl={tl} T={T} y={1010} />
    <Chip text="Reacts to the Day counter" sub="watches it climb, jumps on 'forty'" />
  </AbsoluteFill>
);
const Glyph: React.FC<{T: number; tl: TL}> = ({T, tl}) => {
  const a = tl.beats.afterlife; const k = clamp01(springT(T - a, 0.6, 10)); const glow = 0.5 + 0.5 * Math.sin((T - a) * 6);
  return (
    <AbsoluteFill>
      <Cover src="art/547713.jpg" z={1.6} x={160} y={200} />
      {T > a - 0.05 && <svg width="1080" height="1920" style={{position: 'absolute'}}>
        <circle cx={GLYPH.x} cy={GLYPH.y} r={GLYPH.r * (1.6 - 0.6 * k)} fill={P.gold} opacity={0.18 * k} />
        <circle cx={GLYPH.x} cy={GLYPH.y} r={GLYPH.r} fill="none" stroke={P.gold} strokeWidth={10} strokeDasharray={2 * Math.PI * GLYPH.r} strokeDashoffset={2 * Math.PI * GLYPH.r * (1 - k)} strokeLinecap="round" opacity={0.85 + 0.15 * glow} />
      </svg>}
      <Kid rigAt={(x) => rigGlyph(x, tl.sections, tl.beats)} T={T} />
      <Caption tl={tl} T={T} y={1385} />
      <Chip text="Points, and the painting answers" sub="thinks on 'Why?', walks over, points on 'afterlife'" />
    </AbsoluteFill>
  );
};
const Brush: React.FC<{T: number; S: TL['sections']}> = ({T, S}) => {
  const t = T - S.brush; const strokes = [0.6, 1.2, 1.8]; const done = strokes.filter((s) => t > s + 0.2).length; const pile = 1 - (done / 3) * 0.92 - (done ? 0 : 0);
  const pileH = 150 * Math.max(0.05, pile - Math.max(0, (t - 0.8)) * 0); const reveal = clamp01((t - 2.45) / 0.3);
  const parts: React.ReactNode[] = [];
  for (const s of strokes) for (let i = 0; i < 16; i++) { const u = t - s - 0.12 - i * 0.008; if (u < 0 || u > 0.9) continue; const vx = 520 + ((i * 53) % 260), vy = -420 - ((i * 31) % 260);
    parts.push(<circle key={s + '-' + i} cx={BLOCK.x - 60 + vx * u} cy={BLOCK.y - 40 + vy * u + 1400 * u * u} r={5 + (i % 4)} fill="#d9b26a" opacity={1 - u} />); }
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: `linear-gradient(${P.sand}, #c9a46a)`}} />
      <svg width="1080" height="1920" style={{position: 'absolute'}}>
        <rect x={BLOCK.x - BLOCK.w / 2} y={BLOCK.y} width={BLOCK.w} height={BLOCK.h} rx="10" fill="#cdb07c" stroke={P.ink} strokeWidth="6" />
        <rect x={BLOCK.x - BLOCK.w / 2} y={BLOCK.y + BLOCK.h} width={BLOCK.w} height="20" fill="#000" opacity="0.15" />
        {/* carved ankh */}
        <g transform={`translate(${BLOCK.x} ${BLOCK.y + 125})`} stroke={reveal > 0 ? P.gold : '#8c6b3c'} strokeWidth="16" fill="none" strokeLinecap="round">
          <ellipse cx="0" cy="-50" rx="30" ry="38" /><line x1="0" y1="-12" x2="0" y2="100" /><line x1="-55" y1="0" x2="55" y2="0" />
        </g>
        {reveal > 0 && <circle cx={BLOCK.x} cy={BLOCK.y + 110} r={60 + 140 * reveal} fill={P.gold} opacity={0.35 * (1 - reveal)} />}
        <path d={`M${BLOCK.x - 200} ${BLOCK.y + BLOCK.h} Q${BLOCK.x - 40} ${BLOCK.y + BLOCK.h - pileH * 2.0} ${BLOCK.x + 200} ${BLOCK.y + BLOCK.h} Z`} fill="#d9b26a" />
        {parts}
        <rect x="0" y="1360" width="1080" height="560" fill="#b48c55" />
      </svg>
      <Kid rigAt={(x) => rigBrush(x, S)} T={T} />
      <Chip text="Brushes the sand away" sub="three strokes, the carving appears" />
    </AbsoluteFill>
  );
};
const Mummy: React.FC<{T: number; S: TL['sections']}> = ({T, S}) => {
  const t = T - S.mummy; const up = sk(t, [[0, 900], [0.05, 0, 0.42, 11]]);
  return (
    <AbsoluteFill>
      <Cover src="art/544547.jpg" z={1.3} dim={0.45} blur={4} />
      <Img src={staticFile('layers/coffin_cut.png')} style={{position: 'absolute', left: 60, top: 520 + up, width: 520, transform: `rotate(${imp(t, 0.55, 1.2, 0.3, 20)}deg)`, transformOrigin: '50% 100%'}} />
      <Kid rigAt={(x) => rigMummy(x, S)} T={T} />
      <Chip text="Startled by the mummy reveal" sub="recoil, cower, peek back, laugh it off" />
    </AbsoluteFill>
  );
};
const Split: React.FC<{T: number; tl: TL}> = ({T, tl}) => {
  const S = tl.sections, t = T - S.split; const jars = tl.beats.jars;
  const wob = imp(T, jars - 0.18, 7, 0.22, 14) + imp(T, jars - 0.04, 4, 0.22, 14);
  return (
    <AbsoluteFill style={{background: P.ink}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 958, overflow: 'hidden'}}>
        <Cover src="art/547713.jpg" z={1.3} y={-200} dim={0.15} blur={2} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 820, height: 140, background: '#7a5a3a'}} />
        <Kid rigAt={(x) => rigSplit2D(x, S, tl.beats)} T={T} />
        <JarImg x={JAR2.x} y={JAR2.y} w={JAR2.w} h={JAR2.h} rot={wob} />
        <Chip text="A · 2D cut-out rig v2" top={SAFE.top - 120} />
      </div>
      <div style={{position: 'absolute', left: 0, top: 962, width: 1080, height: 958, overflow: 'hidden'}}>
        <TempleKid t={t} w={1080} h={958} jars={jars - S.split} thisT={tl.beats.this - S.split} />
        <Chip text="B · 3D toon body + flat face billboard" top={40} />
      </div>
      <Caption tl={tl} T={T} y={850} />
    </AbsoluteFill>
  );
};
const Emo: React.FC<{T: number; tl: TL}> = ({T, tl}) => {
  const S = tl.sections, t = T - S.emo, i = Math.max(0, Math.min(tl.emo.length - 1, Math.floor(t / tl.emo_beat))); const [name, src] = EMO_LABEL[tl.emo[i]];
  return (
    <AbsoluteFill>
      <Paper />
      <Kid rigAt={(x) => rigEmo(x, S, tl)} T={T} />
      <Chip text={`Emotion test ${i + 1}/${tl.emo.length} · ${name}`} sub={`face: ${src}`} />
      <div style={{position: 'absolute', left: SAFE.left, right: SAFE.right, top: 1400, display: 'flex', justifyContent: 'center', gap: 14}}>
        {tl.emo.map((e, k) => <div key={k} style={{width: 22, height: 22, borderRadius: 11, background: k === i ? P.terracotta : '#0002'}} />)}
      </div>
    </AbsoluteFill>
  );
};
const End: React.FC<{T: number; S: TL['sections']}> = ({T, S}) => (
  <AbsoluteFill>
    <Paper />
    <div style={{position: 'absolute', top: 470, left: SAFE.left, right: SAFE.right, textAlign: 'center', fontFamily: DISPLAY, fontSize: 104, color: P.terracotta, WebkitTextStroke: `8px ${P.ink}`, paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>Time Machine Club</div>
    <div style={{position: 'absolute', top: 610, left: SAFE.left, right: SAFE.right, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 40, color: P.ink}}>kid Toko animation test · internal</div>
    <Kid rigAt={(x) => rigEnd(x, S)} T={T} />
  </AbsoluteFill>
);
export const KidReel: React.FC<{tl: TL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sections;
  const order: [number, React.ReactNode][] = [
    [S.arrive, <Arrive T={T} S={S} />], [S.peek, <Peek T={T} S={S} />], [S.counter, <Counter T={T} tl={tl} />], [S.glyph, <Glyph T={T} tl={tl} />],
    [S.brush, <Brush T={T} S={S} />], [S.mummy, <Mummy T={T} S={S} />], [S.split, <Split T={T} tl={tl} />], [S.emo, <Emo T={T} tl={tl} />], [S.end, <End T={T} S={S} />]];
  let cur = 0; order.forEach(([s], i) => { if (T >= s - 0.2) cur = i; });
  const prev = cur > 0 ? order[cur - 1][1] : null; const inWipe = T < order[cur][0] + 0.25 && cur > 0;
  return (
    <AbsoluteFill style={{background: P.ink}}>
      {inWipe && prev}
      {cur > 0 ? <Wipe T={T} at={order[cur][0]}>{order[cur][1]}</Wipe> : order[0][1]}
      <Audio src={staticFile('reel/mix.wav')} />
    </AbsoluteFill>
  );
};
