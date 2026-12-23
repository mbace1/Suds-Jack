import React from 'react';
import {AbsoluteFill} from 'remotion';
import {loadFont} from '@remotion/google-fonts/LilitaOne';
import {Toko, CARRIERS, Carrier, Expr, Pose} from './Toko';
const {fontFamily} = loadFont('normal', {weights: ['400'], subsets: ['latin']});
// Model sheet drawn by the code rig itself (the guide forbids a generated or re-drawn face: the face is the traced master).
const opts: Carrier[] = ['sky', 'blue', 'purple', 'green'];
const cells: [string, Expr, Pose, number][] = [
  ['Happy', 'happy', 'idle', 0.3], ['Blink', 'happy', 'idle', 0.9], ['Curious', 'curious', 'curious', 0.3], ['Surprised', 'surprised', 'idle', 0.3], ['Laughing', 'laughing', 'idle', 0.3],
  ['Thinking (curious smile)', 'thinking', 'curious', 0.3], ['Proud (big smile)', 'proud', 'hips', 0.3], ['Point', 'happy', 'point', 0.3], ['Wave', 'happy', 'wave', 0.1],
];
export const ModelSheet: React.FC<{carrier?: Carrier}> = ({carrier = 'sky'}) => (
  <AbsoluteFill style={{background: '#FFF8EA', fontFamily, color: '#000'}}>
    <div style={{fontSize: 58, textAlign: 'center', marginTop: 16}}>KID TOKO: model sheet (code rig, traced master face, circular head)</div>
    <div style={{fontSize: 30, textAlign: 'center', opacity: 0.75}}>Colour options, all from the Toko guide: white face on ONE carrier colour, shown on the sandy backdrop</div>
    <div style={{display: 'flex', justifyContent: 'center', gap: 26, marginTop: 14}}>
      {opts.map((o, i) => (
        <div key={o} style={{width: 420, textAlign: 'center'}}>
          <div style={{background: '#E8C98F', borderRadius: 22, height: 470, padding: '10px 0'}}>
            <div style={{width: 300, height: 450, margin: '0 auto'}}><Toko carrier={o} expr="happy" pose="idle" t={0.3 + i * 0.37} seed={i} /></div>
          </div>
          <div style={{fontSize: 36, marginTop: 6}}>{CARRIERS[o].name}</div>
          <div style={{fontSize: 30, opacity: 0.8}}>{CARRIERS[o].hex}</div>
        </div>
      ))}
    </div>
    <div style={{fontSize: 34, marginTop: 14, textAlign: 'center'}}>Expressions and poses ({CARRIERS[carrier].name} {CARRIERS[carrier].hex})</div>
    <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', padding: '0 20px'}}>
      {cells.map(([label, ex, po, t], i) => (
        <div key={i} style={{width: 330, textAlign: 'center'}}>
          <div style={{width: 210, height: 315, margin: '0 auto'}}><Toko carrier={carrier} expr={ex} pose={po} t={t} seed={0} /></div>
          <div style={{fontSize: 27}}>{label}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
