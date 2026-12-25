// Episode 5, Tietokone meren pohjassa: the Antikythera mechanism. The gears are our own 3D film (pitch/2026-12-23/scene.py gears), the green lump is the real one.
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio, Video} from '@remotion/media';
import {P} from '../lib';
import {FACE} from '../tokoFace';
import {lerp, seg, springT, clamp01, inOutCubic, inOutSine} from '../reel/anim';
import {Cap, EndCard, ETL, GizaSlit, Seq, dispFont, wordT} from './Episodes';
import {Label, Pic} from './kit';
import {Shot} from './puppet';
const D = 'ep05s/', A = 'ep5assets/';
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** under water: everything goes blue-green, light moves in slow shafts, and bubbles rise */
export const Under: React.FC<{T: number; k?: number; n?: number}> = ({T, k = 1, n = 22}) => <>
  <AbsoluteFill style={{background: 'linear-gradient(#1d7f93, #06283f)', mixBlendMode: 'multiply', opacity: 0.74 * k}} />
  <svg width="1080" height="1920" style={{position: 'absolute', mixBlendMode: 'screen', opacity: 0.55 * k, filter: 'blur(22px)'}}><defs><linearGradient id="sh" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#bff6ff" stopOpacity=".55" /><stop offset="1" stopColor="#bff6ff" stopOpacity="0" /></linearGradient></defs>{[0, 1, 2, 3].map((i) => { const x = 120 + i * 270 + 60 * Math.sin(T * 0.5 + i * 1.7), w = 70 + 40 * Math.sin(T * 0.7 + i); return <polygon key={i} points={`${x},-40 ${x + w},-40 ${x + w * 2.6 - 260},1500 ${x - 330},1500`} fill="url(#sh)" />; })}</svg>
  <svg width="1080" height="1920" style={{position: 'absolute', opacity: k}}>{Array.from({length: n}, (_, i) => { const v = (T * (0.09 + 0.1 * rnd(i)) + rnd(i + 4)) % 1; return <circle key={i} cx={rnd(i + 20) * 1080 + 20 * Math.sin(T * 2 + i)} cy={1980 - v * 2100} r={5 + 13 * rnd(i + 8)} fill="#d8fbff22" stroke="#d8fbff" strokeWidth="3" opacity=".55" />; })}</svg></>;
/** the moon goes in front of the sun. The moon has a face, if you look */
const Eclipse: React.FC<{T: number; t0: number; full: number}> = ({T, t0, full}) => { const u = inOutCubic(seg(T, t0, full)), dx = lerp(560, 0, u), dy = lerp(-240, 0, u), near = Math.exp(-((dx / 90) ** 2)), sky = `rgb(${lerp(92, 7, near)},${lerp(160, 10, near)},${lerp(205, 30, near)})`;
  return <AbsoluteFill style={{background: sky}}><svg width="1080" height="1920" style={{position: 'absolute'}}><defs><radialGradient id="co"><stop offset=".40" stopColor="#fff6da" stopOpacity=".95" /><stop offset=".56" stopColor="#ffd98a" stopOpacity=".42" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient><clipPath id="su"><circle cx="540" cy="780" r="254" /></clipPath></defs>
    {near > 0.02 && Array.from({length: 40}, (_, i) => <circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 50) * 1700} r={2 + 3 * rnd(i + 9)} fill="#fff" opacity={near * (0.5 + 0.5 * Math.sin(T * 3 + i))} />)}
    <circle cx="540" cy="780" r={620 + 16 * Math.sin(T * 5)} fill="url(#co)" opacity={0.25 + 0.75 * near} /><circle cx="540" cy="780" r="254" fill="#ffd24a" />
    <g transform={`translate(${dx} ${dy})`}><circle cx="540" cy="780" r="260" fill={sky} /><circle cx="540" cy="780" r="260" fill="#10131f" opacity={0.25 + 0.75 * near} /><g transform="translate(540 780) scale(.66) translate(-350 -354)" opacity={0.1 + 0.26 * near}>{(['eyeL', 'eyeR', 'mouthOuter', 'mouthInner'] as const).map((q) => <path key={q} d={(FACE as any)[q]} fill="#8fa0d6" />)}</g></g></svg></AbsoluteFill>; };
export const Ep5: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3), cE = tl.end;
  const wreck = w(1, 'hylyn') - 0.35, gearW = w(3, 'hammasratas'), thirty = w(4, 'kolmekymmentä'), cap = (y = 1430) => <Cap tl={tl} T={T} y={y} />, n = Math.round(30 * inOutSine(clamp01((T - thirty) / 0.8))), nk = springT(T - thirty, 0.5, 12);
  const scenes: [number, React.ReactNode][] = [
    [0, <AbsoluteFill key="0" style={{overflow: 'hidden'}}><AbsoluteFill style={{transform: `rotate(${2.2 * Math.sin(T * 1.7)}deg) scale(1.12)`}}><Pic src={A + 'storm.jpg'} w={1280} h={860} a={[0.62, 0.5, 1.0]} b={[0.50, 0.54, 1.10]} k={seg(T, 0, c[1])} under={<GizaSlit T={T} empty />} toko={{dir: D + 'rako', T, t0: 0.95, u: 0.60, v: 0.74, s: 0.60, tone: 'sepia(.16) brightness(.95)'}} /></AbsoluteFill><Label T={T} t0={2.6} text="Ivan Aivazovski: Yhdeksäs aalto, 1850" />{cap()}</AbsoluteFill>],
    [c[1], <Pic key="1" src={A + 'sponge.jpg'} w={1280} h={857} a={[0.72, 0.6, 1.1]} b={[0.45, 0.58, 1.25]} k={seg(T, c[1], wreck)}><Label T={T} t0={c[1]} text="Pesusienten sukeltajia, 1800-luku" dur={2.2} />{cap()}</Pic>],
    [wreck, <Pic key="1b" src={A + 'marh.jpg'} w={STAT[0]} h={STAT[1]} a={[0.60, 0.46, 1.0]} b={[0.69, 0.42, 1.12]} k={seg(T, wreck, c[2])}><Under T={T} /><Label T={T} t0={wreck} text={STATT} dur={2.3} />{cap()}</Pic>],
    [c[2], <Pic key="2" src={A + 'frag.jpg'} w={1280} h={1280} a={[0.3, 0.5, 1.02]} b={[0.62, 0.55, 1.12]} k={seg(T, c[2], c[3])} toko={{dir: D + 'moykky', T, t0: c[2] - 0.2, u: 0.56, v: 0.86, s: 0.62}}>{cap(1490)}</Pic>],
    [c[3], <Pic key="3" src={A + 'frag.jpg'} w={1280} h={1280} a={[0.62, 0.5, 1.1]} b={[0.555, 0.43, 1.5]} k={seg(T, c[3], c[4])}><svg width="1080" height="1920" style={{position: 'absolute'}}><circle cx="540" cy="900" r="520" fill="none" stroke={P.gold} strokeWidth="16" strokeLinecap="round" strokeDasharray={3270} strokeDashoffset={3270 * (1 - inOutCubic(seg(T, gearW, gearW + 0.8)))} transform="rotate(-90 540 900)" /></svg><Label T={T} t0={c[3]} text="Antikytheran kone, noin 100 eaa. Ateena" dur={2.2} />{cap(1490)}</Pic>],
    [c[4], <AbsoluteFill key="4"><Video src={staticFile(A + 'gears.mp4')} muted style={{width: 1080, height: 1920, objectFit: 'cover'}} />{T > thirty - 0.1 && <div style={{position: 'absolute', top: 300, left: 48, right: 150, textAlign: 'center', transform: `scale(${nk})`, fontFamily: dispFont('fi'), color: '#fff', WebkitTextStroke: `12px ${P.ink}`, paintOrder: 'stroke fill'}}><div style={{fontSize: 270, lineHeight: 0.95}}>{n}</div><div style={{fontSize: 62, color: P.gold}}>hammasratasta</div></div>}{cap()}</AbsoluteFill>],
    [c[5], <Shot key="5" dir={D + 'kampi'} T={T} t0={c[5]} t1={c[6]} at={[0.35, 0.45]} b={1.08}>{cap(1590)}</Shot>],
    [c[6], <AbsoluteFill key="6"><Eclipse T={T} t0={c[6] + 0.1} full={w(6, 'pimenee') + 0.25} />{cap()}</AbsoluteFill>],
    [c[7], <Pic key="7" src={A + 'akro.jpg'} w={1280} h={877} a={[0.3, 0.5, 1.0]} b={[0.62, 0.45, 1.14]} k={seg(T, c[7], c[8])}><Label T={T} t0={c[7]} text="Leo von Klenze: Ateenan akropolis, 1846" />{cap()}</Pic>],
    [c[8], <Pic key="8" src={A + 'walling.jpg'} w={WAL[0]} h={WAL[1]} a={[0.5, 0.5, 1.0]} b={[0.5, 0.42, 1.2]} k={seg(T, c[8], c[9])}><Label T={T} t0={c[8]} text="Kellonrakentaja 1300-luvulta" />{cap()}</Pic>],
    [c[9], <AbsoluteFill key="9"><Video src={staticFile(A + 'gears.mp4')} muted style={{width: 1080, height: 1920, objectFit: 'cover', transform: 'scale(1.18) rotate(8deg)'}} />{cap()}</AbsoluteFill>],
    [c[10], <Pic key="10" src={A + 'patina.jpg'} w={1080} h={1920} a={[0.5, 0.46, 1.0]} b={[0.5, 0.46, 1.12]} k={seg(T, c[10], cE)} toko={{dir: D + 'kopio', T, t0: c[10] - 0.2, u: 0.50, v: 0.70, s: 0.86}}><Under T={T} k={0.55} n={16} />{cap(1490)}</Pic>],
    [cE, <EndCard key="e" tl={tl} T={T} src="Lähteet: Scientific American, Saksan patenttivirasto, Wikipedia. Kuva laitteesta: Logg Tandy, CC BY 4.0" />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
const STAT: [number, number] = [1920, 1280], STATT = 'Marmorihevonen hylystä', WAL: [number, number] = [960, 1017];
