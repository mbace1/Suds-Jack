// How you get about, and how you stay put. A headset, a thumb and a keyboard
// all end in the same walk(): the place's own field.js says where the ground and
// the solid things are, and nothing here has an opinion of its own.
// F.dry(x, z), if a place has it, says where a foot may go.
import * as THREE from 'three';
import { wand } from './wand.js?v=1';
import { createFlatPad } from './flatpad.js?v=1';
import { createLie, SKYWARD } from './lie.js?v=1';
let F = null;                              // the place we are in; createMove sets it
const { uniform, uv, smoothstep, max, float } = THREE.TSL;

const SEAT_EYE = 1.2, LIE_EYE = 0.5, STAND_EYE = 1.6, STRIDE = 0.66, SUBSTEP = 0.1;
// The cove's dials, in the cove's key. Read only: the slate there sets them.
const SPEEDS = [1.15, 1.9, 2.8], TURNS = [Math.PI / 6, Math.PI / 4, 0];
const pick = (list, i, d) => list[Number.isInteger(i) ? Math.min(list.length - 1, Math.max(0, i)) : d];
export function readComfort() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem('tokoTrip.comfort') || 'null') || {}; } catch (e) { /* the defaults */ }
  return { speed: pick(SPEEDS, s.speed, 1), turn: pick(TURNS, s.turn, 0), vig: s.vig !== 0, sound: s.sound !== 0 };
}

const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const inSolid = (x, z) => { for (const s of F.SOLIDS) if ((x - s.x) ** 2 + (z - s.z) ** 2 < (s.r - 0.001) ** 2) return true; return false; };
export const canStand = (x, z) => Math.hypot(x, z) <= F.WALK_R && !inSolid(x, z) && (!F.dry || F.dry(x, z));

// One move, in short steps so a slow frame cannot carry you through a trunk.
// Trunks push you round themselves and the edge of the wood slides you along.
const _w = { x: 0, z: 0 };
export function walk(x, z, dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / SUBSTEP));
  for (let i = 0; i < n; i++) {
    let nx = x + dx / n, nz = z + dz / n;
    for (let k = 0; k < 3; k++) {
      for (const s of F.SOLIDS) {
        const ox = nx - s.x, oz = nz - s.z, d = Math.hypot(ox, oz);
        if (d >= s.r) continue;
        if (d < 1e-4) { nx = x; nz = z; continue; }
        nx = s.x + ox / d * s.r; nz = s.z + oz / d * s.r;
      }
      const r = Math.hypot(nx, nz);
      if (r > F.WALK_R) { nx *= F.WALK_R / r; nz *= F.WALK_R / r; }
    }
    if (inSolid(nx, nz) && !inSolid(x, z)) break;      // wedged between two: stay
    if (F.dry && !F.dry(nx, nz) && F.dry(x, z)) {      // along the water's edge, not into it
      if (F.dry(nx, z) && !inSolid(nx, z)) nz = z; else if (F.dry(x, nz) && !inSolid(x, nz)) nx = x; else break;
    }
    x = nx; z = nz;
  }
  _w.x = x; _w.z = z;
  return _w;
}

// cards: things to point at; each has userData.go(). onTap(ray, at): a click
// or a trigger that was neither a card nor a place to stand; `at` is where the
// thrown line came down, in a headset.
export function createMove({ field, scene, camera, renderer, still = false, windowMode = false, onStep, onLook, onGesture, onTap, onDeck, asleep, hands: lent, signal, cards = [] }) {
  F = field;
  let comfort = readComfort();
  camera.rotation.order = 'YXZ';

  // ── the edges, and the blink ──
  // One quad hung a metre in front of the head, not a post pass. The edges
  // close while you glide or turn; the veil is the whole quad, for the moment
  // you are somewhere else.
  const uEdge = uniform(0), uVeil = uniform(0);
  const vigMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  vigMat.colorNode = THREE.TSL.vec3(0.012, 0.011, 0.01);
  vigMat.opacityNode = max(smoothstep(0.45, 1.25, uv().sub(0.5).mul(2).length()).mul(uEdge), float(uVeil));
  const vignette = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vigMat);
  vignette.position.z = -1; vignette.renderOrder = 999; vignette.frustumCulled = false; vignette.visible = false;
  vignette.name = 'comfort'; camera.add(vignette);
  // Fitted to the frustum in use: two eyes are not the same shape as each
  // other, and a guessed size can sit wholly outside the picture.
  function fit() {
    const xc = renderer.xr.isPresenting ? renderer.xr.getCamera().cameras : null, n = xc && xc.length ? xc.length : 1;
    let hw = 0, hh = 0;
    for (let i = 0; i < n; i++) {
      const e = (xc && xc.length ? xc[i] : camera).projectionMatrix.elements;
      if (!e[0] || !e[5]) continue;
      hw = Math.max(hw, (1 + Math.abs(e[8])) / e[0]); hh = Math.max(hh, (1 + Math.abs(e[9])) / e[5]);
    }
    vignette.scale.set((hw || 4) * 1.08, (hh || 4) * 1.08, 1);
    if (uVeil.value > 0.01) vignette.scale.multiplyScalar(3);
  }
  let edge = 0, kick = 0, pending = null, pendFrames = 0;
  const blink = (fn, frames = 0) => { pending = fn; pendFrames = frames; };
  let dimming = 0; const dim = dt => { dimming = Math.min(1, dimming + dt / 0.35); uVeil.value = Math.max(uVeil.value, dimming); return dimming === 1; };
  function comfortUpdate(dt, moving) {
    kick = Math.max(0, kick - dt);
    const want = comfort.vig && (moving || kick > 0) ? 1 : 0;
    edge += (want - edge) * Math.min(1, dt * (want ? 9 : 3.5));      // in fast, out slow
    uEdge.value = edge * (renderer.xr.isPresenting ? 0.8 : 0.3);
    const v = uVeil.value;
    if (pending) {
      uVeil.value = Math.min(1, v + dt * 11);
      if (uVeil.value >= 1 && --pendFrames <= 0) { const f = pending; pending = null; f(); }
    } else if (v > 0 && !dimming) uVeil.value = Math.max(0, v - dt * 3.2);
    vignette.visible = edge > 0.01 || uVeil.value > 0.001;
    if (vignette.visible) fit();
  }

  // ── footsteps ── by distance covered, so gliding, walking on real legs and
  // a slow frame all leave the same prints
  const last = { x: 0, z: 0 }; let side = 1, steps = 0;
  function prints(x, z) {
    const dx = x - last.x, dz = z - last.z, d = Math.hypot(dx, dz);
    if (d < STRIDE) return;
    const fx = dx / d, fz = dz / d; side = -side; steps++;
    const px = x - fz * 0.09 * side, pz = z + fx * 0.09 * side;
    last.x = x; last.z = z;
    onStep?.(px, pz, Math.atan2(-fx, -fz), side);
  }
  const land = (x, z) => { last.x = x; last.z = z; };

  // ── lying back ── F.lieAt, if a place has it, says where there is a sky to look at
  const lie = createLie(), spot = (x, z) => F.lieAt?.(x, z) ?? { x, z }; let down = false;

  // ═══ FLAT ═══ foot is where you stand; the eye rises as you leave the seat
  const foot = { x: 0, z: 0, y: 0 };
  const PITCH0 = 0.05;
  let yaw = 0, pitch = PITCH0, yawTo = 0, pitchTo = PITCH0, held = false, moved = 0;
  const keys = Object.create(null), touch = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, look = { id: null, x: 0, y: 0 };
  const pad = createFlatPad();
  const wake = () => { held = false; };
  function sit() {
    if (renderer.xr.isPresenting) return blink(recentre);
    wake(); blink(() => { down = false; foot.x = foot.z = foot.y = 0; land(0, 0); yaw = yawTo = 0; pitch = pitchTo = PITCH0; });
  }
  const eyeAt = (x, z) => down ? LIE_EYE : SEAT_EYE + (STAND_EYE - SEAT_EYE) * smooth(0.3, 1.5, Math.hypot(x, z));
  function place() {
    camera.position.set(foot.x, foot.y + eyeAt(foot.x, foot.z), foot.z);
    camera.rotation.set(pitch, yaw, 0);
  }
  const axis = (a, b, c, d) => (keys[a] || keys[b] ? 1 : 0) - (keys[c] || keys[d] ? 1 : 0);
  function flat(dt) {
    let f = axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown'), s = axis('KeyD', 'KeyD', 'KeyA', 'KeyA');
    const turn = axis('ArrowLeft', 'KeyQ', 'ArrowRight', 'KeyE');
    if (touch.id !== null) {
      const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy);
      if (d > 8) { const k = Math.min(1, d / 62) / d; s += dx * k; f -= dy * k; }
    }
    const pd = pad.read(windowMode || lent);
    if (pd.live) { s += pd.mx; f -= pd.my; yawTo -= pd.lx * 2.2 * dt; pitchTo = Math.min(1.45, Math.max(-1.35, pitchTo - pd.ly * 1.6 * dt)); if (pd.lx || pd.ly) wake(); }
    if (pd.touch) { onGesture?.(); camera.updateMatrixWorld(); caster.setFromCamera(_c.set(0, 0), camera); const c = cardAt(); if (c) c.userData.go(); else onTap?.(caster.ray); }
    if (pd.cards) deck(); if (pd.seat) sit();
    const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m; }
    if (m || turn) wake();
    if (m && down) { down = false; pitchTo = PITCH0; }
    yawTo += turn * 1.5 * dt;
    const k = still ? 1 : 1 - Math.exp(-dt * 14);
    yaw += (yawTo - yaw) * k; pitch += (pitchTo - pitch) * k;
    if (m) {
      const v = comfort.speed * dt, sy = Math.sin(yaw), cy = Math.cos(yaw);
      const p = walk(foot.x, foot.z, (-sy * f + cy * s) * v, (-cy * f - sy * s) * v);
      moved += Math.hypot(p.x - foot.x, p.z - foot.z); pad.walk(Math.hypot(p.x - foot.x, p.z - foot.z));
      foot.x = p.x; foot.z = p.z;
      prints(foot.x, foot.z);
    }
    foot.y += (F.groundHeight(foot.x, foot.z) - foot.y) * (1 - Math.exp(-dt * 7));
    if (!held) place();
    return m > 0;
  }
  // Left open on a desk: the place breathes, and nobody has to do anything.
  let wt = 0, idle = false;
  function breathe(dt) {
    if (held) return;
    if (!still) wt += dt;
    if (idle) { foot.x = foot.z = foot.y = 0; }
    const a = wt * 6.2832;
    camera.position.set(0.05 * Math.sin(a / 61), SEAT_EYE + 0.007 * Math.sin(a / 5.6) + 0.015 * Math.sin(a / 47), 0.03 * Math.sin(a / 73));
    camera.rotation.set(PITCH0 + 0.018 * Math.sin(a / 83) + 0.0016 * Math.sin(a / 5.6 + 0.6), 0.13 * Math.sin(a / 127) + 0.03 * Math.sin(a / 41), 0);
  }

  const cv = renderer.domElement, stick = document.getElementById('stick');
  const showStick = () => {
    if (!stick) return;
    stick.classList.toggle('on', touch.id !== null);
    if (touch.id === null) return;
    const dx = touch.x - touch.ox, dy = touch.y - touch.oy, c = Math.min(1, 46 / (Math.hypot(dx, dy) || 1));
    stick.style.transform = `translate(${touch.ox}px,${touch.oy}px)`;
    stick.firstElementChild.style.transform = `translate(${dx * c}px,${dy * c}px)`;
  };
  const caster = new THREE.Raycaster(), _c = new THREE.Vector2();
  // a card put away cannot be pointed at; a chime's hit shape is never drawn, and can
  const shown = m => { if (!m.userData.place) return true; for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
  let cardFar = 0; const cardAt = () => { const h = caster.intersectObjects(cards.filter(shown), false)[0]; cardFar = h?.distance ?? 0; return h?.object ?? null; };
  let press = null;
  const lift = e => {
    if (press && press.id === e.pointerId) {
      const p = press; press = null;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8 && performance.now() - p.t < 400) {
        camera.updateMatrixWorld(); caster.setFromCamera(_c.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
        const c = cardAt(); if (c) c.userData.go(); else onTap?.(caster.ray);
      }
    }
    if (e.pointerId === touch.id) { touch.id = null; showStick(); }
    if (e.pointerId === look.id) look.id = null;
  };
  if (!windowMode && !lent) {
    cv.addEventListener('pointerdown', e => {
      onGesture?.();
      if (renderer.xr.isPresenting || e.button > 0) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      const left = e.pointerType !== 'mouse' && e.clientX < innerWidth / 2;
      if (left && touch.id === null) { touch.id = e.pointerId; touch.ox = touch.x = e.clientX; touch.oy = touch.y = e.clientY; showStick(); }
      else if (!left && look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* a synthetic pointer */ }
    });
    addEventListener('pointermove', e => {
      if (e.pointerId === touch.id) { touch.x = e.clientX; touch.y = e.clientY; showStick(); }
      if (e.pointerId !== look.id) return;
      // the wood stays under the finger that took hold of it
      const k = camera.fov * Math.PI / 180 / innerHeight * (e.pointerType === 'mouse' ? 1 : 1.5);
      yawTo += (e.clientX - look.x) * k; pitchTo += (e.clientY - look.y) * k;
      pitchTo = Math.min(1.45, Math.max(-1.35, pitchTo));
      look.x = e.clientX; look.y = e.clientY; wake();
    });
    addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      onGesture?.();
      if (e.code.startsWith('Arrow')) e.preventDefault();
      if (e.repeat) return;
      keys[e.code] = true;
      if (e.code === 'KeyC') sit();
      if (e.code === 'KeyZ') lieBack();
    });
    addEventListener('keyup', e => { keys[e.code] = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; touch.id = look.id = null; showStick(); });
  }

  // ═══ XR ═══ the world is moved under the player through one offset space:
  // world = turn(xrYaw) · real + xrPos. The camera stays in world coordinates.
  const _w4 = new THREE.Quaternion(), _hw = new THREE.Vector3();
  let base = null, xrYaw = 0, dirty = false, snapCool = 0, xrFloor = 0, sat = false;
  const xrPos = new THREE.Vector3(), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), anchor = { x: 0, z: 0 };
  function applyXr() {
    if (!base) return;
    dirty = false;
    renderer.xr.setReferenceSpace(base.getOffsetReferenceSpace(lie.offset(xrYaw, xrPos)));
  }
  // The head in world space, from this frame's own pose. The camera still holds
  // the last frame, which is a step behind while you glide.
  const head = new THREE.Vector3(), gaze = new THREE.Vector3();
  const hb = new THREE.Vector3(), hq = new THREE.Quaternion();      // the same, in the real room
  function readHead(frame) {
    const p = frame?.getViewerPose?.(base)?.transform;
    if (p) { hb.copy(p.position); hq.copy(p.orientation); }
    lie.turn(xrYaw, _w4); head.copy(hb).applyQuaternion(_w4).add(xrPos);
    gaze.set(0, 0, -1).applyQuaternion(hq).applyQuaternion(_w4);
  }
  // Turn about the head and stand it at (x, z), so a snap never moves you.
  function putHead(x, z, newYaw) {
    _hw.copy(hb).applyQuaternion(lie.turn(newYaw, _w4)); xrPos.x = x - _hw.x; xrPos.z = z - _hw.z; if (lie.on) xrPos.y = lie.y - _hw.y;
    xrYaw = newYaw; anchor.x = x; anchor.z = z; dirty = true;
  }
  // The seat: wherever the head is now becomes the seat, facing the low sun.
  function recentre() {
    lie.up(); gaze.set(0, 0, -1).applyQuaternion(hq).applyQuaternion(lie.turn(xrYaw, _w4));
    const now = Math.hypot(gaze.x, gaze.z) > 0.25 ? Math.atan2(-gaze.x, -gaze.z) : lie.heading(hq, xrYaw);
    putHead(0, 0, xrYaw - now);
    xrPos.y = xrFloor = 0; land(0, 0); applyXr(); sat = true;
  }
  // the cards, in front of wherever you are looking
  let callHeld = false;
  function deck() { const xr = renderer.xr.isPresenting, d = xr ? gaze : camera.getWorldDirection(_d); onDeck?.(xr ? head : camera.position, Math.hypot(d.x, d.z) > 0.2 || !xr ? Math.atan2(-d.x, -d.z) : lie.heading(hq, xrYaw), lying() ? Math.asin(d.y) : 0); }
  // Down on your back, or up again: behind a blink, and never a slow tilt.
  const lying = () => renderer.xr.isPresenting ? lie.on : down;
  function lieBack(v = !lying()) {
    if (v === lying()) return;
    blink(() => {
      if (renderer.xr.isPresenting) {
        const p = v ? spot(head.x, head.z) : head; if (v) { lie.down(hq); lie.y = F.groundHeight(p.x, p.z) + LIE_EYE; } else lie.up();
        putHead(p.x, p.z, xrYaw); if (!v) xrPos.y = xrFloor = F.groundHeight(p.x, p.z); land(p.x, p.z); applyXr();
      } else { wake(); down = v; if (v) { const p = spot(foot.x, foot.z); foot.x = p.x; foot.z = p.z; land(p.x, p.z); } pitch = pitchTo = v ? SKYWARD : PITCH0; }
    });
  }
  function sticks(dt, frame) {
    snapCool = Math.max(0, snapCool - dt);
    const session = renderer.xr.getSession();
    if (!session || !base) return false;
    readHead(frame);
    if (!sat) return false;
    let mx = 0, my = 0, turn = 0, seat = false, called = false;
    for (const src of session.inputSources) {
      const gp = src.gamepad, ax = gp?.axes;
      if (!ax || ax.length < 2) continue;
      // the thumbstick is on axes 2/3 in xr-standard; some runtimes use 0/1
      const sx = Math.abs(ax[2] || 0) > 0.15 ? ax[2] : Math.abs(ax[0]) > 0.15 ? ax[0] : 0;
      const sy = Math.abs(ax[3] || 0) > 0.15 ? ax[3] : Math.abs(ax[1]) > 0.15 ? ax[1] : 0;
      if (src.handedness === 'right') turn += sx; else { mx += sx; my += sy; }
      if (gp.buttons[4]?.pressed) seat = true;
      if (gp.buttons[5]?.pressed) called = true;
    }
    if (asleep?.(false)) { if (called || seat || mx || my || turn) asleep(true); callHeld = called; return false; }
    if (called && !callHeld) deck();
    callHeld = called;
    if (seat && !pending) sit();
    if (Math.abs(turn) < 0.5 && comfort.turn) snapCool = Math.min(snapCool, 0.08);
    if (turn) {
      if (!comfort.turn) putHead(head.x, head.z, xrYaw - turn * 1.5 * dt);
      else if (Math.abs(turn) > 0.6 && snapCool <= 0) { putHead(head.x, head.z, xrYaw - Math.sign(turn) * comfort.turn); snapCool = 0.36; kick = 0.18; }
    }
    if (lie.on) { if (dirty) applyXr(); return false; }      // on your back you go nowhere
    if (mx || my) {
      _d.set(gaze.x, 0, gaze.z);
      if (_d.lengthSq() > 1e-4) {
        _d.normalize();
        const n = Math.max(1, Math.hypot(mx, my)), v = comfort.speed * dt / n;
        const p = walk(head.x, head.z, (_d.x * -my - _d.z * mx) * v, (_d.z * -my + _d.x * mx) * v);
        moved += Math.hypot(p.x - head.x, p.z - head.z);
        xrPos.x += p.x - head.x; xrPos.z += p.z - head.z; anchor.x = head.x = p.x; anchor.z = head.z = p.z; dirty = true;
      }
    }
    // The floor follows a stick or a real walk, never a lean: a floor that
    // sinks when you look over the armrest is how you make somebody ill.
    if (Math.hypot(head.x - anchor.x, head.z - anchor.z) > 0.7) { anchor.x = head.x; anchor.z = head.z; }
    xrFloor = F.groundHeight(anchor.x, anchor.z);
    const dy = xrFloor - xrPos.y;
    if (Math.abs(dy) > 0.002) { xrPos.y += dy * (1 - Math.exp(-dt * 7)); dirty = true; }
    prints(anchor.x, anchor.z);
    if (dirty) applyXr();
    return !!(mx || my || (turn && !comfort.turn));
  }

  // ── stepping there: hold the trigger, see where, let go ──
  const ARC = 28, arcPos = new Float32Array(ARC * 3), arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPos, 3));
  const arc = new THREE.Line(arcGeo, new THREE.LineBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
  arc.frustumCulled = false; arc.visible = false; arc.name = 'arc';
  const ringGeo = new THREE.RingGeometry(0.2, 0.235, 40); ringGeo.rotateX(-Math.PI / 2);
  const marker = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.75, depthWrite: false, fog: false }));
  marker.visible = false; marker.name = 'marker'; marker.renderOrder = 5;
  if (!windowMode) scene.add(arc, marker);
  const hit = { x: 0, y: 0, z: 0, ok: false, landed: false, card: null };
  const _o = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3();
  // A thrown line against the ground function, so there is no mesh to ask.
  // A place can say that some things are looked at, not stepped to (a far dune
  // face): then the line runs straight to it, with a ring there big enough to see.
  function aim(origin, dir) {
    hit.ok = hit.landed = false;
    const far = F.sight?.({ origin, direction: dir });
    if (far) {
      for (let i = 0; i < ARC; i++) { const k = i / (ARC - 1) * 3; arcPos[i * 3] = origin.x + dir.x * k; arcPos[i * 3 + 1] = origin.y + dir.y * k; arcPos[i * 3 + 2] = origin.z + dir.z * k; }
      arcGeo.attributes.position.needsUpdate = true; arc.visible = marker.visible = true;
      F.groundNormal(far.x, far.z, _n); marker.scale.setScalar(Math.max(1, Math.hypot(far.x - origin.x, far.z - origin.z) * 0.075)); marker.position.set(far.x, far.y, far.z).addScaledVector(_n, 0.3); marker.quaternion.setFromUnitVectors(UP, _n);
      return hit;
    }
    let x = origin.x, y = origin.y, z = origin.z, vy = dir.y * 8, end = -1;
    const dt = 0.05;
    for (let i = 0; i < ARC; i++) {
      if (end < 0) {
        arcPos[i * 3] = x; arcPos[i * 3 + 1] = y; arcPos[i * 3 + 2] = z;
        const g = F.groundHeight(x, z);
        if (y <= g) { arcPos[i * 3 + 1] = g + 0.01; hit.x = x; hit.y = g; hit.z = z; hit.ok = canStand(x, z); hit.landed = true; end = i; continue; }
        x += dir.x * 8 * dt; z += dir.z * 8 * dt; y += vy * dt; vy -= 9.8 * dt;
      } else { arcPos[i * 3] = arcPos[end * 3]; arcPos[i * 3 + 1] = arcPos[end * 3 + 1]; arcPos[i * 3 + 2] = arcPos[end * 3 + 2]; }
    }
    arcGeo.attributes.position.needsUpdate = true;
    marker.visible = hit.ok; arc.visible = true;
    if (hit.ok) { marker.scale.setScalar(1); marker.position.set(hit.x, hit.y + 0.03, hit.z); marker.quaternion.setFromUnitVectors(UP, F.groundNormal(hit.x, hit.z, _n)); }
    return hit;
  }
  function go(x, z) {
    if (!canStand(x, z)) return false;
    blink(() => {
      if (renderer.xr.isPresenting) { lie.up(); putHead(x, z, xrYaw); xrPos.y = xrFloor = F.groundHeight(x, z); applyXr(); }
      else { wake(); down = false; foot.x = x; foot.z = z; foot.y = F.groundHeight(x, z); }
      land(x, z); side = -side; steps++; onStep?.(x, z, renderer.xr.isPresenting ? xrYaw : yaw, side);
    });
    return true;
  }
  let aiming = null, aimT = 0; const grips = [0, 0];
  const pulse = i => { try { const h = hands[i].userData.src?.gamepad?.hapticActuators?.[0]; h?.pulse?.(0.35, 60); } catch (e) { /* no motor */ } };
  const wands = [], held_ = () => { const w = wand(); wands.push(w); return w; };
  const heard = [], on = (c, n, g) => { const f = e => { if (!lent || base) g(e); }; c.addEventListener(n, f); heard.push([c, n, f]); };
  const hands = windowMode ? [] : [0, 1].map(i => {
    const c = lent?.[i] ?? renderer.xr.getController(i);
    if (!lent) c.add(held_());
    on(c, 'connected', e => { c.userData.src = e.data; });
    on(c, 'disconnected', () => { if (!lent) c.userData.src = null; grips[i] = 0; if (aiming === c) aiming = null; });
    on(c, 'selectstart', () => { onGesture?.(); if (asleep?.(true)) return; aiming = c; aimT = 0; });
    on(c, 'selectend', () => {
      if (aiming !== c) return;
      aiming = null; pointing(c);
      if (hit.card) hit.card.userData.go(); else if (hit.ok) go(hit.x, hit.z); else onTap?.(caster.ray, hit.landed ? { x: hit.x, z: hit.z } : null);
      arc.visible = marker.visible = false;
    });
    on(c, 'squeezestart', () => { if (asleep?.(true)) return; grips[i] = 1e-6; });
    on(c, 'squeezeend', () => { grips[i] = 0; });
    if (!lent) scene.add(c);
    return c;
  });
  function pointing(c) {
    _o.setFromMatrixPosition(c.matrixWorld); _v.set(0, 0, -1).transformDirection(c.matrixWorld);
    caster.set(_o, _v); const card = cardAt();
    aim(_o, _v); hit.card = card;
    if (card) marker.visible = arc.visible = false;
    return hit;
  }
  const GRIP_S = 1.4, touched = [null, null];
  function handsUpdate(dt) {
    // Held up at the sky for a second: the cards. Bare hands have no B or Y.
    if (aiming && (aimT += dt) > 0.9 && _v.set(0, 0, -1).transformDirection(aiming.matrixWorld).y > 0.5) { aiming = null; pulse(0); deck(); }
    for (let i = 0; i < hands.length; i++) {
      const w = hands[i].children.find(o => o.name === 'wand'); if (!w) continue;
      _o.setFromMatrixPosition(hands[i].matrixWorld); caster.set(_o, _v.set(0, 0, -1).transformDirection(hands[i].matrixWorld)); const c = cardAt(), bare = !!hands[i].userData.src?.hand;
      w.userData.point(dt, c ? cardFar : 0, bare);
      if (c && c !== touched[i]) pulse(i); touched[i] = c;
    }
    for (const m of cards) m.userData.lit?.(m === touched[0] || m === touched[1]);
    if (aiming) pointing(aiming); else { arc.visible = marker.visible = false; hit.card = null; }
    for (let i = 0; i < 2; i++) {
      if (!(grips[i] > 0)) continue;
      grips[i] += dt;
      if (grips[i] >= GRIP_S) { grips[i] = -1; pulse(i); onLook?.(); }      // once per hold
    }
  }

  // The first poses of a session are not to be trusted, so it opens dark and
  // the seat is taken a few frames in.
  const onReset = () => blink(recentre, 3);
  function begin(space) {
    comfort = readComfort(); lie.up(); base = space; sat = false; dimming = 0; callHeld = true;
    xrPos.set(0, 0, 0); xrYaw = 0; aiming = null; grips[0] = grips[1] = 0;
    touch.id = look.id = null; showStick();
    base.addEventListener?.('reset', onReset);      // the headset's own recentre
    uVeil.value = 1; blink(recentre, 5);
    if (lent) for (const c of hands) { scene.add(c); if (!c.children.some(o => o.name === 'wand')) c.add(held_()); }
    const s = renderer.xr.getSession();
    if (s.supportedFrameRates && Array.from(s.supportedFrameRates).includes(72)) s.updateTargetFrameRate?.(72).catch(() => {});
  }
  // a lent session goes back the way it came
  function finish() {
    base?.removeEventListener?.('reset', onReset); base = null; sat = false; pending = null; aiming = null; arc.visible = marker.visible = false;
    for (const c of hands) for (const o of c.children.slice()) if (wands.includes(o)) c.remove(o);
  }
  if (!lent) renderer.xr.addEventListener('sessionstart', () => begin(renderer.xr.getReferenceSpace()));
  signal?.addEventListener('abort', () => { finish(); for (const [c, n, f] of heard) c.removeEventListener(n, f); });
  if (!lent) renderer.xr.addEventListener('sessionend', () => {
    renderer.xr.setReferenceSpace(null); lie.up(); base = null; sat = false; pending = null; uVeil.value = 0;
    aiming = null; arc.visible = marker.visible = false; held = false; place();
  });

  place();
  return {
    foot, hit, keys, sit, lieBack, idle(v) { down = false; wake(); blink(() => { idle = v; wt = 0; if (!v) { yaw = yawTo = 0; pitch = pitchTo = PITCH0; place(); } }); }, get lying() { return lying(); }, look: out => renderer.xr.isPresenting ? out.copy(gaze) : camera.getWorldDirection(out), go, begin, finish, dim, deck, aim, walk, canStand, vignette, arc, marker, hands,
    update(dt, frame) {
      let moving = false;
      if (renderer.xr.isPresenting) { moving = sticks(dt, frame); handsUpdate(dt); }
      else if (windowMode || idle) breathe(dt);
      else moving = flat(dt);
      comfortUpdate(dt, moving);
    },
    // a camera set by hand stays where it was put until somebody moves
    hold(x, y, z, yw = 0, p = 0) {
      held = true; foot.x = x; foot.z = z; foot.y = F.groundHeight(x, z); land(x, z);
      yaw = yawTo = yw; pitch = pitchTo = p;
      camera.position.set(x, y, z); camera.rotation.set(p, yw, 0);
    },
    face(yw, p = pitchTo) { wake(); yaw = yawTo = yw; pitch = pitchTo = p; },
    state: () => ({ x: foot.x, z: foot.z, y: foot.y, yaw, pitch, held, moved, steps, edge: uEdge.value, veil: uVeil.value,
      eye: camera.position.toArray(), comfort: { ...comfort }, sat, lying: lying(), up: gaze.y, head: head.toArray(), gaze: Math.atan2(-gaze.x, -gaze.z), xr: { x: xrPos.x, y: xrPos.y, z: xrPos.z, yaw: xrYaw } }),
  };
}
