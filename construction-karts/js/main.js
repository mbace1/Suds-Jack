// Construction Karts. Boots, runs the menus, and keeps the clock: the rules
// step sixty times a second whatever the screen manages.
import { THREE, U, loadTextures } from './gfx.js?v=6';
import { loadKarts, KartView } from './karts.js?v=6';
import { RaceView, loadAtlas, Chase } from './view.js?v=6';
import { Post } from './post.js?v=6';
import { Garage, photos } from './garage.js?v=6';
import { Hud, el, fmt } from './hud.js?v=6';
import { Input } from './input.js?v=6';
import * as snd from './audio.js?v=6';
import { t, setLang, lang, guess, LANGS } from './lang.js?v=6';
import { TRACKS } from './tracks.js?v=6';
import { buildTrack } from './track.js?v=6';
import { newRace, step, standings, rivals, DT, NOINPUT } from './sim.js?v=6';
import { DRIVERS, MACHINES, PAINTS, CLASSES, CUP, POINTS, ITEM_IDS } from './data.js?v=6';

const $ = (s) => document.querySelector(s), KEY = 'construction-karts', RULES = 4;
const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(KEY + k) ?? '{}') }; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {} };
const coarse = matchMedia('(pointer: coarse)').matches, calmOS = matchMedia('(prefers-reduced-motion: reduce)').matches;
const O = load('', { lang: guess(), music: true, sound: true, assist: coarse, autogas: coarse, calm: calmOS, quality: 'auto', pad: 'cross', cls: 'day', me: [{ driver: 'eeri', machine: 'dumptruck', paint: 'yellow' }, { driver: 'hopper', machine: 'compressor', paint: 'blue' }], track: 'groundworks', cups: 0 }), keep = () => save('', O), BEST = load('-best', {});
setLang(O.lang);
const Q = [{ shadow: 1024, msaa: 0, dof: false, refl: false, scale: 0.72, lod: true }, { shadow: 2048, msaa: 2, dof: true, refl: true, scale: 0.85, lod: false }, { shadow: 2048, msaa: 4, dof: true, refl: true, scale: 1, lod: false }];
let tier = 1, scaleK = 1, soft = false; const setTier = () => { tier = O.quality === 'low' ? 0 : O.quality === 'mid' ? 1 : O.quality === 'high' ? 2 : coarse ? 1 : 2; scaleK = 1; };
setTier();

const canvas = $('#c'), q = { ...Q[tier] }; let r, post, atlas, pics, garage, input, view = null, run = null, mode = 'boot', T0 = 0, W = 0, H = 0;
const applyQ = () => { Object.assign(q, Q[tier]); if (post) post.k = ''; if (view) { const s = view.sky.sun.shadow; s.mapSize.setScalar(q.shadow); s.map?.dispose(); s.map = null; } };
const resize = () => { const d = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt(3.7e6 / (innerWidth * innerHeight * d * d))); W = Math.max(2, Math.round(innerWidth * d * k)); H = Math.max(2, Math.round(innerHeight * d * k)); r.setSize(W, H, false); };

// ---- a race, live or replayed -------------------------------------------
const enc = (I) => (Math.round(I.steer * 32) + 32) * 256 + (I.gas ? 1 : 0) + (I.brake ? 2 : 0) + (I.drift ? 4 : 0) + (I.item ? 8 : 0) + (I.back ? 16 : 0) + (I.fwd ? 32 : 0) + (I.rewind ? 64 : 0);
const dec = (n) => ({ steer: ((n >> 8) - 32) / 32, gas: n & 1, brake: n >> 1 & 1, drift: n >> 2 & 1, item: n >> 3 & 1, back: n >> 4 & 1, fwd: n >> 5 & 1, rewind: n >> 6 & 1 });
const pack = (a) => { let s = ''; for (let i = 0; i < a.length;) { let n = 1; while (a[i + n] === a[i]) n++; s += (s ? ',' : '') + a[i].toString(36) + (n > 1 ? '*' + n.toString(36) : ''); i += n; } return s; }, unpack = (s) => s.split(',').flatMap((x) => { const [v, n] = x.split('*'); return Array(n ? parseInt(n, 36) : 1).fill(parseInt(v, 36)); });
const seedNow = () => (Date.now() ^ performance.now() * 1000) >>> 1 & 0xffffff;
const swap = (R, o) => { view?.dispose(); view = new RaceView(r, R, { q, atlas }); view.cams = o; return view; };

class Run {
  constructor(o) { // o: {track, cls, mode, who, seed, log, players}
    this.o = o; this.replay = !!o.log; this.players = o.players ?? 1; this.log = o.log ?? Array.from({ length: this.players }, () => []); this.T = buildTrack(TRACKS[o.track], o.cls === 'mirror'); this.R = newRace(this.T, { seed: o.seed, who: o.who, cls: o.cls, mode: o.mode, noItems: o.mode === 'trial' });
    this.me = this.R.karts.filter((k) => k.human >= 0).sort((a, b) => a.human - b.human); this.acc = 0; this.t = 0; this.pre = this.replay || o.attract ? 0 : 4.2; this.done = false; this.slow = 1;
    const cams = this.replay || o.attract ? [new Chase()] : this.me.map(() => new Chase(this.players > 1 ? 56 : 62)); swap(this.R, cams); this.tv = this.replay || o.attract ? { t: 99, n: 0 } : null; this.focus = this.me[0] ?? this.R.karts[4];
    $('#ui').textContent = ''; this.hud = null; if (o.attract) { this.pre = 0; for (let i = 0; i < 60 * (3.2 + (o.warm ?? 7)); i++) step(this.R); this.R.ev.length = 0; this.focus = this.R.karts.find((k) => k.rank === 6); }
    else if (this.replay) { const b = el('div', 'bars', null, $('#ui')); b.style.position = 'absolute'; b.style.inset = 0; el('div', 'replay', `${t('replayT')} · ${t('skip')}`, $('#ui')); }
    else { this.plate = el('div', 'bars', null, $('#ui')); this.plate.style.cssText = 'position:absolute;inset:0'; const p = el('div', 'plate', null, this.plate); el('b', '', t(o.track), p); el('span', '', t(o.track + 'T'), p); }
    if (o.mode === 'trial' && !this.replay) { const g = BEST[ghostKey(o)]; if (g?.log) { this.G = newRace(this.T, { seed: g.seed, who: [g.who], cls: o.cls, mode: 'trial', noItems: true }); this.gl = unpack(g.log); this.gv = new KartView(g.who).addTo(view.scene); this.gp = { ...this.G.karts[0] }; for (const m of [this.gv.mat, this.gv.dmat]) { m.transparent = true; m.opacity = 0.42; m.depthWrite = true; } this.gv.near.traverse((m) => { m.castShadow = false; }); this.gv.far.castShadow = false; } }
  }
  begin() { this.pre = 0; this.plate?.remove(); this.plate = null; this.hud = new Hud($('#ui'), this.R, this.me, pics.item); this.hud.ghost = this.G?.karts[0]; $('#touch').hidden = !(input.touch.on && this.players === 1); $('#tRew').hidden = this.o.mode === 'clockout'; document.documentElement.classList.toggle('thumbs', !$('#touch').hidden); $('#pauseBtn').hidden = false; input.drain(); }
  frame(dt, now) {
    this.t += dt; const R = this.R; if (this.pre > 0) { this.pre -= dt; if (this.pre <= 0) this.begin(); }
    else { this.acc += dt * this.slow; let n = 0; const cap = __ck.blind ? 60 : 6; while (this.acc >= DT && n++ < cap) { this.acc -= DT; this.tick(); } if (n > cap) this.acc = 0; }
    view.update(Math.min(1, this.acc / DT), dt, now); if (this.gv) { this.gv.update(this.G.karts[0], this.gp, this.acc / DT, dt, now, view.cams[0].c.position, this.G); this.gv.group.visible = this.gv.group.visible && this.G.tick > 0; this.gv.blob.visible = false; }
    this.cameras(dt, now); this.hud?.update();
    if (!this.tv) this.me.forEach((k, i) => snd.engine(i, k, this.pre <= 0 && !this.done));
    if (R.over && !this.done && R.overT > (R.mode === 'trial' ? 2.4 : 3.2)) { this.done = true; if (this.o.attract) attract(); else if (this.replay) this.o.end(); else this.o.end(this); }
    if (this.o.attract && !this.done && this.t > 45) { this.done = true; attract(); }
  }
  tick() {
    const R = this.R; view.tick(); let I;
    if (this.replay) { I = this.log.map((l) => dec(l[R.tick] ?? l[l.length - 1] ?? 8192)); if (R.tick >= this.log[0].length + 200) R.over = true; }
    else if (!this.o.attract) I = this.me.map((k, n) => { const i = input.read(n, this.players); if ((O.autogas || input.used === 'touch') && this.players === 1 && !i.brake) i.gas = 1; if (R.t < -2 && (O.autogas || input.used === 'touch')) i.gas = 0; this.look ??= []; this.look[n] = i.rear; const c = enc(i); this.log[n].push(c); return dec(c); });
    step(R, I); for (const e of R.ev) { view.event(e, this.tv ? [] : this.me.map((k) => k.human)); this.hear(e); } R.ev.length = 0;
    if (this.G && !this.G.over) { const g = this.G; Object.assign(this.gp, { x: g.karts[0].x, y: g.karts[0].y, z: g.karts[0].z, h: g.karts[0].h, vy: g.karts[0].vy, gy: g.karts[0].gy }); step(g, [dec(this.gl[g.tick] ?? 8192)]); g.ev.length = 0; }
  }
  hear(e) {
    if (this.o.attract) return; const R = this.R, k = e.k >= 0 ? R.karts[e.k] : null, mine = k && (this.tv ? k === this.focus : k.human >= 0), n = mine ? Math.max(0, k.human) : 0, x = k ? k.x : e.x, z = k ? k.z : e.z, v = mine ? 1 : x == null ? 1 : Math.max(0, 1 - view.nearest(x, z) / 46) ** 1.6 * 0.6, H2 = this.hud, rum = (a, b, c) => mine && !this.tv && input.rumble(n, a, b, c);
    switch (e.t) {
      case 'count': snd.play('count'); H2?.say(-1, String(e.n), 'big hot', 850); break; case 'go': snd.play('go'); H2?.say(-1, t('start'), 'big', 1000); snd.music(R.T.closed ? R.T.id : 'groundworks'); break;
      case 'boost': snd.play('boost', v); rum(0.5, 0.8, 200); break; case 'spark': snd.play('spark', v, e.n); rum(0, 0.35, 70); break; case 'hop': if (mine) snd.play('hop'); break; case 'jump': case 'spring': snd.play('jump', v); break; case 'trick': snd.play('trick', v); break; case 'land': snd.play('land', v * Math.min(1, 0.3 + e.a)); rum(0.5, 0.2, 90); break;
      case 'stomp': snd.play('stomp', v); break; case 'bounce': snd.play('bounce', v); rum(0.6, 0.4, 160); break; case 'box': snd.play('box', v); break; case 'got': if (mine) snd.play('got'); break; case 'bolt': if (mine) snd.play('bolt'); break; case 'throw': snd.play('throw', v); break; case 'hit': snd.play('hit', v); rum(1, 0.7, 380); break; case 'pop': case 'block': snd.play('pop', v); break; case 'boom': snd.play('boom', Math.max(0.35, v)); break; case 'wallhit': snd.play('wall', v); rum(0.7, 0.2, 130); break; case 'bump': snd.play('bump', v * 0.8); break; case 'rail': case 'wall': snd.play('rail', v); break; case 'glide': snd.play('glide', v); break; case 'horn': snd.play('horn', v); break; case 'vent': snd.play('vent', v); break; case 'splat': snd.play('splat', v); break; case 'thump': snd.play('thump', v); break; case 'fall': snd.play('fall', v); break; case 'power': snd.play('power'); break; case 'stall': if (mine) snd.play('lose', 0.5); break;
      case 'ball': snd.play('warn'); this.me.forEach((m, i) => m.rank === 1 && H2?.say(i, t('incoming'), 'hot sub', 1800)); break;
      case 'lap': if (mine) { const last = e.lap === R.T.laps; snd.play(last ? 'final' : 'lap'); if (last) { H2?.say(n, t('final'), 'hot', 1900); snd.music(R.T.id, 1.13); } } break;
      case 'build': if (e.lap > 1 && (R.T.ribs.some((q2) => q2.lapOpen === e.lap) || R.T.ramps.some((p) => p.lap === e.lap))) { snd.play('build'); setTimeout(() => H2?.say(-1, t('built'), 'sub hot', 2100), 900); } break;
      case 'cut': H2?.say(-1, `${e.keep} ${t('cut')}`, 'sub hot', 1700); snd.play('lap'); break; case 'out': if (mine) { H2?.say(n, t('out'), '', 2600); snd.play('lose'); } break; case 'finish': if (mine) { H2?.say(n, t('finish'), 'hot', 2600); snd.play('finish'); rum(0.4, 0.8, 500); } break;
    }
  }
  cameras(dt, now) {
    if (this.tv) { const V = view.cams[0], c = V.c, tv = this.tv, k = this.focus, v = view.karts[k.id]; tv.t += dt; const far = Math.hypot(c.position.x - v.x, c.position.z - v.z); if (tv.t > 7 || (tv.k === 'side' && tv.t > 1.6 && far > 48)) { tv.t = 0; tv.k = ['side', 'chase', 'side', 'heli', 'front'][tv.n++ % 5]; if (this.o.attract && tv.n > 1 && tv.n % 2) this.focus = this.R.karts.find((q2) => q2.rank === 2 + tv.n % 9 && !q2.out) ?? k; if (tv.k === 'side') { const M = this.T.main, i = M.wrap(k.mi + 24), s = M.curv?.[i] > 0 ? 1 : -1, l = M.half[i] + M.sh[i] - 1; tv.p = [M.x[i] + M.rx[i] * l * s, M.y[i] + 1.7 + (tv.n % 3) * 1.6, M.z[i] + M.rz[i] * l * s]; } if (tv.k === 'chase') V.init = false; tv.a = tv.n; }
      if (tv.k === 'chase') { V.update(k, v, dt, now, view.W, { calm: true }); return; } let fov = 40; if (tv.k === 'side') { c.position.set(...tv.p); fov = Math.max(16, Math.min(58, 900 / Math.max(14, far))); } else { const a = tv.k === 'heli' ? tv.a + now * 0.22 : v.h + (tv.k === 'front' ? 0.35 : 2), d = tv.k === 'heli' ? 19 : 7.5; c.position.set(v.x + Math.cos(a) * d, v.y + (tv.k === 'heli' ? 11 : 1.7), v.z + Math.sin(a) * d); } tv.f = tv.t === 0 ? fov : tv.f + (fov - tv.f) * Math.min(1, dt * 6); c.fov = tv.f; c.up.set(0, 1, 0); c.lookAt(v.x, v.y + 1, v.z); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return; }
    view.cams.forEach((V, n) => { const k = this.me[n], v = view.karts[k.id], c = V.c;
      if (this.pre > 0) { const u = 1 - this.pre / 4.2, M = this.T.main; let i, h, d; if (u < 0.55) { const w = u / 0.55; i = M.wrap(Math.floor(M.n * (0.38 + w * 0.06))); h = 15 - w * 3; d = 0; } else { const w = (u - 0.55) / 0.45, e = 1 - (1 - w) ** 3; const a = v.h + 2.4 - e * 2.4 + Math.PI; const D = 15 - e * 8; c.position.set(v.x + Math.cos(a) * D, v.y + 7 - e * 4.3, v.z + Math.sin(a) * D); c.up.set(0, 1, 0); c.lookAt(v.x, v.y + 1.2, v.z); c.fov = 50; c.updateProjectionMatrix(); c.updateMatrixWorld(true); V.init = false; return; } c.position.set(M.x[i] + M.rx[i] * d, M.y[i] + h, M.z[i] + M.rz[i] * d); const j = M.wrap(i + 34); c.up.set(0, 1, 0); c.lookAt(M.x[j], M.y[j], M.z[j]); c.fov = 58; c.updateProjectionMatrix(); c.updateMatrixWorld(true); return; }
      if (k.fin || k.out) { V.o = (V.o ?? 0) + dt; const a = v.h + Math.PI + Math.min(2.6, V.o * 1.5) + V.o * 0.12, d = k.out ? 9 : 6.6; c.position.set(v.x + Math.cos(a) * d, v.y + 2.1, v.z + Math.sin(a) * d); c.fov = 46; c.up.set(0, 1, 0); c.lookAt(v.x, v.y + 1.1, v.z); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return; }
      V.update(k, v, dt, now, view.W, { back: this.look?.[n], calm: O.calm }); });
  }
  draw(now) {
    const n = view.cams.length, wide = W / H > 0.9, w = n > 1 && wide ? W >> 1 : W, h = n > 1 && !wide ? H >> 1 : H, s = q.scale * scaleK; post.q.refl = q.refl && n === 1; post.size(Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s)), n);
    view.cams.forEach((V, i) => { V.c.aspect = w / h; V.c.updateProjectionMatrix(); const k = this.tv ? this.focus : this.me[i], v = view.karts[k.id], go = !this.tv && this.pre <= 0 && !O.calm && !k.fin; V.sp = (V.sp ?? 0) + ((go ? (k.boostT > 0 ? 1 : Math.max(0, k.v / 60 - 0.35)) : 0) - (V.sp ?? 0)) * 0.12; view.focus = k; const fly = this.pre > 4.2 * 0.45, d = V.c.position.distanceTo(new THREE.Vector3(v.x, v.y, v.z)); view.draw(post, V.c, [wide && n > 1 ? i * w : 0, !wide && n > 1 ? (1 - i) * h : 0, w, h], i, { speed: V.sp, at: fly ? null : { x: v.x, y: v.y, z: v.z }, focus: this.tv ? [d * 0.55, d * 0.4 + 0.1, d * 1.35 + 5, 38] : fly ? [6, 5, 90, 160] : undefined }); });
  }
}

// ---- modes --------------------------------------------------------------
O.me.forEach((m, i) => { if (!DRIVERS.some((d) => d.id === m.driver)) m.driver = i ? 'hopper' : 'ade'; if (!MACHINES.some((q) => q.id === m.machine)) m.machine = 'dumptruck'; }); // a rider who has left the crew
const ghostKey = (o) => `${o.track}-${o.cls}-v${RULES}`; let cup = null;
const humans = (n) => O.me.slice(0, n).map((m, i) => ({ ...m, human: i, assist: O.assist && n === 1, auto: O.autogas && n === 1, uid: 'p' + i }));
const field = (players, seed, at = 14) => { const h = humans(players), a = rivals(seed, 24 - players, h).map((w, i) => ({ ...w, uid: 'c' + i })); a.splice(at, 0, ...h); return a; };
function attract() { const id = CUP[Math.floor(Math.random() * 4)], seed = seedNow(); run = new Run({ track: id, cls: 'rush', mode: 'race', who: rivals(seed, 24, []).map((w, i) => ({ ...w, uid: i })), seed, attract: true, warm: 4 + Math.random() * 20 }); }
function race(o) { closeMenu(); mode = 'race'; snd.stopMusic(); O.cls = o.cls; O.track = o.track; keep(); run = new Run({ seed: o.seed ?? seedNow(), ...o, end: finish }); warm(); }
const warm = () => { try { r.compile(view.scene, view.cams[0].c); } catch {} };
const start = (g) => { if (g.kind === 'cup') { const seed = seedNow(); cup = { n: 0, cls: g.cls, pts: {}, who: field(1, seed), seed }; race({ track: CUP[0], cls: g.cls, mode: 'race', who: cup.who }); } else if (g.kind === 'clock') race({ track: 'haul', cls: g.cls, mode: 'clockout', who: field(1, seedNow(), 12) }); else if (g.kind === 'trial') race({ track: g.track, cls: g.cls, mode: 'trial', who: humans(1) }); else race({ track: g.track, cls: g.cls, mode: 'race', who: field(g.kind === 'two' ? 2 : 1, seedNow()), players: g.kind === 'two' ? 2 : 1 }); };
let G = { kind: 'cup', cls: 'day', track: 'groundworks' };
function finish(u) {
  mode = 'menu'; [0, 1].forEach((n) => snd.engine(n, null, false)); $('#touch').hidden = true; $('#pauseBtn').hidden = true; document.documentElement.classList.remove('thumbs'); u.hud?.remove(); u.hud = null; const o = u.o, st = standings(u.R).map((k) => ({ k, w: o.who[k.id] })); snd.music('menu');
  if (o.mode === 'trial') { const key = ghostKey(o), tm = u.me[0].fin, old = BEST[key]; const nb = tm && (!old || tm < old.t); if (nb) { BEST[key] = { t: tm, seed: o.seed, who: o.who[0], log: pack(u.log[0]) }; save('-best', BEST); } return results(u, null, tm, nb, old?.t); }
  if (cup) st.forEach((s, i) => { cup.pts[s.w.uid] = (cup.pts[s.w.uid] ?? 0) + (POINTS[i] ?? 1); }); results(u, st);
}
const nm = (w) => `${DRIVERS.find((d) => d.id === w.driver).name} · ${MACHINES.find((m) => m.id === w.machine).name}`;
function table(up, rows) { const b = el('div', 'res', null, up); b.tabIndex = -1; rows.forEach((x) => { const d = el('div', x.w.human >= 0 ? 'me' : '', null, b); el('span', 'n', x.n, d); const i = el('img', '', null, d); i.src = pics.driver[x.w.driver]; i.alt = ''; el('span', '', nm(x.w), d); el('span', 't', x.t ?? '', d); el('em', '', x.p ?? '', d); }); requestAnimationFrame(() => { const m = b.querySelector('.me'); if (m) b.scrollTop = Math.max(0, m.offsetTop - b.clientHeight / 2); }); return b; }
function results(u, st, tm, nb, old) {
  const o = u.o, again = () => { cup = null; race({ ...o, seed: seedNow(), log: undefined }); };
  show((m) => { m.className = 'on shade'; if (!st) { el('h2', '', nb ? t('newBest') : t('time'), m); el('div', 'logo', fmt(tm), m); el('p', 'tag', old ? `${t('best')} ${fmt(Math.min(old, tm || 1e9))}` : '', m); } else { el('h2', '', `${t('results')} · ${t(o.track)}`, m); table(m, st.map((s, i) => ({ n: i + 1, w: s.w, t: s.k.fin ? fmt(s.k.fin) : s.k.out ? '–' : '', p: cup ? '+' + POINTS[i] : '' }))); }
    const l = el('div', 'list', null, m); if (cup) btn(l, t(cup.n < 3 ? 'nextRace' : 'podium'), () => cupNext(st), 'go'); else btn(l, t('again'), again, 'go'); btn(l, t('replay'), () => { const back = () => { if (mode !== 'replay') return; mode = 'menu'; $('#ui').textContent = ''; results(u, st, tm, nb, old); snd.music('menu'); }; closeMenu(); mode = 'replay'; run = new Run({ ...o, log: u.log, end: back }); run.stop = back; warm(); }); btn(l, t('quit'), home); }, null);
}
function cupNext(st) {
  const rank = [...cup.who].sort((a, b) => cup.pts[b.uid] - cup.pts[a.uid]), rows = rank.map((w, i) => ({ n: i + 1, w, p: cup.pts[w.uid] }));
  if (cup.n < 3) return show((m) => { m.className = 'on shade'; el('h2', '', `${t('cup')} · ${cup.n + 1}/4`, m); table(m, rows); const l = el('div', 'list', null, m); btn(l, `${t('nextRace')}: ${t(CUP[cup.n + 1])}`, () => { cup.n++; cup.who = st.map((s) => s.w); race({ track: CUP[cup.n], cls: cup.cls, mode: 'race', who: cup.who }); }, 'go'); }, null);
  if (rank.findIndex((w) => w.human >= 0) < 3) { O.cups++; keep(); snd.play('finish'); } mode = 'podium'; garage.show(rank.slice(0, 3), true); show((m) => { m.className = 'on'; el('h2', '', t('podium'), m); el('div', 'grow', null, m); table(m, rows).style.maxHeight = '34vh'; const l = el('div', 'list', null, m); btn(l, t('quit'), home, 'go'); }, null);
}

// ---- menus --------------------------------------------------------------
let onBack = null; const menu = $('#menu');
const btn = (up, label, fn, cls = '', sub) => { const b = el('button', 'b ' + cls, null, up); el('span', '', label, b); if (sub) el('small', '', sub, b); b.addEventListener('click', () => { snd.unlock(); snd.play('ok'); fn(b); }); return b; };
function show(build, back, focus) { menu.textContent = ''; menu.className = 'on'; onBack = back; build(menu); if (back) { const b = btn(menu, t('back'), back, 'back'); b.style.marginTop = '.9em'; b.dataset.back = 1; } (typeof focus === 'string' ? menu.querySelector(focus) : null ?? menu.querySelector('.go') ?? menu.querySelector('button'))?.focus({ preventScroll: true }); menu.scrollTop = 0; input.drain(); }
function closeMenu() { menu.className = ''; menu.textContent = ''; onBack = null; document.activeElement?.blur?.(); input.drain(); }
function title() { mode = 'menu'; show((m) => { m.className = 'on shade'; const d = el('div', 'title', null, m); el('div', 'logo', null, d).innerHTML = 'CONSTRUCTION<br>KARTS'; el('p', 'tag', t('tag'), d); const l = el('div', 'list', null, d); btn(l, t('play'), home, 'go'); const f = el('div', 'foot', null, d); f.style.marginTop = '1em'; for (const [c, n] of [['fi', 'Suomi'], ['en', 'English'], ['ja', '日本語']]) btn(f, n, () => { O.lang = c; setLang(c); keep(); title(); }, 'back' + (lang() === c ? ' sel' : '')).lang = c; }, null); }
function home() { cup = null; if (mode === 'podium' || !run?.o.attract) { $('#ui').textContent = ''; attract(); } mode = 'menu'; snd.music('menu'); show((m) => { m.className = 'on shade'; const d = el('div', 'title', null, m), l = el('div', 'list home', null, d); for (const k of ['cup', 'clock', 'trial', 'single', 'two']) btn(l, t(k), () => { G.kind = k; pickClass(); }, '', t(k + 'T')); btn(l, t('how'), how); btn(l, t('options'), () => options(home)); }, title); }
function pickClass() { show((m) => { m.className = 'on shade'; el('h2', '', t(G.kind), m); const l = el('div', 'list', null, m); for (const c of CLASSES) btn(l, t(c.id), () => { G.cls = c.id; G.kind === 'cup' || G.kind === 'clock' ? pickKart(0) : pickTrack(); }, O.cls === c.id ? 'sel' : '', t(c.id + 'T')); }, home, '.sel'); }
function pickTrack() { show((m) => { m.className = 'on dim'; el('h2', '', t('track'), m); const l = el('div', 'list wide trk', null, m); for (const id of G.kind === 'trial' ? CUP : [...CUP, 'haul']) { const best = BEST[ghostKey({ track: id, cls: G.cls })]; const b = btn(l, t(id), () => { G.track = id; pickKart(0); }, 'pic' + (O.track === id ? ' sel' : ''), G.kind === 'trial' && best ? `${t('best')} ${fmt(best.t)}` : t(id + 'T')); const i = new Image(); i.src = `./assets/2d/track_${id}.webp?v=3`; i.alt = ''; b.prepend(i); } }, pickClass, '.sel'); }
function pickKart(n) {
  mode = 'garage'; const me = O.me[n], two = G.kind === 'two', back = () => { if (n) pickKart(0); else { mode = 'menu'; G.kind === 'cup' || G.kind === 'clock' ? pickClass() : pickTrack(); } }; garage.show([me]);
  show((m) => { const g = el('div', 'garage', null, m); if (two) el('h2', '', t(n ? 'p2' : 'p1'), g); const name = el('div', 'name', '', g), st = el('div', 'stats', null, g), bars = {}; for (const k of ['speed', 'accel', 'turn', 'weight', 'dirt']) { el('span', '', t(k), st); bars[k] = el('i', '', null, el('u', '', null, st)); } const draw = () => { name.textContent = nm(me); const M = MACHINES.find((q2) => q2.id === me.machine); for (const k in bars) bars[k].style.width = M[k] * 20 + '%'; };
    const row = (k, list, make) => { el('h3', '', t(k), g); const d = el('div', 'row', null, g); for (const x of list) { const b = el('button', 'i ' + (me[k] === x.id ? 'sel' : ''), null, d); make(b, x); b.setAttribute('aria-label', x.name ?? x.id); b.addEventListener('click', () => { snd.unlock(); snd.play('ok'); me[k] = x.id; keep(); d.querySelectorAll('.sel').forEach((q2) => q2.classList.remove('sel')); b.classList.add('sel'); garage.show([me]); garage.pop(); draw(); }); } };
    const pic = (s) => (b, x) => { const i = el('img', '', null, b); i.src = s[x.id]; i.alt = ''; }; row('driver', DRIVERS, pic(pics.driver)); row('machine', MACHINES, pic(pics.machine)); row('paint', PAINTS, (b, x) => { b.classList.add('sw'); b.style.background = x.hex; }); draw(); const f = el('div', 'foot', null, g); btn(f, two && !n ? t('next') : t('go'), () => two && !n ? pickKart(1) : start(G), 'go'); }, back, '.go');
}
function options(back) { const re = (i) => { options(back); menu.querySelectorAll('.opt')[i]?.focus(); }, sw = (k) => () => { O[k] = !O[k]; }, cyc = (k, a) => () => { O[k] = a[(a.indexOf(O[k]) + 1) % a.length]; }; show((m) => { m.className = 'on dim'; el('h2', '', t('options'), m); const l = el('div', 'list wide', null, m); [['assist', t(O.assist ? 'on' : 'off'), sw('assist')], ['autogas', t(O.autogas ? 'on' : 'off'), sw('autogas')], ['pad', t(O.pad), cyc('pad', ['cross', 'trig'])], ['music', t(O.music ? 'on' : 'off'), sw('music')], ['sound', t(O.sound ? 'on' : 'off'), sw('sound')], ['calm', t(O.calm ? 'on' : 'off'), sw('calm')], ['quality', t(O.quality), cyc('quality', ['auto', 'low', 'mid', 'high'])], ['lang', { fi: 'Suomi', en: 'English', ja: '日本語' }[lang()], () => { O.lang = LANGS[(LANGS.indexOf(lang()) + 1) % 3]; setLang(O.lang); }]].forEach(([k, v, fn], i) => { const b = btn(l, t(k), () => { fn(); keep(); snd.level(O.sound ? 1 : 0, O.music ? 1 : 0); if (k === 'quality') { setTier(); applyQ(); } re(i); }, 'opt'); el('em', '', v, b); }); }, back, '.opt'); }
function how() { show((m) => { m.className = 'on dim'; el('h2', '', t('how'), m); const u = el('ul', 'how', null, m); t('howL').forEach((x) => el('li', '', x, u)); const k = el('div', 'keys how', null, m), pad = input.pads.length || input.used === 'pad', tr = O.pad === 'trig'; for (const [a, b, c] of [['kGas', tr ? 'R2 / RT' : '✕ / A', 'W ↑'], ['kDrift', tr ? 'R1 / RB' : 'R2 / RT', 'Space'], ['kItem', tr ? 'L1 / LB' : 'L2 / LT', 'E'], ['kBrake', tr ? 'L2 / LT' : '○ / B', 'S ↓'], ['kBack', tr ? '○ / B' : '□ / X', 'Q'], ['kRew', '△ / Y', 'R'], ['pause', 'Options / Start', 'Esc']]) { const p = el('p', '', t(a), k); el('i', '', pad ? b : `${c} · ${b}`, p); } }, home); }
function pause() { if (mode !== 'race' || !run || run.R.over) return; mode = 'pause'; [0, 1].forEach((n) => snd.engine(n, null, false)); $('#touch').hidden = true; const res = () => { closeMenu(); mode = 'race'; $('#touch').hidden = !(input.touch.on && run.players === 1 && run.pre <= 0); T0 = 0; }; show((m) => { m.className = 'on dim'; const d = el('div', 'title', null, m); el('h2', '', t('pause'), d); const l = el('div', 'list', null, d); btn(l, t('resume'), res, 'go'); if (!cup) btn(l, t('restart'), () => race({ ...run.o, seed: seedNow() })); btn(l, t('options'), () => options(() => { mode = 'race'; pause(); })); btn(l, t('quit'), () => { leave(); home(); }); }, null); onBack = res; }
function leave() { $('#pauseBtn').hidden = true; $('#touch').hidden = true; document.documentElement.classList.remove('thumbs'); run?.hud?.remove(); if (run) run.o = { ...run.o, attract: false }; }

// move the focus to the nearest button that way
function nav(d) {
  if (d === 'ok') { const a = document.activeElement; if (a && menu.contains(a) && a.tagName === 'BUTTON') a.click(); else (menu.querySelector('.go') ?? menu.querySelector('.sel') ?? menu.querySelector('button'))?.click(); return; } if (d === 'back') { if (onBack) { snd.play('back'); onBack(); } return; } if (d === 'start') return;
  const L = [...menu.querySelectorAll('button')], a = document.activeElement; if (!L.length) return; if (!L.includes(a)) { L[0].focus(); return; } const A = a.getBoundingClientRect(), ax = (A.left + A.right) / 2, ay = (A.top + A.bottom) / 2; let b = null, s = 1e9; for (const n of L) { if (n === a) continue; const B = n.getBoundingClientRect(), dx = (B.left + B.right) / 2 - ax, dy = (B.top + B.bottom) / 2 - ay, m = d === 'up' ? -dy : d === 'down' ? dy : d === 'left' ? -dx : dx; if (m < 8) continue; const o = d === 'up' || d === 'down' ? Math.max(0, B.left - A.right, A.left - B.right) + Math.abs(dx) * 0.12 : Math.max(0, B.top - A.bottom, A.top - B.bottom) * 4 + Math.abs(dy); const v = m + o * 2.2; if (v < s) { s = v; b = n; } } if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); snd.play('move'); }
}

// ---- the clock ----------------------------------------------------------
// A frame under 20 a second counts by itself: four in a row and the picture goes
// straight to the light one, then smaller. One alone is a hitch and is ignored.
let slowN = 0, fastN = 0, crawl = 0, last = 0, rest = 0; const lighter = () => { if (tier > 0) { tier = 0; applyQ(); } else if (scaleK > 0.5) scaleK = Math.max(0.5, scaleK - 0.25); };
const perf = (dt) => { if (O.quality !== 'auto' || document.hidden || mode === 'boot') return; if (dt >= 0.05) { if (dt < 4 && ++crawl >= 4) { crawl = 0; lighter(); } return; } crawl = 0; if (dt > 0.0245) slowN++; else fastN++; if (slowN + fastN < 100) return; if (slowN > 55) { if (tier > 0) { tier--; applyQ(); } else if (scaleK > 0.6) scaleK -= 0.12; } slowN = fastN = 0; };
function loop(ms) {
  requestAnimationFrame(loop);
  // no graphics card: the race behind the menu is a picture, so it may not keep the buttons waiting
  if (soft && mode === 'menu' && O.quality === 'auto') { if (ms < rest) { for (const d of input.poll(ms)) nav(d); return; } rest = ms + 2500; } const now = ms / 1000, raw = last ? now - last : 1 / 60; last = now; const dt = Math.min(0.05, Math.max(0.001, raw)); perf(raw); if (r.domElement.width !== W) resize();
  r.info.reset(); const n = input.poll(ms); input.grab = mode === 'race' || mode === 'replay'; if (mode === 'race') { if (input.start) pause(); else if (run.pre > 0 && n.includes('ok') && run.t > 0.4) run.pre = 0.001; } else if (mode === 'replay') { if (n.some((x) => x === 'ok' || x === 'back' || x === 'start')) run.stop(); } else if (menu.className) { for (const d of n) { nav(d); if (!menu.className) break; } if (mode === 'pause' && input.start && n.includes('start')) onBack?.(); }
  document.documentElement.classList.toggle('racing', mode === 'race' || mode === 'replay');
  if (mode === 'garage' || mode === 'podium') { garage.update(dt, now); const s = q.scale * scaleK; post.q.refl = false; post.size(Math.round(W * s), Math.round(H * s), 1); garage.draw(post, [0, 0, W, H], now); } else if (run) { if (mode !== 'pause') run.frame(dt, now); if (!__ck.blind) run.draw(now); }
  snd.tick();
}
async function boot() {
  $('#load').textContent = t('loading'); $('#tDrift').textContent = t('DRIFT'); $('#tItem').textContent = t('ITEM'); $('#tRew').textContent = t('REW'); const bar = (p) => { $('#bar').style.width = p * 100 + '%'; };
  try { r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch { $('#load').textContent = t('noGL'); return; }
  const gl = r.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'); soft = O.quality === 'auto' && /swiftshader|llvmpipe|software|basic render/i.test(String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '')); if (soft) { tier = 0; scaleK = 0.5; Object.assign(q, Q[0]); }
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false; r.info.autoReset = false; resize(); addEventListener('resize', resize); input = new Input(O); post = new Post(r, q); let n = 0; await Promise.all([loadTextures(), loadKarts(() => bar(++n / 30)), loadAtlas().then((a) => { atlas = a; }), document.fonts.load('20px "Lilita One"').catch(() => {})]);
  const breathe = () => new Promise((ok) => setTimeout(ok, 0));   // between the long steps, so a press on the way home is heard
  await breathe(); pics = photos(r); await breathe(); garage = new Garage(r); await breathe(); input.bindTouch($('#tSteer'), { drift: $('#tDrift'), item: $('#tItem'), brake: $('#tBrake'), rewind: $('#tRew') }); document.documentElement.classList.toggle('coarse', coarse); snd.level(O.sound ? 1 : 0, O.music ? 1 : 0); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => { snd.unlock(); if (mode === 'menu') snd.music('menu'); }, { passive: true }); $('#pauseBtn').addEventListener('click', pause); canvas.addEventListener('pointerdown', () => { if (mode === 'replay') run.stop(); else if (mode === 'race' && run.pre > 0 && run.t > 0.4) run.pre = 0.001; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  attract(); bar(1); await breathe(); requestAnimationFrame((ms) => { loop(ms); requestAnimationFrame(() => { $('#veil').classList.add('off'); title(); }); });
}
window.__ck = { get mode() { return mode; }, get run() { return run; }, get view() { return view; }, get post() { return post; }, get tier() { return tier; }, opts: O, best: BEST, info: () => r.info.render, start, set g(v) { G = v; } };
window.__tokoTable = { pause, resume: () => { if (mode === 'pause') onBack?.(); }, recap: () => run && !run.o.attract ? { track: run.o.track, place: run.me[0]?.rank } : null };
boot();
