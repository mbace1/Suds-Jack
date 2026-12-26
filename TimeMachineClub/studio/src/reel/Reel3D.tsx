// Approach B: a 3D kid Toko body (toon-shaded primitives) in the CC0 temple set, with the face as a camera-facing FLAT billboard:
// a Blue disc + the traced master face (SVG paths -> flat shapes, unlit MeshBasicMaterial). The billboard copies the camera rotation, so the mark is
// never rotated, shaded or put in perspective; the body gets real depth, occlusion behind the column and parallax as the camera moves.
import React, {useEffect, useMemo, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {continueRender, delayRender, staticFile} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js';
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js';
import {FACE} from '../tokoFace';
import {EX, Expr} from '../Toko';
import {sk, ek, imp, hop, lerp, seg, inOutSine} from './anim';

let cache: {obj: THREE.Object3D; box: {minY: number; cx: number; cz: number; h: number}; tex: THREE.Texture[]; coffin: THREE.Texture} | null = null;
export const useA = () => {
  const [ok, setOk] = useState(!!cache);
  const [h] = useState(() => (cache ? null : delayRender('reel3d')));
  useEffect(() => {
    if (ok) return;
    const tl = new THREE.TextureLoader(); const ld = (u: string) => new Promise<THREE.Texture>((r) => tl.load(staticFile(u), r));
    const dr = new DRACOLoader(); dr.setDecoderPath(staticFile('draco/')); const gl = new GLTFLoader(); gl.setDRACOLoader(dr);
    Promise.all([new Promise<THREE.Object3D>((r, j) => gl.load(staticFile('media/canopic.glb'), (g) => r(g.scene), undefined, j)),
      ld('tex/large_sandstone_blocks_01-diff.jpg'), ld('tex/large_sandstone_blocks_01-nor.jpg'), ld('layers/coffin_cut.png')]).then(([obj, d, n, cf]) => {
      cf.colorSpace = THREE.SRGBColorSpace;
      const bb = new THREE.Box3().setFromObject(obj);
      [d, n].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; }); d.colorSpace = THREE.SRGBColorSpace;
      obj.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      cache = {obj, box: {minY: bb.min.y, cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2, h: bb.max.y - bb.min.y}, tex: [d, n], coffin: cf};
      setOk(true); if (h !== null) continueRender(h);
    });
  }, [ok, h]);
  return ok ? cache : null;
};
// flat face shapes (face coords 700x700), built once
const faceGeo = (() => {
  const mk = (d: string) => { const sh = SVGLoader.createShapes(new SVGLoader().parse(`<svg><path d="${d}"/></svg>`).paths[0]); return new THREE.ShapeGeometry(sh, 6); };
  let g: Record<string, THREE.ShapeGeometry> | null = null;
  return () => (g ??= {eyeL: mk(FACE.eyeL), eyeR: mk(FACE.eyeR), mo: mk(FACE.mouthOuter), mi: mk(FACE.mouthInner)});
})();
const BLUE = '#1149A6';
const toonGrad = (() => { let t: THREE.DataTexture | null = null; return () => { if (t) return t; const px = new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]); t = new THREE.DataTexture(px, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }; })();
export const Toon: React.FC<{c: string}> = ({c}) => <meshToonMaterial color={c} gradientMap={toonGrad()} />;
// SVG transform for an expression part -> Matrix4 in face coords
const m2 = (ops: ['t' | 'r' | 's', number, number, number?, number?][]) => {
  const M = new THREE.Matrix4();
  for (const [o, a, b, c] of ops) {
    const X = new THREE.Matrix4();
    if (o === 't') X.makeTranslation(a, b, 0);
    if (o === 's') X.makeScale(a, b, 1);
    if (o === 'r') { X.makeTranslation(b, c!, 0).multiply(new THREE.Matrix4().makeRotationZ((a * Math.PI) / 180)).multiply(new THREE.Matrix4().makeTranslation(-b, -c!, 0)); }
    M.multiply(X);
  }
  return M;
};
const Billboard: React.FC<{pos: [number, number, number]; r: number; expr: Expr; blink: number}> = ({pos, r, expr, blink}) => {
  const {camera} = useThree(); const G = faceGeo(); const e = EX[expr];
  // face coords -> disc space: disc centre (350,354), radius 426.7 face units = r world units, y flipped
  const base = new THREE.Matrix4().makeScale(r / 426.7, -r / 426.7, 1).multiply(new THREE.Matrix4().makeTranslation(-350, -354, 0));
  const eyeM = (cx: number, ll: number, sq: number, tilt: number) => base.clone().multiply(m2([['t', 0, ll], ['r', tilt, cx, 300], ['t', cx, 320], ['s', 1, sq * blink], ['t', -cx, -320]]));
  const moM = base.clone().multiply(m2([['r', e.gRot, 350, 350], ['t', 350, 350], ['s', e.gx, e.gy], ['t', -350, -350]]));
  const part = (geo: THREE.ShapeGeometry, M: THREE.Matrix4, k: string) => (
    <mesh key={k} geometry={geo} matrixAutoUpdate={false} matrix={M.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0, 0.004))} renderOrder={2}>
      <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  );
  return (
    <group position={pos} quaternion={camera.quaternion.clone()}>
      <mesh renderOrder={1}><circleGeometry args={[r, 96]} /><meshBasicMaterial color={BLUE} toneMapped={false} /></mesh>
      {part(G.eyeL, eyeM(200, e.ll, e.sqL, e.tiltL), 'l')}{part(G.eyeR, eyeM(496, e.lr, e.sqR, e.tiltR), 'r')}
      {part(G.mo, moM, 'mo')}{part(G.mi, moM, 'mi')}
    </group>
  );
};
const Limb: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r: number; c: string}> = ({a, b, r, c}) => {
  const d = b.clone().sub(a), L = d.length(), mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <mesh position={mid} quaternion={q} castShadow><capsuleGeometry args={[r, Math.max(0.001, L), 6, 12]} /><Toon c={c} /></mesh>;
};
const ik3 = (s: THREE.Vector3, t: THREE.Vector3, l1: number, l2: number, bend: number) => {
  const d = t.clone().sub(s); let L = d.length(); const mx = l1 + l2 - 0.001; if (L > mx) { d.multiplyScalar(mx / L); L = mx; }
  const a = Math.atan2(d.y, d.x), c = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))));
  const e = s.clone().add(new THREE.Vector3(Math.cos(a + bend * c) * l1, Math.sin(a + bend * c) * l1, d.z * 0.5));
  return {e, h: s.clone().add(d)};
};
export type R3 = {x: number; z: number; y: number; sq: number; crouch: number; lean: number; hR: [number, number, number]; hL: [number, number, number]; expr: Expr; blink: number; s?: number; noShadow?: boolean};
export const Kid3D: React.FC<{R: R3}> = ({R}) => {
  const sq = R.sq, sx = 1 / Math.sqrt(sq), cr = R.crouch * 0.12;
  const hip = 0.42 * sq - cr, sh = hip + 0.36 * sq;
  const shR = new THREE.Vector3(0.24 * sx, sh, 0), shL = new THREE.Vector3(-0.24 * sx, sh, 0);
  const A = ik3(shR, shR.clone().add(new THREE.Vector3(...R.hR)), 0.2, 0.19, 1), B = ik3(shL, shL.clone().add(new THREE.Vector3(...R.hL)), 0.2, 0.19, -1);
  return (
    <group position={[R.x, R.y, R.z]} scale={R.s ?? 1}>
      {!R.noShadow && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}><circleGeometry args={[0.28, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.22} /></mesh>}
      {[-0.11, 0.11].map((lx, i) => (
        <group key={i}>
          <Limb a={new THREE.Vector3(lx * sx, hip, 0)} b={new THREE.Vector3(lx * sx * 1.1, 0.09, 0.02)} r={0.065} c="#111111" />
          <mesh position={[lx * 1.2, 0.05, 0.06]} scale={[1.1 / Math.sqrt(sx), 0.6, 1.5]} castShadow><sphereGeometry args={[0.08, 20, 12]} /><Toon c="#ffffff" /></mesh>
        </group>
      ))}
      <group position={[0, hip, 0]} scale={[sx, sq, sx]}>
        <mesh position={[0, 0.2, 0]} castShadow><capsuleGeometry args={[0.2, 0.18, 8, 20]} /><Toon c="#111111" /></mesh>
        {[-0.1, 0.1].map((vx, i) => <mesh key={i} position={[vx, 0.2, 0.17]} castShadow><boxGeometry args={[0.13, 0.3, 0.08]} /><Toon c="#FFCC00" /></mesh>)}
      </group>
      <mesh position={[R.lean * 0.4, sh + 0.08, 0]} castShadow><cylinderGeometry args={[0.06, 0.07, 0.16, 16]} /><Toon c={BLUE} /></mesh>
      {[[shR, A], [shL, B]].map(([s, P]: any, i) => (
        <group key={i}><Limb a={s} b={P.e} r={0.055} c="#111111" /><Limb a={P.e} b={P.h} r={0.05} c="#111111" />
          <mesh position={P.h} castShadow><sphereGeometry args={[0.065, 16, 12]} /><Toon c={BLUE} /></mesh></group>
      ))}
      <Billboard pos={[R.lean, sh + 0.42 + R.y * 0, 0.02]} r={0.33} expr={R.expr} blink={R.blink} />
    </group>
  );
};
const blinkK = (t: number, at: number[]) => { let k = 1; for (const b of at) { const u = t - b; if (u > 0 && u < 0.65) k = Math.min(k, u < 0.17 ? 1 - 0.85 * Math.sin((u / 0.17) * Math.PI / 2) : u < 0.29 ? 0.15 : 0.15 + 0.85 * Math.sin(((u - 0.29) / 0.36) * Math.PI / 2)); } return k; };
/** B-side of the split: peek from behind a column, duck, peek again, hop out, tap the jar on 'jars' (it wobbles), point on 'this' */
export const rig3At = (t: number, jars: number, thisT: number): R3 => {
  const out = hop(t, 1.35, 1.85, 0.3);
  const peekLean = sk(t, [[0, 0], [0.2, 0.32, 0.5, 11], [0.7, -0.05, 0.6, 20], [1.0, 0.4, 0.45, 10], [1.35, 0, 0.6, 12]]);
  const x = lerp(-1.75, -1.0, out.x), z = lerp(0.85, 0.55, out.x);
  const land = imp(t, 1.85, -0.18, 0.3, 16), antic = -0.12 * Math.exp(-((t - 1.28) ** 2) / 0.003);
  const tap = jars + 0.0 - 0.18;
  const reach = ek(t, 0, [[tap - 0.25, tap, 1], [tap + 0.15, tap + 0.45, 0.35], [thisT - 0.2, thisT + 0.15, 1.2]]);
  const tapBob = imp(t, tap, 0.05, 0.3, 30) + imp(t, tap + 0.14, 0.04, 0.3, 30);
  const hR: [number, number, number] = reach > 1.05 ? [0.36, 0.3, 0.12] : [lerp(0.05, 0.42, Math.min(1, reach)), lerp(-0.34, -0.02, Math.min(1, reach)) + tapBob, 0.15 * reach];
  const surprised = t > 0.7 && t < 1.0, happyT = t > thisT;
  return {x: x + (t < 1.35 ? peekLean * 0.55 : 0), z, y: out.y * 1 + 0, sq: 1 + out.stretch * 2.5 + land + antic, crouch: t < 1.35 ? 0.25 + 0.2 * Math.sin(Math.min(1, t) * 3) : Math.max(0, -land * 3),
    lean: t < 1.35 ? peekLean * 0.45 : 0, hR, hL: [-0.08, -0.34, 0.05], expr: surprised ? 'surprised' : happyT ? 'proud' : t < 1.35 ? 'curious' : 'happy', blink: blinkK(t, [0.5, 1.9, 3.6])};
};
const Cam: React.FC<{t: number}> = ({t}) => {
  const {camera} = useThree(); const p = inOutSine(seg(t, 0, 7));
  const ang = -0.22 + p * 0.3; camera.position.set(Math.sin(ang) * 5.6, 1.45, Math.cos(ang) * 5.6); camera.lookAt(-0.35, 0.85, 0); return null;
};
export const TempleKid: React.FC<{t: number; w: number; h: number; jars: number; thisT: number}> = ({t, w, h, jars, thisT}) => {
  const A = useA();
  const mat = useMemo(() => { if (!A) return null; return (rx: number, ry: number) => { const [d, n] = A.tex.map((x) => { const c = x.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; }); return <meshStandardMaterial map={d} normalMap={n} color="#f2dcb4" roughness={1} />; }; }, [A]);
  if (!A || !mat) return null;
  const R = rig3At(t, jars, thisT); const k = 1.25 / A.box.h;
  const wob = imp(t, jars - 0.18, 0.09, 0.22, 14) + imp(t, jars - 0.04, 0.05, 0.22, 14);
  return (
    <ThreeCanvas width={w} height={h} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 30, position: [0, 1.5, 5.6], near: 0.1, far: 50}}
      onCreated={({gl}) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.shadowMap.type = THREE.PCFSoftShadowMap; }}>
      <Cam t={t} />
      <color attach="background" args={['#3a2414']} /><fog attach="fog" args={['#3a2414', 7, 16]} />
      <hemisphereLight args={['#ffe9c8', '#6a4020', 0.9]} />
      <directionalLight position={[3, 6, 4]} intensity={2.4} color="#ffd6a0" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-2} />
      <pointLight position={[0, 2.2, 1.6]} intensity={5} distance={6} color="#ffae5c" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[24, 24]} />{mat(7, 7)}</mesh>
      <mesh position={[0, 2.6, -3.2]} receiveShadow><boxGeometry args={[12, 5.2, 0.4]} />{mat(4, 2)}</mesh>
      {[[-1.75, 0.35], [2.2, -1.4], [-2.9, -1.6]].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, 1.6, cz]} castShadow receiveShadow><cylinderGeometry args={[0.3, 0.34, 3.2, 32]} />{mat(2, 3)}</mesh>
      ))}
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow><boxGeometry args={[1.5, 0.34, 1.3]} />{mat(1, 0.3)}</mesh>
      <group position={[0, 0.34, 0]} rotation={[0, 0, wob]}>
        <group scale={k} rotation={[0, 0.4, 0]}><primitive object={A.obj} position={[-A.box.cx, -A.box.minY, -A.box.cz]} /></group>
      </group>
      <Kid3D R={R} />
    </ThreeCanvas>
  );
};
/** transparent still of the real jar scan, used as the 2D cut-out jar in approach A */
export const JarOnly: React.FC = () => {
  const A = useA(); if (!A) return null; const k = 2.0 / A.box.h;
  return (
    <ThreeCanvas width={600} height={900} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}} camera={{fov: 25, position: [0, 1.0, 5.2], near: 0.1, far: 30}}
      onCreated={({gl, camera}) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.setClearColor(0x000000, 0); camera.lookAt(0, 1.0, 0); }}>
      <hemisphereLight args={['#ffe9c8', '#6a4020', 1.1]} /><directionalLight position={[3, 5, 4]} intensity={2.6} color="#ffd6a0" /><directionalLight position={[-3, 2, -2]} intensity={1.0} color="#8fd0ff" />
      <group scale={k} rotation={[0, 0.4, 0]}><primitive object={A.obj} position={[-A.box.cx, -A.box.minY, -A.box.cz]} /></group>
    </ThreeCanvas>
  );
};

// ---------------- v2 (round 5): 3D staging is the main approach ----------------
export const PXU = 330; // px per world unit in the screen-space overlay
/** px -> overlay world coordinates (x from the left edge, y of the feet line from the top edge) */
export const ow = (px: number, py: number) => ({x: (px - 540) / PXU, y: (1920 - py) / PXU});
/** Kid3D over a 2D backdrop (Giza video, painting): transparent canvas, a near-orthographic camera so the 3D body sits 1:1 on the plate */
export const KidOverlay: React.FC<{R: R3 | null}> = ({R}) => {
  if (!R) return null;
  const cy = 960 / PXU, d = cy / Math.tan((10 * Math.PI) / 180);
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920}}><ThreeCanvas width={1080} height={1920} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}} camera={{fov: 20, position: [0, cy, d], near: 1, far: 80}}
      onCreated={({gl, camera}) => { gl.toneMapping = THREE.NoToneMapping; gl.setClearColor(0x000000, 0); camera.lookAt(0, cy, 0); }}>
      <hemisphereLight args={['#ffffff', '#c9b79a', 1.5]} /><directionalLight position={[2, 5, 8]} intensity={1.6} />
      <mesh position={[R.x, R.y + 0.012, R.z - 0.05]} scale={[(R.s ?? 1) * (1 + R.crouch * 0.15), (R.s ?? 1) * 0.2, 1]}><circleGeometry args={[0.32, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.2} toneMapped={false} /></mesh>
      <Kid3D R={{...R, noShadow: true}} />
    </ThreeCanvas></div>
  );
};
export const blink3 = blinkK;
type TempleMode = 'coffin' | 'jar';
/** the temple set (CC0 sandstone + CC0 CMA scan), portrait framing; mode 'coffin' puts the coffin cut-out on the floor, 'jar' the canopic jar on its plinth */
export const TempleScene: React.FC<{t: number; dur: number; mode: TempleMode; R: R3 | null; wobble?: number; rise?: number}> = ({t, dur, mode, R, wobble = 0, rise = 0}) => {
  const A = useA();
  const mat = useMemo(() => { if (!A) return null; return (rx: number, ry: number) => { const [d, n] = A.tex.map((x) => { const c = x.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; }); return <meshStandardMaterial map={d} normalMap={n} color="#f2dcb4" roughness={1} />; }; }, [A]);
  if (!A || !mat) return null;
  const k = 1.25 / A.box.h; const p = inOutSine(seg(t, 0, dur)); const ang = mode === 'jar' ? -0.16 + p * 0.3 : 0.2 - p * 0.28;
  const cols: [number, number][] = mode === 'jar' ? [[-0.75, 0.3], [1.9, -1.4], [-2.6, -1.2]] : [[1.6, -0.9], [-2.2, -1.3], [2.8, -2.0]];
  const aspect = (A.coffin.image as any).width / (A.coffin.image as any).height, ch = 1.55;
  return (
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 50, position: [0, 1.5, 6], near: 0.1, far: 50}}
      onCreated={({gl}) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.shadowMap.type = THREE.PCFSoftShadowMap; }}>
      <Cam2 ang={ang} />
      <color attach="background" args={['#3a2414']} /><fog attach="fog" args={['#3a2414', 7, 16]} />
      <hemisphereLight args={['#ffe9c8', '#6a4020', 0.9]} />
      <directionalLight position={[3, 6, 4]} intensity={2.4} color="#ffd6a0" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-2} />
      <pointLight position={[0, 2.2, 1.6]} intensity={5} distance={6} color="#ffae5c" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[24, 24]} />{mat(7, 7)}</mesh>
      <mesh position={[0, 2.6, -3.2]} receiveShadow><boxGeometry args={[12, 5.2, 0.4]} />{mat(4, 2)}</mesh>
      {cols.map(([cx, cz], i) => (<mesh key={i} position={[cx, 1.6, cz]} castShadow receiveShadow><cylinderGeometry args={[0.3, 0.34, 3.2, 32]} />{mat(2, 3)}</mesh>))}
      {mode === 'jar' && (<>
        <mesh position={[0.5, 0.17, 0]} castShadow receiveShadow><boxGeometry args={[1.5, 0.34, 1.3]} />{mat(1, 0.3)}</mesh>
        <group position={[0.5, 0.34, 0]} rotation={[0, 0, wobble]}><group scale={k} rotation={[0, 0.4, 0]}><primitive object={A.obj} position={[-A.box.cx, -A.box.minY, -A.box.cz]} /></group></group>
      </>)}
      {mode === 'coffin' && (
        <mesh position={[0.45, ch / 2 - 1.9 * rise, -0.35]} castShadow><planeGeometry args={[ch * aspect, ch]} /><meshStandardMaterial map={A.coffin} transparent alphaTest={0.4} roughness={0.9} side={THREE.DoubleSide} /></mesh>
      )}
      {R && <Kid3D R={R} />}
    </ThreeCanvas>
  );
};
const Cam2: React.FC<{ang: number}> = ({ang}) => {
  const {camera} = useThree(); camera.position.set(Math.sin(ang) * 6, 1.5, Math.cos(ang) * 6); camera.lookAt(0, 0.95, 0); return null;
};
