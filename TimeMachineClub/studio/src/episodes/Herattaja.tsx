// Episode 12, Herättäjä: the people who were paid to wake others up. Puppets in a miniature street, our own 3D (workshop/g12.py). The pennies are photographs of real ones (The Met, CC0).
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {P} from '../lib';
import {springT} from '../reel/anim';
import {Cap, ETL, Seq, wordT} from './Episodes';
import {Bye, Shot, Word} from './puppet';
const D = 'ep12s/';
export const Ep12: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3), cE = tl.end, cap = (y = 1450) => <Cap tl={tl} T={T} y={y} />; const pane = w(5, 'ikkunoihin') + 0.5, show = w(5, 'putkella') - 0.18;
  const scenes: [number, React.ReactNode][] = [
    [0, <Shot key="0" dir={D + 'koputus'} T={T} t0={0} t1={c[1]} at={[0.62, 0.36]} b={1.10}>{cap()}</Shot>],
    [c[1], <Shot key="1" dir={D + 'ammatti'} T={T} t0={c[1]} t1={c[2]} at={[0.5, 0.62]} b={1.07}><Word k={springT(T - w(1, 'herättäjä') + 0.05, 0.5, 12)} text="HERÄTTÄJÄ" />{cap()}</Shot>],
    [c[2], <Shot key="2" dir={D + 'kulku'} T={T} t0={c[2]} t1={c[3]} at={[0.45, 0.6]} b={1.05}>{cap()}</Shot>],
    [c[3], <Shot key="3" dir={D + 'ikkuna'} T={T} t0={c[3]} t1={c[4]} at={[0.52, 0.48]} a={1.02} b={1.16}>{cap()}</Shot>],
    [c[4], <Shot key="4" dir={D + 'kolikot'} T={T} t0={c[4]} t1={c[5]} at={[0.5, 0.42]} a={1.0} b={1.07}>{cap()}</Shot>],
    [c[5], <Shot key="5" dir={D + 'putki'} T={T} t0={c[5]} t1={pane} at={[0.6, 0.45]} b={1.08}>{cap()}</Shot>],
    [pane, <Shot key="5b" dir={D + 'herneikkuna'} T={T} t0={pane} t1={show} at={[0.52, 0.48]} a={1.10} b={1.18}>{cap()}</Shot>],
    [show, <Shot key="5c" dir={D + 'putki2'} T={T} t0={show} t1={c[6]} at={[0.5, 0.45]} a={1.04} b={1.10}>{cap()}</Shot>],
    [c[6], <Shot key="6" dir={D + 'kuka'} T={T} t0={c[6]} t1={c[7]} at={[0.5, 0.5]} b={1.05}>{cap(1560)}</Shot>],
    [c[7], <Shot key="7" dir={D + 'uni'} T={T} t0={c[7]} t1={c[8]} at={[0.62, 0.40]} a={1.0} b={1.12}>{cap(1480)}</Shot>],
    [c[8], <Shot key="8" dir={D + 'tv'} T={T} t0={c[8]} t1={c[9]} at={[0.62, 0.36]} b={1.09}><Word k={springT(T - w(8, '1970') + 0.05, 0.5, 12)} text="1970" size={230} color="#fff" y={250} />{cap()}</Shot>],
    [c[9], <Shot key="9" dir={D + 'puhelin'} T={T} t0={c[9]} t1={cE} at={[0.90, 0.32]} a={1.02} b={1.22}>{cap(1480)}</Shot>],
    [cE, <Bye key="e" tl={tl} T={T} dir={D + 'loppu'} src="Lähteet: Snopes, Atlas Obscura, Journal of Victorian Culture. Kolikot: The Met" />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
