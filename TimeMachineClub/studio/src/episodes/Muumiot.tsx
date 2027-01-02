// Episode 1, Muumiot (mummies), remade 26 Dec 2026: real pictures, and the new Toko (workshop/g01.py) in them and in his own two scenes: the natron and the linen.
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {P} from '../lib';
import {clamp01, inOutSine, lerp, seg, springT} from '../reel/anim';
import {Cap, EndCard, ETL, GizaSlit, Seq, dispFont, wordT} from './Episodes';
import {Label, Pic} from './kit';
import {Shot} from './puppet';
const D = 'ep01s/', A = 'ep1assets/';
type V3 = [number, number, number];
/** where a point of a picture is on the screen, the same sums as Pic */
const at = (u: number, v: number, w: number, h: number, a: V3, b: V3, k: number) => { const e = inOutSine(clamp01(k)), cx = lerp(a[0], b[0], e), cy = lerp(a[1], b[1], e), H = 1920 * lerp(a[2], b[2], e), W = (H * w) / h; return [Math.min(0, Math.max(1080 - W, 540 - cx * W)) + u * W, Math.min(0, Math.max(1920 - H, 960 - cy * H)) + v * H, H]; };
/** the painted eyes of the coffin shut for a moment. shut: 0..1 */
const Lids: React.FC<{shut: [number, number]; a: V3; b: V3; k: number}> = ({shut, a, b, k}) => <svg width="1080" height="1920" style={{position: 'absolute'}}>{([[0.4527, 0.5135, 13], [0.5085, 0.5365, 13]] as V3[]).map(([u, v, r], i) => { const q = shut[i]; if (q < 0.02) return null; const [x, y, H] = at(u, v, 3840, 2833, a, b, k), W = H * 0.0262, h = H * 0.0195, top = -h * 1.25, low = lerp(-h * 1.05, h * 0.72, q);
  return <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><path d={`M${-W * 1.02} ${-h * 0.05} Q0 ${top * 1.5} ${W * 1.02} ${h * 0.05} Q0 ${low * 1.75} ${-W * 1.02} ${-h * 0.05} Z`} fill="#b48a62" /><path d={`M${-W * 1.06} ${-h * 0.05} Q0 ${low * 1.75} ${W * 1.06} ${h * 0.05}`} fill="none" stroke="#26201b" strokeWidth={h * 0.24} strokeLinecap="round" /></g>; })}</svg>;
export const Days: React.FC<{n: number; word: string; k: number}> = ({n, word, k}) => k < 0.02 ? null : <div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', transform: `scale(${k})`, fontFamily: dispFont('fi'), color: '#fff', WebkitTextStroke: `14px ${P.ink}`, paintOrder: 'stroke fill'}}><div style={{fontSize: 290, lineHeight: 0.92}}>{n}</div><div style={{fontSize: 78, color: P.gold}}>{n === 1 ? 'päivä' : word}</div></div>;
export const Muumiot: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3), cE = tl.end, cap = (y = 1430) => <Cap tl={tl} T={T} y={y} />;
  const f0 = w(3, '40') - 0.1, hand = w(7, 'sormi') + 0.1, wink = w(9, 'nähdä') + 0.1, sh = (t0: number) => clamp01(seg(T, t0, t0 + 0.09)) * (1 - clamp01(seg(T, t0 + 0.24, t0 + 0.38))), zK = lerp(1, 1.05, inOutSine(seg(T, c[6], c[7]))) + 0.42 * inOutSine(seg(T, hand - 0.25, hand + 0.75));
  const kA: V3 = [0.49, 0.62, 2.05], kB: V3 = [0.485, 0.605, 2.2], kk = seg(T, c[9], c[10]);
  const scenes: [number, React.ReactNode][] = [
    [0, <Pic key="0" src={A + 'sphinx.jpg'} w={1920} h={1219} a={[0.445, 0.5, 1.0]} b={[0.475, 0.5, 1.1]} k={seg(T, 0, c[1])} under={<GizaSlit T={T} empty />} toko={{dir: D + 'rako', T, t0: 0.95, u: 0.43, v: 0.875, s: 0.56, tone: 'sepia(.10) brightness(.97)'}}><Label T={T} t0={2.1} text="David Roberts: Gizan sfinksi, 1839" />{cap(430)}</Pic>],
    [c[1], <Pic key="1" src={A + 'papyrus.jpg'} w={1920} h={873} a={[0.132, 0.55, 1.12]} b={[0.108, 0.60, 1.40]} k={seg(T, c[1], c[2])}><Label T={T} t0={c[1]} text="Hunefer ja Anubis, noin 1275 eaa. British Museum" />{cap(1560)}</Pic>],
    [c[2], <Shot key="2" dir={D + 'suola'} T={T} t0={c[2]} t1={c[4]} at={[0.5, 0.52]} b={1.10}><Days n={Math.max(1, Math.round(40 * inOutSine(clamp01((T - f0) / 1.5))))} word="päivää" k={springT(T - f0, 0.5, 12)} />{cap(1600)}</Shot>],
    [c[4], <Pic key="4" src={A + 'purkki.jpg'} w={JAR[0]} h={JAR[1]} a={JA} b={JB} k={seg(T, c[4], c[5])} toko={{dir: D + 'purkki', T, t0: c[4] - 0.2, ...JT}}><Label T={T} t0={c[4]} text={JARL} />{cap(1120)}</Pic>],
    [c[5], <Pic key="5" src={A + 'papyrus.jpg'} w={1920} h={873} a={[0.190, 0.62, 1.22]} b={[0.195, 0.66, 1.42]} k={seg(T, c[5], c[6])} toko={{dir: D + 'sydan', T, t0: c[5] - 0.2, u: 0.197, v: 0.860, s: 0.50, tone: 'sepia(.10) brightness(.96)'}}><Label T={T} t0={c[5]} text="Sydän punnitaan: vaaka Huneferin kuolleiden kirjasta" />{cap(330)}</Pic>],
    [c[6], <Shot key="6" dir={D + 'kaare'} T={T} t0={c[6]} t1={c[8]} at={[0.66, 0.44]} a={zK} b={zK}>{cap(1620)}</Shot>],
    [c[8], <Pic key="8" src={A + 'silma.jpg'} w={EYE[0]} h={EYE[1]} a={EA} b={EB} k={seg(T, c[8], c[9])}><Label T={T} t0={c[8]} text={EYEL} />{cap(1560)}</Pic>],
    [c[9], <Pic key="9" src={A + 'arkku2.jpg'} w={3840} h={2833} a={kA} b={kB} k={kk} under={<Lids shut={[sh(wink), sh(wink)]} a={kA} b={kB} k={kk} />} toko={{dir: D + 'arkku', T, t0: c[9] - 0.2, u: 0.50, v: 0.848, s: 0.50, tone: 'brightness(.93)'}}><Label T={T} t0={c[9]} text="Khnumnakhtin arkku, noin 1800 eaa. The Met" />{cap(300)}</Pic>],
    [c[10], <Pic key="10" src={A + 'arkku.jpg'} w={1280} h={1024} a={[0.60, 0.52, 1.02]} b={[0.52, 0.48, 1.16]} k={seg(T, c[10], cE)}>{cap(1500)}</Pic>],
    [cE, <EndCard key="e" tl={tl} T={T} src="Lähteet: Smithsonian · British Museum · The Met" />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
const JAR: [number, number] = [1920, 2879], JA: V3 = [0.655, 0.5, 1.0], JB: V3 = [0.67, 0.52, 1.07], JT = {u: 0.80, v: 0.925, s: 0.58}, JARL = 'Kanooppiastia: Kayn ruukku. The Met';
const EYE: [number, number] = [1920, 2560], EA: V3 = [0.50, 0.56, 1.0], EB: V3 = [0.52, 0.56, 1.14], EYEL = 'Oikea amuletti: Horuksen silmä. The Met';
