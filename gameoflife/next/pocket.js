// The game sends you where the signal stops, so it has to come along.
export let kept = false, offer = null;
const S = navigator.serviceWorker;
// some browsers offer to put a page on the home screen; it waits in the almanac
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
export async function add() { const o = offer; offer = null; try { await o.prompt(); } catch { /* they changed their mind */ } }

export async function start() { // on https only, or with ?sw=1, so work in progress is never served stale
  if (!S || !(location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) return;
  try {
    const reg = await S.register('sw.js', { updateViaCache: 'none' });
    // this page has everything it needs in memory, so a newer copy may take over for the next visit
    const pass = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed') w.postMessage('go'); });
    reg.waiting?.postMessage('go'); pass(reg.installing); reg.addEventListener('updatefound', () => pass(reg.installing));
    await S.ready; await check();
    // the older stories keep themselves; asking them now means the almanac's links work out there too
    if (!navigator.connection?.saveData) { await S.register('../sw.js', { scope: '../' }); setTimeout(check, 8000); }
  } catch { /* no worker here: the game still plays, with a signal */ }
}
// other pages on the same site may clear what they did not save, so look every time
async function check() {
  const w = (await S.ready).active, ch = new MessageChannel(); if (!w) return;
  kept = await new Promise(r => { ch.port1.onmessage = e => r(e.data); w.postMessage('check', [ch.port2]); setTimeout(r, 30000, kept); });
}
