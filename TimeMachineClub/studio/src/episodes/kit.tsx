// Shared pieces of the narrated episodes from number 3 on: real pictures full screen, small labels, plates on the mat, the round letters.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {P, SAFE} from '../lib';
import {lerp, seg, springT, clamp01, inOutSine} from '../reel/anim';
import {bodyFont} from './Episodes';
import G from './glyphs.json';
import N from './puppetN.json';
export const GREEN = '#12783a', RED = '#ff4b3a';
/** a real picture, full screen. (cx, cy) is the point of the picture that sits in the middle of the frame, 0..1; z = 1 fills the height */
/** Toko in the picture: a see-through film from workshop/cameo.py. (u, v) is the point of the painting where his feet (or the edge he sits on, a little higher) are, s his size */
export type InPic = {dir: string; T: number; t0: number; u: number; v: number; s: number; tone?: string; fade?: number; soft?: boolean};
const Inside: React.FC<{q: InPic; x: number; y: number; W: number; H: number}> = ({q, x, y, W, H}) => { const n = (N as Record<string, number>)[q.dir] ?? 0, i = Math.floor((q.T - q.t0) * 24 + 1e-4); if (i < 0 || !n) return null; const k = (q.s * H) / 1920;
  return <Img src={staticFile(`${q.dir}/${String(Math.min(n - 1, i)).padStart(3, '0')}.webp`)} style={{position: 'absolute', left: x + q.u * W - 540 * k, top: y + q.v * H - 1440 * k, width: 1080 * k, height: 1920 * k, filter: q.tone, maskImage: q.soft ? 'linear-gradient(90deg, #000 70%, transparent 97%)' : undefined}} />; };
/** the same Toko on the screen itself: (x, y) is where his feet are (or, when he sits, a point .36 of him under the seat), s his size */
export const Stand: React.FC<{dir: string; T: number; t0: number; x: number; y: number; s: number; tone?: string}> = ({x, y, s, ...q}) => <Inside q={{...q, u: 0, v: 0, s}} x={x} y={y} W={1080} H={1920} />;
export const Pic: React.FC<{src: string; w: number; h: number; a: [number, number, number]; b: [number, number, number]; k: number; dim?: number; toko?: InPic; under?: React.ReactNode; children?: React.ReactNode}> = ({src, w, h, a, b, k, dim = 0, toko, under, children}) => {
  const e = inOutSine(clamp01(k)), cx = lerp(a[0], b[0], e), cy = lerp(a[1], b[1], e), z = lerp(a[2], b[2], e), H = 1920 * z, W = (H * w) / h;
  const x = Math.min(0, Math.max(1080 - W, 540 - cx * W)), y = Math.min(0, Math.max(1920 - H, 960 - cy * H));
  return <AbsoluteFill style={{overflow: 'hidden', background: P.ink}}><Img src={staticFile(src)} style={{position: 'absolute', left: x, top: y, width: W, height: H, filter: `brightness(${1 - dim})`}} />{under}{toko && <Inside q={toko} x={x} y={y} W={W} H={H} />}{children}</AbsoluteFill>;
};
/** who painted it, and when: small, at the top, and gone again */
export const Label: React.FC<{T: number; t0: number; text: string; dur?: number}> = ({T, t0, text, dur = 2.6}) => { const k = clamp01(seg(T, t0 + 0.35, t0 + 0.6)) * (1 - seg(T, t0 + dur, t0 + dur + 0.25));
  return <div style={{position: 'absolute', left: SAFE.left, top: SAFE.top + 20, opacity: k}}><span style={{fontFamily: bodyFont('fi'), fontWeight: 700, fontSize: 34, color: P.ink, background: '#fffaf0e6', borderRadius: 14, padding: '8px 18px'}}>{text}</span></div>; };
export type Gl = {w: number; s: [number, number][][]; d: [number, number][]}; export const GL = G as unknown as Record<string, Gl> & {weight: number}, GAP = 0.085;
export const Letter: React.FC<{ch: string; x: number; y: number; z: number; col: string; fill?: number; sx?: number; sy?: number}> = ({ch, x, y, z, col, fill = 0, sx = 1, sy = 1}) => { const g = GL[ch], id = `f${ch}${Math.round(x)}`; if (sx < 0.02 || sy < 0.02) return null;
  const paths = (c: string) => g.s.map((p, i) => <polyline key={i} points={p.map((q) => q.join(',')).join(' ')} fill="none" stroke={c} strokeWidth={(G as any).weight} strokeLinecap="round" strokeLinejoin="round" />);
  return <g transform={`translate(${x + (g.w * z) / 2} ${y + z}) scale(${sx} ${sy}) translate(${(-g.w * z) / 2} ${-z}) scale(${z})`}>{paths(col)}{fill > 0 && <><defs><clipPath id={id}><rect x={-0.1} y={1 - fill} width={g.w + 0.2} height={fill + 0.1} /></clipPath></defs><g clipPath={`url(#${id})`}>{paths(RED)}</g></>}</g>; };
/** a plate from an old book on the mat */
export const Plate: React.FC<{T: number; t0: number; src: string; label: string; side: 1 | -1}> = ({T, t0, src, label, side}) => { const k = clamp01(springT(T - t0, 0.6, 11)); return <div style={{position: 'absolute', top: 330, left: side < 0 ? 70 : 560, width: 430, opacity: k, transform: `translateY(${(1 - k) * 80}px) rotate(${side * 1.4}deg)`}}>
  <div style={{background: '#fffaf0', borderRadius: 20, padding: 18, boxShadow: '0 20px 50px rgba(40,25,10,.32)'}}><Img src={staticFile(src)} style={{width: '100%', height: 760, objectFit: 'cover', objectPosition: '50% 30%', mixBlendMode: 'multiply'}} /></div>
  <div style={{textAlign: 'center', marginTop: 16}}><span style={{fontFamily: bodyFont('fi'), fontWeight: 700, fontSize: 40, color: P.ink}}>{label}</span></div></div>; };
/** a phone, drawn: the children are drawn on its screen, (0, 0) in the middle, the screen is 472 x 932 */
export const PhoneShell: React.FC<{x: number; y: number; s: number; children?: React.ReactNode}> = ({x, y, s, children}) => { const W = 520, H = 980; return <g transform={`translate(${x} ${y}) scale(${s})`}><defs><linearGradient id="body" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#59617a" /><stop offset=".3" stopColor="#151a26" /><stop offset=".75" stopColor="#0c0f17" /><stop offset="1" stopColor="#434a5e" /></linearGradient><radialGradient id="scr" cx=".5" cy=".3" r=".9"><stop offset="0" stopColor="#15566a" /><stop offset="1" stopColor="#071922" /></radialGradient></defs>
  <rect x={-W / 2} y={-H / 2} width={W} height={H} rx="70" fill="url(#body)" stroke={P.ink} strokeWidth="12" /><rect x={-W / 2 + 12} y={-H / 2 + 12} width={W - 24} height={H - 24} rx="60" fill="none" stroke="#ffffff55" strokeWidth="3" /><rect x={-W / 2 + 24} y={-H / 2 + 24} width={W - 48} height={H - 48} rx="50" fill="url(#scr)" /><rect x="-70" y={-H / 2 + 44} width="140" height="26" rx="13" fill="#11151f" />{children}</g>; };
