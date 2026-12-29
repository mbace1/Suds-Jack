// TRAVEL — from the cove to a place and home again without taking the headset
// off. A session belongs to one renderer, so the cove lends its own: the place
// is built into it behind a dark room with the card in it, and the cove keeps
// everything it had, to come back to. On a flat page a card is just a link.
import * as THREE from 'three';
import { picture } from './cards.js?v=4';
import { GUESTS, createGuest } from './guest.js?v=1';
// each place's main.js, by the version its own page asks for
export const MAIN = { wood: 9, cave: 11, ridge: 10, lake: 9, dunes: 6, ice: 1 };

// a dark that closes round the eyes; it does not care what shape they are
function veil(camera) {
  const u = THREE.TSL.uniform(0), m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  m.colorNode = THREE.TSL.vec3(0.004, 0.004, 0.005); m.opacityNode = u;
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), m); s.renderOrder = 2000; s.frustumCulled = false; s.visible = false; camera.add(s);
  return { get v() { return u.value; }, set v(k) { u.value = k; s.visible = k > 0.001; } };
}

// home: { camera, away(gone), base() }. away(true) hushes the cove, away(false)
// wakes it. base() is the real room's own reference space.
export function createTravel({ renderer, eye, home, places = '' }) {
  const xr = renderer.xr, dark = veil(home.camera), hands = [0, 1].map(i => xr.getController(i)), hush = [];
  for (const c of hands) { c.addEventListener('connected', e => { c.userData.src = e.data; }); c.addEventListener('disconnected', () => { c.userData.src = null; }); }
  const keep = () => ({ toneMapping: renderer.toneMapping, toneMappingExposure: renderer.toneMappingExposure, shadow: { enabled: renderer.shadowMap.enabled, type: renderer.shadowMap.type } });
  const put = s => { renderer.toneMapping = s.toneMapping; renderer.toneMappingExposure = s.toneMappingExposure; Object.assign(renderer.shadowMap, s.shadow); };
  let at = 'home', going = null, place = null, coveKept = null, visit = 0, k = 0, last = 0, failed = null, soon = null, slow = true;

  // ── the dark room ── the card you picked, hanging where you were looking
  const room = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, 0.05, 30), show = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })), uShow = THREE.TSL.uniform(0);
  room.background = new THREE.Color(0x010102); room.add(cam, show); let shown = 0, load = 0, hung = false; const pics = {};
  { const n = 160, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const a = i * 2.399, y = -1 + 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), d = 4 + (i * 7 % 5); p.set([Math.cos(a) * r * d, 1.2 + y * d, Math.sin(a) * r * d], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.PointsMaterial({ color: 0x8a7f6c, size: 1, sizeAttenuation: false, transparent: true, opacity: 0.5 }); room.add(new THREE.Points(g, m)); }
  function hang(frame) {
    const p = frame?.getViewerPose?.(home.base())?.transform; if (!p) return;
    const q = new THREE.Quaternion().copy(p.orientation), f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); f.y = 0; if (f.lengthSq() < 0.01) f.set(0, 0, -1); f.normalize();
    show.position.copy(p.position).addScaledVector(f, 1.25); show.position.y -= 0.08; show.lookAt(p.position.x, show.position.y, p.position.z); hung = true;
  }
  function roomFor(name) {
    pics[name] ??= picture(THREE, name, name === 'cove' ? 'GOING BACK' : 'ON THE WAY'); const m = show.material; m.colorNode = THREE.TSL.texture(pics[name]).rgb.mul(uShow); m.needsUpdate = true; shown = load = 0; hung = false;
    xr.setReferenceSpace(null); xr.setReferenceSpace(home.base());
  }

  // ── building one ── main.js runs again for every visit; its parts are kept by
  // the browser and make themselves afresh
  async function build(name) {
    if (place?.name === name) return place;
    if (place) { place.dispose(); place = null; }
    if (GUESTS[name]) { const g = await createGuest({ name, session: xr.getSession(), leave: () => go('cove'), progress: v => { load = v * 0.9; } }); g.name = name; g.kept = keep(); return place = g; }
    let made = null;
    window.__tripHost = { turned: home.turned?.() ?? null, renderer, eye, hands, go, progress: v => { load = v; }, built: p => { made = p; } };
    try { await import(new URL(`${places}${name}/js/main.js?v=${MAIN[name]}${visit++ ? '&visit=' + visit : ''}`, document.baseURI).href); }
    finally { delete window.__tripHost; }
    if (!made) throw new Error(name + ' did not open');
    made.name = name; made.kept = keep(); return place = made;
  }
  function wake(name) {
    if (name === 'cove') { if (place?.guest) { const g = place; place = null; setTimeout(g.dispose, 1500); } put(coveKept); for (const o of hush.splice(0)) o.visible = true; at = 'home'; k = 1; slow = true; home.away(false); }
    else { put(place.kept); at = 'place'; Promise.resolve(place.begin(home.base())).catch(e => { failed = String(e.stack || e); console.warn('travel', name, e); go('cove'); }); }
    eye?.settle();
  }
  async function go(name) {
    if (going || !xr.isPresenting) return false;
    going = name; if (name !== 'cove') failed = null; if (place?.guest && at === 'place') place.takeBack(); return true;
  }
  async function cross() {                         // dark now: swap what is behind it
    const name = going;
    if (at === 'home') { coveKept = keep(); for (const c of hands) for (const o of c.children) if (o.visible) { hush.push(o); o.visible = false; } home.away(true); }
    else if (at === 'place') { place.kept = keep(); place.end(); }
    at = 'room'; put(coveKept); roomFor(name);
    try { if (name !== 'cove') { await new Promise(r => setTimeout(r, 450)); await build(name); } }
    catch (e) { failed = String(e.stack || e); console.error('travel', name, e); going = 'cove'; }
    load = 1;
    await new Promise(r => setTimeout(r, name === 'cove' ? 350 : 60));
    if (!xr.isPresenting) return;
    const to = going; going = null; wake(to);
  }
  // Taken off while away: the page behind the headset is the cove's, so go to
  // the page of the place you were in.
  xr.addEventListener('sessionend', () => { if (at === 'place' && place) location.href = place.page ?? new URL(`${places}${place.name}/`, document.baseURI).href; else if (at === 'room') { at = 'home'; going = null; put(coveKept); for (const o of hush.splice(0)) o.visible = true; dark.v = 0; home.away(false); } });

  return {
    // you are about to be somewhere else: close the eyes for it
    blink(fn) { soon = fn; },
    go, dark, get at() { return at === 'place' ? place.name : at; }, get place() { return place; }, get failed() { return failed; }, get load() { return load; },
    // Called first in the cove's own frame. True: this frame was somebody else's.
    frame(now, frame) {
      const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
      if (at === 'home') {
        if (k === 0) slow = false;
        k = Math.min(1, Math.max(0, k + (going ? dt / 0.35 : soon ? dt / 0.08 : -dt / (slow ? 0.8 : 0.22)))); dark.v = k * k * (3 - 2 * k);
        if (soon && k === 1) { const f = soon; soon = null; f(); }
        if (going && k === 1 && !cross.on) { cross.on = true; cross().finally(() => { cross.on = false; }); }
        return at !== 'home';
      }
      if (at === 'room') {
        if (!hung) hang(frame);
        shown += ((hung ? 0.28 + 0.62 * load : 0) - shown) * Math.min(1, dt * 3); uShow.value = shown;
        const was = xr.enabled; xr.enabled = true; renderer.render(room, cam); xr.enabled = was; return true;
      }
      if (place.guest) { if (!place.lent) renderer.render(room, cam); } else place.loop(now, frame, dt);
      if (going && !cross.on && place.gone(dt)) { cross.on = true; cross().finally(() => { cross.on = false; }); }
      return true;
    },
  };
}
