// THE BIG SCREEN — what an arcade does when nobody is playing: it plays itself.
//
// One large tube at the top of the floor showing real play, newest game first,
// each tape once and then the next. Under it: the name, PLAY, and a coin slot
// for anybody who would rather not choose. The covers on the floor come alive
// with the same films: the one under your pointer, or on a phone the row in the
// middle of the glass.
//
// The films are hub/tapes/<id>.mp4 + .jpg, made by scripts/tape.cjs from the
// games themselves, never mocked up. hub/tapes/tapes.json says which exist. A
// game with no film is not on this screen and keeps its drawn cover; with no
// films at all, or no network, the whole thing stays away and the floor is the
// page it always was.
//
// Asked for less motion, or to save data: stills, and nothing moves by itself.

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const thrifty = !!navigator.connection?.saveData;
const quiet = () => REDUCED.matches || thrifty;
const tapeUrl = (id, ext) => new URL(`./tapes/${id}.${ext}`, import.meta.url).href;
const wait = ms => new Promise(r => setTimeout(r, ms));

const film = id => {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.src = tapeUrl(id, 'mp4');
  return v;
};
const dropFilm = v => { if (!v) return; v.pause(); v.removeAttribute('src'); v.load(); };

// ── the glass ──────────────────────────────────────────────────────
// The same tube as every marquee on the floor (CURVE and the scanline are
// art.js's), in WebGL because this one shows a moving picture. `snow` is the
// moment between two channels.
const FRAG = `precision mediump float;
uniform sampler2D pic; uniform vec2 res; uniform float t, snow; uniform vec3 glow;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t * 7.13) * 43758.5453); }
void main(){
  vec2 c = gl_FragCoord.xy / res * 2. - 1.;
  float r2 = dot(c, c);
  vec2 u = c * (1. + .075 * r2) / 1.075;
  if (abs(u.x) > 1. || abs(u.y) > 1.) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
  vec2 uv = u * .5 + .5;
  float roll = snow * .12 * sin(uv.y * 9. + t * 31.);
  uv.x += roll * step(.5, hash(vec2(floor(uv.y * 24.), 1.)));
  vec3 k = texture2D(pic, uv).rgb;
  // light spills a little to the side, as it does on a real one
  vec3 near = texture2D(pic, uv + vec2(2.2 / res.x, 0.)).rgb + texture2D(pic, uv - vec2(2.2 / res.x, 0.)).rgb;
  k = mix(k, near * .5, .28) + max(near * .5 - .55, 0.) * mix(vec3(1.), glow, .5) * .35;
  k = mix(k, vec3(hash(floor(gl_FragCoord.xy / 2.))) * mix(vec3(1.), glow, .25), snow * .8);
  float rows = min(270., res.y / 3.);
  k *= 1. - .15 * (.5 + .5 * cos(uv.y * rows * 6.28318));
  k *= 1. - .22 * r2 * r2 * .5;
  gl_FragColor = vec4(k * 1.06, 1.);
}`;

function tube(canvas) {
  let gl = null, U = {}, src = null, snow = 0, raf = 0, last = 0, fresh = true, glow = [0.2, 0.9, 0.85];
  const setup = () => {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const sh = (type, code) => { const o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['res', 't', 'snow', 'glow']) U[n] = gl.getUniformLocation(p, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    return true;
  };
  let flat = null;
  try { if (!setup()) flat = canvas.getContext('2d'); } catch { gl = null; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; });
  canvas.addEventListener('webglcontextrestored', () => { try { setup(); fresh = true; } catch { gl = null; } });

  const ready = el => el && (el.tagName === 'VIDEO' ? el.readyState >= 2 : el.complete && el.naturalWidth);
  function draw(now) {
    raf = requestAnimationFrame(draw);
    if (now - last < 30) return;                       // the films are 30 frames a second
    const dt = Math.min(100, now - last); last = now;
    const was = snow; snow = Math.max(0, snow - dt / 260);
    const moving = src?.tagName === 'VIDEO' && !src.paused;
    if (!moving && !fresh && !was) return;             // a still behind still glass
    fresh = false;
    const dpr = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) { fresh = true; return; }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl?.viewport(0, 0, w, h); }
    if (!gl) { if (flat && ready(src)) flat.drawImage(src, 0, 0, w, h); return; }
    if (ready(src)) try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); } catch { /* a frame that is not there yet */ }
    gl.uniform2f(U.res, w, h); gl.uniform1f(U.t, (now / 1000) % 100); gl.uniform1f(U.snow, snow); gl.uniform3f(U.glow, ...glow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  addEventListener('resize', () => { fresh = true; });
  return {
    show(el) { src = el; fresh = true; },
    zap(v = 1) { if (!quiet()) snow = Math.max(snow, v); fresh = true; },
    tint(hex) { const n = parseInt(hex.slice(1), 16); glow = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; fresh = true; },
    run(on) { cancelAnimationFrame(raf); raf = 0; if (on) { last = 0; raf = requestAnimationFrame(draw); } },
    get glass() { return !!gl; }, get src() { return src; },
  };
}

// ── the covers ─────────────────────────────────────────────────────
// A marquee is 256×144 through the glass; so is its film. One lookup table,
// made once, and at most two covers alive at a time.
const CW = 256, CH = 144;
let bend = null;
function bender() {
  if (bend) return bend;
  const from = new Int32Array(CW * CH), dim = new Float32Array(CW * CH);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const cx = (x + .5) / CW * 2 - 1, cy = (y + .5) / CH * 2 - 1, r2 = cx * cx + cy * cy, k = (1 + .075 * r2) / 1.075;
    const u = cx * k * .5 + .5, v = cy * k * .5 + .5, i = y * CW + x;
    from[i] = u < 0 || u > 1 || v < 0 || v > 1 ? -1 : (Math.min(CH - 1, v * CH | 0) * CW + Math.min(CW - 1, u * CW | 0)) * 4;
    dim[i] = (1 - .1 * (.5 + .5 * Math.cos(v * CH / 2 * Math.PI * 2))) * (1 - .24 * r2 * r2);
  }
  return bend = { from, dim };
}
function covers(has) {
  const alive = new Map();                             // card → { v, canvas, stop }
  function wake(card) {
    const id = card.id.slice(4), frame = card.querySelector('.marquee');
    if (alive.has(card) || !frame || !has(id)) return;
    const v = film(id), canvas = document.createElement('canvas'), src = document.createElement('canvas');
    v.loop = true; canvas.className = 'alive'; canvas.setAttribute('aria-hidden', 'true');
    canvas.width = src.width = CW; canvas.height = src.height = CH;
    const g = canvas.getContext('2d'), s = src.getContext('2d', { willReadFrequently: true }), out = g.createImageData(CW, CH), { from, dim } = bender();
    let raf = 0, last = 0, on = false;
    const draw = now => {
      raf = requestAnimationFrame(draw);
      if (now - last < 40 || v.readyState < 2) return; last = now;
      s.drawImage(v, 0, 0, CW, CH);
      const a = s.getImageData(0, 0, CW, CH).data, o = out.data;
      for (let i = 0, d = 0; i < from.length; i++, d += 4) { const m = from[i]; o[d + 3] = 255; if (m < 0) continue; const f = dim[i]; o[d] = a[m] * f; o[d + 1] = a[m + 1] * f; o[d + 2] = a[m + 2] * f; }
      g.putImageData(out, 0, 0);
      if (!on) { on = true; canvas.classList.add('on'); }
    };
    frame.appendChild(canvas);
    v.play().then(() => { raf = requestAnimationFrame(draw); }, () => {});
    alive.set(card, { stop() { cancelAnimationFrame(raf); dropFilm(v); canvas.classList.remove('on'); setTimeout(() => canvas.remove(), 220); } });
  }
  const sleep = card => { alive.get(card)?.stop(); alive.delete(card); };
  const only = cards => { for (const c of [...alive.keys()]) if (!cards.includes(c) || !c.isConnected) sleep(c); cards.forEach(wake); };

  // a pointer: the one you are on. A thumb: the row in the middle, once the
  // floor has stopped moving — starting films in the middle of a flick is work
  // nobody sees.
  const card = e => e.target.closest?.('.cab');
  let still = 0;
  const middle = () => {
    if (quiet() || document.hidden || matchMedia('(hover: hover)').matches) return;
    const y = innerHeight * .5;
    const rows = [...document.querySelectorAll('.cab')].map(c => ({ c, r: c.querySelector('.marquee')?.getBoundingClientRect() })).filter(x => x.r && x.r.height && x.r.bottom > 40 && x.r.top < innerHeight - 40);
    const near = rows.sort((a, b) => Math.abs(a.r.top + a.r.height / 2 - y) - Math.abs(b.r.top + b.r.height / 2 - y))[0];
    only(near ? rows.filter(x => Math.abs(x.r.top - near.r.top) < 8).slice(0, 2).map(x => x.c) : []);
  };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || quiet()) return; const c = card(e); only(c ? [c] : []); });
  document.addEventListener('focusin', e => { const c = card(e); if (c && !quiet() && matchMedia('(hover: hover)').matches) only([c]); });
  document.documentElement.addEventListener('pointerleave', () => only([]));
  addEventListener('scroll', () => { clearTimeout(still); still = setTimeout(middle, 160); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) only([]); else middle(); });
  setTimeout(middle, 1200);
  return { alive: () => [...alive.keys()].map(c => c.id.slice(4)), middle, only };
}

// ── the screen itself ──────────────────────────────────────────────
export async function createAttract({ root, games, t, line, href, launch, coin, begin, version }) {
  let ids;
  try {
    const r = await fetch(new URL('./tapes/tapes.json', import.meta.url), { cache: 'no-cache' });
    if (!r.ok) throw 0; ids = new Set(await r.json());
  } catch { return null; }
  const list = () => games().filter(g => ids.has(g.id) && g.live !== false);
  if (!list().length) return null;

  const el = (tag, cls, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  root.textContent = '';
  const frame = el('a', 'big-frame'), glass = el('canvas', 'big-glass'), side = el('div', 'big-side');
  frame.tabIndex = -1; glass.setAttribute('aria-hidden', 'true');
  const osd = el('span', 'big-osd'); osd.setAttribute('aria-hidden', 'true'); frame.append(glass, osd);
  const head = el('h2', 'big-name'), what = el('p', 'big-line'), row = el('div', 'big-row');
  const go = el('a', 'btn play big-play'), slot = el('button', 'btn big-coin'); slot.type = 'button';
  row.append(go, slot);
  const next = el('ol', 'big-next'); side.append(head, what, row, next); root.append(frame, side);

  const tv = tube(glass), stills = new Map();
  let floor = null, at = 0, video = null, ahead = null, timer = 0, visible = true, spinning = 0, stay = 0, turn = 0;
  const still = id => { let i = stills.get(id); if (!i) { i = new Image(); i.decoding = 'async'; i.src = tapeUrl(id, 'jpg'); stills.set(id, i); } return i; };

  function words(g) {
    root.style.setProperty('--cab', g.accent); tv.tint(g.accent);
    head.textContent = ''; head.append(el('span', 'caret', '>'), document.createTextNode(` ${g.title}`));
    const v = version(g.id); if (v) head.append(el('span', 'ver', `v${v}`));
    what.textContent = line(g);
    go.textContent = `[ ${t('play')} ]`; go.href = frame.href = href(g);
    go.setAttribute('aria-label', t('play.aria', { x: g.title })); frame.setAttribute('aria-label', t('play.aria', { x: g.title }));
    slot.textContent = `[ ${spinning ? t('coin.stop') : t('coin')} ]`;
    slot.title = t('coin.what');
    const all = list();
    next.textContent = '';
    for (let i = 0; i < Math.min(6, all.length); i++) {
      const o = all[(at + i) % all.length], li = el('li', i ? '' : 'on'), b = el('button', 'big-to', o.title);
      b.type = 'button'; b.style.setProperty('--cab', o.accent); if (!i) b.setAttribute('aria-current', 'true');
      b.onclick = () => { stay = 2; show(all.indexOf(o)); go.focus({ preventScroll: true }); };
      li.append(b); next.append(li);
    }
  }

  function show(i) {
    const all = list(); at = (i + all.length) % all.length;
    const g = all[at], pic = still(g.id), mine = ++turn;
    clearTimeout(timer); tv.zap(1); words(g);
    osd.textContent = `${String(at + 1).padStart(2, '0')}/${String(all.length).padStart(2, '0')}`; osd.classList.remove('up'); void osd.offsetWidth; osd.classList.add('up');
    const old = video; video = null;
    const paint = () => { if (mine === turn && !video?.shown) tv.show(pic); };
    if (pic.complete) paint(); else { pic.onload = paint; }
    dropFilm(old);
    if (quiet()) return;
    const v = video = ahead?.id === g.id ? ahead.v : film(g.id); ahead = null;
    v.onplaying = () => { if (mine === turn) { v.shown = true; tv.show(v); } };
    // each film once, then the next; one you chose yourself goes round again first
    v.onended = () => { if (mine !== turn) return; if (stay-- > 0) { v.currentTime = 0; v.play().catch(() => {}); } else show(at + 1); };
    v.onerror = () => { if (mine === turn) timer = setTimeout(() => show(at + 1), 5000); };
    if (visible && !document.hidden && !resting) v.play().catch(() => { if (mine === turn) timer = setTimeout(() => show(at + 1), 7000); });
    setTimeout(() => {                                  // the next one, once this one is being watched
      if (mine !== turn || ahead) return;
      const n = all[(at + 1) % all.length]; still(n.id); ahead = { id: n.id, v: film(n.id) };
    }, 2500);
  }

  // PUT A COIN IN: the set runs through the channels and the coin run starts
  // (hub/run.js). Press again before it does and it stays where it is.
  async function spin() {
    if (spinning) { spinning = 0; root.classList.remove('spinning'); return show(at); }
    const mine = spinning = Date.now(), all = list();
    coin();
    ++turn; clearTimeout(timer); dropFilm(video); video = null; slot.textContent = `[ ${t('coin.stop')} ]`;
    root.classList.add('spinning');
    for (let i = 0, n = quiet() ? 1 : 8; i < n && spinning === mine; i++) {
      at = (at + 1) % all.length; const g = all[at]; words(g); tv.zap(.7); if (still(g.id).complete) tv.show(still(g.id));
      await wait(80 + i * 18);
    }
    root.classList.remove('spinning');
    if (spinning !== mine) return;
    spinning = 0; slot.textContent = `[ ${t('coin')} ]`; rest(true); begin();
  }
  slot.addEventListener('click', spin);
  addEventListener('keydown', e => { if (e.key === 'Escape' && spinning) { spinning = 0; show(at); } });
  for (const a of [go, frame]) a.addEventListener('click', e => { spinning = 0; launch(list()[at], e); });

  let resting = false;                                 // a run is on: nothing plays behind it
  const rest = on => { resting = on; floor?.only([]); hold(); if (!on) show(at); };
  const hold = () => { const on = visible && !document.hidden && !resting; tv.run(on); if (!video) return; if (on) video.play().catch(() => {}); else video.pause(); };
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; hold(); }, { threshold: .15 }).observe(frame);
  document.addEventListener('visibilitychange', hold);
  // back from a game with the browser's own Back button
  addEventListener('pageshow', e => { if (e.persisted) { spinning = 0; show(at); } });

  root.hidden = false; tv.run(true); show(0);
  floor = covers(id => ids.has(id) && !resting);
  return {
    // the floor was redrawn: another language, the versions landed, a new order
    refresh() { const all = list(); if (!all.length || spinning) return; if (at >= all.length) at = 0; if (!stay && turn <= 1) show(0); else words(all[at]); },
    turn: d => { spinning = 0; stay = 2; show(at + d); },
    spin, rest, tv, floor, get at() { return list()[at]?.id; }, get list() { return list().map(g => g.id); }, get video() { return video; },
  };
}
