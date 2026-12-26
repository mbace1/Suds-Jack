import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, random} from 'remotion';
import {Audio, Video} from '@remotion/media';
import {loadFont as loadLilita} from '@remotion/google-fonts/LilitaOne';
import {loadFont as loadAtk} from '@remotion/google-fonts/AtkinsonHyperlegible';
import {Data, P, SAFE, Shot, Word, seg, springT, inOutCubic, outExpo, lerp, inOutSine} from './lib';
import {Toko, Expr, Pose, Carrier} from './Toko';
import {Temple3D} from './Temple3D';
const {fontFamily: DISPLAY} = loadLilita('normal', {weights: ['400'], subsets: ['latin', 'latin-ext']});
const {fontFamily: BODY} = loadAtk('normal', {weights: ['700'], subsets: ['latin', 'latin-ext']});
const TR = 0.55; // transition length (s)

// ---------- grade: warm paper multiply, grain, vignette ----------
const Grade: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <Img src={staticFile('paper.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'multiply', opacity: 0.32}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 55%, rgba(30,14,4,0.42) 100%)'}} />
      <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, opacity: 0.09, mixBlendMode: 'overlay'}}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 8} /></filter>
        <rect width="1080" height="1920" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};
// ---------- dust motes in the light ----------
const Dust: React.FC<{n?: number; seed?: string; warm?: boolean}> = ({n = 46, seed = 'd', warm = true}) => {
  const t = useCurrentFrame() / 60;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
      {[...Array(n)].map((_, i) => {
        const x0 = random(`${seed}x${i}`) * 1080, y0 = random(`${seed}y${i}`) * 1920, sp = 12 + random(`${seed}s${i}`) * 30;
        const r = 2 + random(`${seed}r${i}`) * 5, ph = random(`${seed}p${i}`) * 6.28;
        const x = x0 + Math.sin(t * 0.6 + ph) * 30, y = ((y0 - t * sp) % 1920 + 1920) % 1920;
        const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.3 + ph));
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%',
          background: warm ? '#FFE7B0' : '#fff', opacity: a, filter: `blur(${r > 4.5 ? 2.5 : 0.8}px)`}} />;
      })}
    </AbsoluteFill>
  );
};
const LightBeam: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', opacity: 0.55,
    background: `linear-gradient(${112 + Math.sin(t * 0.4) * 4}deg, rgba(255,220,150,0) 30%, rgba(255,214,140,0.32) 42%, rgba(255,220,150,0) 58%)`}} />
);
// ---------- foreground papyrus reeds (own vector art) ----------
const Reeds: React.FC<{dx: number; t: number; color?: string}> = ({dx, t, color = '#1f3b2c'}) => (
  <svg width="1400" height="760" viewBox="0 0 1400 760" style={{position: 'absolute', left: -160 + dx, bottom: -300}}>
    {[...Array(15)].map((_, i) => {
      const x = 40 + i * 92 + (i % 3) * 18, h = 380 + ((i * 137) % 260), sw = Math.sin(t * 1.4 + i) * 10;
      const tx = x + sw, ty = 760 - h;
      return (
        <g key={i}>
          <path d={`M${x} 760 Q ${x + sw * 0.3} ${760 - h * 0.5} ${tx} ${ty}`} stroke={color} strokeWidth={12} fill="none" />
          <path d={`M${tx} ${ty} l -70 -40 q 70 -10 70 40 q 0 -70 30 -90 q 0 60 -30 90 q 60 -60 90 -40 q -50 10 -90 40 z`} fill={color} />
        </g>
      );
    })}
  </svg>
);
// ---------- transitions (paper-theatre themed) ----------
const tornEdge = (p: number) => {
  // incoming layer revealed by a torn paper edge sweeping right->left
  const xEdge = lerp(1250, -260, inOutCubic(p));
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const y = (i / 40) * 1920; const jag = (random(`tear${i}`) - 0.5) * 46 + (y - 960) * 0.18;
    pts.push(`${(xEdge + jag).toFixed(1)}px ${y.toFixed(1)}px`);
  }
  return {clip: `polygon(${pts.join(',')}, 1100px 1920px, 1100px 0px)`, x: xEdge};
};
const PaperEdgeStrip: React.FC<{p: number}> = ({p}) => {
  if (p <= 0 || p >= 1) return null;
  const {x} = tornEdge(p);
  return <AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: x - 40, top: -100, width: 70, height: 2120, transform: 'rotate(10deg)',
      background: 'linear-gradient(90deg, rgba(0,0,0,0), rgba(40,20,5,0.35) 40%, #F4E9D0 55%, #fffaf0 70%, rgba(0,0,0,0))', filter: 'blur(1px)'}} />
  </AbsoluteFill>;
};
const Curtain: React.FC<{t: number}> = ({t}) => {
  // closes over 0.32 s, holds 0.06 s, opens over 0.5 s; cut happens underneath at t=0.32
  const close = inOutCubic(seg(t, 0, 0.32)), open = inOutCubic(seg(t, 0.38, 0.9));
  const c = close - open; if (c <= 0.001) return null;
  const panel = (side: 'l' | 'r') => (
    <div style={{position: 'absolute', top: 0, height: 1920, width: 560, [side === 'l' ? 'left' : 'right']: lerp(-560, 0, c),
      background: 'repeating-linear-gradient(90deg, #7d1622 0px, #a8243a 40px, #6a101c 80px)',
      boxShadow: '0 0 60px rgba(0,0,0,0.6)', borderBottom: `40px solid ${P.gold}`}} />
  );
  return <AbsoluteFill>{panel('l')}{panel('r')}<div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 150,
    background: 'repeating-linear-gradient(90deg, #8f1a2a 0 60px, #b52a40 60px 120px)', borderBottom: `14px solid ${P.gold}`,
    transform: `translateY(${lerp(-170, 0, c)}px)`}} /></AbsoluteFill>;
};
// ---------- shots ----------
const Layer: React.FC<{src: string; style: React.CSSProperties}> = ({src, style}) => <Img src={staticFile(src)} style={{position: 'absolute', ...style}} />;
const DayBadge: React.FC<{d: Data; t: number}> = ({d, t}) => {
  const fortyAt = d.words.find((w) => /^(forty|neljäkymmentä)/i.test(w.w))?.s ?? 2;
  const day = Math.max(1, Math.round(40 * outExpo(seg(t, 0.4, fortyAt + 0.3))));
  const badgeIn = springT(t - 0.25, 0.4, 13);
  return (
    <div style={{position: 'absolute', left: SAFE.left + 12, top: SAFE.top + 40, padding: '18px 34px', borderRadius: 26,
      background: P.papyrus, border: `6px solid ${P.ink}`, boxShadow: `0 12px 0 ${P.ink}`, fontFamily: DISPLAY, color: P.ink, fontSize: 92,
      transform: `scale(${badgeIn}) rotate(${-4 + (1 - badgeIn) * -10}deg)`, transformOrigin: 'left center'}}>
      <span style={{fontSize: 46, display: 'block', marginBottom: -10, color: P.terracotta}}>{d.lang === 'fi' ? 'PÄIVÄ' : 'DAY'}</span>{day}
    </div>
  );
};
const Credit: React.FC<{text: string; t: number}> = ({text, t}) => (
  <div style={{position: 'absolute', left: SAFE.left + 12, top: 440, padding: '10px 22px', borderRadius: 18, background: 'rgba(20,18,43,0.78)',
    border: `3px solid ${P.gold}`, color: P.cream, fontFamily: BODY, fontSize: 34, opacity: Math.min(1, seg(t, 0.9, 1.3)), maxWidth: 760}}>{text}</div>
);
const ShotView: React.FC<{s: Shot; d: Data; local: number}> = ({s, d, local}) => {
  const t = local / 60, dur = s.end - s.start + TR;
  const cam = inOutSine(seg(t, 0, dur));
  // Kid Toko is a visual host only: a brief beat (from..to seconds into the shot), springy in and out, no lip-sync.
  const H = s.host;
  const hin = H ? springT(t - H.from, 0.5, 13) * (1 - seg(t, H.to - 0.25, H.to)) : 0;
  const HostAt = (w = 430) => H && hin > 0.01 ? (
    <div style={{position: 'absolute', width: w, height: w * 1.5, top: 1440 - w * 1.5 + (1 - hin) * 700,
      [H.side === 'right' ? 'right' : 'left']: H.side === 'right' ? SAFE.right - 20 : SAFE.left - 10,
      transform: `rotate(${(1 - hin) * (H.side === 'right' ? 10 : -10)}deg)`, transformOrigin: '50% 100%'}}>
      <Toko expr={H.expr as Expr} pose={H.pose as Pose} t={t} seed={s.start} blinks={[H.from + 0.55, H.from + 1.25]} carrier={((d as any).host_carrier || 'sky') as Carrier} inverted={!!(d as any).host_inverted} />
    </div>) : null;
  if (s.type === 'video') {
    const z = lerp(1.0, 1.1, cam);
    return (
      <AbsoluteFill style={{background: P.night, overflow: 'hidden'}}>
        <AbsoluteFill style={{transform: `scale(${z})`}}>
          <Video src={staticFile(s.bg!)} muted style={{width: 1080, height: 1920, objectFit: 'cover'}} />
        </AbsoluteFill>
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,18,43,0.35), rgba(20,18,43,0) 35%, rgba(43,26,16,0.5))'}} />
        <LightBeam t={t} />
        {s.counter && <DayBadge d={d} t={t} />}
        {s.credit && <Credit text={s.credit} t={t} />}
        <Dust seed="v" n={20} />
      </AbsoluteFill>
    );
  }
  if (s.type === 'parallax') {
    const z = lerp(1.0, 1.16, cam);
    return (
      <AbsoluteFill style={{background: P.night, overflow: 'hidden'}}>
        <Layer src={s.bg!} style={{width: 3200, left: -1060, top: -40, transform: `scale(${z * 1.05}) translate(${-cam * 30}px, ${-cam * 40}px)`,
          filter: 'blur(5px) saturate(0.85) sepia(0.25) brightness(0.72)'}} />
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,18,43,0.55), rgba(20,18,43,0) 40%, rgba(43,26,16,0.6))'}} />
        <LightBeam t={t} />
        <Layer src={s.mid ?? 'layers/coffin_cut.png'} style={{width: 1320, left: -120, top: 900, transform: `scale(${lerp(1, 1.12, cam)}) translate(${-cam * 70}px, 0)`,
          filter: 'drop-shadow(0 40px 30px rgba(0,0,0,0.55)) sepia(0.15) saturate(1.05)'}} />
        {s.counter && <DayBadge d={d} t={t} />}
        {HostAt(430)}
        <Dust seed="h" n={30} />
      </AbsoluteFill>
    );
  }
  if (s.type === 'stage') {
    const dx = lerp(30, -60, cam);
    return (
      <AbsoluteFill style={{background: P.papyrus, overflow: 'hidden'}}>
        <Layer src={s.bg!} style={{width: 1680, left: -300, top: -60, transform: `scale(${lerp(1.04, 1.12, cam)}) translate(${dx * 0.4}px, ${cam * 30}px)`,
          filter: 'saturate(1.05) sepia(0.12) contrast(1.03)'}} />
        <LightBeam t={t + 3} />
        <Reeds dx={dx * 2.2} t={t} />
        {HostAt(430)}
        <Dust seed="s" />
      </AbsoluteFill>
    );
  }
  // prop3d: temple stage with a real museum scan
  return (
    <AbsoluteFill style={{background: '#2a1a12', overflow: 'hidden'}}>
      <AbsoluteFill><Temple3D glb={s.glb!} localFrame={local} /></AbsoluteFill>
      {s.credit && <Credit text={s.credit} t={t} />}
      {HostAt(430)}
      <Dust seed="p" n={26} />
    </AbsoluteFill>
  );
};
// ---------- kinetic captions ----------
const chunks = (words: Word[]) => {
  const out: Word[][] = []; let cur: Word[] = [];
  words.forEach((w, i) => {
    const len = cur.reduce((a, x) => a + x.w.length + 1, 0) + w.w.length;
    if (cur.length && (len > 17 || cur.length >= 3 || w.sent !== cur[0].sent)) { out.push(cur); cur = []; }
    cur.push(w); if (/[.?!]$/.test(w.w) && i < words.length - 1) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur); return out;
};
const Captions: React.FC<{d: Data}> = ({d}) => {
  const t = useCurrentFrame() / 60;
  const lift = Math.max(0, ...d.shots.filter((s) => s.host).map((s) => seg(t, s.start + s.host!.from - 0.25, s.start + s.host!.from) * (1 - seg(t, s.start + s.host!.to - 0.1, s.start + s.host!.to + 0.2))));
  const cs = chunks(d.words);
  const ci = cs.findIndex((c, i) => t >= c[0].s - 0.05 && t < (cs[i + 1] ? cs[i + 1][0].s - 0.05 : c[c.length - 1].e + 0.5));
  if (ci < 0 || t > d.end_start) return null;
  const c = cs[ci];
  // exactly one highlighted word: the last word that has started (fixes the double-highlight at word boundaries)
  let activeIdx = -1; c.forEach((w, i) => { if (t >= w.s - 0.02) activeIdx = i; });
  if (t > c[c.length - 1].e + 0.12) activeIdx = -1;
  return (
    <div style={{position: 'absolute', left: SAFE.left, right: SAFE.right, top: lerp(1130, 560, lift), display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
      gap: '6px 18px', fontFamily: DISPLAY, fontSize: 112, lineHeight: 1.06, textAlign: 'center'}}>
      {c.map((w, i) => {
        const p = springT(t - w.s + 0.06, 0.5, 18), active = i === activeIdx;
        const col = w.hl ? P.gold : '#fff';
        return (
          <span key={i} style={{display: 'inline-block', opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * 40}px) scale(${0.7 + 0.3 * p + (active ? 0.06 : 0)})`,
            color: active ? P.ink : col, background: active ? (w.hl ? P.gold : P.papyrus) : 'transparent', borderRadius: 18, padding: '0 14px',
            WebkitTextStroke: active ? '0px' : `10px ${P.ink}`, paintOrder: 'stroke fill', textShadow: active ? 'none' : `0 8px 0 ${P.ink}`,
            boxShadow: active ? `0 8px 0 ${P.ink}` : 'none'}}>{w.w}</span>
        );
      })}
    </div>
  );
};
// ---------- end card (light) ----------
const EndCard: React.FC<{d: Data; local: number}> = ({d, local}) => {
  const t = local / 60, p = springT(t, 0.5, 12);
  return (
    <AbsoluteFill style={{background: P.papyrus, opacity: Math.min(1, t / 0.25)}}>
      <Img src={staticFile('paper.png')} style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.5}} />
      <div style={{position: 'absolute', top: 470, left: SAFE.left, right: SAFE.right, textAlign: 'center', whiteSpace: 'nowrap', transform: `translateY(${(1 - p) * 120}px)`}}>
        <div style={{fontFamily: DISPLAY, fontSize: 104, color: P.terracotta, WebkitTextStroke: `8px ${P.ink}`, paintOrder: 'stroke fill', textShadow: `0 12px 0 ${P.ink}`}}>{d.end_card.line}</div>
        <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 50, color: P.ink, marginTop: 24}}>{d.end_card.sub}</div>
      </div>
      <div style={{position: 'absolute', width: 480, height: 720, left: SAFE.left + (1080 - SAFE.left - SAFE.right - 480) / 2, top: 740 + (1 - p) * 600}}>
        <Toko expr="happy" pose="wave" t={t} seed={1.3} carrier={((d as any).host_carrier || 'sky') as Carrier} inverted={!!(d as any).host_inverted} />
      </div>
      {(d as any).music_credit && <div style={{position: 'absolute', left: 60, right: 160, top: 1424, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 30, color: P.ink, opacity: 0.75}}>{(d as any).music_credit}</div>}
    </AbsoluteFill>
  );
};
export const Episode: React.FC<{data: Data}> = ({data: d}) => {
  const frame = useCurrentFrame(), t = frame / 60;
  return (
    <AbsoluteFill style={{background: P.night}}>
      {d.shots.map((s, k) => {
        const from = Math.round(s.start * 60), next = d.shots[k + 1];
        const hard = !s.transition || s.transition === 'curtain';
        const start = hard ? from : Math.max(0, from - Math.round(TR * 60 / 2));
        const end = Math.round((next ? next.start + TR : d.end_start + 0.3) * 60);
        const p = s.transition === 'paper_wipe' ? seg(t, start / 60, start / 60 + TR) : 1;
        return (
          <Sequence key={k} from={start} durationInFrames={end - start} layout="none">
            <AbsoluteFill style={{clipPath: p < 1 ? tornEdge(p).clip : undefined}}>
              <ShotView s={s} d={d} local={frame - start} />
            </AbsoluteFill>
            {s.transition === 'paper_wipe' && <PaperEdgeStrip p={p} />}
          </Sequence>
        );
      })}
      <Sequence from={Math.round(d.end_start * 60)} layout="none"><EndCard d={d} local={frame - Math.round(d.end_start * 60)} /></Sequence>
      {d.shots.filter((s) => s.transition === 'curtain').map((s, i) => (
        <Sequence key={'c' + i} from={Math.round((s.start - 0.32) * 60)} durationInFrames={60} layout="none">
          <Curtain t={t - (s.start - 0.32)} />
        </Sequence>
      ))}
      <Captions d={d} />
      <Grade />
      <Audio src={staticFile(`${d.lang}/mix.wav`)} />
    </AbsoluteFill>
  );
};
