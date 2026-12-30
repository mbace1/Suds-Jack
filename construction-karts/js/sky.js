// Above, around and underneath: paper sky, cotton clouds on strings, the sun,
// and the table the whole thing stands on.
import { THREE, U, M as MAT, paper, Batch, S, xf, lin, mulberry } from './gfx.js?v=5';
import { lightAt, THEMES } from './themes.js?v=5';
import { rope } from './world.js?v=5';

const DOME = `uniform vec3 uZen,uHor,uSun,uDir; uniform float uNight,uTime; varying vec3 vD;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); float b=floor(pow(y,.62)*13.+h21(floor(vec2(atan(d.z,d.x)*40.,1.)))*.0)/13.; vec3 c=mix(uHor,uZen,smoothstep(0.,.85,mix(pow(y,.62),b,.55)));
 float s=max(dot(d,uDir),0.); c+=uSun*(pow(s,900.)*mix(9.,1.6,uNight)+smoothstep(.9975,.998,s)*mix(2.5,1.4,uNight)+pow(s,18.)*mix(.22,.10,uNight)+pow(s,4.)*mix(.10,.04,uNight));
 if(uNight>.01){ vec2 q=vec2(atan(d.z,d.x)*40.,d.y*70.); vec2 i=floor(q); float r=h21(i); vec2 f=fract(q)-.5; float st=step(.95,r)*smoothstep(.13,.05,length(f*vec2(1.,1.))-(r-.93)*1.2); c+=vec3(1.,.93,.75)*st*uNight*smoothstep(.08,.3,d.y)*(.7+.3*sin(uTime*2.+r*90.)); }
 gl_FragColor=vec4(c,1.); }`;
export function buildSky(W, renderer, T) {
  const group = new THREE.Group(), u = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3() }, uNight: { value: 0 }, uTime: U.uTime };
  const mk = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: DOME });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), mk()); dome.frustumCulled = false; dome.renderOrder = -10; group.add(dome);
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 20, far: 340 }); group.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(); group.add(hemi);

  const fd = W.fd, B = new Batch(400), rnd = mulberry(77), w = fd.x1 - fd.x0, h = fd.z1 - fd.z0, cx = (fd.x0 + fd.x1) / 2, cz = (fd.z0 + fd.z1) / 2, y0 = fd.base;
  const clouds = new Batch(600); const nC = T.closed ? 16 : 40;
  for (let n = 0; n < nC; n++) { const x = fd.x0 - 40 + rnd() * (w + 80), z = fd.z0 - 40 + rnd() * (h + 80), y = 62 + rnd() * 40, s = 7 + rnd() * 9, th = THEMES[fd.theme(x, z)]; for (let k = 0; k < 6; k++) clouds.geo(S.ball(), xf(x + (k - 2.5) * s * 0.42, y + Math.sin(k * 1.9) * s * 0.12 + (k === 2 || k === 3 ? s * 0.2 : 0), z + Math.cos(k * 2.3) * s * 0.18, s * (0.62 + 0.4 * rnd()), s * (0.5 + 0.25 * rnd()), s * 0.62), th.cloud, MAT.FELT, 0.12); for (const e of [-1, 1]) rope(clouds, [x + e * s * 0.6, y, z], [x + e * s * 0.6, y + 220, z], 0.07, '#f5ead0'); }
  // the table and what was left on it
  const P = (x, z) => [x, y0, z], big = 2600;
  B.quad([cx - big, y0 - 0.1, cz - big], [cx - big, y0 - 0.1, cz + big], [cx + big, y0 - 0.1, cz + big], [cx + big, y0 - 0.1, cz - big], T.theme === 3 ? '#4a3b3a' : '#c08d58', MAT.WOOD);
  { // pencil, tape, ruler, mug: the size of things tells you how small you are
    const pen = (x, z, a, c) => { const L = 190, t = Math.cos(a), s = Math.sin(a), p = (u, y = y0 + 9) => [x + t * u, y, z + s * u]; rope(B, p(0), p(L), 9, c, MAT.CARD, 0, 6); rope(B, p(-9), p(0), 9.3, '#d8d8d8', MAT.PLAIN, 0, 12); rope(B, p(-24), p(-9), 9, '#ff8f9a', MAT.FELT, 0, 12); const g = new THREE.ConeGeometry(9, 30, 6); g.translate(0, 15, 0); B.geo(g, new THREE.Matrix4().compose(new THREE.Vector3(...p(L)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(t, 0, s)), new THREE.Vector3(1, 1, 1)), '#ecc48f', MAT.WOOD); };
    pen(fd.x0 - 60, fd.z0 - 70, 0.12, '#ffc21f'); pen(fd.x1 + 30, fd.z1 - 40, 2.4, '#e8483a');
    const tape = new THREE.TorusGeometry(34, 13, 4, 28); tape.rotateX(Math.PI / 2); tape.rotateY(0); B.geo(tape, xf(fd.x1 + 80, y0 + 10, cz - 40, 1), '#e8c98e', MAT.CARD); B.geo(S.cyl(28), xf(fd.x0 - 95, y0, cz + 60, 84, 96, 84), '#e9573f', MAT.CARD); B.geo(S.cyl(28), xf(fd.x0 - 95, y0 + 95.5, cz + 60, 76, 1, 76), '#4a2a18', MAT.PLAIN);
    const han = new THREE.TorusGeometry(24, 6, 8, 16, Math.PI); han.rotateZ(-Math.PI / 2); B.geo(han, xf(fd.x0 - 54, y0 + 48, cz + 60, 1), '#e9573f', MAT.CARD);
    B.geo(S.box(), xf(cx + 20, y0, fd.z1 + 46, 330, 3, 34, -0.05), '#f3dc8a', MAT.WOOD); for (let i = 0; i < 40; i++) B.geo(S.box(), xf(cx - 140 + i * 8 + 0.4, y0 + 2.6, fd.z1 + 34 - (i - 20) * -0.4, 1, 0.8, i % 5 ? 7 : 13, -0.05), '#3b342e', MAT.PLAIN);
  }
  const mt = paper({ key: 'table', frag: `if(vAux.x>3.5&&vWN.y>.9){ vec2 lo=vec2(${(cx - w / 2 - 44).toFixed(1)},${(cz - h / 2 - 44).toFixed(1)}), hi=vec2(${(cx + w / 2 + 44).toFixed(1)},${(cz + h / 2 + 44).toFixed(1)}); vec2 a=step(lo,vW.xz)*step(vW.xz,hi); if(a.x*a.y>.5&&vW.y<${(y0 + 0.5).toFixed(1)}){ vec2 g=abs(fract(vW.xz/10.)-.5)*10.; vec2 G2=abs(fract(vW.xz/50.)-.5)*50.; float l=1.-smoothstep(.1,.4,5.-max(g.x,g.y)); float L=1.-smoothstep(.2,.7,25.-max(G2.x,G2.y)); diffuseColor.rgb=mix(vec3(.028,.18,.15),vec3(.55,.8,.62),l*.22+L*.4)*(.9+.2*d); } }` });
  const tableG = B.build(mt, { cast: true }), cloudG = clouds.build(paper(), { cast: false, receive: false }); group.add(tableG, cloudG); group.updateMatrixWorld(true);

  const pm = new THREE.PMREMGenerator(renderer), envs = [], envFor = (th) => { if (envs[th]) return envs[th]; const L = lightAt(th), s = new THREE.Scene(), d = new THREE.Mesh(dome.geometry, new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uG: { value: new THREE.Color(THEMES[th].tops[0]).multiplyScalar(0.6) }, uZen: { value: new THREE.Color(L.zenith) }, uHor: { value: new THREE.Color(L.horizon) }, uSun: { value: new THREE.Color(L.sun) }, uDir: { value: new THREE.Vector3(...L.sunDir).normalize() } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uG,uZen,uHor,uSun,uDir; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=d.y>0.?mix(uHor,uZen,smoothstep(0.,.7,d.y)):mix(uHor*.7,uG,smoothstep(0.,-.25,d.y)); c+=uSun*(pow(max(dot(d,uDir),0.),60.)*7.+pow(max(dot(d,vec3(-uDir.x,uDir.y*.6,-uDir.z)),0.),30.)*.9); c+=vec3(1.)*smoothstep(.86,.9,d.y)*.7; gl_FragColor=vec4(c,1.); }' })); s.add(d); envs[th] = pm.fromScene(s, 0.02).texture; return envs[th]; };
  const _c = new THREE.Color(), snap = new THREE.Vector3(), right = new THREE.Vector3(), upv = new THREE.Vector3(), fwd = new THREE.Vector3();
  const K = { group, sun, u, light: null,
    set(scene, q) { const L = K.light = lightAt(q); u.uZen.value.set(L.zenith); u.uHor.value.set(L.horizon); u.uSun.value.set(L.sun); u.uDir.value.set(...L.sunDir).normalize(); u.uNight.value = Math.max(0, q - 2); sun.color.set(L.sun); sun.intensity = L.sunI; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; scene.environment = envFor(Math.round(q)); scene.environmentIntensity = L.env; if (!scene.fog) scene.fog = new THREE.Fog('#fff', 100, 500); scene.fog.color.set(L.haze); scene.fog.near = L.fog[0]; scene.fog.far = L.fog[1]; U.uLampK.value = L.lamp * 2.4; U.uWet.value = L.wet; },
    follow(x, y, z, hx, hz) { // keep the shadow map on what the camera sees, moved in whole texels
      const D = u.uDir.value, s = 124 / sun.shadow.mapSize.x; snap.set(x + hx * 34, y, z + hz * 34); fwd.copy(D).negate(); right.crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(); upv.crossVectors(right, fwd); const a = Math.round(snap.dot(right) / s) * s, b = Math.round(snap.dot(upv) / s) * s, c = snap.dot(fwd); snap.set(0, 0, 0).addScaledVector(right, a).addScaledVector(upv, b).addScaledVector(fwd, c); sun.target.position.copy(snap); sun.position.copy(snap).addScaledVector(D, 160); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); },
    tick(t) { cloudG.position.x = Math.sin(t * 0.02) * 9; cloudG.position.y = Math.sin(t * 0.3) * 0.8; cloudG.updateMatrixWorld(true); },
    dispose() { group.traverse((m) => m.geometry?.dispose()); envs.forEach((e) => e?.dispose()); pm.dispose(); sun.shadow.map?.dispose(); },
  };
  return K;
}
