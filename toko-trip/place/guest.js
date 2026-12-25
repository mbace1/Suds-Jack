// A GUEST — a whole other game, played in the headset you already have on.
//
// The places are built into the cove's own renderer. A guest is somebody
// else's program with a renderer of its own, so it gets a page of its own (a
// frame over this one, on the same site) and the cove LENDS it the session:
// the guest asks for a headset and is handed the one that is already running.
// While it is lent the cove's frames wait in a drawer. When the guest ends the
// session it has been lent, nothing ends: the cove takes it back.
//
// Nothing of the guest is copied here, so it is always the game as published.
export const GUESTS = {
  // https://github.com/mbace1/Sharez, dustwake/
  dustwake: {
    page: '../../Sharez/dustwake/',
    // its own words for "take me out", which here means something kinder
    words: { 'LEAVE VR': 'TO THE COVE' },
    load: d => parseFloat(d.querySelector('#bar i')?.style.width) / 100 || 0,
    ready: d => d.getElementById('boot')?.classList.contains('gone') && !d.getElementById('vrBtn').classList.contains('hide'),
    broken: d => d.getElementById('bar')?.style.display === 'none' && d.getElementById('bootMsg')?.textContent,
    enter: d => { const b = d.getElementById('vrBtn'); b._go ? b._go() : b.click(); },
  },
};
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms, what) { const t = performance.now(); for (;;) { const v = f(); if (v) return v; if (performance.now() - t > ms) throw new Error(what); await wait(40); } }

// session: the one being worn. leave(): the guest is done with it.
export async function createGuest({ name, session, leave, progress }) {
  const G = GUESTS[name], page = new URL(G.page, document.baseURI).href, got = await fetch(page, { cache: 'no-cache' });
  if (!got.ok) throw new Error(`${name}: ${got.status}`);
  let w = null, lent = null, drawn = 0, gone = false; const waiting = [], theirs = [], undo = [];
  const their = f => typeof f === 'function' && f instanceof w.Function;

  // one method of the session, answered here until we say otherwise
  function stand(key, make) {
    const own = Object.getOwnPropertyDescriptor(session, key), was = session[key].bind(session);
    Object.defineProperty(session, key, { configurable: true, writable: true, value: make(was) });
    undo.push(() => { if (own) Object.defineProperty(session, key, own); else delete session[key]; });
    return was;
  }

  // ── its page ── before a line of its own has run, it has a headset
  window.__tripGuest = win => {
    w = win;
    Object.defineProperty(w.navigator, 'xr', { configurable: true, value: { isSessionSupported: async m => m === 'immersive-vr', requestSession: async () => { if (!lent) throw new Error('not lent yet'); return session; }, addEventListener() {}, removeEventListener() {} } });
    const P = w.CanvasRenderingContext2D.prototype;
    for (const k of ['fillText', 'strokeText']) { const f = P[k]; P[k] = function (s, ...a) { return f.call(this, G.words[s] ?? s, ...a); }; }
  };
  const frame = document.createElement('iframe'); frame.title = name; frame.allow = 'xr-spatial-tracking; autoplay; gamepad';
  frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99990;background:#000';
  frame.srcdoc = (await got.text()).replace(/<script[^>]*hub\/shell\.js[^>]*><\/script>/i, '')
    .replace(/<head[^>]*>/i, h => `${h}<base href="${page}"><script>parent.__tripGuest(window)</script>`);
  function dispose() {
    if (gone) return; gone = true; delete window.__tripGuest;
    try { for (const c of w.document.querySelectorAll('canvas')) if (c.id) c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { /* it never drew */ }
    frame.remove();
  }
  try {
    document.body.appendChild(frame);
    await until(() => { const d = w?.document; if (!d) return false; const bad = G.broken(d); if (bad) throw new Error(`${name}: ${bad}`); progress(G.load(d)); return G.ready(d); }, 90000, `${name} did not get ready`);
  } catch (e) { dispose(); throw e; }

  function lend() {
    const s = session.renderState; lent = { layers: s.layers?.length ? [...s.layers] : null, baseLayer: s.baseLayer, depthNear: s.depthNear, depthFar: s.depthFar };
    stand('requestAnimationFrame', raf => f => (their(f) ? raf((t, x) => { drawn++; f(t, x); }) : (waiting.push(f), 0)));
    stand('addEventListener', add => (k, f, ...o) => { if (their(f)) theirs.push([k, f]); add(k, f, ...o); });
    stand('end', () => async () => { setTimeout(leave); });      // not in the middle of its own frame
  }
  function takeBack() {
    if (!lent) return; const was = lent; lent = null;
    // it believes the headset is off, and puts its own things away
    for (const [k, f] of [...theirs]) if (k === 'end') try { f.call(session, { type: 'end', session, target: session }); } catch (e) { console.warn(name, e); }
    for (const [k, f] of theirs.splice(0)) session.removeEventListener(k, f);
    for (const u of undo.splice(0).reverse()) u();
    const { layers, baseLayer, depthNear, depthFar } = was;
    session.updateRenderState(layers ? { layers, depthNear, depthFar } : { baseLayer, depthNear, depthFar });
    for (const f of waiting.splice(0)) session.requestAnimationFrame(f);
  }
  return {
    guest: true, page, dispose, takeBack, get window() { return w; }, get drawn() { return drawn; }, get lent() { return !!lent; },
    async begin() {
      lend();
      await until(() => waiting.length, 3000, 'the cove did not let go');      // its last frame is done
      drawn = 0; G.enter(w.document); await until(() => drawn > 0, 20000, `${name} would not take the headset`);
    },
    end() {}, loop() {}, gone: () => true,
  };
}
