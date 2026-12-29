// Joins the picture and the sound to the rules. game.js calls
// frame(S) once a frame and knows nothing else about any of it; if anything
// here cannot start, game.js draws its own lines and the game is still a game.

import { createNeon } from './neon.js?v=6';
import { createPace } from './pace.js?v=1';
import { createSound } from './sound.js?v=5';
import { rumble } from '../../hub/rumble.js?v=1';
import { place, heightAt, big } from './space.js?v=5';

const canvas = document.getElementById('gl'), pops = document.getElementById('pops');
const asked = new URLSearchParams(location.search).get('q');
const tell = window.__sudzWords || (s => s);
let quality = asked === 'low' || asked === 'high' ? asked : 'high';

const fail = why => { console.warn('[suds jack] no picture:', why); window.__sudzWait = false; canvas.hidden = true; document.body.classList.add('lines'); };

try {
  const world = createNeon({ canvas, quality });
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
    place(v, e.lane, e.depth, heightAt(S.rows, e.lane, e.depth) + (e.up || 0) * (e.up > .6 ? big.up : 1) );
    const off = (1.3 + big.fly * 2.4 + (cls === 'lit' ? .7 : 0)) * v.near; P.set(v.x + v.nx * off, v.y + v.ny * off, v.z).project(world.camera);
    const n = free.pop() || document.createElement('b');
    if (e.type === 'gold') for (const o of [...pops.children]) if (o.gold) o.remove();       // the newest only: they come fast and in one place
    n.gold = e.type === 'gold'; n.className = cls; n.textContent = text;
    n.style.left = `${Math.max(8, Math.min(92, (P.x * .5 + .5) * 100))}%`; n.style.top = `${Math.max(16, Math.min(80, (-P.y * .5 + .5) * 100 + (cls === 'teach' ? 34 : 0)))}%`;
    pops.append(n);
    n.onanimationend = () => { n.remove(); if (free.length < 12) free.push(n); };
  }
  const banner = document.getElementById('banner');
  const shout = (text, small = '', low = false) => { banner.innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = text; b.textContent = small; banner.append(a, b); banner.classList.remove('go'); banner.classList.toggle('low', low === true); banner.classList.toggle('high', low === 'high'); void banner.offsetWidth; banner.classList.add('go'); };

  // a slow machine gets a little less sharpness at a time, and only the slowest loses the glow (pace.js)
  let mode = '', crossed = false, last = 0;
  const pacer = createPace();
  function pace() {
    const t = performance.now(), dt = (t - last) / 1000; last = t;
    if (asked || quality === 'low' || document.hidden) return;
    const say = pacer.frame(dt); if (!say) return;
    if (say === 'light') { quality = 'low'; world.setQuality('low'); } else world.resize(innerWidth, innerHeight, pacer.scale);
  }

  // in the hands: what you want ticks fine and light, what hurts is heavy, and under it the kick drum
  const FEEL = {
    start: () => ['good'], lit: e => ['coin', .7 + Math.min(.6, (e.n || 0) * .05)], collect: () => ['tick'], gold: () => ['tap', 1.1], jump: () => ['lift', .8], hover: () => ['tick', 1.2], boost: () => ['swish'],
    dive: () => ['swish', 1.3], land: e => (e.slam ? ['heavy'] : ['thud', e.big ? 1 : .5]), stomp: () => ['hit'], near: () => ['swish', .9], miss: () => ['soft'], hurt: () => ['hurt', 1.2], over: () => ['lose'],
    full: () => ['rise', .8], wash: () => ['heavy', 1.2], haul: () => ['good', 1.2], cross: () => ['lift', 1.3], surge: () => ['rise'], perfect: () => ['win'], peakjump: () => ['good', .8], wave: () => ['good'],
  };
  let kicked = 9;
  function hands(S) {
    for (const e of S.events) { const f = FEEL[e.type]?.(e); if (f) rumble.play(...f); }
    if (S.mode !== 'play' || document.body.classList.contains('held')) return;
    if (S.beat.since < kicked) rumble.play([[0, .15, 0, 70, 'hit']]);
    kicked = S.beat.since;
    if (S.player.floating) rumble.bed(0, .05 + .06 * Math.max(0, 1 - (S.player.air ?? 1)));        // the last of your air trembles
  }

  const names = (await import('./space.js?v=5')).waveOf;
  window.__sudzView = {
    frame(S) {
      mode = S.mode;
      S.quality = quality; pace();
      for (const e of S.events) {
        if (e.points && e.type !== 'near' && e.type !== 'wash') pop(S, e, `+${e.points}`, e.type === 'gold' || e.big ? 'lit' : '');
        else if (e.type === 'near') pop(S, e, tell('close!'), 'near');
        if (e.type === 'over') { pops.textContent = ''; banner.classList.remove('go'); }
        if (e.type === 'teach' && !pops.querySelector('.teach')) pop(S, e, tell(e.dive ? { touch: 'FLICK DOWN!', pad: 'B!' }[e.via] || 'DOWN!' : { touch: 'FLICK UP!', pad: 'A!' }[e.via] || 'SPACE!'), 'teach');
        if (e.type === 'miss') pop(S, e, tell('half the chain'), 'bad');
        if (e.type === 'start') shout(tell(names(1).name), tell(`${{ touch: 'drag', pad: 'steer' }[e.via] || '← →'} to the gold ring`));
        if (e.type === 'wave') shout(tell(names(S.wave).name), tell('wave {n}', { n: S.wave }), true);
        if (e.type === 'surge') shout(tell('HOLD ON'));
        if (e.type === 'perfect') shout(tell('PERFECT FLIGHT'), '', true);
        if (e.type === 'full' && S.player.up < 3 && big.fly < .04) shout(tell('FULL CHARGE'), tell('dive to turn them all to gold'));
        if (e.type === 'cross' && !crossed) { crossed = true; shout(tell('ACROSS!'), '', true); }
        if (e.type === 'wash') shout(tell('GOLD!'), tell('catch them'), 'high');
        if (e.type === 'haul' && e.n > 2) shout(tell('{n} GOLD', { n: e.n }), '', true);
      }
      // everything moves to the band; with the sound off, to where it would have been
      S.beat = sound?.beat?.() || null; if (!S.beat) { const p = 60 / 126, k = S.t % p; S.beat = { kick: Math.exp(-k * 7), since: k }; }
      hands(S); world.update(S); sound?.update(S); world.render();
    },
    unlock() { sound?.unlock(); },
    mute() { setMuted(!sound?.muted); },
    duck(on) { sound?.duck(on); },
    world, sound, get quality() { return quality; }, pacer,
  };
  // which band is playing: a test, so it can be changed while you play (the button, N, or Y on a pad)
  const BAND = 'sudsJack.band', bandBtn = document.getElementById('band'), LABEL = { blend: 'BLEND', electro: 'ELECTRO', surf: 'SURF' };
  const setBand = s => { sound?.setStyle(s); bandBtn.textContent = '♫ ' + LABEL[sound?.style || s]; try { localStorage.setItem(BAND, s); } catch { /* */ } };
  const nextBand = () => { const a = Object.keys(LABEL), s = a[(a.indexOf(sound?.style) + 1) % a.length]; setBand(s); if (mode === 'play') shout('♫ ' + LABEL[s], '', true); };
  let band = ''; try { band = localStorage.getItem(BAND) || ''; } catch { /* */ } setBand(LABEL[band] ? band : 'blend');
  for (const type of ['pointerup', 'touchend']) bandBtn.addEventListener(type, e => { e.preventDefault(); e.stopPropagation(); if (type === 'touchend' || e.pointerType !== 'touch') nextBand(); });
  bandBtn.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); nextBand(); } });
  window.__sudzView.band = nextBand;
  rumble.button(bandBtn);
  let was = false; try { was = !!localStorage.getItem(MUTE); } catch { /* */ }
  setMuted(was);
  for (const type of ['pointerup', 'touchend']) button.addEventListener(type, e => { e.preventDefault(); e.stopPropagation(); if (type === 'touchend' || e.pointerType !== 'touch') setMuted(!sound?.muted); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); window.__sudzView = null; fail('context lost'); });
  window.__sudzWait = false;
  document.body.classList.add('ready');
} catch (e) { window.__sudzView = null; fail(e); }
