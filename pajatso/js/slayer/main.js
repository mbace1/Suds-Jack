// COIN SLAYER: the page. The lever, keys, pad, tips and loop are the table every
// Pajatso page stands at (classic/table.js); this is what is only here: a lever
// that aims a stream, a chute under a finger, and the band.
// English only while it is a first slice, whatever the browser speaks. (The
// storage keys keep the working name they were first saved under.)
import { Slayer, T } from './run.js?v=11';
import { SlayerView, BED } from './view.js?v=11';
import { Kit, Conductor } from './sound.js?v=11';
import { react, ladder } from './show.js?v=11';
import { mountTable, store, $, buzz, seedFrom, params } from '../classic/table.js?v=11';
import { extend, _STR } from '../classic/lang.js?v=11';
import { isMuted } from '../audio.js?v=11';
import { PUSHER } from '../pusher.js?v=11';

extend({ en: {
  kPull: 'Pull the <b>lever</b> down and let go. Every coin charges the machine, and one that pays charges it <b>twice</b>.',
  kFever: 'Now it is <b>pachinko</b>. Slide the lever to aim the stream. A soft pull finds <b>START</b> in the middle, which raises the multiplier. A hard one reaches the <b>flap</b> on the right, which pays most often.',
  kPour: 'Slide a finger to aim the <b>chute</b>. Drop the coins behind <b>Toko’s token</b> and push it over the edge.',
} });
extend({ fi: _STR.en, ja: _STR.en });

let game = new Slayer({ seed: seedFrom() });
const view = new SlayerView($('gl'), game.L, { low: params.get('q') === 'low' });
view.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── sound: made on the first touch, muted with the table's own switch ──
let kit = null, band = null, wasMuted = null;
function wakeSound() {
  if (kit) { if (kit.ctx.state === 'suspended') kit.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { kit = new Kit(new AC()); band = new Conductor(kit); } catch { kit = null; }
}
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wakeSound, { passive: true });
const play = (name, ...a) => { if (kit && kit.ctx.state === 'running') kit.play(name, kit.ctx.currentTime + 0.002, ...a); };

const table = mountTable({
  game: () => game, view, marksKey: 'pajatso.koko.marks',
  tips: { pull: 'kPull', fever: 'kFever', pour: 'kPour' },
  onEvent, hud, key, padPress,
  onBegin: wakeSound,
  blocked: () => !['charge', 'fever'].includes(game.stage),
});
view.onLand = () => {}; view.onBounce = () => play('tick', 14, 0);

function onEvent(ev) {
  react(ev, game, view, play);
  switch (ev.t) {
    case 'win': buzz(ev.kind === 'potti' ? [30, 40, 90] : 20); table.pop(ev.x, ev.y + 5, `+${ev.pay}`); break;
    case 'open': buzz([60, 40, 60, 40, 240]); break;
    case 'start': if (ev.up) { buzz(25); table.toast(`×${ev.mult}`, '', 'neon', 650); } break;
    case 'ball': if (ev.kind === 'potti') { buzz([20, 30, 60]); table.toast(`JACKPOT +${ev.pay}`, '', 'neon', 900); } break;
    case 'shove': buzz(50); break;
    case 'hang': buzz([30, 200, 30, 500, 30, 200, 30]); break;
    case 'collect': if (ev.kind !== 'token' && game.stage === 'avalanche') buzz(5); break;
    case 'stage':
      if (ev.stage === 'fever') { game.aim = 0.2; table.toast('FEVER', 'slide the lever to aim', 'neon', 1500); table.tip('fever'); }
      if (ev.stage === 'pour') { table.toast(`${game.poured} AT STAKE`, 'you keep what goes over the edge', 'neon', 1900); table.tip('pour'); }
      if (ev.stage === 'avalanche') { buzz([200, 60, 400]); table.toast('AVALANCHE', `every coin ×${game.payX} · tap for more`, 'neon', 2000); $('tip').hidden = true; }
      if (ev.stage === 'done') { const best = Math.max(game.total, store.get('pajatso.koko.best', 0)); game.record = game.total >= best && game.total > 0; store.set('pajatso.koko.best', best); }
      break;
  }
}

// ── the chute, the bang, the tap ──
let steering = false;
const aimChute = ev => {
  const [a] = view.toScreen(BED.X - 20 * BED.S, BED.Y + 6, BED.Z + 8), [b] = view.toScreen(BED.X + 20 * BED.S, BED.Y + 6, BED.Z + 8);
  game.steer(((ev.clientX - a) / Math.max(1, b - a)) * 2 - 1);
};
addEventListener('pointerdown', ev => {
  if (!table.st.started || table.st.paused || ev.target.closest('button, a')) return;
  if (game.stage === 'pour') { steering = true; aimChute(ev); }
  if (game.stage === 'avalanche' && game.tap()) { buzz(8); play('coin', 0); }
});
addEventListener('pointermove', ev => { if (game.stage === 'pour' && (steering || ev.pointerType === 'mouse')) aimChute(ev); });
addEventListener('pointerup', () => { steering = false; });
const down = new Set();
function key(ev) {
  if (!table.st.started || table.st.paused) return false;
  const k = ev.key;
  if (game.stage === 'done' && (k === 'Enter' || k === ' ')) { if (!$('end').hidden) { ev.preventDefault(); fresh(); } return true; }
  if (game.stage === 'charge' || !/^(Arrow|[adws ]$|Enter)/i.test(k)) return false;
  ev.preventDefault(); down.add(k.toLowerCase());
  if ((k === ' ' || k === 'Enter') && !ev.repeat) { game.shove(); game.tap(); }
  return true;
}
addEventListener('keyup', ev => down.delete(ev.key.toLowerCase()));
addEventListener('blur', () => down.clear());
function padPress(i) {
  if (game.stage === 'charge') return false;
  if (i === 0) { if (game.stage === 'done') { if (!$('end').hidden) fresh(); } else { game.shove(); game.tap(); } }
  return true;
}
// a held direction, from keys or a stick: aims the stream, or slides the chute
function held() {
  let v = (down.has('arrowright') || down.has('d') || down.has('arrowdown') || down.has('s') ? 1 : 0) - (down.has('arrowleft') || down.has('a') || down.has('arrowup') || down.has('w') ? 1 : 0);
  for (const p of navigator.getGamepads?.() ?? []) { if (!p?.connected) continue; const x = p.axes[0] ?? 0, d = (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0); if (Math.abs(x) > 0.18) v = x; if (d) v = d; break; }
  return v;
}

// ── the words round the machine ──
let lastHud = '', lastT = performance.now(), slowFrames = 0, frames = 0, step = 0;
const pips = () => `<div class="pips" role="img" aria-label="Charge ${game.charge} of ${T.full}">${[0, 1, 2, 3, 4].map(i => `<i class="${i < game.charge ? 'on' : ''}" style="--c:${['#3a86ff', '#28e07a', '#ff3048', '#ffc52e', 'linear-gradient(90deg,#ff3a90,#ffc52e,#28e07a,#3a86ff)'][i]}"></i>`).join('')}</div>`;
function side() {
  switch (game.stage) {
    case 'charge': return `<div class="lead">CHARGE</div>${pips()}<div class="say">Every coin charges it. A win charges it twice.</div>`;
    case 'transform': return '';
    case 'fever': return `<div class="lead">FEVER <b>${Math.ceil(game.feverLeft)}</b></div><div class="say"><b>Soft</b> for START: raises ×${game.mult}<br><b>Hard</b> for the flap: pays often</div>`;
    case 'pour': return `<div class="lead">${game.queue.length ? `${game.queue.length} coins to drop` : 'Push it over'}</div><div class="say">Aim behind the pink token. Get it over the edge.</div><button class="act" id="bang" ${game.shoves ? '' : 'disabled'}>BANG THE MACHINE<small>${game.shoves ? `${game.shoves} left` : 'none left'}</small></button>`;
    case 'avalanche': return '<div class="tapit">TAP! TAP! TAP!</div>';
    default: return '';
  }
}
function hud() {
  const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  if (wasMuted !== isMuted() && kit) { wasMuted = isMuted(); kit.master.gain.setTargetAtTime(wasMuted ? 0 : 0.72, kit.ctx.currentTime, 0.04); }
  if (band && kit.ctx.state === 'running' && !table?.st.paused) band.tick(kit.ctx.currentTime, game);
  const st = table?.st; if (!st) return;
  const v = held();
  if (!st.paused) {
    if (game.stage === 'fever') { if (st.pulling === 'touch' || st.pulling === 'trigger') game.aim = st.power; else { game.aim = Math.max(0, Math.min(1, game.aim + v * dt * 0.7)); st.power = game.aim; } }
    if (game.stage === 'pour' && v) game.steer(game.chuteTo + v * dt * 2.2);
  }
  const won = Math.round(['pour', 'avalanche', 'done'].includes(game.stage) ? game.total : game.hopper);
  const h = side() + '|' + won + game.stage;
  if (h !== lastHud) {
    lastHud = h; $('side').innerHTML = side(); $('won').textContent = won; $('wonL').textContent = ['pour', 'avalanche', 'done'].includes(game.stage) ? 'Won' : 'Hopper'; document.body.dataset.stage = game.stage;
    $('best').textContent = store.get('pajatso.koko.best', 0);
    $('bang')?.addEventListener('pointerdown', ev => { ev.stopPropagation(); game.shove(); });
  }
  document.documentElement.style.setProperty('--mood', ladder(game.stage === 'charge' ? game.charge - 1 : game.stage === 'fever' ? Math.floor((game.mult - 1) * 4 / 7) : 4, st.time));
  if (game.stage === 'done' && game.t > 3 && $('end').hidden) { $('endWon').textContent = game.total; $('endNote').textContent = game.record ? 'Your best haul yet' : `Best ${store.get('pajatso.koko.best', 0)}`; $('endMore').textContent = game.tokenOut ? `×${Math.max(T.avalancheX, game.mult)} avalanche · ${game.poured} won in the fever` : 'The token stayed on the edge. So close.'; $('end').hidden = false; $('again').focus({ preventScroll: true }); }
  // a phone that cannot keep up gives away sharpness first, then the glow
  if (st.started && !st.paused && document.visibilityState === 'visible' && step < 2 && !params.has('q')) {
    frames++; if (dt > 0.03) slowFrames++;
    if (frames >= 90) { if (slowFrames > 55) { step++; if (step === 1) { view.renderer.setPixelRatio(1); view.resize(); } else view.post.on = false; } frames = slowFrames = 0; }
  }
}
function fresh() {
  game = new Slayer({ seed: params.get('seed') ? Number(params.get('seed')) : Date.now() % 1e9 });
  view.restart(game.L); $('end').hidden = true; $('paused').hidden = true; table.st.paused = false; table.st.power = 0; lastHud = '';
}
$('again').addEventListener('click', fresh); $('restart').addEventListener('click', fresh);

// the seam: `skip(stage)` plays the machine itself up to a stage
window.__cs = {
  get game() { return game; }, view, table, T, get kit() { return kit; },
  debug: {
    pull: p => game.pull(p),
    advance(s) { for (let x = 0; x < s; x += 1 / 30) table.advance(1 / 30); },
    skip(stage) { let n = 0; while (game.stage !== stage && n++ < 9000) { if (game.canPull) game.pull(0.3); if (game.stage === 'pour') { game.steer(game.token.x / 20); if (game.waitT > 1.5) game.shove(); } table.advance(1 / 30); } return game.stage; },
  },
};
