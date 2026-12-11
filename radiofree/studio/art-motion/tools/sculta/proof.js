// Sculta props in OUR look (11 Dec): three solids scripted in tools/sculta/*.sculta, exported to GLB by the sculta CLI
// (installed at build time, never vendored: it is GPL-3.0), loaded here with three's GLTFLoader and lit and graded by
// clay/welcome/lib/post.js. Render: NODE_PATH=$(npm root -g) node pipeline/render.mjs tools/sculta/proof.html <out>
//   --fonts am/代码工程/lib/fonts --mount gltf=<repo>/eeri/vendor/jsm --stills 0
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Post } from '../../clay/welcome/lib/post.js';
const { GLTFLoader } = await import('/gltf/loaders/GLTFLoader.js');   // the loader is vendored under eeri/, mounted at /gltf
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement); renderer.domElement.style.width = '100%';
const S = new THREE.Scene(); S.background = new THREE.Color('#06070c');
S.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.35;
const post = new Post(renderer, W, H), cam = new THREE.PerspectiveCamera(32, W / H, 0.05, 80);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#15171d', roughness: 0.55, metalness: 0.2 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);
const load = (n) => new Promise((ok, no) => new GLTFLoader().load(`./models/${n}.glb`, (g) => ok(g.scene), undefined, no));
const [gen, hall, mic] = await Promise.all(['generator', 'datahall', 'mic'].map(load));
const stats = {}; for (const [n, o] of [['generator', gen], ['datahall', hall], ['mic', mic]]) { let tris = 0, meshes = 0, normals = true;
  o.traverse((m) => { if (m.isMesh) { meshes++; m.castShadow = m.receiveShadow = true; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; normals = normals && !!g.attributes.normal; } });
  const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); stats[n] = { meshes, tris, normals, size: s.toArray().map((v) => +v.toFixed(3)) }; }
hall.scale.setScalar(0.085); hall.position.set(0, 0, -2.2); S.add(hall);                       // the hall behind, a model at 1:6
for (let i = 0; i < 6; i++) { const g = gen.clone(); g.scale.setScalar(0.12); g.position.set(-0.86 + (i % 3) * 0.86, 0, 0.5 - Math.floor(i / 3) * 0.75); g.rotation.y = 0.03 * ((i % 3) - 1); S.add(g); }   // a row of generators
mic.scale.setScalar(2.2); mic.position.set(0.2, 0, 1.9); mic.rotation.y = 2.6; S.add(mic);  // the desk mic, close to the lens
const key = new THREE.SpotLight('#ffd9a8', 70, 30, 0.6, 0.7, 1.4); key.position.set(-5, 7, 6); key.target.position.set(0, 0.5, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0015; S.add(key, key.target);
const fill = new THREE.PointLight('#6f8cff', 6, 30, 1.6); fill.position.set(6, 3, 5); S.add(fill);
const back = new THREE.PointLight('#57c8ff', 10, 20, 1.5); back.position.set(0, 3, -6); S.add(back);
function frame() {
  cam.position.set(-0.8, 1.45, 6.4); cam.lookAt(0.05, 0.5, 0.2); cam.updateProjectionMatrix();
  post.render(S, cam, { focus: 6.2, aperture: 0.012, maxBlur: 0.008, threshold: 0.9, knee: 0.5, bloomA: 0.5, bloomB: 0.3, exposure: 1.1, vignette: 0.5, grain: 0.04, seed: 1, sat: 1.05, contrast: 1.08, toe: 0.02 });
  return renderer.domElement; }
window.__film = { fps: 30, frames: 1, events: {}, report: { stats }, frame() { return frame().toDataURL('image/jpeg', 0.92); }, still() { return frame().toDataURL('image/png'); } };
window.__ready = true;
