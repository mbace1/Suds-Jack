// The channel's two typefaces, served from public/fonts (SIL OFL 1.1), so a render never waits for Google's server.
import {continueRender, delayRender, staticFile} from 'remotion';
const load = (family: string, files: [string, string][]) => { if (typeof document !== 'undefined') for (const [f, weight] of files) { const h = delayRender(`font ${f}`); const face = new FontFace(family, `url(${staticFile(`fonts/${f}`)}) format('woff2')`, {weight}); face.load().then(() => { (document.fonts as any).add(face); continueRender(h); }).catch((e) => { throw e; }); } return {fontFamily: family}; };
let L: {fontFamily: string} | null = null, A: {fontFamily: string} | null = null;
export const loadLilita = () => (L ??= load('Lilita One', [['lilita-one-latin-400-normal.woff2', '400']]));
export const loadAtk = () => (A ??= load('Atkinson Hyperlegible', [['atkinson-hyperlegible-latin-400-normal.woff2', '400'], ['atkinson-hyperlegible-latin-700-normal.woff2', '700']]));
