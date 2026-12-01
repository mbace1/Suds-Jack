// Bare-node gate for the dead-air Ink stories (ink/*.ink → js/ink/*.js).
//   node radiofree/test/ink.mjs
// 1. the compiled modules are what the sources compile to (no stale story ships);
// 2. every story, in every language, under every combination of dug secrets,
//    is walked down EVERY choice path to END with the shipping runtime;
// 3. the three languages offer the same choices in the same places — a
//    translation that drops a question is a different conversation;
// 4. a choice about a secret appears only once that secret is dug up.
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const { Story } = await imp('vendor/ink-2.3.2.mjs');
const { DROPS } = await imp('js/deadair.js');

let pass = 0, fail = 0;
const ok = (name, cond, info = '') => {
  if (cond) { pass++; console.log('  ok  ', name); }
  else { fail++; console.log('  FAIL', name, info); }
};

console.log('compiled');
let current = true;
try { execFileSync('node', [path.join(ROOT, 'tools/ink.mjs'), '--check'], { stdio: 'pipe' }); }
catch { current = false; }
ok('js/ink/ is what ink/ compiles to', current, 'run: node radiofree/tools/ink.mjs');

const LANGS = ['en', 'fi', 'ja'];
const SECRETS = DROPS.map(d => d.secret.replace(/-/g, '_'));
const stories = {};
for (const l of LANGS) stories[l] = (await imp(`js/ink/handler.${l}.js`)).default;

// Walk every path. Returns the "shape": at each choice point, how many
// choices there were, depth-first — identical across languages or the
// conversations differ.
function walk(json, flags) {
  const shape = [], lines = [], errors = [];
  let ends = 0;
  const start = new Story(json);
  start.onError = (m) => errors.push(m);
  const dug = SECRETS.filter(s => flags[s]).length;
  start.variablesState.dug = dug;
  start.variablesState.total = SECRETS.length;
  for (const s of SECRETS) start.variablesState[s] = !!flags[s];
  const rec = (st, depth) => {
    if (depth > 40) { errors.push('runaway'); return; }
    while (st.canContinue) lines.push(st.Continue().trim());
    const n = st.currentChoices.length;
    shape.push(n);
    if (!n) { ends++; return; }
    const saved = st.state.ToJson();
    for (let i = 0; i < n; i++) {
      st.state.LoadJson(saved);
      lines.push('> ' + st.currentChoices[i].text);
      st.ChooseChoiceIndex(i);
      rec(st, depth + 1);
    }
  };
  rec(start, 0);
  return { shape: shape.join(','), lines, errors, ends, first: null };
}

console.log('\nevery path, every language, every state of the drops');
const combos = [];
for (let m = 0; m < 1 << SECRETS.length; m++)
  combos.push(Object.fromEntries(SECRETS.map((s, i) => [s, !!(m & (1 << i))])));
let walked = 0, worst = null;
const shapes = {};
for (const flags of combos) {
  const tag = SECRETS.filter(s => flags[s]).join('+') || 'none';
  for (const l of LANGS) {
    const r = walk(stories[l], flags);
    walked++;
    if (r.errors.length || !r.ends || r.lines.some(x => !x || /[{}]/.test(x)))
      worst = worst || `${l} ${tag}: ${r.errors.join(' | ') || r.lines.find(x => !x || /[{}]/.test(x)) || 'no END'}`;
    (shapes[tag] = shapes[tag] || {})[l] = r.shape;
  }
}
ok(`${walked} walks reach END with no error, no empty line and no unfilled {var}`, !worst, worst);
const split = Object.entries(shapes).filter(([, s]) => new Set(Object.values(s)).size > 1);
ok('fi and ja offer exactly the choices en does, everywhere', !split.length,
  split.map(([t, s]) => `${t}: ` + LANGS.map(l => `${l} ${s[l].split(',').length} steps`).join(' / ')).join('; '));

console.log('\nthe secrets open the conversation');
const firstChoices = (l, flags) => {
  const st = new Story(stories[l]);
  st.variablesState.dug = SECRETS.filter(s => flags[s]).length;
  for (const s of SECRETS) st.variablesState[s] = !!flags[s];
  while (st.canContinue) st.Continue();
  return st.currentChoices.length;
};
const none = Object.fromEntries(SECRETS.map(s => [s, false]));
const all = Object.fromEntries(SECRETS.map(s => [s, true]));
ok('nothing dug: three things to say', firstChoices('en', none) === 3, String(firstChoices('en', none)));
ok('one more thing to ask about per secret dug up',
  SECRETS.every(s => firstChoices('en', { ...none, [s]: true }) === 4) && firstChoices('en', all) === 3 + SECRETS.length);
const opening = (l, flags) => { const st = new Story(stories[l]);
  st.variablesState.dug = SECRETS.filter(s => flags[s]).length;
  for (const s of SECRETS) st.variablesState[s] = !!flags[s];
  return st.ContinueMaximally(); };
ok('the opening counts what was dug', /1 of 3/.test(opening('en', { ...none, [SECRETS[0]]: true })), opening('en', { ...none, [SECRETS[0]]: true }));
ok('fi and ja do not open in English', LANGS.slice(1).every(l => !/Most people|archive/i.test(opening(l, none))));

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
