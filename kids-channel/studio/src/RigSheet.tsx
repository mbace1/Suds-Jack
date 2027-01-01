import React from 'react';
import {AbsoluteFill} from 'remotion';
import {loadFont} from '@remotion/google-fonts/LilitaOne';
import {Toko, Expr, Pose} from './Toko';
const {fontFamily} = loadFont('normal', {weights: ['400'], subsets: ['latin']});
const cells: [string, Expr, Pose, number][] = [
  ['Happy', 'happy', 'idle', 0.3], ['Blink', 'happy', 'idle', 0.88], ['Curious', 'curious', 'curious', 0.3], ['Surprised', 'surprised', 'idle', 0.3],
  ['Laughing', 'laughing', 'idle', 0.3], ['Thinking', 'thinking', 'curious', 0.3], ['Proud', 'proud', 'idle', 0.3], ['Point', 'happy', 'point', 0.3], ['Wave', 'happy', 'wave', 0.1],
];
export const RigSheet: React.FC = () => (
  <AbsoluteFill style={{background: '#FFF8EA', fontFamily, color: '#111'}}>
    <div style={{fontSize: 64, textAlign: 'center', marginTop: 18}}>KID TOKO — cut-out rig (code-driven, canon face)</div>
    <div style={{display: 'flex', flexWrap: 'wrap', padding: '4px 40px', gap: 0}}>
      {cells.map(([label, ex, po, t], i) => (
        <div key={i} style={{width: 368, textAlign: 'center'}}>
          <div style={{width: 230, height: 345, margin: '0 auto'}}><Toko expr={ex} pose={po} t={t} seed={i === 1 ? 2.2 : 0} /></div>
          <div style={{fontSize: 34}}>{label}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
