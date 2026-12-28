// Flowsnow 2.0, top to bottom in miniature. The only file here that touches the page
// or the clock. What it is for, and what it is testing: ../../TWO.md.
import * as THREE from 'three';
import { terrain, height, lineOf, FORK, LIP, SLIDE_TO, DARK, VILLAGE, hollows, trees, houses } from './mountain.js?v=1';
import { createRide } from './ride.js?v=1';
import { Run } from './run.js?v=1';
import { Wall } from './wall.js?v=1';
import { Deform } from './deform.js?v=1';
import { Snowfield } from './snowfield.js?v=1';
import { Rider } from './rider.js?v=1';
import { CARRY, PANES, pane } from './lanterns.js?v=1';
import { uniforms, setEvening, domeMaterial, solidMaterial, paint, LAMPS } from './look.js?v=1';
import { snowSprayMaterial } from '../../js/snowmat.js?v=5';
import { lampVert, lampFrag, Wind } from '../../js/lights.js?v=2';
import { SnowSim } from '../../js/particles.js?v=2';
import { Rig } from '../../js/camera.js?v=2';
import { Input } from '../../js/input.js?v=2';
import { Audio } from '../../js/audio.js?v=2';

const WORDS = {
  en: { sub: 'bring the light down', press: 'press to ride', touch: 'left thumb steers · right thumb: hold to press down, tap to jump', keys: '← → steer · hold Space to press down, tap to jump · ↓ brake', hollow: 'press in the hollow', crest: 'let go over the top', good: 'yes', fork: '← deep snow · the ridge →', jump: 'hold through the lip', fall: 'two lanterns lost', bump: 'one shaken loose', slide: 'your landing set it off', stay: 'press to stay ahead of it', dark: 'ride by what you saved', took: n => ` · the snow took ${n}`, lit: n => n === CARRY ? 'every window is lit' : `${n} of ${CARRY} windows lit`, facts: (t, a, p) => `${t} s down · ${a} s in the air · ${p} good presses`, best: 'most so far', again: 'ride again' },
  fi: { sub: 'tuo valo alas', press: 'paina ja laske', touch: 'vasen peukalo ohjaa · oikea: pidä pohjassa ja ponnista, napauta ja hyppää', keys: '← → ohjaa · pidä välilyönti pohjassa ja ponnista, napauta ja hyppää · ↓ jarru', hollow: 'ponnista kuopassa', crest: 'päästä irti harjalla', good: 'juuri noin', fork: '← syvä lumi · harjanne →', jump: 'pidä pohjassa hyppyrin yli', fall: 'kaksi lyhtyä putosi', bump: 'yksi lyhty irtosi', slide: 'sinä laukaisit sen', stay: 'ponnista, niin pysyt edellä', dark: 'laske sillä valolla jonka toit', took: n => ` · lumi vei ${n}`, lit: n => n === CARRY ? 'joka ikkunassa on valo' : `${n} / ${CARRY} ikkunaa valaistu`, facts: (t, a, p) => `${t} s alas · ${a} s ilmassa · ${p} hyvää ponnistusta`, best: 'eniten tähän mennessä', again: 'laske uudestaan' },
  ja: { sub: '灯りを麓へ', press: '押してスタート', touch: '左の親指で曲がる・右は押し続けて踏み込む、軽く叩いてジャンプ', keys: '← → 曲がる・スペース長押しで踏み込む、短くでジャンプ・↓ ブレーキ', hollow: '谷で踏み込む', crest: '頂上で力を抜く', good: 'その調子', fork: '← 深雪 ・ 尾根 →', jump: '踏み切りまで押し続ける', fall: '灯籠を二つ落とした', bump: '灯籠が一つ外れた', slide: '着地で雪崩が起きた', stay: '踏み込んで逃げ切れ', dark: '残した灯りで滑る', took: n => `・雪に${n}個`, lit: n => n === CARRY ? 'すべての窓に灯りがついた' : `${CARRY}の窓のうち${n}に灯り`, facts: (t, a, p) => `${t}秒で麓へ・滞空${a}秒・良い踏み込み${p}回`, best: 'これまでで最多', again: 'もう一度' },
};
const Q = new URLSearchParams(`${location.search}&${location.hash.slice(1)}`);       // or after a #, for a page that cannot pass a query
const lang = ['fi', 'ja'].find(l => (Q.get('lang') ?? navigator.language ?? '').startsWith(l)) ?? 'en', T = WORDS[lang];
document.documentElement.lang = lang;
const $ = id => document.getElementById(id), BEST = 'flowsnow.two.best';
const low = Q.get('q') === 'low', LOOK = ['ink', 'vast', 'close'].find(l => l === Q.get('look'));       // three other ways the same evening could look, to choose between

const canvas = $('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900), u = uniforms();
const deform = new Deform(), ground = new Snowfield(scene, u, renderer, deform, low, LOOK === 'vast');
const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), domeMaterial(u)); dome.renderOrder = -2; dome.frustumCulled = false; scene.add(dome);
const rider = new Rider(scene, u), run = new Run(), lamps = run.lamps, slide = run.slide, wall = new Wall(scene, u, ground.hmap, low), sim = new SnowSim(low ? 1500 : 3200), rig = new Rig(), input = new Input(canvas), audio = new Audio(), wind = new Wind(scene);

// ---- what stands on the mountain ----
const place = new THREE.Object3D(); let forest, stood = null, wood = null;
function stand(geo, list, mat, set) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), inst = new Float32Array(list.length * 2);
  list.forEach((o, i) => { inst[i * 2] = o.tone ?? 0.5; set(o, place); place.updateMatrix(); m.setMatrixAt(i, place.matrix); });
  geo.setAttribute('aInst', new THREE.InstancedBufferAttribute(inst, 2)); m.frustumCulled = false; scene.add(m); return m;
}
{
  const cone = (r, h, y, hex, turn) => [new THREE.ConeGeometry(r, h, 9).rotateY(turn).translate(0, y, 0), hex];
  const parts = [[new THREE.CylinderGeometry(0.022, 0.034, 0.24, 6).translate(0, 0.1, 0), 0x4a3440]];
  for (let k = 0; k < 6; k++) { const r = 0.25 * (1 - k * 0.145), y = 0.25 + k * 0.128; parts.push(cone(r, 0.27 - k * 0.018, y + 0.03, k % 2 ? 0x35525a : 0x2c4750, k)); parts.push(cone(r * 0.74, 0.155 - k * 0.008, y + 0.098, 0xdfe2f2, k + 0.3)); }
  forest = stand(paint(parts), trees, solidMaterial(u, { instanced: true, rim: 0.35 }), (t, o) => { o.position.set(t.x, t.y, t.z); o.scale.setScalar(t.h); o.rotation.set((t.tone - 0.5) * 0.08, t.yaw, 0); });
  const box = (w, h, d, x, y, z, hex) => [new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex], roof = s => [new THREE.BoxGeometry(2.95, 0.34, 5.6).rotateZ(-s * 0.72).translate(s * 1.02, 3.32, 0), 0xe9eaf6];
  const gable = new THREE.CylinderGeometry(0, 2.0 * Math.SQRT2, 1.75, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1).translate(0, 3.35, 0); gable.scale(1, 1, 1.2);
  stand(paint([box(4, 3.4, 4.8, 0, 0.8, 0, 0x7a4238), [gable, 0x7a4238], roof(1), roof(-1), box(0.55, 1.5, 0.55, 0.9, 4.1, -1.2, 0x5b4a55), box(0.62, 1.5, 0.08, 0, 1.0, 2.44, 0x3d2630)]),
    houses, solidMaterial(u, { instanced: true, rim: 0.2 }), (h, o) => { o.position.set(h.x, h.y, h.z); o.scale.setScalar(h.size); o.rotation.set(0, h.yaw, 0); });
}
const panes = stand(paint([[new THREE.PlaneGeometry(0.86, 0.95), 0x1b1c38]]), Array.from({ length: CARRY }, (_, i) => pane(i)), solidMaterial(u, { instanced: true, side: THREE.DoubleSide, rim: 0 }), (w, o) => { o.position.set(w.x, w.y, w.z); o.scale.setScalar(w.size); o.rotation.set(0, w.yaw, 0); });

// only the trees near enough to see are drawn: they are in order down the hill, so that is a slice
function woods(d) {
  if (stood !== null && Math.abs(d - stood) < 12) return; stood = d;
  const at = forest.instanceMatrix, one = forest.geometry.attributes.aInst; wood ??= { m: at.array.slice(), i: one.array.slice() };
  let a = 0, b = trees.length; while (a < b && -trees[a].z < d - 75) a++; while (b > a && -trees[b - 1].z > d + (LOOK === 'vast' ? 1300 : low ? 210 : 270)) b--;
  at.array.set(wood.m.subarray(a * 16, b * 16)); one.array.set(wood.i.subarray(a * 2, b * 2)); forest.count = b - a; at.needsUpdate = one.needsUpdate = true;
}

// ---- lanterns and snow on screen ----
const LN = lamps.all.length + CARRY * 2, lp = new Float32Array(LN * 3), la = new Float32Array(LN * 2), lg = new THREE.BufferGeometry();
lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('aLamp', new THREE.BufferAttribute(la, 2));
const glow = (() => { const m = new THREE.Points(lg, new THREE.ShaderMaterial({ uniforms: u, vertexShader: lampVert, fragmentShader: lampFrag, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; })();
const sg = new THREE.InstancedBufferGeometry(); { const q = new THREE.PlaneGeometry(1, 1); sg.index = q.index; sg.setAttribute('position', q.attributes.position); }
const sd = new Float32Array(sim.max * 3);
sg.setAttribute('iPos', new THREE.InstancedBufferAttribute(sim.pos, 3)); sg.setAttribute('iVel', new THREE.InstancedBufferAttribute(sim.vel, 3)); sg.setAttribute('iData', new THREE.InstancedBufferAttribute(sd, 3));
const plume = new THREE.Mesh(sg, snowSprayMaterial(u)); plume.frustumCulled = false; plume.renderOrder = 4; scene.add(plume);

// ---- another way of drawing all of it, if one was asked for ----
const art = LOOK ? (await import(`./looks/${LOOK}.js?v=1`)).dress({ scene, camera, renderer, u, ground, dome, rider, lamps, glow, plume, forest, deform, sim, wall, wind, rig, low }) : null;
const show = () => (art ? art.draw() : renderer.render(scene, camera));
if (LOOK) document.documentElement.dataset.look = LOOK;

// ---- the run ----
let s, mode = 'title', time = 0, last = performance.now(), acc = 0, held = 0, grain = 0, veil = 0, air = 0, prev = null, said = new Set(), ends = 0, facts = null, shake = 0, slow = 0, glance = 0, hush = 0, roar = null;
let best = 0; try { best = Number(localStorage.getItem(BEST)) || 0; } catch { /* private */ }
const P = new THREE.Vector3(), E = new THREE.Vector3();
const say = (text, ms = 1300) => { const e = $('say'); e.textContent = text; e.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { e.style.opacity = 0; }, ms); };
const once = (key, text, ms) => { if (!said.has(key)) { said.add(key); say(text, ms); } };
const tone = (...a) => audio.ctx && audio._tone(...a);
const top = (x, z, up = 0.05) => height(x, z) + Math.max(0, deform.at(x, z)) + up;
const events = {
  pump(gain) {
    if (gain > 0.35) { tone(62, 0.34, Math.min(0.5, 0.2 + gain * 0.12)); tone(124, 0.12, 0.12, 'triangle'); navigator.vibrate?.(14); rig.kick = Math.max(rig.kick, Math.min(0.5, gain * 0.22)); if (-s.z > hollows[0] && !said.has('good')) once('good', T.good, 600); }
  },
  kicker() { if (-s.z > LIP - 4) { tone(392, 0.9, 0.1); } },
  pop() { audio.pop(); },
  land(impact, t, spins) {
    audio.land(impact, t, spins); deform.punch(s.x + s.vx * 0.02, s.z + s.vz * 0.02, 0.5 + impact * 0.06, Math.min(0.42, 0.10 + impact * 0.028));
    const n = Math.round(24 + impact * 16); sim.burst(n, s.x, top(s.x, s.z), s.z, 0, 1, 0, 2.2 + impact * 0.4, 1.1, 1.1, 0.7, 1); sim.burst(n * 2, s.x, top(s.x, s.z), s.z, 0, 0.8, 0, 3 + impact * 0.45, 1.2, 0.9, 0.05, 0);
    if (t > 0.5) { shake = Math.min(1, impact * 0.09); if (s.trick) say(s.trick, 1200); }
  },
  tumble() { audio.tumble(); lamps.drop(2); say(T.fall, 1200); sim.burst(160, s.x, top(s.x, s.z), s.z, 0, 1, 0, 3.6, 1.3, 1.6, 0.9, 1); },
  dive() { events.tumble(); },
  light(L, n) { audio.light((n - 1) % 8, n); sim.burst(18, L.x, L.y, L.z, 0, 0.5, 0, 2.6, 1.4, 0.7, 0.05, 0); },
  bump() { lamps.tail.length && say(T.bump, 900); tone(110, 0.2, 0.2, 'triangle'); shake = 0.6; },
  // your landing: a crack across the slope, one look at what it did, and go
  crack() { tone(48, 1.6, 0.6); tone(37, 2.4, 0.5); tone(1900, 0.07, 0.25, 'square'); navigator.vibrate?.([30, 40, 120]); shake = 1; glance = 1.7; say(T.slide, 1700); },
  eaten(p) {
    if (p) { lamps.loose.push({ ...p, vx: (sim.rand() - 0.5) * 3, vy: 4.5, t: 3.9 }); sim.burst(26, p.x, p.y, p.z, 0, 0.8, -0.6, 5, 1, 0.9, 0.5, 1); }
    tone(196, 0.5, 0.16, 'triangle'); tone(131, 0.7, 0.14); navigator.vibrate?.(24); shake = Math.max(shake, 0.35); const e = $('carry'); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit');
  },
  quiet() { hush = 1; },
  window(i) { audio.light(i % 8, 1); panes.geometry.attributes.aInst.setY(i, 1); panes.geometry.attributes.aInst.needsUpdate = true; },
  done() { mode = 'arrive'; ends = time; facts = [s.time.toFixed(1), s.airBest.toFixed(1), s.pumped, lamps.eaten]; },
};
function start() {
  s = run.reset(Number(Q.get('from')) || 0, Math.min(CARRY, Number(Q.get('carry')) || 0)); glance = hush = 0;
  deform.clear(); deform.follow(s.x, s.z); sim.count = 0; rider.fresh = true; prev = null; acc = 0; shake = 0; said.clear(); facts = null;
  const g = panes.geometry.attributes.aInst; for (let i = 0; i < CARRY; i++) g.setY(i, 0); g.needsUpdate = true;
  Object.assign(rig, { first: true, back: 0, kick: 0, hx: 0, hy: 0, hz: -1 });
  mode = 'play'; $('title').hidden = $('done').hidden = true; $('carry').hidden = false; $('say').style.opacity = 0; input.clearPending(); held = -1; audio.start();
}
function finish() {
  mode = 'done'; const lit = lamps.home, isBest = lit > best; if (isBest) { best = lit; try { localStorage.setItem(BEST, best); } catch { /* ok */ } }
  $('lit').textContent = T.lit(lit); $('facts').textContent = T.facts(...facts) + (facts[3] ? T.took(facts[3]) : '') + (isBest ? ` · ${T.best}` : '');
  $('done').hidden = false; $('carry').hidden = true; if (lit) audio.done(); input.clearPending();
}

function control(raw, dt) {
  const press = !!(raw.tuck || input.keys.has('Space') || raw.press) && held !== -1;
  let jump = false;
  if (held === -1 && !(raw.tuck || input.keys.has('Space'))) held = 0;           // the press that started the run is not a press
  if (press) held += dt; else { if (held > 0 && held < 0.2 && s.gain < 0.15) jump = true;          // a short press that drove you was a press
    if (held > 0) held = 0; }
  if (raw.jump && !press && held === 0 && !input.keys.has('Space') && s.gain < 0.15) jump = true;
  return { lean: raw.lean, press, brake: raw.brake, up: input.keys.has('ArrowUp') || input.keys.has('KeyW') ? 1 : 0, down: raw.brake, jump: jump || !!raw.pop, back: raw.back };
}
function lessons() {
  const d = -s.z;
  if (best < 12 || Q.has('teach')) {
    for (let k = 0; k < 2; k++) { if (d > hollows[k] - 9) once('h' + k, T.hollow, 800); if (d > hollows[k] + 6) once('c' + k, T.crest, 800); }
    if (d > LIP - 46) once('j', T.jump, 1500);
  }
  if (d > FORK - 12 && d < FORK + 20) once('f', T.fork, 2200);
  if (slide.on && slide.t > 2.2 && !slide.over) once('s', T.stay, 1700);
  if (d > DARK - 6 && lamps.tail.length) once('d', T.dark, 2200);
}
function physics(c, dt) {
  const d = -s.z, playing = mode === 'play';
  if (!playing) {                                            // home: the board finds its own way in
    c = { lean: Math.max(-0.6, Math.min(0.6, (Math.atan2(lineOf(d + 12) - s.x, 12) - s.yaw) * 1.5)), press: false, brake: s.speed > 3 ? 1 : 0, jump: false };
    if (s.grounded) { const k = Math.exp(-dt * (s.speed > 2 ? 0.75 : 3)); s.vx *= k; s.vy *= k; s.vz *= k; }
  }
  const px = s.x, pz = s.z, on = s.grounded;
  run.step(c, dt, events, playing);
  if (on && s.grounded && s.speed > 1.5) carve(px, pz, dt); else prev = null;
}
// what the board does to the snow, and the snow that leaves because of it
function carve(px, pz, dt) {
  const e = Math.abs(s.edge), skid = Math.abs(Math.sin(s.slip)), go = Math.min(1, s.speed / 6);
  const w = 0.12 + skid * 0.5 + (1 - e) * 0.05, deep = (0.05 + s.sink * 0.95 + e * 0.11 + s.press * Math.max(0, s.load - 1) * 0.03) * go;
  // dug from the nose, or the front half of the board rides inside the snow it has yet to move
  const nx = s.x + Math.sin(s.yaw) * 0.7 * Math.sign(Math.cos(s.slip) || 1), nz = s.z - Math.cos(s.yaw) * 0.7 * Math.sign(Math.cos(s.slip) || 1);
  if (!prev || Math.hypot(prev[0] - nx, prev[1] - nz) > 1.5) prev = [px, pz];
  deform.sweep(prev[0], prev[1], nx, nz, w, Math.min(0.6, deep), Math.min(0.42, deep * (0.45 + e * 0.6 + skid * 0.4)), -Math.sign(s.edge) * Math.min(1, e * 2)); prev = [nx, nz];
  rider.edge(s, P, E); P.y = top(P.x, P.z);
  grain += Math.min(1.6, s.spray + s.press * Math.max(0, s.load - 1) * 0.2) * (low ? 500 : 1500) * dt; let n = Math.floor(grain); grain -= n;
  if (n) sim.burst(n, P.x, P.y, P.z, E.x, E.y, E.z, 1.4 + s.speed * 0.28, 0.6, 0.8, 0.042, 0);
  veil += (Math.min(1, s.speed / 20) * (0.5 + s.spray) * 26 + s.sink * 70) * dt; n = Math.floor(veil); veil -= n;
  if (n) sim.burst(n, P.x, P.y, P.z, E.x * 0.5, 0.8, E.z, 1.2 + s.speed * 0.1, 0.8, 1.2, 0.55, 1);
}

// ---- the camera ----
const C = new THREE.Vector3(), A = new THREE.Vector3(); let chase = 0, high = 0, looking = false;
function look(dt) {
  if (mode === 'title') { const a = 2.5 + Math.sin(time * 0.12) * 0.5; C.set(s.x + Math.sin(a) * 5.4, 0, s.z + Math.cos(a) * 5.4); C.y = Math.max(s.y + 1.5, height(C.x, C.z) + 0.8); camera.position.copy(C); camera.fov = camera.aspect < 0.8 ? 62 : 46; camera.lookAt(s.x, s.y + 1.1, s.z); camera.updateProjectionMatrix(); return; }
  rig.aspect = camera.aspect; glance -= dt; rig.update(s, terrain, { back: glance > 0 || looking }, dt);
  C.set(rig.px, rig.py, rig.pz); A.set(rig.lx, rig.ly, rig.lz); let fov = rig.fov;
  A.y -= rig.back * 2.4;
  // in the dark, higher: the light lies on the way down, over the next edge
  high += (run.dark - high) * (1 - Math.exp(-dt * 0.9)); if (high > 0.01 && mode === 'play') { C.y += high * 2.7; C.x -= rig.hx * high * 1.2; C.z -= rig.hz * high * 1.2; A.y -= high * 1.1; }
  // chased: up and back a little, so its arms come into the sides of the picture
  chase += ((slide.on && !slide.over && glance <= 0 ? 0.45 + slide.near * 0.55 : 0) - chase) * (1 - Math.exp(-dt * 1.6));
  if (chase > 0.01) { C.y += chase * 1.5; C.x -= rig.hx * chase * 1.6; C.z -= rig.hz * chase * 1.6; fov += chase * 7; shake = Math.max(shake, chase * 0.16); }
  // a big air looks at where it is coming down, and gives you the sky as well
  air += ((!s.grounded && s.air > 0.3 ? 1 : 0) - air) * (1 - Math.exp(-dt * 3));
  if (air > 0.01) { const fall = Math.max(0, s.y - height(s.x, s.z)); C.y += air * 1.1; C.x -= rig.hx * air * 1.6; C.z -= rig.hz * air * 1.6; A.y -= air * Math.min(5, fall * 0.55); fov += air * 6; }
  if (mode !== 'play') { // and the village is looked at from above, all of it
    const k = Math.min(1, (time - ends) / 4.2), e = k * k * (3 - 2 * k), vz = -VILLAGE + 2, vx = lineOf(VILLAGE), tall = camera.aspect < 0.8;
    P.set(vx - 3 + Math.sin(time * 0.1) * 1.5, height(vx, vz) + (tall ? 13 : 9), vz + (tall ? 41 : 30)); C.lerp(P, e); E.set(vx, height(vx, vz) + (tall ? 2 : 2.4), vz - (tall ? 6 : 8)); A.lerp(E, e); fov += ((tall ? 62 : 50) - fov) * e;
  }
  if (shake > 0.01) { shake *= Math.exp(-dt * 7); C.y += Math.sin(time * 71) * shake * 0.14; C.x += Math.sin(time * 57) * shake * 0.08; }
  C.y = Math.max(C.y, height(C.x, C.z) + 0.55);
  camera.position.copy(C); camera.up.set(0, 1, 0); camera.lookAt(A); camera.rotateZ(mode === 'play' ? rig.roll : 0); camera.fov = fov; camera.updateProjectionMatrix();
}

// what the slide does to everything that is not the string
function avalanche(dt) {
  wall.update(slide, camera.aspect, s.x - lineOf(-s.z)); woods(-s.z); hush = Math.max(0, hush - dt / 5);
  const live = mode === 'play' && slide.on ? Math.max(0, 1 - slide.ended / 2.2) * Math.min(1, slide.t) : 0;
  u.uQuake.value.set(slide.d + 60, live * 0.028);
  if (audio.ctx) {
    if (!roar) { // one long low noise, louder and brighter the nearer it is
      const c = audio.ctx, b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), x = b.getChannelData(0); let v = 0; for (let i = 0; i < x.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.09; x[i] = v * 1.6; }
      const n = c.createBufferSource(); n.buffer = b; n.loop = true; roar = { f: c.createBiquadFilter(), g: c.createGain() }; roar.f.type = 'lowpass'; roar.g.gain.value = 0; n.connect(roar.f).connect(roar.g).connect(audio.master); n.start();
    }
    roar.f.frequency.setTargetAtTime(90 + slide.near * 620, audio.ctx.currentTime, 0.15); roar.g.gain.setTargetAtTime(live * (0.35 + slide.near * 0.65), audio.ctx.currentTime, 0.2);
  }
  // powder it throws ahead of itself, past you on both sides
  if (live > 0.3 && sim.rand() < dt * (low ? 25 : 60) * (0.3 + slide.near)) { const e = sim.rand() < 0.5 ? -1 : 1, x = s.x + e * (3 + sim.rand() * 9), z = s.z + 5 - sim.rand() * 5; sim.emit(x, height(x, z) + 0.3 + sim.rand() * 1.6, z, e * 0.5, 1.2 + sim.rand() * 2, s.vz * (0.9 + sim.rand() * 0.35), 1.5, 0.9 + sim.rand() * 1.2, 1); }
}

// ---- one frame of everything that is not the rules ----
function world(dt) {
  if (mode === 'arrive' && time - ends > 1.3 && !lamps.bringHome(dt, events) && time - ends > 4.4) finish();
  lamps.follow(mode === 'arrive' ? { ...s } : s, mode === 'arrive' && lamps.home ? 0 : dt, time, mode === 'play' ? run.dark : 0);
  deform.follow(s.x, s.z); rider.update(s, dt, time); look(dt);
  setEvening(u, mode === 'title' ? 12 : -s.z, scene, renderer); avalanche(dt);
  ground.update(s.x, s.z); dome.position.copy(camera.position);
  u.uCam.value.copy(camera.position); u.uTime.value = time; u.uRider.value.set(s.x, s.y + 0.8, s.z);
  // snow in the air
  for (let k = 0; k < 2; k++) if (sim.rand() < dt * (low ? 6 : 14)) { const x = camera.position.x + (sim.rand() - 0.5) * 40 + s.vx, z = camera.position.z + (sim.rand() - 0.5) * 40 + s.vz, y = camera.position.y + sim.rand() * 9 - 3; if (y > height(x, z) + 0.4) sim.emit(x, y, z, 0, -0.4, 0, 7, 0.06 + sim.rand() * 0.05, 2); }
  sim.wind[0] = Math.sin(time * 0.31) * 1.2; sim.wind[1] = -0.2; sim.wind[2] = 0.7; sim.step(dt, terrain);
  for (let i = 0; i < sim.count; i++) { sd[i * 3] = sim.age[i] / sim.life[i]; sd[i * 3 + 1] = sim.size[i]; sd[i * 3 + 2] = sim.kind[i]; }
  sg.instanceCount = sim.count; for (const a of ['iPos', 'iVel', 'iData']) { const at = sg.attributes[a]; at.clearUpdateRanges(); at.addUpdateRange(0, sim.count * 3); at.needsUpdate = true; }
  // lanterns: the picture, and the light the nearest of them throw
  let n = 0, k = 0; const near = [], put = (q, size, ph) => { lp[n * 3] = q.x; lp[n * 3 + 1] = q.y; lp[n * 3 + 2] = q.z; la[n * 2] = size; la[n * 2 + 1] = ph; n++; };
  lamps.all.forEach((L, i) => { if (lamps.got.has(i)) return; put(L, 2.2, i); const d = Math.hypot(L.x - camera.position.x, L.z - camera.position.z); if (d < 60) near.push([d, L, 0.85]); });
  lamps.tail.forEach((q, i) => put(q, q.to === undefined ? 0.6 * Math.min(1, Math.max(0, (Math.hypot(q.x - camera.position.x, q.z - camera.position.z) - 1.6) / 1.8)) : 1.3, i)); lamps.loose.forEach((q, i) => put(q, 1.2, i));
  lg.setDrawRange(0, n); lg.attributes.position.needsUpdate = lg.attributes.aLamp.needsUpdate = true;
  // the carried ones burn together: three groups along the string
  // ahead of you in the dark they are spread out, and every one of them counts for more
  const t = lamps.tail, far = lamps.lead, sets = far > 0.4 ? 6 : 3, take = Math.max(far > 0.4 ? 4 : 1, Math.ceil(t.length / sets)); const lampAt = (x, y, z, w) => { if (k < LAMPS) u.uLamp.value[k++].set(x, y, z, w); };
  for (let g = 0; g < sets && g * take < t.length; g++) { const part = t.slice(g * take, (g + 1) * take); let x = 0, y = 0, z = 0; for (const q of part) { x += q.x; y += q.y; z += q.z; } const c = part.length; lampAt(x / c, y / c + 0.25 + far * (0.8 + t.length * 0.075), z / c, 0.55 + 0.11 * c + far * c * (0.1 + t.length * 0.13)); }
  if (mode === 'arrive' || mode === 'done') for (let h = 0; h < houses.length && k < LAMPS; h++) { let c = 0, x = 0, y = 0, z = 0; for (let i = h * 4; i < h * 4 + 4; i++) if (lamps.lit[i]) { const w = pane(i); x += w.x + Math.sin(w.yaw) * 1.2; y += w.y; z += w.z + Math.cos(w.yaw) * 1.2; c++; } if (c) lampAt(x / c, y / c, z / c, 0.8 + c * 0.55); }
  near.sort((a, b) => a[0] - b[0]).forEach(([d, L, w]) => lampAt(L.x, L.y, L.z, w * (1 - d / 60))); while (k < LAMPS) u.uLamp.value[k++].set(0, -999, 0, 0);
  if (mode === 'play') wind.update(s, camera.position); else wind.mesh.visible = false;
  audio.update(s.speed * (1 - 0.8 * Math.min(1, hush * 1.6)), s.spray, Math.min(1, t.length / CARRY), !s.grounded, dt);
  $('count').textContent = t.length; art?.update(s, dt, time, mode);
}

// ---- keeping up: the picture gets softer before it gets slower ----
let ratio = Math.min(devicePixelRatio || 1, low ? 1 : 2), sum = 0, count = 0, fps = 0, calm = 0;
function size() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); u.uScale.value = renderer.domElement.height * 0.8; }
addEventListener('resize', size); size();
function pace(ms) {
  sum += ms; count++; if (sum < 1200) return; fps = count * 1000 / sum; sum = count = 0;
  if (Q.has('fps')) $('fps').textContent = `${fps.toFixed(0)} fps · ${ratio.toFixed(2)}x`;
  if (Q.has('hold')) return;
  if (fps < 50 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.85); calm = 0; size(); } else if (fps > 57 && ++calm > 8 && ratio < Math.min(devicePixelRatio || 1, 2) && !slow) { slow = 1; ratio = Math.min(2, ratio * 1.12); size(); }
}

const STEP = 1 / 120; let drive = null;
function advance(dt, raw) {
  time += dt; const c = control(raw, dt); looking = !!raw.back;
  if (mode === 'title' ? raw.start || raw.any : mode === 'done' && raw.start && time - ends > 6) { start(); c.press = c.jump = false; }      // what starts the run is not also the first push
  if (mode === 'play' || mode === 'arrive' || mode === 'done') {
    if (mode === 'play') lessons();
    for (acc += dt; acc >= STEP; acc -= STEP) { physics(c, STEP); c.jump = false; }
  }
  world(dt);
}
let halted = false;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; if (halted || document.hidden) return;
  pace(ms); advance(Math.min(0.05, ms / 1000), drive ?? input.read()); show();
}
$('sub').textContent = T.sub; $('press').textContent = T.press; $('how').textContent = matchMedia('(pointer: coarse)').matches ? T.touch : T.keys; $('again').textContent = T.again; $('again').addEventListener('click', start);
addEventListener('keydown', e => { if (e.code === 'KeyR' && mode !== 'title') start(); if (e.code === 'KeyM') { audio.start(); audio.setMuted(!audio.muted); } });
s = createRide(terrain, lineOf(-6), 6); s.vz = 0; s.edge = 0; deform.follow(s.x, s.z); world(1 / 60);
requestAnimationFrame(frame);

const idle = { lean: 0, tuck: 0, brake: 0, jump: false, back: false, any: false, start: false };
window.__f2 = {
  get s() { return s; }, get mode() { return mode; }, get fps() { return fps; }, lamps, slide, run, wall, deform, sim, terrain, rig, camera, renderer, u, ground, plume, lineOf,
  start, halt(on = true) { halted = on; }, draw() { show(); },
  // `seconds` of the game with nobody's clock but this one
  step(seconds, inp = {}, dt = 1 / 60) { for (let t = 0; t < seconds; t += dt) advance(dt, { ...idle, ...inp }); },
  best: () => best,
};
