// NOT YET LISTED, the HELSINKI CUT (RFH · Helsinki's data-center projects), 3D, 10 Dec. Owner, 10 Dec: "Yes, rework and
// make stills. Needs to look impressive." The message changed (plan/films/48-not-yet-listed.md): no register, no bill.
// Device: ONE OBJECT, explored by a camera — a table model of Helsinki at night under a desk lamp. The coast is cut
// from layered card, the sea is dark glass, the districts are small card blocks. Five pins go in, each with its street
// address. One block is lit from inside. Then the mayors' in-tray, the neighbours' houses, the neighbours' noticeboard.
// v2 (owner, 10-11 Dec: "five private projects pending" + national numbers). A NEW first shot widens the film: a tall paper
// map of FINLAND on the same table, 145 small pins raining in (about one in ten brass, the rest dull), a counter card,
// then a dive to a red-ringed Helsinki for the cut. The old houses shot is now a 1.5 s head on the noticeboard shot.
//   s1  FINLAND: 145 pins, the counter, the dive   s2 the Helsinki model and its five pins   s3 the price tag
//   s4  the mayors' in-tray   s5 the houses for a beat, then the noticeboard
// (v1 list, for the record:)
//   s1  the model, a slow push-in while the five pins land
//   s2  macro: the Herttoniemi pin, its price tag, the hall lit from inside
//   s3  the mayors' in-tray on the table edge, empty; the hall glows out of focus behind it
//   s4  the houses across the road from the hall, windows lit
//   s5  the neighbourhood noticeboard: one card, YARD SHOP; the hall looms behind
// The coastline is HAND-DRAWN and stylised (Natural Earth has 28 points here); positions are approximate, nothing is to scale.
import { THREE, W, H, Q, FPS, TAU, clamp, lerp, smooth, ease, rng, C3, hash2, fbm, canvasTex, std, lum, mesh, rbox, glow,
  shadowed, castAll, canvasOf, shoot, out, g2d, renderer } from '../kit/night.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as CAP from '../../pipeline/text/captions.js';

const LANG = Q.get('lang') || 'en', TYPE = '"Courier 10 Pitch", "Courier New", monospace';
const COPY = await CAP.loadCopy('copy.json');
const BEATS = [['s1', 0], ['s2', 5.8], ['s3', 10.8], ['s4', 15.2], ['s5', 19.6], ['end', 25.6]];
const P = CAP.plan(COPY, LANG, BEATS, { snap: 0.25 }), T = P.T, DUR = T.end, UI = P.ui;

// ------------------------------------------------------------------ the geography (lon, lat), hand-drawn
const LON0 = 25.04, LAT0 = 60.2175, KX = Math.cos(60.2 * Math.PI / 180), SC = 10.9;       // degrees → metres on the table
const BOX = { w: 24.86, e: 25.22, s: 60.105, n: 60.33 };   // v2 (owner: "make the map look a bit better"): a PORTRAIT sheet, so the map fills a portrait frame
const MW = (BOX.e - BOX.w) * KX * SC, MD = (BOX.n - BOX.s) * SC;
const toMap = (lon, lat) => [(lon - LON0) * KX * SC, -(lat - LAT0) * SC];                 // x east, z south (toward the first camera)
const spline = (pts, closed, n = 7) => new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0)), closed, 'centripetal').getPoints(pts.length * n).map((v) => [v.x, v.y]);
const COAST = spline([[25.28, 60.225], [25.25, 60.215], [25.22, 60.20], [25.20, 60.188], [25.17, 60.183], [25.145, 60.19], [25.13, 60.20], [25.115, 60.205], [25.10, 60.215], [25.092, 60.222],
  [25.085, 60.215], [25.085, 60.205], [25.08, 60.195], [25.07, 60.19], [25.055, 60.188], [25.04, 60.186], [25.03, 60.19], [25.02, 60.195], [25.012, 60.20], [25.01, 60.21], [25.005, 60.218],
  [24.995, 60.226], [24.985, 60.222], [24.98, 60.212], [24.975, 60.20], [24.978, 60.19], [24.975, 60.182], [24.965, 60.178], [24.962, 60.172], [24.966, 60.168], [24.978, 60.167], [24.976, 60.163],
  [24.958, 60.164], [24.96, 60.160], [24.955, 60.156], [24.945, 60.154], [24.935, 60.156], [24.925, 60.152], [24.92, 60.150], [24.915, 60.153], [24.908, 60.152], [24.905, 60.158], [24.912, 60.163],
  [24.918, 60.168], [24.905, 60.170], [24.90, 60.176], [24.903, 60.184], [24.90, 60.192], [24.89, 60.198], [24.878, 60.196], [24.868, 60.20], [24.86, 60.205], [24.845, 60.205], [24.83, 60.20],
  [24.82, 60.19], [24.815, 60.18], [24.80, 60.175]], false);
// everything is drawn wider than the sheet and CUT to it, the way a map is trimmed
const clipTo = (poly) => { let out = poly; for (const [ax, sgn, lim] of [[0, 1, BOX.w], [0, -1, BOX.e], [1, 1, BOX.s], [1, -1, BOX.n]]) { const inp = out; out = []; const ins = (q) => sgn * (q[ax] - lim) >= 0;
    for (let i = 0; i < inp.length; i++) { const a = inp[i], b = inp[(i + 1) % inp.length]; if (ins(a)) out.push(a); if (ins(a) !== ins(b)) { const k = (lim - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } } return out; };
const MAIN = clipTo([[24.78, 60.34], [25.30, 60.34], ...COAST]);
const TOOLO = spline([[24.931, 60.1755], [24.939, 60.1745], [24.9445, 60.178], [24.943, 60.183], [24.936, 60.1845], [24.931, 60.181]], true, 5);   // Töölönlahti: the bay inside the city
const ISLES = [[[24.855, 60.165], [24.87, 60.17], [24.888, 60.165], [24.89, 60.156], [24.878, 60.15], [24.86, 60.152], [24.852, 60.158]],        // Lauttasaari
  [[24.99, 60.19], [25.005, 60.19], [25.012, 60.186], [25.005, 60.182], [24.992, 60.183]],                                                        // Kulosaari
  [[25.02, 60.18], [25.04, 60.182], [25.06, 60.178], [25.065, 60.168], [25.055, 60.158], [25.04, 60.155], [25.025, 60.16], [25.018, 60.17]],     // Laajasalo
  [[24.975, 60.148], [24.99, 60.15], [24.995, 60.143], [24.985, 60.138], [24.975, 60.141]],                                                       // Suomenlinna
  [[25.03, 60.15], [25.06, 60.152], [25.075, 60.145], [25.065, 60.136], [25.04, 60.137], [25.028, 60.143]],                                       // Santahamina
  [[24.98, 60.177], [24.99, 60.178], [24.992, 60.173], [24.984, 60.172]], [[24.88, 60.183], [24.888, 60.185], [24.89, 60.18], [24.883, 60.178]],   // Korkeasaari, Seurasaari
  [[25.075, 60.185], [25.088, 60.186], [25.09, 60.18], [25.078, 60.178]], [[25.10, 60.17], [25.112, 60.172], [25.115, 60.165], [25.103, 60.163]],
  [[24.93, 60.14], [24.938, 60.141], [24.937, 60.136]], [[25.14, 60.16], [25.152, 60.163], [25.158, 60.156], [25.146, 60.153]], [[24.835, 60.145], [24.846, 60.147], [24.848, 60.14], [24.838, 60.139]],
  [[25.21, 60.165], [25.225, 60.168], [25.228, 60.16], [25.214, 60.158]]].map((p) => clipTo(spline(p, true, 6))).filter((p) => p.length > 2);
const UP2 = [[[24.86, 60.215], [24.90, 60.21], [24.93, 60.2], [24.945, 60.188], [24.955, 60.192], [24.965, 60.21], [24.96, 60.24], [24.93, 60.27], [24.88, 60.29], [24.83, 60.28], [24.82, 60.24]],
  [[25.035, 60.218], [25.06, 60.2155], [25.1, 60.228], [25.15, 60.226], [25.2, 60.24], [25.24, 60.27], [25.2, 60.3], [25.1, 60.3], [25.04, 60.28], [25.022, 60.25]],
  [[24.985, 60.252], [25.0, 60.247], [25.018, 60.27], [25.0, 60.3], [24.972, 60.3], [24.968, 60.272]]].map((p) => clipTo(spline(p, true, 6))).filter((p) => p.length > 2);
const UP3 = [[[24.86, 60.235], [24.9, 60.228], [24.935, 60.225], [24.94, 60.25], [24.91, 60.272], [24.86, 60.275], [24.84, 60.255]],
  [[25.08, 60.245], [25.12, 60.242], [25.17, 60.255], [25.19, 60.28], [25.14, 60.292], [25.09, 60.285], [25.065, 60.262]]].map((p) => clipTo(spline(p, true, 6))).filter((p) => p.length > 2);
const pip = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const onLand = (lon, lat) => (pip(MAIN, lon, lat) && !pip(TOOLO, lon, lat)) || ISLES.some((p) => pip(p, lon, lat));
const TOP = 0.024, groundY = (lon, lat) => TOP * (1 + (UP2.some((p) => pip(p, lon, lat)) ? 1 : 0) + (UP3.some((p) => pip(p, lon, lat)) ? 1 : 0));

// the lines every layer carries, and the blocks keep clear of: the main roads, the railway, the metro
const ROADS = [[[24.975, 60.187], [24.995, 60.187], [25.01, 60.19], [25.03, 60.195], [25.05, 60.2005], [25.08, 60.208], [25.11, 60.215], [25.15, 60.213], [25.2, 60.22], [25.28, 60.235]],          // Itäväylä
  [[24.94, 60.168], [24.925, 60.19], [24.905, 60.215], [24.89, 60.24], [24.875, 60.27], [24.86, 60.31], [24.855, 60.34]], [[24.975, 60.19], [24.985, 60.21], [25.0, 60.23], [25.02, 60.25], [25.04, 60.27], [25.07, 60.31], [25.09, 60.34]],
  [[24.955, 60.20], [24.955, 60.23], [24.96, 60.26], [24.965, 60.31], [24.967, 60.34]], [[24.80, 60.22], [24.85, 60.228], [24.90, 60.238], [24.95, 60.243], [25.0, 60.24], [25.04, 60.232], [25.075, 60.22], [25.09, 60.212]],
  [[24.915, 60.165], [24.89, 60.163], [24.87, 60.162], [24.85, 60.165], [24.80, 60.165]], [[24.80, 60.285], [24.9, 60.295], [25.0, 60.295], [25.1, 60.275], [25.18, 60.25], [25.2, 60.22]]];
const RAIL = [[24.941, 60.172], [24.935, 60.2], [24.955, 60.23], [24.99, 60.255], [25.02, 60.29], [25.04, 60.31], [25.05, 60.34]];
const METRO = [[24.915, 60.163], [24.932, 60.169], [24.942, 60.171], [24.951, 60.179], [24.961, 60.187], [24.977, 60.1875], [25.0, 60.1858], [25.05, 60.1853], [25.079, 60.191], [25.085, 60.201], [25.078, 60.21]],   // v3: the model's line swings SOUTH of the houses' street (it used to cut through it); not the real alignment
  METRO_N = [[25.078, 60.21], [25.077, 60.223], [25.083, 60.236], [25.11, 60.239]], METRO_E = [[25.078, 60.21], [25.094, 60.214], [25.12, 60.206], [25.145, 60.207]];
const STATIONS = [METRO[0], METRO[1], METRO[2], METRO[3], METRO[4], METRO[5], METRO[6], METRO[8], METRO[10], METRO_N[1], METRO_N[2], METRO_N[3], METRO_E[1], METRO_E[2], METRO_E[3]];
const NAMES = [['KAMPPI', 24.928, 60.1685, 20], ['TÖÖLÖ', 24.918, 60.182, 20], ['PASILA', 24.935, 60.2, 22], ['KALLIO', 24.953, 60.186, 20], ['MUNKKINIEMI', 24.873, 60.203, 18], ['LAUTTASAARI', 24.871, 60.16, 18],
    ['KULOSAARI', 25.0, 60.186, 14], ['LAAJASALO', 25.04, 60.168, 20], ['VUOSAARI', 25.15, 60.212, 22], ['MALMI', 25.01, 60.252, 22], ['VIIKKI', 25.01, 60.234, 18], ['OULUNKYLÄ', 24.965, 60.232, 18], ['HAAGA', 24.89, 60.222, 20],
    ['KONTULA', 25.088, 60.242, 20], ['VANTAA', 25.03, 60.318, 26], ['PUISTOLA', 25.05, 60.288, 18], ['KANNELMÄKI', 24.885, 60.245, 18], ['PAKILA', 24.94, 60.268, 18], ['MAUNULA', 24.93, 60.238, 16], ['PUKINMÄKI', 24.99, 60.275, 16], ['SUOMENLINNA', 24.985, 60.144, 13], ['SANTAHAMINA', 25.05, 60.144, 16], ['TAPANILA', 25.04, 60.266, 18], ['MELLUNMÄKI', 25.11, 60.243, 16]];
const nearLine = (x, z, lines, r) => lines.some((ln) => { for (let i = 0; i < ln.length - 1; i++) { const [ax, az] = toMap(...ln[i]), [bx, bz] = toMap(...ln[i + 1]), dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(x - ax - dx * k, z - az - dz * k) < r) return true; } return false; });
// the five: [key, lon, lat, flag side, needle height]
const PINS = [['p4', 24.918, 60.165, -1, 0.34], ['p3', 24.957, 60.172, 1, 0.46], ['p1', 25.047, 60.2045, -1, 0.62], ['p5', 25.082, 60.211, 1, 0.34], ['p2', 25.066, 60.2265, 1, 0.5]];
const HALL = toMap(25.047, 60.2045), LAND = PINS.map((p, i) => T.s2 + 0.7 + i * 0.62);
const TB = T.s5 + 1.5;                                                                     // inside shot 5: the cut from the houses to the noticeboard
const EV = { rain: T.s1 + 0.5, count: T.s1 + 2.9, ring: T.s1 + 4.0, pin1: LAND[0], pin2: LAND[1], pin3: LAND[2], pin4: LAND[3], pin5: LAND[4], tag: T.s3 + 0.5, hall: T.s3 + 1.2, tray: T.s4 + 0.3, windows: T.s5 + 0.3, card: TB + 0.5 };

// ------------------------------------------------------------------ the room: a wooden table, one desk lamp, the night behind
const S = new THREE.Scene(); S.background = C3('#050608');
S.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.16;
S.add(new THREE.HemisphereLight('#3c4a66', '#0a0806', 0.5));
const key = new THREE.SpotLight('#ffcf9a', 60, 16, 0.55, 0.8, 1.3); key.position.set(-3.3, 2.5, 1.9); key.target.position.set(0.1, 0, 0.2); S.add(key, key.target);
shadowed(key, 4096, 1.5, 12, { bias: -0.00025, normalBias: 0.012 });
const moon = new THREE.DirectionalLight('#6e8cff', 0.55); moon.position.set(3, 4, -3); S.add(moon);
{ const wood = canvasTex(1024, 1024, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const gr = fbm(x / 420, y / 14 + fbm(x / 160, y / 160, 2) * 3, 4), v = 0.3 + gr * 0.5 + (hash2(x, y) - 0.5) * 0.05, i = (y * w + x) * 4;
    im.data[i] = 66 * v + 16; im.data[i + 1] = 54 * v + 13; im.data[i + 2] = 46 * v + 12; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(3, 3);
  mesh(new THREE.BoxGeometry(12, 0.1, 10), std('#e2dad2', { map: wood, roughness: 0.55 }), { pos: [0, -0.09, 0], parent: S }); }

// ------------------------------------------------------------------ the model: the sea as dark glass, the land as layered card
const MODEL = new THREE.Group(); S.add(MODEL); const THREAD = new THREE.Group();
const px = (lon, lat, w, h) => { const [x, z] = toMap(lon, lat); return [(x / MW + 0.5) * w, (z / MD + 0.5) * h]; };
// the sea is a CHART under glass: a grid, depth rings round every shore, the gulf's name, a compass rose
const seaTex = canvasTex(1400, 1760, (g, w, h) => { g.fillStyle = '#12303f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,200,220,.14)'; g.lineWidth = 1; for (let x = 0; x < w; x += 44) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const ring = (poly, lw, a) => { g.strokeStyle = `rgba(150,205,225,${a})`; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); poly.forEach(([lo, la], i) => { const [x, y] = px(lo, la, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); };
  for (const [lw, a] of [[46, 0.07], [26, 0.09], [10, 0.13]]) for (const p of [MAIN, ...ISLES]) ring(p, lw, a);                                    // shallows, drawn as fading rings
  g.fillStyle = 'rgba(190,228,240,.62)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const spaced = (txt, lon, lat, size, gap, it = 'italic ') => { g.font = `${it}700 ${size}px RobotoCondensed`; const [x, y] = px(lon, lat, w, h); const ws = [...txt].map((c) => g.measureText(c).width + gap), tot = ws.reduce((a, b) => a + b, 0); let cx = x - tot / 2; [...txt].forEach((c, i) => { g.fillText(c, cx + ws[i] / 2, y); cx += ws[i]; }); };
  spaced(UI.gulf, 25.098, 60.1235, 40, 13); spaced(UI.gulf2, 25.098, 60.1165, 22, 10);
  spaced(UI.bay1, 24.892, 60.1795, 15, 3); spaced(UI.bay2, 25.0, 60.207, 15, 3); spaced(UI.bay3, 25.105, 60.193, 13, 2);
  { const [cx, cy] = px(25.175, 60.129, w, h), r = 78; g.strokeStyle = 'rgba(190,228,240,.6)'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, r * 0.62, 0, TAU); g.stroke();   // the compass rose
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, l = i % 4 === 0 ? 1.34 : i % 2 === 0 ? 1.0 : 0.8; g.fillStyle = i % 4 === 0 ? 'rgba(230,244,250,.82)' : 'rgba(190,228,240,.5)'; g.beginPath(); g.moveTo(cx + Math.sin(a) * r * l, cy - Math.cos(a) * r * l); g.lineTo(cx + Math.sin(a + 0.16) * r * 0.2, cy - Math.cos(a + 0.16) * r * 0.2); g.lineTo(cx + Math.sin(a - 0.16) * r * 0.2, cy - Math.cos(a - 0.16) * r * 0.2); g.fill(); }
    g.fillStyle = 'rgba(230,244,250,.9)'; g.font = '700 40px RobotoCondensed'; g.fillText('N', cx, cy - r * 1.34 - 26); } });
const SEA = mesh(new THREE.BoxGeometry(MW, 0.04, MD), new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: seaTex, roughness: 0.07, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 9 }), { pos: [0, -0.02, 0], parent: MODEL });
{ const oak = std('#3a2617', { roughness: 0.5 }), t = 0.07, hh = 0.09;                        // the frame round the board
  for (const [w, d, x, z] of [[MW + 2 * t, t, 0, -MD / 2 - t / 2], [MW + 2 * t, t, 0, MD / 2 + t / 2], [t, MD, -MW / 2 - t / 2, 0], [t, MD, MW / 2 + t / 2, 0]]) mesh(rbox(w, hh, d, 0.012), oak, { pos: [x, hh / 2 - 0.045, z], parent: MODEL });
  const pl = canvasTex(900, 150, (g) => { const gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, '#d9b76a'); gr.addColorStop(0.5, '#b8924a'); gr.addColorStop(1, '#8f6d33'); g.fillStyle = gr; g.fillRect(0, 0, 900, 150);
    g.fillStyle = '#2a1e0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '74px "Anton-400"'; g.fillText(UI.title, 450, 56); g.font = '700 24px RobotoCondensed'; g.fillText(UI.plaque, 450, 118); });
  mesh(new THREE.BoxGeometry(0.62, 0.104, 0.006), std('#ffffff', { map: pl, metalness: 0.75, roughness: 0.32 }), { pos: [-0.35, 0.0, MD / 2 + t + 0.004], parent: MODEL }); }
// the printed sheet that every land layer carries: roads, rail, parks, names
const MAPC = canvasOf(2200, 2768, (g, w, h) => {
  const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 0.9 + fbm(x / 90, y / 90, 3) * 0.14 + (hash2(x, y) - 0.5) * 0.07, i = (y * w + x) * 4; im.data[i] = 226 * v; im.data[i + 1] = 211 * v; im.data[i + 2] = 178 * v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
  const line = (pts, col, lw, dash) => { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash(dash || []); g.beginPath(); spline(pts, false, 8).forEach(([a, b], i) => { const [x, y] = px(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]); };
  const blob = (pts, col) => { g.fillStyle = col; g.beginPath(); spline(pts, true, 6).forEach(([a, b], i) => { const [x, y] = px(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.fill(); };
  blob([[24.915, 60.195], [24.93, 60.2], [24.925, 60.23], [24.915, 60.26], [24.9, 60.29], [24.885, 60.288], [24.9, 60.25], [24.908, 60.22]], 'rgba(120,150,96,.55)');     // the Central Park
  blob([[24.995, 60.228], [25.02, 60.225], [25.03, 60.24], [25.01, 60.248], [24.99, 60.24]], 'rgba(120,150,96,.5)'); blob([[25.16, 60.2], [25.19, 60.2], [25.2, 60.215], [25.17, 60.22]], 'rgba(120,150,96,.45)');
  blob([[25.1, 60.255], [25.14, 60.25], [25.16, 60.27], [25.12, 60.28]], 'rgba(120,150,96,.4)'); blob([[24.83, 60.21], [24.85, 60.213], [24.85, 60.225], [24.83, 60.225]], 'rgba(120,150,96,.4)');
  const R = rng(9); g.strokeStyle = 'rgba(96,84,66,.28)'; g.lineWidth = 1.6;                                                                                             // a hatch of side streets
  for (let i = 0; i < 1500; i++) { const lon = lerp(BOX.w, BOX.e, R()), lat = lerp(BOX.s, BOX.n, R()), [x, y] = px(lon, lat, w, h), a = (Math.round(R() * 3) * Math.PI) / 2 + (fbm(x / 500, y / 500, 2) - 0.5) * 1.6, l = 20 + R() * 60; g.beginPath(); g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (const r of ROADS) line(r, 'rgba(70,58,44,.8)', 17); for (const r of ROADS) line(r, '#f6e7ae', 10);
  line(RAIL, 'rgba(40,36,32,.85)', 7, [22, 12]);
  for (const m of [METRO, METRO_N, METRO_E]) line(m, 'rgba(120,52,14,.55)', 9);
  g.fillStyle = 'rgba(46,38,30,.78)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [n, lon, lat, sz] of NAMES) {
    const [x, y] = px(lon, lat, w, h); g.font = `700 ${sz * 2.3}px RobotoCondensed`; g.fillText(n, x, y); }
});
const mapTex = new THREE.CanvasTexture(MAPC); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 16; mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping; mapTex.repeat.set(1 / MW, 1 / MD); mapTex.offset.set(0.5, 0.5);
const shapeOf = (poly) => { const s = new THREE.Shape(); poly.forEach(([lon, lat], i) => { const [x, z] = toMap(lon, lat); i ? s.lineTo(x, -z) : s.moveTo(x, -z); }); return s; };
const edge = std('#8d7350', { roughness: 0.95 });
function layer(polys, y, tint) { const shapes = polys.map(shapeOf); if (polys[0] === MAIN) shapes[0].holes.push(shapeOf(TOOLO));
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: TOP - 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.0035, bevelSegments: 2, curveSegments: 1 });
  return mesh(geo, [std(tint, { map: mapTex, roughness: 0.92 }), edge], { pos: [0, y, 0], rot: [-Math.PI / 2, 0, 0], parent: MODEL }); }
layer([MAIN, ...ISLES], 0, '#b9ad94'); layer(UP2, TOP, '#cfc4aa'); layer(UP3, TOP * 2, '#e4d9bf');
// the districts: small card blocks, thick where the city is
{ const HUBS = [[24.94, 60.169, 0.022, 1], [24.953, 60.185, 0.014, 0.8], [24.932, 60.2, 0.012, 0.75], [25.082, 60.2105, 0.012, 0.75], [25.03, 60.196, 0.012, 0.55], [25.068, 60.226, 0.011, 0.6], [25.145, 60.21, 0.016, 0.6],
    [25.012, 60.251, 0.013, 0.55], [24.875, 60.199, 0.011, 0.5], [24.87, 60.16, 0.011, 0.5], [25.087, 60.237, 0.012, 0.5], [24.965, 60.231, 0.012, 0.4], [24.893, 60.222, 0.012, 0.45], [24.812, 60.18, 0.012, 0.45], [25.04, 60.168, 0.014, 0.3]];
  const dens = (lon, lat) => { let d = 0.008; for (const [a, b, r, k] of HUBS) { const q = ((lon - a) * KX) ** 2 + (lat - b) ** 2; d += k * Math.exp(-q / (2 * r * r)); } return d; };
  const R = rng(21), list = [], [hx, hz] = HALL;
  for (let i = 0; i < 60000 && list.length < 1050; i++) { const lon = lerp(BOX.w, BOX.e, R()), lat = lerp(BOX.s, BOX.n, R()), d = dens(lon, lat); if (R() > d || !onLand(lon, lat)) continue;
    const [x, z] = toMap(lon, lat); if (x - hx > -0.5 && x - hx < 0.3 && z - hz > -0.13 && z - hz < 0.5) continue;                     // the hall's plot and the houses' street are built by hand
    if (PINS.some(([, a, b]) => { const [u, v] = toMap(a, b); return Math.hypot(x - u, z - v) < 0.03; })) continue;
    if (nearLine(x, z, [...ROADS, RAIL, METRO, METRO_N, METRO_E], 0.03)) continue;
    if (NAMES.some(([n, a, b, sz]) => { const [u, v] = toMap(a, b); return Math.abs(z - v) < 0.03 && Math.abs(x - u) < n.length * sz * 0.0011 + 0.02; })) continue;   // and the names                                                   // the streets and the lines stay readable
    if (!onLand(lon + 0.002, lat) || !onLand(lon - 0.002, lat) || !onLand(lon, lat + 0.001) || !onLand(lon, lat - 0.001)) continue;
    list.push([x, groundY(lon, lat), z, d, R(), R(), R()]); }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#ffffff', { roughness: 0.9 }), list.length), D = new THREE.Object3D(), col = new THREE.Color();
  list.forEach(([x, y, z, d, a, b, c], i) => { const hgt = 0.006 + (0.008 + d * 0.026) * (0.4 + a), w = 0.014 + b * 0.02, dp = 0.014 + c * 0.02; D.position.set(x, y + hgt / 2, z); D.rotation.y = (Math.round(a * 3) * Math.PI) / 8 + (b - 0.5) * 0.3; D.scale.set(w, hgt, dp); D.updateMatrix(); im.setMatrixAt(i, D.matrix);
    col.set(c < 0.14 ? '#b9805c' : c < 0.24 ? '#8c989e' : '#d9cfba').multiplyScalar(0.72 + a * 0.3); im.setColorAt(i, col); });
  im.castShadow = im.receiveShadow = true; MODEL.add(im); }

// the metro: one orange THREAD strung over the model from station to station (it crosses the water, as the line does)
{ const thr = new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.7, emissive: '#ff5a00', emissiveIntensity: 0.25 }), nail = std('#d2aa52', { metalness: 0.95, roughness: 0.25 });
  MODEL.add(THREAD);
  const yOf = (lon, lat) => (onLand(lon, lat) ? groundY(lon, lat) : 0) + 0.006;   // v3: the thread lies ON the card; it used to hang at 0.045 and crossed the houses' fronts
  for (const ln of [METRO, METRO_N, METRO_E]) { const pts = ln.map(([a, b]) => { const [x, z] = toMap(a, b); return new THREE.Vector3(x, yOf(a, b), z); });
    const sag = []; for (let i = 0; i < pts.length - 1; i++) { sag.push(pts[i]); const m = pts[i].clone().lerp(pts[i + 1], 0.5); sag.push(m); } sag.push(pts[pts.length - 1]);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sag, false, 'catmullrom', 0.2), sag.length * 6, 0.0045, 6), thr, { parent: THREAD }); }
  for (const [a, b] of STATIONS) { const [x, z] = toMap(a, b), y = yOf(a, b); mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 14), nail, { pos: [x, y + 0.001, z], parent: MODEL }); } }   // stations: flat brass studs, flush
// the title: a paper cartouche lying on the glass in the south-west corner, where every camera above the model sees it
{ const tc = canvasTex(1100, 400, (g) => { g.fillStyle = '#f1e8cf'; g.fillRect(0, 0, 1100, 400); const im = g.getImageData(0, 0, 1100, 400); for (let i = 0; i < 1100 * 400; i++) { const n = (hash2(i % 1100, (i / 1100) | 0) - 0.5) * 14; im.data[i * 4] += n; im.data[i * 4 + 1] += n; im.data[i * 4 + 2] += n; } g.putImageData(im, 0, 0);
    g.strokeStyle = '#2a1e0c'; g.lineWidth = 8; g.strokeRect(18, 18, 1064, 364); g.lineWidth = 2; g.strokeRect(34, 34, 1032, 332); g.fillStyle = '#2a1e0c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '210px "Anton-400"'; g.fillText(UI.title, 550, 168); g.font = '700 38px RobotoCondensed'; g.fillText(UI.plaque, 550, 318); });
  const [x, z] = toMap(24.948, 60.1215); const m = mesh(new THREE.BoxGeometry(0.74, 0.004, 0.27), [std('#d8cdb0'), std('#d8cdb0'), std('#ffffff', { map: tc, roughness: 0.9 }), std('#d8cdb0'), std('#d8cdb0'), std('#d8cdb0')], { pos: [x, 0.004, z], rot: [0, 0.035, 0], parent: MODEL }); m.castShadow = true; }

// ------------------------------------------------------------------ the hall in Herttoniemi, lit from inside; the houses across the road
const HG = new THREE.Group(); HG.position.set(HALL[0] - 0.13, TOP, HALL[1] - 0.03); HG.rotation.y = 0.1; MODEL.add(HG);
const slab = std('#23272d', { roughness: 0.55, metalness: 0.3 });
mesh(rbox(0.26, 0.085, 0.13, 0.004), slab, { pos: [0, 0.0425, 0], parent: HG }); mesh(rbox(0.12, 0.06, 0.1, 0.004), slab, { pos: [-0.2, 0.03, 0.01], parent: HG });
const louvres = lum(0, 0, 0), louvreTex = canvasTex(512, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#fff'; for (let x = 6; x < 512; x += 14) g.fillRect(x, 10, 9, 44); });
louvres.map = louvreTex;
for (const [w, x, y, z, ry] of [[0.24, 0, 0.05, 0.0655, 0], [0.11, -0.2, 0.036, 0.0605, 0], [0.115, 0.1305, 0.05, 0, Math.PI / 2]]) mesh(new THREE.PlaneGeometry(w, 0.03), louvres, { pos: [x, y, z], rot: [0, ry, 0], parent: HG });
for (let i = 0; i < 6; i++) mesh(rbox(0.028, 0.014, 0.028, 0.003), std('#3a4048', { metalness: 0.5, roughness: 0.4 }), { pos: [-0.1 + i * 0.04, 0.092, -0.02 + (i % 2) * 0.04], parent: HG });   // the chillers on the roof
const hallGlow = glow(HG, [0, 0.06, 0.09], 0.3, 0.45, 0.8, 1.0), hallLight = new THREE.PointLight('#8fd0ff', 0, 1.6, 1.6); hallLight.position.set(0.02, 0.07, 0.16); HG.add(hallLight);
const HOUSES = new THREE.Group(); MODEL.add(HOUSES);
const winMat = lum(0, 0, 0), winTex = canvasTex(64, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(8, 14, 18, 22); g.fillRect(38, 14, 18, 22); }); winMat.map = winTex;
{ const R = rng(4), gable = (w, h, d, roof) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + roof); s.lineTo(-w / 2, h); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  for (let i = 0; i < 9; i++) { const w = 0.05 + R() * 0.012, h = 0.03 + R() * 0.01, d = 0.045 + R() * 0.01, x = HALL[0] - 0.4 + i * 0.066 + (R() - 0.5) * 0.01, z = HALL[1] + 0.105 + (i % 2) * 0.05 + (R() - 0.5) * 0.008;
    const hs = new THREE.Group(); hs.position.set(x, TOP, z); hs.rotation.y = (R() - 0.5) * 0.3; HOUSES.add(hs);
    mesh(gable(w, h, d, 0.022), std(['#e9dfc8', '#d8b08a', '#cfd6d2', '#e3c9a0'][i % 4], { roughness: 0.9 }), { parent: hs });
    { const ang = Math.atan2(0.022, w / 2), len = Math.hypot(w / 2, 0.022) * 1.16, rm = std('#5b3a2e', { roughness: 0.8 }); for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(len, 0.004, d * 1.08), rm, { pos: [sx * w * 0.27, h + 0.011 + 0.002, 0], rot: [0, 0, -sx * ang], parent: hs }); }
    mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.7), winMat, { pos: [0, h * 0.52, d / 2 + 0.0006], parent: hs }); mesh(new THREE.PlaneGeometry(d * 0.8, h * 0.7), winMat, { pos: [w / 2 + 0.0006, h * 0.52, 0], rot: [0, Math.PI / 2, 0], parent: hs }); } }

// ------------------------------------------------------------------ the pins: a brass needle, a red glass head, a paper flag with the address
const PIN = PINS.map(([k, lon, lat, side, hgt]) => { const [x, z] = toMap(lon, lat), grp = new THREE.Group(); grp.userData = { x, z, y: groundY(lon, lat) }; S.add(grp);
  mesh(new THREE.CylinderGeometry(0.0045, 0.0012, hgt, 10), std('#d2aa52', { metalness: 0.95, roughness: 0.22 }), { pos: [0, hgt / 2, 0], parent: grp });
  mesh(new THREE.SphereGeometry(0.034, 28, 18), new THREE.MeshPhysicalMaterial({ color: '#c81e2a', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), { pos: [0, hgt + 0.022, 0], parent: grp });
  const lab = canvasTex(760, 240, (g) => { g.fillStyle = '#f6f0de'; g.fillRect(0, 0, 760, 240); const im = g.getImageData(0, 0, 760, 240); for (let i = 0; i < 760 * 240; i++) { const n = (hash2(i % 760, (i / 760) | 0) - 0.5) * 12; im.data[i * 4] += n; im.data[i * 4 + 1] += n; im.data[i * 4 + 2] += n; } g.putImageData(im, 0, 0);
    g.fillStyle = '#c81e2a'; g.fillRect(0, 0, 760, 14); g.fillStyle = '#17140f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '112px "Anton-400"'; let s = 112; while (g.measureText(UI[k]).width > 700) { s -= 4; g.font = `${s}px "Anton-400"`; } g.fillText(UI[k], 380, 92);
    g.font = `bold 50px ${TYPE}`; s = 50; while (g.measureText(UI[k + 'a']).width > 700) { s -= 2; g.font = `bold ${s}px ${TYPE}`; } g.fillText(UI[k + 'a'], 380, 190); });
  const hinge = new THREE.Group(); hinge.position.set(0, hgt - 0.05, 0); grp.add(hinge);
  const flag = mesh(new THREE.PlaneGeometry(0.42, 0.133, 8, 2), std('#ffffff', { map: lab, roughness: 0.88, side: THREE.DoubleSide }), { pos: [side * 0.22, 0, 0.002], parent: hinge });
  { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.012 * Math.sin((p.getX(i) / 0.21) * 2.2 + side)); p.needsUpdate = true; flag.geometry.computeVertexNormals(); }
  grp.userData.hinge = hinge; grp.userData.hgt = hgt; return grp; });
// the price tag on the Herttoniemi pin: a manila tag on a string, hanging under the flag
const TAGG = new THREE.Group(); PIN[2].add(TAGG); TAGG.position.set(-0.21, PIN[2].userData.hgt - 0.1, 0.012);
{ const tg = canvasTex(760, 360, (g) => { g.fillStyle = '#e2c591'; g.beginPath(); g.moveTo(90, 0); g.lineTo(670, 0); g.lineTo(760, 80); g.lineTo(760, 360); g.lineTo(0, 360); g.lineTo(0, 80); g.closePath(); g.fill();
    g.fillStyle = '#1a140c'; g.beginPath(); g.arc(380, 52, 20, 0, 7); g.fill(); g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = 5; g.strokeRect(22, 96, 716, 244);
    g.fillStyle = '#2a1f12'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 52px ${TYPE}`; g.fillText(UI.priceSub, 380, 140); g.font = '140px "Anton-400"'; let s = 140; while (g.measureText(UI.price).width > 680) { s -= 4; g.font = `${s}px "Anton-400"`; } g.fillText(UI.price, 380, 248); });
  const m = new THREE.MeshStandardMaterial({ map: tg, alphaTest: 0.5, roughness: 0.85, side: THREE.DoubleSide });
  mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.07, 6), std('#d8cdb4', { roughness: 0.9 }), { pos: [0, -0.035, 0], parent: TAGG });
  const tagMesh = mesh(new THREE.PlaneGeometry(0.36, 0.17), m, { pos: [0, -0.07 - 0.062, 0], parent: TAGG }); tagMesh.castShadow = true; }

// ------------------------------------------------------------------ the mayors' in-tray, on the table in front of the model
const TRAY = new THREE.Group(); TRAY.position.set(-0.78, 0, MD / 2 + 0.62); TRAY.rotation.y = 0.08; S.add(TRAY);
{ const wd = std('#a67844', { roughness: 0.5 }), w = 0.56, d = 0.4, hh = 0.085, th = 0.014;
  mesh(new THREE.BoxGeometry(w, th, d), wd, { pos: [0, th / 2, 0], parent: TRAY }); mesh(new THREE.BoxGeometry(w, hh, th), wd, { pos: [0, hh / 2, -d / 2], parent: TRAY });
  mesh(new THREE.BoxGeometry(th, hh, d), wd, { pos: [-w / 2, hh / 2, 0], parent: TRAY }); mesh(new THREE.BoxGeometry(th, hh, d), wd, { pos: [w / 2, hh / 2, 0], parent: TRAY });
  mesh(new THREE.BoxGeometry(w, hh * 0.55, th), wd, { pos: [0, hh * 0.275, d / 2], parent: TRAY });
  mesh(new THREE.BoxGeometry(w - 0.03, 0.002, d - 0.03), std('#3f6b52', { roughness: 0.95 }), { pos: [0, th + 0.001, 0], parent: TRAY });                    // green baize, and nothing on it
  const lab = canvasTex(640, 200, (g) => { g.fillStyle = '#efe7d2'; g.fillRect(0, 0, 640, 200); g.strokeStyle = '#17140f'; g.lineWidth = 6; g.strokeRect(8, 8, 624, 184); g.fillStyle = '#17140f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '110px "Anton-400"'; g.fillText(UI.tray, 320, 78); g.font = `bold 40px ${TYPE}`; g.fillText(UI.traySub, 320, 158); });
  const br = std('#c9a24a', { metalness: 0.9, roughness: 0.3 }); mesh(new THREE.BoxGeometry(0.42, 0.142, 0.004), br, { pos: [0, 0.074, d / 2 + th / 2 + 0.002], parent: TRAY });
  mesh(new THREE.PlaneGeometry(0.4, 0.126), std('#ffffff', { map: lab, roughness: 0.8 }), { pos: [0, 0.074, d / 2 + th / 2 + 0.0045], parent: TRAY });
  { const cup = new THREE.Group(); cup.position.set(0.17, 0, -0.37); TRAY.add(cup); const china = new THREE.MeshPhysicalMaterial({ color: '#efeadf', roughness: 0.25, clearcoat: 0.6 });   // a full cup, gone cold: nobody came
    mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.012, 32), china, { pos: [0, 0.006, 0], parent: cup }); mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.07, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#efeadf', roughness: 0.25, clearcoat: 0.6, side: THREE.DoubleSide }), { pos: [0, 0.047, 0], parent: cup });
    mesh(new THREE.CircleGeometry(0.047, 32), new THREE.MeshPhysicalMaterial({ color: '#2a1508', roughness: 0.08, clearcoat: 1 }), { pos: [0, 0.074, 0], rot: [-Math.PI / 2, 0, 0], parent: cup }); mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 20, Math.PI), china, { pos: [0.05, 0.047, 0], rot: [0, 0, -Math.PI / 2], parent: cup }); }
  const pen = new THREE.Group(); pen.position.set(0.12, 0.012, 0.34); pen.rotation.y = 0.2; TRAY.add(pen);                                                     // a fountain pen, capped
  mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 16), new THREE.MeshPhysicalMaterial({ color: '#0e1320', roughness: 0.15, clearcoat: 1 }), { rot: [0, 0, Math.PI / 2], parent: pen });
  mesh(new THREE.CylinderGeometry(0.0118, 0.0118, 0.012, 16), br, { pos: [0.05, 0, 0], rot: [0, 0, Math.PI / 2], parent: pen }); }

// ------------------------------------------------------------------ the neighbourhood noticeboard, standing in front of the model
const NB = new THREE.Group(); NB.position.set(HALL[0] - 0.13, 0, MD / 2 + 0.5); NB.rotation.y = 0; S.add(NB);
{ const post = std('#4a3120', { roughness: 0.6 }), bw = 0.62, bh = 0.44, by = 0.3;
  for (const sx of [-1, 1]) mesh(rbox(0.035, by + bh + 0.06, 0.035, 0.005), post, { pos: [sx * (bw / 2 + 0.018), (by + bh + 0.06) / 2, 0], parent: NB });
  mesh(rbox(bw + 0.14, 0.03, 0.09, 0.006), post, { pos: [0, by + bh + 0.05, 0.015], rot: [0.12, 0, 0], parent: NB });
  const cork = canvasTex(1024, 720, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 0.62 + fbm(x / 9, y / 9, 3) * 0.5 + (hash2(x, y) - 0.5) * 0.22, i = (y * w + x) * 4; im.data[i] = 176 * v; im.data[i + 1] = 124 * v; im.data[i + 2] = 78 * v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
  mesh(new THREE.BoxGeometry(bw, bh, 0.02), std('#ffffff', { map: cork, roughness: 0.95 }), { pos: [0, by + bh / 2, 0], parent: NB });
  const hd = canvasTex(900, 110, (g) => { g.fillStyle = '#26301f'; g.fillRect(0, 0, 900, 110); });
  mesh(new THREE.PlaneGeometry(bw - 0.03, 0.062), std('#ffffff', { map: hd, roughness: 0.7 }), { pos: [0, by + bh - 0.04, 0.0105], parent: NB });
  const R = rng(31), note = (x, y, w, h, rot, col, draw) => { const tx = canvasTex(Math.round(w * 2000), Math.round(h * 2000), (g, cw, ch) => { g.fillStyle = col; g.fillRect(0, 0, cw, ch); draw(g, cw, ch); });
    const m = mesh(new THREE.PlaneGeometry(w, h, 4, 4), std('#ffffff', { map: tx, roughness: 0.9, side: THREE.DoubleSide }), { pos: [x, by + y, 0.012 + R() * 0.004], rot: [0, 0, rot], parent: NB });
    const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.006 * Math.max(0, -p.getY(i) / h + 0.1) ** 2 * 6); p.needsUpdate = true; m.geometry.computeVertexNormals(); m.castShadow = true;
    mesh(new THREE.SphereGeometry(0.009, 14, 10), new THREE.MeshPhysicalMaterial({ color: ['#c81e2a', '#2a5fc8', '#e0b020', '#2f8f4f'][Math.floor(R() * 4)], roughness: 0.15, clearcoat: 1 }), { pos: [x, by + y + h / 2 - 0.014, 0.022], parent: NB }); return m; };
  const bars = (g, w, h, n, c = 'rgba(40,36,30,.5)') => { g.fillStyle = c; for (let i = 0; i < n; i++) g.fillRect(w * 0.1, h * (0.3 + i * 0.6 / n), w * (0.45 + R() * 0.35), Math.max(3, h * 0.035)); };
  note(-0.2, 0.3, 0.13, 0.17, -0.05, '#e9e2cf', (g, w, h) => { g.fillStyle = 'rgba(40,36,30,.7)'; g.fillRect(w * 0.1, h * 0.1, w * 0.6, h * 0.07); bars(g, w, h, 7); });
  note(-0.215, 0.11, 0.12, 0.12, 0.04, '#cfe0e6', (g, w, h) => { g.fillStyle = 'rgba(40,60,80,.55)'; g.fillRect(w * 0.12, h * 0.12, w * 0.76, h * 0.42); bars(g, w, h * 1.3, 3); });
  note(0.21, 0.29, 0.14, 0.11, 0.06, '#f0d9a0', (g, w, h) => { g.fillStyle = 'rgba(40,36,30,.7)'; g.fillRect(w * 0.1, h * 0.14, w * 0.5, h * 0.1); bars(g, w, h, 4); });
  note(0.215, 0.11, 0.12, 0.15, -0.03, '#e9e2cf', (g, w, h) => { bars(g, w, h * 0.8, 5); g.strokeStyle = 'rgba(40,36,30,.6)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(w * i / 6, h * 0.74); g.lineTo(w * i / 6, h); g.stroke(); } });
  NB.userData.card = note(0, 0.185, 0.25, 0.165, 0.025, '#fbf6e6', (g, w, h) => { g.strokeStyle = '#17140f'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#17140f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${Math.round(h * 0.11)}px ${TYPE}`; g.fillText(UI.cardSub, w / 2, h * 0.24); g.font = `${Math.round(h * 0.4)}px "Anton-400"`; let s = h * 0.4; while (g.measureText(UI.card).width > w * 0.84) { s -= 4; g.font = `${Math.round(s)}px "Anton-400"`; } g.fillText(UI.card, w / 2, h * 0.6);
    g.fillStyle = 'rgba(40,36,30,.45)'; g.fillRect(w * 0.2, h * 0.84, w * 0.6, 5); }); }
// ------------------------------------------------------------------ shot 1: FINLAND, a paper map on the same table
// The outline is HAND-DRAWN from memory of the map (about a hundred points); the 145 pins are ILLUSTRATIVE — scattered
// toward the towns and the coasts, never claimed as real sites (the card says so). About one in ten is brass.
const FIN = new THREE.Group(); FIN.position.set(0.41, 0, 0); S.add(FIN);
const FB = { w: 19.6, e: 32.2, s: 59.3, n: 70.5 }, FKX = Math.cos(65 * Math.PI / 180), FSC = 0.29, FLON0 = (FB.w + FB.e) / 2, FLAT0 = (FB.s + FB.n) / 2;
const FW = (FB.e - FB.w) * FKX * FSC, FD = (FB.n - FB.s) * FSC, FTOP = 0.03;
const toFin = (lon, lat) => [(lon - FLON0) * FKX * FSC, -(lat - FLAT0) * FSC];
const fpx = (lon, lat, w, h) => { const [x, z] = toFin(lon, lat); return [(x / FW + 0.5) * w, (z / FD + 0.5) * h]; };
const FINP = spline([[22.95, 59.83], [23.4, 59.95], [24.0, 60.02], [24.6, 60.1], [24.95, 60.16], [25.6, 60.28], [26.3, 60.4], [26.95, 60.47], [27.5, 60.5], [27.8, 60.55],
  [28.5, 61.0], [29.3, 61.3], [30.0, 61.85], [30.6, 62.2], [31.3, 62.6], [31.58, 62.9], [31.2, 63.2], [30.5, 63.45], [29.98, 63.75], [30.5, 64.1], [30.55, 64.35], [30.0, 64.6], [29.75, 64.8], [29.65, 65.1],
  [29.9, 65.6], [30.1, 65.7], [29.9, 66.1], [29.6, 66.5], [29.1, 66.9], [29.6, 67.3], [30.0, 67.68], [29.4, 68.05], [28.65, 68.2], [28.45, 68.55], [28.8, 68.87], [28.45, 68.92], [28.95, 69.05], [28.83, 69.25],
  [29.3, 69.5], [28.4, 69.82], [28.0, 70.08], [27.3, 69.95], [26.45, 69.93], [25.95, 69.7], [25.75, 69.3], [25.72, 68.95], [25.2, 68.63], [24.9, 68.56], [24.1, 68.78], [23.7, 68.83], [23.2, 68.63], [22.4, 68.72],
  [21.9, 69.05], [21.6, 69.27], [21.27, 69.31], [21.0, 69.2], [20.55, 69.06], [20.9, 68.93], [21.4, 68.76], [22.0, 68.48], [22.48, 68.44], [22.9, 68.33], [23.2, 68.15], [23.65, 67.95], [23.5, 67.5], [23.8, 67.33],
  [23.6, 67.2], [23.95, 66.8], [23.9, 66.55], [23.65, 66.32], [23.95, 66.1], [24.15, 65.83], [24.6, 65.7], [25.1, 65.5], [25.35, 65.1], [25.25, 64.9], [24.6, 64.75], [24.3, 64.5], [23.9, 64.26], [23.4, 64.0],
  [23.1, 63.84], [22.6, 63.6], [22.3, 63.35], [21.5, 63.2], [21.25, 63.0], [21.4, 62.7], [21.15, 62.4], [21.35, 62.0], [21.5, 61.55], [21.45, 61.15], [21.3, 60.85], [21.4, 60.6], [21.9, 60.45], [22.3, 60.3],
  [22.5, 60.15], [23.0, 60.05]], true, 3);
const ALAND = spline([[19.75, 60.12], [20.2, 60.05], [20.42, 60.25], [20.05, 60.4], [19.7, 60.3]], true, 4);
// [name, lon, lat, size, side] — eight names, big enough to read in the wide: enough to say "Finland"
const FCITY = [['', 24.95, 60.17, 74, -1], ['TURKU', 22.27, 60.45, 50, 2], ['TAMPERE', 23.76, 61.5, 50, 1], ['LAPPEENRANTA', 28.19, 61.06, 42, 3], ['KUOPIO', 27.68, 62.89, 50, 1], ['KAJAANI', 27.73, 64.22, 50, 1], ['OULU', 25.47, 65.01, 50, 1], ['ROVANIEMI', 25.73, 66.5, 50, 1]];
const HELF = toFin(24.95, 60.17);
{ // the board: neighbours as dark card, the seas as a chart
  const base = canvasTex(1100, 2240, (g, w, h) => { g.fillStyle = '#57503f'; g.fillRect(0, 0, w, h); const im = g.getImageData(0, 0, w, h); for (let i = 0; i < w * h; i++) { const n = (hash2(i % w, (i / w) | 0) - 0.5) * 14; im.data[i * 4] += n; im.data[i * 4 + 1] += n; im.data[i * 4 + 2] += n; } g.putImageData(im, 0, 0);
    const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); spline(pts, true, 4).forEach(([a, b], i) => { const [x, y] = fpx(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.fill(); };
    const SEA1 = [[19.3, 59.0], [19.3, 63.4], [20.3, 63.75], [21.0, 64.6], [22.1, 65.5], [23.4, 65.8], [24.4, 65.95], [24.6, 64.0], [23.2, 62.0], [23.6, 60.9], [26.0, 60.9], [27.9, 60.6], [28.6, 60.55], [29.2, 60.2], [30.0, 60.05],
      [30.25, 59.93], [29.6, 59.88], [29.0, 59.92], [28.05, 59.5], [26.5, 59.6], [24.75, 59.47], [24.05, 59.38], [23.4, 59.0]];
    poly(SEA1, '#123c55'); poly([[30.9, 59.95], [31.6, 60.1], [32.5, 60.5], [32.5, 61.6], [31.4, 61.7], [30.6, 61.4], [30.1, 60.9], [30.5, 60.3]], '#12303f'); poly([[28.6, 70.8], [32.6, 70.8], [32.6, 69.45], [31.2, 69.7], [30.0, 69.75], [29.2, 70.0]], '#12303f');
    g.save(); g.beginPath(); spline(SEA1, true, 4).forEach(([a, b], i) => { const [x, y] = fpx(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.clip();     // shallows round the Finnish shore, inside the sea only
    for (const [lw, a] of [[46, 0.12], [24, 0.17], [9, 0.3]]) { g.strokeStyle = `rgba(160,215,235,${a})`; g.lineWidth = lw; g.lineJoin = 'round'; for (const P of [FINP, ALAND]) { g.beginPath(); P.forEach(([a2, b], i) => { const [x, y] = fpx(a2, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); } }
    g.strokeStyle = 'rgba(150,200,220,.12)'; g.lineWidth = 1; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.restore();
    const lab = (txt, lon, lat, size, col, gap = 6, it = 'italic ') => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${it}700 ${size}px RobotoCondensed`; const [x, y] = fpx(lon, lat, w, h), ws = [...txt].map((c) => g.measureText(c).width + gap), tot = ws.reduce((a, b) => a + b, 0); let cx = x - tot / 2; [...txt].forEach((c, i) => { g.fillText(c, cx + ws[i] / 2, y); cx += ws[i]; }); };
    lab(UI.fGulfB1, 20.35, 62.25, 24, 'rgba(190,228,240,.62)', 3); lab(UI.fGulfB2, 20.35, 62.05, 24, 'rgba(190,228,240,.62)', 3); lab(UI.fGulfF, 27.2, 59.72, 24, 'rgba(190,228,240,.62)', 5); g.font = '78px "Anton-400"'; g.textAlign = 'center'; g.fillStyle = 'rgba(244,236,214,.96)'; { const [x, y] = fpx(24.95, 59.9, w, h); g.fillText(UI.fHel, x, y); }   // the capital's name, on the water under it
    lab(UI.fSwe, 21.2, 66.9, 30, 'rgba(210,205,190,.3)', 10, ''); lab(UI.fNor, 23.4, 69.95, 26, 'rgba(210,205,190,.3)', 8, ''); lab(UI.fRus, 31.15, 65.6, 30, 'rgba(210,205,190,.3)', 10, '');
    { const [cx, cy] = fpx(20.55, 60.95, w, h), r = 46; g.strokeStyle = 'rgba(190,228,240,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();                              // a small compass rose in the Bothnian Sea
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, l = i % 2 === 0 ? 1.4 : 0.85; g.fillStyle = i % 2 === 0 ? 'rgba(230,244,250,.82)' : 'rgba(190,228,240,.5)'; g.beginPath(); g.moveTo(cx + Math.sin(a) * r * l, cy - Math.cos(a) * r * l); g.lineTo(cx + Math.sin(a + 0.2) * r * 0.22, cy - Math.cos(a + 0.2) * r * 0.22); g.lineTo(cx + Math.sin(a - 0.2) * r * 0.22, cy - Math.cos(a - 0.2) * r * 0.22); g.fill(); }
      g.fillStyle = 'rgba(230,244,250,.9)'; g.font = '700 26px RobotoCondensed'; g.textAlign = 'center'; g.fillText('N', cx, cy - r * 1.4 - 18); } });
  mesh(new THREE.BoxGeometry(FW, 0.04, FD), new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: base, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.22, envMapIntensity: 4 }), { pos: [0, -0.02, 0], parent: FIN });
  const oak = std('#3a2617', { roughness: 0.5 }), t = 0.06, hh = 0.09; for (const [w, d, x, z] of [[FW + 2 * t, t, 0, -FD / 2 - t / 2], [FW + 2 * t, t, 0, FD / 2 + t / 2], [t, FD, -FW / 2 - t / 2, 0], [t, FD, FW / 2 + t / 2, 0]]) mesh(rbox(w, hh, d, 0.012), oak, { pos: [x, hh / 2 - 0.045, z], parent: FIN });
  // the land: one sheet of thick card, printed — lakes, the towns, the Arctic Circle
  const land = canvasTex(1200, 2444, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 0.9 + fbm(x / 80, y / 80, 3) * 0.14 + (hash2(x, y) - 0.5) * 0.06, i = (y * w + x) * 4, [, la] = [0, FB.n - (y / h) * (FB.n - FB.s)], gr = clamp((la - 60) / 10);
        im.data[i] = lerp(214, 226, gr) * v; im.data[i + 1] = lerp(212, 214, gr) * v; im.data[i + 2] = lerp(170, 190, gr) * v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
    const blob = (pts, col) => { g.fillStyle = col; g.strokeStyle = 'rgba(40,84,108,.8)'; g.lineWidth = 4; g.beginPath(); spline(pts, true, 5).forEach(([a, b], i) => { const [x, y] = fpx(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); g.stroke(); };
    const LAKE = '#7fc0dc';
    for (const L of [[[27.6, 61.1], [28.6, 61.15], [29.3, 61.6], [29.0, 62.1], [28.2, 61.9], [27.8, 61.5]], [[25.3, 61.2], [25.7, 61.3], [25.6, 62.0], [25.9, 62.2], [25.5, 62.25], [25.3, 61.8]], [[23.6, 61.5], [23.9, 61.55], [23.9, 61.9], [23.7, 61.85]],
      [[26.8, 64.2], [27.6, 64.25], [27.9, 64.45], [27.2, 64.5]], [[27.3, 68.85], [28.3, 68.8], [28.6, 69.1], [27.9, 69.25], [27.4, 69.1]], [[29.4, 63.1], [30.0, 63.2], [30.2, 63.5], [29.6, 63.5]], [[27.5, 62.7], [28.0, 62.75], [28.1, 63.0], [27.6, 63.0]],
      [[25.8, 62.75], [26.1, 62.8], [26.1, 63.2], [25.85, 63.15]], [[27.2, 66.6], [27.7, 66.65], [27.6, 66.8], [27.2, 66.75]], [[26.4, 61.6], [26.9, 61.65], [27.0, 62.0], [26.5, 61.95]], [[28.9, 62.3], [29.4, 62.35], [29.3, 62.7], [28.9, 62.6]]]) blob(L, LAKE);
    { const R = rng(77); g.fillStyle = LAKE; for (let i = 0; i < 90; i++) { const lon = 24.4 + R() * 5.6, lat = 61.1 + R() * 2.7, [x, y] = fpx(lon, lat, w, h); g.beginPath(); g.ellipse(x, y, 4 + R() * 8, 2 + R() * 4, R() * 3, 0, TAU); g.fill(); } }        // the lake district, in specks
    g.strokeStyle = 'rgba(60,70,90,.55)'; g.lineWidth = 3; g.setLineDash([16, 12]); g.beginPath(); { const [x0, y0] = fpx(FB.w, 66.56, w, h), [x1] = fpx(FB.e, 66.56, w, h); g.moveTo(x0, y0); g.lineTo(x1, y0); } g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(60,70,90,.7)'; g.font = 'italic 700 20px RobotoCondensed'; g.textAlign = 'left'; g.textBaseline = 'bottom'; { const [x, y] = fpx(26.4, 66.56, w, h); g.fillText(UI.fArctic, x, y - 4); }
    { g.strokeStyle = 'rgba(86,62,30,.75)'; g.lineWidth = 9; g.lineJoin = 'round'; for (const P of [FINP, ALAND]) { g.beginPath(); P.forEach(([a, b], i) => { const [x, y] = fpx(a, b, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); } }   // the coast and the borders, inked
    g.textBaseline = 'middle'; for (const [n, lon, lat, sz, side] of FCITY) { const [x, y] = fpx(lon, lat, w, h), big = sz > 60; g.fillStyle = '#241a10'; g.beginPath(); g.arc(x, y, big ? 13 : 9, 0, TAU); g.fill(); g.font = `${sz}px "Anton-400"`;
      const tw = g.measureText(n).width, [tx, ty] = side === 1 ? [x + 18, y] : side === 2 ? [x + 14, y + sz * 0.72] : side === 3 ? [x - tw - 16, y + sz * 0.1] : [x - tw / 2 + 30, y - sz * 0.78];
      g.textAlign = 'left'; g.lineWidth = 9; g.strokeStyle = 'rgba(232,222,196,.9)'; g.strokeText(n, tx, ty); g.fillStyle = '#241a10'; g.fillText(n, tx, ty); } });
  land.wrapS = land.wrapT = THREE.RepeatWrapping; land.repeat.set(1 / FW, 1 / FD); land.offset.set(0.5, 0.5); land.anisotropy = 16;
  const shp = (P) => { const s2 = new THREE.Shape(); P.forEach(([lon, lat], i) => { const [x, z] = toFin(lon, lat); i ? s2.lineTo(x, -z) : s2.moveTo(x, -z); }); return s2; };
  const geo = new THREE.ExtrudeGeometry([shp(FINP), shp(ALAND)], { depth: FTOP - 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2, curveSegments: 1 });
  mesh(geo, [std('#b9b09a', { map: land, roughness: 0.92 }), std('#8d7350', { roughness: 0.95 })], { pos: [0, 0, 0], rot: [-Math.PI / 2, 0, 0], parent: FIN });
}
// the 145: a needle and a small head each; one in ten is brass and catches the lamp
const FPN = 145, FPL = (() => { const R = rng(145), CT = [[24.9, 60.3, 22, 0.28], [27.0, 60.65, 6, 0.2], [23.76, 61.5, 8, 0.25], [22.4, 60.5, 6, 0.2], [25.66, 61.0, 4, 0.2], [25.74, 62.24, 4, 0.25], [27.68, 62.89, 4, 0.25], [25.47, 65.0, 7, 0.25], [21.9, 63.05, 4, 0.2],
    [27.73, 64.22, 5, 0.25], [23.3, 63.8, 3, 0.2], [25.73, 66.5, 3, 0.25], [24.7, 65.75, 3, 0.15], [29.6, 62.6, 3, 0.25], [28.19, 61.1, 4, 0.2], [21.9, 61.5, 3, 0.2], [27.27, 61.69, 3, 0.2], [22.84, 62.79, 3, 0.25], [26.6, 67.4, 1, 0.3]], tot = CT.reduce((a, c) => a + c[2], 0), L = [];
  for (let n = 0; n < 60000 && L.length < FPN; n++) { let lon, lat; if (R() < 0.18) { lon = lerp(21, 31, R()); lat = lerp(60, 68.6, R()); } else { let r = R() * tot, c = CT[0]; for (const q of CT) { r -= q[2]; if (r <= 0) { c = q; break; } }
      const gg = Math.sqrt(-2 * Math.log(R() + 1e-9)), a = R() * TAU; lon = c[0] + gg * Math.cos(a) * c[3] / FKX; lat = c[1] + gg * Math.sin(a) * c[3]; }
    if (!pip(FINP, lon, lat) || !pip(FINP, lon + 0.12, lat) || !pip(FINP, lon - 0.12, lat) || !pip(FINP, lon, lat - 0.05)) continue; const [x, z] = toFin(lon, lat); if (L.some((q) => Math.hypot(q.x - x, q.z - z) < 0.021)) continue; if (Math.hypot(x - HELF[0], z - HELF[1]) < 0.012) continue;
    L.push({ x, z, r: R() }); }
  L.forEach((q, i) => { q.t = EV.rain + (i / L.length) * 2.25; q.brass = i % 10 === 4; q.h = q.brass ? 0.125 + q.r * 0.02 : 0.04 + q.r * 0.014; }); return L; })();   // brass stand tall; the rest are short and matte
const fNeedle = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0022, 0.0008, 1, 6), std('#b9b2a2', { metalness: 0.8, roughness: 0.35 }), FPL.length);
const fDull = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0115, 12, 8), std('#474c52', { roughness: 0.95, metalness: 0 }), FPL.filter((q) => !q.brass).length);
const fBrass = new THREE.InstancedMesh(new THREE.SphereGeometry(0.021, 24, 16), new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 1, roughness: 0.1, envMapIntensity: 14, emissive: '#7a4a06', emissiveIntensity: 0.6 }), FPL.filter((q) => q.brass).length);   // polished: a hard highlight from the lamp, the room in its side
FIN.add(fNeedle, fDull, fBrass);
const fRing = mesh(new THREE.TorusGeometry(0.07, 0.006, 10, 48), new THREE.MeshStandardMaterial({ color: '#e0222e', roughness: 0.4, emissive: '#c0101c', emissiveIntensity: 1.6 }), { pos: [HELF[0], FTOP + 0.012, HELF[1]], rot: [-Math.PI / 2, 0, 0], parent: FIN });
// the counter card on the table beside the board: the country, the number as it climbs, and what the pins are
const fCard = document.createElement('canvas'); fCard.width = 900; fCard.height = 1100; const fCardT = new THREE.CanvasTexture(fCard); fCardT.colorSpace = THREE.SRGBColorSpace; fCardT.anisotropy = 16;
let fShown = -1;
function drawCount(n) { if (n === fShown) return; fShown = n; const g = fCard.getContext('2d'), w = 900, h = 1100; g.fillStyle = '#f1e8cf'; g.fillRect(0, 0, w, h); const R = rng(5); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${0.02 + R() * 0.03})`; g.fillRect(R() * w, R() * h, 2 + R() * 3, 2); }
  g.strokeStyle = '#2a1e0c'; g.lineWidth = 9; g.strokeRect(22, 22, w - 44, h - 44); g.lineWidth = 2; g.strokeRect(40, 40, w - 80, h - 80); g.fillStyle = '#2a1e0c'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '150px "Anton-400"'; g.fillText(UI.fTitle, w / 2, 170); g.fillStyle = '#b3121c'; g.font = '430px "Anton-400"'; g.fillText(String(n), w / 2, 520); g.fillStyle = '#2a1e0c'; g.font = '700 74px RobotoCondensed'; g.fillText(UI.fSub1, w / 2, 790); g.fillText(UI.fSub2, w / 2, 872);
  g.font = '700 34px RobotoCondensed'; g.fillText(UI.fPlaque1, w / 2, 980); g.fillText(UI.fPlaque2, w / 2, 1024); fCardT.needsUpdate = true; }
drawCount(0);
{ const cw = 0.86, cd = cw * 1100 / 900, sd = std('#d8cdb0', { roughness: 0.9 }); const m = mesh(new THREE.BoxGeometry(cw, 0.006, cd), [sd, sd, std('#ffffff', { map: fCardT, roughness: 0.9 }), sd, sd, sd], { pos: [-FW / 2 - 0.54, 0.004, 0.42], rot: [0, 0.06, 0], parent: FIN }); m.castShadow = true; }
const _fD = new THREE.Object3D();
function finAt(t) { let n = 0, a = 0, b = 0;
  FPL.forEach((q, i) => { const k = clamp((t - q.t + 0.24) / 0.24), on = t > q.t - 0.24, y = FTOP + (1 - k * k) * 1.0, bob = on ? Math.exp(-Math.max(0, t - q.t) * 12) * Math.sin(Math.max(0, t - q.t) * 50) * 0.08 : 0; if (t >= q.t) n++;
    _fD.position.set(q.x, y + q.h / 2, q.z); _fD.rotation.set(bob, 0, bob * 0.7); _fD.scale.set(on ? (q.brass ? 1.7 : 1) : 0, on ? q.h : 0, on ? (q.brass ? 1.7 : 1) : 0); _fD.updateMatrix(); fNeedle.setMatrixAt(i, _fD.matrix);
    _fD.position.set(q.x, y + q.h + 0.006, q.z); _fD.scale.setScalar(on ? 1 : 0); _fD.updateMatrix(); (q.brass ? fBrass : fDull).setMatrixAt(q.brass ? b++ : a++, _fD.matrix); });
  fNeedle.instanceMatrix.needsUpdate = fDull.instanceMatrix.needsUpdate = fBrass.instanceMatrix.needsUpdate = true; drawCount(n);
  const kr = ease.back((t - EV.ring) / 0.5); fRing.visible = t > EV.ring; fRing.scale.setScalar(0.3 + 0.7 * kr + 0.06 * Math.sin(t * 9)); }

castAll(S); SEA.castShadow = false;

// ------------------------------------------------------------------ the camera: five framings of one object. [from, to], [look from, to], fov, aperture, flag yaw
const hx = HALL[0], hz = HALL[1], ty = MD / 2 + 0.62, nbx = HALL[0] - 0.13, nbz = MD / 2 + 0.5, FHX = HELF[0] + FIN.position.x, FHZ = HELF[1];
// p camera from→to, l look from→to, f the point in focus, ap aperture, tilt the tilt-shift band, yaw/pitch of the flags, key the lamp
const SHOTS = [
  { p: [[0, 5.5, 1.5], [0, 4.8, 1.3]], l: [[0, 0, -0.42], [0, 0, -0.3]], f: [0, 0.05, 0.2], fov: 44, ap: 1.2, tilt: 0, yaw: 0, pitch: -1.2, key: 62, fs: 0.74 },
  { p: [[hx + 0.34, 0.5, hz + 2.2], [hx + 0.22, 0.46, hz + 2.0]], l: [[hx - 0.2, 0.42, hz], [hx - 0.2, 0.41, hz]], f: [hx, 0.5, hz], fov: 30, ap: 24, tilt: 0, yaw: 0.12, pitch: -0.12, key: 26, hide: [0, 1] },
  { p: [[-0.72, 1.8, ty + 2.15], [-0.76, 1.62, ty + 1.92]], l: [[-0.78, 0.05, ty - 0.22], [-0.78, 0.05, ty - 0.22]], f: [-0.78, 0.05, ty + 0.2], fov: 32, ap: 26, tilt: 0, yaw: 0, pitch: -0.5, key: 60 },
  { p: [[hx + 0.16, 0.075, hz + 0.44], [hx + 0.1, 0.07, hz + 0.38]], l: [[hx - 0.13, 0.07, hz + 0.02], [hx - 0.13, 0.068, hz + 0.02]], f: [hx - 0.08, 0.04, hz + 0.13], fov: 30, ap: 36, tilt: 0, yaw: 0, pitch: -0.1, key: 12, hide: [0, 1] },
  { p: [[nbx + 0.14, 0.5, nbz + 1.42], [nbx + 0.08, 0.48, nbz + 1.28]], l: [[nbx, 0.47, nbz], [nbx, 0.465, nbz]], f: [nbx, 0.48, nbz], fov: 30, ap: 26, tilt: 0, yaw: 0, pitch: -0.3, key: 18 },
  // 5 = FINLAND: a slow push over the whole map, then a DIVE (the last third) to the red-ringed Helsinki for the cut
  { p: [[0.02, 6.75, 1.0], [0.04, 6.3, 0.95]], l: [[0.02, 0, -0.27], [0.04, 0, -0.25]], p2: [FHX + 0.04, 1.25, FHZ + 0.62], l2: [FHX, 0, FHZ - 0.02], dive: 0.62, land: 0.905, f: [0.1, 0.03, 0.4], f2: [FHX, 0.03, FHZ], fov: 44, ap: 1.4, tilt: 0, yaw: 0, pitch: -1.2, key: 44 }];
// the cut: [kind, from, to]. Kinds index SHOTS: 5 Finland, 0 the Helsinki model, 1 the price tag, 2 the in-tray, 3 the houses, 4 the noticeboard
const SEGS = [[5, T.s1, T.s2], [0, T.s2, T.s3], [1, T.s3, T.s4], [2, T.s4, T.s5], [3, T.s5, TB], [4, TB, DUR]];
const segAt = (t) => SEGS.find(([, , b]) => t < b) || SEGS[SEGS.length - 1], shotAt = (t) => segAt(t)[0];
const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 40), _t = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
let FOCUS = 3;
const _c = new THREE.Vector3();
function poseCam(t) { const [i, t0, t1] = segAt(t), s = SHOTS[i], kk = clamp((t - t0) / (t1 - t0)), k = smooth(s.dive ? clamp(kk / s.dive) : kk), kd = s.dive ? clamp((kk - s.dive) / (s.land - s.dive)) : 0, e = kd * kd * kd * (kd * (kd * 6 - 15) + 10);   // smootherstep: no kick at either end; it is still for the last tenth
  cam.position.lerpVectors(_a.set(...s.p[0]), _b.set(...s.p[1]), k); _t.lerpVectors(_a.set(...s.l[0]), _b.set(...s.l[1]), k); _c.set(...s.f);
  if (kd > 0) { cam.position.lerp(_a.set(...s.p2), e); _t.lerp(_a.set(...s.l2), e); _c.lerp(_a.set(...s.f2), e); }
  cam.position.y += 0.004 * Math.sin(t * 0.9);
  if (cam.fov !== s.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); } cam.lookAt(_t); cam.updateMatrixWorld(true); FOCUS = cam.position.distanceTo(_c); return s; }

const FLAG_YAW = 0.05, FLAG_PITCH = -0.78, FLAG_SCALE = 0.84;   // v3: fixed. Leaning back 45°: it reads from straight above and from table height
// ------------------------------------------------------------------ the state at t
function stateAt(t) {
  const s = poseCam(t), i = shotAt(t);
  PIN.forEach((p, j) => { const { x, z, y, hinge } = p.userData, kIn = clamp((t - LAND[j] + 0.4) / 0.4), bob = Math.exp(-Math.max(0, t - LAND[j]) * 9) * Math.sin(Math.max(0, t - LAND[j]) * 40) * 0.05;
    p.position.set(x, y - 0.012 + (1 - ease.io(kIn)) * 1.1, z); p.visible = i !== 5 && t > LAND[j] - 0.4 && !(s.hide || []).includes(j); p.rotation.set(bob, FLAG_YAW, bob * 0.6); hinge.rotation.x = FLAG_PITCH; hinge.scale.setScalar((clamp((t - LAND[j]) / 0.25) * 0.999 + 0.001) * FLAG_SCALE); });
  const kt = ease.back((t - EV.tag) / 0.6); TAGG.visible = t > EV.tag; TAGG.rotation.z = (1 - kt) * 0.9 + 0.06 * Math.sin(t * 2.2) * Math.exp(-Math.max(0, t - EV.tag) * 0.5); TAGG.rotation.y = -FLAG_YAW * 0.5;
  TRAY.visible = i === 2; NB.visible = i === 4; MODEL.visible = i !== 5; FIN.visible = i === 5; THREAD.visible = i < 3; /* the two macros (houses, board) are shot without the thread in the lens */ if (i === 5) finAt(t);
  const hk = i === 0 ? clamp((t - LAND[2]) / 0.8) : i === 1 ? 0.6 + 0.4 * ease.io((t - EV.hall) / 1.2) : 1, fl = 1 + 0.04 * Math.sin(t * 13) * Math.sin(t * 3.1);
  const lv = (i === 3 ? 1.5 : 2.6) * hk * fl; louvres.color.setRGB(0.55 * lv, 0.85 * lv, 1.0 * lv); hallLight.intensity = (i === 0 ? 0.9 : 0.5) * hk * fl; hallLight.distance = i === 0 ? 2.0 : 1.6; hallGlow.material.opacity = (i === 3 ? 0.12 : i === 0 ? 0.3 : 0.34) * hk; hallGlow.scale.setScalar((i === 4 ? 0.5 : i === 0 ? 0.2 : 0.16) + 0.12 * hk);
  const wk = i < 3 ? 0.55 : 0.55 + 0.45 * ease.io((t - EV.windows) / 0.8); winMat.color.setRGB(2.0 * wk, 1.25 * wk, 0.55 * wk);
  // the lamp: full on the wide shot, pulled down when the hall is the light, warm again on the noticeboard
  key.intensity = i === 1 ? lerp(22, 12, ease.io((t - EV.hall) / 1.2)) : s.key; moon.intensity = [0.3, 0.3, 0.25, 0.45, 0.3, 0.3][i];
  if (i === 2) { key.target.position.set(-0.78, 0, ty + 0.1); } else if (i === 4) { key.target.position.set(nbx, 0.3, nbz); } else key.target.position.set(0.1, 0, 0.2);
  if (i === 0 || i === 5) { key.position.set(-3.6, 4.4, 2.6); key.angle = i === 5 ? 0.74 : 0.62; key.target.position.set(0, 0, 0.1); } else { key.position.set(-3.3, 2.5, 1.9); key.angle = 0.55; }
  key.target.updateMatrixWorld();
  return s;
}

// ------------------------------------------------------------------ the frame
const tag = (g, text, x, y, { size = 26, a = 1 } = {}) => { if (a <= 0.01) return; g.save(); g.globalAlpha = a; g.font = `700 ${size}px RobotoCondensed`; g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = size; while (g.measureText(text).width > W - 140 && s > 18) { s -= 1; g.font = `700 ${s}px RobotoCondensed`; }
  const w = g.measureText(text).width + 36; g.fillStyle = 'rgba(8,10,12,.74)'; g.beginPath(); g.roundRect(x - w / 2, y - s * 0.85, w, s * 1.7, 8); g.fill(); g.fillStyle = 'rgba(255,240,214,.94)'; g.fillText(text, x, y); g.restore(); };
const TAGS = [['tag1', T.s1 + 1.2, T.s1 + 4.3, 1712], ['tag1b', T.s1 + 1.5, T.s1 + 4.3, 1766], ['tag2', T.s2 + 1.2, T.s3 - 0.1], ['tag3', T.s3 + 1.0, T.s4 - 0.1], ['tag4', T.s4 + 1.2, T.s5 - 0.1], ['tag5', T.s5 + 0.6, DUR - 0.2]];
let BUSY = null;
function frame(t, captions = true, kForce = 0) {
  const K = kForce || Number(Q.get('subs') || 0) || 3, SH = 0.5 / FPS, s = stateAt(t);
  shoot(S, cam, { K, t, seed: Math.floor(t * 24), grade: { focus: FOCUS, aperture: s.ap, maxBlur: 28, tilt: s.tilt, tiltCenter: s.tc ?? 0.5, tiltBand: s.tb ?? 0.3, exposure: 0.95, bloomA: 0.3, bloomB: 0.24, threshold: 1.1, vignette: 0.7, streak: 0.06, streakThreshold: 4, grain: 0.05,
      lift: [0.008, 0.007, 0.012], gain: [1.03, 1.0, 0.97], sat: 1.04, contrast: 1.12 },
    update(j) { const tt = t + ((j + 0.5) / K - 0.5) * SH * (shotAt(t) === 5 ? 0.22 : 1); poseCam(tt); } });   // the dive keeps a short shutter: a smear, not a blur
  const g = g2d; g.setTransform(1, 0, 0, 1, 0, 0);
  CAP.bug(g);
  for (const [k, a0, a1, y = 1760] of TAGS) tag(g, UI[k], W / 2, y, { a: clamp((t - a0) / 0.3) * clamp((a1 - t) / 0.3) });
  if (captions) CAP.draw(g, P, t, { busy: BUSY || {} });
  return out;
}
frame(1.0, false, 1);
if (Q.get('busy') !== '0') BUSY = CAP.measureBusy(g2d, P, (t) => frame(t, false, 1), 3);
const cueNames = ['rain', 'count', 'ring', 'pin1', 'pin2', 'pin3', 'pin4', 'pin5', 'tag', 'hall', 'tray', 'windows', 'card'];
window.__film = { fps: FPS, frames: Math.round(DUR * FPS), events: { ...T, tb: TB, rainEnd: EV.rain + 2.25, pins145: FPL.length, lang: LANG, ...EV, cueNames, ...CAP.events(P), quiet: [] }, lang: LANG,
  report: { ...CAP.report(g2d, P, { keep: () => [], busy: BUSY || {} }), look: 'night kit: a table model of Helsinki (layered card, glass sea), desk lamp, depth of field' },
  frame(i, q = 0.92) { return frame(i / FPS).toDataURL('image/jpeg', q); },
  still(t) { return frame(t).toDataURL('image/png'); } };
window.__ready = true;
