// Temple stage: CC0 Poly Haven sandstone PBR textures on our own simple geometry (floor, back wall, columns, plinth),
// holding a real museum scan (Cleveland Museum of Art, CC0, Draco GLB). HDRI light (Poly Haven studio_small_09), soft shadows.
import React, {useEffect, useMemo, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {continueRender, delayRender, staticFile, useVideoConfig} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {inOutCubic, inOutSine, seg, outBack} from './lib';

let hdrCache: THREE.DataTexture | null = null;
let glbCache: Record<string, THREE.Object3D> = {};
let texCache: THREE.Texture[] | null = null;
// bounding box measured once at load, before the object is ever parented (measuring later would include the parent's scale)
const boxCache: Record<string, {minY: number; cx: number; cz: number; h: number}> = {};
const useAssets = (glb: string) => {
  const [ready, setReady] = useState(!!(hdrCache && glbCache[glb] && texCache));
  const [h] = useState(() => (ready ? null : delayRender('temple assets')));
  useEffect(() => {
    if (ready) return;
    const tl = new THREE.TextureLoader();
    const load = (u: string) => new Promise<THREE.Texture>((res) => tl.load(staticFile(u), res));
    const draco = new DRACOLoader(); draco.setDecoderPath(staticFile('draco/'));
    const gl = new GLTFLoader(); gl.setDRACOLoader(draco);
    Promise.all([
      new Promise<THREE.DataTexture>((res) => new RGBELoader().load(staticFile('studio.hdr'), res)),
      new Promise<THREE.Object3D>((res, rej) => gl.load(staticFile(glb), (g) => res(g.scene), undefined, rej)),
      load('tex/large_sandstone_blocks_01-diff.jpg'), load('tex/large_sandstone_blocks_01-nor.jpg'), load('tex/large_sandstone_blocks_01-rough.jpg'),
    ]).then(([hdr, obj, d, n, r]) => {
      const bb = new THREE.Box3().setFromObject(obj); boxCache[glb] = {minY: bb.min.y, cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2, h: bb.max.y - bb.min.y};
      hdr.mapping = THREE.EquirectangularReflectionMapping; hdrCache = hdr; glbCache[glb] = obj;
      [d, n, r].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; });
      d.colorSpace = THREE.SRGBColorSpace; texCache = [d, n, r];
      obj.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = 1.1; } });
      setReady(true); if (h !== null) continueRender(h);
    }).catch((e) => { throw new Error('asset load failed ' + String(e)); });
  }, [ready, glb, h]);
  return ready ? {hdr: hdrCache!, obj: glbCache[glb], tex: texCache!} : null;
};
const Env: React.FC<{tex: THREE.DataTexture}> = ({tex}) => {
  const {gl, scene} = useThree();
  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const e = pm.fromEquirectangular(tex).texture; pm.dispose(); return e; }, [gl, tex]);
  scene.environment = env; scene.environmentIntensity = 0.5;
  return null;
};
const Cam: React.FC<{t: number}> = ({t}) => {
  const {camera} = useThree();
  const p = inOutSine(seg(t, 0, 6.5));
  const ang = -0.5 + p * 0.75, r = 8.8 - p * 1.6, y = 1.8 - p * 0.35;
  camera.position.set(Math.sin(ang) * r, y, Math.cos(ang) * r);
  camera.lookAt(0, 1.05, 0);
  return null;
};
export const Temple3D: React.FC<{glb: string; localFrame: number}> = ({glb, localFrame}) => {
  const {width, height} = useVideoConfig();
  const A = useAssets(glb);
  const t = localFrame / 60;
  const mat = useMemo(() => {
    if (!A) return null;
    const m = (rep: [number, number]) => {
      const [d, n, r] = A.tex.map((x) => { const c = x.clone(); c.repeat.set(rep[0], rep[1]); c.needsUpdate = true; return c; });
      return <meshStandardMaterial map={d} normalMap={n} roughnessMap={r} color="#f2dcb4" roughness={1} />;
    };
    return m;
  }, [A]);
  if (!A || !mat) return null;
  const pop = 0.001 + 0.999 * Math.min(1.06, outBack(seg(t, 0.35, 1.1), 2));
  const spin = -0.7 + inOutCubic(seg(t, 0.3, 6.5)) * 1.5;
  const bx = boxCache[glb]; const k = 1.55 / bx.h;
  return (
    <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}
      onCreated={({gl}) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0; gl.shadowMap.type = THREE.PCFSoftShadowMap; }}
      camera={{fov: 30, position: [0, 1.7, 7], near: 0.1, far: 60}}>
      <Env tex={A.hdr} />
      <Cam t={t} />
      <fog attach="fog" args={['#2a1a10', 9, 20]} />
      <hemisphereLight args={['#ffe9c8', '#6a4020', 0.35]} />
      <directionalLight position={[3.5, 6, 4]} intensity={2.7} color="#ffd6a0" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-radius={8} shadow-bias={-0.0004} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-3} />
      <directionalLight position={[-4, 2.5, -2]} intensity={1.2} color="#8fd0ff" />
      <pointLight position={[0, 2.3, 1.5]} intensity={6} distance={7} color="#ffae5c" />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} />{mat([8, 8])}</mesh>
      {/* back wall */}
      <mesh position={[0, 3, -4.2]} receiveShadow castShadow><boxGeometry args={[14, 6, 0.5]} />{mat([5, 2.2])}</mesh>
      {/* columns with capital + base */}
      {[-3.4, -1.9, 1.9, 3.4].map((x, i) => (
        <group key={i} position={[x, 0, -2.6]}>
          <mesh position={[0, 0.15, 0]} castShadow receiveShadow><boxGeometry args={[0.95, 0.3, 0.95]} />{mat([1, 0.3])}</mesh>
          <mesh position={[0, 2.35, 0]} castShadow receiveShadow><cylinderGeometry args={[0.36, 0.42, 4.1, 32]} />{mat([2, 3])}</mesh>
          <mesh position={[0, 4.55, 0]} castShadow receiveShadow><boxGeometry args={[1.1, 0.35, 1.1]} />{mat([1, 0.4])}</mesh>
        </group>
      ))}
      {/* lintel */}
      <mesh position={[0, 4.95, -2.6]} castShadow receiveShadow><boxGeometry args={[9.2, 0.5, 1.2]} />{mat([4, 0.4])}</mesh>
      {/* plinth: two steps */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow><boxGeometry args={[2.6, 0.32, 2.6]} />{mat([1.2, 0.3])}</mesh>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow><boxGeometry args={[1.8, 0.36, 1.8]} />{mat([0.9, 0.3])}</mesh>
      {/* the real scan */}
      <group position={[0, 0.68, 0]} scale={pop * k} rotation={[0, spin, 0]}>
        <primitive object={A.obj} position={[-bx.cx, -bx.minY, -bx.cz]} />
      </group>
    </ThreeCanvas>
  );
};
