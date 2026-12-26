// Episode 2, Jääkauden jalanjäljet (footprints of the ice age), remade 26 Dec 2026: he hops in the children's own prints, jumps in the sloth's puddle and in one of today (workshop/g02.py).
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {P} from '../lib';
import {seg, springT} from '../reel/anim';
import {Cap, ETL, Seq, dispFont, wordT} from './Episodes';
import {Label, Pic} from './kit';
import {Goodbye, Shot} from './puppet';
const D = 'ep02s/', A = 'ep2assets/';
type V3 = [number, number, number];
const Age: React.FC<{k: number}> = ({k}) => k < 0.02 ? null : <div style={{position: 'absolute', top: 270, left: 0, right: 0, textAlign: 'center', transform: `scale(${k})`, fontFamily: dispFont('fi'), color: '#fff', WebkitTextStroke: `14px ${P.ink}`, paintOrder: 'stroke fill'}}><div style={{fontSize: 118, lineHeight: 1}}>21 000–23 000</div><div style={{fontSize: 70, color: P.gold}}>vuotta vanhoja</div></div>;
export const Jalanjaljet: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3), cE = tl.end, cap = (y = 1430) => <Cap tl={tl} T={T} y={y} />;
  const ice = w(2, 'mutta') - 0.15, sloth = w(3, 'jättiläis') - 0.2, seed = w(8, 'ja') - 0.15;
  const scenes: [number, React.ReactNode][] = [
    [0, <Shot key="0" dir={D + 'jalki'} T={T} t0={0} t1={c[1]} at={[0.45, 0.6]} b={1.07}>{cap(1650)}</Shot>],
    [c[1], <Pic key="1" src={A + 'dyynit.jpg'} {...DU} k={seg(T, c[1], ice)}><Label T={T} t0={c[1]} text="White Sands, New Mexico, Yhdysvallat" />{cap(1500)}</Pic>],
    [ice, <Pic key="2" src={A + 'jarvi.jpg'} {...SH} k={seg(T, ice, c[3])}><Label T={T} t0={ice} text={JL} />{cap(1500)}</Pic>],
    [c[3], <Pic key="2b" src={A + 'mammutti.jpg'} {...MA} k={seg(T, c[3], sloth)}><Label T={T} t0={c[3]} text="Charles R. Knight: Mammutti, 1909" dur={1.5} />{cap(1500)}</Pic>],
    [sloth, <Pic key="3" src={A + 'laiskiaiset.jpg'} {...SL} k={seg(T, sloth, c[4])}><Label T={T} t0={sloth} text="B. Waterhouse Hawkins: Jättiläislaiskiaisia" dur={1.5} />{cap(1500)}</Pic>],
    [c[4], <Pic key="4" src={D + 'lapset/000.jpg'} {...PR} k={seg(T, c[4], c[5])}>{cap(1500)}</Pic>],
    [c[5], <Shot key="5" dir={D + 'latakko'} T={T} t0={c[5]} t1={c[6]} at={[0.5, 0.6]} b={1.08}>{cap(1650)}</Shot>],
    [c[6], <Pic key="6" src={D + 'polku/000.jpg'} {...PO} k={seg(T, c[6], c[7])}>{cap(1500)}</Pic>],
    [c[7], <Shot key="7" dir={D + 'siemen'} T={T} t0={c[7]} t1={seed} at={[0.55, 0.55]} b={1.14}>{cap(1620)}</Shot>],
    [seed, <Shot key="8" dir={D + 'itse'} T={T} t0={seed} t1={c[9]} at={[0.5, 0.55]} b={1.12}><Age k={springT(T - w(8, 'ikä'), 0.5, 12)} />{cap(1560)}</Shot>],
    [c[9], <Pic key="9" src={A + 'dyynit.jpg'} {...KA} k={seg(T, c[9], c[10])} toko={{dir: D + 'epaily', T, t0: c[9] - 0.2, ...KT}}>{cap(330)}</Pic>],
    [c[10], <Shot key="10" dir={D + 'hyppy'} T={T} t0={c[10]} t1={cE} at={[0.5, 0.6]} b={1.05}>{cap(1640)}</Shot>],
    [cE, <Shot key="e" dir={D + 'hyppy'} T={T} t0={c[10]} t1={cE} at={[0.5, 0.6]} b={1.05}><Goodbye tl={tl} T={T} src="Lähteet: Bennett 2021, Pigati 2023, NPS" /></Shot>],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
type PV = {w: number; h: number; a: V3; b: V3};
const J = {w: 3840, h: 2160}, DU: PV = {w: 1920, h: 2560, a: [0.5, 0.45, 1.0], b: [0.5, 0.52, 1.12]}, SH: PV = {...J, a: [0.60, 0.5, 1.0], b: [0.42, 0.62, 1.14]}, MA: PV = {w: 1920, h: 1272, a: [0.30, 0.5, 1.0], b: [0.46, 0.45, 1.12]}, SL: PV = {w: 1920, h: 963, a: [0.42, 0.5, 1.0], b: [0.62, 0.42, 1.14]}, PR: PV = {w: 1080, h: 1920, a: [0.5, 0.42, 1.02], b: [0.45, 0.62, 1.22]}, PO: PV = {w: 1080, h: 1920, a: [0.5, 0.35, 1.18], b: [0.5, 0.62, 1.10]}, KT = {u: 0.255, v: 0.745, s: 0.62, soft: true};
const KA: PV = {w: 1920, h: 2560, a: [0.34, 0.5, 1.0], b: [0.30, 0.56, 1.12]}, JL = 'Järvi jääkaudella. Kansallispuiston maalaus (NPS)';
