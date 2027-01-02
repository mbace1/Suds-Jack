// GameLabNews — 4 Distinct Sculpted Newscaster Tests v2 (9:16 1080x1920)
// Commercial/MIT Three.js r167 + canonical traced Toko face (master.js)
// Variants: ?variant=vinyl | clay | faceted | porcelain (&label=1 for reel HUD)

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MASTER, SHAPES, masterBounds, pivots } from './vendor/master.js';

const Q = new URLSearchParams(location.search);
const VARIANT = Q.get('variant') || 'vinyl'; // vinyl | clay | faceted | porcelain
const SHOW_LABEL = Q.get('label') === '1';

const LABELS = {
  vinyl: 'A · DESIGNER VINYL',
  clay: 'B · STOP-MOTION CLAY',
  faceted: 'C · FACETED ANCHOR',
  porcelain: 'D · SWISS MINIMAL',
};

if (SHOW_LABEL) {
  const hud = document.getElementById('hud');
  const lbl = document.getElementById('hud-label');
  if (hud && lbl) {
    lbl.textContent = LABELS[VARIANT] || VARIANT.toUpperCase();
    hud.style.display = 'flex';
  }
}

const W = 1080, H = 1920;
const ORANGE = '#FB5416';
const TAU = Math.PI * 2;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
// NeutralToneMapping preserves true #FB5416 Signal Orange without washing highlights to peach!
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = VARIANT === 'porcelain' ? 0.96 : 0.94;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(25, W / H, 0.1, 60);

// ------------------------------------------------------------------ Procedural Textures (Clay & Fabric)
function hash2(x, y) {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return v - Math.floor(v);
}
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
}
function fbm2(x, y) {
  return 0.52 * noise2(x, y) + 0.28 * noise2(x * 2.13 + 7.1, y * 2.13 + 3.4) + 0.14 * noise2(x * 4.5 + 1.9, y * 4.5 + 9.2) + 0.06 * noise2(x * 9.2, y * 9.2);
}
function makeClayBumpTexture(scale = 14, ridge = 0.28) {
  const S = 512;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const nx = x / S * scale, ny = y / S * scale;
      let v = fbm2(nx, ny);
      const thumb = 0.5 + 0.5 * Math.sin((nx * 1.4 + ny * 0.6 + fbm2(nx * 0.6, ny * 0.6) * 2.8) * 5.2);
      v = v * (1 - ridge) + thumb * ridge;
      const b = Math.max(0, Math.min(255, Math.round(v * 255)));
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 2.2);
  return tex;
}
function makeSuitWeaveTexture() {
  const S = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const twill = ((x + y) % 4 < 2) ? 0.56 : 0.44;
      const grain = (hash2(x * 0.7, y * 0.7) - 0.5) * 0.14;
      const b = Math.max(0, Math.min(255, Math.round((twill + grain) * 255)));
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

const clayBump = VARIANT === 'clay' ? makeClayBumpTexture(13, 0.28) : null;
const suitWeave = (VARIANT === 'vinyl' || VARIANT === 'porcelain') ? makeSuitWeaveTexture() : null;

// ------------------------------------------------------------------ Clean Minimal Studio Backdrop
{
  const c = document.createElement('canvas'); c.width = 64; c.height = 1024;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  if (VARIANT === 'clay') {
    gr.addColorStop(0.0, '#181417');
    gr.addColorStop(0.46, '#262023');
    gr.addColorStop(0.78, '#171316');
    gr.addColorStop(1.0, '#0D0B0D');
  } else if (VARIANT === 'porcelain') {
    gr.addColorStop(0.0, '#101216');
    gr.addColorStop(0.44, '#1E2129');
    gr.addColorStop(0.78, '#14161C');
    gr.addColorStop(1.0, '#0B0C10');
  } else if (VARIANT === 'faceted') {
    gr.addColorStop(0.0, '#0F1218');
    gr.addColorStop(0.46, '#1B1F2A');
    gr.addColorStop(0.78, '#12151C');
    gr.addColorStop(1.0, '#0A0B0F');
  } else {
    gr.addColorStop(0.0, '#101218');
    gr.addColorStop(0.46, '#1F232E');
    gr.addColorStop(0.78, '#13151C');
    gr.addColorStop(1.0, '#0A0B0F');
  }
  g.fillStyle = gr; g.fillRect(0, 0, 64, 1024);
  const rg = g.createRadialGradient(32, 470, 12, 32, 470, 360);
  rg.addColorStop(0, VARIANT === 'clay' ? 'rgba(255, 218, 185, 0.11)' : 'rgba(210, 224, 255, 0.10)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 64, 1024);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  scene.background = t;
}

const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = VARIANT === 'clay' ? 0.30 : (VARIANT === 'porcelain' ? 0.56 : (VARIANT === 'faceted' ? 0.38 : 0.48));

// ------------------------------------------------------------------ Balanced 3-Point Studio Lighting
const keyColor = VARIANT === 'clay' ? 0xffe6cf : (VARIANT === 'porcelain' ? 0xfffaf2 : 0xfff2e4);
const keyInt = VARIANT === 'clay' ? 42 : (VARIANT === 'porcelain' ? 38 : (VARIANT === 'faceted' ? 44 : 42));
const key = new THREE.SpotLight(keyColor, keyInt, 30, Math.PI / 4.8, 0.72, 1.35);
key.position.set(-3.6, 3.6, 4.6);
key.target.position.set(0, 0.75, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.00025;
key.shadow.normalBias = 0.018;
key.shadow.radius = 6;
scene.add(key, key.target);

const fillColor = VARIANT === 'clay' ? 0xd9e0f2 : 0xcbdcff;
const fill = new THREE.DirectionalLight(fillColor, VARIANT === 'clay' ? 0.55 : 0.65);
fill.position.set(4.0, 1.4, 3.2);
scene.add(fill);

// Crisp Rim Light separating head & structured shoulders from dark backdrop
const rimColor = VARIANT === 'clay' ? 0xffdfc2 : 0xe4eeff;
const rim = new THREE.SpotLight(rimColor, VARIANT === 'porcelain' ? 58 : 72, 24, Math.PI / 4.0, 0.75, 1.2);
rim.position.set(2.5, 3.0, -3.8);
rim.target.position.set(0, 0.75, 0);
scene.add(rim, rim.target);

const rimL = new THREE.DirectionalLight(VARIANT === 'clay' ? 0xffcfa8 : 0xd0dfff, 0.48);
rimL.position.set(-3.4, 2.2, -3.2);
scene.add(rimL);

const hemi = new THREE.HemisphereLight(0xdce4f5, 0x18161a, 0.28);
scene.add(hemi);

// For Test C (Faceted Anchor): one clean subtle #FB5416 horizon accent line visible behind shoulders
if (VARIANT === 'faceted') {
  const hLine = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 0.028, 0.02),
    new THREE.MeshBasicMaterial({ color: ORANGE })
  );
  hLine.position.set(0, 0.58, -2.5);
  scene.add(hLine);
  const hGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 0.26),
    new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.14 })
  );
  hGlow.position.set(0, 0.58, -2.52);
  scene.add(hGlow);
}

// ------------------------------------------------------------------ Helpers: Superellipse Lofting
function spow(v, n) { return Math.sign(v) * Math.pow(Math.abs(v), 2 / n); }

function buildLoftedGeometry(rings, seg = 48, flat = false) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const R = rings.length;
  for (let j = 0; j < R; j++) {
    const { y, rx, rzf, rzb, n = 2.6, zOff = 0, vNotch = 0 } = rings[j];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      const sa = Math.sin(a), ca = Math.cos(a);
      const x = rx * spow(sa, n);
      let z = (ca >= 0 ? rzf : rzb) * spow(ca, n) + zOff;
      if (vNotch > 0 && ca > 0.35 && Math.abs(x) < vNotch) {
        const k = 1 - Math.abs(x) / vNotch;
        z -= 0.055 * k * k;
      }
      positions.push(x, y, z);
      uvs.push(i / seg, j / (R - 1));
    }
  }
  const stride = seg + 1;
  for (let j = 0; j < R - 1; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const topCenterIdx = positions.length / 3;
  positions.push(0, rings[R - 1].y, rings[R - 1].zOff || 0);
  uvs.push(0.5, 1);
  const lastRow = (R - 1) * stride;
  for (let i = 0; i < seg; i++) indices.push(topCenterIdx, lastRow + i + 1, lastRow + i);

  const botCenterIdx = positions.length / 3;
  positions.push(0, rings[0].y, rings[0].zOff || 0);
  uvs.push(0.5, 0);
  for (let i = 0; i < seg; i++) indices.push(botCenterIdx, i, i + 1);

  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  if (flat) geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  return geo;
}

// ------------------------------------------------------------------ Materials per Variant
const mats = (() => {
  if (VARIANT === 'vinyl') {
    return {
      head: new THREE.MeshPhysicalMaterial({
        color: ORANGE, roughness: 0.44, metalness: 0.0,
        clearcoat: 0.16, clearcoatRoughness: 0.36, sheen: 0.12, sheenColor: new THREE.Color('#ffaa80')
      }),
      ink: new THREE.MeshPhysicalMaterial({
        color: '#F6F4EE', roughness: 0.38, clearcoat: 0.14, clearcoatRoughness: 0.34
      }),
      suit: new THREE.MeshPhysicalMaterial({
        color: '#252933', roughness: 0.80, bumpMap: suitWeave, bumpScale: 0.004,
        sheen: 0.25, sheenRoughness: 0.72, sheenColor: new THREE.Color('#5a6275')
      }),
      suitDark: new THREE.MeshPhysicalMaterial({
        color: '#1C1F28', roughness: 0.76, bumpMap: suitWeave, bumpScale: 0.004
      }),
      shirt: new THREE.MeshStandardMaterial({ color: '#F3F2EE', roughness: 0.65 }),
      tie: new THREE.MeshPhysicalMaterial({
        color: ORANGE, roughness: 0.44, sheen: 0.32, sheenColor: new THREE.Color('#ff9d73')
      }),
      desk: new THREE.MeshStandardMaterial({ color: '#181A20', roughness: 0.48, metalness: 0.12 }),
    };
  }
  if (VARIANT === 'clay') {
    return {
      head: new THREE.MeshPhysicalMaterial({
        color: '#EB4B12', roughness: 0.86, bumpMap: clayBump, bumpScale: 0.024,
        sheen: 0.45, sheenRoughness: 0.72, sheenColor: new THREE.Color('#ffd3bd')
      }),
      ink: new THREE.MeshPhysicalMaterial({
        color: '#F1EDE3', roughness: 0.84, bumpMap: clayBump, bumpScale: 0.014,
        sheen: 0.32, sheenRoughness: 0.74, sheenColor: new THREE.Color('#ffffff')
      }),
      suit: new THREE.MeshPhysicalMaterial({
        color: '#73767E', roughness: 0.88, bumpMap: clayBump, bumpScale: 0.018,
        sheen: 0.36, sheenRoughness: 0.78, sheenColor: new THREE.Color('#b8bcc4')
      }),
      suitDark: new THREE.MeshPhysicalMaterial({
        color: '#5C5F68', roughness: 0.86, bumpMap: clayBump, bumpScale: 0.016
      }),
      shirt: new THREE.MeshPhysicalMaterial({
        color: '#EFEBE1', roughness: 0.84, bumpMap: clayBump, bumpScale: 0.010
      }),
      tie: new THREE.MeshPhysicalMaterial({
        color: '#EB4B12', roughness: 0.82, bumpMap: clayBump, bumpScale: 0.012,
        sheen: 0.32, sheenColor: new THREE.Color('#ffbfa0')
      }),
      desk: new THREE.MeshStandardMaterial({
        color: '#221F23', roughness: 0.80, bumpMap: clayBump, bumpScale: 0.010
      }),
    };
  }
  if (VARIANT === 'faceted') {
    return {
      skin: new THREE.MeshStandardMaterial({ color: '#E4B195', roughness: 0.68, flatShading: true }),
      skinShadow: new THREE.MeshStandardMaterial({ color: '#CD977A', roughness: 0.74, flatShading: true }),
      hair: new THREE.MeshStandardMaterial({ color: '#BE864A', roughness: 0.74, flatShading: true }),
      hairDark: new THREE.MeshStandardMaterial({ color: '#8B5F32', roughness: 0.78, flatShading: true }),
      beard: new THREE.MeshStandardMaterial({ color: '#9D6833', roughness: 0.80, flatShading: true }),
      glasses: new THREE.MeshStandardMaterial({ color: '#14161D', roughness: 0.32, metalness: 0.15, flatShading: true }),
      lens: new THREE.MeshPhysicalMaterial({
        color: '#d8e8ff', roughness: 0.08, transparent: true, opacity: 0.14, clearcoat: 1.0
      }),
      suit: new THREE.MeshStandardMaterial({ color: '#646975', roughness: 0.74, flatShading: true }),
      suitDark: new THREE.MeshStandardMaterial({ color: '#4B505B', roughness: 0.76, flatShading: true }),
      shirt: new THREE.MeshStandardMaterial({ color: '#F2F1EC', roughness: 0.64, flatShading: true }),
      tie: new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.48, flatShading: true }),
      desk: new THREE.MeshStandardMaterial({ color: '#171920', roughness: 0.52, metalness: 0.14 }),
    };
  }
  // porcelain (Swiss Minimal)
  return {
    head: new THREE.MeshPhysicalMaterial({
      color: '#F3F1EC', roughness: 0.22, metalness: 0.0,
      clearcoat: 0.55, clearcoatRoughness: 0.16
    }),
    ink: new THREE.MeshPhysicalMaterial({
      color: ORANGE, roughness: 0.28, clearcoat: 0.38, clearcoatRoughness: 0.20
    }),
    suit: new THREE.MeshPhysicalMaterial({
      color: '#20232B', roughness: 0.72, bumpMap: suitWeave, bumpScale: 0.003,
      sheen: 0.22, sheenRoughness: 0.65, sheenColor: new THREE.Color('#4f5666')
    }),
    suitDark: new THREE.MeshPhysicalMaterial({
      color: '#171920', roughness: 0.68, bumpMap: suitWeave, bumpScale: 0.003
    }),
    mockNeck: new THREE.MeshPhysicalMaterial({
      color: '#16181F', roughness: 0.86, sheen: 0.28, sheenRoughness: 0.76, sheenColor: new THREE.Color('#3b3f4c')
    }),
    desk: new THREE.MeshStandardMaterial({ color: '#14161B', roughness: 0.40, metalness: 0.18 }),
  };
})();

// ------------------------------------------------------------------ Caster Rig Hierarchy
const caster = new THREE.Group();
scene.add(caster);
const upper = new THREE.Group();
caster.add(upper);

// ------------------------------------------------------------------ Structured Tailored Broadcast Bust
function buildTailoredBust() {
  const g = new THREE.Group();
  const isFlat = VARIANT === 'faceted';
  const isClay = VARIANT === 'clay';
  const isSwiss = VARIANT === 'porcelain';

  // 1. Tailored Chest / Torso Core with broad structured shoulders & natural waist taper
  const torsoRings = [
    { y: -1.05, rx: 0.74, rzf: 0.36, rzb: 0.32, n: 2.5 },
    { y: -0.66, rx: 0.79, rzf: 0.40, rzb: 0.35, n: 2.6 },
    { y: -0.24, rx: 0.87, rzf: 0.44, rzb: 0.38, n: 2.8, vNotch: isSwiss ? 0.16 : 0.22 },
    { y:  0.10, rx: 0.96, rzf: 0.43, rzb: 0.38, n: 3.1, vNotch: isSwiss ? 0.22 : 0.28 },
    { y:  0.29, rx: 1.04, rzf: 0.38, rzb: 0.35, n: 3.4, vNotch: isSwiss ? 0.25 : 0.30 }, // crisp tailored shoulder line
    { y:  0.40, rx: 0.84, rzf: 0.31, rzb: 0.30, n: 2.9, vNotch: isSwiss ? 0.24 : 0.28 },
    { y:  0.47, rx: 0.48, rzf: 0.26, rzb: 0.26, n: 2.4 },
    { y:  0.51, rx: 0.29, rzf: 0.23, rzb: 0.23, n: 2.2 },
  ];
  const torsoGeo = buildLoftedGeometry(torsoRings, isFlat ? 18 : 56, isFlat);
  const torsoMesh = new THREE.Mesh(torsoGeo, mats.suit);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  g.add(torsoMesh);

  // 2. Seamless Tailored Suit Sleeves (continuous lofted sleeve-crown tucked into shoulder slope, ZERO ball-joints!)
  const sleeveRings = [
    { y: -1.04, rx: 0.22, rzf: 0.27, rzb: 0.26, n: 2.3 },
    { y: -0.60, rx: 0.215, rzf: 0.265, rzb: 0.255, n: 2.3 },
    { y: -0.15, rx: 0.215, rzf: 0.275, rzb: 0.265, n: 2.4 },
    { y:  0.14, rx: 0.225, rzf: 0.295, rzb: 0.285, n: 2.5 },
    { y:  0.26, rx: 0.195, rzf: 0.265, rzb: 0.255, n: 2.4 },
    { y:  0.33, rx: 0.115, rzf: 0.18, rzb: 0.18, n: 2.2 },
  ];
  const sleeveGeo = buildLoftedGeometry(sleeveRings, isFlat ? 12 : 36, isFlat);
  for (const sd of [-1, 1]) {
    const sleeve = new THREE.Mesh(sleeveGeo, mats.suit);
    sleeve.position.set(sd * 0.96, 0.0, 0.01);
    sleeve.rotation.z = sd * 0.065;
    sleeve.rotation.x = -0.03;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    g.add(sleeve);
  }

  // 3. Back Jacket Collar Roll (tucked neatly behind the neck, never sticking out!)
  const jCollarGeo = new THREE.TorusGeometry(0.255, isClay ? 0.048 : 0.038, isFlat ? 6 : 16, isFlat ? 16 : 44, Math.PI * 1.08);
  const jCollar = new THREE.Mesh(jCollarGeo, mats.suitDark);
  jCollar.rotation.x = Math.PI / 2 + 0.12;
  jCollar.rotation.z = -Math.PI * 0.04;
  jCollar.position.set(0, 0.50, -0.03);
  jCollar.castShadow = true;
  g.add(jCollar);

  if (isSwiss) {
    // Test D: Sleek architectural mock-neck turtleneck seamlessly hugging the porcelain neck
    const mockRings = [
      { y: 0.36, rx: 0.32, rzf: 0.29, rzb: 0.27, n: 2.0 },
      { y: 0.50, rx: 0.238, rzf: 0.235, rzb: 0.232, n: 2.0 },
      { y: 0.65, rx: 0.214, rzf: 0.214, rzb: 0.214, n: 2.0 },
      { y: 0.68, rx: 0.205, rzf: 0.205, rzb: 0.205, n: 2.0 },
    ];
    const mockMesh = new THREE.Mesh(buildLoftedGeometry(mockRings, 48, false), mats.mockNeck);
    mockMesh.castShadow = true;
    mockMesh.receiveShadow = true;
    g.add(mockMesh);

    const bibShape = new THREE.Shape();
    bibShape.moveTo(-0.27, 0.48); bibShape.lineTo(0.27, 0.48);
    bibShape.lineTo(0.0, -0.34); bibShape.closePath();
    const bib = new THREE.Mesh(new THREE.ExtrudeGeometry(bibShape, { depth: 0.04, bevelEnabled: false }), mats.mockNeck);
    bib.position.set(0, 0, 0.37);
    g.add(bib);

    // Narrow minimalist Swiss architectural blazer lapels
    for (const sd of [-1, 1]) {
      const lp = new THREE.Shape();
      lp.moveTo(sd * 0.25, 0.50);
      lp.lineTo(sd * 0.41, 0.46);
      lp.lineTo(sd * 0.35, 0.23);
      lp.lineTo(sd * 0.40, 0.19);
      lp.lineTo(sd * 0.038, -0.36);
      lp.lineTo(sd * 0.005, -0.32);
      lp.closePath();
      const lGeo = new THREE.ExtrudeGeometry(lp, {
        depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 3
      });
      const lapel = new THREE.Mesh(lGeo, mats.suitDark);
      lapel.position.set(0, 0, 0.40);
      lapel.rotation.x = 0.08;
      lapel.castShadow = true;
      g.add(lapel);
    }
  } else {
    // Tests A, B, C: Crisp Wrapped Dress Shirt Collar + V-Front + Notched Lapels + 3D Tie
    const collarRings = [
      { y: 0.40, rx: 0.255, rzf: 0.245, rzb: 0.240, n: 2.0 },
      { y: 0.53, rx: 0.232, rzf: 0.230, rzb: 0.225, n: 2.0 },
      { y: 0.62, rx: 0.218, rzf: 0.216, rzb: 0.214, n: 2.0 },
    ];
    const collarBand = new THREE.Mesh(buildLoftedGeometry(collarRings, isFlat ? 14 : 44, isFlat), mats.shirt);
    collarBand.castShadow = true;
    collarBand.receiveShadow = true;
    g.add(collarBand);

    for (const sd of [-1, 1]) {
      const cp = new THREE.Shape();
      cp.moveTo(sd * 0.045, 0.59);
      cp.lineTo(sd * 0.24, 0.56);
      cp.lineTo(sd * 0.28, 0.35);
      cp.lineTo(sd * 0.085, 0.43);
      cp.closePath();
      const cpGeo = new THREE.ExtrudeGeometry(cp, {
        depth: 0.032, bevelEnabled: true, bevelThickness: isClay ? 0.014 : 0.007, bevelSize: 0.007, bevelSegments: isFlat ? 1 : 3
      });
      const cPt = new THREE.Mesh(cpGeo, mats.shirt);
      cPt.position.set(0, -0.02, 0.23);
      cPt.rotation.y = -sd * 0.30;
      cPt.rotation.x = 0.22;
      cPt.castShadow = true;
      g.add(cPt);
    }

    const shShape = new THREE.Shape();
    shShape.moveTo(-0.29, 0.49); shShape.lineTo(0.29, 0.49);
    shShape.lineTo(0.0, -0.38); shShape.closePath();
    const shirtFront = new THREE.Mesh(new THREE.ExtrudeGeometry(shShape, { depth: 0.04, bevelEnabled: false }), mats.shirt);
    shirtFront.position.set(0, 0, 0.37);
    shirtFront.rotation.x = 0.07;
    shirtFront.receiveShadow = true;
    g.add(shirtFront);

    for (const sd of [-1, 1]) {
      const lp = new THREE.Shape();
      lp.moveTo(sd * 0.28, 0.51);
      lp.lineTo(sd * 0.50, 0.45);
      lp.lineTo(sd * 0.41, 0.21);
      lp.lineTo(sd * 0.48, 0.16);
      lp.lineTo(sd * 0.05, -0.40);
      lp.lineTo(sd * 0.008, -0.35);
      lp.closePath();
      const lGeo = new THREE.ExtrudeGeometry(lp, {
        depth: 0.034,
        bevelEnabled: true,
        bevelThickness: isClay ? 0.018 : 0.010,
        bevelSize: isClay ? 0.012 : 0.008,
        bevelSegments: isFlat ? 1 : 3
      });
      const lapel = new THREE.Mesh(lGeo, mats.suitDark);
      lapel.position.set(0, 0, 0.398);
      lapel.rotation.x = 0.08;
      lapel.castShadow = true;
      lapel.receiveShadow = true;
      g.add(lapel);
    }

    const knotShape = new THREE.Shape();
    knotShape.moveTo(-0.070, 0.49); knotShape.lineTo(0.070, 0.49);
    knotShape.lineTo(0.048, 0.36); knotShape.lineTo(-0.048, 0.36); knotShape.closePath();
    const knot = new THREE.Mesh(new THREE.ExtrudeGeometry(knotShape, {
      depth: 0.042, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.011, bevelSegments: isFlat ? 1 : 3
    }), mats.tie);
    knot.position.set(0, 0, 0.41);
    knot.rotation.x = 0.09;
    knot.castShadow = true;
    g.add(knot);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.046, 0.37); bladeShape.lineTo(0.046, 0.37);
    bladeShape.lineTo(0.094, -0.25); bladeShape.lineTo(0, -0.39); bladeShape.lineTo(-0.094, -0.25);
    bladeShape.closePath();
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.030, bevelEnabled: true, bevelThickness: 0.013, bevelSize: 0.009, bevelSegments: isFlat ? 1 : 3
    }), mats.tie);
    blade.position.set(0, 0, 0.41);
    blade.rotation.x = 0.08;
    blade.castShadow = true;
    g.add(blade);

    if (VARIANT === 'vinyl' || VARIANT === 'faceted') {
      const welt = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.026, 0.02), mats.suitDark);
      welt.position.set(0.52, -0.02, 0.44);
      welt.rotation.y = 0.22;
      welt.rotation.z = 0.06;
      g.add(welt);
      const sq = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.036, 0.014), mats.shirt);
      sq.position.set(0.52, 0.005, 0.435);
      sq.rotation.y = 0.22;
      sq.rotation.z = 0.09;
      g.add(sq);
    }
  }

  // 4. Seamless Continuous Anatomical Neck (enters deep inside collar at y=0.34, enters head cleanly at y=1.08)
  const neckMat = VARIANT === 'faceted' ? mats.skin : mats.head;
  const neckRings = [
    { y: 0.34, rx: 0.215, rzf: 0.205, rzb: 0.205, n: 2.0 },
    { y: 0.54, rx: 0.188, rzf: 0.184, rzb: 0.188, n: 2.0 },
    { y: 0.76, rx: 0.172, rzf: 0.172, rzb: 0.176, n: 2.0 },
    { y: 0.96, rx: 0.185, rzf: 0.185, rzb: 0.185, n: 2.0 },
    { y: 1.12, rx: 0.200, rzf: 0.195, rzb: 0.195, n: 2.0 },
  ];
  const neckMesh = new THREE.Mesh(buildLoftedGeometry(neckRings, isFlat ? 12 : 44, isFlat), neckMat);
  neckMesh.position.set(0, 0, -0.01);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  g.add(neckMesh);

  return g;
}

upper.add(buildTailoredBust());

// ------------------------------------------------------------------ Head Group & Animation Handles
const head = new THREE.Group();
head.position.set(0, 1.32, 0.01);
upper.add(head);

let animateFace = (_sq, _talk, _t) => {};

// ------------------------------------------------------------------ Build Masked 3D Egg Head (A: Vinyl, B: Clay, D: Swiss Porcelain)
function buildMaskedEggHead() {
  const isClay = VARIANT === 'clay';
  const isSwiss = VARIANT === 'porcelain';

  const rx = isClay ? 0.61 : (isSwiss ? 0.57 : 0.58);
  const ry = isClay ? 0.67 : (isSwiss ? 0.71 : 0.70);
  const rz = isClay ? 0.58 : (isSwiss ? 0.55 : 0.56);

  // Sculpted 3D oval/egg head with a subtly gentler front face plane so canonical Toko strokes sit 100% cleanly!
  const headGeo = new THREE.SphereGeometry(1, isClay ? 96 : 80, isClay ? 72 : 64);
  const pos = headGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const taper = y < 0 ? 1.0 - 0.08 * Math.abs(y) : 1.0 - 0.03 * y;
    let px = x * rx * taper;
    let py = y * ry;
    // Smooth 3D egg volume with a subtly planar-sculpted front face zone (like a designer vinyl mask!)
    // so the extruded canonical Toko eyes & smile sit 100% silky-smooth with ZERO diagonal triangle creases!
    let pz = z * rz;
    if (z > 0) {
      const flatPlane = rz * 0.78;
      // Smooth-min blend into a clean curved front face plane
      const k = 0.14;
      const h = Math.max(k - Math.abs(pz - flatPlane), 0.0) / k;
      pz = Math.min(pz, flatPlane) - h * h * k * 0.25;
    }
    if (isClay) {
      const n1 = (fbm2(x * 2.2 + 4.1, y * 2.2 + z * 1.7) - 0.5) * 0.030;
      const n2 = (fbm2(y * 3.1 + 9.2, z * 3.1 + x * 2.1) - 0.5) * 0.016;
      px += x * (n1 + n2);
      py += y * (n1 + n2);
      pz += z * (n1 + n2);
    }
    pos.setXYZ(i, px, py, pz);
  }
  pos.needsUpdate = true;
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, mats.head);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Planar 3D beveled relief of canonical traced Toko eyes & smile — 100% crease-free!
  const pv = pivots();
  const b = masterBounds();
  const faceScale = (rx * 1.24) / b.w;
  const c0 = MASTER.size / 2;
  const toHead = (mx, my) => [(mx - c0) * faceScale, -(my - c0) * faceScale];
  const facePlaneZ = rz * 0.74;

  const faceMeshes = {};
  for (const k of SHAPES) {
    const pts = [];
    const p = MASTER[k];
    for (let i = 0; i < p.length; i += 2) pts.push(new THREE.Vector2(...toHead(p[i], p[i + 1])));

    const extrudeOpts = isClay
      ? { depth: 0.11, bevelEnabled: true, bevelThickness: 0.030, bevelSize: 0.015, bevelSegments: 7, curveSegments: 4 }
      : isSwiss
        ? { depth: 0.095, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 5, curveSegments: 4 }
        : { depth: 0.10, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.009, bevelSegments: 6, curveSegments: 4 };

    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), extrudeOpts);
    const relief = isClay ? 0.032 : (isSwiss ? 0.026 : 0.024);
    const frontZMax = extrudeOpts.depth + extrudeOpts.bevelThickness;
    g.translate(0, 0, facePlaneZ + relief - frontZMax);

    const [px, py] = toHead(...pv[k]);
    g.translate(-px, -py, -facePlaneZ);

    const mesh = new THREE.Mesh(g, mats.ink);
    mesh.position.set(px, py, facePlaneZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    head.add(mesh);
    faceMeshes[k] = mesh;
  }

  animateFace = (sq, talk, _t) => {
    faceMeshes.eyeL.scale.set(1, sq, 1);
    faceMeshes.eyeR.scale.set(1, sq, 1);
    const grX = 1 + 0.055 * talk;
    const grY = 1 + 0.14 * talk;
    faceMeshes.mouthOuter.scale.set(grX, grY, 1);
    faceMeshes.mouthInner.scale.set(grX * (1 + 0.02 * talk), grY * (1 + 0.06 * talk), 1);
  };
}

// ------------------------------------------------------------------ Build Upgraded 3D Faceted Human Anchor (C: head=face Evolution)
function buildFacetedHumanHead() {
  const S = 0.63;
  const g = new THREE.Group();
  g.scale.setScalar(S);
  head.add(g);

  // 1. Upgraded Lofted Faceted Skull with Clean Confident Squared-Up Jaw
  const skullRings = [
    { y: -0.95, rx: 0.28, rzf: 0.60, rzb: 0.24, n: 3.1, zOff: 0.05 }, // crisp squared chin
    { y: -0.76, rx: 0.50, rzf: 0.78, rzb: 0.36, n: 3.4, zOff: 0.03 }, // strong squared jaw corner
    { y: -0.52, rx: 0.65, rzf: 0.82, rzb: 0.48, n: 3.2, zOff: 0.02 }, // clean mandibular plane
    { y: -0.24, rx: 0.72, rzf: 0.84, rzb: 0.60, n: 2.8, zOff: 0.00 }, // lean cheeks
    { y:  0.02, rx: 0.75, rzf: 0.82, rzb: 0.70, n: 2.7, zOff: 0.00 }, // cheekbones
    { y:  0.24, rx: 0.73, rzf: 0.75, rzb: 0.76, n: 2.7, zOff: 0.00 }, // eye line
    { y:  0.45, rx: 0.75, rzf: 0.84, rzb: 0.82, n: 2.8, zOff: 0.00 }, // brow ridge
    { y:  0.70, rx: 0.72, rzf: 0.78, rzb: 0.82, n: 2.6, zOff: -0.02 }, // forehead
    { y:  0.90, rx: 0.58, rzf: 0.60, rzb: 0.72, n: 2.4, zOff: -0.04 }, // upper crown
    { y:  1.02, rx: 0.30, rzf: 0.32, rzb: 0.44, n: 2.2, zOff: -0.05 }, // top crown
  ];
  const skull = new THREE.Mesh(buildLoftedGeometry(skullRings, 18, true), mats.skin);
  skull.castShadow = true;
  skull.receiveShadow = true;
  g.add(skull);

  // 2. Sculpted Faceted Short Side-Fade Hair Cap (sides & back)
  const hairCapRings = [
    { y: -0.18, rx: 0.74, rzf: 0.10, rzb: 0.76, n: 2.6, zOff: -0.08 },
    { y:  0.20, rx: 0.78, rzf: 0.24, rzb: 0.84, n: 2.6, zOff: -0.06 },
    { y:  0.54, rx: 0.78, rzf: 0.52, rzb: 0.88, n: 2.6, zOff: -0.04 },
    { y:  0.80, rx: 0.72, rzf: 0.74, rzb: 0.84, n: 2.5, zOff: -0.02 },
    { y:  1.00, rx: 0.52, rzf: 0.64, rzb: 0.68, n: 2.4, zOff: -0.02 },
  ];
  const hairCap = new THREE.Mesh(buildLoftedGeometry(hairCapRings, 14, true), mats.hairDark);
  hairCap.castShadow = true;
  g.add(hairCap);

  // 3. Sleek Tapered Swept-Up Strawberry-Blond Quiff (natural faceted hair volume, zero visor overhang!)
  const quiffRings = [
    { y: 0.72, rx: 0.68, rzf: 0.72, rzb: 0.78, n: 2.5, zOff: -0.04 },
    { y: 0.92, rx: 0.64, rzf: 0.78, rzb: 0.74, n: 2.4, zOff:  0.02 },
    { y: 1.12, rx: 0.54, rzf: 0.72, rzb: 0.58, n: 2.2, zOff:  0.05 },
    { y: 1.26, rx: 0.36, rzf: 0.50, rzb: 0.34, n: 2.0, zOff:  0.04 },
  ];
  const quiffGeo = buildLoftedGeometry(quiffRings, 12, true);
  // Subtle stylized asymmetrical sweep to the right
  const qp = quiffGeo.attributes.position;
  for (let i = 0; i < qp.count; i++) {
    let x = qp.getX(i), y = qp.getY(i), z = qp.getZ(i);
    const lift = Math.max(0, (y - 0.72) / 0.54);
    x += 0.09 * lift;
    if (x > 0 && z > 0) y += 0.08 * lift;
    qp.setXYZ(i, x, y, z);
  }
  quiffGeo.computeVertexNormals();
  const quiff = new THREE.Mesh(quiffGeo, mats.hair);
  quiff.castShadow = true;
  g.add(quiff);

  // 4. Sculpted Faceted Nose
  const noseGeo = new THREE.ConeGeometry(0.16, 0.48, 4).toNonIndexed();
  const nose = new THREE.Mesh(noseGeo, mats.skin);
  nose.scale.set(0.82, 1.0, 1.12);
  nose.position.set(0, 0.04, 0.85);
  nose.rotation.x = 0.28;
  nose.rotation.y = Math.PI / 4;
  nose.castShadow = true;
  g.add(nose);

  // 5. Ears (faceted left & right, tucked neatly)
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.30, 0.20).toNonIndexed(), mats.skinShadow);
    ear.position.set(sd * 0.76, 0.12, -0.02);
    ear.rotation.y = -sd * 0.18;
    ear.rotation.z = sd * 0.06;
    ear.castShadow = true;
    g.add(ear);
  }

  // 6. Expressive Eyes, Irises, Eyebrows & Properly Oriented 3D Rectangular Glasses
  const eyeGroups = [];
  const browMeshes = [];
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#F5F2EA', roughness: 0.35, flatShading: true });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#3F6480', roughness: 0.25, flatShading: true });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#101218', roughness: 0.2, flatShading: true });

  for (const sd of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(sd * 0.30, 0.23, 0.76);
    const scl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.092, 0.05), scleraMat);
    const ir = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.088, 0.06), irisMat);
    const pup = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.068), pupilMat);
    eg.add(scl, ir, pup);
    g.add(eg);
    eyeGroups.push(eg);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.075), mats.hairDark);
    brow.position.set(sd * 0.30, 0.42, 0.84);
    brow.rotation.z = -sd * 0.07;
    brow.castShadow = true;
    g.add(brow);
    browMeshes.push(brow);

    // Dark Rectangular Glasses Frame
    const gx = sd * 0.31, gy = 0.22, gz = 0.93, gw = 0.205, gh = 0.14, ft = 0.036, fd = 0.052;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(gw * 2 + ft, ft, fd), mats.glasses);
    topBar.position.set(gx, gy + gh, gz);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(gw * 2 + ft, ft * 0.82, fd), mats.glasses);
    botBar.position.set(gx, gy - gh, gz);
    const inBar = new THREE.Mesh(new THREE.BoxGeometry(ft, gh * 2, fd), mats.glasses);
    inBar.position.set(gx - sd * gw, gy, gz);
    const outBar = new THREE.Mesh(new THREE.BoxGeometry(ft, gh * 2, fd), mats.glasses);
    outBar.position.set(gx + sd * gw, gy, gz);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(gw * 1.9, gh * 1.9), mats.lens);
    lens.position.set(gx, gy, gz);

    // Exact 3D temple arm from outer glasses corner directly to top of ear!
    const pStart = new THREE.Vector3(gx + sd * gw, gy + 0.05, gz);
    const pEnd = new THREE.Vector3(sd * 0.75, 0.24, -0.02);
    const tLen = pStart.distanceTo(pEnd);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.042, tLen), mats.glasses);
    temple.position.copy(pStart).add(pEnd).multiplyScalar(0.5);
    temple.lookAt(pEnd);

    for (const m of [topBar, botBar, inBar, outBar, temple]) { m.castShadow = true; g.add(m); }
    g.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.052), mats.glasses);
  bridge.position.set(0, 0.25, 0.93);
  bridge.castShadow = true;
  g.add(bridge);

  // 7. Clean Faceted Moustache, Animated 3D Mouth, & Sculpted Chin Goatee
  const stache = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.088, 0.12).toNonIndexed(), mats.beard);
  stache.position.set(0, -0.32, 0.82);
  stache.castShadow = true;
  g.add(stache);

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.44, 0.82);
  const mouthCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.048, 0.06),
    new THREE.MeshStandardMaterial({ color: '#4A1E1A', roughness: 0.78, flatShading: true })
  );
  mouthGroup.add(mouthCavity);
  // Subtle closed-lip seam + upper teeth hint when speaking wide
  const upperTeeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.015, 0.064),
    new THREE.MeshStandardMaterial({ color: '#ECE8DF', roughness: 0.35, flatShading: true })
  );
  upperTeeth.position.set(0, 0.013, 0.003);
  upperTeeth.visible = false;
  mouthGroup.add(upperTeeth);
  g.add(mouthGroup);

  const goateeGeo = new THREE.BoxGeometry(0.44, 0.34, 0.24, 2, 2, 1).toNonIndexed();
  const gp2 = goateeGeo.attributes.position;
  for (let i = 0; i < gp2.count; i++) {
    let x = gp2.getX(i), y = gp2.getY(i), z = gp2.getZ(i);
    if (y < 0) { x *= 0.76; z *= 0.82; }
    gp2.setXYZ(i, x, y, z);
  }
  goateeGeo.computeVertexNormals();
  const goatee = new THREE.Mesh(goateeGeo, mats.beard);
  goatee.position.set(0, -0.72, 0.70);
  goatee.rotation.x = 0.10;
  goatee.castShadow = true;
  g.add(goatee);

  animateFace = (sq, talk, _t) => {
    const tClamped = Math.max(0, Math.min(1, talk));
    for (const eg of eyeGroups) eg.scale.set(1, sq, 1);
    const browLift = 0.032 * Math.pow(tClamped, 0.85);
    browMeshes[0].position.y = 0.42 + browLift;
    browMeshes[1].position.y = 0.42 + browLift;
    browMeshes[0].rotation.z =  0.07 - 0.04 * tClamped;
    browMeshes[1].rotation.z = -0.07 + 0.04 * tClamped;
    // Closed-lip rest pose when silent (scaleY = 0.24), expressive open jaw when speaking
    const openY = 0.24 + 2.40 * tClamped;
    const openX = 0.94 + 0.14 * Math.sin(tClamped * Math.PI * 0.75);
    mouthGroup.scale.set(openX, openY, 1);
    mouthGroup.position.y = -0.44 - 0.018 * tClamped;
    upperTeeth.visible = tClamped > 0.34;
    goatee.position.y = -0.72 - 0.052 * tClamped;
  };
}

if (VARIANT === 'faceted') {
  buildFacetedHumanHead();
} else {
  buildMaskedEggHead();
}

// ------------------------------------------------------------------ Minimal Broadcast Desk
const deskGroup = new THREE.Group();
const deskTop = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.14, 1.45, 4, 0.03), mats.desk);
deskTop.position.set(0, -0.78, 0.94);
deskTop.receiveShadow = true;
deskTop.castShadow = true;
deskGroup.add(deskTop);

const deskFront = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.0, 1.32), new THREE.MeshStandardMaterial({
  color: '#0D0E12', roughness: 0.78
}));
deskFront.position.set(0, -1.84, 0.94);
deskFront.receiveShadow = true;
deskGroup.add(deskFront);

const deskAccent = new THREE.Mesh(
  new THREE.BoxGeometry(6.8, 0.028, 0.02),
  new THREE.MeshBasicMaterial({ color: ORANGE })
);
deskAccent.position.set(0, -0.78, 1.67);
deskGroup.add(deskAccent);

scene.add(deskGroup);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: '#0A0B0E', roughness: 0.9 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.8;
floor.receiveShadow = true;
scene.add(floor);

// ------------------------------------------------------------------ Camera & Pose Function (Clean 9:16 Studio Framing!)
camera.position.set(0.32, 0.84, 9.55);
camera.lookAt(0, 0.42, 0);

const smoothstep = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const blinkAt = (t, t0, dur = 0.12) => {
  const d = Math.abs(t - t0);
  if (d >= dur) return 1;
  return 0.06 + 0.94 * smoothstep(d / dur);
};

window.__poseEpisode = (t, talkAmp, segId, segDur) => {
  const talk = Math.max(0, Math.min(1, talkAmp || 0));
  const prog = Math.max(0, Math.min(1, t / Math.max(0.1, segDur)));
  let yaw = 0, pitch = 0, roll = 0, sq = 1.0;

  // Natural asymmetric blink curve (fast close, gentle open)
  const asymBlink = (time, center) => {
    const dt = time - center;
    if (dt < -0.065 || dt > 0.095) return 1.0;
    if (dt < 0) return 0.05 + 0.95 * smoothstep(-dt / 0.065);
    return 0.05 + 0.95 * smoothstep(dt / 0.095);
  };

  if (segId === 'hook') {
    const turnIn = smoothstep(t / 0.65);
    const nod1 = 0.095 * Math.sin(Math.max(0, Math.min(1, (t - 1.15) / 0.42)) * Math.PI);
    const nod2 = 0.085 * Math.sin(Math.max(0, Math.min(1, (t - 2.45) / 0.42)) * Math.PI);
    yaw = -0.22 * (1 - turnIn) + 0.065 * Math.sin(t * 1.35) * turnIn;
    pitch = -0.025 * (1 - turnIn) + nod1 + nod2 + 0.018 * talk;
    roll = 0.032 * Math.sin(t * 1.15 + 0.3) - 0.02 * (1 - turnIn);
    sq = Math.min(asymBlink(t, 1.05), asymBlink(t, 3.05));
    camera.position.set(0.28 - 0.06 * turnIn, 0.84, 9.55 - 0.22 * smoothstep(prog));
  } else if (segId === 'bridge') {
    const leanIn = smoothstep(t / 0.55);
    const qTilt = 0.055 * Math.sin(Math.max(0, Math.min(1, (t - 0.35) / 1.10)) * Math.PI);
    const ue6Nod = 0.11 * Math.sin(Math.max(0, Math.min(1, (t - 1.85) / 0.48)) * Math.PI);
    yaw = 0.10 * (1 - leanIn) - 0.07 * Math.sin(t * 1.4);
    pitch = ue6Nod - 0.03 * qTilt + 0.02 * talk;
    roll = qTilt + 0.02 * Math.sin(t * 1.2);
    sq = asymBlink(t, 1.55);
    camera.position.set(0.22, 0.84, 9.42 - 0.20 * smoothstep(prog));
  } else {
    // signoff
    const nodBrief = 0.085 * Math.sin(Math.max(0, Math.min(1, (t - 1.00) / 0.45)) * Math.PI);
    const nodFinal = 0.095 * Math.sin(Math.max(0, Math.min(1, (t - 2.40) / 0.48)) * Math.PI);
    const settle = smoothstep((t - 3.30) / 0.85);
    yaw = -0.06 * Math.sin(t * 1.1) * (1 - 0.6 * settle) + 0.04 * settle;
    pitch = nodBrief + nodFinal + 0.015 * talk - 0.015 * settle;
    roll = 0.028 * Math.sin(t * 1.05 + 0.5) * (1 - 0.5 * settle);
    sq = Math.min(asymBlink(t, 1.80), asymBlink(t, 3.65));
    camera.position.set(0.24, 0.84, 9.48 - 0.18 * smoothstep(prog));
  }

  head.rotation.set(pitch, yaw * 0.78, roll, 'YXZ');
  upper.rotation.y = yaw * 0.24;
  upper.rotation.z = roll * 0.20;

  const breath = 1 + 0.010 * Math.sin(t * TAU * 0.38);
  caster.scale.set(1, breath, 1);

  animateFace(sq, talk, t);

  camera.lookAt(0, 0.42, 0);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
};

window.__poseEpisode(0, 0.0, 'hook', 3.4);
window.__ready = true;
