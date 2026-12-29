// The gates keep the place's own time, as it was before the real hour: every
// page a gate opens is told so. A page asked for with ?at= has a clock anyway.
module.exports = browser => {
  const off = () => { window.__tripClock = 'off'; }, ctx = browser.newContext.bind(browser), page = browser.newPage.bind(browser);
  browser.newContext = async o => { const c = await ctx(o); await c.addInitScript(off); return c; };
  browser.newPage = async o => { const p = await page(o); await p.addInitScript(off); return p; };
  return browser;
};
