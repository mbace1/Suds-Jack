// THE LINES BETWEEN THEM. Lie back and rest your eyes somewhere in the sky, and the
// figure people have always drawn there comes up faintly, with its name; look away and
// it goes. And now and then, on any dark night, something falls.
import * as THREE from 'three';
import { figures, over, overV } from './heaven.js?v=1';
const { uniform, attribute, varying, cameraPosition, vec2, vec3, cross, normalize, mix, abs, smoothstep, texture, uv, float } = THREE.TSL;
export function createFigures({ scene, R = 1200 }) {
  const { lines, names } = figures(), g = new THREE.BufferGeometry(), A = [], B = [], K = [], I = [], mid = names.map(() => new THREE.Vector3()), low = names.map(() => []);
  lines.forEach(({ k, a, b }, i) => { mid[k].add(a).add(b); low[k].push(a, b); for (const [u, v] of [[0, -1], [1, -1], [1, 1], [0, 1]]) { A.push(a.x, a.y, a.z); B.push(b.x, b.y, b.z); K.push(k, u, v); } const o = i * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  for (const m of mid) m.normalize();
  const wide = mid.map((m, i) => Math.max(...low[i].map(p => p.angleTo(m))));
  g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aTo', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const air = o => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...o }), which = uniform(-1), show = uniform(0);
  const flat = (m, name, order) => { m.name = name; m.frustumCulled = false; m.renderOrder = order; m.raycast = () => {}; m.visible = false; m.userData.noMirror = true; scene.add(m); return m; };
  const lm = air(); { const k = attribute('aK', 'vec3'), a = over(attribute('position', 'vec3')), b = over(attribute('aTo', 'vec3')), side = cross(normalize(b.sub(a)), a).mul(k.z).mul(0.0022), gap = float(0.011).div(b.sub(a).length()).min(0.3), at = mix(a, b, mix(gap, gap.oneMinus(), k.y)).add(side), mine = abs(k.x.sub(which)).lessThan(0.5);
    lm.positionNode = mine.select(at.mul(R).add(cameraPosition), cameraPosition); const f = varying(vec2(k.z, smoothstep(0.02, 0.12, at.y))); lm.colorNode = vec3(0.34, 0.50, 0.66).mul(smoothstep(1, 0.1, abs(f.x))).mul(f.y).mul(show).mul(0.62); }
  const web = flat(new THREE.Mesh(g, lm), 'lines', -8);
  // the name, under the figure
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 128; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv), nm = air(); nm.colorNode = vec3(0.62, 0.78, 0.92).mul(texture(tex).r).mul(show).mul(0.75);
  const tag = flat(new THREE.Mesh(new THREE.PlaneGeometry(0.30 * R, 0.05 * R), nm), 'its name', -8);
  function write([la, en]) { c.fillStyle = '#000'; c.fillRect(0, 0, 768, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 46px ui-monospace, Menlo, monospace'; c.fillText(la.toUpperCase().split('').join('\u200a'), 384, en === la ? 64 : 42); if (en !== la) { c.fillStyle = '#9a9a9a'; c.font = '34px ui-monospace, Menlo, monospace'; c.fillText(en.toLowerCase(), 384, 94); } tex.needsUpdate = true; }
  // something falling
  const from = uniform(new THREE.Vector3(0, 1, 0)), along = uniform(new THREE.Vector3(1, 0, 0)), far = uniform(0), hot = uniform(0), fm = air();
  { const q = uv(), p = from.add(along.mul(far.sub(q.x.oneMinus().mul(0.16)))).normalize(), side = normalize(cross(along, p)).mul(q.y.sub(0.5)).mul(0.0052); fm.positionNode = p.add(side).mul(R * 0.98).add(cameraPosition); fm.colorNode = mix(vec3(0.45, 0.75, 1.0), vec3(1.5, 1.4, 1.2), q.x.pow(6)).mul(smoothstep(0.5, 0, abs(q.y.sub(0.5)))).mul(q.x.pow(2.5)).mul(smoothstep(1, 0.985, q.x)).mul(hot); }
  const fall = flat(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 1), fm), 'falling', -7);
  let k = -1, wait = 0, want = -1, v = 0, next = 14, t = -1, span = 1, fell = 0; const w = new THREE.Vector3(), eye = new THREE.Vector3();
  function pick(look) { let best = -1, top = -0.33; for (let i = 0; i < mid.length; i++) { overV(mid[i], w); if (w.y < 0.12) continue; const d = wide[i] * 0.45 - w.angleTo(look) + (i === k ? 0.05 : 0);      // the great ones first
      if (d > top) { top = d; best = i; } } return best; }
  function drop(look) { const a = look && look.y > 0.35 ? w.copy(look) : w.set(Math.random() - 0.5, 0.6, -0.6); a.x += (Math.random() - 0.5) * 0.7; a.z += (Math.random() - 0.5) * 0.7; a.y = Math.max(a.y, 0.4); from.value.copy(a.normalize()); along.value.set(Math.random() - 0.5, -0.25 - Math.random() * 0.4, Math.random() - 0.5).projectOnPlane(from.value).normalize(); t = 0; span = 0.45 + Math.random() * 0.5; fell++; }
  return { mesh: web, tag, fall, drop, names, mid, overV, state: () => ({ name: k < 0 ? null : names[k][0], v, fell, falling: t >= 0 }),
    update(dt, { eye: cam, look, dark, lying }) {
      want = lying && dark > 0.6 ? pick(look) : -1;
      if (want !== k) { wait += dt; if (v > 0) v = Math.max(0, v - dt / 0.9); else if (want < 0 || wait > 1.1) { k = want; wait = 0; if (k >= 0) { which.value = k; write(names[k]); cam.getWorldQuaternion(tag.quaternion); } } } else { wait = 0; if (k >= 0) v = Math.min(1, v + dt / 1.8); }
      show.value = v * v * (3 - 2 * v); web.visible = tag.visible = v > 0;
      if (tag.visible) { cam.getWorldPosition(eye); let y = 9; for (const p of low[k]) y = Math.min(y, overV(p, w).y); overV(mid[k], w); const s = Math.hypot(w.x, w.z) || 1, e = Math.max(0.10, Math.asin(Math.max(-1, Math.min(1, y))) - 0.055); w.set(w.x / s * Math.cos(e), Math.sin(e), w.z / s * Math.cos(e)); tag.position.copy(w).multiplyScalar(R).add(eye); }
      if (dark > 0.7) { if (t < 0 && (next -= dt) < 0) { next = 25 + Math.random() * 50; drop(look); } }
      if (t >= 0) { t += dt; const q = t / span; far.value = q * span * 0.62; hot.value = Math.sin(Math.min(1, q) * Math.PI) * 1.5 * dark; if (q >= 1) t = -1; } fall.visible = t >= 0;
    } };
}
