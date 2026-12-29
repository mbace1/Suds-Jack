// THE COIN RUN — one coin, five games, forty-five seconds each.
//
// The arcade keeps the page and lets each game in through the glass: a game
// runs in a frame of its own, the arcade holds the clock, and between two games
// the set changes channel. No game was changed for this and none knows about it.
//
// ROSTER below is the whole of what the run knows about a game: the one thing
// to do in it, said in three languages, and how to get past its title so the
// first second is already play. A game that is not here is simply never drawn.
// `go` runs inside the game's own page and is asked again until it says yes;
// `heavy` ones are left out on a phone.
//
// At the end: which of the five was best? That one tap is a note like any other
// (hub/feedback.js), and it is the most useful thing this page can learn.

import * as feedback from './feedback.js?v=13';

const SECONDS = 45, GAMES = 5, LOOK = 2300, PATIENCE = 25000;

const press = (w, code, key = code) => {
  for (const type of ['keydown', 'keyup']) (w.document.activeElement ?? w.document.body).dispatchEvent(new w.KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }));
  return true;
};
const shown = (w, q) => { const b = w.document.querySelector(q); return !!b && b.getClientRects().length > 0 && w.getComputedStyle(b).visibility !== 'hidden'; };
const tap = (w, q) => { const b = w.document.querySelector(q); if (!b || b.disabled || !b.getClientRects().length) return false; b.click(); return true; };

export const ROSTER = {
  tokodrop: { do: ['Move. Dash. Stay alive.', 'Liiku. Syöksy. Pysy hengissä.', '動け、かわせ、生きのびろ'], go: w => shown(w, '#overlay') ? (press(w, 'Space', ' '), false) : true },
  tokodrop2: { do: ['Shoot. Dash. Stay alive.', 'Ammu. Syöksy. Pysy hengissä.', '撃て、かわせ、生きのびろ'], go: w => { const at = w.document.documentElement.dataset.state; if (w.__toko?.ready && at === 'menu') w.__toko.start(); return at === 'play'; }, heavy: true },
  hyperdagger2: { do: ['Shoot a hole. Dash through it.', 'Ammu reikä. Syöksy läpi.', '穴を開けて、突き抜けろ'], go: w => { const t = w.__two; if (t?.state === 'menu' && !w.__asked && !w.document.getElementById('card').hidden) { w.__asked = true; t.begin(t.S1); } return t?.state === 'play'; }, heavy: true },
  hyperdagger: { do: ['Last as long as you can', 'Kestä niin kauan kuin pystyt', 'できるだけ長く生きろ'], go: w => w.__hd ? (w.__hd.debug.startGame(), true) : false },
  sudsjack: { do: ['Chase the lit bubble. Jump the grime.', 'Seuraa valokuplaa. Hyppää lian yli.', '光る泡を追え、汚れは跳べ'], go: w => w.__sudz?.state().mode === 'play' || (tap(w, '#play'), false) },
  tiny2d: { do: ['Hold downhill. Let go at the lip.', 'Pidä alamäessä. Päästä reunalla.', '下りで押し、縁で離せ'], go: w => tap(w, '#btnEndless') },
  flowsnow: { do: ['Carve through the lanterns.', 'Kaarra lyhtyjen läpi.', '灯籠をくぐれ'], go: w => w.__fs ? (w.__fs.debug.start(), true) : false },
  powder: { do: ['Follow the arrows. Through the ring.', 'Seuraa nuolia. Renkaan läpi.', '矢印を追い、リングをくぐれ'], go: w => w.__pw ? (w.__pw.debug.start(), true) : false, heavy: true },
  concrete: { do: ['Ollie, flip, grind. Bank it.', 'Ollie, flippi, grindi. Talteen.', 'オーリー、フリップ、グラインド'], go: w => tap(w, '#start'), heavy: true },
  skltr: { do: ['Keep moving. It shoots by itself.', 'Pysy liikkeessä. Se ampuu itse.', '動き続けろ、弾は勝手に出る'], go: w => press(w, 'Enter') },
  pajatso: { do: ['Pull the knob. Let go.', 'Vedä nupista. Päästä irti.', 'つまみを引いて、離せ'], go: w => w.__pj ? (w.__pj.debug.begin(), true) : false },
  flashprince: { do: ['Run. Climb. Draw first.', 'Juokse. Kiipeä. Vedä ensin.', '走れ、登れ、先に抜け'], go: w => w.__fp ? (press(w, 'Enter'), true) : false },
  eeri: { do: ['Run to the flag', 'Juokse lipulle', '旗まで走れ'], url: '?skip', go: w => !!w.__eeri },
};
const LANG = { en: 0, fi: 1, ja: 2 };

const el = (tag, cls, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const best = g => { const v = g.score && parseFloat(localStorage.getItem(g.score.key)); return Number.isFinite(v) ? v : null; };
const still = id => new URL(`./tapes/${id}.jpg`, import.meta.url).href;
// only a game that has been filmed has a still; the card is plain for the rest
const films = fetch(new URL('./tapes/tapes.json', import.meta.url)).then(r => r.ok ? r.json() : []).catch(() => []);

// five of them, the ones you have not opened first
export function draw(games, seen = {}, n = GAMES) {
  const small = matchMedia('(pointer: coarse)').matches;
  const can = games.filter(g => ROSTER[g.id] && g.live !== false && !(small && ROSTER[g.id].heavy));
  return [...shuffle(can.filter(g => !seen[g.id])), ...shuffle(can.filter(g => seen[g.id]))].slice(0, n);
}

let now = null;
export const running = () => now;

export function start({ games, t, lang, href, played, coin, tick, done, seconds = SECONDS }) {
  if (now || !games.length) return now;
  const root = el('div', 'run'), bar = el('div', 'run-bar'), name = el('span', 'run-name'), time = el('span', 'run-time'), skip = el('button', 'btn', `[ ${t('run.skip')} ]`), leave = el('button', 'btn', `[ ${t('run.leave')} ]`);
  const stage = el('div', 'run-stage'), card = el('div', 'run-card'), line = el('i', 'run-line');
  skip.type = leave.type = 'button'; time.setAttribute('role', 'timer'); card.setAttribute('role', 'status');
  bar.append(name, time, skip, leave, line); stage.append(card); root.append(bar, stage);
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', t('run.title'));
  document.body.append(root); document.documentElement.classList.add('in-run');
  const from = document.activeElement, log = games.map(g => ({ g, was: best(g), state: '' }));
  let i = -1, frame = null, left = 0, live = false, over = false, last = 0, raf = 0, turn = 0;

  // the browser's own Back leaves the run, not the arcade
  history.pushState({ run: 1 }, '');
  const back = () => close(true);
  addEventListener('popstate', back);

  function close(viaBack = false) {
    if (over) return; over = true; turn++;
    cancelAnimationFrame(raf); removeEventListener('popstate', back); frame?.remove(); root.remove();
    document.documentElement.classList.remove('in-run'); now = null;
    if (!viaBack) history.back();
    from?.focus?.({ preventScroll: true }); done?.(log);
  }

  function show(g, n) {
    card.textContent = ''; card.hidden = false;
    root.style.setProperty('--cab', g.accent); card.style.setProperty('--still', 'none');
    films.then(ids => { if (log[i]?.g === g && ids.includes(g.id)) card.style.setProperty('--still', `url("${still(g.id)}")`); });
    const say = ROSTER[g.id].do[LANG[lang()] ?? 0], keys = el('p', 'run-keys', (g[lang()]?.controls ?? g.controls ?? '').split(' · ').slice(0, 4).join(' · '));
    const dots = el('p', 'run-dots'); log.forEach((_, k) => dots.append(el('i', k < n ? 'was' : k === n ? 'on' : '')));
    card.append(dots, el('p', 'run-title', g.title), el('p', 'run-do', say), keys, el('p', 'run-load', t('run.load')));
    name.textContent = `${n + 1}/${log.length} ${g.title}`; time.textContent = '';
  }

  async function next() {
    const mine = ++turn; live = false; line.style.transform = 'scaleX(1)';
    if (i >= 0 && !log[i].state) log[i].state = 'played';
    frame?.remove(); frame = null; i++;
    if (i >= log.length) return finish();
    const { g } = log[i], r = ROSTER[g.id];
    show(g, i); coin?.(); played(g.id);
    const at = performance.now(), f = frame = el('iframe', 'run-game');
    f.title = g.title; f.allow = 'fullscreen; gamepad; autoplay; xr-spatial-tracking'; f.src = href(g) + (r.url ?? '');
    let home = false;
    f.addEventListener('load', () => {
      if (mine !== turn) return;
      try {
        const w = f.contentWindow, here = new URL('./', location.href).pathname, p = w.location.pathname.replace(/index\.html$/, '');
        // its own way out (HOME, or a held Start) leads to the arcade, which is here
        if (p === here || p.endsWith('/AnotherHUB/')) { home = true; close(); return; }
        const s = w.document.createElement('style'); s.textContent = '.arcade-home, .arcade-toko { display: none !important; }'; w.document.head.append(s);
      } catch { /* a page that will not be looked into still plays */ }
    });
    stage.prepend(f);
    // past the title, then in
    let started = false;
    while (mine === turn && performance.now() - at < PATIENCE) {
      await wait(250);
      const w = f.contentWindow;
      try { if (w?.document?.readyState === 'complete' && w.location.href !== 'about:blank' && performance.now() - at > LOOK) { if ((started = !!r.go(w))) break; } } catch { /* not ready yet */ }
    }
    if (mine !== turn || home) return;
    if (!started) { log[i].state = 'missed'; return next(); }        // it never came up: no seconds lost on it
    await wait(260);
    if (mine !== turn) return;
    card.classList.add('off'); await wait(200); if (mine !== turn) return;
    card.hidden = true; card.classList.remove('off');
    f.focus(); f.contentWindow.focus();
    left = seconds; last = performance.now(); live = true;
  }

  function beat(t0) {
    raf = requestAnimationFrame(beat);
    if (!live) return;
    const dt = Math.min(.25, (t0 - last) / 1000); last = t0;
    if (document.hidden) return;
    const was = Math.ceil(left); left -= Math.max(0, dt);
    const s = Math.max(0, Math.ceil(left));
    if (s !== was || !time.textContent) { time.textContent = `0:${String(s).padStart(2, '0')}`; time.classList.toggle('low', s <= 5); if (s <= 5 && s > 0) tick?.(s); }
    line.style.transform = `scaleX(${Math.max(0, left / seconds)})`;
    if (left <= 0) next();
  }

  function finish() {
    if (!log.some(x => x.state !== 'missed')) return close();           // nothing came up: no questions about it
    turn++; live = false; name.textContent = t('run.over'); time.textContent = ''; skip.hidden = true; line.style.transform = 'scaleX(0)';
    card.hidden = false; card.className = 'run-card end'; card.textContent = '';
    const ask = el('h2', 'run-ask', t('run.best')), list = el('ul', 'run-list'), foot = el('div', 'big-row');
    for (const x of log.filter(x => x.state !== 'missed')) {
      const li = el('li', 'run-got'), pick = el('button', 'run-pick'), pic = el('img'), word = el('span', 'run-word'), after = best(x.g);
      li.style.setProperty('--cab', x.g.accent); pic.src = still(x.g.id); pic.alt = ''; pic.onerror = () => { pic.style.visibility = 'hidden'; }; pick.type = 'button';
      word.append(el('b', '', x.g.title)); if (after !== null && after !== x.was) word.append(el('em', '', t('run.new')));
      pick.append(pic, word); pick.setAttribute('aria-pressed', 'false');
      pick.onclick = () => {
        if (list.dataset.done) return; list.dataset.done = x.g.id;
        pick.setAttribute('aria-pressed', 'true'); li.classList.add('best'); ask.textContent = t('run.thanks', { x: x.g.title });
        feedback.send({ ts: Date.now(), game: x.g.id, kind: 'run', text: `Coin run: picked as the best of ${log.map(y => y.g.id).join(', ')}` });
        more.textContent = `[ ${t('run.more', { x: x.g.title })} ]`; more.href = href(x.g); more.hidden = false; more.style.setProperty('--cab', x.g.accent); more.focus();
      };
      li.append(pick); list.append(li);
    }
    const more = el('a', 'btn play big-play'), again = el('button', 'btn big-coin', `[ ${t('run.again')} ]`), out = el('button', 'btn', `[ ${t('run.floor')} ]`);
    more.hidden = true; again.type = out.type = 'button';
    again.onclick = () => { close(); setTimeout(() => done?.again?.(), 60); }; out.onclick = () => close();
    foot.append(more, again, out); card.append(ask, list, el('p', 'run-tells', t('run.tells')), foot);
    list.querySelector('button')?.focus();
  }

  skip.onclick = () => { if (i < log.length) { if (i >= 0) log[i].state = 'skipped'; next(); } };
  leave.onclick = () => close();
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  raf = requestAnimationFrame(beat);
  now = { root, log, close, next, get i() { return i; }, get left() { return left; }, set left(v) { left = v; }, get live() { return live; }, get frame() { return frame; } };
  leave.focus({ preventScroll: true }); next();
  return now;
}
