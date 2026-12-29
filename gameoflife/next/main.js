// The Game of Life 2.0. A front page that is already a place, a walk through
// three of them, an invitation outside, and an almanac of what you met.
import { Buf, W, H, TOP, ROWS, setTall, hex, span } from './buf.js';
import { World } from './world.js';
import { PLACES, byId, walk } from './places.js';
import { WORDS, write } from './words.js';
import * as music from './music.js';
import * as pocket from './pocket.js';
import { light, weather } from './living.js';
import { Own, THINGS } from './own.js';
import * as store from '../js/storage.js?v=42';
import { t as old, setLang } from '../js/i18n.js?v=42';
import { pickInterlude, season, guessHemisphere } from '../js/nature.js?v=42';

const OLD = '../index.html', HUB = '../../', $ = id => document.getElementById(id), PALE = hex('#fffaf0'), INK = hex('#1b1620');
const UI = {
  book: { en: 'Almanac', fi: 'Almanakka', ja: 'こよみ' }, close: { en: 'Close', fi: 'Sulje', ja: '閉じる' }, none: { en: 'The places you meet are kept here.', fi: 'Kohtaamasi paikat säilyvät täällä.', ja: '出会った場所が、ここに残ります。' },
  longer: { en: 'Older stories', fi: 'Vanhoja tarinoita', ja: 'むかしの話' }, out: { en: 'Times you went outside', fi: 'Kertoja, kun lähdit ulos', ja: '外へ出た回数' }, lang: { en: 'Language', fi: 'Kieli', ja: '言語' }, sound: { en: 'Sound', fi: 'Ääni', ja: '音' }, on: { en: 'On', fi: 'Päällä', ja: 'あり' }, off: { en: 'Off', fi: 'Pois', ja: 'なし' },
  half: { en: 'Seasons', fi: 'Vuodenajat', ja: '季節' }, n: { en: 'Northern', fi: 'Pohjoinen', ja: '北半球' }, s: { en: 'Southern', fi: 'Eteläinen', ja: '南半球' }, front: { en: 'Back to the front page', fi: 'Takaisin alkuun', ja: '最初の画面へ' }, all: { en: 'All 28 older pieces', fi: 'Kaikki 28 vanhaa', ja: 'むかしの28編' },
  kept: { en: 'Kept on this device. It opens without a signal.', fi: 'Tallessa tässä laitteessa. Aukeaa ilman verkkoa.', ja: 'この端末に保存済み。電波がなくても開けます。' }, home: { en: 'Add to home screen', fi: 'Lisää aloitusnäyttöön', ja: 'ホーム画面に追加' },
  voice: { en: 'The music gains a voice each time, up to five.', fi: 'Joka kerralla musiikki saa uuden äänen, viiteen asti.', ja: '出かけるたび、音がひとつ増えます。五つまで。' },
  own: { en: 'A place of your own', fi: 'Oma paikkasi', ja: 'あなたの場所' }, ownp: { en: 'Go outside first. Then choose three things you saw.', fi: 'Käy ensin ulkona. Valitse sitten kolme asiaa, jotka näit.', ja: 'まず、外へ。それから、見たものを三つ。' },
  saw: { en: 'What did you see?', fi: 'Mitä näit?', ja: 'なにを見ましたか。' }, three: { en: 'Three things make a place.', fi: 'Kolmesta asiasta syntyy paikka.', ja: '三つで、ひとつの場所になります。' }, pick: { en: 'Choose', fi: 'Valitse', ja: 'えらぶ' }, nah: { en: 'Not today', fi: 'Ei tänään', ja: '今日はやめておく' },
  say: { en: 'A line of your own, if you like', fi: 'Oma rivi, jos haluat', ja: 'よければ、ひとこと' }, keep: { en: 'Keep it', fi: 'Säilytä', ja: 'のこす' }, change: { en: 'Change it', fi: 'Muuta', ja: '変える' }, drop: { en: 'Remove this page', fi: 'Poista sivu', ja: 'このページを消す' }, visit: { en: 'Visit', fi: 'Käy siellä', ja: '行ってみる' },
  arcade: { en: 'The arcade', fi: 'Pelihalliin', ja: 'アーケードへ' }, bye: { en: 'This can wait.', fi: 'Tämä voi odottaa.', ja: 'ここは、待てます。' }, title: { en: ['The Game', 'of Life'], fi: ['The Game', 'of Life'], ja: ['The Game', 'of Life'] },
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = store.getState().lang || navigator.language.slice(0, 2); if (!UI.book[lang]) lang = 'en';
if (!store.hemiSet()) store.setHemi(guessHemisphere());
const u = k => UI[k][lang], now = () => season(new Date(), store.getHemi()), met = () => store.getState().completions.filter(m => m.id.startsWith('2.')).map(m => ({ id: m.id.slice(2), ts: m.ts }));
const c = $('c'), g = c.getContext('2d'); let out, img, world, mode = 'front', ptr = null, held = {}, last = 0, t = 0, noted = '', wide = 0;

// ── the picture is as tall as the screen ────────────────────────────
function fit() {
  const w = innerWidth, h = innerHeight, narrow = w / h < .565, pw = narrow ? w : Math.round(h * W / H); if (w === wide && Math.abs(h - fit.h) < 120) return false; wide = w; fit.h = h; // a toolbar sliding away is not a new screen
  const probe = document.createElement('i'); probe.style.cssText = 'position:fixed;height:100lvh'; document.body.append(probe); const full = Math.max(h, probe.offsetHeight); probe.remove();
  setTall(narrow ? Math.ceil(full * W / pw) - H : 0); c.width = W; c.height = ROWS; fit.w = pw; size(); document.documentElement.style.setProperty('--w', pw + 'px');
  out = new Buf(); img = new ImageData(new Uint8ClampedArray(out.d.buffer), W, ROWS); return true;
}
// while you choose, the whole picture stands above the choices
function size() {
  const s = $('own'), beside = innerWidth > innerHeight && innerHeight <= 560, up = s.hidden || beside ? 0 : s.offsetHeight, w = up ? Math.min(fit.w, (innerHeight - up) * W / H) : fit.w;
  $('stage').style.paddingBottom = up + 'px'; c.style.width = w + 'px'; c.style.height = w * ROWS / W + 'px';
}
new ResizeObserver(() => size()).observe($('own'));
// what each place kept from last time; ?hour=22&air=rain is for looking at the others
const KEPT = 'gol2Places', ask4 = new URLSearchParams(location.search), recall = () => { try { return JSON.parse(localStorage.getItem(KEPT)) || {}; } catch { return {}; } };
const keep = (id, s) => { const k = s.keep?.(); if (k) try { localStorage.setItem(KEPT, JSON.stringify({ ...recall(), [id]: k })); } catch { /* private window */ } };
const outside = () => { const d = new Date(), h = ask4.get('hour'); return { mem: recall(), light: light(h === null ? d.getHours() : +h, now()), air: p => ask4.has('air') ? (p.air?.includes(ask4.get('air')) ? ask4.get('air') : null) : weather(p, d, now()) }; };
function set(first = null) { world = new World(lang, walk(met(), now(), Math.random, first), true, outside()); world.calm = calm; world.mute = true; }
function front(first) { mode = 'front'; t = 0; $('ask').hidden = $('own').hidden = true; mine = null; size(); ptr = null; set(first); music.go(null); if (!first) back(); }
function begin() { mode = 'walk'; t = 0; world.mute = false; world.age = 0; music.mute(!store.soundOn()); music.grow(store.gardenVoices()); music.start(); music.go(world.place.id); music.wet(world.out.air(world.place) === 'rain'); }
const heard = new WeakSet();
function step(dt) {
  const hand = ptr?.fresh && dt ? { ...ptr, down: true } : ptr; if (dt && ptr) ptr.fresh = false; // a tap shorter than a frame is still a tap
  t += dt; const busy = mode === 'walk' || mode === 'own'; if ($('home').hidden !== busy) $('home').hidden = busy; if (mode === 'own') return mine.scene.step(dt, hand, music.say); world.step(dt, mode === 'walk' ? hand : null, mode === 'walk' ? (n, to) => { music.say(n, to); if (to) music.wet(world.out.air(byId(to)) === 'rain'); } : undefined);
  if (mode === 'walk' && world.now.done && !heard.has(world.now)) { heard.add(world.now); store.recordCompletion('2.' + world.place.id); keep(world.place.id, world.now); }
  if (mode === 'walk' && world.over) { mode = 'ask'; t = 0; world.mute = true; ptr = null; ask(); }
}
// ── the way out ─────────────────────────────────────────────────────
// (an evening invitation is read indoors, so it does not say 'go outside')
function ask() {
  const p = pickInterlude(store.getState().natureIdx, new Date(), store.getHemi()); $('ask-t').textContent = p.textKey.includes('.eve.') ? old('nat.title') : WORDS.out[lang]; $('ask-p').textContent = old(p.textKey) + (p.artNote ? '\n\n' + old('nat.eve.art') : '');
  $('ask-q').hidden = !p.poem; if (p.poem) $('ask-q').textContent = p.poem.body[lang] + '\n' + p.poem.author; $('yes').textContent = old('nat.accept'); $('no').textContent = old('nat.later'); $('yes').hidden = $('no').hidden = false; $('ask').hidden = false; if (keyed) $('yes').focus();
}
$('yes').onclick = () => { if (mode === 'back') return own(); if (!pickInterlude(store.getState().natureIdx, new Date(), store.getHemi()).textKey.includes('.eve.')) went(Date.now()); store.consumeInterlude(); music.go(null); $('ask-p').textContent = u('bye'); $('ask-q').hidden = $('yes').hidden = $('no').hidden = true; mode = 'gone'; t = 0; };
$('no').onclick = () => front();
// ── a place of your own: asked once, after you have really been out ──
const OUT = 'gol2Out', PAGES = 'gol2Own', AWAY = 10 * 60e3; let mine = null, spare = [];
const went = ts => { try { ts ? localStorage.setItem(OUT, ts) : localStorage.removeItem(OUT); } catch { /* private window */ } };
const pages = () => { try { return JSON.parse(localStorage.getItem(PAGES)) || spare; } catch { return spare; } }, bind = list => { spare = list; try { localStorage.setItem(PAGES, JSON.stringify(list)); } catch { /* kept until the window closes */ } };
function back(again) {
  let ts = 0; try { ts = +localStorage.getItem(OUT); } catch { /* private window */ } if (!again && (!ts || Date.now() - ts < AWAY)) return; went(0); mode = 'back'; t = 0; ptr = null;
  $('ask-t').textContent = u('saw'); $('ask-p').textContent = u('three'); $('ask-q').hidden = true; $('yes').textContent = u('pick'); $('no').textContent = u('nah'); $('yes').hidden = $('no').hidden = $('ask').hidden = false; if (keyed) $('yes').focus();
}
// `page` is one you kept; without it, a new one. `from`: opened from the almanac
function own(page, from) {
  const seed = Math.random() * 1e6 | 0; mode = 'own'; t = 0; ptr = null; $('ask').hidden = true; mine = { page: page ? { ...page } : { things: [], season: now(), light: outside().light, seed, say: '', ts: Date.now() }, old: page, from, edit: !page };
  music.mute(!store.soundOn()); music.grow(store.gardenVoices()); music.start(); music.go('own'); build(); sheet(); if (keyed) $('own').querySelector('button').focus();
}
function build() { mine.scene = new Own(mine.page); music.wet(mine.page.things.includes('rain')); }
const names = p => p.things.map(k => THINGS[k][lang]).join(lang === 'ja' ? '、' : ', ');
function sheet() {
  const { page, edit, old: was } = mine, box = $('own-things'), at0 = box.scrollTop; $('own').hidden = false; $('own').className = edit ? '' : 'view'; $('own-t').textContent = edit ? u('saw') : page.say || names(page); $('own-p').textContent = edit ? u('three') : new Date(page.ts).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' });
  box.hidden = $('own-say').hidden = !edit; $('own-say').placeholder = $('own-say').ariaLabel = u('say'); if (document.activeElement !== $('own-say')) $('own-say').value = page.say;
  if (edit) { if (box.children.length !== Object.keys(THINGS).length) box.replaceChildren(...Object.keys(THINGS).map(k => el('button', ' ', { id: 'see-' + k, onclick: () => choose(k) }))); for (const k in THINGS) { const e = $('see-' + k); e.textContent = THINGS[k][lang]; e.ariaPressed = String(page.things.includes(k)); } box.scrollTop = at0; }
  const gone = edit && was && !page.things.length; $('own-yes').textContent = u(gone ? 'drop' : edit ? 'keep' : 'change'); $('own-yes').disabled = edit && !was && !page.things.length; $('own-no').textContent = u('close'); size();
}
// a fourth thing takes the place of the first
function choose(k) { const p = mine.page; p.things = p.things.includes(k) ? p.things.filter(q => q !== k) : [...p.things, k].slice(-3); build(); music.say(p.things.includes(k) ? 'life' + p.things.length * 2 : 'stone'); sheet(); }
$('own-say').oninput = e => { mine.page.say = e.target.value; }; $('own-say').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); };
$('own-yes').onclick = () => {
  if (!mine.edit) { mine.edit = true; return sheet(); } const p = mine.page, list = pages(), i = mine.old ? list.findIndex(q => q.ts === p.ts) : -1; p.say = p.say.trim();
  if (!p.things.length) { bind(list.filter(q => q.ts !== p.ts)); return leave(); } if (i < 0) list.push(p); else list[i] = p; bind(list); mine.old = { ...p }; mine.edit = false; $('own-say').blur(); music.say('sky'); sheet(); if (keyed) $('own-yes').focus();
};
function leave() { const from = mine.from; front(); if (from) { $('more').click(); $('saw').scrollIntoView({ block: 'center' }); if (keyed) $('saw').focus(); } }
$('own-no').onclick = () => { if (mine.edit && mine.old) { mine.page = { ...mine.old }; mine.edit = false; build(); sheet(); } else leave(); };
// ── the almanac ─────────────────────────────────────────────────────
const el = (tag, text, on = {}) => { const e = document.createElement(tag); if (text) e.textContent = text; return Object.assign(e, on); };
const frame1 = (pic, b) => { pic.width = 90; pic.height = 112; pic.setAttribute('aria-hidden', 'true'); const im = new ImageData(new Uint8ClampedArray(b.d.buffer), W, ROWS), tmp = el('canvas'); tmp.width = W; tmp.height = ROWS; tmp.getContext('2d').putImageData(im, 0, 0); const q = pic.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(tmp, 0, -TOP + 62, W, 224, 0, 0, 90, 112); };
const seenBy = new IntersectionObserver(all => { for (const e of all) if (e.isIntersecting) { seenBy.unobserve(e.target); const s = new Own(e.target.page), b = new Buf(); s.step(.5, null); s.draw(b); frame1(e.target, b); } }, { rootMargin: '200px' }); // a long almanac draws only what you look at
function shelf() {
  const page = $('page'), M = met(), kids = [], head = el('header'), shut = el('button', u('close'), { onclick: () => $('book').close() }); head.append(el('h2', u('book')), shut); kids.push(head);
  const seen = PLACES.filter(p => M.some(m => m.id === p.id)); if (!seen.length) kids.push(el('p', u('none')));
  for (const p of seen) { const a = el('article'), pic = el('canvas'), d = el('div'), kept = recall()[p.id], s = new p.at(kept && { ...kept, album: 1 }), b = new Buf(); for (let i = 0; i < 20; i++) s.step(.05, null, () => {}); s.album?.(); if (s.clear !== undefined) s.clear = .7; s.draw(b); frame1(pic, b);
    d.append(el('h4', p.name[lang]), el('p', p.true[lang].replaceAll('|', lang === 'ja' ? '' : ' '))); const l = el('div', '', { className: 'links' }); for (const id of p.old) l.append(el('a', old(`exp.${id}.name`), { href: `${OLD}#${id}` }), ' '); d.append(l); a.append(pic, d); kids.push(a); }
  kids.push(el('h3', u('own'))); const P = pages(); if (!P.length) kids.push(el('p', u('ownp')));
  for (const p of P) { const a = el('article', '', { className: 'own' }), pic = el('canvas', '', { page: p, width: 90, height: 112 }), d = el('div'); pic.setAttribute('aria-hidden', 'true'); d.append(el('h4', p.say || names(p)), el('p', new Date(p.ts).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })), el('button', u('visit'), { onclick: () => { $('book').close(); own(p, true); } })); a.append(pic, d); kids.push(a); seenBy.observe(pic); }
  kids.push(el('button', u('saw'), { id: 'saw', onclick: () => { $('book').close(); own(null, true); } }));
  const n = store.getState().accepted; if (n) kids.push(el('h3', `${u('out')}: ${n}`), el('p', u('voice')));
  const row = (title, list, cur, fn) => { const s = el('div', '', { className: 'set', role: 'group', ariaLabel: title }); for (const [v, name] of list) s.append(el('button', name, { ariaPressed: String(v === cur), lang: title === u('lang') ? v : '', onclick: () => { fn(v); shelf(); } })); kids.push(el('h3', title), s); };
  row(u('lang'), [['en', 'English'], ['fi', 'Suomi'], ['ja', '日本語']], lang, v => { store.setLangPref(v); speak(v); }); row(u('sound'), [[true, u('on')], [false, u('off')]], store.soundOn(), v => { store.setSoundOn(v); music.mute(!v); }); row(u('half'), [['n', u('n')], ['s', u('s')]], store.getHemi(), v => store.setHemi(v));
  if (pocket.kept) kids.push(el('p', u('kept'), { id: 'kept' })); if (pocket.offer) kids.push(el('button', u('home'), { onclick: async () => { await pocket.add(); shelf(); } }));
  kids.push(el('h3', u('longer'))); const l = el('div', '', { className: 'links' }); l.append(el('a', u('all'), { href: OLD }), ' ', el('a', u('arcade'), { href: HUB })); kids.push(l); if (mode !== 'front') kids.push(el('button', u('front'), { onclick: () => { $('book').close(); front(); } })); page.replaceChildren(...kids);
}
$('more').onclick = () => { ptr = null; shelf(); $('book').showModal(); $('book').scrollTop = 0; music.sleep(true); }; $('book').onclose = () => { music.sleep(false); last = 0; };
function speak(l) { lang = l; setLang(l); document.documentElement.lang = l; $('more').ariaLabel = u('book'); $('home').ariaLabel = u('arcade'); if (world) world.lang = l; if (mode === 'ask') ask(); if (mode === 'back') back(true); if (mode === 'own') sheet(); }
// ── a thumb, a mouse, or the keys ───────────────────────────────────
let keyed = false; const spot = (e, down) => { const r = c.getBoundingClientRect(); ptr = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * ROWS + TOP, down, fresh: ptr?.fresh }; };
const wake = () => { if (mode === 'front' && t > .3) { begin(); return true; } if (mode === 'gone' && t > 1.5) { front(); return true; } return mode !== 'walk' && mode !== 'own'; };
c.onpointerdown = e => { keyed = false; if (!e.isPrimary || wake()) return; try { c.setPointerCapture(e.pointerId); } catch { /* already lifted */ } music.start(); spot(e, true); ptr.fresh = true; };
c.onpointermove = e => { if (e.isPrimary && ptr?.down) spot(e, true); }; c.onpointerup = c.onpointercancel = e => { if (e.isPrimary && ptr) ptr.down = false; }; c.oncontextmenu = e => e.preventDefault();
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
c.onkeydown = e => { keyed = true; if (KEYS[e.key]) { held[e.key] = 1; ptr ??= { x: 90, y: 200, down: false }; e.preventDefault(); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat || wake()) return; ptr ??= { x: 90, y: 200 }; ptr.down = ptr.fresh = true; } };
c.onkeyup = e => { delete held[e.key]; if ((e.key === ' ' || e.key === 'Enter') && ptr) ptr.down = false; }; c.onblur = () => { held = {}; if (ptr) ptr.down = false; };
document.onvisibilitychange = () => { last = 0; if (ptr) ptr.down = false; if (!$('book').open) music.sleep(document.hidden); if (!document.hidden && (mode === 'front' || mode === 'gone')) back(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'own' && !$('book').open) $('own-no').click(); });
addEventListener('resize', () => { if (document.activeElement === $('own-say')) return; if (!fit()) return size(); const p = world.place; if (mode === 'front') return front(p); set(p); if (mode === 'walk') world.mute = false; if (mode === 'own') build(); }); // (a keyboard sliding up is not a new screen)
addEventListener('hashchange', () => { const p = byId(location.hash.slice(1)); if (p) front(p); });
// a controller: the stick is the thumb, A presses it, Y opens the almanac, B backs out
const was = {}; let pads = false; addEventListener('gamepadconnected', () => { pads = true; });
function pad(dt) {
  if (!pads) return; const p = [...navigator.getGamepads()].find(q => q?.connected); if (!p) return; const dead = v => Math.abs(v) < .18 ? 0 : v, B = i => !!p.buttons[i]?.pressed, X = dead(p.axes[0] || 0) + dead(p.axes[2] || 0) + B(15) - B(14), Y = dead(p.axes[1] || 0) + dead(p.axes[3] || 0) + B(13) - B(12), A = B(0) || B(7), hit = (k, on) => { const h = on && !was[k]; was[k] = on; return h; };
  const a = hit('a', A), up = !A && was.up, b = hit('b', B(1)), y = hit('y', B(3)), way = Math.abs(X) > .6 || Math.abs(Y) > .6 ? Math.sign(Math.abs(Y) >= Math.abs(X) ? Y : X) : 0, go = hit('go', !!way), open = $('book').open, sheet = open ? $('page') : !$('ask').hidden ? $('ask') : !$('own').hidden ? $('own') : null;
  was.up = A; if (a || b || y || go) keyed = true; if (y || b && open) return open ? $('book').close() : $('more').click(); if (b && mode === 'own') return $('own-no').click();
  if (sheet) { const all = [...sheet.querySelectorAll('button, a')].filter(e => e.offsetParent && !e.disabled), i = all.indexOf(document.activeElement); if (go) { const e = all[i < 0 ? 0 : (i + way + all.length) % all.length]; e?.focus(); e?.scrollIntoView({ block: 'nearest' }); } if (a) (i < 0 ? all[0] : all[i])?.click(); return; }
  if (a && wake()) { ptr = { x: 90, y: 200, down: false }; return; } if (mode !== 'walk') return; if (X || Y || a) ptr ??= { x: 90, y: 200, down: false }; if (!ptr) return;
  ptr.x = Math.max(0, Math.min(W - 1, ptr.x + X * dt * 130)); ptr.y = Math.max(TOP, Math.min(H - 1, ptr.y + Y * dt * 130)); if (a) ptr.down = ptr.fresh = true; if (up) ptr.down = false;
}
// ── every frame ─────────────────────────────────────────────────────
function draw() {
  (mine?.scene || world).draw(out); if (keyed && ptr && !ptr.down && (mode === 'walk' || mode === 'own')) { out.ring(ptr.x, ptr.y, 14, INK); out.ring(ptr.x, ptr.y, 13, PALE); }
  if (mode === 'front') { const top = TOP + Math.max(40, 40 + (ROWS * c.clientWidth / W - innerHeight) * W / c.clientWidth); u('title').forEach((s, i) => write(out, s, W / 2, top + i * 34, PALE, INK, span(t, .2 + i * .3, 1 + i * .3), 2)); write(out, WORDS.begin[lang], W / 2, 288, PALE, INK, span(t, 1.2, 2)); }
  const line = mode === 'front' ? WORDS.begin[lang] : mode === 'walk' ? world.line.replaceAll('|', ' ') : mode === 'own' ? names(mine.page) : ''; if (line !== noted) { noted = line; if (line) $('line').textContent = line; }
  g.putImageData(img, 0, 0);
}
// a phone that cannot draw sixty pictures a second draws thirty, evenly
let cost = 4, half = false, skip = false;
function frame(ms) { requestAnimationFrame(frame); pad(.0167); if ($('book').open) return; if (half && (skip = !skip)) return; const dt = last ? Math.min(.05, (ms - last) / 1000) : 0; last = ms; if (ptr) for (const k in held) { ptr.x = Math.max(0, Math.min(W, ptr.x + KEYS[k][0] * dt * 95)); ptr.y = Math.max(TOP, Math.min(H, ptr.y + KEYS[k][1] * dt * 95)); } const t0 = performance.now(); step(dt); draw(); cost += (performance.now() - t0 - cost) * .06; half = half ? cost > 7 : cost > 11; }
$('home').href = HUB; speak(lang); fit(); await Promise.race([document.fonts.load('16px Dot', 'Aあ外'), new Promise(r => setTimeout(r, 3000))]).catch(() => {}); front(byId(location.hash.slice(1)));
window.__next = { get world() { return world; }, get mode() { return mode; }, get lang() { return lang; }, get cost() { return cost; }, ptr: () => ptr, front, begin, own, get mine() { return mine; }, PLACES, THINGS };
requestAnimationFrame(frame); pocket.start();
