// GL NEWS · Toko the newscaster, as CLIPS for splicing with gameplay (owner, 5 Dec: "plan and make clips that Grok Bot
// can use to splice in with gameplay"). One 3D studio set, the clay Toko (toko/js/toko3d.js: the traced master face,
// nothing added) at the news desk, in any of the nine carrier colours. Every clip is a pure function of t.
//   ?clip=<name>&color=<STICKER key>&layout=desk|slot|head
//   desk  full-frame host shots, 1080×1920, to cut between gameplay
//   slot  the same set with a 16:9 SLOT (x60 y250 960×540) left transparent for gameplay; Toko below it
//   head  Toko alone on a transparent 720×720 canvas, for a corner picture-in-picture
// No text but the GL NEWS sign: the clips are language-free, the words come from the edit.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Post } from '../../clay/welcome/lib/post.js';
import { makeToko3D } from '../../../../../toko/js/toko3d.js';
import { STICKER } from '../../../../../toko/js/palette.js';

const Q = new URLSearchParams(location.search), CLIP = Q.get('clip') || 'idle', COLOR = (Q.get('color') || 'PINK').toUpperCase(), LAYOUT = Q.get('layout') || 'desk';
const FONT_DIR = Q.get('fonts') || '../../am/' + encodeURIComponent('代码工程') + '/lib/fonts/';
const W = LAYOUT === 'head' ? 720 : 1080, H = LAYOUT === 'head' ? 720 : 1920, FPS = 30, TAU = Math.PI * 2;
const GROUND = STICKER[COLOR] || STICKER.PINK;   // the ACCENT: lights, sign, tie
// the mask: ?mask=white puts the face in the accent colour on a paper-white disc (the sticker sheet's other way round)
const PAPER = Q.get('mask') === 'white', DISC = PAPER ? '#f1eee6' : GROUND, INK = PAPER ? GROUND : '#f4f1ea';
const LOOK = Q.get('look') || 'b';   // a: single-breasted tan · b: double-breasted 80s anchor, chocolate peak lapels, striped tie
const SUIT = Q.get('suit') === '0' ? null : '#' + (Q.get('suit') || (LOOK === 'b' ? 'b8915a' : 'c9a36c'));
const VHS = Q.get('vhs') !== '0';     // the old-school broadcast filter (owner, 5 Dec): on unless ?vhs=0   // the newscaster's jacket: 80s tan by default
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ease = { out: (k) => 1 - Math.pow(1 - clamp(k), 3), io: (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  back: (k) => { k = clamp(k); const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); } };
const bump = (t, t0, d) => { const k = (t - t0) / d; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
for (const [fam, file] of [['Anton-400', 'Anton-400.woff'], ['RobotoCondensed', 'RobotoCondensed-var.woff']]) { const f = new FontFace(fam, `url(${FONT_DIR}${file})`, fam === 'RobotoCondensed' ? { weight: '100 900' } : {}); document.fonts.add(await f.load()); }

// ------------------------------------------------------------------ the old-school filter: an 80s broadcast taped off air
// soft (a VHS line is ~240 lines of luma and far less chroma), chroma shifted and smeared right, lifted blacks, a warm
// cast, scanlines, grain, a tracking band that drifts, head-switching noise along the bottom. Alpha is kept.
const vhsSoft = document.createElement('canvas'), vhsC = document.createElement('canvas');
function vhs(ctx, w, h, t) {
  vhsSoft.width = Math.round(w * 0.42); vhsSoft.height = Math.round(h * 0.5); const sc = vhsSoft.getContext('2d');
  sc.clearRect(0, 0, vhsSoft.width, vhsSoft.height); sc.imageSmoothingQuality = 'high'; sc.drawImage(ctx.canvas, 0, 0, vhsSoft.width, vhsSoft.height);
  const src = ctx.getImageData(0, 0, w, h); ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(vhsSoft, 0, 0, w, h); ctx.restore();
  const soft = ctx.getImageData(0, 0, w, h), d = soft.data, s0 = src.data, sc0 = new Uint8ClampedArray(s0), f = Math.floor(t * 30);
  let seed = (f * 9301 + 49297) % 233280; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const band = ((t * 0.23 + 0.15) % 1.3) * h, bandH = h * 0.035;
    for (let y = 0; y < h; y++) {
    const inBand = Math.abs(y - band) < bandH, head = y > h - 14;
    const off = (inBand ? Math.round((rnd() - 0.5) * 18) : 0) + (head ? Math.round(10 + rnd() * 14) : 0) + Math.round(Math.sin(y * 0.02 + t * 3) * 1.2);
    const scan = y % 3 === 2 ? 0.86 : 1;
    let cr = 0, cb = 0;   // chroma smears to the right
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, xs = Math.min(w - 1, Math.max(0, x - off)), j = (y * w + xs) * 4;
      const jr = (y * w + Math.min(w - 1, Math.max(0, xs - 5))) * 4, jb = (y * w + Math.min(w - 1, Math.max(0, xs + 4))) * 4;
      // luma from the sharp source (luma keeps more detail than chroma), colour from the soft copy
      const L = 0.299 * (0.5 * sc0[j] + 0.5 * d[j]) + 0.587 * (0.5 * sc0[j + 1] + 0.5 * d[j + 1]) + 0.114 * (0.5 * sc0[j + 2] + 0.5 * d[j + 2]);
      const sl = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
      cr += ((d[jr] - sl) - cr) * 0.25; cb += ((d[jb + 2] - sl) - cb) * 0.25;
      let r = L + cr * 0.9, b = L + cb * 0.9, g = L - 0.51 * cr * 0.9 - 0.19 * cb * 0.9;
      const n = (rnd() - 0.5) * (inBand ? 70 : 14);
      r = (14 + r * 0.9 * 1.04 + n) * scan; g = (12 + g * 0.9 + n) * scan; b = (16 + b * 0.9 * 0.94 + n) * scan;
      if (inBand && rnd() < 0.015) { r = g = b = 235; }
      s0[i] = r; s0[i + 1] = g; s0[i + 2] = b; s0[i + 3] = sc0[j + 3];
    }
  }
  ctx.putImageData(src, 0, 0);
}

// ------------------------------------------------------------------ the acting: each clip is { dur, pose(t) }
// pose: yaw/pitch/roll (rad), squash (eyes: 1 open, 0.06 shut), grin, pop (scale), y (lift), lights (0..1), flash (0..1)
const blink = (t, at) => 1 - 0.94 * bump(t, at, 0.16);
const talk = (t) => 1 + 0.07 * Math.max(0, Math.sin(t * TAU * 3.0)) * (0.5 + 0.5 * Math.sin(t * TAU * 0.75 + 1));
const CLIPS = {
  idle:  { dur: 4.0, pose: (t) => ({ yaw: 0.10 * Math.sin(t * TAU / 4), pitch: 0.05 * Math.sin(t * TAU / 2), roll: 0.03 * Math.sin(t * TAU / 4 + 1), squash: blink(t, 2.6), grin: talk(t), y: 0.012 * Math.sin(t * TAU * 1.5) }) },
  open:  { dur: 3.0, pose: (t) => ({ lights: clamp((t - 0.25) / 0.2) * (t < 0.7 ? (Math.floor(t * 30) % 3 ? 1 : 0.35) : 1), y: lerp(-1.5, 0, ease.back((t - 0.8) / 0.5)), pop: 1 + 0.08 * bump(t, 1.25, 0.3), squash: blink(t, 1.9), grin: 1 + 0.1 * clamp((t - 1.3) / 0.3), yaw: 0.25 * (1 - ease.out((t - 0.8) / 1.0)), pitch: -0.05 }) },
  nod:   { dur: 2.0, pose: (t) => ({ pitch: 0.28 * (bump(t, 0.25, 0.45) + bump(t, 0.8, 0.45)), grin: 1.08, squash: blink(t, 1.45), yaw: 0.04 }) },
  wow:   { dur: 2.4, pose: (t) => ({ squash: t < 0.32 ? 1 - 0.94 * clamp(t / 0.12) : 1 + 0.16 * (1 - clamp((t - 0.32) / 1.2)), pop: 1 + 0.14 * ease.back((t - 0.32) / 0.25) * (1 - 0.5 * clamp((t - 1.2) / 1.0)), pitch: -0.2 * ease.out((t - 0.32) / 0.3), grin: 0.86, roll: 0.05 * Math.sin(t * 9) * (1 - clamp(t / 1.2)), y: 0.05 * ease.out((t - 0.32) / 0.3) }) },
  think: { dur: 2.6, pose: (t) => ({ roll: 0.26 * ease.io(t / 0.5) * (1 - ease.io((t - 2.1) / 0.4)), yaw: -0.22 * ease.io(t / 0.7), pitch: -0.08, squash: 0.55 + 0.1 * Math.sin(t * 2), grin: 0.9 }) },
  laugh: { dur: 2.4, pose: (t) => ({ y: 0.05 * Math.abs(Math.sin(t * TAU * 2.5)) * (1 - clamp((t - 1.8) / 0.5)), grin: 1.16 + 0.05 * Math.sin(t * TAU * 5), squash: 0.42, roll: 0.07 * Math.sin(t * TAU * 2.5), pitch: -0.1 }) },
  nope:  { dur: 2.2, pose: (t) => ({ yaw: 0.42 * Math.sin(clamp((t - 0.2) / 1.4) * TAU * 2) * (1 - clamp((t - 1.2) / 0.5)), grin: 0.84, squash: 0.7, pitch: 0.06 }) },
  throw: { dur: 1.6, pose: (t) => ({ pitch: -0.42 * ease.io(t / 0.5), yaw: 0.12 * ease.io(t / 0.5), grin: 1.08, squash: blink(t, 0.15), y: 0.03 * ease.io(t / 0.5), whip: ease.io((t - 0.8) / 0.7), flash: clamp((t - 1.25) / 0.3) }) },
  back:  { dur: 1.4, pose: (t) => ({ flash: 1 - clamp(t / 0.3), whip: 1 - ease.out(t / 0.7), pitch: -0.42 * (1 - ease.out((t - 0.3) / 0.6)), grin: 1.05, squash: blink(t, 1.0) }) },
  outro: { dur: 3.0, pose: (t) => ({ grin: 1.12, pop: 1 + 0.08 * bump(t, 0.3, 0.35), squash: t > 1.2 && t < 1.5 ? 0.08 : 1, roll: 0.1 * bump(t, 1.15, 0.5), lights: 1 - 0.8 * ease.io((t - 1.7) / 0.9), y: -0.02 * ease.io((t - 1.7) / 1.0) }) },
};
const C = CLIPS[CLIP] || CLIPS.idle, DUR = C.dur;

// ------------------------------------------------------------------ Toko himself: his own lit render, on twos
const TOKO = await makeToko3D(LAYOUT === 'head' ? 720 : 900, { style: 'clay', ground: DISC, ink: INK, prints: 0.28, shadowMap: 2048 });
function tokoFrame(t) { const th = Math.floor(t * 12) / 12, p = C.pose(th); TOKO.render({ yaw: p.yaw || 0, pitch: p.pitch || 0, roll: p.roll || 0, squash: p.squash ?? 1, grin: p.grin ?? 1, pop: p.pop || 1, boil: Math.floor(t * 12), ground: DISC, key: GROUND }); return p; }

const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out); out.style.width = '100%';
const g2d = out.getContext('2d');
let frame;
if (LAYOUT === 'head') {
  frame = (t) => { const p = tokoFrame(t); g2d.clearRect(0, 0, W, H); g2d.drawImage(TOKO.canvas, 0, -(p.y || 0) * 260, W, H); if (VHS) vhs(g2d, W, H, t); return out; };
} else {
  // ---------------------------------------------------------------- the studio
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const post = new Post(renderer, W, H);
  const S = new THREE.Scene(); S.background = new THREE.Color('#05060b'); S.environment = ENV; S.environmentIntensity = 0.25;
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 60);
  const col = new THREE.Color(GROUND), std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // the back wall: dark panels, and behind Toko a wall of screens showing a slow field of blocks in his colour
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), std('#0c0f1a', { roughness: 0.9 })); wall.position.set(0, 2.2, -2.2); wall.receiveShadow = true; S.add(wall);
  for (let i = -3; i <= 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 7, 0.08), std('#161b2c')); p.position.set(i * 0.62 + 0.31, 2.2, -2.15); S.add(p); }
  const scr = document.createElement('canvas'); scr.width = 256; scr.height = 256; const sg = scr.getContext('2d'); const scrT = new THREE.CanvasTexture(scr); scrT.colorSpace = THREE.SRGBColorSpace; scrT.magFilter = THREE.NearestFilter;
  const R = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  function drawScreen(t, lights) { sg.fillStyle = '#04050a'; sg.fillRect(0, 0, 256, 256); const r = R(11); const [cr, cg, cb] = [col.r, col.g, col.b].map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255));
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const ph = r() * TAU, sp = 0.3 + r() * 0.9, on = r() < 0.34; if (!on) continue; const a = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * sp * TAU / 4 * Math.round(1 + sp * 3) + ph))) * lights;
      sg.fillStyle = `rgba(${cr},${cg},${cb},${a})`; sg.fillRect(x * 16 + 2, ((y * 16 + t * 8) % 256) + 2, 12, 12); }
    sg.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 256; y += 4) sg.fillRect(0, y, 256, 1); scrT.needsUpdate = true; }
  const screenM = new THREE.MeshBasicMaterial({ map: scrT, color: new THREE.Color(1.5, 1.5, 1.5) });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), screenM); screen.position.set(0, 1.75, -2.0); S.add(screen);
  const bez = new THREE.Mesh(new RoundedBoxGeometry(2.46, 2.46, 0.12, 4, 0.05), std('#1a2033', { metalness: 0.6, roughness: 0.35 })); bez.position.set(0, 1.75, -2.08); S.add(bez);
  // the GL NEWS sign: a lit box above the screens
  const signT = tex(512, 160, (g, w, h) => { g.fillStyle = '#0a0c14'; g.fillRect(0, 0, w, h); g.font = '400 118px Anton-400'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('GL', w * 0.22, h / 2 + 6);
    g.fillStyle = GROUND; g.fillText('NEWS', w * 0.64, h / 2 + 6); });
  const signM = new THREE.MeshBasicMaterial({ map: signT }); const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), signM); sign.position.set(0, 3.18, -1.95); S.add(sign);
  const signB = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.58, 0.1, 4, 0.04), std('#1a2033', { metalness: 0.6, roughness: 0.35 })); signB.position.set(0, 3.18, -2.02); S.add(signB);
  // the floor and the desk: a deep rounded top in dark lacquer, a front panel with a strip of his colour
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), std('#080a12', { roughness: 0.35, metalness: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.6; floor.receiveShadow = true; S.add(floor);
  const desk = new THREE.Group(); S.add(desk);
  const top = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.12, 1.0, 5, 0.05), std('#141a2b', { roughness: 0.22, metalness: 0.5 })); top.position.set(0, 0.42, 0.55); top.castShadow = top.receiveShadow = true; desk.add(top);
  const front = new THREE.Mesh(new RoundedBoxGeometry(2.5, 1.0, 0.12, 5, 0.04), std('#0f1422', { roughness: 0.5 })); front.position.set(0, -0.12, 0.95); front.castShadow = true; desk.add(front);
  const stripM = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.6) }); const strip = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 0.02), stripM); strip.position.set(0, 0.2, 1.02); desk.add(strip);
  // a desk mic and a small stack of papers: the only props
  const mic = new THREE.Group(); mic.position.set(0.78, 0.48, 0.78); desk.add(mic);
  { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.03, 20), std('#2a3046', { metalness: 0.8, roughness: 0.3 })); mic.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), std('#2a3046', { metalness: 0.8, roughness: 0.3 })); b.position.y = 0.17; b.rotation.z = 0.25; b.position.x = -0.04; mic.add(b);
    const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.09, 6, 14), std('#3a4160', { metalness: 0.9, roughness: 0.45 })); h.position.set(-0.09, 0.37, 0); h.rotation.z = 0.9; h.castShadow = true; mic.add(h); }
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.006, 0.3), std(i % 2 ? '#8f8a7c' : '#7f7a6c')); p.position.set(-0.8 + i * 0.006, 0.487 + i * 0.006, 0.72); p.rotation.y = 0.2 + i * 0.04; p.castShadow = p.receiveShadow = true; desk.add(p); }
  // Toko: his own render as a card standing behind the desk, with a soft contact shadow on the desk top
  const tokoT = new THREE.CanvasTexture(TOKO.canvas); tokoT.colorSpace = THREE.SRGBColorSpace;
  const tokoM = new THREE.MeshBasicMaterial({ map: tokoT, transparent: true, depthWrite: false, color: new THREE.Color(PAPER ? 0.95 : 0.8, PAPER ? 0.95 : 0.8, PAPER ? 0.95 : 0.8) });
  const SLOT = LAYOUT === 'slot', TS = SUIT ? (SLOT ? 0.98 : 1.22) : (SLOT ? 1.25 : 1.6), TY = SUIT ? (SLOT ? 1.3 : 1.63) : (SLOT ? 1.12 : 1.36);
  const toko = new THREE.Mesh(new THREE.PlaneGeometry(TS, TS), tokoM); toko.position.set(0, TY, 0.1); toko.renderOrder = 5; S.add(toko);
  const shT = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, 0.485, 0.35); S.add(shadow);
  // the BODY (owner, 5 Dec: "a news caster with a body and some sort of suit. Maybe 80s inspired tan"): a boxy jacket with
  // big padded shoulders, wide notched lapels, a white shirt and a tie in his colour, sleeves down to mitts on the desk
  const body = new THREE.Group(); S.add(body);
  if (SUIT) {
    const k = TS / 1.22, top = TY - 0.385 * TS + 0.03, EXPO = 0.36, tan = new THREE.Color(SUIT).multiplyScalar(EXPO), dk = tan.clone().multiplyScalar(0.7), lit = (c) => new THREE.Color(c).multiplyScalar(EXPO * 1.15);   // EXPO: the key is hot, the cloth must not glow
    const cloth = tex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const r = R(3); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + r() * 0.05})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1); } }); cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.repeat.set(3, 3);
    const jm = new THREE.MeshStandardMaterial({ color: tan, map: cloth, roughness: 0.85 }), lm = new THREE.MeshStandardMaterial({ color: dk, map: cloth, roughness: 0.8 });
    const hgt = top - 0.3, torso = new THREE.Mesh(new RoundedBoxGeometry(1.36 * k, hgt, 0.4, 5, 0.12), jm); torso.position.set(0, 0.3 + hgt / 2, -0.24); torso.castShadow = torso.receiveShadow = true; body.add(torso);
    for (const sx of [-1, 1]) {   // the pads, the sleeves, the cuffs and the mitts
      
      const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * 0.74 * k, top - 0.12, -0.22), new THREE.Vector3(sx * 0.84 * k, (top + 0.56) / 2, -0.06), new THREE.Vector3(sx * 0.8 * k, 0.6, 0.22), new THREE.Vector3(sx * 0.74 * k, 0.56, 0.38)]);
      const sl = new THREE.Mesh(new THREE.TubeGeometry(arm, 40, 0.12 * k, 18, false), jm); sl.castShadow = true; body.add(sl);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2 * k, 20, 14), jm); cap.scale.set(1.25, 0.95, 1.15); cap.position.set(sx * 0.66 * k, top - 0.1, -0.24); cap.castShadow = true; body.add(cap);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.105 * k, 0.105 * k, 0.07, 16), std(lit('#f3efe6'), { roughness: 0.7 })); cuff.position.set(sx * 0.74 * k, 0.56, 0.4); cuff.rotation.x = Math.PI / 2 - 0.5; body.add(cuff);
      const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.115 * k, 20, 14), std(lit(DISC), { roughness: 0.75 })); mitt.scale.set(1.15, 0.7, 1.25); mitt.position.set(sx * 0.7 * k, 0.555, 0.52); mitt.castShadow = true; body.add(mitt);
    }
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * k, 0.26 * k, 0.16, 24, 1, true), std(lit('#f3efe6'), { roughness: 0.7, side: THREE.DoubleSide })); collar.position.set(0, top + 0.02, -0.2); body.add(collar);
    // the front, drawn: shirt, tie, lapels, a pocket square, two buttons
    const fw = 512, fh = Math.round(512 * hgt / (1.36 * k)), frontT = tex(fw, fh, (g, w, h) => { g.clearRect(0, 0, w, h); const c = w / 2, hex = (c3) => '#' + c3.clone().multiplyScalar(1 / EXPO).getHexString();
      g.fillStyle = '#f3efe6'; g.beginPath(); g.moveTo(c - 92, 0); g.lineTo(c + 92, 0); g.lineTo(c, h * 0.78); g.fill();                         // shirt
      g.fillStyle = 'rgba(0,0,0,.10)'; g.beginPath(); g.moveTo(c - 92, 0); g.lineTo(c - 40, 0); g.lineTo(c, h * 0.78); g.fill();
      const B = LOOK === 'b', TW = B ? 1.35 : 1;
      g.fillStyle = GROUND; g.beginPath(); g.moveTo(c - 20 * TW, 6); g.lineTo(c + 20 * TW, 6); g.lineTo(c + 13 * TW, 44); g.lineTo(c - 13 * TW, 44); g.fill();         // tie: knot, blade
      g.beginPath(); g.moveTo(c - 12 * TW, 44); g.lineTo(c + 12 * TW, 44); g.lineTo(c + 26 * TW, h * 0.6); g.lineTo(c, h * 0.72); g.lineTo(c - 26 * TW, h * 0.6); g.fill();
      if (B) { g.save(); g.beginPath(); g.moveTo(c - 12 * TW, 44); g.lineTo(c + 12 * TW, 44); g.lineTo(c + 26 * TW, h * 0.6); g.lineTo(c, h * 0.72); g.lineTo(c - 26 * TW, h * 0.6); g.clip();   // regimental stripes
        g.strokeStyle = '#f3efe6'; g.lineWidth = 7; for (let y = 30; y < h; y += 34) { g.beginPath(); g.moveTo(c - 60, y); g.lineTo(c + 60, y + 40); g.stroke(); } g.restore(); }
      g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(c, 44); g.lineTo(c + 12, 44); g.lineTo(c + 26, h * 0.6); g.lineTo(c, h * 0.72); g.fill();
      if (B) { g.fillStyle = hex(tan); g.beginPath(); g.moveTo(c + 40, h * 0.62); g.lineTo(c - 150, h * 0.5); g.lineTo(c - 150, h); g.lineTo(c + 40, h); g.fill();   // the double-breasted overlap
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(c + 40, h * 0.62); g.lineTo(c + 40, h); g.stroke(); }
      const LP = B ? hex(new THREE.Color('#5a3a22').multiplyScalar(EXPO)) : hex(dk);
      for (const sx of [-1, 1]) { g.fillStyle = LP; g.beginPath(); g.moveTo(c + sx * 96, 0); g.lineTo(c + sx * 208, 0); g.lineTo(c + sx * 226, h * 0.2); if (B) { g.lineTo(c + sx * 250, h * 0.13); g.lineTo(c + sx * 228, h * 0.28); } else g.lineTo(c + sx * 168, h * 0.27); g.lineTo(c + sx * (B ? 40 : 4), h * (B ? 0.62 : 0.82)); g.fill();   // lapels: notched (a) or peaked (b)
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(c + sx * 226, h * 0.2); g.lineTo(c + sx * 168, h * 0.27); g.lineTo(c + sx * 4, h * 0.82); g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(c, h * 0.82); g.lineTo(c, h); g.stroke();
      g.fillStyle = hex(dk.clone().multiplyScalar(0.7)); if (B) { for (const bx of [-110, 10]) for (const y of [0.7, 0.82, 0.94]) { g.beginPath(); g.arc(c + bx, h * y, 9, 0, TAU); g.fill(); } }
      else for (const y of [0.88, 0.97]) { g.beginPath(); g.arc(c + 14, h * y, 7, 0, TAU); g.fill(); }
      g.fillStyle = GROUND; g.beginPath(); g.moveTo(c + 128, h * 0.42); g.lineTo(c + 150, h * 0.36); g.lineTo(c + 166, h * 0.41); g.lineTo(c + 184, h * 0.37); g.lineTo(c + 190, h * 0.46); g.lineTo(c + 128, h * 0.46); g.fill();  // pocket square
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(c + 124, h * 0.46); g.lineTo(c + 194, h * 0.46); g.stroke(); });
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.36 * k, hgt), new THREE.MeshStandardMaterial({ map: frontT, color: new THREE.Color(EXPO * 1.1, EXPO * 1.1, EXPO * 1.1), transparent: true, roughness: 0.8 })); fr.position.set(0, 0.3 + hgt / 2, -0.035); fr.receiveShadow = true; body.add(fr);
  }
  // light: a warm key from upper left, a cold fill, his colour from behind and from the screens
  const key = new THREE.SpotLight('#ffe9c8', 0, 12, 0.5, 0.6, 1.2); key.position.set(-2.2, 4.2, 3.4); key.target.position.set(0, 0.6, 0.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.002; S.add(key, key.target);
  const fill = new THREE.PointLight('#6f8cff', 0, 9, 1.6); fill.position.set(2.6, 1.6, 2.6); S.add(fill);
  const back = new THREE.PointLight(col, 0, 7, 1.4); back.position.set(0, 1.9, -1.2); S.add(back);
  const under = new THREE.PointLight(col, 0, 3, 1.6); under.position.set(0, 0.0, 1.5); S.add(under);
  // dust in the key light, for depth
  const dustG = new THREE.BufferGeometry(); { const r = R(5), a = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { a[i * 3] = (r() - 0.5) * 4; a[i * 3 + 1] = r() * 4 - 0.3; a[i * 3 + 2] = r() * 3 - 1.2; } dustG.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
  const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ color: '#ffe2b8', size: 0.012, transparent: true, opacity: 0.5, depthWrite: false })); S.add(dust);

  frame = (t) => {
    const p = tokoFrame(t); tokoT.needsUpdate = true;
    const L = p.lights ?? 1, wh = p.whip || 0;
    drawScreen(t, 0.25 + 0.75 * L);
    key.intensity = 42 * L; sign.visible = signB.visible = !SLOT; fill.intensity = 5 * L; back.intensity = 16 * (0.3 + 0.7 * L); under.intensity = 2.5 * L; signM.color.setScalar(0.5 + 1.1 * (CLIP === 'open' ? clamp((t - 0.25) / 0.15) * (t < 0.7 && Math.floor(t * 30) % 4 === 0 ? 0.3 : 1) : 1));
    stripM.color.copy(col).multiplyScalar(0.4 + 1.3 * L);
    toko.position.y = TY + (p.y || 0); shadow.material.opacity = clamp(1 + (p.y || 0) * 0.8) * (0.4 + 0.6 * L); toko.visible = toko.position.y > 0.2;
    body.position.y = (p.y || 0) * (Math.abs(p.y || 0) > 0.2 ? 1 : 0.5); body.rotation.z = (p.roll || 0) * 0.25; body.rotation.y = (p.yaw || 0) * 0.3; body.scale.y = 1 + 0.006 * Math.sin(t * TAU * 0.5);
    dust.position.y = (t * 0.02) % 0.3; dust.rotation.y = t * 0.02;
    // the camera: a slow push on every clip; the whip tilts up into the wall of screens for the cut to gameplay
    const k = ease.io(t / DUR), fy = SLOT ? 1.5 : 1.3;
    cam.position.set(Math.sin(t * 0.5) * 0.04, 1.42 + wh * 0.5, lerp(6.9, 6.6, k) - wh * 3.4); cam.lookAt(0, fy + wh * 0.55, -1.0); cam.fov = 30; cam.updateProjectionMatrix();
    post.render(S, cam, { focus: 6.6, aperture: 0.012, maxBlur: 0.006, tilt: 0, threshold: 0.8, knee: 0.5, bloomA: 0.55, bloomB: 0.35, exposure: 1.15, vignette: 0.55, grain: 0.05, seed: Math.floor(t * 24), sat: 1.05, contrast: 1.1, toe: 0.02, lift: [0.004, 0.006, 0.012], gain: [1.03, 1.0, 0.98], aberration: 0.0012 });
    g2d.setTransform(1, 0, 0, 1, 0, 0); g2d.clearRect(0, 0, W, H); g2d.drawImage(renderer.domElement, 0, 0);
    if (p.flash) { g2d.fillStyle = GROUND; g2d.globalAlpha = clamp(p.flash); g2d.fillRect(0, 0, W, H); g2d.globalAlpha = 1; }
    if (VHS) vhs(g2d, W, H, t);
    if (SLOT) { const x = 60, y = 250, w = 960, h = 540;   // the gameplay slot: a lit bezel, and a hole
      g2d.save(); g2d.shadowColor = GROUND; g2d.shadowBlur = 40 * L; g2d.fillStyle = '#10141f'; g2d.beginPath(); g2d.roundRect(x - 16, y - 16, w + 32, h + 32, 18); g2d.fill(); g2d.restore();
      g2d.strokeStyle = GROUND; g2d.lineWidth = 4; g2d.strokeRect(x - 6, y - 6, w + 12, h + 12);
      if (Q.get('green') === '1') { g2d.fillStyle = '#00ff00'; g2d.fillRect(x, y, w, h); } else g2d.clearRect(x, y, w, h); }
    return out;
  };
}
window.__clip = { fps: FPS, frames: Math.round(DUR * FPS), dur: DUR, w: W, h: H, clips: Object.keys(CLIPS), colors: Object.keys(STICKER), frame(i) { return frame(i / FPS).toDataURL('image/png'); } };
window.__ready = true;
