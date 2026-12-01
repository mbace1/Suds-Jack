// Radio Free Helsinki — the receiver.

import { PAL, SECTOR_COLOR } from './palette.js?v=74';
import { Post, Reader } from './codec.js?v=74';
import { Package } from './package.js?v=74';
import { SECTORS, STORIES, COPY, ARCHIVED, EPISODES, EPISODE, storyCopy, storyBroadcast,
         parseLine, loadWire, WIRE_INFO } from './stories.js?v=74';
import { t, getLang, setLang, initLang, nextLang, formatDate, LANGS } from './i18n.js?v=74';
import * as audio from './audio.js?v=74';
import { PixelScreen } from './screen.js?v=74';
import { drawVisual, BROLL_KEYS, PANEL_W, PANEL_H } from './visuals.js?v=74';
import * as dead from './deadair.js?v=74';

// CLEAN — the transmission with no second layer on it. `?clean` is what a clip
// export loads, and it does not hide DECODE, it never builds it: no rail
// button, no decode box, no struck spans, no plain readings anywhere in the
// document. That is only possible because the wire now carries the broadcast
// and the annotation as SEPARATE fields (`splitLine` in wire.js); while the
// plain readings lived inside the broadcast string, "off" could only ever mean
// rendered-then-hidden, which is one CSS mistake away from being on screen and
// no basis for an export at all.
const PARAMS = new URLSearchParams(location.search);
const CLEAN = PARAMS.has('clean');
// which morning's broadcast to play. An unknown or absent date plays the
// newest — see loadWire's ladder.
const WANT_DATE = PARAMS.get('date');
// TTS — HELD. `?tts=kokoro` loads js/tts.js, which loads an 82M model from a
// CDN. Without the flag the module is never imported and nothing is fetched;
// see the header of tts.js for why it is not a feature.
const TTS = PARAMS.get('tts') === 'kokoro';
let tts = null;
const ttsMouth = () => (tts ? tts.mouth() : 0);
const ttsSpeak = (p) => {
  if (!tts || !p || p.signoff) return;
  const lang = getLang();
  tts.speak(storyBroadcast(p.story.id, lang).join(' '), lang);
};

const $ = id => document.getElementById(id);
const app = $('app'), gate = $('gate'), feed = $('feed');

let posts = [];
let active = -1;
let reader = null;
let raf = 0, last = performance.now();
let booted = false;

initLang();

{
  const c = gate.querySelector('.noise');
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  let gt = 0;
  (function fuzz() {
    if (gate.classList.contains('gone')) return;
    gt += 1;
    g.fillStyle = PAL.VOID;
    g.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x += 2) {
        if (Math.random() < 0.10) {
          g.fillStyle = Math.random() < 0.3 ? PAL.GREEN_LO : PAL.STATIC;
          g.fillRect(x, y, 2, 1);
        }
      }
    }
    g.fillStyle = PAL.GREEN_DIM;
    for (let x = 0; x < c.width; x++) {
      const v = Math.sin((x + gt) * 0.19) * Math.sin(gt * 0.03) * 6;
      g.fillRect(x, c.height / 2 + v, 1, 1);
    }
    requestAnimationFrame(fuzz);
  })();
}

function el(tag, cls = '', text = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function paintGateLang() {
  $('gateBlurb').textContent = t('gate.blurb');
  $('gateFiction').textContent = t('gate.fiction');
  $('tuneIn').textContent = t('gate.btn');
  for (const b of gate.querySelectorAll('.gate-lang button')) {
    b.classList.toggle('active', b.dataset.lang === getLang());
    b.setAttribute('aria-pressed', String(b.dataset.lang === getLang()));
  }
}

function paintMastLang() {
  const b = $('lang');
  b.textContent = LANGS.find(l => l.code === getLang()).label;
  b.setAttribute('aria-label', t('a11y.lang'));
  $('chDown').setAttribute('aria-label', t('a11y.prevChannel'));
  $('chUp').setAttribute('aria-label', t('a11y.nextChannel'));
  $('sound').setAttribute('aria-label', t('a11y.sound'));
}

function useLang(code) {
  setLang(code);
  paintGateLang();
  if (!booted) return;
  paintMastLang();
  paintWireStatus();
  rebuildFeed();
}

{
  const row = el('div', 'gate-lang');
  for (const l of LANGS) {
    const b = el('button', '', l.label);
    b.dataset.lang = l.code;
    b.onclick = () => useLang(l.code);
    row.appendChild(b);
  }
  gate.appendChild(row);
  paintGateLang();
}

const DECODED_KEY = 'rfhDecoded';
let decodedIds = new Set();
try { decodedIds = new Set(JSON.parse(localStorage.getItem(DECODED_KEY) || '[]')); }
catch { /* private mode */ }
function rememberDecoded(id) {
  if (decodedIds.has(id)) return;
  decodedIds.add(id);
  try { localStorage.setItem(DECODED_KEY, JSON.stringify([...decodedIds])); } catch { /* ignore */ }
}

const SOUND_KEY = 'rfhSound';
let soundOn = localStorage.getItem(SOUND_KEY) !== '0';

function paintSound() {
  const b = $('sound');
  b.textContent = soundOn ? '♪' : '♪̸';
  b.setAttribute('aria-pressed', String(soundOn));
}

$('sound').onclick = () => {
  soundOn = !soundOn;
  localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0');
  audio.setMuted(!soundOn);
  paintSound();
  if (soundOn) audio.blip(1);
};

$('tuneIn').onclick = async () => {
  audio.init();
  audio.setMuted(!soundOn);
  audio.ring();
  gate.classList.add('gone');
  app.hidden = false;
  setTimeout(() => { audio.connect(); audio.carrierStart(); }, 780);
  // The wire is fetched now, so tuning in is genuinely tuning in. loadWire()
  // always resolves — with the day's bulletins or with the off-air post — so
  // there is no branch here where the feed never appears.
  await loadWire(WANT_DATE);
  boot();
};

// The archive. A native <select> on purpose: it is one element, it is
// keyboard- and screen-reader-correct without a line of ARIA, and on a phone it
// opens the platform's own picker instead of a list this app would have to
// re-implement badly. Hidden entirely when there is only one morning to pick.
function buildArchive() {
  const host = $('archive');
  if (!host) return;
  host.innerHTML = '';
  if (CLEAN || EPISODES.length < 2) { host.hidden = true; return; }
  host.hidden = false;
  const sel = el('select', 'archive-sel');
  sel.setAttribute('aria-label', t('a11y.archive'));
  for (const d of EPISODES) {
    const o = document.createElement('option');
    o.value = d;
    o.textContent = formatDate(new Date(d + 'T00:00:00'));
    if (d === EPISODE) o.selected = true;
    sel.appendChild(o);
  }
  // a different morning is a different broadcast, so it is a navigation, not a
  // re-render — the decoded set, the scroll and the audio all reset with it
  sel.onchange = () => {
    const u = new URL(location.href);
    u.searchParams.set('date', sel.value);
    u.hash = '';
    location.assign(u.toString());
  };
  host.appendChild(sel);
}

// THE STATION SAYING IT IS STALE. `loadWire` degrades gracefully — an episode
// that fails validation is skipped and the next one down plays — which is right,
// and which is also how this feed spent twelve days serving a morning nobody had
// asked for. The newest episode failed the validator on the day it was published
// and the app said nothing at all: `WIRE_INFO.errors` carried
// `episode 2026-09-01 unavailable; playing 2026-08-29` and no reader could ever
// see it. A fallback that is invisible is indistinguishable from working.
function paintWireStatus() {
  const host = document.getElementById('wireStatus');
  if (!host) return;
  const stale = !!(WIRE_INFO.errors && WIRE_INFO.errors.length)
    || (EPISODES.length && EPISODE && EPISODE !== EPISODES[0]);
  host.hidden = CLEAN || !stale;
  if (host.hidden) return;
  host.textContent = t('wire.stale');
  host.title = (WIRE_INFO.errors || []).join('\n');
}

// THE EXPORT. A post rendered to a video file by `js/export.js`, which steps
// the package's own clock frame by frame — so the live loop is paused for the
// duration, or the cut would run at double speed and the file would not be the
// broadcast. The encoder library is fetched on first use and never precached;
// see the header of export.js for why. `opts` (seconds, fps) exists for the
// gate, which encodes a second of AV1 rather than fifteen of H.264.
let exporting = false;
let lastExport = null;
// The bytes, held only when nobody is downloading them. `tools/render-day.mjs`
// drives the button path rather than re-implementing it, so it needs the file
// back out of the page — and one bulletin is a few megabytes, so it is HANDED
// OVER rather than kept: takeExport() clears it, and a run of thirteen never
// holds more than one.
let lastBlob = null;
async function exportActive(i = active, btn = null, opts = {}) {
  const p = posts[i];
  if (!p || p.signoff || exporting) return null;
  exporting = true;
  const lbl = btn && btn.querySelector('.lbl');
  const was = lbl ? lbl.textContent : '';
  if (lbl) lbl.textContent = t('export.busy');
  cancelAnimationFrame(raf);
  try {
    if (i !== active) scrollToPost(i, true);
    const { exportPost } = await import('./export.js?v=74');
    // the morning is ONE episode: the SPIN-O-METER on Toko's desk counts every
    // spin DECODE has shown so far, across the bulletins before this one
    const spins = (q) => ((q.copy && q.copy.lines) || []).join(' ').split('{{').length - 1;
    const stories = posts.filter(q => !q.signoff);
    const at = stories.indexOf(p);
    const spinsBefore = stories.slice(0, Math.max(0, at)).reduce((a, q) => a + spins(q), 0);
    const spinsTotal = stories.reduce((a, q) => a + spins(q), 0);
    const out = await exportPost(p, {
      t, parseLine, index: i + 1, total: STORIES.length, spinsBefore, spinsTotal,
      date: formatDate(new Date()), accent: SECTOR_COLOR[p.story.sector],
      seconds: opts.seconds, fps: opts.fps, clay: opts.clay, social: opts.social,
      freq: (SECTORS.find(x => x.id === p.story.sector) || {}).freq || '',
      onProgress: k => { if (lbl) lbl.textContent = `${Math.round(k * 100)}%`; },
    });
    const name = `rfh-${EPISODE || 'wire'}-${p.story.id}-${getLang()}.${out.ext}`;
    lastExport = { name, codec: out.codec, ext: out.ext, type: out.blob.type,
                   bytes: out.blob.size, frames: out.frames, seconds: out.seconds,
                   scale: out.scale, revealed: out.revealed, audio: out.audio, lufs: out.lufs, toko3d: out.toko3d, ms: out.ms };
    lastBlob = opts.noDownload ? out.blob : null;
    if (!opts.noDownload) {
      const url = URL.createObjectURL(out.blob);
      const a = document.createElement('a');
      a.href = url; a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    return lastExport;
  } catch (err) {
    console.error('[rfh] export failed:', err);
    if (lbl) lbl.textContent = t('export.fail');
    lastExport = { error: String(err && err.message || err) };
    lastBlob = null;
    return lastExport;
  } finally {
    exporting = false;
    if (lbl) setTimeout(() => { lbl.textContent = was; }, 1600);
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
}

function boot() {
  booted = true;
  if (TTS && !tts) {
    import('./tts.js?v=74').then(m => { tts = m; ttsSpeak(posts[active]); })
      .catch(err => console.warn('[rfh] tts prototype did not load:', err));
  }
  paintSound();
  paintMastLang();
  buildArchive();
  paintWireStatus();
  $('lang').onclick = () => useLang(nextLang());
  // TYPEWRITER OFF. The copy is set, not typed, and the per-character blips
  // are silenced with it — owner's call, the bulletins read better as text
  // than as an effect. The carrier hiss and the decode sting stay.
  //
  // Worth knowing before turning it back on: the Reader's per-character
  // amplitude is what drove Toko's lip-sync. Nothing depends on it today
  // because the anchor is not in frame — the post is full-bleed footage — but
  // if Toko returns in a scene, the mouth needs that value coming again or the
  // face sits dead.
  reader = new Reader(() => {});
  buildFeed();
  watchScroll();
  bindControls();
  const deep = indexFromHash();
  if (deep > 0) scrollToPost(deep, true);
  else setActive(0, true);
  last = performance.now();
  raf = requestAnimationFrame(loop);
}

function buildFeed() {
  const date = formatDate(new Date());
  const pad = n => String(n).padStart(2, '0');
  feed.innerHTML = '';
  posts = [];

  STORIES.forEach((story, i) => {
    const sector = SECTORS.find(s => s.id === story.sector);
    const copy = storyCopy(story.id, getLang());
    const art = el('article', 'post');
    art.dataset.id = story.id;
    art.dataset.index = String(i);
    art.style.setProperty('--accent', SECTOR_COLOR[story.sector]);

    const media = el('div', 'post-media');
    const slot = el('div', 'media-slot');
    media.appendChild(slot);

    const rail = el('div', 'rail');
    let decodeBtn = null;
    if (!CLEAN) {
      decodeBtn = el('button', 'rail-btn decode-btn');
      decodeBtn.innerHTML = `<span class="glyph" aria-hidden="true">⧉</span><span class="lbl">${t('rail.decode')}</span>`;
      decodeBtn.setAttribute('aria-expanded', 'false');
      decodeBtn.onclick = () => toggleDecode(i);
    }
    const nextBtn = el('button', 'rail-btn next-btn');
    nextBtn.innerHTML = `<span class="glyph" aria-hidden="true">▼</span><span class="lbl">${t('rail.next')}</span>`;
    nextBtn.setAttribute('aria-label', t('a11y.nextPost'));
    nextBtn.onclick = () => scrollToPost(i + 1);
    if (decodeBtn) rail.append(decodeBtn);
    rail.append(nextBtn);
    if (!CLEAN) {
      const exBtn = el('button', 'rail-btn export-btn');
      exBtn.innerHTML = `<span class="glyph" aria-hidden="true">⬇</span><span class="lbl">${t('rail.export')}</span>`;
      exBtn.setAttribute('aria-label', t('a11y.export'));
      exBtn.onclick = () => exportActive(i, exBtn);
      rail.append(exBtn);
    }
    media.appendChild(rail);
    if (i === 0) media.appendChild(el('div', 'swipe-hint', t('hint.swipe')));

    const cap = el('div', 'post-caption');
    const tag = el('p', 'tag');
    tag.innerHTML = `<span class="rec">${t('tag.onair')}</span> ${pad(i + 1)}/${STORIES.length} · ${copy.slug} · ${date}`;
    const head = el('h2', 'head', copy.head);
    const bulletin = el('div', 'bulletin');
    bulletin.setAttribute('aria-live', 'polite');
    bulletin.appendChild(el('p', 'standby', t('standby')));

    let box = null;
    if (!CLEAN) {
      box = el('div', 'decode-box');
      box.hidden = true;
      box.append(
        el('p', 'technique', copy.technique),
        el('p', 'note', copy.decodeNote),
        el('p', 'tell', t('tell.prefix') + copy.tell),
      );
    }
    cap.append(tag, head, bulletin);
    if (box) cap.appendChild(box);
    cap.appendChild(el('p', 'fiction', t('fiction')));

    art.append(media, cap);
    feed.appendChild(art);

    const post = new Package(slot, story, sector, i);
    post.renderStatic();
    posts.push({ story, sector, copy, post, decoded: false, read: false,
      els: { art, bulletin, box, decodeBtn } });
  });
  buildSignOff(STORIES.length, date);
  if (!CLEAN && dead.open()) buildDeadAir(STORIES.length + 1);
  measure();
}

function buildSignOff(i, date) {
  const art = el('article', 'post sign-off');
  art.dataset.id = 'sign-off';
  art.dataset.index = String(i);
  art.style.setProperty('--accent', PAL.GREEN);

  const media = el('div', 'post-media');
  const slot = el('div', 'media-slot');
  media.appendChild(slot);
  const rail = el('div', 'rail');
  const topBtn = el('button', 'rail-btn top-btn');
  topBtn.innerHTML = `<span class="glyph" aria-hidden="true">▲</span><span class="lbl">${t('rail.top')}</span>`;
  topBtn.setAttribute('aria-label', t('off.back'));
  topBtn.onclick = () => scrollToPost(0);
  rail.appendChild(topBtn);
  media.appendChild(rail);

  const cap = el('div', 'post-caption');
  const tag = el('p', 'tag');
  tag.innerHTML = `<span class="rec">${t('off.tag')}</span> · ${date}`;
  const body = el('div', 'bulletin');
  body.append(el('p', 'bulletin-line', t('off.p1').replace('{n}', String(STORIES.length))),
              el('p', 'bulletin-line', t('off.p2')));
  const tally = el('div', 'tally');
  cap.append(tag, el('h2', 'head', t('off.head')), body, tally,
    el('p', 'fiction', t('fiction')));

  art.append(media, cap);
  feed.appendChild(art);

  const post = new Post(slot, { visual: 'signoff', sector: 'GAMING' },
    { freq: '--.--' }, i);
  post.silent = true;
  post.accent = PAL.GREEN;
  post.renderStatic();
  posts.push({ signoff: true, post, els: { art, tally }, decoded: false, read: true });
}

// DEAD AIR (RFH_DEAD_AIR.md): one more stop past the sign-off. The carrier is
// gone; the handler is not. It is built like the sign-off — a static panel
// and a caption — and painted on arrival, because that is when a listener
// coming back from a cabinet has a new best on this machine to dig with.
function buildDeadAir(i) {
  const art = el('article', 'post sign-off dead-air');
  art.dataset.id = 'dead-air';
  art.dataset.index = String(i);
  art.style.setProperty('--accent', PAL.GREEN);
  const media = el('div', 'post-media');
  const slot = el('div', 'media-slot');
  media.appendChild(slot);
  const cap = el('div', 'post-caption');
  const body = el('div', 'dead-body');
  cap.append(body, el('p', 'fiction', t('fiction')));
  art.append(media, cap);
  feed.appendChild(art);
  const post = new Post(slot, { visual: 'signoff', sector: 'GAMING' }, { freq: '--.--' }, i);
  post.silent = true;
  post.accent = PAL.GREEN;
  post.renderStatic();
  posts.push({ signoff: true, deadair: true, post, els: { art, body }, decoded: false, read: true });
}

function paintDeadAir(p) {
  const lang = getLang(), c = dead.copyOf(lang);
  const { dug, fresh } = dead.dig();
  const wrap = p.els.body;
  wrap.innerHTML = '';
  const tag = el('p', 'tag');
  tag.innerHTML = `<span class="rec">${c.tag}</span> · --.--`;
  wrap.append(tag, el('h2', 'head', c.head));
  const talk = el('div', 'bulletin dead-handler');
  for (const line of c.handler) talk.appendChild(el('p', 'bulletin-line', line));
  const m = dead.DROPS.length;
  talk.appendChild(el('p', 'bulletin-line dead-progress',
    dug.length >= m ? c.done : dead.fill(c.progress, { n: dug.length, m })));
  wrap.appendChild(talk);
  converse(talk, lang, dug);

  wrap.appendChild(el('p', 'tally-head', c.jobs));
  for (const d of dead.DROPS) {
    const best = dead.bestOf(d), got = dug.includes(d.secret);
    const row = el('div', 'dead-drop' + (got ? ' got' : ''));
    const what = el('span', 'dead-what', `${d.game} — ${dead.fill(c.line[d.unit], { x: dead.formatLine(d, lang) })}`);
    const how = el('span', 'dead-how', got ? c.dug
      : best == null ? c.none : dead.fill(c.best, { x: dead.formatValue(d, best, lang) }));
    row.append(what, how);
    if (!got) {
      const go = el('a', 'dead-go', c.go);
      go.href = `${d.path}?drop=${d.id}`;
      row.appendChild(go);
    }
    wrap.appendChild(row);
  }

  for (const id of dug) {
    const sec = c.secrets[id];
    if (!sec) continue;
    const box = el('section', 'dead-secret' + (fresh.includes(id) ? ' fresh' : ''));
    const h = el('h3', 'dead-title', sec.title);
    if (fresh.includes(id)) h.appendChild(el('span', 'dead-new', ' ' + c.fresh));
    box.appendChild(h);
    for (const para of sec.text) box.appendChild(el('p', 'dead-text', para));
    const save = el('button', 'dead-card', c.card);
    save.onclick = () => saveCard(id, lang);
    box.appendChild(save);
    wrap.appendChild(box);
  }
}

// THE HANDLER TALKS BACK (Ink, inkle's narrative language — DEAD_AIR.md
// "Ink"). The static lines above are already the handler; this swaps them for
// the conversation in ink/handler.<lang>.ink once the runtime and the compiled
// story arrive, so a failed import leaves him saying what he always said.
// Deliberately NOT precached (128 KB for a stop past the sign-off): offline,
// the scripted lines are the handler. The page tells the story what has been dug up; the story decides what
// there is to ask about. Nothing is saved: every visit is a fresh call.
async function converse(talk, lang, dug) {
  let story;
  try {
    const [{ Story }, mod] = await Promise.all([
      import('../vendor/ink-2.3.2.mjs?v=74'),
      import(`./ink/handler.${lang}.js?v=74`).catch(() => import('./ink/handler.en.js?v=74')),
    ]);
    story = new Story(mod.default);
    story.variablesState.dug = dug.length;
    story.variablesState.total = dead.DROPS.length;
    for (const d of dead.DROPS) story.variablesState[d.secret.replace(/-/g, '_')] = dug.includes(d.secret);
  } catch (err) {
    console.warn('[rfh] the handler stays scripted:', err);
    return;
  }
  if (!talk.isConnected) return;          // the page repainted while it loaded
  talk.innerHTML = '';
  talk.classList.add('inked');
  const step = () => {
    while (story.canContinue) {
      const line = story.Continue().trim();
      if (line) talk.appendChild(el('p', 'bulletin-line', line));
    }
    if (!story.currentChoices.length) return;
    const asks = el('div', 'dead-asks');
    story.currentChoices.forEach((ch, i) => {
      const b = el('button', 'dead-ask', ch.text);
      b.type = 'button';
      b.onclick = () => {
        asks.remove();
        talk.appendChild(el('p', 'bulletin-line dead-you', ch.text));
        story.ChooseChoiceIndex(i);
        step();
      };
      asks.appendChild(b);
    });
    talk.appendChild(asks);
  };
  step();
}

function saveCard(id, lang) {
  const cv = document.createElement('canvas');
  cv.width = 1080; cv.height = 1920;
  dead.paintCard(cv.getContext('2d'), id, lang);
  cv.toBlob(b => {
    if (!b) return;
    const url = URL.createObjectURL(b);
    const a = document.createElement('a');
    a.href = url; a.download = `rfh-dead-air-${id}-${lang}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, 'image/png');
}

function paintTally(p) {
  const wrap = p.els.tally;
  wrap.innerHTML = '';
  // Count against WHAT AIRED, not against everything ever decoded. `rfhDecoded`
  // persists across visits, so once bulletins start being archived a returning
  // listener's set outgrows the feed and the tally reads "14/12".
  const onAir = STORIES.filter(s => decodedIds.has(s.id)).length;
  wrap.appendChild(el('p', 'tally-head', `${t('off.tally')} ${onAir}/${STORIES.length}`));
  for (const story of STORIES) {
    const copy = storyCopy(story.id, getLang());
    const got = decodedIds.has(story.id);
    const row = el('div', 'tally-row' + (got ? ' got' : ''));
    row.append(
      el('span', 'tally-mark', got ? '✓' : '·'),
      el('span', 'tally-tech', copy.technique),
    );
    if (got) row.appendChild(el('span', 'tally-tell', copy.tell));
    wrap.appendChild(row);
  }
  const n = onAir;
  wrap.appendChild(el('p', 'tally-note',
    n === 0 ? t('off.none')
      : n >= STORIES.length ? t('off.all').replace('{n}', String(STORIES.length))
      : t('off.some')));
}

function rebuildFeed() {
  const keep = posts.map(p => ({ decoded: p.decoded, read: p.read, signoff: !!p.signoff }));
  const at = Math.max(0, active);
  for (const p of posts) p.post.destroy();
  active = -1;
  buildFeed();
  posts.forEach((p, i) => {
    if (!keep[i] || keep[i].signoff || p.signoff) return;
    p.decoded = keep[i].decoded;
    p.read = keep[i].read;
    p.post.decoded = p.decoded;
    if (p.decoded && p.els.box && p.els.decodeBtn) {
      p.els.art.classList.add('is-decoded');
      p.els.box.hidden = false;
      p.els.decodeBtn.classList.add('on');
      p.els.decodeBtn.setAttribute('aria-expanded', 'true');
      p.els.decodeBtn.querySelector('.lbl').textContent = t('rail.refold');
    }
    p.post.renderStatic();
  });
  scrollToPost(at, true);
}

let stride = 0;
const measure = () => { stride = feed.scrollHeight / Math.max(1, posts.length); };

function indexAt() { return feed.scrollTop / (stride || 1); }

function watchScroll() {
  measure();
  feed.addEventListener('scroll', () => {
    const f = indexAt();
    const i = Math.round(f);
    if (Math.abs(f - i) < 0.2 && i !== active && posts[i]) setActive(i);
  }, { passive: true });
  window.addEventListener('resize', measure);
}

function setActive(i, first = false) {
  if (tts && i !== active) { tts.stop(); ttsSpeak(posts[i]); }
  if (i === active || !posts[i]) return;
  const prev = posts[active];
  if (prev) {
    prev.post.goIdle();
    prev.els.art.classList.remove('live');
    if (!reader.done) reader.finish();
  }
  active = i;
  const p = posts[i];
  p.post.goLive();
  p.els.art.classList.add('live');

  if (p.deadair) {
    document.documentElement.style.setProperty('--accent', PAL.GREEN);
    $('freq').textContent = '--.--';
    $('call').textContent = dead.copyOf(getLang()).tag;
    document.title = `${dead.copyOf(getLang()).tag} — Radio Free Helsinki`;
    setHash('dead-air');
    paintDeadAir(p);
    audio.carrierDuck(false);
    if (!first) audio.recode();
    return;
  }
  if (p.signoff) {
    document.documentElement.style.setProperty('--accent', PAL.GREEN);
    $('freq').textContent = '--.--';
    $('call').textContent = t('off.tag');
    document.title = `${t('off.head')} — Radio Free Helsinki`;
    setHash('');
    if (!CLEAN) paintTally(p);
    audio.carrierDuck(false);
    if (!first) audio.recode();
    return;
  }

  document.documentElement.style.setProperty('--accent', SECTOR_COLOR[p.story.sector]);
  $('freq').textContent = p.sector.freq;
  $('call').textContent = p.sector.call;
  document.title = `${p.copy.head} — Radio Free Helsinki`;
  setHash(p.story.id);

  // In clean mode the Reader is handed runs with no plain half — so `.spun`
  // and `.plain` are not styled-away, they are never constructed.
  const lines = CLEAN
    ? storyBroadcast(p.story.id, getLang()).map(text => [{ text, plain: null }])
    : p.copy.lines.map(parseLine);
  reader.play(p.els.bulletin, lines, !CLEAN && p.decoded);
  reader.finish();                     // set, not typed
  p.read = true;
  if (!first) audio.page();
}

function setHash(id) {
  const url = location.pathname + location.search + (id ? `#${id}` : '');
  try { history.replaceState(null, '', url); } catch { /* file:// */ }
}

function indexFromHash() {
  const id = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (id === 'dead-air') return posts.findIndex(p => p.deadair);
  return id ? posts.findIndex(p => !p.signoff && p.story.id === id) : -1;
}

window.addEventListener('hashchange', () => {
  const i = indexFromHash();
  if (i >= 0 && i !== active) scrollToPost(i, true);
});

function scrollToPost(i, instant = false) {
  const n = Math.max(0, Math.min(posts.length - 1, i));
  if (!stride) measure();
  feed.scrollTo(instant ? { top: n * stride, behavior: 'instant' } : { top: n * stride });
  if (instant) setActive(n);
}

function channelOf(i) {
  const p = posts[i];
  return p && !p.signoff ? SECTORS.findIndex(s => s.id === p.story.sector) : -1;
}

function tuneChannel(delta) {
  const here = channelOf(active);
  const want = (here + delta + SECTORS.length) % SECTORS.length;
  const target = posts.findIndex(p => p.story.sector === SECTORS[want].id);
  if (target < 0) return;
  audio.tune(true);
  scrollToPost(target);
}

function toggleDecode(i) {
  if (CLEAN) return;
  const p = posts[i];
  if (!p || p.signoff) return;
  if (i !== active) { scrollToPost(i); return; }
  p.decoded = !p.decoded;
  p.post.decoded = p.decoded;
  if (p.decoded) rememberDecoded(p.story.id);
  if (!reader.done) reader.finish();
  reader.setDecoded(p.decoded);
  p.els.art.classList.toggle('is-decoded', p.decoded);
  p.els.box.hidden = !p.decoded;
  p.els.decodeBtn.classList.toggle('on', p.decoded);
  p.els.decodeBtn.setAttribute('aria-expanded', String(p.decoded));
  p.els.decodeBtn.querySelector('.lbl').textContent = t(p.decoded ? 'rail.refold' : 'rail.decode');
  p.decoded ? audio.decode() : audio.recode();
}

function bindControls() {
  $('chUp').onclick = () => tuneChannel(1);
  $('chDown').onclick = () => tuneChannel(-1);

  feed.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    if (!e.target.closest('.bulletin')) return;
    if (!reader.done) { reader.finish(); audio.blip(2); }
  });

  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    switch (e.key) {
      case 'ArrowDown': case 'PageDown': case ' ': e.preventDefault(); scrollToPost(active + 1); break;
      case 'ArrowUp': case 'PageUp': e.preventDefault(); scrollToPost(active - 1); break;
      case 'ArrowRight': tuneChannel(1); break;
      case 'ArrowLeft': tuneChannel(-1); break;
      case 'd': case 'D': toggleDecode(active); break;
      // (clean mode drops the key with the button — toggleDecode returns early)
      default: break;
    }
  });
}

// ── Toko at the table ──────────────────────────────────────────────────
// The signature in the corner opens the counter over this game rather than
// navigating away to the arcade (toko/js/table.js). Stopping the clock is the
// one thing it cannot work out for itself. The broadcast keeps its own time, so a
// reader left mid-sentence is still mid-sentence when you come back.
let tokoHeld = false;
window.__tokoTable = {
  pause() { tokoHeld = true; },
  resume() { tokoHeld = false; last = performance.now(); },
};

function loop(now) {
  if (tokoHeld) { last = now; raf = requestAnimationFrame(loop); return; }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const p = posts[active];
  if (p) {
    const mouth = p.signoff ? 0 : Math.max(reader.update(dt, getLang()), ttsMouth());
    if (!p.signoff && reader.done) audio.carrierDuck(false);
    p.post.update(dt, mouth);
    p.post.draw();
  }
  raf = requestAnimationFrame(loop);
}

function drawAllPlates() {
  const keys = BROLL_KEYS || [];
  const results = [];
  const scr = new PixelScreen(null, PANEL_W, PANEL_H);
  const total = PANEL_W * PANEL_H;
  for (const key of keys) {
    for (const d of [0, 1]) {
      try {
        scr.clear('#000000');
        drawVisual(key, scr, 1.25, d);
        const data = scr.ctx.getImageData(0, 0, PANEL_W, PANEL_H).data;
        let lit = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] + data[i + 1] + data[i + 2] > 12) lit++;
        }
        if (lit < total * 0.02) {
          results.push({ key, d, ok: false, error: `near-empty (${lit}/${total})` });
        } else {
          results.push({ key, d, ok: true, lit });
        }
      } catch (e) {
        results.push({ key, d, ok: false, error: String(e && e.message ? e.message : e) });
      }
    }
  }
  scr.destroy();
  const failed = results.filter(r => !r.ok);
  const out = { ok: failed.length === 0, count: keys.length, results, failed };
  if (!out.ok) console.error('[rfh plates]', failed);
  else console.log('[rfh plates] ALL OK', keys.length, 'keys × 2 decode states');
  return out;
}

window.__rfh = {
  audio,
  get state() {
    const p = posts[active];
    if (!p) return null;
    if (p.deadair) return { signoff: true, deadair: true, index: active, dug: dead.readState().dug, lang: getLang() };
    if (p.signoff) return { signoff: true, index: active,
        decodedCount: STORIES.filter(s => decodedIds.has(s.id)).length, lang: getLang() };
    return { channel: p.story.sector, index: active, decoded: p.decoded,
             id: p.story.id, lang: getLang() };
  },
  clean: CLEAN,
  debug: {
    tuneIn: () => $('tuneIn').click(),
    // what a clip export would say, straight out of the wire's own field
    broadcast: (id, lang) => storyBroadcast(id || (posts[active] && posts[active].story.id),
                                            lang || getLang()),
    go: d => scrollToPost(active + d),
    tuneChannel,
    toggleDecode: () => toggleDecode(active),
    // render a post to a video file. Resolves the FACTS of the file — codec,
    // container, bytes, frames — because a gate cannot open a download.
    exportMp4: (i, opts) => exportActive(i === undefined ? active : i, null, opts || {}),
    lastExport: () => lastExport,
    // base64 rather than a transferable: a CDP round trip is the only way out
    // of the page, and a JSON string is the one thing both drivers agree on
    takeExport: async () => {
      if (!lastBlob) return null;
      const buf = new Uint8Array(await lastBlob.arrayBuffer());
      lastBlob = null;
      let bin = '';
      for (let i = 0; i < buf.length; i += 0x8000) {
        bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      }
      return { ...lastExport, base64: btoa(bin) };
    },
    tts: () => (tts ? tts.state() : { enabled: TTS, status: TTS ? 'not loaded' : 'off', loaded: false }),
    finishRead: () => reader.finish(),
    stories: () => posts.filter(p => !p.signoff).map(p => p.story.id),
    // Anything inspecting the wire comes through here. stories.js holds it in
    // live bindings filled once by loadWire(), so a second import() of that
    // module gets a fresh and EMPTY copy — that crashed the gate once.
    wire: () => ({ ...WIRE_INFO }),
    wireData: () => ({ sectors: SECTORS, stories: STORIES, copy: COPY }),
    episode: () => EPISODE,
    episodes: () => [...EPISODES],
    // the rotation as it actually aired: what is on, top first, and what the
    // wire is still carrying but keeping off the feed
    rotation: () => ({
      onAir: STORIES.map(s => ({ id: s.id, sector: s.sector, filed: s.filed || null })),
      archived: [...ARCHIVED],
    }),
    // codec posts hold a shot OBJECT, packages hold a shot NAME — a gate reads
    // this to prove the program frame really is cutting, so it has to answer
    // for both kinds without the caller knowing which it asked
    shot: () => {
      const p = posts[active];
      if (!p || p.signoff) return null;
      const s = p.post.shot;
      if (!s) return null;
      return typeof s === 'string' ? { type: s, key: null }
        : { type: s.type, key: s.key || null };
    },
    beat: () => {
      const p = posts[active];
      return p && !p.signoff && p.post.beat !== undefined ? p.post.beat : null;
    },
    // the anchor's mouth. A gate has to be able to prove the face is not dead,
    // and it cannot do that off the pixels — the blink and the sway move that
    // band too.
    mouth: () => {
      const p = posts[active];
      const a = p && p.post && p.post.anchor;
      return a ? a.mouthSmooth : null;
    },
    // which panel the live post is carrying — thirteen of these exist and
    // until now none of them reached a screen
    visual: () => {
      const p = posts[active];
      return p && !p.signoff ? p.story.visual : null;
    },
    // the live package itself, so a gate can look inside a shot
    pkg: () => {
      const p = posts[active];
      return p && !p.signoff ? p.post.drawn : null;
    },
    cutTo: shot => {
      const p = posts[active];
      if (!p || p.signoff || !p.post.cutTo) return false;
      p.post.cutTo(shot);
      return true;
    },
    decoded: () => [...decodedIds],
    forgetDecoded: () => { decodedIds.clear(); try { localStorage.removeItem(DECODED_KEY); } catch {} },
    setLang: useLang,
    open: id => {
      const i = posts.findIndex(p => !p.signoff && p.story.id === id);
      if (i < 0) return false;
      scrollToPost(i, true);
      return true;
    },
    channel: cid => {
      const i = posts.findIndex(p => !p.signoff && p.story.sector === cid);
      if (i < 0) return false;
      scrollToPost(i, true);
      return true;
    },
    drawAllPlates,
    brollKeys: () => [...(BROLL_KEYS || [])],
  },
};

window.addEventListener('pagehide', () => { cancelAnimationFrame(raf); audio.carrierStop(); });
