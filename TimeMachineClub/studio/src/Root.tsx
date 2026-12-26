import {Composition, Still, staticFile} from 'remotion';
import {Episode} from './Episode';
import {ModelSheet} from './ModelSheet';
import type {Data} from './lib';
import {KidReel} from './reel/Reel';
import {KidReelV2} from './reel/ReelV2';
import {Ep1, Ep2} from './episodes/Episodes';
import {Muumiot} from './episodes/Muumiot';
import {Jalanjaljet} from './episodes/Jalanjaljet';
import {Ep3} from './episodes/Kuume';
import {Ep4} from './episodes/Verkko';
import {Ep5} from './episodes/Antikythera';
import {Ep6} from './episodes/Lohikaarme';
import {Ep7} from './episodes/Hoyrykone';
import {Ep8} from './episodes/Luuluistimet';
import {Ep9} from './episodes/Betoni';
import {Ep10} from './episodes/Vesikello';
import {Ep11} from './episodes/Otzi';
import {Ep12} from './episodes/Herattaja';
import {Ep13} from './episodes/Onfim';
import {Ep14} from './episodes/Helmikuu';
import {JarOnly} from './reel/Reel3D';
const calcEp = (id: string) => async () => { const tl = await (await fetch(staticFile(`${id}/timeline.json`))).json(); return {durationInFrames: tl.frames, props: {tl}}; };
const calcReel2 = async () => { const tl = await (await fetch(staticFile('reel/timeline_v2.json'))).json(); return {durationInFrames: tl.frames, props: {tl}}; };
const calcReel = async () => { const tl = await (await fetch(staticFile('reel/timeline.json'))).json(); return {durationInFrames: tl.frames, props: {tl}}; };
const calc = async ({props}: {props: {lang: string; carrier?: string; inverted?: boolean}}) => {
  const d: Data = await (await fetch(staticFile(`${props.lang}/data.json`))).json();
  return {durationInFrames: d.frames, props: {...props, data: props.carrier ? ({...d, host_carrier: props.carrier, host_inverted: !!props.inverted} as Data) : d}};
};
export const RemotionRoot: React.FC = () => (
  <>
    {['en', 'fi'].map((l) => (
      <Composition key={l} id={`proof-${l}`} component={Episode as any} width={1080} height={1920} fps={60}
        durationInFrames={600} defaultProps={{lang: l, data: null}} calculateMetadata={calc as any} />
    ))}
    <Composition id="kid-reel" component={KidReel as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcReel as any} />
    <Composition id="kid-reel-v2" component={KidReelV2 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcReel2 as any} />
    <Composition id="ep01-en" component={Ep1 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep01_en') as any} />
    <Composition id="ep01-fi" component={Muumiot as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep01_fi') as any} />
    <Composition id="ep02-en" component={Ep2 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep02_en') as any} />
    <Composition id="ep02-fi" component={Jalanjaljet as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep02_fi') as any} />
    <Composition id="ep01-ja" component={Ep1 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep01_ja') as any} />
    <Composition id="ep02-ja" component={Ep2 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep02_ja') as any} />
    <Composition id="ep03-fi" component={Ep3 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep03_fi') as any} />
    <Composition id="ep04-fi" component={Ep4 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep04_fi') as any} />
    <Composition id="ep05-fi" component={Ep5 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep05_fi') as any} />
    <Composition id="ep06-fi" component={Ep6 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep06_fi') as any} />
    <Composition id="ep07-fi" component={Ep7 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep07_fi') as any} />
    <Composition id="ep08-fi" component={Ep8 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep08_fi') as any} />
    <Composition id="ep09-fi" component={Ep9 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep09_fi') as any} />
    <Composition id="ep10-fi" component={Ep10 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep10_fi') as any} />
    <Composition id="ep11-fi" component={Ep11 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep11_fi') as any} />
    <Composition id="ep12-fi" component={Ep12 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep12_fi') as any} />
    <Composition id="ep13-fi" component={Ep13 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep13_fi') as any} />
    <Composition id="ep14-fi" component={Ep14 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcEp('ep14_fi') as any} />
    <Still id="jar-cut" component={JarOnly} width={600} height={900} />
    <Still id="kid-sheet" component={ModelSheet} width={2000} height={1560} />
    <Still id="kid-sheet-blue" component={ModelSheet} defaultProps={{carrier: "blue"}} width={2000} height={1560} />
  </>
);
