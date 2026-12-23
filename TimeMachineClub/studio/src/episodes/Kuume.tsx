// Episode 3, Kuume (fever): who made the word? Same look as episodes 1 and 2: real pictures full screen, torn-paper wipes, two-word captions,
// kid Toko in three short beats. Two short accents from the word films: the letters that change one by one, and the lamp with Toko's face.
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Audio, Video} from '@remotion/media';
import {P, SAFE} from '../lib';
import {FACE} from '../tokoFace';
import {Paper} from '../reel/Reel';
import {lerp, seg, springT, clamp01, inOutCubic, inOutSine} from '../reel/anim';
import {Cap, EndCard, ETL, GizaSlit, Kid, Seq, bodyFont, hold, rigReact, wordT} from './Episodes';
import G from './glyphs.json';
/** true when studio/public/ep3assets/koski.mp4 is there: a few seconds of the 1923 film before the reading in the cottage */
const FILM = false;
const A = 'ep3assets/', GREEN = '#12783a', RED = '#ff4b3a';
/** a real picture, full screen. (cx, cy) is the point of the picture that sits in the middle of the frame, 0..1; z = 1 fills the height */
const Pic: React.FC<{src: string; w: number; h: number; a: [number, number, number]; b: [number, number, number]; k: number; dim?: number; children?: React.ReactNode}> = ({src, w, h, a, b, k, dim = 0, children}) => {
  const e = inOutSine(clamp01(k)), cx = lerp(a[0], b[0], e), cy = lerp(a[1], b[1], e), z = lerp(a[2], b[2], e), H = 1920 * z, W = (H * w) / h;
  const x = Math.min(0, Math.max(1080 - W, 540 - cx * W)), y = Math.min(0, Math.max(1920 - H, 960 - cy * H));
  return <AbsoluteFill style={{overflow: 'hidden', background: P.ink}}><Img src={staticFile(A + src)} style={{position: 'absolute', left: x, top: y, width: W, height: H, filter: `brightness(${1 - dim})`}} />{children}</AbsoluteFill>;
};
/** who painted it, and when: small, at the top, and gone again */
const Label: React.FC<{T: number; t0: number; text: string; dur?: number}> = ({T, t0, text, dur = 2.6}) => { const k = clamp01(seg(T, t0 + 0.35, t0 + 0.6)) * (1 - seg(T, t0 + dur, t0 + dur + 0.25));
  return <div style={{position: 'absolute', left: SAFE.left, top: SAFE.top + 20, opacity: k}}><span style={{fontFamily: bodyFont('fi'), fontWeight: 700, fontSize: 34, color: P.ink, background: '#fffaf0e6', borderRadius: 14, padding: '8px 18px'}}>{text}</span></div>; };
type Gl = {w: number; s: [number, number][][]; d: [number, number][]}; const GL = G as unknown as Record<string, Gl> & {weight: number}, GAP = 0.085;
const Letter: React.FC<{ch: string; x: number; y: number; z: number; col: string; fill?: number; sx?: number; sy?: number}> = ({ch, x, y, z, col, fill = 0, sx = 1, sy = 1}) => { const g = GL[ch], id = `f${ch}${Math.round(x)}`; if (sx < 0.02 || sy < 0.02) return null;
  const paths = (c: string) => g.s.map((p, i) => <polyline key={i} points={p.map((q) => q.join(',')).join(' ')} fill="none" stroke={c} strokeWidth={(G as any).weight} strokeLinecap="round" strokeLinejoin="round" />);
  return <g transform={`translate(${x + (g.w * z) / 2} ${y + z}) scale(${sx} ${sy}) translate(${(-g.w * z) / 2} ${-z}) scale(${z})`}>{paths(col)}{fill > 0 && <><defs><clipPath id={id}><rect x={-0.1} y={1 - fill} width={g.w + 0.2} height={fill + 0.1} /></clipPath></defs><g clipPath={`url(#${id})`}>{paths(RED)}</g></>}</g>; };
/** KUUMA becomes KUUME: the A folds away, the E stands up, and the two U's fill like thermometers */
const WordFlip: React.FC<{T: number; hot: number; swap: number; fever: number}> = ({T, hot, swap, fever}) => {
  const z = 212, y = 1010, s = ['K', 'U', 'U', 'M'], tot = [...s, 'A'].reduce((a, c) => a + (GL[c].w + GAP) * z, -GAP * z); let x = 540 - tot / 2; const xs = s.map((c) => { const q = x; x += (GL[c].w + GAP) * z; return q; });
  const out = clamp01(seg(T, swap, swap + 0.18)), inn = springT(T - swap - 0.16, 0.42, 15), rise = inOutCubic(seg(T, fever, fever + 0.75)), b = 1 - 0.88 * Math.max(0, 1 - Math.abs(T - (hot + 1.15)) / 0.12);
  return <AbsoluteFill style={{background: GREEN}}><svg width="1080" height="1920" style={{position: 'absolute'}}>
    <g transform={`translate(540 ${640 + 5 * Math.sin(T * 1.9)}) scale(1.12) translate(-350 -350)`}>{[['eyeL', 196], ['eyeR', 504]].map(([k, cx]) => <g key={k as string} transform={`translate(${cx} 320) scale(1 ${b}) translate(${-(cx as number)} -320)`}><path d={(FACE as any)[k]} fill="#fff" /></g>)}<path d={FACE.mouthOuter} fill="#fff" /><path d={FACE.mouthInner} fill="#fff" /></g>
    {s.map((c, i) => { const k = springT(T - hot - i * 0.07, 0.45, 14); return <Letter key={i} ch={c} x={xs[i]} y={y} z={z} col="#fff" fill={c === 'U' ? rise * (i === 1 ? 0.55 : 0.86) : 0} sx={k} sy={k} />; })}
    {T < swap + 0.18 ? <Letter ch="A" x={x} y={y} z={z} col="#fff" sx={springT(T - hot - 0.28, 0.45, 14)} sy={springT(T - hot - 0.28, 0.45, 14) * (1 - out)} /> : <Letter ch="E" x={x} y={y} z={z} col="#fff" sx={inn} sy={inn} />}
  </svg></AbsoluteFill>;
};
/** a plate from an old book on the mat */
const Plate: React.FC<{T: number; t0: number; src: string; label: string; side: 1 | -1}> = ({T, t0, src, label, side}) => { const k = clamp01(springT(T - t0, 0.6, 11)); return <div style={{position: 'absolute', top: 330, left: side < 0 ? 70 : 560, width: 430, opacity: k, transform: `translateY(${(1 - k) * 80}px) rotate(${side * 1.4}deg)`}}>
  <div style={{background: '#fffaf0', borderRadius: 20, padding: 18, boxShadow: '0 20px 50px rgba(40,25,10,.32)'}}><Img src={staticFile(A + src)} style={{width: '100%', height: 760, objectFit: 'cover', objectPosition: '50% 30%', mixBlendMode: 'multiply'}} /></div>
  <div style={{textAlign: 'center', marginTop: 16}}><span style={{fontFamily: bodyFont('fi'), fontWeight: 700, fontSize: 40, color: P.ink}}>{label}</span></div></div>; };
export const Ep3: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q);
  const dead = w(5, 'kuollut'), hot = w(8, 'kuuma') - 0.35, swap = w(9, 'kuume') - 0.12, vein = w(10, 'laskimo'), art = w(10, 'valtimo'), ink = w(10, 'muste'), meas = w(12, 'mittaat'), made = w(12, 'sanatkin');
  const c1 = S[1] - 0.3, c2 = S[2] - 0.3, c4 = S[4] - 0.3, c5 = S[5] - 0.3, c6 = S[6] - 0.3, c7 = S[7] - 0.3, c8 = S[8] - 0.3, c10 = S[10] - 0.3, c11 = S[11] - 0.3, c11b = w(11, 'keräsi') - 0.3, c11c = w(11, 'joista') - 0.25, c12 = S[12] - 0.3, c12b = made - 0.45, cE = tl.end, y0 = 1430;
  const on = T < c12b + 0.5 ? 0.12 : T < c12b + 0.58 ? 0.75 : T < c12b + 0.68 ? 0.2 : 1, cap = (y = y0) => <Cap tl={tl} T={T} y={y} />;
  const scenes: [number, React.ReactNode][] = [
    [0, <Pic key="0" src="haava.jpg" w={1920} h={1784} a={[0.52, 0.4, 1.22]} b={[0.42, 0.35, 1.5]} k={seg(T, 0, c1)}><GizaSlit T={T} />{cap()}</Pic>],
    [c1, <Pic key="1" src="old.jpg" w={1920} h={2400} a={[0.5, 0.42, 1.0]} b={[0.55, 0.3, 1.35]} k={seg(T, c1, c2)}><Label T={T} t0={c1} text="Elias Lönnrot" dur={2.2} />{cap()}</Pic>],
    [c2, <Pic key="2" src="beggar.jpg" w={1920} h={1488} a={[0.32, 0.6, 1.04]} b={[0.47, 0.62, 1.2]} k={seg(T, c2, c4)}><Label T={T} t0={c2} text="R. W. Ekman, 1860" />{cap(1500)}</Pic>],
    [c4, <Pic key="4" src="haava.jpg" w={1920} h={1784} a={[0.45, 0.45, 1.1]} b={[0.38, 0.32, 1.75]} k={seg(T, c4, c5)}><Label T={T} t0={c4} text="Akseli Gallen-Kallela: Haavakuume, 1889" /><AbsoluteFill style={{background: '#c8281e', mixBlendMode: 'soft-light', opacity: 0.35 + 0.25 * Math.sin((T - c4) * 3.2)}} />{cap()}</Pic>],
    [c5, <Pic key="5" src="helsinki.jpg" w={HEL[0]} h={HEL[1]} a={[0.42, 0.5, 1.0]} b={[0.72, 0.55, 1.08]} k={seg(T, c5, c6)}><Label T={T} t0={c5} text={HELT} /><Kid f={hold((x) => rigReact(x, dead + 0.1, {x: 300, from: -1, expr0: 'curious', expr1: 'surprised', jump: true}), dead + 0.85, 0)} T={T} />{cap(1500)}</Pic>],
    [c6, <Pic key="6" src="print.jpg" w={1920} h={2681} a={[0.47, 0.36, 1.15]} b={[0.45, 0.27, 1.5]} k={seg(T, c6, c7)}>{cap()}</Pic>],
    [c7, <Pic key="7" src="type.jpg" w={1080} h={1920} a={[0.5, 0.42, 1.02]} b={[0.5, 0.4, 1.16]} k={seg(T, c7, c8)}>{cap()}</Pic>],
    [c8, <AbsoluteFill key="8"><WordFlip T={T} hot={hot} swap={swap} fever={swap + 0.45} />{T < swap - 0.05 && cap(1500)}</AbsoluteFill>],
    [c10, <AbsoluteFill key="10"><Paper /><Plate T={T} t0={vein - 0.1} src="veins.png" label="laskimo" side={-1} /><Plate T={T} t0={art - 0.1} src="arteries.png" label="valtimo" side={1} />{T > ink - 0.1 && <svg width="1080" height="1920" style={{position: 'absolute'}}><path d={blot(500, 1500, 60 + 250 * springT(T - ink, 0.6, 9))} fill={P.ink} /></svg>}{cap(1450)}</AbsoluteFill>],
    ...((FILM ? [
      [c11, <AbsoluteFill key="11"><Video src={staticFile(A + 'koski.mp4')} muted style={{width: 1080, height: 1920, objectFit: 'cover'}} /><Label T={T} t0={c11} text="Elokuvasta Koskenlaskijan morsian, 1923" dur={1.3} />{cap()}</AbsoluteFill>],
      [c11b, <Pic key="11s" src="savo.jpg" w={1920} h={1653} a={[0.44, 0.55, 1.15]} b={[0.56, 0.58, 1.3]} k={seg(T, c11b, c11c)}><Label T={T} t0={c11b} text="R. W. Ekman: Pentti Lyytinen lukee runojaan" dur={1.5} />{cap()}</Pic>],
    ] : [
      [c11, <Pic key="11s" src="savo.jpg" w={1920} h={1653} a={[0.44, 0.55, 1.15]} b={[0.56, 0.58, 1.3]} k={seg(T, c11, c11c)}><Label T={T} t0={c11} text="R. W. Ekman: Pentti Lyytinen lukee runojaan" dur={2.4} />{cap()}</Pic>],
    ]) as [number, React.ReactNode][]),
    [c11c, <Pic key="11b" src="poets.jpg" w={1920} h={2093} a={[0.72, 0.4, 1.5]} b={[0.6, 0.5, 1.08]} k={seg(T, c11c, c12)}><Label T={T} t0={c11c} text="Akseli Gallen-Kallela: Lönnrot ja runonlaulajat" />{cap()}</Pic>],
    [c12, <Pic key="12" src="toipilas.jpg" w={1920} h={1634} a={[0.5, 0.5, 1.0]} b={[0.5, 0.42, 1.12]} k={seg(T, c12, c12b)}><Label T={T} t0={c12} text="Helene Schjerfbeck: Toipilas, 1888" /><Kid f={hold((x) => rigReact(x, meas + 0.1, {x: 830, y: 1480, s: 0.82, from: 1, expr0: 'thinking', expr1: 'laughing', jump: true}), meas + 0.85, 0.2)} T={T} />{cap(1500)}</Pic>],
    [c12b, <Pic key="12b" src="light.jpg" w={1080} h={1920} a={[0.5, 0.42, 1.02]} b={[0.5, 0.42, 1.1]} k={seg(T, c12b, cE)} dim={1 - on}>{on === 1 && <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 43%, rgba(255,205,120,.42), rgba(255,190,90,0) 58%)', mixBlendMode: 'screen'}} />}{cap()}</Pic>],
    [cE, <EndCard key="e" tl={tl} src="Lähteet: Suomen sanojen alkuperä · Wikipedia (Elias Lönnrot)" />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
const HEL: [number, number] = [1920, 1219], HELT = 'B. Lauvergne: Näkymä Helsingistä';
const blot = (x: number, y: number, r: number) => { const n = 26, p = Array.from({length: n}, (_, i) => { const a = (i / n) * Math.PI * 2, q = r * (0.86 + 0.16 * Math.sin(i * 2.7) + 0.1 * Math.sin(i * 5.3)); return [x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * 0.62]; });
  return `M${p.map((a, i) => { const b = p[(i + 1) % n]; return `${i ? '' : `${(a[0] + p[n - 1][0]) / 2} ${(a[1] + p[n - 1][1]) / 2}`} Q${a[0]} ${a[1]} ${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`; }).join(' ')}Z`; };
