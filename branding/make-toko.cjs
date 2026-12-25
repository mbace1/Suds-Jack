// TOKO MIDORI GAMES — the social pictures, drawn by the brand's own modules
// (toko/js), so a picture and the site cannot disagree about the face, the logo
// or a colour. One idea in every shape: the logo on black, beside a wall of the
// ten colours.
//
//   NODE_PATH=$(npm root -g) node branding/make-toko.cjs [outDir]
//
// Radio Free Helsinki is another brand and keeps its own maker (make.py).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'toko-midori'));

// `tile` is one square of the wall; `at` is where its ten-colour block starts
// (five across, two down) and the wall runs from there to every edge. `logo` is
// x, y and height, and so is `name`, the three words without the face. Everything left of the wall is black.
const SHEETS = {
  // X lays the profile picture over the bottom-left corner (about x 40-370,
  // from y 330 down). That picture IS the logo's face, so the header carries only
  // the name, standing over it; with the whole logo there were two faces stacked.
  'x-header-1500x500.png': { w: 1500, h: 500, tile: [200, 250], at: [500, 0], name: [76, 54, 240] },
  // YouTube shows all of it on a TV, a 423 px strip on a computer, and only the
  // middle 1546 x 423 on a phone: the logo and all ten colours are inside that.
  'youtube-2560x1440.png': { w: 2560, h: 1440, tile: [211.5, 211.5], at: [995.5, 508.5], logo: [540, 618, 204], safe: [507, 508, 1546, 423] },
  'generic-1920x1080.png': { w: 1920, h: 1080, tile: [216, 216], at: [840, 324], logo: [104, 388, 304] },
};

const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html>'); }
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(r);
});

server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const made = await page.evaluate(async sheets => {
      const { fillMaster, masterBounds } = await import('/toko/js/master.js');
      const { drawLogo } = await import('/toko/js/lockup.js');
      const { drawBlock } = await import('/toko/js/wordmark.js');
      const { TEN, TOKO } = await import('/toko/js/palette.js');
      const out = {}, B = masterBounds();
      const sheet = (w, h, ground) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.fillStyle = ground; g.fillRect(0, 0, w, h);
        return [c, g];
      };
      const face = (g, cx, cy, w, color) => fillMaster(g, cx - w / 2, cy - (w * B.h / B.w) / 2, w, { color });

      // the profile: the face and its ground, nothing else, and it fits the circle
      const [p, pg] = sheet(1080, 1080, TOKO.MAGENTA);
      face(pg, 540, 540, 670, TOKO.PAPER);
      out['profile-1080.png'] = p.toDataURL();
      const [r, rg] = sheet(400, 400, 'rgba(0,0,0,0)');
      rg.beginPath(); rg.arc(200, 200, 200, 0, 7); rg.clip();
      rg.imageSmoothingQuality = 'high'; rg.drawImage(p, 0, 0, 400, 400);
      out['profile-circle-preview.png'] = r.toDataURL();

      for (const [name, s] of Object.entries(sheets)) {
        const [c, g] = sheet(s.w, s.h, TOKO.INK);
        const [tw, th] = s.tile, [ax, ay] = s.at;
        const up = Math.ceil(ay / th), down = Math.ceil((s.h - ay) / th), across = Math.ceil((s.w - ax) / tw);
        for (let row = -up; row < down; row++) for (let col = 0; col < across; col++) {
          // two rows hold the ten; each pair above or below starts three on, so
          // no colour ever stands next to itself
          const n = (((col + row * 5 + Math.floor(row / 2) * 3) % 10) + 10) % 10;
          const x0 = Math.round(ax + col * tw), x1 = Math.round(ax + (col + 1) * tw);
          const y0 = Math.round(ay + row * th), y1 = Math.round(ay + (row + 1) * th);
          // black is the ground here, so its tile is the other way round
          const black = TEN[n].id === 'black';
          g.fillStyle = black ? TOKO.PAPER : TEN[n].hex; g.fillRect(x0, y0, x1 - x0, y1 - y0);
          face(g, (x0 + x1) / 2, (y0 + y1) / 2, Math.min(tw, th) * .64, black ? TOKO.INK : TOKO.PAPER);
        }
        if (s.name) drawBlock(g, ...s.name, TOKO.MAGENTA);
        else drawLogo(g, ...s.logo, { color: TOKO.MAGENTA, ink: TOKO.PAPER });
        out[name] = c.toDataURL();
        if (s.safe) {
          const [x, y, w, h] = s.safe;
          g.fillStyle = 'rgba(0,0,0,.6)';
          g.fillRect(0, 0, s.w, y); g.fillRect(0, y + h, s.w, s.h); g.fillRect(0, y, x, h); g.fillRect(x + w, y, s.w, h);
          g.strokeStyle = TOKO.PAPER; g.lineWidth = 6; g.strokeRect(x, y, w, h);
          out['youtube-safe-area-check.png'] = c.toDataURL();
        }
      }
      return out;
    }, SHEETS);
    fs.mkdirSync(OUT, { recursive: true });
    for (const [name, url] of Object.entries(made)) {
      fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
      console.log(name);
    }
  } finally { await browser.close(); server.close(); }
});
