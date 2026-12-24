// Episode 12, Herättäjä: the people who were paid to wake others up. Puppets in a miniature street, our own 3D (workshop/f12.py). The pennies are photographs of real ones (The Met, CC0).
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {P} from '../lib';
import {springT} from '../reel/anim';
import {Cap, ETL, Seq, wordT} from './Episodes';
import {Bye, Shot, Word} from './puppet';
const D = 'ep12assets/';
export const Ep12: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3), cE = tl.end, cap = (y = 1450) => <Cap tl={tl} T={T} y={y} />; const pane = c[5] + 38 / 12;
  const scenes: [number, React.ReactNode][] = [
    [0, <Shot key="0" dir={D + 'koputus'} n={55} T={T} t0={0} t1={c[1]} at={[0.62, 0.36]} b={1.10}>{cap()}</Shot>],
    [c[1], <Shot key="1" dir={D + 'ammatti'} n={53} T={T} t0={c[1]} t1={c[2]} at={[0.5, 0.62]} b={1.07}><Word k={springT(T - w(1, 'herättäjä') + 0.05, 0.5, 12)} text="HERÄTTÄJÄ" />{cap()}</Shot>],
    [c[2], <Shot key="2" dir={D + 'kulku'} n={57} T={T} t0={c[2]} t1={c[3]} at={[0.45, 0.6]} b={1.05}>{cap()}</Shot>],
    [c[3], <Shot key="3" dir={D + 'ikkuna'} n={52} T={T} t0={c[3]} t1={c[4]} at={[0.52, 0.48]} a={1.02} b={1.16}>{cap()}</Shot>],
    [c[4], <Shot key="4" dir={D + 'kolikot'} n={33} T={T} t0={c[4]} t1={c[5]} at={[0.5, 0.42]} a={1.0} b={1.07}>{cap()}</Shot>],
    [c[5], <Shot key="5" dir={D + 'putki'} n={39} T={T} t0={c[5]} t1={pane} at={[0.6, 0.45]} b={1.08}>{cap()}</Shot>],
    [pane, <Shot key="5b" dir={D + 'herneikkuna'} n={29} T={T} t0={pane} t1={c[6]} at={[0.52, 0.48]} a={1.10} b={1.18}>{cap()}</Shot>],
    [c[6], <Shot key="6" dir={D + 'kuka'} n={32} T={T} t0={c[6]} t1={c[7]} at={[0.5, 0.5]} b={1.05}>{cap(1560)}</Shot>],
    [c[7], <Shot key="7" dir={D + 'uni'} n={51} T={T} t0={c[7]} t1={c[8]} at={[0.5, 0.42]} a={1.06} b={1.20}>{cap(1480)}</Shot>],
    [c[8], <Shot key="8" dir={D + 'tv'} n={75} T={T} t0={c[8]} t1={c[9]} at={[0.62, 0.36]} b={1.09}><Word k={springT(T - w(8, '1970') + 0.05, 0.5, 12)} text="1970" size={230} color="#fff" y={250} />{cap()}</Shot>],
    [c[9], <Shot key="9" dir={D + 'puhelin'} n={47} T={T} t0={c[9]} t1={cE} at={[0.56, 0.36]} a={1.06} b={1.24}>{cap(1480)}</Shot>],
    [cE, <Bye key="e" tl={tl} T={T} dir={D + 'loppu'} n={38} src="Lähteet: Snopes, Atlas Obscura, Journal of Victorian Culture. Kolikot: The Met" />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
