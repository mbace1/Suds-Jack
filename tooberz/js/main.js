// MAIN — the couch: who is sitting where, the lobby, the HUD, the loop.
// The only file that touches the DOM. The sim owns the rules, the view the look.

import { Sim, initPhysics, DT, noInput, MAX_TUBERS } from './sim.js?v=1';
import { View, COLORS } from './view.js?v=1';
import { Input } from './input.js?v=1';
import { Audio } from './audio.js?v=1';
import * as R from './river.js?v=1';

export const VERSION = 1;
const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search);

const input = new Input(), audio = new Audio();
let view, sim = null, mode = 'boot';     // lobby | play | pause | results
let seats = [];                          // device ids, in the order they sat down
let bots = 2;                            // CPU tubers filling the river
let lobbyT = 0, seedN = +(qs.get('seed') || 0) || (Date.now() % 9973) + 1;
let devOf = [];                          // tuber id → device (or null for a bot)
let acc = 0, last = 0, lastCount = 9;
const inputs = [];
const scr = { x: 0, y: 0, on: false };

// ── screens ────────────────────────────────────────────────────────────────
function show(m) {
  mode = m;
  $('lobby').hidden = m !== 'lobby';
  $('pause').hidden = m !== 'pause';
  $('results').hidden = m !== 'results';
  $('hud').hidden = $('cards').hidden = !(m === 'play' || m === 'pause');
  if (m !== 'play') $('big').textContent = '';
}

function newSim(players, countdown) {
  if (sim) sim.free();
  sim = new Sim({ seed: seedN, players, countdown });
  view.setSim(sim);
  acc = 0;
  $('labels').innerHTML = '';
  tags = sim.tubers.map((t, i) => {
    if (!devOf[i]) return null;
    const el = document.createElement('div');
    el.className = 'tag'; el.textContent = t.name; el.style.background = COLORS[t.color % COLORS.length];
    $('labels').appendChild(el);
    return el;
  });
}
let tags = [];

function toLobby() {
  devOf = [];
  seedN = (seedN * 31 + 7) % 9973 + 1;
  newSim([0, 1, 2, 3].map(i => ({ color: i, bot: true, name: 'CPU' })), 0);   // the attract river
  lobbyT = 5;                              // seats are kept between rivers; give the couch a breath
  show('lobby');
  drawLobby();
}

function drawLobby() {
  const devs = input.devices(), html = [];
  for (let i = 0; i < 4; i++) {
    const d = seats[i];
    if (d) html.push(`<div class="seat in" style="background:${COLORS[i]}"><b>P${i + 1}</b>${input.label(d)}<br>ready!</div>`);
    else html.push(`<div class="seat"><b>P${i + 1}</b>SPACE · ENTER · pad A<br>to join</div>`);
  }
  $('seats').innerHTML = html.join('');
  $('bots').innerHTML = `CPU tubers: <b>${Math.min(bots, MAX_TUBERS - seats.length)}</b> &nbsp;·&nbsp; <span class="keys"><b>B</b> / <b>Y</b> to change</span>` +
    (devs.length > 2 ? ` &nbsp;·&nbsp; ${devs.length - 2} pad${devs.length > 3 ? 's' : ''} found` : '');
}

function startRun() {
  const players = seats.map((d, i) => ({ color: i, name: 'P' + (i + 1), bot: false }));
  devOf = seats.slice();
  const nb = Math.min(bots, MAX_TUBERS - players.length);
  for (let i = 0; i < nb; i++) players.push({ color: players.length, name: 'CPU', bot: true });
  newSim(players, 3);
  lastCount = 9;
  $('cards').innerHTML = sim.tubers.map((t, i) =>
    `<div class="card" style="border-top-color:${COLORS[t.color % COLORS.length]}"><small>${t.name}${t.bot ? ' ' + (i + 1 - seats.length) : ''}</small><b id="sc${i}">0</b><small class="st" id="st${i}"></small><div class="pull"><i id="pl${i}"></i></div></div>`).join('');
  $('dots').innerHTML = sim.tubers.map((t, i) => `<i class="dot" id="dt${i}" style="background:${COLORS[t.color % COLORS.length]}"></i>`).join('');
  show('play');
}

function showResults() {
  const rows = sim.standings(), team = sim.teamScore();
  let best = +(localStorage.getItem('tooberzBest') || 0);
  const fresh = team > best;
  if (fresh) { best = team; localStorage.setItem('tooberzBest', String(best)); }
  $('res-title').textContent = sim.finished ? 'WASHED UP!' : 'OUT OF TIME!';
  $('res-team').textContent = `TEAM ${team}` + (fresh ? ' — NEW BEST!' : ` · best ${best}`);
  $('res-table').innerHTML = '<tr><th></th><th>SCORE</th><th>FINISH</th><th>DUCKS</th><th>DUNKS</th><th>SWIMS</th></tr>' + rows.map(t =>
    `<tr><td><i style="background:${COLORS[t.color % COLORS.length]}"></i>${t.name}</td><td><b>${t.score}</b></td><td>${t.place ? ['1st', '2nd', '3rd', '4th', '5th', '6th'][t.place - 1] + ' ' + fmt(t.finishT) : '—'}</td><td>${t.stats.ducks}</td><td>${t.stats.dunks}</td><td>${t.stats.swims}</td></tr>`).join('');
  show('results');
}

const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;

// ── things that float up off the river ─────────────────────────────────────
function pop(text, e, cls = '') {
  view.toScreen(e.x, e.y + 1, e.z, scr);
  if (!scr.on) return;
  const el = document.createElement('div');
  el.className = 'pop ' + cls; el.textContent = text;
  el.style.left = scr.x + 'px'; el.style.top = scr.y + 'px';
  $('labels').appendChild(el);
  setTimeout(() => el.remove(), 950);
}
function big(text) { const b = $('big'); b.textContent = text; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }

function drain() {
  for (const e of sim.events) {
    view.event(e);
    if (mode === 'lobby') continue;        // the attract river is silent
    audio.event(e);
    if (e.t === 'pop') pop('+' + e.pts, e, e.gold ? 'gold' : '');
    else if (e.t === 'dunk') pop(e.why === 'shot' ? 'DUNKED!' : e.why === 'flip' ? 'FLIPPED!' : 'WIPEOUT!', e);
    else if (e.t === 'rescue') pop('RESCUED', e);
    else if (e.t === 'finish') pop(['1ST!', '2ND!', '3RD!', '4TH', '5TH', '6TH'][e.place - 1], e, 'gold');
    else if (e.t === 'go') { big('GO!'); setTimeout(() => { if ($('big').textContent === 'GO!') $('big').textContent = ''; }, 800); }
    else if (e.t === 'done') setTimeout(() => { if (mode === 'play' && sim.phase === 'done') showResults(); }, 1800);
  }
  sim.events.length = 0;
}

function hud() {
  $('time').textContent = fmt(sim.time);
  $('team').textContent = 'TEAM ' + sim.teamScore();
  sim.tubers.forEach((t, i) => {
    $('sc' + i).textContent = t.score;
    $('st' + i).textContent = t.finished ? 'FINISHED' : !t.seated ? 'SWIMMING!' : '';
    $('pl' + i).style.width = (t.charge * 100 | 0) + '%';
    $('dt' + i).style.left = Math.max(0, Math.min(100, (t.s - R.START_S) / (R.LENGTH - R.START_S) * 100)) + '%';
  });
  if (sim.phase === 'count') {
    const c = Math.ceil(sim.countT);
    if (c !== lastCount && c > 0) { lastCount = c; big(String(c)); audio.event({ t: 'tick' }); }
  }
}

function placeTags() {
  sim.tubers.forEach((t, i) => {
    const el = tags[i];
    if (!el) return;
    const p = t.rider.translation();
    view.toScreen(p.x, p.y + 1.15, p.z, scr);
    el.style.display = scr.on ? '' : 'none';
    el.style.left = scr.x + 'px'; el.style.top = scr.y + 'px';
  });
}

// ── the loop ───────────────────────────────────────────────────────────────
function advance(steps, edge = true) {
  for (let k = 0; k < steps; k++) {
    for (let i = 0; i < sim.tubers.length; i++) {
      const d = devOf[i];
      if (d) input.read(d, inputs[i] || (inputs[i] = noInput()), edge && k === 0);
    }
    sim.step(inputs);
    drain();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  input.poll();
  if (input.hit.size || input.padHit.some(h => Object.values(h).some(Boolean))) audio.wake();
  if (input.hit.has('KeyM')) $('mute').textContent = audio.toggle() ? 'OFF' : 'ON';

  if (mode === 'lobby') {
    let changed = false;
    for (const d of input.devices()) {
      if (input.pressed(d, 'join') && !seats.includes(d) && seats.length < 4) { seats.push(d); changed = true; audio.event({ t: 'join' }); }
      else if (input.pressed(d, 'back') && seats.includes(d)) { seats = seats.filter(x => x !== d); changed = true; }
      if (input.pressed(d, 'bot')) { bots = (bots + 1) % 6; changed = true; }
    }
    if (changed) { lobbyT = 4; drawLobby(); }
    if (seats.length) {
      lobbyT -= dt;
      $('count').textContent = `Dropping in… ${Math.max(1, Math.ceil(lobbyT))}`;
      if (lobbyT <= 0) startRun();
    } else $('count').textContent = 'Press your sling button to join';
    if (sim.phase === 'done') toLobby();
  } else if (mode === 'play') {
    if (input.anyPressed('pause')) show('pause');
  } else if (mode === 'pause') {
    if (input.anyPressed('pause') || input.padHit.some(h => h[0])) show('play');
    else if (input.hit.has('KeyR') || input.padHit.some(h => h[3])) startRun();
    else if (input.hit.has('KeyQ') || input.padHit.some(h => h[1])) toLobby();
  } else if (mode === 'results') {
    if (input.anyPressed('join')) toLobby();
  }

  if (mode === 'lobby' || mode === 'play' || mode === 'results') {
    acc += dt;
    const steps = Math.min(4, Math.floor(acc / DT));
    acc -= steps * DT;
    if (acc > DT * 2) acc = 0;
    advance(steps);
  }
  if (mode === 'play' || mode === 'pause') { hud(); audio.setRiver(R.rapid(-view.focus.z)); }
  else audio.setRiver(0);
  placeTags();
  view.update(mode === 'pause' ? 0 : dt);
  input.endFrame();
}

// ── boot ───────────────────────────────────────────────────────────────────
await initPhysics();
view = new View($('world'));
addEventListener('resize', () => view.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') show('pause'); });
$('mute').textContent = audio.muted ? 'OFF' : 'ON';
toLobby();
if (qs.has('auto')) { bots = Math.max(1, Math.min(6, +qs.get('auto') || 4)); seats = []; devOf = []; }
requestAnimationFrame(t => { last = t; frame(t); });

// Toko's table pauses the river while he talks
window.__tokoTable = { pause() { if (mode === 'play') show('pause'); }, resume() { if (mode === 'pause') show('play'); } };

// The seam the gates drive. `advance` steps the SIM, not the clock: a
// software-rendered frame takes most of a second, and a river cannot be
// tested at four frames a second.
window.__tz = {
  VERSION, R, COLORS, input, audio,
  get sim() { return sim; }, get view() { return view; }, get mode() { return mode; }, get seats() { return seats; },
  debug: {
    start(humans = ['kb1'], nBots = 2) { seats = humans.slice(); bots = nBots; startRun(); },
    advance(n) { advance(n, false); },
    lobby: toLobby,
    results: showResults,
  },
};
