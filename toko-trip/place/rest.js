// TWO QUIET WAYS TO USE A PLACE. Eyes closed: the picture goes, the sound stays, and
// what is left is the faint warmth light has through an eyelid, coming and going at
// the pace of slow breath. Nothing else is drawn, so the headset rests too. Whatever
// you do next opens them again, and does nothing else. The window: the place left
// running on a screen, with nobody in it and nothing written on it.
import * as THREE from 'three';
const { uniform, positionWorld, cameraPosition, normalize, vec3, float, smoothstep, screenCoordinate, fract, dot, vec2 } = THREE.TSL;
const BREATH = 11;                       // seconds, in and out
export function createShut(camera) {
  const cover = uniform(0), glow = uniform(0), m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  { const d = normalize(positionWorld.sub(cameraPosition)), grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5).mul(0.006);
    m.colorNode = vec3(0.115, 0.026, 0.010).mul(glow).mul(smoothstep(-0.9, 0.9, d.y).mul(0.75).add(0.25)).add(grain.mul(glow)).max(0); m.opacityNode = float(cover); }
  const ball = () => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), m); s.renderOrder = 1990; s.frustumCulled = false; s.name = 'eyelids'; s.raycast = () => {}; return s; };
  const lid = ball(), room = new THREE.Scene(), eye = new THREE.PerspectiveCamera(70, 1, 0.05, 5), inner = ball(); lid.visible = false; camera.add(lid); eye.add(inner); room.add(eye); room.background = new THREE.Color(0);
  let on = false, k = 0, t = 0;
  return {
    get on() { return on; }, get k() { return k; }, get glow() { return glow.value; },
    close() { on = true; t = 0; }, open() { on = false; },
    /** Something was pressed. True: it was only to wake up, so do nothing with it. */
    stir() { if (!on && k <= 0.4) return false; if (t > 1.2) on = false; return true; },
    update(dt) { t += dt; k = Math.min(1, Math.max(0, k + (on ? dt / 3.5 : -dt / 2.2))); cover.value = k * k * (3 - 2 * k); glow.value = k * (0.5 - 0.5 * Math.cos(t / BREATH * 2 * Math.PI)) * Math.min(1, t / 8); lid.visible = k > 0; },
    /** True when there is nothing but this to draw, and it has been drawn. */
    render(renderer) { if (k < 1) return false; renderer.render(room, eye); return true; },
  };
}

/** A touch or a key on the page wakes it, and never reaches what is under it. */
export function guard(shut, win, signal) {
  for (const n of ['pointerdown', 'keydown', 'touchstart']) addEventListener(n, e => { if (win?.open && !e.repeat) { win.leave(); } else if (!(e.repeat ? shut.on : shut.stir())) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }, { capture: true, passive: false, signal });
}

/** nothing on the page, the whole screen, and it stays awake; undone by a touch or a key */
export function createWindow({ on, off }) {
  let open = false, lock = null; const root = document.documentElement;
  async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* its own rules */ } }
  function leave() { if (!open) return; open = false; root.classList.remove('window'); lock?.release?.().catch(() => {}); lock = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); off(); }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) leave(); });
  document.addEventListener('visibilitychange', () => { if (open && !document.hidden) awake(); });
  return { get open() { return open; }, leave,
    enter() { if (open) return; open = true; root.classList.add('window'); on(); awake(); root.requestFullscreen?.().catch(() => {}); } };
}

/** the same three, on the page: [{ id, say, go }] */
export function restButtons(parent, list) {
  const css = document.createElement('style'); css.textContent = `#rest{position:fixed;z-index:4;right:max(10px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 54px);display:flex;flex-direction:column;gap:8px;align-items:stretch;transition:opacity .6s}
#rest button{min-height:44px;padding:0 14px;font:inherit;font-size:13px;letter-spacing:.06em;color:#f2e9d8;background:rgba(14,13,11,.72);border:1px solid rgba(242,233,216,.22);border-radius:9px;cursor:pointer;white-space:nowrap}
#rest button:hover{border-color:rgba(242,233,216,.6)}#rest button:focus-visible{outline:2px solid #ffd59a;outline-offset:3px}
.window #rest,.shut #rest,.inside #rest,.bare #rest,.quest #rest{opacity:0;pointer-events:none}@media (max-height:420px){#rest{flex-direction:row}}`; document.head.append(css);
  const box = document.createElement('div'); box.id = 'rest'; parent.append(box); const all = list.map(b => { const e = document.createElement('button'); e.id = b.id; e.type = 'button'; box.append(e); e.addEventListener('click', () => { b.go(); e.blur(); }); return () => { const s = b.say(); if (e.textContent !== s) e.textContent = s; e.hidden = !s; }; });
  return () => { for (const f of all) f(); };
}

/** Put by for no signal (sw.js), and offered as an app where a browser can. */
let offer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; }); addEventListener('appinstalled', () => { offer = null; });
export const keepButton = { id: 'keep', say: () => offer ? 'install' : '', go() { const o = offer; offer = null; o?.prompt(); } };
export function putBy() { if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || /[?&]sw=1/.test(location.search))) return; navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(e => console.warn('offline', e)); }
