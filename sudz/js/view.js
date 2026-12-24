// Joins the river, the cast and the sound to the rules. game.js calls
// frame(S) once a frame and knows nothing else about any of it; if anything
// here cannot start, game.js draws its own lines and the game is still a game.

import { createWorld } from './world.js?v=1';
import { createCast } from './cast.js?v=1';
import { createSound } from './sound.js?v=1';
import { place, heightAt, big } from './space.js?v=1';

const canvas = document.getElementById('gl'), pops = document.getElementById('pops');
const asked = new URLSearchParams(location.search).get('q');
const tell = window.__sudzWords || (s => s);
let quality = asked === 'low' || asked === 'high' ? asked : 'high';

const fail = why => { console.warn('[suds jack] no picture:', why); window.__sudzWait = false; canvas.hidden = true; document.body.classList.add('lines'); };

try {
  const world = createWorld({ canvas, quality }), cast = createCast({ scene: world.scene, quality });
  let sound; try { sound = createSound(); } catch (e) { console.warn('[suds jack] no sound', e); }
  const MUTE = 'sudsJack.muted';
  const setMuted = m => { sound?.setMuted(m); try { localStorage.setItem(MUTE, m ? '1' : ''); } catch { /* */ } button.setAttribute('aria-pressed', String(!m)); button.textContent = tell(m ? '♪ off' : '♪ on'); };
  const button = document.getElementById('sound');
  const resize = () => world.resize(innerWidth, innerHeight);
  addEventListener('resize', resize); resize();

  // the points, where you earned them
  const free = [], v = { x: 0, y: 0, z: 0 };
  let P = null;
  function pop(S, e, text, cls) {
    if (!P) P = world.camera.position.clone();
    place(v, e.lane, e.depth, heightAt(S.rows, e.lane, e.depth) + (e.up || 0) * (e.up > .6 ? big.up : 1) + 1.5 + big.fly * 2.4);
    P.set(v.x, v.y, v.z).project(world.camera);
    const n = free.pop() || document.createElement('b');
    n.className = cls; n.textContent = text;
    n.style.left = `${Math.max(8, Math.min(92, (P.x * .5 + .5) * 100))}%`; n.style.top = `${Math.max(16, Math.min(80, (-P.y * .5 + .5) * 100 + (cls === 'teach' ? 34 : 0)))}%`;
    pops.append(n);
    n.onanimationend = () => { n.remove(); if (free.length < 12) free.push(n); };
  }
  const banner = document.getElementById('banner');
  const shout = (text, small = '', low = false) => { banner.innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = text; b.textContent = small; banner.append(a, b); banner.classList.remove('go'); banner.classList.toggle('low', low); void banner.offsetWidth; banner.classList.add('go'); };

  // a slow machine gets the light version, once, and keeps it
  let slow = 0, seen = 0;
  function pace(dt) {
    if (asked || quality === 'low' || document.hidden) return;
    if (++seen < 30) return;
    slow = slow * .96 + (dt > .024 ? .04 : 0);
    if (slow > .7) { quality = 'low'; world.setQuality('low'); cast.setQuality('low'); resize(); }
  }

  const names = (await import('./space.js?v=1')).waveOf;
  window.__sudzView = {
    frame(S) {
      S.quality = quality; pace(S.dt);
      for (const e of S.events) {
        if (e.points && e.type !== 'near') pop(S, e, `+${e.points}`, e.big ? 'lit' : e.type === 'wash' ? 'wash' : '');
        else if (e.type === 'near') pop(S, e, tell('close!'), 'near');
        if (e.type === 'over') { pops.textContent = ''; banner.classList.remove('go'); }
        if (e.type === 'teach' && !pops.querySelector('.teach')) pop(S, e, tell({ touch: 'FLICK UP!', pad: 'A!' }[e.via] || 'SPACE!'), 'teach');
        if (e.type === 'miss') pop(S, e, tell('chain lost'), 'bad');
        if (e.type === 'start') shout(tell(names(1).name), tell(`${{ touch: 'drag', pad: 'steer' }[e.via] || '← →'} to the lit bubble`));
        if (e.type === 'wave') shout(tell(names(S.wave).name), tell('wave {n}', { n: S.wave }), true);
        if (e.type === 'surge') shout(tell('HOLD ON'));
        if (e.type === 'perfect') shout(tell('PERFECT FLIGHT'), '', true);
        if (e.type === 'full' && S.player.up < 3 && big.fly < .04) shout(tell('FULL OF SUDS'), tell('jump: landing washes the river'));
        if (e.type === 'wash') shout(tell('WASH!'));
        if (['hurt', 'over', 'wash', 'boost', 'lit', 'stomp', 'land', 'peakjump', 'wave'].includes(e.type)) world.punch(e.type);
      }
      world.update(S); cast.update(S); sound?.update(S); world.render();
    },
    unlock() { sound?.unlock(); },
    mute() { setMuted(!sound?.muted); },
    duck(on) { sound?.duck(on); },
    world, cast, sound, get quality() { return quality; },
  };
  let was = false; try { was = !!localStorage.getItem(MUTE); } catch { /* */ }
  setMuted(was);
  for (const type of ['pointerup', 'touchend']) button.addEventListener(type, e => { e.preventDefault(); e.stopPropagation(); if (type === 'touchend' || e.pointerType !== 'touch') setMuted(!sound?.muted); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); window.__sudzView = null; fail('context lost'); });
  window.__sudzWait = false;
  document.body.classList.add('ready');
} catch (e) { window.__sudzView = null; fail(e); }
