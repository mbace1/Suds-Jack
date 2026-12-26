// Episode 4, Verkko (net): one of the oldest fishing nets in the world, found under a field in Karelia. Verkko is also the Finnish word for the web.
// Two moving pictures of its own: the fall through time, drawn to scale (one pixel is two years), and the net that is tied knot by knot and lights up as the web.
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {P} from '../lib';
import {Paper} from '../reel/Reel';
import {lerp, seg, springT, clamp01, inOutCubic, inOutSine} from '../reel/anim';
import {Cap, ETL, GizaSlit, Seq, dispFont, wordT} from './Episodes';
import {Label, Pic} from './kit';
import {Goodbye, Shot} from './puppet';
const D = 'ep04s/', A = 'ep4assets/', DEEP = '#06302f';
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** a find lying on the paper: the photograph's own white goes into the paper */
const Find: React.FC<{T: number; t0: number; src: string; w: number; h: number; y: number; width: number; rot?: number; z?: number}> = ({T, t0, src, w, h, y, width, rot = 0, z = 0.05}) => { const k = springT(T - t0, 0.6, 11), s = (0.86 + 0.14 * k) * (1 + z * clamp01((T - t0) / 4));
  return <Img src={staticFile(A + src)} style={{position: 'absolute', left: 540 - width / 2, top: y, width, height: (width * h) / w, mixBlendMode: 'multiply', opacity: clamp01(k * 1.4), transform: `scale(${s}) rotate(${rot}deg)`}} />; };
const Count: React.FC<{n: number; word: string; k: number; x: number; light?: boolean}> = ({n, word, k, x, light}) => <div style={{position: 'absolute', top: 300, left: x, width: 420, textAlign: 'center', transform: `scale(${k})`, fontFamily: dispFont('fi'), color: light ? '#fff' : P.ink, WebkitTextStroke: light ? `12px ${P.ink}` : undefined, paintOrder: 'stroke fill'}}><div style={{fontSize: 250, lineHeight: 0.95}}>{n}</div><div style={{fontSize: 62, color: light ? P.gold : P.terracotta}}>{word}</div></div>;
/** falling down through the ground, and through time. To scale: 0,5 px is a year, and the net lies a long way under everything else */
const Fall: React.FC<{T: number; t0: number; pyr: number; whl: number; end: number}> = ({T, t0, pyr, whl, end}) => {
  const Y = (year: number) => 760 + (1913 - year) * 0.62, bot = Y(-8300), at = (y: number) => y - 900;
  const cam = T < pyr ? lerp(0, at(Y(-2600)), inOutCubic(seg(T, t0 + 0.35, pyr))) : T < whl ? lerp(at(Y(-2600)), at(Y(-3500)), inOutCubic(seg(T, pyr + 0.1, whl))) : lerp(at(Y(-3500)), at(bot), inOutCubic(seg(T, whl + 0.35, end - 0.62)));
  const bands = [[760, '#6b4a2e'], [1500, '#5a3f2b'], [2300, '#6f5236'], [3400, '#57463a'], [4700, '#454a47'], [5900, '#33464a'], [6700, '#213b40']] as [number, string][];
  const wave = (y: number, k: number) => `M-20 ${y} ${Array.from({length: 13}, (_, i) => `L${i * 92} ${y + 22 * Math.sin(i * 1.3 + k) + 13 * Math.sin(i * 2.9 + k * 2)}`).join(' ')} V9000 H-20 Z`;
  const year = Math.round(1913 - (cam + 900 - 760) / 0.62), mark = (y: number, l: string, d: string, t: number) => { const k = springT(T - t, 0.5, 12); return <g transform={`translate(150 ${Y(y)}) scale(${Math.max(0.001, k)})`}><circle r="17" fill={P.gold} stroke={P.ink} strokeWidth="6" /><text x="48" y="20" fontSize="76" fontFamily={dispFont('fi')} fill="#fff" stroke={P.ink} strokeWidth="9" paintOrder="stroke">{l}</text><text x="50" y="76" fontSize="42" fontFamily={dispFont('fi')} fill={P.gold}>{d}</text></g>; };
  return <AbsoluteFill style={{background: '#bcd3d6', overflow: 'hidden'}}><svg width="1080" height="1920" style={{position: 'absolute'}}><g transform={`translate(0 ${-Math.max(0, cam)})`}>
    {bands.map(([y, c], i) => <path key={i} d={wave(y, i)} fill={c} />)}
    {Array.from({length: 46}, (_, i) => <path key={i} d={`M${i * 25 - 20} 772 q${6 + 8 * Math.sin(i + T * 1.4)} -46 ${10 + 10 * Math.sin(i * 2.1)} -${70 + 40 * rnd(i)}`} stroke="#4d7a3a" strokeWidth="9" fill="none" strokeLinecap="round" />)}
    {Array.from({length: 74}, (_, i) => { const y = 900 + rnd(i) * 5900, r = 10 + rnd(i + 90) * 34; return <ellipse key={i} cx={rnd(i + 40) * 1080} cy={y} rx={r * 1.35} ry={r} fill={i % 3 ? '#00000022' : '#ffffff1a'} transform={`rotate(${rnd(i + 7) * 60 - 30} ${rnd(i + 40) * 1080} ${y})`} />; })}
    <line x1="150" x2="150" y1="760" y2={Math.min(bot, Math.max(760, cam + 900))} stroke={P.gold} strokeWidth="9" strokeDasharray="2 26" strokeLinecap="round" />
    {mark(-2600, 'pyramidit', 'noin 2600 eaa.', pyr - 0.12)}{mark(-3500, 'pyörä', 'noin 3500 eaa.', whl - 0.12)}{mark(-8300, 'verkko', 'noin 8300 eaa.', end - 0.8)}
  </g></svg><AbsoluteFill style={{background: 'linear-gradient(#0000 60%, #0007)'}} />
    <div style={{position: 'absolute', top: 1290, left: 48, right: 150, textAlign: 'center', fontFamily: dispFont('fi'), fontSize: 120, color: '#fff', WebkitTextStroke: `10px ${P.ink}`, paintOrder: 'stroke fill'}}>{year > 0 ? year : `${-year} eaa.`}</div></AbsoluteFill>; };
/** the net: p rows are tied (0..1). web = 0 is cord, web = 1 is light, with messages running along the threads */
const Net: React.FC<{T: number; p: number; web: number}> = ({T, p, web}) => {
  const C = 9, R = 17, dx = 150, dy = 118, pt = (i: number, j: number) => { const x = -60 + i * dx + (j % 2 ? dx / 2 : 0), y = 120 + j * dy, s = 1 - 0.75 * web; return [x + s * 15 * Math.sin(T * 1.25 + j * 0.5 + i * 0.3), y + s * (11 * Math.sin(T * 0.9 + i * 0.9) + 20 * Math.sin((x / 1080) * Math.PI) * (j / R))]; };
  const n = p * C * R, E: [number[], number[], number][] = []; for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) for (const d of j % 2 ? [0, 1] : [-1, 0]) { const a = i + d; if (a < 0 || a >= C || j + 1 >= R) continue; E.push([pt(i, j), pt(a, j + 1), (j + 1) * C + a]); }
  const cord = web > 0.02 ? `rgb(${lerp(214, 120, web)},${lerp(180, 235, web)},${lerp(120, 210, web)})` : '#d6b478';
  return <svg width="1080" height="1920" style={{position: 'absolute'}}>
    {E.map(([a, b, k], q) => { const o = clamp01(n - k + 1); if (o <= 0) return null; const x = lerp(a[0], b[0], o), y = lerp(a[1], b[1], o); return <g key={q}><line x1={a[0]} y1={a[1]} x2={x} y2={y} stroke="#0006" strokeWidth={lerp(15, 0, web)} /><line x1={a[0]} y1={a[1]} x2={x} y2={y} stroke={cord} strokeWidth={lerp(9, 3, web)} strokeLinecap="round" />{web < 0.6 && <line x1={a[0]} y1={a[1]} x2={x} y2={y} stroke="#7d5f33" strokeWidth="9" strokeDasharray="3 9" opacity={0.55 * (1 - web / 0.6)} />}</g>; })}
    {web > 0.4 && E.map(([a, b], q) => { if (rnd(q) > 0.42) return null; const u = (T * (0.7 + rnd(q + 9)) + rnd(q + 3)) % 1, v = rnd(q + 5) > 0.5 ? u : 1 - u; return <circle key={q} cx={lerp(a[0], b[0], v)} cy={lerp(a[1], b[1], v)} r="7" fill="#fff" opacity={(web - 0.4) / 0.6} />; })}
    {Array.from({length: C * R}, (_, k) => { const s = springT((n - k) / 7, 0.45, 12); if (n < k) return null; const [x, y] = pt(k % C, Math.floor(k / C)), r = lerp(15, 11 + 4 * Math.sin(T * 3 + k), web); return <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>{web > 0.05 && <circle r={r * 3.2} fill="#7bf0d6" opacity={0.16 * web} />}<circle r={r} fill={cord} stroke={web < 0.5 ? '#5d4522' : 'none'} strokeWidth="4" /></g>; })}
  </svg>; };
/** water rising over the picture */
const Water: React.FC<{T: number; k: number}> = ({T, k}) => { const y = lerp(1990, -120, k), line = (o: number, a: number) => `M-20 ${y + o} ${Array.from({length: 28}, (_, i) => `L${i * 42} ${y + o + a * Math.sin(i * 0.55 + T * 2.6 + o) + a * 0.5 * Math.sin(i * 1.21 - T * 1.9)}`).join(' ')} V2000 H-20 Z`; if (k <= 0) return null;
  return <svg width="1080" height="1920" style={{position: 'absolute'}}><path d={line(-26, 15)} fill="#5fb7b0" opacity=".45" /><path d={line(0, 17)} fill="#0d5b5a" opacity=".66" /><path d={line(230, 20)} fill="#073f42" opacity=".45" />{Array.from({length: 16}, (_, i) => { const v = (T * (0.10 + 0.1 * rnd(i)) + rnd(i + 4)) % 1, by = 1960 - v * 2000; return by > y + 60 ? <circle key={i} cx={rnd(i + 20) * 1080 + 16 * Math.sin(T * 2 + i)} cy={by} r={5 + 10 * rnd(i + 8)} fill="none" stroke="#c8fff4" strokeWidth="3" opacity=".5" /> : null; })}</svg>; };
export const Ep4: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), w = (s: number, q: string) => wordT(tl, s, q), c = S.map((s) => s - 0.3);
  const dug = w(2, 'tulivat') - 0.35, n31 = w(3, 'kolmekym'), n18 = w(3, 'kahdeksan'), hole = w(3, 'reikä'), pyr = w(6, 'pyramidit'), whl = w(6, 'pyörä'), boat = w(9, 'ehkä') - 0.3, under = w(9, 'silloin') - 0.2, knots = w(10, 'solmuja') - 0.4, c7 = w(7, 'pajusta') - 0.1, cE = tl.end, cap = (y = 1430) => <Cap tl={tl} T={T} y={y} />;
  const count = (t: number, t0: number, n: number) => Math.round(n * inOutSine(clamp01((t - t0) / 0.75)));
  const scenes: [number, React.ReactNode][] = [
    [0, <Pic key="0" src={A + 'farm.jpg'} w={1280} h={806} a={[0.18, 0.5, 1.0]} b={[0.33, 0.52, 1.10]} k={seg(T, 0, c[1])} under={<GizaSlit T={T} empty />} toko={{dir: D + 'rako', T, t0: 0.95, u: 0.235, v: 0.80, s: 0.66}}><Label T={T} t0={2.6} text="Eero Järnefelt: Isäntä ja rengit, 1893" />{cap(1600)}</Pic>],
    [c[1], <Shot key="1" dir={D + 'lapio'} T={T} t0={c[1]} t1={c[2]} at={[0.55, 0.7]} b={1.06}>{cap(1560)}</Shot>],
    [c[2], <AbsoluteFill key="2a"><Paper /><Find T={T} t0={c[2] + 0.05} src="bones_c.jpg" w={781} h={546} y={560} width={940} rot={-2} /><Label T={T} t0={c[2]} text="Oikeat löydöt: luuta ja kiveä, Antrea 1913–14" />{cap()}</AbsoluteFill>],
    [dug, <Pic key="2" src={A + 'dig.jpg'} w={1623} h={1016} a={[0.3, 0.5, 1.0]} b={[0.6, 0.55, 1.12]} k={seg(T, dug, c[3])}><Label T={T} t0={dug} text="Kaivaus 1914. Kuva: Sakari Pälsi" />{cap()}</Pic>],
    [c[3], <Pic key="3" src={A + 'dig.jpg'} w={1623} h={1016} a={[0.46, 0.66, 1.2]} b={[0.445, 0.68, 1.6]} k={seg(T, c[3], n18)}><Count n={count(T, n31, 31)} word="kiveä" k={springT(T - n31, 0.5, 12)} x={330} light />{cap()}</Pic>],
    [n18 - 0.25, <AbsoluteFill key="3b"><Paper /><Count n={count(T, n18, 18)} word="kaarnanpalaa" k={springT(T - n18, 0.5, 12)} x={330} /><Find T={T} t0={n18 + 0.1} src="floats_c.jpg" w={1556} h={1161} y={690} width={930} />{T > hole && <svg width="1080" height="1920" style={{position: 'absolute'}}>{[[192, 764], [432, 794], [677, 789], [942, 809]].map(([x, y], i) => { const k = springT(T - hole - i * 0.09, 0.45, 13), z = 1 + 0.05 * clamp01((T - n18 - 0.1) / 4); return <circle key={i} cx={540 + (x - 540) * z} cy={1037 + (y - 1037) * z} r={46 * k} fill="none" stroke={P.terracotta} strokeWidth="11" />; })}</svg>}{cap()}</AbsoluteFill>],
    [c[4], <Pic key="4" src={A + 'floats.jpg'} w={1556} h={1161} a={[0.12, 0.45, 1.12]} b={[0.16, 0.4, 1.2]} k={seg(T, c[4], c[5])} under={<AbsoluteFill style={{background: P.sand, mixBlendMode: 'multiply'}} />} toko={{dir: D + 'ihme', T, t0: c[4] - 0.2, u: 0.275, v: 0.80, s: 0.62}}>{cap(1500)}</Pic>],
    [c[5], <AbsoluteFill key="5"><Paper /><Find T={T} t0={c[5] + 0.12} src="antrea_c.jpg" w={1280} h={1991} y={260} width={760} z={0.09} /><Label T={T} t0={c[5]} text="Antrean verkko, solmut noin 8300 eaa." />{cap(1470)}</AbsoluteFill>],
    [c[6], <AbsoluteFill key="6"><Fall T={T} t0={c[6]} pyr={pyr} whl={whl} end={c7} />{cap(1500)}</AbsoluteFill>],
    [c7, <AbsoluteFill key="7" style={{background: `radial-gradient(circle at 50% 30%, #0f5753, ${DEEP} 75%)`}}><Net T={T} p={0.03 + 0.97 * inOutSine(seg(T, c7 + 0.2, c[8] - 0.3))} web={0} />{cap()}</AbsoluteFill>],
    [c[8], <Pic key="8" src={A + 'farm.jpg'} w={1280} h={806} a={[0.62, 0.5, 1.12]} b={[0.56, 0.5, 1.04]} k={seg(T, c[8], boat)} toko={{dir: D + 'uinti', T, t0: c[8] - 0.2, u: 0.50, v: 0.60, s: 0.66}}><Water T={T} k={inOutSine(seg(T, under, boat - 0.35))} />{cap()}</Pic>],
    [boat, <AbsoluteFill key="9" style={{overflow: 'hidden'}}><AbsoluteFill style={{transform: `rotate(${3.4 * Math.sin((T - boat) * 2.7) + 5 * inOutCubic(seg(T, boat + 1.3, c[10]))}deg) scale(1.2)`}}><Pic src={A + 'vene.jpg'} w={1280} h={1676} a={[0.6, 0.55, 1.02]} b={[0.62, 0.62, 1.2]} k={seg(T, boat, c[10])} /></AbsoluteFill><Label T={T} t0={boat} text="Eero Järnefelt: Savolaisvene, 1888" />{cap()}</AbsoluteFill>],
    [c[10], <Pic key="10" src={A + 'boys.jpg'} w={1280} h={973} a={[0.62, 0.5, 1.0]} b={[0.74, 0.62, 1.22]} k={seg(T, c[10], knots)}><Label T={T} t0={c[10]} text="Eero Järnefelt: Kalastavia poikia" dur={1.8} />{cap()}</Pic>],
    [knots, <Pic key="10b" src={A + 'float.jpg'} w={1080} h={1920} a={[0.5, 0.45, 1.02]} b={[0.5, 0.48, 1.13]} k={seg(T, knots, c[11])}>{cap(1500)}</Pic>],
    [c[11], <Shot key="11" dir={D + 'riippu'} T={T} t0={c[11]} t1={cE} at={[0.5, 0.5]} b={1.05}>{cap(1500)}</Shot>],
    [cE, <Shot key="e" dir={D + 'riippu'} T={T} t0={c[11]} t1={cE} at={[0.5, 0.5]} b={1.05}><Goodbye tl={tl} T={T} src="Lähteet: Carpelan 2008, Miettinen ym. 2008" /></Shot>],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
