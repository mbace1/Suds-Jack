// VALOMERKKI: the page. The machine's lever, keys, pad, sound and loop are the
// table every Pajatso page stands at (classic/table.js); this file is the bar
// round it: which way you face, what you can do there, and what is said.
// English only while it is a first slice.

import { Valo, CHARM, DEAL, DATA as D } from './run.js?v=11';
import { BarView, STATIONS } from './view.js?v=11';
import { mountTable, store, $, buzz, seedFrom, mk, sfx, initAudio } from '../classic/table.js?v=11';
import { extend } from '../classic/lang.js?v=11';
import { tokoCanvas } from './art.js?v=11';

extend({ en: {
  vHand: 'Buy a handful of coins. The long one gives you <b>more pulls</b>, the short one <b>more tickets</b>.',
  vPull: 'Pull the <b>lever</b> down and let go. This spring is steady: the same pull lands in nearly the same place.',
  vStacks: 'The <b>tags</b> are what each window has under it. A win takes its number and that stack.',
  vMiss: 'A coin that misses joins the stack it falls on, so a miss feeds the next win.',
  vTill: 'Money in the <b>till</b> earns interest and pays the tab. You cannot take it back out.',
  vBlack: 'The black coin is <b>Toko’s</b>. In a window that pays, he takes what you won this round. For one pull, <b>miss</b>: R and the pot are safe, and a tap still nudges it.',
  vShelf: '<b>Tickets</b> buy charms. Shorter rounds hand out more tickets.',
} });

let game = new Valo({ seed: seedFrom() });
const view = new BarView($('gl'), game.L);
view.setTags(game.own);
let picked = null;                    // the charm or deal being looked at
const LABEL = { till: 'TILL', machine: 'MACHINE', shelf: 'SHELF', door: 'DOOR' };
const m = n => `${mk(n)} mk`;

const table = mountTable({
  game: () => game, view,
  marksKey: 'pajatso.valo.marks',
  tips: { pull: 'vHand', lever: 'vPull', stacks: 'vStacks', miss: 'vMiss', black: 'vBlack', till: 'vTill', shelf: 'vShelf' },
  onEvent, hud,
  onBegin: () => { side(); },
  blocked: () => view.station !== 'machine' || !['idle', 'flight'].includes(game.phase),
  key, padPress,
});

// ── turning round ────────────────────────────────────────────────────────
function turn(id) {
  if (game.inFlight || ['fell', 'won'].includes(game.phase) || id === view.station) return;
  view.turnTo(id); picked = null; $('tip').hidden = true;
  sfx.beep();
  if (id === 'till') table.tip('till');
  if (id === 'shelf') table.tip('shelf');
  side();
}
const turnBy = n => turn(STATIONS[(STATIONS.indexOf(view.station) + n + STATIONS.length) % STATIONS.length]);
$('nav').innerHTML = STATIONS.map(id => `<button data-go="${id}">${LABEL[id]}</button>`).join('');
$('nav').addEventListener('click', ev => { const b = ev.target.closest('[data-go]'); if (b) { initAudio(); turn(b.dataset.go); } });
let from = null;
$('gl').addEventListener('pointerdown', ev => { from = game.inFlight ? null : { x: ev.clientX, y: ev.clientY }; });
$('gl').addEventListener('pointerup', ev => {
  if (!from || !table.st.started || table.st.paused) return;
  const dx = ev.clientX - from.x, dy = ev.clientY - from.y; from = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) return turnBy(dx < 0 ? 1 : -1);
  if (Math.hypot(dx, dy) < 12) {
    const id = view.charmAt(ev.clientX, ev.clientY);
    if (id) { picked = id; side(); } else if (view.station === 'door' && game.phase === 'phone') { sfx.voice(); }
  }
});
function key(ev) {
  if (!table.st.started || table.st.paused || !$('end').hidden || game.inFlight || ev.repeat) return false;
  if (ev.key === 'ArrowLeft' || ev.key === 'q') { ev.preventDefault(); turnBy(-1); return true; }
  if (ev.key === 'ArrowRight' || ev.key === 'e') { ev.preventDefault(); turnBy(1); return true; }
  return false;
}
// a pad: LB / RB turn, the d-pad walks the buttons, A presses the one it is on
function padPress(i) {
  if (!$('end').hidden) { if (i === 0) $('again')?.click(); return true; }
  if (game.inFlight) return false;
  if (i === 4 || i === 5) { turnBy(i === 4 ? -1 : 1); return true; }
  const list = [...$('side').querySelectorAll('button:not(:disabled)')], at = list.indexOf(document.activeElement);
  if (i >= 12 && i <= 15 && list.length) { list[(at + (i === 12 || i === 14 ? -1 : 1) + list.length) % list.length].focus(); return true; }
  if (i === 0 && !(view.station === 'machine' && game.phase === 'idle')) { (list[at] ?? list[0])?.click(); return true; }
  return false;
}

// ── the panel: what you can do where you are facing ──────────────────────
const dueIn = () => game.phase === 'due' ? 'due NOW' : game.roundsLeft === 1 ? 'due after this round' : `due in ${game.roundsLeft} rounds`;
const tabLine = () => {
  const got = Math.min(100, 100 * game.till / game.tab), could = Math.min(100 - got, 100 * game.coins / game.tab);
  return `<div class="tab">Tab <b>${mk(game.till)} / ${mk(game.tab)}</b> ${dueIn()}<span class="bar"><i class="got" style="width:${got}%"></i><i class="could" style="width:${could}%"></i></span></div>`;
};
const act = (id, big, small = '', o = {}) => `<button class="act ${o.cls ?? ''}" data-act="${id}" ${o.off ? 'disabled' : ''}>${big}${small ? `<small>${small}</small>` : ''}</button>`;
const PANELS = {
  machine() {
    if (game.phase === 'choose') {
      return `${tabLine()}<div class="acts">${game.hands().filter(h => h.ok || h.id !== 'pity').map(h => act(`hand:${h.id}`,
        h.id === 'pity' ? `${h.coins} COINS, ON THE HOUSE` : `${h.coins} COINS`, h.id === 'pity' ? 'the barman sighs' : `${h.cost} mk · +${h.tickets} ticket${h.tickets > 1 ? 's' : ''}`,
        { off: !h.ok, cls: h.id === 'short' ? 'gold' : '' })).join('')}</div>`;
    }
    if (game.phase === 'due') return `<div class="say">The lights are flashing. The tab is due.</div>${act('go:till', 'TURN TO THE TILL')}`;
    if (game.phase === 'phone') return `<div class="say toko">A phone is ringing by the door.</div>${act('go:door', 'TURN TO THE DOOR')}`;
    if (game.black) return `<div class="say toko"><b>Toko’s coin is next.</b> ${game.atStake > 0 ? `If it pays, he takes <b>${m(game.atStake)}</b>.` : 'Nothing on you to take, this time.'} Miss, and he owes you ${D.TOKO.nerve + game.rules.nerve} ticket${D.TOKO.nerve + game.rules.nerve > 1 ? 's' : ''}.</div>${tabLine()}`;
    return `<div id="coinsLeft">${game.hand} <small>coin${game.hand === 1 ? '' : 's'} left · round ${game.round} of ${D.ROUNDS}</small></div>${game.risk > 0 ? `<div class="tab">Won and not in the till: <b>${mk(Math.min(game.coins, game.risk))}</b></div>` : ''}${tabLine()}`;
  },
  till() {
    const need = Math.max(0, game.tab - game.till), open = game.tillOpen;
    if (game.black) return `${tabLine()}<div class="say toko">The barman will not open the till while Toko’s coin is in the machine.</div>${act('go:machine', 'BACK TO THE MACHINE', '', { cls: 'dim' })}`;
    const spare = game.phase === 'due' ? 0 : game.roundsLeft * D.EARLY_TICKETS;
    const line = game.phase === 'due' && game.doomed ? `<div class="say">You are ${m(need - game.coins)} short. The barman looks at the floor under you.</div>` : `${tabLine()}${game.phase === 'due' ? '' : `<div class="tab">Pays ${m(game.nextInterest)} interest at the end of the round.${game.phase === 'idle' ? ' Banking mid-round costs a coin.' : ''}</div>`}`;
    if (game.doomed) return `${line}${act('fall', 'TURN OUT YOUR POCKETS')}`;
    return `${line}<div class="acts">${act('put:5', '+5', '', { cls: 'dim', off: !open || game.coins < 5 })}${need > 0 && game.coins >= need ? act('put:need', `+${mk(need)}`, 'what is owed', { cls: 'dim', off: !open }) : ''}${act('put:all', 'ALL', m(game.coins), { cls: 'dim', off: !open || game.coins <= 0 })}</div>
      ${act('pay', 'PAY THE TAB', game.canPay && spare ? `early: +${spare} tickets` : game.canPay ? 'a lock opens' : need > 0 ? `${m(need)} to go` : 'when your coins are spent', { cls: 'gold', off: !game.canPay })}`;
  },
  shelf() {
    const c = CHARM[picked], mine = game.charms.includes(picked);
    const goods = `<div class="goods">${game.offers.map(id => id ? `<button class="good" data-pick="${id}" aria-pressed="${picked === id}">${CHARM[id].name}<small>${CHARM[id].price} tickets</small></button>` : '<button class="good" disabled>sold</button>').join('')}</div>`;
    if (!c) return `<div class="tab">Yours: <b>${game.charms.length} / ${D.SLOTS}</b> ${game.charms.length ? 'tap one on the hooks to sell it' : 'nothing on the hooks yet'}</div>${goods}${act('reroll', 'ANOTHER LOOK', `${D.REROLL} ticket`, { cls: 'dim', off: !game.shopOpen || game.tickets < D.REROLL })}`;
    const full = game.charms.length >= D.SLOTS;
    return `<div class="say">${c.text}</div>${goods}${mine ? act(`sell:${picked}`, `SELL ${c.name}`, '+1 ticket', { cls: 'dim' })
      : act(`buy:${picked}`, full ? 'YOUR HOOKS ARE FULL' : `BUY ${c.name}`, game.tickets < c.price ? `${c.price - game.tickets} short` : `${c.price} tickets`, { off: !game.canBuy(picked) })}`;
  },
  door() {
    if (game.phase !== 'phone') return `<div class="say">${D.DOOR_LOCKS - game.lock + 1} locks. Each tab you pay opens one.</div>${tabLine()}${act('go:machine', 'BACK TO THE MACHINE', '', { cls: 'dim' })}`;
    if (!game.answered) return `<div class="say toko">The phone on the wall is ringing. Nobody else is here.</div>${act('answer', 'PICK IT UP')}`;
    const d = DEAL[picked];
    return `<div class="say toko">${d ? d.text : D.CALLS[game.lock - 2]}</div><div class="goods">${game.calls.map(id => `<button class="good" data-pick="${id}" aria-pressed="${picked === id}">${DEAL[id].name}</button>`).join('')}</div>${act(`deal:${picked}`, d ? `TAKE IT` : 'PICK ONE', '', { off: !d })}`;
  },
};
let drawn = '';
function side() {
  const html = PANELS[view.station]();
  if (html !== drawn) {
    // keep the keyboard and pad where they were across a redraw
    const was = document.activeElement?.closest?.('#side') ? [...$('side').querySelectorAll('button')].indexOf(document.activeElement) : -1;
    drawn = html; $('side').innerHTML = html;
    if (was >= 0) [...$('side').querySelectorAll('button')][was]?.focus();
  }
  for (const b of $('nav').children) {
    const id = b.dataset.go;
    b.setAttribute('aria-pressed', String(id === view.station));
    b.classList.toggle('call', id !== view.station && ((id === 'door' && game.phase === 'phone') || (id === 'till' && game.phase === 'due')));
  }
  $('lever').hidden = view.station !== 'machine';
  $('lever').classList.toggle('idle', !['idle', 'flight'].includes(game.phase));
}
$('side').addEventListener('click', ev => {
  const p = ev.target.closest('[data-pick]');
  if (p) { initAudio(); picked = picked === p.dataset.pick ? null : p.dataset.pick; sfx.beep(); return side(); }
  const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
  initAudio();
  const [verb, arg] = b.dataset.act.split(':');
  ({
    hand: () => game.buyHand(arg), go: () => turn(arg),
    put: () => game.deposit(arg === 'all' ? game.coins : arg === 'need' ? game.tab - game.till : 5),
    pay: () => game.pay(), fall: () => game.fall(),
    buy: () => { if (game.buy(arg)) picked = null; else sfx.deny(); }, sell: () => { game.sell(arg); picked = null; }, reroll: () => game.reroll(),
    answer: () => { game.answered = true; sfx.voice(); buzz(20); },
    deal: () => { if (game.takeDeal(arg)) { game.answered = false; picked = null; setTimeout(() => turn('machine'), 900); } },
  })[verb]();
  side();
});

let shown = null;
function hud() {
  if (shown != null && game.coins > shown) { const el = $('coins'); el.classList.remove('up'); void el.offsetWidth; el.classList.add('up'); }
  shown = game.coins;
  $('coins').querySelector('b').textContent = mk(game.coins);
  $('tickets').querySelector('b').textContent = game.tickets;
  document.body.classList.toggle('due', game.phase === 'due');
  if (document.body.classList.contains('black') !== game.black) document.body.classList.toggle('black', game.black);
  document.body.classList.toggle('fell', game.phase === 'fell');
  side();
  if (game.phase === 'phone' && !game.answered && table.st.time - (hud.rang ?? -9) > 2.8) { hud.rang = table.st.time; sfx.ring(); buzz([60, 80, 60]); }
}

// ── what happened ────────────────────────────────────────────────────────
view.onLock = () => { sfx.lock(); buzz([30, 40, 90]); };
function onEvent(ev) {
  switch (ev.t) {
    case 'insert': sfx.clink(); break;
    case 'launch': sfx.launch(); buzz(8); break;
    case 'tick': if (ev.what === 'window' || ev.what === 'divider') { sfx.clack(ev.v); if (ev.v > 14) buzz(5); } else sfx.tick(ev.v, ev.x); break;
    case 'rattle': sfx.rattle(); break;
    case 'layout': view.setLayout(game.L); view.setTags(game.own); break;
    case 'round': sfx.lever(); view.clearTray(); table.toast(`ROUND ${game.round}`, `${ev.coins} coins`, '', 1300); $('tip').hidden = true; table.tip('lever'); break;
    case 'ready': if (game.run.shots === 2) table.tip('stacks'); break;
    case 'fed': sfx.hopper(); break;
    case 'win': {
      view.pop(ev.cup); view.catch(ev.x, ev.y);
      if (ev.kind === 'R') { sfx.beep(); buzz(16); table.pop(ev.x, ev.y + 2, 'coin back'); break; }
      const chute = Math.max(0, ev.pay - ev.column);
      view.payout(Math.floor(chute), null, chute % 1 !== 0);
      table.pop(ev.x, ev.y + 2, `+${mk(ev.pay)}${ev.mult > 1 ? ` ×${mk(ev.mult)}` : ''}`);
      if (ev.pay >= 15) {
        sfx.fever(); buzz([60, 40, 60, 40, 120]);
        table.toast(`+${mk(ev.pay)}`, ev.kind === 'potti' ? 'the POTTI, and the stack under it' : `${ev.column} of it was stacked under the window`, 'star', 2200);
        const ks = game.takes(ev.cup), mid = ks.reduce((a, k) => a + game.L.columns[k].x, 0) / ks.length;
        view.focus = { x: Math.max(-14, Math.min(16, mid)), y: 8, halfW: 18 }; setTimeout(() => { view.focus = null; }, 1900);
      } else { sfx.win(ev.pay >= 6 ? 'bell' : 'cherry'); buzz(24); }
      break;
    }
    case 'lost': sfx.miss(); if (ev.kept) view.toPot(ev.column, ev.height, ev.from); if (game.run.shots > 4) table.tip('miss'); break;
    case 'foul': sfx.foul(); table.toast('SHORT', 'the coin rolls back to you', '', 1200); break;
    case 'returned': sfx.beep(); break;
    case 'nudge': sfx.rattle(); buzz(20); table.pop(ev.x, ev.y + 3, `nudge ${'●'.repeat(Math.max(0, ev.left))}`); break;
    case 'tilt': sfx.foul(); buzz([120, 60, 120]); table.toast('TILT', 'the coin is the machine’s', '', 1600); break;
    case 'black': sfx.powerDown(); setTimeout(() => sfx.voice(), 350); buzz([40, 60, 40, 60, 160]); table.toast('TOKO’S COIN', ev.stake > 0 ? `${m(ev.stake)} at stake: miss on purpose` : 'miss on purpose', 'toko', 2000); table.tip('black'); break;
    case 'taken': view.haunt(); sfx.bandit(false); buzz([200, 60, 300]); table.toast(ev.n ? `−${mk(ev.n)}` : 'NOTHING?', ev.n ? 'Toko thanks you' : 'he will be back', 'toko taken', 2200); break;
    case 'dodged': sfx.feverEnd(); buzz(30); table.pop(ev.x, ev.y + 4, `+${ev.tickets} ticket${ev.tickets > 1 ? 's' : ''}`); table.toast('MISSED', 'he pays up', '', 1300); break;
    case 'roundEnd': table.toast(`+${mk(ev.won)}`, `round ${ev.round} over${ev.interest ? ` · the till pays ${m(ev.interest)}` : ''}`, '', 2000); break;
    case 'due': sfx.powerDown(); buzz([200, 100, 200]); setTimeout(() => table.toast('VALOMERKKI', `the tab is due: ${m(game.tab)}`, 'reach', 2600), 2000); break;
    case 'deposit': sfx.deposit(); buzz(14); break;
    case 'bought': case 'sold': sfx.buy(); buzz(20); break;
    case 'reroll': sfx.rattle(); break;
    case 'unlocked': sfx.deposit(); setTimeout(() => { if (game.phase === 'phone' || game.phase === 'won') { view.turnTo('door'); picked = null; side(); } }, 700); break;
    case 'deal': sfx.buy(); break;
    case 'fell': sfx.fall(); buzz([300, 60, 500]); setTimeout(() => ending(false, ev.short), 1700); break;
    case 'won': sfx.door(); setTimeout(() => ending(true), 3600); break;
  }
}
function ending(won, short) {
  if (!$('end').hidden || !['won', 'fell'].includes(game.phase)) return;
  const r = game.run;
  $('endSheet').innerHTML = `<h1 class="t">${won ? 'THREE LOCKS' : 'THE FLOOR OPENS'}</h1>
    <div class="sub">${won ? 'Five to go. This is as far as the first slice reaches.' : `${m(short)} short on lock ${game.lock}`}</div>
    <div class="stats"><span>Coins shot <b>${r.shots}</b></span><span>Won <b>${mk(r.won)}</b></span><span>Biggest win <b>${mk(r.biggest)}</b></span><span>POTTI <b>${r.pottis}</b></span><span>Tabs paid <b>${mk(r.paid)}</b></span><span>Interest <b>${mk(r.interest)}</b></span><span>Toko took <b>${mk(r.taken)}</b></span><span>Toko missed <b>${r.dodged}</b></span></div>
    <div class="btns"><button class="big" id="again">ANOTHER NIGHT</button></div>`;
  $('end').hidden = false;
  store.set('pajatso.valo.best', Math.max(store.get('pajatso.valo.best', 0), game.lock - 1));
  $('again').addEventListener('click', fresh); $('again').focus();
}
function fresh() {
  game = new Valo({ seed: seedFrom() + Math.floor(Math.random() * 1e6) });
  view.setLayout(game.L); view.setTags(game.own); view.clearTray(); view.turnTo('machine');
  picked = null; $('end').hidden = true; table.resume(); hud();
}
$('restart').addEventListener('click', fresh);
// on his pull the lever's knob is his face
document.documentElement.style.setProperty('--toko', `url(${tokoCanvas().toDataURL()})`);

window.__va = {
  get game() { return game; }, view, table, turn,
  get station() { return view.station; },
  debug: { begin: table.begin, pull: p => table.release(p), advance: s => table.advance(s) },
};
window.__pj = { pause: table.pause, resume: table.resume };
