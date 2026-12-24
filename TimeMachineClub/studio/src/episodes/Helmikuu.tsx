// Episode 14, 30. helmikuuta: the day that existed once in Sweden and Finland. The wall is the real almanac page for February 1712; the calendar room is our own 3D (workshop/f14.py).
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {P} from '../lib';
import {seg, springT, clamp01, inOutCubic, lerp} from '../reel/anim';
import {Cap, ETL, Seq, wordT} from './Episodes';
import {Label, Pic} from './kit';
import {Bye, Shot, Word} from './puppet';
const D = 'ep14assets/';
/** the almanac page, from its heading down to its last row */
const Page: React.FC<{T: number; t0: number; k: number; children?: React.ReactNode}> = ({T, t0, k, children}) => { const i = Math.min(64, Math.max(0, Math.floor((T - t0) * 12 + 1e-4))), e = inOutCubic(clamp01(k)), z = lerp(1.12, 2.1, e), cx = lerp(0.53, 0.2, e), cy = lerp(0.3, 0.69, e), W = 1080 * z, H = 1920 * z;
  return <AbsoluteFill style={{background: P.ink, overflow: 'hidden'}}><Img src={staticFile(`${D}sivu/${String(i).padStart(3, '0')}.jpg`)} style={{position: 'absolute', width: W, height: H, left: Math.min(0, Math.max(1080 - W, 540 - cx * W)), top: Math.min(0, Math.max(1920 - H, 880 - cy * H))}} />{children}</AbsoluteFill>; };
export const Ep14: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3), cE = tl.end, cap = (y = 1450) => <Cap tl={tl} T={T} y={y} />;
  const plan = c[3] + 28 / 12, here = w(1, 'tässä') - 0.3, off = 1 - clamp01((T - here) / 0.2);
  const scenes: [number, React.ReactNode][] = [
    [0, <Shot key="0" dir={D + 'ovi'} n={66} T={T} t0={0} t1={c[1]} at={[0.45, 0.75]} b={1.08}>{cap(1600)}</Shot>],
    [c[1], <Page key="1" T={T} t0={c[1]} k={seg(T, here - 0.2, c[2] - 0.7)}><Word k={springT(T - w(1, '1712') + 0.05, 0.45, 12) * off} text="1712" y={1050} size={280} />{cap(1500)}</Page>],
    [c[2], <Shot key="2" dir={D + 'sekaisin'} n={50} T={T} t0={c[2]} t1={c[3]} at={[0.5, 0.5]} b={1.05}>{cap(1600)}</Shot>],
    [c[3], <Pic key="3" src={D + 'kartta.jpg'} w={1920} h={2185} a={[0.42, 0.42, 1.35]} b={[0.64, 0.42, 1.55]} k={inOutCubic(seg(T, c[3], plan + 0.2))}><Label T={T} t0={c[3]} text="Ruotsin kartta vuodelta 1747" dur={1.9} />{cap()}</Pic>],
    [plan, <Shot key="3b" dir={D + 'v1700'} n={75} T={T} t0={plan} t1={c[4]} at={[0.55, 0.42]} b={1.06}>{cap(1600)}</Shot>],
    [c[4], <Shot key="4" dir={D + 'sota'} n={49} T={T} t0={c[4]} t1={c[5]} at={[0.5, 0.5]} b={1.05}>{cap(1600)}</Shot>],
    [c[5], <Shot key="5" dir={D + 'kolme'} n={43} T={T} t0={c[5]} t1={c[6]} at={[0.5, 0.40]} b={1.05}>{cap(1600)}</Shot>],
    [c[6], <Shot key="6" dir={D + 'kuningas'} n={42} T={T} t0={c[6]} t1={c[7]} at={[0.55, 0.36]} b={1.06}>{cap(1600)}</Shot>],
    [c[7], <Shot key="7" dir={D + 'lisaa'} n={43} T={T} t0={c[7]} t1={c[8]} at={[0.55, 0.42]} b={1.06}>{cap(1600)}</Shot>],
    [c[8], <Shot key="8" dir={D + 'katoaa'} n={102} T={T} t0={c[8]} t1={c[9]} at={[0.5, 0.45]} b={1.06}>{cap(1600)}</Shot>],
    [c[9], <Shot key="9" dir={D + 'kakku'} n={70} T={T} t0={c[9]} t1={cE} at={[0.5, 0.6]} b={1.07}>{cap(1600)}</Shot>],
    [cE, <Bye key="e" tl={tl} T={T} dir={D + 'loppu'} n={38} top={230} card src="Lähteet: Wikipedia, timeanddate.com. Kuninkaan kuva: Kansallisgalleria" />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
