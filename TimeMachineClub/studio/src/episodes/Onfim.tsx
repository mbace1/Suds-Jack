// Episode 13, Onfim: the boy who drew on his homework about 750 years ago. A world of birch bark, our own 3D (workshop/f13.py, bark.py); his lines are drawn again by us after the originals.
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {P} from '../lib';
import {seg, springT, clamp01, inOutCubic} from '../reel/anim';
import {Cap, ETL, Seq, wordT} from './Episodes';
import {Label, Pic} from './kit';
import {Bye, Shot, Word} from './puppet';
const D = 'ep13assets/';
export const Ep13: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3), cE = tl.end, cap = (y = 1450) => <Cap tl={tl} T={T} y={y} />;
  const abc = w(2, 'harjoitteli') - 0.35, horse = w(5, 'hevosia') - 0.45, age = w(1, 'kuusi') - 0.1, age2 = w(1, 'seitsemän') - 0.1, out = 1 - clamp01((T - (c[2] - 0.35)) / 0.2);
  const scenes: [number, React.ReactNode][] = [
    [0, <Shot key="0" dir={D + 'jatti'} n={76} T={T} t0={0} t1={c[1]} at={[0.5, 0.55]} b={1.08}>{cap(1560)}</Shot>],
    [c[1], <Shot key="1" dir={D + 'nimi'} n={67} T={T} t0={c[1]} t1={c[2]} at={[0.5, 0.42]} b={1.10}><Word k={springT(T - age, 0.45, 12) * out} text={T < age2 ? '6' : '6 tai 7'} y={250} size={230} />{cap()}</Shot>],
    [c[2], <Shot key="2" dir={D + 'novgorod'} n={35} T={T} t0={c[2]} t1={abc} at={[0.5, 0.5]} b={1.08}><Word k={springT(T - w(2, 'novgorodissa') + 0.05, 0.45, 12)} text="Novgorod" y={250} size={150} />{cap(1560)}</Shot>],
    [abc, <Shot key="3" dir={D + 'kirjaimet'} n={71} T={T} t0={abc} t1={c[4]} at={[0.5, 0.42]} b={1.10}>{cap()}</Shot>],
    [c[4], <Shot key="4" dir={D + 'karkaa'} n={37} T={T} t0={c[4]} t1={c[5]} at={[0.5, 0.55]} a={1.02} b={1.08}>{cap(1560)}</Shot>],
    [c[5], <Pic key="5" src={D + 'bark210.jpg'} w={1920} h={1173} a={[0.47, 0.50, 1.0]} b={[0.53, 0.46, 1.32]} k={inOutCubic(seg(T, c[5], horse + 0.3))}><Label T={T} t0={c[5]} text="Onfimin oikea piirros, 1200-luku" dur={1.5} />{cap()}</Pic>],
    [horse, <Shot key="5b" dir={D + 'hevonen'} n={22} T={T} t0={horse} t1={c[6]} at={[0.5, 0.6]} b={1.05}>{cap(1560)}</Shot>],
    [c[6], <Shot key="6" dir={D + 'peto'} n={59} T={T} t0={c[6]} t1={c[7]} at={[0.04, 0.55]} b={1.05}>{cap(1560)}</Shot>],
    [c[7], <Shot key="7" dir={D + 'kirje'} n={59} T={T} t0={c[7]} t1={c[8]} at={[0.5, 0.62]} b={1.10}>{cap(1560)}</Shot>],
    [c[8], <Shot key="8" dir={D + 'maa'} n={66} T={T} t0={c[8]} t1={c[9]} at={[0.5, 0.6]} b={1.06}>{cap(1560)}</Shot>],
    [c[9], <Shot key="9" dir={D + 'oma'} n={76} T={T} t0={c[9]} t1={cE} at={[0.5, 0.45]} b={1.07}>{cap(1560)}</Shot>],
    [cE, <Bye key="e" tl={tl} T={T} dir={D + 'loppu'} n={38} top={110} src="Lähteet: Wikipedia, Live Science. Kuva tuohesta: Wikimedia Commons" />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
