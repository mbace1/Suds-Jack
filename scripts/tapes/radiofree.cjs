// RADIO FREE HELSINKI: the film the station cuts of a bulletin (the EXPORT button), with
// Toko in clay at the desk. The page is asked to export one, its frames are caught as it
// draws them, and the picture half is shown here; the captions under it are left out.
// Each cut is [first frame, last frame, top edge] in the 1080x1920 film.
const CUTS = [[84, 148, 392], [432, 459, 330], [508, 540, 400], [548, 592, 396]];

module.exports = {
  async ready(p) {
    await p.page.waitForFunction(() => window.__rfh, null, { timeout: 60000 }); await p.page.waitForTimeout(1200);
    await p.eval(() => __rfh.debug.tuneIn()); await p.page.waitForTimeout(800);
    await p.eval((cuts) => {
      const made = [], make = document.createElement.bind(document), reel = window.__reel = {};
      document.createElement = (t, ...a) => { const c = make(t, ...a); if (t === 'canvas') made.push(c); return c; };
      let n = 0;
      VideoEncoder.prototype.encode = () => {        // the file itself is not wanted, only its frames
        const film = made.find((c) => c.width === 1080 && c.height === 1920), cut = cuts.find(([a, b]) => n >= a && n <= b);
        if (film && cut) { const c = make('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(film, 0, cut[2], 1080, 607.5, 0, 0, 960, 540); reel[n] = c; }
        window.__filmed = ++n;
      };
      const id = 'eighty-years', at = __rfh.debug.stories().indexOf(id);
      __rfh.debug.open(id); __rfh.debug.exportMp4(at, { noDownload: true, audio: false }).catch(() => {});
    }, CUTS);
    await p.page.waitForFunction((last) => window.__filmed > last, CUTS.at(-1)[1], { timeout: 240000 });
    await p.eval(() => { const c = document.createElement('canvas'); c.id = 'screen'; c.width = 960; c.height = 540; c.style.cssText = 'position:fixed;left:0;top:0;width:960px;height:540px;z-index:99999'; document.body.append(c); });
  },
  shots: CUTS.map(([a, b]) => ({ frames: b - a + 1, frame: (p, i) => p.eval((n) => document.getElementById('screen').getContext('2d').drawImage(__reel[n], 0, 0), a + i) })),
  still: 33,
};
