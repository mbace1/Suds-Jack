// Episode 11, Ötzin reppu: what the man in the ice carried, about 3300 BC. All his things lie on one hide, our own 3D (scene.py otzi), and the camera goes from one to the next.
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {P} from '../lib';
import {FACE} from '../tokoFace';
import {seg, springT, clamp01, inOutCubic, inOutSine} from '../reel/anim';
import {Cap, EndCard, ETL, GizaSlit, Kid, Seq, dispFont, hold, rigReact, wordT} from './Episodes';
import {Label, Pic} from './kit';
import AT from './otzi.json';
const A = 'ep11assets/', at = AT as unknown as Record<string, [number, number]>;
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const Snow: React.FC<{T: number; n?: number; o?: number}> = ({T, n = 60, o = 1}) => <svg width="1080" height="1920" style={{position: 'absolute'}} opacity={o}>{Array.from({length: n}, (_, i) => { const v = (T * (0.10 + 0.12 * rnd(i)) + rnd(i + 7)) % 1; return <circle key={i} cx={((rnd(i + 20) * 1300 + 260 * v + 50 * Math.sin(T * 1.3 + i)) % 1180) - 50} cy={v * 2000 - 40} r={3 + 9 * rnd(i + 2) ** 2} fill="#fff" opacity=".85" />; })}</svg>;
const Word: React.FC<{k: number; text: string; y?: number; size?: number; color?: string}> = ({k, text, y = 300, size = 190, color = P.gold}) => k < 0.02 ? null : <div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', transform: `scale(${k})`, fontFamily: dispFont('fi'), fontSize: size, lineHeight: 1, color, WebkitTextStroke: `15px ${P.ink}`, paintOrder: 'stroke fill'}}>{text}</div>;
/** the hide: from one thing to another */
const Hide: React.FC<{a: [string, number]; b: [string, number]; k: number; children?: React.ReactNode}> = ({a, b, k, children}) => <Pic src={A + 'otzi.jpg'} w={1080} h={1920} a={[...at[a[0]], a[1]]} b={[...at[b[0]], b[1]]} k={k}>{children}</Pic>;
/** the embers breathe, and a few sparks go up. they sit in the middle of the frame when the camera is on them */
const Embers: React.FC<{T: number; o: number}> = ({T, o}) => <svg width="1080" height="1920" style={{position: 'absolute', mixBlendMode: 'screen'}} opacity={o}><defs><radialGradient id="em"><stop offset="0" stopColor="#ff8a2a" stopOpacity=".62" /><stop offset="1" stopColor="#ff4a0a" stopOpacity="0" /></radialGradient></defs><circle cx="540" cy="940" r={430 + 30 * Math.sin(T * 5) + 20 * Math.sin(T * 8.3)} fill="url(#em)" opacity={0.7 + 0.3 * Math.sin(T * 6.1)} />{Array.from({length: 18}, (_, i) => { const v = (T * (0.4 + 0.3 * rnd(i)) + rnd(i + 5)) % 1; return <circle key={i} cx={540 + (rnd(i + 9) - 0.5) * 360 + 70 * Math.sin(T * 2 + i) * v} cy={940 - 900 * v} r={3 + 5 * rnd(i + 3)} fill="#ffc04a" opacity={1 - v} />; })}</svg>;
/** a backpack of today, open */
const Pack: React.FC<{T: number; t0: number; ask: number}> = ({T, t0, ask}) => { const k = springT(T - t0, 0.55, 10), q = springT(T - ask, 0.42, 11); return <svg width="1080" height="1920" style={{position: 'absolute'}}><g transform={`translate(540 ${960 + 1100 * (1 - k)}) rotate(${2 * Math.sin(T * 2)})`}><path d="M-250 -250 C-250 -470 -150 -540 0 -540 C150 -540 250 -470 250 -250" fill="none" stroke={P.ink} strokeWidth="64" /><path d="M-250 -250 C-250 -470 -150 -540 0 -540 C150 -540 250 -470 250 -250" fill="none" stroke="#0d377d" strokeWidth="42" /><ellipse cx="0" cy="-262" rx="318" ry="92" fill="#0a1c3f" stroke={P.ink} strokeWidth="13" />
    <g transform={`translate(0 ${-250 - 190 * q}) scale(${0.3 + 0.7 * q})`}><text textAnchor="middle" y="80" fontSize="400" fontFamily={dispFont('fi')} fill={P.gold} stroke={P.ink} strokeWidth="18" paintOrder="stroke">?</text></g><path d="M-318 -262 C-318 -160 318 -160 318 -262 L350 250 C356 340 300 380 210 380 H-210 C-300 380 -356 340 -350 250 Z" fill="#1149A6" stroke={P.ink} strokeWidth="14" strokeLinejoin="round" /><path d="M-318 -262 C-318 -160 318 -160 318 -262" fill="none" stroke="#fffaf0" strokeWidth="11" strokeDasharray="20 15" /><rect x="-216" y="40" width="432" height="270" rx="52" fill="#ffd24a" stroke={P.ink} strokeWidth="13" /><path d="M-216 112 H216" stroke={P.ink} strokeWidth="11" /><circle cx="0" cy="112" r="17" fill="#fffaf0" stroke={P.ink} strokeWidth="8" />
    <g transform="translate(0 -62) scale(.20) translate(-350 -354)">{(['eyeL', 'eyeR', 'mouthOuter', 'mouthInner'] as const).map((n) => <path key={n} d={(FACE as any)[n]} fill="#fffaf0" />)}</g></g></svg>; };
export const Ep11: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3), cE = tl.end, cap = (y = 1450) => <Cap tl={tl} T={T} y={y} />;
  const things = w(2, 'hänen') - 0.35, second = w(4, 'toisessa') - 0.1, two = w(6, 'kaksi') - 0.25, shoe = w(8, 'jotkut') - 0.2, i1 = w(9, 'tuli') - 0.2, i2 = w(9, 'lämpimät') - 0.2, i3 = w(9, 'lääkkeet') - 0.25, ask = w(9, 'mitä') - 0.25;
  const scenes: [number, React.ReactNode][] = [
    [0, <Pic key="0" src={A + 'watz2.jpg'} w={1280} h={993} a={[0.40, 0.5, 1.0]} b={[0.56, 0.42, 1.18]} k={seg(T, 0, c[1])}><GizaSlit T={T} /><Label T={T} t0={2.4} text="Caspar David Friedrich: Watzmann, 1825" />{cap()}</Pic>],
    [c[1], <Pic key="1" src={A + 'alps1.jpg'} w={1280} h={1690} a={[0.55, 0.30, 1.0]} b={[0.50, 0.60, 1.22]} k={seg(T, c[1], c[2])}><Snow T={T} /><Label T={T} t0={c[1]} text="E. T. Compton, 1900-luvun alku" />{cap()}</Pic>],
    [c[2], <AbsoluteFill key="2"><AbsoluteFill style={{filter: 'blur(16px) brightness(.82)', transform: 'scale(1.06)'}}><Pic src={A + 'alps1.jpg'} w={1280} h={1690} a={[0.50, 0.60, 1.22]} b={[0.50, 0.66, 1.4]} k={seg(T, c[2], things)} /></AbsoluteFill><Snow T={T} /><Word k={springT(T - w(2, 'ötzi') + 0.05, 0.45, 12)} text="ÖTZI" y={680} size={330} color="#fff" />{cap()}</AbsoluteFill>],
    [things, <Pic key="2b" src={A + 'otzi.jpg'} w={1080} h={1920} a={[0.5, 0.5, 1.12]} b={[0.5, 0.5, 1.0]} k={inOutCubic(seg(T, things, c[3]))}><Label T={T} t0={things} text="Meidän mallimme Ötzin tavaroista" dur={2} />{cap(1640)}</Pic>],
    [c[3], <Hide key="3" a={['kirves2', 1.7]} b={['kirves', 3.0]} k={seg(T, c[3], c[3] + 2.2)}>{cap()}</Hide>],
    [c[4], <Hide key="4" a={['rasia', 2.0]} b={['hiillos', 3.1]} k={inOutCubic(seg(T, second - 0.5, second + 0.7))}><Embers T={T} o={inOutSine(seg(T, second + 0.2, second + 1.2))} />{cap()}</Hide>],
    [c[5], <Hide key="5" a={['kenka', 2.4]} b={['kenka', 3.2]} k={seg(T, c[5], c[6])}>{cap()}</Hide>],
    [c[6], <Hide key="6" a={['nuolet', 1.9]} b={['valmiit', 3.0]} k={inOutCubic(seg(T, two, two + 1.0))}><Word k={springT(T - w(6, 'neljätoista'), 0.5, 12) * (1 - clamp01((T - two) / 0.2))} text="14" size={330} y={260} /><Word k={springT(T - two - 0.35, 0.5, 12)} text="2" size={330} y={260} color="#fff" />{cap()}</Hide>],
    [c[7], <Hide key="7" a={['kaapa', 2.6]} b={['kaapa', 3.6]} k={seg(T, c[7], c[8])}>{cap()}</Hide>],
    [c[8], <Hide key="8" a={['kehys', 1.35]} b={['kehys', 1.6]} k={seg(T, c[8], c[9])}><Word k={springT(T - w(8, 'reppu') + 0.1, 0.5, 12) * (1 - clamp01((T - shoe) / 0.2))} text="reppu?" y={330} /><AbsoluteFill style={{background: '#dfeaf2', mixBlendMode: 'screen', opacity: 0.42 * inOutSine(seg(T, shoe, shoe + 0.8))}} /><Snow T={T} o={inOutSine(seg(T, shoe, shoe + 0.6))} n={90} /><Word k={springT(T - w(8, 'lumikenkä') + 0.25, 0.5, 12)} text="lumikenkä?" y={330} size={176} color="#fff" /><Kid f={hold((x) => rigReact(x, shoe + 0.5, {x: 820, y: 1130, s: 0.85, from: 1, expr0: 'curious', expr1: 'thinking'}), shoe + 1.25, 1.0)} T={T} />{cap(1290)}</Hide>],
    [c[9], <Hide key="9" a={['kirves', 2.8]} b={['kirves', 3.1]} k={seg(T, c[9], i1)}>{cap()}</Hide>],
    [i1, <Hide key="9b" a={['hiillos', 2.9]} b={['hiillos', 3.2]} k={seg(T, i1, i2)}><Embers T={T} o={1} />{cap()}</Hide>],
    [i2, <Hide key="9c" a={['kenka', 2.8]} b={['kenka', 3.1]} k={seg(T, i2, i3)}>{cap()}</Hide>],
    [i3, <Hide key="9d" a={['kaapa', 3.1]} b={['kaapa', 3.5]} k={seg(T, i3, ask)}>{cap()}</Hide>],
    [ask, <AbsoluteFill key="10" style={{background: 'radial-gradient(circle at 50% 42%, #a9dbe8, #3f8fae 85%)'}}><Pack T={T} t0={ask} ask={w(9, 'repussasi') - 0.1} /><Kid f={hold((x) => rigReact(x, w(9, 'tänään') - 0.2, {x: 860, y: 1450, s: 0.9, from: 1, expr0: 'curious', expr1: 'laughing', jump: true}), w(9, 'tänään') + 0.55, 0.3)} T={T} />{cap(1500)}</AbsoluteFill>],
    [cE, <EndCard key="e" tl={tl} src="Lähteet: Etelä-Tirolin arkeologinen museo, Wikipedia" />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
