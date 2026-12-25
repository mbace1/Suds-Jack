// The mark for this folder (js/face.js), out of the workshop's trace (toko/js/master.js): the game ships
// alone, so it carries its own copy.  node toko-move/tools/face.mjs
import fs from 'node:fs';
import { MASTER, SHAPES, masterBounds } from '../../toko/js/master.js';
const b = masterBounds(), r = v => Math.round(v * 10) / 10;
const d = SHAPES.map(k => { const p = MASTER[k]; let o = ''; for (let i = 0; i < p.length; i += 2) o += `${i ? 'L' : 'M'}${r(p[i] - b.x)} ${r(p[i + 1] - b.y)}`; return o + 'Z'; }).join('');
export const SRC = `// Toko's face, traced: written by tools/face.mjs from toko/js/master.js. Do not edit.\nexport const FACE = { w: ${r(b.w)}, h: ${r(b.h)}, d: '${d}' };\n`;
if (import.meta.url === `file://${process.argv[1]}`) fs.writeFileSync(new URL('../js/face.js', import.meta.url), SRC);
