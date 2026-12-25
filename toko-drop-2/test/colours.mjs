#!/usr/bin/env node
// colours.mjs — the gels told apart (v195), in bare node. CLOAKER and RIBBON had the same colour to the last digit, MAGNA
// and STEAMA were two domes 8 apart, and three worlds' own gels were the colour of their own floor. Colour distance is
// CIE76 in Lab (2 is the least an eye tells side by side; across a fight it takes about 20), for a full eye and for the
// two red-green colour-blind ones (Machado 2009). Two gels of one shape are held to more than two of different shapes;
// a mark inside the body (render/gel.js markGel) or a part of its own is a shape.
//
// Usage: node test/colours.mjs           (exit 1 on any failure)
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
const ROOT = new URL('../', import.meta.url);
const imap = JSON.parse(readFileSync(new URL('index.html', ROOT), 'utf8').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const MAP = Object.fromEntries(Object.entries(imap).map(([k, v]) => [k, new URL(v, ROOT).href]));
register('data:text/javascript,' + encodeURIComponent(`const MAP = ${JSON.stringify(MAP)};
export async function resolve(spec, ctx, next) { return MAP[spec] ? { url: MAP[spec], shortCircuit: true } : next(spec, ctx); }`));
const { TUNING: T } = await import('../js/tuning.js?v=200');
const { gelMaterial, markGel } = await import('../js/render/gel.js?v=200');

let failed = 0, passed = 0;
const check = (claim, ok, detail = '') => { if (ok) { passed++; return; } failed++; console.log(`  ✗ ${claim}${detail ? ` — ${detail}` : ''}`); };

const lin = (c) => [c >> 16, (c >> 8) & 255, c & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const lab = ([r, g, b]) => { const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const BLIND = [[[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]], [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]]];
const seen = (m, v) => m.map((r) => Math.min(1, Math.max(0, r[0] * v[0] + r[1] * v[1] + r[2] * v[2])));
const far = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
const apart = (a, b) => far(lin(a), lin(b)), blind = (a, b) => Math.min(...BLIND.map((m) => far(seen(m, lin(a)), seen(m, lin(b)))));

// what each looks like from above, colour aside; what is not named is a plain dome or (by its family) a plain cube
const SHAPE = { pyra: 'wheel', botfly: 'wings', toro: 'spikes', bulwark: 'plate', draper: 'frame', shepherd: 'spire', ribbon: 'strip', slug: 'chain', bubbla: 'bubble', bambu: 'stalk', steama: 'valve', worma: 'worm', warden: 'ring', splitta: 'balls inside', glowa: 'lure' };
const BOSS = ['omega', 'prism', 'curbking', 'maw', 'blister', 'kettle', 'pike', 'berg', 'angler'], MINI = ['reddmini', 'purpmini'];   // a boss is met alone, a mini is its parent's
const ks = Object.keys(T.species).filter((k) => !BOSS.includes(k) && !MINI.includes(k)), shape = (k) => (T.species[k].mark ? `${T.species[k].family} ${T.species[k].mark.kind}` : SHAPE[k] ?? T.species[k].family);
{ const same = [], near = [], blindly = []; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const [a, b] = [ks[i], ks[j]], d = apart(T.species[a].color, T.species[b].color), twin = shape(a) === shape(b); if (twin && d < 25) same.push(`${a}/${b} ${d.toFixed(0)}`); if (d < 8) near.push(`${a}/${b} ${d.toFixed(0)}`); if (twin && blind(T.species[a].color, T.species[b].color) < 9) blindly.push(`${a}/${b}`); }
  check('two gels of one shape are never near one colour', !same.length, same.join(', '));
  check('and no two at all have the same', !near.length, near.join(', '));
  check('two of one shape are told apart by a red-green colour-blind eye too', !blindly.length, blindly.join(', ')); }
check('what everyone knows keeps its colour', ['globbo', 'yela', 'redd', 'purp', 'splitta', 'toro', 'orange'].map((k) => T.species[k].color.toString(16)).join() === 'ccaa,ffdd00,ff2211,cc44ff,88ff22,4488cc,ff8800');
check('a shield and a herd are the colour of what holds them up', T.species.warden.ring.color === T.species.warden.color && T.species.warden.spark.color === T.species.warden.color && T.species.shepherd.look.ring.color === T.species.shepherd.color);

// the three that were lost on their own floor: a second tone far from the first, in lightness or in hue
for (const [k, L] of [['skata', 40], ['glowa', 40], ['salma', 20]]) { const S = T.species[k], M = S.mark, dl = M ? Math.abs(lab(lin(S.color))[0] - lab(lin(M.color))[0]) : 0;
  check(`${k.toUpperCase()} has a second tone inside, ${L} lighter or darker at the least`, dl >= L, dl.toFixed(0));
  check(`and a big ${k.toUpperCase()} has the same one`, M && T.death.flesh.clear.kinds[k]?.color === M.color && T.death.flesh.clear.kinds[k].in === M.kind); }
// how it is made: one shader a species, not one a body, and no other gel's touched
{ const S = T.species.skata, plain = gelMaterial(S.color, 'cube', 1), a = markGel(gelMaterial(S.color, 'cube', 1), S.mark), b = markGel(gelMaterial(S.color, 'cube', 1), S.mark), after = gelMaterial(T.species.yela.color, 'cube', 1);
  check('a mark is a shader a species, shared by its bodies', a.colorNode === b.colorNode && a.emissiveNode === b.emissiveNode && a.transmissionNode && a.colorNode !== plain.colorNode);
  check('and a gel with none is drawn as it was', !plain.transmissionNode && after.colorNode === plain.colorNode && markGel(after, undefined).colorNode === plain.colorNode); }

console.log(failed ? `✗ colours: ${failed} of ${failed + passed} checks failed` : `✔ colours: ${passed} checks`);
process.exit(failed ? 1 : 0);
