// Time Machine Club / Aikakoneklubi episodes 1 and 2 (review cuts). Scenes are keyed to the narration timeline (public/<id>/timeline.json from
// pipeline/ep_prep.py). Kid Toko: 3D toon body + flat face billboard (Blue #1149A6, white traced face), brief beats only, approved faces only.
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Audio, Video} from '@remotion/media';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadLilita as loadLilita} from '../fonts';
import {loadAtk as loadAtk} from '../fonts';
import {continueRender, delayRender} from 'remotion';
import {P, SAFE} from '../lib';
import {Expr} from '../Toko';
import {KidOverlay, TempleScene, R3, ow, blink3} from '../reel/Reel3D';
import {Cover, Paper, Wipe} from '../reel/Reel';
import {rigArrive, rigPoint, rigCoffin, rigJar, hop3, base, lag, GROUND, COFFIN_UP} from '../reel/ReelV2';
import puppetN from './puppetN.json';
import {sk, imp, lerp, seg, springT, clamp01, inOutCubic} from '../reel/anim';
const PN = puppetN as Record<string, number>;
const {fontFamily: DISPLAY} = loadLilita(); const {fontFamily: BODY} = loadAtk();
const JP_FONT = '"Noto Sans CJK JP", "Noto Sans JP", sans-serif';
export const dispFont = (lang: string) => (lang === 'ja' ? JP_FONT : DISPLAY);
export const bodyFont = (lang: string) => (lang === 'ja' ? JP_FONT : BODY);
export type ETL = {id: string; lang: 'en' | 'fi' | 'ja'; sentences: {i: number; s: number; e: number}[]; words: {w: string; s: number; e: number; sent: number; hl: boolean}[]; end: number; total: number; frames: number};
export const wordT = (tl: ETL, sent: number, starts: string) => { const w = tl.words.find((x) => x.sent === sent && x.w.toLowerCase().startsWith(starts.toLowerCase())); return w ? w.s : tl.sentences[sent].s + 0.5; };
export const Cap: React.FC<{tl: ETL; T: number; y: number}> = ({tl, T, y}) => {
  const w = tl.words.filter((x) => T >= x.s - 0.05 && T < x.e + 0.25).slice(-2); if (!w.length || T > tl.end) return null;
  const ja = tl.lang === 'ja', maxFs = ja ? 76 : 88, charW = ja ? 80 : 45;
  const est = w.reduce((a, x) => a + x.w.length * charW + 34, 0) + 10 * (w.length - 1), fs = Math.min(maxFs, Math.floor((maxFs * (1080 - SAFE.left - SAFE.right - 8)) / Math.max(est, 1)));
  return <div style={{position: 'absolute', left: SAFE.left, right: SAFE.right, top: y + (maxFs - fs) * 0.45, whiteSpace: 'nowrap', textAlign: 'center', fontFamily: dispFont(tl.lang), fontWeight: ja ? 700 : undefined, fontSize: fs, lineHeight: 1.15, color: '#fff', WebkitTextStroke: `${(10 * fs) / 88}px ${P.ink}`, paintOrder: 'stroke fill'}}>
    {w.map((x, i) => <span key={i} style={{background: x.hl ? P.gold : 'transparent', color: x.hl ? P.ink : '#fff', WebkitTextStroke: x.hl ? '0px transparent' : undefined, borderRadius: 18, padding: '0 12px', margin: '0 5px'}}>{x.w}</span>)}</div>;
};
/** generic brief beat: hop in from a side, react at t0 (optional jump), hop out. Faces: approved set only. */
export const rigReact = (T: number, t0: number, o: {x: number; from: 1 | -1; expr0: Expr; expr1: Expr; jump?: boolean; y?: number; s?: number; point?: [number, number]}): R3 | null => {
  const t = T - t0; if (t < -1.0 || t > 1.4) return null;
  const inn = hop3(t, -0.95, -0.5, 0.3), out = hop3(t, 0.9, 1.3, 0.3), j = o.jump ? hop3(t, 0.08, 0.5, 0.45) : {y: 0, stretch: 0, p: 0, x: 0};
  const land = imp(t, -0.5, -0.15, 0.3, 17) + (o.jump ? imp(t, 0.5, -0.2, 0.3, 16) : 0), antic = -0.13 * Math.exp(-((t - 0.02) ** 2) / 0.003) * (o.jump ? 1 : 0) - 0.1 * Math.exp(-((t - 0.86) ** 2) / 0.003);
  const edge = o.from > 0 ? 1250 : -170; const px = lerp(edge, o.x, inn.x) + lerp(0, edge - o.x, out.x);
  const up = o.jump ? Math.sin(Math.PI * clamp01(j.p)) : 0; const R = base();
  const pk = o.point ? clamp01(sk(t, [[0, 0], [-0.25, -0.2, 0.7, 16], [-0.05, 1, 0.45, 14]])) * (1 - seg(t, 0.7, 0.88)) : 0;
  let hL = R.hL, hR = R.hR;
  if (o.point) { const sh = {x: o.x - 79, y: (o.y ?? 1360) - 257}; const dx = o.point[0] - sh.x, dy = -(o.point[1] - sh.y), dl = Math.hypot(dx, dy); hL = [lerp(-0.05, (dx / dl) * 0.39, pk), lerp(-0.34, (dy / dl) * 0.39, pk), 0.1]; }
  if (up > 0) { hR = [0.05 + 0.22 * up, -0.34 + 0.62 * up, 0.1]; hL = [-0.05 - 0.22 * up, -0.34 + 0.62 * up, 0.1]; }
  Object.assign(R, {x: ow(px, 0).x, y: ow(0, o.y ?? 1360).y + inn.y + out.y + j.y, s: o.s ?? 1, sq: 1 + inn.stretch + out.stretch + j.stretch + land + antic,
    crouch: Math.max(0, -land * 2.2) + Math.max(0, -antic * 3), hL, hR, expr: t < 0.05 ? o.expr0 : o.expr1, blink: blink3(t, [-0.3, 0.75])});
  return R;
};
const HOLD: Record<string, number> = {ep01_en: 0.4, ep01_fi: 1.1, ep01_ja: 0.4, ep02_en: 0, ep02_fi: 0.5, ep02_ja: 0.2};
/** hold a rig's rest pose for `ex` extra seconds at time tp (same single appearance, a little longer; a gentle breathing bob keeps it alive) */
export const hold = (f: (T: number) => R3 | null, tp: number, ex: number) => (x: number): R3 | null => {
  if (ex <= 0) return f(x); const t = x < tp ? x : x < tp + ex ? tp : x - ex; const R = f(t);
  if (R && x >= tp && x < tp + ex) { const u = (x - tp) / ex; return {...R, y: R.y + 0.012 * Math.sin(2 * Math.PI * Math.max(1, Math.round(ex)) * u)}; } return R;
};
export const Kid: React.FC<{f: (T: number) => R3 | null; T: number}> = ({f, T}) => <KidOverlay R={lag(f, T)} />;
const Badge: React.FC<{text: string; sub: string; k: number; lang?: string}> = ({text, sub, k, lang = 'en'}) => (
  <div style={{position: 'absolute', left: SAFE.left + 12, top: SAFE.top + 40, padding: '16px 30px', borderRadius: 26, background: P.papyrus, border: `6px solid ${P.ink}`, boxShadow: `0 12px 0 ${P.ink}`, fontFamily: dispFont(lang), fontWeight: lang === 'ja' ? 700 : undefined, color: P.ink, fontSize: lang === 'ja' && text.length > 5 ? 64 : 88, transform: `scale(${k})`, transformOrigin: '0 0'}}>
    <span style={{fontSize: lang === 'ja' ? 36 : 42, display: 'block', marginBottom: lang === 'ja' ? 2 : -8, color: P.terracotta}}>{sub}</span>{text}</div>
);
const Grains: React.FC<{t: number; n?: number; color?: string}> = ({t, n = 70, color = '#fffaf0'}) => (
  <svg width="1080" height="1920" style={{position: 'absolute'}}>{Array.from({length: n}).map((_, i) => { const x = (i * 137.5) % 1000 + 40, sp = 380 + (i % 7) * 60, y = ((t * sp + i * 97) % 1300) + 300; return <circle key={i} cx={x + Math.sin(t * 2 + i) * 8} cy={y} r={3 + (i % 3)} fill={color} opacity={0.85} />; })}</svg>
);
/** T: the new Toko walks in and waves (one film for every episode with old pictures, workshop/g00.py) */
export const EndCard: React.FC<{tl: ETL; src: string; T?: number}> = ({tl, src, T}) => (
  <AbsoluteFill>
    <Paper />
    <div style={{position: 'absolute', top: T === undefined ? 700 : 240, left: T === undefined ? SAFE.left : 0, right: T === undefined ? SAFE.right : 0, textAlign: 'center', fontFamily: dispFont(tl.lang), fontWeight: tl.lang === 'ja' ? 700 : undefined, fontSize: tl.lang === 'ja' ? 80 : T === undefined ? 104 : 132, color: P.terracotta, WebkitTextStroke: `8px ${P.ink}`, paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>{tl.lang === 'fi' ? 'Aikakoneklubi' : tl.lang === 'ja' ? 'タイムマシンクラブ' : 'Time Machine Club'}</div>
    <div style={{position: 'absolute', top: T === undefined ? 860 : 420, left: T === undefined ? SAFE.left + 40 : 120, right: T === undefined ? SAFE.right + 40 : 120, textAlign: 'center', fontFamily: bodyFont(tl.lang), fontWeight: 700, fontSize: tl.lang === 'ja' ? 32 : 36, color: P.ink}}>{src}</div>
    <div style={{position: 'absolute', top: T === undefined ? 1380 : 1640, left: T === undefined ? SAFE.left : 0, right: T === undefined ? SAFE.right : 0, textAlign: 'center', fontFamily: bodyFont(tl.lang), fontSize: 28, color: P.ink, opacity: 0.7}}>{tl.lang === 'fi' ? 'tarkistusversio · väliaikainen ääni' : tl.lang === 'ja' ? 'レビュー版 · 仮ナレーション' : 'review cut · placeholder voice'}</div>
    {T !== undefined && PN['ep00s/loppu'] && <Img src={staticFile(`ep00s/loppu/${String(Math.min(PN['ep00s/loppu'] - 1, Math.max(0, Math.floor((T - tl.end) * 24)))).padStart(3, '0')}.webp`)} style={{position: 'absolute', left: 0, top: 40, width: 1080, height: 1920}} />}
  </AbsoluteFill>
);
export const Seq: React.FC<{T: number; scenes: [number, React.ReactNode][]}> = ({T, scenes}) => {
  let cur = 0; scenes.forEach(([s], i) => { if (T >= s - 0.2) cur = i; });
  const prev = cur > 0 ? scenes[cur - 1][1] : null; const inWipe = T < scenes[cur][0] + 0.25 && cur > 0;
  return <>{inWipe && prev}{cur > 0 ? <Wipe T={T} at={scenes[cur][0]}>{scenes[cur][1]}</Wipe> : scenes[0][1]}</>;
};
// ======================= EP 1: Egypt mummies =======================
export const Ep1: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), fi = tl.lang === 'fi', ja = tl.lang === 'ja';
  const aft = wordT(tl, 1, fi ? 'tuonpuoleise' : ja ? 'あの世' : 'afterlife'), forty = wordT(tl, 4, fi ? 'neljäkymmentä' : ja ? '40日間' : 'forty'), jars = wordT(tl, 7, fi ? 'purkkeihin' : ja ? 'つぼ' : 'jars'); const H = HOLD[tl.id] ?? 0;
  const cG = 0, cP = S[1] - 0.3, cSalt = S[3] - 0.3, cHeart = S[6] - 0.3, cJar = jars - 2.5, cWrap = S[9] - 0.3, cDj = S[10] + 0.4 * (S[11] - S[10]), cWed = S[11] - 0.3, cW2 = S[12] - 0.3, cCof = S[14] - 0.3, cMus = S[15] - 0.3, cEnd = tl.end;
  const day = (t: number) => { const x = clamp01((t - (S[4] - 0.2)) / (forty + 0.3 - S[4] + 0.2)); return Math.max(1, Math.round(40 * (x >= 1 ? 1 : 1 - 2 ** (-10 * x)))); };
  const scenes: [number, React.ReactNode][] = [
    [cG, <AbsoluteFill key="g"><Video src={staticFile('media/pyramid_establishing.mp4')} muted style={{width: 1080, height: 1920, objectFit: 'cover'}} /><GizaSlit T={T} /><Cap tl={tl} T={T} y={1480} /></AbsoluteFill>],
    [cP, <AbsoluteFill key="p"><Cover src="art/547713.jpg" z={1.6 + 0.1 * seg(T, cP, cSalt)} x={160} y={200} /><Glow T={T} a={aft} /><Kid f={hold((x) => rigPoint(x, {glyph: cP} as any, {afterlife: aft} as any), aft + 0.5, H)} T={T} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [cSalt, <AbsoluteFill key="s"><Paper /><Img src={staticFile('layers/coffin_cut.png')} style={{position: 'absolute', left: 140, top: 1100 - 60 * seg(T, cSalt, cHeart), width: 800, opacity: 0.9}} /><Grains t={T - cSalt} />
      <Badge text={String(day(T))} sub={fi ? 'PÄIVÄ' : ja ? '日数' : 'DAY'} k={1 + imp(T, forty + 0.3, 0.12, 0.3, 14)} lang={tl.lang} /><Kid f={hold((x) => rigReact(x, forty + 0.1, {x: 780, from: 1, expr0: 'curious', expr1: 'surprised', jump: true}), forty + 0.85, H)} T={T} /><Cap tl={tl} T={T} y={560} /></AbsoluteFill>],
    [cHeart, <AbsoluteFill key="h"><Cover src="art/544547.jpg" z={1.3} dim={0.35} blur={3} /><Heart t={T - cHeart} /><Cap tl={tl} T={T} y={1300} /></AbsoluteFill>],
    [cJar, <AbsoluteFill key="j"><TempleScene t={T - cJar} dur={cWrap - cJar} mode="jar" R={hold((x) => rigJar(x - cJar, cWrap - cJar, jars - cJar), jars + 0.35, H)(T)} wobble={imp(T - cJar, jars - cJar - 0.18, 0.09, 0.22, 14) + imp(T - cJar, jars - cJar - 0.04, 0.05, 0.22, 14)} /><Cap tl={tl} T={T} y={1400} /></AbsoluteFill>],
    [cWrap, <AbsoluteFill key="w"><Cover src="art/544547.jpg" z={1.25 + 0.08 * seg(T, cWrap, cCof)} dim={0.3} blur={2} /><Linen t={T - cWrap} amu={S[10] - cWrap} /><Cap tl={tl} T={T} y={1330} /></AbsoluteFill>],
    [cDj, <AbsoluteFill key="dj"><Paper /><MuseumCard T={T} t0={cDj} src="ep1cut/djed_548359.jpg" label={fi ? 'Aito amuletti · The Met' : ja ? '本物のお守り · メトロポリタン美術館' : 'A real amulet · The Met'} lang={tl.lang} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [cWed, <AbsoluteFill key="wd"><Paper /><MuseumCard T={T} t0={cWed} src="ep1cut/wedjat_552500.jpg" label={fi ? 'Wedjat-silmä · The Met' : ja ? 'ウジャトの目 · メトロポリタン美術館' : 'Wedjat eye · The Met'} lang={tl.lang} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [cW2, <AbsoluteFill key="w2"><Cover src="art/544547.jpg" z={1.25 + 0.08 * seg(T, cWrap, cCof)} dim={0.3} blur={2} /><Linen t={T - cWrap} amu={S[10] - cWrap} /><Cap tl={tl} T={T} y={1330} /></AbsoluteFill>],
    [cCof, <TempleScene key="c" t={T - cCof} dur={cMus - cCof} mode="coffin" R={hold((x) => rigCoffin(x - cCof), cCof + 2.7, H)(T)} rise={Math.max(-0.03, 1 - springT(T - cCof - COFFIN_UP, 0.5, 11))} />],
    [cMus, <AbsoluteFill key="m"><TempleScene t={T - cMus + 2} dur={cEnd - cMus + 4} mode="jar" R={null} /><Cap tl={tl} T={T} y={1400} /></AbsoluteFill>],
    [cEnd, <EndCard key="e" tl={tl} src={fi ? 'Lähteet: British Museum, Smithsonian' : ja ? '出典：大英博物館、スミソニアン博物館' : 'Sources: British Museum, Smithsonian'} />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
/** cutaway: a real museum object (CC0) on a mat with a slow push-in and a small source label */
const MuseumCard: React.FC<{T: number; t0: number; src: string; label: string; lang?: string}> = ({T, t0, src, label, lang = 'en'}) => { const t = T - t0, k = clamp01(springT(t, 0.55, 11)), z = 1 + 0.04 * Math.min(1, t / 4);
  return <AbsoluteFill>
    <div style={{position: 'absolute', left: 120, top: 380, width: 840, height: 840, background: '#fffaf0', borderRadius: 28, boxShadow: '0 24px 60px rgba(40,25,10,0.35)', overflow: 'hidden', transform: `scale(${(0.9 + 0.1 * k) * z})`, opacity: k}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>
    <div style={{position: 'absolute', left: SAFE.left, right: SAFE.right, top: 1260, textAlign: 'center', opacity: k}}><span style={{fontFamily: bodyFont(lang), fontWeight: 700, fontSize: lang === 'ja' ? 34 : 40, color: P.ink, background: '#fffaf0cc', borderRadius: 14, padding: '6px 18px'}}>{label}</span></div>
  </AbsoluteFill>; };
/** the crack in time that opens every film. empty: the new Toko comes out of it in the picture itself */
export const GizaSlit: React.FC<{T: number; empty?: boolean}> = ({T, empty = false}) => {
  const t = T - 0.6; const open = sk(t, [[0, 0], [0.35, 1, 0.5, 10], [1.45, 0, 0.7, 12]]); const w = Math.max(0, open) * 300;
  const N = 16, jag = (i: number, k: number) => Math.sin(i * 2.3 + k) * 14 + ((i * 29 + k * 7) % 11) - 5;
  const left = Array.from({length: N + 1}, (_, i) => `${540 - (w / 2) * Math.sin((i / N) * Math.PI) + jag(i, 1) * open},${600 + i * 50}`).join(' ');
  const right = Array.from({length: N + 1}, (_, i) => `${540 + (w / 2) * Math.sin((i / N) * Math.PI) + jag(i, 4) * open},${600 + i * 50}`).reverse().join(' ');
  const poly = `${left} ${right}`;
  return (<>
    {open > 0.01 && <svg width="1080" height="1920" style={{position: 'absolute'}}><polygon points={poly} fill={P.night} stroke={P.ink} strokeWidth="6" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={540 + Math.sin(i * 2.1 + t * 3) * w * 0.3} cy={700 + i * 120} r="5" fill={P.gold} opacity={open} />)}</svg>}
    {empty ? null : t < 0.95 ? <AbsoluteFill style={{clipPath: `polygon(${poly.split(' ').map((q) => q.replace(',', 'px ') + 'px').join(', ')})`}}><Kid f={rigArrive} T={T} /></AbsoluteFill> : <Kid f={rigArrive} T={T} />}
  </>);
};
const Glow: React.FC<{T: number; a: number}> = ({T, a}) => { const k = clamp01(springT(T - a, 0.6, 10)), R = 105; if (T < a - 0.05) return null;
  return <svg width="1080" height="1920" style={{position: 'absolute'}}><circle cx={395} cy={640} r={R * (1.6 - 0.6 * k)} fill={P.gold} opacity={0.18 * k} /><circle cx={395} cy={640} r={R} fill="none" stroke={P.gold} strokeWidth={10} strokeDasharray={2 * Math.PI * R} strokeDashoffset={2 * Math.PI * R * (1 - k)} strokeLinecap="round" /></svg>; };
const Heart: React.FC<{t: number}> = ({t}) => { const k = clamp01(springT(t - 0.3, 0.5, 9)), b = 1 + 0.05 * Math.max(0, Math.sin(t * 7)) * k;
  return <svg width="1080" height="1920" style={{position: 'absolute'}}><g transform={`translate(540 820) scale(${3.2 * k * b})`}><path d="M0 30 C-60 -10 -40 -60 0 -30 C40 -60 60 -10 0 30 Z" fill={P.terracotta} stroke={P.gold} strokeWidth="5" /></g></svg>; };
const Linen: React.FC<{t: number; amu: number}> = ({t, amu}) => (
  <svg width="1080" height="1920" style={{position: 'absolute'}}>
    <ellipse cx="540" cy="900" rx="210" ry="520" fill="#e8dcc0" stroke={P.ink} strokeWidth="6" />
    {Array.from({length: 14}).map((_, i) => { const k = clamp01(springT(t - i * 0.22, 0.7, 10)); const y = 420 + i * 68; return <path key={i} d={`M ${330} ${y} Q 540 ${y + 40} ${330 + 420 * k} ${y + 8}`} stroke="#f6eedb" strokeWidth="34" fill="none" strokeLinecap="round" opacity={k > 0.02 ? 1 : 0} />; })}
    {Array.from({length: 14}).map((_, i) => { const k = clamp01(springT(t - i * 0.22, 0.7, 10)); const y = 420 + i * 68; return <path key={'l' + i} d={`M ${330} ${y + 14} Q 540 ${y + 54} ${330 + 420 * k} ${y + 22}`} stroke="#c9b892" strokeWidth="3" fill="none" opacity={k > 0.02 ? 1 : 0} />; })}
    {[0, 1, 2].map((i) => { const k = clamp01(springT(t - amu - 0.4 - i * 0.35, 0.5, 11)); return <g key={i} transform={`translate(${430 + i * 110} ${700 + (i % 2) * 260}) scale(${k})`}><ellipse cx="0" cy="-34" rx="20" ry="26" fill="none" stroke={P.gold} strokeWidth="9" /><line x1="0" y1="-8" x2="0" y2="50" stroke={P.gold} strokeWidth="9" /><line x1="-30" y1="6" x2="30" y2="6" stroke={P.gold} strokeWidth="9" /></g>; })}
  </svg>
);
// ======================= EP 2: White Sands Ice Age footprints =======================
const slabCache: {s: THREE.Object3D | null} = {s: null};
const useSlab = () => {
  const [h] = React.useState(() => (slabCache.s ? null : delayRender('slab'))); const [ok, setOk] = React.useState(!!slabCache.s);
  React.useEffect(() => { if (ok) return; new GLTFLoader().load(staticFile('ep2assets/slab.glb'), (g) => { slabCache.s = g.scene; g.scene.traverse((o: any) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material) { o.material = o.material.clone(); o.material.color = new THREE.Color('#9c7e5a'); o.material.roughness = 0.95; o.material.metalness = 0; } } }); setOk(true); if (h !== null) continueRender(h); }); }, [ok, h]);
  return ok ? slabCache.s : null;
};
const SlabCam: React.FC<{t: number}> = ({t}) => { const {camera} = useThree(); const a = -0.35 + 0.25 * clamp01(t / 5); camera.position.set(Math.sin(a) * 2.7, 2.0, Math.cos(a) * 2.7); camera.lookAt(-0.2, 0.15, 0); return null; };
const SlabScene: React.FC<{t: number; water: number}> = ({t, water}) => {
  const s = useSlab(); const mat = useMemo(() => new THREE.MeshStandardMaterial({color: '#cfe6f2', transparent: true, opacity: 0.75, roughness: 0.1}), []);
  if (!s) return null;
  return (
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 45, position: [0, 2.3, 3.2], near: 0.1, far: 40}}>
      <SlabCam t={t} /><color attach="background" args={['#cfd8de']} /><fog attach="fog" args={['#cfd8de', 5, 14]} />
      <hemisphereLight args={['#ffffff', '#b9a98f', 0.55]} /><directionalLight position={[-3.2, 1.1, 1.6]} intensity={3.4} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#e7e2d8" roughness={1} /></mesh>
      <primitive object={s} />
      {water > 0 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.25, 0.3 - 0.06 + 0.0, -0.05]} scale={[1, 0.62, 1]} material={mat}><circleGeometry args={[0.46 * water, 48]} /></mesh>}
    </ThreeCanvas>
  );
};
const Splash: React.FC<{t: number; x: number; y: number}> = ({t, x, y}) => { if (t < 0 || t > 0.8) return null;
  return <svg width="1080" height="1920" style={{position: 'absolute'}}>{Array.from({length: 12}).map((_, i) => { const a = Math.PI * (0.1 + 0.8 * (i / 11)), v = 520 + (i % 3) * 120; const px = x + Math.cos(a) * v * t * (i % 2 ? 1 : -1) * 0.6, py = y - Math.sin(a) * v * t + 900 * t * t; return <circle key={i} cx={px} cy={py} r={9 - i % 3 * 2} fill="#bfe3f5" stroke="#5aa6c9" strokeWidth="2" opacity={1 - t / 0.8} />; })}</svg>; };
const Bars: React.FC<{t: number; lang: string}> = ({t, lang}) => { const fi = lang === 'fi', ja = lang === 'ja'; const k1 = clamp01(springT(t - 0.2, 0.7, 8)), k2 = clamp01(springT(t - 1.0, 0.7, 8)); const W1 = 600, W2 = 880;
  return <svg width="1080" height="1920" style={{position: 'absolute'}}>
    <defs><clipPath id="b1"><rect x="110" y="610" width={W1 * k1} height="90" rx="20" /></clipPath><clipPath id="b2"><rect x="110" y="760" width={W2 * k2} height="90" rx="20" /></clipPath></defs>
    <text x="110" y="560" fontFamily={bodyFont(lang)} fontWeight={700} fontSize="40" fill={P.ink}>{fi ? 'vuotta sitten' : ja ? '年代のくらべっこ' : 'years ago'}</text>
    <rect x="110" y="610" width={W1 * k1} height="90" rx="20" fill="#9a8a70" /><text x="130" y="670" fontFamily={dispFont(lang)} fontWeight={ja ? 700 : undefined} fontSize={ja ? 32 : 42} fill="#fff" clipPath="url(#b1)">{fi ? '13 000–16 000 (vanha käsitys)' : ja ? '1.3〜1.6万年前（これまでの説）' : '13,000–16,000 (old idea)'}</text>
    <rect x="110" y="760" width={W2 * k2} height="90" rx="20" fill={P.terracotta} /><text x="130" y="820" fontFamily={dispFont(lang)} fontWeight={ja ? 700 : undefined} fontSize={ja ? 34 : 42} fill="#fff" clipPath="url(#b2)">{fi ? '21 000–23 000 (White Sands)' : ja ? '2.1〜2.3万年前（ホワイトサンズ）' : '21,000–23,000 (White Sands)'}</text>
  </svg>; };
const Icons: React.FC<{T: number; ts: number[]; lang: string}> = ({T, ts, lang}) => {
  const fi = lang === 'fi', ja = lang === 'ja';
  const lab = fi ? ['siemen', 'siitepöly', 'muta'] : ja ? ['種', '花粉', 'どろ'] : ['seed', 'pollen', 'mud'];
  return <svg width="1080" height="1920" style={{position: 'absolute'}}>{ts.map((t0, i) => { const k = clamp01(springT(T - t0, 0.5, 11)); const cx = 230 + i * 310; return <g key={i} transform={`translate(${cx} 760) scale(${k})`}>
    <circle r="120" fill={P.papyrus} stroke={P.ink} strokeWidth="8" />
    {i === 0 && <ellipse rx="34" ry="54" fill="#6b8f3a" transform="rotate(30)" />}{i === 1 && Array.from({length: 7}).map((_, j) => <circle key={j} cx={Math.cos(j) * 40} cy={Math.sin(j * 1.7) * 40} r="16" fill="#e9b93c" />)}{i === 2 && <path d="M-70 30 Q-30 -40 0 10 Q30 -50 70 30 Z" fill="#8a6a48" />}
    <text y="180" textAnchor="middle" fontFamily={dispFont(lang)} fontWeight={ja ? 700 : undefined} fontSize="54" fill={P.ink}>{lab[i]}</text></g>; })}</svg>;
};
export const Ep2: React.FC<{tl: ETL | null}> = ({tl}) => {
  const T = useCurrentFrame() / 60; if (!tl) return null; const S = tl.sentences.map((x) => x.s), fi = tl.lang === 'fi', ja = tl.lang === 'ja'; const H = HOLD[tl.id] ?? 0;
  const sloth = wordT(tl, 3, fi ? 'jättiläis' : ja ? 'オオナマケモノ' : 'giant'), pud = wordT(tl, 5, fi ? 'lätäk' : ja ? '水たまり' : 'puddles'), seed = wordT(tl, 8, fi ? 'siemen' : ja ? '種' : 'seeds'), pol = wordT(tl, 8, fi ? 'siitepöly' : ja ? '花粉' : 'pollen'), mud = wordT(tl, 8, fi ? 'mutaa' : ja ? 'どろ' : 'mud');
  const yrs = wordT(tl, 9, ja ? '約2万1千' : '21'), earl = wordT(tl, 11, fi ? 'aiemmin' : ja ? '早く' : 'earlier'), jump = wordT(tl, 12, fi ? 'hyppäät' : ja ? 'ジャンプ' : 'jump');
  const c0 = 0, c1 = S[1] - 0.3, c3 = S[3] - 0.3, c3b = sloth - 0.15, c4 = S[4] - 0.3, c5 = S[5] - 0.3, c6 = S[6] - 0.3, c7 = S[7] - 0.3, c8 = S[8] - 0.3, c10 = S[10] - 0.3, c11 = S[11] - 0.3, c12 = S[12] - 0.3, cEnd = tl.end;
  const scenes: [number, React.ReactNode][] = [
    [c0, <AbsoluteFill key="0"><Cover src="ep2assets/nps_print.jpg" z={1.05 + 0.08 * seg(T, 0, c1)} dim={0.05} /><GizaSlit T={T} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [c1, <AbsoluteFill key="1"><Cover src="ep2assets/whitesands_dunes.jpg" z={1.3 + 0.06 * seg(T, c1, c3)} x={-lerp(-120, 120, seg(T, c1, c3))} /><AbsoluteFill style={{background: '#5b7f8c', opacity: 0.45 * seg(T, S[2] + 1.2, S[2] + 2.4), mixBlendMode: 'multiply'}} /><Cap tl={tl} T={T} y={1000} /></AbsoluteFill>],
    [c3, <AbsoluteFill key="3"><Cover src="ep2assets/mammoth.jpg" z={1.0 + 0.1 * seg(T, c3, c3b)} x={-80} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [c3b, <AbsoluteFill key="3b"><Cover src="ep2assets/sloths.jpg" z={1.05} x={120} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [c4, <AbsoluteFill key="4"><Cover src="ep2assets/nps_trench.jpg" z={1.05 + 0.08 * seg(T, c4, c5)} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [c5, <AbsoluteFill key="5"><SlabScene t={T - c5} water={clamp01(springT(T - c5 - 0.2, 0.8, 6))} /><Splash t={T - pud - 0.02} x={500} y={1240} /><Kid f={hold((x) => rigReact(x, pud, {x: 500, y: 1250, from: 1, expr0: 'curious', expr1: 'laughing', jump: true, s: 0.8}), pud + 0.75, H)} T={T} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [c6, <AbsoluteFill key="6"><Paper /><Img src={staticFile('ep2assets/nps_adult_child.png')} style={{position: 'absolute', top: 640, left: -lerp(0, 600, inOutCubic(seg(T, c6, c7))), height: 640}} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [c7, <AbsoluteFill key="7"><SlabScene t={T - c7 + 3} water={0} /><Kid f={hold((x) => rigReact(x, S[7] + 0.6, {x: 780, y: 1300, from: 1, expr0: 'curious', expr1: 'thinking'}), S[7] + 0.6 + 0.75, H)} T={T} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [c8, <AbsoluteFill key="8"><Paper /><Icons T={T} ts={[seed, pol, mud]} lang={tl.lang} /><Badge text={fi ? '21–23 000' : ja ? '2.1〜2.3万年前' : '21–23,000'} sub={fi ? 'VUOTTA' : ja ? 'およそ' : 'YEARS'} k={clamp01(springT(T - yrs, 0.5, 10))} lang={tl.lang} /><Kid f={hold((x) => rigReact(x, yrs + 0.2, {x: 800, from: 1, expr0: 'surprised', expr1: 'proud', jump: true}), yrs + 0.2 + 0.75, H)} T={T} /><Cap tl={tl} T={T} y={1500} /></AbsoluteFill>],
    [c10, <AbsoluteFill key="10"><Cover src="ep2assets/nps_print.jpg" z={1.3} dim={0.2} /><Mag t={T - c10} /><Cap tl={tl} T={T} y={1430} /></AbsoluteFill>],
    [c11, <AbsoluteFill key="11"><Paper /><Bars t={T - c11} lang={tl.lang} /><Kid f={hold((x) => rigReact(x, earl, {x: 760, from: 1, expr0: 'curious', expr1: 'proud', point: [600, 805]}), earl + 0.75, H)} T={T} /><Cap tl={tl} T={T} y={1500} /></AbsoluteFill>],
    [c12, <AbsoluteFill key="12"><Video src={staticFile('ep2assets/puddle.mp4')} muted style={{width: 1080, height: 1920, objectFit: 'cover'}} /><Kid f={hold((x) => rigReact(x, jump + 0.1, {x: 760, from: 1, expr0: 'happy', expr1: 'laughing', jump: true}), jump + 0.1 + 0.75, H)} T={T} /><Cap tl={tl} T={T} y={1500} /></AbsoluteFill>],
    [cEnd, <EndCard key="e" tl={tl} src={fi ? 'Lähteet: Bennett 2021, Pigati 2023, Holliday 2025 (Science), NPS' : ja ? '出典：Bennett 2021, Pigati 2023, Holliday 2025 (Science), NPS' : 'Sources: Bennett 2021, Pigati 2023, Holliday 2025 (Science), NPS'} />],
  ];
  return <AbsoluteFill style={{background: P.ink}}><Seq T={T} scenes={scenes} /><Audio src={staticFile(`${tl.id}/mix.wav`)} /></AbsoluteFill>;
};
const Mag: React.FC<{t: number}> = ({t}) => { const x = 540 + Math.sin(t * 1.2) * 160, y = 820 + Math.cos(t * 0.9) * 120;
  return <svg width="1080" height="1920" style={{position: 'absolute'}}><circle cx={x} cy={y} r="150" fill="#ffffff22" stroke={P.ink} strokeWidth="18" /><line x1={x + 106} y1={y + 106} x2={x + 230} y2={y + 230} stroke={P.ink} strokeWidth="34" strokeLinecap="round" /></svg>; };
export {GROUND};
