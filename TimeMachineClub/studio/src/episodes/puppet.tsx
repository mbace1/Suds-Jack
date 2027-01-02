// The puppet films (from episode 12 on): shots photographed 24 pictures a second in workshop/, shown here with a slow push. Our own 3D.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {P, SAFE} from '../lib';
import {clamp01, inOutSine, lerp, springT} from '../reel/anim';
import {bodyFont, dispFont, ETL} from './Episodes';
import N from './puppetN.json';
export const FPS = 24;
/** how many pictures a shot has: written by workshop/toedit.sh */
export const count = (dir: string) => (N as Record<string, number>)[dir] ?? 1;
/** a: [x, y, zoom] at the start, b: at the end; x and y are the point the push goes towards, 0..1 */
export const Shot: React.FC<{dir: string; n?: number; T: number; t0: number; t1: number; a?: number; b?: number; at?: [number, number]; from?: number; children?: React.ReactNode}> = ({dir, n = count(dir), T, t0, t1, a = 1, b = 1.06, at = [0.5, 0.5], from = 0, children}) => {
  const i = Math.min(n - 1, Math.max(0, from + Math.floor((T - t0) * FPS + 1e-4))), z = lerp(a, b, inOutSine(clamp01((T - t0) / (t1 - t0))));
  return <AbsoluteFill style={{background: P.ink, overflow: 'hidden'}}><Img src={staticFile(`${dir}/${String(i).padStart(3, '0')}.jpg`)} style={{position: 'absolute', width: 1080, height: 1920, transformOrigin: `${at[0] * 100}% ${at[1] * 100}%`, transform: `scale(${z})`}} />{children}</AbsoluteFill>; };
export const Word: React.FC<{k: number; text: string; y?: number; size?: number; color?: string}> = ({k, text, y = 270, size = 150, color = P.gold}) => k < 0.02 ? null : <div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', transform: `scale(${k})`, fontFamily: dispFont('fi'), fontSize: size, lineHeight: 1, color, WebkitTextStroke: `14px ${P.ink}`, paintOrder: 'stroke fill'}}>{text}</div>;
/** the last picture: Toko waves, the club's name, the sources */
export const Bye: React.FC<{tl: ETL; T: number; dir: string; n?: number; src: string; top?: number; card?: boolean}> = ({tl, T, dir, n, src, top = 300, card = false}) => <Shot dir={dir} n={n} T={T} t0={tl.end} t1={tl.total} a={1} b={1.04}>{card && <div style={{position: 'absolute', left: 70, right: 70, top: top - 60, height: 400, borderRadius: 40, background: '#0c1a33ee', boxShadow: '0 18px 50px rgba(0,0,0,.45)', opacity: clamp01((T - tl.end - 0.05) / 0.2)}} />}<Word k={springT(T - tl.end - 0.1, 0.5, 12)} text="Aikakoneklubi" y={top} size={132} />
  <div style={{position: 'absolute', top: top + 160, left: SAFE.left, right: SAFE.right, textAlign: 'center'}}><span style={{fontFamily: bodyFont('fi'), fontWeight: 700, fontSize: 34, lineHeight: 1.6, color: P.ink, background: '#fffaf0e6', borderRadius: 14, padding: '8px 18px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{src}</span></div>
  <div style={{position: 'absolute', top: 1560, left: SAFE.left, right: SAFE.right, textAlign: 'center'}}><span style={{fontFamily: bodyFont('fi'), fontSize: 28, color: P.ink, background: '#fffaf0b0', borderRadius: 12, padding: '6px 16px'}}>tarkistusversio · väliaikainen ääni</span></div></Shot>;
/** the club's name and the sources over a shot that goes on */
export const Goodbye: React.FC<{tl: ETL; T: number; src: string; top?: number}> = ({tl, T, src, top = 230}) => <><Word k={springT(T - tl.end - 0.1, 0.5, 12)} text="Aikakoneklubi" y={top} size={132} />
  <div style={{position: 'absolute', top: top + 160, left: SAFE.left, right: SAFE.right, textAlign: 'center'}}><span style={{fontFamily: bodyFont('fi'), fontWeight: 700, fontSize: 34, lineHeight: 1.6, color: P.ink, background: '#fffaf0e6', borderRadius: 14, padding: '8px 18px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{src}</span></div>
  <div style={{position: 'absolute', top: 1620, left: SAFE.left, right: SAFE.right, textAlign: 'center'}}><span style={{fontFamily: bodyFont('fi'), fontSize: 28, color: P.ink, background: '#fffaf0b0', borderRadius: 12, padding: '6px 16px'}}>tarkistusversio · väliaikainen ääni</span></div></>;
