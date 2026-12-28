/**
 * Hyper Dagger 2.0 world board — a Google Apps Script web app on a Sheet you own.
 * One board for each season and rules number. Every row carries the run itself, so
 * anyone can watch it in the game; the game checks that it comes out as it says.
 *
 * To turn it on (about 3 minutes):
 *   1. Make a Google Sheet (any name).
 *   2. Extensions → Apps Script, delete the stub, paste this whole file, save.
 *   3. Deploy → New deployment → "Web app":
 *        Execute as:      Me
 *        Who has access:  Anyone     (the game sends without an account)
 *   4. Put the deployment's /exec address into ADDRESS in hyperdagger/two/js/board.js.
 * With ADDRESS empty the game makes no request and shows nothing about a board.
 *
 * To take a row away, delete it in the sheet. To change this script and keep the
 * address: Manage deployments → edit → new version.
 * What a row holds: when, season, rules, seconds, flow, three letters, the run.
 * No names, no accounts, no addresses.
 */
const SHEET = 'runs', KEEP = 100, CELL = 45000, CELLS = 4;   // a cell of a sheet holds 50,000 characters, so a run is cut over four
const HEAD = ['id', 'at', 'season', 'rules', 't', 'flow', 'name', 'end', 'run', 'b1', 'b2', 'b3', 'b4'];
const SEASONS = ['ember', 'sea', 'road'];

function answer(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let s = book.getSheetByName(SHEET);
  if (!s) { s = book.insertSheet(SHEET); s.getRange(1, 1, s.getMaxRows(), HEAD.length).setNumberFormat('@'); s.appendRow(HEAD); }
  return s;
}
/** Every row without its run, best first. `line` is where it stands in the sheet. */
function rows(s) {
  const n = s.getLastRow() - 1;
  if (n < 1) return [];
  return s.getRange(2, 1, n, 8).getValues().map(function (r, i) {
    return { id: String(r[0]), season: String(r[2]), rules: Number(r[3]), t: Number(r[4]), flow: Number(r[5]), name: String(r[6]), end: String(r[7]), line: i + 2 };
  }).filter(function (r) { return r.t > 0; }).sort(function (a, b) { return b.t - a.t || b.flow - a.flow || a.line - b.line; });
}
function of(all, season, rules) { return all.filter(function (r) { return r.season === season && r.rules === rules; }); }
function between(x, a, b) { return typeof x === 'number' && isFinite(x) && x >= a && x <= b; }

/** What is wrong with it, or '' when it looks like a run. Whether it IS one, the game finds out by playing it. */
function wrong(name, run) {
  if (!/^[A-Z]{1,3}$/.test(name)) return 'name';
  if (!run || SEASONS.indexOf(run.s) < 0 || !between(run.r, 1, 9999) || !between(run.v, 1, 999)) return 'season';
  if (run.seed !== 7 || run.at !== 0 || run.gems !== 0) return 'not from the start';
  if (!between(run.t, 1, 300) || !between(run.ticks, 1, 3100000) || Math.abs(run.ticks / 10000 - run.t) > 0.1) return 'time';
  if (!between(run.flow, 0, 1) || !between(run.steps, 1, 200000)) return 'flow';
  if (typeof run.end !== 'string' || !/^[\w.,-]{5,200}$/.test(run.end)) return 'end';
  if (typeof run.b !== 'string' || run.b.length > CELL * CELLS || !/^[A-Za-z0-9+/]{8,}={0,2}$/.test(run.b)) return 'run';
  return '';
}

/** {name, run} → {place} | {already: true} | {no: why} */
function doPost(e) {
  let o;
  try { o = JSON.parse(e.postData.contents); } catch (x) { return answer({ no: 'text' }); }
  const run = o && o.run, name = String((o && o.name) || ''), why = wrong(name, run);
  if (why) return answer({ no: why });
  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (x) { return answer({ no: 'busy' }); }
  try {
    const s = sheet(), mine = of(rows(s), run.s, run.r);
    if (mine.some(function (r) { return r.end === run.end; })) return answer({ already: true });   // the same run does not stand there twice, whoever sends it
    const place = 1 + mine.filter(function (r) { return r.t > run.t || r.t === run.t && r.flow >= run.flow; }).length;
    if (place > KEEP) return answer({ place: place });
    const head = {}; ['v', 's', 'r', 'seed', 'at', 'gems', 't', 'ticks', 'flow', 'over', 'by', 'steps', 'end', 'z'].forEach(function (k) { head[k] = typeof run[k] === 'string' ? run[k].slice(0, 200) : run[k]; });
    head.hits = (Array.isArray(run.hits) ? run.hits : []).slice(0, 4).map(function (h) { return [Number(h && h[0]) || 0, String((h && h[1]) || '').slice(0, 20)]; });
    const row = [Utilities.getUuid(), new Date().toISOString(), run.s, String(run.r), String(run.t), String(run.flow), name, run.end, JSON.stringify(head)];
    for (let i = 0; i < CELLS; i++) row.push(run.b.slice(i * CELL, (i + 1) * CELL));
    s.getRange(s.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
    const worst = mine[KEEP - 1]; if (worst) s.deleteRow(worst.line);
    return answer({ place: place });
  } finally { lock.releaseLock(); }
}

/** ?season=ember&rules=1 → {top: [{id, name, t, flow}], count}   ·   ?run=<id> → {run} */
function doGet(e) {
  const q = (e && e.parameter) || {}, s = sheet(), all = rows(s);
  if (q.run) {
    const r = all.filter(function (x) { return x.id === String(q.run); })[0];
    if (!r) return answer({ no: 'gone' });
    const c = s.getRange(r.line, 9, 1, 1 + CELLS).getValues()[0], run = JSON.parse(c[0]);
    run.b = c.slice(1).join('');
    return answer({ run: run });
  }
  const list = of(all, String(q.season), Number(q.rules));
  return answer({ count: list.length, top: list.slice(0, 10).map(function (r) { return { id: r.id, name: r.name, t: r.t, flow: r.flow }; }) });
}
