// COIN SLAYER: the page. The lever, keys, pad, tips and loop are the table every
// Pajatso page stands at (classic/table.js); this is what is only here: a lever
// that aims a stream, a chute under a finger, and the band.
// English only while it is a first slice, whatever the browser speaks. (The
// storage keys keep the working name they were first saved under.)
import { T } from './run.js?v=11';
import { Vaults, VAULTS, RELICS } from './vault.js?v=11';
import { relicIcon } from './art.js?v=11';
import { SlayerView, BED } from './view.js?v=11';
import { Kit, Conductor } from './sound.js?v=11';
import { react, ladder } from './show.js?v=11';
import { mountTable, store, $, buzz, seedFrom, params } from '../classic/table.js?v=11';
import { extend, _STR } from '../classic/lang.js?v=11';
import { isMuted } from '../audio.js?v=11';
import { PUSHER } from '../pusher.js?v=11';

extend({ en: {
  kPull: 'Pull the <b>lever</b> down and let go. Every coin charges the machine, and one that pays charges it <b>twice</b>.',
  kFever: 'Now it is <b>pachinko</b>. Slide the lever to aim the stream. <b>START</b> raises the multiplier. When it is high, go for the <b>flap</b> or the gold <b>20</b>. Every vault has a different board.',
  kPour: 'Slide a finger to aim the <b>chute</b>. Drop the coins behind <b>Toko’s token</b> and push it over the edge.',
} });
extend({ fi: _STR.en, ja: _STR.en });

// the run is five numbers, kept whenever a door has been gone through: a phone
// that closes the page comes back to the same vault
const saved = params.has('seed') ? null : store.get('pajatso.koko.run', null);
const wheelOn = () => store.get('pajatso.koko.wheel', true);
let run = new Vaults(saved?.depth ? saved : { seed: seedFrom(), wheel: wheelOn() }), game = run.machine(), at = 'machine';
const fmt = n => Math.round(n).toLocaleString('en-US'), HEAP = 110000;
const view = new SlayerView($('gl'), game.L, { low: params.get('q') === 'low' });
view.enter(run.depth, fmt(run.price), run.won / HEAP); if (run.depth) view.restart(game.L);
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
  onBegin() { wakeSound(); announce(); },
  blocked: () => at !== 'machine' || !['charge', 'fever'].includes(game.stage),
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
    case 'brake': buzz(40); break;
    case 'notch': if (ev.v < 0.3) buzz(6); break;
    case 'prize': buzz(ev.n > 1 ? [60, 40, 60, 40, 200] : [200]); table.toast(ev.n > 1 ? `×${ev.n}` : 'NOTHING', ev.n > 1 ? `+${fmt(ev.gain)}` : 'the skull keeps its mouth shut', 'neon', 2000); break;
    case 'collect': if (ev.kind !== 'token' && game.stage === 'avalanche') buzz(5); break;
    case 'stage':
      if (ev.stage === 'fever') { game.aim = 0.2; table.toast('FEVER', 'slide the lever to aim', 'neon', 1500); table.tip('fever'); }
      if (ev.stage === 'pour') { table.toast(`${game.poured} AT STAKE`, 'you keep what goes over the edge', 'neon', 1900); table.tip('pour'); }
      if (ev.stage === 'avalanche') { buzz([200, 60, 400]); table.toast('AVALANCHE', `every coin ×${game.payX} · tap for more`, 'neon', 2000); $('tip').hidden = true; }
      if (ev.stage === 'wheel') { buzz(60); table.toast('TOKO’S<br>WHEEL', 'tap to stop it', 'neon', 1300); }
      if (ev.stage === 'done') { run.take(game.total); const best = Math.max(run.won, store.get('pajatso.koko.best', 0)); game.record = run.won >= best && run.won > 0; store.set('pajatso.koko.best', best); }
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
  if (game.stage === 'wheel') game.tap();
});
addEventListener('pointermove', ev => { if (game.stage === 'pour' && (steering || ev.pointerType === 'mouse')) aimChute(ev); });
addEventListener('pointerup', () => { steering = false; });
const down = new Set();
function key(ev) {
  if (!table.st.started || table.st.paused) return false;
  const k = ev.key;
  if (at === 'pick') { const n = '123'.indexOf(k); if (n >= 0) document.querySelectorAll('.relic')[n]?.click(); else if (/^Arrow/.test(k)) { ev.preventDefault(); move(/Right|Down/.test(k) ? 1 : -1); } return true; }
  if (game.stage === 'done' && (k === 'Enter' || k === ' ')) { ev.preventDefault(); if (!ev.repeat) onward(); return true; }
  if (game.stage === 'charge' || !/^(Arrow|[adws ]$|Enter)/i.test(k)) return false;
  ev.preventDefault(); down.add(k.toLowerCase());
  if ((k === ' ' || k === 'Enter') && !ev.repeat) { game.shove(); game.tap(); }
  return true;
}
addEventListener('keyup', ev => down.delete(ev.key.toLowerCase()));
addEventListener('blur', () => down.clear());
function padPress(i) {
  if (at === 'pick' && i >= 12 && i <= 15) { move(i === 13 || i === 15 ? 1 : -1); return true; }
  if (game.stage === 'charge') return false;
  if (i === 0) { if (at === 'pick') document.activeElement?.closest('.relic')?.click(); else if (game.stage === 'done') onward(); else { game.shove(); game.tap(); } }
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
const icons = {}, icon = id => icons[id] ??= relicIcon(id).toDataURL();
const kept = () => run.relics.length ? `<div class="kept">${run.relics.map(r => `<img src="${icon(r)}" alt="${RELICS[r].name}" title="${RELICS[r].name}: ${RELICS[r].text}">`).join('')}</div>` : '';
// where to aim on this board; at the top of the ladder START is worth nothing
const aims = () => { const [up, cash] = game.L.hint ?? ['<b>Soft</b> for START', '<b>Hard</b> for the flap']; return `<div class="say">${game.mult >= game.R.maxMult ? `<b>×${game.mult}, the top.</b> Now cash it:` : `${up} (now ×${game.mult})`}<br>${cash}</div>`; };
const PAID = ['pour', 'avalanche', 'wheel', 'done'];
function side() {
  switch (game.stage) {
    case 'charge': return `<div class="lead">CHARGE</div>${pips()}${kept()}<div class="say">${run.depth ? `<b>${run.vault.name}</b><br>${run.vault.rule}` : 'Every coin charges it. A win charges it twice.'}</div>`;
    case 'transform': return '';
    case 'fever': return `<div class="lead">FEVER <b>${Math.ceil(game.feverLeft)}</b></div>${aims()}`;
    case 'pour': return `<div class="lead">${game.queue.length ? `${game.queue.length} coins to drop` : 'Push it over'}</div><div class="say">Aim behind the pink token. Get it over the edge.</div><button class="act" id="bang" ${game.shoves ? '' : 'disabled'}>BANG THE MACHINE<small>${game.shoves ? `${game.shoves} left` : 'none left'}</small></button>`;
    case 'wheel': return game.prize ? '' : game.braking ? '<div class="lead">Come on…</div>' : '<div class="tapit">STOP IT!</div>';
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
  const won = Math.round(PAID.includes(game.stage) ? game.total : game.hopper);
  // what the door still wants, counting down while you win
  const short = Math.max(0, run.price - run.bank - (PAID.includes(game.stage) && game.stage !== 'done' ? game.total : 0)), door = at !== 'machine' || view.paidT != null ? 'OPEN' : short ? fmt(short) : 'PAID';
  const h = side() + '|' + won + game.stage + door + run.depth;
  if (h !== lastHud) {
    lastHud = h; $('side').innerHTML = side(); $('won').textContent = fmt(won); $('wonL').textContent = PAID.includes(game.stage) ? 'Won' : 'Hopper'; document.body.dataset.stage = game.stage;
    $('doorL').textContent = `Door ${run.depth + 1} of ${VAULTS.length}`; $('door').textContent = door; $('door').classList.toggle('ok', !short);
    $('bang')?.addEventListener('pointerdown', ev => { ev.stopPropagation(); game.shove(); });
  }
  document.documentElement.style.setProperty('--mood', ladder(game.stage === 'charge' ? game.charge - 1 : game.stage === 'fever' ? Math.floor((game.mult - 1) * 4 / 7) : 4, st.time));
  if (at === 'machine' && game.stage === 'done' && game.t > (game.prize ? 1.2 : 2.6)) showEnd();
  if (at === 'door' && view.paidT > 3.9 && view.fadeTo == null && view.fade === 1) view.fadeTo = 0;
  if (at === 'door' && view.paidT > 4.7) run.last ? showSlain() : showPick();
  // a phone that cannot keep up gives away sharpness first, then the glow
  if (st.started && !st.paused && document.visibilityState === 'visible' && step < 2 && !params.has('q')) {
    frames++; if (dt > 0.03) slowFrames++;
    if (frames >= 90) { if (slowFrames > 55) { step++; if (step === 1) { view.renderer.setPixelRatio(1); view.resize(); } else view.post.on = false; } frames = slowFrames = 0; }
  }
}
// ── between machines ──
const show = (id, on) => { $(id).hidden = !on; };
function showEnd() {
  at = 'end'; const ok = run.canPay, best = store.get('pajatso.koko.best', 0);
  $('endNote').textContent = ok ? `Vault ${run.depth + 1} · ${run.vault.name}` : 'The door stays shut';
  $('endWon').textContent = fmt(game.total);
  $('endMore').innerHTML = `${game.tokenOut ? '' : 'The token stayed on the edge. So close.<br>'}In the bank <b>${fmt(run.bank)}</b> · the door wants <b>${fmt(run.price)}</b>${ok ? '' : `<br>${fmt(run.price - run.bank)} short. You took ${fmt(run.won)} on this run${game.record ? ', your best yet' : ` · best ${fmt(best)}`}`}`;
  $('again').textContent = ok ? 'PAY THE DOOR' : 'START A NEW RUN';
  if (!ok) { play('shut'); store.set('pajatso.koko.run', null); }
  show('end', true); $('again').focus({ preventScroll: true });
}
// the one button that means "carry on", wherever the run is
function onward() {
  if (at === 'slain') return fresh();
  if (at !== 'end') return;
  if (!run.pay()) return fresh();
  at = 'door'; show('end', false); view.payDoor(); play('door'); buzz([20, 900, 40, 700, 200]); lastHud = '';
}
function showPick() {
  at = 'pick'; view.fade = 0; const next = VAULTS[run.depth + 1];
  $('pickNext').innerHTML = `Next: <b>${next.name}</b>. ${next.rule}`;
  $('cards').innerHTML = run.offer().map(id => `<button class="relic" data-id="${id}"><img src="${icon(id)}" alt=""><span><b>${RELICS[id].name}</b>${RELICS[id].text}</span></button>`).join('');
  for (const b of document.querySelectorAll('.relic')) b.addEventListener('click', () => choose(b.dataset.id));
  show('pick', true); document.querySelector('.relic').focus({ preventScroll: true });
}
function move(d) { const c = [...document.querySelectorAll('.relic')], i = c.indexOf(document.activeElement); c[(i + d + c.length) % c.length]?.focus(); }
function choose(id) {
  if (at !== 'pick') return;
  run.enter(id); store.set('pajatso.koko.run', run.save()); play('relic'); buzz(30); show('pick', false); seat(); announce();
}
function showSlain() {
  at = 'slain'; view.fade = 0; store.set('pajatso.koko.run', null); store.set('pajatso.koko.slain', store.get('pajatso.koko.slain', 0) + 1);
  $('slainWon').textContent = fmt(run.won); $('slainMore').innerHTML = `coins out of five vaults, and ${fmt(run.bank)} left over.<br>${run.relics.map(r => RELICS[r].name.toLowerCase()).join(', ')}`;
  play('final'); show('slain', true); $('more').focus({ preventScroll: true });
}
function seat() {
  at = 'machine'; wheelWords(); game = run.machine(); view.enter(run.depth, fmt(run.price), run.won / HEAP); view.restart(game.L);
  for (const id of ['end', 'paused', 'pick', 'slain']) show(id, false); table.st.paused = false; table.st.power = 0; lastHud = '';
}
function announce() { table.toast(`VAULT ${run.depth + 1}`, `${run.vault.name}<br>the door wants ${fmt(run.price)}`, 'neon', 2300); }
function fresh() { store.set('pajatso.koko.run', null); run = new Vaults({ seed: params.has('seed') ? Number(params.get('seed')) : Date.now() % 1e9, wheel: wheelOn() }); seat(); announce(); }
const wheelWords = () => { $('wheelSw').textContent = `TOKO’S WHEEL: ${wheelOn() ? 'ON' : 'OFF'}`; $('wheelSw').setAttribute('aria-pressed', String(wheelOn())); $('wheelNote').hidden = wheelOn() === run.wheel; };
$('wheelSw').addEventListener('click', () => { store.set('pajatso.koko.wheel', !wheelOn()); wheelWords(); }); wheelWords();
$('again').addEventListener('click', onward); $('more').addEventListener('click', fresh); $('restart').addEventListener('click', fresh);
if (run.depth) { $('start').textContent = `GO ON · VAULT ${run.depth + 1}`; show('anew', true); $('anew').addEventListener('click', () => { fresh(); $('start').click(); }); }

// the seam: `skip(stage)` plays the machine itself up to a stage
window.__cs = {
  get game() { return game; }, get run() { return run; }, get at() { return at; }, view, table, T, get kit() { return kit; },
  debug: {
    pull: p => game.pull(p),
    advance(s) { for (let x = 0; x < s; x += 1 / 30) table.advance(1 / 30); },
    skip(stage) { let n = 0; while (game.stage !== stage && n++ < 9000) { if (game.canPull) game.pull(0.3); if (game.stage === 'pour') { game.steer(game.token.x / 20); if (game.waitT > 1.5) game.shove(); } if (game.stage === 'wheel') game.tap(); table.advance(1 / 30); } return game.stage; },
    vault(depth, relics = [], bank = 0) { run = new Vaults({ seed: run.seed, depth, relics, bank, wheel: run.wheel }); seat(); return run.rules(); },
  },
};
