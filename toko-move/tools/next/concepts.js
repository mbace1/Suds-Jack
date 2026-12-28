// WHAT COMES NEXT, DRAWN (film3.cjs --next). Four scenes of releases that are NOT BUILT,
// staged on the game's own card, HUD and pictures so they look like what they would be.
// Every one of them wears a band across the top that says CONCEPT: the film never passes a
// drawing off as play. Each scene is a function of its own time `t`, so a frame is a frame.
// Runs in the page (tools only: the store build has none of this).
window.CONCEPT = (() => {
  const $ = id => document.getElementById(id), clamp = k => Math.min(1, Math.max(0, k)), out = k => 1 - (1 - clamp(k)) ** 3, D = 'scenes/moments/916/';
  const FONT = 'Inter,system-ui,-apple-system,sans-serif';
  const face = document.querySelector('#v3panel .evHead')?.firstElementChild?.outerHTML || '';
  const css = document.createElement('style'); css.textContent = `#v3{top:58px!important}#v3 .arcade-home,#v3side,#v3mini{display:none!important}
#cBand{position:fixed;left:0;right:0;top:0;height:58px;z-index:9999;display:flex;align-items:center;gap:10px;padding:0 14px;font-family:${FONT};background:#33b2d2;color:#0c1f29}
#cBand b{font-size:19px;font-weight:900;letter-spacing:-.01em;line-height:1.08;flex:1}#cBand i{font:800 10.5px/1.15 ui-monospace,monospace;font-style:normal;border:1.6px solid currentColor;border-radius:7px;padding:4px 7px;text-align:center}
#cBg,#cBg2{position:absolute;inset:0;overflow:hidden}#cBg>div,#cBg2>div{position:absolute;inset:-3%;background-size:cover}#v3panel .eventOpt{animation:none!important;opacity:1!important;transform:none!important}
.cApp{position:absolute;z-index:9;left:10px;right:10px;bottom:10px;background:#101418;border-radius:26px;padding:16px;color:#fff;font-family:${FONT};box-shadow:0 10px 30px rgba(0,0,0,.35)}
.cBtn{display:flex;justify-content:space-between;align-items:center;min-height:48px;border-radius:14px;padding:0 16px;margin-top:8px;font:800 15px ${FONT}}.cBtn span+span{font-weight:600}`; document.head.append(css);
  const band = document.createElement('div'); band.id = 'cBand'; document.body.append(band);
  const v3 = $('v3'), frame = $('v3frame'), panel = $('v3panel'); frame.style.visibility = 'hidden'; $('v3wx').style.display = 'none'; panel.innerHTML = '';
  const bg = document.createElement('div'), bg2 = document.createElement('div'), fx = document.createElement('canvas'), app = document.createElement('div');
  bg.id = 'cBg'; bg2.id = 'cBg2'; fx.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; app.hidden = true; app.className = 'cApp'; frame.after(bg, bg2, fx); v3.append(app);
  const title = (t, ink) => { band.innerHTML = `<b>${t}</b><i>CONCEPT<br>NOT BUILT YET</i>`; if (ink) { band.style.background = ink[0]; band.style.color = ink[1]; } };
  const pic = (el, src, pos = '50% 30%') => { el.innerHTML = `<div style="background-image:url(${src});background-position:${pos}"></div>`; };
  const drift = (el, t, k = 1) => { for (const d of el.children) d.style.transform = `scale(${1.02 + 0.007 * t * k}) translate(${-0.35 * t * k}%,0)`; };
  const hud = (clk, dots, eur, p, strip = '') => { $('v3clock').textContent = clk; $('v3dots').textContent = dots; $('v3eur').textContent = eur; $('v3ring').style.setProperty('--p', p); const s = $('v3strip'); s.hidden = !strip; s.innerHTML = strip; };
  const strip = (what, to, left) => `<span>${what}</span><span>→</span><b>${to}</b><span>${left} left</span>`;
  const card = (mood, at, text, opts) => { panel.style.visibility = ''; panel.innerHTML = `<section class="eventCard mood-${mood}" style="animation:none"><div class="evHead">${face}<b class="evLine"><span class="evAt">${at}</span>${text}</b></div><div class="evOpts evStack ev3">${opts.map(([c, l, p, s, tier]) => `<button class="evBtn ${c} eventOpt"><span class="evLb">${tier ? `<span class="evTier">${tier}</span>` : ''}<span>${l}</span>${s ? `<small class="evStk"><span>${s}</span></small>` : ''}</span><span class="evCost">${p || ''}</span></button>`).join('')}</div></section>`; };
  const rise = (el, t) => { const k = out(t / 0.45); el.style.transform = `translateY(${(1 - k) * 60}px)`; el.style.opacity = clamp(t / 0.25); };
  const press = (el, t) => { if (el) el.style.scale = t >= 0 && t < 0.24 ? String(1 - 0.05 * Math.sin(t / 0.24 * Math.PI)) : ''; };
  const once = {}; const at = (k, on, fn) => { if (on && !once[k]) { once[k] = 1; fn(); } };
  const appHead = r => `<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><div style="width:34px;height:34px;border-radius:10px;background:#c8ff3e;color:#101418;font:900 21px/34px ${FONT};text-align:center">V</div><b style="font-size:17px">VIE</b><span style="margin-left:auto;font:700 14px ${FONT};color:#c8ff3e">★ <span id="cStar">${r}</span></span><span style="font-size:14px;color:#aeb8bf">Courier 0417</span></div>`;
  const btn = (l, r, b, f) => `<div class="cBtn" style="background:${b};color:${f}"><span>${l}</span><span>${r}</span></div>`;
  const P = 'evPrimary', G = 'evGhost', SP = 'evSpecial', V = 'evVery', st = '★ SPECIAL', vt = '✦ VERY SPECIAL';
  const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
  // `taps`: where the film's thumb comes down, [time, selector]; `cues`: the game's own sounds
  const scenes = {
    app: { secs: 7.6, taps: [[3.1, '.cBtn']], cues: [{ n: 'event', t: 0.1 }, { n: 'tap', t: 3.1 }, { n: 'deliver', t: 3.7 }, { n: 'miss', t: 4.7 }],
      paint(t) {
        at('a', true, () => { title('A rude app gives the jobs', ['#c8ff3e', '#101418']); pic(bg, D + 'tram-stop.webp', '50% 0%'); pic(bg2, D + 'station.webp', '50% 12%'); hud('07:00', '○○○', '€0', 0); app.hidden = false;
          app.innerHTML = appHead('3.9') + `<div style="font:800 21px/1.2 ${FONT}">Flowers to the Opera</div><div style="display:flex;gap:16px;margin:8px 0 10px;font:700 15px ${FONT};color:#c8ff3e"><span>€22</span><span>14 min</span><span>Tram only</span></div><div style="font:500 15px/1.4 ${FONT};color:#d5dde2;background:#1d242a;border-radius:14px;padding:11px 13px">Customer marked this URGENT. They marked the last nine urgent as well.</div>` + btn('Take it', '€22', '#c8ff3e', '#101418') + btn('Skip', '−0.1 ★', '#1d242a', '#fff') + btn('Take it, express', '€34 or nothing', '#ffd23f', '#101418'); });
        drift(bg, t); drift(bg2, t - 3.4); bg2.style.opacity = clamp((t - 3.4) / 0.3);
        if (t < 3.4) { rise(app, t - 0.1); press(app.querySelector('.cBtn'), t - 3.1); }
        at('b', t >= 3.4, () => { hud('07:31', '●○○', '€22', 0); app.innerHTML = appHead('3.9') + `<div id="cStars" style="font:900 34px/1 ${FONT};letter-spacing:3px"></div><div style="font:700 18px/1.35 ${FONT};margin:12px 0 4px">“Parcel fine. Courier smelled of sauna.”</div><div style="font:500 14px/1.4 ${FONT};color:#aeb8bf">3 minutes late. We told them it was the tram. You’re welcome.</div>` + btn('Next job', '', '#c8ff3e', '#101418') + btn('Dispute the smell', '+1:00', '#1d242a', '#fff'); });
        if (t >= 3.4) { rise(app, t - 3.4); const n = Math.min(2, Math.max(0, Math.floor((t - 3.95) / 0.35) + 1)); $('cStars').innerHTML = `<span style="color:#ffd23f">${'★'.repeat(n)}</span><span style="color:#39434b">${'★'.repeat(5 - n)}</span>`; if (t > 4.7) $('cStar').textContent = '3.7'; }
      } },
    seasons: { secs: 6.6, cues: [{ n: 'deal', t: 0 }, { n: 'deal', t: 1.7 }, { n: 'forecast', t: 1.8 }, { n: 'deal', t: 3.8 }, { n: 'forecast', t: 3.9 }],
      paint(t) {
        at('a', true, () => { title('Every shift draws a season', ['#ff9d3c', '#101418']); hud('07:00', '○○○', '€0', 0); bg.innerHTML = [D + 'tram-stop.webp', '/__next/autumn.webp', '/__next/winter.webp'].map(s => `<div style="background-image:url(${s});background-position:50% 40%"></div>`).join('');
          app.hidden = false; app.style.cssText = 'background:#fffdf7;color:#15262b;border-radius:20px;padding:15px 18px'; const r = fx.getBoundingClientRect(); fx.width = r.width * devicePixelRatio; fx.height = r.height * devicePixelRatio; });
        drift(bg, t, 0.8); const w = [1, out((t - 1.7) / 0.8), out((t - 3.8) / 0.8)]; [...bg.children].forEach((e, i) => { e.style.clipPath = i ? `inset(0 ${100 - 100 * w[i]}% 0 0)` : ''; });
        const k = t < 1.9 ? 0 : t < 4 ? 1 : 2; if (once.k !== k) { once.k = k; app.innerHTML = [['SUMMER', 'The light never ends. Everybody is outside.'], ['AUTUMN', 'Wind, wet leaves, a tram full of umbrellas.'], ['WINTER', 'Dark by four. The sea is a shortcut.']].map(([a, b]) => `<b style="display:block;font:900 26px/1 ${FONT};letter-spacing:.01em">${a}</b><span style="display:block;font:600 15px/1.35 ${FONT};margin-top:6px;color:#3a474c">${b}</span><span style="display:block;font:800 12.5px/1.3 ${FONT};margin-top:9px;color:#6b3fa0">Its own errands, days and things to unlock</span>`)[k]; }
        const c = fx.getContext('2d'), W = fx.width, H = fx.height, d = devicePixelRatio; c.clearRect(0, 0, W, H); if (k) for (let i = 0; i < (k === 1 ? 46 : 210); i++) { const a = rnd(i + 1), b = rnd(i + 77), v = rnd(i + 300), show = clamp((t - (k === 1 ? 1.9 : 4)) / 0.5) * (k === 1 ? 1 - w[2] : 1);
          const y = ((b + t * (0.10 + 0.12 * v)) % 1.1 - 0.05) * H, x = ((a + 0.03 * Math.sin(t * 1.6 + i) - (k === 1 ? t * 0.05 : 0)) % 1 + 1) % 1 * W; c.globalAlpha = show * (k === 1 ? 0.95 : 0.55 + 0.45 * v);
          if (k === 2) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, (1 + 2.2 * v) * d, 0, 7); c.fill(); } else { const q = (4 + 4 * v) * d; c.save(); c.translate(x, y); c.rotate(t * (1 + v) + i); c.fillStyle = ['#ce621e', '#e29628', '#a03e1c'][i % 3]; c.beginPath(); c.moveTo(q, 0); c.lineTo(0, q * 0.45); c.lineTo(-q, 0); c.lineTo(0, -q * 0.45); c.fill(); c.restore(); } } c.globalAlpha = 1;
      } },
    people: { secs: 7.4, taps: [[2.9, '#v3panel .eventOpt:nth-child(3)']], cues: [{ n: 'deal', t: 0 }, { n: 'tap', t: 2.9 }, { n: 'coin', t: 3.0 }, { n: 'bell', t: 3.5 }, { n: 'deal', t: 3.7 }],
      paint(t) {
        at('a', true, () => { title('They remember you', ['#f4c6cf', '#101418']); pic(bg, D + 'wallet.webp', '50% 15%'); pic(bg2, D + 'saved-seat.webp', '50% 20%'); hud('07:09', '○○○', '€0', 30, strip('Parts', 'Eira', '13:10'));
          card('risk', 'YESTERDAY', 'The kiosk has a wallet nobody asked for. €40, a library card.', [[P, 'Leave it there'], [G, 'Find him from the card', '+2:30'], [V, 'Pocket it', '', '€40', vt]]); });
        drift(bg, t); drift(bg2, t - 3.4); bg2.style.opacity = clamp((t - 3.4) / 0.35); if (t < 3.4) { rise(panel, t - 0.05); press(panel.querySelector('.eventOpt:nth-child(3)'), t - 2.9); }
        at('b', t >= 3.4, () => { hud('08:02', '●○○', '€61', 45, strip('Fragile', 'Ooppera', '9:40')); card('event', 'TODAY, ON THE 4', '“You’re the one with the wallet. It was my son’s.”', [[P, 'Give it back', '', '−€40'], [G, 'Get off at the next stop', '+6:00'], [SP, 'Ask her about him', '+0:40', 'she may want a favour', st]]); });
        if (t >= 3.4) rise(panel, t - 3.55);
      } },
    night: { secs: 8, bed: 'night', cues: [{ n: 'deal', t: 0 }, { n: 'ride', t: 0.6 }, { n: 'ride', t: 1.9 }, { n: 'lose', t: 3.35 }, { n: 'stamp', t: 4.5 }, { n: 'deal', t: 4.9 }],
      paint(t) {
        const car = l => l.map(x => `<div style="background-image:url(scenes/night/916/${x}.webp);background-position:50% 40%"></div>`).join('');
        at('a', true, () => { title('Then the night goes wrong', ['#0a0f18', '#fff']); document.body.style.background = '#0a0f18'; bg.innerHTML = car(['01-outside-tile', '02-car', '03-people', '04-courier']); bg2.innerHTML = car(['01-outside-tile-fog', '02-car', '04-courier']) + '<div style="background:radial-gradient(circle at 60% 78%,rgba(255,120,40,.35),rgba(0,0,0,.72) 45%)"></div>';
          card('event', 'THE LAST METRO', 'The box is warm. It was not warm at Kamppi.', [[P, 'Ride on'], [G, 'Hold it further away'], [SP, 'Put your ear to it', '+0:20', '', st]]); });
        const shake = t < 3.3 ? Math.sin(t * 23) * 0.12 : 0; for (const e of [bg, bg2]) for (const d of e.children) d.style.transform = `translateY(${shake - 8}%) scale(1.14)`;
        const dark = t > 3.3 && t < 4.6 ? ([0, 1, 0, 1, 1, 0, 1][Math.floor((t - 3.3) / 0.16)] ?? 1) : t >= 4.6 ? 1 : 0; bg2.style.opacity = dark;
        const m = t < 3.3 ? 52 + Math.floor(t * 2) : t < 4.5 ? Math.min(61, 58 + Math.floor((t - 3.3) / 0.3)) : 61; hud(`23:${m}`, '●●○', '€70', m > 59 ? 88 : 50, m > 59 ? strip('Sealed', 'HERE', '0:00') : strip('Sealed', '?', `${62 - m}:10`));
        if (t < 3.3) rise(panel, t - 0.05); at('x', t >= 3.3, () => { panel.style.visibility = 'hidden'; });
        at('b', t >= 4.8, () => card('risk', 'NO STATION', 'Everybody got off. The metro did not stop.', [[P, 'Ride on'], [G, 'Ride on'], [V, 'Knock on the box', '', '', vt]])); if (t >= 4.8) rise(panel, t - 4.8);
      } },
  };
  return { info: n => ({ secs: scenes[n].secs, taps: scenes[n].taps || [], cues: scenes[n].cues, bed: scenes[n].bed || null }), paint: (n, t) => scenes[n].paint(t), ready: async () => { await Promise.all([...document.querySelectorAll('#cBg>div,#cBg2>div')].map(async e => { const u = (e.style.backgroundImage.match(/url\("?([^")]+)/) || [])[1]; if (u) { const i = new Image(); i.src = u; await i.decode(); } })); await document.fonts?.ready; } };
})();
