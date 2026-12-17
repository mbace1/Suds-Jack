// FIELD TRIP (RFH · Lavansaari), 3D, 17 Dec. Owner, 13 Dec: "This is your next article. Source other photos to use."
// 16 Dec: "Yes, finish the video." The record is plan/films/61-lavansaari.md (HS, 13 Dec 2026, read in full).
// Device: ONE TABLE under a desk lamp. A sea chart of the eastern Gulf of Finland; an expedition file with two real
// photographs; a table model of the island, forested, on dark glass. The order of events is the joke.
//   s1  the chart: Kotka, a thread, 70 km, the island ringed; a dive to the island
//   s2  the expedition file: the 1914 postcard and the memorial photograph land on it; a magnifier
//   s3  the island model, whole; a permit card on the table edge is stamped
//   s4  the model, close: the forest clears, two long red roofs, the harbor works, two helipads
//   s5  low across the helipad lights at night
// The coast is HAND-DRAWN; the island outline is traced loosely from a public-domain aerial photo; where the new things
// stand on the model is ILLUSTRATIVE (the plaque says so). Purpose: unknown — the film never says otherwise.
import { THREE, W, H, Q, FPS, TAU, clamp, lerp, smooth, ease, rng, C3, hash2, fbm, canvasTex, std, lum, mesh, rbox, glow,
  shadowed, castAll, canvasOf, shoot, out, g2d, renderer } from '../kit/night.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as CAP from '../../pipeline/text/captions.js';

const LANG = Q.get('lang') || 'en';
const COPY = await CAP.loadCopy('copy.json');
const BEATS = [['s1', 0], ['s2', 5.6], ['s3', 10.2], ['s4', 14.8], ['s5', 20.6], ['end', 26.6]];
const P = CAP.plan(COPY, LANG, BEATS, { snap: 0.25 }), T = P.T, DUR = T.end, UI = P.ui;
const loadTex = async (u) => { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const [PH_FLEET, PH_MEM, PH_AIR] = await Promise.all(['img/fleet1914.jpg', 'img/memorial.jpg', 'img/aerial.jpg'].map(loadTex));

// ------------------------------------------------------------------ the chart's geography (lon, lat), hand-drawn
const BOX = { w: 26.55, e: 28.75, s: 59.42, n: 60.74 }, KX = 0.5, SC = 1.82;
const LON0 = (BOX.w + BOX.e) / 2, LAT0 = (BOX.s + BOX.n) / 2, MW = (BOX.e - BOX.w) * KX * SC, MD = (BOX.n - BOX.s) * SC;
const toMap = (lon, lat) => [(lon - LON0) * KX * SC, -(lat - LAT0) * SC];
const spline = (pts, closed, n = 6) => new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0)), closed, 'centripetal').getPoints(pts.length * n).map((v) => [v.x, v.y]);
const clipTo = (poly) => { let o = poly; for (const [ax, sgn, lim] of [[0, 1, BOX.w], [0, -1, BOX.e], [1, 1, BOX.s], [1, -1, BOX.n]]) { const inp = o; o = []; const ins = (q) => sgn * (q[ax] - lim) >= 0;
    for (let i = 0; i < inp.length; i++) { const a = inp[i], b = inp[(i + 1) % inp.length]; if (ins(a)) o.push(a); if (ins(a) !== ins(b)) { const k = (lim - a[ax]) / (b[ax] - a[ax]); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } } return o; };
const NORTH = clipTo([[26.3, 60.95], ...spline([[26.3, 60.42], [26.5, 60.4], [26.62, 60.43], [26.72, 60.4], [26.82, 60.45], [26.95, 60.46], [27.05, 60.5], [27.2, 60.56], [27.32, 60.5], [27.45, 60.53], [27.6, 60.49], [27.72, 60.53], [27.8, 60.55],
  [27.92, 60.5], [28.05, 60.53], [28.2, 60.56], [28.35, 60.62], [28.45, 60.66], [28.52, 60.56], [28.42, 60.47], [28.5, 60.4], [28.62, 60.36], [28.72, 60.3], [28.85, 60.22], [29.0, 60.18]], false), [29.0, 60.95]]);
const SOUTH = clipTo([[26.3, 59.2], ...spline([[26.3, 59.58], [26.55, 59.57], [26.75, 59.55], [26.95, 59.49], [27.2, 59.45], [27.5, 59.44], [27.8, 59.43], [28.0, 59.45], [28.08, 59.52], [28.1, 59.62], [28.04, 59.72], [28.06, 59.8], [28.16, 59.78],
  [28.24, 59.72], [28.34, 59.68], [28.42, 59.74], [28.46, 59.84], [28.56, 59.93], [28.75, 59.96], [29.0, 59.98]], false), [29.0, 59.2]].reverse());
const ISLE = (lon, lat, rx, ry, seed, n = 9) => { const R = rng(seed); return clipTo(spline(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, r = 0.7 + 0.5 * R(); return [lon + Math.cos(a) * rx * r, lat + Math.sin(a) * ry * r]; }), true, 5)); };
const LAV = [27.85, 60.0], KOTKA = [26.95, 60.465];
const ISLES = [ISLE(LAV[0], LAV[1], 0.085, 0.036, 5), ISLE(27.0, 60.06, 0.035, 0.07, 9), ISLE(27.2, 59.85, 0.04, 0.022, 13), ISLE(28.37, 60.03, 0.045, 0.02, 17), ISLE(28.02, 60.04, 0.025, 0.012, 21), ISLE(26.75, 60.28, 0.03, 0.014, 25), ISLE(27.3, 60.37, 0.03, 0.013, 29), ISLE(27.75, 60.4, 0.022, 0.012, 33)].filter((p) => p.length > 2);
const WATERS = [[27.8, 60.52], [27.74, 60.4], [27.6, 60.31], [27.4, 60.26], [27.15, 60.22], [26.9, 60.21], [26.55, 60.14]];
const px = (lon, lat, w, h) => { const [x, z] = toMap(lon, lat); return [(x / MW + 0.5) * w, (z / MD + 0.5) * h]; };

// ------------------------------------------------------------------ the room
const S = new THREE.Scene(); S.background = C3('#050608');
S.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.16;
S.add(new THREE.HemisphereLight('#3c4a66', '#0a0806', 0.5));
const key = new THREE.SpotLight('#ffcf9a', 60, 16, 0.6, 0.8, 1.3); key.position.set(-3.4, 4.2, 2.6); key.target.position.set(0, 0, 0.2); S.add(key, key.target);
shadowed(key, 4096, 1.5, 12, { bias: -0.00025, normalBias: 0.012 });
const moon = new THREE.DirectionalLight('#6e8cff', 0.5); moon.position.set(3, 4, -3); S.add(moon);
{ const wood = canvasTex(1024, 1024, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const gr = fbm(x / 420, y / 14 + fbm(x / 160, y / 160, 2) * 3, 4), v = 0.3 + gr * 0.5 + (hash2(x, y) - 0.5) * 0.05, i = (y * w + x) * 4;
    im.data[i] = 62 * v + 14; im.data[i + 1] = 52 * v + 12; im.data[i + 2] = 46 * v + 12; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(3, 3);
  mesh(new THREE.BoxGeometry(12, 0.1, 10), std('#e2dad2', { map: wood, roughness: 0.55 }), { pos: [0, -0.09, 0], parent: S }); }
const seaMat = (tex) => new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: tex, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 9 });
const paper = (g, w, h, r = 226, gg = 211, b = 178) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 0.9 + fbm(x / 90, y / 90, 3) * 0.14 + (hash2(x, y) - 0.5) * 0.07, i = (y * w + x) * 4; im.data[i] = r * v; im.data[i + 1] = gg * v; im.data[i + 2] = b * v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); };
const spaced = (g, txt, x, y, size, gap, st = 'italic 700') => { g.font = `${st} ${size}px RobotoCondensed`; const ws = [...txt].map((c) => g.measureText(c).width + gap), tot = ws.reduce((a, b) => a + b, 0); let cx = x - tot / 2; [...txt].forEach((c, i) => { g.fillText(c, cx + ws[i] / 2, y); cx += ws[i]; }); };
const frameOf = (parent, w, d, title, sub) => { const oak = std('#3a2617', { roughness: 0.5 }), t = 0.07, hh = 0.09;
  for (const [bw, bd, x, z] of [[w + 2 * t, t, 0, -d / 2 - t / 2], [w + 2 * t, t, 0, d / 2 + t / 2], [t, d, -w / 2 - t / 2, 0], [t, d, w / 2 + t / 2, 0]]) mesh(rbox(bw, hh, bd, 0.012), oak, { pos: [x, hh / 2 - 0.045, z], parent });
  const pl = canvasTex(900, 150, (g) => { const gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, '#d9b76a'); gr.addColorStop(0.5, '#b8924a'); gr.addColorStop(1, '#8f6d33'); g.fillStyle = gr; g.fillRect(0, 0, 900, 150);
    g.fillStyle = '#2a1e0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '70px "Anton-400"'; g.fillText(title, 450, 56); let s = 24; g.font = `700 ${s}px RobotoCondensed`; while (g.measureText(sub).width > 860) { s--; g.font = `700 ${s}px RobotoCondensed`; } g.fillText(sub, 450, 118); });
  mesh(new THREE.BoxGeometry(0.62, 0.104, 0.006), std('#ffffff', { map: pl, metalness: 0.75, roughness: 0.32 }), { pos: [0, 0.0, d / 2 + t + 0.004], parent }); };
// a flat card whose top face carries a canvas
const card = (parent, w, d, cw, ch, draw, { pos = [0, 0, 0], rot = 0, thick = 0.004, rough = 0.9 } = {}) => { const tex = canvasTex(cw, ch, draw); tex.anisotropy = 16; const side = std('#d8cfbd', { roughness: 0.95 });
  const m = mesh(new THREE.BoxGeometry(w, thick, d), [side, side, std('#ffffff', { map: tex, roughness: rough }), side, side, side], { pos, parent }); m.rotation.y = rot; return m; };

// ------------------------------------------------------------------ the chart
const CHART = new THREE.Group(); S.add(CHART);
{ const seaTex = canvasTex(1400, 1720, (g, w, h) => { g.fillStyle = '#12303f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,200,220,.14)'; g.lineWidth = 1; for (let x = 0; x < w; x += 44) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const ring = (poly, lw, a) => { g.strokeStyle = `rgba(150,205,225,${a})`; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); poly.forEach(([lo, la], i) => { const [x, y] = px(lo, la, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); };
    for (const [lw, a] of [[52, 0.07], [30, 0.09], [12, 0.13]]) for (const p of [NORTH, SOUTH, ...ISLES]) ring(p, lw, a);
    g.strokeStyle = 'rgba(240,200,120,.75)'; g.lineWidth = 4; g.setLineDash([18, 12]); g.beginPath(); spline(WATERS, false, 8).forEach(([a, b], i) => { const [x, y] = px(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(240,206,140,.85)'; g.textAlign = 'center'; g.textBaseline = 'middle'; { const [x, y] = px(27.12, 60.275, w, h); g.save(); g.translate(x, y); g.rotate(-0.09); spaced(g, UI.waters, 0, 0, 19, 2, '700'); g.restore(); }
    g.fillStyle = 'rgba(190,228,240,.62)'; { const [x, y] = px(27.55, 59.68, w, h); spaced(g, UI.gulf, x, y, 44, 14); }
    { const [cx, cy] = px(26.86, 59.86, w, h), r = 78; g.strokeStyle = 'rgba(190,228,240,.6)'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, r * 0.62, 0, TAU); g.stroke();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, l = i % 4 === 0 ? 1.34 : i % 2 === 0 ? 1.0 : 0.8; g.fillStyle = i % 4 === 0 ? 'rgba(230,244,250,.82)' : 'rgba(190,228,240,.5)'; g.beginPath(); g.moveTo(cx + Math.sin(a) * r * l, cy - Math.cos(a) * r * l); g.lineTo(cx + Math.sin(a + 0.16) * r * 0.2, cy - Math.cos(a + 0.16) * r * 0.2); g.lineTo(cx + Math.sin(a - 0.16) * r * 0.2, cy - Math.cos(a - 0.16) * r * 0.2); g.fill(); }
      g.fillStyle = 'rgba(230,244,250,.9)'; g.font = '700 40px RobotoCondensed'; g.fillText('N', cx, cy - r * 1.34 - 26); } });
  mesh(new THREE.BoxGeometry(MW, 0.04, MD), seaMat(seaTex), { pos: [0, -0.02, 0], parent: CHART }).userData.noCast = true;
  frameOf(CHART, MW, MD, UI.title, UI.plaque);
  const MAPC = canvasOf(1800, 2200, (g, w, h) => { paper(g, w, h); const R = rng(9); g.strokeStyle = 'rgba(96,84,66,.22)'; g.lineWidth = 1.6;
    for (let i = 0; i < 900; i++) { const [x, y] = [R() * w, R() * h], a = fbm(x / 500, y / 500, 2) * 6, l = 20 + R() * 60; g.beginPath(); g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.strokeStyle = 'rgba(150,40,30,.8)'; g.lineWidth = 6; g.setLineDash([26, 10, 6, 10]); g.beginPath(); [[27.8, 60.55], [27.86, 60.62], [27.95, 60.68], [28.02, 60.76]].forEach(([a, b], i) => { const [x, y] = px(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    g.beginPath(); [[28.04, 59.45], [28.1, 59.4]].forEach(([a, b], i) => { const [x, y] = px(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(46,38,30,.8)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [n, lon, lat, sz, gap] of [[UI.fin, 27.1, 60.66, 64, 14], [UI.rus, 28.35, 60.7, 50, 10], [UI.rus, 28.56, 59.62, 46, 8], [UI.est, 27.3, 59.47, 0, 0]]) { const [x, y] = px(lon, lat, w, h); if (sz) spaced(g, n, x, y, sz, gap, '700'); }
    { const [x, y] = px(27.25, 59.435, w, h); spaced(g, UI.est, x, y, 22, 6, '700'); }
    g.font = '700 30px RobotoCondensed'; for (const [n, lon, lat, dx, dy] of [[UI.kotka, ...KOTKA, 0, -34], [UI.hamina, 27.2, 60.58, 30, -22], [UI.ust, 28.4, 59.63, 0, 34]]) { const [x, y] = px(lon, lat, w, h); g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.fillText(n, x + dx, y + dy); } });
  const mapTex = new THREE.CanvasTexture(MAPC); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 16; mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping; mapTex.repeat.set(1 / MW, 1 / MD); mapTex.offset.set(0.5, 0.5);
  const shapeOf = (poly) => { const s = new THREE.Shape(); poly.forEach(([lon, lat], i) => { const [x, z] = toMap(lon, lat); i ? s.lineTo(x, -z) : s.moveTo(x, -z); }); return s; };
  const edge = std('#8d7350', { roughness: 0.95 }), TOP = 0.026;
  const layer = (polys, y, tint) => mesh(new THREE.ExtrudeGeometry(polys.map(shapeOf), { depth: TOP - 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.0035, bevelSegments: 2, curveSegments: 1 }), [std(tint, { map: mapTex, roughness: 0.92 }), edge], { pos: [0, y, 0], rot: [-Math.PI / 2, 0, 0], parent: CHART });
  layer([NORTH, SOUTH], 0, '#bdb198'); layer(ISLES.slice(1), 0, '#c9bea4'); layer([ISLES[0]], 0, '#e9dcb8');
  const inset = (poly, k, c) => poly.map(([a, b]) => [c[0] + (a - c[0]) * k, c[1] + (b - c[1]) * k]);
  layer([inset(NORTH, 0.93, [27.6, 61.2]), inset(SOUTH, 0.9, [27.6, 59.0])].map(clipTo), TOP, '#d2c7ac'); }
// the pins, the thread and its flag, the ring
const [KX0, KZ0] = toMap(...KOTKA), [IX, IZ] = toMap(...LAV);
const pinOf = (x, z, col, hgt = 0.3) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.004, 0.002, hgt, 8), std('#c9ccd2', { metalness: 0.9, roughness: 0.3 }), { pos: [0, hgt / 2, 0], parent: g }); mesh(new THREE.SphereGeometry(0.03, 20, 14), std(col, { roughness: 0.25 }), { pos: [0, hgt, 0], parent: g }); g.position.set(x, 0.02, z); CHART.add(g); return g; };
const PIN_K = pinOf(KX0, KZ0, '#e9e2d0'), PIN_I = pinOf(IX, IZ, '#c8281e', 0.34);
const THREAD = mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 1, 6), std('#c8281e', { roughness: 0.7 }), { parent: CHART });
{ const a = new THREE.Vector3(KX0, 0.3, KZ0), b = new THREE.Vector3(IX, 0.34, IZ); THREAD.userData = { a, b }; }
const KM = card(CHART, 0.3, 0.12, 600, 240, (g, w, h) => { paper(g, w, h, 244, 236, 214); g.fillStyle = '#1d1a16'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '150px "Anton-400"'; g.fillText(UI.km, w / 2, h / 2 + 8); }, { pos: [(KX0 + IX) / 2 + 0.05, 0.36, (KZ0 + IZ) / 2] });
KM.rotation.set(-0.9, 0.5, 0);
const RING = mesh(new THREE.TorusGeometry(0.2, 0.011, 10, 60), std('#c8281e', { roughness: 0.5 }), { pos: [IX, 0.05, IZ], rot: [Math.PI / 2, 0, 0], parent: CHART });
const LAVC = card(CHART, 0.4, 0.1, 800, 200, (g, w, h) => { paper(g, w, h, 244, 236, 214); g.fillStyle = '#1d1a16'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '120px "Anton-400"'; g.fillText(UI.lav, w / 2, h / 2 + 6); }, { pos: [IX + 0.02, 0.06, IZ + 0.33] });
LAVC.rotation.x = -0.5;
// the aerial photograph, lying on the table below the chart
const printOf = (parent, tex, w, capt, pos, rot) => { const asp = tex.image.height / tex.image.width, d = w * asp, g = new THREE.Group(), b = 0.022, cb = 0.07;
  mesh(new THREE.BoxGeometry(w + 2 * b, 0.004, d + b + cb), std('#f1ece0', { roughness: 0.6 }), { pos: [0, 0, (cb - b) / 2], parent: g });
  mesh(new THREE.PlaneGeometry(w, d), std('#ffffff', { map: tex, roughness: 0.35 }), { pos: [0, 0.0026, 0], rot: [-Math.PI / 2, 0, 0], parent: g });
  const ct = canvasTex(900, 90, (c) => { c.fillStyle = '#f1ece0'; c.fillRect(0, 0, 900, 90); c.fillStyle = '#2a2622'; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 46; c.font = `700 ${s}px RobotoCondensed`; while (c.measureText(capt).width > 860) { s--; c.font = `700 ${s}px RobotoCondensed`; } c.fillText(capt, 450, 48); });
  mesh(new THREE.PlaneGeometry(w, w * 0.1), std('#ffffff', { map: ct, roughness: 0.6 }), { pos: [0, 0.0026, d / 2 + cb / 2 + 0.004], rot: [-Math.PI / 2, 0, 0], parent: g });
  g.position.set(...pos); g.rotation.y = rot; g.userData = { pos, rot }; parent.add(g); return g; };
const AIR = printOf(S, PH_AIR, 0.95, UI.ph3, [0.38, 0.05, MD / 2 + 0.1], -0.07);

// ------------------------------------------------------------------ the expedition file (on the table's near edge)
const FILE = new THREE.Group(); S.add(FILE); const FZ = MD / 2 + 1.05, FX = 0;
card(FILE, 1.08, 1.56, 1080, 1560, (g, w, h) => { paper(g, w, h, 206, 170, 112); g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = 5; g.strokeRect(40, 40, w - 80, h - 80);
  g.fillStyle = 'rgba(40,28,16,.85)'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '96px "Anton-400"'; g.fillText(UI.file1, 80, 120); g.font = '700 50px RobotoCondensed'; g.textAlign = 'right'; g.fillText(UI.file2, w - 80, 124); g.textAlign = 'left'; g.fillText(UI.file3, 80, h - 100);
  g.strokeStyle = 'rgba(40,28,16,.5)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(90, h - 60 + i * 0); g.lineTo(w - 90, h - 60); g.stroke(); } }, { pos: [FX, 0.004, FZ], rot: 0.03, thick: 0.008 });
const PR1 = printOf(FILE, PH_FLEET, 0.74, UI.ph1, [FX - 0.07, 0.014, FZ - 0.33], 0.06), PR2 = printOf(FILE, PH_MEM, 0.7, UI.ph2, [FX + 0.08, 0.02, FZ + 0.3], -0.07);
const MAG = new THREE.Group(); FILE.add(MAG);
{ const brass = std('#b8924a', { metalness: 0.85, roughness: 0.3 }); mesh(new THREE.TorusGeometry(0.15, 0.014, 12, 48), brass, { rot: [Math.PI / 2, 0, 0], parent: MAG });
  mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.008, 48), new THREE.MeshPhysicalMaterial({ color: '#dff0ff', transparent: true, opacity: 0.22, roughness: 0.02, clearcoat: 1, envMapIntensity: 14 }), { parent: MAG }).userData.noCast = true;
  mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.3, 16).rotateZ(Math.PI / 2), std('#2a1a10', { roughness: 0.4 }), { pos: [0.215, 0, 0.215], rot: [0, -Math.PI / 4, 0], parent: MAG }); }
const MAG_REST = [FX + 0.1, 0.06, FZ + 0.34];

// ------------------------------------------------------------------ the island model
const ISL = new THREE.Group(); S.add(ISL); const BW = 2.1, BD = 1.3;
const ipt = ([x, y]) => [(x - 480) / 900 * 2.0, (y - 408) / 900 * 2.0 * 1.55];                      // traced on the 900 px aerial; the oblique view is stretched back
const OUTL = spline([[100, 440], [160, 415], [212, 392], [200, 360], [160, 342], [215, 325], [270, 310], [330, 322], [400, 325], [460, 322], [510, 345], [550, 368], [575, 385], [640, 388], [700, 378], [745, 352], [800, 362], [850, 385], [862, 420], [855, 470], [838, 445], [800, 430], [760, 400], [700, 392], [640, 397], [590, 402], [578, 440], [530, 462], [470, 472], [420, 478], [380, 494], [320, 497], [270, 480], [200, 470], [140, 455]].map(ipt), true, 5);
const LAGOON = spline([[290, 437], [330, 428], [380, 450], [430, 462], [380, 469], [320, 458]].map(ipt), true, 5);
const pip = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const WAIST = ipt([610, 393]), HARB = ipt([520, 338]), BODY = ipt([420, 395]), ITOP = 0.03;
// the new things, in model metres: [x, z, rx, rz] clearings; where they stand is illustrative
const CLEAR = [[WAIST[0] - 0.02, WAIST[1] - 0.002, 0.2, 0.05], [HARB[0] - 0.02, HARB[1] + 0.07, 0.13, 0.075], [BODY[0] + 0.1, BODY[1] - 0.12, 0.26, 0.13]];
const inClear = (x, z, m = 1) => CLEAR.some(([cx, cz, rx, rz]) => ((x - cx) / (rx * m)) ** 2 + ((z - cz) / (rz * m)) ** 2 < 1);
{ const tex = canvasTex(1400, 866, (g, w, h) => { g.fillStyle = '#10293a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,200,220,.12)'; g.lineWidth = 1; for (let x = 0; x < w; x += 44) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const P2 = ([x, z]) => [(x / BW + 0.5) * w, (z / BD + 0.5) * h]; for (const [lw, a] of [[70, 0.06], [42, 0.08], [18, 0.13]]) { g.strokeStyle = `rgba(150,205,225,${a})`; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); OUTL.forEach((p, i) => { const [x, y] = P2(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); } });
  mesh(new THREE.BoxGeometry(BW, 0.04, BD), seaMat(tex), { pos: [0, -0.02, 0], parent: ISL }).userData.noCast = true; frameOf(ISL, BW, BD, UI.iTitle, UI.iPlaque);
  const land = canvasTex(1400, 866, (g, w, h) => { paper(g, w, h, 150, 148, 104); const R = rng(4); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${40 + R() * 40},${70 + R() * 50},${40 + R() * 30},.35)`; g.beginPath(); g.arc(R() * w, R() * h, 4 + R() * 12, 0, TAU); g.fill(); } });
  land.wrapS = land.wrapT = THREE.RepeatWrapping; land.repeat.set(1 / BW, 1 / BD); land.offset.set(0.5, 0.5);
  const sh = new THREE.Shape(); OUTL.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); const hole = new THREE.Path(); LAGOON.forEach(([x, z], i) => (i ? hole.lineTo(x, -z) : hole.moveTo(x, -z))); sh.holes.push(hole);
  mesh(new THREE.ExtrudeGeometry(sh, { depth: ITOP - 0.005, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.006, bevelSegments: 2, curveSegments: 1 }), [std('#ffffff', { map: land, roughness: 0.95 }), std('#cdbb8c', { roughness: 0.95 })], { pos: [0, 0, 0], rot: [-Math.PI / 2, 0, 0], parent: ISL }); }
// the forest: small card spruces, thick; the ones in the clearings come down in shot 4
const TREES = []; { const R = rng(31); let n = 0; while (TREES.length < 4200 && n++ < 120000) { const x = (R() - 0.5) * BW, z = (R() - 0.5) * BD; if (!pip(OUTL, x, z) || pip(LAGOON, x, z)) continue; if (fbm(x * 9 + 3, z * 9, 2) < 0.3) continue; TREES.push([x, z, 0.7 + R() * 0.7, R() * TAU, inClear(x, z, 1.05) ? 1 + R() * 0.5 : 0]); } }
const treeGeo = new THREE.ConeGeometry(0.0095, 0.036, 6).translate(0, 0.018, 0);
const FOREST = new THREE.InstancedMesh(treeGeo, std('#ffffff', { roughness: 0.95 }), TREES.length), _D = new THREE.Object3D(); ISL.add(FOREST);
TREES.forEach(([x, z, s], i) => FOREST.setColorAt(i, C3('#000').setRGB(0.035 + 0.04 * hash2(x * 50, z * 50), 0.1 + 0.07 * hash2(z * 70, x * 30), 0.055 + 0.02 * s)));
let treeK = -1; const treesAt = (k) => { if (Math.abs(k - treeK) < 1e-4) return; treeK = k; TREES.forEach(([x, z, s, a, c], i) => { const kk = c ? 1 - ease.io(clamp(k * 2.2 - (c - 1) * 1.6)) : 1; _D.position.set(x, ITOP, z); _D.rotation.set(0, a, c ? (1 - kk) * 1.2 : 0); _D.scale.set(s * (0.02 + 0.98 * kk), s * (0.02 + 0.98 * kk), s * (0.02 + 0.98 * kk)); _D.updateMatrix(); FOREST.setMatrixAt(i, _D.matrix); }); FOREST.instanceMatrix.needsUpdate = true; };
// cleared ground, the old piers
const sandMat = std('#b3a074', { roughness: 0.95, transparent: true, opacity: 0 });
CLEAR.forEach(([x, z, rx, rz]) => { const m = mesh(new THREE.CylinderGeometry(1, 1, 0.003, 40), sandMat, { pos: [x, ITOP + 0.001, z], scale: [rx, 1, rz], parent: ISL }); m.userData.noCast = true; });
const pierMat = std('#6c655a', { roughness: 0.8 });
for (const dx of [-0.07, 0.03]) mesh(new THREE.BoxGeometry(0.016, 0.012, 0.2), pierMat, { pos: [HARB[0] + dx, 0.012, HARB[1] - 0.08], parent: ISL });
// what the satellite images show, as model pieces
const NEW = new THREE.Group(); ISL.add(NEW);
const roofGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.024, 0); s.lineTo(0.024, 0); s.lineTo(0, 0.02); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false }).translate(0, 0, -0.075).rotateY(Math.PI / 2); })();
const shed = (x, z, rot) => { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.14, 0.022, 0.04), std('#c9c4b8', { roughness: 0.8 }), { pos: [0, 0.011, 0], parent: g }); mesh(roofGeo, std('#6a1510', { roughness: 0.75 }), { pos: [0, 0.022, 0], parent: g }); g.position.set(x, ITOP + 0.002, z); g.rotation.y = rot; NEW.add(g); return g; };
const SHEDS = [shed(BODY[0] + 0.02, BODY[1] - 0.2, 0.05), shed(BODY[0] + 0.24, BODY[1] - 0.19, 0.05)];
const QUAY = new THREE.Group(); NEW.add(QUAY);
{ mesh(rbox(0.2, 0.012, 0.05, 0.004), std('#bdb7aa', { roughness: 0.8 }), { pos: [HARB[0] - 0.02, ITOP + 0.004, HARB[1] + 0.035], parent: QUAY });
  mesh(new THREE.BoxGeometry(0.05, 0.02, 0.03), std('#8c95a0', { roughness: 0.6 }), { pos: [HARB[0] - 0.08, ITOP + 0.02, HARB[1] + 0.035], parent: QUAY }); mesh(new THREE.BoxGeometry(0.016, 0.012, 0.1), std('#bdb7aa', { roughness: 0.8 }), { pos: [HARB[0] - 0.12, 0.014, HARB[1] - 0.045], parent: QUAY }); }
const padTex = canvasTex(256, 256, (g) => { g.fillStyle = '#4c4d4f'; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill(); g.strokeStyle = '#f2ecdc'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 104, 0, TAU); g.stroke(); g.fillStyle = '#f2ecdc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '150px "Anton-400"'; g.fillText('H', 128, 138); });
const lightMat = lum(0.2, 0.2, 0.2), LIGHTS = [];
const helipad = (x, z) => { const g = new THREE.Group(); const side = std('#3c3d3f'); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 40), [side, std('#ffffff', { map: padTex, roughness: 0.7 }), side], { pos: [0, 0.003, 0], parent: g });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, m = mesh(new THREE.SphereGeometry(0.0045, 8, 6), lightMat, { pos: [Math.cos(a) * 0.056, 0.008, Math.sin(a) * 0.056], parent: g }); m.userData.noShadow = true; }
  const l = new THREE.PointLight('#ffd27a', 0, 0.5, 2); l.position.set(0, 0.06, 0); g.add(l); LIGHTS.push(l); g.position.set(x, ITOP + 0.002, z); g.rotation.y = Math.PI / 2; NEW.add(g); return g; };
const PADS = [helipad(BODY[0] + 0.02, BODY[1] - 0.075), helipad(BODY[0] + 0.2, BODY[1] - 0.08)];
const PADGLOW = PADS.map((p) => glow(ISL, [p.position.x, ITOP + 0.03, p.position.z], 0.01, 1.0, 0.75, 0.35));
// the permit card and the stamp, on the table edge in front of the island
const PZ = BD / 2 + 0.5, PX = 0;
const PERMIT = card(ISL, 0.86, 0.5, 1290, 750, (g, w, h) => { paper(g, w, h, 238, 232, 214); g.strokeStyle = 'rgba(30,30,40,.6)'; g.lineWidth = 6; g.strokeRect(30, 30, w - 60, h - 60); g.fillStyle = '#1c1c22'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '120px "Anton-400"'; g.fillText(UI.permit1, w / 2, 150); g.font = '700 70px RobotoCondensed'; g.fillText(UI.permit2, w / 2, 280); g.font = 'italic 500 50px RobotoCondensed'; g.fillText(UI.permit3, w / 2, 370);
  g.strokeStyle = 'rgba(30,30,40,.35)'; g.lineWidth = 3; for (const y of [470, 560, 650]) { g.beginPath(); g.moveTo(120, y); g.lineTo(w - 120, y); g.stroke(); } }, { pos: [PX, 0.004, PZ], rot: 0.04 });
const INK = mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({ map: canvasTex(930, 300, (g) => { g.clearRect(0, 0, 930, 300); g.strokeStyle = 'rgba(150,10,8,1)'; g.lineWidth = 14; g.strokeRect(14, 14, 902, 272); g.fillStyle = 'rgba(150,10,8,1)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '190px "Anton-400"'; g.fillText(UI.stamp, 465, 162);
    g.globalCompositeOperation = 'destination-out'; const R = rng(8); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.7})`; g.fillRect(R() * 930, R() * 300, 1 + R() * 5, 1 + R() * 3); } }), transparent: true, depthWrite: false }), { pos: [PX + 0.02, 0.0075, PZ + 0.1], rot: [-Math.PI / 2, 0, 0.13], parent: ISL });
const STAMP = new THREE.Group(); ISL.add(STAMP);
{ mesh(rbox(0.66, 0.05, 0.24, 0.01), std('#3a2617', { roughness: 0.45 }), { pos: [0, 0.03, 0], parent: STAMP }); mesh(new THREE.BoxGeometry(0.64, 0.01, 0.22), std('#7a1512', { roughness: 0.9 }), { pos: [0, 0.004, 0], parent: STAMP });
  mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 20), std('#3a2617', { roughness: 0.4 }), { pos: [0, 0.15, 0], parent: STAMP }); mesh(new THREE.SphereGeometry(0.06, 20, 14), std('#3a2617', { roughness: 0.35 }), { pos: [0, 0.27, 0], parent: STAMP }); STAMP.rotation.y = 0.13; }

castAll(S); treesAt(0);

// ------------------------------------------------------------------ the beats inside the shots
const EV = { ring: T.s1 + 0.7, thread: T.s1 + 1.6, km: T.s1 + 2.3, photo1: T.s2 + 0.45, photo2: T.s2 + 1.25, glass: T.s2 + 2.3, stamp: T.s3 + 1.5, clear: T.s4 + 0.4, shed1: T.s4 + 1.6, shed2: T.s4 + 2.1, quay: T.s4 + 2.8, pad1: T.s4 + 3.6, pad2: T.s4 + 4.2, lights: T.s5 + 0.5 };
const [wx, wz] = [BODY[0] + 0.11, BODY[1] - 0.1];
const SHOTS = [
  { p: [[0, 5.7, 1.5], [0, 5.2, 1.4]], l: [[0, 0, -0.1], [0, 0, -0.05]], p2: [IX + 0.03, 1.5, IZ + 0.85], l2: [IX, 0, IZ + 0.05], dive: 0.66, land: 0.93, f: [0, 0.03, 0.2], f2: [IX, 0.03, IZ], fov: 44, ap: 1.4, key: 52 },
  { p: [[FX + 0.1, 3.5, FZ + 1.5], [FX + 0.04, 3.15, FZ + 1.3]], l: [[FX, 0.02, FZ - 0.1], [FX, 0.02, FZ - 0.06]], f: [FX, 0.03, FZ], fov: 36, ap: 6, key: 20 },
  { p: [[0.1, 3.6, 2.45], [0.05, 3.3, 2.32]], l: [[0, 0, 0.36], [0, 0, 0.38]], f: [0, 0.03, 0.3], fov: 44, ap: 3, key: 34 },
  { p: [[wx + 0.3, 1.25, wz + 1.5], [wx + 0.16, 0.78, wz + 1.0]], l: [[wx, 0.02, wz - 0.05], [wx, 0.02, wz - 0.03]], f: [wx, 0.04, wz], fov: 32, ap: 12, key: 27 },
  { p: [[wx - 0.16, 0.34, wz + 0.74], [wx - 0.1, 0.3, wz + 0.66]], l: [[wx, 0.03, wz], [wx, 0.03, wz]], f: [wx, 0.04, wz + 0.02], fov: 30, ap: 22, key: 1.1 }];
const SEGS = [[0, T.s1, T.s2], [1, T.s2, T.s3], [2, T.s3, T.s4], [3, T.s4, T.s5], [4, T.s5, DUR]];
const segAt = (t) => SEGS.find(([, , b]) => t < b) || SEGS[SEGS.length - 1], shotAt = (t) => segAt(t)[0];
const cam = new THREE.PerspectiveCamera(40, W / H, 0.03, 40), _t = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
let FOCUS = 3;
function poseCam(t) { const [i, t0, t1] = segAt(t), s = SHOTS[i], kk = clamp((t - t0) / (t1 - t0)), k = smooth(s.dive ? clamp(kk / s.dive) : kk), kd = s.dive ? clamp((kk - s.dive) / (s.land - s.dive)) : 0, e = kd * kd * kd * (kd * (kd * 6 - 15) + 10);
  cam.position.lerpVectors(_a.set(...s.p[0]), _b.set(...s.p[1]), k); _t.lerpVectors(_a.set(...s.l[0]), _b.set(...s.l[1]), k); _c.set(...s.f);
  if (kd > 0) { cam.position.lerp(_a.set(...s.p2), e); _t.lerp(_a.set(...s.l2), e); _c.lerp(_a.set(...s.f2), e); }
  cam.position.y += 0.003 * Math.sin(t * 0.9);
  if (cam.fov !== s.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); } cam.lookAt(_t); cam.updateMatrixWorld(true); FOCUS = cam.position.distanceTo(_c); return s; }

const drop = (g, t, t0, hgt = 0.9) => { const { pos, rot } = g.userData, k = clamp((t - t0 + 0.35) / 0.35), b = Math.exp(-Math.max(0, t - t0) * 10) * Math.sin(Math.max(0, t - t0) * 34) * 0.012; g.visible = t > t0 - 0.35; g.position.set(pos[0], pos[1] + (1 - ease.io(k)) * hgt + Math.abs(b), pos[2]); g.rotation.set(0, rot + (1 - k) * 0.5, (1 - k) * 0.25); };
const popUp = (g, t, t0) => { const k = ease.back((t - t0) / 0.4); g.visible = t > t0; g.scale.set(1, Math.max(0.001, k), 1); };
function stateAt(t) {
  const s = poseCam(t), i = shotAt(t);
  CHART.visible = i < 2; AIR.visible = i === 0; FILE.visible = i === 1; ISL.visible = i >= 2;
  // s1: the ring, the thread, its flag
  const kr = ease.back((t - EV.ring) / 0.5); RING.visible = t > EV.ring; RING.scale.setScalar(0.3 + 0.7 * kr + 0.03 * Math.sin(t * 7));
  const kth = ease.io((t - EV.thread) / 0.6), { a, b } = THREAD.userData; THREAD.visible = PIN_K.visible = t > EV.thread - 0.3; _a.lerpVectors(a, b, kth); THREAD.position.lerpVectors(a, _a, 0.5); THREAD.scale.set(1, Math.max(0.001, a.distanceTo(_a)), 1); THREAD.quaternion.setFromUnitVectors(_b.set(0, 1, 0), _c.subVectors(_a, a).normalize());
  KM.visible = t > EV.km; KM.scale.setScalar(Math.max(0.001, ease.back((t - EV.km) / 0.35)));
  // s2: the photographs, the glass
  drop(PR1, t, EV.photo1); drop(PR2, t, EV.photo2);
  { const k = ease.io((t - EV.glass) / 1.0); MAG.visible = i === 1 && t > EV.glass - 0.05; MAG.position.set(lerp(MAG_REST[0] + 0.9, PR2.userData.pos[0] + 0.12, k), 0.07 + 0.05 * Math.sin(k * Math.PI), lerp(MAG_REST[2] + 0.3, PR2.userData.pos[2] - 0.02, k)); }
  // s3: the stamp
  { const d = t - EV.stamp, y = d < -0.5 ? 0.7 : d < 0 ? lerp(0.7, 0.006, ease.io((d + 0.5) / 0.5) ** 2) : d < 0.22 ? 0.006 : lerp(0.006, 0.55, ease.io((d - 0.22) / 0.5)), sx = d > 0.22 ? lerp(0, 0.75, ease.io((d - 0.22) / 0.7)) : 0;
    STAMP.position.set(PX + 0.02 + sx, y, PZ + 0.1 - sx * 0.2); STAMP.visible = i === 2; INK.visible = d >= 0.12; PERMIT.visible = INK.visible ? PERMIT.visible = i === 2 : i === 2; if (i !== 2) INK.visible = false; }
  // s4: the forest clears and the new things stand up
  const kc = i < 3 ? 0 : clamp((t - EV.clear) / 1.4); treesAt(kc); sandMat.opacity = ease.io(kc * 1.3);
  popUp(SHEDS[0], t, EV.shed1); popUp(SHEDS[1], t, EV.shed2); popUp(QUAY, t, EV.quay); popUp(PADS[0], t, EV.pad1); popUp(PADS[1], t, EV.pad2);
  // s5: night; the pads' lights
  const on = i === 4 ? ease.io((t - EV.lights) / 0.5) : i === 3 ? 0.25 : 0, bl = 0.75 + 0.25 * Math.sin(t * 5.2), lv = 0.2 + 3.4 * on * bl; lightMat.color.setRGB(lv, lv * 0.78, lv * 0.36);
  LIGHTS.forEach((l) => { l.intensity = 0.02 * on * bl; }); PADGLOW.forEach((g) => { g.visible = i === 4; g.material.opacity = 0.5 * on * bl; g.scale.setScalar(0.16 + 0.05 * on); });
  key.intensity = i === 4 ? lerp(8, s.key, ease.io((t - T.s5) / 0.6)) : s.key; moon.intensity = i === 4 ? 0.7 : 0.4;
  if (i === 1) { key.position.set(-2.6, 3.4, FZ + 1.6); key.target.position.set(FX, 0, FZ); key.angle = 0.55; } else if (i === 2) { key.position.set(-3.2, 3.6, 2.8); key.target.position.set(0, 0, 0.5); key.angle = 0.62; }
  else if (i >= 3) { key.position.set(-2.6, 2.4, 1.6); key.target.position.set(wx, 0, wz); key.angle = 0.5; } else { key.position.set(-3.6, 4.4, 2.6); key.target.position.set(0, 0, 0.3); key.angle = 0.7; }
  key.target.updateMatrixWorld();
  return s;
}

// ------------------------------------------------------------------ the frame
const tag = (g, text, x, y, { size = 26, a = 1 } = {}) => { if (a <= 0.01) return; g.save(); g.globalAlpha = a; g.font = `700 ${size}px RobotoCondensed`; g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = size; while (g.measureText(text).width > W - 140 && s > 18) { s -= 1; g.font = `700 ${s}px RobotoCondensed`; }
  const w = g.measureText(text).width + 36; g.fillStyle = 'rgba(8,10,12,.74)'; g.beginPath(); g.roundRect(x - w / 2, y - s * 0.85, w, s * 1.7, 8); g.fill(); g.fillStyle = 'rgba(255,240,214,.94)'; g.fillText(text, x, y); g.restore(); };
const TAGS = [['tag1', T.s1 + 1.0, T.s2 - 0.1, 1712], ['tag1b', T.s1 + 1.3, T.s2 - 0.1, 1766], ['tag2', T.s2 + 1.0, T.s3 - 0.1], ['tag3', T.s3 + 1.2, T.s4 - 0.1], ['tag4', T.s4 + 1.0, T.s5 - 0.1], ['tag5', T.s5 + 1.0, DUR - 0.2]];
let BUSY = null;
function frame(t, captions = true, kForce = 0) {
  const K = kForce || Number(Q.get('subs') || 0) || 3, SH = 0.5 / FPS, s = stateAt(t), i = shotAt(t);
  shoot(S, cam, { K, t, seed: Math.floor(t * 24), grade: { focus: FOCUS, aperture: s.ap, maxBlur: 28, tilt: 0, exposure: i === 4 ? 1.05 : 0.95, bloomA: i === 4 ? 0.5 : 0.3, bloomB: i === 4 ? 0.4 : 0.24, threshold: 1.1, vignette: 0.7, streak: i === 4 ? 0.16 : 0.06, streakThreshold: 4, grain: 0.05,
      lift: [0.008, 0.007, 0.012], gain: i === 4 ? [0.96, 1.0, 1.08] : [1.03, 1.0, 0.97], sat: 1.04, contrast: 1.12 },
    update(j) { const tt = t + ((j + 0.5) / K - 0.5) * SH * (i === 0 ? 0.22 : 1); poseCam(tt); } });
  const g = g2d; g.setTransform(1, 0, 0, 1, 0, 0);
  CAP.bug(g);
  for (const [k, a0, a1, y = 1760] of TAGS) tag(g, UI[k], W / 2, y, { a: clamp((t - a0) / 0.3) * clamp((a1 - t) / 0.3) });
  if (captions) CAP.draw(g, P, t, { busy: BUSY || {} });
  return out;
}
frame(1.0, false, 1);
if (Q.get('busy') !== '0') BUSY = CAP.measureBusy(g2d, P, (t) => frame(t, false, 1), 3);
const cueNames = Object.keys(EV);
window.__film = { fps: FPS, frames: Math.round(DUR * FPS), events: { ...T, lang: LANG, ...EV, cueNames, ...CAP.events(P), quiet: [] }, lang: LANG,
  report: { ...CAP.report(g2d, P, { keep: () => [], busy: BUSY || {} }), look: 'night kit: a sea chart, an expedition file with real photographs, a table model of the island; desk lamp, depth of field' },
  frame(i, q = 0.92) { return frame(i / FPS).toDataURL('image/jpeg', q); },
  still(t) { return frame(t).toDataURL('image/png'); } };
window.__ready = true;
